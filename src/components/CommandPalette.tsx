"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { EXERCISES, FOODS, type Meal } from "@/lib/data";
import { foodFlags } from "@/lib/nutrition";
import { useStore } from "@/lib/store";
import { I } from "./icons";

type Item = { id: string; group: string; label: string; hint?: string; icon: keyof typeof I; run: () => void; blocked?: string };

/** Meal slot that matches the current time of day. */
const mealNow = (): Meal => {
  const h = new Date().getHours();
  return h < 10 ? "sarapan" : h < 15 ? "siang" : h < 18 ? "snack" : "malam";
};
const MEAL_LABEL: Record<Meal, string> = { sarapan: "sarapan", siang: "makan siang", snack: "snack", malam: "makan malam" };

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const { t, settings, setSettings, addWater, logFood, toast, profile } = useStore();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const go = (href: string) => () => router.push(href);
  const items = useMemo<Item[]>(() => {
    const pages: Item[] = [
      { id: "p-dash", group: "Halaman", label: t("dashboard"), icon: "grid", run: go("/") },
      { id: "p-workout", group: "Halaman", label: t("workout"), icon: "logo", run: go("/workout") },
      { id: "p-tut", group: "Halaman", label: "Tutorial 3D Bench Press", icon: "rotate", run: go("/workout/tutorial") },
      { id: "p-run", group: "Halaman", label: t("running"), icon: "run", run: go("/running") },
      { id: "p-nut", group: "Halaman", label: t("nutrition"), icon: "bowl", run: go("/nutrition") },
      { id: "p-health", group: "Halaman", label: t("health"), icon: "heart", run: go("/health") },
      { id: "p-sched", group: "Halaman", label: t("schedule"), icon: "calendar", run: go("/schedule") },
      { id: "p-prog", group: "Halaman", label: t("progress"), icon: "chart", run: go("/progress") },
      { id: "p-set", group: "Halaman", label: t("settings"), icon: "user", run: go("/settings") },
    ];
    const actions: Item[] = [
      { id: "a-run", group: "Aksi", label: "Mulai lari sekarang", hint: "GPS live", icon: "play", run: go("/running/live") },
      { id: "a-water", group: "Aksi", label: "Tambah air 250 ml", icon: "drop", run: () => { addWater(250); toast("+250 ml air"); } },
      { id: "a-weight", group: "Aksi", label: "Catat berat badan", icon: "heart", run: go("/health") },
      { id: "a-theme", group: "Aksi", label: settings.theme === "dark" ? "Pakai tema terang" : "Pakai tema gelap", icon: settings.theme === "dark" ? "sun" : "moon", run: () => setSettings({ theme: settings.theme === "dark" ? "light" : "dark" }) },
      { id: "a-lang", group: "Aksi", label: settings.lang === "id" ? "Switch to English" : "Ganti ke Bahasa Indonesia", icon: "user", run: () => setSettings({ lang: settings.lang === "id" ? "en" : "id" }) },
    ];
    const ex: Item[] = EXERCISES.map((e) => ({
      id: `e-${e.id}`, group: "Latihan", label: e.name, hint: `${e.group} · ${e.equip} · ${e.scheme}`, icon: "logo", run: go(`/workout#ex-${e.id}`),
    }));
    const food: Item[] = FOODS.map((f) => {
      const al = foodFlags(f.tags, profile).allergy;
      return {
        id: `f-${f.id}`, group: "Makanan", label: f.name, hint: `${f.portion} · ${f.kcal} kkal · P ${f.p} g`, icon: "bowl",
        blocked: al.length ? `Alergi: ${al.join(", ")}` : undefined,
        run: () => {
          const meal = mealNow(); // read the clock on click, never during render
          logFood(f.id, meal);
          toast(`${f.name} → ${MEAL_LABEL[meal]}`);
        },
      };
    });
    return [...pages, ...actions, ...ex, ...food];
    // eslint-disable-next-line react-hooks/exhaustive-deps -- go/router are stable
  }, [t, settings.theme, settings.lang, profile.allergies]);

  const results = useMemo(() => {
    const words = q.toLowerCase().trim().split(/\s+/).filter(Boolean);
    if (!words.length) return items.filter((i) => i.group === "Halaman" || i.group === "Aksi");
    return items
      .filter((i) => words.every((w) => `${i.label} ${i.hint ?? ""} ${i.group}`.toLowerCase().includes(w)))
      .sort((a, b) => Number(!a.label.toLowerCase().startsWith(words[0])) - Number(!b.label.toLowerCase().startsWith(words[0])))
      .slice(0, 30);
  }, [q, items]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-i="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  const pick = (i: Item | undefined) => {
    if (!i || i.blocked) return;
    i.run();
    setQ("");
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} onClick={onClose} className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Pencarian"
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ type: "spring", stiffness: 500, damping: 36 }}
            className="fixed inset-x-3 top-[12vh] z-[61] mx-auto flex max-h-[70vh] max-w-xl flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-2xl"
            onKeyDown={(e) => {
              if (e.key === "Escape") onClose();
              else if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(results.length - 1, s + 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
              else if (e.key === "Enter") { e.preventDefault(); pick(results[sel]); }
            }}
          >
            <div className="flex items-center gap-2.5 border-b border-line px-3.5">
              <I.search width={16} height={16} className="text-muted" />
              <input
                ref={inputRef}
                value={q}
                onChange={(e) => { setQ(e.target.value); setSel(0); }}
                placeholder="Cari halaman, latihan, makanan, atau aksi…"
                aria-label="Kata kunci"
                role="combobox"
                aria-expanded="true"
                aria-controls="cmdk-list"
                aria-activedescendant={results[sel] ? `cmdk-${results[sel].id}` : undefined}
                className="h-12 flex-1 bg-transparent text-[15px] outline-none placeholder:text-muted"
              />
              <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] text-muted">ESC</kbd>
            </div>
            <ul id="cmdk-list" role="listbox" ref={listRef} className="flex-1 overflow-y-auto p-1.5">
              {results.length === 0 && <li className="px-3 py-8 text-center text-sm text-muted">Tidak ada hasil untuk “{q}”.</li>}
              {results.map((r, i) => {
                const head: ReactNode = i === 0 || results[i - 1].group !== r.group ? <li key={`g-${r.group}`} role="presentation" className="px-2.5 pb-1 pt-2.5 text-[11px] font-medium text-muted">{r.group}</li> : null;
                const Icon = I[r.icon];
                return [
                  head,
                  <li
                    key={r.id}
                    id={`cmdk-${r.id}`}
                    data-i={i}
                    role="option"
                    aria-selected={i === sel}
                    aria-disabled={!!r.blocked}
                    onMouseMove={() => setSel(i)}
                    onClick={() => pick(r)}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg px-2.5 py-2 text-sm ${i === sel ? "bg-surface-2" : ""} ${r.blocked ? "cursor-not-allowed opacity-50" : ""}`}
                  >
                    <Icon width={16} height={16} className="shrink-0 text-muted" />
                    <span className="min-w-0 flex-1 truncate">{r.label}</span>
                    {r.blocked ? <span className="text-xs text-warn">{r.blocked}</span> : r.hint && <span className="hidden truncate text-xs text-muted sm:block">{r.hint}</span>}
                    {i === sel && !r.blocked && <span className="text-[10px] text-muted">↵</span>}
                  </li>,
                ];
              })}
            </ul>
            <div className="flex gap-3 border-t border-line px-3.5 py-2 text-[11px] text-muted">
              <span>↑↓ pilih</span><span>↵ buka</span><span>Makanan dicatat ke waktu makan sekarang</span>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
