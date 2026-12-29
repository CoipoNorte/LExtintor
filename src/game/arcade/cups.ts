import type * as THREE from "three";
import type { Builder } from "../render/builder";

/** Taza o cuenco con grosor: se ve por dentro. */
export function cup(b: Builder, g: THREE.Object3D, x: number, y: number, z: number, foot: number, rim: number, h: number, color: string, inside: string) {
  b.lathe(g, x, y, z, [[0, 0], [foot * 0.8, 0], [foot * 0.86, h * 0.07], [foot, h * 0.12], [rim * 0.92, h * 0.55], [rim, h], [rim * 0.95, h * 1.025], [rim * 0.9, h]], color);
  // La cara de dentro mira al revés que la de fuera.
  b.lathe(g, x, y, z, [[rim * 0.9, h], [rim * 0.83, h * 0.55], [foot * 0.7, h * 0.18], [0.001, h * 0.15]], inside);
}
/** Plato con borde levantado. */
export const saucer = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, color: string) => b.lathe(g, x, y, z, [[0, 0], [r * 0.55, 0], [r * 0.62, 0.02], [r, 0.1], [r * 0.99, 0.125], [r * 0.6, 0.05], [0, 0.04]], color);
