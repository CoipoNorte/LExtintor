/**
 * El aro roto de la Reserva: siete piedras caídas. Cuatro vuelven a su sitio
 * cuidando el lugar y tres, superando los desafíos de focos. Entero, lleva al
 * bosque antiguo, el mismo al que se entra por el aro de la Pradera.
 */
export const RING_CARES = 4, RING_TRIALS = 3, RING_STONES = RING_CARES + RING_TRIALS;
export const STONE_RING_KEY = "patitas-aro:v1";
const whole = (v: unknown, max: number) => typeof v === "number" && Number.isInteger(v) && v > 0 ? Math.min(max, v) : 0;

export class StoneRing {
  cares = 0;
  trials = 0;
  static load(): StoneRing {
    const ring = new StoneRing();
    try { const raw = JSON.parse(localStorage.getItem(STONE_RING_KEY) ?? "{}") as Record<string, unknown>; ring.cares = whole(raw.cares, RING_CARES); ring.trials = whole(raw.trials, RING_TRIALS); } catch { /* sin guardado o dañado: el aro sigue roto */ }
    return ring;
  }
  private store() { try { localStorage.setItem(STONE_RING_KEY, JSON.stringify({ cares: this.cares, trials: this.trials })); } catch { /* sin almacenamiento */ } }
  /** Piedras ya en su sitio. */
  get laid() { return this.cares + this.trials; }
  get mended() { return this.laid >= RING_STONES; }
  /** Desafío que toca; hechos los tres, se repite el grande. */
  get next() { return Math.min(RING_TRIALS - 1, this.trials); }
  /** El gran incendio espera a que el lugar esté cuidado: sin agua ni senderos limpios no se resiste. */
  get ready() { return this.trials < RING_TRIALS - 1 || this.cares >= RING_CARES; }
  tend(cares: number) { this.cares = Math.min(RING_CARES, cares); this.store(); }
  /** Verdadero si ese desafío puso una piedra nueva. */
  pass(trial: number): boolean { if (trial !== this.trials) return false; this.trials++; this.store(); return true; }
  /** Pruebas: deja hechos esos desafíos. */
  rig(trials: number) { this.trials = trials; this.store(); }
}
export const stoneRing = StoneRing.load();
