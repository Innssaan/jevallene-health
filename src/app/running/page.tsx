"use client";

import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { Btn, Card, CardHead, CountUp, LineChart, PageTitle, Pill, Stagger } from "@/components/ui";
import { clock, fmt, pace } from "@/lib/calc";
import { PACE_8W, ROUTE, RUN_HISTORY } from "@/lib/data";
import { addDays, shortDay, useToday } from "@/lib/dates";
import { useStore } from "@/lib/store";

const RunMap = dynamic(() => import("@/components/RunMap"), { ssr: false, loading: () => <div className="h-full animate-pulse bg-surface-2" /> });

export default function Running() {
  const { t, settings, toast } = useStore();
  const now = useToday();
  const [manual, setManual] = useState(false);
  const [history, setHistory] = useState(RUN_HISTORY);
  const last = history[0].splits ? history[0] : RUN_HISTORY[0];
  const maxSplit = Math.max(...last.splits!.slice(0, 5));
  const minSplit = Math.min(...last.splits!.slice(0, 5));

  return (
    <>
      <PageTitle title={t("runningCenter")} sub="GPS tracker, program lari, dan analisis performa">
        <Btn variant="ghost" onClick={() => setManual(true)}>Catat manual</Btn>
        <Link href="/running/live"><Btn><I.play width={14} height={14} /> {t("startRun")}</Btn></Link>
      </PageTitle>

      <Stagger className="flex flex-col gap-3">
        <div className="grid gap-3 lg:grid-cols-[2fr_1fr]">
          <Card hover={false} className="overflow-hidden !p-0">
            <div className="relative h-[340px]">
              <RunMap route={ROUTE} dark={settings.theme === "dark"} />
              <span className="absolute left-3 top-3 z-[500] rounded-lg bg-bg/85 px-2.5 py-1.5 text-xs font-bold backdrop-blur">{now ? shortDay(addDays(now, -last.ago)) : ""} · 06:12 · Lapangan Monas</span>
              <span className="absolute right-3 top-3 z-[500] rounded-lg bg-bg/85 px-2.5 py-1.5 text-xs font-semibold backdrop-blur"><I.lock width={12} height={12} className="mr-1 inline" />Lokasi privat</span>
            </div>
            <div className="grid grid-cols-3 gap-px bg-line sm:grid-cols-6">
              {[
                { v: <CountUp value={last.km} decimals={2} className="text-3xl" />, l: "km" },
                { v: <span className="num text-3xl">{clock(last.sec)}</span>, l: "durasi" },
                { v: <span className="num text-3xl">{pace(last.sec / last.km)}</span>, l: "pace /km" },
                { v: <CountUp value={(last.km / last.sec) * 3600} decimals={1} className="text-3xl" />, l: "km/jam" },
                { v: <CountUp value={Math.round(last.km * 72.4 * 0.98)} className="text-3xl" />, l: "kkal (estimasi)" },
                { v: <span className="num text-3xl">+{last.elev} m</span>, l: "elevasi" },
              ].map((s) => (
                <div key={s.l} className="bg-surface p-4">{s.v}<div className="text-xs text-muted">{s.l}</div></div>
              ))}
            </div>
            <div className="p-4">
              <h3 className="mb-3 text-sm font-bold">Split per km</h3>
              <div className="flex flex-col gap-2">
                {last.splits!.slice(0, 5).map((s, i) => {
                  const fast = s === minSplit;
                  return (
                    <div key={i} className="flex items-center gap-3 text-[13px]">
                      <span className="w-10 text-muted">km {i + 1}</span>
                      <div className="h-3 flex-1 overflow-hidden rounded-full bg-surface-2">
                        <motion.div
                          className="h-full rounded-full"
                          style={{ background: fast ? "var(--accent)" : "var(--muted)", originX: 0, width: `${(minSplit / s) * 100}%` }}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: 1 }}
                          transition={{ delay: 0.3 + i * 0.1, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                        />
                      </div>
                      <span className="num w-12 text-right text-base">{pace(s)}</span>
                      {fast && <Pill tone="accent">Tercepat</Pill>}
                      {s === maxSplit && <Pill>Terlambat</Pill>}
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>

          <div className="flex flex-col gap-3">
            <Card>
              <CardHead title="Program Lari" action={<Pill tone="accent">Minggu 4 / 10</Pill>} />
              <p className="mb-3 text-sm text-muted">Menuju 10K di bawah 55 menit</p>
              <div className="flex flex-col gap-2 text-[13px]">
                {[
                  { d: "Rab", w: "Easy run 5 km", p: "6:00" },
                  { d: "Jum", w: "Interval 6 × 400 m", p: "4:50" },
                  { d: "Min", w: "Long run 8 km", p: "6:10" },
                ].map((x, i) => (
                  <motion.div key={x.d} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 + i * 0.08 }} className="flex justify-between rounded-[10px] bg-surface-2 px-3 py-3">
                    <span><b>{x.d}</b> · {x.w}</span>
                    <span className="text-muted">pace {x.p}</span>
                  </motion.div>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted">Tersinkron otomatis ke Jadwal.</p>
            </Card>
            <Card>
              <CardHead title="Personal Records" />
              <div className="grid grid-cols-2 gap-2">
                {[["1 km", "4:38"], ["5 km", "26:54"], ["10 km", "58:20"], ["Terjauh", "12,1 km"]].map(([l, v]) => (
                  <div key={l} className="rounded-xl bg-surface-2 p-3">
                    <div className="text-xs text-muted">{l}</div>
                    <div className="num text-2xl">{v}</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>

        <div className="grid gap-3 lg:grid-cols-2">
          <Card>
            <CardHead title="Pace rata-rata · 8 minggu" action={<Pill tone="good">−24 dtk/km</Pill>} />
            <LineChart data={PACE_8W} invert labels={["M1", "", "", "M4", "", "", "", "M8"]} ariaLabel="Pace membaik dari 6:06 ke 5:42 per km" format={(v) => `${pace(v)} /km`} />
          </Card>
          <Card>
            <CardHead title="Riwayat Aktivitas" />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[420px] text-[13px]">
                <thead>
                  <tr className="text-left text-xs text-muted">
                    {["Tanggal", "Jenis", "Jarak", "Pace", "Sumber"].map((h) => <th key={h} className="px-1.5 py-2 font-semibold">{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  <AnimatePresence initial={false}>
                    {history.map((r) => (
                      <motion.tr key={r.ago + r.kind + r.km} initial={{ opacity: 0, backgroundColor: "color-mix(in srgb, var(--accent) 25%, transparent)" }} animate={{ opacity: 1, backgroundColor: "rgba(0,0,0,0)" }} transition={{ duration: 1.2 }} className="border-t border-line">
                        <td className="px-1.5 py-2.5">{r.ago === 0 ? "Hari ini" : now ? shortDay(addDays(now, -r.ago)) : ""}</td>
                        <td className="px-1.5 py-2.5">{r.kind}</td>
                        <td className="px-1.5 py-2.5 font-bold">{fmt(r.km, 1)} km</td>
                        <td className="px-1.5 py-2.5">{pace(r.sec / r.km)}</td>
                        <td className="px-1.5 py-2.5 text-muted">{r.src}</td>
                      </motion.tr>
                    ))}
                  </AnimatePresence>
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </Stagger>

      <AnimatePresence>
        {manual && (
          <ManualDrawer
            onClose={() => setManual(false)}
            onSave={(km, min, kind) => {
              setHistory([{ ago: 0, kind, km, sec: min * 60, elev: 0, src: "Manual" }, ...history]);
              setManual(false);
              toast(`Lari ${fmt(km, 1)} km tersimpan`);
            }}
          />
        )}
      </AnimatePresence>
    </>
  );
}

function ManualDrawer({ onClose, onSave }: { onClose: () => void; onSave: (km: number, min: number, kind: string) => void }) {
  const [km, setKm] = useState("5");
  const [min, setMin] = useState("30");
  const [kind, setKind] = useState("Treadmill");
  const kmN = Number(km.replace(",", "."));
  const minN = Number(min.replace(",", "."));
  const valid = kmN > 0 && kmN < 200 && minN > 0 && minN < 1440;
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm" />
      <motion.aside
        role="dialog"
        aria-modal="true"
        aria-label="Catat lari manual"
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 380, damping: 38 }}
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col gap-3 border-l border-line bg-surface p-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="display text-3xl">Catat lari manual</h2>
          <button onClick={onClose} aria-label="Tutup" className="grid size-11 place-items-center rounded-xl border border-line"><I.x /></button>
        </div>
        <p className="text-sm text-muted">Untuk treadmill atau lari tanpa GPS.</p>
        <label className="text-sm font-semibold">Jenis
          <select value={kind} onChange={(e) => setKind(e.target.value)} className="mt-1.5 h-12 w-full rounded-xl border border-line bg-bg px-3">
            {["Treadmill", "Easy", "Tempo", "Interval", "Long run"].map((k) => <option key={k}>{k}</option>)}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold">Jarak (km)<input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} className="mt-1.5 h-12 w-full rounded-xl border border-line bg-bg px-3" /></label>
          <label className="text-sm font-semibold">Durasi (menit)<input inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} className="mt-1.5 h-12 w-full rounded-xl border border-line bg-bg px-3" /></label>
        </div>
        <div className="rounded-xl bg-surface-2 p-4 text-sm">Pace: <span className="num text-2xl">{valid ? pace((minN * 60) / kmN) : "–"}</span> /km</div>
        {!valid && <p className="text-sm font-semibold text-accent-ink">Isi jarak dan durasi yang masuk akal.</p>}
        <Btn disabled={!valid} onClick={() => onSave(kmN, minN, kind)} className="mt-auto h-12 disabled:opacity-40">Simpan</Btn>
      </motion.aside>
    </>
  );
}
