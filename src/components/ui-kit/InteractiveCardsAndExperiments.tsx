import React, { useEffect, useId, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Folder,
  FolderOpen,
  Lock,
  MessageSquare,
  Music,
  Power,
  ShieldCheck,
  Star,
  Terminal,
  Unlock,
} from "lucide-react";
import { AnimatePresence, animate, motion, useReducedMotion } from "motion/react";

/* ==================== OTHERS & EXPERIMENTS ==================== */

/* 1. Animated Avatar Group */
export const AnimatedAvatarGroup: React.FC<{
  items: Array<{ initials: string; label: string; color?: string }>;
}> = ({ items }) => (
  <div className="flex -space-x-2">
    {items.map((item, idx) => (
      <motion.div
        key={idx}
        whileHover={{ y: -4, scale: 1.08, zIndex: 10 }}
        title={item.label}
        className={`w-8 h-8 rounded-full border-2 border-[#FAF7F2] dark:border-[#1B1510] flex items-center justify-center text-[11px] font-bold text-[#FAF7F2] shadow-sm ${
          item.color || "bg-[#3A2E24]"
        }`}
      >
        {item.initials}
      </motion.div>
    ))}
  </div>
);

/* 2. Product Card */
export const ProductCard: React.FC<{
  title: string;
  subtitle: string;
  price: string;
  actionLabel: string;
  onAction: () => void;
}> = ({ title, subtitle, price, actionLabel, onAction }) => (
  <div className="rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1E1813] p-5 flex flex-col justify-between gap-4">
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="text-sm font-bold text-[#231B15] dark:text-[#FAF7F2]">{title}</h4>
        <span className="text-sm font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
          {price}
        </span>
      </div>
      <p className="text-xs text-[#5C4D3F] dark:text-[#C9B9A6] mt-1">{subtitle}</p>
    </div>
    <button
      type="button"
      onClick={onAction}
      className="w-full py-2 text-xs font-semibold text-[#FAF7F2] bg-[#8C5E3C] hover:bg-[#754D30] rounded-lg cursor-pointer"
    >
      {actionLabel}
    </button>
  </div>
);

