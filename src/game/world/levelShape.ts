import { blocksPoint, clearLine, type Rect } from "./geometry";
import { INTERACT_RANGE, SAFE_SHOT_MAX, SAFE_SHOT_MIN, STAIRS_RANGE } from "../rules/balance";
import { crossingRails } from "./campLands";
import type { FurnitureKind, FurnitureDef, ExtinguisherStation, WallArtDef, LevelDef } from "./levelTypes";

// Por dónde se pasa y por dónde no: huellas, choques y rutas de un nivel ya hecho.

/** Una ventana por fachada, donde se pueda llegar y no tape nada. */
export function freeWall(level: LevelDef, side: 0 | 1 | 2 | 3): Array<{ k: number; x: number; z: number }> {
    const { width, depth } = level;
    const solids = level.furniture.map(furnitureBounds);
    const flat = side === 0 || side === 2;
    const long = (flat ? width : depth) / 2 - 1.6;
    const wall = (flat ? depth : width) / 2 - 0.15;
    const sign = side === 0 || side === 3 ? -1 : 1;
    const spots = Array.from({ length: Math.floor(long * 4) + 1 }, (_, i) => -long + i / 2).map((k) => ({ k, x: flat ? k : sign * wall, z: flat ? sign * wall : k }));
    return spots.filter(({ x, z }) => {
      // Sitio para quien se asoma, medio metro hacia dentro.
      const [ix, iz] = [flat ? x : x - sign * 0.75, flat ? z - sign * 0.75 : z];
      const clear = (r: Rect, pad: number) => Math.hypot(Math.max(0, Math.abs(ix - r.x) - r.w / 2), Math.max(0, Math.abs(iz - r.z) - r.d / 2)) > pad;
      return solids.every((r) => clear(r, 0.55)) && level.extinguisherStations.every((s) => Math.hypot(s.x - ix, s.z - iz) > 1.5)
        && level.wallArt.every((a) => Math.hypot(a.x - x, a.z - z) > a.w / 2 + 0.95) && Math.hypot(level.stairs.x - ix, level.stairs.z - iz) > 2.6
        && level.walls.every((w) => (flat ? w.w > width - 1 : w.d > depth - 1) || clear(w, 0.75));
    });
}

/** Huella que ocupa un cuadro/cartel delante de su pared (incluye margen). */
export function wallArtFootprint(art: WallArtDef): Rect {
  const orientation = art.orientation ?? 0;
  const depth = 1.0;
  const width = art.w + 0.3;
  if (orientation === 0) return { x: art.x, z: art.z + depth / 2, w: width, d: depth };
  if (orientation === 2) return { x: art.x, z: art.z - depth / 2, w: width, d: depth };
  if (orientation === 1) return { x: art.x - depth / 2, z: art.z, w: depth, d: width };
  return { x: art.x + depth / 2, z: art.z, w: depth, d: width };
}

/**
 * Geometría compartida de la escalera de salida. La escalera sube en línea
 * recta hacia -X y su huella (con pasamanos) se usa como colisión real.
 */
export const STAIRS_LAYOUT = {
  offsetX: -0.31,
  halfW: 1.45,
  halfD: 0.86,
  orbitOffsetX: -0.31,
  orbitRadius: 1.98,
} as const;

export function stairsBounds(level: LevelDef): Rect {
  return {
    x: level.stairs.x + STAIRS_LAYOUT.offsetX,
    z: level.stairs.z,
    w: STAIRS_LAYOUT.halfW * 2,
    d: STAIRS_LAYOUT.halfD * 2,
  };
}

/**
 * Estación especial del extintor Tipo X. Se coloca en la esquina superior
 * derecha visible de la sala de la escalera (x máxima, z mínima), para que
 * Momo pueda recogerlo en cada piso.
 */
export function xStationForLevel(level: LevelDef): ExtinguisherStation {
  const room = level.rooms.find((r) =>
    level.stairs.x >= r.x0 && level.stairs.x <= r.x1 && level.stairs.z >= r.z0 && level.stairs.z <= r.z1,
  ) ?? level.rooms[0];
  return {
    id: "station-X",
    x: room.x1 - 0.6,
    z: room.z0 + 0.6,
    room: room.id,
    extinguisher: "X",
  };
}

