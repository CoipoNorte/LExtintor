import { COZY_FURNITURE } from "./cozyFurniture";
import { furnitureDice } from "./officeFurniture";
import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;

/** Frutas de los árboles, en el orden de `variant`. */
export const FRUITS = [
  { name: "manzana", many: "manzanas", color: "#d9483b" }, { name: "naranja", many: "naranjas", color: "#ef9a35" },
  { name: "pera", many: "peras", color: "#c6cf5a" }, { name: "ciruela", many: "ciruelas", color: "#8a5aa8" },
] as const;
/**
 * Fruta de cualquier árbol, o null si no es frutal. Es la única regla: la usan
 * el dibujo de la copa y lo que cae al regarlo, así que nunca se contradicen.
 */
export function treeFruit(f: FurnitureDef, seed: number): number | null {
  if (f.kind === "fruittree") return f.variant % FRUITS.length;
  // De la 10 en adelante son árboles nativos: nada que recoger.
  if (f.kind !== "tree" || f.variant >= 10) return null;
  const { roll, pick } = furnitureDice(f, seed);
  const species = roll(1);
  return species >= 0.42 && species < 0.7 ? pick([0, 1, 2], 2) : null;
}
/** Dónde cuelga cada fruta de la copa: siempre del lado de la cámara. */
export const FRUIT_SLOTS: Array<[number, number, number]> = [[0.15, 1.62, 1.02], [0.78, 1.85, 0.72], [1.04, 1.55, 0.05], [-0.4, 2, 0.86], [0.62, 2.35, 0.5]];

export function buildFruit(b: Builder, g: THREE.Object3D, x: number, y: number, z: number, kind: number, r = 0.1) {
  const { color } = FRUITS[kind % 4];
  b.sphere(g, x, y, z, r, color, kind % 4 === 2 ? 1.25 : 0.95);
  if (kind % 4 === 2) b.sphere(g, x, y + r * 0.9, z, r * 0.55, color);
  b.cylinder(g, x, y + r * 1.15, z, 0.01, r * 0.6, "#6b4a30");
  b.sphere(g, x + r * 0.45, y + r * 1.15, z, r * 0.32, "#7fae55", 0.4);
}

