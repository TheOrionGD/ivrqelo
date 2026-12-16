import React, { useEffect, useRef, useState } from "react";
import { MessageSquare, Trash2, X } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { serializeResumeToText } from "../data/presets";
import { apiUrl } from "../utils/apiClient";
import {
  AnalyzedDocument,
  ChatMessage,
  InterviewPrepContext,
  JobTarget,
  ResumeProfile,
  SessionScorecard,
} from "../types";
import { CueMarkdown } from "./CueMarkdown";
import { MOTION_EASE_OUT } from "./motion/motionTokens";
import {
  AgentAvatar,
  AiCitation,
  AiContextMeter,
  AiConversation,
  AiLoader,
  AiMessage,
  AiPromptInput,
  AiResponse,
  AiSuggestions,
  ButtonCopy,
  GooeyPopover,
} from "./ui-kit";

interface GeminiChatbotDrawerProps {
  open: boolean;
  onClose: () => void;
  messages: ChatMessage[];
  onSaveMessages: (next: ChatMessage[]) => void;
  onClearMessages: () => void;
  initialPrompt?: string | null;
  onConsumeInitialPrompt?: () => void;
  resume?: ResumeProfile;
  job?: JobTarget;
  prep: InterviewPrepContext;
  docs: AnalyzedDocument[];
  scorecards: SessionScorecard[];
  responderLanguage?: string;
}

const QUICK_PROMPTS = [
  "Critique my resume fit for this target job",
  "Draft 3 tailored STAR stories from my experience",
  "Summarize my uploaded docs into talking points",
  "Identify weak patterns from my recent scorecards",
];