/* 3. Animated Tags */
export const AnimatedTags: React.FC<{
  tags: string[];
  activeTag?: string;
  onSelect?: (tag: string) => void;
}> = ({ tags, activeTag, onSelect }) => (
  <div className="flex flex-wrap gap-1.5">
    <AnimatePresence>
      {tags.map((tag) => {
        const active = tag === activeTag;
        return (
          <motion.button
            key={tag}
            layout
            initial={{ scale: 0.85, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.85, opacity: 0 }}
            type="button"
            onClick={() => onSelect?.(tag)}
            className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors cursor-pointer ${
              active
                ? "bg-[#8C5E3C] text-[#FAF7F2] border-[#8C5E3C]"
                : "bg-[#F2EAE0] dark:bg-[#292019] text-[#4C4034] dark:text-[#D5C6B5] border-[#DDD0BE] dark:border-[#443629]"
            }`}
          >
            {tag}
          </motion.button>
        );
      })}
    </AnimatePresence>
  </div>
);

/* 4. App Download Stack */
export const AppDownloadStack: React.FC<{
  platforms: Array<{ id: string; name: string; spec: string; onClick: () => void }>;
}> = ({ platforms }) => (
  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
    {platforms.map((p, idx) => (
      <motion.button
        key={p.id}
        type="button"
        whileHover={{ y: -3 }}
        transition={{ delay: idx * 0.02 }}
        onClick={p.onClick}
        className="text-left p-4 rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1E1813] hover:border-[#8C5E3C] transition-colors cursor-pointer"
      >
        <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">{p.name}</div>
        <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786] mt-1">{p.spec}</div>
      </motion.button>
    ))}
  </div>
);

/* 5. Apple Invites */
export const AppleInvites: React.FC<{
  title: string;
  subtitle: string;
  ctaLabel: string;
  onCta: () => void;
}> = ({ title, subtitle, ctaLabel, onCta }) => (
  <div className="rounded-2xl bg-gradient-to-br from-[#1B1510] via-[#2B2118] to-[#14100D] border border-[#4A3B2D] p-6 text-[#FAF7F2] flex flex-col justify-between gap-4">
    <div>
      <div className="text-xs font-mono text-[#D6B892]">Live Session Invite</div>
      <h4 className="text-lg font-bold mt-1">{title}</h4>
      <p className="text-xs text-[#D5C6B5] mt-1.5 leading-relaxed">{subtitle}</p>
    </div>
    <button
      type="button"
      onClick={onCta}
      className="self-start px-4 py-2 text-xs font-semibold bg-[#FAF7F2] text-[#231B15] rounded-lg hover:bg-[#EFE7DA] cursor-pointer"
    >
      {ctaLabel}
    </button>
  </div>
);

/* 6. Book */
export const Book: React.FC<{
  title: string;
  subtitle: string;
  pages: string[];
}> = ({ title, subtitle, pages }) => {
  const [opened, setOpened] = useState(false);
  return (
    <motion.div
      onClick={() => setOpened((p) => !p)}
      animate={{ rotateY: opened ? -4 : 0 }}
      className="rounded-xl border border-[#DDD0BE] dark:border-[#3E3125] bg-[#FAF7F2] dark:bg-[#1E1813] p-5 cursor-pointer space-y-3"
    >
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">{title}</div>
          <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786]">{subtitle}</div>
        </div>
        <span className="text-[11px] font-semibold text-[#8C5E3C] dark:text-[#D6B892]">
          {opened ? "Close" : "Open"}
        </span>
      </div>
      {opened && (
        <div className="pt-3 border-t border-[#E6DBCB] dark:border-[#34281E] space-y-1.5 text-xs text-[#5C4D3F] dark:text-[#C9B9A6]">
          {pages.map((p, i) => (
            <div key={i}>
              {i + 1}. {p}
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
};

/* 7. Contribution Graph (computed from actual user session counts) */
export const ContributionGraph: React.FC<{
  values: number[];
  title?: string;
}> = ({ values, title = "Session Activity" }) => {
  const padded = Array.from({ length: 28 }, (_, i) => values[i] || 0);
  return (
    <div className="rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1E1813] p-4 space-y-2.5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-[#231B15] dark:text-[#FAF7F2]">{title}</span>
        <span className="font-mono text-[#7A6A5B] dark:text-[#A89786] tabular-nums">
          {values.reduce((a, b) => a + b, 0)} sessions
        </span>
      </div>
      <div className="grid grid-cols-7 sm:grid-cols-14 gap-1.5">
        {padded.map((v, i) => (
          <div
            key={i}
            title={`${v} session(s)`}
            className={`h-4 rounded-sm ${
              v === 0
                ? "bg-[#EFE7DA] dark:bg-[#2C221A]"
                : v === 1
                ? "bg-emerald-300 dark:bg-emerald-700"
                : "bg-emerald-600 dark:bg-emerald-400"
            }`}
          />
        ))}
      </div>
    </div>
  );
};

/* 8. Cursor Follow */
export const CursorFollow: React.FC<{ enabled?: boolean }> = ({
  enabled = true,
}) => {
  const prefersReduced = useReducedMotion();
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const active = enabled && !prefersReduced;

  useEffect(() => {
    if (!active) return;
    const onMove = (e: MouseEvent) => setPos({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [active]);

  if (!active) return null;
  return (
    <div
      style={{ transform: `translate3d(${pos.x - 10}px, ${pos.y - 10}px, 0)` }}
      className="fixed top-0 left-0 w-5 h-5 rounded-full border border-[#8C5E3C]/60 bg-[#8C5E3C]/10 pointer-events-none z-50 transition-transform duration-75"
      aria-hidden="true"
    />
  );
};

/* 9. Dynamic Island */
export const DynamicIsland: React.FC<{
  status: string;
  detail?: string;
  active?: boolean;
}> = ({ status, detail, active = false }) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <motion.button
      type="button"
      layout
      onClick={() => setExpanded((p) => !p)}
      className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#1B1510] border border-[#4A3B2D] text-[#FAF7F2] text-xs shadow-md cursor-pointer"
    >
      <span
        className={`w-2 h-2 rounded-full ${
          active ? "bg-emerald-400 animate-pulse" : "bg-[#8A7968]"
        }`}
      />
      <span className="font-semibold">{status}</span>
      {expanded && detail && (
        <span className="text-[#C9B9A6] font-mono text-[11px]">· {detail}</span>
      )}
    </motion.button>
  );
};

/* 10. Expandable Cards */
export const ExpandableCards: React.FC<{
  cards: Array<{ id: string; title: string; subtitle: string; body: string }>;
}> = ({ cards }) => {
  const [openId, setOpenId] = useState<string | null>(cards[0]?.id || null);
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {cards.map((c) => {
        const isOpen = openId === c.id;
        return (
          <motion.button
            key={c.id}
            layout
            type="button"
            onClick={() => setOpenId(isOpen ? null : c.id)}
            className="text-left rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1E1813] p-4 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">
                {c.title}
              </div>
              <span className="text-[11px] text-[#8C5E3C] dark:text-[#D6B892]">
                {isOpen ? "Less" : "More"}
              </span>
            </div>
            <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786] mt-0.5">{c.subtitle}</div>
            {isOpen && (
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-xs text-[#5C4D3F] dark:text-[#C9B9A6] mt-2.5 leading-relaxed"
              >
                {c.body}
              </motion.p>
            )}
          </motion.button>
        );
      })}
    </div>
  );
};

/* 11. Exposure Slider */
export const ExposureSlider: React.FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (val: number) => void;
}> = ({ label, value, min = 0, max = 100, step = 1, onChange }) => (
  <label className="flex items-center gap-3 text-xs">
    <span className="text-[#7A6A5B] dark:text-[#A89786] font-medium whitespace-nowrap">{label}</span>
    <input
      type="range"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      className="flex-1 accent-[#8C5E3C] cursor-pointer"
    />
    <span className="font-mono text-[#4C4034] dark:text-[#E7DDD0] tabular-nums">
      {value}
    </span>
  </label>
);

/* 12. Figma Comment */
export const FigmaComment: React.FC<{
  author: string;
  note: string;
}> = ({ author, note }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="w-7 h-7 rounded-full rounded-bl-none bg-[#8C5E3C] text-[#FAF7F2] flex items-center justify-center shadow-md cursor-pointer"
        aria-label="Inspect note"
      >
        <MessageSquare className="w-3.5 h-3.5" />
      </button>
      {open && (
        <div className="absolute left-0 mt-2 w-56 p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#3E3125] shadow-xl z-30 text-xs">
          <div className="font-bold text-[#231B15] dark:text-[#FAF7F2]">{author}</div>
          <p className="text-[#5C4D3F] dark:text-[#C9B9A6] mt-1">{note}</p>
        </div>
      )}
    </div>
  );
};

/* 13. GitHub Stars Animation */
export const GitHubStarsAnimation: React.FC<{
  count: number;
  onStar?: () => void;
}> = ({ count, onStar }) => {
  const [starred, setStarred] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        setStarred((p) => !p);
        onStar?.();
      }}
      className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#DDD0BE] dark:border-[#443629] bg-[#FAF7F2] dark:bg-[#1E1813] cursor-pointer"
    >
      <Star
        className={`w-3.5 h-3.5 ${
          starred ? "fill-amber-400 text-amber-400" : "text-[#8A7968]"
        }`}
      />
      <span className="font-mono tabular-nums">
        {starred ? count + 1 : count}
      </span>
    </button>
  );
};

/* 14. Glow Hover Cards */
export const GlowHoverCards: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => {
  const [pos, setPos] = useState({ x: 0, y: 0, active: false });
  return (
    <div
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        setPos({ x: e.clientX - r.left, y: e.clientY - r.top, active: true });
      }}
      onMouseLeave={() => setPos((p) => ({ ...p, active: false }))}
      style={{
        backgroundImage: pos.active
          ? `radial-gradient(220px circle at ${pos.x}px ${pos.y}px, rgba(140,94,60,0.14), transparent 70%)`
          : undefined,
      }}
      className={`rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] transition-shadow ${className}`}
    >
      {children}
    </div>
  );
};

/* 15. Gooey Popover */
export const GooeyPopover: React.FC<{
  triggerLabel: string;
  children: React.ReactNode;
}> = ({ triggerLabel, children }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-[#DDD0BE] dark:border-[#443629] bg-[#FAF7F2] dark:bg-[#241C16] cursor-pointer"
      >
        {triggerLabel}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: -4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -4 }}
            className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#3E3125] shadow-xl z-50"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* 16. Grid Loader */
export const GridLoader: React.FC = () => {
  const prefersReduced = useReducedMotion();
  return (
    <div className="grid grid-cols-3 gap-1 w-7 h-7" aria-hidden="true">
      {Array.from({ length: 9 }).map((_, i) => (
        <motion.span
          key={i}
          animate={prefersReduced ? undefined : { opacity: [0.25, 1, 0.25] }}
          transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.08 }}
          className="rounded-xs bg-[#8C5E3C] dark:bg-[#D6B892]"
        />
      ))}
    </div>
  );
};

/* 17. Image Metadata Preview */
export const ImageMetadataPreview: React.FC<{
  src: string;
  title: string;
  meta: string;
}> = ({ src, title, meta }) => (
  <div className="group relative rounded-xl overflow-hidden border border-[#DDD0BE] dark:border-[#3A2D22]">
    <img
      src={src}
      alt={title}
      referrerPolicy="no-referrer"
      className="w-full h-36 object-cover"
    />
    <div className="px-3 py-2 bg-[#FAF7F2] dark:bg-[#1E1813] text-xs flex items-center justify-between gap-2">
      <span className="font-semibold text-[#231B15] dark:text-[#FAF7F2] truncate">{title}</span>
      <span className="font-mono text-[11px] text-[#7A6A5B] shrink-0">{meta}</span>
    </div>
  </div>
);

/* 18. Infinite Slider */
export const InfiniteSlider: React.FC<{
  items: string[];
  className?: string;
}> = ({ items, className = "" }) => (
  <div className={`overflow-hidden ${className}`}>
    <div className="flex w-max gap-8 animate-ivrqelo-marquee">
      {[...items, ...items].map((label, i) => (
        <span
          key={i}
          className="text-xs font-semibold text-[#5C4D3F] dark:text-[#C9B9A6] whitespace-nowrap"
        >
          {label}
        </span>
      ))}
    </div>
  </div>
);

/* 19. Interactive Image Selector */
export const InteractiveImageSelector: React.FC<{
  items: Array<{ id: string; label: string; src: string }>;
  selectedId: string;
  onSelect: (id: string) => void;
}> = ({ items, selectedId, onSelect }) => (
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
    {items.map((item) => (
      <button
        key={item.id}
        type="button"
        onClick={() => onSelect(item.id)}
        className={`relative rounded-xl overflow-hidden border-2 transition-colors cursor-pointer ${
          item.id === selectedId
            ? "border-[#8C5E3C]"
            : "border-[#DDD0BE] dark:border-[#3A2D22]"
        }`}
      >
        <img
          src={item.src}
          alt={item.label}
          referrerPolicy="no-referrer"
          className="w-full h-20 object-cover"
        />
        <div className="px-2 py-1 text-[11px] font-semibold bg-[#FAF7F2] dark:bg-[#1E1813] text-[#231B15] dark:text-[#FAF7F2] truncate">
          {item.label}
        </div>
      </button>
    ))}
  </div>
);

/* 20. Job Listing Component */
export const JobListingComponent: React.FC<{
  role: string;
  company: string;
  summary: string;
  isActive?: boolean;
  actions?: React.ReactNode;
}> = ({ role, company, summary, isActive = false, actions }) => (
  <div
    className={`rounded-xl border p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4 bg-[#FAF7F2] dark:bg-[#1E1813] ${
      isActive
        ? "border-[#8C5E3C]"
        : "border-[#DDD0BE] dark:border-[#3A2D22]"
    }`}
  >
    <div className="min-w-0 flex-1 space-y-1">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="font-bold text-[#231B15] dark:text-[#FAF7F2]">{role}</span>
        <span className="text-[#7A6A5B] dark:text-[#A89786]">· {company}</span>
      </div>
      <p className="text-xs text-[#5C4D3F] dark:text-[#C9B9A6] line-clamp-2 leading-relaxed">
        {summary}
      </p>
    </div>
    {actions && <div className="shrink-0">{actions}</div>}
  </div>
);

/* 21. Morph Surface */
export const MorphSurface: React.FC<{
  title: string;
  children: React.ReactNode;
}> = ({ title, children }) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <motion.div
      layout
      className="rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1E1813] p-4"
    >
      <button
        type="button"
        onClick={() => setExpanded((p) => !p)}
        className="w-full flex items-center justify-between text-xs font-bold text-[#231B15] dark:text-[#FAF7F2] cursor-pointer"
      >
        <span>{title}</span>
        <span className="text-[#8C5E3C] dark:text-[#D6B892]">{expanded ? "Minimize" : "Expand"}</span>
      </button>
      {expanded && <div className="pt-3">{children}</div>}
    </motion.div>
  );
};

/* 22. Number Flow */
export const NumberFlow: React.FC<{
  value: number;
  suffix?: string;
  className?: string;
}> = ({ value, suffix = "", className = "" }) => {
  const prefersReduced = useReducedMotion();
  const [displayed, setDisplayed] = useState<number>(value);
  const prevRef = useRef<number>(0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplayed(value);
      prevRef.current = value;
      return;
    }
    const fromVal = prevRef.current;
    const controls = animate(fromVal, value, {
      duration: 0.55,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => setDisplayed(Math.round(latest)),
    });
    prevRef.current = value;
    return () => controls.stop();
  }, [value, prefersReduced]);

  return (
    <span className={`inline-block tabular-nums ${className}`}>
      {displayed}
      {suffix}
    </span>
  );
};

/* 23. Photo Stack */
export const PhotoStack: React.FC<{
  images: Array<{ src: string; alt: string }>;
}> = ({ images }) => (
  <div className="flex items-center -space-x-6 py-2">
    {images.map((img, i) => (
      <motion.img
        key={i}
        src={img.src}
        alt={img.alt}
        referrerPolicy="no-referrer"
        whileHover={{ y: -6, rotate: 0, zIndex: 20 }}
        style={{ rotate: i % 2 === 0 ? -4 : 4 }}
        className="w-28 h-20 object-cover rounded-xl border-2 border-[#FAF7F2] dark:border-[#3E3125] shadow-md cursor-pointer"
      />
    ))}
  </div>
);

/* 24. Phototab */
export const Phototab: React.FC<{
  tabs: Array<{ id: string; label: string }>;
  activeId: string;
  onChange: (id: string) => void;
}> = ({ tabs, activeId, onChange }) => {
  const uid = useId();
  return (
    <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#EFE7DA] dark:bg-[#241C15] max-w-full">
      {tabs.map((tab) => {
        const active = tab.id === activeId;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className="relative px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer"
          >
            {active && (
              <motion.span
                layoutId={`phototab-bg-${uid}`}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                className="absolute inset-0 rounded-lg bg-[#FAF7F2] dark:bg-[#3A2D22] shadow-sm"
              />
            )}
            <span
              className={`relative z-10 ${
                active ? "text-[#231B15] dark:text-[#FAF7F2]" : "text-[#5C4D3F] dark:text-[#A89786]"
              }`}
            >
              {tab.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};

/* 25. Power Off Slide */
export const PowerOffSlide: React.FC<{
  label?: string;
  onConfirm: () => void;
}> = ({ label = "Slide or click to confirm reset", onConfirm }) => {
  const [armed, setArmed] = useState(false);
  return (
    <div className="inline-flex items-center gap-2 p-1 rounded-full bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900">
      <button
        type="button"
        onClick={() => {
          if (!armed) {
            setArmed(true);
            window.setTimeout(() => setArmed(false), 3200);
          } else {
            onConfirm();
            setArmed(false);
          }
        }}
        className="px-3.5 py-1.5 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
      >
        <Power className="w-3.5 h-3.5" />
        <span>{armed ? "Click again to confirm" : label}</span>
      </button>
    </div>
  );
};

/* 26. Price Flow */
export const PriceFlow: React.FC<{
  amount: string;
  period: string;
  dark?: boolean;
}> = ({ amount, period, dark = false }) => (
  <div className="flex items-baseline gap-1.5">
    <AnimatePresence mode="wait">
      <motion.span
        key={amount}
        initial={{ y: 8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: -8, opacity: 0 }}
        transition={{ duration: 0.18 }}
        className={`text-3xl font-bold tabular-nums ${
          dark ? "text-[#FAF7F2]" : "text-[#231B15] dark:text-[#FAF7F2]"
        }`}
      >
        {amount}
      </motion.span>
    </AnimatePresence>
    <span
      className={`text-xs ${
        dark ? "text-[#D5C6B5]" : "text-[#7A6A5B] dark:text-[#A89786]"
      }`}
    >
      {period}
    </span>
  </div>
);

/* 27. Reviews Carousel */
export const ReviewsCarousel: React.FC<{
  items: Array<{ author: string; role: string; quote: string }>;
}> = ({ items }) => {
  const [i, setI] = useState(0);
  if (items.length === 0) return null;
  const cur = items[i];
  return (
    <div className="rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1E1813] p-5 space-y-3">
      <p className="text-xs text-[#4C4034] dark:text-[#E7DDD0] leading-relaxed">
        “{cur.quote}”
      </p>
      <div className="flex items-center justify-between gap-2 text-xs">
        <div>
          <span className="font-bold text-[#231B15] dark:text-[#FAF7F2]">{cur.author}</span>
          <span className="text-[#7A6A5B] dark:text-[#A89786]"> · {cur.role}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setI((p) => (p - 1 + items.length) % items.length)}
            className="p-1 rounded border border-[#DDD0BE] dark:border-[#443629] cursor-pointer"
            aria-label="Prev"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setI((p) => (p + 1) % items.length)}
            className="p-1 rounded border border-[#DDD0BE] dark:border-[#443629] cursor-pointer"
            aria-label="Next"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};

/* 28. Rich Popover */
export const RichPopover: React.FC<{
  trigger: React.ReactNode;
  children: React.ReactNode;
}> = ({ trigger, children }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative inline-block">
      <div onClick={() => setOpen((p) => !p)}>{trigger}</div>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-72 max-w-[calc(100vw-2rem)] p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#3E3125] shadow-xl z-50"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* 29. Scrubber */
export const Scrubber: React.FC<{
  value: number;
  max: number;
  onChange: (next: number) => void;
}> = ({ value, max, onChange }) => (
  <div className="flex items-center gap-2.5 text-xs">
    <input
      type="range"
      min={0}
      max={Math.max(1, max)}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="flex-1 accent-[#8C5E3C] cursor-pointer"
    />
    <span className="font-mono text-[#7A6A5B] dark:text-[#A89786] tabular-nums">
      {value}/{max}
    </span>
  </div>
);

/* 30. Scrollable Card Stack */
export const ScrollableCardStack: React.FC<{
  cards: Array<{ id: string; title: string; body: string }>;
}> = ({ cards }) => (
  <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
    {cards.map((c) => (
      <div
        key={c.id}
        className="min-w-[240px] snap-start rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1E1813] p-4"
      >
        <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">{c.title}</div>
        <p className="text-xs text-[#5C4D3F] dark:text-[#C9B9A6] mt-1">{c.body}</p>
      </div>
    ))}
  </div>
);

/* 31. Social Selector */
export const SocialSelector: React.FC<{
  platforms: string[];
  selected: string;
  onSelect: (p: string) => void;
}> = ({ platforms, selected, onSelect }) => (
  <div className="inline-flex flex-wrap gap-1.5">
    {platforms.map((p) => (
      <button
        key={p}
        type="button"
        onClick={() => onSelect(p)}
        className={`px-2.5 py-1 text-xs font-medium rounded-md border cursor-pointer ${
          selected === p
            ? "bg-[#2C221B] text-[#FAF7F2] border-[#2C221B] dark:bg-[#8C5E3C] dark:border-[#8C5E3C]"
            : "bg-[#FAF7F2] dark:bg-[#241C16] text-[#5C4D3F] dark:text-[#C9B9A6] border-[#DDD0BE] dark:border-[#443629]"
        }`}
      >
        {p}
      </button>
    ))}
  </div>
);

/* 32. Switchboard Card */
export const SwitchboardCard: React.FC<{
  title: string;
  subtitle: string;
  enabled: boolean;
  onToggle: (next: boolean) => void;
}> = ({ title, subtitle, enabled, onToggle }) => (
  <div className="rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1E1813] p-4 flex items-center justify-between gap-4">
    <div>
      <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">{title}</div>
      <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786] mt-0.5">{subtitle}</div>
    </div>
    <button
      type="button"
      onClick={() => onToggle(!enabled)}
      className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
        enabled
          ? "bg-emerald-600 text-white"
          : "bg-[#EFE7DA] dark:bg-[#2C221A] text-[#5C4D3F] dark:text-[#C9B9A6]"
      }`}
    >
      {enabled ? "On" : "Off"}
    </button>
  </div>
);

/* 33. User Account Avatar */
export const UserAccountAvatar: React.FC<{
  name: string;
  email?: string;
  onClick?: () => void;
}> = ({ name, email, onClick }) => {
  const initials = (name.trim() || "U")
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-center gap-2.5 text-left hover:bg-[#EFE7DA] dark:hover:bg-[#292019] px-2 py-1.5 rounded-lg transition-colors cursor-pointer"
    >
      <div className="w-8 h-8 rounded-full bg-[#2C221B] dark:bg-[#8C5E3C] text-[#FAF7F2] text-xs font-bold flex items-center justify-center shrink-0">
        {initials}
      </div>
      <div className="min-w-0">
        <div className="text-xs font-semibold text-[#231B15] dark:text-[#FAF7F2] truncate">
          {name.trim() || "Workspace Profile"}
        </div>
        {email !== undefined && (
          <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786] truncate">
            {email.trim() || "Configure account settings"}
          </div>
        )}
      </div>
    </button>
  );
};

/* 34. Card Swipe Deck */
export const CardSwipeDeck: React.FC<{
  cards: Array<{ id: string; title: string; detail: string }>;
}> = ({ cards }) => {
  const [index, setIndex] = useState(0);
  if (cards.length === 0) return null;
  const cur = cards[index % cards.length];

  return (
    <motion.div
      key={cur.id}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      onDragEnd={(_, info) => {
        if (Math.abs(info.offset.x) > 40) {
          setIndex((p) => (p + 1) % cards.length);
        }
      }}
      onClick={() => setIndex((p) => (p + 1) % cards.length)}
      className="rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1E1813] p-4 cursor-grab active:cursor-grabbing select-none"
    >
      <div className="flex items-center justify-between text-[11px] font-mono text-[#8A7968] mb-1">
        <span>Drag or click to cycle</span>
        <span>
          {(index % cards.length) + 1}/{cards.length}
        </span>
      </div>
      <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">{cur.title}</div>
      <div className="text-xs text-[#5C4D3F] dark:text-[#C9B9A6] mt-1">{cur.detail}</div>
    </motion.div>
  );
};

/* 35. Emoji Reaction */
export const EmojiReaction: React.FC<{
  onReact?: (label: string) => void;
}> = ({ onReact }) => {
  const [picked, setPicked] = useState<string | null>(null);
  const options = ["Sharp", "Clear", "Too Long", "Needs Metrics"];
  return (
    <div className="inline-flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => {
            setPicked(o);
            onReact?.(o);
          }}
          className={`px-2.5 py-1 text-[11px] font-medium rounded-md border cursor-pointer ${
            picked === o
              ? "bg-[#8C5E3C] text-[#FAF7F2] border-[#8C5E3C]"
              : "bg-[#F2EAE0] dark:bg-[#292019] text-[#4C4034] dark:text-[#D5C6B5] border-[#DDD0BE] dark:border-[#443629]"
          }`}
        >
          {o}
        </button>
      ))}
    </div>
  );
};

