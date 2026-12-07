"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { I } from "@/components/icons";
import { Bar, Btn, Card, CardHead, CountUp, LineChart, MacroRow, Pill, Ring, Stagger } from "@/components/ui";
import { bmi, bmiLabel, fmt } from "@/lib/calc";
import { useToday } from "@/lib/dates";
import { EXERCISES, TODAY_SESSION } from "@/lib/data";
import { adaptive, weightSeries } from "@/lib/progress";
import { useNutrition } from "@/lib/nutrition";
import { useStore } from "@/lib/store";

type W = "overview" | "workout" | "running" | "nutrition" | "body" | "goals" | "weekly" | "recovery" | "quick";
interface Slot { id: W; wide: boolean }
const DEFAULT: Slot[] = [
  { id: "workout", wide: true },
  { id: "overview", wide: false },
  { id: "quick", wide: false },
  { id: "nutrition", wide: false },
  { id: "running", wide: false },
  { id: "body", wide: false },
  { id: "goals", wide: false },
  { id: "weekly", wide: false },
  { id: "recovery", wide: false },
];
const LKEY = "jevallene-gym:dash";

export default function Dashboard() {
  const { t, profile, settings } = useStore();
  const [slots, setSlots] = useState<Slot[]>(DEFAULT);
  const [edit, setEdit] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LKEY);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate layout from storage
      if (raw) setSlots(JSON.parse(raw));
    } catch {}
  }, []);
  const save = (s: Slot[]) => {
    setSlots(s);
    localStorage.setItem(LKEY, JSON.stringify(s));
  };
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= slots.length) return;
    const s = [...slots];
    [s[i], s[j]] = [s[j], s[i]];
    save(s);
  };
  const hidden = DEFAULT.map((d) => d.id).filter((id) => !slots.some((s) => s.id === id));
  const [date, setDate] = useState("");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- clock read must happen on the client
    setDate(new Date().toLocaleDateString(settings.lang === "id" ? "id-ID" : "en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" }));
  }, [settings.lang]);

  return (
    <>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="flex h-4 items-center gap-1.5 text-[12px] text-muted">
            <span className="live-dot size-1.5 rounded-full bg-good" />
            {date}
          </p>
          <motion.h1 initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }} className="display mt-1.5 text-[26px] sm:text-[30px]">
            {t("greeting")}, {profile.name} <span className="text-muted">· Upper Body hari ini</span>
          </motion.h1>
        </div>
        <div className="flex gap-2">
          <Btn variant="ghost" onClick={() => setEdit((e) => !e)} aria-pressed={edit}>
            {edit ? t("done") : t("customize")}
          </Btn>
          <Link href="/workout">
            <Btn>
              {t("startWorkout")} <I.arrowRight width={16} height={16} />
            </Btn>
          </Link>
        </div>
      </div>

      <AnimatePresence>
        {edit && hidden.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="mb-4 flex flex-wrap items-center gap-2 overflow-hidden">
            <span className="text-sm text-muted">Tambah widget:</span>
            {hidden.map((id) => (
              <button key={id} onClick={() => save([...slots, { id, wide: false }])} className="h-9 rounded-full border border-dashed border-accent px-3 text-[13px] font-semibold text-accent-ink">
                + {WIDGET_TITLE(id, t)}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <Stagger className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        <AnimatePresence>
          {slots.map((s, i) => (
            <motion.div
              key={s.id}
              layout
              transition={{ type: "spring", stiffness: 350, damping: 32 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={`relative ${s.wide ? "md:col-span-2" : ""} ${edit ? "rounded-2xl ring-2 ring-dashed ring-accent/60" : ""}`}
            >
              {edit && (
                <div className="absolute -top-3 right-3 z-10 flex gap-1 rounded-full bg-fg p-1 text-bg shadow-xl">
                  <MiniBtn label="Geser ke atas" onClick={() => move(i, -1)}>↑</MiniBtn>
                  <MiniBtn label="Geser ke bawah" onClick={() => move(i, 1)}>↓</MiniBtn>
                  <MiniBtn label="Ubah ukuran" onClick={() => save(slots.map((x) => (x.id === s.id ? { ...x, wide: !x.wide } : x)))}>
                    {s.wide ? "1×" : "2×"}
                  </MiniBtn>
                  <MiniBtn label="Hapus widget" onClick={() => save(slots.filter((x) => x.id !== s.id))}>
                    ✕
                  </MiniBtn>
                </div>
              )}
              <Widget id={s.id} />
            </motion.div>
          ))}
        </AnimatePresence>
      </Stagger>
      <p className="mt-6 text-xs text-muted">{t("disclaimer")}</p>
    </>
  );
}

function MiniBtn({ children, label, onClick }: { children: ReactNode; label: string; onClick: () => void }) {
  return (
    <button aria-label={label} onClick={onClick} className="grid size-8 place-items-center rounded-full text-xs font-bold hover:bg-bg/20">
      {children}
    </button>
  );
}

const WIDGET_TITLE = (id: W, t: ReturnType<typeof useStore>["t"]) =>
  ({ overview: t("todayOverview"), workout: t("workoutSchedule"), running: t("runningActivity"), nutrition: t("nutritionSummary"), body: t("bodyMetrics"), goals: t("dailyGoals"), weekly: t("weeklyProgress"), recovery: t("recovery"), quick: t("quickActions") })[id];

function Widget({ id }: { id: W }) {
  switch (id) {
    case "workout": return <WorkoutWidget />;
    case "overview": return <OverviewWidget />;
    case "quick": return <QuickWidget />;
    case "nutrition": return <NutritionWidget />;
    case "running": return <RunningWidget />;
    case "body": return <BodyWidget />;
    case "goals": return <GoalsWidget />;
    case "weekly": return <WeeklyWidget />;
    case "recovery": return <RecoveryWidget />;
  }
}

function WorkoutWidget() {
  const { t, setsDone } = useStore();
  const total = TODAY_SESSION.items.reduce((a, x) => a + x.sets, 0);
  const done = Object.values(setsDone).reduce((a, b) => a + b, 0);
  return (
    <Card className="grain stripes h-full overflow-hidden !border-accent !bg-accent text-white" hover={false}>
      <div className="relative flex h-full flex-col gap-4 md:flex-row md:items-end">
        <div className="flex-1">
          <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em]">
            <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-white" /><span className="relative size-2 rounded-full bg-white" /></span>
            {t("workoutSchedule")} · {TODAY_SESSION.time}
          </div>
          <div className="display text-[30px] sm:text-[36px]">{TODAY_SESSION.name}</div>
          <p className="mt-2 text-sm font-semibold text-white/90">Hipertrofi Upper/Lower · Minggu 3 dari 8 · ±65 menit</p>
          <div className="mt-4 max-w-sm">
            <div className="mb-1.5 flex justify-between text-xs font-bold"><span>{done}/{total} set</span><span>{Math.round((done / total) * 100)}%</span></div>
            <Bar value={done / total} color="#fff" />
          </div>
        </div>
        <ul className="flex flex-col gap-1.5 text-sm md:w-[300px]">
          {TODAY_SESSION.items.slice(0, 4).map((x, i) => (
            <motion.li key={x.exId} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.07 }} className="flex justify-between rounded-[10px] bg-black/20 px-3 py-2.5">
              <span className="font-semibold">{EXERCISES.find((e) => e.id === x.exId)?.name}</span>
              <span className="text-white/85">{x.sets}×{x.reps} · {x.kg} kg</span>
            </motion.li>
          ))}
          <Link href="/workout" className="mt-1 flex items-center justify-center gap-2 rounded-[10px] bg-white py-3 text-sm font-extrabold uppercase tracking-wide text-[#111]">
            Buka sesi <I.arrowRight width={16} height={16} />
          </Link>
        </ul>
      </div>
    </Card>
  );
}

function OverviewWidget() {
  const { t } = useStore();
  const n = useNutrition();
  const items = [
    { v: n.eaten.kcal / n.target.kcal, c: "var(--accent)", big: fmt(n.eaten.kcal), small: `/ ${fmt(n.target.kcal)} kkal` },
    { v: n.eaten.p / n.target.protein, c: "var(--fg)", big: `${Math.round(n.eaten.p)} g`, small: `/ ${n.target.protein} g protein` },
    { v: n.waterMl / n.waterTarget, c: "#6ba6ff", big: `${fmt(n.waterMl / 1000, 1)} L`, small: `/ ${fmt(n.waterTarget / 1000, 1)} L air` },
  ];
  return (
    <Card className="h-full">
      <CardHead title={t("todayOverview")} />
      <div className="grid grid-cols-3 gap-2">
        {items.map((x, i) => (
          <div key={i} className="flex flex-col items-center gap-2 text-center">
            <Ring value={x.v} size={84} stroke={8} color={x.c} label={`${x.big} ${x.small}`}>
              <span className="num text-lg">{Math.round(x.v * 100)}%</span>
            </Ring>
            <div>
              <div className="num text-base">{x.big}</div>
              <div className="text-[11px] leading-tight text-muted">{x.small}</div>
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function QuickWidget() {
  const { t, addWater, toast } = useStore();
  const items: { label: string; href?: string; on?: () => void; icon: keyof typeof I; primary?: boolean }[] = [
    { label: t("startRun"), href: "/running/live", icon: "run", primary: true },
    { label: t("logFood"), href: "/nutrition", icon: "bowl" },
    { label: "+250 ml", on: () => { addWater(250); toast("+250 ml air dicatat"); }, icon: "drop" },
    { label: t("logWeight"), href: "/health", icon: "heart" },
  ];
  return (
    <Card className="h-full">
      <CardHead title={t("quickActions")} />
      <div className="grid grid-cols-2 gap-2.5">
        {items.map((x) => {
          const Icon = I[x.icon];
          const cls = `flex min-h-[76px] flex-col items-start justify-between rounded-xl p-3 text-sm font-bold transition-colors ${x.primary ? "bg-accent text-white" : "bg-surface-2 hover:bg-line"}`;
          const inner = (<><Icon />{x.label}</>);
          return x.href ? (
            <motion.div key={x.label} whileTap={{ scale: 0.95 }}><Link href={x.href} className={cls}>{inner}</Link></motion.div>
          ) : (
            <motion.button key={x.label} whileTap={{ scale: 0.95 }} onClick={x.on} className={cls}>{inner}</motion.button>
          );
        })}
      </div>
    </Card>
  );
}

function NutritionWidget() {
  const { t } = useStore();
  const n = useNutrition();
  return (
    <Card className="h-full">
      <CardHead title={t("nutritionSummary")} action={<Link href="/nutrition" className="text-[13px] font-semibold text-accent-ink">Detail</Link>} />
      <p className="mb-4"><CountUp value={n.left} className="text-[30px] leading-none" /> <span className="text-sm font-semibold text-muted">{t("kcalLeft")}</span></p>
      <div className="flex flex-col gap-3">
        <MacroRow label="Protein" now={n.eaten.p} max={n.target.protein} />
        <MacroRow label="Karbohidrat" now={n.eaten.c} max={n.target.carbs} color="var(--fg)" delay={0.1} />
        <MacroRow label="Lemak" now={n.eaten.f} max={n.target.fat} color="#f5a524" delay={0.2} />
      </div>
    </Card>
  );
}

function RunningWidget() {
  const { t } = useStore();
  const days = [5.0, 0, 8.2, 0, 0, 5.2, 0];
  return (
    <Card className="h-full">
      <CardHead title={t("runningActivity")} action={<Link href="/running" className="text-[13px] font-semibold text-accent-ink">Running Center</Link>} />
      <div className="mb-4 grid grid-cols-3 gap-2">
        <div><CountUp value={18.4} decimals={1} className="text-3xl" /><div className="text-xs text-muted">km minggu ini</div></div>
        <div><span className="num text-3xl">5:42</span><div className="text-xs text-muted">pace rata-rata</div></div>
        <div><CountUp value={3} className="text-3xl" /><div className="text-xs text-muted">sesi</div></div>
      </div>
      <div className="flex h-20 items-end gap-2">
        {days.map((d, i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1">
            <motion.div className="w-full rounded-md" style={{ background: d ? "var(--accent)" : "var(--surface-2)", originY: 1, height: d ? `${(d / 8.2) * 64}px` : "4px" }} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: 0.3 + i * 0.06, duration: 0.6 }} />
            <span className="text-[10px] text-muted">{["S", "S", "R", "K", "J", "S", "M"][i]}</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

function BodyWidget() {
  const { t, profile, settings, weightLog } = useStore();
  const now = useToday();
  const b = bmi(profile);
  const series = now ? weightSeries(weightLog, now).filter((p) => now.getTime() - p.day.getTime() <= 90 * 864e5) : [];
  const change = series.length > 1 ? series[series.length - 1].kg - series[0].kg : 0;
  const trend = now ? adaptive(profile, weightSeries(weightLog, now), now) : null;
  return (
    <Card className="h-full">
      <CardHead title={t("bodyMetrics")} action={<Link href="/health" className="text-[13px] font-semibold text-accent-ink">Health</Link>} />
      <div className="flex items-baseline gap-2"><CountUp value={profile.weightKg} decimals={1} className="text-[30px] leading-none" /><span className="font-bold">kg</span><Pill tone={trend && (trend.status === "ok" || trend.status === "fast") ? "good" : "neutral"}>{change > 0 ? "+" : ""}{fmt(change, 1)} kg / 90 hr</Pill></div>
      {series.length > 1 && <LineChart data={series.map((p) => p.kg)} height={90} ariaLabel={`Tren berat 90 hari, ${fmt(series[0].kg, 1)} ke ${fmt(series[series.length - 1].kg, 1)} kg`} format={(v) => `${fmt(v, 1)} kg`} />}
      <div className="grid grid-cols-3 gap-2 text-xs text-muted">
        <div><div className="num text-xl text-fg">{fmt(b, 1)}</div>BMI · {bmiLabel(b, settings.lang)}</div>
        <div><div className="num text-xl text-fg">18,9%</div>Lemak</div>
        <div><div className="num text-xl text-fg">{profile.goal === "maintain" ? fmt(profile.weightKg, 1) : fmt(profile.targetKg, 1)} kg</div>Target</div>
      </div>
    </Card>
  );
}

function GoalsWidget() {
  const { t, settings } = useStore();
  const [goals, setGoals] = useState([
    { l: "Sarapan tinggi protein", d: true },
    { l: "Mobility pagi 10 menit", d: true },
    { l: "Minum 2,8 L air", d: false },
    { l: "Selesaikan Upper A", d: false },
    { l: "Tidur sebelum 23:00", d: false },
  ]);
  return (
    <Card className="h-full">
      <CardHead title={t("dailyGoals")} action={settings.gamification ? <Pill tone="accent"><I.flame width={14} height={14} /> 12 hari</Pill> : undefined} />
      <ul className="flex flex-col gap-1">
        {goals.map((g, i) => (
          <li key={g.l}>
            <button onClick={() => setGoals(goals.map((x, j) => (j === i ? { ...x, d: !x.d } : x)))} className="flex w-full items-center gap-3 rounded-lg px-1 py-2 text-left text-sm hover:bg-surface-2" aria-pressed={g.d}>
              <motion.span animate={{ backgroundColor: g.d ? "var(--accent)" : "rgba(0,0,0,0)", borderColor: g.d ? "var(--accent)" : "var(--muted)" }} className="grid size-[22px] shrink-0 place-items-center rounded-md border-2 text-white">
                <AnimatePresence>{g.d && <motion.span initial={{ scale: 0, rotate: -30 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}><I.check width={13} height={13} /></motion.span>}</AnimatePresence>
              </motion.span>
              <span className={g.d ? "text-muted line-through" : ""}>{g.l}</span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function WeeklyWidget() {
  const { t } = useStore();
  return (
    <Card className="h-full">
      <CardHead title={t("weeklyProgress")} action={<Link href="/progress" className="text-[13px] font-semibold text-accent-ink">Analitik</Link>} />
      <div className="flex flex-col gap-3.5">
        <MacroRow label="Sesi latihan" now={3} max={4} unit="" />
        <MacroRow label="Jarak lari" now={18.4} max={25} unit="km" delay={0.1} />
        <MacroRow label="Hari target kalori" now={5} max={7} unit="" delay={0.2} />
        <div className="rounded-[10px] bg-surface-2 px-3 py-2.5 text-[13px] text-muted">Volume latihan <b className="text-good">+8%</b> dibanding minggu lalu (24.300 kg).</div>
      </div>
    </Card>
  );
}

function RecoveryWidget() {
  const { t } = useStore();
  return (
    <Card className="h-full">
      <CardHead title={t("recovery")} />
      <div className="mb-4 flex items-center gap-3">
        <Ring value={0.78} size={92} stroke={10} color="var(--good)" label="Kesiapan 78 dari 100">
          <CountUp value={78} className="text-3xl" />
        </Ring>
        <div>
          <div className="display text-2xl">Siap berlatih</div>
          <div className="text-[13px] text-muted">Dari tidur, nyeri otot, dan beban 7 hari terakhir</div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 text-[13px]">
        <div className="rounded-[10px] bg-surface-2 px-3 py-2.5"><div className="text-xs text-muted">Tidur</div><b>7 j 12 m</b></div>
        <div className="rounded-[10px] bg-surface-2 px-3 py-2.5"><div className="text-xs text-muted">Nyeri otot</div><b>Ringan · kaki</b></div>
      </div>
    </Card>
  );
}
