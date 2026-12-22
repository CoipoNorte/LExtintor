import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CREW_LOOKS, OFFICE_CAST, type RabbitLook } from "./rabbitCast";

/** Conejos del juego: un mismo esqueleto, pero cada uno con su aspecto y carácter. */

/** Uniforme según el oficio (tapa la cabeza; el resto lo pone `look`). */
export type RabbitCostume = "campero" | "overol" | "lentes" | "cocinero" | "fundidor" | "rescatista";

export interface RabbitRig {
  root: THREE.Group;
  body: THREE.Group;
  ears: THREE.Object3D;
  earL: THREE.Object3D;
  earR: THREE.Object3D;
  eyes: THREE.Object3D;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
  footL: THREE.Object3D;
  footR: THREE.Object3D;
  /** Qué ocupa las patas: nada, un objeto en la derecha, algo entre las dos o binoculares. */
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

const PINK = "#e59aa8";
const NOSE = "#d9707f";
const DARK = "#24191a";
/** Altura de los ojos: eje del parpadeo. */
const EYE_Y = 0.67;
const EYE_X = 0.098;

const sphere = new THREE.SphereGeometry(1, 14, 10);
const round = new THREE.SphereGeometry(1, 22, 16);
const dot = new THREE.SphereGeometry(1, 8, 6);
const capsule = new THREE.CapsuleGeometry(1, 2, 4, 10);
const box = new THREE.BoxGeometry(1, 1, 1);
const drum = new THREE.CylinderGeometry(1, 1, 1, 14);
const cone = new THREE.CylinderGeometry(0.72, 1, 1, 16);
const spike = new THREE.ConeGeometry(1, 1, 12);
const ring = new THREE.TorusGeometry(1, 0.2, 6, 16);
const smile = new THREE.TorusGeometry(1, 0.26, 5, 10, Math.PI);
const ear3 = new THREE.ConeGeometry(1, 1, 10);
/** Prenda ceñida al torso: cerrada, y abierta por delante para chalecos y batas. */
const torso = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI * 0.2, Math.PI * 0.52);
const openTorso = new THREE.SphereGeometry(1, 16, 8, Math.PI / 2 + 0.42, Math.PI * 2 - 0.84, Math.PI * 0.18, Math.PI * 0.56);
const band = new THREE.SphereGeometry(1, 16, 2, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.07);
const dome = new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI * 0.5);

type V3 = [number, number, number];

function colorize(geometry: THREE.BufferGeometry, color: string) {
  const clone = geometry.clone();
  clone.deleteAttribute("uv");
  const c = new THREE.Color(color);
  const count = clone.attributes.position.count;
  const values = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    values[i * 3] = c.r;
    values[i * 3 + 1] = c.g;
    values[i * 3 + 2] = c.b;
  }
  clone.setAttribute("color", new THREE.BufferAttribute(values, 3));
  return clone;
}

function transform(geometry: THREE.BufferGeometry, pos: V3, scale: V3, rot: V3 = [0, 0, 0]) {
  const m = new THREE.Matrix4().compose(
    new THREE.Vector3(...pos),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)),
    new THREE.Vector3(...scale)
  );
  geometry.applyMatrix4(m);
  return geometry;
}

const SHOULDER = { x: 0.19, y: 0.42, z: 0.02 };

/** Postura de reposo del brazo: giro adelante (x) y hacia fuera (z). */
function restArm(holding: RabbitRig["holding"], side: number): [number, number] {
  if (holding === "eyes") return [-2.25, side * -0.35];
  if (holding === "both") return [-1.15, side * -0.5];
  if (holding === "right" && side > 0) return [-1.35, 0.12];
  return [-0.2, side * 0.38];
}

type Add = (geometry: THREE.BufferGeometry, color: string, pos: V3, scale: V3, rot?: V3) => void;

const HEAD = { y: 0.65, z: 0.015, rx: 0.232, ry: 0.208, rz: 0.205 };
/** Profundidad de la cara en un punto: los rasgos se apoyan en la piel, nunca abultan. */
function skin(x: number, y: number): number {
  return HEAD.z + HEAD.rz * Math.sqrt(Math.max(0.05, 1 - (x / HEAD.rx) ** 2 - ((y - HEAD.y) / HEAD.ry) ** 2));
}

