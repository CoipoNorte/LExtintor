import * as THREE from "three";
import type { Builder } from "./builder";
import type { FurnitureDef, FurnitureKind } from "./level";

type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const PETALS = ["#f4a6b8", "#fff3ea", "#f7cf6b", "#c9a7e4", "#f08a8a", "#8fc0e0"];

/** Flor vista de frente hacia +z: cinco pétalos y botón. */
export function blossom(b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, color: string, tilt = 0) {
  const flower = new THREE.Group();
  flower.position.set(x, y, z);
  flower.rotation.set(tilt, 0, (x * 7 + y * 3) % 1);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    b.sphere(flower, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, 0, r * 0.46, color).scale.z = r * 0.36;
  }
  b.sphere(flower, 0, 0, r * 0.16, r * 0.34, color === "#f7cf6b" ? "#c9703f" : "#f7c64f");
  g.add(flower);
  return flower;
}

/** Planta del huerto según su especie; `grown` va de 0 (brote) a 1. */
export type Crop = "rosa" | "margarita" | "girasol" | "fresa" | "tomate";
export function buildCrop(b: Builder, g: THREE.Object3D, crop: Crop, grown: boolean) {
  const leaf = (x: number, y: number, z: number, r: number, turn: number) => { const m = b.sphere(g, x, y, z, r, "#6f9c4e", 0.35); m.rotation.y = turn; m.scale.x *= 1.7; };
  if (!grown) {
    for (const [x, z] of [[-0.3, 0.08], [0, -0.1], [0.3, 0.1]]) { b.taper(g, x, 0.27, z, 0.016, 0.008, 0.12, "#7fae55", 5); leaf(x + 0.04, 0.33, z, 0.04, 0.4); leaf(x - 0.04, 0.32, z, 0.036, 2.4); }
    return;
  }
  if (crop === "fresa" || crop === "tomate") {
    for (const [x, z] of [[-0.32, 0.05], [0.02, -0.12], [0.34, 0.08]]) {
      const tall = crop === "tomate" ? 0.5 : 0.18;
      if (crop === "tomate") b.cylinder(g, x, 0.5, z, 0.014, 0.62, "#a87a4b");
      b.sphere(g, x, 0.22 + tall * 0.7, z, 0.15, "#5f8f49", crop === "tomate" ? 1.35 : 0.6);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.7 + x * 5;
        const y = 0.24 + tall * (0.35 + (i % 3) * 0.38);
        const fruit = b.sphere(g, x + Math.cos(a) * 0.14, y, z + Math.sin(a) * 0.14, crop === "tomate" ? 0.058 : 0.045, "#e2463a", crop === "fresa" ? 1.25 : 0.92);
        b.sphere(g, fruit.position.x, y + 0.05, fruit.position.z, 0.028, "#7fae55", 0.4);
      }
    }
    return;
  }
  const [color, tall, size] = crop === "rosa" ? ["#ef7f9c", 0.4, 0.085] as const : crop === "margarita" ? ["#fffaf0", 0.32, 0.08] as const : ["#f7c64f", 0.72, 0.13] as const;
  for (const [x, z, k] of [[-0.34, 0.06, 0.9], [-0.12, -0.12, 1], [0.12, 0.12, 0.85], [0.34, -0.04, 1.05]]) {
    b.taper(g, x, 0.2 + tall * k * 0.5, z, 0.018, 0.012, tall * k, "#5f8f49", 6);
    leaf(x + 0.06, 0.25 + tall * k * 0.3, z, 0.05, 0.2);
    leaf(x - 0.06, 0.25 + tall * k * 0.45, z, 0.045, 2.6);
    if (crop === "rosa") { for (const [r, c, y] of [[size, color, 0], [size * 0.7, "#f6a5b8", 0.035], [size * 0.4, "#e2607f", 0.065]] as const) b.sphere(g, x, 0.22 + tall * k + y, z, r, c, 0.75); }
    else {
      const face = blossom(b, g, x, 0.22 + tall * k, z, size, color, -0.55);
      face.rotation.y = Math.PI / 4;
      if (crop === "girasol") b.sphere(face, 0, 0, 0.03, size * 0.5, "#6b452b").scale.z = 0.05;
    }
  }
}

