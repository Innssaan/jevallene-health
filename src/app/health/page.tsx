"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { Btn, Card, CardHead, CountUp, LineChart, PageTitle, Pill, Segmented, Stagger } from "@/components/ui";
import { bmi, bmiLabel, bmr, fmt, tdee } from "@/lib/calc";
import { BODYFAT_90D, WEIGHT_90D } from "@/lib/data";
import { addDays, fmtDate, shortDay, useToday } from "@/lib/dates";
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
  const n = range === "30" ? 5 : 13;
  const step = 7.5; // one point per ~week
  // month name under the first point of each month
  const labels = Array.from({ length: n }, (_, i) => {
    if (!now) return "";
    const d = addDays(now, -Math.round((n - 1 - i) * step));
    const prev = addDays(now, -Math.round((n - i) * step));
    return i === 0 || d.getMonth() !== prev.getMonth() ? fmtDate(d, { month: "short" }) : "";
  });
  const whenLabel = (w: { date?: string; ago?: number }) =>
    w.date ? (Number.isNaN(Date.parse(w.date)) ? w.date : shortDay(new Date(w.date))) : now && w.ago !== undefined ? shortDay(addDays(now, -w.ago)) : "";
  const series = metric === "w" ? WEIGHT_90D : BODYFAT_90D;
  const data = range === "30" ? series.slice(-5) : series;
  const wN = Number(newW.replace(",", "."));
  const wValid = wN >= 30 && wN <= 300;

  const saveWeight = () => {
    if (!wValid) return;
    update((s) => ({ profile: { ...s.profile, weightKg: wN }, weightLog: [...s.weightLog, { date: new Date().toISOString().slice(0, 10), kg: wN }] }));
    setNewW("");
    toast(`Berat ${fmt(wN, 1)} kg tersimpan`);
  };

  const cards = [
    { l: "Berat badan", v: profile.weightKg, d: 1, u: "kg", s: <span className="font-bold">−3,6 kg / 90 hari</span>, hero: true },
    { l: "BMI", v: b, d: 1, u: "", s: <Pill tone={b < 25 && b >= 18.5 ? "good" : "warn"}>{bmiLabel(b, settings.lang)} · 18,5–24,9</Pill> },
    { l: "BMR · Mifflin-St Jeor", v: bmr(profile), d: 0, u: "kkal", s: "energi saat istirahat" },
    { l: `TDEE · ×${profile.activity}`, v: tdee(profile), d: 0, u: "kkal", s: "kebutuhan harian" },
    { l: "Lemak tubuh", v: 18.9, d: 1, u: "%", s: "BIA, input manual" },
  ];

  return (
    <>
      <PageTitle title={t("healthCenter")} sub={`Pengukuran terakhir: ${weightLog.length ? whenLabel(weightLog[weightLog.length - 1]) : "–"} · 06:30, setelah bangun tidur`} />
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
                <LineChart
                  data={data}
                  height={240}
                  labels={labels}
                  ariaLabel={metric === "w" ? "Berat turun dari 76,0 ke 72,4 kg" : "Lemak tubuh turun dari 21,5 ke 18,9 persen"}
                  format={(v) => (metric === "w" ? `${fmt(v, 1)} kg` : `${fmt(v, 1)}%`)}
                />
              </motion.div>
            </AnimatePresence>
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
                {[...weightLog].reverse().map((w, i) => (
                  <motion.li key={`${w.date ?? w.ago}-${w.kg}-${i}`} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} className="flex justify-between rounded-lg bg-surface-2 px-3 py-2.5">
                    <span>{whenLabel(w)}</span>
                    <span className="font-bold">{fmt(w.kg, 1)} kg</span>
                    <span className={i === 0 ? "text-warn" : "text-good"}>{i === 0 ? "Lokal · antre" : "Cloud"}</span>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </Card>
        </div>
        <p className="rounded-xl border border-line bg-surface p-4 text-[13px] text-muted">{t("disclaimer")} Konsultasikan dengan tenaga kesehatan untuk keputusan medis.</p>
      </Stagger>
    </>
  );
}
