import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  AudioLines,
  Check,
  Eye,
  EyeOff,
  FileText,
  Mic,
  Monitor,
  Sparkles,
} from "lucide-react";
import {
  BorderBeam,
  GlassCard,
  MagneticButton,
  MorphIcon,
  RevealText,
  SvgDrawOnScroll,
} from "../ui-kit";
import { SplitHeadline, prefersReducedMotion } from "./useLandingMotion";

gsap.registerPlugin(ScrollTrigger);

interface CopilotArchitectureSectionProps {
  resumesCount: number;
  preparedCount: number;
  onLaunchCopilot: () => void;
}

export const CopilotArchitectureSection: React.FC<
  CopilotArchitectureSectionProps
> = ({ resumesCount, preparedCount, onLaunchCopilot }) => {
  const sectionRef = useRef<HTMLElement | null>(null);
  const backLayerRef = useRef<HTMLDivElement | null>(null);
  const frontLayerRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();

  const [audioMode, setAudioMode] = useState<"tab" | "mic">("tab");
  const [stealthHidden, setStealthHidden] = useState(false);
  const [stealthOpacity, setStealthOpacity] = useState(0.94);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section || prefersReducedMotion()) return;

    const mm = gsap.matchMedia();
    mm.add("(min-width: 1024px)", () => {
      if (backLayerRef.current) {
        gsap.fromTo(
          backLayerRef.current,
          { y: 24 },
          {
            y: -22,
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.7,
            },
          }
        );
      }

      if (frontLayerRef.current) {
        gsap.fromTo(
          frontLayerRef.current,
          { y: 38 },
          {
            y: -30,
            ease: "none",
            scrollTrigger: {
              trigger: section,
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

  return (
    <section
      id="copilot"
      ref={sectionRef}
      className="relative py-20 lg:py-28 border-b border-white/[0.08] bg-[#16110D] overflow-x-clip scroll-mt-20"
    >
      {/* Ambient radial lighting */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 right-0 w-[600px] h-[600px] rounded-full bg-[radial-gradient(circle,rgba(200,159,114,0.12),transparent_65%)]"
      />

      <div className="max-w-[1240px] mx-auto px-6 relative">
        {/* Top Editorial Header + Action */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-14">
          <div className="max-w-2xl">
            <div className="text-xs font-mono text-[#D6B892] tracking-wide mb-3">
              <RevealText text="01 · Feature Architecture" />
            </div>
            <SplitHeadline
              as="h2"
              text="Real-Time Interview Copilot"
              className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-[#FAF7F2] leading-[1.08] mb-5"
            />
            <p className="text-base text-[#D5C6B5] leading-relaxed">
              Listens to Zoom, Google Meet, Microsoft Teams, or WebEx audio directly
              from your browser tab or microphone. Streams tailored first-person talking
              points in 31 Responder languages (plus 74-language live speech translation),
              grounded in Resume JSON, Analyzed Docs, and Company Intel inside a stealth
              overlay.
            </p>
          </div>

          <div className="shrink-0">
            <MagneticButton
              onClick={onLaunchCopilot}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_12px_30px_-10px_rgba(140,94,60,0.55)]"
            >
              <span>Open Live Copilot</span>
              <ArrowRight className="w-4 h-4" />
            </MagneticButton>
          </div>
        </div>

        {/* Layered Product Architecture Composition */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center mb-14">
          {/* Left 7 cols: Multi-layer Floating Product Canvas */}
          <div className="lg:col-span-7 min-w-0 relative">
            {/* Background Main Copilot Stage */}
            <div ref={backLayerRef}>
              <BorderBeam active={!prefersReduced}>
                <GlassCard dark className="rounded-[15px] border-0 bg-[#1D1712] p-5 sm:p-6 shadow-2xl space-y-5">
                  {/* Audio Capture Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-white/[0.08]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setAudioMode("tab")}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          audioMode === "tab"
                            ? "bg-[#C89F72]/15 text-[#E5C6A0] border-[#C89F72]/40"
                            : "bg-white/[0.03] text-[#A89786] border-white/[0.08] hover:text-[#FAF7F2]"
                        }`}
                      >
                        <Monitor className="w-3.5 h-3.5" />
                        <span>Browser Tab Audio</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setAudioMode("mic")}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          audioMode === "mic"
                            ? "bg-[#C89F72]/15 text-[#E5C6A0] border-[#C89F72]/40"
                            : "bg-white/[0.03] text-[#A89786] border-white/[0.08] hover:text-[#FAF7F2]"
                        }`}
                      >
                        <Mic className="w-3.5 h-3.5" />
                        <span>Microphone</span>
                      </button>
                    </div>

                    <div className="text-xs font-mono text-[#A89786] tabular-nums">
                      {audioMode === "tab"
                        ? "Zoom · Meet · Teams · WebEx"
                        : "Hands-free Auto-VAD"}
                    </div>
                  </div>

                  {/* Live Captions & Waveform Strip */}
                  <div className="rounded-xl bg-[#251D17] border border-white/[0.08] p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#E5C6A0] flex items-center gap-2">
                        <AudioLines className="w-3.5 h-3.5" />
                        <span>Live Speech Captions</span>
                      </span>
                      <span className="font-mono text-[#A89786] tabular-nums">
                        Auto-cutoff active
                      </span>
                    </div>
                    <p className="text-sm text-[#EAE0D2] leading-relaxed">
                      “Walk through a system design trade-off where you reduced tail latency
                      without blowing up infrastructure cost.”
                    </p>
                    <SvgDrawOnScroll />
                  </div>

                  {/* Grounded Responder Output */}
                  <div className="rounded-xl bg-[#2A2018] border border-[#C89F72]/30 p-4 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#D6B892] flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>AI Responder</span>
                      </span>
                      <span className="font-mono text-[#A89786] tabular-nums">
                        Resume JSON ({resumesCount}) · Prepared ({preparedCount})
                      </span>
                    </div>
                    <p className="text-sm text-[#FAF7F2] leading-relaxed">
                      Starts with your verified metrics from Resume JSON, Target JD,
                      Analyzed Docs, and Company Brief—laying out the STAR story and closing
                      with concrete p95/p99 latency impact.
                    </p>
                  </div>
                </GlassCard>
              </BorderBeam>
            </div>

            {/* Foreground Parallax Floating Stealth Overlay Card */}
            <div
              ref={frontLayerRef}
              className="mt-5 lg:mt-0 lg:w-[340px] lg:ml-auto lg:-mt-20 relative z-10"
            >
              <AnimatePresence mode="wait">
                {!stealthHidden ? (
                  <motion.div
                    key="stealth-open"
                    initial={prefersReduced ? false : { opacity: 0, y: 10 }}
                    animate={{ opacity: stealthOpacity, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    transition={{ duration: 0.2 }}
                    className="rounded-xl border border-[#C89F72]/35 bg-[#1B1510]/95 backdrop-blur-xl p-4 shadow-[0_24px_60px_-15px_rgba(0,0,0,0.9)] space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/[0.08]">
                      <div className="text-xs font-semibold text-[#FAF7F2] flex items-center gap-2">
                        <MorphIcon
                          active={stealthHidden}
                          iconA={<EyeOff className="w-3.5 h-3.5 text-[#D6B892]" />}
                          iconB={<Eye className="w-3.5 h-3.5 text-[#E5C6A0]" />}
                        />
                        <span>Stealth Cue Card</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setStealthHidden(true)}
                        className="px-2 py-0.5 text-[11px] font-mono text-[#D5C6B5] hover:text-[#FAF7F2] bg-white/[0.06] rounded border border-white/[0.08] cursor-pointer"
                      >
                        Alt+H Hide
                      </button>
                    </div>

                    <div className="text-xs text-[#D5C6B5] leading-relaxed">
                      Compact floating overlay stays invisible to screen-share
                      participants when toggled with{" "}
                      <span className="font-mono text-[#E5C6A0]">Alt+H</span>.
                    </div>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <label
                        htmlFor="landing-stealth-opacity"
                        className="text-[11px] font-mono text-[#A89786]"
                      >
                        Opacity {Math.round(stealthOpacity * 100)}%
                      </label>
                      <input
                        id="landing-stealth-opacity"
                        type="range"
                        min={0.55}
                        max={1}
                        step={0.05}
                        value={stealthOpacity}
                        onChange={(e) =>
                          setStealthOpacity(parseFloat(e.target.value))
                        }
                        className="w-28 accent-[#8C5E3C] cursor-pointer"
                      />
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="stealth-hidden"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    className="flex justify-end"
                  >
                    <button
                      type="button"
                      onClick={() => setStealthHidden(false)}
                      className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#241C16] border border-[#C89F72]/40 hover:border-[#C89F72] rounded-xl shadow-lg cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#E5C6A0]" />
                      <span>Reveal Stealth Cue Card (Alt+H)</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Right 5 cols: Editorial Feature Details & Supporting Guarantees */}
          <div className="lg:col-span-5 min-w-0 space-y-8">
            <div className="space-y-6 divide-y divide-white/[0.08]">
              <div className="pt-2">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-[#FAF7F2] mb-1.5">
                  <AudioLines className="w-4 h-4 text-[#E5C6A0] shrink-0" />
                  <span>Tab &amp; Mic Audio</span>
                </div>
                <p className="text-sm text-[#A89786] leading-relaxed">
                  Capture browser tab audio or microphone with automatic pause cutoff.
                </p>
              </div>

              <div className="pt-5">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-[#FAF7F2] mb-1.5">
                  <EyeOff className="w-4 h-4 text-[#D6B892] shrink-0" />
                  <span>Stealth Cue Card</span>
                </div>
                <p className="text-sm text-[#A89786] leading-relaxed">
                  Compact floating overlay with Alt+H instant hide toggle.
                </p>
              </div>

              <div className="pt-5">
                <div className="flex items-center gap-2.5 text-sm font-semibold text-[#FAF7F2] mb-1.5">
                  <FileText className="w-4 h-4 text-[#E5C6A0] shrink-0" />
                  <span>Full Context &amp; Docs Grounded</span>
                </div>
                <p className="text-sm text-[#A89786] leading-relaxed">
                  Cites your real metrics from Resume JSON, Company Brief, Prepared Q&amp;As, and Analyzed Docs.
                </p>
              </div>
            </div>

            <div className="pt-6 border-t border-white/[0.08] space-y-3">
              <div className="flex items-start gap-2.5 text-sm text-[#D5C6B5]">
                <Check className="w-4 h-4 text-[#C89F72] mt-0.5 shrink-0" />
                <span>
                  Captures system tab audio or microphone with automatic silence cutoff.
                </span>
              </div>
              <div className="flex items-start gap-2.5 text-sm text-[#D5C6B5]">
                <Check className="w-4 h-4 text-[#C89F72] mt-0.5 shrink-0" />
                <span>
                  Live speech translation across 74 languages with 5 Studio Voices &amp; &ldquo;Send to Responder&rdquo;.
                </span>
              </div>
              <div className="flex items-start gap-2.5 text-sm text-[#D5C6B5]">
                <Check className="w-4 h-4 text-[#C89F72] mt-0.5 shrink-0" />
                <span>
                  Stealth overlay mode with opacity control and Alt+H instant hide.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
