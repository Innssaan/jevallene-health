"use client";

import { motion } from "motion/react";
import { useState } from "react";
import { GlowArt } from "@/components/Art";
import { CareSchedule } from "@/components/CareSchedule";
import { GlowSheet } from "@/components/GlowSetup";
import { I } from "@/components/icons";
import { ProgressPhotos } from "@/components/ProgressPhotos";
import { Btn, Card, CardHead, Chip, Empty, Field, PageTitle, Pill, Sheet, Stagger, Stepper } from "@/components/ui";
import { WEEKDAYS } from "@/lib/data";
import { addDays, fmtDate, isoDay, parseDay, useToday, weekdayIdx } from "@/lib/dates";
import { CONCERNS, CONFLICTS, SKIN, STEP_LABEL, expiry, nightPlan, routine, type Product, type RStep, type StepId } from "@/lib/glow";
import { useStore } from "@/lib/store";

const NIGHT = { retinoid: ["Retinoid", "bg-accent text-white", "Retin"], eksfoliasi: ["Eksfoliasi", "bg-warn/20 text-warn", "Eksfo"], pulih: ["Pulih", "bg-surface-2 text-muted", "Pulih"] } as const;

export default function Skin() {
  const { glow, glowToday, glowLog, toggleGlow, products, update, toast } = useStore();
  const now = useToday();
  const [edit, setEdit] = useState(false);
  const [adding, setAdding] = useState(false);
  if (!now) return null;

  const wd = weekdayIdx(now);
  const r = routine(glow, wd);
  const nights = nightPlan(glow);
  const last7 = Array.from({ length: 7 }, (_, i) => isoDay(addDays(now, i - 6)));
  const full = last7.filter((d) => ["am", "pm"].every((k) => glowLog[d]?.includes(k))).length;
  const skinLabel = SKIN.find((x) => x.v === glow.skin)?.l;
  const today = isoDay(now);

  return (
    <>
      <PageTitle title="Kulit" sub={glow.setup ? `Kulit ${skinLabel?.toLowerCase()}${glow.concerns.length ? ` · ${glow.concerns.map((c) => CONCERNS.find((x) => x.v === c)?.l.toLowerCase()).join(", ")}` : ""}` : "Rutinitas skincare harian"}>
        {glow.setup && (
          <Btn variant="soft" size="sm" onClick={() => setEdit(true)}>
            <I.edit width={14} height={14} /> Ubah profil
          </Btn>
        )}
      </PageTitle>

      {!glow.setup ? (
        <Card>
          <Empty art={<GlowArt />} title="Atur profil glow up dulu" text="Jenis kulit dan fokus perawatan menentukan rutinitas pagi dan malammu." action={<Btn onClick={() => setEdit(true)}>Atur sekarang</Btn>} />
        </Card>
      ) : (
        <Stagger className="grid gap-3 lg:grid-cols-2">
          <RoutineCard title="Pagi" steps={r.am} done={glowToday.includes("am")} onToggle={() => toggleGlow("am")} />
          <RoutineCard title="Malam" steps={r.pm} done={glowToday.includes("pm")} onToggle={() => toggleGlow("pm")} tag={<Pill tone={r.night === "pulih" ? "neutral" : "accent"}>Malam {NIGHT[r.night][0].toLowerCase()}</Pill>} />

          <Card>
            <CardHead title="Jadwal malam" sub="Bahan aktif bergantian, tidak pernah di malam yang sama" />
            <div className="grid grid-cols-7 gap-1 text-center">
              {nights.map((n, i) => (
                <div key={i} title={NIGHT[n][0]} className={`min-w-0 rounded-xl py-2 ${NIGHT[n][1]} ${i === wd ? "ring-2 ring-fg/60" : ""}`}>
                  <div className="text-[10px] opacity-80">{WEEKDAYS[i]}</div>
                  <div className="truncate px-0.5 text-[10px] font-semibold">
                    <span className="sm:hidden">{NIGHT[n][2]}</span>
                    <span className="hidden sm:inline">{NIGHT[n][0]}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between gap-3">
              <span className="text-[12px] text-muted">7 hari terakhir pagi + malam lengkap</span>
              <span className="num text-[16px]">{full}/7</span>
            </div>
            <div className="mt-1.5 flex gap-1" aria-hidden>
              {last7.map((d) => {
                const n = glowLog[d]?.filter((k) => k === "am" || k === "pm").length ?? 0;
                return <span key={d} className={`h-1.5 flex-1 rounded-full ${n === 2 ? "bg-accent" : n === 1 ? "bg-accent/40" : "bg-surface-2"} ${d === today ? "ring-1 ring-fg/50" : ""}`} />;
              })}
            </div>
          </Card>

          <Card>
            <CardHead title="Produkku" sub="Catat merek yang kamu pakai" action={<Btn size="sm" variant="soft" onClick={() => setAdding(true)}><I.plus width={14} height={14} /> Tambah</Btn>} />
            {products.length === 0 ? (
              <p className="py-3 text-center text-[13px] text-muted">Belum ada produk. Tambah supaya tahu kapan harus diganti.</p>
            ) : (
              <ul className="divide-y divide-line">
                {products.map((p) => {
                  const exp = expiry(p);
                  const late = exp && exp < today;
                  return (
                    <li key={p.id} className="flex items-center gap-3 py-2">
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-[13px] font-semibold">{p.name}</div>
                        <div className="truncate text-[11px] text-muted">
                          {STEP_LABEL[p.step]}
                          {p.brand && ` · ${p.brand}`}
                          {exp && ` · habiskan sebelum ${fmtDate(parseDay(exp), { day: "numeric", month: "short", year: "2-digit" })}`}
                        </div>
                      </div>
                      {late && <Pill tone="warn">Kedaluwarsa</Pill>}
                      <button onClick={() => { update((s) => ({ products: s.products.filter((x) => x.id !== p.id) })); toast("Produk dihapus"); }} aria-label={`Hapus ${p.name}`} className="grid size-8 place-items-center rounded-lg text-muted hover:text-fg">
                        <I.trash width={15} height={15} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          <Card>
            <CardHead title="Jangan dicampur" />
            <ul className="flex flex-col gap-2">
              {CONFLICTS.map(([a, b, why]) => (
                <li key={a + b} className="rounded-xl bg-surface-2 px-3 py-2">
                  <div className="text-[13px] font-semibold">
                    {a} <span className="text-accent-ink">×</span> {b}
                  </div>
                  <div className="text-[12px] text-muted">{why}</div>
                </li>
              ))}
            </ul>
          </Card>

          <CareSchedule />

          <div className="lg:col-span-2">
            <ProgressPhotos face />
          </div>
        </Stagger>
      )}

      <p className="mt-4 text-[12px] text-muted">
        Panduan umum berbasis bahan, bukan diagnosis. Coba produk baru di area kecil dulu (patch test 24 jam). Untuk jerawat parah, iritasi yang tidak hilang, atau kondisi kulit lain, konsultasikan ke dokter kulit (Sp.DVE).
      </p>

      {edit && <GlowSheet open onClose={() => setEdit(false)} />}
      <AddProduct open={adding} onClose={() => setAdding(false)} />
    </>
  );
}

function RoutineCard({ title, steps, done, onToggle, tag }: { title: string; steps: RStep[]; done: boolean; onToggle: () => void; tag?: React.ReactNode }) {
  return (
    <Card>
      <CardHead title={title} action={tag} />
      <ol className="flex flex-col gap-2.5">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-3">
            <span className="num grid size-6 shrink-0 place-items-center rounded-full bg-surface-2 text-[11px]">{i + 1}</span>
            <div className="min-w-0">
              <div className="text-[13px] font-semibold">{s.title}</div>
              <div className="text-[12px] text-muted">{s.what}</div>
              {s.why && <div className="mt-0.5 text-[11px] text-accent-ink">{s.why}</div>}
            </div>
          </li>
        ))}
      </ol>
      <motion.button whileTap={{ scale: 0.97 }} onClick={onToggle} aria-pressed={done} className={`mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[13px] font-bold transition-colors ${done ? "bg-good/15 text-good" : "bg-accent text-white"}`}>
        {done ? (
          <>
            <I.check width={16} height={16} /> Rutinitas {title.toLowerCase()} selesai
          </>
        ) : (
          `Tandai ${title.toLowerCase()} selesai`
        )}
      </motion.button>
    </Card>
  );
}

const STEPS = Object.keys(STEP_LABEL) as StepId[];

function AddProduct({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { update, toast } = useStore();
  const [p, setP] = useState<Omit<Product, "id">>({ name: "", brand: "", step: "serum", opened: "", pao: 12 });
  const ok = p.name.trim().length > 1;
  const save = () => {
    update((s) => ({ products: [...s.products, { ...p, id: crypto.randomUUID(), name: p.name.trim(), brand: p.brand.trim(), opened: p.opened || undefined }] }));
    toast("Produk ditambahkan");
    setP({ name: "", brand: "", step: "serum", opened: "", pao: 12 });
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Tambah produk">
      <div className="flex flex-col gap-3">
        <Field label="Nama produk" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} placeholder="mis. Niacinamide 5% serum" />
        <Field label="Merek (opsional)" value={p.brand} onChange={(e) => setP({ ...p, brand: e.target.value })} />
        <div>
          <span className="mb-1.5 block text-[12px] font-medium text-muted">Langkah</span>
          <div className="flex flex-wrap gap-1.5">
            {STEPS.map((s) => (
              <Chip key={s} active={p.step === s} onClick={() => setP({ ...p, step: s })}>
                {STEP_LABEL[s]}
              </Chip>
            ))}
          </div>
        </div>
        <Field label="Tanggal dibuka (opsional)" type="date" value={p.opened} onChange={(e) => setP({ ...p, opened: e.target.value })} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-[13px]">
            Masa pakai setelah dibuka
            <span className="block text-[11px] text-muted">lihat ikon toples &quot;12M&quot; di kemasan</span>
          </span>
          <Stepper label="bulan" value={p.pao ?? 12} onChange={(v) => setP({ ...p, pao: v })} min={1} max={36} unit="bln" />
        </div>
        <Btn size="lg" disabled={!ok} onClick={save}>
          Simpan
        </Btn>
      </div>
    </Sheet>
  );
}