/** Banderín con el dibujo que nombra cada bancal. */
export const PLOT_SIGNS = ["sol", "luna", "estrella", "hoja", "gota", "corazón"] as const;
function plotSign(b: Builder, g: THREE.Object3D, index: number, x: number, z: number) {
  b.taper(g, x, 0.42, z, 0.025, 0.02, 0.84, "#8a6242", 7);
  const board = new THREE.Group();
  board.position.set(x, 0.86, z);
  board.rotation.y = Math.PI / 4;
  g.add(board);
  b.soft(board, 0, 0, 0, 0.42, 0.36, 0.05, "#fff6e4", 0.04);
  const flat = (m: THREE.Mesh) => { m.scale.z = 0.02; m.castShadow = false; return m; };
  const at = 0.032;
  switch (PLOT_SIGNS[index % 6]) {
    case "sol": flat(b.sphere(board, 0, 0, at, 0.075, "#f2a93b")); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.box(board, Math.cos(a) * 0.125, Math.sin(a) * 0.125, at, 0.05, 0.016, 0.01, "#f2a93b", false).rotation.z = a; } break;
    case "luna": flat(b.sphere(board, 0, 0, at, 0.11, "#7b8fd0")); flat(b.sphere(board, 0.05, 0.025, at + 0.006, 0.09, "#fff6e4")); break;
    case "estrella": for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + i * Math.PI * 0.4; const ray = b.taper(board, Math.cos(a) * 0.055, Math.sin(a) * 0.055, at, 0.05, 0.003, 0.13, "#e8b83f", 4); ray.rotation.z = a - Math.PI / 2; ray.scale.z = 0.15; } break;
    case "hoja": { const m = flat(b.sphere(board, 0, 0, at, 0.07, "#6f9c4e", 1.8)); m.rotation.z = -0.6; b.box(board, 0, 0, at + 0.012, 0.012, 0.25, 0.006, "#4f7a40", false).rotation.z = -0.6; break; }
    case "gota": flat(b.sphere(board, 0, -0.035, at, 0.075, "#5fa9cf")); b.taper(board, 0, 0.055, at, 0.068, 0.002, 0.12, "#5fa9cf", 10).scale.z = 0.14; break;
    default: for (const s of [-1, 1]) flat(b.sphere(board, s * 0.045, 0.03, at, 0.055, "#e2607f")); { const m = b.box(board, 0, -0.012, at, 0.105, 0.105, 0.018, "#e2607f", false); m.rotation.z = Math.PI / 4; }
  }
}

