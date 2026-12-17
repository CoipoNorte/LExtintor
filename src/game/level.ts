import { blocksPoint, clearLine, type Rect } from "./geometry";
import { INTERACT_RANGE, SAFE_SHOT_MAX, SAFE_SHOT_MIN } from "./balance";
import { fireTypeForFurnitureKind, idealExtinguisherForFireType, IDEAL_EXTINGUISHER, type ExtinguisherType, type FireType, FIRE_TYPES } from "./extinguishers";

export const GENERATOR_VERSION = 10;
export type FurnitureKind = "desk" | "chair" | "table" | "sofa" | "shelf" | "cabinet" | "plant" | "cooler" | "printer" | "rack" | "counter" | "fridge" | "cart" | "partition" | "lamp";

export interface FurnitureDef {
  id: string;
  kind: FurnitureKind;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  rot: number;
  room: number;
  burnable: boolean;
  variant: number;
}

export type WallDef = Rect;

export interface RoomDef {
  id: number;
  name: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  rug: string;
  accent: string;
}

export interface PortalDef extends Rect {
  id: string;
  from: number;
  to: number;
  shortcut: boolean;
}

export interface SpawnPoint {
  x: number;
  y: number;
  z: number;
  room: number;
  roomName: string;
  objectName: string;
  furnitureId: string;
  /** Clase del fuego que puede prender en este mueble (A/B/C/D/K). */
  fireType: FireType;
}

/** Estación decorativa de pared/suelo con el extintor ideal de la sala. Sin collider ni pickup: Momo porta todos los tipos. */
export interface ExtinguisherStation {
  id: string;
  x: number;
  z: number;
  room: number;
  extinguisher: ExtinguisherType;
}

export interface Palette {
  wall: string;
  wallTrim: string;
  floor: string;
  corridor: string;
  stair: string;
  ink: string;
}

/** A framed picture hung on the inner face of a real wall segment. */
export interface WallArtDef {
  x: number;
  z: number;
  w: number;
  color: string;
  isPoster?: boolean;
  posterType?: FireType;
  /** Poster orientation: 0=north, 1=east, 2=south, 3=west (matches wall face) */
  orientation?: number;
}

export interface DebrisDef {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  portalId: string;
  roomId: number;
}

export interface NpcSpot {
  id: string;
  roomId: number;
  x: number;
  z: number;
}

export interface LevelDef {
  floor: number;
  seed: number;
  layoutName: string;
  rooms: RoomDef[];
  walls: WallDef[];
  portals: PortalDef[];
  furniture: FurnitureDef[];
  wallArt: WallArtDef[];
  debris: DebrisDef[];
  npcSpots: NpcSpot[];
  spawns: SpawnPoint[];
  extinguisherStations: ExtinguisherStation[];
  playerStart: { x: number; z: number };
  stairs: { x: number; z: number };
  palette: Palette;
  width: number;
  depth: number;
  firstSpawnId: string;
}

const NAMES = ["Archivo", "Sala CPU", "Cafetería", "Redacción", "Imprenta", "Taller", "Diseño", "Control", "Almacén", "Proyectos", "Laboratorio", "Reuniones"];
const COLORS = ["#a8b7a6", "#c8b690", "#9fb2bc", "#c9a6a0", "#b9a9c0", "#bfb08a"];
const ACCENTS = ["#5d8f86", "#d96f3c", "#b9844c", "#8d77a8", "#c26a5a", "#6e8f5f"];
const PALETTES: Palette[] = [
  { wall: "#efe3cd", wallTrim: "#cdb898", floor: "#e9dcc4", corridor: "#a9b49b", stair: "#f2b968", ink: "#2a2119" },
  { wall: "#efdfdb", wallTrim: "#caa9a0", floor: "#ead9d1", corridor: "#96aab2", stair: "#f4a26f", ink: "#2a2119" },
  { wall: "#e7e6d5", wallTrim: "#b9bda4", floor: "#e5e4cf", corridor: "#b4a9c4", stair: "#f2c46b", ink: "#26241c" },
];
const OBJECT_NAMES: Record<FurnitureKind, string> = {
  desk: "escritorio", chair: "silla", table: "mesa", sofa: "sofá", shelf: "estantería",
  cabinet: "archivador", plant: "planta", cooler: "dispensador", printer: "impresora",
  rack: "servidor", counter: "encimera", fridge: "nevera", cart: "carrito", partition: "biombo", lamp: "lámpara",
};
const COLS = 4;
const ROWS = 3;
const CELL = 6.5;
const WIDTH = COLS * CELL;
const DEPTH = ROWS * CELL;

