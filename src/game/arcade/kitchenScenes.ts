import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { Scene } from "./kitchens";
import { plantTree } from "./stage";

/**
 * Lo que rodea a cada cocina de «¡Comedor lleno!»: suelo, pared y paisaje.
 * Lo quieto se funde en una sola malla; lo que se mueve va aparte y es poco.
 */
export interface KitchenScene {
  root: THREE.Group;
  sky: string;
  /** Color de los mesones. */
  desk: string;
  update: (dt: number, time: number) => void;
  /** De 0 a 1: cuánta agua cubre el piso. */
  swell: (k: number) => void;
}
type Bake = (build: (g: THREE.Group) => void, parent?: THREE.Object3D) => THREE.Group;
interface Look { sky: string; ground: string; tiles: readonly [string, string]; desk: string; wall?: string; trim?: readonly [string, string] }
const LOOKS: Record<Scene, Look> = {
  comedor: { sky: "#e9c79a", ground: "#b98f63", tiles: ["#f3e6cd", "#d9826b"], desk: "#b8794a", wall: "#f0dcb8", trim: ["#fff6e4", "#8fc4b8"] },
  carrito: { sky: "#a9d8ea", ground: "#7ba352", tiles: ["#e9e2d2", "#f2c14e"], desk: "#d9574a" },
  horno: { sky: "#e8b98a", ground: "#b07a4c", tiles: ["#d99a6a", "#c98555"], desk: "#a8683f", wall: "#e9d2a8", trim: ["#c4774c", "#e0a55a"] },
  caleta: { sky: "#9fd6e8", ground: "#2f8fa8", tiles: ["#c79a68", "#b98a58"], desk: "#4f8fc9" },
  noche: { sky: "#26304f", ground: "#3c4058", tiles: ["#8f8fae", "#6f7096"], desk: "#7a5f86", wall: "#5b628c", trim: ["#7d85b0", "#4c5480"] },
  fabrica: { sky: "#b9c4cc", ground: "#6a727c", tiles: ["#c4cbcf", "#aeb6bb"], desk: "#e2813f", wall: "#8f9aa4", trim: ["#ffd24a", "#3a3b44"] },
  nieve: { sky: "#cfe4f2", ground: "#f4f9fc", tiles: ["#d3edf7", "#bfe0ef"], desk: "#8a6242" },
  fonda: { sky: "#f2d9a0", ground: "#c9a063", tiles: ["#f3e6cd", "#dfc08a"], desk: "#c98a4e" },
};
const CELL = 1.15;

