import { blocksPoint, type Rect } from "./geometry";
import { levelColliders, type FurnitureDef, type FurnitureKind, type LevelDef } from "./level";
import { CARVED, FLORAL } from "./furniture";
import { Stream, type Line, type StreamDef } from "./waterways";

/**
 * Lo que hay al otro lado del arroyo: un sendero para pasear sin prisa y,
 * pasado el aro, el bosque antiguo. Aquí no nace ningún foco.
 */
export type WildKind = "trail" | "ancient";
export interface WildMap { kind: WildKind; streams: StreamDef[]; lake: { x: number; z: number; r: number }; paths: Line[]; }
export interface WildFolk { name: string; x: number; z: number }

const TRAIL = { w: 60, d: 38 };
/** Puente de vuelta al campamento y aro de piedra. */
export const TRAIL_BRIDGE = { x: 0, z: -15.6 };
export const TRAIL_RING = { x: 1.5, z: 14.6 };
export const ANCIENT_R = 19;
export const ANCIENT_RING = { x: 0, z: -17.2 };
export const LAKE_R = 4;
/** Rumbo de los tres ríos que salen del lago. */
const RIVER_ANGLES = [-0.17, 1.75, 3.84];
const WALK_R = 9.6;

export const TRAIL_SPOTS: WildFolk[] = [
  { name: "Alba", x: -10.4, z: -3.4 }, { name: "Fermín", x: -5.2, z: 7.4 }, { name: "Luz", x: 13.2, z: -4.4 }, { name: "Nilo", x: 6.4, z: 11.4 },
  // El claro de Flora: el guarda y su clase, a un paso de la fogata.
  { name: "Encino", x: 19.4, z: -7.4 }, { name: "Guisante", x: 18.1, z: -5.9 }, { name: "Violeta", x: 19.5, z: -5.4 }, { name: "Bellota", x: 17.4, z: -7.3 },
];
export const TRAIL_TENT = { x: 24.2, z: -9.6 };
export const TRAIL_FIRE = { x: 23.9, z: -4.2 };
/** Junto al huerto, donde Flora da la clase de jardinería. */
export const GARDEN_HOST = { x: 20, z: 3.4 };
/** Bancales, en el orden de su dibujo: sol, luna, estrella, hoja, gota y corazón. */
export const PLOTS = [0, 1, 2, 3, 4, 5].map((i) => ({ x: 22 + (i % 3) * 2.5, z: i < 3 ? 3.9 : 6.5 }));
/** Semillas, pala, regadera y cesta. */
export const TOOL_STANDS = [0, 1, 2, 3].map((i) => ({ x: 21.4 + i * 1.7, z: 1.5 }));
/** Sitios donde Encino ha visto humo alguna vez. */
export const SMOKE_SPOTS = [{ x: -19.4, z: -3.2 }, { x: -7.6, z: 10.9 }, { x: 11.6, z: 5.2 }, { x: -6.2, z: -5.6 }, { x: -18.4, z: 9.6 }];
export const ANCIENT_SPOTS: WildFolk[] = [
  { name: "Risco", x: -5.6, z: -10.6 }, { name: "Brinca", x: -4.2, z: -11.2 }, { name: "Presa", x: 11.4, z: 5 }, { name: "Dique", x: 4.4, z: 5.6 },
  { name: "Canelo", x: -9.4, z: 6.2 }, { name: "Moka", x: 7.4, z: -7.6 },
];

function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Distancia de un punto a una línea quebrada. */
export function lineDistance(line: Line, x: number, z: number): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1];
    const dx = line[i][0] - ax;
    const dz = line[i][1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, Math.hypot(ax + dx * t - x, az + dz * t - z));
  }
  return best;
}
export const pathDistance = (map: WildMap, x: number, z: number) => Math.min(...map.paths.map((p) => lineDistance(p, x, z)));

const cache = new WeakMap<WildMap, Line[]>();
/** Cuánto falta para el agua más cercana; negativo si ya se está dentro. */
export function waterDistance(map: WildMap, x: number, z: number): number {
  let lines = cache.get(map);
  if (!lines) cache.set(map, lines = map.streams.map((s) => new Stream(s).samples(0.8).map((p) => [p.x, p.z])));
  let best = Math.hypot(x - map.lake.x, z - map.lake.z) - map.lake.r;
  lines.forEach((line, i) => { best = Math.min(best, lineDistance(line, x, z) - map.streams[i].width / 2); });
  return best;
}

