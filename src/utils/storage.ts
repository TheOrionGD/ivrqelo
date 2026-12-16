import {
  DEFAULT_SETTINGS,
  DEFAULT_USER_PROFILE,
  EMPTY_PREP_CONTEXT,
} from "../data/presets";
import {
  AnalyzedDocument,
  ChatMessage,
  InterviewPrepContext,
  JobTarget,
  ResumeProfile,
  ScheduledInterview,
  SessionScorecard,
  SubcueSettings,
  UserProfile,
} from "../types";

const KEYS = {
  RESUMES: "subcue_resumes_v3",
  JOBS: "subcue_jobs_v3",
  SCORECARDS: "subcue_scorecards_v3",
  PREP_CONTEXT: "subcue_prep_context_v3",
  SETTINGS: "subcue_settings_v3",
  USER: "subcue_user_v3",
  DOCS: "ivrqelo_docs_v1",
  CHAT: "ivrqelo_chat_v1",
  INTERVIEWS: "ivrqelo_scheduled_interviews_v1",
  NOTIFIED_ALERTS: "ivrqelo_notified_alerts_v1",
  ACTIVE_RESUME_ID: "subcue_active_resume_v3",
  ACTIVE_JOB_ID: "subcue_active_job_v3",
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadUserProfile(): UserProfile {
  const saved = safeParse<Partial<UserProfile> | null>(
    localStorage.getItem(KEYS.USER),
    null
  );
  return { ...DEFAULT_USER_PROFILE, ...(saved || {}) };
}

export function saveUserProfile(user: UserProfile): void {
  localStorage.setItem(KEYS.USER, JSON.stringify(user));
}

export function loadResumes(): ResumeProfile[] {
  return safeParse<ResumeProfile[]>(localStorage.getItem(KEYS.RESUMES), []);
}

export function saveResumes(resumes: ResumeProfile[]): void {
  localStorage.setItem(KEYS.RESUMES, JSON.stringify(resumes));
}

export function loadJobs(): JobTarget[] {
  return safeParse<JobTarget[]>(localStorage.getItem(KEYS.JOBS), []);
}

export function saveJobs(jobs: JobTarget[]): void {
  localStorage.setItem(KEYS.JOBS, JSON.stringify(jobs));
}

export function loadScorecards(): SessionScorecard[] {
  return safeParse<SessionScorecard[]>(
    localStorage.getItem(KEYS.SCORECARDS),
    []
  );
}

export function saveScorecards(scorecards: SessionScorecard[]): void {
  localStorage.setItem(KEYS.SCORECARDS, JSON.stringify(scorecards));
}

export function loadPrepContext(): InterviewPrepContext {
  const saved = safeParse<Partial<InterviewPrepContext> | null>(
    localStorage.getItem(KEYS.PREP_CONTEXT),
    null
  );
  return { ...EMPTY_PREP_CONTEXT, ...(saved || {}) };
}

export function savePrepContext(prep: InterviewPrepContext): void {
  localStorage.setItem(KEYS.PREP_CONTEXT, JSON.stringify(prep));
}

export function loadSettings(): SubcueSettings {
  const saved = safeParse<Partial<SubcueSettings> | null>(
    localStorage.getItem(KEYS.SETTINGS),
    null
  );
  return { ...DEFAULT_SETTINGS, ...(saved || {}) };
}

export function saveSettings(settings: SubcueSettings): void {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}

export function loadAnalyzedDocs(): AnalyzedDocument[] {
  return safeParse<AnalyzedDocument[]>(localStorage.getItem(KEYS.DOCS), []);
}

export function saveAnalyzedDocs(docs: AnalyzedDocument[]): void {
  localStorage.setItem(KEYS.DOCS, JSON.stringify(docs));
}

export function loadChatMessages(): ChatMessage[] {
  return safeParse<ChatMessage[]>(localStorage.getItem(KEYS.CHAT), []);
}

export function saveChatMessages(msgs: ChatMessage[]): void {
  localStorage.setItem(KEYS.CHAT, JSON.stringify(msgs));
}

export function loadScheduledInterviews(): ScheduledInterview[] {
  return safeParse<ScheduledInterview[]>(localStorage.getItem(KEYS.INTERVIEWS), []);
}

export function saveScheduledInterviews(items: ScheduledInterview[]): void {
  localStorage.setItem(KEYS.INTERVIEWS, JSON.stringify(items));
}

export function loadNotifiedAlertKeys(): Record<string, number> {
  const parsed = safeParse<Record<string, number>>(
    localStorage.getItem(KEYS.NOTIFIED_ALERTS),
    {}
  );
  const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const pruned: Record<string, number> = {};
  for (const [k, ts] of Object.entries(parsed)) {
    if (typeof ts === "number" && ts >= cutoff) {
      pruned[k] = ts;
    }
  }
  return pruned;
}

export function saveNotifiedAlertKeys(map: Record<string, number>): void {
  localStorage.setItem(KEYS.NOTIFIED_ALERTS, JSON.stringify(map));
}

export function clearAllWorkspaceData(): void {
  Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
  // Also purge any legacy keys if present
  [
    "subcue_resumes_v2",
    "subcue_jobs_v2",
    "subcue_scorecards_v2",
    "subcue_prep_context_v2",
    "subcue_settings_v2",
    "subcue_user_v2",
    "subcue_active_resume_v2",
    "subcue_active_job_v2",
  ].forEach((k) => localStorage.removeItem(k));
}

export function loadActiveIds(): { resumeId: string; jobId: string } {
  return {
    resumeId: localStorage.getItem(KEYS.ACTIVE_RESUME_ID) || "",
    jobId: localStorage.getItem(KEYS.ACTIVE_JOB_ID) || "",
  };
}

export function saveActiveIds(resumeId: string, jobId: string): void {
  localStorage.setItem(KEYS.ACTIVE_RESUME_ID, resumeId);
  localStorage.setItem(KEYS.ACTIVE_JOB_ID, jobId);
}
