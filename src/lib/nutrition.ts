"use client";

import { nutritionTarget, weightPlan } from "./calc";
import { FOODS } from "./data";
import { useStore } from "./store";

export const foodById = (id: string) => FOODS.find((f) => f.id === id)!;

type Prefs = { allergies: string[]; dislikes: string[] };

/** Which of the user's allergy / dislike tags a food or recipe hits. */
export function foodFlags(tags: string[] | undefined, p: Prefs) {
  const t = tags ?? [];
  return { allergy: t.filter((x) => p.allergies.includes(x)), dislike: t.filter((x) => p.dislikes.includes(x)) };
}

/** Recommended item, swapped to its substitute when the original is not allowed; null if neither fits. */
export function pickSafe(id: string, sub: string | undefined, p: Prefs) {
  const ok = (x: string) => {
    const f = foodFlags(foodById(x).tags, p);
    return !f.allergy.length && !f.dislike.length;
  };
  if (ok(id)) return id;
  return sub && ok(sub) ? sub : null;
}

export function useNutrition() {
  const { profile, foodLog, waterMl } = useStore();
  const target = nutritionTarget(profile);
  const eaten = foodLog.reduce(
    (a, l) => {
      const f = foodById(l.foodId);
      return f ? { kcal: a.kcal + f.kcal, p: a.p + f.p, c: a.c + f.c, f: a.f + f.f } : a;
    },
    { kcal: 0, p: 0, c: 0, f: 0 },
  );
  const waterTarget = Math.round(weightPlan(profile).waterMl / 100) * 100; // same 35 ml/kg as the weight guide
  return { target, eaten, left: target.kcal - Math.round(eaten.kcal), waterMl, waterTarget };
}
