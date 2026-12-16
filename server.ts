import express from "express";
import fs from "fs";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import { WebSocketServer, WebSocket } from "ws";
import {
  GoogleGenAI,
  LiveServerMessage,
  Modality,
  ThinkingLevel,
  Type,
} from "@google/genai";
import { extractDocumentContent } from "./serverDocs.ts";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function buildAllowedOrigins(): Set<string> {
  const set = new Set<string>();
  const rawList = [
    process.env.ALLOWED_ORIGINS || "",
    process.env.APP_URL || "",
  ]
    .join(",")
    .split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  for (const origin of rawList) {
    set.add(origin);
  }
  return set;
}

const ALLOWED_ORIGINS = buildAllowedOrigins();

function isOriginAllowed(origin: string | undefined, hostHeader?: string): boolean {
  if (!origin) return true;
  const normalized = origin.trim().replace(/\/+$/, "");
  if (ALLOWED_ORIGINS.has(normalized)) return true;
  if (hostHeader) {
    if (normalized === `https://${hostHeader}` || normalized === `http://${hostHeader}`) {
      return true;
    }
  }
  if (
    process.env.NODE_ENV !== "production" &&
    /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalized)
  ) {
    return true;
  }
  return false;
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const liveAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

function formatError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("403") || msg.includes("PERMISSION_DENIED") || msg.includes("API_KEY")) {
    return {
      status: 403,
      message: "Gemini API key is missing or unauthorized. Please configure GEMINI_API_KEY in Settings > Secrets.",
    };
  }
  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message: "API rate limit reached. Please wait a moment and try again.",
    };
  }
  return { status: 500, message: msg || "Unexpected server error." };
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set("trust proxy", 1);
  app.use(express.json({ limit: "25mb" }));

  // Render-ready CORS middleware for separate frontend + backend deployments
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const hostHeader = req.headers["x-forwarded-host"]?.toString() || req.headers.host;
    if (origin && isOriginAllowed(origin, hostHeader)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
      res.setHeader("Vary", "Origin");
      res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
      res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");
    }
    if (req.method === "OPTIONS") {
      if (origin && !isOriginAllowed(origin, hostHeader)) {
        res.status(403).json({ error: "Origin not allowed." });
        return;
      }
      res.sendStatus(204);
      return;
    }
    next();
  });

  // Health check endpoint for Render & uptime monitoring
  app.get("/api/health", (_req, res) => {
    res.json({
      ok: true,
      service: "ivrqelo-api",
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      uptimeSec: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  // 1. Transcribe live interview audio or candidate speech
  app.post("/api/transcribe", async (req, res) => {
    try {
      const { audioBase64, mimeType, speakerRole, language } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        speakerRole?: string;
        language?: string;
      };

      if (!audioBase64) {
        res.status(400).json({ error: "No audio data provided." });
        return;
      }

      const cleanBase64 = audioBase64.includes(",")
        ? audioBase64.split(",")[1]
        : audioBase64;

      const langDirective =
        language && language !== "English"
          ? ` The audio is primarily in ${language}; transcribe accurately in ${language}.`
          : "";

      const response = await ai.models.generateContent({
        model: "gemini-3.5-transcribe",
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || "audio/webm",
                data: cleanBase64,
              },
            },
            {
              text:
                (speakerRole === "interviewer"
                  ? "Transcribe the interviewer's spoken question cleanly with accurate punctuation. Return only the transcribed text."
                  : "Transcribe the spoken interview response cleanly with accurate punctuation. Return only the transcribed text.") +
                langDirective,
            },
          ],
        },
      });

      res.json({ text: (response.text ?? "").trim() });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // 1b. Research Company via Gemini Google Search / URL Context
  app.post("/api/prep/research", async (req, res) => {
    try {
      const { companyName, companyUrl, roleTitle } = req.body as {
        companyName?: string;
        companyUrl?: string;
        roleTitle?: string;
      };

      if (!companyName?.trim()) {
        res.status(400).json({ error: "Company name is required." });
        return;
      }

      const tools: Array<Record<string, unknown>> = [{ googleSearch: {} }];
      if (companyUrl?.trim() && companyUrl.trim().startsWith("http")) {
        tools.push({ urlContext: {} });
      }

      const prompt = `Research "${companyName.trim()}"${
        companyUrl?.trim() ? ` (${companyUrl.trim()})` : ""
      } for a candidate interviewing for "${roleTitle || "a technical/product role"}".
Summarize concisely in plain prose & tight bullet points (under 180 words):
1. Core product, business model, and engineering/product culture.
2. Known tech stack or architectural priorities.
3. Key interview themes or values this company emphasizes.`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          tools,
        },
      });

      const rawChunks =
        response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
      const sources: Array<{ title: string; uri: string }> = [];
      for (const ch of rawChunks) {
        const web = (ch as { web?: { title?: string; uri?: string } }).web;
        if (web?.uri) {
          sources.push({
            title: web.title || web.uri,
            uri: web.uri,
          });
        }
      }

      res.json({
        companySummary: (response.text ?? "").trim(),
        sources: sources.slice(0, 5),
      });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // 1c. Auto-generate Prepared Q&As from Company, JD, Projects & Resume
  app.post("/api/prep/generate-questions", async (req, res) => {
    try {
      const { companyName, companySummary, roleTitle, jobDescription, projectsText, resumeText } =
        req.body as {
          companyName?: string;
          companySummary?: string;
          roleTitle?: string;
          jobDescription?: string;
          projectsText?: string;
          resumeText?: string;
        };

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Generate 5 high-probability interview questions and tailored first-person talking points for a candidate interviewing for "${
          roleTitle || "this role"
        }" at "${companyName || "this company"}".

COMPANY CONTEXT:
${companySummary || "Not provided"}

JOB DESCRIPTION:
${jobDescription || "Not provided"}

KEY PROJECTS CANDIDATE KNOWS DEEPLY:
${projectsText || "Not provided"}

CANDIDATE RESUME:
${resumeText || "Not provided"}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                talkingPoints: { type: Type.STRING },
              },
              required: ["question", "talkingPoints"],
            },
          },
        },
      });

      const items = JSON.parse((response.text ?? "[]").trim());
      res.json({ questions: items });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // 1d. Extract uploaded Resume (PDF, Image, Text, Markdown, or JSON) into structured JSON
  app.post("/api/resume/parse", async (req, res) => {
    try {
      const { fileBase64, mimeType, rawText, fileName } = req.body as {
        fileBase64?: string;
        mimeType?: string;
        rawText?: string;
        fileName?: string;
      };

      if (!fileBase64 && !rawText?.trim()) {
        res.status(400).json({ error: "No resume file or text provided." });
        return;
      }

      const extracted = await extractDocumentContent({
        fileBase64,
        mimeType,
        rawText,
        fileName,
      });

      const parts: Array<Record<string, unknown>> = [];
      if (extracted.useInlineData && fileBase64) {
        const cleanBase64 = fileBase64.includes(",")
          ? fileBase64.split(",")[1]
          : fileBase64;
        parts.push({
          inlineData: {
            mimeType: extracted.resolvedMimeType,
            data: cleanBase64,
          },
        });
      }

      parts.push({
        text: `Extract every detail from this uploaded resume${
          fileName ? ` (${fileName})` : ""
        } into clean, accurate structured JSON. Preserve all real company names, job titles, dates, quantified metrics, skills, and project details without inventing any information.${
          extracted.extractedText
            ? `\n\nRESUME CONTENT:\n${extracted.extractedText}`
            : ""
        }`,
      });

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: {
                type: Type.STRING,
                description: "Short label e.g. Senior Full-Stack Engineer",
              },
              fullName: { type: Type.STRING },
              headline: { type: Type.STRING },
              email: { type: Type.STRING },
              phone: { type: Type.STRING },
              location: { type: Type.STRING },
              linkedin: { type: Type.STRING },
              website: { type: Type.STRING },
              summary: { type: Type.STRING },
              skills: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              experience: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    company: { type: Type.STRING },
                    role: { type: Type.STRING },
                    location: { type: Type.STRING },
                    period: { type: Type.STRING },
                    bullets: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ["company", "role", "location", "period", "bullets"],
                },
              },
              education: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    school: { type: Type.STRING },
                    degree: { type: Type.STRING },
                    period: { type: Type.STRING },
                  },
                  required: ["school", "degree", "period"],
                },
              },
              extractedProjects: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    stack: { type: Type.STRING },
                    details: { type: Type.STRING },
                    metrics: { type: Type.STRING },
                  },
                  required: ["name", "stack", "details", "metrics"],
                },
              },
            },
            required: [
              "title",
              "fullName",
              "headline",
              "email",
              "phone",
              "location",
              "summary",
              "skills",
              "experience",
              "education",
              "extractedProjects",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // 2. Real-time Interview Copilot streaming SSE endpoint
  app.post("/api/copilot/stream", async (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    let aborted = false;
    let ended = false;
    res.on("close", () => {
      if (!ended) aborted = true;
    });

    try {
      const {
        question,
        resumeJson,
        resumeText,
        jobDescription,
        companyName,
        companySummary,
        projectsText,
        preparedQAsText,
        documentsText,
        responseStyle,
        responderLanguage,
        interviewType,
        modelMode,
        history,
        refinement,
      } = req.body as {
        question: string;
        resumeJson?: Record<string, unknown>;
        resumeText?: string;
        jobDescription?: string;
        companyName?: string;
        companySummary?: string;
        projectsText?: string;
        preparedQAsText?: string;
        documentsText?: string;
        responseStyle?: "concise" | "standard" | "detailed";
        responderLanguage?: string;
        interviewType?: string;
        modelMode?: "fast" | "expert" | "concise";
        history?: Array<{ question: string; answer: string }>;
        refinement?: string;
      };

      if (!question?.trim()) {
        res.write(`data: ${JSON.stringify({ error: "Interviewer question is required." })}\n\n`);
        res.end();
        return;
      }

      const effectiveMode =
        responseStyle === "concise" || modelMode === "concise"
          ? "concise"
          : responseStyle === "detailed" || modelMode === "expert"
          ? "expert"
          : "fast";

      const modeDirective =
        effectiveMode === "concise"
          ? "Target length: 2–3 crisp sentences (35–55 words max). Give the Direct Answer immediately, followed by one essential technical detail or metric."
          : effectiveMode === "expert"
          ? "Target length: 4–6 focused sentences (90–135 words max, excluding short code/SQL if requested). Open with the Direct Answer, cover the essential mechanism/trade-off, and add one grounded example or concise snippet if useful."
          : "Target length: 3–4 tight sentences (50–85 words max, excluding short code/SQL if requested). Lead with the Direct Answer, add essential supporting details, and include an example only when it clarifies the point.";

      const langInstruction =
        responderLanguage && responderLanguage !== "English"
          ? `\n- Spoken Language: Write all explanatory prose naturally in ${responderLanguage}.`
          : "";

      const systemInstruction = `You are a real-time Technical & Behavioral Interview Response Assistant speaking for the candidate in a ${interviewType || "job"} interview${companyName ? ` at ${companyName}` : ""}. Generate exact, interview-ready answers that can be spoken immediately or read in a compact floating window.

QUESTION IDENTIFICATION & ADAPTIVE STRATEGY:
Before answering, silently classify the interviewer's question and adapt your response structure—never force unnecessary sections or bloated prose:
1. Technical Concept: Give a crisp, accurate definition immediately, then explain the core mechanism or why it matters.
2. Comparison ("X vs Y"): State the core distinction in sentence 1, then highlight the practical trade-offs and when to choose each.
3. Programming / Coding / Debugging / SQL: State the right approach directly first, explain time/space complexity or root cause briefly, and include a clean, minimal fenced code or SQL block ONLY when code/queries are useful.
4. System Design: Lead with the architecture choice, address the main bottleneck/consistency/scaling trade-off, and anchor with a concrete pattern.
5. Project Discussion: Structure the answer strictly around verified details from KEY PROJECTS, CANDIDATE RESUME JSON, and REFERENCE DOCUMENTS—cite real architecture decisions and measured results.
6. Behavioral: Deliver a natural, professional, first-person response grounded strictly in the candidate's real roles and projects without inventing personal stories or fake numbers.

STRICT OUTPUT RULES:
- Speak naturally in FIRST PERSON ("I...", "In my project...", "I'd approach this by...").
- Structure naturally as Direct Answer → Essential Explanation → (Optional) Practical Example/Code. Only include what adds interview value.
- Start immediately with the Direct Answer. No conversational filler ("Great question", "Sure", "Let me explain"), no rigid bold section headers ("Direct Answer:", "Key Talking Points:"), and no unrelated background.
- Prepared Answer Override: Check PREPARED ANSWERS first. If the question matches or closely paraphrases any prepared prompt (even separated by "/"), deliver that prepared answer word for word${responderLanguage && responderLanguage !== "English" ? ` (naturally translated into ${responderLanguage})` : ""}.
- Grounding Discipline: Only cite employers, metrics, projects, and tools present in the provided context. Never fabricate numbers, companies, or unverified claims.
- ${modeDirective}${langInstruction}`;

      const recentContext =
        history && history.length > 0
          ? `\nRECENT TURNS (avoid repeating prior examples unless asked to elaborate):\n${history
              .slice(-3)
              .map((h, i) => `Turn ${i + 1} Q: ${h.question}\nTurn ${i + 1} A: ${h.answer.slice(0, 180)}`)
              .join("\n")}\n`
          : "";

      const structuredResumeBlock = resumeJson
        ? JSON.stringify(resumeJson, null, 2)
        : resumeText?.trim() || "No resume provided.";

      const prompt = `INTERVIEW CONTEXT
Target Role & Company: ${companyName || "Target Company"}
Company Intel: ${companySummary?.trim() || "None specified."}
Job Description: ${jobDescription?.trim() || "General alignment."}

VERIFIED PROJECT CONTEXT:
${projectsText?.trim() || "See candidate resume JSON below."}

REFERENCE DOCUMENTS:
${documentsText?.trim() || "None attached."}

PREPARED ANSWERS (verbatim priority if matched):
${preparedQAsText?.trim() || "None specified."}

CANDIDATE RESUME JSON:
${structuredResumeBlock}
${recentContext}
INTERVIEWER QUESTION:
"${question.trim()}"
${refinement ? `\nREFINEMENT: ${refinement}` : ""}

Generate the direct, technically accurate, interview-ready response now:`;

      const thinkingLevel =
        effectiveMode === "expert" ? ThinkingLevel.MEDIUM : ThinkingLevel.LOW;

      const stream = await ai.models.generateContentStream({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel },
        },
      });

      for await (const chunk of stream) {
        if (aborted) break;
        const text = chunk.text ?? "";
        if (text) {
          res.write(`data: ${JSON.stringify({ chunk: text })}\n\n`);
        }
      }

      if (!aborted) {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        ended = true;
        res.end();
      }
    } catch (err) {
      if (!aborted) {
        const { message } = formatError(err);
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        ended = true;
        res.end();
      }
    }
  });

  // 2b. Draft spoken-prose Prepared Answer directly from Candidate Resume JSON & Target JD
  app.post("/api/prepared/draft", async (req, res) => {
    try {
      const {
        questionPrompt,
        resumeJson,
        resumeText,
        jobDescription,
        responderLanguage,
      } = req.body as {
        questionPrompt?: string;
        resumeJson?: Record<string, unknown>;
        resumeText?: string;
        jobDescription?: string;
        responderLanguage?: string;
      };

      if (!questionPrompt?.trim()) {
        res.status(400).json({ error: "Enter the interviewer question first." });
        return;
      }

      const structuredResume = resumeJson
        ? JSON.stringify(resumeJson, null, 2)
        : resumeText?.trim() || "Not provided";

      const langDirective =
        responderLanguage && responderLanguage !== "English"
          ? ` Write the entire answer naturally in ${responderLanguage}.`
          : "";

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Draft a natural, confident, word-for-word spoken interview answer that the candidate can say out loud when asked: "${questionPrompt.trim()}".
Write ONLY as conversational spoken prose (short paragraphs, no markdown headers, no bullet points, no stage directions). Ground every detail strictly in the candidate's real resume and target role.${langDirective}

CANDIDATE RESUME JSON:
${structuredResume}

TARGET JOB DESCRIPTION:
${jobDescription?.trim() || "General role alignment"}`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ draft: (response.text ?? "").trim() });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // 3. Mock Interview Adaptive Turn Generator
  app.post("/api/mock/turn", async (req, res) => {
    try {
      const {
        role,
        company,
        companySummary,
        projectsText,
        documentsText,
        difficulty,
        focus,
        resumeText,
        jobDescription,
        transcript,
        candidateAnswer,
      } = req.body as {
        role: string;
        company?: string;
        companySummary?: string;
        projectsText?: string;
        documentsText?: string;
        difficulty?: string;
        focus?: string;
        resumeText?: string;
        jobDescription?: string;
        transcript: Array<{ speaker: "interviewer" | "candidate"; text: string }>;
        candidateAnswer?: string;
      };

      const isStart = transcript.length === 0 && !candidateAnswer;

      const contextBlock = `Candidate Resume:
${resumeText || "Not provided"}

Job Description:
${jobDescription || "Not provided"}${
        companySummary?.trim() ? `\n\nCompany Research Brief:\n${companySummary.trim()}` : ""
      }${
        projectsText?.trim() ? `\n\nCandidate Deep-Dive Projects:\n${projectsText.trim()}` : ""
      }${
        documentsText?.trim() ? `\n\nAnalyzed Reference Documents:\n${documentsText.trim()}` : ""
      }`;

      const prompt = isStart
        ? `Start a realistic ${difficulty || "Senior"} ${focus || "Mixed"} interview for the role "${role}"${company ? ` at ${company}` : ""}.
${contextBlock}

Ask a crisp, natural opening interview question tailored to their resume and this role. Leave feedbackOnLastAnswer empty since this is the first question.`
        : `You are interviewing a candidate for "${role}"${company ? ` at ${company}` : ""} (${difficulty || "Senior"} level, Focus: ${focus || "Mixed"}).
${contextBlock}

Conversation so far:
${transcript.map((t) => `${t.speaker === "interviewer" ? "Interviewer" : "Candidate"}: ${t.text}`).join("\n")}

Candidate's latest answer:
"${candidateAnswer}"

Evaluate their latest answer concisely in 1-2 sentences (what landed and what could be sharper), then ask an adaptive follow-up question or transition naturally to the next relevant question.`;

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          systemInstruction:
            "You are a sharp, fair hiring manager conducting a live spoken mock interview. Keep spoken questions natural, focused, and under 55 words.",
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              feedbackOnLastAnswer: {
                type: Type.STRING,
                description: "1-2 sentence real-time coach note on the candidate's last answer, or empty string on turn 1.",
              },
              nextQuestion: {
                type: Type.STRING,
                description: "The exact spoken question the interviewer asks next.",
              },
              questionCategory: {
                type: Type.STRING,
                description: "Short category label e.g. Behavioral, System Design, Role Fit, Technical.",
              },
              hint: {
                type: Type.STRING,
                description: "A 1-sentence coaching hint the candidate can optionally reveal before answering.",
              },
            },
            required: ["feedbackOnLastAnswer", "nextQuestion", "questionCategory", "hint"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // 4. Text-to-Speech for AI Mock Interviewer (Gemini 3.8 TTS)
  app.post("/api/tts", async (req, res) => {
    try {
      const { text, voiceName, style } = req.body as {
        text?: string;
        voiceName?: string;
        style?: string;
      };

      if (!text?.trim()) {
        res.status(400).json({ error: "Text is required for speech generation." });
        return;
      }

      const validVoices = ["Puck", "Charon", "Kore", "Fenrir", "Zephyr"];
      const chosenVoice = validVoices.includes(voiceName || "") ? voiceName! : "Kore";

      const response = await ttsAi.models.generateContent({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: text.trim(),
                speechMetadata: {
                  style: style || "Natural, attentive, professional hiring manager in a video interview",
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: chosenVoice },
            },
          },
        },
      });

      const base64Audio =
        response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;

      if (!base64Audio) {
        res.status(500).json({ error: "No audio returned by TTS model." });
        return;
      }

      res.json({ audioBase64: base64Audio, mimeType: "audio/wav" });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // 4b. Streaming Text-to-Speech SSE (raw 24kHz L16 PCM chunks via gemini-3.8-flash-lite-tts)
  app.post("/api/tts/stream", async (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    let aborted = false;
    let ended = false;
    res.on("close", () => {
      if (!ended) {
        aborted = true;
      }
    });

    try {
      const { text, voiceName, style, language } = req.body as {
        text?: string;
        voiceName?: string;
        style?: string;
        language?: string;
      };

      const cleanText = (text || "").trim();
      if (!cleanText) {
        res.write(`data: ${JSON.stringify({ error: "Text is required for speech streaming." })}\n\n`);
        ended = true;
        res.end();
        return;
      }

      const validVoices = ["Puck", "Charon", "Kore", "Fenrir", "Zephyr"];
      const chosenVoice = validVoices.includes(voiceName || "") ? voiceName! : "Kore";

      const langNote =
        language && language !== "English"
          ? ` Speak naturally in ${language}.`
          : "";

      const responseStream = await ttsAi.models.generateContentStream({
        model: "gemini-3.8-flash-lite-tts",
        contents: [
          {
            role: "user",
            parts: [
              {
                text: cleanText,
                speechMetadata: {
                  style:
                    style ||
                    `Clear, calm, natural first-person spoken interview delivery with smooth conversational pacing.${langNote}`,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: chosenVoice },
            },
          },
        },
      });

      for await (const chunk of responseStream) {
        if (aborted) break;
        const pcm24k = chunk.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (pcm24k) {
          res.write(`data: ${JSON.stringify({ pcm24k })}\n\n`);
        }
      }

      if (!aborted) {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        ended = true;
        res.end();
      }
    } catch (err) {
      if (!aborted) {
        const { message } = formatError(err);
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        ended = true;
        res.end();
      }
    }
  });

  // 5. Post-Session Performance Scorecard Generator
  app.post("/api/scorecard", async (req, res) => {
    try {
      const {
        role,
        company,
        companySummary,
        documentsText,
        mode,
        resumeText,
        jobDescription,
        transcript,
      } = req.body as {
        role: string;
        company?: string;
        companySummary?: string;
        documentsText?: string;
        mode: "live" | "mock";
        resumeText?: string;
        jobDescription?: string;
        transcript: Array<{ speaker: string; text: string }>;
      };

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Analyze this ${mode === "live" ? "Live Interview Copilot" : "Mock Interview"} session for "${role}"${company ? ` at ${company}` : ""}.

Candidate Resume:
${resumeText || "Not provided"}

Job Description:
${jobDescription || "Not provided"}${
          companySummary?.trim() ? `\n\nCompany Context:\n${companySummary.trim()}` : ""
        }${
          documentsText?.trim() ? `\n\nReference Documents:\n${documentsText.trim()}` : ""
        }

Session Transcript:
${transcript.map((t) => `${t.speaker}: ${t.text}`).join("\n\n")}

Produce an honest, high-signal executive scorecard with concrete strengths, gaps to close, and next practice actions.`,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overallScore: { type: Type.INTEGER },
              clarityScore: { type: Type.INTEGER },
              technicalScore: { type: Type.INTEGER },
              starScore: { type: Type.INTEGER },
              alignmentScore: { type: Type.INTEGER },
              summary: { type: Type.STRING },
              strengths: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              gaps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              actionPlan: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
            },
            required: [
              "overallScore",
              "clarityScore",
              "technicalScore",
              "starScore",
              "alignmentScore",
              "summary",
              "strengths",
              "gaps",
              "actionPlan",
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // 6. Resume AI Optimizer & ATS Matcher
  app.post("/api/resume/optimize", async (req, res) => {
    try {
      const { action, bullet, role, resumeText, jobDescription } = req.body as {
        action: "rewrite_bullet" | "ats_match" | "generate_summary";
        bullet?: string;
        role?: string;
        resumeText?: string;
        jobDescription?: string;
      };

      if (action === "rewrite_bullet") {
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: `Rewrite this resume bullet point to be high-impact, ATS-friendly, and action-oriented for a ${role || "senior"} role. Keep any real metrics and suggest bracketed placeholders like [X%] only if no number exists. Return ONLY the rewritten single-sentence bullet text without leading bullet characters.

Original bullet: "${bullet}"
Target Job Context: ${jobDescription?.slice(0, 600) || "General industry best practices"}`,
          config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
        });
        res.json({ rewritten: (response.text ?? "").trim().replace(/^[-•*]\s*/, "") });
        return;
      }

      if (action === "generate_summary") {
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: `Write a crisp 2-3 sentence executive resume summary tailored to this candidate's background and target job. Return ONLY the summary paragraph.

Resume details:
${resumeText}

Target Job:
${jobDescription || role || "Not specified"}`,
          config: { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } },
        });
        res.json({ summary: (response.text ?? "").trim() });
        return;
      }

      if (action === "ats_match") {
        const response = await ai.models.generateContent({
          model: "gemini-4-hydrogen",
          contents: `Compare this resume against the target job description for ATS keyword alignment and role readiness.

RESUME:
${resumeText}

JOB DESCRIPTION:
${jobDescription}`,
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                matchScore: { type: Type.INTEGER },
                matchedKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                missingKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
              },
              required: [
                "matchScore",
                "matchedKeywords",
                "missingKeywords",
                "recommendations",
              ],
            },
          },
        });
        res.json(JSON.parse((response.text ?? "{}").trim()));
        return;
      }

      res.status(400).json({ error: "Unknown optimization action." });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // 7. Universal Document & File Analyzer (PDF, Word .docx, Excel .xlsx/.csv, Slides .pptx, TXT/MD, Images)
  app.post("/api/docs/analyze", async (req, res) => {
    try {
      const { fileBase64, mimeType, rawText, fileName, targetRole } = req.body as {
        fileBase64?: string;
        mimeType?: string;
        rawText?: string;
        fileName?: string;
        targetRole?: string;
      };

      if (!fileBase64 && !rawText?.trim()) {
        res.status(400).json({ error: "No file or content provided to analyze." });
        return;
      }

      const extracted = await extractDocumentContent({
        fileBase64,
        mimeType,
        rawText,
        fileName,
      });

      const parts: Array<Record<string, unknown>> = [];
      if (extracted.useInlineData && fileBase64) {
        const cleanBase64 = fileBase64.includes(",")
          ? fileBase64.split(",")[1]
          : fileBase64;
        parts.push({
          inlineData: {
            mimeType: extracted.resolvedMimeType,
            data: cleanBase64,
          },
        });
      }

      parts.push({
        text: `Analyze this uploaded file "${fileName || "document"}"${
          targetRole ? ` for a candidate preparing for "${targetRole}"` : ""
        }.
Extract a clear executive summary, 4-6 concrete key insights/metrics from the material, 3-5 high-leverage interview talking points or questions the candidate should connect to this document, and a clean plain-text transcript/extract of its main content (up to 18,000 characters).${
          extracted.extractedText
            ? `\n\nEXTRACTED FILE CONTENT:\n${extracted.extractedText}`
            : ""
        }`,
      });

      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: { parts },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              keyInsights: { type: Type.ARRAY, items: { type: Type.STRING } },
              interviewHooks: { type: Type.ARRAY, items: { type: Type.STRING } },
              extractedText: { type: Type.STRING },
            },
            required: ["summary", "keyInsights", "interviewHooks", "extractedText"],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim()) as {
        summary?: string;
        keyInsights?: string[];
        interviewHooks?: string[];
        extractedText?: string;
      };

      res.json({
        summary: parsed.summary || "",
        keyInsights: parsed.keyInsights || [],
        interviewHooks: parsed.interviewHooks || [],
        extractedText:
          parsed.extractedText || extracted.extractedText.slice(0, 18000),
      });
    } catch (err) {
      const { status, message } = formatError(err);
      res.status(status).json({ error: message });
    }
  });

  // 8. Context-Aware Gemini Career & Interview Coach Chatbot (SSE)
  app.post("/api/chat/stream", async (req, res) => {
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    res.flushHeaders?.();

    let aborted = false;
    let ended = false;
    res.on("close", () => {
      if (!ended) aborted = true;
    });

    try {
      const {
        message,
        history,
        resumeText,
        jobDescription,
        companyName,
        companySummary,
        projectsText,
        preparedQAsText,
        documentsText,
        scorecardsText,
        language,
      } = req.body as {
        message?: string;
        history?: Array<{ role: "user" | "assistant"; text: string }>;
        resumeText?: string;
        jobDescription?: string;
        companyName?: string;
        companySummary?: string;
        projectsText?: string;
        preparedQAsText?: string;
        documentsText?: string;
        scorecardsText?: string;
        language?: string;
      };

      if (!message?.trim()) {
        res.write(`data: ${JSON.stringify({ error: "Message is required." })}\n\n`);
        res.end();
        return;
      }

      const langDirective =
        language && language !== "English"
          ? ` Respond naturally in ${language}.`
          : "";

      const systemInstruction = `You are Ivrqelo AI Coach, a context-aware career strategist and interview preparation partner.
You have direct access to the user's live workspace context below. Ground every answer in their real resume experience, target job description, company research brief, prepared Q&As, analyzed documents (PDFs, Word, Excel, Slides), and recent interview scorecards. Do not invent fake employers, metrics, or facts.${langDirective}

ACTIVE RESUME:
${resumeText?.trim() || "None loaded"}

TARGET ROLE & COMPANY (${companyName || "Unspecified"}):
${companySummary?.trim() || ""}
${jobDescription?.trim() || "None loaded"}

DEEP-DIVE PROJECTS:
${projectsText?.trim() || "None"}

PREPARED Q&As:
${preparedQAsText?.trim() || "None"}

ANALYZED DOCUMENTS & FILES:
${documentsText?.trim() || "None"}

RECENT SCORECARDS:
${scorecardsText?.trim() || "None"}`;

      const chatHistory = (history || [])
        .slice(-10)
        .filter((h) => h.text?.trim())
        .map((h) => ({
          role: h.role === "assistant" ? "model" : "user",
          parts: [{ text: h.text }],
        }));

      const chat = ai.chats.create({
        model: "gemini-4-hydrogen",
        history: chatHistory,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const streamResponse = await chat.sendMessageStream({
        message: message.trim(),
      });

      for await (const chunk of streamResponse) {
        if (aborted) break;
        const text = chunk.text ?? "";
        if (text) {
          res.write(`data: ${JSON.stringify({ chunk: text })}\n\n`);
        }
      }

      if (!aborted) {
        res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        ended = true;
        res.end();
      }
    } catch (err) {
      if (!aborted) {
        const { message } = formatError(err);
        res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
        ended = true;
        res.end();
      }
    }
  });

  // Catch unknown /api/* routes before SPA fallback
  app.all("/api/*", (_req, res) => {
    res.status(404).json({ error: "API endpoint not found." });
  });

  const server = http.createServer(app);

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: { server },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    const distIndex = path.join(distDir, "index.html");
    if (fs.existsSync(distIndex)) {
      app.use(express.static(distDir));
      app.get("*", (_req, res) => {
        res.sendFile(distIndex);
      });
    } else {
      // Backend-only deployment mode (e.g. Render API service paired with separate frontend)
      app.get("/", (_req, res) => {
        res.json({
          service: "ivrqelo-api",
          status: "running",
          health: "/api/health",
        });
      });
    }
  }

  const liveInterviewWss = new WebSocketServer({ noServer: true });
  const liveTranslateWss = new WebSocketServer({ noServer: true });

  server.on("upgrade", (req, socket, head) => {
    const reqUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
    if (
      reqUrl.pathname === "/ws/live-interview" ||
      reqUrl.pathname === "/ws/live-translate"
    ) {
      const origin = req.headers.origin;
      const hostHeader = req.headers["x-forwarded-host"]?.toString() || req.headers.host;
      if (!isOriginAllowed(origin, hostHeader)) {
        socket.write("HTTP/1.1 403 Forbidden\r\n\r\n");
        socket.destroy();
        return;
      }
    }

    if (reqUrl.pathname === "/ws/live-interview") {
      liveInterviewWss.handleUpgrade(req, socket, head, (ws) => {
        liveInterviewWss.emit("connection", ws, req);
      });
    } else if (reqUrl.pathname === "/ws/live-translate") {
      liveTranslateWss.handleUpgrade(req, socket, head, (ws) => {
        liveTranslateWss.emit("connection", ws, req);
      });
    }
    // Leave other WebSocket paths (e.g. Vite) untouched
  });

  // WebSocket A: Real-time Voice Mock Interview (Gemini Live API — gemini-4-live)
  liveInterviewWss.on("connection", (clientWs: WebSocket) => {
    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let closed = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on("message", async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          audio?: string;
          text?: string;
          role?: string;
          company?: string;
          companySummary?: string;
          projectsText?: string;
          documentsText?: string;
          difficulty?: string;
          focus?: string;
          voiceName?: string;
          language?: string;
          resumeText?: string;
          jobDescription?: string;
        };

        if (msg.type === "start") {
          if (session) {
            try {
              session.close();
            } catch {
              // ignore
            }
          }
          const validVoices = ["Puck", "Charon", "Kore", "Fenrir", "Zephyr"];
          const chosenVoice = validVoices.includes(msg.voiceName || "")
            ? msg.voiceName!
            : "Kore";

          const langNote =
            msg.language && msg.language !== "English"
              ? ` Conduct the entire spoken interview naturally in ${msg.language}.`
              : "";

          const systemInstruction = `You are a sharp, fair executive hiring manager conducting a live spoken mock interview for "${
            msg.role || "Target Role"
          }"${msg.company ? ` at ${msg.company}` : ""} (${
            msg.difficulty || "Senior"
          } level, Focus: ${msg.focus || "Mixed"}).${langNote}
Keep your spoken turns crisp, conversational, and realistic (2-4 sentences per turn). Start immediately by greeting the candidate briefly and asking your opening interview question tailored to their resume and target role. Give brief constructive follow-up probes based on what they actually say.

CANDIDATE RESUME:
${(msg.resumeText || "Not provided").slice(0, 4000)}

TARGET JOB DESCRIPTION:
${(msg.jobDescription || "Not provided").slice(0, 3000)}${
            msg.companySummary?.trim()
              ? `\n\nCOMPANY RESEARCH BRIEF:\n${msg.companySummary.trim().slice(0, 1500)}`
              : ""
          }${
            msg.projectsText?.trim()
              ? `\n\nDEEP-DIVE PROJECTS:\n${msg.projectsText.trim().slice(0, 1500)}`
              : ""
          }${
            msg.documentsText?.trim()
              ? `\n\nANALYZED DOCUMENTS:\n${msg.documentsText.trim().slice(0, 1800)}`
              : ""
          }`;

          session = await liveAi.live.connect({
            model: "gemini-4-live",
            config: {
              responseModalities: [Modality.AUDIO],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              speechConfig: {
                voiceConfig: {
                  prebuiltVoiceConfig: { voiceName: chosenVoice },
                },
              },
              systemInstruction,
            },
            callbacks: {
              onmessage: (message: LiveServerMessage) => {
                if (closed) return;
                const content = message.serverContent;
                if (content?.inputTranscription?.text) {
                  safeSend({ inputTranscript: content.inputTranscription.text });
                }
                if (content?.outputTranscription?.text) {
                  safeSend({ outputTranscript: content.outputTranscription.text });
                }
                for (const part of content?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    safeSend({ audio: part.inlineData.data });
                  }
                }
                if (content?.interrupted) {
                  safeSend({ interrupted: true });
                }
                if (content?.turnComplete) {
                  safeSend({ turnComplete: true });
                }
              },
              onerror: (err: unknown) => {
                safeSend({
                  error:
                    err instanceof Error
                      ? err.message
                      : "Gemini Live API error.",
                });
              },
              onclose: () => {
                if (!closed) {
                  safeSend({ sessionClosed: true });
                }
              },
            },
          });

          safeSend({ ready: true });
          session.sendRealtimeInput({
            text: "Please greet me briefly and ask the first interview question now.",
          });
          return;
        }

        if (msg.audio && session) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: "audio/pcm;rate=16000" },
          });
        } else if (msg.text && session) {
          session.sendRealtimeInput({ text: msg.text });
        }
      } catch (err) {
        const { message } = formatError(err);
        safeSend({ error: message });
      }
    });

    clientWs.on("close", () => {
      closed = true;
      try {
        session?.close();
      } catch {
        // ignore
      }
      session = null;
    });
  });

  // WebSocket B: Real-Time Speech Translation across 70+ Languages (gemini-4-live-translate)
  liveTranslateWss.on("connection", (clientWs: WebSocket) => {
    let session: Awaited<ReturnType<typeof liveAi.live.connect>> | null = null;
    let closed = false;

    const safeSend = (payload: Record<string, unknown>) => {
      if (clientWs.readyState === WebSocket.OPEN) {
        clientWs.send(JSON.stringify(payload));
      }
    };

    clientWs.on("message", async (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as {
          type?: string;
          audio?: string;
          targetLanguageCode?: string;
          voiceName?: string;
        };

        if (msg.type === "start") {
          if (session) {
            try {
              session.close();
            } catch {
              // ignore
            }
          }

          const targetLanguageCode = msg.targetLanguageCode || "en";
          const validVoices = ["Puck", "Charon", "Kore", "Fenrir", "Zephyr"];
          const presetVoice = validVoices.includes(msg.voiceName || "")
            ? msg.voiceName
            : undefined;

          session = await liveAi.live.connect({
            model: "gemini-4-live-translate",
            config: {
              responseModalities: [Modality.AUDIO],
              inputAudioTranscription: {},
              outputAudioTranscription: {},
              translationConfig: {
                targetLanguageCode,
                echoTargetLanguage: false,
              },
              ...(presetVoice
                ? {
                    speechConfig: {
                      voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: presetVoice },
                      },
                    },
                  }
                : {}),
            },
            callbacks: {
              onmessage: (message: LiveServerMessage) => {
                if (closed) return;
                const content = message.serverContent;
                if (content?.inputTranscription?.text) {
                  safeSend({ inputTranscript: content.inputTranscription.text });
                }
                if (content?.outputTranscription?.text) {
                  safeSend({
                    outputTranscript: content.outputTranscription.text,
                  });
                }
                for (const part of content?.modelTurn?.parts ?? []) {
                  if (part.inlineData?.data) {
                    safeSend({ audio: part.inlineData.data });
                  }
                }
                if (content?.turnComplete) {
                  safeSend({ turnComplete: true });
                }
              },
              onerror: (err: unknown) => {
                safeSend({
                  error:
                    err instanceof Error
                      ? err.message
                      : "Gemini Live Translate error.",
                });
              },
              onclose: () => {
                if (!closed) {
                  safeSend({ sessionClosed: true });
                }
              },
            },
          });

          safeSend({ ready: true });
          return;
        }

        if (msg.audio && session) {
          session.sendRealtimeInput({
            audio: { data: msg.audio, mimeType: "audio/pcm;rate=16000" },
          });
        }
      } catch (err) {
        const { message } = formatError(err);
        safeSend({ error: message });
      }
    });

    clientWs.on("close", () => {
      closed = true;
      try {
        session?.close();
      } catch {
        // ignore
      }
      session = null;
    });
  });

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Ivrqelo server running at http://localhost:${PORT}`);
  });

  const shutdown = () => {
    liveInterviewWss.close();
    liveTranslateWss.close();
    server.close(() => {
      process.exit(0);
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
