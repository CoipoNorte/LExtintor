import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";
import { LOOKS } from "./venueLooks";

/**
 * El centro de la ciudad por fuera: locales cerrados con su vitrina y su
 * puerta, el Edificio X y sus vecinos altos. Por dentro, `venues.ts`.
 */
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const [CREAM, WOOD, DARK, STEEL, GLOW] = ["#fff6e4", "#a8744a", "#33343a", "#aeb6bb", "#ffe2a0"];

/** Ventanas, vitrinas y jardineras se repiten por toda la cuadra: se arman una vez y cada copia es una sola pieza. */
const cast = (b: Builder, g: THREE.Object3D, key: string, x: number, y: number, z: number, build: (into: THREE.Object3D) => void) => { b.stamp(g, `centro|${key}`, build).position.set(x, y, z); };

// Letras de molde de 3×5 (M, N y W, de 5): cada fila, un número en binario.
const FONT: Record<string, readonly [w: number, ...rows: number[]]> = {
  A: [3, 2, 5, 7, 5, 5], B: [3, 6, 5, 6, 5, 6], C: [3, 3, 4, 4, 4, 3], D: [3, 6, 5, 5, 5, 6], E: [3, 7, 4, 6, 4, 7], F: [3, 7, 4, 6, 4, 4], G: [3, 3, 4, 5, 5, 3], H: [3, 5, 5, 7, 5, 5], I: [1, 1, 1, 1, 1, 1], J: [3, 1, 1, 1, 5, 2],
  L: [3, 4, 4, 4, 4, 7], M: [5, 17, 27, 21, 17, 17], N: [4, 9, 13, 11, 9, 9], O: [3, 2, 5, 5, 5, 2], P: [3, 6, 5, 6, 4, 4], Q: [3, 2, 5, 5, 6, 3], R: [3, 6, 5, 6, 5, 5], S: [3, 3, 4, 2, 1, 6], T: [3, 7, 2, 2, 2, 2], U: [3, 5, 5, 5, 5, 7], V: [3, 5, 5, 5, 5, 2],
  W: [5, 17, 17, 21, 27, 17], X: [3, 5, 5, 2, 5, 5], Y: [3, 5, 5, 2, 2, 2], Z: [3, 7, 1, 2, 4, 7], K: [3, 5, 5, 6, 5, 5], "0": [3, 7, 5, 5, 5, 7], "1": [2, 1, 3, 1, 1, 1], "2": [3, 7, 1, 7, 4, 7], "3": [3, 7, 1, 3, 1, 7], "4": [3, 5, 5, 7, 1, 1], "5": [3, 7, 4, 7, 1, 6], "6": [3, 3, 4, 7, 5, 7], "7": [3, 7, 1, 2, 2, 2], "8": [3, 7, 5, 7, 5, 7], "9": [3, 7, 5, 7, 1, 6], " ": [1, 0, 0, 0, 0, 0],
};
/** Rótulo en relieve, centrado en x, mirando al sur. */
export function blockText(b: Builder, g: THREE.Object3D, text: string, x: number, y: number, z: number, wide: number, tall: number, color: string) {
  const glyphs = [...text].map((c) => FONT[c] ?? FONT[" "]);
  const total = glyphs.reduce((n, [w]) => n + w + 1, -1);
  const u = Math.min(wide / total, tall / 5);
  let at = x - (total * u) / 2;
  for (const [w, ...rows] of glyphs) {
    rows.forEach((bits, r) => {
      // Los píxeles seguidos van en una sola pieza.
      for (let c = 0; c < w; c++) {
        if (!(bits >> (w - 1 - c) & 1)) continue;
        let n = 1;
        while (c + n < w && bits >> (w - 1 - c - n) & 1) n++;
        b.box(g, at + (c + n / 2) * u, y + (2 - r) * u, z, n * u, u * 1.02, 0.05, color, false);
        c += n;
      }
    });
    at += (w + 1) * u;
  }
}

