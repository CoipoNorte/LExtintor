import * as THREE from "three";
import type { Builder } from "../render/builder";
import { mergeSolid, settleFaces } from "../render/mergeSolid";

/** Vehículos que circulan. Todos miran a +x y pisan el suelo en y = 0. */
export type VehicleKind = "city" | "sedan" | "suv" | "pickup" | "colectivo" | "van" | "micro" | "truck";
export const VEHICLES: Record<VehicleKind, { len: number; wide: number; top: number; pace: number; name: string }> = {
  city: { len: 2.5, wide: 1.3, top: 1.35, pace: 5.4, name: "un citycar" }, sedan: { len: 3.1, wide: 1.36, top: 1.2, pace: 5.8, name: "un sedán" }, suv: { len: 3, wide: 1.42, top: 1.5, pace: 5.4, name: "un todoterreno" },
  pickup: { len: 3.5, wide: 1.44, top: 1.45, pace: 5.2, name: "una camioneta" }, colectivo: { len: 3.1, wide: 1.36, top: 1.4, pace: 6, name: "un colectivo" }, van: { len: 3.6, wide: 1.5, top: 1.9, pace: 5, name: "un furgón" },
  micro: { len: 6.4, wide: 1.7, top: 2.4, pace: 4.4, name: "la micro" }, truck: { len: 5.6, wide: 1.7, top: 2.4, pace: 4.2, name: "un camión" },
};
export const PAINTS = ["#4f8fc0", "#e0a23a", "#c9483a", "#6a9a5c", "#efe9da", "#7d6aa8", "#3f8f8a", "#d98a9a", "#8b9299"];
const Q = Math.PI / 2;
const thin = (m: THREE.Mesh) => { m.castShadow = false; return m; };
const [GLASS, DARK, STEEL, LAMP, STOP, TRIM] = ["#2b3c47", "#25272c", "#b4bcc1", "#fff4c9", "#b8392c", "#3a3d44"];

