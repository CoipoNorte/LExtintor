import { unglue } from "../render/unglue";
import { HOME_FURNITURE } from "./homeFurniture";
import { archDeck, ROPE_RAMP, ropeDeck } from "../world/surfaces";
import * as THREE from "three";
import { buildNative } from "../world/nativeFlora";
import { TOWER_FURNITURE } from "./towerFurniture";
import { LUXURY_FURNITURE } from "./towerLuxury";
import type { Builder } from "../render/builder";
import type { FurnitureDef } from "../world/level";
import { furnitureDice, OFFICE_FURNITURE } from "./officeFurniture";
import { KITCHEN_FURNITURE } from "../sites/kitchenFurniture";
import { SERVER_FURNITURE } from "../sites/serverFurniture";
import { FOUNDRY_FURNITURE } from "../sites/foundryFurniture";
import { LANDMARK_FURNITURE } from "../sites/landmarks";
import { OUT_FURNITURE } from "../sites/outFurniture";
import { WALL_FURNITURE } from "../sites/wallDecor";
import { SITE_FURNITURE } from "../sites/siteFurniture";
import { buildAraucaria, buildBigPine, buildCrossing, buildOak, buildHop, buildRing, buildStones } from "./wildFurniture";
import { buildCarvedLog, buildFloralTent, TRAIL_FURNITURE } from "./trailFurniture";
import { buildFruit, LAND_FURNITURE, treeFruit } from "./landFurniture";
import { KEEPSAKE_FURNITURE } from "./keepsakeFurniture";
import { buildCot, buildDream, buildGear, buildNightstand, buildTerrarium } from "./tentFurniture";

/** Altura de la plataforma de la torre de observación (superficie superior). */
export const TOWER_PLATFORM_Y = 3.7;
/** Variantes propias del sendero: tronco tallado y carpa de Flora. */
export const CARVED = 9;
export const FLORAL = 5;
/** Rincón de lectura de la casona: medidas de la esquina hueca de atrás. */
export const CABIN_NOOK = { w: 1.4, d: 1.35 };

