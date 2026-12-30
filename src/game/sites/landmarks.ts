import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

/**
 * Lo que da carácter a los mundos abiertos: las fachadas por las que se entra a
 * cada interior, y los adornos que solo hay en ellos. La puerta de una fachada
 * queda siempre en el centro de su cara sur.
 */
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const WOOD = "#8a5f3d";
const GLOW = "#ffe2a0";
const BLOOMS = [["#f4a6b8", "#ffd6de", "#e8708f"], ["#f7cf5b", "#fff2b8", "#f2a23c"], ["#b9a2e0", "#e4d8f7", "#8a6fc0"], ["#f28a5a", "#ffd0a8", "#d9573f"], ["#9fd0ea", "#e6f5fb", "#5f9fd0"]];

/** Lo que se mece o gira no se funde con el resto. */
function moving(g: THREE.Object3D, x: number, y: number, z: number, data: { spin?: number; sway?: number; phase?: number; axis?: "z" }, make: (part: THREE.Group) => void) {
  const part = new THREE.Group();
  part.position.set(x, y, z);
  Object.assign(part.userData, data);
  make(part);
  part.traverse((o) => { o.userData.dynamic = true; });
  g.add(part);
}
/** Ventana con marco, cruceta, luz cálida y jardinera. */
function pane(b: Builder, g: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, frame: string, glow = GLOW, box = -1) {
  b.soft(g, x, y, z, w + 0.2, h + 0.2, 0.1, frame, 0.04);
  b.box(g, x, y, z + 0.05, w, h, 0.04, glow, false);
  b.box(g, x, y, z + 0.08, 0.06, h, 0.03, frame, false); b.box(g, x, y + h * 0.12, z + 0.08, w, 0.06, 0.03, frame, false);
  if (box < 0) return;
  b.soft(g, x, y - h / 2 - 0.16, z + 0.2, w + 0.16, 0.2, 0.3, WOOD, 0.04);
  const n = Math.max(3, Math.round(w / 0.24));
  for (let i = 0; i < n; i++) b.sphere(g, x - w / 2 + (i + 0.5) * w / n, y - h / 2 + 0.02 + (i % 2) * 0.05, z + 0.22, 0.12, i % 3 === 1 ? "#6f9c4e" : BLOOMS[box % 5][i % 3], 0.85);
}
/** Toldo a rayas con su cenefa. */
function awning(b: Builder, g: THREE.Object3D, x: number, y: number, z: number, w: number, d: number, main: string) {
  const n = Math.max(4, Math.round(w / 0.5));
  for (let i = 0; i < n; i++) {
    const [px, color] = [x - w / 2 + (i + 0.5) * w / n, i % 2 ? "#fffaf0" : main];
    b.soft(g, px, y, z + d / 2, w / n + 0.01, 0.07, d, color, 0.02).rotation.x = 0.28;
    b.sphere(g, px, y - d * 0.15 - 0.04, z + d * 0.97, w / n / 2, color, 0.9).scale.z *= 0.35;
  }
}
/** Puerta doble acristalada, con escalón y felpudo. */
function doors(b: Builder, g: THREE.Object3D, z: number, w: number, h: number, frame: string, leaf: string, mat: string) {
  b.soft(g, 0, 0.09, z + 0.7, w + 1.1, 0.18, 1.5, "#cbbfa8", 0.05);
  b.soft(g, 0, 0.2, z + 0.85, w * 0.8, 0.04, 0.7, mat, 0.01);
  b.soft(g, 0, h / 2 + 0.14, z + 0.02, w + 0.36, h + 0.24, 0.14, frame, 0.05);
  for (const s of [-1, 1]) {
    b.soft(g, s * w / 4, h / 2 + 0.14, z + 0.09, w / 2 - 0.05, h, 0.08, leaf, 0.04);
    b.box(g, s * w / 4, h * 0.6 + 0.14, z + 0.14, w / 2 - 0.34, h * 0.56, 0.03, "#ffe9b8", false);
    b.cylinder(g, s * 0.13, h * 0.46, z + 0.17, 0.03, 0.42, "#d8b25a");
  }
}
const potted = (b: Builder, g: THREE.Object3D, x: number, z: number, i: number, pot = "#c9724a") => {
  b.taper(g, x, 0.26, z, 0.2, 0.3, 0.5, pot, 12);
  b.sphere(g, x, 0.76, z, 0.36, i % 2 ? "#6f9c4e" : "#5f8f52", 1.05);
  for (let k = 0; k < 6; k++) b.sphere(g, x + Math.cos(k * 1.05) * 0.3, 0.76 + Math.sin(k * 2.2) * 0.2, z + Math.sin(k * 1.05) * 0.3, 0.075, BLOOMS[i % 5][k % 3]);
};