/* 36. Folder Reveal */
export const FolderReveal: React.FC<{
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}> = ({ title, subtitle, children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1E1813] overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#F2EAE0] dark:hover:bg-[#292019]"
      >
        <div className="flex items-center gap-2.5">
          {open ? (
            <FolderOpen className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />
          ) : (
            <Folder className="w-4 h-4 text-[#8C5E3C] dark:text-[#D6B892]" />
          )}
          <div>
            <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">{title}</div>
            {subtitle && <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786]">{subtitle}</div>}
          </div>
        </div>
        <span className="text-xs font-medium text-[#8C5E3C] dark:text-[#D6B892]">{open ? "Hide" : "Open"}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden px-4 pb-4 pt-2 border-t border-[#E6DBCB] dark:border-[#34281E]"
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* 37. Inline Testimonials */
export const InlineTestimonials: React.FC<{
  items: Array<{ name: string; title: string; quote: string }>;
}> = ({ items }) => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
    {items.map((t, i) => (
      <div
        key={i}
        className="rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1E1813] p-4 space-y-2"
      >
        <p className="text-xs text-[#4C4034] dark:text-[#D5C6B5] leading-relaxed">
          “{t.quote}”
        </p>
        <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786]">
          <strong className="text-[#231B15] dark:text-[#FAF7F2]">{t.name}</strong> · {t.title}
        </div>
      </div>
    ))}
  </div>
);

