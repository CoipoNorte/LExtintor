import * as THREE from "three";
import { DARK, PINK, type V3, box, capsule, dot, ear3, merge, muzzle, piece, ring, round, sphere, spike } from "./critterShapes";

/**
 * Fauna de Chile: cada animal con su silueta, sus colores y su manera de
 * estar. Miran hacia +z y pisan en y = 0. Los huesos (cabeza, cola, patas y
 * alas) se mueven en `poseFauna`.
 */
export type FaunaId = "choique" | "coipo" | "chinchilla" | "llama" | "lobo" | "andino" | "chilla" | "condor" | "pinguino" | "chungungo" | "degu" | "culpeo" | "aguila"
  | "puma" | "lechuza" | "quique" | "carpintero" | "colocolo" | "rana" | "zorrillo" | "guina" | "huillin" | "martin" | "monito" | "pudu" | "darwin" | "cisne" | "huemul" | "elefante"
  | "queltehue" | "loica" | "tiuque" | "choroy" | "picaflor" | "lagartija" | "pelicano" | "pilpilen" | "jaiba" | "guanaco" | "vizcacha" | "flamenco" | "garza";
/** Pasea, se queda en su sitio, está posado en alto, nada o descansa tumbado. */
export type FaunaMode = "walk" | "perch" | "swim" | "rest";
type Bone = "body" | "head" | "tail" | "l0" | "l1" | "l2" | "l3" | "w0" | "w1";

export interface FaunaKind {
  id: FaunaId; name: string; latin: string; mode: FaunaMode;
  /** Sitio que ocupa, en metros, y pasos por segundo. */
  room: number; pace: number;
  /** Cuántos van juntos. */
  herd?: number;
  fact: string;
  sculpt: (k: Sculpt) => void;
}

/** Junta piezas por hueso; cada hueso acaba siendo una sola malla. */
class Sculpt {
  readonly bones = new Map<Bone, { at: V3; parts: THREE.BufferGeometry[] }>([["body", { at: [0, 0, 0], parts: [] }]]);
  bone(name: Bone, at: V3) { this.bones.set(name, { at, parts: [] }); }
  add(bone: Bone, geometry: THREE.BufferGeometry, color: string, pos: V3, scale: V3, rot?: V3) {
    this.bones.get(bone)!.parts.push(piece(geometry, color, pos, scale, rot));
  }
}

type EarStyle = "point" | "round" | "leaf";
interface Quad {
  fur: string; belly: string; feet: string;
  /** Largo de pata y medio ancho, alto y largo del cuerpo. */
  leg: number; body: V3; thick?: number;
  /** Largo del cuello y cuánto se inclina hacia delante. */
  neck: [number, number]; neckWidth?: number;
  head: number; snout: [width: number, length: number, color?: string]; nose?: string; eye?: number;
  ear: [style: EarStyle, width: number, height: number, inner?: string, tip?: string];
  /** Largo, grosor, elevación (radianes) y punta. */
  tail?: [length: number, thick: number, lift: number, tip?: string, rings?: string];
}

function eyes(k: Sculpt, x: number, y: number, z: number, size: number, turn = 0.6) {
  for (const s of [-1, 1]) {
    k.add("head", dot, DARK, [s * x, y, z], [size * 0.8, size, size * 0.6], [0, s * turn, 0]);
    k.add("head", dot, "#ffffff", [s * x + size * 0.24, y + size * 0.4, z + size * 0.45], [size * 0.24, size * 0.26, size * 0.2]);
  }
}

/** Manchas sobre el lomo y los flancos, en espiral regular. */
function spots(k: Sculpt, color: string, center: V3, r: V3, count: number, size: V3) {
  for (let i = 0; i < count; i++) {
    const s = i % 2 ? 1 : -1;
    const up = 0.18 + ((i * 0.618) % 1) * 1.2;
    const z = -0.82 + (i / (count - 1)) * 1.64;
    const flat = Math.sqrt(Math.max(0, 1 - z * z));
    k.add("body", dot, color, [center[0] + s * Math.cos(up) * r[0] * flat, center[1] + Math.sin(up) * r[1] * flat, center[2] + z * r[2]], [size[0] * (0.5 + Math.sin(up) * 0.5), size[1], size[2]], [0, 0, s * (up - Math.PI / 2)]);
  }
}

/** Cuadrúpedo: del zorro a la llama, según las medidas. */
function quad(k: Sculpt, q: Quad) {
  const [w, h, l] = q.body;
  const y = q.leg + h * 0.62;
  const thick = q.thick ?? w * 0.3;
  k.add("body", round, q.fur, [0, y, 0], [w, h, l]);
  k.add("body", sphere, q.fur, [0, y + h * 0.06, l * 0.5], [w * 0.94, h * 0.98, l * 0.55]);
  k.add("body", sphere, q.fur, [0, y + h * 0.04, -l * 0.5], [w * 0.98, h, l * 0.54]);
  k.add("body", sphere, q.belly, [0, y - h * 0.3, l * 0.08], [w * 0.84, h * 0.76, l * 0.88]);
  for (let i = 0; i < 4; i++) {
    const sx = i % 2 ? 1 : -1;
    const front = i < 2;
    const bone = `l${i}` as Bone;
    k.bone(bone, [sx * w * 0.6, q.leg + h * 0.2, front ? l * 0.62 : -l * 0.62]);
    k.add(bone, sphere, q.fur, [0, 0, 0], [thick * 1.45, h * 0.5, thick * (front ? 1.7 : 2.3)]);
    const long = q.leg + h * 0.2;
    k.add(bone, capsule, q.fur, [0, -long * 0.5, 0], [thick, long * 0.25, thick]);
    k.add(bone, sphere, q.feet, [0, -long + thick * 0.62, thick * 0.4], [thick * 1.12, thick * 0.66, thick * 1.5]);
  }
  const [len, tilt] = q.neck;
  const base: V3 = [0, y + h * 0.35, l * 0.72];
  const top: V3 = [0, base[1] + Math.cos(tilt) * len, base[2] + Math.sin(tilt) * len];
  const nw = q.neckWidth ?? q.head * 0.62;
  k.add("body", capsule, q.fur, [0, (base[1] + top[1]) / 2, (base[2] + top[2]) / 2], [nw, len * 0.25 + nw * 0.5, nw], [tilt, 0, 0]);
  k.bone("head", top);
  const r = q.head;
  k.add("head", round, q.fur, [0, r * 0.35, r * 0.2], [r, r * 0.92, r]);
  const [sw, sl, sc] = q.snout;
  const front = r * 0.85 + sl;
  k.add("head", muzzle, sc ?? q.fur, [0, r * 0.12, r * 0.75 + sl * 0.45], [sw, sl * 1.1, sw * 0.8], [Math.PI / 2 + 0.1, 0, 0]);
  k.add("head", sphere, q.belly, [0, -r * 0.1, r * 0.7 + sl * 0.3], [sw * 0.86, sw * 0.5, sl * 0.72]);
  k.add("head", sphere, sc ?? q.fur, [0, r * 0.06, front - sw * 0.2], [sw * 0.6, sw * 0.5, sw * 0.42]);
  k.add("head", dot, q.nose ?? "#2a2022", [0, r * 0.06 + sw * 0.36, front + sw * 0.06], [sw * 0.36, sw * 0.26, sw * 0.24]);
  eyes(k, r * 0.5, r * 0.5, r * 1.0, (q.eye ?? 1) * r * 0.2);
  const [style, ew, eh, inner = q.belly, tip] = q.ear;
  for (const s of [-1, 1]) {
    const lean = style === "leaf" ? -s * 0.75 : -s * 0.25;
    const at: V3 = [s * r * (style === "round" ? 0.72 : 0.56), r * (style === "round" ? 1.02 : 1.05), 0];
    const place = (g: THREE.BufferGeometry, color: string, up: number, z: number, scale: V3) => k.add("head", g, color, [at[0] - Math.sin(lean) * up, at[1] + Math.cos(lean) * up, at[2] + z], scale, [0, 0, lean]);
    const shape = style === "point" ? ear3 : sphere;
    const size = style === "point" ? eh : eh * 0.5;
    place(shape, q.fur, eh * 0.36, 0, [ew, size, ew * 0.42]);
    place(shape, inner, eh * 0.32, ew * 0.24, [ew * 0.62, size * 0.72, ew * 0.3]);
    if (tip) place(sphere, tip, eh * 0.72, 0, [ew * 0.4, eh * 0.2, ew * 0.3]);
  }
  if (q.tail) {
    const [tl, tt, lift, tip, bands] = q.tail;
    k.bone("tail", [0, y + h * 0.3, -l * 0.9]);
    const n = 5;
    for (let i = 0; i < n; i++) {
      const a = lift + (i / n) * 0.35;
      const d = tl * (i + 0.6) / n;
      const fat = tt * (0.72 + Math.sin((i + 0.8) / n * Math.PI) * 0.38);
      k.add("tail", sphere, i === n - 1 && tip ? tip : q.fur, [0, Math.sin(a) * d, -Math.cos(a) * d], [fat, fat, tl / n * 0.95], [a, 0, 0]);
      if (bands) k.add("tail", sphere, bands, [0, Math.sin(a) * (d + tl * 0.05), -Math.cos(a) * (d + tl * 0.05)], [fat * 1.05, fat * 1.05, tl / n * 0.24], [a, 0, 0]);
    }
  }
  return { y, top, r, front };
}

/** Bigotes a los dos lados del hocico. */
function whiskers(k: Sculpt, y: number, z: number, len: number, color = "#fff6e6") {
  for (const s of [-1, 1]) for (const dy of [0.35, 0, -0.35]) k.add("head", box, color, [s * len * 0.62, y + dy * len * 0.3, z], [len, 0.005, 0.005], [0, s * 0.35, s * dy * 0.5]);
}

