import { ProjectDeepDive, ResumeProfile } from "../types";
import { apiUrl } from "./apiClient";
import { blobToBase64 } from "./audio";

interface ParsedResumeResponse {
  title?: string;
  fullName?: string;
  headline?: string;
  email?: string;
  phone?: string;
  location?: string;
  linkedin?: string;
  website?: string;
  summary?: string;
  skills?: string[];
  experience?: Array<{
    company: string;
    role: string;
    location: string;
    period: string;
    bullets: string[];
  }>;
  education?: Array<{
    school: string;
    degree: string;
    period: string;
  }>;
  extractedProjects?: Array<{
    name: string;
    stack: string;
    details: string;
    metrics: string;
  }>;
}

export async function parseUploadedResumeFile(file: File): Promise<{
  resume: ResumeProfile;
  projects: ProjectDeepDive[];
}> {
  const lower = file.name.toLowerCase();
  let bodyPayload: Record<string, string> = { fileName: file.name };

  if (lower.endsWith(".json")) {
    const text = await file.text();
    const parsedJson = JSON.parse(text) as Partial<ResumeProfile>;
    if (parsedJson.fullName && Array.isArray(parsedJson.experience)) {
      const resume: ResumeProfile = {
        id: `res_${Date.now()}`,
        title: parsedJson.title || file.name.replace(/\.json$/i, ""),
        fullName: parsedJson.fullName,
        headline: parsedJson.headline || "",
        email: parsedJson.email || "",
        phone: parsedJson.phone || "",
        location: parsedJson.location || "",
        linkedin: parsedJson.linkedin || "",
        website: parsedJson.website || "",
        summary: parsedJson.summary || "",
        skills: parsedJson.skills || [],
        experience: parsedJson.experience.map((e, idx) => ({
          id: e.id || `exp_${Date.now()}_${idx}`,
          company: e.company || "",
          role: e.role || "",
          location: e.location || "",
          period: e.period || "",
          bullets: e.bullets || [],
        })),
        education: (parsedJson.education || []).map((ed, idx) => ({
          id: ed.id || `edu_${Date.now()}_${idx}`,
          school: ed.school || "",
          degree: ed.degree || "",
          period: ed.period || "",
        })),
        template: parsedJson.template || "executive",
        paperSize: parsedJson.paperSize || "letter",
        updatedAt: new Date().toISOString().slice(0, 10),
      };
      return { resume, projects: [] };
    }
    bodyPayload = { rawText: text, fileName: file.name };
  } else if (lower.endsWith(".txt") || lower.endsWith(".md")) {
    bodyPayload = { rawText: await file.text(), fileName: file.name };
  } else {
    const base64 = await blobToBase64(file);
    const mimeType =
      file.type ||
      (lower.endsWith(".pdf")
        ? "application/pdf"
        : lower.endsWith(".docx")
        ? "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        : lower.endsWith(".xlsx")
        ? "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        : lower.endsWith(".xls")
        ? "application/vnd.ms-excel"
        : lower.endsWith(".csv")
        ? "text/csv"
        : lower.endsWith(".pptx")
        ? "application/vnd.openxmlformats-officedocument.presentationml.presentation"
        : lower.endsWith(".png")
        ? "image/png"
        : "image/jpeg");
    bodyPayload = { fileBase64: base64, mimeType, fileName: file.name };
  }

  const res = await fetch(apiUrl("/api/resume/parse"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(bodyPayload),
  });

  const data = (await res.json()) as ParsedResumeResponse & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || "Failed to extract resume JSON.");
  }

  const now = Date.now();
  const resume: ResumeProfile = {
    id: `res_${now}`,
    title: data.title || file.name.replace(/\.[^.]+$/, ""),
    fullName: data.fullName || "Candidate",
    headline: data.headline || "",
    email: data.email || "",
    phone: data.phone || "",
    location: data.location || "",
    linkedin: data.linkedin || "",
    website: data.website || "",
    summary: data.summary || "",
    skills: data.skills || [],
    experience: (data.experience || []).map((e, idx) => ({
      id: `exp_${now}_${idx}`,
      company: e.company || "",
      role: e.role || "",
      location: e.location || "",
      period: e.period || "",
      bullets: e.bullets || [],
    })),
    education: (data.education || []).map((ed, idx) => ({
      id: `edu_${now}_${idx}`,
      school: ed.school || "",
      degree: ed.degree || "",
      period: ed.period || "",
    })),
    template: "executive",
    paperSize: "letter",
    updatedAt: new Date().toISOString().slice(0, 10),
  };

  const projects: ProjectDeepDive[] = (data.extractedProjects || []).map(
    (p, idx) => ({
      id: `proj_${now}_${idx}`,
      name: p.name,
      stack: p.stack,
      details: p.details,
      metrics: p.metrics,
    })
  );

  return { resume, projects };
}