/**
 * Cara mínima: una cabeza lisa como un guijarro, dos ojos pequeños, bajos y
 * separados, y una nariz diminuta. Sin hocico abultado ni mofletes: la
 * personalidad la ponen las orejas, las manchas y la ropa.
 */
function addFace(add: Add, eye: Add, fine: Add, l: RabbitLook) {
  add(round, l.fur, [0, HEAD.y, HEAD.z], [HEAD.rx, HEAD.ry, HEAD.rz]);
  if (l.species === "fox") {
    // Antifaz claro en la mitad baja y un morrito corto.
    add(round, l.light, [0, 0.594, 0.036], [0.2, 0.124, 0.186]);
    add(round, l.light, [0, 0.618, 0.2], [0.052, 0.036, 0.05]);
    fine(dot, "#33262a", [0, 0.632, 0.249], [0.019, 0.014, 0.012]);
  } else {
    if (l.marking === "mask") add(round, l.mark, [0, 0.705, HEAD.z + 0.004], [0.228, 0.158, 0.203]);
    if (l.marking === "patch") add(round, l.mark, [0.1, 0.69, 0.09], [0.1, 0.1, 0.112]);
    if (l.marking === "blaze") add(round, l.light, [0, 0.75, 0.09], [0.036, 0.11, 0.115]);
    if (l.marking === "spots") {
      add(sphere, l.mark, [-0.12, 0.785, 0.04], [0.075, 0.056, 0.075]);
      add(sphere, l.mark, [0.15, 0.7, -0.07], [0.09, 0.085, 0.1]);
      add(sphere, l.mark, [0.1, 0.26, -0.12], [0.1, 0.1, 0.09]);
    }
    fine(dot, NOSE, [0, 0.642, skin(0, 0.642)], [0.017, 0.012, 0.01]);
  }
  if (l.gear.includes("teeth")) fine(box, "#fffdf6", [0, 0.614, skin(0, 0.614) + 0.002], [0.024, 0.022, 0.008]);
  // Rubor: apenas un tono más cálido que el pelaje, plano sobre la piel.
  const blush = `#${new THREE.Color(l.species === "fox" ? l.light : l.fur).lerp(new THREE.Color(PINK), 0.42).getHexString()}`;
  for (const sx of [-1, 1]) {
    const cx = sx * 0.148;
    fine(dot, blush, [cx, 0.632, skin(cx, 0.632) - (l.species === "fox" ? -0.006 : 0.004)], [0.026, 0.014, 0.008], [0, sx * 0.72, 0]);
    if (l.gear.includes("freckles")) for (const [fx, fy] of [[0.125, 0.646], [0.152, 0.652], [0.138, 0.63]]) fine(dot, l.mark, [sx * fx, fy, skin(fx, fy) + 0.002], [0.006, 0.006, 0.005]);
    const x = sx * EYE_X;
    addEye(fine, eye, l, sx, x, EYE_Y, skin(x, EYE_Y));
    if (l.brows !== undefined) fine(box, l.mark, [x * 0.98, 0.734, skin(x, 0.734) + 0.002], [0.036, 0.008, 0.01], [-0.2, sx * 0.4, sx * l.brows * (l.brows > 0 ? 0.16 : 0.34)]);
  }
}

