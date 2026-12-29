"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { PwaProvider } from "@/components/providers/PwaProvider";
import { db, DEFAULT_SETTINGS, isIndexedDBAvailable } from "@/lib/db";
import { ensureBuiltInTemplates, getSettings, saveSettings } from "@/lib/repository";
import { userFontFamily } from "@/lib/themes";
import type { AppSettings } from "@/lib/types";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/* Settings                                                                    */
/* -------------------------------------------------------------------------- */

interface SettingsContextValue {
  settings: AppSettings;
  loading: boolean;
  updateSettings: (patch: Partial<AppSettings>) => Promise<AppSettings>;
  refreshSettings: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) throw new Error("useSettings must be used inside AppProviders");
  return context;
}

function SettingsProvider({ children }: { children: ReactNode }) {
  const stored = useLiveQuery(() => db.settings.get("app"), []);
  const [fallback, setFallback] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [loading, setLoading] = useState(true);

  const refreshSettings = useCallback(async () => {
    try {
      const next = await getSettings();
      setFallback(next);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSettings();
  }, [refreshSettings]);

  const settings = useMemo(() => stored ?? fallback, [stored, fallback]);

  useEffect(() => {
    document.documentElement.dataset.appTheme = settings.appTheme;
    document.documentElement.style.colorScheme = settings.appTheme === "midnight" ? "dark" : "light";
    const themeColor =
      settings.appTheme === "midnight"
        ? "#17161a"
        : settings.appTheme === "meadow"
          ? "#edf0e4"
          : "#f5f0e6";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColor);
  }, [settings.appTheme]);

  const updateSettings = useCallback(async (patch: Partial<AppSettings>) => {
    const next = await saveSettings(patch);
    setFallback(next);
    return next;
  }, []);

  return (
    <SettingsContext.Provider value={{ settings, loading, updateSettings, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/* Toasts                                                                      */
/* -------------------------------------------------------------------------- */

type ToastTone = "success" | "error" | "info";
interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (message: string, tone?: ToastTone) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside AppProviders");
  return context;
}

function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, tone: ToastTone = "success") => {
      counter.current += 1;
      const id = counter.current;
      setItems((current) => [...current.slice(-3), { id, message, tone }]);
      window.setTimeout(() => dismiss(id), 3800);
    },
    [dismiss],
  );

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-atomic="false">
        {items.map((item) => (
          <div key={item.id} className={cn("toast-item", `toast-${item.tone}`)} role="status">
            {item.tone === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : item.tone === "error" ? (
              <AlertTriangle className="h-4 w-4 shrink-0" />
            ) : (
              <Info className="h-4 w-4 shrink-0" />
            )}
            <span className="min-w-0 flex-1 text-sm">{item.message}</span>
            <button
              type="button"
              onClick={() => dismiss(item.id)}
              className="rounded-full p-1 opacity-60 transition hover:bg-black/5 hover:opacity-100"
              aria-label="关闭提示"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/* -------------------------------------------------------------------------- */
/* User font loader (FontFace API)                                            */
/* -------------------------------------------------------------------------- */

const loadedFonts = new Set<string>();

function UserFontLoader() {
  const fonts = useLiveQuery(() => db.assets.where("type").equals("font").toArray(), []);

  useEffect(() => {
    if (!fonts?.length) return;
    let cancelled = false;
    async function load() {
      for (const asset of fonts ?? []) {
        if (loadedFonts.has(asset.id)) continue;
        try {
          const buffer = await asset.blob.arrayBuffer();
          const face = new FontFace(userFontFamily(asset.id), buffer);
          await face.load();
          if (cancelled) return;
          document.fonts.add(face);
          loadedFonts.add(asset.id);
        } catch {
          // Broken fonts must never crash the editor; they are simply skipped.
        }
      }
      if (!cancelled) {
        document.documentElement.dataset.fontBust = String(Date.now());
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [fonts]);

  return null;
}

/* -------------------------------------------------------------------------- */
/* Database guard                                                              */
/* -------------------------------------------------------------------------- */

function DatabaseGuard({ children }: { children: ReactNode }) {
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    if (!isIndexedDBAvailable()) {
      setError("当前浏览器无法使用 IndexedDB。请关闭无痕模式，或换用最新的 Chrome、Edge、Firefox 或 Safari。");
      setChecking(false);
      return;
    }
    db.open()
      .then(() => {
        if (active) setChecking(false);
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setError(
          reason instanceof Error
            ? reason.message
            : "无法打开本地数据库。你的私人资料可能被其他标签页占用。",
        );
        setChecking(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (checking) {
    return (
      <div className="pwa-screen text-[var(--ink)]">
        <div className="flex flex-col items-center gap-4">
          <div className="mlu-logo-mark animate-pulse">✦</div>
          <p className="text-sm text-[var(--muted)]">正在打开你的私人宇宙…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="pwa-screen px-6 text-[var(--ink)]">
        <div className="panel max-w-lg p-8 text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--danger-soft)] text-[var(--danger)]">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <p className="label mb-2">LOCAL DATABASE ERROR</p>
          <h1 className="font-display text-3xl">数据库暂时打不开</h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">{error}</p>
          <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
            你的数据仍然保存在这台设备的浏览器里。请先不要清除浏览器数据，尝试关闭其他标签页后重新载入。
          </p>
          <button type="button" className="btn btn-primary mt-6" onClick={() => location.reload()}>
            重新载入
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

/* -------------------------------------------------------------------------- */

function Bootstrap() {
  useEffect(() => {
    void ensureBuiltInTemplates().catch(() => undefined);
  }, []);
  return <UserFontLoader />;
}

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <DatabaseGuard>
      <SettingsProvider>
        <ToastProvider>
          <PwaProvider>
            <Bootstrap />
            {children}
          </PwaProvider>
        </ToastProvider>
      </SettingsProvider>
    </DatabaseGuard>
  );
}
