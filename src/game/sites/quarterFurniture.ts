import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

/** Los muebles de los barrios nuevos: planta de reciclaje, planta de agua, puerto, autos bajitos y faroles. */
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const [CREAM, DARK, STEEL, WOOD, RED, GOLD] = ["#fff8ea", "#34363f", "#a9b2b8", "#b98254", "#c93a2f", "#f2c14e"];
const Q = Math.PI / 2;
/** Azul papel, amarillo plástico, verde vidrio, gris metal, café orgánico. */
const BIN = ["#3f78b8", "#e9b92e", "#4f9a56", "#8d969c", "#8f6038"];
const TOY = ["#f7b6c8", "#bfe3dc", "#ffe08a", "#c7b2ec", "#f2a56a", "#a9d8ea"];

const recyclebins: Build = (b, g, f) => {
  const n = 5, step = f.w / n;
  b.soft(g, 0, 0.05, 0, f.w + 0.2, 0.1, f.d + 0.2, "#cfc7b4", 0.04);
  BIN.forEach((c, i) => {
    const x = (i - (n - 1) / 2) * step, w = step * 0.84;
    b.soft(g, x, 0.6, 0, w, 1, f.d * 0.84, c, 0.09); b.soft(g, x, 1.16, -0.03, w + 0.06, 0.16, f.d * 0.9, c, 0.06).rotation.x = 0.07;
    b.box(g, x, 1.02, f.d * 0.43, w * 0.66, 0.14, 0.02, DARK, false); b.soft(g, x, 0.62, f.d * 0.43, w * 0.5, 0.34, 0.03, CREAM, 0.02);
    // Un dibujo por color, para leerlo sin letras.
    const z = f.d * 0.45;
    if (i === 0) for (const k of [-0.07, 0, 0.07]) b.box(g, x, 0.62 + k, z, w * 0.3, 0.03, 0.02, c, false);
    else if (i === 1 || i === 2) { b.box(g, x, 0.59, z, 0.11, 0.2, 0.02, c, false); b.box(g, x, 0.72, z, 0.05, 0.08, 0.02, c, false); }
    else if (i === 3) b.box(g, x, 0.62, z, 0.15, 0.22, 0.02, c, false); else b.sphere(g, x, 0.62, z, 0.09, c).scale.z *= 0.3;
  });
};
const bale: Build = (b, g, f) => {
  const [c, s] = [["#c99a63", "#b5864f"], ["#a9d8ea", "#e9b92e"], ["#c4ccd2", "#d9503f"]][f.variant % 3];
  b.soft(g, 0, f.h / 2, 0, f.w, f.h, f.d, c, 0.08);
  for (let i = 0; i < 9; i++) b.box(g, ((i * 0.37) % 0.84 - 0.42) * f.w, f.h * (0.18 + (i * 0.29) % 0.68), f.d / 2 + 0.005, f.w * 0.17, f.h * 0.12, 0.03, i % 2 ? s : CREAM, false).rotation.z = (i % 5 - 2) * 0.2;
  for (const k of [-0.28, 0, 0.28]) { b.box(g, k * f.w, f.h / 2, 0, 0.04, f.h + 0.02, f.d + 0.05, DARK, false); }
};
const conveyor: Build = (b, g, f) => {
  const { w, d } = f;
  for (const x of [-0.42, 0, 0.42]) for (const s of [-1, 1]) b.soft(g, x * w, 0.36, s * d * 0.32, 0.12, 0.72, 0.12, STEEL, 0.03);
  b.soft(g, 0, 0.8, 0, w, 0.12, d * 0.62, DARK, 0.05); for (const s of [-1, 1]) { b.soft(g, 0, 0.84, s * d * 0.38, w, 0.2, 0.1, GOLD, 0.03); b.cylinder(g, s * w * 0.49, 0.78, 0, 0.12, d * 0.66, STEEL).rotation.x = Q; }
  for (let i = 0; i < 14; i++) b.box(g, (i / 13 - 0.5) * w * 0.94, 0.865, 0, 0.03, 0.01, d * 0.6, "#565a66", false);
  for (let i = 0; i < 7; i++) { const x = (i / 6 - 0.5) * w * 0.84, z = Math.sin(i * 2.3) * d * 0.16; if (i % 3 === 0) b.soft(g, x, 0.98, z, 0.34, 0.24, 0.26, "#c99a63", 0.03).rotation.y = i; else if (i % 3 === 1) { b.cylinder(g, x, 0.95, z, 0.08, 0.3, "#a9d8ea").rotation.z = Q; b.cylinder(g, x + 0.18, 0.95, z, 0.035, 0.08, BIN[1]).rotation.z = Q; } else b.cylinder(g, x, 0.98, z, 0.08, 0.22, RED); }
};
const baler: Build = (b, g, f) => {
  const { w, d, h } = f;
  b.soft(g, 0, 0.12, 0, w, 0.24, d, DARK, 0.05); for (const s of [-1, 1]) b.soft(g, s * w * 0.42, h * 0.5, 0, w * 0.16, h, d * 0.8, "#4f9a56", 0.07);
  b.soft(g, 0, h * 0.94, 0, w, h * 0.2, d * 0.86, "#4f9a56", 0.08); b.cylinder(g, 0, h * 0.72, 0, 0.12, h * 0.34, STEEL); b.soft(g, 0, h * 0.54, 0, w * 0.64, 0.14, d * 0.74, STEEL, 0.03); b.soft(g, 0, h * 0.28, 0, w * 0.62, h * 0.34, d * 0.7, "#c99a63", 0.05);
  for (let i = 0; i < 6; i++) b.box(g, (i - 2.5) * w * 0.15, h * 0.94, d * 0.435, w * 0.08, h * 0.1, 0.02, i % 2 ? DARK : GOLD, false).rotation.z = 0.5;
  b.sphere(g, w * 0.42, h * 0.62, d * 0.42, 0.1, RED);
};
/** Decantador: el agua reposa y un brazo larguísimo la barre sin apuro. */
const settler: Build = (b, g, f) => {
  const r = f.w / 2, y = f.h * 0.56;
  b.cylinder(g, 0, y / 2, 0, r, y, "#c4c9c6"); b.cylinder(g, 0, y + 0.005, 0, r * 0.9, 0.03, f.variant % 2 ? "#7cc4de" : "#8fb8a4"); b.hoop(g, 0, y + 0.02, 0, r * 0.95, 0.07, "#e2e5e0").rotation.x = Q; b.hoop(g, 0, y + 0.03, 0, r * 0.62, 0.02, "#d8f0f6").rotation.x = Q;
  b.cylinder(g, 0, y + 0.2, 0, 0.2, 0.44, STEEL);
  const flat = new THREE.Group(), arm = new THREE.Group(); flat.position.y = y + 0.34; flat.rotation.x = -Q; arm.userData.spin = 0.16; flat.add(arm); g.add(flat);
  b.soft(arm, 0, 0, 0, r * 1.8, 0.16, 0.06, GOLD, 0.02); for (let i = 0; i < 6; i++) b.box(arm, (i - 2.5) * r * 0.32, 0, -0.16, 0.05, 0.12, 0.26, STEEL, false);
  for (const s of [-1, 1]) b.cylinder(g, s * r * 0.94, y + 0.26, 0, 0.03, 0.5, STEEL);
};
const fishstall: Build = (b, g, f) => {
  const { w, d, h } = f, tone = f.variant % 2 ? "#e2574a" : "#2f8fb0";
  b.soft(g, 0, 0.36, 0, w, 0.72, d * 0.8, "#dfeef2", 0.07); b.soft(g, 0, 0.8, 0.04, w, 0.16, d * 0.9, "#f4fbff", 0.05).rotation.x = 0.08;
  for (let i = 0; i < 26; i++) b.sphere(g, ((i * 0.171) % 1 - 0.5) * w * 0.92, 0.9, ((i * 0.37) % 1 - 0.5) * d * 0.7, 0.05, "#ffffff", 0.7);
  for (let i = 0; i < 6; i++) { const x = (i - 2.5) * w * 0.155, c = i % 3 === 2 ? "#e8876a" : i % 2 ? "#8fa9b8" : "#b4c4cc"; const body = b.sphere(g, x, 0.97, 0, 0.11, c, 0.6); body.scale.z *= 2.5; b.taper(g, x, 0.97, -0.32, 0.12, 0.02, 0.16, c, 4).rotation.x = -Q; b.sphere(g, x + 0.06, 1.01, 0.18, 0.022, DARK); }
  for (const s of [-1, 1]) b.cylinder(g, s * w * 0.47, h * 0.5, -d * 0.36, 0.045, h, WOOD);
  const n = 8; for (let i = 0; i < n; i++) b.box(g, (i - (n - 1) / 2) * w / n, h, 0.06, w / n, 0.06, d, i % 2 ? CREAM : tone).rotation.x = 0.2;
};
const container: Build = (b, g, f) => {
  const { w, d, h } = f, c = ["#c9563f", "#2f7f9a", "#e0a53a", "#5f8f5a"][f.variant % 4];
  b.soft(g, 0, h / 2, 0, w, h, d, c, 0.05); const n = Math.round(w / 0.3);
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) b.box(g, (i - (n - 1) / 2) * w * 0.94 / n, h / 2, s * (d / 2 + 0.02), 0.09, h * 0.84, 0.05, c, false);
  for (const y of [0.05, h - 0.05]) for (const s of [-1, 1]) b.box(g, 0, y, s * (d / 2 + 0.02), w + 0.04, 0.1, 0.08, DARK, false);
  for (const s of [-1, 1]) { b.box(g, w / 2 + 0.02, h / 2, s * d * 0.24, 0.04, h * 0.86, d * 0.44, c, false); for (const k of [0.12, 0.34]) b.cylinder(g, w / 2 + 0.07, h / 2, s * d * k, 0.025, h * 0.82, STEEL); }
  b.soft(g, -w * 0.28, h * 0.66, d / 2 + 0.06, w * 0.24, h * 0.24, 0.02, CREAM, 0.02);
};
const portcrane: Build = (b, g, f) => {
  const { w, d, h } = f, c = "#e0953a", top = h * 0.72;
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.soft(g, x * w * 0.44, top / 2, z * d * 0.42, 0.34, top, 0.34, c, 0.05); b.cylinder(g, x * w * 0.44, 0.22, z * d * 0.42, 0.24, 0.3, DARK).rotation.x = Q; }
  for (const x of [-1, 1]) { b.soft(g, x * w * 0.44, top * 0.5, 0, 0.2, 0.2, d * 0.84, c, 0.04); b.soft(g, x * w * 0.44, top, 0, 0.3, 0.3, d * 2.1, c, 0.05).position.z -= d * 0.4; }
  b.soft(g, 0, top, d * 0.42, w, 0.3, 0.3, c, 0.05); b.soft(g, 0, top, -d * 0.42, w, 0.3, 0.3, c, 0.05); b.soft(g, 0, top + 0.2, -d * 1.3, w, 0.2, 0.24, c, 0.04);
  b.soft(g, w * 0.44, top - 0.68, d * 0.05, 1, 1.1, 1.1, CREAM, 0.1); b.box(g, w * 0.44, top - 0.6, d * 0.05 - 0.56, 0.78, 0.56, 0.02, "#8fd0e2", false); b.box(g, w * 0.44 + 0.51, top - 0.6, d * 0.05, 0.02, 0.5, 0.8, "#8fd0e2", false);
  b.cylinder(g, 0, h * 0.86, d * 0.1, 0.12, h * 0.28, c); b.sphere(g, 0, h, d * 0.1, 0.16, RED);
  // El carro y su contenedor colgado, que se mece apenas.
  const hang = new THREE.Group(); hang.position.set(0, top - 0.1, -d * 0.92); Object.assign(hang.userData, { sway: 0.035, phase: 1, axis: "z" }); g.add(hang);
  b.soft(hang, 0, 0.06, 0, 0.9, 0.24, 0.8, DARK, 0.04); for (const x of [-0.5, 0.5]) for (const z of [-0.3, 0.3]) b.cylinder(hang, x, -h * 0.13, z, 0.035, h * 0.26, DARK); b.soft(hang, 0, -h * 0.33, 0, 2.2, 1, 1, "#2f7f9a", 0.05); for (let i = 0; i < 7; i++) b.box(hang, (i - 3) * 0.3, -h * 0.33, 0.52, 0.08, 0.84, 0.04, "#2f7f9a", false);
};
/** Lancha de pesca, meciéndose en su sitio. */
const trawler: Build = (b, g, f) => {
  const { w, d } = f, c = ["#e2574a", "#2f8fb0", "#e9b92e"][f.variant % 3], boat = new THREE.Group(); Object.assign(boat.userData, { sway: 0.045, phase: f.variant * 1.7, axis: "z" }); g.add(boat); b.cylinder(g, 0, 0.1, 0, d * 0.62, 0.03, "#d9f1f6").scale.x *= w / d * 0.9;
  b.soft(boat, -w * 0.05, 0.36, 0, w * 0.78, 0.66, d * 0.86, c, 0.16); const bow = b.taper(boat, w * 0.4, 0.4, 0, d * 0.2, d * 0.43, 0.6, c, 12); bow.scale.x *= 1.3; b.soft(boat, -w * 0.02, 0.72, 0, w * 0.86, 0.12, d * 0.9, CREAM, 0.05); b.soft(boat, -w * 0.04, 0.75, 0, w * 0.74, 0.1, d * 0.7, WOOD, 0.03);
  b.soft(boat, -w * 0.18, 1.2, 0, w * 0.26, 0.9, d * 0.56, CREAM, 0.08); b.soft(boat, -w * 0.18, 1.7, 0, w * 0.32, 0.12, d * 0.66, c, 0.05); b.box(boat, -w * 0.045, 1.32, 0, 0.02, 0.36, d * 0.42, "#8fd0e2", false); b.box(boat, -w * 0.18, 1.32, d * 0.285, w * 0.16, 0.34, 0.02, "#8fd0e2", false);
  b.cylinder(boat, w * 0.12, 1.6, 0, 0.045, 1.8, WOOD); b.tube(boat, [[w * 0.12, 2.4, 0], [w * 0.34, 1.5, 0], [w * 0.46, 0.8, 0]], 0.015, DARK); b.soft(boat, w * 0.12 + 0.2, 2.36, 0, 0.36, 0.22, 0.02, RED, 0.02);
  for (const [x, z] of [[0.2, 0.18], [0.28, -0.16]] as const) b.sphere(boat, x * w, 0.86, z * d, 0.17, x > 0.25 ? "#e8743b" : "#6fae8a", 0.7); for (const s of [-1, 1]) b.hoop(boat, w * 0.05, 0.5, s * d * 0.46, 0.14, 0.05, DARK);
};
const cargoship: Build = (b, g, f) => {
  const { w, d } = f;
  b.soft(g, 0, 0.7, 0, w * 0.94, 1.5, d, "#2f4f6f", 0.2); b.soft(g, 0, 0.16, 0, w * 0.93, 0.5, d * 0.98, "#b8402e", 0.12); const bow = b.taper(g, w * 0.46, 0.76, 0, d * 0.28, d * 0.5, 1.42, "#2f4f6f", 12); bow.scale.x *= 1.3; b.soft(g, 0, 1.5, 0, w * 0.95, 0.12, d * 0.96, "#d9c9a4", 0.05);
  for (let i = 0; i < 4; i++) for (let k = 0; k < 2; k++) for (let y = 0; y < (i + k) % 2 + 1; y++) b.soft(g, w * (-0.12 + i * 0.15), 2.05 + y * 0.96, (k - 0.5) * d * 0.44, w * 0.135, 0.92, d * 0.38, ["#c9563f", "#2f7f9a", "#e0a53a", "#5f8f5a", CREAM][(i * 2 + k + y * 3) % 5], 0.04);
  b.soft(g, -w * 0.37, 2.5, 0, w * 0.13, 2, d * 0.8, CREAM, 0.1); b.box(g, -w * 0.302, 3, 0, 0.03, 0.4, d * 0.66, "#8fd0e2", false); b.soft(g, -w * 0.37, 3.58, 0, w * 0.16, 0.2, d * 0.92, "#e2574a", 0.06); b.cylinder(g, -w * 0.41, 4.1, 0, 0.3, 1, "#e2574a"); b.cylinder(g, -w * 0.41, 4.5, 0, 0.31, 0.2, DARK);
  for (let i = 0; i < 5; i++) b.sphere(g, w * (-0.3 + i * 0.13), 0.96, d * 0.5, 0.11, CREAM, 1).scale.z *= 0.3;
};
const pier: Build = (b, g, f) => {
  const { w, d } = f, n = Math.round(d / 0.42);
  for (let i = 0; i < n; i++) b.soft(g, 0, 0.62, (i - (n - 1) / 2) * d / n, w, 0.1, d / n * 0.86, i % 3 ? "#b98a5c" : "#a87a4e", 0.02);
  for (let i = 0; i <= 4; i++) for (const s of [-1, 1]) { b.cylinder(g, s * w * 0.48, 0.5, (i / 4 - 0.5) * d * 0.96, 0.12, 1.5, "#8a6240"); b.cylinder(g, s * w * 0.48, 1.26, (i / 4 - 0.5) * d * 0.96, 0.14, 0.08, CREAM); }
  for (const s of [-1, 1]) b.tube(g, Array.from({ length: 17 }, (_, i): [number, number, number] => [s * w * 0.48, 1.16 - Math.abs(Math.sin(i / 16 * Math.PI * 4)) * 0.2, (i / 16 - 0.5) * d * 0.96]), 0.03, "#e6ca8c");
};
const tunedcar: Build = (b, g, f) => {
  const { w, d } = f, [paint, glow] = [["#7a2fc0", "#5ff0e0"], ["#e8b52a", "#ff5fa8"], ["#1f8f9a", "#ffd24a"], ["#d9342f", "#6fc8ff"], ["#2f3440", "#9aff6a"], ["#f07aa8", "#8a7aff"]][f.variant % 6];
  // Luz de abajo, carrocería pegada al suelo y el capó abierto para presumir.
  b.box(g, 0, 0.03, 0, w * 0.98, 0.02, d * 1.16, glow, false); b.soft(g, 0, 0.34, 0, w, 0.4, d * 0.96, paint, 0.15); b.soft(g, 0, 0.18, 0, w * 1.02, 0.14, d, DARK, 0.05);
  b.soft(g, -w * 0.08, 0.68, 0, w * 0.48, 0.34, d * 0.8, "#1f2a33", 0.14); b.soft(g, -w * 0.1, 0.84, 0, w * 0.36, 0.08, d * 0.74, paint, 0.04);
  const hood = b.soft(g, w * 0.26, 0.78, 0, w * 0.3, 0.05, d * 0.78, paint, 0.03); if (f.variant % 2 === 0) hood.rotation.z = 0.9; else hood.position.y = 0.56;
  if (f.variant % 2 === 0) { b.soft(g, w * 0.32, 0.56, 0, w * 0.2, 0.14, d * 0.56, STEEL, 0.04); for (const z of [-0.2, 0, 0.2]) b.cylinder(g, w * 0.32, 0.66, z * d, 0.07, 0.1, glow); }
  for (const s of [-1, 1]) { b.soft(g, -w * 0.44, 0.76, s * d * 0.32, 0.06, 0.34, 0.06, DARK, 0.02); b.soft(g, w * 0.49, 0.4, s * d * 0.3, 0.08, 0.1, 0.3, CREAM, 0.03); b.soft(g, -w * 0.495, 0.42, s * d * 0.3, 0.06, 0.09, 0.34, RED, 0.02); b.cylinder(g, -w * 0.52, 0.2, s * d * 0.22, 0.07, 0.16, STEEL).rotation.z = Q; b.box(g, 0, 0.34, s * d * 0.485, w * 0.8, 0.07, 0.02, glow, false);
    for (const x of [-w * 0.31, w * 0.31]) { b.cylinder(g, x, 0.25, s * d * 0.45, 0.25, 0.2, DARK).rotation.x = Q; b.cylinder(g, x, 0.25, s * d * 0.45, 0.18, 0.22, STEEL).rotation.x = Q; b.cylinder(g, x, 0.25, s * d * 0.45, 0.06, 0.25, glow).rotation.x = Q; } }
  b.soft(g, -w * 0.46, 0.96, 0, 0.3, 0.05, d * 0.94, paint, 0.03);
};
const LAMP = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number) => { b.sphere(g, x, y, z, r, "#e04a34", 0.8); for (const s of [-1, 1]) b.cylinder(g, x, y + s * r * 0.76, z, r * 0.5, r * 0.2, GOLD); b.cylinder(g, x, y - r * 1.2, z, r * 0.1, r * 0.7, GOLD); };
const lantern: Build = (b, g, f) => {
  b.cylinder(g, 0, 0.08, 0, 0.26, 0.16, DARK); b.cylinder(g, 0, f.h * 0.5, 0, 0.05, f.h, "#8f2422"); b.soft(g, 0.16, f.h - 0.06, 0, 0.5, 0.07, 0.07, "#8f2422", 0.02);
  const hang = new THREE.Group(); hang.position.set(0.32, f.h - 0.1, 0); Object.assign(hang.userData, { sway: 0.07, phase: f.x + f.variant, axis: "z" }); g.add(hang); b.cylinder(hang, 0, -0.08, 0, 0.012, 0.16, DARK); LAMP(b, hang, 0, -0.4, 0, 0.27); LAMP(b, hang, 0, -0.9, 0, 0.18);
};
/** Pórtico de barrio chino: dos columnas, tejas y faroles. Se pasa por debajo. */
const paifang: Build = (b, g, f) => {
  const { w, h } = f;
  for (const s of [-1, 1]) { b.soft(g, s * w * 0.44, 0.24, 0, 0.7, 0.48, 0.7, "#cfc7b4", 0.08); b.cylinder(g, s * w * 0.44, h * 0.4, 0, 0.17, h * 0.8, "#b8302a"); }
  b.soft(g, 0, h * 0.66, 0, w * 0.96, 0.26, 0.26, "#2f7a5f", 0.05); b.soft(g, 0, h * 0.8, 0, w * 1.02, 0.34, 0.3, "#b8302a", 0.06); b.soft(g, 0, h * 0.8, 0.17, w * 0.3, 0.26, 0.04, GOLD, 0.04); for (let i = 0; i < 8; i++) b.box(g, (i - 3.5) * w * 0.115, h * 0.66, 0.14, 0.12, 0.12, 0.02, GOLD, false);
  for (const [y, ww] of [[0.9, 1.14], [1.03, 0.7]] as const) { b.taper(g, 0, h * y, 0, w * ww * 0.5, w * ww * 0.3, 0.3, "#2f7a5f", 4).scale.z *= 0.22; for (const s of [-1, 1]) b.soft(g, s * w * ww * 0.44, h * y, 0, w * 0.14, 0.09, 0.5, GOLD, 0.04).rotation.z = s * 0.5; }
  for (const x of [-0.26, 0.26]) { const hang = new THREE.Group(); hang.position.set(x * w, h * 0.62, 0); Object.assign(hang.userData, { sway: 0.08, phase: x * 9, axis: "z" }); g.add(hang); LAMP(b, hang, 0, -0.34, 0, 0.26); }
};
const plush = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, i: number) => {
  const c = TOY[i % TOY.length]; b.sphere(g, x, y + r * 0.8, z, r, c, 0.92); for (const s of [-1, 1]) { b.sphere(g, x + s * r * 0.56, y + r * (i % 2 ? 1.7 : 1.95), z, r * 0.3, c, i % 2 ? 1 : 2); b.sphere(g, x + s * r * 0.32, y + r * 0.92, z + r * 0.9, r * 0.1, DARK); b.sphere(g, x + s * r * 0.56, y + r * 0.68, z + r * 0.78, r * 0.14, "#f28a9a", 0.7); }
};
const plushwall: Build = (b, g, f) => {
  const { w, d, h } = f, rows = Math.max(2, Math.round(h / 0.68)), cols = Math.round(w / 0.52), trim = ["#e8647f", "#5fb8cf", "#f2b53a"][f.variant % 3];
  b.soft(g, 0, h / 2, -d * 0.42, w, h, 0.1, CREAM, 0.04); for (const s of [-1, 1]) b.soft(g, s * w * 0.49, h / 2, 0, 0.08, h, d, CREAM, 0.03); b.soft(g, 0, h + 0.05, 0, w + 0.1, 0.16, d + 0.06, trim, 0.05);
  for (let r = 0; r < rows; r++) { const y = 0.1 + r * (h - 0.14) / rows; b.soft(g, 0, y, 0, w * 0.97, 0.06, d * 0.94, CREAM, 0.02); for (let c = 0; c < cols; c++) plush(b, g, (c - (cols - 1) / 2) * w * 0.93 / cols, y + 0.03, 0.06, 0.17, c + r * 2 + f.variant * 3); }
};
const clawmachine: Build = (b, g, f) => {
  const { w, d, h } = f;
  b.soft(g, 0, h * 0.2, 0, w, h * 0.4, d, "#e8647f", 0.09); b.soft(g, 0, h * 0.95, 0, w, h * 0.13, d, "#e8647f", 0.08); for (const x of [-1, 1]) for (const z of [-1, 1]) b.soft(g, x * w * 0.46, h * 0.64, z * d * 0.46, 0.07, h * 0.5, 0.07, CREAM, 0.02);
  for (let i = 0; i < 7; i++) plush(b, g, Math.cos(i * 2.4) * w * 0.28, h * 0.4, Math.sin(i * 2.4) * d * 0.26, 0.15, i); b.cylinder(g, 0.1, h * 0.8, 0, 0.02, h * 0.2, STEEL); for (let i = 0; i < 3; i++) b.soft(g, 0.1 + Math.cos(i * 2.1) * 0.09, h * 0.67, Math.sin(i * 2.1) * 0.09, 0.03, 0.17, 0.03, STEEL, 0.01);
  b.soft(g, 0, h * 0.4, d * 0.55, w * 0.7, 0.08, 0.22, CREAM, 0.03); b.sphere(g, -w * 0.18, h * 0.48, d * 0.55, 0.06, RED); b.cylinder(g, w * 0.16, h * 0.43, d * 0.55, 0.06, 0.05, GOLD); b.box(g, w * 0.2, h * 0.17, d * 0.505, w * 0.34, h * 0.17, 0.02, DARK, false);
};
const foodtruck: Build = (b, g, f) => {
  const { w, d, h } = f, [c, t] = [["#e2574a", GOLD], ["#5fa84c", "#fff1c9"], ["#3f8fb8", "#f7b6c8"], ["#e8953a", "#5fb8cf"]][f.variant % 4], top = h * 0.86;
  b.soft(g, -w * 0.09, top * 0.56, 0, w * 0.8, top * 0.8, d, c, 0.12); b.soft(g, w * 0.4, top * 0.4, 0, w * 0.22, top * 0.5, d * 0.94, c, 0.14); b.soft(g, w * 0.42, top * 0.66, 0, 0.5, top * 0.22, d * 0.8, "#8fd0e2", 0.08); b.soft(g, -w * 0.09, top * 0.3, 0, w * 0.81, 0.12, d + 0.03, CREAM, 0.03);
  for (const x of [-w * 0.32, w * 0.3]) for (const s of [-1, 1]) { b.cylinder(g, x, 0.3, s * d * 0.46, 0.3, 0.2, DARK).rotation.x = Q; b.cylinder(g, x, 0.3, s * d * 0.46, 0.15, 0.22, STEEL).rotation.x = Q; }
  // Ventanilla encendida, mostrador y toldo a rayas.
  const x = -w * 0.12, front = d / 2; b.box(g, x, top * 0.64, front + 0.02, w * 0.5, top * 0.34, 0.03, "#ffe9b0", false); b.soft(g, x, top * 0.45, front + 0.16, w * 0.54, 0.08, 0.36, WOOD, 0.03);
  for (let i = 0; i < 5; i++) b.cylinder(g, x + (i - 2) * 0.3, top * 0.45 + 0.13, front + 0.18, 0.06, 0.18, [RED, GOLD, "#6fae5c", CREAM, "#e8743b"][i]); for (let i = 0; i < 8; i++) b.box(g, x + (i - 3.5) * w * 0.07, top * 0.86, front + 0.3, w * 0.07, 0.05, 0.66, i % 2 ? CREAM : t).rotation.x = 0.36;
  b.soft(g, w * 0.21, top * 0.62, front + 0.03, 0.44, 0.7, 0.04, DARK, 0.03); for (let i = 0; i < 4; i++) b.box(g, w * 0.21, top * 0.62 + 0.2 - i * 0.13, front + 0.06, 0.28 - (i % 2) * 0.08, 0.03, 0.01, CREAM, false);
  const y = top + 0.06; if (f.variant % 4 === 0) { b.soft(g, x, y + 0.24, 0, 1.3, 0.3, 0.34, "#e0a455", 0.15); b.soft(g, x, y + 0.36, 0, 1.44, 0.2, 0.2, "#b8402e", 0.1); }
  else if (f.variant % 4 === 1) { b.cylinder(g, x, y + 0.3, 0, 0.5, 0.18, "#f2d27a").rotation.x = Q; b.cylinder(g, x, y + 0.3, 0.02, 0.4, 0.22, "#6fae5c").rotation.x = Q; }
  else if (f.variant % 4 === 2) { b.taper(g, x, y + 0.3, 0, 0.06, 0.3, 0.6, "#e0a860"); b.sphere(g, x, y + 0.72, 0, 0.32, "#f7b6c8"); } else { b.taper(g, x, y + 0.26, 0, 0.28, 0.5, 0.42, CREAM); b.sphere(g, x, y + 0.46, 0, 0.42, "#f0cf7a", 0.4); }
  for (let i = 0; i < 9; i++) b.sphere(g, -w * 0.48 + i * w * 0.1, top + 0.02, front - 0.02, 0.05, i % 2 ? GOLD : CREAM);
};
export const QUARTER_FURNITURE: Partial<Record<FurnitureKind, Build>> = { recyclebins, bale, conveyor, baler, settler, fishstall, container, portcrane, trawler, cargoship, pier, tunedcar, lantern, paifang, plushwall, clawmachine, foodtruck };
