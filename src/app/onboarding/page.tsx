"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { I } from "@/components/icons";
import { Chip } from "@/components/ui";
import { bmi, fmt, nutritionTarget, weeklyChangeKg, withGoal, type Goal } from "@/lib/calc";
import { ALLERGENS, DISLIKES } from "@/lib/data";
import { useStore } from "@/lib/store";

const STEPS = 5;

const tgList = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export default function Onboarding() {
  const router = useRouter();
  const { profile, update } = useStore();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [p, setP] = useState(profile);
  const [equip, setEquip] = useState<string[]>(["Gym lengkap"]);
  const [pick, setPick] = useState(0);
  const go = (d: number) => { setDir(d); setStep((s) => Math.max(0, Math.min(STEPS - 1, s + d))); };
  const finish = () => { update(() => ({ profile: p, onboarded: true })); router.push("/"); };
  const tgl = (a: string[], s: (v: string[]) => void, v: string) => s(a.includes(v) ? a.filter((x) => x !== v) : [...a, v]);
  const tgt = nutritionTarget(p);

  return (
    <div className="flex min-h-dvh flex-col bg-bg lg:flex-row">
      <aside className="grain stripes relative hidden flex-1 flex-col justify-between overflow-hidden bg-accent p-12 text-white lg:flex">
        <div className="flex items-center gap-2.5"><span className="grid size-10 place-items-center rounded-xl bg-white text-accent"><I.logo /></span><span className="display text-2xl">Jevallene Gym</span></div>
        <div>
          {["Latih.", "Lari.", "Makan.", "Pulih."].map((w, i) => (
            <motion.div key={w} initial={{ opacity: 0, x: -60 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.12, duration: 0.7, ease: [0.22, 1, 0.36, 1] }} className="display text-[120px] leading-[0.85]">
              {w}
            </motion.div>
          ))}
        </div>
        <p className="max-w-sm text-sm font-semibold text-white/90">Gratis, tanpa langganan. Data tersimpan di perangkat dan tersinkron saat online.</p>
      </aside>

      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-6 px-6 py-8">
        <div className="flex items-center gap-3">
          {step > 0 && (
            <motion.button initial={{ opacity: 0 }} animate={{ opacity: 1 }} onClick={() => go(-1)} aria-label="Kembali" className="grid size-11 place-items-center rounded-xl border border-line">
              <I.arrowRight className="rotate-180" />
            </motion.button>
          )}
          <div className="grid flex-1 grid-cols-5 gap-1.5" aria-label={`Langkah ${step + 1} dari ${STEPS}`}>
            {Array.from({ length: STEPS }, (_, i) => (
              <div key={i} className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                <motion.div className="h-full bg-accent" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.4 }} />
              </div>
            ))}
          </div>
          {step > 0 && step < STEPS - 1 && <button onClick={finish} className="h-11 px-2 text-[13px] font-semibold text-muted hover:text-fg">Lengkapi nanti</button>}
        </div>

        <div className="relative flex-1">
          <AnimatePresence mode="wait" custom={dir}>
            <motion.div
              key={step}
              custom={dir}
              initial={{ opacity: 0, x: dir * 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -60 }}
              transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="flex h-full flex-col gap-5"
            >
              {step === 0 && (
                <div className="flex flex-1 flex-col justify-end gap-5">
                  <div className="grain stripes relative flex h-64 flex-col justify-end overflow-hidden rounded-3xl bg-accent p-6 text-white lg:hidden">
                    <div className="display text-6xl">Latih. Lari.<br />Makan. Pulih.</div>
                  </div>
                  <h1 className="display text-5xl">Satu tempat untuk seluruh kebugaranmu</h1>
                  <p className="text-muted">Workout, lari, nutrisi, jadwal, dan progres — dirancang untuk pemula maupun yang sudah rutin.</p>
                  <motion.button whileTap={{ scale: 0.97 }} onClick={() => go(1)} className="flex h-14 items-center justify-center gap-3 rounded-2xl bg-fg text-[15px] font-bold text-bg">
                    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6C12.4 13.7 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4 7.1-10 7.1-17.5z" /><path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.8-6C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.8-6z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.8 6C6.6 42.6 14.6 48 24 48z" /></svg>
                    Lanjutkan dengan Google
                  </motion.button>
                  <p className="text-center text-xs text-muted">Login Google belum terhubung di build lokal ini — tombol melanjutkan sebagai tamu.</p>
                </div>
              )}

              {step === 1 && (
                <>
                  <h1 className="display text-5xl">Kenalan dulu</h1>
                  <p className="text-sm text-muted">Dipakai untuk menghitung BMI, BMR, dan TDEE.</p>
                  <label className="text-sm font-semibold">Nama panggilan<input value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} className="mt-1.5 h-12 w-full rounded-xl border border-line bg-surface px-4 text-base font-bold" /></label>
                  <div className="grid grid-cols-2 gap-2">
                    {(["m", "f"] as const).map((s) => <Chip key={s} active={p.sex === s} onClick={() => setP({ ...p, sex: s })}>{s === "m" ? "Laki-laki" : "Perempuan"}</Chip>)}
                  </div>
                  {([["Usia", "age", 14, 80, 1, "th"], ["Tinggi", "heightCm", 140, 210, 1, "cm"], ["Berat", "weightKg", 40, 150, 0.1, "kg"]] as const).map(([l, k, min, max, st, u]) => (
                    <label key={k} className="text-sm font-semibold">
                      <div className="mb-1 flex justify-between"><span>{l}</span><span className="num text-2xl">{fmt(p[k], k === "weightKg" ? 1 : 0)} <span className="text-sm text-muted">{u}</span></span></div>
                      <input type="range" min={min} max={max} step={st} value={p[k]} onChange={(e) => setP({ ...p, [k]: Number(e.target.value) })} className="w-full accent-[var(--accent)]" />
                    </label>
                  ))}
                  <div className="rounded-xl bg-surface p-3 text-sm">BMI kamu: <span className="num text-2xl">{fmt(bmi(p), 1)}</span> <span className="text-muted">(estimasi)</span></div>
                </>
              )}

              {step === 2 && (
                <>
                  <h1 className="display text-5xl">Apa targetmu?</h1>
                  <div className="grid grid-cols-2 gap-2.5">
                    {([["cut", "Turunkan berat"], ["bulk", "Bangun otot"], ["maintain", "Jaga berat & bugar"], ["maintain", "Mulai kebiasaan olahraga"]] as [Goal, string][]).map(([g, l], i) => (
                      <motion.button key={l} whileTap={{ scale: 0.96 }} onClick={() => { setP({ ...p, ...withGoal(p, g) }); setPick(i); }} aria-pressed={pick === i}
                        className={`h-28 rounded-2xl p-4 text-left text-[15px] font-bold transition-colors ${pick === i ? "bg-accent text-white" : "border border-line bg-surface hover:border-accent"}`}>
                        {l}
                      </motion.button>
                    ))}
                  </div>
                  <div className="text-sm font-semibold">Pengalaman latihan</div>
                  <div className="flex gap-2">
                    {([["beginner", "Pemula"], ["intermediate", "Menengah"], ["advanced", "Lanjutan"]] as const).map(([k, l]) => <Chip key={k} active={p.experience === k} onClick={() => setP({ ...p, experience: k })}>{l}</Chip>)}
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <h1 className="display text-5xl">Makanan & alat</h1>
                  <p className="text-sm text-muted">Agar menu dan program tidak menyarankan yang tidak bisa kamu pakai.</p>
                  <div className="text-sm font-semibold">Alergi (tidak akan pernah disarankan)</div>
                  <div className="flex flex-wrap gap-2">{ALLERGENS.map((a) => <Chip key={a.tag} active={p.allergies.includes(a.tag)} onClick={() => setP({ ...p, allergies: tgList(p.allergies, a.tag) })}>{a.label}</Chip>)}</div>
                  <div className="text-sm font-semibold">Tidak suka (disembunyikan dari saran)</div>
                  <div className="flex flex-wrap gap-2">{DISLIKES.map((a) => <Chip key={a.tag} active={p.dislikes.includes(a.tag)} onClick={() => setP({ ...p, dislikes: tgList(p.dislikes, a.tag) })}>{a.label}</Chip>)}</div>
                  <div className="text-sm font-semibold">Peralatan tersedia</div>
                  <div className="flex flex-wrap gap-2">{["Gym lengkap", "Dumbbell", "Resistance band", "Tanpa alat"].map((a) => <Chip key={a} active={equip.includes(a)} onClick={() => tgl(equip, setEquip, a)}>{a}</Chip>)}</div>
                </>
              )}

              {step === 4 && (
                <div className="flex flex-1 flex-col justify-center gap-5">
                  <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 260, damping: 18 }} className="grid size-20 place-items-center rounded-3xl bg-accent text-white"><I.check width={40} height={40} /></motion.div>
                  <h1 className="display text-5xl">Rencanamu siap, {p.name}</h1>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[[fmt(tgt.kcal), "kkal / hari"], [`${tgt.protein} g`, "protein"], ["4×", "latihan / minggu"], [p.goal === "maintain" ? "—" : `${fmt(Math.abs(weeklyChangeKg(p)), 2)} kg`, p.goal === "bulk" ? "naik / minggu" : "turun / minggu"]].map(([v, l], i) => (
                      <motion.div key={l} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.08 }} className="rounded-2xl bg-surface p-4">
                        <div className="num text-4xl">{v}</div><div className="text-xs text-muted">{l}</div>
                      </motion.div>
                    ))}
                  </div>
                  <p className="text-xs text-muted">Estimasi berdasarkan rumus Mifflin-St Jeor. Bukan nasihat medis.</p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {step > 0 && (
          <motion.button whileTap={{ scale: 0.97 }} onClick={() => (step === STEPS - 1 ? finish() : go(1))} className="h-14 rounded-2xl bg-accent text-[15px] font-extrabold uppercase tracking-wide text-white">
            {step === STEPS - 1 ? "Mulai sekarang" : step === STEPS - 2 ? "Buat rencanaku" : "Lanjut"}
          </motion.button>
        )}
      </main>
    </div>
  );
}