/** Decorado puro: con ello no se hace nada. */
const SCENERY = new Set<FurnitureKind>(["water", "undergrowth", "flower", "pine", "bigpine", "araucaria", "oak"]);
const usable = new WeakMap<readonly FurnitureDef[], { count: number; list: FurnitureDef[] }>();
/** Los muebles que sirven para algo, sin el decorado: en el mapa grande son una parte pequeña. */
export function usableFurniture(level: Pick<LevelDef, "furniture">): readonly FurnitureDef[] {
  const { furniture } = level;
  let known = usable.get(furniture);
  if (!known || known.count !== furniture.length) usable.set(furniture, known = { count: furniture.length, list: furniture.filter((f) => !SCENERY.has(f.kind)) });
  return known.list;
}

/** Bordes de arriba y de abajo del mapa. */
export const northEdge = (level: Pick<LevelDef, "depth" | "centerZ">) => (level.centerZ ?? 0) - level.depth / 2;
export const southEdge = (level: Pick<LevelDef, "depth" | "centerZ">) => (level.centerZ ?? 0) + level.depth / 2;

export function furnitureBounds(item: FurnitureDef): Rect {
  const c = Math.abs(Math.cos(item.rot));
  const s = Math.abs(Math.sin(item.rot));
  return { x: item.x, z: item.z, w: item.w * c + item.d * s, d: item.d * c + item.w * s };
}

/** Elementos que se pueden atravesar o sentar: no bloquean el paso. */
const PASSABLE_KINDS: ReadonlySet<FurnitureKind> = new Set([
  "chair", "execchair", "mug", "papers",
  "undergrowth", "flower", "bridge", "fishing", "paddle", "ball",
  "log", "stump", "crossing", "hop", "ring", "stones", "blanket", "quilt", "mess", "canopy", "crane", "reeds", "doorway", "homerug", "paifang",
]);

/**
 * La colisión del mobiliario es más pequeña que el modelo para dejar aire
 * alrededor y evitar que dos objetos vecinos cierren el paso.
 */
const COLLIDER_SCALE: Partial<Record<FurnitureKind, number>> = {
  // Coches y motos se rodean sin rozar la carrocería.
  sportscar: 0.94, motorbike: 0.88, column: 0.8, ropes: 0.96, champagne: 0.85, aicore: 0.9,
  // Adornos: un corazón pequeño que se esquiva sin afinar.
  plant: 0.34,
  cart: 0.5,
  box: 0.45,
  cooler: 0.5,
  shelf: 0.62,
  vending: 0.8,
  shower: 0.9,
  tree: 0.5,
  araucaria: 0.72,
  bigpine: 0.72,
  oak: 0.8,
  pine: 0.5,
  rock: 0.72,
  tent: 0.78,
  cabin: 0.88,
  picnic: 0.7,
  grill: 0.72,
  campfire: 0.76,
  crate: 0.92,
  target: 0.85,
  canoe: 0.7,
  tower: 0.82,
  fruittree: 0.5,
  lodge: 0.98,
  longtable: 0.94,
  snailtrack: 0.8,
  hive: 0.8,
  tools: 0.7,
};

/** Rectángulo de colisión real de un mueble, o null si es atravesable. */
export function furnitureCollider(f: FurnitureDef): Rect | null {
  if (PASSABLE_KINDS.has(f.kind) || f.elevation !== undefined) return null;
  // Los postes de los arcos van aparte: por el medio se pasa.
  if (f.kind === "arch" || f.kind === "bunting") return null;
  // De la cancha solo estorba la red.
  if (f.kind === "court") return { x: f.x, z: f.z, w: 0.16, d: f.d };
  const bounds = furnitureBounds(f);
  const scale = COLLIDER_SCALE[f.kind] ?? 1;
  return { x: bounds.x, z: bounds.z, w: bounds.w * scale, d: bounds.d * scale };
}

/** Los dos postes de cada arco, con su basa. */
function archPosts(f: FurnitureDef): Rect[] {
  const reach = Math.max(1.1, f.w / 2 - 0.2);
  return [-1, 1].map((s) => ({ x: f.x + Math.cos(f.rot) * reach * s, z: f.z - Math.sin(f.rot) * reach * s, w: 0.38, d: 0.38 }));
}