/** Local cerrado: vitrinas encendidas, toldo, puerta y un tejado que se reconoce de lejos. */
const storefront: Build = (b, g, f) => {
  const { w, d } = f;
  const { wall, board, sign, style } = LOOKS[f.variant % LOOKS.length];
  const high = f.h, front = d / 2;
  b.soft(g, 0, high / 2, 0, w, high, d, wall, 0.12); b.soft(g, 0, 0.18, 0, w + 0.14, 0.36, d + 0.14, board, 0.06);
  b.soft(g, 0, high + 0.06, 0, w + 0.4, 0.24, d + 0.4, CREAM, 0.08); b.soft(g, 0, high + 0.2, 0, w - 0.3, 0.12, d - 0.3, board, 0.05);
  // Puerta doble, felpudo y dos vitrinas con lo que se vende.
  b.soft(g, 0, 1.08, front + 0.02, 1.7, 2.16, 0.14, CREAM, 0.06); for (const s of [-1, 1]) { b.box(g, s * 0.37, 1.02, front + 0.1, 0.66, 1.86, 0.03, "#8fd0e2", false); b.box(g, s * 0.37, 0.3, front + 0.12, 0.66, 0.34, 0.02, board, false); b.soft(g, s * 0.1, 1.02, front + 0.14, 0.05, 0.42, 0.05, "#f2c14e", 0.02); }
  b.soft(g, 0, 0.03, front + 0.42, 1.9, 0.05, 0.7, board, 0.02);
  const toys = ["#e8745a", "#f2c14e", "#6fae5c", "#5fa3cf", "#9b7fc9", "#e58fb0"];
  for (const s of [-1, 1]) cast(b, g, `vitrina|${w}|${f.variant % 6}|${s}`, s * w * 0.31, 0, front, (o) => {
    b.soft(o, 0, 1.18, 0.02, w * 0.3, 1.36, 0.12, CREAM, 0.05); b.box(o, 0, 1.2, 0.09, w * 0.27, 1.14, 0.02, "#ffeec0", false);
    for (let i = 0; i < 4; i++) { const px = (i - 1.5) * w * 0.062, c = toys[(i * 2 + f.variant + (s > 0 ? 1 : 0)) % 6]; if (i % 2) b.sphere(o, px, 0.82, 0.12, 0.15, c, 1).scale.z *= 0.4; else b.soft(o, px, 0.88, 0.12, 0.26, 0.4, 0.06, c, 0.05); }
    b.soft(o, 0, 0.5, 0.24, w * 0.3, 0.22, 0.34, WOOD, 0.05); for (let i = 0; i < 6; i++) b.sphere(o, (i - 2.5) * w * 0.048, 0.7, 0.24, 0.13, i % 2 ? "#7fb85c" : toys[(i + f.variant) % 6], 0.9);
  });
  // Costado que ve la cámara: ventanas y enredadera.
  for (const k of [-0.26, 0.16]) cast(b, g, "costado", w / 2, 1.36, k * d, (o) => { b.soft(o, 0.02, 0, 0, 0.1, 1.06, 1.5, CREAM, 0.04); b.box(o, 0.08, 0, 0, 0.02, 0.86, 1.28, "#a9dcea", false); b.box(o, 0.09, 0, 0, 0.02, 0.86, 0.06, CREAM, false); });
  for (let i = 0; i < 7; i++) b.sphere(g, w / 2 + 0.04, 0.4 + i * 0.32, front - 0.3 - Math.sin(i * 1.9) * 0.16, 0.24 - i * 0.012, i % 3 ? "#7fb85c" : "#9ccc72", 0.9).scale.x *= 0.45;
  // Toldo a rayas, con ondas.
  const n = Math.round(w / 0.6);
  for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n, c = i % 2 ? CREAM : board; b.box(g, x, 2.2, front + 0.46, w / n, 0.06, 1, c).rotation.x = 0.36; b.sphere(g, x, 1.99, front + 0.92, w / n / 2, c, 0.8).scale.z *= 0.2; }
  if (style !== "shop") { const rows = Math.round((high - 2.9) / 1.5); for (let r = 0; r < rows; r++) { const y = 3.95 + r * 1.5; for (let i = 0; i < 5; i++) { const x = (i - 2) * w * 0.19, glass = (i * 3 + r + f.variant) % 3 ? "#a9dcea" : GLOW, bloom = (i + r + f.variant) % 2 === 0 ? toys[(i + r) % 6] : null; cast(b, g, `alta|${glass}|${bloom}`, x, y, front, (o) => { b.soft(o, 0, 0, 0.02, 1.02, 1, 0.1, CREAM, 0.04); b.box(o, 0, 0, 0.08, 0.82, 0.8, 0.02, glass, false); if (!bloom) return; b.soft(o, 0, -0.52, 0.2, 0.96, 0.16, 0.26, WOOD, 0.04); for (let k = 0; k < 3; k++) b.sphere(o, (k - 1) * 0.28, -0.36, 0.2, 0.14, k % 2 ? bloom : "#7fb85c", 0.9); }); } for (const k of [-0.28, 0.05, 0.36]) cast(b, g, `lado|${k > 0.1}`, w / 2, y, k * d, (o) => { b.soft(o, 0.02, 0, 0, 0.1, 1, 1, CREAM, 0.04); b.box(o, 0.08, 0, 0, 0.02, 0.8, 0.8, k > 0.1 ? GLOW : "#a9dcea", false); }); } }
  // Rótulo, en pie sobre la cornisa: se lee desde la calle.
  const y = high + 0.72; for (const s of [-1, 1]) b.cylinder(g, s * w * 0.3, high + 0.3, front - 0.24, 0.05, 0.5, DARK);
  b.soft(g, 0, y + 0.12, front - 0.2, w * 0.86, 1.06, 0.2, board, 0.12); b.soft(g, 0, y + 0.12, front - 0.12, w * 0.82, 0.92, 0.08, board, 0.08); blockText(b, g, sign, 0, y + 0.12, front - 0.05, w * 0.72, 0.6, CREAM);
  crest(b, g, f, high + 0.26);
};
/** Lo que corona cada tejado: una pista de lo que hay dentro. */
function crest(b: Builder, g: THREE.Object3D, f: FurnitureDef, y: number) {
  const { id } = LOOKS[f.variant % LOOKS.length], z = -0.7;
  const ball = (x: number, h: number, r: number, c: string, sy = 1) => b.sphere(g, x, y + h, z, r, c, sy);
  if (id === "cafeteria") { b.taper(g, 0, y + 0.6, z, 0.7, 0.5, 1.1, CREAM); b.cylinder(g, 0, y + 1.16, z, 0.62, 0.05, "#7a4a30"); b.hoop(g, 0.76, y + 0.66, z, 0.28, 0.08, CREAM); }
  else if (id === "pizzeria") { b.taper(g, 0, y + 0.5, z, 0.06, 1.1, 0.9, "#f2c14e"); for (let i = 0; i < 6; i++) ball(Math.cos(i * 1.05) * 0.56, 0.42, 0.17, "#d9483b", 0.6).position.z += Math.sin(i * 1.05) * 0.56; b.hoop(g, 0, y + 0.1, z, 1.08, 0.13, "#d99a4e").rotation.x = Math.PI / 2; }
  else if (id === "burger") { b.cylinder(g, 0, y + 0.18, z, 0.9, 0.3, "#e0a455"); b.cylinder(g, 0, y + 0.42, z, 1, 0.14, "#7fb84c"); b.cylinder(g, 0, y + 0.6, z, 0.92, 0.24, "#7a4a30"); b.cylinder(g, 0, y + 0.76, z, 0.98, 0.09, "#f7cf5b"); ball(0, 0.84, 0.94, "#e8a24c", 0.72); }
  else if (id === "floreria") for (let i = 0; i < 7; i++) { const a = i * 0.9; ball(i ? Math.cos(a) * 0.62 : 0, i ? 0.7 + Math.sin(a) * 0.6 : 0.7, i ? 0.38 : 0.32, i ? "#f08fb0" : "#f7cf5b"); }
  else if (id === "joyeria") { b.taper(g, 0, y + 1, z, 0.42, 0.8, 0.4, "#c7a6f2"); b.taper(g, 0, y + 0.44, z, 0.8, 0.04, 0.72, "#a884e0"); }
  else if (id === "hospital") { b.soft(g, 0, y + 0.8, z, 0.5, 1.5, 0.4, "#e0483a", 0.1); b.soft(g, 0, y + 0.8, z, 1.5, 0.5, 0.4, "#e0483a", 0.1); }
  else if (id === "colegio") { b.soft(g, 0, y + 0.7, z, 1.5, 1.4, 1.3, CREAM, 0.1); b.taper(g, 0, y + 1.8, z, 0.05, 1.24, 0.9, "#d99a24"); b.cylinder(g, 0, y + 0.86, z + 0.68, 0.4, 0.06, "#ffffff").rotation.x = Math.PI / 2; b.box(g, 0, y + 0.96, z + 0.73, 0.05, 0.26, 0.02, DARK, false); b.box(g, 0.09, y + 0.86, z + 0.73, 0.2, 0.05, 0.02, DARK, false); }
  else if (id === "biblioteca") ["#e8745a", "#f2c14e", "#5fa3cf"].forEach((c, i) => { b.soft(g, (i - 1) * 0.12, y + 0.2 + i * 0.34, z, 1.9 - i * 0.2, 0.3, 1.2, c, 0.06).rotation.y = (i - 1) * 0.16; b.box(g, (i - 1) * 0.12 + 0.05, y + 0.2 + i * 0.34, z + 0.05, 1.8 - i * 0.2, 0.18, 1.16, CREAM, false).rotation.y = (i - 1) * 0.16; });
  else if (id === "cine") { b.soft(g, 0, y + 0.55, z, 1.7, 1, 0.6, DARK, 0.1); for (const s of [-1, 1]) { b.cylinder(g, s * 0.46, y + 1.3, z, 0.44, 0.3, "#f2c14e").rotation.x = Math.PI / 2; b.cylinder(g, s * 0.46, y + 1.3, z + 0.12, 0.14, 0.14, DARK).rotation.x = Math.PI / 2; } }
  else if (id === "grulla") { b.taper(g, 0, y + 0.42, z, 0.5, 2.6, 0.8, "#c8566c"); b.taper(g, 0, y + 1.1, z, 0.04, 1.3, 0.62, "#c8566c"); }
  else if (id === "supermercado") { b.soft(g, 0, y + 0.6, z, 1.7, 0.8, 1, "#8fc46a", 0.14); for (let i = 0; i < 5; i++) ball((i - 2) * 0.32, 1.1, 0.27, ["#d9483b", "#f2c14e", "#7fb84c", "#ef8a33", "#e58fb0"][i]); }
  else if (id === "galeria") { b.taper(g, 0, y + 0.6, z, 0.26, 0.9, 1.1, "#e0708a"); b.soft(g, 0, y + 1.4, z, 0.62, 0.7, 0.42, "#f7c9d6", 0.14); b.sphere(g, 0, y + 1.9, z, 0.2, "#f3dcc0"); }
  else if (id === "autos" || id === "repuestos") { b.hoop(g, 0, y + 0.86, z, 0.62, 0.24, DARK); b.cylinder(g, 0, y + 0.86, z, 0.36, 0.2, STEEL).rotation.x = Math.PI / 2; }
  else if (id === "propiedades") { b.hoop(g, 0, y + 1.3, z, 0.36, 0.13, "#f2c14e"); b.soft(g, 0, y + 0.5, z, 0.2, 1, 0.2, "#f2c14e", 0.05); for (const k of [0.16, 0.42]) b.soft(g, 0.24, y + k, z, 0.36, 0.16, 0.18, "#f2c14e", 0.04); }
  else if (id === "lavanderia") for (const [x, h, r] of [[-0.5, 0.5, 0.5], [0.3, 0.7, 0.7], [0.9, 0.3, 0.32], [-0.2, 1.4, 0.3]] as const) ball(x, h, r, "#bfeaf2");
  else if (id === "gimnasio") { b.cylinder(g, 0, y + 0.6, z, 0.1, 2, STEEL).rotation.z = Math.PI / 2; for (const s of [-1, 1]) { b.cylinder(g, s * 0.86, y + 0.6, z, 0.56, 0.24, "#e8745a").rotation.z = Math.PI / 2; b.cylinder(g, s * 1.08, y + 0.6, z, 0.4, 0.2, "#f2c14e").rotation.z = Math.PI / 2; } }
  else if (id === "muebleria") { b.soft(g, 0, y + 0.4, z, 2, 0.5, 0.9, "#6fae9a", 0.16); b.soft(g, 0, y + 0.86, z - 0.36, 2, 0.8, 0.26, "#6fae9a", 0.12); for (const s of [-1, 1]) b.soft(g, s * 0.96, y + 0.6, z, 0.26, 0.56, 0.94, "#5a9684", 0.12); }
  else if (id === "tecno" || id === "ciber") { b.soft(g, 0, y + 0.75, z, 1.6, 1.2, 0.8, id === "tecno" ? "#5fa3cf" : "#9b7fc9", 0.14); b.box(g, 0, y + 0.78, z + 0.42, 1.24, 0.86, 0.03, "#263452", false); for (const s of [-1, 1]) b.sphere(g, s * 0.28, y + 0.9, z + 0.44, 0.1, "#8ff0c8", 1.3).scale.z *= 0.3; b.box(g, 0, y + 0.6, z + 0.45, 0.5, 0.07, 0.01, "#8ff0c8", false); }
  else if (id === "residencial") for (let i = 0; i < 8; i++) ball((i - 3.5) * 0.9, 0.34, 0.46, i % 2 ? "#7fb85c" : "#9ccc72", 0.9);
  else if (id === "helados") { b.taper(g, 0, y + 0.56, z, 0.08, 0.6, 1.1, "#e0a860"); ball(0, 1.3, 0.62, "#f7b6c8"); ball(-0.28, 1.86, 0.48, "#bfe8dc"); ball(0.3, 1.9, 0.46, "#fff0c4"); ball(0.02, 2.4, 0.16, "#d9402f"); }
  else if (id === "especias") for (const [x, h, c] of [[-0.8, 1, "#d9622f"], [0, 1.4, "#f2b53a"], [0.8, 0.9, "#7fa84c"]] as const) { b.cylinder(g, x, y + h / 2, z, 0.36, h, CREAM); b.cylinder(g, x, y + h * 0.42, z, 0.38, h * 0.6, c); b.cylinder(g, x, y + h + 0.06, z, 0.4, 0.14, WOOD); }
  else if (id === "karts") { b.soft(g, 0, y + 0.44, z, 2, 0.36, 0.9, "#d0432f", 0.14); b.soft(g, -0.2, y + 0.76, z, 0.7, 0.4, 0.6, "#fff0d8", 0.12); for (const s of [-1, 1]) for (const k of [-1, 1]) b.cylinder(g, s * 0.74, y + 0.3, z + k * 0.5, 0.3, 0.2, DARK).rotation.x = Math.PI / 2; }
  else if (id === "posada") { b.soft(g, 0, y + 0.36, z, 2, 0.4, 1, "#8a5a9a", 0.14); b.soft(g, -0.66, y + 0.66, z, 0.6, 0.24, 0.8, CREAM, 0.1); b.soft(g, -1, y + 0.66, z, 0.14, 1, 1.1, WOOD, 0.05); ball(0.7, 1.7, 0.36, "#ffe08a"); }
  else if (id === "arcadia") { b.soft(g, 0, y + 0.18, z, 1.7, 0.36, 1, "#5a48c0", 0.1); b.cylinder(g, -0.36, y + 0.8, z, 0.08, 1, STEEL); ball(-0.36, 1.42, 0.32, "#e8536a"); for (const [x, c] of [[0.26, "#f2c14e"], [0.64, "#6fd0a0"]] as const) b.cylinder(g, x, y + 0.42, z, 0.16, 0.14, c); }
  else if (id === "segunda") { b.hoop(g, 0, y + 0.95, z, 0.66, 0.16, "#2f8f6f"); for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; b.taper(g, Math.cos(a) * 0.66, y + 0.95 + Math.sin(a) * 0.66, z, 0.3, 0.02, 0.46, "#7fcf9c").rotation.z = a; } }
  else if (id === "escudo") { b.soft(g, 0, y + 0.95, z, 1.3, 1.2, 0.26, "#2f6fa8", 0.2); b.taper(g, 0, y + 0.2, z, 0.05, 0.62, 0.5, "#2f6fa8"); b.soft(g, 0, y + 0.95, z + 0.12, 0.26, 0.9, 0.14, "#f2c14e", 0.05); b.soft(g, 0, y + 1.05, z + 0.12, 0.84, 0.24, 0.14, "#f2c14e", 0.05); }
  else if (id === "cobres") { b.taper(g, 0, y + 0.64, z, 0.86, 0.36, 1.1, "#d98a4a"); b.cylinder(g, 0, y + 0.1, z, 0.94, 0.16, "#b8662f"); ball(0, 1.24, 0.34, "#e6a468", 0.7); ball(0, 0.04, 0.18, "#8a4a22"); }
  else if (id === "quimica") { b.taper(g, 0, y + 0.56, z, 0.86, 0.2, 1.1, "#8fe0c4"); b.cylinder(g, 0, y + 1.34, z, 0.2, 0.5, "#e4f6f0"); b.cylinder(g, 0, y + 1.62, z, 0.27, 0.1, CREAM); ball(-0.2, 1.94, 0.15, "#8fe0c4"); ball(0.16, 2.22, 0.2, "#c4f2e2"); }
  else if (id === "ciencia") { ball(0, 1, 0.3, "#e8745a"); for (let i = 0; i < 3; i++) { const r = b.hoop(g, 0, y + 1, z, 0.86, 0.06, ["#5fa3cf", "#f2c14e", "#7fb84c"][i]); r.rotation.set(1.1, i * 1.05, 0); ball(Math.cos(i * 2.1) * 0.82, 1 + Math.sin(i * 2.1) * 0.5, 0.13, CREAM); } }
  else if (id === "errores") { b.taper(g, 0, y + 0.8, z, 1.02, 0.04, 1.5, "#f2c14e", 3).rotation.y = Math.PI; b.soft(g, 0, y + 0.76, z + 0.46, 0.16, 0.56, 0.12, DARK, 0.04); ball(0, 0.32, 0.1, DARK).position.z += 0.6; }
  else if (id === "bodegas") { b.soft(g, 0, y + 0.56, z, 1.3, 1, 0.5, "#f2b53a", 0.16); b.hoop(g, 0, y + 1.2, z, 0.42, 0.13, STEEL); b.cylinder(g, 0, y + 0.6, z + 0.26, 0.14, 0.06, DARK).rotation.x = Math.PI / 2; b.soft(g, 0, y + 0.4, z + 0.26, 0.1, 0.34, 0.05, DARK, 0.02); }
  else if (id === "pension") { b.soft(g, 0, y + 0.3, z, 1.9, 0.36, 1, WOOD, 0.12); b.soft(g, 0.16, y + 0.56, z, 1.5, 0.26, 0.9, "#c9573f", 0.12); b.soft(g, -0.72, y + 0.6, z, 0.42, 0.24, 0.7, CREAM, 0.1); ball(0.5, 1.6, 0.36, "#ffe08a"); ball(0.66, 1.72, 0.3, "#f6d8b8"); }
  else if (id === "corchea") { for (const s of [-0.42, 0.42]) { b.sphere(g, s - 0.12, y + 0.3, z, 0.3, "#7a4ac0", 0.75); b.soft(g, s + 0.13, y + 0.95, z, 0.12, 1.3, 0.14, "#7a4ac0", 0.05); } b.soft(g, 0.13, y + 1.56, z, 0.96, 0.24, 0.16, "#ffd27a", 0.06); }
  else if (id === "museo") { b.lathe(g, 0, y, z, [[0.24, 0], [0.62, 0.34], [0.56, 0.8], [0.28, 1.06], [0.42, 1.3]], "#cf7a45"); for (const h of [0.5, 0.72]) b.hoop(g, 0, y + h, z, 0.6, 0.05, CREAM).rotation.x = Math.PI / 2; }
  else if (id === "rescate") { b.hoop(g, 0, y + 0.9, z, 0.66, 0.2, "#e2574a"); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785; b.soft(g, Math.cos(a) * 0.66, y + 0.9 + Math.sin(a) * 0.66, z, 0.34, 0.34, 0.46, CREAM, 0.08); } }
  else if (id === "miralagos") { b.cylinder(g, 0, y + 0.24, z, 1, 0.4, "#6a4a8a"); for (let i = 0; i < 7; i++) { const a = i * 0.9; ball(Math.cos(a) * 0.66, 0.7 + (i % 2) * 0.2, 0.42, i % 2 ? "#7fb85c" : "#9ccc72"); } b.cylinder(g, 0, y + 1.3, z, 0.07, 1.2, WOOD); ball(0, 2, 0.6, "#8ac465", 0.8); }
  else if (id === "conejario") for (const s of [-1, 1]) { b.sphere(g, 0, y + 0.5, z, 0.62, "#f6eee2"); b.sphere(g, s * 0.26, y + 1.4, z, 0.2, "#f6eee2", 2.7).rotation.z = -s * 0.16; b.sphere(g, s * 0.22, y + 0.62, z + 0.54, 0.08, DARK); b.sphere(g, 0, y + 0.44, z + 0.6, 0.08, "#f2a3b5"); }
  else if (id === "reciclaje") for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.52, c = ["#4f9a56", "#e9b92e", "#3f78b8"][i]; b.soft(g, Math.cos(a) * 0.6, y + 0.95 + Math.sin(a) * 0.6, z, 0.9, 0.26, 0.3, c, 0.06).rotation.z = a + Math.PI / 2; b.taper(g, Math.cos(a + 0.86) * 0.72, y + 0.95 + Math.sin(a + 0.86) * 0.72, z, 0.02, 0.3, 0.42, c, 4).rotation.z = a + 0.5; }
  else if (id === "potable") { ball(0, 0.7, 0.72, "#5fb8e0"); b.taper(g, 0, y + 1.42, z, 0.6, 0.03, 0.9, "#5fb8e0"); ball(-0.26, 0.86, 0.16, "#e4f6fc", 1.5).position.z += 0.58; }
  else if (id === "caleta") { b.sphere(g, -0.1, y + 0.8, z, 0.56, "#e8876a", 0.62).scale.x *= 1.7; b.taper(g, 1.1, y + 0.8, z, 0.5, 0.06, 0.6, "#e8876a", 4).rotation.z = -Math.PI / 2; ball(-0.66, 0.92, 0.09, DARK).position.z += 0.36; b.soft(g, 0, y + 1.2, z, 0.5, 0.3, 0.1, "#d06a50", 0.05); }
  else if (id === "puerto") { b.hoop(g, 0, y + 1.6, z, 0.2, 0.08, STEEL); b.soft(g, 0, y + 0.86, z, 0.18, 1.3, 0.18, STEEL, 0.05); b.soft(g, 0, y + 1.24, z, 0.9, 0.16, 0.16, STEEL, 0.05); b.hoop(g, 0, y + 0.86, z, 0.66, 0.1, STEEL, Math.PI).rotation.z = Math.PI; }
  else if (id === "bajitos") { b.soft(g, 0, y + 0.42, z, 2.2, 0.4, 0.9, "#8a3fc0", 0.14); b.soft(g, -0.1, y + 0.74, z, 1.1, 0.34, 0.76, "#26343d", 0.12); b.box(g, 0, y + 0.14, z, 2.3, 0.05, 1.1, "#5ff0e0", false); for (const s of [-1, 1]) for (const k of [-1, 1]) b.cylinder(g, s * 0.7, y + 0.3, z + k * 0.42, 0.25, 0.16, DARK).rotation.x = Math.PI / 2; }
  else if (id === "dragon") { for (let i = 0; i < 9; i++) ball((i - 4) * 0.3, 0.55 + Math.sin(i * 0.9) * 0.34, 0.34 - Math.abs(i - 6) * 0.02, i % 2 ? "#3f9a6a" : "#57b07e"); ball(1.5, 1.24, 0.42, "#57b07e", 0.85); for (const s of [-1, 1]) { b.taper(g, 1.42, y + 1.7, z + s * 0.2, 0.09, 0.02, 0.42, "#f2c14e"); b.sphere(g, 1.72, y + 1.38, z + s * 0.24, 0.09, DARK); } ball(2.05, 0.9, 0.2, "#e04a34"); }
  else if (id === "monono") { ball(0, 0.8, 0.74, "#fff8ea", 0.92); for (const s of [-1, 1]) { b.sphere(g, s * 0.5, y + 1.42, z, 0.26, "#fff8ea"); b.sphere(g, s * 0.26, y + 0.9, z + 0.66, 0.08, DARK); b.sphere(g, s * 0.44, y + 0.66, z + 0.58, 0.12, "#f28a9a", 0.7); } b.soft(g, 0.42, y + 1.5, z + 0.24, 0.44, 0.26, 0.16, "#e8647f", 0.08); }
  else if (id === "semilla") { b.cylinder(g, 0, y + 0.6, z, 0.07, 1.2, "#6a8f3a"); for (const s of [-1, 1]) { const l = b.sphere(g, s * 0.46, y + 1.24, z, 0.32, s > 0 ? "#8ac465" : "#7fb85c", 0.5); l.scale.x *= 1.7; l.rotation.z = s * 0.5; } ball(0, 0.12, 0.46, "#8a6240", 0.5); }
  else if (id === "fideos") { b.taper(g, 0, y + 0.46, z, 0.5, 0.94, 0.8, "#b8402e"); b.cylinder(g, 0, y + 0.88, z, 0.86, 0.06, "#f2c97a"); for (let i = 0; i < 5; i++) b.hoop(g, (i - 2) * 0.24, y + 0.92, z, 0.24, 0.05, "#fbe3a4").rotation.y = i; for (const s of [0, 0.16]) b.cylinder(g, 0.5 + s, y + 1.34, z, 0.035, 1.4, WOOD).rotation.z = -0.5; }
  else if (id === "panaderia") { for (const s of [-1, 1]) for (const k of [-1, 1]) b.sphere(g, s * 0.46, y + 0.5, z + k * 0.3, 0.5, "#e0a455", 0.8); b.soft(g, 0, y + 0.86, z, 1.5, 0.05, 0.08, "#b8783a", 0.02); }
  else if (id === "farmacia") { b.soft(g, 0, y + 0.86, z, 0.46, 1.4, 0.36, CREAM, 0.1); b.soft(g, 0, y + 0.86, z, 1.4, 0.46, 0.36, CREAM, 0.1); ball(0, 0.86, 0.2, "#2f9a80").position.z += 0.12; }
  else if (id === "jugueteria") { b.taper(g, 0, y + 0.44, z, 0.05, 0.8, 0.8, "#e8745a"); b.cylinder(g, 0, y + 0.9, z, 0.8, 0.18, "#f2c14e"); b.taper(g, 0, y + 1.16, z, 0.7, 0.1, 0.4, "#5fa3cf"); b.cylinder(g, 0, y + 1.5, z, 0.07, 0.4, WOOD); }
  else if (id === "peluqueria") { for (const s of [-1, 1]) { b.soft(g, s * 0.16, y + 1.24, z, 0.14, 1.1, 0.1, STEEL, 0.04).rotation.z = s * 0.3; b.hoop(g, s * 0.4, y + 0.46, z, 0.24, 0.08, "#d0508a"); } ball(0, 0.88, 0.09, DARK); }
  else if (id === "correo") { b.soft(g, 0, y + 0.8, z, 1.7, 1.1, 0.24, CREAM, 0.06); for (const s of [-1, 1]) b.soft(g, s * 0.4, y + 0.98, z + 0.13, 0.96, 0.07, 0.05, "#c9483a", 0.02).rotation.z = s * 0.56; ball(0, 0.72, 0.15, "#c9483a").position.z += 0.1; }
  else if (id === "mercado") { ball(-0.6, 0.5, 0.46, "#d9483b"); ball(0.1, 0.62, 0.56, "#e8a53a", 0.8); ball(0.78, 0.44, 0.4, "#6fae5c"); b.taper(g, 0.1, y + 1.2, z, 0.1, 0.02, 0.3, "#5f8a34"); for (let i = 0; i < 3; i++) b.sphere(g, -0.5 + i * 0.16, y + 1.08 + i * 0.1, z, 0.13, "#7a4a9c"); }
  else if (id === "teatro") for (const [s, c] of [[-1, "#f2c14e"], [1, "#d98aa0"]] as const) { b.sphere(g, s * 0.46, y + 0.9 - s * 0.1, z - s * 0.12, 0.58, c, 1.2).scale.z *= 0.5; for (const k of [-1, 1]) b.sphere(g, s * 0.46 + k * 0.2, y + 1.06 - s * 0.1, z - s * 0.12 + 0.28, 0.09, DARK, 0.7); b.hoop(g, s * 0.46, y + 0.72 - s * 0.1 + (s > 0 ? -0.16 : 0.04), z - s * 0.12 + 0.28, 0.2, 0.04, DARK, Math.PI).rotation.z = s > 0 ? 0 : Math.PI; }
  else if (id === "veterinaria") { ball(0, 0.6, 0.5, CREAM, 0.8); for (let i = 0; i < 4; i++) ball((i - 1.5) * 0.44, 1.14 + (i % 3 ? 0.2 : 0), 0.22, CREAM, 1.2); }
  else { b.soft(g, 0, y + 0.8, z, 1.2, 1.6, 1.2, CREAM, 0.1); b.taper(g, 0, y + 1.9, z, 0.05, 1, 0.7, "#cf3a2e"); b.sphere(g, 0, y + 0.95, z + 0.5, 0.3, "#f2c14e"); }
}

