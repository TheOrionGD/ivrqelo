import React, { useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  FolderGit2,
  Globe,
  Loader2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  InterviewPrepContext,
  JobTarget,
  ProjectDeepDive,
} from "../types";
import { apiUrl } from "../utils/apiClient";
import { blobToBase64 } from "../utils/audio";
import { AccordionCard } from "./MotionPrimitives";
import {
  AiReasoning,
  AiSources,
  AiToolCall,
  AnimatedFileUpload,
  AnimatedList,
  AnimatedTags,
  DurationPicker,
  FaviconSearch,
  JobListingComponent,
  MotionLoader,
  PinnedList,
  RevealText,
} from "./ui-kit";

interface JobDescriptionsViewProps {
  jobs: JobTarget[];
  activeJobId: string;
  prep: InterviewPrepContext;
  onSaveJobs: (next: JobTarget[]) => void;
  onSelectActiveJob: (id: string) => void;
  onChangePrep: (next: InterviewPrepContext) => void;
  onLaunchCopilot: () => void;
  onNavigatePrepared?: () => void;
}

export const JobDescriptionsView: React.FC<JobDescriptionsViewProps> = ({
  jobs,
  activeJobId,
  prep,
  onSaveJobs,
  onSelectActiveJob,
  onChangePrep,
  onLaunchCopilot,
  onNavigatePrepared,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [roleTitle, setRoleTitle] = useState("");
  const [company, setCompany] = useState("");
  const [companyUrl, setCompanyUrl] = useState("");
  const [description, setDescription] = useState("");
  const [isResearching, setIsResearching] = useState(false);
  const [pinnedIds, setPinnedIds] = useState<Record<string, boolean>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const resetForm = () => {
    setEditingId(null);
    setRoleTitle("");
    setCompany("");
    setCompanyUrl("");
    setDescription("");
  };

  const handleSaveJob = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleTitle.trim() || !description.trim()) {
      setErrorMsg("Job Title and Description are required.");
      return;
    }
    setErrorMsg(null);
    const formattedDate = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    if (editingId) {
      const updated = jobs.map((j) =>
        j.id === editingId
          ? {
              ...j,
              role: roleTitle.trim(),
              company: company.trim() || "Target Company",
              companyUrl: companyUrl.trim(),
              description: description.trim(),
              updatedAt: formattedDate,
            }
          : j
      );
      onSaveJobs(updated);
      if (editingId === activeJobId) {
        onChangePrep({
          ...prep,
          roleTitle: roleTitle.trim(),
          companyName: company.trim() || "Target Company",
          companyUrl: companyUrl.trim(),
          jobDescription: description.trim(),
        });
      }
      resetForm();
      return;
    }

    const newJob: JobTarget = {
      id: `job_${Date.now()}`,
      role: roleTitle.trim(),
      company: company.trim() || "Target Company",
      companyUrl: companyUrl.trim(),
      description: description.trim(),
      isDefault: jobs.length === 0,
      updatedAt: formattedDate,
    };
    onSaveJobs([newJob, ...jobs]);
    onSelectActiveJob(newJob.id);
    resetForm();
  };

  const startEdit = (job: JobTarget) => {
    setEditingId(job.id);
    setRoleTitle(job.role);
    setCompany(job.company);
    setCompanyUrl(job.companyUrl || "");
    setDescription(job.description);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const setDefaultJob = (id: string) => {
    onSaveJobs(jobs.map((j) => ({ ...j, isDefault: j.id === id })));
    onSelectActiveJob(id);
  };

  const deleteJob = (id: string) => {
    const filtered = jobs.filter((j) => j.id !== id);
    onSaveJobs(filtered);
    if (activeJobId === id) {
      if (filtered[0]) {
        onSelectActiveJob(filtered[0].id);
      } else {
        onSelectActiveJob("");
        onChangePrep({
          ...prep,
          companyName: "",
          companyUrl: "",
          companySummary: "",
          roleTitle: "",
          jobDescription: "",
          researchSources: [],
        });
      }
    }
    if (editingId === id) {
      resetForm();
    }
  };

  const handleResearchCompany = async () => {
    const targetCompany = company.trim() || prep.companyName;
    if (!targetCompany) {
      setErrorMsg("Enter a company name before running web research.");
      return;
    }
    setIsResearching(true);
    setErrorMsg(null);
    try {
      const res = await fetch(apiUrl("/api/prep/research"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: targetCompany,
          companyUrl: companyUrl.trim() || prep.companyUrl,
          roleTitle: roleTitle.trim() || prep.roleTitle,
        }),
      });
      const data = (await res.json()) as {
        companySummary?: string;
        sources?: Array<{ title: string; uri: string }>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Company research failed.");
      onChangePrep({
        ...prep,
        companyName: targetCompany,
        companySummary: data.companySummary || prep.companySummary,
        researchSources: data.sources || [],
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Research error.");
    } finally {
      setIsResearching(false);
    }
  };

  const [isParsingJdFile, setIsParsingJdFile] = useState(false);

  const handleJdFileSelected = async (file: File) => {
    const lower = file.name.toLowerCase();
    if (lower.endsWith(".txt") || lower.endsWith(".md")) {
      setDescription(await file.text());
      return;
    }
    setIsParsingJdFile(true);
    setErrorMsg(null);
    try {
      const fileBase64 = await blobToBase64(file);
      const res = await fetch(apiUrl("/api/docs/analyze"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          fileBase64,
          targetRole: roleTitle.trim() || prep.roleTitle || undefined,
        }),
      });
      const data = (await res.json()) as {
        extractedText?: string;
        summary?: string;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Failed to read file.");
      setDescription(data.extractedText || data.summary || "");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not extract job description."
      );
    } finally {
      setIsParsingJdFile(false);
    }
  };

  const updateProject = (id: string, patch: Partial<ProjectDeepDive>) => {
    onChangePrep({
      ...prep,
      projects: prep.projects.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      <AnimatePresence>
        {errorMsg && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="p-3.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs font-medium text-red-700 dark:text-red-300 flex items-center justify-between gap-4"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="underline cursor-pointer"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Add Job Description Form */}
        <form
          onSubmit={handleSaveJob}
          className="lg:col-span-6 min-w-0 bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E6DBCB] dark:border-[#2E241C]">
            <h2 className="text-base font-bold text-[#231B15] dark:text-[#FAF7F2]">
              <RevealText
                trigger="mount"
                text={editingId ? "Edit Job Description" : "Add Job Description"}
              />
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-medium text-[#7A6A5B] hover:text-[#231B15] dark:text-[#A89786] dark:hover:text-[#FAF7F2] cursor-pointer"
              >
                Cancel edit
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4C4034] dark:text-[#D5C6B5] mb-1.5">
              Job Title *
            </label>
            <input
              type="text"
              required
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              placeholder="Target role title"
              className="w-full px-3 py-2 text-sm bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#4C4034] dark:text-[#D5C6B5] mb-1.5">
                Company
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company name"
                className="w-full px-3 py-2 text-sm bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4C4034] dark:text-[#D5C6B5] mb-1.5">
                Company URL (Favicon Lookup)
              </label>
              <FaviconSearch
                url={companyUrl}
                onChangeUrl={setCompanyUrl}
                placeholder="https://company.com"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#4C4034] dark:text-[#D5C6B5] mb-1.5">
              Description *
            </label>
            <textarea
              required
              rows={6}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Paste the full job description here..."
              className="w-full p-3 text-sm leading-relaxed bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
            />
          </div>

          <AnimatedFileUpload
            isBusy={isParsingJdFile}
            accept=".pdf,.docx,.xlsx,.csv,.pptx,.txt,.md"
            label="Or drop PDF, Word, Slides, or .txt / .md Job Description"
            sublabel="Extracts and populates job description automatically"
            onFileSelected={handleJdFileSelected}
          />

          <button
            type="submit"
            className="w-full py-2.5 px-4 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg transition-colors cursor-pointer"
          >
            {editingId ? "Save Job Description" : "Add Job Description"}
          </button>
        </form>

        {/* Right: Collapsible Company Research Brief & Deep-Dive Projects */}
        <div className="lg:col-span-6 min-w-0 space-y-4">
          <AccordionCard
            icon={<Building2 className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />}
            title={
              prep.companyName
                ? `Active Company Brief (${prep.companyName})`
                : "Active Company Brief"
            }
            subtitle={`Auto-cutoff ${(prep.silenceCutoffMs / 1000).toFixed(1)}s · Google Search + URL Context`}
            defaultOpen
          >
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <AiToolCall
                  toolName="googleSearch + urlContext"
                  status={
                    isResearching
                      ? "running"
                      : prep.companySummary
                      ? "done"
                      : "idle"
                  }
                  detail={company || prep.companyName || "Target company"}
                />
                <button
                  type="button"
                  disabled={isResearching}
                  onClick={handleResearchCompany}
                  className="px-3 py-1.5 text-xs font-semibold text-[#754D30] dark:text-[#E5C6A0] bg-[#EFE3D2] dark:bg-[#362A1F] hover:bg-[#E5D4BD] dark:hover:bg-[#463628] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isResearching ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Globe className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {isResearching ? "Researching..." : "Auto-Research Company"}
                  </span>
                </button>
              </div>

              {isResearching && (
                <MotionLoader size="sm" label="Researching company via Google Search & URL Context..." />
              )}

              {(isResearching || (prep.researchSources && prep.researchSources.length > 0)) && (
                <AiReasoning
                  title="Company Research Pipeline"
                  steps={[
                    "Querying live Google Search & URL Context for product strategy, tech stack, and interview culture.",
                    "Feeding company brief directly into Live Copilot, Voice Mock Interviews, and Gemini Coach.",
                  ]}
                />
              )}

              <textarea
                rows={4}
                value={prep.companySummary}
                onChange={(e) =>
                  onChangePrep({ ...prep, companySummary: e.target.value })
                }
                placeholder="Company products, mission, stack, and interview culture..."
                className="w-full p-3 text-xs leading-relaxed bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
              />

              {prep.researchSources && prep.researchSources.length > 0 && (
                <AiSources sources={prep.researchSources} />
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E6DBCB] dark:border-[#2E241C]">
                <DurationPicker
                  valueMs={prep.silenceCutoffMs}
                  onChange={(ms) => onChangePrep({ ...prep, silenceCutoffMs: ms })}
                />
                <div className="flex items-center gap-3">
                  {onNavigatePrepared && (
                    <button
                      type="button"
                      onClick={onNavigatePrepared}
                      className="text-xs font-semibold text-[#8C5E3C] dark:text-[#E5C6A0] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span>Generate 5 Prep Q&amp;As</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onLaunchCopilot}
                    className="text-xs font-semibold text-[#754D30] dark:text-[#D6B892] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>Open Live Copilot</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </AccordionCard>

          <AccordionCard
            icon={<FolderGit2 className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />}
            title={`Projects You Know Deeply (${prep.projects.length})`}
            subtitle="Architecture details & metrics fed into Live Copilot, Mock & Coach"
            defaultOpen
            headerRight={
              <button
                type="button"
                onClick={() =>
                  onChangePrep({
                    ...prep,
                    projects: [
                      ...prep.projects,
                      {
                        id: `proj_${Date.now()}`,
                        name: "",
                        stack: "",
                        details: "",
                        metrics: "",
                      },
                    ],
                  })
                }
                className="text-xs font-semibold text-[#754D30] dark:text-[#D6B892] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Project</span>
              </button>
            }
          >
            {prep.projects.length === 0 ? (
              <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] py-2">
                No deep-dive projects added yet. Upload a resume to extract projects automatically or click Add Project.
              </p>
            ) : (
              <div className="space-y-3 max-h-[260px] overflow-y-auto pr-1">
                {prep.projects.map((proj) => (
                  <div
                    key={proj.id}
                    className="p-3 rounded-lg bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <input
                        type="text"
                        value={proj.name}
                        placeholder="Project name"
                        onChange={(e) =>
                          updateProject(proj.id, { name: e.target.value })
                        }
                        className="flex-1 min-w-0 px-2 py-1 text-xs font-bold bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          onChangePrep({
                            ...prep,
                            projects: prep.projects.filter((p) => p.id !== proj.id),
                          })
                        }
                        className="p-1 text-[#8A7968] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={proj.stack}
                      onChange={(e) =>
                        updateProject(proj.id, { stack: e.target.value })
                      }
                      className="w-full px-2 py-1 text-xs bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded"
                      placeholder="Tech stack"
                    />
                    <textarea
                      rows={2}
                      value={proj.details}
                      placeholder="Architecture, scope, and your personal decisions..."
                      onChange={(e) =>
                        updateProject(proj.id, { details: e.target.value })
                      }
                      className="w-full p-2 text-xs bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded"
                    />
                    {proj.stack.trim() && (
                      <AnimatedTags
                        tags={proj.stack
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean)
                          .slice(0, 5)}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </AccordionCard>
        </div>
      </div>

      {/* Saved Job Descriptions List */}
      <section className="space-y-4">
        <h3 className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
          <RevealText
            trigger="mount"
            text={`Saved Job Descriptions (${jobs.length})`}
          />
        </h3>
        {jobs.length === 0 ? (
          <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-8 text-center text-xs text-[#7A6A5B] dark:text-[#A89786]">
            No job descriptions saved yet. Add your target job on the left to ground Live Copilot and Mock Interviews.
          </div>
        ) : (
          <div className="space-y-4">
            <PinnedList
              items={jobs.map((j) => ({
                id: j.id,
                title: `${j.role} · ${j.company}`,
                subtitle: `Updated ${j.updatedAt}`,
                pinned: Boolean(pinnedIds[j.id]),
              }))}
              onTogglePin={(id) =>
                setPinnedIds((prev) => ({ ...prev, [id]: !prev[id] }))
              }
              onSelect={(id) => setDefaultJob(id)}
            />

            <AnimatedList className="space-y-3">
              {jobs.map((job) => {
                const isDefault = job.id === activeJobId || job.isDefault;
                return (
                  <JobListingComponent
                    key={job.id}
                    role={job.role}
                    company={`${job.company} · ${job.updatedAt}`}
                    summary={job.description}
                    isActive={job.id === activeJobId}
                    actions={
                      <div className="flex items-center gap-3 text-xs font-medium">
                        {isDefault && (
                          <span className="text-xs font-semibold text-[#754D30] dark:text-[#E5C6A0] inline-flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" />
                            Active
                          </span>
                        )}
                        {job.id !== activeJobId && (
                          <button
                            type="button"
                            onClick={() => setDefaultJob(job.id)}
                            className="text-[#8C5E3C] dark:text-[#D6B892] hover:underline cursor-pointer"
                          >
                            Use Active
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => startEdit(job)}
                          className="text-[#4C4034] dark:text-[#D5C6B5] hover:text-[#231B15] dark:hover:text-[#FAF7F2] inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteJob(job.id)}
                          className="text-red-600 dark:text-red-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete</span>
                        </button>
                      </div>
                    }
                  />
                );
              })}
            </AnimatedList>
          </div>
        )}
      </section>
    </div>
  );
};
