import { crowdGrid } from "./geometry";
import type { Rect } from "./geometry";
import type { FurnitureDef, FurnitureKind, LevelDef, WallDef } from "./levelTypes";
import { RIVER, RIVER_LENGTH, riverAt, riverNear } from "./river";
import { Stream, type Line, type StreamDef } from "./waterways";

/**
 * Las tierras de alrededor del campamento: el viñedo arriba, la cocina y el
 * comedor abajo, la huerta de zanahorias abajo a la derecha, los frutales al
 * este y el prado al oeste. El campamento de siempre queda en el centro, con
 * sus mismas medidas. Aquí fuera no nace ningún foco: se viene a descansar.
 */
export const LAND = { w: 104, d: 90 };
/** Al sur del arroyo, en el mismo mapa, empieza la Pradera: tan grande como el Forestal. */
export const MEADOW_Z = LAND.d / 2;
export const MEADOW = { w: LAND.w, d: 90, z: MEADOW_Z + 45 };
export const inMeadow = (z: number) => z > MEADOW_Z;
export const CORE = { w: 64, d: 46 };

/** Puente de troncos hacia el sendero, en el borde de abajo. */
export const CROSSING = { x: 0, z: 43.9 };

/**
 * Arroyos que nacen fuera, alimentan el río del campamento y vuelven a salir.
 * Los que entran o salen del río empiezan o acaban justo en su orilla.
 */
export const BROOKS: StreamDef[] = [
  { width: 1.5, points: [[-36, -48], [-33.4, -40], [-36.6, -32], [-33, -24.5], [-35, -17.5], [-30.6, -12.6]] },
  { width: 1.5, points: [[28, -48], [24.4, -40.5], [29.4, -32], [34.2, -25], [32.8, -17.5], [30.6, -12.6]] },
  { width: 1.3, points: [[31.3, 6], [36.6, 9.2], [42.8, 7.4], [47.6, 10.4], [55, 9]] },
  { width: 1.3, points: [[-31.3, -5], [-36.8, -8.6], [-42.2, -6.4], [-47.4, -9.2], [-55, -7.6]] },
  { width: 1.4, points: [[29.8, 20.6], [28, 26.5], [23.6, 31.5], [25, 37.5], [19.4, 42.4], [13, 44]] },
  { width: 1.7, points: [[-29.8, 20.6], [-34, 26.8], [-30.6, 33.4], [-33, 39.4], [-24.5, 43.2], [-12, 43.4], [0, 43.9], [8, 43.3], [15.6, 44.6], [26, 45.3], [34, 45], [44, 45.8], [55, 44.8]] },
];

/** Puentes de troncos sobre el río del campamento: hacia el este, el oeste y abajo. */
const LOOP_BRIDGES = [
  { id: "south", x: 0, z: RIVER.north, rot: 0 },
  { id: "east", x: RIVER.side, z: 0, rot: Math.PI / 2 },
  { id: "west", x: -RIVER.side, z: 0, rot: Math.PI / 2 },
];
const BRIDGE = { w: 2.2, d: 3.6 };
/** Dónde saltar los arroyos estrechos: lejos de puentes y vados, para no dar rodeos. */
const HOPS: Array<[brook: number, x: number, z: number]> = [
  [0, -33.2, -25.5], [0, -34.4, -18.5], [1, 28.6, -30.6], [1, 33.3, -19.5], [2, 37.4, 9], [3, -44.6, -7.8], [4, 27.4, 27.4], [4, 24.4, 38.6], [5, -32.2, 30], [5, 21, 45],
];
/** Lo mismo en la vuelta estrecha del río. */
const RIVER_HOPS: Array<[number, number]> = [[RIVER.side, 9.5], [-RIVER.side, 10.6], [RIVER.side, -6], [-14, RIVER.north], [14.6, RIVER.north]];

