import { useCallback, useEffect, useState } from "react";

type WebkitElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type WebkitDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};

function currentFullscreenElement(): Element | null {
  const doc = document as WebkitDocument;
  return doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export function useFullscreen() {
  const [supported, setSupported] = useState(
    () =>
      typeof document.documentElement.requestFullscreen === "function" ||
      typeof (document.documentElement as WebkitElement).webkitRequestFullscreen === "function"
  );
  const [isFullscreen, setIsFullscreen] = useState(() => currentFullscreenElement() !== null);

  useEffect(() => {
    const update = () => {
      setIsFullscreen(currentFullscreenElement() !== null);
      setSupported(
        typeof document.documentElement.requestFullscreen === "function" ||
          typeof (document.documentElement as WebkitElement).webkitRequestFullscreen === "function"
      );
    };
    document.addEventListener("fullscreenchange", update);
    document.addEventListener("webkitfullscreenchange", update);
    return () => {
      document.removeEventListener("fullscreenchange", update);
      document.removeEventListener("webkitfullscreenchange", update);
    };
  }, []);

  const toggleFullscreen = useCallback(async () => {
    const doc = document as WebkitDocument;
    try {
      if (currentFullscreenElement()) {
        if (doc.exitFullscreen) await doc.exitFullscreen();
        else if (doc.webkitExitFullscreen) await doc.webkitExitFullscreen();
      } else {
        const el = document.documentElement as WebkitElement;
        if (el.requestFullscreen) await el.requestFullscreen();
        else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen();
      }
    } catch {
      // El navegador puede bloquear pantalla completa; no pasa nada.
    }
  }, []);

  return { supported, isFullscreen, toggleFullscreen };
}