/** Casita de madera: bodega (0), cocina del campamento (1) o cabaña de Nickolai (2). */
const lodge: Build = (b, g, f) => {
  // La cabaña del Centro cambia de aspecto en vivo: la dibuja `HomeHouse`.
  if (f.variant === 3) return;
  const kitchen = f.variant === 1;
  const { w, d, h } = f;
  const wall = h * 0.58;
  const den = f.variant === 2;
  const [body, plank, roof, tile, trim] = den ? ["#8a5f3c", "#75502f", "#5a6b52", "#4a5a44", "#5b3d28"] : kitchen ? ["#e6d3ae", "#d6bf95", "#c0563f", "#a94634", "#8a5a38"] : ["#a67c4e", "#93693f", "#6f7f4a", "#5d6c3c", "#6b4630"];
  const front = d / 2;
  b.soft(g, 0, 0.1, 0.1, w + 0.4, 0.2, d + 0.6, "#8f8b80", 0.05);
  b.box(g, 0, 0.2 + wall / 2, 0, w, wall, d, body);
  for (let i = 0; i < 5; i++) for (const [x, z, ww, dd] of [[0, front + 0.012, w, 0.03], [w / 2 + 0.012, 0, 0.03, d]]) b.box(g, x, 0.32 + i * wall / 5, z, ww - 0.04, 0.05, dd, plank, false);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.soft(g, sx * w / 2, 0.2 + wall / 2, sz * front, 0.2, wall, 0.2, trim, 0.03);
  // Tejado a dos aguas con tejas en hileras.
  const rise = h - wall;
  const slope = Math.atan2(rise, front + 0.45);
  const run = Math.hypot(rise, front + 0.45);
  for (const s of [-1, 1]) {
    const lid = b.soft(g, 0, 0.2 + wall + rise / 2, s * (front + 0.45) / 2, w + 0.7, 0.12, run, roof, 0.03);
    lid.rotation.x = s * slope;
    for (let i = 1; i < 5; i++) {
      const k = i / 5;
      const row = b.box(g, 0, 0.29 + wall + rise * (1 - k), s * (front + 0.45) * k, w + 0.72, 0.05, 0.07, tile);
      row.rotation.x = s * slope;
    }
  }
  b.soft(g, 0, 0.29 + wall + rise, 0, w + 0.8, 0.13, 0.24, trim, 0.04);
  for (const s of [-1, 1]) { const end = b.gable(g, s * w / 2, 0.2 + wall, 0, d, rise * 0.92, 0.1, body); end.rotation.y = Math.PI / 2; }
  // Puerta en el centro y dos ventanas cálidas con jardinera.
  b.soft(g, 0, 0.2 + 0.56, front + 0.03, 1, 1.14, 0.08, trim, 0.03);
  b.soft(g, 0, 0.2 + 0.52, front + 0.06, 0.8, 1.02, 0.08, den ? "#b5532f" : kitchen ? "#5f8f8a" : "#7b4a34", 0.03);
  b.sphere(g, 0.27, 0.72, front + 0.12, 0.045, "#f0c668");
  b.soft(g, 0, 0.11, front + 0.5, 1.3, 0.1, 0.6, "#b0a895", 0.03);
  for (const s of [-1, 1]) {
    const x = s * w * 0.32;
    b.soft(g, x, 0.95, front + 0.03, 1, 0.72, 0.07, trim, 0.02);
    b.box(g, x, 0.95, front + 0.07, 0.84, 0.56, 0.03, "#ffe2a0");
    b.box(g, x, 0.95, front + 0.09, 0.05, 0.56, 0.02, trim, false); b.box(g, x, 0.95, front + 0.09, 0.84, 0.05, 0.02, trim, false);
    b.soft(g, x, 0.52, front + 0.16, 1, 0.15, 0.22, trim, 0.03);
    for (let i = 0; i < 5; i++) b.sphere(g, x - 0.4 + i * 0.2, 0.64, front + 0.18, 0.09, kitchen ? ["#6f9c4e", "#e0503f"][i % 2] : ["#c9a7e4", "#f4a6b8", "#6f9c4e"][i % 3], 0.85);
  }
  if (den) {
    // Troncos vistos, chimenea torcida, leña, botas, nido de Felipito y un parche en el tejado.
    for (let i = 0; i < 6; i++) { const y = 0.3 + i * (wall / 6); for (const z of [-1, 1]) for (const s of [-1, 1]) { const long = z > 0 ? (w - 1.05) / 2 : w / 2; b.cylinder(g, s * (w / 2 + 0.12 - long / 2), y, z * (front + 0.015), 0.1, long, i % 2 ? body : "#966a45").rotation.z = Math.PI / 2; } for (const s of [-1, 1]) b.cylinder(g, s * (w / 2 + 0.01), y + 0.05, 0, 0.1, d + 0.3, i % 2 ? "#966a45" : body).rotation.x = Math.PI / 2; }
    b.soft(g, -w * 0.28, h + 0.12, -d * 0.16, 0.6, 1, 0.6, "#8f8b80", 0.06).rotation.z = 0.07; b.soft(g, -w * 0.3, h + 0.66, -d * 0.16, 0.74, 0.13, 0.74, "#76736a", 0.04).rotation.z = 0.07;
    b.soft(g, w * 0.2, 0.36 + wall + rise * 0.55, (front + 0.45) * 0.46, 0.8, 0.07, 0.7, "#a9713f", 0.02).rotation.x = slope;
    b.lathe(g, w * 0.36, h + 0.2, 0, [[0.12, 0], [0.32, 0.12], [0.34, 0.2], [0.26, 0.2], [0.1, 0.08]], "#a88652"); for (let i = 0; i < 9; i++) { const twig = b.cylinder(g, w * 0.36 + Math.cos(i * 0.7) * 0.29, h + 0.33, Math.sin(i * 0.7) * 0.29, 0.014, 0.34, i % 2 ? "#8a6242" : "#c2a06a"); twig.rotation.set(1.2, i * 0.7, 0.4); }
    for (let i = 0; i < 9; i++) b.cylinder(g, w / 2 + 0.36, 0.3 + Math.floor(i / 3) * 0.2, -0.7 + (i % 3) * 0.25 + Math.floor(i / 3) * 0.05, 0.11, 0.62, i % 2 ? "#8a6242" : "#a87a4b").rotation.z = Math.PI / 2;
    b.cylinder(g, -w / 2 + 0.25, 0.34, front + 0.85, 0.24, 0.42, "#7a5638"); b.cylinder(g, -w / 2 + 0.25, 0.56, front + 0.85, 0.21, 0.02, "#e0c08c"); b.cylinder(g, -w / 2 + 0.36, 0.82, front + 0.85, 0.024, 0.62, "#c99a63").rotation.z = -0.5; b.soft(g, -w / 2 + 0.2, 0.62, front + 0.85, 0.24, 0.12, 0.04, "#9aa2a8", 0.01).rotation.z = -0.5;
    for (const [x, a] of [[0.72, 0.2], [0.92, -0.5]]) { b.soft(g, x, 0.3, front + 0.42, 0.13, 0.28, 0.14, "#5f4630", 0.03).rotation.y = a; b.soft(g, x, 0.2, front + 0.5, 0.14, 0.1, 0.24, "#5f4630", 0.03).rotation.y = a; }
    // Tendedero con los calcetines que Felipito no ha robado todavía.
    b.cylinder(g, -w / 2 - 0.95, 0.9, front - 0.3, 0.04, 1.8, trim); b.tube(g, [[-w / 2, 1.5, front - 0.2], [-w / 2 - 0.5, 1.36, front - 0.25], [-w / 2 - 0.95, 1.66, front - 0.3]], 0.012, "#f0e3c4"); ["#d9483b", "#f0c44c", "#5f8f8a"].forEach((c, i) => b.soft(g, -w / 2 - 0.22 - i * 0.24, 1.26 + i * 0.02, front - 0.24, 0.1, 0.24, 0.04, c, 0.02));
    b.box(g, 0.52, 1.5, front + 0.3, 0.05, 0.05, 0.5, trim); b.lathe(g, 0.52, 1.2, front + 0.5, [[0.09, 0], [0.11, 0.03], [0.1, 0.2], [0.04, 0.27]], "#ffd27a");
  } else if (kitchen) {
    // Chimenea grande con humo de ladrillo, olla de letrero, leña y cajas de verdura.
    b.soft(g, w * 0.3, h + 0.2, -d * 0.18, 0.62, 1.1, 0.62, "#b5654a", 0.04); b.soft(g, w * 0.3, h + 0.78, -d * 0.18, 0.76, 0.14, 0.76, "#8f4b38", 0.03);
    b.cylinder(g, 0, 1.62, front + 0.42, 0.24, 0.26, "#4a4f55"); b.hoop(g, 0, 1.76, front + 0.42, 0.24, 0.025, "#6b7278").rotation.x = Math.PI / 2; b.sphere(g, 0, 1.75, front + 0.42, 0.18, "#e8a04a", 0.4);
    b.box(g, 0, 1.96, front + 0.2, 0.07, 0.07, 0.6, trim);
    for (let i = 0; i < 6; i++) b.cylinder(g, w / 2 + 0.32, 0.3 + Math.floor(i / 3) * 0.2, -0.5 + (i % 3) * 0.24, 0.1, 0.7, i % 2 ? "#8a6242" : "#a87a4b").rotation.z = Math.PI / 2;
    for (const [x, color] of [[-w / 2 + 0.45, "#ef8a33"], [-w / 2 + 1.05, "#7fae55"]] as const) { b.soft(g, x, 0.3, front + 0.62, 0.52, 0.36, 0.42, "#b98a55", 0.03); for (let i = 0; i < 5; i++) b.sphere(g, x - 0.16 + (i % 3) * 0.16, 0.5, front + 0.54 + Math.floor(i / 3) * 0.16, 0.095, color); }
  } else {
    // Porche con parra, barricas y racimos.
    for (const s of [-1, 1]) b.cylinder(g, s * w * 0.46, 0.85, front + 0.9, 0.06, 1.5, trim);
    b.box(g, 0, 1.6, front + 0.9, w * 0.98, 0.08, 0.08, trim);
    for (let i = 0; i < 6; i++) b.box(g, -w * 0.44 + i * w * 0.176, 1.64, front + 0.5, 0.06, 0.06, 0.95, trim);
    for (let i = 0; i < 13; i++) b.sphere(g, -w * 0.46 + i * w * 0.077, 1.72 + (i % 3) * 0.05, front + 0.55 + (i % 2) * 0.3, 0.2, ["#6f9c4e", "#86b05a", "#5a8a45"][i % 3], 0.55);
    for (const x of [-w * 0.36, -w * 0.12, w * 0.16, w * 0.38]) grapes(b, g, x, 1.5, front + 0.92, 0.05);
    for (const [x, z] of [[-w / 2 + 0.5, front + 0.5], [w / 2 - 0.45, front + 0.5]]) barrel(b, g, x, 0.2, z, 0.3, 0.62);
  }
};

