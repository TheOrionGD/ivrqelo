import React, { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { FileJson, Mic, RotateCcw, Sparkles, Volume2, Zap } from "lucide-react";
import {
  AiLoader,
  AiResponse,
  AnimatedTags,
  BorderBeam,
  GlassCard,
  NumberFlow,
  SharedAxisX,
  ShimmerSweep,
} from "../ui-kit";

export interface CueDemoScenario {
  id: "sys" | "beh" | "prep";
  label: string;
  question: string;
  opening: string;
  bullets: string[];
  matchMode: string;
  contextSource: string;
}

const SHOWCASE_SCENARIOS: CueDemoScenario[] = [
  {
    id: "sys",
    label: "System Design",
    question: "How does automatic pause detection trigger live Responder cues?",
    opening:
      "When the interviewer pauses for your configured cutoff (1.0s–2.0s), Ivrqelo commits the live transcript and streams first-person talking points from your uploaded Resume JSON.",
    bullets: [
      "Continuous microphone or browser tab audio monitoring with zero manual stops.",
      "Direct word-for-word delivery whenever a question matches your Prepared Answers.",
      "Manual instant trigger anytime using Right Shift or Alt+G.",
    ],
    matchMode: "Auto-Cutoff · 1.4s Pause",
    contextSource: "Resume JSON + System Tab Audio",
  },
  {
    id: "beh",
    label: "Behavioral",
    question: "How does Resume JSON grounding personalize my answers?",
    opening:
      "Every uploaded PDF, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), text, or image resume is extracted into structured JSON—keeping your real roles, metrics, and deep-dive projects front and center.",
    bullets: [
      "Cites only the actual companies, dates, and projects from your uploaded file.",
      "Combines your target JD, researched company brief, and analyzed documents automatically.",
      "Supports Concise, Standard, and Detailed cues across 31 Responder languages (plus 74-lang live translation).",
    ],
    matchMode: "Resume JSON Grounded",
    contextSource: "Structured Experience + Target JD",
  },
  {
    id: "prep",
    label: "Prepared Q&A",
    question: "Can I use word-for-word scripts or auto-generate Q&As?",
    opening:
      "Yes—add alternate phrasings separated by slashes, or click Auto-Generate 5 Tailored Q&As from your Resume JSON, Target JD, and Company Brief.",
    bullets: [
      "Matches spoken phrasings automatically during your live call, or drafts answers with AI.",
      "Translates naturally when your Responder language differs from the interviewer.",
      "Stays synced cleanly with manual instant trigger on Right Shift or Alt+G.",
    ],
    matchMode: "Word-for-Word Match",
    contextSource: "Prepared Q&A Script Bank",
  },
];

const WAVE_BARS = [
  0.34, 0.58, 0.85, 0.44, 0.92, 0.66, 0.38, 0.78, 0.96, 0.54, 0.42, 0.81,
  0.62, 0.47, 0.88, 0.73, 0.39, 0.68, 0.91, 0.52, 0.36, 0.74, 0.61, 0.43,
];

interface LiveShowcaseConsoleProps {
  resumesCount: number;
  jobsCount: number;
  preparedCount: number;
  onLaunchCopilot: () => void;
}

export const LiveShowcaseConsole: React.FC<LiveShowcaseConsoleProps> = ({
  resumesCount,
  jobsCount,
  preparedCount,
  onLaunchCopilot,
}) => {
  const prefersReduced = useReducedMotion();
  const [selectedId, setSelectedId] = useState<"sys" | "beh" | "prep">("sys");
  const [cutoffWindow, setCutoffWindow] = useState<"1.0s" | "1.4s" | "2.0s">("1.4s");
  const [activeLayer, setActiveLayer] = useState<"SESSION" | "RESUME" | "JD">("SESSION");
  const [typedQuestionLen, setTypedQuestionLen] = useState(() =>
    Math.min(28, SHOWCASE_SCENARIOS[0].question.length)
  );
  const [typedAnswerLen, setTypedAnswerLen] = useState(() =>
    Math.min(44, SHOWCASE_SCENARIOS[0].opening.length)
  );
  const [streamPhase, setStreamPhase] = useState<"listening" | "cutoff" | "streaming" | "done">("streaming");
  const [replaySeed, setReplaySeed] = useState(0);
  const timerRefs = useRef<number[]>([]);

  const scenario =
    SHOWCASE_SCENARIOS.find((s) => s.id === selectedId) || SHOWCASE_SCENARIOS[0];

  useEffect(() => {
    timerRefs.current.forEach((id) => window.clearTimeout(id));
    timerRefs.current = [];

    if (prefersReduced) {
      setTypedQuestionLen(scenario.question.length);
      setTypedAnswerLen(scenario.opening.length);
      setStreamPhase("done");
      return;
    }

    const qLen = scenario.question.length;
    const aLen = scenario.opening.length;
    let qPos = replaySeed === 0 ? Math.min(qLen, 18) : 6;
    let aPos = 0;

    setTypedQuestionLen(qPos);
    setTypedAnswerLen(0);
    setStreamPhase("listening");

    const typeQuestion = () => {
      qPos = Math.min(qLen, qPos + 4);
      setTypedQuestionLen(qPos);
      if (qPos < qLen) {
        timerRefs.current.push(window.setTimeout(typeQuestion, 20));
      } else {
        setStreamPhase("cutoff");
        timerRefs.current.push(
          window.setTimeout(() => {
            setStreamPhase("streaming");
            typeAnswer();
          }, 260)
        );
      }
    };

    const typeAnswer = () => {
      aPos = Math.min(aLen, aPos + 6);
      setTypedAnswerLen(aPos);
      if (aPos < aLen) {
        timerRefs.current.push(window.setTimeout(typeAnswer, 16));
      } else {
        setStreamPhase("done");
      }
    };

    timerRefs.current.push(window.setTimeout(typeQuestion, 90));

    return () => {
      timerRefs.current.forEach((id) => window.clearTimeout(id));
      timerRefs.current = [];
    };
  }, [scenario, replaySeed, prefersReduced]);

  const handleInstantTrigger = () => {
    timerRefs.current.forEach((id) => window.clearTimeout(id));
    timerRefs.current = [];
    setTypedQuestionLen(scenario.question.length);
    setTypedAnswerLen(scenario.opening.length);
    setStreamPhase("done");
  };

  return (
    <div className="relative">
      {/* Subtle dark atmospheric backlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-6 -inset-y-8 rounded-[32px] bg-[radial-gradient(ellipse_at_25%_20%,rgba(200,159,114,0.16),transparent_55%),radial-gradient(ellipse_at_80%_75%,rgba(140,94,60,0.12),transparent_55%)]"
      />

      <BorderBeam active={!prefersReduced} className="shadow-[0_32px_90px_-24px_rgba(0,0,0,0.85)]">
        <GlassCard dark className="rounded-[15px] border-0 bg-[#1B1510]/95 overflow-hidden">
          {/* Top Session Chrome */}
          <div className="px-4 sm:px-6 py-3.5 border-b border-white/[0.08] bg-[#221A14]/90 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2.5 text-xs font-medium text-[#EAE0D2]">
                <Volume2 className="w-4 h-4 text-[#C89F72] shrink-0" />
                <ShimmerSweep className="font-semibold dark:from-[#FAF7F2] dark:via-[#E5C6A0] dark:to-[#FAF7F2]">
                  Dual Audio Capture
                </ShimmerSweep>
                <span className="text-[#7A6A5B]" aria-hidden="true">·</span>
                <span className="text-[#A89786]">Zoom / Meet / Teams</span>
              </div>

              <div className="h-3.5 w-px bg-white/10 hidden sm:block" aria-hidden="true" />

              <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.04] border border-white/[0.08]">
                {(["SESSION", "RESUME", "JD"] as const).map((layer) => (
                  <button
                    key={layer}
                    type="button"
                    onClick={() => setActiveLayer(layer)}
                    className={`relative px-2.5 py-1 text-[11px] font-mono font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeLayer === layer
                        ? "text-[#E5C6A0]"
                        : "text-[#A89786] hover:text-[#EAE0D2]"
                    }`}
                  >
                    {activeLayer === layer && (
                      <motion.span
                        layoutId="showcase-layer-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-md bg-[#8C5E3C]/30 border border-[#C89F72]/40"
                      />
                    )}
                    <span className="relative z-10">{layer}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#E5C6A0]">
                <span className="relative flex h-2 w-2">
                  {streamPhase !== "done" && !prefersReduced && (
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C89F72] opacity-75" />
                  )}
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#C89F72]" />
                </span>
                <span>Recording live · Unlimited</span>
              </div>

              <button
                type="button"
                onClick={() => setReplaySeed((s) => s + 1)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium text-[#D5C6B5] hover:text-[#FAF7F2] bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                aria-label="Replay live transcription simulation"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Replay</span>
              </button>
            </div>
          </div>

          {/* Interactive Track Switcher + Acoustic Energy Strip */}
          <div className="px-4 sm:px-6 py-3 border-b border-white/[0.06] bg-[#1F1812] flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Interview cue scenario">
              {SHOWCASE_SCENARIOS.map((item) => {
                const active = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    role="tab"
                    aria-selected={active}
                    type="button"
                    onClick={() => {
                      setSelectedId(item.id);
                      setActiveLayer("SESSION");
                    }}
                    className={`relative px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? "text-[#231B15] font-semibold"
                        : "text-[#D5C6B5] bg-white/[0.04] hover:bg-white/[0.08] hover:text-[#FAF7F2]"
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="showcase-scenario-pill"
                        transition={{ type: "spring", stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#FAF7F2] shadow-sm"
                      />
                    )}
                    <span className="relative z-10">{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Acoustic Live Waveform */}
            <div className="flex items-center gap-3">
              <div className="flex items-end gap-[3px] h-5" aria-hidden="true">
                {WAVE_BARS.map((height, idx) => {
                  const isLive = streamPhase === "listening" || streamPhase === "cutoff";
                  return (
                    <motion.span
                      key={idx}
                      animate={
                        prefersReduced
                          ? { scaleY: height }
                          : isLive
                          ? {
                              scaleY: [height * 0.45, Math.min(1, height * 1.15), height * 0.35],
                            }
                          : { scaleY: height * 0.42 }
                      }
                      transition={
                        prefersReduced
                          ? undefined
                          : {
                              duration: 0.75 + (idx % 4) * 0.14,
                              repeat: isLive ? Infinity : 0,
                              repeatType: "mirror",
                              ease: "easeInOut",
                              delay: idx * 0.025,
                            }
                      }
                      style={{ originY: 1, height: "100%" }}
                      className={`w-[2.5px] rounded-full ${
                        idx % 3 === 0 ? "bg-[#E5C6A0]/80" : "bg-[#C89F72]/75"
                      }`}
                    />
                  );
                })}
              </div>
              <span className="text-[11px] font-mono text-[#A89786] tabular-nums hidden sm:inline">
                {streamPhase === "listening"
                  ? "Captioning speech..."
                  : streamPhase === "cutoff"
                  ? `Silence cutoff (${cutoffWindow})`
                  : streamPhase === "streaming"
                  ? "Streaming cue..."
                  : scenario.matchMode}
              </span>
            </div>
          </div>

          {/* Main Workspace Split Inside Product Console */}
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left 8 cols: Interviewer -> AI Answer live panels */}
            <div className="lg:col-span-8 min-w-0 p-5 sm:p-6 space-y-4">
              {/* Interviewer Transcript Card */}
              <div className="rounded-xl border border-white/[0.08] bg-[#241C16] p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#E5C6A0]">
                    <Mic className="w-3.5 h-3.5" />
                    <span>Interviewer:</span>
                  </div>
                  <span className="text-[11px] font-mono text-[#A89786] tabular-nums">
                    {cutoffWindow} pause threshold
                  </span>
                </div>

                <p className="text-base sm:text-lg font-medium text-[#FAF7F2] leading-snug min-h-[3.2rem]">
                  “{scenario.question.slice(0, typedQuestionLen)}
                  {streamPhase === "listening" && !prefersReduced && (
                    <span className="inline-block w-0.5 h-4 ml-1 align-middle bg-[#C89F72] animate-pulse" />
                  )}
                  {typedQuestionLen >= scenario.question.length ? "”" : ""}
                </p>
              </div>

              {/* AI Answer Floating Responder Card with SharedAxisX */}
              <SharedAxisX stepKey={`${scenario.id}-${activeLayer}`}>
                <div className="rounded-xl border border-[#C89F72]/35 bg-[linear-gradient(180deg,rgba(46,35,26,0.92),rgba(27,21,16,0.96))] p-4 sm:p-5 space-y-4 shadow-[0_20px_50px_-20px_rgba(140,94,60,0.3)]">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/[0.08]">
                    <div className="flex items-center gap-2 text-xs font-semibold text-[#D6B892]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>
                        {activeLayer === "SESSION"
                          ? "AI Answer:"
                          : activeLayer === "RESUME"
                          ? "Grounded Resume JSON:"
                          : "Target Job Description:"}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-[#A89786] tabular-nums">
                      {scenario.contextSource}
                    </span>
                  </div>

                  {activeLayer === "SESSION" ? (
                    <>
                      {typedAnswerLen === 0 ? (
                        <div className="min-h-[3rem] flex items-center">
                          <AiLoader
                            dark
                            label={
                              streamPhase === "cutoff"
                                ? `Detected ${cutoffWindow} pause — generating cue...`
                                : "Listening for interviewer question..."
                            }
                          />
                        </div>
                      ) : (
                        <AiResponse streaming={streamPhase === "streaming"} dark>
                          <p className="text-sm sm:text-[15px] text-[#FAF7F2] leading-relaxed font-medium min-h-[3rem]">
                            {scenario.opening.slice(0, typedAnswerLen)}
                          </p>
                        </AiResponse>
                      )}

                      <ul className="space-y-2.5 pt-1">
                        {scenario.bullets.map((bullet, idx) => (
                          <li
                            key={idx}
                            className="flex items-start gap-2.5 text-xs sm:text-sm text-[#D5C6B5] leading-relaxed"
                          >
                            <span
                              aria-hidden="true"
                              className="mt-2 w-1.5 h-1.5 rounded-full bg-[#C89F72]/80 shrink-0"
                            />
                            <span>{bullet}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : activeLayer === "RESUME" ? (
                    <div className="font-mono text-xs text-[#D5C6B5] bg-[#16110D] rounded-lg border border-white/[0.08] p-3.5 space-y-1">
                      <div className="text-[#E5C6A0]">{"{"}</div>
                      <div className="pl-4">
                        "resumesStored": <span className="text-[#D6B892]">{resumesCount}</span>,
                      </div>
                      <div className="pl-4">
                        "sourceMode": <span className="text-emerald-300">"Structured Resume JSON"</span>,
                      </div>
                      <div className="pl-4">
                        "groundingPolicy": <span className="text-[#EAE0D2]">"Zero fabricated roles or dates"</span>
                      </div>
                      <div className="text-[#E5C6A0]">{"}"}</div>
                    </div>
                  ) : (
                    <div className="font-mono text-xs text-[#D5C6B5] bg-[#16110D] rounded-lg border border-white/[0.08] p-3.5 space-y-1">
                      <div className="text-[#E5C6A0]">{"{"}</div>
                      <div className="pl-4">
                        "jobTargetsSaved": <span className="text-[#D6B892]">{jobsCount}</span>,
                      </div>
                      <div className="pl-4">
                        "preparedAnswers": <span className="text-[#D6B892]">{preparedCount}</span>,
                      </div>
                      <div className="pl-4">
                        "keywordAlignment": <span className="text-emerald-300">"Live rubric & ATS matching"</span>
                      </div>
                      <div className="text-[#E5C6A0]">{"}"}</div>
                    </div>
                  )}

                  {/* Bottom Action & Hotkey Controls inside console */}
                  <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2 text-xs text-[#A89786]">
                      <span>Cutoff</span>
                      <div className="inline-flex items-center gap-0.5 p-0.5 rounded-md bg-white/[0.04] border border-white/[0.08]">
                        {(["1.0s", "1.4s", "2.0s"] as const).map((win) => (
                          <button
                            key={win}
                            type="button"
                            onClick={() => {
                              setCutoffWindow(win);
                              setReplaySeed((s) => s + 1);
                            }}
                            className={`px-2 py-0.5 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                              cutoffWindow === win
                                ? "bg-[#8C5E3C] text-[#FAF7F2]"
                                : "text-[#A89786] hover:text-[#FAF7F2]"
                            }`}
                          >
                            {win}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={handleInstantTrigger}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#EAE0D2] bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Zap className="w-3.5 h-3.5 text-[#E5C6A0]" />
                        <span>Right Shift / Alt+G</span>
                      </button>
                      <button
                        type="button"
                        onClick={onLaunchCopilot}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Open Live Copilot</span>
                      </button>
                    </div>
                  </div>
                </div>
              </SharedAxisX>
            </div>

            {/* Right 4 cols: Live Context Grounding + Supporting Capabilities */}
            <div className="lg:col-span-4 min-w-0 border-t lg:border-t-0 lg:border-l border-white/[0.08] bg-[#16110D]/70 p-5 sm:p-6 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#FAF7F2]">Workspace Grounding</span>
                  <span className="font-mono text-[#A89786] tabular-nums">Local Vault</span>
                </div>

                <AnimatedTags
                  tags={["Auto-Cutoff", "74-Lang Translate", "Stealth Alt+H"]}
                  activeTag={selectedId === "prep" ? "74-Lang Translate" : "Auto-Cutoff"}
                />

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                    <span className="text-[#A89786] flex items-center gap-2">
                      <FileJson className="w-3.5 h-3.5 text-[#D6B892]" />
                      Resume JSON
                    </span>
                    <span className="font-mono text-[#EAE0D2] tabular-nums">
                      {resumesCount > 0 ? (
                        <><NumberFlow value={resumesCount} /> loaded</>
                      ) : (
                        "Ready to upload"
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                    <span className="text-[#A89786]">Target JD</span>
                    <span className="font-mono text-[#EAE0D2] tabular-nums">
                      {jobsCount > 0 ? (
                        <><NumberFlow value={jobsCount} /> saved</>
                      ) : (
                        "Ready to add"
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between py-2 border-b border-white/[0.06]">
                    <span className="text-[#A89786]">Prepared Q&amp;A</span>
                    <span className="font-mono text-[#EAE0D2] tabular-nums">
                      {preparedCount > 0 ? (
                        <><NumberFlow value={preparedCount} /> scripts</>
                      ) : (
                        "Word-for-word ready"
                      )}
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-white/[0.08]">
                <div className="text-xs font-semibold text-[#EAE0D2]">
                  Hands-Free Capture Guarantees
                </div>
                <ul className="space-y-2.5 text-xs text-[#A89786] leading-relaxed">
                  <li>Continuous microphone or browser tab audio monitoring with zero manual stops.</li>
                  <li>Direct word-for-word delivery whenever a question matches your Prepared Answers.</li>
                  <li>Manual instant trigger anytime using Right Shift or Alt+G.</li>
                </ul>
              </div>
            </div>
          </div>
        </GlassCard>
      </BorderBeam>
    </div>
  );
};
