"use client";

import { AnimatePresence, motion } from "motion/react";
import { useMemo, useState } from "react";
import { I } from "@/components/icons";
import { Btn, Card, PageTitle, Pill, Segmented, Stagger } from "@/components/ui";
import { addDays, fmtDate, mondayOf, sameDay, useToday, weekdayIdx } from "@/lib/dates";
import { EVENTS, KIND_COLOR, WEEKDAYS, type SchedEvent, type SchedKind } from "@/lib/data";
import { useStore } from "@/lib/store";

const KIND_LABEL: Record<SchedKind, string> = { W: "Workout", R: "Running", M: "Makan", V: "Recovery", X: "Rest day" };
const STATUS: Record<SchedEvent["status"], string> = { done: "Selesai", planned: "Terjadwal", conflict: "Konflik" };
const mins = (t: string) => (t.includes(":") ? Number(t.slice(0, 2)) * 60 + Number(t.slice(3)) : -1);

// conflict = two training sessions on the same day within 2 hours, or leg day + run on the same day
function withConflicts(list: SchedEvent[], today: number): SchedEvent[] {
  return list.map((e) => {
    if (e.day < today && e.status !== "done") return { ...e, status: "done" }; // past days count as completed
    if (e.status === "done" || (e.k !== "W" && e.k !== "R")) return { ...e, status: e.status === "conflict" ? "planned" : e.status };
    const clash = list.some(
      (o) => o.id !== e.id && o.day === e.day && (o.k === "W" || o.k === "R") && o.k !== e.k &&
        (Math.abs(mins(o.time) - mins(e.time)) < 120 || /Lower/.test(o.title + e.title)),
    );
    return { ...e, status: clash ? "conflict" : e.status === "conflict" ? "planned" : e.status };
  });
}