const blanket: Build = (b, g, f) => {
  const [a, c] = [["#d9573f", "#fff6e4"], ["#5f8fa8", "#fff6e4"], ["#7ba352", "#fdf0cf"]][f.variant % 3];
  b.soft(g, 0, 0.05, 0, f.w, 0.03, f.d, c, 0.012);
  const n = 9;
  for (let i = 0; i < n; i++) if (i % 2 === 1) {
    b.box(g, -f.w / 2 + (i + 0.5) * f.w / n, 0.068, 0, f.w / n, 0.006, f.d * 0.99, a, false);
    b.box(g, 0, 0.071, -f.d / 2 + (i + 0.5) * f.d / n, f.w * 0.99, 0.006, f.d / n, a, false);
  }
  // Cesta de mimbre con tapa entreabierta, tetera, fruta y platos.
  b.taper(g, -0.52, 0.2, -0.42, 0.24, 0.29, 0.26, "#c9945a", 14);
  for (const y of [0.14, 0.24]) b.hoop(g, -0.52, y, -0.42, 0.27, 0.014, "#a06f3f").rotation.x = Math.PI / 2;
  b.hoop(g, -0.52, 0.32, -0.42, 0.24, 0.02, "#a06f3f", Math.PI);
  b.taper(g, -0.42, 0.36, -0.42, 0.26, 0.24, 0.035, "#d9a868", 14).rotation.z = 0.35;
  for (const [x, z, color] of [[-0.62, -0.36, "#e0503f"], [-0.5, -0.32, "#8fb56b"]] as const) b.sphere(g, x, 0.36, z, 0.075, color);
  b.sphere(g, 0.42, 0.2, -0.5, 0.13, "#8fc0c8", 0.85);
  b.taper(g, 0.42, 0.33, -0.5, 0.06, 0.02, 0.04, "#6fa0aa", 10);
  b.taper(g, 0.57, 0.22, -0.5, 0.03, 0.018, 0.15, "#8fc0c8", 7).rotation.z = -1;
  b.hoop(g, 0.28, 0.21, -0.5, 0.065, 0.014, "#6fa0aa");
  for (const [x, z] of [[0.05, 0.05], [0.52, 0.2], [-0.45, 0.3]]) { b.taper(g, x, 0.085, z, 0.1, 0.15, 0.025, "#fffaf0", 14); }
  b.taper(g, 0.05, 0.125, 0.05, 0.12, 0.12, 0.05, "#e3b06a", 12); b.taper(g, 0.05, 0.155, 0.05, 0.1, 0.1, 0.012, "#b5445a", 12);
  for (let i = 0; i < 3; i++) b.sphere(g, 0.48 + i * 0.05, 0.125, 0.19 + (i % 2) * 0.06, 0.035, "#7a5ea8");
  const slice = b.taper(g, -0.45, 0.12, 0.3, 0.1, 0.1, 0.04, "#ec6a5c", 3); slice.rotation.y = 0.5;
};

const court: Build = (b, g, f) => {
  // Cancha de paletas marcada con cuerda sobre la hierba.
  b.soft(g, 0, 0.045, 0, f.w, 0.02, f.d, "#d9c08a", 0.01);
  for (const s of [-1, 1]) {
    b.box(g, 0, 0.062, s * (f.d / 2 - 0.08), f.w - 0.1, 0.014, 0.07, "#fff6e4", false);
    b.box(g, s * (f.w / 2 - 0.08), 0.062, 0, 0.07, 0.014, f.d - 0.1, "#fff6e4", false);
    b.taper(g, 0, 0.42, s * (f.d / 2 + 0.05), 0.045, 0.035, 0.84, "#8a6242", 8);
    b.sphere(g, 0, 0.87, s * (f.d / 2 + 0.05), 0.06, "#e8743b");
  }
  for (let i = 0; i < 2; i++) b.box(g, 0, 0.5 + i * 0.26, 0, 0.018, 0.025, f.d + 0.1, "#fff6e4", false);
  for (let i = 0; i < 14; i++) b.box(g, 0, 0.63, -f.d / 2 + (i + 0.5) * f.d / 14, 0.01, 0.26, 0.012, "#f3e7cc", false);
  // Banderines de colores entre los postes.
  for (let i = 0; i < 7; i++) { const z = -f.d / 2 + (i + 0.5) * f.d / 7; b.gable(g, 0, 0.9 - Math.sin((i + 0.5) / 7 * Math.PI) * 0.1, z, 0.02, -0.16, 0.18, PETALS[i % 6]); }
};

const quilt: Build = (b, g, f) => {
  // Colcha de retales y dos almohadas: el sitio para mirar nubes.
  const n = 4;
  for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) b.box(g, (i - 1.5) * f.w / n, 0.055, (k - 1.5) * f.d / n, f.w / n - 0.01, 0.026, f.d / n - 0.01, ["#8fc0d8", "#fff3da", "#f2b9a8", "#b9d39a"][(i * 3 + k) % 4], false);
  for (const s of [-1, 1]) b.soft(g, s * 0.45, 0.13, -f.d / 2 + 0.24, 0.52, 0.14, 0.32, s > 0 ? "#fffaf0" : "#f7d9d5", 0.06);
  for (let i = 0; i < 7; i++) blossom(b, g, -f.w / 2 - 0.2 + i * 0.35, 0.2, -f.d / 2 - 0.24, 0.09, PETALS[i % 4], -0.7);
};

