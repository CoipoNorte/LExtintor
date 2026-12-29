import * as THREE from "three";
import type { V3 } from "../actors/critterShapes";
import type { RabbitLook, Species } from "../actors/rabbitCast";

/**
 * Cabezas de una sola pieza. Cada especie se define con unos pocos volúmenes
 * que se funden entre sí (cráneo, mofletes, hocico) y el pelaje se pinta por
 * vértices, con los tonos difuminados: nada de esferas que asoman por otras.
 */
/** Volumen: centro y radios. Los que tienen x > 0 se repiten en el otro lado. */
type Blob = [at: V3, radii: V3, melt?: number];
const CENTER = new THREE.Vector3(0, 0.665, 0);

export type Carved = Exclude<Species, "bear" | "komodo" | "goat" | "monkey" | "sheep" | "gorilla">;
export const FORMS: Record<Carved, Blob[]> = {
  rabbit: [[[0, 0.668, -0.008], [0.216, 0.196, 0.196]], [[0.1, 0.604, 0.052], [0.112, 0.086, 0.12]], [[0, 0.612, 0.15], [0.078, 0.056, 0.078]]],
  mouse: [[[0, 0.672, -0.008], [0.224, 0.202, 0.196]], [[0.104, 0.602, 0.05], [0.12, 0.092, 0.117]], [[0, 0.604, 0.142], [0.068, 0.052, 0.078]], [[0, 0.608, 0.194], [0.034, 0.03, 0.03]]],
  vizcacha: [[[0, 0.672, -0.008], [0.226, 0.204, 0.202]], [[0.112, 0.594, 0.055], [0.128, 0.098, 0.124]], [[0, 0.602, 0.142], [0.084, 0.058, 0.08]], [[0, 0.612, 0.184], [0.044, 0.034, 0.036]]],
  chinchilla: [[[0, 0.664, -0.004], [0.22, 0.2, 0.2]], [[0.112, 0.6, 0.05], [0.118, 0.094, 0.12]], [[0, 0.608, 0.15], [0.074, 0.056, 0.08]], [[0, 0.616, 0.2], [0.036, 0.03, 0.036]]],
  mara: [[[0, 0.684, -0.012], [0.208, 0.19, 0.19]], [[0.096, 0.612, 0.036], [0.118, 0.096, 0.118]], [[0, 0.614, 0.118], [0.09, 0.074, 0.1]], [[0, 0.602, 0.176], [0.062, 0.05, 0.046]]],
  fox: [[[0, 0.68, -0.01], [0.212, 0.184, 0.182]], [[0.108, 0.612, 0.022], [0.124, 0.09, 0.114]], [[0, 0.612, 0.118], [0.074, 0.058, 0.092]], [[0, 0.604, 0.182], [0.042, 0.035, 0.05], 0.06]],
  dog: [[[0, 0.682, -0.01], [0.214, 0.19, 0.188]], [[0.104, 0.608, 0.034], [0.118, 0.09, 0.114]], [[0, 0.612, 0.116], [0.086, 0.066, 0.092]], [[0, 0.605, 0.174], [0.06, 0.046, 0.05], 0.06]],
  cat: [[[0, 0.672, -0.006], [0.216, 0.182, 0.186]], [[0.11, 0.608, 0.035], [0.108, 0.08, 0.112]], [[0.03, 0.604, 0.165], [0.046, 0.035, 0.046]], [[0, 0.642, 0.15], [0.05, 0.045, 0.062]]],
  beaver: [[[0, 0.68, -0.012], [0.212, 0.19, 0.196]], [[0.11, 0.602, 0.045], [0.122, 0.096, 0.126]], [[0, 0.608, 0.136], [0.102, 0.068, 0.09]], [[0, 0.62, 0.186], [0.058, 0.042, 0.04]]],
  koala: [[[0, 0.668, -0.004], [0.23, 0.198, 0.192]], [[0.105, 0.596, 0.04], [0.115, 0.082, 0.12]], [[0, 0.6, 0.12], [0.096, 0.066, 0.09]]],
  monito: [[[0, 0.674, -0.006], [0.218, 0.194, 0.188]], [[0.098, 0.604, 0.045], [0.112, 0.082, 0.11]], [[0, 0.606, 0.13], [0.064, 0.05, 0.078]], [[0, 0.604, 0.182], [0.032, 0.028, 0.032]]],
  otaria: [[[0, 0.686, -0.012], [0.206, 0.182, 0.186]], [[0.092, 0.606, 0.034], [0.128, 0.094, 0.126]], [[0, 0.61, 0.122], [0.104, 0.076, 0.098]], [[0, 0.628, 0.182], [0.074, 0.05, 0.048]]],
  austral: [[[0, 0.682, -0.012], [0.206, 0.182, 0.186]], [[0.09, 0.608, 0.03], [0.12, 0.09, 0.116]], [[0, 0.614, 0.12], [0.078, 0.06, 0.096]], [[0, 0.62, 0.182], [0.046, 0.037, 0.042], 0.06]],
  owl: [[[0, 0.676, -0.014], [0.22, 0.196, 0.18]], [[0.082, 0.676, 0.07], [0.13, 0.142, 0.092]], [[0, 0.6, 0.1], [0.086, 0.09, 0.07]], [[0, 0.655, 0.155], [0.018, 0.07, 0.034], 0.05]],
};
export const isCarved = (species: Species): species is Carved => species in FORMS;