function wheels(b: Builder, g: THREE.Object3D, at: number[], wide: number, r: number) {
  for (const x of at) for (const s of [-1, 1]) {
    b.cylinder(g, x, r, s * wide * 0.43, r, 0.19, DARK).rotation.x = Q;
    b.cylinder(g, x, r, s * wide * 0.445, r * 0.62, 0.19, STEEL).rotation.x = Q;
    b.cylinder(g, x, r, s * wide * 0.45, r * 0.2, 0.2, TRIM).rotation.x = Q;
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; b.box(g, x + Math.cos(a) * r * 0.36, r + Math.sin(a) * r * 0.36, s * (wide * 0.445 + 0.097), r * 0.36, r * 0.12, 0.01, TRIM, false).rotation.z = a; }
    // Pasarruedas.
    b.cylinder(g, x, r + 0.03, s * wide * 0.4, r * 1.2, 0.2, TRIM, false).rotation.x = Q;
  }
}
/** Morro y zaga: faros, pilotos, patente, parrilla y parachoques. */
function ends(b: Builder, g: THREE.Object3D, len: number, wide: number, y: number) {
  const h = len / 2;
  b.soft(g, h - 0.02, y - 0.2, 0, 0.12, 0.15, wide * 0.92, TRIM, 0.05); b.soft(g, -h + 0.02, y - 0.2, 0, 0.12, 0.15, wide * 0.92, TRIM, 0.05);
  b.soft(g, h - 0.015, y - 0.01, 0, 0.05, 0.11, wide * 0.38, DARK, 0.02);
  for (let i = -1; i <= 1; i++) b.box(g, h + 0.012, y - 0.01 + i * 0.03, 0, 0.012, 0.01, wide * 0.34, STEEL, false);
  for (const s of [-1, 1]) {
    b.soft(g, h - 0.03, y + 0.03, s * wide * 0.34, 0.09, 0.14, 0.24, LAMP, 0.045);
    b.soft(g, h - 0.03, y - 0.1, s * wide * 0.4, 0.07, 0.05, 0.12, "#f0a23a", 0.02);
    b.soft(g, -h + 0.03, y + 0.04, s * wide * 0.37, 0.07, 0.15, 0.17, STOP, 0.03);
  }
  for (const s of [-1, 1]) { b.box(g, s * (h + 0.045), y - 0.17, 0, 0.012, 0.09, 0.3, "#fbfaf2", false); b.box(g, s * (h + 0.053), y - 0.17, 0, 0.006, 0.035, 0.22, DARK, false); }
}
/** Cabina de cristal: techo, montantes, espejos y manillas. */
function cabin(b: Builder, g: THREE.Object3D, x: number, y: number, long: number, wide: number, high: number, color: string, doors: number[]) {
  const glass = b.soft(g, x, y + high / 2, 0, long, high, wide * 0.84, GLASS, 0.13); glass.castShadow = false;
  b.soft(g, x - long * 0.02, y + high - 0.01, 0, long * 0.8, 0.1, wide * 0.78, color, 0.045);
  for (const s of [-1, 1]) {
    for (const dx of [-0.4, 0.02, 0.4]) b.box(g, x + dx * long, y + high * 0.46, s * wide * 0.405, 0.06, high * 0.86, 0.05, color).rotation.z = dx > 0.1 ? 0.32 : dx < -0.1 ? -0.24 : 0;
    // Brillo del cristal: una raya clara en diagonal.
    b.box(g, x + long * 0.2, y + high * 0.52, s * wide * 0.424, 0.035, high * 0.55, 0.008, "#8fb0bd", false).rotation.z = -0.5;
    b.soft(g, x + long * 0.42, y + 0.05, s * wide * 0.5, 0.1, 0.11, 0.12, color, 0.035);
    for (const at of doors) { b.box(g, at, y - 0.16, s * wide * 0.478, 0.014, 0.34, 0.01, TRIM, false); b.soft(g, at + 0.13, y - 0.06, s * wide * 0.485, 0.12, 0.03, 0.03, STEEL, 0.012); }
  }
}
function build(b: Builder, g: THREE.Object3D, kind: VehicleKind, paint: string) {
  const { len, wide } = VEHICLES[kind];
  const low = (color: string, y = 0.5, h = 0.42) => { b.soft(g, 0, y, 0, len, h, wide * 0.95, color, 0.15); b.box(g, 0, y - h * 0.38, 0, len * 0.92, 0.05, wide * 0.965, TRIM, false); };
  switch (kind) {
    case "city": low(paint, 0.52, 0.46); cabin(b, g, -0.12, 0.7, 1.55, wide, 0.56, paint, [0.32, -0.42]); wheels(b, g, [-0.8, 0.8], wide, 0.25); ends(b, g, len, wide, 0.54); break;
    case "sedan": low(paint); b.soft(g, 1, 0.68, 0, 0.86, 0.1, wide * 0.8, paint, 0.05); cabin(b, g, -0.12, 0.66, 1.6, wide, 0.5, paint, [0.36, -0.34]); wheels(b, g, [-0.98, 0.98], wide, 0.25); ends(b, g, len, wide, 0.52); break;
    case "suv":
      low(paint, 0.6, 0.52); cabin(b, g, -0.24, 0.82, 1.95, wide, 0.6, paint, [0.34, -0.42]); wheels(b, g, [-0.95, 0.95], wide, 0.3); ends(b, g, len, wide, 0.62);
      for (const s of [-1, 1]) b.box(g, -0.24, 1.48, s * wide * 0.32, 1.4, 0.04, 0.05, TRIM);
      b.soft(g, -0.5, 1.58, 0, 0.9, 0.2, wide * 0.6, "#a5774a", 0.05); b.soft(g, 0.1, 1.55, 0.12, 0.34, 0.18, 0.4, "#5f8a5a", 0.06);
      break;
    case "pickup":
      low(paint, 0.6, 0.46); cabin(b, g, 0.4, 0.8, 1.15, wide, 0.58, paint, [0.56]); wheels(b, g, [-1.12, 1.12], wide, 0.3); ends(b, g, len, wide, 0.62);
      b.box(g, -1, 0.84, 0, 1.34, 0.02, wide * 0.78, TRIM); for (const s of [-1, 1]) b.soft(g, -0.98, 0.92, s * wide * 0.43, 1.5, 0.2, 0.09, paint, 0.03); b.soft(g, -1.7, 0.92, 0, 0.09, 0.2, wide * 0.86, paint, 0.03);
      // Cajones de feria con fruta.
      for (const [x, z, c] of [[-0.72, -0.28, "#d9483b"], [-0.72, 0.3, "#f0a23a"], [-1.3, -0.26, "#6f9c4e"], [-1.3, 0.3, "#e8c23a"]] as const) { b.box(g, x, 0.98, z, 0.48, 0.26, 0.46, "#c89a5e"); for (let i = 0; i < 6; i++) thin(b.sphere(g, x + (i % 3 - 1) * 0.14, 1.14, z + (i > 2 ? 0.1 : -0.1), 0.085, c)); }
      break;
    case "colectivo":
      // Negro con techo amarillo y su letrero de recorrido.
      low("#26282d"); b.soft(g, 1, 0.68, 0, 0.86, 0.1, wide * 0.8, "#26282d", 0.05); cabin(b, g, -0.12, 0.66, 1.6, wide, 0.5, "#f2c230", [0.36, -0.34]); wheels(b, g, [-0.98, 0.98], wide, 0.25); ends(b, g, len, wide, 0.52);
      b.soft(g, 0, 1.3, 0, 0.3, 0.2, 0.74, "#fff8e2", 0.04); b.box(g, 0.156, 1.3, 0, 0.01, 0.09, 0.56, "#c9483a", false); b.box(g, -0.156, 1.3, 0, 0.01, 0.09, 0.56, "#c9483a", false);
      break;
    case "van":
      b.soft(g, -0.18, 0.98, 0, len - 0.36, 1.36, wide * 0.94, paint, 0.16); b.soft(g, len / 2 - 0.36, 0.62, 0, 0.72, 0.58, wide * 0.92, paint, 0.16);
      b.soft(g, len / 2 - 0.42, 1.26, 0, 0.2, 0.52, wide * 0.8, GLASS, 0.07).rotation.z = 0.34; for (const s of [-1, 1]) { b.soft(g, len / 2 - 0.86, 1.28, s * wide * 0.462, 0.6, 0.42, 0.03, GLASS, 0.02); b.soft(g, len / 2 - 0.44, 1.06, s * wide * 0.53, 0.1, 0.17, 0.12, TRIM, 0.03); b.box(g, -0.5, 0.98, s * wide * 0.476, 1.7, 0.36, 0.012, "#fff8ea", false); thin(b.sphere(g, -0.5, 0.98, s * wide * 0.48, 0.26, "#d9743c")).scale.z = 0.02; b.box(g, 0.44, 0.96, s * wide * 0.474, 0.014, 1.1, 0.01, TRIM, false); }
      wheels(b, g, [-1.1, 1.14], wide, 0.28); ends(b, g, len, wide, 0.56); break;
    case "micro": {
      // La micro de siempre: colorida, con ventanas y su letrero de destino.
      b.soft(g, 0, 1.24, 0, len, 1.86, wide * 0.94, paint, 0.18); b.box(g, 0, 0.86, 0, len * 0.985, 0.2, wide * 0.955, "#fff6e2", false); b.soft(g, 0, 2.16, 0, len * 0.97, 0.16, wide * 0.9, "#fff6e2", 0.07);
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { b.soft(g, -2.45 + i * 0.86, 1.58, s * wide * 0.468, 0.72, 0.58, 0.03, GLASS, 0.02); b.box(g, -2.3 + i * 0.86, 1.6, s * wide * 0.482, 0.03, 0.42, 0.008, "#8fb0bd", false).rotation.z = -0.5; }
      for (const x of [2.72, -0.6]) { b.soft(g, x, 1.16, wide * 0.472, 0.62, 1.5, 0.03, "#33444f", 0.02); b.box(g, x, 1.16, wide * 0.488, 0.02, 1.44, 0.012, STEEL, false); }
      b.soft(g, len / 2 - 0.02, 1.52, 0, 0.07, 0.86, wide * 0.8, GLASS, 0.03); b.soft(g, len / 2 + 0.01, 2.06, 0, 0.07, 0.2, wide * 0.62, DARK, 0.02); b.box(g, len / 2 + 0.05, 2.06, 0, 0.008, 0.07, wide * 0.48, "#ffc85a", false);
      b.soft(g, -len / 2 + 0.02, 1.6, 0, 0.06, 0.6, wide * 0.7, GLASS, 0.03); for (const s of [-1, 1]) { b.box(g, len / 2 + 0.06, 1.7, s * wide * 0.52, 0.05, 0.34, 0.13, TRIM); b.box(g, len / 2 - 0.02, 1.9, s * wide * 0.5, 0.18, 0.04, 0.05, TRIM); }
      b.soft(g, -0.6, 2.32, 0, 1.3, 0.18, wide * 0.6, "#d8d4c6", 0.06);
      wheels(b, g, [-1.9, 2], wide, 0.36); ends(b, g, len, wide, 0.68); break;
    }
    case "truck":
      b.box(g, -0.4, 0.6, 0, len * 0.84, 0.14, wide * 0.6, DARK); b.soft(g, -0.76, 1.5, 0, 3.9, 1.72, wide * 0.96, "#f3ecdb", 0.07); b.box(g, -0.76, 1.5, 0, 3.7, 0.4, wide * 0.972, paint, false);
      for (let i = 0; i < 9; i++) for (const s of [-1, 1]) b.box(g, -2.5 + i * 0.44, 1.5, s * wide * 0.484, 0.02, 1.6, 0.01, "#d8cfba", false);
      b.soft(g, 2.05, 1.1, 0, 1.42, 1.5, wide * 0.92, paint, 0.16); b.soft(g, 2.72, 1.44, 0, 0.12, 0.62, wide * 0.78, GLASS, 0.05); for (const s of [-1, 1]) { b.soft(g, 2.14, 1.44, s * wide * 0.456, 0.62, 0.52, 0.03, GLASS, 0.02); b.soft(g, 2.68, 1.36, s * wide * 0.56, 0.08, 0.34, 0.12, TRIM, 0.03); b.cylinder(g, 1.4, 1.6, s * wide * 0.4, 0.05, 1.5, STEEL); }
      wheels(b, g, [-2, -1.28, 2], wide, 0.36); ends(b, g, len, wide, 0.66); break;
  }
}

const cache = new WeakMap<Builder, Map<string, THREE.BufferGeometry>>();
/** Carrocería de una pieza. Cada modelo y color se construye una sola vez. */
export function vehicleGeometry(b: Builder, kind: VehicleKind, paint: string): THREE.BufferGeometry {
  let known = cache.get(b);
  if (!known) cache.set(b, known = new Map());
  const key = `${kind}${paint}`;
  const ready = known.get(key);
  if (ready) return ready;
  const g = new THREE.Group();
  build(b, g, kind, paint);
  g.updateMatrixWorld(true);
  const parts: THREE.Mesh[] = [];
  g.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
  // Llantas, manillas y zócalos a ras de la chapa: cada cual en su plano.
  settleFaces(parts);
  const made = mergeSolid(parts)!;
  known.set(key, made);
  return made;
}
