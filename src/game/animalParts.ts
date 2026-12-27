import * as THREE from "three";
import { DARK, PINK, type Add, type V3, box, capsule, dot, drum, ear3, merge, muzzle, ring, round, smile, sphere, spike } from "./critterShapes";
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

const RABBIT: Anatomy = { skull: { y: 0.65, z: 0.015, r: [0.232, 0.208, 0.205] }, eye: { x: 0.098, y: 0.67, size: 1 }, mouth: { y: 0.603, z: 0.226, open: 1 }, ears: { y: 0.78, helmet: 0 }, wag: [0, 0] };
export const ANATOMY: Record<Species, Anatomy> = {
  rabbit: RABBIT,
  mouse: { ...RABBIT, mouth: { y: 0.58, z: 0.205, open: 0.8 }, ears: { y: 0.8, helmet: 0.03 } },
  fox: { skull: { y: 0.668, z: -0.005, r: [0.218, 0.182, 0.19] }, eye: { x: 0.098, y: 0.69, size: 1 }, mouth: { y: 0.568, z: 0.27, open: 0.5 }, ears: { y: 0.79, helmet: 0.075 }, wag: [1, 1] },
  wolf: { skull: { y: 0.672, z: -0.005, r: [0.222, 0.188, 0.195] }, eye: { x: 0.1, y: 0.7, size: 0.94 }, mouth: { y: 0.562, z: 0.29, open: 0.45 }, ears: { y: 0.8, helmet: 0.07 }, wag: [0.7, 0.5] },
  dog: { skull: { y: 0.665, z: 0, r: [0.226, 0.2, 0.2] }, eye: { x: 0.1, y: 0.695, size: 1.12 }, mouth: { y: 0.562, z: 0.255, open: 0.55 }, ears: { y: 0.8, helmet: 0.02 }, wag: [2.6, 1.5] },
  cat: { skull: { y: 0.66, z: 0.005, r: [0.24, 0.194, 0.2] }, eye: { x: 0.104, y: 0.68, size: 1.22 }, mouth: { y: 0.578, z: 0.226, open: 0.7 }, ears: { y: 0.79, helmet: 0.06 }, wag: [0.8, 1.2] },
  bear: { skull: { y: 0.665, z: 0, r: [0.252, 0.212, 0.216] }, eye: { x: 0.1, y: 0.7, size: 0.92 }, mouth: { y: 0.558, z: 0.268, open: 0.9 }, ears: { y: 0.82, helmet: 0.02 }, wag: [0, 0] },
  koala: { skull: { y: 0.66, z: 0.005, r: [0.244, 0.206, 0.204] }, eye: { x: 0.112, y: 0.685, size: 0.95 }, mouth: { y: 0.555, z: 0.196, open: 0.8 }, ears: { y: 0.77, helmet: 0.02 }, wag: [0, 0] },
  beaver: { skull: { y: 0.665, z: 0, r: [0.232, 0.2, 0.205] }, eye: { x: 0.1, y: 0.705, size: 0.95 }, mouth: { y: 0.53, z: 0.2, open: 0.6 }, ears: { y: 0.81, helmet: 0.02 }, wag: [0.8, 0.4] },
  komodo: { skull: { y: 0.665, z: -0.02, r: [0.196, 0.148, 0.2] }, eye: { x: 0.142, y: 0.725, size: 0.95 }, mouth: { y: 0.575, z: 0.33, open: 0.6 }, ears: { y: 0.7, helmet: 0 }, wag: [0.55, 0.8] },
  goat: { skull: { y: 0.67, z: -0.005, r: [0.205, 0.196, 0.192] }, eye: { x: 0.112, y: 0.7, size: 0.98 }, mouth: { y: 0.552, z: 0.25, open: 0.6 }, ears: { y: 0.735, helmet: 0 }, wag: [2, 0.7] },
  monkey: { skull: { y: 0.665, z: 0, r: [0.222, 0.206, 0.202] }, eye: { x: 0.078, y: 0.682, size: 1.05 }, mouth: { y: 0.578, z: 0.222, open: 0.9 }, ears: { y: 0.67, helmet: 0 }, wag: [0.9, 1.1] },
  sheep: { skull: { y: 0.66, z: 0, r: [0.2, 0.196, 0.19] }, eye: { x: 0.1, y: 0.685, size: 1 }, mouth: { y: 0.56, z: 0.236, open: 0.6 }, ears: { y: 0.735, helmet: 0 }, wag: [1.6, 0.5] },
  gorilla: { skull: { y: 0.665, z: -0.01, r: [0.232, 0.212, 0.205] }, eye: { x: 0.074, y: 0.69, size: 0.86 }, mouth: { y: 0.565, z: 0.25, open: 0.8 }, ears: { y: 0.67, helmet: 0 }, wag: [0, 0] },
};
export const anatomy = (l: RabbitLook) => ANATOMY[l.species ?? "rabbit"];

