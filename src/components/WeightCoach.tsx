"use client";

import { AnimatePresence, motion } from "motion/react";
import { RATE_OPTIONS, bmiLabel, fmt, weightPlan, withGoal, type Goal } from "@/lib/calc";
import { addDays, fmtDate, isoDay, parseDay, useToday } from "@/lib/dates";
import { FOODS } from "@/lib/data";
import { foodFlags } from "@/lib/nutrition";
import { useStore } from "@/lib/store";
import { adaptive, weightSeries, type AdaptStatus } from "@/lib/progress";
import { I } from "./icons";
import { Card, LineChart, Pill, Segmented } from "./ui";

const LIMIT_IDS = ["teh-manis", "kopi-susu", "pisang-goreng", "bakwan", "mie-instan", "nasi-padang", "ayam-geprek"];
const BULK_IDS = ["alpukat", "jus-alpukat", "oatmeal", "susu", "almond", "kacang-rebus", "rendang", "telur-dadar", "tempe-goreng", "whey", "ubi-rebus", "nasi-putih"];

const TRAIN: Record<Goal, string[]> = {
  cut: [
    "Tetap angkat beban berat 3–4×/minggu supaya yang turun lemak, bukan otot.",
    "Kardio 150–300 menit/minggu, kebanyakan intensitas ringan (masih bisa ngobrol).",
    "Target 8.000–10.000 langkah/hari — pembakar kalori paling diremehkan.",
  ],
  maintain: [
    "Rekomposisi: latihan beban 3–4×/minggu + protein cukup, berat tetap tapi bentuk badan berubah.",
    "Kardio 150 menit/minggu untuk kesehatan jantung.",
    "Naikkan beban atau repetisi sedikit tiap minggu (progressive overload).",
  ],
  bulk: [
    "Latihan beban 4–5×/minggu, 10–20 set per otot per minggu.",
    "Naikkan beban 2,5 kg bila semua repetisi tercapai dengan RPE ≤ 8.",
    "Kardio ringan 2×/minggu cukup, jangan sampai menghabiskan surplus kalori.",
  ],
};
const HABITS: Record<Goal, string[]> = {
  cut: [
    "Timbang 3–7×/minggu kapan saja, lihat rata-rata mingguan — angka harian naik turun karena air.",
    "Evaluasi tiap 2 minggu: bila rata-rata tidak turun, kurangi 100–150 kkal atau tambah 2.000 langkah.",
    "Tidur 7–9 jam; kurang tidur menaikkan rasa lapar.",
  ],
  maintain: [
    "Timbang 2–3×/minggu; naik-turun ±1 kg masih normal.",
    "Ukur lingkar pinggang sebulan sekali untuk memantau lemak.",
    "Tidur 7–9 jam untuk pemulihan.",
  ],
  bulk: [
    "Bila naik lebih dari 0,5%/minggu, kurangi 100–150 kkal — kelebihannya jadi lemak.",
    "Sulit makan banyak? Pilih makanan padat kalori dan minum kalori (susu, jus, smoothie).",
    "Tidur 7–9 jam: otot tumbuh saat istirahat.",
  ],
};

