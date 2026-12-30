import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";
import { blockText } from "./downtownFurniture";

/** El Laboratorio Nube Oscura y las madrigueras de su gente. Colores planos y esquinas redondas. */
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const [CREAM, WOOD, DARK, STEEL, GLASS, VIOLET] = ["#fffaf0", "#b98254", "#3a3b44", "#b9c2c8", "#a9e0ec", "#6a55b8"];
const POTIONS = ["#8fe0c4", "#f2b53a", "#e8745a", "#a88be0", "#6fb8e0", "#f29ab8"];

/** Tres cuerpos blancos, un invernadero en cúpula, un matraz gigante y la nube, que aquí sale por una chimenea. */
const labfront: Build = (b, g, f) => {
  const { w, d } = f, front = d / 2, high = 4.2;
  b.soft(g, 0, 0.12, 0.1, w + 0.6, 0.24, d + 0.7, "#cfc8e2", 0.05);
  b.soft(g, 0, high / 2 + 0.2, 0, w * 0.44, high + 0.8, d, CREAM, 0.3); b.soft(g, 0, high + 0.72, 0, w * 0.46, 0.3, d + 0.3, VIOLET, 0.12);
  for (const s of [-1, 1]) {
    const x = s * w * 0.36;
    b.soft(g, x, 1.7, -0.3, w * 0.29, 3.4, d - 0.6, "#f1ecfa", 0.3); b.soft(g, x, 3.46, -0.3, w * 0.3, 0.26, d - 0.3, "#8f7bd4", 0.1);
    for (let i = 0; i < 3; i++) { const px = x + (i - 1) * w * 0.088; b.soft(g, px, 1.8, front - 0.6, 1.6, 1.8, 0.12, "#8f7bd4", 0.3); b.soft(g, px, 1.8, front - 0.54, 1.36, 1.56, 0.08, GLASS, 0.26); b.sphere(g, px - 0.3, 1.36, front - 0.46, 0.2, POTIONS[(i + (s > 0 ? 3 : 0)) % 6], 1.2).scale.z *= 0.3; b.sphere(g, px + 0.24, 1.3, front - 0.46, 0.16, POTIONS[(i + 2) % 6], 1).scale.z *= 0.3; }
    b.soft(g, x, 0.5, front - 0.3, w * 0.27, 0.36, 0.6, WOOD, 0.1); for (let i = 0; i < 9; i++) b.sphere(g, x + (i - 4) * w * 0.029, 0.78, front - 0.28, 0.2, i % 3 ? "#7fb85c" : POTIONS[i % 6], 0.9);
    // Ventanas redondas que ve la cámara de costado.
    if (s > 0) for (const k of [-0.24, 0.14]) { b.cylinder(g, w * 0.505, 1.8, k * d, 0.66, 0.08, "#8f7bd4").rotation.z = Math.PI / 2; b.cylinder(g, w * 0.508, 1.8, k * d, 0.52, 0.1, GLASS).rotation.z = Math.PI / 2; }
  }
  // Cúpula del vivero, al poniente; al oriente, el matraz.
  b.sphere(g, -w * 0.36, 3.5, -0.4, 2.3, GLASS, 0.86); for (let i = 0; i < 3; i++) b.hoop(g, -w * 0.36, 3.5, -0.4, 2.32, 0.06, CREAM, Math.PI).rotation.y = i * Math.PI / 3;
  for (let i = 0; i < 6; i++) b.sphere(g, -w * 0.36 + Math.cos(i * 1.05) * 1.2, 4.1, -0.4 + Math.sin(i * 1.05) * 1.2 + 0.5, 0.5, i % 2 ? "#7fb85c" : "#9ccc72", 0.9);
  b.taper(g, w * 0.36, 4.7, -0.4, 1.9, 0.44, 2.3, "#8fe0c4"); b.taper(g, w * 0.36, 4.02, -0.4, 1.94, 1.4, 0.9, "#4fc4a0"); b.cylinder(g, w * 0.36, 6.3, -0.4, 0.44, 1, "#e4f6f0"); b.cylinder(g, w * 0.36, 6.86, -0.4, 0.6, 0.2, CREAM);
  const bubbles = new THREE.Group(); bubbles.position.set(w * 0.36, 7.4, -0.4); Object.assign(bubbles.userData, { sway: 0.1, phase: 0.6, axis: "z" }); g.add(bubbles);
  for (const [x, y, r] of [[-0.2, 0, 0.26], [0.24, 0.5, 0.34], [-0.1, 1.1, 0.2]] as const) b.sphere(bubbles, x, y, 0, r, "#c4f2e2");
  // Puerta redonda con marco violeta, como una madriguera elegante.
  b.cylinder(g, 0, 1.5, front + 0.04, 1.7, 0.2, VIOLET).rotation.x = Math.PI / 2; b.cylinder(g, 0, 1.5, front + 0.08, 1.42, 0.2, GLASS).rotation.x = Math.PI / 2; b.soft(g, 0, 0.6, front + 0.06, 3.2, 1.2, 0.24, VIOLET, 0.1); b.soft(g, 0, 0.68, front + 0.12, 2.6, 1.16, 0.2, GLASS, 0.06);
  b.box(g, 0, 1.44, front + 0.24, 0.08, 2.7, 0.04, CREAM, false); for (const s of [-1, 1]) b.soft(g, s * 0.2, 1.2, front + 0.28, 0.07, 0.6, 0.07, "#f2c14e", 0.03);
  b.soft(g, 0, 3.86, front + 0.1, 8.4, 1, 0.2, VIOLET, 0.1); blockText(b, g, "LABORATORIO", 0, 3.86, front + 0.22, 7.4, 0.66, "#ffe9a8");
  // Conejo del tejado: orejas de aluminio que hacen de pararrayos.
  b.sphere(g, 0, high + 1.6, 0.4, 0.96, "#f6eee2"); for (const s of [-1, 1]) { b.sphere(g, s * 0.42, high + 3.1, 0.3, 0.3, "#f6eee2", 3).rotation.z = -s * 0.14; b.sphere(g, s * 0.42, high + 3.1, 0.52, 0.17, "#f2a9ba", 4).rotation.z = -s * 0.14; b.sphere(g, s * 0.34, high + 1.76, 1.24, 0.12, DARK); b.hoop(g, s * 0.34, high + 1.76, 1.28, 0.24, 0.05, VIOLET); }
  b.sphere(g, 0, high + 1.46, 1.36, 0.1, "#f2a3b5"); b.soft(g, 0, high + 0.98, 0.3, 1.9, 0.3, 1.6, VIOLET, 0.1);
};

