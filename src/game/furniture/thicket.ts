import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

type Roll = (n: number) => number;
type Draw = (b: Builder, g: THREE.Object3D, f: FurnitureDef, roll: Roll) => void;
const picker = (roll: Roll) => <T,>(list: readonly T[], n: number): T => list[Math.floor(roll(n) * list.length)];

/** El tronco va aparte del molde: suelto, conserva la veta de la corteza. */
const trunk: Draw = (b, g, f) => { b.taper(g, 0, f.h * 0.18, 0, 0.19, 0.12, f.h * 0.36, "#6b4a33", 8); };
const pine: Draw = (b, g, f, roll) => {
  const pick = picker(roll);
  // Pino alto para el borde del bosque: esbelto o rechoncho, siempre distinto.
  const greens = pick([["#2f5236", "#3b6543", "#4a7a50"], ["#2c4b45", "#386057", "#48766a"], ["#3c5a30", "#4b6e3b", "#5f8748"]], 1);
  const fat = 0.8 + roll(2) * 0.35;
  const tiers = roll(3) < 0.5 ? 4 : 5;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const hh = f.h * (1.36 / tiers);
    const tier = b.taper(g, 0, f.h * (0.2 + t * 0.78) + hh / 2, 0, f.w * fat * (1.5 - t * 1.05), 0.02, hh, greens[i % 3], 9);
    tier.rotation.y = i * 0.5 + f.variant;
  }
};
const undergrowth: Draw = (b, g, f, roll) => {
  const pick = picker(roll);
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
};
const flower: Draw = (b, g, f, roll) => {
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
};
/**
 * Lo que se repite por cientos en cada mapa. Se modelan `takes` ejemplares por
 * color, con ancho `w`, y se estampan girados y a medida: `step` dice cuánto
 * puede estirarse cada uno a lo alto.
 */
export const THICKET: Partial<Record<FurnitureKind, { draw: Draw; loose?: Draw; takes: number; w: number; step: number }>> = {
  pine: { draw: pine, loose: trunk, takes: 6, w: 1.1, step: 0.2 },
  undergrowth: { draw: undergrowth, takes: 9, w: 1.1, step: 0.35 },
  flower: { draw: flower, takes: 6, w: 0.65, step: 0.35 },
};
