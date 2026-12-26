import type { Rect } from "./geometry";

const CELL = 4;
/** Radio máximo que cubre cada casilla; con uno mayor se miran todos. */
const REACH = 0.6;

/** Bultos por casillas: en un mapa grande, cada choque mira solo lo que tiene al lado. */
export class SolidGrid {
  private cells = new Map<number, Rect[]>();
  private readonly none: Rect[] = [];
  private readonly count: number;

  constructor(private solids: readonly Rect[]) {
    this.count = solids.length;
    for (const s of solids) {
      const [x0, x1] = [Math.floor((s.x - s.w / 2 - REACH) / CELL), Math.floor((s.x + s.w / 2 + REACH) / CELL)];
      const [z0, z1] = [Math.floor((s.z - s.d / 2 - REACH) / CELL), Math.floor((s.z + s.d / 2 + REACH) / CELL)];
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
        const key = x * 4096 + z;
        const cell = this.cells.get(key);
        if (cell) cell.push(s); else this.cells.set(key, [s]);
      }
    }
  }

  /** Vale mientras la lista sea la misma y nadie le añada nada. */
  fits(solids: readonly Rect[]) { return solids === this.solids && solids.length === this.count; }

  near(x: number, z: number, radius: number): readonly Rect[] {
    return radius > REACH ? this.solids : this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)) ?? this.none;
  }
}
