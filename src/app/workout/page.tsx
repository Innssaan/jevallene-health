"use client";

import { HrPill } from "@/components/Devices";
import { hrSummary } from "@/lib/ble";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { CheckBurst, DumbbellArt } from "@/components/Art";
import { ExerciseLibrary } from "@/components/ExerciseLibrary";
import { I } from "@/components/icons";
import { Btn, Card, CardHead, Empty, PageTitle, Pill, Ring, Segmented, Sheet, Stagger, Stat, Stepper } from "@/components/ui";
import { clock, fmt, platesPerSide } from "@/lib/calc";
import { EXERCISES } from "@/lib/data";
import { addDays, fmtDate, isoDay, mondayOf, parseDay, shortDay, useToday, weekdayIdx } from "@/lib/dates";
import { DAY_LABEL, DAY_SHORT, TIMED, defaultPlan, lastSets, newPRs, sessionFor, suggestKg, volume, type ActiveWorkout, type DayType, type WorkoutLog } from "@/lib/program";
import { useStore } from "@/lib/store";

const PLATE_COLOR: Record<number, string> = { 25: "#e5142a", 20: "#2f6fed", 15: "#f5a524", 10: "#16a34a", 5: "#d4d4d8", 2.5: "#52525b", 1.25: "#a1a1aa" };
const CYCLE: DayType[] = ["upper", "lower", "full", "run", "rest"];
const WD = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"];
const exName = (id: string) => EXERCISES.find((e) => e.id === id)?.name ?? id;

/** Short double beep + vibration when rest ends (no audio files needed). */
function restDoneCue() {
  try {
    const ctx = new AudioContext();
    [0, 0.18].forEach((t) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.14);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + t);
      o.stop(ctx.currentTime + t + 0.15);
    });
    setTimeout(() => ctx.close(), 600);
  } catch {
    /* audio blocked: vibration/toast still fire */
  }
  navigator.vibrate?.([120, 80, 120]);
}

export default function Page() {
  return (
    <Suspense>
      <WorkoutPage />
    </Suspense>
  );
}

type Tab = "today" | "plan" | "history" | "library";

function WorkoutPage() {
  const { active, settings, profile, workouts, plan, update } = useStore();
  const now = useToday();
  const params = useSearchParams();
  const router = useRouter();
  const exParam = params.get("ex");
  const [tab, setTab] = useState<Tab>(exParam ? "library" : "today");
  const [done, setDone] = useState<{ log: WorkoutLog; prs: string[] } | null>(null);

  const today: DayType = now ? plan[weekdayIdx(now)] : "rest";

  const start = (type: DayType) => {
    const ex = sessionFor(type, settings.place, profile.experience).map((x) => {
      const kg = suggestKg(workouts, x.exId, x.reps)?.kg ?? 0;
      return { exId: x.exId, target: x.reps, sets: Array.from({ length: x.sets }, () => ({ kg, reps: x.reps, done: false })) };
    });
    update(() => ({ active: { startedAt: Date.now(), type, ex } }));
  };

  // ?start=1 from the command palette / dashboard: begin today's session once
  const startedFromUrl = useRef(false);
  useEffect(() => {
    if (params.get("start") !== "1" || startedFromUrl.current || !now) return;
    startedFromUrl.current = true;
    if (!active && today !== "rest" && today !== "run") start(today);
    router.replace("/workout");
  });

  const setOpenEx = (id: string | null) => router.replace(id ? `/workout?ex=${id}` : "/workout", { scroll: false });

  if (active) return <Logger a={active} onFinish={setDone} />;

  const monday = now ? isoDay(mondayOf(now)) : "";
  const week = workouts.filter((w) => w.date >= monday);

  return (
    <>
      <PageTitle title="Latihan" sub={`${settings.days} hari/minggu · ${settings.place === "gym" ? "Gym" : "Di rumah"}`}>
        <Segmented id="wtab" label="Bagian" value={tab} onChange={setTab} options={[{ value: "today", label: "Hari ini" }, { value: "plan", label: "Jadwal" }, { value: "history", label: "Riwayat" }, { value: "library", label: "Pustaka" }]} />
      </PageTitle>

      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
          {tab === "today" && (
            <Stagger className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
              <Today type={today} onStart={start} />
              <Card>
                <CardHead title="Minggu ini" />
                <div className="grid grid-cols-3 gap-3">
                  <Stat value={week.length} label="sesi" />
                  <Stat value={Math.round(week.reduce((a, w) => a + volume(w), 0))} label="kg volume" />
                  <Stat value={week.reduce((a, w) => a + w.min, 0)} label="menit" />
                </div>
                <WeekStrip plan={plan} workouts={workouts} now={now} />
              </Card>
            </Stagger>
          )}
          {tab === "plan" && <PlanEditor />}
          {tab === "history" && <History onStart={() => setTab("today")} />}
          {tab === "library" && (
            <Card>
              <ExerciseLibrary openId={exParam} setOpen={setOpenEx} history={workouts} />
            </Card>
          )}
        </motion.div>
      </AnimatePresence>

      <Sheet open={!!done} onClose={() => setDone(null)} title="Sesi selesai">
        {done && <Summary {...done} />}
      </Sheet>
    </>
  );
}