export const GeminiChatbotDrawer: React.FC<GeminiChatbotDrawerProps> = ({
  open,
  onClose,
  messages,
  onSaveMessages,
  onClearMessages,
  initialPrompt,
  onConsumeInitialPrompt,
  resume,
  job,
  prep,
  docs,
  scorecards,
  responderLanguage = "English",
}) => {
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const prefersReduced = useReducedMotion();
  const endRef = useRef<HTMLDivElement | null>(null);
  const messagesRef = useRef(messages);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth" });
    }
  }, [open, messages.length, prefersReduced]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const sendMessage = async (textOverride?: string) => {
    const query = (textOverride ?? input).trim();
    if (!query || streaming) return;

    setErrorMsg(null);
    if (!textOverride) setInput("");

    const timestamp = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    const contextLabel = job
      ? `${job.company} · ${job.role}`
      : "Workspace Coach";

    const userMsg: ChatMessage = {
      id: `chat_u_${Date.now()}`,
      role: "user",
      text: query,
      contextLabel,
      timestamp,
    };

    const assistantId = `chat_a_${Date.now() + 1}`;
    const placeholderAssistant: ChatMessage = {
      id: assistantId,
      role: "assistant",
      text: "",
      contextLabel,
      timestamp,
    };

    const historySnapshot = messagesRef.current.slice(-14).map((m) => ({
      role: m.role === "assistant" ? ("assistant" as const) : ("user" as const),
      text: m.text,
    }));

    const withBoth = [...messagesRef.current, userMsg, placeholderAssistant];
    messagesRef.current = withBoth;
    onSaveMessages(withBoth);
    setStreaming(true);

    try {
      const documentsText = docs
        .slice(0, 6)
        .map(
          (d) =>
            `Document "${d.fileName}" (${d.fileType}): ${d.summary}\nHooks: ${d.interviewHooks.join("; ")}`
        )
        .join("\n\n");

      const scorecardsText = scorecards
        .slice(0, 4)
        .map(
          (s) =>
            `${s.title} (${s.date}): Overall ${s.overallScore}/100. Summary: ${s.summary}`
        )
        .join("\n");

      const projectsText = prep.projects
        .map((p) => `${p.name} [${p.stack}]: ${p.details} (${p.metrics})`)
        .join("\n");

      const preparedQAsText = prep.preparedQAs
        .map((q) => `Q: ${q.question}\nPoints: ${q.talkingPoints}`)
        .join("\n\n");

      const response = await fetch(apiUrl("/api/chat/stream"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: query,
          history: historySnapshot,
          resumeText: serializeResumeToText(resume),
          jobDescription: job
            ? `${job.role} at ${job.company}\n${job.description}`
            : prep.jobDescription,
          companyName: job?.company || prep.companyName,
          companySummary: prep.companySummary,
          projectsText,
          preparedQAsText,
          documentsText,
          scorecardsText,
          language: responderLanguage,
        }),
      });

      if (!response.ok || !response.body) {
        throw new Error("Coach stream failed.");
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split("\n\n");
        buffer = events.pop() || "";

        for (const ev of events) {
          if (!ev.startsWith("data: ")) continue;
          const payload = JSON.parse(ev.slice(6)) as {
            chunk?: string;
            error?: string;
          };
          if (payload.error) {
            setErrorMsg(payload.error);
          }
          if (payload.chunk) {
            accumulated += payload.chunk;
            const updated = messagesRef.current.map((m) =>
              m.id === assistantId ? { ...m, text: accumulated } : m
            );
            messagesRef.current = updated;
            onSaveMessages(updated);
          }
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to reach Gemini Coach."
      );
      const cleaned = messagesRef.current.filter(
        (m) => !(m.id === assistantId && !m.text.trim())
      );
      messagesRef.current = cleaned;
      onSaveMessages(cleaned);
    } finally {
      setStreaming(false);
    }
  };

  useEffect(() => {
    if (open && initialPrompt && !streaming) {
      const prompt = initialPrompt;
      onConsumeInitialPrompt?.();
      void sendMessage(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialPrompt]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.01 : 0.22 }}
            className="fixed inset-0 bg-[#140F0B]/60 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.aside
            role="dialog"
            aria-modal="true"
            aria-label="Ivrqelo AI Coach Chatbot"
            initial={prefersReduced ? false : { x: "100%" }}
            animate={{ x: 0 }}
            exit={prefersReduced ? { opacity: 0 } : { x: "100%" }}
            transition={{ duration: prefersReduced ? 0.01 : 0.26, ease: MOTION_EASE_OUT }}
            className="relative z-10 w-full max-w-md h-full bg-[#18120E] text-[#F5EFE6] border-l border-[#3A2D22] shadow-2xl flex flex-col"
          >
            {/* Header */}
            <div className="px-4 py-3.5 bg-[#1F1712] border-b border-[#382B20] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <AgentAvatar active={streaming} label="AI" size="md" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-[#FAF7F2] truncate">
                    Gemini Career Coach
                  </div>
                  <div className="text-[11px] text-[#A89786] truncate">
                    Grounded in Resume, JDs, Docs &amp; Scorecards
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <GooeyPopover triggerLabel="Context">
                  <div className="space-y-1.5 text-xs text-[#231B15] dark:text-[#EFE7DA]">
                    <div className="font-bold">Live Grounding Scope</div>
                    <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786]">
                      Resume: {resume ? resume.fullName || resume.title : "None selected"}
                    </div>
                    <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786]">
                      Target Job: {job ? `${job.company} — ${job.role}` : "None selected"}
                    </div>
                    <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786]">
                      Uploaded Docs: {docs.length} · Scorecards: {scorecards.length}
                    </div>
                  </div>
                </GooeyPopover>
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearMessages}
                    title="Clear conversation"
                    className="p-1.5 rounded-md text-[#A89786] hover:text-red-400 hover:bg-white/5 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close AI Coach"
                  className="p-1.5 rounded-md text-[#A89786] hover:text-[#FAF7F2] hover:bg-white/5 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Active Context Grounding Strip */}
            <div className="px-4 py-2.5 bg-[#15100C] border-b border-[#34281E] space-y-2 shrink-0">
              <AiContextMeter
                dark
                segments={[
                  { label: "Resume", active: Boolean(resume) },
                  { label: "Target JD", active: Boolean(job) },
                  { label: "Docs", active: docs.length > 0 },
                  { label: "Scorecards", active: scorecards.length > 0 },
                ]}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                {resume && (
                  <AiCitation
                    label="Resume"
                    detail={resume.fullName || resume.title}
                  />
                )}
                {job && <AiCitation label={`${job.company} · ${job.role}`} />}
                {docs.length > 0 && <AiCitation label={`${docs.length} Docs`} />}
                {scorecards.length > 0 && (
                  <AiCitation label={`${scorecards.length} Scorecards`} />
                )}
              </div>
            </div>

        {/* Messages */}
        <AiConversation className="flex-1 p-4 space-y-3">
          {messages.length === 0 ? (
            <div className="space-y-4 py-4">
              <div className="p-4 rounded-xl bg-[#221A14] border border-[#3A2D22] space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#E5C6A0]">
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Context-Aware Interview Strategy</span>
                </div>
                <p className="text-xs text-[#D5C6B5] leading-relaxed">
                  Ask anything about tailoring your story, rehearsing tough technical or behavioral follow-ups, reviewing uploaded documents, or improving scorecard weaknesses.
                </p>
              </div>
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#A89786]">
                  Quick Prompts
                </div>
                <AiSuggestions
                  dark
                  items={QUICK_PROMPTS}
                  onSelect={(prompt) => void sendMessage(prompt)}
                />
              </div>
            </div>
          ) : (
            messages.map((msg) => (
              <AiMessage
                key={msg.id}
                role={msg.role === "user" ? "candidate" : "assistant"}
                label={msg.role === "user" ? "You" : "Gemini Coach"}
                timestamp={msg.timestamp}
              >
                {msg.role === "assistant" ? (
                  msg.text ? (
                    <div className="space-y-2">
                      <AiResponse streaming={streaming && msg.id === messages[messages.length - 1]?.id}>
                        <CueMarkdown content={msg.text} compact dark />
                      </AiResponse>
                      <div className="flex justify-end">
                        <ButtonCopy
                          value={msg.text}
                          label="Copy"
                          className="border-[#4A3B2D] bg-[#261E17] text-[#EFE7DA] hover:bg-[#34281E]"
                        />
                      </div>
                    </div>
                  ) : (
                    <AiLoader dark label="Thinking with workspace context..." />
                  )
                ) : (
                  <p className="text-xs text-[#FAF7F2] leading-relaxed">
                    {msg.text}
                  </p>
                )}
              </AiMessage>
            ))
          )}
          <div ref={endRef} />
        </AiConversation>

        {errorMsg && (
          <div className="mx-4 mb-2 p-2.5 rounded-lg bg-red-950/60 border border-red-500/40 text-xs text-red-200">
            {errorMsg}
          </div>
        )}

        {/* Composer */}
        <div className="p-3 bg-[#1F1712] border-t border-[#382B20] space-y-2 shrink-0">
          {messages.length > 0 && !streaming && (
            <AiSuggestions
              dark
              items={[
                "Make it more concise",
                "Give me a mock question on this",
              ]}
              onSelect={(prompt) => void sendMessage(prompt)}
            />
          )}
          <AiPromptInput
            dark
            value={input}
            onChange={setInput}
            onSubmit={() => void sendMessage()}
            loading={streaming}
            placeholder="Ask Gemini Coach about your resume, JD, or docs..."
          />
        </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
};
