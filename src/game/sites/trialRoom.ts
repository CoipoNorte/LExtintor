import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import { BOTTLE_HALF, BOTTLE_TOP } from "../rules/skills";
import type { LevelDef, WallDef } from "../world/levelTypes";
import type { ScenarioDef } from "../world/scenarios";
import type { Wing } from "./index";
import type { SiteFolk } from "./gasCast";
import type { SitePlan } from "./siteLife";
import { hallLevel, type OutPiece } from "./outskirts";
import type { Patch } from "./patch";

/**
 * Sala de pruebas del Laboratorio: una casa de mentira con cocina, living y
 * computadora, y un vidrio de doble fondo desde el que miran los de Nube
 * Oscura. Cada nivel del extintor ABC trae más focos y una sala más grande.
 */
export const trialWing = (level: number) => `pruebas-${level}`;
export const trialLevel = (wing: string | null | undefined) => Number(/^pruebas-(\d+)$/.exec(wing ?? "")?.[1] ?? 0);
/** Fondo del cuarto de observación, detrás del vidrio. */
const BOOTH = 2.6, HALL = 3.4;
export interface TrialSpec { /** Nivel que se gana, de 1 a 20. */ level: number; fires: number; /** Segundos entre un foco y el siguiente. */ every: number; /** Cuántos prenden de entrada. */ start: number; w: number; d: number; rooms: number }
/** La dureza de cada prueba: la casa crece hasta la décima; desde ahí, más focos y menos respiro. */
export function trialSpec(level: number): TrialSpec {
  const n = Math.max(1, Math.min(BOTTLE_TOP, level)), size = Math.min(BOTTLE_HALF, n), k = (size - 1) / (BOTTLE_HALF - 1), rooms = n >= 8 ? 5 : n >= 4 ? 4 : 3;
  return { level: n, fires: 5 + n * 2, every: Math.round((9.5 - 4.7 * k - (n - size) * 0.12) * 10) / 10, start: n >= 15 ? 4 : n >= 7 ? 3 : n >= 3 ? 2 : 1, rooms, w: Math.round(rooms * (5.2 + k * 1.2) * 10) / 10, d: Math.round((10.4 + k * 3.2) * 10) / 10 };
}
type Cell = { name: string; tint: string; pieces: (x: number, z: number, w: number, d: number, more: boolean) => OutPiece[] };
const PI = Math.PI;
/** Lo que arde aquí lo apaga un ABC: papel, tela, líquidos y corriente. El aceite de cocina, no; por eso no hay. */
const CELLS: Cell[] = [
  { name: "Cocina", tint: "#e9d8b4", pieces: (x, z, w, d, more) => [
    ["counter", x - w / 2 + 1.5, z - d / 2 + 0.6, 2.3, 0.8, 0.9, { fire: "A", name: "paños de cocina" }], ["fridge", x + w / 2 - 0.8, z - d / 2 + 0.7, 0.8, 0.8, 1.5, { fire: "C", name: "refrigerador" }],
    ["table", x + 0.2, z + 0.7, 1.2, 1, 0.5, { fire: "B", name: "botella de alcohol" }], ...(more ? [["bin", x - w / 2 + 0.6, z + d / 2 - 0.9, 0.6, 0.6, 0.8, { fire: "A", name: "basurero de papel" }] as OutPiece] : [])] },
  { name: "Living", tint: "#d9b8a4", pieces: (x, z, w, d, more) => [
    ["sofa", x, z - d / 2 + 0.7, 2.2, 0.9, 0.85, { fire: "A", name: "sillón del living" }], ["screen", x - w / 2 + 1, z + d / 2 - 0.9, 1.3, 0.4, 1.1, { rot: PI, fire: "C", name: "televisor" }],
    ["shelf", x + w / 2 - 0.9, z - d / 2 + 0.6, 1.1, 0.4, 1.6, { fire: "A", name: "estante de libros" }], ...(more ? [["lamp", x - w / 2 + 0.6, z - d / 2 + 0.6, 0.45, 0.45, 1.25, { fire: "C", name: "lámpara" }] as OutPiece] : [])] },
  { name: "Computadora", tint: "#b9cde0", pieces: (x, z, w, d, more) => [
    ["pcdesk", x - 0.2, z - d / 2 + 0.7, 1.6, 0.8, 1.2, { fire: "C", name: "computadora" }], ["printer", x + w / 2 - 0.8, z + 0.2, 0.7, 0.6, 1, { fire: "C", name: "impresora" }],
    ["box", x - w / 2 + 0.7, z + d / 2 - 0.9, 0.7, 0.6, 0.6, { fire: "A", name: "cajas de papel" }], ...(more ? [["rack", x + w / 2 - 0.7, z - d / 2 + 0.7, 0.8, 0.7, 1.7, { fire: "C", name: "servidor chico" }] as OutPiece] : [])] },
  { name: "Taller", tint: "#cdbf9c", pieces: (x, z, w, d, more) => [
    ["workbench", x, z - d / 2 + 0.7, 2.2, 0.8, 1, { fire: "A", name: "banco con aserrín" }], ["drums", x + w / 2 - 1, z + 0.6, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bidón de solvente" }],
    ...(more ? [["panel", x - w / 2 + 0.8, z + 0.2, 1, 0.5, 1.6, { fire: "C", name: "tablero del taller" }] as OutPiece] : [])] },
  { name: "Dormitorio", tint: "#cbb6d6", pieces: (x, z, w, d) => [
    ["guestbed", x - 0.4, z - d / 2 + 1.4, 1.8, 2, 0.75, { fire: "A", name: "cama sin hacer" }], ["cabinet", x + w / 2 - 0.8, z + 0.4, 0.9, 0.6, 1.4, { fire: "A", name: "clóset" }],
    ["mannequin", x - w / 2 + 0.6, z + d / 2 - 0.9, 0.5, 0.5, 1.5, { fire: "A", name: "maniquí con pijama" }]] },
];
const order = (n: number) => n === 5 ? [3, 0, 1, 2, 4] : n === 4 ? [0, 1, 2, 3] : [0, 1, 2];
/** Medidas de una prueba: dónde va cada pieza de la casa y el vidrio. */
export function trialPlan(spec: TrialSpec) {
  const depth = spec.d + BOOTH, north = -depth / 2, glass = north + BOOTH, south = depth / 2, back = south - HALL, w = spec.w / spec.rooms;
  return { depth, north, glass, south, back, cells: order(spec.rooms).map((id, i) => ({ cell: CELLS[id], x: -spec.w / 2 + w * (i + 0.5), z: (glass + back) / 2, w, d: back - glass })) };
}
export function generateTrial(def: ScenarioDef, level: number): LevelDef {
  const spec = trialSpec(level), { depth, north, glass, back, south, cells } = trialPlan(spec), walls: WallDef[] = [
    // El vidrio: abajo antepecho; arriba, el reflejo que pone la escena.
    { x: 0, z: glass, w: spec.w, d: 0.24, h: 0.8 },
  ];
  cells.forEach(({ x, w, z, d }, i) => {
    if (i) walls.push({ x: x - w / 2, z, w: 0.2, d, h: 1.5 });
    // Cada pieza se abre al pasillo por una puerta ancha.
    const side = (w - 2) / 2;
    walls.push({ x: x - w / 2 + side / 2, z: back, w: side, d: 0.2, h: 0.9 }, { x: x + w / 2 - side / 2, z: back, w: side, d: 0.2, h: 0.9 });
  });
  return hallLevel(def, {
    wing: trialWing(spec.level), name: `Sala de pruebas ${spec.level}`, seed: 0x7e57 + spec.level, w: spec.w, d: depth, walls,
    zones: [["Observación", -spec.w / 2, spec.w / 2, north, glass, "#3f4652"], ...cells.map(({ cell, x, z, w, d }) => [cell.name, x - w / 2, x + w / 2, z - d / 2, z + d / 2, cell.tint] as const), ["Pasillo", -spec.w / 2, spec.w / 2, back, south, "#c9d2d6"]],
    pieces: cells.flatMap(({ cell, x, z, w, d }) => cell.pieces(x, z, w, d, spec.level >= 5)),
    spots: [], stations: [["ABC", -spec.w / 2 + 0.8, back + 1]], start: { x: 0, z: south - 1.6 },
  });
}
export function trialGround(level: number): Patch[] {
  const spec = trialSpec(level), { depth, north, back, south, cells } = trialPlan(spec);
  return [[0, 0, spec.w, depth, "#b9c4c9"], [0, north + BOOTH / 2, spec.w, BOOTH, "#2f3540"], ...cells.map(({ cell, x, z, w, d }): Patch => [x, z, w - 0.2, d - 0.2, cell.tint]), [0, (back + south) / 2, spec.w - 0.4, 0.2, "#e0a23a"]];
}
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, outfit: "coat", cloth: "#e4e6ea", trim: "#5a4a78", gear: ["clipboard"], ...part });
/** Quienes miran. No es que quieran mal: es que miden todo, menos lo que importa. */
export const WATCHERS: readonly SiteFolk[] = [
  { name: "Doctora Estrato", job: "Pruebas de Nube Oscura", x: -2.4, z: 0, look: look({ ...COATS.chinchilla, species: "chinchilla", eyes: "stern", gear: ["clipboard", "badge"] }), lines: ["Aquí nadie te ve. Es un espejo. Haz como si nada.", "Anoto: «parpadea». Interesante."] },
  { name: "Practicante Niebla", job: "Botón rojo", x: 0, z: 0, look: look({ eyes: "round" }), lines: ["Yo solo aprieto el botón. Me dijeron que era el de la luz.", "¿Puedo apretar otro? ¿No? Bueno."] },
  { name: "Doctor Cirro", job: "Estadística", x: 2.4, z: 0, look: look({ ...COATS.mara, species: "mara", eyes: "sleepy", gear: ["glasses", "clipboard"] }), lines: ["Según mis cálculos, el sillón se quema el ochenta por ciento de las veces. Es un buen sillón.", "El café está incluido en el experimento."] },
];
/** Quienes miran, detrás del vidrio de esa sala. */
const watching = (level: number): SiteFolk[] => { const { north } = trialPlan(trialSpec(level)); return WATCHERS.map((w) => ({ ...w, z: north + BOOTH / 2 })); };
const PLAN: SitePlan = {
  open: "Aquí no hay oleadas: hay pruebas.", perRound: 0, hazards: [], spills: [], cut: { kinds: [], label: "", done: "", lesson: "" },
  lessons: ["El polvo ABC sirve para sólidos, líquidos y corriente. Para aceite de cocina, no: ahí va el K."],
};
/** Las salas, como cualquier otra puerta del Laboratorio. */
export const TRIAL_WINGS: Record<string, Wing> = Object.fromEntries(Array.from({ length: BOTTLE_TOP }, (_, i): [string, Wing] => [trialWing(i + 1), { name: `Sala de pruebas ${i + 1}`, generate: (def) => generateTrial(def, i + 1), ground: trialGround(i + 1), plan: PLAN, folk: watching(i + 1), visitors: [] }]));