interface Bird {
  coat: string; chest: string; wing: string; legs: string; beak: string; head: string;
  leg: number; body: V3; pitch: number; neck: [length: number, tilt: number, width: number, color?: string];
  headSize: number; bill: [width: number, length: number, droop?: number]; tail: [length: number, width: number, color?: string]; eye?: string;
}
/** Ave: cuerpo inclinado, cuello, pico, dos patas y alas plegadas. */
function bird(k: Sculpt, b: Bird) {
  const [w, h, l] = b.body;
  const y = b.leg + h * 0.75;
  const tip: V3 = [-b.pitch, 0, 0];
  k.add("body", round, b.coat, [0, y, 0], [w, h, l], tip);
  k.add("body", sphere, b.chest, [0, y - h * 0.12, l * 0.22], [w * 0.88, h * 0.9, l * 0.84], tip);
  if (b.leg > 0.01) for (const [i, s] of [-1, 1].entries()) {
    const bone = `l${i}` as Bone;
    k.bone(bone, [s * w * 0.42, b.leg + h * 0.12, 0]);
    k.add(bone, capsule, b.legs, [0, -(b.leg + h * 0.12) * 0.5, 0], [w * 0.09 + 0.008, (b.leg + h * 0.12) * 0.25, w * 0.09 + 0.008]);
    for (const a of [-0.5, 0, 0.5]) k.add(bone, capsule, b.legs, [Math.sin(a) * 0.04, -(b.leg + h * 0.12) + 0.012, 0.035 + Math.cos(a) * 0.012], [0.01, 0.02 + w * 0.04, 0.009], [Math.PI / 2, a, 0]);
  }
  for (const [i, s] of [-1, 1].entries()) {
    const bone = `w${i}` as Bone;
    k.bone(bone, [s * w * 0.82, y + h * 0.42, l * 0.18]);
    k.add(bone, sphere, b.wing, [s * w * 0.12, -h * 0.42, -l * 0.3], [w * 0.24, h * 0.62, l * 0.92], [-b.pitch * 0.9, 0, 0]);
  }
  k.bone("tail", [0, y - Math.sin(b.pitch) * l * 0.5, -l * 0.8]);
  k.add("tail", sphere, b.tail[2] ?? b.wing, [0, -Math.sin(b.pitch) * b.tail[0] * 0.5, -b.tail[0] * 0.5], [b.tail[1], 0.022 + w * 0.05, b.tail[0] * 0.62], [-b.pitch * 0.7, 0, 0]);
  const [nl, tilt, nw, nc] = b.neck;
  const base: V3 = [0, y + h * 0.45, l * 0.55];
  const top: V3 = [0, base[1] + Math.cos(tilt) * nl, base[2] + Math.sin(tilt) * nl];
  k.add("body", capsule, nc ?? b.coat, [0, (base[1] + top[1]) / 2, (base[2] + top[2]) / 2], [nw, nl * 0.25 + nw * 0.5, nw], [tilt, 0, 0]);
  k.bone("head", top);
  const r = b.headSize;
  k.add("head", round, b.head, [0, r * 0.4, r * 0.15], [r, r * 0.95, r * 1.08]);
  const [bw, bl, droop = 0.1] = b.bill;
  k.add("head", spike, b.beak, [0, r * 0.28 - Math.sin(droop) * bl * 0.4, r * 1.05 + bl * 0.42], [bw, bl, bw * 0.9], [Math.PI / 2 + droop, 0, 0]);
  eyes(k, r * 0.66, r * 0.56, r * 0.82, r * 0.17, 0.9);
  if (b.eye) for (const s of [-1, 1]) k.add("head", dot, b.eye, [s * r * 0.63, r * 0.56, r * 0.79], [r * 0.2, r * 0.25, r * 0.14], [0, s * 0.9, 0]);
  return { y, top, r };
}

/** Foca grande tumbada: cuerpo en huso, aletas y pecho levantado. */
function seal(k: Sculpt, o: { fur: string; belly: string; flipper: string; size: number; fat: number; head: number }) {
  const { size: s, fat } = o;
  for (const [z, y, r] of [[-0.86, 0.13, 0.15], [-0.5, 0.2, 0.24], [-0.05, 0.27, 0.31], [0.36, 0.36, 0.31], [0.6, 0.5, 0.25]] as const) k.add("body", round, o.fur, [0, y * s * (0.6 + fat * 0.4), z * s], [r * s * fat, r * s * 0.9 * fat, 0.4 * s]);
  k.add("body", sphere, o.belly, [0, 0.3 * s, 0.5 * s], [0.22 * s * fat, 0.26 * s * fat, 0.36 * s]);
  for (const [i, side] of [-1, 1].entries()) {
    const bone = `l${i}` as Bone;
    k.bone(bone, [side * 0.24 * s * fat, 0.22 * s, 0.4 * s]);
    k.add(bone, sphere, o.flipper, [side * 0.16 * s, -0.17 * s, 0.03 * s], [0.22 * s, 0.035 * s, 0.11 * s], [0.1, side * -0.35, side * -0.62]);
  }
  k.bone("tail", [0, 0.1 * s, -1.12 * s]);
  for (const side of [-1, 1]) k.add("tail", sphere, o.flipper, [side * 0.09 * s, 0, -0.14 * s], [0.075 * s, 0.03 * s, 0.2 * s], [0, side * -0.4, 0]);
  k.bone("head", [0, 0.72 * s, 0.7 * s]);
  const r = o.head * s;
  k.add("head", round, o.fur, [0, r * 0.3, r * 0.2], [r, r * 0.92, r * 1.08]);
  k.add("head", sphere, o.belly, [0, r * 0.02, r * 1.02], [r * 0.6, r * 0.44, r * 0.46]);
  eyes(k, r * 0.52, r * 0.58, r * 0.98, r * 0.17);
  whiskers(k, r * 0.02, r * 1.3, r * 0.7);
  return r;
}

const FOX = { leg: 0.3, body: [0.15, 0.16, 0.3] as V3, neck: [0.13, 0.7] as [number, number], head: 0.145, snout: [0.062, 0.12] as [number, number, string?], ear: ["point", 0.066, 0.19] as [EarStyle, number, number] };
const CAT = { leg: 0.2, body: [0.13, 0.14, 0.27] as V3, neck: [0.1, 0.65] as [number, number], head: 0.14, eye: 1.25, nose: "#c77a80", ear: ["point", 0.066, 0.12] as [EarStyle, number, number] };
/** Rayas de la cara de los felinos y anillos en las patas. */
function tabby(k: Sculpt, color: string, r: number, legs = true) {
  for (const s of [-1, 0, 1]) k.add("head", capsule, color, [s * r * 0.3, r * 1.16 - Math.abs(s) * r * 0.05, r * 0.5], [r * 0.07, r * 0.13, r * 0.06], [-0.8, 0, s * -0.15]);
  for (const s of [-1, 1]) for (const d of [0, 0.3]) k.add("head", capsule, color, [s * r * 0.88, r * (0.1 + d), r * 0.45], [r * 0.05, r * 0.14, r * 0.06], [0, 0, Math.PI / 2 + s * 0.2]);
  if (legs) for (let i = 0; i < 4; i++) for (const y of [-0.09, -0.15]) k.add(`l${i}` as Bone, sphere, color, [0, y, 0], [0.047, 0.012, 0.047]);
}
const deer = (k: Sculpt, q: Partial<Quad> & Pick<Quad, "fur" | "belly" | "leg" | "body" | "neck" | "head">) => quad(k, {
  feet: "#3a2a22", snout: [q.head * 0.5, q.head * 0.95], ear: ["leaf", q.head * 0.42, q.head * 1.45, "#e8cdb8"], tail: [0.09, 0.035, -0.9], eye: 1.15, thick: q.body[0] * 0.2, ...q,
});
/** Tronco seco o poste: percha que forma parte del animal. */
function post(k: Sculpt, h: number, r: number, color = "#7a5f48") {
  k.add("body", muzzle, color, [0, h / 2, 0], [r * 1.25, h, r * 1.25]);
  k.add("body", sphere, "#a58a68", [0, h - 0.01, 0], [r * 0.72, 0.03, r * 0.72]);
  k.add("body", sphere, "#6f8a4a", [r * 0.7, 0.05, r * 0.5], [r * 0.9, 0.07, r * 0.8]);
}
/** Sube el animal ya hecho hasta lo alto de su percha. */
function raise(k: Sculpt, h: number, z: number, make: () => void) {
  const { parts } = k.bones.get("body")!;
  const before = parts.length;
  make();
  for (const part of parts.slice(before)) part.translate(0, h, z);
  for (const [name, bone] of k.bones) if (name !== "body") bone.at = [bone.at[0], bone.at[1] + h, bone.at[2] + z];
}