const gallery: Build = (b, g) => {
  // Mostrador del arco: barra, banderola, carcaj y tres blancos distintos al fondo.
  b.soft(g, 0, 0.62, 0, 2.6, 0.09, 0.42, "#c99a5e", 0.03);
  for (const s of [-1, 1]) { b.soft(g, s * 1.15, 0.31, 0, 0.12, 0.62, 0.34, "#8a6242", 0.03); b.taper(g, s * 1.32, 1.05, 0, 0.055, 0.045, 2.1, "#7a5638", 8); b.sphere(g, s * 1.32, 2.13, 0, 0.08, "#e8743b"); }
  b.soft(g, 0, 1.92, 0, 2.62, 0.36, 0.06, "#fff3da", 0.03);
  for (const [r, c] of [[0.15, "#d9483b"], [0.1, "#fff6e4"], [0.05, "#f0c668"]] as const) b.cylinder(g, 0, 1.92, 0.04 + (0.15 - r) * 0.1, r, 0.02, c).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) { const arrow = b.cylinder(g, s * 0.65, 1.92, 0.05, 0.014, 0.62, "#a87a4b"); arrow.rotation.z = Math.PI / 2; b.taper(g, s * 0.32, 1.92, 0.05, 0.05, 0.002, 0.1, "#8d99a3", 6).rotation.z = s * Math.PI / 2; }
  b.taper(g, -0.85, 0.86, 0.02, 0.1, 0.12, 0.4, "#7b5ea0", 10);
  for (let i = 0; i < 5; i++) { b.cylinder(g, -0.9 + i * 0.028, 1.12, 0.02 + (i % 2) * 0.03, 0.007, 0.3, "#e6d2a8"); b.soft(g, -0.9 + i * 0.028, 1.24, 0.02 + (i % 2) * 0.03, 0.04, 0.08, 0.01, i % 2 ? "#d9483b" : "#5f93b0", 0.004); }
  const bow = b.hoop(g, 0.7, 0.98, 0.02, 0.34, 0.022, "#b4562f"); bow.scale.x = 0.36;
  b.sphere(g, 0.15, 0.73, 0.05, 0.075, "#e0503f");
  // Al fondo: diana, tronco colgado y molinillo.
  const far = -4.6;
  for (const [r, c] of [[0.5, "#fff6e4"], [0.38, "#5f93b0"], [0.25, "#d9483b"], [0.11, "#f0c668"]] as const) b.cylinder(g, -1.7, 1.05, far + (0.5 - r) * 0.12, r, 0.05, c).rotation.x = Math.PI / 2;
  for (const s of [-1, 1]) b.taper(g, -1.7 + s * 0.3, 0.5, far - 0.08, 0.04, 0.035, 1.1, "#8a6242", 6).rotation.z = s * 0.25;
  for (const s of [-1, 1]) b.taper(g, s * 0.7, 1.0, far - 0.4, 0.05, 0.04, 2, "#7a5638", 7);
  b.cylinder(g, 0, 1.96, far - 0.4, 0.04, 1.6, "#8a6242").rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) b.cylinder(g, s * 0.13, 1.65, far - 0.4, 0.008, 0.6, "#e6d2a8");
  b.cylinder(g, 0, 1.2, far - 0.38, 0.27, 0.1, "#7d5a3b").rotation.x = Math.PI / 2; b.cylinder(g, 0, 1.2, far - 0.32, 0.22, 0.03, "#e0c08c").rotation.x = Math.PI / 2;
  b.taper(g, 1.8, 0.7, far, 0.05, 0.04, 1.4, "#8a6242", 7);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; const vane = b.gable(g, 1.8 + Math.cos(a) * 0.05, 1.42 + Math.sin(a) * 0.05, far + 0.06, 0.26, 0.46, 0.03, PETALS[i]); vane.rotation.z = a - Math.PI / 2; }
};

