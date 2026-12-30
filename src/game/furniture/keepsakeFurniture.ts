import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

type Draw = (b: Builder, g: THREE.Object3D) => void;
const [WOOD, DARK, CREAM, GOLD, RED, GREEN] = ["#a9744a", "#33302e", "#fff6e4", "#e8b93f", "#d0342f", "#5f9a4e"];

/** Encima del pedestal: la altura cero es su tapa. En el orden de `FRIENDS`. */
const KEEPSAKES: readonly Draw[] = [
  // Casco con ala, cresta y abolladura.
  (b, g) => { b.taper(g, 0, 0.03, 0, 0.27, 0.25, 0.05, "#a3221f"); b.sphere(g, 0, 0.06, 0, 0.2, RED, 0.95); b.soft(g, 0, 0.21, 0, 0.05, 0.1, 0.34, "#a3221f", 0.02); b.soft(g, 0, 0.13, 0.19, 0.12, 0.13, 0.03, GOLD, 0.02); b.sphere(g, 0.13, 0.18, 0.08, 0.035, "#8a1c1a", 0.6); },
  // Farolito.
  (b, g) => { b.taper(g, 0, 0.03, 0, 0.13, 0.11, 0.06, DARK); b.cylinder(g, 0, 0.17, 0, 0.08, 0.22, "#ffd978"); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.cylinder(g, x * 0.075, 0.17, z * 0.075, 0.012, 0.24, DARK); b.taper(g, 0, 0.32, 0, 0.12, 0.04, 0.09, DARK); b.hoop(g, 0, 0.42, 0, 0.06, 0.012, DARK); },
  // Sombrero de exploradora.
  (b, g) => { b.taper(g, 0, 0.02, 0, 0.28, 0.27, 0.03, "#9a7850"); b.taper(g, 0, 0.12, 0, 0.17, 0.14, 0.18, "#b08a5c"); b.taper(g, 0, 0.06, 0, 0.176, 0.172, 0.05, GREEN); b.sphere(g, 0.16, 0.08, 0.08, 0.04, "#f2705a"); },
  // Rosal en maceta.
  (b, g) => { b.taper(g, 0, 0.08, 0, 0.1, 0.14, 0.16, "#c46b43"); b.sphere(g, 0, 0.28, 0, 0.17, GREEN, 0.9); for (const [x, y, z] of [[0, 0.44, 0.02], [0.13, 0.33, 0.09], [-0.13, 0.35, 0.07], [0.03, 0.28, 0.17]]) { b.sphere(g, x, y, z, 0.055, "#ee7fa4"); b.sphere(g, x, y + 0.025, z + 0.02, 0.03, "#c94b78"); } },
  // Olla con tapa y asas.
  (b, g) => { b.taper(g, 0, 0.12, 0, 0.18, 0.2, 0.22, "#c0563f"); b.taper(g, 0, 0.245, 0, 0.215, 0.2, 0.03, CREAM); b.sphere(g, 0, 0.255, 0, 0.17, CREAM, 0.35); b.sphere(g, 0, 0.34, 0, 0.035, WOOD); for (const s of [-1, 1]) b.soft(g, s * 0.23, 0.17, 0, 0.08, 0.04, 0.12, DARK, 0.015); },
  // Surtidor.
  (b, g) => { b.soft(g, 0, 0.2, 0, 0.22, 0.4, 0.16, RED, 0.04); b.soft(g, 0, 0.3, 0.085, 0.15, 0.1, 0.02, CREAM, 0.01); b.soft(g, 0, 0.13, 0.085, 0.12, 0.08, 0.02, "#f2c14e", 0.01); b.sphere(g, 0, 0.46, 0, 0.085, CREAM); b.cylinder(g, 0.14, 0.22, 0.02, 0.018, 0.24, DARK); b.soft(g, 0.14, 0.35, 0.04, 0.04, 0.05, 0.1, DARK, 0.01); },
  // Llave inglesa dorada, de pie.
  (b, g) => { b.soft(g, 0, 0.22, 0, 0.07, 0.34, 0.04, GOLD, 0.02); b.hoop(g, 0, 0.07, 0, 0.05, 0.025, GOLD); for (const s of [-1, 1]) b.soft(g, s * 0.065, 0.44, 0, 0.06, 0.13, 0.05, GOLD, 0.02); b.soft(g, 0, 0.385, 0, 0.17, 0.06, 0.05, GOLD, 0.02); },
  // Lomito.
  (b, g) => { b.taper(g, 0, 0.015, 0, 0.24, 0.26, 0.03, CREAM); b.taper(g, 0, 0.07, 0, 0.17, 0.18, 0.08, "#d99a52"); b.taper(g, 0, 0.13, 0, 0.19, 0.19, 0.05, "#8a4f33"); b.taper(g, 0, 0.165, 0, 0.2, 0.2, 0.025, "#a7cf6a"); b.taper(g, 0, 0.19, 0, 0.19, 0.19, 0.025, "#e2574a"); b.sphere(g, 0, 0.21, 0, 0.185, "#e0a35c", 0.62); for (let i = 0; i < 6; i++) b.sphere(g, Math.cos(i * 1.05) * 0.1, 0.31, Math.sin(i * 1.05) * 0.1, 0.012, CREAM); },
  // Computador viejo.
  (b, g) => { b.soft(g, 0, 0.05, 0, 0.36, 0.1, 0.28, "#d8ccb0", 0.02); b.soft(g, 0, 0.25, -0.02, 0.3, 0.27, 0.24, "#e6dabd", 0.04); b.soft(g, 0, 0.26, 0.105, 0.23, 0.18, 0.02, "#25443a", 0.02); for (const [i, w] of [0.14, 0.09, 0.12].entries()) b.box(g, -0.09 + w / 2, 0.31 - i * 0.045, 0.118, w, 0.012, 0.006, "#7df0a8", false); b.sphere(g, 0.13, 0.05, 0.14, 0.012, "#7df0a8"); },
  // Taza.
  (b, g) => { b.lathe(g, 0, 0.02, 0, [[0.01, 0], [0.12, 0], [0.14, 0.05], [0.14, 0.26], [0.12, 0.26], [0.115, 0.05]], "#4a6b8f"); b.taper(g, 0, 0.25, 0, 0.115, 0.115, 0.02, "#5a3826"); b.hoop(g, 0.17, 0.15, 0, 0.065, 0.02, "#4a6b8f"); b.soft(g, 0, 0.15, 0.137, 0.14, 0.06, 0.015, CREAM, 0.005); },
  // Copihue de vidrio.
  (b, g) => { b.cylinder(g, 0, 0.2, -0.08, 0.014, 0.4, "#6fae7a"); b.cylinder(g, 0, 0.4, -0.03, 0.012, 0.12, "#6fae7a").rotation.x = Math.PI / 2; b.lathe(g, 0, 0.12, 0.03, [[0.1, 0], [0.08, 0.03], [0.07, 0.14], [0.045, 0.23], [0, 0.26]], "#e8546f"); b.cylinder(g, 0, 0.14, 0.03, 0.012, 0.1, CREAM); for (const s of [-1, 1]) b.sphere(g, s * 0.09, 0.3, -0.07, 0.07, "#8fd09a", 0.4); },
  // Campana en su arco.
  (b, g) => { for (const s of [-1, 1]) b.soft(g, s * 0.2, 0.22, 0, 0.05, 0.44, 0.07, WOOD, 0.015); b.soft(g, 0, 0.45, 0, 0.48, 0.06, 0.09, WOOD, 0.02); b.lathe(g, 0, 0.12, 0, [[0.15, 0], [0.13, 0.04], [0.1, 0.12], [0.085, 0.22], [0.04, 0.27], [0, 0.28]], GOLD); b.sphere(g, 0, 0.11, 0, 0.035, "#8a6a2f"); },
  // Frasco luminoso.
  (b, g) => { b.lathe(g, 0, 0, 0, [[0, 0], [0.17, 0], [0.18, 0.04], [0.06, 0.24], [0.055, 0.34], [0.075, 0.35], [0, 0.35]], "#8ff0d0"); b.taper(g, 0, 0.38, 0, 0.05, 0.06, 0.07, "#b98a5a"); for (const [x, y, z] of [[0.05, 0.08, 0.13], [-0.06, 0.12, 0.09], [0.01, 0.18, 0.08]]) b.sphere(g, x, y, z, 0.022, "#fdfde0"); },
  // Salvavidas, apoyado de pie.
  (b, g) => { b.hoop(g, 0, 0.24, 0, 0.17, 0.062, "#fffaf0"); for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; b.sphere(g, Math.cos(a) * 0.17, 0.24 + Math.sin(a) * 0.17, 0, 0.075, "#e8543f"); } b.soft(g, 0, 0.03, 0, 0.26, 0.05, 0.16, WOOD, 0.015); },
  // Bola de nieve con su casita.
  (b, g) => { b.taper(g, 0, 0.05, 0, 0.19, 0.16, 0.1, "#4f86b5"); b.taper(g, 0, 0.115, 0, 0.165, 0.15, 0.04, "#ffffff"); b.taper(g, 0.05, 0.24, 0, 0.09, 0.005, 0.22, "#3f7a52", 8); b.sphere(g, 0.05, 0.335, 0, 0.03, "#ffffff"); b.soft(g, -0.07, 0.17, 0.05, 0.09, 0.08, 0.08, "#c9574a", 0.01); b.soft(g, -0.07, 0.225, 0.05, 0.12, 0.035, 0.11, "#ffffff", 0.015); b.hoop(g, 0, 0.27, 0, 0.18, 0.012, "#d8eef8"); b.hoop(g, 0, 0.27, 0, 0.18, 0.012, "#d8eef8").rotation.y = Math.PI / 2; },
  // Araucaria en maceta.
  (b, g) => { b.taper(g, 0, 0.07, 0, 0.11, 0.14, 0.14, "#8a5a3b"); b.cylinder(g, 0, 0.27, 0, 0.022, 0.28, "#6b4a30"); for (const [y, r] of [[0.24, 0.17], [0.33, 0.14], [0.41, 0.09]]) { b.taper(g, 0, y, 0, r, r * 0.55, 0.045, "#3f7a4a", 9); b.taper(g, 0, y + 0.03, 0, r * 0.7, 0.02, 0.03, "#5f9a5a", 9); } b.sphere(g, 0, 0.46, 0, 0.03, "#5f9a5a"); },
];
const keepsake = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => {
  const { w, d } = f, top = 0.62;
  b.soft(g, 0, 0.05, 0, w, 0.1, d, "#7a5236", 0.03); b.soft(g, 0, 0.33, 0, w * 0.76, 0.5, d * 0.76, WOOD, 0.04); b.soft(g, 0, top - 0.03, 0, w * 0.94, 0.06, d * 0.94, "#7a5236", 0.025); b.soft(g, 0, 0.36, d * 0.385, w * 0.4, 0.1, 0.02, GOLD, 0.01);
  const on = g.children.length;
  KEEPSAKES[f.variant % KEEPSAKES.length](b, g);
  for (const part of g.children.slice(on)) part.position.y += top;
};

