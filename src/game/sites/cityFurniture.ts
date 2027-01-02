import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

/** Muebles de los interiores del centro: colores planos, formas redondas y nada de textura. */
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const [CREAM, WOOD, DARK, STEEL, GLOW] = ["#fff6e4", "#b98254", "#3a3b44", "#b9c2c8", "#ffe2a0"];
const JOY = ["#e8745a", "#f2c14e", "#6fae5c", "#5fa3cf", "#9b7fc9", "#e58fb0"];

/** Seis colecciones: modista, verano, invierno, elegante, calle y uniformes. */
const RACKS = [["#e58fb0", "#f7c9d6", "#9b7fc9"], ["#f2c14e", "#5fb0c9", "#f28a5a"], ["#c9473a", "#e6eef0", "#4f7a5a"], ["#33343f", "#8a5fc0", "#f0e6d8"], ["#6fae5c", "#e8745a", "#4f6fae"], ["#2f3a4f", "#f2d43f", "#c9473a"]];
const clothesrack: Build = (b, g, f) => {
  const { w, h } = f, tones = RACKS[f.variant % 6];
  for (const s of [-1, 1]) { b.cylinder(g, s * w * 0.46, h / 2, 0, 0.035, h, WOOD); b.soft(g, s * w * 0.46, 0.05, 0, 0.1, 0.1, 0.6, WOOD, 0.03); }
  b.cylinder(g, 0, h, 0, 0.03, w, WOOD).rotation.z = Math.PI / 2;
  const n = Math.round(w / 0.3);
  for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w * 0.84 / n), c = tones[i % 3]; b.soft(g, x, h * 0.66, 0, 0.2, 0.62, 0.42, c, 0.07); b.soft(g, x, h * 0.82, 0, 0.17, 0.16, 0.62, c, 0.06); b.hoop(g, x, h - 0.04, 0, 0.05, 0.012, STEEL).rotation.y = Math.PI / 2; }
  for (let i = 0; i < 3; i++) b.soft(g, (i - 1) * w * 0.28, 0.16, 0, 0.36, 0.18, 0.44, tones[(i + 1) % 3], 0.06);
};
const mannequin: Build = (b, g, f) => {
  const { h } = f, [a, c, d] = RACKS[f.variant % 6];
  b.cylinder(g, 0, 0.05, 0, 0.32, 0.1, WOOD); b.cylinder(g, 0, h * 0.28, 0, 0.035, h * 0.5, STEEL);
  b.taper(g, 0, h * 0.44, 0, 0.22, 0.34, h * 0.3, c); b.soft(g, 0, h * 0.68, 0, 0.5, h * 0.3, 0.32, a, 0.12); b.sphere(g, 0, h * 0.93, 0, 0.2, "#f3dcc0", 1.05);
  for (const s of [-1, 1]) b.soft(g, s * 0.3, h * 0.66, 0, 0.13, h * 0.28, 0.16, a, 0.06).rotation.z = s * 0.16;
  b.soft(g, 0, h * 0.56, 0, 0.53, 0.08, 0.35, d, 0.03); if (f.variant === 5) { b.sphere(g, 0, h * 0.99, 0, 0.25, "#f0a52a", 0.75); b.cylinder(g, 0, h * 0.95, 0, 0.32, 0.03, "#d9831c"); }
};
/** ExtintoresXL: cada diseño, en su peana. */
const extrack: Build = (b, g, f) => {
  const { w, d, h } = f, n = Math.round(w / 0.56), skins = ["#d9402f", "#f2c14e", "#6fae5c", "#5fa3cf", "#e58fb0", "#9b7fc9"];
  b.soft(g, 0, h * 0.5, -d / 2 + 0.05, w, h, 0.1, "#ffe9d6", 0.04); for (const y of [0.16, h * 0.54]) b.soft(g, 0, y, 0, w, 0.1, d, WOOD, 0.03);
  for (const [r, y] of [[0, 0.21], [1, h * 0.54 + 0.05]] as const) for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w / n), c = skins[(i + r * 2 + f.variant) % 6];
    b.cylinder(g, x, y + 0.23, 0.02, 0.13, 0.42, c); b.sphere(g, x, y + 0.44, 0.02, 0.13, c, 0.7); b.cylinder(g, x, y + 0.56, 0.02, 0.04, 0.1, DARK); b.soft(g, x + 0.05, y + 0.62, 0.02, 0.2, 0.04, 0.06, DARK, 0.02);
    b.cylinder(g, x, y + 0.24, 0.02, 0.134, 0.13, CREAM); if ((i + r) % 2) b.sphere(g, x, y + 0.24, 0.14, 0.05, c, 1).scale.z *= 0.4; else b.box(g, x, y + 0.24, 0.155, 0.12, 0.03, 0.01, c, false);
  }
};
const bookwall: Build = (b, g, f) => {
  const { w, d, h } = f; const rows = Math.max(2, Math.round(h / 0.5));
  b.soft(g, 0, h / 2, -d * 0.4, w, h, 0.08, "#a8683f", 0.03); for (const s of [-1, 1]) b.soft(g, s * (w / 2 - 0.05), h / 2, 0, 0.1, h, d, WOOD, 0.03);
  for (let r = 0; r <= rows; r++) b.soft(g, 0, 0.05 + r * ((h - 0.08) / rows), 0, w, 0.07, d, WOOD, 0.02);
  for (let r = 0; r < rows; r++) { const y = 0.1 + r * ((h - 0.08) / rows); let x = -w / 2 + 0.2, k = r * 3 + f.variant; while (x < w / 2 - 0.3) { const t = 0.12 + (k * 7 % 5) * 0.025, tall = 0.26 + (k * 5 % 4) * 0.035; if (k % 9 === 8) { b.sphere(g, x + 0.1, y + 0.13, 0, 0.11, JOY[k % 6]); x += 0.3; } else { b.soft(g, x + t / 2, y + tall / 2, 0, t, tall, d * 0.62, JOY[k % 6], 0.015); x += t + 0.012; } k++; } }
};
const schooldesk: Build = (b, g, f) => {
  const { w, d, h } = f, c = JOY[f.variant % 6];
  b.soft(g, 0, h, -0.12, w, 0.07, d * 0.5, "#e6b47c", 0.03); for (const s of [-1, 1]) for (const k of [-1, 1]) b.cylinder(g, s * w * 0.42, h / 2, -0.12 + k * d * 0.19, 0.025, h, STEEL);
  b.soft(g, 0, h * 0.62, d * 0.34, w * 0.5, 0.07, 0.36, c, 0.03); b.soft(g, 0, h * 0.98, d * 0.5, w * 0.5, 0.36, 0.06, c, 0.03); for (const s of [-1, 1]) b.cylinder(g, s * w * 0.2, h * 0.3, d * 0.34, 0.022, h * 0.6, STEEL);
  b.soft(g, -w * 0.18, h + 0.05, -0.1, 0.24, 0.03, 0.3, CREAM, 0.01); b.soft(g, w * 0.2, h + 0.06, -0.14, 0.2, 0.06, 0.26, JOY[(f.variant + 3) % 6], 0.015); b.cylinder(g, 0.04, h + 0.05, -0.1, 0.015, 0.24, "#f2c14e").rotation.x = Math.PI / 2;
};
const blackboard: Build = (b, g, f) => {
  const { w, h } = f; for (const s of [-1, 1]) b.box(g, s * w * 0.42, h * 0.3, 0, 0.08, h * 0.6, 0.12, WOOD);
  b.soft(g, 0, h * 0.68, 0, w, h * 0.62, 0.1, WOOD, 0.04); b.box(g, 0, h * 0.68, 0.055, w - 0.16, h * 0.53, 0.02, "#3f7a62", false); b.soft(g, 0, h * 0.36, 0.1, w * 0.8, 0.05, 0.16, WOOD, 0.02);
  // Un arbolito, un sol y tres cuentas de tiza.
  b.sphere(g, -w * 0.32, h * 0.76, 0.07, 0.14, "#bfe08a", 1).scale.z *= 0.12; b.box(g, -w * 0.32, h * 0.58, 0.07, 0.04, 0.2, 0.01, "#f3dcb0", false); b.sphere(g, w * 0.34, h * 0.84, 0.07, 0.1, "#ffe08a", 1).scale.z *= 0.12;
  for (let i = 0; i < 3; i++) { b.box(g, 0.02, h * (0.82 - i * 0.12), 0.07, w * (0.3 - i * 0.05), 0.035, 0.01, CREAM, false); b.soft(g, (i - 1) * 0.2, h * 0.39, 0.12, 0.1, 0.04, 0.04, [CREAM, "#f7a6b4", "#bfe0f2"][i], 0.015); }
};
const medbed: Build = (b, g, f) => {
  const { w, d, h } = f; for (const s of [-1, 1]) for (const k of [-1, 1]) { b.cylinder(g, s * w * 0.4, h * 0.3, k * d * 0.4, 0.03, h * 0.6, STEEL); b.sphere(g, s * w * 0.4, 0.07, k * d * 0.4, 0.07, DARK); }
  b.soft(g, 0, h * 0.62, 0, w, 0.14, d, "#dff0ee", 0.05); b.soft(g, 0, h * 0.78, 0.04, w * 0.92, 0.2, d * 0.94, "#ffffff", 0.08); b.soft(g, 0, h * 0.84, d * 0.16, w * 0.96, 0.18, d * 0.62, ["#8fd0c0", "#f4b6c4", "#a9cdf0"][f.variant % 3], 0.08); b.soft(g, 0, h * 0.98, -d * 0.36, w * 0.66, 0.16, 0.36, "#ffffff", 0.08);
  b.soft(g, 0, h, -d / 2, w, h * 0.9, 0.08, "#8fc9bc", 0.04); b.cylinder(g, w * 0.62, 0.95, -d * 0.36, 0.022, 1.9, STEEL); b.soft(g, w * 0.62, 1.72, -d * 0.36, 0.2, 0.3, 0.1, "#bfe6f2", 0.05);
};
const medshelf: Build = (b, g, f) => {
  const { w, d, h } = f; b.soft(g, 0, h / 2, 0, w, h, d, "#f8fffc", 0.06); b.box(g, 0, h * 0.66, d / 2 + 0.01, w * 0.9, h * 0.52, 0.02, "#cdeee6", false);
  for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) b.soft(g, (i - 2) * w * 0.17, h * (0.52 + r * 0.24), d / 2 + 0.03, 0.12, 0.2, 0.05, JOY[(i + r * 2) % 6], 0.03);
  b.soft(g, 0, h * 0.2, d / 2 + 0.02, 0.34, 0.34, 0.03, "#fff", 0.02); b.box(g, 0, h * 0.2, d / 2 + 0.045, 0.24, 0.08, 0.02, "#e0402f", false); b.box(g, 0, h * 0.2, d / 2 + 0.045, 0.08, 0.24, 0.02, "#e0402f", false);
};
/** Máquina recreativa: cada variante, otro color y otra pantalla. */
const arcadebox: Build = (b, g, f) => {
  const { w, d, h } = f, c = JOY[f.variant % 6], c2 = JOY[(f.variant + 1) % 6];
  b.soft(g, 0, h * 0.26, 0, w, h * 0.52, d, c, 0.06); b.soft(g, 0, h * 0.72, -d * 0.12, w, h * 0.5, d * 0.7, c, 0.06); b.soft(g, 0, h * 0.95, d * 0.02, w * 1.04, h * 0.14, d * 0.84, c2, 0.05); b.box(g, 0, h * 0.95, d * 0.45, w * 0.8, h * 0.08, 0.02, GLOW, false);
  const s = b.box(g, 0, h * 0.72, d * 0.25, w * 0.8, h * 0.28, 0.03, "#263452", false); s.rotation.x = -0.12;
  b.box(g, 0, h * 0.65, d * 0.29, w * 0.72, h * 0.06, 0.01, "#7fc46a", false); b.sphere(g, -w * 0.16, h * 0.72, d * 0.28, 0.06, "#ffe08a", 1).scale.z *= 0.3; b.sphere(g, w * 0.14, h * 0.76, d * 0.28, 0.05, "#ff8a6a", 1).scale.z *= 0.3;
  b.soft(g, 0, h * 0.53, d * 0.34, w, 0.08, d * 0.34, CREAM, 0.03).rotation.x = 0.16; b.cylinder(g, -w * 0.22, h * 0.6, d * 0.36, 0.02, 0.14, DARK); b.sphere(g, -w * 0.22, h * 0.65, d * 0.36, 0.055, "#e0402f"); for (const k of [0.08, 0.25]) b.cylinder(g, w * k, h * 0.56, d * 0.38, 0.045, 0.04, k > 0.1 ? "#5fa3cf" : "#f2c14e");
};
const bigscreen: Build = (b, g, f) => {
  const { w, h } = f; b.soft(g, 0, h * 0.56, 0, w, h * 0.84, 0.14, DARK, 0.05); b.box(g, 0, h * 0.56, 0.08, w - 0.24, h * 0.76, 0.02, f.variant ? "#cfe6ee" : "#fdf3d8", false);
  if (f.variant === 1) { b.sphere(g, -w * 0.26, h * 0.6, 0.1, 0.36, "#8fc46a", 1).scale.z *= 0.1; b.box(g, -w * 0.26, h * 0.34, 0.1, 0.1, 0.4, 0.01, WOOD, false); for (let i = 0; i < 3; i++) b.box(g, w * 0.16, h * (0.72 - i * 0.13), 0.1, w * (0.36 - i * 0.05), 0.08, 0.01, i ? "#5f7f8c" : "#d9574a", false); } else { b.sphere(g, 0, h * 0.62, 0.1, 0.42, "#f7b06a", 1).scale.z *= 0.1; b.box(g, 0, h * 0.3, 0.1, w - 0.26, h * 0.22, 0.01, "#7fb0c4", false); }
  if (!f.variant) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.soft(g, s * (w / 2 + 0.1 + i * 0.16), h * 0.54, 0.06 + (i % 2) * 0.05, 0.18, h * 1.04, 0.16, i % 2 ? "#c23a56" : "#a82d48", 0.06);
};
/** Como todo asiento, mira hacia +z: el respaldo va detrás. */
const cineseats: Build = (b, g, f) => { const { w, h } = f, n = Math.round(w / 0.72); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w / n); b.soft(g, x, h * 0.42, 0, w / n - 0.1, 0.18, 0.56, "#d9486a", 0.07); b.soft(g, x, h * 0.72, -0.3, w / n - 0.1, h * 0.62, 0.16, "#c03a5a", 0.07); b.soft(g, x, h * 0.18, -0.04, w / n - 0.2, h * 0.3, 0.4, DARK, 0.04); } for (let i = 0; i <= n; i++) b.soft(g, (i - n / 2) * (w / n), h * 0.5, -0.05, 0.09, 0.12, 0.54, WOOD, 0.03); };
const popcorn: Build = (b, g, f) => {
  const { w, d, h } = f; b.soft(g, 0, h * 0.24, 0, w, h * 0.42, d, "#e0483a", 0.05); for (let i = 0; i < 4; i++) b.box(g, (i - 1.5) * w * 0.25, h * 0.24, d / 2 + 0.01, w * 0.1, h * 0.38, 0.02, CREAM, false);
  b.soft(g, 0, h * 0.47, 0, w + 0.06, 0.07, d + 0.06, "#f2c14e", 0.02); b.soft(g, 0, h * 0.9, 0, w + 0.06, 0.16, d + 0.06, "#e0483a", 0.05); for (const s of [-1, 1]) for (const k of [-1, 1]) b.cylinder(g, s * w * 0.46, h * 0.68, k * d * 0.44, 0.025, h * 0.4, "#f2c14e");
  for (let i = 0; i < 16; i++) b.sphere(g, Math.cos(i * 2.4) * w * 0.32 * (i / 16), h * 0.55 + (1 - i / 16) * 0.22, Math.sin(i * 2.4) * d * 0.3 * (i / 16), 0.1, i % 3 ? "#fff3cf" : "#ffe08a");
};
/** Barra con cinta: los platos dan la vuelta. */
const sushibar: Build = (b, g, f) => {
  const { w, d } = f; b.soft(g, 0, 0.42, 0, w, 0.84, d, "#a8683f", 0.06); b.soft(g, 0, 0.88, 0, w + 0.14, 0.1, d + 0.14, "#f0d2a0", 0.04); b.soft(g, 0, 0.95, 0, w * 0.94, 0.05, d * 0.64, "#5a6070", 0.02);
  const n = Math.round(w / 0.55); for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * (w * 0.9 / n); b.cylinder(g, x, 1, 0, 0.19, 0.03, i % 2 ? "#fff" : "#f7c9d0"); for (const s of [-1, 1]) { b.soft(g, x + s * 0.08, 1.07, 0, 0.12, 0.08, 0.17, "#fffdf6", 0.03); b.soft(g, x + s * 0.08, 1.12, 0, 0.13, 0.05, 0.19, ["#f0906a", "#e8536a", "#a9c46a"][i % 3], 0.02); } }
  for (const s of [-1, 1]) { b.cylinder(g, s * w * 0.46, 1.4, -d * 0.4, 0.03, 1, WOOD); b.sphere(g, s * w * 0.46, 1.8, -d * 0.4, 0.2, "#f6705a", 1.1); }
};
const frontdesk: Build = (b, g, f) => {
  const { w, d, h } = f, c = JOY[f.variant % 6]; b.soft(g, 0, h * 0.46, 0, w, h * 0.92, d, c, 0.08); b.soft(g, 0, h * 0.95, 0, w + 0.14, 0.1, d + 0.12, CREAM, 0.04); b.box(g, 0, h * 0.44, d / 2 + 0.01, w * 0.8, h * 0.44, 0.02, "#fff1d6", false);
  b.soft(g, -w * 0.26, h + 0.2, -0.05, 0.46, 0.34, 0.06, DARK, 0.03); b.box(g, -w * 0.26, h + 0.2, -0.085, 0.38, 0.26, 0.01, "#9fd6e8", false); b.sphere(g, w * 0.1, h + 0.06, 0.12, 0.09, "#f2c14e", 0.7); b.taper(g, w * 0.34, h + 0.12, 0, 0.1, 0.08, 0.2, "#c9744a"); b.sphere(g, w * 0.34, h + 0.32, 0, 0.17, "#7fb85c");
};
const mailboxes: Build = (b, g, f) => { const { w, d, h } = f; b.soft(g, 0, h * 0.58, 0, w, h * 0.8, d, "#d99a4e", 0.05); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const x = (i - 2) * w * 0.185, y = h * (0.34 + r * 0.24); b.soft(g, x, y, d / 2 + 0.01, w * 0.16, h * 0.2, 0.03, "#ffe2b0", 0.02); b.box(g, x, y + 0.03, d / 2 + 0.03, w * 0.1, 0.02, 0.01, DARK, false); if ((i * 3 + r) % 4 === 0) b.box(g, x, y + 0.06, d / 2 + 0.05, w * 0.09, 0.07, 0.03, CREAM, false); } };
/** Maquetas de casas en venta. */
const propboard: Build = (b, g, f) => {
  const { w, d } = f; b.soft(g, 0, 0.36, 0, w, 0.72, d, CREAM, 0.05); b.soft(g, 0, 0.75, 0, w + 0.1, 0.08, d + 0.1, "#8fc46a", 0.03);
  for (let i = 0; i < 3; i++) { const x = (i - 1) * w * 0.31, t = i === 1 ? 0.62 : 0.32; b.soft(g, x, 0.79 + t / 2, 0, 0.44, t, 0.4, JOY[(i + f.variant) % 6], 0.03); if (i === 1) for (let r = 0; r < 3; r++) for (const s of [-1, 1]) b.box(g, x + s * 0.11, 0.92 + r * 0.17, 0.205, 0.11, 0.1, 0.01, GLOW, false); else { const roof = b.taper(g, x, 0.79 + t + 0.12, 0, 0.02, 0.36, 0.26, "#a8522f"); roof.rotation.y = Math.PI / 4; b.box(g, x, 0.89, 0.205, 0.1, 0.18, 0.01, WOOD, false); } b.sphere(g, x + 0.3, 0.87, 0.16, 0.09, "#6fae5c"); }
};
const pool: Build = (b, g, f) => {
  const { w, d } = f; b.soft(g, 0, 0.1, 0, w, 0.2, d, "#fff6e4", 0.08); b.box(g, 0, 0.21, 0, w - 0.5, 0.02, d - 0.5, "#6fd0e4", false); const n = 3;
  for (let i = 1; i < n; i++) { const z = -d / 2 + 0.25 + i * (d - 0.5) / n; for (let k = 0; k < 14; k++) b.sphere(g, -w / 2 + 0.5 + k * (w - 1) / 13, 0.24, z, 0.07, k % 2 ? "#f06a5a" : "#ffffff", 0.7); }
  for (let i = 0; i < n; i++) { const z = -d / 2 + 0.25 + (i + 0.5) * (d - 0.5) / n; b.soft(g, -w / 2 + 0.1, 0.36, z, 0.5, 0.34, 0.5, JOY[i * 2], 0.05); b.box(g, w * 0.1, 0.225, z, w * 0.5, 0.01, 0.07, "#a6e6f2", false); }
};
const playground: Build = (b, g, f) => {
  const { w } = f; for (const s of [-1, 1]) for (const k of [-1, 1]) b.cylinder(g, -w * 0.12 + s * 0.42, 0.95, k * 0.42, 0.06, 1.9, "#f2c14e");
  b.soft(g, -w * 0.12, 1, 0, 1.04, 0.12, 1.04, "#e8745a", 0.04); b.taper(g, -w * 0.12, 2.12, 0, 0.05, 0.86, 0.56, "#5fa3cf"); const slide = b.soft(g, w * 0.24, 0.56, 0, 1.7, 0.1, 0.6, "#6fae5c", 0.04); slide.rotation.z = -0.6; for (const s of [-1, 1]) { const rail = b.soft(g, w * 0.24, 0.68, s * 0.3, 1.7, 0.2, 0.07, "#8fd07a", 0.03); rail.rotation.z = -0.6; }
  for (let i = 0; i < 4; i++) b.cylinder(g, -w * 0.12 - 0.5 - (3 - i) * 0.05, 0.2 + i * 0.22, 0, 0.03, 0.7, "#e58fb0").rotation.x = Math.PI / 2; b.sphere(g, w * 0.4, 0.2, 0.7, 0.2, "#e58fb0"); 
};
/** Atrapasueños de pie, como los de Flora. */
const dreamhoop: Build = (b, g, f) => {
  const { h } = f, c = JOY[(f.variant + 4) % 6]; b.cylinder(g, 0, 0.04, 0, 0.3, 0.08, WOOD); b.cylinder(g, 0, h * 0.5, -0.06, 0.03, h, WOOD); b.hoop(g, 0, h * 0.72, 0, 0.36, 0.035, c); b.hoop(g, 0, h * 0.72, 0, 0.18, 0.015, CREAM);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, s = b.box(g, Math.cos(a) * 0.26, h * 0.72 + Math.sin(a) * 0.26, 0, 0.2, 0.012, 0.012, CREAM, false); s.rotation.z = a + 0.5; } b.sphere(g, 0, h * 0.72, 0, 0.05, "#7fd0c8");
  for (const k of [-0.24, 0, 0.24]) { const y = h * 0.72 - Math.sqrt(0.1296 - k * k); b.box(g, k, y - 0.14, 0, 0.012, 0.28, 0.012, CREAM, false); b.sphere(g, k, y - 0.12, 0, 0.035, c); b.sphere(g, k, y - 0.38, 0, 0.07, k ? "#f7c9d6" : CREAM, 2.2).scale.z *= 0.3; }
};
export const CITY_FURNITURE: Partial<Record<FurnitureKind, Build>> = { clothesrack, mannequin, extrack, bookwall, schooldesk, blackboard, medbed, medshelf, arcadebox, bigscreen, cineseats, popcorn, sushibar, frontdesk, mailboxes, propboard, pool, playground, dreamhoop };
