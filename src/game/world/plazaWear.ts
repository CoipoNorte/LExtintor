import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { LevelDef } from "./levelTypes";
import { groundRandom } from "./surfaces";
import { pathDistance } from "./wildPlaces";

/**
 * El uso de las plazas: piedras planas y tierra pisada del mismo tono que el
 * suelo, y matas de flores donde termina. Como en el Forestal: todo liso, y el
 * detalle en cosas concretas. Va igual en todas las zonas y no estorba el paso.
 */
type Spot = readonly [x: number, z: number, w: number, d: number, color: string, round?: boolean];
export interface Wear { stones: Array<{ x: number; z: number; r: number; of: number; tone: number }>; tufts: Array<{ x: number; z: number; hue: number }> }
/** Menos que esto es una raya, una losa suelta o un cruce; más largo que ancho, una calle. */
const isPlaza = ([, , w, d]: Spot) => w * d > 22 && Math.max(w, d) / Math.min(w, d) < 2.6;
const inside = ([px, pz, w, d, , round]: Spot, x: number, z: number, r: number) => {
  const dx = Math.abs(x - px), dz = Math.abs(z - pz);
  return round ? Math.hypot(dx / Math.max(0.1, w / 2 + r), dz / Math.max(0.1, d / 2 + r)) < 1 : dx < w / 2 + r && dz < d / 2 + r;
};

export function wearOf(level: LevelDef, ground: readonly Spot[]): Wear {
  const rng = groundRandom(level.seed ^ 0x3c7), out: Wear = { stones: [], tufts: [] };
  const clear = (x: number, z: number, room: number) => level.furniture.every((f) => Math.hypot(Math.max(0, Math.abs(x - f.x) - f.w / 2), Math.max(0, Math.abs(z - f.z) - f.d / 2)) > room);
  ground.forEach((patch, of) => {
    if (!isPlaza(patch)) return;
    const [px, pz, w, d, , round] = patch, later = ground.slice(of + 1);
    // En grupos de tres a cinco, no repartidas a regla.
    for (let left = Math.min(22, Math.round(w * d / 8)); left > 0; left--) {
      const a = rng() * Math.PI * 2, k = Math.sqrt(rng()) * 0.8, cx = px + Math.cos(a) * k * w / 2, cz = pz + Math.sin(a) * k * d / 2, many = 3 + Math.floor(rng() * 3), tone = rng() < 0.78 ? -1 : 0.6;
      for (let i = 0; i < many; i++) {
        const r = 0.32 + rng() * 0.5, x = cx + (rng() - 0.5) * 2.4, z = cz + (rng() - 0.5) * 1.8;
        if (inside(patch, x, z, -r - 0.1) && !later.some((p) => inside(p, x, z, r))) out.stones.push({ x, z, r, of, tone: tone * (0.6 + rng() * 0.4) });
      }
    }
    if (!round || !level.outside) return;
    for (let i = 0, n = Math.min(14, Math.round((w + d) * 0.7)); i < n; i++) {
      const a = (i + rng() * 0.7) / n * Math.PI * 2, x = px + Math.cos(a) * (w / 2 + 0.35), z = pz + Math.sin(a) * (d / 2 + 0.35);
      if (rng() < 0.7 && !ground.some((p) => inside(p, x, z, 0.12)) && clear(x, z, 0.35) && pathDistance(level.outside, x, z) > 1.3 && level.doors?.every((o) => Math.hypot(o.x - x, o.z - z) > 2) !== false) out.tufts.push({ x, z, hue: Math.floor(rng() * 4) });
    }
  });
  return out;
}

const PETALS = ["#fff6e4", "#f2c14e", "#e78fa8", "#8fa9e0"];
export function paintWear(b: Builder, g: THREE.Object3D, level: LevelDef, ground: readonly Spot[], height: (of: number) => number) {
  const { stones, tufts } = wearOf(level, ground), color = new THREE.Color();
  stones.forEach(({ x, z, r, of, tone }, i) => {
    color.set(ground[of][4]).offsetHSL(0, 0, tone * 0.062);
    const m = b.taper(g, x, height(of) - 0.0028 + (i % 60) * 0.00004, z, 0.5, 0.5, 0.008, `#${color.getHexString()}`, 14);
    m.scale.set(r * 2, 1, r * (1.5 + (i % 3) * 0.2)); m.rotation.y = i * 1.3; m.castShadow = false;
  });
  for (const { x, z, hue } of tufts) for (let i = 0; i < 4; i++) {
    const a = i * 2.1 + x, px = x + Math.cos(a) * 0.16 * (i ? 1 : 0), pz = z + Math.sin(a) * 0.16 * (i ? 1 : 0), h = 0.16 + ((i * 7) % 4) * 0.04;
    b.cylinder(g, px, h / 2, pz, 0.014, h, "#5f8a3e"); b.sphere(g, px, h, pz, 0.055, PETALS[(hue + (i === 3 ? 1 : 0)) % 4], 0.55); b.sphere(g, px, h + 0.025, pz, 0.024, "#e8a93a", 0.7);
  }
}
