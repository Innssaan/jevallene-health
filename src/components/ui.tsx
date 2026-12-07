"use client";

import { animate, motion, useInView, useMotionValue, useTransform, type HTMLMotionProps } from "motion/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ---------- layout ---------- */

export const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.04, delayChildren: 0.03 } },
};
export const rise = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE } },
};

export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className={className}>
      {children}
    </motion.div>
  );
}

export function Card({ children, className = "", hover = true, ...rest }: HTMLMotionProps<"section"> & { hover?: boolean }) {
  return (
    <motion.section
      variants={rise}
      whileHover={hover ? { y: -2, transition: { type: "spring", stiffness: 400, damping: 30 } } : undefined}
      className={`relative min-w-0 rounded-xl border border-line bg-surface/80 p-4 transition-colors duration-200 ${hover ? "hover:!border-fg/20" : ""} ${className}`}
      {...rest}
    >
      {children}
    </motion.section>
  );
}

export function CardHead({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="text-[13px] font-semibold text-muted">{title}</h2>
      {action}
    </div>
  );
}

export function PageTitle({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <motion.h1
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="display text-[26px] sm:text-[30px]"
        >
          {title}
        </motion.h1>
        {sub && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }} className="mt-1 text-[13px] text-muted">
            {sub}
          </motion.p>
        )}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/* ---------- buttons ---------- */

export function Btn({ children, variant = "primary", className = "", ...rest }: HTMLMotionProps<"button"> & { variant?: "primary" | "ghost" | "light" }) {
  const v =
    variant === "primary"
      ? "bg-accent text-white hover:brightness-110"
      : variant === "light"
        ? "bg-fg text-bg"
        : "border border-line text-fg hover:bg-fg/5";
  return (
    <motion.button whileTap={{ scale: 0.97 }} whileHover={{ y: -1 }} className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3.5 text-[13px] font-medium transition ${v} ${className}`} {...rest}>
      {children}
    </motion.button>
  );
}

/* ---------- numbers ---------- */

export function CountUp({ value, decimals = 0, className = "", duration = 1.1 }: { value: number; decimals?: number; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const mv = useMotionValue(0);
  const text = useTransform(mv, (v) => v.toLocaleString("id-ID", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  useEffect(() => {
    if (!inView) return;
    const c = animate(mv, value, { duration, ease: EASE });
    return () => c.stop();
  }, [inView, value, mv, duration]);
  return (
    <motion.span ref={ref} className={`num ${className}`}>
      {text}
    </motion.span>
  );
}

/* ---------- progress ---------- */

export function Ring({ value, size = 96, stroke = 9, color = "var(--accent)", children, label }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode; label: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - v) }}
          transition={{ duration: 1.3, ease: EASE, delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Bar({ value, color = "var(--accent)", h = 8, delay = 0 }: { value: number; color?: string; h?: number; delay?: number }) {
  return (
    <div className="w-full overflow-hidden rounded-full bg-surface-2" style={{ height: h }}>
      <motion.div
        className="h-full rounded-full"
        style={{ background: color, originX: 0 }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: Math.max(0, Math.min(1, value)) }}
        transition={{ duration: 1.1, ease: EASE, delay: 0.2 + delay }}
      />
    </div>
  );
}

export function MacroRow({ label, now, max, unit = "g", color, delay }: { label: string; now: number; max: number; unit?: string; color?: string; delay?: number }) {
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-[13px]">
        <span className="font-semibold">{label}</span>
        <span className="text-muted">
          <span className="num text-[15px] text-fg">{Math.round(now)}</span> / {max} {unit}
        </span>
      </div>
      <Bar value={now / max} color={color} delay={delay} />
    </div>
  );
}

/* ---------- charts ---------- */

export function LineChart({
  data,
  labels,
  height = 200,
  color = "var(--accent)",
  format = (v: number) => String(v),
  invert = false,
  ariaLabel,
}: {
  data: number[];
  labels?: string[];
  height?: number;
  color?: string;
  format?: (v: number) => string;
  invert?: boolean;
  ariaLabel: string;
}) {
  const id = useId();
  const W = 600;
  const pad = 12;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const pts = data.map((v, i) => {
    const x = pad + (i * (W - pad * 2)) / (data.length - 1);
    const t = (v - min) / span;
    const y = pad + (invert ? t : 1 - t) * (height - pad * 2 - 18);
    return [x, y] as const;
  });
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const area = `${d} L${pts.at(-1)![0]},${height - 18} L${pts[0][0]},${height - 18} Z`;
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true });

  return (
    <div className="relative">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${height}`}
        className="w-full"
        style={{ height }}
        role="img"
        aria-label={ariaLabel}
        onMouseLeave={() => setHover(null)}
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * W;
          let best = 0;
          pts.forEach((p, i) => Math.abs(p[0] - x) < Math.abs(pts[best][0] - x) && (best = i));
          setHover(best);
        }}
      >
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.28" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={0} x2={W} y1={f * (height - 18)} y2={f * (height - 18)} stroke="var(--line)" strokeDasharray="3 5" />
        ))}
        <motion.path d={area} fill={`url(#g${id})`} initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ delay: 0.8, duration: 0.6 }} />
        <motion.path
          d={d}
          fill="none"
          stroke={color}
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={inView ? { pathLength: 1 } : {}}
          transition={{ duration: 1.4, ease: EASE }}
        />
        <motion.circle cx={pts.at(-1)![0]} cy={pts.at(-1)![1]} r={6} fill={color} initial={{ scale: 0 }} animate={inView ? { scale: [0, 1.4, 1] } : {}} transition={{ delay: 1.3 }} />
        {hover !== null && (
          <g>
            <line x1={pts[hover][0]} x2={pts[hover][0]} y1={0} y2={height - 18} stroke="var(--muted)" strokeWidth={1} />
            <circle cx={pts[hover][0]} cy={pts[hover][1]} r={5} fill="var(--bg)" stroke={color} strokeWidth={3} />
          </g>
        )}
        {labels?.map((l, i) =>
          l ? (
            <text key={i} x={pts[i][0]} y={height - 2} textAnchor="middle" fontSize="11" fill="var(--muted)">
              {l}
            </text>
          ) : null,
        )}
      </svg>
      {hover !== null && (
        <div
          className="pointer-events-none absolute -top-2 rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] font-semibold"
          style={{ left: `${(pts[hover][0] / W) * 100}%`, transform: "translate(-50%,-100%)" }}
        >
          {format(data[hover])}
        </div>
      )}
    </div>
  );
}

