export type AppView = "landing" | "workspace";
export type WorkspaceTab =
  | "overview"
  | "copilot"
  | "mock"
  | "calendar"
  | "records"
  | "resumes"
  | "jds"
  | "prepared"
  | "docs"
  | "subscription"
  | "billing"
  | "credits"
  | "account"
  | "lab";

export type CopilotModelMode = "fast" | "expert" | "concise";
export type InterviewType =
  | "Behavioral"
  | "System Design"
  | "Technical Coding"
  | "Product Strategy"
  | "Leadership";

export type ResumeTemplateId = "onyx" | "executive" | "classic" | "engineering";

export interface ResumeExperience {
  id: string;
  company: string;
  role: string;
  location: string;
  period: string;
  bullets: string[];
}

export interface ResumeEducation {
  id: string;
  school: string;
  degree: string;
  period: string;
}

export interface ResumeProfile {
  id: string;
  title: string;
  isDefault?: boolean;
  fullName: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  website: string;
  summary: string;
  skills: string[];
  experience: ResumeExperience[];
  education: ResumeEducation[];
  template: ResumeTemplateId;
  paperSize: "letter" | "a4";
  updatedAt: string;
}

export interface JobTarget {
  id: string;
  company: string;
  role: string;
  description: string;
  companySummary?: string;
  companyUrl?: string;
  isDefault?: boolean;
  updatedAt: string;
}

export interface ProjectDeepDive {
  id: string;
  name: string;
  stack: string;
  details: string;
  metrics: string;
}

export interface PreparedQA {
  id: string;
  question: string;
  talkingPoints: string;
  updatedAt?: string;
}

export interface InterviewPrepContext {
  companyName: string;
  companyUrl: string;
  companySummary: string;
  roleTitle: string;
  jobDescription: string;
  projects: ProjectDeepDive[];
  preparedQAs: PreparedQA[];
  silenceCutoffMs: number;
  responseStyle: "concise" | "standard" | "detailed";
  researchSources?: Array<{ title: string; uri: string }>;
}

export interface UserProfile {
  name: string;
  email: string;
}

export type CopilotOperatingMode = "screen-visible" | "screen-invisible";

export interface SubcueSettings {
  uiLanguageCode: string;
  interviewerLanguage: string;
  responderLanguage: string;
  autoTrigger: boolean;
  triggerHotkey: "RightShift" | "Space" | "AltG";
  stealthHideHotkey: "AltH";
  voiceCalibrated: boolean;
  voiceEnergyBaseline: number;
  localPrivacyMode: boolean;
  copilotMode?: CopilotOperatingMode;
  audioInputDeviceId?: string;
  audioOutputDeviceId?: string;
  ttsVoiceName?: string;
  echoGuardEnabled?: boolean;
}

export interface CopilotEntry {
  id: string;
  timestamp: string;
  question: string;
  answer: string;
  modelMode: CopilotModelMode;
}

export interface MockTurn {
  id: string;
  speaker: "interviewer" | "candidate";
  text: string;
  category?: string;
  feedback?: string;
  hint?: string;
  timestamp: string;
}

export interface SessionScorecard {
  id: string;
  title?: string;
  date: string;
  mode: "live" | "mock";
  role: string;
  company: string;
  durationMinutes: number;
  durationLabel?: string;
  creditsUsed?: number;
  overallScore: number;
  clarityScore: number;
  technicalScore: number;
  starScore: number;
  alignmentScore: number;
  summary: string;
  strengths: string[];
  gaps: string[];
  actionPlan: string[];
  transcript: Array<{ speaker: string; text: string }>;
}

export interface AtsMatchResult {
  matchScore: number;
  matchedKeywords: string[];
  missingKeywords: string[];
  recommendations: string[];
}

export interface AnalyzedDocument {
  id: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  summary: string;
  keyInsights: string[];
  interviewHooks: string[];
  extractedText: string;
  dateLabel: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  contextLabel: string;
  timestamp: string;
}

export type InterviewRoundType =
  | "Recruiter Screen"
  | "Technical Coding"
  | "System Design"
  | "Behavioral / Hiring Manager"
  | "Final Loop";

export interface ScheduledInterview {
  id: string;
  company: string;
  role: string;
  roundType: InterviewRoundType;
  scheduledAtIso: string;
  durationMinutes: number;
  meetingPlatform: string;
  meetingLink?: string;
  notes?: string;
  alertEnabled: boolean;
  reminderMinutesBefore: number;
  completed?: boolean;
  snoozedUntilMs?: number;
  createdAt: string;
}
