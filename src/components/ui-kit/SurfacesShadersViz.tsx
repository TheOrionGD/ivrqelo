import React, { useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

/* ==================== SURFACES & SHADERS ==================== */

/* 1. ASCII Render */
export const AsciiRender: React.FC<{
  lines?: string[];
  className?: string;
}> = ({
  lines = [
    "  .:: Ivrqelo ::.  ",
    " [MIC] ──> [VAD] ──> [JSON]",
    " [JD ] ──> [LLM] ──> [CUE ]",
  ],
  className = "",
}) => (
  <pre
    className={`font-mono text-[11px] leading-snug p-3 rounded-xl bg-[#1B1510] text-emerald-300 border border-[#3E3125] overflow-x-auto select-all ${className}`}
  >
    {lines.join("\n")}
  </pre>
);

/* 2. Aurora Curtain */
export const AuroraCurtain: React.FC<{
  className?: string;
  children?: React.ReactNode;
}> = ({ className = "", children }) => {
  const prefersReduced = useReducedMotion();
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-24 left-1/4 w-[520px] h-[220px] rounded-full bg-gradient-to-r from-[#C89F72]/25 via-[#8C5E3C]/20 to-amber-300/20 blur-3xl ${
          prefersReduced ? "" : "animate-pulse"
        }`}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
};

/* 3. Border Beam */
export const BorderBeam: React.FC<{
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  active?: boolean;
}> = ({ children, className = "", innerClassName = "bg-[#FAF7F2] dark:bg-[#1B1510]", active = true }) => (
  <div className={`relative p-[1px] rounded-2xl overflow-hidden ${className}`}>
    {active && (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-[120%] bg-[conic-gradient(from_0deg,transparent_0_290deg,#8C5E3C_330deg,#D6B892_355deg,transparent_360deg)] animate-ivrqelo-spin-slow opacity-75"
      />
    )}
    <div className={`relative rounded-[15px] h-full ${innerClassName}`}>
      {children}
    </div>
  </div>
);

/* 4. Dither Image */
export const DitherImage: React.FC<{
  src: string;
  alt: string;
  className?: string;
}> = ({ src, alt, className = "" }) => (
  <div className={`relative overflow-hidden rounded-xl ${className}`}>
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover contrast-125 grayscale-[30%]"
    />
    <div
      aria-hidden="true"
      style={{
        backgroundImage:
          "radial-gradient(rgba(35,27,21,0.45) 1px, transparent 1px)",
        backgroundSize: "4px 4px",
      }}
      className="pointer-events-none absolute inset-0"
    />
  </div>
);

/* 5. Emboss Surface */
export const EmbossSurface: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <div
    className={`rounded-xl bg-[#F2EAE0] dark:bg-[#241C15] border border-[#FAF7F2]/80 dark:border-white/10 shadow-[inset_1px_1px_2px_rgba(255,255,255,0.85),inset_-1px_-1px_2px_rgba(35,27,21,0.08)] dark:shadow-[inset_1px_1px_2px_rgba(255,255,255,0.06),inset_-1px_-1px_3px_rgba(0,0,0,0.45)] ${className}`}
  >
    {children}
  </div>
);

/* 6. Glass Card */
export const GlassCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  dark?: boolean;
}> = ({ children, className = "", dark = false }) => (
  <div
    className={`rounded-xl backdrop-blur-md border ${
      dark
        ? "bg-[#1E1813]/75 border-white/15 text-[#F5EFE6]"
        : "bg-[#FAF7F2]/75 dark:bg-[#1E1813]/75 border-[#DDD0BE]/80 dark:border-white/15"
    } ${className}`}
  >
    {children}
  </div>
);

/* 7. Gooey Filter */
export const GooeyFilter: React.FC<{ id?: string }> = ({ id = "ivrqelo-goo" }) => (
  <svg className="sr-only pointer-events-none" aria-hidden="true">
    <defs>
      <filter id={id}>
        <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
        <feColorMatrix
          in="blur"
          mode="matrix"
          values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 18 -7"
          result="goo"
        />
        <feComposite in="SourceGraphic" in2="goo" operator="atop" />
      </filter>
    </defs>
  </svg>
);

/* 8. Gravity Stars */
export const GravityStars: React.FC<{
  className?: string;
  starCount?: number;
}> = ({ className = "", starCount = 26 }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReduced = useReducedMotion();
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = (canvas.width = canvas.offsetWidth || 320);
    let h = (canvas.height = canvas.offsetHeight || 160);
    const stars = Array.from({ length: starCount }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      r: 1 + Math.random() * 1.4,
    }));

    const ro =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(() => {
            if (!canvas) return;
            const nextW = canvas.offsetWidth || 320;
            const nextH = canvas.offsetHeight || 160;
            if (nextW !== w || nextH !== h) {
              w = canvas.width = nextW;
              h = canvas.height = nextH;
            }
          })
        : null;
    ro?.observe(canvas);

    let raf = 0;
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        if (!prefersReduced && mouseRef.current.active) {
          const dx = mouseRef.current.x - s.x;
          const dy = mouseRef.current.y - s.y;
          const dist = Math.hypot(dx, dy) || 1;
          if (dist < 110) {
            s.vx += (dx / dist) * 0.04;
            s.vy += (dy / dist) * 0.04;
          }
        }
        if (!prefersReduced) {
          s.vx *= 0.985;
          s.vy *= 0.985;
          s.x = (s.x + s.vx + w) % w;
          s.y = (s.y + s.vy + h) % h;
        }
        ctx.fillStyle = "rgba(214, 184, 146, 0.78)";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!prefersReduced) {
        raf = requestAnimationFrame(draw);
      }
    };
    draw();
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [starCount, prefersReduced]);

  return (
    <canvas
      ref={canvasRef}
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        mouseRef.current = {
          x: e.clientX - rect.left,
          y: e.clientY - rect.top,
          active: true,
        };
      }}
      onMouseLeave={() => {
        mouseRef.current.active = false;
      }}
      className={`w-full h-36 rounded-xl bg-[#1B1510] border border-[#3E3125] ${className}`}
    />
  );
};