/** Distancia (aproximada) a la superficie del animal. */
function distance(blobs: Blob[], x: number, y: number, z: number): number {
  let d = 9;
  const ax = Math.abs(x);
  for (const [[cx, cy, cz], [rx, ry, rz], melt = 0.075] of blobs) {
    const [px, py, pz] = [(ax - cx) / rx, (y - cy) / ry, (z - cz) / rz];
    const k = Math.hypot(px, py, pz);
    const e = k * (k - 1) / Math.max(1e-4, Math.hypot(px / rx, py / ry, pz / rz));
    const h = Math.max(melt - Math.abs(d - e), 0) / melt;
    d = Math.min(d, e) - h * h * melt * 0.25;
  }
  return d;
}

/** Profundidad de la piel en ese punto de la cara, y hacia dónde mira. */
const depths = new Map<string, number>();
export function carvedDepth(species: Carved, x: number, y: number): number {
  // La cara es simétrica y los rasgos caen siempre en los mismos puntos.
  const key = `${species}${Math.abs(x).toFixed(4)},${y.toFixed(4)}`;
  const known = depths.get(key);
  if (known !== undefined) return known;
  const z = measure(species, x, y);
  if (depths.size < 4000) depths.set(key, z);
  return z;
}
function measure(species: Carved, x: number, y: number): number {
  let z = 0.4;
  for (let i = 0; i < 40; i++) {
    const d = distance(FORMS[species], x, y, z);
    if (d < 0.0006) break;
    z -= d * 0.85;
    if (z < -0.05) return 0.02;
  }
  return z;
}
export function carvedNormal(species: Carved, x: number, y: number, z: number, out = new THREE.Vector3()) {
  const e = 0.004;
  const blobs = FORMS[species];
  return out.set(
    distance(blobs, x + e, y, z) - distance(blobs, x - e, y, z),
    distance(blobs, x, y + e, z) - distance(blobs, x, y - e, z),
    distance(blobs, x, y, z + e) - distance(blobs, x, y, z - e),
  ).normalize();
}

/** Anillos en torno al hocico: más juntos delante, que es donde se mira. */
const [RINGS, SIDES] = [26, 30];
const shapes = new Map<Carved, { position: Float32Array; normal: Float32Array }>();
let index: number[] | null = null;
function carve(species: Carved) {
  const known = shapes.get(species);
  if (known) return known;
  const blobs = FORMS[species];
  const position = new Float32Array((RINGS + 1) * (SIDES + 1) * 3);
  const normal = new Float32Array(position.length);
  const [dir, n] = [new THREE.Vector3(), new THREE.Vector3()];
  for (let i = 0, at = 0; i <= RINGS; i++) {
    const theta = Math.PI * (i / RINGS) ** 1.35;
    for (let j = 0; j <= SIDES; j++, at += 3) {
      const phi = (j / SIDES) * Math.PI * 2;
      dir.set(Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta));
      let t = 0.5;
      for (let k = 0; k < 48; k++) {
        const d = distance(blobs, CENTER.x + dir.x * t, CENTER.y + dir.y * t, CENTER.z + dir.z * t);
        if (Math.abs(d) < 0.0004) break;
        t -= d * 0.8;
      }
      const [x, y, z] = [CENTER.x + dir.x * t, CENTER.y + dir.y * t, CENTER.z + dir.z * t];
      carvedNormal(species, x, y, z, n);
      position.set([x, y, z], at);
      normal.set([n.x, n.y, n.z], at);
    }
  }
  const made = { position, normal };
  shapes.set(species, made);
  return made;
}

