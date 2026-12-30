import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

/** Muebles de la Cocina: acero, azulejo y madera. */
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const Q = Math.PI / 2;
const STEEL = "#b9c0c4";
const DARK = "#2b2d33";
const WOOD = "#a8703f";
const CREAM = "#fff6e4";
const RED = "#c1452f";

const pan = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, food: string) => {
  b.cylinder(g, x, y + 0.04, z, 0.2, 0.08, DARK);
  b.cylinder(g, x, y + 0.075, z, 0.165, 0.03, food);
  b.box(g, x + 0.1, y + 0.05, z + 0.3, 0.05, 0.03, 0.3, "#4a3324").rotation.y = 0.3;
};
const plate = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, food: string) => {
  b.cylinder(g, x, y + 0.015, z, 0.17, 0.03, "#ffffff");
  b.sphere(g, x, y + 0.05, z, 0.085, food, 0.6);
};

export const KITCHEN_FURNITURE: Partial<Record<FurnitureKind, Build>> = {
  range: (b, g, f) => {
    b.soft(g, 0, 0.44, 0, f.w, 0.88, f.d, STEEL, 0.05);
    b.box(g, 0, 0.9, 0, f.w * 0.98, 0.05, f.d * 0.96, DARK);
    for (const s of [-1, 1]) {
      b.soft(g, s * f.w * 0.24, 0.4, f.d * 0.49, f.w * 0.4, 0.46, 0.05, "#8b9398", 0.03);
      b.box(g, s * f.w * 0.24, 0.6, f.d * 0.53, f.w * 0.34, 0.035, 0.035, CREAM);
      b.hoop(g, s * f.w * 0.26, 0.94, 0, 0.21, 0.02, "#5fa8e8").rotation.x = Q;
    }
    for (let i = 0; i < 5; i++) b.cylinder(g, (i - 2) * f.w * 0.17, 0.78, f.d * 0.51, 0.045, 0.06, RED).rotation.x = Q;
    pan(b, g, -f.w * 0.26, 0.94, 0, ["#e8a33a", "#d9b25a", "#b5523a"][f.variant % 3]);
    b.cylinder(g, f.w * 0.26, 1.08, 0, 0.22, 0.28, "#d9dee0"); b.cylinder(g, f.w * 0.26, 1.23, 0, 0.23, 0.03, STEEL); b.sphere(g, f.w * 0.26, 1.27, 0, 0.04, DARK);
    // Campana encima, pegada a la pared.
    b.soft(g, 0, 2.05, -f.d * 0.3, f.w * 0.94, 0.26, f.d * 0.5, "#c9cfd2", 0.05);
    b.box(g, 0, 2.3, -f.d * 0.36, f.w * 0.34, 0.3, f.d * 0.3, STEEL);
  },
  fryer: (b, g, f) => {
    b.soft(g, 0, 0.46, 0, f.w, 0.92, f.d, STEEL, 0.05);
    for (const s of [-1, 1]) {
      b.box(g, s * f.w * 0.23, 0.93, 0, f.w * 0.38, 0.03, f.d * 0.7, "#e2a52e");
      b.box(g, s * f.w * 0.23, 1.02, 0.02, f.w * 0.3, 0.12, f.d * 0.42, "#7d858a");
      for (let i = 0; i < 4; i++) b.box(g, s * f.w * 0.23 + (i - 1.5) * 0.07, 1.1, 0.02 + (i % 2) * 0.08, 0.045, 0.045, 0.2, "#f3c55a").rotation.y = i;
      b.box(g, s * f.w * 0.23, 1.12, f.d * 0.42, 0.05, 0.04, f.d * 0.44, DARK);
      b.cylinder(g, s * f.w * 0.23, 0.7, f.d * 0.51, 0.06, 0.05, RED).rotation.x = Q;
    }
  },
  woodoven: (b, g, f) => {
    b.soft(g, 0, 0.4, 0, f.w, 0.8, f.d, "#b98a62", 0.06);
    for (let i = 0; i < 4; i++) b.cylinder(g, (i - 1.5) * 0.24, 0.24, f.d * 0.43, 0.09, 0.3, WOOD).rotation.x = Q;
    b.sphere(g, 0, 0.8, 0, f.w * 0.48, "#d9b48a", 0.95);
    // Boca: hueco oscuro por delante de la cúpula, brasas al fondo y repisa.
    b.cylinder(g, 0, 0.86, f.d * 0.45, 0.35, 0.12, "#2c1712").rotation.x = Q;
    b.hoop(g, 0, 0.86, f.d * 0.485, 0.36, 0.07, RED, Math.PI);
    for (const [x, y, r, c] of [[-0.14, 0.9, 0.075, "#e2571f"], [0.13, 0.9, 0.08, "#ff8a2a"], [0, 0.92, 0.09, "#ff9a3a"], [0.03, 1.0, 0.055, "#ffd35a"], [-0.08, 0.98, 0.045, "#ffb84a"]] as const) b.sphere(g, x, y, f.d * 0.48, r, c, 1.2).scale.z *= 0.4;
    b.soft(g, 0, 0.8, f.d * 0.49, 0.96, 0.1, 0.24, "#a47a55", 0.03);
    b.cylinder(g, 0, 1.9, -f.d * 0.1, 0.16, 0.8, "#8f979b");
  },
  prep: (b, g, f) => {
    b.soft(g, 0, 0.86, 0, f.w, 0.08, f.d, STEEL, 0.03);
    b.box(g, 0, 0.3, 0, f.w * 0.92, 0.04, f.d * 0.84, "#9aa2a6");
    for (const x of [-1, 1]) for (const z of [-1, 1]) b.cylinder(g, x * f.w * 0.45, 0.43, z * f.d * 0.4, 0.04, 0.84, "#8b9398");
    b.soft(g, -f.w * 0.24, 0.93, 0, f.w * 0.28, 0.05, f.d * 0.6, WOOD, 0.02);
    if (f.variant % 2) { b.soft(g, -f.w * 0.24, 1, 0, 0.36, 0.12, 0.28, "#f3e2bd", 0.06); b.cylinder(g, f.w * 0.1, 0.96, 0.05, 0.05, 0.5, "#c58d5a").rotation.z = Q; }
    else { for (const [x, c] of [[-0.12, "#d9483b"], [0.04, "#e88a33"], [0.18, "#6fa04a"]] as const) b.sphere(g, -f.w * 0.24 + x, 1.02, 0.02, 0.08, c); b.box(g, -f.w * 0.05, 0.92, 0, 0.05, 0.02, 0.34, "#e6ebee"); }
    b.taper(g, f.w * 0.32, 1, 0, 0.13, 0.19, 0.18, "#4f8fc0");
    b.soft(g, 0, 0.44, 0, f.w * 0.4, 0.24, f.d * 0.5, "#d9c39a", 0.04);
  },
  diner: (b, g, f) => {
    b.cylinder(g, 0, 0.36, 0, 0.08, 0.7, DARK); b.cylinder(g, 0, 0.04, 0, 0.32, 0.06, DARK);
    b.cylinder(g, 0, 0.74, 0, 0.62, 0.05, WOOD);
    const cloth = b.soft(g, 0, 0.78, 0, 0.84, 0.03, 0.84, f.variant % 2 ? "#e9d9b8" : RED, 0.01); cloth.rotation.y = Math.PI / 4;
    plate(b, g, -0.3, 0.8, 0, "#c9713a"); plate(b, g, 0.3, 0.8, 0, "#6fa04a");
    b.cylinder(g, 0, 0.88, 0, 0.035, 0.16, CREAM); b.sphere(g, 0, 0.99, 0, 0.03, "#ffb23a", 1.5);
    for (const s of [-1, 1]) {
      const x = s * f.w * 0.41;
      b.soft(g, x, 0.44, 0, 0.42, 0.08, 0.44, "#8a4a34", 0.03);
      b.soft(g, x + s * 0.2, 0.72, 0, 0.06, 0.52, 0.44, "#a65a3e", 0.03);
      for (const z of [-0.17, 0.17]) for (const dx of [-0.15, 0.15]) b.cylinder(g, x + dx, 0.2, z, 0.03, 0.4, "#5b3524");
    }
  },
  lids: (b, g, f) => {
    b.soft(g, 0, 0.42, 0, f.w, 0.84, f.d, "#4f7f8e", 0.04);
    b.box(g, 0, 1.3, -f.d * 0.38, f.w, 0.9, 0.06, "#e8dcc0");
    for (let i = 0; i < 3; i++) { const x = (i - 1) * f.w * 0.31; b.cylinder(g, x, 1.34, -f.d * 0.28, 0.17 + i * 0.015, 0.05, STEEL).rotation.x = Q; b.sphere(g, x, 1.34, -f.d * 0.2, 0.04, RED); }
    for (let i = 0; i < 3; i++) b.cylinder(g, 0, 0.88 + i * 0.06, 0.05, 0.24 - i * 0.03, 0.05, "#d5dadc");
  },
  menuboard: (b, g, f) => {
    for (const s of [-1, 1]) b.box(g, s * f.w * 0.42, 0.7, 0, 0.08, 1.4, 0.1, WOOD);
    b.soft(g, 0, 0.95, 0, f.w * 0.86, 0.95, 0.08, "#2f4a40", 0.03);
    b.box(g, 0, 1.28, 0.05, f.w * 0.5, 0.08, 0.02, "#f2d58a");
    for (let i = 0; i < 4; i++) b.box(g, -0.06 * (i % 2), 1.1 - i * 0.14, 0.05, f.w * (0.6 - (i % 3) * 0.08), 0.035, 0.02, CREAM);
  },
  coffeebar: (b, g, f) => {
    b.soft(g, 0, 0.45, 0, f.w, 0.9, f.d, "#8a4a34", 0.05); b.soft(g, 0, 0.93, 0, f.w * 1.04, 0.07, f.d * 1.08, CREAM, 0.03);
    b.soft(g, -f.w * 0.2, 1.2, 0, 0.7, 0.46, 0.46, RED, 0.08); b.box(g, -f.w * 0.2, 1.14, 0.24, 0.5, 0.2, 0.03, DARK); b.cylinder(g, -f.w * 0.2, 1.47, 0, 0.09, 0.1, STEEL);
    for (let i = 0; i < 4; i++) b.cylinder(g, f.w * 0.16 + (i % 2) * 0.18, 1.02, (i < 2 ? -1 : 1) * 0.1, 0.06, 0.11, "#ffffff");
  },
};
