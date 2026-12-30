import { BUS_LINES, buildStopFlag } from "./wayfinding";
import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const Q = Math.PI / 2;
const RED = "#d0342f";
const CREAM = "#fff6e4";
const DARK = "#2b2d33";
const STEEL = "#aeb6bb";
const YELLOW = "#f0c419";
const PAINTS = ["#4f8fc0", "#e0a23a", "#c9483a", "#6a9a5c", "#e8e2d2", "#7d6aa8"];

const wheel = (b: Builder, g: THREE.Object3D, x: number, z: number, r: number, thick = 0.2) => {
  b.cylinder(g, x, r, z, r, thick, DARK).rotation.x = Q;
  b.cylinder(g, x, r, z, r * 0.55, thick + 0.02, STEEL).rotation.x = Q;
};
/** Coche de dibujo, con el morro hacia +x. */
function car(b: Builder, g: THREE.Object3D, w: number, d: number, color: string, y = 0) {
  b.soft(g, 0, y + 0.44, 0, w, 0.42, d * 0.94, color, 0.14);
  b.soft(g, -w * 0.05, y + 0.8, 0, w * 0.52, 0.4, d * 0.82, "#26343d", 0.13);
  b.soft(g, -w * 0.06, y + 0.99, 0, w * 0.44, 0.09, d * 0.76, color, 0.04);
  for (const s of [-1, 1]) {
    b.soft(g, w * 0.485, y + 0.48, s * d * 0.3, 0.08, 0.14, 0.24, "#fff4c4", 0.03);
    b.soft(g, -w * 0.485, y + 0.5, s * d * 0.32, 0.07, 0.13, 0.2, "#d8432f", 0.03);
    b.soft(g, w * 0.2, y + 0.72, s * d * 0.5, 0.1, 0.11, 0.1, color, 0.03);
    b.box(g, -w * 0.05, y + 0.5, s * d * 0.474, 0.02, 0.3, 0.01, DARK, false);
    for (const x of [-w * 0.3, w * 0.3]) {
      const tyre = b.cylinder(g, x, y + 0.24, s * d * 0.42, 0.24, 0.2, DARK); tyre.rotation.x = Q;
      b.cylinder(g, x, y + 0.24, s * d * 0.42, 0.13, 0.22, STEEL).rotation.x = Q;
    }
  }
  b.soft(g, w * 0.49, y + 0.3, 0, 0.07, 0.12, d * 0.8, STEEL, 0.03);
  b.soft(g, -w * 0.49, y + 0.3, 0, 0.07, 0.12, d * 0.8, STEEL, 0.03);
}
/** Cabina de camión en el extremo +x. */
function cab(b: Builder, g: THREE.Object3D, w: number, d: number, color: string) {
  const x = w * 0.38;
  b.soft(g, x, 1.05, 0, w * 0.22, 1.5, d * 0.92, color, 0.12);
  b.soft(g, x + w * 0.1, 1.38, 0, 0.12, 0.6, d * 0.76, "#26343d", 0.05);
  for (const s of [-1, 1]) {
    b.box(g, x, 1.38, s * d * 0.462, w * 0.12, 0.5, 0.02, "#26343d", false);
    b.soft(g, x + w * 0.112, 0.66, s * d * 0.3, 0.06, 0.18, 0.26, "#fff4c4", 0.03);
    for (const at of [-w * 0.34, -w * 0.2, w * 0.36]) wheel(b, g, at, s * d * 0.4, 0.34, 0.26);
  }
  b.soft(g, x + w * 0.115, 0.42, 0, 0.1, 0.2, d * 0.9, STEEL, 0.04);
  b.box(g, -w * 0.08, 0.56, 0, w * 0.76, 0.14, d * 0.6, DARK);
}
const drum = (b: Builder, g: THREE.Object3D, x: number, z: number, color: string) => {
  b.cylinder(g, x, 0.44, z, 0.28, 0.86, color);
  for (const y of [0.2, 0.44, 0.68]) b.cylinder(g, x, y, z, 0.292, 0.04, DARK, false);
  b.cylinder(g, x + 0.1, 0.89, z, 0.05, 0.05, STEEL);
  b.box(g, x, 0.46, z + 0.285, 0.18, 0.18, 0.02, YELLOW).rotation.z = Math.PI / 4;
};

