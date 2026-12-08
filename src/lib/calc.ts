export type Sex = "m" | "f";
export type Goal = "cut" | "maintain" | "bulk";

export interface Profile {
  name: string;
  age: number;
  sex: Sex;
  heightCm: number;
  weightKg: number;
  activity: number; // TDEE multiplier
  goal: Goal;
  experience: "beginner" | "intermediate" | "advanced";
  targetKg: number; // goal weight the plan works toward
  ratePct: number; // weekly change as a fraction of body weight, e.g. 0.005 = 0.5%/week
  allergies: string[]; // food tags that are never allowed
  dislikes: string[]; // food tags hidden from suggestions (e.g. "sayur")
  kcalAdjust?: number; // correction accepted from the adaptive check (real weight trend vs plan)
  kcalAdjustAt?: string; // ISO day it was last applied; the trend needs ~2 weeks to reflect it
}

export const bmi = (p: Profile) => p.weightKg / (p.heightCm / 100) ** 2;

// Mifflin-St Jeor
export const bmr = (p: Profile) =>
  10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === "m" ? 5 : -161);

export const tdee = (p: Profile) => bmr(p) * p.activity;

const KCAL_PER_KG = 7700; // energy in ~1 kg of body-weight change (mostly fat)

/** BMI 18.5–24.9 band for this height, in kg. */
export function healthyRange(p: Pick<Profile, "heightCm">) {
  const h2 = (p.heightCm / 100) ** 2;
  return { min: Math.round(18.5 * h2 * 10) / 10, max: Math.round(24.9 * h2 * 10) / 10 };
}

/** Planned weekly change in kg: negative when cutting. */
export const weeklyChangeKg = (p: Profile) =>
  p.goal === "maintain" ? 0 : (p.goal === "cut" ? -1 : 1) * p.weightKg * p.ratePct;

/** Lowest daily intake we will ever suggest. */
export const kcalFloor = (p: Profile) => Math.max(Math.round(bmr(p)), p.sex === "m" ? 1500 : 1200);

export function nutritionTarget(p: Profile) {
  // daily energy gap from the weekly rate; surplus capped because extra beyond ~500 kcal is mostly fat
  const raw = (weeklyChangeKg(p) * KCAL_PER_KG) / 7;
  const delta = Math.max(-1000, Math.min(500, raw));
  // never recommend below BMR / sex minimum — no extreme diets
  const kcal = Math.max(Math.round((tdee(p) + delta + (p.kcalAdjust ?? 0)) / 50) * 50, kcalFloor(p));
  // with obesity, base protein/fat on the top of the healthy range instead of total weight
  const ref = bmi(p) >= 30 ? healthyRange(p).max : p.weightKg;
  const protein = Math.round(ref * (p.goal === "cut" ? 2.2 : 1.8));
  const fat = Math.round(ref * (p.goal === "cut" ? 0.8 : 1));
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, fat, carbs, delta: kcal - Math.round(tdee(p)) };
}

export const RATE_OPTIONS = {
  cut: [
    { pct: 0.005, label: "Santai", note: "paling mudah dijalani, otot paling aman" },
    { pct: 0.0075, label: "Ideal", note: "seimbang antara hasil dan rasa lapar" },
    { pct: 0.01, label: "Agresif", note: "maksimal 1%/minggu, rawan lapar & otot turun" },
  ],
  bulk: [
    { pct: 0.0025, label: "Lean bulk", note: "lemak bertambah paling sedikit" },
    { pct: 0.005, label: "Standar", note: "cocok untuk pemula yang otot cepat tumbuh" },
  ],
} as const;

export type Advice = { tone: "warn" | "info"; text: string };

/** Goal-weight plan: what to aim for, how fast, how long, and what to watch out for. */
export function weightPlan(p: Profile) {
  const range = healthyRange(p);
  const b = bmi(p);
  const diff = Math.round((p.targetKg - p.weightKg) * 10) / 10;
  const weekly = weeklyChangeKg(p);
  const weeks = weekly === 0 || Math.sign(weekly) !== Math.sign(diff) ? null : Math.ceil(Math.abs(diff / weekly));
  const t = nutritionTarget(p);
  const tips: Advice[] = [];

  // suggested goal: back inside the healthy band, in a first realistic step
  let suggested = p.weightKg;
  if (b >= 25) suggested = Math.max(range.max - 1, Math.round(p.weightKg * 0.9 * 10) / 10); // first milestone: −10%
  else if (b < 18.5) suggested = Math.round((range.min + 1.5) * 10) / 10;

  if (p.age < 18) tips.push({ tone: "warn", text: "Usia di bawah 18 tahun: fokus pola makan sehat dan aktivitas, konsultasikan target berat dengan dokter atau ahli gizi." });
  if (b < 18.5 && p.goal === "cut") tips.push({ tone: "warn", text: "BMI kamu sudah di bawah normal. Menurunkan berat tidak disarankan; pertimbangkan target naik atau tetap." });
  if (p.targetKg < range.min) tips.push({ tone: "warn", text: `Target di bawah rentang sehat (BMI 18,5 = ${fmt(range.min, 1)} kg). Pilih target yang lebih tinggi.` });
  if (p.goal === "bulk" && p.targetKg > range.max + 5) tips.push({ tone: "info", text: "Target di atas BMI 25. Tidak masalah bila kenaikannya otot, pantau lingkar pinggang agar lemak tidak berlebih." });
  if (p.goal !== "maintain" && Math.sign(diff) !== (p.goal === "cut" ? -1 : 1) && diff !== 0) tips.push({ tone: "warn", text: "Target berat berlawanan arah dengan tujuan yang dipilih." });
  if (t.kcal === kcalFloor(p) && p.goal === "cut") tips.push({ tone: "info", text: "Kalori sudah di batas bawah aman. Penurunan dipercepat lewat aktivitas (langkah, kardio), bukan makan lebih sedikit." });
  if (b >= 30) tips.push({ tone: "info", text: "Turun 5–10% berat badan saja sudah memperbaiki gula darah, tekanan darah, dan kolesterol secara nyata." });

  return { range, bmi: b, diff, weekly, weeks, suggested, target: t, tips, fiber: Math.round((t.kcal / 1000) * 14), waterMl: Math.round((p.weightKg * 35) / 100) * 100 };
}

