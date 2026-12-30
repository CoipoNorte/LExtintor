import { buildWayfinder } from "./wayfinding";
import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

import { CITY_FURNITURE } from "./cityFurniture";
import { ESTATE_FURNITURE } from "./estateFurniture";
import { LAB_FURNITURE } from "./labFurniture";
import { DOWNTOWN_FURNITURE } from "./downtownFurniture";
import { buildMetroGate } from "./metroGate";
import { QUARTER_FURNITURE } from "./quarterFurniture";
import { buildPod, buildVibe, homeStyle } from "./vibe";
import { MUSIC_FURNITURE } from "./musicFurniture";
import { BEACH_FURNITURE } from "./beachFurniture";
import { DAM_FURNITURE } from "./damFurniture";

type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const WOOD = "#8a5f3d";
const PALETTES = [
  { wall: "#f6dfb8", roof: "#c9573f", trim: "#fff8ea", door: "#4f8f86" }, { wall: "#cfe3dc", roof: "#5f7f9c", trim: "#fffaf0", door: "#d9814a" },
  { wall: "#f4c9b8", roof: "#7a5a86", trim: "#fff6ea", door: "#5f8f5a" }, { wall: "#e6e0f0", roof: "#c98a3c", trim: "#fffaf4", door: "#b5503f" },
];

