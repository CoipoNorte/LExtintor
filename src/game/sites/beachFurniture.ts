import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

/** Lo que hay en la playa: madera pintada, lonas y conchas. Colores planos y esquinas redondas. */
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const [CREAM, WOOD, DARK, RED, SAND] = ["#fff8ea", "#b98254", "#3a3b44", "#e2574a", "#e6ca8c"];
const JOY = ["#e8745a", "#4fb0c9", "#f2b53a", "#6fbf8a", "#a88be0", "#f08fae"];
const LEAF = ["#5f9f4c", "#79b85a", "#93c96c"];
const palmTop = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, size: number) => {
  const crown = new THREE.Group(); crown.position.set(x, y, z); Object.assign(crown.userData, { sway: 0.035, phase: x + z, axis: "z" }); g.add(crown);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + 0.2, leaf = new THREE.Group(); leaf.rotation.y = -a; crown.add(leaf);
    b.soft(leaf, size * 0.42, size * 0.06, 0, size * 0.8, 0.09, size * 0.26, LEAF[i % 3], 0.04).rotation.z = 0.12;
    b.soft(leaf, size * 0.98, -size * 0.12, 0, size * 0.56, 0.08, size * 0.2, LEAF[(i + 1) % 3], 0.04).rotation.z = -0.62;
  }
  for (let i = 0; i < 3; i++) b.sphere(crown, Math.cos(i * 2.1) * 0.2, -0.16, Math.sin(i * 2.1) * 0.2, 0.15, "#8a5f3d");
};
const palm: Build = (b, g, f) => {
  const { h } = f, lean = (f.variant % 2 ? 1 : -1) * 0.09;
  b.sphere(g, 0, 0.04, 0, 0.62, SAND, 0.36);
  for (let i = 0; i < 6; i++) { const k = i / 6; b.taper(g, lean * h * k * k * 2, h * (k + 1 / 12), 0, 0.2 - k * 0.06, 0.17 - k * 0.06, h / 6 + 0.04, i % 2 ? "#c09468" : "#ad8056", 9); }
  palmTop(b, g, lean * h * 2, h, 0, 1.7);
};
/** Faro a rayas, con su casita. */
const lighthouse: Build = (b, g, f) => {
  const { h } = f, body = h * 0.72;
  b.cylinder(g, 0, 0.2, 0, f.w * 0.56, 0.4, "#c9bfae"); b.cylinder(g, 0, 0.48, 0, f.w * 0.48, 0.2, "#ddd3c0");
  for (let i = 0; i < 6; i++) { const k = i / 6; b.taper(g, 0, 0.55 + body * (k + 1 / 12), 0, 1.16 - k * 0.42, 1.09 - k * 0.42, body / 6 + 0.01, i % 2 ? CREAM : RED, 24); }
  const top = 0.55 + body;
  b.cylinder(g, 0, top + 0.08, 0, 1.02, 0.16, DARK); b.hoop(g, 0, top + 0.56, 0, 0.94, 0.04, CREAM).rotation.x = Math.PI / 2; for (let i = 0; i < 8; i++) b.cylinder(g, Math.cos(i * 0.785) * 0.94, top + 0.36, Math.sin(i * 0.785) * 0.94, 0.03, 0.44, CREAM);
  b.cylinder(g, 0, top + 0.62, 0, 0.56, 0.96, "#ffe9a0"); b.sphere(g, 0, top + 0.62, 0, 0.3, "#fff6d0"); b.taper(g, 0, top + 1.42, 0, 0.8, 0.08, 0.66, RED, 20); b.sphere(g, 0, top + 1.8, 0, 0.12, "#f2c14e");
  b.soft(g, 0, 1.2, 1.06, 0.72, 1.3, 0.24, "#4f8fb0", 0.16); b.sphere(g, 0.2, 1.16, 1.2, 0.05, "#f2c14e"); for (const [y, z] of [[2.7, 0.92], [4, 0.76]]) { b.soft(g, 0, y, z, 0.4, 0.5, 0.18, CREAM, 0.12); b.soft(g, 0, y, z + 0.04, 0.28, 0.38, 0.16, "#8fd0e4", 0.1); }
};
/** Torre de salvavidas: baranda, techo a rayas y el flotador colgado. */
const guardtower: Build = (b, g, f) => {
  const { w, d, h } = f, deck = h * 0.44;
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cylinder(g, x * w * 0.4, deck / 2, z * d * 0.4, 0.08, deck, WOOD);
  b.soft(g, 0, deck, 0, w, 0.14, d, "#d3a271", 0.04); b.soft(g, 0, deck + 0.6, -d * 0.2, w * 0.8, 1.1, d * 0.5, CREAM, 0.08); b.soft(g, 0, deck + 0.7, d * 0.06, w * 0.5, 0.6, 0.06, "#8fd0e4", 0.06);
  for (let i = 0; i < 5; i++) b.soft(g, (i - 2) * w * 0.22, h * 0.88, 0, w * 0.225, 0.14, d * 1.12, i % 2 ? CREAM : RED, 0.05);
  for (const x of [-1, 1]) { b.cylinder(g, x * w * 0.44, h * 0.66, d * 0.42, 0.045, h * 0.46, WOOD); b.soft(g, x * w * 0.46, deck + 0.44, d * 0.1, 0.07, 0.09, d * 0.7, WOOD, 0.03); }
  for (let i = 0; i < 4; i++) b.soft(g, 0, deck * (i + 0.6) / 4.4, d * 0.5 + (3 - i) * 0.14, w * 0.42, 0.08, 0.2, WOOD, 0.03);
  b.hoop(g, w * 0.3, deck + 0.52, d * 0.12, 0.2, 0.075, RED); b.cylinder(g, -w * 0.46, h * 1.06, 0, 0.03, 0.5, DARK); b.soft(g, -w * 0.46 + 0.22, h * 1.16, 0, 0.42, 0.26, 0.03, "#6fbf5a", 0.03);
};
const volleynet: Build = (b, g, f) => {
  const { w } = f;
  for (const s of [-1, 1]) { b.cylinder(g, s * w / 2, 0.95, 0, 0.07, 1.9, s < 0 ? RED : "#4fb0c9"); b.sphere(g, s * w / 2, 1.94, 0, 0.11, CREAM); }
  for (const y of [1, 1.78]) b.soft(g, 0, y, 0, w, 0.08, 0.04, CREAM, 0.02); for (let i = 1; i < 12; i++) b.box(g, -w / 2 + i * w / 12, 1.4, 0, 0.025, 0.76, 0.02, CREAM, false); for (const y of [1.2, 1.4, 1.6]) b.box(g, 0, y, 0, w, 0.025, 0.02, CREAM, false);
  b.sphere(g, w * 0.28, 0.24, 0.6, 0.24, "#fff3cf"); b.hoop(g, w * 0.28, 0.24, 0.6, 0.235, 0.025, "#f2b53a").rotation.y = 0.6; b.hoop(g, w * 0.28, 0.24, 0.6, 0.235, 0.025, "#4fb0c9").rotation.x = 0.8;
};
/** Excavación arqueológica: cuadrícula de cordel, vasija a medio salir, pincel y balde. */
const digsite: Build = (b, g, f) => {
  const { w, d } = f;
  b.soft(g, 0, 0.05, 0, w, 0.08, d, "#c99f62", 0.04); b.soft(g, 0, 0.075, 0, w * 0.86, 0.06, d * 0.82, "#a97f4c", 0.03);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.cylinder(g, x * w * 0.47, 0.2, z * d * 0.46, 0.04, 0.4, WOOD); b.sphere(g, x * w * 0.47, 0.42, z * d * 0.46, 0.06, RED); }
  for (const z of [-0.46, 0, 0.46]) b.box(g, 0, 0.32, z * d, w * 0.94, 0.02, 0.02, CREAM, false); for (const x of [-0.47, 0, 0.47]) b.box(g, x * w, 0.32, 0, 0.02, 0.02, d * 0.92, CREAM, false);
  b.lathe(g, -w * 0.2, 0.06, -d * 0.12, [[0.12, 0], [0.3, 0.14], [0.26, 0.34], [0.14, 0.44], [0.2, 0.54]], "#c9703f"); b.hoop(g, -w * 0.2, 0.28, -d * 0.12, 0.29, 0.025, CREAM).rotation.x = Math.PI / 2;
  for (const [x, z] of [[0.16, 0.2], [0.24, 0.1], [0.3, 0.22]]) b.soft(g, x * w, 0.13, z * d, 0.2, 0.05, 0.14, "#d98a56", 0.02).rotation.y = x * 20;
  b.cylinder(g, w * 0.3, 0.24, -d * 0.24, 0.17, 0.3, "#4fb0c9"); b.hoop(g, w * 0.3, 0.42, -d * 0.24, 0.16, 0.018, DARK, Math.PI); b.cylinder(g, 0, 0.14, d * 0.26, 0.03, 0.36, WOOD).rotation.z = 1.5; b.soft(g, 0.24, 0.14, d * 0.26, 0.16, 0.08, 0.12, CREAM, 0.03);
};
const sandcastle: Build = (b, g, f) => {
  b.taper(g, 0, 0.16, 0, 0.74, 0.62, 0.32, SAND, 20); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78, [x, z] = [Math.cos(a) * 0.46, Math.sin(a) * 0.46]; b.taper(g, x, 0.44, z, 0.2, 0.16, 0.5, "#f0d9a4", 12); b.taper(g, x, 0.78, z, 0.2, 0.01, 0.24, JOY[(f.variant + i) % 6], 12); }
  b.taper(g, 0, 0.58, 0, 0.27, 0.22, 0.6, "#f0d9a4", 14); b.taper(g, 0, 1, 0, 0.27, 0.01, 0.32, RED, 14); b.cylinder(g, 0, 1.24, 0, 0.012, 0.3, DARK); b.soft(g, 0.1, 1.32, 0, 0.18, 0.12, 0.02, "#f2c14e", 0.02);
  b.soft(g, 0, 0.18, 0.66, 0.2, 0.26, 0.08, "#a97f4c", 0.06); b.cylinder(g, 0.86, 0.13, 0.42, 0.13, 0.24, "#4fb0c9"); b.soft(g, 0.66, 0.06, 0.74, 0.12, 0.04, 0.3, "#f2b53a", 0.03);
};
/** Tablas de colores en su estante. */
const surfrack: Build = (b, g, f) => {
  const { w, h } = f;
  for (const y of [0.42, 1.12]) b.soft(g, 0, y, -0.14, w, 0.09, 0.1, WOOD, 0.03); for (const s of [-1, 1]) b.cylinder(g, s * w * 0.48, 0.66, -0.14, 0.06, 1.32, WOOD);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * w * 0.24, color = JOY[(i + f.variant) % 6]; const board = new THREE.Group(); board.position.set(x, 0, 0.06); board.rotation.x = -0.1; g.add(board); b.sphere(board, 0, h * 0.5, 0, 0.235, color, h * 2.1).scale.z = 0.1; b.soft(board, 0, h * 0.5, 0.035, 0.05, h * 0.86, 0.03, CREAM, 0.02); b.soft(board, 0, h * 0.66, 0.045, 0.32, 0.12, 0.03, JOY[(i + f.variant + 2) % 6], 0.04); }
};
/** Toalla con quitasol, sandalias y un libro. */
const beachspot: Build = (b, g, f) => {
  const [one, two] = [JOY[f.variant % 6], JOY[(f.variant + 2) % 6]];
  for (let i = 0; i < 5; i++) b.soft(g, (i - 2) * 0.24 - 0.3, 0.07, 0.1, 0.245, 0.05, 1.7, i % 2 ? CREAM : one, 0.02);
  b.soft(g, -0.3, 0.14, -0.56, 0.7, 0.12, 0.28, two, 0.06); b.cylinder(g, 0.72, 1, -0.5, 0.045, 2, CREAM);
  const top = new THREE.Group(); top.position.set(0.72, 1.94, -0.5); top.rotation.z = 0.12; g.add(top); b.taper(top, 0, 0, 0, 1.14, 0.06, 0.5, one, 8); b.taper(top, 0, 0.05, 0, 0.72, 0.05, 0.44, CREAM, 8); b.sphere(top, 0, 0.3, 0, 0.08, two);
  for (const s of [0, 0.2]) b.soft(g, 0.62 + s, 0.06, 0.66, 0.13, 0.05, 0.3, two, 0.03); b.soft(g, 0.06, 0.13, 0.5, 0.26, 0.06, 0.34, "#4f8fb0", 0.02).rotation.y = 0.4;
};
/** Bote de pesca pintado, varado sobre troncos. `variant` elige los colores. */
const rowboat: Build = (b, g, f) => {
  const { w, d } = f, [hull, band] = [[RED, "#f2c14e"], ["#3f8fb5", CREAM], ["#f2b53a", "#3f8f78"]][f.variant % 3];
  for (const s of [-1, 1]) b.cylinder(g, s * w * 0.26, 0.1, 0, 0.1, d * 1.2, WOOD).rotation.x = Math.PI / 2;
  b.soft(g, 0, 0.44, 0, w * 0.7, 0.5, d * 0.86, hull, 0.2); for (const s of [-1, 1]) b.sphere(g, s * w * 0.35, 0.48, 0, d * 0.42, hull, 0.62).scale.x = w * 0.3;
  b.soft(g, 0, 0.68, 0, w * 0.74, 0.1, d * 0.94, band, 0.05); b.soft(g, 0, 0.7, 0, w * 0.62, 0.1, d * 0.68, "#8a5f3d", 0.05); for (const x of [-0.2, 0.12]) b.soft(g, x * w, 0.76, 0, 0.24, 0.07, d * 0.8, "#d3a271", 0.03);
  b.cylinder(g, 0.1, 0.84, d * 0.12, 0.035, w * 0.72, "#d3a271").rotation.z = 1.52; b.soft(g, w * 0.34, 0.84, d * 0.12, 0.34, 0.05, 0.16, band, 0.03); b.sphere(g, -w * 0.3, 0.86, 0, 0.16, "#f29a4e"); b.sphere(g, -w * 0.22, 0.84, 0.16, 0.13, CREAM);
};
/** Tronco blanqueado por el mar, con algas y un par de conchas. */
const driftwood: Build = (b, g, f) => {
  b.cylinder(g, 0, 0.2, 0, 0.17, f.w, "#cdbfa8").rotation.z = 1.54; b.cylinder(g, f.w * 0.2, 0.42, 0.04, 0.07, 0.6, "#bfb097").rotation.z = -0.7; b.cylinder(g, -f.w * 0.26, 0.36, -0.06, 0.06, 0.46, "#bfb097").rotation.z = 0.6;
  for (let i = 0; i < 5; i++) b.soft(g, -f.w * 0.36 + i * 0.16, 0.06, 0.34 + (i % 2) * 0.1, 0.1, 0.05, 0.5, i % 2 ? "#6f7f3a" : "#8a9a48", 0.03).rotation.y = i * 0.5;
  for (const [x, c] of [[0.36, "#f7c6b4"], [0.62, CREAM]] as const) { b.sphere(g, x, 0.08, 0.42, 0.12, c, 0.6); for (const k of [-1, 0, 1]) b.soft(g, x + k * 0.05, 0.13, 0.44, 0.015, 0.03, 0.14, "#e39a86", 0.01); }
};
/** Señal de las banderas del mar. */
const flagpost: Build = (b, g) => {
  b.cylinder(g, 0, 1.5, 0, 0.055, 3, CREAM); b.sphere(g, 0, 3.04, 0, 0.1, "#f2c14e"); b.sphere(g, 0, 0.05, 0, 0.4, SAND, 0.4);
  const cloth = new THREE.Group(); cloth.position.set(0.04, 2.62, 0); Object.assign(cloth.userData, { sway: 0.08, phase: 1, axis: "y" }); g.add(cloth); b.soft(cloth, 0.44, 0, 0, 0.86, 0.54, 0.04, "#6fbf5a", 0.04);
  b.soft(g, 0, 1.24, 0.08, 0.8, 0.86, 0.08, "#4f8fb0", 0.06); [["#6fbf5a", 0.26], ["#f2c14e", 0], ["#e2574a", -0.26]].forEach(([c, y]) => { b.soft(g, -0.22, 1.24 + (y as number), 0.14, 0.2, 0.17, 0.03, c as string, 0.03); b.soft(g, 0.12, 1.24 + (y as number), 0.14, 0.34, 0.06, 0.02, CREAM, 0.02); });
};
/** Estanque de rescate marino: agua, rampa y un pingüino curioso (o una tortuga). */
const rescuetank: Build = (b, g, f) => {
  const { w, d } = f;
  b.soft(g, 0, 0.32, 0, w, 0.64, d, "#dfe9ec", 0.16); b.soft(g, 0, 0.6, 0, w * 0.88, 0.14, d * 0.82, "#5fc6cd", 0.1); b.soft(g, 0, 0.66, 0, w * 0.6, 0.06, d * 0.5, "#8fdcd6", 0.03);
  for (let i = 0; i < 4; i++) b.soft(g, (i - 1.5) * w * 0.22, 0.3, d / 2 + 0.02, w * 0.18, 0.3, 0.05, i % 2 ? "#4fb0c9" : "#f2b53a", 0.05);
  if (f.variant % 2) { b.sphere(g, 0, 0.74, 0, 0.36, "#6f9f5a", 0.62); b.sphere(g, 0, 0.8, 0, 0.26, "#8fbf6a", 0.6); b.sphere(g, 0.42, 0.78, 0.06, 0.14, "#b9d38a"); b.sphere(g, 0.5, 0.83, 0.14, 0.026, DARK); for (const [x, z] of [[0.24, 0.3], [0.24, -0.3], [-0.26, 0.24], [-0.26, -0.24]]) b.sphere(g, x, 0.7, z, 0.12, "#b9d38a", 0.4); }
  else { b.sphere(g, 0, 0.94, 0, 0.27, "#33404e", 1.5); b.sphere(g, 0, 0.92, 0.1, 0.22, CREAM, 1.4); b.sphere(g, 0, 1.4, 0, 0.21, "#33404e"); b.taper(g, 0, 1.38, 0.24, 0.06, 0.01, 0.16, "#f29a3a", 8).rotation.x = Math.PI / 2; for (const s of [-1, 1]) { b.sphere(g, s * 0.09, 1.44, 0.18, 0.028, "#fff"); b.sphere(g, s * 0.27, 0.96, 0, 0.09, "#33404e", 3).rotation.z = s * 0.3; } }
};
export const BEACH_FURNITURE: Partial<Record<FurnitureKind, Build>> = { palm, lighthouse, guardtower, volleynet, digsite, sandcastle, surfrack, beachspot, rowboat, driftwood, flagpost, rescuetank };
