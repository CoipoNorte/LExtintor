import type * as THREE from "three";
import type { FurnitureKind } from "../world/levelTypes";
import { pane, type Build } from "./towerFurniture";

/** El despropósito de la planta noble (y lo de fumar): casino, banco, garaje, IA y manjares. El frente mira a +z. */
const STEEL = "#aeb6bb";
const DARK = "#23252b";
const GOLD = "#e0b13c";
const SHINE = "#fbe08a";
const MARBLE = "#f3efe8";
const WALNUT = "#5a3a2a";
const MAHOGANY = "#6b2f23";
const VELVET = "#8a1f35";
const NOTE = "#7fae7a";
const Q = Math.PI / 2;

const cigarbox: Build = (b, g, f) => {
  b.soft(g, 0, 0.04, 0, f.w, 0.08, f.d, MAHOGANY, 0.015); b.box(g, 0, 0.083, 0, f.w * 0.9, 0.006, f.d * 0.82, "#e8c98a", false);
  for (let i = 0; i < 7; i++) { const x = -f.w * 0.38 + i * f.w * 0.127; b.cylinder(g, x, 0.1, 0, 0.021, f.d * 0.72, "#7a4a2c").rotation.x = Q; b.cylinder(g, x, 0.1, 0.05, 0.0225, 0.022, i % 2 ? GOLD : VELVET).rotation.x = Q; }
  const lid = b.soft(g, 0, 0.18, -f.d * 0.56, f.w, f.d * 0.86, 0.022, MAHOGANY, 0.01); lid.rotation.x = -0.28; b.box(g, 0, 0.18, -f.d * 0.56 + 0.016, f.w * 0.6, 0.1, 0.006, GOLD, false).rotation.x = -0.28;
};
const pipes: Build = (b, g, f) => {
  b.soft(g, 0, 0.02, 0, f.w, 0.04, f.d, WALNUT, 0.012);
  for (let i = 0; i < 2; i++) { const x = (i - 0.5) * 0.12; b.taper(g, x, 0.075, 0.02, 0.026, 0.036, 0.07, i ? "#7a3f24" : "#3b2a22", 12); b.cylinder(g, x, 0.112, 0.02, 0.026, 0.006, "#e8743b"); const stem = b.cylinder(g, x, 0.11, -0.05, 0.009, 0.13, DARK); stem.rotation.x = -1; }
  // Mechero de mesa, siempre cargado de más.
  b.soft(g, f.w * 0.62, 0.06, 0, 0.07, 0.12, 0.05, GOLD, 0.015); b.taper(g, f.w * 0.62, 0.15, 0, 0.012, 0.002, 0.05, "#ffb84a", 6);
};
const humidor: Build = (b, g, f) => {
  b.soft(g, 0, f.h / 2, 0, f.w, f.h, f.d, MAHOGANY, 0.04); b.soft(g, 0, f.h + 0.02, 0, f.w * 1.05, 0.06, f.d * 1.1, WALNUT, 0.02);
  b.box(g, 0, f.h * 0.56, f.d / 2 + 0.002, f.w * 0.88, f.h * 0.72, 0.01, "#2c1712");
  for (let r = 0; r < 3; r++) {
    const y = f.h * 0.28 + r * 0.3; b.box(g, 0, y, f.d / 2 + 0.03, f.w * 0.86, 0.02, 0.08, WALNUT);
    for (let i = 0; i < 3; i++) { const x = (i - 1) * f.w * 0.28; b.soft(g, x, y + 0.055, f.d / 2 + 0.03, f.w * 0.24, 0.09, 0.07, ["#c9803f", "#a8453d", "#d9b25e"][(r + i) % 3], 0.012); for (let k = 0; k < 4; k++) b.cylinder(g, x - 0.09 + k * 0.06, y + 0.118, f.d / 2 + 0.035, 0.019, 0.065, "#7a4a2c").rotation.x = Q; }
  }
  pane(b, g, 0, f.h * 0.56, f.d / 2 + 0.085, f.w * 0.88, f.h * 0.72, 0.012, "#ffe9bd", 0.16); b.box(g, 0, f.h * 0.56, f.d / 2 + 0.09, 0.025, f.h * 0.74, 0.02, GOLD);
  for (const s of [-1, 1]) b.sphere(g, s * 0.055, f.h * 0.52, f.d / 2 + 0.11, 0.022, GOLD);
  // Higrómetro: el humo, cuidado como un vino.
  b.cylinder(g, 0, f.h + 0.16, 0.04, 0.1, 0.05, GOLD).rotation.x = Q; b.cylinder(g, 0, f.h + 0.16, 0.07, 0.08, 0.01, "#fffaf0").rotation.x = Q; b.box(g, 0.015, f.h + 0.18, 0.08, 0.012, 0.06, 0.005, "#c0563f", false).rotation.z = -0.6;
};
const bench: Build = (b, g, f) => {
  b.soft(g, 0, 0.43, 0, f.w, 0.1, f.d * 0.94, "#59707c", 0.04); for (let i = 1; i < 3; i++) b.box(g, -f.w / 2 + i * f.w / 3, 0.483, 0, 0.012, 0.006, f.d * 0.86, "#435661", false);
  for (const s of [-1, 1]) { b.box(g, s * f.w * 0.42, 0.2, 0, 0.05, 0.38, f.d * 0.8, STEEL); b.box(g, s * f.w * 0.42, 0.02, 0, 0.08, 0.04, f.d * 0.9, DARK); }
  b.soft(g, 0, 0.72, -f.d * 0.45, f.w * 0.98, 0.34, 0.06, "#59707c", 0.03);
};
const console_: Build = (b, g, f, { pick }) => {
  b.soft(g, 0, f.h - 0.03, 0, f.w, 0.07, f.d, MARBLE, 0.02); b.box(g, 0, f.h - 0.11, 0, f.w * 0.94, 0.09, f.d * 0.86, GOLD);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.taper(g, x * f.w * 0.43, f.h * 0.42, z * f.d * 0.32, 0.018, 0.04, f.h * 0.8, GOLD); b.sphere(g, x * f.w * 0.43, 0.04, z * f.d * 0.32, 0.04, SHINE); }
  // Jarrón, reloj y un espejo con más marco que espejo.
  b.taper(g, -f.w * 0.3, f.h + 0.12, 0, 0.06, 0.1, 0.22, pick(["#27505a", "#7b2f38", "#4b4468"], 1), 16); for (let i = 0; i < 5; i++) b.sphere(g, -f.w * 0.3 + Math.cos(i * 1.26) * 0.08, f.h + 0.31 + (i % 2) * 0.05, Math.sin(i * 1.26) * 0.07, 0.055, i % 2 ? "#fff4f0" : "#e8788c");
  b.soft(g, f.w * 0.3, f.h + 0.1, 0, 0.18, 0.2, 0.1, GOLD, 0.05); b.cylinder(g, f.w * 0.3, f.h + 0.11, 0.055, 0.06, 0.01, "#fffaf0").rotation.x = Q;
  b.hoop(g, 0, f.h + 0.52, -f.d * 0.42, 0.31, 0.05, GOLD); b.cylinder(g, 0, f.h + 0.52, -f.d * 0.42, 0.29, 0.02, "#cfe6ea").rotation.x = Q;
};
const column: Build = (b, g, f) => {
  b.soft(g, 0, 0.08, 0, f.w, 0.16, f.d, GOLD, 0.02); b.cylinder(g, 0, 0.21, 0, 0.2, 0.09, SHINE); b.taper(g, 0, 0.98, 0, 0.17, 0.145, 1.48, MARBLE, 18);
  for (let i = 0; i < 6; i++) b.box(g, Math.cos(i * 1.047) * 0.158, 0.98, Math.sin(i * 1.047) * 0.158, 0.022, 1.4, 0.022, GOLD, false).rotation.y = -i * 1.047;
  b.cylinder(g, 0, 1.75, 0, 0.2, 0.07, SHINE); b.soft(g, 0, 1.83, 0, f.w * 0.94, 0.1, f.d * 0.94, GOLD, 0.02); b.sphere(g, 0, 1.98, 0, 0.13, SHINE);
};
const ropes: Build = (b, g, f) => {
  const n = Math.max(2, Math.round(f.w / 1.1) + 1); const step = (f.w - 0.2) / (n - 1);
  for (let i = 0; i < n; i++) {
    const x = -f.w / 2 + 0.1 + i * step; b.taper(g, x, 0.03, 0, 0.13, 0.1, 0.06, GOLD, 18); b.cylinder(g, x, 0.45, 0, 0.026, 0.82, GOLD); b.sphere(g, x, 0.9, 0, 0.055, SHINE);
    if (i < n - 1) for (let k = 0; k < 6; k++) { const t0 = k / 6, t1 = (k + 1) / 6; const y = (t: number) => 0.8 - Math.sin(t * Math.PI) * 0.2; const rope = b.cylinder(g, x + (t0 + t1) / 2 * step, (y(t0) + y(t1)) / 2, 0, 0.03, Math.hypot(step / 6, y(t1) - y(t0)) + 0.02, VELVET); rope.rotation.z = Math.atan2(y(t1) - y(t0), step / 6) - Q; }
  }
};
const wheel = (b: Parameters<Build>[0], g: THREE.Object3D, x: number, z: number, r: number, thick: number, rim = GOLD) => {
  b.cylinder(g, x, r, z, r, thick, "#1d1e22").rotation.x = Q; b.cylinder(g, x, r, z, r * 0.64, thick + 0.02, rim).rotation.x = Q; b.cylinder(g, x, r, z, r * 0.2, thick + 0.04, DARK).rotation.x = Q;
  for (let i = 0; i < 5; i++) { const spoke = b.box(g, x, r, z, r * 1.2, r * 0.13, thick + 0.03, DARK, false); spoke.rotation.z = i * 0.628; }
};
const sportscar: Build = (b, g, f, { pick }) => {
  const c = pick(["#d4252f", "#f2b61d", "#1f5fb0", "#23252b"], 1);
  // Plataforma redonda de exposición: esto no ha pisado la calle nunca.
  b.taper(g, 0, 0.02, 0, 1.55, 1.5, 0.04, "#2b2e36", 36); b.hoop(g, 0, 0.045, 0, 1.48, 0.02, GOLD).rotation.x = Q;
  b.soft(g, 0, 0.33, 0, f.w * 0.96, 0.24, f.d * 0.86, c, 0.1); b.soft(g, f.w * 0.27, 0.43, 0, f.w * 0.36, 0.14, f.d * 0.78, c, 0.07).rotation.z = -0.09; b.soft(g, -f.w * 0.33, 0.48, 0, f.w * 0.26, 0.18, f.d * 0.8, c, 0.07);
  b.soft(g, -0.12, 0.62, 0, f.w * 0.36, 0.3, f.d * 0.66, "#17222b", 0.13); b.soft(g, -0.16, 0.77, 0, f.w * 0.25, 0.05, f.d * 0.58, c, 0.025);
  for (const s of [-1, 1]) {
    b.soft(g, 0, 0.24, s * f.d * 0.43, f.w * 0.5, 0.1, 0.05, DARK, 0.02); b.soft(g, f.w * 0.44, 0.37, s * f.d * 0.29, 0.12, 0.07, 0.24, "#fff6d0", 0.03); b.soft(g, -f.w * 0.478, 0.42, s * f.d * 0.27, 0.03, 0.06, 0.28, "#ff5a4a", 0.012);
    b.soft(g, f.w * 0.12, 0.6, s * f.d * 0.44, 0.08, 0.07, 0.12, c, 0.03); b.cylinder(g, -f.w * 0.49, 0.22, s * 0.16, 0.05, 0.1, GOLD).rotation.z = Q; b.box(g, -f.w * 0.42, 0.68, s * f.d * 0.3, 0.05, 0.2, 0.04, DARK);
    for (const x of [-f.w * 0.31, f.w * 0.31]) wheel(b, g, x, s * f.d * 0.4, 0.235, 0.19);
  }
  b.soft(g, -f.w * 0.43, 0.8, 0, 0.2, 0.035, f.d * 0.86, DARK, 0.015); for (const z of [-0.09, 0.09]) b.box(g, f.w * 0.27, 0.5, z, f.w * 0.36, 0.012, 0.07, "#fffaf0", false).rotation.z = -0.09;
  b.box(g, f.w * 0.48, 0.25, 0, 0.03, 0.1, f.d * 0.42, DARK); b.sphere(g, f.w * 0.46, 0.43, 0, 0.035, GOLD);
  // La gota que delata la fuga: fuego clase B.
  b.taper(g, -f.w * 0.36, 0.048, f.d * 0.2, 0.26, 0.26, 0.008, "#7a5ea8", 18); b.taper(g, -f.w * 0.36, 0.055, f.d * 0.2, 0.15, 0.15, 0.008, "#8fd0b4", 18);
};
const motorbike: Build = (b, g, f, { pick }) => {
  const c = pick(["#b3202c", "#1c1d22", "#1d6a5a", "#e0b13c"], 1);
  for (const s of [-1, 1]) wheel(b, g, s * f.w * 0.36, 0, 0.27, 0.13, STEEL);
  b.soft(g, 0, 0.36, 0, 0.42, 0.28, 0.26, "#8d9499", 0.05); for (let i = 0; i < 4; i++) b.box(g, 0, 0.28 + i * 0.055, 0, 0.45, 0.018, 0.3, DARK); b.sphere(g, 0.12, 0.64, 0, 0.19, c, 0.74); b.soft(g, 0.06, 0.6, 0, 0.44, 0.15, 0.24, c, 0.07); b.cylinder(g, 0.13, 0.785, 0, 0.04, 0.03, GOLD);
  b.soft(g, -0.27, 0.62, 0, 0.44, 0.09, 0.24, "#3a241c", 0.045).rotation.z = -0.08; b.soft(g, -f.w * 0.36, 0.58, 0, 0.36, 0.05, 0.19, c, 0.025).rotation.z = 0.12; b.soft(g, f.w * 0.36, 0.57, 0, 0.32, 0.045, 0.17, c, 0.022);
  for (const s of [-1, 1]) {
    const fork = b.cylinder(g, f.w * 0.29, 0.56, s * 0.1, 0.024, 0.68, STEEL); fork.rotation.z = 0.32; b.cylinder(g, -0.24, 0.2, s * 0.17, 0.045, 0.78, GOLD).rotation.z = Q; b.sphere(g, -0.65, 0.2, s * 0.17, 0.05, DARK);
    const bar = b.cylinder(g, f.w * 0.19, 0.91, s * 0.2, 0.018, 0.3, STEEL); bar.rotation.x = Q; b.cylinder(g, f.w * 0.18, 0.91, s * 0.32, 0.03, 0.13, DARK).rotation.x = Q; b.sphere(g, f.w * 0.21, 1.03, s * 0.25, 0.045, GOLD);
  }
  b.sphere(g, f.w * 0.27, 0.8, 0, 0.1, STEEL); b.cylinder(g, f.w * 0.325, 0.8, 0, 0.08, 0.02, "#fff6d0").rotation.z = Q; b.cylinder(g, 0.02, 0.12, 0.2, 0.016, 0.28, STEEL).rotation.x = 0.7;
  for (const [r, color, y] of [[0.24, "#7a5ea8", 0.028], [0.13, "#8fd0b4", 0.036]] as const) b.taper(g, 0.05, y, 0.28, r, r, 0.008, color, 16);
};
/** Peana y columna de cómputo; el rostro flotante lo pone holograms.ts. */
const aicore: Build = (b, g) => {
  b.taper(g, 0, 0.06, 0, 0.62, 0.58, 0.12, "#1b2028", 28); b.hoop(g, 0, 0.13, 0, 0.55, 0.02, "#5fe0ff").rotation.x = Q; b.taper(g, 0, 0.42, 0, 0.44, 0.36, 0.6, "#2a313c", 8);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; for (let k = 0; k < 4; k++) { const led = b.box(g, Math.sin(a) * (0.405 - k * 0.012), 0.24 + k * 0.12, Math.cos(a) * (0.405 - k * 0.012), 0.16, 0.035, 0.02, ["#5fe0ff", "#8fe08a", "#5fe0ff", "#ff9a6b"][(i + k) % 4], false); led.rotation.y = a; } }
  b.taper(g, 0, 0.76, 0, 0.36, 0.45, 0.09, "#3a4452", 28); b.cylinder(g, 0, 0.812, 0, 0.36, 0.02, "#9ff0ff"); b.hoop(g, 0, 0.82, 0, 0.42, 0.028, GOLD).rotation.x = Q;
  for (const s of [-1, 1]) { const hose = b.hoop(g, s * 0.42, 0.14, -0.34, 0.14, 0.032, s > 0 ? "#c0563f" : "#4f7f9a", Math.PI); hose.rotation.y = s * 0.7; b.cylinder(g, s * 0.5, 0.42, 0.18, 0.07, 0.62, "#8fc7d6"); b.sphere(g, s * 0.5, 0.75, 0.18, 0.07, GOLD); }
};
const bullion: Build = (b, g, f) => {
  b.soft(g, 0, 0.09, 0, f.w, 0.12, f.d, "#4a2f22", 0.02); b.box(g, 0, 0.16, 0, f.w * 0.94, 0.02, f.d * 0.92, VELVET);
  // Oro, plata y cobre por capas…
  for (let layer = 0; layer < 3; layer++) for (let i = 0; i < 3; i++) for (let k = 0; k < 3 - (layer > 1 ? 1 : 0); k++) {
    const c = ["#d9dee2", GOLD, "#d98a5a"][(layer + i) % 3]; const [x, y, z] = [(i - 1) * 0.47, 0.235 + layer * 0.14, (k - (layer > 1 ? 0.5 : 1)) * 0.3];
    b.soft(g, x, y, z, 0.43, 0.13, 0.25, c, 0.03); b.soft(g, x, y + 0.06, z, 0.35, 0.02, 0.17, (layer + i) % 3 === 1 ? SHINE : "#ffffff", 0.008);
  }
  // …y encima, disolvente para pulir. Nadie lo pensó dos veces.
  const top = 0.6;
  b.soft(g, -0.42, top + 0.17, 0, 0.26, 0.32, 0.2, "#d0342f", 0.04); b.box(g, -0.42, top + 0.18, 0.103, 0.13, 0.13, 0.01, "#f0cb45", false).rotation.z = Math.PI / 4; b.cylinder(g, -0.34, top + 0.36, 0, 0.032, 0.06, DARK); b.hoop(g, -0.47, top + 0.33, 0, 0.055, 0.015, "#a3262a", Math.PI);
  b.cylinder(g, 0.02, top + 0.13, 0.05, 0.075, 0.26, "#e8743b"); b.taper(g, 0.02, top + 0.3, 0.05, 0.075, 0.03, 0.08, "#e8743b"); b.cylinder(g, 0.02, top + 0.37, 0.05, 0.028, 0.05, "#fffaf0");
  b.cylinder(g, 0.26, top + 0.11, -0.06, 0.085, 0.22, "#4f7f9a"); b.cylinder(g, 0.26, top + 0.225, -0.06, 0.088, 0.015, STEEL); const rag = b.soft(g, 0.5, top + 0.03, 0.03, 0.3, 0.05, 0.24, "#e9dfc6", 0.02); rag.rotation.y = 0.4;
  const sign = b.box(g, f.w * 0.4, 0.3, f.d * 0.51, 0.22, 0.22, 0.02, "#e3a008"); sign.rotation.z = Math.PI / 4; b.box(g, f.w * 0.4, 0.31, f.d * 0.51 + 0.014, 0.03, 0.1, 0.006, DARK, false);
};
const cash: Build = (b, g, f, { roll }) => {
  b.soft(g, 0, 0.06, 0, f.w, 0.1, f.d, "#8a6038", 0.02);
  const bundle = (x: number, y: number, z: number, turn: number) => { const m = b.soft(g, x, y, z, 0.3, 0.09, 0.17, NOTE, 0.012); m.rotation.y = turn; const band = b.box(g, x, y, z, 0.07, 0.094, 0.174, "#fffaf0", false); band.rotation.y = turn; };
  for (let layer = 0; layer < 6; layer++) { const n = layer < 3 ? 3 : layer < 5 ? 2 : 1; const m = layer < 4 ? 3 : 2; for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) bundle((i - (n - 1) / 2) * 0.325, 0.16 + layer * 0.092, (k - (m - 1) / 2) * 0.205, (roll(layer * 9 + i * 3 + k) - 0.5) * 0.22); }
  for (let i = 0; i < 6; i++) { const bill = b.box(g, -f.w * 0.45 + roll(60 + i) * f.w * 0.9, 0.02 + i * 0.002, f.d * 0.55 + roll(70 + i) * 0.16, 0.22, 0.006, 0.1, i % 2 ? NOTE : "#a9cf9c", false); bill.rotation.y = roll(80 + i) * 3; }
  b.cylinder(g, f.w * 0.36, 0.14, f.d * 0.32, 0.06, 0.06, GOLD); b.cylinder(g, f.w * 0.36, 0.185, f.d * 0.32, 0.06, 0.025, SHINE);
};
const teller: Build = (b, g, f) => {
  b.soft(g, 0, 0.5, 0, f.w, 1, f.d * 0.8, WALNUT, 0.03); b.soft(g, 0, 1.02, 0.02, f.w * 1.02, 0.07, f.d, MARBLE, 0.02); for (let i = 0; i < 4; i++) { b.soft(g, -f.w * 0.375 + i * f.w * 0.25, 0.5, f.d * 0.41, f.w * 0.2, 0.66, 0.03, "#7a5238", 0.015); b.hoop(g, -f.w * 0.375 + i * f.w * 0.25, 0.52, f.d * 0.44, 0.11, 0.018, GOLD); }
  // Rejas doradas con dos ventanillas.
  for (const y of [1.12, 1.68]) b.box(g, 0, y, -0.02, f.w * 0.98, 0.05, 0.06, GOLD); for (let i = 0; i < 15; i++) { const x = -f.w * 0.48 + i * f.w * 0.0686; const door = i === 3 || i === 4 || i === 10 || i === 11; b.cylinder(g, x, door ? 1.58 : 1.4, -0.02, 0.014, door ? 0.2 : 0.55, SHINE); }
  b.soft(g, 0, 1.82, -0.02, 1.2, 0.24, 0.08, "#1f3a30", 0.03); b.cylinder(g, 0, 1.82, 0.03, 0.09, 0.02, GOLD).rotation.x = Q; for (const s of [-1, 1]) b.box(g, s * 0.33, 1.82, 0.025, 0.3, 0.035, 0.01, SHINE, false);
  for (const s of [-1, 1]) { b.soft(g, s * f.w * 0.25, 1.09, f.d * 0.3, 0.22, 0.07, 0.13, NOTE, 0.012); b.sphere(g, s * f.w * 0.25 + 0.24, 1.09, f.d * 0.32, 0.045, GOLD, 0.7); }
};
const roulette: Build = (b, g, f) => {
  b.soft(g, 0, f.h - 0.06, 0, f.w, 0.12, f.d, MAHOGANY, 0.05); b.soft(g, 0.1, f.h + 0.004, 0, f.w * 0.86, 0.015, f.d * 0.82, "#1f6b4a", 0.006); for (const s of [-1, 1]) { b.taper(g, s * f.w * 0.32, f.h * 0.42, 0, 0.26, 0.13, f.h * 0.8, MAHOGANY, 8); b.cylinder(g, s * f.w * 0.32, 0.03, 0, 0.29, 0.06, GOLD); }
  // La rueda y el paño con números.
  const x = -f.w * 0.3; b.taper(g, x, f.h + 0.07, 0, 0.4, 0.46, 0.12, WALNUT, 28); for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; const slot = b.box(g, x + Math.cos(a) * 0.33, f.h + 0.135, Math.sin(a) * 0.33, 0.12, 0.012, 0.075, i === 0 ? "#2f9a5e" : i % 2 ? "#c1272d" : "#1b1b1d", false); slot.rotation.y = -a; }
  b.taper(g, x, f.h + 0.15, 0, 0.24, 0.1, 0.05, GOLD, 20); b.cylinder(g, x, f.h + 0.22, 0, 0.022, 0.13, SHINE); b.sphere(g, x, f.h + 0.3, 0, 0.04, SHINE); b.sphere(g, x + 0.29, f.h + 0.16, 0.14, 0.025, "#ffffff");
  for (let c = 0; c < 6; c++) for (let r = 0; r < 3; r++) b.box(g, 0.02 + c * 0.17, f.h + 0.016, -0.24 + r * 0.2, 0.15, 0.006, 0.18, (c + r) % 2 ? "#c1272d" : "#1b1b1d", false);
  for (const [cx, cz, n, c] of [[0.25, 0.4, 5, "#c1272d"], [0.44, 0.42, 3, "#2456a6"], [0.72, 0.38, 6, GOLD], [0.53, -0.04, 2, "#fffaf0"]] as const) for (let i = 0; i < n; i++) b.cylinder(g, cx, f.h + 0.03 + i * 0.024, cz, 0.05, 0.021, i % 2 ? "#fffaf0" : c);
};
const slots: Build = (b, g, f) => {
  const c = ["#b3202c", "#5b2f8a", "#1d6a5a", "#c98a18"][f.variant % 4];
  b.soft(g, 0, 0.32, 0, f.w, 0.64, f.d, c, 0.05); b.soft(g, 0, 0.98, -0.06, f.w * 0.96, 0.74, f.d * 0.74, c, 0.06); b.soft(g, 0, 0.66, 0.12, f.w * 1.02, 0.09, f.d * 0.84, GOLD, 0.03);
  b.soft(g, 0, 1.02, f.d * 0.27, f.w * 0.8, 0.36, 0.05, GOLD, 0.02); for (let i = 0; i < 3; i++) { const x = (i - 1) * f.w * 0.24; b.box(g, x, 1.02, f.d * 0.27 + 0.03, f.w * 0.21, 0.29, 0.01, "#fffaf0", false); b.sphere(g, x, 1.02, f.d * 0.27 + 0.045, 0.055, ["#ef8a33", "#ef8a33", "#ef8a33"][i], 1.1); b.taper(g, x, 1.1, f.d * 0.27 + 0.045, 0.02, 0.004, 0.06, "#5fa04a", 6); }
  b.soft(g, 0, 1.46, -0.04, f.w * 0.94, 0.24, 0.3, SHINE, 0.1); for (let i = 0; i < 6; i++) b.sphere(g, -f.w * 0.36 + i * f.w * 0.144, 1.46, 0.12, 0.032, i % 2 ? "#ff6a5a" : "#fffaf0");
  b.cylinder(g, f.w * 0.56, 0.92, 0.02, 0.022, 0.42, STEEL); b.sphere(g, f.w * 0.56, 1.16, 0.02, 0.065, "#e0382f"); b.box(g, 0, 0.3, f.d / 2 + 0.01, f.w * 0.6, 0.15, 0.03, DARK); for (let i = 0; i < 5; i++) b.cylinder(g, -0.14 + i * 0.07, 0.25 + (i % 2) * 0.02, f.d / 2 + 0.04, 0.035, 0.02, SHINE);
  for (let i = 0; i < 3; i++) b.cylinder(g, (i - 1) * 0.16, 0.72, 0.28, 0.04, 0.03, ["#8fe08a", "#ffd24a", "#ff6a5a"][i]);
};
const banquet: Build = (b, g, f) => {
  b.soft(g, 0, f.h * 0.5, 0, f.w * 0.98, f.h * 0.94, f.d * 0.94, "#fffaf0", 0.05); b.soft(g, 0, f.h - 0.01, 0, f.w, 0.05, f.d, "#ffffff", 0.02); b.box(g, 0, f.h + 0.018, 0, f.w * 0.94, 0.006, f.d * 0.3, VELVET, false); for (let i = 0; i < 7; i++) { const swag = b.hoop(g, -f.w * 0.42 + i * f.w * 0.14, f.h - 0.08, f.d * 0.475, f.w * 0.068, 0.016, GOLD, Math.PI); swag.rotation.z = Math.PI; }
  const y = f.h + 0.03; const dish = (x: number, z: number, r: number) => { b.taper(g, x, y + 0.012, z, r * 0.7, r, 0.025, GOLD, 22); };
  // Pavo de zanahoria, fuente de chocolate, langosta de nabo y un flan que tiembla.
  dish(-f.w * 0.32, 0, 0.27); b.sphere(g, -f.w * 0.32, y + 0.14, 0, 0.17, "#c9702f", 0.8); for (const s of [-1, 1]) { b.sphere(g, -f.w * 0.32 + 0.1, y + 0.13, s * 0.14, 0.065, "#b45f25"); b.cylinder(g, -f.w * 0.32 + 0.19, y + 0.17, s * 0.16, 0.018, 0.12, "#fffaf0").rotation.z = -1; } for (let i = 0; i < 6; i++) b.sphere(g, -f.w * 0.32 + Math.cos(i * 1.05) * 0.22, y + 0.045, Math.sin(i * 1.05) * 0.22, 0.034, i % 2 ? "#6fa04a" : "#e8743b");
  b.taper(g, 0, y + 0.03, 0, 0.21, 0.24, 0.06, GOLD, 22); b.cylinder(g, 0, y + 0.24, 0, 0.03, 0.42, GOLD); for (const [r, h] of [[0.19, 0.12], [0.13, 0.27], [0.08, 0.4]] as const) { b.taper(g, 0, y + h, 0, r * 0.5, r, 0.05, "#5a3320", 20); b.cylinder(g, 0, y + h + 0.028, 0, r * 0.96, 0.012, "#7a4a2c"); } b.sphere(g, 0, y + 0.48, 0, 0.05, "#7a4a2c");
  dish(f.w * 0.27, -0.1, 0.22); b.taper(g, f.w * 0.27, y + 0.1, -0.1, 0.16, 0.1, 0.14, "#f0b84f", 18); b.cylinder(g, f.w * 0.27, y + 0.175, -0.1, 0.1, 0.015, "#8a4a1c"); b.sphere(g, f.w * 0.27, y + 0.2, -0.1, 0.03, "#d9483b");
  b.taper(g, f.w * 0.42, y + 0.11, 0.16, 0.07, 0.1, 0.18, STEEL, 18); b.cylinder(g, f.w * 0.42 + 0.02, y + 0.26, 0.16, 0.035, 0.24, "#2f6b45").rotation.z = -0.25; for (const [x, z] of [[-0.15, 0.32], [0.15, 0.32], [-0.15, -0.32]]) { dish(x * f.w * 0.9, z * f.d, 0.09); b.sphere(g, x * f.w * 0.9, y + 0.05, z * f.d, 0.04, "#1f1f26"); }
  // Lámpara de aceite para flambear: clase K.
  b.taper(g, f.w * 0.13, y + 0.05, 0.24, 0.06, 0.08, 0.07, "#b8733d", 14); b.cylinder(g, f.w * 0.13, y + 0.088, 0.24, 0.07, 0.01, "#f0b13c");
};
const champagne: Build = (b, g, f) => {
  b.cylinder(g, 0, 0.62, 0, f.w / 2, 0.05, MARBLE); b.taper(g, 0, 0.32, 0, 0.2, 0.06, 0.58, GOLD); b.cylinder(g, 0, 0.03, 0, 0.24, 0.05, GOLD);
  const glass = (x: number, y: number, z: number) => { b.cylinder(g, x, y + 0.008, z, 0.035, 0.012, "#e6f2f4"); b.cylinder(g, x, y + 0.055, z, 0.007, 0.09, "#e6f2f4"); b.taper(g, x, y + 0.135, z, 0.022, 0.052, 0.075, "#f7dd8e", 10); };
  for (let i = 0; i < 7; i++) glass(i ? Math.cos(i * 1.047) * 0.135 : 0, 0.65, i ? Math.sin(i * 1.047) * 0.135 : 0); for (let i = 0; i < 3; i++) glass(Math.cos(i * 2.09 + 0.5) * 0.075, 0.825, Math.sin(i * 2.09 + 0.5) * 0.075); glass(0, 1, 0);
  b.cylinder(g, 0.27, 0.78, -0.12, 0.045, 0.24, "#2f6b45"); b.taper(g, 0.27, 0.95, -0.12, 0.045, 0.018, 0.1, "#2f6b45"); b.cylinder(g, 0.27, 1.02, -0.12, 0.022, 0.07, GOLD);
};
const piano: Build = (b, g, f) => {
  b.soft(g, 0, 0.62, 0.02, f.w, 0.24, f.d * 0.6, "#17181d", 0.05); b.soft(g, -f.w * 0.16, 0.62, -f.d * 0.3, f.w * 0.66, 0.24, f.d * 0.42, "#17181d", 0.11); b.box(g, 0, 0.745, -0.1, f.w * 0.88, 0.012, f.d * 0.62, GOLD, false);
  const lid = b.soft(g, -f.w * 0.1, 1.05, -f.d * 0.2, f.w * 0.86, 0.035, f.d * 0.74, "#22242b", 0.015); lid.rotation.z = -0.52; b.cylinder(g, f.w * 0.26, 0.95, 0.02, 0.014, 0.42, GOLD);
  b.box(g, 0, 0.7, f.d * 0.4, f.w * 0.92, 0.04, 0.24, "#17181d"); b.box(g, 0, 0.727, f.d * 0.41, f.w * 0.84, 0.016, 0.17, "#fffaf0", false); for (let i = 0; i < 14; i++) if (![2, 6, 9, 13].includes(i)) b.box(g, -f.w * 0.39 + i * f.w * 0.06, 0.742, f.d * 0.375, f.w * 0.024, 0.02, 0.1, DARK, false);
  b.box(g, 0, 0.88, f.d * 0.24, 0.42, 0.24, 0.02, "#22242b").rotation.x = -0.25; b.box(g, 0, 0.89, f.d * 0.24 + 0.018, 0.3, 0.18, 0.006, "#fffaf0", false).rotation.x = -0.25;
  for (const [x, z] of [[-0.42, 0.3], [0.42, 0.3], [-0.2, -0.4]]) { b.taper(g, x * f.w, 0.26, z * f.d, 0.035, 0.06, 0.5, "#17181d"); b.sphere(g, x * f.w, 0.03, z * f.d, 0.04, GOLD); }
};
export const LUXURY_FURNITURE: Partial<Record<FurnitureKind, Build>> = { cigarbox, pipes, humidor, bench, console: console_, column, ropes, sportscar, motorbike, aicore, bullion, cash, teller, roulette, slots, banquet, champagne, piano };
