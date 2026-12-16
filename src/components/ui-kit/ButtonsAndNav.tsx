import React, { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Copy, Moon, Sun } from "lucide-react";
import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "motion/react";

/* ==================== BUTTONS ==================== */

/* 1. Button Copy */
export const ButtonCopy: React.FC<{
  value: string;
  label?: string;
  copiedLabel?: string;
  className?: string;
}> = ({
  value,
  label = "Copy",
  copiedLabel = "Copied",
  className = "",
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
        copied
          ? "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700"
          : "bg-[#FAF7F2] text-[#5C4D3F] border-[#D4C3AD] hover:bg-[#EFE7DA] dark:bg-[#231B15] dark:text-[#F5EFE6] dark:border-[#3D3025] dark:hover:bg-[#2D231B]"
      } ${className}`}
    >
      <AnimatePresence mode="wait">
        <motion.span
          key={copied ? "check" : "copy"}
          initial={{ scale: 0.7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.7, opacity: 0 }}
          transition={{ duration: 0.14 }}
          className="inline-flex"
        >
          {copied ? (
            <Check className="w-3.5 h-3.5" />
          ) : (
            <Copy className="w-3.5 h-3.5" />
          )}
        </motion.span>
      </AnimatePresence>
      <span>{copied ? copiedLabel : label}</span>
    </button>
  );
};

/* 2. Clip Corners Button */
export const ClipCornersButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    children: React.ReactNode;
  }
> = ({ children, className = "", ...rest }) => {
  const prefersReduced = useReducedMotion();
  return (
    <motion.button
      type="button"
      whileHover={prefersReduced ? undefined : { y: -1, scale: 1.015 }}
      whileTap={prefersReduced ? undefined : { scale: 0.975 }}
      transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
      {...(rest as Record<string, unknown>)}
      style={{
        clipPath:
          "polygon(10px 0, 100% 0, 100% calc(100% - 10px), calc(100% - 10px) 100%, 0 100%, 0 10px)",
      }}
      className={`px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#2C221B] hover:bg-[#8C5E3C] transition-colors cursor-pointer whitespace-nowrap ${className}`}
    >
      {children}
    </motion.button>
  );
};

/* 3. Dot Morph Button */
export const DotMorphButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    children: React.ReactNode;
  }
> = ({ children, className = "", ...rest }) => (
  <button
    type="button"
    {...rest}
    className={`group relative inline-flex items-center gap-2.5 px-5 py-2.5 text-xs font-semibold text-[#FAF7F2] bg-[#2C221B] dark:bg-[#8C5E3C] rounded-lg overflow-hidden transition-colors hover:bg-[#8C5E3C] dark:hover:bg-[#754D30] cursor-pointer whitespace-nowrap ${className}`}
  >
    <span className="w-2 h-2 rounded-full bg-[#D6B892] dark:bg-[#FAF7F2] transition-transform duration-300 group-hover:scale-[1.45]" />
    <span>{children}</span>
  </button>
);

/* 4. Magnetic Button */
export const MagneticButton: React.FC<
  React.ButtonHTMLAttributes<HTMLButtonElement> & {
    children: React.ReactNode;
    strength?: number;
  }
> = ({ children, strength = 0.25, className = "", ...rest }) => {
  const ref = useRef<HTMLButtonElement | null>(null);
  const prefersReduced = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 300, damping: 20 });
  const springY = useSpring(y, { stiffness: 300, damping: 20 });

  const handleMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (prefersReduced) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    x.set((e.clientX - (rect.left + rect.width / 2)) * strength);
    y.set((e.clientY - (rect.top + rect.height / 2)) * strength);
  };

  return (
    <motion.button
      ref={ref}
      type="button"
      style={prefersReduced ? undefined : { x: springX, y: springY }}
      onMouseMove={handleMove}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
      whileHover={prefersReduced ? undefined : { scale: 1.02 }}
      whileTap={prefersReduced ? undefined : { scale: 0.97 }}
      {...(rest as Record<string, unknown>)}
      className={className}
    >
      {children}
    </motion.button>
  );
};

/* ==================== NAVIGATION ==================== */

export interface DockItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  active?: boolean;
  onClick: () => void;
}

