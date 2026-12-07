"use client";

import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import type { View } from "@/components/BenchPress3D";
import { I } from "@/components/icons";
import { Card, Pill, Segmented, Stagger, Switch } from "@/components/ui";

const BenchPress3D = dynamic(() => import("@/components/BenchPress3D"), {
  ssr: false,
  loading: () => (
    <div className="grid h-full place-items-center text-sm text-muted">
      <motion.span animate={{ opacity: [0.4, 1, 0.4] }} transition={{ repeat: Infinity, duration: 1.4 }}>Memuat model 3D…</motion.span>
    </div>
  ),
});

const STEPS = [
  { k: "top", t: "Posisi awal", d: "Berbaring, mata tepat di bawah bar. Tulang belikat ditarik ke belakang-bawah, kaki menapak rata." },
  { k: "down", t: "Turunkan (2 detik)", d: "Turunkan bar terkontrol ke dada bawah. Siku ±45° dari badan. Tarik napas." },
  { k: "bottom", t: "Jeda singkat", d: "Bar menyentuh dada tanpa memantul. Tahan napas, perut kencang." },
  { k: "up", t: "Dorong", d: "Dorong bar naik sedikit ke arah wajah sampai lengan hampir lurus. Buang napas." },
] as const;

export default function Tutorial() {
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState("1");
  const [view, setView] = useState<View>("side");
  const [highlight, setHighlight] = useState(true);
  const [phase, setPhase] = useState<string>("top");
  const [reps, setReps] = useState(0);

  return (
    <>
      <p className="mb-3 text-[13px] text-muted">
        <Link href="/workout" className="text-accent-ink hover:underline">Workout</Link> / Exercise Library / Bench Press
      </p>
      <Stagger className="grid gap-3 lg:grid-cols-[1.35fr_1fr]">
        <Card hover={false} className="flex flex-col overflow-hidden !p-0">
          <div className="relative h-[460px] lg:h-[560px]">
            <BenchPress3D
              playing={playing}
              speed={Number(speed)}
              view={view}
              highlight={highlight}
              onPhase={(p) => {
                setPhase(p);
                if (p === "top") setReps((r) => r + 1);
              }}
            />
            <div className="absolute left-4 top-4">
              <Segmented id="view" label="Sudut pandang" value={view} onChange={setView} options={[{ value: "front", label: "Depan" }, { value: "side", label: "Samping" }, { value: "top", label: "Atas" }]} />
            </div>
            <div className="absolute right-4 top-4 flex flex-col items-end gap-2">
              <span className="hidden rounded-lg bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur sm:inline">Seret untuk memutar · scroll untuk zoom</span>
              <span className="rounded-lg bg-black/60 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">Rep <span className="num text-sm">{Math.max(0, reps - 1)}</span></span>
            </div>
            <AnimatePresence mode="wait">
              <motion.div
                key={phase}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                className="display absolute bottom-4 left-4 rounded-xl bg-accent px-4 py-2 text-3xl text-white"
              >
                {{ top: "Kunci", down: "Turunkan · tarik napas", bottom: "Jeda", up: "Dorong · buang napas" }[phase]}
              </motion.div>
            </AnimatePresence>
          </div>
          <div className="flex flex-wrap items-center gap-3 border-t border-line p-4">
            <motion.button whileTap={{ scale: 0.88 }} onClick={() => setPlaying(!playing)} aria-label={playing ? "Jeda animasi" : "Putar animasi"} className="grid size-12 place-items-center rounded-full bg-accent text-white">
              {playing ? <I.pause /> : <I.play />}
            </motion.button>
            <Segmented id="speed" label="Kecepatan" value={speed} onChange={setSpeed} options={[{ value: "0.25", label: "0,25×" }, { value: "0.5", label: "0,5×" }, { value: "1", label: "1×" }]} />
            <label className="ml-auto flex items-center gap-2.5 text-sm font-semibold">
              Sorot otot
              <Switch on={highlight} onChange={setHighlight} label="Sorot otot yang bekerja" />
            </label>
          </div>
        </Card>

        <Card hover={false} className="flex flex-col gap-4">
          <div>
            <h1 className="display text-[32px]">Bench Press</h1>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Pill tone="accent">Dada · utama</Pill>
              <Pill>Trisep</Pill>
              <Pill>Bahu depan</Pill>
              <Pill>Barbell + bench</Pill>
            </div>
          </div>
          <ol className="flex flex-col gap-2">
            {STEPS.map((s, i) => {
              const on = s.k === phase;
              return (
                <motion.li key={s.k} animate={{ backgroundColor: on ? "color-mix(in srgb, var(--accent) 16%, transparent)" : "rgba(0,0,0,0)" }} className="flex gap-3 rounded-xl p-3">
                  <motion.span animate={{ scale: on ? 1.15 : 1, backgroundColor: on ? "var(--accent)" : "var(--surface-2)" }} className={`num grid size-8 shrink-0 place-items-center rounded-lg text-base ${on ? "text-white" : ""}`}>
                    {i + 1}
                  </motion.span>
                  <div>
                    <div className="text-sm font-bold">{s.t}</div>
                    <div className="text-[13px] leading-relaxed text-muted">{s.d}</div>
                  </div>
                </motion.li>
              );
            })}
          </ol>
          <div>
            <h2 className="mb-2 text-sm font-bold">Kesalahan umum</h2>
            <ul className="flex flex-col gap-1.5 text-[13px] text-muted">
              <li>· Pinggul terangkat dari bangku</li>
              <li>· Bar memantul di dada</li>
              <li>· Siku terbuka 90° (beban pindah ke bahu)</li>
            </ul>
          </div>
          <div className="rounded-xl border border-accent/40 bg-accent/10 p-3.5">
            <div className="text-sm font-bold text-accent-ink">Catatan keamanan</div>
            <p className="text-[13px] leading-relaxed">Gunakan spotter atau safety bar untuk beban berat. Hentikan bila terasa nyeri tajam di bahu.</p>
          </div>
          <Link href="/workout" className="mt-auto flex h-12 items-center justify-center rounded-xl bg-accent text-sm font-extrabold uppercase tracking-wide text-white">
            Kembali ke sesi
          </Link>
        </Card>
      </Stagger>
    </>
  );
}
