"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import type { Key } from "@/lib/i18n";
import { CommandPalette } from "./CommandPalette";
import { I } from "./icons";

const NAV: { href: string; key: Key; icon: keyof typeof I }[] = [
  { href: "/", key: "dashboard", icon: "grid" },
  { href: "/workout", key: "workout", icon: "logo" },
  { href: "/running", key: "running", icon: "run" },
  { href: "/nutrition", key: "nutrition", icon: "bowl" },
  { href: "/health", key: "health", icon: "heart" },
  { href: "/schedule", key: "schedule", icon: "calendar" },
  { href: "/progress", key: "progress", icon: "chart" },
];

const MORE: { href: string; key: Key; icon: keyof typeof I; label?: string }[] = [
  { href: "/health", key: "health", icon: "heart" },
  { href: "/schedule", key: "schedule", icon: "calendar" },
  { href: "/progress", key: "progress", icon: "chart" },
  { href: "/settings", key: "settings", icon: "user" },
];

const isActive = (path: string, href: string) => (href === "/" ? path === "/" : path.startsWith(href));

const NOTIFS = [
  { t: "17:30 · Upper A dimulai 30 menit lagi", s: "Workout" },
  { t: "Minum air: kamu 1 gelas di belakang target", s: "Hidrasi" },
  { t: "PR baru! Back Squat 105 kg", s: "Progres" },
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const store = useStore();
  const { t, settings, setSettings, toasts } = store;
  const [notif, setNotif] = useState(false);
  const [more, setMore] = useState(false);
  const [cmdk, setCmdk] = useState(false);

  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setCmdk((v) => !v); }
      else if (e.key === "/" && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) { e.preventDefault(); setCmdk(true); }
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);
  // service worker only in production: in dev it would cache HMR bundles; "Mode offline" in Settings turns it off
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    if (settings.offline)
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then((reg) => {
          const urls = performance.getEntriesByType("resource").map((e) => e.name).filter((u) => u.startsWith(`${location.origin}/_next/static/`));
          reg.active?.postMessage({ type: "precache", urls });
        })
        .catch(() => {});
    else navigator.serviceWorker.getRegistrations().then((rs) => rs.forEach((r) => r.unregister()));
  }, [settings.offline]);
  const [scrolled, setScrolled] = useState(false);
  const bare = path.startsWith("/running/live") || path.startsWith("/onboarding");

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  if (bare) return <>{children}<Toasts toasts={toasts} /></>;

  return (
    <>
      <Backdrop />
      <header className={`sticky top-0 z-40 border-b transition-colors duration-300 ${scrolled ? "border-line bg-bg/75 backdrop-blur-xl" : "border-transparent"}`}>
        <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between gap-3 px-4 sm:px-6">
          <Link href="/" aria-label="Jevallene Gym" className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-full border-[1.5px] border-accent text-accent">
              <I.logo width={14} height={14} />
            </span>
            <span className="display text-[14px] leading-none">
              Jevallene <span className="text-accent">Gym</span>
            </span>
          </Link>

          <nav aria-label="Navigasi utama" className="hidden items-center gap-0.5 xl:flex">
            {NAV.map((n) => {
              const on = isActive(path, n.href);
              return (
                <Link key={n.href} href={n.href} aria-current={on ? "page" : undefined} className={`relative px-3 py-2 text-[13px] font-medium transition-colors ${on ? "text-fg" : "text-muted hover:text-fg"}`}>
                  {t(n.key)}
                  {on && <motion.span layoutId="nav-line" className="absolute inset-x-3 -bottom-[9px] h-[2px] rounded-full bg-accent" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-0.5">
            <button onClick={() => setCmdk(true)} aria-label={`${t("search")} (Ctrl+K)`} className="hidden h-8 items-center gap-2 rounded-md border border-line px-2.5 text-[12px] text-muted transition-colors hover:text-fg md:flex">
              <I.search width={14} height={14} /> Cari… <kbd className="rounded bg-surface-2 px-1 text-[10px]">Ctrl K</kbd>
            </button>
            <span className="md:hidden">
              <IconBtn label={t("search")} onClick={() => setCmdk(true)}>
                <I.search width={18} height={18} />
              </IconBtn>
            </span>
            <div className="relative">
              <IconBtn label={`${t("notifications")}, ${NOTIFS.length}`} onClick={() => setNotif((v) => !v)}>
                <I.bell width={18} height={18} />
                <span className="absolute right-2 top-2 size-1.5 rounded-full bg-accent" />
              </IconBtn>
              <AnimatePresence>
                {notif && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16 }}
                    className="absolute right-0 top-11 w-72 rounded-xl border border-line bg-surface p-1.5 shadow-xl"
                  >
                    {NOTIFS.map((n, i) => (
                      <motion.div key={i} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.05 }} className="rounded-lg px-3 py-2 hover:bg-fg/5">
                        <div className="text-[11px] font-medium text-accent-ink">{n.s}</div>
                        <div className="text-sm">{n.t}</div>
                      </motion.div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
            <button
              onClick={() => setSettings({ lang: settings.lang === "id" ? "en" : "id" })}
              aria-label="Bahasa / Language"
              className="hidden h-8 rounded-md px-2 text-[12px] font-semibold hover:bg-fg/5 sm:block"
            >
              <span className={settings.lang === "id" ? "text-fg" : "text-muted"}>ID</span>
              <span className="text-muted"> · </span>
              <span className={settings.lang === "en" ? "text-fg" : "text-muted"}>EN</span>
            </button>
            <IconBtn label={t("theme")} onClick={() => setSettings({ theme: settings.theme === "dark" ? "light" : "dark" })}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span key={settings.theme} initial={{ rotate: -90, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }} exit={{ rotate: 90, opacity: 0 }} transition={{ duration: 0.2 }}>
                  {settings.theme === "dark" ? <I.moon width={18} height={18} /> : <I.sun width={18} height={18} />}
                </motion.span>
              </AnimatePresence>
            </IconBtn>
            <Link href="/settings" aria-label={t("profileSettings")} className="ml-1 grid size-8 place-items-center rounded-full bg-accent text-[11px] font-bold text-white">
              {store.profile.name.slice(0, 2).toUpperCase()}
            </Link>
          </div>
        </div>
      </header>

      {/* keyed entrance only: App Router swaps children immediately, so an exit animation would show the new page */}
        <motion.main
          key={path}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-[1240px] px-4 pb-24 pt-5 sm:px-6 xl:pb-12"
        >
          {children}
        </motion.main>

      <nav aria-label="Navigasi bawah" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-bg/85 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl xl:hidden">
        <div className="grid h-14 grid-cols-5">
          {NAV.slice(0, 4).map((n) => {
            const on = isActive(path, n.href);
            const Icon = I[n.icon];
            return (
              <Link key={n.key} href={n.href} aria-current={on ? "page" : undefined} className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${on ? "text-accent-ink" : "text-muted"}`}>
                {on && <motion.span layoutId="bottom-bar" className="absolute top-0 h-[2px] w-8 rounded-full bg-accent" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <Icon width={19} height={19} />
                <span className="relative">{t(n.key)}</span>
              </Link>
            );
          })}
          <button onClick={() => setMore(true)} aria-expanded={more} className={`relative flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium ${MORE.some((m) => isActive(path, m.href)) ? "text-accent-ink" : "text-muted"}`}>
            {MORE.some((m) => isActive(path, m.href)) && <motion.span layoutId="bottom-bar" className="absolute top-0 h-[2px] w-8 rounded-full bg-accent" />}
            <I.grid width={19} height={19} />
            <span className="relative">{t("more")}</span>
          </button>
        </div>
      </nav>
      <AnimatePresence>
        {more && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMore(false)} className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm xl:hidden" />
            <motion.div role="dialog" aria-modal="true" aria-label={t("more")} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 400, damping: 38 }}
              className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border-t border-line bg-surface p-4 pb-[calc(16px+env(safe-area-inset-bottom))] xl:hidden">
              <div className="mx-auto mb-3 h-1 w-9 rounded-full bg-line" />
              <div className="grid grid-cols-2 gap-2">
                {MORE.map((m, i) => {
                  const Icon = I[m.icon];
                  return (
                    <motion.div key={m.href} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 + i * 0.04 }}>
                      <Link href={m.href} onClick={() => setMore(false)} className={`flex h-16 items-center gap-3 rounded-xl px-3.5 text-sm font-medium ${isActive(path, m.href) ? "bg-accent text-white" : "bg-surface-2"}`}>
                        <Icon />
                        {m.label ?? t(m.key)}
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
              <button onClick={() => setSettings({ lang: settings.lang === "id" ? "en" : "id" })} className="mt-2 h-11 w-full rounded-xl border border-line text-[13px] font-medium">
                Bahasa: {settings.lang === "id" ? "Indonesia → English" : "English → Indonesia"}
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      <CommandPalette open={cmdk} onClose={() => setCmdk(false)} />
      <Toasts toasts={toasts} />
    </>
  );
}

function IconBtn({ children, label, onClick }: { children: ReactNode; label: string; onClick?: () => void }) {
  return (
    <motion.button whileTap={{ scale: 0.9 }} onClick={onClick} aria-label={label} className="relative grid size-8 place-items-center rounded-md text-muted transition-colors hover:bg-fg/5 hover:text-fg">
      {children}
    </motion.button>
  );
}

function Toasts({ toasts }: { toasts: { id: number; text: string }[] }) {
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 flex-col items-center gap-2 xl:bottom-8">
      <AnimatePresence>
        {toasts.map((x) => (
          <motion.div
            key={x.id}
            initial={{ opacity: 0, y: 20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            className="flex items-center gap-2 rounded-lg border border-line bg-surface px-3.5 py-2 text-[13px] font-medium shadow-xl"
          >
            <span className="grid size-5 place-items-center rounded-full bg-accent text-white">
              <I.check width={12} height={12} />
            </span>
            {x.text}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

function Backdrop() {
  return <div aria-hidden className="pointer-events-none fixed -top-48 left-1/2 -z-10 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-accent/[0.07] blur-[120px]" />;
}
