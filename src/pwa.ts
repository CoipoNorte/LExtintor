import { useCallback, useEffect, useState } from "react";

interface InstallEvent extends Event {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

declare global {
  interface WindowEventMap {
    beforeinstallprompt: InstallEvent;
  }
}

export type InstallState = "ready" | "manual" | "installed" | "unavailable" | "unsupported";
export interface InstallOptions {
  state: InstallState;
  installed: boolean;
  install: () => Promise<void>;
}

export function useInstall(): InstallOptions {
  const [promptEvent, setPromptEvent] = useState<InstallEvent | null>(null);
  const [installed, setInstalled] = useState(() =>
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true);
  const [used, setUsed] = useState(false);
  const [supported, setSupported] = useState(() => "serviceWorker" in navigator);

  useEffect(() => {
    const prompt = (event: InstallEvent) => {
      event.preventDefault();
      setPromptEvent(event);
    };
    const installedListener = (event: Event) => {
      event.preventDefault();
      setInstalled(true);
      setPromptEvent(null);
    };
    window.addEventListener("beforeinstallprompt", prompt);
    window.addEventListener("appinstalled", installedListener);
    return () => {
      window.removeEventListener("beforeinstallprompt", prompt);
      window.removeEventListener("appinstalled", installedListener);
    };
  }, []);

  useEffect(() => {
    if (!supported || !("serviceWorker" in navigator && window.isSecureContext)) {
      setSupported(false);
      return;
    }
    navigator.serviceWorker.register("./sw.js", { scope: "./" }).then((registration) =>
      registration.update()).catch(() => setSupported(false));
  }, [supported]);

  const install = useCallback(async () => {
    if (!promptEvent || used || installed) return;
    setUsed(true);
    const { outcome } = await promptEvent.prompt().catch(() => ({ outcome: undefined as "accepted" | "dismissed" | undefined }));
    if (outcome === "accepted") setInstalled(true);
    setPromptEvent(null);
  }, [promptEvent, used, installed]);

  const state: InstallState = installed ? "installed"
    : promptEvent && !used ? "ready"
    : !supported || !window.isSecureContext ? "unsupported"
    : "manual";

  return { state, installed, install };
}
