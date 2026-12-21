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
 * Generador del escenario Forestal: un campamento abierto con un centro
 * seguro en medio. Desde el centro salen caminos anchos a todas las zonas y
 * hay decoración densa que no bloquea el paso (maleza y flores).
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

/** Puntos donde puede nacer un foco. Todos quedan fuera del centro seguro. */
const SPOTS: SpotSpec[] = [
  // Zona norte (z positiva).
  { x: -19, z: 13.5, kind: "tent", objectName: "tienda de campaña", w: 2.6, d: 2.2, h: 1.5, variant: 0, rot: 0.2 },
  { x: -9, z: 14.5, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 0, rot: 0.3 },
  { x: 5, z: 14.5, kind: "crate", objectName: "caja de leña", w: 1.0, d: 0.9, h: 0.8, variant: 0, rot: 0 },
  { x: 19, z: 13.5, kind: "campfire", objectName: "fogata", w: 1.3, d: 1.3, h: 0.3, variant: 0, rot: 0 },
  { x: 13, z: 12.5, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 1, rot: 2.0 },
  { x: 0, z: 15, kind: "tent", objectName: "tienda de campaña", w: 2.6, d: 2.2, h: 1.5, variant: 1, rot: 0.1 },
  // Zona oeste (x negativa).
  { x: -20, z: 5.5, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 1, rot: 1.1 },
  { x: -12.5, z: 7.5, kind: "stump", objectName: "tocón", w: 0.9, d: 0.9, h: 0.5, variant: 0, rot: 0 },
  { x: -19, z: -4, kind: "crate", objectName: "caja de leña", w: 1.0, d: 0.9, h: 0.8, variant: 1, rot: 0.4 },
  { x: -12.5, z: -2, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 0, rot: 0.6 },
  { x: -12.5, z: -11.5, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 0, rot: 0.15 },
  // Zona sur (z negativa).
  { x: -5, z: -14.5, kind: "campfire", objectName: "fogata", w: 1.3, d: 1.3, h: 0.3, variant: 1, rot: 0 },
  { x: 6, z: -14.5, kind: "crate", objectName: "caja de leña", w: 1.0, d: 0.9, h: 0.8, variant: 0, rot: 0 },
  { x: 18.5, z: -12.5, kind: "tent", objectName: "tienda de campaña", w: 2.6, d: 2.2, h: 1.5, variant: 0, rot: 0.5 },
  // Zona este (x positiva).
  { x: 12.5, z: -7.5, kind: "stump", objectName: "tocón", w: 0.9, d: 0.9, h: 0.5, variant: 1, rot: 0 },
  { x: 20, z: -4, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 1, rot: -0.8 },
  { x: 20, z: 3.5, kind: "tent", objectName: "tienda de campaña", w: 2.6, d: 2.2, h: 1.5, variant: 1, rot: -0.3 },
  { x: 11.5, z: 4, kind: "campfire", objectName: "fogata", w: 1.3, d: 1.3, h: 0.3, variant: 0, rot: 0 },
];

/** Puntos libres para que deambulen los conejos nerviosos, fuera del centro. */
const RABBIT_SPOTS = [
  { x: -16, z: 12 },
  { x: -12, z: 3 },
  { x: 9.5, z: 9 },
  { x: 20.5, z: 8 },
  { x: -16, z: -6 },
  { x: 9, z: -6 },
  { x: 16, z: -11 },
  { x: -2, z: -14.5 },
];

const PLAYER_START = { x: 0, z: 4.8 };

/**
 * Setos interiores: solo cuatro tramos cortos junto a los bordes. El resto del
 * mapa queda abierto para recorrer el campamento sin rodeos largos.
 */
const HEDGES: Array<{ x: number; z: number; w: number; d: number }> = [
  { x: -17, z: 9.5, w: 4, d: 0.6 },
  { x: 17.5, z: 8.5, w: 4.5, d: 0.6 },
  { x: -16.5, z: -9.5, w: 4.5, d: 0.6 },
  { x: 16, z: -9, w: 4, d: 0.6 },
];

