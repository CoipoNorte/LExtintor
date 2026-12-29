import type * as THREE from "three";
import type { Builder } from "../render/builder";

/**
 * Las diecinueve tallas del Halo. Se hicieron con madera de árboles milenarios
 * partidos por el rayo; por eso llevan una veta encendida que nunca se apaga.
 */
export interface Statue { name: string; legend: string }
/** Cuántas tallas se pueden encontrar en cada etapa. */
export const STATUE_TIERS = [3, 13, 19] as const;
export const STATUES: Statue[] = [
  { name: "El Halo", legend: "Un aro y nada dentro. Decían que por ahí entra la luz cuando nadie mira." },
  { name: "La Vigía", legend: "Una coneja con las orejas en alto. Escuchaba al bosque y avisaba a los demás." },
  { name: "La Semilla", legend: "Se enterraba junto a cada árbol nuevo. Esta nadie volvió a buscarla." },
  { name: "El Caracol del Alba", legend: "Lleva el Halo por casa. Llega tarde a todo y nunca se pierde nada." },
  { name: "El Búho Quieto", legend: "Sus ojos son dos aros. Lo ponían donde los pequeños tenían miedo de noche." },
  { name: "La Trucha del Arroyo", legend: "Salta a través del Halo. Pedían con ella que el agua no faltara." },
  { name: "El Oso Dormido", legend: "Duerme abrazado al aro. Recordaba que el bosque también descansa." },
  { name: "La Araucaria Niña", legend: "Tallada en la madera de su propia madre, que cayó en una tormenta." },
  { name: "Las Dos Manos", legend: "Una da y la otra recibe. Entre ambas, el Halo. No se sabe cuál es cuál." },
  { name: "La Luna Partida", legend: "La mitad que falta estaba en otra talla. O eso prometía quien la hizo." },
  { name: "El Zorro que Vuelve", legend: "Mira hacia atrás. Se dejaba en la puerta de quien se iba de viaje." },
  { name: "La Abeja Madre", legend: "Hace su ronda alrededor del aro. Con ella se agradecía la fruta." },
  { name: "El Rayo", legend: "Lo que partió el árbol, hecho del árbol partido. Nadie lo tallaba con miedo." },
  { name: "La Cabra de la Cumbre", legend: "Sus cuernos cierran el círculo. Marcaba el sendero alto, hoy perdido." },
  { name: "La Barca Vacía", legend: "Cruzaba el arroyo sin nadie a bordo. Siempre aparecía en la orilla buena." },
  { name: "La Vizcacha de la Brasa", legend: "Una vizcacha pequeña que sostiene una llama sin quemarse. ¿No te suena de algo?" },
  { name: "La Espiral", legend: "Si la sigues con el dedo, acabas donde empezaste. Pero más tranquilo." },
  { name: "La Lluvia Buena", legend: "Tres gotas bajo el Halo. Venía sola cuando algo ardía. Dicen que aún viene." },
  { name: "El Guardián", legend: "El último en tallarse. Lleva el Halo en la cabeza y las patas abiertas: pasa, estás en casa." },
];

/** Etapa abierta (0, 1 o 2) según lo encontrado; con todas, 3. */
export function statueTier(found: ReadonlySet<number>): number {
  const tier = STATUE_TIERS.findIndex((size) => Array.from({ length: size }, (_, i) => i).some((i) => !found.has(i)));
  return tier < 0 ? 3 : tier;
}
/** Tallas que aún pueden salir en la etapa abierta. */
export function statuePool(found: ReadonlySet<number>): number[] {
  const size = STATUE_TIERS[Math.min(2, statueTier(found))];
  return Array.from({ length: size }, (_, i) => i).filter((i) => !found.has(i));
}
/** Las que Flora ya ha puesto en la mesa: ninguna hasta reunir las tres primeras. */
export const shownStatues = (found: ReadonlySet<number>): number[] => statueTier(found) === 0 ? [] : [...found].sort((a, b) => a - b);

const WOOD = "#b5824f";
const DARK = "#7d5433";
const PALE = "#d8ad74";
const CHAR = "#4a3326";
const GLOW = "#ffc65c";