export default function Schedule() {
  const { t, toast } = useStore();
  const [view, setView] = useState<"day" | "week" | "month">("week");
  const [raw, setRaw] = useState(EVENTS);
  const [sel, setSel] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const now = useToday();
  const todayIdx = now ? weekdayIdx(now) : -1;
  const monday = now ? mondayOf(now) : null;
  const dateOf = (i: number) => (monday ? addDays(monday, i) : null);
  const events = useMemo(() => withConflicts(raw, todayIdx), [raw, todayIdx]);
  const range = monday ? `${fmtDate(monday, { day: "numeric" })}–${fmtDate(addDays(monday, 6), { day: "numeric", month: "long", year: "numeric" })}` : "";
  const label = (i: number) => { const d = dateOf(i); return d ? `${WEEKDAYS[i]} ${d.getDate()} ${fmtDate(d, { month: "short" })}` : WEEKDAYS[i]; };
  const cur = events.find((e) => e.id === sel);

  const patch = (id: string, p: Partial<SchedEvent>) => setRaw(raw.map((e) => (e.id === id ? { ...e, ...p } : e)));

  return (
    <>
      <PageTitle title={t("planner")} sub={`${range} · workout, lari, makan, dan recovery dalam satu kalender`}>
        <Segmented id="cal" label="Tampilan kalender" value={view} onChange={setView} options={[{ value: "day", label: "Harian" }, { value: "week", label: "Mingguan" }, { value: "month", label: "Bulanan" }]} />
        <Btn onClick={() => setAdding(true)}><I.plus width={16} height={16} /> {t("addSchedule")}</Btn>
      </PageTitle>

      <div className="mb-4 flex flex-wrap gap-2">
        {(Object.keys(KIND_LABEL) as SchedKind[]).map((k) => (
          <span key={k} className="flex items-center gap-2 rounded-full bg-surface px-3 py-1.5 text-xs font-bold">
            <span className="size-2.5 rounded-sm" style={{ background: KIND_COLOR[k] }} />
            {KIND_LABEL[k]}
          </span>
        ))}
      </div>

      <Stagger>
        <Card hover={false} className="overflow-x-auto">
          <AnimatePresence mode="wait">
            <motion.div key={view} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.25 }}>
              {view === "week" && (
                <div className="grid min-w-[860px] grid-cols-7 gap-2">
                  {WEEKDAYS.map((name, i) => (
                    <div key={name} className="flex flex-col gap-2">
                      <div className={`rounded-xl py-2 text-center ${i === todayIdx ? "bg-accent text-white" : "bg-surface-2"}`}>
                        <div className="text-xs font-semibold">{name}</div>
                        <div className="num text-2xl">{dateOf(i)?.getDate() ?? "–"}</div>
                      </div>
                      {events.filter((e) => e.day === i).sort((a, b) => mins(a.time) - mins(b.time)).map((e) => <EventChip key={e.id} e={e} on={sel === e.id} pick={() => setSel(e.id)} />)}
                    </div>
                  ))}
                </div>
              )}
              {view === "day" && (
                <div className="flex flex-col gap-2">
                  <h2 className="display mb-2 text-xl">{now ? fmtDate(now, { weekday: "long", day: "numeric", month: "long" }) : ""}</h2>
                  {Array.from({ length: 16 }, (_, i) => i + 6).map((h) => {
                    const evs = events.filter((e) => e.day === todayIdx && Math.floor(mins(e.time) / 60) === h);
                    return (
                      <div key={h} className="flex min-h-12 gap-3 border-t border-line pt-2">
                        <span className="w-12 text-xs text-muted">{String(h).padStart(2, "0")}:00</span>
                        <div className="flex flex-1 flex-col gap-2">{evs.map((e) => <EventChip key={e.id} e={e} on={sel === e.id} pick={() => setSel(e.id)} row />)}</div>
                      </div>
                    );
                  })}
                </div>
              )}
              {view === "month" && now && <Month now={now} monday={monday!} events={events} onPick={() => setView("day")} />}
            </motion.div>
          </AnimatePresence>
        </Card>
      </Stagger>

      <AnimatePresence>
        {cur && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSel(null)} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
            <motion.aside
              role="dialog" aria-modal="true" aria-label={`Detail ${cur.title}`}
              initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 38 }}
              className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col overflow-y-auto border-l border-line bg-surface"
            >
              <motion.div className="h-2" style={{ background: KIND_COLOR[cur.k] }} />
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-[0.12em] text-muted">{KIND_LABEL[cur.k]}</div>
                    <h2 className="display mt-1 text-4xl">{cur.title}</h2>
                  </div>
                  <button onClick={() => setSel(null)} aria-label="Tutup" className="grid size-11 shrink-0 place-items-center rounded-xl border border-line"><I.x /></button>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  {[["Waktu", `${label(cur.day)} · ${cur.time}`], ["Status", STATUS[cur.status]], ["Pengingat", "30 menit sebelum"], ["Berulang", cur.repeat]].map(([l, v]) => (
                    <div key={l} className="rounded-xl bg-surface-2 p-3"><dt className="text-xs text-muted">{l}</dt><dd className="font-bold">{v}</dd></div>
                  ))}
                </dl>
                {cur.status === "conflict" && (
                  <motion.div role="alert" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl bg-warn/15 p-4 text-sm leading-relaxed text-warn">
                    <b>Konflik jadwal.</b> Sesi ini bertabrakan dengan latihan lain di hari yang sama (beban kaki ganda). Saran: pindahkan ke hari berikutnya.
                  </motion.div>
                )}
                <div className="mt-auto flex gap-2">
                  <Btn className="h-12 flex-1" disabled={cur.status === "done"} onClick={() => { patch(cur.id, { status: "done" }); toast(`${cur.title} selesai`); }}>
                    {cur.status === "done" ? "Sudah selesai" : "Tandai selesai"}
                  </Btn>
                  <Btn variant="ghost" className="h-12 flex-1" onClick={() => { const next = (cur.day + 1) % 7; patch(cur.id, { day: next, status: "planned" }); toast(`Dipindah ke ${label(next)}`); }}>
                    Reschedule +1 hari
                  </Btn>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      <AnimatePresence>{adding && <AddDrawer label={label} from={Math.max(0, todayIdx)} onClose={() => setAdding(false)} onAdd={(e) => { setRaw([...raw, e]); setAdding(false); setSel(e.id); }} />}</AnimatePresence>
    </>
  );
}

function EventChip({ e, on, pick, row }: { e: SchedEvent; on: boolean; pick: () => void; row?: boolean }) {
  return (
    <motion.button
      layout
      layoutId={`ev-${e.id}`}
      onClick={pick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97 }}
      className={`relative overflow-hidden rounded-xl bg-surface-2 p-2.5 text-left text-xs ${row ? "flex items-center gap-3" : "min-h-[72px]"} ${on ? "ring-2 ring-fg" : ""} ${e.status === "done" ? "opacity-60" : ""}`}
    >
      <span className={`absolute ${row ? "inset-y-0 left-0 w-1.5" : "inset-x-0 top-0 h-1"}`} style={{ background: KIND_COLOR[e.k] }} />
      <span className="text-muted">{e.time}</span>
      <span className={`block text-[13px] font-bold ${row ? "flex-1" : ""}`}>{e.title}</span>
      {e.status === "conflict" ? <Pill tone="warn">Konflik</Pill> : <span className="text-muted">{STATUS[e.status]}</span>}
    </motion.button>
  );
}