/* 9. Holographic Foil */
export const HolographicFoil: React.FC<{
  children: React.ReactNode;
  className?: string;
  darkSurface?: boolean;
}> = ({ children, className = "", darkSurface = false }) => {
  const [pos, setPos] = useState({ x: 50, y: 50 });
  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setPos({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
        });
      }}
      style={{
        backgroundColor: darkSurface ? "#1F1712" : undefined,
        backgroundImage: darkSurface
          ? `radial-gradient(circle at ${pos.x}% ${pos.y}%, rgba(200,159,114,0.22), rgba(140,94,60,0.10) 40%, transparent 72%), linear-gradient(160deg, rgba(48,36,26,0.96), rgba(24,18,14,0.99))`
          : `radial-gradient(circle at ${pos.x}% ${pos.y}%, rgba(200,159,114,0.22), rgba(140,94,60,0.12) 38%, transparent 72%)`,
      }}
      className={`relative rounded-xl border border-[#DDD0BE] dark:border-[#3E3125] transition-[background-image] ${className}`}
    >
      {children}
    </div>
  );
};

/* 10. Liquid Metal */
export const LiquidMetal: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <div
    className={`rounded-xl p-[1px] bg-gradient-to-br from-[#D4C3AD] via-[#8C5E3C] to-[#E6DBCB] dark:from-[#5C4D3F] dark:via-[#C89F72] dark:to-[#4A3B2D] shadow-sm ${className}`}
  >
    <div className="rounded-[11px] bg-[#FAF7F2] dark:bg-[#1B1510] h-full">
      {children}
    </div>
  </div>
);

/* 11. Orb */
export const Orb: React.FC<{
  size?: number;
  active?: boolean;
  className?: string;
}> = ({ size = 56, active = true, className = "" }) => {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      style={{ width: size, height: size }}
      animate={active && !prefersReduced ? { scale: [1, 1.07, 1] } : { scale: 1 }}
      transition={{ repeat: Infinity, duration: 2.8, ease: "easeInOut" }}
      className={`rounded-full bg-[radial-gradient(circle_at_30%_30%,#E5C6A0,#8C5E3C_55%,#2C221B)] shadow-[0_0_24px_rgba(140,94,60,0.45)] ${className}`}
      aria-hidden="true"
    />
  );
};

/* 12. Pixel Flow Field */
export const PixelFlowField: React.FC<{ className?: string }> = ({
  className = "",
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const prefersReduced = useReducedMotion();
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const w = (canvas.width = 320);
    const h = (canvas.height = 120);
    let t = 0;
    let raf = 0;

    const render = () => {
      t += 0.03;
      ctx.fillStyle = "rgba(27, 21, 16, 0.25)";
      ctx.fillRect(0, 0, w, h);
      for (let x = 8; x < w; x += 16) {
        for (let y = 8; y < h; y += 16) {
          const angle = Math.sin(x * 0.03 + t) + Math.cos(y * 0.04 - t);
          ctx.fillStyle = `hsla(${30 + angle * 14}, 55%, 64%, 0.78)`;
          ctx.fillRect(
            x + Math.cos(angle) * 3,
            y + Math.sin(angle) * 3,
            3,
            3
          );
        }
      }
      if (!prefersReduced) {
        raf = requestAnimationFrame(render);
      }
    };
    render();
    return () => cancelAnimationFrame(raf);
  }, [prefersReduced]);

  return (
    <canvas
      ref={canvasRef}
      className={`w-full h-28 rounded-xl border border-[#3E3125] bg-[#1B1510] ${className}`}
    />
  );
};

