import React, { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";
import { MOTION_EASE_OUT, MOTION_STAGGER } from "../motion/motionTokens";

export type MotionTriggerMode = "inView" | "mount";

export interface TextMotionProps {
  text?: string;
  children?: React.ReactNode;
  className?: string;
  delay?: number;
  duration?: number;
  trigger?: MotionTriggerMode;
  as?: "span" | "div" | "p" | "h1" | "h2" | "h3" | "h4";
}

function getTextString(text?: string, children?: React.ReactNode): string {
  if (typeof text === "string") return text;
  if (typeof children === "string" || typeof children === "number") {
    return String(children);
  }
  return "";
}

function tokenizeWordsAndChars(str: string): Array<{
  word: string;
  isSpace: boolean;
  chars: Array<{ ch: string; idx: number }>;
}> {
  const parts = str.split(/(\s+)/);
  let cursor = 0;
  return parts
    .filter((p) => p.length > 0)
    .map((part) => {
      const isSpace = /^\s+$/.test(part);
      const chars = Array.from(part).map((ch) => ({ ch, idx: cursor++ }));
      return { word: part, isSpace, chars };
    });
}

/**
 * Reliable reveal hook that triggers either immediately on mount (`trigger="mount"`)
 * or as soon as the unclipped outer wrapper enters or overlaps the viewport, with a
 * bounding-rect safety check so content mounted inside tab StageTransitions never stalls at opacity: 0.
 */
function useRevealVisible(
  ref: React.RefObject<HTMLElement | null>,
  trigger: MotionTriggerMode = "inView"
): boolean {
  const prefersReduced = useReducedMotion();
  const inView = useInView(ref, { once: true, amount: 0.01 });
  const [visible, setVisible] = useState<boolean>(
    () => Boolean(prefersReduced) || trigger === "mount"
  );

  useEffect(() => {
    if (prefersReduced || trigger === "mount" || inView) {
      setVisible(true);
      return;
    }

    const checkBounds = () => {
      const el = ref.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      if (rect.width > 0 && rect.height > 0 && rect.top < vh + 40 && rect.bottom > -40) {
        setVisible(true);
      }
    };

    const raf1 = requestAnimationFrame(checkBounds);
    const timer = window.setTimeout(checkBounds, 260);
    return () => {
      cancelAnimationFrame(raf1);
      window.clearTimeout(timer);
    };
  }, [prefersReduced, trigger, inView, ref]);

  return visible || inView;
}

/* 1. Blur Out Up */
export const BlurOutUp: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const content = text ?? children;
  if (prefersReduced) return <span className={className}>{content}</span>;
  return (
    <motion.span
      ref={ref}
      initial={{ opacity: 0, y: 12, filter: "blur(8px)" }}
      animate={
        visible
          ? { opacity: 1, y: 0, filter: "blur(0px)" }
          : { opacity: 0, y: 12, filter: "blur(8px)" }
      }
      transition={{ duration: 0.45, delay, ease: MOTION_EASE_OUT }}
      className={`inline-block ${className}`}
    >
      {content}
    </motion.span>
  );
};

/* 2. Bottom Up Letters */
export const BottomUpLetters: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const str = getTextString(text, children);
  if (prefersReduced || !str) {
    return <span className={className}>{text ?? children}</span>;
  }
  return (
    <span
      ref={ref}
      aria-label={str}
      className={`inline-flex flex-wrap ${className}`}
    >
      {tokenizeWordsAndChars(str).map((token, tIdx) =>
        token.isSpace ? (
          <span key={`sp-${tIdx}`} aria-hidden="true" className="whitespace-pre">
            {token.word}
          </span>
        ) : (
          <span
            key={`wd-${tIdx}`}
            aria-hidden="true"
            className="inline-flex whitespace-nowrap overflow-hidden py-[0.08em] -my-[0.08em]"
          >
            {token.chars.map(({ ch, idx }) => (
              <motion.span
                key={`${idx}-${ch}`}
                initial={{ y: "105%", opacity: 0 }}
                animate={
                  visible ? { y: "0%", opacity: 1 } : { y: "105%", opacity: 0 }
                }
                transition={{
                  duration: 0.36,
                  delay: delay + idx * MOTION_STAGGER.char,
                  ease: MOTION_EASE_OUT,
                }}
                className="inline-block"
              >
                {ch}
              </motion.span>
            ))}
          </span>
        )
      )}
    </span>
  );
};