/** Reparte objetos al azar sin pisar agua, caminos ni otros objetos. */
class Planter {
  readonly furniture: FurnitureDef[] = [];
  readonly solids: Array<{ x: number; z: number; r: number }> = [];
  constructor(readonly map: WildMap, readonly rng: () => number, private inside: (x: number, z: number) => boolean) {}

  add(kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra: Partial<FurnitureDef> = {}) {
    this.furniture.push({ id: `${this.map.kind}-${kind}-${this.furniture.length}`, kind, x, z, w, d, h, rot: 0, room: 0, burnable: false, variant: Math.floor(this.rng() * 4), ...extra });
  }

  /** `clear`: aire hasta el camino; `room`: hueco propio (0 para lo que se pisa). */
  scatter(kind: FurnitureKind, count: number, size: [number, number], high: [number, number], clear: number, room: number) {
    const reachX = Math.max(...this.map.paths.flat().map(([x]) => Math.abs(x))) + 14;
    for (let placed = 0, tries = 0; placed < count && tries < count * 40; tries++) {
      const x = (this.rng() * 2 - 1) * reachX;
      const z = (this.rng() * 2 - 1) * reachX;
      if (!this.inside(x, z) || pathDistance(this.map, x, z) < clear || waterDistance(this.map, x, z) < 0.55 + room * 0.4) continue;
      if (this.solids.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + room)) continue;
      const w = size[0] + this.rng() * (size[1] - size[0]);
      this.add(kind, x, z, w, w, high[0] + this.rng() * (high[1] - high[0]), { rot: this.rng() * Math.PI * 2 });
      if (room > 0) this.solids.push({ x, z, r: w / 2 + room });
      placed++;
    }
  }

  /** Corta el paso por el agua, salvo donde hay piedras o puente para cruzar. */
  flood(gaps: Array<{ x: number; z: number; r: number }>) {
    const block = (x: number, z: number, size: number) => {
      if (gaps.every((g) => Math.hypot(g.x - x, g.z - z) > g.r)) this.add("water", x, z, size, size, 0.08);
    };
    for (const def of this.map.streams) for (const p of new Stream(def).samples(0.5)) block(p.x, p.z, def.width * 0.8);
    const { x, z, r } = this.map.lake;
    for (let a = 0; a < 24; a++) block(x + Math.cos(a * Math.PI / 12) * (r - 0.6), z + Math.sin(a * Math.PI / 12) * (r - 0.6), 1.1);
    this.add("water", x, z, r * 1.2, r * 1.2, 0.08);
  }
}

function finish(map: WildMap, name: string, w: number, d: number, furniture: FurnitureDef[], walls: LevelDef["walls"], start: { x: number; z: number }, dark: boolean): LevelDef {
  return {
    floor: 0, seed: dark ? 0xa27c : 0x7a11, layoutName: name, scenario: "forest", wild: map,
    rooms: [{ id: 0, name, x0: -w / 2, x1: w / 2, z0: -d / 2, z1: d / 2, rug: dark ? "#4d5f3a" : "#8f7d55", accent: "#6f8a4a" }],
    walls, portals: [], furniture, wallArt: [], debris: [], npcSpots: [], spawns: [], extinguisherStations: [],
    playerStart: start, stairs: { x: 0, z: 0 },
    palette: { wall: "#4e6b3f", wallTrim: "#6f8a4f", floor: dark ? "#556240" : "#84854f", corridor: "#6f8a4a", stair: "#f2b968", ink: "#2a2119" },
    width: w, depth: d, firstSpawnId: "",
  };
}

