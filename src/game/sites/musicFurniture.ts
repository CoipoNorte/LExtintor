import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

/** Música en la calle y en la tienda: pianos pintados por el barrio e instrumentos a la vista. */
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const [CREAM, DARK, BRASS, WOOD] = ["#fff8ea", "#33302e", "#e0b45c", "#a9713f"];
/** Cuerpo, tapa y adorno de cada piano: uno por mapa. */
const PAINT = [["#7fa95c", "#5f8a45", "#f4a6b8"], ["#e2805a", "#c0563f", "#ffd27a"], ["#f0c14e", "#d99a24", "#e2574a"], ["#8a86dc", "#5a48c0", "#7fe0d4"], ["#cf8558", "#a8542f", "#f2c14e"], ["#e2574a", "#b83a34", "#fff1c9"], ["#74c9a8", "#2fa58a", "#fff6a8"], ["#5fb8cf", "#2f8fb0", "#ffd9a0"]] as const;
const flower = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, color: string) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566; b.sphere(g, x + Math.cos(a) * r, y + Math.sin(a) * r, z, r * 0.72, color).scale.z *= 0.3; } b.sphere(g, x, y, z + 0.012, r * 0.6, "#ffe08a").scale.z *= 0.4; };
/** Piano vertical con la pintura del barrio, banqueta y un toldito de flores. */
const streetpiano: Build = (b, g, f) => {
  const [body, dark, dot] = PAINT[f.variant % PAINT.length], z = -f.d / 2 + 0.3, w = f.w * 0.92;
  b.soft(g, 0, 0.66, z, w, 1.24, 0.42, body, 0.06); b.soft(g, 0, 1.3, z, w + 0.12, 0.09, 0.54, dark, 0.04); b.soft(g, 0, 0.09, z + 0.04, w + 0.06, 0.16, 0.52, dark, 0.04);
  // Teclado que asoma, con su atril.
  b.soft(g, 0, 0.7, z + 0.33, w, 0.12, 0.34, dark, 0.04); b.soft(g, 0, 0.765, z + 0.36, w * 0.9, 0.03, 0.22, CREAM, 0.01);
  for (let i = 0; i < 14; i++) if (![2, 6, 9, 13].includes(i)) b.soft(g, -w * 0.42 + i * w * 0.0615, 0.787, z + 0.32, 0.036, 0.03, 0.13, DARK, 0.008);
  for (const s of [-1, 1]) { b.soft(g, s * (w / 2 - 0.05), 0.36, z + 0.42, 0.09, 0.62, 0.1, dark, 0.03); b.sphere(g, s * (w / 2 - 0.09), 1.41, z, 0.09, ["#ffd27a", "#f4a6b8"][s > 0 ? 1 : 0]); }
  b.soft(g, 0, 1.02, z + 0.24, 0.52, 0.32, 0.03, CREAM, 0.02).rotation.x = -0.18; for (let i = 0; i < 3; i++) b.soft(g, 0, 0.93 + i * 0.08, z + 0.265 - i * 0.012, 0.4, 0.012, 0.012, dark, 0.004);
  for (const s of [-1, 1]) { flower(b, g, s * w * 0.36, 1.03, z + 0.22, 0.066, dot); flower(b, g, s * w * 0.27, 0.42, z + 0.22, 0.08, dot); }
  b.lathe(g, w * 0.32, 1.35, z, [[0.06, 0], [0.09, 0.08], [0.05, 0.16], [0.07, 0.19]], CREAM); for (let i = 0; i < 5; i++) b.sphere(g, w * 0.32 + Math.cos(i * 1.26) * 0.07, 1.6 + (i % 2) * 0.05, z + Math.sin(i * 1.26) * 0.07, 0.055, ["#f4a6b8", "#ffd27a", "#fff8ea", "#c9a7e4", "#f08a8a"][i]);
  // Banqueta redonda.
  b.cylinder(g, 0, 0.42, f.d / 2 - 0.26, 0.23, 0.1, dot); b.cylinder(g, 0, 0.35, f.d / 2 - 0.26, 0.24, 0.05, dark); for (let i = 0; i < 3; i++) { const a = i * 2.094; b.taper(g, Math.cos(a) * 0.14, 0.17, f.d / 2 - 0.26 + Math.sin(a) * 0.14, 0.03, 0.025, 0.34, dark); }
};
/** Muro de instrumentos: guitarra, charango, violín, bombo y una quena. */
const instruments: Build = (b, g, f) => {
  const z = -f.d / 2 + 0.08, string = (x: number, y: number, s: number, color: string, neck: number) => {
    b.sphere(g, x, y - 0.12 * s, z + 0.1, 0.2 * s, color).scale.z *= 0.35; b.sphere(g, x, y + 0.13 * s, z + 0.1, 0.15 * s, color).scale.z *= 0.42;
    b.sphere(g, x, y - 0.02 * s, z + 0.16, 0.06 * s, DARK).scale.z *= 0.3; b.soft(g, x, y + (0.2 + neck / 2) * s, z + 0.13, 0.05 * s, neck * s, 0.035, "#6e452b", 0.01); b.soft(g, x, y + (0.22 + neck) * s, z + 0.13, 0.09 * s, 0.12 * s, 0.035, DARK, 0.015);
  };
  b.soft(g, 0, f.h / 2, z, f.w, f.h, 0.1, "#f3dfb8", 0.04); b.soft(g, 0, f.h - 0.04, z + 0.05, f.w + 0.08, 0.1, 0.18, WOOD, 0.03); b.soft(g, 0, 0.28, z + 0.24, f.w, 0.1, 0.46, WOOD, 0.03);
  string(-f.w * 0.36, 1.12, 1.15, "#d98a4a", 0.42); string(-f.w * 0.14, 1.18, 0.78, "#a8542f", 0.36); string(f.w * 0.07, 1.16, 0.88, "#c96a3a", 0.34); string(f.w * 0.3, 1.12, 1.1, "#5fb8cf", 0.42);
  // Bombo, platillo y tambores sobre la repisa.
  b.cylinder(g, -f.w * 0.3, 0.52, z + 0.26, 0.2, 0.36, "#e2574a"); b.cylinder(g, -f.w * 0.3, 0.71, z + 0.26, 0.205, 0.03, CREAM); b.cylinder(g, f.w * 0.05, 0.46, z + 0.26, 0.17, 0.24, "#7fa95c"); b.cylinder(g, f.w * 0.05, 0.59, z + 0.26, 0.175, 0.03, CREAM);
  b.cylinder(g, f.w * 0.36, 0.62, z + 0.26, 0.02, 0.6, BRASS); b.cylinder(g, f.w * 0.36, 0.93, z + 0.26, 0.2, 0.02, BRASS);
};
export const MUSIC_FURNITURE: Partial<Record<FurnitureKind, Build>> = { streetpiano, instruments };
