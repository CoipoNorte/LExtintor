export interface Rect {
  x: number;
  z: number;
  w: number;
  d: number;
}

export function blocksPoint(rects: readonly Rect[], x: number, z: number, radius = 0.3) {
  return rects.some((r) =>
    x > r.x - r.w / 2 - radius && x < r.x + r.w / 2 + radius &&
    z > r.z - r.d / 2 - radius && z < r.z + r.d / 2 + radius
  );
}

/** Slab intersection: solid walls block water and heat, not low furniture. */
export function clearLine(walls: readonly Rect[], x: number, z: number, tx: number, tz: number) {
  const dx = tx - x;
  const dz = tz - z;
  for (const wall of walls) {
    let enter = 0;
    let leave = 1;
    const minX = wall.x - wall.w / 2 - 0.025;
    const maxX = wall.x + wall.w / 2 + 0.025;
    const minZ = wall.z - wall.d / 2 - 0.025;
    const maxZ = wall.z + wall.d / 2 + 0.025;
    if (Math.abs(dx) < 0.00001) {
      if (x < minX || x > maxX) continue;
    } else {
      const a = (minX - x) / dx;
      const b = (maxX - x) / dx;
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    if (Math.abs(dz) < 0.00001) {
      if (z < minZ || z > maxZ) continue;
    } else {
      const a = (minZ - z) / dz;
      const b = (maxZ - z) / dz;
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    if (enter <= leave && enter < 1 && leave > 0) return false;
  }
  return true;
}

type Round = { x: number; z: number; r: number };
/** Cuadrícula de lo ocupado: cada intento mira solo su casilla, no el mapa entero. */
export function crowdGrid(solids: readonly Round[], room: number) {
  const CELL = 3, taken = new Map<number, Round[]>();
  const at = (v: number) => Math.floor(v / CELL) + 512;
  const book = (s: Round) => {
    const r = s.r + room;
    for (let i = at(s.x - r); i <= at(s.x + r); i++) for (let k = at(s.z - r); k <= at(s.z + r); k++) {
      const list = taken.get(i * 1024 + k);
      if (list) list.push(s); else taken.set(i * 1024 + k, [s]);
    }
  };
  solids.forEach(book);
  return { book, busy: (x: number, z: number) => !!taken.get(at(x) * 1024 + at(z))?.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < (s.r + room) ** 2) };
}
