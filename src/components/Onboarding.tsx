"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { bmi, bmiLabel, fmt, healthyRange, nutritionTarget, weeklyChangeKg, withGoal, type Goal, type Profile } from "@/lib/calc";
import { ALLERGENS, DISLIKES, WEEKDAYS } from "@/lib/data";
import { isoDay } from "@/lib/dates";
import { DAY_SHORT, defaultPlan, type Place } from "@/lib/program";
import { useStore } from "@/lib/store";
import { StepArt } from "./Art";
import { I } from "./icons";
import { Logo } from "./Shell";
import { Btn, Chip, Field, Segmented, Stepper } from "./ui";

const STEPS = ["Kenalan", "Tubuh", "Tujuan", "Latihan", "Makanan"];
export const ACT = [
  { v: 1.2, l: "Jarang bergerak", d: "kerja duduk, jarang jalan" },
  { v: 1.375, l: "Ringan", d: "jalan kaki, olahraga 1–3×/minggu" },
  { v: 1.55, l: "Sedang", d: "olahraga 3–5×/minggu" },
  { v: 1.725, l: "Tinggi", d: "kerja fisik atau olahraga hampir tiap hari" },
];
export const EXP: { v: Profile["experience"]; l: string; d: string }[] = [
  { v: "beginner", l: "Pemula", d: "< 6 bulan" },
  { v: "intermediate", l: "Menengah", d: "6 bln – 2 thn" },
  { v: "advanced", l: "Lanjutan", d: "> 2 tahun" },
];

