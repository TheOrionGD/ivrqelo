import React, { useEffect } from "react";
import {
  ArrowLeft,
  BarChart3,
  BookOpenCheck,
  Briefcase,
  CalendarDays,
  CreditCard,
  FileSearch,
  FileText,
  Globe,
  Infinity as InfinityIcon,
  LayoutDashboard,
  Menu,
  MessageSquare,
  Mic,
  Radio,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  InterviewPrepContext,
  JobTarget,
  ResumeProfile,
  SessionScorecard,
  SubcueSettings,
  UserProfile,
  WorkspaceTab,
} from "../types";
import { MOTION_EASE_OUT } from "./motion/motionTokens";
import {
  AnimatedTags,
  BreakpointIndicator,
  CountBadge,
  Dock,
  DynamicIsland,
  GlassCard,
  HolographicFoil,
  MorphIcon,
  ResponsiveCombobox,
  RichPopover,
  StageTransition,
  ThemeToggle,
  TransitionVariantName,
  UserAccountAvatar,
} from "./ui-kit";

interface WorkspaceShellProps {
  activeTab: WorkspaceTab;
  onSelectTab: (tab: WorkspaceTab) => void;
  onBackToSite: () => void;
  user: UserProfile;
  settings: SubcueSettings;
  resumes: ResumeProfile[];
  jobs: JobTarget[];
  prep: InterviewPrepContext;
  scorecards: SessionScorecard[];
  docsCount: number;
  chatCount: number;
  upcomingInterviewsCount?: number;
  onOpenCoach: () => void;
  activeResumeId: string;
  activeJobId: string;
  onChangeActiveResume: (id: string) => void;
  onChangeActiveJob: (id: string) => void;
  darkMode: boolean;
  onToggleDark: (next: boolean) => void;
  transitionVariant: TransitionVariantName;
  children: React.ReactNode;
}

interface NavItem {
  id: WorkspaceTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Workspace",
    items: [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "copilot", label: "Live Copilot", icon: Radio },
      { id: "mock", label: "Mock Interviews", icon: Mic },
      { id: "calendar", label: "Calendar Tracker", icon: CalendarDays },
      { id: "records", label: "Records", icon: BarChart3 },
    ],
  },
  {
    title: "Context & Prep",
    items: [
      { id: "resumes", label: "Resumes", icon: FileText },
      { id: "jds", label: "Job Descriptions", icon: Briefcase },
      { id: "prepared", label: "Prepared Answers", icon: BookOpenCheck },
      { id: "docs", label: "Docs & Files", icon: FileSearch },
    ],
  },
  {
    title: "Plan & Account",
    items: [
      { id: "subscription", label: "Subscription", icon: ShieldCheck },
      { id: "billing", label: "Billing", icon: CreditCard },
      { id: "credits", label: "Credits", icon: InfinityIcon },
      { id: "account", label: "Account", icon: User },
      { id: "lab", label: "UI & Motion Lab", icon: Sparkles },
    ],
  },
];

const TAB_TITLES: Record<WorkspaceTab, string> = {
  overview: "Overview",
  copilot: "Live Copilot",
  mock: "Mock Interviews",
  calendar: "Calendar Tracker",
  records: "Records & Scorecards",
  resumes: "Resumes",
  jds: "Job Descriptions & Company Brief",
  prepared: "Prepared Answers",
  docs: "Docs & Files Analyzer",
  subscription: "Subscription",
  billing: "Billing",
  credits: "Credits",
  account: "Account",
  lab: "UI & Motion Lab",
};

