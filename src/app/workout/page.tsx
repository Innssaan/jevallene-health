"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { I } from "@/components/icons";
import { Bar, Btn, Card, CardHead, Chip, CountUp, PageTitle, Pill, Ring, Stagger } from "@/components/ui";
import { clock, epley, fmt, platesPerSide } from "@/lib/calc";
import { addDays, mondayOf, shortDay, useToday, weekdayIdx } from "@/lib/dates";
import { EVENTS, EXERCISES, TODAY_SESSION, WORKOUT_HISTORY } from "@/lib/data";
import { useStore } from "@/lib/store";

const PLATE_COLOR: Record<number, string> = { 25: "#e5142a", 20: "#2f6fed", 15: "#f5a524", 10: "#16a34a", 5: "#e5e5e5", 2.5: "#555", 1.25: "#999" };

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

export default function WorkoutPage() {
  const { t, setsDone, update, toast } = useStore();
  const now = useToday();
  const [active, setActive] = useState(0);
  const [rest, setRest] = useState<number | null>(null);
  const [restTotal, setRestTotal] = useState(90);
  const [rpe, setRpe] = useState<Record<string, number>>({});
  const prevRest = useRef<number | null>(null);
  const [elapsed, setElapsed] = useState(24 * 60 + 18);
  const [weights, setWeights] = useState<Record<string, number>>({});
  const [reps, setReps] = useState<Record<string, number>>({});

  useEffect(() => {
    const id = setInterval(() => {
      setElapsed((e) => e + 1);
      setRest((r) => (r === null ? r : r <= 1 ? null : r - 1));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (prevRest.current !== null && prevRest.current <= 1 && rest === null) {
      restDoneCue();
      toast("Istirahat selesai — set berikutnya");
    }
    prevRest.current = rest;
  }, [rest, toast]);

  const item = TODAY_SESSION.items[active];
  const ex = EXERCISES.find((e) => e.id === item.exId)!;
  const done = setsDone[item.exId] ?? 0;
  const totalSets = TODAY_SESSION.items.reduce((a, x) => a + x.sets, 0);
  const allDone = Object.values(setsDone).reduce((a, b) => a + b, 0);
  const volume = TODAY_SESSION.items.reduce((a, x) => a + Math.min(setsDone[x.exId] ?? 0, x.sets) * x.reps * x.kg, 0);

  const compound = ex.equip === "Barbell";
  const nextKg = weights[`${item.exId}-${done}`] ?? item.kg;
  const plates = compound ? platesPerSide(nextKg) : null;

  const completeSet = (i: number) => {
    if (i !== done) return;
    update((s) => ({ setsDone: { ...s.setsDone, [item.exId]: (s.setsDone[item.exId] ?? 0) + 1 } }));
    // compound lifts need longer recovery than isolation work
    const r = compound ? 150 : 75;
    if (i + 1 < item.sets) { setRestTotal(r); setRest(r); }
    else {
      const k = `${item.exId}-${i}`;
      const hitReps = Array.from({ length: item.sets }, (_, j) => reps[`${item.exId}-${j}`] ?? item.reps).every((x) => x >= item.reps);
      const easy = (rpe[k] ?? 8) <= 8;
      toast(hitReps && easy ? `${ex.name} selesai · sesi depan naik ${compound ? "2,5" : "1"} kg` : `${ex.name} selesai`);
      if (active + 1 < TODAY_SESSION.items.length) setTimeout(() => setActive(active + 1), 500);
    }
  };
  const undoSet = () => update((s) => ({ setsDone: { ...s.setsDone, [item.exId]: Math.max(0, (s.setsDone[item.exId] ?? 0) - 1) } }));

  return (
    <>
      <PageTitle title={t("workout")} sub="Hipertrofi Upper/Lower · Intermediate · Gym lengkap">
        <Link href="/workout/tutorial"><Btn variant="ghost"><I.rotate width={16} height={16} /> Tutorial 3D</Btn></Link>
      </PageTitle>

      <Stagger className="flex flex-col gap-3">
        <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
          <Card>
            <div className="flex flex-wrap items-center gap-6">
              <div className="min-w-0 flex-1 basis-[260px]">
                <Pill tone="accent">Program aktif · Minggu 3 / 8</Pill>
                <h2 className="display mt-3 text-[28px]">Hipertrofi Upper/Lower</h2>
                <p className="mt-2 max-w-lg text-sm text-muted">4 hari/minggu. Beban naik 2,5 kg bila semua set tercapai dan skor kesiapan ≥ 70.</p>
                <div className="mt-4 max-w-md">
                  <div className="mb-1.5 flex justify-between text-xs text-muted"><span>10 dari 32 sesi</span><span>31%</span></div>
                  <Bar value={10 / 32} />
                </div>
              </div>
              <div className="grid min-w-0 flex-1 basis-[260px] grid-cols-3 gap-2">
                {[
                  { v: 24300, l: "kg volume/minggu" },
                  { v: 62, l: "menit rata-rata" },
                  { v: 4, l: "PR bulan ini" },
                ].map((s) => (
                  <div key={s.l} className="min-w-0 rounded-lg bg-surface-2 p-3">
                    <CountUp value={s.v} className="text-xl" />
                    <div className="text-xs text-muted">{s.l}</div>
                  </div>
                ))}
              </div>
            </div>
          </Card>
          <Card>
            <CardHead title="Kalender Latihan · 2 minggu" />
            <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
              {["S", "S", "R", "K", "J", "S", "M"].map((d, i) => <span key={i} className="pb-1 text-muted">{d}</span>)}
              {now && Array.from({ length: 14 }, (_, i) => {
                const d = addDays(mondayOf(now), i - 7);
                const ago = Math.round((now.getTime() - d.getTime()) / 864e5);
                const doneDay = WORKOUT_HISTORY.some((h) => h.ago === ago);
                const plan = ago < 0 && EVENTS.some((e) => e.k === "W" && e.day === weekdayIdx(d));
                return (
                  <motion.span key={i} initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 + i * 0.025 }}
                    className={`rounded-lg py-2 font-semibold ${ago === 0 ? "bg-accent text-white" : doneDay ? "bg-accent/20 text-accent-ink" : plan ? "border border-dashed border-muted" : "bg-surface-2"}`}>
                    {d.getDate()}
                  </motion.span>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-muted">Tinted = selesai · Merah = hari ini · Putus-putus = terjadwal</p>
          </Card>
        </div>

        <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
          <Card hover={false}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-muted">
                  <span className="relative flex size-2"><span className="absolute inset-0 animate-ping rounded-full bg-accent" /><span className="relative size-2 rounded-full bg-accent" /></span>
                  Sesi berlangsung · <span className="num text-sm text-fg">{clock(elapsed)}</span>
                </p>
                <h2 className="display mt-1 text-[26px]">{TODAY_SESSION.name} · {ex.name}</h2>
              </div>
              <div className="text-right text-xs text-muted">
                <div><span className="num text-xl text-fg">{allDone}/{totalSets}</span> set</div>
                <div><span className="num text-xl text-fg">{fmt(volume)}</span> kg volume</div>
              </div>
            </div>

            <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
              {TODAY_SESSION.items.map((x, i) => {
                const e = EXERCISES.find((q) => q.id === x.exId)!;
                const d = setsDone[x.exId] ?? 0;
                return (
                  <button key={x.exId} onClick={() => setActive(i)} className={`relative shrink-0 rounded-xl px-3.5 py-2 text-left text-[13px] transition-colors ${i === active ? "text-white" : "bg-surface-2 hover:bg-line"}`}>
                    {i === active && <motion.span layoutId="ex-pill" className="absolute inset-0 rounded-xl bg-accent" transition={{ type: "spring", stiffness: 450, damping: 35 }} />}
                    <span className="relative block font-bold">{e.name}</span>
                    <span className={`relative text-xs ${i === active ? "text-white/85" : "text-muted"}`}>{d}/{x.sets} set {d >= x.sets && "✓"}</span>
                  </button>
                );
              })}
            </div>

            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[520px] text-sm">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    <th className="px-2.5 py-2 font-semibold">Set</th>
                    <th className="px-2.5 py-2 font-semibold">Sebelumnya</th>
                    <th className="px-2.5 py-2 font-semibold">Beban (kg)</th>
                    <th className="px-2.5 py-2 font-semibold">Repetisi</th>
                    <th className="px-2.5 py-2 font-semibold" title="Rate of Perceived Exertion: 10 = gagal, 8 = sisa 2 repetisi">RPE</th>
                    <th className="px-2.5 py-2 font-semibold">Selesai</th>
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence mode="popLayout">
                    {Array.from({ length: item.sets }, (_, i) => {
                      const k = `${item.exId}-${i}`;
                      const isDone = i < done;
                      const isNext = i === done;
                      return (
                        <motion.tr key={k} layout initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className={`${isNext ? "bg-accent/10" : i % 2 ? "" : "bg-surface-2/60"}`}>
                          <td className="num px-2.5 py-2.5 text-lg">{i + 1}</td>
                          <td className="px-2.5 py-2.5 text-muted">{item.prev}</td>
                          <td className="px-2.5 py-2.5">
                            <label className="sr-only" htmlFor={`w-${k}`}>Beban set {i + 1}</label>
                            <input id={`w-${k}`} inputMode="decimal" disabled={isDone} value={weights[k] ?? item.kg} onChange={(e) => setWeights({ ...weights, [k]: Number(e.target.value.replace(",", ".")) || 0 })}
                              className={`h-10 w-20 rounded-lg border bg-bg px-2.5 font-bold disabled:border-transparent disabled:bg-transparent ${isNext ? "border-accent" : "border-line"}`} />
                          </td>
                          <td className="px-2.5 py-2.5">
                            <label className="sr-only" htmlFor={`r-${k}`}>Repetisi set {i + 1}</label>
                            <input id={`r-${k}`} inputMode="numeric" disabled={isDone} value={reps[k] ?? item.reps} onChange={(e) => setReps({ ...reps, [k]: Number(e.target.value) || 0 })}
                              className="h-10 w-16 rounded-lg border border-line bg-bg px-2.5 font-bold disabled:border-transparent disabled:bg-transparent" />
                          </td>
                          <td className="px-2.5 py-2.5">
                            <label className="sr-only" htmlFor={`rpe-${k}`}>RPE set {i + 1}</label>
                            <select id={`rpe-${k}`} disabled={isDone} value={rpe[k] ?? ""} onChange={(e) => setRpe({ ...rpe, [k]: Number(e.target.value) })}
                              className="h-10 w-16 rounded-lg border border-line bg-bg px-1.5 text-sm disabled:border-transparent disabled:bg-transparent">
                              <option value="">–</option>
                              {[6, 7, 7.5, 8, 8.5, 9, 9.5, 10].map((v) => <option key={v} value={v}>{String(v).replace(".", ",")}</option>)}
                            </select>
                          </td>
                          <td className="px-2.5 py-2.5">
                            <motion.button whileTap={{ scale: 0.85 }} onClick={() => (isDone && i === done - 1 ? undoSet() : completeSet(i))} disabled={!isDone && !isNext}
                              aria-label={isDone ? `Batalkan set ${i + 1}` : `Selesaikan set ${i + 1}`} aria-pressed={isDone}
                              className={`grid size-10 place-items-center rounded-xl border-2 transition-colors disabled:opacity-40 ${isDone ? "border-accent bg-accent text-white" : "border-muted text-transparent hover:border-accent"}`}>
                              <AnimatePresence>{isDone && <motion.span initial={{ scale: 0, rotate: -45 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}><I.check width={18} height={18} /></motion.span>}</AnimatePresence>
                            </motion.button>
                          </td>
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>

            {plates && done < item.sets && (
              <div className="mt-3 flex flex-wrap items-center gap-3 rounded-lg bg-surface-2 px-3 py-2.5 text-xs">
                <span className="text-muted">Pasang per sisi untuk {fmt(nextKg, 1)} kg (bar 20 kg):</span>
                <div className="flex items-center gap-0.5" aria-label={`Per sisi: ${plates.plates.join(" + ") || "tanpa plat"}`}>
                  <span className="h-1.5 w-6 rounded-l bg-muted/60" />
                  {plates.plates.map((p, j) => (
                    <motion.span key={`${nextKg}-${j}`} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ delay: j * 0.05 }} title={`${p} kg`}
                      className="w-2.5 rounded-sm" style={{ height: 10 + p * 1.2, background: PLATE_COLOR[p] }} />
                  ))}
                </div>
                <span className="font-semibold">{plates.plates.length ? plates.plates.map((p) => String(p).replace(".", ",")).join(" + ") : "bar saja"}</span>
                {plates.rest !== 0 && <span className="text-warn">tidak pas, selisih {fmt(Math.abs(plates.rest), 2)} kg</span>}
                {active === 0 && done === 0 && <span className="w-full text-muted">Pemanasan: bar × 10 · {fmt(nextKg * 0.5, 1)} kg × 5 · {fmt(nextKg * 0.75, 1)} kg × 3</span>}
              </div>
            )}

            <AnimatePresence>
              {rest !== null && (
                <motion.div initial={{ opacity: 0, height: 0, marginTop: 0 }} animate={{ opacity: 1, height: "auto", marginTop: 16 }} exit={{ opacity: 0, height: 0, marginTop: 0 }} className="overflow-hidden">
                  <div className="grain stripes relative flex flex-wrap items-center gap-3 rounded-2xl bg-accent p-4 text-white">
                    <Ring value={rest / restTotal} size={76} stroke={7} color="#fff" label={`Sisa istirahat ${rest} detik`}>
                      <I.bolt width={22} height={22} />
                    </Ring>
                    <div className="flex-1">
                      <div className="text-xs font-bold uppercase tracking-[0.14em] text-white/85">{t("restTimer")}</div>
                      <div className="num text-[36px] leading-none">{clock(rest)}</div>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => setRest(Math.max(1, rest - 15))} className="h-11 rounded-xl border border-white/40 px-3 text-sm font-bold">−15 dtk</button>
                      <button onClick={() => setRest(rest + 15)} className="h-11 rounded-xl border border-white/40 px-3 text-sm font-bold">+15 dtk</button>
                      <button onClick={() => setRest(null)} className="h-11 rounded-xl bg-white px-4 text-sm font-extrabold text-[#111]">{t("skip")}</button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </Card>

          <div className="flex flex-col gap-3">
            <Card>
              <CardHead title="Riwayat Latihan" />
              <div className="flex flex-col gap-2 text-[13px]">
                {WORKOUT_HISTORY.map((h) => (
                  <div key={h.ago} className="flex justify-between rounded-[10px] bg-surface-2 px-3 py-2.5">
                    <span><b>{h.name}</b><br /><span className="text-muted">{now ? shortDay(addDays(now, -h.ago)) : ""} · {h.min} m</span></span>
                    <span className="text-right">{fmt(h.volume)} kg<br />{h.pr && <span className="font-bold text-accent-ink">PR {h.pr}</span>}</span>
                  </div>
                ))}
              </div>
            </Card>
            <Card>
              <CardHead title="Progressive Overload" />
              <p className="text-[13px] leading-relaxed text-muted">
                Bench Press naik ke <b className="text-fg">70 kg</b> karena 4 × 8 tercapai minggu lalu dan kesiapan hari ini 78. Jika set terakhir terasa sangat berat (RPE ≥ 9), beban ditahan minggu depan.
              </p>
            </Card>
          </div>
        </div>

        <Library />
      </Stagger>
    </>
  );
}

function Library() {
  const { t } = useStore();
  const groups = ["Semua", "Dada", "Punggung", "Bahu", "Lengan", "Kaki", "Core", "Full Body"];
  const [g, setG] = useState("Dada");
  const [q, setQ] = useState("");
  const [home, setHome] = useState(false);
  const [lvl, setLvl] = useState("Semua");
  // detail drawer follows the URL hash (#ex-bench) so search results can deep-link into it
  const hash = useSyncExternalStore(
    (cb) => { window.addEventListener("hashchange", cb); return () => window.removeEventListener("hashchange", cb); },
    () => window.location.hash,
    () => "",
  );
  const open = EXERCISES.find((e) => hash === `#ex-${e.id}`);
  const close = () => {
    history.replaceState(null, "", window.location.pathname); // drop the hash without adding a history entry
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };
  useEffect(() => {
    if (open) document.getElementById("library")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [open]);
  const list = useMemo(
    () =>
      EXERCISES.filter(
        (e) =>
          (g === "Semua" || e.group === g) &&
          (lvl === "Semua" || e.level === lvl) &&
          `${e.name} ${e.primary} ${e.secondary.join(" ")}`.toLowerCase().includes(q.toLowerCase()) &&
          (!home || ["Tanpa alat", "Dumbbell", "Kettlebell"].includes(e.equip)),
      ),
    [g, q, home, lvl],
  );
  return (
    <Card hover={false} id="library" className="scroll-mt-20">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="display text-[22px]">{t("exerciseLibrary")} <span className="text-sm font-medium text-muted">· {EXERCISES.length} latihan</span></h2>
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="exq">Cari latihan</label>
          <input id="exq" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari latihan…" className="h-11 w-56 rounded-xl border border-line bg-bg px-3.5 text-sm" />
          <select value={lvl} onChange={(e) => setLvl(e.target.value)} aria-label="Level" className="h-8 rounded-full border border-line bg-bg px-3 text-[12px]">
            {["Semua", "Pemula", "Menengah", "Lanjutan"].map((x) => <option key={x}>{x}</option>)}
          </select>
          <Chip active={home} onClick={() => setHome(!home)}>Home workout</Chip>
        </div>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {groups.map((x) => <Chip key={x} active={g === x} onClick={() => setG(x)}>{x}</Chip>)}
      </div>
      <motion.div layout className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <AnimatePresence mode="popLayout">
          {list.map((e, i) => (
            <motion.div key={e.id} layout initial={{ opacity: 0, y: 16, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ delay: i * 0.03 }}>
              <a href={`#ex-${e.id}`} className="group block overflow-hidden rounded-xl bg-surface-2">
                <div className="relative grid h-32 place-items-center overflow-hidden bg-[#1c1c1c]">
                  <MuscleGlyph group={e.group} />
                  {e.has3d && <span className="absolute right-2 top-2 rounded-md bg-accent px-2 py-0.5 text-[11px] font-bold text-white">3D</span>}
                </div>
                <div className="p-3.5">
                  <div className="text-sm font-bold transition-colors group-hover:text-accent-ink">{e.name}</div>
                  <div className="text-xs text-muted">{e.equip} · {e.level} · {e.scheme}</div>
                </div>
              </a>
            </motion.div>
          ))}
        </AnimatePresence>
        {list.length === 0 && <p className="text-sm text-muted">Tidak ada latihan yang cocok.</p>}
      </motion.div>
      <AnimatePresence>{open && <ExerciseDrawer e={open} onClose={close} />}</AnimatePresence>
    </Card>
  );
}

function ExerciseDrawer({ e, onClose }: { e: (typeof EXERCISES)[number]; onClose: () => void }) {
  const [w, setW] = useState("60");
  const [r, setR] = useState("8");
  const kg = Number(w.replace(",", "."));
  const reps = Number(r);
  const valid = kg > 0 && kg <= 500 && reps >= 1 && reps <= 15;
  const orm = valid ? epley(kg, reps) : 0;
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
      <motion.aside
        role="dialog" aria-modal="true" aria-label={e.name}
        initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 38 }}
        onKeyDown={(k) => k.key === "Escape" && onClose()}
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col gap-4 overflow-y-auto border-l border-line bg-surface p-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs text-muted">{e.group} · {e.equip} · {e.level}</div>
            <h2 className="display mt-1 text-2xl">{e.name}</h2>
          </div>
          <button autoFocus onClick={onClose} aria-label="Tutup" className="grid size-9 shrink-0 place-items-center rounded-lg border border-line"><I.x width={16} height={16} /></button>
        </div>
        <div className="grid grid-cols-[110px_1fr] items-center gap-4 rounded-xl bg-surface-2 p-3">
          <div className="grid place-items-center"><MuscleGlyph group={e.group} /></div>
          <dl className="grid gap-2 text-sm">
            <div><dt className="text-xs text-muted">Otot utama</dt><dd className="font-semibold">{e.primary}</dd></div>
            {e.secondary.length > 0 && <div><dt className="text-xs text-muted">Otot pendukung</dt><dd>{e.secondary.join(", ")}</dd></div>}
            <div><dt className="text-xs text-muted">Skema disarankan</dt><dd className="font-semibold">{e.scheme}</dd></div>
          </dl>
        </div>
        <div>
          <h3 className="mb-2 text-[13px] font-semibold text-muted">Kunci teknik</h3>
          <ol className="flex flex-col gap-1.5">
            {e.cues.map((c, i) => (
              <motion.li key={c} initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.06 }} className="flex gap-2.5 text-sm">
                <span className="num grid size-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] text-white">{i + 1}</span>
                {c}
              </motion.li>
            ))}
          </ol>
        </div>
        <div className="rounded-xl border border-line p-3">
          <h3 className="mb-2 text-[13px] font-semibold text-muted">Estimasi 1RM (Epley)</h3>
          <div className="flex items-end gap-2">
            <label className="text-xs text-muted">Beban (kg)<input inputMode="decimal" value={w} onChange={(x) => setW(x.target.value)} className="mt-1 h-9 w-20 rounded-lg border border-line bg-bg px-2 text-sm text-fg" /></label>
            <label className="text-xs text-muted">Repetisi<input inputMode="numeric" value={r} onChange={(x) => setR(x.target.value)} className="mt-1 h-9 w-16 rounded-lg border border-line bg-bg px-2 text-sm text-fg" /></label>
            <div className="ml-auto text-right">
              <div className="num text-2xl">{valid ? `${fmt(orm, 1)} kg` : "–"}</div>
              <div className="text-[11px] text-muted">{valid ? `80% = ${fmt(orm * 0.8, 1)} kg` : "1–15 repetisi"}</div>
            </div>
          </div>
        </div>
        {e.has3d ? (
          <Link href="/workout/tutorial" className="mt-auto"><Btn className="w-full">Lihat tutorial 3D</Btn></Link>
        ) : (
          <p className="mt-auto text-xs text-muted">Animasi 3D untuk latihan ini belum tersedia.</p>
        )}
      </motion.aside>
    </>
  );
}

// stylised front-body silhouette with the worked muscle group lit
function MuscleGlyph({ group }: { group: string }) {
  const lit = (g: string[]) => (g.includes(group) || group === "Full Body" ? "var(--accent)" : "#3a3a3a");
  return (
    <svg viewBox="0 0 80 110" className="h-28 transition-transform duration-500 group-hover:scale-110" aria-hidden>
      <circle cx="40" cy="12" r="8" fill="#4a4a4a" />
      <path d="M26 24h28l4 4-4 4H26l-4-4z" fill={lit(["Bahu"])} />
      <path d="M28 32h24v14H28z" fill={lit(["Dada"])} rx="3" />
      <path d="M30 47h20v18H30z" fill={lit(["Core", "Punggung"])} />
      <path d="M18 30l6-2 2 22-6 2z M62 30l-6-2-2 22 6 2z" fill={lit(["Lengan"])} />
      <path d="M30 66h9l-1 34h-7z M41 66h9l-1 34h-7z" fill={lit(["Kaki"])} />
    </svg>
  );
}
