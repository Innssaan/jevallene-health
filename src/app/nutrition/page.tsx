"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { Btn, Card, CardHead, Chip, CountUp, MacroRow, PageTitle, Pill, Ring, Segmented, Stagger } from "@/components/ui";
import { bmr, fmt, tdee } from "@/lib/calc";
import { ALLERGENS, DISLIKES, FOOD_CATS, FOODS, RECIPES, RECOMMENDED_DINNER, SUBSTITUTE, type Meal } from "@/lib/data";
import { foodById, foodFlags, pickSafe, useNutrition } from "@/lib/nutrition";
import { useStore } from "@/lib/store";

const MEALS: { k: Meal; l: string; time: string }[] = [
  { k: "sarapan", l: "Sarapan", time: "07:00" },
  { k: "siang", l: "Makan siang", time: "12:30" },
  { k: "snack", l: "Snack", time: "15:30" },
  { k: "malam", l: "Makan malam", time: "19:30" },
];
const label = (tag: string) => [...ALLERGENS, ...DISLIKES].find((x) => x.tag === tag)?.label ?? tag;

export default function Nutrition() {
  const { t, profile, foodLog, logFood, removeFood, addWater, toast, update } = useStore();
  const prefs = { allergies: profile.allergies, dislikes: profile.dislikes };
  const noVeg = profile.dislikes.includes("sayur");
  const toggleDislike = (tag: string) =>
    update((s) => ({ profile: { ...s.profile, dislikes: s.profile.dislikes.includes(tag) ? s.profile.dislikes.filter((x) => x !== tag) : [...s.profile.dislikes, tag] } }));
  const n = useNutrition();
  const [swap, setSwap] = useState<Record<string, boolean>>({});
  const [q, setQ] = useState("");
  const [meal, setMeal] = useState<Meal>("malam");
  const [cat, setCat] = useState<string>("Semua");
  const [all, setAll] = useState(false);

  // disliked foods stay out of the browse list but still show up when searched by name
  const results = useMemo(
    () =>
      FOODS.filter((f) => f.name.toLowerCase().includes(q.toLowerCase()))
        .filter((f) => cat === "Semua" || f.cat === cat)
        .filter((f) => q.trim() !== "" || !foodFlags(f.tags, prefs).dislike.length),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- prefs is derived from profile
    [q, cat, profile.allergies, profile.dislikes],
  );
  const plan = RECOMMENDED_DINNER.map((id) => {
    const safe = pickSafe(id, SUBSTITUTE[id], prefs);
    const sub = SUBSTITUTE[id];
    const canSwap = safe === id && !!sub && pickSafe(sub, undefined, prefs) === sub;
    return { id, cur: safe && canSwap && swap[id] ? sub : safe, replaced: safe !== null && safe !== id, canSwap };
  });
  const dinner = plan.flatMap((x) => (x.cur ? [x.cur] : []));
  const recipes = RECIPES.filter((r) => { const f = foodFlags(r.tags, prefs); return !f.allergy.length && !f.dislike.length; });
  const dinnerKcal = dinner.reduce((a, id) => a + foodById(id).kcal, 0);
  const dinnerLogged = foodLog.some((l) => l.meal === "malam");

  return (
    <>
      <PageTitle title={t("nutritionCenter")} sub={<>Target otomatis: defisit 400 kkal dari TDEE {fmt(tdee(profile))} · tidak pernah di bawah BMR ({fmt(bmr(profile))} kkal)</>}>
        <a href="#db"><Btn><I.plus width={16} height={16} /> {t("logFood")}</Btn></a>
      </PageTitle>

      <Stagger className="flex flex-col gap-3">
        <Card hover={false}>
          <div className="flex flex-wrap items-center gap-8">
            <div className="flex flex-1 items-center gap-4" style={{ minWidth: 300 }}>
              <Ring value={n.eaten.kcal / n.target.kcal} size={156} stroke={14} label={`${fmt(n.eaten.kcal)} dari ${fmt(n.target.kcal)} kkal`}>
                <div>
                  <CountUp value={n.left} className="block text-[30px] leading-none" />
                  <span className="text-xs text-muted">{t("kcalLeft")}</span>
                </div>
              </Ring>
              <dl className="grid gap-2 text-sm">
                <div><dt className="inline text-muted">Target </dt><dd className="num inline text-xl">{fmt(n.target.kcal)}</dd></div>
                <div><dt className="inline text-muted">Masuk </dt><dd className="num inline text-xl">{fmt(n.eaten.kcal)}</dd></div>
                <div><dt className="inline text-muted">Latihan </dt><dd className="num inline text-xl">+0</dd></div>
              </dl>
            </div>
            <div className="grid flex-[2] gap-4 sm:grid-cols-3" style={{ minWidth: 300 }}>
              <MacroRow label="Protein" now={n.eaten.p} max={n.target.protein} />
              <MacroRow label="Karbohidrat" now={n.eaten.c} max={n.target.carbs} color="var(--fg)" delay={0.1} />
              <MacroRow label="Lemak" now={n.eaten.f} max={n.target.fat} color="#f5a524" delay={0.2} />
            </div>
          </div>
        </Card>

        <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
          <Card hover={false}>
            <CardHead title={`${t("mealPlanner")} · Hari ini`} />
            <div className="flex flex-col gap-3">
              {MEALS.map((m) => {
                const items = foodLog.filter((l) => l.meal === m.k);
                const kcal = items.reduce((a, l) => a + foodById(l.foodId).kcal, 0);
                if (m.k === "malam" && !dinnerLogged)
                  return (
                    <motion.div key={m.k} layout className="rounded-2xl border-2 border-dashed border-accent p-4">
                      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-[0.12em] text-accent-ink">{m.time} · {m.l} · Rekomendasi</span>
                        <span className="num text-lg">{fmt(dinnerKcal)} kkal</span>
                      </div>
                      <ul className="mb-3 flex flex-col gap-1.5">
                        {plan.map(({ id, cur, replaced, canSwap }) => {
                          if (!cur) return null;
                          const f = foodById(cur);
                          return (
                            <li key={id} className="flex items-center justify-between gap-2 text-sm">
                              {/* no exit animation: a filtered-out food must never linger on screen */}
                              <motion.span key={cur} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="font-semibold">
                                  {f.name} <span className="font-normal text-muted">· {f.portion}</span>
                                  {replaced && <span className="ml-1.5 text-xs font-normal text-muted">(pengganti {foodById(id).name.toLowerCase()})</span>}
                              </motion.span>
                              {canSwap && (
                                <button onClick={() => setSwap({ ...swap, [id]: !swap[id] })} className="rounded-lg px-2 py-1 text-xs font-bold text-accent-ink hover:bg-accent/10">
                                  ⇄ {swap[id] ? foodById(id).name : foodById(SUBSTITUTE[id]).name}
                                </button>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                      {noVeg && (
                        <p className="mb-3 rounded-lg bg-surface-2 px-3 py-2 text-xs text-muted">
                          Tanpa sayur: serat diganti buah. Tips: sayur yang dihaluskan ke sup, saus, atau smoothie sering tidak terasa.
                        </p>
                      )}
                      <Btn onClick={() => { dinner.forEach((id) => logFood(id, "malam")); toast("Makan malam dicatat"); }} className="w-full">
                        Catat rekomendasi
                      </Btn>
                    </motion.div>
                  );
                return (
                  <motion.div key={m.k} layout className="rounded-2xl bg-surface-2 p-4">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-[0.12em] text-good">{m.time} · {m.l} · dicatat</span>
                      <span className="num text-lg">{fmt(kcal)} kkal</span>
                    </div>
                    <ul className="flex flex-wrap gap-1.5">
                      <AnimatePresence>
                        {items.map((l) => {
                          const f = foodById(l.foodId);
                          const al = foodFlags(f.tags, prefs).allergy;
                          return (
                            <motion.li key={l.uid} layout initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className={`flex items-center gap-1 rounded-full py-1 pl-3 pr-1 text-[13px] ${al.length ? "bg-warn/15 text-warn" : "bg-surface"}`} title={al.length ? `Mengandung alergen: ${al.map(label).join(", ")}` : undefined}>
                              {al.length > 0 && "⚠ "}
                              {f.name}
                              <button onClick={() => removeFood(l.uid)} aria-label={`Hapus ${f.name}`} className="grid size-6 place-items-center rounded-full text-muted hover:bg-surface-2 hover:text-fg"><I.x width={12} height={12} /></button>
                            </motion.li>
                          );
                        })}
                      </AnimatePresence>
                      {items.length === 0 && <li className="text-[13px] text-muted">Belum ada catatan.</li>}
                    </ul>
                  </motion.div>
                );
              })}
            </div>
          </Card>

          <Water ml={n.waterMl} target={n.waterTarget} add={(v) => { addWater(v); toast(`+${v} ml air`); }} />
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          <Card hover={false} id="db">
            <CardHead title={t("foodDb")} action={<Pill>{FOODS.length} makanan</Pill>} />
            <div className="mb-3 flex flex-wrap gap-2">
              <label htmlFor="food" className="sr-only">Cari makanan</label>
              <input id="food" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari: tempe, ayam, nasi…" className="h-12 min-w-0 flex-1 rounded-xl border border-line bg-bg px-4" />
              <Segmented id="meal" label="Waktu makan" value={meal} onChange={setMeal} options={MEALS.map((m) => ({ value: m.k, label: m.l.split(" ")[0] }))} />
            </div>
            <div className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
              {["Semua", ...FOOD_CATS].map((c) => (
                <span key={c} className="shrink-0"><Chip active={cat === c} onClick={() => { setCat(c); setAll(false); }}>{c}</Chip></span>
              ))}
            </div>
            <div className="mb-3 flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-xs text-muted">Tidak suka:</span>
              {DISLIKES.map((d) => (
                <Chip key={d.tag} active={profile.dislikes.includes(d.tag)} onClick={() => toggleDislike(d.tag)}>
                  Tanpa {d.label.toLowerCase()}
                </Chip>
              ))}
              {profile.allergies.length > 0 && (
                <span className="ml-auto text-xs text-muted">Alergi: {profile.allergies.map(label).join(", ")}</span>
              )}
            </div>
            <ul className="flex flex-col gap-2">
              <AnimatePresence mode="popLayout">
                {results.length === 0 && <li className="py-6 text-center text-sm text-muted">Tidak ada makanan yang cocok.</li>}
                {(all ? results : results.slice(0, 8)).map((f) => {
                  const fl = foodFlags(f.tags, prefs);
                  const bad = fl.allergy.length > 0;
                  return (
                    <motion.li key={f.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }} className="flex items-center justify-between gap-3 rounded-xl bg-surface-2 p-3">
                      <div className="min-w-0">
                        <div className="text-sm font-bold">{f.name} {bad && <Pill tone="warn">Alergi: {fl.allergy.map(label).join(", ")}</Pill>}
                          {!bad && fl.dislike.length > 0 && <Pill>Tidak disukai</Pill>}</div>
                        <div className="text-xs text-muted">{f.portion} · {f.kcal} kkal · P {f.p} · K {f.c} · L {f.f}</div>
                      </div>
                      <motion.button whileTap={{ scale: 0.85, rotate: 90 }} disabled={bad} onClick={() => { logFood(f.id, meal); toast(`${f.name} ditambahkan`); }} aria-label={`Tambah ${f.name}`} className="grid size-11 shrink-0 place-items-center rounded-xl bg-accent text-white disabled:opacity-30">
                        <I.plus />
                      </motion.button>
                    </motion.li>
                  );
                })}
              </AnimatePresence>
            </ul>
            {results.length > 8 && (
              <button onClick={() => setAll(!all)} className="mt-2 w-full rounded-lg py-2 text-[13px] text-muted hover:bg-fg/5 hover:text-fg">
                {all ? "Tampilkan lebih sedikit" : `Tampilkan semua (${results.length})`}
              </button>
            )}
          </Card>

          <Card hover={false}>
            <CardHead title={t("recipes")} />
            <div className="grid gap-3 sm:grid-cols-2">
              {recipes.map((r, i) => (
                <motion.details key={r.n} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="group rounded-2xl bg-surface-2 p-4 open:bg-accent/10">
                  <summary className="cursor-pointer list-none">
                    <div className="display text-2xl">{r.n}</div>
                    <div className="text-xs text-muted">{r.m} menit · {r.k} kkal · P {r.p} g</div>
                  </summary>
                  <p className="mt-2 text-[13px] leading-relaxed">{r.steps}</p>
                </motion.details>
              ))}
            </div>
            {recipes.length < RECIPES.length && <p className="mt-3 text-xs text-muted">{RECIPES.length - recipes.length} resep disembunyikan karena alergi atau pantangan.</p>}
            <p className="mt-2 text-xs text-muted">Rekomendasi bersifat umum. Konsultasikan dengan ahli gizi untuk kondisi medis tertentu.</p>
          </Card>
        </div>
      </Stagger>
    </>
  );
}

function Water({ ml, target, add }: { ml: number; target: number; add: (v: number) => void }) {
  const pct = Math.min(1, ml / target);
  return (
    <Card hover={false} className="flex flex-col">
      <CardHead title="Hidrasi" action={<Pill>Pengingat tiap 90 mnt</Pill>} />
      <div className="flex flex-1 items-center gap-4">
        <div className="relative h-56 w-28 overflow-hidden rounded-b-[28px] rounded-t-lg border-[3px] border-line bg-surface-2" role="img" aria-label={`${fmt(ml / 1000, 1)} dari ${fmt(target / 1000, 1)} liter`}>
          <motion.div className="absolute inset-x-0 bottom-0 bg-[#3b82f6]" initial={{ height: 0 }} animate={{ height: `${pct * 100}%` }} transition={{ type: "spring", stiffness: 60, damping: 14 }}>
            <motion.svg viewBox="0 0 200 20" preserveAspectRatio="none" className="absolute -top-[9px] left-0 h-3 w-[200%]" animate={{ x: ["0%", "-50%"] }} transition={{ repeat: Infinity, duration: 2.5, ease: "linear" }}>
              <path d="M0 10 Q25 0 50 10 T100 10 T150 10 T200 10 V20 H0Z" fill="#3b82f6" />
            </motion.svg>
          </motion.div>
        </div>
        <div>
          <div className="num text-[36px] leading-none">{fmt(ml / 1000, 1)}<span className="text-2xl text-muted"> / {fmt(target / 1000, 1)} L</span></div>
          <p className="mt-1 text-sm text-muted">{ml >= target ? "Target tercapai!" : `${Math.ceil((target - ml) / 250)} gelas lagi`}</p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {[150, 250, 500].map((v) => (
          <motion.button key={v} whileTap={{ scale: 0.9, y: 2 }} onClick={() => add(v)} className="h-11 rounded-xl bg-surface-2 text-sm font-bold hover:bg-line">+{v}</motion.button>
        ))}
        <motion.button whileTap={{ scale: 0.9 }} onClick={() => add(-250)} aria-label="Kurangi 250 ml" className="h-11 rounded-xl border border-line text-sm font-bold">−250</motion.button>
      </div>
    </Card>
  );
}