/* 5. Dock */
export const Dock: React.FC<{
  items: DockItem[];
  className?: string;
}> = ({ items, className = "" }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const prefersReduced = useReducedMotion();
  const dockId = useId();

  return (
    <nav
      aria-label="Quick workspace dock"
      className={`inline-flex items-end gap-1.5 px-3 py-2 rounded-2xl bg-[#FAF7F2]/95 dark:bg-[#1E1813]/95 border border-[#DDD0BE] dark:border-[#3D3025] shadow-lg backdrop-blur-md ${className}`}
    >
      {items.map((item, idx) => {
        const dist = hoveredIdx === null ? 99 : Math.abs(hoveredIdx - idx);
        const scale = prefersReduced ? 1 : dist === 0 ? 1.2 : dist === 1 ? 1.08 : 1;
        const showTooltip = hoveredIdx === idx;
        return (
          <div key={item.id} className="relative flex flex-col items-center">
            <AnimatePresence>
              {showTooltip && (
                <motion.span
                  initial={{ opacity: 0, y: 4, scale: 0.92 }}
                  animate={{ opacity: 1, y: -4, scale: 1 }}
                  exit={{ opacity: 0, y: 2, scale: 0.94 }}
                  transition={{ duration: 0.14 }}
                  className="pointer-events-none absolute -top-8 whitespace-nowrap px-2 py-0.5 rounded-md bg-[#231B15] dark:bg-[#3A2D22] text-[#FAF7F2] text-[10px] font-semibold shadow-md border border-white/10"
                >
                  {item.label}
                </motion.span>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              onClick={item.onClick}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onFocus={() => setHoveredIdx(idx)}
              onBlur={() => setHoveredIdx(null)}
              animate={prefersReduced ? undefined : { scale, y: dist === 0 ? -4 : 0 }}
              whileTap={prefersReduced ? undefined : { scale: 0.94 }}
              transition={{ type: "spring", stiffness: 380, damping: 24 }}
              title={item.label}
              aria-label={item.label}
              aria-current={item.active ? "page" : undefined}
              className={`relative p-2.5 rounded-xl border transition-colors cursor-pointer ${
                item.active
                  ? "bg-[#8C5E3C] text-[#FAF7F2] border-[#8C5E3C] shadow-sm"
                  : "bg-[#EFE7DA] dark:bg-[#292019] text-[#5C4D3F] dark:text-[#D5C6B5] border-[#D4C3AD] dark:border-[#3D3025] hover:text-[#8C5E3C] dark:hover:text-[#FAF7F2]"
              }`}
            >
              {item.icon}
            </motion.button>

            {item.active && (
              <motion.span
                layoutId={`dock-active-dot-${dockId}`}
                transition={{ type: "spring", stiffness: 420, damping: 30 }}
                className="mt-1 w-1.5 h-1.5 rounded-full bg-[#8C5E3C] dark:bg-[#D6B892]"
              />
            )}
          </div>
        );
      })}
    </nav>
  );
};

/* 6. Expandable Navbar */
export const ExpandableNavbar: React.FC<{
  items: Array<{
    id: string;
    label: string;
    summary: string;
    onAction: () => void;
  }>;
  className?: string;
}> = ({ items, className = "" }) => {
  const [activeId, setActiveId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const current = items.find((i) => i.id === activeId);

  useEffect(() => {
    if (!activeId) return;
    const onDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveId(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveId(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [activeId]);

  return (
    <div
      ref={containerRef}
      onMouseLeave={() => setActiveId(null)}
      className={`relative inline-block max-w-full ${className}`}
    >
      <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#3D3025] max-w-full">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onMouseEnter={() => setActiveId(item.id)}
            onClick={() => {
              if (activeId === item.id) item.onAction();
              else setActiveId(item.id);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg inline-flex items-center gap-1 cursor-pointer transition-colors ${
              activeId === item.id
                ? "bg-[#EFE7DA] dark:bg-[#33271E] text-[#231B15] dark:text-[#FAF7F2]"
                : "text-[#5C4D3F] dark:text-[#CFC0AA] hover:text-[#231B15] dark:hover:text-[#FAF7F2]"
            }`}
          >
            <span>{item.label}</span>
            <ChevronDown
              className={`w-3 h-3 transition-transform ${
                activeId === item.id ? "rotate-180" : ""
              }`}
            />
          </button>
        ))}
      </div>

      <AnimatePresence>
        {current && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.16 }}
            className="absolute left-0 top-full mt-2 w-72 max-w-[calc(100vw-2rem)] p-3.5 rounded-xl bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#3D3025] shadow-xl z-50"
          >
            <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">
              {current.label}
            </div>
            <p className="text-xs text-[#5C4D3F] dark:text-[#D5C6B5] mt-1 leading-relaxed">
              {current.summary}
            </p>
            <button
              type="button"
              onClick={current.onAction}
              className="mt-2 text-xs font-semibold text-[#8C5E3C] dark:text-[#D6B892] hover:underline cursor-pointer"
            >
              Open {current.label} →
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* 7. Floating Navbar */
export const FloatingNavbar: React.FC<{
  brand: React.ReactNode;
  links: Array<{ id: string; label: string; active?: boolean; onClick: () => void }>;
  cta?: React.ReactNode;
  rightSlot?: React.ReactNode;
}> = ({ brand, links, cta, rightSlot }) => {
  const [scrolled, setScrolled] = useState(false);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const prefersReduced = useReducedMotion();
  const navId = useId();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 28);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.header
      initial={prefersReduced ? false : { opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      className={`sticky top-0 z-40 transition-all duration-200 ${
        scrolled
          ? "bg-[#FAF7F2]/94 dark:bg-[#1B1510]/94 backdrop-blur-md border-b border-[#DDD0BE] dark:border-[#3A2D22] shadow-sm"
          : "bg-[#F6F1E9]/95 dark:bg-[#14100D]/95 backdrop-blur border-b border-[#DDD0BE] dark:border-[#3A2D22]"
      }`}
    >
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <div className="shrink-0">{brand}</div>
        <nav
          aria-label="Primary sections"
          onMouseLeave={() => setHoveredId(null)}
          className="hidden md:flex items-center gap-2 text-sm font-medium text-[#5C4D3F] dark:text-[#CFC0AA]"
        >
          {links.map((l) => {
            const isHighlighted = hoveredId ? hoveredId === l.id : Boolean(l.active);
            return (
              <button
                key={l.id}
                type="button"
                onMouseEnter={() => setHoveredId(l.id)}
                onClick={l.onClick}
                className={`relative px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  l.active
                    ? "text-[#8C5E3C] dark:text-[#D6B892] font-semibold"
                    : "hover:text-[#231B15] dark:hover:text-[#FAF7F2]"
                }`}
              >
                {isHighlighted && (
                  <motion.span
                    layoutId={`floating-nav-pill-${navId}`}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-lg bg-[#EFE7DA]/85 dark:bg-[#292019]/85 -z-10"
                  />
                )}
                <span>{l.label}</span>
                {l.active && (
                  <motion.span
                    layoutId={`floating-nav-underline-${navId}`}
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute left-3 right-3 -bottom-0.5 h-0.5 rounded-full bg-[#8C5E3C] dark:bg-[#D6B892]"
                  />
                )}
              </button>
            );
          })}
        </nav>
        <div className="flex items-center gap-2.5 shrink-0">
          {rightSlot}
          {cta}
        </div>
      </div>
    </motion.header>
  );
};

/* 8. Morph Icon */
export const MorphIcon: React.FC<{
  active: boolean;
  iconA: React.ReactNode;
  iconB: React.ReactNode;
  className?: string;
}> = ({ active, iconA, iconB, className = "" }) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return (
      <span className={`inline-flex items-center justify-center ${className}`}>
        {active ? iconB : iconA}
      </span>
    );
  }
  return (
    <span className={`inline-flex items-center justify-center ${className}`}>
      <AnimatePresence mode="wait">
        <motion.span
          key={active ? "b" : "a"}
          initial={{ rotate: -45, scale: 0.7, opacity: 0 }}
          animate={{ rotate: 0, scale: 1, opacity: 1 }}
          exit={{ rotate: 45, scale: 0.7, opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="inline-flex"
        >
          {active ? iconB : iconA}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

/* 9. Theme Toggle (synced with document.documentElement.classList) */
export const ThemeToggle: React.FC<{
  dark: boolean;
  onToggle: (nextDark: boolean) => void;
  className?: string;
}> = ({ dark, onToggle, className = "" }) => (
  <button
    type="button"
    onClick={() => onToggle(!dark)}
    aria-label={dark ? "Switch to light theme" : "Switch to dark theme"}
    title={dark ? "Switch to Light Mode" : "Switch to Dark Mode"}
    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#D4C3AD] dark:border-[#3D3025] bg-[#F2EAE0] dark:bg-[#292019] text-[#231B15] dark:text-[#F5EFE6] hover:bg-[#E7DAC9] dark:hover:bg-[#35291F] inline-flex items-center gap-1.5 cursor-pointer transition-colors ${className}`}
  >
    <MorphIcon
      active={dark}
      iconA={<Moon className="w-3.5 h-3.5 text-[#6D5D4E]" />}
      iconB={<Sun className="w-3.5 h-3.5 text-amber-400" />}
    />
    <span className="hidden sm:inline">{dark ? "Dark" : "Light"}</span>
  </button>
);

/* 10. Breakpoint Indicator */
export const BreakpointIndicator: React.FC<{ className?: string }> = ({
  className = "",
}) => {
  const [bp, setBp] = useState("lg");

  useEffect(() => {
    const update = () => {
      const w = window.innerWidth;
      if (w < 640) setBp("xs");
      else if (w < 768) setBp("sm");
      else if (w < 1024) setBp("md");
      else if (w < 1280) setBp("lg");
      else if (w < 1536) setBp("xl");
      else setBp("2xl");
    };
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-mono font-semibold bg-[#EFE7DA] dark:bg-[#292019] text-[#5C4D3F] dark:text-[#DECDB8] border border-[#D4C3AD] dark:border-[#3D3025] tabular-nums ${className}`}
    >
      {bp}
    </span>
  );
};
