"use client";

import { AnimatePresence, motion } from "motion/react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { ChartArt, ScaleArt } from "@/components/Art";
import { I } from "@/components/icons";
import { ProgressPhotos, usePhotos } from "@/components/ProgressPhotos";
import { Btn, Card, CardHead, CountUp, Empty, Field, LineChart, PageTitle, Segmented, Sheet, Stagger } from "@/components/ui";
import { WeightCoach } from "@/components/WeightCoach";
import { WeightSheet } from "@/components/WeightSheet";
import { fmt, weightPlan } from "@/lib/calc";
import { EXERCISES } from "@/lib/data";
import { addDays, fmtDate, isoDay, mondayOf, parseDay, shortDay, useToday } from "@/lib/dates";
import { bests } from "@/lib/program";
import { achievements, avg7, streak, trendPerWeek, weightSeries } from "@/lib/progress";
import { useStore, type BodyLog } from "@/lib/store";

type Tab = "weight" | "plan" | "body" | "awards";

export default function Page() {
  return (
    <Suspense>
      <Progress />
    </Suspense>
  );
}

function Progress() {
  const params = useSearchParams();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("weight");
  const [weigh, setWeigh] = useState(false);

  // ?log=1 (from search / dashboard) opens the weigh-in sheet once
  useEffect(() => {
    if (params.get("log") !== "1") return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- URL intent arrives after navigation
    setWeigh(true);
    router.replace("/progress", { scroll: false });
  }, [params, router]);

  return (
    <>
      <PageTitle title="Progres">
        <Segmented id="ptab" label="Bagian" value={tab} onChange={setTab} options={[{ value: "weight", label: "Berat" }, { value: "plan", label: "Rencana" }, { value: "body", label: "Tubuh" }, { value: "awards", label: "Pencapaian" }]} />
      </PageTitle>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
          {tab === "weight" && <Weight onLog={() => setWeigh(true)} />}
          {tab === "plan" && (
            <Stagger>
              <WeightCoach />
            </Stagger>
          )}
          {tab === "body" && <Body />}
          {tab === "awards" && <Awards />}
        </motion.div>
      </AnimatePresence>
      <WeightSheet open={weigh} onClose={() => setWeigh(false)} />
    </>
  );
}

