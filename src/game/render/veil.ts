import type { Act } from "../dialogue/acts";
import { nextQuip } from "../dialogue/quips";
import { ACT_ART } from "./actArt";

/**
 * Las cinco transiciones del juego. Se cierra, cambia lo de detrás cuando ya no
 * se ve nada y se abre con la escena nueva dibujada: ni saltos ni botones a
 * destiempo. Lo usan el motor y la interfaz, siempre el mismo.
 *
 * - `curtain`: llegar a un lugar, con su nombre.
 * - `iris`: entrar o salir de un local, casa, carpa o cueva.
 * - `wipe`: abrir y cerrar un minijuego.
 * - `fade`: entre pantallas de la aplicación y al dormir.
 * - `act`: tarjeta de capítulo; espera un momento y se salta con un toque.
 */
export type VeilKind = "curtain" | "iris" | "wipe" | "fade" | "act";
export const VEIL = { close: 320, /** Fotogramas ya dibujados antes de abrir. */ settle: 2, /** Lo que dura a la vista una tarjeta de capítulo. */ card: 3800, /** Y lo que queda, como poco, cuando el mapa ya cargó: cargar congela la pantalla. */ rest: 1800 };

export class Veil {
  private el = document.createElement("div");
  private title = document.createElement("p");
  private quip = document.createElement("small");
  private timer = 0;
  private frame = 0;
  private until = 0;
  private dead = false;
  busy = false;

  constructor(parent: HTMLElement) {
    this.el.className = "scene-veil";
    this.el.dataset.kind = "curtain";
    this.quip.setAttribute("aria-hidden", "true");
    this.el.append(this.title, this.quip);
    this.el.addEventListener("pointerdown", this.hurry);
    window.addEventListener("keydown", this.onKey, true);
    parent.append(this.el);
  }

  get closed() { return this.el.classList.contains("on"); }
  /** La tarjeta de capítulo se lee a gusto, o se salta. */
  private hurry = () => { this.until = 0; };
  /** A medio cambio no vale ninguna tecla: pausaría o elegiría en la escena que se va. */
  private onKey = (event: KeyboardEvent) => {
    if (!this.busy && !this.until || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) this.hurry();
  };

  cover(title: string | null, swap: () => void, kind: VeilKind = "curtain", act: Act | null = null) {
    // Un cambio dentro de otro ocurre ya, con el telón cerrado.
    if (this.swapping) { if (act) this.dress(null, "act", act); else this.name(title); swap(); return; }
    if (this.busy) return;
    cancelAnimationFrame(this.frame);
    this.busy = true;
    this.dress(title, kind, act);
    this.el.classList.add("on");
    this.timer = window.setTimeout(() => {
      this.swapping = true;
      try { swap(); } finally { this.swapping = false; if (this.until) this.until = Math.max(this.until, performance.now() + VEIL.rest); if (!this.dead) this.open(VEIL.settle); }
    }, VEIL.close);
  }
  /** Se cierra de golpe: lo de detrás ya cambió y todavía no se puede dibujar. */
  shut(title: string | null) {
    if (this.swapping) { this.name(title); return; }
    if (this.busy) return;
    this.title.textContent = title ?? "";
    this.el.style.transition = "none";
    this.el.classList.add("on");
    this.waiting = true;
    this.open(VEIL.settle);
  }
  /** Tapado a la espera del primer dibujo. No estorba a quien quiera cambiar de escena otra vez. */
  waiting = false;
  private swapping = false;
  /** Ahora mismo, con todo tapado, está cambiando la escena. */
  get changing() { return this.swapping; }
  /** Mientras diga que sí, el telón no se abre. */
  hold: () => boolean = () => false;
  /** Manda el primer nombre, y la tarjeta de capítulo sobre cualquiera. */
  private name(title: string | null) { if (title && !this.until && !this.title.textContent && this.el.dataset.kind !== "fade") this.title.textContent = title; this.joke(); }
  /** Solo al llegar a un lugar: en una puerta no da tiempo a leerla. */
  private joke() { this.quip.textContent = this.title.textContent && this.el.dataset.kind === "curtain" ? nextQuip() : ""; }
  private dress(title: string | null, kind: VeilKind, act: Act | null) {
    const { el } = this;
    // A la vista no cambia de forma: daría un salto.
    if (this.swapping || getComputedStyle(el).visibility === "hidden") {
      el.style.transition = "none";
      el.classList.remove("gone");
      el.dataset.kind = kind;
      void el.offsetWidth;
      el.style.transition = "";
    }
    this.title.textContent = title ?? "";
    this.joke();
    el.querySelector(".act-card")?.remove();
    this.until = 0;
    if (!act) return;
    this.title.textContent = this.quip.textContent = "";
    const card = document.createElement("div");
    card.className = "act-card";
    card.innerHTML = ACT_ART[act.id];
    for (const [tag, text] of [["span", act.number], ["h2", act.title], ["em", act.line]] as const) { const line = document.createElement(tag); line.textContent = text; card.append(line); }
    el.append(card);
    this.until = performance.now() + VEIL.card;
  }
  private open(frames: number) {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => { if (this.hold() || performance.now() < this.until) this.open(VEIL.settle); else if (frames > 0) this.open(frames - 1); else this.cancel(); });
  }
  /** Se abre ya; si había un cambio a medias, no llega a ocurrir. */
  cancel() {
    window.clearTimeout(this.timer);
    cancelAnimationFrame(this.frame);
    this.busy = false;
    // A medio cambio sigue cerrado: se abre solo al terminar.
    this.waiting = this.swapping && !this.dead;
    if (this.waiting) return;
    this.until = 0;
    this.el.style.transition = "";
    if (this.closed) this.el.classList.add("gone");
    this.el.classList.remove("on");
  }
  dispose() {
    this.dead = true;
    this.cancel();
    window.removeEventListener("keydown", this.onKey, true);
    this.el.remove();
  }
}
