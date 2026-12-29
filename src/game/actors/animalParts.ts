import * as THREE from "three";
import { DARK, PINK, type Add, type V3, box, capsule, dot, drum, ear3, merge, muzzle, ring, round, smile, sphere, spike } from "./critterShapes";
import { carvedDepth, carvedHead, isCarved, onSkin, owlHeart, type Carved } from "../look/sculpt";
import type { RabbitLook, Species } from "./rabbitCast";

/**
 * Rasgos de cada especie: cráneo, hocico, nariz, orejas y cola. El cuerpo es
 * común a todos; lo que hace que un zorro se lea como zorro está aquí.
 * Los cánidos llevan siempre la boca cerrada: no enseñan los colmillos.
 */
type Vec2 = [number, number];
export interface Anatomy {
  /** Centro (y, z) y radios del cráneo. */
  skull: { y: number; z: number; r: V3 };
  eye: { x: number; y: number; size: number };
  mouth: { y: number; z: number; open: number };
  /** Altura de las orejas, y cuánto suben si hay casco. */
  ears: { y: number; helmet: number };
  /** Movimiento de la cola: ritmo y amplitud. */
  wag: Vec2;
}

const RABBIT: Anatomy = { skull: { y: 0.65, z: 0.015, r: [0.232, 0.208, 0.205] }, eye: { x: 0.102, y: 0.658, size: 1.28 }, mouth: { y: 0.603, z: 0.226, open: 1 }, ears: { y: 0.78, helmet: 0 }, wag: [0, 0] };
export const ANATOMY: Record<Species, Anatomy> = {
  rabbit: RABBIT,
  mouse: { ...RABBIT, mouth: { y: 0.58, z: 0.205, open: 0.8 }, ears: { y: 0.8, helmet: 0.03 } },
  fox: { skull: { y: 0.668, z: -0.005, r: [0.218, 0.182, 0.19] }, eye: { x: 0.102, y: 0.678, size: 1.28 }, mouth: { y: 0.568, z: 0.27, open: 0.5 }, ears: { y: 0.79, helmet: 0.075 }, wag: [1, 1] },
  vizcacha: { ...RABBIT, eye: { x: 0.116, y: 0.668, size: 1.34 }, mouth: { y: 0.57, z: 0.2, open: 0.8 }, ears: { y: 0.8, helmet: 0.02 }, wag: [0.8, 0.8] },
  chinchilla: { ...RABBIT, eye: { x: 0.119, y: 0.67, size: 1.49 }, mouth: { y: 0.575, z: 0.2, open: 0.8 }, ears: { y: 0.8, helmet: 0.02 }, wag: [0.9, 0.9] },
  mara: { ...RABBIT, eye: { x: 0.119, y: 0.703, size: 1.34 }, mouth: { y: 0.562, z: 0.2, open: 0.8 }, ears: { y: 0.8, helmet: 0.04 }, wag: [0, 0] },
  otaria: { ...RABBIT, eye: { x: 0.102, y: 0.696, size: 1.39 }, mouth: { y: 0.566, z: 0.2, open: 0.9 }, ears: { y: 0.7, helmet: 0 }, wag: [0.6, 0.5] },
  austral: { ...RABBIT, eye: { x: 0.102, y: 0.692, size: 1.37 }, mouth: { y: 0.575, z: 0.2, open: 0.8 }, ears: { y: 0.7, helmet: 0 }, wag: [0.6, 0.5] },
  owl: { ...RABBIT, eye: { x: 0.083, y: 0.678, size: 1.37 }, mouth: { y: 0.6, z: 0.2, open: 0.6 }, ears: { y: 0.8, helmet: 0 }, wag: [0.5, 0.5] },
  monito: { ...RABBIT, eye: { x: 0.104, y: 0.676, size: 1.5 }, mouth: { y: 0.576, z: 0.2, open: 0.7 }, ears: { y: 0.785, helmet: 0.02 }, wag: [0.8, 1] },
  dog: { skull: { y: 0.665, z: 0, r: [0.226, 0.2, 0.2] }, eye: { x: 0.104, y: 0.683, size: 1.34 }, mouth: { y: 0.562, z: 0.255, open: 0.55 }, ears: { y: 0.8, helmet: 0.02 }, wag: [2.6, 1.5] },
  cat: { skull: { y: 0.66, z: 0.005, r: [0.24, 0.194, 0.2] }, eye: { x: 0.108, y: 0.668, size: 1.46 }, mouth: { y: 0.578, z: 0.226, open: 0.7 }, ears: { y: 0.79, helmet: 0.06 }, wag: [0.8, 1.2] },
  bear: { skull: { y: 0.665, z: 0, r: [0.252, 0.212, 0.216] }, eye: { x: 0.104, y: 0.688, size: 1.28 }, mouth: { y: 0.558, z: 0.268, open: 0.9 }, ears: { y: 0.82, helmet: 0.02 }, wag: [0, 0] },
  koala: { skull: { y: 0.66, z: 0.005, r: [0.244, 0.206, 0.204] }, eye: { x: 0.116, y: 0.673, size: 1.28 }, mouth: { y: 0.555, z: 0.196, open: 0.8 }, ears: { y: 0.77, helmet: 0.02 }, wag: [0, 0] },
  beaver: { skull: { y: 0.665, z: 0, r: [0.232, 0.2, 0.205] }, eye: { x: 0.104, y: 0.693, size: 1.28 }, mouth: { y: 0.53, z: 0.2, open: 0.6 }, ears: { y: 0.81, helmet: 0.02 }, wag: [0.8, 0.4] },
  komodo: { skull: { y: 0.665, z: -0.02, r: [0.196, 0.148, 0.2] }, eye: { x: 0.142, y: 0.725, size: 0.95 }, mouth: { y: 0.575, z: 0.33, open: 0.6 }, ears: { y: 0.7, helmet: 0 }, wag: [0.55, 0.8] },
  goat: { skull: { y: 0.67, z: -0.005, r: [0.205, 0.196, 0.192] }, eye: { x: 0.116, y: 0.688, size: 1.28 }, mouth: { y: 0.552, z: 0.25, open: 0.6 }, ears: { y: 0.735, helmet: 0 }, wag: [2, 0.7] },
  monkey: { skull: { y: 0.665, z: 0, r: [0.222, 0.206, 0.202] }, eye: { x: 0.081, y: 0.67, size: 1.28 }, mouth: { y: 0.578, z: 0.222, open: 0.9 }, ears: { y: 0.67, helmet: 0 }, wag: [0.9, 1.1] },
  sheep: { skull: { y: 0.66, z: 0, r: [0.2, 0.196, 0.19] }, eye: { x: 0.104, y: 0.673, size: 1.28 }, mouth: { y: 0.56, z: 0.236, open: 0.6 }, ears: { y: 0.735, helmet: 0 }, wag: [1.6, 0.5] },
  gorilla: { skull: { y: 0.665, z: -0.01, r: [0.232, 0.212, 0.205] }, eye: { x: 0.077, y: 0.678, size: 1.28 }, mouth: { y: 0.565, z: 0.25, open: 0.8 }, ears: { y: 0.67, helmet: 0 }, wag: [0, 0] },
};
export const anatomy = (l: RabbitLook) => ANATOMY[l.species ?? "rabbit"];