/** Cosas con gracia para cualquier rincón, desde el suelo. */
const TRINKETS: readonly Draw[] = [
  // 0 · Lámpara de lava.
  (b, g) => { b.taper(g, 0, 0.14, 0, 0.2, 0.12, 0.28, "#8a5fc0"); b.lathe(g, 0, 0.28, 0, [[0.12, 0], [0.16, 0.2], [0.09, 0.62], [0, 0.62]], "#f7a0c0"); for (const [x, y, r] of [[0.06, 0.45, 0.07], [-0.05, 0.6, 0.06], [0.03, 0.74, 0.05]]) b.sphere(g, x, y, 0.09, r, "#e8436f"); b.taper(g, 0, 0.95, 0, 0.1, 0.06, 0.12, "#8a5fc0"); },
  // 1 · Globo terráqueo.
  (b, g) => { b.taper(g, 0, 0.04, 0, 0.26, 0.2, 0.08, WOOD); b.cylinder(g, 0, 0.32, 0, 0.035, 0.5, WOOD); b.sphere(g, 0, 0.86, 0, 0.28, "#4f9fd0"); for (const [x, y, z, r] of [[0.1, 0.95, 0.2, 0.12], [-0.14, 0.8, 0.18, 0.11], [0.08, 0.7, 0.2, 0.08], [0.2, 0.86, 0.08, 0.1]]) b.sphere(g, x, y, z, r, "#7fb85a"); b.hoop(g, 0, 0.86, 0, 0.32, 0.02, GOLD).rotation.z = 0.4; },
  // 2 · Tocadiscos.
  (b, g) => { b.soft(g, 0, 0.3, 0, 0.8, 0.56, 0.55, WOOD, 0.05); b.soft(g, 0, 0.3, 0.28, 0.64, 0.36, 0.02, "#5a3d2a", 0.02); b.soft(g, 0, 0.62, 0, 0.74, 0.08, 0.5, "#e8705a", 0.03); b.taper(g, -0.08, 0.675, 0, 0.21, 0.21, 0.025, DARK, 24); b.taper(g, -0.08, 0.69, 0, 0.07, 0.07, 0.02, GOLD); b.soft(g, 0.22, 0.72, 0.02, 0.03, 0.03, 0.3, CREAM, 0.01).rotation.y = -0.5; },
  // 3 · Pecera.
  (b, g) => { b.soft(g, 0, 0.26, 0, 0.9, 0.5, 0.45, "#3f6f8a", 0.04); b.soft(g, 0, 0.74, 0, 0.84, 0.44, 0.38, "#8fd8ea", 0.03); b.soft(g, 0, 0.98, 0, 0.88, 0.05, 0.42, DARK, 0.02); b.box(g, 0, 0.55, 0.2, 0.78, 0.06, 0.01, "#f0d9a0", false); for (const [x, y, c] of [[-0.22, 0.8, "#f28a3a"], [0.1, 0.7, "#f2c14e"], [0.26, 0.86, "#e8546f"]] as const) { b.sphere(g, x, y, 0.2, 0.05, c, 0.7); b.soft(g, x - 0.065, y, 0.2, 0.04, 0.06, 0.015, c, 0.005); } for (const x of [-0.34, -0.02, 0.34]) b.soft(g, x, 0.65, 0.195, 0.03, 0.18, 0.015, GREEN, 0.007); },
  // 4 · Cactus con flor.
  (b, g) => { b.taper(g, 0, 0.14, 0, 0.17, 0.23, 0.28, "#e07a4a"); b.taper(g, 0, 0.27, 0, 0.21, 0.2, 0.03, "#6b4a30"); b.taper(g, 0, 0.58, 0, 0.12, 0.12, 0.6, "#5f9a5a", 10); b.sphere(g, 0, 0.88, 0, 0.12, "#5f9a5a"); for (const s of [-1, 1]) { b.cylinder(g, s * 0.17, 0.55 + s * 0.06, 0, 0.05, 0.16, "#5f9a5a").rotation.z = Math.PI / 2; b.taper(g, s * 0.24, 0.66 + s * 0.06, 0, 0.06, 0.055, 0.22, "#6faa68", 9); } b.sphere(g, 0, 1.02, 0, 0.07, "#f27aa8"); },
  // 5 · Reloj de pie.
  (b, g) => { b.soft(g, 0, 0.09, 0, 0.5, 0.18, 0.36, "#6b4630", 0.03); b.soft(g, 0, 0.72, 0, 0.38, 1.1, 0.28, "#8a5a3b", 0.03); b.soft(g, 0, 1.45, 0, 0.5, 0.46, 0.34, "#6b4630", 0.06); b.taper(g, 0, 1.45, 0.175, 0.17, 0.17, 0.02, CREAM, 24).rotation.x = Math.PI / 2; b.soft(g, 0.03, 1.49, 0.19, 0.02, 0.11, 0.01, DARK, 0.004).rotation.z = -0.5; b.soft(g, -0.02, 1.44, 0.19, 0.02, 0.08, 0.01, DARK, 0.004).rotation.z = 1; b.soft(g, 0, 0.75, 0.142, 0.22, 0.7, 0.01, "#3f2a1e", 0.005); b.cylinder(g, 0, 0.8, 0.155, 0.01, 0.42, GOLD); b.sphere(g, 0, 0.58, 0.155, 0.06, GOLD); },
  // 6 · Semáforo jubilado.
  (b, g) => { b.taper(g, 0, 0.05, 0, 0.24, 0.2, 0.1, DARK); b.cylinder(g, 0, 0.5, 0, 0.045, 0.85, "#5b5f63"); b.soft(g, 0, 1.25, 0, 0.32, 0.86, 0.26, "#3a3d42", 0.06); for (const [i, c] of ["#e8433a", "#f2c14e", "#5fc06a"].entries()) { b.sphere(g, 0, 1.52 - i * 0.27, 0.12, 0.09, c); b.soft(g, 0, 1.61 - i * 0.27, 0.17, 0.2, 0.02, 0.12, DARK, 0.008); } },
  // 7 · Robot de lata.
  (b, g) => { for (const s of [-1, 1]) { b.soft(g, s * 0.12, 0.12, 0, 0.14, 0.24, 0.2, "#7a858c", 0.03); b.cylinder(g, s * 0.31, 0.5, 0, 0.045, 0.34, "#7a858c"); b.sphere(g, s * 0.31, 0.32, 0, 0.065, RED); } b.soft(g, 0, 0.48, 0, 0.46, 0.5, 0.34, "#9fd0d8", 0.05); b.soft(g, 0, 0.5, 0.175, 0.26, 0.22, 0.02, CREAM, 0.01); for (const [i, c] of [RED, GOLD, GREEN].entries()) b.sphere(g, -0.07 + i * 0.07, 0.54, 0.19, 0.025, c); b.soft(g, 0, 0.9, 0, 0.38, 0.28, 0.3, "#9fd0d8", 0.05); for (const s of [-1, 1]) b.sphere(g, s * 0.09, 0.93, 0.15, 0.045, "#ffe27a"); b.soft(g, 0, 0.82, 0.152, 0.18, 0.03, 0.01, DARK, 0.004); b.cylinder(g, 0, 1.1, 0, 0.014, 0.14, DARK); b.sphere(g, 0, 1.19, 0, 0.04, RED); },
  // 8 · Pudú de peluche.
  (b, g) => { const c = "#a86a42"; b.sphere(g, 0, 0.32, 0, 0.3, c, 0.95); b.sphere(g, 0, 0.3, 0.12, 0.21, "#f0d9b8", 0.95); b.sphere(g, 0, 0.78, 0.04, 0.23, c, 0.92); b.sphere(g, 0, 0.71, 0.2, 0.12, "#f0d9b8", 0.8); b.sphere(g, 0, 0.75, 0.31, 0.035, DARK); for (const s of [-1, 1]) { b.sphere(g, s * 0.1, 0.83, 0.22, 0.03, DARK); b.sphere(g, s * 0.22, 0.95, 0, 0.09, c, 1.2); b.taper(g, s * 0.08, 1.03, 0, 0.03, 0.012, 0.12, "#6b4a30"); b.sphere(g, s * 0.19, 0.1, 0.22, 0.1, "#6b4028"); b.sphere(g, s * 0.27, 0.42, 0.1, 0.09, c, 1.3); } },
  // 9 · Letrero de patita.
  (b, g) => { b.soft(g, 0, 0.05, 0, 0.7, 0.1, 0.3, DARK, 0.03); for (const s of [-1, 1]) b.cylinder(g, s * 0.26, 0.45, 0, 0.022, 0.8, "#5b5f63"); b.soft(g, 0, 1.12, 0, 0.92, 0.84, 0.1, "#2a2440", 0.08); b.sphere(g, 0, 1, 0.05, 0.19, "#ff7ab8", 0.8); for (const [x, y] of [[-0.24, 1.2], [-0.085, 1.33], [0.085, 1.33], [0.24, 1.2]]) b.sphere(g, x, y, 0.05, 0.078, "#7af0ff", 1.15); },
  // 10 · Torre de cajas de pizza.
  (b, g) => { for (let i = 0; i < 6; i++) { const box = b.soft(g, (i % 2) * 0.03, 0.05 + i * 0.095, 0, 0.56, 0.08, 0.56, i % 2 ? "#f0dcb4" : "#e2c48e", 0.015); box.rotation.y = Math.sin(i * 2.4) * 0.16; } b.taper(g, 0, 0.625, 0, 0.25, 0.25, 0.03, "#d99a52", 24); b.taper(g, 0, 0.645, 0, 0.215, 0.215, 0.02, "#f7cf6a", 24); for (let i = 0; i < 5; i++) b.taper(g, Math.cos(i * 1.26) * 0.12, 0.66, Math.sin(i * 1.26) * 0.12, 0.04, 0.04, 0.012, RED, 12); },
  // 11 · Velero.
  (b, g) => { b.soft(g, 0, 0.3, 0, 0.84, 0.58, 0.36, WOOD, 0.04); b.soft(g, 0, 0.68, 0, 0.66, 0.12, 0.2, "#3f6f9a", 0.05); b.soft(g, 0, 0.76, 0, 0.58, 0.03, 0.17, CREAM, 0.01); b.cylinder(g, 0, 1.08, 0, 0.016, 0.66, "#6b4a30"); b.gable(g, 0.17, 0.84, 0, 0.3, 0.48, 0.02, CREAM); b.gable(g, -0.14, 0.84, 0, 0.24, 0.36, 0.02, "#e8705a"); b.soft(g, 0.06, 1.4, 0, 0.12, 0.07, 0.01, RED, 0.004); },
  // 12 · Letrero de salida.
  (b, g) => { b.taper(g, 0, 0.04, 0, 0.22, 0.18, 0.08, DARK); b.cylinder(g, 0, 0.5, 0, 0.03, 0.9, "#8a8f96"); b.soft(g, 0, 1.12, 0, 0.84, 0.42, 0.1, "#2f9a5a", 0.04); b.soft(g, -0.22, 1.12, 0.055, 0.2, 0.3, 0.01, CREAM, 0.005); b.sphere(g, 0.05, 1.23, 0.055, 0.04, CREAM); b.soft(g, 0.05, 1.12, 0.055, 0.06, 0.15, 0.01, CREAM, 0.005).rotation.z = -0.25; for (const s of [-1, 1]) b.soft(g, 0.05 + s * 0.05, 1.01, 0.055, 0.035, 0.13, 0.01, CREAM, 0.004).rotation.z = s * 0.5; b.soft(g, 0.27, 1.12, 0.055, 0.16, 0.04, 0.01, CREAM, 0.004); },
  // 13 · Fuente de escritorio.
  (b, g) => { b.taper(g, 0, 0.26, 0, 0.24, 0.32, 0.5, "#8f8b80"); b.taper(g, 0, 0.52, 0, 0.36, 0.38, 0.08, "#a8a498"); b.taper(g, 0, 0.565, 0, 0.32, 0.32, 0.02, "#7cd0e4"); b.taper(g, 0, 0.7, 0, 0.07, 0.05, 0.28, "#8f8b80"); b.taper(g, 0, 0.84, 0, 0.1, 0.2, 0.06, "#a8a498"); b.taper(g, 0, 0.875, 0, 0.17, 0.17, 0.015, "#7cd0e4"); b.sphere(g, 0, 0.95, 0, 0.06, "#d8f4fa", 1.4); for (let i = 0; i < 5; i++) b.sphere(g, Math.cos(i * 1.26) * 0.27, 0.58, Math.sin(i * 1.26) * 0.27, 0.035, i % 2 ? "#f2a6b8" : GREEN, 0.6); },
];
const trinket = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => TRINKETS[f.variant % TRINKETS.length](b, g);
export const KEEPSAKE_COUNT = KEEPSAKES.length, TRINKET_COUNT = TRINKETS.length;
export const KEEPSAKE_FURNITURE: Partial<Record<FurnitureKind, (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void>> = { keepsake, trinket };