/* 13. Progressive Blur */
export const ProgressiveBlur: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => (
  <div className={`relative ${className}`}>
    {children}
    <div
      aria-hidden="true"
      className="pointer-events-none sticky bottom-0 h-8 -mt-8 bg-gradient-to-t from-[#FAF7F2] dark:from-[#1B1510] to-transparent backdrop-blur-[1.5px]"
    />
  </div>
);

/* 14. Shader Tint */
export const ShaderTint: React.FC<{
  children: React.ReactNode;
  tintClass?: string;
  className?: string;
}> = ({
  children,
  tintClass = "from-[#C89F72]/15 via-[#8C5E3C]/5 to-transparent",
  className = "",
}) => (
  <div className={`relative overflow-hidden rounded-xl ${className}`}>
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${tintClass}`}
    />
    <div className="relative z-10">{children}</div>
  </div>
);

/* 15. Squircle */
export const Squircle: React.FC<{
  children: React.ReactNode;
  className?: string;
}> = ({ children, className = "" }) => {
  const clipId = useId();
  return (
    <div className={`relative ${className}`}>
      <svg className="w-0 h-0 absolute" aria-hidden="true">
        <defs>
          <clipPath id={clipId} clipPathUnits="objectBoundingBox">
            <path d="M 0,0.5 C 0,0.06 0.06,0 0.5,0 0.94,0 1,0.06 1,0.5 1,0.94 0.94,1 0.5,1 0.06,1 0,0.94 0,0.5 Z" />
          </clipPath>
        </defs>
      </svg>
      <div style={{ clipPath: `url(#${clipId})` }}>{children}</div>
    </div>
  );
};

/* ==================== DATA VIZ ==================== */

/* 16. Dither Chart */
export interface DitherChartDatum {
  label: string;
  value: number;
  max?: number;
}

export const DitherChart: React.FC<{
  data: DitherChartDatum[];
  title?: string;
  className?: string;
}> = ({ data, title = "Performance Rubric Telemetry", className = "" }) => {
  const patternId = useId();
  const prefersReduced = useReducedMotion();

  return (
    <div
      className={`rounded-xl border border-[#DDD0BE] dark:border-[#3A2D22] bg-[#FAF7F2] dark:bg-[#1E1813] p-5 space-y-4 ${className}`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-[#231B15] dark:text-[#FAF7F2]">
          {title}
        </span>
        <span className="text-[11px] font-mono text-[#7A6A5B] dark:text-[#A89786] tabular-nums">
          {data.length} metrics
        </span>
      </div>

      {data.length === 0 ? (
        <div className="py-8 text-center text-xs text-[#7A6A5B] dark:text-[#A89786]">
          Complete a session to plot scores here.
        </div>
      ) : (
        <>
          <svg className="w-0 h-0 absolute pointer-events-none" aria-hidden="true">
            <defs>
              <pattern
                id={patternId}
                width="6"
                height="6"
                patternUnits="userSpaceOnUse"
              >
                <circle cx="2" cy="2" r="1.2" fill="rgba(255,255,255,0.42)" />
              </pattern>
            </defs>
          </svg>
          <div className="space-y-3">
            {data.map((d, idx) => {
              const ratio = Math.max(
                0,
                Math.min(1, d.value / (d.max || 100))
              );
              return (
                <div key={`${d.label}-${d.value}`} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#4C4034] dark:text-[#D5C6B5] truncate">
                      {d.label}
                    </span>
                    <span className="font-mono font-semibold text-[#231B15] dark:text-[#FAF7F2] tabular-nums">
                      {d.value}
                    </span>
                  </div>
                  <div className="relative h-5 w-full rounded-md bg-[#EFE7DA] dark:bg-[#292019] overflow-hidden">
                    <motion.div
                      initial={prefersReduced ? false : { scaleX: 0 }}
                      animate={{ scaleX: ratio }}
                      transition={{
                        duration: prefersReduced ? 0 : 0.45,
                        delay: prefersReduced ? 0 : idx * 0.04,
                        ease: [0.22, 1, 0.36, 1],
                      }}
                      style={{ transformOrigin: "left" }}
                      className="relative h-full w-full rounded-md bg-gradient-to-r from-[#8C5E3C] to-[#C89F72]"
                    >
                      <svg className="w-full h-full" aria-hidden="true">
                        <rect
                          width="100%"
                          height="100%"
                          fill={`url(#${patternId})`}
                        />
                      </svg>
                    </motion.div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
