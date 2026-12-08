"use client";

import { motion } from "motion/react";
import Link from "next/link";
import { isoDay, useToday } from "@/lib/dates";
import { useStore } from "@/lib/store";
import { careStatus } from "./CareSchedule";
import { I } from "./icons";
import { Card, CardHead } from "./ui";

/** Today's glow-up list: skincare and outfit are ticked by hand, workout and water fill in from their logs. */
export function GlowChecklist({ trained, rest, waterOk }: { trained: boolean; rest: boolean; waterOk: boolean }) {
  const { glowToday, toggleGlow, glow, care } = useStore();
  const now = useToday();
  const due = now ? care.filter((c) => careStatus(c, isoDay(now)).due) : [];
  const items: { k: string; l: string; done: boolean; href?: string; auto?: string }[] = [
    { k: "am", l: "Skincare pagi", done: glowToday.includes("am") },
    { k: "gerak", l: rest ? "Istirahat aktif" : "Latihan", done: trained || rest, href: "/workout", auto: rest ? "hari pemulihan" : "otomatis dari log" },
    { k: "air", l: "Minum cukup", done: waterOk, auto: "otomatis dari log air" },
    { k: "ootd", l: "Outfit siap", done: glowToday.includes("ootd") },
    { k: "pm", l: "Skincare malam", done: glowToday.includes("pm") },
  ];
  const n = items.filter((x) => x.done).length;

  return (
    <Card className="lg:col-span-3">
      <CardHead title="Glow up hari ini" sub={glow.setup ? `${n} dari ${items.length} beres` : undefined} action={<Link href="/skin" className="text-[12px] font-semibold text-accent-ink hover:underline">Rutinitas</Link>} />
      <div className="mb-3 flex gap-1" aria-hidden>
        {items.map((x) => (
          <motion.span key={x.k} className="h-1.5 flex-1 rounded-full bg-surface-2" animate={{ backgroundColor: x.done ? "var(--accent)" : "var(--surface-2)" }} />
        ))}
      </div>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {items.map((x) => {
          const body = (
            <>
              <span className={`grid size-6 shrink-0 place-items-center rounded-full transition-colors ${x.done ? "bg-accent text-white" : "ring-1 ring-line"}`}>{x.done && <I.check width={12} height={12} />}</span>
              <span className="min-w-0 text-left">
                <span className="block truncate text-[13px] font-semibold">{x.l}</span>
                {x.auto && <span className="block truncate text-[10px] text-muted">{x.auto}</span>}
              </span>
            </>
          );
          const cls = `flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 transition-colors ${x.done ? "bg-accent/10" : "bg-surface-2 hover:bg-fg/5"}`;
          return (
            <li key={x.k} className="min-w-0">
              {x.auto ? (
                x.href && !x.done ? <Link href={x.href} className={cls}>{body}</Link> : <div className={cls}>{body}</div>
              ) : (
                <motion.button whileTap={{ scale: 0.96 }} onClick={() => toggleGlow(x.k)} aria-pressed={x.done} className={cls}>
                  {body}
                </motion.button>
              )}
            </li>
          );
        })}
      </ul>
      {due.length > 0 && (
        <Link href="/skin#rutin" className="mt-3 flex items-center gap-2 rounded-xl bg-warn/10 px-3 py-2 text-[12px] ring-1 ring-warn/30 hover:bg-warn/15">
          <I.calendar width={15} height={15} className="shrink-0 text-warn" />
          <span className="min-w-0 flex-1 truncate">
            <b>Waktunya:</b> {due.map((c) => c.name.toLowerCase()).join(", ")}
          </span>
          <I.arrowRight width={14} height={14} className="shrink-0 text-muted" />
        </Link>
      )}
    </Card>
  );
}