/* 3. Depth Parallax Words */
export const DepthParallaxWords: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const str = getTextString(text, children);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const shiftEven = useTransform(scrollYProgress, [0, 1], [10, -10]);
  const shiftOdd = useTransform(scrollYProgress, [0, 1], [-8, 8]);

  if (prefersReduced || !str) {
    return <span className={className}>{text ?? children}</span>;
  }

  return (
    <span
      ref={ref}
      aria-label={str}
      className={`inline-flex flex-wrap gap-x-1.5 ${className}`}
    >
      {str.split(" ").map((word, idx) => (
        <motion.span
          key={`${idx}-${word}`}
          aria-hidden="true"
          style={{ y: idx % 2 === 0 ? shiftEven : shiftOdd }}
          className="inline-block"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
};

/* 4. Fade Through */
export const FadeThrough: React.FC<
  TextMotionProps & { triggerKey?: string | number }
> = ({ text, children, triggerKey, className = "" }) => {
  const prefersReduced = useReducedMotion();
  const content = text ?? children;
  const k = triggerKey ?? (typeof content === "string" ? content : "fade");
  if (prefersReduced) return <div className={className}>{content}</div>;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={String(k)}
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.02 }}
        transition={{ duration: 0.22, ease: MOTION_EASE_OUT }}
        className={className}
      >
        {content}
      </motion.div>
    </AnimatePresence>
  );
};

/* 5. Focus Blur Resolve */
export const FocusBlurResolve: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const content = text ?? children;
  if (prefersReduced) return <span className={className}>{content}</span>;
  return (
    <motion.span
      ref={ref}
      initial={{ opacity: 0, filter: "blur(10px)" }}
      animate={
        visible
          ? { opacity: 1, filter: "blur(0px)" }
          : { opacity: 0, filter: "blur(10px)" }
      }
      transition={{ duration: 0.48, delay, ease: MOTION_EASE_OUT }}
      className={`inline-block ${className}`}
    >
      {content}
    </motion.span>
  );
};

/* 6. Gravity Letters */
export const GravityLetters: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const str = getTextString(text, children);
  if (prefersReduced || !str) {
    return <span className={className}>{text ?? children}</span>;
  }
  return (
    <span
      ref={ref}
      aria-label={str}
      className={`inline-flex flex-wrap ${className}`}
    >
      {tokenizeWordsAndChars(str).map((token, tIdx) =>
        token.isSpace ? (
          <span key={`sp-${tIdx}`} aria-hidden="true" className="whitespace-pre">
            {token.word}
          </span>
        ) : (
          <span
            key={`wd-${tIdx}`}
            aria-hidden="true"
            className="inline-flex whitespace-nowrap"
          >
            {token.chars.map(({ ch, idx }) => (
              <motion.span
                key={`${idx}-${ch}`}
                initial={{ y: -22, opacity: 0, rotate: idx % 2 === 0 ? -8 : 8 }}
                animate={
                  visible
                    ? { y: 0, opacity: 1, rotate: 0 }
                    : { y: -22, opacity: 0, rotate: idx % 2 === 0 ? -8 : 8 }
                }
                transition={{
                  type: "spring",
                  stiffness: 360,
                  damping: 20,
                  delay: delay + idx * 0.018,
                }}
                className="inline-block"
              >
                {ch}
              </motion.span>
            ))}
          </span>
        )
      )}
    </span>
  );
};

/* 7. Kinetic Center Build */
export const KineticCenterBuild: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const str = getTextString(text, children);
  if (prefersReduced || !str) {
    return <span className={className}>{text ?? children}</span>;
  }
  const mid = (str.length - 1) / 2;
  return (
    <span
      ref={ref}
      aria-label={str}
      className={`inline-flex flex-wrap ${className}`}
    >
      {tokenizeWordsAndChars(str).map((token, tIdx) =>
        token.isSpace ? (
          <span key={`sp-${tIdx}`} aria-hidden="true" className="whitespace-pre">
            {token.word}
          </span>
        ) : (
          <span
            key={`wd-${tIdx}`}
            aria-hidden="true"
            className="inline-flex whitespace-nowrap"
          >
            {token.chars.map(({ ch, idx }) => (
              <motion.span
                key={`${idx}-${ch}`}
                initial={{ opacity: 0, scale: 0.65, y: 8 }}
                animate={
                  visible
                    ? { opacity: 1, scale: 1, y: 0 }
                    : { opacity: 0, scale: 0.65, y: 8 }
                }
                transition={{
                  duration: 0.34,
                  delay: delay + Math.abs(idx - mid) * 0.016,
                  ease: MOTION_EASE_OUT,
                }}
                className="inline-block"
              >
                {ch}
              </motion.span>
            ))}
          </span>
        )
      )}
    </span>
  );
};

