import { useLayoutEffect, useRef } from "react";
import { audio } from "@/game/audio/audio";

/**
 * Entrada y salida de menús y avisos, como un papelito que se pega y se
 * despega. Al desmontarse deja una copia muda del elemento, que se levanta y
 * se va: lo de verdad ya no está y nada se puede pulsar dos veces.
 */
export function usePeel<T extends HTMLElement>({ sound = 1, pop = sound }: { sound?: number; pop?: number } = {}) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (pop) audio.office("pop", pop);
    return () => {
      if (sound) audio.office("peel", sound);
      const box = node.getBoundingClientRect();
      if (!box.width || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const ghost = node.cloneNode(true) as HTMLElement;
      for (const el of [ghost, ...ghost.querySelectorAll<HTMLElement>("*")]) for (const name of ["id", "role", "data-testid", "aria-label", "aria-live", "aria-modal"]) el.removeAttribute(name);
      const { font, color, letterSpacing } = getComputedStyle(node);
      Object.assign(ghost.style, {
        font, color, letterSpacing, position: "fixed", boxSizing: "border-box", margin: "0", left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, bottom: "auto", right: "auto",
      });
      ghost.setAttribute("aria-hidden", "true");
      ghost.inert = true;
      ghost.classList.add("peeling");
      document.body.append(ghost);
      window.setTimeout(() => ghost.remove(), 260);
    };
    // Solo al aparecer y al irse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
}
