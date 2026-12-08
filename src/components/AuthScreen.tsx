"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState, type FormEvent } from "react";
import { useAuth, validEmail } from "@/lib/auth";
import { HeroArt } from "./Art";
import { I } from "./icons";
import { Logo } from "./Shell";
import { Btn, Field, Segmented } from "./ui";

const FEATURES = [
  ["Latihan dan makan yang menyesuaikan", "Program otomatis, target kalori dihitung ulang dari tren beratmu"],
  ["Rutinitas skincare sesuai kulitmu", "Pagi dan malam berbasis bahan, bahan aktif dijadwal bergantian"],
  ["Gaya dan parfum", "Palet warna dari undertone, lemari, OOTD, dan parfum sesuai acara"],
  ["Jadwal perawatan rutin", "Diingatkan saat waktunya ganti sikat gigi, potong rambut, maskeran"],
];

export function AuthScreen() {
  const { signIn, signUp, signInGoogle, resetPassword, mode } = useAuth();
  const [tab, setTab] = useState<"in" | "up" | "reset">("in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [sent, setSent] = useState<"" | "confirm" | "reset">("");

  const problems = [
    tab === "up" && name.trim().length < 2 && "Isi nama (min. 2 huruf)",
    !validEmail(email) && "Email belum valid",
    tab !== "reset" && pw.length < 6 && "Kata sandi min. 6 karakter",
  ].filter(Boolean) as string[];

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (problems.length) return setErr(problems[0]);
    setBusy(true);
    setErr("");
    const r = tab === "in" ? await signIn(email, pw) : tab === "up" ? await signUp(name, email, pw) : await resetPassword(email);
    setBusy(false);
    if (r === "CONFIRM") setSent("confirm");
    else if (r) setErr(r);
    else if (tab === "reset") setSent("reset");
  };

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      {/* brand side */}
      <section className="relative hidden overflow-hidden border-r border-line bg-surface lg:flex lg:flex-col lg:justify-between lg:p-10">
        <div className="grid-lines pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative flex items-center gap-2">
          <Logo />
          <span className="display text-[16px]">Jevallene Health</span>
        </div>
        <div className="relative">
          <HeroArt className="mx-auto w-full max-w-md [@media(max-height:820px)]:max-w-[240px]" />
          <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="display mt-4 text-[34px] leading-[1.05]">
            Tubuh, kulit, dan gaya.
            <br />
            <span className="text-accent-ink">Satu rencana glow up.</span>
          </motion.h1>
          <ul className="mt-5 grid gap-2.5">
            {FEATURES.map(([t, d], i) => (
              <motion.li key={t} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 + i * 0.1 }} className="flex gap-3">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-accent/15 text-accent-ink">
                  <I.check width={11} height={11} />
                </span>
                <span className="text-[13px]">
                  <b className="font-semibold">{t}</b>
                  <span className="block text-muted">{d}</span>
                </span>
              </motion.li>
            ))}
          </ul>
        </div>
        <p className="relative text-[11px] text-muted">Estimasi kesehatan dan saran skincare bersifat umum, bukan pengganti saran dokter.</p>
      </section>

      {/* form side */}
      <section className="flex flex-col justify-center px-5 py-10 sm:px-10">
        <div className="mx-auto w-full max-w-sm">
          <div className="mb-6 flex flex-col items-center text-center lg:hidden">
            <HeroArt className="-mb-4 w-64" />
            <div className="flex items-center gap-2">
              <Logo />
              <span className="display text-[17px]">Jevallene Health</span>
            </div>
          </div>

          <AnimatePresence mode="wait">
            {sent ? (
              <motion.div key="sent" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-center">
                <span className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-accent/15 text-accent-ink">
                  <I.mail width={26} height={26} />
                </span>
                <h2 className="display text-[22px]">Cek emailmu</h2>
                <p className="mt-2 text-[13px] text-muted">
                  {sent === "confirm" ? "Kami mengirim tautan konfirmasi ke " : "Tautan untuk membuat kata sandi baru dikirim ke "}
                  <b className="text-fg">{email}</b>. Buka tautannya, lalu kembali ke sini.
                </p>
                <Btn variant="ghost" className="mt-6 w-full" onClick={() => { setSent(""); setTab("in"); }}>
                  Kembali ke halaman masuk
                </Btn>
              </motion.div>
            ) : (
              <motion.div key="form" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <h2 className="display text-[24px]">{tab === "in" ? "Selamat datang kembali" : tab === "up" ? "Buat akun" : "Lupa kata sandi"}</h2>
                <p className="mb-5 mt-1 text-[13px] text-muted">{tab === "in" ? "Masuk untuk melanjutkan rencanamu." : tab === "up" ? "Gratis. Datamu tersimpan aman di akunmu." : "Masukkan email akunmu, kami kirim tautan reset."}</p>

                {tab !== "reset" && (
                  <div className="mb-4">
                    <Segmented id="auth" label="Masuk atau daftar" full value={tab} onChange={(v) => { setTab(v); setErr(""); }} options={[{ value: "in", label: "Masuk" }, { value: "up", label: "Daftar" }]} />
                  </div>
                )}

                <form onSubmit={submit} className="grid gap-3" noValidate>
                  <AnimatePresence initial={false}>
                    {tab === "up" && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
                        <Field label="Nama" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama panggilan" />
                      </motion.div>
                    )}
                  </AnimatePresence>
                  <Field label="Email" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="nama@email.com" />
                  {tab !== "reset" && (
                    <div className="relative">
                      <Field label="Kata sandi" type={show ? "text" : "password"} autoComplete={tab === "up" ? "new-password" : "current-password"} value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Min. 6 karakter" className="[&_input]:pr-11" />
                      <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"} className="absolute bottom-0 right-0 grid size-11 place-items-center text-muted hover:text-fg">
                        {show ? <I.eyeOff width={17} height={17} /> : <I.eye width={17} height={17} />}
                      </button>
                    </div>
                  )}

                  <AnimatePresence>
                    {err && (
                      <motion.p role="alert" initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0, x: [0, -6, 6, -3, 0] }} exit={{ opacity: 0 }} transition={{ x: { duration: 0.35 } }} className="rounded-lg bg-accent/10 px-3 py-2 text-[12px] text-accent-ink">
                        {err}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  <Btn type="submit" size="lg" disabled={busy} className="mt-1 w-full">
                    {busy ? <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 0.8, ease: "linear" }} className="size-4 rounded-full border-2 border-white/40 border-t-white" /> : tab === "in" ? "Masuk" : tab === "up" ? "Buat akun" : "Kirim tautan reset"}
                  </Btn>
                </form>

                {tab === "in" && mode === "cloud" && (
                  <button onClick={() => { setTab("reset"); setErr(""); }} className="mt-3 w-full text-center text-[12px] text-muted hover:text-fg">
                    Lupa kata sandi?
                  </button>
                )}
                {tab === "reset" && (
                  <button onClick={() => { setTab("in"); setErr(""); }} className="mt-3 w-full text-center text-[12px] text-muted hover:text-fg">
                    Kembali ke masuk
                  </button>
                )}

                {mode === "cloud" && tab !== "reset" && (
                  <>
                    <div className="my-4 flex items-center gap-3 text-[11px] text-muted">
                      <span className="h-px flex-1 bg-line" /> atau <span className="h-px flex-1 bg-line" />
                    </div>
                    <Btn variant="ghost" size="lg" className="w-full" onClick={async () => { const r = await signInGoogle(); if (r) setErr(r); }}>
                      <I.google width={17} height={17} /> Lanjut dengan Google
                    </Btn>
                  </>
                )}

                {mode === "local" && (
                  <p className="mt-5 rounded-xl bg-surface-2 px-3 py-2.5 text-[11px] leading-relaxed text-muted">
                    <b className="text-fg">Mode perangkat.</b> Server login belum terhubung, jadi akun dan data disimpan di browser ini saja. Kata sandi disimpan dalam bentuk hash, bukan teks asli.
                  </p>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>
    </div>
  );
}