/* 8. Kinetic Type Scroll */
export const KineticTypeScroll: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const x = useTransform(scrollYProgress, [0, 1], [16, -16]);
  const content = text ?? children;

  if (prefersReduced) return <div className={className}>{content}</div>;
  return (
    <div ref={ref} className="overflow-hidden">
      <motion.div style={{ x }} className={className}>
        {content}
      </motion.div>
    </div>
  );
};

/* 9. Line-by-Line Slide */
export const LineByLineSlide: React.FC<{
  lines: string[];
  className?: string;
  lineClassName?: string;
  delay?: number;
  trigger?: MotionTriggerMode;
}> = ({
  lines,
  className = "",
  lineClassName = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  return (
    <div ref={ref} className={className}>
      {lines.map((line, idx) => (
        <div
          key={idx}
          className="overflow-hidden py-[0.06em] -my-[0.06em]"
        >
          {prefersReduced ? (
            <div className={lineClassName}>{line}</div>
          ) : (
            <motion.div
              initial={{ y: "100%", opacity: 0 }}
              animate={
                visible ? { y: "0%", opacity: 1 } : { y: "100%", opacity: 0 }
              }
              transition={{
                duration: 0.42,
                delay: delay + idx * 0.065,
                ease: MOTION_EASE_OUT,
              }}
              className={lineClassName}
            >
              {line}
            </motion.div>
          )}
        </div>
      ))}
    </div>
  );
};

/* 10. Mask Reveal Up */
export const MaskRevealUp: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const content = text ?? children;
  if (prefersReduced) return <div className={className}>{content}</div>;
  return (
    <div ref={ref} className="overflow-hidden py-[0.06em] -my-[0.06em]">
      <motion.div
        initial={{ y: "100%", opacity: 0 }}
        animate={visible ? { y: "0%", opacity: 1 } : { y: "100%", opacity: 0 }}
        transition={{ duration: 0.46, delay, ease: MOTION_EASE_OUT }}
        className={className}
      >
        {content}
      </motion.div>
    </div>
  );
};

/* 11. Micro Scale Fade */
export const MicroScaleFade: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const content = text ?? children;
  if (prefersReduced) return <span className={className}>{content}</span>;
  return (
    <motion.span
      ref={ref}
      initial={{ opacity: 0, scale: 0.96 }}
      animate={visible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.28, delay, ease: MOTION_EASE_OUT }}
      className={`inline-block ${className}`}
    >
      {content}
    </motion.span>
  );
};

/* 12. Per Character Rise */
export const PerCharacterRise: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const str = getTextString(text, children);
  if (prefersReduced || !str) {
    return <span className={className}>{text ?? children}</span>;
  }
  return (
    <span
      ref={ref}
      aria-label={str}
      className={`inline-flex flex-wrap ${className}`}
    >
      {tokenizeWordsAndChars(str).map((token, tIdx) =>
        token.isSpace ? (
          <span key={`sp-${tIdx}`} aria-hidden="true" className="whitespace-pre">
            {token.word}
          </span>
        ) : (
          <span
            key={`wd-${tIdx}`}
            aria-hidden="true"
            className="inline-flex whitespace-nowrap"
          >
            {token.chars.map(({ ch, idx }) => (
              <motion.span
                key={`${idx}-${ch}`}
                initial={{ opacity: 0, y: 14 }}
                animate={
                  visible ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }
                }
                transition={{
                  duration: 0.32,
                  delay: delay + idx * 0.014,
                  ease: MOTION_EASE_OUT,
                }}
                className="inline-block"
              >
                {ch}
              </motion.span>
            ))}
          </span>
        )
      )}
    </span>
  );
};