/** La sábana va sobre una cabeza lisa. */
export const carved = (l: RabbitLook) => isCarved(l.species ?? "rabbit") && l.outfit !== "sheet";

const MASK = { x: 0.07, y: 0.69, z: 0.092, r: [0.098, 0.094, 0.124] as V3 };
/** Profundidad de la cara en un punto: los rasgos se apoyan en la piel. */
export function skinAt(l: RabbitLook, x: number, y: number): number {
  if (carved(l)) return carvedDepth((l.species ?? "rabbit") as Carved, x, y);
  const { skull } = anatomy(l);
  const depth = skull.z + skull.r[2] * Math.sqrt(Math.max(0.05, 1 - (x / skull.r[0]) ** 2 - ((y - skull.y) / skull.r[1]) ** 2));
  if (l.species !== "monkey") return depth;
  // La careta del capuchino sobresale: sin contarla, los ojos quedan enterrados.
  const { x: mx, y: my, z: mz, r } = MASK;
  return Math.max(depth, mz + r[2] * Math.sqrt(Math.max(0, 1 - ((Math.abs(x) - mx) / r[0]) ** 2 - ((y - my) / r[1]) ** 2)));
}

/** Hocico en dos tonos, de la cara a la nariz. */
function snout(add: Add, fine: Add, o: { w: number; h: number; len: number; y: number; z: number; drop: number; top: string; under: string; nose: Vec2; noseColor: string }) {
  const tilt = Math.PI / 2 + o.drop;
  const tip = { y: o.y - Math.sin(o.drop) * o.len * 0.5, z: o.z + Math.cos(o.drop) * o.len * 0.5 };
  add(muzzle, o.top, [0, o.y, o.z], [o.w, o.len, o.h], [tilt, 0, 0]);
  add(muzzle, o.under, [0, o.y - o.h * 0.46, o.z - 0.006], [o.w * 1.04, o.len, o.h * 0.82], [tilt - 0.05, 0, 0]);
  // La punta se redondea para que no parezca un cucurucho.
  add(sphere, o.top, [0, tip.y, tip.z], [o.w * 0.58, o.h * 0.6, 0.024]);
  add(sphere, o.under, [0, tip.y - o.h * 0.4, tip.z - 0.006], [o.w * 0.6, o.h * 0.5, 0.022]);
  fine(dot, o.noseColor, [0, tip.y + o.h * 0.3, tip.z + 0.014], [o.nose[0], o.nose[1], 0.02]);
  fine(dot, "#ffffff", [0.008, tip.y + o.h * 0.3 + o.nose[1] * 0.5, tip.z + 0.03], [0.006, 0.004, 0.003]);
  // Boca cerrada: una línea fina a cada lado.
  for (const sx of [-1, 1]) fine(box, "#4a3330", [sx * o.w * 0.36, tip.y - o.h * 0.42, tip.z - 0.012], [o.w * 0.5, 0.005, 0.03], [0, sx * 0.9, sx * 0.25]);
}

/** Mechones de pelo: [x, y, z, largo, ancho, caída] a cada lado. */
type Tuft = [x: number, y: number, z: number, len: number, wide: number, fall: number];
function tufts(add: Add, color: string, list: Tuft[]) {
  for (const sx of [-1, 1]) for (const [x, y, z, len, wide, fall] of list) add(spike, color, [sx * x, y, z], [wide, len * 0.78, wide * 0.62], [0.12, 0, -sx * fall]);
}
/** Copete en lo alto de la cabeza. */
function crest(add: Add, color: string, y: number, list: Array<[x: number, z: number, len: number, tilt: number]>) {
  for (const [x, z, len, tilt] of list) add(spike, color, [x, y, z], [len * 0.3, len, len * 0.26], [tilt, 0, -x * 7]);
}
const at = (species: Carved, x: number, y: number, lift = 0): V3 => [x, y, carvedDepth(species, x, y) + lift];
/** Nariz con brillo, posada en la punta del hocico. */
function nose(fine: Add, species: Carved, y: number, w: number, h: number, color: string, shine = "#ffffff") {
  const [, , z] = at(species, 0, y);
  fine(dot, color, [0, y, z], [w, h, 0.016]);
  fine(dot, color, [0, y - h * 0.7, z - 0.002], [w * 0.4, h * 0.7, 0.012]);
  fine(dot, shine, [w * 0.28, y + h * 0.45, z + 0.013], [w * 0.22, h * 0.2, 0.003]);
}
/** Boca cerrada: la raya bajo la nariz y una curva a cada lado. */
function lips(fine: Add, species: Carved, y: number, w: number, color = "#5a3d36") {
  for (const sx of [-1, 1]) {
    const [spot, turn] = onSkin(species, sx * w, y, -0.001);
    fine(smile, color, spot, [w, w * 0.62, 0.012], [turn[0], turn[1], Math.PI + turn[2]]);
  }
}
/** Bigotes: nacen del hocico y se abren en abanico. */
function whiskers(fine: Add, species: Carved, x: number, y: number, len: number, color: string, rows = 3, thick = 0.0034) {
  for (const sx of [-1, 1]) for (let i = 0; i < rows; i++) {
    const k = i - (rows - 1) / 2;
    const fall = -k * 0.2 + 0.05;
    const [, , z] = at(species, sx * x, y - k * 0.014);
    fine(box, color, [sx * (x + Math.cos(fall) * len * 0.47), y - k * 0.014 + Math.sin(fall) * len * 0.5, z + 0.004 - len * 0.12], [len, thick, thick], [0, sx * 0.26, sx * fall]);
    fine(dot, "#4d3a33", [sx * x * 0.9, y - k * 0.013, at(species, sx * x * 0.9, y - k * 0.013)[2] + 0.001], [0.0036, 0.0036, 0.0026]);
  }
}
/** Raya de pelo tumbada sobre la piel. */
function stripe(add: Add, species: Carved, color: string, x: number, y: number, len: number, wide: number, roll: number) {
  const [spot, turn] = onSkin(species, x, y, -0.001, roll);
  add(dot, color, spot, [len, wide, 0.006], turn);
}
/** Dos palas de roedor. */
function teeth(fine: Add, species: Carved, y: number, w: number, h: number, color: string) {
  const [, , z] = at(species, 0, y + h * 0.5);
  for (const sx of [-1, 1]) { fine(box, color, [sx * w * 0.54, y, z - 0.008], [w, h, 0.012], [0.12, 0, 0]); fine(dot, color, [sx * w * 0.54, y - h * 0.5, z - 0.009], [w * 0.5, 0.008, 0.006]); }
}