/* 38. Mac Terminal */
export const MacTerminal: React.FC<{
  title?: string;
  lines: string[];
}> = ({ title = "ivrqelo-runtime.json", lines }) => (
  <div className="rounded-xl bg-[#1B1510] border border-[#3E3125] overflow-hidden shadow-lg">
    <div className="px-3.5 py-2 bg-[#241C15] border-b border-[#3A2D22] flex items-center justify-between">
      <div className="flex items-center gap-1.5">
        <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
        <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
        <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
      </div>
      <span className="text-[11px] font-mono text-[#A89786] inline-flex items-center gap-1">
        <Terminal className="w-3 h-3" /> {title}
      </span>
    </div>
    <pre className="p-4 text-[11px] font-mono text-[#E7DDD0] overflow-x-auto leading-relaxed">
      {lines.join("\n")}
    </pre>
  </div>
);

/* 39. Music Toggle */
export const MusicToggle: React.FC<{
  active: boolean;
  onToggle: () => void;
  label?: string;
}> = ({ active, onToggle, label = "Audio Feedback" }) => (
  <button
    type="button"
    onClick={onToggle}
    className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
      active
        ? "bg-[#8C5E3C] text-[#FAF7F2] border-[#8C5E3C]"
        : "bg-[#FAF7F2] dark:bg-[#241C16] text-[#4C4034] dark:text-[#E7DDD0] border-[#DDD0BE] dark:border-[#443629]"
    }`}
  >
    <Music className="w-3.5 h-3.5" />
    <span>{label}</span>
  </button>
);

/* 40. Social Hover Card */
export const SocialHoverCard: React.FC<{
  label: string;
  title: string;
  description: string;
}> = ({ label, title, description }) => {
  const [open, setOpen] = useState(false);
  return (
    <div
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      className="relative inline-block"
    >
      <span className="underline decoration-dotted text-xs font-semibold text-[#8C5E3C] dark:text-[#D6B892] cursor-pointer">
        {label}
      </span>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 4 }}
            className="absolute left-0 top-full mt-1.5 w-60 max-w-[calc(100vw-2rem)] p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#3E3125] shadow-xl z-50 text-xs"
          >
            <div className="font-bold text-[#231B15] dark:text-[#FAF7F2]">{title}</div>
            <p className="text-[#5C4D3F] dark:text-[#C9B9A6] mt-1">{description}</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* 41. Swap Panel */
export const SwapPanel: React.FC<{
  panelKey: string | number;
  children: React.ReactNode;
}> = ({ panelKey, children }) => (
  <AnimatePresence mode="wait">
    <motion.div
      key={String(panelKey)}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  </AnimatePresence>
);

/* 42. Unlock Face ID */
export const UnlockFaceId: React.FC<{
  unlocked: boolean;
  onToggle: () => void;
  label?: string;
}> = ({ unlocked, onToggle, label = "Local Privacy Lock" }) => (
  <button
    type="button"
    onClick={onToggle}
    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
      unlocked
        ? "bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800"
        : "bg-[#FAF7F2] dark:bg-[#241C16] text-[#231B15] dark:text-[#FAF7F2] border-[#DDD0BE] dark:border-[#443629]"
    }`}
  >
    {unlocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
    <span>{unlocked ? `${label}: Unlocked` : `${label}: Locked`}</span>
  </button>
);