const snailtrack: Build = (b, g, f) => {
  const lanes = 4;
  b.soft(g, 0, 0.05, 0, f.w, 0.05, f.d, "#b99a66", 0.02);
  for (let i = 0; i <= lanes; i++) b.box(g, 0, 0.085, -f.d / 2 + 0.05 + i * (f.d - 0.1) / lanes, f.w, 0.03, 0.035, "#fff3da", false);
  for (let i = 0; i < lanes; i++) for (let k = 0; k < 2; k++) b.box(g, f.w / 2 - 0.3 + k * 0.11, 0.08, -f.d / 2 + 0.05 + (i + 0.25 + k * 0.5) * (f.d - 0.1) / lanes, 0.11, 0.012, (f.d - 0.1) / lanes / 2, "#3a2c21", false);
  for (const s of [-1, 1]) b.taper(g, f.w / 2 - 0.24, 0.45, s * f.d / 2, 0.03, 0.03, 0.9, "#8a6242", 6);
  b.soft(g, f.w / 2 - 0.24, 0.92, 0, 0.05, 0.2, f.d + 0.1, "#e8743b", 0.02);
  for (let i = 0; i < 3; i++) {
    const [x, z] = [-f.w / 2 + 0.35 + i * 0.32, -f.d / 2 + 0.05 + (i + 0.5) * (f.d - 0.1) / lanes];
    b.sphere(g, x, 0.13, z, 0.05, "#e8cfa2", 0.7).scale.x = 0.26;
    b.sphere(g, x - 0.02, 0.19, z, 0.08, ["#d98a6b", "#7b8fd0", "#8fb56b"][i]);
    b.hoop(g, x - 0.02, 0.19, z + 0.07, 0.04, 0.012, "#7a4a34");
  }
};

const birdhouse: Build = (b, g) => {
  b.taper(g, 0, 0.8, 0, 0.07, 0.055, 1.6, "#7a5638", 8);
  b.soft(g, 0, 1.75, 0, 0.44, 0.44, 0.4, "#e2806a", 0.03);
  for (const s of [-1, 1]) { const roof = b.soft(g, s * 0.17, 2.05, 0, 0.5, 0.06, 0.54, "#5f8a82", 0.02); roof.rotation.z = -s * 0.72; }
  b.cylinder(g, 0, 1.78, 0.2, 0.085, 0.03, "#3a2a20").rotation.x = Math.PI / 2;
  b.cylinder(g, 0, 1.62, 0.27, 0.014, 0.16, "#a87a4b").rotation.x = Math.PI / 2;
  b.sphere(g, 0.03, 1.72, 0.3, 0.06, "#5f8fc0"); b.sphere(g, 0.03, 1.8, 0.33, 0.045, "#5f8fc0"); b.taper(g, 0.03, 1.795, 0.385, 0.014, 0.002, 0.04, "#f0a23c", 6).rotation.x = Math.PI / 2;
  b.taper(g, 0.5, 0.45, 0.1, 0.03, 0.03, 0.9, "#8a6242", 6);
  b.taper(g, 0.5, 0.93, 0.1, 0.1, 0.22, 0.09, "#c3cad0", 14); b.cylinder(g, 0.5, 0.965, 0.1, 0.19, 0.012, "#a9dbe2");
  for (let i = 0; i < 5; i++) blossom(b, g, Math.cos(i * 1.3) * 0.32, 0.16, Math.sin(i * 1.3) * 0.3, 0.075, PETALS[i], -0.8);
};