/** Minimarket de Eucalipto: escaparates con luz, toldo y un koala dormido en el tejado. */
const shopfront: Build = (b, g, f) => {
  const { w, d } = f;
  const [z, high] = [d / 2, 3];
  b.soft(g, 0, 0.12, 0.1, w + 0.5, 0.24, d + 0.6, "#bdb4a2", 0.05);
  b.soft(g, 0, high / 2 + 0.2, 0, w, high, d, "#fbeed2", 0.12);
  b.box(g, 0, 0.55, 0, w + 0.06, 0.6, d + 0.06, "#7fb59a");
  b.soft(g, 0, high + 0.32, 0, w + 0.7, 0.36, d + 0.7, "#4f8f7a", 0.1); b.soft(g, 0, high + 0.54, 0, w + 0.2, 0.16, d + 0.2, "#6fb094", 0.06);
  for (const s of [-1, 1]) {
    const x = s * w * 0.3;
    pane(b, g, x, 1.55, z, w * 0.3, 1.5, "#fffaf0", "#fff0c4");
    // Lo que se ve dentro: botellas, latas y una torre de naranjas.
    for (let i = 0; i < 8; i++) b.cylinder(g, x - w * 0.13 + i * w * 0.037, 1.02 + (i % 2) * 0.03, z + 0.1, 0.07, 0.3 + (i % 3) * 0.08, ["#e8742e", "#5f9fd0", "#8fbf5a", "#f2c43f"][i % 4]);
    for (let i = 0; i < 6; i++) b.sphere(g, x - w * 0.1 + i * w * 0.04, 1.6, z + 0.1, 0.09, s > 0 ? "#f2a23c" : "#d9573f");
    awning(b, g, x, 2.72, z, w * 0.36, 1, "#d9573f");
    potted(b, g, s * 1.75, z + 0.7, s > 0 ? 1 : 3);
    pane(b, g, 0, 1.6, -z - 0.02, 0.01, 0.01, "#fffaf0");
    for (const k of [-0.24, 0.24]) { b.soft(g, s * (w / 2 + 0.02), 1.7, k * d, 0.1, 1, 1.2, "#fffaf0", 0.04); b.box(g, s * (w / 2 + 0.07), 1.7, k * d, 0.04, 0.82, 1, GLOW, false); }
  }
  doors(b, g, z, 1.9, 2, "#fffaf0", "#4f8f7a", "#c9573f");
  awning(b, g, 0, 2.72, z, 2.5, 1.2, "#4f8f7a");
  // Rótulo: una hoja de eucalipto encendida.
  b.soft(g, 0, high + 1, z - 0.3, 3.4, 0.9, 0.26, "#fffaf0", 0.2); b.soft(g, 0, high + 1, z - 0.17, 3, 0.6, 0.08, "#ffcf6a", 0.14);
  for (let i = -2; i <= 2; i++) { const leaf = b.sphere(g, i * 0.52, high + 1, z - 0.1, 0.2, "#4f8f7a", 0.55); leaf.scale.z *= 0.3; leaf.rotation.z = 0.7; }
  // El koala, abrazado a la chimenea del aire.
  const [kx, kz, ky] = [w * 0.24, -d * 0.12, high + 0.6];
  b.cylinder(g, kx + 0.7, ky + 0.6, kz, 0.3, 1.5, "#e7dfcf"); b.taper(g, kx + 0.7, ky + 1.44, kz, 0.42, 0.2, 0.24, "#c9573f", 12);
  b.sphere(g, kx, ky + 0.42, kz, 0.62, "#9aa3ad", 0.85); b.sphere(g, kx + 0.16, ky + 1.02, kz + 0.2, 0.52, "#aab3bc", 0.92);
  for (const s of [-1, 1]) { b.sphere(g, kx + 0.16 + s * 0.48, ky + 1.36, kz + 0.14, 0.24, "#aab3bc"); b.sphere(g, kx + 0.16 + s * 0.48, ky + 1.36, kz + 0.26, 0.15, "#f2dde0"); b.box(g, kx + 0.16 + s * 0.2, ky + 1.08, kz + 0.7, 0.16, 0.035, 0.03, "#3a3a42", false); b.sphere(g, kx + 0.5, ky + 0.5 + s * 0.16, kz + 0.42, 0.16, "#8b949e"); }
  b.sphere(g, kx + 0.16, ky + 0.96, kz + 0.72, 0.13, "#3a3a42", 1.25); b.sphere(g, kx - 0.1, ky + 0.36, kz + 0.42, 0.34, "#e6eaee", 0.9);
  b.soft(g, -w * 0.3, high + 0.86, -d * 0.2, 1.7, 0.6, 1.2, "#d9dee2", 0.08); moving(g, -w * 0.3, high + 0.86, -d * 0.2 + 0.63, { spin: 2.4 }, (p) => { for (let i = 0; i < 3; i++) b.box(p, 0, 0, 0, 0.8, 0.1, 0.03, "#7c868f").rotation.z = i * 1.05; });
};

/** Taller de Chispita: tejado en sierra, dos portones y una llave inglesa enorme. */
const garagefront: Build = (b, g, f) => {
  const { w, d } = f;
  const [z, high] = [d / 2, 3.1];
  b.soft(g, 0, 0.12, 0.1, w + 0.5, 0.24, d + 0.6, "#a8a39c", 0.05);
  b.soft(g, 0, high / 2 + 0.2, 0, w, high, d, "#d9c9e6", 0.1); b.box(g, 0, 0.6, 0, w + 0.06, 0.7, d + 0.06, "#8a76a8");
  for (let i = 0; i < 40; i++) b.box(g, ((i * 37) % 100 / 100 - 0.5) * w * 0.96, 1.1 + ((i * 53) % 10) * 0.2, z + 0.01, 0.4, 0.13, 0.02, i % 2 ? "#cbb8dc" : "#e6d9f0", false);
  // Dientes de sierra con cristal al norte.
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * w / 3;
    b.soft(g, x - 0.2, high + 0.72, 0, w / 3 + 0.3, 0.16, d + 0.5, "#6f5f8f", 0.04).rotation.z = 0.34;
    b.soft(g, x - w / 6 + 0.12, high + 0.72, 0, 0.12, 1.1, d + 0.3, "#c9e6ee", 0.03);
    b.soft(g, x, high + 0.36, 0, w / 3, 0.4, d, "#d9c9e6", 0.03);
  }
  for (const s of [-1, 1]) {
    const x = s * w * 0.32;
    b.soft(g, x, 1.45, z + 0.02, w * 0.28 + 0.3, 2.5, 0.14, "#f2c43f", 0.05);
    b.box(g, x, 1.38, z + 0.1, w * 0.28, 2.3, 0.05, s > 0 ? "#3a3543" : "#eef0f4");
    if (s < 0) for (let i = 0; i < 6; i++) b.box(g, x, 0.5 + i * 0.36, z + 0.14, w * 0.27, 0.04, 0.03, "#b9bdc9", false);
    else {
      // El portón abierto enseña lo que hay dentro: un coche a medio arreglar.
      b.box(g, x, 2.4, z + 0.14, w * 0.27, 0.34, 0.06, "#eef0f4", false); b.box(g, x, 2, z + 0.13, w * 0.24, 0.06, 0.03, "#ffd98a", false);
      b.soft(g, x, 0.75, z + 0.16, 1.9, 0.5, 0.2, "#d9573f", 0.09); b.soft(g, x, 1.1, z + 0.16, 1.3, 0.42, 0.18, "#d9573f", 0.12); b.box(g, x, 1.12, z + 0.26, 1.05, 0.26, 0.02, "#bfe3ee", false);
      for (const k of [-1, 1]) b.sphere(g, x + k * 0.72, 0.8, z + 0.27, 0.12, "#fff2b8");
    }
    b.cylinder(g, s * (w / 2 + 0.36), 0.32, z - 0.9, 0.44, 0.24, "#33343a"); b.cylinder(g, s * (w / 2 + 0.36), 0.56, z - 0.9, 0.42, 0.24, "#3d3e45"); b.sphere(g, s * (w / 2 + 0.36), 0.78, z - 0.9, 0.3, BLOOMS[3][0], 0.7);
  }
  doors(b, g, z, 1.5, 2, "#f2c43f", "#d9573f", "#5a4a78");
  // Llave inglesa cruzada sobre un neumático.
  const y = high + 1.5;
  b.hoop(g, 0, y, z - 0.5, 0.86, 0.26, "#33343a"); b.cylinder(g, 0, y, z - 0.5, 0.62, 0.2, "#d9dee2").rotation.x = Math.PI / 2;
  const key = new THREE.Group(); key.position.set(0, y, z - 0.2); key.rotation.z = -0.7; g.add(key);
  b.soft(key, 0, 0, 0, 2.6, 0.26, 0.16, "#f2c43f", 0.07); for (const s of [-1, 1]) { b.cylinder(key, s * 1.36, 0, 0, 0.34, 0.16, "#f2c43f").rotation.x = Math.PI / 2; b.box(key, s * 1.62, 0, 0.02, 0.36, 0.22, 0.2, "#33343a", false); }
};