/* 43. Wallet Card */
export const WalletCard: React.FC<{
  title: string;
  balance: string;
  tier: string;
}> = ({ title, balance, tier }) => (
  <div className="rounded-2xl bg-gradient-to-br from-[#1B1510] via-[#2B2118] to-[#3B2C1F] border border-[#5A4430] p-5 text-[#FAF7F2] space-y-4 shadow-lg">
    <div className="flex items-center justify-between text-xs">
      <span className="font-semibold text-[#E5C6A0]">{title}</span>
      <ShieldCheck className="w-4 h-4 text-emerald-400" />
    </div>
    <div>
      <div className="text-[11px] text-[#A89786]">Available Credits</div>
      <div className="text-2xl font-bold font-mono tabular-nums text-emerald-300">
        {balance}
      </div>
    </div>
    <div className="text-xs text-[#D5C6B5] flex items-center gap-1.5">
      <Check className="w-3.5 h-3.5 text-emerald-400" />
      <span>{tier}</span>
    </div>
  </div>
);

/* ==================== EXPERIMENTS ==================== */

/* 44. Breakable Vinyl */
export const BreakableVinyl: React.FC<{ label?: string }> = ({
  label = "Ivrqelo Sound",
}) => {
  const prefersReduced = useReducedMotion();
  const [cracked, setCracked] = useState(false);
  return (
    <button
      type="button"
      onClick={() => setCracked((p) => !p)}
      className="group relative w-24 h-24 rounded-full bg-[#1B1510] border-2 border-[#4A3B2D] flex items-center justify-center cursor-pointer overflow-hidden shadow-lg"
      title="Click to split/reset vinyl"
    >
      <motion.div
        animate={
          prefersReduced
            ? { rotate: cracked ? 18 : 0 }
            : { rotate: cracked ? 18 : 360, x: cracked ? -4 : 0 }
        }
        transition={
          cracked || prefersReduced
            ? { duration: 0.25 }
            : { repeat: Infinity, duration: 8, ease: "linear" }
        }
        className="w-20 h-20 rounded-full border border-white/15 flex items-center justify-center bg-[repeating-radial-gradient(circle,#292019,#292019_3px,#16110D_4px)]"
      >
        <div className="px-2 py-0.5 rounded-full bg-[#8C5E3C] text-[#FAF7F2] text-[9px] font-bold">
          {cracked ? "Split" : label}
        </div>
      </motion.div>
    </button>
  );
};