function AddDrawer({ onClose, onAdd, label, from }: { onClose: () => void; onAdd: (e: SchedEvent) => void; label: (i: number) => string; from: number }) {
  const [title, setTitle] = useState("");
  const [k, setK] = useState<SchedKind>("W");
  const [day, setDay] = useState(Math.min(6, from + 1));
  const [time, setTime] = useState("18:00");
  const [repeat, setRepeat] = useState("Tidak");
  const valid = title.trim().length > 1 && /^\d{2}:\d{2}$/.test(time);
  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm" />
      <motion.aside role="dialog" aria-modal="true" aria-label="Tambah jadwal" initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 38 }}
        className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col gap-3 border-l border-line bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="display text-4xl">Tambah jadwal</h2>
          <button onClick={onClose} aria-label="Tutup" className="grid size-11 place-items-center rounded-xl border border-line"><I.x /></button>
        </div>
        <label className="text-sm font-semibold">Judul<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="mis. Tempo run 6 km" className="mt-1.5 h-12 w-full rounded-xl border border-line bg-bg px-3" /></label>
        <div>
          <div className="mb-1.5 text-sm font-semibold">Kategori</div>
          <div className="flex flex-wrap gap-2">
            {(Object.keys(KIND_LABEL) as SchedKind[]).map((x) => (
              <button key={x} onClick={() => setK(x)} aria-pressed={k === x} className={`h-10 rounded-full px-3.5 text-[13px] font-semibold ${k === x ? "bg-fg text-bg" : "bg-surface-2"}`}>{KIND_LABEL[x]}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-semibold">Hari
            <select value={day} onChange={(e) => setDay(Number(e.target.value))} className="mt-1.5 h-12 w-full rounded-xl border border-line bg-bg px-3">
              {WEEKDAYS.map((_, i) => i >= from && <option key={i} value={i}>{label(i)}</option>)}
            </select>
          </label>
          <label className="text-sm font-semibold">Jam<input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="mt-1.5 h-12 w-full rounded-xl border border-line bg-bg px-3" /></label>
        </div>
        <label className="text-sm font-semibold">Berulang
          <select value={repeat} onChange={(e) => setRepeat(e.target.value)} className="mt-1.5 h-12 w-full rounded-xl border border-line bg-bg px-3">
            {["Tidak", "Harian", "Mingguan"].map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <p className="text-xs text-muted">Konflik dengan sesi lain dideteksi otomatis setelah disimpan.</p>
        <Btn disabled={!valid} className="mt-auto h-12 disabled:opacity-40" onClick={() => onAdd({ id: `n${Date.now()}`, day, k, time, title: title.trim(), status: "planned", repeat })}>Simpan jadwal</Btn>
      </motion.aside>
    </>
  );
}

function Month({ now, monday, events, onPick }: { now: Date; monday: Date; events: SchedEvent[]; onPick: () => void }) {
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const lead = weekdayIdx(first);
  return (
    <div>
      <h2 className="display mb-3 text-xl">{fmtDate(now, { month: "long", year: "numeric" })}</h2>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs text-muted">
        {WEEKDAYS.map((d) => <span key={d} className="pb-1">{d}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: lead + days }, (_, i) => {
          if (i < lead) return <span key={i} />;
          const n = i - lead + 1;
          const d = new Date(now.getFullYear(), now.getMonth(), n);
          const w = Math.round((d.getTime() - monday.getTime()) / 864e5);
          // this week shows real events; earlier days show the logged history pattern of the 4-day split
          const evs = w >= 0 && w < 7 ? events.filter((e) => e.day === w) : d < monday && weekdayIdx(d) !== 3 ? [{ k: (weekdayIdx(d) % 2 ? "R" : "W") as SchedKind }] : [];
          const today = sameDay(d, now);
          return (
            <motion.button key={i} onClick={onPick} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: n * 0.01 }}
              className={`min-h-16 rounded-lg p-1.5 text-left text-xs font-semibold ${today ? "bg-accent text-white" : "bg-surface-2 hover:bg-line"} ${d < now && !today ? "opacity-70" : ""}`}>
              {n}
              <div className="mt-1.5 flex flex-wrap gap-1">
                {evs.map((e, j) => <span key={j} className="size-1.5 rounded-full" style={{ background: today ? "#fff" : KIND_COLOR[e.k] }} />)}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
}
