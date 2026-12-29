import * as THREE from "three";
import type { Builder } from "../render/builder";

/** Puño que sujeta algo, visto en primera persona: el agarre queda en el origen y el brazo sale hacia abajo. */
export type GloveKind = "fire" | "kitchen";
const TONES: Record<GloveKind, { palm: string; seam: string; cuff: string; sleeve: string; band: string }> = {
  fire: { palm: "#d9a24a", seam: "#b9832f", cuff: "#33343a", sleeve: "#24425c", band: "#f5d25a" },
  kitchen: { palm: "#fff3da", seam: "#e8c9a0", cuff: "#d2584a", sleeve: "#24425c", band: "#f5d25a" },
};
export function buildGlove(b: Builder, g: THREE.Object3D, kind: GloveKind, side: 1 | -1 = 1) {
  const c = TONES[kind];
  b.sphere(g, 0, -0.03, 0, 0.13, c.palm, 0.95);
  // Cuatro dedos doblados por delante y el pulgar cerrando.
  for (let i = 0; i < 4; i++) b.sphere(g, (i - 1.5) * 0.058, 0.035 - Math.abs(i - 1.5) * 0.012, 0.098, 0.043, i % 2 ? c.palm : c.seam, 1.35);
  const thumb = b.sphere(g, -side * 0.12, 0.015, 0.04, 0.05, c.palm, 1.5); thumb.rotation.z = side * 0.5;
  b.taper(g, 0, -0.17, 0, 0.125, 0.105, 0.1, c.cuff, 14);
  // Larga, para que el final quede siempre fuera de la vista. En la cocina, delgada: no debe tapar lo que se prepara.
  const wide = kind === "kitchen" ? 0.03 : 0.21, at = (y: number) => 0.13 + ((-0.2 - y) / 3.1) * wide;
  b.taper(g, 0, -2.6, 0, 0.13 + wide * 1.55, 0.13, 4.8, c.sleeve, 14);
  for (const y of [-0.42, -0.8]) b.taper(g, 0, y, 0, at(y - 0.035) + 0.008, at(y + 0.035) + 0.008, 0.07, c.band, 14);
}
const DOWN = new THREE.Vector3(0, -1, 0);
/** Coloca el guante en `at`, con el brazo saliendo hacia `arm`. */
export function gripAt(glove: THREE.Object3D, at: readonly [number, number, number], arm: readonly [number, number, number], size: number) {
  glove.position.set(...at); glove.scale.setScalar(size); glove.quaternion.setFromUnitVectors(DOWN, new THREE.Vector3(...arm).normalize());
}