/** Madriguera: una loma con puerta redonda, ventana de luz y su chimenea de tarro. */
const BURROWS = [["#8cbf5a", "#e8745a"], ["#9ccc72", "#5fa3cf"], ["#7fb85c", "#f2b53a"], ["#a6cf6a", "#9b7fc9"]] as const;
const burrow: Build = (b, g, f) => {
  const { w, d, h } = f, [turf, door] = BURROWS[f.variant % 4], front = d / 2;
  const mound = b.sphere(g, 0, 0.1, -0.1, 1, turf); mound.scale.set(w * 0.52, h * 0.92, d * 0.5);
  const top = b.sphere(g, -w * 0.12, h * 0.52, -d * 0.1, 1, turf); top.scale.set(w * 0.27, h * 0.52, d * 0.3);
  b.cylinder(g, 0, 0.86, front - 0.3, 0.86, 0.5, WOOD).rotation.x = Math.PI / 2; b.cylinder(g, 0, 0.84, front - 0.1, 0.68, 0.16, door).rotation.x = Math.PI / 2; b.sphere(g, 0.36, 0.84, front + 0.02, 0.07, "#f2c14e");
  b.soft(g, 0, 0.05, front + 0.26, 1.5, 0.1, 0.7, "#d9c49a", 0.04);
  for (const s of [-1, 1]) { const x = s * w * 0.31; b.cylinder(g, x, 0.94, front - 0.62, 0.42, 0.3, WOOD).rotation.x = Math.PI / 2; b.cylinder(g, x, 0.94, front - 0.5, 0.31, 0.16, "#ffe2a0").rotation.x = Math.PI / 2; b.sphere(g, x, 0.42, front - 0.4, 0.24, "#7fa84c", 0.8); b.sphere(g, x + 0.12, 0.58, front - 0.26, 0.1, POTIONS[(f.variant + (s > 0 ? 2 : 0)) % 6]); }
  b.cylinder(g, w * 0.2, h * 0.92, -d * 0.12, 0.2, 0.9, "#c9774f"); b.cylinder(g, w * 0.2, h * 0.92 + 0.48, -d * 0.12, 0.27, 0.12, "#a85c3c");
  for (let i = 0; i < 7; i++) { const a = i * 2.4; b.sphere(g, Math.cos(a) * w * 0.3, h * 0.72 - (i % 3) * 0.12, Math.sin(a) * d * 0.16 + 0.2, 0.09, i % 2 ? CREAM : "#f7cf5b"); }
};

