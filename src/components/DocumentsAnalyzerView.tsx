import React, { useMemo, useState } from "react";
import {
  BookOpen,
  FileSpreadsheet,
  FileText,
  Presentation,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { AnalyzedDocument } from "../types";
import { apiUrl } from "../utils/apiClient";
import { blobToBase64 } from "../utils/audio";
import { AccordionCard } from "./MotionPrimitives";
import {
  AnimatedFileUpload,
  AnimatedList,
  ButtonCopy,
  ContentSkeleton,
  RevealText,
  ScrollRevealParagraph,
} from "./ui-kit";

interface DocumentsAnalyzerViewProps {
  docs: AnalyzedDocument[];
  targetRole?: string;
  onAddDoc: (doc: AnalyzedDocument) => void;
  onDeleteDoc: (id: string) => void;
  onAskCoachAboutDoc: (prompt: string) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getFileIcon(kind: string) {
  const k = kind.toLowerCase();
  if (k.includes("excel") || k.includes("sheet") || k.includes("csv")) {
    return <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />;
  }
  if (k.includes("slide") || k.includes("powerpoint")) {
    return <Presentation className="w-4 h-4 text-amber-600 dark:text-amber-400" />;
  }
  return <FileText className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />;
}

export const DocumentsAnalyzerView: React.FC<DocumentsAnalyzerViewProps> = ({
  docs,
  targetRole,
  onAddDoc,
  onDeleteDoc,
  onAskCoachAboutDoc,
}) => {
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFileSelected = async (file: File) => {
    setIsAnalyzing(true);
    setErrorMsg(null);
    try {
      const lower = file.name.toLowerCase();
      let payload: Record<string, string> = {
        fileName: file.name,
        mimeType: file.type || "application/octet-stream",
      };

      if (
        lower.endsWith(".txt") ||
        lower.endsWith(".md") ||
        lower.endsWith(".json")
      ) {
        payload = {
          fileName: file.name,
          mimeType: file.type || "text/plain",
          rawText: await file.text(),
        };
      } else {
        const base64 = await blobToBase64(file);
        payload = {
          fileName: file.name,
          mimeType: file.type || "application/octet-stream",
          fileBase64: base64,
        };
      }

      if (targetRole?.trim()) {
        payload.targetRole = targetRole.trim();
      }

      const res = await fetch(apiUrl("/api/docs/analyze"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        summary?: string;
        keyInsights?: string[];
        interviewHooks?: string[];
        extractedText?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || "Document analysis failed.");
      }

      const detectedKind = lower.endsWith(".pdf")
        ? "PDF Document"
        : lower.endsWith(".docx")
        ? "Word Document"
        : lower.endsWith(".xlsx") || lower.endsWith(".xls") || lower.endsWith(".csv")
        ? "Excel / Sheet"
        : lower.endsWith(".pptx")
        ? "PowerPoint Slides"
        : lower.endsWith(".png") || lower.endsWith(".jpg") || lower.endsWith(".jpeg")
        ? "Image"
        : "Text / Markdown";

      const analyzed: AnalyzedDocument = {
        id: `doc_${Date.now()}`,
        fileName: file.name,
        fileType: detectedKind,
        fileSize: file.size,
        summary: data.summary || "Document analyzed.",
        keyInsights: data.keyInsights || [],
        interviewHooks: data.interviewHooks || [],
        extractedText: data.extractedText || "",
        dateLabel: new Date().toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        }),
      };
      onAddDoc(analyzed);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Unable to analyze uploaded file."
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return docs;
    return docs.filter(
      (d) =>
        d.fileName.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q) ||
        d.keyInsights.some((k) => k.toLowerCase().includes(q)) ||
        d.extractedText.toLowerCase().includes(q)
    );
  }, [docs, searchQuery]);

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#231B15] dark:text-[#FAF7F2]">
            <RevealText trigger="mount">Document &amp; File Analyzer</RevealText>
          </h2>
          <ScrollRevealParagraph
            trigger="mount"
            className="text-sm text-[#5C4D3F] dark:text-[#B8A796] mt-1"
            text="Upload PDFs, Word (.docx), Excel (.xlsx / .csv), PowerPoint slides (.pptx), JSON, or Markdown briefs. Extracted summaries and interview hooks feed automatically into Gemini Coach, Live Copilot, and Voice Mock Interviews."
          />
          {targetRole?.trim() && (
            <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#EFE3D2] dark:bg-[#362A1F] border border-[#D4C0A6] dark:border-[#5C4938] text-[11px] font-medium text-[#754D30] dark:text-[#E5C6A0]">
              <Sparkles className="w-3 h-3" />
              <span>Tailoring hooks for active target: {targetRole.trim()}</span>
            </div>
          )}
        </div>
      </div>

      <AnimatedFileUpload
        isBusy={isAnalyzing}
        accept=".pdf,.docx,.xlsx,.xls,.csv,.pptx,.txt,.md,.json,.png,.jpg,.jpeg"
        label="Drop PDF, Word, Excel, Slides, JSON, Text, or Image File to Analyze"
        sublabel="Extracts executive summary, key takeaways, and interview talking hooks via Gemini"
        onFileSelected={handleFileSelected}
      />

      <AnimatePresence>
        {isAnalyzing && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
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

      {docs.length > 0 && (
        <div className="relative">
          <Search className="w-4 h-4 text-[#8A7968] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search analyzed PDFs, Word docs, spreadsheets, and slide decks..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] text-[#231B15] dark:text-[#FAF7F2] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
          />
        </div>
      )}

      {filteredDocs.length === 0 ? (
        <div className="bg-[#FAF7F2] dark:bg-[#1B1510] border border-[#DDD0BE] dark:border-[#3A2D22] rounded-xl p-10 text-center space-y-2">
          <BookOpen className="w-6 h-6 text-[#8A7968] mx-auto" />
          <h3 className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">
            {docs.length === 0
              ? "No study documents analyzed yet"
              : "No documents match your search"}
          </h3>
          <p className="text-xs text-[#7A6A5B] dark:text-[#A89786] max-w-md mx-auto leading-relaxed">
            Drop case-study PDFs, system design decks (.pptx), compensation spreadsheets (.xlsx), or Word briefs above to extract key insights and quiz prompts.
          </p>
        </div>
      ) : (
        <AnimatedList className="space-y-4">
          {filteredDocs.map((doc, idx) => (
            <AccordionCard
              key={doc.id}
              icon={getFileIcon(doc.fileType)}
              title={doc.fileName}
              subtitle={`${doc.fileType} · ${formatFileSize(doc.fileSize)} · ${doc.dateLabel}`}
              defaultOpen={idx === 0}
              headerRight={
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onAskCoachAboutDoc(
                        `Quiz me on the key concepts and interview hooks from "${doc.fileName}".`
                      )
                    }
                    className="px-2.5 py-1 text-[11px] font-semibold text-[#754D30] dark:text-[#E5C6A0] bg-[#EFE3D2] dark:bg-[#362A1F] hover:bg-[#E5D4BD] dark:hover:bg-[#463628] rounded-md inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>Ask Coach</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteDoc(doc.id)}
                    className="p-1 text-[#8A7968] hover:text-red-600 cursor-pointer"
                    aria-label="Delete document"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              }
            >
              <div className="space-y-4">
                <div className="p-3.5 rounded-lg bg-[#F2EAE0] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#3E3125]">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-[#7A6A5B] dark:text-[#A89786]">
                      Executive Summary
                    </span>
                    <ButtonCopy value={doc.summary} label="Copy" />
                  </div>
                  <p className="text-xs text-[#2E241C] dark:text-[#EFE7DA] leading-relaxed">
                    {doc.summary}
                  </p>
                </div>

                {doc.keyInsights.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7A6A5B] dark:text-[#A89786]">
                      Key Takeaways
                    </div>
                    <ul className="space-y-1 text-xs text-[#4C4034] dark:text-[#D5C6B5] list-disc pl-4">
                      {doc.keyInsights.map((ins, i) => (
                        <li key={i}>{ins}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {doc.interviewHooks.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7A6A5B] dark:text-[#A89786]">
                      Interview Talking Hooks
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {doc.interviewHooks.map((hook, i) => (
                        <div
                          key={i}
                          className="p-2.5 rounded-lg bg-[#EFE3D2]/80 dark:bg-[#261E17] border border-[#DFCEB8] dark:border-[#3E3125] text-xs text-[#2E241C] dark:text-[#EFE7DA]"
                        >
                          {hook}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {doc.extractedText && (
                  <details className="text-xs">
                    <summary className="cursor-pointer font-semibold text-[#5C4D3F] dark:text-[#D5C6B5] hover:text-[#231B15] dark:hover:text-[#FAF7F2]">
                      Inspect Extracted Raw Content ({doc.extractedText.length} chars)
                    </summary>
                    <pre className="mt-2 p-3 rounded-lg bg-[#1A130E] text-[#EFE7DA] font-mono text-[11px] leading-relaxed max-h-48 overflow-auto whitespace-pre-wrap">
                      {doc.extractedText}
                    </pre>
                  </details>
                )}
              </div>
            </AccordionCard>
          ))}
        </AnimatedList>
      )}
    </div>
  );
};
