"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { BarChart, Card, CardHead, CountUp, LineChart, PageTitle, Pill, Ring, Segmented, Stagger } from "@/components/ui";
import { fmt, weightPlan } from "@/lib/calc";
import { addDays, fmtDate, isoDay, mondayOf, useToday } from "@/lib/dates";
import { RUN_HISTORY, WORKOUT_HISTORY } from "@/lib/data";
import { useStore } from "@/lib/store";
import { achievements, adaptive, streak, weightSeries } from "@/lib/progress";
import { ProgressPhotos, usePhotos } from "@/components/ProgressPhotos";

const PERIODS = {
  week: { label: "minggu lalu", score: 82, delta: 4, vol: [5.7, 5.9, 6.1, 6.3], volPrev: [5.4, 5.6, 5.9, 6.0], labels: ["Upper A", "Lower A", "Upper B", "Lower B"], km: 18.4, kmPrev: 15.1 },
  month: { label: "bulan lalu", score: 86, delta: 9, vol: [22.1, 23.4, 24.6, 26.3], volPrev: [20.4, 21.0, 22.2, 23.1], labels: ["Mg 1", "Mg 2", "Mg 3", "Mg 4"], km: 68.2, kmPrev: 53.7 },
  q: { label: "kuartal lalu", score: 79, delta: 12, vol: [78, 88, 96.4], volPrev: [70, 74, 80], labels: ["Sep", "Okt", "Nov"], km: 181, kmPrev: 142 },
};
const KCAL = [2050, 2140, 2230, 1980, 2190, 2480, 2410, 2120, 2210, 2160, 1950, 2240, 2190, 2160];

