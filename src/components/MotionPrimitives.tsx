import React, { useEffect, useId, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

export function scrollToSectionId(id: string): void {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
}

interface RevealSectionProps {
  id?: string;
  className?: string;
  delay?: number;
  children: React.ReactNode;
}

export const RevealSection: React.FC<RevealSectionProps> = ({
  id,
  className = "",
  delay = 0,
  children,
}) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <section id={id} className={`scroll-mt-20 ${className}`}>
        {children}
      </section>
    );
  }

  return (
    <motion.section
      id={id}
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.08 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={`scroll-mt-20 ${className}`}
    >
      {children}
    </motion.section>
  );
};

interface RevealCardProps {
  className?: string;
  delay?: number;
  children: React.ReactNode;
}

export const RevealCard: React.FC<RevealCardProps> = ({
  className = "",
  delay = 0,
  children,
}) => {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.38, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

interface AccordionCardProps {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  defaultOpen?: boolean;
  expanded?: boolean;
  onToggle?: (next: boolean) => void;
  variant?: "light" | "dark";
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
}

export const AccordionCard: React.FC<AccordionCardProps> = ({
  title,
  subtitle,
  icon,
  headerRight,
  defaultOpen = false,
  expanded,
  onToggle,
  variant = "light",
  className = "",
  bodyClassName = "",
  children,
}) => {
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  const prefersReduced = useReducedMotion();
  const baseId = useId();
  const headerId = `${baseId}-header`;
  const panelId = `${baseId}-panel`;

  const isControlled = expanded !== undefined;
  const isOpen = isControlled ? expanded : internalOpen;
  const [overflowVisible, setOverflowVisible] = useState(isOpen);

  useEffect(() => {
    if (!isOpen) {
      setOverflowVisible(false);
    } else if (prefersReduced) {
      setOverflowVisible(true);
    }
  }, [isOpen, prefersReduced]);

  const handleToggle = () => {
    const next = !isOpen;
    if (!next) setOverflowVisible(false);
    if (!isControlled) {
      setInternalOpen(next);
    }
    onToggle?.(next);
  };

  const containerStyle =
    variant === "dark"
      ? `rounded-xl border transition-colors ${
          isOpen
            ? "bg-[#221A14] border-[#C89F72]/45 shadow-lg"
            : "bg-[#1B1510] border-[#3E3125] hover:border-[#5C4938]"
        }`
      : `rounded-xl border bg-[#FAF7F2] dark:bg-[#1B1510] transition-colors ${
          isOpen
            ? "border-[#C8B8A2] dark:border-[#5C4938] shadow-sm"
            : "border-[#DDD0BE] dark:border-[#3E3125] hover:border-[#C8B8A2] dark:hover:border-[#534233]"
        }`;

  const buttonHover =
    variant === "dark"
      ? "hover:bg-white/[0.03] focus-visible:ring-[#C89F72]"
      : "hover:bg-[#F2EAE0]/70 dark:hover:bg-white/[0.03] focus-visible:ring-[#8C5E3C]";

  const dividerColor =
    variant === "dark"
      ? "border-[#382C21]"
      : "border-[#EAE0D2] dark:border-[#382C21]";

  return (
    <div
      className={`${containerStyle} ${
        overflowVisible && isOpen ? "overflow-visible" : "overflow-hidden"
      } ${className}`}
    >
      <div className="flex flex-wrap sm:flex-nowrap items-stretch justify-between gap-2">
        <button
          id={headerId}
          type="button"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={handleToggle}
          className={`flex-1 min-w-0 text-left px-4 sm:px-5 py-4 flex items-center justify-between gap-3 sm:gap-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset cursor-pointer ${buttonHover}`}
        >
          <div className="flex items-start gap-3 min-w-0 flex-1">
            {icon && <div className="mt-0.5 shrink-0">{icon}</div>}
            <div className="min-w-0 flex-1">
              <div
                className={`text-sm font-bold leading-snug ${
                  variant === "dark"
                    ? "text-[#FAF7F2]"
                    : "text-[#231B15] dark:text-[#FAF7F2]"
                }`}
              >
                {title}
              </div>
              {subtitle && (
                <div
                  className={`text-xs mt-0.5 leading-relaxed ${
                    variant === "dark"
                      ? "text-[#A89786]"
                      : "text-[#7A6A5B] dark:text-[#A89786]"
                  }`}
                >
                  {subtitle}
                </div>
              )}
            </div>
          </div>

          <span
            aria-hidden="true"
            className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border shrink-0 transition-transform duration-200 ${
              variant === "dark"
                ? "border-[#4A3B2D] bg-[#261E17] text-[#D5C6B5]"
                : "border-[#DDD0BE] dark:border-[#4A3B2D] bg-[#F2EAE0] dark:bg-[#261E17] text-[#5C4D3F] dark:text-[#D5C6B5]"
            } ${isOpen ? "rotate-180" : "rotate-0"}`}
          >
            <ChevronDown className="w-4 h-4" />
          </span>
        </button>

        {headerRight && (
          <div
            className="pr-4 pl-4 pb-3 sm:py-0 sm:pl-0 flex items-center shrink-0 flex-wrap gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            {headerRight}
          </div>
        )}
      </div>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={headerId}
            initial={prefersReduced ? false : { height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={prefersReduced ? undefined : { height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onAnimationStart={() => {
              if (!isOpen) setOverflowVisible(false);
            }}
            onAnimationComplete={() => {
              if (isOpen) setOverflowVisible(true);
            }}
            className={
              overflowVisible && isOpen ? "overflow-visible" : "overflow-hidden"
            }
          >
            <div
              className={`px-4 sm:px-5 pb-5 pt-3 border-t ${dividerColor} ${bodyClassName}`}
            >
              {children}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

interface SectionDividerTriggerProps {
  targetId: string;
  label: string;
  direction?: "down" | "up";
  dark?: boolean;
}

export const SectionDividerTrigger: React.FC<SectionDividerTriggerProps> = ({
  targetId,
  label,
  direction = "down",
  dark = false,
}) => {
  const Icon = direction === "up" ? ArrowUp : ArrowDown;
  return (
    <div className="flex items-center gap-4 pt-8">
      <div
        className={`h-px flex-1 ${
          dark ? "bg-[#382C21]" : "bg-[#DDD0BE] dark:bg-[#382C21]"
        }`}
        aria-hidden="true"
      />
      <button
        type="button"
        onClick={() => scrollToSectionId(targetId)}
        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 whitespace-nowrap cursor-pointer ${
          dark
            ? "bg-[#221A14] border-[#4A3B2D] text-[#D5C6B5] hover:text-[#FAF7F2] hover:border-[#C89F72]/50 focus-visible:ring-[#C89F72]"
            : "bg-[#FAF7F2] dark:bg-[#221A14] border-[#DDD0BE] dark:border-[#4A3B2D] text-[#5C4D3F] dark:text-[#D5C6B5] hover:text-[#231B15] dark:hover:text-[#FAF7F2] hover:border-[#B5A38C] focus-visible:ring-[#8C5E3C]"
        }`}
      >
        <span>{label}</span>
        <Icon className="w-3.5 h-3.5" />
      </button>
      <div
        className={`h-px flex-1 ${
          dark ? "bg-[#382C21]" : "bg-[#DDD0BE] dark:bg-[#382C21]"
        }`}
        aria-hidden="true"
      />
    </div>
  );
};
