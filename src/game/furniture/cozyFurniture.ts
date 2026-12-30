import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;

/** Felipito en su percha: tronco con ramas, cuenco, cascabeles y un trofeo robado. */
const perch: Build = (b, g, f) => {
  const { h } = f;
  b.cylinder(g, 0, 0.05, 0, 0.36, 0.1, "#7a5638"); b.cylinder(g, 0, 0.11, 0, 0.3, 0.03, "#c99a63");
  b.tube(g, [[0, 0.1, 0], [0.05, h * 0.28, 0.02], [-0.03, h * 0.5, 0], [0, h * 0.62, 0]], 0.062, "#8a6242");
  b.tube(g, [[-0.42, h * 0.64, 0], [-0.1, h * 0.61, 0], [0.2, h * 0.63, 0], [0.45, h * 0.7, 0]], 0.048, "#96703f");
  b.hoop(g, 0, h * 0.62, 0, 0.055, 0.022, "#c9a24f");
  b.lathe(g, 0.4, h * 0.45, 0.02, [[0.05, 0], [0.12, 0.05], [0.13, 0.08], [0.11, 0.07]], "#c0563f"); b.tube(g, [[0.4, h * 0.68, 0], [0.4, h * 0.5, 0.02]], 0.008, "#d9c39a");
  for (const x of [-0.36, -0.3]) b.sphere(g, x, h * 0.54, 0.03, 0.03, "#f0c44c");
  // Calcetín de Nickolai, trofeo de guerra.
  b.soft(g, -0.18, h * 0.5, 0.05, 0.07, 0.2, 0.05, "#d9483b", 0.02); b.soft(g, -0.15, h * 0.44, 0.08, 0.07, 0.06, 0.11, "#d9483b", 0.02); b.box(g, -0.18, h * 0.555, 0.05, 0.075, 0.03, 0.055, "#fff6e4");
  const bird = new THREE.Group(); bird.position.set(0.05, h * 0.66, 0); bird.scale.setScalar(1.15); g.add(bird);
  const [slate, dark, cream, gold] = ["#5d6c80", "#36404e", "#fbefd9", "#f0b13a"];
  const body = b.sphere(bird, 0, 0.24, 0, 0.165, slate, 1.4); body.rotation.x = -0.14;
  const chest = b.sphere(bird, 0, 0.235, 0.045, 0.142, cream, 1.42); chest.rotation.x = -0.14;
  for (let i = 0; i < 11; i++) { const [x, y] = [((i % 4) - 1.5) * 0.052 + (Math.floor(i / 4) % 2) * 0.02, 0.12 + Math.floor(i / 4) * 0.075]; b.sphere(bird, x, y, 0.182 - Math.abs(x) * 0.42 - Math.abs(y - 0.22) * 0.14, 0.012, "#8a6a4c", 1.4); }
  b.sphere(bird, 0, 0.485, 0.02, 0.135, dark); b.sphere(bird, 0, 0.45, 0.06, 0.106, cream, 0.85);
  for (const s of [-1, 1]) {
    b.sphere(bird, s * 0.088, 0.435, 0.078, 0.034, dark, 1.7);
    b.sphere(bird, s * 0.066, 0.505, 0.118, 0.038, gold); b.sphere(bird, s * 0.068, 0.506, 0.139, 0.026, "#1d1712"); b.sphere(bird, s * 0.076, 0.518, 0.16, 0.009, "#ffffff");
    b.soft(bird, s * 0.068, 0.55, 0.118, 0.08, 0.02, 0.05, dark, 0.008).rotation.z = -s * 0.28;
    // Alas plegadas: hombro y plumas largas que se cruzan sobre la cola.
    const wing = b.sphere(bird, s * 0.148, 0.24, -0.03, 0.098, "#4a5668", 1.85); wing.rotation.z = -s * 0.1; wing.rotation.x = 0.2; wing.scale.x *= 0.5;
    for (let i = 0; i < 3; i++) b.soft(bird, s * (0.125 - i * 0.022), 0.06 - i * 0.03, -0.105 - i * 0.012, 0.045, 0.27, 0.018, i % 2 ? slate : dark, 0.008).rotation.x = 0.3;
    b.cylinder(bird, s * 0.06, 0.035, 0.03, 0.017, 0.07, gold); for (const a of [-0.35, 0, 0.35]) { const toe = b.sphere(bird, s * 0.06 + a * 0.05, 0.004, 0.06, 0.017, gold, 0.8); toe.scale.z *= 2; }
  }
  b.sphere(bird, 0, 0.475, 0.152, 0.032, gold, 0.8); b.taper(bird, 0, 0.452, 0.178, 0.028, 0.004, 0.075, "#3a3a40", 10).rotation.x = 2.35;
  for (let i = -1; i <= 1; i++) b.soft(bird, i * 0.038, -0.06, -0.15, 0.05, 0.3, 0.016, i ? slate : dark, 0.008).rotation.x = 0.22;
  // Pañuelo de Nickolai al cuello.
  b.hoop(bird, 0, 0.385, 0.02, 0.108, 0.024, "#d9643a").rotation.x = Math.PI / 2; b.taper(bird, 0, 0.345, 0.135, 0.004, 0.05, 0.09, "#d9643a", 3);
};