/** LomitosAlpaso: casona de dos aguas con hiedra, chimenea y una sartén de cobre gigante. */
const dinerfront: Build = (b, g, f) => {
  const { w, d, h } = f;
  const [z, high] = [d / 2, 3.3];
  const rise = h - high - 0.4;
  b.soft(g, 0, 0.14, 0.1, w + 0.7, 0.28, d + 0.8, "#b7a88f", 0.06);
  b.soft(g, 0, high / 2 + 0.2, 0, w, high, d, "#fdebcb", 0.1); b.box(g, 0, 0.62, 0, w + 0.08, 0.76, d + 0.08, "#b9836a");
  for (let i = 0; i < 46; i++) b.soft(g, ((i * 41) % 97 / 97 - 0.5) * w, 0.4 + (i % 3) * 0.22, z + 0.05, 0.42, 0.17, 0.04, ["#c99a80", "#a8705a", "#d9b096"][i % 3], 0.03);
  // Entramado de madera y tejado de tejas.
  for (let i = 0; i <= 6; i++) b.box(g, -w / 2 + i * w / 6, high * 0.62, z + 0.03, 0.18, high * 0.84, 0.08, WOOD);
  b.box(g, 0, high + 0.08, z + 0.03, w, 0.2, 0.1, WOOD);
  const run = Math.hypot(rise, z + 0.7); const slope = Math.atan2(rise, z + 0.7);
  for (const s of [-1, 1]) {
    b.soft(g, 0, high + 0.2 + rise / 2, s * (z + 0.7) / 2, w + 1.1, 0.2, run, "#c25a43", 0.05).rotation.x = s * slope;
    for (let i = 1; i < 8; i++) b.soft(g, 0, high + 0.34 + rise * (1 - i / 8), s * (z + 0.7) * i / 8, w + 1.12, 0.09, 0.2, i % 2 ? "#d9735a" : "#b04c38", 0.03).rotation.x = s * slope;
    b.gable(g, s * w / 2, high + 0.2, 0, d, rise * 0.94, 0.14, "#fdebcb").rotation.y = Math.PI / 2;
    b.sphere(g, s * (w / 2 + 0.05), high + rise * 0.42, 0, 0.5, GLOW).scale.x *= 0.14; b.hoop(g, s * (w / 2 + 0.08), high + rise * 0.42, 0, 0.52, 0.07, WOOD).rotation.y = Math.PI / 2;
    for (const k of [0.22, 0.4]) pane(b, g, s * w * k, 1.9, z, 1.7, 1.3, WOOD, GLOW, s > 0 ? 0 : 3);
    potted(b, g, s * 2.1, z + 0.8, s > 0 ? 0 : 1, "#4f7f9c");
    for (const k of [-0.25, 0.25]) { b.soft(g, s * (w / 2 + 0.03), 1.9, k * d, 0.1, 1.3, 1.6, WOOD, 0.04); b.box(g, s * (w / 2 + 0.08), 1.9, k * d, 0.04, 1.1, 1.4, GLOW, false); }
    // Buhardillas con cortina.
    const [bx, by, bz] = [s * w * 0.27, high + rise * 0.5, z * 0.62];
    b.soft(g, bx, by, bz, 1.7, 1.3, 1.6, "#fdebcb", 0.05); pane(b, g, bx, by + 0.02, bz + 0.8, 0.9, 0.8, WOOD, GLOW, 2);
    for (const k of [-1, 1]) b.soft(g, bx + k * 0.5, by + 0.86, bz + 0.1, 1.3, 0.14, 1.9, "#b04c38", 0.04).rotation.z = -k * 0.62;
  }
  b.soft(g, 0, h - 0.16, 0, w + 1.2, 0.2, 0.4, "#8f3d2c", 0.07);
  // Chimenea de piedra, y el humo que siempre sale.
  const cx = -w * 0.36; const cz = -d * 0.14;
  b.soft(g, cx, h - 0.5, cz, 1.3, 3.2, 1.3, "#b7a88f", 0.1); b.soft(g, cx, h + 1.1, cz, 1.6, 0.24, 1.6, "#8d7d66", 0.06);
  for (let i = 0; i < 9; i++) b.soft(g, cx + ((i * 5) % 3 - 1) * 0.38, h - 0.6 + Math.floor(i / 3) * 0.55, cz + 0.65, 0.34, 0.26, 0.06, i % 2 ? "#cfc2ab" : "#9d8d76", 0.05);
  moving(g, cx, h + 1.4, cz, { sway: 0.1, phase: 1, axis: "z" }, (p) => { for (let i = 0; i < 4; i++) b.sphere(p, Math.sin(i * 1.3) * 0.24 + i * 0.12, 0.2 + i * 0.52, 0, 0.26 + i * 0.1, "#fbf6ec", 0.85); });
  doors(b, g, z, 2.1, 2.2, WOOD, "#b5452f", "#7a5a3a"); awning(b, g, 0, 2.95, z, 3.4, 1.4, "#b5452f");
  // La sartén: se ve desde el monte.
  moving(g, 0, high + rise * 0.62, z + 0.5, { sway: 0.05, phase: 0, axis: "z" }, (p) => {
    b.cylinder(p, 0, 0, 0, 1.15, 0.24, "#c9743c").rotation.x = Math.PI / 2; b.cylinder(p, 0, 0, 0.1, 0.98, 0.1, "#3f3a3a").rotation.x = Math.PI / 2; b.hoop(p, 0, 0, 0.13, 1.1, 0.07, "#e89a5a");
    b.soft(p, 1.9, 0.3, 0, 1.7, 0.24, 0.16, "#8a5f3d", 0.08).rotation.z = 0.16;
    b.sphere(p, -0.1, 0, 0.18, 0.62, "#fffaf0").scale.z *= 0.14; b.sphere(p, 0.02, 0.06, 0.24, 0.27, "#f7b52f").scale.z *= 0.4;
  });
  // Hiedra que sube por la esquina.
  for (let i = 0; i < 34; i++) { const t = i / 34; b.sphere(g, w / 2 - 0.2 - Math.abs(Math.sin(i * 2.1)) * 1.5 * (1 - t), 0.5 + t * high, z + 0.12, 0.17 + (i % 3) * 0.05, ["#5f8f52", "#76a45c", "#4f7f48"][i % 3], 0.8).scale.z *= 0.55; }
};

