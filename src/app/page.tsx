"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { DumbbellArt, HeroArt, ScaleArt } from "@/components/Art";
import { GlowChecklist } from "@/components/GlowChecklist";
import { I } from "@/components/icons";
import { Btn, Card, CardHead, CountUp, Empty, LineChart, Meter, Stagger } from "@/components/ui";
import { WeightSheet } from "@/components/WeightSheet";
import { fmt, pace } from "@/lib/calc";
import { fmtDate, isoDay, parseDay, shortDay, useToday, weekdayIdx } from "@/lib/dates";
import { useNutrition } from "@/lib/nutrition";
import { DAY_LABEL, sessionFor, volume } from "@/lib/program";
import { streak, weightSeries } from "@/lib/progress";
import { useStore } from "@/lib/store";

export default function Dashboard() {
  const { profile, plan, active, settings, weightLog, workouts, runs, foodHistory, water, addWater } = useStore();
  const { target, eaten, waterMl, waterTarget } = useNutrition();
  const now = useToday();
  const [weigh, setWeigh] = useState(false);
  if (!now) return null;

  const today = plan[weekdayIdx(now)];
  const lifting = today !== "rest" && today !== "run";
  const exCount = lifting ? sessionFor(today, settings.place, profile.experience).length : 0;
  const days = new Set([...workouts.map((w) => w.date), ...runs.map((r) => r.date), ...weightLog.map((w) => w.date), ...foodHistory.map((f) => f.date ?? ""), ...Object.keys(water).filter((d) => water[d] > 0)]);
  const st = streak(days, now);
  const doneToday = workouts.some((w) => w.date === isoDay(now)) || (today === "run" && runs.some((r) => r.date === isoDay(now)));
  const hour = now.getHours();
  const hello = hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 19 ? "Selamat sore" : "Selamat malam";

  const series = weightSeries(weightLog, now).slice(-30);
  const lastW = weightLog.at(-1);
  const first = weightLog[0];
  const change = lastW && first ? lastW.kg - first.kg : 0;

  const recent = [
    ...workouts.map((w) => ({ id: w.id, date: w.date, title: DAY_LABEL[w.type], meta: `${w.min} mnt · ${fmt(volume(w))} kg${w.avgHr ? ` · ♥ ${w.avgHr}` : ""}`, href: "/workout", icon: "logo" as const })),
    ...runs.map((r) => ({ id: r.id, date: r.date, title: `Lari ${fmt(r.km, 2)} km`, meta: `${pace(r.sec / r.km)} /km${r.avgHr ? ` · ♥ ${r.avgHr}` : ""}`, href: "/running", icon: "run" as const })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);

  return (
    <>
      <div className="mb-4 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] text-muted">{fmtDate(now, { weekday: "long", day: "numeric", month: "long" })}</p>
          <motion.h1 initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="display truncate text-[24px]">
            {hello}, {profile.name.split(" ")[0] || "kamu"}
          </motion.h1>
        </div>
        {st > 0 && (
          <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", delay: 0.2 }} className="flex shrink-0 items-center gap-1.5 rounded-full bg-accent/12 px-3 py-1.5 text-accent-ink" title="Hari berturut-turut dengan aktivitas tercatat">
            <motion.span animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 1.6 }}>
              <I.flame width={15} height={15} />
            </motion.span>
            <span className="num text-[14px]">{st}</span>
            <span className="text-[12px]">hari</span>
          </motion.div>
        )}
      </div>

      <Stagger className="grid gap-3 lg:grid-cols-3">
        {/* today */}
        <Card className="overflow-hidden lg:col-span-2">
          <HeroArt className="pointer-events-none absolute -right-16 -top-10 hidden h-56 w-80 opacity-60 sm:block" />
          <div className="relative max-w-sm">
            <p className="text-[12px] font-semibold uppercase tracking-[0.12em] text-muted">Hari ini</p>
            <h2 className="display mt-1 text-[26px] leading-tight">{active ? "Sesi sedang berjalan" : doneToday ? "Sudah beres hari ini" : DAY_LABEL[today]}</h2>
            <p className="mt-1 text-[13px] text-muted">
              {active
                ? `${DAY_LABEL[active.type]} · lanjutkan dari set terakhir`
                : doneToday
                  ? "Kerja bagus. Fokus makan cukup protein dan tidur."
                  : lifting
                    ? `${exCount} latihan · ${settings.place === "gym" ? "gym" : "di rumah"} · ±${exCount * 8} menit`
                    : today === "run"
                      ? "Lari santai 20–40 menit, bisa ngobrol sambil lari."
                      : "Hari pemulihan. Jalan kaki ringan tetap bagus."}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {active || (lifting && !doneToday) ? (
                <Link href={active ? "/workout" : "/workout?start=1"}>
                  <Btn size="lg"><I.play width={16} height={16} /> {active ? "Lanjutkan" : "Mulai latihan"}</Btn>
                </Link>
              ) : today === "run" && !doneToday ? (
                <Link href="/running/live">
                  <Btn size="lg"><I.run width={16} height={16} /> Mulai lari</Btn>
                </Link>
              ) : (
                <Link href="/workout">
                  <Btn variant="soft">Lihat jadwal <I.arrowRight width={14} height={14} /></Btn>
                </Link>
              )}
            </div>
          </div>
        </Card>

        {/* weight */}
        <Card>
          <CardHead
            title="Berat badan"
            action={
              <Btn size="sm" variant="soft" onClick={() => setWeigh(true)}>
                <I.plus width={13} height={13} /> Catat
              </Btn>
            }
          />
          {series.length > 1 ? (
            <>
              <div className="flex items-baseline gap-2">
                <CountUp value={lastW!.kg} decimals={1} className="text-[28px] leading-none" />
                <span className="text-[13px] text-muted">kg</span>
                <span className={`ml-auto text-[12px] font-semibold ${change === 0 ? "text-muted" : (profile.goal === "bulk" ? change > 0 : change < 0) ? "text-good" : "text-warn"}`}>
                  {change > 0 ? "+" : ""}
                  {fmt(change, 1)} kg sejak awal
                </span>
              </div>
              <div className="mt-2">
                <LineChart data={series.map((p) => p.kg)} height={80} format={(v) => `${fmt(v, 1)} kg`} ariaLabel="Tren berat 30 catatan terakhir" target={profile.goal === "maintain" ? undefined : profile.targetKg} />
              </div>
            </>
          ) : (
            <Empty compact art={<ScaleArt />} title={lastW ? `${fmt(lastW.kg, 1)} kg` : "Belum ada catatan"} text="Timbang kapan saja; grafik muncul setelah 2 catatan." />
          )}
        </Card>

        <GlowChecklist trained={doneToday} rest={today === "rest"} waterOk={waterMl >= waterTarget} />

        {/* today's numbers */}
        <Card className="lg:col-span-2">
          <CardHead title="Asupan hari ini" action={<Link href="/nutrition" className="text-[12px] font-semibold text-accent-ink hover:underline">Catat makan</Link>} />
          <div className="flex flex-col gap-4">
            <div className="flex items-baseline gap-1.5">
              <CountUp value={Math.max(0, target.kcal - Math.round(eaten.kcal))} className="text-[32px] leading-none" />
              <span className="text-[13px] text-muted">kkal tersisa · target {fmt(target.kcal)}</span>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <Meter label="Protein" now={Math.round(eaten.p)} max={target.protein} unit=" g" />
              <Meter label="Karbo" now={Math.round(eaten.c)} max={target.carbs} unit=" g" color="var(--fg)" delay={0.05} />
              <Meter label="Lemak" now={Math.round(eaten.f)} max={target.fat} unit=" g" color="var(--muted)" delay={0.1} />
            </div>
          </div>
        </Card>

        {/* water */}
        <Card>
          <CardHead title="Air minum" />
          <div className="flex items-center gap-4">
            <WaterGlass value={waterMl / waterTarget} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline gap-1">
                <CountUp value={waterMl / 1000} decimals={2} className="text-[24px] leading-none" />
                <span className="text-[12px] text-muted">/ {fmt(waterTarget / 1000, 1)} L</span>
              </div>
              <div className="mt-3 flex gap-2">
                <Btn size="sm" onClick={() => addWater(250)}><I.drop width={13} height={13} /> +250 ml</Btn>
                <Btn size="sm" variant="ghost" onClick={() => addWater(-250)} disabled={!waterMl} aria-label="Kurangi 250 ml"><I.minus width={13} height={13} /></Btn>
              </div>
            </div>
          </div>
        </Card>

        {/* recent */}
        <Card className="lg:col-span-3">
          <CardHead title="Aktivitas terakhir" />
          {recent.length ? (
            <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {recent.map((r, i) => {
                const Icon = I[r.icon];
                return (
                  <motion.li key={r.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 + i * 0.05 }}>
                    <Link href={r.href} className="flex items-center gap-3 rounded-xl bg-surface-2 p-3 transition-colors hover:bg-line">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent/12 text-accent-ink"><Icon width={16} height={16} /></span>
                      <span className="min-w-0">
                        <span className="block truncate text-[14px] font-medium">{r.title}</span>
                        <span className="block truncate text-[12px] text-muted">{shortDay(parseDay(r.date))} · {r.meta}</span>
                      </span>
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
          ) : (
            <Empty compact art={<DumbbellArt />} title="Belum ada aktivitas" text="Sesi latihan dan lari yang selesai muncul di sini." />
          )}
        </Card>
      </Stagger>

      <WeightSheet open={weigh} onClose={() => setWeigh(false)} />
    </>
  );
}

/** A glass that fills with a gently moving water line. */
function WaterGlass({ value }: { value: number }) {
  const v = Math.max(0, Math.min(1, value));
  const top = 8 + (1 - v) * 64;
  return (
    <svg viewBox="0 0 56 80" className="h-20 w-14 shrink-0" role="img" aria-label={`${Math.round(v * 100)}% target air`}>
      <defs>
        <clipPath id="glass">
          <path d="M8 6 H48 L44 74 Q44 76 42 76 H14 Q12 76 12 74 Z" />
        </clipPath>
      </defs>
      <g clipPath="url(#glass)">
        <motion.path
          fill="var(--accent)"
          opacity={0.85}
          initial={{ y: 70 }}
          animate={{ y: 0, d: [`M-10 ${top} Q14 ${top - 4} 28 ${top} T66 ${top} V90 H-10 Z`, `M-10 ${top} Q14 ${top + 4} 28 ${top} T66 ${top} V90 H-10 Z`] }}
          transition={{ y: { duration: 0.9, ease: [0.22, 1, 0.36, 1] }, d: { repeat: Infinity, repeatType: "mirror", duration: 1.8, ease: "easeInOut" } }}
        />
      </g>
      <path d="M8 6 H48 L44 74 Q44 76 42 76 H14 Q12 76 12 74 Z" fill="none" stroke="var(--line)" strokeWidth={2.5} strokeLinejoin="round" />
    </svg>
  );
}