const hive: Build = (b, g) => {
  for (const [x, z] of [[-0.24, -0.18], [0.24, -0.18], [-0.24, 0.18], [0.24, 0.18]]) b.taper(g, x, 0.18, z, 0.035, 0.03, 0.36, "#7a5638", 6);
  b.soft(g, 0, 0.38, 0, 0.74, 0.07, 0.62, "#a87a4b", 0.02);
  for (let i = 0; i < 5; i++) b.taper(g, 0, 0.49 + i * 0.135, 0, [0.3, 0.32, 0.29, 0.22, 0.12][i], [0.32, 0.29, 0.22, 0.12, 0.03][i], 0.145, i % 2 ? "#e0a93f" : "#edbf5c", 16);
  b.cylinder(g, 0, 0.5, 0.29, 0.06, 0.04, "#4a3324").rotation.x = Math.PI / 2;
  for (let i = 0; i < 11; i++) { const a = i * 0.57; blossom(b, g, Math.cos(a) * 0.72, 0.18 + (i % 3) * 0.06, Math.sin(a) * 0.6, 0.1, PETALS[i % 6], -0.8); b.cylinder(g, Math.cos(a) * 0.72, 0.1, Math.sin(a) * 0.6, 0.009, 0.2, "#5f8f49"); }
};

const plot: Build = (b, g, f) => {
  // Bancal de tablas con la tierra peinada y su banderín.
  for (const s of [-1, 1]) { b.soft(g, 0, 0.12, s * (f.d / 2 - 0.05), f.w, 0.24, 0.09, "#a87a4b", 0.025); b.soft(g, s * (f.w / 2 - 0.05), 0.12, 0, 0.09, 0.24, f.d, "#8a6242", 0.025); }
  b.box(g, 0, 0.1, 0, f.w - 0.16, 0.2, f.d - 0.16, "#5b4231");
  for (let i = 0; i < 4; i++) b.soft(g, 0, 0.205, (i - 1.5) * (f.d - 0.3) / 4, f.w - 0.24, 0.035, 0.07, "#6d5040", 0.015);
  plotSign(b, g, f.variant, -f.w / 2 + 0.02, -f.d / 2 - 0.04);
};

const tools: Build = (b, g, f) => {
  // Tocón con la herramienta encima: semillas, pala, regadera o cesta.
  b.taper(g, 0, 0.16, 0, 0.3, 0.26, 0.32, "#8c6846", 12);
  b.cylinder(g, 0, 0.325, 0, 0.25, 0.015, "#e0c08c");
  if (f.variant === 0) {
    b.soft(g, 0, 0.4, 0, 0.44, 0.13, 0.3, "#c99a5e", 0.02);
    ["#ef7f9c", "#fffaf0", "#f7c64f"].forEach((c, i) => { b.soft(g, -0.13 + i * 0.13, 0.5, 0, 0.1, 0.17, 0.03, "#fff6e4", 0.01); b.sphere(g, -0.13 + i * 0.13, 0.51, 0.02, 0.03, c).scale.z = 0.01; });
  } else if (f.variant === 1) {
    const stick = b.cylinder(g, 0.05, 0.72, 0, 0.022, 0.8, "#c99a5e"); stick.rotation.z = 0.12;
    b.soft(g, 0.095, 0.36, 0, 0.17, 0.2, 0.03, "#8d99a3", 0.05).rotation.z = 0.12; b.soft(g, 0.0, 1.12, 0, 0.16, 0.05, 0.05, "#d9483b", 0.02).rotation.z = 0.12;
  } else if (f.variant === 2) {
    b.taper(g, 0, 0.45, 0, 0.13, 0.115, 0.24, "#5f9cb5", 14); b.hoop(g, -0.13, 0.48, 0, 0.09, 0.016, "#3f7a94");
    const spout = b.taper(g, 0.2, 0.5, 0, 0.026, 0.02, 0.27, "#5f9cb5", 8); spout.rotation.z = -0.85; b.taper(g, 0.31, 0.6, 0, 0.02, 0.06, 0.05, "#c3cad0", 10).rotation.z = -0.85;
  } else {
    b.taper(g, 0, 0.42, 0, 0.17, 0.22, 0.18, "#c9945a", 14); b.hoop(g, 0, 0.5, 0, 0.2, 0.017, "#a06f3f", Math.PI); b.hoop(g, 0, 0.44, 0, 0.205, 0.013, "#a06f3f").rotation.x = Math.PI / 2;
  }
};

