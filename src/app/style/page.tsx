"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, useSyncExternalStore } from "react";
import { GlowArt } from "@/components/Art";
import { GlowSheet } from "@/components/GlowSetup";
import { I } from "@/components/icons";
import { shrink } from "@/components/ProgressPhotos";
import { Btn, Card, CardHead, Chip, Empty, Field, PageTitle, Pill, Segmented, Sheet, Stagger } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { WEEKDAYS } from "@/lib/data";
import { useToday, weekdayIdx } from "@/lib/dates";
import { CAPSULE, CATS, FAMILIES, OCCASIONS, PALETTE, SPRAYS, STYLES, UNDERTONES, guessCat, pickScent, type Cat, type Family, type Item, type Occasion, type Perfume } from "@/lib/glow";
import { useStore, wardrobeKey } from "@/lib/store";

export default function Style() {
  const { glow } = useStore();
  const [tab, setTab] = useState<"baju" | "parfum">("baju");
  const [edit, setEdit] = useState(false);
  const style = STYLES.find((x) => x.v === glow.style)?.l;
  const tone = UNDERTONES.find((x) => x.v === glow.undertone)?.l;

  return (
    <>
      <PageTitle title="Gaya" sub={glow.setup ? `${style} · undertone ${tone?.toLowerCase()}` : "Pakaian dan parfum"}>
        <Segmented id="stab" label="Bagian" value={tab} onChange={setTab} options={[{ value: "baju", label: "Pakaian" }, { value: "parfum", label: "Parfum" }]} />
      </PageTitle>

      {!glow.setup ? (
        <Card>
          <Empty art={<GlowArt />} title="Atur profil glow up dulu" text="Undertone dan gaya menentukan palet warna dan daftar baju dasarmu." action={<Btn onClick={() => setEdit(true)}>Atur sekarang</Btn>} />
        </Card>
      ) : tab === "baju" ? (
        <Clothes onEdit={() => setEdit(true)} />
      ) : (
        <Scent />
      )}
      {edit && <GlowSheet open onClose={() => setEdit(false)} />}
    </>
  );
}

/* ---------- clothes ---------- */

const EVENT = "jevallene-wardrobe";
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
};
/** Item photos (id -> data URL) live under their own key, like progress photos, to keep the synced state small. */
function useWardrobePhotos() {
  const key = wardrobeKey(useAuth().user?.id ?? "");
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key) ?? "{}", () => "{}");
  let photos: Record<string, string> = {};
  try {
    photos = JSON.parse(raw);
  } catch {
    /* corrupt: show none */
  }
  const set = (next: Record<string, string>) => {
    localStorage.setItem(key, JSON.stringify(next)); // throws QuotaExceededError when full
    window.dispatchEvent(new Event(EVENT));
  };
  return [photos, set] as const;
}