/** Edificio X: tres cuerpos con cornisas, hiedra, balcones y el arco amarillo de siempre. */
const xtower: Build = (b, g, f) => {
  const { w, d, h } = f;
  const front = d / 2;
  const tiers = [{ w, d, y: 0, h: h * 0.42 }, { w: w * 0.8, d: d * 0.82, y: h * 0.42, h: h * 0.32 }, { w: w * 0.56, d: d * 0.62, y: h * 0.74, h: h * 0.22 }];
  tiers.forEach((t, k) => {
    const z = -(d - t.d) / 2 * 0.6;
    b.soft(g, 0, t.y + t.h / 2, z, t.w, t.h, t.d, ["#e9d3b0", "#efdcbd", "#f4e5cb"][k], 0.1); b.soft(g, 0, t.y + t.h, z, t.w + 0.5, 0.26, t.d + 0.5, CREAM, 0.06);
    const rows = Math.max(1, Math.round(t.h / 1.35)), cols = Math.round(t.w / 1.5);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * (t.w - 1) / cols * 1.08, y = t.y + (r + 0.55) * (t.h / rows);
      if (k === 0 && r < 2 && Math.abs(x) < 2.5) continue;
      const lit = (c * 7 + r * 5 + k) % 4 === 0;
      b.soft(g, x, y, z + t.d / 2 + 0.01, 0.86, 0.94, 0.07, CREAM, 0.02); b.box(g, x, y, z + t.d / 2 + 0.05, 0.68, 0.76, 0.03, lit ? GLOW : "#8fb9cc", false);
      if ((c + r) % 3 === 1) { b.soft(g, x, y - 0.5, z + t.d / 2 + 0.16, 0.94, 0.12, 0.26, "#c9774f", 0.03); for (let i = 0; i < 4; i++) b.sphere(g, x - 0.33 + i * 0.22, y - 0.38, z + t.d / 2 + 0.18, 0.11, i % 2 ? "#6f9c4e" : "#f28a5a", 0.9); }
    }
    for (let r = 0; r < rows; r++) for (const s of [-0.28, 0, 0.28]) { const y = t.y + (r + 0.55) * (t.h / rows); b.soft(g, t.w / 2 + 0.01, y, z + s * t.d, 0.07, 0.94, 0.86, CREAM, 0.02); b.box(g, t.w / 2 + 0.05, y, z + s * t.d, 0.03, 0.76, 0.68, (r + s * 10) % 2 ? "#8fb9cc" : GLOW, false); }
  });
  // Hiedra en las esquinas y terraza ajardinada.
  for (let i = 0; i < 16; i++) b.sphere(g, -w / 2 + 0.3 + Math.sin(i * 2.1) * 0.3, 0.5 + i * 0.27, front + 0.05, 0.3 - i * 0.008, i % 3 ? "#6f9c4e" : "#86b05e", 0.9).scale.z *= 0.4;
  for (let i = 0; i < 9; i++) b.sphere(g, -w * 0.45 + i * w * 0.112, h * 0.42 + 0.3, front - 0.5, 0.34, i % 2 ? "#7fa857" : "#5f8a45", 0.85);
  // Entrada: arco, escalones, toldo y rótulo.
  b.soft(g, 0, 0.08, front + 0.5, 4.6, 0.16, 1.2, "#cfc2a8", 0.04);
  b.soft(g, 0, 1.24, front + 0.06, 2.5, 2.5, 0.2, "#f2b33d", 0.2); b.box(g, 0, 1.06, front + 0.18, 1.7, 2.1, 0.04, "#3a2c22", false);
  for (const s of [-1, 1]) { b.box(g, s * 0.43, 1.02, front + 0.21, 0.78, 1.96, 0.03, "#7fb0c4", false); b.soft(g, s * 0.12, 1, front + 0.25, 0.05, 0.5, 0.05, "#f2b33d", 0.02); b.taper(g, s * 2, 0.4, front + 0.62, 0.34, 0.26, 0.56, "#c9704a"); b.sphere(g, s * 2, 0.98, front + 0.62, 0.42, "#6f9c4e", 1.05); }
  for (let i = 0; i < 9; i++) b.box(g, (i - 4) * 0.4, 2.72, front + 0.62, 0.4, 0.06, 1.2, i % 2 ? CREAM : "#e8973a").rotation.x = 0.34;
  b.soft(g, 0, 3.72, front + 0.1, 6.2, 1.1, 0.2, "#4a3428", 0.08); blockText(b, g, "EDIFICIO X", 0, 3.72, front + 0.22, 5.4, 0.7, GLOW);
  // Azotea: estanque, antena y banderín.
  b.cylinder(g, -w * 0.12, h * 1.02, -d * 0.1, 0.8, 1, "#c97b4a"); b.taper(g, -w * 0.12, h * 1.02 + 0.75, -d * 0.1, 0.1, 0.92, 0.5, "#8f5341");
  b.cylinder(g, w * 0.16, h * 1.06, -d * 0.1, 0.05, 2.4, STEEL); b.sphere(g, w * 0.16, h * 1.06 + 1.25, -d * 0.1, 0.13, "#e8412f");
};

