"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase } from "./supabase";

export type User = { id: string; email: string; name: string };
type Result = string | null; // error message, or null on success

interface AuthCtx {
  user: User | null;
  ready: boolean;
  /** "cloud" = Supabase, "local" = accounts kept on this device until keys are configured */
  mode: "cloud" | "local";
  signIn: (email: string, password: string) => Promise<Result>;
  signUp: (name: string, email: string, password: string) => Promise<Result>;
  signInGoogle: () => Promise<Result>;
  resetPassword: (email: string) => Promise<Result>;
  signOut: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

/* ---------- device-only accounts (fallback without Supabase keys) ---------- */

const ACCOUNTS = "jevallene-gym:accounts";
const SESSION = "jevallene-gym:session";
type LocalAccount = User & { salt: string; hash: string };

const accounts = (): LocalAccount[] => {
  try {
    return JSON.parse(localStorage.getItem(ACCOUNTS) ?? "[]");
  } catch {
    return [];
  }
};
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function hashPw(password: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt: new TextEncoder().encode(salt), iterations: 120_000, hash: "SHA-256" }, key, 256);
  return hex(bits);
}

/* ---------- messages ---------- */

const ID_ERRORS: [RegExp, string][] = [
  [/invalid login credentials/i, "Email atau kata sandi salah"],
  [/email not confirmed/i, "Email belum dikonfirmasi. Cek kotak masuk emailmu"],
  [/already registered|already exists/i, "Email ini sudah terdaftar. Silakan masuk"],
  [/password should be at least/i, "Kata sandi minimal 6 karakter"],
  [/rate limit|too many/i, "Terlalu banyak percobaan. Coba lagi beberapa menit lagi"],
  [/provider is not enabled/i, "Login Google belum diaktifkan di Supabase"],
  [/fetch|network/i, "Tidak ada koneksi internet"],
];
const idMsg = (m: string) => ID_ERRORS.find(([r]) => r.test(m))?.[1] ?? m;
export const validEmail = (e: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e.trim());

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const mode = supabase ? "cloud" : "local";

  useEffect(() => {
    if (supabase) {
      const toUser = (u: { id: string; email?: string; user_metadata?: { name?: string; full_name?: string } } | undefined | null): User | null =>
        u ? { id: u.id, email: u.email ?? "", name: u.user_metadata?.name ?? u.user_metadata?.full_name ?? "" } : null;
      supabase.auth.getSession().then(({ data }) => {
        setUser(toUser(data.session?.user));
        setReady(true);
      });
      const { data } = supabase.auth.onAuthStateChange((_e, s) => setUser(toUser(s?.user)));
      return () => data.subscription.unsubscribe();
    }
    const id = localStorage.getItem(SESSION);
    const a = accounts().find((x) => x.id === id);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time read of the device session
    setUser(a ? { id: a.id, email: a.email, name: a.name } : null);
    setReady(true);
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<Result> => {
    email = email.trim().toLowerCase();
    if (supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      return error ? idMsg(error.message) : null;
    }
    const a = accounts().find((x) => x.email === email);
    if (!a || (await hashPw(password, a.salt)) !== a.hash) return "Email atau kata sandi salah";
    localStorage.setItem(SESSION, a.id);
    setUser({ id: a.id, email: a.email, name: a.name });
    return null;
  }, []);

  const signUp = useCallback(async (name: string, email: string, password: string): Promise<Result> => {
    email = email.trim().toLowerCase();
    if (supabase) {
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { name: name.trim() }, emailRedirectTo: location.origin } });
      if (error) return idMsg(error.message);
      // with "Confirm email" on, there is no session until the link is clicked
      return data.session ? null : "CONFIRM";
    }
    if (accounts().some((x) => x.email === email)) return "Email ini sudah terdaftar. Silakan masuk";
    const salt = crypto.randomUUID();
    const a: LocalAccount = { id: crypto.randomUUID(), email, name: name.trim(), salt, hash: await hashPw(password, salt) };
    localStorage.setItem(ACCOUNTS, JSON.stringify([...accounts(), a]));
    localStorage.setItem(SESSION, a.id);
    setUser({ id: a.id, email, name: a.name });
    return null;
  }, []);

  const signInGoogle = useCallback(async (): Promise<Result> => {
    if (!supabase) return "Login Google butuh Supabase. Untuk sekarang pakai email";
    const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin } });
    return error ? idMsg(error.message) : null;
  }, []);

  const resetPassword = useCallback(async (email: string): Promise<Result> => {
    if (!supabase) return "Reset kata sandi butuh Supabase. Akun di perangkat ini tidak bisa dipulihkan";
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: location.origin });
    return error ? idMsg(error.message) : null;
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    else localStorage.removeItem(SESSION);
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, ready, mode, signIn, signUp, signInGoogle, resetPassword, signOut }) as AuthCtx, [user, ready, mode, signIn, signUp, signInGoogle, resetPassword, signOut]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth outside AuthProvider");
  return c;
}
