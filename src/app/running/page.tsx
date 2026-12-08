"use client";

import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { RouteArt } from "@/components/Art";
import { I } from "@/components/icons";
import { Btn, Card, CardHead, Empty, Field, LineChart, PageTitle, Sheet, Stagger, Stat } from "@/components/ui";
import { clock, fmt, pace } from "@/lib/calc";
import { fmtDate, isoDay, mondayOf, parseDay, shortDay, useToday } from "@/lib/dates";
import { useStore, type RunLog } from "@/lib/store";

const RunMap = dynamic(() => import("@/components/RunMap"), { ssr: false, loading: () => <div className="h-full animate-pulse bg-surface-2" /> });

export default function Running() {
  const { runs, settings, update, toast } = useStore();
  const now = useToday();
  const [manual, setManual] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  const list = [...runs].sort((a, b) => b.date.localeCompare(a.date));
  const last = list[0];
  const shown = list.find((r) => r.id === open) ?? list.find((r) => r.route && r.route.length > 1);
  const monday = now ? isoDay(mondayOf(now)) : "";
  const weekKm = runs.filter((r) => r.date >= monday).reduce((a, r) => a + r.km, 0);
  const best = runs.filter((r) => r.km >= 1).reduce<RunLog | null>((b, r) => (!b || r.sec / r.km < b.sec / b.km ? r : b), null);
  const trend = [...runs].sort((a, b) => a.date.localeCompare(b.date)).slice(-12);

  const remove = (id: string) => {
    if (!confirm("Hapus lari ini?")) return;
    update((s) => ({ runs: s.runs.filter((r) => r.id !== id) }));
    setOpen(null);
    toast("Lari dihapus");
  };

  return (
    <>
      <PageTitle title="Lari" sub={runs.length ? `${runs.length} lari tercatat` : "Lacak lari dengan GPS atau catat manual"}>
        <Btn variant="ghost" onClick={() => setManual(true)}>Catat manual</Btn>
        <Link href="/running/live">
          <Btn><I.play width={14} height={14} /> Mulai lari</Btn>
        </Link>
      </PageTitle>

      {!runs.length ? (
        <Card>
          <Empty
            art={<RouteArt />}
            title="Belum ada lari"
            text="Mulai lari dengan GPS: jarak, pace, dan rute tercatat otomatis. Lari di treadmill? Catat manual."
            action={
              <Link href="/running/live">
                <Btn><I.play width={14} height={14} /> Lari pertama</Btn>
              </Link>
            }
          />
        </Card>
      ) : (
        <Stagger className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
          <Card className="overflow-hidden !p-0">
            {shown?.route && shown.route.length > 1 ? (
              <div className="relative h-64 sm:h-80">
                <RunMap key={shown.id} route={shown.route} dark={settings.theme === "dark"} interactive={false} />
                <span className="absolute left-3 top-3 z-[500] rounded-lg bg-bg/85 px-2.5 py-1 text-[12px] font-semibold backdrop-blur">
                  {fmtDate(parseDay(shown.date), { weekday: "short", day: "numeric", month: "short" })} · {fmt(shown.km, 2)} km
                </span>
              </div>
            ) : (
              <div className="grid h-40 place-items-center bg-surface-2">
                <div className="h-24 w-32"><RouteArt /></div>
              </div>
            )}
            <div className="grid grid-cols-3 gap-3 p-4">
              <Stat value={weekKm} decimals={1} unit="km" label="minggu ini" />
              <div className="min-w-0">
                <div className="num text-[22px] leading-none">{best ? pace(best.sec / best.km) : "–"}</div>
                <div className="mt-1 text-[12px] text-muted">pace terbaik</div>
              </div>
              <Stat value={runs.reduce((a, r) => a + r.km, 0)} decimals={1} unit="km" label="total" />
            </div>
            {trend.length > 1 && (
              <div className="border-t border-line px-4 pb-3 pt-3">
                <p className="mb-1 text-[12px] text-muted">Pace 12 lari terakhir (makin rendah makin cepat)</p>
                <LineChart data={trend.map((r) => -(r.sec / r.km))} height={80} format={(v) => `${pace(-v)} /km`} labels={trend.map((r, i) => (i === 0 || i === trend.length - 1 ? fmtDate(parseDay(r.date), { day: "numeric", month: "short" }) : ""))} ariaLabel="Tren pace" />
              </div>
            )}
          </Card>

          <Card>
            <CardHead title="Riwayat" sub={last ? `Terakhir ${shortDay(parseDay(last.date))}` : undefined} />
            <ul className="flex flex-col gap-1">
              <AnimatePresence initial={false}>
                {list.map((r) => (
                  <motion.li key={r.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }}>
                    <div className={`flex items-center gap-3 rounded-xl p-2 ${shown?.id === r.id ? "bg-surface-2" : ""}`}>
                      <button onClick={() => setOpen(r.id)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                        <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent/12 text-accent-ink">
                          {r.src === "gps" ? <I.run width={16} height={16} /> : <I.edit width={15} height={15} />}
                        </span>
                        <span className="min-w-0">
                          <span className="block text-[14px] font-medium">{fmt(r.km, 2)} km · {clock(r.sec)}</span>
                          <span className="block text-[12px] text-muted">{shortDay(parseDay(r.date))} · {pace(r.sec / r.km)} /km{r.avgHr ? ` · ♥ ${r.avgHr} bpm` : ""}</span>
                        </span>
                      </button>
                      <button onClick={() => remove(r.id)} aria-label="Hapus lari" className="grid size-8 place-items-center rounded-lg text-muted hover:text-accent-ink">
                        <I.trash width={14} height={14} />
                      </button>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </Card>
        </Stagger>
      )}

      <Sheet open={manual} onClose={() => setManual(false)} title="Catat lari manual">
        <ManualRun onDone={() => setManual(false)} />
      </Sheet>
    </>
  );
}

function ManualRun({ onDone }: { onDone: () => void }) {
  const { update, toast } = useStore();
  const [km, setKm] = useState("");
  const [min, setMin] = useState("");
  const [date, setDate] = useState("");
  const k = Number(km.replace(",", "."));
  const m = Number(min.replace(",", "."));
  const valid = k > 0 && k <= 100 && m > 0 && m <= 1000 && m / k >= 2 && m / k <= 20; // pace 2–20 min/km
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!valid) return;
        const d = date || isoDay(new Date());
        update((s) => ({ runs: [...s.runs, { id: crypto.randomUUID(), date: d, km: Math.round(k * 100) / 100, sec: Math.round(m * 60), src: "manual" }] }));
        toast(`Lari ${fmt(k, 2)} km tersimpan`, "good");
        onDone();
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Jarak" suffix="km" inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} placeholder="5" autoFocus />
        <Field label="Durasi" suffix="menit" inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} placeholder="30" />
      </div>
      <Field label="Tanggal" type="date" value={date} onChange={(e) => setDate(e.target.value)} hint="Kosongkan untuk hari ini" />
      {k > 0 && m > 0 && <p className={`text-[13px] ${valid ? "text-muted" : "text-warn"}`}>{valid ? `Pace ${pace((m * 60) / k)} /km` : "Pace di luar 2–20 menit/km, cek lagi angkanya"}</p>}
      <Btn size="lg" type="submit" disabled={!valid}>Simpan</Btn>
    </form>
  );
}