/** Nube Oscura: cristal frío, torres de luces y su nube con rayo en el tejado. */
const datafront: Build = (b, g, f) => {
  const { w, d } = f;
  const [z, high] = [d / 2, 4];
  b.soft(g, 0, 0.12, 0.1, w + 0.6, 0.24, d + 0.7, "#a9b0b8", 0.05);
  b.soft(g, 0, high / 2 + 0.2, 0, w, high, d, "#eef3f7", 0.3); b.soft(g, 0, high + 0.3, 0, w + 0.3, 0.3, d + 0.3, "#4f7fae", 0.12);
  b.box(g, 0, 2.2, z + 0.02, w * 0.62, 2.9, 0.06, "#9fd0ea");
  for (let i = 0; i <= 10; i++) b.box(g, -w * 0.31 + i * w * 0.062, 2.2, z + 0.07, 0.07, 2.9, 0.05, "#fbfdff", false);
  for (const y of [1.6, 2.7]) b.box(g, 0, y, z + 0.07, w * 0.62, 0.07, 0.05, "#fbfdff", false);
  for (const s of [-1, 1]) {
    // Torres de servidores a la vista: cada fila, su color.
    const x = s * w * 0.41;
    b.soft(g, x, 2.6, z - 0.7, w * 0.14, 5, 2.2, "#2f3f56", 0.16); b.soft(g, x, 5.16, z - 0.7, w * 0.15, 0.2, 2.4, "#4f7fae", 0.06);
    for (let r = 0; r < 8; r++) { b.box(g, x, 0.8 + r * 0.54, z + 0.41, w * 0.12, 0.4, 0.04, "#40536e", false); for (let i = 0; i < 6; i++) b.sphere(g, x - w * 0.046 + i * w * 0.0185, 0.8 + r * 0.54, z + 0.44, 0.055, ["#f2a23c", "#7fe0a0", "#c08af0", "#ff7a6a"][(r + (i * r) % 3) % 4]); }
    // Ventiladores del tejado.
    b.cylinder(g, s * w * 0.24, high + 0.62, -d * 0.16, 1.1, 0.5, "#d3dce4");
    moving(g, s * w * 0.24, high + 0.92, -d * 0.16, {}, (p) => { p.rotation.x = -Math.PI / 2; const fan = new THREE.Group(); fan.userData.spin = 3.2 * s; for (let i = 0; i < 4; i++) b.box(fan, 0, 0, 0, 1.8, 0.3, 0.05, "#7f98ad").rotation.z = i * Math.PI / 4; p.add(fan); });
    for (const k of [-0.25, 0.15]) { b.soft(g, s * (w / 2 + 0.02), 2.3, k * d, 0.1, 1.8, 2, "#4f7fae", 0.05); b.box(g, s * (w / 2 + 0.07), 2.3, k * d, 0.04, 1.6, 1.8, "#bfe3f2", false); }
    potted(b, g, s * 2, z + 0.8, s > 0 ? 4 : 2, "#7f98ad");
  }
  doors(b, g, z, 2.1, 2.2, "#4f7fae", "#dfeaf2", "#3f5f7f");
  b.soft(g, 0, 2.78, z + 0.7, 3.6, 0.16, 1.6, "#4f7fae", 0.06);
  // La nube: oscura, enorme y con cara de lunes.
  moving(g, 0, high + 2, z * 0.4, { sway: 0.04, phase: 0, axis: "z" }, (p) => {
    for (const [x, y, r, c] of [[-1.5, 0, 0.9, "#5a6478"], [-0.5, 0.5, 1.2, "#667086"], [0.8, 0.42, 1.1, "#5f697f"], [1.8, -0.05, 0.8, "#525c70"], [0.1, -0.2, 1, "#5a6478"]] as const) b.sphere(p, x, y, 0, r, c, 0.86);
    for (const s of [-1, 1]) { b.sphere(p, s * 0.42, 0.34, 1.08, 0.14, "#fffaf0"); b.sphere(p, s * 0.42, 0.31, 1.18, 0.07, "#23252e"); b.box(p, s * 0.42, 0.56, 1.14, 0.36, 0.07, 0.05, "#2f3646", false).rotation.z = s * 0.4; }
    b.hoop(p, 0, -0.2, 1.02, 0.2, 0.04, "#2f3646", Math.PI);
    b.box(p, 0.1, -1.08, 0.5, 0.3, 0.7, 0.14, "#ffd23f").rotation.z = -0.5; b.box(p, -0.06, -1.5, 0.5, 0.26, 0.7, 0.14, "#ffd23f").rotation.z = -0.5;
  });
};

