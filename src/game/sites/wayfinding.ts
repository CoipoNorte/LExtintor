import * as THREE from "three";
import type { Builder } from "../render/builder";
import { blocksPoint } from "../world/geometry";
import type { FurnitureDef, LevelDef } from "../world/levelTypes";
import { levelColliders } from "../world/levelShape";
import { getScenario, type ScenarioId } from "../world/scenarios";
import { Stream } from "../world/waterways";
import { gateFront } from "./metroGate";

/**
 * Señales de la ciudad: en cada cruce de senderos, un poste con flechas al Metro
 * (rojo, con la M) y a los buses (roja la de la ciudad, azul la de la naturaleza). La misma señal en todas las zonas,
 * como en una ciudad de verdad: se aprende una vez y sirve para todas.
 */
export type BusLine = "roja" | "azul";
export type WayTo = "metro" | BusLine;
/** Dos líneas que se cruzan en el Centro: la Roja recorre la ciudad y la Azul sale a la naturaleza. */
export const BUS_LINES: Record<BusLine, { name: string; color: string; stops: readonly ScenarioId[] }> = {
  roja: { name: "Línea Roja", color: "#d8362f", stops: ["centro", "gasolinera", "servidores", "laboratorio", "fundidora"] },
  azul: { name: "Línea Azul", color: "#2f6fae", stops: ["centro", "playa", "represa", "reserva", "basural"] },
};
/** Paraderos que no están junto a la salida de la zona. */
const APART_STOPS: Partial<Record<ScenarioId, { x: number; z: number }>> = { centro: { x: 6.4, z: 8.8 } };
export interface BusStop { line: BusLine; x: number; z: number }
/** Dónde se toma cada línea en esta zona. */
export function busStops(id: ScenarioId | null | undefined): BusStop[] {
  const def = id && getScenario(id);
  if (!def) return [];
  return (Object.keys(BUS_LINES) as BusLine[]).filter((line) => BUS_LINES[line].stops.includes(def.id)).map((line) => ({ line, ...((line === "azul" && APART_STOPS[def.id]) || { x: def.exitTent.x, z: def.exitTent.z }) }));
}
export const BUS_STOPS: readonly ScenarioId[] = [...new Set(Object.values(BUS_LINES).flatMap((l) => l.stops))];
export const hasBus = (id: ScenarioId | null | undefined) => !!id && BUS_STOPS.includes(id);
/** La línea que une dos zonas sin transbordo. */
export const lineTo = (from: ScenarioId, to: ScenarioId) => (Object.keys(BUS_LINES) as BusLine[]).find((line) => BUS_LINES[line].stops.includes(from) && BUS_LINES[line].stops.includes(to)) ?? null;
export interface Way { to: WayTo; /** Hacia dónde apunta, como `rot`. */ dir: number; /** Metros en línea recta. */ far: number }
/** Hasta dónde hay que llegar para tomar cada uno. */
export function wayGoals(id: ScenarioId): Array<{ to: WayTo; x: number; z: number }> {
  const gate = gateFront(id);
  return [...(gate ? [{ to: "metro" as const, x: gate.x, z: gate.z }] : []), ...busStops(id).map(({ line, x, z }) => ({ to: line, x: x + 1.1, z: z + 0.8 }))];
}
/** Una señal cada tanto: que siempre haya otra a la vista, sin llenar el prado de postes. */
export const APART = 17;
const MOST = 9;
type Line = ReadonlyArray<readonly [number, number]>;

