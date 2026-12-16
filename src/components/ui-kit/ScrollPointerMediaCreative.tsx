import React, { useEffect, useId, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Eraser, Pencil, Play, Square, X } from "lucide-react";
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";

/* ==================== SCROLL ==================== */

/* 1. Parallax Layers */
export const ParallaxLayers: React.FC<{
  background?: React.ReactNode;
  foreground: React.ReactNode;
  className?: string;
}> = ({ background, foreground, className = "" }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], [-18, 18]);
  const fgY = useTransform(scrollYProgress, [0, 1], [10, -10]);

  if (prefersReduced) {
    return (
      <div ref={ref} className={`relative overflow-hidden ${className}`}>
        {background && <div className="pointer-events-none">{background}</div>}
        <div>{foreground}</div>
      </div>
    );
  }

  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`}>
      {background && (
        <motion.div style={{ y: bgY }} className="pointer-events-none">
          {background}
        </motion.div>
      )}
      <motion.div style={{ y: fgY }}>{foreground}</motion.div>
    </div>
  );
};

/* 2. Scroll Image Reveal */
export const ScrollImageReveal: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = "" }) => {
  const prefersReduced = useReducedMotion();
  if (prefersReduced) {
    return (
      <div className={`overflow-hidden rounded-2xl ${className}`}>
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }
  return (
    <motion.div
      initial={{ clipPath: "inset(10% 0% 10% 0% round 16px)", opacity: 0.4 }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0% round 16px)", opacity: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={`overflow-hidden ${className}`}
    >
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        className="w-full h-full object-cover"
      />
    </motion.div>
  );
};

/* 3. Scroll Progress */
export const ScrollProgress: React.FC<{ className?: string }> = ({
  className = "",
}) => {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      style={{ scaleX, transformOrigin: "0% 50%" }}
      className={`fixed top-0 left-0 right-0 h-[3px] z-50 bg-gradient-to-r from-[#8C5E3C] via-[#C89F72] to-emerald-500 pointer-events-none ${className}`}
    />
  );
};

/* 4. SVG Clip Mask */
export const SvgClipMask: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => {
  const id = useId();
  return (
    <div className={`relative ${className}`}>
      <svg className="w-0 h-0 absolute" aria-hidden="true">
        <defs>
          <clipPath id={id} clipPathUnits="objectBoundingBox">
            <path d="M0.04,0 H0.96 C0.985,0,1,0.025,1,0.06 V0.94 C1,0.975,0.985,1,0.96,1 H0.04 C0.015,1,0,0.975,0,0.94 V0.06 C0,0.025,0.015,0,0.04,0 Z" />
          </clipPath>
        </defs>
      </svg>
      <div style={{ clipPath: `url(#${id})` }}>{children}</div>
    </div>
  );
};

/* 5. SVG Draw On Scroll */
export const SvgDrawOnScroll: React.FC<{ className?: string }> = ({
  className = "",
}) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end center"],
  });
  const pathLength = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  return (
    <div ref={ref} className={`w-full ${className}`}>
      <svg viewBox="0 0 320 44" className="w-full h-11 overflow-visible">
        <path
          d="M 8 28 Q 80 4, 160 22 T 312 16"
          fill="none"
          stroke="rgba(140,94,60,0.28)"
          strokeWidth="2"
        />
        <motion.path
          d="M 8 28 Q 80 4, 160 22 T 312 16"
          fill="none"
          stroke="#8C5E3C"
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{ pathLength }}
        />
      </svg>
    </div>
  );
};

/* ==================== POINTER ==================== */

