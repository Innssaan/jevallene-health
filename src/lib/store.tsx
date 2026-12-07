"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Profile } from "./calc";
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
  waterMl: number;
  foodLog: FoodLog[];
  setsDone: Record<string, number>; // exId -> completed sets
  weightLog: { date?: string; ago?: number; kg: number }[]; // date = ISO day for user entries, ago = seed offset
  onboarded: boolean;
  syncQueue: number;
}

const INITIAL: State = {
  profile: { name: "Raka", age: 26, sex: "m", heightCm: 175, weightKg: 72.4, activity: 1.55, goal: "cut", experience: "intermediate", targetKg: 68, ratePct: 0.005, allergies: ["udang"], dislikes: [] },
  settings: { theme: "dark", lang: "id", accent: "#e5142a", gamification: true, offline: true, wifiOnly: false, gpsCloud: true },
  waterMl: 1800,
  foodLog: SEED_LOG,
  setsDone: { bench: 2 },
  weightLog: [
    { ago: 15, kg: 73.5 },
    { ago: 8, kg: 72.9 },
    { ago: 1, kg: 72.4 },
  ],
  onboarded: true,
  syncQueue: 1,
};

const KEY = "jevallene-gym:v1";

interface Toast { id: number; text: string }

interface Ctx extends State {
  hydrated: boolean;
  update: (fn: (s: State) => Partial<State>) => void;
  setSettings: (p: Partial<Settings>) => void;
  addWater: (ml: number) => void;
  logFood: (foodId: string, meal: Meal) => void;
  removeFood: (uid: string) => void;
  t: (k: Key) => string;
  toast: (text: string) => void;
  toasts: Toast[];
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState<State>(INITIAL);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const tid = useRef(0);

  // offline-first: everything lives in localStorage; a sync queue would push to Supabase when online
  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        // nested merge so older saves pick up new profile fields
        // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time hydrate from storage
        setS({ ...INITIAL, ...saved, profile: { ...INITIAL.profile, ...saved.profile } });
      }
    } catch {
      /* corrupt storage: keep defaults */
    }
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

  const value = useMemo<Ctx>(
    () => ({
      ...s,
      hydrated,
      update,
      toasts,
      toast,
      setSettings: (p) => setS((prev) => ({ ...prev, settings: { ...prev.settings, ...p } })),
      addWater: (ml) => update((p) => ({ waterMl: Math.max(0, p.waterMl + ml) })),
      logFood: (foodId, meal) =>
        update((p) => ({
          foodLog: [...p.foodLog, { uid: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, foodId, meal, time: new Date().toTimeString().slice(0, 5) }],
        })),
      removeFood: (uid) => update((p) => ({ foodLog: p.foodLog.filter((x) => x.uid !== uid) })),
      t: (k) => translate(s.settings.lang, k),
    }),
    [s, hydrated, update, toasts, toast],
  );

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside StoreProvider");
  return c;
}