function grapes(b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, color = "#7a4f9c") {
  for (let i = 0; i < 9; i++) { const row = i < 4 ? 0 : i < 7 ? 1 : 2; b.sphere(g, x + ((i % 4) - 1.5 + row * 0.5) * r * 1.1, y - row * r * 1.5 - r, z + (i % 2) * r, r, i % 3 ? color : "#91669f"); }
}
function barrel(b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, h: number) {
  b.taper(g, x, y + h * 0.25, z, r * 0.84, r, h * 0.5, "#a9743f"); b.taper(g, x, y + h * 0.75, z, r, r * 0.84, h * 0.5, "#b07c46");
  for (const [k, s] of [[0.14, 0.95], [0.5, 1.02], [0.86, 0.95]]) b.cylinder(g, x, y + h * k, z, r * s, 0.05, "#5d5b57");
  b.cylinder(g, x, y + h, z, r * 0.78, 0.03, "#8f5f33");
}

const cask: Build = (b, g, f) => {
  if (f.variant === 1) { barrel(b, g, 0, 0, 0, f.w * 0.42, f.h * 0.72); for (let i = 0; i < 3; i++) grapes(b, g, -0.16 + i * 0.16, f.h * 0.72 + 0.17, 0, 0.06, i % 2 ? "#8aa84a" : "#7a4f9c"); return; }
  // Barricas tumbadas en su caballete.
  for (const x of [-1, 1]) b.soft(g, x * f.w * 0.3, 0.12, 0, 0.12, 0.24, f.d, "#6b4630", 0.02);
  for (const [x, y] of [[-f.w * 0.25, 0.5], [f.w * 0.25, 0.5], [0, 1.08]]) {
    const lay = new THREE.Group(); lay.position.set(x, y, -f.d * 0.42); lay.rotation.x = Math.PI / 2; g.add(lay);
    barrel(b, lay, 0, 0, 0, 0.33, f.d * 0.84);
    b.cylinder(g, x, y - 0.06, f.d * 0.46, 0.035, 0.12, "#e0b34f").rotation.x = Math.PI / 2;
  }
};