/** Vecinos altos: cuatro fachadas distintas, con jardín o ropa en la azotea. */
const cityblock: Build = (b, g, f) => {
  const { w, d, h } = f;
  const { wall, trim } = [{ wall: "#e3b59a", trim: "#b5604a" }, { wall: "#bcd3cc", trim: "#4f8076" }, { wall: "#ecd9a8", trim: "#b98a3c" }, { wall: "#c9c3dc", trim: "#6a5f94" }][f.variant % 4];
  b.soft(g, 0, h / 2, 0, w, h, d, wall, 0.1); b.soft(g, 0, h, 0, w + 0.36, 0.24, d + 0.36, trim, 0.05); b.box(g, 0, 0.5, 0, w + 0.06, 1, d + 0.06, trim);
  const rows = Math.round(h / 1.5), cols = Math.round(w / 1.6);
  for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (c - (cols - 1) / 2) * (w - 0.8) / cols * 1.05, y = (r + 0.42) * (h / rows);
    const glass = (c * 5 + r * 3 + f.variant) % 3 ? "#8fb9cc" : GLOW, rail = (c + r + f.variant) % 4 === 0;
    cast(b, g, `vecino|${glass}|${rail && trim}`, x, y, d / 2, (o) => {
      b.soft(o, 0, 0, 0.02, 0.84, 0.92, 0.06, CREAM, 0.02); b.box(o, 0, 0, 0.05, 0.66, 0.74, 0.03, glass, false);
      if (rail) { b.soft(o, 0, -0.46, 0.24, 1, 0.08, 0.4, trim, 0.02); for (let i = 0; i < 5; i++) b.box(o, i * 0.22 - 0.44, -0.24, 0.42, 0.03, 0.36, 0.03, DARK, false); b.sphere(o, 0.24, -0.28, 0.26, 0.15, "#6f9c4e"); }
    });
  }
  if (f.variant % 2) for (let i = 0; i < 7; i++) b.sphere(g, (i - 3) * w * 0.13, h + 0.36, Math.sin(i * 2.4) * d * 0.26, 0.42, i % 2 ? "#6f9c4e" : "#8fb560", 0.85);
  else { for (const s of [-1, 1]) b.cylinder(g, s * w * 0.3, h + 0.6, 0, 0.04, 1.2, WOOD); b.box(g, 0, h + 1.1, 0, w * 0.6, 0.02, 0.02, CREAM, false); ["#d9574a", "#fff6e4", "#5f9fd0", "#f2c43f"].forEach((c, i) => b.box(g, (i - 1.5) * w * 0.13, h + 0.82, 0, w * 0.09, 0.5, 0.03, c)); }
};