export const WorkspaceShell: React.FC<WorkspaceShellProps> = ({
  activeTab,
  onSelectTab,
  onBackToSite,
  user,
  settings,
  resumes,
  jobs,
  prep,
  scorecards,
  docsCount,
  chatCount,
  upcomingInterviewsCount = 0,
  onOpenCoach,
  activeResumeId,
  activeJobId,
  onChangeActiveResume,
  onChangeActiveJob,
  darkMode,
  onToggleDark,
  transitionVariant,
  children,
}) => {
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: prefersReduced ? "auto" : "smooth" });
  }, [activeTab, prefersReduced]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileNavOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mobileNavOpen]);

  const countForTab = (id: WorkspaceTab): number | null => {
    if (id === "resumes" && resumes.length > 0) return resumes.length;
    if (id === "jds" && jobs.length > 0) return jobs.length;
    if (id === "prepared" && prep.preparedQAs.length > 0)
      return prep.preparedQAs.length;
    if (id === "docs" && docsCount > 0) return docsCount;
    if (id === "records" && scorecards.length > 0) return scorecards.length;
    if (id === "calendar" && upcomingInterviewsCount > 0) return upcomingInterviewsCount;
    return null;
  };

  const renderNavGroups = (scope: "desktop" | "mobile") => (
    <div className="space-y-5">
      {NAV_GROUPS.map((group, gIdx) => (
        <motion.div
          key={group.title}
          initial={scope === "mobile" && !prefersReduced ? { opacity: 0, x: -10 } : false}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.22, delay: scope === "mobile" ? gIdx * 0.05 : 0, ease: MOTION_EASE_OUT }}
        >
          <div className="px-3 mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8A7968] dark:text-[#A89786]">
            {group.title}
          </div>
          <nav className="space-y-0.5" aria-label={group.title}>
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const count = countForTab(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => {
                    onSelectTab(item.id);
                    if (scope === "mobile") setMobileNavOpen(false);
                  }}
                  className={`relative w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? "text-[#6E462A] dark:text-[#FAF7F2] font-semibold"
                      : "text-[#5C4D3F] dark:text-[#CFC0AA] hover:bg-[#EFE7DA] dark:hover:bg-[#292019] hover:text-[#231B15] dark:hover:text-[#FAF7F2]"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId={`workspace-active-nav-${scope}`}
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-[#EFE3D2] dark:bg-[#2D231B] border border-[#D4C0A6] dark:border-[#4A3B2D] -z-0"
                    />
                  )}
                  <span className="relative z-10 flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-transform ${
                        isActive
                          ? "text-[#8C5E3C] dark:text-[#D6B892] scale-105"
                          : "text-[#8A7968] dark:text-[#9E8D7B]"
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {count !== null && (
                    <span className="relative z-10">
                      <CountBadge count={count} />
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </motion.div>
      ))}
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F6F1E9] dark:bg-[#14100D] text-[#231B15] dark:text-[#F5EFE6] flex overflow-x-clip">
      {/* Desktop Sidebar (260px) */}
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-dvh lg:overflow-y-auto w-[260px] shrink-0 flex-col justify-between bg-[#FAF7F2] dark:bg-[#1B1510] border-r border-[#DDD0BE] dark:border-[#3A2D22] p-4">
        <div className="space-y-6">
          <div className="flex items-center justify-between px-2 py-1.5">
            <button
              type="button"
              onClick={onBackToSite}
              className="text-lg font-bold tracking-tight text-[#231B15] dark:text-[#FAF7F2] hover:text-[#8C5E3C] dark:hover:text-[#D6B892] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Ivrqelo
            </button>
            <button
              type="button"
              onClick={onBackToSite}
              title="Back to Website"
              className="p-1.5 text-[#7A6A5B] hover:text-[#231B15] dark:hover:text-[#FAF7F2] rounded-md hover:bg-[#EFE7DA] dark:hover:bg-[#292019] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>

          {renderNavGroups("desktop")}

          {/* Active Context Grounding Selector using ResponsiveCombobox */}
          <div className="pt-4 border-t border-[#DDD0BE] dark:border-[#3A2D22] space-y-3 px-1">
            <div>
              <div className="text-[11px] font-semibold text-[#6D5D4E] dark:text-[#B9A795] mb-1">
                Active Resume
              </div>
              <ResponsiveCombobox
                options={resumes.map((r) => ({
                  value: r.id,
                  label: r.title || r.fullName || "Untitled Resume",
                }))}
                value={activeResumeId}
                placeholder={
                  resumes.length === 0 ? "No resumes uploaded" : "Select resume..."
                }
                onChange={onChangeActiveResume}
              />
            </div>

            <div>
              <div className="text-[11px] font-semibold text-[#6D5D4E] dark:text-[#B9A795] mb-1">
                Target Job
              </div>
              <ResponsiveCombobox
                options={jobs.map((j) => ({
                  value: j.id,
                  label: `${j.company} — ${j.role}`,
                }))}
                value={activeJobId}
                placeholder={
                  jobs.length === 0 ? "No job descriptions" : "Select job target..."
                }
                onChange={onChangeActiveJob}
              />
            </div>

            <AnimatedTags
              tags={[
                `${resumes.length} Resume${resumes.length === 1 ? "" : "s"}`,
                `${jobs.length} Target${jobs.length === 1 ? "" : "s"}`,
              ]}
              onSelect={(tag) =>
                onSelectTab(tag.includes("Resume") ? "resumes" : "jds")
              }
            />
          </div>
        </div>

        {/* Unlimited Plan & Profile Footer */}
        <div className="pt-4 mt-4 border-t border-[#DDD0BE] dark:border-[#3A2D22] space-y-2.5">
          <HolographicFoil className="border-emerald-700/20 dark:border-emerald-900/40">
            <GlassCard className="border-0 bg-[#F2EAE0]/80 dark:bg-[#231B15]/85">
              <button
                type="button"
                onClick={() => onSelectTab("credits")}
                className="w-full text-left p-3 rounded-xl transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                  <InfinityIcon className="w-4 h-4 shrink-0" />
                  <span>Unlimited Credits</span>
                </div>
                <p className="text-[11px] text-[#5C4D3F] dark:text-[#B9A795] mt-0.5">
                  All Pro &amp; Premium features unlocked at $0.
                </p>
              </button>
            </GlassCard>
          </HolographicFoil>

          <UserAccountAvatar
            name={user.name}
            email={user.email}
            onClick={() => onSelectTab("account")}
          />
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: prefersReduced ? 0.01 : 0.2 }}
              className="fixed inset-0 bg-[#1B140E]/55 backdrop-blur-[2px]"
              onClick={() => setMobileNavOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Workspace navigation"
              initial={prefersReduced ? false : { x: "-100%" }}
              animate={{ x: 0 }}
              exit={prefersReduced ? { opacity: 0 } : { x: "-100%" }}
              transition={{ duration: prefersReduced ? 0.01 : 0.24, ease: MOTION_EASE_OUT }}
              className="relative z-10 w-72 bg-[#FAF7F2] dark:bg-[#1B1510] h-full p-4 flex flex-col justify-between border-r border-[#DDD0BE] dark:border-[#3A2D22] overflow-y-auto shadow-2xl"
            >
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-[#231B15] dark:text-[#FAF7F2]">
                    Ivrqelo
                  </span>
                  <button
                    type="button"
                    aria-label="Close navigation menu"
                    onClick={() => setMobileNavOpen(false)}
                    className="p-1.5 rounded-md text-[#6D5D4E] hover:bg-[#EFE7DA] dark:hover:bg-[#292019] cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                {renderNavGroups("mobile")}
              </div>
              <button
                type="button"
                onClick={onBackToSite}
                className="mt-6 w-full py-2 px-3 text-xs font-medium text-[#231B15] dark:text-[#F5EFE6] border border-[#D4C3AD] dark:border-[#3D3025] rounded-lg hover:bg-[#EFE7DA] dark:hover:bg-[#292019] cursor-pointer"
              >
                Back to Website
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Viewport */}
      <div className="flex-1 min-w-0 flex flex-col md:pb-24">
        <header className="h-14 bg-[#FAF7F2] dark:bg-[#1B1510] border-b border-[#DDD0BE] dark:border-[#3A2D22] px-3 sm:px-4 lg:px-8 flex items-center justify-between gap-2 sm:gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen((p) => !p)}
              className="lg:hidden p-1.5 rounded-md text-[#5C4D3F] dark:text-[#CFC0AA] hover:bg-[#EFE7DA] dark:hover:bg-[#292019] cursor-pointer"
              aria-label={mobileNavOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileNavOpen}
            >
              <MorphIcon
                active={mobileNavOpen}
                iconA={<Menu className="w-5 h-5" />}
                iconB={<X className="w-5 h-5" />}
              />
            </button>
            <div className="text-xs text-[#7A6A5B] dark:text-[#A89786] flex items-center gap-2 truncate">
              <span className="hidden sm:inline">Dashboard</span>
              <span className="hidden sm:inline" aria-hidden="true">
                /
              </span>
              <AnimatePresence mode="wait">
                <motion.span
                  key={activeTab}
                  initial={prefersReduced ? false : { opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReduced ? undefined : { opacity: 0, y: -4 }}
                  transition={{ duration: 0.16, ease: MOTION_EASE_OUT }}
                  className="font-semibold text-[#231B15] dark:text-[#FAF7F2] text-sm truncate inline-block"
                >
                  {TAB_TITLES[activeTab]}
                </motion.span>
              </AnimatePresence>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <div className="hidden xl:block">
              <DynamicIsland
                status="Unlimited"
                detail={`${resumes.length} JSON · ${jobs.length} JD`}
                active
              />
            </div>

            <RichPopover
              trigger={
                <button
                  type="button"
                  className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline tabular-nums whitespace-nowrap cursor-pointer"
                >
                  <InfinityIcon className="w-3.5 h-3.5" />
                  <span>Unlimited</span>
                </button>
              }
            >
              <div className="space-y-2 text-xs">
                <div className="font-bold text-[#231B15] dark:text-[#FAF7F2]">
                  Unlimited Credits Active ($0)
                </div>
                <p className="text-[#5C4D3F] dark:text-[#D5C6B5]">
                  All Pro and Premium features run freely with zero balance deduction.
                </p>
                <button
                  type="button"
                  onClick={() => onSelectTab("lab")}
                  className="text-[#8C5E3C] dark:text-[#D6B892] font-semibold hover:underline cursor-pointer"
                >
                  Open UI &amp; Motion Lab →
                </button>
              </div>
            </RichPopover>

            <ThemeToggle dark={darkMode} onToggle={onToggleDark} />

            <button
              type="button"
              onClick={onOpenCoach}
              className="px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>AI Coach</span>
              {chatCount > 0 && (
                <CountBadge
                  count={chatCount}
                  className="bg-white/25 dark:bg-white/20 text-white dark:text-white min-w-[18px] px-1 py-0 text-[10px]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => onSelectTab("account")}
              title="Workspace & Interview Languages"
              className="px-2.5 py-1.5 text-xs font-mono font-semibold text-[#231B15] dark:text-[#F5EFE6] bg-[#F2EAE0] dark:bg-[#292019] border border-[#D4C3AD] dark:border-[#3D3025] rounded-lg hover:bg-[#E7DAC9] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#7A6A5B]" />
              <span>{settings.uiLanguageCode}</span>
            </button>

            <BreakpointIndicator className="hidden md:inline-flex" />

            <button
              type="button"
              onClick={onBackToSite}
              className="px-2.5 sm:px-3 py-1.5 text-xs font-medium text-[#231B15] dark:text-[#F5EFE6] border border-[#D4C3AD] dark:border-[#3D3025] rounded-lg hover:bg-[#EFE7DA] dark:hover:bg-[#292019] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Overview Site
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 lg:p-8 max-w-[1320px] w-full mx-auto">
          <StageTransition transitionKey={activeTab} variant={transitionVariant}>
            {children}
          </StageTransition>
        </main>

        {/* Bottom Floating Quick Dock on Desktop */}
        <div className="hidden md:flex fixed bottom-4 left-1/2 lg:left-[calc(50%+130px)] -translate-x-1/2 z-30">
          <Dock
            items={[
              {
                id: "overview",
                label: "Overview",
                icon: <LayoutDashboard className="w-4 h-4" />,
                active: activeTab === "overview",
                onClick: () => onSelectTab("overview"),
              },
              {
                id: "copilot",
                label: "Live Copilot",
                icon: <Radio className="w-4 h-4" />,
                active: activeTab === "copilot",
                onClick: () => onSelectTab("copilot"),
              },
              {
                id: "mock",
                label: "Mock Interview",
                icon: <Mic className="w-4 h-4" />,
                active: activeTab === "mock",
                onClick: () => onSelectTab("mock"),
              },
              {
                id: "calendar",
                label: "Calendar",
                icon: <CalendarDays className="w-4 h-4" />,
                active: activeTab === "calendar",
                onClick: () => onSelectTab("calendar"),
              },
              {
                id: "records",
                label: "Records",
                icon: <BarChart3 className="w-4 h-4" />,
                active: activeTab === "records",
                onClick: () => onSelectTab("records"),
              },
              {
                id: "resumes",
                label: "Resumes",
                icon: <FileText className="w-4 h-4" />,
                active: activeTab === "resumes",
                onClick: () => onSelectTab("resumes"),
              },
              {
                id: "docs",
                label: "Docs & Files",
                icon: <FileSearch className="w-4 h-4" />,
                active: activeTab === "docs",
                onClick: () => onSelectTab("docs"),
              },
              {
                id: "lab",
                label: "UI & Motion Lab",
                icon: <Sparkles className="w-4 h-4" />,
                active: activeTab === "lab",
                onClick: () => onSelectTab("lab"),
              },
            ]}
          />
        </div>
      </div>
    </div>
  );
};