const vine: Build = (b, g, f) => {
  // Espaldera: postes, alambres y una cepa cada metro largo.
  b.soft(g, 0, 0.05, 0, f.w + 0.3, 0.1, 0.8, "#7d5738", 0.04);
  const posts = Math.round(f.w / 2.2);
  for (let i = 0; i <= posts; i++) b.taper(g, -f.w / 2 + i * f.w / posts, 0.68, 0, 0.055, 0.045, 1.36, "#8a6242", 8);
  for (const y of [0.62, 1.2]) b.box(g, 0, y, 0, f.w, 0.025, 0.025, "#b9b3a2", false);
  const plants = Math.round(f.w / 1.1);
  for (let i = 0; i < plants; i++) {
    const x = -f.w / 2 + (i + 0.5) * f.w / plants;
    const stem = b.taper(g, x, 0.36, 0, 0.06, 0.035, 0.68, "#6b4a30", 7); stem.rotation.z = (i % 2 ? 1 : -1) * 0.14;
    for (let k = 0; k < 4; k++) b.sphere(g, x - 0.33 + k * 0.22, 0.84 + ((i + k) % 3) * 0.15, (k % 2 ? 1 : -1) * 0.1, 0.23, ["#6f9c4e", "#86b05a", "#5a8a45"][(i + k) % 3], 0.8);
    grapes(b, g, x - 0.12, 0.78, 0.26, 0.055, f.z < -38 ? "#a9bf4f" : "#7a4f9c");
    if (i % 2) grapes(b, g, x + 0.3, 0.92, 0.24, 0.048);
  }
};

