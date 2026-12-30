import { blocksPoint, type Rect } from "../world/geometry";
import type { LevelDef } from "../world/levelTypes";
import { findPath } from "../world/levelShape";

/**
 * Buu: alguien con una sábana que aparece en una esquina cuando se remolonea por
 * un piso ya despejado. Si se le insiste, se va atravesando el muro de fuera.
 */
export const BUU_AFTER = 70;
/** Cuando ya hay amistad, se asoma antes. */
export const BUU_FRIEND_AFTER = 40;
export const BUU_GOAL = 3;
/** Charlas completas que hacen falta para cada premio, contando desde la primera. */
export const BUU_PRIZES = [[BUU_GOAL, "buu"], [6, "buu-plumas"], [10, "buu-floral"]] as const;
/** Lo que toca ganar con `count` charlas, de uno en uno y en orden. */
export const buuPrize = (count: number, owned: ReadonlySet<string>) => BUU_PRIZES.find(([need, id]) => count >= need && !owned.has(id))?.[1] ?? null;
const KEY = "raton-bombero:buu:v1";

export function buuCount(): number {
  try { return Math.max(0, Number(localStorage.getItem(KEY)) || 0); } catch { return 0; }
}
export function countBuu(): number {
  const next = buuCount() + 1;
  try { localStorage.setItem(KEY, String(next)); } catch { /* sin almacenamiento */ }
  return next;
}

/** Esquina pegada al muro exterior, a la que se pueda llegar y fuera de la vista. */
export function buuCorner(level: LevelDef, from: { x: number; z: number }, colliders: Rect[]) {
  const minX = Math.min(...level.rooms.map((r) => r.x0));
  const maxX = Math.max(...level.rooms.map((r) => r.x1));
  const minZ = Math.min(...level.rooms.map((r) => r.z0));
  const maxZ = Math.max(...level.rooms.map((r) => r.z1));
  const options: Array<{ x: number; z: number; outX: number; outZ: number }> = [];
  for (const room of level.rooms) {
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const x = sx < 0 ? room.x0 + 1.4 : room.x1 - 1.4;
      const z = sz < 0 ? room.z0 + 1.4 : room.z1 - 1.4;
      const outX = Math.abs((sx < 0 ? room.x0 : room.x1) - (sx < 0 ? minX : maxX)) < 0.6 ? sx : 0;
      const outZ = outX ? 0 : Math.abs((sz < 0 ? room.z0 : room.z1) - (sz < 0 ? minZ : maxZ)) < 0.6 ? sz : 0;
      const away = Math.hypot(x - from.x, z - from.z);
      if ((outX || outZ) && away > 4.5 && away < 14 && !blocksPoint(colliders, x, z, 0.32)) options.push({ x, z, outX, outZ });
    }
  }
  while (options.length) {
    const spot = options.splice(Math.floor(Math.random() * options.length), 1)[0];
    if (findPath(level, from, spot, colliders)) return spot;
  }
  return null;
}
