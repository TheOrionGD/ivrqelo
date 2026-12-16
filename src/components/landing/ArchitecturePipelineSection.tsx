import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ChevronDown, Database, FileJson, Radio, ShieldCheck } from "lucide-react";
import {
  AiArtifact,
  AiReasoning,
  AiTaskList,
  AiToolCall,
  FileTree,
  RevealText,
} from "../ui-kit";
import { SplitHeadline } from "./useLandingMotion";

interface ArchitecturePipelineSectionProps {
  resumesCount: number;
  jobsCount: number;
  preparedCount: number;
}

interface ArchItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  body: string;
  diagramType: "vad" | "json" | "prepared" | "unlimited";
}

const ARCH_ITEMS: ArchItem[] = [
  {
    id: "vad",
    index: "01",
    title: "Automatic Silence Cutoff, Captions & 74-Lang Translate",
    subtitle: "Hands-free turn detection plus live multi-language speech translation.",
    body: "Live Copilot monitors microphone or shared browser-tab audio alongside real-time speech transcription (31 languages) and a 74-language Live Speech Translator with 5 Studio Voices. Once the interviewer pauses for your selected cutoff window (1.0s, 1.4s, or 2.0s), the committed question streams to AI Answer—or triggers anytime via Right Shift / Alt+G.",
    diagramType: "vad",
  },
  {
    id: "json",
    index: "02",
    title: "Multi-Format Resume JSON & Docs Analyzer",
    subtitle: "Extract PDF, Word (.docx), Excel (.xlsx), PowerPoint (.pptx), TXT, MD, JSON & Images.",
    body: "Uploaded resumes and supporting reference files parse into inspectable Resume JSON and Analyzed Documents capturing your headline, roles, metrics, architecture notes, and deep-dive projects. Live Copilot, Voice Mock Interviews, and Gemini Career Coach ground every response directly in your verified workspace files.",
    diagramType: "json",
  },
  {
    id: "prepared",
    index: "03",
    title: "Google Search Company Intel, 5-Q&A Generator & Scripts",
    subtitle: "Live web research, URL context, and word-for-word Prepared Answers.",
    body: "Before your call, run automated Google Search + URL Context company research, refine project trade-offs, draft or auto-generate 5 tailored Prepared Q&As from your Resume JSON + JD, and store alternate '/' phrasings. Matching prompts deliver your prepared script word for word (automatically translated if your Responder language differs).",
    diagramType: "prepared",
  },
  {
    id: "unlimited",
    index: "04",
    title: "Gemini Live Voice Mocks, Career Coach & Local Privacy",
    subtitle: "Full-duplex 16kHz voice drills, AI Resume rewrites, and zero credit limits.",
    body: "Every capability—including 16kHz Gemini Live duplex Voice Mock Interviews (5 Studio Voices), Turn-by-Turn Coach, Gemini Career Coach drawer, 4-dimension Scorecards, AI Bullet & Summary rewrites, ATS Keyword Matching, Alt+H stealth overlay, and PDF export—is unlocked at $0 with data stored locally in your browser.",
    diagramType: "unlimited",
  },
];