export function addWayfinding(level: LevelDef, id: ScenarioId, paths: readonly Line[], /** Por donde pasan vehículos. */ roads: readonly Line[] = []): LevelDef {
  const goals = wayGoals(id);
  if (!goals.length) return level;
  const solids = levelColliders(level), waters = [...(level.outside?.streams ?? []), ...(level.brooks ?? []), ...(level.meadow?.streams ?? [])].map((s) => new Stream(s).samples(1));
  const wet = (x: number, z: number) => waters.some((s) => s.some((p) => Math.hypot(p.x - x, p.z - z) < p.width / 2 + 1));
  const def = getScenario(id)!;
  const people = [...level.npcSpots, ...level.extinguisherStations, level.playerStart, ...def.center.rabbits, ...level.spawns];
  const tall = level.furniture.filter((f) => f.h > 1.2);
  const [halfW, north, south] = [level.width / 2 - 2, (level.centerZ ?? 0) - level.depth / 2 + 2, (level.centerZ ?? 0) + level.depth / 2 - 2];
  const free = (x: number, z: number) => Math.abs(x) < halfW && z > north && z < south && !blocksPoint(solids, x, z, 1.72) && !wet(x, z)
    && people.every((p) => Math.hypot(p.x - x, p.z - z) > 1.7)
    && !tall.some((f) => Math.abs(f.x - x) < f.w / 2 + 0.5 && Math.abs(f.z - z) < f.d / 2 + 0.5)
    && paths.every((line) => line.every(([a, b], i) => i === 0 || off(x, z, line[i - 1], [a, b]) > 1.25))
    && roads.every((line) => line.every(([a, b], i) => i === 0 || off(x, z, line[i - 1], [a, b]) > 2.6));
  const apart = id === "centro" ? 9 : APART;
  const posts: Array<{ x: number; z: number }> = [];
  // Primero los cruces y los quiebres; lo más cercano al centro del mapa, antes.
  const nodes = paths.flatMap((line) => line.flatMap(([x, z], i) => i ? [{ x, z }, { x: (x + line[i - 1][0]) / 2, z: (z + line[i - 1][1]) / 2 }] : [{ x, z }])).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z));
  for (const node of nodes) {
    if (posts.length >= MOST) break;
    if (goals.some((g) => Math.hypot(g.x - node.x, g.z - node.z) < 6) || posts.some((p) => Math.hypot(p.x - node.x, p.z - node.z) < apart)) continue;
    const spot = [1.5, 1.9, 2.4, 3.2, 4].flatMap((r) => Array.from({ length: 12 }, (_, i) => ({ x: node.x + Math.cos(i * Math.PI / 6) * r, z: node.z + Math.sin(i * Math.PI / 6) * r }))).find((p) => free(p.x, p.z));
    if (!spot) continue;
    posts.push(spot);
    const [x, z] = [Math.round(spot.x * 100) / 100, Math.round(spot.z * 100) / 100];
    level.furniture.push({
      id: `${id}-way-${posts.length}`, kind: "wayfinder", x, z, w: 0.4, d: 0.4, h: 2.7, rot: 0, room: 0, burnable: false, variant: 0,
      ways: goals.map(({ to, x: gx, z: gz }) => ({ to, dir: Math.atan2(gx - x, gz - z), far: Math.round(Math.hypot(gx - x, gz - z)) })),
    });
  }
  return level;
}
function off(x: number, z: number, [ax, az]: readonly [number, number], [bx, bz]: readonly [number, number]) {
  const [dx, dz] = [bx - ax, bz - az], t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(ax + dx * t - x, az + dz * t - z);
}