/** Talla de unos 0,5 m de alto apoyada en el suelo de `g`. */
export function buildStatue(b: Builder, g: THREE.Object3D, index: number) {
  const ball = (x: number, y: number, z: number, r: number, c = WOOD, sy = 1) => b.sphere(g, x, y, z, r, c, sy);
  const post = (x: number, y: number, z: number, r0: number, r1: number, h: number, c = WOOD, n = 10) => b.taper(g, x, y, z, r0, r1, h, c, n);
  const halo = (x: number, y: number, z: number, r: number, t = 0.022, c = PALE) => b.hoop(g, x, y, z, r, t, c);
  const spark = (x: number, y: number, z: number, h: number, tilt = 0) => { const m = b.box(g, x, y, z, 0.012, h, 0.012, GLOW, false); m.rotation.z = tilt; return m; };
  const eyes = (x: number, y: number, z: number, r = 0.012) => { for (const s of [-1, 1]) ball(s * x, y, z, r, CHAR); };
  // Peana con los anillos del árbol.
  post(0, 0.035, 0, 0.15, 0.135, 0.07, DARK, 12);
  post(0, 0.073, 0, 0.125, 0.125, 0.008, PALE, 12);
  switch (index) {
    case 0: halo(0, 0.3, 0, 0.17, 0.034); spark(-0.1, 0.17, 0.02, 0.1, 0.5); break;
    case 1:
      ball(0, 0.18, 0, 0.09, WOOD, 1.3); ball(0, 0.32, 0.01, 0.068); eyes(0.026, 0.335, 0.068);
      for (const s of [-1, 1]) post(s * 0.032, 0.45, 0, 0.02, 0.026, 0.17, PALE, 8).rotation.z = -s * 0.12;
      halo(0, 0.2, 0.09, 0.045, 0.01); break;
    case 2: ball(0, 0.22, 0, 0.12, WOOD, 1.25); post(0, 0.4, 0, 0.015, 0.008, 0.1, DARK, 6); for (const s of [-1, 1]) { const leaf = ball(s * 0.05, 0.45, 0, 0.05, PALE, 0.45); leaf.rotation.z = s * 0.5; } spark(0.02, 0.22, 0.12, 0.16, 0.2); break;
    case 3: ball(0.02, 0.12, 0, 0.055, PALE, 0.6).scale.x = 0.32; ball(0.15, 0.19, 0, 0.032, PALE, 1.4); for (const s of [-1, 1]) post(0.16, 0.26, s * 0.015, 0.006, 0.006, 0.07, PALE, 5); halo(-0.02, 0.25, 0, 0.11, 0.034, WOOD); halo(-0.02, 0.25, 0, 0.045, 0.025, DARK); break;
    case 4: ball(0, 0.24, 0, 0.12, WOOD, 1.35); for (const s of [-1, 1]) { halo(s * 0.045, 0.32, 0.098, 0.034, 0.012); ball(s * 0.045, 0.32, 0.1, 0.014, CHAR); post(s * 0.075, 0.42, 0, 0.03, 0.004, 0.08, DARK, 5); ball(s * 0.11, 0.21, 0, 0.055, DARK, 1.7); } post(0, 0.28, 0.12, 0.016, 0.002, 0.04, GLOW, 5).rotation.x = Math.PI; break;
    case 5: { halo(0, 0.27, 0, 0.15, 0.018); const body = ball(0, 0.3, 0, 0.055, PALE, 0.75); body.scale.x = 0.27; body.rotation.z = 0.55; post(-0.15, 0.2, 0, 0.05, 0.006, 0.09, WOOD, 4).rotation.z = -0.9; ball(0.1, 0.375, 0.04, 0.01, CHAR); break; }
    case 6: ball(0, 0.16, 0, 0.12, WOOD, 0.75).scale.x = 0.34; ball(0.13, 0.17, 0.05, 0.065); for (const s of [-1, 1]) ball(0.13 + s * 0.042, 0.23, 0.04, 0.022, DARK); halo(-0.02, 0.2, 0.09, 0.075, 0.016); break;
    case 7: post(0, 0.25, 0, 0.032, 0.02, 0.36, DARK, 8); for (let k = 0; k < 3; k++) for (let i = 0; i < 6; i++) { const a = i * 1.047 + k * 0.5; const arm = post(Math.cos(a) * 0.075 * (1 - k * 0.2), 0.32 + k * 0.07, Math.sin(a) * 0.075 * (1 - k * 0.2), 0.012, 0.028, 0.13 - k * 0.03, k % 2 ? PALE : WOOD, 5); arm.rotation.set(Math.sin(a) * 1.25, 0, -Math.cos(a) * 1.25); } spark(0.03, 0.2, 0.025, 0.14); break;
    case 8: for (const s of [-1, 1]) { const hand = b.soft(g, s * 0.09, 0.2, 0, 0.045, 0.2, 0.1, s > 0 ? WOOD : PALE, 0.02); hand.rotation.z = s * -0.25; for (let i = 0; i < 3; i++) post(s * 0.115, 0.325, -0.032 + i * 0.032, 0.013, 0.01, 0.07, s > 0 ? WOOD : PALE, 6); } halo(0, 0.36, 0, 0.055, 0.014, GLOW); break;
    case 9: { const moon = b.hoop(g, 0, 0.28, 0, 0.14, 0.04, PALE, Math.PI * 1.15); moon.rotation.z = 1.2; spark(0.06, 0.18, 0.03, 0.12, -0.6); ball(0.08, 0.36, 0, 0.018, GLOW); break; }
    case 10: ball(0, 0.15, 0, 0.075, WOOD, 0.9).scale.x = 0.24; ball(0.05, 0.27, 0.02, 0.055); for (const s of [-1, 1]) post(0.05 + s * 0.032, 0.345, 0, 0.022, 0.003, 0.07, DARK, 4); post(0.0, 0.26, 0.05, 0.025, 0.008, 0.09, PALE, 6).rotation.z = 1.4; { const tail = ball(-0.13, 0.2, -0.02, 0.05, PALE, 1.9); tail.rotation.z = 0.5; } halo(0.0, 0.14, 0.085, 0.035, 0.009); break;
    case 11: halo(0, 0.27, 0, 0.14, 0.016, DARK); { const body = ball(0, 0.27, 0.03, 0.06, PALE, 0.85); body.scale.x = 0.17; } for (const x of [-0.03, 0.03]) b.box(g, x, 0.27, 0.03, 0.022, 0.1, 0.115, CHAR, false); for (const s of [-1, 1]) { const w = ball(s * 0.03, 0.35, 0.02, 0.05, WOOD, 0.4); w.rotation.z = s * 0.7; } break;
    case 12: for (const [x, y, r] of [[0.04, 0.4, 0.5], [-0.01, 0.28, -0.75], [-0.02, 0.17, 0.5]]) { b.box(g, x, y, 0, 0.055, 0.17, 0.05, WOOD).rotation.z = -r; spark(x, y, 0.03, 0.15, -r); } break;
    case 13: ball(0, 0.2, 0, 0.075, WOOD, 1.2); ball(0, 0.32, 0.03, 0.05, PALE, 1.15); eyes(0.024, 0.33, 0.075, 0.009); halo(0, 0.41, 0, 0.085, 0.018, DARK); post(0, 0.255, 0.075, 0.016, 0.002, 0.06, PALE, 5).rotation.x = Math.PI; break;
    case 14: { const hull = b.hoop(g, 0, 0.27, 0, 0.16, 0.045, WOOD, Math.PI); hull.rotation.z = Math.PI; hull.scale.z = 1.7; post(0, 0.29, 0, 0.01, 0.01, 0.26, DARK, 6); halo(0, 0.4, 0, 0.05, 0.012); for (const s of [-1, 1]) ball(s * 0.06, 0.1, 0.06, 0.03, PALE, 0.5); break; }
    case 15: ball(0, 0.18, 0, 0.08, WOOD, 1.25); ball(0, 0.32, 0.01, 0.066, PALE); eyes(0.024, 0.33, 0.066); for (const s of [-1, 1]) { halo(s * 0.06, 0.385, -0.005, 0.034, 0.012, WOOD); ball(s * 0.07, 0.22, 0.06, 0.022, PALE); } post(0, 0.24, 0.1, 0.03, 0.003, 0.09, GLOW, 7); break;
    case 16: for (let i = 0; i < 26; i++) { const a = i * 0.5; const r = 0.15 - i * 0.0052; ball(Math.cos(a) * r, 0.26 + Math.sin(a) * r, 0, 0.022 - i * 0.0003, i % 5 ? WOOD : PALE); } ball(0, 0.26, 0, 0.018, GLOW); break;
    case 17: halo(0, 0.42, 0, 0.1, 0.016); for (const [x, y] of [[-0.075, 0.24], [0, 0.18], [0.075, 0.26]]) { ball(x, y, 0, 0.036, PALE); post(x, y + 0.048, 0, 0.03, 0.002, 0.06, PALE, 8); } spark(0, 0.31, 0, 0.09); break;
    default: post(0, 0.2, 0, 0.09, 0.06, 0.24, WOOD); ball(0, 0.36, 0, 0.062, PALE); eyes(0.022, 0.37, 0.058); for (const s of [-1, 1]) { const arm = post(s * 0.115, 0.27, 0.02, 0.02, 0.017, 0.15, WOOD, 7); arm.rotation.z = s * 1.0; } halo(0, 0.44, 0, 0.075, 0.014, GLOW).rotation.x = Math.PI / 2; spark(0, 0.2, 0.082, 0.17, 0.15);
  }
}
