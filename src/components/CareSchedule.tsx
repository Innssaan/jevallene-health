"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { isoDay, useToday } from "@/lib/dates";
import { CARE_PRESETS, dueIn, type CareItem } from "@/lib/glow";
import { useStore } from "@/lib/store";
import { I } from "./icons";
import { Btn, Card, CardHead, Chip, Field, Pill, Segmented, Sheet, Stepper } from "./ui";

export const everyLabel = (d: number) => (d % 30 === 0 ? `${d / 30} bulan` : d % 7 === 0 ? `${d / 7} minggu` : `${d} hari`);

/** Status text + tone for a care item; overdue first, never-logged counts as due. */
export function careStatus(c: CareItem, today: string): { text: string; tone: "warn" | "accent" | "good" | "neutral"; due: boolean } {
  const d = dueIn(c, today);
  if (d === null) return { text: "Belum dicatat", tone: "neutral", due: true };
  if (d < 0) return { text: `Telat ${-d} hari`, tone: "warn", due: true };
  if (d === 0) return { text: "Hari ini", tone: "accent", due: true };
  return { text: d === 1 ? "Besok" : `${d} hari lagi`, tone: d <= 3 ? "accent" : "good", due: false };
}

export function CareSchedule() {
  const { care, update, toast } = useStore();
  const now = useToday();
  const [edit, setEdit] = useState<Partial<CareItem> | null>(null);
  if (!now) return null;
  const today = isoDay(now);

  const sorted = [...care].sort((a, b) => (dueIn(a, today) ?? -1e9) - (dueIn(b, today) ?? -1e9));
  const have = new Set(care.map((c) => c.name.toLowerCase()));
  const ideas = CARE_PRESETS.filter((p) => !have.has(p.name.toLowerCase()));
  const done = (c: CareItem) => {
    update((s) => ({ care: s.care.map((x) => (x.id === c.id ? { ...x, last: isoDay(new Date()) } : x)) }));
    toast(`${c.name} dicatat, berikutnya ${everyLabel(c.every)} lagi`);
  };

  return (
    <Card className="scroll-mt-20 lg:col-span-2" id="rutin">
      <CardHead title="Jadwal perawatan" sub="Ganti, potong, maskeran: diingatkan saat waktunya" action={<Btn size="sm" variant="soft" onClick={() => setEdit({})}><I.plus width={14} height={14} /> Tambah</Btn>} />

      {sorted.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2">
          <AnimatePresence initial={false}>
            {sorted.map((c) => {
              const st = careStatus(c, today);
              return (
                <motion.li layout key={c.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className={`flex min-w-0 items-center gap-3 rounded-xl px-3 py-2.5 ${st.tone === "warn" ? "bg-warn/10 ring-1 ring-warn/40" : "bg-surface-2"}`}>
                  <button onClick={() => setEdit(c)} className="min-w-0 flex-1 text-left" aria-label={`Ubah ${c.name}`}>
                    <div className="truncate text-[13px] font-semibold">{c.name}</div>
                    <div className="flex items-center gap-1.5 text-[11px] text-muted">
                      tiap {everyLabel(c.every)} <Pill tone={st.tone}>{st.text}</Pill>
                    </div>
                  </button>
                  <motion.button whileTap={{ scale: 0.92 }} onClick={() => done(c)} className={`flex h-8 shrink-0 items-center gap-1 rounded-lg px-2.5 text-[12px] font-bold ${st.due ? "bg-accent text-white" : "bg-bg text-muted ring-1 ring-line"}`}>
                    <I.check width={13} height={13} /> Sudah
                  </motion.button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}

      {ideas.length > 0 && (
        <div className={sorted.length ? "mt-4" : ""}>
          <span className="mb-1.5 block text-[12px] font-medium text-muted">{sorted.length ? "Saran lain" : "Mulai dari yang umum:"}</span>
          <div className="flex flex-wrap gap-1.5">
            {ideas.map((p) => (
              <Chip key={p.name} onClick={() => setEdit({ name: p.name, every: p.every })}>
                + {p.name}
              </Chip>
            ))}
          </div>
        </div>
      )}

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Ubah jadwal" : "Jadwal baru"}>
        {edit && <CareForm key={edit.id ?? edit.name ?? "new"} init={edit} onClose={() => setEdit(null)} />}
      </Sheet>
    </Card>
  );
}

type Unit = "hari" | "minggu" | "bulan";
const MUL: Record<Unit, number> = { hari: 1, minggu: 7, bulan: 30 };

function CareForm({ init, onClose }: { init: Partial<CareItem>; onClose: () => void }) {
  const { update, toast } = useStore();
  const every0 = init.every ?? 30;
  const unit0: Unit = every0 % 30 === 0 ? "bulan" : every0 % 7 === 0 ? "minggu" : "hari";
  const [name, setName] = useState(init.name ?? "");
  const [unit, setUnit] = useState<Unit>(unit0);
  const [n, setN] = useState(every0 / MUL[unit0]);
  const [last, setLast] = useState(init.last ?? "");
  const tip = CARE_PRESETS.find((p) => p.name === name)?.tip;

  const save = () => {
    const item: CareItem = { id: init.id ?? crypto.randomUUID(), name: name.trim(), every: n * MUL[unit], last: last || undefined };
    update((s) => ({ care: init.id ? s.care.map((x) => (x.id === init.id ? item : x)) : [...s.care, item] }));
    toast(init.id ? "Jadwal diperbarui" : "Jadwal ditambahkan");
    onClose();
  };
  const remove = () => {
    update((s) => ({ care: s.care.filter((x) => x.id !== init.id) }));
    toast("Jadwal dihapus");
    onClose();
  };

  return (
    <div className="flex flex-col gap-3">
      <Field label="Nama" value={name} onChange={(e) => setName(e.target.value)} placeholder="mis. Ganti sikat gigi" />
      {tip && <p className="-mt-1 text-[12px] text-muted">{tip}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-[13px]">Setiap</span>
        <div className="flex items-center gap-2">
          <Stepper label="jumlah" value={n} onChange={setN} min={1} max={unit === "hari" ? 60 : 24} />
          <Segmented id="unit" label="Satuan" value={unit} onChange={setUnit} options={[{ value: "hari", label: "Hari" }, { value: "minggu", label: "Minggu" }, { value: "bulan", label: "Bulan" }]} />
        </div>
      </div>
      <Field label="Terakhir dilakukan (kosongkan kalau lupa)" type="date" value={last} onChange={(e) => setLast(e.target.value)} />
      <Btn size="lg" disabled={name.trim().length < 2} onClick={save}>
        Simpan
      </Btn>
      {init.id && (
        <Btn variant="ghost" onClick={remove}>
          <I.trash width={14} height={14} /> Hapus jadwal
        </Btn>
      )}
    </div>
  );
}