export function buildKitchenScene(scene: Scene, b: Builder, bake: Bake): KitchenScene {
  const look = LOOKS[scene], root = new THREE.Group();
  /** Lo que pasa de largo por detrás o por delante, y vuelve a entrar. */
  const riders: Array<{ g: THREE.Object3D; speed: number; span: number }> = [];
  const moves: Array<(time: number) => void> = [];
  const mover = (x: number, y: number, z: number, build: (g: THREE.Group) => void) => { const g = bake(build, root); g.position.set(x, y, z); return g; };
  let water: THREE.Object3D | null = null;

  bake((g) => {
    const outdoor = !look.wall;
    b.box(g, 0, -0.35, 0, 44, 0.3, 34, look.ground, false);
    // El piso llega más lejos bajo techo; al aire libre, solo lo que ocupa la cocina.
    const [cols, front] = outdoor ? [5, scene === "carrito" ? 2 : 3] : [9, 6];
    for (let x = -cols; x <= cols; x++) for (let z = -3; z <= front; z++) b.box(g, x * CELL, -0.09, z * CELL, CELL - 0.03, 0.2, CELL - 0.03, look.tiles[(x + z) & 1], false);
    if (look.wall && look.trim) {
      b.box(g, 0, 1.9, -4.1, 24, 3.8, 0.3, look.wall);
      for (let i = 0; i < 34; i++) for (let k = 0; k < 3; k++) b.box(g, -10.9 + i * 0.66, 1.15 + k * 0.42, -3.93, 0.62, 0.38, 0.03, (i + k) % 3 ? look.trim[0] : look.trim[1], false);
      // Campana sobre los fuegos y repisas con frascos.
      b.soft(g, 2.3, 2.75, -3.45, 2.7, 0.8, 1.1, "#aeb6bb", 0.1); b.soft(g, 2.3, 3.4, -3.6, 1.1, 1, 0.7, "#c4cbcf", 0.08);
      for (const x of [-4.4, -1]) { b.soft(g, x, 2.65, -3.7, 2.4, 0.1, 0.5, "#8a6242", 0.03); for (let i = 0; i < 5; i++) b.lathe(g, x - 0.95 + i * 0.47, 2.7, -3.7, [[0.13, 0], [0.16, 0.2], [0.1, 0.32], [0.11, 0.38]], ["#e2543f", "#ffd24a", "#7ba352", "#4f8fc9", "#c9a7e4"][i]); }
    }
    if (scene === "horno") {
      // Sacos de harina, canastos de pan y ristras de ají.
      for (const [x, z] of [[-7, -2.4], [-7.6, -1.2], [7.2, -2.2], [7.8, -0.8]] as const) { b.sphere(g, x, 0.5, z, 0.55, "#f3ead6", 0.95); b.taper(g, x, 1.05, z, 0.14, 0.28, 0.25, "#e2d3b4", 10); b.box(g, x, 0.55, z + 0.52, 0.4, 0.26, 0.04, "#e2543f"); }
      for (const x of [-6.7, 6.9]) { b.taper(g, x, 0.35, 2, 0.5, 0.75, 0.6, "#b98a58", 14); for (let i = 0; i < 6; i++) b.sphere(g, x + Math.cos(i) * 0.38, 0.75, 2 + Math.sin(i) * 0.38, 0.24, i % 2 ? "#d9973f" : "#e0a55a", 0.6); }
      for (const x of [-6.6, 5.4]) for (let i = 0; i < 8; i++) b.sphere(g, x + (i % 2 ? 0.09 : -0.09), 2.9 - i * 0.16, -3.7, 0.1, "#d9382f", 1.4);
    } else if (scene === "noche") {
      b.box(g, -7, 2.3, -3.9, 2.4, 1.9, 0.1, "#8a6242"); b.box(g, -7, 2.3, -3.84, 2.1, 1.6, 0.05, "#141b36"); b.box(g, -7, 2.3, -3.8, 0.08, 1.6, 0.04, "#8a6242");
      for (const [x, y] of [[-7.7, 2.7], [-7.2, 2.0], [-6.5, 1.9], [-6.2, 2.4]] as const) b.sphere(g, x, y, -3.79, 0.035, "#fff2a8");
      for (const x of [-6.6, 6.6]) { b.cylinder(g, x, 0.5, 0.5, 0.5, 1, "#5b4a6a"); for (let i = 0; i < 3; i++) b.cylinder(g, x + (i - 1) * 0.24, 1.15 + i * 0.05, 0.5, 0.07, 0.3 + i * 0.1, "#fff3d9"); }
    } else if (scene === "fabrica") {
      for (const y of [3.2, 3.55]) { const pipe = b.cylinder(g, -5, y, -3.7, 0.13, 9, y > 3.4 ? "#4f8fc9" : "#d9483b"); pipe.rotation.z = Math.PI / 2; }
      for (const x of [-7.2, 7.2]) { b.soft(g, x, 0.9, -1.4, 1.5, 1.8, 1.8, "#4f6a7a", 0.12); b.box(g, x, 1.2, -0.48, 1, 0.5, 0.04, "#1f2a32"); for (let i = 0; i < 3; i++) b.sphere(g, x - 0.3 + i * 0.3, 1.2, -0.45, 0.08, ["#7ed957", "#ffd24a", "#e2543f"][i]); }
      for (const x of [-6.6, 6.6]) for (let i = 0; i < 3; i++) b.soft(g, x + (i % 2) * 0.2, 0.3 + i * 0.55, 2, 0.9 - i * 0.1, 0.55, 0.9, i % 2 ? "#c98a4e" : "#d9a765", 0.04);
    } else if (scene === "fonda") {
      for (const x of [-7.4, 7.4]) for (const z of [-1, 2.2]) { b.cylinder(g, x, 0.45, z, 0.75, 0.08, "#fff6e4"); b.cylinder(g, x, 0.2, z, 0.12, 0.5, "#8a6242"); b.cylinder(g, x, 0.58, z, 0.14, 0.2, "#c9473a"); b.lathe(g, x + 0.3, 0.49, z + 0.2, [[0.02, 0], [0.16, 0.03], [0.2, 0.1], [0.16, 0.05]], "#b5653f"); }
    } else if (scene === "carrito") {
      b.box(g, 0, -0.19, -5.4, 44, 0.02, 3.4, "#5b5c67", false); b.box(g, 0, -0.19, 4.8, 44, 0.02, 3, "#5b5c67", false);
      // Carrocería baja, faroles y toldo a rayas en la ventanilla.
      b.soft(g, 0, -0.05, 2.6, 11.6, 0.5, 0.5, "#c9473a", 0.12); b.soft(g, 0, -0.05, -3.8, 11.6, 0.5, 0.5, "#c9473a", 0.12);
      b.soft(g, 6.6, 0.55, -0.6, 1.7, 1.5, 5.4, "#d9574a", 0.3); b.soft(g, 7, 1.45, -0.6, 0.9, 0.9, 4.6, "#bfe3ee", 0.2); for (const z of [-2.6, 1.4]) b.sphere(g, 7.45, 0.6, z, 0.24, "#fff2a8");
      for (let i = 0; i < 6; i++) { const flap = b.box(g, 5.45, 1.75, -1.05 + i * 0.38, 0.9, 0.05, 0.38, i % 2 ? "#ffffff" : "#e2543f"); flap.rotation.z = -0.3; }
    } else if (scene === "caleta") {
      for (const x of [-5.9, 5.9]) for (const z of [-3.4, 0, 3.6]) { b.cylinder(g, x, 0.2, z, 0.2, 1.5, "#7a5638"); b.cylinder(g, x, 0.98, z, 0.22, 0.08, "#fff6e4"); b.hoop(g, x, 0.6, z, 0.23, 0.05, "#e9d9b4").rotation.x = Math.PI / 2; }
      for (const x of [-5.9, 5.9]) for (const z of [-1.7, 1.8]) b.tube(g, [[x, 0.72, z - 1.7], [x, 0.4, z], [x, 0.72, z + 1.7]], 0.045, "#e9d9b4");
    } else if (scene === "nieve") {
      for (const [x, z, s] of [[-7.4, -3, 1.3], [-8.6, 0.5, 1], [7.5, -2.8, 1.2], [8.7, 0.6, 1.1], [-7.2, 3.4, 0.8], [7.4, 3.6, 0.8]] as const) { plantTree(b, g, x, -0.2, z, s, 0); b.sphere(g, x, 2.7 * s, z, 0.36 * s, "#ffffff", 0.7); b.sphere(g, x, -0.1, z, 0.9 * s, "#ffffff", 0.3); }
      for (let i = 0; i < 7; i++) { const x = -12 + i * 4, h = 3 + (i % 3); b.taper(g, x, h / 2 - 0.3, -10 - (i % 2) * 1.5, 3, 0.2, h, "#8fa4b8", 5); b.taper(g, x, h * 0.83 - 0.3, -10 - (i % 2) * 1.5, 1.08, 0.18, h * 0.36, "#ffffff", 5); }
    }
  }, root);

  if (scene === "carrito") {
    for (let i = 0; i < 7; i++) riders.push({ g: mover(-18 + i * 6, -0.17, -5.4, (g) => b.box(g, 0, 0, 0, 1.8, 0.02, 0.16, "#fff6e4", false)), speed: 7, span: 21 });
    for (let i = 0; i < 6; i++) riders.push({ g: mover(-18 + i * 7, -0.2, -9 - (i % 2), (g) => { if (i % 3 === 1) { b.soft(g, 0, 1, 0, 2.6, 2, 2, ["#f0c987", "#8fc4b8"][i % 2], 0.06); b.soft(g, 0, 2.15, 0, 3, 0.35, 2.4, "#c9473a", 0.08); b.box(g, 0, 0.7, 1.02, 0.6, 1.3, 0.04, "#7a5638"); } else plantTree(b, g, 0, 0, 0, 1.3, i); }), speed: 7, span: 21 });
    for (let i = 0; i < 4; i++) riders.push({ g: mover(-18 + i * 10, -0.2, 6.8, (g) => { b.sphere(g, 0, 0.3, 0, 0.6, "#6f9a4c", 0.7); b.sphere(g, 0.6, 0.2, 0.1, 0.4, "#8bb060", 0.7); }), speed: 7, span: 21 });
  } else if (scene === "caleta") {
    for (let i = 0; i < 3; i++) {
      const boat = mover([-9, 9, 1][i], -0.1, [-4.5, -5, -8.5][i], (g) => { const hull = b.sphere(g, 0, 0.2, 0, 0.7, ["#e2543f", "#ffd24a", "#4f8fc9"][i], 0.6); hull.scale.x = 2.8; b.box(g, 0, 0.5, 0, 2, 0.1, 0.9, "#fff6e4"); b.cylinder(g, 0.2, 1.3, 0, 0.05, 1.7, "#7a5638"); b.soft(g, -0.5, 0.85, 0, 0.7, 0.6, 0.7, "#fff6e4", 0.06); });
      moves.push((t) => { boat.position.y = -0.1 + Math.sin(t * 1.4 + i * 2) * 0.1; boat.rotation.z = Math.sin(t * 1.1 + i) * 0.06; });
    }
    for (let i = 0; i < 8; i++) riders.push({ g: mover(-14 + i * 4, -0.18, i % 2 ? 6 : -6.5 - (i % 3), (g) => { for (let k = 0; k < 3; k++) b.sphere(g, k * 0.5, 0, (k % 2) * 0.15, 0.25, "#d9f1f6", 0.15); }), speed: 0.7, span: 16 });
    // La ola: una lámina de agua que sube un dedo sobre las tablas.
    const sheet = water = new THREE.Mesh(b.box(new THREE.Group(), 0, 0, 0, 1, 1, 1, "#ffffff").geometry, b.mat("#8fd8ee", { transparent: true, opacity: 0.5 }));
    sheet.scale.set(12.6, 0.02, 8.6); sheet.position.set(0, -0.2, 0.3); sheet.visible = false;
    root.add(sheet);
  } else if (scene === "fonda") {
    // Banderines tricolores que ondean.
    for (const [z, y] of [[-3.6, 3.7], [5, 3.1]] as const) {
      const line = mover(0, y, z, (g) => { b.box(g, 0, 0, 0, 20, 0.03, 0.03, "#7a5638"); for (let i = 0; i < 24; i++) { const flag = b.taper(g, -9.6 + i * 0.83, -0.24, 0, 0.01, 0.3, 0.46, ["#d9382f", "#ffffff", "#2f5fb0"][i % 3], 3); flag.scale.z = 0.15; } });
      moves.push((t) => { line.rotation.x = Math.sin(t * 2 + z) * 0.16; });
    }
  } else if (scene === "fabrica") {
    for (const [x, r, way] of [[4.9, 0.7, 1], [6.05, 0.5, -1.4]] as const) {
      const gear = mover(x, 2.9, -3.75, (g) => { const disc = b.cylinder(g, 0, 0, 0, r * 0.8, 0.16, "#e2813f"); disc.rotation.x = Math.PI / 2; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, tooth = b.box(g, Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86, 0, 0.24, 0.24, 0.16, "#e2813f"); tooth.rotation.z = a; } const hub = b.cylinder(g, 0, 0, 0.05, 0.14, 0.16, "#3a3b44"); hub.rotation.x = Math.PI / 2; });
      moves.push((t) => { gear.rotation.z = t * way * 0.8; });
    }
  } else if (scene === "nieve") {
    for (let i = 0; i < 6; i++) {
      const flakes = mover(0, i, 0, (g) => { for (let k = 0; k < 10; k++) b.box(g, ((k * 5.3 + i * 2.9) % 22) - 11, (k % 3) * 0.3, ((k * 3.7 + i * 1.7) % 12) - 7, 0.07, 0.07, 0.07, "#ffffff", false); });
      moves.push((t) => { flakes.position.y = 6 - ((t * 0.9 + i) % 6); flakes.position.x = Math.sin(t * 0.6 + i) * 0.5; });
    }
  }

  return {
    root, sky: look.sky, desk: look.desk,
    update: (dt, time) => {
      for (const rider of riders) { rider.g.position.x -= rider.speed * dt; if (rider.g.position.x < -rider.span) rider.g.position.x += rider.span * 2; }
      for (const move of moves) move(time);
    },
    swell: (k) => { if (!water) return; water.visible = k > 0.02; water.position.y = 0.02 + k * 0.16; },
  };
}
