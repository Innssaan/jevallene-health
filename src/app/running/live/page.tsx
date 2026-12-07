"use client";

import { AnimatePresence, motion } from "motion/react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { I } from "@/components/icons";
import { Switch } from "@/components/ui";
import { clock, distKm, fmt, pace } from "@/lib/calc";
import { ROUTE } from "@/lib/data";
import { useStore } from "@/lib/store";

const RunMap = dynamic(() => import("@/components/RunMap"), { ssr: false, loading: () => <div className="h-full animate-pulse bg-surface-2" /> });

// cumulative distance along the loop, for simulated GPS
const SEG = ROUTE.slice(1).map((p, i) => distKm(ROUTE[i], p));
const LOOP = SEG.reduce((a, b) => a + b, 0);
function pointAt(km: number): [number, number] {
  let d = km % LOOP;
  for (let i = 0; i < SEG.length; i++) {
    if (d <= SEG[i]) {
      const f = d / SEG[i];
      return [ROUTE[i][0] + (ROUTE[i + 1][0] - ROUTE[i][0]) * f, ROUTE[i][1] + (ROUTE[i + 1][1] - ROUTE[i][1]) * f];
    }
    d -= SEG[i];
  }
  return ROUTE[0];
}

const SIM_SPEED = 3.1 / 1000; // km per second ≈ pace 5:22

