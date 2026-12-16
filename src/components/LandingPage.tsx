import React, { Suspense, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  ArrowUp,
  AudioLines,
  BarChart3,
  Briefcase,
  Check,
  EyeOff,
  FileCode2,
  FileSearch,
  FileText,
  Globe,
  Laptop,
  Menu,
  MessageSquare,
  Mic,
  Monitor,
  Radio,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";
import { WorkspaceTab } from "../types";
import { MOTION_EASE_OUT } from "./motion/motionTokens";
import {
  AnimatedTags,
  AuroraCurtain,
  BorderBeam,
  GlassCard,
  GlowHoverCards,
  GravityStars,
  HolographicFoil,
  MagneticButton,
  MaskRevealUp,
  MorphIcon,
  NumberFlow,
  Orb,
  PeelableSticker,
  PerCharacterRise,
  PriceFlow,
  RevealText,
  ScrollRevealParagraph,
  SharedAxisX,
  ShimmerSweep,
  SpringScaleIn,
  TiltCard,
  TransitionVariantName,
} from "./ui-kit";
import { ArchitecturePipelineSection } from "./landing/ArchitecturePipelineSection";
import { CopilotArchitectureSection } from "./landing/CopilotArchitectureSection";
import { LiveShowcaseConsole } from "./landing/LiveShowcaseConsole";
import {
  SplitHeadline,
  prefersReducedMotion,
  useLandingLenis,
} from "./landing/useLandingMotion";

const LazyIvrqeloStage3D = React.lazy(() =>
  import("./three/IvrqeloStage3D").then((m) => ({ default: m.IvrqeloStage3D }))
);

gsap.registerPlugin(ScrollTrigger);

interface LandingPageProps {
  onLaunchWorkspace: (tab?: WorkspaceTab) => void;
  darkMode: boolean;
  onToggleDark: (next: boolean) => void;
  transitionVariant: TransitionVariantName;
  onChangeTransitionVariant: (next: TransitionVariantName) => void;
  resumesCount: number;
  jobsCount: number;
  preparedCount: number;
}

const NAV_LINKS = [
  { id: "copilot", label: "Copilot" },
  { id: "platforms", label: "Platforms" },
  { id: "architecture", label: "Architecture" },
  { id: "pricing", label: "Plans" },
] as const;

const PLATFORM_LOGOS = [
  { name: "Zoom", category: "Meeting Tool" },
  { name: "Google Meet", category: "Meeting Tool" },
  { name: "Microsoft Teams", category: "Meeting Tool" },
  { name: "WebEx", category: "Meeting Tool" },
  { name: "Desktop Web", category: "Website Browser" },
  { name: "Mobile Web", category: "Website Browser" },
  { name: "Website Only", category: "Zero Downloads" },
];

const CORE_CAPABILITIES = [
  {
    id: "copilot" as const,
    index: "01",
    title: "Real-Time Copilot & 74-Lang Translate",
    subtitle: "Auto-VAD captions, 74-language live translation, and Responder cues.",
    description:
      "Listens to Zoom, Google Meet, Microsoft Teams, or WebEx audio directly from your browser tab or microphone. Streams tailored first-person talking points in 31 Responder languages—plus 74-language Live Speech Translation with 5 Studio Voices—grounded in Resume JSON, Analyzed Docs, and Company Intel inside an Alt+H stealth overlay.",
    ctaLabel: "Open Live Copilot",
    targetTab: "copilot" as WorkspaceTab,
  },
  {
    id: "mock" as const,
    index: "02",
    title: "Gemini Live Voice & 3D Mock Drills",
    subtitle: "16kHz full-duplex voice & Turn-by-Turn Coach in 31 languages.",
    description:
      "Practice speaking out loud with full-duplex Gemini Live Voice (real-time interruption handling & 3D Acoustic Stage) or Turn-by-Turn Adaptive Coaching with live coach hints and 5 Studio Voices—grounded in your Resume JSON, Target JD, Company Brief, and Analyzed Docs.",
    ctaLabel: "Start Voice Mock Drill",
    targetTab: "mock" as WorkspaceTab,
  },
  {
    id: "records" as const,
    index: "03",
    title: "Scorecards & Gap Coaching",
    subtitle: "4-dimension rubric feedback with one-click Gemini Coach drills.",
    description:
      "Every live session and mock interview compiles into a structured scorecard grading Clarity, Technical Depth, STAR Structure, and Role Alignment alongside full transcripts and a one-click Coach Me on Gaps handoff.",
    ctaLabel: "Open Scorecards",
    targetTab: "records" as WorkspaceTab,
  },
  {
    id: "resumes" as const,
    index: "04",
    title: "ATS Resume Studio & AI Optimizer",
    subtitle: "PDF, Word, Excel, Slides & Image JSON parsing, rewrites & ATS match.",
    description:
      "Upload PDF, Word (.docx), Excel (.xlsx/.csv), PowerPoint (.pptx), TXT, Markdown, JSON, or images into structured Resume JSON, rewrite bullets and summaries with side-by-side diffs, run ATS Keyword Matching against target JDs, and export crisp PDF layouts.",
    ctaLabel: "Open Resume Studio",
    targetTab: "resumes" as WorkspaceTab,
  },
  {
    id: "jds" as const,
    index: "05",
    title: "Company Intel & Docs Analyzer",
    subtitle: "Google Search + URL Context research & multi-format document extraction.",
    description:
      "Generate live cited Company Briefs via Google Search and URL Context, track Deep-Dive Projects, and analyze supplementary PDFs, Word docs, spreadsheets, or slide decks—automatically feeding key talking hooks into Copilot, Mocks, and Gemini Coach.",
    ctaLabel: "Open Company & Docs",
    targetTab: "docs" as WorkspaceTab,
  },
  {
    id: "coach" as const,
    index: "06",
    title: "Gemini Career Coach & Prep Q&As",
    subtitle: "Workspace-wide AI strategist & 5-question tailored Q&A generator.",
    description:
      "Auto-generate 5 tailored Q&As from your Resume JSON + JD or draft exact word-for-word scripts, and open the Gemini Career Coach drawer from any tab for streaming coaching grounded simultaneously in your Resume, JD, Brief, Prepared Q&As, Docs, and Scorecards.",
    ctaLabel: "Open Prepared Q&As",
    targetTab: "prepared" as WorkspaceTab,
  },
];

export const LandingPage: React.FC<LandingPageProps> = ({
  onLaunchWorkspace,
  resumesCount,
  jobsCount,
  preparedCount,
}) => {
  const prefersReduced = useReducedMotion();
  const { scrollToTarget } = useLandingLenis();

  const [scrolled, setScrolled] = useState(false);
  const [activeNav, setActiveNav] = useState<string>("copilot");
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [activeCapabilityId, setActiveCapabilityId] = useState<
    "copilot" | "mock" | "records" | "resumes" | "jds" | "coach"
  >("copilot");
  const [deviceView, setDeviceView] = useState<"workspace" | "stage3d">("workspace");
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const heroVisualRef = useRef<HTMLDivElement | null>(null);
  const heroFloatCardRef = useRef<HTMLDivElement | null>(null);
  const showcaseWrapRef = useRef<HTMLDivElement | null>(null);
  const crossPlatformFrameRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const ids = ["copilot", "platforms", "architecture", "pricing"];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target.id) {
            setActiveNav(entry.target.id);
          }
        }
      },
      { rootMargin: "-30% 0px -55% 0px", threshold: 0.01 }
    );

    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const mm = gsap.matchMedia();

    mm.add("(min-width: 1024px)", () => {
      if (heroVisualRef.current) {
        gsap.fromTo(
          heroVisualRef.current,
          { y: 0 },
          {
            y: -28,
            ease: "none",
            scrollTrigger: {
              trigger: "#hero-section",
              start: "top top",
              end: "bottom top",
              scrub: 0.6,
            },
          }
        );
      }

      if (heroFloatCardRef.current) {
        gsap.fromTo(
          heroFloatCardRef.current,
          { y: 12 },
          {
            y: -20,
            ease: "none",
            scrollTrigger: {
              trigger: "#hero-section",
              start: "top top",
              end: "bottom top",
              scrub: 0.8,
            },
          }
        );
      }

      if (showcaseWrapRef.current) {
        gsap.fromTo(
          showcaseWrapRef.current,
          { clipPath: "inset(4% 2% 4% 2% round 20px)", y: 24 },
          {
            clipPath: "inset(0% 0% 0% 0% round 16px)",
            y: 0,
            duration: 0.85,
            ease: "power3.out",
            scrollTrigger: {
              trigger: showcaseWrapRef.current,
              start: "top 88%",
              once: true,
            },
          }
        );
      }

      if (crossPlatformFrameRef.current) {
        gsap.fromTo(
          crossPlatformFrameRef.current,
          { y: 22, rotateX: 3 },
          {
            y: -16,
            rotateX: 0,
            ease: "none",
            scrollTrigger: {
              trigger: "#platforms",
              start: "top bottom",
              end: "bottom top",
              scrub: 0.7,
            },
          }
        );
      }
    });

    return () => mm.revert();
  }, []);

  const activeCapability =
    CORE_CAPABILITIES.find((c) => c.id === activeCapabilityId) ||
    CORE_CAPABILITIES[0];

  return (
    <div className="min-h-screen bg-[#14100D] text-[#FAF7F2] antialiased selection:bg-[#8C5E3C] selection:text-[#FAF7F2] overflow-x-clip">
      {/* SECTION 01 — NAVIGATION */}
      <motion.header
        initial={prefersReduced ? false : { opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.34, ease: MOTION_EASE_OUT }}
        className={`sticky top-0 z-40 transition-all duration-300 ${
          scrolled
            ? "bg-[#14100D]/90 backdrop-blur-xl border-b border-white/[0.08] shadow-[0_12px_36px_-18px_rgba(0,0,0,0.9)]"
            : "bg-[#14100D]/60 backdrop-blur-md border-b border-white/[0.06]"
        }`}
      >
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-8">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => scrollToTarget(0)}
            className="font-display text-lg font-bold tracking-tight text-[#FAF7F2] whitespace-nowrap shrink-0 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C89F72] rounded"
          >
            Ivrqelo
          </button>

          {/* Zone 2: Primary Section Links with Fluid Hover Highlight */}
          <nav
            aria-label="Primary navigation"
            onMouseLeave={() => setHoveredNav(null)}
            className="hidden md:flex items-center gap-2 text-sm font-medium text-[#A89786]"
          >
            {NAV_LINKS.map((link) => {
              const isCurrent = activeNav === link.id;
              const isHighlighted = hoveredNav ? hoveredNav === link.id : isCurrent;
              return (
                <button
                  key={link.id}
                  type="button"
                  onMouseEnter={() => setHoveredNav(link.id)}
                  onClick={() => {
                    setActiveNav(link.id);
                    scrollToTarget(link.id);
                  }}
                  className={`relative px-3.5 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isCurrent ? "text-[#FAF7F2]" : "hover:text-[#EAE0D2]"
                  }`}
                >
                  {isHighlighted && (
                    <motion.span
                      layoutId="ivrqelo-nav-hover-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-white/[0.06]"
                    />
                  )}
                  <span className="relative z-10">{link.label}</span>
                  {isCurrent && (
                    <motion.span
                      layoutId="ivrqelo-nav-indicator"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute left-3 right-3 -bottom-0.5 h-[2px] rounded-full bg-gradient-to-r from-[#C89F72] to-[#E5C6A0]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action + Mobile Menu Trigger */}
          <div className="flex items-center gap-2.5 shrink-0">
            <MagneticButton
              onClick={() => onLaunchWorkspace("overview")}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#FAF7F2] bg-[#241C16] hover:bg-[#8C5E3C] border border-white/[0.14] hover:border-[#C89F72] rounded-lg transition-all duration-200 whitespace-nowrap shrink-0 cursor-pointer shadow-[0_8px_24px_-12px_rgba(140,94,60,0.65)]"
            >
              Open Dashboard
            </MagneticButton>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="md:hidden p-2 rounded-lg border border-white/[0.12] bg-[#241C16] text-[#EAE0D2] hover:text-[#FAF7F2] cursor-pointer"
            >
              <MorphIcon
                active={mobileMenuOpen}
                iconA={<Menu className="w-4 h-4" />}
                iconB={<X className="w-4 h-4" />}
              />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              aria-label="Mobile section navigation"
              initial={prefersReduced ? false : { opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: 0.22, ease: MOTION_EASE_OUT }}
              className="md:hidden border-t border-white/[0.08] bg-[#16110D]/95 backdrop-blur-xl overflow-hidden"
            >
              <div className="px-6 py-3 flex flex-col gap-1">
                {NAV_LINKS.map((link, idx) => (
                  <motion.button
                    key={link.id}
                    type="button"
                    initial={prefersReduced ? false : { opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.18, delay: idx * 0.04 }}
                    onClick={() => {
                      setActiveNav(link.id);
                      setMobileMenuOpen(false);
                      scrollToTarget(link.id);
                    }}
                    className={`w-full text-left py-2.5 text-sm font-medium rounded-lg transition-colors cursor-pointer ${
                      activeNav === link.id ? "text-[#D6B892]" : "text-[#D5C6B5] hover:text-[#FAF7F2]"
                    }`}
                  >
                    {link.label}
                  </motion.button>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </motion.header>

      {/* SECTION 02 — HERO EXPERIENCE */}
      <section
        id="hero-section"
        className="relative pt-14 pb-20 lg:pt-20 lg:pb-24 border-b border-white/[0.08]"
      >
        <AuroraCurtain className="relative">
          {/* Subtle GravityStars atmospheric depth */}
          {!prefersReduced && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-35">
              <GravityStars starCount={18} className="w-full h-full bg-transparent border-0" />
            </div>
          )}

          <div className="max-w-[1240px] mx-auto px-6 relative">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
              {/* Left Editorial Proposition */}
              <div className="lg:col-span-6 flex flex-col justify-center">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#D5C6B5] mb-5">
                  <ShimmerSweep className="font-semibold dark:from-[#D6B892] dark:via-[#FAF7F2] dark:to-[#D6B892]">
                    Unlimited Open Edition
                  </ShimmerSweep>
                  <span className="text-[#7A6A5B]" aria-hidden="true">
                    ·
                  </span>
                  <span>Zero Credit Limits</span>
                  <span className="text-[#7A6A5B]" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-[#E5C6A0]">All Pro Features Unlocked</span>
                </div>

                <h1
                  className="font-display font-bold tracking-tight text-[#FAF7F2] leading-[1.04] mb-6"
                  style={{
                    fontSize: "clamp(2.35rem, 4.3vw, 3.75rem)",
                  }}
                >
                  <PerCharacterRise
                    trigger="mount"
                    text="Win every interview without freezing up."
                  />
                </h1>

                <ScrollRevealParagraph
                  trigger="mount"
                  text="Ivrqelo — Your intelligent AI interview copilot. Capture live call audio across 31 languages with 74-language live speech translation, stream resume- and document-grounded talking points, practice Gemini Live duplex voice mocks, research companies via Google Search, optimize ATS resumes, and chat with Gemini Career Coach—free with unlimited credits."
                  className="text-base sm:text-[17px] text-[#D5C6B5] leading-relaxed mb-8 max-w-xl"
                />

                <motion.div
                  initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45, delay: 0.16, ease: MOTION_EASE_OUT }}
                  className="flex flex-wrap items-center gap-3.5 mb-10"
                >
                  <MagneticButton
                    onClick={() => onLaunchWorkspace("jds")}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_14px_34px_-12px_rgba(140,94,60,0.65)]"
                  >
                    <span>Prepare &amp; Launch Copilot</span>
                    <ArrowRight className="w-4 h-4" />
                  </MagneticButton>
                  <MagneticButton
                    onClick={() => onLaunchWorkspace("mock")}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#EAE0D2] hover:text-[#FAF7F2] bg-[#241C16] hover:bg-[#31261E] border border-white/[0.12] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Mic className="w-4 h-4 text-[#E5C6A0]" />
                    <span>Start Voice Mock Drill</span>
                  </MagneticButton>
                </motion.div>

                {/* Compact Tabular Performance Indicators */}
                <div className="pt-6 border-t border-white/[0.08] grid grid-cols-3 gap-4 sm:gap-6">
                  <div>
                    <div className="font-display text-lg sm:text-xl font-bold text-[#FAF7F2] tabular-nums">
                      &lt; <NumberFlow value={400} suffix="ms" />
                    </div>
                    <div className="text-xs text-[#A89786] mt-1">
                      Streaming cue latency
                    </div>
                  </div>
                  <div>
                    <div className="font-display text-lg sm:text-xl font-bold text-[#FAF7F2] tabular-nums">
                      <RevealText text="Unlimited" trigger="mount" />
                    </div>
                    <div className="text-xs text-[#A89786] mt-1">
                      Live &amp; mock minutes
                    </div>
                  </div>
                  <div>
                    <div className="font-display text-lg sm:text-xl font-bold text-[#FAF7F2] tabular-nums">
                      <NumberFlow value={0} suffix=" Bots" />
                    </div>
                    <div className="text-xs text-[#A89786] mt-1">
                      Never joins your call
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Interactive Product Interface */}
              <div className="lg:col-span-6 flex flex-col">
                <SpringScaleIn trigger="mount" className="flex-1 flex flex-col w-full">
                  <div ref={heroVisualRef} className="flex-1 flex flex-col">
                    <BorderBeam active={!prefersReduced} innerClassName="bg-[#1D1712]" className="flex-1 shadow-[0_32px_90px_-24px_rgba(0,0,0,0.9)]">
                      <div className="relative flex-1 min-h-[450px] lg:min-h-[520px] rounded-[15px] overflow-hidden bg-[#1D1712] flex flex-col justify-between h-full">
                        <img
                          src="/src/assets/images/hero_interview_candidate_1797136302193.jpg"
                          alt="Candidate in a calm home office video interview using Ivrqelo"
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 w-full h-full object-cover opacity-55"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#14100D] via-[#14100D]/55 to-[#14100D]/30" />

                        {/* Floating Live Status & Acoustic Waveform Strip */}
                        <GlassCard
                          dark
                          className="relative z-10 m-4 p-3.5 bg-[#1B1510]/85 border-white/[0.1] flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3">
                            <Orb size={18} active={!prefersReduced} />
                            <div className="flex items-end gap-[2.5px] h-4" aria-hidden="true">
                              {[0.4, 0.9, 0.55, 1, 0.7, 0.45, 0.85, 0.5].map((v, i) => (
                                <motion.span
                                  key={i}
                                  animate={
                                    prefersReduced
                                      ? { scaleY: v }
                                      : { scaleY: [v * 0.45, v, v * 0.35] }
                                  }
                                  transition={
                                    prefersReduced
                                      ? undefined
                                      : {
                                          duration: 0.7 + i * 0.08,
                                          repeat: Infinity,
                                          repeatType: "mirror",
                                        }
                                  }
                                  style={{ originY: 1, height: "100%" }}
                                  className="w-[2.5px] rounded-full bg-[#E5C6A0]"
                                />
                              ))}
                            </div>
                            <div className="text-xs font-medium text-[#FAF7F2]">
                              Live Transcription
                            </div>
                          </div>

                          <div className="flex items-center gap-3 text-[11px] font-mono text-[#D5C6B5] tabular-nums">
                            <span className="text-[#E5C6A0]">
                              Resume JSON ({resumesCount})
                            </span>
                            <span className="text-[#7A6A5B]" aria-hidden="true">
                              /
                            </span>
                            <span>Recording live · Unlimited</span>
                          </div>
                        </GlassCard>

                        {/* Layered Floating AI Response Panel */}
                        <div ref={heroFloatCardRef} className="relative z-10 p-4 sm:p-5 mt-auto">
                          <GlassCard
                            dark
                            className="bg-[#1B1510]/92 border-[#C89F72]/35 p-4 sm:p-5 space-y-3 shadow-2xl"
                          >
                            <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-white/[0.08] text-xs">
                              <span className="font-semibold text-[#E5C6A0] flex items-center gap-1.5">
                                <AudioLines className="w-3.5 h-3.5" />
                                <span>Live Interviewer Audio</span>
                              </span>
                              <span className="font-mono text-[11px] text-[#A89786] tabular-nums">
                                Auto-Cutoff · 1.4s
                              </span>
                            </div>

                            <div className="text-xs sm:text-sm font-medium text-[#D5C6B5]">
                              “Tell me how you handled a high-stakes production bottleneck and the
                              measurable outcome.”
                            </div>

                            <div className="rounded-lg bg-[#261E17] border border-white/[0.08] p-3.5 space-y-1.5">
                              <div className="flex items-center justify-between text-[11px] font-semibold text-[#D6B892]">
                                <span className="inline-flex items-center gap-1.5">
                                  <Sparkles className="w-3 h-3" />
                                  <span>Floating AI Responder</span>
                                </span>
                                <span className="font-mono text-[#A89786] tabular-nums">
                                  Grounded in Resume JSON
                                </span>
                              </div>
                              <p className="text-xs sm:text-sm text-[#FAF7F2] leading-relaxed">
                                Lead with the exact service bottleneck from your recent role, cite
                                the indexing and batching trade-off you shipped, and anchor on the
                                verified p95 latency reduction.
                              </p>
                            </div>
                          </GlassCard>
                        </div>
                      </div>
                    </BorderBeam>
                  </div>
                </SpringScaleIn>
              </div>
            </div>
          </div>
        </AuroraCurtain>
      </section>

      {/* SECTION 03 — PRODUCT CAPTURE SHOWCASE */}
      <section
        id="showcase"
        className="py-16 lg:py-24 border-b border-white/[0.08] bg-[#16110D]"
      >
        <div ref={showcaseWrapRef} className="max-w-[1240px] mx-auto px-6">
          <LiveShowcaseConsole
            resumesCount={resumesCount}
            jobsCount={jobsCount}
            preparedCount={preparedCount}
            onLaunchCopilot={() => onLaunchWorkspace("copilot")}
          />
        </div>
      </section>

      {/* SECTION 04 — PLATFORM COMPATIBILITY */}
      <section className="py-12 border-b border-white/[0.08] bg-[#14100D]">
        <div className="max-w-[1240px] mx-auto px-6 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <p className="text-sm sm:text-base font-medium text-[#FAF7F2]">
              Available on Website Only — runs in Desktop and Mobile browsers alongside every meeting tool.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <AnimatedTags tags={["Website Only", "Desktop Web", "Mobile Web"]} activeTag="Website Only" />
            </div>
          </div>

          {/* Horizontal Scrolling Platform Composition */}
          <div className="relative overflow-hidden py-2">
            <div
              className={`flex gap-4 ${
                prefersReduced
                  ? "flex-wrap"
                  : "w-max animate-ivrqelo-marquee hover:[animation-play-state:paused]"
              }`}
            >
              {(prefersReduced ? PLATFORM_LOGOS : [...PLATFORM_LOGOS, ...PLATFORM_LOGOS]).map(
                (item, idx) => (
                  <div
                    key={`${item.name}-${idx}`}
                    className="group flex items-center gap-3 px-5 py-3 rounded-xl border border-white/[0.08] bg-[#1D1712] hover:border-[#C89F72]/45 transition-colors"
                  >
                    <span className="w-2 h-2 rounded-full bg-[#C89F72]/75 group-hover:bg-[#E5C6A0] transition-colors" />
                    <span className="text-sm font-medium text-[#EAE0D2] whitespace-nowrap">
                      {item.name}
                    </span>
                    <span className="text-[11px] font-mono text-[#8A7968] whitespace-nowrap">
                      {item.category}
                    </span>
                  </div>
                )
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 05 — CORE CAPABILITIES */}
      <section
        id="capabilities"
        className="py-20 lg:py-28 border-b border-white/[0.08] bg-[#14100D] scroll-mt-20"
      >
        <div className="max-w-[1240px] mx-auto px-6">
          <div className="max-w-2xl mb-14">
            <div className="text-xs font-mono text-[#D6B892] tracking-wide mb-3">
              <RevealText text="Explore Core Capabilities" />
            </div>
            <MaskRevealUp>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#FAF7F2] leading-[1.1] mb-4">
                Six AI engines for live calls, voice practice, and deep prep.
              </h2>
            </MaskRevealUp>
            <ScrollRevealParagraph
              text="Every capability—Live Copilot with 74-language translation, Gemini Live duplex voice mocks, Docs Analyzer, Google Search company research, Gemini Career Coach, Scorecards, and ATS Resume Studio—is built into one unlimited workspace at $0."
              className="text-sm sm:text-base text-[#A89786] leading-relaxed"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left Asymmetric Numbered Editorial Switcher with GlowHoverCards */}
            <GlowHoverCards className="lg:col-span-5 min-w-0 divide-y divide-white/[0.08] border-y border-x-0 rounded-none border-white/[0.08] flex flex-col justify-between">
              {CORE_CAPABILITIES.map((cap) => {
                const isActive = cap.id === activeCapabilityId;
                return (
                  <button
                    key={cap.id}
                    type="button"
                    onClick={() => setActiveCapabilityId(cap.id)}
                    onMouseEnter={() => setActiveCapabilityId(cap.id)}
                    className={`relative w-full text-left py-6 px-4 sm:px-5 transition-colors cursor-pointer ${
                      isActive
                        ? "text-[#FAF7F2]"
                        : "bg-transparent hover:bg-white/[0.025]"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="landing-cap-highlight"
                        transition={{ type: "spring", stiffness: 360, damping: 32 }}
                        className="absolute inset-0 bg-[#221A14] -z-0"
                      />
                    )}
                    <div className="relative z-10">
                      <div className="flex items-baseline justify-between gap-4 mb-2">
                        <div className="flex items-baseline gap-3 min-w-0">
                          <span
                            className={`font-mono text-sm font-semibold tabular-nums shrink-0 whitespace-nowrap ${
                              isActive ? "text-[#E5C6A0]" : "text-[#8A7968]"
                            }`}
                          >
                            Feature {cap.index}
                          </span>
                          <h3
                            className={`text-base sm:text-lg font-semibold ${
                              isActive ? "text-[#FAF7F2]" : "text-[#EAE0D2]"
                            }`}
                          >
                            {cap.title}
                          </h3>
                        </div>
                        <span
                          className={`text-xs font-mono shrink-0 ${
                            isActive ? "text-[#D6B892]" : "text-[#8A7968]"
                          }`}
                        >
                          {isActive ? "Active" : "View"}
                        </span>
                      </div>
                      <p className="text-xs sm:text-sm text-[#A89786] leading-relaxed">
                        {cap.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </GlowHoverCards>

            {/* Right Interactive Product Preview Stage */}
            <GlassCard dark className="lg:col-span-7 min-w-0 rounded-2xl border-white/[0.09] bg-[#1B1510]/95 p-6 sm:p-8 flex flex-col justify-between">
              <SharedAxisX stepKey={activeCapability.id} className="flex-1 flex flex-col justify-between gap-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-5 mb-6 border-b border-white/[0.08]">
                    <div>
                      <div className="text-xs font-mono text-[#A89786] tabular-nums mb-1">
                        Feature {activeCapability.index}
                      </div>
                      <h4 className="font-display text-xl sm:text-2xl font-bold text-[#FAF7F2]">
                        {activeCapability.title}
                      </h4>
                    </div>
                    <MagneticButton
                      onClick={() => onLaunchWorkspace(activeCapability.targetTab)}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{activeCapability.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </MagneticButton>
                  </div>

                  <p className="text-sm text-[#D5C6B5] leading-relaxed mb-6">
                    {activeCapability.description}
                  </p>

                    {activeCapability.id === "copilot" && (
                      <div className="rounded-xl border border-white/[0.08] bg-[#16110D] p-5 space-y-4">
                        <div className="flex items-center justify-between text-xs text-[#A89786]">
                          <span className="text-[#E5C6A0] font-semibold flex items-center gap-2">
                            <AudioLines className="w-4 h-4" />
                            <span>Live Captions &amp; 74-Lang Translation</span>
                          </span>
                          <span className="font-mono tabular-nums">Alt+H Stealth · 5 Voices</span>
                        </div>
                        <div className="rounded-lg bg-[#241C16] border border-white/[0.06] p-4 text-xs sm:text-sm text-[#EAE0D2] leading-relaxed">
                          Captures Zoom, Meet, Teams, or WebEx audio directly and streams
                          first-person cues grounded in Resume JSON, Target JD, Company
                          Brief, Prepared Q&amp;As, and Analyzed Docs.
                        </div>
                      </div>
                    )}

                    {activeCapability.id === "mock" && (
                      <div className="rounded-xl border border-white/[0.08] bg-[#16110D] overflow-hidden grid grid-cols-1 sm:grid-cols-12">
                        <div className="sm:col-span-5 relative min-h-[180px]">
                          <img
                            src="/src/assets/images/mock_interviewer_portrait_1797136300523.jpg"
                            alt="Adaptive AI voice interviewer studio portrait"
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="sm:col-span-7 p-5 flex flex-col justify-between space-y-3">
                          <div className="text-xs font-mono text-[#E5C6A0]">
                            Gemini Live Duplex · 5 Studio Voices · 31 Languages
                          </div>
                          <p className="text-sm text-[#EAE0D2] leading-relaxed">
                            Choose 16kHz real-time full-duplex Gemini Live voice with natural
                            interruptions or Turn-by-Turn Coaching with on-demand hints and 3D
                            acoustic feedback.
                          </p>
                          <div className="text-xs text-[#A89786]">
                            Resume JSON + Target JD + Company Brief + Docs Grounded
                          </div>
                        </div>
                      </div>
                    )}

                    {activeCapability.id === "records" && (
                      <div className="rounded-xl border border-white/[0.08] bg-[#16110D] p-5 space-y-4">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#FAF7F2]">
                            4-Dimension Hiring Rubric + Gemini Coach Handoff
                          </span>
                          <span className="font-mono text-[#E5C6A0] tabular-nums">
                            Transcript + Coach Me on Gaps
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                          {[
                            { label: "Clarity", detail: "Signal vs fluff" },
                            { label: "Technical Depth", detail: "System rigor" },
                            { label: "STAR Structure", detail: "Action & impact" },
                            { label: "Role Alignment", detail: "JD coverage" },
                          ].map((metric) => (
                            <div
                              key={metric.label}
                              className="rounded-lg bg-[#241C16] border border-white/[0.06] p-3"
                            >
                              <div className="font-semibold text-[#FAF7F2]">
                                {metric.label}
                              </div>
                              <div className="text-[#A89786] mt-1">{metric.detail}</div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeCapability.id === "resumes" && (
                      <div className="rounded-xl border border-white/[0.08] bg-[#16110D] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-sm font-semibold text-[#FAF7F2]">
                            <FileCode2 className="w-4 h-4 text-[#D6B892]" />
                            <span>Onyx · Executive · ATS Classic · Engineering</span>
                          </div>
                          <p className="text-xs text-[#A89786] leading-relaxed">
                            Multi-format PDF, Word (.docx), Excel (.xlsx), Slides (.pptx), TXT,
                            JSON, and image parsing into Resume JSON, AI Bullet &amp; Summary
                            rewrites with diffs, ATS Keyword Match, and PDF export.
                          </p>
                        </div>
                        <BarChart3 className="w-6 h-6 text-[#E5C6A0] shrink-0" />
                      </div>
                    )}

                    {activeCapability.id === "jds" && (
                      <div className="rounded-xl border border-white/[0.08] bg-[#16110D] p-5 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#E5C6A0] flex items-center gap-2">
                            <Globe className="w-4 h-4" />
                            <span>Google Search + URL Context Research</span>
                          </span>
                          <span className="font-mono text-[#A89786]">
                            .pdf · .docx · .xlsx · .pptx
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                          <div className="rounded-lg bg-[#241C16] border border-white/[0.06] p-3.5 space-y-1">
                            <div className="font-semibold text-[#FAF7F2] flex items-center gap-1.5">
                              <Briefcase className="w-3.5 h-3.5 text-[#D6B892]" />
                              <span>Cited Company Briefs</span>
                            </div>
                            <div className="text-[#A89786] leading-relaxed">
                              Fetches live web &amp; career page sources, stores Target JDs,
                              and tracks deep-dive projects.
                            </div>
                          </div>
                          <div className="rounded-lg bg-[#241C16] border border-white/[0.06] p-3.5 space-y-1">
                            <div className="font-semibold text-[#FAF7F2] flex items-center gap-1.5">
                              <FileSearch className="w-3.5 h-3.5 text-emerald-300" />
                              <span>Docs &amp; Files Analyzer</span>
                            </div>
                            <div className="text-[#A89786] leading-relaxed">
                              Extracts specs, spreadsheets, and decks into summaries, takeaways,
                              and role-tailored interview hooks.
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {activeCapability.id === "coach" && (
                      <div className="rounded-xl border border-white/[0.08] bg-[#16110D] p-5 space-y-3">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#D6B892] flex items-center gap-2">
                            <MessageSquare className="w-4 h-4" />
                            <span>Gemini Career Coach Drawer</span>
                          </span>
                          <span className="font-mono text-[#E5C6A0]">
                            6-Source Grounded Stream
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#D5C6B5] leading-relaxed">
                          Available from every workspace view—grounded simultaneously in your
                          Resume JSON, Target JD, Company Brief, Prepared Q&amp;As, Analyzed
                          Docs, and Scorecards—paired with 1-click 5-Question AI Q&amp;A
                          Generation.
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-white/[0.08] flex items-center justify-between text-xs text-[#A89786]">
                    <span>Included at $0 with zero credit caps</span>
                    <button
                      type="button"
                      onClick={() => onLaunchWorkspace("lab")}
                      className="text-[#D6B892] hover:text-[#FAF7F2] transition-colors cursor-pointer"
                    >
                      Inspect UI &amp; Motion Components →
                    </button>
                  </div>
              </SharedAxisX>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* SECTION 06 — REAL-TIME INTERVIEW COPILOT ARCHITECTURE */}
      <CopilotArchitectureSection
        resumesCount={resumesCount}
        preparedCount={preparedCount}
        onLaunchCopilot={() => onLaunchWorkspace("copilot")}
      />

      {/* SECTION 07 — CROSS-PLATFORM APPS */}
      <section
        id="platforms"
        className="py-20 lg:py-28 border-b border-white/[0.08] bg-[#16110D] scroll-mt-20"
      >
        <div className="max-w-[1240px] mx-auto px-6 space-y-12">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <div className="text-xs font-mono text-[#E5C6A0] tracking-wide mb-3">
                Website-Only App · Mobile &amp; Desktop Web
              </div>
              <SplitHeadline
                as="h2"
                text="Available on Mobile, Desktop, and Website — Website Only."
                className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#FAF7F2] leading-[1.08] mb-4"
              />
              <p className="text-sm sm:text-base text-[#D5C6B5] leading-relaxed">
                Zero app-store downloads or OS installers. Launch directly from this
                website on any mobile or desktop browser alongside Zoom, Google Meet,
                Microsoft Teams, and WebEx with zero meeting bots.
              </p>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#241C16] border border-white/[0.09] self-start">
              {(
                [
                  { id: "workspace", label: "Multi-Device View" },
                  { id: "stage3d", label: "3D Neural Core" },
                ] as const
              ).map((tab) => {
                const active = deviceView === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDeviceView(tab.id)}
                    className={`relative px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? "text-[#231B15] font-semibold" : "text-[#D5C6B5] hover:text-[#FAF7F2]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="landing-platform-view-pill"
                        transition={{ type: "spring", stiffness: 400, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#FAF7F2]"
                      />
                    )}
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3D Perspective Parallax Showcase */}
          <div style={{ perspective: "1400px" }}>
            <div
              ref={crossPlatformFrameRef}
              className="rounded-2xl overflow-hidden border border-white/[0.1] bg-[#1D1712] shadow-[0_32px_90px_-24px_rgba(0,0,0,0.95)]"
            >
              <AnimatePresence mode="wait">
                {deviceView === "workspace" ? (
                  <motion.div
                    key="workspace-img"
                    initial={prefersReduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={prefersReduced ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.22 }}
                  >
                    <img
                      src="/src/assets/images/cross_platform_studio_1797136300330.jpg"
                      alt="Ivrqelo website workspace across desktop and mobile browsers"
                      referrerPolicy="no-referrer"
                      className="w-full h-auto max-h-[620px] object-cover"
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="stage3d-view"
                    initial={prefersReduced ? false : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={prefersReduced ? undefined : { opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="h-[460px] w-full"
                  >
                    <Suspense
                      fallback={
                        <div className="h-full w-full flex items-center justify-center text-xs text-[#A89786]">
                          Initializing 3D Acoustic Core...
                        </div>
                      }
                    >
                      <LazyIvrqeloStage3D mode="stage" heightClass="h-[460px]" />
                    </Suspense>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Interactive Browser Access Matrix */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              {
                name: "Mobile Web",
                detail: "Mobile browsers · responsive live copilot & Audio Mode",
                icon: <Smartphone className="w-4 h-4 text-[#D6B892]" />,
                tab: "copilot" as WorkspaceTab,
              },
              {
                name: "Desktop Web",
                detail: "Desktop browsers · tab audio capture & Always-On-Top Widget",
                icon: <Monitor className="w-4 h-4 text-[#E5C6A0]" />,
                tab: "copilot" as WorkspaceTab,
              },
              {
                name: "Website Only",
                detail: "Runs strictly via website — zero native installers or downloads",
                icon: <Globe className="w-4 h-4 text-[#D6B892]" />,
                tab: "overview" as WorkspaceTab,
              },
            ].map((platform) => (
              <TiltCard key={platform.name}>
                <button
                  type="button"
                  onClick={() => onLaunchWorkspace(platform.tab)}
                  className="w-full h-full text-left rounded-xl border border-white/[0.08] bg-[#1D1712] hover:border-[#C89F72]/45 hover:bg-[#241C16] p-4 transition-all cursor-pointer group"
                >
                  <div className="flex items-center justify-between mb-2">
                    {platform.icon}
                    <ArrowRight className="w-3.5 h-3.5 text-[#8A7968] group-hover:text-[#FAF7F2] transition-colors" />
                  </div>
                  <div className="text-sm font-semibold text-[#FAF7F2]">
                    {platform.name}
                  </div>
                  <div className="text-xs text-[#A89786] mt-0.5">{platform.detail}</div>
                </button>
              </TiltCard>
            ))}
          </div>

          {/* Two Preserved Cross-Device Architecture Statements */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
            <div className="rounded-2xl border border-white/[0.08] bg-[#1B1510] p-6">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#FAF7F2] mb-2">
                <Laptop className="w-4 h-4 text-[#D6B892] shrink-0" />
                <span>Desktop, Mobile &amp; Browser Audio Capture</span>
              </div>
              <p className="text-sm text-[#A89786] leading-relaxed">
                Runs directly from this website—capture Zoom, Google Meet, or Microsoft
                Teams audio in your browser with automatic silence cutoff and an
                Always-On-Top floating web widget.
              </p>
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#1B1510] p-6">
              <div className="flex items-center gap-2.5 text-sm font-semibold text-[#FAF7F2] mb-2">
                <ShieldCheck className="w-4 h-4 text-[#E5C6A0] shrink-0" />
                <span>Private Local Workspace · Unlimited Credits</span>
              </div>
              <p className="text-sm text-[#A89786] leading-relaxed">
                Your uploaded Resume JSON, job descriptions, prepared answers, and session
                records stay stored locally in your browser with full JSON export.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 08 — ARCHITECTURE */}
      <ArchitecturePipelineSection
        resumesCount={resumesCount}
        jobsCount={jobsCount}
        preparedCount={preparedCount}
      />

      {/* SECTION 09 — PRICING */}
      <section
        id="pricing"
        className="py-20 lg:py-28 border-b border-white/[0.08] bg-[#16110D] scroll-mt-20"
      >
        <div className="max-w-[1240px] mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <div className="text-xs font-mono text-[#D6B892] tracking-wide mb-3">
                View Unlimited Plan
              </div>
              <SplitHeadline
                as="h2"
                text="Every Premium tier, unlocked at $0 with unlimited credits."
                className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#FAF7F2] leading-[1.08] mb-3"
              />
              <p className="text-sm sm:text-base text-[#A89786] leading-relaxed">
                Standard Ivrqelo plans meter monthly credits. Here, all Starter, Pro,
                and Premium capabilities are unlocked out of the box with zero credit
                limits.
              </p>
            </div>

            {/* Monthly / Annual Control */}
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#241C16] border border-white/[0.1] self-start shrink-0">
              {(["monthly", "annual"] as const).map((cycle) => {
                const active = billingCycle === cycle;
                return (
                  <button
                    key={cycle}
                    type="button"
                    onClick={() => setBillingCycle(cycle)}
                    className={`relative px-4 py-1.5 text-xs font-medium rounded-lg capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active ? "text-[#231B15] font-semibold" : "text-[#D5C6B5] hover:text-[#FAF7F2]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="ivrqelo-billing-pill"
                        transition={{ type: "spring", stiffness: 400, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#FAF7F2]"
                      />
                    )}
                    <span className="relative z-10">
                      {cycle === "monthly" ? "Monthly" : "Annual"}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
            {/* Primary Active Workspace Plan Card */}
            <div className="xl:col-span-5 min-w-0">
              <BorderBeam
                active={!prefersReduced}
                innerClassName="bg-[#241C16]"
                className="h-full shadow-[0_28px_70px_-24px_rgba(140,94,60,0.45)]"
              >
                <HolographicFoil
                  darkSurface
                  className="h-full border-0 rounded-[15px] p-7 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-3">
                      <span className="text-xs font-semibold text-[#E5C6A0]">
                        Active Workspace Plan
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-mono text-[#E5C6A0] uppercase">
                          {billingCycle}
                        </span>
                        <PeelableSticker label="$0 Unlimited" revealedLabel="All Pro Unlocked" />
                      </div>
                    </div>

                    <h3 className="font-display text-2xl font-bold text-[#FAF7F2] mb-2">
                      Unlimited Edition
                    </h3>

                    <div className="mb-4">
                      <PriceFlow
                        amount="$0"
                        period={billingCycle === "annual" ? "/ year forever" : "/ forever"}
                        dark
                      />
                    </div>

                    <p className="text-sm text-[#D5C6B5] leading-relaxed mb-6">
                      All Premium features enabled automatically. No credit packs or top-ups.
                    </p>

                    <ul className="space-y-3 text-sm text-[#EAE0D2] mb-8">
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#E5C6A0] mt-0.5 shrink-0" />
                        <span>Unlimited Copilot, 74-lang translate &amp; mock credits.</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#E5C6A0] mt-0.5 shrink-0" />
                        <span>Gemini Live duplex voice mocks (5 Studio Voices) &amp; Career Coach.</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#E5C6A0] mt-0.5 shrink-0" />
                        <span>Docs Analyzer (.pdf/.docx/.xlsx/.pptx), Scorecards &amp; 5-Q&amp;A Generator.</span>
                      </li>
                      <li className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-[#E5C6A0] mt-0.5 shrink-0" />
                        <span>ATS Resume Studio, AI Bullet/Summary Rewrites &amp; PDF export.</span>
                      </li>
                    </ul>
                  </div>

                  <MagneticButton
                    onClick={() => onLaunchWorkspace("copilot")}
                    className="w-full py-3 px-5 text-sm font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Launch Now
                  </MagneticButton>
                </HolographicFoil>
              </BorderBeam>
            </div>

            {/* Included Standard Tiers */}
            <div className="xl:col-span-7 min-w-0 grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* STARTER */}
              <TiltCard className="h-full">
                <div className="h-full rounded-2xl border border-white/[0.08] bg-[#1D1712] p-6 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#A89786] mb-2">
                      Included in Unlimited:
                    </div>
                    <h3 className="text-sm font-mono font-bold tracking-wide text-[#FAF7F2] mb-2">
                      STARTER
                    </h3>
                    <div className="flex items-baseline gap-2 mb-3">
                      <span className="text-2xl font-bold text-[#B8A693] line-through tabular-nums">
                        $0
                      </span>
                      <span className="text-sm font-semibold text-[#E5C6A0]">
                        Unlimited
                      </span>
                    </div>
                    <p className="text-xs text-[#C4B4A2] leading-relaxed mb-5">
                      Standard tier originally capped at 50 credits/month.
                    </p>
                    <ul className="space-y-2 text-xs text-[#E5D8C7]">
                      <li>50 monthly credits → Unlimited</li>
                      <li>Live audio captions (31 languages).</li>
                      <li>Turn-by-Turn mock rehearsal.</li>
                      <li>ATS templates &amp; Resume JSON parser.</li>
                    </ul>
                  </div>
                  <div className="pt-5 mt-5 border-t border-white/[0.08] text-xs font-medium text-[#E5C6A0]">
                    Unlocked automatically.
                  </div>
                </div>
              </TiltCard>

              {/* PRO */}
              <TiltCard className="h-full">
                <div className="h-full rounded-2xl border border-white/[0.08] bg-[#1D1712] p-6 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#C4B4A2] mb-2">
                      Included in Unlimited:
                    </div>
                    <h3 className="text-sm font-mono font-bold tracking-wide text-[#FAF7F2] mb-2">
                      PRO
                    </h3>
                    <div className="flex items-baseline gap-2 mb-3">
                      <span className="text-2xl font-bold text-[#B8A693] line-through tabular-nums">
                        $20
                      </span>
                      <span className="text-sm font-semibold text-[#E5C6A0] tabular-nums">
                        $0 Unlocked
                      </span>
                    </div>
                    <p className="text-xs text-[#C4B4A2] leading-relaxed mb-5">
                      Originally 2,000 credits/month for active job seekers.
                    </p>
                    <ul className="space-y-2 text-xs text-[#E5D8C7]">
                      <li>2,000 credits/mo → Unlimited</li>
                      <li>Google Search + URL Context Company Intel.</li>
                      <li>Docs Analyzer &amp; 5-Question AI Generator.</li>
                      <li>4-dimension Scorecards &amp; transcripts.</li>
                    </ul>
                  </div>
                  <div className="pt-5 mt-5 border-t border-white/[0.08] text-xs font-medium text-[#E5C6A0]">
                    Unlocked automatically.
                  </div>
                </div>
              </TiltCard>

              {/* PREMIUM */}
              <TiltCard className="h-full">
                <div className="h-full rounded-2xl border border-white/[0.08] bg-[#1D1712] p-6 flex flex-col justify-between">
                  <div>
                    <div className="text-xs font-medium text-[#C4B4A2] mb-2">
                      Included in Unlimited:
                    </div>
                    <h3 className="text-sm font-mono font-bold tracking-wide text-[#FAF7F2] mb-2">
                      PREMIUM
                    </h3>
                    <div className="flex items-baseline gap-2 mb-3">
                      <span className="text-2xl font-bold text-[#B8A693] line-through tabular-nums">
                        $75
                      </span>
                      <span className="text-sm font-semibold text-[#E5C6A0] tabular-nums">
                        $0 Unlocked
                      </span>
                    </div>
                    <p className="text-xs text-[#C4B4A2] leading-relaxed mb-5">
                      Originally 8,000 credits/month with Expert AI reasoning.
                    </p>
                    <ul className="space-y-2 text-xs text-[#D5C6B5]">
                      <li>8,000 credits/mo → Unlimited</li>
                      <li>Expert Reasoning + Gemini Career Coach.</li>
                      <li>Gemini Live Voice Mock &amp; 74-lang translation.</li>
                      <li>ATS Keyword Scanner &amp; Alt+H Stealth card.</li>
                    </ul>
                  </div>
                  <div className="pt-5 mt-5 border-t border-white/[0.08] text-xs font-medium text-[#E5C6A0]">
                    Unlocked automatically.
                  </div>
                </div>
              </TiltCard>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 10 — FOOTER */}
      <footer className="relative bg-[#14100D] pt-12 pb-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-2/3 h-px bg-gradient-to-r from-transparent via-[#C89F72]/45 to-transparent"
        />

        <div className="max-w-[1240px] mx-auto px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div className="space-y-2">
            <div className="font-display text-lg font-bold text-[#FAF7F2]">
              <RevealText text="Ivrqelo" />
            </div>
            <p className="text-xs sm:text-sm text-[#A89786]">
              Ivrqelo — Live AI Copilot, 74-language translate, Gemini Live voice mocks,
              Docs Analyzer, Career Coach &amp; ATS Resume Studio.
            </p>
          </div>

          <nav
            aria-label="Footer workspace links"
            className="flex flex-wrap items-center gap-x-6 gap-y-3 text-xs sm:text-sm font-medium text-[#A89786]"
          >
            <button
              type="button"
              onClick={() => onLaunchWorkspace("copilot")}
              className="hover:text-[#FAF7F2] transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5"
            >
              <Radio className="w-3.5 h-3.5 text-[#E5C6A0]" />
              <span>Live Copilot</span>
            </button>
            <button
              type="button"
              onClick={() => onLaunchWorkspace("mock")}
              className="hover:text-[#FAF7F2] transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5"
            >
              <Mic className="w-3.5 h-3.5 text-[#D6B892]" />
              <span>Mock Interviews</span>
            </button>
            <button
              type="button"
              onClick={() => onLaunchWorkspace("docs")}
              className="hover:text-[#FAF7F2] transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5"
            >
              <FileSearch className="w-3.5 h-3.5 text-emerald-300" />
              <span>Docs Analyzer</span>
            </button>
            <button
              type="button"
              onClick={() => onLaunchWorkspace("resumes")}
              className="hover:text-[#FAF7F2] transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-[#A89786]" />
              <span>Resume Builder</span>
            </button>
            <button
              type="button"
              onClick={() => onLaunchWorkspace("records")}
              className="hover:text-[#FAF7F2] transition-colors whitespace-nowrap cursor-pointer inline-flex items-center gap-1.5"
            >
              <BarChart3 className="w-3.5 h-3.5 text-[#A89786]" />
              <span>Records &amp; Scorecards</span>
            </button>
          </nav>

          <MagneticButton
            onClick={() => scrollToTarget(0)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#EAE0D2] hover:text-[#FAF7F2] bg-[#201913] hover:bg-[#2B221A] border border-white/[0.1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Back to Top</span>
            <ArrowUp className="w-3.5 h-3.5" />
          </MagneticButton>
        </div>
      </footer>
    </div>
  );
};
