import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { copyGeometry } from "../render/mergeSolid";

/** Piezas básicas con las que se construyen todos los animales del juego. */
export type V3 = [number, number, number];
export type Add = (geometry: THREE.BufferGeometry, color: string, pos: V3, scale: V3, rot?: V3) => void;

export const PINK = "#e59aa8";
export const NOSE = "#d9707f";
export const DARK = "#24191a";

export const sphere = new THREE.SphereGeometry(1, 14, 10);
export const round = new THREE.SphereGeometry(1, 22, 16);
export const dot = new THREE.SphereGeometry(1, 8, 6);
/** Dedos: tan pequeños que con pocas caras sobra. */
export const toe = new THREE.SphereGeometry(1, 6, 5);
export const capsule = new THREE.CapsuleGeometry(1, 2, 4, 10);
export const box = new THREE.BoxGeometry(1, 1, 1);
export const drum = new THREE.CylinderGeometry(1, 1, 1, 14);
export const cone = new THREE.CylinderGeometry(0.72, 1, 1, 16);
/** Hocico: se estrecha hacia +y; girado 90° en x, apunta al frente. */
export const muzzle = new THREE.CylinderGeometry(0.56, 1, 1, 16);
export const spike = new THREE.ConeGeometry(1, 1, 12);
export const ring = new THREE.TorusGeometry(1, 0.2, 6, 16);
export const smile = new THREE.TorusGeometry(1, 0.26, 5, 10, Math.PI);
/** Diadema fina de unos auriculares. */
export const arc = new THREE.TorusGeometry(1, 0.1, 5, 18, Math.PI);
export const ear3 = new THREE.ConeGeometry(1, 1, 10);
/** Prenda ceñida al torso: cerrada, y abierta por delante para chalecos y batas. */
export const torso = new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI * 0.2, Math.PI * 0.52);
export const openTorso = new THREE.SphereGeometry(1, 16, 8, Math.PI / 2 + 0.42, Math.PI * 2 - 0.84, Math.PI * 0.18, Math.PI * 0.56);
/** Peto que abraza la barriga por delante. */
export const bib = new THREE.SphereGeometry(1, 14, 8, Math.PI / 2 - 0.85, 1.7, Math.PI * 0.32, Math.PI * 0.4);
export const band = new THREE.SphereGeometry(1, 16, 2, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.07);
export const dome = new THREE.SphereGeometry(1, 16, 7, 0, Math.PI * 2, 0, Math.PI * 0.5);

export function colorize(geometry: THREE.BufferGeometry, color: string) {
  // Sin color: la pieza ya viene pintada.
  if (!color) { const same = copyGeometry(geometry); same.deleteAttribute("uv"); return same; }
  const { position, normal } = geometry.attributes, clone = new THREE.BufferGeometry(), c = new THREE.Color(color);
  // Solo lo que se usa: copiar también la textura, para tirarla luego, era parte de la espera de cada mapa.
  clone.setAttribute("position", (position as THREE.BufferAttribute).clone());
  if (normal) clone.setAttribute("normal", (normal as THREE.BufferAttribute).clone());
  if (geometry.index) clone.setIndex(geometry.index.clone());
  const values = new Float32Array(position.count * 3);
  for (let i = 0; i < values.length; i += 3) { values[i] = c.r; values[i + 1] = c.g; values[i + 2] = c.b; }
  clone.setAttribute("color", new THREE.BufferAttribute(values, 3));
  return clone;
}

