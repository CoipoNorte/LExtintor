/**
 * Ritmo de fotogramas. Decide en qué refresco de pantalla se dibuja para cumplir
 * el límite elegido y devuelve el tiempo que ha pasado de verdad: el juego va a
 * la misma velocidad a 24 que a 60 fps, aunque el teléfono no dé abasto.
 */
export class FramePacer {
  private interval = 1000 / 60;
  private last = 0;
  private due = 0;

  constructor(now: number, fps = 60) {
    this.setFps(fps, now);
  }

  setFps(fps: number, now: number) {
    this.interval = 1000 / fps;
    this.reset(now);
  }

  /** Tras una pausa: el tiempo parado no cuenta. */
  reset(now: number) {
    this.last = now;
    this.due = now + this.interval;
  }

  /** Segundos desde el último fotograma dibujado, o null si aún no toca. */
  step(now: number): number | null {
    // Los refrescos nunca llegan clavados: unos milisegundos antes también vale.
    if (now < this.due - 3) return null;
    const dt = Math.max(0, (now - this.last) / 1000);
    this.last = now;
    this.due += this.interval;
    if (this.due <= now) this.due = now + this.interval;
    return Math.min(0.1, dt);
  }

  /** Cuánto se retrasa el dibujo respecto al ritmo elegido (1 = lo cumple). */
  load(averageDt: number): number {
    return (averageDt * 1000) / this.interval;
  }
}
/** Un paso de juego nunca dura más que esto: un fotograma largo se reparte en varios. */
export const MAX_STEP = 1 / 40 + 0.0005;