/** Mesa de ping-pong con paletas y pelota esperando. */
const pingpong: Build = (b, g, f) => {
  const { w, d, h } = f;
  b.soft(g, 0, h - 0.03, 0, w, 0.06, d, "#2f6f5a", 0.02);
  for (const s of [-1, 1]) { b.box(g, 0, h + 0.004, s * (d / 2 - 0.03), w - 0.04, 0.008, 0.03, "#fffaf0", false); b.box(g, s * (w / 2 - 0.03), h + 0.004, 0, 0.03, 0.008, d - 0.04, "#fffaf0", false); }
  b.box(g, 0, h + 0.004, 0, w - 0.04, 0.008, 0.014, "#fffaf0", false);
  b.soft(g, 0, h - 0.1, 0, w * 0.88, 0.09, d * 0.84, "#24523f", 0.02);
  for (const x of [-1, 1]) for (const z of [-1, 1]) { b.soft(g, x * w * 0.38, h / 2 - 0.04, z * d * 0.34, 0.07, h - 0.08, 0.07, "#6e452b", 0.02); b.sphere(g, x * w * 0.38, 0.04, z * d * 0.34, 0.045, "#3a3a40"); }
  b.box(g, 0, h + 0.07, 0, 0.012, 0.13, d + 0.08, "#e9efe6"); b.box(g, 0, h + 0.14, 0, 0.018, 0.018, d + 0.1, "#fffaf0"); for (const s of [-1, 1]) b.cylinder(g, 0, h + 0.07, s * (d / 2 + 0.05), 0.012, 0.17, "#5c5f66");
  for (const [x, z, c, a] of [[-w * 0.3, d * 0.16, "#cf3f35", 0.5], [w * 0.31, -d * 0.12, "#2f5f9a", -2.4]] as const) {
    const bat = new THREE.Group(); bat.position.set(x, h + 0.02, z); bat.rotation.y = a; g.add(bat);
    b.cylinder(bat, 0, 0, 0, 0.105, 0.016, "#d9b27a"); b.cylinder(bat, 0, 0.012, 0, 0.1, 0.01, c); b.soft(bat, 0, 0, 0.145, 0.036, 0.026, 0.11, "#a9713f", 0.01);
  }
  b.sphere(g, -w * 0.12, h + 0.03, d * 0.24, 0.03, "#fffdf6");
};

