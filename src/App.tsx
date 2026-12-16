import { useEffect, useMemo, useRef, useState } from "react";
import { BellRing, CalendarDays, Clock, Radio, X } from "lucide-react";
import { AccountView } from "./components/AccountView";
import { AnalyticsView } from "./components/AnalyticsView";
import { DashboardOverview } from "./components/DashboardOverview";
import { DocumentsAnalyzerView } from "./components/DocumentsAnalyzerView";
import { GeminiChatbotDrawer } from "./components/GeminiChatbotDrawer";
import { InterviewCalendarTracker } from "./components/InterviewCalendarTracker";
import { JobDescriptionsView } from "./components/JobDescriptionsView";
import { LandingPage } from "./components/LandingPage";
import { LiveCopilot } from "./components/LiveCopilot";
import { MockInterview } from "./components/MockInterview";
import { MotionStudioView } from "./components/MotionStudioView";
import {
  BillingView,
  CreditsView,
  SubscriptionView,
} from "./components/PlanBillingCreditsViews";
import { PreparedAnswersView } from "./components/PreparedAnswersView";
import { ResumeStudio } from "./components/ResumeStudio";
import {
  CursorFollow,
  DrawingCursor,
  GooeyFilter,
  PagePreloader,
  ScrollProgress,
  StageTransition,
  TransitionVariantName,
} from "./components/ui-kit";
import { WorkspaceShell } from "./components/WorkspaceShell";
import {
  DEFAULT_SETTINGS,
  DEFAULT_USER_PROFILE,
  EMPTY_PREP_CONTEXT,
} from "./data/presets";
import {
  AnalyzedDocument,
  AppView,
  ChatMessage,
  InterviewPrepContext,
  JobTarget,
  ProjectDeepDive,
  ResumeProfile,
  ScheduledInterview,
  SessionScorecard,
  SubcueSettings,
  UserProfile,
  WorkspaceTab,
} from "./types";
import {
  clearAllWorkspaceData,
  loadActiveIds,
  loadAnalyzedDocs,
  loadChatMessages,
  loadJobs,
  loadNotifiedAlertKeys,
  loadPrepContext,
  loadResumes,
  loadScheduledInterviews,
  loadScorecards,
  loadSettings,
  loadUserProfile,
  saveActiveIds,
  saveAnalyzedDocs,
  saveChatMessages,
  saveJobs,
  saveNotifiedAlertKeys,
  savePrepContext,
  saveResumes,
  saveScheduledInterviews,
  saveScorecards,
  saveSettings,
  saveUserProfile,
} from "./utils/storage";
import {
  getNotificationPermissionState,
  isInterviewUpcomingOrLive,
  NotificationPermissionStatus,
  requestBrowserNotificationPermission,
  triggerInterviewBrowserNotification,
} from "./utils/interviewAlerts";

const VALID_TABS: ReadonlySet<WorkspaceTab> = new Set([
  "overview",
  "copilot",
  "mock",
  "calendar",
  "records",
  "resumes",
  "jds",
  "prepared",
  "docs",
  "subscription",
  "billing",
  "credits",
  "account",
  "lab",
]);

function readTabFromUrl(): WorkspaceTab {
  if (typeof window === "undefined") return "overview";
  const raw = new URLSearchParams(window.location.search).get("tab") as WorkspaceTab | null;
  return raw && VALID_TABS.has(raw) ? raw : "overview";
}

