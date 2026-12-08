"use client";

import { useState } from "react";
import { fmt } from "@/lib/calc";
import { useStore } from "@/lib/store";
import { Btn, Sheet, Stepper } from "./ui";

/** The one place a weigh-in is entered, opened from Beranda and Progres. */
export function WeightSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { profile, logWeight, toast, weightLog } = useStore();
  const last = weightLog.at(-1)?.kg ?? profile.weightKg;
  const [kg, setKg] = useState(last);
  const [typed, setTyped] = useState("");
  const value = typed ? Number(typed.replace(",", ".")) : kg;
  const valid = value >= 30 && value <= 300;
  const save = () => {
    if (!valid) return;
    logWeight(Math.round(value * 10) / 10);
    const d = value - last;
    toast(weightLog.length ? `${fmt(value, 1)} kg tersimpan (${d > 0 ? "+" : ""}${fmt(d, 1)})` : `${fmt(value, 1)} kg tersimpan`);
    setTyped("");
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
        {!valid && <p className="text-[12px] text-warn">Isi antara 30 dan 300 kg</p>}
        <Btn size="lg" className="w-full" disabled={!valid} onClick={save}>
          Simpan
        </Btn>
        <p className="text-center text-[11px] text-muted">Timbang kapan saja. Satu catatan per hari; mencatat lagi akan mengganti angka hari ini.</p>
      </div>
    </Sheet>
  );
}
