import type { FurnitureDef, FurnitureKind, LevelDef } from "../world/levelTypes";
import { levelColliders } from "../world/levelShape";
import type { Mood } from "./wallDecor";

/**
 * Rincones con vida para las salas grandes: cada uno es una escena pequeña ya
 * compuesta (alfombra, muebles y adornos). Buscan solos el hueco más amplio y
 * dejan pasillo por los cuatro lados.
 */
type Bit = readonly [kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, variant?: number, rot?: number];
interface Corner { w: number; d: number; bits: readonly Bit[] }
const Q = Math.PI / 2;
const CORNERS: Record<string, Corner> = {
  living: { w: 5, d: 4, bits: [["homerug", 0, 0.2, 3.4, 2.4, 0.03, 3], ["sofa", 0, -1.4, 2.2, 0.9, 0.85, 0], ["chesterfield", -1.8, 0.5, 1.7, 0.85, 0.85, 1, Q], ["table", 0, 0.3, 0.95, 0.95, 0.45, 1], ["lamp", 1.7, -1.4, 0.45, 0.45, 1.3, 0], ["plant", 1.8, 1.2, 0.6, 0.6, 0.95, 1]] },
  cafe: { w: 5, d: 4.4, bits: [["homerug", 0, 0.6, 3.6, 2.6, 0.03, 4], ["coffeebar", 0, -1.6, 2.4, 0.8, 1, 1], ["table", -1.1, 0.7, 0.95, 0.95, 0.5, 1], ["table", 1.1, 0.7, 0.95, 0.95, 0.5, 0], ["chair", -1.1, 1.6, 0.5, 0.5, 0.5, 0, Math.PI], ["chair", 1.1, 1.6, 0.5, 0.5, 0.5, 1, Math.PI], ["plant", 2, -1.6, 0.6, 0.6, 0.95, 2]] },
  play: { w: 5, d: 4, bits: [["homerug", 0, 0, 3.8, 2.8, 0.03, 5], ["pingpong", 0, 0.4, 2.7, 1.5, 0.95], ["arcadebox", -1.4, -1.5, 0.95, 0.9, 1.8, 3], ["arcadebox", -0.3, -1.5, 0.95, 0.9, 1.8, 1], ["vending", 1.3, -1.5, 0.8, 0.75, 1.75, 1]] },
  read: { w: 5, d: 3.8, bits: [["homerug", 0, 0.4, 3.2, 2.2, 0.03, 2], ["bookwall", 0, -1.5, 2.8, 0.5, 1.9, 1], ["chesterfield", -1.1, 0.4, 1.7, 0.85, 0.85, 0], ["teaset", 0.9, 0.5, 1.1, 0.9, 0.6], ["lamp", 2, -1.4, 0.45, 0.45, 1.3, 1]] },
  garden: { w: 4.4, d: 3.8, bits: [["homerug", 0, 0.2, 3.4, 2.6, 0.03, 1], ["flowerbed", 0, -0.9, 2.4, 1.3, 0.7, 2], ["seat", 0, 1, 1.6, 0.6, 0.8, 0], ["plant", -1.7, -0.9, 0.7, 0.7, 1, 0], ["plant", 1.7, -0.9, 0.7, 0.7, 1, 1]] },
  // Para los locales chicos y los huecos que quedan en las salas grandes.
  bar: { w: 2.4, d: 1.8, bits: [["homerug", 0, 0.4, 2.6, 1.2, 0.03, 4], ["coffeebar", 0, -0.4, 2.4, 0.8, 1, 1]] },
  arcade: { w: 2.1, d: 1.8, bits: [["homerug", 0, 0.4, 2.2, 1.2, 0.03, 5], ["arcadebox", -0.5, -0.4, 0.95, 0.9, 1.8, 3], ["arcadebox", 0.55, -0.4, 0.95, 0.9, 1.8, 0]] },
  sweets: { w: 1.9, d: 1.4, bits: [["homerug", 0, 0.3, 2, 1, 0.03, 0], ["vending", 0, -0.2, 0.8, 0.75, 1.75, 1]] },
  nook: { w: 2.4, d: 2, bits: [["homerug", 0, 0.1, 2.2, 1.6, 0.03, 6], ["chesterfield", 0, -0.5, 1.7, 0.85, 0.85, 0], ["plant", 0.95, 0.6, 0.45, 0.45, 0.8, 1]] },
  tea: { w: 2.2, d: 2, bits: [["homerug", 0, 0, 2.2, 1.8, 0.03, 2], ["teaset", 0, 0, 1.1, 0.9, 0.6]] },
  green: { w: 2.4, d: 1.5, bits: [["homerug", 0, 0, 2.4, 1.6, 0.03, 1], ["flowerbed", 0, 0, 1.8, 1.1, 0.7, 4]] },
  table: { w: 2.4, d: 1.6, bits: [["homerug", 0, 0, 2.6, 1.8, 0.03, 0], ["diner", 0, 0, 2.2, 1.2, 0.8, 0]] },
  desks: { w: 5, d: 3.6, bits: [["homerug", 0, 0.2, 4, 2.4, 0.03, 3], ["pcdesk", -1.2, -0.7, 1.8, 0.9, 1.3, 0], ["pcdesk", 1.2, -0.7, 1.8, 0.9, 1.3, 1], ["chair", -1.2, 0.5, 0.5, 0.5, 0.5, 0, Math.PI], ["chair", 1.2, 0.5, 0.5, 0.5, 0.5, 0, Math.PI], ["bin", 2.1, 1.1, 0.6, 0.6, 0.9, 1]] },
  talk: { w: 5, d: 4.6, bits: [["homerug", 0, 0.6, 3.8, 2.6, 0.03, 0], ["blackboard", 0, -1.9, 2.4, 0.4, 1.8], ["cineseats", 0, 0.1, 2.9, 0.8, 0.95, 0, Math.PI], ["cineseats", 0, 1.5, 2.9, 0.8, 0.95, 0, Math.PI]] },
  music: { w: 4.6, d: 4, bits: [["homerug", 0, 0.2, 3.4, 2.4, 0.03, 7], ["streetpiano", -0.4, -1, 1.8, 1.5, 1.5, 2], ["seat", 0, 1.3, 1.6, 0.6, 0.8, 0, Math.PI], ["plant", 1.7, -1, 0.7, 0.7, 1, 2]] },
  dining: { w: 5.4, d: 4, bits: [["homerug", 0, 0, 4.4, 2.8, 0.03, 0], ["diner", 0, 0, 2.2, 1.2, 0.8, 1], ["cask", -2.1, -1.3, 0.95, 0.95, 1, 1], ["plant", 2.1, -1.3, 0.7, 0.7, 1, 0], ["lamp", 2.2, 1.3, 0.45, 0.45, 1.3, 1]] },
  crew: { w: 5, d: 4, bits: [["homerug", 0, 0.4, 3.4, 2.2, 0.03, 8], ["suitrack", -1, -1.5, 2.2, 0.9, 1.9, 1], ["trophies", 1.4, -1.5, 1.15, 0.45, 1.05], ["diner", 0, 0.7, 2.2, 1.2, 0.8, 0]] },
  craft: { w: 5, d: 3.8, bits: [["homerug", 0, 0.2, 3.6, 2.4, 0.03, 2], ["workbench", -1, -1.2, 2.4, 0.8, 1, 1], ["tirerack", 1.6, -1.3, 1.6, 0.6, 1.4], ["crate", 1.4, 0.8, 1, 0.9, 0.8, 1], ["plant", -1.7, 1, 0.6, 0.6, 0.95, 1]] },
};
const SETS: Record<Mood, readonly string[]> = {
  tech: ["living", "play", "desks", "garden", "cafe", "talk", "read", "music"], works: ["crew", "garden", "cafe", "craft", "living", "talk", "music"], food: ["dining", "music", "garden", "living", "read"],
  shop: ["read", "garden", "cafe", "living"], lab: ["desks", "garden", "read", "talk", "living"], home: ["living"],
};
const SMALL: Record<Mood, readonly string[]> = { food: ["table", "green", "table", "tea"], shop: ["nook", "green", "tea"], tech: ["bar", "arcade", "tea", "sweets", "nook", "green"], lab: ["green", "nook"], works: ["bar", "table", "sweets", "nook", "green"], home: ["tea", "nook", "green"] };
export interface Point { x: number; z: number }
/** Metros libres alrededor de cada rincón: por ahí se camina, se huye y se lleva una camilla. */
const AISLE = 1.5;
export function enliven(level: LevelDef, mood: Mood, seed: number, avoid: readonly Point[]): LevelDef {
  const solids = [...levelColliders(level)], keep = [...avoid, level.playerStart, ...level.npcSpots, ...level.extinguisherStations, ...(level.doors ?? [])];
  const area = level.width * level.depth, small = area < 420, limit = small ? 3 : Math.min(7, Math.floor(area / 130)), aisle = small ? 1.05 : AISLE;
  const placed: Array<{ x: number; z: number; w: number; d: number }> = [], passes = small ? [SMALL[mood]] : [SETS[mood], SMALL[mood]];
  for (const [pass, list] of passes.entries()) {
  const most = limit + pass * 4, first = placed.length;
  for (let n = 0, tries = 0; placed.length < most && tries < list.length * 2; tries++) {
    const name = list[(seed + n++) % list.length], { w, d, bits } = CORNERS[name];
    if (placed.length > first && n > list.length) break;
    let best: Point | null = null, score = -1;
    for (let x = -level.width / 2 + w / 2 + 1; x <= level.width / 2 - w / 2 - 1; x += 0.5) for (let z = -level.depth / 2 + d / 2 + 1; z <= level.depth / 2 - d / 2 - 2.4; z += 0.5) {
      const gap = Math.min(...solids.map((s) => Math.max(Math.abs(s.x - x) - s.w / 2 - w / 2, Math.abs(s.z - z) - s.d / 2 - d / 2)), ...placed.map((s) => Math.max(Math.abs(s.x - x) - (s.w + w) / 2, Math.abs(s.z - z) - (s.d + d) / 2)));
      if (gap < aisle || keep.some((p) => Math.abs(p.x - x) < w / 2 + 1.1 && Math.abs(p.z - z) < d / 2 + 1.1)) continue;
      const far = Math.min(gap, 3) + Math.min(9, ...placed.map((s) => Math.hypot(s.x - x, s.z - z))) * 0.2;
      if (far > score) { score = far; best = { x, z }; }
    }
    if (!best) continue;
    placed.push({ ...best, w, d });
    bits.forEach(([kind, x, z, bw, bd, h, variant = 0, rot = 0], i) => level.furniture.push({ id: `${level.wing}-rincon-${placed.length}-${kind}-${i}`, kind, x: best!.x + x, z: best!.z + z, w: bw, d: bd, h, rot, room: 0, burnable: false, variant } satisfies FurnitureDef));
  }
  }
  return level;
}