function random(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffle<T>(items: T[], rng: () => number) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function neighbors(id: number) {
  const col = id % COLS;
  const row = Math.floor(id / COLS);
  return [col > 0 ? id - 1 : -1, col < COLS - 1 ? id + 1 : -1, row > 0 ? id - COLS : -1, row < ROWS - 1 ? id + COLS : -1].filter((n) => n >= 0);
}

const edgeKey = (a: number, b: number) => `${Math.min(a, b)}:${Math.max(a, b)}`;

/** A seeded Hamiltonian circuit guarantees two exits per sector. Extra edges are shortcuts. */
function makeCircuit(rng: () => number) {
  const path = [0];
  const visited = new Set(path);
  let budget = 12000;
  const visit = (id: number): boolean => {
    if (--budget <= 0) return false;
    if (path.length === COLS * ROWS) return neighbors(id).includes(0);
    for (const next of shuffle(neighbors(id), rng)) {
      if (visited.has(next)) continue;
      visited.add(next);
      path.push(next);
      if (visit(next)) return true;
      path.pop();
      visited.delete(next);
    }
    return false;
  };
  return visit(0) ? path : [0, 1, 2, 3, 7, 11, 10, 6, 5, 9, 8, 4];
}

function createLayout(floor: number, seed: number): LevelDef {
  const rng = random(seed);
  const circuit = makeCircuit(rng);
  const edges = new Map<string, boolean>();
  circuit.forEach((id, i) => edges.set(edgeKey(id, circuit[(i + 1) % circuit.length]), false));
  const extras: string[] = [];
  for (let id = 0; id < COLS * ROWS; id++) {
    for (const next of neighbors(id)) {
      const key = edgeKey(id, next);
      if (next > id && !edges.has(key)) extras.push(key);
    }
  }
  shuffle(extras, rng).slice(0, floor > 3 ? 3 : 2).forEach((key) => edges.set(key, true));

  const entryId = [0, 4, 8][Math.floor(rng() * 3)];
  const startId = floor === 1 ? 4 : entryId;
  const distance = new Map<number, number>([[startId, 0]]);
  const queue = [startId];
  for (let i = 0; i < queue.length; i++) {
    for (const next of neighbors(queue[i])) {
      if (!edges.has(edgeKey(queue[i], next)) || distance.has(next)) continue;
      distance.set(next, distance.get(queue[i])! + 1);
      queue.push(next);
    }
  }
  const exitId = [...distance].sort((a, b) => b[1] - a[1])[0][0];
  const names = shuffle(NAMES, rng);
  const rooms: RoomDef[] = Array.from({ length: COLS * ROWS }, (_, id) => ({
    id,
    name: id === exitId ? "Escalera" : id === startId ? "Recepción" : names[id],
    x0: (id % COLS) * CELL - WIDTH / 2,
    x1: (id % COLS + 1) * CELL - WIDTH / 2,
    z0: Math.floor(id / COLS) * CELL - DEPTH / 2,
    z1: (Math.floor(id / COLS) + 1) * CELL - DEPTH / 2,
    rug: COLORS[(id + floor) % COLORS.length],
    accent: ACCENTS[(id + floor) % ACCENTS.length],
  }));
  const center = (id: number) => ({ x: (rooms[id].x0 + rooms[id].x1) / 2, z: (rooms[id].z0 + rooms[id].z1) / 2 });
  const start = center(startId);
  const level: LevelDef = {
    floor, seed,
    layoutName: ["Circuito de guardia", "La doble vuelta", "Cruces de rescate"][Math.floor(rng() * 3)],
    rooms, walls: [], portals: [], furniture: [], wallArt: [], spawns: [], extinguisherStations: [], debris: [], npcSpots: [],
    playerStart: { x: start.x - 1.8, z: start.z - 1.5 },
    stairs: center(exitId),
    palette: PALETTES[(floor - 1) % PALETTES.length],
    width: WIDTH, depth: DEPTH, firstSpawnId: "",
  };

  level.walls.push(
    { x: 0, z: -DEPTH / 2, w: WIDTH + 0.3, d: 0.3 },
    { x: 0, z: DEPTH / 2, w: WIDTH + 0.3, d: 0.3 },
    { x: -WIDTH / 2, z: 0, w: 0.3, d: DEPTH },
    { x: WIDTH / 2, z: 0, w: 0.3, d: DEPTH },
  );
  for (let id = 0; id < rooms.length; id++) {
    for (const next of neighbors(id).filter((n) => n > id)) {
      const room = rooms[id];
      const acrossX = next === id + 1;
      const key = edgeKey(id, next);
      const bound = acrossX ? room.x1 : room.z1;
      const low = acrossX ? room.z0 : room.x0;
      const makeWall = (from: number, to: number) => level.walls.push(acrossX
        ? { x: bound, z: (from + to) / 2, w: 0.28, d: to - from }
        : { x: (from + to) / 2, z: bound, w: to - from, d: 0.28 });
      if (!edges.has(key)) {
        makeWall(low, low + CELL);
        continue;
      }
      const shortcut = edges.get(key)!;
      const span = shortcut ? 2.4 : 2.65;
      const opening = low + CELL / 2 + (rng() < 0.5 ? -1 : 1) * (0.75 + rng() * 0.25);
      makeWall(low, opening - span / 2);
      makeWall(opening + span / 2, low + CELL);
      level.portals.push({
        id: key, from: id, to: next, shortcut,
        x: acrossX ? bound : opening, z: acrossX ? opening : bound,
        w: acrossX ? 0.6 : span, d: acrossX ? span : 0.6,
      });
    }
  }

  for (const room of rooms) {
    const c = center(room.id);
    let serial = 0;
    const rotation = room.id === startId ? 0 : Math.floor(rng() * 4) * Math.PI / 2;
    const add = (kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, burnable = true, rotOffset = 0) => {
      const variant = Math.floor(rng() * 4);
      const f: FurnitureDef = {
        id: `sector-${room.id}-${serial++}-${kind}`, kind,
        x: c.x + x * Math.cos(rotation) + z * Math.sin(rotation),
        z: c.z - x * Math.sin(rotation) + z * Math.cos(rotation),
        w, d, h, rot: rotation + rotOffset, room: room.id, burnable, variant,
      };
      level.furniture.push(f);
      if (burnable) level.spawns.push({
        x: f.x, y: h, z: f.z, room: room.id, roomName: room.name,
        objectName: OBJECT_NAMES[kind], furnitureId: f.id,
        fireType: fireTypeForFurnitureKind(kind, variant),
      });
      return f.id;
    };
    if (room.id === exitId) {
      // Two larger plants at opposite corners
      add("plant", -2.8, -2.7, 0.7, 0.7, 1, false);
      add("plant", 2.8, 2.7, 0.7, 0.7, 1, false);
      // Add a smaller plant in the center
      add("plant", 0, 0, 0.5, 0.5, 0.7, false);
      continue;
    }
    if (room.id === startId) {
      level.firstSpawnId = add("printer", 0.6, 0.7, 1.1, 0.8, 0.9);
      add("desk", 0.15, -0.65, 2.5, 0.85, 0.76);
      add("chair", 0.1, -1.5, 0.5, 0.5, 0.5, false);
    } else {
      switch (Math.floor(rng() * 6)) {
        case 0:
          add("desk", 0, -0.45, 2.7, 0.85, 0.76);
          add("partition", 0, 0.2, 2.8, 0.22, 1.12, false);
          add("cabinet", 0.8, 0.85, 0.85, 0.75, 1.15);
          break;
        case 1:
          add("sofa", 0, -0.6, 2.6, 0.85, 0.85);
          add("table", 0, 0.85, 1.15, 1.15, 0.72);
          break;
        case 2:
          add("rack", -0.65, 0, 0.95, 0.75, 1.55);
          add("rack", 0.65, 0, 0.95, 0.75, 1.55);
          add("cart", 0.4, 1.15, 0.8, 0.55, 0.8);
          break;
        case 3:
          add("partition", 0, 0.75, 2.6, 0.25, 1.1, false);
          add("partition", -1.15, 0.1, 0.25, 1.4, 1.1, false);
          add("table", 0.1, -0.45, 1.2, 1.2, 0.72);
          break;
        case 4:
          add("counter", -0.3, 0, 2.3, 0.8, 0.9);
          add("fridge", 1.3, 0, 0.8, 0.8, 1.5);
          break;
        default:
          add("desk", -0.6, -0.85, 1.65, 0.85, 0.76);
          add("desk", 0.6, 0.85, 1.65, 0.85, 0.76);
          add("chair", -0.6, -0.1, 0.5, 0.5, 0.35, false, Math.PI);
      }
    }
    // Varied plants: different sizes and positions
  // Plants only in corners (no center placement)
  const plantVariants = [
    { x: 2.65, z: -2.65, w: 0.6, d: 0.6 },  // right-back
    { x: -2.65, z: 2.65, w: 0.6, d: 0.6 },  // left-front
  ];
  const plantIdx = room.id % plantVariants.length;
  const pv = plantVariants[plantIdx];
  add("plant", pv.x, pv.z, pv.w, pv.d, 1, false);
  }

  // Center plant removed - only corner plants

  // Estaciones decorativas por sala: máximo 2 extintores por habitación.
    // Se colocan en esquinas o mitad de pared (fuera de camino, sin colisionar).
    // Los tipos coinciden con los focos principales de la habitación.
    // Se cuenta el total por habitación para no exceder el límite de 2.
    {
    // Estaciones decorativas por sala (máximo 2 por habitación)
    for (const room of rooms) {
      const roomSpawns = level.spawns.filter((sp) => sp.room === room.id);
      const classes = [...new Set(roomSpawns.map((sp) => sp.fireType))];
      const ideal1 = classes.length > 0 ? idealExtinguisherForFireType(classes[0]) : "A";
      const ideal2 = classes.length > 1 ? idealExtinguisherForFireType(classes[1]) : "A";
      // Posiciones de esquina en orden fijo (se omite la esquina inferior derecha por perspectiva perpendicular)
      const cornerPositions = [
        { x: room.x0 + 0.6, z: room.z0 + 0.6 },
        { x: room.x0 + 0.6, z: room.z1 - 0.6 },
        { x: room.x1 - 0.6, z: room.z1 - 0.6 },
        { x: room.x1 + 0.6, z: room.z0 + 0.6 },
      ];
      let placedCount = 0;
      // Solo muebles de esta habitación para colisión - margen amplio para visibilidad
      const furnitureRects = level.furniture.filter((f) => f.room === room.id).map(furnitureBounds);
      // Tracking de posiciones ya usadas para evitar duplicados en la misma habitación
      const usedPositions = new Set<string>();
      // Primero colocar en esquinas
      for (const corner of cornerPositions) {
        if (placedCount >= 2) break;
        // Evitar posición idéntica a ya usada
        const posKey = `${Math.round(corner.x * 10)}-${Math.round(corner.z * 10)}`;
        if (usedPositions.has(posKey)) continue;
        usedPositions.add(posKey);
        // Verificar colisión solo con muebles de esta habitación - margen amplio para visibilidad
        const blocked = furnitureRects.some((r) => Math.abs(r.x - corner.x) < (r.w + 0.6) && Math.abs(r.z - corner.z) < (r.d + 0.6));
        if (!blocked) {
          // Alternar tipo de extintor si ambos serían iguales
          const extinguisherType = placedCount === 0 ? ideal1 : ideal2;
          level.extinguisherStations.push({
            id: `station-${room.id}-corner-${placedCount}`, x: corner.x, z: corner.z, room: room.id, extinguisher: extinguisherType,
          });
          placedCount++;
        }
      }
      // Fallback: centro de una pared exterior (norte/sur/este/u oeste), no pasillos internos
      // Solo si aún no hemos colocado 2 extintores
      while (placedCount < 2) {
        // Filtrar solo paredes exteriores: aquellas que bordean el borde del mapa
        // z0=norte, z1=sur, x0=este, x1=oeste
        const exteriorWalls = level.walls.filter((w) => {
          // Pared norte (z0) o sur (z1) que cruce la habitación
          const isNS = w.z === room.z0 || w.z === room.z1;
          const coversX = w.x >= room.x0 - 0.5 && w.x <= room.x1 + 0.5;
          // Pared este (x0) u oeste (x1) que cruce la habitación
          const isEW = w.x === room.x0 || w.x === room.x1;
          const coversZ = w.z >= room.z0 - 0.5 && w.z <= room.z1 + 0.5;
          return (isNS && coversX) || (isEW && coversZ);
        });
        if (exteriorWalls.length > 0 && placedCount < exteriorWalls.length && placedCount < 2) {
          const wall = exteriorWalls[placedCount];
          const centerX = wall.x + (wall.w > 0 ? wall.w / 2 : 0);
          const centerZ = wall.z + (wall.d > 0 ? wall.d / 2 : 0);
          // Verificar que no sea la misma posición que una esquina ya usada
          const wallPosKey = `${Math.round(centerX * 10)}-${Math.round(centerZ * 10)}`;
          if (!usedPositions.has(wallPosKey)) {
            // Verificar que no haya muebles cerca de la pared - margen amplio
            const wallFurniture = level.furniture.filter((f) => f.room === room.id && Math.abs(furnitureBounds(f).x - centerX) < (furnitureBounds(f).w + 0.5) && Math.abs(furnitureBounds(f).z - centerZ) < (furnitureBounds(f).d + 0.5));
            if (wallFurniture.length === 0) {
              // Alternar tipo de extintor
              const extinguisherType = placedCount === 0 ? ideal1 : ideal2;
              level.extinguisherStations.push({
                id: `station-${room.id}-wall-${placedCount}`, x: centerX, z: centerZ, room: room.id, extinguisher: extinguisherType,
              });
              placedCount++;
            }
          }
        } else {
          break;
        }
      }
    }
  }

  // Estación junto a cada fuego: un extintor en la pared más cercana.
  // Limitar a máximo 2 extintores totales por habitación (incluyendo los de esquina/pared).
  const firePositions = level.spawns.map((s) => ({ x: s.x, z: s.z }));
  // Count existing extinguisher stations per room to enforce the 2-station limit
  const existingStationsPerRoom = new Map<number, number>();
  for (const station of level.extinguisherStations) {
    existingStationsPerRoom.set(station.room, (existingStationsPerRoom.get(station.room) ?? 0) + 1);
  }
  firePositions.forEach((fp, fi) => {
    const room = level.rooms.find((r) => r.id === level.spawns[fi].room);
    // Skip if this room already has 2 extinguishers placed
    let spot: { x: number; z: number } = { x: fp.x, z: fp.z };
    if (room && (existingStationsPerRoom.get(room.id) ?? 0) >= 2) {
      // Still need to set the spot for collision checks below, but won't add to stations
      // We'll use a central position as placeholder
      spot = { x: (room.x0 + room.x1) / 2, z: (room.z0 + room.z1) / 2 };
    }
    const idealType = IDEAL_EXTINGUISHER[level.spawns[fi].fireType];
    if (room) {
      // Las paredes se identifican por su posición: z0=norte, z1=sur, x0=este, x1=oeste
      const wallPriorities = [0, 1, 2, 3]; // z0, z1, x0, x1
      let selectedWallIdx = 0;
      let bestDist = Infinity;
      // Revisar todas las direcciones y elegir la pared opuesta al fuego
      for (let wi = 0; wi < wallPriorities.length; wi++) {
        const pw = wallPriorities[wi];
        let wallX = 0, wallZ = 0, wallW = 0, wallD = 0;
        if (pw === 0) { wallZ = room.z0; wallW = level.width; wallD = 0.3; wallX = -level.width / 2; } // norte
        else if (pw === 1) { wallZ = room.z1; wallW = level.width; wallD = 0.3; wallX = -level.width / 2; } // sur
        else if (pw === 2) { wallX = room.x0; wallW = 0.3; wallD = level.depth; wallZ = -level.depth / 2; } // este
        else if (pw === 3) { wallX = room.x1; wallW = 0.3; wallD = level.depth; wallZ = -level.depth / 2; } // oeste
        // Distancia desde el fuego al centro de la pared
        const fw = pw === 0 || pw === 1 ? fp.x : fp.z;
        const fz = pw === 0 || pw === 1 ? fp.z : fp.x;
        const pwCenter = pw === 0 || pw === 1 ? wallZ + wallW / 2 : wallX + wallW / 2;
        const d = Math.hypot((pw === 0 || pw === 1 ? fw : fz) - pwCenter, (pw === 0 || pw === 1 ? fz : fw) - (pw === 0 || pw === 1 ? wallD / 2 : wallD / 2));
        if (d < bestDist) {
          bestDist = d;
          selectedWallIdx = wi;
        }
      }
      const pw = wallPriorities[selectedWallIdx];
      let wallX = 0, wallZ = 0, wallW = 0, wallD = 0;
      if (pw === 0) { wallZ = room.z0; wallW = level.width; wallD = 0.3; wallX = -level.width / 2; } // norte
      else if (pw === 1) { wallZ = room.z1; wallW = level.width; wallD = 0.3; wallX = -level.width / 2; } // sur
      else if (pw === 2) { wallX = room.x0; wallW = 0.3; wallD = level.depth; wallZ = -level.depth / 2; } // este
      else if (pw === 3) { wallX = room.x1; wallW = 0.3; wallD = level.depth; wallZ = -level.depth / 2; } // oeste
      const segCenterX = wallX + wallW / 2;
      const segCenterZ = wallZ + wallD / 2;
      spot = { x: segCenterX, z: segCenterZ };
    }
    // Asegurar que no esté dentro de muebles - mover si es necesario
    const furnitureRects = level.furniture.filter((f) => f.room === level.spawns[fi].room).map(furnitureBounds);
    // Verificar colisión en ambas dimensiones con margen amplio
    const blockedX = furnitureRects.some((r) => Math.abs(r.x - spot.x) < (r.w + 0.8) / 2 + 0.8);;
    const blockedZ = furnitureRects.some((r) => Math.abs(r.z - spot.z) < (r.d + 0.6) / 2 + 0.6);
    const marginX = blockedX ? 0.8 : 0;
    const marginZ = blockedZ ? 0.8 : 0;
    // room is defined earlier as const room = level.rooms.find((r) => r.id === level.spawns[fi].room)
    // Asegurar que el extintor esté dentro de los límites de la habitación con margen
    spot = { x: Math.max(room!.x0 + 0.5, Math.min(room!.x1 - 0.5, spot.x + marginX)), z: Math.max(room!.z0 + 0.5, Math.min(room!.z1 - 0.5, spot.z + marginZ)) };
    // Verificar finalmente que no esté dentro de muebles después del movimiento
    const finalBlocked = furnitureRects.some((r) => Math.abs(r.x - spot.x) < (r.w + 0.5) && Math.abs(r.z - spot.z) < (r.d + 0.5));
    if (finalBlocked) {
      // Mover a posición central de la habitación si está bloqueado
      spot = { x: (room!.x0 + room!.x1) / 2, z: (room!.z0 + room!.z1) / 2 };
    }
    // Only add extinguisher station if under the 2-per-room limit
    if (!room || (existingStationsPerRoom.get(room.id) ?? 0) < 2) {
      level.extinguisherStations.push({
        id: `fire-station-${fi}`, x: spot.x, z: spot.z, room: level.spawns[fi].room, extinguisher: idealType,
      });
      // Increment the counter if we added a station
      if (room) {
        existingStationsPerRoom.set(room.id, (existingStationsPerRoom.get(room.id) ?? 0) + 1);
      }
    }
  });

  // ---- Ambience, anchored to the real geometry -------------------------
  // Pictures only hang on actual wall segments (never across a doorway), and
  // corner furniture is regular collidable furniture that the navigation
  // validator sees, so nothing floats and nothing can be walked through.
  // Posters teach extinguisher use and preferred fire types.
  const artColors = ["#f2dcc2", "#d8e6db", "#e2d0e0", "#f3e1b5", "#d6dff0"];
  const nearPortal = (x: number, z: number, clearance: number) =>
    level.portals.some((p) => Math.abs(x - p.x) < p.w / 2 + clearance && Math.abs(z - p.z) < p.d / 2 + clearance);
  for (const room of rooms) {
    if (room.id === exitId) continue;
    const pieces = room.id === startId ? 1 : 1 + (rng() > 0.55 ? 1 : 0);
    type Seg = { from: number; to: number; face: number; orientation: number; horizontal: boolean };
    const allSegs: Seg[] = [];
    // North walls: thin in z (d < 0.5), near room.z0
    level.walls
      .filter((w) => w.d < 0.5 && Math.abs(w.z - room.z0) < 0.2)
      .forEach((w) => {
        const from = Math.max(w.x - w.w / 2, room.x0 + 0.35);
        const to = Math.min(w.x + w.w / 2, room.x1 - 0.35);
        if (to - from >= 1.25) allSegs.push({ from, to, face: w.z + w.d / 2, orientation: 0, horizontal: true });
      });
    // South walls: thin in z, near room.z1
    level.walls
      .filter((w) => w.d < 0.5 && Math.abs(w.z - room.z1) < 0.2)
      .forEach((w) => {
        const from = Math.max(w.x - w.w / 2, room.x0 + 0.35);
        const to = Math.min(w.x + w.w / 2, room.x1 - 0.35);
        if (to - from >= 1.25) allSegs.push({ from, to, face: w.z - w.d / 2, orientation: 2, horizontal: true });
      });
    // East walls: thin in x (w < 0.5), near room.x1
    level.walls
      .filter((w) => w.w < 0.5 && Math.abs(w.x - room.x1) < 0.2)
      .forEach((w) => {
        const from = Math.max(w.z - w.d / 2, room.z0 + 0.35);
        const to = Math.min(w.z + w.d / 2, room.z1 - 0.35);
        if (to - from >= 1.25) allSegs.push({ from, to, face: w.x - w.w / 2, orientation: 1, horizontal: false });
      });
    // West walls: thin in x, near room.x0
    level.walls
      .filter((w) => w.w < 0.5 && Math.abs(w.x - room.x0) < 0.2)
      .forEach((w) => {
        const from = Math.max(w.z - w.d / 2, room.z0 + 0.35);
        const to = Math.min(w.z + w.d / 2, room.z1 - 0.35);
        if (to - from >= 1.25) allSegs.push({ from, to, face: w.x + w.w / 2, orientation: 3, horizontal: false });
      });
    allSegs.sort((a, b) => (b.to - b.from) - (a.to - a.from));
    for (const seg of allSegs.slice(0, pieces)) {
      const len = seg.to - seg.from;
      const w = Math.min(0.95, len - 0.4);
      const center = (seg.from + seg.to) / 2 + (rng() - 0.5) * Math.max(0, len - w - 0.4);
      if (seg.horizontal) {
        const zOffset = seg.orientation === 0 ? 0.02 : -0.02;
        if (rng() > 0.5) {
          level.wallArt.push({
            x: center,
            z: seg.face + zOffset,
            w,
            color: artColors[Math.floor(rng() * artColors.length)],
            isPoster: true,
            posterType: FIRE_TYPES[Math.floor(rng() * FIRE_TYPES.length)],
            orientation: seg.orientation,
          });
        } else {
          level.wallArt.push({
            x: center,
            z: seg.face + zOffset,
            w,
            color: artColors[Math.floor(rng() * artColors.length)],
            orientation: seg.orientation,
          });
        }
      } else {
        const xOffset = seg.orientation === 1 ? -0.02 : 0.02;
        if (rng() > 0.5) {
          level.wallArt.push({
            x: seg.face + xOffset,
            z: center,
            w,
            color: artColors[Math.floor(rng() * artColors.length)],
            isPoster: true,
            posterType: FIRE_TYPES[Math.floor(rng() * FIRE_TYPES.length)],
            orientation: seg.orientation,
          });
        } else {
          level.wallArt.push({
            x: seg.face + xOffset,
            z: center,
            w,
            color: artColors[Math.floor(rng() * artColors.length)],
            orientation: seg.orientation,
          });
        }
      }
    }
    // Posters only on walls - no floating posters above extinguishers
    // (removed poster-above-extinguisher logic to ensure posters are always on walls)
    if (room.id === startId) continue;
    const taken = level.furniture.filter((f) => f.room === room.id).map(furnitureBounds);
    const free = (x: number, z: number, w: number, d: number) =>
      !nearPortal(x, z, 0.9) && !taken.some((r) => Math.abs(r.x - x) < (r.w + w) / 2 + 0.55 && Math.abs(r.z - z) < (r.d + d) / 2 + 0.55);
    const corners = shuffle([
      { x: room.x0 + 0.6, z: room.z0 + 0.6 },
      { x: room.x1 - 0.6, z: room.z0 + 0.6 },
      { x: room.x0 + 0.6, z: room.z1 - 0.6 },
      { x: room.x1 - 0.6, z: room.z1 - 0.6 },
    ], rng);
    let placedLamp = false;
    let placedCabinet = false;
    for (const corner of corners) {
      if (!placedLamp && rng() > 0.35 && free(corner.x, corner.z, 0.45, 0.45)) {
        level.furniture.push({ id: `decor-${room.id}-lamp`, kind: "lamp", x: corner.x, z: corner.z, w: 0.45, d: 0.45, h: 1.25, rot: 0, room: room.id, burnable: false, variant: 0 });
        taken.push({ x: corner.x, z: corner.z, w: 0.45, d: 0.45 });
        placedLamp = true;
      } else if (!placedCabinet && rng() > 0.5 && free(corner.x, corner.z, 0.6, 0.5)) {
        level.furniture.push({ id: `decor-${room.id}-cabinet`, kind: "cabinet", x: corner.x, z: corner.z, w: 0.6, d: 0.5, h: 0.95, rot: 0, room: room.id, burnable: false, variant: Math.floor(rng() * 4) });
        taken.push({ x: corner.x, z: corner.z, w: 0.6, d: 0.5 });
        placedCabinet = true;
      }
    }
  }

  // Rubble piles: 3-5 of them, each plugging a different portal. They never
  // disconnect the circuit (every sector keeps a second exit) and the player
  // can always reach them to clear the way.
  {
    const wanted = 3 + Math.floor(rng() * 3);
    const pool = shuffle(level.portals, rng);
    for (const portal of pool) {
      if (level.debris.length >= wanted) break;
      if (portal.from === startId || portal.to === startId) continue;
      const w = Math.max(portal.w, 0.95);
      const d = Math.max(portal.d, 0.95);
      level.debris.push({
        id: `debris-${portal.id}`,
        x: portal.x,
        z: portal.z,
        w,
        d,
        portalId: portal.id,
        roomId: portal.from,
      });
      // The pile plugs the doorway by design, so the portal cell itself is
      // unreachable while it stands. Only the stairs must stay reachable.
      const probe = { ...level, debris: level.debris };
      const check = inspectNavigation(probe);
      if (!check.stairsReachable) level.debris.pop();
    }
  }

  // two or three anxious staff conejitos per floor, away from player start
  // Ensure spots are not too close to stairs to avoid visual overlap
  const stairsBuffer = 2.0; // Keep NPC spots away from staircase visual
  const furnitureRects = level.furniture.map(furnitureBounds);
  const trySpot = (room: RoomDef, serial: number) => {
    for (let attempt = 0; attempt < 12; attempt++) {
      const inset = 1.05;
      const x = room.x0 + inset + rng() * (room.x1 - room.x0 - inset * 2);
      const z = room.z0 + inset + rng() * (room.z1 - room.z0 - inset * 2);
      if (blocksPoint(furnitureRects, x, z, 0.42)) continue;
      if (Math.hypot(x - level.playerStart.x, z - level.playerStart.z) < 3.2) continue;
      // Keep spots away from stairs to avoid visual overlap
      if (Math.hypot(x - level.stairs.x, z - level.stairs.z) < stairsBuffer) continue;
      level.npcSpots.push({ id: `npc-${room.id}-${serial}`, roomId: room.id, x, z });
      return true;
    }
    return false;
  };
  const candidates = shuffle(rooms.filter((r) => r.name !== "Escalera" && r.name !== "Recepción"), rng);
  for (const room of candidates) trySpot(room, 0);
  while (level.npcSpots.length < 3) {
    const room = candidates[Math.floor(rng() * candidates.length)];
    if (!trySpot(room, 1)) break;
  }
  // keep only spots with an actual walkable path to the stairs; retry once on another sector
  const kept: typeof level.npcSpots = [];
  for (const spot of level.npcSpots) {
    if (findPath(level, spot, level.stairs)) kept.push(spot);
  }
  for (const room of candidates.filter((r) => !kept.some((k) => k.roomId === r.id))) {
    if (kept.length >= 3) break;
    if (trySpot(room, Math.floor(rng() * 9) + 2)) {
      const last = level.npcSpots[level.npcSpots.length - 1];
      if (!kept.some((k) => k.id === last.id) && findPath(level, last, level.stairs)) kept.push(last);
    }
  }
  level.npcSpots = kept.slice(0, floor > 2 ? 5 : 4);
  return level;
}

export function furnitureBounds(item: FurnitureDef): Rect {
  const c = Math.abs(Math.cos(item.rot));
  const s = Math.abs(Math.sin(item.rot));
  return { x: item.x, z: item.z, w: item.w * c + item.d * s, d: item.d * c + item.w * s };
}

export function levelColliders(level: LevelDef): Rect[] {
  return [
    ...level.walls.map((w) => ({ ...w, w: w.w + 0.12, d: w.d + 0.12 })),
    ...level.furniture.filter((f) => !["chair", "plant", "cart"].includes(f.kind)).map(furnitureBounds),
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
  const pos = (index: number) => ({ x: (index % cols + 0.5) * step - level.width / 2, z: (Math.floor(index / cols) + 0.5) * step - level.depth / 2 });
  const indexAt = (x: number, z: number) => Math.floor((z + level.depth / 2) / step) * cols + Math.floor((x + level.width / 2) / step);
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
    stairsReachable: reachable(level.stairs.x, level.stairs.z),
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
  const indexAt = (x: number, z: number) => Math.floor((z + level.depth / 2) / step) * cols + Math.floor((x + level.width / 2) / step);
  const pos = (index: number) => ({ x: (index % cols) * step - level.width / 2, z: Math.floor(index / cols) * step - level.depth / 2 });
  for (let i = 0; i < cells.length; i++) {
    const p = pos(i);
    if (p.x < -level.width / 2 - 0.6 || p.z < -level.depth / 2 - 0.6 || p.x > level.width / 2 + 0.6 || p.z > level.depth / 2 + 0.6 || blocksPoint(colliders, p.x, p.z, 0.32)) cells[i] = 1;
  }

  const findNearestFree = (x: number, z: number) => {
    const idx = indexAt(x, z);
    if (idx >= 0 && idx < cells.length && !cells[idx]) return idx;
    let bestDist = Infinity;
    let bestIdx = -1;
    const col = Math.floor((x + level.width / 2) / step);
    const row = Math.floor((z + level.depth / 2) / step);
    for (let dr = -2; dr <= 2; dr++) {
      for (let dc = -2; dc <= 2; dc++) {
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

export function generateLevel(floor: number, seed = Math.floor(Math.random() * 2 ** 30)): LevelDef {
  const level = createLayout(floor, seed);
  let navigation = inspectNavigation(level);
  // Rubble must never seal the stairs: drop piles until the exit is reachable.
  while (!navigation.stairsReachable && level.debris.length > 0) {
    level.debris.pop();
    navigation = inspectNavigation(level);
  }
  if (navigation.unreachableDebris.length > 0) {
    const bad = new Set(navigation.unreachableDebris);
    level.debris = level.debris.filter((d) => !bad.has(d.id));
    navigation = inspectNavigation(level);
  }
  navigation = inspectNavigation(level);
  if (!navigation.playerClear || !navigation.stairsReachable || navigation.unreachableDoors.length) {
    // Last resort: rubble is optional dressing, never a hard block.
    level.debris = level.debris.filter((_, i) => i % 3 === 0);
    navigation = inspectNavigation(level);
  }
  if (!navigation.playerClear || !navigation.stairsReachable || navigation.unreachableDoors.length) {
    level.debris = level.debris.slice(0, 1);
    navigation = inspectNavigation(level);
  }
  if (!navigation.playerClear || !navigation.stairsReachable || navigation.unreachableDoors.length) {
    throw new Error("Invalid arcade layout: disconnected route");
  }
  // Never propagate onto an object with no reachable, safe firing position.
  if (navigation.unsafeFires.length) {
    const unsafe = new Set(navigation.unsafeFires);
    level.spawns = level.spawns.filter((f) => !unsafe.has(f.furnitureId));
    if (unsafe.has(level.firstSpawnId)) level.firstSpawnId = level.spawns[0].furnitureId;
  }
  return level;
}
