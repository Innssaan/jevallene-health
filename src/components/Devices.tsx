"use client";

import { AnimatePresence, motion } from "motion/react";
import { useSyncExternalStore } from "react";
import { bleSupported, connectHr, connectScale, disconnectHr, disconnectScale, useDevices, type Status } from "@/lib/ble";
import { fmt } from "@/lib/calc";
import { I } from "./icons";
import { Btn, Card, CardHead, Pill } from "./ui";

const noop = () => () => {};
/** navigator only exists in the browser; false during prerender. */
export const useBleSupported = () => useSyncExternalStore(noop, bleSupported, () => false);

const STATUS: Record<Status, [string, "good" | "warn" | "neutral" | "accent"]> = { off: ["Belum tersambung", "neutral"], connecting: ["Menyambung…", "warn"], on: ["Tersambung", "good"], error: ["Gagal", "accent"] };

/** Settings card: pair a heart-rate sensor and a Bluetooth scale. */
export function DevicesCard() {
  const d = useDevices();
  const ok = useBleSupported();

  return (
    <Card className="lg:col-span-2">
      <CardHead title="Perangkat" sub="Sensor detak jantung, smartwatch, dan timbangan Bluetooth" action={<I.bluetooth width={18} height={18} className="text-muted" />} />
      {!ok && (
        <p className="mb-3 rounded-xl bg-warn/12 px-3 py-2 text-[12px] text-warn">
          Browser ini belum mendukung Bluetooth (iPhone/Safari, Firefox). Buka di Chrome Android atau laptop, atau tunggu versi aplikasi Android.
        </p>
      )}
      <div className="grid gap-2 sm:grid-cols-2">
        <Row
          icon={<I.heart width={18} height={18} />}
          title="Detak jantung"
          hint="Chest strap atau smartwatch dengan mode siarkan detak jantung (Garmin, Polar, Amazfit, Coros…)"
          status={d.hr.status}
          name={d.hr.name}
          error={d.hr.error}
          live={d.hr.status === "on" && d.hr.bpm ? `${d.hr.bpm} bpm` : undefined}
          disabled={!ok}
          onConnect={connectHr}
          onDisconnect={disconnectHr}
        />
        <Row
          icon={<I.scale width={18} height={18} />}
          title="Timbangan"
          hint="Timbangan dengan profil Bluetooth standar. Setelah tersambung, naik ke timbangan."
          status={d.scale.status}
          name={d.scale.name}
          error={d.scale.error}
          live={d.scale.kg ? `${fmt(d.scale.kg, 1)} kg${d.scale.fat ? ` · lemak ${fmt(d.scale.fat, 1)}%` : ""}` : undefined}
          disabled={!ok}
          onConnect={() => connectScale()}
          onDisconnect={disconnectScale}
        />
      </div>
      <p className="mt-3 text-[11px] text-muted">Data perangkat masuk ke catatan berat, latihan, dan lari, lalu ikut tersinkron bersama akunmu. Langkah dan tidur dari smartwatch menyusul di aplikasi Android (Health Connect).</p>
    </Card>
  );
}

function Row({ icon, title, hint, status, name, error, live, disabled, onConnect, onDisconnect }: { icon: React.ReactNode; title: string; hint: string; status: Status; name?: string; error?: string; live?: string; disabled: boolean; onConnect: () => void; onDisconnect: () => void }) {
  const [label, tone] = STATUS[status];
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-2xl bg-surface-2 p-3">
      <div className="flex items-center gap-2.5">
        <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${status === "on" ? "bg-accent text-white" : "bg-bg text-muted"}`}>{icon}</span>
        <div className="min-w-0 flex-1">
          <div className="text-[13px] font-semibold">{title}</div>
          <div className="line-clamp-2 text-[11px] text-muted">{status === "on" && name ? name : hint}</div>
        </div>
        <Pill tone={tone}>{label}</Pill>
      </div>
      <AnimatePresence>
        {live && (
          <motion.div key={live} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="num text-[22px]">
            {live}
          </motion.div>
        )}
      </AnimatePresence>
      {error && status === "error" && <p className="text-[11px] text-accent-ink">{error}</p>}
      {status === "on" ? (
        <Btn size="sm" variant="ghost" onClick={onDisconnect}>Putuskan</Btn>
      ) : (
        <Btn size="sm" variant="soft" disabled={disabled || status === "connecting"} onClick={onConnect}>
          <I.bluetooth width={14} height={14} /> {status === "connecting" ? "Menyambung…" : "Sambungkan"}
        </Btn>
      )}
    </div>
  );
}

/** Live BPM chip for the workout and run screens; renders nothing without a sensor. */
export function HrPill({ className = "" }: { className?: string }) {
  const { hr } = useDevices();
  if (hr.status !== "on" || !hr.bpm) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-2.5 py-1 text-accent-ink ${className}`} aria-label={`Detak jantung ${hr.bpm} per menit`}>
      <motion.span animate={{ scale: [1, 1.25, 1] }} transition={{ duration: 60 / hr.bpm, repeat: Infinity }}>
        <I.heart width={13} height={13} />
      </motion.span>
      <span className="num text-[14px]">{hr.bpm}</span>
      <span className="text-[10px]">bpm</span>
    </span>
  );
}
