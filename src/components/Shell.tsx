"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { useStore, type Sync } from "@/lib/store";
import { AuthScreen } from "./AuthScreen";
import { CommandPalette } from "./CommandPalette";
import { I } from "./icons";
import { Onboarding } from "./Onboarding";
import { EASE, IconBtn } from "./ui";

export const NAV: { href: string; label: string; icon: keyof typeof I; also?: string[] }[] = [
  { href: "/", label: "Beranda", icon: "home" },
  { href: "/workout", label: "Tubuh", icon: "logo", also: ["/running", "/nutrition"] },
  { href: "/skin", label: "Kulit", icon: "sparkle" },
  { href: "/style", label: "Gaya", icon: "shirt" },
  { href: "/progress", label: "Progres", icon: "chart" },
];
/** Second row under "Tubuh": the three body pages share one tab. */
const BODY = [
  { href: "/workout", label: "Latihan" },
  { href: "/running", label: "Lari" },
  { href: "/nutrition", label: "Makan" },
];

const isActive = (path: string, n: { href: string; also?: string[] }) => (n.href === "/" ? path === "/" : [n.href, ...(n.also ?? [])].some((h) => path.startsWith(h)));

export function Shell({ children }: { children: ReactNode }) {
  const auth = useAuth();
  const store = useStore();
  const path = usePathname();
  // the intro plays once per app open (full load); client navigation keeps Shell mounted
  const [intro, setIntro] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setIntro(false), INTRO_MS);
    return () => clearTimeout(t);
  }, []);

  // service worker only in production: in dev it would cache HMR bundles
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    if (store.settings.offline)
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => {
          const urls = performance.getEntriesByType("resource").map((e) => e.name).filter((u) => u.startsWith(`${location.origin}/_next/static/`));
          reg.active?.postMessage({ type: "precache", urls });
        })
        .catch(() => {});
    else navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
  }, [store.settings.offline]);

  let screen: ReactNode;
  if (intro || !auth.ready || (auth.user && !store.ready)) screen = <Splash key="splash" />;
  else if (!auth.user) screen = <AuthScreen key="auth" />;
  else if (!store.onboarded) screen = <Onboarding key="onb" />;
  else if (path.startsWith("/running/live")) screen = <div key="bare">{children}</div>;
  else screen = <AppChrome key="app">{children}</AppChrome>;

  return (
    <>
      <AnimatePresence mode="wait">
        <motion.div key={(screen as { key?: string }).key} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
          {screen}
        </motion.div>
      </AnimatePresence>
      <Toasts />
    </>
  );
}

