import * as THREE from "three";
import { createHero, HERO_CLOSE_UP, type HeroId, type HeroRig } from "../actors/hero";
import type { Builder } from "../render/builder";
import type { ArcadeId } from "./stage";

/**
 * Epílogo: lo último que se ve de una partida que, si no, se quedaría quieta.
 * Una cortina redonda tapa el corte y aparece quien jugó junto al objeto de ese
 * juego. Si salió bien, lo celebran los dos. Si no, el objeto se cae, da un
 * susto y se levanta solo: no pasó nada, otra vez.
 */
type Draw = (b: Builder, g: THREE.Object3D) => void;
interface Place { wall: string; dot: string; floor: string; rim: string }
const PLACES = {
  forge: { wall: "#a8593c", dot: "#bd6d4c", floor: "#7a4a38", rim: "#f0b13a" },
  net: { wall: "#33507a", dot: "#41628f", floor: "#4a5a78", rim: "#6fd0e0" },
  kitchen: { wall: "#f0cf9c", dot: "#f7dfb8", floor: "#e8a878", rim: "#c9473a" },
  gas: { wall: "#f2b98a", dot: "#f8cda6", floor: "#8b8d96", rim: "#e2543f" },
  field: { wall: "#bfe0d2", dot: "#d3ece1", floor: "#8fb05e", rim: "#c9ae7c" },
  water: { wall: "#a9dbe4", dot: "#c2e8ee", floor: "#e8cf9a", rim: "#3f8fb0" },
  night: { wall: "#2f3a72", dot: "#ffe9a8", floor: "#4b7850", rim: "#8b98d8" },
} satisfies Record<string, Place>;

const eyes = (b: Builder, g: THREE.Object3D, y: number, z: number, gap = 0.1, r = 0.045) => { for (const s of [-1, 1]) { b.sphere(g, s * gap, y, z, r, "#2b211c"); b.sphere(g, s * gap + r * 0.3, y + r * 0.35, z + r * 0.75, r * 0.32, "#ffffff"); } };
const wheel = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number) => { b.cylinder(g, x, y, z, r, 0.12, "#2b2d33").rotation.x = Math.PI / 2; b.cylinder(g, x, y, z + 0.03, r * 0.5, 0.1, "#d8dde0").rotation.x = Math.PI / 2; };
const jar = (b: Builder, g: THREE.Object3D, fill: string, lid: string) => { b.cylinder(g, 0, 0.3, 0, 0.32, 0.56, fill); b.cylinder(g, 0, 0.62, 0, 0.27, 0.1, "#e6f4f6"); b.cylinder(g, 0, 0.7, 0, 0.31, 0.12, lid); };