export const SITE_FURNITURE: Partial<Record<FurnitureKind, Build>> = {
  pump: (b, g, f) => {
    b.soft(g, 0, 0.08, 0, f.w * 1.05, 0.16, f.d * 1.1, "#d8d4c6", 0.05);
    b.soft(g, 0, 0.8, 0, f.w * 0.72, 1.3, f.d * 0.78, CREAM, 0.08);
    b.soft(g, 0, 1.5, 0, f.w * 0.8, 0.24, f.d * 0.86, RED, 0.07);
    b.soft(g, 0, 0.32, 0, f.w * 0.74, 0.3, f.d * 0.8, RED, 0.05);
    for (const s of [-1, 1]) {
      b.box(g, 0, 1.14, s * f.d * 0.395, f.w * 0.5, 0.3, 0.02, "#22313a");
      b.box(g, 0, 1.18, s * f.d * 0.405, f.w * 0.38, 0.09, 0.02, "#a9f0c0", false);
      for (const [i, c] of ["#3f9a58", "#e0a23a", DARK].entries()) b.soft(g, (i - 1) * 0.22, 0.78, s * f.d * 0.41, 0.15, 0.22, 0.06, c, 0.03);
      // Manguera colgando y boquerel.
      b.hoop(g, s * f.w * 0.42, 0.72, 0, 0.26, 0.035, DARK).rotation.y = Q;
      b.soft(g, s * f.w * 0.42, 1.04, 0.1, 0.09, 0.24, 0.12, f.variant % 2 ? "#3f9a58" : "#e0a23a", 0.03);
    }
  },
  canopy: (b, g, f) => {
    // Solo el marco: desde arriba se ve lo que pasa debajo.
    for (const s of [-1, 1]) {
      b.box(g, 0, f.h, s * f.d / 2, f.w + 0.3, 0.42, 0.24, CREAM); b.box(g, 0, f.h, s * (f.d / 2 + 0.13), f.w + 0.32, 0.14, 0.02, RED, false);
      b.box(g, s * f.w / 2, f.h, 0, 0.24, 0.42, f.d, CREAM); b.box(g, s * (f.w / 2 + 0.13), f.h, 0, 0.02, 0.14, f.d, RED, false);
      b.box(g, s * f.w * 0.24, f.h - 0.1, 0, 0.12, 0.08, f.d, "#fff2c0", false);
    }
  },
  post: (b, g, f) => {
    b.cylinder(g, 0, f.h / 2, 0, 0.15, f.h, CREAM);
    for (let i = 0; i < 3; i++) b.cylinder(g, 0, 0.18 + i * 0.3, 0, 0.17, 0.15, i % 2 ? DARK : YELLOW);
  },
  car: (b, g, f) => car(b, g, f.w, f.d, PAINTS[f.variant % PAINTS.length]),
  lift: (b, g, f) => {
    for (const s of [-1, 1]) { b.soft(g, 0, 1, s * f.d * 0.48, 0.3, 2, 0.16, YELLOW, 0.04); b.box(g, 0, 0.62, s * f.d * 0.25, f.w * 0.7, 0.1, 0.22, DARK); }
    car(b, g, f.w * 0.92, f.d * 0.72, PAINTS[f.variant % PAINTS.length], 0.72);
  },
  // Banco de cara a la calle, con tablones, brazos de hierro y su maceta.
  lookout: (b, g, f) => {
    b.soft(g, 0, 0.04, 0, f.w * 1.1, 0.08, f.d * 1.3, "#cbbf9f", 0.03);
    for (let i = 0; i < 4; i++) b.soft(g, 0, 0.46, (i - 1.2) * 0.13, f.w * 0.94, 0.06, 0.11, i % 2 ? "#b9814b" : "#c48d55", 0.02);
    for (let i = 0; i < 3; i++) b.soft(g, 0, 0.64 + i * 0.14, -f.d * 0.36 - i * 0.03, f.w * 0.94, 0.11, 0.05, i % 2 ? "#b9814b" : "#c48d55", 0.02);
    for (const s of [-1, 1]) { b.box(g, s * f.w * 0.4, 0.24, 0.02, 0.06, 0.44, f.d * 0.66, DARK); b.box(g, s * f.w * 0.4, 0.74, -f.d * 0.42, 0.06, 0.62, 0.05, DARK); b.soft(g, s * f.w * 0.46, 0.68, 0.02, 0.09, 0.06, f.d * 0.72, "#a8713f", 0.02); }
    b.taper(g, f.w * 0.62, 0.2, 0, 0.17, 0.22, 0.36, "#c9704a"); for (let i = 0; i < 7; i++) b.sphere(g, f.w * 0.62 + Math.cos(i * 0.9) * 0.14, 0.48 + (i % 3) * 0.07, Math.sin(i * 0.9) * 0.14, 0.15, i % 3 ? "#6d9a4e" : "#e8a23a");
  },
  snackcart: (b, g, f) => {
    const tone = ["#d9573f", "#3f8f8a", "#7a5aa8", "#d98a2a", "#4f86b8", "#7fa04e"][(f.variant ?? 0) % 6];
    b.soft(g, 0, 0.66, 0, f.w, 0.66, f.d, tone, 0.07); b.soft(g, 0, 1.02, 0, f.w * 1.06, 0.08, f.d * 1.1, "#fff1d2", 0.03); b.box(g, 0, 0.66, f.d / 2 + 0.012, f.w * 0.86, 0.36, 0.02, "#fff1d2", false);
    for (let i = 0; i < 5; i++) b.soft(g, (i - 2) * f.w * 0.16, 0.66, f.d / 2 + 0.03, 0.16, 0.16, 0.02, i % 2 ? "#e9a93a" : tone, 0.07);
    for (const s of [-1, 1]) { b.cylinder(g, s * f.w * 0.3, 0.26, f.d * 0.46, 0.26, 0.07, DARK).rotation.x = Q; b.cylinder(g, s * f.w * 0.3, 0.26, f.d * 0.47, 0.17, 0.08, CREAM).rotation.x = Q; b.cylinder(g, s * f.w * 0.46, 1.5, -f.d * 0.36, 0.03, 0.96, STEEL); b.cylinder(g, s * f.w * 0.46, 1.5, f.d * 0.36, 0.03, 0.96, STEEL); }
    // Olla de aceite, sopaipillas doradas, pebre y mostaza.
    b.cylinder(g, -f.w * 0.24, 1.13, 0, 0.27, 0.18, STEEL); b.cylinder(g, -f.w * 0.24, 1.215, 0, 0.23, 0.02, "#e2a83a", false); for (let i = 0; i < 4; i++) b.cylinder(g, -f.w * 0.24 + Math.cos(i * 1.6) * 0.11, 1.235, Math.sin(i * 1.6) * 0.11, 0.075, 0.03, "#d9882e", false);
    b.soft(g, f.w * 0.14, 1.09, 0.02, 0.5, 0.05, 0.4, "#b9814b", 0.02); for (let i = 0; i < 6; i++) b.cylinder(g, f.w * 0.14 + (i % 3 - 1) * 0.14, 1.13 + (i > 2 ? 0.025 : 0), 0.02 + (i > 2 ? 0.08 : -0.08), 0.085, 0.035, i % 2 ? "#e39a3c" : "#d9882e");
    for (const [i, c] of ["#c93a2c", "#e8c23a", "#5f9a4e"].entries()) { b.cylinder(g, f.w * 0.36 + i * 0.09, 1.15, -0.14 + i * 0.12, 0.04, 0.19, c); b.sphere(g, f.w * 0.36 + i * 0.09, 1.27, -0.14 + i * 0.12, 0.04, CREAM); }
    // Toldo a rayas con ondas.
    for (let i = 0; i < 8; i++) { const x = (i - 3.5) * f.w * 0.145; b.soft(g, x, 2.04, 0, f.w * 0.146, 0.09, f.d * 1.36, i % 2 ? CREAM : tone, 0.02); for (const s of [-1, 1]) b.cylinder(g, x, 1.98, s * f.d * 0.68, f.w * 0.073, 0.03, i % 2 ? CREAM : tone).rotation.x = Q; }
    b.soft(g, 0, 2.24, 0, f.w * 0.62, 0.26, 0.06, "#fff6e2", 0.03); b.cylinder(g, 0, 2.24, 0.04, 0.1, 0.02, "#e39a3c").rotation.x = Q; for (const s of [-1, 1]) b.soft(g, s * 0.3, 2.24, 0.036, 0.3, 0.05, 0.01, "#a8432f", 0.004);
  },
  stretchbar: (b, g, f) => {
    b.soft(g, 0, 0.03, 0, f.w, 0.06, f.d, "#c98a5a", 0.03); b.soft(g, 0, 0.045, 0, f.w * 0.9, 0.06, f.d * 0.86, "#d9a273", 0.03);
    for (const [x, h] of [[-0.46, 0.75], [0, 1.1], [0.46, 1.5]] as const) b.cylinder(g, x * f.w, h / 2, -f.d * 0.2, 0.045, h, "#3f8f8a");
    b.cylinder(g, -0.23 * f.w, 0.74, -f.d * 0.2, 0.035, f.w * 0.46, "#f0c419").rotation.z = Q; b.cylinder(g, 0.23 * f.w, 1.08, -f.d * 0.2, 0.035, f.w * 0.46, "#f0c419").rotation.z = Q;
    b.soft(g, 0.46 * f.w, 1.42, -f.d * 0.14, 0.42, 0.5, 0.04, CREAM, 0.02); b.sphere(g, 0.46 * f.w, 1.54, -f.d * 0.14 + 0.03, 0.08, "#3f8f8a"); b.box(g, 0.46 * f.w, 1.4, -f.d * 0.14 + 0.03, 0.05, 0.18, 0.01, "#3f8f8a", false); b.box(g, 0.46 * f.w + 0.06, 1.45, -f.d * 0.14 + 0.03, 0.18, 0.04, 0.01, "#3f8f8a", false).rotation.z = 0.5;
  },
  waterplant: (b, g, f) => {
    // Dos estanques, filtro de arena y agua que sale clara.
    b.soft(g, 0, 0.06, 0, f.w, 0.12, f.d, "#c9c4b4", 0.04);
    for (const [i, x] of [-0.3, 0.06].entries()) { const [px, pool] = [x * f.w, ["#8a8a5c", "#5fb0c4"][i]]; b.cylinder(g, px, 0.42, 0.1, 0.72, 0.64, "#dcd7c8"); b.cylinder(g, px, 0.745, 0.1, 0.74, 0.05, "#7f9aa0", false); b.cylinder(g, px, 0.775, 0.1, 0.63, 0.03, pool, false); b.box(g, px, 0.86, 0.1, 1.36, 0.05, 0.12, YELLOW); b.cylinder(g, px, 0.94, 0.1, 0.07, 0.16, STEEL); for (let k = 0; k < 3; k++) b.hoop(g, px, 0.79, 0.1, 0.2 + k * 0.15, 0.012, i ? "#d3f1f6" : "#b5b184").rotation.x = Q; }
    b.cylinder(g, f.w * 0.37, 0.86, -0.1, 0.42, 1.44, "#4f8fb0"); b.sphere(g, f.w * 0.37, 1.58, -0.1, 0.84, "#4f8fb0").scale.y = 0.4; for (const y of [0.4, 1.3]) b.cylinder(g, f.w * 0.37, y, -0.1, 0.435, 0.07, CREAM, false); b.sphere(g, f.w * 0.37, 0.95, 0.31, 0.2, "#dff4fa").scale.z = 0.2;
    for (const [x, w] of [[-0.12, 0.3], [0.22, 0.24]] as const) { b.cylinder(g, x * f.w, 0.3, 0.72, 0.07, w * f.w, "#3f7f9a").rotation.z = Q; b.cylinder(g, x * f.w, 0.3, 0.72, 0.1, 0.09, STEEL).rotation.z = Q; b.hoop(g, x * f.w, 0.5, 0.72, 0.1, 0.02, RED).rotation.x = Q; }
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.box(g, (i - 2) * f.w * 0.24, 0.42, s * f.d * 0.48, 0.04, 0.7, 0.04, STEEL, false);
    b.box(g, 0, 0.76, -f.d * 0.48, f.w * 0.97, 0.04, 0.04, STEEL, false);
  },
  seat: (b, g, f) => {
    for (let i = 0; i < 3; i++) b.soft(g, 0, 0.44, (i - 1) * f.d * 0.3, f.w, 0.07, f.d * 0.24, "#c99a5e", 0.03);
    for (let i = 0; i < 2; i++) b.soft(g, 0, 0.66 + i * 0.2, -f.d * 0.46, f.w, 0.14, 0.06, "#b98650", 0.03);
    for (const s of [-1, 1]) { b.box(g, s * f.w * 0.4, 0.21, 0, 0.08, 0.42, f.d * 0.8, DARK); b.box(g, s * f.w * 0.4, 0.66, -f.d * 0.5, 0.07, 0.6, 0.05, DARK); }
  },
  bin: (b, g, f) => {
    b.taper(g, 0, 0.42, 0, f.w * 0.36, f.w * 0.44, 0.84, "#3f7f6a"); b.cylinder(g, 0, 0.88, 0, f.w * 0.47, 0.09, "#2f5f50");
    b.sphere(g, 0.08, 0.95, 0, 0.13, CREAM); b.box(g, -0.12, 0.97, 0.06, 0.16, 0.12, 0.1, "#d8a45a").rotation.y = 0.5;
  },
  sandbin: (b, g, f) => {
    b.soft(g, 0, 0.32, 0, f.w, 0.64, f.d, RED, 0.06); b.taper(g, 0, 0.7, 0, f.w * 0.36, 0.1, 0.18, "#e6cc8c").scale.z = 0.6;
    b.soft(g, 0, 0.36, f.d / 2 + 0.005, f.w * 0.6, 0.26, 0.02, CREAM, 0.01);
    const shovel = b.cylinder(g, f.w * 0.28, 0.9, 0, 0.022, 0.7, "#a8764a"); shovel.rotation.z = -0.35;
    b.soft(g, f.w * 0.4, 1.24, 0, 0.16, 0.05, 0.05, DARK, 0.02);
  },
  estop: (b, g) => {
    b.cylinder(g, 0, 0.55, 0, 0.06, 1.1, STEEL); b.soft(g, 0, 1.16, 0, 0.36, 0.36, 0.18, YELLOW, 0.05);
    for (const s of [-1, 1]) { b.cylinder(g, 0, 1.16, s * 0.11, 0.12, 0.07, RED).rotation.x = Q; }
    b.cylinder(g, 0, 0.03, 0, 0.18, 0.06, DARK); b.sphere(g, 0, 1.42, 0, 0.08, "#ff6a4a");
  },
  freezer: (b, g, f) => {
    b.soft(g, 0, f.h / 2, 0, f.w, f.h, f.d, f.variant ? "#e8a0b4" : "#4f9ac0", 0.06); b.box(g, 0, 0.92, f.d / 2 + 0.01, f.w * 0.92, 1.4, 0.02, "#dff4fa");
    for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) b.soft(g, (i - 3.5) * f.w * 0.11, 0.46 + row * 0.44, f.d / 2 + 0.03, 0.13, 0.26, 0.06, ["#d8432f", "#f0c419", "#5aa86a", "#f7f2e2", "#7d6aa8"][(i * 3 + row) % 5], 0.03);
    b.box(g, 0, 0.92, f.d / 2 + 0.07, 0.05, 1.4, 0.03, STEEL);
  },
  gondola: (b, g, f) => {
    b.box(g, 0, f.h / 2, 0, f.w, f.h, 0.08, CREAM);
    for (const s of [-1, 1]) for (let row = 0; row < 3; row++) {
      b.box(g, 0, 0.16 + row * 0.4, s * f.d * 0.26, f.w, 0.05, f.d * 0.46, "#d8c8a8");
      for (let i = 0; i < 7; i++) b.soft(g, (i - 3) * f.w * 0.135, 0.31 + row * 0.4, s * f.d * 0.28, 0.24, 0.24 - (i % 3) * 0.03, 0.18, (f.variant ? ["#5f8fc0", "#f4e9d0", "#c9607a"] : ["#f0c419", "#d8432f", "#e8873a"])[(i + row) % 3], 0.03);
    }
  },
  till: (b, g, f) => {
    b.soft(g, 0, 0.45, 0, f.w, 0.9, f.d, "#4f9a6b", 0.05); b.soft(g, 0, 0.93, 0, f.w + 0.08, 0.08, f.d + 0.08, CREAM, 0.03);
    b.soft(g, -0.4, 1.1, 0, 0.42, 0.26, 0.36, DARK, 0.04); b.box(g, -0.4, 1.32, -0.06, 0.34, 0.22, 0.04, "#a9f0c0").rotation.x = -0.25;
    for (let i = 0; i < 4; i++) b.cylinder(g, 0.3 + i * 0.17, 1.05, 0.1, 0.055, 0.17, ["#d8432f", "#f0c419", "#5aa86a", "#4f8fc0"][i]);
  },
  gascage: (b, g, f) => {
    b.box(g, 0, 0.05, 0, f.w, 0.1, f.d, DARK); b.box(g, 0, f.h, 0, f.w, 0.06, f.d, STEEL);
    for (let i = 0; i < 4; i++) { const x = (i - 1.5) * f.w * 0.23; b.cylinder(g, x, 0.52, 0, 0.19, 0.76, i % 2 ? "#e8873a" : "#4f8fc0"); b.sphere(g, x, 0.9, 0, 0.19, i % 2 ? "#e8873a" : "#4f8fc0", 0.6); b.cylinder(g, x, 1.06, 0, 0.06, 0.12, DARK); }
    for (let i = 0; i <= 10; i++) b.box(g, (i / 10 - 0.5) * f.w, f.h / 2, f.d / 2, 0.025, f.h, 0.025, STEEL, false);
    for (const s of [-1, 1]) for (const z of [-1, 1]) b.box(g, s * f.w / 2, f.h / 2, z * f.d / 2, 0.06, f.h, 0.06, STEEL);
  },
  dumpster: (b, g, f) => {
    b.soft(g, 0, 0.54, 0, f.w, 0.86, f.d, "#4f7f5c", 0.06); b.soft(g, -f.w * 0.24, 1.04, 0, f.w * 0.5, 0.08, f.d * 1.04, "#35583f", 0.03).rotation.z = 0.1;
    b.soft(g, f.w * 0.22, 1.08, 0, 0.5, 0.34, 0.5, DARK, 0.14); b.box(g, f.w * 0.36, 1.1, 0.2, 0.34, 0.3, 0.26, "#c99a5e").rotation.y = 0.5;
    for (const s of [-1, 1]) for (const z of [-1, 1]) b.sphere(g, s * f.w * 0.4, 0.09, z * f.d * 0.36, 0.09, DARK);
  },
  panel: (b, g, f) => {
    b.soft(g, 0, f.h / 2 + 0.05, 0, f.w, f.h, f.d, STEEL, 0.04); b.box(g, 0, f.h / 2 + 0.1, f.d / 2 + 0.01, f.w * 0.84, f.h * 0.78, 0.02, "#8d969c");
    b.box(g, 0, 1.1, f.d / 2 + 0.03, 0.3, 0.3, 0.02, YELLOW).rotation.z = Math.PI / 4;
    for (let i = 0; i < 5; i++) b.box(g, (i - 2) * 0.14, 0.5, f.d / 2 + 0.03, 0.08, 0.16, 0.04, i === 3 ? RED : DARK);
  },
  drums: (b, g, f) => { drum(b, g, -0.32, 0.05, f.variant ? RED : "#4f8fc0"); drum(b, g, 0.32, -0.06, f.variant ? "#e8873a" : "#5f7f5c"); },
  workbench: (b, g, f) => {
    b.soft(g, 0, 0.82, 0, f.w, 0.12, f.d, "#a8764a", 0.03); b.soft(g, f.w * 0.3, 0.4, 0, f.w * 0.32, 0.72, f.d * 0.86, RED, 0.04);
    for (const z of [-1, 1]) b.box(g, -f.w * 0.44, 0.4, z * f.d * 0.38, 0.1, 0.78, 0.1, "#7f5636");
    for (let i = 0; i < 3; i++) b.box(g, f.w * 0.3, 0.2 + i * 0.22, f.d * 0.44, 0.3, 0.04, 0.03, STEEL);
    b.soft(g, -0.5, 0.94, 0.05, 0.4, 0.12, 0.3, "#d9c9a8", 0.05); b.soft(g, -0.36, 1, 0, 0.3, 0.1, 0.26, "#8f7a5a", 0.05); b.soft(g, 0.3, 0.92, 0.1, 0.44, 0.05, 0.08, STEEL, 0.02);
  },
  tires: (b, g) => {
    for (const [x, z, n] of [[-0.26, -0.2, 4], [0.3, 0.16, 3]]) for (let i = 0; i < n; i++) { b.hoop(g, x, 0.12 + i * 0.22, z, 0.24, 0.11, i % 2 ? "#35373d" : DARK).rotation.x = Q; }
  },
  washer: (b, g, f) => {
    b.soft(g, 0, 0.1, 0, f.w, 0.2, f.d, STEEL, 0.04); b.soft(g, 0, f.h, 0, f.w, 0.2, f.d, "#4f8fc0", 0.05); b.cylinder(g, 0, f.h / 2, 0, 0.1, f.h, STEEL);
    for (let i = 0; i < 6; i++) b.taper(g, 0, 0.36 + i * 0.27, 0, 0.42, 0.36, 0.2, i % 2 ? "#5fb8d8" : "#e8607a", 10);
  },
  vacuum: (b, g, f) => {
    b.soft(g, 0, 0.66, 0, f.w * 0.8, 1.3, f.d * 0.8, "#4f8fc0", 0.12); b.cylinder(g, 0, 1.38, 0, 0.24, 0.16, CREAM); b.box(g, 0, 0.92, f.d * 0.41, 0.34, 0.3, 0.02, "#22313a");
    b.hoop(g, f.w * 0.42, 0.62, 0, 0.3, 0.05, DARK).rotation.y = Q;
  },
  charger: (b, g, f) => {
    b.soft(g, 0, 0.76, 0, f.w * 0.76, 1.5, f.d * 0.6, CREAM, 0.12); b.box(g, 0, 1.12, f.d * 0.31, 0.3, 0.34, 0.02, "#22313a"); b.soft(g, 0, 0.7, f.d * 0.32, 0.16, 0.2, 0.06, "#4fc08a", 0.03);
    b.hoop(g, f.w * 0.4, 0.62, 0, 0.24, 0.035, DARK).rotation.y = Q; b.box(g, 0, 1.36, f.d * 0.305, 0.34, 0.06, 0.02, "#4fc08a", false);
  },
  tanker: (b, g, f) => {
    cab(b, g, f.w, f.d, RED);
    const tank = b.cylinder(g, -f.w * 0.12, 1.42, 0, f.d * 0.42, f.w * 0.68, "#dfe4e6"); tank.rotation.z = Q;
    for (const x of [-0.4, -0.22, -0.02, 0.16]) b.cylinder(g, f.w * x, 1.42, 0, f.d * 0.43, 0.08, STEEL).rotation.z = Q;
    for (const s of [-1, 1]) { b.box(g, -f.w * 0.12, 1.42, s * f.d * 0.425, f.w * 0.6, 0.2, 0.02, RED, false); b.box(g, -f.w * 0.3, 1.42, s * f.d * 0.435, 0.34, 0.34, 0.02, YELLOW).rotation.z = Math.PI / 4; }
    for (const x of [-0.28, 0]) b.cylinder(g, f.w * x, 2.24, 0, 0.18, 0.12, DARK);
  },
  truck: (b, g, f) => {
    cab(b, g, f.w, f.d, "#3f7f9e"); b.soft(g, -f.w * 0.12, 1.5, 0, f.w * 0.7, 1.7, f.d * 0.94, CREAM, 0.06);
    for (const s of [-1, 1]) { b.box(g, -f.w * 0.12, 1.5, s * f.d * 0.475, f.w * 0.6, 0.5, 0.02, "#e8873a", false); b.sphere(g, -f.w * 0.12, 1.5, s * f.d * 0.48, 0.32, "#f0c419").scale.z = 0.04; }
  },
  busstop: (b, g, f) => {
    const line = f.variant === 1 ? "azul" as const : "roja" as const;
    for (const s of [-1, 1]) b.box(g, s * f.w * 0.46, 1, -f.d * 0.3, 0.08, 2, 0.08, "#3f7f6a");
    b.soft(g, 0, 2.02, -0.05, f.w, 0.1, f.d, BUS_LINES[line].color, 0.04); b.box(g, 0, 1.2, -f.d * 0.34, f.w * 0.88, 1.2, 0.04, "#cfe8ee"); b.soft(g, 0, 0.44, -0.12, f.w * 0.74, 0.08, 0.36, "#c99a5e", 0.03);
    for (const s of [-1, 1]) b.box(g, s * 0.6, 0.22, -0.12, 0.08, 0.42, 0.28, DARK);
    b.soft(g, 0, 1.76, -f.d * 0.3, 0.8, 0.24, 0.05, BUS_LINES[line].color, 0.03);
    buildStopFlag(b, g, f.w / 2 + 0.25, 0, line);
  },
  totem: (b, g, f) => {
    b.soft(g, 0, f.h / 2, 0, f.w, f.h, f.d * 0.7, CREAM, 0.08); b.soft(g, 0, f.h - 0.42, 0, f.w * 1.12, 0.7, f.d * 0.86, RED, 0.1);
    for (const s of [-1, 1]) {
      b.sphere(g, 0, f.h - 0.48, s * f.d * 0.42, 0.2, YELLOW, 1.1).scale.z = 0.05; b.taper(g, 0, f.h - 0.24, s * f.d * 0.42, 0.14, 0.01, 0.26, YELLOW, 8).scale.z = 0.15;
      for (let i = 0; i < 3; i++) { b.box(g, 0, 1.96 - i * 0.44, s * f.d * 0.36, f.w * 0.82, 0.32, 0.02, "#22313a"); b.box(g, 0.16, 1.96 - i * 0.44, s * f.d * 0.38, 0.4, 0.12, 0.02, ["#a9f0c0", "#ffe08a", "#ffb08a"][i], false); }
    }
  },
};

