import React, { useId, useRef } from "react";
import { AnimatePresence, motion, useIsPresent, useReducedMotion } from "motion/react";

export type TransitionVariantName =
  | "aperture-blur"
  | "chroma-blur"
  | "organic-merge"
  | "prism-sweep"
  | "radial-circles"
  | "sdf-blob"
  | "sdf-circle"
  | "circle-reveal"
  | "luma-ribbons"
  | "noise-gate"
  | "planetary-swirl"
  | "noise-push"
  | "stripe-shutter"
  | "shader-reveal"
  | "displacement-wipe"
  | "zoom-wash"
  | "warped-circle";

export const TRANSITION_VARIANTS: Array<{
  id: TransitionVariantName;
  label: string;
}> = [
  { id: "aperture-blur", label: "Aperture Blur" },
  { id: "chroma-blur", label: "Chroma Blur" },
  { id: "organic-merge", label: "Organic Merge" },
  { id: "prism-sweep", label: "Prism Sweep" },
  { id: "radial-circles", label: "Radial Circles" },
  { id: "sdf-blob", label: "SDF Blob" },
  { id: "sdf-circle", label: "SDF Circle" },
  { id: "circle-reveal", label: "Circle Reveal" },
  { id: "luma-ribbons", label: "Luma Ribbons" },
  { id: "noise-gate", label: "Noise Gate" },
  { id: "planetary-swirl", label: "Planetary Swirl" },
  { id: "noise-push", label: "Noise Push" },
  { id: "stripe-shutter", label: "Stripe Shutter" },
  { id: "shader-reveal", label: "Shader Reveal" },
  { id: "displacement-wipe", label: "Displacement Wipe" },
  { id: "zoom-wash", label: "Zoom Wash" },
  { id: "warped-circle", label: "Warped Circle" },
];

export interface StageTransitionProps {
  transitionKey: string | number;
  children: React.ReactNode;
  className?: string;
}