/** De cada juego, dónde acaba y qué objeto lo recuerda. */
export const EPILOGUES: Partial<Record<ArcadeId, { place: keyof typeof PLACES; toy: Draw }>> = {
  // --- Fundidora
  cast: { place: "forge", toy: (b, g) => { b.taper(g, 0, 0.42, 0, 0.42, 0.2, 0.6, "#e8b23a", 20); b.sphere(g, 0, 0.72, 0, 0.2, "#f2c65a", 0.7); b.cylinder(g, 0, 0.14, 0, 0.45, 0.08, "#f7d57a"); b.hoop(g, 0, 0.92, 0, 0.09, 0.03, "#8a6a2c"); b.sphere(g, 0, 0.09, 0, 0.09, "#8a6a2c"); eyes(b, g, 0.46, 0.33); } },
  crane: { place: "forge", toy: (b, g) => { b.soft(g, 0, 0.36, 0, 0.72, 0.68, 0.6, "#b98350", 0.05); for (const y of [0.12, 0.6]) b.box(g, 0, y, 0.31, 0.74, 0.09, 0.03, "#8a5f3d"); b.hoop(g, 0, 0.86, 0, 0.12, 0.035, "#f0b13a"); b.cylinder(g, 0, 0.73, 0, 0.05, 0.1, "#8d99a3"); eyes(b, g, 0.4, 0.32); } },
  powder: { place: "forge", toy: (b, g) => { b.cylinder(g, 0, 0.42, 0, 0.26, 0.72, "#d9402f"); b.sphere(g, 0, 0.78, 0, 0.26, "#d9402f", 0.6); b.cylinder(g, 0, 0.36, 0, 0.267, 0.24, "#f7c63d"); b.cylinder(g, 0, 0.98, 0, 0.07, 0.14, "#3a3b44"); b.box(g, 0.12, 1.08, 0, 0.36, 0.05, 0.09, "#3a3b44"); b.tube(g, [[-0.06, 0.98, 0], [-0.34, 0.9, 0.06], [-0.36, 0.5, 0.12]], 0.035, "#2b2d33"); eyes(b, g, 0.62, 0.24, 0.09); } },
  dress: { place: "forge", toy: (b, g) => { b.cylinder(g, 0, 0.04, 0, 0.34, 0.08, "#8d99a3"); b.cylinder(g, 0, 0.3, 0, 0.05, 0.5, "#8d99a3"); b.sphere(g, 0, 0.7, 0, 0.34, "#f0b13a", 0.85); b.cylinder(g, 0, 0.62, 0.02, 0.4, 0.05, "#d99a24"); b.soft(g, 0, 0.5, 0.3, 0.5, 0.34, 0.04, "#9fd0dc", 0.02); } },
  forge: { place: "forge", toy: (b, g) => { b.cylinder(g, 0, 0.18, 0, 0.34, 0.36, "#7a5236"); b.soft(g, 0, 0.44, 0, 0.44, 0.18, 0.34, "#5a626c", 0.04); b.soft(g, 0, 0.62, 0, 0.86, 0.2, 0.36, "#717b86", 0.05); b.cylinder(g, 0.14, 0.9, 0, 0.035, 0.5, "#b98350").rotation.z = -0.5; b.soft(g, 0.3, 1.1, 0, 0.18, 0.16, 0.32, "#d9643a", 0.03); eyes(b, g, 0.62, 0.19); } },
  // --- Centro de datos
  wires: { place: "net", toy: (b, g) => { b.soft(g, 0, 0.5, 0, 0.5, 0.52, 0.4, "#f7f2e2", 0.1); for (const s of [-1, 1]) b.cylinder(g, s * 0.12, 0.86, 0, 0.035, 0.24, "#d5b04a"); b.tube(g, [[0, 0.26, 0], [0.06, 0.08, 0.1], [0.42, 0.05, 0.14], [0.4, 0.06, -0.3], [-0.38, 0.05, -0.28], [-0.44, 0.06, 0.16]], 0.045, "#e2643f"); eyes(b, g, 0.52, 0.2); } },
  breakers: { place: "net", toy: (b, g) => { b.soft(g, 0, 0.46, 0, 0.66, 0.9, 0.3, "#c9d0d6", 0.05); b.soft(g, 0, 0.46, 0.16, 0.5, 0.7, 0.04, "#3a4354", 0.03); b.box(g, 0, 0.52, 0.26, 0.09, 0.36, 0.12, "#8d99a3"); b.sphere(g, 0, 0.72, 0.3, 0.1, "#e2543f"); b.sphere(g, 0.2, 0.2, 0.19, 0.045, "#7fe08a"); b.sphere(g, -0.2, 0.2, 0.19, 0.045, "#f7c63d"); } },
  air: { place: "net", toy: (b, g) => { b.cylinder(g, 0, 0.05, 0, 0.3, 0.1, "#dfe6ea"); b.cylinder(g, 0, 0.28, 0, 0.045, 0.4, "#aab6be"); b.hoop(g, 0, 0.78, 0, 0.36, 0.035, "#dfe6ea"); for (let i = 0; i < 4; i++) { const blade = b.soft(g, Math.cos(i * 1.571) * 0.17, 0.78 + Math.sin(i * 1.571) * 0.17, 0, 0.3, 0.16, 0.03, "#6fd0e0", 0.02); blade.rotation.z = i * 1.571 + 0.3; } b.sphere(g, 0, 0.78, 0.04, 0.08, "#ffffff"); } },
  thermal: { place: "net", toy: (b, g) => { b.soft(g, 0, 0.48, 0, 0.6, 0.94, 0.46, "#4a5a78", 0.05); for (let i = 0; i < 3; i++) { b.box(g, 0, 0.2 + i * 0.16, 0.235, 0.46, 0.06, 0.02, "#6fd0e0"); } b.sphere(g, 0, 1.02, 0, 0.22, "#8fc4ee", 0.6); b.cylinder(g, 0, 1.16, 0, 0.08, 0.06, "#ffffff"); eyes(b, g, 0.76, 0.24); } },
  maze: { place: "net", toy: (b, g) => { b.cylinder(g, 0, 0.36, 0, 0.36, 0.05, "#c2e8ee"); b.cylinder(g, 0, 0.06, 0, 0.38, 0.12, "#8d99a3"); b.sphere(g, 0, 0.44, 0, 0.24, "#a06ad0"); for (let i = 0; i < 9; i++) { const a = i * 0.698, y = 0.44 + Math.sin(i * 2.1) * 0.14; b.sphere(g, Math.cos(a) * 0.27, y, Math.sin(a) * 0.27, 0.06, "#c08ae8"); } b.cylinder(g, 0, 0.86, 0, 0.38, 0.1, "#8d99a3"); for (let i = 0; i < 8; i++) b.cylinder(g, Math.cos(i * 0.785) * 0.35, 0.46, Math.sin(i * 0.785) * 0.35, 0.018, 0.74, "#c2e8ee"); eyes(b, g, 0.48, 0.22, 0.08); } },
  // --- Restaurante
  pans: { place: "kitchen", toy: (b, g) => { b.cylinder(g, 0, 0.16, 0, 0.42, 0.24, "#3a3b44"); b.sphere(g, 0, 0.28, 0, 0.42, "#d5dde0", 0.42); b.sphere(g, 0, 0.5, 0, 0.07, "#c9473a"); b.box(g, 0.6, 0.22, 0, 0.44, 0.07, 0.1, "#7a4a30"); eyes(b, g, 0.17, 0.41); } },
  rush: { place: "kitchen", toy: (b, g) => { for (let i = 0; i < 6; i++) b.cylinder(g, (i % 2) * 0.03, 0.04 + i * 0.075, 0, 0.4 - (i % 3) * 0.02, 0.045, i % 2 ? "#ffffff" : "#8fc0d0"); b.sphere(g, 0, 0.5, 0, 0.24, "#e8b23a", 0.85); b.cylinder(g, 0, 0.74, 0, 0.05, 0.08, "#8a6a2c"); } },
  hood: { place: "kitchen", toy: (b, g) => { b.taper(g, 0, 0.32, 0, 0.3, 0.38, 0.6, "#5fa8c8", 20); b.cylinder(g, 0, 0.62, 0, 0.36, 0.05, "#eafaf6"); for (const [x, y, z, r] of [[-0.16, 0.7, 0.1, 0.15], [0.12, 0.72, 0.05, 0.18], [0, 0.82, -0.08, 0.13], [0.22, 0.66, 0.2, 0.09]]) b.sphere(g, x, y, z, r, "#ffffff"); b.soft(g, -0.2, 0.9, 0, 0.3, 0.16, 0.2, "#f7c63d", 0.04); eyes(b, g, 0.36, 0.35); } },
  pizza: { place: "kitchen", toy: (b, g) => { b.cylinder(g, 0, 0.5, 0, 0.48, 0.09, "#d99a52").rotation.x = Math.PI / 2; b.cylinder(g, 0, 0.5, 0.03, 0.4, 0.08, "#f7cf5b").rotation.x = Math.PI / 2; for (const [x, y] of [[-0.2, 0.66], [0.22, 0.64], [0, 0.28], [-0.24, 0.38], [0.24, 0.36]]) b.cylinder(g, x, y, 0.08, 0.075, 0.03, "#d9402f").rotation.x = Math.PI / 2; for (const [x, y] of [[0.02, 0.76], [-0.08, 0.36]]) b.sphere(g, x, y, 0.09, 0.05, "#5f9443", 0.5); eyes(b, g, 0.53, 0.09); } },
  tray: { place: "kitchen", toy: (b, g) => { b.cylinder(g, 0, 0.05, 0, 0.5, 0.05, "#c3ccd2"); b.sphere(g, 0, 0.08, 0, 0.4, "#e3eaee", 0.95); b.cylinder(g, 0, 0.1, 0, 0.42, 0.05, "#c3ccd2"); b.sphere(g, 0, 0.5, 0, 0.065, "#e8b23a"); eyes(b, g, 0.24, 0.36); } },
  // --- Gasolinera
  fuel: { place: "gas", toy: (b, g) => { b.soft(g, 0, 0.5, 0, 0.52, 0.96, 0.38, "#d9402f", 0.06); b.soft(g, 0, 0.72, 0.19, 0.38, 0.26, 0.03, "#fff6e4", 0.02); b.soft(g, 0, 1.03, 0, 0.6, 0.12, 0.44, "#fff6e4", 0.04); b.tube(g, [[0.27, 0.5, 0], [0.46, 0.3, 0.08], [0.4, 0.72, 0.1]], 0.035, "#2b2d33"); b.box(g, 0.38, 0.78, 0.1, 0.16, 0.1, 0.08, "#3a3b44"); eyes(b, g, 0.73, 0.21, 0.08); } },
  spill: { place: "gas", toy: (b, g) => { b.taper(g, 0, 0.28, 0, 0.26, 0.36, 0.52, "#c9473a", 20); b.sphere(g, 0, 0.52, 0, 0.33, "#e8cf9a", 0.55); b.cylinder(g, 0.12, 0.86, 0, 0.03, 0.66, "#b98350").rotation.z = -0.25; b.soft(g, 0.03, 0.56, 0.02, 0.2, 0.26, 0.05, "#8d99a3", 0.02); eyes(b, g, 0.32, 0.33); } },
  wash: { place: "gas", toy: (b, g) => { b.soft(g, 0, 0.3, 0, 0.98, 0.28, 0.5, "#f0a52a", 0.1); b.soft(g, -0.04, 0.54, 0, 0.56, 0.28, 0.44, "#f0a52a", 0.1); b.soft(g, -0.04, 0.55, 0.01, 0.46, 0.17, 0.45, "#9fd0dc", 0.04); for (const s of [-1, 1]) wheel(b, g, s * 0.28, 0.14, 0.22, 0.14); for (const [x, y, r] of [[-0.3, 0.5, 0.13], [-0.1, 0.72, 0.15], [0.12, 0.7, 0.11], [0.34, 0.46, 0.1]]) b.sphere(g, x, y, 0.06, r, "#ffffff"); } },
  unload: { place: "gas", toy: (b, g) => { b.cylinder(g, -0.14, 0.44, 0, 0.24, 0.66, "#f4f1ea").rotation.z = Math.PI / 2; b.cylinder(g, -0.14, 0.44, 0, 0.245, 0.1, "#d9402f").rotation.z = Math.PI / 2; b.soft(g, 0.36, 0.42, 0, 0.26, 0.42, 0.42, "#d9402f", 0.05); b.soft(g, 0.44, 0.5, 0, 0.12, 0.16, 0.43, "#9fd0dc", 0.02); b.box(g, 0, 0.18, 0, 0.96, 0.07, 0.36, "#3a3b44"); for (const x of [-0.34, -0.08, 0.34]) wheel(b, g, x, 0.12, 0.18, 0.12); } },
  tires: { place: "gas", toy: (b, g) => { for (let i = 0; i < 4; i++) { b.hoop(g, (i % 2) * 0.04, 0.12 + i * 0.21, 0, 0.29, 0.115, i % 2 ? "#33363d" : "#24262c").rotation.x = Math.PI / 2; } b.taper(g, 0, 1.06, 0, 0.17, 0.03, 0.36, "#f2742e", 14); b.cylinder(g, 0, 1.04, 0, 0.115, 0.07, "#ffffff"); } },
  // --- Campo y cielo
  bees: { place: "field", toy: (b, g) => { jar(b, g, "#f0a52a", "#fff6e4"); b.soft(g, 0, 0.32, 0.31, 0.32, 0.22, 0.04, "#fff6e4", 0.02); b.sphere(g, 0, 0.94, 0.02, 0.15, "#f7c63d", 0.85); b.cylinder(g, 0, 0.94, 0.02, 0.152, 0.05, "#3a2b22"); for (const s of [-1, 1]) b.sphere(g, s * 0.17, 1.05, -0.04, 0.12, "#eafaf6", 0.45); eyes(b, g, 0.99, 0.15, 0.055, 0.028); } },
  birds: { place: "field", toy: (b, g) => { b.cylinder(g, 0, 0.18, 0, 0.32, 0.36, "#8a5f3d"); b.cylinder(g, 0, 0.365, 0, 0.27, 0.02, "#e3c08a"); b.sphere(g, 0, 0.62, 0, 0.25, "#4f93c8"); b.sphere(g, 0, 0.56, 0.1, 0.19, "#f0dcc0"); b.taper(g, 0, 0.66, 0.3, 0.06, 0.01, 0.14, "#f2a03a", 8).rotation.x = Math.PI / 2; for (const s of [-1, 1]) b.sphere(g, s * 0.24, 0.6, -0.02, 0.13, "#3a78ac", 1.2); eyes(b, g, 0.72, 0.22, 0.1, 0.035); } },
  carrots: { place: "field", toy: (b, g) => { b.taper(g, 0, 0.2, 0, 0.32, 0.42, 0.4, "#b98350", 18); b.hoop(g, 0, 0.4, 0, 0.41, 0.045, "#8a5f3d").rotation.x = Math.PI / 2; for (const [x, z, r] of [[-0.2, 0.06, 0.2], [0.02, 0.12, 0], [0.22, 0.02, -0.22], [-0.05, -0.14, 0.1]]) { b.taper(g, x, 0.52, z, 0.03, 0.105, 0.46, "#ef8a33", 12).rotation.z = r; for (const s of [-1, 0, 1]) b.sphere(g, x - r * 0.3 + s * 0.05, 0.82, z, 0.07, "#5f9443", 1.7); } } },
  grapes: { place: "field", toy: (b, g) => { b.cylinder(g, 0, 0.3, 0, 0.36, 0.58, "#a8693c"); for (const y of [0.1, 0.5]) b.cylinder(g, 0, y, 0, 0.375, 0.06, "#5a626c"); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.24 * Math.sqrt((i % 9) / 9); b.sphere(g, Math.cos(a) * r, 0.66 + (i > 8 ? 0.13 : 0), Math.sin(a) * r, 0.1, i % 2 ? "#7a4a9a" : "#93609f"); } b.sphere(g, 0.06, 0.92, 0, 0.12, "#6d9a4e", 0.3); eyes(b, g, 0.32, 0.36); } },
  ants: { place: "field", toy: (b, g) => { b.cylinder(g, 0, 0.05, 0, 0.42, 0.1, "#b98350"); for (const [z, r] of [[-0.24, 0.17], [0, 0.12], [0.2, 0.16]]) b.sphere(g, 0, 0.32, z, r, "#6b3a24"); for (const s of [-1, 1]) { for (const z of [-0.12, 0, 0.1]) b.tube(g, [[s * 0.06, 0.3, z], [s * 0.26, 0.36, z * 1.6], [s * 0.34, 0.1, z * 2.2]], 0.02, "#4a2818"); b.tube(g, [[s * 0.05, 0.44, 0.26], [s * 0.12, 0.62, 0.32], [s * 0.2, 0.66, 0.4]], 0.016, "#4a2818"); } b.soft(g, 0, 0.62, -0.1, 0.4, 0.22, 0.3, "#f7cf5b", 0.05); eyes(b, g, 0.36, 0.34, 0.07, 0.035); } },
  bow: { place: "field", toy: (b, g) => { for (const [r, c, z] of [[0.46, "#f4f1ea", 0], [0.35, "#5f93b0", 0.02], [0.23, "#d9402f", 0.04], [0.1, "#f7c63d", 0.06]] as const) b.cylinder(g, 0, 0.62, z, r, 0.08, c).rotation.x = Math.PI / 2; for (const s of [-1, 1]) b.cylinder(g, s * 0.26, 0.26, -0.06, 0.035, 0.56, "#8a5f3d").rotation.z = s * 0.24; const shaft = b.cylinder(g, 0.05, 0.67, 0.36, 0.018, 0.56, "#d8b47a"); shaft.rotation.x = Math.PI / 2 - 0.12; b.box(g, 0.05, 0.71, 0.62, 0.12, 0.015, 0.14, "#e2543f"); } },
  sort: { place: "field", toy: (b, g) => { for (const [x, c, d] of [[-0.31, "#4f93c8", "#3a78ac"], [0, "#6d9a4e", "#54803a"], [0.31, "#f0b13a", "#d0942a"]] as const) { b.taper(g, x, 0.32, 0, 0.11, 0.145, 0.62, c, 16); b.sphere(g, x, 0.63, 0, 0.15, d, 0.5); b.cylinder(g, x, 0.4, 0.09, 0.055, 0.1, "#fff6e4").rotation.x = Math.PI / 2; } } },
  kite: { place: "field", toy: (b, g) => { const kite = b.box(g, 0, 0.72, 0, 0.56, 0.56, 0.03, "#fff6e4"); kite.rotation.z = Math.PI / 4; const low = b.box(g, 0.1, 0.62, 0.012, 0.28, 0.56, 0.03, "#d9402f"); low.rotation.z = Math.PI / 4; const top = b.box(g, -0.1, 0.82, 0.02, 0.28, 0.28, 0.035, "#3a5fa8"); top.rotation.z = Math.PI / 4; b.tube(g, [[0, 0.33, 0], [0.12, 0.22, 0.04], [-0.08, 0.13, 0.08], [0.1, 0.04, 0.12]], 0.018, "#f7c63d"); for (const [x, y] of [[0.08, 0.22], [-0.04, 0.12]]) b.box(g, x, y, 0.06, 0.12, 0.06, 0.02, "#e78fa8"); } },
  stars: { place: "night", toy: (b, g) => { for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5, leg = b.cylinder(g, Math.cos(a) * 0.15, 0.28, Math.sin(a) * 0.15, 0.028, 0.6, "#b98350"); leg.rotation.set(-Math.sin(a) * 0.45, 0, Math.cos(a) * 0.45); } const tube = b.cylinder(g, 0, 0.74, 0, 0.12, 0.66, "#4f93c8"); tube.rotation.set(0.25, 0, -0.9); const end = b.cylinder(g, 0.29, 0.97, 0.06, 0.15, 0.14, "#f7c63d"); end.rotation.set(0.25, 0, -0.9); b.sphere(g, 0, 0.58, 0, 0.08, "#f7c63d"); } },
  // --- Agua
  crossing: { place: "water", toy: (b, g) => { b.taper(g, 0, 0.24, 0, 0.28, 0.38, 0.46, "#3f8fb0", 20); b.cylinder(g, 0, 0.47, 0, 0.35, 0.03, "#a9dbe4"); const fish = b.sphere(g, 0, 0.74, 0, 0.19, "#e88a72", 1.6); fish.rotation.z = 0.12; b.sphere(g, 0, 0.7, 0.07, 0.15, "#f6d3c2", 1.5); for (const s of [-1, 1]) b.sphere(g, s * 0.2, 0.7, 0, 0.1, "#d0705a", 0.5); eyes(b, g, 0.92, 0.15, 0.08, 0.035); } },
  olympic: { place: "water", toy: (b, g) => { b.hoop(g, 0, 0.18, 0, 0.32, 0.15, "#f7c63d").rotation.x = Math.PI / 2; b.cylinder(g, 0, 0.4, 0.28, 0.09, 0.3, "#f7c63d"); b.sphere(g, 0, 0.62, 0.3, 0.17, "#f7c63d"); b.taper(g, 0, 0.6, 0.48, 0.07, 0.03, 0.14, "#f2742e", 10).rotation.x = Math.PI / 2; eyes(b, g, 0.68, 0.43, 0.08, 0.03); } },
};

