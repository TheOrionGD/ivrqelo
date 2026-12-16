import {
  AnalyzedDocument,
  InterviewPrepContext,
  ProjectDeepDive,
  ResumeProfile,
  SubcueSettings,
  UserProfile,
} from "../types";

export interface LanguageOption {
  code: string;
  label: string;
  nativeLabel: string;
}

export const SUBCUE_LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: "EN", label: "English", nativeLabel: "English" },
  { code: "ZH-CN", label: "Mandarin Chinese", nativeLabel: "简体中文" },
  { code: "ZH-TW", label: "Traditional Chinese", nativeLabel: "繁體中文" },
  { code: "JA", label: "Japanese", nativeLabel: "日本語" },
  { code: "KO", label: "Korean", nativeLabel: "한국어" },
  { code: "FR", label: "French", nativeLabel: "Français" },
  { code: "ES", label: "Spanish", nativeLabel: "Español" },
  { code: "DE", label: "German", nativeLabel: "Deutsch" },
  { code: "PT", label: "Portuguese", nativeLabel: "Português" },
  { code: "HI", label: "Hindi", nativeLabel: "हिन्दी" },
  { code: "VI", label: "Vietnamese", nativeLabel: "Tiếng Việt" },
  { code: "RU", label: "Russian", nativeLabel: "Русский" },
  { code: "FIL", label: "Filipino", nativeLabel: "Filipino" },
  { code: "TH", label: "Thai", nativeLabel: "ไทย" },
  { code: "ID", label: "Indonesian", nativeLabel: "Bahasa Indonesia" },
  { code: "TR", label: "Turkish", nativeLabel: "Türkçe" },
  { code: "NL", label: "Dutch", nativeLabel: "Nederlands" },
  { code: "IT", label: "Italian", nativeLabel: "Italiano" },
  { code: "PL", label: "Polish", nativeLabel: "Polski" },
  { code: "UK", label: "Ukrainian", nativeLabel: "Українська" },
  { code: "RO", label: "Romanian", nativeLabel: "Română" },
  { code: "SV", label: "Swedish", nativeLabel: "Svenska" },
  { code: "EL", label: "Greek", nativeLabel: "Ελληνικά" },
  { code: "CS", label: "Czech", nativeLabel: "Čeština" },
  { code: "HU", label: "Hungarian", nativeLabel: "Magyar" },
  { code: "AR", label: "Arabic", nativeLabel: "العربية" },
  { code: "UR", label: "Urdu", nativeLabel: "اردو" },
  { code: "HE", label: "Hebrew", nativeLabel: "עברית" },
  { code: "FI", label: "Finnish", nativeLabel: "Suomi" },
  { code: "DA", label: "Danish", nativeLabel: "Dansk" },
  { code: "NO", label: "Norwegian", nativeLabel: "Norsk" },
];

export const SUBCUE_LANGUAGES = SUBCUE_LANGUAGE_OPTIONS.map((l) => l.label);

export const DEFAULT_USER_PROFILE: UserProfile = {
  name: "",
  email: "",
};

export const DEFAULT_SETTINGS: SubcueSettings = {
  uiLanguageCode: "EN",
  interviewerLanguage: "English",
  responderLanguage: "English",
  autoTrigger: true,
  triggerHotkey: "RightShift",
  stealthHideHotkey: "AltH",
  voiceCalibrated: false,
  voiceEnergyBaseline: 6,
  localPrivacyMode: true,
  copilotMode: "screen-visible",
  audioInputDeviceId: "",
  audioOutputDeviceId: "",
  ttsVoiceName: "Kore",
  echoGuardEnabled: true,
};

export const EMPTY_PREP_CONTEXT: InterviewPrepContext = {
  companyName: "",
  companyUrl: "",
  companySummary: "",
  roleTitle: "",
  jobDescription: "",
  projects: [],
  preparedQAs: [],
  silenceCutoffMs: 1400,
  responseStyle: "standard",
  researchSources: [],
};

export function createBlankResumeProfile(): ResumeProfile {
  const formattedDate = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return {
    id: `res_${Date.now()}`,
    title: "Untitled Resume",
    isDefault: false,
    fullName: "",
    headline: "",
    email: "",
    phone: "",
    location: "",
    linkedin: "",
    website: "",
    summary: "",
    skills: [],
    experience: [],
    education: [],
    template: "onyx",
    paperSize: "letter",
    updatedAt: formattedDate,
  };
}

export function serializeResumeToText(resume?: ResumeProfile | null): string {
  if (!resume) return "No resume uploaded yet.";

  const metaParts = [
    resume.location?.trim(),
    resume.linkedin?.trim(),
    resume.website?.trim(),
  ].filter(Boolean);

  const expText = resume.experience
    .map(
      (e) =>
        `${e.role} at ${e.company} (${e.period}, ${e.location})\n${e.bullets
          .filter((b) => b.trim())
          .map((b) => `- ${b}`)
          .join("\n")}`
    )
    .join("\n\n");

  const eduText = resume.education
    .map((ed) => `${ed.degree}, ${ed.school} (${ed.period})`)
    .join("\n");

  return `${resume.fullName || "Candidate"}${resume.headline ? ` — ${resume.headline}` : ""}${
    metaParts.length > 0 ? `\nDetails: ${metaParts.join(" · ")}` : ""
  }
Summary: ${resume.summary || "Not provided"}
Skills: ${resume.skills.join(", ") || "Not provided"}

Experience:
${expText || "Not provided"}

Education:
${eduText || "Not provided"}`;
}

export function serializeProjectsToText(projects: ProjectDeepDive[] = []): string {
  return projects
    .filter((p) => p.name.trim() || p.details.trim())
    .map(
      (p) =>
        `${p.name || "Project"} [${p.stack}]: ${p.details}${
          p.metrics ? ` | Metrics: ${p.metrics}` : ""
        }`
    )
    .join("\n");
}

export function serializeDocsToText(docs: AnalyzedDocument[] = []): string {
  return docs
    .slice(0, 6)
    .map(
      (d) =>
        `Document "${d.fileName}" (${d.fileType}): ${d.summary}${
          d.interviewHooks.length > 0
            ? `\nHooks: ${d.interviewHooks.join("; ")}`
            : ""
        }`
    )
    .join("\n\n");
}
