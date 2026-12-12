import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Backend, Lang, Profile } from "./types";
import { translate, translateError } from "./i18n";
import { errCode } from "./lib/util";

export type AuthMode = "signin" | "signup" | "forgot" | "newpw";
export interface Toast { id: number; msg: string; kind: "ok" | "err" }

export interface AppCtx {
  backend: Backend;
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string | number>) => string;
  errText: (e: unknown) => string;
  profile: Profile | null;
  ready: boolean;
  joined: number[];
  progress: Record<number, number>;
  reloadMine: () => Promise<void>;
  toast: (msg: string, kind?: "ok" | "err") => void;
  toasts: Toast[];
  authMode: AuthMode | null;
  openAuth: (m?: AuthMode) => void;
  closeAuth: () => void;
  profileOpen: boolean;
  openProfile: () => void;
  closeProfile: () => void;
}

const Ctx = createContext<AppCtx | null>(null);
export const useApp = (): AppCtx => {
  const c = useContext(Ctx);
  if (!c) throw new Error("AppProvider missing");
  return c;
};

const LANG_KEY = "ms_lang";
function initialLang(): Lang {
  try {
    const s = localStorage.getItem(LANG_KEY);
    if (s === "de" || s === "en") return s;
  } catch { /* storage blocked */ }
  return navigator.language?.toLowerCase().startsWith("de") ? "de" : "en";
}

export function AppProvider({ backend, children }: { backend: Backend; children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [ready, setReady] = useState(false);
  const [joined, setJoined] = useState<number[]>([]);
  const [progress, setProgress] = useState<Record<number, number>>({});
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const seq = useRef(0);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try { localStorage.setItem(LANG_KEY, l); } catch { /* ignore */ }
  }, []);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  const t = useCallback((k: string, v?: Record<string, string | number>) => translate(lang, k, v), [lang]);
  const errText = useCallback((e: unknown) => translateError(lang, errCode(e)), [lang]);

  const toast = useCallback((msg: string, kind: "ok" | "err" = "ok") => {
    const id = ++seq.current;
    setToasts((x) => [...x.slice(-3), { id, msg, kind }]);
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), kind === "err" ? 6000 : 3800);
  }, []);

  const reloadMine = useCallback(async () => {
    try {
      const p = await backend.currentProfile();
      setProfile(p);
      if (p) {
        const [j, pr] = await Promise.all([backend.myJoined(), backend.myProgress()]);
        setJoined(j);
        setProgress(pr);
      } else {
        setJoined([]);
        setProgress({});
      }
    } catch (e) {
      console.error(e);
    }
  }, [backend]);

  useEffect(() => {
    let alive = true;
    reloadMine().finally(() => alive && setReady(true));
    const off = backend.onAuthChange((ev) => {
      if (ev === "PASSWORD_RECOVERY") setAuthMode("newpw");
      reloadMine();
    });
    return () => { alive = false; off(); };
  }, [backend, reloadMine]);

  const value = useMemo<AppCtx>(() => ({
    backend, lang, setLang, t, errText, profile, ready, joined, progress, reloadMine, toast, toasts,
    authMode, openAuth: (m = "signin") => setAuthMode(m), closeAuth: () => setAuthMode(null),
    profileOpen, openProfile: () => setProfileOpen(true), closeProfile: () => setProfileOpen(false),
  }), [backend, lang, setLang, t, errText, profile, ready, joined, progress, reloadMine, toast, toasts, authMode, profileOpen]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

/** Small async loader hook used by pages. */
export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]): { data: T | null; loading: boolean; error: unknown; reload: () => void } {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    fn().then(
      (d) => { if (alive) { setData(d); setError(null); setLoading(false); } },
      (e) => { if (alive) { setError(e); setLoading(false); } },
    );
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, n]);
  return { data, loading, error, reload: () => setN((x) => x + 1) };
}