/** Casa de vecinos: tejado de tejas, chimenea, porche y flores en las ventanas. */
const home: Build = (b, g, f) => {
  const { w, d, h } = f;
  const style = homeStyle(f.variant);
  if (style?.zone === "servidores") { buildPod(b, g, f); return; }
  const { wall, roof, trim, door } = (style?.palettes ?? PALETTES)[f.variant % PALETTES.length];
  const high = h * 0.56;
  const front = d / 2;
  const rise = h - high;
  b.soft(g, 0, 0.1, 0.1, w + 0.4, 0.2, d + 0.6, "#a8a294", 0.05);
  b.soft(g, 0, 0.2 + high / 2, 0, w, high, d, wall, 0.06);
  b.box(g, 0, 0.42, 0, w + 0.05, 0.42, d + 0.05, trim);
  const run = Math.hypot(rise, front + 0.5);
  const slope = Math.atan2(rise, front + 0.5);
  for (const s of [-1, 1]) {
    b.soft(g, 0, 0.2 + high + rise / 2, s * (front + 0.5) / 2, w + 0.7, 0.14, run, roof, 0.04).rotation.x = s * slope;
    for (let i = 1; i < 5; i++) b.box(g, 0, 0.3 + high + rise * (1 - i / 5), s * (front + 0.5) * i / 5, w + 0.72, 0.05, 0.08, trim).rotation.x = s * slope;
    b.gable(g, s * w / 2, 0.2 + high, 0, d, rise * 0.92, 0.1, wall).rotation.y = Math.PI / 2;
    const x = s * w * 0.31;
    b.soft(g, x, 1.02, front + 0.03, 1, 0.8, 0.07, trim, 0.03); b.box(g, x, 1.02, front + 0.07, 0.8, 0.6, 0.03, "#ffe2a0");
    b.box(g, x, 1.02, front + 0.09, 0.05, 0.6, 0.02, trim, false); b.box(g, x, 1.02, front + 0.09, 0.8, 0.05, 0.02, trim, false);
    b.soft(g, x, 0.55, front + 0.17, 1, 0.16, 0.24, WOOD, 0.03);
    for (let i = 0; i < 5; i++) b.sphere(g, x - 0.4 + i * 0.2, 0.7, front + 0.19, 0.1, ["#f4a6b8", "#6f9c4e", "#f7cf5b"][(i + f.variant) % 3], 0.85);
    b.sphere(g, w / 2 + 0.02, 1.15, s * d * 0.22, 0.24, "#ffe2a0", 1).scale.x *= 0.12;
  }
  b.soft(g, 0, 0.3 + high + rise, 0, w + 0.8, 0.14, 0.26, trim, 0.05);
  b.soft(g, 0, 0.82, front + 0.04, 0.92, 1.26, 0.08, trim, 0.04); b.soft(g, 0, 0.78, front + 0.07, 0.74, 1.12, 0.08, door, 0.05); b.sphere(g, 0.25, 0.78, front + 0.13, 0.045, "#f0c668");
  b.soft(g, 0, 1.62, front + 0.42, 1.5, 0.09, 0.9, roof, 0.03).rotation.x = 0.16;
  for (const s of [-1, 1]) b.cylinder(g, s * 0.64, 0.85, front + 0.75, 0.05, 1.5, trim);
  b.soft(g, 0, 0.1, front + 0.72, 1.7, 0.12, 0.9, "#c9b795", 0.03);
  b.soft(g, -w * 0.28, h + 0.12, -d * 0.18, 0.5, 0.9, 0.5, "#b9735a", 0.05); b.soft(g, -w * 0.28, h + 0.6, -d * 0.18, 0.62, 0.12, 0.62, "#8f5341", 0.03);
  style?.top?.(b, g, f, h + 0.3);
  // Detector de humo en el porche y extintor junto a la puerta: casa prevenida.
  b.cylinder(g, 0.62, 0.52, front + 0.2, 0.085, 0.4, "#d9402f"); b.cylinder(g, 0.62, 0.76, front + 0.2, 0.04, 0.09, "#2b2d33");
  b.cylinder(g, -0.66, 0.36, front + 0.3, 0.16, 0.26, "#c9704a"); b.sphere(g, -0.66, 0.6, front + 0.3, 0.2, "#6f9c4e", 0.9);
};
const windmill: Build = (b, g, f) => {
  b.cylinder(g, 0, 0.12, 0, 0.62, 0.24, "#a8a294");
  b.taper(g, 0, f.h / 2, 0, 0.24, 0.11, f.h, "#fbf6ea", 14);
  b.soft(g, 0, f.h + 0.08, 0, 0.36, 0.34, 0.7, "#fffaf0", 0.12); b.sphere(g, 0, f.h + 0.08, 0.42, 0.17, "#d9573f");
  // Las aspas giran sueltas: no se funden con lo quieto.
  const rotor = new THREE.Group();
  rotor.position.set(0, f.h + 0.08, 0.45);
  rotor.userData.spin = -(0.9 + f.variant * 0.25);
  for (let i = 0; i < 3; i++) { const a = f.variant * 0.6 + i * Math.PI * 2 / 3; const blade = b.soft(rotor, Math.sin(a) * 1.15, Math.cos(a) * 1.15, 0, 0.22, 2.1, 0.05, "#fffaf0", 0.02); blade.rotation.z = -a; const tip = b.soft(rotor, Math.sin(a) * 2.05, Math.cos(a) * 2.05, 0, 0.225, 0.3, 0.055, "#d9573f", 0.02); tip.rotation.z = -a; }
  rotor.traverse((o) => { o.userData.dynamic = true; });
  g.add(rotor);
};
const solar: Build = (b, g, f) => {
  for (const s of [-1, 1]) b.cylinder(g, s * f.w * 0.32, 0.36, 0, 0.05, 0.72, "#8f969c");
  const tilt = (y: number, w: number, high: number, d: number, color: string) => { const p = b.soft(g, 0, y, 0, w, high, d, color, 0.02); p.rotation.x = 0.55; };
  tilt(0.8, f.w, 0.07, f.d * 1.1, "#e9edef"); tilt(0.83, f.w - 0.1, 0.05, f.d * 1.1 - 0.1, "#2c4a78");
  for (let i = 1; i < 5; i++) { const line = b.box(g, -f.w / 2 + i * f.w / 5, 0.86, 0, 0.02, 0.02, f.d * 1.04, "#8fb0d8", false); line.rotation.x = 0.55; }
};
const haybale: Build = (b, g, f) => {
  const roll = b.cylinder(g, 0, f.h / 2, 0, f.h / 2, f.w, "#dcb75c"); roll.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) for (const r of [0.42, 0.27, 0.12]) { const ring = b.hoop(g, s * (f.w / 2 + 0.005), f.h / 2, 0, f.h * r, 0.018, "#b98f3c"); ring.rotation.y = Math.PI / 2; }
  for (const x of [-0.3, 0.3]) { const band = b.hoop(g, x * f.w, f.h / 2, 0, f.h / 2 + 0.005, 0.016, "#b98f3c"); band.rotation.y = Math.PI / 2; }
};
const reeds: Build = (b, g, f) => {
  for (let i = 0; i < 9; i++) {
    const [a, r] = [i * 2.4, Math.sqrt(i / 9) * f.w * 0.5];
    const h = f.h * (0.7 + ((i * 7 + f.variant) % 5) * 0.08);
    const stem = b.taper(g, Math.cos(a) * r, h / 2, Math.sin(a) * r, 0.022, 0.012, h, i % 2 ? "#7a9a4c" : "#93ad5a", 5); stem.rotation.z = Math.sin(a) * 0.09;
    if (i % 2) b.taper(g, Math.cos(a) * r, h * 0.94, Math.sin(a) * r, 0.045, 0.045, 0.22, "#7a4f30", 7);
  }
};
/** Boca de hormigón por la que el arroyo pasa bajo la carretera. */
const culvert: Build = (b, g, f) => { b.soft(g, 0, 0.3, 0, f.w, 0.6, f.d, "#b5b0a6", 0.05); b.soft(g, 0, 0.62, 0, f.w + 0.16, 0.1, f.d + 0.14, "#9a958b", 0.03); const s = Math.cos(f.rot) > 0 ? 1 : -1; b.cylinder(g, 0, 0.2, s * f.d * 0.42, 0.5, 0.12, "#2f3338").rotation.x = Math.PI / 2; };
/** Red tendida en la orilla: se saca lo que baja por el agua. */
const netpost: Build = (b, g) => {
  for (const s of [-1, 1]) { b.cylinder(g, s * 0.6, 0.6, 0, 0.05, 1.2, WOOD); b.sphere(g, s * 0.6, 1.24, 0, 0.07, "#f7cf5b"); }
  for (let i = 0; i < 6; i++) { b.box(g, -0.5 + i * 0.2, 0.62, 0, 0.018, 0.8, 0.018, "#e9e2cf", false); if (i < 5) b.box(g, 0, 0.26 + i * 0.18, 0, 1.2, 0.018, 0.018, "#e9e2cf", false); }
  b.taper(g, 0.95, 0.22, 0.2, 0.2, 0.26, 0.44, "#4f8f86", 12); b.cylinder(g, 0.95, 0.42, 0.2, 0.09, 0.2, "#d9402f").rotation.z = 0.5;
};
/** Mural del barrio: lo que se pinta cuando algo importa. */
const mural: Build = (b, g, f) => {
  b.soft(g, 0, f.h / 2, 0, f.w, f.h, f.d, "#efe3cc", 0.04); b.soft(g, 0, f.h + 0.05, 0, f.w + 0.2, 0.12, f.d + 0.2, "#b9735a", 0.03);
  const z = f.d / 2 + 0.01;
  b.box(g, 0, f.h * 0.62, z, f.w - 0.2, f.h * 0.56, 0.02, "#a9d8e6"); b.box(g, 0, f.h * 0.23, z + 0.004, f.w - 0.2, f.h * 0.26, 0.02, "#8fbf6a");
  b.box(g, 0.1, f.h * 0.2, z + 0.012, f.w * 0.5, 0.12, 0.02, "#4f9ec0");
  const flat = (x: number, y: number, r: number, color: string, k = 1) => { const s = b.sphere(g, x, y, z + 0.02, r, color, k); s.scale.z *= 0.12; };
  flat(f.w * 0.36, f.h * 0.78, 0.2, "#f7cf5b");
  for (const [x, r] of [[-0.4, 0.26], [-0.28, 0.2], [-0.16, 0.24]]) { b.box(g, x * f.w, f.h * 0.4, z + 0.015, 0.07, 0.36, 0.02, "#7a5638"); flat(x * f.w, f.h * 0.6, r, "#4f8f52", 1.15); }
  flat(0.1 * f.w, f.h * 0.44, 0.17, "#f4eee3", 1.2); flat(0.1 * f.w, f.h * 0.59, 0.12, "#d9402f", 0.6); flat(0.22 * f.w, f.h * 0.42, 0.15, "#d99a5a", 1.2);
};
/** Puesto del mercado: toldo a rayas y cajas con lo de la temporada. */
const market: Build = (b, g, f) => {
  const { w, d, h } = f;
  const [main, crop, other] = [["#d9573f", "#e8742e", "#6fa04a"], ["#3f8f86", "#f2c43f", "#c9483a"], ["#e0a23a", "#8a5fa8", "#8fbf5a"], ["#5f7fb0", "#c98a5a", "#f4e3b5"]][f.variant % 4];
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cylinder(g, x * (w / 2 - 0.08), h * 0.45, z * (d / 2 - 0.08), 0.05, h * 0.9, WOOD);
  b.soft(g, 0, 0.42, 0.06, w - 0.1, 0.84, d - 0.3, "#c99a66", 0.04); b.soft(g, 0, 0.88, 0.1, w + 0.1, 0.08, d, "#e6c795", 0.03);
  for (let i = 0; i < 6; i++) { const awn = b.soft(g, -w / 2 + (i + 0.5) * w / 6, h * 0.94, 0.12, w / 6 + 0.01, 0.07, d + 0.7, i % 2 ? "#fffaf0" : main, 0.02); awn.rotation.x = 0.2; b.sphere(g, -w / 2 + (i + 0.5) * w / 6, h * 0.94 - 0.18, d / 2 + 0.44, w / 12, i % 2 ? "#fffaf0" : main, 0.9); }
  for (let k = 0; k < 3; k++) { const x = (k - 1) * w * 0.31; const tray = b.soft(g, x, 1.0, 0.16, w * 0.28, 0.16, d * 0.62, "#a97a4a", 0.03); tray.rotation.x = 0.18; for (let i = 0; i < 6; i++) b.sphere(g, x + (i % 3 - 1) * w * 0.08, 1.12, 0.02 + Math.floor(i / 3) * 0.28, 0.1, k === 1 ? other : crop, 0.95); }
  b.cylinder(g, w / 2 + 0.12, 0.36, d * 0.3, 0.085, 0.4, "#d9402f");
};
const greenhouse: Build = (b, g, f) => {
  const { w, d, h } = f;
  const wall = h * 0.6;
  b.soft(g, 0, 0.14, 0, w + 0.1, 0.28, d + 0.1, "#b9a184", 0.04); b.box(g, 0, 0.3, 0, w - 0.2, 0.06, d - 0.2, "#6b4f36");
  for (const s of [-1, 1]) { b.soft(g, 0, wall / 2 + 0.28, s * d / 2, w, wall, 0.04, "#cfeae6", 0.01); b.soft(g, s * w / 2, wall / 2 + 0.28, 0, 0.04, wall, d, "#d8efec", 0.01); const run = Math.hypot(d / 2, h - wall); b.soft(g, 0, wall + 0.28 + (h - wall) / 2, s * d / 4, w + 0.16, 0.05, run + 0.1, "#e3f5f2", 0.01).rotation.x = s * Math.atan2(h - wall, d / 2); b.gable(g, s * w / 2, wall + 0.28, 0, d, h - wall, 0.05, "#d8efec").rotation.y = Math.PI / 2; }
  for (let i = 0; i <= 5; i++) { const x = -w / 2 + i * w / 5; for (const s of [-1, 1]) { b.box(g, x, wall / 2 + 0.28, s * (d / 2 + 0.02), 0.07, wall, 0.05, "#fffaf0"); const rib = b.box(g, x, wall + 0.31 + (h - wall) / 2, s * d / 4, 0.07, 0.05, Math.hypot(d / 2, h - wall) + 0.1, "#fffaf0"); rib.rotation.x = s * Math.atan2(h - wall, d / 2); } }
  b.soft(g, 0, h + 0.3, 0, w + 0.24, 0.1, 0.14, "#4f8f52", 0.03);
  for (let i = 0; i < 5; i++) { const x = -w * 0.38 + i * w * 0.19; b.sphere(g, x, 0.62, d / 2 + 0.03, 0.24, i % 2 ? "#6f9c4e" : "#8bb060", 0.9).scale.z *= 0.25; b.sphere(g, x + 0.05, 0.78, d / 2 + 0.08, 0.07, ["#d9402f", "#f2c43f", "#8a5fa8"][i % 3]).scale.z *= 0.5; }
  b.soft(g, 0, 0.92, d / 2 + 0.06, 0.8, 1.3, 0.06, "#4f8f52", 0.04); b.soft(g, 0, 1.05, d / 2 + 0.09, 0.56, 0.86, 0.04, "#e3f5f2", 0.02);
};
/** Compostera de tablas: tres cajones, y del último sale tierra buena. */
const compost: Build = (b, g, f) => {
  const { w, d, h } = f;
  for (let k = 0; k <= 3; k++) b.soft(g, -w / 2 + k * w / 3, h / 2, 0, 0.09, h, d, WOOD, 0.02);
  for (let i = 0; i < 4; i++) { b.soft(g, 0, 0.12 + i * h / 4, -d / 2, w, h / 5, 0.07, "#a9794c", 0.02); if (i < 2) b.soft(g, 0, 0.12 + i * h / 4, d / 2, w, h / 5, 0.07, "#a9794c", 0.02); }
  ["#8a6a3c", "#6b4f30", "#46321f"].forEach((c, k) => { b.sphere(g, -w / 3 + k * w / 3, h * 0.36, 0, w * 0.15, c, 0.95); });
  for (const [x, y, z, c] of [[-0.36, 0.62, 0.1, "#e8742e"], [-0.3, 0.64, -0.12, "#d9402f"], [-0.25, 0.6, 0.2, "#8fbf5a"], [-0.02, 0.6, 0.05, "#c9a24f"]] as const) b.sphere(g, x * w, h * y, z * d, 0.09, c, 0.6);
  b.taper(g, w * 0.36, h * 0.72, 0, 0.02, 0.012, 0.3, "#6f9c4e", 5); b.sphere(g, w * 0.36, h * 0.9, 0, 0.1, "#8fbf5a", 0.6);
  b.taper(g, w / 2 + 0.16, 0.6, 0.1, 0.025, 0.025, 1.2, "#c9a26b", 6).rotation.z = 0.12;
};
/** Antena parabólica: gira despacio, buscando. */
const dish: Build = (b, g, f) => {
  b.cylinder(g, 0, 0.12, 0, 0.66, 0.24, "#a8a294"); b.taper(g, 0, f.h * 0.34, 0, 0.26, 0.14, f.h * 0.6, "#e9edef", 12);
  for (let i = 0; i < 3; i++) { const a = i * 2.1; const leg = b.taper(g, Math.cos(a) * 0.36, f.h * 0.26, Math.sin(a) * 0.36, 0.05, 0.04, f.h * 0.56, "#8f969c", 6); leg.rotation.set(Math.sin(a) * -0.32, 0, Math.cos(a) * 0.32); }
  const head = new THREE.Group();
  head.position.set(0, f.h * 0.68, 0); head.rotation.set(-0.7, 0, 0); head.userData.sway = 0.35; head.userData.phase = f.variant;
  const bowl = b.taper(head, 0, 0.2, 0, 0.25, f.h * 0.42, 0.44, "#f4f7f9", 22); bowl.position.y = 0.2;
  b.cylinder(head, 0, 0.425, 0, f.h * 0.38, 0.02, "#cdd8e2"); b.hoop(head, 0, 0.43, 0, f.h * 0.41, 0.03, ["#d9573f", "#3f8fc0", "#e0a23a"][f.variant % 3]).rotation.x = Math.PI / 2;
  b.cylinder(head, 0, 0.8, 0, 0.035, 0.8, "#8f969c"); b.sphere(head, 0, 1.2, 0, 0.11, "#d9573f");
  head.traverse((o) => { o.userData.dynamic = true; });
  g.add(head);
};
const telescope: Build = (b, g) => {
  for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; const leg = b.taper(g, Math.cos(a) * 0.26, 0.5, Math.sin(a) * 0.26, 0.035, 0.03, 1.08, WOOD, 6); leg.rotation.set(Math.sin(a) * -0.46, 0, Math.cos(a) * 0.46); }
  b.sphere(g, 0, 1.04, 0, 0.1, "#d8b25a");
  const tube = b.cylinder(g, 0, 1.26, -0.1, 0.13, 1.2, "#2f5f8a"); tube.rotation.x = -0.9; const lip = b.cylinder(g, 0, 1.63, -0.57, 0.17, 0.16, "#d8b25a"); lip.rotation.x = -0.9; const eye = b.cylinder(g, 0, 0.88, 0.4, 0.07, 0.18, "#2b2d33"); eye.rotation.x = -0.9;
  b.soft(g, 0.62, 0.22, 0.3, 0.44, 0.44, 0.36, "#c99a66", 0.04); b.box(g, 0.62, 0.46, 0.3, 0.32, 0.03, 0.24, "#fff6e4");
};
/** Escoria: lo que sobra del horno, amontonado donde antes había campo. */
const slag: Build = (b, g, f) => {
  const tone = ["#4a4248", "#57504f", "#3f3b44"][f.variant % 3];
  b.taper(g, 0, f.h * 0.45, 0, f.w * 0.52, f.w * 0.12, f.h * 0.9, tone, 9);
  for (let i = 0; i < 9; i++) { const a = i * 0.78 + f.variant; const r = f.w * (0.3 + (i % 3) * 0.08); b.sphere(g, Math.cos(a) * r, 0.16 + (i % 3) * 0.14, Math.sin(a) * r * f.d / f.w, 0.2 + (i % 4) * 0.06, i % 4 === 0 ? "#b5663a" : i % 2 ? "#6a605e" : "#38343c", 0.75); }
};
const minecart: Build = (b, g, f) => {
  for (const z of [-0.36, 0.36]) b.box(g, 0, 0.06, z, f.w + 1.6, 0.07, 0.07, "#8f8a86"); for (let i = 0; i < 6; i++) b.box(g, -f.w / 2 - 0.5 + i * (f.w + 1) / 5, 0.03, 0, 0.18, 0.05, 1, WOOD);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cylinder(g, x * f.w * 0.28, 0.2, z * 0.38, 0.16, 0.08, "#2f2a2c").rotation.x = Math.PI / 2;
  b.soft(g, 0, 0.58, 0, f.w, 0.62, f.d, "#a8643c", 0.06); b.soft(g, 0, 0.9, 0, f.w + 0.1, 0.09, f.d + 0.1, "#7a4a30", 0.03);
  for (let i = 0; i < 9; i++) b.sphere(g, (i % 3 - 1) * f.w * 0.28, 0.98 + (i % 2) * 0.09, (Math.floor(i / 3) - 1) * f.d * 0.26, 0.17, ["#8fbf5a", "#f4a6b8", "#6f9c4e", "#f7cf5b"][(i + f.variant) % 4], 0.85);
};
/** Campanario del barrio: tres toques, y todo el mundo a la plaza. */
const belltower: Build = (b, g, f) => {
  const { w, h } = f;
  b.soft(g, 0, 0.16, 0, w + 0.4, 0.32, w + 0.4, "#a8a294", 0.05); b.soft(g, 0, h * 0.3, 0, w, h * 0.56, w, "#c98a6a", 0.05);
  for (let i = 0; i < 7; i++) b.box(g, 0, 0.5 + i * h * 0.075, w / 2 + 0.01, w * (i % 2 ? 0.94 : 0.7), 0.02, 0.02, "#a8674a", false);
  b.soft(g, 0, h * 0.59, 0, w + 0.24, 0.14, w + 0.24, "#f0dfc0", 0.03);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.soft(g, x * (w / 2 - 0.09), h * 0.71, z * (w / 2 - 0.09), 0.17, h * 0.24, 0.17, "#f0dfc0", 0.03);
  b.taper(g, 0, h * 0.92, 0, w * 0.86, 0.04, h * 0.2, "#4f6f7f", 4).rotation.y = Math.PI / 4; b.sphere(g, 0, h * 1.03, 0, 0.09, "#d8b25a");
  const bell = new THREE.Group();
  bell.position.set(0, h * 0.8, 0); bell.userData.sway = 0.24; bell.userData.phase = 0; bell.userData.axis = "z";
  b.taper(bell, 0, -0.24, 0, 0.3, 0.13, 0.42, "#d8a23c", 14); b.cylinder(bell, 0, -0.46, 0, 0.33, 0.06, "#b98329"); b.sphere(bell, 0, -0.52, 0, 0.08, "#5a4030");
  bell.traverse((o) => { o.userData.dynamic = true; });
  g.add(bell);
  b.soft(g, 0, 0.78, w / 2 + 0.03, 0.62, 1.1, 0.06, "#7a4a30", 0.05); b.cylinder(g, 0, h * 0.46, w / 2 + 0.02, 0.3, 0.05, "#fffaf0").rotation.x = Math.PI / 2;
};
/** Mueve lo que gira o se mece. */
export function turnOutside(parts: readonly THREE.Object3D[], time: number, dt: number) {
  for (const o of parts) {
    const { spin, sway, phase, axis } = o.userData as { spin?: number; sway?: number; phase?: number; axis?: "z" };
    if (spin) o.rotation.z += spin * dt;
    else if (sway) o.rotation[axis ?? "z"] = Math.sin(time * (axis ? 1.6 : 0.25) + (phase ?? 0)) * sway;
  }
}
export const OUT_FURNITURE: Partial<Record<FurnitureKind, Build>> = { wayfinder: buildWayfinder, ...DOWNTOWN_FURNITURE, ...CITY_FURNITURE, ...LAB_FURNITURE, ...ESTATE_FURNITURE, ...MUSIC_FURNITURE, ...BEACH_FURNITURE, ...QUARTER_FURNITURE, ...DAM_FURNITURE, metro: buildMetroGate, vibe: buildVibe, home, windmill, solar, haybale, reeds, culvert, netpost, mural, market, greenhouse, compost, dish, telescope, slag, minecart, belltower };
