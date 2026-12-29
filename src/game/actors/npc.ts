import * as THREE from "three";
import { ANATOMY, addAnimalFace, anatomy, animalEar, animalTail, carved, komodoTongue, skinAt } from "./animalParts";
import {
  DARK, NOSE, PINK, arc, band, belly, bib, box, capsule, colorize, cone, dome, dot, drum, merge, openTorso, piece, piping, ring, round, smile, sphere, spike, toe, torso, transform, ear3,
  type Add, type V3,
} from "./critterShapes";
import { loosen, reach, stretchy } from "./grip";
import { Face, LOOKS } from "./faces";
import { Gaze, Poise, Weight } from "../render/juice";
import { carvedDepth, carvedHead, type Carved } from "../look/sculpt";
import { CREW_LOOKS, OFFICE_CAST, type RabbitLook } from "./rabbitCast";

/** Conejos del juego: un mismo esqueleto, pero cada uno con su aspecto y carácter. */

/** Uniforme según el oficio (tapa la cabeza; el resto lo pone `look`). */
export type RabbitCostume = "campero" | "overol" | "lentes" | "cocinero" | "fundidor" | "rescatista";

export interface RabbitRig {
  root: THREE.Group;
  body: THREE.Group;
  /** Cabeza articulada en el cuello. */
  head: THREE.Object3D;
  tongue: THREE.Object3D | null;
  ears: THREE.Object3D;
  earL: THREE.Object3D;
  earR: THREE.Object3D;
  eyes: THREE.Object3D;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
  footL: THREE.Object3D;
  footR: THREE.Object3D;
  /** Qué ocupa las patas: nada, un objeto en la derecha, algo entre las dos o binoculares. */
  /** Cara pintada (atlas de expresiones), peso y mirada. */
  face: Face; weight: Weight; poise: Poise; gaze: Gaze;
  /** Boca: solo se ve al hablar. */
  mouth: THREE.Mesh;
  /** Cola articulada (zorros), del nacimiento a la punta. */
  tail: THREE.Object3D[];
  fine: THREE.Mesh | null;
  holding: "none" | "right" | "both" | "eyes";
  /** Paso suavizado, fase de la zancada y postura actual de los brazos [x, z] por lado. */
  gait: number;
  phase: number;
  pose: [number, number, number, number];
  look: RabbitLook;
  dispose: () => void;
}

/** Altura de los ojos: eje del parpadeo. */
const EYE_Y = 0.67;
/** Base del cuello: la cabeza conserva su proporción aunque el cuerpo sea alto o ancho. */
const NECK = 0.46;

const SHOULDER = { x: 0.19, y: 0.42, z: 0.02 };

const PAW = new THREE.Vector3(0, -0.185, 0.01), MUNCH = new THREE.Vector3();
/** Postura de reposo del brazo: giro adelante (x) y hacia fuera (z). */
function restArm(holding: RabbitRig["holding"], side: number): [number, number] {
  if (holding === "eyes") return [-2.25, side * -0.35];
  if (holding === "both") return [-1.15, side * -0.5];
  if (holding === "right" && side > 0) return [-1.35, 0.12];
  return [-0.2, side * 0.38];
}

/**
 * Cara. Los conejos llevan la mínima (guijarro, dos ojos y nariz); el resto de
 * especies ponen su hocico y sus rasgos en `animalParts`.
 */
function addFace(add: Add, eye: Add, fine: Add, l: RabbitLook) {
  const { eye: at } = anatomy(l);
  const skin = (x: number, y: number) => skinAt(l, x, y);
  const rabbit = !l.species || l.species === "rabbit";
  if (rabbit) {
    if (carved(l)) {
      add(carvedHead(l), "", [0, 0, 0], [1, 1, 1]);
      // Mofletes con mechones y un copete corto.
      for (const sx of [-1, 1]) for (const [x, y, z, len, fall] of [[0.204, 0.59, 0.01, 0.07, 2.2], [0.212, 0.63, -0.015, 0.06, 1.8]]) add(spike, l.fur, [sx * x, y, z], [0.042, len, 0.026], [0.12, 0, -sx * fall]);
      for (const [x, z, len, tilt] of [[0, 0.055, 0.07, 0.5], [-0.024, 0.035, 0.056, 0.4], [0.024, 0.035, 0.056, 0.4]]) add(spike, l.marking === "blaze" ? l.light : l.marking === "mask" ? l.mark : l.fur, [x, 0.868, z], [len * 0.32, len, len * 0.28], [tilt, 0, -x * 8]);
    } else {
      const { skull } = anatomy(l);
      add(round, l.fur, [0, skull.y, skull.z], skull.r);
    }
    // Hociquito partido: lo justo para que se lea como conejo.
    if (l.outfit !== "sheet") for (const sx of [-1, 1]) add(sphere, l.light, [sx * 0.026, 0.606, skin(0.026, 0.606) - 0.018], [0.034, 0.026, 0.028]);
    if (l.outfit !== "sheet") {
      fine(dot, NOSE, [0, 0.633, skin(0, 0.633) + 0.002], [0.02, 0.014, 0.012]);
      fine(dot, "#ffffff", [0.006, 0.638, skin(0, 0.638) + 0.013], [0.005, 0.003, 0.002]);
      for (const sx of [-1, 1]) for (const dy of [0, -0.016]) fine(box, "#fbf3e6", [sx * 0.112, 0.606 + dy, skin(0.06, 0.606) - 0.006], [0.1, 0.003, 0.003], [0, sx * 0.3, sx * (dy ? -0.14 : 0.04)]);
    }
    // Dientes de conejo: dos palas con la punta redondeada.
    if (l.gear.includes("teeth")) for (const sx of [-1, 1]) {
      fine(box, "#fffdf6", [sx * 0.0115, 0.582, skin(0, 0.59) + 0.004], [0.021, 0.022, 0.009]);
      fine(dot, "#fffdf6", [sx * 0.0115, 0.571, skin(0, 0.59) + 0.004], [0.0105, 0.012, 0.0048]);
    }
  } else if (l.outfit === "sheet") {
    // Bajo la sábana todas las cabezas son iguales: redondas, y con una boquita.
    const { skull } = anatomy(l);
    add(round, l.fur, [0, skull.y, skull.z], skull.r);
    fine(smile, "#8d7f9c", [0, 0.6, skin(0, 0.6) + 0.002], [0.022, 0.016, 0.012], [0, 0, Math.PI]);
  } else addAnimalFace(add, fine, l);
  if (l.marking === "spots" && !l.species) add(sphere, l.mark, [0.1, 0.26, -0.12], [0.1, 0.1, 0.09]);
  // Rubor: apenas un tono más cálido que el pelaje, plano sobre la piel.
  const blush = `#${new THREE.Color(l.fur).lerp(new THREE.Color(PINK), 0.55).getHexString()}`;
  for (const sx of [-1, 1]) {
    if (l.species !== "komodo" && l.species !== "owl" && l.species !== "goat" || l.outfit === "sheet") {
      const cx = sx * 0.148;
      fine(dot, blush, [cx, 0.632, skin(cx, 0.632) - 0.004], [0.033, 0.02, 0.008], [0, sx * 0.72, 0]);
    }
    if (l.gear.includes("freckles")) for (const [fx, fy] of [[0.125, 0.646], [0.152, 0.652], [0.138, 0.63]]) fine(dot, l.mark, [sx * fx, fy, skin(fx, fy) + 0.002], [0.006, 0.006, 0.005]);
    const x = sx * at.x;
    addEye(fine, eye, l, sx, x, at.y, l.species === "komodo" ? 0.112 : skin(x, at.y), at.size);
    if (l.brows !== undefined && l.eyes !== "stern") fine(box, l.mark, [x * 0.98, at.y + 0.064, skin(x, at.y + 0.064) + 0.002], [0.036, 0.008, 0.01], [-0.2, sx * 0.4, sx * l.brows * (l.brows > 0 ? 0.16 : 0.34)]);
  }
}