/** La Fundidora: ladrillo, tres chimeneas, ventanal encendido y un reloj de engranajes. */
const forgefront: Build = (b, g, f) => {
  const { w, d, h } = f;
  const [z, high] = [d / 2, 4.2];
  b.soft(g, 0, 0.14, 0.1, w + 0.6, 0.28, d + 0.7, "#8f7f76", 0.05);
  b.soft(g, 0, high / 2 + 0.2, 0, w, high, d, "#b5654c", 0.08); b.box(g, 0, 0.6, 0, w + 0.08, 0.8, d + 0.08, "#5a4a4a");
  for (let i = 0; i < 90; i++) b.box(g, ((i * 61) % 101 / 101 - 0.5) * w * 0.97, 1.1 + ((i * 29) % 15) * 0.21, z + 0.01, 0.46, 0.14, 0.02, ["#c97a5e", "#a05540", "#d08a6c"][i % 3], false);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * w / 4;
    b.soft(g, x - 0.2, high + 0.8, 0, w / 4 + 0.36, 0.18, d + 0.6, "#4f4650", 0.04).rotation.z = 0.36;
    b.soft(g, x - w / 8 + 0.1, high + 0.8, 0, 0.14, 1.3, d + 0.3, "#ffb35a", 0.03);
    b.soft(g, x, high + 0.4, 0, w / 4, 0.42, d, "#b5654c", 0.03);
    b.box(g, (i - 1.5) * w / 4 - w / 8, high / 2 + 0.2, z + 0.08, 0.34, high, 0.24, "#8f4a38");
  }
  for (const s of [-1, 1]) {
    // Ventanal en arco: dentro, todo arde como debe.
    const x = s * w * 0.27;
    b.box(g, x, 1.9, z + 0.06, 3, 2, 0.08, "#ff9a3c", false); b.cylinder(g, x, 2.9, z + 0.05, 1.5, 0.08, "#ffb04a").rotation.x = Math.PI / 2;
    b.hoop(g, x, 2.9, z + 0.1, 1.54, 0.12, "#4f4650", Math.PI); for (let i = -2; i <= 2; i++) b.box(g, x + i * 0.75, 2.2, z + 0.12, 0.09, 2.7, 0.05, "#4f4650", false); for (const y of [1.2, 2, 2.9]) b.box(g, x, y, z + 0.12, 3.1, 0.09, 0.05, "#4f4650", false);
    b.sphere(g, x - 0.4, 1.4, z + 0.09, 0.5, "#ffe08a", 0.9).scale.z *= 0.1;
    potted(b, g, s * 2.1, z + 0.8, s > 0 ? 1 : 3, "#5a4a4a");
    for (const k of [-0.25, 0.2]) { b.soft(g, s * (w / 2 + 0.02), 2.2, k * d, 0.1, 1.7, 2, "#4f4650", 0.05); b.box(g, s * (w / 2 + 0.07), 2.2, k * d, 0.04, 1.5, 1.8, "#ffb04a", false); }
  }
  for (const [i, x] of [-0.34, -0.12, 0.3].entries()) {
    const tall = h - i * 0.9; const px = x * w;
    b.taper(g, px, tall / 2 + 1, -d * 0.24, 0.86, 0.6, tall, "#a05540", 14); b.cylinder(g, px, tall + 0.96, -d * 0.24, 0.72, 0.28, "#4f4650"); b.cylinder(g, px, tall + 1.12, -d * 0.24, 0.5, 0.08, "#ffb04a"); b.cylinder(g, px, tall * 0.76 + 1, -d * 0.24, 0.72, 0.18, "#f0dfc0");
    moving(g, px, tall + 1.3, -d * 0.24, { sway: 0.12, phase: i * 1.7, axis: "z" }, (p) => { for (let k = 0; k < 3; k++) b.sphere(p, k * 0.2, 0.2 + k * 0.6, 0, 0.36 + k * 0.14, "#cfc4c0", 0.85); });
  }
  doors(b, g, z, 2.3, 2.3, "#4f4650", "#e0a23a", "#4a3f42");
  // Reloj de engranajes: uno grande, y el pequeño que lo mueve.
  const gear = (p: THREE.Object3D, r: number, n: number, color: string) => { b.cylinder(p, 0, 0, 0, r, 0.18, color).rotation.x = Math.PI / 2; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; b.box(p, Math.cos(a) * r, Math.sin(a) * r, 0, r * 0.3, r * 0.24, 0.18, color).rotation.z = a; } };
  moving(g, 0, high + 1.4, z + 0.1, { spin: 0.25 }, (p) => gear(p, 1.2, 12, "#d8a23c")); b.cylinder(g, 0, high + 1.4, z + 0.22, 0.86, 0.06, "#fff6e0").rotation.x = Math.PI / 2;
  b.box(g, 0, high + 1.62, z + 0.28, 0.08, 0.5, 0.03, "#3a3034", false); b.box(g, 0.2, high + 1.4, z + 0.28, 0.42, 0.08, 0.03, "#3a3034", false); moving(g, 1.68, high + 0.78, z + 0.07, { spin: -0.5 }, (p) => gear(p, 0.58, 7, "#b5663a"));
};