/** Un ojo. Lo que parpadea va en `eye`, con el origen a la altura de los ojos. */
function addEye(add: Add, eye: Add, l: RabbitLook, sx: number, x: number, y: number, z: number) {
  const turn = sx * 0.42;
  // Contento: arco hacia arriba. Con sueño: el mismo arco, del revés.
  if (l.eyes === "happy" || l.eyes === "sleepy") {
    const up = l.eyes === "happy";
    add(smile, DARK, [x, y + (up ? -0.01 : 0.012), z + 0.004], [0.03, 0.025, 0.026], [0, turn, up ? 0 : Math.PI]);
    return;
  }
  const big = l.eyes === "wide" ? 1.22 : 1;
  eye(dot, DARK, [x, y - EYE_Y, z - 0.002], [0.025 * big, 0.034 * big, 0.014], [0, turn, 0]);
  eye(dot, "#ffffff", [x + 0.007, y - EYE_Y + 0.011 * big, z + 0.011], [0.006 * big, 0.007 * big, 0.004]);
  if (l.eyes === "sly") add(box, l.fur, [x, y + 0.026, z + 0.004], [0.062, 0.02, 0.026], [-0.15, turn, sx * 0.2]);
  if (l.eyes === "lashes") add(box, DARK, [x + sx * 0.024, y + 0.022, z - 0.002], [0.024, 0.007, 0.008], [0, sx * 0.6, sx * 0.55]);
}

function addGlasses(add: Add, l: RabbitLook) {
  if (!l.gear.includes("glasses")) return;
  for (const sx of [-1, 1]) {
    const x = sx * EYE_X;
    add(ring, "#5a4238", [x, EYE_Y, skin(x, EYE_Y) + 0.014], [0.049, 0.049, 0.03], [0, sx * 0.4, 0]);
    add(box, "#5a4238", [sx * 0.196, EYE_Y + 0.012, 0.085], [0.009, 0.009, 0.13], [0, sx * -0.3, 0]);
  }
  add(box, "#5a4238", [0, EYE_Y + 0.006, skin(0, EYE_Y) + 0.012], [0.1, 0.009, 0.01]);
}

/** Diadema de cartulina: se nota la cinta, las orejas van algo torcidas y así debe ser. */
function addCosplay(add: Add, l: RabbitLook) {
  add(smile, "#3b3f45", [0, 0.705, -0.01], [0.196, 0.196, 0.1]);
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
    add(sphere, "#e2743a", [0.04, 0.17, -0.29], [0.075, 0.08, 0.13], [0.5, 0, 0]);
    add(sphere, "#e2743a", [0.06, 0.29, -0.38], [0.085, 0.12, 0.085], [0.2, 0, 0]);
    add(sphere, "#fff3e2", [0.07, 0.4, -0.39], [0.062, 0.08, 0.062]);
    add(box, "#c9d2d8", [0.0, 0.22, -0.228], [0.11, 0.022, 0.018], [0, 0, 0.3]);
    // Mancha de rotulador en la nariz: el detalle que lo vende.
    add(dot, "#33262a", [0, 0.642, 0.222], [0.024, 0.018, 0.012]);
  }
}

