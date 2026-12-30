import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const STONE = "#b9b4a6", DARK = "#33363f", LILAC = "#a88be0";

/** Presa: muro de cemento con contrafuertes, dos compuertas que sueltan agua y barandal arriba. */
const dam: Build = (b, g, f) => {
  const { w, d, h } = f, front = d / 2;
  b.soft(g, 0, h / 2, 0, w, h, d, STONE, 0.08);
  for (const k of [0.24, 0.5, 0.76]) b.box(g, 0, h * k, front + 0.02, w - 0.1, 0.06, 0.05, "#9d988b");
  for (let x = -w / 2 + 1.1; x < w / 2; x += 3.7) b.soft(g, x, h * 0.42, front + 0.32, 0.6, h * 0.84, 0.7, "#a8a395", 0.06);
  // Línea de cal: hasta ahí llegaba el agua.
  b.box(g, 0, h * 0.9, front + 0.03, w - 0.2, 0.14, 0.05, "#e9e4d6");
  b.soft(g, 0, h + 0.08, 0.05, w + 0.3, 0.18, d + 0.5, "#cfcabb", 0.04);
  for (let x = -w / 2 + 0.3; x <= w / 2; x += 1.75) b.cylinder(g, x, h + 0.5, front + 0.1, 0.045, 0.75, DARK);
  for (const y of [0.55, 0.84]) b.box(g, 0, h + y, front + 0.1, w, 0.05, 0.05, DARK);
  for (const x of [-2.1, 2.1]) {
    b.soft(g, x, h * 0.74, front + 0.1, 2.5, 1.3, 0.3, DARK, 0.05);
    b.box(g, x, h * 0.7, front + 0.26, 2, 0.8, 0.06, "#23252c");
    // El chorro: láminas de agua que caen abriéndose.
    for (const [k, color] of [[0, "#8fd0dc"], [1, "#d8f2f4"], [2, "#ffffff"]] as const) b.soft(g, x + (k - 1) * 0.34, h * 0.34, front + 0.4 + k * 0.05, k === 1 ? 1.5 : 0.36, h * 0.68, 0.12, color, 0.06);
    for (const dx of [-0.7, 0, 0.7]) b.sphere(g, x + dx, 0.2, front + 0.75, 0.42, "#eefafa", 0.6);
  }
  // El logo, bien grande. Lo único que limpian.
  const y = h * 0.62, x = -w / 2 + 6.4;
  for (const [dx, dy, r] of [[-0.8, 0, 0.55], [0, 0.32, 0.75], [0.8, 0, 0.55]]) b.sphere(g, x + dx, y + dy, front + 0.42, r, DARK).scale.z *= 0.16;
  b.box(g, x, y - 0.32, front + 0.4, 2.1, 0.42, 0.12, DARK); b.box(g, x, y - 0.76, front + 0.4, 2.2, 0.12, 0.08, LILAC);
};
/** Roca de quebrada, en tres hombros. */
const cliff: Build = (b, g, f) => {
  const tones = [["#a08e78", "#8b7a66", "#b3a28a"], ["#988872", "#a69680", "#84745f"], ["#a99a84", "#92826d", "#9c8b75"]][f.variant % 3];
  const { w, d, h } = f, turn = f.variant * 0.7;
  for (let i = 0; i < 5; i++) {
    const x = -w / 2 + (i + 0.5) * w / 5, high = h * (0.82 + 0.2 * Math.sin(i * 2.3 + turn));
    const rock = b.soft(g, x, high / 2, 0.05 * (i % 2), w / 5 + 0.7, high, d * (0.9 + 0.2 * (i % 2)), tones[i % 3], 0.34);
    rock.rotation.y = Math.sin(i * 1.9 + turn) * 0.22;
    b.soft(g, x + 0.3, high * 0.28, d / 2, w / 6, high * 0.5, 0.8, tones[(i + 1) % 3], 0.26).rotation.y = 0.4 - i * 0.2;
    if (i % 2 === 0) b.sphere(g, x, high, 0.3, 0.55, "#7f9a4f", 0.55);
  }
};
/** Casa de máquinas: ventanales altos, tubería que baja de la presa y un humo que nadie explica. */
const powerhouse: Build = (b, g, f) => {
  const { w, d, h } = f, front = d / 2, body = h * 0.72;
  b.soft(g, 0, 0.15, 0, w + 0.5, 0.3, d + 0.5, "#8d8a80", 0.05);
  b.soft(g, 0, body / 2 + 0.2, 0, w, body, d, "#d9d4c6", 0.07);
  b.box(g, 0, 0.7, 0, w + 0.06, 0.5, d + 0.06, "#5b5e69");
  b.soft(g, 0, body + 0.36, 0, w + 0.6, 0.3, d + 0.6, DARK, 0.06);
  for (let i = 0; i < 5; i++) {
    if (i === 2) continue;
    const x = -w / 2 + (i + 0.5) * w / 5;
    b.soft(g, x, 1.95, front + 0.03, 1.1, 1.7, 0.08, DARK, 0.05); b.box(g, x, 1.95, front + 0.08, 0.9, 1.5, 0.03, "#f2d68a");
    b.box(g, x, 1.95, front + 0.1, 0.06, 1.5, 0.03, DARK); b.box(g, x, 1.95, front + 0.1, 0.9, 0.06, 0.03, DARK);
  }
  b.soft(g, 0, 1.2, front + 0.04, 1.5, 2.1, 0.1, "#5b5e69", 0.05); b.box(g, 0, 1.2, front + 0.11, 0.06, 2, 0.03, DARK);
  b.soft(g, 0, body - 0.1, front + 0.14, 2.8, 0.55, 0.12, DARK, 0.06); b.box(g, 0, body - 0.1, front + 0.22, 2.2, 0.1, 0.03, LILAC);
  for (const x of [-w * 0.32, w * 0.32]) { b.cylinder(g, x, h, -0.2, 0.32, h * 0.42, "#5b5e69"); b.cylinder(g, x, h * 1.2, -0.2, 0.4, 0.14, DARK); }
  b.tube(g, [[w / 2 - 0.6, 0.9, -d / 2], [w / 2 + 0.6, 1, -d / 2 - 0.4], [w / 2 + 1.5, 2.6, -d / 2 - 1.3]], 0.42, "#8f9aa6");
};
/** Torre de alta tensión: cuatro patas, tres brazos y aisladores. */
const pylon: Build = (b, g, f) => {
  const { h } = f, iron = "#8b929c";
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.tube(g, [[x * 0.85, 0, z * 0.85], [x * 0.3, h * 0.62, z * 0.3], [x * 0.1, h, z * 0.1]], 0.07, iron);
  for (const [y, r] of [[0.16, 0.72], [0.34, 0.56], [0.52, 0.4], [0.7, 0.26]]) for (const turn of [0, Math.PI / 2]) for (const s of [-1, 1]) { const bar = b.box(g, turn ? s * r : 0, h * y, turn ? 0 : s * r, r * 2, 0.06, 0.06, iron); bar.rotation.y = turn; }
  for (const [y, w] of [[0.68, 2.8], [0.82, 3.4], [0.94, 2.2]]) { b.box(g, 0, h * y, 0, w, 0.1, 0.12, iron); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.cylinder(g, s * w / 2, h * y - 0.12 - i * 0.12, 0, 0.09, 0.07, "#7fb5b0"); }
  b.soft(g, 0, 1.5, 0.78, 0.5, 0.5, 0.05, "#f2c14e", 0.03); b.box(g, 0, 1.5, 0.82, 0.07, 0.28, 0.02, DARK);
};
/** Transformador viejo: aletas, óxido y una mancha de aceite. */
const transformer: Build = (b, g, f) => {
  const { w, d, h } = f;
  b.soft(g, 0, 0.1, 0, w + 0.3, 0.2, d + 0.3, "#8d8a80", 0.04);
  b.soft(g, 0, 0.2 + h * 0.32, 0, w * 0.72, h * 0.62, d * 0.8, "#7d8792", 0.06);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) b.box(g, s * w * 0.42, 0.2 + h * 0.3, (i - 2) * d * 0.16, w * 0.14, h * 0.5, 0.06, "#66707b");
  for (let i = -1; i <= 1; i++) { for (let k = 0; k < 4; k++) b.cylinder(g, i * w * 0.22, h * 0.72 + k * 0.12, 0, 0.12 - k * 0.012, 0.08, "#b5694a"); b.sphere(g, i * w * 0.22, h * 0.72 + 0.5, 0, 0.08, "#d9c25a"); }
  b.box(g, -0.3, h * 0.34, d * 0.41, 0.5, 0.7, 0.03, "#a5633f"); b.soft(g, 0.45, h * 0.42, d * 0.42, 0.42, 0.42, 0.04, "#f2c14e", 0.03);
  b.cylinder(g, w * 0.3, 0.21, d * 0.6, 0.45, 0.02, "#3a3530");
};
/** Aerogenerador moderno: torre alta, tres palas largas y una de ellas pintada para las aves. */
const turbine: Build = (b, g, f) => {
  b.cylinder(g, 0, 0.14, 0, 0.9, 0.28, "#b7b3a6");
  b.taper(g, 0, f.h / 2, 0, 0.42, 0.2, f.h, "#fbf9f2", 18);
  b.soft(g, 0, 0.95, 0.4, 0.5, 1.1, 0.1, "#8f9aa6", 0.05);
  b.soft(g, 0, f.h + 0.15, -0.15, 0.6, 0.62, 1.7, "#fffdf6", 0.2);
  const rotor = new THREE.Group();
  rotor.position.set(0, f.h + 0.15, 0.85); rotor.userData.spin = -(0.8 + f.variant * 0.18); rotor.rotation.z = f.variant;
  g.add(rotor);
  b.sphere(rotor, 0, 0, 0.05, 0.32, "#e9e6dc");
  const long = f.h * 0.4;
  for (let i = 0; i < 3; i++) {
    const arm = new THREE.Group(); arm.rotation.z = (i / 3) * Math.PI * 2; rotor.add(arm);
    b.soft(arm, 0.06, long * 0.3, 0, 0.42, long * 0.6, 0.1, i ? "#fffdf6" : DARK, 0.05); b.soft(arm, 0.02, long * 0.76, 0, 0.24, long * 0.5, 0.07, i ? "#fffdf6" : DARK, 0.04);
  }
};
export const DAM_FURNITURE: Partial<Record<FurnitureKind, Build>> = { dam, cliff, powerhouse, pylon, transformer, turbine };
