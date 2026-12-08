"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { BowlArt } from "@/components/Art";
import { I } from "@/components/icons";
import { Btn, Card, CardHead, Chip, CountUp, Meter, PageTitle, Pill, Ring, Sheet, Stagger } from "@/components/ui";
import { fmt } from "@/lib/calc";
import { ALLERGENS, DISLIKES, FOOD_CATS, FOODS, RECIPES, RECOMMENDED_DINNER, SUBSTITUTE, type Meal } from "@/lib/data";
import { foodById, foodFlags, pickSafe, useNutrition } from "@/lib/nutrition";
import { useStore } from "@/lib/store";

const MEALS: { k: Meal; l: string }[] = [
  { k: "sarapan", l: "Sarapan" },
  { k: "siang", l: "Makan siang" },
  { k: "snack", l: "Camilan" },
  { k: "malam", l: "Makan malam" },
];
const tagLabel = (tag: string) => [...ALLERGENS, ...DISLIKES].find((x) => x.tag === tag)?.label ?? tag;

export default function Nutrition() {
  const { profile, foodLog, logFood, removeFood, toast } = useStore();
  const prefs = { allergies: profile.allergies, dislikes: profile.dislikes };
  const n = useNutrition();
  const [adding, setAdding] = useState<Meal | null>(null);

  const dinner = RECOMMENDED_DINNER.map((id) => pickSafe(id, SUBSTITUTE[id], prefs)).filter((x): x is string => !!x);
  const recipes = RECIPES.filter((r) => {
    const f = foodFlags(r.tags, prefs);
    return !f.allergy.length && !f.dislike.length;
  });
  const over = n.left < 0;

  return (
    <>
      <PageTitle title="Makan" sub={`Target ${fmt(n.target.kcal)} kkal · protein ${n.target.protein} g`} />

      <Stagger className="grid gap-3 lg:grid-cols-[1fr_1.6fr]">
        <Card>
          <div className="flex items-center gap-5">
            <Ring value={n.eaten.kcal / n.target.kcal} size={124} stroke={11} color={over ? "var(--warn)" : "var(--accent)"} label={`${fmt(n.eaten.kcal)} dari ${fmt(n.target.kcal)} kkal`}>
              <div>
                <CountUp value={Math.abs(n.left)} className="block text-[26px] leading-none" />
                <span className="text-[11px] text-muted">{over ? "kkal lebih" : "kkal sisa"}</span>
              </div>
            </Ring>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <Meter label="Protein" now={Math.round(n.eaten.p)} max={n.target.protein} unit=" g" />
              <Meter label="Karbo" now={Math.round(n.eaten.c)} max={n.target.carbs} unit=" g" color="var(--fg)" delay={0.05} />
              <Meter label="Lemak" now={Math.round(n.eaten.f)} max={n.target.fat} unit=" g" color="var(--muted)" delay={0.1} />
            </div>
          </div>
        </Card>

        <Card className="lg:row-span-2">
          <CardHead title="Hari ini" sub={foodLog.length ? `${foodLog.length} item · ${fmt(n.eaten.kcal)} kkal` : "Ketuk + untuk mencatat"} />
          <div className="flex flex-col divide-y divide-line">
            {MEALS.map((m) => {
              const items = foodLog.filter((l) => l.meal === m.k);
              const kcal = items.reduce((a, l) => a + (foodById(l.foodId)?.kcal ?? 0), 0);
              return (
                <div key={m.k} className="py-3 first:pt-0 last:pb-0">
                  <div className="flex items-center gap-2">
                    <span className="text-[14px] font-semibold">{m.l}</span>
                    {kcal > 0 && <span className="num text-[12px] text-muted">{fmt(kcal)} kkal</span>}
                    <Btn size="sm" variant="soft" className="ml-auto" onClick={() => setAdding(m.k)} aria-label={`Tambah ke ${m.l}`}>
                      <I.plus width={13} height={13} />
                    </Btn>
                  </div>
                  <ul className="mt-1.5 flex flex-wrap gap-1.5">
                    <AnimatePresence initial={false}>
                      {items.map((l) => {
                        const f = foodById(l.foodId);
                        if (!f) return null;
                        const al = foodFlags(f.tags, prefs).allergy;
                        return (
                          <motion.li key={l.uid} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className={`flex items-center gap-1 rounded-full py-0.5 pl-3 pr-0.5 text-[13px] ${al.length ? "bg-warn/15 text-warn" : "bg-surface-2"}`} title={al.length ? `Alergen: ${al.map(tagLabel).join(", ")}` : `${f.kcal} kkal`}>
                            {f.name}
                            <button onClick={() => removeFood(l.uid)} aria-label={`Hapus ${f.name}`} className="grid size-7 place-items-center rounded-full text-muted hover:text-fg">
                              <I.x width={12} height={12} />
                            </button>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>
                  {m.k === "malam" && !items.length && dinner.length > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-line px-3 py-2 text-[12px]">
                      <span className="text-muted">Saran:</span>
                      <span className="min-w-0 flex-1">{dinner.map((id) => foodById(id).name).join(" + ")} · {fmt(dinner.reduce((a, id) => a + foodById(id).kcal, 0))} kkal</span>
                      <button
                        onClick={() => {
                          dinner.forEach((id) => logFood(id, "malam"));
                          toast("Makan malam dicatat", "good");
                        }}
                        className="font-semibold text-accent-ink hover:underline"
                      >
                        Catat
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <CardHead title="Resep cepat" sub={recipes.length < RECIPES.length ? `${RECIPES.length - recipes.length} disembunyikan karena alergi/pantangan` : undefined} />
          {recipes.length ? (
            <div className="flex flex-col gap-2">
              {recipes.map((r) => (
                <details key={r.n} className="group rounded-xl bg-surface-2 px-3 py-2.5 open:bg-accent/8">
                  <summary className="flex cursor-pointer list-none items-center gap-2">
                    <span className="min-w-0 flex-1 truncate text-[14px] font-semibold">{r.n}</span>
                    <span className="text-[12px] text-muted">{r.m} mnt · {r.k} kkal · P {r.p} g</span>
                    <I.chevron width={13} height={13} className="text-muted transition-transform group-open:rotate-90" />
                  </summary>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted">{r.steps}</p>
                </details>
              ))}
            </div>
          ) : (
            <p className="text-[13px] text-muted">Tidak ada resep yang cocok dengan pantanganmu.</p>
          )}
        </Card>
      </Stagger>

      <Sheet open={!!adding} onClose={() => setAdding(null)} title={`Tambah · ${MEALS.find((m) => m.k === adding)?.l ?? ""}`} wide>
        {adding && <FoodPicker meal={adding} />}
      </Sheet>
    </>
  );
}

function FoodPicker({ meal }: { meal: Meal }) {
  const { profile, logFood, toast } = useStore();
  const prefs = { allergies: profile.allergies, dislikes: profile.dislikes };
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("Semua");
  const [added, setAdded] = useState<string | null>(null);
  // disliked foods stay out of browsing but still show up when searched by name
  const results = FOODS.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()))
    .filter((f) => cat === "Semua" || f.cat === cat)
    .filter((f) => q.trim() !== "" || !foodFlags(f.tags, prefs).dislike.length);

  return (
    <div className="flex flex-col gap-3">
      <label className="relative">
        <span className="sr-only">Cari makanan</span>
        <I.search width={15} height={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari: tempe, ayam, nasi…" className="h-11 w-full rounded-xl border border-line bg-bg pl-9 pr-3 text-[16px]" />
      </label>
      <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
        {["Semua", ...FOOD_CATS].map((c) => (
          <Chip key={c} active={cat === c} onClick={() => setCat(c)}>
            {c}
          </Chip>
        ))}
      </div>
      {results.length === 0 ? (
        <div className="py-6 text-center">
          <div className="mx-auto h-20 w-24"><BowlArt /></div>
          <p className="mt-2 text-[13px] text-muted">Tidak ada makanan yang cocok.</p>
        </div>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {results.map((f) => {
            const fl = foodFlags(f.tags, prefs);
            const bad = fl.allergy.length > 0;
            return (
              <li key={f.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[14px] font-medium">
                    {f.name}
                    {bad && <Pill tone="warn">alergi {fl.allergy.map(tagLabel).join(", ")}</Pill>}
                  </div>
                  <div className="text-[12px] text-muted">{f.portion} · {f.kcal} kkal · P {f.p} · K {f.c} · L {f.f}</div>
                </div>
                <motion.button
                  whileTap={{ scale: 0.85 }}
                  disabled={bad}
                  onClick={() => {
                    logFood(f.id, meal);
                    setAdded(f.id);
                    toast(`${f.name} ditambahkan`);
                  }}
                  aria-label={`Tambah ${f.name}`}
                  className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-white disabled:opacity-30"
                >
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.span key={added === f.id ? "ok" : "add"} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0 }}>
                      {added === f.id ? <I.check width={16} height={16} /> : <I.plus width={16} height={16} />}
                    </motion.span>
                  </AnimatePresence>
                </motion.button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