/** Farola: de calle, de papel, de fibra o de forja. */
const streetlamp: Build = (b, g, f) => {
  const { h, variant } = f;
  const [post, cap, light] = [["#4f6f6a", "#3f5a56", "#ffe9a8"], [WOOD, "#b5452f", "#ffd98a"], ["#e6edf2", "#4f7fae", "#c9f2ff"], ["#3f3a40", "#b5663a", "#ffbf6a"]][variant % 4];
  b.taper(g, 0, 0.12, 0, 0.24, 0.16, 0.24, cap, 12); b.taper(g, 0, h * 0.44, 0, 0.07, 0.05, h * 0.86, post, 8);
  b.tube(g, [[0, h * 0.8, 0], [0.06, h * 0.98, 0], [0.34, h, 0], [0.5, h * 0.9, 0]], 0.04, post);
  if (variant % 4 === 1) { b.sphere(g, 0.5, h * 0.74, 0, 0.26, light, 1.15); for (const y of [0.16, -0.24]) b.cylinder(g, 0.5, h * 0.74 + y * 1.1, 0, 0.13, 0.05, cap); }
  else { b.taper(g, 0.5, h * 0.88, 0, 0.26, 0.06, 0.16, cap, 10); b.sphere(g, 0.5, h * 0.8, 0, 0.18, light, 1.1); }
  // Cesta colgante con flores.
  b.tube(g, [[0, h * 0.62, 0], [-0.2, h * 0.7, 0], [-0.36, h * 0.6, 0]], 0.03, post); b.sphere(g, -0.36, h * 0.5, 0, 0.19, WOOD, 0.7);
  for (let i = 0; i < 7; i++) b.sphere(g, -0.36 + Math.cos(i * 0.9) * 0.16, h * 0.55 + (i % 2) * 0.05, Math.sin(i * 0.9) * 0.16, 0.09, i % 3 ? BLOOMS[(variant + 1) % 5][i % 3] : "#6f9c4e");
};

/** Arriate: piedras alrededor y tres alturas de flor. */
const flowerbed: Build = (b, g, f) => {
  const { w, d, variant } = f;
  const tones = BLOOMS[variant % 5];
  const soil = b.cylinder(g, 0, 0.1, 0, 0.5, 0.16, "#6b4f36"); soil.scale.set(w, 0.16, d);
  const n = Math.round((w + d) * 2.4);
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; b.sphere(g, Math.cos(a) * w / 2, 0.1, Math.sin(a) * d / 2, 0.15 + (i % 3) * 0.02, i % 2 ? "#cfc6b6" : "#b5ab9a", 0.8); }
  for (let i = 0; i < 26; i++) {
    const [a, r] = [i * 2.4, Math.sqrt((i + 0.5) / 26) * 0.42];
    const [x, z] = [Math.cos(a) * r * w, Math.sin(a) * r * d];
    const tall = 0.62 - r * 0.8 + (i % 3) * 0.08;
    b.taper(g, x, 0.14 + tall / 2, z, 0.02, 0.015, tall, "#5f8f4c", 5);
    if (i % 4 === 3) { b.sphere(g, x, 0.24, z, 0.16, i % 8 === 3 ? "#76a45c" : "#5f8f52", 0.8); continue; }
    b.sphere(g, x, 0.18 + tall, z, 0.11, tones[i % 3], 0.75); b.sphere(g, x, 0.24 + tall, z, 0.045, "#fff2b8");
  }
};

/** Fuente de dos platos; arriba, lo que cada sitio quiere: pato, olla, estrella o engranaje. */
const fountain: Build = (b, g, f) => {
  const { w, variant } = f;
  const r = w / 2;
  const [stone, trim, top] = [["#d9cfbd", "#b9ad98", "#f7cf5b"], ["#e6c9a4", "#c98a5f", "#c9743c"], ["#e6edf2", "#9fb6c8", "#7fd0ea"], ["#b9a59a", "#8a6f62", "#d8a23c"]][variant % 4];
  b.lathe(g, 0, 0, 0, [[r, 0], [r, 0.5], [r - 0.06, 0.58], [r - 0.2, 0.58], [r - 0.24, 0.16], [0, 0.14]], stone, 28); b.cylinder(g, 0, 0.42, 0, r - 0.22, 0.04, "#8fd3e8", false); b.cylinder(g, 0, 0.445, 0, r * 0.5, 0.02, "#c4edf6", false);
  b.taper(g, 0, 0.8, 0, 0.24, 0.15, 1, trim, 12); b.lathe(g, 0, 1.2, 0, [[0.1, 0], [r * 0.5, 0.2], [r * 0.52, 0.28], [r * 0.46, 0.28], [0.05, 0.14]], stone, 22); b.cylinder(g, 0, 1.43, 0, r * 0.45, 0.03, "#a9e0ef", false);
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.tube(g, [[Math.cos(a) * r * 0.48, 1.44, Math.sin(a) * r * 0.48], [Math.cos(a) * r * 0.66, 1.2, Math.sin(a) * r * 0.66], [Math.cos(a) * r * 0.72, 0.46, Math.sin(a) * r * 0.72]], 0.028, "#d3f2f8"); b.sphere(g, Math.cos(a) * r * 0.72, 0.47, Math.sin(a) * r * 0.72, 0.09, "#effbfd", 0.4); }
  if (variant % 4 === 0) { b.sphere(g, 0, 1.66, 0, 0.26, top, 0.8); b.sphere(g, 0.14, 1.94, 0.08, 0.17, top); b.sphere(g, 0.29, 1.91, 0.16, 0.08, "#f2843c", 0.5); b.sphere(g, 0.2, 1.99, 0.2, 0.03, "#2b2d33"); }
  else if (variant % 4 === 1) { b.lathe(g, 0, 1.44, 0, [[0.2, 0], [0.32, 0.12], [0.3, 0.36], [0.34, 0.4]], top, 16); for (const s of [-1, 1]) b.hoop(g, s * 0.34, 1.7, 0, 0.08, 0.025, "#e89a5a"); for (let i = 0; i < 5; i++) b.sphere(g, Math.cos(i * 1.26) * 0.17, 1.86, Math.sin(i * 1.26) * 0.17, 0.1, i % 2 ? "#8fd3e8" : "#d3f2f8"); }
  else if (variant % 4 === 2) for (let i = 0; i < 3; i++) { b.box(g, 0, 1.9, 0, 0.7, 0.13, 0.13, top).rotation.z = i * Math.PI / 3; b.sphere(g, 0, 1.9, 0, 0.17, "#fffaf0"); }
  else { b.hoop(g, 0, 1.86, 0, 0.26, 0.08, top); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.box(g, Math.cos(a) * 0.38, 1.86 + Math.sin(a) * 0.38, 0, 0.12, 0.12, 0.12, top).rotation.z = a; } }
};