function AppChrome({ children }: { children: ReactNode }) {
  const path = usePathname();
  const { profile, sync, settings, setSettings } = useStore();
  const [cmdk, setCmdk] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdk((v) => !v);
      } else if (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        e.preventDefault();
        setCmdk(true);
      }
    };
    const sc = () => setScrolled(window.scrollY > 4);
    sc();
    window.addEventListener("keydown", on);
    window.addEventListener("scroll", sc, { passive: true });
    return () => {
      window.removeEventListener("keydown", on);
      window.removeEventListener("scroll", sc);
    };
  }, []);

  return (
    <>
      <header className={`sticky top-0 z-40 border-b transition-colors duration-300 ${scrolled ? "border-line bg-bg/85 backdrop-blur-2xl" : "border-transparent"}`}>
        <div className="mx-auto flex h-14 max-w-[1120px] items-center gap-3 px-4 sm:px-6">
          <Link href="/" aria-label="Jevallene Health, beranda" className="flex items-center gap-2">
            <Logo />
            <span className="display hidden text-[15px] sm:inline">Jevallene</span>
          </Link>

          <nav aria-label="Navigasi utama" className="ml-4 hidden items-center gap-0.5 md:flex">
            {NAV.map((n) => {
              const on = isActive(path, n);
              return (
                <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`relative rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${on ? "text-fg" : "text-muted hover:text-fg"}`}>
                  {on && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-lg bg-surface-2" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <span className="relative">{n.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="ml-auto flex items-center gap-0.5">
            <button onClick={() => setCmdk(true)} aria-label="Cari (Ctrl+K)" className="hidden h-9 items-center gap-2 rounded-xl bg-surface-2 px-3 text-[12px] text-muted transition-colors hover:text-fg lg:flex">
              <I.search width={14} height={14} /> Cari latihan, makanan…
              <kbd className="rounded bg-bg px-1 text-[10px]">Ctrl K</kbd>
            </button>
            <IconBtn label="Cari" onClick={() => setCmdk(true)} className="lg:hidden">
              <I.search width={18} height={18} />
            </IconBtn>
            <SyncDot sync={sync} />
            <IconBtn label={settings.theme === "dark" ? "Tema terang" : "Tema gelap"} onClick={() => setSettings({ theme: settings.theme === "dark" ? "light" : "dark" })}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={settings.theme} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.18 }}>
                  {settings.theme === "dark" ? <I.moon width={17} height={17} /> : <I.sun width={17} height={17} />}
                </motion.span>
              </AnimatePresence>
            </IconBtn>
            <Link href="/settings" aria-label="Profil dan pengaturan" className={`ml-1 grid size-8 place-items-center rounded-full text-[11px] font-bold text-white transition-shadow ${path.startsWith("/settings") ? "bg-accent ring-2 ring-accent/40 ring-offset-2 ring-offset-bg" : "bg-accent"}`}>
              {initials(profile.name)}
            </Link>
          </div>
        </div>
      </header>

      {/* keyed entrance only: App Router swaps children immediately, so an exit animation would show the new page */}
      {BODY.some((b) => path.startsWith(b.href)) && (
        <nav aria-label="Bagian tubuh" className="mx-auto flex w-full max-w-[1120px] gap-1 px-4 pt-3 sm:px-6">
          {BODY.map((b) => {
            const on = path.startsWith(b.href);
            return (
              <Link key={b.href} href={b.href} aria-current={on ? "page" : undefined} className={`rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${on ? "bg-fg text-bg" : "bg-surface-2 text-muted hover:text-fg"}`}>
                {b.label}
              </Link>
            );
          })}
        </nav>
      )}
      <motion.main key={path} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} className="mx-auto w-full max-w-[1120px] px-4 pb-28 pt-4 sm:px-6 md:pb-12">
        {children}
      </motion.main>

      {/* fade under the floating bar so scrolled content never shows in the gap below it */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-[calc(96px+env(safe-area-inset-bottom))] bg-gradient-to-t from-bg via-bg/90 to-transparent md:hidden" />
      <nav aria-label="Navigasi bawah" className="glass fixed inset-x-3 bottom-[calc(10px+env(safe-area-inset-bottom))] z-40 rounded-[26px] bg-bg/95 md:hidden">
        <div className="grid h-16 grid-cols-5">
          {NAV.map((n) => {
            const on = isActive(path, n);
            const Icon = I[n.icon];
            return (
              <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`relative flex flex-col items-center justify-center gap-1 text-[10px] font-medium transition-colors ${on ? "text-fg" : "text-muted"}`}>
                {on && <motion.span layoutId="tab-pill" className="absolute top-2 h-8 w-14 rounded-full bg-accent/15" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <Icon width={20} height={20} className={`relative ${on ? "text-accent-ink" : ""}`} />
                <span className="relative">{n.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
      <CommandPalette open={cmdk} onClose={() => setCmdk(false)} />
    </>
  );
}

export const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("") || "?";

/** Jevallene mark (same as innssaan.my.id): dark disc, red ring, white J with a red dot. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} fill="none" aria-hidden className="shrink-0">
      <rect width="64" height="64" rx="32" fill="#0B0B0E" />
      <circle cx="32" cy="32" r="28" stroke="#E5142A" strokeWidth="2.5" strokeOpacity="0.85" />
      <path d="M36.5 18V37.5C36.5 42.4706 32.4706 46.5 27.5 46.5C23.8 46.5 20.8 44.3 19.6 41" stroke="#FAFAFA" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="36.5" cy="18" r="2.2" fill="#E5142A" />
    </svg>
  );
}

function SyncDot({ sync }: { sync: Sync }) {
  const m: Record<Sync, [string, string]> = {
    local: ["bg-muted", "Tersimpan di perangkat ini"],
    saving: ["bg-warn animate-pulse", "Menyimpan ke cloud…"],
    saved: ["bg-good", "Tersinkron ke cloud"],
    offline: ["bg-warn", "Offline: disimpan di perangkat, sinkron saat online"],
    error: ["bg-accent", "Gagal sinkron, akan dicoba lagi"],
  };
  const [c, l] = m[sync];
  return (
    <span className="group relative grid size-9 place-items-center" role="status" aria-label={l}>
      <I.cloud width={17} height={17} className="text-muted" />
      <span className={`absolute right-2 top-2 size-1.5 rounded-full ${c}`} />
      <span className="pointer-events-none absolute right-0 top-10 z-50 hidden w-max max-w-56 glass rounded-lg bg-bg/95 px-2.5 py-1.5 text-[11px] group-hover:block">{l}</span>
    </span>
  );
}

const INTRO_MS = 2200;
const WORD = "Jevallene";

/** Opening screen: logo in the middle with a heartbeat running through it, brand line pinned to the bottom. */
function Splash() {
  return (
    <div className="relative flex min-h-dvh flex-col items-center overflow-hidden" role="status" aria-label="Jevallene by Innssaan, memuat">
      <motion.div aria-hidden className="absolute left-1/2 top-1/2 size-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/15 blur-3xl" initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.4, ease: EASE }} />

      <div className="relative grid w-full flex-1 place-items-center">
        {/* heartbeat across the whole width, passing behind the logo */}
        <svg viewBox="0 0 400 60" preserveAspectRatio="none" className="absolute inset-x-0 top-1/2 h-14 w-full -translate-y-1/2" aria-hidden>
          <motion.path d="M0 30 H70 L80 30 L88 6 L100 54 L110 16 L118 40 L124 30 H400" fill="none" stroke="var(--accent)" strokeWidth={2} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0, opacity: 0 }} animate={{ pathLength: 1, opacity: [0, 0.9, 0.9] }} transition={{ delay: 0.2, duration: 1.3, ease: EASE }} />
        </svg>
        <div className="relative grid place-items-center">
          {[0, 0.55].map((d) => (
            <motion.span key={d} aria-hidden className="absolute size-24 rounded-full border-2 border-accent" initial={{ opacity: 0 }} animate={{ scale: [1, 2], opacity: [0.55, 0] }} transition={{ delay: 0.6 + d, duration: 1.5, repeat: Infinity, repeatDelay: 0.2, ease: "easeOut" }} />
          ))}
          <motion.div className="rounded-full" initial={{ scale: 0, rotate: -120 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 240, damping: 15 }}>
            <motion.div animate={{ scale: [1, 1.06, 1] }} transition={{ delay: 1.1, duration: 0.9, repeat: Infinity, repeatDelay: 0.3 }}>
              <Logo size={96} />
            </motion.div>
          </motion.div>
        </div>
      </div>

      <div className="relative flex flex-col items-center gap-3 pb-[calc(40px+env(safe-area-inset-bottom))]">
        <div className="h-0.5 w-32 overflow-hidden rounded-full bg-surface-2" aria-hidden>
          <motion.div className="h-full origin-left bg-accent" initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: INTRO_MS / 1000, ease: "easeInOut" }} />
        </div>
        <p className="flex items-baseline gap-2">
          <span className="display flex text-[22px] leading-none">
            {WORD.split("").map((c, i) => (
              <motion.span key={i} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.5 + i * 0.045, type: "spring", stiffness: 380, damping: 22 }}>
                {c}
              </motion.span>
            ))}
          </span>
          <motion.span initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 1.05, duration: 0.5, ease: EASE }} className="text-[14px] text-fg/70">
            by <span className="font-semibold text-accent-ink">Innssaan</span>
          </motion.span>
        </p>
      </div>
    </div>
  );
}

function Toasts() {
  const { toasts } = useStore();
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-24 left-1/2 z-[70] flex w-max max-w-[92vw] -translate-x-1/2 flex-col items-center gap-2 md:bottom-6">
      <AnimatePresence>
        {toasts.map((x) => (
          <motion.div key={x.id} layout initial={{ opacity: 0, y: 16, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.97 }} transition={{ type: "spring", stiffness: 500, damping: 32 }} className="flex items-center gap-2 glass rounded-2xl bg-bg/95 px-3 py-2 text-[13px] font-medium">
            <span className={`grid size-5 shrink-0 place-items-center rounded-full text-white ${x.tone === "warn" ? "bg-warn" : "bg-accent"}`}>{x.tone === "warn" ? "!" : <I.check width={11} height={11} />}</span>
            {x.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
