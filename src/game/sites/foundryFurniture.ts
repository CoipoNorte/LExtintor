import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

/** Muebles de la Fundidora: ladrillo ahumado, hierro remachado y brasa. */
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const Q = Math.PI / 2;
const IRON = "#3f444d";
const DARK = "#2a2c32";
const STEEL = "#a9b2bb";
const BRICK = "#9a4f3a";
const YELLOW = "#f0c419";
const HOT = "#ff8a2a";
const GLOW = "#ffd35a";
const WOOD = "#8a5a36";

const embers = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, w: number, d: number) => {
  for (let i = 0; i < 9; i++) b.sphere(g, x + (i % 3 - 1) * w * 0.3 + (i % 2) * 0.05, y + (i % 4) * 0.03, z + (Math.floor(i / 3) - 1) * d * 0.28, 0.13, [HOT, "#5a3029", GLOW, "#d9481f"][i % 4], 0.8);
};

export const FOUNDRY_FURNITURE: Partial<Record<FurnitureKind, Build>> = {
  furnace: (b, g, f) => {
    b.box(g, 0, 0.12, 0, f.w, 0.24, f.d, DARK);
    b.soft(g, 0, 1.3, 0, f.w * 0.94, 2.1, f.d * 0.9, BRICK, 0.1);
    for (let k = 0; k < 6; k++) for (let i = 0; i < 6; i++) if ((i + k) % 2) b.box(g, (i - 2.5) * f.w * 0.15, 0.45 + k * 0.32, f.d * 0.455, f.w * 0.13, 0.24, 0.02, k % 3 ? "#ab5c44" : "#87432f", false);
    for (const y of [0.5, 2.1]) b.box(g, 0, y, 0, f.w * 0.97, 0.14, f.d * 0.94, IRON);
    b.soft(g, 0, 1.22, f.d * 0.47, 1.7, 1.3, 0.1, IRON, 0.08); b.soft(g, 0, 1.2, f.d * 0.5, 1.3, 0.95, 0.06, HOT, 0.06); b.soft(g, 0, 1.08, f.d * 0.53, 0.86, 0.55, 0.04, GLOW, 0.05);
    b.box(g, 0, 0.42, f.d * 0.62, 0.8, 0.12, 0.6, IRON); b.box(g, 0, 0.5, f.d * 0.62, 0.5, 0.05, 0.6, HOT, false);
    b.taper(g, 0, 2.7, 0, f.w * 0.36, f.w * 0.16, 0.8, IRON, 10); b.cylinder(g, 0, 3.6, 0, f.w * 0.13, 1.3, "#565b65"); b.hoop(g, 0, 3.9, 0, f.w * 0.135, 0.05, YELLOW).rotation.x = Q;
    for (const s of [-1, 1]) { b.cylinder(g, s * f.w * 0.38, 2.7, 0, 0.14, 1.1, STEEL); b.sphere(g, s * f.w * 0.38, 3.25, 0, 0.16, STEEL); b.cylinder(g, s * f.w * 0.36, 1.5, f.d * 0.47, 0.19, 0.08, "#fff6e4").rotation.x = Q; b.box(g, s * f.w * 0.36, 1.55, f.d * 0.5, 0.03, 0.14, 0.02, "#d0342f", false).rotation.z = -0.7; }
  },
  ladle: (b, g, f) => {
    for (const s of [-1, 1]) { b.box(g, s * f.w * 0.44, 0.85, 0, 0.12, 1.7, 0.16, YELLOW); b.box(g, s * f.w * 0.44, 0.06, 0, 0.2, 0.12, f.d * 0.8, DARK); }
    b.box(g, 0, 1.74, 0, f.w, 0.14, 0.18, YELLOW); b.cylinder(g, 0, 1.5, 0, 0.03, 0.4, DARK);
    b.taper(g, 0, 0.82, 0, 0.42, 0.56, 0.9, IRON, 16); b.hoop(g, 0, 1.25, 0, 0.55, 0.05, STEEL).rotation.x = Q; b.hoop(g, 0, 0.75, 0, 0.5, 0.04, "#565b65").rotation.x = Q;
    b.cylinder(g, 0, 1.23, 0, 0.5, 0.04, HOT); b.cylinder(g, 0.05, 1.255, 0.04, 0.3, 0.02, GLOW); b.soft(g, 0, 1.24, 0.56, 0.24, 0.1, 0.2, IRON, 0.03);
  },
  mold: (b, g, f) => {
    b.soft(g, 0, 0.26, 0, f.w, 0.52, f.d, WOOD, 0.04); for (const s of [-1, 1]) b.box(g, s * f.w * 0.4, 0.27, 0, 0.1, 0.56, f.d * 1.02, IRON);
    b.box(g, 0, 0.53, 0, f.w * 0.92, 0.05, f.d * 0.86, "#c0a57a");
    if (f.variant) for (const s of [-1, 1]) { b.hoop(g, s * f.w * 0.21, 0.57, 0, 0.28, 0.07, HOT).rotation.x = Q; for (let k = 0; k < 6; k++) b.sphere(g, s * f.w * 0.21 + Math.cos(k * 1.047) * 0.36, 0.57, Math.sin(k * 1.047) * 0.36, 0.05, GLOW, 0.6); }
    else for (const s of [-1, 0, 1]) { b.taper(g, s * f.w * 0.27, 0.57, 0, 0.24, 0.24, 0.05, HOT, 14); b.taper(g, s * f.w * 0.27, 0.59, 0, 0.12, 0.12, 0.05, GLOW, 12); }
  },
  /** Solo por arriba: por debajo se pasa. */
  crane: (b, g, f) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.box(g, sx * f.w * 0.5, f.h / 2, sz * f.d * 0.5, 0.2, f.h, 0.2, YELLOW); b.box(g, sx * f.w * 0.5, 0.3, sz * f.d * 0.5, 0.24, 0.2, 0.24, DARK, false); }
    for (const sx of [-1, 1]) b.box(g, sx * f.w * 0.5, f.h, 0, 0.24, 0.24, f.d, YELLOW);
    b.box(g, 0, f.h + 0.2, 0, f.w, 0.24, 0.34, "#e0a92e"); for (let i = 0; i < 7; i++) b.box(g, (i - 3) * f.w * 0.13, f.h + 0.2, 0.18, 0.3, 0.2, 0.02, DARK, false);
    b.soft(g, f.w * 0.12, f.h + 0.02, 0, 0.7, 0.4, 0.6, IRON, 0.05); b.cylinder(g, f.w * 0.12, f.h - 0.65, 0, 0.025, 1.1, DARK); b.hoop(g, f.w * 0.12, f.h - 1.3, 0, 0.14, 0.045, STEEL, Math.PI * 1.5);
  },
  scrap: (b, g, f) => {
    b.soft(g, 0, 0.3, 0, f.w, 0.56, f.d, f.variant ? "#4f7f9a" : "#6a7079", 0.05); b.box(g, 0, 0.56, 0, f.w * 0.88, 0.05, f.d * 0.82, DARK);
    for (let i = 0; i < 11; i++) { const h = b.hoop(g, Math.sin(i * 2.4) * f.w * 0.3, 0.64 + (i % 3) * 0.08, Math.cos(i * 3.1) * f.d * 0.26, 0.1 + (i % 3) * 0.03, 0.025, i % 2 ? "#dfe5ea" : STEEL, Math.PI * 1.5); h.rotation.set(i * 1.3, i * 0.7, i); }
    b.box(g, 0, 0.32, f.d * 0.51, 0.3, 0.3, 0.02, YELLOW).rotation.z = Math.PI / 4; b.box(g, 0, 0.32, f.d * 0.53, 0.05, 0.2, 0.02, DARK, false);
  },
  sawbench: (b, g, f) => {
    b.soft(g, 0, 0.72, 0, f.w, 0.12, f.d, STEEL, 0.03); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(g, sx * f.w * 0.42, 0.33, sz * f.d * 0.36, 0.1, 0.66, 0.1, IRON);
    b.soft(g, f.w * 0.3, 0.98, -f.d * 0.1, 0.6, 0.42, 0.5, f.variant ? "#3f8f8a" : "#d0573a", 0.06);
    const y = f.variant ? 1.06 : 0.86; b.cylinder(g, -0.1, y, 0, 0.3, 0.05, "#dfe5ea").rotation.x = Q; b.cylinder(g, -0.1, y, 0, 0.09, 0.09, DARK).rotation.x = Q; b.soft(g, -0.1, y + 0.16, 0, 0.66, 0.22, 0.14, YELLOW, 0.05);
    b.box(g, -f.w * 0.32, 0.82, f.d * 0.1, 0.6, 0.1, 0.16, "#c9ced4"); for (let i = 0; i < 5; i++) b.sphere(g, -0.5 + i * 0.13, 0.8, f.d * 0.3 + (i % 2) * 0.08, 0.035, i % 2 ? GLOW : "#dfe5ea");
  },
  suitrack: (b, g, f) => {
    for (const s of [-1, 1]) { b.cylinder(g, s * f.w * 0.46, 0.92, 0, 0.05, 1.84, IRON); b.box(g, s * f.w * 0.46, 0.04, 0, 0.14, 0.08, f.d * 0.8, IRON); }
    b.cylinder(g, 0, 1.76, 0, 0.04, f.w * 0.92, STEEL).rotation.z = Q; b.box(g, 0, 0.2, 0, f.w * 0.88, 0.06, f.d * 0.6, WOOD);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * f.w * 0.29; const cloth = f.variant ? ["#c9ced4", "#b3bac2", "#dfe5ea"][i] : ["#a8683c", "#8f5530", "#b97a48"][i];
      b.soft(g, x, 1.1, 0, 0.5, 0.86, 0.2, cloth, 0.08); for (const s of [-1, 1]) { b.soft(g, x + s * 0.27, 1.16, 0.02, 0.13, 0.6, 0.16, cloth, 0.05); b.soft(g, x + s * 0.27, 0.82, 0.03, 0.15, 0.16, 0.18, YELLOW, 0.05); b.soft(g, x + s * 0.11, 0.32, 0.05, 0.16, 0.2, 0.3, DARK, 0.04); }
      b.sphere(g, x, 1.9, 0, 0.19, YELLOW, 0.8); b.soft(g, x, 1.74, 0.16, 0.28, 0.2, 0.04, "#6fb8d8", 0.03);
    }
  },
  anvil: (b, g, f) => {
    b.cylinder(g, 0, 0.24, 0, 0.36, 0.48, WOOD); b.hoop(g, 0, 0.36, 0, 0.365, 0.03, IRON).rotation.x = Q;
    b.soft(g, 0, 0.56, 0, 0.66, 0.16, 0.42, IRON, 0.03); b.soft(g, 0, 0.7, 0, 0.36, 0.2, 0.28, IRON, 0.04); b.soft(g, 0, 0.88, 0, f.w * 0.62, 0.2, 0.36, "#59606b", 0.03);
    const horn = b.taper(g, -f.w * 0.42, 0.88, 0, 0.12, 0.02, 0.42, "#59606b", 10); horn.rotation.z = Q; b.box(g, 0.12, 1, 0, 0.5, 0.05, 0.1, HOT);
    b.cylinder(g, f.w * 0.3, 1.06, 0.06, 0.03, 0.5, WOOD).rotation.z = 1.2; b.soft(g, f.w * 0.12, 1.14, 0.06, 0.13, 0.14, 0.24, STEEL, 0.03);
  },
  quench: (b, g) => {
    b.taper(g, 0, 0.4, 0, 0.46, 0.52, 0.8, WOOD, 14); for (const y of [0.2, 0.62]) b.hoop(g, 0, y, 0, 0.51, 0.03, IRON).rotation.x = Q;
    b.cylinder(g, 0, 0.8, 0, 0.47, 0.04, "#5fb0cc"); b.cylinder(g, 0.1, 0.82, 0.06, 0.2, 0.02, "#a8e0ee"); b.cylinder(g, 0.28, 0.94, -0.1, 0.03, 0.7, STEEL).rotation.z = -0.5;
  },
  forgefire: (b, g, f) => {
    b.soft(g, 0, 0.38, 0, f.w, 0.76, f.d, BRICK, 0.06); for (let i = 0; i < 6; i++) b.box(g, (i - 2.5) * f.w * 0.16, i % 2 ? 0.24 : 0.52, f.d * 0.505, f.w * 0.13, 0.2, 0.02, "#b5634a", false);
    b.box(g, 0, 0.78, 0, f.w * 0.72, 0.06, f.d * 0.7, DARK); embers(b, g, 0, 0.84, 0, f.w * 0.7, f.d * 0.7);
    for (const s of [-1, 1]) b.box(g, s * f.w * 0.44, 1.05, -f.d * 0.34, 0.12, 0.7, 0.12, IRON); b.taper(g, 0, 1.6, -f.d * 0.2, f.w * 0.42, 0.24, 0.5, IRON, 4).rotation.y = Math.PI / 4; b.cylinder(g, 0, 2.1, -f.d * 0.2, 0.18, 0.7, "#565b65");
    b.soft(g, f.w * 0.42, 0.9, f.d * 0.2, 0.3, 0.2, 0.5, "#7a3a2a", 0.05);
  },
};