const smooth = (a: number, b: number, v: number) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Mancha ovalada de borde blando: 1 dentro y 0 fuera. */
const spot = (x: number, y: number, cx: number, cy: number, rx: number, ry: number, edge = 0.35) => 1 - smooth(1 - edge, 1 + edge, Math.hypot((x - cx) / rx, (y - cy) / ry));

type Coat = (x: number, y: number, z: number, mix: (color: string, amount: number) => void, l: RabbitLook) => void;
/** Marcas de siempre: parche, estrella, manchas y antifaz. */
const markings: Coat = (x, y, z, mix, l) => {
  if (l.marking === "patch" && z > -0.05) mix(l.mark, spot(x, y, 0.105, 0.69, 0.085, 0.09, 0.16));
  if (l.marking === "blaze" && z > 0) mix(l.light, spot(x, y, 0, 0.76, 0.036, 0.15, 0.25));
  if (l.marking === "mask") mix(l.mark, smooth(0.655, 0.69, y + Math.abs(x) * 0.12) * 0.95);
  if (l.marking === "spots") { mix(l.mark, spot(x, y, -0.12, 0.8, 0.075, 0.06, 0.16) * smooth(-0.08, -0.03, z)); mix(l.mark, spot(z, y, -0.08, 0.7, 0.09, 0.085, 0.16) * (x > 0 ? 1 : 0)); }
};
const chin = (x: number, y: number, z: number, high: number, wide = 0.15) => (1 - smooth(high - 0.018, high + 0.018, y)) * smooth(-0.02, 0.05, z) * (1 - smooth(wide * 0.8, wide * 1.2, Math.abs(x)));

