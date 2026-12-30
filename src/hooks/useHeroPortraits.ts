/// <reference types="vite/client" />
import version from "../../Version?raw";
import { useEffect, useState } from "react";
import { HEROES, type HeroId } from "@/game/actors/hero";

export type HeroPortraits = Partial<Record<HeroId, string>> | null;

/** El retrato de portada se guarda entre visitas: dibujarlo cuesta casi un segundo. Cambia con la versión, por si cambió el modelo. */
const KEY = "raton-bombero:retrato:v1";
function recall(): Partial<Record<HeroId, string>> {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as { version?: unknown; id?: unknown; image?: unknown } | null;
    const hero = HEROES.find(({ id }) => id === raw?.id);
    if (hero && raw?.version === version.trim() && typeof raw.image === "string" && raw.image.startsWith("data:image/png")) return { [hero.id]: raw.image };
  } catch { /* se dibuja de nuevo */ }
  return {};
}
function keep(id: HeroId) {
  if (!cache[id]) return;
  try { localStorage.setItem(KEY, JSON.stringify({ version: version.trim(), id, image: cache[id] })); } catch { /* sin sitio: se dibuja la próxima vez */ }
}

let cache: Partial<Record<HeroId, string>> = recall();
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
    if (ids.every((id) => cache[id])) { keep(first); return; }
    let cancelled = false;
    const run = () => {
      queue = queue.then(async () => {
        const { renderHeroPortraits } = await import("@/game/actors/portrait");
        const missing = ids.filter((id) => !cache[id]);
        if (cancelled || !missing.length) return;
        await renderHeroPortraits(missing, (done) => { cache = { ...cache, ...done }; if (!cancelled) setPortraits({ ...cache }); return !cancelled; });
        keep(first);
      }).catch(() => { /* se queda el dibujo plano */ });
    };
    const handle = window.setTimeout(run, all ? 0 : 2500);
    return () => { cancelled = true; window.clearTimeout(handle); };
  }, [first, all]);
  return portraits;
}