/** Un ojo. Lo que parpadea va en `eye`, con el origen a la altura de los ojos. */
function addEye(add: Add, eye: Add, l: RabbitLook, sx: number, x: number, y: number, z: number, size: number) {
  const turn = sx * (l.species === "komodo" ? 0.95 : 0.42);
  // Contento: arco hacia arriba. Con sueño: el mismo arco, del revés.
  if (l.eyes === "happy" || l.eyes === "sleepy") {
    const up = l.eyes === "happy";
    add(smile, DARK, [x, y + (up ? -0.01 : 0.012), z + 0.004], [0.03, 0.025, 0.026], [0, turn, up ? 0 : Math.PI]);
    return;
  }
  const big = (l.eyes === "wide" ? 1.22 : 1) * size;
  if (l.species === "komodo") {
    // Ojo dorado con la pupila vertical de los reptiles.
    eye(dot, "#e9b43c", [x, y - EYE_Y, z], [0.03, 0.03, 0.016], [0, turn, 0]);
    eye(dot, DARK, [x + sx * 0.006, y - EYE_Y, z + 0.007], [0.009, 0.024, 0.014], [0, turn, 0]);
    return;
  }
  eye(dot, DARK, [x, y - EYE_Y, z - 0.002], [0.025 * big, 0.034 * big, 0.014], [0, turn, 0]);
  if (l.eyes === "stern") {
    // Párpado recto y ceja caída hacia el centro: serio, no enfadado.
    eye(dot, "#ffffff", [x + 0.007, y - EYE_Y - 0.002, z + 0.012], [0.005, 0.005, 0.004]);
    add(box, l.fur, [x, y + 0.021, z + 0.006], [0.07, 0.026, 0.026], [-0.1, turn, sx * 0.24]);
    add(box, l.mark, [x * 0.97, y + 0.04, z + 0.008], [0.066, 0.014, 0.022], [-0.1, turn, sx * 0.3]);
    return;
  }
  eye(dot, "#ffffff", [x + 0.007, y - EYE_Y + 0.011 * big, z + 0.011], [0.0092 * big, 0.0108 * big, 0.004]);
  eye(dot, "#e8dcd0", [x - 0.006, y - EYE_Y - 0.013 * big, z + 0.01], [0.0044 * big, 0.005 * big, 0.003]);
  if (l.eyes === "sly") add(box, l.fur, [x, y + 0.026, z + 0.004], [0.062, 0.02, 0.026], [-0.15, turn, sx * 0.2]);
  if (l.eyes === "lashes") add(box, DARK, [x + sx * 0.024, y + 0.022, z - 0.002], [0.024, 0.007, 0.008], [0, sx * 0.6, sx * 0.55]);
}

function addGlasses(add: Add, l: RabbitLook) {
  if (l.gear.includes("shades")) {
    const { eye: at } = anatomy(l);
    for (const sx of [-1, 1]) {
      const x = sx * at.x;
      add(box, "#15161b", [x, at.y, skinAt(l, x, at.y) + 0.03], [0.108, 0.066, 0.02], [0, sx * 0.4, sx * -0.08]);
      add(box, "#e0b13c", [x, at.y + 0.036, skinAt(l, x, at.y) + 0.031], [0.112, 0.012, 0.022], [0, sx * 0.4, sx * -0.08]);
      add(box, "#e0b13c", [sx * 0.196, at.y + 0.016, 0.085], [0.01, 0.012, 0.13], [0, sx * -0.3, 0]);
    }
    add(box, "#e0b13c", [0, at.y + 0.02, skinAt(l, 0, at.y) + 0.026], [0.07, 0.012, 0.012]);
  }
  if (!l.gear.includes("glasses")) return;
  const { eye: at } = anatomy(l);
  for (const sx of [-1, 1]) {
    const x = sx * at.x;
    add(ring, "#5a4238", [x, at.y, skinAt(l, x, at.y) + 0.014], [0.049, 0.049, 0.03], [0, sx * 0.4, 0]);
    add(box, "#5a4238", [sx * 0.196, at.y + 0.012, 0.085], [0.009, 0.009, 0.13], [0, sx * -0.3, 0]);
  }
  add(box, "#5a4238", [0, at.y + 0.006, skinAt(l, 0, at.y) + 0.012], [0.1, 0.009, 0.01]);
}

/** Diadema de cartulina: se nota la cinta, las orejas van algo torcidas y así debe ser. */
function addCosplay(add: Add, body: Add, l: RabbitLook) {
  add(arc, "#3b3f45", [0, 0.665, -0.03], [0.221, 0.206, 0.16]);
  for (const sx of [-1, 1]) {
    const crooked = sx > 0 ? 0.16 : 0;
    if (l.cosplay === "fox") {
      add(ear3, "#e2743a", [sx * 0.1, 0.975 - crooked * 0.1, -0.01], [0.075, 0.18, 0.022], [0, 0, sx * -0.2 - crooked]);
      add(ear3, "#fff3e2", [sx * 0.1, 0.955 - crooked * 0.1, 0.012], [0.042, 0.11, 0.014], [0, 0, sx * -0.2 - crooked]);
      add(ear3, "#43302b", [sx * (0.119 + crooked * 0.14), 1.038 - crooked * 0.1, -0.008], [0.028, 0.066, 0.026], [0, 0, sx * -0.2 - crooked]);
    } else {
      add(capsule, "#fffdf6", [sx * 0.075, 1.02 - crooked * 0.08, -0.01], [0.044, 0.068, 0.02], [0, 0, sx * -0.14 - crooked]);
      add(capsule, PINK, [sx * 0.075, 1.015 - crooked * 0.08, 0.008], [0.024, 0.048, 0.012], [0, 0, sx * -0.14 - crooked]);
    }
    add(box, "#f7dc6b", [sx * 0.085, 0.895, 0.02], [0.06, 0.03, 0.02], [0, 0, sx * -0.4]);
  }
  if (l.cosplay === "fox") {
    // Cola de peluche sujeta con un imperdible enorme.
    body(sphere, "#e2743a", [0.04, 0.17, -0.29], [0.075, 0.08, 0.13], [0.5, 0, 0]);
    body(sphere, "#e2743a", [0.06, 0.29, -0.38], [0.085, 0.12, 0.085], [0.2, 0, 0]);
    body(sphere, "#fff3e2", [0.07, 0.4, -0.39], [0.062, 0.08, 0.062]);
    body(box, "#c9d2d8", [0.0, 0.22, -0.228], [0.11, 0.022, 0.018], [0, 0, 0.3]);
    // Mancha de rotulador en la nariz: el detalle que lo vende.
    add(dot, "#33262a", [0, 0.633, 0.264], [0.026, 0.02, 0.016]);
  }
}

/** Punto sobre el torso, mirando hacia fuera: los adornos se posan en la tela sin hundirse. */
function onTorso(size: V3, angle: number, y: number, lift: number, turn = 0): [V3, V3] {
  const h = (y - 0.3) / size[1];
  const r = Math.sqrt(Math.max(0, 1 - h * h));
  const tilt = -Math.atan2(h / size[1], r / size[2]) * Math.cos(angle);
  return [[Math.sin(angle) * (size[0] * r + lift), y, Math.cos(angle) * (size[2] * r + lift)], [tilt, angle, turn]];
}

/** Corbata en tramos cortos que siguen la curva de la barriga. */
function addTie(add: Add, color: string, size: V3, lean = 0, stripe?: string) {
  const [knot, knotTurn] = onTorso(size, 0, 0.432, 0.008);
  add(dot, color, knot, [0.032, 0.024, 0.02], knotTurn);
  const cuts = [0.405, 0.37, 0.335, 0.3, 0.268];
  cuts.forEach((y, i) => {
    const [at, turn] = onTorso(size, i * lean, y, 0.01);
    const wide = 0.036 + i * 0.006;
    add(box, color, at, [wide, 0.04, 0.016], turn);
    if (stripe && i % 2) add(box, stripe, [at[0], at[1], at[2] + 0.004], [wide + 0.002, 0.012, 0.016], [turn[0], turn[1], 0.45]);
  });
  const [tip, tipTurn] = onTorso(size, cuts.length * lean, 0.243, 0.01, Math.PI / 4);
  add(box, color, tip, [0.043, 0.043, 0.014], tipTurn);
}