/* 13. Per Word Crossfade */
export const PerWordCrossfade: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const str = getTextString(text, children);
  if (prefersReduced || !str) {
    return <span className={className}>{text ?? children}</span>;
  }
  return (
    <span
      ref={ref}
      aria-label={str}
      className={`inline-flex flex-wrap gap-x-1.5 ${className}`}
    >
      {str.split(" ").map((word, idx) => (
        <motion.span
          key={`${idx}-${word}`}
          aria-hidden="true"
          initial={{ opacity: 0, filter: "blur(4px)" }}
          animate={
            visible
              ? { opacity: 1, filter: "blur(0px)" }
              : { opacity: 0, filter: "blur(4px)" }
          }
          transition={{
            duration: 0.34,
            delay: delay + idx * MOTION_STAGGER.word,
          }}
          className="inline-block"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
};

/* 14. Perspective Text 3D */
export const PerspectiveText3D: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const content = text ?? children;
  if (prefersReduced) return <div className={className}>{content}</div>;
  return (
    <div ref={ref} style={{ perspective: 900 }}>
      <motion.div
        initial={{ opacity: 0, rotateX: 48, y: 14 }}
        animate={
          visible
            ? { opacity: 1, rotateX: 0, y: 0 }
            : { opacity: 0, rotateX: 48, y: 14 }
        }
        transition={{ duration: 0.48, delay, ease: MOTION_EASE_OUT }}
        style={{ transformOrigin: "50% 100%" }}
        className={className}
      >
        {content}
      </motion.div>
    </div>
  );
};

/* 15. Reveal Text */
export const RevealText: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const content = text ?? children;
  if (prefersReduced) return <span className={className}>{content}</span>;
  return (
    <motion.span
      ref={ref}
      initial={{ clipPath: "inset(0 100% 0 0)", opacity: 0.3 }}
      animate={
        visible
          ? { clipPath: "inset(0 0% 0 0)", opacity: 1 }
          : { clipPath: "inset(0 100% 0 0)", opacity: 0.3 }
      }
      transition={{ duration: 0.5, delay, ease: MOTION_EASE_OUT }}
      className={`inline-block ${className}`}
    >
      {content}
    </motion.span>
  );
};

/* 16. Rolling Text */
export const RollingText: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
}) => {
  const str = getTextString(text, children);
  return (
    <span
      className={`group relative inline-flex overflow-hidden leading-none py-[0.06em] -my-[0.06em] ${className}`}
    >
      <span className="inline-block transition-transform duration-300 ease-out group-hover:-translate-y-full">
        {str || text || children}
      </span>
      <span
        aria-hidden="true"
        className="absolute inset-0 inline-block translate-y-full transition-transform duration-300 ease-out group-hover:translate-y-0 text-[#8C5E3C] dark:text-[#D6B892]"
      >
        {str || text || children}
      </span>
    </span>
  );
};

/* 17. Scale Down Fade */
export const ScaleDownFade: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const content = text ?? children;
  if (prefersReduced) return <span className={className}>{content}</span>;
  return (
    <motion.span
      ref={ref}
      initial={{ opacity: 0, scale: 1.07 }}
      animate={visible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.07 }}
      transition={{ duration: 0.4, delay, ease: MOTION_EASE_OUT }}
      className={`inline-block ${className}`}
    >
      {content}
    </motion.span>
  );
};

/* 18. Scramble Hover */
const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%";
export const ScrambleHover: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
}) => {
  const prefersReduced = useReducedMotion();
  const source = getTextString(text, children);
  const [display, setDisplay] = useState(source);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setDisplay(source);
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, [source]);

  const runScramble = () => {
    if (!source || prefersReduced) return;
    let iter = 0;
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = window.setInterval(() => {
      setDisplay(
        source
          .split("")
          .map((ch, idx) => {
            if (ch === " ") return " ";
            if (idx < iter) return source[idx];
            return SCRAMBLE_CHARS[
              Math.floor(Math.random() * SCRAMBLE_CHARS.length)
            ];
          })
          .join("")
      );
      iter += 0.65;
      if (iter >= source.length) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        setDisplay(source);
      }
    }, 24);
  };

  return (
    <span
      onMouseEnter={runScramble}
      onFocus={runScramble}
      className={`inline-block ${className}`}
    >
      {display}
    </span>
  );
};

