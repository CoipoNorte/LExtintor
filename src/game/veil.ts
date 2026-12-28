/**
 * Telón entre escenas. Se cierra, cambia lo de detrás cuando ya no se ve nada
 * y se abre con la escena nueva dibujada: ni saltos ni botones a destiempo.
 */
export const VEIL = { close: 320, /** Fotogramas ya dibujados antes de abrir. */ settle: 2 };

export class Veil {
  private el = document.createElement("div");
  private title = document.createElement("p");
  private timer = 0;
  private frame = 0;
  busy = false;

  constructor(parent: HTMLElement) {
    this.el.className = "scene-veil";
    this.el.append(this.title);
    parent.append(this.el);
  }

  cover(title: string | null, swap: () => void) {
    if (this.busy) return;
    cancelAnimationFrame(this.frame);
    this.busy = true;
    this.title.textContent = title ?? "";
    this.el.classList.add("on");
    this.timer = window.setTimeout(() => {
      this.swapping = true;
      try { swap(); } finally { this.swapping = false; this.open(VEIL.settle); }
    }, VEIL.close);
  }
  /** Se cierra de golpe: lo de detrás ya cambió y todavía no se puede dibujar. */
  shut(title: string | null) {
    if (this.busy) return;
    if (!this.swapping) this.title.textContent = title ?? "";
    this.el.style.transition = "none";
    this.el.classList.add("on");
    this.waiting = true;
    this.open(VEIL.settle);
  }
  /** Tapado a la espera del primer dibujo. No estorba a quien quiera cambiar de escena otra vez. */
  waiting = false;
  private swapping = false;
  /** Mientras diga que sí, el telón no se abre. */
  hold: () => boolean = () => false;
  private open(frames: number) {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => { if (this.hold()) this.open(VEIL.settle); else if (frames > 0) this.open(frames - 1); else this.cancel(); });
  }
  /** Se abre ya; si había un cambio a medias, no llega a ocurrir. */
  cancel() {
    window.clearTimeout(this.timer);
    cancelAnimationFrame(this.frame);
    this.busy = this.waiting = false;
    this.el.style.transition = "";
    this.el.classList.remove("on");
  }
  dispose() { this.cancel(); this.el.remove(); }
}