export default function LiveRun() {
  const { settings, toast } = useStore();
  const router = useRouter();
  const [mode, setMode] = useState<"sim" | "gps">("sim");
  const [state, setState] = useState<"ready" | "run" | "pause" | "auto">("ready");
  const [sec, setSec] = useState(0);
  const [km, setKm] = useState(0);
  const [track, setTrack] = useState<[number, number][]>([ROUTE[0]]);
  const [audio, setAudio] = useState(true);
  const [count, setCount] = useState<number | null>(null);
  const [gpsErr, setGpsErr] = useState("");
  const lastKm = useRef(0);
  const lastFix = useRef<{ p: [number, number]; t: number } | null>(null);
  const still = useRef(0);
  const speedUp = 10;

  // clock + simulated movement
  useEffect(() => {
    if (state !== "run" && state !== "auto") return;
    const id = setInterval(() => {
      if (state === "run") setSec((s) => s + (mode === "sim" ? speedUp : 1));
      if (mode === "sim" && state === "run") {
        setKm((k) => k + SIM_SPEED * speedUp);
      }
    }, 1000);
    return () => clearInterval(id);
  }, [state, mode]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- trail follows simulated distance
    if (mode === "sim" && km > 0) setTrack((tr) => [...tr, pointAt(km)]);
  }, [km, mode]);

  // real GPS with auto-pause when standing still
  useEffect(() => {
    if (mode !== "gps" || (state !== "run" && state !== "auto")) return;
    if (!("geolocation" in navigator)) return;
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        const p: [number, number] = [pos.coords.latitude, pos.coords.longitude];
        const now = pos.timestamp;
        const prev = lastFix.current;
        lastFix.current = { p, t: now };
        if (!prev || pos.coords.accuracy > 30) return; // drop noisy fixes
        const d = distKm(prev.p, p);
        const v = (d * 1000) / ((now - prev.t) / 1000);
        if (v < 0.6) {
          still.current += 1;
          if (still.current >= 3) setState("auto");
          return;
        }
        still.current = 0;
        setState("run");
        setKm((k) => k + d);
        setTrack((tr) => [...tr, p]);
      },
      (e) => setGpsErr(e.message || "GPS tidak tersedia"),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15000 },
    );
    return () => navigator.geolocation.clearWatch(id);
  }, [mode, state]);

  // audio feedback every km
  useEffect(() => {
    const whole = Math.floor(km);
    if (whole > lastKm.current) {
      lastKm.current = whole;
      if (audio && "speechSynthesis" in window) {
        const u = new SpeechSynthesisUtterance(`${whole} kilometer. Pace ${pace(sec / km).replace(":", " menit ")} detik per kilometer.`);
        u.lang = "id-ID";
        speechSynthesis.speak(u);
      }
      toast(`${whole} km · pace ${pace(sec / km)}`);
    }
  }, [km, sec, audio, toast]);

  // 3-2-1 countdown
  useEffect(() => {
    if (count === null) return;
    if (count === 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- countdown finished
      setCount(null);
      setState("run");
      return;
    }
    const id = setTimeout(() => setCount(count - 1), 800);
    return () => clearTimeout(id);
  }, [count]);

  const finish = () => {
    toast(`Lari ${fmt(km, 2)} km tersimpan · ${clock(sec)}`);
    router.push("/running");
  };

  const pos = track.at(-1);
  const kcal = Math.round(km * 72.4 * 0.98);

  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <h1 className="sr-only">Lari langsung</h1>
      <div className="relative h-[38dvh] min-h-[240px]">
        <RunMap route={ROUTE} done={track} pos={state === "ready" ? undefined : pos} dark={settings.theme === "dark"} zoom={16} />
        <div className="absolute inset-x-3 top-3 z-[500] flex items-start justify-between gap-2">
          <Link href="/running" aria-label="Keluar" className="grid size-11 place-items-center rounded-xl bg-bg/85 backdrop-blur"><I.x /></Link>
          <div className="flex flex-col items-end gap-1.5">
            <span className="flex items-center gap-2 rounded-lg bg-bg/85 px-2.5 py-1.5 text-xs font-bold backdrop-blur">
              <span className={`size-2 rounded-full ${mode === "gps" && !gpsErr ? "bg-good" : "bg-warn"}`} />
              {mode === "sim" ? `GPS simulasi · ${speedUp}× cepat` : gpsErr ? "GPS error" : "GPS aktif"}
            </span>
            <span className="rounded-lg bg-bg/85 px-2.5 py-1.5 text-xs font-bold backdrop-blur">Audio: {audio ? "tiap 1 km" : "mati"}</span>
          </div>
        </div>
      </div>

      <div className="relative mx-auto flex w-full max-w-xl flex-1 flex-col gap-4 px-5 pb-8 pt-5">
        <AnimatePresence>
          {state === "auto" && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl bg-warn/15 py-2 text-center text-sm font-bold text-warn">
              Auto-pause · kamu berhenti bergerak
            </motion.div>
          )}
          {state === "pause" && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-xl bg-surface-2 py-2 text-center text-sm font-bold">
              Dijeda
            </motion.div>
          )}
        </AnimatePresence>

        <div className="text-center">
          <div className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Jarak (km)</div>
          <motion.div key={Math.floor(km * 10)} initial={{ scale: 1.04 }} animate={{ scale: 1 }} className="num text-[112px] leading-[0.9] sm:text-[140px]">
            {fmt(km, 2)}
          </motion.div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {[
            { v: pace(km > 0.02 ? sec / km : NaN), l: "pace /km", big: true },
            { v: clock(sec), l: "durasi", big: true },
            { v: fmt(km > 0 ? (km / sec) * 3600 : 0, 1), l: "km/jam" },
            { v: fmt(kcal), l: "kkal (estimasi)" },
          ].map((s) => (
            <div key={s.l} className="rounded-2xl bg-surface p-3.5 text-center">
              <div className={`num ${s.big ? "text-[40px]" : "text-[28px]"} leading-none`}>{s.v}</div>
              <div className="mt-1 text-xs text-muted">{s.l}</div>
            </div>
          ))}
        </div>

        {state === "ready" && (
          <div className="flex flex-col gap-3 rounded-2xl bg-surface p-4">
            <div className="flex gap-2">
              {(["sim", "gps"] as const).map((m) => (
                <button key={m} onClick={() => setMode(m)} aria-pressed={mode === m} className={`h-11 flex-1 rounded-xl text-sm font-bold transition-colors ${mode === m ? "bg-fg text-bg" : "bg-surface-2"}`}>
                  {m === "sim" ? "Simulasi (demo)" : "GPS asli"}
                </button>
              ))}
            </div>
            <label className="flex items-center justify-between text-sm font-semibold">Suara tiap 1 km <Switch on={audio} onChange={setAudio} label="Audio feedback" /></label>
            {mode === "gps" && <p className="text-xs text-muted">Browser akan meminta izin lokasi. Rute hanya disimpan di akunmu.</p>}
          </div>
        )}

        <div className="mt-auto flex items-center justify-center gap-6 pt-2">
          {state !== "ready" && (
            <motion.button initial={{ scale: 0 }} animate={{ scale: 1 }} whileTap={{ scale: 0.9 }} onClick={finish} aria-label="Selesai dan simpan" className="grid size-16 place-items-center rounded-full bg-fg text-bg">
              <I.stop />
            </motion.button>
          )}
          <motion.button
            whileTap={{ scale: 0.9 }}
            onClick={() => (state === "ready" ? setCount(3) : setState(state === "run" ? "pause" : "run"))}
            aria-label={state === "run" ? "Jeda" : "Mulai"}
            className="relative grid size-24 place-items-center rounded-full bg-accent text-white"
          >
            {state === "run" && <span className="absolute inset-0 animate-ping rounded-full bg-accent opacity-30" />}
            {state === "run" ? <I.pause width={34} height={34} /> : <I.play width={34} height={34} />}
          </motion.button>
        </div>
      </div>

      <AnimatePresence>
        {count !== null && count > 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[1000] grid place-items-center bg-accent">
            <AnimatePresence mode="popLayout">
              <motion.span key={count} initial={{ scale: 2.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 20 }} className="num text-[240px] text-white">
                {count}
              </motion.span>
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