/** Mesa de tres gradas donde Flora coloca las tallas. */
export const ALTAR = { w: 3.5, d: 1.15, steps: [{ y: 0.86, z: -0.36, count: 7 }, { y: 0.7, z: 0, count: 6 }, { y: 0.54, z: 0.36, count: 6 }] };
/** Sitio de la talla `slot` sobre la mesa, relativo a su centro. */
export function altarSlot(slot: number) {
  // Las tres primeras, delante y al centro; luego se llenan las gradas de atrás.
  const order = [[2, 2], [2, 3], [1, 2], [1, 3], [2, 1], [2, 4], [0, 3], [0, 2], [0, 4], [1, 1], [1, 4], [2, 0], [2, 5], [0, 1], [0, 5], [1, 0], [1, 5], [0, 0], [0, 6]];
  const [row, col] = order[slot];
  const { y, z, count } = ALTAR.steps[row];
  return { x: (col - (count - 1) / 2) * (ALTAR.w - 0.5) / (count - 1), y, z };
}
const altar: Build = (b, g, f) => {
  for (const { y, z } of ALTAR.steps) {
    b.soft(g, 0, y / 2, z, f.w, y - 0.03, 0.36, "#a87a4b", 0.02);
    b.soft(g, 0, y - 0.02, z, f.w + 0.06, 0.04, 0.38, "#fdf3e6", 0.015);
    for (let i = 0; i < 9; i++) b.sphere(g, (i - 4) * f.w / 9, y - 0.07, z + 0.19, 0.05, i % 2 ? "#f7d3d8" : "#fdf3e6", 0.7).scale.z = 0.02;
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) blossom(b, g, s * (f.w / 2 + 0.03), 0.22 + i * 0.18, 0.3 - i * 0.16, 0.09, PETALS[(i + (s > 0 ? 2 : 0)) % 6]);
};

export const TRAIL_FURNITURE: Partial<Record<FurnitureKind, Build>> = { blanket, court, quilt, gallery, snailtrack, birdhouse, hive, plot, tools, altar };

