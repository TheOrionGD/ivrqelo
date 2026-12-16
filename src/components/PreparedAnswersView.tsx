import React, { useState } from "react";
import { CheckCircle2, Loader2, Pencil, Sparkles, Trash2, Wand2 } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { serializeProjectsToText, serializeResumeToText } from "../data/presets";
import { apiUrl } from "../utils/apiClient";
import {
  InterviewPrepContext,
  PreparedQA,
  ResumeProfile,
  SubcueSettings,
} from "../types";
import { AccordionCard } from "./MotionPrimitives";
import {
  AiLoader,
  AiPromptInput,
  AiTaskList,
  AnimatedList,
  ButtonCopy,
  DigitRoll,
  RevealText,
  ScrollRevealParagraph,
  SharedAxisX,
  SoftBlurIn,
} from "./ui-kit";

interface PreparedAnswersViewProps {
  prep: InterviewPrepContext;
  resume?: ResumeProfile;
  settings: SubcueSettings;
  onChangePrep: (next: InterviewPrepContext) => void;
}

export const PreparedAnswersView: React.FC<PreparedAnswersViewProps> = ({
  prep,
  resume,
  settings,
  onChangePrep,
}) => {
  const [questionInput, setQuestionInput] = useState("");
  const [answerInput, setAnswerInput] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isDrafting, setIsDrafting] = useState(false);
  const [isGeneratingPack, setIsGeneratingPack] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGenerateQuestionsPack = async () => {
    if (!resume && !prep.jobDescription.trim() && !prep.companyName.trim()) {
      setErrorMsg(
        "Upload a Resume or add a Target Job Description / Company first so Gemini can tailor 5 likely questions."
      );
      return;
    }
    setIsGeneratingPack(true);
    setErrorMsg(null);
    setStatusNote(null);
    try {
      const res = await fetch(apiUrl("/api/prep/generate-questions"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          companyName: prep.companyName,
          companySummary: prep.companySummary,
          roleTitle: prep.roleTitle,
          jobDescription: prep.jobDescription,
          projectsText: serializeProjectsToText(prep.projects),
          resumeText: serializeResumeToText(resume),
        }),
      });
      const data = (await res.json()) as {
        questions?: Array<{ question: string; talkingPoints: string }>;
        error?: string;
      };
      if (!res.ok) throw new Error(data.error || "Failed to generate prepared questions.");

      const formattedDate = new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });

      const existingKeys = new Set(
        prep.preparedQAs.map((q) => q.question.trim().toUpperCase())
      );
      const generated: PreparedQA[] = (data.questions || [])
        .filter((item) => item.question?.trim() && item.talkingPoints?.trim())
        .filter((item) => !existingKeys.has(item.question.trim().toUpperCase()))
        .map((item, idx) => ({
          id: `qa_ai_${Date.now()}_${idx}`,
          question: item.question.trim().toUpperCase(),
          talkingPoints: item.talkingPoints.trim(),
          updatedAt: formattedDate,
        }));

      if (generated.length === 0) {
        setStatusNote("All generated questions are already saved in your list.");
        return;
      }

      onChangePrep({
        ...prep,
        preparedQAs: [...generated, ...prep.preparedQAs],
      });
      setStatusNote(
        `Added ${generated.length} AI-tailored Q&As grounded in your Resume JSON${
          prep.roleTitle ? ` and ${prep.roleTitle}` : ""
        }.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to generate Q&As.");
    } finally {
      setIsGeneratingPack(false);
    }
  };

  const handleDraftWithAi = async () => {
    if (!questionInput.trim()) {
      setErrorMsg(
        'Enter the interviewer question first (e.g. "Tell me about yourself / Introduce yourself").'
      );
      return;
    }
    setIsDrafting(true);
    setErrorMsg(null);
    setStatusNote(null);
    try {
      const res = await fetch(apiUrl("/api/prepared/draft"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionPrompt: questionInput.trim(),
          resumeJson: resume || null,
          resumeText: serializeResumeToText(resume),
          jobDescription: `${prep.roleTitle} ${prep.companyName ? `at ${prep.companyName}` : ""}\n${prep.jobDescription}`.trim(),
          responderLanguage: settings.responderLanguage,
        }),
      });
      const data = (await res.json()) as { draft?: string; error?: string };
      if (!res.ok) throw new Error(data.error || "Failed to draft answer.");
      if (data.draft) {
        setAnswerInput(data.draft);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "AI draft failed.");
    } finally {
      setIsDrafting(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questionInput.trim() || !answerInput.trim()) {
      setErrorMsg("Both the interviewer question and your answer are required.");
      return;
    }
    setErrorMsg(null);
    setStatusNote(null);
    const formattedDate = new Date().toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

    if (editingId) {
      onChangePrep({
        ...prep,
        preparedQAs: prep.preparedQAs.map((qa) =>
          qa.id === editingId
            ? {
                ...qa,
                question: questionInput.trim().toUpperCase(),
                talkingPoints: answerInput.trim(),
                updatedAt: formattedDate,
              }
            : qa
        ),
      });
      setEditingId(null);
      setQuestionInput("");
      setAnswerInput("");
      return;
    }

    const item: PreparedQA = {
      id: `qa_${Date.now()}`,
      question: questionInput.trim().toUpperCase(),
      talkingPoints: answerInput.trim(),
      updatedAt: formattedDate,
    };

    onChangePrep({
      ...prep,
      preparedQAs: [item, ...prep.preparedQAs],
    });
    setQuestionInput("");
    setAnswerInput("");
  };

  const startEdit = (qa: PreparedQA) => {
    setEditingId(qa.id);
    setQuestionInput(qa.question);
    setAnswerInput(qa.talkingPoints);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = (id: string) => {
    onChangePrep({
      ...prep,
      preparedQAs: prep.preparedQAs.filter((qa) => qa.id !== id),
    });
    if (editingId === id) {
      setEditingId(null);
      setQuestionInput("");
      setAnswerInput("");
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="text-xl font-bold tracking-tight text-[#231B15] dark:text-[#FAF7F2]">
            <RevealText trigger="mount">Prepared Answers</RevealText>
          </h2>
          <ScrollRevealParagraph
            trigger="mount"
            className="text-sm text-[#5C4D3F] dark:text-[#B8A796] mt-1 leading-relaxed"
            text={`Save word-for-word scripts or auto-generate 5 high-probability questions from your Resume JSON and Target JD. Matching interviewer phrasings ("/") trigger verbatim delivery in Live Copilot (translated into ${settings.responderLanguage} when active) and ground the Gemini Career Coach.`}
          />
        </div>

        <button
          type="button"
          disabled={isGeneratingPack || isDrafting}
          onClick={handleGenerateQuestionsPack}
          className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#2C221B] dark:bg-[#8C5E3C] hover:bg-[#3F3127] dark:hover:bg-[#A16E49] disabled:opacity-50 rounded-lg inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          {isGeneratingPack ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Wand2 className="w-3.5 h-3.5" />
          )}
          <span>
            {isGeneratingPack ? "Generating 5 Q&As..." : "Auto-Generate 5 Tailored Q&As"}
          </span>
        </button>
      </div>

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

      <AnimatePresence>
        {statusNote && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="p-3.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-medium text-emerald-800 dark:text-emerald-300 flex items-center justify-between gap-4"
          >
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{statusNote}</span>
            </span>
            <button
              type="button"
              onClick={() => setStatusNote(null)}
              className="underline cursor-pointer"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick AI Prompt Drafter */}
      <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">
            Quick Question-to-Spoken-Answer AI Drafter ({settings.responderLanguage})
          </div>
          <span className="text-[11px] text-[#7A6A5B] dark:text-[#A89786]">
            Uses Resume JSON + Target JD · Or click Auto-Generate 5 Tailored Q&amp;As above
          </span>
        </div>
        <AiPromptInput
          value={questionInput}
          onChange={setQuestionInput}
          onSubmit={handleDraftWithAi}
          loading={isDrafting}
          placeholder='Enter a question like "Tell me about yourself" and press send to draft...'
        />
        <AnimatePresence>
          {(isDrafting || isGeneratingPack) && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="pt-1 space-y-2"
            >
              <AiLoader
                label={
                  isGeneratingPack
                    ? "Predicting 5 role-specific questions & first-person talking points..."
                    : "Synthesizing spoken answer from Resume JSON & Job Target..."
                }
              />
              <AiTaskList
                tasks={[
                  { label: "Inspecting uploaded Resume JSON", state: "done" },
                  { label: "Aligning with Target Job Description & Company Brief", state: "done" },
                  {
                    label: isGeneratingPack
                      ? "Generating 5 tailored Q&A entries"
                      : "Composing first-person spoken answer",
                    state: "active",
                  },
                ]}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Add Prepared Answer Card */}
      <form
        onSubmit={handleSubmit}
        className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-6 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E6DBCB] dark:border-[#2E241C]">
          <SharedAxisX stepKey={editingId || "create"}>
            <h3 className="text-base font-bold text-[#231B15] dark:text-[#FAF7F2]">
              {editingId ? "Edit Prepared Answer" : "Add Prepared Answer"}
            </h3>
          </SharedAxisX>
          <span className="text-xs font-mono text-[#7A6A5B] dark:text-[#A89786] tabular-nums inline-flex items-center gap-1.5">
            <DigitRoll value={prep.preparedQAs.length} /> prepared answers · Unlimited unlocked
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#4C4034] dark:text-[#D5C6B5] mb-1.5">
            When the interviewer asks *
          </label>
          <input
            type="text"
            required
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder="e.g. Tell me about yourself / Introduce yourself"
            className="w-full px-3 py-2 text-sm bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#4C4034] dark:text-[#D5C6B5] mb-1.5">
            Your answer *
          </label>
          <textarea
            required
            rows={6}
            value={answerInput}
            onChange={(e) => setAnswerInput(e.target.value)}
            placeholder="Write it the way you would say it out loud..."
            className="w-full p-3 text-sm leading-relaxed bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125] text-[#231B15] dark:text-[#FAF7F2] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
          />
          <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] mt-1.5">
            Tip: list a few phrasings of the question separated by &quot;/&quot;, and
            write the answer as spoken prose rather than bullet points.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={isDrafting}
            onClick={handleDraftWithAi}
            className="px-4 py-2 text-xs font-semibold text-[#2E241C] dark:text-[#FAF7F2] bg-[#F2EAE0] dark:bg-[#261E17] hover:bg-[#E7DDD0] dark:hover:bg-[#32271E] border border-[#DDD0BE] dark:border-[#4A3B2D] rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            {isDrafting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-[#8C5E3C] dark:text-[#E5C6A0]" />
            )}
            <span>
              {isDrafting ? "Drafting from resume..." : "Draft with AI from my resume"}
            </span>
          </button>

          <div className="flex items-center gap-2">
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setQuestionInput("");
                  setAnswerInput("");
                }}
                className="px-3 py-2 text-xs font-medium text-[#5C4D3F] dark:text-[#D5C6B5] hover:text-[#231B15] dark:hover:text-[#FAF7F2] cursor-pointer"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              className="px-5 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg transition-colors cursor-pointer"
            >
              {editingId ? "Save Changes" : "Add Prepared Answer"}
            </button>
          </div>
        </div>
      </form>

      {/* Saved Prepared Answers Animated Accordion List */}
      {prep.preparedQAs.length === 0 ? (
        <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-8 text-center text-xs text-[#7A6A5B] dark:text-[#A89786]">
          No prepared answers yet. Add your first question and word-for-word spoken response above.
        </div>
      ) : (
        <AnimatedList className="space-y-3">
          {prep.preparedQAs.map((qa, idx) => (
            <AccordionCard
              key={qa.id}
              title={qa.question}
              subtitle={qa.updatedAt ? `Updated ${qa.updatedAt}` : undefined}
              defaultOpen={idx === 0}
              headerRight={
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium">
                  <ButtonCopy value={qa.talkingPoints} label="Copy" />
                  <button
                    type="button"
                    onClick={() => startEdit(qa)}
                    className="text-[#4C4034] dark:text-[#D5C6B5] hover:text-[#231B15] dark:hover:text-[#FAF7F2] inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(qa.id)}
                    className="text-red-600 dark:text-red-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              }
            >
              <p className="text-sm text-[#4C4034] dark:text-[#D5C6B5] leading-relaxed whitespace-pre-line">
                <SoftBlurIn trigger="mount">{qa.talkingPoints}</SoftBlurIn>
              </p>
            </AccordionCard>
          ))}
        </AnimatedList>
      )}
    </div>
  );
};
