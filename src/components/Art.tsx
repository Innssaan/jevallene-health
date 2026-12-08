"use client";

import { motion } from "motion/react";

/* Hand-drawn line illustrations. Neutral strokes use currentColor (muted), accents use the red token,
   so every piece follows the theme. All motion is decorative: aria-hidden throughout. */

const draw = (delay = 0, duration = 1.2) => ({
  initial: { pathLength: 0, opacity: 0 },
  animate: { pathLength: 1, opacity: 1 },
  transition: { pathLength: { delay, duration, ease: [0.22, 1, 0.36, 1] as const }, opacity: { delay, duration: 0.2 } },
});
const S = { fill: "none", stroke: "currentColor", strokeWidth: 2.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const A = { ...S, stroke: "var(--accent)" };

/** Login / onboarding hero: a weight plate turning slowly behind a live pulse line. */
export function HeroArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 300" className={`text-muted ${className}`} aria-hidden>
      <motion.g style={{ originX: "200px", originY: "150px" }} animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 60, ease: "linear" }}>
        <circle cx="200" cy="150" r="118" {...S} strokeWidth={1.5} opacity={0.35} />
        <circle cx="200" cy="150" r="104" {...S} strokeWidth={10} opacity={0.12} />
        <circle cx="200" cy="150" r="80" {...S} strokeWidth={1.5} opacity={0.4} strokeDasharray="2 7" />
        <circle cx="200" cy="150" r="20" {...S} strokeWidth={2} opacity={0.6} />
        {[0, 90, 180, 270].map((a) => (
          <rect key={a} x="194" y="52" width="12" height="26" rx="6" {...S} strokeWidth={2} opacity={0.5} transform={`rotate(${a} 200 150)`} />
        ))}
        <text x="200" y="214" textAnchor="middle" fontSize="13" fontWeight="700" letterSpacing="3" fill="currentColor" opacity="0.55">
          20 KG
        </text>
      </motion.g>
      <motion.path d="M8 160 H120 L138 160 L150 118 L166 206 L182 96 L196 184 L208 160 H260 L272 140 L284 160 H392" {...A} strokeWidth={3.5} {...draw(0.3, 1.8)} />
      <motion.circle cx="392" cy="160" r="5" fill="var(--accent)" initial={{ scale: 0 }} animate={{ scale: [0, 1.6, 1] }} transition={{ delay: 2, duration: 0.5 }} />
      <motion.circle cx="392" cy="160" r="5" fill="var(--accent)" animate={{ scale: [1, 3], opacity: [0.5, 0] }} transition={{ delay: 2.4, repeat: Infinity, duration: 1.6 }} />
    </svg>
  );
}

export function DumbbellArt() {
  return (
    <svg viewBox="0 0 160 120" className="size-full text-muted" aria-hidden>
      <motion.g initial={{ rotate: -8 }} animate={{ rotate: [-8, -2, -8] }} transition={{ repeat: Infinity, duration: 3.2, ease: "easeInOut" }} style={{ originX: "80px", originY: "62px" }}>
        <motion.path d="M48 62 H112" {...S} strokeWidth={5} {...draw(0)} />
        <motion.rect x="26" y="40" width="14" height="44" rx="5" {...A} strokeWidth={3} {...draw(0.2, 0.8)} />
        <motion.rect x="38" y="46" width="10" height="32" rx="4" {...S} {...draw(0.35, 0.8)} />
        <motion.rect x="120" y="40" width="14" height="44" rx="5" {...A} strokeWidth={3} {...draw(0.2, 0.8)} />
        <motion.rect x="112" y="46" width="10" height="32" rx="4" {...S} {...draw(0.35, 0.8)} />
      </motion.g>
      <motion.path d="M30 104 H130" {...S} strokeWidth={1.5} opacity={0.4} {...draw(0.6)} />
      {[
        [136, 22],
        [22, 26],
        [148, 70],
      ].map(([x, y], i) => (
        <motion.path key={i} d={`M${x} ${y - 6} V${y + 6} M${x - 6} ${y} H${x + 6}`} {...A} strokeWidth={2} initial={{ scale: 0 }} animate={{ scale: [0, 1, 0.8, 1] }} transition={{ delay: 0.9 + i * 0.2, repeat: Infinity, repeatDelay: 2.4, duration: 0.8 }} style={{ originX: `${x}px`, originY: `${y}px` }} />
      ))}
    </svg>
  );
}

export function RouteArt() {
  return (
    <svg viewBox="0 0 160 120" className="size-full text-muted" aria-hidden>
      <motion.path d="M24 96 C 40 60, 70 100, 84 70 S 120 30, 136 26" {...S} strokeWidth={2} strokeDasharray="1 8" opacity={0.6} {...draw(0, 0.8)} />
      <motion.path d="M24 96 C 40 60, 70 100, 84 70 S 120 30, 136 26" {...A} strokeWidth={3.5} initial={{ pathLength: 0 }} animate={{ pathLength: [0, 1] }} transition={{ delay: 0.5, duration: 2.2, repeat: Infinity, repeatDelay: 1.2, ease: "easeInOut" }} />
      <circle cx="24" cy="96" r="6" {...S} fill="var(--surface)" />
      <motion.g initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3, type: "spring" }}>
        <path d="M136 26 c-9 0 -15 -6 -15 -14 c0 -9 7 -14 15 -14 s15 5 15 14 c0 8 -6 14 -15 14z" transform="translate(0 6)" {...A} strokeWidth={2.5} fill="var(--surface)" />
        <circle cx="136" cy="18" r="4" fill="var(--accent)" />
      </motion.g>
    </svg>
  );
}