/** Caminos de tierra de las afueras. */
export const LAND_PATHS: Line[] = [
  // Arriba: del campamento al viñedo, y de allí a los dos lados.
  [[0, -21], [0.4, -25.5], [-1.4, -30], [-8.6, -33.2]],
  [[0.4, -25.5], [8, -28.4], [18, -31.6], [27, -35.6], [36, -33], [41, -24], [42, -12], [39.4, -3], [36, 0.8], [30, 0]],
  [[-8.6, -33.2], [-22, -35], [-34.4, -36.2], [-37.4, -37], [-41, -31], [-41.4, -17], [-38.4, -7.4], [-37, 0], [-30, 0]],
  // El senderito a la puerta de Nickolai.
  [[36, -33], [35.8, -36.4]],
  // A los lados: los frutales y el prado.
  [[36, 0.8], [41, 3.4], [43.2, 7.6], [42.4, 14], [40, 21], [35.6, 25.4], [31.4, 30], [31.6, 35.4]],
  [[-37, 0], [-41.6, 5], [-41, 14], [-43, 23], [-40.6, 32], [-32.2, 36.6], [-24, 36.6], [-20.2, 33.8], [-12, 33.4]],
  // Abajo: la cocina, el comedor, la huerta y el puente del sendero.
  [[0, 19], [0, 24.6], [-3, 29], [-5.4, 33.6], [-12, 33.4]],
  [[-3, 29], [-3.6, 36], [-2, 40.4], [0, 42]],
  [[-3.6, 36], [4, 37.4], [15, 36.8], [24.6, 34.8], [31.6, 35.4]],
  // A la Pradera por los lados, además del puente.
  [[31.6, 35.4], [33.5, 37], [33.5, 41], [34, 45], [34.4, 48.5]],
  [[-40.6, 32], [-43, 38], [-42, 45], [-38, 50]],
];

/** Vados de piedras: donde un camino pasa por encima de un arroyo. */
const FORDS: Array<{ brook: number; x: number; z: number }> = [
  { brook: 0, x: -34.4, z: -36.2 }, { brook: 1, x: 27, z: -35.6 }, { brook: 2, x: 43.2, z: 7.6 },
  { brook: 3, x: -38.4, z: -7.4 }, { brook: 4, x: 24.6, z: 34.8 }, { brook: 5, x: -32.2, z: 36.6 }, { brook: 5, x: 34, z: 45 },
];

export type LandId = "vinedo" | "cocina" | "huerta" | "frutales" | "prado" | "cabana";
/** Nombres que se leen en el mapa. */
export const LANDMARKS: Array<{ id: LandId | "campamento" | "sendero"; name: string; x: number; z: number }> = [
  { id: "vinedo", name: "Viñedo", x: 0, z: -41 }, { id: "cabana", name: "Cabaña de Nickolai", x: 35.8, z: -42.6 }, { id: "prado", name: "Prado", x: -42, z: 10 }, { id: "campamento", name: "Campamento", x: 0, z: 0 }, { id: "sendero", name: "Puente", x: 0, z: 40.6 },
  { id: "frutales", name: "Frutales", x: 42, z: -8 }, { id: "cocina", name: "Cocina", x: -12, z: 27 }, { id: "huerta", name: "Huerta", x: 41, z: 33 },
];

export const MEADOW_MARKS: Array<{ name: string; x: number; z: number }> = [
  { name: "Pradera", x: 0, z: 58 }, { name: "Huerto de Flora", x: 25, z: 68.6 }, { name: "Juegos", x: -24, z: 59.6 }, { name: "Aro de piedra", x: 1.5, z: 77 },
  { name: "Frutales del sur", x: -42, z: 81 }, { name: "Laguna", x: 4, z: 104 }, { name: "Mirador de nubes", x: 34, z: 121 },
];

