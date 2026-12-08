"use client";

import { useState, useSyncExternalStore } from "react";
import { fmtDate, isoDay, parseDay } from "@/lib/dates";
import { useAuth } from "@/lib/auth";
import { photoKey, useStore } from "@/lib/store";
import { CameraArt } from "./Art";
import { I } from "./icons";
import { Card, CardHead, Segmented } from "./ui";

export type Photo = { id: string; date: string; pose: "depan" | "samping" | "wajah"; src: string };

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

/** Photos live under their own key so the main state stays small; snapshot is the raw string so it is referentially stable. */
export function usePhotos(): Photo[] {
  const key = photoKey(useAuth().user?.id ?? "");
  const s = useSyncExternalStore(subscribe, () => localStorage.getItem(key) ?? "[]", () => "[]");
  try {
    return JSON.parse(s) as Photo[];
  } catch {
    return [];
  }
}
function save(key: string, list: Photo[]) {
  localStorage.setItem(key, JSON.stringify(list)); // throws QuotaExceededError when full
  window.dispatchEvent(new Event(EVENT));
}

/** Shrink to `px` on the long side as JPEG (~30–50 KB at 480) so dozens fit in localStorage. */
export async function shrink(file: File, px = 480): Promise<string> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, px / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k);
  c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL("image/jpeg", 0.72);
}

/** Body progress photos (front/side), or with `face` the skin page's face photos; both share one store. */
export function ProgressPhotos({ face }: { face?: boolean }) {
  const { toast } = useStore();
  const key = photoKey(useAuth().user?.id ?? "");
  const photos = usePhotos();
  const [pose, setPose] = useState<Photo["pose"]>(face ? "wajah" : "depan");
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
      const next = [...photos, { id: crypto.randomUUID(), date: isoDay(new Date()), pose, src }].slice(-MAX);
      save(key, next);
      setPick({});
      toast(photos.length >= MAX ? `Foto disimpan (maks ${MAX}, foto terlama dihapus)` : "Foto progres disimpan");
    } catch (e) {
      toast(e instanceof DOMException && e.name === "QuotaExceededError" ? "Penyimpanan penuh, hapus beberapa foto dulu" : "Gagal memproses foto");
    } finally {
      setBusy(false);
    }
  };
  const remove = (id: string) => {
    save(key, photos.filter((p) => p.id !== id));
    setPick({});
    toast("Foto dihapus");
  };
  const label = (p: Photo) => fmtDate(parseDay(p.date), { day: "numeric", month: "short", year: "2-digit" });

  return (
    <Card>
      <CardHead title={face ? "Foto wajah" : "Foto progres"} action={face ? undefined : <Segmented id="pose" label="Pose" value={pose} onChange={(v) => { setPose(v); setPick({}); }} options={[{ value: "depan", label: "Depan" }, { value: "samping", label: "Samping" }]} />} />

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
        <div className="grid aspect-[3/4] w-full place-items-center gap-2 rounded-xl bg-surface-2 px-4 text-center text-[13px] text-muted">
          <div><div className="mx-auto h-24 w-32"><CameraArt /></div><p className="mt-2">{list.length ? "Tambah satu foto lagi di lain hari untuk membandingkan." : "Belum ada foto progres."}</p></div>
        </div>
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
        <input type="file" accept="image/*" capture={face ? "user" : "environment"} disabled={busy} className="sr-only" onChange={(e) => { add(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <p className="text-[12px] text-muted">{face ? "Tiap 2–4 minggu, tanpa makeup, cahaya dari depan." : "Tiap 2–4 minggu, cahaya & pose sama."} Ketuk foto untuk memilih pembanding. Tersimpan di perangkat ini saja.</p>
      </div>
      </div>
    </Card>
  );
}