function Today({ type, onStart }: { type: DayType; onStart: (t: DayType) => void }) {
  const { settings, profile, workouts } = useStore();
  const [other, setOther] = useState<DayType>("full");
  const off = type === "rest" || type === "run";
  const list = off ? [] : sessionFor(type, settings.place, profile.experience);

  return (
    <Card>
      <CardHead title={<span className="flex items-center gap-2">Hari ini <Pill tone={off ? "neutral" : "accent"}>{DAY_LABEL[type]}</Pill></span>} sub={off ? undefined : `${list.length} latihan · ±${list.length * 8} menit`} />
      {off ? (
        <Empty
          compact
          art={<DumbbellArt />}
          title={type === "run" ? "Jadwalnya lari" : "Hari pemulihan"}
          text={type === "run" ? "Lari santai 20–40 menit. Atau tetap angkat beban kalau mau." : "Otot tumbuh saat istirahat. Jalan kaki ringan tetap bagus."}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              {type === "run" && <Link href="/running"><Btn size="sm">Ke Lari</Btn></Link>}
              <Segmented id="other" label="Sesi lain" value={other} onChange={setOther} options={(["upper", "lower", "full"] as const).map((v) => ({ value: v, label: DAY_SHORT[v] }))} />
              <Btn size="sm" variant="soft" onClick={() => onStart(other)}>Tetap latihan</Btn>
            </div>
          }
        />
      ) : (
        <>
          <ol className="mb-3 divide-y divide-line">
            {list.map((x, i) => {
              const s = suggestKg(workouts, x.exId, x.reps);
              return (
                <motion.li key={x.exId} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }} className="flex items-center gap-3 py-2">
                  <span className="num w-5 text-[12px] text-muted">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium">{exName(x.exId)}</span>
                  <span className="text-[12px] text-muted">
                    {x.sets}×{x.reps}
                    {TIMED.has(x.exId) ? " dtk" : ""}
                  </span>
                  {s && s.kg > 0 && (
                    <span className={`num w-16 text-right text-[13px] ${s.up ? "text-good" : ""}`}>
                      {s.up && "↑ "}
                      {fmt(s.kg, 1)} kg
                    </span>
                  )}
                </motion.li>
              );
            })}
          </ol>
          <Btn size="lg" className="w-full" onClick={() => onStart(type)}>
            <I.play width={16} height={16} /> Mulai latihan
          </Btn>
          {!workouts.length && <p className="mt-2 text-center text-[12px] text-muted">Sesi pertama: pilih beban yang terasa sisa 2–3 repetisi. Aplikasi menaikkan beban otomatis setelahnya.</p>}
        </>
      )}
    </Card>
  );
}

function WeekStrip({ plan, workouts, now }: { plan: DayType[]; workouts: WorkoutLog[]; now: Date | null }) {
  if (!now) return null;
  const mon = mondayOf(now);
  return (
    <div className="mt-4 grid grid-cols-7 gap-1 text-center">
      {plan.map((t, i) => {
        const d = addDays(mon, i);
        const iso = isoDay(d);
        const did = workouts.some((w) => w.date === iso);
        const isToday = iso === isoDay(now);
        return (
          <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.03 }} className={`rounded-lg py-1.5 ${isToday ? "ring-1 ring-accent" : ""} ${did ? "bg-accent text-white" : "bg-surface-2"}`}>
            <div className={`text-[10px] ${did ? "text-white/80" : "text-muted"}`}>{WD[i]}</div>
            <div className="text-[11px] font-semibold">{did ? "✓" : DAY_SHORT[t]}</div>
          </motion.div>
        );
      })}
    </div>
  );
}

