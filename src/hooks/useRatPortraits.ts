import { useEffect, useState } from "react";
import type { MouseColorId } from "@/game/rat";

export type RatPortraits = Record<MouseColorId, string> | null;

const SKINS: MouseColorId[] = ["cream", "gray", "cocoa"];
let cache: RatPortraits = null;

/** Lazily renders the real 3D Momo for each fur colour, once per session. */
export function useRatPortraits(): RatPortraits {
  const [portraits, setPortraits] = useState<RatPortraits>(cache);

  useEffect(() => {
    if (cache) return;
    let cancelled = false;
    const run = () => {
      import("@/game/portrait")
        .then(({ renderRatPortraits }) => {
          if (cancelled) return;
          cache = renderRatPortraits(SKINS);
          setPortraits(cache);
        })
        .catch(() => {
          /* keep the SVG fallback */
        });
    };
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const handle = idle ? idle(run, { timeout: 600 }) : window.setTimeout(run, 80);
    return () => {
      cancelled = true;
      if (!idle) window.clearTimeout(handle);
    };
  }, []);

  return portraits;
}