/** Fila de lavadoras de carga frontal con la ropa girando dentro. */
const laundry: Build = (b, g, f) => {
  const { w, d, h } = f;
  const n = Math.round(w / 0.9), colors = ["#d9574a", "#f2c43f", "#5f9fd0", "#8fbf7a"];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w / n);
    b.soft(g, x, h / 2, 0, w / n - 0.06, h, d, CREAM, 0.05); b.box(g, x, h - 0.14, d / 2 + 0.01, w / n - 0.14, 0.16, 0.02, "#3f8f9a", false);
    b.cylinder(g, x, h * 0.46, d / 2 + 0.02, 0.29, 0.06, STEEL).rotation.x = Math.PI / 2; b.cylinder(g, x, h * 0.46, d / 2 + 0.05, 0.23, 0.04, "#8fd0e0").rotation.x = Math.PI / 2;
    for (let k = 0; k < 3; k++) b.sphere(g, x + Math.cos(k * 2.1 + i) * 0.1, h * 0.44 + Math.sin(k * 2.1 + i) * 0.09, d / 2 + 0.07, 0.08, colors[(i + k) % 4], 0.8).scale.z *= 0.3;
    b.sphere(g, x + 0.24, h - 0.14, d / 2 + 0.03, 0.035, "#f2c43f");
  }
  b.soft(g, 0, h + 0.03, 0, w + 0.04, 0.06, d + 0.04, "#3f8f9a", 0.02);
  for (const [k, c] of [[-0.3, "#fff6e4"], [-0.24, "#f4a6b8"], [0.2, "#5f9fd0"]] as const) b.soft(g, w * k, h + 0.16, -0.06, 0.42, 0.2, 0.34, c, 0.05);
};
/** Vitrina de joyas: relojes, anillos y un collar sobre terciopelo. */
const jewels: Build = (b, g, f) => {
  const { w, d, h } = f;
  b.soft(g, 0, h * 0.34, 0, w, h * 0.68, d, "#6a4f8a", 0.05); b.soft(g, 0, h * 0.7, 0, w + 0.06, 0.06, d + 0.06, "#f2c43f", 0.02); b.box(g, 0, h * 0.75, 0, w - 0.1, 0.04, d - 0.1, "#3f2f58", false);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * (w / 6.4), c = ["#e8f6fb", "#f28a9a", "#8fe0c0"][i % 3];
    b.hoop(g, x, h * 0.86, 0.05, 0.08, 0.018, "#f2c43f"); b.sphere(g, x, h * 0.86 + 0.1, 0.05, 0.05, c, 1.1);
    if (i % 2) b.soft(g, x, h * 0.84, -0.2, 0.14, 0.18, 0.05, "#d9dee2", 0.03);
  }
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.cylinder(g, s * (w / 2 - 0.04), h * 0.88, k * (d / 2 - 0.04), 0.018, h * 0.3, "#f2c43f");
  b.box(g, 0, h * 1.03, 0, w, 0.03, d, "#d3ecf2"); b.taper(g, 0, h * 1.18, -0.05, 0.1, 0.16, 0.26, CREAM); b.hoop(g, 0, h * 1.2, 0.05, 0.12, 0.022, "#f2c43f").rotation.x = 0.4;
};
/** Estantería de aparatos: pantallas, parlantes, teléfonos y un robot. */
const gadgets: Build = (b, g, f) => {
  const { w, d, h } = f;
  b.soft(g, 0, h / 2, -d / 2 + 0.05, w, h, 0.1, "#2f4f7f", 0.03);
  for (const y of [0.1, 0.62, 1.16]) b.soft(g, 0, y, 0, w, 0.07, d, CREAM, 0.02);
  for (let i = 0; i < 3; i++) { const x = (i - 1) * w * 0.31; b.soft(g, x, 1.46, 0, w * 0.27, 0.46, 0.07, DARK, 0.03); b.box(g, x, 1.46, 0.045, w * 0.24, 0.38, 0.01, ["#7fd0e8", "#f2a65a", "#a9dc8a"][i], false); b.box(g, x, 1.4, 0.055, w * 0.1, 0.12, 0.01, CREAM, false); }
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * w * 0.23; if (i % 2) { b.soft(g, x, 0.86, 0, 0.26, 0.4, 0.26, DARK, 0.04); b.cylinder(g, x, 0.92, 0.14, 0.08, 0.03, STEEL).rotation.x = Math.PI / 2; b.cylinder(g, x, 0.76, 0.14, 0.05, 0.03, STEEL).rotation.x = Math.PI / 2; } else for (const k of [-1, 1]) b.soft(g, x + k * 0.1, 0.78, 0.05, 0.12, 0.24, 0.04, k > 0 ? "#d9574a" : "#5f9fd0", 0.02).rotation.x = -0.2; }
  b.soft(g, -w * 0.3, 0.32, 0, 0.3, 0.3, 0.24, "#f2c43f", 0.05); b.sphere(g, -w * 0.3 - 0.07, 0.36, 0.13, 0.035, DARK); b.sphere(g, -w * 0.3 + 0.07, 0.36, 0.13, 0.035, DARK);
  for (const k of [0, 0.3]) b.soft(g, w * k, 0.3, 0, 0.5, 0.28, 0.3, k ? "#8fbf7a" : "#e9d3b0", 0.03);
};
/** Gradas de flores: cubos por colores, o ramos ya hechos. */
const flowerstand: Build = (b, g, f) => {
  const { w, d } = f;
  for (let r = 0; r < 3; r++) {
    const y = 0.14 + r * 0.26, z = d / 2 - 0.2 - r * 0.32;
    b.soft(g, 0, y, z, w, 0.28 + r * 0.1, 0.32, WOOD, 0.03);
    const n = Math.round(w / 0.42);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (w / n), c = ["#f4a6b8", "#f7cf5b", "#b9a2e0", "#f28a5a", "#fff3dc", "#e8536a"][(i + r * 2 + f.variant) % 6];
      b.taper(g, x, y + 0.24 + r * 0.05, z, 0.13, 0.1, 0.2, f.variant ? "#d9b48a" : STEEL);
      for (let k = 0; k < 4; k++) b.sphere(g, x + Math.cos(k * 1.7) * 0.08, y + 0.44 + r * 0.05 + (k % 2) * 0.06, z + Math.sin(k * 1.7) * 0.08, 0.075, k === 3 ? "#6f9c4e" : c, 0.9);
    }
  }
};
/** Neumáticos apilados y repisa con aceites, faros y un volante. */
const tirerack: Build = (b, g, f) => {
  const { w, d, h } = f;
  for (const s of [-1, 1]) b.box(g, s * (w / 2 - 0.04), h / 2, 0, 0.08, h, d, "#d9812e");
  for (const y of [0.12, 0.86]) { b.box(g, 0, y, 0, w, 0.06, d, STEEL); for (let i = 0; i < 6; i++) { const t = b.hoop(g, (i - 2.5) * w * 0.152, y + 0.34, 0, 0.22, 0.09, DARK); t.rotation.y = Math.PI / 2; } }
  b.box(g, 0, h, 0, w, 0.06, d, STEEL); b.hoop(g, -w * 0.3, h + 0.26, 0, 0.2, 0.035, DARK); b.cylinder(g, -w * 0.3, h + 0.26, 0, 0.06, 0.05, "#d9574a").rotation.x = Math.PI / 2;
  for (const [k, c] of [[-0.04, "#d9574a"], [0.08, "#5f9fd0"], [0.2, "#f2c43f"]] as const) { b.soft(g, w * k, h + 0.17, 0, 0.2, 0.3, 0.16, c, 0.03); b.cylinder(g, w * k + 0.05, h + 0.35, 0, 0.03, 0.06, CREAM); }
  b.cylinder(g, w * 0.36, h + 0.18, 0.05, 0.14, 0.12, "#fff2b8").rotation.x = Math.PI / 2;
};
/** Puesto de cibercafé: escritorio, computador panzón y silla de ruedas chillona. */
const pcdesk: Build = (b, g, f) => {
  const { w, d, h } = f;
  const tone = ["#e8536a", "#3fae8c", "#f2a23c"][f.variant % 3];
  b.soft(g, 0, 0.62, -0.08, w, 0.08, d - 0.16, "#5a4a94", 0.03); for (const s of [-1, 1]) b.soft(g, s * (w / 2 - 0.05), 0.3, -0.08, 0.08, 0.6, d - 0.2, "#4a3c80", 0.02);
  b.soft(g, 0, 0.98, -0.18, 0.72, 0.58, 0.44, "#e6dcc8", 0.07); b.box(g, 0, 1, 0.05, 0.56, 0.42, 0.02, ["#5fd0b0", "#f2a65a", "#8fb4f2"][f.variant % 3], false); b.box(g, -0.1, 1.05, 0.065, 0.2, 0.06, 0.01, CREAM, false); b.box(g, 0.08, 0.94, 0.065, 0.24, 0.06, 0.01, "#2f2a5a", false);
  b.soft(g, 0, 0.68, 0.22, 0.56, 0.04, 0.2, CREAM, 0.02); b.soft(g, 0.42, 0.68, 0.22, 0.1, 0.05, 0.14, tone, 0.02); b.cylinder(g, -0.62, 0.76, 0.1, 0.07, 0.2, tone);
  b.soft(g, w * 0.36, 0.95, -0.2, 0.22, 0.58, 0.42, DARK, 0.03); b.box(g, w * 0.36, 1.05, 0.02, 0.14, 0.03, 0.01, "#7fe0a0", false);
  b.soft(g, 0, h * 0.5 + 0.72, -d / 2 + 0.05, w, 0.5, 0.05, tone, 0.03);
};
/** Barra de hamburguesas con su montaña de ingredientes. */
const burgerbar: Build = (b, g, f) => {
  const { w, d, h } = f;
  b.soft(g, 0, h * 0.44, 0, w, h * 0.88, d, "#d9574a", 0.05); for (let i = 0; i < 6; i++) b.box(g, (i - 2.5) * w / 6, h * 0.4, d / 2 + 0.01, w / 12, h * 0.6, 0.02, CREAM, false); b.soft(g, 0, h * 0.92, 0, w + 0.1, 0.1, d + 0.1, CREAM, 0.03);
  const layers: Array<[string, number, number]> = [["#d99a4e", 0.3, 0.12], ["#6f9c4e", 0.34, 0.05], ["#7a4a30", 0.3, 0.1], ["#f7cf5b", 0.33, 0.03], ["#d9574a", 0.29, 0.05], ["#7a4a30", 0.3, 0.1]];
  let y = h * 0.98;
  for (const [c, r, t] of layers) { b.cylinder(g, 0, y + t / 2, 0, r, t, c); y += t; }
  b.sphere(g, 0, y, 0, 0.32, "#e0a455", 0.62); for (let i = 0; i < 7; i++) b.sphere(g, Math.cos(i * 0.9) * 0.17, y + 0.16, Math.sin(i * 0.9) * 0.17, 0.02, CREAM);
  for (const [k, c] of [[-0.36, "#d9574a"], [-0.27, "#f2c43f"], [0.32, "#8fd0e0"]] as const) { b.taper(g, w * k, h + 0.17, 0.05, 0.05, 0.07, 0.26, c); b.taper(g, w * k, h + 0.34, 0.05, 0.012, 0.045, 0.1, c); }
};