const SettledMotionDiv: React.FC<{
  initial: Record<string, unknown>;
  animate: Record<string, unknown>;
  exit: Record<string, unknown>;
  transition: Record<string, unknown>;
  className?: string;
  children: React.ReactNode;
}> = ({ initial, animate, exit, transition, className = "", children }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const isPresent = useIsPresent();

  return (
    <motion.div
      ref={ref}
      initial={initial as never}
      animate={animate as never}
      exit={exit as never}
      transition={transition as never}
      onAnimationComplete={() => {
        if (isPresent && ref.current) {
          ref.current.style.filter = "";
          ref.current.style.clipPath = "";
          ref.current.style.transform = "";
        }
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

const makeClipTransition = (
  initialClip: string,
  animateClip: string,
  exitClip: string,
  extraInitial: Record<string, unknown> = {},
  extraAnimate: Record<string, unknown> = {},
  extraExit: Record<string, unknown> = {},
  duration = 0.28
): React.FC<StageTransitionProps> => {
  return function TransitionWrapper({
    transitionKey,
    children,
    className = "",
  }) {
    const prefersReduced = useReducedMotion();
    if (prefersReduced) return <div className={className}>{children}</div>;
    return (
      <AnimatePresence mode="wait">
        <SettledMotionDiv
          key={String(transitionKey)}
          initial={{ clipPath: initialClip, opacity: 0.35, ...extraInitial }}
          animate={{ clipPath: animateClip, opacity: 1, ...extraAnimate }}
          exit={{ clipPath: exitClip, opacity: 0.35, ...extraExit }}
          transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
          className={className}
        >
          {children}
        </SettledMotionDiv>
      </AnimatePresence>
    );
  };
};

/* 1. Aperture Blur Transition */
export const ApertureBlurTransition: React.FC<StageTransitionProps> = ({
  transitionKey,
  children,
  className = "",
}) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;
  return (
    <AnimatePresence mode="wait">
      <SettledMotionDiv
        key={String(transitionKey)}
        initial={{ opacity: 0, filter: "blur(12px)", scale: 0.985 }}
        animate={{ opacity: 1, filter: "blur(0px)", scale: 1 }}
        exit={{ opacity: 0, filter: "blur(8px)", scale: 1.01 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </SettledMotionDiv>
    </AnimatePresence>
  );
};

/* 2. Chroma Blur Transition */
export const ChromaBlurTransition: React.FC<StageTransitionProps> = ({
  transitionKey,
  children,
  className = "",
}) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;
  return (
    <AnimatePresence mode="wait">
      <SettledMotionDiv
        key={String(transitionKey)}
        initial={{
          opacity: 0,
          filter: "blur(10px) saturate(1.8) hue-rotate(12deg)",
          y: 8,
        }}
        animate={{
          opacity: 1,
          filter: "blur(0px) saturate(1) hue-rotate(0deg)",
          y: 0,
        }}
        exit={{
          opacity: 0,
          filter: "blur(8px) saturate(1.5) hue-rotate(-10deg)",
          y: -6,
        }}
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </SettledMotionDiv>
    </AnimatePresence>
  );
};

/* 3. Organic Merge Transition */
export const OrganicMergeTransition = makeClipTransition(
  "inset(8% 8% 8% 8% round 32px)",
  "inset(0% 0% 0% 0% round 0px)",
  "inset(6% 6% 6% 6% round 28px)",
  { filter: "contrast(1.06)" },
  { filter: "contrast(1)" },
  { filter: "contrast(1.04)" },
  0.26
);

/* 4. Prism Sweep Transition */
export const PrismSweepTransition = makeClipTransition(
  "polygon(0 0, 12% 0, 0 100%, 0 100%)",
  "polygon(0 0, 100% 0, 100% 100%, 0 100%)",
  "polygon(88% 0, 100% 0, 100% 100%, 100% 100%)",
  { filter: "hue-rotate(16deg)" },
  { filter: "hue-rotate(0deg)" },
  { filter: "hue-rotate(-16deg)" },
  0.28
);

/* 5. Radial Circles Transition */
export const RadialCirclesTransition = makeClipTransition(
  "circle(18% at 50% 50%)",
  "circle(140% at 50% 50%)",
  "circle(18% at 50% 50%)",
  { scale: 0.98 },
  { scale: 1 },
  { scale: 0.99 },
  0.28
);

/* 6. SDF Blob Transition */
export const SdfBlobTransition = makeClipTransition(
  "ellipse(28% 22% at 50% 50%)",
  "ellipse(140% 140% at 50% 50%)",
  "ellipse(24% 28% at 50% 50%)",
  { filter: "blur(6px)" },
  { filter: "blur(0px)" },
  { filter: "blur(4px)" },
  0.28
);

/* 7. SDF Circle Transition */
export const SdfCircleTransition = makeClipTransition(
  "circle(14% at 50% 45%)",
  "circle(145% at 50% 45%)",
  "circle(14% at 50% 45%)",
  { filter: "blur(5px)" },
  { filter: "blur(0px)" },
  { filter: "blur(5px)" },
  0.27
);

/* 8. Circle Reveal Transition */
export const CircleRevealTransition = makeClipTransition(
  "circle(0% at 50% 50%)",
  "circle(150% at 50% 50%)",
  "circle(0% at 50% 50%)",
  {},
  {},
  {},
  0.3
);

/* 9. Luma Ribbons Transition */
export const LumaRibbonsTransition = makeClipTransition(
  "inset(0 100% 0 0)",
  "inset(0 0% 0 0)",
  "inset(0 0 0 100%)",
  { filter: "brightness(1.2)" },
  { filter: "brightness(1)" },
  { filter: "brightness(1.15)" },
  0.26
);

/* 10. Noise Gate Transition */
export const NoiseGateTransition: React.FC<StageTransitionProps> = ({
  transitionKey,
  children,
  className = "",
}) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;
  return (
    <AnimatePresence mode="wait">
      <SettledMotionDiv
        key={String(transitionKey)}
        initial={{ opacity: 0, filter: "blur(6px) contrast(1.16)", scale: 0.99 }}
        animate={{ opacity: 1, filter: "blur(0px) contrast(1)", scale: 1 }}
        exit={{ opacity: 0, filter: "blur(4px) contrast(1.1)", scale: 0.99 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </SettledMotionDiv>
    </AnimatePresence>
  );
};

/* 11. Planetary Swirl Transition */
export const PlanetarySwirlTransition: React.FC<StageTransitionProps> = ({
  transitionKey,
  children,
  className = "",
}) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;
  return (
    <AnimatePresence mode="wait">
      <SettledMotionDiv
        key={String(transitionKey)}
        initial={{ opacity: 0, rotate: -2.5, scale: 0.96 }}
        animate={{ opacity: 1, rotate: 0, scale: 1 }}
        exit={{ opacity: 0, rotate: 2.5, scale: 0.97 }}
        transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </SettledMotionDiv>
    </AnimatePresence>
  );
};

/* 12. Noise Push Transition */
export const NoisePushTransition: React.FC<StageTransitionProps> = ({
  transitionKey,
  children,
  className = "",
}) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;
  return (
    <AnimatePresence mode="wait">
      <SettledMotionDiv
        key={String(transitionKey)}
        initial={{ opacity: 0, x: 24, filter: "contrast(1.1)" }}
        animate={{ opacity: 1, x: 0, filter: "contrast(1)" }}
        exit={{ opacity: 0, x: -24, filter: "contrast(1.08)" }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </SettledMotionDiv>
    </AnimatePresence>
  );
};

/* 13. Stripe Shutter Transition */
export const StripeShutterTransition = makeClipTransition(
  "polygon(0 0, 100% 0, 100% 0, 0 0)",
  "polygon(0 0, 100% 0, 100% 100%, 0 100%)",
  "polygon(0 100%, 100% 100%, 100% 100%, 0 100%)",
  {},
  {},
  {},
  0.24
);

/* 14. Shader Reveal Transition */
export const ShaderRevealTransition: React.FC<StageTransitionProps> = ({
  transitionKey,
  children,
  className = "",
}) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;
  return (
    <AnimatePresence mode="wait">
      <SettledMotionDiv
        key={String(transitionKey)}
        initial={{ opacity: 0, y: 10, filter: "brightness(1.25) blur(4px)" }}
        animate={{ opacity: 1, y: 0, filter: "brightness(1) blur(0px)" }}
        exit={{ opacity: 0, y: -8, filter: "brightness(0.9) blur(3px)" }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </SettledMotionDiv>
    </AnimatePresence>
  );
};

/* 15. Displacement Wipe Transition */
export const DisplacementWipeTransition = makeClipTransition(
  "inset(0 0 100% 0)",
  "inset(0 0 0% 0)",
  "inset(100% 0 0 0)",
  { y: 12 },
  { y: 0 },
  { y: -12 },
  0.24
);

/* 16. Zoom Wash Transition */
export const ZoomWashTransition: React.FC<StageTransitionProps> = ({
  transitionKey,
  children,
  className = "",
}) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) return <div className={className}>{children}</div>;
  return (
    <AnimatePresence mode="wait">
      <SettledMotionDiv
        key={String(transitionKey)}
        initial={{ opacity: 0, scale: 1.04, filter: "blur(6px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        exit={{ opacity: 0, scale: 0.96, filter: "blur(6px)" }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className={className}
      >
        {children}
      </SettledMotionDiv>
    </AnimatePresence>
  );
};

/* 17. Warped Circle Transition */
export const WarpedCircleTransition = makeClipTransition(
  "ellipse(18% 42% at 50% 50%)",
  "ellipse(140% 140% at 50% 50%)",
  "ellipse(42% 18% at 50% 50%)",
  { scale: 0.97 },
  { scale: 1 },
  { scale: 0.98 },
  0.28
);

const TRANSITION_MAP: Record<TransitionVariantName, React.FC<StageTransitionProps>> = {
  "aperture-blur": ApertureBlurTransition,
  "chroma-blur": ChromaBlurTransition,
  "organic-merge": OrganicMergeTransition,
  "prism-sweep": PrismSweepTransition,
  "radial-circles": RadialCirclesTransition,
  "sdf-blob": SdfBlobTransition,
  "sdf-circle": SdfCircleTransition,
  "circle-reveal": CircleRevealTransition,
  "luma-ribbons": LumaRibbonsTransition,
  "noise-gate": NoiseGateTransition,
  "planetary-swirl": PlanetarySwirlTransition,
  "noise-push": NoisePushTransition,
  "stripe-shutter": StripeShutterTransition,
  "shader-reveal": ShaderRevealTransition,
  "displacement-wipe": DisplacementWipeTransition,
  "zoom-wash": ZoomWashTransition,
  "warped-circle": WarpedCircleTransition,
};

export const StageTransition: React.FC<
  StageTransitionProps & { variant?: TransitionVariantName }
> = ({ variant = "aperture-blur", ...props }) => {
  const Comp = TRANSITION_MAP[variant] || ApertureBlurTransition;
  return <Comp {...props} />;
};

/* ==================== LOADERS ==================== */

/* 18. Motion Loader */
export const MotionLoader: React.FC<{
  label?: string;
  size?: "sm" | "md";
}> = ({ label = "Loading...", size = "md" }) => {
  const prefersReduced = useReducedMotion();
  const dim = size === "sm" ? "w-5 h-5" : "w-8 h-8";
  return (
    <div className="inline-flex items-center gap-2.5 text-xs font-medium text-[#5C4D3F] dark:text-[#D5C6B5]">
      <div className={`relative ${dim}`}>
        <motion.span
          animate={prefersReduced ? undefined : { rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.1, ease: "linear" }}
          className="absolute inset-0 rounded-full border-2 border-[#DDD0BE] dark:border-[#3D3025] border-t-[#8C5E3C] dark:border-t-[#C89F72]"
        />
      </div>
      <span>{label}</span>
    </div>
  );
};

/* 19. Page Preloader */
export const PagePreloader: React.FC<{
  visible: boolean;
  label?: string;
}> = ({ visible, label = "Ivrqelo" }) => {
  const prefersReduced = useReducedMotion();
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: prefersReduced ? 0.01 : 0.28, ease: [0.22, 1, 0.36, 1] } }}
          className="fixed inset-0 z-50 bg-[#1B1510] text-[#FAF7F2] flex flex-col items-center justify-center gap-4"
        >
          <motion.div
            animate={prefersReduced ? undefined : { scale: [0.97, 1.03, 0.97] }}
            transition={{ repeat: Infinity, duration: 1.4, ease: "easeInOut" }}
            className="text-2xl font-bold tracking-tight"
          >
            {label}
          </motion.div>
          <div className="w-40 h-1 bg-[#3A2D22] rounded-full overflow-hidden">
            <motion.div
              initial={{ x: "-100%" }}
              animate={prefersReduced ? { x: "0%" } : { x: "100%" }}
              transition={{ repeat: prefersReduced ? 0 : Infinity, duration: 0.95, ease: "easeInOut" }}
              className="w-1/2 h-full bg-gradient-to-r from-[#8C5E3C] to-[#D6B892] rounded-full"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
