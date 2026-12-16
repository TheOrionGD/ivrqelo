import React, { useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Cpu,
  ExternalLink,
  Image as ImageIcon,
  Loader2,
  Send,
  Sparkles,
  Wrench,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

/* ==================== AI · CHAT ==================== */

/* 1. Agent Avatar */
export const AgentAvatar: React.FC<{
  active?: boolean;
  label?: string;
  size?: "sm" | "md" | "lg";
}> = ({ active = false, label = "AI", size = "md" }) => {
  const dim =
    size === "sm" ? "w-7 h-7 text-[10px]" : size === "lg" ? "w-11 h-11 text-sm" : "w-9 h-9 text-xs";
  return (
    <div
      className={`relative ${dim} rounded-xl bg-gradient-to-br from-[#8C5E3C] to-[#5E3B22] text-[#FAF7F2] font-bold flex items-center justify-center shrink-0 shadow-sm`}
    >
      {label}
      {active && (
        <span className="absolute -inset-0.5 rounded-xl border border-[#C89F72]/70 animate-ping" />
      )}
    </div>
  );
};

/* 2. AI Loader */
export const AiLoader: React.FC<{ label?: string; dark?: boolean }> = ({
  label = "Thinking...",
  dark = false,
}) => {
  const prefersReduced = useReducedMotion();
  return (
    <div
      className={`inline-flex items-center gap-2 text-xs font-medium ${
        dark ? "text-[#D6B892]" : "text-[#8C5E3C] dark:text-[#D6B892]"
      }`}
    >
      <span className="inline-flex gap-1">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            animate={prefersReduced ? undefined : { y: [0, -3, 0], opacity: [0.4, 1, 0.4] }}
            transition={{ repeat: Infinity, duration: 0.9, delay: i * 0.16 }}
            className="w-1.5 h-1.5 rounded-full bg-current"
          />
        ))}
      </span>
      <span>{label}</span>
    </div>
  );
};

/* 3. AI Message */
export const AiMessage: React.FC<{
  role: "interviewer" | "assistant" | "candidate";
  label: string;
  timestamp?: string;
  children: React.ReactNode;
}> = ({ role, label, timestamp, children }) => {
  const prefersReduced = useReducedMotion();
  const dirX = role === "candidate" ? 16 : role === "assistant" ? -14 : 0;
  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, x: dirX, y: 6 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className={`rounded-xl p-3.5 border ${
        role === "assistant"
          ? "bg-[#FAF7F2] dark:bg-[#211913] text-[#231B15] dark:text-[#F5EFE6] border-[#DFD2C0] dark:border-[#3D3025]"
          : role === "interviewer"
          ? "bg-[#F5EFE5] dark:bg-[#261D16] text-[#231B15] dark:text-[#F5EFE6] border-[#DFD2C0] dark:border-[#3D3025]"
          : "bg-[#EFE7DA] dark:bg-[#2B221A] text-[#231B15] dark:text-[#FAF7F2] border-[#D4C3AD] dark:border-[#443629]"
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span
          className={`text-[11px] font-semibold px-2 py-0.5 rounded ${
            role === "assistant"
              ? "bg-[#EFE1CE] dark:bg-[#3A2D22] text-[#754D30] dark:text-[#E5C6A0]"
              : role === "interviewer"
              ? "bg-[#EAE0D0] dark:bg-[#3A2D22] text-[#5C4D3F] dark:text-[#E7D5BE]"
              : "bg-[#DFD2C0] dark:bg-[#443629] text-[#231B15] dark:text-[#FAF7F2]"
          }`}
        >
          {label}
        </span>
        {timestamp && (
          <span className="text-[11px] font-mono text-[#7A6A5B] dark:text-[#A89786] tabular-nums">
            {timestamp}
          </span>
        )}
      </div>
      <div className="text-xs leading-relaxed">{children}</div>
    </motion.div>
  );
};

/* 4. AI Response */
export const AiResponse: React.FC<{
  streaming?: boolean;
  dark?: boolean;
  children: React.ReactNode;
}> = ({ streaming = false, dark = true, children }) => {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className={`space-y-2 text-xs md:text-sm leading-relaxed ${
        dark ? "text-[#F5EFE6]" : "text-[#231B15] dark:text-[#F5EFE6]"
      }`}
    >
      {children}
      {streaming && (
        <span className="inline-block w-1.5 h-3.5 bg-[#8C5E3C] dark:bg-[#C89F72] align-middle ml-1 animate-pulse" />
      )}
    </motion.div>
  );
};

/* 5. AI Conversation */
export const AiConversation: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <div className={`space-y-3 overflow-y-auto ${className}`}>{children}</div>
);

/* 6. AI Prompt Input */
export const AiPromptInput: React.FC<{
  value: string;
  onChange: (val: string) => void;
  onSubmit: () => void;
  placeholder?: string;
  disabled?: boolean;
  loading?: boolean;
  dark?: boolean;
}> = ({
  value,
  onChange,
  onSubmit,
  placeholder = "Ask or paste a question...",
  disabled = false,
  loading = false,
  dark = false,
}) => (
  <form
    onSubmit={(e) => {
      e.preventDefault();
      if (!value.trim() || disabled || loading) return;
      onSubmit();
    }}
    className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 ${
      dark
        ? "bg-[#1F1812] border-[#3D3025] text-[#F5EFE6]"
        : "bg-[#FAF7F2] dark:bg-[#231B15] border-[#D4C3AD] dark:border-[#3D3025] text-[#231B15] dark:text-[#FAF7F2]"
    }`}
  >
    <input
      type="text"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="flex-1 min-w-0 bg-transparent py-1 text-xs focus:outline-none placeholder:text-[#8A7968]"
    />
    <button
      type="submit"
      disabled={disabled || loading || !value.trim()}
      className="p-1.5 rounded-lg bg-[#8C5E3C] hover:bg-[#754D30] text-[#FAF7F2] disabled:opacity-40 cursor-pointer"
      aria-label="Submit prompt"
    >
      {loading ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
      ) : (
        <Send className="w-3.5 h-3.5" />
      )}
    </button>
  </form>
);

