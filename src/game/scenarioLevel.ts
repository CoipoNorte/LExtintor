import { blocksPoint, clearLine, type Rect } from "./geometry";
import { SAFE_SHOT_MAX, SAFE_SHOT_MIN } from "./balance";
import {
  levelColliders,
  type FurnitureDef,
  type FurnitureKind,
  type LevelDef,
  type RoomDef,
  type SpawnPoint,
  type WallDef,
} from "./level";
import { getScenario, type ScenarioId } from "./scenarios";

/**
 * Generador del escenario Forestal: un solo mapa grande, abierto y con un
 * recorrido en S entre setos y árboles. No hay salas, escalera ni escombros.
 */

interface SpotSpec {
  x: number;
  z: number;
  kind: FurnitureKind;
  objectName: string;
  w: number;
  d: number;
  h: number;
  variant: number;
  rot: number;
}

const WIDTH = 46;
const DEPTH = 34;

/** Puntos donde puede nacer un foco. Todos están en zonas abiertas. */
const SPOTS: SpotSpec[] = [
  // Franja inferior (sur).
  { x: -19, z: 13.5, kind: "tent", objectName: "tienda de campaña", w: 2.6, d: 2.2, h: 1.5, variant: 0, rot: 0.2 },
  { x: 8, z: 14, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 0, rot: 0.3 },
  { x: 20, z: 13, kind: "crate", objectName: "caja de leña", w: 1.0, d: 0.9, h: 0.8, variant: 0, rot: 0 },
  // Franja media alta.
  { x: -19, z: 5.5, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 1, rot: 1.1 },
  { x: -12, z: 7, kind: "campfire", objectName: "fogata", w: 1.3, d: 1.3, h: 0.3, variant: 0, rot: 0 },
  { x: 0, z: 5, kind: "stump", objectName: "tocón", w: 0.9, d: 0.9, h: 0.5, variant: 0, rot: 0 },
  { x: 8, z: 7, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 0, rot: 2.0 },
  { x: 18, z: 5, kind: "tent", objectName: "tienda de campaña", w: 2.6, d: 2.2, h: 1.5, variant: 1, rot: -0.3 },
  // Franja media baja.
  { x: -19, z: -3, kind: "crate", objectName: "caja de leña", w: 1.0, d: 0.9, h: 0.8, variant: 1, rot: 0.4 },
  { x: -6, z: -5, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 0, rot: 0.6 },
  { x: 2, z: -1.5, kind: "campfire", objectName: "fogata", w: 1.3, d: 1.3, h: 0.3, variant: 1, rot: 0 },
  { x: 10, z: -5, kind: "stump", objectName: "tocón", w: 0.9, d: 0.9, h: 0.5, variant: 1, rot: 0 },
  { x: 18, z: -1, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 1, rot: -0.8 },
  // Franja superior (norte).
  { x: -18, z: -12, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 0, rot: 0.15 },
  { x: -9, z: -14, kind: "tent", objectName: "tienda de campaña", w: 2.6, d: 2.2, h: 1.5, variant: 0, rot: 0.5 },
  { x: 0, z: -12, kind: "crate", objectName: "caja de leña", w: 1.0, d: 0.9, h: 0.8, variant: 0, rot: 0 },
  { x: 9, z: -13, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 0, rot: 1.3 },
  { x: 18, z: -14, kind: "campfire", objectName: "fogata", w: 1.3, d: 1.3, h: 0.3, variant: 0, rot: 0 },
];

/** Puntos libres para que deambulen los conejos. */
const RABBIT_SPOTS = [
  { x: -16, z: 12 },
  { x: -3, z: 7.5 },
  { x: 12, z: 12 },
  { x: 20.5, z: 8 },
  { x: -16, z: -6 },
  { x: 5, z: -4 },
  { x: 16, z: -11 },
  { x: -2, z: -14.5 },
];

const PLAYER_START = { x: -20.2, z: 15.4 };