export function generateTrailLevel(): LevelDef {
  const { w, d } = TRAIL;
  const { x: rx, z: rz } = TRAIL_RING;
  const map: WildMap = {
    kind: "trail",
    streams: [{ points: [[-31, -15.4], [-25, -14.6], [-15, -16.2], [-6, -15], [0, -15.6], [7, -16.3], [15, -14.8], [25, -15.8], [31, -15]], width: 1.7 }],
    lake: { x: -14.5, z: 5.2, r: 2.9 },
    paths: [
      [[0, -13.4], [-1.5, -10.6], [-6, -8.2], [-11.5, -6], [-14, -1.6], [-10.2, 2.4], [-5, 4.4], [0, 3.6], [4.8, 0.4], [9.6, -2.6], [15, -2], [17.4, 2.4], [15, 7], [10, 8.4], [5, 9.6], [rx, rz - 1.2]],
      // Atajo ancho por el medio y ramal al estanque.
      [[-1.5, -10.6], [0.6, -5.4], [0, 3.6]], [[-5, 4.4], [-8.4, 7.4], [-10.8, 8.6]],
      // Al este, el claro de Flora, la fogata y el huerto.
      [[15, -2], [18.6, -3.2], [21.4, -5.8], [24.2, -7]], [[18.6, -3.2], [19.4, 0.6], [19.6, 5.2], [18.6, 9], [15, 7]], [[18.6, 9], [21.6, 10.6]],
      // Al oeste, la explanada de juegos y el prado.
      [[-14, -1.6], [-18.4, -0.8], [-22.8, -2.2]], [[-18.4, -0.8], [-20.4, 3.2], [-20.6, 8], [-18, 11.2], [-10.8, 8.6]],
      [[-11.5, -6], [-16.2, -7.4]], [[0, -13.4], [5, -12.6], [9.6, -12.8]], [[10, 8.4], [10.6, 11]],
    ],
  };
  const plant = new Planter(map, random(0x7a11e4), (x, z) => Math.abs(x) < w / 2 - 1.6 && z > -13 && z < d / 2 - 1.8);
  plant.add("crossing", TRAIL_BRIDGE.x, TRAIL_BRIDGE.z, 2.2, 3.6, 1.6, { variant: 0 });
  plant.add("ring", rx, rz, 4.6, 0.7, 4.2, { variant: 0 });
  for (const side of [-1, 1]) plant.add("barrier", rx + side * 1.9, rz, 0.9, 0.8, 1);
  plant.solids.push({ x: rx, z: rz, r: 3 }, ...TRAIL_SPOTS.map((s) => ({ x: s.x, z: s.z, r: 1 })));
  // Rincones de recreo: primero lo que tiene sitio fijo, luego crece el bosque.
  const spot = (kind: FurnitureKind, x: number, z: number, [fw, fd, fh]: [number, number, number], air: number, extra: Partial<FurnitureDef> = {}) => {
    plant.add(kind, x, z, fw, fd, fh, { variant: 0, ...extra });
    if (air) plant.solids.push({ x, z, r: air });
    // La cámara mira desde +x +z: ahí delante, sin copas que tapen la escena.
    if (["blanket", "quilt", "court", "snailtrack", "fishing"].includes(kind)) for (const k of [1.9, 3.4]) plant.solids.push({ x: x + k, z: z + k, r: 1.5 });
  };
  spot("tent", TRAIL_TENT.x, TRAIL_TENT.z, [3.6, 3.2, 2.3], 3.4, { variant: FLORAL });
  spot("campfire", TRAIL_FIRE.x, TRAIL_FIRE.z, [1.3, 1.3, 0.3], 3.6);
  for (const [dx, dz, rot] of [[0, 2.15, Math.PI], [-2.3, 0.2, Math.PI / 2], [2.3, 0.2, -Math.PI / 2]]) spot("log", TRAIL_FIRE.x + dx, TRAIL_FIRE.z + dz, [1.9, 0.62, 0.5], 0, { variant: CARVED, rot });
  PLOTS.forEach((p, i) => spot("plot", p.x, p.z, [1.7, 1.1, 0.25], 1.5, { variant: i }));
  TOOL_STANDS.forEach((p, i) => spot("tools", p.x, p.z, [0.6, 0.6, 0.4], 0.9, { variant: i }));
  plant.solids.push({ ...GARDEN_HOST, r: 1 });
  spot("quilt", 22.4, 12.6, [2.2, 2, 0.1], 2.4);
  spot("snailtrack", 10.6, 13, [3, 1.5, 0.9], 2.1);
  spot("birdhouse", -17.6, -8.2, [0.5, 0.5, 2.2], 1.5);
  spot("hive", -23.6, 9.4, [0.8, 0.7, 1.1], 1.6);
  spot("court", -24.6, 3, [4.6, 2.6, 0.9], 3.2);
  spot("gallery", -23.2, -4.2, [2.7, 0.6, 2.1], 1.7);
  for (const dx of [-1.8, 0, 1.8]) plant.solids.push({ x: -23.2 + dx, z: -8.6, r: 1.6 }, { x: -23.2 + dx, z: -6.4, r: 1.2 });
  spot("blanket", 4.4, -7.6, [2.2, 1.9, 0.1], 2.2, { variant: 0 });
  spot("blanket", -15.2, 13, [2.2, 1.9, 0.1], 2.2, { variant: 1 });
  spot("canoe", 10.4, -14, [3, 0.86, 0.45], 1.8, { rot: 0.12 });
  spot("fishing", -14.5, 8.5, [0.5, 1.2, 1.1], 1.5, { rot: Math.PI });
  spot("fishing", -11.1, 5.6, [0.5, 1.2, 1.1], 1.5, { rot: -Math.PI / 2 });
  plant.solids.push(...SMOKE_SPOTS.map((s) => ({ ...s, r: 0.9 })));
  plant.flood([]);
  plant.scatter("tree", 56, [0.75, 1.2], [2.6, 3.9], 1.7, 1.25);
  plant.scatter("rock", 17, [0.8, 1.4], [0.35, 0.56], 1.3, 0.95);
  plant.scatter("log", 6, [1.8, 2.2], [0.5, 0.55], 1.6, 1.1);
  for (const f of plant.furniture) if (f.kind === "log") f.d = 0.62;
  plant.scatter("undergrowth", 270, [0.75, 1.5], [0.26, 0.46], 0.85, 0);
  plant.scatter("flower", 190, [0.45, 0.85], [0.18, 0.32], 0.6, 0);
  // Pinos detrás de la cerca, más lejos del lado de la cámara.
  const { rng } = plant;
  for (const off of [2, 4.8, 7.8]) for (const [near, far] of [[3.2, 0]]) {
    for (let x = -w / 2 - off; x <= w / 2 + off; x += 3.4) for (const s of [-1, 1]) if (rng() > 0.2) plant.add("pine", x + rng() - 0.5, s * (d / 2 + off + (s > 0 ? near : far)) + rng() - 0.5, 1 + rng() * 0.3, 1, 3.6 + rng() * 1.3);
    for (let z = -d / 2 - off; z <= d / 2 + off; z += 3.4) for (const s of [-1, 1]) if (rng() > 0.2) plant.add("pine", s * (w / 2 + off + (s > 0 ? near : far)) + rng() - 0.5, z + rng() - 0.5, 1 + rng() * 0.3, 1, 3.6 + rng() * 1.3);
  }
  const walls = [
    { x: 0, z: d / 2, w: w + 0.3, d: 0.6 }, { x: -w / 2, z: 0, w: 0.6, d }, { x: w / 2, z: 0, w: 0.6, d },
    ...[-1, 1].map((s) => ({ x: s * (w / 4 + 0.6), z: -d / 2, w: w / 2 - 1.2, d: 0.6 })),
  ];
  return finish(map, "Sendero del Arroyo", w, d, plant.furniture, walls, { x: 0, z: -12.9 }, false);
}