export function BowlArt() {
  return (
    <svg viewBox="0 0 160 120" className="size-full text-muted" aria-hidden>
      {[60, 80, 100].map((x, i) => (
        <motion.path key={x} d={`M${x} 46 c-6 -8 6 -12 0 -22`} {...S} strokeWidth={2} opacity={0.6} animate={{ y: [0, -6, 0], opacity: [0, 0.7, 0] }} transition={{ repeat: Infinity, duration: 2.4, delay: i * 0.5 }} />
      ))}
      <motion.path d="M28 58 H132 C132 86 110 104 80 104 C50 104 28 86 28 58Z" {...S} {...draw(0)} />
      <motion.path d="M40 58 C46 48 60 46 70 52 C78 44 94 44 102 52 C110 46 122 50 122 58" {...A} strokeWidth={3} {...draw(0.4)} />
      <motion.path d="M106 20 L136 62 M116 16 L142 58" {...S} strokeWidth={2} {...draw(0.8, 0.6)} />
    </svg>
  );
}

/** Bathroom scale: dial needle swings up and settles, then breathes a little, like a real reading. */
export function ScaleArt() {
  const pivot = { transformBox: "view-box" as const, transformOrigin: "80px 60px" };
  return (
    <svg viewBox="0 0 160 120" className="size-full text-muted" aria-hidden>
      <motion.g initial={{ y: 6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 220, damping: 18 }}>
        <rect x="30" y="20" width="100" height="88" rx="20" {...S} />
        {/* dial window */}
        <path d="M54 60 A26 26 0 0 1 106 60" {...S} strokeWidth={2} />
        {[-60, -30, 0, 30, 60].map((a) => (
          <line key={a} x1="80" y1="38" x2="80" y2="42" {...S} strokeWidth={2} opacity={0.6} transform={`rotate(${a} 80 60)`} />
        ))}
        <motion.line
          x1="80" y1="60" x2="80" y2="40"
          {...A} strokeWidth={3}
          style={pivot}
          initial={{ rotate: -70 }}
          animate={{ rotate: [-70, 34, 6, 18, 12] }}
          transition={{ delay: 0.3, duration: 1.6, ease: "easeOut" }}
        />
        <circle cx="80" cy="60" r="4" fill="var(--accent)" />
        {/* foot pads */}
        <rect x="50" y="76" width="22" height="20" rx="8" {...S} strokeWidth={2} opacity={0.5} />
        <rect x="88" y="76" width="22" height="20" rx="8" {...S} strokeWidth={2} opacity={0.5} />
      </motion.g>
      {/* reading pulse once the needle settles */}
      <motion.circle cx="80" cy="60" r="4" fill="none" stroke="var(--accent)" strokeWidth={2} initial={{ opacity: 0 }} animate={{ r: [4, 14], opacity: [0.6, 0] }} transition={{ delay: 2, duration: 1.2, repeat: Infinity, repeatDelay: 1.4 }} />
    </svg>
  );
}

export function ChartArt() {
  const bars = [34, 52, 44, 70, 62, 86];
  return (
    <svg viewBox="0 0 160 120" className="size-full text-muted" aria-hidden>
      <path d="M24 104 H140" {...S} strokeWidth={1.5} opacity={0.4} />
      {bars.map((h, i) => (
        <motion.rect key={i} x={28 + i * 19} y={104 - h} width="12" height={h} rx="4" fill={i === bars.length - 1 ? "var(--accent)" : "currentColor"} opacity={i === bars.length - 1 ? 1 : 0.25} style={{ originY: "104px" }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.1 + i * 0.08, type: "spring", stiffness: 160, damping: 16 }} />
      ))}
      <motion.path d="M34 66 L53 50 L72 58 L91 32 L110 40 L129 14" {...A} strokeWidth={2.5} {...draw(0.7, 1)} />
    </svg>
  );
}

export function CameraArt() {
  return (
    <svg viewBox="0 0 160 120" className="size-full text-muted" aria-hidden>
      <motion.path d="M40 22 H28 a6 6 0 0 0 -6 6 V40 M120 22 H132 a6 6 0 0 1 6 6 V40 M40 104 H28 a6 6 0 0 1 -6 -6 V86 M120 104 H132 a6 6 0 0 0 6 -6 V86" {...A} strokeWidth={3} {...draw(0)} />
      <motion.circle cx="80" cy="44" r="12" {...S} {...draw(0.3, 0.6)} />
      <motion.path d="M56 96 C58 74 66 64 80 64 C94 64 102 74 104 96" {...S} {...draw(0.5, 0.8)} />
      <motion.circle cx="124" cy="34" r="3" fill="var(--accent)" animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1.4, delay: 1 }} />
    </svg>
  );
}