export const FAUNA: readonly FaunaKind[] = [
  { id: "pudu", name: "Pudú", latin: "Pudu puda", mode: "walk", room: 0.4, pace: 0.6, fact: "Uno de los ciervos más pequeños del mundo: apenas llega a la rodilla. Cuando se asusta, corre en zigzag.",
    sculpt: (k) => {
      const { r } = deer(k, { fur: "#8f5637", belly: "#b98560", leg: 0.27, body: [0.125, 0.14, 0.225], neck: [0.19, 0.42], neckWidth: 0.07, head: 0.11, snout: [0.046, 0.085], ear: ["leaf", 0.046, 0.14, "#e8cdb8"], thick: 0.026 });
      for (const s of [-1, 1]) k.add("head", spike, "#6b5140", [s * r * 0.4, r * 1.4, 0], [0.016, 0.1, 0.016], [-0.2, 0, -s * 0.12]);
    } },
  { id: "huemul", name: "Huemul", latin: "Hippocamelus bisulcus", mode: "walk", room: 0.62, pace: 0.7, fact: "Está en el escudo de Chile, junto al cóndor, y en peligro de extinción. Un incendio puede dejarlo sin valle.",
    sculpt: (k) => {
      const { r } = deer(k, { fur: "#8a6a4d", belly: "#c9ae8c", leg: 0.52, body: [0.24, 0.26, 0.44], neck: [0.36, 0.42], neckWidth: 0.12, head: 0.16, tail: [0.13, 0.05, -0.9, "#fff6e8"] });
      for (const s of [-1, 1]) {
        k.add("head", capsule, "#cbb08a", [s * 0.1, r * 1.75, -0.03], [0.02, 0.085, 0.02], [-0.25, 0, -s * 0.35]);
        k.add("head", capsule, "#cbb08a", [s * 0.12, r * 1.72, 0.06], [0.016, 0.05, 0.016], [0.75, 0, -s * 0.3]);
        // La máscara oscura en Y de la cara.
        k.add("head", capsule, "#4b3728", [s * r * 0.24, r * 0.72, r * 0.98], [0.013, 0.03, 0.012], [-0.5, 0, -s * 0.35]);
      }
      k.add("head", capsule, "#4b3728", [0, r * 0.42, r * 1.24], [0.018, 0.04, 0.014], [-1.2, 0, 0]);
    } },
  { id: "llama", name: "Llama", latin: "Lama glama", mode: "walk", room: 0.62, pace: 0.55, herd: 2, fact: "Desciende del guanaco y lleva miles de años trabajando con la gente del altiplano. Si se enfada, escupe. Con puntería.",
    sculpt: (k) => {
      const { r, y } = quad(k, { fur: "#f3e6d0", belly: "#fff8ea", feet: "#6b4a35", leg: 0.46, body: [0.28, 0.29, 0.42], thick: 0.066, neck: [0.6, 0.16], neckWidth: 0.12, head: 0.15, snout: [0.085, 0.1, "#fff8ea"], ear: ["point", 0.045, 0.2, "#e9b9a6"], tail: [0.16, 0.07, 0.5] });
      // Vellón en mechones, manta tejida y pompones en las orejas.
      for (let i = 0; i < 16; i++) { const a = i * 2.4; k.add("body", sphere, i % 3 ? "#f3e6d0" : "#e6d3b4", [Math.cos(a) * 0.24, y - 0.1 + Math.sin(a) * 0.08, -0.36 + i * 0.048], [0.09, 0.12, 0.09]); }
      k.add("body", sphere, "#a65a3a", [0, y + 0.05, -0.34], [0.25, 0.25, 0.2]);
      k.add("body", sphere, "#c9402f", [0, y + 0.09, 0.02], [0.27, 0.25, 0.17]);
      for (const [dz, c] of [[-0.1, "#f2c65a"], [0, "#3f8f8a"], [0.1, "#f2c65a"]] as const) k.add("body", ring, c, [0, y + 0.09, 0.02 + dz], [0.258, 0.232, 0.06]);
      for (const s of [-1, 1]) k.add("head", sphere, s > 0 ? "#e2543f" : "#3f8f8a", [s * r * 0.95, r * 1.25, 0], [0.034, 0.034, 0.034]);
      k.add("head", sphere, "#f3e6d0", [0, r * 1.2, r * 0.2], [r * 0.62, r * 0.42, r * 0.62]);
    } },
  { id: "choique", name: "Choique", latin: "Rhea pennata", mode: "walk", room: 0.5, pace: 1, herd: 2, fact: "No vuela, pero corre a sesenta por hora. El papá empolla los huevos y cría a los pollos él solo.",
    sculpt: (k) => {
      const { y } = bird(k, { coat: "#a08d76", chest: "#c4b39a", wing: "#8d7a65", legs: "#b3a284", beak: "#8a7864", head: "#b3a18a", leg: 0.6, body: [0.27, 0.27, 0.38], pitch: -0.08, neck: [0.62, 0.22, 0.05, "#b8a78f"], headSize: 0.09, bill: [0.045, 0.12], tail: [0.18, 0.17, "#b7a68e"] });
      for (let i = 0; i < 18; i++) { const a = -1.1 + (i % 6) * 0.44; const z = -0.26 + Math.floor(i / 6) * 0.17; k.add("body", sphere, i % 2 ? "#f3ead8" : "#857260", [Math.sin(a) * 0.25, y + Math.cos(a) * 0.25, z - 0.04], [0.026, 0.02, 0.06], [0.3, 0, -a]); }
    } },
  { id: "cisne", name: "Cisne de cuello negro", latin: "Cygnus melancoryphus", mode: "swim", room: 0.5, pace: 0.4, herd: 2, fact: "El único cisne que nace en Sudamérica. Lleva a los pollitos a pasear montados en la espalda.",
    sculpt: (k) => {
      const { r, top } = bird(k, { coat: "#fffdf6", chest: "#ffffff", wing: "#f1ece0", legs: "#e3a0a0", beak: "#7f97a8", head: "#1f1c20", leg: 0, body: [0.22, 0.2, 0.38], pitch: 0.12, neck: [0.46, 0.12, 0.046, "#1f1c20"], headSize: 0.076, bill: [0.034, 0.11], tail: [0.16, 0.09, "#ffffff"] });
      k.add("head", sphere, "#d9342f", [0, r * 0.62, r * 1.18], [0.03, 0.034, 0.03]);
      k.add("body", sphere, "#1f1c20", [0, top[1] - 0.44, top[2] - 0.05], [0.066, 0.08, 0.066]);
      // Un pollito a cuestas.
      k.add("body", sphere, "#d9d4ca", [0.02, 0.4, -0.1], [0.07, 0.065, 0.09]);
      k.add("body", sphere, "#e7e2d8", [0.02, 0.485, -0.03], [0.045, 0.045, 0.045]);
      k.add("body", spike, "#4b4a50", [0.02, 0.478, 0.022], [0.013, 0.035, 0.012], [Math.PI / 2, 0, 0]);
    } },
  { id: "chilla", name: "Zorro chilla", latin: "Lycalopex griseus", mode: "walk", room: 0.4, pace: 0.85, fact: "El zorro gris de la estepa y los campos. Come ratones, insectos y fruta. Y si te descuidas, el almuerzo.",
    sculpt: (k) => { const { r } = quad(k, { ...FOX, fur: "#a59a8c", belly: "#efe6d6", feet: "#c89a6c", tail: [0.42, 0.075, -0.35, "#2f2a28"] }); foxFace(k, r, "#c89a6c", "#5a4f48"); } },
  { id: "culpeo", name: "Zorro culpeo", latin: "Lycalopex culpaeus", mode: "walk", room: 0.44, pace: 0.85, fact: "El zorro más grande de Chile, de cabeza y patas coloradas. Al comer fruta va sembrando el monte.",
    sculpt: (k) => { const { r, y } = quad(k, { ...FOX, leg: 0.34, body: [0.17, 0.18, 0.33], head: 0.155, fur: "#bf7440", belly: "#f5e6d0", feet: "#a85c30", tail: [0.48, 0.09, -0.3, "#2c2422"] }); foxFace(k, r, "#c9763c", "#6d5a4c"); k.add("body", sphere, "#8d8278", [0, y + 0.05, -0.03], [0.158, 0.155, 0.33]); } },
  { id: "darwin", name: "Zorro de Darwin", latin: "Lycalopex fulvipes", mode: "walk", room: 0.36, pace: 0.8, fact: "Pequeño, oscuro y de patas cortas. Solo vive en Chiloé y en unos pocos bosques del sur. Quedan muy pocos.",
    sculpt: (k) => { const { r } = quad(k, { ...FOX, leg: 0.2, body: [0.145, 0.15, 0.27], fur: "#4f4744", belly: "#cdbda6", feet: "#8f5434", head: 0.135, snout: [0.058, 0.09], ear: ["point", 0.06, 0.13], tail: [0.3, 0.068, -0.4, "#26201f"] }); foxFace(k, r, "#9c5a36", "#38312f"); } },
  { id: "puma", name: "Puma", latin: "Puma concolor", mode: "walk", room: 0.6, pace: 0.7, fact: "El gran felino de Chile. No ruge: ronronea, como los gatos. Casi siempre te ve él mucho antes que tú.",
    sculpt: (k) => {
      const { r } = quad(k, { leg: 0.38, body: [0.21, 0.22, 0.45], thick: 0.075, neck: [0.17, 0.75], neckWidth: 0.13, fur: "#c49a6a", belly: "#f3e4cb", feet: "#d8b688", head: 0.17, snout: [0.088, 0.055, "#f3e4cb"], nose: "#c97f7a", ear: ["round", 0.062, 0.13, "#8a6a4a"], tail: [0.62, 0.05, -0.55, "#4a382c"] });
      for (const s of [-1, 1]) k.add("head", sphere, "#5b4334", [s * r * 0.4, r * 0.2, r * 1.2], [0.026, 0.026, 0.02]);
      whiskers(k, r * 0.1, r * 1.3, 0.11);
    } },
  { id: "guina", name: "Güiña", latin: "Leopardus guigna", mode: "walk", room: 0.32, pace: 0.8, fact: "El felino más pequeño de América: pesa como un gato doméstico, o menos. Trepa de maravilla y vive en el bosque.",
    sculpt: (k) => { const q: Quad = { ...CAT, leg: 0.17, body: [0.12, 0.13, 0.25], fur: "#b98a55", belly: "#f3e3c6", feet: "#a67a48", snout: [0.062, 0.035, "#fbf0da"], tail: [0.3, 0.05, 0.25, "#2f251f", "#2f251f"], ear: ["point", 0.066, 0.12, "#e9b9a6", "#2f251f"] }; const { r, y } = quad(k, q); tabby(k, "#33261e", r); spots(k, "#33261e", [0, y, 0], [0.122, 0.135, 0.29], 30, [0.018, 0.008, 0.022]); whiskers(k, r * 0.1, r * 1.2, 0.09); } },
  { id: "andino", name: "Gato andino", latin: "Leopardus jacobita", mode: "walk", room: 0.36, pace: 0.75, fact: "Vive entre rocas, a cuatro mil metros. Su cola es casi tan larga como él y le sirve de balancín. Verlo es muchísima suerte.",
    sculpt: (k) => { const q: Quad = { ...CAT, leg: 0.21, body: [0.14, 0.15, 0.28], fur: "#b5b0a8", belly: "#f6f2ea", feet: "#a39d94", nose: "#3a3034", snout: [0.066, 0.035, "#f6f2ea"], tail: [0.54, 0.082, 0.2, "#4a3b34", "#6b5142"] }; const { r, y } = quad(k, q); tabby(k, "#6b5142", r); spots(k, "#96663f", [0, y, 0], [0.143, 0.155, 0.32], 18, [0.022, 0.009, 0.055]); whiskers(k, r * 0.1, r * 1.2, 0.1); } },
  { id: "colocolo", name: "Gato colocolo", latin: "Leopardus colocola", mode: "walk", room: 0.34, pace: 0.75, fact: "También lo llaman gato del pajonal: entre pastos altos, desaparece. Lleva las patas rayadas, como con calcetines.",
    sculpt: (k) => { const q: Quad = { ...CAT, fur: "#b7a184", belly: "#f6ead2", feet: "#a08a6e", snout: [0.064, 0.035, "#fbf2de"], ear: ["point", 0.064, 0.16, "#e9b9a6", "#3b2b22"], tail: [0.3, 0.06, 0.1, "#5b4030"] }; const { r, y } = quad(k, q); tabby(k, "#6d4126", r); spots(k, "#9c6440", [0, y, 0], [0.133, 0.145, 0.31], 14, [0.016, 0.008, 0.075]); k.add("body", capsule, "#6d4126", [0, y + 0.142, -0.04], [0.02, 0.09, 0.012], [Math.PI / 2, 0, 0]); whiskers(k, r * 0.1, r * 1.2, 0.1); } },
  { id: "quique", name: "Quique", latin: "Galictis cuja", mode: "walk", room: 0.3, pace: 1.1, herd: 2, fact: "Por eso se dice «andar hecho un quique»: es pequeño, inquieto y no se achica ante nadie. Viaja en fila con su familia.",
    sculpt: (k) => { const { r, y } = quad(k, { leg: 0.09, body: [0.085, 0.085, 0.27], thick: 0.032, neck: [0.13, 0.75], neckWidth: 0.066, fur: "#a89c86", belly: "#2c2524", feet: "#241e1e", head: 0.088, snout: [0.045, 0.045, "#2c2524"], ear: ["round", 0.032, 0.05, "#efe3c4"], tail: [0.19, 0.045, -0.15, "#cfc2a4"] }); k.add("head", sphere, "#241e1e", [0, r * 0.12, r * 0.55], [r * 0.92, r * 0.62, r * 0.76]); k.add("head", ring, "#f3e6c0", [0, r * 0.72, r * 0.3], [r * 0.84, r * 0.6, r * 0.5], [-0.7, 0, 0]); k.add("body", sphere, "#c7bb9f", [0, y + 0.03, 0], [0.074, 0.074, 0.27]); eyes(k, r * 0.52, r * 0.5, r * 1.08, r * 0.2); } },
  { id: "zorrillo", name: "Chingue", latin: "Conepatus chinga", mode: "walk", room: 0.32, pace: 0.5, fact: "El zorrillo chileno. Si levanta la cola, se acabó la conversación: su perfume dura días.",
    sculpt: (k) => { const { r, y } = quad(k, { leg: 0.1, body: [0.13, 0.13, 0.22], thick: 0.04, neck: [0.07, 0.8], fur: "#241f23", belly: "#2f292d", feet: "#1c181b", head: 0.105, snout: [0.052, 0.07], nose: "#e08f92", ear: ["round", 0.03, 0.045, "#3b3338"], tail: [0.34, 0.095, 0.95, "#ffffff"] }); for (const s of [-1, 1]) { k.add("body", capsule, "#fbf7ee", [s * 0.055, y + 0.1, -0.03], [0.026, 0.1, 0.03], [Math.PI / 2, 0, s * 0.2]); k.add("tail", sphere, "#fbf7ee", [s * 0.055, 0.15, -0.1], [0.04, 0.12, 0.05], [-0.4, 0, 0]); } k.add("head", sphere, "#fbf7ee", [0, r * 1.05, r * 0.15], [r * 0.5, r * 0.3, r * 0.62]); } },
  { id: "degu", name: "Degú", latin: "Octodon degus", mode: "walk", room: 0.24, pace: 1.1, herd: 3, fact: "Vive en colonias y hace guardia por turnos. Solo existe en Chile central: si silba, es que ha visto algo.",
    sculpt: (k) => { const { r } = quad(k, { leg: 0.05, body: [0.09, 0.1, 0.14], thick: 0.026, neck: [0.05, 0.6], fur: "#a5814f", belly: "#f2dfb6", feet: "#d9c6a8", head: 0.092, snout: [0.05, 0.03], nose: "#c98a7c", eye: 1.35, ear: ["round", 0.045, 0.085, "#c79c86"], tail: [0.24, 0.015, 0.35, "#3a2c22"] }); for (const s of [-1, 1]) k.add("head", ring, "#f0dcae", [s * r * 0.5, r * 0.5, r * 0.94], [r * 0.24, r * 0.26, r * 0.2], [0, s * 0.6, 0]); k.add("tail", sphere, "#3a2c22", [0, 0.115, -0.2], [0.028, 0.03, 0.05], [0.6, 0, 0]); whiskers(k, r * 0.1, r * 1.1, 0.07); } },
  { id: "chinchilla", name: "Chinchilla chilena", latin: "Chinchilla lanigera", mode: "walk", room: 0.24, pace: 0.9, herd: 2, fact: "De cada poro le salen más de cincuenta pelos: no hay pelaje más tupido en tierra. Casi la perdimos por él.",
    sculpt: (k) => { const { r, y } = quad(k, { leg: 0.05, body: [0.115, 0.13, 0.15], thick: 0.03, neck: [0.06, 0.5], fur: "#a7aeb8", belly: "#f7f7f4", feet: "#d9d5d2", head: 0.105, snout: [0.055, 0.025], nose: "#d99a9e", eye: 1.4, ear: ["round", 0.075, 0.17, "#e2b7b4"], tail: [0.22, 0.05, 0.75, "#6d747f"] }); k.add("body", sphere, "#8d95a1", [0, y + 0.03, -0.02], [0.104, 0.116, 0.15]); whiskers(k, r * 0.1, r * 1.1, 0.11); } },
  { id: "coipo", name: "Coipo", latin: "Myocastor coypus", mode: "walk", room: 0.36, pace: 0.5, herd: 2, fact: "Parece castor, pero mírale la cola: redonda y fina. Los dientes naranjos son de serie. Nada mejor que camina.",
    sculpt: (k) => { const { r } = quad(k, { leg: 0.08, body: [0.17, 0.17, 0.25], thick: 0.045, neck: [0.07, 0.8], neckWidth: 0.11, fur: "#7d5433", belly: "#a3764c", feet: "#4a372c", head: 0.13, snout: [0.082, 0.06, "#efe6d8"], ear: ["round", 0.036, 0.055, "#5b3f2c"], tail: [0.36, 0.02, -0.25, "#4a372c"] }); for (const s of [-1, 1]) k.add("head", box, "#f0862a", [s * 0.016, -r * 0.3, r * 1.32], [0.028, 0.06, 0.014], [-0.1, 0, 0]); whiskers(k, r * 0.05, r * 1.35, 0.13, "#ffffff"); } },
  { id: "huillin", name: "Huillín", latin: "Lontra provocax", mode: "swim", room: 0.4, pace: 0.75, fact: "La nutria de los ríos y lagos del sur. Necesita agua limpia y orillas con bosque: donde hay huillín, el río está sano.",
    sculpt: (k) => otter(k, "#6b4a35", "#d5bfa2") },
  { id: "chungungo", name: "Chungungo", latin: "Lontra felina", mode: "swim", room: 0.36, pace: 0.8, fact: "La nutria marina más pequeña del mundo. Suele vivir en la costa rocosa; este ha venido por el caldillo.",
    sculpt: (k) => { otter(k, "#4b352b", "#9c7d66"); // Trae un cangrejo.
      k.add("head", sphere, "#e2543f", [0, -0.045, 0.135], [0.05, 0.024, 0.036]); for (const s of [-1, 1]) k.add("head", sphere, "#e2543f", [s * 0.058, -0.035, 0.155], [0.02, 0.015, 0.024]); } },
  { id: "monito", name: "Monito del monte", latin: "Dromiciops gliroides", mode: "perch", room: 0.26, pace: 0, fact: "No es un mono: es un marsupial, pariente lejano de los canguros. En invierno duerme meses, hecho una bolita.",
    sculpt: (k) => { post(k, 0.5, 0.12, "#6b5340"); k.add("body", capsule, "#6b5340", [0, 0.42, 0.16], [0.045, 0.1, 0.045], [1.2, 0, 0]); raise(k, 0.48, 0, () => { const { r } = quad(k, { leg: 0.04, body: [0.095, 0.105, 0.14], thick: 0.026, neck: [0.05, 0.6], fur: "#a5815f", belly: "#f3e8d6", feet: "#e3b9a6", head: 0.1, snout: [0.05, 0.05], nose: "#d98a8c", eye: 1.5, ear: ["round", 0.045, 0.08, "#e2b0a6"], tail: [0.26, 0.04, -0.9, "#6b5340"] }); for (const s of [-1, 1]) k.add("head", dot, "#4b342a", [s * r * 0.46, r * 0.5, r * 0.86], [r * 0.34, r * 0.36, r * 0.26], [0, s * 0.6, 0]); eyes(k, r * 0.5, r * 0.5, r * 1.06, r * 0.24); }); } },
  { id: "rana", name: "Ranita de Darwin", latin: "Rhinoderma darwinii", mode: "walk", room: 0.22, pace: 0.4, herd: 2, fact: "El papá guarda los renacuajos en la garganta hasta que son ranitas. Luego abre la boca, y a vivir.",
    sculpt: (k) => {
      k.add("body", round, "#6fae3f", [0, 0.1, 0], [0.105, 0.075, 0.14], [-0.35, 0, 0]);
      k.add("body", sphere, "#f4efe0", [0, 0.075, 0.03], [0.086, 0.06, 0.11], [-0.35, 0, 0]);
      for (const [x, z] of [[0.04, -0.03], [-0.045, 0.01], [0.02, -0.08]]) k.add("body", dot, "#4a7a2c", [x, 0.158 + z * 0.36, z], [0.02, 0.012, 0.026], [-0.35, 0, 0]);
      k.bone("head", [0, 0.155, 0.1]);
      k.add("head", round, "#7cbc48", [0, 0, 0], [0.085, 0.055, 0.075]);
      k.add("head", spike, "#7cbc48", [0, 0.005, 0.1], [0.03, 0.085, 0.022], [Math.PI / 2 - 0.15, 0, 0]);
      eyes(k, 0.052, 0.045, 0.03, 0.025, 0.8);
      for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1; const front = i < 2; const bone = `l${i}` as Bone; k.bone(bone, [s * 0.085, 0.07, front ? 0.06 : -0.06]); k.add(bone, sphere, front ? "#7cbc48" : "#6fae3f", [s * 0.02, -0.015, front ? 0 : 0.02], [0.03, 0.045, front ? 0.03 : 0.075]); k.add(bone, sphere, "#2f3a28", [s * 0.035, -0.06, 0.035], [0.028, 0.01, 0.045]); }
    } },
  { id: "carpintero", name: "Carpintero negro", latin: "Campephilus magellanicus", mode: "perch", room: 0.3, pace: 0, fact: "El carpintero más grande de Sudamérica. El macho lleva la cabeza roja. Los nidos que deja vacíos los aprovechan muchos otros.",
    sculpt: (k) => { post(k, 1.35, 0.15, "#8a7460"); for (const [y, x] of [[0.8, 0.05], [1.05, -0.04], [0.55, -0.02]]) k.add("body", sphere, "#3a2c24", [x, y, 0.145], [0.03, 0.035, 0.03]); raise(k, 0.86, 0.27, () => { const { r } = bird(k, { coat: "#1d1a1f", chest: "#26222a", wing: "#141216", legs: "#4a4448", beak: "#8d8a86", head: "#d9342f", leg: 0.02, body: [0.1, 0.17, 0.1], pitch: 0.1, neck: [0.06, -0.5, 0.05], headSize: 0.075, bill: [0.022, 0.13], tail: [0.12, 0.05, "#141216"], eye: "#f2d25a" }); k.add("head", spike, "#d9342f", [0, r * 1.45, -r * 0.7], [0.035, 0.12, 0.05], [-0.9, 0, 0]); for (const s of [-1, 1]) k.add("body", sphere, "#fbf7ee", [s * 0.03, 0.12, -0.085], [0.03, 0.055, 0.02]); }); turnBack(k); } },
  { id: "martin", name: "Martín pescador", latin: "Megaceryle torquata", mode: "perch", room: 0.3, pace: 0, fact: "Se queda quieto en su rama, mira el agua y se lanza de cabeza. Vuelve con un pez, y con cara de no haber sido él.",
    sculpt: (k) => { post(k, 0.95, 0.085); raise(k, 0.94, 0, () => { const { r } = bird(k, { coat: "#5f86ab", chest: "#b5552f", wing: "#4f7599", legs: "#5a5a60", beak: "#4a4a52", head: "#5f86ab", leg: 0.05, body: [0.105, 0.125, 0.14], pitch: 0.75, neck: [0.04, 0.2, 0.085, "#fbf7ee"], headSize: 0.1, bill: [0.032, 0.2], tail: [0.15, 0.045, "#4f7599"] }); for (const [z, h] of [[0, 0.1], [-0.05, 0.11], [-0.1, 0.09]]) k.add("head", spike, "#4a6f96", [0, r * 1.4 + z * 0.3, z], [0.03, h, 0.03], [-0.55 + z * 4, 0, 0]); k.add("head", sphere, "#c9d6da", [0, r * 0.12, r * 1.95], [0.026, 0.02, 0.075], [0, 1.2, 0]); }); } },
  { id: "aguila", name: "Águila mora", latin: "Geranoaetus melanoleucus", mode: "perch", room: 0.36, pace: 0, fact: "Desde un poste ve moverse a un conejo a un kilómetro. Ayuda a que no haya plagas, sin cobrar.",
    sculpt: (k) => { post(k, 1.15, 0.1); raise(k, 1.14, 0, () => { const { r } = bird(k, { coat: "#5a6470", chest: "#f4f1ea", wing: "#6d7885", legs: "#f0b93a", beak: "#3a3a40", head: "#4b545f", leg: 0.07, body: [0.17, 0.22, 0.2], pitch: 0.95, neck: [0.06, 0.2, 0.1, "#4b545f"], headSize: 0.105, bill: [0.04, 0.1, 0.65], tail: [0.17, 0.1, "#3a4049"], eye: "#e8a53a" }); k.add("body", sphere, "#4b545f", [0, 0.33, 0.1], [0.155, 0.1, 0.12]); k.add("head", dot, "#f0b93a", [0, r * 0.36, r * 1.18], [0.03, 0.024, 0.024]); for (const s of [-1, 1]) k.add("head", box, "#3a424c", [s * r * 0.6, r * 0.8, r * 0.84], [0.06, 0.014, 0.03], [0, s * 0.8, s * 0.28]); }); } },
  { id: "lechuza", name: "Lechuza blanca", latin: "Tyto alba", mode: "perch", room: 0.32, pace: 0, fact: "Vuela sin hacer ruido y caza de oído, a oscuras. Una familia se come más de mil ratones al año.",
    sculpt: (k) => { post(k, 0.85, 0.1); raise(k, 0.84, 0, () => { const { r } = bird(k, { coat: "#d9b27a", chest: "#fff9ec", wing: "#cf9f5f", legs: "#efe3cc", beak: "#ead2b0", head: "#dcb57c", leg: 0.05, body: [0.13, 0.19, 0.14], pitch: 0.95, neck: [0.02, 0, 0.1], headSize: 0.13, bill: [0.022, 0.05, 1.1], tail: [0.09, 0.06] }); // Cara en corazón.
      for (const s of [-1, 1]) k.add("head", sphere, "#fffaf0", [s * r * 0.36, r * 0.52, r * 0.62], [r * 0.54, r * 0.68, r * 0.56], [0, 0, s * 0.25]); k.add("head", spike, "#ead2b0", [0, r * 0.32, r * 1.22], [0.018, 0.06, 0.018], [Math.PI - 0.3, 0, 0]); eyes(k, r * 0.36, r * 0.58, r * 1.17, r * 0.16, 0.2); for (let i = 0; i < 8; i++) k.add("body", dot, "#8d8278", [(i % 4 - 1.5) * 0.055, 0.2 + Math.floor(i / 4) * 0.07, 0.15 - Math.abs(i % 4 - 1.5) * 0.02], [0.008, 0.01, 0.006]); }); } },
  { id: "condor", name: "Cóndor andino", latin: "Vultur gryphus", mode: "perch", room: 0.6, pace: 0, fact: "Tres metros de ala a ala. Aprovecha el aire caliente y planea horas sin aletear. Limpia el campo: come lo que ya murió.",
    sculpt: (k) => { for (const [x, y, z, r] of [[0, 0.16, 0, 0.46], [0.24, 0.1, 0.2, 0.28], [-0.26, 0.12, -0.12, 0.3]]) k.add("body", sphere, r > 0.4 ? "#9a948c" : "#87817a", [x, y, z], [r, r * 0.68, r * 0.9], [0.1, x, 0.1]); raise(k, 0.44, 0, () => { const { r, y } = bird(k, { coat: "#26232a", chest: "#302c34", wing: "#1f1c23", legs: "#8a857e", beak: "#efe3c8", head: "#b5706a", leg: 0.1, body: [0.24, 0.28, 0.3], pitch: 0.8, neck: [0.17, 0.35, 0.07, "#c0827a"], headSize: 0.095, bill: [0.036, 0.12, 0.45], tail: [0.24, 0.13, "#1a181d"] }); k.add("body", ring, "#fffaf0", [0, y + 0.15, 0.17], [0.115, 0.115, 0.24], [1.95, 0, 0]); k.add("head", sphere, "#a85f5c", [0, r * 1.3, r * 0.55], [0.02, 0.05, 0.075]); for (const [i, s] of [-1, 1].entries()) { k.add(`w${i}` as Bone, sphere, "#ece8de", [s * 0.07, -0.13, -0.07], [0.03, 0.12, 0.17], [-0.7, 0, 0]); } }); } },
  { id: "pinguino", name: "Pingüino de Humboldt", latin: "Spheniscus humboldti", mode: "walk", room: 0.3, pace: 0.4, herd: 3, fact: "Anida en la costa, desde el norte hasta Chiloé. Camina como quien lleva pantalones nuevos y bucea como una flecha.",
    sculpt: (k) => {
      k.add("body", round, "#2b2c33", [0, 0.33, 0], [0.17, 0.29, 0.155]); k.add("body", sphere, "#fffaf0", [0, 0.31, 0.045], [0.145, 0.25, 0.125]);
      k.add("body", ring, "#2b2c33", [0, 0.4, 0.045], [0.125, 0.15, 0.55], [0.12, 0, 0]);
      k.add("body", spike, "#2b2c33", [0, 0.09, -0.15], [0.06, 0.14, 0.03], [-2.3, 0, 0]);
      k.bone("head", [0, 0.6, 0.01]); k.add("head", round, "#2b2c33", [0, 0.07, 0.01], [0.115, 0.11, 0.115]);
      for (const s of [-1, 1]) k.add("head", ring, "#fffaf0", [s * 0.045, 0.07, 0.05], [0.066, 0.08, 0.13], [0, s * 0.6, 0]);
      k.add("head", dot, PINK, [0, 0.05, 0.115], [0.05, 0.034, 0.03]); k.add("head", muzzle, "#2f2c30", [0, 0.045, 0.165], [0.026, 0.1, 0.03], [Math.PI / 2 + 0.12, 0, 0]); eyes(k, 0.066, 0.1, 0.09, 0.019, 0.7);
      for (const [i, s] of [-1, 1].entries()) { const w = `w${i}` as Bone; k.bone(w, [s * 0.155, 0.46, 0]); k.add(w, sphere, "#2b2c33", [s * 0.025, -0.13, 0], [0.024, 0.155, 0.06], [0, 0, s * 0.18]); const l = `l${i}` as Bone; k.bone(l, [s * 0.075, 0.06, 0.03]); k.add(l, sphere, "#3a3438", [0, -0.035, 0.05], [0.055, 0.022, 0.085]); }
    } },
  { id: "lobo", name: "Lobo marino", latin: "Otaria flavescens", mode: "rest", room: 0.75, pace: 0, fact: "El macho lleva melena, como un león. En Valdivia viven en el río, al lado del mercado. Por el pescado, claro.",
    sculpt: (k) => { const r = seal(k, { fur: "#7a5236", belly: "#a87a50", flipper: "#4a3428", size: 0.95, fat: 1, head: 0.2 }); k.add("body", sphere, "#94663f", [0, 0.6, 0.55], [0.25, 0.25, 0.21]); k.add("head", sphere, "#94663f", [0, r * 0.2, -r * 0.35], [r * 1.25, r * 1.2, r * 0.95]); for (const s of [-1, 1]) k.add("head", spike, "#4a3428", [s * r * 0.95, r * 0.55, r * 0.15], [0.02, 0.07, 0.018], [0, 0, -s * 2.2]); k.add("head", dot, "#241b1a", [0, r * 0.22, r * 1.46], [r * 0.24, r * 0.17, r * 0.14]); } },
  { id: "elefante", name: "Elefante marino", latin: "Mirounga leonina", mode: "rest", room: 1, pace: 0, fact: "La foca más grande del mundo: un macho pesa como dos camionetas. Bucea a más de mil metros y luego duerme. Mucho.",
    sculpt: (k) => { const r = seal(k, { fur: "#8d7b6c", belly: "#b5a08c", flipper: "#5f5148", size: 1.35, fat: 1.2, head: 0.23 }); k.add("head", capsule, "#9c8876", [0, r * 0.38, r * 1.25], [r * 0.4, r * 0.34, r * 0.38], [1.05, 0, 0]); k.add("head", sphere, "#a8937f", [0, -r * 0.02, r * 1.75], [r * 0.4, r * 0.46, r * 0.34]); for (const s of [-1, 1]) k.add("head", dot, "#3a2f2a", [s * r * 0.17, -r * 0.18, r * 2.05], [r * 0.08, r * 0.07, r * 0.05]); for (const z of [0.55, 0.68]) k.add("body", ring, "#7d6c5e", [0, 0.72, z], [0.29, 0.28, 0.12], [-0.5, 0, 0]); } },
  { id: "queltehue", name: "Queltehue", latin: "Vanellus chilensis", mode: "walk", room: 0.3, pace: 0.9, herd: 2, fact: "El guardia de la plaza: si alguien se acerca a su nido, en pleno pasto, avisa a gritos a todo el barrio. De noche también.",
    sculpt: (k) => { const { r, y } = bird(k, { coat: "#8b8177", chest: "#fbf7ee", wing: "#7f776d", legs: "#c9524a", beak: "#d9605a", head: "#8f8d90", leg: 0.24, body: [0.105, 0.11, 0.17], pitch: 0.15, neck: [0.1, 0.25, 0.05, "#77757a"], headSize: 0.072, bill: [0.02, 0.08], tail: [0.12, 0.055, "#26232a"], eye: "#c9382f" }); k.add("body", sphere, "#1f1c22", [0, y + 0.02, 0.105], [0.084, 0.085, 0.075]); k.add("head", sphere, "#1f1c22", [0, r * 0.2, r * 0.82], [r * 0.52, r * 0.6, r * 0.42]); k.add("head", capsule, "#1f1c22", [0, r * 0.98, -r * 1.3], [0.008, 0.026, 0.008], [-1.4, 0, 0]); for (const s of [-1, 1]) k.add("body", sphere, "#6f8f7c", [s * 0.09, y + 0.06, 0.02], [0.03, 0.03, 0.06]); } },
  { id: "loica", name: "Loica", latin: "Leistes loyca", mode: "perch", room: 0.28, pace: 0, fact: "Lleva el pecho rojo como un corazón a la vista. Canta desde lo más alto del cerco para que se sepa que el campo es suyo.",
    sculpt: (k) => { post(k, 0.95, 0.085, "#8a7058"); raise(k, 0.94, 0, () => { const { r, y } = bird(k, { coat: "#6a5546", chest: "#d8352b", wing: "#5b483b", legs: "#8a7864", beak: "#8d8a84", head: "#5b483b", leg: 0.06, body: [0.095, 0.11, 0.145], pitch: 0.6, neck: [0.05, 0.3, 0.06, "#d8352b"], headSize: 0.075, bill: [0.018, 0.1], tail: [0.12, 0.05, "#4b3a30"] }); for (const s of [-1, 1]) { k.add("head", capsule, "#fbf3e4", [s * r * 0.6, r * 0.88, r * 0.5], [0.009, 0.026, 0.009], [Math.PI / 2 - 0.3, 0, s * 0.3]); k.add("head", dot, "#d8352b", [s * r * 0.4, r * 0.62, r * 0.98], [0.014, 0.011, 0.01]); } k.add("body", sphere, "#4b3a30", [0, y + 0.03, -0.045], [0.07, 0.075, 0.09], [-0.6, 0, 0]); }); } },
  { id: "tiuque", name: "Tiuque", latin: "Daptrius chimango", mode: "perch", room: 0.32, pace: 0, fact: "Come de todo y aprende rápido: sigue al arado, revisa la basura y vigila el almuerzo. Por eso la basura se deja bien cerrada.",
    sculpt: (k) => { post(k, 1.05, 0.095); raise(k, 1.04, 0, () => { const { r, y } = bird(k, { coat: "#8a6748", chest: "#c09a70", wing: "#73543a", legs: "#a9b0a6", beak: "#e8dcc0", head: "#a07c58", leg: 0.08, body: [0.125, 0.155, 0.165], pitch: 0.85, neck: [0.05, 0.3, 0.08, "#a07c58"], headSize: 0.09, bill: [0.028, 0.075, 0.6], tail: [0.18, 0.07, "#d8bf98"] }); k.add("head", dot, "#e59a8c", [0, r * 0.34, r * 1.12], [0.024, 0.02, 0.02]); for (let i = 0; i < 9; i++) k.add("body", dot, "#8a6748", [(i % 3 - 1) * 0.05, y - 0.05 + Math.floor(i / 3) * 0.045, 0.15 - Math.abs(i % 3 - 1) * 0.018], [0.02, 0.006, 0.008]); }); } },
  { id: "choroy", name: "Choroy", latin: "Enicognathus leptorhynchus", mode: "perch", room: 0.32, pace: 0, fact: "Este loro solo vive en Chile. Con su pico largo y fino saca piñones y semillas, y las que se le caen se vuelven bosque.",
    sculpt: (k) => { post(k, 1.1, 0.1, "#7a6550"); raise(k, 1.09, 0, () => { const { r, y } = bird(k, { coat: "#4f9a44", chest: "#7cb552", wing: "#3f8748", legs: "#7a7470", beak: "#4a4644", head: "#57a34a", leg: 0.04, body: [0.11, 0.155, 0.135], pitch: 0.95, neck: [0.04, 0.2, 0.085], headSize: 0.095, bill: [0.026, 0.115, 0.75], tail: [0.27, 0.05, "#a8433a"] }); k.add("head", sphere, "#c9382f", [0, r * 0.62, r * 0.98], [r * 0.4, r * 0.3, r * 0.24]); k.add("body", sphere, "#b5523f", [0, y - 0.09, 0.1], [0.05, 0.045, 0.04]); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.add(`w${s > 0 ? 1 : 0}` as Bone, sphere, i === 2 ? "#3f78a8" : "#357a40", [s * 0.034, -0.05 - i * 0.045, -0.03 - i * 0.03], [0.012, 0.04, 0.05], [-0.8, 0, 0]); }); } },
  { id: "picaflor", name: "Picaflor chico", latin: "Sephanoides sephaniodes", mode: "perch", room: 0.24, pace: 0, fact: "Se queda quieto en el aire mientras bebe. Sin él, muchas flores del bosque del sur no darían semilla.",
    sculpt: (k) => { // Una rama de chilco y él, suspendido delante.
      k.add("body", capsule, "#7d5d45", [0, 0.42, -0.1], [0.022, 0.21, 0.022], [0.1, 0, 0]); k.add("body", capsule, "#7d5d45", [0, 0.86, 0.02], [0.013, 0.09, 0.013], [1.1, 0, 0]);
      for (let i = 0; i < 9; i++) k.add("body", sphere, i % 2 ? "#4f8a4a" : "#67a257", [Math.cos(i * 2.4) * 0.11, 0.3 + i * 0.07, -0.08 + Math.sin(i * 2.4) * 0.09], [0.065, 0.014, 0.034], [0.3, i * 2.4, 0.3]);
      for (const [x, y] of [[0, 0.76], [0.09, 0.66], [-0.1, 0.7]] as const) { k.add("body", spike, "#d8324a", [x, y, 0.1], [0.03, 0.085, 0.03]); k.add("body", sphere, "#7a3f9a", [x, y - 0.045, 0.1], [0.022, 0.026, 0.022]); }
      raise(k, 0.5, 0.36, () => { const { r } = bird(k, { coat: "#4f8f5a", chest: "#d5d8cc", wing: "#5f6a66", legs: "#3a3634", beak: "#26231f", head: "#5a9a60", leg: 0, body: [0.042, 0.062, 0.05], pitch: 0.95, neck: [0.02, 0.2, 0.03], headSize: 0.042, bill: [0.006, 0.085, -0.05], tail: [0.07, 0.022, "#47654f"] }); k.add("head", sphere, "#e8642c", [0, r * 0.95, r * 0.25], [r * 0.72, r * 0.42, r * 0.75]); });
      const flip = (parts: THREE.BufferGeometry[]) => parts.forEach((p) => p.rotateY(Math.PI));
      // De cara a la flor.
      const at = 0.36; for (const [name, bone] of k.bones) if (name !== "body") { flip(bone.parts); bone.at = [-bone.at[0], bone.at[1], 2 * at - bone.at[2]]; } } },
  { id: "lagartija", name: "Lagartija esbelta", latin: "Liolaemus tenuis", mode: "rest", room: 0.26, pace: 0, fact: "Azul y amarilla, y solo vive en Chile. Toma sol para entrar en calor. Si la asustan suelta la cola, y luego le crece otra.",
    sculpt: (k) => {
      for (const [x, y, z, r] of [[0, 0.1, 0, 0.27], [0.16, 0.06, 0.12, 0.16], [-0.17, 0.07, -0.1, 0.17]] as const) k.add("body", sphere, r > 0.2 ? "#a39c90" : "#8f887d", [x, y, z], [r, r * 0.62, r * 0.85], [0.1, x * 4, 0.05]);
      const y = 0.29;
      for (const [z, w, c] of [[0.07, 0.046, "#c9c23f"], [0, 0.05, "#8fb84a"], [-0.075, 0.046, "#3fa39a"], [-0.14, 0.036, "#2f8fb0"]] as const) k.add("body", round, c, [0, y, z], [w, 0.032, 0.062]);
      for (let i = 0; i < 8; i++) k.add("body", dot, "#2a3330", [(i % 2 ? 1 : -1) * 0.022, y + 0.027, 0.08 - i * 0.032], [0.013, 0.006, 0.007]);
      k.bone("tail", [0, y - 0.004, -0.18]); for (let i = 0; i < 7; i++) k.add("tail", sphere, i % 2 ? "#2f8fb0" : "#3f7f96", [Math.sin(i * 0.55) * 0.035, -i * 0.007, -i * 0.036], [0.026 - i * 0.0032, 0.022 - i * 0.0026, 0.028]);
      k.bone("head", [0, y + 0.006, 0.125]); k.add("head", round, "#c2b84a", [0, 0.008, 0.02], [0.036, 0.028, 0.044]); k.add("head", spike, "#c2b84a", [0, 0.002, 0.066], [0.026, 0.05, 0.018], [Math.PI / 2, 0, 0]); eyes(k, 0.028, 0.02, 0.036, 0.011, 0.9);
      for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, front = i < 2, z = front ? 0.07 : -0.09, c = front ? "#a5b044" : "#3f9a94"; k.add("body", capsule, c, [s * 0.066, y - 0.012, z + (front ? 0.014 : -0.012)], [0.011, 0.02, 0.011], [0, front ? 0.5 * s : -0.5 * s, s * 1.15]); for (const a of [-0.5, 0, 0.5]) k.add("body", capsule, c, [s * 0.098, y - 0.03, z + (front ? 0.03 : -0.02) + a * 0.028], [0.0045, 0.01, 0.0045], [0, 0, s * 1.4]); }
    } },
  { id: "pelicano", name: "Pelícano", latin: "Pelecanus thagus", mode: "perch", room: 0.5, pace: 0, fact: "En la bolsa del pico le caben litros de agua con peces. La escurre antes de tragar. Una red botada en el mar puede atraparlo a él.",
    sculpt: (k) => { post(k, 0.72, 0.17, "#7a6a58"); raise(k, 0.71, 0, () => { const { r, y } = bird(k, { coat: "#6f6a68", chest: "#8b8480", wing: "#a39c94", legs: "#4a4a50", beak: "#e2b45a", head: "#f7edd0", leg: 0.09, body: [0.22, 0.23, 0.31], pitch: 0.5, neck: [0.46, 0.05, 0.062, "#f4ead2"], headSize: 0.095, bill: [0.036, 0.42, 0.62], tail: [0.13, 0.12, "#5a5654"] }); k.add("body", capsule, "#6b4a36", [0, y + 0.3, 0.14], [0.045, 0.1, 0.045], [0.05, 0, 0]);
      // La bolsa, colgando bajo el pico, y la uña roja de la punta.
      k.add("head", sphere, "#7f8f9c", [0, -r * 0.95, r * 2.0], [0.027, 0.06, 0.17], [0.66, 0, 0]); k.add("head", dot, "#d9503a", [0, -r * 1.75, r * 4.3], [0.018, 0.02, 0.024]); for (const p of [-0.4, 0, 0.4]) k.add("head", spike, "#f0d98a", [p * 0.05, r * 1.35, -r * 0.6], [0.012, 0.07, 0.012], [-0.9, 0, 0]); }); } },
  { id: "pilpilen", name: "Pilpilén", latin: "Haematopus palliatus", mode: "walk", room: 0.28, pace: 1, herd: 2, fact: "Pone sus huevos en la arena, sin nido: son iguales a las piedras. Por eso en la playa no entran autos ni perros sueltos.",
    sculpt: (k) => { const { r } = bird(k, { coat: "#6b5748", chest: "#fbf7ee", wing: "#5c4a3d", legs: "#e6b9a8", beak: "#ee5a2c", head: "#1f1c20", leg: 0.17, body: [0.1, 0.105, 0.165], pitch: 0.1, neck: [0.09, 0.4, 0.058, "#1f1c20"], headSize: 0.075, bill: [0.016, 0.17], tail: [0.09, 0.055, "#1f1c20"], eye: "#f2c23a" }); for (const s of [-1, 1]) k.add("head", ring, "#ee5a2c", [s * r * 0.66, r * 0.56, r * 0.8], [r * 0.25, r * 0.29, r * 0.12], [0, s * 0.9, 0]); } },
  { id: "jaiba", name: "Jaiba mora", latin: "Homalaspis plana", mode: "walk", room: 0.24, pace: 0.5, herd: 2, fact: "Anda de lado, con el escudo por delante. Se la deja donde está: si es chica o lleva huevos, además, está prohibido sacarla.",
    sculpt: (k) => {
      k.add("body", round, "#6a3a6e", [0, 0.115, 0], [0.155, 0.06, 0.105]); k.add("body", sphere, "#d9b9a6", [0, 0.09, 0.005], [0.14, 0.045, 0.094]);
      for (let i = 0; i < 9; i++) k.add("body", dot, "#8a5590", [Math.cos(i * 2.4) * 0.03 * Math.sqrt(i), 0.166 - i * 0.0022, Math.sin(i * 2.4) * 0.022 * Math.sqrt(i)], [0.013, 0.006, 0.013]);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) { const z = -0.06 + i * 0.045; k.add("body", capsule, "#7d4a80", [s * 0.17, 0.115, z - 0.01], [0.013, 0.026, 0.013], [0, 0, s * 1.05]); k.add("body", spike, "#4f2a54", [s * 0.225, 0.05, z - 0.02], [0.012, 0.1, 0.012], [0, 0, Math.PI + s * 0.35]); }
        const bone = `w${s > 0 ? 1 : 0}` as Bone; k.bone(bone, [s * 0.098, 0.115, 0.07]);
        k.add(bone, capsule, "#7d4a80", [s * 0.025, 0.012, 0.03], [0.02, 0.024, 0.02], [0.9, 0, -s * 0.5]); k.add(bone, sphere, "#8f5a94", [s * 0.03, 0.05, 0.075], [0.04, 0.05, 0.036]); for (const a of [-1, 1]) k.add(bone, spike, "#2a1a2c", [s * 0.03 + a * 0.017, 0.108, 0.082], [0.013, 0.055, 0.015], [0, 0, a * 0.22]);
        k.add("body", capsule, "#6a3a6e", [s * 0.035, 0.17, 0.085], [0.008, 0.014, 0.008]); k.add("body", dot, DARK, [s * 0.035, 0.195, 0.087], [0.016, 0.017, 0.015]); k.add("body", dot, "#ffffff", [s * 0.035 + 0.005, 0.202, 0.099], [0.005, 0.005, 0.004]);
      }
    } },
  { id: "guanaco", name: "Guanaco", latin: "Lama guanicoe", mode: "walk", room: 0.6, pace: 0.9, herd: 3, fact: "El abuelo silvestre de la llama. Uno del grupo vigila desde lo alto y relincha si hay peligro. Pisa blando: no rompe el suelo.",
    sculpt: (k) => { const { r, y } = quad(k, { fur: "#c08a56", belly: "#fbf1de", feet: "#e9d3b0", leg: 0.52, body: [0.22, 0.24, 0.41], thick: 0.052, neck: [0.6, 0.2], neckWidth: 0.09, head: 0.128, snout: [0.066, 0.1, "#7c7470"], ear: ["point", 0.04, 0.17, "#e2c3a4"], tail: [0.15, 0.055, -0.3, "#8a6040"], eye: 1.2 }); k.add("head", round, "#8b827c", [0, r * 0.38, r * 0.36], [r * 0.97, r * 0.86, r * 0.92]); k.add("body", sphere, "#a87444", [0, y + 0.08, -0.04], [0.185, 0.18, 0.37]); k.add("body", sphere, "#fbf1de", [0, y + 0.08, 0.36], [0.085, 0.15, 0.09], [0.2, 0, 0]); eyes(k, r * 0.62, r * 0.55, r * 0.98, r * 0.2); } },
  { id: "vizcacha", name: "Vizcacha", latin: "Lagidium viscacia", mode: "walk", room: 0.28, pace: 0.8, herd: 2, fact: "Pariente de la chinchilla, con orejas de conejo y cola de resorte. A mediodía se sienta en las rocas con los ojos cerrados, a tomar sol.",
    sculpt: (k) => { const { r, y } = quad(k, { leg: 0.07, body: [0.13, 0.15, 0.19], thick: 0.036, neck: [0.08, 0.5], neckWidth: 0.09, fur: "#a79d8e", belly: "#efe2c2", feet: "#cbbfa8", head: 0.112, snout: [0.062, 0.035], nose: "#5a4a48", eye: 1.35, ear: ["point", 0.046, 0.23, "#e0beb0", "#4b4440"], tail: [0.36, 0.036, 0.75, "#33291f"] }); k.add("body", capsule, "#4f463e", [0, y + 0.145, -0.03], [0.014, 0.08, 0.01], [Math.PI / 2, 0, 0]); k.add("tail", sphere, "#33291f", [0, 0.31, -0.2], [0.05, 0.055, 0.05]); whiskers(k, r * 0.1, r * 1.15, 0.13, "#3a332e"); } },
  { id: "flamenco", name: "Flamenco chileno", latin: "Phoenicopterus chilensis", mode: "walk", room: 0.36, pace: 0.45, herd: 3, fact: "Es rosado por lo que come: los bichitos del agua. Filtra con el pico cabeza abajo. Si la minería seca la laguna, se queda sin mesa.",
    sculpt: (k) => { const { r, y } = bird(k, { coat: "#f3b3ac", chest: "#f7c9c0", wing: "#ee8f8a", legs: "#a9aeb0", beak: "#f4e3d6", head: "#f5bdb4", leg: 0.68, body: [0.14, 0.15, 0.23], pitch: 0.1, neck: [0.2, 0.7, 0.036, "#f3b3ac"], headSize: 0.062, bill: [0.026, 0.075, 0.55], tail: [0.12, 0.07, "#e56a6a"] });
      for (const i of [0, 1]) k.add(`l${i}` as Bone, sphere, "#e2596a", [0, -0.36, 0], [0.026, 0.032, 0.026]);
      // Cuello en S: sube de la base y vuelve hacia delante.
      const head = k.bones.get("head")!, [, hy, hz] = head.at; for (let i = 0; i < 9; i++) { const u = i / 8; k.add("body", sphere, "#f3b3ac", [0, hy + u * 0.4, hz + Math.sin(u * Math.PI) * -0.075 + u * 0.02], [0.034 - u * 0.006, 0.04, 0.034 - u * 0.006]); } head.at = [0, hy + 0.4, hz + 0.02];
      k.add("head", spike, "#26211f", [0, -r * 0.55, r * 2.0], [0.022, 0.085, 0.02], [Math.PI / 2 + 1.15, 0, 0]); for (const s of [-1, 1]) k.add("body", sphere, "#26211f", [s * 0.05, y - 0.02, -0.24], [0.03, 0.025, 0.07]); } },
  { id: "garza", name: "Garza cuca", latin: "Ardea cocoi", mode: "walk", room: 0.36, pace: 0.4, fact: "La garza más grande de Chile. Puede pasar media hora quieta en la orilla: paciencia, y de pronto, un solo movimiento.",
    sculpt: (k) => { const { r } = bird(k, { coat: "#a7b3bd", chest: "#fbfaf4", wing: "#94a3b0", legs: "#5a5650", beak: "#e0b548", head: "#fbfaf4", leg: 0.52, body: [0.13, 0.145, 0.25], pitch: 0.3, neck: [0.5, 0.16, 0.036, "#fbfaf4"], headSize: 0.07, bill: [0.02, 0.2], tail: [0.12, 0.06, "#7f8f9c"], eye: "#f0c23a" }); k.add("head", sphere, "#1f1f26", [0, r * 0.95, r * 0.05], [r * 0.82, r * 0.5, r * 1.05]); for (const s of [-1, 1]) k.add("head", capsule, "#1f1f26", [s * 0.014, r * 0.62, -r * 1.55], [0.007, 0.034, 0.007], [-1.75, 0, s * 0.08]); for (let i = 0; i < 6; i++) k.add("body", capsule, "#3a3c44", [(i % 2 ? 1 : -1) * 0.012, 0.72 + i * 0.055, 0.21 + i * 0.012], [0.006, 0.012, 0.006]); for (let i = 0; i < 5; i++) k.add("body", capsule, "#e6ebee", [(i - 2) * 0.026, 0.55, 0.2], [0.008, 0.045, 0.008], [0.3, 0, (i - 2) * 0.12]); } },
];

