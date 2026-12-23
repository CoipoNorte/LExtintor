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
    this.busy = true;
    this.title.textContent = title ?? "";
    this.el.classList.add("on");
    this.timer = window.setTimeout(() => {
      try { swap(); } finally { this.open(VEIL.settle); }
    }, VEIL.close);
  }
  private open(frames: number) {
    this.frame = requestAnimationFrame(() => { if (frames > 0) this.open(frames - 1); else this.cancel(); });
  }
  /** Se abre ya; si había un cambio a medias, no llega a ocurrir. */
  cancel() {
    window.clearTimeout(this.timer);
    cancelAnimationFrame(this.frame);
    this.busy = false;
    this.el.classList.remove("on");
  }
  dispose() { this.cancel(); this.el.remove(); }
}