/** Descuidos: piezas pequeñas que se retiran al corregirlos. */
export type PropKind = "exhaust" | "butt" | "phone" | "can" | "hose" | "rags" | "cable" | "boxes" | "plug" | "oil" | "pan" | "strip" | "coffee" | "dust" | "battery" | "shavings" | "wetmold" | "mask" | "bottle";
export const PROPS: Record<PropKind, (b: Builder, g: THREE.Object3D) => void> = {
  exhaust: (b, g) => { for (const [x, y, r] of [[-0.25, 0.3, 0.15], [0, 0.42, 0.21], [0.32, 0.6, 0.27]]) b.sphere(g, x, y, 0, r, "#8d8f94"); },
  butt: (b, g) => { b.cylinder(g, 0, 0.09, 0, 0.05, 0.4, CREAM).rotation.z = Q; b.cylinder(g, 0.24, 0.09, 0, 0.052, 0.1, "#ff6a2a").rotation.z = Q; b.sphere(g, 0.3, 0.32, 0, 0.09, "#b9babd"); b.sphere(g, 0.24, 0.52, 0, 0.12, "#cfd0d2"); },
  phone: (b, g) => { b.soft(g, 0, 0.3, 0, 0.3, 0.52, 0.06, DARK, 0.04).rotation.x = -0.4; b.box(g, 0, 0.31, 0.035, 0.24, 0.42, 0.02, "#8fe0ff").rotation.x = -0.4; },
  can: (b, g) => { b.soft(g, 0, 0.28, 0, 0.44, 0.54, 0.24, RED, 0.06); b.cylinder(g, 0.14, 0.6, 0, 0.05, 0.14, DARK); b.soft(g, -0.08, 0.62, 0, 0.2, 0.06, 0.07, RED, 0.02); b.cylinder(g, 0.42, 0.04, 0.16, 0.07, 0.05, YELLOW); },
  hose: (b, g) => { b.hoop(g, 0, 0.07, 0, 0.3, 0.05, DARK).rotation.x = Q; b.hoop(g, 0.06, 0.15, 0, 0.24, 0.05, "#44474e").rotation.x = Q; b.taper(g, 0.4, 0.02, 0.1, 0.18, 0.18, 0.02, "#7a5ea8"); },
  rags: (b, g) => { for (const [x, y, z, c] of [[-0.14, 0.1, 0, "#c9b48a"], [0.14, 0.12, 0.08, "#8a7450"], [0, 0.24, 0, "#a8505a"]] as const) b.soft(g, x, y, z, 0.38, 0.18, 0.32, c, 0.08).rotation.y = x * 5; },
  cable: (b, g) => { b.hoop(g, 0, 0.06, 0, 0.26, 0.035, "#3f9a58").rotation.x = Q; b.cylinder(g, 0.4, 0.26, 0, 0.03, 0.52, STEEL); b.soft(g, 0.4, 0.54, 0, 0.18, 0.1, 0.1, "#3f9a58", 0.03); },
  boxes: (b, g) => { b.box(g, -0.18, 0.24, 0, 0.5, 0.48, 0.46, "#c99a5e"); b.box(g, 0.32, 0.18, 0.06, 0.4, 0.36, 0.38, "#b98650"); b.box(g, -0.08, 0.64, 0, 0.42, 0.32, 0.38, "#d8ac70").rotation.y = 0.3; },
  plug: (b, g) => { b.taper(g, 0, 0.02, 0, 0.46, 0.46, 0.02, "#7fc4dc"); b.soft(g, 0, 0.1, 0, 0.5, 0.12, 0.18, CREAM, 0.04); for (const x of [-0.14, 0.06]) b.soft(g, x, 0.2, 0, 0.13, 0.12, 0.12, DARK, 0.03); b.sphere(g, 0.2, 0.24, 0, 0.06, YELLOW); },
  strip: (b, g) => { for (const [x, z, r] of [[-0.2, -0.1, 0.3], [0.22, 0.12, -0.4]]) { b.soft(g, x, 0.06, z, 0.56, 0.1, 0.16, CREAM, 0.03).rotation.y = r; for (const dx of [-0.14, 0, 0.14]) b.box(g, x + dx, 0.12, z, 0.07, 0.03, 0.07, DARK); } b.tube(g, [[0.4, 0.06, 0.1], [0.6, 0.05, -0.1], [0.3, 0.05, -0.36], [-0.3, 0.05, -0.3]], 0.03, DARK); },
  coffee: (b, g) => { b.taper(g, 0.12, 0.018, 0.06, 0.42, 0.42, 0.02, "#6a4a30"); b.taper(g, -0.1, 0.18, 0, 0.1, 0.14, 0.32, CREAM); b.cylinder(g, -0.1, 0.36, 0, 0.15, 0.04, RED); },
  dust: (b, g) => { for (const [x, z, r] of [[-0.24, 0, 0.2], [0.08, 0.1, 0.26], [0.32, -0.08, 0.17], [0, -0.2, 0.15]]) b.sphere(g, x, r * 0.4, z, r, "#a59f97", 0.6); },
  shavings: (b, g) => { for (let i = 0; i < 10; i++) b.hoop(g, Math.sin(i * 2.4) * 0.3, 0.09 + (i % 3) * 0.06, Math.cos(i * 1.9) * 0.22, 0.1, 0.022, i % 2 ? "#e6ebf0" : STEEL, Math.PI * 1.5).rotation.set(i * 1.3, i * 0.7, i); },
  wetmold: (b, g) => { b.taper(g, 0, 0.02, 0, 0.6, 0.6, 0.02, "#7fc4dc"); b.soft(g, 0, 0.2, 0, 0.8, 0.34, 0.5, "#8a5a36", 0.03); b.box(g, 0, 0.38, 0, 0.68, 0.03, 0.4, "#7d6a50"); for (const [x, z] of [[-0.18, 0.05], [0.14, -0.06]]) b.taper(g, x, 0.4, z, 0.12, 0.12, 0.02, "#8fd3ea"); },
  mask: (b, g) => { b.sphere(g, 0, 0.2, 0, 0.27, DARK, 0.8); b.soft(g, 0, 0.24, 0.2, 0.34, 0.16, 0.06, "#6fd08a", 0.03).rotation.x = -0.4; b.hoop(g, 0, 0.22, -0.05, 0.3, 0.03, YELLOW).rotation.x = Q; },
  bottle: (b, g) => { b.cylinder(g, 0, 0.2, 0, 0.18, 0.9, RED).rotation.z = Q; b.sphere(g, 0.45, 0.2, 0, 0.18, RED); b.cylinder(g, 0.66, 0.2, 0, 0.06, 0.16, STEEL).rotation.z = Q; b.cylinder(g, -0.2, 0.2, 0, 0.185, 0.12, YELLOW).rotation.z = Q; },
  battery: (b, g) => { b.soft(g, 0, 0.26, 0, 0.66, 0.44, 0.4, "#3b4454", 0.06); b.sphere(g, 0, 0.36, 0, 0.32, "#4d586c", 0.7); for (const s of [-1, 1]) b.cylinder(g, s * 0.2, 0.6, 0, 0.05, 0.1, s > 0 ? RED : STEEL); b.box(g, 0, 0.26, 0.29, 0.2, 0.2, 0.02, YELLOW).rotation.z = Math.PI / 4; },
  pan: (b, g) => { b.cylinder(g, 0, 0.06, 0, 0.26, 0.1, DARK); b.cylinder(g, 0, 0.115, 0, 0.21, 0.02, "#e8a33a"); b.box(g, 0.42, 0.09, 0, 0.42, 0.04, 0.06, "#4a3324"); },
  oil: (b, g) => { b.taper(g, 0, 0.018, 0, 0.55, 0.55, 0.02, "#3a332c"); b.taper(g, 0.36, 0.022, 0.24, 0.26, 0.26, 0.02, "#3a332c"); b.taper(g, -0.1, 0.034, -0.06, 0.2, 0.2, 0.01, "#7a5ea8"); },
};