function addClothes(add: Add, l: RabbitLook) {
  const T: V3 = [0.23, 0.252, 0.215];
  const at: V3 = [0, 0.3, 0];
  switch (l.outfit) {
    case "vest":
      add(openTorso, l.cloth, at, T);
      for (const sx of [-1, 1]) add(dot, l.trim, [sx * 0.125, 0.27, 0.185], [0.018, 0.018, 0.014]);
      break;
    case "coat":
      add(openTorso, l.cloth, at, [0.238, 0.255, 0.222]);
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
      add(sphere, l.cloth, [0, 0.27, 0.075], [0.185, 0.19, 0.165]);
      add(box, l.trim, [0, 0.235, 0.238], [0.13, 0.065, 0.015]);
      break;
  }
  if (l.gear.includes("tie")) {
    add(dot, l.trim, [0, 0.44, 0.19], [0.026, 0.022, 0.02]);
    add(box, l.trim, [0, 0.35, 0.215], [0.05, 0.14, 0.015], [-0.12, 0, 0]);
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
      add(smile, "#3b3f45", [0, 0.68, 0.01], [0.245, 0.215, 0.12]);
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

/** Gorro o casco de uniforme. Sustituye al accesorio de cabeza del personaje. */
function addUniform(add: Add, costume: RabbitCostume) {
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
    // Casco de bombero: ala ancha detrás, cresta y escudo dorado.
    add(dome, "#c9402f", [0, 0.775, 0.01], [0.222, 0.175, 0.205]);
    add(drum, "#a53022", [0, 0.785, -0.015], [0.262, 0.024, 0.265]);
    add(box, "#a53022", [0, 0.92, 0], [0.035, 0.07, 0.26]);
    add(sphere, "#f5d25a", [0, 0.855, 0.182], [0.052, 0.062, 0.022], [-0.45, 0, 0]);
  }
}

function earGeometry(l: RabbitLook, side: number): THREE.BufferGeometry {
  if (l.ears === "mouse") {
    const parts = [
      transform(colorize(sphere, l.fur), [side * 0.105, 0.02, 0], [0.115, 0.115, 0.038], [0, side * -0.3, 0]),
      transform(colorize(sphere, PINK), [side * 0.105, 0.02, 0.022], [0.075, 0.075, 0.024], [0, side * -0.3, 0]),
    ];
    const merged = mergeGeometries(parts, false)!;
    parts.forEach((part) => part.dispose());
    return merged;
  }
  if (l.ears === "fox") {
    const tilt: V3 = [0.05, side * -0.25, -side * 0.24];
    const parts = [
      transform(colorize(ear3, l.fur), [side * 0.05, 0.075, 0], [0.092, 0.24, 0.05], tilt),
      transform(colorize(ear3, l.light), [side * 0.05, 0.062, 0.024], [0.055, 0.16, 0.036], tilt),
      transform(colorize(ear3, l.mark), [side * 0.0735, 0.152, 0.002], [0.036, 0.095, 0.024], tilt),
    ];
    const merged = mergeGeometries(parts, false)!;
    parts.forEach((part) => part.dispose());
    return merged;
  }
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
    place(colorize(capsule, PINK), center, 0.02, [0.037 * wide, 0.052 * len, 0.024]),
  ];
  if (l.earTips) parts.push(place(colorize(sphere, l.mark), center + 0.095 * len, 0.002, [0.063 * wide, 0.06, 0.042]));
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((part) => part.dispose());
  return merged;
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
  const parts: THREE.BufferGeometry[] = [];
  const add: Add = (geometry, color, pos, scale, rot = [0, 0, 0]) => { parts.push(transform(colorize(geometry, color), pos, scale, rot)); };

  add(sphere, l.fur, [0, 0.3, 0], [0.215, 0.24, 0.2]);
  add(sphere, l.light, [0, 0.3, 0.1], [0.135, 0.15, 0.108]);
  if (!l.species || l.species === "rabbit") add(sphere, l.light, [0, 0.2, -0.205], [0.075, 0.07, 0.065]); // cola
  addClothes(add, l);
  const fineParts: THREE.BufferGeometry[] = [];
  const fineAdd: Add = (geometry, color, pos, scale, rot = [0, 0, 0]) => { fineParts.push(transform(colorize(geometry, color), pos, scale, rot)); };
  const eyeParts: THREE.BufferGeometry[] = [];
  if (l.cosplay) addCosplay(add, l);
  if (l.species === "mouse") {
    // Colita fina de ratón y dientes: el disfraz no engaña a nadie.
    if (l.cosplay !== "fox") add(sphere, PINK, [0.03, 0.12, -0.27], [0.022, 0.022, 0.12], [0.5, 0.2, 0]);
    add(box, "#fffdf6", [0, 0.616, skin(0, 0.616) + 0.002], [0.026, 0.024, 0.008]);
  }
  addFace(add, (geometry, color, pos, scale, rot = [0, 0, 0]) => { eyeParts.push(transform(colorize(geometry, color), pos, scale, rot)); }, fineAdd, l);
  // Brazos y pies van aparte del torso, con su articulación en el hombro y el tobillo.
  const has = (g: RabbitLook["gear"][number]) => l.gear.includes(g);
  const holding: RabbitRig["holding"] = has("book") || has("drum") ? "both"
    : has("mug") || has("clipboard") || has("brush") || has("ladle") ? "right" : "none";
  const sleeve = l.outfit === "vest" ? l.fur : l.outfit === "overalls" || l.outfit === "apron" ? l.trim : l.cloth;
  const paw = l.marking === "socks" ? l.mark : l.fur;
  const armParts = new Map([-1, 1].map((side) => [side, [
    transform(colorize(capsule, sleeve), [0, -0.075, 0], [0.053, 0.052, 0.053]),
    transform(colorize(sphere, paw), [0, -0.175, 0.004], [0.052, 0.05, 0.052]),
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
  addGear(add, hand, l);
  // Los campistas llevan su propio sombrero; el resto de uniformes manda.
  if (costume && costume !== "campero" && costume !== "lentes") {
    // El hocico alarga la cara del zorro: el casco va un poco más atrás y arriba.
    const lift: V3 = l.species === "fox" ? [0, 0.045, -0.045] : [0, 0, 0];
    addUniform((geometry, color, pos, scale, rot) => add(geometry, color, [pos[0], pos[1] + lift[1], pos[2] + lift[2]], scale, rot), costume);
  }
  else addHeadgear(add, l);

  // Gafas, nariz y rubor van aparte: el contorno se los comería.
  addGlasses(fineAdd, l);
  const merged = mergeGeometries(parts, false)!;
  for (const part of parts) part.dispose();
  merged.computeBoundingSphere();
  const mesh = new THREE.Mesh(merged, toon);
  mesh.castShadow = !mobile;
  body.add(mesh);

  const ears = new THREE.Group();
  ears.position.set(0, l.species === "mouse" ? 0.8 : l.species === "fox" && costume === "overol" ? 0.865 : 0.78, 0);
  body.add(ears);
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
  body.add(eyes);
  const fox = l.species === "fox";
  const mouthMat = new THREE.MeshBasicMaterial({ color: "#6e2430" });
  const mouth = new THREE.Mesh(dot, mouthMat);
  mouth.position.set(0, fox ? 0.592 : 0.61, fox ? 0.232 : skin(0, 0.61));
  mouth.scale.setScalar(0.01);
  mouth.visible = false;
  body.add(mouth);
  const extra: THREE.BufferGeometry[] = [];
  const tail: THREE.Object3D[] = [];
  if (fox) {
    // Cola tupida en tres tramos encadenados: la onda recorre de base a punta.
    let parent: THREE.Object3D = body;
    const links: Array<[V3, Array<[string, V3, V3]>]> = [
      [[0, 0.15, -0.17], [[l.fur, [0, 0.02, -0.07], [0.062, 0.062, 0.1]]]],
      [[0, 0.035, -0.13], [[l.fur, [0, 0.03, -0.08], [0.098, 0.1, 0.125]]]],
      [[0, 0.07, -0.13], [[l.fur, [0, 0.045, -0.045], [0.104, 0.112, 0.11]], [l.light, [0, 0.12, -0.1], [0.078, 0.105, 0.082]]]],
    ];
    for (const [at, blobs] of links) {
      const link = new THREE.Group();
      link.position.set(...at);
      const geometry = mergeGeometries(blobs.map(([color, pos, scale]) => transform(colorize(sphere, color), pos, scale)), false)!;
      extra.push(geometry);
      const piece = new THREE.Mesh(geometry, toon);
      piece.castShadow = !mobile;
      link.add(piece);
      parent.add(link);
      parent = link;
      tail.push(link);
    }
  }
  const limb = (geometries: THREE.BufferGeometry[]) => {
    const geometry = mergeGeometries(geometries, false)!;
    geometries.forEach((part) => part.dispose());
    return geometry;
  };
  if (eyeParts.length) {
    const eyeGeo = limb(eyeParts);
    extra.push(eyeGeo);
    eyes.add(new THREE.Mesh(eyeGeo, toon));
  }
  let fine: THREE.Mesh | null = null;
  if (fineParts.length) {
    const fineGeo = limb(fineParts);
    extra.push(fineGeo);
    fine = new THREE.Mesh(fineGeo, toon);
    body.add(fine);
  }
  const armGeo = [-1, 1].map((side) => limb(armParts.get(side)!));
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
  const footGeo = limb([
    transform(colorize(sphere, paw), [0, 0, 0.03], [0.074, 0.052, 0.112]),
    transform(colorize(capsule, l.fur), [0, 0.05, -0.02], [0.05, 0.03, 0.05]),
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
    merged.dispose();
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
  return { root, body, ears, earL, earR, eyes, armL, armR, footL, footR, holding, mouth, tail, fine,
    gait: 0, phase: 0, pose: [...restArm(holding, -1), ...restArm(holding, 1)], look: l, dispose };
}

export type RabbitMood = "panic" | "walk" | "safe";
/** Acciones que mandan sobre el ánimo: las usan los personajes jugables y los bomberos. */
export type CritterAction = "spray" | "cheer" | "dance" | "eat" | "heat" | "talk" | "sit";

export function animateRabbit(rig: RabbitRig, mood: RabbitMood, panicked: boolean, walk: number, time: number, dt: number, action?: CritterAction, energy = 0) {
  // El carácter cambia el ritmo, el salto y el balanceo de cada conejo.
  const { tempo, bounce, sway, girth, height } = rig.look;
  const fox = rig.look.species === "fox";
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
  rig.body.position.set(tremble + c * 0.012 * g, bob + cheerHop, 0);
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
    rig.body.position.y -= 0.05;
    [rig.footL, rig.footR].forEach((foot, i) => {
      foot.position.set((i ? 0.1 : -0.1) * girth, 0.03, 0.2);
      foot.rotation.x = -0.75 + Math.sin(t * 2.2 + i * Math.PI) * 0.16;
    });
  }

  // Brazos: se balancean contra el pie de su lado; sujetan, saludan o piden ayuda.
  const arm = (side: number, fs: number): [number, number] => {
    if (action === "spray") return side > 0 ? [-1.42 + Math.sin(time * 46) * 0.04, -0.12] : [-1.2, 0.62];
    if (action === "eat") return [-2.0 - nib * 0.12 * side, side * -0.42];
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
  rig.armL.rotation.set(rig.pose[0], 0, rig.pose[1]);
  rig.armR.rotation.set(rig.pose[2], 0, rig.pose[3]);

  // Parpadeo natural y boca que se abre con la voz.
  const beat = (time * 0.31 + rig.look.tempo * 3.7 + rig.look.girth * 5) % 1;
  rig.eyes.scale.y = action === "heat" ? 1.25 : cheering && !fox ? 0.5 : beat < 0.035 ? 0.12 : 1;
  const open = action === "talk" ? energy : action === "eat" ? 0.35 + nib * 0.35 : 0;
  rig.mouth.visible = open > 0.04;
  rig.mouth.scale.set(0.018, 0.004 + open * 0.016, 0.008);

  // Cola del zorro: timón al correr, abanico al celebrar, látigo lento en reposo.
  rig.tail.forEach((link, i) => {
    const lag = i * 0.85;
    const wag = Math.sin(t * 2 - lag) * 0.16 * (1 - g) + Math.sin(rig.phase - lag) * 0.2 * g + Math.sin(t * 6 - lag) * 0.3 * dance;
    link.rotation.y = wag;
    link.rotation.x = (i === 0 ? 0.12 - 0.2 * g + 0.3 * dance : 0.12 - 0.1 * g) + Math.sin(t * 1.3 - lag) * 0.05 + (panicked || action === "heat" ? 0.3 : 0);
  });

  // Las orejas llegan un poco tarde a cada rebote. Las caídas apenas se levantan.
  const flop = Math.cos(rig.phase * 2 - 1.1) * 0.14 * g;
  const drop = rig.look.ears === "lop" ? 0.35 : fox || rig.look.ears === "mouse" ? 0.55 : 1;
  const dropR = rig.look.ears === "half" ? 0.35 : drop;
  const spread = (fox ? 0.02 : 0.12) + 0.16 * g + 0.14 * dance + flop;
  rig.earL.rotation.z = drop * (spread + Math.sin(t * 2.8) * 0.06 + (panicked ? Math.sin(t * 15) * 0.12 : 0));
  rig.earR.rotation.z = -dropR * (spread + Math.sin(t * 3.1 + 1) * 0.06 + (panicked ? Math.sin(t * 15 + 1.3) * 0.12 : 0));
  rig.ears.rotation.x = drop * (panicked ? -0.18 : -0.06 - 0.32 * g - 0.12 * dance + flop * 0.6);
}
