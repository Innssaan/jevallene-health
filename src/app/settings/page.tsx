"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { I } from "@/components/icons";
import { Btn, Card, Chip, PageTitle, Pill, Stagger, Switch } from "@/components/ui";
import { withGoal, type Goal } from "@/lib/calc";
import { ALLERGENS, DISLIKES } from "@/lib/data";
import { isoDay } from "@/lib/dates";
import { KEY, PHOTO_KEY, useStore } from "@/lib/store";

const SECTIONS = [
  ["akun", "Akun"], ["profil", "Profil Pribadi"], ["target", "Target Kebugaran"], ["kesehatan", "Informasi Kesehatan"], ["workout", "Preferensi Workout"],
  ["nutrisi", "Preferensi Nutrisi"], ["tampilan", "Tampilan & Bahasa"], ["sinkron", "Sinkronisasi"], ["privasi", "Privasi & Data"],
] as const;
const ACCENTS = [["#e5142a", "Jevallene Red"], ["#F97316", "Oranye"], ["#2F6FED", "Biru"], ["#16A34A", "Hijau"], ["#A855F7", "Ungu"]];

const tgList = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export default function Settings() {
  const { t, profile, settings, setSettings, update, syncQueue, toast, importBackup } = useStore();
  const [confirm, setConfirm] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [diet, setDiet] = useState(["Halal"]);
  const [equip, setEquip] = useState(["Gym lengkap"]);
  const toggle = (arr: string[], set: (v: string[]) => void, v: string) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const setP = (p: Partial<typeof profile>) => update((s) => ({ profile: { ...s.profile, ...p } }));

  const exportData = () => {
    const read = (k: string, d: string) => JSON.parse(localStorage.getItem(k) ?? d);
    const backup = { app: "jevallene-gym", version: 1, exportedAt: new Date().toISOString(), state: read(KEY, "{}"), photos: read(PHOTO_KEY, "[]") };
    const blob = new Blob([JSON.stringify(backup)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `jevallene-gym-${isoDay(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast("Data diekspor");
  };
  const importData = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 20e6) return toast("File terlalu besar (maks 20 MB)");
    let raw: unknown;
    try {
      raw = JSON.parse(await file.text());
    } catch {
      return toast("Gagal: file bukan JSON");
    }
    if (!window.confirm("Ganti semua data di perangkat ini dengan isi backup?")) return;
    const err = importBackup(raw);
    toast(err ? `Gagal impor: ${err}` : "Backup dipulihkan");
  };

  return (
    <>
      <PageTitle title={t("profileSettings")} />
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start">
        <nav aria-label="Kategori pengaturan" className="flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-2 lg:sticky lg:top-24 lg:w-60 lg:flex-col">
          {SECTIONS.map(([id, l]) => (
            <a key={id} href={`#${id}`} className="shrink-0 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-muted transition-colors hover:bg-surface-2 hover:text-fg">{l}</a>
          ))}
        </nav>

        <Stagger className="flex min-w-0 flex-1 flex-col gap-3">
          <Card id="akun" hover={false} className="flex flex-wrap items-center gap-4">
            <motion.div whileHover={{ rotate: 8, scale: 1.05 }} className="num grid size-20 place-items-center rounded-full border-[3px] border-accent bg-surface-2 text-3xl">{profile.name.slice(0, 2).toUpperCase()}</motion.div>
            <div className="flex-1">
              <h2 className="display text-4xl">{profile.name} Pratama</h2>
              <p className="text-sm text-muted">Masuk dengan Google · {profile.age} th · {profile.experience === "intermediate" ? "Menengah" : profile.experience}</p>
            </div>
            <Pill tone="good">Gratis selamanya · semua fitur terbuka</Pill>
          </Card>

          <Card id="profil" hover={false}>
            <h2 className="display mb-4 text-3xl">Profil Pribadi</h2>
            <div className="grid gap-3 sm:grid-cols-4">
              {([["Nama", "name", "text"], ["Usia", "age", "num"], ["Tinggi (cm)", "heightCm", "num"], ["Berat (kg)", "weightKg", "num"]] as const).map(([l, k, ty]) => (
                <label key={k} className="text-sm font-semibold">{l}
                  <input value={String(profile[k])} inputMode={ty === "num" ? "decimal" : "text"}
                    onChange={(e) => setP({ [k]: ty === "num" ? Number(e.target.value.replace(",", ".")) || 0 : e.target.value })}
                    className="mt-1.5 h-12 w-full rounded-xl border border-line bg-bg px-3 font-bold" />
                </label>
              ))}
            </div>
          </Card>

          <Card id="target" hover={false}>
            <h2 className="display mb-4 text-3xl">Target Kebugaran</h2>
            <div className="flex flex-wrap gap-2">
              {([["cut", "Turunkan berat"], ["maintain", "Jaga berat"], ["bulk", "Bangun otot"]] as [Goal, string][]).map(([g, l]) => (
                <Chip key={g} active={profile.goal === g} onClick={() => { setP(withGoal(profile, g)); toast("Target nutrisi dihitung ulang"); }}>{l}</Chip>
              ))}
            </div>
          </Card>

          <Card id="kesehatan" hover={false}>
            <h2 className="display mb-2 text-3xl">Informasi Kesehatan</h2>
            <p className="mb-3 text-sm text-muted">Alergi dan pantangan dipakai untuk menyaring rekomendasi menu.</p>
            <div className="flex flex-wrap gap-2">
              {ALLERGENS.map((a) => <Chip key={a.tag} active={profile.allergies.includes(a.tag)} onClick={() => setP({ allergies: tgList(profile.allergies, a.tag) })}>{a.label}</Chip>)}
            </div>
            <p className="mb-2 mt-4 text-sm text-muted">Tidak suka — disembunyikan dari saran menu dan resep, tapi tetap bisa dicari.</p>
            <div className="flex flex-wrap gap-2">
              {DISLIKES.map((a) => <Chip key={a.tag} active={profile.dislikes.includes(a.tag)} onClick={() => setP({ dislikes: tgList(profile.dislikes, a.tag) })}>{a.label}</Chip>)}
            </div>
          </Card>

          <Card id="workout" hover={false}>
            <h2 className="display mb-3 text-3xl">Preferensi Workout</h2>
            <div className="flex flex-wrap gap-2">
              {["Gym lengkap", "Dumbbell", "Resistance band", "Pull-up bar", "Tanpa alat"].map((a) => <Chip key={a} active={equip.includes(a)} onClick={() => toggle(equip, setEquip, a)}>{a}</Chip>)}
            </div>
          </Card>

          <Card id="nutrisi" hover={false}>
            <h2 className="display mb-3 text-3xl">Preferensi Nutrisi</h2>
            <div className="flex flex-wrap gap-2">
              <Chip active={profile.dislikes.includes("hewani")} onClick={() => setP({ dislikes: tgList(profile.dislikes, "hewani") })}>Vegetarian</Chip>
              {["Halal", "Tinggi protein", "Rendah gula"].map((a) => <Chip key={a} active={diet.includes(a)} onClick={() => toggle(diet, setDiet, a)}>{a}</Chip>)}
            </div>
          </Card>

          <Card id="tampilan" hover={false}>
            <h2 className="display mb-4 text-3xl">Tampilan & Bahasa</h2>
            <div className="grid gap-6 md:grid-cols-3">
              <div>
                <div className="mb-2 text-sm font-semibold">Tema</div>
                <div role="radiogroup" aria-label="Tema" className="flex gap-2">
                  {(["dark", "light"] as const).map((th) => (
                    <motion.button key={th} whileTap={{ scale: 0.95 }} role="radio" aria-checked={settings.theme === th} onClick={() => setSettings({ theme: th })}
                      className={`h-20 flex-1 rounded-xl border-2 text-sm font-bold ${th === "dark" ? "bg-[#111] text-white" : "bg-[#f5f5f5] text-[#111]"} ${settings.theme === th ? "border-accent" : "border-line"}`}>
                      {th === "dark" ? "Gelap" : "Terang"}
                    </motion.button>
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-2 text-sm font-semibold">Warna aksen</div>
                <div role="radiogroup" aria-label="Warna aksen" className="flex flex-wrap gap-2.5">
                  {ACCENTS.map(([c, l]) => {
                    const on = settings.accent.toLowerCase() === c.toLowerCase();
                    return (
                      <motion.button key={c} role="radio" aria-checked={on} aria-label={l} onClick={() => setSettings({ accent: c })} whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                        className="relative grid size-11 place-items-center rounded-full text-white" style={{ background: c }}>
                        <AnimatePresence>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}><I.check width={18} height={18} /></motion.span>}</AnimatePresence>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label htmlFor="lang" className="mb-2 block text-sm font-semibold">Bahasa</label>
                <select id="lang" value={settings.lang} onChange={(e) => setSettings({ lang: e.target.value as "id" | "en" })} className="h-12 w-full rounded-xl border border-line bg-bg px-3 font-semibold">
                  <option value="id">Bahasa Indonesia (default)</option>
                  <option value="en">English</option>
                </select>
              </div>
            </div>
          </Card>

          <Card id="sinkron" hover={false}>
            <h2 className="display mb-4 text-3xl">Sinkronisasi</h2>
            <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-surface-2 p-4">
              <motion.span animate={syncing ? { rotate: 360 } : { rotate: 0 }} transition={syncing ? { repeat: Infinity, duration: 0.9, ease: "linear" } : {}} className="text-good"><I.cloud /></motion.span>
              <div className="flex-1">
                <b>{syncing ? "Menyinkronkan…" : "Data tersimpan lokal"}</b>
                <div className="text-[13px] text-muted">{syncQueue} perubahan di antrean sinkron · cloud (Supabase) belum terhubung di build ini</div>
              </div>
              <Btn variant="ghost" onClick={() => { setSyncing(true); setTimeout(() => { setSyncing(false); toast("Antrean diproses (mode lokal)"); }, 1500); }}>Sinkronkan sekarang</Btn>
            </div>
            {([["offline", "Mode offline", "Aplikasi tetap bisa dibuka tanpa internet (setelah dipasang)"], ["wifiOnly", "Sinkron hanya via Wi-Fi", "Hemat kuota seluler"], ["gpsCloud", "Simpan rute GPS ke cloud", "Rute tetap privat; matikan untuk menyimpan lokal saja"], ["gamification", "Gamifikasi", "Streak, badge, dan target harian. Bisa dimatikan kapan saja"]] as const).map(([k, l, h]) => (
              <div key={k} className="flex items-center gap-3 border-b border-line py-3.5 last:border-0">
                <div className="flex-1"><div className="text-sm font-semibold">{l}</div><div className="text-[13px] text-muted">{h}</div></div>
                <Switch on={settings[k]} onChange={(v) => setSettings({ [k]: v })} label={l} />
              </div>
            ))}
          </Card>

          <Card id="privasi" hover={false}>
            <h2 className="display mb-2 text-3xl">Privasi & Data</h2>
            <p className="mb-4 text-sm leading-relaxed text-muted">Semua data (termasuk foto progres) tersimpan hanya di browser perangkat ini, tidak dikirim ke server. Ekspor backup secara berkala, lalu impor di HP/laptop lain untuk memindahkan data.</p>
            <div className="flex flex-wrap gap-2">
              <Btn variant="ghost" onClick={exportData}>Ekspor backup (JSON)</Btn>
              <label className="inline-flex h-11 cursor-pointer items-center rounded-xl border border-line px-4 text-sm font-bold hover:bg-fg/5 focus-within:ring-2 focus-within:ring-accent">
                Impor backup…
                <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { importData(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
              <Link href="/onboarding"><Btn variant="ghost">Ulangi onboarding</Btn></Link>
              <button onClick={() => setConfirm(true)} className="h-11 rounded-xl border border-accent/50 bg-accent/10 px-4 text-sm font-bold text-accent-ink">Hapus akun…</button>
            </div>
          </Card>
        </Stagger>
      </div>

      <AnimatePresence>
        {confirm && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm">
            <motion.div role="alertdialog" aria-modal="true" aria-labelledby="del-t" initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, opacity: 0 }} transition={{ type: "spring", stiffness: 400, damping: 30 }} className="w-full max-w-md rounded-2xl border border-line bg-surface p-5">
              <h2 id="del-t" className="display text-3xl">Hapus akun?</h2>
              <p className="mt-2 text-sm text-muted">Semua data di perangkat ini (profil, catatan makan, latihan, lari) akan dihapus permanen dan tidak bisa dikembalikan. Ekspor data dulu jika perlu.</p>
              <div className="mt-5 flex gap-2">
                <Btn variant="ghost" className="flex-1" onClick={() => setConfirm(false)} autoFocus>Batal</Btn>
                {/* full reload on purpose: in-memory store must reset after wiping storage */}
                {/* eslint-disable-next-line @next/next/no-location-assign-relative-destination */}
                <Btn className="flex-1" onClick={() => { localStorage.clear(); location.href = "/onboarding"; }}>Hapus permanen</Btn>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