export function Onboarding() {
  const { user, signOut } = useAuth();
  const { update, profile: saved } = useStore();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [p, setP] = useState<Profile>({ ...saved, name: saved.name || user?.name || "" });
  const [days, setDays] = useState(3);
  const [place, setPlace] = useState<Place>("gym");
  const set = (x: Partial<Profile>) => setP((v) => ({ ...v, ...x }));

  const b = bmi(p);
  const range = healthyRange(p);
  const t = nutritionTarget(p);
  const plan = defaultPlan(days, p.goal);
  const nameOk = p.name.trim().length >= 2;
  const ageOk = p.age >= 13 && p.age <= 90;
  const bodyOk = p.heightCm >= 120 && p.heightCm <= 230 && p.weightKg >= 30 && p.weightKg <= 300;
  const canNext = [nameOk && ageOk, bodyOk, true, true, true][step];

  const go = (d: number) => {
    setDir(d);
    setStep((s) => Math.max(0, Math.min(STEPS.length - 1, s + d)));
  };
  const finish = () =>
    update(() => ({
      profile: { ...p, name: p.name.trim() },
      settings: { theme: "dark", offline: true, place, days },
      plan,
      weightLog: [{ date: isoDay(new Date()), kg: p.weightKg }],
      onboarded: true,
    }));
  const setGoal = (g: Goal) => set(withGoal(p, g));

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-lg flex-col px-5 pb-6 pt-5">
      <div className="mb-5 flex items-center gap-3">
        <Logo />
        <div className="flex flex-1 gap-1" aria-hidden>
          {STEPS.map((s, i) => (
            <span key={s} className="h-1 flex-1 overflow-hidden rounded-full bg-surface-2">
              <motion.span className="block h-full bg-accent" initial={false} animate={{ width: i <= step ? "100%" : "0%" }} transition={{ duration: 0.4 }} />
            </span>
          ))}
        </div>
        <span className="text-[12px] text-muted">
          {step + 1}/{STEPS.length}
        </span>
      </div>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.div key={step} custom={dir} initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }} transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }} className="flex flex-1 flex-col">
          <div className="mx-auto mb-2 h-24 w-32">
            <StepArt step={step} />
          </div>
          <p className="text-center text-[12px] font-semibold uppercase tracking-[0.14em] text-accent-ink">{STEPS[step]}</p>

          {step === 0 && (
            <Section title={`Hai${p.name.trim() ? `, ${p.name.trim().split(" ")[0]}` : ""}! Kenalan dulu`} sub="Dipakai untuk menghitung kebutuhan energimu.">
              <Field label="Nama panggilan" value={p.name} onChange={(e) => set({ name: e.target.value })} autoComplete="given-name" />
              <div>
                <span className="mb-1 block text-[12px] font-medium text-muted">Jenis kelamin</span>
                <Segmented id="sex" label="Jenis kelamin" full value={p.sex} onChange={(v) => set({ sex: v })} options={[{ value: "m", label: "Laki-laki" }, { value: "f", label: "Perempuan" }]} />
              </div>
              <Row label="Usia">
                <Stepper label="usia" value={p.age} onChange={(v) => set({ age: v })} min={13} max={90} unit="th" />
              </Row>
              {p.age < 18 && <Note>Di bawah 18 tahun: target berat sebaiknya didiskusikan dengan dokter atau orang tua.</Note>}
            </Section>
          )}

          {step === 1 && (
            <Section title="Ukuran tubuhmu" sub="Tidak perlu presisi, bisa diubah kapan saja.">
              <Row label="Tinggi badan">
                <Stepper label="tinggi" value={p.heightCm} onChange={(v) => set({ heightCm: v })} min={120} max={230} unit="cm" />
              </Row>
              <Row label="Berat badan">
                <Stepper label="berat" value={p.weightKg} onChange={(v) => set({ weightKg: v, targetKg: p.goal === "maintain" ? v : p.targetKg })} step={0.5} min={30} max={300} decimals={1} unit="kg" />
              </Row>
              <BmiBar b={b} />
              <p className="text-center text-[12px] text-muted">
                BMI <b className="text-fg">{fmt(b, 1)}</b> · {bmiLabel(b, "id")} · berat sehat untuk {p.heightCm} cm: {fmt(range.min, 0)}–{fmt(range.max, 0)} kg
              </p>
              <div>
                <span className="mb-1.5 block text-[12px] font-medium text-muted">Aktivitas sehari-hari</span>
                <div className="grid grid-cols-2 gap-2">
                  {ACT.map((a) => (
                    <Option key={a.v} on={p.activity === a.v} onClick={() => set({ activity: a.v })} title={a.l} sub={a.d} />
                  ))}
                </div>
              </div>
            </Section>
          )}

          {step === 2 && (
            <Section title="Apa tujuan utamamu?" sub="Target kalori dan protein mengikuti pilihan ini.">
              <div className="grid grid-cols-3 gap-2">
                {([["cut", "Turun", "bakar lemak"], ["maintain", "Jaga", "bentuk badan"], ["bulk", "Naik", "tambah otot"]] as const).map(([g, l, d]) => (
                  <Option key={g} on={p.goal === g} onClick={() => setGoal(g)} title={l} sub={d} center />
                ))}
              </div>
              {p.goal !== "maintain" && (
                <Row label="Target berat">
                  <Stepper label="target berat" value={p.targetKg} onChange={(v) => set({ targetKg: v })} step={0.5} min={30} max={300} decimals={1} unit="kg" />
                </Row>
              )}
              <div className="grid grid-cols-3 gap-2 rounded-2xl bg-surface-2 p-3 text-center">
                <Mini v={fmt(t.kcal)} l="kkal / hari" />
                <Mini v={`${t.protein} g`} l="protein" />
                <Mini v={p.goal === "maintain" ? "±0" : `${weeklyChangeKg(p) > 0 ? "+" : "−"}${fmt(Math.abs(weeklyChangeKg(p)), 2)}`} l="kg / minggu" />
              </div>
              {b < 18.5 && p.goal === "cut" && <Note>BMI-mu sudah di bawah normal. Turun berat tidak disarankan.</Note>}
            </Section>
          )}

          {step === 3 && (
            <Section title="Rencana latihan" sub="Jadwal dibuat otomatis, bisa diatur ulang di menu Latihan.">
              <div>
                <span className="mb-1.5 block text-[12px] font-medium text-muted">Pengalaman</span>
                <div className="grid grid-cols-3 gap-2">
                  {EXP.map((x) => (
                    <Option key={x.v} on={p.experience === x.v} onClick={() => set({ experience: x.v })} title={x.l} sub={x.d} center />
                  ))}
                </div>
              </div>
              <Row label="Latihan per minggu">
                <Stepper label="hari latihan" value={days} onChange={setDays} min={2} max={6} unit="hari" />
              </Row>
              <div>
                <span className="mb-1 block text-[12px] font-medium text-muted">Tempat</span>
                <Segmented id="place" label="Tempat latihan" full value={place} onChange={setPlace} options={[{ value: "gym", label: "Gym" }, { value: "home", label: "Rumah (dumbbell / tanpa alat)" }]} />
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {plan.map((d, i) => (
                  <motion.div key={`${i}-${d}`} initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: i * 0.03 }} className={`rounded-xl py-2 ${d === "rest" ? "bg-surface-2 text-muted" : d === "run" ? "bg-warn/15 text-warn" : "bg-accent text-white"}`}>
                    <div className="text-[10px] opacity-80">{WEEKDAYS[i]}</div>
                    <div className="text-[11px] font-semibold">{DAY_SHORT[d]}</div>
                  </motion.div>
                ))}
              </div>
            </Section>
          )}

          {step === 4 && (
            <Section title="Soal makanan" sub="Makanan yang kamu tandai tidak akan pernah disarankan.">
              <div>
                <span className="mb-1.5 block text-[12px] font-medium text-muted">Alergi</span>
                <div className="flex flex-wrap gap-1.5">
                  {ALLERGENS.map((a) => (
                    <Chip key={a.tag} active={p.allergies.includes(a.tag)} onClick={() => set({ allergies: p.allergies.includes(a.tag) ? p.allergies.filter((x) => x !== a.tag) : [...p.allergies, a.tag] })}>
                      {a.label}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                <span className="mb-1.5 block text-[12px] font-medium text-muted">Tidak suka / tidak makan</span>
                <div className="flex flex-wrap gap-1.5">
                  {DISLIKES.map((a) => (
                    <Chip key={a.tag} active={p.dislikes.includes(a.tag)} onClick={() => set({ dislikes: p.dislikes.includes(a.tag) ? p.dislikes.filter((x) => x !== a.tag) : [...p.dislikes, a.tag] })}>
                      {a.tag === "hewani" ? "Vegetarian" : a.label}
                    </Chip>
                  ))}
                </div>
              </div>
              <p className="text-[12px] text-muted">Kosongkan bila tidak ada.</p>
            </Section>
          )}
        </motion.div>
      </AnimatePresence>

      <div className="mt-6 flex items-center gap-2">
        {step > 0 ? (
          <Btn variant="soft" size="lg" onClick={() => go(-1)} aria-label="Kembali">
            <I.back width={18} height={18} />
          </Btn>
        ) : (
          <Btn variant="soft" size="lg" onClick={signOut}>
            Keluar
          </Btn>
        )}
        {step < STEPS.length - 1 ? (
          <Btn size="lg" className="flex-1" disabled={!canNext} onClick={() => go(1)}>
            Lanjut <I.arrowRight width={16} height={16} />
          </Btn>
        ) : (
          <Btn size="lg" className="flex-1" onClick={finish}>
            Mulai pakai Jevallene <I.arrowRight width={16} height={16} />
          </Btn>
        )}
      </div>
    </div>
  );
}

function Section({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="mt-2 flex flex-1 flex-col gap-4">
      <div className="text-center">
        <h1 className="display text-[22px]">{title}</h1>
        <p className="mt-0.5 text-[13px] text-muted">{sub}</p>
      </div>
      {children}
    </div>
  );
}
function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl bg-surface px-4 py-2.5 ring-1 ring-line">
      <span className="text-[13px] font-medium">{label}</span>
      {children}
    </div>
  );
}
function Option({ on, onClick, title, sub, center }: { on: boolean; onClick: () => void; title: string; sub: string; center?: boolean }) {
  return (
    <motion.button whileTap={{ scale: 0.97 }} onClick={onClick} aria-pressed={on} className={`rounded-2xl px-3 py-2.5 transition-colors ${center ? "text-center" : "text-left"} ${on ? "bg-accent/12 ring-2 ring-accent" : "bg-surface ring-1 ring-line hover:ring-fg/30"}`}>
      <div className="text-[13px] font-semibold">{title}</div>
      <div className="text-[11px] text-muted">{sub}</div>
    </motion.button>
  );
}
function Mini({ v, l }: { v: string; l: string }) {
  return (
    <div>
      <motion.div key={v} initial={{ y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="num text-[18px]">
        {v}
      </motion.div>
      <div className="text-[11px] text-muted">{l}</div>
    </div>
  );
}
function Note({ children }: { children: React.ReactNode }) {
  return <p className="rounded-xl bg-warn/15 px-3 py-2 text-[12px] text-warn">{children}</p>;
}

/** BMI 15–35 mapped across a 4-band bar with a sliding marker. */
export function BmiBar({ b, target }: { b: number; target?: number }) {
  const pos = (v: number) => `${Math.min(100, Math.max(0, ((v - 15) / 20) * 100))}%`;
  return (
    <div className="relative pt-1" aria-hidden>
      <div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
        <span className="bg-[#6ba6ff]" style={{ width: "17.5%" }} />
        <span className="bg-good" style={{ width: "32%" }} />
        <span className="bg-warn" style={{ width: "25.5%" }} />
        <span className="bg-accent" style={{ width: "25%" }} />
      </div>
      <motion.span className="absolute top-0 size-4 -translate-x-1/2 rounded-full border-[3px] border-bg bg-fg shadow" animate={{ left: pos(b) }} transition={{ type: "spring", stiffness: 260, damping: 26 }} />
      {target !== undefined && <motion.span className="absolute top-0 size-4 -translate-x-1/2 rounded-full border-[3px] border-bg bg-accent shadow" animate={{ left: pos(target) }} transition={{ type: "spring", stiffness: 260, damping: 26 }} />}
      <div className="mt-1.5 flex justify-between text-[10px] text-muted">
        <span>Kurang</span>
        <span>Normal</span>
        <span>Berlebih</span>
        <span>Obesitas</span>
      </div>
    </div>
  );
}