function addClothes(add: Add, l: RabbitLook) {
  const T: V3 = [0.23, 0.252, 0.215];
  const at: V3 = [0, 0.3, 0];
  switch (l.outfit) {
    case "vest":
      add(openTorso, l.cloth, at, T);
      add(piping, l.trim, at, T);
      for (const sx of [-1, 1]) add(dot, l.trim, [sx * 0.125, 0.27, 0.185], [0.018, 0.018, 0.014]);
      break;
    case "coat":
      add(openTorso, l.cloth, at, [0.238, 0.255, 0.222]);
      add(piping, l.trim, at, [0.238, 0.255, 0.222]);
      add(cone, l.cloth, [0, 0.175, -0.018], [0.245, 0.15, 0.215]);
      for (const y of [0.2, 0.27]) add(dot, l.trim, [0.06, y, 0.212], [0.015, 0.015, 0.012]);
      for (const sx of [-1, 1]) add(box, l.trim, [sx * 0.075, 0.41, 0.165], [0.03, 0.11, 0.02], [-0.55, 0, sx * -0.4]);
      break;
    case "sweater":
      add(torso, l.cloth, at, T);
      add(band, l.trim, [0, 0.3, 0], [0.238, 0.258, 0.223]);
      add(ring, l.trim, [0, 0.475, 0.012], [0.125, 0.115, 0.16], [Math.PI / 2, 0, 0]);
      break;
    case "stripes":
      add(torso, l.cloth, at, T);
      for (const dy of [0.075, 0, -0.075]) add(band, l.trim, [0, 0.3 + dy, 0], [0.237 - Math.abs(dy) * 0.16, 0.2, 0.222 - Math.abs(dy) * 0.16]);
      break;
    case "shirt":
      add(torso, l.cloth, at, T);
      for (const sx of [-1, 1]) add(box, l.cloth, [sx * 0.055, 0.458, 0.165], [0.085, 0.035, 0.03], [0.3, 0, sx * -0.5]);
      break;
    case "dress":
      add(torso, l.cloth, at, T);
      add(cone, l.cloth, [0, 0.2, 0], [0.275, 0.17, 0.26]);
      add(drum, l.trim, [0, 0.122, 0], [0.281, 0.024, 0.266]);
      add(ring, l.trim, [0, 0.468, 0.012], [0.13, 0.12, 0.12], [Math.PI / 2, 0, 0]);
      break;
    case "overalls":
      add(torso, l.trim, at, [0.226, 0.248, 0.211]);
      add(torso, l.cloth, [0, 0.235, 0], [0.24, 0.19, 0.226]);
      add(box, l.cloth, [0, 0.36, 0.178], [0.16, 0.13, 0.05], [-0.4, 0, 0]);
      for (const sx of [-1, 1]) add(dot, "#f7e3a0", [sx * 0.06, 0.4, 0.192], [0.017, 0.017, 0.013]);
      break;
    case "apron":
      add(torso, l.trim, at, [0.226, 0.248, 0.211]);
      add(bib, l.cloth, at, [0.243, 0.262, 0.23]);
      add(band, l.cloth, [0, 0.3, 0], [0.232, 0.25, 0.217]);
      for (const sx of [-1, 1]) add(box, l.cloth, [sx * 0.075, 0.445, 0.142], [0.028, 0.12, 0.014], [-0.75, 0, sx * 0.16]);
      add(box, l.trim, [0, 0.225, 0.229], [0.13, 0.06, 0.012], [0.28, 0, 0]);
      break;
  }
  if (l.outfit === "dress") {
    // Lazo a la cintura.
    add(band, l.trim, [0, 0.262, 0], [0.24, 0.2, 0.224]);
    for (const sx of [-1, 1]) add(dot, l.trim, [sx * 0.036, 0.268, 0.226], [0.036, 0.022, 0.014], [0, 0, sx * 0.35]);
  }
  if (l.outfit === "turnout") {
    // Chaquetón de intervención cerrado: tapeta con broches, reflectantes, bolsillos y cuello alto.
    const dark = "#243d52";
    const trim = l.cloth === "#2f5066" ? dark : "#8f2d24";
    add(COAT, l.cloth, [0, 0.12, 0], [0.246, 0.37, 0.232]);
    for (const y of [0.18, 0.335]) {
      const r = y < 0.2 ? 1.05 : 0.945;
      for (const [dy, h, color, more] of [[0, 0.046, l.trim, 0], [0, 0.02, "#e6edef", 0.004]] as const) add(HOOP, color, [0, y + dy, 0], [0.246 * r + more, h, 0.232 * r + more]);
    }
    add(box, trim, [0, 0.255, 0.224], [0.07, 0.27, 0.026], [-0.12, 0, 0]);
    for (const y of [0.15, 0.255, 0.3]) add(box, "#d8b25a", [0, y, 0.248 - Math.max(0, y - 0.2) * 0.16], [0.05, 0.013, 0.012]);
    for (const sx of [-1, 1]) {
      add(box, trim, [sx * 0.125, 0.252, 0.192], [0.082, 0.06, 0.024], [-0.1, sx * 0.55, 0]);
      add(box, l.cloth, [sx * 0.127, 0.279, 0.198], [0.09, 0.02, 0.026], [-0.1, sx * 0.55, 0]);
    }
    if (!l.gear.includes("scarf")) add(ring, trim, [0, 0.478, 0.008], [0.13, 0.122, 0.26], [Math.PI / 2, 0, 0]);
  }
  if (l.outfit === "sheet") {
    // Sábana hasta el suelo, con el bajo ondulado y un remiendo.
    add(torso, l.cloth, at, [0.232, 0.27, 0.216]);
    add(cone, l.cloth, [0, 0.21, 0], [0.29, 0.3, 0.27]);
    for (let i = 0; i < 11; i++) {
      const a = (i / 11) * Math.PI * 2;
      add(sphere, i % 2 ? l.cloth : l.trim, [Math.sin(a) * 0.268, 0.075, Math.cos(a) * 0.25], [0.074, 0.05, 0.07]);
    }
    const spots: Array<[number, number, number]> = l.trim === "#e3dcf2" ? [[0.75, 0.22, 0.3]] : [[0.6, 0.3, 0], [-0.5, 0.2, 1], [-0.95, 0.35, 2], [1.4, 0.2, 1], [2.3, 0.3, 0], [-2.2, 0.24, 2], [3.1, 0.2, 1], [0.1, 0.17, 2]];
    for (const [a, y, turn] of spots) {
      const [spot, angle] = onTorso([0.262, 0.32, 0.246], a, y, 0.004, turn);
      if (spots.length === 1) add(box, l.mark, spot, [0.07, 0.062, 0.01], angle);
      else for (let k = 0; k < 4; k++) add(dot, k % 2 ? "#fffaf2" : l.mark, [spot[0] + Math.cos(k * 1.57) * 0.017, spot[1] + Math.sin(k * 1.57) * 0.017, spot[2]], [0.014, 0.014, 0.007], angle);
    }
  }
  if (l.outfit === "plumage") {
    // Plumón: lomo dorado con motas grises, pecho blanco con pintas y piernas emplumadas.
    const D: V3 = [0.222, 0.258, 0.208];
    for (let row = 0; row < 5; row++) for (let i = 0; i < 9; i++) {
      const y = 0.45 - row * 0.066;
      const a = Math.PI + (i - 4 + (row % 2) * 0.5) * 0.34;
      const [where, turn] = onTorso(D, a, y, 0.002);
      add(dot, (i + row) % 3 ? l.trim : "#c08f4e", where, [0.034, 0.05, 0.012], turn);
      if ((i + row) % 2) { const [w2, t2] = onTorso(D, a, y - 0.026, 0.012); add(dot, "#8f8a92", w2, [0.01, 0.014, 0.005], t2); }
    }
    for (const [a, y] of [[0.3, 0.38], [-0.34, 0.36], [0.05, 0.33], [0.62, 0.32], [-0.66, 0.3], [0.3, 0.27], [-0.25, 0.26], [0.75, 0.23], [-0.8, 0.22], [0.08, 0.21], [0.46, 0.18], [-0.48, 0.18]]) {
      const [where, turn] = onTorso(D, a, y, 0.001);
      add(dot, "#a8815a", where, [0.008, 0.011, 0.005], turn);
    }
  }
  if (l.outfit === "office") {
    // Camisa de vestir con cuello, cinturón y pantalón de tela.
    add(torso, l.cloth, at, T);
    for (const sx of [-1, 1]) add(box, "#ffffff", [sx * 0.05, 0.462, 0.158], [0.08, 0.04, 0.028], [0.3, 0, sx * -0.55]);
    add(torso, l.pants ?? "#3c4250", [0, 0.2, 0], [0.226, 0.2, 0.212]);
    add(band, "#2a2422", [0, 0.205, 0], [0.236, 0.21, 0.221]);
    add(box, "#d8b25a", [0, 0.212, 0.218], [0.042, 0.034, 0.014]);
    add(box, l.cloth, [-0.1, 0.35, 0.186], [0.06, 0.05, 0.012], [-0.2, -0.45, 0]);
  }
  if (l.outfit === "tropic") {
    // Camisa suelta de hojas, cuello abierto y corbata floja.
    add(torso, l.cloth, at, [0.24, 0.258, 0.225]);
    add(cone, l.cloth, [0, 0.215, 0], [0.24, 0.09, 0.225]);
    add(torso, l.pants ?? "#c9ad7f", [0, 0.17, 0], [0.216, 0.17, 0.202]);
    add(spike, l.light, [0, 0.43, 0.165], [0.05, 0.1, 0.02], [Math.PI - 0.45, 0, 0]);
    for (const sx of [-1, 1]) add(box, l.cloth, [sx * 0.07, 0.458, 0.15], [0.1, 0.035, 0.03], [0.35, 0, sx * -0.62]);
    for (const [a, y, turn] of [[-0.95, 0.38, 0.5], [0.85, 0.33, -0.6], [-0.55, 0.25, -0.4], [0.6, 0.22, 0.7], [1.7, 0.36, 0.3], [-1.8, 0.3, -0.5], [2.6, 0.35, 0.6], [-2.6, 0.26, 0.2]]) {
      for (const fold of [-0.45, 0.45]) {
        const [spot, angle] = onTorso([0.24, 0.258, 0.225], a, y, y < 0.27 ? 0.012 : 0.002, turn + fold);
        add(dot, l.trim, spot, [0.018, 0.044, 0.01], angle);
      }
    }
    addTie(add, l.headColor, [0.24, 0.258, 0.225], 0.02, "#fff0cf");
  }
  if (l.outfit === "jumpsuit") {
    // Mono de trabajo de una pieza: cremallera, bolsillo con nombre y bandas.
    add(torso, l.cloth, at, [0.238, 0.256, 0.222]);
    add(cone, l.cloth, [0, 0.17, 0], [0.232, 0.13, 0.216]);
    add(ring, l.trim, [0, 0.468, 0.012], [0.13, 0.12, 0.17], [Math.PI / 2, 0, 0]);
    add(box, "#e9e4d6", [0, 0.33, 0.219], [0.012, 0.2, 0.012], [-0.05, 0, 0]);
    add(band, l.trim, [0, 0.215, 0], [0.246, 0.2, 0.231]);
    add(box, "#fffaf0", [0.108, 0.365, 0.186], [0.07, 0.036, 0.012], [-0.2, 0.45, 0]);
    add(box, l.trim, [0.108, 0.365, 0.193], [0.045, 0.01, 0.008], [-0.2, 0.45, 0]);
  }
  if (l.outfit === "chef") {
    // Chaquetilla cruzada con dos filas de botones y pañuelo.
    add(torso, l.cloth, at, [0.24, 0.257, 0.226]);
    add(cone, l.cloth, [0, 0.185, 0], [0.245, 0.12, 0.231]);
    for (const sx of [-1, 1]) for (const y of [0.24, 0.3, 0.36]) add(dot, l.trim, [sx * 0.055, y, 0.216], [0.014, 0.014, 0.012]);
    add(ring, l.headColor, [0, 0.462, 0.012], [0.15, 0.138, 0.24], [Math.PI / 2, 0, 0]);
    for (const sx of [-1, 1]) add(dot, l.headColor, [sx * 0.03, 0.42, 0.196], [0.034, 0.022, 0.018], [0, 0, sx * 0.7]);
  }
  if (l.gear.includes("tie")) {
    addTie(add, l.trim, [0.23, 0.252, 0.215]);
  }
  if (l.gear.includes("bowtie")) {
    const c = l.outfit === "coat" ? l.trim : l.headColor;
    for (const sx of [-1, 1]) add(dot, c, [sx * 0.045, 0.446, 0.195], [0.044, 0.032, 0.02], [0, 0, sx * 0.25]);
    add(dot, "#fff4dc", [0, 0.446, 0.206], [0.015, 0.018, 0.015]);
  }
  if (l.gear.includes("scarf")) {
    add(ring, l.headColor, [0, 0.462, 0.015], [0.16, 0.145, 0.2], [Math.PI / 2, 0, 0]);
    add(box, l.headColor, [0.09, 0.36, 0.2], [0.062, 0.17, 0.03], [-0.1, 0, 0.18]);
  }
}

