import { useEffect, useState } from "react";
import { HEROES, type HeroId } from "@/game/hero";

export type HeroPortraits = Record<HeroId, string> | null;

let cache: HeroPortraits = null;
let pending: Promise<Record<HeroId, string>> | null = null;

/** Lazily renders every playable character with its real 3D model, once per session. */
export function useHeroPortraits(): HeroPortraits {
  const [portraits, setPortraits] = useState<HeroPortraits>(cache);

  useEffect(() => {
    if (cache) return;
    let cancelled = false;
    const run = () => {
      import("@/game/portrait")
        .then(async ({ renderHeroPortraits }) => {
          if (cancelled) return;
          pending ??= renderHeroPortraits(HEROES.map((hero) => hero.id));
          cache = await pending;
          if (!cancelled) setPortraits(cache);
        })
        .catch(() => {
          /* keep the SVG fallback */
        });
    };
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    const handle = idle ? idle(run, { timeout: 1500 }) : window.setTimeout(run, 80);
    return () => {
      cancelled = true;
      if (!idle) window.clearTimeout(handle);
    };
  }, []);

  return portraits;
}