/** Mesita de té: tetera de hierro, cuenco, batidor de bambú y una flor. */
const teaset: Build = (b, g, f) => {
  const { w, d, h } = f;
  b.soft(g, 0, h - 0.03, 0, w, 0.07, d, "#b98a5c", 0.025); for (const x of [-1, 1]) for (const z of [-1, 1]) b.soft(g, x * w * 0.4, h / 2 - 0.03, z * d * 0.36, 0.06, h - 0.06, 0.06, "#8a6242", 0.02);
  b.soft(g, 0, h + 0.008, 0, w * 0.42, 0.012, d * 1.02, "#f2c4cd", 0.004);
  b.lathe(g, 0, h + 0.012, 0.04, [[0.045, 0], [0.05, 0.012], [0.1, 0.05], [0.112, 0.085], [0.1, 0.085], [0.06, 0.04], [0, 0.035]], "#5f7f74"); b.cylinder(g, 0, h + 0.075, 0.04, 0.096, 0.008, "#a9c266");
  b.lathe(g, -w * 0.32, h + 0.005, -0.03, [[0.06, 0], [0.1, 0.03], [0.108, 0.08], [0.06, 0.13], [0, 0.145]], "#3f4a4a"); b.sphere(g, -w * 0.32, h + 0.155, -0.03, 0.014, "#d8b25a"); b.tube(g, [[-w * 0.32 - 0.08, h + 0.1, -0.03], [-w * 0.32, h + 0.24, -0.03], [-w * 0.32 + 0.08, h + 0.1, -0.03]], 0.01, "#a9713f"); b.tube(g, [[-w * 0.32 + 0.09, h + 0.06, -0.03], [-w * 0.32 + 0.15, h + 0.1, -0.03]], 0.015, "#3f4a4a");
  b.lathe(g, w * 0.3, h + 0.005, 0.07, [[0.03, 0], [0.042, 0.02], [0.02, 0.055], [0.024, 0.12], [0, 0.125]], "#e0c07a");
  b.lathe(g, w * 0.36, h + 0.005, -0.12, [[0.03, 0], [0.045, 0.04], [0.02, 0.09], [0.028, 0.105]], "#f2b8c4"); b.cylinder(g, w * 0.36, h + 0.16, -0.12, 0.007, 0.12, "#6a9a48"); for (let i = 0; i < 5; i++) b.sphere(g, w * 0.36 + Math.cos(i * 1.257) * 0.034, h + 0.23, -0.12 + Math.sin(i * 1.257) * 0.034, 0.028, "#fff3ea", 0.5); b.sphere(g, w * 0.36, h + 0.238, -0.12, 0.018, "#f7c64f");
};

