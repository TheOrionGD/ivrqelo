export const MOTION_EASE_OUT = [0.22, 1, 0.36, 1] as const;

export const MOTION_SPRING_SNAPPY = {
  type: "spring" as const,
  stiffness: 380,
  damping: 28,
  mass: 0.8,
};

export const MOTION_SPRING_SMOOTH = {
  type: "spring" as const,
  stiffness: 280,
  damping: 24,
};

export const MOTION_DURATIONS = {
  micro: 0.16,
  fast: 0.22,
  standard: 0.28,
  reveal: 0.44,
  showcase: 0.56,
} as const;

export const MOTION_STAGGER = {
  char: 0.016,
  word: 0.04,
  item: 0.045,
} as const;

export const MOTION_VIEWPORT = {
  once: true,
  amount: "some" as const,
};
