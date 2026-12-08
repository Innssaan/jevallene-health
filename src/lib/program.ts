import { epley, type Profile } from "./calc";
import { EXERCISES } from "./data";

export type DayType = "upper" | "lower" | "full" | "run" | "rest";
export type Place = "gym" | "home";

export const DAY_LABEL: Record<DayType, string> = { upper: "Upper body", lower: "Lower body", full: "Full body", run: "Lari", rest: "Istirahat" };
export const DAY_SHORT: Record<DayType, string> = { upper: "Upper", lower: "Lower", full: "Full", run: "Lari", rest: "–" };

export type SetLog = { kg: number; reps: number };
export type ExLog = { exId: string; sets: SetLog[] };
export type WorkoutLog = { id: string; date: string; type: DayType; min: number; ex: ExLog[]; avgHr?: number; maxHr?: number };
/** in-progress session, kept in state so a reload mid-workout loses nothing */
export type ActiveWorkout = { startedAt: number; type: DayType; ex: { exId: string; target: number; sets: (SetLog & { done: boolean })[] }[] };

const TEMPLATES: Record<Place, Partial<Record<DayType, string[]>>> = {
  gym: {
    upper: ["bench", "row", "ohp", "pulldown", "lateral", "curl", "pushdown"],
    lower: ["squat", "rdl", "leg-press", "leg-curl", "calf", "plank"],
    full: ["squat", "bench", "row", "ohp", "rdl", "plank"],
  },
  home: {
    upper: ["pushup", "db-row", "db-shoulder", "lateral", "curl", "hammer"],
    lower: ["goblet", "lunge", "bulgarian", "dead-bug", "plank"],
    full: ["goblet", "pushup", "db-row", "thruster", "mountain", "plank"],
  },
};

const COMPOUND = new Set(["bench", "row", "ohp", "squat", "rdl", "deadlift", "leg-press", "pullup", "db-press", "goblet", "bulgarian", "thruster", "db-row", "db-shoulder", "pushup", "lunge"]);
/** holds are logged in seconds instead of reps */
export const TIMED = new Set(["plank"]);

/** Weekly plan (Mon..Sun) from training days; cardio is added on spare days when the goal is fat loss. */
export function defaultPlan(days: number, goal: Profile["goal"]): DayType[] {
  const plans: Record<number, DayType[]> = {
    2: ["full", "rest", "rest", "full", "rest", "rest", "rest"],
    3: ["full", "rest", "full", "rest", "full", "rest", "rest"],
    4: ["upper", "lower", "rest", "upper", "lower", "rest", "rest"],
    5: ["upper", "lower", "rest", "upper", "lower", "full", "rest"],
    6: ["upper", "lower", "full", "upper", "lower", "full", "rest"],
  };
  const p = [...(plans[Math.min(6, Math.max(2, days))] ?? plans[3])];
  if (goal === "cut") {
    const free = p.flatMap((d, i) => (d === "rest" && i < 6 ? [i] : []));
    free.slice(0, 2).forEach((i) => (p[i] = "run"));
  }
  return p;
}

/** Exercises with sets/reps for a session type; volume grows with experience. */
export function sessionFor(type: DayType, place: Place, exp: Profile["experience"]) {
  const ids = TEMPLATES[place][type] ?? [];
  const sets = exp === "beginner" ? 3 : exp === "intermediate" ? 3 : 4;
  return ids
    .filter((id) => EXERCISES.some((e) => e.id === id))
    .slice(0, exp === "beginner" ? 5 : undefined)
    .map((exId) => ({ exId, sets: COMPOUND.has(exId) && exp === "advanced" ? 4 : sets, reps: TIMED.has(exId) ? 40 : COMPOUND.has(exId) ? (exp === "beginner" ? 10 : 8) : 12 }));
}

const STEP: Record<string, number> = { Barbell: 2.5, Mesin: 5, Kabel: 2.5, Dumbbell: 1, Kettlebell: 2 };

/** Last logged sets of an exercise, newest first. */
export function lastSets(history: WorkoutLog[], exId: string): SetLog[] | null {
  for (let i = history.length - 1; i >= 0; i--) {
    const e = history[i].ex.find((x) => x.exId === exId && x.sets.length);
    if (e) return e.sets;
  }
  return null;
}

/** Double progression: every set hit the target reps last time → add the smallest jump for that equipment. */
export function suggestKg(history: WorkoutLog[], exId: string, targetReps: number): { kg: number; up: boolean } | null {
  const last = lastSets(history, exId);
  if (!last) return null;
  const top = Math.max(...last.map((s) => s.kg));
  if (top <= 0) return { kg: 0, up: false };
  const hit = last.every((s) => s.reps >= targetReps);
  const equip = EXERCISES.find((e) => e.id === exId)?.equip ?? "";
  return { kg: hit ? top + (STEP[equip] ?? 0) : top, up: hit && (STEP[equip] ?? 0) > 0 };
}

export const e1rm = (s: SetLog) => (s.reps >= 1 && s.reps <= 15 && s.kg > 0 ? epley(s.kg, s.reps) : 0);
export const volume = (w: Pick<WorkoutLog, "ex">) => w.ex.reduce((a, e) => a + e.sets.reduce((b, s) => b + s.kg * s.reps, 0), 0);

/** Best estimated 1RM per exercise across a history. */
export function bests(history: WorkoutLog[]): Record<string, { e1rm: number; set: SetLog; date: string }> {
  const out: Record<string, { e1rm: number; set: SetLog; date: string }> = {};
  for (const w of history)
    for (const e of w.ex)
      for (const s of e.sets) {
        const v = e1rm(s);
        if (v > (out[e.exId]?.e1rm ?? 0)) out[e.exId] = { e1rm: v, set: s, date: w.date };
      }
  return out;
}

/** Exercises where this session beat every earlier session. */
export function newPRs(history: WorkoutLog[], w: WorkoutLog): string[] {
  const before = bests(history);
  const now = bests([w]);
  return Object.keys(now).filter((id) => now[id].e1rm > (before[id]?.e1rm ?? 0) + 0.01 && before[id] !== undefined);
}
