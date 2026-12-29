/**
 * Caminar tocando el suelo: se busca un camino hasta el dedo y se sigue solo.
 * Con el dedo apoyado, se va detrás de él. Sirve igual para el ratón y para los
 * letreros que ofrecen llevarte.
 */
export interface Spot { x: number; z: number }
/** Cerca del final se afloja el paso; a esto se da por llegado. */
const REACH = 0.22, EASE = 0.7;
/** Tanto rato sin avanzar es que algo estorba. */
const STUCK = 1.1;

export class TapWalk<T = unknown> {
  goal: Spot | null = null;
  /** Lo que se quería tocar, para hacerlo al llegar. */
  aim: T | null = null;
  /** Lo último que se pidió, por si hay que buscar otra ruta. */
  last: { goal: Spot; aim: T | null } | null = null;
  private path: Spot[] = [];
  private k = 0;
  private still = 0;
  private best = Infinity;
  constructor(private route: (from: Spot, to: Spot) => Spot[] | null) {}
  get active() { return this.goal !== null; }
  /** Falso si no hay por dónde llegar. */
  go(from: Spot, to: Spot, aim: T | null = null): boolean {
    const path = this.route(from, to);
    if (!path?.length) { this.stop(); return false; }
    this.path = path; this.k = 0; this.goal = path[path.length - 1]; this.aim = aim; this.still = 0; this.best = Infinity; this.last = { goal: this.goal, aim };
    return true;
  }
  stop() { this.goal = null; this.aim = null; this.path = []; }
  /** Rumbo de este instante en el suelo, de 0 a 1; `arrived` cuando se llega y `lost` si algo no deja pasar. */
  steer(at: Spot, dt: number): { x: number; z: number; arrived?: T | true; lost?: boolean } {
    while (this.k < this.path.length - 1 && Math.hypot(this.path[this.k].x - at.x, this.path[this.k].z - at.z) < 0.45) { this.k++; this.best = Infinity; }
    const to = this.path[this.k];
    if (!to) return { x: 0, z: 0 };
    const [dx, dz] = [to.x - at.x, to.z - at.z], d = Math.hypot(dx, dz), last = this.k === this.path.length - 1;
    if (last && d < REACH) { const { aim } = this; this.stop(); return { x: 0, z: 0, arrived: aim ?? true }; }
    if (d < this.best - 0.02) { this.best = d; this.still = 0; } else if ((this.still += dt) > STUCK) { this.stop(); return { x: 0, z: 0, lost: true }; }
    const pace = last ? Math.max(0.35, Math.min(1, d / EASE)) : 1;
    return { x: (dx / d) * pace, z: (dz / d) * pace };
  }
}