export function bmiLabel(v: number, lang: "id" | "en") {
  const id = ["Kurang", "Normal", "Berlebih", "Obesitas"];
  const en = ["Underweight", "Normal", "Overweight", "Obese"];
  const i = v < 18.5 ? 0 : v < 25 ? 1 : v < 30 ? 2 : 3;
  return (lang === "id" ? id : en)[i];
}

export const fmt = (n: number, d = 0) =>
  n.toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });

export const pace = (secPerKm: number) => {
  if (!isFinite(secPerKm) || secPerKm <= 0) return "–:––";
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
};

export const clock = (sec: number) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
};

// haversine distance in km
export function distKm(a: [number, number], b: [number, number]) {
  const R = 6371;
  const toR = (x: number) => (x * Math.PI) / 180;
  const dLat = toR(b[0] - a[0]);
  const dLon = toR(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a[0])) * Math.cos(toR(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/** Estimated one-rep max (Epley). Reliable for roughly 1–10 reps. */
export const epley = (kg: number, reps: number) => (reps === 1 ? kg : kg * (1 + reps / 30));

/** Plates per side for a target barbell weight, greedy over standard plates. */
export function platesPerSide(total: number, bar = 20, plates = [25, 20, 15, 10, 5, 2.5, 1.25]) {
  let side = (total - bar) / 2;
  const out: number[] = [];
  if (side < 0) return { plates: out, rest: side * 2 };
  for (const p of plates) while (side >= p - 1e-9) { out.push(p); side -= p; }
  return { plates: out, rest: Math.round(side * 2 * 100) / 100 };
}

/** Switch goal and pick a target/rate that points the same way (suggested target if it fits, else ±3 kg). */
export function withGoal(p: Profile, g: Goal): Pick<Profile, "goal" | "targetKg" | "ratePct" | "kcalAdjust"> {
  if (g === "maintain") return { goal: g, targetKg: p.weightKg, ratePct: 0, kcalAdjust: 0 };
  const dir = g === "cut" ? -1 : 1;
  const s = weightPlan({ ...p, goal: g }).suggested;
  const kg = Math.sign(s - p.weightKg) === dir && Math.abs(s - p.weightKg) >= 1 ? s : p.weightKg + 3 * dir;
  return { goal: g, targetKg: Math.round(kg * 2) / 2, ratePct: g === "cut" ? 0.005 : 0.0025, kcalAdjust: 0 };
}

export type TargetPreset = { id: string; label: string; sub: string; kg: number };

/** Ready-made targets for a goal, only those that point the right way, stay healthy and are at least 1 kg away. */
export function targetPresets(p: Pick<Profile, "heightCm" | "weightKg">, goal: Goal): TargetPreset[] {
  if (goal === "maintain") return [];
  const h2 = (p.heightCm / 100) ** 2;
  const r = healthyRange(p);
  const half = (kg: number) => Math.round(kg * 2) / 2;
  const dir = goal === "cut" ? -1 : 1;
  const all: TargetPreset[] =
    goal === "cut"
      ? [
          { id: "ideal", label: "Ideal", sub: "BMI 22, tengah rentang sehat", kg: half(22 * h2) },
          { id: "sehat", label: "Masuk sehat", sub: "batas atas BMI normal", kg: Math.floor(24.9 * h2 * 2) / 2 },
          { id: "p5", label: "Turun 5%", sub: "langkah awal yang ringan", kg: half(p.weightKg * 0.95) },
          { id: "p10", label: "Turun 10%", sub: "target 3–6 bulan", kg: half(p.weightKg * 0.9) },
        ]
      : [
          { id: "ideal", label: "Ideal", sub: "BMI 22, tengah rentang sehat", kg: half(22 * h2) },
          { id: "sehat", label: "Masuk sehat", sub: "batas bawah BMI normal", kg: Math.ceil(18.5 * h2 * 2) / 2 },
          { id: "k3", label: "+3 kg", sub: "otot bertahap, 3–6 bulan", kg: half(p.weightKg + 3) },
          { id: "k5", label: "+5 kg", sub: "massa otot, 6–12 bulan", kg: half(p.weightKg + 5) },
        ];
  const out: TargetPreset[] = [];
  for (const t of all) {
    const ok = (t.kg - p.weightKg) * dir >= 1 && t.kg >= r.min - 0.01;
    if (ok && !out.some((o) => Math.abs(o.kg - t.kg) < 1)) out.push(t);
  }
  return out;
}