export function buildFurniture(b: Builder, parent: THREE.Object3D, f: FurnitureDef, seed = 0) {
  const from = parent.children.length;
  makeFurniture(b, parent, f, seed);
  for (const group of parent.children.slice(from)) unglue(group);
}
function makeFurniture(b: Builder, parent: THREE.Object3D, f: FurnitureDef, seed: number) {
  const g = new THREE.Group();
  g.position.set(f.x, f.elevation ?? 0, f.z);
  g.rotation.y = f.rot;
  parent.add(g);
  const dice = furnitureDice(f, seed);
  const office = OFFICE_FURNITURE[f.kind];
  if (office) {
    office(b, g, f, dice);
    return;
  }
  const { roll, pick } = dice;
  const trail = TRAIL_FURNITURE[f.kind] ?? LAND_FURNITURE[f.kind] ?? HOME_FURNITURE[f.kind] ?? KEEPSAKE_FURNITURE[f.kind] ?? SITE_FURNITURE[f.kind] ?? OUT_FURNITURE[f.kind] ?? WALL_FURNITURE[f.kind] ?? LANDMARK_FURNITURE[f.kind] ?? KITCHEN_FURNITURE[f.kind] ?? SERVER_FURNITURE[f.kind] ?? FOUNDRY_FURNITURE[f.kind];
  if (trail) { trail(b, g, f); return; }
  const tower = TOWER_FURNITURE[f.kind] ?? LUXURY_FURNITURE[f.kind];
  if (tower) { tower(b, g, f, dice); return; }
  if (buildNative(b, g, f, roll)) return;
  switch (f.kind) {
    case "tank": {
      // Tanque de gasolina (fuego clase B): cisterna con zunchos, válvula,
      // surtidor y charco irisado.
      const r = f.w * 0.36;
      const y = r + 0.2;
      for (const s of [-1, 1]) b.soft(g, s * f.w * 0.26, 0.14, 0, 0.13, 0.28, f.d * 0.72, "#5b5f63", 0.03);
      b.cylinder(g, 0, y, 0, r, f.w * 0.78, "#d0342f").rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) {
        const end = b.sphere(g, s * f.w * 0.39, y, 0, r, "#b52a30");
        end.scale.x = f.w * 0.2;
        b.cylinder(g, s * f.w * 0.26, y, 0, r * 1.035, 0.07, "#f0cb45").rotation.z = Math.PI / 2;
      }
      const sign = b.box(g, 0, y + 0.04, r + 0.004, 0.24, 0.24, 0.02, "#f0cb45");
      sign.rotation.z = Math.PI / 4;
      b.sphere(g, 0, y + 0.02, r + 0.02, 0.055, "#2b2522", 1.1).scale.z = 0.02;
      b.taper(g, 0, y + 0.085, r + 0.018, 0.035, 0.004, 0.08, "#2b2522", 6).scale.z = 0.25;
      b.cylinder(g, 0, y + r + 0.05, 0, 0.09, 0.14, "#8d9296");
      b.hoop(g, 0, y + r + 0.15, 0, 0.1, 0.02, "#e8743b").rotation.x = Math.PI / 2;
      b.taper(g, -f.w * 0.3, y + r * 0.92, 0.1, 0.05, 0.05, 0.03, "#fff6e4").rotation.x = 0.5;
      b.cylinder(g, f.w * 0.3, 0.3, r + 0.03, 0.03, 0.28, "#2b2522");
      b.soft(g, f.w * 0.3, 0.14, r + 0.1, 0.07, 0.07, 0.2, "#8d9296", 0.02);
      for (const [rad, c, h] of [[0.36, "#7a5ea8", 0.026], [0.24, "#4f93b0", 0.034], [0.11, "#8fd0b4", 0.041]] as const) b.taper(g, f.w * 0.12, h, f.d * 0.66, rad, rad, 0.008, c, 18).scale.z = 0.6;
      break;
    }
    case "ingot": {
      // Lingotes de metal combustible (fuego clase D) sobre un palé.
      for (const z of [-1, 0, 1]) b.soft(g, 0, 0.14, z * f.d * 0.3, f.w * 0.98, 0.05, f.d * 0.24, "#c99a5e", 0.012);
      for (const x of [-1, 0, 1]) b.box(g, x * f.w * 0.4, 0.06, 0, 0.1, 0.11, f.d * 0.86, "#8f6540");
      const bar = (x: number, y: number, len: number, color: string) => {
        b.soft(g, x, y - 0.03, 0, f.w * 0.27, 0.1, len, color, 0.02);
        b.soft(g, x, y + 0.045, 0, f.w * 0.19, 0.07, len * 0.9, "#f4f7f8", 0.02);
        b.box(g, x, y + 0.083, 0, f.w * 0.09, 0.006, len * 0.4, "#aeb8bf", false);
      };
      for (const x of [-1, 0, 1]) bar(x * f.w * 0.29, 0.25, f.d * 0.8, x ? "#c3cad0" : "#d9dfe3");
      for (const x of [-1, 1]) bar(x * f.w * 0.145, 0.41, f.d * 0.74, "#e2e8eb");
      bar(0, 0.57, f.d * 0.68, "#f2f5f6");
      const sign = b.box(g, -f.w * 0.36, 0.3, f.d * 0.46, 0.2, 0.2, 0.02, "#e3a008");
      sign.rotation.z = Math.PI / 4;
      b.box(g, -f.w * 0.36, 0.3, f.d * 0.46 + 0.013, 0.03, 0.1, 0.006, "#2b2522", false);
      break;
    }
    case "tree": {
      // Cuatro especies de silueta distinta. La colisión es solo el tronco,
      // así que Momo puede pasar bajo la copa.
      const r = f.w * 1.1;
      const species = roll(1);
      if (species < 0.24) {
        // Abedul: tronco claro con marcas y copa alta y ovalada.
        b.taper(g, 0, f.h * 0.33, 0, 0.12, 0.085, f.h * 0.66, "#efe6d4", 10);
        for (const [y, a] of [[0.14, 0.4], [0.27, 1.5], [0.4, 0.8]]) b.box(g, Math.sin(a) * 0.09, f.h * y, Math.cos(a) * 0.09, 0.1, 0.028, 0.05, "#5b4b41", false).rotation.y = a;
        const [lo, hi] = pick([["#9dba5a", "#bcd277"], ["#e0b04a", "#f2cd6e"]], 2);
        b.sphere(g, 0, f.h * 0.78, 0, r * 0.74, lo, 1.4);
        b.sphere(g, r * 0.3, f.h * 0.94, r * 0.24, r * 0.46, hi, 1.25);
        b.sphere(g, -r * 0.32, f.h * 0.7, r * 0.3, r * 0.42, hi, 1.15);
        break;
      }
      const [trunk, root] = pick([["#7a5638", "#64442c"], ["#8a6242", "#6e4b32"]], 3);
      b.taper(g, 0, f.h * 0.32, 0, 0.2 + f.w * 0.05, 0.12 + f.w * 0.03, f.h * 0.64, trunk, 10);
      for (const a of [0.5, 2.6, 4.7]) b.taper(g, Math.cos(a) * 0.2, 0.08, Math.sin(a) * 0.2, 0.12, 0.03, 0.2, root, 6).rotation.set(-Math.sin(a) * 0.7, 0, Math.cos(a) * 0.7);
      if (species < 0.42) {
        // En flor: nube rosa o blanca, con pétalos caídos alrededor.
        const [lo, hi] = pick([["#eba3b5", "#f8c6d0"], ["#f3dfe0", "#fff6f2"]], 2);
        b.sphere(g, 0, f.h * 0.78, 0, r * 0.88, lo, 0.8);
        b.sphere(g, r * 0.55, f.h * 0.84, r * 0.2, r * 0.56, hi, 0.85);
        b.sphere(g, -r * 0.5, f.h * 0.82, r * 0.28, r * 0.52, hi, 0.85);
        for (let i = 0; i < 6; i++) b.sphere(g, Math.cos(i * 2.4) * (0.4 + i * 0.09), 0.08, Math.sin(i * 2.4) * (0.4 + i * 0.09), 0.045, hi, 0.25);
        break;
      }
      const leaf = ["#4f7a3f", "#5c8a48", "#3f6b39", "#6b9450"][f.variant % 4];
      const light = ["#6f9b55", "#7aaa5f", "#5c8a48", "#86b069"][f.variant % 4];
      b.sphere(g, 0, f.h * 0.78, 0, r, leaf, 0.86);
      b.sphere(g, r * 0.5, f.h * 0.9, r * 0.2, r * 0.62, light, 0.9);
      if (species < 0.7) {
        // Frutal, con la fruta a la vista de la cámara.
        const fruit = treeFruit(f, seed)!;
        for (const [x, y, z] of [[0.5, 0.62, 0.78], [-0.1, 0.72, 0.98], [0.9, 0.7, 0.4], [-0.55, 0.86, 0.72], [0.62, 0.98, 0.74]]) buildFruit(b, g, x * r, f.h * y, z * r, fruit);
      } else {
        // Roble frondoso, a veces con nido.
        b.sphere(g, -r * 0.55, f.h * 0.86, -r * 0.1, r * 0.6, light, 0.92);
        if (roll(4) < 0.35) {
          b.taper(g, r * 0.2, f.h * 0.79 + r * 0.72, r * 0.5, 0.11, 0.17, 0.1, "#8f6a44", 9);
          for (const x of [-0.05, 0.05]) b.sphere(g, r * 0.2 + x, f.h * 0.79 + r * 0.72 + 0.06, r * 0.5, 0.05, "#bfe0e6", 1.2);
        }
      }
      break;
    }
    case "pine": {
      // Pino alto para el borde del bosque: esbelto o rechoncho, siempre distinto.
      const greens = pick([["#2f5236", "#3b6543", "#4a7a50"], ["#2c4b45", "#386057", "#48766a"], ["#3c5a30", "#4b6e3b", "#5f8748"]], 1);
      const fat = 0.8 + roll(2) * 0.35;
      const tiers = roll(3) < 0.5 ? 4 : 5;
      b.taper(g, 0, f.h * 0.18, 0, 0.19, 0.12, f.h * 0.36, "#6b4a33", 8);
      for (let i = 0; i < tiers; i++) {
        const t = i / tiers;
        const hh = f.h * (1.36 / tiers);
        const tier = b.taper(g, 0, f.h * (0.2 + t * 0.78) + hh / 2, 0, f.w * fat * (1.5 - t * 1.05), 0.02, hh, greens[i % 3], 9);
        tier.rotation.y = i * 0.5 + f.variant;
      }
      break;
    }
    case "log": {
      if (f.variant === CARVED) { buildCarvedLog(b, g, f); break; }
      // Tronco caído: corteza con nudos, anillos en los cortes y vida encima.
      const radius = f.d / 2;
      const bark = pick(["#7d5a3b", "#8c6846", "#6b4b34"], 1);
      const body = b.cylinder(g, 0, radius, 0, radius, f.w, bark);
      body.rotation.z = Math.PI / 2;
      for (const side of [-1, 1]) {
        b.cylinder(g, side * (f.w / 2 - 0.05), radius, 0, radius * 1.05, 0.12, "#5d4230").rotation.z = Math.PI / 2;
        b.cylinder(g, side * (f.w / 2 + 0.008), radius, 0, radius * 0.88, 0.02, "#e0c08c").rotation.z = Math.PI / 2;
        for (const k of [0.62, 0.32]) b.hoop(g, side * (f.w / 2 + 0.02), radius, 0, radius * k, 0.012, "#b98d5a").rotation.y = Math.PI / 2;
      }
      for (const [x, a] of [[-0.3, 0.7], [0.08, 1.1], [0.3, 0.5]]) b.box(g, x * f.w, radius + Math.sin(a) * radius * 0.98, Math.cos(a) * radius * 0.98, f.w * 0.16, 0.02, 0.035, "#5d4230", false).rotation.x = -a;
      // Rama rota y un habitante distinto en cada tronco.
      const snag = b.taper(g, -f.w * 0.24, radius * 2 + 0.08, -0.04, 0.075, 0.05, 0.26, bark, 8);
      snag.rotation.z = 0.5;
      const life = Math.floor(roll(2) * 3);
      if (life === 0) {
        for (const [x, z, s] of [[0.1, 0.05, 1], [0.2, -0.04, 0.7], [0.28, 0.1, 0.85]]) {
          b.taper(g, x * f.w, radius * 1.95 + 0.06 * s, z, 0.03 * s, 0.024 * s, 0.13 * s, "#fbf0da", 8);
          b.sphere(g, x * f.w, radius * 1.95 + 0.13 * s, z, 0.09 * s, "#dd5a45", 0.62);
          b.sphere(g, x * f.w + 0.02, radius * 1.95 + 0.18 * s, z + 0.02, 0.02, "#fff6e8", 0.6);
        }
      } else if (life === 1) {
        for (const [x, z, s] of [[0.02, 0.02, 1], [0.2, -0.04, 0.8], [0.33, 0.06, 0.6]]) b.sphere(g, x * f.w, radius * 1.86, z, radius * 0.72 * s, s === 0.8 ? "#93b45f" : "#6f9a4c", 0.42);
        b.taper(g, f.w * 0.16, radius * 2.3, 0.02, 0.012, 0.01, 0.22, "#6f9a4c", 5);
        b.sphere(g, f.w * 0.16, radius * 2.75, 0.02, 0.055, "#fff2b8", 0.7);
      } else {
        // Caracol de paseo.
        b.sphere(g, f.w * 0.14, radius * 2 + 0.03, 0.02, 0.1, "#ecd3a4", 0.42).scale.x *= 1.5;
        b.sphere(g, f.w * 0.12, radius * 2 + 0.12, 0.02, 0.1, "#d98a6b", 1);
        b.hoop(g, f.w * 0.12, radius * 2 + 0.12, 0.09, 0.055, 0.015, "#a85b3a");
        for (const z of [-0.02, 0.06]) b.taper(g, f.w * 0.14 + 0.13, radius * 2 + 0.1, z, 0.009, 0.014, 0.11, "#ecd3a4", 5);
      }
      break;
    }
    case "stump": {
      const r = f.w / 2;
      b.taper(g, 0, f.h / 2, 0, r * 1.08, r * 0.92, f.h, "#7d5a3b", 12);
      b.cylinder(g, 0, f.h + 0.004, 0, r * 0.86, 0.02, "#e0c08c");
      for (const k of [0.62, 0.36, 0.14]) b.hoop(g, 0, f.h + 0.016, 0, r * k, 0.01, "#b98d5a").rotation.x = Math.PI / 2;
      for (const a of [0.4, 1.9, 3.6, 5.1]) b.taper(g, Math.cos(a) * r * 1.02, 0.07, Math.sin(a) * r * 1.02, 0.13, 0.04, 0.2, "#64452e", 6).rotation.set(-Math.sin(a) * 0.8, 0, Math.cos(a) * 0.8);
      if (roll(1) < 0.5) {
        b.box(g, 0.08, f.h + 0.2, 0, 0.035, 0.46, 0.035, "#c99a5e").rotation.z = -0.5;
        b.soft(g, -0.04, f.h + 0.06, 0, 0.2, 0.12, 0.05, "#c3cad0", 0.015).rotation.z = -0.5;
      } else b.sphere(g, -r * 0.5, f.h * 0.9, r * 0.3, r * 0.34, "#7ba352", 0.5);
      break;
    }
    case "rock": {
      // Piedra tallada en facetas, con musgo o compañía según el sitio.
      const tone = pick([["#9a9a92", "#b3b2a8", "#7d7d77"], ["#a89a8a", "#c1b3a1", "#877a6d"], ["#8f9aa0", "#abb5b9", "#727c82"]], 1);
      const w = f.w;
      b.taper(g, 0, f.h * 0.42, 0, w * 0.54, w * 0.36, f.h * 0.9, tone[0], 7);
      b.taper(g, 0, f.h * 0.92, 0, w * 0.36, w * 0.19, f.h * 0.22, tone[1], 7);
      const small = b.taper(g, w * 0.44, f.h * 0.25, w * 0.24, w * 0.26, w * 0.15, f.h * 0.54, tone[2], 6);
      small.rotation.y = 0.6;
      const extra = roll(2);
      if (extra < 0.45) {
        b.sphere(g, -w * 0.12, f.h * 0.93, w * 0.1, w * 0.2, "#7ba352", 0.4);
        b.sphere(g, w * 0.4, f.h * 0.5, w * 0.24, w * 0.12, "#93b45f", 0.45);
      } else if (extra < 0.7) {
        for (const [x, z] of [[-0.46, 0.34], [-0.3, 0.5]]) {
          b.taper(g, x * w, 0.1, z * w, 0.012, 0.01, 0.2, "#6f9a4c", 5);
          b.sphere(g, x * w, 0.22, z * w, 0.06, "#fff4ea", 0.6);
          b.sphere(g, x * w, 0.25, z * w, 0.03, "#f2c94c", 0.6);
        }
      } else if (extra < 0.85) {
        // Mariquita tomando el sol.
        b.sphere(g, 0.02, f.h * 1.05, w * 0.06, 0.07, "#dd4f3e", 0.7);
        b.sphere(g, 0.06, f.h * 1.05, w * 0.06 + 0.05, 0.035, "#33292a", 0.8);
      }
      break;
    }
    case "tent": {
      if (f.variant === FLORAL) { buildFloralTent(b, g, f, roll); break; }
      if (f.variant === 4) {
        // Carpa de salida rehecha desde cero, sin ningún letrero: pabellón
        // verde y crema con pasos dorados de escalera en el techo, farolillos
        // encendidos y una alfombra con flechas en la entrada.
        const green = "#2f9e5b";
        const greenDark = "#247c47";
        const cream = "#f6edc8";
        const gold = "#f2b33d";
        const woodPost = "#6d5138";
        const baseY = 0.12;
        b.box(g, 0, 0.06, 0, f.w + 0.12, 0.12, f.d + 0.12, "#caa46e");
        b.box(g, 0, 0.05, f.d / 2 + 0.34, 0.95, 0.1, 0.5, "#b58c58");
        const postX = f.w / 2 - 0.13;
        const postZ = f.d / 2 - 0.13;
        const postH = f.h;
        for (const sx of [-1, 1]) {
          for (const sz of [-1, 1]) {
            b.box(g, sx * postX, baseY + postH / 2, sz * postZ, 0.14, postH, 0.14, woodPost);
          }
        }
        // Fondo cerrado verde oscuro y barandillas laterales: la boca queda abierta.
        b.box(g, 0, baseY + postH * 0.5, -postZ + 0.04, f.w - 0.3, postH * 0.86, 0.08, "#1f4d36");
        for (const sx of [-1, 1]) {
          b.box(g, sx * postX, baseY + postH * 0.5, 0, 0.07, 0.09, f.d - 0.34, greenDark);
          b.box(g, sx * postX, baseY + postH * 0.68, 0, 0.07, 0.09, f.d - 0.34, green);
        }
        // Techo a dos aguas con faldón verde, otro crema y bordes dorados.
        const eaveY = baseY + postH;
        const roofH = 0.56;
        const halfW = f.w / 2 + 0.16;
        const slope = Math.hypot(halfW, roofH);
        const angle = Math.atan2(roofH, halfW);
        for (const side of [-1, 1]) {
          const panel = b.box(g, side * halfW * 0.5, eaveY + roofH / 2, 0, slope, 0.07, f.d + 0.34, side > 0 ? green : cream);
          panel.rotation.z = -side * angle;
          // Ribete dorado solo en los bordes: antes una losa tapaba todo el techo.
          for (const s of [-1, 1]) {
            const trim = b.box(g, side * halfW * 0.5, eaveY + roofH / 2 + 0.02, s * (f.d / 2 + 0.15), slope + 0.04, 0.1, 0.1, gold);
            trim.rotation.z = -side * angle;
          }
          for (const z of [-0.45, 0.45]) {
            const band = b.box(g, side * halfW * 0.5, eaveY + roofH / 2 + 0.012, z, slope, 0.075, 0.26, side > 0 ? cream : green);
            band.rotation.z = -side * angle;
          }
        }
        const ridge = b.cylinder(g, 0, eaveY + roofH + 0.06, 0, 0.07, f.d + 0.46, gold);
        ridge.rotation.x = Math.PI / 2;
        b.gable(g, 0, eaveY, f.d / 2 + 0.12, f.w + 0.24, roofH, 0.09, green);
        b.gable(g, 0, eaveY, -f.d / 2 - 0.12, f.w + 0.24, roofH, 0.09, greenDark);
        // Viga frontal y farolillos.
        b.box(g, 0, eaveY - 0.09, postZ, f.w, 0.13, 0.13, "#5a412c");
        for (const sx of [-1, 1]) {
          b.box(g, sx * postX, baseY + postH * 0.78, postZ + 0.1, 0.17, 0.2, 0.17, "#3f2a1a");
          b.sphere(g, sx * postX, baseY + postH * 0.78, postZ + 0.1, 0.09, "#ffe08a", 1.2);
        }
        // Pasos de escalera dorados sobre tablero oscuro, visibles por ambos lados.
        const boardY = eaveY + roofH + 0.52;
        b.box(g, 0, boardY, 0, 1.04, 0.74, 0.14, "#241c14");
        b.box(g, 0, boardY + 0.44, 0, 1.16, 0.07, 0.2, gold);
        const stepXs = [-0.36, -0.12, 0.12, 0.36];
        const stepHs = [0.14, 0.26, 0.38, 0.5];
        for (const dir of [1, -1]) {
          for (let k = 0; k < stepXs.length; k++) {
            b.box(g, stepXs[k], boardY - 0.3 + stepHs[k] / 2, dir * 0.085, 0.2, stepHs[k], 0.05, gold);
          }
        }
        // Alfombra de entrada con flechas doradas (sin texto).
        b.flat(g, 0, 0.034, f.d / 2 + 0.36, 1.05, 0.62, greenDark);
        b.flat(g, 0, 0.04, f.d / 2 + 0.36, 0.86, 0.44, green);
        for (const sz of [0.2, 0.42]) {
          for (const side of [-1, 1]) {
            const chevron = b.box(g, 0, 0.048, f.d / 2 + sz, 0.3, 0.018, 0.07, gold, false);
            chevron.rotation.y = side * Math.PI / 4;
          }
        }
        break;
      }
      // Tienda de campaña tipo A: dos faldones inclinados que suben desde el
      // suelo hasta la cumbrera.
      const service = f.variant % 4 >= 2;
      const [fabric, fabricDark, trim] = service
        ? [["#d0493c", "#ac372d", "#f5d25a"], ["#f7f2e4", "#ddd5c2", "#d0493c"]][(f.variant % 4) - 2]
        : pick([["#5f9a72", "#4a7f5c", "#f5e3b0"], ["#dd8450", "#bd6a3c", "#fff0d0"], ["#5f93b0", "#497a96", "#f7d98a"], ["#e0b04a", "#c0923a", "#fff6df"], ["#a97fae", "#8d6592", "#fbe3ea"]], 1);
      const halfW = f.w / 2;
      const slope = Math.hypot(halfW, f.h);
      const angle = Math.atan2(f.h, halfW);
      const nx = f.h / slope;
      const ny = halfW / slope;
      const strip = (side: number, z: number, depth: number, color: string) => {
        b.box(g, side * (f.w * 0.25 + nx * 0.035), f.h * 0.5 + ny * 0.035, z, slope * 0.985, 0.03, depth, color).rotation.z = -side * angle;
      };
      const pattern = Math.floor(roll(2) * 3);
      for (const side of [-1, 1]) {
        const panel = b.box(g, side * f.w * 0.25, f.h * 0.5, 0, slope, 0.06, f.d, side > 0 ? fabric : fabricDark);
        panel.rotation.z = -side * angle;
        for (const s of [-1, 1]) strip(side, s * (f.d / 2 - 0.05), 0.12, trim);
        if (service || pattern === 0) strip(side, 0, 0.26, trim);
        else if (pattern === 1) for (const z of [-0.45, 0, 0.45]) strip(side, z, 0.13, trim);
        else {
          // Remiendos cosidos por su dueño.
          for (const [k, z, c] of [[0.32, 0.4, "#e2806a"], [0.62, -0.35, "#8fb0cf"], [0.5, 0.05, "#f0c668"]] as const) {
            const patch = b.box(g, side * (halfW * (1 - k) + nx * 0.036), f.h * k + ny * 0.036, z, 0.3, 0.02, 0.28, c, false);
            patch.rotation.z = -side * angle;
          }
        }
      }
      b.cylinder(g, 0, f.h + 0.02, 0, 0.05, f.d + 0.2, "#8a6242").rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) b.sphere(g, 0, f.h + 0.02, s * (f.d / 2 + 0.11), 0.075, trim);
      b.gable(g, 0, 0, f.d / 2, f.w, f.h, 0.07, fabric);
      b.gable(g, 0, 0, -f.d / 2, f.w, f.h, 0.07, fabricDark);
      // Entrada triangular con las solapas recogidas y luz dentro.
      b.gable(g, 0, 0.02, f.d / 2 + 0.03, f.w * 0.46, f.h * 0.74, 0.05, "#3a2a20");
      b.gable(g, 0, 0.02, f.d / 2 + 0.045, f.w * 0.27, f.h * 0.4, 0.05, "#e59a4a");
      for (const s of [-1, 1]) {
        const flap = b.soft(g, s * f.w * 0.2, f.h * 0.3, f.d / 2 + 0.08, 0.15, f.h * 0.62, 0.07, trim, 0.03);
        flap.rotation.z = s * 0.42;
      }
      b.taper(g, 0, 0.03, f.d / 2 + 0.38, 0.4, 0.4, 0.025, trim, 16).scale.z = 0.62;
      b.taper(g, 0, 0.036, f.d / 2 + 0.38, 0.31, 0.31, 0.025, fabricDark, 16).scale.z = 0.62;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.taper(g, sx * halfW * 1.02, 0.08, sz * f.d * 0.44, 0.02, 0.03, 0.18, "#8a6242", 6).rotation.z = sx * 0.3;
      }
      if (f.variant % 4 === 2) {
        // Bomberos: escudo dorado y manguera enrollada.
        b.sphere(g, 0, f.h * 0.85, f.d / 2 + 0.05, 0.12, "#f5d25a", 1.1).scale.z = 0.05;
        for (const r of [0.2, 0.13]) b.hoop(g, f.w * 0.38, 0.06, f.d / 2 + 0.32, r, 0.045, "#e6d2a8").rotation.x = Math.PI / 2;
        b.taper(g, f.w * 0.38 + 0.24, 0.07, f.d / 2 + 0.42, 0.045, 0.03, 0.16, "#e0b24c", 8).rotation.z = Math.PI / 2;
      } else if (f.variant % 4 === 3) {
        // Primeros auxilios: cruz grande en la lona y botiquín.
        for (const side of [-1, 1]) for (const [a, c] of [[0.46, 0.16], [0.16, 0.46]]) {
          b.box(g, side * (f.w * 0.25 + nx * 0.056), f.h * 0.5 + ny * 0.056, 0, a, 0.02, c, side > 0 ? "#fffaf0" : "#fffaf0", false).rotation.z = -side * angle;
        }
        b.soft(g, f.w * 0.38, 0.16, f.d / 2 + 0.32, 0.36, 0.26, 0.2, "#fffaf0", 0.04);
        b.box(g, f.w * 0.38, 0.16, f.d / 2 + 0.425, 0.05, 0.15, 0.01, "#d0493c", false);
        b.box(g, f.w * 0.38, 0.16, f.d / 2 + 0.425, 0.15, 0.05, 0.01, "#d0493c", false);
        b.hoop(g, f.w * 0.38, 0.29, f.d / 2 + 0.32, 0.07, 0.014, "#d0493c", Math.PI);
      } else {
        // Lo que dejó fuera quien duerme aquí.
        const x = f.w * 0.36;
        const z = f.d / 2 + 0.3;
        const owner = Math.floor(roll(3) * 3);
        if (owner === 0) {
          for (const s of [-1, 1]) {
            b.soft(g, x + s * 0.08, 0.05, z + 0.04, 0.12, 0.09, 0.24, "#7a4a34", 0.035);
            b.soft(g, x + s * 0.08, 0.15, z - 0.03, 0.12, 0.17, 0.12, "#8f5d3b", 0.035);
          }
        } else if (owner === 1) {
          b.soft(g, x, 0.23, z, 0.36, 0.42, 0.24, "#4f8a92", 0.08);
          b.soft(g, x, 0.17, z + 0.14, 0.26, 0.2, 0.08, "#3f7078", 0.03);
          b.cylinder(g, x, 0.49, z, 0.075, 0.42, "#e59a6a").rotation.z = Math.PI / 2;
        } else {
          b.taper(g, x, 0.04, z, 0.1, 0.08, 0.06, "#3d4247");
          b.taper(g, x, 0.16, z, 0.075, 0.075, 0.18, "#ffe08a");
          b.taper(g, x, 0.28, z, 0.1, 0.03, 0.07, "#3d4247");
          b.hoop(g, x, 0.31, z, 0.065, 0.01, "#3d4247", Math.PI);
        }
      }
      break;
    }
    case "fireplace": {
      // Chimenea de piedra con repisa, leña ardiendo tras su pantalla y cubo de arena.
      const { w, d } = f;
      const stones = ["#a19a8e", "#8f887c", "#b3ac9e", "#99917f"];
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.soft(g, s * w * 0.36, 0.17 + i * 0.27, 0, w * 0.27, 0.26, d, stones[(i + (s > 0 ? 1 : 0)) % 4], 0.05);
      b.soft(g, 0, 0.05, 0.14, w + 0.16, 0.1, d + 0.3, "#8f887c", 0.03);
      b.box(g, 0, 0.55, -d * 0.3, w * 0.5, 1.0, d * 0.35, "#33271f");
      b.soft(g, 0, 1.16, 0.03, w + 0.12, 0.13, d + 0.12, "#8a5a38", 0.035);
      for (let i = 0; i < 3; i++) b.soft(g, 0, 1.33 + i * 0.24, -d * 0.12, w * (0.72 - i * 0.07), 0.23, d * 0.62, stones[(i + 2) % 4], 0.05);
      for (const [x, y, t] of [[-0.14, 0.2, 0.25], [0.14, 0.2, -0.25], [0, 0.31, 0.05]]) b.cylinder(g, x, y, 0.05, 0.075, 0.58, "#6b4a33").rotation.set(0, t, Math.PI / 2);
      for (const [x, k, c] of [[-0.15, 0.3, "#f08a3c"], [0.13, 0.34, "#f2a04e"], [0, 0.46, "#ffd86b"]] as const) b.taper(g, x, 0.36 + k / 2, 0.05, 0.11, 0.012, k, c, 7);
      b.flat(g, 0, 0.106, d * 0.5 + 0.3, 1.9, 1.2, "#ffb45e", 0.16);
      for (let i = 0; i < 9; i++) b.box(g, -0.4 + i * 0.1, 0.36, d / 2 + 0.05, 0.012, 0.5, 0.012, "#3d4247");
      for (const y of [0.13, 0.61]) b.box(g, 0, y, d / 2 + 0.05, 0.86, 0.025, 0.025, "#3d4247");
      // Repisa: reloj, farol y foto de los dos hermanos.
      b.soft(g, 0, 1.38, 0.26, 0.26, 0.3, 0.12, "#8a5a38", 0.06);
      b.cylinder(g, 0, 1.4, 0.325, 0.085, 0.012, "#fff8e6").rotation.x = Math.PI / 2;
      b.taper(g, -0.78, 1.33, 0.24, 0.06, 0.06, 0.2, "#ffe08a");
      b.taper(g, -0.78, 1.46, 0.24, 0.08, 0.02, 0.06, "#3d4247");
      b.soft(g, 0.72, 1.36, 0.24, 0.34, 0.26, 0.035, "#d9a14f", 0.012).rotation.x = -0.15;
      for (const s of [-1, 1]) b.sphere(g, 0.72 + s * 0.07, 1.36, 0.27, 0.055, s > 0 ? "#e2743a" : "#d9643a").scale.z = 0.03;
      b.taper(g, w * 0.5 + 0.22, 0.14, d * 0.4, 0.11, 0.15, 0.28, "#d0342f");
      b.cylinder(g, w * 0.5 + 0.22, 0.275, d * 0.4, 0.135, 0.012, "#e3c58e");
      break;
    }
    case "cot": buildCot(b, g, f); break;
    case "nightstand": buildNightstand(b, g, f); break;
    case "gear": buildGear(b, g, f); break;
    case "dream": buildDream(b, g, f); break;
    case "terrarium": buildTerrarium(b, g, f); break;
    case "bunk": {
      // Litera de los hermanos: abajo todo en orden, arriba la cama de Nickolai.
      const { w, d, h } = f;
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.soft(g, x * (w / 2 - 0.06), h / 2, z * (d / 2 - 0.06), 0.11, h, 0.11, "#8a5a38", 0.025);
      [[0.32, "#5f8a5a", "#f5e3b0"], [1.12, "#d9654a", "#ffe9c8"]].forEach(([y, blanket, fold], i) => {
        const at = y as number;
        b.soft(g, 0, at, 0, w - 0.08, 0.1, d - 0.08, "#b98350", 0.02);
        b.soft(g, 0, at + 0.12, 0, w - 0.14, 0.16, d - 0.16, "#fff6e6", 0.05);
        const cover = b.soft(g, i ? 0.05 : 0, at + 0.17, 0.28, w - 0.06, 0.13, d * 0.62, blanket as string, 0.05);
        if (i) cover.rotation.y = 0.07;
        b.soft(g, 0, at + 0.2, -0.36, w - 0.08, 0.1, 0.24, fold as string, 0.04);
        b.soft(g, 0, at + 0.25, -d / 2 + 0.36, w * 0.62, 0.15, 0.34, "#fffaf0", 0.07);
        for (const z of [-0.5, 0.1, 0.7]) b.box(g, 0, at + 0.24, 0.05 + z * 0.55, w - 0.05, 0.012, 0.05, fold as string, false);
      });
      for (let i = 0; i < 4; i++) b.soft(g, -w / 2 - 0.05, 0.3 + i * 0.27, d * 0.28, 0.05, 0.05, 0.42, "#c99a5e", 0.015);
      for (const z of [-1, 1]) b.box(g, -w / 2 - 0.05, 0.68, d * 0.28 + z * 0.2, 0.045, 1.3, 0.05, "#a8794f");
      b.sphere(g, 0.22, 1.42, -0.2, 0.1, "#c0402f", 0.75);
      break;
    }
    case "trophies": {
      // Vitrina con las copas del campeonato y la de tartas, que es la favorita.
      const { w, d, h } = f;
      b.soft(g, 0, h * 0.4, 0, w, h * 0.8, d, "#a87a4b", 0.035);
      for (const s of [-1, 1]) {
        b.soft(g, s * w * 0.24, h * 0.4, d / 2 + 0.008, w * 0.44, h * 0.64, 0.03, "#c99a5e", 0.014);
        b.sphere(g, s * 0.06, h * 0.42, d / 2 + 0.035, 0.024, "#f0c668");
      }
      b.soft(g, 0, h * 0.82, 0, w + 0.08, 0.06, d + 0.06, "#8a5a38", 0.02);
      const top = h * 0.85;
      [["#e9bd4f", 0.36], ["#c9d2d8", 0.28], ["#d39a62", 0.24]].forEach(([color, tall], i) => {
        const x = -w * 0.34 + i * 0.36;
        const t = tall as number;
        b.taper(g, x, top + 0.03, 0, 0.075, 0.06, 0.06, "#5b4130");
        b.cylinder(g, x, top + 0.1, 0, 0.02, 0.1, color as string);
        b.taper(g, x, top + 0.12 + t * 0.3, 0, 0.05, 0.1, t * 0.6, color as string);
        for (const s of [-1, 1]) b.hoop(g, x + s * 0.105, top + 0.13 + t * 0.3, 0, 0.04, 0.012, color as string);
      });
      b.taper(g, w * 0.36, top + 0.05, 0, 0.13, 0.16, 0.07, "#fff6e4", 16);
      b.taper(g, w * 0.36, top + 0.11, 0, 0.12, 0.1, 0.07, "#e3a45c", 14);
      b.sphere(g, w * 0.36, top + 0.17, 0, 0.04, "#d9483b");
      break;
    }
    case "campmap": {
      // Mesa de operaciones: el bosque a escala, con río, banderas y dos tazas.
      const { w, d, h } = f;
      for (const x of [-1, 1]) for (const z of [-1, 1]) b.taper(g, x * (w / 2 - 0.12), h / 2, z * (d / 2 - 0.1), 0.035, 0.055, h, "#6b4a33", 8);
      b.soft(g, 0, h, 0, w, 0.09, d, "#a87a4b", 0.03);
      b.soft(g, 0, h + 0.055, 0, w - 0.2, 0.035, d - 0.16, "#7f9a55", 0.012);
      b.box(g, 0, h + 0.077, d * 0.2, w - 0.22, 0.01, 0.11, "#5fa0bd", false);
      for (const x of [-0.42, 0, 0.42]) b.box(g, x, h + 0.09, d * 0.2, 0.07, 0.016, 0.16, "#c99a5e");
      for (let i = 0; i < 9; i++) b.taper(g, -w * 0.4 + (i * 0.37) % (w * 0.8), h + 0.13, -d * 0.32 + (i % 3) * 0.12, 0.05, 0.004, 0.13, i % 2 ? "#3b6543" : "#4a7a50", 7);
      b.soft(g, 0.06, h + 0.12, -0.02, 0.15, 0.09, 0.11, "#b98350", 0.015);
      b.taper(g, 0.06, h + 0.19, -0.02, 0.12, 0.01, 0.07, "#7a4b35", 4).rotation.y = Math.PI / 4;
      for (const [x, z, c] of [[-0.5, 0.02, "#d9483b"], [0.5, -0.16, "#f0c668"], [0.3, 0.33, "#d9483b"]] as const) {
        b.cylinder(g, x, h + 0.19, z, 0.008, 0.22, "#fff6e4");
        b.box(g, x + 0.05, h + 0.27, z, 0.1, 0.06, 0.008, c);
      }
      break;
    }
    case "tower": {
      // Torre de observación: patas con cruces, plataforma con baranda, escalera
      // frontal y mástil alto. El conejo vigía y la bandera verde se animan aparte
      // en el motor (engine.buildTowerActors).
      const legX = f.w * 0.34;
      const legZ = f.d * 0.34;
      const legH = TOWER_PLATFORM_Y - 0.06;
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) {
          b.box(g, sx * legX, legH / 2, sz * legZ, 0.16, legH, 0.16, "#7a5a3a");
          b.box(g, sx * legX, 0.06, sz * legZ, 0.3, 0.12, 0.3, "#8a8c83");
        }
      }
      for (const sz of [-1, 1]) {
        b.box(g, 0, legH * 0.56, sz * legZ, legX * 2, 0.08, 0.08, "#6d5138");
        for (const dir of [-1, 1]) {
          const brace = b.box(g, 0, legH * 0.52, sz * (legZ + 0.04), Math.hypot(legX * 2, legH * 0.62), 0.065, 0.065, "#8a6844");
          brace.rotation.z = dir * Math.atan2(legH * 0.62, legX * 2);
        }
      }
      for (const sx of [-1, 1]) {
        b.box(g, sx * legX, legH * 0.56, 0, 0.08, 0.08, legZ * 2, "#6d5138");
        for (const dir of [-1, 1]) {
          const brace = b.box(g, sx * (legX + 0.04), legH * 0.52, 0, 0.065, Math.hypot(legZ * 2, legH * 0.62), 0.065, "#8a6844");
          brace.rotation.x = dir * Math.atan2(legH * 0.62, legZ * 2);
        }
      }
      b.box(g, 0, TOWER_PLATFORM_Y - 0.06, 0, f.w + 0.14, 0.12, f.d + 0.14, "#b08555");
      b.box(g, 0, TOWER_PLATFORM_Y - 0.14, 0, f.w + 0.22, 0.08, f.d + 0.22, "#6d5138");
      const railY = TOWER_PLATFORM_Y + 0.58;
      const rx = f.w / 2 - 0.02;
      const rz = f.d / 2 - 0.02;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.box(g, sx * rx, TOWER_PLATFORM_Y + 0.29, sz * rz, 0.09, 0.58, 0.09, "#8a6844");
      }
      for (const sx of [-1, 1]) {
        b.box(g, sx * rx, railY, 0, 0.08, 0.08, f.d, "#c79a63");
        b.box(g, sx * rx, railY - 0.24, 0, 0.06, 0.06, f.d - 0.1, "#a67c4e");
      }
      b.box(g, 0, railY, -rz, f.w, 0.08, 0.08, "#c79a63");
      for (const sx of [-1, 1]) {
        b.box(g, sx * (rx + 0.32) / 2, railY, rz, rx - 0.32, 0.08, 0.08, "#c79a63");
        b.box(g, sx * 0.32, TOWER_PLATFORM_Y + 0.29, rz, 0.08, 0.58, 0.08, "#8a6844");
      }
      // Escalera frontal, en el hueco de la baranda.
      for (const sx of [-1, 1]) {
        b.box(g, sx * 0.23, legH * 0.6 + 0.16, f.d / 2 + 0.16, 0.07, legH + 0.42, 0.07, "#8a6844");
      }
      for (let i = 0; 0.28 + i * 0.3 < legH + 0.1; i++) {
        b.box(g, 0, 0.28 + i * 0.3, f.d / 2 + 0.16, 0.5, 0.055, 0.07, "#c79a63");
      }
      // Mástil del banderín verde (la tela ondea en el motor).
      const mastX = f.w * 0.38;
      const mastZ = -f.d * 0.38;
      const mastTop = f.h + 0.85;
      b.box(g, mastX, TOWER_PLATFORM_Y + 0.05, mastZ, 0.24, 0.1, 0.24, "#8a8c83");
      b.cylinder(g, mastX, (TOWER_PLATFORM_Y + mastTop) / 2, mastZ, 0.045, mastTop - TOWER_PLATFORM_Y, "#e8e2d2");
      b.sphere(g, mastX, mastTop + 0.07, mastZ, 0.085, "#f2b33d");
      b.box(g, mastX, mastTop - 0.1, mastZ, 0.12, 0.12, 0.12, "#247c47");
      break;
    }
    case "cabin": {
      // Casona de madera del campamento: base de piedra, paredes de tablas,
      // techo a dos aguas, puerta, ventanas cálidas y porche con escalones.
      const wallH = f.h * 0.62;
      const roofH = f.h - wallH;
      const wallTop = 0.2 + wallH;
      b.box(g, 0, 0.12, 0, f.w + 0.28, 0.24, f.d + 0.28, "#8f8b80");
      // Cuerpo de la casa en forma de L: la esquina de atrás es el rincón de
      // lectura de Anya, abierto por dos ventanas (ver CABIN_NOOK).
      const right = f.w / 2;
      const back = -f.d / 2;
      const nookX = right - CABIN_NOOK.w;
      const nookZ = back + CABIN_NOOK.d;
      const wallY = 0.2 + wallH / 2;
      b.box(g, (nookX - right) / 2, wallY, 0, nookX + right, wallH, f.d, "#a67c4e");
      b.box(g, (nookX + right) / 2, wallY, (nookZ - back) / 2, CABIN_NOOK.w, wallH, -back - nookZ, "#a67c4e");
      const nx = (nookX + right) / 2;
      const nz = (nookZ + back) / 2;
      const sill = 0.44;
      const head = 0.2;
      // Por dentro: papel cálido, tarima, alfombra, lámpara y sus libros.
      b.box(g, nookX + 0.012, wallY, nz, 0.02, wallH, CABIN_NOOK.d, "#f3cf92", false);
      b.box(g, nx, wallY, nookZ - 0.012, CABIN_NOOK.w, wallH, 0.02, "#f7d9a0", false);
      b.box(g, nx, 0.25, nz, CABIN_NOOK.w, 0.06, CABIN_NOOK.d, "#c08a55", false);
      b.box(g, nx, 0.2 + wallH - 0.03, nz, CABIN_NOOK.w, 0.05, CABIN_NOOK.d, "#8a6242", false);
      for (let row = 0; row < 2; row++) {
        b.box(g, nookX + 0.11, 0.72 + row * 0.34, nz + 0.12, 0.19, 0.03, 0.9, "#8a5a38", false);
        for (let k = 0; k < 8; k++) b.box(g, nookX + 0.11, 0.735 + row * 0.34 + 0.1 + (k % 3) * 0.012, nz - 0.27 + k * 0.105, 0.13, 0.2 + (k % 3) * 0.024, 0.07, ["#c9574a", "#5f8fa8", "#e0a63f", "#7ba352", "#9a6fa8"][(k + row * 2) % 5], false);
      }
      b.soft(g, nx + 0.1, 0.4, nz + 0.28, 0.72, 0.24, 0.42, "#5f8a6a", 0.06);
      b.soft(g, nx + 0.1, 0.62, nz + 0.5, 0.72, 0.56, 0.14, "#6f9a78", 0.06);
      b.sphere(g, nx + 0.1, 1.42, nz, 0.09, "#ffe9a8");
      // Marcos: antepecho, dintel y esquinas; el hueco queda libre de verdad.
      for (const [y, h] of [[0.2 + sill / 2, sill], [0.2 + wallH - head / 2, head]]) {
        b.box(g, nx, y, back + 0.05, CABIN_NOOK.w, h, 0.1, "#a67c4e");
        b.box(g, right - 0.05, y, nz, 0.1, h, CABIN_NOOK.d, "#a67c4e");
      }
      for (const [x, z] of [[nookX + 0.08, back + 0.05], [right - 0.07, back + 0.07], [right - 0.05, nookZ - 0.08]]) b.box(g, x, wallY, z, 0.15, wallH, 0.15, "#7a5638");
      b.soft(g, nx, 0.2 + sill + 0.02, back - 0.03, CABIN_NOOK.w + 0.1, 0.06, 0.2, "#6b4630", 0.02);
      b.soft(g, right + 0.03, 0.2 + sill + 0.02, nz, 0.2, 0.06, CABIN_NOOK.d + 0.1, "#6b4630", 0.02);
      // Cortinas recogidas.
      for (const s of [-1, 1]) {
        b.taper(g, nx + s * CABIN_NOOK.w * 0.4, 1.14, back + 0.12, 0.05, 0.09, 0.42, "#d9664a", 8);
        b.taper(g, right - 0.12, 1.14, nz + s * CABIN_NOOK.d * 0.4, 0.05, 0.09, 0.42, "#d9664a", 8);
      }
      // Tablas de los otros tres lados, con las testas de los troncos en las esquinas.
      for (let i = 0; i < 6; i++) {
        const y = 0.3 + i * (wallH / 6);
        const low = y < 0.2 + sill - 0.04 || y > 0.2 + wallH - head;
        const tone = i % 2 ? "#93693f" : "#b88b59";
        const from = low ? right : nookX;
        b.box(g, (from - right) / 2, y, back - 0.02, from + right - 0.06, 0.15, 0.05, tone);
        b.box(g, -right - 0.02, y, 0, 0.05, 0.15, f.d - 0.06, tone);
        const near = low ? back : nookZ;
        b.box(g, right + 0.02, y, (near - back) / 2, 0.05, 0.15, -back - near - 0.06, tone);
        for (const [x, z] of [[-right, back], [-right, -back], [right, -back], [right, back]]) b.box(g, x, y, z, 0.17, 0.15, 0.17, i % 2 ? "#7a5638" : "#8c6846");
      }
      // Pared de atrás: un farol, herramientas y una ventana pequeña.
      b.box(g, -right * 0.45, 0.98, back - 0.05, 0.62, 0.5, 0.05, "#3f2a1a");
      b.box(g, -right * 0.45, 0.98, back - 0.075, 0.48, 0.36, 0.03, "#f5d47a");
      b.box(g, -right * 0.45, 0.98, back - 0.095, 0.04, 0.36, 0.02, "#5a3d26");
      b.taper(g, -right * 0.02, 0.62, back - 0.12, 0.13, 0.15, 0.3, "#8c6846", 10);
      // Tablas horizontales de la fachada.
      for (let i = 0; i < 4; i++) {
        b.box(g, 0, 0.34 + i * (wallH / 4.4), f.d / 2 + 0.02, f.w - 0.12, 0.07, 0.04, i % 2 ? "#93693f" : "#b08555");
      }
      // Techo a dos aguas con cumbrera.
      const halfW = f.w / 2;
      const slope = Math.hypot(halfW, roofH);
      const angle = Math.atan2(roofH, halfW);
      for (const side of [-1, 1]) {
        const panel = b.box(g, side * f.w * 0.25, wallTop + roofH / 2, 0, slope, 0.1, f.d + 0.44, side > 0 ? "#7a4b35" : "#6b3f2c");
        panel.rotation.z = -side * angle;
      }
      const ridge = b.cylinder(g, 0, wallTop + roofH + 0.04, 0, 0.07, f.d + 0.5, "#5a3626");
      ridge.rotation.x = Math.PI / 2;
      b.gable(g, 0, wallTop, f.d / 2, f.w, roofH, 0.1, "#b08555");
      b.gable(g, 0, wallTop, -f.d / 2, f.w, roofH, 0.1, "#a67c4e");
      // Chimenea de piedra.
      b.box(g, -f.w * 0.28, wallTop + roofH * 0.62, -f.d * 0.14, 0.48, roofH + 0.5, 0.48, "#8f8b80");
      b.box(g, -f.w * 0.28, wallTop + roofH * 1.12 + 0.3, -f.d * 0.14, 0.58, 0.12, 0.58, "#6f6b62");
      // Puerta y ventanas en la fachada delantera (+z).
      b.box(g, 0, 0.2 + 0.58, f.d / 2 + 0.03, 0.86, 1.16, 0.04, "#2a1b10");
      const leaf = b.box(g, -0.4, 0.2 + 0.57, f.d / 2 + 0.24, 0.05, 1.12, 0.44, "#7a4f30");
      leaf.rotation.y = -0.35;
      b.box(g, 0, 0.2 + 1.19, f.d / 2 + 0.06, 1.02, 0.08, 0.08, "#3f2a1a");
      b.sphere(g, -0.43, 0.2 + 0.58, f.d / 2 + 0.4, 0.05, "#f2c66e");
      for (const sx of [-1, 1]) {
        const wx = sx * (f.w * 0.27);
        b.box(g, wx, 0.2 + 0.72, f.d / 2 + 0.05, 0.74, 0.62, 0.05, "#3f2a1a");
        b.box(g, wx, 0.2 + 0.72, f.d / 2 + 0.075, 0.58, 0.46, 0.03, "#f5d47a");
        b.box(g, wx, 0.2 + 0.72, f.d / 2 + 0.095, 0.05, 0.46, 0.02, "#5a3d26");
        b.box(g, wx, 0.2 + 0.72, f.d / 2 + 0.095, 0.58, 0.05, 0.02, "#5a3d26");
      }
      // Vida de la casona: jardineras, tejas, corona en la puerta y leña.
      for (const sx of [-1, 1]) {
        const wx = sx * f.w * 0.27;
        b.soft(g, wx, 0.2 + 0.36, f.d / 2 + 0.14, 0.78, 0.13, 0.17, "#7a4b35", 0.03);
        for (let k = 0; k < 5; k++) b.sphere(g, wx - 0.29 + k * 0.145, 0.2 + 0.47, f.d / 2 + 0.15, 0.08, k % 2 ? "#75a050" : ["#f08a8a", "#f7cf5b", "#fff6ea"][k / 2], 0.85);
        const side = sx;
        for (let k = 1; k < 5; k++) {
          const u = k / 5;
          const tile = b.box(g, side * halfW * (1 - u) + side * 0.045, wallTop + roofH * u + 0.06, 0, 0.07, 0.05, f.d + 0.46, k % 2 ? "#935c42" : "#5f3626");
          tile.rotation.z = -side * angle;
        }
      }
      b.hoop(g, 0, 0.2 + 1.3, f.d / 2 + 0.12, 0.11, 0.035, "#5f8a45");
      b.sphere(g, 0, 0.2 + 1.2, f.d / 2 + 0.15, 0.04, "#d9483b");
      for (let k = 0; k < 6; k++) {
        const log = b.cylinder(g, f.w / 2 + 0.16, 0.12 + Math.floor(k / 3) * 0.19, f.d * 0.22 + (k % 3) * 0.21 + (k > 2 ? 0.1 : 0), 0.1, 0.42, k % 2 ? "#8c6846" : "#7a5638");
        log.rotation.z = Math.PI / 2;
        b.cylinder(g, f.w / 2 + 0.375, 0.12 + Math.floor(k / 3) * 0.19, f.d * 0.22 + (k % 3) * 0.21 + (k > 2 ? 0.1 : 0), 0.08, 0.012, "#e9cf9f").rotation.z = Math.PI / 2;
      }
      // Porche: tejadillo, postes, suelo y escalón.
      b.box(g, 0, 0.2 + 1.34, f.d / 2 + 0.5, f.w * 0.62, 0.08, 1.0, "#7a4b35");
      for (const sx of [-1, 1]) {
        b.cylinder(g, sx * f.w * 0.27, 0.72, f.d / 2 + 0.86, 0.07, 1.44, "#6d5138");
      }
      b.box(g, 0, 0.16, f.d / 2 + 0.55, f.w * 0.6, 0.12, 1.0, "#a67c4e");
      b.box(g, 0, 0.08, f.d / 2 + 1.06, f.w * 0.46, 0.16, 0.34, "#8f8b80");
      break;
    }
    case "grill": {
      // Asador de barril: brasas, parrilla con comida, tapa y utensilios.
      const paint = pick(["#c9573f", "#4b6d78", "#5b5a4c"], 1);
      const y = 0.62;
      const barrel = b.cylinder(g, 0, y, 0, f.d * 0.36, f.w * 0.76, paint);
      barrel.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) {
        b.cylinder(g, s * f.w * 0.385, y, 0, f.d * 0.38, 0.05, "#3d4247").rotation.z = Math.PI / 2;
        for (const z of [-1, 1]) b.taper(g, s * f.w * 0.29, 0.26, z * f.d * 0.24, 0.028, 0.035, 0.52, "#3d4247", 7).rotation.x = -z * 0.16;
      }
      b.soft(g, 0, y + 0.16, 0.02, f.w * 0.72, 0.17, f.d * 0.68, "#3d4247", 0.03);
      b.box(g, 0, y + 0.25, 0.02, f.w * 0.66, 0.02, f.d * 0.6, "#e8743b");
      for (let i = 0; i < 9; i++) b.box(g, -f.w * 0.3 + i * f.w * 0.075, y + 0.275, 0.02, 0.018, 0.018, f.d * 0.62, "#c9ced3");
      // Zanahorias, brochetas y mazorcas.
      const menu = roll(2) < 0.5;
      for (let i = 0; i < 4; i++) {
        const x = -f.w * 0.22 + i * f.w * 0.145;
        if (menu) {
          b.taper(g, x, y + 0.32, 0.03, 0.012, 0.045, 0.3, "#ee8434", 8).rotation.x = Math.PI / 2;
          b.sphere(g, x, y + 0.325, -0.14, 0.045, "#7bab55", 0.7);
        } else {
          b.cylinder(g, x, y + 0.31, 0.04, 0.009, 0.46, "#c99a5e").rotation.x = Math.PI / 2;
          for (const [z, c] of [[-0.09, "#d9573f"], [0.0, "#f0c668"], [0.09, "#7bab55"], [0.18, "#b5714a"]] as const) b.sphere(g, x, y + 0.32, z, 0.05, c, 0.9);
        }
      }
      // Tapa abierta por detrás, chimenea y balda lateral.
      const lid = b.soft(g, 0, y + 0.42, -f.d * 0.42, f.w * 0.72, 0.36, 0.08, paint, 0.035);
      lid.rotation.x = -0.35;
      b.soft(g, 0, y + 0.6, -f.d * 0.38, f.w * 0.24, 0.035, 0.05, "#e6d2a8", 0.015);
      b.cylinder(g, f.w * 0.3, y + 0.5, -f.d * 0.34, 0.055, 0.55, "#3d4247");
      b.taper(g, f.w * 0.3, y + 0.8, -f.d * 0.34, 0.1, 0.02, 0.08, "#3d4247", 10);
      b.soft(g, 0, y + 0.1, f.d * 0.46, f.w * 0.7, 0.045, 0.2, "#d3a26c", 0.015);
      b.taper(g, -f.w * 0.24, y + 0.18, f.d * 0.46, 0.035, 0.03, 0.12, "#d9483b", 8);
      b.taper(g, -f.w * 0.15, y + 0.18, f.d * 0.46, 0.035, 0.03, 0.12, "#f0c668", 8);
      b.box(g, f.w * 0.12, y + 0.135, f.d * 0.46, 0.36, 0.018, 0.03, "#8d9296");
      break;
    }
    case "crate": {
      // Caja de leña de listones separados, con carga a la vista.
      const [plank, dark] = pick([["#cda06b", "#a87a4b"], ["#b98a5a", "#8f6540"], ["#d8b684", "#b08a58"]], 1);
      const w = f.w * 0.9;
      const d = f.d * 0.88;
      const h = f.h * 0.82;
      b.box(g, 0, h * 0.45, 0, w - 0.1, h * 0.86, d - 0.1, "#6b4a33");
      for (let i = 0; i < 3; i++) {
        const y = h * (0.18 + i * 0.31);
        for (const s of [-1, 1]) {
          b.soft(g, 0, y, s * (d / 2 - 0.02), w, h * 0.24, 0.05, i % 2 ? plank : dark, 0.012);
          b.soft(g, s * (w / 2 - 0.02), y, 0, 0.05, h * 0.24, d - 0.04, i % 2 ? dark : plank, 0.012);
        }
      }
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        b.soft(g, sx * (w / 2 - 0.02), h / 2, sz * (d / 2 - 0.02), 0.1, h, 0.1, dark, 0.02);
        b.sphere(g, sx * (w / 2 - 0.02), h * 0.8, sz * (d / 2 + 0.03), 0.018, "#e6d2a8");
      }
      // Leña asomando y una herramienta o una manta encima.
      for (let i = 0; i < 4; i++) {
        const x = -w * 0.3 + i * w * 0.2;
        b.cylinder(g, x, h + 0.03 + (i % 2) * 0.05, 0, 0.095, d * 0.84, i % 2 ? "#8c6846" : "#7a5638").rotation.x = Math.PI / 2;
        for (const s of [-1, 1]) b.cylinder(g, x, h + 0.03 + (i % 2) * 0.05, s * d * 0.425, 0.075, 0.012, "#e9cf9f").rotation.x = Math.PI / 2;
      }
      if (roll(2) < 0.5) {
        b.box(g, 0.04, h + 0.2, 0.02, 0.62, 0.035, 0.04, "#c99a5e").rotation.set(0, 0.5, 0.06);
        b.soft(g, 0.27, h + 0.2, -0.11, 0.14, 0.05, 0.22, "#d9573f", 0.015).rotation.y = 0.5;
      } else {
        const cloth = pick(["#d9573f", "#5f8fa8", "#e0b35a"], 3);
        b.soft(g, -w * 0.12, h + 0.14, 0, w * 0.46, 0.05, d * 0.94, cloth, 0.02);
        b.soft(g, -w * 0.12, h - 0.02, d / 2 + 0.03, w * 0.46, 0.3, 0.03, cloth, 0.012);
        b.box(g, -w * 0.12, h - 0.02, d / 2 + 0.048, w * 0.46, 0.05, 0.006, "#fff3da", false);
      }
      break;
    }
    case "arch": {
      // Arco de madera en cada hueco del seto: dos postes y un dintel.
      const postX = Math.max(1.1, f.w / 2 - 0.2);
      const beamY = f.h - 0.14;
      for (const side of [-1, 1]) {
        b.box(g, side * postX, (beamY - 0.1) / 2, 0, 0.22, beamY - 0.1, 0.24, "#6d5138");
        b.box(g, side * postX, 0.1, 0, 0.36, 0.2, 0.38, "#5a412c");
        // Refuerzo diagonal: del poste al dintel, sin quedar flotando.
        const ax = side * (postX - 0.12);
        const ay = beamY - 0.55;
        const bx = side * (postX - 0.8);
        const by = beamY - 0.1;
        const brace = b.box(g, (ax + bx) / 2, (ay + by) / 2, 0, Math.hypot(bx - ax, by - ay), 0.12, 0.16, "#8a6844");
        brace.rotation.z = Math.atan2(by - ay, bx - ax);
        b.sphere(g, side * postX, beamY + 0.24, 0, 0.12, "#d8b25a");
        // Farolillo y enredadera en cada poste.
        b.box(g, side * (postX - 0.3), beamY - 0.2, 0.2, 0.014, 0.2, 0.014, "#3f2a1a");
        b.taper(g, side * (postX - 0.3), beamY - 0.37, 0.2, 0.08, 0.1, 0.16, pick(["#ffd27a", "#f7a58a", "#bfe0a8"], 1), 8);
        for (let k = 0; k < 6; k++) b.sphere(g, side * postX + Math.cos(k * 1.9) * 0.13, 0.25 + k * 0.24, Math.sin(k * 1.9) * 0.13, 0.085, k % 2 ? "#75a050" : "#5f8a45", 0.8);
        const petal = pick(["#f08a8a", "#fff6ea", "#c3a0e6", "#f7cf5b"], 2);
        for (const [y, a] of [[0.55, 0.9], [1.05, 0.5], [1.45, 1.2]]) b.sphere(g, side * postX + Math.sin(a) * 0.19, y, Math.cos(a) * 0.19, 0.05, petal, 0.7);
      }
      b.box(g, 0, beamY, 0, f.w + 0.34, 0.2, 0.3, "#8a6844");
      b.box(g, 0, beamY + 0.14, 0, f.w + 0.12, 0.08, 0.36, "#6d5138");
      // Letrero colgado del dintel: tablero con texto y cuerdas, legible por los dos lados.
      const signW = Math.min(1.9, f.w * 0.5);
      const signY = beamY - 0.42;
      b.box(g, 0, signY, 0, signW + 0.12, 0.5, 0.08, "#6d5138");
      const boardCanvas = document.createElement("canvas");
      boardCanvas.width = 512;
      boardCanvas.height = 128;
      const bctx = boardCanvas.getContext("2d")!;
      bctx.fillStyle = "#f1e2bd";
      bctx.fillRect(0, 0, 512, 128);
      bctx.strokeStyle = "#6d5138";
      bctx.lineWidth = 10;
      bctx.strokeRect(5, 5, 502, 118);
      bctx.fillStyle = "#2f4a2c";
      bctx.font = "900 58px system-ui, sans-serif";
      bctx.textAlign = "center";
      bctx.textBaseline = "middle";
      bctx.fillText("CAMPAMENTO", 256, 68);
      const boardTex = new THREE.CanvasTexture(boardCanvas);
      boardTex.colorSpace = THREE.SRGBColorSpace;
      const boardMat = new THREE.MeshBasicMaterial({ map: boardTex, transparent: true });
      for (const dir of [1, -1]) {
        const face = new THREE.Mesh(new THREE.PlaneGeometry(signW, 0.38), boardMat);
        face.position.set(0, signY, dir * 0.046);
        if (dir < 0) face.rotation.y = Math.PI;
        g.add(face);
      }
      for (const sx of [-1, 1]) {
        b.cylinder(g, sx * signW * 0.32, beamY - 0.16, 0, 0.015, 0.14, "#5a412c");
      }
      break;
    }
    case "undergrowth": {
      // Maleza atravesable: arbusto, helecho, hierba alta, setas o bayas.
      const tones = ["#5f8a45", "#75a050", "#4f7a40", "#8bb060"];
      const kind = roll(1);
      const tone = (i: number) => tones[(i + f.variant) % tones.length];
      if (kind < 0.34) {
        b.sphere(g, 0, f.h * 0.5, 0, f.w * 0.28, tone(0), 0.78);
        b.sphere(g, f.w * 0.24, f.h * 0.4, f.w * 0.1, f.w * 0.19, tone(1), 0.75);
        if (roll(2) < 0.45) {
          const berry = pick(["#d9483b", "#7a5ea8", "#f2c94c"], 3);
          for (const [x, y, z] of [[0.08, 0.95, 0.2], [-0.13, 0.85, 0.2], [0.3, 0.72, 0.22], [0.2, 0.9, 0.02]]) b.sphere(g, x * f.w, y * f.h, z * f.w, 0.035, berry);
        } else b.sphere(g, -f.w * 0.2, f.h * 0.38, f.w * 0.14, f.w * 0.17, tone(3), 0.75);
      } else if (kind < 0.62) {
        for (let i = 0; i < 8; i++) {
          const a = i * 0.785 + f.variant;
          const frond = b.taper(g, Math.cos(a) * f.w * 0.2, f.h * 0.5, Math.sin(a) * f.w * 0.2, 0.07, 0.006, f.w * 0.56, tone(i % 2), 4);
          frond.rotation.set(Math.sin(a) * 0.95, 0, -Math.cos(a) * 0.95);
        }
      } else if (kind < 0.88) {
        for (let i = 0; i < 9; i++) {
          const a = i * 2.4;
          const d = f.w * 0.05 * Math.sqrt(i) * 1.6;
          const h = f.h * (1.35 - (i % 3) * 0.25);
          b.taper(g, Math.cos(a) * d, h / 2, Math.sin(a) * d, 0.035, 0.004, h, tone(i % 3), 4).rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
        }
      } else {
        const cap = pick(["#dd5a45", "#d9a05a", "#b79ad8"], 3);
        for (const [x, z, s] of [[0, 0, 1], [0.2, 0.1, 0.7], [-0.15, 0.16, 0.6]]) {
          b.taper(g, x * f.w, 0.09 * s, z * f.w, 0.045 * s, 0.035 * s, 0.18 * s, "#fbf0da", 7);
          b.taper(g, x * f.w, 0.21 * s, z * f.w, 0.14 * s, 0.03 * s, 0.12 * s, cap, 10);
          b.sphere(g, x * f.w + 0.05 * s, 0.23 * s, z * f.w + 0.05 * s, 0.022, "#fff6e8", 0.8);
        }
      }
      break;
    }
    case "flower": {
      // Flores silvestres atravesables: margaritas, tulipanes o campanillas.
      const petal = ["#f7cf5b", "#f08a8a", "#fff6ea", "#c3a0e6"][f.variant % 4];
      const kind = Math.floor(roll(1) * 3);
      const count = 3 + Math.floor(roll(2) * 2);
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + f.variant * 0.8;
        const x = Math.cos(a) * f.w * 0.32;
        const z = Math.sin(a) * f.w * 0.32;
        const h = f.h * (1 - (i % 2) * 0.22);
        b.taper(g, x, h * 0.45, z, 0.012, 0.01, h * 0.9, "#5f8a4a", 4);
        if (kind === 0) {
          for (let k = 0; k < 5; k++) b.sphere(g, x + Math.cos(k * 1.257) * 0.045, h * 0.92, z + Math.sin(k * 1.257) * 0.045, 0.034, petal, 0.5);
          b.sphere(g, x, h * 0.96, z, 0.028, "#f0a83e", 0.7);
        } else if (kind === 1) b.taper(g, x, h * 0.95, z, 0.03, 0.055, 0.1, petal, 6);
        else for (const [dy, s] of [[0, 1], [-0.05, -1], [-0.1, 1]]) b.taper(g, x + s * 0.03, h * 0.98 + dy, z, 0.035, 0.012, 0.05, petal, 6);
        b.sphere(g, x * 0.7, 0.03, z * 0.7, 0.05, "#75a050", 0.4);
      }
      break;
    }
    case "campfire": {
      // Fogata: piedras irregulares, leña en pirámide y algo en el fuego.
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        const s = 0.13 + roll(20 + i) * 0.06;
        b.taper(g, Math.cos(a) * f.w * 0.46, s * 0.4, Math.sin(a) * f.d * 0.46, s * 1.1, s * 0.75, s * 0.8, i % 3 ? "#a19e94" : "#86847c", 6).rotation.y = i;
      }
      b.taper(g, 0, 0.03, 0, f.w * 0.4, f.w * 0.36, 0.03, "#4f4840", 14);
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257;
        const stick = b.taper(g, Math.cos(a) * 0.16, 0.17, Math.sin(a) * 0.16, 0.055, 0.045, 0.46, i % 2 ? "#6b4a33" : "#4a3325", 7);
        stick.rotation.set(-Math.sin(a) * 0.85, 0, Math.cos(a) * 0.85);
      }
      for (const [x, z] of [[-0.14, 0.12], [0.18, -0.08], [0.04, 0.2], [-0.05, -0.18]]) b.sphere(g, x, 0.06, z, 0.055, "#f08a3c", 0.7);
      const cook = Math.floor(roll(1) * 3);
      if (cook === 0) { // Marmita colgada de un trípode.
        for (let i = 0; i < 3; i++) {
          const a = i * 2.094 + 0.3;
          b.taper(g, Math.cos(a) * 0.23, 0.45, Math.sin(a) * 0.23, 0.02, 0.016, 0.98, "#8a6242", 6).rotation.set(-Math.sin(a) * 0.48, 0, Math.cos(a) * 0.48);
        }
        b.taper(g, 0, 0.46, 0, 0.12, 0.16, 0.18, "#3f4349", 14);
        b.cylinder(g, 0, 0.552, 0, 0.14, 0.01, "#e59a4a");
        b.box(g, 0, 0.7, 0, 0.012, 0.32, 0.012, "#3f4349");
      } else if (cook === 1) { // Nubes de azúcar clavadas alrededor.
        for (const a of [0.7, 2.3, 4.4]) {
          b.taper(g, Math.cos(a) * 0.44, 0.27, Math.sin(a) * 0.44, 0.013, 0.01, 0.62, "#a8794f", 5).rotation.set(-Math.sin(a) * 0.75, 0, Math.cos(a) * 0.75);
          b.soft(g, Math.cos(a) * 0.24, 0.49, Math.sin(a) * 0.24, 0.1, 0.09, 0.1, "#fff6ea", 0.035);
        }
      } else { // Tetera sobre una losa.
        b.taper(g, f.w * 0.27, 0.13, f.w * 0.23, 0.17, 0.15, 0.05, "#86847c", 7);
        b.sphere(g, f.w * 0.27, 0.25, f.w * 0.23, 0.115, "#5f8fa8", 0.85);
        b.hoop(g, f.w * 0.27, 0.32, f.w * 0.23, 0.075, 0.012, "#3f4349", Math.PI);
        b.taper(g, f.w * 0.27 + 0.13, 0.27, f.w * 0.23, 0.028, 0.016, 0.11, "#5f8fa8", 7).rotation.z = -0.8;
      }
      break;
    }
    case "picnic": {
      // Mesa de picnic de tablas, cada una con su merienda.
      const [board, dark] = pick([["#d3a26c", "#a87a4b"], ["#b98a5a", "#87603e"], ["#c9b18a", "#98805d"]], 1);
      for (let i = 0; i < 4; i++) b.soft(g, 0, f.h - 0.05, (i - 1.5) * f.d * 0.128, f.w, 0.07, f.d * 0.12, i % 2 ? board : dark, 0.018);
      for (const sz of [-1, 1]) {
        for (const k of [0, 1]) b.soft(g, 0, 0.42, sz * f.d * (0.335 + k * 0.105), f.w, 0.06, f.d * 0.095, k ? board : dark, 0.018);
        for (const sx of [-1, 1]) b.box(g, sx * (f.w / 2 - 0.3), f.h * 0.47, sz * f.d * 0.2, 0.09, f.h * 1.02, 0.1, "#6d5138").rotation.x = -sz * 0.5;
      }
      for (const sx of [-1, 1]) b.box(g, sx * (f.w / 2 - 0.3), 0.36, 0, 0.08, 0.08, f.d * 0.86, "#6d5138");
      const top = f.h - 0.01;
      const cloth = pick(["#d9573f", "#5f8fa8", "#7ba352", "#e0a63f"], 2);
      b.box(g, 0, top + 0.006, 0, 0.62, 0.012, f.d * 0.53, "#fff6e4");
      for (let i = 0; i < 3; i++) b.box(g, (i - 1) * 0.21, top + 0.014, 0, 0.09, 0.006, f.d * 0.53, cloth, false);
      for (const z of [-0.22, 0.04, 0.3]) b.box(g, 0, top + 0.018, z, 0.62, 0.004, 0.08, cloth, false);
      const meal = Math.floor(roll(3) * 3);
      if (meal === 0) { // Cesta con asa.
        b.taper(g, 0, top + 0.12, 0, 0.17, 0.21, 0.2, "#c9945a", 12);
        b.hoop(g, 0, top + 0.21, 0, 0.18, 0.018, "#a06f3f", Math.PI);
        for (const [x, z, c] of [[-0.06, 0.05, "#e0503f"], [0.08, -0.03, "#ee8434"], [0.03, 0.1, "#8fb56b"]] as const) b.sphere(g, x, top + 0.23, z, 0.075, c);
      } else if (meal === 1) { // Sandía y rodajas.
        b.sphere(g, -0.05, top + 0.15, -0.05, 0.17, "#4f8a4a");
        for (const [x, z, a] of [[0.2, 0.18, 0.4], [-0.2, 0.24, -0.5]]) {
          const slice = b.taper(g, x, top + 0.04, z, 0.13, 0.13, 0.04, "#6fa55a", 3);
          slice.rotation.y = a;
          b.taper(g, x, top + 0.065, z, 0.105, 0.105, 0.02, "#ec6a5c", 3).rotation.y = a;
        }
      } else { // Pastel y limonada.
        b.taper(g, -0.08, top + 0.05, 0, 0.18, 0.15, 0.08, "#e3b06a", 14);
        b.cylinder(g, -0.08, top + 0.095, 0, 0.125, 0.014, "#b5445a");
        b.taper(g, 0.2, top + 0.11, 0.05, 0.07, 0.085, 0.2, "#f7e27a");
        b.hoop(g, 0.29, top + 0.12, 0.05, 0.05, 0.012, "#fff6d0");
      }
      for (const [x, z] of [[-0.68, 0.18], [0.7, -0.16], [0.66, 0.2]]) {
        b.taper(g, x, top + 0.016, z, 0.07, 0.11, 0.022, "#fff8ec", 14);
        b.sphere(g, x, top + 0.04, z, 0.045, x < 0 ? "#ee8434" : "#d9a05a", 0.7);
      }
      break;
    }
    case "water":
      // Solo corta el paso: el río entero se dibuja de una vez (ver buildRiver en engine).
      break;
    case "barrier":
      break;
    case "crossing": buildCrossing(b, g, f); break;
    case "ring": buildRing(b, g, f); break;
    case "stones": buildStones(b, g, f, roll); break;
    case "hop": buildHop(b, g, f, roll); break;
    case "araucaria": buildAraucaria(b, g, f, roll); break;
    case "bigpine": buildBigPine(b, g, f, roll); break;
    case "oak": buildOak(b, g, f, roll); break;
    case "bridge": {
      const half = f.d / 2;
      if (f.variant >= 3) {
        // Puente colgante: cada tabla cuelga de las cuerdas y se ve el agua debajo.
        const deck = (z: number) => ropeDeck(Math.min(1, Math.abs(z) / half));
        const edge = f.w * 0.4;
        const strand = (points: Array<[number, number, number]>, r: number, color: string) => {
          for (let i = 1; i < points.length; i++) {
            const [p, q] = [points[i - 1], points[i]];
            const rope = b.cylinder(g, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, r, Math.hypot(q[1] - p[1], q[2] - p[2]) + 0.02, color);
            rope.rotation.x = Math.atan2(q[2] - p[2], q[1] - p[1]);
          }
        };
        const ramp = half * ROPE_RAMP;
        const count = 15;
        for (let i = 0; i < count; i++) {
          const z = -ramp + 0.06 + i * ((ramp * 2 - 0.12) / (count - 1));
          const slope = (deck(z + 0.05) - deck(z - 0.05)) / 0.1;
          const plank = b.box(g, (roll(i) - 0.5) * 0.05, deck(z) - 0.035, z, edge * 2 + 0.12 + roll(i + 20) * 0.08, 0.055, 0.24, ["#c79a63", "#b08555", "#bd8f5a"][i % 3]);
          plank.rotation.set(-Math.atan(Math.abs(slope) > 0.6 ? 0 : slope), (roll(i + 40) - 0.5) * 0.07, 0);
        }
        const along = Array.from({ length: 11 }, (_, i) => -ramp + i * (ramp * 2 / 10));
        for (const sx of [-1, 1]) {
          strand(along.map((z) => [sx * edge, deck(z) - 0.07, z]), 0.03, "#a98a55");
          // El pasamanos cuelga más que las tablas; los tirantes los unen.
          const rail = (z: number) => deck(z) + 0.5 + 0.22 * (Math.abs(z) / ramp) ** 2;
          strand(along.map((z) => [sx * edge, rail(z), z]), 0.034, "#d8c08a");
          for (const z of along.slice(1, -1)) strand([[sx * edge, deck(z) - 0.06, z], [sx * edge, rail(z), z]], 0.016, "#cbb07a");
          for (const sz of [-1, 1]) {
            b.taper(g, sx * edge, 1.05, sz * ramp, 0.1, 0.08, 2.1, "#6d5138", 9);
            b.sphere(g, sx * edge, 2.12, sz * ramp, 0.09, "#8a6844", 0.6);
            for (const y of [1.95, 1.15]) b.hoop(g, sx * edge, y, sz * ramp, 0.095, 0.022, "#d8c08a").rotation.x = Math.PI / 2;
            strand([[sx * edge, 0.62, sz * (half - 0.05)], [sx * edge, 1.82, sz * ramp]], 0.03, "#d8c08a");
            b.taper(g, sx * edge, 0.34, sz * (half - 0.05), 0.075, 0.06, 0.68, "#6d5138", 8);
          }
        }
        // Escalera de troncos hasta la primera tabla.
        const steps = 7;
        for (const sz of [-1, 1]) for (let i = 0; i < steps; i++) {
          const z = ramp + (half - ramp) * (1 - (i + 0.5) / steps);
          const top = deck(z);
          b.soft(g, 0, top / 2, sz * z, edge * 2 - 0.1, top, (half - ramp) / steps + 0.03, i % 2 ? "#8a6844" : "#9a7650", 0.04);
        }
        break;
      }
      // Puente de tablones, casi llano: por debajo pasa la canoa con su gente agachada.
      const deck = (z: number) => archDeck(Math.abs(z) / half);
      const tilt = (z: number) => -Math.atan((deck(z + 0.05) - deck(z - 0.05)) / 0.1);
      const planks = 19;
      const step = f.d / planks;
      for (let i = 0; i < planks; i++) {
        const z = -half + (i + 0.5) * step;
        const turn = tilt(z);
        const long = step / Math.cos(turn) + 0.02;
        b.box(g, 0, deck(z) - 0.03, z, f.w, 0.09, long, i % 2 ? "#b08555" : "#a67c4e").rotation.x = turn;
        for (const sx of [-1, 1]) {
          b.box(g, sx * (f.w / 2 - 0.3), deck(z) - 0.16, z, 0.22, 0.2, long + 0.03, "#6d5138").rotation.x = turn;
          b.box(g, sx * (f.w / 2 - 0.1), deck(z) + 0.72, z, 0.13, 0.1, long + 0.02, "#8a6844").rotation.x = turn;
        }
      }
      for (const sx of [-1, 1]) for (let i = 0; i <= 6; i++) {
        const z = -half + 0.12 + i * ((f.d - 0.24) / 6);
        b.box(g, sx * (f.w / 2 - 0.1), deck(z) + 0.36, z, i % 6 ? 0.09 : 0.16, 0.84, i % 6 ? 0.09 : 0.16, "#6d5138");
      }
      break;
    }
    case "target": {
      // Diana de paja sobre caballete, con las flechas de quien practicó.
      const y = f.h * 0.66;
      b.cylinder(g, 0, y, 0, 0.56, 0.15, "#d9b56b").rotation.x = Math.PI / 2;
      b.hoop(g, 0, y, 0, 0.55, 0.05, "#b98f4b");
      const accent = pick(["#d9483b", "#4f8fb5", "#7a5ea8"], 1);
      ([[0.47, "#fff6e4"], [0.37, accent], [0.26, "#fff6e4"], [0.16, accent], [0.075, "#f7cf4b"]] as const).forEach(([r, color], i) => {
        b.taper(g, 0, y, 0.08 + i * 0.012, r, r, 0.014, color, 20).rotation.x = Math.PI / 2;
      });
      const shots = 1 + Math.floor(roll(2) * 3);
      for (let i = 0; i < shots; i++) {
        const a = roll(5 + i) * 6.28;
        const r = 0.07 + roll(9 + i) * 0.3;
        const x = Math.cos(a) * r;
        const ay = y + Math.sin(a) * r;
        b.cylinder(g, x, ay, 0.32, 0.012, 0.42, "#c99a5e").rotation.x = Math.PI / 2;
        for (const t of [0, Math.PI / 2]) b.box(g, x, ay, 0.5, 0.075, 0.008, 0.1, ["#7ba352", "#e0a63f", "#5f8fa8"][i], false).rotation.z = t;
      }
      for (const side of [-1, 1]) {
        b.soft(g, side * f.w * 0.34, f.h * 0.42, -0.1, 0.085, f.h * 0.86, 0.09, "#8a6242", 0.02).rotation.z = side * 0.17;
        b.soft(g, side * f.w * 0.42, 0.05, 0.02, 0.14, 0.09, 0.56, "#6d5138", 0.025);
      }
      b.soft(g, 0, 0.42, -0.1, f.w * 0.72, 0.07, 0.07, "#8a6242", 0.02);
      b.box(g, 0, f.h * 0.4, -0.3, 0.075, f.h * 0.84, 0.075, "#6d5138").rotation.x = 0.26;
      break;
    }
    case "canoe": {
      // Canoa de proas levantadas, pintada por su dueño, con remos dentro.
      const [hull, trim] = pick([["#c9574a", "#fff3da"], ["#4f8a92", "#f5d79a"], ["#d9a24a", "#7a4a34"]], f.variant + 1);
      const w = f.w;
      const body = b.sphere(g, 0, 0.2, 0, 0.5, hull);
      body.scale.set(w * 0.98, 0.42, f.d);
      const line = b.sphere(g, 0, 0.27, 0, 0.5, trim);
      line.scale.set(w * 0.99, 0.13, f.d * 1.02);
      const inside = b.sphere(g, 0, 0.37, 0, 0.5, "#8a5f3d");
      inside.scale.set(w * 0.86, 0.1, f.d * 0.8);
      const floor = b.sphere(g, 0, 0.392, 0, 0.5, "#5a3d28");
      floor.scale.set(w * 0.76, 0.07, f.d * 0.64);
      for (const s of [-1, 1]) {
        b.taper(g, s * w * 0.455, 0.37, 0, 0.1, 0.035, 0.34, hull, 8).rotation.z = -s * 0.42;
        b.sphere(g, s * w * 0.485, 0.53, 0, 0.05, trim);
        b.soft(g, s * w * 0.2, 0.435, 0, 0.18, 0.045, f.d * 0.74, "#d3a26c", 0.015);
        b.cylinder(g, s * 0.08, 0.47, s * 0.1, 0.022, w * 0.42, "#c99a5e").rotation.set(0, s * 0.12, Math.PI / 2);
        const blade = b.sphere(g, s * w * 0.27, 0.47, s * 0.07, 0.06, trim);
        blade.scale.set(0.36, 0.04, 0.17);
      }
      if (roll(2) < 0.6) {
        b.soft(g, 0, 0.5, -0.02, 0.26, 0.15, 0.2, "#e08a3c", 0.05);
        b.box(g, 0, 0.5, 0.084, 0.05, 0.13, 0.01, "#fff3da", false);
      }
      break;
    }
    case "fishing": {
      // Caña apoyada en una horquilla, con cebo, cubo y a veces un pez.
      const rod = b.taper(g, 0, 0.6, 0.02, 0.028, 0.01, 1.3, "#a8714a", 7);
      rod.rotation.x = 0.42;
      b.cylinder(g, 0, 0.2, -0.17, 0.05, 0.24, "#e2674a").rotation.x = 0.42;
      b.cylinder(g, 0.04, 0.3, -0.12, 0.055, 0.045, "#c3cad0").rotation.z = Math.PI / 2;
      b.box(g, 0, 0.8, 0.29, 0.006, 0.78, 0.006, "#fff8ea", false);
      b.sphere(g, 0, 0.42, 0.29, 0.05, "#e2543f");
      b.sphere(g, 0, 0.45, 0.29, 0.042, "#fff8ea");
      b.taper(g, 0.27, 0.14, 0.08, 0.11, 0.145, 0.26, pick(["#7fa8c4", "#e0a63f", "#8fb59d"], 1));
      b.hoop(g, 0.27, 0.27, 0.08, 0.14, 0.012, "#5f6b73", Math.PI);
      b.cylinder(g, 0.27, 0.262, 0.08, 0.125, 0.01, "#a9dbe2");
      if (roll(2) < 0.6) {
        const fish = b.sphere(g, 0.27, 0.34, 0.08, 0.06, "#f0934a");
        fish.scale.set(0.1, 0.22, 0.06);
        b.taper(g, 0.27, 0.46, 0.08, 0.01, 0.075, 0.09, "#e2743d", 4).scale.z = 0.3;
      }
      break;
    }
    case "paddle": {
      // Pala de playa con dibujo y su pelotita.
      const color = pick(["#e2674a", "#5f9cb5", "#e8b54a", "#7ba352"], 1);
      const face = b.taper(g, -f.w * 0.22, 0.045, 0, 0.23, 0.23, 0.05, "#e3bd84", 18);
      face.scale.x = 1.15;
      b.taper(g, -f.w * 0.22, 0.074, 0, 0.18, 0.18, 0.012, color, 18).scale.x = 1.15;
      b.sphere(g, -f.w * 0.22, 0.08, 0, 0.055, "#fff6e4", 0.3);
      b.soft(g, f.w * 0.16, 0.05, 0, 0.34, 0.055, 0.075, "#e3bd84", 0.02);
      b.soft(g, f.w * 0.26, 0.052, 0, 0.17, 0.07, 0.09, color, 0.03);
      b.sphere(g, f.w * 0.2, 0.065, 0.2, 0.064, "#fff6e4");
      break;
    }
    case "ball": {
      // Pelota de playa: gajos de color de verdad, no bandas flotando.
      const [a, c] = [["#e8643f", "#fff6e4"], ["#4f9cc9", "#f7e27a"], ["#d95c7a", "#fff6e4"], ["#6fae6a", "#f7cf5b"]][f.variant % 4];
      b.sphere(g, 0, 0.2, 0, 0.195, c);
      for (let i = 0; i < 3; i++) {
        const stripe = b.sphere(g, 0, 0.2, 0, 0.199, a);
        stripe.scale.x = 0.13;
        stripe.rotation.y = (i / 3) * Math.PI;
      }
      for (const s of [-1, 1]) b.sphere(g, 0, 0.2 + s * 0.185, 0, 0.055, a, 0.35);
      break;
    }
  }
}