function PlanEditor() {
  const { plan, settings, profile, update, setSettings, toast } = useStore();
  const cycle = (i: number) => update((s) => ({ plan: s.plan.map((t, j) => (j === i ? CYCLE[(CYCLE.indexOf(t) + 1) % CYCLE.length] : t)) }));
  const days = plan.filter((t) => t !== "rest" && t !== "run").length;
  return (
    <Stagger className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
      <Card>
        <CardHead title="Jadwal mingguan" sub="Ketuk hari untuk mengganti jenis sesi" />
        <div className="grid grid-cols-7 gap-1.5">
          {plan.map((t, i) => (
            <motion.button key={i} whileTap={{ scale: 0.92 }} onClick={() => cycle(i)} aria-label={`${WD[i]}: ${DAY_LABEL[t]}. Ketuk untuk ganti`} className={`flex flex-col items-center gap-1 rounded-xl py-3 transition-colors ${t === "rest" ? "bg-surface-2 text-muted" : t === "run" ? "bg-fg/10" : "bg-accent text-white"}`}>
              <span className="text-[11px] opacity-80">{WD[i]}</span>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span key={t} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} className="text-[12px] font-semibold">
                  {DAY_SHORT[t]}
                </motion.span>
              </AnimatePresence>
            </motion.button>
          ))}
        </div>
        <p className="mt-3 text-[12px] text-muted">
          {days} hari beban, {plan.filter((t) => t === "run").length} hari lari. Hindari otot yang sama dua hari berturut-turut.
        </p>
      </Card>
      <Card>
        <CardHead title="Pengaturan program" />
        <div className="flex flex-col gap-3">
          <Segmented id="place" label="Tempat" full value={settings.place} onChange={(v) => setSettings({ place: v })} options={[{ value: "gym", label: "Gym" }, { value: "home", label: "Di rumah" }]} />
          <div className="flex items-center justify-between gap-3">
            <span className="text-[13px] text-muted">Hari latihan beban / minggu</span>
            <Stepper
              label="hari latihan per minggu"
              value={settings.days}
              min={2}
              max={6}
              onChange={(d) => {
                setSettings({ days: d });
                update(() => ({ plan: defaultPlan(d, profile.goal) }));
              }}
            />
          </div>
          <Btn
            variant="soft"
            onClick={() => {
              update(() => ({ plan: defaultPlan(settings.days, profile.goal) }));
              toast("Jadwal dikembalikan sesuai profil");
            }}
          >
            <I.rotate width={15} height={15} /> Atur ulang sesuai profil
          </Btn>
        </div>
      </Card>
    </Stagger>
  );
}

