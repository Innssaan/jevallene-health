"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useAuth } from "./auth";
import type { Profile } from "./calc";
import type { FoodLog, Meal } from "./data";
import { GLOW0, type CareItem, type Glow, type Item, type Perfume, type Product } from "./glow";
import { isoDay, useToday } from "./dates";
import type { ActiveWorkout, DayType, Place, WorkoutLog } from "./program";
import { TABLE, supabase } from "./supabase";

export type RunLog = { id: string; date: string; km: number; sec: number; src: "gps" | "manual"; route?: [number, number][]; avgHr?: number; maxHr?: number };
export type BodyLog = { date: string; waist?: number; chest?: number; arm?: number; thigh?: number; fat?: number };
export type WeightEntry = { date: string; kg: number };

export interface Settings {
  theme: "dark" | "light";
  offline: boolean;
  place: Place;
  days: number; // training days per week
}

export interface State {
  v: 2;
  profile: Profile;
  settings: Settings;
  weightLog: WeightEntry[];
  foodLog: FoodLog[];
  water: Record<string, number>; // ISO day -> ml
  workouts: WorkoutLog[];
  runs: RunLog[];
  body: BodyLog[];
  plan: DayType[]; // Mon..Sun
  active: ActiveWorkout | null;
  glow: Glow;
  glowLog: Record<string, string[]>; // ISO day -> checked keys: "am" | "pm" | "ootd" | "parfum"
  products: Product[];
  perfumes: Perfume[];
  wardrobe: Item[]; // photos live under wardrobeKey, by item id
  ootd: Record<string, string[]>; // weekday "0".."6" (Mon..Sun) -> item ids
  care: CareItem[]; // recurring: replace toothbrush, haircut, face mask…
  onboarded: boolean;
  updatedAt: number;
}

/** A brand-new account: no sample data anywhere; onboarding fills the profile. */
export const EMPTY: State = {
  v: 2,
  profile: { name: "", age: 25, sex: "m", heightCm: 170, weightKg: 65, activity: 1.375, goal: "maintain", experience: "beginner", targetKg: 65, ratePct: 0, allergies: [], dislikes: [] },
  settings: { theme: "dark", offline: true, place: "gym", days: 3 },
  weightLog: [],
  foodLog: [],
  water: {},
  workouts: [],
  runs: [],
  body: [],
  plan: ["rest", "rest", "rest", "rest", "rest", "rest", "rest"],
  active: null,
  glow: GLOW0,
  glowLog: {},
  products: [],
  perfumes: [],
  wardrobe: [],
  ootd: {},
  care: [],
  onboarded: false,
  updatedAt: 0,
};

const cacheKey = (uid: string) => `jevallene-gym:u:${uid}`;
export const photoKey = (uid: string) => `jevallene-gym:photos:${uid}`;
export const wardrobeKey = (uid: string) => `jevallene-gym:wardrobe:${uid}`;
const ISO = /^\d{4}-\d{2}-\d{2}$/;

/** Fill a saved (possibly partial or older) state into the current shape. */
export function migrate(saved: Partial<State>): State {
  return {
    ...EMPTY,
    ...saved,
    v: 2,
    profile: { ...EMPTY.profile, ...saved.profile },
    settings: { ...EMPTY.settings, ...saved.settings },
    glow: { ...GLOW0, ...saved.glow },
    glowLog: saved.glowLog && typeof saved.glowLog === "object" ? saved.glowLog : {},
    ootd: saved.ootd && typeof saved.ootd === "object" ? saved.ootd : {},
    products: Array.isArray(saved.products) ? saved.products : [],
    perfumes: Array.isArray(saved.perfumes) ? saved.perfumes : [],
    wardrobe: Array.isArray(saved.wardrobe) ? saved.wardrobe : [],
    care: Array.isArray(saved.care) ? saved.care : [],
    weightLog: (saved.weightLog ?? []).filter((w) => w && typeof w.kg === "number" && ISO.test(w.date ?? "")),
    foodLog: (saved.foodLog ?? []).filter((f) => f && ISO.test(f.date ?? "")),
    plan: Array.isArray(saved.plan) && saved.plan.length === 7 ? saved.plan : EMPTY.plan,
  };
}

/** Trust boundary: a backup file can contain anything, so check the shape before it replaces the user's data. */
export function checkBackup(raw: unknown): { state: Partial<State>; photos: unknown[] } | string {
  if (!raw || typeof raw !== "object") return "File bukan JSON objek";
  const r = raw as { app?: string; state?: unknown; photos?: unknown };
  const state = (r.app === "jevallene-gym" ? r.state : raw) as Partial<State> | undefined;
  const p = state?.profile as Partial<Profile> | undefined;
  if (!state || !p || typeof p.weightKg !== "number" || typeof p.heightCm !== "number" || p.weightKg < 30 || p.weightKg > 300) return "Profil tidak ditemukan atau tidak valid";
  for (const k of ["weightLog", "foodLog", "workouts", "runs", "body", "products", "perfumes", "wardrobe", "care"] as const)
    if (state[k] !== undefined && !Array.isArray(state[k])) return `Bagian "${k}" rusak`;
  if (state.weightLog?.some((w) => typeof w?.kg !== "number")) return "Riwayat berat rusak";
  const photos = Array.isArray(r.photos) ? r.photos.filter((x) => typeof x?.src === "string" && x.src.startsWith("data:image/") && typeof x?.date === "string") : [];
  return { state, photos };
}

export type Sync = "local" | "saving" | "saved" | "offline" | "error";
interface Toast { id: number; text: string; tone?: "good" | "warn" }

