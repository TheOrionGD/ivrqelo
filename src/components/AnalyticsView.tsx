import React, { useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ListChecks,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { motion } from "motion/react";
import { SessionScorecard } from "../types";
import { AccordionCard } from "./MotionPrimitives";
import {
  DigitRoll,
  DitherChart,
  FolderReveal,
  GlowHoverCards,
  NumberFlow,
  Phototab,
  RevealText,
  ScrollRevealParagraph,
  StageTransition,
  TransitionVariantName,
} from "./ui-kit";

interface AnalyticsViewProps {
  scorecards: SessionScorecard[];
  selectedId: string | null;
  onSelectScorecard: (id: string | null) => void;
  onDeleteScorecard: (id: string) => void;
  onAskCoach?: (prompt: string) => void;
  transitionVariant?: TransitionVariantName;
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({
  scorecards,
  selectedId,
  onSelectScorecard,
  onDeleteScorecard,
  onAskCoach,
  transitionVariant = "aperture-blur",
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [modeFilter, setModeFilter] = useState<"all" | "live" | "mock">("all");
  const detailRef = useRef<HTMLDivElement | null>(null);

  const filtered = scorecards.filter((sc) => {
    const matchesMode = modeFilter === "all" || sc.mode === modeFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      !q ||
      (sc.title || "").toLowerCase().includes(q) ||
      sc.role.toLowerCase().includes(q) ||
      sc.company.toLowerCase().includes(q) ||
      sc.summary.toLowerCase().includes(q);
    return matchesMode && matchesSearch;
  });

  const activeScorecard =
    scorecards.find((s) => s.id === selectedId) || filtered[0] || null;

  const avgScore =
    scorecards.length > 0
      ? Math.round(
          scorecards.reduce((sum, s) => sum + s.overallScore, 0) /
            scorecards.length
        )
      : 0;

  const totalMinutes = scorecards.reduce((sum, s) => sum + s.durationMinutes, 0);
  const topScore =
    scorecards.length > 0
      ? Math.max(...scorecards.map((s) => s.overallScore))
      : 0;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#231B15] dark:text-[#FAF7F2]">
          <RevealText trigger="mount" text="Interview Records & Scorecards" />
        </h2>
        <ScrollRevealParagraph
          trigger="mount"
          className="text-sm text-[#5C4D3F] dark:text-[#B8A796] mt-1"
          text="Inspect AI-scored Live Copilot and Mock Interview sessions, 4-dimension hiring rubric metrics, transcripts, and launch targeted Gemini Coach drills."
        />
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <GlowHoverCards className="bg-[#FAF7F2] dark:bg-[#1B1510] p-4">
          <div className="text-xs font-medium text-[#7A6A5B] dark:text-[#A89786] mb-1">
            Interview Records
          </div>
          <div className="text-2xl font-bold text-[#231B15] dark:text-[#FAF7F2] tabular-nums">
            <DigitRoll value={scorecards.length} />
          </div>
        </GlowHoverCards>
        <GlowHoverCards className="bg-[#FAF7F2] dark:bg-[#1B1510] p-4">
          <div className="text-xs font-medium text-[#7A6A5B] dark:text-[#A89786] mb-1">
            Average Overall Score
          </div>
          <div className="text-2xl font-bold text-[#231B15] dark:text-[#FAF7F2] tabular-nums">
            <NumberFlow value={avgScore} suffix="/100" />
          </div>
        </GlowHoverCards>
        <GlowHoverCards className="bg-[#FAF7F2] dark:bg-[#1B1510] p-4">
          <div className="text-xs font-medium text-[#7A6A5B] dark:text-[#A89786] mb-1">
            Peak Performance
          </div>
          <div className="text-2xl font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
            <NumberFlow value={topScore} suffix="/100" />
          </div>
        </GlowHoverCards>
        <GlowHoverCards className="bg-[#FAF7F2] dark:bg-[#1B1510] p-4">
          <div className="text-xs font-medium text-[#7A6A5B] dark:text-[#A89786] mb-1">
            Total Interview Time
          </div>
          <div className="text-2xl font-bold text-[#231B15] dark:text-[#FAF7F2] tabular-nums">
            <NumberFlow value={totalMinutes} suffix=" min" />
          </div>
        </GlowHoverCards>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="relative flex-1 w-full sm:w-auto min-w-0 sm:min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-[#8A7968] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter records by title, company, or role..."
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
          />
        </div>

        <Phototab
          activeId={modeFilter}
          onChange={(id) => setModeFilter(id as "all" | "live" | "mock")}
          tabs={[
            { id: "all", label: "All Records" },
            { id: "live", label: "Live interview" },
            { id: "mock", label: "Mock interview" },
          ]}
        />
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-12 text-center">
          <h3 className="text-sm font-semibold text-[#231B15] dark:text-[#FAF7F2] mb-1">
            No matching interview records found
          </h3>
          <p className="text-xs text-[#7A6A5B] dark:text-[#A89786]">
            Complete a Live Copilot or Mock Interview session to record a scorecard
            and full transcript.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Exact Ivrqelo Interview Records Table: Title | Type | Company | Role | Duration | Credits | Date */}
          <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DDD0BE] dark:border-[#3A2D22] bg-[#F2EAE0] dark:bg-[#241C16] text-xs font-semibold text-[#4C4034] dark:text-[#D5C6B5]">
                    <th className="py-3 px-4">Title</th>
                    <th className="py-3 px-3">Type</th>
                    <th className="py-3 px-3">Company</th>
                    <th className="py-3 px-3">Role</th>
                    <th className="py-3 px-3">Duration</th>
                    <th className="py-3 px-3">Credits</th>
                    <th className="py-3 px-3">Date</th>
                    <th className="py-3 px-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6DBCB] dark:divide-[#2E241C] text-xs">
                  {filtered.map((sc, rowIdx) => {
                    const isSelected = activeScorecard?.id === sc.id;
                    const displayTitle =
                      sc.title || `Interview - ${sc.company} (${sc.role})`;
                    const displayType =
                      sc.mode === "live" ? "Live interview" : "Mock interview";
                    const displayDuration =
                      sc.durationLabel || `${sc.durationMinutes}m 00s`;

                    return (
                      <motion.tr
                        key={sc.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.22, delay: Math.min(rowIdx * 0.03, 0.2) }}
                        onClick={() => {
                          onSelectScorecard(sc.id);
                          requestAnimationFrame(() =>
                            detailRef.current?.scrollIntoView({
                              behavior: "smooth",
                              block: "nearest",
                            })
                          );
                        }}
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? "bg-[#EFE3D2]/85 dark:bg-[#32261C]"
                            : "hover:bg-[#F2EAE0]/70 dark:hover:bg-[#241C16]"
                        }`}
                      >
                        <td className="py-3 px-4 font-semibold text-[#231B15] dark:text-[#FAF7F2]">
                          {displayTitle}
                        </td>
                        <td className="py-3 px-3 text-[#5C4D3F] dark:text-[#D5C6B5] whitespace-nowrap">
                          {displayType}
                        </td>
                        <td className="py-3 px-3 text-[#4C4034] dark:text-[#EFE7DA] font-medium">
                          {sc.company}
                        </td>
                        <td className="py-3 px-3 text-[#4C4034] dark:text-[#EFE7DA]">
                          {sc.role}
                        </td>
                        <td className="py-3 px-3 font-mono text-[#5C4D3F] dark:text-[#D5C6B5] tabular-nums whitespace-nowrap">
                          {displayDuration}
                        </td>
                        <td className="py-3 px-3 font-mono text-emerald-700 dark:text-emerald-400 tabular-nums whitespace-nowrap">
                          {sc.creditsUsed === undefined || sc.creditsUsed === 0
                            ? "0 (Free)"
                            : sc.creditsUsed}
                        </td>
                        <td className="py-3 px-3 font-mono text-[#7A6A5B] dark:text-[#A89786] tabular-nums whitespace-nowrap">
                          {sc.date}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onDeleteScorecard(sc.id);
                            }}
                            title="Delete record"
                            className="p-1 text-[#8A7968] hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Detailed Scorecard Breakdown wrapped in StageTransition */}
          {activeScorecard && (
            <StageTransition
              transitionKey={activeScorecard.id}
              variant={transitionVariant}
            >
              <div
                ref={detailRef}
                className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-6 space-y-6 scroll-mt-20"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#DDD0BE] dark:border-[#3A2D22]">
                  <div>
                    <div className="text-xs text-[#7A6A5B] dark:text-[#A89786] mb-1 flex items-center gap-2">
                      <span>
                        {activeScorecard.mode === "live"
                          ? "Live interview"
                          : "Mock interview"}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {activeScorecard.date}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {activeScorecard.durationLabel ||
                          `${activeScorecard.durationMinutes} min`}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-[#231B15] dark:text-[#FAF7F2]">
                      {activeScorecard.title ||
                        `Interview - ${activeScorecard.company} (${activeScorecard.role})`}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    {onAskCoach && (
                      <button
                        type="button"
                        onClick={() =>
                          onAskCoach(
                            `Review my scorecard "${
                              activeScorecard.title || `${activeScorecard.role} at ${activeScorecard.company}`
                            }" (${activeScorecard.overallScore}/100) and help me turn these gaps into concrete STAR improvements: ${
                              activeScorecard.gaps.slice(0, 3).join("; ") || activeScorecard.summary
                            }`
                          )
                        }
                        className="px-3.5 py-2 text-xs font-semibold text-[#754D30] dark:text-[#E5C6A0] bg-[#EFE3D2] dark:bg-[#362A1F] hover:bg-[#E5D4BD] dark:hover:bg-[#463628] border border-[#D4C0A6] dark:border-[#5C4938] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Coach Me on Gaps</span>
                      </button>
                    )}
                    <div className="text-right">
                      <div className="text-xs text-[#7A6A5B] dark:text-[#A89786]">
                        Overall Score
                      </div>
                      <div className="text-3xl font-bold text-[#8C5E3C] dark:text-[#E5C6A0] tabular-nums">
                        <NumberFlow value={activeScorecard.overallScore} />
                        <span className="text-sm font-normal text-[#8A7968]">
                          /100
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* DitherChart visualizing actual rubric metrics */}
                <DitherChart
                  title="Session Performance Rubric"
                  data={[
                    { label: "Clarity", value: activeScorecard.clarityScore },
                    {
                      label: "Technical Depth",
                      value: activeScorecard.technicalScore,
                    },
                    { label: "STAR Structure", value: activeScorecard.starScore },
                    {
                      label: "Role Alignment",
                      value: activeScorecard.alignmentScore,
                    },
                    { label: "Overall Score", value: activeScorecard.overallScore },
                  ]}
                />

                <ScrollRevealParagraph
                  trigger="mount"
                  className="text-sm text-[#4C4034] dark:text-[#D5C6B5] leading-relaxed"
                  text={activeScorecard.summary}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2">
                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>What Landed Well</span>
                    </div>
                    <ul className="space-y-2 text-xs text-[#4C4034] dark:text-[#D5C6B5] leading-relaxed">
                      {activeScorecard.strengths.map((s, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 w-1 h-1 rounded-full bg-emerald-600 shrink-0"
                          />
                          <span>{s}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-400">
                      <AlertCircle className="w-4 h-4" />
                      <span>Gaps to Close</span>
                    </div>
                    <ul className="space-y-2 text-xs text-[#4C4034] dark:text-[#D5C6B5] leading-relaxed">
                      {activeScorecard.gaps.map((g, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-1.5 w-1 h-1 rounded-full bg-amber-600 shrink-0"
                          />
                          <span>{g}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  {activeScorecard.actionPlan.length > 0 && (
                    <AccordionCard
                      icon={<ListChecks className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />}
                      title={`Next Practice Steps (${activeScorecard.actionPlan.length})`}
                      defaultOpen
                    >
                      <ul className="space-y-1.5 text-xs text-[#4C4034] dark:text-[#D5C6B5]">
                        {activeScorecard.actionPlan.map((step, i) => (
                          <li key={i}>
                            {i + 1}. {step}
                          </li>
                        ))}
                      </ul>
                    </AccordionCard>
                  )}

                  <FolderReveal
                    title={`Session Transcript (${activeScorecard.transcript.length} turns)`}
                    subtitle="Expand to inspect full question & response log"
                  >
                    <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
                      {activeScorecard.transcript.map((item, i) => (
                        <div key={i} className="text-xs leading-relaxed">
                          <span className="font-semibold text-[#231B15] dark:text-[#FAF7F2]">
                            {item.speaker}:{" "}
                          </span>
                          <span className="text-[#4C4034] dark:text-[#D5C6B5]">
                            {item.text}
                          </span>
                        </div>
                      ))}
                    </div>
                  </FolderReveal>
                </div>
              </div>
            </StageTransition>
          )}
        </div>
      )}
    </div>
  );
};
