import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { Rect } from "./geometry";
import type { LevelDef } from "./levelTypes";
import { groundRandom } from "./surfaces";
import { pathDistance } from "./wildPlaces";

/**
 * Caminos de Chile central: losas de cemento junto a lo construido, dos huellas
 * con pasto al medio al alejarse, y maicillo ya en el campo. El árbol que
 * estaba antes se queda: la losa lo rodea con su alcorque.
 */
const gap = (rects: readonly Rect[], x: number, z: number) => {
  let best = Infinity;
  for (const r of rects) best = Math.min(best, Math.hypot(Math.max(0, Math.abs(x - r.x) - r.w / 2), Math.max(0, Math.abs(z - r.z) - r.d / 2)));
  return best;
};
/** Metros desde lo construido hasta donde llegan las losas enteras y las huellas. */
const SOLID = 7, TRACKS = 14;
export const nearPaving = (rects: readonly Rect[], x: number, z: number) => gap(rects, x, z) < TRACKS;

const SLABS = ["#c3bdaf", "#b5afa2", "#cdc7ba", "#bcb6a8"];
const MAICILLO = "#c2a878", CURB = "#a39d90", SOIL = "#6a5843";

export function paintPaving(b: Builder, g: THREE.Object3D, level: LevelDef, free: (x: number, z: number, r: number) => boolean) {
  const map = level.outside!, bare = level.bare ?? [], rng = groundRandom(level.seed ^ 0x5a5);
  let layer = 0;
  // Cada pieza, un pelo más alta que la anterior: ninguna cara queda coplanar.
  const y = () => 0.056 + layer++ * 0.00002;
  const slab = (x: number, z: number, w: number, d: number, turn: number, color: string) => {
    const m = b.flat(g, x, y(), z, w, d, color) as THREE.Object3D; m.rotation.z = turn; m.userData.paint = 2;
  };
  const disc = (x: number, z: number, r: number, color: string, paint = 2) => { b.cylinder(g, x, y(), z, r, 0.006, color, false).userData.paint = paint; };
  for (const line of map.paths) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], [bx, bz] = line[i], long = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(long / 0.82));
    const turn = Math.atan2(bx - ax, bz - az), [sx, sz] = [Math.cos(turn), -Math.sin(turn)], step = long / n;
    for (let s = 0; s < n; s++) {
      const t = (s + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
      if (!free(x, z, 0)) continue;
      const far = gap(bare, x, z), tone = SLABS[Math.floor(rng() * SLABS.length)];
      if (far < SOLID) {
        // Cama de gravilla y dos losas trabadas, con la junta verde.
        slab(x, z, 1.62, step + 0.1, turn, CURB);
        const cut = s % 2 ? 0.52 : 0.98;
        slab(x + sx * (cut / 2 - 0.75), z + sz * (cut / 2 - 0.75), cut - 0.05, step - 0.06, turn, tone);
        slab(x + sx * (0.75 - (1.5 - cut) / 2), z + sz * (0.75 - (1.5 - cut) / 2), 1.45 - cut, step - 0.06, turn, SLABS[Math.floor(rng() * SLABS.length)]);
      } else if (far < TRACKS) for (const side of [-0.42, 0.42]) slab(x + sx * side, z + sz * side, 0.5, step - 0.14, turn, tone);
      else { disc(x + (rng() - 0.5) * 0.3, z + (rng() - 0.5) * 0.3, 0.5 + rng() * 0.2, MAICILLO); }
    }
  }
  for (const f of level.furniture) {
    if (f.kind !== "tree" || gap(bare, f.x, f.z) > SOLID + 1 || pathDistance(map, f.x, f.z) > 2.6 || !free(f.x, f.z, 0)) continue;
    disc(f.x, f.z, 0.86, CURB); disc(f.x, f.z, 0.74, "#d2ccbf"); disc(f.x, f.z, 0.62, SOIL);
  }
  for (const { x, z, r } of level.rain ?? []) {
    disc(x, z, r + 0.34, "#d2ccbf"); disc(x, z, r + 0.2, "#8f8a7e"); disc(x, z, r, "#5f5a42"); disc(x + 0.15, z - 0.1, r * 0.55, "#4f5f4a");
    for (let i = 0; i < 9; i++) { const a = i * 0.698 + 0.2; b.sphere(g, x + Math.cos(a) * (r + 0.12), 0.07, z + Math.sin(a) * (r + 0.12), 0.09 + (i % 3) * 0.03, i % 2 ? "#b8b2a5" : "#9c968a", 0.6); }
  }
}
