import { useCallback, useEffect, useRef, useState } from "react";
import type { ToastItem } from "@/components/hud/GameHud";

/** Avisos cortos: nunca más de dos, y duran lo que se tarda en leerlos. */
export function useToasts() {
  const timers = useRef<number[]>([]);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const addToast = useCallback((message: string, kind: ToastItem["kind"] = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-1), { id, message, kind }]);
    timers.current.push(window.setTimeout(() => setToasts((prev) => prev.filter((toast) => toast.id !== id)), Math.max(2600, 1200 + message.length * 48)));
  }, []);
  const clearToasts = useCallback(() => setToasts([]), []);
  useEffect(() => () => { timers.current.forEach((timer) => clearTimeout(timer)); }, []);
  return { toasts, addToast, clearToasts };
}
