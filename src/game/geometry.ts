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