const MASK = { x: 0.07, y: 0.69, z: 0.092, r: [0.098, 0.094, 0.124] as V3 };
/** Profundidad de la cara en un punto: los rasgos se apoyan en la piel. */
export function skinAt(l: RabbitLook, x: number, y: number): number {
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

/** Mechones de la mejilla: dan la cara ancha en rombo de zorros y lobos. */
function ruff(add: Add, color: string, y: number, len: number, width: number, z = 0.01) {
  for (const sx of [-1, 1]) add(spike, color, [sx * 0.185, y, z], [width, len, 0.055], [0, 0, -sx * 1.95]);
}

function head(add: Add, l: RabbitLook) {
  const { skull } = anatomy(l);
  add(round, l.fur, [0, skull.y, skull.z], skull.r);
}

const FACES: Record<Exclude<Species, "rabbit">, (add: Add, fine: Add, l: RabbitLook) => void> = {
  mouse(add, fine, l) {
    head(add, l);
    add(muzzle, l.fur, [0, 0.62, 0.2], [0.07, 0.11, 0.056], [Math.PI / 2 + 0.05, 0, 0]);
    add(sphere, l.light, [0, 0.598, 0.195], [0.056, 0.036, 0.056]);
    fine(dot, "#d9707f", [0, 0.63, 0.262], [0.022, 0.017, 0.015]);
    // Dientes rectos de ratón: dos palas bien visibles.
    for (const sx of [-1, 1]) fine(box, "#fffdf6", [sx * 0.0145, 0.572, 0.236], [0.026, 0.05, 0.012], [-0.12, 0, 0]);
    for (const sx of [-1, 1]) for (const dy of [0, -0.022]) fine(box, "#c9a888", [sx * 0.125, 0.608 + dy, 0.216], [0.13, 0.004, 0.004], [0, sx * 0.25, sx * (dy ? -0.12 : 0.06)]);
  },
  fox(add, fine, l) {
    head(add, l);
    ruff(add, l.fur, 0.635, 0.19, 0.085, -0.01);
    ruff(add, l.light, 0.603, 0.17, 0.07, 0.022);
    add(round, l.light, [0, 0.59, 0.045], [0.168, 0.088, 0.142]);
    // Los zorros chilenos llevan la frente entrecana.
    if (l.native) add(round, l.native.coat, [0, 0.765, -0.03], [0.172, 0.098, 0.165]);
    // La máscara naranja baja por el centro hasta el hocico.
    add(round, l.fur, [0, 0.655, 0.09], [0.1, 0.085, 0.112]);
    snout(add, fine, { w: 0.074, h: 0.052, len: 0.17, y: 0.624, z: 0.222, drop: 0.16, top: l.fur, under: l.light, nose: [0.025, 0.019], noseColor: "#2b2024" });
  },
  wolf(add, fine, l) {
    head(add, l);
    ruff(add, l.mark, 0.65, 0.2, 0.09, -0.02);
    ruff(add, l.fur, 0.62, 0.2, 0.085, 0.004);
    ruff(add, l.light, 0.585, 0.15, 0.07, 0.024);
    add(round, l.light, [0, 0.592, 0.045], [0.172, 0.092, 0.145]);
    add(round, l.fur, [0, 0.66, 0.09], [0.112, 0.09, 0.114]);
    // Frente oscura en pico, típica del lobo.
    add(spike, l.mark, [0, 0.79, 0.105], [0.075, 0.2, 0.05], [Math.PI - 0.75, 0, 0]);
    snout(add, fine, { w: 0.088, h: 0.062, len: 0.19, y: 0.628, z: 0.23, drop: 0.12, top: l.fur, under: l.light, nose: [0.032, 0.023], noseColor: "#17181b" });
    add(box, l.mark, [0, 0.672, 0.238], [0.034, 0.012, 0.13], [0.16, 0, 0]);
  },
  dog(add, fine, l) {
    head(add, l);
    if (l.marking === "patch") add(round, l.mark, [0.105, 0.7, 0.07], [0.098, 0.1, 0.128]);
    if (l.marking === "blaze") add(round, l.light, [0, 0.74, 0.085], [0.045, 0.125, 0.12]);
    add(round, l.light, [0, 0.598, 0.09], [0.128, 0.08, 0.125]);
    snout(add, fine, { w: 0.095, h: 0.068, len: 0.13, y: 0.62, z: 0.2, drop: 0.1, top: l.light, under: l.light, nose: [0.037, 0.026], noseColor: "#2a2022" });
  },
  cat(add, fine, l) {
    head(add, l);
    if (l.marking === "mask") add(round, l.light, [0, 0.605, 0.045], [0.165, 0.098, 0.172]);
    if (l.marking === "patch") add(round, l.mark, [-0.1, 0.72, 0.05], [0.118, 0.11, 0.14]);
    if (l.marking === "spots") for (const sx of [-1, 0, 1]) add(capsule, l.mark, [sx * 0.05, 0.815 - Math.abs(sx) * 0.012, 0.118], [0.012, 0.024, 0.014], [-0.75, 0, sx * -0.18]);
    if (l.marking === "spots") for (const sx of [-1, 1]) for (const dy of [0, 0.045]) add(capsule, l.mark, [sx * 0.215, 0.625 + dy, 0.075], [0.01, 0.024, 0.014], [0, 0, Math.PI / 2 + sx * 0.2]);
    for (const sx of [-1, 1]) {
      add(sphere, l.light, [sx * 0.032, 0.605, 0.2], [0.044, 0.033, 0.036]);
      for (const [i, dy] of [0.012, -0.004, -0.02].entries()) fine(box, "#fffaf0", [sx * 0.165, 0.606 + dy * 1.7, 0.186], [0.16, 0.005, 0.005], [0, sx * 0.42, sx * (0.16 - i * 0.16)]);
    }
    if (l.native) {
      // Pómulos claros y motas: así son los gatos de monte.
      for (const sx of [-1, 1]) {
        add(round, l.light, [sx * 0.095, 0.605, 0.1], [0.09, 0.05, 0.1]);
        add(sphere, l.light, [sx * 0.05, 0.745, 0.165], [0.03, 0.02, 0.022]);
        for (const [x, y, z] of [[0.15, 0.775, 0.07], [0.19, 0.72, 0.03], [0.1, 0.835, 0.02]]) add(dot, l.mark, [sx * x, y, z], [0.017, 0.015, 0.02]);
      }
    }
    fine(spike, "#e2808f", [0, 0.63, 0.234], [0.018, 0.02, 0.012], [Math.PI, 0, 0]);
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
    head(add, l);
    add(round, l.light, [0, 0.575, 0.08], [0.135, 0.07, 0.125]);
    // La gran nariz ovalada es lo que lo delata.
    add(sphere, "#35302f", [0, 0.645, 0.203], [0.043, 0.07, 0.036]);
    fine(dot, "#8a8280", [0.012, 0.68, 0.234], [0.012, 0.018, 0.006], [-0.4, 0, 0]);
  },
  beaver(add, fine, l) {
    head(add, l);
    for (const sx of [-1, 1]) add(sphere, l.light, [sx * 0.056, 0.602, 0.158], [0.082, 0.062, 0.074]);
    fine(dot, "#33241f", [0, 0.652, 0.226], [0.042, 0.026, 0.022]);
    for (const sx of [-1, 1]) {
      fine(box, l.native ? "#ef9438" : "#fff3d6", [sx * 0.0185, 0.535, 0.21], [0.034, 0.066, 0.014], [-0.06, 0, 0]);
      for (const [dx, dy] of [[0.075, 0.606], [0.1, 0.596], [0.088, 0.622]]) fine(dot, l.mark, [sx * dx, dy, 0.226 - dx * 0.12], [0.005, 0.005, 0.004]);
    }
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
    case "wolf": return pointed(0.088, 0.215, l.light, l.mark, 0.05);
    case "cat": return pointed(0.094, 0.165, PINK, l.marking === "none" ? null : l.mark, 0.055);
    case "dog": return l.earTips
      // Tiesas y dobladas en la punta, o largas y caídas.
      ? merge([at(ear3, l.mark, [side * 0.05, 0.06, 0], [0.075, 0.15, 0.045], [0.1, 0, -side * 0.2]), at(sphere, l.mark, [side * 0.075, 0.12, 0.035], [0.048, 0.026, 0.05], [0.5, 0, -side * 0.4])])
      : merge([at(capsule, l.mark, [side * 0.135, -0.075, 0.015], [0.062, 0.07, 0.032], [0, side * -0.25, side * 0.3]), at(sphere, l.mark, [side * 0.085, 0.0, 0.005], [0.07, 0.045, 0.045])]);
    case "bear": return merge([at(sphere, l.fur, [side * 0.075, 0.03, -0.01], [0.072, 0.07, 0.042]), at(sphere, l.light, [side * 0.077, 0.028, 0.018], [0.042, 0.04, 0.024])]);
    case "beaver": return merge([at(sphere, l.fur, [side * 0.08, 0.015, -0.01], [0.05, 0.048, 0.03]), at(sphere, l.mark, [side * 0.082, 0.014, 0.01], [0.028, 0.027, 0.018])]);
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
    case "wolf": return bushy(0.84, l.mark);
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
    case "dog": return [[[0, 0.17, -0.18], [[capsule, l.mark, [0, 0.06, -0.035], [0.035, 0.042, 0.035], [-0.5, 0, 0]], [sphere, l.light, [0, 0.135, -0.045], [0.033, 0.04, 0.033]]]]];
    case "beaver": return [[[0, 0.1, -0.18], [
      [sphere, l.mark, [0, 0.005, -0.17], [0.105, 0.024, 0.18]],
      ...[-0.09, -0.15, -0.21, -0.27].map((z): TailLink[1][number] => [box, l.fur, [0, 0.027, z], [0.13, 0.006, 0.008]]),
      ...[-0.04, 0.04].map((x): TailLink[1][number] => [box, l.fur, [x, 0.027, -0.18], [0.008, 0.006, 0.22]]),
    ]]];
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
