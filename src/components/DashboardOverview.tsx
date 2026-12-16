import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bell,
  BellRing,
  Briefcase,
  CalendarDays,
  Clock,
  FileSearch,
  FileText,
  Globe,
  Laptop,
  Mic,
  Radio,
  Smartphone,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import {
  InterviewPrepContext,
  JobTarget,
  ResumeProfile,
  ScheduledInterview,
  SessionScorecard,
  UserProfile,
  WorkspaceTab,
} from "../types";
import {
  formatScheduledDateTime,
  getInterviewCountdown,
  isInterviewUpcomingOrLive,
  NotificationPermissionStatus,
} from "../utils/interviewAlerts";
import { AnimatePresence, motion } from "motion/react";
import { RevealCard } from "./MotionPrimitives";
import {
  AnimatedStepper,
  AnimatedTags,
  AppDownloadStack,
  BottomUpLetters,
  ContributionGraph,
  DigitRoll,
  GlowHoverCards,
  HolographicFoil,
  NumberFlow,
  RevealText,
  ScrollRevealParagraph,
  SpringScaleIn,
  TiltCard,
} from "./ui-kit";

interface DashboardOverviewProps {
  user: UserProfile;
  resumes: ResumeProfile[];
  jobs: JobTarget[];
  prep: InterviewPrepContext;
  scorecards: SessionScorecard[];
  docsCount?: number;
  scheduledInterviews?: ScheduledInterview[];
  notificationPermission?: NotificationPermissionStatus;
  onRequestNotificationPermission?: () => void;
  onLaunchInterviewCopilot?: (interview: ScheduledInterview) => void;
  onNavigate: (tab: WorkspaceTab) => void;
  onOpenCoach?: () => void;
}

const PLATFORMS = [
  {
    id: "website",
    name: "Website Only",
    spec: "Browser Workspace · Zero Downloads",
    cta: "Website Only Access",
    icon: Globe,
    note: "Ivrqelo runs strictly through this website with zero OS installers, .exe/.dmg packages, or app-store downloads required.",
  },
  {
    id: "desktop",
    name: "Desktop Web",
    spec: "Desktop Browsers · Chrome, Edge & Safari",
    cta: "Use on Desktop Browser",
    icon: Laptop,
    note: "Supports live browser-tab audio capture on Zoom, Google Meet, Microsoft Teams, and WebEx plus the Always-On-Top Floating Widget.",
  },
  {
    id: "mobile",
    name: "Mobile Web",
    spec: "Mobile Browsers · Responsive Web UI",
    cta: "Use on Mobile Browser",
    icon: Smartphone,
    note: "Open this same website URL on your mobile phone or tablet browser for second-screen live cues and Screen-Invisible Audio Mode.",
  },
  {
    id: "widget",
    name: "Web Widget",
    spec: "Always-on-Top PiP & Audio Mode",
    cta: "Launch Floating Web Widget",
    icon: Globe,
    note: "Pop out the Always-On-Top Copilot Widget directly from your browser during live calls with Screen-Visible and Screen-Invisible Audio modes.",
  },
];