/** Barandillas de los puentes: por los lados no se sube ni se cae. */
function bridgeRails(level: LevelDef): Rect[] {
  // Los puentes de troncos que se cruzan andando también tienen barandilla.
  const logs = level.brooks || level.outside ? level.furniture.filter((f) => f.kind === "crossing").flatMap(crossingRails) : [];
  return logs.concat(level.furniture.filter((f) => f.kind === "bridge").flatMap((f) => [-1, 1].map((side) => (
    { x: f.x + side * (f.w / 2 - 0.06), z: f.z, w: 0.12, d: f.d - 1.5 }))));
}

export function levelColliders(level: LevelDef): Rect[] {
  return [
    ...bridgeRails(level),
    ...level.furniture.filter((f) => f.kind === "arch" || f.kind === "bunting").flatMap(archPosts),
    ...level.walls.map((w) => ({ ...w, w: w.w + 0.12, d: w.d + 0.12 })),
    ...level.furniture.map(furnitureCollider).filter((c): c is Rect => c !== null),
    ...(level.tutorial || level.scenario ? [] : [stairsBounds(level)]),
  ];
}

export function debrisRects(level: LevelDef): Rect[] {
  return level.debris.map((d) => ({ x: d.x, z: d.z, w: d.w, d: d.d }));
}

export function allColliders(level: LevelDef): Rect[] {
  return [...levelColliders(level), ...debrisRects(level)];
}

/** Flood-fill the actual collision geometry, not just the room graph. */
export function inspectNavigation(level: LevelDef) {
  const step = 0.35;
  const cols = Math.ceil(level.width / step);
  const rows = Math.ceil(level.depth / step);
  const cells = new Uint8Array(cols * rows);
  const colliders = allColliders(level);
  const pos = (index: number) => ({ x: (index % cols + 0.5) * step - level.width / 2, z: (Math.floor(index / cols) + 0.5) * step + northEdge(level) });
  const indexAt = (x: number, z: number) => Math.floor((z - northEdge(level)) / step) * cols + Math.floor((x + level.width / 2) / step);
  for (let i = 0; i < cells.length; i++) {
    const p = pos(i);
    if (blocksPoint(colliders, p.x, p.z, 0.34)) cells[i] = 1;
  }
  const start = indexAt(level.playerStart.x, level.playerStart.z);
  const queue = [start];
  const playerClear = cells[start] === 0 && !blocksPoint(colliders, level.playerStart.x, level.playerStart.z);
  if (playerClear) cells[start] = 2;
  for (let i = 0; playerClear && i < queue.length; i++) {
    const n = queue[i];
    for (const next of [n % cols > 0 ? n - 1 : -1, n % cols < cols - 1 ? n + 1 : -1, n - cols, n + cols]) {
      if (next < 0 || next >= cells.length || cells[next] !== 0) continue;
      cells[next] = 2;
      queue.push(next);
    }
  }
  const reachable = (x: number, z: number) => cells[indexAt(x, z)] === 2;
  // La escalera tiene colisión propia: basta con que exista un punto
  // alcanzable dentro del rango de interacción, no el centro exacto.
  const stairsReachable = queue.some((id) => {
    const p = pos(id);
    return Math.hypot(p.x - level.stairs.x, p.z - level.stairs.z) <= STAIRS_RANGE;
  });
  const unsafeFires = level.spawns.filter((fire) => !queue.some((id) => {
    const p = pos(id);
    const d = Math.hypot(p.x - fire.x, p.z - fire.z);
    return d > SAFE_SHOT_MIN && d < SAFE_SHOT_MAX && clearLine(level.walls, p.x, p.z, fire.x, fire.z);
  })).map((f) => f.furnitureId);
  const plugged = new Set(level.debris.map((d) => d.portalId));
  const unreachableDoors = level.portals
    .filter((p) => !plugged.has(p.id) && !reachable(p.x, p.z))
    .map((p) => p.id);
  const unreachableDebris = level.debris.filter((debris) => {
    for (const id of queue) {
      const p = pos(id);
      if (Math.hypot(p.x - debris.x, p.z - debris.z) <= INTERACT_RANGE) return false;
    }
    return true;
  }).map((d) => d.id);
  return {
    playerClear,
    stairsReachable,
    unreachableDoors,
    unreachableDebris,
    unsafeFires,
    reachableCells: queue.length,
  };
}