const COATS: Record<Carved, Coat> = {
  rabbit(x, y, z, mix, l) {
    if (l.native) mix(l.native.coat, smooth(0.7, 0.82, y - z * 0.35));
    markings(x, y, z, mix, l);
    mix(l.light, chin(x, y, z, 0.604, 0.1));
    if (l.native) mix(l.light, spot(Math.abs(x), y, 0.098, 0.67, 0.046, 0.054, 0.3) * smooth(0, 0.05, z) * 0.85);
  },
  mouse(x, y, z, mix, l) { markings(x, y, z, mix, l); mix(l.light, chin(x, y, z, 0.6, 0.13)); },
  // Lomo entrecano, línea oscura en el hocico y barbilla clara.
  vizcacha(x, y, z, mix, l) {
    mix(l.mark, smooth(0.72, 0.9, y - z * 0.4) * 0.45);
    mix(l.mark, spot(x, y, 0, 0.665, 0.03, 0.075, 0.5) * smooth(0.12, 0.17, z) * 0.16);
    mix(l.light, spot(Math.abs(x), y, 0.1, 0.71, 0.07, 0.05, 0.4) * smooth(0.05, 0.12, z) * 0.5);
    mix(l.light, chin(x, y, z, 0.6, 0.17));
    markings(x, y, z, mix, l);
  },
  chinchilla(x, y, z, mix, l) {
    mix(l.mark, smooth(0.7, 0.88, y - z * 0.35) * 0.55);
    mix(l.light, spot(Math.abs(x), y, 0.112, 0.69, 0.075, 0.07, 0.4) * smooth(0.02, 0.1, z) * 0.55);
    mix(l.light, chin(x, y, z, 0.606, 0.2));
  },
  // Mara: rostro largo, pómulo acanelado y barbilla blanca.
  mara(x, y, z, mix, l) {
    mix(l.mark, smooth(0.73, 0.86, y - z * 0.3) * 0.5);
    mix(l.native?.coat ?? l.fur, spot(Math.abs(x), y, 0.13, 0.61, 0.09, 0.07, 0.6) * 0.5 * smooth(-0.06, 0.02, z));
    mix(l.light, spot(Math.abs(x), y, 0.112, 0.715, 0.052, 0.052, 0.35) * smooth(0, 0.06, z) * 0.75);
    mix(l.mark, spot(x, y, 0, 0.655, 0.05, 0.06, 0.5) * smooth(0.12, 0.17, z) * 0.12);
    mix(l.light, chin(x, y, z, 0.578, 0.12));
  },
  // Culpeo y chilla: máscara de color, frente entrecana y mejillas blancas.
  fox(x, y, z, mix, l) {
    if (l.native) mix(l.native.coat, smooth(0.73, 0.83, y - z * 0.3) * 0.85);
    mix(l.mark, spot(Math.abs(x), y, 0.047, 0.636, 0.018, 0.034, 0.5) * smooth(0.12, 0.16, z) * 0.16);
    const cheek = 0.606 + Math.max(0, Math.abs(x) - 0.06) * 0.42;
    mix(l.light, (1 - smooth(cheek - 0.012, cheek + 0.012, y)) * smooth(-0.06, 0, z));
  },
  // Quiltro: de todo un poco. Hocico claro, estrella y un ojo de otro color.
  dog(x, y, z, mix, l) {
    if (l.marking !== "blaze" && l.marking !== "none") mix(l.mark, spot(x, y, 0.115, 0.7, 0.09, 0.105, 0.16) * smooth(-0.08, -0.04, z));
    if (l.marking === "spots") mix(l.mark, spot(x, y, -0.13, 0.82, 0.08, 0.05, 0.2) * smooth(-0.08, -0.03, z));
    if (l.marking === "none" || l.marking === "blaze") mix(l.mark, smooth(0.74, 0.84, y - z * 0.35) * 0.5);
    if (l.marking === "blaze") mix(l.light, spot(x, y, 0, 0.75, 0.032, 0.15, 0.3) * smooth(0, 0.05, z));
    mix(l.light, spot(Math.abs(x), y, 0.066, 0.752, 0.026, 0.018, 0.4) * smooth(0.05, 0.1, z) * 0.8);
    mix(l.light, Math.max(chin(x, y, z, 0.612, 0.13), spot(x, y, 0, 0.61, 0.072, 0.05, 0.3) * smooth(0.12, 0.16, z)));
  },
  // Colocolo: pómulos claros y frente más oscura; las rayas van aparte.
  cat(x, y, z, mix, l) {
    mix(l.native?.coat ?? l.mark, smooth(0.74, 0.86, y - z * 0.35) * (l.native ? 0.8 : 0.35));
    if (l.marking === "patch") mix(l.mark, spot(x, y, -0.1, 0.72, 0.1, 0.1, 0.16) * smooth(0, 0.05, z));
    if (l.marking === "mask") mix(l.mark, smooth(0.7, 0.74, y) * 0.8);
    mix(l.light, spot(Math.abs(x), y, 0.1, 0.675, 0.062, 0.06, 0.35) * smooth(0, 0.06, z) * 0.7);
    mix(l.light, chin(x, y, z, 0.624, 0.12));
  },
  // Coipo: hocico blanco y pelo áspero, más oscuro arriba.
  beaver(x, y, z, mix, l) {
    mix(l.native?.coat ?? l.mark, smooth(0.7, 0.85, y - z * 0.3) * 0.6);
    mix("#f4ede0", Math.max(chin(x, y, z, 0.585, 0.12), spot(x, y, 0, 0.6, 0.082, 0.05, 0.35) * smooth(0.12, 0.17, z)));
    mix(l.light, spot(Math.abs(x), y, 0.16, 0.6, 0.06, 0.05, 0.6) * 0.5 * smooth(-0.04, 0.04, z));
  },
  koala(x, y, z, mix, l) { mix(l.mark, smooth(0.76, 0.88, y) * 0.35); mix(l.light, chin(x, y, z, 0.592, 0.13)); },
  // Monito del monte: anteojos oscuros y una raya clara entre los ojos.
  monito(x, y, z, mix, l) {
    mix(l.native?.coat ?? l.mark, smooth(0.72, 0.86, y - z * 0.3) * 0.7);
    mix(l.light, chin(x, y, z, 0.606, 0.15));
    mix(l.mark, spot(Math.abs(x), y, 0.1, 0.688, 0.06, 0.062, 0.35) * smooth(0, 0.06, z) * 0.9);
    mix(l.light, spot(x, y, 0, 0.74, 0.018, 0.08, 0.6) * 0.5 * smooth(0, 0.08, z));
  },
  otaria(x, y, z, mix, l) {
    mix(l.light, spot(x, y, 0, 0.61, 0.1, 0.06, 0.45) * smooth(0.08, 0.16, z) * 0.75);
    mix(l.mark, (1 - smooth(0.02, 0.12, z)) * 0.55);
    mix(l.mark, spot(Math.abs(x), y, 0.1, 0.7, 0.05, 0.045, 0.6) * 0.4 * smooth(0, 0.08, z));
  },
  austral(x, y, z, mix, l) {
    mix(l.mark, smooth(0.7, 0.84, y - z * 0.3) * 0.6);
    mix(l.light, Math.max(chin(x, y, z, 0.6, 0.12), spot(x, y, 0, 0.62, 0.06, 0.034, 0.5) * smooth(0.14, 0.2, z) * 0.7));
    mix(l.light, spot(Math.abs(x), y, 0.095, 0.732, 0.05, 0.02, 0.6) * 0.45 * smooth(0, 0.08, z));
  },
  // Lechuza: disco en forma de corazón, ribete tostado y nuca dorada.
  owl(x, y, z, mix, l) {
    const heart = owlHeart(x, y);
    const front = smooth(0.03, 0.07, z);
    mix(l.native?.coat ?? l.mark, 1);
    mix("#b98544", (1 - smooth(1.02, 1.2, heart)) * front);
    mix(l.light, (1 - smooth(0.93, 1.02, heart)) * front);
    mix("#e6c39a", spot(Math.abs(x), y, 0.046, 0.664, 0.024, 0.036, 0.6) * front * 0.8);
  },
};
/** Menos de 1 dentro del corazón de la cara. */
export function owlHeart(x: number, y: number): number {
  const ax = Math.abs(x);
  const lobe = Math.hypot((ax - 0.076) / 0.098, (y - 0.71) / 0.092);
  const v = y < 0.72 ? Math.max(ax / Math.max(0.001, 0.174 * Math.sqrt(Math.max(0, (y - 0.545) / 0.165))), (0.72 - y) / 0.176) : 9;
  return Math.min(lobe, v);
}