/** Mesón de química: matraces, un tubo que serpentea y ninguna etiqueta borrada. */
const flasks: Build = (b, g, f) => {
  const { w, d, h } = f, top = h * 0.62;
  b.soft(g, 0, top / 2, 0, w, top, d, "#e6ecf0", 0.06); b.soft(g, 0, top + 0.03, 0, w + 0.1, 0.1, d + 0.1, "#5f6f80", 0.04);
  for (let i = 0; i < 3; i++) b.soft(g, (i - 1) * w * 0.31, top * 0.55, d / 2 + 0.01, w * 0.27, top * 0.62, 0.05, "#c4d2da", 0.03);
  const n = Math.max(3, Math.round(w / 0.55));
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w * 0.9 / n, z = (i % 2 - 0.5) * d * 0.36, c = POTIONS[(i + f.variant) % 6];
    if (i % 3 === 2) { b.cylinder(g, x, top + 0.26, z, 0.09, 0.4, c); b.cylinder(g, x, top + 0.48, z, 0.11, 0.05, CREAM); }
    else { b.taper(g, x, top + 0.23, z, 0.2, 0.06, 0.32, c); b.cylinder(g, x, top + 0.46, z, 0.055, 0.18, "#e4f6f4"); b.sphere(g, x, top + 0.56, z, 0.06, CREAM); }
  }
  b.tube(g, [[-w * 0.36, top + 0.6, 0], [-w * 0.16, h + 0.2, 0.05], [w * 0.1, top + 0.72, -0.05], [w * 0.36, h + 0.1, 0]], 0.04, GLASS);
};

/** Máquina de nubes: un estanque de vidrio con un cúmulo de prueba dentro. */
const cloudtank: Build = (b, g, f) => {
  const { w, h } = f, r = w * 0.44;
  b.cylinder(g, 0, 0.2, 0, r + 0.12, 0.4, VIOLET); b.cylinder(g, 0, h - 0.12, 0, r + 0.1, 0.24, VIOLET);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.cylinder(g, Math.cos(a) * r, h / 2, Math.sin(a) * r, 0.04, h - 0.5, STEEL); }
  const cloud = new THREE.Group(); cloud.position.y = h * 0.52; Object.assign(cloud.userData, { sway: 0.12, phase: f.x, axis: "z" }); g.add(cloud);
  const tone = f.variant % 2 ? "#f6f3fb" : "#8d93a8";
  for (const [x, y, z, k] of [[-0.4, 0, 0, 0.42], [0, 0.16, 0.12, 0.52], [0.42, 0, 0, 0.4], [0.06, -0.14, 0.26, 0.4]] as const) b.sphere(cloud, x * r * 1.2, y, z, k * r * 1.2, tone, 0.86);
  for (const s of [-1, 1]) b.sphere(cloud, s * 0.13, 0.1, r * 0.72, 0.045, DARK);
  if (!(f.variant % 2)) for (let i = 0; i < 4; i++) b.sphere(g, (i - 1.5) * 0.2, 0.56 + (i % 2) * 0.14, r * 0.4, 0.05, "#6fb8e0", 1.5);
  b.soft(g, 0, 0.24, r + 0.12, 0.5, 0.2, 0.08, "#ffe9a8", 0.04);
};

/** Litera de conejos: tres agujeros mullidos, tres pares de orejas. */
const hutch: Build = (b, g, f) => {
  const { w, d, h } = f, n = Math.max(2, Math.round(w / 1.1));
  b.soft(g, 0, h / 2, 0, w, h, d, "#dcb07a", 0.16); b.soft(g, 0, h + 0.02, 0, w + 0.16, 0.16, d + 0.16, "#7fb85c", 0.08);
  for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * w / n, y = h * (0.28 + r * 0.44), z = d / 2;
    b.cylinder(g, x, y, z, h * 0.18, 0.08, WOOD).rotation.x = Math.PI / 2; b.cylinder(g, x, y, z + 0.02, h * 0.145, 0.08, "#6a4a34").rotation.x = Math.PI / 2;
    b.sphere(g, x, y - h * 0.08, z + 0.04, h * 0.1, POTIONS[(i + r * n + f.variant) % 6], 0.6);
    if ((i + r + f.variant) % 2) { b.sphere(g, x, y - 0.01, z + 0.02, 0.13, "#f6eee2"); for (const s of [-1, 1]) { b.sphere(g, x + s * 0.06, y + 0.15, z + 0.04, 0.035, "#f6eee2", 2.6); b.sphere(g, x + s * 0.045, y + 0.02, z + 0.13, 0.016, DARK); } }
  }
};
export const LAB_FURNITURE: Partial<Record<FurnitureKind, Build>> = { labfront, burrow, flasks, cloudtank, hutch };