/* 45. Peelable Sticker */
export const PeelableSticker: React.FC<{
  label?: string;
  revealedLabel?: string;
}> = ({ label = "$0 Unlimited", revealedLabel = "All Pro Unlocked" }) => {
  const prefersReduced = useReducedMotion();
  const [peeled, setPeeled] = useState(false);
  return (
    <motion.button
      type="button"
      whileHover={prefersReduced ? undefined : { scale: 1.03, rotate: -1 }}
      whileTap={prefersReduced ? undefined : { scale: 0.96 }}
      onClick={() => setPeeled((p) => !p)}
      className="relative px-4 py-2 pr-6 rounded-xl bg-gradient-to-br from-[#8C5E3C] to-[#A6754B] text-[#FAF7F2] text-xs font-bold shadow-md cursor-pointer overflow-hidden"
    >
      <motion.span
        key={peeled ? "peeled" : "base"}
        initial={prefersReduced ? false : { y: 4, opacity: 0.5 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.18 }}
        className="inline-block"
      >
        {peeled ? revealedLabel : label}
      </motion.span>
      <motion.span
        aria-hidden="true"
        animate={{
          width: peeled ? 18 : 12,
          height: peeled ? 18 : 12,
        }}
        transition={{ type: "spring", stiffness: 360, damping: 24 }}
        className="absolute top-0 right-0 bg-[#FAF7F2]/40 rounded-bl-lg shadow-sm"
      />
    </motion.button>
  );
};