/* 19. Scroll Reveal Paragraph */
export const ScrollRevealParagraph: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  trigger = "inView",
}) => {
  const ref = useRef<HTMLParagraphElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const str = getTextString(text, children);
  if (prefersReduced || !str) {
    return <p className={className}>{text ?? children}</p>;
  }
  const words = str.split(" ");
  return (
    <p ref={ref} aria-label={str} className={className}>
      {words.map((word, idx) => (
        <motion.span
          key={`${idx}-${word}`}
          aria-hidden="true"
          initial={{ opacity: 0.35, y: 4 }}
          animate={visible ? { opacity: 1, y: 0 } : { opacity: 0.35, y: 4 }}
          transition={{
            duration: 0.3,
            delay: Math.min(idx * 0.014, 0.45),
            ease: MOTION_EASE_OUT,
          }}
          className="inline-block mr-1.5"
        >
          {word}
        </motion.span>
      ))}
    </p>
  );
};

/* 20. Shared Axis X */
export const SharedAxisX: React.FC<{
  stepKey: string | number;
  direction?: number;
  className?: string;
  children: React.ReactNode;
}> = ({ stepKey, direction = 1, className = "", children }) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={String(stepKey)}
        initial={{ opacity: 0, x: 24 * direction }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -24 * direction }}
        transition={{ duration: 0.24, ease: MOTION_EASE_OUT }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};

/* 21. Word Cut Staircase */
export const WordCutStaircase: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const str = getTextString(text, children);
  if (prefersReduced || !str) {
    return <span className={className}>{text ?? children}</span>;
  }
  return (
    <span
      ref={ref}
      aria-label={str}
      className={`inline-flex flex-wrap gap-x-2 ${className}`}
    >
      {str.split(" ").map((word, idx) => (
        <span
          key={`${idx}-${word}`}
          aria-hidden="true"
          className="inline-block overflow-hidden py-[0.06em] -my-[0.06em]"
        >
          <motion.span
            initial={{ y: "105%", opacity: 0 }}
            animate={
              visible ? { y: "0%", opacity: 1 } : { y: "105%", opacity: 0 }
            }
            transition={{
              duration: 0.38,
              delay: delay + idx * 0.045,
              ease: MOTION_EASE_OUT,
            }}
            className="inline-block"
          >
            {word}
          </motion.span>
        </span>
      ))}
    </span>
  );
};

/* 22. Shared Axis Z */
export const SharedAxisZ: React.FC<{
  stepKey: string | number;
  className?: string;
  children: React.ReactNode;
}> = ({ stepKey, className = "", children }) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={String(stepKey)}
        initial={{ opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.05 }}
        transition={{ duration: 0.24, ease: MOTION_EASE_OUT }}
        className={className}
      >
        {children}
      </motion.div>
    </AnimatePresence>
  );
};

/* 23. Shimmer Sweep */
export const ShimmerSweep: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
}) => (
  <span
    className={`inline-block bg-gradient-to-r from-[#231B15] via-[#8C5E3C] to-[#231B15] dark:from-[#FAF7F2] dark:via-[#D6B892] dark:to-[#FAF7F2] bg-clip-text text-transparent animate-ivrqelo-shimmer ${className}`}
  >
    {text ?? children}
  </span>
);

/* 24. Shine Text */
export const ShineText: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
}) => (
  <span
    className={`inline-block bg-[linear-gradient(110deg,#231B15,45%,#8C5E3C,55%,#231B15)] dark:bg-[linear-gradient(110deg,#FAF7F2,45%,#D6B892,55%,#FAF7F2)] bg-clip-text text-transparent animate-ivrqelo-shimmer ${className}`}
  >
    {text ?? children}
  </span>
);

/* 25. Short Slide Down */
export const ShortSlideDown: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const content = text ?? children;
  if (prefersReduced) return <div className={className}>{content}</div>;
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: -12 }}
      animate={visible ? { opacity: 1, y: 0 } : { opacity: 0, y: -12 }}
      transition={{ duration: 0.34, delay, ease: MOTION_EASE_OUT }}
      className={className}
    >
      {content}
    </motion.div>
  );
};

/* 25b. Short Slide Up */
export const ShortSlideUp: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const content = text ?? children;
  if (prefersReduced) return <div className={className}>{content}</div>;
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 12 }}
      animate={visible ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
      transition={{ duration: 0.34, delay, ease: MOTION_EASE_OUT }}
      className={className}
    >
      {content}
    </motion.div>
  );
};

