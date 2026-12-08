"use client";

import { AnimatePresence, animate, motion, useInView, useMotionValue, useTransform, type HTMLMotionProps } from "motion/react";
import { useEffect, useId, useRef, useState, type InputHTMLAttributes, type ReactNode } from "react";
import { I } from "./icons";

export const EASE = [0.22, 1, 0.36, 1] as const;

/* ---------- layout ---------- */

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.045, delayChildren: 0.02 } } };
export const rise = { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } } };

export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className={className}>
      {children}
    </motion.div>
  );
}

export function Card({ children, className = "", ...rest }: HTMLMotionProps<"section">) {
  return (
    <motion.section variants={rise} className={`glass relative min-w-0 rounded-[26px] p-4 ${className}`} {...rest}>
      {children}
    </motion.section>
  );
}

export function CardHead({ title, action, sub }: { title: ReactNode; action?: ReactNode; sub?: ReactNode }) {
  return (
    <div className="mb-3 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h2 className="text-[14px] font-semibold">{title}</h2>
        {sub && <p className="text-[12px] text-muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function PageTitle({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: EASE }} className="display text-[22px] sm:text-[24px]">
          {title}
        </motion.h1>
        {sub && (
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.15 }} className="mt-0.5 text-[13px] text-muted">
            {sub}
          </motion.p>
        )}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

/* ---------- buttons ---------- */

export function Btn({ children, variant = "primary", size = "md", className = "", ...rest }: HTMLMotionProps<"button"> & { variant?: "primary" | "ghost" | "light" | "soft"; size?: "sm" | "md" | "lg" }) {
  const v = {
    primary: "bg-accent text-white hover:brightness-110 shadow-[0_6px_20px_-8px_var(--accent)]",
    light: "bg-fg text-bg hover:opacity-90",
    ghost: "border border-line text-fg hover:bg-fg/5",
    soft: "bg-surface-2 text-fg hover:bg-line",
  }[variant];
  const h = { sm: "h-8 px-3 text-[12px]", md: "h-10 px-4 text-[13px]", lg: "h-12 px-5 text-[14px]" }[size];
  return (
    <motion.button whileTap={{ scale: 0.97 }} className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl font-semibold transition disabled:pointer-events-none disabled:opacity-40 ${h} ${v} ${className}`} {...rest}>
      {children}
    </motion.button>
  );
}

export function IconBtn({ children, label, onClick, className = "" }: { children: ReactNode; label: string; onClick?: () => void; className?: string }) {
  return (
    <motion.button whileTap={{ scale: 0.88 }} onClick={onClick} aria-label={label} className={`relative grid size-9 place-items-center rounded-xl text-muted transition-colors hover:bg-fg/5 hover:text-fg ${className}`}>
      {children}
    </motion.button>
  );
}

/* ---------- numbers ---------- */

export function CountUp({ value, decimals = 0, className = "", duration = 0.9 }: { value: number; decimals?: number; className?: string; duration?: number }) {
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
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-2)" strokeWidth={stroke} />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - v) }} transition={{ duration: 1.1, ease: EASE }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Bar({ value, color = "var(--accent)", h = 6, delay = 0 }: { value: number; color?: string; h?: number; delay?: number }) {
  return (
    <div className="w-full overflow-hidden rounded-full bg-surface-2" style={{ height: h }}>
      <motion.div className="h-full rounded-full" style={{ background: color, originX: 0 }} initial={{ scaleX: 0 }} animate={{ scaleX: Math.max(0, Math.min(1, value)) }} transition={{ duration: 0.9, ease: EASE, delay }} />
    </div>
  );
}

/** label · value / target with a thin bar: the one way this app shows "x of y". */
export function Meter({ label, now, max, unit = "", color, decimals = 0, delay }: { label: string; now: number; max: number; unit?: string; color?: string; decimals?: number; delay?: number }) {
  const f = (n: number) => n.toLocaleString("id-ID", { maximumFractionDigits: decimals, minimumFractionDigits: decimals });
  return (
    <div className="min-w-0">
      <div className="mb-1.5 flex flex-col text-[12px]">
        <span className="text-muted">{label}</span>
        <span className="whitespace-nowrap">
          <span className="num text-[14px]">{f(now)}</span>
          <span className="text-muted">
            {" "}/ {f(max)}
            {unit}
          </span>
        </span>
      </div>
      <Bar value={max ? now / max : 0} color={color} delay={delay} />
    </div>
  );
}

/* ---------- charts ---------- */

export function LineChart({ data, labels, height = 160, color = "var(--accent)", format = (v: number) => String(v), ariaLabel, target }: { data: number[]; labels?: string[]; height?: number; color?: string; format?: (v: number) => string; ariaLabel: string; target?: number }) {
  const id = useId();
  const W = 600;
  const pad = 10;
  const all = target !== undefined ? [...data, target] : data;
  const min = Math.min(...all);
  const max = Math.max(...all);
  const span = max - min || 1;
  const yOf = (v: number) => pad + (1 - (v - min) / span) * (height - pad * 2 - 16);
  const pts = data.map((v, i) => [pad + (i * (W - pad * 2)) / Math.max(1, data.length - 1), yOf(v)] as const);
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");
  const area = `${d} L${pts.at(-1)![0]},${height - 16} L${pts[0][0]},${height - 16} Z`;
  const [hover, setHover] = useState<number | null>(null);
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true });

  return (
    <div className="relative">
      <svg
        ref={ref}
        viewBox={`0 0 ${W} ${height}`}
        preserveAspectRatio="none"
        className="w-full touch-none"
        style={{ height }}
        role="img"
        aria-label={ariaLabel}
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const x = ((e.clientX - r.left) / r.width) * W;
          let best = 0;
          pts.forEach((p, i) => Math.abs(p[0] - x) < Math.abs(pts[best][0] - x) && (best = i));
          setHover(best);
        }}
      >
        <defs>
          <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.22" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        {target !== undefined && <line x1={0} x2={W} y1={yOf(target)} y2={yOf(target)} stroke="var(--muted)" strokeDasharray="4 6" vectorEffect="non-scaling-stroke" opacity={0.6} />}
        <motion.path d={area} fill={`url(#g${id})`} initial={{ opacity: 0 }} animate={inView ? { opacity: 1 } : {}} transition={{ delay: 0.6, duration: 0.5 }} />
        <motion.path d={d} fill="none" stroke={color} strokeWidth={2.2} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={inView ? { pathLength: 1 } : {}} transition={{ duration: 1.1, ease: EASE }} />
        {hover !== null && <line x1={pts[hover][0]} x2={pts[hover][0]} y1={0} y2={height - 16} stroke="var(--muted)" strokeWidth={1} vectorEffect="non-scaling-stroke" opacity={0.5} />}
      </svg>
      {/* axis labels in HTML: svg text would stretch with preserveAspectRatio="none" */}
      {labels?.map((l, i) =>
        l ? (
          <span key={i} aria-hidden className={`pointer-events-none absolute bottom-0 whitespace-nowrap text-[10px] leading-none text-muted ${i === 0 ? "" : i === labels.length - 1 ? "-translate-x-full" : "-translate-x-1/2"}`} style={{ left: `${(pts[i][0] / W) * 100}%` }}>
            {l}
          </span>
        ) : null,
      )}
      {/* end dot + hover dot are HTML so they stay round when the svg stretches */}
      {pts.length > 0 && (
        <motion.span initial={{ scale: 0 }} animate={inView ? { scale: 1 } : {}} transition={{ delay: 1, type: "spring" }} className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-4 ring-[color-mix(in_srgb,var(--accent)_25%,transparent)]" style={{ left: `${(pts.at(-1)![0] / W) * 100}%`, top: pts.at(-1)![1], background: color }} />
      )}
      {hover !== null && (
        <div className="pointer-events-none absolute -translate-x-1/2 -translate-y-full glass rounded-md bg-bg/95 px-2 py-0.5 text-[11px] font-semibold shadow-lg" style={{ left: `${(pts[hover][0] / W) * 100}%`, top: pts[hover][1] - 8 }}>
          {format(data[hover])}
          {labels?.[hover] ? <span className="ml-1 font-normal text-muted">{labels[hover]}</span> : null}
        </div>
      )}
    </div>
  );
}

/** Simple vertical bars; `highlight` marks one bar (e.g. today). */
export function Bars({ values, labels, height = 96, highlight, format = (v: number) => String(v), ariaLabel, color = "var(--accent)" }: { values: number[]; labels: string[]; height?: number; highlight?: number; format?: (v: number) => string; ariaLabel: string; color?: string }) {
  const max = Math.max(1, ...values);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true });
  return (
    <div ref={ref} role="img" aria-label={ariaLabel}>
      <div className="flex items-end gap-1.5" style={{ height }}>
        {values.map((v, i) => (
          <div key={i} className="group relative flex h-full flex-1 items-end">
            <motion.div
              className="w-full rounded-md"
              style={{ height: `${Math.max(v ? 6 : 3, (v / max) * 100)}%`, originY: 1, background: v ? (highlight === undefined || highlight === i ? color : `color-mix(in srgb, ${color} 45%, var(--surface-2))`) : "var(--surface-2)" }}
              initial={{ scaleY: 0 }}
              animate={inView ? { scaleY: 1 } : {}}
              transition={{ duration: 0.6, ease: EASE, delay: i * 0.04 }}
            />
            {v > 0 && <span className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold opacity-0 transition-opacity group-hover:opacity-100">{format(v)}</span>}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5 text-center text-[10px] text-muted">
        {labels.map((l, i) => (
          <span key={i} className={`flex-1 ${highlight === i ? "font-semibold text-fg" : ""}`}>
            {l}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------- controls ---------- */

export function Segmented<T extends string>({ options, value, onChange, label, id, full }: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; label: string; id: string; full?: boolean }) {
  return (
    <div role="group" aria-label={label} className={`flex gap-0.5 rounded-xl bg-surface-2 p-0.5 ${full ? "w-full" : ""}`}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)} className={`relative h-8 rounded-[10px] px-3 text-[12px] font-medium transition-colors ${full ? "flex-1" : ""} ${o.value === value ? "text-fg" : "text-muted hover:text-fg"}`}>
          {o.value === value && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-[10px] bg-surface shadow-sm ring-1 ring-line" transition={{ type: "spring", stiffness: 500, damping: 38 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={`relative h-6 w-10 shrink-0 rounded-full transition-colors duration-300 ${on ? "bg-accent" : "bg-surface-2 ring-1 ring-line"}`}>
      <motion.span layout transition={{ type: "spring", stiffness: 600, damping: 32 }} className={`absolute top-[3px] size-[18px] rounded-full bg-white shadow ${on ? "right-[3px]" : "left-[3px]"}`} />
    </button>
  );
}

export function Chip({ active, children, onClick }: { active?: boolean; children: ReactNode; onClick?: () => void }) {
  return (
    <motion.button whileTap={{ scale: 0.94 }} onClick={onClick} aria-pressed={active} className={`h-8 shrink-0 rounded-full px-3 text-[12px] font-medium transition-colors ${active ? "bg-fg text-bg" : "bg-surface-2 text-muted hover:text-fg"}`}>
      {children}
    </motion.button>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "warn" | "accent" }) {
  const t = { neutral: "bg-surface-2 text-muted", good: "bg-good/15 text-good", warn: "bg-warn/15 text-warn", accent: "bg-accent/15 text-accent-ink" }[tone];
  return <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${t}`}>{children}</span>;
}

/** Labeled input: label above, optional suffix (kg, cm) inside the field. */
export function Field({ label, suffix, hint, className = "", ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; suffix?: string; hint?: ReactNode }) {
  const id = useId();
  return (
    <label htmlFor={id} className={`block min-w-0 ${className}`}>
      <span className="mb-1 block text-[12px] font-medium text-muted">{label}</span>
      <span className="relative flex">
        <input id={id} className="h-11 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-[15px] outline-none transition-colors placeholder:text-muted/60 focus:border-accent" {...rest} />
        {suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-[13px] text-muted">{suffix}</span>}
      </span>
      {hint && <span className="mt-1 block text-[11px] text-muted">{hint}</span>}
    </label>
  );
}

/** − value + control for numbers that are nudged more than typed (weight, reps, target). */
export function Stepper({ value, onChange, step = 1, min = 0, max = 999, decimals = 0, label, unit }: { value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; decimals?: number; label: string; unit?: string }) {
  const set = (v: number) => onChange(Math.round(Math.min(max, Math.max(min, v)) * 100) / 100);
  return (
    <div className="flex items-center gap-1.5" role="group" aria-label={label}>
      <motion.button whileTap={{ scale: 0.85 }} onClick={() => set(value - step)} aria-label={`Kurangi ${label}`} className="grid size-9 place-items-center rounded-xl bg-surface-2 hover:bg-line">
        <I.minus width={15} height={15} />
      </motion.button>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span key={value} initial={{ y: -8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 8, opacity: 0 }} transition={{ duration: 0.15 }} className="num min-w-16 text-center text-[20px]">
          {value.toLocaleString("id-ID", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}
          {unit && <span className="ml-0.5 text-[12px] font-medium text-muted">{unit}</span>}
        </motion.span>
      </AnimatePresence>
      <motion.button whileTap={{ scale: 0.85 }} onClick={() => set(value + step)} aria-label={`Tambah ${label}`} className="grid size-9 place-items-center rounded-xl bg-surface-2 hover:bg-line">
        <I.plus width={15} height={15} />
      </motion.button>
    </div>
  );
}

/** Bottom sheet on phones, centered dialog on larger screens. Esc and backdrop close it. */
export function Sheet({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const on = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", on);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", on);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/45 backdrop-blur-sm" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: "100%", opacity: 0.5 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 40 }}
            className={`relative flex max-h-[88dvh] w-full flex-col overflow-hidden glass rounded-t-[28px] bg-bg/95 sm:rounded-[28px] ${wide ? "sm:max-w-2xl" : "sm:max-w-md"}`}
          >
            <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
              <h2 className="text-[15px] font-semibold">{title}</h2>
              <IconBtn label="Tutup" onClick={onClose}>
                <I.x width={16} height={16} />
              </IconBtn>
            </div>
            <div className="overflow-y-auto p-4 pb-[calc(16px+env(safe-area-inset-bottom))]">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Empty state: illustration, one sentence, one action. */
export function Empty({ art, title, text, action, compact }: { art: ReactNode; title: string; text?: string; action?: ReactNode; compact?: boolean }) {
  return (
    <div className={`flex flex-col items-center text-center ${compact ? "gap-2 py-4" : "gap-3 py-8"}`}>
      <div className={compact ? "h-20 w-24" : "h-28 w-32"}>{art}</div>
      <div>
        <p className="text-[14px] font-semibold">{title}</p>
        {text && <p className="mx-auto mt-0.5 max-w-xs text-[12px] text-muted">{text}</p>}
      </div>
      {action}
    </div>
  );
}

/** Small stat: big number, label underneath. */
export function Stat({ value, label, sub, decimals = 0, unit }: { value: number; label: string; sub?: ReactNode; decimals?: number; unit?: string }) {
  return (
    <div className="min-w-0">
      <div className="flex items-baseline gap-1">
        <CountUp value={value} decimals={decimals} className="text-[22px] leading-none" />
        {unit && <span className="text-[12px] font-medium text-muted">{unit}</span>}
      </div>
      <div className="mt-1 truncate text-[12px] text-muted">{label}</div>
      {sub && <div className="mt-0.5 text-[11px]">{sub}</div>}
    </div>
  );
}

/** Selectable card: a title with a short description, used for single-choice grids. */
export function Option({ on, onClick, title, sub, center }: { on: boolean; onClick: () => void; title: string; sub?: string; center?: boolean }) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.97 }} onClick={onClick} aria-pressed={on} className={`rounded-2xl px-3 py-2.5 transition-colors ${center ? "text-center" : "text-left"} ${on ? "bg-accent/12 ring-2 ring-accent" : "bg-surface ring-1 ring-line hover:ring-fg/30"}`}>
      <div className="text-[13px] font-semibold">{title}</div>
      {sub && <div className="text-[11px] text-muted">{sub}</div>}
    </motion.button>
  );
}