function addGear(add: Add, hand: (side: number) => Add, l: RabbitLook) {
  const has = (g: RabbitLook["gear"][number]) => l.gear.includes(g);
  if (has("badge")) {
    add(box, "#fffaf0", [-0.105, 0.35, 0.195], [0.062, 0.075, 0.014], [-0.2, -0.45, 0]);
    add(box, "#5c9bc4", [-0.108, 0.366, 0.203], [0.045, 0.02, 0.01], [-0.2, -0.45, 0]);
  }
  if (has("satchel")) {
    add(box, "#8a5d38", [-0.16, 0.27, -0.17], [0.18, 0.17, 0.09], [0, 0.4, 0.1]);
    add(box, "#6b4527", [-0.163, 0.325, -0.176], [0.188, 0.07, 0.1], [0, 0.4, 0.1]);
    add(box, "#6b4527", [0.02, 0.37, 0.196], [0.3, 0.03, 0.018], [-0.3, 0, -0.75]);
  }
  if (has("camera")) {
    add(box, "#3b3f45", [0, 0.33, 0.235], [0.13, 0.085, 0.055]);
    add(drum, "#8fb9c9", [0, 0.33, 0.275], [0.032, 0.03, 0.032], [Math.PI / 2, 0, 0]);
    add(box, "#e8743b", [0.04, 0.38, 0.235], [0.03, 0.02, 0.03]);
  }
  // Objetos en la mano derecha: se mueven con ella.
  const right = hand(1);
  const hx = 0.215;
  if (has("mug")) {
    right(drum, "#fff8ea", [hx, 0.45, 0.19], [0.05, 0.085, 0.05]);
    right(drum, "#5b3a24", [hx, 0.494, 0.19], [0.041, 0.005, 0.041]);
    right(ring, "#fff8ea", [hx + 0.06, 0.45, 0.19], [0.026, 0.026, 0.03]);
  }
  if (has("book")) {
    add(box, "#b5483a", [0, 0.36, 0.255], [0.2, 0.15, 0.022], [-0.5, 0, 0]);
    add(box, "#fff8e8", [0, 0.366, 0.268], [0.18, 0.13, 0.02], [-0.5, 0, 0]);
    add(box, "#c9b79a", [0, 0.368, 0.279], [0.01, 0.13, 0.006], [-0.5, 0, 0]);
  }
  if (has("clipboard")) {
    right(box, "#a06f43", [hx - 0.02, 0.4, 0.2], [0.13, 0.17, 0.018], [-0.35, 0.3, 0]);
    right(box, "#fffaf0", [hx - 0.016, 0.396, 0.212], [0.105, 0.135, 0.01], [-0.35, 0.3, 0]);
    right(box, "#9aa0a6", [hx - 0.02, 0.468, 0.185], [0.05, 0.022, 0.03], [-0.35, 0.3, 0]);
  }
  if (has("brush")) {
    right(drum, "#c99a5e", [hx, 0.49, 0.185], [0.012, 0.23, 0.012], [0.2, 0, -0.2]);
    right(dot, "#e2543f", [hx + 0.028, 0.615, 0.21], [0.022, 0.04, 0.022], [0.2, 0, -0.2]);
  }
  if (has("cigarette")) {
    // Se lleva en la pata, casi siempre sin dar caladas.
    right(drum, "#fffaf0", [hx + 0.01, 0.42, 0.215], [0.011, 0.085, 0.011], [1.2, 0, -0.5]);
    right(dot, "#ef7a3a", [hx + 0.03, 0.436, 0.256], [0.013, 0.013, 0.013]);
  }
  if (has("cigar")) {
    right(drum, "#6b4226", [hx + 0.012, 0.42, 0.225], [0.019, 0.13, 0.019], [1.2, 0, -0.5]);
    right(drum, "#e0b13c", [hx - 0.002, 0.412, 0.2], [0.021, 0.018, 0.021], [1.2, 0, -0.5]);
    right(dot, "#ef7a3a", [hx + 0.043, 0.443, 0.285], [0.02, 0.02, 0.02]);
  }
  if (has("chain")) {
    add(ring, "#e0b13c", [0, 0.44, 0.03], [0.15, 0.17, 0.2], [Math.PI / 2 - 0.35, 0, 0]);
    add(drum, "#fbe08a", [0, 0.345, 0.225], [0.042, 0.014, 0.042], [Math.PI / 2 - 0.2, 0, 0]);
  }
  if (has("ladle")) {
    right(drum, "#b9bec2", [hx, 0.5, 0.185], [0.012, 0.25, 0.012], [0.2, 0, -0.15]);
    right(sphere, "#d5d9db", [hx + 0.02, 0.635, 0.22], [0.05, 0.036, 0.05]);
  }
  if (has("drum")) {
    add(drum, l.cloth, [0, 0.27, 0.27], [0.115, 0.12, 0.115]);
    add(drum, "#fff3da", [0, 0.334, 0.27], [0.11, 0.014, 0.11]);
    add(drum, l.trim, [0, 0.215, 0.27], [0.12, 0.018, 0.12]);
    for (const sx of [-1, 1]) hand(sx)(drum, "#c99a5e", [sx * 0.1, 0.4, 0.27], [0.01, 0.17, 0.01], [0.9, 0, sx * 0.6]);
  }
}

