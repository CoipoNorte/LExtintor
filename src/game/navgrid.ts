import { blocksPoint, type Rect } from "./geometry";

export interface NavPoint { x: number; z: number }

/** Rejilla de paso de un mapa. Se calcula una vez y luego cada ruta cuesta muy poco. */
export class NavGrid {
  private readonly step = 0.5;
  private readonly cols: number;
  private readonly rows: number;
  private readonly solid: Uint8Array;
  private readonly from: Int32Array;

  constructor(private width: number, private depth: number, private colliders: readonly Rect[], private radius = 0.34, private centerZ = 0) {
    this.cols = Math.ceil(width / this.step);
    this.rows = Math.ceil(depth / this.step);
    this.solid = new Uint8Array(this.cols * this.rows);
    this.from = new Int32Array(this.solid.length);
    // Cada bulto marca solo las celdas que toca: comprobar todas contra todos costaba un segundo en el bosque.
    const span = (from: number, to: number, half: number, count: number) => [
      Math.max(0, Math.floor((from + half) / this.step - 0.5) + 1), Math.min(count - 1, Math.ceil((to + half) / this.step - 0.5) - 1),
    ];
    for (const r of colliders) {
      const [c0, c1] = span(r.x - r.w / 2 - radius, r.x + r.w / 2 + radius, width / 2, this.cols);
      const [r0, r1] = span(r.z - centerZ - r.d / 2 - radius, r.z - centerZ + r.d / 2 + radius, depth / 2, this.rows);
      for (let row = r0; row <= r1; row++) if (c1 >= c0) this.solid.fill(1, row * this.cols + c0, row * this.cols + c1 + 1);
    }
  }

  private at(index: number): NavPoint {
    return {
      x: (index % this.cols + 0.5) * this.step - this.width / 2,
      z: (Math.floor(index / this.cols) + 0.5) * this.step - this.depth / 2 + this.centerZ,
    };
  }

  /** Celda libre más cercana a un punto, o -1. */
  private cell(x: number, z: number): number {
    const c = Math.max(0, Math.min(this.cols - 1, Math.floor((x + this.width / 2) / this.step)));
    const r = Math.max(0, Math.min(this.rows - 1, Math.floor((z - this.centerZ + this.depth / 2) / this.step)));
    let best = -1;
    let bestDist = Infinity;
    for (let reach = 0; reach <= 5 && best < 0; reach++) {
      for (let dr = -reach; dr <= reach; dr++) for (let dc = -reach; dc <= reach; dc++) {
        if (Math.max(Math.abs(dr), Math.abs(dc)) !== reach) continue;
        const rr = r + dr;
        const cc = c + dc;
        if (rr < 0 || cc < 0 || rr >= this.rows || cc >= this.cols) continue;
        const i = rr * this.cols + cc;
        if (this.solid[i]) continue;
        const p = this.at(i);
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < bestDist) { best = i; bestDist = d; }
      }
    }
    return best;
  }

  nearestFree(x: number, z: number): NavPoint | null {
    const i = this.cell(x, z);
    return i < 0 ? null : this.at(i);
  }

  clear(ax: number, az: number, bx: number, bz: number): boolean {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.2);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (blocksPoint(this.colliders, ax + (bx - ax) * t, az + (bz - az) * t, this.radius - 0.03)) return false;
    }
    return true;
  }

  /** Ruta suavizada hasta el destino (sin el punto de partida), o null si no hay paso. */
  path(from: NavPoint, to: NavPoint): NavPoint[] | null {
    const start = this.cell(from.x, from.z);
    const goal = this.cell(to.x, to.z);
    if (start < 0 || goal < 0) return null;
    this.from.fill(-1);
    this.from[goal] = goal;
    const queue = [goal];
    for (let i = 0; i < queue.length && this.from[start] < 0; i++) {
      const n = queue[i];
      const col = n % this.cols;
      for (const next of [col > 0 ? n - 1 : -1, col < this.cols - 1 ? n + 1 : -1, n - this.cols, n + this.cols]) {
        if (next < 0 || next >= this.solid.length || this.solid[next] || this.from[next] >= 0) continue;
        this.from[next] = n;
        queue.push(next);
      }
    }
    if (this.from[start] < 0) return null;
    const raw = [this.at(start)];
    for (let n = start; n !== goal; n = this.from[n]) raw.push(this.at(this.from[n]));
    const path: NavPoint[] = [];
    let anchor: NavPoint = from;
    for (let i = 0; i < raw.length;) {
      let far = i;
      for (let k = Math.min(raw.length - 1, i + 14); k > i; k--) {
        if (this.clear(anchor.x, anchor.z, raw[k].x, raw[k].z)) { far = k; break; }
      }
      path.push(raw[far]);
      anchor = raw[far];
      i = far + 1;
    }
    return path;
  }
}