function head(add: Add, l: RabbitLook) {
  const { skull } = anatomy(l);
  add(round, l.fur, [0, skull.y, skull.z], skull.r);
}

const FACES: Record<Exclude<Species, "rabbit">, (add: Add, fine: Add, l: RabbitLook) => void> = {
  mouse(add, fine, l) {
    add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
    crest(add, l.fur, 0.872, [[0, 0.05, 0.075, 0.5], [-0.024, 0.03, 0.06, 0.4], [0.024, 0.03, 0.06, 0.4]]);
    nose(fine, "mouse", 0.622, 0.022, 0.017, "#d9707f");
    lips(fine, "mouse", 0.578, 0.02);
    teeth(fine, "mouse", 0.562, 0.018, 0.026, "#fffdf6");
    whiskers(fine, "mouse", 0.06, 0.61, 0.13, "#c9a888");
  },
  // Culpeo: mejillas en rombo, copete entrecano y hocico fino.
  fox(add, fine, l) {
    add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
    tufts(add, l.light, [[0.196, 0.6, 0.02, 0.12, 0.05, 2.0], [0.178, 0.566, 0.03, 0.1, 0.045, 2.35]]);
    tufts(add, l.fur, [[0.206, 0.638, -0.01, 0.12, 0.052, 1.75], [0.2, 0.68, -0.045, 0.09, 0.045, 1.5]]);
    crest(add, l.native?.coat ?? l.fur, 0.862, [[0, 0.05, 0.08, 0.45], [-0.028, 0.03, 0.065, 0.35], [0.028, 0.03, 0.065, 0.35]]);
    nose(fine, "fox", 0.614, 0.024, 0.018, "#2b2024");
    lips(fine, "fox", 0.585, 0.017, "#4a3330");
    whiskers(fine, "fox", 0.044, 0.6, 0.08, "#8d6a58", 2, 0.0022);
  },
  vizcacha(add, fine, l) {
    add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
    tufts(add, l.fur, [[0.212, 0.585, 0.02, 0.08, 0.045, 2.2], [0.218, 0.625, -0.005, 0.07, 0.042, 1.8]]);
    crest(add, l.mark, 0.87, [[0, 0.06, 0.07, 0.4], [-0.025, 0.035, 0.06, 0.3], [0.025, 0.035, 0.06, 0.3]]);
    nose(fine, "vizcacha", 0.628, 0.022, 0.015, "#a8625f");
    lips(fine, "vizcacha", 0.585, 0.022);
    teeth(fine, "vizcacha", 0.566, 0.017, 0.022, "#fff6df");
    // Los bigotes negros y larguísimos son su sello.
    whiskers(fine, "vizcacha", 0.072, 0.608, 0.2, "#7a6655", 3, 0.0022);
  },
  chinchilla(add, fine, l) {
    add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
    tufts(add, l.fur, [[0.216, 0.59, 0.015, 0.085, 0.055, 2.2], [0.222, 0.632, -0.01, 0.08, 0.052, 1.8], [0.2, 0.55, 0.02, 0.07, 0.05, 2.6]]);
    crest(add, l.fur, 0.872, [[0, 0.05, 0.075, 0.45], [-0.028, 0.03, 0.065, 0.35], [0.028, 0.03, 0.065, 0.35]]);
    nose(fine, "chinchilla", 0.628, 0.018, 0.013, "#d98a96");
    lips(fine, "chinchilla", 0.588, 0.018);
    whiskers(fine, "chinchilla", 0.062, 0.612, 0.2, "#efeae4", 4, 0.003);
  },
  // Mara patagónica: cara larga de liebre con piernas de ciervo.
  mara(add, fine, l) {
    add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
    crest(add, l.mark, 0.866, [[0, 0.03, 0.075, 0.25], [-0.022, 0.01, 0.065, 0.15], [0.022, 0.01, 0.065, 0.15]]);
    tufts(add, l.native?.coat ?? l.fur, [[0.172, 0.59, 0.01, 0.075, 0.042, 2.3]]);
    nose(fine, "mara", 0.622, 0.026, 0.016, "#4a3733");
    for (const sx of [-1, 1]) stripe(fine, "mara", "#4a3733", sx * 0.032, 0.624, 0.014, 0.005, sx * 0.5);
    lips(fine, "mara", 0.578, 0.022);
    whiskers(fine, "mara", 0.058, 0.6, 0.1, "#8d7463", 3, 0.0024);
  },
  // Lobo marino: hocico romo, nariz ancha y melena.
  otaria(add, fine, l) {
    add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
    const mane: Tuft[] = [];
    for (let i = 0; i < 7; i++) { const a = -0.55 + i * 0.36; mane.push([Math.cos(a) * 0.178, 0.66 + Math.sin(a) * 0.178, -0.055, 0.105, 0.062, Math.PI / 2 - a + 0.35]); }
    if (l.eyes !== "lashes") add(round, l.mark, [0, 0.652, -0.062], [0.192, 0.18, 0.15]);
    if (l.eyes !== "lashes") { tufts(add, l.mark, mane); tufts(add, l.fur, mane.map(([x, y, z, len, wide, fall]): Tuft => [x * 0.95, y - 0.012, z + 0.045, len * 0.85, wide, fall + 0.2])); }
    nose(fine, "otaria", 0.655, 0.04, 0.02, "#2b2221");
    lips(fine, "otaria", 0.592, 0.032);
    whiskers(fine, "otaria", 0.075, 0.612, 0.13, "#f6ead2", 4, 0.004);
  },
  // Lobo fino austral: hocico en punta y bigotes blancos muy largos.
  austral(add, fine, l) {
    add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
    crest(add, l.mark, 0.848, [[0, 0.05, 0.065, 0.3], [-0.03, 0.03, 0.055, 0.2], [0.03, 0.03, 0.055, 0.2]]);
    tufts(add, l.mark, [[0.17, 0.555, -0.03, 0.1, 0.06, 2.5], [0.188, 0.6, -0.05, 0.09, 0.055, 2.1]]);
    nose(fine, "austral", 0.636, 0.026, 0.018, "#221c1c");
    lips(fine, "austral", 0.602, 0.02);
    whiskers(fine, "austral", 0.046, 0.614, 0.17, "#fbf4e4", 4, 0.0036);
  },
  // Lechuza blanca: corazón de plumas, pico hacia abajo y nuca con motas.
  owl(add, fine, l) {
    add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
    for (let i = 0; i < 34; i++) {
      // Ribete de plumitas: se busca el borde del corazón en cada dirección.
      const a = (i / 34) * Math.PI * 2;
      let r = 0.03;
      while (r < 0.2 && owlHeart(Math.sin(a) * r, 0.672 + Math.cos(a) * r) < 1) r += 0.004;
      const [x, y] = [Math.sin(a) * r, 0.672 + Math.cos(a) * r];
      const [spot, turn] = onSkin("owl", x, y, 0, -a);
      fine(dot, i % 2 ? "#c08a48" : "#a8733a", spot, [0.0125, 0.02, 0.008], turn);
    }
    const [, , z] = at("owl", 0, 0.65);
    fine(spike, "#ecc9b0", [0, 0.628, z + 0.008], [0.017, 0.07, 0.018], [Math.PI + 0.22, 0, 0]);
    fine(dot, "#c79a80", [0, 0.6, z + 0.004], [0.008, 0.014, 0.008]);
    for (const [x, y, zz] of [[0.1, 0.82, -0.09], [0.04, 0.86, -0.05], [0.15, 0.76, -0.08], [0.19, 0.69, -0.07], [0.07, 0.79, -0.15], [0.12, 0.7, -0.155], [0.03, 0.72, -0.19], [0.16, 0.62, -0.12], [0.06, 0.63, -0.18]]) for (const sx of [-1, 1]) {
      add(dot, "#8f8a92", [sx * x, y, zz], [0.012, 0.016, 0.012]);
      add(dot, "#ffffff", [sx * x, y - 0.014, zz - 0.002], [0.007, 0.007, 0.01]);
    }
  },
  // Monito del monte: ojos enormes con anteojos y naricilla rosada.
  monito(add, fine, l) {
    add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
    crest(add, l.native?.coat ?? l.fur, 0.852, [[0, 0.05, 0.07, 0.45], [-0.025, 0.03, 0.06, 0.35], [0.025, 0.03, 0.06, 0.35]]);
    tufts(add, l.light, [[0.182, 0.59, 0.02, 0.07, 0.045, 2.2]]);
    nose(fine, "monito", 0.614, 0.02, 0.016, "#d98488");
    lips(fine, "monito", 0.584, 0.016);
    whiskers(fine, "monito", 0.045, 0.6, 0.12, "#8d7463", 3, 0.0024);
  },
  // Quiltro: un poco de cada perro del barrio. Cejas, barba y flequillo sin peinar.
  dog(add, fine, l) {
    add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
    crest(add, l.marking === "blaze" ? l.light : l.fur, 0.862, [[0, 0.07, 0.085, 0.75], [-0.034, 0.05, 0.075, 0.5], [0.03, 0.05, 0.08, 0.35], [0.01, 0.02, 0.07, 0.1]]);
    tufts(add, l.light, [[0.075, 0.552, 0.11, 0.06, 0.036, 2.9], [0.035, 0.545, 0.16, 0.055, 0.03, 3.05]]);
    tufts(add, l.fur, [[0.19, 0.57, 0.01, 0.075, 0.046, 2.4], [0.2, 0.61, -0.02, 0.07, 0.045, 2.0]]);
    nose(fine, "dog", 0.636, 0.033, 0.023, "#2a2022");
    lips(fine, "dog", 0.588, 0.026, "#4a3330");
    whiskers(fine, "dog", 0.06, 0.6, 0.05, "#6b5548", 2, 0.003);
  },
  // Gato colocolo: dos rayas en la mejilla, frente rayada y melena corta en la quijada.
  cat(add, fine, l) {
    add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
    const line = l.native ? l.mark : l.marking === "none" ? l.fur : l.mark;
    for (const sx of [-1, 1]) {
      stripe(add, "cat", line, sx * 0.155, 0.655, 0.036, 0.0075, -sx * 0.32);
      stripe(add, "cat", line, sx * 0.158, 0.612, 0.038, 0.0075, -sx * 0.18);
      stripe(add, "cat", line, sx * 0.03, 0.775, 0.026, 0.0065, Math.PI / 2 - sx * 0.12);
      stripe(add, "cat", line, sx * 0.075, 0.768, 0.02, 0.006, Math.PI / 2 - sx * 0.3);
      stripe(add, "cat", line, sx * 0.05, 0.655, 0.016, 0.0045, sx * 1.15);
      for (const [x, y, z] of [[0.17, 0.77, 0.0], [0.196, 0.71, -0.03], [0.1, 0.83, -0.02], [0.14, 0.79, -0.08], [0.06, 0.82, -0.09]]) if (l.native || l.marking === "spots") add(dot, line, [sx * x, y, z], [0.015, 0.012, 0.017]);
    }
    tufts(add, l.light, [[0.186, 0.572, 0.02, 0.085, 0.046, 2.35]]);
    tufts(add, l.fur, [[0.206, 0.608, -0.005, 0.085, 0.046, 2.0]]);
    nose(fine, "cat", 0.634, 0.02, 0.014, "#d9808a");
    lips(fine, "cat", 0.592, 0.022);
    whiskers(fine, "cat", 0.062, 0.608, 0.17, "#fffaf0", 3, 0.0036);
  },
  bear(add, fine, l) {
    head(add, l);
    add(round, l.light, [0, 0.603, 0.165], [0.106, 0.08, 0.094]);
    fine(dot, "#3a2620", [0, 0.648, 0.248], [0.04, 0.026, 0.02]);
    fine(dot, "#ffffff", [0.011, 0.658, 0.264], [0.009, 0.005, 0.004]);
    fine(box, "#5b3f33", [0, 0.606, 0.257], [0.006, 0.05, 0.006], [0.1, 0, 0]);
    fine(smile, "#5b3f33", [0, 0.588, 0.248], [0.026, 0.018, 0.02], [0, 0, Math.PI]);
  },
  koala(add, fine, l) {
    add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
    // La gran nariz ovalada es lo que lo delata.
    const [, , z] = at("koala", 0, 0.645);
    add(sphere, "#35302f", [0, 0.648, z - 0.006], [0.043, 0.066, 0.034]);
    fine(dot, "#8a8280", [0.012, 0.682, z + 0.02], [0.012, 0.018, 0.006], [-0.4, 0, 0]);
    lips(fine, "koala", 0.572, 0.02);
    tufts(add, l.fur, [[0.206, 0.585, 0.01, 0.075, 0.05, 2.2]]);
  },
  // Coipo: hocico blanco, bigotes de escobilla y dientes naranjos.
  beaver(add, fine, l) {
    add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
    tufts(add, l.native?.coat ?? l.mark, [[0.21, 0.6, 0.0, 0.085, 0.05, 2.1], [0.212, 0.645, -0.03, 0.08, 0.05, 1.8]]);
    tufts(add, l.fur, [[0.19, 0.56, 0.02, 0.08, 0.05, 2.5]]);
    crest(add, l.fur, 0.862, [[0, 0.05, 0.07, 0.35], [-0.03, 0.03, 0.06, 0.25], [0.03, 0.03, 0.06, 0.25]]);
    nose(fine, "beaver", 0.642, 0.032, 0.019, "#33241f");
    lips(fine, "beaver", 0.582, 0.026);
    teeth(fine, "beaver", 0.55, 0.024, 0.04, "#ee8b2c");
    whiskers(fine, "beaver", 0.08, 0.604, 0.15, "#fffaf0", 4, 0.0036);
  },
  goat(add, fine, l) {
    head(add, l);
    if (l.marking === "blaze") add(round, l.light, [0, 0.73, 0.08], [0.045, 0.12, 0.122]);
    snout(add, fine, { w: 0.088, h: 0.074, len: 0.17, y: 0.616, z: 0.19, drop: 0.3, top: l.fur, under: l.light, nose: [0.03, 0.017], noseColor: "#5a3f3a" });
    // Barba y cuernos curvados hacia atrás.
    add(spike, l.light, [0, 0.475, 0.2], [0.042, 0.15, 0.036], [Math.PI - 0.15, 0, 0]);
    for (const sx of [-1, 1]) {
      add(muzzle, "#b7a283", [sx * 0.075, 0.875, -0.02], [0.036, 0.13, 0.036], [-0.35, 0, -sx * 0.2]);
      add(muzzle, "#a08a6c", [sx * 0.098, 0.975, -0.09], [0.024, 0.12, 0.024], [-1, 0, -sx * 0.25]);
      add(spike, "#8a7559", [sx * 0.118, 1.02, -0.18], [0.015, 0.11, 0.015], [-1.7, 0, -sx * 0.2]);
    }
  },
  monkey(add, fine, l) {
    head(add, l);
    // Careta clara y gorro oscuro: lo que da nombre al capuchino.
    for (const sx of [-1, 1]) add(round, l.light, [sx * MASK.x, MASK.y, MASK.z], MASK.r);
    add(round, l.light, [0, 0.602, 0.122], [0.106, 0.074, 0.104]);
    add(round, l.mark, [0, 0.79, -0.012], [0.19, 0.1, 0.172]);
    // Pico de pelo en la frente, copete despeinado y patillas.
    add(spike, l.mark, [0, 0.752, 0.176], [0.05, 0.075, 0.024], [Math.PI - 0.42, 0, 0]);
    for (const [x, z, tilt] of [[0, 0.05, 0.25], [-0.055, 0.02, 0.1], [0.055, 0.02, 0.1], [0, -0.03, -0.3]]) add(spike, l.mark, [x, 0.905, z], [0.038, 0.09, 0.036], [tilt, 0, -x * 6]);
    for (const sx of [-1, 1]) {
      add(spike, l.fur, [sx * 0.185, 0.592, 0.075], [0.046, 0.1, 0.05], [0.15, 0, -sx * 2.35]);
      fine(dot, "#4a332b", [sx * 0.017, 0.63, 0.2235], [0.0085, 0.006, 0.006]);
      fine(dot, l.mark, [sx * MASK.x, 0.748, skinAt(l, MASK.x, 0.748)], [0.03, 0.008, 0.008], [0, sx * 0.4, -sx * 0.16]);
    }
    fine(dot, "#8a5f4c", [0, 0.643, 0.222], [0.03, 0.015, 0.013]);
  },
  sheep(add, fine, l) {
    // Cara lisa y clara asomando entre rizos.
    add(round, l.light, [0, 0.655, 0.012], [0.196, 0.19, 0.192]);
    snout(add, fine, { w: 0.092, h: 0.066, len: 0.13, y: 0.61, z: 0.18, drop: 0.24, top: l.light, under: l.light, nose: [0.026, 0.015], noseColor: "#c0808a" });
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      add(sphere, i % 2 ? l.fur : l.mark, [Math.sin(a) * 0.19, 0.69 + Math.cos(a) * 0.17, -0.045], [0.085, 0.085, 0.1]);
    }
    for (const [x, y, z, r] of [[0, 0.86, 0.06, 0.082], [-0.09, 0.845, 0.045, 0.072], [0.09, 0.845, 0.045, 0.072], [0, 0.88, -0.05, 0.1], [0, 0.72, -0.15, 0.15]]) add(sphere, l.fur, [x, y, z], [r, r, r]);
  },
  gorilla(add, fine, l) {
    head(add, l);
    // Cresta alta, ceño marcado y careta de cuero.
    add(round, l.fur, [0, 0.83, -0.05], [0.135, 0.12, 0.155]);
    add(round, l.light, [0, 0.675, 0.09], [0.158, 0.1, 0.112]);
    add(round, l.light, [0, 0.592, 0.128], [0.142, 0.086, 0.118]);
    add(capsule, l.mark, [0, 0.755, 0.168], [0.034, 0.082, 0.04], [0, 0, Math.PI / 2]);
    for (const sx of [-1, 1]) { fine(dot, "#2a2224", [sx * 0.026, 0.632, 0.236], [0.017, 0.012, 0.01]); add(spike, l.fur, [sx * 0.19, 0.6, 0.03], [0.06, 0.13, 0.07], [0.1, 0, -sx * 2.5]); }
    add(sphere, l.light, [0, 0.642, 0.212], [0.05, 0.028, 0.03]);
  },
  komodo(add, fine, l) {
    head(add, l);
    // Cabeza larga y plana, con el morro romo y pliegues en el cuello.
    add(round, l.fur, [0, 0.636, 0.13], [0.148, 0.09, 0.17]);
    add(round, l.fur, [0, 0.626, 0.235], [0.112, 0.064, 0.115]);
    add(round, l.light, [0, 0.592, 0.17], [0.13, 0.05, 0.165]);
    for (const [y, r] of [[0.515, 0.17], [0.482, 0.186]] as const) add(ring, l.mark, [0, y, 0.02], [r, r * 0.92, 0.1], [Math.PI / 2, 0, 0]);
    for (const sx of [-1, 1]) {
      add(sphere, l.fur, [sx * 0.125, 0.745, 0.075], [0.052, 0.045, 0.06]);
      fine(dot, DARK, [sx * 0.045, 0.66, 0.332], [0.009, 0.007, 0.007]);
      fine(box, "#4b4a38", [sx * 0.098, 0.603, 0.24], [0.006, 0.006, 0.17], [0, sx * -0.42, 0]);
    }
    // Escamas grandes en la frente y las sienes.
    for (const [x, y, z, s] of [[0, 0.806, 0.03, 0.026], [0.055, 0.79, 0.07, 0.02], [-0.06, 0.787, 0.06, 0.022], [0.03, 0.765, 0.135, 0.016], [-0.028, 0.745, 0.17, 0.014], [0.1, 0.77, -0.02, 0.024], [-0.1, 0.77, -0.03, 0.02], [0.165, 0.67, 0.05, 0.02], [-0.165, 0.665, 0.06, 0.018]]) add(dot, l.mark, [x, y, z], [s, s * 0.55, s]);
  },
};