export const WINERY = { x: -10.4, z: -37.2, w: 5, d: 3.6 };
export const COOKHOUSE = { x: -13.4, z: 29, w: 6.2, d: 4 };
/** Cabaña de Nickolai y Felipito: al otro lado del arroyo, para no confundirla con la bodega. */
export const FOX_DEN = { x: 35.8, z: -39, w: 4.6, d: 3.4 };
export const FRUIT_TREES: Array<{ x: number; z: number; fruit: number }> = [
  { x: 37.4, z: -17.6, fruit: 0 }, { x: 46.4, z: -18.4, fruit: 1 }, { x: 47, z: -12.4, fruit: 2 }, { x: 37, z: -10.6, fruit: 3 }, { x: 46.2, z: -6, fruit: 0 }, { x: 47.4, z: 0.8, fruit: 1 },
  { x: -46.6, z: 4.4, fruit: 2 }, { x: -36.6, z: 9.4, fruit: 0 }, { x: -47, z: 16.4, fruit: 3 }, { x: -36.8, z: 18, fruit: 1 },
];
/** Mitad del ancho y del fondo de una mesa larga con sus bancos. */
export const LONG_TABLES = [{ x: -17, z: 37 }, { x: -10.2, z: 37 }, { x: -13.6, z: 40.7 }];
export const VINE_ROWS = [-39.6, -37, -34.4].map((z) => ({ x: 9.4, z }));
export const CARROT_BEDS = [29.4, 32.2, 35, 37.8].flatMap((z) => [37.6, 45.8].map((x) => ({ x, z })));
export const STALL = { x: 31.6, z: 38.6 };
/** Distancia desde la que tiran los peques con el arco. */
export const KID_TARGETS = [{ x: 7.4, z: 27.6 }, { x: 11.6, z: 27.6 }];
export const KID_RANGE = 4.7;

export interface LandFolk { name: string; job: string; x: number; z: number; radius?: number; scale?: number }
export const LAND_SPOTS: LandFolk[] = [
  { name: "Parra", job: "Viñatera", x: -6.4, z: -34.6, radius: 0.4 },
  { name: "Cazuela", job: "Cocinera jefa", x: -9.2, z: 33, radius: 0.35 },
  { name: "Terrón", job: "Hortelano", x: 33.4, z: 33.2, radius: 0.5 },
  { name: "Membrillo", job: "Cuida los frutales", x: 41.6, z: -8, radius: 0.6 },
  // Peques campistas: dos tiran con arco, dos comen y dos no paran quietos.
  { name: "Pecas", job: "Futura arquera", x: 7.4, z: 27.6 + KID_RANGE, radius: 0, scale: 0.6 },
  { name: "Botón", job: "Arquero de oído", x: 11.6, z: 27.6 + KID_RANGE, radius: 0, scale: 0.58 },
  { name: "Garbanzo", job: "Probador oficial de sándwiches", x: -13.4, z: 38.4, radius: 0.15, scale: 0.64 },
  { name: "Lila", job: "Recolectora de migas", x: -7, z: 39.2, radius: 0.25, scale: 0.56 },
  { name: "Trébol", job: "Rápido como el viento", x: 1.6, z: 33, radius: 1.5, scale: 0.6 },
  { name: "Rayo", job: "Más rápida que Trébol", x: 2.6, z: 33.8, radius: 1.7, scale: 0.58 },
];

export const brookStreams = () => BROOKS.map((s) => new Stream(s));
let cached: Line[] | null = null;
/** Cuánto falta para el arroyo más cercano; negativo si ya se está dentro. */
export function brookDistance(x: number, z: number): number {
  cached ??= brookStreams().map((s) => s.samples(0.9).map((p) => [p.x, p.z]));
  return Math.min(...cached.map((line, i) => lineTo(line, x, z) - BROOKS[i].width / 2));
}
function lineTo(line: Line, x: number, z: number): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1];
    const dx = line[i][0] - ax;
    const dz = line[i][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    const ox = ax + dx * t - x;
    const oz = az + dz * t - z;
    // Sin raíz ni `hypot` hasta el final: se llama cientos de miles de veces al montar el bosque.
    best = Math.min(best, ox * ox + oz * oz);
  }
  return Math.sqrt(best);
}
export const landPathDistance = (x: number, z: number) => Math.min(...LAND_PATHS.map((p) => lineTo(p, x, z)));
/** Dentro del campamento de siempre, contando la vuelta del río. */
const inCore = (x: number, z: number) => Math.abs(x) < CORE.w / 2 + 0.6 && Math.abs(z) < CORE.d / 2 + 0.4;

