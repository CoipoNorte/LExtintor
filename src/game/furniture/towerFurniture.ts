import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";
import type { furnitureDice } from "./officeFurniture";

/** Muebles de los pisos altos. El frente mira a +z, como en el resto del edificio. */
export type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef, dice: ReturnType<typeof furnitureDice>) => void;
const STEEL = "#9aa3a9";
const DARK = "#2b2e33";
const LEATHER = "#26242a";
const GOLD = "#e0b13c";
const SHINE = "#fbe08a";
const MARBLE = "#f3efe8";
const WALNUT = "#5a3a2a";
/** Cristal: translúcido y sin sombra propia. */
export const pane = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, color = "#bfe3ea", opacity = 0.32) => {
  const mesh = b.box(g, x, y, z, w, h, d, color, false);
  mesh.material = b.mat(color, { transparent: true, opacity });
  mesh.renderOrder = 4;
  return mesh;
};
const legs = (b: Builder, g: THREE.Object3D, w: number, d: number, h: number, color: string, r = 0.035) => { for (const x of [-1, 1]) for (const z of [-1, 1]) b.cylinder(g, x * w / 2, h / 2, z * d / 2, r, h, color); };

const treadmill: Build = (b, g, f, { pick }) => {
  const c = pick(["#c0563f", "#4f7f9a", "#d8a13c"], 1);
  b.soft(g, 0, 0.13, 0.05, f.w, 0.2, f.d, "#4a4f56", 0.05);
  b.box(g, 0, 0.24, 0.12, f.w * 0.66, 0.03, f.d * 0.82, "#22252a");
  for (let i = 0; i < 6; i++) b.box(g, 0, 0.258, -0.45 + i * 0.24, f.w * 0.62, 0.006, 0.03, "#3a3e45", false);
  for (const s of [-1, 1]) { b.box(g, s * f.w * 0.42, 0.25, 0.1, 0.09, 0.06, f.d * 0.8, STEEL); b.cylinder(g, s * f.w * 0.42, 0.68, -f.d * 0.4, 0.035, 0.9, STEEL).rotation.x = -0.12; b.soft(g, s * f.w * 0.42, 0.98, -f.d * 0.24, 0.07, 0.07, 0.5, c, 0.03); }
  b.soft(g, 0, 1.16, -f.d * 0.43, f.w * 0.92, 0.34, 0.12, c, 0.05).rotation.x = -0.35;
  b.box(g, 0, 1.18, -f.d * 0.38, f.w * 0.5, 0.19, 0.03, "#17302c").rotation.x = -0.35;
  b.box(g, -0.06, 1.2, -f.d * 0.366, 0.18, 0.05, 0.02, "#8fe08a", false).rotation.x = -0.35;
  // Enchufe a la vista: fuego eléctrico.
  b.soft(g, f.w * 0.42, 0.12, -f.d * 0.52, 0.12, 0.12, 0.05, "#fff6e4", 0.02);
};
const weights: Build = (b, g, f) => {
  for (const s of [-1, 1]) { b.box(g, s * f.w * 0.45, f.h / 2, 0, 0.07, f.h, f.d * 0.8, "#3b4046"); }
  for (const [y, n] of [[0.34, 4], [0.74, 5]] as const) {
    b.box(g, 0, y - 0.09, 0.02, f.w * 0.92, 0.05, f.d * 0.7, STEEL);
    for (let i = 0; i < n; i++) { const x = -f.w * 0.36 + i * (f.w * 0.72 / (n - 1)); const c = ["#c0563f", "#4f7f9a", "#d8a13c", "#6b8f5e", "#7b6aa0"][i]; b.cylinder(g, x, y, 0, 0.025, 0.4, "#d6dbde").rotation.x = Math.PI / 2; for (const z of [-1, 1]) b.cylinder(g, x, y, z * 0.16, 0.085 + i * 0.008, 0.09, c).rotation.x = Math.PI / 2; }
  }
  b.sphere(g, f.w * 0.3, 0.12, f.d * 0.7, 0.13, DARK); b.hoop(g, f.w * 0.3, 0.27, f.d * 0.7, 0.07, 0.022, STEEL);
};
const shower: Build = (b, g, f) => {
  b.soft(g, 0, 0.06, 0, f.w, 0.12, f.d, "#dfe6e6", 0.04); b.cylinder(g, 0, 0.125, 0.05, 0.09, 0.015, STEEL);
  b.box(g, 0, f.h / 2, -f.d / 2 + 0.03, f.w, f.h, 0.05, "#9fc4c6");
  for (let i = 0; i < 5; i++) b.box(g, 0, 0.3 + i * 0.38, -f.d / 2 + 0.06, f.w * 0.98, 0.018, 0.01, "#dfeeee", false);
  for (const s of [-1, 1]) pane(b, g, s * (f.w / 2 - 0.02), f.h * 0.48, 0, 0.04, f.h * 0.9, f.d * 0.94, "#cfeaf0", 0.26);
  b.cylinder(g, 0.18, 1.2, -f.d / 2 + 0.1, 0.02, 1.2, STEEL); b.cylinder(g, 0.18, 1.82, -f.d / 2 + 0.26, 0.02, 0.34, STEEL).rotation.x = Math.PI / 2; b.taper(g, 0.18, 1.78, -f.d / 2 + 0.42, 0.13, 0.05, 0.08, STEEL);
  b.sphere(g, -0.2, 0.92, -f.d / 2 + 0.12, 0.045, "#c0563f"); b.sphere(g, -0.05, 0.92, -f.d / 2 + 0.12, 0.045, "#4f7f9a");
  b.box(g, -0.3, 1.2, -f.d / 2 + 0.11, 0.2, 0.03, 0.12, STEEL); b.cylinder(g, -0.34, 1.29, -f.d / 2 + 0.11, 0.035, 0.15, "#f0b84f"); b.sphere(g, -0.24, 1.25, -f.d / 2 + 0.11, 0.045, "#f3a7b8");
};
const sink: Build = (b, g, f) => {
  b.soft(g, 0, f.h * 0.42, 0, f.w * 0.94, f.h * 0.8, f.d * 0.88, "#7f9a97", 0.04); b.soft(g, 0, f.h - 0.05, 0, f.w, 0.1, f.d, MARBLE, 0.03);
  const n = f.w > 1.2 ? 2 : 1;
  for (let i = 0; i < n; i++) { const x = n === 1 ? 0 : (i - 0.5) * f.w * 0.5; b.cylinder(g, x, f.h + 0.015, 0.03, 0.19, 0.04, "#ffffff"); b.cylinder(g, x, f.h + 0.034, 0.03, 0.15, 0.012, "#a9dbe4"); b.cylinder(g, x, f.h + 0.13, -0.17, 0.022, 0.24, STEEL); b.cylinder(g, x, f.h + 0.24, -0.1, 0.02, 0.16, STEEL).rotation.x = Math.PI / 2; }
  b.soft(g, 0, f.h + 0.68, -f.d / 2 + 0.03, f.w * 0.9, 0.74, 0.05, "#b08d4c", 0.03); b.box(g, 0, f.h + 0.68, -f.d / 2 + 0.062, f.w * 0.82, 0.64, 0.01, "#cfe6ea", false);
  b.cylinder(g, f.w * 0.42, f.h + 0.08, 0.08, 0.04, 0.16, "#f3a7b8"); b.sphere(g, f.w * 0.42, f.h + 0.18, 0.08, 0.025, STEEL);
};
const toilet: Build = (b, g, f) => {
  b.taper(g, 0, 0.18, 0.08, 0.15, 0.21, 0.36, "#ffffff", 20); b.cylinder(g, 0, 0.4, 0.08, 0.235, 0.07, MARBLE); b.cylinder(g, 0, 0.44, 0.08, 0.15, 0.02, "#a9dbe4");
  b.soft(g, 0, 0.58, -f.d / 2 + 0.13, 0.44, 0.48, 0.2, "#ffffff", 0.05); b.sphere(g, 0, 0.84, -f.d / 2 + 0.13, 0.035, GOLD); b.cylinder(g, 0.36, 0.5, -0.1, 0.075, 0.13, "#fffdf6").rotation.z = Math.PI / 2;
};
const bath: Build = (b, g, f) => {
  b.soft(g, 0, 0.36, 0, f.w, 0.52, f.d, "#ffffff", 0.2); b.soft(g, 0, 0.6, 0, f.w * 0.86, 0.06, f.d * 0.74, "#a9dbe4", 0.03);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.sphere(g, x * f.w * 0.38, 0.07, z * f.d * 0.34, 0.08, GOLD);
  for (let i = 0; i < 9; i++) b.sphere(g, -f.w * 0.3 + (i % 5) * 0.17, 0.66, (i % 3 - 1) * 0.14, 0.07 + (i % 3) * 0.022, "#fbfdff");
  b.cylinder(g, f.w * 0.44, 0.78, 0, 0.03, 0.3, GOLD); b.cylinder(g, f.w * 0.37, 0.92, 0, 0.025, 0.18, GOLD).rotation.z = Math.PI / 2;
  // Un patito. Incluso arriba del todo hay un patito.
  b.sphere(g, f.w * 0.2, 0.68, 0.12, 0.07, "#ffd24a", 0.8); b.sphere(g, f.w * 0.23, 0.77, 0.12, 0.048, "#ffd24a"); b.taper(g, f.w * 0.23 + 0.055, 0.765, 0.12, 0.02, 0.004, 0.04, "#ef8a33", 6).rotation.z = -Math.PI / 2;
};
const vending: Build = (b, g, f, { pick }) => {
  const c = pick(["#a8453d", "#3f6d8c", "#4f7f5e"], 1);
  b.soft(g, 0, f.h / 2, 0, f.w, f.h, f.d, c, 0.05); b.box(g, -0.09, f.h * 0.6, f.d / 2 + 0.005, f.w * 0.66, f.h * 0.6, 0.02, "#1f2a30");
  for (let r = 0; r < 4; r++) { b.box(g, -0.09, 0.68 + r * 0.25, f.d / 2 + 0.03, f.w * 0.62, 0.02, 0.05, STEEL); for (let i = 0; i < 4; i++) b.soft(g, -0.28 + i * 0.13, 0.76 + r * 0.25, f.d / 2 + 0.03, 0.09, 0.14, 0.04, ["#f0b84f", "#ef8a5a", "#8fc0e0", "#bfe08a", "#f3a7b8"][(r * 3 + i) % 5], 0.02); }
  pane(b, g, -0.09, f.h * 0.6, f.d / 2 + 0.06, f.w * 0.66, f.h * 0.6, 0.012, "#d9f2f5", 0.18);
  b.box(g, f.w * 0.36, f.h * 0.66, f.d / 2 + 0.015, 0.12, 0.26, 0.02, "#17302c"); b.box(g, f.w * 0.36, f.h * 0.71, f.d / 2 + 0.03, 0.09, 0.05, 0.01, "#8fe08a", false); for (let i = 0; i < 6; i++) b.box(g, f.w * 0.36 - 0.03 + (i % 2) * 0.06, f.h * 0.5 - Math.floor(i / 2) * 0.05, f.d / 2 + 0.02, 0.035, 0.03, 0.02, "#fff6e4");
  b.box(g, -0.09, 0.28, f.d / 2 + 0.01, f.w * 0.56, 0.18, 0.03, DARK); b.soft(g, f.w * 0.42, 0.14, -f.d / 2 - 0.02, 0.12, 0.12, 0.05, "#fff6e4", 0.02);
};
const espresso: Build = (b, g, f) => {
  b.soft(g, 0, 0.24, -0.03, f.w, 0.42, f.d * 0.8, "#b7403a", 0.05); b.soft(g, 0, 0.47, -0.03, f.w * 1.02, 0.07, f.d * 0.84, STEEL, 0.02); b.box(g, 0, 0.04, 0.06, f.w * 0.92, 0.06, f.d, "#3b4046"); b.box(g, 0, 0.3, f.d * 0.38, f.w * 0.9, 0.12, 0.06, STEEL);
  for (const x of [-0.15, 0.15]) { b.cylinder(g, x, 0.2, f.d * 0.4, 0.05, 0.05, DARK); b.box(g, x, 0.2, f.d * 0.4 + 0.12, 0.035, 0.03, 0.17, WALNUT); b.taper(g, x, 0.11, f.d * 0.4, 0.03, 0.045, 0.07, "#fffaf0", 12); }
  b.cylinder(g, 0, 0.4, f.d * 0.36, 0.045, 0.02, "#fffaf0").rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) b.taper(g, -0.2 + i * 0.13, 0.54, -0.04, 0.03, 0.043, 0.07, ["#fffaf0", "#f0b84f", "#8fc0e0", "#fffaf0"][i], 12);
};
const ashtray: Build = (b, g) => {
  b.cylinder(g, 0, 0.03, 0, 0.17, 0.06, DARK); b.cylinder(g, 0, 0.38, 0, 0.045, 0.7, STEEL); b.taper(g, 0, 0.76, 0, 0.09, 0.18, 0.1, "#5b6167", 18); b.cylinder(g, 0, 0.805, 0, 0.155, 0.015, "#d9cbb0");
  for (const [x, z, r] of [[0.05, 0.03, 0.4], [-0.05, -0.02, 1.9], [0.01, -0.07, 2.8]] as const) { const stub = b.cylinder(g, x, 0.84, z, 0.012, 0.07, "#fffaf0"); stub.rotation.set(0.6, r, 0.4); }
};
const boardtable: Build = (b, g, f) => {
  b.soft(g, 0, f.h - 0.05, 0, f.w, 0.1, f.d, WALNUT, 0.05); b.soft(g, 0, f.h + 0.004, 0, f.w * 0.94, 0.012, f.d * 0.84, "#7a5238", 0.005); b.box(g, 0, f.h + 0.012, 0, f.w * 0.78, 0.006, 0.05, GOLD, false);
  for (const s of [-1, 1]) { b.soft(g, s * f.w * 0.3, f.h * 0.44, 0, 0.32, f.h * 0.82, f.d * 0.5, "#43291d", 0.05); b.soft(g, s * f.w * 0.3, 0.04, 0, 0.5, 0.08, f.d * 0.7, GOLD, 0.02); }
  b.cylinder(g, -0.42, f.h + 0.1, 0, 0.05, 0.18, "#a9dbe4"); for (const x of [-0.55, -0.32]) b.cylinder(g, x, f.h + 0.05, 0.1, 0.028, 0.08, "#dff2f5");
};
const execchair: Build = (b, g, f) => {
  for (let i = 0; i < 5; i++) { const a = i * 1.257; const leg = b.box(g, Math.sin(a) * 0.13, 0.06, Math.cos(a) * 0.13, 0.05, 0.035, 0.27, STEEL); leg.rotation.y = a; b.sphere(g, Math.sin(a) * 0.25, 0.035, Math.cos(a) * 0.25, 0.034, DARK); }
  b.cylinder(g, 0, 0.24, 0, 0.035, 0.34, STEEL); b.soft(g, 0, 0.45, 0, f.w * 0.94, 0.13, f.d * 0.94, LEATHER, 0.06);
  b.soft(g, 0, 0.82, -f.d * 0.42, f.w * 0.86, 0.66, 0.13, LEATHER, 0.06).rotation.x = -0.1; b.soft(g, 0, 1.13, -f.d * 0.42, f.w * 0.6, 0.18, 0.14, "#37343c", 0.06).rotation.x = -0.1;
  for (const y of [0.66, 0.86]) for (const x of [-0.12, 0.12]) b.sphere(g, x, y, -f.d * 0.42 + 0.075, 0.018, GOLD);
  for (const s of [-1, 1]) { b.soft(g, s * f.w * 0.48, 0.63, 0, 0.07, 0.05, 0.34, "#37343c", 0.02); b.cylinder(g, s * f.w * 0.48, 0.54, 0, 0.018, 0.16, STEEL); }
};
const projector: Build = (b, g, f) => {
  b.soft(g, 0, 0.12, 0, f.w, 0.17, f.d, "#e8e6e0", 0.04); b.cylinder(g, 0.08, 0.13, f.d / 2 + 0.02, 0.06, 0.07, DARK).rotation.x = Math.PI / 2; b.cylinder(g, 0.08, 0.13, f.d / 2 + 0.058, 0.045, 0.01, "#bfe9ff").rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) b.box(g, -0.12, 0.08 + i * 0.03, f.d / 2 + 0.003, 0.11, 0.01, 0.01, DARK, false); b.sphere(g, 0.12, 0.215, -0.08, 0.018, "#e0382f");
  // Cable pelado: aquí salta la chispa.
  const wire = b.cylinder(g, -0.14, 0.05, -f.d / 2 - 0.08, 0.012, 0.2, DARK); wire.rotation.x = 1.2; b.sphere(g, -0.14, 0.03, -f.d / 2 - 0.17, 0.02, "#ffb84a");
};
const notebook: Build = (b, g, f, { pick }) => {
  b.soft(g, 0, 0.012, 0.04, f.w, 0.022, f.d * 0.9, "#b9c1c6", 0.008); b.box(g, 0, 0.025, 0.02, f.w * 0.84, 0.004, f.d * 0.4, DARK, false); b.box(g, 0, 0.025, 0.13, 0.11, 0.004, 0.06, STEEL, false);
  const lid = b.soft(g, 0, 0.15, -0.125, f.w, 0.27, 0.018, "#b9c1c6", 0.008); lid.rotation.x = -0.24; const screen = b.box(g, 0, 0.15, -0.113, f.w * 0.9, 0.23, 0.006, pick(["#3a5a78", "#2f5a4e", "#5a3f68"], 1), false); screen.rotation.x = -0.24;
  for (let i = 0; i < 4; i++) { const bar = b.box(g, -0.1 + i * 0.065, 0.1 + i * 0.012, -0.095 - i * 0.003, 0.035, 0.05 + i * 0.025, 0.005, ["#8fe08a", "#ffd24a", "#8fe08a", "#ff9a6b"][i], false); bar.rotation.x = -0.24; }
};
const glass: Build = (b, g, f) => {
  pane(b, g, 0, f.h * 0.52, 0, f.w, f.h * 0.9, 0.05); for (const y of [0.05, f.h]) b.box(g, 0, y, 0, f.w + 0.06, 0.06, 0.1, "#b08d4c"); for (const s of [-1, 1]) b.box(g, s * f.w / 2, f.h / 2, 0, 0.06, f.h, 0.1, "#b08d4c");
  b.box(g, 0, f.h * 0.52, 0.03, f.w * 0.98, 0.1, 0.006, "#ffffff", false);
};
const execdesk: Build = (b, g, f) => {
  b.soft(g, 0, f.h - 0.05, 0, f.w, 0.1, f.d, "#33211a", 0.03); b.soft(g, 0, f.h + 0.004, 0.06, f.w * 0.5, 0.01, f.d * 0.6, "#2f5a4e", 0.004); for (const s of [-1, 1]) { b.soft(g, s * f.w * 0.36, f.h * 0.43, 0, f.w * 0.24, f.h * 0.84, f.d * 0.86, WALNUT, 0.03); for (let i = 0; i < 3; i++) { b.soft(g, s * f.w * 0.36, 0.16 + i * 0.2, f.d * 0.43, f.w * 0.2, 0.17, 0.03, "#7a5238", 0.012); b.sphere(g, s * f.w * 0.36, 0.16 + i * 0.2, f.d * 0.455, 0.02, GOLD); } }
  b.box(g, 0, f.h * 0.5, -f.d * 0.36, f.w * 0.5, f.h * 0.6, 0.04, WALNUT);
  b.cylinder(g, -f.w * 0.38, f.h + 0.15, -0.1, 0.02, 0.28, GOLD); b.soft(g, -f.w * 0.38, f.h + 0.31, -0.04, 0.3, 0.09, 0.14, "#2f7a55", 0.04); b.box(g, f.w * 0.36, f.h + 0.03, 0.16, 0.26, 0.05, 0.07, GOLD); b.cylinder(g, f.w * 0.38, f.h + 0.05, -0.18, 0.045, 0.09, "#1b1a1e");
};
const stove: Build = (b, g, f) => {
  b.soft(g, 0, f.h * 0.46, 0, f.w, f.h * 0.9, f.d, "#c7ced2", 0.04); b.soft(g, 0, f.h - 0.03, 0, f.w * 1.03, 0.06, f.d * 1.04, DARK, 0.02);
  for (const [x, z] of [[-0.8, -0.18], [-0.8, 0.2], [-0.32, -0.18], [-0.32, 0.2]]) { b.hoop(g, x, f.h + 0.012, z, 0.11, 0.014, "#5b6167").rotation.x = Math.PI / 2; b.cylinder(g, x, f.h + 0.008, z, 0.05, 0.015, "#e8743b"); }
  // Sartén con aceite: fuego clase K, y se nota.
  b.taper(g, -0.8, f.h + 0.06, 0.2, 0.13, 0.17, 0.07, "#3b4046", 20); b.cylinder(g, -0.8, f.h + 0.088, 0.2, 0.15, 0.01, "#f0b13c"); b.box(g, -0.8, f.h + 0.08, 0.46, 0.04, 0.03, 0.28, DARK); b.cylinder(g, -0.32, f.h + 0.13, -0.18, 0.15, 0.22, "#b8733d"); b.cylinder(g, -0.32, f.h + 0.25, -0.18, 0.155, 0.02, "#d29a5a"); b.sphere(g, -0.32, f.h + 0.28, -0.18, 0.025, DARK);
  b.soft(g, 0.55, f.h + 0.025, 0.05, 0.8, 0.05, 0.5, "#c08a55", 0.02); for (const [x, c] of [[0.35, "#d9483b"], [0.5, "#d9483b"], [0.68, "#6fa04a"]] as const) b.sphere(g, x, f.h + 0.1, 0.05, 0.065, c); b.box(g, 0.78, f.h + 0.06, 0.12, 0.05, 0.012, 0.3, "#e6edef");
  for (const x of [-0.6, 0.55]) { b.soft(g, x, f.h * 0.42, f.d / 2 + 0.01, 0.85, 0.5, 0.03, "#8f979c", 0.02); b.box(g, x, f.h * 0.42, f.d / 2 + 0.03, 0.55, 0.26, 0.01, x < 0 ? "#f0a24a" : DARK, false); b.cylinder(g, x, f.h * 0.76, f.d / 2 + 0.06, 0.018, 0.7, STEEL).rotation.z = Math.PI / 2; }
  // Cacerolas de cobre colgadas en arco.
  for (const s of [-1, 1]) b.cylinder(g, s * f.w * 0.46, f.h + 0.5, -f.d * 0.42, 0.025, 1, STEEL); b.cylinder(g, 0, f.h + 0.98, -f.d * 0.42, 0.025, f.w * 0.92, STEEL).rotation.z = Math.PI / 2;
  for (let i = 0; i < 5; i++) { const x = -0.8 + i * 0.4; b.box(g, x, f.h + 0.86, -f.d * 0.42, 0.02, 0.22, 0.02, DARK); b.cylinder(g, x, f.h + 0.68, -f.d * 0.42, 0.09 + (i % 3) * 0.02, 0.05, "#b8733d").rotation.x = Math.PI / 2; }
};
const guestbed: Build = (b, g, f, { pick }) => {
  const c = pick(["#7b2f38", "#27505a", "#4b4468"], 1);
  b.soft(g, 0, 0.2, 0, f.w, 0.24, f.d, WALNUT, 0.05); b.soft(g, 0, 0.42, 0.02, f.w * 0.94, 0.26, f.d * 0.94, "#fffaf0", 0.1); b.soft(g, 0, 0.47, 0.32, f.w * 0.98, 0.24, f.d * 0.66, c, 0.1); b.soft(g, 0, 0.6, -0.36, f.w * 0.98, 0.05, 0.26, "#fffaf0", 0.02);
  b.soft(g, 0, 0.78, -f.d / 2 + 0.05, f.w * 1.04, 1.15, 0.14, c, 0.07); for (const y of [0.85, 1.12]) for (let i = 0; i < 4; i++) b.sphere(g, -f.w * 0.36 + i * f.w * 0.24, y, -f.d / 2 + 0.13, 0.025, GOLD);
  for (const s of [-1, 1]) { b.soft(g, s * f.w * 0.23, 0.63, -f.d * 0.33, f.w * 0.4, 0.17, 0.36, "#ffffff", 0.08); b.cylinder(g, s * f.w * 0.5, 0.72, -f.d / 2 + 0.05, 0.045, 1.42, GOLD); b.sphere(g, s * f.w * 0.5, 1.47, -f.d / 2 + 0.05, 0.075, GOLD); }
  b.soft(g, 0, 0.66, 0.15, 0.16, 0.05, 0.16, "#5a3320", 0.02); // Un bombón, por cortesía.
};
const gold: Build = (b, g, f) => {
  if (f.variant === 2) { // Busto dorado sobre pedestal, para los pasillos.
    b.soft(g, 0, 0.3, 0, 0.62, 0.6, 0.62, MARBLE, 0.03); b.soft(g, 0, 0.62, 0, 0.72, 0.07, 0.72, GOLD, 0.02); b.sphere(g, 0, 0.82, 0, 0.23, GOLD, 0.7); b.sphere(g, 0, 1.06, 0.02, 0.18, SHINE); for (const s of [-1, 1]) { const ear = b.sphere(g, s * 0.09, 1.34, -0.02, 0.06, GOLD); ear.scale.set(0.055, 0.17, 0.045); } b.sphere(g, 0, 1.04, 0.19, 0.03, "#b98a24"); return;
  }
  b.soft(g, 0, 0.1, 0, f.w, 0.12, f.d, "#6e4a31", 0.02);
  const bar = (x: number, y: number, z: number, turned = false) => { const mesh = b.soft(g, x, y, z, turned ? 0.2 : 0.4, 0.13, turned ? 0.4 : 0.2, GOLD, 0.03); const top = b.soft(g, x, y + 0.055, z, turned ? 0.14 : 0.33, 0.03, turned ? 0.33 : 0.14, SHINE, 0.01); return [mesh, top]; };
  for (let layer = 0; layer < 4; layer++) { const n = 3 - Math.floor(layer * 0.7); for (let i = 0; i < n; i++) for (let k = 0; k < Math.max(1, 3 - layer); k++) bar((i - (n - 1) / 2) * 0.43, 0.23 + layer * 0.135, (k - (Math.max(1, 3 - layer) - 1) / 2) * 0.24); }
  for (let i = 0; i < 8; i++) b.cylinder(g, -f.w * 0.42 + (i % 4) * 0.1, 0.18 + Math.floor(i / 4) * 0.03, f.d * 0.42, 0.055, 0.025, i % 2 ? GOLD : SHINE);
  const sign = b.box(g, f.w * 0.4, 0.32, f.d * 0.48, 0.2, 0.2, 0.02, "#e3a008"); sign.rotation.z = Math.PI / 4; b.box(g, f.w * 0.4, 0.32, f.d * 0.48 + 0.013, 0.03, 0.1, 0.006, "#2b2522", false);
};
const safe: Build = (b, g, f) => {
  b.soft(g, 0, f.h / 2 + 0.05, 0, f.w, f.h, f.d, "#4a5058", 0.05); b.soft(g, 0, f.h / 2 + 0.05, f.d / 2 + 0.01, f.w * 0.82, f.h * 0.84, 0.05, "#5f6770", 0.03); b.cylinder(g, 0.05, f.h * 0.56, f.d / 2 + 0.06, 0.17, 0.06, STEEL).rotation.x = Math.PI / 2; b.hoop(g, 0.05, f.h * 0.56, f.d / 2 + 0.13, 0.17, 0.022, GOLD); for (let i = 0; i < 3; i++) { const bar = b.cylinder(g, 0.05, f.h * 0.56, f.d / 2 + 0.13, 0.014, 0.34, GOLD); bar.rotation.z = i * 1.047; }
  for (const y of [0.3, f.h - 0.2]) b.cylinder(g, -f.w * 0.44, y, f.d / 2 + 0.02, 0.04, 0.18, DARK); b.box(g, 0, f.h + 0.02, f.d / 2 + 0.03, 0.3, 0.07, 0.02, GOLD);
};
const chesterfield: Build = (b, g, f, { pick }) => {
  const c = pick([LEATHER, "#4a2a26", "#263a38"], 1); const l = pick(["#3a3740", "#623a34", "#36504c"], 1);
  b.soft(g, 0, 0.26, 0.02, f.w * 0.96, 0.3, f.d * 0.9, c, 0.08); b.soft(g, 0, 0.6, -f.d * 0.36, f.w * 0.98, 0.52, 0.24, c, 0.11); for (const s of [-1, 1]) { b.soft(g, s * (f.w / 2 - 0.12), 0.45, 0, 0.24, 0.44, f.d * 0.92, c, 0.11); b.hoop(g, s * (f.w / 2 - 0.12), 0.58, f.d * 0.46, 0.06, 0.02, GOLD); }
  const n = f.w > 2 ? 3 : 2; const cw = (f.w - 0.5) / n; for (let i = 0; i < n; i++) b.soft(g, (i - (n - 1) / 2) * cw, 0.45, 0.08, cw * 0.95, 0.14, f.d * 0.62, l, 0.06); for (let r = 0; r < 2; r++) for (let i = 0; i < n * 2; i++) b.sphere(g, (i - n + 0.5) * cw * 0.5, 0.58 + r * 0.16, -f.d * 0.36 + 0.125, 0.018, GOLD); legs(b, g, f.w * 0.86, f.d * 0.74, 0.1, GOLD, 0.03);
};
const screen: Build = (b, g, f) => {
  for (const s of [-1, 1]) { b.cylinder(g, s * f.w * 0.42, 0.45, 0, 0.03, 0.9, STEEL); b.box(g, s * f.w * 0.42, 0.03, 0, 0.08, 0.05, 0.46, DARK); } b.soft(g, 0, 1.2, 0, f.w, 1.15, 0.07, DARK, 0.03); b.box(g, 0, 1.2, 0.042, f.w * 0.94, 1.03, 0.01, "#e9f3f5", false);
  // La gráfica sube. Siempre sube. Nadie pregunta.
  for (let i = 0; i < 6; i++) b.box(g, -f.w * 0.34 + i * f.w * 0.13, 0.82 + i * 0.05, 0.052, 0.16, 0.12 + i * 0.1, 0.01, ["#5f8f8a", "#f0b84f", "#d9604a"][i % 3], false); b.box(g, 0, 1.62, 0.052, f.w * 0.5, 0.06, 0.01, "#4a5058", false);
};
export const TOWER_FURNITURE: Partial<Record<FurnitureKind, Build>> = { treadmill, weights, shower, sink, toilet, bath, vending, espresso, ashtray, boardtable, execchair, projector, notebook, glass, execdesk, stove, guestbed, gold, safe, chesterfield, screen };