/** Setos interiores que dibujan un recorrido en S con huecos amplios. */
const HEDGES: Array<{ x: number; z: number; w: number; d: number }> = [
  // Fila z = -8: tramos cortos con tres pasos.
  { x: -19.5, z: -8, w: 7, d: 0.6 },
  { x: -10.2, z: -8, w: 4.4, d: 0.6 },
  { x: 3.5, z: -8, w: 11, d: 0.6 },
  { x: 19, z: -8, w: 8, d: 0.6 },
  // Fila z = 2: tres pasos, uno de ellos estrecho.
  { x: -18.5, z: 2, w: 9, d: 0.6 },
  { x: -4.5, z: 2, w: 7, d: 0.6 },
  { x: 6, z: 2, w: 8, d: 0.6 },
  { x: 19.5, z: 2, w: 7, d: 0.6 },
  // Fila z = 10: tramos más cortos y tres pasos.
  { x: -12.5, z: 10, w: 21, d: 0.6 },
  { x: 5.5, z: 10, w: 3, d: 0.6 },
  { x: 12, z: 10, w: 4, d: 0.6 },
  { x: 21.5, z: 10, w: 3, d: 0.6 },
  // Muros cortos que obligan a rodear.
  { x: -12, z: -5, w: 0.6, d: 6 },
  { x: 14, z: -6, w: 0.6, d: 4 },
  { x: 8, z: 4, w: 0.6, d: 4 },
  { x: -6, z: -12, w: 0.6, d: 4 },
];