function addHeadgear(add: Add, l: RabbitLook) {
  const c = l.headColor;
  switch (l.head) {
    case "bow":
      for (const sx of [-1, 1]) add(sphere, c, [0.02 + sx * 0.075, 0.87, 0.07], [0.075, 0.052, 0.035], [0, 0, sx * 0.35]);
      add(dot, "#fff0dc", [0.02, 0.868, 0.092], [0.025, 0.03, 0.025]);
      break;
    case "flower":
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        add(dot, c, [0.15 + Math.cos(a) * 0.045, 0.81 + Math.sin(a) * 0.045, 0.125], [0.034, 0.034, 0.018]);
      }
      add(dot, "#fff1b8", [0.15, 0.81, 0.138], [0.026, 0.026, 0.018]);
      break;
    case "headphones":
      add(arc, "#3b3f45", [0, 0.68, 0.01], [0.252, 0.25, 0.3]);
      for (const sx of [-1, 1]) add(drum, c, [sx * 0.24, 0.66, 0.01], [0.075, 0.06, 0.075], [0, 0, Math.PI / 2]);
      break;
    case "beret":
      add(sphere, c, [0.05, 0.845, 0.02], [0.185, 0.06, 0.17], [0.12, 0, -0.22]);
      add(dot, c, [0.065, 0.91, 0.02], [0.016, 0.03, 0.016]);
      break;
    case "beanie":
      add(dome, c, [0, 0.755, 0.01], [0.212, 0.17, 0.192], [-0.1, 0, 0]);
      add(ring, "#fff4de", [0, 0.765, 0.012], [0.196, 0.178, 0.16], [Math.PI / 2 - 0.1, 0, 0]);
      add(sphere, "#fff4de", [0, 0.93, -0.01], [0.05, 0.05, 0.05]);
      break;
    case "cap":
      add(dome, c, [0, 0.765, 0.01], [0.212, 0.145, 0.195], [-0.08, 0, 0]);
      add(drum, c, [0, 0.785, 0.2], [0.135, 0.02, 0.105], [0.14, 0, 0]);
      add(dot, "#fff4de", [0, 0.91, 0], [0.02, 0.014, 0.02]);
      break;
    case "pencil":
      add(drum, c, [0.215, 0.74, 0.07], [0.014, 0.2, 0.014], [1.25, 0, 0]);
      add(spike, "#f3dcb8", [0.215, 0.773, 0.178], [0.014, 0.035, 0.014], [1.25, 0, 0]);
      break;
    case "nightcap":
      add(dome, c, [0, 0.76, 0.01], [0.214, 0.15, 0.194]);
      add(spike, c, [0.12, 0.885, -0.03], [0.12, 0.25, 0.12], [-0.25, 0, -1.05]);
      add(ring, "#fff8ea", [0, 0.768, 0.012], [0.198, 0.18, 0.2], [Math.PI / 2, 0, 0]);
      add(sphere, "#fff8ea", [0.24, 0.93, -0.06], [0.045, 0.045, 0.045]);
      break;
    case "explorer":
      add(drum, c, [0, 0.815, 0.015], [0.3, 0.024, 0.28]);
      add(dome, c, [0, 0.82, 0.01], [0.175, 0.13, 0.16]);
      add(drum, "#5e452b", [0, 0.842, 0.01], [0.178, 0.036, 0.163]);
      break;
    case "straw":
      add(drum, c, [0, 0.812, 0.015], [0.33, 0.022, 0.31]);
      add(cone, c, [0, 0.875, 0.01], [0.17, 0.12, 0.158]);
      add(drum, "#c65f3f", [0, 0.845, 0.01], [0.174, 0.035, 0.162]);
      break;
    case "bandana":
      add(dome, c, [0, 0.755, 0.012], [0.216, 0.13, 0.198], [-0.12, 0, 0]);
      for (const sx of [-1, 1]) add(dot, c, [sx * 0.05, 0.77, -0.205], [0.055, 0.03, 0.03], [0, 0, sx * -0.5]);
      for (const [x, y, z] of [[0, 0.84, 0.125], [0.11, 0.825, 0.1], [-0.11, 0.825, 0.1]]) add(dot, "#fff4de", [x, y, z], [0.016, 0.016, 0.016]);
      break;
    case "crown":
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2;
        add(dot, i % 3 === 0 ? c : i % 3 === 1 ? "#fff3c4" : "#7da05a", [Math.cos(a) * 0.185, 0.815, 0.015 + Math.sin(a) * 0.17], [0.04, 0.032, 0.04]);
      }
      break;
    case "leaf":
      add(dot, c, [0.055, 0.905, 0.03], [0.085, 0.016, 0.045], [0, 0.3, 0.4]);
      add(dot, c, [-0.045, 0.9, 0.03], [0.065, 0.014, 0.038], [0, -0.3, -0.5]);
      add(drum, "#5c6b44", [0, 0.875, 0.025], [0.008, 0.05, 0.008]);
      break;
  }
}

const lathe = (points: Array<[number, number]>) => new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), 24);
const COAT = lathe([[0.82, 0], [1, 0.01], [1.03, 0.1], [1.01, 0.3], [0.96, 0.52], [0.86, 0.72], [0.7, 0.88], [0.48, 0.98], [0.2, 1.01]]);
const HOOP = lathe([[0.9, -0.5], [1, -0.5], [1, 0.5], [0.9, 0.5]]);
const HELMET = lathe([[1, 0], [1.01, 0.18], [0.95, 0.48], [0.81, 0.74], [0.56, 0.93], [0.28, 1.01], [0, 1.03]]);
const BRIM = lathe([[0.9, -0.05], [1.12, -0.07], [1.27, -0.13], [1.31, -0.09], [1.27, -0.03], [1.13, 0.03], [0.9, 0.06]]);

/** Gorro o casco de uniforme. Sustituye al accesorio de cabeza del personaje. */
function addUniform(add: Add, costume: RabbitCostume, [shell, rim]: readonly [string, string] = ["#c9402f", "#a53022"]) {
  if (costume === "cocinero") {
    add(drum, "#f7f4ea", [0, 0.86, 0.005], [0.165, 0.11, 0.155]);
    for (const [x, z] of [[-0.09, 0.03], [0.09, 0.03], [0, -0.07], [0, 0.08]]) add(sphere, "#fffdf6", [x, 0.955, z], [0.11, 0.085, 0.1]);
  } else if (costume === "fundidor") {
    add(dome, "#f2c14e", [0, 0.775, 0.01], [0.222, 0.17, 0.205]);
    add(drum, "#d9a33a", [0, 0.785, 0.06], [0.245, 0.024, 0.25]);
  } else if (costume === "rescatista") {
    add(dome, "#fffaf0", [0, 0.775, 0.01], [0.222, 0.17, 0.205]);
    add(drum, "#d9483b", [0, 0.785, 0.02], [0.24, 0.028, 0.225]);
    add(box, "#c1272d", [0, 0.865, 0.18], [0.035, 0.1, 0.03], [-0.55, 0, 0]);
    add(box, "#c1272d", [0, 0.865, 0.181], [0.1, 0.035, 0.03], [-0.55, 0, 0]);
  } else if (costume === "overol") {
    // Casco de cuero como el de Momo: banda, ala que baja por detrás, nervios y escudo.
    add(HELMET, shell, [0, 0.768, 0.005], [0.225, 0.2, 0.212], [-0.05, 0, 0]);
    add(drum, "#263c50", [0, 0.785, 0.005], [0.232, 0.03, 0.218], [-0.05, 0, 0]);
    add(BRIM, rim, [0, 0.772, -0.02], [0.225, 0.225, 0.236], [-0.13, 0, 0]);
    for (const a of [-0.84, -0.42, 0, 0.42, 0.84]) add(arc, rim, [0, 0.8, 0.004], a ? [0.216, 0.174, 0.12] : [0.218, 0.182, 0.24], [0, Math.PI / 2 + a, 0]);
    add(sphere, "#263c50", [0, 0.862, 0.202], [0.064, 0.07, 0.024], [-0.45, 0, 0]);
    add(dot, "#f5d25a", [0, 0.856, 0.224], [0.026, 0.026, 0.01], [-0.45, 0, 0]);
    add(dot, "#f5d25a", [0.003, 0.882, 0.214], [0.013, 0.028, 0.009], [-0.45, 0, -0.16]);
  }
}

function earGeometry(l: RabbitLook, side: number): THREE.BufferGeometry {
  if (l.species && l.species !== "rabbit") return animalEar(l, side, piece);
  const drop = l.ears === "lop" || (l.ears === "half" && side > 0);
  const [len, wide] = l.ears === "long" ? [1.32, 0.95] : l.ears === "short" ? [0.7, 1.25] : drop ? [1.12, 1.18] : [1, 1];
  const lean = drop ? -side * 2.3 : -side * 0.22;
  const center = 0.095 * len + (drop ? 0.04 : 0);
  // Se gira alrededor del nacimiento de la oreja para que nunca quede suelta.
  const place = (g: THREE.BufferGeometry, along: number, z: number, scale: V3) => {
    const x = -Math.sin(lean) * along;
    const y = Math.cos(lean) * along;
    return transform(g, [x + (drop ? side * 0.075 : 0), y, z], scale, [0.06, 0, lean]);
  };
  const parts = [
    place(colorize(capsule, l.fur), center, 0, [0.06 * wide, 0.07 * len, 0.036]),
    place(colorize(capsule, l.outfit === "sheet" ? l.trim : PINK), center, 0.02, [0.037 * wide, 0.052 * len, 0.024]),
  ];
  if (l.earTips) parts.push(place(colorize(sphere, l.mark), center + 0.095 * len, 0.002, [0.063 * wide, 0.06, 0.042]));
  return merge(parts);
}

