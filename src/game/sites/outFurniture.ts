import type * as THREE from "three";
import type { Builder } from "../builder";
import type { FurnitureDef, FurnitureKind } from "../level";

type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const WOOD = "#8a5f3d";
const PALETTES = [
  { wall: "#f6dfb8", roof: "#c9573f", trim: "#fff8ea", door: "#4f8f86" }, { wall: "#cfe3dc", roof: "#5f7f9c", trim: "#fffaf0", door: "#d9814a" },
  { wall: "#f4c9b8", roof: "#7a5a86", trim: "#fff6ea", door: "#5f8f5a" }, { wall: "#e6e0f0", roof: "#c98a3c", trim: "#fffaf4", door: "#b5503f" },
];

/** Casa de vecinos: tejado de tejas, chimenea, porche y flores en las ventanas. */
const home: Build = (b, g, f) => {
  const { w, d, h } = f;
  const { wall, roof, trim, door } = PALETTES[f.variant % PALETTES.length];
  const high = h * 0.56;
  const front = d / 2;
  const rise = h - high;
  b.soft(g, 0, 0.1, 0.1, w + 0.4, 0.2, d + 0.6, "#a8a294", 0.05);
  b.soft(g, 0, 0.2 + high / 2, 0, w, high, d, wall, 0.06);
  b.box(g, 0, 0.42, 0, w + 0.05, 0.42, d + 0.05, trim);
  const run = Math.hypot(rise, front + 0.5);
  const slope = Math.atan2(rise, front + 0.5);
  for (const s of [-1, 1]) {
    b.soft(g, 0, 0.2 + high + rise / 2, s * (front + 0.5) / 2, w + 0.7, 0.14, run, roof, 0.04).rotation.x = s * slope;
    for (let i = 1; i < 5; i++) b.box(g, 0, 0.3 + high + rise * (1 - i / 5), s * (front + 0.5) * i / 5, w + 0.72, 0.05, 0.08, trim).rotation.x = s * slope;
    b.gable(g, s * w / 2, 0.2 + high, 0, d, rise * 0.92, 0.1, wall).rotation.y = Math.PI / 2;
    const x = s * w * 0.31;
    b.soft(g, x, 1.02, front + 0.03, 1, 0.8, 0.07, trim, 0.03); b.box(g, x, 1.02, front + 0.07, 0.8, 0.6, 0.03, "#ffe2a0");
    b.box(g, x, 1.02, front + 0.09, 0.05, 0.6, 0.02, trim, false); b.box(g, x, 1.02, front + 0.09, 0.8, 0.05, 0.02, trim, false);
    b.soft(g, x, 0.55, front + 0.17, 1, 0.16, 0.24, WOOD, 0.03);
    for (let i = 0; i < 5; i++) b.sphere(g, x - 0.4 + i * 0.2, 0.7, front + 0.19, 0.1, ["#f4a6b8", "#6f9c4e", "#f7cf5b"][(i + f.variant) % 3], 0.85);
    b.sphere(g, w / 2 + 0.02, 1.15, s * d * 0.22, 0.24, "#ffe2a0", 1).scale.x *= 0.12;
  }
  b.soft(g, 0, 0.3 + high + rise, 0, w + 0.8, 0.14, 0.26, trim, 0.05);
  b.soft(g, 0, 0.82, front + 0.04, 0.92, 1.26, 0.08, trim, 0.04); b.soft(g, 0, 0.78, front + 0.07, 0.74, 1.12, 0.08, door, 0.05); b.sphere(g, 0.25, 0.78, front + 0.13, 0.045, "#f0c668");
  b.soft(g, 0, 1.62, front + 0.42, 1.5, 0.09, 0.9, roof, 0.03).rotation.x = 0.16;
  for (const s of [-1, 1]) b.cylinder(g, s * 0.64, 0.85, front + 0.75, 0.05, 1.5, trim);
  b.soft(g, 0, 0.1, front + 0.72, 1.7, 0.12, 0.9, "#c9b795", 0.03);
  b.soft(g, -w * 0.28, h + 0.12, -d * 0.18, 0.5, 0.9, 0.5, "#b9735a", 0.05); b.soft(g, -w * 0.28, h + 0.6, -d * 0.18, 0.62, 0.12, 0.62, "#8f5341", 0.03);
  // Detector de humo en el porche y extintor junto a la puerta: casa prevenida.
  b.cylinder(g, 0.62, 0.52, front + 0.2, 0.085, 0.4, "#d9402f"); b.cylinder(g, 0.62, 0.76, front + 0.2, 0.04, 0.09, "#2b2d33");
  b.cylinder(g, -0.66, 0.36, front + 0.3, 0.16, 0.26, "#c9704a"); b.sphere(g, -0.66, 0.6, front + 0.3, 0.2, "#6f9c4e", 0.9);
};
const windmill: Build = (b, g, f) => {
  b.cylinder(g, 0, 0.12, 0, 0.62, 0.24, "#a8a294");
  b.taper(g, 0, f.h / 2, 0, 0.24, 0.11, f.h, "#fbf6ea", 14);
  b.soft(g, 0, f.h + 0.08, 0, 0.36, 0.34, 0.7, "#fffaf0", 0.12); b.sphere(g, 0, f.h + 0.08, 0.42, 0.17, "#d9573f");
  for (let i = 0; i < 3; i++) { const a = f.variant * 0.6 + i * Math.PI * 2 / 3; const blade = b.soft(g, Math.sin(a) * 1.15, f.h + 0.08 + Math.cos(a) * 1.15, 0.45, 0.22, 2.1, 0.05, "#fffaf0", 0.02); blade.rotation.z = -a; const tip = b.soft(g, Math.sin(a) * 2.05, f.h + 0.08 + Math.cos(a) * 2.05, 0.45, 0.225, 0.3, 0.055, "#d9573f", 0.02); tip.rotation.z = -a; }
};
const solar: Build = (b, g, f) => {
  for (const s of [-1, 1]) b.cylinder(g, s * f.w * 0.32, 0.36, 0, 0.05, 0.72, "#8f969c");
  const tilt = (y: number, w: number, high: number, d: number, color: string) => { const p = b.soft(g, 0, y, 0, w, high, d, color, 0.02); p.rotation.x = 0.55; };
  tilt(0.8, f.w, 0.07, f.d * 1.1, "#e9edef"); tilt(0.83, f.w - 0.1, 0.05, f.d * 1.1 - 0.1, "#2c4a78");
  for (let i = 1; i < 5; i++) { const line = b.box(g, -f.w / 2 + i * f.w / 5, 0.86, 0, 0.02, 0.02, f.d * 1.04, "#8fb0d8", false); line.rotation.x = 0.55; }
};
const haybale: Build = (b, g, f) => {
  const roll = b.cylinder(g, 0, f.h / 2, 0, f.h / 2, f.w, "#dcb75c"); roll.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) for (const r of [0.42, 0.27, 0.12]) { const ring = b.hoop(g, s * (f.w / 2 + 0.005), f.h / 2, 0, f.h * r, 0.018, "#b98f3c"); ring.rotation.y = Math.PI / 2; }
  for (const x of [-0.3, 0.3]) { const band = b.hoop(g, x * f.w, f.h / 2, 0, f.h / 2 + 0.005, 0.016, "#b98f3c"); band.rotation.y = Math.PI / 2; }
};
const reeds: Build = (b, g, f) => {
  for (let i = 0; i < 9; i++) {
    const [a, r] = [i * 2.4, Math.sqrt(i / 9) * f.w * 0.5];
    const h = f.h * (0.7 + ((i * 7 + f.variant) % 5) * 0.08);
    const stem = b.taper(g, Math.cos(a) * r, h / 2, Math.sin(a) * r, 0.022, 0.012, h, i % 2 ? "#7a9a4c" : "#93ad5a", 5); stem.rotation.z = Math.sin(a) * 0.09;
    if (i % 2) b.taper(g, Math.cos(a) * r, h * 0.94, Math.sin(a) * r, 0.045, 0.045, 0.22, "#7a4f30", 7);
  }
};
/** Boca de hormigón por la que el arroyo pasa bajo la carretera. */
const culvert: Build = (b, g, f) => { b.soft(g, 0, 0.3, 0, f.w, 0.6, f.d, "#b5b0a6", 0.05); b.soft(g, 0, 0.62, 0, f.w + 0.16, 0.1, f.d + 0.14, "#9a958b", 0.03); const s = Math.cos(f.rot) > 0 ? 1 : -1; b.cylinder(g, 0, 0.2, s * f.d * 0.42, 0.5, 0.12, "#2f3338").rotation.x = Math.PI / 2; };
/** Red tendida en la orilla: se saca lo que baja por el agua. */
const netpost: Build = (b, g) => {
  for (const s of [-1, 1]) { b.cylinder(g, s * 0.6, 0.6, 0, 0.05, 1.2, WOOD); b.sphere(g, s * 0.6, 1.24, 0, 0.07, "#f7cf5b"); }
  for (let i = 0; i < 6; i++) { b.box(g, -0.5 + i * 0.2, 0.62, 0, 0.018, 0.8, 0.018, "#e9e2cf", false); if (i < 5) b.box(g, 0, 0.26 + i * 0.18, 0, 1.2, 0.018, 0.018, "#e9e2cf", false); }
  b.taper(g, 0.95, 0.22, 0.2, 0.2, 0.26, 0.44, "#4f8f86", 12); b.cylinder(g, 0.95, 0.42, 0.2, 0.09, 0.2, "#d9402f").rotation.z = 0.5;
};
/** Mural del barrio: lo que se pinta cuando algo importa. */
const mural: Build = (b, g, f) => {
  b.soft(g, 0, f.h / 2, 0, f.w, f.h, f.d, "#efe3cc", 0.04); b.soft(g, 0, f.h + 0.05, 0, f.w + 0.2, 0.12, f.d + 0.2, "#b9735a", 0.03);
  const z = f.d / 2 + 0.01;
  b.box(g, 0, f.h * 0.62, z, f.w - 0.2, f.h * 0.56, 0.02, "#a9d8e6"); b.box(g, 0, f.h * 0.23, z + 0.004, f.w - 0.2, f.h * 0.26, 0.02, "#8fbf6a");
  b.box(g, 0.1, f.h * 0.2, z + 0.012, f.w * 0.5, 0.12, 0.02, "#4f9ec0");
  const flat = (x: number, y: number, r: number, color: string, k = 1) => { const s = b.sphere(g, x, y, z + 0.02, r, color, k); s.scale.z *= 0.12; };
  flat(f.w * 0.36, f.h * 0.78, 0.2, "#f7cf5b");
  for (const [x, r] of [[-0.4, 0.26], [-0.28, 0.2], [-0.16, 0.24]]) { b.box(g, x * f.w, f.h * 0.4, z + 0.015, 0.07, 0.36, 0.02, "#7a5638"); flat(x * f.w, f.h * 0.6, r, "#4f8f52", 1.15); }
  flat(0.1 * f.w, f.h * 0.44, 0.17, "#f4eee3", 1.2); flat(0.1 * f.w, f.h * 0.59, 0.12, "#d9402f", 0.6); flat(0.22 * f.w, f.h * 0.42, 0.15, "#d99a5a", 1.2);
};
export const OUT_FURNITURE: Partial<Record<FurnitureKind, Build>> = { home, windmill, solar, haybale, reeds, culvert, netpost, mural };