export function BarChart({ series, labels, height = 180, ariaLabel }: { series: { values: number[]; color: string; name: string }[]; labels: string[]; height?: number; ariaLabel: string }) {
  const max = Math.max(...series.flatMap((s) => s.values)) * 1.1;
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  return (
    <div ref={ref} role="img" aria-label={ariaLabel}>
      <div className="flex items-end gap-3" style={{ height }}>
        {labels.map((_, i) => (
          <div key={i} className="flex h-full flex-1 items-end justify-center gap-1.5">
            {series.map((s, si) => (
              <motion.div
                key={si}
                title={`${s.name}: ${s.values[i]}`}
                className="w-full max-w-9 rounded-t-md"
                style={{ background: s.color, originY: 1, height: `${(s.values[i] / max) * 100}%` }}
                initial={{ scaleY: 0 }}
                animate={inView ? { scaleY: 1 } : {}}
                transition={{ duration: 0.8, ease: EASE, delay: i * 0.08 + si * 0.04 }}
                whileHover={{ filter: "brightness(1.2)" }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-3 text-center text-xs text-muted">
        {labels.map((l) => (
          <span key={l} className="flex-1">
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- controls ---------- */

export function Segmented<T extends string>({ options, value, onChange, label, id }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void; label: string; id: string }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-0.5 rounded-lg border border-line p-0.5">
      {options.map((o) => (
        <button
          key={o.value}
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={`relative h-8 rounded-md px-3 text-[12px] font-medium transition-colors ${o.value === value ? "text-fg" : "text-muted hover:text-fg"}`}
        >
          {o.value === value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-md bg-surface-2 ring-1 ring-line" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={`relative h-[30px] w-[52px] shrink-0 rounded-full transition-colors duration-300 ${on ? "bg-accent" : "bg-surface-2 ring-1 ring-line"}`}
    >
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className={`absolute top-[3px] size-6 rounded-full bg-white shadow ${on ? "right-[3px]" : "left-[3px]"}`} />
    </button>
  );
}

export function Chip({ active, children, onClick }: { active?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <motion.button
      whileTap={{ scale: 0.94 }}
      onClick={onClick}
      aria-pressed={active}
      className={`h-8 rounded-full px-3 text-[12px] font-medium transition-colors ${active ? "bg-fg text-bg" : "border border-line text-muted hover:text-fg"}`}
    >
      {children}
    </motion.button>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "accent" }) {
  const t = { neutral: "bg-surface-2 text-fg", good: "bg-good/15 text-good", warn: "bg-warn/15 text-warn", accent: "bg-accent/15 text-accent-ink" }[tone];
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${t}`}>{children}</span>;
}
