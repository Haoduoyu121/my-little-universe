"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { withBasePath } from "@/lib/basePath";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

type InstallOutcome = "accepted" | "dismissed" | "unavailable";

interface PwaContextValue {
  canInstall: boolean;
  installed: boolean;
  standalone: boolean;
  isIOS: boolean;
  offlineReady: boolean;
  promptInstall: () => Promise<InstallOutcome>;
}

const PwaContext = createContext<PwaContextValue | null>(null);

export function usePwa(): PwaContextValue {
  const context = useContext(PwaContext);
  if (!context) throw new Error("usePwa must be used inside PwaProvider");
  return context;
}

function detectStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const navigatorWithStandalone = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    navigatorWithStandalone.standalone === true
  );
}

function detectIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function PwaProvider({ children }: { children: ReactNode }) {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);
  const [standalone, setStandalone] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [offlineReady, setOfflineReady] = useState(false);

  useEffect(() => {
    setStandalone(detectStandalone());
    setIsIOS(detectIOS());
    const earlyPrompt = (
      window as Window & { __mluInstallPrompt?: BeforeInstallPromptEvent }
    ).__mluInstallPrompt;
    if (earlyPrompt) {
      setInstallPrompt(earlyPrompt);
      (window as Window & { __mluInstallPrompt?: BeforeInstallPromptEvent }).__mluInstallPrompt =
        undefined;
    }

    const standaloneQuery = window.matchMedia("(display-mode: standalone)");
    const onStandaloneChange = () => setStandalone(detectStandalone());
    standaloneQuery.addEventListener?.("change", onStandaloneChange);

    const onBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as BeforeInstallPromptEvent);
    };
    const onAppInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
      setStandalone(true);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstallPrompt);
    window.addEventListener("appinstalled", onAppInstalled);

    if ("serviceWorker" in navigator) {
      const onControllerChange = () => setOfflineReady(true);
      navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
      if (process.env.NODE_ENV === "production") {
        navigator.serviceWorker
          .register(withBasePath("/sw.js"), { updateViaCache: "none" })
          .then(() => navigator.serviceWorker.ready)
          .then(() => {
            setOfflineReady(true);
          })
          .catch(() => {
            // Offline caching is an enhancement; the local-first app still runs.
          });
      }
      return () => {
        standaloneQuery.removeEventListener?.("change", onStandaloneChange);
        window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
        window.removeEventListener("appinstalled", onAppInstalled);
        navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
      };
    }

    return () => {
      standaloneQuery.removeEventListener?.("change", onStandaloneChange);
      window.removeEventListener("beforeinstallprompt", onBeforeInstallPrompt);
      window.removeEventListener("appinstalled", onAppInstalled);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<InstallOutcome> => {
    if (!installPrompt) return "unavailable";
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === "accepted") {
      setInstalled(true);
      setStandalone(true);
    }
    setInstallPrompt(null);
    return choice.outcome;
  }, [installPrompt]);

  const value = useMemo<PwaContextValue>(
    () => ({
      canInstall: Boolean(installPrompt) && !installed && !standalone,
      installed: installed || standalone,
      standalone,
      isIOS,
      offlineReady,
      promptInstall,
    }),
    [installPrompt, installed, standalone, isIOS, offlineReady, promptInstall],
  );

  return <PwaContext.Provider value={value}>{children}</PwaContext.Provider>;
}
