import React, { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import SplitType from "split-type";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useLandingLenis() {
  const lenisRef = useRef<Lenis | null>(null);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    lenisRef.current = lenis;
    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollToTarget = useCallback((target: string | number) => {
    if (typeof target === "number") {
      if (lenisRef.current) {
        lenisRef.current.scrollTo(target, { duration: 1.0 });
      } else {
        window.scrollTo({ top: target, behavior: prefersReducedMotion() ? "auto" : "smooth" });
      }
      return;
    }

    const el = document.getElementById(target);
    if (!el) return;

    if (lenisRef.current) {
      lenisRef.current.scrollTo(el, { offset: -76, duration: 1.05 });
    } else {
      el.scrollIntoView({
        behavior: prefersReducedMotion() ? "auto" : "smooth",
        block: "start",
      });
    }
  }, []);

  return { lenisRef, scrollToTarget };
}

interface SplitHeadlineProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span";
  mode?: "words" | "chars";
  trigger?: "mount" | "scroll";
  stagger?: number;
  delay?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const SplitHeadline: React.FC<SplitHeadlineProps> = ({
  text,
  as: Tag = "h2",
  mode = "words",
  trigger = "scroll",
  stagger = 0.032,
  delay = 0,
  className = "",
  style,
}) => {
  const elRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const node = elRef.current;
    if (!node || prefersReducedMotion()) return;

    const split = new SplitType(node, {
      types: mode === "chars" ? "words,chars" : "words",
    });

    const targets = mode === "chars" ? split.chars : split.words;
    if (!targets || targets.length === 0) {
      split.revert();
      return;
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        targets,
        {
          yPercent: 32,
          opacity: trigger === "mount" ? 0 : 0.15,
          filter: "blur(4px)",
        },
        {
          yPercent: 0,
          opacity: 1,
          filter: "blur(0px)",
          duration: 0.65,
          stagger,
          delay,
          ease: "power3.out",
          clearProps: "filter,transform",
          ...(trigger === "scroll"
            ? {
                scrollTrigger: {
                  trigger: node,
                  start: "top 94%",
                  once: true,
                },
              }
            : {}),
        }
      );
    }, node);

    document.fonts?.ready?.then(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      ctx.revert();
      split.revert();
    };
  }, [text, mode, trigger, stagger, delay]);

  return (
    <Tag
      ref={elRef as React.RefObject<never>}
      className={className}
      style={{ textWrap: "balance", ...style }}
    >
      {text}
    </Tag>
  );
};

interface AnimatedCounterProps {
  target: number;
  prefix?: string;
  suffix?: string;
  duration?: number;
  className?: string;
}

export const AnimatedMetricCounter: React.FC<AnimatedCounterProps> = ({
  target,
  prefix = "",
  suffix = "",
  duration = 1.2,
  className = "",
}) => {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState(target);

  useEffect(() => {
    const el = spanRef.current;
    if (!el || prefersReducedMotion()) {
      setDisplay(target);
      return;
    }

    const counter = { val: 0 };
    const ctx = gsap.context(() => {
      gsap.to(counter, {
        val: target,
        duration,
        ease: "power2.out",
        onUpdate: () => {
          setDisplay(Math.round(counter.val));
        },
        scrollTrigger: {
          trigger: el,
          start: "top 90%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [target, duration]);

  return (
    <span ref={spanRef} className={`tabular-nums ${className}`}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
};