export function addAnimalFace(add: Add, fine: Add, l: RabbitLook) {
  FACES[l.species as Exclude<Species, "rabbit">](add, fine, l);
}

/** Oreja de cada especie, con el nacimiento en el origen. `side` es -1 o 1. */
export function animalEar(l: RabbitLook, side: number, at: (geometry: THREE.BufferGeometry, color: string, pos: V3, scale: V3, rot?: V3) => THREE.BufferGeometry): THREE.BufferGeometry {
  const pointed = (w: number, h: number, inner: string, tip: string | null, x = 0.045) => {
    const tilt: V3 = [0.05, side * -0.28, -side * 0.22];
    const list = [
      at(ear3, l.fur, [side * x, h * 0.36, 0], [w, h, 0.056], tilt),
      at(ear3, inner, [side * x, h * 0.3, 0.026], [w * 0.62, h * 0.7, 0.038], tilt),
    ];
    if (tip) list.push(at(ear3, tip, [side * (x + h * 0.068), h * 0.67, 0.002], [w * 0.42, h * 0.42, 0.03], tilt));
    return merge(list);
  };
  switch (l.species) {
    case "fox": return pointed(0.104, 0.26, l.light, l.native ? null : l.mark);
    // Vizcacha: largas y de punta redonda, ribeteadas de pelo claro.
    case "vizcacha": return merge([
      at(capsule, l.fur, [side * 0.052, 0.125, 0], [0.05, 0.072, 0.024], [0.05, side * -0.25, side * -0.26]),
      at(capsule, "#c99286", [side * 0.052, 0.122, 0.016], [0.031, 0.054, 0.014], [0.05, side * -0.25, side * -0.26]),
      at(sphere, l.mark, [side * 0.084, 0.244, -0.002], [0.04, 0.034, 0.024], [0.05, side * -0.25, side * -0.26]),
    ]);
    case "chinchilla": return merge([
      at(round, l.fur, [side * 0.08, 0.075, -0.004], [0.094, 0.118, 0.026], [0.04, side * -0.3, side * -0.3]),
      at(round, "#e3a9ae", [side * 0.08, 0.072, 0.014], [0.07, 0.092, 0.018], [0.04, side * -0.3, side * -0.3]),
      ...[0, 1, 2].map((i) => at(spike, l.light, [side * (0.04 + i * 0.014), 0.012, 0.03], [0.014, 0.06, 0.01], [0.1, 0, side * (0.1 - i * 0.25)])),
    ]);
    case "mara": return merge([
      at(capsule, l.fur, [side * 0.05, 0.105, 0], [0.056, 0.082, 0.026], [0.05, side * -0.35, side * -0.24]),
      at(capsule, "#dba793", [side * 0.05, 0.1, 0.017], [0.035, 0.062, 0.015], [0.05, side * -0.35, side * -0.24]),
      at(sphere, l.mark, [side * 0.088, 0.226, -0.002], [0.034, 0.03, 0.022], [0.05, side * -0.35, side * -0.24]),
      ...[0, 1, 2].map((i) => at(spike, l.light, [side * (0.022 + i * 0.014), 0.02, 0.026], [0.012, 0.07, 0.01], [0.1, 0, side * (0.15 - i * 0.2)])),
    ]);
    // Los lobos marinos sí tienen orejas: chiquitas, enrolladas y hacia abajo.
    case "otaria": case "austral": return merge([
      at(ear3, l.mark, [side * 0.112, -0.022, 0], l.species === "austral" ? [0.02, 0.085, 0.018] : [0.02, 0.06, 0.018], [0.2, 0, side * -2.25]),
    ]);
    case "owl": return at(dot, l.fur, [0, -0.1, -0.04], [0.01, 0.01, 0.01]);
    case "monito": return merge([
      at(round, l.fur, [side * 0.085, 0.036, -0.004], [0.068, 0.076, 0.024], [0.04, side * -0.3, side * -0.4]),
      at(round, "#e0aaa0", [side * 0.085, 0.034, 0.012], [0.048, 0.056, 0.016], [0.04, side * -0.3, side * -0.4]),
    ]);
    case "cat": return pointed(0.094, 0.165, PINK, l.marking === "none" && !l.native ? null : l.mark, 0.055);
    // Quiltro: una oreja tiesa y la otra a medio doblar.
    case "dog": return side < 0
      ? merge([at(ear3, l.mark, [side * 0.045, 0.075, 0], [0.074, 0.2, 0.036], [0.08, side * -0.3, side * -0.25]), at(ear3, PINK, [side * 0.045, 0.062, 0.018], [0.044, 0.135, 0.022], [0.08, side * -0.3, side * -0.25])])
      : merge([
        at(capsule, l.mark, [side * 0.05, 0.03, 0], [0.066, 0.034, 0.034], [0.1, side * -0.2, side * -0.35]),
        at(ear3, l.mark, [side * 0.115, 0.03, 0.028], [0.066, 0.13, 0.026], [0.25, side * -0.2, side * 2.65]),
      ]);
    case "bear": return merge([at(sphere, l.fur, [side * 0.075, 0.03, -0.01], [0.072, 0.07, 0.042]), at(sphere, l.light, [side * 0.077, 0.028, 0.018], [0.042, 0.04, 0.024])]);
    case "beaver": return merge([at(sphere, l.fur, [side * 0.085, -0.002, -0.01], [0.044, 0.044, 0.026]), at(sphere, l.mark, [side * 0.087, -0.003, 0.008], [0.027, 0.027, 0.016])]);
    case "koala": return merge([
      at(sphere, l.fur, [side * 0.15, 0.01, -0.01], [0.125, 0.118, 0.05]),
      at(sphere, l.light, [side * 0.155, 0.0, 0.026], [0.084, 0.078, 0.032]),
      ...[[0.21, -0.07], [0.235, -0.02], [0.17, -0.095]].map(([x, y]) => at(sphere, l.light, [side * x, y, 0.012], [0.036, 0.034, 0.028])),
    ]);
    case "sheep": return merge([
      at(sphere, l.light, [side * 0.18, -0.03, -0.01], [0.1, 0.042, 0.032], [0, 0, side * -0.5]),
      at(sphere, PINK, [side * 0.19, -0.036, 0.016], [0.062, 0.024, 0.02], [0, 0, side * -0.5]),
    ]);
    case "gorilla": return merge([at(sphere, l.light, [side * 0.142, 0.01, -0.01], [0.045, 0.055, 0.028]), at(sphere, l.mark, [side * 0.146, 0.008, 0.012], [0.024, 0.032, 0.016])]);
    case "goat": return merge([
      at(sphere, l.fur, [side * 0.185, -0.022, -0.02], [0.115, 0.047, 0.034], [0, 0, side * -0.35]),
      at(sphere, PINK, [side * 0.2, -0.028, 0.008], [0.076, 0.028, 0.022], [0, 0, side * -0.35]),
    ]);
    case "monkey": return merge([at(sphere, l.fur, [side * 0.155, 0.01, 0], [0.078, 0.082, 0.036]), at(sphere, l.light, [side * 0.168, 0.007, 0.02], [0.05, 0.055, 0.024])]);
    case "mouse": return merge([
      at(sphere, l.fur, [side * 0.105, 0.02, 0], [0.115, 0.115, 0.038], [0, side * -0.3, 0]),
      at(sphere, PINK, [side * 0.105, 0.02, 0.022], [0.075, 0.075, 0.024], [0, side * -0.3, 0]),
    ]);
    // El dragón de Komodo solo tiene un oído discreto detrás del ojo.
    default: return at(dot, l.mark, [side * 0.105, -0.005, 0], [0.016, 0.024, 0.02]);
  }
}

