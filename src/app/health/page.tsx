"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Btn, Card, CardHead, CountUp, LineChart, PageTitle, Pill, Segmented, Stagger } from "@/components/ui";
import { bmi, bmiLabel, bmr, fmt, tdee } from "@/lib/calc";
import { BODYFAT_90D } from "@/lib/data";
import { avg7, trendPerWeek, weightSeries } from "@/lib/progress";
import { I } from "@/components/icons";
import { addDays, fmtDate, isoDay, shortDay, useToday } from "@/lib/dates";
import { useStore } from "@/lib/store";
import { WeightCoach } from "@/components/WeightCoach";

const ACT = [
  { v: 1.2, l: "Minim" },
  { v: 1.375, l: "Ringan" },
  { v: 1.55, l: "Sedang" },
  { v: 1.725, l: "Tinggi" },
];

export default function Health() {
  const { t, profile, settings, update, weightLog, toast } = useStore();
  const [range, setRange] = useState<"30" | "90">("90");
  const [metric, setMetric] = useState<"w" | "bf">("w");
  const [newW, setNewW] = useState("");
  const now = useToday();
  const b = bmi(profile);
  const series = now ? weightSeries(weightLog, now) : [];
  const days = range === "30" ? 30 : 90;
  const inRange = series.filter((p) => now && now.getTime() - p.day.getTime() <= days * 864e5);
  const avg = now ? avg7(series, now) : null;
  const trend = now ? trendPerWeek(series, now) : null;
  const change90 = series.length > 1 ? series[series.length - 1].kg - (series.find((p) => now && now.getTime() - p.day.getTime() <= 90 * 864e5) ?? series[0]).kg : 0;
  // body-fat has no log yet: demo series, one point per ~week
  const bf = range === "30" ? BODYFAT_90D.slice(-5) : BODYFAT_90D;
  const pts = metric === "w" ? inRange.map((p) => p.day) : bf.map((_, i) => (now ? addDays(now, -Math.round((bf.length - 1 - i) * 7.5)) : null));
  const data = metric === "w" ? inRange.map((p) => p.kg) : bf;
  // month name under the first point of each month
  const labels = pts.map((d, i) => (d && (i === 0 || d.getMonth() !== pts[i - 1]?.getMonth()) ? fmtDate(d, { month: "short" }) : ""));
  const wN = Number(newW.replace(",", "."));
  const wValid = wN >= 30 && wN <= 300;

  const saveWeight = () => {
    if (!wValid) return;
    update((s) => ({ profile: { ...s.profile, weightKg: wN }, weightLog: [...s.weightLog.filter((w) => w.date !== isoDay(new Date())), { date: isoDay(new Date()), kg: wN }] }));
    setNewW("");
    toast(`Berat ${fmt(wN, 1)} kg tersimpan`);
  };

  const cards = [
    { l: "Berat badan", v: profile.weightKg, d: 1, u: "kg", s: <span className="font-bold">{change90 > 0 ? "+" : ""}{fmt(change90, 1)} kg / 90 hari</span>, hero: true },
    { l: "BMI", v: b, d: 1, u: "", s: <Pill tone={b < 25 && b >= 18.5 ? "good" : "warn"}>{bmiLabel(b, settings.lang)} · 18,5–24,9</Pill> },
    { l: "BMR · Mifflin-St Jeor", v: bmr(profile), d: 0, u: "kkal", s: "energi saat istirahat" },
    { l: `TDEE · ×${profile.activity}`, v: tdee(profile), d: 0, u: "kkal", s: "kebutuhan harian" },
    { l: "Lemak tubuh", v: 18.9, d: 1, u: "%", s: "BIA, input manual" },
  ];

  return (
    <>
      <PageTitle title={t("healthCenter")} sub={`Pengukuran terakhir: ${series.length ? shortDay(series[series.length - 1].day) : "–"}`} />
      <Stagger className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {cards.map((c) => (
            <Card key={c.l} className={c.hero ? "grain stripes col-span-2 overflow-hidden !border-accent !bg-accent text-white md:col-span-1" : ""}>
              <div className={`text-[13px] ${c.hero ? "text-white/85" : "text-muted"}`}>{c.l}</div>
              <div className="my-1 flex items-baseline gap-1.5">
                <CountUp value={c.v} decimals={c.d} className="text-[32px] leading-none" />
                <span className="font-bold">{c.u}</span>
              </div>
              <div className={`text-[13px] ${c.hero ? "text-white" : "text-muted"}`}>{c.s}</div>
            </Card>
          ))}
        </div>

        <WeightCoach />

        <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
          <Card hover={false}>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h2 className="display text-3xl">Grafik historis</h2>
              <div className="flex flex-wrap gap-2">
                <Segmented id="metric" label="Metrik" value={metric} onChange={setMetric} options={[{ value: "w", label: "Berat" }, { value: "bf", label: "Lemak %" }]} />
                <Segmented id="range" label="Rentang" value={range} onChange={setRange} options={[{ value: "30", label: "30 H" }, { value: "90", label: "90 H" }]} />
              </div>
            </div>
            <AnimatePresence mode="wait">
              <motion.div key={metric + range} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                {data.length > 1 ? (
                <LineChart
                    data={data}
                    height={240}
                    labels={labels}
                    ariaLabel={metric === "w" ? (data.length ? `Berat dari ${fmt(data[0], 1)} ke ${fmt(data[data.length - 1], 1)} kg` : "Belum ada data berat") : "Lemak tubuh turun dari 21,5 ke 18,9 persen"}
                    format={(v) => (metric === "w" ? `${fmt(v, 1)} kg` : `${fmt(v, 1)}%`)}
                  />
                ) : (
                  <p className="grid h-[240px] place-items-center text-sm text-muted">Catat berat minimal 2× untuk melihat grafik.</p>
                )}
              </motion.div>
            </AnimatePresence>
            {metric === "w" && (
              <div className="mt-3 flex flex-wrap gap-2 text-[13px]">
                <Pill>{data.length} penimbangan</Pill>
                {avg !== null && <Pill>Rata-rata 7 hari: {fmt(avg, 1)} kg</Pill>}
                <Pill tone={trend === null ? "neutral" : (profile.goal === "bulk" ? trend > 0 : trend < 0) ? "good" : "warn"}>
                  {trend === null ? "Tren muncul setelah ≥3 timbangan dalam 10+ hari" : `Tren: ${trend > 0 ? "+" : ""}${fmt(trend, 2)} kg/minggu`}
                </Pill>
              </div>
            )}
          </Card>

          <Card hover={false}>
            <CardHead title="Catat berat hari ini" />
            <div className="flex gap-2">
              <label htmlFor="nw" className="sr-only">Berat badan (kg)</label>
              <input id="nw" inputMode="decimal" placeholder={fmt(profile.weightKg, 1)} value={newW} onChange={(e) => setNewW(e.target.value)} onKeyDown={(e) => e.key === "Enter" && saveWeight()} className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-4 text-lg font-bold" />
              <Btn onClick={saveWeight} disabled={!wValid} className="h-12 disabled:opacity-40">Simpan</Btn>
            </div>
            {newW && !wValid && <p className="mt-2 text-xs font-semibold text-accent-ink">Masukkan 30–300 kg.</p>}
            <p className="mt-3 text-xs text-muted">BMI, BMR, TDEE, dan target nutrisi dihitung ulang otomatis.</p>

            <h3 className="mb-2 mt-6 text-sm font-bold">Tingkat aktivitas (untuk TDEE)</h3>
            <div className="grid grid-cols-2 gap-2">
              {ACT.map((a) => (
                <button key={a.v} onClick={() => update((s) => ({ profile: { ...s.profile, activity: a.v } }))} aria-pressed={profile.activity === a.v}
                  className={`h-11 rounded-xl text-sm font-semibold transition-colors ${profile.activity === a.v ? "bg-fg text-bg" : "bg-surface-2 hover:bg-line"}`}>
                  {a.l} · ×{a.v}
                </button>
              ))}
            </div>
          </Card>
        </div>

        <div className="grid gap-3 lg:grid-cols-3">
          <Card hover={false}>
            <CardHead title="Komposisi Tubuh" />
            <div className="mb-4 flex h-4 overflow-hidden rounded-full">
              {[{ w: 45, c: "var(--accent)" }, { w: 19, c: "var(--fg)" }, { w: 36, c: "var(--muted)" }].map((s, i) => (
                <motion.span key={i} style={{ background: s.c }} initial={{ width: 0 }} animate={{ width: `${s.w}%` }} transition={{ delay: 0.3 + i * 0.15, duration: 0.8 }} />
              ))}
            </div>
            <dl className="flex flex-col gap-2.5 text-sm">
              {[["Massa otot", "32,6 kg · 45%", "var(--accent)"], ["Lemak tubuh", "13,7 kg · 18,9%", "var(--fg)"], ["Air, tulang, lainnya", "26,1 kg", "var(--muted)"], ["Lemak viseral", "Level 7", ""]].map(([l, v, c]) => (
                <div key={l} className="flex justify-between">
                  <dt className="flex items-center gap-2">{c && <span className="size-2.5 rounded-sm" style={{ background: c }} />}{l}</dt>
                  <dd className="font-bold">{v}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card hover={false}>
            <CardHead title="Lingkar Tubuh" />
            <div className="grid grid-cols-2 gap-2">
              {[["Pinggang", 81, -3], ["Dada", 98, 0], ["Lengan atas", 33, 1], ["Paha", 55, 0]].map(([l, v, d]) => (
                <div key={l} className="rounded-xl bg-surface-2 p-3">
                  <div className="text-xs text-muted">{l}</div>
                  <span className="num text-2xl">{v}</span> cm{" "}
                  <span className={`text-xs font-bold ${Number(d) ? "text-good" : "text-muted"}`}>{Number(d) > 0 ? `+${d}` : Number(d) < 0 ? d : "±0"}</span>
                </div>
              ))}
            </div>
          </Card>
          <Card hover={false}>
            <CardHead title="Riwayat Data" />
            <ul className="flex flex-col gap-1.5 text-sm">
              <AnimatePresence initial={false}>
                {[...series].reverse().slice(0, 8).map((w, i, arr) => {
                  const prev = arr[i + 1];
                  const d = prev ? Math.round((w.kg - prev.kg) * 10) / 10 : 0;
                  const key = isoDay(w.day);
                  return (
                    <motion.li key={key} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="flex items-center gap-3 overflow-hidden rounded-lg bg-surface-2 px-3 py-2">
                      <span className="flex-1">{shortDay(w.day)}</span>
                      <span className="font-bold">{fmt(w.kg, 1)} kg</span>
                      <span className={`w-12 text-right text-xs ${!prev || d === 0 ? "text-muted" : (d < 0) === (profile.goal !== "bulk") ? "text-good" : "text-warn"}`}>{prev ? `${d > 0 ? "+" : ""}${fmt(d, 1)}` : "—"}</span>
                      <button onClick={() => { update((s) => { const rest = s.weightLog.filter((x) => x.date !== key); const latest = [...rest].sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "")).at(-1); return { weightLog: rest, profile: { ...s.profile, weightKg: latest?.kg ?? s.profile.weightKg } }; }); toast(`Data ${shortDay(w.day)} dihapus`); }} aria-label={`Hapus data ${shortDay(w.day)}`} className="grid size-8 place-items-center rounded-md text-muted hover:bg-fg/10 hover:text-fg">
                        <I.x width={14} height={14} />
                      </button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
          </Card>
        </div>
        <p className="rounded-xl border border-line bg-surface p-4 text-[13px] text-muted">{t("disclaimer")} Konsultasikan dengan tenaga kesehatan untuk keputusan medis.</p>
      </Stagger>
    </>
  );
}