/** Onboarding step glyphs: small, one idea each. */
export function StepArt({ step }: { step: number }) {
  const glyphs = [
    // 0 profile
    <g key="0">
      <motion.circle cx="80" cy="44" r="18" {...S} {...draw(0)} />
      <motion.path d="M44 104 C46 80 60 68 80 68 C100 68 114 80 116 104" {...S} {...draw(0.3)} />
      <motion.path d="M112 30 l6 6 l12 -14" {...A} strokeWidth={3.5} {...draw(0.8, 0.5)} />
    </g>,
    // 1 body
    <g key="1">
      <motion.path d="M40 104 V20 M40 20 H52 M40 38 H48 M40 56 H52 M40 74 H48 M40 92 H52" {...S} strokeWidth={2} {...draw(0)} />
      <motion.path d="M96 34 a10 10 0 1 0 0.1 0 M96 54 V82 M96 82 L84 104 M96 82 L108 104 M96 60 L80 74 M96 60 L112 74" {...S} {...draw(0.3)} />
      <motion.path d="M70 20 H122" {...A} strokeWidth={3} strokeDasharray="4 5" {...draw(0.9, 0.5)} />
    </g>,
    // 2 goal
    <g key="2">
      {[40, 28, 16].map((r, i) => (
        <motion.circle key={r} cx="80" cy="62" r={r} {...(i === 2 ? A : S)} strokeWidth={i === 2 ? 3 : 2} {...draw(i * 0.2, 0.7)} />
      ))}
      <motion.path d="M124 20 L84 58" {...A} strokeWidth={3} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.8, duration: 0.4 }} />
      <motion.path d="M124 20 l-2 12 m2 -12 l-12 2" {...A} strokeWidth={3} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }} />
    </g>,
    // 3 training
    <g key="3">
      <motion.rect x="26" y="26" width="108" height="78" rx="12" {...S} {...draw(0)} />
      <motion.path d="M26 46 H134 M52 18 V34 M108 18 V34" {...S} strokeWidth={2} {...draw(0.3, 0.6)} />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <motion.circle key={i} cx={38 + i * 14} cy={i % 2 ? 84 : 68} r="4" fill={[0, 2, 4].includes(i) ? "var(--accent)" : "currentColor"} opacity={[0, 2, 4].includes(i) ? 1 : 0.35} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.6 + i * 0.07, type: "spring" }} />
      ))}
    </g>,
  ];
  if (step === 4) return <BowlArt />;
  if (step >= glyphs.length) return <GlowArt />;
  return (
    <svg viewBox="0 0 160 120" className="size-full text-muted" aria-hidden>
      {glyphs[step]}
    </svg>
  );
}

/** Mirror with sparkles: glow-up steps and empty states. */
export function GlowArt({ className = "size-full" }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" className={`${className} text-muted`} aria-hidden>
      <motion.ellipse cx="72" cy="52" rx="30" ry="38" {...S} {...draw(0)} />
      <motion.path d="M72 90 V108 M54 108 H90" {...S} {...draw(0.4, 0.5)} />
      <motion.path d="M58 38 q6 -10 16 -12" {...S} strokeWidth={2} opacity={0.5} {...draw(0.6, 0.4)} />
      {[
        [118, 30, 10],
        [132, 62, 6],
        [108, 84, 5],
      ].map(([x, y, r], i) => (
        <motion.path key={i} d={`M${x} ${y - r} L${x + r * 0.3} ${y - r * 0.3} L${x + r} ${y} L${x + r * 0.3} ${y + r * 0.3} L${x} ${y + r} L${x - r * 0.3} ${y + r * 0.3} L${x - r} ${y} L${x - r * 0.3} ${y - r * 0.3} Z`} fill="var(--accent)" initial={{ scale: 0, opacity: 0 }} animate={{ scale: [0, 1.2, 1], opacity: 1 }} transition={{ delay: 0.8 + i * 0.15, duration: 0.5 }} style={{ transformBox: "fill-box", transformOrigin: "center" }} />
      ))}
    </svg>
  );
}

/** Animated check for completed states (set done, saved). */
export function CheckBurst({ size = 56 }: { size?: number }) {
  return (
    <svg viewBox="0 0 56 56" width={size} height={size} aria-hidden>
      <motion.circle cx="28" cy="28" r="24" fill="var(--accent)" initial={{ scale: 0 }} animate={{ scale: [0, 1.15, 1] }} transition={{ duration: 0.45 }} style={{ originX: "28px", originY: "28px" }} />
      <motion.path d="M17 29 l7 7 l15 -16" fill="none" stroke="#fff" strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.25, duration: 0.35 }} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <motion.circle key={i} cx={28} cy={28} r={2} fill="var(--accent)" initial={{ x: 0, y: 0, opacity: 1 }} animate={{ x: Math.cos(a) * 26, y: Math.sin(a) * 26, opacity: 0 }} transition={{ delay: 0.3, duration: 0.6 }} />;
      })}
    </svg>
  );
}