interface Ctx extends State {
  ready: boolean; // state for the signed-in user is loaded
  sync: Sync;
  /** today's slices; foodHistory has every day */
  foodHistory: FoodLog[];
  waterMl: number;
  update: (fn: (s: State) => Partial<State>) => void;
  setSettings: (p: Partial<Settings>) => void;
  addWater: (ml: number) => void;
  logFood: (foodId: string, meal: Meal) => void;
  removeFood: (uid: string) => void;
  logWeight: (kg: number) => void;
  /** today's glow-up checks */
  glowToday: string[];
  toggleGlow: (key: string) => void;
  toast: (text: string, tone?: Toast["tone"]) => void;
  toasts: Toast[];
  importBackup: (raw: unknown) => string | null;
  resetData: () => void;
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [s, setS] = useState<State>(EMPTY);
  // which account `s` belongs to; state (not a ref) so a save never pairs one render's data with another account
  const [owner, setOwner] = useState<string | null>(null);
  const ready = !!user && owner === user.id;
  const [sync, setSync] = useState<Sync>(supabase ? "saved" : "local");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const tid = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // load: device cache first (instant, works offline), then the cloud copy if it is newer
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reset while the next account loads
    setOwner(null);
    if (!user) return;
    let cancelled = false;
    let local: Partial<State> = {};
    try {
      local = JSON.parse(localStorage.getItem(cacheKey(user.id)) ?? "{}");
    } catch {
      /* corrupt cache: start empty */
    }
    const finish = (st: Partial<State>) => {
      if (cancelled) return;
      const m = migrate(st);
      if (!m.profile.name && user.name) m.profile.name = user.name;
      setS(m);
      setOwner(user.id);
    };
    if (!supabase) {
      finish(local);
      return;
    }
    supabase
      .from(TABLE)
      .select("state")
      .eq("user_id", user.id)
      .maybeSingle()
      .then(({ data, error }) => {
        if (error) setSync(navigator.onLine ? "error" : "offline");
        const remote = (data?.state ?? null) as Partial<State> | null;
        finish(remote && (remote.updatedAt ?? 0) >= (local.updatedAt ?? 0) ? remote : local);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  // save: cache on every change, push to the cloud after a short pause in edits
  const push = useCallback(async (uid: string, st: State) => {
    if (!supabase) return;
    if (!navigator.onLine) return setSync("offline");
    setSync("saving");
    const { error } = await supabase.from(TABLE).upsert({ user_id: uid, state: st, updated_at: new Date(st.updatedAt).toISOString() });
    setSync(error ? (navigator.onLine ? "error" : "offline") : "saved");
  }, []);

  useEffect(() => {
    if (!user || owner !== user.id) return;
    localStorage.setItem(cacheKey(user.id), JSON.stringify(s));
    if (!supabase || !s.updatedAt) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => push(user.id, s), 1200);
  }, [s, user, owner, push]);

  useEffect(() => {
    const on = () => {
      if (user && owner === user.id) push(user.id, s);
    };
    window.addEventListener("online", on);
    return () => window.removeEventListener("online", on);
  }, [s, user, owner, push]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", s.settings.theme === "dark");
    root.style.colorScheme = s.settings.theme;
  }, [s.settings.theme]);

  const update = useCallback((fn: (s: State) => Partial<State>) => setS((p) => ({ ...p, ...fn(p), updatedAt: Date.now() })), []);

  const toast = useCallback((text: string, tone?: Toast["tone"]) => {
    const id = ++tid.current;
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const now = useToday();
  const day = now ? isoDay(now) : "";
  const value = useMemo<Ctx>(
    () => ({
      ...s,
      ready,
      sync,
      foodLog: s.foodLog.filter((x) => x.date === day),
      foodHistory: s.foodLog,
      waterMl: s.water[day] ?? 0,
      glowToday: s.glowLog[day] ?? [],
      toggleGlow: (key) =>
        update((p) => {
          const d = isoDay(new Date());
          const cur = p.glowLog[d] ?? [];
          return { glowLog: { ...p.glowLog, [d]: cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key] } };
        }),
      update,
      toast,
      toasts,
      setSettings: (p) => update((prev) => ({ settings: { ...prev.settings, ...p } })),
      addWater: (ml) =>
        update((p) => {
          const d = isoDay(new Date());
          return { water: { ...p.water, [d]: Math.max(0, (p.water[d] ?? 0) + ml) } };
        }),
      logFood: (foodId, meal) =>
        update((p) => ({ foodLog: [...p.foodLog, { uid: crypto.randomUUID(), foodId, meal, date: isoDay(new Date()), time: new Date().toTimeString().slice(0, 5) }] })),
      removeFood: (uid) => update((p) => ({ foodLog: p.foodLog.filter((x) => x.uid !== uid) })),
      logWeight: (kg) =>
        update((p) => {
          const d = isoDay(new Date());
          return { profile: { ...p.profile, weightKg: kg }, weightLog: [...p.weightLog.filter((w) => w.date !== d), { date: d, kg }].sort((a, b) => a.date.localeCompare(b.date)) };
        }),
      importBackup: (raw) => {
        const r = checkBackup(raw);
        if (typeof r === "string") return r;
        setS({ ...migrate(r.state), updatedAt: Date.now() });
        if (user && r.photos.length) localStorage.setItem(photoKey(user.id), JSON.stringify(r.photos));
        return null;
      },
      resetData: () => {
        if (user) [photoKey, wardrobeKey].forEach((k) => localStorage.removeItem(k(user.id)));
        setS((p) => ({ ...EMPTY, profile: { ...EMPTY.profile, name: p.profile.name }, updatedAt: Date.now() }));
      },
    }),
    [s, day, ready, sync, update, toasts, toast, user],
  );

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error("useStore outside StoreProvider");
  return c;
}
