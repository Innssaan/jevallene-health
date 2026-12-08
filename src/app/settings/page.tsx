"use client";

import Link from "next/link";
import { useState } from "react";
import { DevicesCard } from "@/components/Devices";
import { initials } from "@/components/Shell";
import { I } from "@/components/icons";
import { ACT, EXP } from "@/components/Onboarding";
import { Btn, Card, CardHead, Chip, Field, PageTitle, Segmented, Stagger, Switch } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { fmt } from "@/lib/calc";
import { ALLERGENS, DISLIKES } from "@/lib/data";
import { isoDay } from "@/lib/dates";
import { photoKey, useStore, type State } from "@/lib/store";

const GOAL = { cut: "Turun berat", maintain: "Jaga berat", bulk: "Naik berat" };
const SYNC = { local: "Tersimpan di perangkat ini", saving: "Menyimpan ke cloud…", saved: "Tersinkron ke cloud", offline: "Offline, disinkron saat online", error: "Gagal sinkron, dicoba lagi otomatis" };
const tg = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

export default function Settings() {
  const { user, mode, signOut } = useAuth();
  const store = useStore();
  const { profile, settings, setSettings, update, toast, importBackup, resetData, sync } = store;
  const setP = (p: Partial<typeof profile>) => update((s) => ({ profile: { ...s.profile, ...p } }));
  const [age, setAge] = useState(String(profile.age));
  const [height, setHeight] = useState(String(profile.heightCm));

  const exportData = () => {
    const state = Object.fromEntries((["v", "profile", "settings", "weightLog", "foodLog", "water", "workouts", "runs", "body", "plan", "onboarded", "updatedAt"] as const).map((k) => [k, store[k]])) as Partial<State>;
    const backup = { app: "jevallene-gym" /* internal id, kept so older backups stay importable */, version: 2, exportedAt: new Date().toISOString(), state, photos: JSON.parse(localStorage.getItem(photoKey(user!.id)) ?? "[]") };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: "application/json" }));
    a.download = `jevallene-health-${isoDay(new Date())}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast("Backup diunduh");
  };
  const importData = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 20e6) return toast("File terlalu besar (maks 20 MB)", "warn");
    let raw: unknown;
    try {
      raw = JSON.parse(await file.text());
    } catch {
      return toast("File bukan JSON", "warn");
    }
    if (!confirm("Ganti semua data akun ini dengan isi backup?")) return;
    const err = importBackup(raw);
    toast(err ? `Gagal impor: ${err}` : "Backup dipulihkan", err ? "warn" : "good");
  };

  return (
    <>
      <PageTitle title="Profil" />
      <Stagger className="grid gap-3 lg:grid-cols-2">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-center gap-4">
            <span className="grid size-14 place-items-center rounded-full bg-accent text-[18px] font-bold text-white">{initials(profile.name)}</span>
            <div className="min-w-0 flex-1 basis-48">
              <p className="truncate text-[17px] font-semibold">{profile.name}</p>
              <p className="truncate text-[13px] text-muted">{user?.email}</p>
              <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-muted">
                <I.cloud width={13} height={13} className={sync === "error" ? "text-warn" : mode === "cloud" ? "text-good" : ""} />
                {mode === "cloud" ? SYNC[sync] : "Mode perangkat: data hanya di browser ini"}
              </p>
            </div>
            <Btn variant="ghost" onClick={() => signOut()}>
              <I.logout width={15} height={15} /> Keluar
            </Btn>
          </div>
        </Card>

        <Card>
          <CardHead title="Data diri" sub="Dipakai untuk menghitung kalori" />
          <div className="flex flex-col gap-3">
            <Field label="Nama" value={profile.name} onChange={(e) => setP({ name: e.target.value.slice(0, 40) })} />
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Usia"
                suffix="th"
                inputMode="numeric"
                value={age}
                onChange={(e) => {
                  setAge(e.target.value);
                  const n = Number(e.target.value);
                  if (n >= 13 && n <= 90) setP({ age: n });
                }}
              />
              <Field
                label="Tinggi"
                suffix="cm"
                inputMode="numeric"
                value={height}
                onChange={(e) => {
                  setHeight(e.target.value);
                  const n = Number(e.target.value);
                  if (n >= 120 && n <= 230) setP({ heightCm: n });
                }}
              />
            </div>
            <Segmented id="sex" label="Jenis kelamin" full value={profile.sex} onChange={(v) => setP({ sex: v })} options={[{ value: "m", label: "Laki-laki" }, { value: "f", label: "Perempuan" }]} />
            <label className="text-[12px] text-muted">
              Aktivitas harian
              <select value={profile.activity} onChange={(e) => setP({ activity: Number(e.target.value) })} className="mt-1 block h-11 w-full rounded-xl border border-line bg-bg px-3 text-[14px] text-fg">
                {ACT.map((a) => (
                  <option key={a.v} value={a.v}>
                    {a.l} · {a.d}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[12px] text-muted">
              Pengalaman latihan
              <select value={profile.experience} onChange={(e) => setP({ experience: e.target.value as typeof profile.experience })} className="mt-1 block h-11 w-full rounded-xl border border-line bg-bg px-3 text-[14px] text-fg">
                {EXP.map((x) => (
                  <option key={x.v} value={x.v}>
                    {x.l} · {x.d}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Card>

        <div className="flex flex-col gap-3">
          <Card>
            <CardHead title="Tujuan" />
            <div className="flex items-center gap-3">
              <div className="min-w-0 flex-1 text-[14px]">
                <b>{GOAL[profile.goal]}</b>
                <span className="text-muted">
                  {" "}· {fmt(profile.weightKg, 1)} kg{profile.goal !== "maintain" && ` → ${fmt(profile.targetKg, 1)} kg`}
                </span>
              </div>
              <Link href="/progress" className="text-[13px] font-semibold text-accent-ink hover:underline">
                Atur
              </Link>
            </div>
            <p className="mt-1 text-[12px] text-muted">Berat diperbarui dari catatan timbang. Hari & tempat latihan diatur di Latihan → Jadwal.</p>
          </Card>

          <Card>
            <CardHead title="Makanan" sub="Menyaring saran menu dan resep" />
            <p className="mb-1.5 text-[12px] text-muted">Alergi</p>
            <div className="mb-3 flex flex-wrap gap-1.5">
              {ALLERGENS.map((a) => (
                <Chip key={a.tag} active={profile.allergies.includes(a.tag)} onClick={() => setP({ allergies: tg(profile.allergies, a.tag) })}>
                  {a.label}
                </Chip>
              ))}
            </div>
            <p className="mb-1.5 text-[12px] text-muted">Tidak suka (tetap bisa dicari)</p>
            <div className="flex flex-wrap gap-1.5">
              {DISLIKES.map((a) => (
                <Chip key={a.tag} active={profile.dislikes.includes(a.tag)} onClick={() => setP({ dislikes: tg(profile.dislikes, a.tag) })}>
                  {a.label}
                </Chip>
              ))}
            </div>
          </Card>
        </div>

        <DevicesCard />

        <Card className="lg:col-span-2">
          <CardHead title="Aplikasi & data" />
          <div className="flex items-center gap-3 border-b border-line pb-3">
            <div className="flex-1">
              <div className="text-[14px] font-medium">Bisa dibuka offline</div>
              <div className="text-[12px] text-muted">Simpan aplikasi di perangkat agar tetap jalan tanpa internet</div>
            </div>
            <Switch on={settings.offline} onChange={(v) => setSettings({ offline: v })} label="Bisa dibuka offline" />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Btn variant="soft" onClick={exportData}>Unduh backup</Btn>
            <label className="inline-flex h-10 cursor-pointer items-center rounded-xl bg-surface-2 px-4 text-[13px] font-semibold hover:bg-line focus-within:ring-2 focus-within:ring-accent">
              Pulihkan backup…
              <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { importData(e.target.files?.[0]); e.target.value = ""; }} />
            </label>
            <Btn
              variant="ghost"
              className="ml-auto !text-accent-ink"
              onClick={() => {
                if (!confirm("Hapus semua data akun ini (berat, latihan, lari, makan, foto) lalu mulai dari awal? Tidak bisa dibatalkan.")) return;
                resetData();
                toast("Semua data dihapus");
              }}
            >
              <I.trash width={14} height={14} /> Hapus semua data
            </Btn>
          </div>
        </Card>
      </Stagger>
    </>
  );
}