/* 26. Short Slide Right */
export const ShortSlideRight: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const content = text ?? children;
  if (prefersReduced) return <div className={className}>{content}</div>;
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: -14 }}
      animate={visible ? { opacity: 1, x: 0 } : { opacity: 0, x: -14 }}
      transition={{ duration: 0.34, delay, ease: MOTION_EASE_OUT }}
      className={className}
    >
      {content}
    </motion.div>
  );
};

/* 27. Soft Blur In */
export const SoftBlurIn: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const content = text ?? children;
  if (prefersReduced) return <span className={className}>{content}</span>;
  return (
    <motion.span
      ref={ref}
      initial={{ opacity: 0, filter: "blur(6px)" }}
      animate={
        visible
          ? { opacity: 1, filter: "blur(0px)" }
          : { opacity: 0, filter: "blur(6px)" }
      }
      transition={{ duration: 0.4, delay }}
      className={`inline-block ${className}`}
    >
      {content}
    </motion.span>
  );
};

/* 28. Spring Scale In */
export const SpringScaleIn: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const content = text ?? children;
  if (prefersReduced) return <span className={className}>{content}</span>;
  return (
    <motion.span
      ref={ref}
      initial={{ opacity: 0, scale: 0.9 }}
      animate={visible ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.9 }}
      transition={{ type: "spring", stiffness: 320, damping: 24, delay }}
      className={`inline-block ${className}`}
    >
      {content}
    </motion.span>
  );
};

/* 29. Stagger From Center */
export const StaggerFromCenter: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => (
  <KineticCenterBuild text={text} className={className} delay={delay} trigger={trigger}>
    {children}
  </KineticCenterBuild>
);

/* 30. Stagger From Edges */
export const StaggerFromEdges: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const str = getTextString(text, children);
  if (prefersReduced || !str) {
    return <span className={className}>{text ?? children}</span>;
  }
  const mid = (str.length - 1) / 2;
  const maxDist = Math.max(1, mid);
  return (
    <span
      ref={ref}
      aria-label={str}
      className={`inline-flex flex-wrap ${className}`}
    >
      {tokenizeWordsAndChars(str).map((token, tIdx) =>
        token.isSpace ? (
          <span key={`sp-${tIdx}`} aria-hidden="true" className="whitespace-pre">
            {token.word}
          </span>
        ) : (
          <span
            key={`wd-${tIdx}`}
            aria-hidden="true"
            className="inline-flex whitespace-nowrap"
          >
            {token.chars.map(({ ch, idx }) => (
              <motion.span
                key={`${idx}-${ch}`}
                initial={{ opacity: 0, y: 10 }}
                animate={
                  visible ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }
                }
                transition={{
                  duration: 0.3,
                  delay: delay + (maxDist - Math.abs(idx - mid)) * 0.02,
                }}
                className="inline-block"
              >
                {ch}
              </motion.span>
            ))}
          </span>
        )
      )}
    </span>
  );
};

/* 31. Text Morph */
export const TextMorph: React.FC<{
  words?: string[];
  text?: string;
  intervalMs?: number;
  className?: string;
}> = ({ words, text, intervalMs = 2600, className = "" }) => {
  const list = words && words.length > 0 ? words : [text || ""];
  const [index, setIndex] = useState(0);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (list.length <= 1 || prefersReduced) return;
    const id = window.setInterval(() => {
      setIndex((i) => (i + 1) % list.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [list.length, intervalMs, prefersReduced]);

  const current = list[index] || "";
  if (prefersReduced) return <span className={className}>{current}</span>;
  return (
    <AnimatePresence mode="wait">
      <motion.span
        key={current}
        initial={{ opacity: 0, filter: "blur(6px)", y: 4 }}
        animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
        exit={{ opacity: 0, filter: "blur(6px)", y: -4 }}
        transition={{ duration: 0.26 }}
        className={`inline-block ${className}`}
      >
        {current}
      </motion.span>
    </AnimatePresence>
  );
};

/* 32. Top Down Letters */
export const TopDownLetters: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
  delay = 0,
  trigger = "inView",
}) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const prefersReduced = useReducedMotion();
  const visible = useRevealVisible(ref, trigger);
  const str = getTextString(text, children);
  if (prefersReduced || !str) {
    return <span className={className}>{text ?? children}</span>;
  }
  return (
    <span
      ref={ref}
      aria-label={str}
      className={`inline-flex flex-wrap ${className}`}
    >
      {tokenizeWordsAndChars(str).map((token, tIdx) =>
        token.isSpace ? (
          <span key={`sp-${tIdx}`} aria-hidden="true" className="whitespace-pre">
            {token.word}
          </span>
        ) : (
          <span
            key={`wd-${tIdx}`}
            aria-hidden="true"
            className="inline-flex whitespace-nowrap overflow-hidden py-[0.08em] -my-[0.08em]"
          >
            {token.chars.map(({ ch, idx }) => (
              <motion.span
                key={`${idx}-${ch}`}
                initial={{ y: "-105%", opacity: 0 }}
                animate={
                  visible ? { y: "0%", opacity: 1 } : { y: "-105%", opacity: 0 }
                }
                transition={{
                  duration: 0.34,
                  delay: delay + idx * MOTION_STAGGER.char,
                  ease: MOTION_EASE_OUT,
                }}
                className="inline-block"
              >
                {ch}
              </motion.span>
            ))}
          </span>
        )
      )}
    </span>
  );
};