const polar = (a: number, r: number): [number, number] => [Math.cos(a) * r, Math.sin(a) * r];

export function generateAncientLevel(): LevelDef {
  const size = 54;
  const circle: Line = Array.from({ length: 41 }, (_, i) => polar((i / 40) * Math.PI * 2, WALK_R));
  const map: WildMap = {
    kind: "ancient",
    streams: RIVER_ANGLES.map((a, i) => ({ points: [3.6, 7, 10.5, 15, 20, 25].map((r, k) => polar(a + Math.sin(k * 1.4 + i) * 0.09, r)), width: 1.15 })),
    lake: { x: 0, z: 0, r: LAKE_R },
    paths: [circle, [[0, ANCIENT_RING.z + 1.2], [0.5, -13], polar(-Math.PI / 2, WALK_R)], [polar(-Math.PI / 2, WALK_R), [0.2, -5.6]], [polar(0.75, WALK_R), polar(0.8, 5.6)], [polar(2.7, WALK_R), polar(2.7, 5.6)]],
  };
  const plant = new Planter(map, random(0xa27c1e), (x, z) => Math.hypot(x, z) < ANCIENT_R - 0.7);
  plant.add("ring", ANCIENT_RING.x, ANCIENT_RING.z, 4.6, 0.7, 4.2, { variant: 1 });
  for (const side of [-1, 1]) plant.add("barrier", ANCIENT_RING.x + side * 1.9, ANCIENT_RING.z, 0.9, 0.8, 1);
  // El borde del claro: raíces y troncos tan juntos que nadie pasa.
  const edge = 92;
  for (let i = 0; i < edge; i++) plant.add("barrier", ...polar((i / edge) * Math.PI * 2, ANCIENT_R + 0.7), 1.7, 1.7, 1);
  // Piedras para cruzar cada río, siguiendo el paseo circular.
  const fords = map.streams.map((s) => {
    const p = new Stream(s).samples(0.2).reduce((a, b) => (Math.abs(Math.hypot(b.x, b.z) - WALK_R) < Math.abs(Math.hypot(a.x, a.z) - WALK_R) ? b : a));
    plant.add("stones", p.x, p.z, 2.4, 2.2, 0.16, { rot: p.facing });
    return { x: p.x, z: p.z, r: 1.25 };
  });
  plant.solids.push({ ...ANCIENT_RING, r: 3 }, ...fords.map((f) => ({ ...f, r: 1.6 })), ...ANCIENT_SPOTS.map((s) => ({ x: s.x, z: s.z, r: 1.1 })));
  plant.flood(fords);
  // Gigantes: dos anillos desordenados, las tres especies bien mezcladas.
  const kinds: FurnitureKind[] = ["araucaria", "bigpine", "oak"];
  let next = 0;
  for (const [ring, count] of [[13.4, 15], [17.6, 21]] as const) for (let i = 0; i < count; i++) {
    const [x, z] = polar((i + (plant.rng() - 0.5) * 0.5) / count * Math.PI * 2 + ring, ring + (plant.rng() - 0.5) * 1.5);
    if (pathDistance(map, x, z) < 1.9 || waterDistance(map, x, z) < 1.1 || plant.solids.some((s) => Math.hypot(s.x - x, s.z - z) < s.r + 0.8)) continue;
    const w = 1.2 + plant.rng() * 0.5;
    plant.add(kinds[next++ % 3], x, z, w, w, 9.5 + plant.rng() * 3, { rot: plant.rng() * Math.PI * 2 });
    plant.solids.push({ x, z, r: w / 2 + 1 });
  }
  plant.scatter("tree", 9, [0.75, 0.9], [2.3, 2.8], 1.6, 1.2);
  plant.scatter("rock", 12, [0.8, 1.4], [0.35, 0.56], 1.2, 0.9);
  plant.scatter("log", 5, [2, 2.4], [0.5, 0.55], 1.6, 1.1);
  for (const f of plant.furniture) if (f.kind === "log") f.d = 0.66;
  plant.scatter("undergrowth", 330, [0.85, 1.7], [0.3, 0.6], 0.8, 0);
  plant.scatter("flower", 120, [0.45, 0.85], [0.18, 0.32], 0.55, 0);
  const { rng } = plant;
  for (const [r, n] of [[21.6, 34], [24.4, 40]] as const) for (let i = 0; i < n; i++) {
    const a = (i + rng() * 0.6) / n * Math.PI * 2;
    // La cámara mira desde +x +z: por ahí, más lejos.
    const near = Math.cos(a - Math.PI / 4) > 0.2 ? 2.4 : 0;
    const [x, z] = polar(a, r + near);
    if (waterDistance(map, x, z) > 0.8) plant.add("pine", x, z, 1.1 + rng() * 0.4, 1.1, 3.8 + rng() * 1.6);
  }
  return finish(map, "Bosque antiguo", size, size, plant.furniture, [], { x: 0, z: ANCIENT_RING.z + 2.4 }, true);
}