export const DashboardOverview: React.FC<DashboardOverviewProps> = ({
  user,
  resumes,
  jobs,
  prep,
  scorecards,
  docsCount = 0,
  scheduledInterviews = [],
  notificationPermission = "default",
  onRequestNotificationPermission,
  onLaunchInterviewCopilot,
  onNavigate,
  onOpenCoach,
}) => {
  const [downloadModal, setDownloadModal] = useState<(typeof PLATFORMS)[number] | null>(
    null
  );
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  useEffect(() => {
    if (scheduledInterviews.length === 0) return;
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [scheduledInterviews.length]);

  const upcomingInterviews = useMemo(() => {
    return scheduledInterviews
      .filter((iv) => isInterviewUpcomingOrLive(iv, nowMs))
      .sort(
        (a, b) =>
          new Date(a.scheduledAtIso).getTime() - new Date(b.scheduledAtIso).getTime()
      );
  }, [scheduledInterviews, nowMs]);

  const nextInterview = upcomingInterviews[0] || null;
  const nextCountdown = nextInterview
    ? getInterviewCountdown(nextInterview, nowMs)
    : null;

  const sessionBuckets = useMemo(() => {
    const arr = Array(28).fill(0);
    scorecards.forEach((_, idx) => {
      const slot = 27 - (idx % 28);
      arr[slot] += 1;
    });
    return arr;
  }, [scorecards]);

  return (
    <div className="space-y-8 max-w-5xl">
      {/* Welcome Banner */}
      <div className="space-y-2.5">
        <h2 className="text-2xl font-bold tracking-tight text-[#231B15] dark:text-[#FAF7F2]">
          <BottomUpLetters
            trigger="mount"
            text={user.name.trim() ? `Welcome back, ${user.name.trim()}` : "Welcome back"}
          />
        </h2>
        <ScrollRevealParagraph
          trigger="mount"
          className="text-sm text-[#5C4D3F] dark:text-[#B9A795]"
          text="Your AI workspace at a glance—connect Resume JSON, Company Intel, Prepared Q&As, Analyzed Docs, Voice Mocks, Scorecards, and Live Copilot."
        />
        <AnimatedTags
          tags={[
            `${resumes.length} Resume${resumes.length === 1 ? "" : "s"}`,
            `${jobs.length} Target JD${jobs.length === 1 ? "" : "s"}`,
            `${prep.preparedQAs.length} Prepared Q&A${prep.preparedQAs.length === 1 ? "" : "s"}`,
            `${docsCount} Analyzed Doc${docsCount === 1 ? "" : "s"}`,
            `${scorecards.length} Scorecard${scorecards.length === 1 ? "" : "s"}`,
            "Unlimited $0 Plan",
          ]}
          activeTag="Unlimited $0 Plan"
        />
      </div>

      {/* Live Prep Checklist Stepper */}
      <AnimatedStepper
        steps={[
          {
            id: "resume",
            label: resumes.length > 0 ? `${resumes.length} Resume JSON ready` : "Upload Resume JSON",
            done: resumes.length > 0,
            action: () => onNavigate("resumes"),
          },
          {
            id: "job",
            label: jobs.length > 0 ? `${jobs.length} Target JD & Brief` : "Add JD & Company Brief",
            done: jobs.length > 0,
            action: () => onNavigate("jds"),
          },
          {
            id: "prepared",
            label:
              prep.preparedQAs.length > 0
                ? `${prep.preparedQAs.length} Prepared Q&As`
                : "Generate Prepared Q&As",
            done: prep.preparedQAs.length > 0,
            action: () => onNavigate("prepared"),
          },
          {
            id: "practice",
            label:
              scorecards.length > 0
                ? `${scorecards.length} Scorecards saved`
                : "Run Live or Voice Mock",
            done: scorecards.length > 0,
            action: () => onNavigate(scorecards.length > 0 ? "records" : "copilot"),
          },
        ]}
      />

      {/* Upcoming Interviews & Live Countdown Card */}
      <section className="bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {nextInterview && nextCountdown ? (
          <>
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#8C5E3C] dark:text-[#D6B892]">
                  <CalendarDays className="w-3.5 h-3.5" />
                  <span>Upcoming Interview ({upcomingInterviews.length})</span>
                </span>
                <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                  · {nextCountdown.label}
                </span>
              </div>
              <div className="text-base font-bold text-[#231B15] dark:text-[#FAF7F2] truncate">
                {nextInterview.company} — {nextInterview.role}
              </div>
              <div className="text-xs text-[#5C4D3F] dark:text-[#B9A795] flex flex-wrap items-center gap-2">
                <span>{formatScheduledDateTime(nextInterview.scheduledAtIso)}</span>
                <span>·</span>
                <span>{nextInterview.roundType}</span>
                <span>·</span>
                <span>{nextInterview.meetingPlatform}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <div className="px-3 py-1.5 rounded-lg bg-[#231B15] dark:bg-[#2B2119] text-[#FAF7F2] border border-[#443629] text-xs font-mono font-bold tabular-nums inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-emerald-400" />
                <span>{nextCountdown.compact}</span>
              </div>
              {notificationPermission === "default" && onRequestNotificationPermission && (
                <button
                  type="button"
                  onClick={onRequestNotificationPermission}
                  className="px-3 py-1.5 text-xs font-semibold text-[#754D30] dark:text-[#E5C6A0] bg-[#EFE3D2] dark:bg-[#2C231B] border border-[#D4C0A6] dark:border-[#4A3B2D] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Enable Alerts</span>
                </button>
              )}
              {notificationPermission === "granted" && (
                <span className="px-2.5 py-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-500/35 rounded-lg inline-flex items-center gap-1">
                  <BellRing className="w-3 h-3" />
                  <span>Alerts On</span>
                </span>
              )}
              <button
                type="button"
                onClick={() =>
                  onLaunchInterviewCopilot
                    ? onLaunchInterviewCopilot(nextInterview)
                    : onNavigate("copilot")
                }
                className="px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Radio className="w-3.5 h-3.5" />
                <span>Launch Copilot</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate("calendar")}
                className="px-3 py-1.5 text-xs font-semibold text-[#231B15] dark:text-[#F5EFE6] border border-[#D4C3AD] dark:border-[#443629] hover:border-[#8C5E3C] rounded-lg cursor-pointer"
              >
                Open Calendar Tracker
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                <CalendarDays className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />
                <span>Interview Calendar &amp; Live Countdown</span>
              </div>
              <p className="text-xs text-[#5C4D3F] dark:text-[#B9A795]">
                Schedule upcoming interview rounds to track per-second countdowns and receive browser reminder alerts.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("calendar")}
              className="px-3.5 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#2C221B] dark:bg-[#8C5E3C] hover:bg-[#3F3127] dark:hover:bg-[#754D30] rounded-lg inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center cursor-pointer"
            >
              <CalendarDays className="w-3.5 h-3.5" />
              <span>Open Calendar Tracker</span>
            </button>
          </>
        )}
      </section>

      {/* Website-Only Access */}
      <section className="bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-6 space-y-5">
        <div>
          <h3 className="text-base font-bold text-[#231B15] dark:text-[#FAF7F2]">
            <RevealText trigger="mount" text="Available as Web App · Mobile, Desktop & Website Only" />
          </h3>
          <p className="text-sm text-[#5C4D3F] dark:text-[#B9A795] mt-1">
            Ivrqelo is available on Website Only—run the full workspace directly from
            any Mobile browser, Desktop browser, or this Website with zero installers.
          </p>
        </div>

        <AppDownloadStack
          platforms={PLATFORMS.map((p) => ({
            id: p.id,
            name: p.cta,
            spec: p.spec,
            onClick: () => setDownloadModal(p),
          }))}
        />

        <p className="text-xs text-[#7A6A5B] dark:text-[#A89786]">
          Website-only availability: open this site in any desktop or mobile browser—no
          separate native downloads required.
        </p>
      </section>

      {/* Account Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <HolographicFoil className="bg-[#FAF7F2] dark:bg-[#1E1813] p-5 flex flex-col justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[#7A6A5B] dark:text-[#A89786] mb-1">
              Current Plan
            </div>
            <div className="text-lg font-bold text-[#231B15] dark:text-[#FAF7F2]">
              Unlimited Premium
            </div>
            <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 mt-1">
              Active · Free ($0 / unlimited credits)
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigate("subscription")}
            className="text-xs font-semibold text-[#8C5E3C] dark:text-[#D6B892] hover:underline self-start cursor-pointer"
          >
            View plan details
          </button>
        </HolographicFoil>

        <TiltCard>
          <GlowHoverCards className="h-full bg-[#FAF7F2] dark:bg-[#1E1813] p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-[#7A6A5B] dark:text-[#A89786] mb-1">
                Resumes
              </div>
              <div className="text-2xl font-bold text-[#231B15] dark:text-[#FAF7F2] tabular-nums">
                <DigitRoll value={resumes.length} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("resumes")}
              className="text-xs font-semibold text-[#8C5E3C] dark:text-[#D6B892] hover:underline self-start cursor-pointer"
            >
              Manage resumes
            </button>
          </GlowHoverCards>
        </TiltCard>

        <TiltCard>
          <GlowHoverCards className="h-full bg-[#FAF7F2] dark:bg-[#1E1813] p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-[#7A6A5B] dark:text-[#A89786] mb-1">
                Job Descriptions
              </div>
              <div className="text-2xl font-bold text-[#231B15] dark:text-[#FAF7F2] tabular-nums">
                <NumberFlow value={jobs.length} />
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("jds")}
              className="text-xs font-semibold text-[#8C5E3C] dark:text-[#D6B892] hover:underline self-start cursor-pointer"
            >
              Manage JDs
            </button>
          </GlowHoverCards>
        </TiltCard>
      </div>

      {/* Real Session Activity Contribution Graph */}
      <ContributionGraph
        values={sessionBuckets}
        title="Recorded Interview & Mock Activity"
      />

      {/* Quick Actions */}
      <section className="space-y-3">
        <h3 className="text-base font-bold text-[#231B15] dark:text-[#FAF7F2]">
          <RevealText trigger="mount" text="Quick Actions" />
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <RevealCard delay={0.04} className="flex">
            <TiltCard className="w-full flex">
              <GlowHoverCards className="w-full bg-[#FAF7F2] dark:bg-[#1E1813]">
                <button
                  type="button"
                  onClick={() => onNavigate("resumes")}
                  className="w-full h-full text-left p-5 flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <Upload className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />
                    <ArrowRight className="w-4 h-4 text-[#8A7968]" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                      Upload &amp; Optimize Resume
                    </div>
                    <div className="text-xs text-[#6D5D4E] dark:text-[#B9A795] mt-0.5">
                      Parse PDF, Word, Excel, Slides, or Image into JSON + AI Bullet &amp; ATS Match
                    </div>
                  </div>
                </button>
              </GlowHoverCards>
            </TiltCard>
          </RevealCard>

          <RevealCard delay={0.08} className="flex">
            <TiltCard className="w-full flex">
              <GlowHoverCards className="w-full bg-[#FAF7F2] dark:bg-[#1E1813]">
                <button
                  type="button"
                  onClick={() => onNavigate("jds")}
                  className="w-full h-full text-left p-5 flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <Briefcase className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />
                    <ArrowRight className="w-4 h-4 text-[#8A7968]" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                      JD &amp; Company Brief
                    </div>
                    <div className="text-xs text-[#6D5D4E] dark:text-[#B9A795] mt-0.5">
                      Live Google Search + URL Context research &amp; deep-dive projects
                    </div>
                  </div>
                </button>
              </GlowHoverCards>
            </TiltCard>
          </RevealCard>

          <RevealCard delay={0.12} className="flex">
            <TiltCard className="w-full flex">
              <GlowHoverCards className="w-full bg-[#FAF7F2] dark:bg-[#1E1813]">
                <button
                  type="button"
                  onClick={() => onNavigate("docs")}
                  className="w-full h-full text-left p-5 flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <FileSearch className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                    <ArrowRight className="w-4 h-4 text-[#8A7968]" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                      Analyze Docs &amp; Files ({docsCount})
                    </div>
                    <div className="text-xs text-[#6D5D4E] dark:text-[#B9A795] mt-0.5">
                      Extract PDF, Word, Excel &amp; Slides for Coach, Copilot &amp; Mocks
                    </div>
                  </div>
                </button>
              </GlowHoverCards>
            </TiltCard>
          </RevealCard>

          <RevealCard delay={0.16} className="flex">
            <TiltCard className="w-full flex">
              <GlowHoverCards className="w-full bg-[#FAF7F2] dark:bg-[#1E1813]">
                <button
                  type="button"
                  onClick={() => onOpenCoach?.()}
                  className="w-full h-full text-left p-5 flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <Sparkles className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />
                    <ArrowRight className="w-4 h-4 text-[#8A7968]" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                      Ask Gemini Career Coach
                    </div>
                    <div className="text-xs text-[#6D5D4E] dark:text-[#B9A795] mt-0.5">
                      Grounded in Resume, JD, Brief, Prepared Q&amp;As, Docs &amp; Scorecards
                    </div>
                  </div>
                </button>
              </GlowHoverCards>
            </TiltCard>
          </RevealCard>

          <RevealCard delay={0.2} className="flex">
            <TiltCard className="w-full flex">
              <GlowHoverCards className="w-full bg-[#FAF7F2] dark:bg-[#1E1813]">
                <button
                  type="button"
                  onClick={() => onNavigate("mock")}
                  className="w-full h-full text-left p-5 flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <Mic className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                    <ArrowRight className="w-4 h-4 text-[#8A7968]" />
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                      Voice &amp; 3D Mock Interview
                    </div>
                    <div className="text-xs text-[#6D5D4E] dark:text-[#B9A795] mt-0.5">
                      Live duplex voice or Turn-by-Turn Coach in 31 languages (5 voices)
                    </div>
                  </div>
                </button>
              </GlowHoverCards>
            </TiltCard>
          </RevealCard>

          <RevealCard delay={0.24} className="flex">
            <TiltCard className="w-full flex">
              <button
                type="button"
                onClick={() => onNavigate("copilot")}
                className="w-full text-left bg-[#2C221B] dark:bg-[#8C5E3C] text-[#FAF7F2] border border-[#443629] dark:border-[#A6744D] hover:bg-[#3B2E24] dark:hover:bg-[#754D30] rounded-xl p-5 transition-colors flex flex-col justify-between gap-3 cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <Radio className="w-4 h-4 text-[#D6B892] dark:text-[#FAF7F2]" />
                  <ArrowRight className="w-4 h-4 text-[#CBBAA6] dark:text-white/80" />
                </div>
                <div>
                  <div className="text-sm font-bold text-[#FAF7F2]">
                    Launch Live Copilot
                  </div>
                  <div className="text-xs text-[#DECDB8] dark:text-white/90 mt-0.5">
                    Auto-VAD captions, 74-lang translation, Spoken answers &amp; Always-On-Top Widget
                  </div>
                </div>
              </button>
            </TiltCard>
          </RevealCard>
        </div>
      </section>

      {/* Platform Companion Modal */}
      <AnimatePresence>
        {downloadModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setDownloadModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#1B140E]/60 backdrop-blur-xs p-4"
          >
            <SpringScaleIn trigger="mount" className="max-w-md w-full">
              <div
                onClick={(e) => e.stopPropagation()}
                className="bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#443629] rounded-xl w-full p-6 space-y-4 shadow-xl"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-xs font-medium text-[#8C5E3C] dark:text-[#D6B892]">
                      Website-Only App · {downloadModal.name}
                    </div>
                    <h4 className="text-lg font-bold text-[#231B15] dark:text-[#FAF7F2] mt-0.5">
                      {downloadModal.cta}
                    </h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDownloadModal(null)}
                    className="p-1 text-[#7A6A5B] hover:text-[#231B15] dark:hover:text-[#FAF7F2] cursor-pointer"
                    aria-label="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-xs text-[#5C4D3F] dark:text-[#D5C6B5] leading-relaxed">
                  {downloadModal.note} Launch the full hands-free Live Copilot right here
                  in your browser with Mic &amp; Browser Tab capture and the Always-On-Top Widget.
                </p>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setDownloadModal(null)}
                    className="px-3.5 py-2 text-xs font-medium text-[#5C4D3F] dark:text-[#B9A795] hover:text-[#231B15] dark:hover:text-[#FAF7F2] cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDownloadModal(null);
                      onNavigate("copilot");
                    }}
                    className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Open Live Copilot Now</span>
                  </button>
                </div>
              </div>
            </SpringScaleIn>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