/** Un sándwich de dos pisos. */
export function buildSandwich(b: Builder, g: THREE.Object3D, x: number, y: number, z: number, s = 1) {
  const slab = (dy: number, h: number, w: number, color: string) => b.soft(g, x, y + dy * s, z, w * s, h * s, w * 0.8 * s, color, 0.02 * s);
  slab(0.03, 0.06, 0.27, "#e0b070"); slab(0.075, 0.03, 0.3, "#8fbf5a"); slab(0.1, 0.03, 0.27, "#d9483b"); slab(0.125, 0.025, 0.29, "#f7d04f"); slab(0.17, 0.07, 0.27, "#e8bd80");
  b.sphere(g, x, y + 0.24 * s, z, 0.03 * s, "#8aa84a"); b.cylinder(g, x, y + 0.2 * s, z, 0.006 * s, 0.12 * s, "#f3e2b4");
}

const longtable: Build = (b, g, f) => {
  const { w, d, h } = f;
  b.soft(g, 0, h, 0, w, 0.09, d * 0.48, "#b98a55", 0.03);
  b.box(g, 0, h + 0.05, 0, w * 0.96, 0.012, d * 0.2, "#fff6e4", false);
  for (let i = 0; i < 12; i++) if (i % 2) b.box(g, -w * 0.48 + (i + 0.5) * w * 0.08, h + 0.058, 0, w * 0.08, 0.01, d * 0.2, "#d9573f", false);
  for (const x of [-w * 0.4, 0, w * 0.4]) { b.soft(g, x, h / 2, 0, 0.12, h, d * 0.36, "#8a6242", 0.02); b.soft(g, x, 0.17, 0, 0.1, 0.12, d * 0.94, "#8a6242", 0.02); }
  for (const s of [-1, 1]) b.soft(g, 0, 0.36, s * d * 0.4, w * 0.98, 0.08, 0.32, "#a87a4b", 0.03);
  // Fuentes de sándwiches, jarra de limonada, vasos y fruta.
  for (const x of [-w * 0.32, w * 0.24]) {
    b.taper(g, x, h + 0.08, 0.02, 0.32, 0.42, 0.05, "#fffaf0", 18);
    for (let i = 0; i < 5; i++) buildSandwich(b, g, x + Math.cos(i * 1.26) * 0.2, h + 0.1, 0.02 + Math.sin(i * 1.26) * 0.17, 0.62);
    buildSandwich(b, g, x, h + 0.21, 0.02, 0.62);
  }
  b.taper(g, -0.15, h + 0.2, -0.1, 0.12, 0.1, 0.3, "#f7e08a"); b.hoop(g, -0.27, h + 0.2, -0.1, 0.08, 0.016, "#fff6e4"); b.sphere(g, -0.15, h + 0.36, -0.1, 0.07, "#f2c53d", 0.5);
  for (const [x, z] of [[-w * 0.44, 0.3], [-w * 0.12, 0.3], [w * 0.1, -0.3], [w * 0.42, 0.28]]) b.taper(g, x, h + 0.11, z, 0.05, 0.065, 0.13, ["#8fc0c8", "#e8a04a"][x > 0 ? 1 : 0], 12);
  for (let i = 0; i < 3; i++) buildFruit(b, g, w * 0.02 + i * 0.13, h + 0.12, 0.12 - (i % 2) * 0.12, i + f.variant, 0.07);
};