/** La cerca de fuera: rodea el Forestal y la Pradera. */
export function landWalls(): WallDef[] {
  const { w, d } = LAND;
  const south = MEADOW_Z + MEADOW.d;
  return [
    { x: 0, z: -d / 2, w: w + 0.3, d: 0.6 },
    { x: 0, z: south, w: w + 0.3, d: 0.6 },
    { x: -w / 2, z: (south - d / 2) / 2, w: 0.6, d: south + d / 2 }, { x: w / 2, z: (south - d / 2) / 2, w: 0.6, d: south + d / 2 },
  ];
}

/** Agua que corta el paso por la vuelta estrecha del río, abierta en los puentes. */
function loopWater(add: (x: number, z: number, size: number) => void) {
  for (let s = 0; s < RIVER_LENGTH; s += 0.75) {
    const p = riverAt(s);
    if (p.z < RIVER.south + 2.2 || LOOP_BRIDGES.some((g) => Math.hypot(g.x - p.x, g.z - p.z) < 1.5)) continue;
    add(p.x, p.z, Math.min(1.7, p.width * 0.85));
  }
}

/** Añade las afueras a un campamento ya hecho. `rng` es solo suyo: no mueve nada de lo que había. */
export function plantLands(level: LevelDef, rng: () => number) {
  const { furniture } = level;
  const solids: Array<{ x: number; z: number; r: number }> = [];
  let index = 0;
  const add = (kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra: Partial<FurnitureDef> = {}, air = 0) => {
    furniture.push({ id: `land-${kind}-${index++}`, kind, x, z, w, d, h, rot: 0, room: 0, burnable: false, variant: 0, ...extra });
    if (air) solids.push({ x, z, r: air });
  };
  const openView = (x: number, z: number, r = 1.5) => { for (const k of [1.9, 3.5]) solids.push({ x: x + k, z: z + k, r }); };

  // Agua y pasos.
  const hop = (p: { x: number; z: number; facing: number; width: number }) => {
    // `facing` es la corriente: se salta de través.
    add("hop", p.x, p.z, 1.5, p.width + 2, 0.2, { rot: p.facing + Math.PI / 2 });
    const [nx, nz] = [Math.cos(p.facing), -Math.sin(p.facing)];
    for (const s of [-1, 1]) solids.push({ x: p.x + nx * s * (p.width / 2 + 0.9), z: p.z + nz * s * (p.width / 2 + 0.9), r: 1.5 });
  };
  for (const [x, z] of RIVER_HOPS) hop(riverAt(riverNear(x, z)));
  const water = (x: number, z: number, size: number) => add("water", x, z, size, size, 0.08);
  loopWater(water);
  for (const { id, x, z, rot } of LOOP_BRIDGES) add("crossing", x, z, BRIDGE.w, BRIDGE.d, 1.6, { id: `land-bridge-${id}`, rot }, 2.6);
  add("crossing", CROSSING.x, CROSSING.z, BRIDGE.w, BRIDGE.d, 1.6, { id: "forest-crossing" }, 3);
  const streams = brookStreams();
  const fords = FORDS.map(({ brook, x, z }) => {
    const p = streams[brook].samples(0.2).reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a));
    add("stones", p.x, p.z, 2.4, 2.2, 0.16, { rot: p.facing }, 1.9);
    return p;
  });
  for (const [brook, x, z] of HOPS) hop(streams[brook].samples(0.2).reduce((a, b) => (Math.hypot(b.x - x, b.z - z) < Math.hypot(a.x - x, a.z - z) ? b : a)));
  streams.forEach((s) => {
    for (const p of s.samples(0.7)) {
      if (Math.abs(p.x) > LAND.w / 2 || p.z < -LAND.d / 2 || fords.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < 1.65)) continue;
      // Bajo el puente a la Pradera no hay orilla que frene: se cruza andando.
      if (Math.abs(p.x - CROSSING.x) < BRIDGE.w / 2 - 0.25 + s.width * 0.4 && Math.abs(p.z - CROSSING.z) < BRIDGE.d / 2) continue;
      water(p.x, p.z, s.width * 0.8);
    }
  });

  // Viñedo: la bodega, sus hileras y un mantel con vistas.
  add("lodge", WINERY.x, WINERY.z, WINERY.w, WINERY.d, 2.3, { id: "land-winery" }, 4);
  for (const row of VINE_ROWS) add("vine", row.x, row.z, 11, 0.6, 1.25);
  for (let x = 4; x <= 15; x += 2.4) for (const z of [-41.4, -39, -36.4, -33.6]) solids.push({ x, z, r: 1.7 });
  add("cask", -4.6, -38.6, 0.9, 0.9, 1, { variant: 1 }, 1.4);
  add("blanket", -16.6, -30.4, 2.2, 1.9, 0.1, { variant: 2 }, 2.4); openView(-16.6, -30.4);

  add("lodge", FOX_DEN.x, FOX_DEN.z, FOX_DEN.w, FOX_DEN.d, 2.3, { id: "land-foxden", variant: 2 }, 4);

  // Cocina, comedor y campo de tiro de los peques.
  add("lodge", COOKHOUSE.x, COOKHOUSE.z, COOKHOUSE.w, COOKHOUSE.d, 2.5, { id: "land-cookhouse", variant: 1 }, 4.6);
  LONG_TABLES.forEach((t, i) => { add("longtable", t.x, t.z, 4.4, 1.9, 0.78, { variant: i }, 3); openView(t.x, t.z, 1.3); });
  for (const t of KID_TARGETS) {
    add("target", t.x, t.z, 1.2, 0.6, 1.9, { variant: 1 });
    for (let k = -0.5; k < 7; k += 1.6) solids.push({ x: t.x, z: t.z + k, r: 1.7 });
  }
  solids.push({ x: 2.2, z: 33.4, r: 3 });
  add("grill", -20.6, 30.6, 1.5, 0.85, 0.95, { rot: 0.5, variant: 1 }, 2);
  add("blanket", 9.4, 40.6, 2.2, 1.9, 0.1, {}, 2.4); openView(9.4, 40.6, 1.2);

  // Huerta: bancales, espantapájaros y el puesto con las canastas.
  for (const p of CARROT_BEDS) { add("carrots", p.x, p.z, 6.4, 1.15, 0.35); for (const dx of [-2.6, 0, 2.6]) solids.push({ x: p.x + dx, z: p.z, r: 1.6 }); }
  add("scarecrow", 41.7, 41, 0.6, 0.5, 2, {}, 1.8);
  add("stall", STALL.x, STALL.z, 2, 0.9, 1.7, {}, 2.4);
  add("blanket", 45.4, 23.4, 2.2, 1.9, 0.1, { variant: 1 }, 2.4); openView(45.4, 23.4);

  // Frutales al este y al oeste, con el pozo de donde sale el agua.
  for (const t of FRUIT_TREES) add("fruittree", t.x, t.z, 1, 1, 2.7, { variant: t.fruit }, 2.7);
  add("well", 44.6, -14.6, 1.4, 1.4, 1.9, {}, 2.3);
  add("blanket", 37.4, -5, 2.2, 1.9, 0.1, {}, 2.3); openView(37.4, -5, 1.2);

  // Prado del oeste: mirar nubes, tenis y una siesta con mantel.
  add("quilt", -46.6, -1.4, 2.2, 2, 0.1, {}, 2.4);
  add("court", -46.4, 26.4, 4.6, 2.6, 0.9, {}, 3.4); openView(-46.4, 26.4);
  add("blanket", -36.6, 26.6, 2.2, 1.9, 0.1, { variant: 1 }, 2.4); openView(-36.6, 26.6, 1.2);
  // Rincones tranquilos de las esquinas de arriba.
  for (const [x, z] of [[43.6, -36.6], [-45.4, -37.4]]) {
    add("campfire", x, z, 1.3, 1.3, 0.3, {}, 3.2);
    for (const [dx, dz, rot] of [[0, 2.1, Math.PI], [-2.2, 0, Math.PI / 2]]) add("log", x + dx, z + dz, 1.9, 0.62, 0.5, { rot });
  }
  for (const [x, z, variant] of [[2.6, 25.8, 0], [2.8, -24.4, 1], [34.6, 3, 2], [-34.6, 3, 3]]) add("signpost", x, z, 0.5, 0.5, 1.7, { variant }, 1.3);
  for (const s of LAND_SPOTS) solids.push({ x: s.x, z: s.z, r: 1.2 + (s.radius ?? 0) });

  // El bosque crece alrededor de todo eso, sin tocar caminos ni agua.
  const scatter = (kind: FurnitureKind, count: number, size: [number, number], high: [number, number], clear: number, room: number) => {
    const { busy, book } = crowdGrid(solids, room);
    for (let placed = 0, tries = 0; placed < count && tries < count * 30; tries++) {
      const x = (rng() - 0.5) * (LAND.w - 3.6);
      const z = (rng() - 0.5) * (LAND.d - 3.6);
      if (inCore(x, z) || Math.abs(x) < CORE.w / 2 + 1.4 + room && Math.abs(z) < CORE.d / 2 + 0.6 + room) continue;
      // Primero lo barato: medir hasta caminos y arroyos cuesta mucho más.
      if (busy(x, z)) continue;
      if (landPathDistance(x, z) < clear || brookDistance(x, z) < 0.5 + room * 0.45) continue;
      const w = size[0] + rng() * (size[1] - size[0]);
      add(kind, x, z, w, kind === "log" ? 0.62 : w, high[0] + rng() * (high[1] - high[0]), { rot: rng() * Math.PI * 2, variant: Math.floor(rng() * 4) });
      if (room) { const s = { x, z, r: w / 2 + room }; solids.push(s); book(s); }
      placed++;
    }
  };
  scatter("tree", 104, [0.75, 1.2], [2.5, 3.8], 1.8, 1.5);
  scatter("rock", 26, [0.8, 1.4], [0.35, 0.56], 1.4, 1.35);
  scatter("undergrowth", 420, [0.75, 1.5], [0.26, 0.46], 0.9, 0);
  scatter("flower", 260, [0.45, 0.85], [0.18, 0.32], 0.65, 0);

  // Pinos detrás de la cerca, más lejos del lado de la cámara.
  const { w, d } = LAND;
  const pine = (x: number, z: number) => {
    if (rng() < 0.2) return;
    const s = 0.9 + rng() * 0.4;
    add("pine", x + (rng() - 0.5) * 1.2, z + (rng() - 0.5) * 1.2, s, s, 3.6 + rng() * 1.3, { rot: rng() * 6.28, variant: Math.floor(rng() * 4) });
  };
  for (const off of [2.2, 5, 8.2]) {
    for (let x = -w / 2 - off; x <= w / 2 + off; x += 3.7) pine(x, -d / 2 - off);
    for (let z = -d / 2 - off; z <= d / 2; z += 3.7) { pine(w / 2 + off + 3.2, z); pine(-w / 2 - off, z); }
  }
}

/** Barandillas de los puentes de troncos: por los lados no se cae nadie. */
export function crossingRails(f: FurnitureDef): Rect[] {
  const turned = Math.abs(Math.sin(f.rot)) > 0.5;
  const side = f.w / 2 - 0.02;
  return [-1, 1].map((s) => (turned
    ? { x: f.x, z: f.z + s * side, w: f.d - 1, d: 0.12 }
    : { x: f.x + s * side, z: f.z, w: 0.12, d: f.d - 1 }));
}
