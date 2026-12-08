"use client";

import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { RouteArt } from "@/components/Art";
import { I } from "@/components/icons";
import { HrPill } from "@/components/Devices";
import { Switch } from "@/components/ui";
import { hrSummary } from "@/lib/ble";
import { clock, distKm, fmt, pace } from "@/lib/calc";
import { isoDay } from "@/lib/dates";
import { useStore } from "@/lib/store";

const RunMap = dynamic(() => import("@/components/RunMap"), { ssr: false, loading: () => <div className="h-full animate-pulse bg-surface-2" /> });

type P = [number, number];
type Phase = "ready" | "run" | "pause" | "auto";

/** Keep at most ~300 points so a long run stays small in storage. */
const thin = (r: P[]) => (r.length <= 300 ? r : r.filter((_, i) => i % Math.ceil(r.length / 300) === 0 || i === r.length - 1));

export default function LiveRun() {
  const { settings, profile, toast, update } = useStore();
  const router = useRouter();
  const [phase, setPhase] = useState<Phase>("ready");
  const [km, setKm] = useState(0);
  const [track, setTrack] = useState<P[]>([]);
  const [pos, setPos] = useState<P | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [gpsErr, setGpsErr] = useState("");
  const [audio, setAudio] = useState(true);
  const [count, setCount] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  // moving time from timestamps, so a throttled background tab still counts correctly
  const [time, setTime] = useState<{ moved: number; since: number | null }>({ moved: 0, since: null });
  const lastFix = useRef<{ p: P; t: number } | null>(null);
  const still = useRef(0);
  const lastKm = useRef(0);
  const phaseRef = useRef<Phase>("ready");
  const startedAt = useRef<number | null>(null); // first start, for the heart-rate window

  const go = (p: Phase) => {
    const now = Date.now();
    if (p === "run" && startedAt.current === null) startedAt.current = now;
    setTime((c) => ({ moved: c.moved + (c.since !== null ? now - c.since : 0), since: p === "run" ? now : null }));
    phaseRef.current = p;
    setPhase(p);
  };
  const sec = Math.round((time.moved + (time.since !== null && tick ? Math.max(0, tick - time.since) : 0)) / 1000);

  useEffect(() => {
    const id = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  // GPS runs from the start screen so the user sees a fix before pressing start
  useEffect(() => {
    if (!("geolocation" in navigator)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- capability check on mount
      setGpsErr("Perangkat tidak mendukung GPS");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (g) => {
        const p: P = [g.coords.latitude, g.coords.longitude];
        setPos(p);
        setAccuracy(Math.round(g.coords.accuracy));
        setGpsErr("");
        const ph = phaseRef.current;
        if (ph !== "run" && ph !== "auto") return;
        const prev = lastFix.current;
        if (g.coords.accuracy > 30) return; // drop noisy fixes
        lastFix.current = { p, t: g.timestamp };
        if (!prev) {
          setTrack((t) => [...t, p]);
          return;
        }
        const d = distKm(prev.p, p);
        const v = (d * 1000) / Math.max(1, (g.timestamp - prev.t) / 1000);
        if (v < 0.6) {
          if (++still.current >= 3 && ph === "run") go("auto");
          return;
        }
        still.current = 0;
        if (ph === "auto") go("run");
        setKm((k) => k + d);
        setTrack((t) => [...t, p]);
      },
      (e) => setGpsErr(e.code === e.PERMISSION_DENIED ? "Izin lokasi ditolak" : "Sinyal GPS belum ada"),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  // spoken split every km
  useEffect(() => {
    const whole = Math.floor(km);
    if (whole <= lastKm.current) return;
    lastKm.current = whole;
    if (audio && "speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance(`${whole} kilometer. Pace ${pace(sec / km).replace(":", " menit ")} detik.`);
      u.lang = "id-ID";
      speechSynthesis.speak(u);
    }
    toast(`${whole} km · pace ${pace(sec / km)}`);
  }, [km, sec, audio, toast]);

  // 3-2-1
  useEffect(() => {
    if (count === null) return;
    if (count === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- countdown finished
      setCount(null);
      go("run");
      return;
    }
    const id = setTimeout(() => setCount(count - 1), 800);
    return () => clearTimeout(id);
  }, [count]);

  const finish = () => {
    const s = Math.round((time.moved + (time.since !== null ? Date.now() - time.since : 0)) / 1000);
    go("pause");
    if (km < 0.05) {
      if (confirm("Jarak masih di bawah 50 m. Buang lari ini?")) router.push("/running");
      return;
    }
    update((st) => ({ runs: [...st.runs, { id: crypto.randomUUID(), date: isoDay(new Date()), km: Math.round(km * 100) / 100, sec: s, src: "gps", route: thin(track), ...(hrSummary(startedAt.current ?? 0) ?? {}) }] }));
    toast(`Lari ${fmt(km, 2)} km tersimpan`, "good");
    router.push("/running");
  };

  const kcal = Math.round(km * profile.weightKg);
  const ok = !!pos && !gpsErr;

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <h1 className="sr-only">Lari dengan GPS</h1>
      <div className="relative h-[38dvh] min-h-[240px] bg-surface-2">
        {pos ? (
          <RunMap route={track.length ? track : [pos]} pos={pos} dark={settings.theme === "dark"} />
        ) : (
          <div className="grid h-full place-items-center">
            <div className="text-center">
              <div className="mx-auto h-24 w-32"><RouteArt /></div>
              <p className="mt-2 text-[13px] text-muted">{gpsErr || "Mencari sinyal GPS…"}</p>
            </div>
          </div>
        )}
        <div className="absolute inset-x-3 top-3 z-[500] flex items-start justify-between gap-2">
          <Link href="/running" aria-label="Keluar" className="grid size-11 place-items-center rounded-xl bg-bg/85 backdrop-blur"><I.x /></Link>
          <span className="flex items-center gap-2 rounded-lg bg-bg/85 px-2.5 py-1.5 text-[12px] font-semibold backdrop-blur">
            <span className={`size-2 rounded-full ${ok ? (accuracy! <= 30 ? "bg-good" : "bg-warn") : "bg-accent"}`} />
            {ok ? `GPS ±${accuracy} m` : gpsErr || "Mencari GPS"}
          </span>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-5 pb-8 pt-5">
        <AnimatePresence>
          {phase === "auto" && (
            <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl bg-warn/15 py-2 text-center text-[13px] font-semibold text-warn">
              Auto-pause · kamu berhenti bergerak
            </motion.p>
          )}
          {phase === "pause" && (
            <motion.p initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl bg-surface-2 py-2 text-center text-[13px] font-semibold">
              Dijeda
            </motion.p>
          )}
        </AnimatePresence>

        <div className="text-center">
          <HrPill className="mb-2" />
          <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Jarak (km)</div>
          <motion.div key={Math.floor(km * 10)} initial={{ scale: 1.04 }} animate={{ scale: 1 }} className="num text-[96px] leading-[0.95] sm:text-[120px]">
            {fmt(km, 2)}
          </motion.div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { v: pace(km > 0.02 ? sec / km : NaN), l: "pace /km" },
            { v: clock(sec), l: "durasi" },
            { v: fmt(kcal), l: "kkal" },
          ].map((s) => (
            <div key={s.l} className="rounded-2xl bg-surface p-3 text-center">
              <div className="num text-[26px] leading-none">{s.v}</div>
              <div className="mt-1 text-[11px] text-muted">{s.l}</div>
            </div>
          ))}
        </div>

        {phase === "ready" && (
          <label className="flex items-center justify-between rounded-2xl bg-surface px-4 py-3 text-[14px] font-medium">
            Suara tiap 1 km <Switch on={audio} onChange={setAudio} label="Suara tiap 1 km" />
          </label>
        )}

        <div className="mt-auto flex items-center justify-center gap-6 pt-2">
          {phase !== "ready" && (
            <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} whileTap={{ scale: 0.9 }} onClick={finish} aria-label="Selesai dan simpan" className="grid size-16 place-items-center rounded-full bg-fg text-bg">
              <I.stop />
            </motion.button>
          )}
          <motion.button
            whileTap={{ scale: 0.9 }}
            disabled={phase === "ready" && !ok}
            onClick={() => (phase === "ready" ? setCount(3) : go(phase === "run" || phase === "auto" ? "pause" : "run"))}
            aria-label={phase === "run" ? "Jeda" : "Mulai"}
            className="relative grid size-24 place-items-center rounded-full bg-accent text-white disabled:opacity-40"
          >
            {phase === "run" && <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-30" />}
            {phase === "run" || phase === "auto" ? <I.pause width={34} height={34} /> : <I.play width={34} height={34} />}
          </motion.button>
        </div>
        {phase === "ready" && !ok && <p className="text-center text-[12px] text-muted">Tombol aktif setelah GPS terkunci. Lebih cepat di luar ruangan.</p>}
      </div>

      <AnimatePresence>
        {count !== null && count > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[1000] grid place-items-center bg-accent">
            <AnimatePresence mode="popLayout">
              <motion.span key={count} initial={{ scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} className="num text-[200px] text-white">
                {count}
              </motion.span>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
