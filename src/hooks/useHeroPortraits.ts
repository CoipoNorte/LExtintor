import { useEffect, useState } from "react";
import { HEROES, type HeroId } from "@/game/actors/hero";

export type HeroPortraits = Partial<Record<HeroId, string>> | null;

let cache: Partial<Record<HeroId, string>> = {};
let queue: Promise<unknown> = Promise.resolve();

/**
 * Retratos con el modelo 3D de verdad, una vez por sesión. Al entrar solo se
 * dibuja el de la portada, y cuando el menú ya responde; los demás esperan a
 * que se abra el armario (`all`): dibujarlos todos retrasaba el arranque.
 */
export function useHeroPortraits(first: HeroId, all: boolean): HeroPortraits {
  const [portraits, setPortraits] = useState<HeroPortraits>(() => ({ ...cache }));
  useEffect(() => {
    const ids = [first, ...(all ? HEROES.map((hero) => hero.id).filter((id) => id !== first) : [])];
    if (ids.every((id) => cache[id])) return;
    let cancelled = false;
    const run = () => {
      queue = queue.then(async () => {
        const { renderHeroPortraits } = await import("@/game/actors/portrait");
        const missing = ids.filter((id) => !cache[id]);
        if (cancelled || !missing.length) return;
        await renderHeroPortraits(missing, (done) => { cache = { ...cache, ...done }; if (!cancelled) setPortraits({ ...cache }); return !cancelled; });
      }).catch(() => { /* se queda el dibujo plano */ });
    };
    const handle = window.setTimeout(run, all ? 0 : 2500);
    return () => { cancelled = true; window.clearTimeout(handle); };
  }, [first, all]);
  return portraits;
}