const placed = new THREE.Matrix4(), tilt = new THREE.Matrix3(), spin = new THREE.Quaternion(), angles = new THREE.Euler(), where = new THREE.Vector3(), sized = new THREE.Vector3();
/** Lo mismo que `applyMatrix4`, directamente sobre los números: son decenas de piezas por vecino. */
export function transform(geometry: THREE.BufferGeometry, pos: V3, scale: V3, rot: V3 = [0, 0, 0]) {
  const { position, normal, tangent } = geometry.attributes;
  placed.compose(where.set(...pos), spin.setFromEuler(angles.set(...rot)), sized.set(...scale));
  if (tangent || !normal || geometry.boundingBox || geometry.boundingSphere) return geometry.applyMatrix4(placed);
  const m = placed.elements, n = tilt.getNormalMatrix(placed).elements, p = position.array, q = normal.array;
  for (let i = 0; i < p.length; i += 3) {
    const x = p[i], y = p[i + 1], z = p[i + 2], a = q[i], b = q[i + 1], c = q[i + 2];
    p[i] = m[0] * x + m[4] * y + m[8] * z + m[12]; p[i + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; p[i + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    const u = n[0] * a + n[3] * b + n[6] * c, v = n[1] * a + n[4] * b + n[7] * c, w = n[2] * a + n[5] * b + n[8] * c, size = Math.sqrt(u * u + v * v + w * w) || 1;
    q[i] = u / size; q[i + 1] = v / size; q[i + 2] = w / size;
  }
  position.needsUpdate = normal.needsUpdate = true;
  return geometry;
}

/** Pieza ya coloreada y colocada. */
export const piece = (geometry: THREE.BufferGeometry, color: string, pos: V3, scale: V3, rot?: V3) => transform(colorize(geometry, color), pos, scale, rot);

/** Ribete cosido al borde de `openTorso`: solapas, cuello y bajo. */
export const piping = (() => {
  const at = (phi: number, theta: number) => new THREE.Vector3(Math.sin(phi) * Math.sin(theta), Math.cos(theta), Math.cos(phi) * Math.sin(theta));
  const [open, top, low] = [0.42, Math.PI * 0.18, Math.PI * 0.74];
  const path: THREE.Vector3[] = [];
  for (let i = 0; i < 7; i++) path.push(at(open, top + (low - top) * i / 7));
  for (let i = 0; i < 16; i++) path.push(at(open + (Math.PI * 2 - open * 2) * i / 16, low));
  for (let i = 0; i < 7; i++) path.push(at(-open, low + (top - low) * i / 7));
  for (let i = 0; i < 10; i++) path.push(at(-open - (Math.PI * 2 - open * 2) * i / 10, top));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(path, true), 56, 0.036, 4, true);
})();
const trunk = new THREE.SphereGeometry(1, 22, 16);
/** Torso con la barriga clara difuminada en el pelaje. */
export function belly(fur: string, light: string, scale: V3, back?: string): THREE.BufferGeometry {
  const g = colorize(trunk, fur);
  const [at, color] = [g.attributes.position, g.attributes.color];
  const [base, pale, dark] = [new THREE.Color(fur), new THREE.Color(light), new THREE.Color(back ?? fur)];
  const c = new THREE.Color();
  for (let i = 0; i < at.count; i++) {
    const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
    const inside = z < 0 ? 0 : 1 - THREE.MathUtils.smoothstep(Math.hypot(x / 0.66, (y + 0.06) / 0.86), 0.82, 1.06);
    c.copy(base).lerp(dark, THREE.MathUtils.smoothstep(-z, 0, 0.7)).lerp(pale, inside);
    color.setXYZ(i, c.r, c.g, c.b);
  }
  return transform(g, [0, 0.3, 0], scale);
}

/** Une piezas en una sola malla y libera las originales. */
export function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const merged = mergeGeometries(parts, false)!;
  parts.forEach((part) => part.dispose());
  merged.computeBoundingSphere();
  return merged;
}

/** Chaleco salvavidas: espuma naranja abierta por delante, con cinchas y hebillas. */
export function lifeVest(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const add = (geometry: THREE.BufferGeometry, color: string, pos: V3, scale: V3) => {
    const flat = geometry.index ? geometry.toNonIndexed() : copyGeometry(geometry);
    parts.push(transform(colorize(flat, color), pos, scale));
    flat.dispose();
  };
  add(openTorso, "#f47b2a", [0, 0.31, 0], [0.272, 0.262, 0.262]);
  for (const y of [0.25, 0.35]) {
    add(band, "#3b3f45", [0, y, 0], [0.276, 0.2, 0.268]);
    add(box, "#f5e6a8", [0, y, 0.268], [0.05, 0.036, 0.02]);
  }
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return merged;
}
