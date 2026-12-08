"use client";

import { useState } from "react";
import { connectScale, useDevices } from "@/lib/ble";
import { fmt } from "@/lib/calc";
import { isoDay } from "@/lib/dates";
import { useStore } from "@/lib/store";
import { useBleSupported } from "./Devices";
import { I } from "./icons";
import { Btn, Sheet, Stepper } from "./ui";

/** The one place a weigh-in is entered, opened from Beranda and Progres. */
export function WeightSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { profile, logWeight, toast, weightLog, update } = useStore();
  const ble = useBleSupported();
  const { scale } = useDevices();
  const [fromScale, setFromScale] = useState(false);
  const last = weightLog.at(-1)?.kg ?? profile.weightKg;
  const [kg, setKg] = useState(last);
  const [typed, setTyped] = useState("");
  const value = typed ? Number(typed.replace(",", ".")) : kg;
  const valid = value >= 30 && value <= 300;
  const save = () => {
    if (!valid) return;
    logWeight(Math.round(value * 10) / 10);
    // body fat comes along only when this weigh-in was read from a body-composition scale
    if (fromScale && scale.fat) {
      const d = isoDay(new Date());
      update((s) => ({ body: [...s.body.filter((b) => b.date !== d), { ...s.body.find((b) => b.date === d), date: d, fat: scale.fat }] }));
    }
    const d = value - last;
    toast(weightLog.length ? `${fmt(value, 1)} kg tersimpan (${d > 0 ? "+" : ""}${fmt(d, 1)})` : `${fmt(value, 1)} kg tersimpan`);
    setTyped("");
    setFromScale(false);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Catat berat hari ini">
      <div className="flex flex-col items-center gap-4">
        <Stepper label="berat" value={kg} onChange={(v) => { setKg(v); setTyped(""); }} step={0.1} min={30} max={300} decimals={1} unit="kg" />
        <label className="w-full text-center text-[12px] text-muted">
          atau ketik langsung
          <input inputMode="decimal" value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => e.key === "Enter" && save()} placeholder={fmt(kg, 1)} className="mx-auto mt-1 block h-11 w-32 rounded-xl border border-line bg-bg text-center text-[16px] font-semibold" />
        </label>
        {ble && (
          <Btn
            variant="soft"
            className="w-full"
            disabled={scale.status === "connecting" || scale.status === "on"}
            onClick={() =>
              connectScale((w) => {
                setKg(w);
                setTyped("");
                setFromScale(true);
              })
            }
          >
            <I.bluetooth width={15} height={15} />
            {scale.status === "connecting" ? "Menyambung…" : scale.status === "on" ? (fromScale ? `Dari timbangan${scale.fat ? ` · lemak ${fmt(scale.fat, 1)}%` : ""}` : "Naik ke timbangan…") : "Timbang via Bluetooth"}
          </Btn>
        )}
        {scale.status === "error" && <p className="text-[12px] text-accent-ink">{scale.error}</p>}
        {!valid && <p className="text-[12px] text-warn">Isi antara 30 dan 300 kg</p>}
        <Btn size="lg" className="w-full" disabled={!valid} onClick={save}>
          Simpan
        </Btn>
        <p className="text-center text-[11px] text-muted">Timbang kapan saja. Satu catatan per hari; mencatat lagi akan mengganti angka hari ini.</p>
      </div>
    </Sheet>
  );
}