/** Cabeza pintada, lista para unir a las demás piezas. */
export function carvedHead(l: RabbitLook): THREE.BufferGeometry {
  const species = (l.species ?? "rabbit") as Carved;
  const { position, normal } = carve(species);
  const color = new Float32Array(position.length);
  const base = new THREE.Color();
  // Leer un color escrito es lento: cada tono se lee una vez por cabeza.
  const tones = new Map<string, THREE.Color>();
  const read = (hex: string) => { let c = tones.get(hex); if (!c) tones.set(hex, c = new THREE.Color(hex)); return c; };
  const mix = (hex: string, amount: number) => { if (amount > 0.004) base.lerp(read(hex), Math.min(1, amount)); };
  for (let i = 0; i < position.length; i += 3) {
    base.copy(read(l.fur));
    COATS[species](position[i], position[i + 1], position[i + 2], mix, l);
    color.set([base.r, base.g, base.b], i);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(position.slice(), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normal.slice(), 3));
  g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  if (!index) {
    index = [];
    for (let i = 0; i < RINGS; i++) for (let j = 0; j < SIDES; j++) {
      const a = i * (SIDES + 1) + j, b = a + SIDES + 1;
      index.push(a, b, b + 1, a, b + 1, a + 1);
    }
  }
  g.setIndex(index);
  return g;
}

/** Giro que tumba una pieza sobre la piel: su cara mira hacia fuera, con `roll` de giro propio. */
export function onSkin(species: Carved, x: number, y: number, lift = 0, roll = 0): [V3, V3] {
  const z = carvedDepth(species, x, y);
  const n = carvedNormal(species, x, y, z);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), roll));
  const e = new THREE.Euler().setFromQuaternion(q);
  return [[x + n.x * lift, y + n.y * lift, z + n.z * lift], [e.x, e.y, e.z]];
}