const ArchitectureDiagram: React.FC<{
  type: ArchItem["diagramType"];
  resumesCount: number;
  jobsCount: number;
  preparedCount: number;
}> = ({ type, resumesCount, jobsCount, preparedCount }) => {
  const prefersReduced = useReducedMotion();

  if (type === "vad") {
    const stages = [
      { label: "Audio Input", detail: "Tab or Mic Stream", accent: "text-[#E5C6A0] border-[#C89F72]/35" },
      { label: "Live Captions", detail: "Real-Time Transcript", accent: "text-[#EAE0D2] border-white/15" },
      { label: "Silence Cutoff", detail: "1.0s / 1.4s / 2.0s", accent: "text-[#D6B892] border-[#8C5E3C]/50" },
      { label: "AI Responder", detail: "Right Shift / Alt+G", accent: "text-[#FAF7F2] border-[#C89F72]/55" },
    ];
    return (
      <div className="mt-5 rounded-xl bg-[#16110D] border border-white/[0.08] p-4 space-y-4">
        <div className="flex items-center justify-between text-[11px] font-mono text-[#A89786]">
          <span className="inline-flex items-center gap-1.5 text-[#D6B892]">
            <Radio className="w-3.5 h-3.5" />
            Hands-Free Turn Detection Flow
          </span>
          <span className="tabular-nums">&lt; 400ms stream start</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          {stages.map((stage, i) => (
            <motion.div
              key={stage.label}
              initial={prefersReduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25, delay: i * 0.06 }}
              className={`rounded-lg bg-[#221B15] border px-3 py-2.5 ${stage.accent}`}
            >
              <div className="text-[11px] font-mono opacity-80">0{i + 1}</div>
              <div className="text-xs font-semibold text-[#FAF7F2] mt-0.5">{stage.label}</div>
              <div className="text-[11px] text-[#A89786] mt-0.5 tabular-nums">{stage.detail}</div>
            </motion.div>
          ))}
        </div>
        <AiTaskList
          tasks={[
            { label: "Browser Tab / Mic VAD energy lock", state: "done" },
            { label: "Realtime Gemini SSE response stream", state: "done" },
          ]}
        />
      </div>
    );
  }

  if (type === "json") {
    return (
      <div className="mt-5 rounded-xl bg-[#16110D] border border-white/[0.08] p-4 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
        <div className="space-y-3 text-xs text-[#D5C6B5] min-w-0">
          <div className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#D6B892]">
            <FileJson className="w-3.5 h-3.5" />
            <span>Live Workspace Schema</span>
          </div>
          <p className="text-[#A89786] leading-relaxed">
            Every PDF, Word, Excel, PowerPoint, TXT, Markdown, JSON, or image file parses
            into structured JSON and indexed context for Copilot, Mock Mocks &amp; Coach.
          </p>
          <FileTree
            nodes={[
              {
                name: "resume.json",
                children: [
                  { name: "experiences", value: "Verified roles & metrics" },
                  { name: "projects", value: "Deep-dive trade-offs" },
                ],
              },
            ]}
          />
        </div>
        <AiArtifact title="workspace-context.json" subtitle="Local Schema">
          <pre className="min-w-0 max-w-full font-mono text-[11px] text-[#EAE0D2] overflow-x-auto tabular-nums">
{`{
  "resumesLoaded": ${resumesCount},
  "jobTargets": ${jobsCount},
  "preparedAnswers": ${preparedCount},
  "creditsRemaining": "Unlimited"
}`}
          </pre>
        </AiArtifact>
      </div>
    );
  }

  if (type === "prepared") {
    return (
      <div className="mt-5 rounded-xl bg-[#16110D] border border-white/[0.08] p-4 space-y-3">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#FAF7F2]">
              Context Fusion &amp; Script Matcher
            </div>
            <div className="text-xs text-[#A89786]">
              Matches alternate “/” scripts first, then blends Company Brief (Google Search),
              Target JD, Deep-Dive Projects &amp; Analyzed Docs.
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-[#E5C6A0]">
            <span>Prompt Match</span>
            <ArrowRight className="w-3.5 h-3.5" />
            <span className="text-[#D6B892]">Word-for-Word / Translated</span>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <AiToolCall
            toolName="matchPreparedScript"
            status="done"
            detail={`${preparedCount} stored scripts`}
          />
          <AiReasoning
            title="Context Fusion Order"
            steps={[
              "Check exact / phrasing match in Prepared Q&A bank",
              "Blend Target JD, Google Search Company Brief & Analyzed Docs",
              "Stream first-person answer across 31 Responder languages",
            ]}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="mt-5 rounded-xl bg-[#16110D] border border-white/[0.08] p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
      <div className="rounded-lg bg-[#201913] border border-white/[0.08] p-3">
        <div className="flex items-center gap-1.5 font-semibold text-[#FAF7F2] mb-1">
          <ShieldCheck className="w-3.5 h-3.5 text-[#E5C6A0]" />
          <span>Local Browser Storage</span>
        </div>
        <div className="text-[#A89786]">
          Resumes, JDs, prepared scripts, and transcripts remain private on your device.
        </div>
      </div>
      <div className="rounded-lg bg-[#201913] border border-white/[0.08] p-3">
        <div className="flex items-center gap-1.5 font-semibold text-[#FAF7F2] mb-1">
          <Database className="w-3.5 h-3.5 text-[#D6B892]" />
          <span>Instant JSON &amp; PDF Export</span>
        </div>
        <div className="text-[#A89786]">
          Download full workspace backups or print-ready ATS PDF resumes anytime.
        </div>
      </div>
      <div className="rounded-lg bg-[#201913] border border-white/[0.08] p-3">
        <div className="font-semibold text-[#FAF7F2] mb-1 tabular-nums">$0 / Forever</div>
        <div className="text-[#A89786]">
          Gemini Live voice mocks, 74-lang translate, Career Coach, ATS scans &amp; stealth mode unlocked.
        </div>
      </div>
    </div>
  );
};

export const ArchitecturePipelineSection: React.FC<
  ArchitecturePipelineSectionProps
> = ({ resumesCount, jobsCount, preparedCount }) => {
  const prefersReduced = useReducedMotion();
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({
    vad: true,
    json: false,
    prepared: false,
    unlimited: false,
  });

  const allExpanded = ARCH_ITEMS.every((item) => openMap[item.id]);

  const toggleAll = () => {
    const nextVal = !allExpanded;
    const next: Record<string, boolean> = {};
    ARCH_ITEMS.forEach((item) => {
      next[item.id] = nextVal;
    });
    setOpenMap(next);
  };

  return (
    <section
      id="architecture"
      className="py-20 lg:py-28 border-b border-white/[0.08] bg-[#14100D] scroll-mt-20"
    >
      <div className="max-w-[1060px] mx-auto px-6 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <div className="text-xs font-mono text-[#E5C6A0] tracking-wide mb-3">
              <RevealText text="How Ivrqelo Works" />
            </div>
            <SplitHeadline
              as="h2"
              text="Pipeline & Platform Architecture"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#FAF7F2] leading-[1.1] mb-3"
            />
            <p className="text-sm sm:text-base text-[#A89786] leading-relaxed">
              Expand each card below to inspect how live caption auto-cutoff, Resume JSON
              extraction, and prepared Q&amp;A matching work together.
            </p>
          </div>

          <button
            type="button"
            onClick={toggleAll}
            className="self-start md:self-auto px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#241C16] hover:bg-[#31261E] border border-white/[0.12] hover:border-[#C89F72]/50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {allExpanded ? "Collapse All" : "Expand All"}
          </button>
        </div>

        <div className="space-y-3.5">
          {ARCH_ITEMS.map((item) => {
            const isOpen = Boolean(openMap[item.id]);
            return (
              <div
                key={item.id}
                className={`rounded-2xl border transition-colors overflow-hidden ${
                  isOpen
                    ? "bg-[#201913] border-[#C89F72]/40 shadow-[0_20px_50px_-24px_rgba(140,94,60,0.35)]"
                    : "bg-[#1B1510] border-white/[0.08] hover:border-white/[0.18]"
                }`}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`arch-panel-${item.id}`}
                  onClick={() =>
                    setOpenMap((prev) => ({ ...prev, [item.id]: !isOpen }))
                  }
                  className="w-full text-left px-5 sm:px-6 py-5 flex items-center justify-between gap-4 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C89F72]"
                >
                  <div className="flex items-start gap-4 sm:gap-5 min-w-0">
                    <span className="font-mono text-sm font-semibold text-[#D6B892] tabular-nums pt-0.5 shrink-0">
                      {item.index}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-base sm:text-lg font-semibold text-[#FAF7F2] leading-snug">
                        {item.title}
                      </h3>
                      <p className="text-xs sm:text-sm text-[#A89786] mt-1">
                        {item.subtitle}
                      </p>
                    </div>
                  </div>

                  <span
                    aria-hidden="true"
                    className={`inline-flex items-center justify-center w-8 h-8 rounded-lg border border-white/[0.1] bg-white/[0.04] text-[#D5C6B5] shrink-0 transition-transform duration-200 ${
                      isOpen ? "rotate-180 text-[#FAF7F2] border-[#C89F72]/45" : ""
                    }`}
                  >
                    <ChevronDown className="w-4 h-4" />
                  </span>
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      id={`arch-panel-${item.id}`}
                      initial={prefersReduced ? false : { height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
                      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-5 sm:px-6 pb-6 pt-3 border-t border-white/[0.07] sm:pl-[3.85rem]">
                        <p className="text-sm text-[#D5C6B5] leading-relaxed">
                          {item.body}
                        </p>
                        <ArchitectureDiagram
                          type={item.diagramType}
                          resumesCount={resumesCount}
                          jobsCount={jobsCount}
                          preparedCount={preparedCount}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