/** Bancal de zanahorias: tierra levantada y un penacho cada palmo. */
const carrots: Build = (b, g, f) => {
  b.soft(g, 0, 0.08, 0, f.w, 0.16, f.d, "#7d5738", 0.06);
  for (const s of [-1, 1]) {
    const ridge = b.soft(g, 0, 0.17, s * f.d * 0.24, f.w - 0.2, 0.14, 0.36, "#8f6442", 0.06); ridge.castShadow = false;
    for (let i = 0; i < 11; i++) {
      const x = -f.w / 2 + 0.4 + i * (f.w - 0.8) / 10;
      const z = s * f.d * 0.24 + ((i * 7) % 3 - 1) * 0.03;
      b.taper(g, x, 0.27, z, 0.05, 0.075, 0.09, "#ef8a33", 8);
      for (let k = 0; k < 3; k++) { const leaf = b.taper(g, x + (k - 1) * 0.06, 0.42, z + (k % 2) * 0.05, 0.035, 0.008, 0.26, k % 2 ? "#7fae55" : "#5f9443", 5); leaf.rotation.z = -(k - 1) * 0.45; }
    }
  }
};

const fruittree: Build = (b, g, f) => {
  b.taper(g, 0, 0.55, 0, 0.17, 0.11, 1.1, "#7a5638", 9);
  for (const s of [-1, 1]) { const arm = b.taper(g, s * 0.24, 1.18, 0, 0.075, 0.05, 0.62, "#7a5638", 7); arm.rotation.z = -s * 0.7; }
  const [dark, light] = [["#5f8f45", "#7fae55"], ["#547f40", "#73a04c"], ["#7a9a45", "#97b557"], ["#5a7f50", "#779c62"]][f.variant % 4];
  b.sphere(g, 0, 1.95, 0, 0.88, dark, 0.86);
  for (const [x, y, z, r] of [[0.62, 1.68, 0.28, 0.54], [-0.6, 1.7, 0.2, 0.56], [0.1, 1.62, 0.6, 0.5], [0.25, 2.4, 0.15, 0.55], [-0.35, 2.28, -0.25, 0.52]]) b.sphere(g, x, y, z, r, light, 0.88);
  // Alcorque con piedras: aquí se riega.
  b.taper(g, 0, 0.05, 0, 0.7, 0.64, 0.08, "#6b4b36", 18);
  for (let i = 0; i < 10; i++) b.sphere(g, Math.cos(i * 0.628) * 0.68, 0.07, Math.sin(i * 0.628) * 0.68, 0.12, i % 2 ? "#a3a498" : "#8d8f86", 0.65);
};

const well: Build = (b, g, f) => {
  const r = f.w * 0.42;
  b.taper(g, 0, 0.36, 0, r, r * 0.96, 0.72, "#9b9c90", 18);
  for (let i = 0; i < 14; i++) for (const y of [0.16, 0.42]) b.soft(g, Math.cos(i * 0.449 + y) * r, y, Math.sin(i * 0.449 + y) * r, 0.2, 0.2, 0.2, (i + (y > 0.3 ? 1 : 0)) % 2 ? "#8d8f86" : "#aeb0a3", 0.05);
  b.hoop(g, 0, 0.74, 0, r, 0.075, "#b5b6aa").rotation.x = Math.PI / 2;
  b.cylinder(g, 0, 0.735, 0, r * 0.86, 0.02, "#3f86a6");
  for (const s of [-1, 1]) b.cylinder(g, s * r, 1.15, 0, 0.055, 1.1, "#8a6242");
  b.cylinder(g, 0, 1.4, 0, 0.06, r * 2.1, "#a87a4b").rotation.z = Math.PI / 2;
  b.cylinder(g, 0.05, 1.18, 0, 0.012, 0.42, "#e6d2a8"); b.taper(g, 0.05, 0.92, 0, 0.12, 0.15, 0.2, "#5f9cb5");
  for (const s of [-1, 1]) { const lid = b.soft(g, 0, 1.84, s * 0.3, r * 2.7, 0.08, 0.78, "#c0563f", 0.02); lid.rotation.x = s * 0.7; }
};

