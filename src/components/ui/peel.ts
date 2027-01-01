import { useLayoutEffect, useRef } from "react";
import { audio } from "@/game/audio/audio";

/** Con el telón cerrado nadie ve irse nada. */
const covered = () => !!document.querySelector(".scene-veil.on");
/** La copia es solo dibujo: ni se pulsa, ni se lee, ni la encuentra nadie. */
function mute(ghost: HTMLElement) {
  for (const el of [ghost, ...ghost.querySelectorAll<HTMLElement>("*")]) for (const name of ["id", "role", "data-testid", "data-hud", "aria-label", "aria-live", "aria-modal"]) el.removeAttribute(name);
  ghost.setAttribute("aria-hidden", "true");
  ghost.inert = true;
}

/** Lo que se retira de la pantalla se desvanece en su sitio en vez de desaparecer: marcador, mandos, rótulos y premios. */
export function useLinger<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    return () => {
      const home = node.parentElement;
      if (!home || covered() || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const ghost = node.cloneNode(true) as HTMLElement;
      mute(ghost);
      ghost.classList.add("leaving");
      home.append(ghost);
      window.setTimeout(() => ghost.remove(), 200);
    };
  }, []);
  return ref;
}

/**
 * Entrada y salida de menús y avisos, como un papelito que se pega y se
 * despega. Al desmontarse deja una copia muda del elemento, que se levanta y
 * se va: lo de verdad ya no está y nada se puede pulsar dos veces.
 */
export function usePeel<T extends HTMLElement>({ sound = 1, pop = sound, still = false }: { sound?: number; pop?: number; /** Se desvanece en su sitio: primero las letras, después el papel. */ still?: boolean } = {}) {
  const ref = useRef<T>(null);
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (pop) audio.office("pop", pop);
    return () => {
      if (sound && !covered()) audio.office("peel", sound);
      const box = node.getBoundingClientRect();
      if (!box.width || covered() || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      const ghost = node.cloneNode(true) as HTMLElement;
      mute(ghost);
      const { font, color, letterSpacing, background, borderRadius, padding, boxShadow, textAlign } = getComputedStyle(node);
      // Fuera de su sitio pierde los estilos de su contenedor: se los lleva puestos.
      if (still) Object.assign(ghost.style, { background, borderRadius, padding, boxShadow, textAlign });
      Object.assign(ghost.style, {
        font, color, letterSpacing, position: "fixed", boxSizing: "border-box", margin: "0", left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px`, bottom: "auto", right: "auto",
      });
      ghost.classList.remove("toast-in");
      ghost.classList.add(still ? "fading" : "peeling");
      document.body.append(ghost);
      window.setTimeout(() => ghost.remove(), still ? 520 : 260);
    };
    // Solo al aparecer y al irse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return ref;
}