/* 6. Drawing Cursor */
export const DrawingCursor: React.FC<{ enabled?: boolean }> = ({
  enabled = true,
}) => {
  const prefersReduced = useReducedMotion();
  const [pts, setPts] = useState<Array<{ x: number; y: number }>>([]);
  const active = enabled && !prefersReduced;

  useEffect(() => {
    if (!active) {
      setPts([]);
      return;
    }
    const onMove = (e: MouseEvent) => {
      setPts((prev) => [...prev.slice(-14), { x: e.clientX, y: e.clientY }]);
    };
    window.addEventListener("mousemove", onMove);
    return () => window.removeEventListener("mousemove", onMove);
  }, [active]);

  if (!active || pts.length < 2) return null;
  const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");

  return (
    <svg
      className="fixed inset-0 pointer-events-none z-50 w-screen h-screen"
      aria-hidden="true"
    >
      <path
        d={d}
        fill="none"
        stroke="rgba(140, 94, 60, 0.45)"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/* 7. Fluid Hover Highlight */
export const FluidHoverHighlight: React.FC<{
  items: Array<{ id: string; label: string; onClick?: () => void }>;
  activeId?: string;
  className?: string;
}> = ({ items, activeId, className = "" }) => {
  const [hovered, setHovered] = useState<string | null>(null);
  const uid = useId();
  const current = hovered || activeId;

  return (
    <div
      onMouseLeave={() => setHovered(null)}
      className={`inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#EFE7DA] dark:bg-[#241C16] max-w-full ${className}`}
    >
      {items.map((item) => {
        const isHighlighted = current === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onMouseEnter={() => setHovered(item.id)}
            onClick={item.onClick}
            className="relative px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer"
          >
            {isHighlighted && (
              <motion.span
                layoutId={`fluid-hover-pill-${uid}`}
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-lg bg-[#FAF7F2] dark:bg-[#3A2D22] shadow-sm"
              />
            )}
            <span
              className={`relative z-10 ${
                isHighlighted
                  ? "text-[#231B15] dark:text-[#FAF7F2]"
                  : "text-[#5C4D3F] dark:text-[#A89786]"
              }`}
            >
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};

/* 8. Magnetic Field */
export const MagneticField: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 20 });
  const sy = useSpring(y, { stiffness: 220, damping: 20 });

  return (
    <motion.div
      ref={ref}
      style={{ x: sx, y: sy }}
      onMouseMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * 0.12);
        y.set((e.clientY - (r.top + r.height / 2)) * 0.12);
      }}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* 9. Tilt Card */
export const TiltCard: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => {
  const prefersReduced = useReducedMotion();
  const [rot, setRot] = useState({ rx: 0, ry: 0 });

  return (
    <motion.div
      onMouseMove={(e) => {
        if (prefersReduced) return;
        const r = e.currentTarget.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width - 0.5;
        const py = (e.clientY - r.top) / r.height - 0.5;
        setRot({ rx: -py * 8, ry: px * 8 });
      }}
      onMouseLeave={() => setRot({ rx: 0, ry: 0 })}
      animate={prefersReduced ? undefined : { rotateX: rot.rx, rotateY: rot.ry }}
      transition={{ type: "spring", stiffness: 260, damping: 24 }}
      style={prefersReduced ? undefined : { transformStyle: "preserve-3d" }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* ==================== MEDIA & GALLERY ==================== */

export interface MediaGalleryItem {
  id: string;
  title: string;
  subtitle?: string;
  src: string;
}

/* 10. Coverflow Carousel */
export const CoverflowCarousel: React.FC<{
  items: MediaGalleryItem[];
  onSelect?: (item: MediaGalleryItem) => void;
}> = ({ items, onSelect }) => {
  const [idx, setIdx] = useState(0);
  const prefersReduced = useReducedMotion();
  if (items.length === 0) return null;

  return (
    <div
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft") {
          setIdx((p) => (p - 1 + items.length) % items.length);
        } else if (e.key === "ArrowRight") {
          setIdx((p) => (p + 1) % items.length);
        }
      }}
      aria-label="Platform preview carousel"
      className="space-y-4 focus:outline-none"
    >
      <div className="relative h-52 flex items-center justify-center overflow-hidden">
        {items.map((item, i) => {
          const offset = i - idx;
          const active = offset === 0;
          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => {
                setIdx(i);
                onSelect?.(item);
              }}
              animate={{
                x: offset * 150,
                scale: active ? 1 : 0.82,
                opacity: Math.abs(offset) > 2 ? 0 : active ? 1 : 0.65,
                zIndex: 10 - Math.abs(offset),
                rotateY: prefersReduced ? 0 : offset * -14,
              }}
              transition={{ type: "spring", stiffness: 280, damping: 26 }}
              className="absolute w-64 max-w-[calc(100%-1rem)] h-44 rounded-xl overflow-hidden border border-[#DDD0BE] dark:border-[#3E3125] bg-[#1B1510] shadow-lg cursor-pointer text-left"
            >
              <img
                src={item.src}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover opacity-80"
              />
              <div className="absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-[#14100D]/90 to-transparent text-[#FAF7F2]">
                <div className="text-xs font-bold truncate">{item.title}</div>
                {item.subtitle && (
                  <div className="text-[11px] text-[#C9B9A6] truncate">
                    {item.subtitle}
                  </div>
                )}
              </div>
            </motion.button>
          );
        })}
      </div>

      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => setIdx((p) => (p - 1 + items.length) % items.length)}
          className="p-1.5 rounded-lg border border-[#DDD0BE] dark:border-[#3E3125] cursor-pointer"
          aria-label="Previous slide"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-xs font-mono text-[#7A6A5B] dark:text-[#A89786] tabular-nums">
          {idx + 1} / {items.length}
        </span>
        <button
          type="button"
          onClick={() => setIdx((p) => (p + 1) % items.length)}
          className="p-1.5 rounded-lg border border-[#DDD0BE] dark:border-[#3E3125] cursor-pointer"
          aria-label="Next slide"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

/* 11. Cursor Image Trail */
export const CursorImageTrail: React.FC<{
  images: string[];
  className?: string;
}> = ({ images, className = "" }) => {
  const [trail, setTrail] = useState<
    Array<{ id: number; x: number; y: number; src: string }>
  >([]);
  const idxRef = useRef(0);

  return (
    <div
      onMouseMove={(e) => {
        if (images.length === 0) return;
        const r = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        const src = images[idxRef.current % images.length];
        idxRef.current += 1;
        setTrail((prev) => [
          ...prev.slice(-4),
          { id: idxRef.current, x, y, src },
        ]);
      }}
      className={`relative h-40 rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#F2EAE0] dark:bg-[#1B1510] overflow-hidden flex items-center justify-center ${className}`}
    >
      <span className="text-xs text-[#7A6A5B] dark:text-[#A89786] pointer-events-none">
        Move cursor across stage to spawn media frames
      </span>
      <AnimatePresence>
        {trail.map((item) => (
          <motion.img
            key={item.id}
            src={item.src}
            alt=""
            referrerPolicy="no-referrer"
            initial={{ opacity: 0.9, scale: 0.7 }}
            animate={{ opacity: 0.95, scale: 1 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ duration: 0.4 }}
            style={{ left: item.x - 28, top: item.y - 20 }}
            className="pointer-events-none absolute w-14 h-10 object-cover rounded-md border border-white/40 shadow-md"
          />
        ))}
      </AnimatePresence>
    </div>
  );
};

/* 12. Hover Expand */
export const HoverExpand: React.FC<{
  items: MediaGalleryItem[];
}> = ({ items }) => {
  const [hovered, setHovered] = useState(0);
  return (
    <div className="flex gap-2 h-44 overflow-hidden">
      {items.map((item, i) => (
        <motion.div
          key={item.id}
          onMouseEnter={() => setHovered(i)}
          animate={{ flex: hovered === i ? 3 : 1 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          className="relative rounded-xl overflow-hidden border border-[#DDD0BE] dark:border-[#3A2D22] cursor-pointer min-w-[56px]"
        >
          <img
            src={item.src}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#14100D]/80 via-[#14100D]/20 to-transparent flex items-end p-3">
            <div className="text-xs font-semibold text-[#FAF7F2] truncate">
              {item.title}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
};

/* 13. Hover Image List */
export const HoverImageList: React.FC<{
  items: MediaGalleryItem[];
  onSelect?: (item: MediaGalleryItem) => void;
}> = ({ items, onSelect }) => {
  const [active, setActive] = useState<MediaGalleryItem | null>(null);
  return (
    <div className="relative grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
      <div className="md:col-span-7 divide-y divide-[#E6DBCB] dark:divide-[#3A2D22]">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onMouseEnter={() => setActive(item)}
            onClick={() => onSelect?.(item)}
            className="w-full py-2.5 px-2 text-left flex items-center justify-between gap-4 hover:bg-[#F2EAE0] dark:hover:bg-[#292019] transition-colors cursor-pointer"
          >
            <span className="text-xs font-semibold text-[#231B15] dark:text-[#FAF7F2]">
              {item.title}
            </span>
            <span className="text-[11px] text-[#7A6A5B] dark:text-[#A89786]">{item.subtitle}</span>
          </button>
        ))}
      </div>
      <div className="md:col-span-5 h-36 rounded-xl overflow-hidden border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#EFE7DA] dark:bg-[#1E1813]">
        {(active || items[0]) && (
          <img
            src={(active || items[0]).src}
            alt={(active || items[0]).title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        )}
      </div>
    </div>
  );
};

/* 14. Orbital Image Wheel */
export const OrbitalImageWheel: React.FC<{
  items: MediaGalleryItem[];
}> = ({ items }) => {
  const prefersReduced = useReducedMotion();
  return (
    <div className="relative h-48 flex items-center justify-center overflow-hidden rounded-xl border border-[#3E3125] bg-[#1B1510] text-[#FAF7F2]">
      <div className="text-xs font-semibold z-10 text-center px-3">
        Multi-Surface Copilot Sync
      </div>
      <motion.div
        animate={prefersReduced ? undefined : { rotate: 360 }}
        transition={{ repeat: Infinity, duration: 22, ease: "linear" }}
        className="absolute w-40 h-40 rounded-full border border-dashed border-white/20"
      >
        {items.slice(0, 4).map((item, idx) => {
          const angle = (idx / Math.min(4, items.length)) * Math.PI * 2;
          const r = 74;
          return (
            <div
              key={item.id}
              style={{
                left: 80 + Math.cos(angle) * r - 18,
                top: 80 + Math.sin(angle) * r - 18,
              }}
              className="absolute w-9 h-9 rounded-full overflow-hidden border border-[#D6B892]/60 shadow-md"
            >
              <img
                src={item.src}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          );
        })}
      </motion.div>
    </div>
  );
};

/* 15. Time Machine Stack */
export const TimeMachineStack: React.FC<{
  cards: Array<{ id: string; title: string; subtitle: string }>;
}> = ({ cards }) => {
  const [depth, setDepth] = useState(0);
  if (cards.length === 0) return null;

  return (
    <div className="space-y-3">
      <div className="relative h-36">
        {cards.slice(0, 4).map((card, i) => {
          const offset = (i - depth + cards.length) % cards.length;
          return (
            <motion.div
              key={card.id}
              onClick={() => setDepth((p) => (p + 1) % cards.length)}
              animate={{
                y: offset * 10,
                scale: 1 - offset * 0.05,
                opacity: 1 - offset * 0.22,
                zIndex: cards.length - offset,
              }}
              className="absolute inset-x-0 top-0 p-4 rounded-xl bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#3E3125] shadow-sm cursor-pointer"
            >
              <div className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">
                {card.title}
              </div>
              <div className="text-[11px] text-[#7A6A5B] dark:text-[#A89786] mt-1">
                {card.subtitle}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

/* 16. Video Ambient */
export const VideoAmbient: React.FC<{
  posterSrc: string;
  title: string;
  children?: React.ReactNode;
}> = ({ posterSrc, title, children }) => (
  <div className="relative rounded-2xl overflow-hidden border border-[#3E3125] bg-[#1B1510]">
    <img
      src={posterSrc}
      alt={title}
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover opacity-55 scale-105 blur-xl absolute inset-0 pointer-events-none"
    />
    <div className="relative z-10 p-4">{children}</div>
  </div>
);

/* 17. Video Modal */
export const VideoModal: React.FC<{
  title: string;
  thumbnailSrc: string;
  description: string;
  ctaLabel?: string;
}> = ({ title, thumbnailSrc, description, ctaLabel = "Preview Stage" }) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#231B15] dark:text-[#FAF7F2] bg-[#FAF7F2] dark:bg-[#241C16] border border-[#DDD0BE] dark:border-[#443629] rounded-lg hover:border-[#8C5E3C] cursor-pointer"
      >
        <Play className="w-3.5 h-3.5 fill-current text-[#8C5E3C] dark:text-[#D6B892]" />
        <span>{ctaLabel}</span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-[#14100D]/75 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="max-w-2xl w-full rounded-2xl bg-[#1B1510] border border-[#3E3125] text-[#FAF7F2] overflow-hidden shadow-2xl"
            >
              <div className="px-4 py-3 border-b border-[#34281E] flex items-center justify-between">
                <span className="text-xs font-bold">{title}</span>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1 text-[#A89786] hover:text-[#FAF7F2] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <img
                src={thumbnailSrc}
                alt={title}
                referrerPolicy="no-referrer"
                className="w-full h-auto object-cover"
              />
              <div className="p-4 text-xs text-[#C9B9A6]">{description}</div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

/* ==================== CREATIVE ==================== */

/* 18. Arcade Pixel */
export const ArcadePixel: React.FC<{ label?: string }> = ({
  label = "IVRQELO",
}) => (
  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#1B1510] border-2 border-[#8C5E3C] font-mono text-xs font-bold tracking-widest text-emerald-300 shadow-[3px_3px_0_#8C5E3C]">
    {label}
  </div>
);

/* 19. Pixel Brush Canvas */
export const PixelBrushCanvas: React.FC = () => {
  const [cells, setCells] = useState<boolean[]>(() => Array(48).fill(false));
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-12 gap-1 p-2 rounded-xl bg-[#EFE7DA] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#3A2D22]">
        {cells.map((active, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() =>
              setCells((prev) => prev.map((v, i) => (i === idx ? !v : v)))
            }
            aria-label={`Pixel ${idx + 1}`}
            className={`h-3.5 rounded-sm transition-colors cursor-pointer ${
              active
                ? "bg-[#8C5E3C]"
                : "bg-[#FAF7F2] dark:bg-[#2C221A] hover:bg-[#DFC9B0]"
            }`}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => setCells(Array(48).fill(false))}
        className="text-[11px] font-medium text-[#7A6A5B] hover:text-[#231B15] dark:hover:text-[#FAF7F2] cursor-pointer"
      >
        Clear pixels
      </button>
    </div>
  );
};

/* 20. Ransom Note */
export const RansomNote: React.FC<{ text: string }> = ({ text }) => {
  const styles = [
    "bg-[#2C221B] text-[#FAF7F2] rotate-[-2deg]",
    "bg-[#8C5E3C] text-[#FAF7F2] rotate-[1deg]",
    "bg-emerald-100 text-emerald-900 rotate-[2deg]",
    "bg-[#B6895B] text-[#231B15] rotate-[-1deg]",
  ];
  return (
    <div className="flex flex-wrap gap-1.5">
      {text.split(" ").map((word, idx) => (
        <span
          key={idx}
          className={`px-2 py-0.5 rounded font-bold text-xs shadow-sm ${
            styles[idx % styles.length]
          }`}
        >
          {word}
        </span>
      ))}
    </div>
  );
};

/* 21. Vector Editor Toolbar */
export const VectorEditorToolbar: React.FC<{
  activeTool?: string;
  onSelectTool?: (tool: string) => void;
}> = ({ activeTool: controlled, onSelectTool }) => {
  const [internal, setInternal] = useState("pen");
  const current = controlled || internal;
  const tools = [
    { id: "pen", label: "Pen", icon: <Pencil className="w-3.5 h-3.5" /> },
    { id: "rect", label: "Shape", icon: <Square className="w-3.5 h-3.5" /> },
    { id: "erase", label: "Clear", icon: <Eraser className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF7F2] dark:bg-[#1E1813] border border-[#DDD0BE] dark:border-[#3A2D22] shadow-sm">
      {tools.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => {
            setInternal(t.id);
            onSelectTool?.(t.id);
          }}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
            current === t.id
              ? "bg-[#8C5E3C] text-[#FAF7F2]"
              : "text-[#5C4D3F] dark:text-[#C9B9A6] hover:bg-[#EFE7DA] dark:hover:bg-[#292019]"
          }`}
        >
          {t.icon}
          <span>{t.label}</span>
        </button>
      ))}
    </div>
  );
};