/** Cuándo pasa cada cosa, en segundos desde el final de la partida. */
export const EPILOGUE = { wait: 1.5, close: 0.42, open: 0.5, tip: 1.5, fall: 0.38, lie: 1.1, rise: 0.45 } as const;
export interface EpilogueStage {
  mobile: boolean; builder: Builder; heroId: HeroId;
  bake: (build: (g: THREE.Group) => void, parent?: THREE.Object3D) => THREE.Group;
  burst: (x: number, y: number, z: number, colors: readonly string[], count: number, speed?: number, size?: number, fall?: number) => void;
  sfx: (name: "thud" | "pickup" | "bow", volume: number) => void;
}
const DEEP = -70;
const TOY = { x: 0.58, z: 0.1 };
export class Epilogue {
  private readonly room = new THREE.Group();
  private readonly rig: HeroRig;
  private readonly toy: THREE.Group;
  private readonly iris: THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>;
  private time = 0;
  private fallen = false;
  private risen = false;
  constructor(private stage: EpilogueStage, scene: THREE.Object3D, id: ArcadeId, private good: boolean) {
    const { builder: b } = stage, { place, toy } = EPILOGUES[id]!, look: Place = PLACES[place];
    this.room.position.y = DEEP; this.room.visible = false; scene.add(this.room);
    stage.bake((g) => {
      b.box(g, 0, 2, -3, 26, 16, 0.2, look.wall);
      for (let i = 0; i < 84; i++) b.sphere(g, -7.2 + (i % 12) * 1.3 + (Math.floor(i / 12) % 2) * 0.65, -1.6 + Math.floor(i / 12) * 1.2, -2.88, place === "night" ? 0.05 : 0.13, look.dot, 1).scale.z = 0.02;
      // Una tarima redonda, con su borde.
      b.cylinder(g, 0, -0.1, 0, 1.62, 0.16, look.rim); b.cylinder(g, 0, -0.05, 0, 1.5, 0.12, look.floor); b.cylinder(g, 0, -0.95, 0, 1.1, 1.6, look.rim);
    }, this.room);
    this.toy = stage.bake((g) => toy(b, g), this.room);
    this.toy.position.set(TOY.x, 0, TOY.z); this.toy.rotation.y = -0.25;
    this.rig = createHero(stage.mobile, stage.heroId);
    this.rig.root.scale.setScalar(HERO_CLOSE_UP); this.rig.root.position.set(-0.52, 0.01, 0); this.rig.root.rotation.y = 0.35;
    this.rig.marker.visible = false; this.rig.gear(false);
    this.room.add(this.rig.root);
    this.iris = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: look.rim, fog: false, depthTest: false, depthWrite: false, transparent: true }));
    this.iris.renderOrder = 999; this.iris.visible = false; scene.add(this.iris);
  }
  /** Ya se ve el decorado: manda su cámara. */
  get shown() { return this.time >= EPILOGUE.close; }
  dispose() { this.rig.dispose(); this.iris.geometry.dispose(); this.iris.material.dispose(); }

  update(dt: number, camera: THREE.PerspectiveCamera) {
    this.time += dt;
    const { close, open } = EPILOGUE, t = this.time - close;
    if (t >= 0) {
      this.room.visible = true;
      this.act(t, dt);
      const near = 1 - (1 - Math.min(1, t / 1.2)) ** 3;
      camera.up.set(0, 1, 0);
      camera.position.set(Math.sin(t * 0.35) * 0.18, DEEP + 1.15, 5.7 - near * 0.7);
      camera.lookAt(0, DEEP + 0.42, 0);
    }
    // La cortina se cierra sobre la partida y se abre sobre el decorado.
    const cover = t < 0 ? this.time / close : 1 - t / open;
    this.iris.visible = cover > 0;
    if (cover <= 0) return;
    const deep = camera.near * 1.5 + 0.2, tall = Math.tan((camera.fov * Math.PI) / 360) / camera.zoom * deep;
    this.iris.quaternion.copy(camera.quaternion);
    this.iris.position.set(0, 0, -deep).applyQuaternion(camera.quaternion).add(camera.position);
    const eased = cover * cover * (3 - 2 * cover);
    this.iris.scale.setScalar(Math.max(0.0001, eased * tall * Math.hypot(1, camera.aspect) * 1.05));
  }

  private act(t: number, dt: number) {
    const { toy, rig, stage } = this, { tip, fall, lie, rise } = EPILOGUE, down = tip + fall, up = down + lie;
    let heat = false, cheer = false, dancing = false;
    if (this.good) {
      // Brincan a la vez; el objeto se aplasta un poco al caer.
      const hop = Math.abs(Math.sin(t * 5.2)), calm = Math.max(0.3, 1 - Math.max(0, t - 3) * 0.3);
      toy.position.y = hop * 0.3 * calm; toy.scale.set(1 + (1 - hop) * 0.07 * calm, 1 - (1 - hop) * 0.09 * calm, 1 + (1 - hop) * 0.07 * calm);
      toy.rotation.y = -0.25 + Math.sin(t * 2.6) * 0.35 * calm;
      cheer = t < 3; dancing = !cheer;
      if (t < 3 && Math.random() < dt * 10) stage.burst((Math.random() - 0.5) * 2.2, DEEP + 1.6, 0.2, ["#f08a8a", "#ffd27a", "#8fc0e0", "#fff3ea"], 1, 0.7, 0.035, 0.9);
    } else {
      const lean = t < tip ? Math.sin(t * 7) * 0.09 * (t / tip) : t < down ? ((t - tip) / fall) ** 2 * 1.45 : t < up ? 1.45 + Math.sin((t - down) * 26) * 0.05 * Math.max(0, 1 - (t - down) * 3) : 1.45 * Math.max(0, 1 - (t - up) / rise);
      toy.rotation.z = -lean;
      // Al tumbarse ocupa más a lo ancho: se corre hacia dentro para no salirse en vertical.
      toy.position.x = TOY.x - Math.min(1, Math.max(0, lean) / 1.45) * 0.42;
      toy.position.y = t > up && t < up + rise ? Math.sin(((t - up) / rise) * Math.PI) * 0.45 : t > tip ? Math.min(1, lean) * 0.24 : 0;
      if (t >= down && !this.fallen) { this.fallen = true; stage.sfx("thud", 0.6); stage.burst(TOY.x, DEEP + 0.1, 0.3, ["#fff3ea", "#e3d6bd"], 10, 0.9, 0.05, 1.5); }
      if (t >= up + rise && !this.risen) { this.risen = true; stage.sfx("pickup", 0.4); }
      heat = t >= down - 0.05 && t < up; cheer = t > up + 0.2 && t < up + 2;
    }
    rig.animate({ speed: 0, spraying: false, heat, cheer, blocked: false, dancing }, t, dt);
  }
}
