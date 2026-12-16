import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  File,
  FileCheck2,
  Folder,
  FolderOpen,
  Globe,
  Pin,
  Search,
  Upload,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export { ThemeToggle } from "./ButtonsAndNav";

/* 1. Animated File Upload */
export const AnimatedFileUpload: React.FC<{
  accept?: string;
  label?: string;
  sublabel?: string;
  isBusy?: boolean;
  onFileSelected: (file: File) => void;
  className?: string;
}> = ({
  accept = ".pdf,.txt,.md,.json,.png,.jpg,.jpeg",
  label = "Drop resume or click to upload",
  sublabel = "PDF, TXT, Markdown, JSON, or Image",
  isBusy = false,
  onFileSelected,
  className = "",
}) => {
  const [dragging, setDragging] = useState(false);
  const [lastFile, setLastFile] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFile = (file?: File) => {
    if (!file) return;
    setLastFile(file.name);
    onFileSelected(file);
  };

  return (
    <motion.div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFile(e.dataTransfer.files?.[0]);
      }}
      animate={{ scale: dragging ? 1.015 : 1 }}
      onClick={() => inputRef.current?.click()}
      className={`rounded-xl border-2 border-dashed p-5 text-center transition-colors cursor-pointer ${
        dragging
          ? "border-[#8C5E3C] bg-[#EFE3D2]/70 dark:bg-[#362A1F]/40"
          : "border-[#D4C3AD] dark:border-[#443629] bg-[#F2EAE0]/70 dark:bg-[#1E1813] hover:border-[#8C5E3C]"
      } ${className}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="flex flex-col items-center gap-2">
        <motion.div
          animate={{ y: dragging || isBusy ? -3 : 0 }}
          className="w-9 h-9 rounded-lg bg-[#FAF7F2] dark:bg-[#292019] border border-[#DDD0BE] dark:border-[#3E3125] flex items-center justify-center text-[#8C5E3C] dark:text-[#D6B892]"
        >
          {lastFile && !isBusy ? (
            <FileCheck2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <Upload className="w-4 h-4" />
          )}
        </motion.div>
        <div className="text-xs font-semibold text-[#231B15] dark:text-[#FAF7F2]">
          {isBusy ? "Extracting structured data..." : lastFile || label}
        </div>
        <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786]">
          {sublabel}
        </div>
      </div>
    </motion.div>
  );
};

/* 2. Animated List */
export const AnimatedList: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "space-y-3" }) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }
  return (
    <div className={className}>
      <AnimatePresence initial={false}>
        {React.Children.map(children, (child, i) => (
          <motion.div
            key={(child as React.ReactElement)?.key ?? i}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.22, delay: Math.min(i * 0.03, 0.2) }}
          >
            {child}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

/* 3. Animated Stepper */
export const AnimatedStepper: React.FC<{
  steps: Array<{ id: string; label: string; done: boolean; action?: () => void }>;
  className?: string;
}> = ({ steps, className = "" }) => (
  <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 ${className}`}>
    {steps.map((step, idx) => (
      <button
        key={step.id}
        type="button"
        onClick={step.action}
        className={`relative text-left p-3.5 rounded-xl border transition-colors cursor-pointer ${
          step.done
            ? "bg-emerald-50/70 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800/60"
            : "bg-[#FAF7F2] dark:bg-[#1E1813] border-[#DDD0BE] dark:border-[#3A2D22] hover:border-[#8C5E3C]"
        }`}
      >
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span className="text-[11px] font-mono text-[#7A6A5B] dark:text-[#A89786] tabular-nums">
            0{idx + 1}
          </span>
          <motion.span
            initial={false}
            animate={{ scale: step.done ? 1 : 0.92 }}
            className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
              step.done
                ? "bg-emerald-600 text-white"
                : "bg-[#EFE7DA] dark:bg-[#2C221A] text-[#7A6A5B] dark:text-[#A89786]"
            }`}
          >
            {step.done ? <Check className="w-3 h-3" /> : idx + 1}
          </motion.span>
        </div>
        <div className="text-xs font-semibold text-[#231B15] dark:text-[#FAF7F2] truncate">
          {step.label}
        </div>
      </button>
    ))}
  </div>
);

/* 4. Float Input */
export const FloatInput: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & { label: string }
> = ({ label, value, className = "", id, ...rest }) => {
  const [focused, setFocused] = useState(false);
  const hasValue = String(value ?? "").length > 0;
  const raised = focused || hasValue;

  return (
    <div className={`relative ${className}`}>
      <input
        id={id}
        value={value}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        {...rest}
        placeholder=" "
        className="peer w-full px-3 pt-5 pb-2 text-sm bg-[#F2EAE0] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#443629] rounded-lg text-[#231B15] dark:text-[#FAF7F2] focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
      />
      <label
        htmlFor={id}
        className={`pointer-events-none absolute left-3 transition-all duration-150 ${
          raised
            ? "top-1.5 text-[10px] font-semibold text-[#8C5E3C] dark:text-[#D6B892]"
            : "top-3.5 text-xs text-[#7A6A5B] dark:text-[#A89786]"
        }`}
      >
        {label}
      </label>
    </div>
  );
};

/* 5. Form */
export const Form: React.FC<
  React.FormHTMLAttributes<HTMLFormElement> & { children: React.ReactNode }
> = ({ children, className = "", ...rest }) => (
  <motion.form
    initial={{ opacity: 0, y: 6 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ duration: 0.2 }}
    {...(rest as Record<string, unknown>)}
    className={`space-y-4 ${className}`}
  >
    {children}
  </motion.form>
);

/* 6. Auth Form */
export const AuthForm: React.FC<{
  name: string;
  email: string;
  onSubmitProfile: (next: { name: string; email: string }) => void;
}> = ({ name, email, onSubmitProfile }) => {
  const [draftName, setDraftName] = useState(name);
  const [draftEmail, setDraftEmail] = useState(email);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraftName(name);
  }, [name]);

  useEffect(() => {
    setDraftEmail(email);
  }, [email]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitProfile({ name: draftName.trim(), email: draftEmail.trim() });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1600);
  };

  return (
    <Form onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <FloatInput
          id="auth-name"
          label="Display Name"
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
        />
        <FloatInput
          id="auth-email"
          type="email"
          label="Workspace Email"
          value={draftEmail}
          onChange={(e) => setDraftEmail(e.target.value)}
        />
      </div>
      <div className="flex items-center justify-end gap-3">
        {saved && (
          <span className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1">
            <Check className="w-3.5 h-3.5" /> Saved
          </span>
        )}
        <button
          type="submit"
          className="px-4 py-2 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg cursor-pointer"
        >
          Save Profile
        </button>
      </div>
    </Form>
  );
};

/* 7. Content Skeleton */
export const ContentSkeleton: React.FC<{
  rows?: number;
  className?: string;
}> = ({ rows = 3, className = "" }) => (
  <div className={`space-y-2.5 animate-pulse ${className}`} aria-hidden="true">
    {Array.from({ length: rows }).map((_, i) => (
      <div
        key={i}
        className={`h-3.5 rounded-md bg-[#E6DBCB] dark:bg-[#34281E] ${
          i === rows - 1 ? "w-2/3" : "w-full"
        }`}
      />
    ))}
  </div>
);

/* 8. Count Badge */
export const CountBadge: React.FC<{
  count: number;
  className?: string;
}> = ({ count, className = "" }) => {
  const prefersReduced = useReducedMotion();
  return (
    <motion.span
      key={count}
      initial={prefersReduced ? false : { scale: 0.78, opacity: 0.5 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: "spring", stiffness: 380, damping: 24 }}
      className={`inline-flex items-center justify-center min-w-[20px] px-1.5 py-0.5 text-[11px] font-mono font-semibold rounded-md bg-[#EFE7DA] dark:bg-[#34281E] text-[#4C4034] dark:text-[#E7DDD0] tabular-nums ${className}`}
    >
      {count}
    </motion.span>
  );
};

/* 9. Country Picker */
export interface CountryOption {
  code: string;
  label: string;
  nativeLabel: string;
}

export const CountryPicker: React.FC<{
  options: CountryOption[];
  value: string;
  onChange: (value: string) => void;
  label?: string;
}> = ({ options, value, onChange, label = "Language / Locale" }) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const current = options.find((o) => o.label === value || o.code === value);
  const filtered = options.filter(
    (o) =>
      o.label.toLowerCase().includes(query.toLowerCase()) ||
      o.nativeLabel.toLowerCase().includes(query.toLowerCase()) ||
      o.code.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className="w-full px-3 py-2 text-xs bg-[#F2EAE0] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#443629] rounded-lg flex items-center justify-between gap-2 text-[#231B15] dark:text-[#FAF7F2] cursor-pointer"
      >
        <span className="truncate">
          {current ? `${current.nativeLabel} — ${current.label}` : label}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-[#8A7968] shrink-0" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="absolute left-0 right-0 mt-1.5 bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#3E3125] rounded-xl shadow-xl z-50 p-2 space-y-1.5 max-w-[calc(100vw-2rem)]"
          >
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#8A7968] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search 31 locales..."
                className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#F2EAE0] dark:bg-[#292019] border border-[#DDD0BE] dark:border-[#443629] rounded-lg focus:outline-none"
              />
            </div>
            <div
              data-lenis-prevent
              className="max-h-48 overflow-y-auto overscroll-contain divide-y divide-[#EFE7DA] dark:divide-[#32271D]"
            >
              {filtered.map((opt) => (
                <button
                  key={opt.code}
                  type="button"
                  onClick={() => {
                    onChange(opt.label);
                    setOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-xs hover:bg-[#F2EAE0] dark:hover:bg-[#292019] rounded-md flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="truncate">
                    {opt.nativeLabel} · {opt.label}
                  </span>
                  <span className="font-mono text-[11px] text-[#8A7968] shrink-0">
                    {opt.code}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* 10. Digit Roll */
export const DigitRoll: React.FC<{
  value: number | string;
  className?: string;
}> = ({ value, className = "" }) => {
  const prefersReduced = useReducedMotion();
  const str = String(value);
  if (prefersReduced) {
    return <span className={`inline-flex tabular-nums ${className}`}>{str}</span>;
  }
  return (
    <span className={`inline-flex overflow-hidden tabular-nums ${className}`}>
      {Array.from(str).map((ch, idx) => (
        <span key={idx} className="inline-flex overflow-hidden">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={`${idx}-${ch}`}
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -12, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className="inline-block"
            >
              {ch}
            </motion.span>
          </AnimatePresence>
        </span>
      ))}
    </span>
  );
};

/* 11. Duration Picker */
export const DurationPicker: React.FC<{
  valueMs: number;
  onChange: (ms: number) => void;
  options?: Array<{ ms: number; label: string }>;
}> = ({
  valueMs,
  onChange,
  options = [
    { ms: 1000, label: "1.0s Fast" },
    { ms: 1400, label: "1.4s Balanced" },
    { ms: 2000, label: "2.0s Thoughtful" },
  ],
}) => (
  <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#EFE7DA] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#443629] max-w-full">
    <Clock className="w-3.5 h-3.5 text-[#7A6A5B] ml-1.5 mr-1 shrink-0" />
    {options.map((opt) => (
      <button
        key={opt.ms}
        type="button"
        onClick={() => onChange(opt.ms)}
        className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
          valueMs === opt.ms
            ? "bg-[#FAF7F2] dark:bg-[#3A2D22] text-[#231B15] dark:text-[#FAF7F2] shadow-sm"
            : "text-[#5C4D3F] dark:text-[#A89786] hover:text-[#231B15] dark:hover:text-[#FAF7F2]"
        }`}
      >
        {opt.label}
      </button>
    ))}
  </div>
);

/* 12. Favicon Search */
export const FaviconSearch: React.FC<{
  url: string;
  onChangeUrl: (next: string) => void;
  placeholder?: string;
}> = ({ url, onChangeUrl, placeholder = "https://company.com" }) => {
  const [failedDomain, setFailedDomain] = useState<string>("");
  const domain = useMemo(() => {
    try {
      const parsed = new URL(url.startsWith("http") ? url : `https://${url}`);
      return parsed.hostname.replace(/^www\./, "");
    } catch {
      return "";
    }
  }, [url]);

  const showImg = Boolean(domain && domain.includes(".") && failedDomain !== domain);

  return (
    <div className="flex items-center gap-2 px-3 py-1.5 bg-[#F2EAE0] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#443629] rounded-lg">
      {showImg ? (
        <img
          src={`https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setFailedDomain(domain)}
          className="w-4 h-4 rounded-sm shrink-0"
        />
      ) : (
        <Globe className="w-4 h-4 text-[#8A7968] shrink-0" />
      )}
      <input
        type="url"
        value={url}
        onChange={(e) => onChangeUrl(e.target.value)}
        placeholder={placeholder}
        className="w-full min-w-0 bg-transparent text-sm text-[#231B15] dark:text-[#FAF7F2] focus:outline-none"
      />
    </div>
  );
};

/* 13. File Tree */
export interface FileTreeNode {
  name: string;
  value?: string;
  children?: FileTreeNode[];
}

export const FileTree: React.FC<{
  nodes: FileTreeNode[];
  level?: number;
}> = ({ nodes, level = 0 }) => {
  const [openMap, setOpenMap] = useState<Record<string, boolean>>({});

  return (
    <ul className="space-y-1 text-xs font-mono">
      {nodes.map((node, idx) => {
        const hasChildren = Boolean(node.children && node.children.length > 0);
        const isOpen = openMap[node.name] ?? level === 0;
        return (
          <li key={`${node.name}-${idx}`}>
            <div
              onClick={() =>
                hasChildren &&
                setOpenMap((prev) => ({ ...prev, [node.name]: !isOpen }))
              }
              style={{ paddingLeft: `${level * 12}px` }}
              className={`flex items-center gap-1.5 py-1 px-2 rounded-md ${
                hasChildren
                  ? "cursor-pointer hover:bg-[#EFE7DA] dark:hover:bg-[#292019] text-[#231B15] dark:text-[#FAF7F2] font-semibold"
                  : "text-[#5C4D3F] dark:text-[#C9B9A6]"
              }`}
            >
              {hasChildren ? (
                <>
                  {isOpen ? (
                    <ChevronDown className="w-3.5 h-3.5 text-[#8A7968]" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-[#8A7968]" />
                  )}
                  {isOpen ? (
                    <FolderOpen className="w-3.5 h-3.5 text-[#8C5E3C] dark:text-[#D6B892]" />
                  ) : (
                    <Folder className="w-3.5 h-3.5 text-[#8C5E3C] dark:text-[#D6B892]" />
                  )}
                </>
              ) : (
                <File className="w-3.5 h-3.5 text-[#8A7968] ml-4" />
              )}
              <span className="truncate">{node.name}</span>
              {node.value !== undefined && (
                <span className="text-[#8A7968] truncate">: {node.value}</span>
              )}
            </div>
            {hasChildren && isOpen && node.children && (
              <FileTree nodes={node.children} level={level + 1} />
            )}
          </li>
        );
      })}
    </ul>
  );
};

/* 14. Morph Toggle */
export const MorphToggle: React.FC<{
  checked: boolean;
  onChange: (next: boolean) => void;
  label?: string;
}> = ({ checked, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onChange(!checked)}
    className="inline-flex items-center gap-2 cursor-pointer"
  >
    <span
      className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center ${
        checked ? "bg-[#8C5E3C]" : "bg-[#D4C3AD] dark:bg-[#443629]"
      }`}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        className={`w-4 h-4 rounded-full bg-[#FAF7F2] shadow-sm ${
          checked ? "ml-auto" : "mr-auto"
        }`}
      />
    </span>
    {label && (
      <span className="text-xs font-medium text-[#4C4034] dark:text-[#E7DDD0]">
        {label}
      </span>
    )}
  </button>
);

/* 15. OTP Slots */
export const OtpSlots: React.FC<{
  length?: number;
  value: string;
  onChange: (next: string) => void;
}> = ({ length = 6, value, onChange }) => {
  const inputsRef = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, i) => value[i] || "");

  const updateDigit = (idx: number, char: string) => {
    const clean = char.replace(/\D/g, "").slice(-1);
    const nextArr = [...digits];
    nextArr[idx] = clean;
    onChange(nextArr.join(""));
    if (clean && idx < length - 1) {
      inputsRef.current[idx + 1]?.focus();
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      {digits.map((d, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputsRef.current[idx] = el;
          }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={d}
          aria-label={`Digit ${idx + 1}`}
          onChange={(e) => updateDigit(idx, e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !d && idx > 0) {
              inputsRef.current[idx - 1]?.focus();
            }
          }}
          className="w-9 h-10 text-center font-mono text-sm font-bold rounded-lg bg-[#F2EAE0] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#443629] text-[#231B15] dark:text-[#FAF7F2] focus:outline-none focus:ring-2 focus:ring-[#8C5E3C]"
        />
      ))}
    </div>
  );
};

/* 16. Pinned List */
export interface PinnedItem {
  id: string;
  title: string;
  subtitle?: string;
  pinned?: boolean;
}

export const PinnedList: React.FC<{
  items: PinnedItem[];
  onTogglePin: (id: string) => void;
  onSelect?: (id: string) => void;
}> = ({ items, onTogglePin, onSelect }) => {
  const sorted = [...items].sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)));

  return (
    <div className="space-y-2">
      <AnimatePresence>
        {sorted.map((item) => (
          <motion.div
            key={item.id}
            layout
            transition={{ type: "spring", stiffness: 360, damping: 28 }}
            className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#3A2D22]"
          >
            <button
              type="button"
              onClick={() => onSelect?.(item.id)}
              className="text-left min-w-0 flex-1 cursor-pointer"
            >
              <div className="text-xs font-semibold text-[#231B15] dark:text-[#FAF7F2] truncate">
                {item.title}
              </div>
              {item.subtitle && (
                <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786] truncate">
                  {item.subtitle}
                </div>
              )}
            </button>
            <button
              type="button"
              onClick={() => onTogglePin(item.id)}
              aria-label={item.pinned ? "Unpin" : "Pin"}
              className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                item.pinned
                  ? "bg-[#EFE3D2] text-[#754D30] border-[#D4C0A6] dark:bg-[#362A1F] dark:text-[#E5C6A0] dark:border-[#4A3B2D]"
                  : "text-[#8A7968] border-transparent hover:bg-[#EFE7DA] dark:hover:bg-[#292019]"
              }`}
            >
              <Pin className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

/* 17. Responsive Combobox */
export const ResponsiveCombobox: React.FC<{
  options: Array<{ value: string; label: string }>;
  value: string;
  placeholder?: string;
  onChange: (value: string) => void;
}> = ({ options, value, placeholder = "Select item...", onChange }) => {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const current = options.find((o) => o.value === value);
  const filtered = options.filter((o) =>
    o.label.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className="w-full px-3 py-1.5 text-xs font-medium bg-[#F2EAE0] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#443629] rounded-lg flex items-center justify-between gap-2 text-[#231B15] dark:text-[#FAF7F2] cursor-pointer"
      >
        <span className="truncate">{current ? current.label : placeholder}</span>
        <ChevronDown className="w-3.5 h-3.5 text-[#8A7968] shrink-0" />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="absolute left-0 right-0 mt-1 bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#443629] rounded-xl shadow-lg z-50 p-2 space-y-1.5 max-w-[calc(100vw-2rem)]"
          >
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter..."
              className="w-full px-2.5 py-1 text-xs bg-[#F2EAE0] dark:bg-[#292019] border border-[#DDD0BE] dark:border-[#443629] rounded-md focus:outline-none"
            />
            <div data-lenis-prevent className="max-h-40 overflow-y-auto overscroll-contain space-y-0.5">
              {filtered.length === 0 ? (
                <div className="text-[11px] text-[#8A7968] px-2 py-2">
                  No matching items
                </div>
              ) : (
                filtered.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 text-xs rounded-md cursor-pointer ${
                      opt.value === value
                        ? "bg-[#EFE3D2] dark:bg-[#362A1F] text-[#754D30] dark:text-[#E5C6A0] font-semibold"
                        : "hover:bg-[#F2EAE0] dark:hover:bg-[#292019]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* 18. Tweet Card */
export const TweetCard: React.FC<{
  author: string;
  handle: string;
  content: string;
  timestamp: string;
  className?: string;
}> = ({ author, handle, content, timestamp, className = "" }) => (
  <div
    className={`rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1E1813] p-4 space-y-2.5 ${className}`}
  >
    <div className="flex items-center justify-between gap-3">
      <div>
        <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">
          {author}
        </div>
        <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786]">{handle}</div>
      </div>
      <span className="text-[11px] font-mono text-[#8A7968]">{timestamp}</span>
    </div>
    <p className="text-xs text-[#4C4034] dark:text-[#D5C6B5] leading-relaxed">
      {content}
    </p>
  </div>
);