/** Comprueba que se llega andando a un punto desde la entrada. */
export function wildReach(level: LevelDef): (x: number, z: number) => boolean {
  const step = 0.4;
  const cols = Math.ceil(level.width / step);
  const rows = Math.ceil(level.depth / step);
  const colliders: Rect[] = levelColliders(level);
  const seen = new Uint8Array(cols * rows);
  const index = (x: number, z: number) => Math.floor((z + level.depth / 2) / step) * cols + Math.floor((x + level.width / 2) / step);
  const queue = [index(level.playerStart.x, level.playerStart.z)];
  seen[queue[0]] = 1;
  for (let i = 0; i < queue.length; i++) {
    for (const n of [queue[i] - 1, queue[i] + 1, queue[i] - cols, queue[i] + cols]) {
      if (n < 0 || n >= seen.length || seen[n]) continue;
      const x = (n % cols + 0.5) * step - level.width / 2;
      const z = (Math.floor(n / cols) + 0.5) * step - level.depth / 2;
      seen[n] = blocksPoint(colliders, x, z, 0.32) ? 2 : 1;
      if (seen[n] === 1) queue.push(n);
    }
  }
  return (x, z) => [-1, 0, 1].some((a) => [-1, 0, 1].some((b) => seen[index(x + a * step, z + b * step)] === 1));
}
