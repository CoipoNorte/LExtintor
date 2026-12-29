import { useCallback, useEffect, useRef, useState } from "react";
import { readProgress, writeProgress, type RunSave } from "@/game/save/progress";

export type SaveStatus = "loading" | "empty" | "saving" | "saved" | "error";

export function useProgress() {
  const [savedRun, setSavedRun] = useState<RunSave | null>(null);
  const [status, setStatus] = useState<SaveStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const mounted = useRef(false);
  const revision = useRef(0);
  const retryAfter = useRef(0);

  useEffect(() => {
    mounted.current = true;
    let cancelled = false;
    const rev = revision.current;
    // Si el arranque tiene ocupado al dispositivo, la primera lectura puede agotar
    // su tiempo: se reintenta antes de dar la partida por perdida.
    const read = (left: number): ReturnType<typeof readProgress> => readProgress().catch(async (reason: unknown) => {
      if (left <= 0 || cancelled) throw reason;
      await new Promise((resolve) => window.setTimeout(resolve, 350));
      return read(left - 1);
    });
    void read(3).then((snapshot) => {
      if (cancelled || rev !== revision.current) return;
      setSavedRun(snapshot);
      setStatus(snapshot ? "saved" : "empty");
    }).catch((reason: unknown) => {
      if (cancelled) return;
      setStatus("error");
      setError(reason instanceof Error ? reason.message : "Guardado local no disponible.");
    }).finally(() => {
      if (!cancelled) setReady(true);
    });
    return () => { cancelled = true; mounted.current = false; };
  }, []);

  const persist = useCallback(async (snapshot: RunSave | null, force = false) => {
    if (snapshot && !force && Date.now() < retryAfter.current) return false;
    const rev = ++revision.current;
    if (mounted.current) setStatus("saving");
    try {
      await writeProgress(snapshot);
      retryAfter.current = 0;
      if (mounted.current && rev === revision.current) {
        setSavedRun(snapshot);
        setStatus(snapshot ? "saved" : "empty");
        setError(null);
      }
      return true;
    } catch (reason: unknown) {
      retryAfter.current = Date.now() + 3000;
      if (mounted.current && rev === revision.current) {
        setStatus("error");
        setError(reason instanceof Error ? reason.message : "No se pudo guardar. Comprueba el espacio del navegador.");
      }
      return false;
    }
  }, []);

  return { savedRun, status, error, ready, persist };
}