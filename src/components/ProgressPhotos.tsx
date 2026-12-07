"use client";

import { useState, useSyncExternalStore } from "react";
import { fmtDate, isoDay, parseDay } from "@/lib/dates";
import { PHOTO_KEY, useStore } from "@/lib/store";
import { I } from "./icons";
import { Card, CardHead, Segmented } from "./ui";

export type Photo = { id: string; date: string; pose: "depan" | "samping"; src: string };

const MAX = 30;
const EVENT = "jevallene-photos";
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
const raw = () => localStorage.getItem(PHOTO_KEY) ?? "[]";

/** Photos live under their own key so the main state stays small; snapshot is the raw string so it is referentially stable. */
export function usePhotos(): Photo[] {
  const s = useSyncExternalStore(subscribe, raw, () => "[]");
  try {
    return JSON.parse(s) as Photo[];
  } catch {
    return [];
  }
}
function save(list: Photo[]) {
  localStorage.setItem(PHOTO_KEY, JSON.stringify(list)); // throws QuotaExceededError when full
  window.dispatchEvent(new Event(EVENT));
}

/** Shrink to 480px on the long side as JPEG (~30–50 KB) so dozens fit in localStorage. */
async function shrink(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 480 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL("image/jpeg", 0.72);
}

export function ProgressPhotos() {
  const { toast } = useStore();
  const photos = usePhotos();
  const [pose, setPose] = useState<Photo["pose"]>("depan");
  const [busy, setBusy] = useState(false);
  const [split, setSplit] = useState(50);
  const list = photos.filter((p) => p.pose === pose).sort((a, b) => a.date.localeCompare(b.date));
  const [pick, setPick] = useState<{ a?: string; b?: string }>({});
  const before = list.find((p) => p.id === pick.a) ?? list[0];
  const after = list.find((p) => p.id === pick.b) ?? list[list.length - 1];

  const add = async (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) return toast("File harus berupa gambar");
    setBusy(true);
    try {
      const src = await shrink(file);
      const next = [...photos, { id: `${Date.now()}`, date: isoDay(new Date()), pose, src }].slice(-MAX);
      save(next);
      setPick({});
      toast(photos.length >= MAX ? `Foto disimpan (maks ${MAX}, foto terlama dihapus)` : "Foto progres disimpan");
    } catch (e) {
      toast(e instanceof DOMException && e.name === "QuotaExceededError" ? "Penyimpanan penuh, hapus beberapa foto dulu" : "Gagal memproses foto");
    } finally {
      setBusy(false);
    }
  };
  const remove = (id: string) => {
    save(photos.filter((p) => p.id !== id));
    setPick({});
    toast("Foto dihapus");
  };
  const label = (p: Photo) => fmtDate(parseDay(p.date), { day: "numeric", month: "short", year: "2-digit" });

  return (
    <Card hover={false} className="lg:col-span-3">
      <CardHead title="Foto progres" action={<Segmented id="pose" label="Pose" value={pose} onChange={(v) => { setPose(v); setPick({}); }} options={[{ value: "depan", label: "Depan" }, { value: "samping", label: "Samping" }]} />} />

      <div className="grid gap-4 md:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
      {before && after && before.id !== after.id ? (
        <div className="relative mx-auto aspect-[3/4] w-full max-w-xs select-none overflow-hidden rounded-lg bg-surface-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- local data URLs, next/image adds nothing */}
          <img src={after.src} alt={`Sesudah, ${label(after)}`} className="absolute inset-0 size-full object-cover" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={before.src} alt={`Sebelum, ${label(before)}`} className="absolute inset-0 size-full object-cover" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
          <span className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${split}%` }} />
          <span className="absolute left-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[11px] text-white">{label(before)}</span>
          <span className="absolute right-2 top-2 rounded bg-black/60 px-1.5 py-0.5 text-[11px] text-white">{label(after)}</span>
          <label className="sr-only" htmlFor="split">Geser pembanding sebelum dan sesudah</label>
          <input id="split" type="range" min={0} max={100} value={split} onChange={(e) => setSplit(Number(e.target.value))} className="absolute inset-0 size-full cursor-ew-resize opacity-0" />
        </div>
      ) : (
        <p className="grid aspect-[3/4] w-full place-items-center rounded-lg bg-surface-2 px-4 text-center text-[13px] text-muted">
          {list.length ? "Tambah satu foto lagi di lain hari untuk membandingkan sebelum dan sesudah." : "Belum ada foto. Ambil foto dengan cahaya, jarak, dan pose yang sama tiap 2–4 minggu."}
        </p>
      )}

      <div className="flex min-w-0 flex-col gap-3">
      {list.length > 0 && (
        <ul className="flex flex-wrap gap-2 pt-1">
          {list.map((p) => {
            const role = p.id === before?.id ? "Sebelum" : p.id === after?.id ? "Sesudah" : null;
            return (
              <li key={p.id} className="relative shrink-0">
                <button
                  onClick={() => setPick((x) => (role === "Sebelum" ? x : p.date < (after?.date ?? "") ? { ...x, a: p.id } : { ...x, b: p.id }))}
                  aria-label={`Pakai foto ${label(p)} sebagai pembanding`}
                  aria-pressed={!!role}
                  className={`block overflow-hidden rounded-md border-2 ${role ? "border-accent" : "border-transparent"}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.src} alt="" className="h-20 w-16 object-cover" />
                  <span className="block bg-surface-2 text-center text-[10px] text-muted">{label(p)}</span>
                </button>
                <button onClick={() => remove(p.id)} aria-label={`Hapus foto ${label(p)}`} className="absolute -right-1 -top-1 grid size-6 place-items-center rounded-full bg-bg text-muted ring-1 ring-line hover:text-fg">
                  <I.x width={12} height={12} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <label className={`flex h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-accent text-sm font-bold text-white focus-within:ring-2 focus-within:ring-white ${busy ? "opacity-60" : ""}`}>
        <I.plus width={16} height={16} /> {busy ? "Memproses…" : `Tambah foto ${pose}`}
        <input type="file" accept="image/*" capture="environment" disabled={busy} className="sr-only" onChange={(e) => { add(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <ul className="flex flex-col gap-1 text-[13px] text-muted">
        <li>• Foto tiap 2–4 minggu, kapan saja yang paling mudah.</li>
        <li>• Cahaya, jarak kamera, dan pose sama setiap kali.</li>
        <li>• Ketuk foto untuk memilih pembanding sebelum/sesudah, geser gambar untuk membandingkan.</li>
      </ul>
      <p className="text-[11px] text-muted">Foto diperkecil dan disimpan hanya di perangkat ini. Ikut terbawa saat ekspor backup.</p>
      </div>
      </div>
    </Card>
  );
}