function Clothes({ onEdit }: { onEdit: () => void }) {
  const { glow, wardrobe, ootd, glowToday, toggleGlow, update, toast } = useStore();
  const [photos, setPhotos] = useWardrobePhotos();
  const now = useToday();
  const [cat, setCat] = useState<Cat | "semua">("semua");
  const [adding, setAdding] = useState<Partial<Item> | null>(null);
  const [planDay, setPlanDay] = useState<number | null>(null);
  if (!now) return null;

  const wd = weekdayIdx(now);
  const pal = PALETTE[glow.undertone];
  const capsule = CAPSULE[glow.style];
  const owned = new Set(wardrobe.map((w) => w.name.toLowerCase()));
  const list = cat === "semua" ? wardrobe : wardrobe.filter((w) => w.cat === cat);
  const todayItems = (ootd[wd] ?? []).map((id) => wardrobe.find((w) => w.id === id)).filter((x): x is Item => !!x);

  const remove = (it: Item) => {
    update((s) => ({ wardrobe: s.wardrobe.filter((x) => x.id !== it.id), ootd: Object.fromEntries(Object.entries(s.ootd).map(([d, ids]) => [d, ids.filter((x) => x !== it.id)])) }));
    if (photos[it.id]) {
      const rest = { ...photos };
      delete rest[it.id];
      setPhotos(rest);
    }
    toast("Dihapus dari lemari");
  };

  return (
    <Stagger className="grid gap-3 lg:grid-cols-2">
      <Card>
        <CardHead title="OOTD hari ini" sub={WEEKDAYS[wd]} action={<Btn size="sm" variant="soft" onClick={() => setPlanDay(wd)}><I.edit width={14} height={14} /> Atur</Btn>} />
        {todayItems.length ? (
          <div className="flex flex-wrap gap-2">
            {todayItems.map((it) => (
              <Thumb key={it.id} it={it} src={photos[it.id]} small />
            ))}
          </div>
        ) : (
          <p className="py-2 text-[13px] text-muted">{wardrobe.length ? "Belum ada outfit untuk hari ini." : "Isi lemari dulu, lalu susun outfit per hari."}</p>
        )}
        <div className="mt-3 grid grid-cols-7 gap-1 text-center">
          {WEEKDAYS.map((d, i) => (
            <button key={d} onClick={() => setPlanDay(i)} aria-label={`Atur outfit ${d}`} className={`rounded-xl py-1.5 text-[10px] transition-colors ${i === wd ? "ring-2 ring-fg/60" : ""} ${ootd[i]?.length ? "bg-accent/15 text-accent-ink" : "bg-surface-2 text-muted"}`}>
              {d}
              <span className="num block text-[12px]">{ootd[i]?.length || "–"}</span>
            </button>
          ))}
        </div>
        <motion.button whileTap={{ scale: 0.97 }} onClick={() => toggleGlow("ootd")} aria-pressed={glowToday.includes("ootd")} className={`mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-[13px] font-bold ${glowToday.includes("ootd") ? "bg-good/15 text-good" : "bg-surface-2"}`}>
          {glowToday.includes("ootd") && <I.check width={15} height={15} />} {glowToday.includes("ootd") ? "Outfit hari ini sudah siap" : "Tandai outfit siap"}
        </motion.button>
      </Card>

      <Card>
        <CardHead title="Palet warnamu" sub={`Undertone ${UNDERTONES.find((x) => x.v === glow.undertone)?.l.toLowerCase()}`} action={<button onClick={onEdit} className="text-[12px] font-semibold text-accent-ink">Ubah</button>} />
        <div className="grid grid-cols-6 gap-2">
          {pal.good.map(([n, hex], i) => (
            <motion.div key={n} initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: i * 0.04 }} className="text-center">
              <span className="block aspect-square rounded-xl ring-1 ring-line" style={{ background: hex }} />
              <span className="mt-1 block truncate text-[10px] text-muted">{n}</span>
            </motion.div>
          ))}
        </div>
        <p className="mt-3 text-[12px] text-muted">
          Dekat wajah, kurangi: <span className="text-fg">{pal.avoid}</span>. Hitam, putih gading, navy, dan denim aman untuk semua.
        </p>
      </Card>

      <Card className="lg:col-span-2">
        <CardHead title="Lemari" sub={`${wardrobe.length} item · tersimpan di perangkat ini`} action={<Btn size="sm" onClick={() => setAdding({})}><I.plus width={14} height={14} /> Tambah</Btn>} />
        <div className="-mx-1 mb-3 no-scrollbar flex gap-1.5 overflow-x-auto px-1 pb-1">
          {[{ v: "semua" as const, l: "Semua" }, ...CATS].map((c) => (
            <Chip key={c.v} active={cat === c.v} onClick={() => setCat(c.v)}>
              {c.l}
            </Chip>
          ))}
        </div>
        {list.length ? (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
            {list.map((it) => (
              <li key={it.id} className="relative">
                <Thumb it={it} src={photos[it.id]} />
                <button onClick={() => remove(it)} aria-label={`Hapus ${it.name}`} className="absolute -right-1 -top-1 grid size-6 place-items-center rounded-full bg-bg text-muted ring-1 ring-line hover:text-fg">
                  <I.x width={12} height={12} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-3 text-center text-[13px] text-muted">Belum ada item{cat !== "semua" ? " di kategori ini" : ""}.</p>
        )}
      </Card>

      <Card className="lg:col-span-2">
        <CardHead title="Baju dasar" sub={`Capsule wardrobe ${STYLES.find((x) => x.v === glow.style)?.l.toLowerCase()}: sedikit item, banyak kombinasi`} />
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {capsule.map((name) => {
            const has = owned.has(name.toLowerCase());
            return (
              <li key={name} className="flex items-center gap-2.5 rounded-xl bg-surface-2 px-3 py-2">
                <span className={`grid size-5 shrink-0 place-items-center rounded-full ${has ? "bg-good text-white" : "ring-1 ring-line"}`}>{has && <I.check width={11} height={11} />}</span>
                <span className={`flex-1 text-[13px] ${has ? "text-muted line-through" : ""}`}>{name}</span>
                {!has && (
                  <button onClick={() => setAdding({ name, cat: guessCat(name) })} className="text-[12px] font-semibold text-accent-ink">
                    Punya
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </Card>

      <AddItem init={adding} onClose={() => setAdding(null)} photos={photos} setPhotos={setPhotos} />
      <PlanSheet day={planDay} onClose={() => setPlanDay(null)} photos={photos} />
    </Stagger>
  );
}

function Thumb({ it, src, small }: { it: Item; src?: string; small?: boolean }) {
  return (
    <div className={small ? "w-16" : ""}>
      <div className="aspect-[3/4] overflow-hidden rounded-xl ring-1 ring-line" style={{ background: it.color }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
        {src && <img src={src} alt="" className="size-full object-cover" />}
      </div>
      <span className="mt-1 block truncate text-[11px]">{it.name}</span>
    </div>
  );
}

function AddItem({ init, onClose, photos, setPhotos }: { init: Partial<Item> | null; onClose: () => void; photos: Record<string, string>; setPhotos: (p: Record<string, string>) => void }) {
  return (
    <Sheet open={!!init} onClose={onClose} title="Tambah ke lemari">
      {init && <ItemForm key={init.name ?? ""} init={init} onClose={onClose} photos={photos} setPhotos={setPhotos} />}
    </Sheet>
  );
}
function ItemForm({ init, onClose, photos, setPhotos }: { init: Partial<Item>; onClose: () => void; photos: Record<string, string>; setPhotos: (p: Record<string, string>) => void }) {
  const { update, toast } = useStore();
  const [it, setIt] = useState<Omit<Item, "id">>({ name: init.name ?? "", cat: init.cat ?? "atasan", color: "#3a3d42" });
  const [img, setImg] = useState<string>();
  const [busy, setBusy] = useState(false);
  const pick = async (f?: File) => {
    if (!f?.type.startsWith("image/")) return;
    setBusy(true);
    try {
      setImg(await shrink(f, 320));
    } catch {
      toast("Gagal memproses foto", "warn");
    } finally {
      setBusy(false);
    }
  };
  const save = () => {
    const id = crypto.randomUUID();
    if (img) {
      try {
        setPhotos({ ...photos, [id]: img });
      } catch {
        toast("Penyimpanan penuh, item disimpan tanpa foto", "warn");
      }
    }
    update((s) => ({ wardrobe: [...s.wardrobe, { ...it, id, name: it.name.trim() }] }));
    toast("Masuk lemari");
    onClose();
  };
  return (
    <div className="flex flex-col gap-3">
      <label className="mx-auto grid aspect-[3/4] w-32 cursor-pointer place-items-center overflow-hidden rounded-xl ring-1 ring-line focus-within:ring-2 focus-within:ring-accent" style={{ background: it.color }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
        {img ? <img src={img} alt="Foto item" className="size-full object-cover" /> : <span className="flex flex-col items-center gap-1 rounded-lg bg-black/40 px-2 py-1 text-[11px] text-white"><I.camera width={16} height={16} />{busy ? "Memproses…" : "Foto (opsional)"}</span>}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <Field label="Nama" value={it.name} onChange={(e) => setIt({ ...it, name: e.target.value })} placeholder="mis. Kemeja linen putih" />
      <div className="flex flex-wrap gap-1.5">
        {CATS.map((c) => (
          <Chip key={c.v} active={it.cat === c.v} onClick={() => setIt({ ...it, cat: c.v })}>
            {c.l}
          </Chip>
        ))}
      </div>
      <label className="flex items-center justify-between gap-3 text-[13px]">
        Warna utama
        <input type="color" value={it.color} onChange={(e) => setIt({ ...it, color: e.target.value })} className="h-9 w-14 cursor-pointer rounded-lg bg-transparent" />
      </label>
      <Btn size="lg" disabled={it.name.trim().length < 2 || busy} onClick={save}>
        Simpan
      </Btn>
    </div>
  );
}

function PlanSheet({ day, onClose, photos }: { day: number | null; onClose: () => void; photos: Record<string, string> }) {
  const { wardrobe, ootd, update } = useStore();
  const ids = day === null ? [] : (ootd[day] ?? []);
  const toggle = (id: string) =>
    day !== null &&
    update((s) => {
      const cur = s.ootd[day] ?? [];
      return { ootd: { ...s.ootd, [day]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] } };
    });
  return (
    <Sheet open={day !== null} onClose={onClose} title={day === null ? "" : `Outfit ${WEEKDAYS[day]}`}>
      {wardrobe.length ? (
        <>
          <p className="mb-3 text-[12px] text-muted">Pilih atasan, bawahan, sepatu, dan aksesori. Ketuk lagi untuk melepas.</p>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {wardrobe.map((it) => {
              const on = ids.includes(it.id);
              return (
                <li key={it.id}>
                  <button onClick={() => toggle(it.id)} aria-pressed={on} className={`w-full rounded-xl p-1 text-left ${on ? "ring-2 ring-accent" : ""}`}>
                    <Thumb it={it} src={photos[it.id]} />
                  </button>
                </li>
              );
            })}
          </ul>
          <Btn size="lg" className="mt-4 w-full" onClick={onClose}>
            Selesai
          </Btn>
        </>
      ) : (
        <p className="py-4 text-center text-[13px] text-muted">Lemari masih kosong.</p>
      )}
    </Sheet>
  );
}

/* ---------- scent ---------- */

const CONCS: Perfume["conc"][] = ["Body mist", "EDC", "EDT", "EDP", "Parfum"];

function Scent() {
  const { perfumes, glowToday, toggleGlow, update, toast } = useStore();
  const now = useToday();
  const [occ, setOcc] = useState<Occasion>("kampus");
  const [nightPick, setNight] = useState<boolean | null>(null);
  const [adding, setAdding] = useState(false);
  if (!now) return null;
  const night = nightPick ?? now.getHours() >= 17;
  const pick = pickScent(perfumes, occ, night);
  const fam = FAMILIES[pick.family];
  const used = glowToday.includes("parfum");

  return (
    <Stagger className="grid gap-3 lg:grid-cols-2">
      <Card>
        <CardHead title="Pakai apa hari ini?" action={<Segmented id="when" label="Waktu" value={night ? "malam" : "siang"} onChange={(v) => setNight(v === "malam")} options={[{ value: "siang", label: "Siang" }, { value: "malam", label: "Malam" }]} />} />
        <div className="-mx-1 no-scrollbar flex gap-1.5 overflow-x-auto px-1 pb-1">
          {OCCASIONS.map((o) => (
            <Chip key={o.v} active={occ === o.v} onClick={() => setOcc(o.v)}>
              {o.l}
            </Chip>
          ))}
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={`${occ}-${night}-${pick.perfume?.id}`} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 flex items-center gap-3 rounded-2xl bg-surface-2 p-3">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-accent text-white">
              <I.bottle width={22} height={22} />
            </span>
            <div className="min-w-0">
              {pick.perfume ? (
                <>
                  <div className="truncate text-[15px] font-bold">{pick.perfume.name}</div>
                  <div className="truncate text-[12px] text-muted">
                    {pick.perfume.brand && `${pick.perfume.brand} · `}
                    {fam.l} · {SPRAYS[pick.perfume.conc]}
                  </div>
                </>
              ) : (
                <>
                  <div className="text-[15px] font-bold">Cari aroma {fam.l.toLowerCase()}</div>
                  <div className="text-[12px] text-muted">
                    {perfumes.length ? "Belum ada di koleksimu yang pas." : "Koleksimu masih kosong."} Notes: {fam.notes}
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
        <motion.button whileTap={{ scale: 0.97 }} onClick={() => toggleGlow("parfum")} aria-pressed={used} className={`mt-3 flex h-10 w-full items-center justify-center gap-2 rounded-xl text-[13px] font-bold ${used ? "bg-good/15 text-good" : "bg-surface-2"}`}>
          {used && <I.check width={15} height={15} />} {used ? "Sudah wangi hari ini" : "Tandai sudah pakai"}
        </motion.button>
      </Card>

      <Card>
        <CardHead title="Koleksi" sub={`${perfumes.length} botol`} action={<Btn size="sm" variant="soft" onClick={() => setAdding(true)}><I.plus width={14} height={14} /> Tambah</Btn>} />
        {perfumes.length ? (
          <ul className="divide-y divide-line">
            {perfumes.map((p) => (
              <li key={p.id} className="flex items-center gap-3 py-2">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold">{p.name}</div>
                  <div className="truncate text-[11px] text-muted">{[p.brand, FAMILIES[p.family].l, p.conc].filter(Boolean).join(" · ")}</div>
                </div>
                <button onClick={() => { update((s) => ({ perfumes: s.perfumes.filter((x) => x.id !== p.id) })); toast("Parfum dihapus"); }} aria-label={`Hapus ${p.name}`} className="grid size-8 place-items-center rounded-lg text-muted hover:text-fg">
                  <I.trash width={15} height={15} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="py-3 text-center text-[13px] text-muted">Tambah parfum yang kamu punya supaya bisa dipilihkan.</p>
        )}
      </Card>

      <Card className="lg:col-span-2">
        <CardHead title="Keluarga aroma" />
        <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(FAMILIES) as Family[]).map((f) => (
            <li key={f} className={`rounded-xl px-3 py-2 ${f === pick.family ? "bg-accent/12 ring-1 ring-accent" : "bg-surface-2"}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold">{FAMILIES[f].l}</span>
                <Pill>{FAMILIES[f].night ? "malam" : "siang"}</Pill>
              </div>
              <div className="text-[12px] text-muted">{FAMILIES[f].notes}</div>
              <div className="text-[11px] text-muted">{FAMILIES[f].when}</div>
            </li>
          ))}
        </ul>
        <ul className="mt-3 grid gap-1 text-[12px] text-muted sm:grid-cols-2">
          <li>• Semprot ke kulit yang sudah dilembapkan, wangi lebih tahan.</li>
          <li>• Titik nadi: leher, belakang telinga, pergelangan. Jangan digosok.</li>
          <li>• Di ruangan tertutup, cukup 1–2 semprot.</li>
          <li>• Simpan jauh dari panas dan sinar matahari, jangan di kamar mandi.</li>
        </ul>
      </Card>

      <AddPerfume open={adding} onClose={() => setAdding(false)} />
    </Stagger>
  );
}

function AddPerfume({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { update, toast } = useStore();
  const blank: Omit<Perfume, "id"> = { name: "", brand: "", family: "fresh", conc: "EDT" };
  const [p, setP] = useState(blank);
  const save = () => {
    update((s) => ({ perfumes: [...s.perfumes, { ...p, id: crypto.randomUUID(), name: p.name.trim(), brand: p.brand.trim() }] }));
    toast("Parfum ditambahkan");
    setP(blank);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Tambah parfum">
      <div className="flex flex-col gap-3">
        <Field label="Nama" value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} />
        <Field label="Merek (opsional)" value={p.brand} onChange={(e) => setP({ ...p, brand: e.target.value })} />
        <div>
          <span className="mb-1.5 block text-[12px] font-medium text-muted">Keluarga aroma</span>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(FAMILIES) as Family[]).map((f) => (
              <Chip key={f} active={p.family === f} onClick={() => setP({ ...p, family: f })}>
                {FAMILIES[f].l}
              </Chip>
            ))}
          </div>
        </div>
        <div>
          <span className="mb-1.5 block text-[12px] font-medium text-muted">Konsentrasi</span>
          <div className="flex flex-wrap gap-1.5">
            {CONCS.map((c) => (
              <Chip key={c} active={p.conc === c} onClick={() => setP({ ...p, conc: c })}>
                {c}
              </Chip>
            ))}
          </div>
        </div>
        <Btn size="lg" disabled={p.name.trim().length < 2} onClick={save}>
          Simpan
        </Btn>
      </div>
    </Sheet>
  );
}
