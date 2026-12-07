"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Profile } from "./calc";
import { addDays, isoDay, useToday } from "./dates";
import { SEED_LOG, type FoodLog, type Meal } from "./data";
import { translate, type Key, type Lang } from "./i18n";

interface Settings {
  theme: "dark" | "light";
  lang: Lang;
  accent: string;
  gamification: boolean;
  offline: boolean;
  wifiOnly: boolean;
  gpsCloud: boolean;
}

interface State {
  profile: Profile;
  settings: Settings;
  water: Record<string, number>; // ISO day -> ml
  foodLog: FoodLog[];
  setsDone: Record<string, number>; // exId -> completed sets
  weightLog: { date?: string; ago?: number; kg: number }[]; // date = ISO day for user entries, ago = seed offset
  onboarded: boolean;
  syncQueue: number;
}

const INITIAL: State = {
  profile: { name: "Raka", age: 26, sex: "m", heightCm: 175, weightKg: 72.4, activity: 1.55, goal: "cut", experience: "intermediate", targetKg: 68, ratePct: 0.005, allergies: ["udang"], dislikes: [] },
  settings: { theme: "dark", lang: "id", accent: "#e5142a", gamification: true, offline: true, wifiOnly: false, gpsCloud: true },
  water: {},
  foodLog: SEED_LOG,
  setsDone: { bench: 2 },
  // demo: ~2 weigh-ins a week over 90 days, trending down ~0.3 kg/week with daily water noise
  weightLog: Array.from({ length: 26 }, (_, i) => ({ ago: 1 + (25 - i) * 3.5, kg: Math.round((72.4 + (25 - i) * 0.15 + [0.3, -0.2, 0.1, -0.3, 0.2][i % 5] * (i < 25 ? 1 : 0)) * 10) / 10 })).map((w) => ({ ...w, ago: Math.round(w.ago) })),
  onboarded: true,
  syncQueue: 1,
};

export const KEY = "jevallene-gym:v1";
export const PHOTO_KEY = "jevallene-gym:photos"; // kept apart: images are large and rarely change
export type { State };

const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Merge a saved (possibly older-format) state into the current shape and pin relative seed dates to real days. */
export function migrate(saved: Partial<State> & { waterMl?: number }, now: Date): State {
  const today = isoDay(now);
  const fresh = !saved.profile;
  const weightLog = (saved.weightLog ?? INITIAL.weightLog)
    .map((w) => (w.date && ISO.test(w.date) ? w : w.ago !== undefined ? { kg: w.kg, date: isoDay(addDays(now, -w.ago)) } : null))
    .filter((w): w is { date: string; kg: number } => !!w);
  return {
    ...INITIAL,
    ...saved,
    profile: { ...INITIAL.profile, ...saved.profile },
    settings: { ...INITIAL.settings, ...saved.settings },
    // old saves stored text dates ("7 Des") that can't be placed on a timeline; fall back to the seed
    weightLog: weightLog.length ? weightLog : INITIAL.weightLog.map((w) => ({ kg: w.kg, date: isoDay(addDays(now, -(w.ago ?? 0))) })),
    foodLog: (saved.foodLog ?? INITIAL.foodLog).map((f) => (f.date ? f : { ...f, date: today })),
    water: saved.water ?? { [today]: saved.waterMl ?? (fresh ? 1800 : 0) },
  };
}

interface Toast { id: number; text: string }

interface Ctx extends State {
  /** today's view of foodLog; foodHistory has every day */
  foodHistory: FoodLog[];
  waterMl: number;
  hydrated: boolean;
  update: (fn: (s: State) => Partial<State>) => void;
  setSettings: (p: Partial<Settings>) => void;
  addWater: (ml: number) => void;
  logFood: (foodId: string, meal: Meal) => void;
  removeFood: (uid: string) => void;
  t: (k: Key) => string;
  toast: (text: string) => void;
  toasts: Toast[];
  /** Replace everything with an exported backup; returns an error message or null. */
  importBackup: (raw: unknown) => string | null;
}

/** Trust boundary: a backup file can contain anything, so check the shape before it replaces the user's data. */
export function checkBackup(raw: unknown): { state: Partial<State>; photos: unknown[] } | string {
  if (!raw || typeof raw !== "object") return "File bukan JSON objek";
  const r = raw as { app?: string; state?: unknown; photos?: unknown };
  const state = (r.app === "jevallene-gym" ? r.state : raw) as Partial<State> | undefined;
  const p = state?.profile as Partial<Profile> | undefined;
  if (!state || !p || typeof p.weightKg !== "number" || typeof p.heightCm !== "number" || p.weightKg < 30 || p.weightKg > 300) return "Profil tidak ditemukan atau tidak valid";
  if (state.weightLog && (!Array.isArray(state.weightLog) || state.weightLog.some((w) => typeof w?.kg !== "number"))) return "Riwayat berat rusak";
  if (state.foodLog && !Array.isArray(state.foodLog)) return "Log makanan rusak";
  const photos = Array.isArray(r.photos) ? r.photos.filter((x) => typeof x?.src === "string" && x.src.startsWith("data:image/") && typeof x?.date === "string") : [];
  return { state, photos };
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(INITIAL);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const tid = useRef(0);

  // offline-first: everything lives in localStorage; a sync queue would push to Supabase when online
  useEffect(() => {
    let saved: Partial<State> & { waterMl?: number } = {};
    try {
      saved = JSON.parse(localStorage.getItem(KEY) ?? "{}");
    } catch {
      /* corrupt storage: keep defaults */
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydrate from storage
    setS(migrate(saved, new Date()));
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (hydrated) localStorage.setItem(KEY, JSON.stringify(s));
  }, [s, hydrated]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", s.settings.theme === "dark");
    root.style.setProperty("--accent", s.settings.accent);
    root.lang = s.settings.lang;
  }, [s.settings.theme, s.settings.accent, s.settings.lang]);

  const update = useCallback((fn: (s: State) => Partial<State>) => setS((p) => ({ ...p, ...fn(p), syncQueue: p.syncQueue + 1 })), []);

  const toast = useCallback((text: string) => {
    const id = ++tid.current;
    setToasts((t) => [...t, { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const now = useToday();
  const day = now ? isoDay(now) : "";
  const value = useMemo<Ctx>(
    () => ({
      ...s,
      foodLog: s.foodLog.filter((x) => x.date === day),
      foodHistory: s.foodLog,
      waterMl: s.water[day] ?? 0,
      hydrated,
      update,
      toasts,
      toast,
      setSettings: (p) => setS((prev) => ({ ...prev, settings: { ...prev.settings, ...p } })),
      addWater: (ml) => update((p) => { const d = isoDay(new Date()); return { water: { ...p.water, [d]: Math.max(0, (p.water[d] ?? 0) + ml) } }; }),
      logFood: (foodId, meal) =>
        update((p) => ({
          foodLog: [...p.foodLog, { uid: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, foodId, meal, date: isoDay(new Date()), time: new Date().toTimeString().slice(0, 5) }],
        })),
      removeFood: (uid) => update((p) => ({ foodLog: p.foodLog.filter((x) => x.uid !== uid) })),
      t: (k) => translate(s.settings.lang, k),
      importBackup: (raw) => {
        const r = checkBackup(raw);
        if (typeof r === "string") return r;
        setS(migrate(r.state, new Date()));
        if (r.photos.length) localStorage.setItem(PHOTO_KEY, JSON.stringify(r.photos));
        return null;
      },
    }),
    [s, day, hydrated, update, toasts, toast],
  );

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside StoreProvider");
  return c;
}