function foxFace(k: Sculpt, r: number, warm: string, dusk: string) {
  for (const s of [-1, 1]) {
    k.add("head", sphere, "#fbf3e4", [s * r * 0.52, -r * 0.02, r * 0.55], [r * 0.5, r * 0.42, r * 0.58]);
    k.add("head", ear3, warm, [s * r * 0.62, r * 1.36, -0.018], [0.058, 0.13, 0.024], [0, 0, -s * 0.25]);
  }
  k.add("head", sphere, warm, [0, r * 0.52, r * 0.72], [r * 0.34, r * 0.42, r * 0.5]);
  k.add("head", sphere, dusk, [0, r * 1.0, r * 0.14], [r * 0.68, r * 0.38, r * 0.72]);
}
function otter(k: Sculpt, fur: string, belly: string) {
  const { r } = quad(k, { leg: 0.05, body: [0.125, 0.115, 0.32], thick: 0.038, neck: [0.14, 0.7], neckWidth: 0.09, fur, belly, feet: "#33241d", head: 0.115, snout: [0.074, 0.03, belly], ear: ["round", 0.026, 0.035], tail: [0.4, 0.05, -0.1, fur] });
  whiskers(k, r * 0.08, r * 1.25, 0.11);
}
/** El carpintero mira al tronco, no a quien pasa. */
function turnBack(k: Sculpt) {
  const head = k.bones.get("head")!;
  for (const part of head.parts) part.rotateY(Math.PI);
}

