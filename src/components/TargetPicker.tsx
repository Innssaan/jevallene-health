"use client";

import { motion } from "motion/react";
import { fmt, targetPresets, type Goal, type Profile } from "@/lib/calc";
import { Stepper } from "./ui";

/** Ready-made targets (ideal, healthy, −5%…) plus a stepper for a custom value. */
export function TargetPicker({ p, goal, value, onChange }: { p: Pick<Profile, "heightCm" | "weightKg">; goal: Goal; value: number; onChange: (kg: number) => void }) {
  const presets = targetPresets(p, goal);
  const custom = !presets.some((t) => Math.abs(t.kg - value) < 0.25);
  return (
    <div className="flex flex-col gap-2">
      {presets.length > 0 && (
        <div className="grid grid-cols-2 gap-2">
          {presets.map((t) => {
            const on = Math.abs(t.kg - value) < 0.25;
            const d = t.kg - p.weightKg;
            return (
              <motion.button
                key={t.id}
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => onChange(t.kg)}
                aria-pressed={on}
                className={`relative rounded-xl border p-2.5 text-left transition-colors ${on ? "border-accent bg-accent/10" : "border-line bg-surface hover:bg-surface-2"}`}
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-[13px] font-semibold">{t.label}</span>
                  <span className="num text-[15px]">{fmt(t.kg, 1)}</span>
                </span>
                <span className="mt-0.5 flex justify-between gap-2 text-[11px] text-muted">
                  <span className="truncate">{t.sub}</span>
                  <span className={`shrink-0 ${on ? "text-accent-ink" : ""}`}>
                    {d > 0 ? "+" : "−"}
                    {fmt(Math.abs(d), 1)}
                  </span>
                </span>
              </motion.button>
            );
          })}
        </div>
      )}
      <div className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 ${custom ? "border-accent bg-accent/10" : "border-line"}`}>
        <span className="text-[13px] font-medium">{presets.length ? "Atur sendiri" : "Target berat"}</span>
        <Stepper label="target berat" value={value} onChange={onChange} step={0.5} min={30} max={300} decimals={1} unit="kg" />
      </div>
    </div>
  );
}