const isSeal = (l: RabbitLook) => l.species === "otaria" || l.species === "austral";
/** Mano: palma con dedos y pulgar; aleta en los lobos marinos y ala en la lechuza. */
function handParts(l: RabbitLook, side: number, paw: string): THREE.BufferGeometry[] {
  if (isSeal(l)) return [
    piece(sphere, l.mark, [0, -0.19, 0.012], [0.046, 0.072, 0.024], [0.2, 0, side * -0.12]),
    ...[-1, 0, 1].map((i) => piece(dot, "#2f2624", [i * 0.018, -0.232 + Math.abs(i) * 0.008, 0.03], [0.006, 0.01, 0.005])),
  ];
  if (l.species === "owl" && l.outfit !== "sheet") {
    // Tres capas de plumas, del hombro a las remeras barradas.
    const list = [piece(sphere, l.trim, [side * 0.012, -0.05, -0.006], [0.05, 0.092, 0.062]), piece(sphere, l.fur, [side * -0.004, -0.165, 0.012], [0.04, 0.042, 0.042])];
    for (let i = 0; i < 4; i++) {
      list.push(piece(sphere, i % 2 ? "#c08f4e" : l.trim, [side * 0.03, -0.12 - i * 0.012, 0.03 - i * 0.03], [0.016, 0.075, 0.026], [0.1 + i * 0.12, 0, side * 0.06]));
      list.push(piece(sphere, i % 2 ? l.fur : "#cfa060", [side * 0.026, -0.19 - i * 0.012, 0.016 - i * 0.032], [0.011, 0.075, 0.022], [0.16 + i * 0.16, 0, side * 0.04]));
      list.push(piece(dot, "#8f8a92", [side * 0.043, -0.085 - i * 0.016, 0.034 - i * 0.028], [0.007, 0.011, 0.008]));
    }
    return list;
  }
  return [
    piece(sphere, paw, [0, -0.172, 0.004], [0.05, 0.048, 0.05]),
    ...[-1, 0, 1].map((i) => piece(toe, paw, [i * 0.023, -0.205 + Math.abs(i) * 0.004, 0.02], [0.0185, 0.024, 0.021])),
    piece(toe, paw, [side * -0.042, -0.166, 0.026], [0.017, 0.026, 0.018], [0, 0, side * 0.35]),
  ];
}
/** Pie: planta con tres dedos; aleta ancha o garras según quién. */
function footParts(l: RabbitLook, paw: string): THREE.BufferGeometry[] {
  if (isSeal(l)) return [
    piece(sphere, l.mark, [0, -0.016, 0.055], [0.088, 0.03, 0.13]),
    ...[-2, -1, 0, 1, 2].map((i) => piece(sphere, l.mark, [i * 0.032, -0.022, 0.16 - Math.abs(i) * 0.014], [0.021, 0.02, 0.05], [0, i * 0.2, 0])),
  ];
  if (l.species === "owl") return [
    piece(sphere, l.fur, [0, 0.03, -0.004], [0.062, 0.062, 0.062]),
    ...[-1, 0, 1].flatMap((i) => [
      piece(capsule, "#e8c9b4", [i * 0.034, -0.026, 0.066], [0.0155, 0.022, 0.0155], [Math.PI / 2, 0, -i * 0.35]),
      piece(spike, "#3b3230", [i * 0.048, -0.034, 0.122], [0.011, 0.04, 0.011], [Math.PI / 2 + 0.35, 0, -i * 0.35]),
    ]),
    piece(capsule, "#e8c9b4", [0, -0.03, -0.055], [0.014, 0.014, 0.014], [Math.PI / 2, 0, 0]),
  ];
  return [
    piece(sphere, paw, [0, 0, 0.026], [0.072, 0.05, 0.102]),
    ...[-1, 0, 1].map((i) => piece(toe, paw, [i * 0.036, -0.01, 0.112 - Math.abs(i) * 0.01], [0.0255, 0.03, 0.032])),
  ];
}

export function createRabbit(mobile: boolean, options?: { scientist?: boolean; costume?: RabbitCostume; look?: RabbitLook }): RabbitRig {
  const costume = options?.costume;
  const l = options?.look ?? (options?.scientist ? CREW_LOOKS.cientifico : OFFICE_CAST[0].look);
  const toon = new THREE.MeshToonMaterial({ vertexColors: true });
  const root = new THREE.Group();
  const shadowGeo = new THREE.CircleGeometry(0.27, 18);
  const shadowMat = new THREE.MeshBasicMaterial({ color: "#26180f", transparent: true, opacity: 0.2, depthWrite: false });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.014;
  shadow.renderOrder = 3;
  shadow.scale.setScalar(l.girth);
  root.add(shadow);

  const body = new THREE.Group();
  root.add(body);
  const shape = anatomy(l);
  // La cabeza deshace el estirón del cuerpo: alto y delgado, pero sin cabeza de huevo.
  const size = Math.cbrt(l.girth * l.girth * l.height);
  const headTurn = new THREE.Group();
  headTurn.position.y = NECK;
  headTurn.scale.set(size / l.girth, size / l.height, size / l.girth);
  body.add(headTurn);
  const head = new THREE.Group();
  head.position.y = -NECK;
  headTurn.add(head);
  const headParts: THREE.BufferGeometry[] = [];
  const addHead: Add = (geometry, color, pos, scale, rot = [0, 0, 0]) => { headParts.push(piece(geometry, color, pos, scale, rot)); };
  const parts: THREE.BufferGeometry[] = [];
  const add: Add = (geometry, color, pos, scale, rot = [0, 0, 0]) => { parts.push(transform(colorize(geometry, color), pos, scale, rot)); };

  // Con terno se lleva camisa.
  const shirt = l.outfit === "coat" && (l.species === "goat" || l.species === "gorilla") ? "#f7f4ee" : null;
  const owl = l.species === "owl";
  add(belly(shirt ?? l.fur, shirt ?? l.light, owl ? [0.222, 0.258, 0.208] : l.outfit === "turnout" ? [0.19, 0.2, 0.18] : [0.217, 0.242, 0.204], shirt ?? (owl ? l.trim : l.native?.coat)), "", [0, 0, 0], [1, 1, 1]);
  // Pechera de pelo asomando por la ropa abierta.
  if ((l.outfit === "vest" || l.outfit === "coat") && !shirt && !l.gear.includes("scarf")) for (const [x, y, len] of [[0, 0.425, 0.07], [-0.03, 0.44, 0.06], [0.03, 0.44, 0.06]]) add(spike, l.light, [x, y, 0.178], [0.024, len, 0.014], [Math.PI - 0.45, 0, x * 6]);
  if (!l.species || l.species === "rabbit") add(sphere, l.light, [0, 0.2, -0.205], [0.075, 0.07, 0.065]); // cola
  addClothes(add, l);
  const fineParts: THREE.BufferGeometry[] = [];
  const fineAdd: Add = (geometry, color, pos, scale, rot = [0, 0, 0]) => { fineParts.push(transform(colorize(geometry, color), pos, scale, rot)); };
  const eyeParts: THREE.BufferGeometry[] = [];
  if (l.cosplay) addCosplay(addHead, add, l);
  // Colita fina de ratón: el disfraz no engaña a nadie.
  if (l.species === "mouse") add(sphere, PINK, [0.03, 0.12, -0.27], [0.022, 0.022, 0.12], [0.5, 0.2, 0]);
  addFace(addHead, (geometry, color, pos, scale, rot = [0, 0, 0]) => { eyeParts.push(transform(colorize(geometry, color), pos, scale, rot)); }, fineAdd, l);
  // Brazos y pies van aparte del torso, con su articulación en el hombro y el tobillo.
  const has = (g: RabbitLook["gear"][number]) => l.gear.includes(g);
  const holding: RabbitRig["holding"] = has("book") || has("drum") ? "both"
    : has("mug") || has("cigarette") || has("cigar") || has("clipboard") || has("brush") || has("ladle") ? "right" : "none";
  const rolled = l.outfit === "office" || l.outfit === "tropic";
  const sleeve = l.outfit === "vest" || l.outfit === "plumage" ? l.fur : l.outfit === "overalls" || l.outfit === "apron" ? l.trim : l.cloth;
  const paw = l.marking === "socks" ? l.mark : l.fur;
  const armParts = new Map([-1, 1].map((side) => [side, [
    transform(colorize(capsule, sleeve), [0, -0.075, 0], [0.053, 0.052, 0.053]),
    ...handParts(l, side, paw),
    // Puño vuelto, del color del ribete.
    ...(l.outfit === "vest" || l.outfit === "turnout" || l.outfit === "sheet" || l.outfit === "plumage" || rolled ? [] : [piece(ring, l.outfit === "overalls" || l.outfit === "apron" ? l.cloth : l.trim, [0, -0.138, 0], [0.045, 0.045, 0.062], [Math.PI / 2, 0, 0])]),
    // Mangas remangadas: vuelta en el codo y antebrazo al aire.
    ...(l.outfit === "turnout" ? [piece(drum, l.trim, [0, -0.105, 0], [0.056, 0.046, 0.056]), piece(drum, "#e6edef", [0, -0.105, 0], [0.0585, 0.02, 0.0585])] : []),
    ...(rolled ? [piece(ring, l.outfit === "office" ? "#ffffff" : l.cloth, [0, -0.095, 0], [0.053, 0.053, 0.09], [Math.PI / 2, 0, 0]), piece(capsule, l.fur, [0, -0.128, 0.002], [0.047, 0.03, 0.047])] : []),
  ]]));
  // Los objetos se colocan en coordenadas del cuerpo y se pasan a las del brazo en reposo.
  const hand = (side: number): Add => {
    const [rx, rz] = restArm(holding, side);
    const toArm = new THREE.Matrix4().compose(
      new THREE.Vector3(side * SHOULDER.x, SHOULDER.y, SHOULDER.z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)),
      new THREE.Vector3(1, 1, 1),
    ).invert();
    return (geometry, color, pos, scale, rot = [0, 0, 0]) => {
      armParts.get(side)!.push(transform(colorize(geometry, color), pos, scale, rot).applyMatrix4(toArm));
    };
  };
  // Hombros y brazos de gorila: aquí se nota quién carga los lingotes.
  if (l.species === "gorilla") for (const sx of [-1, 1]) {
    add(sphere, l.cloth, [sx * 0.17, 0.41, 0], [0.105, 0.095, 0.115]);
    armParts.get(sx)!.push(piece(capsule, l.cloth, [sx * 0.012, -0.07, 0], [0.078, 0.06, 0.078]), piece(sphere, l.fur, [sx * 0.01, -0.185, 0.01], [0.074, 0.066, 0.074]));
  }
  // Rizos de lana asomando por el uniforme.
  if (l.species === "sheep") for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; add(sphere, l.fur, [Math.sin(a) * 0.185, 0.14, Math.cos(a) * 0.172], [0.062, 0.055, 0.062]); }
  addGear(add, hand, l);
  // Los campistas llevan su propio sombrero; el resto de uniformes manda.
  if (costume && costume !== "campero" && costume !== "lentes") {
    addUniform(addHead, costume, l.helmet);
  }
  else addHeadgear(addHead, l);

  // Gafas, nariz y rubor van aparte: el contorno se los comería.
  addGlasses(fineAdd, l);
  const merged = merge(parts);
  const mesh = new THREE.Mesh(merged, toon);
  mesh.castShadow = !mobile;
  body.add(mesh);
  const headGeo = merge(headParts);
  const headMesh = new THREE.Mesh(headGeo, toon);
  headMesh.castShadow = !mobile;
  head.add(headMesh);

  const ears = new THREE.Group();
  const helmet = costume === "overol" || costume === "fundidor" || costume === "rescatista" || l.head === "cap" || l.head === "beanie";
  ears.position.set(0, shape.ears.y + (helmet ? shape.ears.helmet : 0), 0);
  head.add(ears);
  const earGeoL = earGeometry(l, -1);
  const earGeoR = earGeometry(l, 1);
  const earL = new THREE.Group();
  const earR = new THREE.Group();
  earL.position.set(-0.085, 0, 0);
  earR.position.set(0.085, 0, 0);
  earL.rotation.z = 0.12;
  earR.rotation.z = -0.12;
  earL.add(new THREE.Mesh(earGeoL, toon));
  earR.add(new THREE.Mesh(earGeoR, toon));
  ears.add(earL, earR);

  const eyes = new THREE.Group();
  eyes.position.set(0, EYE_Y, 0);
  head.add(eyes);
  const mouthMat = new THREE.MeshBasicMaterial({ color: "#6e2430" });
  const mouth = new THREE.Mesh(dot, mouthMat);
  mouth.position.set(0, shape.mouth.y, carved(l) ? carvedDepth((l.species ?? "rabbit") as Carved, 0, shape.mouth.y) + 0.002 : shape.mouth.z);
  mouth.scale.setScalar(0.01);
  mouth.visible = false;
  head.add(mouth);
  const at = anatomy(l).eye, painted = l.eyes === "happy" || l.eyes === "sleepy" || l.gear.includes("shades") || l.species === "komodo" || l.species === "owl" || l.outfit === "sheet";
  const face = new Face({
    eye: painted ? null : { x: at.x, y: at.y, z: skinAt(l, at.x, at.y) + 0.021, turn: 0.42, size: 0.036 * at.size },
    mouth: l.species === "owl" || l.species === "komodo" || l.species === "beaver" || l.outfit === "sheet" ? null : { y: mouth.position.y, z: mouth.position.z + 0.006, size: 0.036, drawn: !!l.species && l.species !== "rabbit" },
  });
  head.add(face.mesh);
  const extra: THREE.BufferGeometry[] = [];
  const tail: THREE.Object3D[] = [];
  // Cola en tramos encadenados: la onda recorre de base a punta.
  let parent: THREE.Object3D = body;
  for (const [at, blobs] of l.cosplay || l.outfit === "sheet" ? [] : animalTail(l)) {
    const link = new THREE.Group();
    link.position.set(...at);
    const geometry = merge(blobs.map((blob) => piece(...blob)));
    extra.push(geometry);
    const mesh = new THREE.Mesh(geometry, toon);
    mesh.castShadow = !mobile;
    link.add(mesh);
    parent.add(link);
    parent = link;
    tail.push(link);
  }
  let tongue: THREE.Object3D | null = null;
  if (l.species === "komodo") {
    const geometry = komodoTongue(piece);
    extra.push(geometry);
    tongue = new THREE.Mesh(geometry, toon);
    tongue.position.set(0, 0.602, 0.31);
    head.add(tongue);
  }
  if (eyeParts.length) {
    const eyeGeo = merge(eyeParts);
    extra.push(eyeGeo);
    eyes.add(new THREE.Mesh(eyeGeo, toon));
  }
  let fine: THREE.Mesh | null = null;
  if (fineParts.length) {
    const fineGeo = merge(fineParts);
    extra.push(fineGeo);
    fine = new THREE.Mesh(fineGeo, toon);
    head.add(fine);
  }
  const armGeo = [-1, 1].map((side) => stretchy(merge(armParts.get(side)!), PAW));
  const [armL, armR] = [-1, 1].map((side, i) => {
    const arm = new THREE.Mesh(armGeo[i], toon);
    arm.castShadow = !mobile;
    arm.position.set(side * SHOULDER.x, SHOULDER.y, SHOULDER.z);
    const [rx, rz] = restArm(holding, side);
    arm.rotation.set(rx, 0, rz);
    body.add(arm);
    return arm;
  });
  // Los pies cuelgan de la raíz: así pisan el suelo aunque el cuerpo rebote.
  const footGeo = merge([
    ...footParts(l, paw),
    transform(colorize(capsule, l.pants ?? l.fur), [0, 0.05, -0.02], [0.05, 0.03, 0.05]),
    // Piernas de pantalón para quien es alto de verdad.
    ...(l.legs ? [piece(drum, l.pants ?? l.fur, [0, (l.legs + 0.1) / 2, -0.03], [0.07, l.legs + 0.1, 0.072])] : []),
  ]);
  const [footL, footR] = [-1, 1].map((side) => {
    const foot = new THREE.Mesh(footGeo, toon);
    foot.castShadow = !mobile;
    foot.position.set(side * 0.09 * l.girth, 0.052, 0.05);
    root.add(foot);
    return foot;
  });
  body.scale.set(l.girth, l.height, l.girth);

  const dispose = () => {
    face.dispose();
    merged.dispose();
    headGeo.dispose();
    earGeoL.dispose();
    earGeoR.dispose();
    armGeo.forEach((geometry) => geometry.dispose());
    footGeo.dispose();
    extra.forEach((geometry) => geometry.dispose());
    mouthMat.dispose();
    shadowGeo.dispose();
    toon.dispose();
    shadowMat.dispose();
  };
  return { root, body, head: headTurn, tongue, ears, earL, earR, eyes, armL, armR, footL, footR, holding, mouth, face, weight: new Weight(), poise: new Poise(), gaze: new Gaze(), tail, fine,
    gait: 0, phase: 0, pose: [...restArm(holding, -1), ...restArm(holding, 1)], look: l, dispose };
}

