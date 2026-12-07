"use client";

import { useSyncExternalStore } from "react";

const noSubscribe = () => () => {};

/** Today's date on the client, null during SSR (so prerender never bakes in a stale date). */
export function useToday(): Date | null {
  const key = useSyncExternalStore(noSubscribe, () => new Date().toDateString(), () => "");
  return key ? new Date(key) : null;
}

export const addDays = (d: Date, n: number) => {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
};
/** 0 = Monday … 6 = Sunday */
export const weekdayIdx = (d: Date) => (d.getDay() + 6) % 7;
export const mondayOf = (d: Date) => addDays(d, -weekdayIdx(d));
export const fmtDate = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("id-ID", o);
/** "Sab, 5 Des" */
export const shortDay = (d: Date) => fmtDate(d, { weekday: "short", day: "numeric", month: "short" });
export const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
/** Local "YYYY-MM-DD" (toISOString would use UTC and shift the day before 07:00 WIB). */
export const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Parse "YYYY-MM-DD" as a local date (new Date(str) would treat it as UTC midnight). */
export const parseDay = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};