export const faunaKind = (id: FaunaId) => FAUNA.find((kind) => kind.id === id)!;

export interface FaunaRig { kind: FaunaKind; root: THREE.Group; body: THREE.Group; bones: Partial<Record<Bone, THREE.Object3D>>; dispose: () => void }
export function createFauna(id: FaunaId, mobile = false): FaunaRig {
  const kind = faunaKind(id);
  const k = new Sculpt();
  kind.sculpt(k);
  const material = new THREE.MeshToonMaterial({ vertexColors: true });
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const bones: FaunaRig["bones"] = {};
  const geometries: THREE.BufferGeometry[] = [];
  for (const [name, { at, parts }] of k.bones) {
    if (!parts.length) continue;
    const geometry = merge(parts);
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    mesh.castShadow = !mobile;
    body.add(mesh);
    bones[name] = mesh;
  }
  return { kind, root, body, bones, dispose: () => { geometries.forEach((g) => g.dispose()); material.dispose(); } };
}

/** `move`: de 0 a 1; `alert`: 0 a lo suyo, 1 mirando a quien se acerca; `yaw`: hacia dónde queda. */
export function poseFauna(rig: FaunaRig, t: number, move: number, alert = 0, yaw = 0) {
  const { kind, body, bones: { head, tail, w0, w1, ...legs } } = rig;
  const { mode, id } = kind;
  const small = kind.room < 0.4;
  const stride = t * (small ? 13 : 8);
  const calm = 1 - Math.max(move, alert);
  body.position.y = mode === "swim" ? Math.sin(t * 1.6) * 0.018 : id === "rana" ? Math.abs(Math.sin(t * 5)) * 0.12 * move : Math.abs(Math.sin(stride)) * 0.022 * move;
  body.rotation.z = id === "pinguino" ? Math.sin(stride * 0.8) * 0.13 * move : 0;
  if (head) {
    // A ratos baja la cabeza a comer; si te ve, te mira.
    const graze = mode === "walk" && id !== "pinguino" ? Math.max(0, Math.sin(t * 0.45)) ** 3 * calm : 0;
    const peck = id === "carpintero" && Math.sin(t * 0.9) > 0.1 ? Math.max(0, Math.sin(t * 26)) * 0.35 * (1 - alert) : 0;
    head.rotation.x = graze * 0.75 - peck + Math.sin(t * 1.3) * 0.04 + (mode === "rest" ? Math.sin(t * 0.6) * 0.12 : 0);
    head.rotation.y = Math.max(-1.1, Math.min(1.1, yaw)) * alert + Math.sin(t * 0.7) * 0.32 * (1 - alert) * (1 - move) * (id === "carpintero" ? 0 : 1);
  }
  if (tail) { tail.rotation.y = Math.sin(t * (move > 0.1 ? 5 : 1.7)) * (mode === "perch" ? 0.05 : 0.22); tail.rotation.x = Math.sin(t * 1.1) * 0.06; }
  [legs.l0, legs.l1, legs.l2, legs.l3].forEach((leg, i) => {
    if (!leg) return;
    const phase = mode === "swim" ? t * 5 : stride;
    const swing = mode === "swim" ? 0.5 : mode === "rest" ? 0.05 : 0.62 * move;
    leg.rotation.x = Math.sin(phase + (i === 0 || i === 3 ? 0 : Math.PI)) * swing;
  });
  // Las grandes abren las alas de vez en cuando; al resto le basta un sacudón.
  const wide = id === "condor" || id === "aguila" ? 1.5 : 0.5;
  const open = Math.max(0, Math.sin(t * 0.5 - 1) - 0.72) / 0.28 * wide * (mode === "swim" ? 0.4 : 1);
  for (const [wing, s] of [[w0, -1], [w1, 1]] as const) if (wing) {
    wing.rotation.z = s * (open + (id === "pinguino" ? 0.22 + move * 0.3 : 0) + (open > 0.05 ? Math.sin(t * 9) * 0.12 * open : 0));
    wing.scale.y = 1 + open * (id === "condor" ? 1.5 : 0.7);
  }
  if (id === "jaiba") {
    // Anda de lado; si la miran, levanta las pinzas.
    body.rotation.y = Math.PI / 2 * move;
    for (const [claw, s] of [[w0, -1], [w1, 1]] as const) if (claw) { claw.rotation.set(-0.35 * alert + Math.sin(t * 2.2 + s) * 0.08, 0, s * -0.12 * alert); claw.scale.y = 1; }
  } else if (id === "picaflor") {
    // Alas que casi no se ven, y él suspendido: se acerca a la flor y se aparta.
    const sip = Math.sin(t * 1.4) * 0.03, bob = Math.sin(t * 3.1) * 0.016;
    for (const bone of [head, tail, w0, w1]) if (bone) { const home = (bone.userData.home ??= bone.position.clone()) as THREE.Vector3; bone.position.set(home.x, home.y + bob, home.z + sip); }
    for (const [wing, s] of [[w0, -1], [w1, 1]] as const) if (wing) { wing.rotation.set(0, 0, s * (1.5 + Math.sin(t * 47) * 0.75)); wing.scale.y = 1.7; }
    if (head) head.rotation.set(0, 0, 0);
  } else if (id === "flamenco" && legs.l0) {
    // Descansa en una pata, con la otra recogida bajo el plumaje; al andar la baja.
    const tuck = Math.max(0, 1 - move * 5) * Math.min(1, Math.max(0, Math.sin(t * 0.21) * 4 + 1));
    legs.l0.scale.y = 1 - tuck * 0.62; legs.l0.rotation.x += tuck * 0.35;
  }
}