export type RabbitMood = "panic" | "walk" | "safe";
/** Acciones que mandan sobre el ánimo: las usan los personajes jugables y los bomberos. */
export type CritterAction = "spray" | "cheer" | "dance" | "eat" | "heat" | "talk" | "sit" | "work";

/** Cambia de cara. La boca pintada sigue la voz: se abre en cada sílaba y vuelve a su gesto. */
export function paintFace(rig: Pick<RabbitRig, "face" | "eyes" | "mouth">, look: string | null, energy = 0, blink = false) {
  const now = look ? LOOKS[look] : null;
  const worn = rig.face.show(now && !(blink && now.eye === "wide") ? now.eye : null, now ? energy > 0.55 && now.mouth !== "tongue" ? "open" : now.mouth : null);
  rig.eyes.visible = !worn.eyes;
  if (worn.mouth) rig.mouth.visible = false;
}

export function animateRabbit(rig: RabbitRig, mood: RabbitMood, panicked: boolean, walk: number, time: number, dt: number, action?: CritterAction, energy = 0) {
  // El carácter cambia el ritmo, el salto y el balanceo de cada conejo.
  const { tempo, bounce, sway, girth, height } = rig.look;
  const species = rig.look.species ?? "rabbit";
  // Zorros, gatos y lobos marinos se deslizan; los demás van a saltitos.
  const fox = species === "fox" || species === "otaria" || species === "austral" || species === "cat" || species === "komodo";
  const legs = rig.look.legs ?? 0;
  const t = time * tempo;
  // La zancada crece con la velocidad real, y entra y sale poco a poco.
  rig.gait += (Math.min(1, walk / 1.5) - rig.gait) * Math.min(1, dt * 9);
  const g = rig.gait < 0.01 ? 0 : rig.gait;
  if (g > 0) rig.phase += dt * (5.5 + Math.min(3.2, walk) * 2.4) * (0.7 + tempo * 0.3);
  const s = Math.sin(rig.phase);
  const c = Math.cos(rig.phase);

  const cheering = action === "cheer" || action === "dance";
  const dance = action ? (cheering ? 1 - g : 0) : mood === "safe" ? 1 - g : 0;
  // Los conejos bailan a saltos; los zorros, deslizando el peso de lado a lado.
  const hopWave = Math.abs(Math.sin(t * 5));
  const cheerHop = dance * hopWave * hopWave * (fox ? 0.05 : 0.16) * Math.max(bounce, action === "cheer" ? 1.1 : 0);
  const bob = c * c * 0.065 * bounce * g;
  const breathe = 1 + Math.sin(t * 3.4) * 0.022 + (c * c - 0.5) * 0.05 * g - dance * (1 - hopWave) * 0.05;
  const nib = action === "eat" ? Math.sin(time * 19) : 0;
  const tremble = panicked || action === "heat" ? Math.sin(time * 24) * 0.02 : 0;
  rig.body.position.set(tremble + c * 0.012 * g, legs + bob + cheerHop, 0);
  // El zorro corre más tendido; al hablar, el cuerpo acompaña cada sílaba.
  rig.body.rotation.x = (fox ? 0.24 : 0.13) * g - 0.05 * dance + (action === "heat" ? -0.12 : action === "eat" ? 0.14 + nib * 0.03 : action === "spray" ? 0.06 : 0) + (action === "talk" ? energy * 0.035 : 0);
  rig.body.rotation.y = -s * 0.13 * g + (action === "dance" ? Math.sin(t * 2.5) * (fox ? 0.55 : 0.25) : 0);
  rig.body.rotation.z = tremble * 0.5 + dance * Math.sin(t * 5) * 0.1 * sway - c * 0.06 * sway * g + Math.sin(t * 1.6) * 0.02 * sway * (1 - g);
  rig.body.scale.set(girth / Math.sqrt(breathe), height * breathe, girth / Math.sqrt(breathe));

  // Pies: suben mientras avanzan y pisan planos al retroceder.
  const step = (foot: THREE.Object3D, side: number, fs: number, fc: number) => {
    const air = Math.max(0, fc);
    foot.position.set(side * 0.09 * girth, 0.052 + air * air * 0.085 * bounce * g + cheerHop * 0.85, 0.05 + fs * 0.12 * g);
    foot.rotation.x = (air * 0.2 - air * fs * 0.5 - (1 - air) * fs * 0.1) * g + cheerHop * 2.2;
    foot.rotation.y = side * 0.14;
  };
  step(rig.footL, -1, s, c);
  step(rig.footR, 1, -s, -c);
  if (action === "sit") {
    rig.body.position.y -= 0.05 + legs;
    [rig.footL, rig.footR].forEach((foot, i) => {
      foot.position.set((i ? 0.1 : -0.1) * girth, 0.03, 0.2);
      foot.rotation.x = -0.75 + Math.sin(t * 2.2 + i * Math.PI) * 0.16;
    });
  }

  // Brazos: se balancean contra el pie de su lado; sujetan, saludan o piden ayuda.
  const arm = (side: number, fs: number): [number, number] => {
    if (action === "spray") return side > 0 ? [-1.42 + Math.sin(time * 46) * 0.04, -0.12] : [-1.2, 0.62];
    if (action === "eat") return [-2.0 - nib * 0.12 * side, side * -0.42];
    if (action === "work") return [-1.18 + Math.sin(time * 11 + side * 1.7) * 0.13, side * -0.12];
    if (action === "heat") return [-1.9 + Math.sin(time * 40) * 0.05, side * 0.1];
    if (action === "cheer") return [-2.75 + Math.sin(time * 9 + side) * 0.25, side * 0.3];
    const [rx, rz] = restArm(rig.holding, side);
    const busy = rig.holding === "both" || rig.holding === "eyes" || (rig.holding === "right" && side > 0);
    if (busy) {
      const drum = rig.look.gear.includes("drum") && mood !== "panic" ? Math.max(0, Math.sin(t * 6 + (side > 0 ? 0 : Math.PI))) * 0.3 : 0;
      return [rx - drum + fs * 0.1 * g + Math.sin(t * 2 + side) * 0.03, rz];
    }
    if (panicked) return [-2.55 + Math.sin(time * 11 + side) * 0.28, side * (0.42 + Math.sin(time * 9) * 0.12)];
    if (action === "talk") {
      // Gesticula con la derecha y apoya la otra, al ritmo de la frase.
      return side > 0
        ? [-0.95 - energy * 0.45 + Math.sin(t * 3.1) * 0.22, 0.3 + Math.sin(t * 2.2) * 0.14]
        : [-0.32 + Math.sin(t * 1.9) * 0.08, fox ? 0.85 * side : rz];
    }
    const idle = rx + Math.sin(t * 1.8 + side) * 0.05;
    const wave = -2.3 + Math.sin(t * 5 + side * 0.9) * 0.4;
    return [
      idle * (1 - dance) + wave * dance + (fs * 0.85 - 0.1) * g,
      rz + side * (dance * 0.15 + Math.abs(fs) * 0.08 * g),
    ];
  };
  const goal = [...arm(-1, s), ...arm(1, -s)];
  const follow = Math.min(1, dt * 13);
  for (let i = 0; i < 4; i++) rig.pose[i] += (goal[i] - rig.pose[i]) * follow;
  loosen(rig.armR, rig.armL);
  rig.armL.rotation.set(rig.pose[0], 0, rig.pose[1]);
  rig.armR.rotation.set(rig.pose[2], 0, rig.pose[3]);
  // Mordisquea con las patas en la boca, no a los lados de la cabeza.
  if (action === "eat") for (const side of [-1, 1]) reach(side > 0 ? rig.armR : rig.armL, PAW, side, MUNCH.set(side * (0.065 + nib * 0.006), rig.mouth.position.y - 0.045 + nib * 0.008 * side, rig.mouth.position.z + 0.035));

  // Parpadeo natural y boca que se abre con la voz.
  const beat = (time * 0.31 + rig.look.tempo * 3.7 + rig.look.girth * 5) % 1;
  rig.eyes.scale.y = action === "heat" ? 1.25 : cheering && !fox ? 0.5 : beat < 0.035 ? 0.12 : 1;
  const open = action === "talk" ? energy : action === "eat" ? 0.35 + nib * 0.35 : 0;
  rig.mouth.visible = open > 0.04;
  const { mouth, wag: [wagSpeed, wagSize] } = ANATOMY[species];
  rig.mouth.scale.set(0.018, 0.004 + open * 0.016 * mouth.open, 0.008);
  paintFace(rig, panicked ? "scared" : action === "heat" ? "hot" : cheering || mood === "safe" && dance > 0.5 ? "cheer" : null, action === "talk" ? energy : 0, beat < 0.035);
  // La cabeza llega tarde al paso, asiente al hablar y mira alrededor en reposo.
  rig.head.rotation.set(
    -rig.body.rotation.x * 0.55 + (action === "talk" ? energy * 0.09 : 0) + Math.sin(t * 1.3) * 0.02 * (1 - g),
    (1 - g) * (1 - dance) * (action ? 0 : Math.sin(t * 0.47 + tempo * 9) ** 3 * 0.32) + s * 0.07 * g,
    -rig.body.rotation.z * 0.6 + (action === "talk" ? Math.sin(t * 2.3) * 0.05 : 0),
  );
  if (rig.tongue) {
    // Prueba el aire con la lengua cada pocos segundos.
    const lick = (time * 0.37 + rig.look.girth) % 1;
    rig.tongue.scale.z = lick < 0.12 ? Math.sin((lick / 0.12) * Math.PI) * (0.85 + Math.sin(time * 40) * 0.15) : 0.001;
    rig.tongue.visible = lick < 0.12;
  }

  // Cola del zorro: timón al correr, abanico al celebrar, látigo lento en reposo.
  rig.tail.forEach((link, i) => {
    const lag = i * 0.85;
    const wag = (Math.sin(t * 2 * wagSpeed - lag) * 0.16 * (1 - g) + Math.sin(rig.phase - lag) * 0.2 * g + Math.sin(t * 6 - lag) * 0.3 * dance) * wagSize;
    link.rotation.y = wag;
    const low = species === "komodo" || species === "beaver" || species === "otaria" || species === "austral" || species === "owl";
    link.rotation.x = (low ? 0.03 : i === 0 ? 0.12 - 0.2 * g + 0.3 * dance : 0.12 - 0.1 * g) + Math.sin(t * 1.3 - lag) * (low ? 0.02 : 0.05) + (panicked || action === "heat" ? 0.3 : 0);
  });

  // Las orejas llegan un poco tarde a cada rebote. Las caídas apenas se levantan.
  const flop = Math.cos(rig.phase * 2 - 1.1) * 0.14 * g;
  const drop = species === "bear" || species === "koala" || species === "beaver" || species === "komodo" || species === "otaria" || species === "austral" ? 0.22 : rig.look.ears === "lop" ? 0.35 : species !== "rabbit" ? 0.5 : 1;
  const dropR = rig.look.ears === "half" ? 0.35 : drop;
  const spread = (species !== "rabbit" ? 0.02 : 0.12) + 0.16 * g + 0.14 * dance + flop;
  rig.earL.rotation.z = drop * (spread + Math.sin(t * 2.8) * 0.06 + (panicked ? Math.sin(t * 15) * 0.12 : 0));
  rig.earR.rotation.z = -dropR * (spread + Math.sin(t * 3.1 + 1) * 0.06 + (panicked ? Math.sin(t * 15 + 1.3) * 0.12 : 0));
  rig.ears.rotation.x = drop * (panicked ? -0.18 : -0.06 - 0.32 * g - 0.12 * dance + flop * 0.6);
  if (action !== "sit") rig.weight.update(rig, g, dt);
  rig.poise.update(rig, g, (!action || action === "talk") && !panicked && dance < 0.1, dt);
}