/** Huecos de los setos, cada uno con su arco de madera. */
const ARCH_GAPS = [
  { x: -14.2, z: -8, w: 3.6 },
  { x: -5, z: -8, w: 6 },
  { x: 12, z: -8, w: 6 },
  { x: -11, z: 2, w: 6 },
  { x: 0.5, z: 2, w: 3 },
  { x: 13, z: 2, w: 6 },
  { x: 1, z: 10, w: 6 },
  { x: 8.5, z: 10, w: 3 },
  { x: 17, z: 10, w: 6 },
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

function insideRect(rect: Rect, x: number, z: number, margin: number) {
  return Math.abs(x - rect.x) <= rect.w / 2 + margin && Math.abs(z - rect.z) <= rect.d / 2 + margin;
}

export function generateScenarioLevel(id: ScenarioId): LevelDef {
  const def = getScenario(id);
  if (!def) throw new Error(`El escenario "${id}" todavía no está disponible.`);

  const rng = random(0x51f0a2 + 7);
  const rooms: RoomDef[] = [{
    id: 0,
    name: def.name,
    x0: -WIDTH / 2,
    x1: WIDTH / 2,
    z0: -DEPTH / 2,
    z1: DEPTH / 2,
    rug: def.ground.dirt,
    accent: def.ground.grass,
  }];

  const walls: WallDef[] = [
    { x: 0, z: -DEPTH / 2, w: WIDTH + 0.3, d: 0.6 },
    { x: 0, z: DEPTH / 2, w: WIDTH + 0.3, d: 0.6 },
    { x: -WIDTH / 2, z: 0, w: 0.6, d: DEPTH },
    { x: WIDTH / 2, z: 0, w: 0.6, d: DEPTH },
  ];
  for (const hedge of HEDGES) walls.push({ x: hedge.x, z: hedge.z, w: hedge.w, d: hedge.d });

  const furniture: FurnitureDef[] = [];
  const spawns: SpawnPoint[] = [];

  // Objetos quemables de cada punto de foco.
  SPOTS.forEach((spot, index) => {
    const item: FurnitureDef = {
      id: `forest-spot-${index}`,
      kind: spot.kind,
      x: spot.x,
      z: spot.z,
      w: spot.w,
      d: spot.d,
      h: spot.h,
      rot: spot.rot,
      room: 0,
      burnable: true,
      variant: spot.variant,
    };
    furniture.push(item);
    spawns.push({
      x: spot.x,
      y: spot.h,
      z: spot.z,
      room: 0,
      roomName: def.name,
      objectName: spot.objectName,
      furnitureId: item.id,
      fireType: def.fireType,
    });
  });

  // Arcos de madera en cada paso del seto. Son decorativos: no tienen
  // colisión, así que se atraviesan andando.
  ARCH_GAPS.forEach((gap, index) => {
    furniture.push({
      id: `forest-arch-${index}`,
      kind: "arch",
      x: gap.x,
      z: gap.z,
      w: gap.w,
      d: 0.5,
      h: 2.1,
      rot: 0,
      room: 0,
      burnable: false,
      variant: index % 2,
    });
  });

  // Árboles y rocas: decoración con colisión. No nacen junto a un foco ni
  // sobre un hueco de seto, para que el recorrido siga siendo claro.
  const blockers: Rect[] = [
    ...walls,
    ...furniture.map((f) => ({ x: f.x, z: f.z, w: f.w, d: f.d })),
    ...SPOTS.map((s) => ({ x: s.x, z: s.z, w: s.w + 1.6, d: s.d + 1.6 })),
    ...ARCH_GAPS.map((g) => ({ x: g.x, z: g.z, w: g.w + 2, d: 4 })),
    ...RABBIT_SPOTS.map((s) => ({ x: s.x, z: s.z, w: 2.0, d: 2.0 })),
    { x: PLAYER_START.x, z: PLAYER_START.z, w: 4, d: 4 },
  ];
  const trees: Rect[] = [];

  const place = (kind: "tree" | "rock", count: number) => {
    for (let placed = 0, tries = 0; placed < count && tries < count * 40; tries++) {
      const x = -WIDTH / 2 + 2.2 + rng() * (WIDTH - 4.4);
      const z = -DEPTH / 2 + 2.2 + rng() * (DEPTH - 4.4);
      const radius = kind === "tree" ? 1.0 : 1.1;
      const tooClose =
        blockers.some((rect) => insideRect(rect, x, z, radius)) ||
        trees.some((rect) => insideRect(rect, x, z, radius));
      if (tooClose) continue;
      const size = kind === "tree" ? 0.75 + rng() * 0.45 : 0.9 + rng() * 0.7;
      const item: FurnitureDef = {
        id: `forest-${kind}-${placed}`,
        kind,
        x,
        z,
        w: size,
        d: size,
        h: kind === "tree" ? 2.4 + rng() * 1.2 : 0.35 + rng() * 0.25,
        rot: rng() * Math.PI * 2,
        room: 0,
        burnable: false,
        variant: Math.floor(rng() * 4),
      };
      furniture.push(item);
      trees.push({ x, z, w: size + 1.7, d: size + 1.7 });
      placed++;
    }
  };
  // Árboles en rejilla con algo de azar: llenan el mapa sin cerrar el paso.
  const treeCols = 13;
  // Filas escogidas entre los setos (z = -8, 2 y 10) para no taparlos.
  const treeRowsZ = [-15, -11, -5, -1, 5, 8, 13.5];
  const stepX = (WIDTH - 6) / (treeCols - 1);
  for (const row of treeRowsZ) {
    for (let col = 0; col < treeCols; col++) {
      if (rng() < 0.14) continue;
      const x = -WIDTH / 2 + 3 + col * stepX + (rng() - 0.5) * 1.4;
      const z = row + (rng() - 0.5) * 1.4;
      const tooClose =
        blockers.some((rect) => insideRect(rect, x, z, 0.75)) ||
        trees.some((rect) => insideRect(rect, x, z, 0.5));
      if (tooClose) continue;
      const size = 0.75 + rng() * 0.45;
      furniture.push({
        id: `forest-tree-${row}-${col}`,
        kind: "tree",
        x,
        z,
        w: size,
        d: size,
        h: 2.4 + rng() * 1.2,
        rot: rng() * Math.PI * 2,
        room: 0,
        burnable: false,
        variant: Math.floor(rng() * 4),
      });
      trees.push({ x, z, w: size + 1.7, d: size + 1.7 });
    }
  }
  place("rock", 24);

  // Maleza atravesable: decora sin cerrar el paso.
  for (let placed = 0, tries = 0; placed < 70 && tries < 900; tries++) {
    const x = -WIDTH / 2 + 2 + rng() * (WIDTH - 4);
    const z = -DEPTH / 2 + 2 + rng() * (DEPTH - 4);
    if (blockers.some((rect) => insideRect(rect, x, z, 0.2))) continue;
    if (trees.some((rect) => insideRect(rect, x, z, 0.2))) continue;
    const size = 0.8 + rng() * 0.7;
    furniture.push({
      id: `forest-undergrowth-${placed}`,
      kind: "undergrowth",
      x,
      z,
      w: size,
      d: size,
      h: 0.28 + rng() * 0.18,
      rot: rng() * Math.PI * 2,
      room: 0,
      burnable: false,
      variant: Math.floor(rng() * 4),
    });
    placed++;
  }

  const npcSpots = RABBIT_SPOTS.map((spot, index) => ({ id: `forest-rabbit-${index}`, roomId: 0, x: spot.x, z: spot.z }));

  return {
    floor: 0,
    seed: 0xf0e57,
    layoutName: def.name,
    scenario: def.id,
    rooms,
    walls,
    portals: [],
    furniture,
    wallArt: [],
    debris: [],
    npcSpots,
    spawns,
    extinguisherStations: [],
    playerStart: { ...PLAYER_START },
    stairs: { x: 0, z: 0 },
    palette: def.palette,
    width: WIDTH,
    depth: DEPTH,
    firstSpawnId: spawns[0].furnitureId,
  };
}

/** Comprueba que el jugador y todos los puntos de foco tengan una posición de tiro. */
export function checkScenarioNavigation(level: LevelDef) {
  const step = 0.5;
  const cols = Math.ceil(level.width / step);
  const rows = Math.ceil(level.depth / step);
  const cells = new Uint8Array(cols * rows);
  const colliders = levelColliders(level);
  const pos = (index: number) => ({
    x: (index % cols + 0.5) * step - level.width / 2,
    z: (Math.floor(index / cols) + 0.5) * step - level.depth / 2,
  });
  const indexAt = (x: number, z: number) =>
    Math.floor((z + level.depth / 2) / step) * cols + Math.floor((x + level.width / 2) / step);
  for (let i = 0; i < cells.length; i++) {
    const p = pos(i);
    if (blocksPoint(colliders, p.x, p.z, 0.34)) cells[i] = 1;
  }
  const start = indexAt(level.playerStart.x, level.playerStart.z);
  const startClear = cells[start] === 0;
  const queue = startClear ? [start] : [];
  if (startClear) cells[start] = 2;
  for (let i = 0; i < queue.length; i++) {
    const n = queue[i];
    for (const next of [n - 1, n + 1, n - cols, n + cols]) {
      if (next < 0 || next >= cells.length || cells[next] !== 0) continue;
      if ((next % cols === 0 || next % cols === cols - 1) && Math.abs(next - n) === 1) continue;
      cells[next] = 2;
      queue.push(next);
    }
  }
  const reachable: Array<{ x: number; z: number }> = queue.map(pos);
  const unreachableSpawns = level.spawns.filter((spawn) => !reachable.some((p) => {
    const d = Math.hypot(p.x - spawn.x, p.z - spawn.z);
    return d >= SAFE_SHOT_MIN && d <= SAFE_SHOT_MAX && clearLine(level.walls, p.x, p.z, spawn.x, spawn.z);
  })).map((spawn) => spawn.furnitureId);
  return { startClear, reachableCells: reachable.length, unreachableSpawns };
}