/* 33. Typewriter Text */
export const TypewriterText: React.FC<{
  text: string;
  speedMs?: number;
  className?: string;
}> = ({ text, speedMs = 24, className = "" }) => {
  const [shown, setShown] = useState(text);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    if (prefersReduced) {
      setShown(text);
      return;
    }
    let idx = 0;
    setShown("");
    const id = window.setInterval(() => {
      idx += 1;
      setShown(text.slice(0, idx));
      if (idx >= text.length) window.clearInterval(id);
    }, speedMs);
    return () => window.clearInterval(id);
  }, [text, speedMs, prefersReduced]);

  return (
    <span className={className}>
      {shown}
      {!prefersReduced && (
        <span className="inline-block w-[2px] h-[0.95em] bg-current align-middle ml-0.5 animate-pulse" />
      )}
    </span>
  );
};

/* 34. Wave Text */
export const WaveText: React.FC<TextMotionProps> = ({
  text,
  children,
  className = "",
}) => {
  const prefersReduced = useReducedMotion();
  const str = getTextString(text, children);
  if (prefersReduced || !str) {
    return <span className={className}>{text ?? children}</span>;
  }
  return (
    <span aria-label={str} className={`inline-flex flex-wrap ${className}`}>
      {tokenizeWordsAndChars(str).map((token, tIdx) =>
        token.isSpace ? (
          <span key={`sp-${tIdx}`} aria-hidden="true" className="whitespace-pre">
            {token.word}
          </span>
        ) : (
          <span
            key={`wd-${tIdx}`}
            aria-hidden="true"
            className="inline-flex whitespace-nowrap"
          >
            {token.chars.map(({ ch, idx }) => (
              <motion.span
                key={`${idx}-${ch}`}
                animate={{ y: [0, -3, 0] }}
                transition={{
                  repeat: Infinity,
                  duration: 1.8,
                  delay: idx * 0.06,
                  ease: "easeInOut",
                }}
                className="inline-block"
              >
                {ch}
              </motion.span>
            ))}
          </span>
        )
      )}
    </span>
  );
};

export const TEXT_EFFECT_NAMES = [
  "BlurOutUp",
  "BottomUpLetters",
  "DepthParallaxWords",
  "FadeThrough",
  "FocusBlurResolve",
  "GravityLetters",
  "KineticCenterBuild",
  "KineticTypeScroll",
  "LineByLineSlide",
  "MaskRevealUp",
  "MicroScaleFade",
  "PerCharacterRise",
  "PerWordCrossfade",
  "PerspectiveText3D",
  "RevealText",
  "RollingText",
  "ScaleDownFade",
  "ScrambleHover",
  "ScrollRevealParagraph",
  "SharedAxisX",
  "WordCutStaircase",
  "SharedAxisZ",
  "ShimmerSweep",
  "ShineText",
  "ShortSlideDown",
  "ShortSlideRight",
  "ShortSlideUp",
  "SoftBlurIn",
  "SpringScaleIn",
  "StaggerFromCenter",
  "StaggerFromEdges",
  "TextMorph",
  "TopDownLetters",
  "TypewriterText",
  "WaveText",
] as const;