type TailLink = [at: V3, blobs: Array<[geometry: THREE.BufferGeometry, color: string, pos: V3, scale: V3, rot?: V3]>];
/** Cola en tramos encadenados, del nacimiento a la punta. */
export function animalTail(l: RabbitLook): TailLink[] {
  const bushy = (k: number, tip: string): TailLink[] => [
    [[0, 0.15, -0.17], [[sphere, l.fur, [0, 0.02, -0.07], [0.062 * k, 0.062 * k, 0.1]]]],
    [[0, 0.035, -0.13], [[sphere, l.fur, [0, 0.03, -0.08], [0.1 * k, 0.102 * k, 0.125]]]],
    [[0, 0.07, -0.13], [[sphere, l.fur, [0, 0.045, -0.045], [0.106 * k, 0.114 * k, 0.11]], [sphere, tip, [0, 0.12, -0.1], [0.08 * k, 0.108 * k, 0.084]]]],
  ];
  switch (l.species) {
    case "fox": return bushy(l.native ? 1.02 : 1.12, l.native?.tail ?? l.light);
    case "vizcacha": case "chinchilla": {
      // Se levanta y se enrosca hacia atrás, con cresta oscura.
      const k = l.species === "vizcacha" ? 1 : 0.92;
      return [
        [[0, 0.14, -0.17], [[sphere, l.fur, [0, 0.01, -0.07], [0.046 * k, 0.046 * k, 0.09]], [sphere, l.mark, [0, 0.034, -0.075], [0.026 * k, 0.034 * k, 0.085]]]],
        [[0, 0.03, -0.14], [[sphere, l.fur, [0, 0.07, -0.035], [0.056 * k, 0.1, 0.062 * k], [-0.35, 0, 0]], [sphere, l.mark, [0, 0.075, -0.07], [0.034 * k, 0.1, 0.05 * k], [-0.35, 0, 0]]]],
        [[0, 0.155, -0.065], [[sphere, l.mark, [0, 0.045, -0.02], [0.052 * k, 0.082, 0.062 * k], [0.45, 0, 0]], [spike, l.mark, [0, 0.12, 0.02], [0.036, 0.11, 0.036], [0.75, 0, 0]]]],
      ];
    }
    case "mara": return [[[0, 0.15, -0.19], [[sphere, l.light, [0, 0, -0.012], [0.085, 0.05, 0.05]], [capsule, l.native?.tail ?? l.mark, [0, 0.03, -0.04], [0.016, 0.018, 0.016], [-1, 0, 0]]]]];
    case "otaria": case "austral": return [[[0, 0.12, -0.19], [[muzzle, l.mark, [0, -0.004, -0.04], [0.04, 0.1, 0.022], [-Math.PI / 2, 0, 0]]]]];
    case "owl": return [[[0, 0.15, -0.18], [-2, -1, 0, 1, 2].map((i): TailLink[1][number] => [sphere, i % 2 ? l.light : l.native?.tail ?? l.mark, [i * 0.03, -0.03 - Math.abs(i) * 0.004, -0.055 + Math.abs(i) * 0.008], [0.026, 0.1, 0.014], [0.65, 0, i * 0.12]])]];
    case "monito": return [
      [[0, 0.12, -0.18], [[capsule, l.fur, [0, 0.0, -0.06], [0.04, 0.04, 0.04], [-1.45, 0, 0]]]],
      [[0, 0.01, -0.13], [[capsule, l.fur, [0, 0.05, -0.03], [0.033, 0.045, 0.033], [-0.55, 0, 0]]]],
      [[0, 0.12, -0.07], [[capsule, l.native?.tail ?? l.mark, [0, 0.045, 0.01], [0.024, 0.036, 0.024], [0.3, 0, 0]], [sphere, l.native?.tail ?? l.mark, [0, 0.1, 0.045], [0.022, 0.024, 0.028]]]],
    ];
    case "cat": if (l.native) {
      // Cola gruesa y anillada.
      const band = (y: number, z: number, tilt: number): TailLink[1][number] => [drum, l.mark, [0, y, z], [0.054, 0.02, 0.054], [tilt, 0, 0]];
      return [
        [[0, 0.14, -0.18], [[capsule, l.fur, [0, 0.03, -0.07], [0.046, 0.045, 0.046], [-1.2, 0, 0]], band(0.03, -0.09, -1.2)]],
        [[0, 0.06, -0.14], [[capsule, l.fur, [0, 0.07, -0.02], [0.048, 0.045, 0.048], [-0.3, 0, 0]], band(0.045, -0.012, -0.3), band(0.11, -0.03, -0.3)]],
        [[0, 0.14, -0.04], [[capsule, l.native.tail, [0, 0.055, 0.02], [0.047, 0.035, 0.047], [0.5, 0, 0]]]],
      ];
    }
    return [
      [[0, 0.14, -0.18], [[capsule, l.fur, [0, 0.03, -0.07], [0.03, 0.045, 0.03], [-1.2, 0, 0]]]],
      [[0, 0.06, -0.14], [[capsule, l.fur, [0, 0.07, -0.02], [0.029, 0.045, 0.029], [-0.3, 0, 0]]]],
      [[0, 0.14, -0.04], [[capsule, l.marking === "none" ? l.fur : l.mark, [0, 0.055, 0.02], [0.029, 0.035, 0.029], [0.5, 0, 0]]]],
    ];
    case "dog": return [
      [[0, 0.17, -0.18], [[capsule, l.fur, [0, 0.045, -0.035], [0.034, 0.036, 0.034], [-0.6, 0, 0]]]],
      [[0, 0.09, -0.07], [[sphere, l.mark, [0, 0.035, 0.004], [0.044, 0.062, 0.044], [0.4, 0, 0]], [spike, l.light, [0, 0.09, 0.045], [0.034, 0.09, 0.034], [0.95, 0, 0]]]],
    ];
    // Coipo: larga, redonda y fina. Es lo que lo distingue del castor.
    case "beaver": return [
      [[0, 0.09, -0.17], [[muzzle, l.mark, [0, 0, -0.08], [0.036, 0.19, 0.034], [-Math.PI / 2, 0, 0]]]],
      [[0, 0, -0.165], [[muzzle, l.mark, [0, 0, -0.07], [0.022, 0.17, 0.021], [-Math.PI / 2, 0, 0]]]],
      [[0, 0, -0.145], [[muzzle, l.mark, [0, 0, -0.06], [0.0135, 0.14, 0.013], [-Math.PI / 2, 0, 0]], [dot, l.mark, [0, 0, -0.13], [0.008, 0.008, 0.012]]]],
    ];
    case "komodo": return [
      [[0, 0.15, -0.13], [[sphere, l.fur, [0, -0.01, -0.1], [0.11, 0.095, 0.16]], [dot, l.mark, [0, 0.078, -0.08], [0.03, 0.02, 0.05]]]],
      [[0, -0.02, -0.2], [[sphere, l.fur, [0, -0.01, -0.1], [0.074, 0.064, 0.16]], [dot, l.mark, [0, 0.045, -0.08], [0.024, 0.018, 0.045]]]],
      [[0, -0.01, -0.2], [[muzzle, l.fur, [0, -0.005, -0.09], [0.05, 0.22, 0.045], [-Math.PI / 2, 0, 0]]]],
    ];
    case "goat": return [[[0, 0.19, -0.18], [[spike, l.fur, [0, 0.03, -0.03], [0.04, 0.11, 0.035], [-0.7, 0, 0]]]]];
    case "monkey": return [
      [[0, 0.13, -0.18], [[capsule, l.fur, [0, 0.0, -0.08], [0.024, 0.05, 0.024], [-1.5, 0, 0]]]],
      [[0, 0.01, -0.15], [[capsule, l.fur, [0, 0.07, -0.03], [0.022, 0.05, 0.022], [-0.4, 0, 0]]]],
      [[0, 0.15, -0.06], [[capsule, l.mark, [0, 0.05, 0.035], [0.021, 0.036, 0.021], [0.9, 0, 0]], [sphere, l.mark, [0, 0.085, 0.085], [0.026, 0.026, 0.03]]]],
    ];
    case "sheep": return [[[0, 0.2, -0.2], [[sphere, l.fur, [0, 0, -0.02], [0.075, 0.075, 0.065]]]]];
    case "bear": case "koala": return [[[0, 0.18, -0.19], [[sphere, l.fur, [0, 0, -0.02], [0.055, 0.05, 0.045]]]]];
    default: return [];
  }
}
/** Lengua bífida del dragón de Komodo. */
export function komodoTongue(at: (geometry: THREE.BufferGeometry, color: string, pos: V3, scale: V3, rot?: V3) => THREE.BufferGeometry): THREE.BufferGeometry {
  return merge([at(box, "#e0708a", [0, 0, 0.05], [0.014, 0.005, 0.1]), ...[-1, 1].map((sx) => at(box, "#e0708a", [sx * 0.012, 0, 0.115], [0.007, 0.004, 0.045], [0, sx * 0.45, 0]))]);
}