export const METRO_RED = "#c9473a", BUS_BLUE = BUS_LINES.azul.color;
const CREAM = "#fff6e4", POST = "#3d5a5e";
/** La M y el bus, dibujados con piezas planas sobre un tablero que mira a +z. */
export function buildPictogram(b: Builder, g: THREE.Object3D, to: WayTo, x: number, y: number, z: number, s: number) {
  if (to === "metro") {
    for (const k of [-1, 1]) { b.box(g, x + k * 0.36 * s, y, z, 0.15 * s, 0.76 * s, 0.012, CREAM, false); b.box(g, x + k * 0.17 * s, y + 0.12 * s, z, 0.14 * s, 0.52 * s, 0.012, CREAM, false).rotation.z = k * -0.62; }
    return;
  }
  b.box(g, x, y + 0.05 * s, z, 0.92 * s, 0.6 * s, 0.012, CREAM, false);
  for (const k of [-1, 0, 1]) b.box(g, x + k * 0.28 * s, y + 0.15 * s, z + 0.008, 0.21 * s, 0.22 * s, 0.01, to === "roja" ? BUS_LINES.roja.color : BUS_BLUE, false);
  for (const k of [-1, 1]) { const w = b.cylinder(g, x + k * 0.26 * s, y - 0.28 * s, z + 0.002, 0.12 * s, 0.014, CREAM); w.rotation.x = Math.PI / 2; w.castShadow = false; }
}
/** Poste con una flecha por destino, legible por las dos caras. */
export function buildWayfinder(b: Builder, g: THREE.Object3D, f: FurnitureDef) {
  b.cylinder(g, 0, 0.05, 0, 0.19, 0.1, "#b9b2a4"); b.cylinder(g, 0, 1.3, 0, 0.05, 2.5, POST); b.sphere(g, 0, 2.6, 0, 0.1, "#f0c419");
  (f.ways ?? []).forEach(({ to, dir }, i) => {
    const arm = new THREE.Group(), color = to === "metro" ? METRO_RED : BUS_LINES[to].color;
    // El tablero crece hacia +x: girado, apunta a `dir`.
    arm.position.y = 2.2 - i * 0.48; arm.rotation.y = dir - Math.PI / 2; g.add(arm);
    b.box(arm, 0.5, 0, 0, 0.96, 0.38, 0.07, color); b.box(arm, 0.5, 0.17, 0, 0.965, 0.03, 0.078, CREAM, false); b.box(arm, 0.5, -0.17, 0, 0.965, 0.03, 0.078, CREAM, false);
    const tip = b.cylinder(arm, 1.02, 0, 0, 0.22, 0.07, color); tip.scale.set(1, 1, 1); tip.geometry = tipShape(); tip.rotation.set(0, 0, 0);
    for (const face of [1, -1]) {
      const side = new THREE.Group(); side.rotation.y = face > 0 ? 0 : Math.PI; arm.add(side);
      buildPictogram(b, side, to, face * 0.34, 0, 0.042, 0.32);
      // Tres galones que empujan hacia la punta.
      for (let k = 0; k < 2; k++) for (const s of [-1, 1]) b.box(side, face * (0.68 + k * 0.17), s * 0.045, 0.042, 0.13, 0.045, 0.01, CREAM, false).rotation.z = -s * face * 0.75;
    }
  });
}
/** Punta triangular del tablero. */
function tipShape() {
  const shape = new THREE.Shape([new THREE.Vector2(-0.05, -0.19), new THREE.Vector2(0.2, 0), new THREE.Vector2(-0.05, 0.19)]);
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false }); g.translate(0, 0, -0.035);
  return g;
}
/** Disco alto de la parada, hermano del de la M: se ve desde lejos. */
export function buildStopFlag(b: Builder, g: THREE.Object3D, x: number, z: number, line: BusLine = "roja") {
  const { color } = BUS_LINES[line];
  b.cylinder(g, x, 1.4, z, 0.055, 2.8, "#8f979c"); b.cylinder(g, x, 0.08, z, 0.16, 0.16, "#6a6f74");
  b.cylinder(g, x, 2.8, z, 0.42, 0.14, CREAM).rotation.x = Math.PI / 2; b.cylinder(g, x, 2.8, z, 0.37, 0.17, color).rotation.x = Math.PI / 2;
  for (const face of [0, Math.PI]) { const side = new THREE.Group(); side.position.set(x, 2.8, z); side.rotation.y = face; g.add(side); buildPictogram(b, side, line, 0, 0.01, 0.092, 0.46); }
  // Recorrido: la línea con sus paradas, y esta marcada.
  b.soft(g, x, 1.45, z + 0.07, 0.34, 0.72, 0.04, CREAM, 0.03); b.box(g, x, 1.45, z + 0.095, 0.035, 0.56, 0.01, color, false);
  for (let i = 0; i < 5; i++) { const d = b.cylinder(g, x, 1.21 + i * 0.12, z + 0.1, i === 2 ? 0.045 : 0.03, 0.012, i === 2 ? "#ffd24a" : color); d.rotation.x = Math.PI / 2; d.castShadow = false; }
}
const NAME: Record<WayTo, string> = { metro: "Metro", roja: "Bus, Línea Roja", azul: "Bus, Línea Azul" };
const ROSE = ["sur", "sureste", "este", "noreste", "norte", "noroeste", "oeste", "suroeste"];
/** Lo que se lee de cerca. */
export const readWays = (ways: readonly Way[]) => ways.map(({ to, far, dir }) => `${NAME[to]}: ${far} m, al ${ROSE[Math.round(((dir + Math.PI * 2) % (Math.PI * 2)) / (Math.PI / 4)) % 8]}.`).join(" ");
export const wayName = (to: WayTo) => NAME[to];