const scarecrow: Build = (b, g) => {
  b.cylinder(g, 0, 0.8, 0, 0.05, 1.6, "#8a6242"); b.cylinder(g, 0, 1.2, 0, 0.045, 1.5, "#8a6242").rotation.z = Math.PI / 2;
  b.soft(g, 0, 1.06, 0.02, 0.56, 0.62, 0.26, "#5f86a0", 0.07); b.soft(g, 0.12, 0.96, 0.16, 0.18, 0.18, 0.02, "#f0d58c", 0.01);
  for (const s of [-1, 1]) { b.soft(g, s * 0.45, 1.2, 0, 0.42, 0.19, 0.2, "#5f86a0", 0.05); b.sphere(g, s * 0.72, 1.2, 0, 0.1, "#e8c878", 0.8); b.sphere(g, s * 0.09, 1.62, 0.23, 0.033, "#2b211a"); }
  b.sphere(g, 0, 1.58, 0, 0.26, "#ecd2a0"); b.taper(g, 0, 1.54, 0.28, 0.04, 0.005, 0.14, "#ef8a33", 7).rotation.x = Math.PI / 2;
  b.cylinder(g, 0, 1.75, 0, 0.44, 0.045, "#d8a94e"); b.taper(g, 0, 1.9, 0, 0.25, 0.17, 0.3, "#e2b75e", 12); b.cylinder(g, 0, 1.8, 0, 0.25, 0.05, "#b5523c");
};

/** Puesto de la huerta, con toldo y canastas. */
const stall: Build = (b, g, f) => {
  const { w, d, h } = f;
  b.soft(g, 0, 0.36, 0, w, 0.72, d, "#b98a55", 0.04); b.soft(g, 0, 0.74, 0, w + 0.12, 0.07, d + 0.1, "#8a5a38", 0.02);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cylinder(g, x * (w / 2 - 0.06), h / 2, z * (d / 2 - 0.05), 0.04, h, "#8a6242");
  for (let i = 0; i < 7; i++) { const cloth = b.soft(g, -w / 2 + (i + 0.5) * w / 7, h + 0.06, 0.05, w / 7, 0.05, d + 0.5, i % 2 ? "#fff6e4" : "#ef8a33", 0.015); cloth.rotation.x = 0.2; }
  for (const x of [-0.58, 0.55]) { const basket = new THREE.Group(); basket.position.set(x, 0.78, 0.05); g.add(basket); buildHaul(b, basket, "carrot"); }
};

const signpost: Build = (b, g, f) => {
  b.taper(g, 0, f.h / 2, 0, 0.07, 0.05, f.h, "#8a6242", 8); b.sphere(g, 0, f.h + 0.03, 0, 0.09, "#6f9c4e", 0.7);
  for (const [i, color] of ["#d9573f", "#5f8fa8", "#e8b83f"].entries()) {
    const s = i % 2 ? -1 : 1;
    const arm = new THREE.Group(); arm.position.y = f.h - 0.25 - i * 0.27; arm.rotation.y = Math.PI / 4 + (i - 1) * 0.3; g.add(arm);
    b.soft(arm, s * 0.24, 0, 0.05, 0.6, 0.2, 0.05, "#d9b27a", 0.02); b.soft(arm, s * 0.24, 0, 0.08, 0.42, 0.08, 0.02, color, 0.01);
    b.taper(arm, s * 0.59, 0, 0.05, 0.12, 0.002, 0.14, "#d9b27a", 4).rotation.z = -s * Math.PI / 2;
  }
  for (let i = 0; i < 5; i++) b.sphere(g, Math.cos(i * 1.25) * 0.2, 0.06, Math.sin(i * 1.25) * 0.2, 0.09, "#8d8f86", 0.7);
};