/** Arcos en las cuatro entradas del centro. Son decorativos (no bloquean). */
const ARCH_GAPS = [
  { x: 0, z: -7.6, w: 3.8, rot: 0 },
  { x: 8, z: 0, w: 3.8, rot: Math.PI / 2 },
  { x: 0, z: 7.6, w: 3.8, rot: 0 },
  { x: -8, z: 0, w: 3.8, rot: Math.PI / 2 },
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

  const cx = def.center.x;
  const cz = def.center.z;
  const safeRadius = def.center.radius;

  // Carpas del centro seguro: bomberos, primeros auxilios y entrenamiento.
  const centerTents: FurnitureDef[] = [
    { id: "forest-center-tent-bomberos", kind: "tent", x: cx - 4.6, z: cz - 1.6, w: 2.9, d: 2.3, h: 1.6, rot: 0.15, room: 0, burnable: false, variant: 2 },
    { id: "forest-center-tent-auxilios", kind: "tent", x: cx + 4.6, z: cz - 1.6, w: 2.9, d: 2.3, h: 1.6, rot: -0.15, room: 0, burnable: false, variant: 3 },
    { id: "forest-center-tent-entrenamiento", kind: "tent", x: cx, z: cz - 5.6, w: 3.1, d: 2.5, h: 1.7, rot: 0, room: 0, burnable: false, variant: 1 },
  ];
  // Carpa pequeña de salida (EXIT) en el centro seguro.
  const exitTent: FurnitureDef = {
    id: "forest-exit-tent",
    kind: "tent",
    x: def.exitTent.x,
    z: def.exitTent.z,
    w: 1.9,
    d: 1.7,
    h: 1.35,
    rot: -0.2,
    room: 0,
    burnable: false,
    variant: 4,
  };
  furniture.push(...centerTents, exitTent);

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

  // Arcos de madera en las entradas del centro. No tienen colisión.
  ARCH_GAPS.forEach((gap, index) => {
    furniture.push({
      id: `forest-arch-${index}`,
      kind: "arch",
      x: gap.x,
      z: gap.z,
      w: gap.w,
      d: 0.5,
      h: 2.2,
      rot: gap.rot,
      room: 0,
      burnable: false,
      variant: index % 2,
    });
  });

  const centerRabbits = def.center.rabbits;
  const blockers: Rect[] = [
    ...walls,
    ...furniture.map((f) => ({ x: f.x, z: f.z, w: f.w, d: f.d })),
    ...SPOTS.map((s) => ({ x: s.x, z: s.z, w: s.w + 1.8, d: s.d + 1.8 })),
    ...ARCH_GAPS.map((g) => ({ x: g.x, z: g.z, w: 2, d: 2 })),
    { x: exitTent.x, z: exitTent.z, w: 2.2, d: 2.2 },
    ...RABBIT_SPOTS.map((s) => ({ x: s.x, z: s.z, w: 2.0, d: 2.0 })),
    ...centerRabbits.map((r) => ({ x: r.x, z: r.z, w: 1.6, d: 1.6 })),
    { x: PLAYER_START.x, z: PLAYER_START.z, w: 2.2, d: 2.2 },
  ];
  const trees: Rect[] = [];
  const inCenter = (x: number, z: number, margin = 0) =>
    Math.hypot(x - cx, z - cz) < safeRadius + margin;

  // Árboles decorativos con colisión, repartidos por el borde y fuera del
  // centro seguro. Se deja espacio ancho entre ellos para caminar en línea recta.
  const treeCols = 11;
  const treeRowsZ = [-15, -10, -5, 0, 5, 10, 15];
  const stepX = (WIDTH - 7) / (treeCols - 1);
  for (const row of treeRowsZ) {
    for (let col = 0; col < treeCols; col++) {
      if (rng() < 0.16) continue;
      const x = -WIDTH / 2 + 3.5 + col * stepX + (rng() - 0.5) * 1.6;
      const z = row + (rng() - 0.5) * 1.4;
      if (inCenter(x, z, 2.2)) continue;
      const tooClose =
        blockers.some((rect) => insideRect(rect, x, z, 1.15)) ||
        trees.some((rect) => insideRect(rect, x, z, 0.9));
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
      trees.push({ x, z, w: size + 2.0, d: size + 2.0 });
    }
  }

  // Rocas: pocas y siempre fuera del centro y de los pasos principales.
  for (let placed = 0, tries = 0; placed < 12 && tries < 500; tries++) {
    const x = -WIDTH / 2 + 2.4 + rng() * (WIDTH - 4.8);
    const z = -DEPTH / 2 + 2.4 + rng() * (DEPTH - 4.8);
    if (inCenter(x, z, 2.0)) continue;
    if (blockers.some((rect) => insideRect(rect, x, z, 1.2))) continue;
    if (trees.some((rect) => insideRect(rect, x, z, 1.0))) continue;
    const size = 0.8 + rng() * 0.6;
    furniture.push({
      id: `forest-rock-${placed}`,
      kind: "rock",
      x,
      z,
      w: size,
      d: size,
      h: 0.35 + rng() * 0.22,
      rot: rng() * Math.PI * 2,
      room: 0,
      burnable: false,
      variant: Math.floor(rng() * 4),
    });
    trees.push({ x, z, w: size + 1.4, d: size + 1.4 });
    placed++;
  }

  // Maleza atravesable: mucha más densidad para vestir el campamento sin
  // estorbar el paso. El centro queda despejado.
  for (let placed = 0, tries = 0; placed < 190 && tries < 2200; tries++) {
    const x = -WIDTH / 2 + 1.8 + rng() * (WIDTH - 3.6);
    const z = -DEPTH / 2 + 1.8 + rng() * (DEPTH - 3.6);
    if (inCenter(x, z, -1.5)) continue;
    if (blockers.some((rect) => insideRect(rect, x, z, 0.15))) continue;
    if (trees.some((rect) => insideRect(rect, x, z, 0.1))) continue;
    const size = 0.75 + rng() * 0.8;
    furniture.push({
      id: `forest-undergrowth-${placed}`,
      kind: "undergrowth",
      x,
      z,
      w: size,
      d: size,
      h: 0.26 + rng() * 0.18,
      rot: rng() * Math.PI * 2,
      room: 0,
      burnable: false,
      variant: Math.floor(rng() * 4),
    });
    placed++;
  }

  // Flores silvestres: decoración diminuta sin colisión, también en el centro.
  for (let placed = 0, tries = 0; placed < 75 && tries < 900; tries++) {
    const x = -WIDTH / 2 + 1.8 + rng() * (WIDTH - 3.6);
    const z = -DEPTH / 2 + 1.8 + rng() * (DEPTH - 3.6);
    if (blockers.some((rect) => insideRect(rect, x, z, 0.1))) continue;
    if (trees.some((rect) => insideRect(rect, x, z, 0.05))) continue;
    furniture.push({
      id: `forest-flower-${placed}`,
      kind: "flower",
      x,
      z,
      w: 0.45 + rng() * 0.35,
      d: 0.45 + rng() * 0.35,
      h: 0.18 + rng() * 0.12,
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