/* 7. AI Suggestions */
export const AiSuggestions: React.FC<{
  items: string[];
  onSelect: (item: string) => void;
  dark?: boolean;
}> = ({ items, onSelect, dark = false }) => {
  const prefersReduced = useReducedMotion();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {items.map((item) => (
        <motion.button
          key={item}
          type="button"
          whileHover={prefersReduced ? undefined : { y: -1, scale: 1.02 }}
          whileTap={prefersReduced ? undefined : { scale: 0.96 }}
          onClick={() => onSelect(item)}
          className={`px-2.5 py-1 text-[11px] font-medium rounded-md border transition-colors cursor-pointer ${
            dark
              ? "text-[#EFE7DA] bg-[#2D231B] hover:bg-[#3B2E24] border-[#4A3B2D]"
              : "text-[#5C4D3F] dark:text-[#EFE7DA] bg-[#FAF7F2] dark:bg-[#292019] hover:border-[#8C5E3C] border-[#D4C3AD] dark:border-[#3D3025]"
          }`}
        >
          {item}
        </motion.button>
      ))}
    </div>
  );
};

/* 8. AI Branch */
export const AiBranch: React.FC<{
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
}> = ({ index, total, onPrev, onNext }) => (
  <div className="inline-flex items-center gap-2.5 px-3 py-1 rounded-full bg-[#EFE7DA] dark:bg-[#292019] border border-[#D4C3AD] dark:border-[#3D3025] text-xs font-mono text-[#4C4034] dark:text-[#DECDB8] tabular-nums">
    <button
      type="button"
      disabled={index <= 0 || total === 0}
      onClick={onPrev}
      aria-label="Previous response"
      className="p-0.5 hover:text-[#231B15] dark:hover:text-[#FAF7F2] disabled:opacity-30 cursor-pointer"
    >
      <ChevronLeft className="w-3.5 h-3.5" />
    </button>
    <span>{total === 0 ? "0 / 0" : `${index + 1} / ${total}`}</span>
    <button
      type="button"
      disabled={index >= total - 1 || total === 0}
      onClick={onNext}
      aria-label="Next response"
      className="p-0.5 hover:text-[#231B15] dark:hover:text-[#FAF7F2] disabled:opacity-30 cursor-pointer"
    >
      <ChevronRight className="w-3.5 h-3.5" />
    </button>
  </div>
);