/** El desorden de Nickolai: ropa y botas (0), libros y tazas (1), leña a medio partir (2) o la siesta de Felipito (3). */
const mess: Build = (b, g, f) => {
  if (f.variant === 1) {
    [["#c0563f", 0.1], ["#5f8f8a", -0.35], ["#e0b04a", 0.5], ["#7a5a8a", -0.1]].forEach(([c, a], i) => { const y = 0.035 + i * 0.062; const book = b.soft(g, -0.14 + i * 0.02, y, 0, 0.34, 0.055, 0.25, c as string, 0.01); book.rotation.y = a as number; const page = b.box(g, -0.14 + i * 0.02, y, 0.006, 0.325, 0.036, 0.25, "#fff6e4"); page.rotation.y = a as number; });
    const open = b.soft(g, 0.25, 0.02, 0.18, 0.4, 0.03, 0.27, "#fff6e4", 0.01); open.rotation.y = 0.4;
    for (const [x, z, c] of [[0.2, -0.14, "#d9a24a"], [-0.02, 0.31, "#7fa04e"]] as const) { b.lathe(g, x, 0, z, [[0.045, 0], [0.055, 0.02], [0.058, 0.11], [0.048, 0.11], [0.044, 0.03], [0, 0.028]], c); b.hoop(g, x + 0.066, 0.06, z, 0.03, 0.009, c); }
  } else if (f.variant === 2) {
    b.cylinder(g, 0, 0.16, 0, 0.23, 0.32, "#7a5638"); b.cylinder(g, 0, 0.325, 0, 0.205, 0.012, "#e0c08c"); b.cylinder(g, 0, 0.333, 0, 0.11, 0.008, "#c99a63");
    const axe = b.cylinder(g, 0.1, 0.55, 0.02, 0.02, 0.56, "#a9713f"); axe.rotation.z = -0.5; b.soft(g, -0.03, 0.36, 0.02, 0.2, 0.1, 0.035, "#9aa2a8", 0.01).rotation.z = -0.5;
    for (let i = 0; i < 6; i++) { const log = b.cylinder(g, 0.42 + (i % 3) * 0.05, 0.07 + Math.floor(i / 3) * 0.12, -0.2 + (i % 3) * 0.17, 0.062, 0.42, i % 2 ? "#8a6242" : "#96703f"); log.rotation.set(0, i * 0.24, Math.PI / 2); }
    for (let i = 0; i < 9; i++) b.box(g, Math.cos(i * 2.4) * (0.3 + (i % 3) * 0.07), 0.008, Math.sin(i * 2.4) * 0.35, 0.07, 0.012, 0.03, "#e8cf9a", false).rotation.y = i;
  } else {
    // Camisa a cuadros, calcetín desparejado y las botas de siempre.
    b.sphere(g, -0.12, 0.05, 0, 0.27, "#c0563f", 0.3); b.sphere(g, 0.06, 0.09, 0.05, 0.19, "#a94634", 0.35); for (let i = 0; i < 4; i++) b.box(g, -0.24 + i * 0.1, 0.128 - Math.abs(i - 1.5) * 0.01, 0, 0.02, 0.01, 0.34, "#f0d9a8", false).rotation.y = 0.15;
    const sleeve = b.soft(g, -0.38, 0.045, 0.16, 0.3, 0.07, 0.12, "#c0563f", 0.03); sleeve.rotation.y = 0.7;
    for (const [x, z, a] of [[0.36, -0.1, 0.3], [0.5, 0.14, 1.6]] as const) { const boot = new THREE.Group(); boot.position.set(x, 0, z); boot.rotation.y = a; if (a > 1) { boot.rotation.z = Math.PI / 2; boot.position.y = 0.075; } g.add(boot); b.soft(boot, 0, 0.13, -0.03, 0.12, 0.24, 0.13, "#7a4f2c", 0.035); b.soft(boot, 0, 0.05, 0.05, 0.125, 0.1, 0.23, "#7a4f2c", 0.035); b.soft(boot, 0, 0.012, 0.045, 0.135, 0.03, 0.25, "#3a2c21", 0.01); b.soft(boot, 0, 0.245, -0.03, 0.135, 0.04, 0.145, "#d9b27a", 0.015); }
    b.soft(g, 0.06, 0.025, -0.3, 0.2, 0.045, 0.08, "#fff6e4", 0.02); b.soft(g, 0.15, 0.027, -0.26, 0.08, 0.05, 0.12, "#5f8f8a", 0.02);
  }
};