/** Mesa con sombrilla, dos taburetes y la merienda servida. */
const parasol: Build = (b, g, f) => {
  const main = ["#d9573f", "#3f8f86", "#e0a23a", "#6f7fc0"][f.variant % 4];
  b.cylinder(g, 0, 0.72, 0, 0.62, 0.07, "#fffaf0"); b.cylinder(g, 0, 0.36, 0, 0.06, 0.7, WOOD); b.taper(g, 0, 0.05, 0, 0.36, 0.28, 0.1, WOOD, 12); b.cylinder(g, 0, 1.5, 0, 0.035, 1.6, "#f4ead6");
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const leaf = b.gable(g, Math.sin(a) * 0.52, 2.18, Math.cos(a) * 0.52, 0.9, 1.12, 0.05, i % 2 ? "#fffaf0" : main); leaf.rotation.order = "YXZ"; leaf.rotation.y = a; leaf.rotation.x = -1.1; leaf.position.y = 2.08; leaf.position.x = Math.sin(a) * 1.04; leaf.position.z = Math.cos(a) * 1.04; b.sphere(g, Math.sin(a) * 1.04, 2.04, Math.cos(a) * 1.04, 0.07, i % 2 ? main : "#fffaf0"); }
  b.sphere(g, 0, 2.62, 0, 0.09, main);
  for (const s of [-1, 1]) { b.cylinder(g, s * 0.84, 0.42, 0.1, 0.23, 0.1, main); for (let i = 0; i < 3; i++) b.cylinder(g, s * 0.84 + Math.cos(i * 2.1) * 0.13, 0.2, 0.1 + Math.sin(i * 2.1) * 0.13, 0.025, 0.4, WOOD); b.cylinder(g, s * 0.3, 0.82, 0.1, 0.07, 0.13, s > 0 ? "#f2a23c" : "#8fbf5a"); b.cylinder(g, s * 0.3, 0.765, -0.22, 0.16, 0.02, "#e6edf2"); b.sphere(g, s * 0.3, 0.82, -0.22, 0.09, s > 0 ? "#c98a5a" : "#f4a6b8", 0.7); }
};

/** Autobús viejo que nunca volvió a salir: ahora lleva flores. */
const busgarden: Build = (b, g, f) => {
  const { w, d } = f;
  for (const x of [-0.32, 0.32]) for (const s of [-1, 1]) b.cylinder(g, x * w, 0.26, s * d * 0.44, 0.34, 0.2, "#3a3a40").rotation.x = Math.PI / 2;
  b.soft(g, 0, 0.8, 0, w, 1, d, "#5fa9a0", 0.24); b.soft(g, 0, 1.62, 0, w * 0.96, 0.9, d * 0.94, "#fff3dc", 0.22); b.box(g, 0, 1.22, 0, w + 0.03, 0.12, d + 0.03, "#fffaf0");
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { b.soft(g, -w * 0.36 + i * w * 0.18, 1.64, s * d * 0.47, w * 0.14, 0.5, 0.05, "#bfe6ec", 0.05); if (i % 2) b.sphere(g, -w * 0.36 + i * w * 0.18, 1.5, s * (d * 0.47 + 0.05), 0.16, "#6f9c4e", 0.8); } b.sphere(g, w / 2, 0.86, s * d * 0.3, 0.15, "#fff2b8"); }
  b.soft(g, w * 0.48, 1.66, 0, 0.05, 0.56, d * 0.74, "#bfe6ec", 0.05); b.soft(g, w / 2 + 0.06, 0.46, 0, 0.16, 0.18, d * 0.94, "#e6edf2", 0.05);
  // Jardín en el techo y enredadera hasta el suelo.
  b.soft(g, 0, 2.12, 0, w * 0.9, 0.16, d * 0.84, "#6b4f36", 0.05);
  for (let i = 0; i < 38; i++) { const [x, z] = [((i * 37) % 101 / 101 - 0.5) * w * 0.86, ((i * 59) % 97 / 97 - 0.5) * d * 0.8]; b.sphere(g, x, 2.28 + (i % 4) * 0.08, z, 0.13 + (i % 3) * 0.05, i % 3 ? BLOOMS[i % 5][i % 2] : "#6f9c4e", 0.85); }
  for (let i = 0; i < 14; i++) b.sphere(g, -w * 0.46 + (i % 3) * 0.16, 2.1 - i * 0.14, d * 0.5, 0.13, i % 4 === 2 ? "#f4a6b8" : i % 2 ? "#5f8f52" : "#76a45c", 0.8);
  b.taper(g, -w * 0.12, 2.8, 0, 0.09, 0.06, 1, WOOD, 7); b.sphere(g, -w * 0.12, 3.5, 0, 0.62, "#8fbf6a", 0.9); b.sphere(g, 0.22 - w * 0.12, 3.8, 0.16, 0.4, "#a5cf7c", 0.9);
};