function Weight({ onLog }: { onLog: () => void }) {
  const { weightLog, profile, update, toast } = useStore();
  const now = useToday();
  const [range, setRange] = useState<"30" | "90" | "all">("90");
  if (!now) return null;
  const series = weightSeries(weightLog, now);
  const shown = range === "all" ? series : series.filter((p) => now.getTime() - p.day.getTime() <= Number(range) * 864e5);
  const avg = avg7(series, now);
  const trend = trendPerWeek(series, now);
  const first = series[0]?.kg;
  const last = series.at(-1)?.kg;

  const remove = (date: string) => {
    update((s) => {
      const log = s.weightLog.filter((w) => w.date !== date);
      return { weightLog: log, profile: { ...s.profile, weightKg: log.at(-1)?.kg ?? s.profile.weightKg } };
    });
    toast("Catatan dihapus");
  };

  if (!series.length)
    return (
      <Card>
        <Empty art={<ScaleArt />} title="Belum ada catatan berat" text="Timbang kapan saja, pagi hari setelah ke toilet paling konsisten." action={<Btn onClick={onLog}><I.plus width={14} height={14} /> Catat berat</Btn>} />
      </Card>
    );

  return (
    <Stagger className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
      <Card>
        <CardHead title="Tren berat" action={<Segmented id="wr" label="Rentang" value={range} onChange={setRange} options={[{ value: "30", label: "30h" }, { value: "90", label: "90h" }, { value: "all", label: "Semua" }]} />} />
        <div className="mb-3 grid grid-cols-3 gap-3">
          <div>
            <div className="flex items-baseline gap-1"><CountUp value={last!} decimals={1} className="text-[24px] leading-none" /><span className="text-[12px] text-muted">kg</span></div>
            <div className="mt-1 text-[12px] text-muted">terakhir</div>
          </div>
          <div>
            <div className="num text-[24px] leading-none">{avg ? fmt(avg, 1) : "–"}</div>
            <div className="mt-1 text-[12px] text-muted">rata-rata 7 hari</div>
          </div>
          <div>
            <div className={`num text-[24px] leading-none ${trend === null ? "" : (profile.goal === "bulk" ? trend > 0 : trend < 0) ? "text-good" : profile.goal === "maintain" ? "" : "text-warn"}`}>
              {trend === null ? "–" : `${trend > 0 ? "+" : ""}${fmt(trend, 2)}`}
            </div>
            <div className="mt-1 text-[12px] text-muted">kg/minggu</div>
          </div>
        </div>
        {shown.length > 1 ? (
          <LineChart
            key={range}
            data={shown.map((p) => p.kg)}
            labels={shown.map((p, i) => (i === 0 || i === shown.length - 1 ? fmtDate(p.day, { day: "numeric", month: "short" }) : ""))}
            height={170}
            format={(v) => `${fmt(v, 1)} kg`}
            target={profile.goal === "maintain" ? undefined : profile.targetKg}
            ariaLabel="Grafik berat badan"
          />
        ) : (
          <p className="rounded-xl bg-surface-2 py-8 text-center text-[13px] text-muted">Grafik muncul setelah 2 catatan di rentang ini.</p>
        )}
        {first !== undefined && last !== undefined && series.length > 1 && (
          <p className="mt-2 text-[12px] text-muted">
            {last - first > 0 ? "+" : ""}
            {fmt(last - first, 1)} kg sejak {shortDay(series[0].day)}
            {profile.goal !== "maintain" && ` · ${fmt(Math.abs(profile.targetKg - last), 1)} kg lagi ke target`}
          </p>
        )}
      </Card>
      <Card>
        <CardHead title="Catatan" action={<Btn size="sm" onClick={onLog}><I.plus width={13} height={13} /> Catat</Btn>} />
        <ul className="flex max-h-80 flex-col overflow-y-auto">
          <AnimatePresence initial={false}>
            {[...weightLog].reverse().map((w, i, arr) => {
              const prev = arr[i + 1];
              const d = prev ? w.kg - prev.kg : 0;
              return (
                <motion.li key={w.date} layout exit={{ opacity: 0, height: 0 }} className="group flex items-center gap-3 border-b border-line py-2 last:border-0">
                  <span className="flex-1 text-[13px] text-muted">{shortDay(parseDay(w.date))}</span>
                  {prev && <span className={`text-[12px] ${d === 0 ? "text-muted" : (profile.goal === "bulk" ? d > 0 : d < 0) ? "text-good" : "text-warn"}`}>{d > 0 ? "+" : ""}{fmt(d, 1)}</span>}
                  <span className="num w-16 text-right text-[14px]">{fmt(w.kg, 1)}</span>
                  <button onClick={() => remove(w.date)} aria-label={`Hapus catatan ${w.date}`} className="grid size-8 place-items-center rounded-lg text-muted opacity-60 hover:text-accent-ink group-hover:opacity-100">
                    <I.trash width={13} height={13} />
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </Card>
    </Stagger>
  );
}

const PARTS: { k: Exclude<keyof BodyLog, "date">; l: string; u: string; good: "down" | "up" }[] = [
  { k: "waist", l: "Pinggang", u: "cm", good: "down" },
  { k: "chest", l: "Dada", u: "cm", good: "up" },
  { k: "arm", l: "Lengan", u: "cm", good: "up" },
  { k: "thigh", l: "Paha", u: "cm", good: "up" },
  { k: "fat", l: "Lemak tubuh", u: "%", good: "down" },
];

function Body() {
  const { body } = useStore();
  const [adding, setAdding] = useState(false);
  const sorted = [...body].sort((a, b) => a.date.localeCompare(b.date));
  const latest = (k: (typeof PARTS)[number]["k"]) => sorted.filter((b) => b[k] !== undefined);

  return (
    <Stagger className="grid gap-3 lg:grid-cols-2">
      <Card>
        <CardHead title="Ukuran tubuh" sub="Sebulan sekali, pagi hari, di titik yang sama" action={<Btn size="sm" onClick={() => setAdding(true)}><I.plus width={13} height={13} /> Ukur</Btn>} />
        {sorted.length ? (
          <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {PARTS.map((p) => {
              const l = latest(p.k);
              const v = l.at(-1)?.[p.k];
              const d = l.length > 1 ? (v as number) - (l[0][p.k] as number) : 0;
              return (
                <li key={p.k} className="rounded-xl bg-surface-2 p-3">
                  <div className="text-[12px] text-muted">{p.l}</div>
                  <div className="num text-[20px]">{v !== undefined ? `${fmt(v, 1)}` : "–"}<span className="text-[12px] text-muted"> {p.u}</span></div>
                  {d !== 0 && <div className={`text-[11px] font-semibold ${(p.good === "down" ? d < 0 : d > 0) ? "text-good" : "text-warn"}`}>{d > 0 ? "+" : ""}{fmt(d, 1)} sejak awal</div>}
                </li>
              );
            })}
          </ul>
        ) : (
          <Empty compact art={<ChartArt />} title="Belum ada ukuran" text="Lingkar pinggang turun = lemak turun, meski timbangan diam." />
        )}
      </Card>
      <ProgressPhotos />
      <Sheet open={adding} onClose={() => setAdding(false)} title="Ukur tubuh">
        <BodyForm onDone={() => setAdding(false)} />
      </Sheet>
    </Stagger>
  );
}

function BodyForm({ onDone }: { onDone: () => void }) {
  const { update, toast } = useStore();
  const [v, setV] = useState<Record<string, string>>({});
  const parsed = Object.fromEntries(PARTS.flatMap((p) => {
    const n = Number((v[p.k] ?? "").replace(",", "."));
    return v[p.k] && n > 0 && n < (p.u === "%" ? 70 : 250) ? [[p.k, n]] : [];
  })) as Partial<BodyLog>;
  const any = Object.keys(parsed).length > 0;
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (!any) return;
        const date = isoDay(new Date());
        update((s) => ({ body: [...s.body.filter((b) => b.date !== date), { ...s.body.find((b) => b.date === date), ...parsed, date }] }));
        toast("Ukuran disimpan", "good");
        onDone();
      }}
    >
      <div className="grid grid-cols-2 gap-3">
        {PARTS.map((p, i) => (
          <Field key={p.k} label={p.l} suffix={p.u} inputMode="decimal" autoFocus={i === 0} value={v[p.k] ?? ""} onChange={(e) => setV({ ...v, [p.k]: e.target.value })} />
        ))}
      </div>
      <p className="text-[12px] text-muted">Isi yang kamu ukur saja. Mengukur lagi hari ini akan memperbarui angka hari ini.</p>
      <Btn size="lg" type="submit" disabled={!any}>Simpan</Btn>
    </form>
  );
}

function Awards() {
  const { profile, weightLog, workouts, runs, foodHistory, water } = useStore();
  const photos = usePhotos();
  const now = useToday();
  if (!now) return null;
  const days = new Set([...workouts.map((w) => w.date), ...runs.map((r) => r.date), ...weightLog.map((w) => w.date), ...foodHistory.map((f) => f.date ?? ""), ...Object.keys(water).filter((d) => water[d] > 0)]);
  const st = streak(days, now);
  const waterGoal = Math.round(weightPlan(profile).waterMl / 100) * 100;
  const first = weightLog[0]?.kg ?? profile.weightKg;
  const badges = achievements({
    streak: st,
    weighIns: weightLog.length,
    changeKg: (weightLog.at(-1)?.kg ?? first) - first,
    goal: profile.goal,
    waterDays: Object.values(water).filter((ml) => ml >= waterGoal).length,
    photos: photos.length,
    workouts: workouts.length,
    reachedTarget: profile.goal !== "maintain" && weightLog.length > 0 && (profile.goal === "cut" ? profile.weightKg <= profile.targetKg : profile.weightKg >= profile.targetKg),
  });
  const prs = Object.entries(bests(workouts)).sort((a, b) => b[1].e1rm - a[1].e1rm).slice(0, 6);
  // 12-week activity heatmap, Monday-first columns
  const start = addDays(mondayOf(now), -77);
  const weeks = Array.from({ length: 12 }, (_, w) => Array.from({ length: 7 }, (_, d) => addDays(start, w * 7 + d)));

  return (
    <Stagger className="grid gap-3 lg:grid-cols-[1.6fr_1fr]">
      <Card>
        <CardHead title="Aktivitas 12 minggu" sub={`${st} hari beruntun · ${days.size} hari aktif total`} />
        <div className="no-scrollbar flex gap-1 overflow-x-auto" role="img" aria-label={`Peta aktivitas 12 minggu, ${st} hari beruntun`}>
          {weeks.map((w, i) => (
            <div key={i} className="flex flex-col gap-1">
              {w.map((d, j) => {
                const iso = isoDay(d);
                const lift = workouts.some((x) => x.date === iso) || runs.some((x) => x.date === iso);
                const any = days.has(iso);
                return (
                  <motion.span
                    key={j}
                    initial={{ opacity: 0, scale: 0.4 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: (i * 7 + j) * 0.004 }}
                    title={`${shortDay(d)}${lift ? " · latihan" : any ? " · tercatat" : ""}`}
                    className={`size-4 rounded-[4px] sm:size-5 ${d > now ? "opacity-0" : lift ? "bg-accent" : any ? "bg-accent/35" : "bg-surface-2"}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
        <p className="mt-2 flex items-center gap-3 text-[11px] text-muted">
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-accent" /> latihan/lari</span>
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-accent/35" /> catatan lain</span>
        </p>
      </Card>

      <Card>
        <CardHead title="Rekor angkat" sub="Estimasi 1RM terbaik" />
        {prs.length ? (
          <ul className="flex flex-col divide-y divide-line">
            {prs.map(([id, b]) => (
              <li key={id} className="flex items-center gap-3 py-2">
                <I.trophy width={14} height={14} className="text-accent-ink" />
                <span className="min-w-0 flex-1 truncate text-[14px]">{EXERCISES.find((e) => e.id === id)?.name ?? id}</span>
                <span className="text-[12px] text-muted">{fmt(b.set.kg, 1)}×{b.set.reps}</span>
                <span className="num w-16 text-right text-[14px]">{fmt(b.e1rm)} kg</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[13px] text-muted">Selesaikan sesi latihan beban untuk melihat rekormu.</p>
        )}
      </Card>

      <Card className="lg:col-span-2">
        <CardHead title="Lencana" sub={`${badges.filter((b) => b.on).length} dari ${badges.length} terbuka`} />
        <ul className="grid grid-cols-4 gap-3 sm:grid-cols-8">
          {badges.map((b, i) => (
            <motion.li key={b.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }} className="flex flex-col items-center gap-1.5 text-center" title={b.label}>
              <span className="relative grid size-14 place-items-center">
                <svg viewBox="0 0 56 56" className="absolute inset-0 -rotate-90" aria-hidden>
                  <circle cx="28" cy="28" r="25" fill="none" stroke="var(--surface-2)" strokeWidth="4" />
                  <motion.circle cx="28" cy="28" r="25" fill="none" stroke="var(--accent)" strokeWidth="4" strokeLinecap="round" strokeDasharray={157} initial={{ strokeDashoffset: 157 }} animate={{ strokeDashoffset: 157 * (1 - b.progress) }} transition={{ delay: 0.2 + i * 0.04, duration: 0.9 }} />
                </svg>
                <span className={`num text-[15px] ${b.on ? "text-accent-ink" : "text-muted"}`}>{b.badge}</span>
              </span>
              <span className={`text-[11px] leading-tight ${b.on ? "" : "text-muted"}`}>{b.label}</span>
            </motion.li>
          ))}
        </ul>
      </Card>
    </Stagger>
  );
}