export default function App() {
  const isDashboardPath =
    typeof window !== "undefined" &&
    window.location.pathname.startsWith("/dashboard");

  const initialIds = loadActiveIds();
  const [view, setView] = useState<AppView>(
    isDashboardPath ? "workspace" : "landing"
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(() =>
    isDashboardPath ? readTabFromUrl() : "overview"
  );
  const [booting, setBooting] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  });

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem("subcue_dark_mode") === "true";
    } catch {
      return false;
    }
  });
  const [transitionVariant, setTransitionVariant] =
    useState<TransitionVariantName>(() => {
      try {
        return (
          (localStorage.getItem("subcue_transition") as TransitionVariantName) ||
          "aperture-blur"
        );
      } catch {
        return "aperture-blur";
      }
    });
  const [drawingCursorEnabled, setDrawingCursorEnabled] = useState(false);
  const [cursorFollowEnabled, setCursorFollowEnabled] = useState(false);

  const [user, setUser] = useState<UserProfile>(() => loadUserProfile());
  const [resumes, setResumes] = useState<ResumeProfile[]>(() => loadResumes());
  const [jobs, setJobs] = useState<JobTarget[]>(() => loadJobs());
  const [prep, setPrep] = useState<InterviewPrepContext>(() => loadPrepContext());
  const [settings, setSettings] = useState<SubcueSettings>(() => loadSettings());
  const [scorecards, setScorecards] = useState<SessionScorecard[]>(() =>
    loadScorecards()
  );
  const [analyzedDocs, setAnalyzedDocs] = useState<AnalyzedDocument[]>(() =>
    loadAnalyzedDocs()
  );
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>(() =>
    loadChatMessages()
  );
  const [scheduledInterviews, setScheduledInterviews] = useState<
    ScheduledInterview[]
  >(() => loadScheduledInterviews());
  const [notificationPermission, setNotificationPermission] =
    useState<NotificationPermissionStatus>(() =>
      getNotificationPermissionState()
    );
  const [activeInterviewAlert, setActiveInterviewAlert] = useState<{
    alertKey: string;
    interview: ScheduledInterview | null;
    title: string;
    body: string;
    kind: "reminder" | "start" | "test";
  } | null>(null);
  const notifiedAlertsRef = useRef<Record<string, number>>(
    loadNotifiedAlertKeys()
  );

  const [activeResumeId, setActiveResumeId] = useState<string>(initialIds.resumeId);
  const [activeJobId, setActiveJobId] = useState<string>(initialIds.jobId);
  const [selectedScorecardId, setSelectedScorecardId] = useState<string | null>(
    null
  );

  const [coachOpen, setCoachOpen] = useState(false);
  const [coachInitialPrompt, setCoachInitialPrompt] = useState<string | null>(
    null
  );

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    try {
      localStorage.setItem("subcue_dark_mode", String(darkMode));
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem("subcue_transition", transitionVariant);
    } catch {
      // ignore
    }
  }, [transitionVariant]);

  useEffect(() => {
    if (!booting) return;
    const timer = window.setTimeout(() => setBooting(false), 360);
    return () => window.clearTimeout(timer);
  }, [booting]);

  useEffect(() => {
    const onPopState = () => {
      const onDash = window.location.pathname.startsWith("/dashboard");
      setView(onDash ? "workspace" : "landing");
      if (onDash) {
        setActiveTab(readTabFromUrl());
      }
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  // Global 1-second background interview alert scheduler
  useEffect(() => {
    const checkAlerts = () => {
      const now = Date.now();
      for (const iv of scheduledInterviews) {
        if (iv.completed || !iv.alertEnabled) continue;
        if (iv.snoozedUntilMs && now < iv.snoozedUntilMs) continue;

        const startMs = new Date(iv.scheduledAtIso).getTime();
        if (Number.isNaN(startMs)) continue;

        const leadMinutes = Math.max(1, iv.reminderMinutesBefore || 15);
        const leadMs = leadMinutes * 60_000;
        const leadKey = `${iv.id}_lead_${leadMinutes}`;
        const startKey = `${iv.id}_start`;

        if (
          now >= startMs - leadMs &&
          now < startMs &&
          !notifiedAlertsRef.current[leadKey]
        ) {
          const minsLeft = Math.max(1, Math.ceil((startMs - now) / 60_000));
          const title = `Interview in ${minsLeft}m: ${iv.company}`;
          const body = `${iv.role} (${iv.roundType}) on ${iv.meetingPlatform}. Click to open Live Copilot.`;

          notifiedAlertsRef.current[leadKey] = now;
          saveNotifiedAlertKeys(notifiedAlertsRef.current);

          triggerInterviewBrowserNotification({
            title,
            body,
            tag: leadKey,
            onClick: () => {
              setView("workspace");
              selectWorkspaceTab("copilot");
            },
          });

          setActiveInterviewAlert({
            alertKey: leadKey,
            interview: iv,
            title,
            body,
            kind: "reminder",
          });
          break;
        }

        if (
          now >= startMs &&
          now < startMs + 5 * 60_000 &&
          !notifiedAlertsRef.current[startKey]
        ) {
          const title = `Interview Starting Now: ${iv.company}`;
          const body = `${iv.role} (${iv.roundType}) on ${iv.meetingPlatform} is live.`;

          notifiedAlertsRef.current[startKey] = now;
          saveNotifiedAlertKeys(notifiedAlertsRef.current);

          triggerInterviewBrowserNotification({
            title,
            body,
            tag: startKey,
            onClick: () => {
              setView("workspace");
              selectWorkspaceTab("copilot");
            },
          });

          setActiveInterviewAlert({
            alertKey: startKey,
            interview: iv,
            title,
            body,
            kind: "start",
          });
          break;
        }
      }
    };

    checkAlerts();
    const timer = window.setInterval(checkAlerts, 1000);
    return () => window.clearInterval(timer);
  }, [scheduledInterviews]);

  const activeResume =
    resumes.find((r) => r.id === activeResumeId) || resumes[0];
  const activeJob = jobs.find((j) => j.id === activeJobId) || jobs[0];

  const selectWorkspaceTab = (tab: WorkspaceTab) => {
    setActiveTab(tab);
    const targetUrl = tab === "overview" ? "/dashboard" : `/dashboard?tab=${tab}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== targetUrl) {
      window.history.pushState({}, "", targetUrl);
    }
  };

  const handleLaunchWorkspace = (tab: WorkspaceTab = "overview") => {
    setActiveTab(tab);
    setView("workspace");
    const targetUrl = tab === "overview" ? "/dashboard" : `/dashboard?tab=${tab}`;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl !== targetUrl) {
      window.history.pushState({}, "", targetUrl);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToSite = () => {
    setView("landing");
    if (window.location.pathname.startsWith("/dashboard")) {
      window.history.pushState({}, "", "/");
    }
  };

  const handleChangeUser = (next: UserProfile) => {
    setUser(next);
    saveUserProfile(next);
  };

  const handleSaveResumes = (next: ResumeProfile[]) => {
    setResumes(next);
    saveResumes(next);
  };

  const handleSaveJobs = (next: JobTarget[]) => {
    setJobs(next);
    saveJobs(next);
  };

  const handleChangePrep = (next: InterviewPrepContext) => {
    setPrep(next);
    savePrepContext(next);
  };

  const handleChangeSettings = (next: SubcueSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleChangeActiveResume = (id: string) => {
    setActiveResumeId(id);
    saveActiveIds(id, activeJobId);
  };

  const handleChangeActiveJob = (id: string) => {
    setActiveJobId(id);
    saveActiveIds(activeResumeId, id);
    const chosen = jobs.find((j) => j.id === id);
    if (chosen) {
      handleChangePrep({
        ...prep,
        companyName: chosen.company,
        companyUrl: chosen.companyUrl || "",
        companySummary: chosen.companySummary || prep.companySummary,
        roleTitle: chosen.role,
        jobDescription: chosen.description,
      });
    }
  };

  const handleImportParsedResume = (
    parsedResume: ResumeProfile,
    extractedProjects: ProjectDeepDive[]
  ) => {
    const withDefault: ResumeProfile = {
      ...parsedResume,
      isDefault: resumes.length === 0,
    };
    const nextResumes = [withDefault, ...resumes];
    handleSaveResumes(nextResumes);
    setActiveResumeId(withDefault.id);
    saveActiveIds(withDefault.id, activeJobId);

    if (!user.name.trim() && parsedResume.fullName.trim()) {
      handleChangeUser({
        name: parsedResume.fullName.trim(),
        email: user.email.trim() || parsedResume.email.trim(),
      });
    }

    if (extractedProjects.length > 0) {
      handleChangePrep({
        ...prep,
        projects: [...extractedProjects, ...prep.projects],
      });
    }
  };

  const handleScorecardCreated = (sc: SessionScorecard) => {
    const next = [sc, ...scorecards];
    setScorecards(next);
    saveScorecards(next);
    setSelectedScorecardId(sc.id);
    setActiveTab("records");
  };

  const handleDeleteScorecard = (id: string) => {
    const next = scorecards.filter((s) => s.id !== id);
    setScorecards(next);
    saveScorecards(next);
    if (selectedScorecardId === id) {
      setSelectedScorecardId(null);
    }
  };

  const handleAddAnalyzedDoc = (docItem: AnalyzedDocument) => {
    const next = [docItem, ...analyzedDocs];
    setAnalyzedDocs(next);
    saveAnalyzedDocs(next);
  };

  const handleDeleteAnalyzedDoc = (id: string) => {
    const next = analyzedDocs.filter((d) => d.id !== id);
    setAnalyzedDocs(next);
    saveAnalyzedDocs(next);
  };

  const handleSaveChatMessages = (next: ChatMessage[]) => {
    setChatMessages(next);
    saveChatMessages(next);
  };

  const handleClearChatMessages = () => {
    setChatMessages([]);
    saveChatMessages([]);
  };

  const handleSaveScheduledInterviews = (next: ScheduledInterview[]) => {
    setScheduledInterviews(next);
    saveScheduledInterviews(next);
  };

  const handleRequestNotificationPermission = async (): Promise<NotificationPermissionStatus> => {
    const status = await requestBrowserNotificationPermission();
    setNotificationPermission(status);
    return status;
  };

  const handleSendTestNotification = async () => {
    let status = notificationPermission;
    if (status === "default") {
      status = await handleRequestNotificationPermission();
    }
    const title = "Ivrqelo Interview Alert Ready";
    const body =
      status === "granted"
        ? "Browser notifications and countdown timers are active for your upcoming interviews."
        : "In-app countdown alerts are active. Allow notifications in browser settings for OS banners.";

    triggerInterviewBrowserNotification({
      title,
      body,
      tag: `ivrqelo_test_${Date.now()}`,
      onClick: () => {
        setView("workspace");
        selectWorkspaceTab("calendar");
      },
    });

    setActiveInterviewAlert({
      alertKey: `test_${Date.now()}`,
      interview: null,
      title,
      body,
      kind: "test",
    });
  };

  const handleLaunchCopilotForInterview = (iv: ScheduledInterview) => {
    handleChangePrep({
      ...prep,
      companyName: iv.company,
      roleTitle: iv.role,
    });
    setActiveInterviewAlert(null);
    selectWorkspaceTab("copilot");
  };

  const handleLaunchMockForInterview = (iv: ScheduledInterview) => {
    handleChangePrep({
      ...prep,
      companyName: iv.company,
      roleTitle: iv.role,
    });
    setActiveInterviewAlert(null);
    selectWorkspaceTab("mock");
  };

  const handleSnoozeActiveAlert = () => {
    if (!activeInterviewAlert) return;
    const targetIv = activeInterviewAlert.interview;
    if (targetIv) {
      const snoozeUntil = Date.now() + 5 * 60_000;
      const updated = scheduledInterviews.map((item) =>
        item.id === targetIv.id ? { ...item, snoozedUntilMs: snoozeUntil } : item
      );
      handleSaveScheduledInterviews(updated);
      delete notifiedAlertsRef.current[activeInterviewAlert.alertKey];
      saveNotifiedAlertKeys(notifiedAlertsRef.current);
    }
    setActiveInterviewAlert(null);
  };

  const upcomingInterviewsCount = useMemo(
    () => scheduledInterviews.filter((iv) => isInterviewUpcomingOrLive(iv)).length,
    [scheduledInterviews]
  );

  const handleOpenCoach = (prompt?: string) => {
    if (prompt) setCoachInitialPrompt(prompt);
    setCoachOpen(true);
  };

  const handleExportWorkspaceJson = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      user,
      resumes,
      jobs,
      prep,
      settings,
      scorecards,
      analyzedDocs,
      chatMessages,
      scheduledInterviews,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ivrqelo_workspace_backup.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetAllData = () => {
    clearAllWorkspaceData();
    setUser(DEFAULT_USER_PROFILE);
    setResumes([]);
    setJobs([]);
    setPrep(EMPTY_PREP_CONTEXT);
    setSettings(DEFAULT_SETTINGS);
    setScorecards([]);
    setAnalyzedDocs([]);
    setChatMessages([]);
    setScheduledInterviews([]);
    notifiedAlertsRef.current = {};
    setActiveInterviewAlert(null);
    setActiveResumeId("");
    setActiveJobId("");
    setSelectedScorecardId(null);
  };

  return (
    <>
      <PagePreloader visible={booting} />
      <ScrollProgress />
      <GooeyFilter />
      <DrawingCursor enabled={drawingCursorEnabled} />
      <CursorFollow enabled={cursorFollowEnabled} />

      <StageTransition transitionKey={view} variant={transitionVariant}>
        {view === "landing" ? (
          <LandingPage
            onLaunchWorkspace={handleLaunchWorkspace}
            darkMode={darkMode}
            onToggleDark={setDarkMode}
            transitionVariant={transitionVariant}
            onChangeTransitionVariant={setTransitionVariant}
            resumesCount={resumes.length}
            jobsCount={jobs.length}
            preparedCount={prep.preparedQAs.length}
          />
        ) : (
          <WorkspaceShell
            activeTab={activeTab}
            onSelectTab={selectWorkspaceTab}
            onBackToSite={handleBackToSite}
            user={user}
            settings={settings}
            resumes={resumes}
            jobs={jobs}
            prep={prep}
            scorecards={scorecards}
            docsCount={analyzedDocs.length}
            chatCount={chatMessages.length}
            upcomingInterviewsCount={upcomingInterviewsCount}
            onOpenCoach={() => handleOpenCoach()}
            activeResumeId={activeResume?.id || ""}
            activeJobId={activeJob?.id || ""}
            onChangeActiveResume={handleChangeActiveResume}
            onChangeActiveJob={handleChangeActiveJob}
            darkMode={darkMode}
            onToggleDark={setDarkMode}
            transitionVariant={transitionVariant}
          >
            {activeTab === "overview" && (
              <DashboardOverview
                user={user}
                resumes={resumes}
                jobs={jobs}
                prep={prep}
                scorecards={scorecards}
                docsCount={analyzedDocs.length}
                scheduledInterviews={scheduledInterviews}
                notificationPermission={notificationPermission}
                onRequestNotificationPermission={() => {
                  void handleRequestNotificationPermission();
                }}
                onLaunchInterviewCopilot={handleLaunchCopilotForInterview}
                onNavigate={selectWorkspaceTab}
                onOpenCoach={() => handleOpenCoach()}
              />
            )}

            {activeTab === "copilot" && (
              <LiveCopilot
                resume={activeResume}
                prep={prep}
                docs={analyzedDocs}
                settings={settings}
                onChangePrep={handleChangePrep}
                onChangeSettings={handleChangeSettings}
                onEditPrep={() => setActiveTab("jds")}
                onScorecardCreated={handleScorecardCreated}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === "mock" && (
              <MockInterview
                resume={activeResume}
                job={activeJob}
                prep={prep}
                docs={analyzedDocs}
                settings={settings}
                onScorecardCreated={handleScorecardCreated}
                onNavigate={setActiveTab}
              />
            )}

            {activeTab === "calendar" && (
              <InterviewCalendarTracker
                interviews={scheduledInterviews}
                jobs={jobs}
                notificationPermission={notificationPermission}
                onRequestNotificationPermission={handleRequestNotificationPermission}
                onSendTestNotification={() => {
                  void handleSendTestNotification();
                }}
                onSaveInterviews={handleSaveScheduledInterviews}
                onLaunchCopilotForInterview={handleLaunchCopilotForInterview}
                onLaunchMockForInterview={handleLaunchMockForInterview}
              />
            )}

            {activeTab === "records" && (
              <AnalyticsView
                scorecards={scorecards}
                selectedId={selectedScorecardId}
                onSelectScorecard={setSelectedScorecardId}
                onDeleteScorecard={handleDeleteScorecard}
                onAskCoach={(prompt) => handleOpenCoach(prompt)}
                transitionVariant={transitionVariant}
              />
            )}

            {activeTab === "resumes" && (
              <ResumeStudio
                resumes={resumes}
                jobs={jobs}
                activeResumeId={activeResume?.id || ""}
                activeJobId={activeJob?.id || ""}
                onSaveResumes={handleSaveResumes}
                onSelectActiveResume={handleChangeActiveResume}
                onImportParsedResume={handleImportParsedResume}
              />
            )}

            {activeTab === "jds" && (
              <JobDescriptionsView
                jobs={jobs}
                activeJobId={activeJob?.id || ""}
                prep={prep}
                onSaveJobs={handleSaveJobs}
                onSelectActiveJob={handleChangeActiveJob}
                onChangePrep={handleChangePrep}
                onLaunchCopilot={() => setActiveTab("copilot")}
                onNavigatePrepared={() => setActiveTab("prepared")}
              />
            )}

            {activeTab === "prepared" && (
              <PreparedAnswersView
                prep={prep}
                resume={activeResume}
                settings={settings}
                onChangePrep={handleChangePrep}
              />
            )}

            {activeTab === "docs" && (
              <DocumentsAnalyzerView
                docs={analyzedDocs}
                targetRole={
                  activeJob
                    ? `${activeJob.role}${activeJob.company ? ` at ${activeJob.company}` : ""}`
                    : prep.roleTitle
                }
                onAddDoc={handleAddAnalyzedDoc}
                onDeleteDoc={handleDeleteAnalyzedDoc}
                onAskCoachAboutDoc={(prompt) => handleOpenCoach(prompt)}
              />
            )}

            {activeTab === "subscription" && (
              <SubscriptionView onNavigate={setActiveTab} />
            )}

            {activeTab === "billing" && <BillingView />}

            {activeTab === "credits" && (
              <CreditsView onNavigate={setActiveTab} />
            )}

            {activeTab === "account" && (
              <AccountView
                user={user}
                settings={settings}
                prep={prep}
                onChangeUser={handleChangeUser}
                onChangeSettings={handleChangeSettings}
                onChangePrep={handleChangePrep}
                onExportWorkspaceJson={handleExportWorkspaceJson}
                onResetAllData={handleResetAllData}
              />
            )}

            {activeTab === "lab" && (
              <MotionStudioView
                user={user}
                resumes={resumes}
                jobs={jobs}
                prep={prep}
                scorecards={scorecards}
                settings={settings}
                darkMode={darkMode}
                onToggleDark={setDarkMode}
                transitionVariant={transitionVariant}
                onChangeTransitionVariant={setTransitionVariant}
                drawingCursor={drawingCursorEnabled}
                onToggleDrawingCursor={setDrawingCursorEnabled}
                cursorFollow={cursorFollowEnabled}
                onToggleCursorFollow={setCursorFollowEnabled}
                onNavigate={setActiveTab}
              />
            )}
          </WorkspaceShell>
        )}
      </StageTransition>

      <GeminiChatbotDrawer
        open={coachOpen}
        onClose={() => setCoachOpen(false)}
        messages={chatMessages}
        onSaveMessages={handleSaveChatMessages}
        onClearMessages={handleClearChatMessages}
        initialPrompt={coachInitialPrompt}
        onConsumeInitialPrompt={() => setCoachInitialPrompt(null)}
        resume={activeResume}
        job={activeJob}
        prep={prep}
        docs={analyzedDocs}
        scorecards={scorecards}
        responderLanguage={settings.responderLanguage}
      />

      {activeInterviewAlert && (
        <div
          role="alert"
          className="fixed top-4 right-4 z-50 max-w-sm w-[calc(100vw-2rem)] rounded-2xl bg-[#231B15] text-[#FAF7F2] border border-[#4A3B2D] shadow-2xl p-4 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="p-2 rounded-xl bg-[#8C5E3C]/25 text-[#D6B892] shrink-0">
                <BellRing className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#FAF7F2] leading-snug">
                  {activeInterviewAlert.title}
                </div>
                <p className="text-[11px] text-[#DECDB8] mt-1 leading-relaxed">
                  {activeInterviewAlert.body}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label="Dismiss interview alert"
              onClick={() => setActiveInterviewAlert(null)}
              className="p-1 text-[#B9A795] hover:text-[#FAF7F2] rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {activeInterviewAlert.interview ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    handleLaunchCopilotForInterview(activeInterviewAlert.interview!)
                  }
                  className="px-3 py-1.5 text-[11px] font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  <Radio className="w-3 h-3" />
                  <span>Launch Copilot</span>
                </button>
                <button
                  type="button"
                  onClick={handleSnoozeActiveAlert}
                  className="px-2.5 py-1.5 text-[11px] font-medium text-[#F5EFE6] bg-[#33271E] hover:bg-[#413226] border border-[#4D3D2F] rounded-lg inline-flex items-center gap-1 cursor-pointer"
                >
                  <Clock className="w-3 h-3 text-amber-300" />
                  <span>Snooze 5m</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setActiveInterviewAlert(null);
                  handleLaunchWorkspace("calendar");
                }}
                className="px-3 py-1.5 text-[11px] font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg inline-flex items-center gap-1 cursor-pointer"
              >
                <CalendarDays className="w-3 h-3" />
                <span>Open Calendar</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setActiveInterviewAlert(null)}
              className="px-2.5 py-1.5 text-[11px] font-medium text-[#B9A795] hover:text-[#FAF7F2] ml-auto cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </>
  );
}
