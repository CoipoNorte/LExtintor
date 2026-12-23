import { useEffect, useRef, useState } from "react";
import { HEROES, type HeroId } from "@/game/hero";

export type HeroPortraits = Record<HeroId, string> | null;

let cache: HeroPortraits = null;
let pending: Promise<Record<HeroId, string>> | null = null;

/** Lazily renders every playable character with its real 3D model, once per session. */
export function useHeroPortraits(first: HeroId): HeroPortraits {
  const lead = useRef(first);
  const [portraits, setPortraits] = useState<HeroPortraits>(cache);

  useEffect(() => {
    if (cache) return;
    let cancelled = false;
    const run = () => {
      import("@/game/portrait")
        .then(async ({ renderHeroPortraits }) => {
          if (cancelled) return;
          // Primero el que enseña la portada; los demás, sin estorbar.
          const ids = HEROES.map((hero) => hero.id).sort((a, b) => Number(b === lead.current) - Number(a === lead.current));
          pending ??= renderHeroPortraits(ids, (done) => { if (!cancelled) setPortraits(done); });
          cache = await pending;
          if (!cancelled) setPortraits(cache);
        })
        .catch(() => {
          /* keep the SVG fallback */
        });
    };
    // La portada responde antes de que empiecen los retratos: la espera cuenta desde que el fondo está montado.
    let handle = window.setTimeout(() => { handle = window.setTimeout(run, 1500); }, 0);
    return () => {
      cancelled = true;
      window.clearTimeout(handle);
    };
  }, []);

  return portraits;
}