export default function Progress() {
  const { t, settings, profile, weightLog, foodHistory, water } = useStore();
  const [p, setP] = useState<keyof typeof PERIODS>("month");
  const d = PERIODS[p];
  const now = useToday();
  const photos = usePhotos();
  const series = now ? weightSeries(weightLog, now) : [];
  const span = p === "week" ? 7 : p === "month" ? 30 : 90;
  const startW = series.find((x) => now && now.getTime() - x.day.getTime() <= span * 864e5);
  const changeKg = startW && series.length ? Math.round((series[series.length - 1].kg - startW.kg) * 10) / 10 : 0;
  const adapt = now ? adaptive(profile, series, now) : null;
  const waterGoal = Math.round(weightPlan(profile).waterMl / 100) * 100;
  // any logged activity counts toward the streak: weigh-in, food, water, workout
  const active = new Set<string>([
    ...series.map((x) => isoDay(x.day)),
    ...foodHistory.flatMap((f) => (f.date ? [f.date] : [])),
    ...Object.keys(water).filter((k) => water[k] > 0),
    ...(now ? WORKOUT_HISTORY.map((w) => isoDay(addDays(now, -w.ago))) : []),
  ]);
  const days = now ? streak(active, now) : 0;
  const first = series[0]?.kg ?? profile.weightKg;
  const badges = achievements({
    streak: days,
    weighIns: series.length,
    changeKg: (series[series.length - 1]?.kg ?? first) - first,
    goal: profile.goal,
    waterDays: Object.values(water).filter((ml) => ml >= waterGoal).length,
    photos: photos.length,
    workouts: WORKOUT_HISTORY.length,
    reachedTarget: profile.goal !== "maintain" && (profile.goal === "cut" ? profile.weightKg <= profile.targetKg : profile.weightKg >= profile.targetKg),
  });
  const label = p === "month" && now ? fmtDate(new Date(now.getFullYear(), now.getMonth() - 1, 1), { month: "long" }) : d.label;

  return (
    <>
      <PageTitle title={t("analytics")} sub={`Dibandingkan dengan ${label}`}>
        <Segmented id="period" label="Periode" value={p} onChange={setP} options={[{ value: "week", label: "Minggu" }, { value: "month", label: "Bulan" }, { value: "q", label: "3 Bulan" }]} />
      </PageTitle>

      <Stagger className="flex flex-col gap-3" key={p}>
        <div className="grid gap-3 lg:grid-cols-[1fr_2fr]">
          <Card className="grain stripes relative flex flex-col justify-between gap-6 overflow-hidden !border-accent !bg-accent text-white">
            <div className="text-xs font-bold uppercase tracking-[0.16em]">Skor konsistensi</div>
            <div className="flex items-end gap-3">
              <CountUp value={d.score} className="text-[88px] leading-[0.8]" />
              <span className="mb-2 rounded-full bg-white px-2.5 py-1 text-sm font-extrabold text-[#111]">+{d.delta}</span>
            </div>
            <p className="text-sm font-semibold text-white/90">15 dari 16 sesi workout, 11 dari 12 lari, 24 hari target kalori tercapai.</p>
          </Card>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {[
              { l: "Berat badan", v: changeKg, d: 1, u: "kg", s: adapt?.status === "ok" ? "sesuai rencana" : adapt?.status === "slow" ? "lebih lambat" : adapt?.status === "fast" ? "lebih cepat" : adapt?.status === "wrong" ? "berlawanan arah" : "data kurang", tone: adapt?.status === "ok" ? "good" : adapt?.status === "data" ? "neutral" : "warn" },
              { l: "Volume latihan", v: d.vol.reduce((a, b) => a + b, 0), d: 1, u: "ton", s: `+${Math.round((d.vol.reduce((a, b) => a + b) / d.volPrev.reduce((a, b) => a + b) - 1) * 100)}%`, tone: "good" },
              { l: "Jarak lari", v: d.km, d: 1, u: "km", s: `+${fmt(d.km - d.kmPrev, 1)} km`, tone: "good" },
              { l: "Protein rata-rata", v: 138, d: 0, u: "g", s: "95% target", tone: "neutral" },
              { l: "Hidrasi rata-rata", v: 2.5, d: 1, u: "L", s: "89% target", tone: "warn" },
              { l: "Pace rata-rata", v: 5.42, d: 2, u: "/km", s: "−11 dtk/km", tone: "good" },
            ].map((s) => (
              <Card key={s.l}>
                <div className="text-xs text-muted">{s.l}</div>
                <div className="my-1"><CountUp value={s.v} decimals={s.d} className="text-[28px] leading-none" /> <span className="text-sm font-bold">{s.u}</span></div>
                <Pill tone={s.tone as "good"}>{s.s}</Pill>
              </Card>
            ))}
          </div>
        </div>

        {now && <Heatmap now={now} />}

        <div className="grid gap-3 lg:grid-cols-2">
          <Card hover={false}>
            <CardHead
              title="Workout analytics · volume (ton)"
              action={<div className="flex gap-3 text-xs text-muted"><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-accent" />Sekarang</span><span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-muted/50" />Sebelumnya</span></div>}
            />
            <BarChart labels={d.labels} ariaLabel="Volume latihan per periode dibanding periode sebelumnya" series={[{ name: "Sebelumnya", values: d.volPrev, color: "color-mix(in srgb, var(--muted) 45%, transparent)" }, { name: "Sekarang", values: d.vol, color: "var(--accent)" }]} />
          </Card>
          <Card hover={false}>
            <CardHead title="Nutrition trends · kalori harian" action={<Pill>Target 2.200</Pill>} />
            <LineChart data={KCAL} height={200} ariaLabel="Kalori harian 14 hari terakhir, akhir pekan lebih tinggi" format={(v) => `${fmt(v)} kkal`} labels={["", "", "", "", "", "Sab", "Min", "", "", "", "", "", "Sab", "Min"]} />
            <p className="mt-2 text-[13px] text-muted">Akhir pekan rata-rata <b className="text-fg">260 kkal</b> di atas target.</p>
          </Card>
        </div>

        <div className="grid gap-3 lg:grid-cols-3">
          <Card hover={false}>
            <CardHead title="Personal Records" />
            <ul className="flex flex-col gap-2">
              {[["Back Squat · 1RM est.", "105 kg", "+5"], ["Bench Press · 8 rep", "70 kg", "+2,5"], ["Lari 5 km", "26:54", "−41 dtk"], ["Pull-up · maks rep", "11", "+2"]].map(([l, v, dl], i) => (
                <motion.li key={l} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 + i * 0.08 }} className="flex items-center justify-between rounded-xl bg-surface-2 px-3.5 py-3 text-sm">
                  <span className="flex items-center gap-2"><I.trophy width={16} height={16} className="text-accent-ink" />{l}</span>
                  <span><span className="num text-lg">{v}</span> <span className="text-xs font-bold text-good">{dl}</span></span>
                </motion.li>
              ))}
            </ul>
          </Card>
          <Card hover={false}>
            <CardHead title="Goal progress" />
            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              {[{ v: 0.45, l: "Berat 68 kg", s: "±10 minggu", c: "var(--accent)" }, { v: 0.6, l: "10K < 55 m", s: "PR 58:20", c: "#f5a524" }, { v: 0.7, l: "Bench 80 kg", s: "saat ini 70", c: "var(--fg)" }].map((g) => (
                <div key={g.l} className="flex flex-col items-center gap-2">
                  <Ring value={g.v} size={92} color={g.c} label={`${g.l} ${Math.round(g.v * 100)} persen`}>
                    <span className="num text-xl">{Math.round(g.v * 100)}%</span>
                  </Ring>
                  <b className="text-[13px]">{g.l}</b>
                  <span className="text-muted">{g.s}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card hover={false}>
            <CardHead title="Pencapaian" action={<Link href="/settings" className="text-xs font-semibold text-accent-ink">Atur gamifikasi</Link>} />
            {settings.gamification ? (
              <>
                <p className="mb-3 text-[13px] text-muted">
                  Streak aktif: <b className="text-fg">{days} hari</b> {days === 0 ? "· catat apa saja hari ini untuk memulai" : "· timbang, makan, air, atau latihan dihitung"}
                </p>
                <ul className="grid grid-cols-4 gap-3 text-center text-[11px]">
                  {badges.map((x, i) => (
                    <motion.li key={x.id} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", delay: 0.1 + i * 0.05 }} title={x.on ? "Tercapai" : `${Math.round(x.progress * 100)}%`}>
                      <div className={`num relative mx-auto mb-1.5 grid size-12 place-items-center overflow-hidden rounded-xl text-base ${x.on ? "bg-accent text-white" : "border border-dashed border-line text-muted"}`}>
                        {x.badge}
                        {!x.on && <span className="absolute inset-x-0 bottom-0 bg-accent/25" style={{ height: `${x.progress * 100}%` }} />}
                      </div>
                      <span className={x.on ? "" : "text-muted"}>{x.label}</span>
                      <span className="sr-only">{x.on ? ", tercapai" : `, ${Math.round(x.progress * 100)} persen`}</span>
                    </motion.li>
                  ))}
                </ul>
              </>
            ) : (
              <p className="text-sm text-muted">Gamifikasi dimatikan. Aktifkan di Pengaturan untuk melihat badge dan streak.</p>
            )}
          </Card>
          <ProgressPhotos />
        </div>
      </Stagger>
    </>
  );
}

// deterministic pseudo-random so the same day always shows the same history
const hash = (n: number) => {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
};

function Heatmap({ now }: { now: Date }) {
  const WEEKS = 12;
  const start = addDays(mondayOf(now), -(WEEKS - 1) * 7);
  const days = Array.from({ length: WEEKS * 7 }, (_, i) => {
    const d = addDays(start, i);
    const ago = Math.round((now.getTime() - d.getTime()) / 864e5);
    const dow = (d.getDay() + 6) % 7;
    let lvl = 0;
    if (ago < 0) lvl = -1;
    else if (WORKOUT_HISTORY.some((h) => h.ago === ago) && RUN_HISTORY.some((r) => r.ago === ago)) lvl = 3;
    else if (WORKOUT_HISTORY.some((h) => h.ago === ago)) lvl = 2;
    else if (RUN_HISTORY.some((r) => r.ago === ago)) lvl = 1;
    else if (ago > 10) {
      // older history: 4-day split Mon/Tue/Fri/Sat + runs, ~85% adherence
      const r = hash(Math.floor(d.getTime() / 864e5));
      const planned = [0, 1, 4, 5].includes(dow);
      lvl = planned ? (r < 0.85 ? (r < 0.25 ? 3 : 2) : 0) : r < 0.3 ? 1 : 0;
    }
    return { d, lvl, ago };
  });
  const active = days.filter((x) => x.lvl > 0).length;
  const shade = ["var(--surface-2)", "color-mix(in srgb, var(--accent) 35%, var(--surface-2))", "color-mix(in srgb, var(--accent) 70%, var(--surface-2))", "var(--accent)"];
  return (
    <Card hover={false}>
      <CardHead title={`Aktivitas 12 minggu · ${active} hari aktif`} />
      <div className="flex gap-2 overflow-x-auto pb-1">
        <div className="grid shrink-0 grid-rows-7 gap-1 pr-1 text-[10px] text-muted">
          {["Sen", "", "Rab", "", "Jum", "", "Min"].map((l, i) => <span key={i} className="h-3.5 leading-[14px]">{l}</span>)}
        </div>
        <div className="grid grid-flow-col grid-rows-7 gap-1">
          {days.map((x, i) => (
            <motion.span
              key={i}
              title={`${fmtDate(x.d, { weekday: "short", day: "numeric", month: "short" })}${x.lvl > 0 ? ["", " · lari", " · workout", " · workout + lari"][x.lvl] : x.lvl === 0 ? " · istirahat" : ""}`}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: Math.floor(i / 7) * 0.03 }}
              className={`size-3.5 rounded-[3px] ${x.ago === 0 ? "ring-1 ring-fg" : ""}`}
              style={{ background: x.lvl < 0 ? "transparent" : shade[x.lvl], border: x.lvl < 0 ? "1px dashed var(--line)" : undefined }}
            />
          ))}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-1.5 text-[11px] text-muted">
        Istirahat {shade.map((c, i) => <span key={i} className="size-3 rounded-[3px]" style={{ background: c }} />)} Workout + lari
      </div>
    </Card>
  );
}