/** Árbol de fibra: por cada rama corre un mensaje. */
const fibertree: Build = (b, g, f) => {
  const { h } = f;
  b.lathe(g, 0, 0, 0, [[0.62, 0], [0.34, 0.16], [0.2, 0.7], [0.15, h * 0.55]], "#f2f6f9", 14);
  for (let i = 0; i < 11; i++) {
    const [a, r, up] = [i * 0.571 * 2, 0.7 + (i % 3) * 0.34, h * (0.72 + (i % 4) * 0.08)];
    const [x, z] = [Math.cos(a), Math.sin(a)];
    b.tube(g, [[x * 0.06, h * 0.42, z * 0.06], [x * r * 0.3, up, z * r * 0.3], [x * r * 0.85, up + 0.1, z * r * 0.85], [x * r * 1.1, up - 0.4 - (i % 2) * 0.3, z * r * 1.1]], 0.035, "#dfe9f0");
    b.sphere(g, x * r * 1.1, up - 0.46 - (i % 2) * 0.3, z * r * 1.1, 0.13, ["#7fe0f0", "#c08af0", "#7fe0a0", "#ffd98a"][i % 4], 1.1); b.sphere(g, x * r * 0.6, up + 0.1, z * r * 0.6, 0.07, "#e0fbff");
  }
  for (let i = 0; i < 8; i++) b.sphere(g, Math.cos(i * 0.785) * 0.62, 0.1, Math.sin(i * 0.785) * 0.62, 0.15, i % 2 ? "#b9a2e0" : "#76a45c", 0.8);
};

/** Flor de chatarra: pétalos de chapa y corazón de engranaje que sigue al sol. */
const gearflower: Build = (b, g, f) => {
  const { h, variant } = f;
  const [petal, heart] = [["#e0a23a", "#7a4a30"], ["#d9735a", "#4f4650"], ["#7fb0a8", "#b5663a"]][variant % 3];
  b.taper(g, 0, 0.1, 0, 0.42, 0.3, 0.2, "#5a4a4a", 12); b.tube(g, [[0, 0.1, 0], [0.12, h * 0.4, 0], [0, h * 0.84, 0]], 0.06, "#6f7f6a");
  for (const s of [-1, 1]) { const leaf = b.sphere(g, s * 0.34 + 0.08, h * (s > 0 ? 0.36 : 0.5), 0, 0.32, "#7f9f86", 0.3); leaf.scale.z *= 0.6; leaf.rotation.z = s * 0.6; }
  moving(g, 0, h * 0.86, 0.06, { sway: 0.16, phase: variant * 1.3, axis: "z" }, (p) => {
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; const leaf = b.sphere(p, Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0, 0.27, i % 2 ? petal : "#f7cf7a", 0.5); leaf.scale.z *= 0.3; leaf.rotation.z = a; }
    b.cylinder(p, 0, 0, 0.06, 0.3, 0.14, heart).rotation.x = Math.PI / 2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.box(p, Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.06, 0.12, 0.1, 0.14, heart).rotation.z = a; } b.sphere(p, 0, 0, 0.14, 0.12, "#d8b25a", 0.9);
  });
};

/** Guirnalda entre dos postes: banderines, o bombillas si es de noche larga. */
const bunting: Build = (b, g, f) => {
  const { w, h, variant } = f;
  const reach = Math.max(1.1, w / 2 - 0.2);
  for (const s of [-1, 1]) { b.taper(g, s * reach, h / 2, 0, 0.09, 0.06, h, WOOD, 8); b.sphere(g, s * reach, h + 0.05, 0, 0.12, "#f7cf5b"); for (let i = 0; i < 5; i++) b.sphere(g, s * reach + Math.cos(i * 1.26) * 0.18, 0.14, Math.sin(i * 1.26) * 0.18, 0.12, i % 2 ? "#6f9c4e" : BLOOMS[variant % 5][0], 0.8); }
  const at = (t: number): [number, number, number] => [-reach + t * reach * 2, h - Math.sin(t * Math.PI) * h * 0.2, 0];
  b.tube(g, [0, 0.25, 0.5, 0.75, 1].map(at), 0.02, "#f4ead6");
  const n = Math.round(w * 1.5);
  for (let i = 1; i < n; i++) { const [x, y] = at(i / n); if (variant % 2) b.sphere(g, x, y - 0.12, 0, 0.09, ["#ffe9a8", "#ffd0a8", "#fff6d8"][i % 3], 1.2); else { const flag = b.gable(g, x, y - 0.02, 0, 0.3, 0.36, 0.03, ["#d9573f", "#f7cf5b", "#4f9ec0", "#8fbf5a", "#fffaf0"][i % 5]); flag.rotation.z = Math.PI; } }
};

/** Salida de un interior: marco, luz verde y felpudo. */
const doorway: Build = (b, g, f) => {
  const { w, h } = f;
  b.soft(g, 0, 0.05, -0.7, w * 0.8, 0.05, 0.9, "#8a6f4c", 0.02); b.box(g, 0, 0.08, -0.7, w * 0.66, 0.02, 0.7, "#b0946a", false);
  for (const s of [-1, 1]) b.soft(g, s * w / 2, h / 2, 0, 0.18, h, 0.3, "#fffaf0", 0.05);
  b.soft(g, 0, h, 0, w + 0.3, 0.2, 0.32, "#fffaf0", 0.05); b.soft(g, 0, h + 0.3, 0, 0.9, 0.34, 0.14, "#3fae6a", 0.06);
  for (const s of [-1, 1]) { b.box(g, 0.02, h + 0.3, s * 0.08, 0.4, 0.07, 0.02, "#f4fff6", false); b.gable(g, 0.22, h + 0.2, s * 0.08, 0.2, 0.2, 0.02, "#f4fff6").rotation.z = 0; }
};

export const LANDMARK_FURNITURE: Partial<Record<FurnitureKind, Build>> = { shopfront, garagefront, dinerfront, datafront, forgefront, streetlamp, flowerbed, fountain, parasol, busgarden, fibertree, gearflower, bunting, doorway };