function History({ onStart }: { onStart: () => void }) {
  const { workouts, update, toast } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const list = [...workouts].reverse();
  if (!list.length)
    return (
      <Card>
        <Empty art={<DumbbellArt />} title="Belum ada sesi" text="Setiap sesi yang selesai tersimpan di sini lengkap dengan beban dan rekor." action={<Btn size="sm" onClick={onStart}>Lihat sesi hari ini</Btn>} />
      </Card>
    );
  return (
    <Card>
      <ul className="divide-y divide-line">
        {list.map((w) => (
          <li key={w.id}>
            <button onClick={() => setOpen(open === w.id ? null : w.id)} aria-expanded={open === w.id} className="flex w-full items-center gap-3 py-2.5 text-left">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-surface-2 text-[11px] font-bold">{DAY_SHORT[w.type]}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium">{DAY_LABEL[w.type]}</span>
                <span className="text-[12px] text-muted">{shortDay(parseDay(w.date))} · {w.min} mnt · {w.ex.length} latihan{w.avgHr ? ` · ♥ ${w.avgHr} bpm` : ""}</span>
              </span>
              <span className="num text-[13px]">{fmt(volume(w))} kg</span>
              <I.chevron width={14} height={14} className={`text-muted transition-transform ${open === w.id ? "rotate-90" : ""}`} />
            </button>
            <AnimatePresence initial={false}>
              {open === w.id && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="mb-3 ml-12 flex flex-col gap-1 text-[13px]">
                    {w.ex.map((e) => (
                      <div key={e.exId} className="flex justify-between gap-3">
                        <span className="truncate">{exName(e.exId)}</span>
                        <span className="shrink-0 text-muted">{e.sets.map((s) => (s.kg ? `${fmt(s.kg, 1)}×${s.reps}` : `${s.reps}`)).join(" · ")}</span>
                      </div>
                    ))}
                    <button
                      onClick={() => {
                        if (!confirm("Hapus sesi ini?")) return;
                        update((s) => ({ workouts: s.workouts.filter((x) => x.id !== w.id) }));
                        toast("Sesi dihapus");
                      }}
                      className="mt-1 self-start text-[12px] text-muted hover:text-accent-ink"
                    >
                      Hapus sesi
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ---------- live session ---------- */

function Logger({ a, onFinish }: { a: ActiveWorkout; onFinish: (r: { log: WorkoutLog; prs: string[] }) => void }) {
  const { update, workouts, toast } = useStore();
  const [cur, setCur] = useState(() => Math.max(0, a.ex.findIndex((e) => e.sets.some((s) => !s.done))));
  const [tick, setTick] = useState(0);
  const [rest, setRest] = useState<{ end: number; total: number } | null>(null);

  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 500);
    return () => clearInterval(id);
  }, []);
  const left = rest && tick ? Math.max(0, Math.ceil((rest.end - tick) / 1000)) : null;
  useEffect(() => {
    if (left !== 0) return;
    restDoneCue();
    toast("Istirahat selesai, set berikutnya");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the timer reaching zero is an external event
    setRest(null);
  }, [left, toast]);

  const ex = a.ex[cur];
  const meta = EXERCISES.find((e) => e.id === ex.exId);
  const timed = TIMED.has(ex.exId);
  const prev = lastSets(workouts, ex.exId);
  const next = ex.sets.findIndex((s) => !s.done);
  const plates = meta?.equip === "Barbell" && next >= 0 && ex.sets[next].kg >= 20 ? platesPerSide(ex.sets[next].kg) : null;
  const doneSets = a.ex.reduce((n, e) => n + e.sets.filter((s) => s.done).length, 0);
  const allSets = a.ex.reduce((n, e) => n + e.sets.length, 0);

  const edit = (fn: (x: ActiveWorkout) => ActiveWorkout) => update((s) => (s.active ? { active: fn(s.active) } : {}));
  const setField = (i: number, k: "kg" | "reps", v: number) =>
    edit((x) => ({ ...x, ex: x.ex.map((e, j) => (j !== cur ? e : { ...e, sets: e.sets.map((s, n) => (n === i ? { ...s, [k]: v } : n > i && !s.done && k === "kg" ? { ...s, kg: v } : s)) })) }));
  const toggle = (i: number) => {
    const was = ex.sets[i].done;
    edit((x) => ({ ...x, ex: x.ex.map((e, j) => (j !== cur ? e : { ...e, sets: e.sets.map((s, n) => (n === i ? { ...s, done: !s.done } : s)) })) }));
    if (was) return;
    const lastOfEx = ex.sets.every((s, n) => n === i || s.done);
    if (lastOfEx && cur + 1 < a.ex.length) {
      setTimeout(() => setCur(cur + 1), 400);
      setRest(null);
    } else if (!lastOfEx) {
      const total = meta?.equip === "Barbell" ? 150 : 75; // compound lifts need longer recovery
      setRest({ end: Date.now() + total * 1000, total });
    }
  };
  const addSet = () => edit((x) => ({ ...x, ex: x.ex.map((e, j) => (j !== cur ? e : { ...e, sets: [...e.sets, { ...e.sets[e.sets.length - 1], done: false }] })) }));
  const dropSet = () => edit((x) => ({ ...x, ex: x.ex.map((e, j) => (j !== cur || e.sets.length <= 1 ? e : { ...e, sets: e.sets.slice(0, -1) })) }));

  const finish = () => {
    const ex = a.ex.map((e) => ({ exId: e.exId, sets: e.sets.filter((s) => s.done).map(({ kg, reps }) => ({ kg, reps })) })).filter((e) => e.sets.length);
    if (!ex.length) {
      if (confirm("Belum ada set yang selesai. Batalkan sesi?")) update(() => ({ active: null }));
      return;
    }
    const now = new Date();
    const log: WorkoutLog = { id: crypto.randomUUID(), date: isoDay(now), type: a.type, min: Math.max(1, Math.round((now.getTime() - a.startedAt) / 60000)), ex, ...(hrSummary(a.startedAt) ?? {}) };
    const prs = newPRs(workouts, log);
    update((s) => ({ active: null, workouts: [...s.workouts, log] }));
    onFinish({ log, prs });
  };
  const cancel = () => confirm("Batalkan sesi? Set yang sudah dicatat akan hilang.") && update(() => ({ active: null }));

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-[0.12em] text-muted">
            <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-accent" /><span className="relative size-2 rounded-full bg-accent" /></span>
            {DAY_LABEL[a.type]} · <span className="num text-[13px] text-fg">{tick ? clock(Math.round((tick - a.startedAt) / 1000)) : "0:00"}</span>
          </p>
          <h1 className="display mt-0.5 text-[22px]">{meta?.name}</h1>
        </div>
        <HrPill />
        <div className="flex gap-2">
          <Btn variant="ghost" size="sm" onClick={cancel}>Batal</Btn>
          <Btn size="sm" onClick={finish}><I.check width={14} height={14} /> Selesai</Btn>
        </div>
      </div>

      <div className="h-1 overflow-hidden rounded-full bg-surface-2">
        <motion.div className="h-full bg-accent" animate={{ width: `${(doneSets / allSets) * 100}%` }} />
      </div>

      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
        {a.ex.map((e, i) => {
          const d = e.sets.filter((s) => s.done).length;
          return (
            <button key={e.exId} onClick={() => setCur(i)} className={`relative shrink-0 rounded-xl px-3 py-1.5 text-left text-[12px] ${i === cur ? "text-white" : "bg-surface-2"}`}>
              {i === cur && <motion.span layoutId="ex-pill" className="absolute inset-0 rounded-xl bg-accent" transition={{ type: "spring", stiffness: 450, damping: 35 }} />}
              <span className="relative block max-w-32 truncate font-semibold">{exName(e.exId)}</span>
              <span className={`relative ${i === cur ? "text-white/80" : "text-muted"}`}>{d}/{e.sets.length}{d === e.sets.length && " ✓"}</span>
            </button>
          );
        })}
      </div>

      <Card>
        <div className="mb-2 flex items-center justify-between text-[12px] text-muted">
          <span>Target {ex.sets.length}×{ex.target}{timed ? " dtk" : ""}</span>
          {prev && <span>Terakhir: {prev.map((s) => (s.kg ? `${fmt(s.kg, 1)}×${s.reps}` : s.reps)).join(", ")}</span>}
        </div>
        <div className="grid grid-cols-[2rem_minmax(0,8rem)_minmax(0,8rem)_2.75rem] items-center gap-2 px-1 pb-1 text-[11px] text-muted">
          <span>Set</span>
          <span>{timed ? "Beban tambahan" : "kg"}</span>
          <span>{timed ? "Detik" : "Reps"}</span>
          <span />
        </div>
        <AnimatePresence initial={false}>
          {ex.sets.map((s, i) => (
            <motion.div key={`${cur}-${i}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className={`grid grid-cols-[2rem_minmax(0,8rem)_minmax(0,8rem)_2.75rem] items-center gap-2 rounded-xl px-1 py-1 ${i === next ? "bg-accent/10" : ""}`}>
              <span className="num pl-1 text-[15px]">{i + 1}</span>
              <NumIn label={`Beban set ${i + 1}`} value={s.kg} onChange={(v) => setField(i, "kg", v)} disabled={s.done} decimal />
              <NumIn label={`Repetisi set ${i + 1}`} value={s.reps} onChange={(v) => setField(i, "reps", v)} disabled={s.done} />
              <motion.button
                whileTap={{ scale: 0.85 }}
                onClick={() => toggle(i)}
                aria-label={s.done ? `Batalkan set ${i + 1}` : `Selesaikan set ${i + 1}`}
                aria-pressed={s.done}
                className={`grid size-11 place-items-center rounded-xl border-2 transition-colors ${s.done ? "border-accent bg-accent text-white" : "border-line text-transparent hover:border-accent"}`}
              >
                <I.check width={18} height={18} />
              </motion.button>
            </motion.div>
          ))}
        </AnimatePresence>
        <div className="mt-2 flex gap-2">
          <Btn size="sm" variant="soft" onClick={addSet}><I.plus width={13} height={13} /> Set</Btn>
          <Btn size="sm" variant="soft" onClick={dropSet} disabled={ex.sets.length <= 1}><I.minus width={13} height={13} /> Set</Btn>
          {cur + 1 < a.ex.length && <Btn size="sm" variant="ghost" className="ml-auto" onClick={() => setCur(cur + 1)}>Berikutnya <I.arrowRight width={13} height={13} /></Btn>}
        </div>

        {plates && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-surface-2 px-3 py-2 text-[12px]">
            <span className="text-muted">Per sisi (bar 20 kg)</span>
            <div className="flex items-center gap-0.5" aria-hidden>
              <span className="h-1.5 w-5 rounded-l bg-muted/60" />
              {plates.plates.map((p, j) => (
                <motion.span key={`${ex.sets[next].kg}-${j}`} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: j * 0.05 }} className="w-2.5 rounded-sm" style={{ height: 10 + p * 1.1, background: PLATE_COLOR[p] }} />
              ))}
            </div>
            <span className="font-semibold">{plates.plates.length ? plates.plates.map((p) => fmt(p, p % 1 ? 2 : 0)).join(" + ") : "bar saja"}</span>
            {plates.rest !== 0 && <span className="text-warn">selisih {fmt(Math.abs(plates.rest), 2)} kg</span>}
          </div>
        )}
      </Card>

      <AnimatePresence>
        {rest && left !== null && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 20 }} className="sticky bottom-20 z-30 flex items-center gap-3 rounded-2xl bg-accent p-3 text-white shadow-lg lg:bottom-4">
            <Ring value={left / rest.total} size={52} stroke={5} color="#fff" label={`Sisa istirahat ${left} detik`}>
              <I.timer width={18} height={18} />
            </Ring>
            <div className="flex-1">
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-white/80">Istirahat</div>
              <div className="num text-[26px] leading-none">{clock(left)}</div>
            </div>
            <button onClick={() => setRest({ ...rest, end: rest.end + 15000, total: rest.total + 15 })} className="h-10 rounded-xl border border-white/40 px-3 text-[13px] font-semibold">+15</button>
            <button onClick={() => setRest(null)} className="h-10 rounded-xl bg-white px-3 text-[13px] font-bold text-[#111]">Lewati</button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function NumIn({ label, value, onChange, disabled, decimal }: { label: string; value: number; onChange: (v: number) => void; disabled?: boolean; decimal?: boolean }) {
  const [text, setText] = useState<string | null>(null);
  return (
    <input
      aria-label={label}
      inputMode={decimal ? "decimal" : "numeric"}
      disabled={disabled}
      value={text ?? (value ? String(value).replace(".", ",") : "")}
      placeholder="0"
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        setText(e.target.value);
        const n = Number(e.target.value.replace(",", "."));
        if (Number.isFinite(n) && n >= 0 && n < 1000) onChange(n);
      }}
      onBlur={() => setText(null)}
      className="h-11 w-full min-w-0 rounded-xl border border-line bg-bg px-3 text-[16px] font-semibold disabled:border-transparent disabled:bg-transparent"
    />
  );
}

function Summary({ log, prs }: { log: WorkoutLog; prs: string[] }) {
  const sets = log.ex.reduce((n, e) => n + e.sets.length, 0);
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <CheckBurst size={72} />
      <div>
        <p className="display text-[22px]">{DAY_LABEL[log.type]} beres</p>
        <p className="text-[13px] text-muted">{fmtDate(parseDay(log.date), { weekday: "long", day: "numeric", month: "long" })}</p>
      </div>
      <div className="grid w-full grid-cols-3 gap-2 rounded-xl bg-surface-2 p-3 text-left">
        <Stat value={log.min} label="menit" />
        <Stat value={sets} label="set" />
        <Stat value={Math.round(volume(log))} label="kg volume" />
      </div>
      {prs.length > 0 && (
        <div className="w-full rounded-xl bg-accent/10 p-3 text-left">
          <p className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold text-accent-ink"><I.trophy width={15} height={15} /> Rekor baru</p>
          <p className="text-[13px]">{prs.map(exName).join(", ")}</p>
        </div>
      )}
    </div>
  );
}