export function WeightCoach() {
  const { profile, update, toast, weightLog } = useStore();
  const now = useToday();
  const plan = weightPlan(profile);
  const t = plan.target;
  const goal = profile.goal;
  const set = (p: Partial<typeof profile>) => update((s) => ({ profile: { ...s.profile, ...p } }));

  const changeGoal = (g: Goal) => {
    if (g === goal) return;
    set(withGoal(profile, g));
    toast("Rencana dan target nutrisi dihitung ulang");
  };
  const setTarget = (kg: number) => {
    const v = Math.round(Math.min(250, Math.max(30, kg)) * 2) / 2;
    const g: Goal = v < profile.weightKg - 0.4 ? "cut" : v > profile.weightKg + 0.4 ? "bulk" : "maintain";
    set({ targetKg: v, goal: g, ratePct: g === goal ? profile.ratePct : g === "cut" ? 0.005 : 0.0025 });
  };

  // weekly projection, capped at a year so the chart stays readable
  const n = plan.weeks ? Math.min(plan.weeks, 52) : 1;
  const projection = plan.weeks
    ? Array.from({ length: n + 1 }, (_, i) => Math.round((profile.weightKg + Math.max(-Math.abs(plan.diff), Math.min(Math.abs(plan.diff), plan.weekly * i))) * 10) / 10)
    : [profile.weightKg, profile.targetKg];
  const adapt = now ? adaptive(profile, weightSeries(weightLog, now), now) : null;
  const waitDays = now && profile.kcalAdjustAt ? Math.max(0, 14 - Math.round((now.getTime() - parseDay(profile.kcalAdjustAt).getTime()) / 864e5)) : 0;
  const eta = now && plan.weeks ? addDays(now, plan.weeks * 7) : null;

  const safe = (ids: string[]) => FOODS.filter((f) => ids.includes(f.id) && !foodFlags(f.tags, profile).allergy.length && !foodFlags(f.tags, profile).dislike.length);
  const eatMore =
    goal === "bulk"
      ? safe(BULK_IDS).slice(0, 6)
      : FOODS.filter((f) => !foodFlags(f.tags, profile).allergy.length && !foodFlags(f.tags, profile).dislike.length && f.cat !== "Suplemen" && f.kcal > 40)
          .sort((a, b) => b.p / b.kcal - a.p / a.kcal) // most protein per calorie: keeps you full
          .slice(0, 6);
  const eatLess = goal === "cut" ? safe(LIMIT_IDS).slice(0, 5) : [];

  // gauge: 15–35 BMI mapped to 0–100%
  const h2 = (profile.heightCm / 100) ** 2;
  const pos = (kg: number) => `${Math.min(100, Math.max(0, ((kg / h2 - 15) / 20) * 100))}%`;

  return (
    <Card hover={false}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold">Panduan Berat Badan</h2>
          <p className="text-[13px] text-muted">
            {fmt(profile.weightKg, 1)} kg · BMI {fmt(plan.bmi, 1)} ({bmiLabel(plan.bmi, "id")}) · rentang sehat untuk {profile.heightCm} cm: <b className="text-fg">{fmt(plan.range.min, 1)}–{fmt(plan.range.max, 1)} kg</b>
          </p>
        </div>
        <Segmented id="wgoal" label="Tujuan" value={goal} onChange={changeGoal} options={[{ value: "cut", label: "Turun" }, { value: "maintain", label: "Tetap" }, { value: "bulk", label: "Naik" }]} />
      </div>

      {/* BMI gauge with current and target markers */}
      <div className="relative mb-7 mt-6" role="img" aria-label={`Berat ${fmt(profile.weightKg, 1)} kg, target ${fmt(profile.targetKg, 1)} kg`}>
        <div className="flex h-2 overflow-hidden rounded-full">
          <span className="bg-[#6ba6ff]" style={{ width: "17.5%" }} />
          <span className="bg-good" style={{ width: "32%" }} />
          <span className="bg-warn" style={{ width: "25.5%" }} />
          <span className="bg-accent" style={{ width: "25%" }} />
        </div>
        <motion.span animate={{ left: pos(profile.weightKg) }} transition={{ type: "spring", stiffness: 200, damping: 25 }} className="absolute -top-5 -translate-x-1/2 text-[11px] font-semibold">
          Sekarang
          <span className="mx-auto mt-0.5 block h-3 w-0.5 bg-fg" />
        </motion.span>
        {goal !== "maintain" && (
          <motion.span animate={{ left: pos(profile.targetKg) }} transition={{ type: "spring", stiffness: 200, damping: 25 }} className="absolute top-1 -translate-x-1/2 text-center text-[11px] font-semibold text-accent-ink">
            <span className="mx-auto mb-0.5 block h-3 w-0.5 bg-accent" />
            Target
          </motion.span>
        )}
        <div className="mt-6 flex justify-between text-[10px] text-muted">
          <span>Kurang</span><span>Normal</span><span>Berlebih</span><span>Obesitas</span>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <div className="flex flex-col gap-3">
          {goal !== "maintain" && (
            <div>
              <div className="mb-1.5 text-[13px] text-muted">Target berat</div>
              <div className="flex items-center gap-2">
                <button onClick={() => setTarget(profile.targetKg - 0.5)} aria-label="Kurangi target 0,5 kg" className="grid size-10 place-items-center rounded-lg border border-line"><I.minus width={16} height={16} /></button>
                <div className="num min-w-24 text-center text-2xl">{fmt(profile.targetKg, 1)} <span className="text-sm text-muted">kg</span></div>
                <button onClick={() => setTarget(profile.targetKg + 0.5)} aria-label="Tambah target 0,5 kg" className="grid size-10 place-items-center rounded-lg border border-line"><I.plus width={16} height={16} /></button>
                <span className={`ml-1 text-[13px] font-semibold ${plan.diff < 0 ? "text-good" : "text-accent-ink"}`}>{plan.diff > 0 ? "+" : ""}{fmt(plan.diff, 1)} kg</span>
              </div>
              {plan.suggested !== profile.weightKg && Math.abs(plan.suggested - profile.targetKg) > 0.4 && (
                <button onClick={() => setTarget(plan.suggested)} className="mt-2 text-[12px] text-accent-ink underline-offset-2 hover:underline">
                  Saran untuk kamu: {fmt(plan.suggested, 1)} kg {plan.bmi >= 25 ? "(tahap pertama, −10%)" : "(masuk rentang sehat)"}
                </button>
              )}
            </div>
          )}

          {goal !== "maintain" && (
            <div>
              <div className="mb-1.5 text-[13px] text-muted">Kecepatan</div>
              <div className="grid gap-1.5">
                {RATE_OPTIONS[goal].map((r) => {
                  const on = Math.abs(profile.ratePct - r.pct) < 1e-6;
                  return (
                    <button key={r.pct} onClick={() => set({ ratePct: r.pct })} aria-pressed={on}
                      className={`flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-left text-[13px] transition-colors ${on ? "border-accent bg-accent/10" : "border-line hover:bg-fg/5"}`}>
                      <span><b>{r.label}</b> <span className="text-muted">· {r.note}</span></span>
                      <span className="num shrink-0">{goal === "cut" ? "−" : "+"}{fmt(profile.weightKg * r.pct, 2)} kg/mg</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3 lg:grid-cols-2">
            {[
              ["Kalori harian", `${fmt(t.kcal)} kkal`, (t.delta === 0 ? "sama dengan TDEE" : `${t.delta > 0 ? "+" : ""}${fmt(t.delta)} dari TDEE`) + (profile.kcalAdjust ? ` · koreksi ${profile.kcalAdjust > 0 ? "+" : ""}${profile.kcalAdjust}` : "")],
              ["Protein", `${t.protein} g`, `${fmt(t.protein / profile.weightKg, 1)} g/kg`],
              ["Karbohidrat", `${t.carbs} g`, "sisa kalori"],
              ["Lemak", `${t.fat} g`, "min. untuk hormon"],
              ["Serat", `${plan.fiber} g`, "14 g / 1.000 kkal"],
              ["Air", `${fmt(plan.waterMl / 1000, 1)} L`, "35 ml/kg + saat latihan"],
            ].map(([l, v, s]) => (
              <div key={l} className="rounded-lg bg-surface-2 px-3 py-2">
                <dt className="text-[11px] text-muted">{l}</dt>
                <dd className="num text-lg">{v}</dd>
                <dd className="text-[11px] text-muted">{s}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          {goal !== "maintain" && (
            <div className="rounded-lg bg-surface-2 p-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2 text-[13px]">
                <span className="text-muted">Proyeksi</span>
                <span>
                  {plan.weeks ? (
                    <>±<b>{plan.weeks} minggu</b>{eta && <> · sekitar <b>{fmtDate(eta, { day: "numeric", month: "long", year: "numeric" })}</b></>}</>
                  ) : (
                    <span className="text-warn">atur target & tujuan yang searah</span>
                  )}
                </span>
              </div>
              <LineChart key={`${profile.targetKg}-${profile.ratePct}-${goal}`} data={projection} height={120} color={goal === "cut" ? "var(--good)" : "var(--accent)"} format={(v) => `${fmt(v, 1)} kg`} ariaLabel={`Proyeksi berat dari ${fmt(profile.weightKg, 1)} ke ${fmt(profile.targetKg, 1)} kg`} />
            </div>
          )}

          {adapt && <AdaptiveBox a={adapt} goal={goal} applied={profile.kcalAdjust ?? 0} waitDays={waitDays}
            apply={() => { set({ kcalAdjust: Math.max(-600, Math.min(600, (profile.kcalAdjust ?? 0) + adapt.adjust)), kcalAdjustAt: isoDay(new Date()) }); toast(`Kalori harian disesuaikan ${adapt.adjust > 0 ? "+" : ""}${adapt.adjust} kkal`); }}
            reset={() => { set({ kcalAdjust: 0 }); toast("Penyesuaian kalori dihapus"); }} />}

          <AnimatePresence initial={false}>
            {plan.tips.map((x) => (
              <motion.p key={x.text} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                className={`overflow-hidden rounded-lg px-3 py-2 text-[13px] ${x.tone === "warn" ? "bg-warn/15 text-warn" : "bg-surface-2 text-muted"}`} role={x.tone === "warn" ? "alert" : undefined}>
                {x.text}
              </motion.p>
            ))}
          </AnimatePresence>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <h3 className="mb-1.5 text-[13px] font-semibold">{goal === "bulk" ? "Makanan padat kalori" : "Paling mengenyangkan"}</h3>
              <ul className="flex flex-wrap gap-1.5">
                {eatMore.map((f) => <li key={f.id}><Pill tone="good">{f.name}</Pill></li>)}
              </ul>
              {eatLess.length > 0 && (
                <>
                  <h3 className="mb-1.5 mt-3 text-[13px] font-semibold">Batasi</h3>
                  <ul className="flex flex-wrap gap-1.5">
                    {eatLess.map((f) => <li key={f.id}><Pill tone="warn">{f.name} · {f.kcal}</Pill></li>)}
                  </ul>
                </>
              )}
            </div>
            <div>
              <h3 className="mb-1.5 text-[13px] font-semibold">Latihan</h3>
              <ul className="flex flex-col gap-1 text-[13px] text-muted">
                {TRAIN[goal].map((x) => <li key={x} className="flex gap-2"><span className="mt-1.5 size-1 shrink-0 rounded-full bg-accent" />{x}</li>)}
              </ul>
            </div>
          </div>
          <div>
            <h3 className="mb-1.5 text-[13px] font-semibold">Kebiasaan & evaluasi</h3>
            <ul className="flex flex-col gap-1 text-[13px] text-muted">
              {HABITS[goal].map((x) => <li key={x} className="flex gap-2"><span className="mt-1.5 size-1 shrink-0 rounded-full bg-muted" />{x}</li>)}
            </ul>
          </div>
        </div>
      </div>
      <p className="mt-4 text-[11px] text-muted">Estimasi berdasarkan Mifflin-St Jeor dan ±7.700 kkal per kg. Hasil tiap orang berbeda; konsultasikan dengan dokter bila punya kondisi medis, sedang hamil/menyusui, atau di bawah 18 tahun.</p>
    </Card>
  );
}

const ADAPT_TEXT: Record<AdaptStatus, string> = {
  data: "Catat berat minimal 3× dalam 10+ hari, lalu aplikasi membandingkan hasil nyata dengan rencana.",
  ok: "Sesuai rencana. Pertahankan kalori sekarang.",
  slow: "Lebih lambat dari rencana.",
  fast: "Lebih cepat dari rencana.",
  wrong: "Berat bergerak berlawanan arah dengan tujuan.",
};

function AdaptiveBox({ a, goal, applied, waitDays, apply, reset }: { a: ReturnType<typeof adaptive>; goal: Goal; applied: number; waitDays: number; apply: () => void; reset: () => void }) {
  const tone = a.status === "ok" ? "border-good/40 bg-good/10" : a.status === "data" ? "border-line bg-surface-2" : "border-warn/40 bg-warn/10";
  return (
    <div className={`rounded-lg border p-3 text-[13px] ${tone}`}>
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-semibold">Kalori adaptif</span>
        {a.actual !== null && (
          <span className="text-muted">
            nyata <b className="text-fg">{a.actual > 0 ? "+" : ""}{fmt(a.actual, 2)}</b> vs rencana <b className="text-fg">{a.planned > 0 ? "+" : ""}{fmt(a.planned, 2)}</b> kg/mg
          </span>
        )}
      </div>
      <p className="text-muted">
        {ADAPT_TEXT[a.status]}
        {a.adjust !== 0 && <> Saran: <b className="text-fg">{a.adjust > 0 ? "+" : ""}{a.adjust} kkal/hari</b>{goal === "cut" && a.adjust < 0 ? " atau tambah ±2.000 langkah" : ""}.</>}
        {a.status === "data" && <> Sekarang: {a.entries} data.</>}
      </p>
      {(a.adjust !== 0 || applied !== 0) && (
        <div className="mt-2 flex flex-wrap gap-2">
          {a.adjust !== 0 && waitDays > 0 && <span className="self-center text-muted">Koreksi terakhir baru berlaku, evaluasi lagi dalam {waitDays} hari.</span>}
          {a.adjust !== 0 && waitDays === 0 && <button onClick={apply} className="h-9 rounded-lg bg-accent px-3 font-semibold text-white">Terapkan {a.adjust > 0 ? "+" : ""}{a.adjust} kkal</button>}
          {applied !== 0 && <button onClick={reset} className="h-9 rounded-lg border border-line px-3 text-muted hover:text-fg">Hapus koreksi ({applied > 0 ? "+" : ""}{applied})</button>}
        </div>
      )}
    </div>
  );
}