/** Olla gigante de cocina (dentro): guiso, cucharón y fuego debajo. */
const pot: Build = (b, g, f) => {
  const r = f.w * 0.42;
  for (let i = 0; i < 9; i++) b.soft(g, Math.cos(i * 0.698) * r * 0.85, 0.1, Math.sin(i * 0.698) * r * 0.85, 0.24, 0.2, 0.2, i % 2 ? "#a3685a" : "#8f584c", 0.04);
  for (let i = 0; i < 5; i++) b.taper(g, Math.cos(i * 1.256) * r * 0.4, 0.16, Math.sin(i * 1.256) * r * 0.4, 0.1, 0.01, 0.24, i % 2 ? "#f3b04a" : "#ed6a36", 7);
  b.taper(g, 0, 0.62, 0, r * 0.84, r, 0.78, "#5b6166", 22); b.hoop(g, 0, 1.01, 0, r, 0.05, "#7d858b").rotation.x = Math.PI / 2;
  const soup = ["#e39a3f", "#c9563f", "#a9b25a"][f.variant % 3];
  b.cylinder(g, 0, 0.96, 0, r * 0.94, 0.03, soup);
  for (let i = 0; i < 8; i++) b.sphere(g, Math.cos(i * 2.4) * r * (0.25 + (i % 3) * 0.24), 0.98, Math.sin(i * 2.4) * r * (0.25 + (i % 3) * 0.24), 0.08, ["#ef8a33", "#7fae55", "#fff0c9"][i % 3], 0.55);
  for (const s of [-1, 1]) b.hoop(g, s * r * 1.02, 0.78, 0, 0.12, 0.028, "#7d858b").rotation.y = Math.PI / 2;
  b.cylinder(g, r * 0.4, 1.28, -r * 0.15, 0.025, 0.86, "#a87a4b").rotation.z = -0.42;
};

/** Lo que se lleva en las patas y se deja en el mantel. */
export type Haul = "fruit" | "carrot" | "sandwich" | "wine";
export function buildHaul(b: Builder, g: THREE.Object3D, kind: Haul) {
  if (kind === "wine") {
    b.taper(g, 0, 0.13, 0, 0.075, 0.075, 0.26, "#3f5f45", 14); b.taper(g, 0, 0.31, 0, 0.075, 0.028, 0.1, "#3f5f45", 14); b.cylinder(g, 0, 0.4, 0, 0.026, 0.1, "#3f5f45"); b.cylinder(g, 0, 0.46, 0, 0.03, 0.05, "#7a3f5a");
    b.cylinder(g, 0, 0.14, 0, 0.078, 0.13, "#fff0d0"); b.sphere(g, 0, 0.15, 0.074, 0.03, "#7a4f9c");
    return;
  }
  if (kind === "sandwich") {
    b.taper(g, 0, 0.025, 0, 0.19, 0.25, 0.04, "#fffaf0", 16);
    for (const [x, y, z] of [[-0.1, 0.045, 0.02], [0.1, 0.045, 0.02], [0, 0.17, 0]]) buildSandwich(b, g, x, y, z, 0.62);
    return;
  }
  b.taper(g, 0, 0.1, 0, 0.16, 0.22, 0.2, "#c9945a", 14); for (const y of [0.05, 0.13, 0.2]) b.hoop(g, 0, y, 0, 0.17 + y * 0.24, 0.014, "#a06f3f").rotation.x = Math.PI / 2;
  b.hoop(g, 0, 0.19, 0, 0.21, 0.018, "#a06f3f", Math.PI);
  if (kind === "fruit") for (let i = 0; i < 5; i++) buildFruit(b, g, Math.cos(i * 1.256) * 0.1, 0.24 + (i === 4 ? 0.05 : 0), Math.sin(i * 1.256) * 0.1, i, 0.075);
  else for (let i = 0; i < 6; i++) {
    const a = i * 1.05;
    const root = b.taper(g, Math.cos(a) * 0.1, 0.25, Math.sin(a) * 0.1, 0.015, 0.05, 0.24, "#ef8a33", 8); root.rotation.set(-Math.sin(a) * 0.8, 0, Math.cos(a) * 0.8);
    b.sphere(g, Math.cos(a) * 0.19, 0.34, Math.sin(a) * 0.19, 0.05, "#6fa04a", 1.3);
  }
}

export const LAND_FURNITURE: Partial<Record<FurnitureKind, Build>> = { ...COZY_FURNITURE, lodge, vine, cask, longtable, carrots, fruittree, well, scarecrow, stall, signpost, pot };
