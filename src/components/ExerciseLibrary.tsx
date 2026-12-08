"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { epley, fmt } from "@/lib/calc";
import { EXERCISES, type Exercise } from "@/lib/data";
import type { WorkoutLog } from "@/lib/program";
import { bests } from "@/lib/program";
import { I } from "./icons";
import { Btn, Chip, Sheet } from "./ui";

const GROUPS = ["Semua", "Dada", "Punggung", "Bahu", "Lengan", "Kaki", "Core", "Full Body"];
const HOME = ["Tanpa alat", "Dumbbell", "Kettlebell"];

/** Searchable exercise list; the open exercise is controlled by the page so `?ex=` deep links work. */
export function ExerciseLibrary({ openId, setOpen, history }: { openId: string | null; setOpen: (id: string | null) => void; history: WorkoutLog[] }) {
  const [g, setG] = useState("Semua");
  const [q, setQ] = useState("");
  const [home, setHome] = useState(false);
  const list = EXERCISES.filter(
    (e) =>
      (g === "Semua" || e.group === g) &&
      `${e.name} ${e.primary} ${e.secondary.join(" ")}`.toLowerCase().includes(q.toLowerCase()) &&
      (!home || HOME.includes(e.equip)),
  );
  const best = bests(history);
  const open = EXERCISES.find((e) => e.id === openId);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-48">
          <span className="sr-only">Cari latihan</span>
          <I.search width={15} height={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Cari di ${EXERCISES.length} latihan…`} className="h-10 w-full rounded-xl border border-line bg-bg pl-9 pr-3 text-[14px]" />
        </label>
        <Chip active={home} onClick={() => setHome(!home)}>Bisa di rumah</Chip>
      </div>
      <div className="no-scrollbar -mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4">
        {GROUPS.map((x) => (
          <Chip key={x} active={g === x} onClick={() => setG(x)}>
            {x}
          </Chip>
        ))}
      </div>
      <motion.ul layout className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {list.map((e) => (
            <motion.li key={e.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}>
              <button onClick={() => setOpen(e.id)} className="group flex w-full items-center gap-3 rounded-xl bg-surface-2 p-2 text-left transition-colors hover:bg-line">
                <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-bg">
                  <MuscleGlyph group={e.group} className="h-10" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] font-semibold">{e.name}</span>
                  <span className="block truncate text-[12px] text-muted">
                    {e.equip} · {e.scheme}
                    {best[e.id] && <span className="text-accent-ink"> · 1RM {fmt(best[e.id].e1rm)} kg</span>}
                  </span>
                </span>
                {e.has3d && <span className="rounded-md bg-accent/15 px-1.5 py-0.5 text-[10px] font-bold text-accent-ink">3D</span>}
              </button>
            </motion.li>
          ))}
        </AnimatePresence>
      </motion.ul>
      {list.length === 0 && <p className="py-6 text-center text-[13px] text-muted">Tidak ada latihan yang cocok.</p>}
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.name ?? ""}>
        {open && <ExerciseDetail e={open} best={best[open.id]?.e1rm} />}
      </Sheet>
    </div>
  );
}

function ExerciseDetail({ e, best }: { e: Exercise; best?: number }) {
  const [w, setW] = useState("60");
  const [r, setR] = useState("8");
  const kg = Number(w.replace(",", "."));
  const reps = Number(r);
  const valid = kg > 0 && kg <= 500 && reps >= 1 && reps <= 15;
  const orm = valid ? epley(kg, reps) : 0;
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-[88px_1fr] items-center gap-3 rounded-xl bg-surface-2 p-3">
        <MuscleGlyph group={e.group} className="h-24" />
        <dl className="grid gap-1.5 text-[13px]">
          <div><dt className="text-[11px] text-muted">Otot utama</dt><dd className="font-semibold">{e.primary}{e.secondary.length > 0 && <span className="font-normal text-muted"> + {e.secondary.join(", ")}</span>}</dd></div>
          <div><dt className="text-[11px] text-muted">Alat · level · skema</dt><dd>{e.equip} · {e.level} · <b>{e.scheme}</b></dd></div>
          {best && <div><dt className="text-[11px] text-muted">1RM terbaikmu</dt><dd className="font-semibold text-accent-ink">{fmt(best, 1)} kg</dd></div>}
        </dl>
      </div>
      <ol className="flex flex-col gap-1.5">
        {e.cues.map((c, i) => (
          <motion.li key={c} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.08 + i * 0.06 }} className="flex gap-2.5 text-[14px]">
            <span className="num grid size-5 shrink-0 place-items-center rounded-full bg-accent text-[11px] text-white">{i + 1}</span>
            {c}
          </motion.li>
        ))}
      </ol>
      <div className="rounded-xl border border-line p-3">
        <p className="mb-2 text-[12px] font-semibold text-muted">Hitung 1RM</p>
        <div className="flex items-end gap-2">
          <label className="text-[11px] text-muted">kg<input inputMode="decimal" value={w} onChange={(x) => setW(x.target.value)} className="mt-1 block h-9 w-20 rounded-lg border border-line bg-bg px-2 text-[14px] text-fg" /></label>
          <label className="text-[11px] text-muted">reps<input inputMode="numeric" value={r} onChange={(x) => setR(x.target.value)} className="mt-1 block h-9 w-16 rounded-lg border border-line bg-bg px-2 text-[14px] text-fg" /></label>
          <div className="ml-auto text-right">
            <div className="num text-[22px]">{valid ? `${fmt(orm, 1)} kg` : "–"}</div>
            <div className="text-[11px] text-muted">{valid ? `80% = ${fmt(orm * 0.8, 1)} kg` : "1–15 repetisi"}</div>
          </div>
        </div>
      </div>
      {e.has3d && (
        <Link href="/workout/tutorial">
          <Btn variant="soft" className="w-full"><I.rotate width={15} height={15} /> Tutorial 3D</Btn>
        </Link>
      )}
    </div>
  );
}

/** Front-body silhouette with the worked muscle group lit. */
export function MuscleGlyph({ group, className = "h-24" }: { group: string; className?: string }) {
  const lit = (g: string[]) => (g.includes(group) || group === "Full Body" ? "var(--accent)" : "var(--line)");
  return (
    <svg viewBox="0 0 80 110" className={`${className} transition-transform duration-300 group-hover:scale-110`} aria-hidden>
      <circle cx="40" cy="12" r="8" fill="var(--line)" />
      <path d="M26 24h28l4 4-4 4H26l-4-4z" fill={lit(["Bahu"])} />
      <path d="M28 32h24v14H28z" fill={lit(["Dada"])} />
      <path d="M30 47h20v18H30z" fill={lit(["Core", "Punggung"])} />
      <path d="M18 30l6-2 2 22-6 2z M62 30l-6-2-2 22 6 2z" fill={lit(["Lengan"])} />
      <path d="M30 66h9l-1 34h-7z M41 66h9l-1 34h-7z" fill={lit(["Kaki"])} />
    </svg>
  );
}