/** La carpa de Flora: lona rosada que casi no se ve bajo las flores. */
export function buildFloralTent(b: Builder, g: THREE.Object3D, f: FurnitureDef, roll: (salt: number) => number) {
  const half = f.w / 2;
  const slope = Math.hypot(half, f.h);
  const angle = Math.atan2(f.h, half);
  const [nx, ny] = [f.h / slope, half / slope];
  for (const side of [-1, 1]) {
    b.box(g, side * half * 0.5, f.h * 0.5, 0, slope, 0.07, f.d, side > 0 ? "#f7d3d8" : "#eab9c4").rotation.z = -side * angle;
    // Hiedra y flores repartidas por toda la lona, con hueco para que respire.
    for (let i = 0; i < 46; i++) {
      const k = 0.06 + roll(i * 3 + side) * 0.9;
      const z = (roll(i * 3 + 1 + side) - 0.5) * f.d * 0.96;
      const x = side * (half * (1 - k) + nx * 0.06);
      const y = f.h * k + ny * 0.06;
      if (i % 3 === 0) { const leaf = b.sphere(g, x, y, z, 0.13, i % 2 ? "#7ba352" : "#93b45f", 0.4); leaf.rotation.z = -side * angle; continue; }
      const flower = blossom(b, g, x, y, z, 0.1 + roll(i + 9) * 0.06, PETALS[Math.floor(roll(i * 7 + side) * 6)]);
      flower.rotation.set(0, side * Math.PI / 2, 0);
      flower.rotateX(-side * 0 - (Math.PI / 2 - angle) * 0.9);
    }
  }
  b.cylinder(g, 0, f.h + 0.02, 0, 0.06, f.d + 0.3, "#8a6242").rotation.x = Math.PI / 2;
  b.gable(g, 0, 0, f.d / 2, f.w, f.h, 0.08, "#fbe3e4");
  b.gable(g, 0, 0, -f.d / 2, f.w, f.h, 0.08, "#eab9c4");
  b.gable(g, 0, 0.02, f.d / 2 + 0.03, f.w * 0.44, f.h * 0.74, 0.06, "#4a2f34");
  b.gable(g, 0, 0.02, f.d / 2 + 0.05, f.w * 0.26, f.h * 0.42, 0.06, "#f2b46a");
  // Guirnalda que sigue el triángulo de la entrada, por fuera y por dentro.
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 9; i++) { const k = i / 9; blossom(b, g, side * half * (1 - k), f.h * k + 0.05, f.d / 2 + 0.12, 0.15 - k * 0.02, PETALS[(i + (side > 0 ? 3 : 0)) % 6]); }
    for (let i = 0; i < 6; i++) { const k = i / 5; blossom(b, g, side * f.w * 0.235 * (1 - k), f.h * 0.76 * k + 0.05, f.d / 2 + 0.12, 0.085, PETALS[(i * 2 + 1) % 6]); }
    // Macetas a los lados y farolillo.
    b.taper(g, side * half * 0.78, 0.17, f.d / 2 + 0.5, 0.15, 0.21, 0.34, "#c9703f", 14);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; b.cylinder(g, side * half * 0.78 + Math.cos(a) * 0.1, 0.45, f.d / 2 + 0.5 + Math.sin(a) * 0.1, 0.01, 0.3, "#5f8f49"); blossom(b, g, side * half * 0.78 + Math.cos(a) * 0.15, 0.6 + (i % 2) * 0.09, f.d / 2 + 0.5 + Math.sin(a) * 0.14, 0.095, PETALS[(i + 1) % 6], -0.5); }
  }
  blossom(b, g, 0, f.h + 0.14, f.d / 2 + 0.16, 0.26, "#f08a8a");
  b.taper(g, 0, 0.03, f.d / 2 + 0.45, 0.46, 0.46, 0.03, "#fdf3e6", 18).scale.z = 0.65;
  for (let i = 0; i < 9; i++) { const a = i * 0.7; b.sphere(g, Math.cos(a) * 0.38, 0.05, f.d / 2 + 0.45 + Math.sin(a) * 0.24, 0.05, PETALS[i % 6], 0.4); }
}

/** Tronco tallado para sentarse: asiento alisado, espirales y aros grabados. */
export function buildCarvedLog(b: Builder, g: THREE.Object3D, f: FurnitureDef) {
  const r = f.d / 2;
  b.cylinder(g, 0, r, 0, r, f.w, "#9b6f45").rotation.z = Math.PI / 2;
  b.soft(g, 0, r * 1.86, 0, f.w * 0.94, 0.09, f.d * 0.86, "#d3a26c", 0.035);
  for (const s of [-1, 1]) {
    b.cylinder(g, s * (f.w / 2 + 0.005), r, 0, r * 0.9, 0.03, "#e6c894").rotation.z = Math.PI / 2;
    for (const k of [0.62, 0.3]) b.hoop(g, s * (f.w / 2 + 0.025), r, 0, r * k, 0.02, "#8a5a38").rotation.y = Math.PI / 2;
    b.soft(g, s * f.w * 0.36, 0.05, 0, 0.16, 0.12, f.d * 1.08, "#7a5638", 0.03);
    // Aros del Halo grabados en los dos costados.
    for (let i = 0; i < 4; i++) { const ring = b.hoop(g, (i - 1.5) * f.w * 0.21, r * 0.95, s * (r + 0.004), 0.09, 0.016, i % 2 ? "#f0c668" : "#6b452b"); ring.scale.z = 0.6; }
  }
}
