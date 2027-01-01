import { type RefObject, useCallback } from "react";
import { flushSync } from "react-dom";
import type { Act } from "@/game/dialogue/acts";
import type { VeilKind } from "@/game/render/veil";
import type { GameEngine } from "@/game/engine";

export interface Cut { title?: string; kind?: VeilKind; act?: Act | null }

/**
 * Cambiar de pantalla sin cortes: se cierra el telón del motor, cambia todo
 * detrás y se abre. Un cambio dentro de otro ocurre en el momento.
 */
export function useScene(engineRef: RefObject<GameEngine | null>) {
  return useCallback((swap: () => void, { title, kind = "fade", act = null }: Cut = {}) => {
    const veil = engineRef.current?.veil;
    // Con el telón ya cerrándose por otra cosa no se pierde el cambio: se hace ahora.
    if (!veil || veil.busy && !veil.changing) { swap(); return; }
    veil.cover(title ?? null, veil.changing ? swap : () => flushSync(swap), act ? "act" : kind, act);
  }, [engineRef]);
}