/** El Forestal entero en una mesa de cristal: río, casona, muelle, viñedo, pinos y farolillo. */
export function buildGrandTerrarium(b: Builder, g: THREE.Object3D, f: FurnitureDef) {
  const { w, d, h } = f;
  const top = h * 0.52;
  b.soft(g, 0, top * 0.5, 0, w * 0.96, top * 0.94, d * 0.92, "#8a5a38", 0.03); b.soft(g, 0, top, 0, w, 0.09, d, "#6e452b", 0.03);
  for (const s of [-1, 1]) { b.soft(g, s * w * 0.24, top * 0.5, d * 0.465, w * 0.42, top * 0.6, 0.03, "#a9713f", 0.02); b.sphere(g, s * 0.07, top * 0.5, d * 0.49, 0.025, "#f0c44c"); }
  // Placa de latón con el dibujo de un mando: aquí se juega.
  b.soft(g, 0, top + 0.005, d * 0.5, 0.5, 0.11, 0.03, "#f0c44c", 0.02); for (const x of [-0.12, 0, 0.12]) b.sphere(g, x, top + 0.005, d * 0.52, 0.022, ["#d9483b", "#fff6e4", "#3f7a52"][Math.round(x / 0.12) + 1]);
  const y = top + 0.06;
  b.soft(g, 0, y, 0, w * 0.93, 0.07, d * 0.86, "#7fa858", 0.02);
  b.tube(g, [[-w * 0.46, y + 0.02, -d * 0.12], [-w * 0.2, y + 0.02, d * 0.08], [w * 0.1, y + 0.02, -d * 0.05], [w * 0.46, y + 0.02, d * 0.2]], 0.034, "#6fbfe0");
  for (const [x, z, r] of [[-0.36, -0.28, 0.16], [0.3, -0.32, 0.2], [0.05, -0.36, 0.14]] as const) b.sphere(g, w * x, y + 0.02, d * z, r, "#6b9650", 0.55);
  for (let i = 0; i < 13; i++) { const [x, z] = [w * (-0.42 + ((i * 0.37) % 0.86)), d * (i % 2 ? -0.32 + (i % 5) * 0.03 : 0.3 - (i % 3) * 0.05)]; const s = 0.8 + (i % 3) * 0.25; b.cylinder(g, x, y + 0.06, z, 0.011, 0.07, "#7a5638"); b.taper(g, x, y + 0.13 * s, z, 0.055 * s, 0.004, 0.13 * s, ["#3f6845", "#4b7850", "#6f9a4c"][i % 3], 9); b.taper(g, x, y + 0.19 * s, z, 0.042 * s, 0.003, 0.1 * s, ["#4b7850", "#5a8a58", "#8bb060"][i % 3], 9); }
  // Casona, carpas, cancha y fogata en miniatura.
  b.soft(g, w * 0.16, y + 0.09, d * 0.06, 0.17, 0.11, 0.12, "#c9854f", 0.01); const roof = b.taper(g, w * 0.16, y + 0.185, d * 0.06, 0.135, 0.02, 0.09, "#c0563f", 4); roof.rotation.y = Math.PI / 4; b.box(g, w * 0.16, y + 0.08, d * 0.06 + 0.062, 0.035, 0.06, 0.006, "#6e452b");
  for (const [x, z, c] of [[-0.12, 0.26, "#e8a04a"], [-0.24, 0.22, "#5f8f8a"]] as const) b.taper(g, w * x, y + 0.075, d * z, 0.07, 0.004, 0.09, c, 4);
  b.box(g, w * 0.33, y + 0.038, d * 0.02, 0.2, 0.008, 0.12, "#c97a50"); b.box(g, w * 0.33, y + 0.055, d * 0.02, 0.006, 0.03, 0.13, "#fff6e4");
  b.sphere(g, 0, y + 0.05, d * 0.16, 0.028, "#ffb347", 1.4); b.sphere(g, -w * 0.33, y + 0.06, d * 0.05, 0.035, "#c98d5b"); b.soft(g, -w * 0.33 + 0.04, y + 0.043, d * 0.05, 0.09, 0.02, 0.03, "#ead8c4", 0.01);
  // Vitrina: cantoneras finas y tapa con farolillo.
  const high = h - y;
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cylinder(g, x * w * 0.465, y + high / 2, z * d * 0.43, 0.014, high, "#d8b25a");
  for (const z of [-1, 1]) b.box(g, 0, h, z * d * 0.43, w * 0.95, 0.025, 0.025, "#d8b25a", false); for (const x of [-1, 1]) b.box(g, x * w * 0.465, h, 0, 0.025, 0.025, d * 0.88, "#d8b25a", false);
  b.box(g, 0, h, 0, 0.02, 0.02, d * 0.86, "#d8b25a", false); b.cylinder(g, 0, h - 0.06, 0, 0.006, 0.1, "#d8b25a"); b.sphere(g, 0, h - 0.13, 0, 0.045, "#ffe9a0");
}

export const COZY_FURNITURE: Partial<Record<FurnitureKind, Build>> = { perch, pingpong, teaset, mess };
