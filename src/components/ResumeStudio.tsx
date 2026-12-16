import React, { useMemo, useState } from "react";
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Download,
  Loader2,
  Pencil,
  Plus,
  SearchCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  createBlankResumeProfile,
  serializeResumeToText,
} from "../data/presets";
import {
  AtsMatchResult,
  JobTarget,
  ProjectDeepDive,
  ResumeProfile,
  ResumeTemplateId,
} from "../types";
import { apiUrl } from "../utils/apiClient";
import { parseUploadedResumeFile } from "../utils/resumeParser";
import {
  AiApproval,
  AiArtifact,
  AiDiff,
  AnimatedFileUpload,
  AnimatedList,
  AnimatedTags,
  ButtonCopy,
  ContentSkeleton,
  FileTree,
  FileTreeNode,
  LiquidMetal,
  NumberFlow,
  Phototab,
  RevealText,
  ScrollRevealParagraph,
  SharedAxisX,
  SpringScaleIn,
} from "./ui-kit";

interface ResumeStudioProps {
  resumes: ResumeProfile[];
  jobs: JobTarget[];
  activeResumeId: string;
  activeJobId: string;
  onSaveResumes: (resumes: ResumeProfile[]) => void;
  onSelectActiveResume: (id: string) => void;
  onImportParsedResume: (
    parsedResume: ResumeProfile,
    extractedProjects: ProjectDeepDive[]
  ) => void;
}

interface PendingAiEdit {
  type: "summary" | "bullet";
  title: string;
  before: string;
  after: string;
  expId?: string;
  bulletIdx?: number;
}

