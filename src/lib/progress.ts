import { weeklyChangeKg, type Profile } from "./calc";
import { addDays, isoDay, parseDay } from "./dates";

export type WeightEntry = { date?: string; ago?: number; kg: number };
export type Point = { day: Date; kg: number };

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 864e5;
const KCAL_PER_KG_WEEK = 1100; // 7700 kcal/kg ÷ 7 days

/** Dated, sorted weight points; one per day (last entry of the day wins). */
export function weightSeries(log: WeightEntry[], now: Date): Point[] {
  const byDay = new Map<string, number>();
  for (const w of log) {
    const day = w.date && ISO.test(w.date) ? w.date : w.ago !== undefined ? isoDay(addDays(now, -w.ago)) : null;
    if (day) byDay.set(day, w.kg);
  }
  return [...byDay].sort(([a], [b]) => a.localeCompare(b)).map(([d, kg]) => ({ day: parseDay(d), kg }));
}

/** Mean of the weigh-ins in the 7 days ending `at` (daily weight swings ±1 kg from water). */
export function avg7(s: Point[], at: Date): number | null {
  const w = s.filter((p) => p.day <= at && at.getTime() - p.day.getTime() < 7 * DAY);
  return w.length ? Math.round((w.reduce((a, p) => a + p.kg, 0) / w.length) * 10) / 10 : null;
}

/** Least-squares slope in kg/week over the last `days`; null until there is enough data to mean something. */
export function trendPerWeek(s: Point[], now: Date, days = 28): number | null {
  const w = s.filter((p) => now.getTime() - p.day.getTime() <= days * DAY);
  if (w.length < 3) return null;
  const xs = w.map((p) => p.day.getTime() / DAY);
  if (xs[xs.length - 1] - xs[0] < 10) return null;
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = w.reduce((a, p) => a + p.kg, 0) / w.length;
  const num = xs.reduce((a, x, i) => a + (x - mx) * (w[i].kg - my), 0);
  const den = xs.reduce((a, x) => a + (x - mx) ** 2, 0);
  return Math.round((num / den) * 7 * 100) / 100;
}

export type AdaptStatus = "data" | "ok" | "slow" | "fast" | "wrong";

/** Compare the real trend with the plan and suggest a calorie correction (±300 max, steps of 50). */
export function adaptive(p: Profile, s: Point[], now: Date) {
  const planned = Math.round(weeklyChangeKg(p) * 100) / 100;
  const actual = trendPerWeek(s, now);
  if (actual === null) return { status: "data" as AdaptStatus, planned, actual, adjust: 0, entries: s.length };
  const diff = actual - planned;
  const adjust = Math.max(-300, Math.min(300, Math.round((-diff * KCAL_PER_KG_WEEK) / 50) * 50));
  const tol = p.goal === "maintain" ? 0.2 : 0.15;
  let status: AdaptStatus = "ok";
  if (Math.abs(diff) > tol) {
    const dir = Math.sign(planned);
    if (dir !== 0 && Math.sign(actual) === -dir && Math.abs(actual) > 0.1) status = "wrong";
    else status = Math.abs(actual) < Math.abs(planned) ? "slow" : "fast";
  }
  return { status, planned, actual, adjust: status === "ok" ? 0 : adjust, entries: s.length };
}

/** Consecutive days with activity, ending today (or yesterday, so the streak survives until you log today). */
export function streak(days: Set<string>, now: Date): number {
  let d = days.has(isoDay(now)) ? now : addDays(now, -1);
  let n = 0;
  while (days.has(isoDay(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export type Badge = { id: string; badge: string; label: string; on: boolean; progress: number };

export function achievements(x: { streak: number; weighIns: number; changeKg: number; goal: Profile["goal"]; waterDays: number; photos: number; workouts: number; reachedTarget: boolean }): Badge[] {
  const toward = x.goal === "bulk" ? x.changeKg : -x.changeKg;
  const b = (id: string, badge: string, label: string, value: number, need: number): Badge => ({ id, badge, label, on: value >= need, progress: Math.min(1, Math.max(0, value / need)) });
  return [
    b("s7", "7", "Streak 7 hari", x.streak, 7),
    b("s30", "30", "Streak 30 hari", x.streak, 30),
    b("w10", "10×", "10× timbang", x.weighIns, 10),
    b("kg2", x.goal === "bulk" ? "+2" : "−2", x.goal === "bulk" ? "Naik 2 kg" : "Turun 2 kg", x.goal === "maintain" ? 0 : toward, 2),
    b("h2o", "H₂O", "5 hari air cukup", x.waterDays, 5),
    b("ses", "20", "20 sesi latihan", x.workouts, 20),
    b("pic", "1st", "Foto progres pertama", x.photos, 1),
    b("goal", "✓", "Target tercapai", x.reachedTarget ? 1 : 0, 1),
  ];
}