/** Simple BFS path for rescued NPCs, using the same collision reality as validation. */
export function findPath(
  level: LevelDef,
  from: { x: number; z: number },
  to: { x: number; z: number },
  colliders: readonly Rect[] = allColliders(level)
) {
  const step = 0.55;
  const cols = Math.ceil(level.width / step);
  const rows = Math.ceil(level.depth / step);
  const cells = new Uint8Array(cols * rows);
  const indexAt = (x: number, z: number) => Math.floor((z - northEdge(level)) / step) * cols + Math.floor((x + level.width / 2) / step);
  const pos = (index: number) => ({ x: (index % cols) * step - level.width / 2, z: Math.floor(index / cols) * step + northEdge(level) });
  for (let i = 0; i < cells.length; i++) {
    const p = pos(i);
    if (p.x < -level.width / 2 - 0.6 || p.z < northEdge(level) - 0.6 || p.x > level.width / 2 + 0.6 || p.z > southEdge(level) + 0.6 || blocksPoint(colliders, p.x, p.z, 0.32)) cells[i] = 1;
  }

  const findNearestFree = (x: number, z: number) => {
    const idx = indexAt(x, z);
    if (idx >= 0 && idx < cells.length && !cells[idx]) return idx;
    let bestDist = Infinity;
    let bestIdx = -1;
    const col = Math.floor((x + level.width / 2) / step);
    const row = Math.floor((z - northEdge(level)) / step);
    for (let dr = -5; dr <= 5; dr++) {
      for (let dc = -5; dc <= 5; dc++) {
        const c = col + dc;
        const r = row + dr;
        if (c >= 0 && c < cols && r >= 0 && r < rows) {
          const ci = r * cols + c;
          if (!cells[ci]) {
            const p = pos(ci);
            const dist = Math.hypot(p.x - x, p.z - z);
            if (dist < bestDist) {
              bestDist = dist;
              bestIdx = ci;
            }
          }
        }
      }
    }
    return bestIdx;
  };

  const start = findNearestFree(from.x, from.z);
  const goal = findNearestFree(to.x, to.z);
  if (start < 0 || goal < 0) return null;

  const prev = new Int32Array(cells.length).fill(-1);
  const queue = [start];
  const seen = new Uint8Array(cells.length);
  seen[start] = 1;
  for (let i = 0; i < queue.length; i++) {
    const n = queue[i];
    if (n === goal) break;
    for (const next of [n % cols > 0 ? n - 1 : -1, n % cols < cols - 1 ? n + 1 : -1, n - cols >= 0 ? n - cols : -1, n + cols < cells.length ? n + cols : -1]) {
      if (next < 0 || cells[next] || seen[next]) continue;
      seen[next] = 1;
      prev[next] = n;
      queue.push(next);
    }
  }
  if (!seen[goal]) return null;
  const raw: Array<{ x: number; z: number }> = [];
  let n = goal;
  while (n >= 0) { raw.push(pos(n)); n = prev[n]; }
  raw.reverse();

  // Radius-safe smoothing: ensure swept circle doesn't clip any door jambs or corners
  if (raw.length <= 2) return raw;
  const isSegmentClear = (ax: number, az: number, bx: number, bz: number, radius = 0.32) => {
    const dist = Math.hypot(bx - ax, bz - az);
    const steps = Math.ceil(dist / 0.2);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const x = ax + (bx - ax) * t;
      const z = az + (bz - az) * t;
      if (blocksPoint(colliders, x, z, radius)) return false;
    }
    return true;
  };

  const cleaned: Array<{ x: number; z: number }> = [raw[0]];
  let curr = 0;
  while (curr < raw.length - 1) {
    let next = Math.min(curr + 6, raw.length - 1);
    while (next > curr + 1) {
      if (isSegmentClear(raw[curr].x, raw[curr].z, raw[next].x, raw[next].z, 0.32)) {
        break;
      }
      next--;
    }
    cleaned.push(raw[next]);
    curr = next;
  }
  return cleaned;
}