/** Carro bomba: cabina, escalera, mangueras y sirenas. El morro mira al oeste. */
const firetruck: Build = (b, g, f) => {
  const { w, d, h } = f;
  const red = f.variant ? "#2f9460" : "#d9402f";
  b.soft(g, w * 0.12, h * 0.44, 0, w * 0.74, h * 0.56, d, red, 0.08); b.soft(g, -w * 0.36, h * 0.5, 0, w * 0.28, h * 0.68, d, red, 0.12);
  b.box(g, 0, h * 0.3, 0, w * 0.98, 0.1, d + 0.03, CREAM, false); b.soft(g, -w * 0.5, h * 0.24, 0, 0.12, 0.24, d * 0.96, STEEL, 0.04);
  b.box(g, -w * 0.505, h * 0.62, 0, 0.03, h * 0.26, d * 0.8, "#bfe3ee", false); for (const s of [-1, 1]) { b.box(g, -w * 0.37, h * 0.62, s * (d / 2 + 0.005), w * 0.17, h * 0.24, 0.03, "#bfe3ee", false); b.sphere(g, -w * 0.5, h * 0.34, s * d * 0.36, 0.1, "#fff2b8"); b.sphere(g, -w * 0.36, h * 0.88, s * d * 0.28, 0.11, s > 0 ? "#5f9fd0" : "#ff7a5a"); }
  for (const x of [-0.32, 0.1, 0.34]) for (const s of [-1, 1]) { b.cylinder(g, w * x, 0.3, s * d * 0.46, 0.3, 0.2, DARK).rotation.x = Math.PI / 2; b.cylinder(g, w * x, 0.3, s * d * 0.52, 0.14, 0.12, STEEL).rotation.x = Math.PI / 2; }
  // Cortinas metálicas, mangueras y el número de la Compañía.
  for (let i = 0; i < 3; i++) { const x = w * (-0.1 + i * 0.2); b.soft(g, x, h * 0.5, d / 2 + 0.01, w * 0.17, h * 0.34, 0.04, STEEL, 0.02); for (let k = 0; k < 4; k++) b.box(g, x, h * (0.39 + k * 0.07), d / 2 + 0.035, w * 0.16, 0.015, 0.01, "#8f969c", false); }
  blockText(b, g, f.variant ? "33" : "19", -w * 0.37, h * 0.36, d / 2 + 0.02, 0.4, 0.26, "#f2c43f");
  for (const s of [-1, 1]) b.soft(g, w * 0.08, h * 0.86, s * 0.26, w * 0.84, 0.08, 0.08, CREAM, 0.02); for (let i = 0; i < 9; i++) b.box(g, w * (-0.3 + i * 0.095), h * 0.86, 0, 0.05, 0.05, 0.5, CREAM);
  b.hoop(g, w * 0.42, h * 0.8, 0, 0.24, 0.07, "#efe0b8").rotation.y = Math.PI / 2;
};
/** Bandeja de práctica: cada letra con lo suyo. */
export const PAD_TYPES = ["A", "B", "C", "D", "K"] as const;
const drillpad: Build = (b, g, f) => {
  const { w, d } = f, color = ["#5f9a4c", "#d9402f", "#3f7fbf", "#e0a02f", "#7a5a9a"][f.variant % 5];
  b.soft(g, 0, 0.08, 0, w, 0.16, d, DARK, 0.03); b.soft(g, 0, 0.3, 0, w * 0.86, 0.28, d * 0.86, STEEL, 0.04); b.box(g, 0, 0.45, 0, w * 0.74, 0.02, d * 0.74, "#4a4f55", false);
  b.soft(g, 0, 0.3, d * 0.44, 0.3, 0.24, 0.03, color, 0.03); blockText(b, g, "ABCDK"[f.variant % 5], 0, 0.3, d * 0.46, 0.14, 0.17, CREAM);
  if (f.variant === 0) for (let i = 0; i < 4; i++) b.soft(g, 0, 0.52 + (i >> 1) * 0.12, (i % 2 ? 0.14 : -0.14) * (i > 1 ? 0.6 : 1), w * 0.6, 0.1, 0.12, WOOD, 0.02).rotation.y = i > 1 ? 1.2 : 0;
  else if (f.variant === 1) { b.cylinder(g, -0.12, 0.62, 0, 0.17, 0.34, "#d9402f"); b.cylinder(g, 0.2, 0.48, 0.08, 0.2, 0.02, "#6d5a94", false); }
  else if (f.variant === 2) { b.soft(g, 0, 0.66, 0, 0.44, 0.42, 0.24, "#aeb6bb", 0.03); b.box(g, 0, 0.68, 0.13, 0.32, 0.28, 0.01, "#2f3a44", false); b.sphere(g, 0.1, 0.72, 0.14, 0.03, "#7fe0a0"); }
  else if (f.variant === 3) for (let i = 0; i < 7; i++) b.hoop(g, Math.cos(i * 0.9) * 0.18, 0.52 + (i % 3) * 0.05, Math.sin(i * 0.9) * 0.16, 0.07, 0.018, "#d9dee2").rotation.x = i;
  else { b.cylinder(g, 0, 0.52, 0, 0.25, 0.1, DARK); b.cylinder(g, 0, 0.575, 0, 0.21, 0.01, "#e0b04a", false); b.box(g, 0.36, 0.55, 0, 0.3, 0.04, 0.06, DARK); }
};
/** Pizarra con los cinco desafíos y sus medallas. */
const drillboard: Build = (b, g, f) => {
  const { w, h } = f;
  for (const s of [-1, 1]) b.box(g, s * w * 0.44, h / 2, 0, 0.08, h, 0.1, WOOD);
  b.soft(g, 0, h * 0.66, 0, w, h * 0.6, 0.1, "#2f4a40", 0.04); b.soft(g, 0, h, 0, w + 0.12, 0.1, 0.16, "#d9402f", 0.03); b.soft(g, 0, h * 0.36, 0.08, w, 0.06, 0.14, WOOD, 0.02);
  for (let i = 0; i < 5; i++) { const y = h * (0.88 - i * 0.105); b.sphere(g, -w * 0.38, y, 0.06, 0.045, ["#5f9a4c", "#7a5a9a", "#e0a02f", "#5f9fd0", "#d9402f"][i], 1).scale.z *= 0.4; b.box(g, w * 0.02, y, 0.055, w * (0.5 - (i % 3) * 0.07), 0.035, 0.01, CREAM, false); b.sphere(g, w * 0.4, y, 0.06, 0.04, "#f2c43f").scale.z *= 0.4; }
};

export const DOWNTOWN_FURNITURE: Partial<Record<FurnitureKind, Build>> = { storefront, xtower, cityblock, laundry, jewels, gadgets, flowerstand, tirerack, pcdesk, burgerbar, firetruck, drillpad, drillboard };