/* 9. AI Citation */
export const AiCitation: React.FC<{
  label: string;
  detail?: string;
}> = ({ label, detail }) => {
  const prefersReduced = useReducedMotion();
  return (
    <motion.span
      initial={prefersReduced ? false : { opacity: 0, scale: 0.88 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 360, damping: 24 }}
      title={detail || label}
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EFE3D2] dark:bg-[#362A1F] text-[#754D30] dark:text-[#E5C6A0] text-[11px] font-mono"
    >
      <Sparkles className="w-2.5 h-2.5 text-[#8C5E3C] dark:text-[#C89F72]" />
      <span>{label}</span>
    </motion.span>
  );
};

/* 10. AI Sources */
export const AiSources: React.FC<{
  sources: Array<{ title: string; uri: string }>;
}> = ({ sources }) => {
  if (!sources || sources.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-2.5 text-[11px] text-[#6D5D4E] dark:text-[#A89786]">
      <span className="font-semibold">Grounded sources:</span>
      {sources.map((src, i) => (
        <a
          key={i}
          href={src.uri}
          target="_blank"
          rel="noreferrer"
          className="text-[#8C5E3C] dark:text-[#D6B892] hover:underline inline-flex items-center gap-1"
        >
          <span className="truncate max-w-[160px]">{src.title}</span>
          <ExternalLink className="w-2.5 h-2.5 shrink-0" />
        </a>
      ))}
    </div>
  );
};

/* ==================== AI · AGENT ==================== */

/* 11. AI Reasoning */
export const AiReasoning: React.FC<{
  title?: string;
  steps: string[];
  defaultOpen?: boolean;
}> = ({ title = "Reasoning trace", steps, defaultOpen = false }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-[#DDD0BE] dark:border-[#3D3025] bg-[#F5EFE5] dark:bg-[#1E1813] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="w-full px-3.5 py-2 flex items-center justify-between text-xs font-semibold text-[#3B2E24] dark:text-[#F5EFE6] cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <Cpu className="w-3.5 h-3.5 text-[#8C5E3C] dark:text-[#D6B892]" />
          <span>{title}</span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>
      <AnimatePresence>
        {open && (
          <motion.ul
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden px-4 pb-3 pt-1 space-y-1 text-xs text-[#5C4D3F] dark:text-[#D5C6B5] border-t border-[#DDD0BE] dark:border-[#3A2D22]"
          >
            {steps.map((s, idx) => (
              <li key={idx}>• {s}</li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
};

/* 12. AI Tool Call */
export const AiToolCall: React.FC<{
  toolName: string;
  status: "running" | "done" | "idle";
  detail?: string;
}> = ({ toolName, status, detail }) => (
  <div className="rounded-lg border border-[#DDD0BE] dark:border-[#3D3025] bg-[#FAF7F2] dark:bg-[#231B15] px-3 py-2 flex items-center justify-between gap-3 text-xs">
    <div className="flex items-center gap-2 min-w-0">
      <Wrench className="w-3.5 h-3.5 text-[#8C5E3C] dark:text-[#D6B892] shrink-0" />
      <span className="font-mono font-semibold text-[#231B15] dark:text-[#FAF7F2] truncate">
        {toolName}
      </span>
      {detail && <span className="text-[#7A6A5B] truncate">· {detail}</span>}
    </div>
    <span
      className={`text-[11px] font-mono shrink-0 ${
        status === "running"
          ? "text-[#8C5E3C] dark:text-[#D6B892]"
          : status === "done"
          ? "text-emerald-600"
          : "text-[#8A7968]"
      }`}
    >
      {status === "running" ? "Running..." : status === "done" ? "Done" : "Ready"}
    </span>
  </div>
);

/* 13. AI Task List */
export const AiTaskList: React.FC<{
  tasks: Array<{ label: string; state: "pending" | "active" | "done" }>;
}> = ({ tasks }) => (
  <ul className="space-y-1.5 text-xs">
    {tasks.map((t, idx) => (
      <li key={idx} className="flex items-center gap-2">
        {t.state === "done" ? (
          <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
        ) : t.state === "active" ? (
          <Loader2 className="w-3.5 h-3.5 text-[#8C5E3C] dark:text-[#D6B892] animate-spin shrink-0" />
        ) : (
          <span className="w-3.5 h-3.5 rounded-full border border-[#CFC0AA] dark:border-[#544334] shrink-0" />
        )}
        <span
          className={
            t.state === "done"
              ? "text-[#7A6A5B] line-through"
              : "text-[#231B15] dark:text-[#FAF7F2] font-medium"
          }
        >
          {t.label}
        </span>
      </li>
    ))}
  </ul>
);

/* 14. AI Approval */
export const AiApproval: React.FC<{
  title: string;
  onApprove: () => void;
  onReject: () => void;
}> = ({ title, onApprove, onReject }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D4C0A6] dark:border-[#544334] bg-[#EFE3D2]/80 dark:bg-[#2B221A] px-4 py-2.5">
    <span className="text-xs font-semibold text-[#5E3B22] dark:text-[#E5C6A0]">
      {title}
    </span>
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onReject}
        className="px-2.5 py-1 text-xs font-medium text-[#5C4D3F] dark:text-[#F5EFE6] bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#D4C3AD] dark:border-[#443629] rounded-md inline-flex items-center gap-1 cursor-pointer"
      >
        <X className="w-3 h-3" /> Discard
      </button>
      <button
        type="button"
        onClick={onApprove}
        className="px-3 py-1 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-md inline-flex items-center gap-1 cursor-pointer"
      >
        <Check className="w-3 h-3" /> Apply Change
      </button>
    </div>
  </div>
);

/* 15. AI Diff */
export const AiDiff: React.FC<{
  before: string;
  after: string;
}> = ({ before, after }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
    <div className="p-3 rounded-lg bg-red-50/70 dark:bg-red-950/25 border border-red-200 dark:border-red-900/50 text-red-900 dark:text-red-200">
      <div className="text-[10px] font-mono uppercase mb-1 opacity-75">Before</div>
      <p className="leading-relaxed">{before || "(Empty)"}</p>
    </div>
    <div className="p-3 rounded-lg bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-200">
      <div className="text-[10px] font-mono uppercase mb-1 opacity-75">Proposed</div>
      <p className="leading-relaxed">{after}</p>
    </div>
  </div>
);

/* 16. AI Artifact */
export const AiArtifact: React.FC<{
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, subtitle, actions, children }) => (
  <div className="rounded-xl bg-[#1F1812] border border-[#443629] text-[#F5EFE6] overflow-hidden">
    <div className="px-4 py-2.5 bg-[#2A2018] border-b border-[#443629] flex flex-wrap items-center justify-between gap-2 sm:gap-3">
      <div className="flex items-center gap-2 text-xs min-w-0">
        <Code2 className="w-4 h-4 text-[#D6B892] shrink-0" />
        <span className="font-semibold truncate">{title}</span>
        {subtitle && <span className="text-[#B9A795] font-mono truncate">· {subtitle}</span>}
      </div>
      {actions}
    </div>
    <div className="p-4">{children}</div>
  </div>
);

/* 17. AI Context Meter */
export const AiContextMeter: React.FC<{
  segments: Array<{ label: string; active: boolean }>;
  dark?: boolean;
}> = ({ segments, dark = false }) => {
  const prefersReduced = useReducedMotion();
  const activeCount = segments.filter((s) => s.active).length;
  const ratio = segments.length > 0 ? activeCount / segments.length : 0;
  const pct = Math.round(ratio * 100);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className={dark ? "text-[#C9B9A6]" : "text-[#6D5D4E] dark:text-[#B9A795]"}>
          Context Grounding ({segments.filter((s) => s.active).map((s) => s.label).join(" · ") || "None"})
        </span>
        <span className={`font-mono font-semibold tabular-nums ${dark ? "text-emerald-400" : "text-[#231B15] dark:text-[#FAF7F2]"}`}>
          {pct}%
        </span>
      </div>
      <div className={`h-1.5 w-full rounded-full overflow-hidden ${dark ? "bg-[#3A2D22]" : "bg-[#E2D6C5] dark:bg-[#3A2D22]"}`}>
        <motion.div
          initial={prefersReduced ? false : { scaleX: 0 }}
          animate={{ scaleX: ratio }}
          transition={{ duration: prefersReduced ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: "left" }}
          className="h-full w-full bg-gradient-to-r from-[#8C5E3C] to-emerald-500 rounded-full"
        />
      </div>
    </div>
  );
};

/* 18. Image Generation Panel */
export const ImageGenerationPanel: React.FC<{
  title: string;
  previewSrc: string;
  caption: string;
}> = ({ title, previewSrc, caption }) => (
  <div className="rounded-xl border border-[#DDD0BE] dark:border-[#3D3025] bg-[#FAF7F2] dark:bg-[#1E1813] p-4 flex items-center gap-4">
    <div className="relative w-16 h-16 rounded-lg overflow-hidden border border-[#DDD0BE] dark:border-[#3D3025] shrink-0 bg-[#EFE7DA]">
      <img
        src={previewSrc}
        alt={title}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
      />
    </div>
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5 text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">
        <ImageIcon className="w-3.5 h-3.5 text-[#8C5E3C] dark:text-[#D6B892]" />
        <span className="truncate">{title}</span>
      </div>
      <p className="text-xs text-[#5C4D3F] dark:text-[#D5C6B5] mt-1 leading-relaxed">
        {caption}
      </p>
    </div>
  </div>
);

/* ==================== AI · ORBS ==================== */

/* 19. Siri Orb */
export const SiriOrb: React.FC<{
  level?: number;
  active?: boolean;
  size?: number;
}> = ({ level = 18, active = false, size = 44 }) => {
  const scale = active ? 1 + Math.min(0.28, level / 240) : 1;
  return (
    <div
      style={{ width: size, height: size }}
      className="relative flex items-center justify-center shrink-0"
      aria-hidden="true"
    >
      <motion.div
        animate={{
          scale,
          rotate: active ? [0, 360] : 0,
        }}
        transition={{
          scale: { type: "spring", stiffness: 260, damping: 18 },
          rotate: { repeat: Infinity, duration: 8, ease: "linear" },
        }}
        className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,#E5C6A0,#8C5E3C,#D97706,#34D399,#E5C6A0)] opacity-85 blur-[2px]"
      />
      <div className="relative w-[78%] h-[78%] rounded-full bg-[#231B15] border border-[#E5C6A0]/30 flex items-center justify-center">
        <div
          className={`w-[58%] h-[58%] rounded-full bg-gradient-to-tr from-[#8C5E3C]/90 via-[#C89F72]/90 to-[#F3E3CE]/90 ${
            active ? "opacity-100" : "opacity-55"
          }`}
        />
      </div>
    </div>
  );
};

/* 20. AI Orb Face */
export const AiOrbFace: React.FC<{
  speaking?: boolean;
  thinking?: boolean;
  size?: number;
}> = ({ speaking = false, thinking = false, size = 76 }) => (
  <div
    style={{ width: size, height: size }}
    className="relative rounded-full bg-gradient-to-br from-[#3A2D22] via-[#543D2B] to-[#1F1812] border border-[#C89F72]/40 flex items-center justify-center shadow-lg shrink-0"
    aria-hidden="true"
  >
    <motion.div
      animate={
        speaking
          ? { scale: [1, 1.08, 0.98, 1.06, 1] }
          : thinking
          ? { rotate: [0, 360] }
          : { scale: 1 }
      }
      transition={{
        repeat: speaking || thinking ? Infinity : 0,
        duration: speaking ? 0.9 : 2.6,
        ease: "easeInOut",
      }}
      className="flex items-center gap-2.5"
    >
      <motion.span
        animate={{ scaleY: speaking ? [1, 0.35, 1] : [1, 1, 0.15, 1] }}
        transition={{
          repeat: Infinity,
          duration: speaking ? 0.6 : 3.2,
          repeatDelay: speaking ? 0 : 1.8,
        }}
        className="w-2 h-3 rounded-full bg-[#F5E1C8] shadow-[0_0_8px_#D6B892]"
      />
      <motion.span
        animate={{ scaleY: speaking ? [1, 0.35, 1] : [1, 1, 0.15, 1] }}
        transition={{
          repeat: Infinity,
          duration: speaking ? 0.6 : 3.2,
          repeatDelay: speaking ? 0 : 1.8,
        }}
        className="w-2 h-3 rounded-full bg-[#F5E1C8] shadow-[0_0_8px_#D6B892]"
      />
    </motion.div>
  </div>
);