export const ResumeStudio: React.FC<ResumeStudioProps> = ({
  resumes,
  jobs,
  activeResumeId,
  activeJobId,
  onSaveResumes,
  onSelectActiveResume,
  onImportParsedResume,
}) => {
  const [mode, setMode] = useState<"gallery" | "editor">("gallery");
  const [subTab, setSubTab] = useState<"builder" | "ats">("builder");
  const [optimizingKey, setOptimizingKey] = useState<string | null>(null);
  const [pendingEdit, setPendingEdit] = useState<PendingAiEdit | null>(null);
  const [atsResult, setAtsResult] = useState<AtsMatchResult | null>(null);
  const [atsLoading, setAtsLoading] = useState(false);
  const [isParsingUpload, setIsParsingUpload] = useState(false);
  const [showJsonPanel, setShowJsonPanel] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [skillInput, setSkillInput] = useState("");

  const activeResume =
    resumes.find((r) => r.id === activeResumeId) || resumes[0];
  const activeJob = jobs.find((j) => j.id === activeJobId) || jobs[0];

  const resumeTreeNodes: FileTreeNode[] = useMemo(() => {
    if (!activeResume) return [];
    return [
      {
        name: "profile",
        children: [
          { name: "fullName", value: activeResume.fullName || "(empty)" },
          { name: "headline", value: activeResume.headline || "(empty)" },
          { name: "email", value: activeResume.email || "(empty)" },
          { name: "location", value: activeResume.location || "(empty)" },
        ],
      },
      {
        name: `experience (${activeResume.experience.length})`,
        children: activeResume.experience.map((e) => ({
          name: e.company || e.role || "Role",
          value: e.period,
        })),
      },
      {
        name: `skills (${activeResume.skills.length})`,
        children: activeResume.skills.slice(0, 12).map((s) => ({ name: s })),
      },
      {
        name: `education (${activeResume.education.length})`,
        children: activeResume.education.map((ed) => ({
          name: ed.school || "School",
          value: ed.degree,
        })),
      },
    ];
  }, [activeResume]);

  const updateActiveResume = (patch: Partial<ResumeProfile>) => {
    if (!activeResume) return;
    const formattedDate = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const updated = resumes.map((r) =>
      r.id === activeResume.id
        ? { ...r, ...patch, updatedAt: formattedDate }
        : r
    );
    onSaveResumes(updated);
  };

  const handleUploadFile = async (file: File) => {
    setIsParsingUpload(true);
    setErrorMsg(null);
    try {
      const { resume, projects } = await parseUploadedResumeFile(file);
      onImportParsedResume(resume, projects);
      setShowJsonPanel(true);
      setMode("editor");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Failed to extract resume JSON."
      );
    } finally {
      setIsParsingUpload(false);
    }
  };

  const createNewResume = () => {
    const newRes = createBlankResumeProfile();
    newRes.isDefault = resumes.length === 0;
    onSaveResumes([newRes, ...resumes]);
    onSelectActiveResume(newRes.id);
    setMode("editor");
  };

  const duplicateResume = (source: ResumeProfile) => {
    const formattedDate = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    const copy: ResumeProfile = {
      ...source,
      id: `res_${Date.now()}`,
      isDefault: false,
      title: `${source.title || "Resume"} (Copy)`,
      updatedAt: formattedDate,
    };
    onSaveResumes([copy, ...resumes]);
    onSelectActiveResume(copy.id);
  };

  const deleteResume = (id: string) => {
    const filtered = resumes.filter((r) => r.id !== id);
    onSaveResumes(filtered);
    if (activeResumeId === id) {
      onSelectActiveResume(filtered[0]?.id || "");
    }
    if (filtered.length === 0) {
      setMode("gallery");
    }
  };

  const setDefaultResume = (id: string) => {
    onSaveResumes(resumes.map((r) => ({ ...r, isDefault: r.id === id })));
    onSelectActiveResume(id);
  };

  const handleRewriteBullet = async (expId: string, bulletIdx: number) => {
    if (!activeResume) return;
    const exp = activeResume.experience.find((e) => e.id === expId);
    if (!exp) return;
    const bullet = exp.bullets[bulletIdx];
    const key = `${expId}_${bulletIdx}`;
    setOptimizingKey(key);
    setErrorMsg(null);
    try {
      const res = await fetch(apiUrl("/api/resume/optimize"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "rewrite_bullet",
          bullet,
          role: activeJob?.role || "",
          jobDescription: activeJob?.description || "",
        }),
      });
      const data = (await res.json()) as { rewritten?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to rewrite bullet.");
      if (data.rewritten) {
        setPendingEdit({
          type: "bullet",
          title: `Approve AI Rewrite for ${exp.role || "Experience"} Bullet`,
          before: bullet,
          after: data.rewritten,
          expId,
          bulletIdx,
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Optimization failed.");
    } finally {
      setOptimizingKey(null);
    }
  };

  const handleGenerateSummary = async () => {
    if (!activeResume) return;
    setOptimizingKey("summary");
    setErrorMsg(null);
    try {
      const res = await fetch(apiUrl("/api/resume/optimize"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "generate_summary",
          role: activeJob?.role || "",
          resumeText: serializeResumeToText(activeResume),
          jobDescription: activeJob?.description || "",
        }),
      });
      const data = (await res.json()) as { summary?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to generate summary.");
      if (data.summary) {
        setPendingEdit({
          type: "summary",
          title: "Approve AI Tailored Executive Summary",
          before: activeResume.summary,
          after: data.summary,
        });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Summary generation failed.");
    } finally {
      setOptimizingKey(null);
    }
  };

  const applyPendingEdit = () => {
    if (!pendingEdit || !activeResume) return;
    if (pendingEdit.type === "summary") {
      updateActiveResume({ summary: pendingEdit.after });
    } else if (
      pendingEdit.type === "bullet" &&
      pendingEdit.expId &&
      pendingEdit.bulletIdx !== undefined
    ) {
      const nextExps = activeResume.experience.map((e) => {
        if (e.id !== pendingEdit.expId) return e;
        const nextBullets = [...e.bullets];
        nextBullets[pendingEdit.bulletIdx!] = pendingEdit.after;
        return { ...e, bullets: nextBullets };
      });
      updateActiveResume({ experience: nextExps });
    }
    setPendingEdit(null);
  };

  const handleRunAtsMatch = async () => {
    if (!activeResume) return;
    if (!activeJob) {
      setErrorMsg("Add a Target Job Description first to run ATS keyword alignment.");
      return;
    }
    setAtsLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch(apiUrl("/api/resume/optimize"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "ats_match",
          resumeText: serializeResumeToText(activeResume),
          jobDescription: `${activeJob.role} at ${activeJob.company}\n${activeJob.description}`,
        }),
      });
      const data = (await res.json()) as AtsMatchResult & { error?: string };
      if (!res.ok) throw new Error(data.error || "ATS scan failed.");
      setAtsResult(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "ATS scan failed.");
    } finally {
      setAtsLoading(false);
    }
  };

  if (mode === "gallery" || !activeResume) {
    return (
      <div className="space-y-6 max-w-5xl">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#231B15] dark:text-[#FAF7F2]">
              <RevealText trigger="mount" text="Resume Builder" />
            </h2>
            <ScrollRevealParagraph
              trigger="mount"
              className="text-sm text-[#5C4D3F] dark:text-[#B8A796] mt-1"
              text="Extract PDF, Word (.docx), Excel (.xlsx/.csv), PowerPoint (.pptx), TXT, Markdown, JSON, or images into Resume JSON—then rewrite bullets, tailor executive summaries, and run ATS Keyword Matching."
            />
          </div>

          <button
            type="button"
            onClick={createNewResume}
            className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New resume</span>
          </button>
        </div>

        <AnimatedFileUpload
          isBusy={isParsingUpload}
          accept=".pdf,.docx,.xlsx,.xls,.csv,.pptx,.txt,.md,.json,.png,.jpg,.jpeg"
          label="Drop PDF, Word, Excel, Slides, TXT, Markdown, JSON, or Image Resume to Extract JSON"
          sublabel="Parsed automatically via Gemini and synced for Live Copilot Responder"
          onFileSelected={handleUploadFile}
        />

        <AnimatePresence>
          {isParsingUpload && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5"
            >
              <ContentSkeleton rows={4} />
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {errorMsg && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300"
            >
              {errorMsg}
            </motion.div>
          )}
        </AnimatePresence>

        {resumes.length === 0 ? (
          <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-10 text-center space-y-3">
            <h3 className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
              No resumes uploaded yet
            </h3>
            <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] max-w-md mx-auto leading-relaxed">
              Upload your file above to automatically extract structured JSON for Live Copilot, or click New resume to start from scratch.
            </p>
          </div>
        ) : (
          <AnimatedList className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {resumes.map((resItem) => {
              const isDefault = resItem.id === activeResumeId || resItem.isDefault;
              return (
                <div
                  key={resItem.id}
                  className={`bg-[#FAF7F2] dark:bg-[#1B1510] border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                    resItem.id === activeResumeId
                      ? "border-[#8C5E3C]"
                      : "border-[#DDD0BE] dark:border-[#3A2D22]"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-[#231B15] dark:text-[#FAF7F2]">
                          {resItem.title || resItem.fullName || "Untitled Resume"}
                        </h3>
                        <div className="text-xs text-[#7A6A5B] dark:text-[#A89786] mt-1 flex flex-wrap items-center gap-2">
                          {isDefault && (
                            <span className="font-semibold text-[#754D30] dark:text-[#E5C6A0]">
                              Default
                            </span>
                          )}
                          <span className="font-mono">{resItem.updatedAt}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[#5C4D3F] dark:text-[#D5C6B5]">
                            {resItem.template}
                          </span>
                        </div>
                      </div>

                      {resItem.id !== activeResumeId && (
                        <button
                          type="button"
                          onClick={() => setDefaultResume(resItem.id)}
                          className="text-xs font-semibold text-[#8C5E3C] dark:text-[#D6B892] hover:underline cursor-pointer"
                        >
                          Set Default
                        </button>
                      )}
                    </div>

                    {(resItem.headline || resItem.summary) && (
                      <p className="text-xs text-[#5C4D3F] dark:text-[#D5C6B5] mt-3 line-clamp-2 leading-relaxed">
                        {[resItem.headline, resItem.summary].filter(Boolean).join(" — ")}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 border-t border-[#E6DBCB] dark:border-[#2E241C] flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectActiveResume(resItem.id);
                          setMode("editor");
                        }}
                        className="text-[#8C5E3C] dark:text-[#D6B892] hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateResume(resItem)}
                        className="text-[#4C4034] dark:text-[#D5C6B5] hover:text-[#231B15] dark:hover:text-[#FAF7F2] inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>Duplicate</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteResume(resItem.id)}
                        className="text-red-600 dark:text-red-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onSelectActiveResume(resItem.id);
                        setShowJsonPanel(true);
                        setMode("editor");
                      }}
                      className="text-[#5C4D3F] dark:text-[#D5C6B5] hover:text-[#231B15] dark:hover:text-[#FAF7F2] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      <span>JSON</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </AnimatedList>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Studio Top Bar */}
      <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMode("gallery")}
            className="px-3 py-1.5 text-xs font-semibold text-[#4C4034] dark:text-[#EFE7DA] border border-[#DDD0BE] dark:border-[#3E3125] hover:bg-[#F2EAE0] dark:hover:bg-[#241C16] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Resumes</span>
          </button>

          <Phototab
            activeId={subTab}
            onChange={(id) => setSubTab(id as "builder" | "ats")}
            tabs={[
              { id: "builder", label: "ATS Resume Builder" },
              { id: "ats", label: "ATS Keyword Match" },
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowJsonPanel((p) => !p)}
            className="px-3 py-1.5 text-xs font-medium text-[#4C4034] dark:text-[#EFE7DA] border border-[#DDD0BE] dark:border-[#3E3125] rounded-lg hover:bg-[#F2EAE0] dark:hover:bg-[#241C16] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>{showJsonPanel ? "Hide JSON" : "Resume JSON"}</span>
          </button>

          {subTab === "builder" && (
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-1.5 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] rounded-lg hover:bg-[#754D30] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PDF</span>
            </button>
          )}
        </div>
      </div>

      <AnimatePresence>
        {showJsonPanel && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-4"
          >
            <div className="lg:col-span-4 min-w-0 bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-4">
              <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2] mb-2">
                Structured JSON Explorer
              </div>
              <FileTree nodes={resumeTreeNodes} />
            </div>
            <div className="lg:col-span-8 min-w-0">
              <AiArtifact
                title="Stored Resume JSON"
                subtitle="Live Responder Schema"
                actions={
                  <div className="flex items-center gap-2">
                    <ButtonCopy
                      value={JSON.stringify(activeResume, null, 2)}
                      label="Copy JSON"
                      className="border-[#4A3B2D] bg-[#261E17] text-[#EFE7DA] hover:bg-[#34281E]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const blob = new Blob([JSON.stringify(activeResume, null, 2)], {
                          type: "application/json",
                        });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `${(activeResume.fullName || "resume")
                          .toLowerCase()
                          .replace(/\s+/g, "_")}_resume.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="text-xs text-[#E5C6A0] hover:underline cursor-pointer"
                    >
                      Download .json
                    </button>
                  </div>
                }
              >
                <pre className="font-mono text-[11px] text-[#EFE7DA] leading-relaxed max-h-60 overflow-auto">
                  {JSON.stringify(activeResume, null, 2)}
                </pre>
              </AiArtifact>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {pendingEdit && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="space-y-3 bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#D4C0A6] dark:border-[#5C4938] rounded-xl p-5"
          >
            <AiApproval
              title={pendingEdit.title}
              onApprove={applyPendingEdit}
              onReject={() => setPendingEdit(null)}
            />
            <AiDiff before={pendingEdit.before} after={pendingEdit.after} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300"
          >
            {errorMsg}
          </motion.div>
        )}
      </AnimatePresence>

      <SharedAxisX stepKey={subTab} direction={subTab === "ats" ? 1 : -1}>
        {/* TAB 1: ATS RESUME BUILDER */}
        {subTab === "builder" ? (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-5 min-w-0 space-y-5">
              <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 space-y-4">
                <h3 className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                  Profile & Header
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1">
                      Resume Label
                    </label>
                    <input
                      type="text"
                      value={activeResume.title}
                      onChange={(e) =>
                        updateActiveResume({ title: e.target.value })
                      }
                      className="w-full px-3 py-1.5 text-sm bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1">
                      Full Name
                    </label>
                    <input
                      type="text"
                      value={activeResume.fullName}
                      onChange={(e) =>
                        updateActiveResume({ fullName: e.target.value })
                      }
                      className="w-full px-3 py-1.5 text-sm bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1">
                      Location
                    </label>
                    <input
                      type="text"
                      value={activeResume.location}
                      onChange={(e) =>
                        updateActiveResume({ location: e.target.value })
                      }
                      className="w-full px-3 py-1.5 text-sm bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1">
                      Headline
                    </label>
                    <input
                      type="text"
                      value={activeResume.headline}
                      onChange={(e) =>
                        updateActiveResume({ headline: e.target.value })
                      }
                      className="w-full px-3 py-1.5 text-sm bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1">
                      Email
                    </label>
                    <input
                      type="email"
                      value={activeResume.email}
                      onChange={(e) =>
                        updateActiveResume({ email: e.target.value })
                      }
                      className="w-full px-3 py-1.5 text-sm bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1">
                      Phone
                    </label>
                    <input
                      type="text"
                      value={activeResume.phone}
                      onChange={(e) =>
                        updateActiveResume({ phone: e.target.value })
                      }
                      className="w-full px-3 py-1.5 text-sm bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1">
                      LinkedIn
                    </label>
                    <input
                      type="text"
                      value={activeResume.linkedin || ""}
                      onChange={(e) =>
                        updateActiveResume({ linkedin: e.target.value })
                      }
                      placeholder="linkedin.com/in/yourhandle"
                      className="w-full px-3 py-1.5 text-sm bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796] mb-1">
                      Website / GitHub
                    </label>
                    <input
                      type="text"
                      value={activeResume.website || ""}
                      onChange={(e) =>
                        updateActiveResume({ website: e.target.value })
                      }
                      placeholder="https://portfolio.dev"
                      className="w-full px-3 py-1.5 text-sm bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-medium text-[#5C4D3F] dark:text-[#B8A796]">
                      Executive Summary
                    </label>
                    <button
                      type="button"
                      disabled={optimizingKey === "summary"}
                      onClick={handleGenerateSummary}
                      className="text-xs font-semibold text-[#8C5E3C] dark:text-[#E5C6A0] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      {optimizingKey === "summary" ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Sparkles className="w-3 h-3" />
                      )}
                      <span>AI Tailor Summary</span>
                    </button>
                  </div>
                  <textarea
                    rows={3}
                    value={activeResume.summary}
                    onChange={(e) =>
                      updateActiveResume({ summary: e.target.value })
                    }
                    className="w-full p-2.5 text-xs leading-relaxed bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg"
                  />
                </div>
              </div>

              <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                    Work Experience
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveResume({
                        experience: [
                          ...activeResume.experience,
                          {
                            id: `exp_${Date.now()}`,
                            company: "",
                            role: "",
                            location: "",
                            period: "",
                            bullets: [""],
                          },
                        ],
                      })
                    }
                    className="text-xs font-semibold text-[#8C5E3C] dark:text-[#D6B892] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add Role
                  </button>
                </div>

                <div className="space-y-4 divide-y divide-[#DDD0BE] dark:divide-[#2E241C]">
                  {activeResume.experience.map((exp, expIndex) => (
                    <div
                      key={exp.id}
                      className={expIndex > 0 ? "pt-4 space-y-2.5" : "space-y-2.5"}
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={exp.role}
                          onChange={(e) => {
                            const next = activeResume.experience.map((item) =>
                              item.id === exp.id
                                ? { ...item, role: e.target.value }
                                : item
                            );
                            updateActiveResume({ experience: next });
                          }}
                          placeholder="Role"
                          className="px-2.5 py-1.5 text-xs font-semibold bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-md"
                        />
                        <input
                          type="text"
                          value={exp.company}
                          onChange={(e) => {
                            const next = activeResume.experience.map((item) =>
                              item.id === exp.id
                                ? { ...item, company: e.target.value }
                                : item
                            );
                            updateActiveResume({ experience: next });
                          }}
                          placeholder="Company"
                          className="px-2.5 py-1.5 text-xs bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-md"
                        />
                        <input
                          type="text"
                          value={exp.period}
                          onChange={(e) => {
                            const next = activeResume.experience.map((item) =>
                              item.id === exp.id
                                ? { ...item, period: e.target.value }
                                : item
                            );
                            updateActiveResume({ experience: next });
                          }}
                          placeholder="Period"
                          className="px-2.5 py-1.5 text-xs bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-md"
                        />
                        <input
                          type="text"
                          value={exp.location}
                          onChange={(e) => {
                            const next = activeResume.experience.map((item) =>
                              item.id === exp.id
                                ? { ...item, location: e.target.value }
                                : item
                            );
                            updateActiveResume({ experience: next });
                          }}
                          placeholder="Location"
                          className="px-2.5 py-1.5 text-xs bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-md"
                        />
                      </div>

                      <div className="space-y-2">
                        {exp.bullets.map((bullet, bIdx) => {
                          const key = `${exp.id}_${bIdx}`;
                          return (
                            <div key={bIdx} className="space-y-1">
                              <textarea
                                rows={2}
                                value={bullet}
                                onChange={(e) => {
                                  const next = activeResume.experience.map(
                                    (item) => {
                                      if (item.id !== exp.id) return item;
                                      const b = [...item.bullets];
                                      b[bIdx] = e.target.value;
                                      return { ...item, bullets: b };
                                    }
                                  );
                                  updateActiveResume({ experience: next });
                                }}
                                className="w-full p-2 text-xs bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-md"
                              />
                              <div className="flex items-center justify-between">
                                <button
                                  type="button"
                                  disabled={optimizingKey === key}
                                  onClick={() => handleRewriteBullet(exp.id, bIdx)}
                                  className="text-[11px] font-semibold text-[#8C5E3C] dark:text-[#E5C6A0] hover:underline inline-flex items-center gap-1 cursor-pointer"
                                >
                                  {optimizingKey === key ? (
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                  ) : (
                                    <Sparkles className="w-3 h-3" />
                                  )}
                                  <span>AI Enhance Bullet</span>
                                </button>
                                {exp.bullets.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = activeResume.experience.map(
                                        (item) =>
                                          item.id === exp.id
                                            ? {
                                                ...item,
                                                bullets: item.bullets.filter(
                                                  (_, i) => i !== bIdx
                                                ),
                                              }
                                            : item
                                      );
                                      updateActiveResume({ experience: next });
                                    }}
                                    className="text-[11px] text-[#8A7968] hover:text-red-600 cursor-pointer"
                                  >
                                    Remove
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                        <button
                          type="button"
                          onClick={() => {
                            const next = activeResume.experience.map((item) =>
                              item.id === exp.id
                                ? {
                                    ...item,
                                    bullets: [...item.bullets, ""],
                                  }
                                : item
                            );
                            updateActiveResume({ experience: next });
                          }}
                          className="text-xs font-medium text-[#5C4D3F] dark:text-[#A89786] hover:text-[#231B15] dark:hover:text-[#FAF7F2] cursor-pointer"
                        >
                          + Add Bullet
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
                  Skills (Click to remove)
                </h3>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={skillInput}
                    onChange={(e) => setSkillInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && skillInput.trim()) {
                        e.preventDefault();
                        updateActiveResume({
                          skills: [...activeResume.skills, skillInput.trim()],
                        });
                        setSkillInput("");
                      }
                    }}
                    placeholder="Add skill and press Enter"
                    className="flex-1 min-w-0 px-3 py-1.5 text-xs bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!skillInput.trim()) return;
                      updateActiveResume({
                        skills: [...activeResume.skills, skillInput.trim()],
                      });
                      setSkillInput("");
                    }}
                    className="px-3 py-1.5 text-xs font-semibold bg-[#2C221B] dark:bg-[#8C5E3C] text-[#FAF7F2] rounded-lg cursor-pointer"
                  >
                    Add
                  </button>
                </div>
                <AnimatedTags
                  tags={activeResume.skills}
                  onSelect={(tag) =>
                    updateActiveResume({
                      skills: activeResume.skills.filter((s) => s !== tag),
                    })
                  }
                />
              </div>
            </div>

            {/* Right: Live Print Sheet inside LiquidMetal frame */}
            <div className="xl:col-span-7 min-w-0 space-y-4">
              <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFE7DA] dark:bg-[#241C16] rounded-lg max-w-full">
                  {(
                    [
                      { id: "onyx", label: "Onyx" },
                      { id: "executive", label: "Executive" },
                      { id: "classic", label: "ATS Classic" },
                      { id: "engineering", label: "Engineering" },
                    ] as Array<{ id: ResumeTemplateId; label: string }>
                  ).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => updateActiveResume({ template: tpl.id })}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        activeResume.template === tpl.id
                          ? "bg-[#FAF7F2] dark:bg-[#3A2D22] text-[#231B15] dark:text-[#FAF7F2] shadow-sm"
                          : "text-[#5C4D3F] dark:text-[#A89786] hover:text-[#231B15]"
                      }`}
                    >
                      {tpl.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1 p-1 bg-[#EFE7DA] dark:bg-[#241C16] rounded-lg">
                  {(["letter", "a4"] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => updateActiveResume({ paperSize: sz })}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md uppercase cursor-pointer ${
                        activeResume.paperSize === sz
                          ? "bg-[#FAF7F2] dark:bg-[#3A2D22] text-[#231B15] dark:text-[#FAF7F2] shadow-sm"
                          : "text-[#5C4D3F] dark:text-[#A89786] hover:text-[#231B15]"
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <LiquidMetal
                className={
                  activeResume.paperSize === "a4"
                    ? "max-w-[794px] mx-auto"
                    : "max-w-[816px] mx-auto"
                }
              >
                <div
                  id="resume-print-sheet"
                  className="bg-white rounded-[11px] p-5 sm:p-8 lg:p-10 text-[#231B15] break-words"
                >
                  <div
                    className={`pb-4 mb-5 ${
                      activeResume.template === "classic"
                        ? "text-center border-b-2 border-[#231B15]"
                        : activeResume.template === "onyx"
                        ? "border-b-2 border-[#18120E]"
                        : activeResume.template === "engineering"
                        ? "border-b border-[#D4C3AD] flex flex-col sm:flex-row sm:items-end justify-between gap-2"
                        : "border-b border-[#E6DBCB]"
                    }`}
                  >
                    <div>
                      <h1 className="text-2xl font-bold tracking-tight text-[#231B15]">
                        {activeResume.fullName}
                      </h1>
                      <div
                        className={`text-sm font-medium mt-0.5 ${
                          activeResume.template === "onyx"
                            ? "text-[#4C4034]"
                            : "text-[#754D30]"
                        }`}
                      >
                        {activeResume.headline}
                      </div>
                    </div>
                    <div className="text-xs text-[#5C4D3F] mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span>{activeResume.location}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeResume.email}</span>
                      <span aria-hidden="true">·</span>
                      <span>{activeResume.phone}</span>
                      {activeResume.linkedin && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{activeResume.linkedin}</span>
                        </>
                      )}
                    </div>
                  </div>

                  {activeResume.summary && (
                    <div className="mb-5">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-[#7A6A5B] mb-1.5">
                        Summary
                      </h2>
                      <p className="text-xs leading-relaxed text-[#2E241C]">
                        {activeResume.summary}
                      </p>
                    </div>
                  )}

                  <div className="mb-5">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[#7A6A5B] mb-3">
                      Experience
                    </h2>
                    <div className="space-y-4">
                      {activeResume.experience.map((exp) => (
                        <div key={exp.id}>
                          <div className="flex flex-wrap items-baseline justify-between gap-2 sm:gap-4">
                            <div>
                              <span className="text-sm font-bold text-[#231B15]">
                                {exp.role}
                              </span>
                              <span className="text-xs text-[#5C4D3F]">
                                {" "}
                                · {exp.company}, {exp.location}
                              </span>
                            </div>
                            <span className="text-xs font-mono text-[#7A6A5B] tabular-nums shrink-0">
                              {exp.period}
                            </span>
                          </div>
                          <ul className="mt-1.5 space-y-1 list-disc pl-4 text-xs text-[#2E241C] leading-relaxed">
                            {exp.bullets.map((b, i) => (
                              <li key={i}>{b}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="mb-5">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[#7A6A5B] mb-1.5">
                      Core Skills
                    </h2>
                    <p className="text-xs text-[#2E241C] leading-relaxed">
                      {activeResume.skills.join(" · ")}
                    </p>
                  </div>

                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-[#7A6A5B] mb-2">
                      Education
                    </h2>
                    <div className="space-y-1.5">
                      {activeResume.education.map((ed) => (
                        <div
                          key={ed.id}
                          className="flex flex-wrap items-baseline justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-[#231B15]">
                              {ed.school}
                            </span>
                            <span className="text-[#5C4D3F]"> — {ed.degree}</span>
                          </div>
                          <span className="font-mono text-[#7A6A5B] tabular-nums">
                            {ed.period}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </LiquidMetal>
            </div>
          </div>
        ) : (
          /* TAB 2: ATS KEYWORD MATCH */
          <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-[#DDD0BE] dark:border-[#3A2D22]">
              <div>
                <h3 className="text-base font-bold text-[#231B15] dark:text-[#FAF7F2]">
                  ATS Keyword & Role Alignment Scanner
                </h3>
                <p className="text-xs text-[#5C4D3F] dark:text-[#B8A796] mt-1">
                  Comparing <strong>{activeResume.title || "Resume"}</strong> against{" "}
                  <strong>
                    {activeJob
                      ? `${activeJob.role} at ${activeJob.company}`
                      : "no target job selected (add one in Job Descriptions)"}
                  </strong>
                  .
                </p>
              </div>
              <button
                type="button"
                disabled={atsLoading}
                onClick={handleRunAtsMatch}
                className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] rounded-lg hover:bg-[#754D30] inline-flex items-center gap-2 cursor-pointer"
              >
                {atsLoading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <SearchCheck className="w-3.5 h-3.5" />
                )}
                <span>{atsLoading ? "Scanning..." : "Run ATS Match Scan"}</span>
              </button>
            </div>

            {atsLoading ? (
              <div className="py-6">
                <ContentSkeleton rows={5} />
              </div>
            ) : !atsResult ? (
              <div className="py-10 text-center text-xs text-[#7A6A5B] dark:text-[#A89786]">
                Click <strong>Run ATS Match Scan</strong> to score keyword overlap
                and surface missing skills before submitting your application.
              </div>
            ) : (
              <SpringScaleIn trigger="mount" className="w-full">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-3 p-5 rounded-xl bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-center">
                    <div className="text-xs font-medium text-[#7A6A5B] dark:text-[#A89786] mb-1">
                      ATS Alignment Score
                    </div>
                    <div className="text-4xl font-bold text-[#231B15] dark:text-[#FAF7F2] tabular-nums">
                      <NumberFlow value={atsResult.matchScore} suffix="%" />
                    </div>
                  </div>
                  <div className="lg:col-span-9 space-y-4">
                    <div>
                      <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 mb-2">
                        Matched Keywords ({atsResult.matchedKeywords.length})
                      </div>
                      <p className="text-xs text-[#4C4034] dark:text-[#D5C6B5] leading-relaxed">
                        {atsResult.matchedKeywords.join(" · ") || "None detected"}
                      </p>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-amber-700 dark:text-amber-400 mb-2">
                        Missing / Under-Emphasized Keywords (
                        {atsResult.missingKeywords.length})
                      </div>
                      <p className="text-xs text-[#4C4034] dark:text-[#D5C6B5] leading-relaxed">
                        {atsResult.missingKeywords.join(" · ") || "Strong coverage"}
                      </p>
                    </div>
                    <div>
                      <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2] mb-2">
                        Concrete Fixes
                      </div>
                      <ul className="space-y-1.5 text-xs text-[#4C4034] dark:text-[#D5C6B5]">
                        {atsResult.recommendations.map((rec, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <Check className="w-3.5 h-3.5 text-[#8C5E3C] dark:text-[#E5C6A0] mt-0.5 shrink-0" />
                            <span>{rec}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              </SpringScaleIn>
            )}
          </div>
        )}
      </SharedAxisX>
    </div>
  );
};
