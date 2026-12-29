import { trialLevel } from "../sites/trialRoom";
import { aisleOf } from "../sites/venueRooms";
import { LAND_PATHS } from "./campLands";
import { addWayfinding } from "../sites/wayfinding";
import { addFlatDoors, addHomeDoors, isHome } from "../sites/homes";
import { MOOD } from "../sites/venues";
import { enliven } from "../sites/vignettes";
import { adorn, type Mood } from "../sites/wallDecor";
import { addMetroGate } from "../sites/metroGate";
import { addGamesHouse, GAMES_VIA, GAMES_WING, isGames } from "../sites/gamesHouse";
import { addStairs, isUpper, lowerOf, UPPERS } from "../sites/upstairs";
import { blocksPoint, clearLine, type Rect } from "./geometry";
import { SAFE_SHOT_MAX, SAFE_SHOT_MIN } from "../rules/balance";
import {
  furnitureCollider,
  levelColliders,
  type FurnitureDef,
  type FurnitureKind,
  type LevelDef,
  type RoomDef,
  type SpawnPoint,
  type WallDef,
  northEdge,
  southEdge,
} from "./level";
import { GARDEN_HOST, pathDistance, plantMeadow, TRAIL_SPOTS, waterDistance } from "./wildPlaces";
import { ANT_HILLS, BIRD_SPOTS } from "../rules/fieldwork";
import { plantNatives } from "./nativeFlora";
import { nearPaving } from "./paving";
import { brookDistance, BROOKS, CORE, LAND, LAND_SPOTS, landPathDistance, landWalls, plantLands } from "./campLands";
import { RIVER } from "./river";
import { getScenario, type ScenarioId } from "./scenarios";
import { siteOf } from "../sites";

/**
 * Generador del escenario Forestal: un campamento abierto con un centro
 * seguro en medio. Desde el centro salen caminos anchos a todas las zonas,
 * un río da la vuelta entera al campamento (ver river.ts) y al sur, cruzando
 * los puentes, está la zona de acampada. Alrededor están las tierras de campLands.ts.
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

const WIDTH = CORE.w;
const DEPTH = CORE.d;

/** Tramo sur del río: el ancho, con todos los puentes. */
const RIVER_Z = RIVER.south;
const RIVER_W = RIVER.wide;
/** Centros (eje x) de los tres puentes de madera que cruzan el río. */
const BRIDGES = [-15, 0, 15];
const BRIDGE_W = 5.2;
const BRIDGE_D = 7.6;
/** Puentes de cuerda delgados en los extremos lejanos del río. */
const ROPE_BRIDGES = [-29.2, 29.2];
const ROPE_BRIDGE_W = 2.2;
const ROPE_BRIDGE_D = 7.4;

/** Distancia a la que se dispara con arco, medida desde la diana. */
export const ARCHERY_RANGE = 5.2;

/** Puntos donde puede nacer un foco. Todos quedan fuera del centro seguro. */
const SPOTS: SpotSpec[] = [
  // Zona norte (z positiva).
  { x: -26, z: 17, kind: "tent", objectName: "tienda de campaña", w: 2.6, d: 2.2, h: 1.5, variant: 0, rot: 0.2 },
  { x: -18, z: 19, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 0, rot: 0.3 },
  { x: -8, z: 18.5, kind: "crate", objectName: "caja de leña", w: 1.0, d: 0.9, h: 0.8, variant: 0, rot: 0 },
  { x: 3, z: 18.5, kind: "campfire", objectName: "fogata", w: 1.3, d: 1.3, h: 0.3, variant: 0, rot: 0 },
  { x: 12, z: 16.9, kind: "tent", objectName: "tienda de campaña", w: 2.6, d: 2.2, h: 1.5, variant: 1, rot: 0.1 },
  { x: 22, z: 17, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 1, rot: 2.0 },
  { x: 27, z: 14.5, kind: "crate", objectName: "caja de leña", w: 1.0, d: 0.9, h: 0.8, variant: 1, rot: 0.4 },
  // Zona oeste (x negativa).
  { x: -26, z: 8, kind: "tent", objectName: "tienda de campaña", w: 2.6, d: 2.2, h: 1.5, variant: 0, rot: 0.6 },
  { x: -17, z: 11, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 1, rot: 1.1 },
  { x: -22, z: 2, kind: "crate", objectName: "caja de leña", w: 1.0, d: 0.9, h: 0.8, variant: 0, rot: 0.4 },
  { x: -15, z: -4, kind: "campfire", objectName: "fogata", w: 1.3, d: 1.3, h: 0.3, variant: 1, rot: 0 },
  { x: -25, z: -6, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 1, rot: 1.1 },
  // Zona este (x positiva).
  { x: 26, z: 7, kind: "campfire", objectName: "fogata", w: 1.3, d: 1.3, h: 0.3, variant: 0, rot: 0 },
  { x: 18, z: 11, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 0, rot: 2.0 },
  { x: 11.5, z: 8.8, kind: "tent", objectName: "tienda de campaña", w: 2.6, d: 2.2, h: 1.5, variant: 1, rot: 0.15 },
  { x: 15, z: -5, kind: "crate", objectName: "caja de leña", w: 1.0, d: 0.9, h: 0.8, variant: 1, rot: 0.2 },
  { x: 26, z: -5, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 1, rot: -0.8 },
  // Zona sur, al otro lado del río: zona de acampada.
  { x: -26.5, z: -19, kind: "tent", objectName: "tienda de campaña", w: 2.6, d: 2.2, h: 1.5, variant: 1, rot: 0.3 },
  { x: -23.5, z: -18, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 0, rot: 0.3 },
  { x: -8, z: -20, kind: "campfire", objectName: "fogata", w: 1.3, d: 1.3, h: 0.3, variant: 1, rot: 0 },
  { x: 4, z: -20.5, kind: "crate", objectName: "caja de leña", w: 1.0, d: 0.9, h: 0.8, variant: 0, rot: 0 },
  { x: 13, z: -20.5, kind: "tent", objectName: "tienda de campaña", w: 2.6, d: 2.2, h: 1.5, variant: 0, rot: 0.1 },
  { x: 24, z: -19.5, kind: "log", objectName: "tronco seco", w: 2.4, d: 0.7, h: 0.55, variant: 0, rot: -0.4 },
];

/** Puntos libres para que deambulen los conejos nerviosos, fuera del centro. */
const RABBIT_SPOTS = [
  // Norte del campamento.
  { x: -28, z: 16.8 },
  { x: -21, z: 15 },
  { x: -14, z: 13.5 },
  { x: -9, z: 14 },
  { x: -3, z: 12.5 },
  { x: 4, z: 13 },
  { x: 11, z: 14 },
  { x: 17, z: 13.5 },
  { x: 21.6, z: 15.3 },
  { x: 27.5, z: 11 },
  { x: 29, z: 5 },
  { x: -29, z: 6.5 },
  { x: -23.5, z: 10.5 },
  { x: -11, z: 4 },
  { x: 12, z: 5 },
  { x: -26.5, z: 18.6 },
  { x: 26.6, z: 18.6 },
  { x: 15, z: 19.7 },
  { x: -15, z: 19.9 },
  { x: 0, z: 20.1 },
  { x: 7.5, z: 9 },
  { x: -7.5, z: 9.2 },
  // Orillas del río (sin meterse en el agua).
  { x: -24, z: -9.5 },
  { x: 24, z: -9.5 },
  { x: -8.5, z: -8.5 },
  { x: 8.5, z: -8.5 },
  // Zona de acampada al sur del río.
  { x: -30.6, z: -20.2 },
  { x: -22, z: -19.5 },
  { x: -20, z: -21.2 },
  { x: -14.5, z: -18.5 },
  { x: -10, z: -21.5 },
  { x: -5.8, z: -19.6 },
  { x: 2, z: -21.5 },
  { x: 7.3, z: -17.8 },
  { x: 15, z: -21.5 },
  { x: 20, z: -17.6 },
  { x: 24, z: -21.5 },
  { x: 28.5, z: -18 },
];

const PLAYER_START = { x: 0, z: 4.8 };

/** Rutas principales del campamento: nadie ni nada debe cortarlas. */
const ROUTES: Array<[number, number, number, number]> = [
  [0, 8, 0, 20.4],
  [0, -8, 0, -22],
  [8, 0, 29.6, 0],
  [-8, 0, -29.6, 0],
  ...BRIDGES.flatMap((bx): Array<[number, number, number, number]> => [
    [0, -8, bx, -10.4],
    [bx, -17.5, bx, -22],
    [bx, -22, bx - 8, -21],
    [bx, -22, bx + 8, -21],
  ]),
  ...ROPE_BRIDGES.flatMap((bx): Array<[number, number, number, number]> => [
    [bx, 0, bx, -22],
    [bx, -22, bx + (bx < 0 ? 7 : -7), -21],
  ]),
];

function distanceToRoute(x: number, z: number): number {
  let best = Infinity;
  for (const [ax, az, bx, bz] of ROUTES) {
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
    const px = ax + dx * t;
    const pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) best = d;
  }
  return best;
}

/** Distancia al sendero más cercano, contando el anillo del centro. */
export function distanceToTrail(x: number, z: number): number {
  return Math.min(distanceToRoute(x, z), landPathDistance(x, z), Math.abs(Math.hypot(x, z) - 6.4));
}

/** Setos interiores: tramos cortos junto a los bordes, fuera de los caminos. */
const HEDGES: Array<{ x: number; z: number; w: number; d: number }> = [
  { x: -24, z: 13, w: 4.5, d: 0.6 },
  { x: 24, z: 13, w: 4.5, d: 0.6 },
  { x: -24, z: -8, w: 4, d: 0.6 },
  { x: 24, z: -8, w: 4, d: 0.6 },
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

const made = new Map<string, LevelDef>();
/** El mapa sale siempre igual: se monta una vez y cada visita recibe su copia. */
export function generateScenarioLevel(id: ScenarioId, wing?: string | null): LevelDef {
  const key = (wing ? `${id}/${wing}` : id) + (siteOf(id)?.season?.() ?? "");
  let level = made.get(key);
  if (!level) made.set(key, level = wing ? growScenarioLevel(id, wing) : withNatives(signed(addGamesHouse(addMetroGate(growScenarioLevel(id), id), id), id), id));
  return structuredClone(level);
}

/** Flechas al Metro y al bus en los cruces. */
const signed = (level: LevelDef, id: ScenarioId) => addWayfinding(level, id, level.outside?.paths ?? [[[-31, 0], [31, 0]], [[0, -22], [0, 22]], [[0, -8], [-15, -10.4]], [[0, -8], [15, -10.4]], [[-29.2, 0], [-29.2, -22]], [[29.2, 0], [29.2, -22]], ...LAND_PATHS, ...(level.meadow?.paths ?? [])], siteOf(id)?.traffic?.routes.map((r) => r.points));

/** La flora de la zona, con su propio azar: solo cambia qué crece, no dónde. */
function withNatives(level: LevelDef, id: ScenarioId): LevelDef {
  const { outside } = level, site = siteOf(id), def = getScenario(id)!;
  if (!outside && !level.brooks) return level;
  const maps = [outside, level.meadow].filter((m) => !!m);
  const solid = levelColliders(level);
  const fixed = level.furniture.filter((f) => !["tree", "rock", "undergrowth", "flower", "pine", "water"].includes(f.kind));
  const pavement: Rect[] = [...(level.bare ?? []), ...(site?.ground ?? []).map(([x, z, w, d]) => ({ x, z, w, d }))];
  const least = (list: number[]) => Math.min(Infinity, ...list);
  plantNatives(level, id, {
    path: (x, z) => least([...maps.map((m) => pathDistance(m, x, z)), ...(level.brooks ? [landPathDistance(x, z)] : [])]),
    water: (x, z) => least([...maps.map((m) => waterDistance(m, x, z)), ...(level.brooks ? [brookDistance(x, z)] : [])]),
    paved: (x, z) => nearPaving(pavement, x, z),
    busy: [...level.npcSpots, ...level.extinguisherStations, ...(level.doors ?? []), level.playerStart, ...def.center.rabbits, def.exitTent, ...(site ? [...site.folk, ...site.plan.hazards] : []),
      ...(site?.out ? [...site.out.folk, ...site.out.secrets, ...site.out.care.flatMap((c) => c.spots.map(([x, z]) => ({ x, z })))] : []), ...(level.brooks ? [...LAND_SPOTS, ...TRAIL_SPOTS, GARDEN_HOST, ...ANT_HILLS, ...BIRD_SPOTS] : [])],
    free: (x, z, r) => !blocksPoint(solid, x, z, r) && !fixed.some((f) => { const side = Math.abs(Math.sin(f.rot)) > 0.7, [w, d] = side ? [f.d, f.w] : [f.w, f.d]; return Math.abs(f.x - x) < w / 2 + r + 0.7 && Math.abs(f.z - z) < d / 2 + r + 0.7; }),
    rng: random(0xf10a + id.length * 977 + id.charCodeAt(0)),
  });
  return level;
}

/** Las grandes salas de cada zona, que no salen de una ficha de local. */
/** La puerta a la Casa de Juegos donde no cabe un edificio más: en una sala que ya existe. */
function addSideDoor(level: LevelDef, busy: ReadonlyArray<{ x: number; z: number }>) {
  const solids = levelColliders(level), taken = [...busy, ...level.npcSpots, ...level.extinguisherStations, ...level.doors!, level.playerStart];
  for (let z = -level.depth / 2 + 2; z < level.depth / 2 - 1; z += 0.5) for (const s of [1, -1]) {
    const x = s * (level.width / 2 - 1);
    if (blocksPoint(solids, x, z, 0.5) || blocksPoint(solids, x - s, z, 0.4) || taken.some((p) => Math.hypot(p.x - x, p.z - z) < 1.85) || level.furniture.some((f) => f.h > 0.1 && Math.hypot(f.x - x, f.z - z) < 1.85)) continue;
    level.doors!.push({ x, z, label: "Pasar a la Casa de Juegos", to: GAMES_WING });
    level.furniture.push({ id: "felpudo-juegos", kind: "homerug", x, z, w: 1.4, d: 1, h: 0.03, rot: 0, room: 0, burnable: false, variant: 3 });
    return;
  }
}
const HALLS: Readonly<Record<string, Mood>> = { tienda: "shop", taller: "works", cocina: "food", sala: "tech", nave: "works" };
function growScenarioLevel(id: ScenarioId, wing?: string | null): LevelDef {
  const def = getScenario(id);
  if (!def) throw new Error(`El escenario "${id}" todavía no está disponible.`);
  const site = siteOf(id, wing);
  if (site) { const level = site.generate(def); const mood = wing && !isHome(wing) && !trialLevel(wing) && (HALLS[wing] ?? (isGames(wing) ? "tech" : isUpper(wing) ? UPPERS[lowerOf(wing)].mood : MOOD[wing]) ?? "shop");
    const busy = [...site.folk, ...site.plan.hazards];
    if (wing && UPPERS[wing]) addStairs(level, `${wing}-alto`, busy);
    if (wing && wing === GAMES_VIA[id]) addSideDoor(level, busy);
    return !wing ? addHomeDoors(level, site) : mood ? adorn(enliven(addFlatDoors(level, id, siteOf(id)!, [...site.folk, ...site.plan.hazards]), mood, wing.length, [...site.folk, ...site.plan.hazards, ...site.plan.spills, ...[...(site.plan.pour?.lamps ?? []), ...(site.crew ?? def.center.rabbits.map((r) => [r.x, r.z] as const)), ...aisleOf(wing, level.depth)].map(([x, z]) => ({ x, z }))]), mood, wing.length) : level; }

  const rng = random(0x51f0a2 + 7);
  const rooms: RoomDef[] = [{
    id: 0,
    name: def.name,
    x0: -LAND.w / 2,
    x1: LAND.w / 2,
    z0: -LAND.d / 2,
    z1: LAND.d / 2,
    rug: def.ground.dirt,
    accent: def.ground.grass,
  }];

  const walls: WallDef[] = landWalls();
  for (const hedge of HEDGES) walls.push({ x: hedge.x, z: hedge.z, w: hedge.w, d: hedge.d });

  const furniture: FurnitureDef[] = [];
  const spawns: SpawnPoint[] = [];

  const cx = def.center.x;
  const cz = def.center.z;
  const safeRadius = def.center.radius;

  // Centro seguro: carpas de bomberos y primeros auxilios, y una casona de
  // madera donde antes estaba la carpa naranja de entrenamiento.
  const centerTents: FurnitureDef[] = [
    { id: "forest-center-tent-bomberos", kind: "tent", x: cx - 6.8, z: cz + 5.0, w: 2.9, d: 2.3, h: 1.6, rot: 0.15, room: 0, burnable: false, variant: 2 },
    { id: "forest-center-tent-auxilios", kind: "tent", x: cx + 6.8, z: cz - 5.7, w: 2.9, d: 2.3, h: 1.6, rot: -0.15, room: 0, burnable: false, variant: 3 },
    { id: "forest-center-cabin", kind: "cabin", x: cx - 5.8, z: cz - 4.9, w: 4.2, d: 3.0, h: 2.2, rot: 0, room: 0, burnable: false, variant: 0 },
  ];
  // La cabaña de dos pisos que se repara y se amuebla (ver `home.ts`).
  centerTents.push({ id: "forest-home", kind: "lodge", x: cx + 7.1, z: cz + 4.2, w: 3.7, d: 3, h: 4.6, rot: 0, room: 0, burnable: false, variant: 3 });
  // Carpa de salida (sin letreros), al norte del claro y con la puerta hacia dentro.
  const exitTent: FurnitureDef = {
    id: "forest-exit-tent",
    kind: "tent",
    x: def.exitTent.x,
    z: def.exitTent.z,
    w: 2.0,
    d: 1.8,
    h: 1.5,
    rot: def.exitTent.rot,
    room: 0,
    burnable: false,
    variant: 4,
  };
  // Los asadores quedan de perfil a la cámara: quien cocina se ve de lado.
  // Vida del centro: mesas, asadores y solo 4 troncos. Todo queda separado
  // entre sí para que se pueda rodear cada pieza sin quedar atrapado.
  const centerLife: FurnitureDef[] = [
    { id: "forest-center-picnic-0", kind: "picnic", x: cx - 3.2, z: cz + 3.6, w: 2.1, d: 1.5, h: 0.74, rot: 0.12, room: 0, burnable: false, variant: 0 },
    { id: "forest-center-picnic-1", kind: "picnic", x: cx + 3.4, z: cz - 3.3, w: 2.1, d: 1.5, h: 0.74, rot: -0.1, room: 0, burnable: false, variant: 1 },
    { id: "forest-center-grill-0", kind: "grill", x: cx - 3.7, z: cz + 8.1, w: 1.5, d: 0.85, h: 0.95, rot: -0.9, room: 0, burnable: false, variant: 0 },
    { id: "forest-center-grill-1", kind: "grill", x: cx + 4.4, z: cz + 7.9, w: 1.5, d: 0.85, h: 0.95, rot: 2.47, room: 0, burnable: false, variant: 1 },
    { id: "forest-center-log-0", kind: "log", x: cx + 4.4, z: cz + 2.6, w: 1.8, d: 0.55, h: 0.45, rot: 0, room: 0, burnable: false, variant: 0 },
    { id: "forest-center-log-1", kind: "log", x: cx - 7.2, z: cz + 2.4, w: 1.8, d: 0.55, h: 0.45, rot: 0, room: 0, burnable: false, variant: 1 },
    { id: "forest-center-log-2", kind: "log", x: cx + 7.4, z: cz - 1.4, w: 1.8, d: 0.55, h: 0.45, rot: 0, room: 0, burnable: false, variant: 0 },
    { id: "forest-center-log-3", kind: "log", x: cx - 4.4, z: cz - 7.9, w: 1.8, d: 0.55, h: 0.45, rot: 0, room: 0, burnable: false, variant: 1 },
  ];
  // El piano del claro: la primera canción del bosque.
  centerLife.push({ id: "forest-center-piano", kind: "streetpiano", x: 6.5, z: 11.8, w: 1.8, d: 1.5, h: 1.5, rot: 0, room: 0, burnable: false, variant: 0 });
  // El paradero de la Línea Azul: al parque también se llega en bus.
  centerLife.push({ id: "forest-center-busstop", kind: "busstop", x: 12, z: 12, w: 2.2, d: 1, h: 2.1, rot: 0, room: 0, burnable: false, variant: 1 });
  furniture.push(...centerTents, exitTent, ...centerLife);

  // Torre de observación en la parte sur: un conejo vigía con binoculares
  // mira siempre desde lo alto y un banderín verde ondea en el mástil.
  furniture.push({
    id: "forest-tower",
    kind: "tower",
    x: cx - 3.4,
    // Con sitio de sobra entre la escalera y la salida del puente.
    z: cz - 21.6,
    w: 2.4,
    d: 2.4,
    h: 5.5,
    rot: 0,
    room: 0,
    burnable: false,
    variant: 0,
  });

  // Segunda torre, al norte: desde aquí el campamento se ve de frente. El
  // arroyo le pasa por detrás.
  furniture.push({
    id: "forest-tower-north", kind: "tower", x: cx + 7.6, z: cz + 18.2, w: 2.4, d: 2.4, h: 5.5, rot: 0, room: 0, burnable: false, variant: 1,
  });
  // Río: tramos de agua entre los bordes y todos los puentes. El agua bloquea
  // el paso; solo se cruza por los puentes (madera o cuerda).
  const crossings = [
    ...BRIDGES.map((bx) => ({ bx, w: BRIDGE_W })),
    ...ROPE_BRIDGES.map((bx) => ({ bx, w: ROPE_BRIDGE_W })),
  ].sort((a, b) => a.bx - b.bx);
  const waterEdges = [-WIDTH / 2, ...crossings.flatMap((c) => [c.bx - c.w / 2, c.bx + c.w / 2]), WIDTH / 2];
  for (let i = 0; i < waterEdges.length; i += 2) {
    const x0 = waterEdges[i];
    const x1 = waterEdges[i + 1];
    furniture.push({
      id: `forest-river-${i / 2}`,
      kind: "water",
      x: (x0 + x1) / 2,
      z: RIVER_Z,
      w: x1 - x0,
      d: RIVER_W,
      h: 0.08,
      rot: 0,
      room: 0,
      burnable: false,
      variant: i / 2,
    });
  }
  // Puentes de madera (anchos) y puentes de cuerda delgados en los extremos.
  BRIDGES.forEach((bx, index) => {
    furniture.push({
      id: `forest-bridge-${index}`,
      kind: "bridge",
      x: bx,
      z: RIVER_Z,
      w: BRIDGE_W,
      d: BRIDGE_D,
      h: 1.0,
      rot: 0,
      room: 0,
      burnable: false,
      variant: index,
    });
  });
  ROPE_BRIDGES.forEach((bx, index) => {
    furniture.push({
      id: `forest-rope-bridge-${index}`,
      kind: "bridge",
      x: bx,
      z: RIVER_Z,
      w: ROPE_BRIDGE_W,
      d: ROPE_BRIDGE_D,
      h: 0.9,
      rot: 0,
      room: 0,
      burnable: false,
      variant: 3 + index,
    });
  });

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

  // Mesas de picnic repartidas por las zonas de acampada (decorativas, bloquean).
  const picnicSpots: Array<{ x: number; z: number; rot: number }> = [
    { x: -21, z: 16.5, rot: 0.15 },
    { x: 17, z: 19, rot: -0.2 },
    { x: -26.6, z: 12.4, rot: 0.5 },
    { x: 21, z: 3, rot: 0.1 },
    { x: -20, z: -18, rot: 0.3 },
    { x: 9, z: -18.5, rot: -0.15 },
    { x: 22.5, z: -17.5, rot: 0.25 },
  ];
  picnicSpots.forEach((spot, index) => {
    furniture.push({
      id: `forest-picnic-${index}`,
      kind: "picnic",
      x: spot.x,
      z: spot.z,
      w: 2.1,
      d: 1.5,
      h: 0.74,
      rot: spot.rot,
      room: 0,
      burnable: false,
      variant: index % 2,
    });
  });

  // Elementos campistas en los claros y junto al río: dianas de tiro con arco,
  // canoas, cañas de pescar, paletas y pelotas. Nunca sobre los caminos.
  const campDecor: Array<{ kind: FurnitureKind; x: number; z: number; w: number; d: number; h: number; rot: number; variant: number }> = [
    { kind: "target", x: -29.4, z: 14.4, w: 1.2, d: 0.6, h: 1.9, rot: 0.1, variant: 0 },
    { kind: "target", x: 29.4, z: 16.2, w: 1.2, d: 0.6, h: 1.9, rot: -1.45, variant: 1 },
    { kind: "target", x: -26.0, z: 20.15, w: 1.2, d: 0.6, h: 1.9, rot: 1.4, variant: 2 },
    { kind: "canoe", x: -8.5, z: -10.55, w: 3.2, d: 0.95, h: 0.45, rot: 0.05, variant: 0 },
    { kind: "canoe", x: 8.5, z: -10.55, w: 3.2, d: 0.95, h: 0.45, rot: -0.05, variant: 1 },
    { kind: "canoe", x: -7.5, z: -17.45, w: 3.2, d: 0.95, h: 0.45, rot: 0.06, variant: 2 },
    { kind: "fishing", x: -5.2, z: -11.0, w: 0.5, d: 1.2, h: 1.1, rot: Math.PI, variant: 0 },
    { kind: "fishing", x: 5.2, z: -11.0, w: 0.5, d: 1.2, h: 1.1, rot: Math.PI, variant: 1 },
    { kind: "fishing", x: -11.2, z: -16.95, w: 0.5, d: 1.2, h: 1.1, rot: 0, variant: 0 },
    { kind: "fishing", x: 4.6, z: -16.95, w: 0.5, d: 1.2, h: 1.1, rot: 0, variant: 1 },
    { kind: "paddle", x: -6.8, z: -10.0, w: 1.1, d: 0.45, h: 0.2, rot: 0.5, variant: 0 },
    { kind: "paddle", x: 8.0, z: -10.1, w: 1.1, d: 0.45, h: 0.2, rot: -0.4, variant: 1 },
    { kind: "paddle", x: -6.2, z: -17.0, w: 1.1, d: 0.45, h: 0.2, rot: 0.25, variant: 0 },
    { kind: "paddle", x: 5.8, z: -17.05, w: 1.1, d: 0.45, h: 0.2, rot: -0.3, variant: 1 },
    // Embarcadero del arroyo, detrás de la segunda torre.
    { kind: "canoe", x: 11.4, z: 20.35, w: 3.2, d: 0.95, h: 0.45, rot: 0.04, variant: 3 },
    { kind: "fishing", x: 5.6, z: 20.45, w: 0.5, d: 1.2, h: 1.1, rot: 0, variant: 1 },
    { kind: "ball", x: 4.5, z: 6.2, w: 0.4, d: 0.4, h: 0.4, rot: 0, variant: 0 },
    { kind: "ball", x: -3.0, z: 5.1, w: 0.4, d: 0.4, h: 0.4, rot: 0, variant: 1 },
    { kind: "ball", x: 10.6, z: -17.0, w: 0.4, d: 0.4, h: 0.4, rot: 0, variant: 2 },
  ];
  campDecor.forEach((item, index) => {
    furniture.push({
      id: `forest-decor-${item.kind}-${index}`,
      ...item,
      room: 0,
      burnable: false,
    });
  });

  const centerRabbits = def.center.rabbits;
  const blockers: Rect[] = [
    ...walls,
    ...furniture.map((f) => ({ x: f.x, z: f.z, w: f.w, d: f.d })),
    ...SPOTS.map((s) => ({ x: s.x, z: s.z, w: s.w + 1.8, d: s.d + 1.8 })),
    ...ARCH_GAPS.map((g) => ({ x: g.x, z: g.z, w: 2, d: 2 })),
    ...BRIDGES.map((bx) => ({ x: bx, z: RIVER_Z, w: BRIDGE_W + 1.8, d: BRIDGE_D + 4 })),
    ...ROPE_BRIDGES.map((bx) => ({ x: bx, z: RIVER_Z, w: ROPE_BRIDGE_W + 1.8, d: ROPE_BRIDGE_D + 4 })),
    { x: exitTent.x, z: exitTent.z, w: 2.2, d: 2.2 },
    // Por donde entra y sale el bus.
    { x: 12, z: 14.6, w: 36, d: 2.6 },
    // La vuelta estrecha del río y los puentes que la cruzan.
    { x: 0, z: RIVER.north, w: RIVER.side * 2, d: RIVER.narrow },
    ...[-1, 1].flatMap((side) => [{ x: side * RIVER.side, z: 4, w: RIVER.narrow, d: 36 }, { x: side * RIVER.side, z: 0, w: 5, d: 4 }]),
    // Calles de tiro: nada crece entre el arquero y la diana.
    ...furniture.filter((f) => f.kind === "target").flatMap((f) => [1.4, 2.8, 4.2, 5.4].map((k) => (
      { x: f.x + Math.sin(f.rot) * k, z: f.z + Math.cos(f.rot) * k, w: 1.6, d: 1.6 }))),
    // Delante de la parrilla se cocina: ahí no crece nada.
    ...furniture.filter((f) => f.kind === "grill").map((f) => ({ x: f.x + Math.sin(f.rot) * 1.2, z: f.z + Math.cos(f.rot) * 1.2, w: 1.8, d: 1.8 })),
    // Pie de las torres, para llegar a la escalera de mano.
    ...furniture.filter((f) => f.kind === "tower").map((f) => ({ x: f.x, z: f.z + f.d / 2 + 0.8, w: 2.4, d: 1.8 })),
    ...RABBIT_SPOTS.map((s) => ({ x: s.x, z: s.z, w: 2.0, d: 2.0 })),
    ...centerRabbits.map((r) => ({ x: r.x, z: r.z, w: 1.6, d: 1.6 })),
    { x: PLAYER_START.x, z: PLAYER_START.z, w: 2.2, d: 2.2 },
  ];
  const trees: Rect[] = [];
  const inCenter = (x: number, z: number, margin = 0) =>
    Math.hypot(x - cx, z - cz) < safeRadius + margin;

  // Árboles decorativos con colisión, repartidos por todo el mapa fuera del
  // centro seguro. Se deja espacio ancho entre ellos para caminar en línea recta.
  const treeCols = 15;
  const treeRowsZ: number[] = [];
  for (let z = -(DEPTH / 2 - 3.5); z <= DEPTH / 2 - 3.5; z += 4.8) treeRowsZ.push(z);
  const stepX = (WIDTH - 7) / (treeCols - 1);
  for (const row of treeRowsZ) {
    for (let col = 0; col < treeCols; col++) {
      if (rng() < 0.16) continue;
      const x = -WIDTH / 2 + 3.5 + col * stepX + (rng() - 0.5) * 1.6;
      const z = row + (rng() - 0.5) * 1.4;
      if (inCenter(x, z, 2.2)) continue;
      if (distanceToRoute(x, z) < 1.6) continue;
      const tooClose =
        blockers.some((rect) => insideRect(rect, x, z, 1.45)) ||
        trees.some((rect) => insideRect(rect, x, z, 1.15));
      if (tooClose) continue;
      const size = 0.75 + rng() * 0.45;
      furniture.push({
        id: `forest-tree-${row.toFixed(1)}-${col}`,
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
  for (let placed = 0, tries = 0; placed < 22 && tries < 900; tries++) {
    const x = -WIDTH / 2 + 2.4 + rng() * (WIDTH - 4.8);
    const z = -DEPTH / 2 + 2.4 + rng() * (DEPTH - 4.8);
    if (inCenter(x, z, 2.0)) continue;
    if (distanceToRoute(x, z) < 1.5) continue;
    if (blockers.some((rect) => insideRect(rect, x, z, 1.45))) continue;
    if (trees.some((rect) => insideRect(rect, x, z, 1.25))) continue;
    if (Math.abs(z - RIVER_Z) < RIVER_W / 2 + 1.4) continue;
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
    trees.push({ x, z, w: size + 1.9, d: size + 1.9 });
    placed++;
  }

  // Maleza atravesable: mucha más densidad para vestir el campamento sin
  // estorbar el paso. El centro queda despejado.
  for (let placed = 0, tries = 0; placed < 380 && tries < 5200; tries++) {
    const x = -WIDTH / 2 + 1.8 + rng() * (WIDTH - 3.6);
    const z = -DEPTH / 2 + 1.8 + rng() * (DEPTH - 3.6);
    if (inCenter(x, z, -1.5)) continue;
    if (distanceToRoute(x, z) < 1.25) continue;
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
  for (let placed = 0, tries = 0; placed < 150 && tries < 1800; tries++) {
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

  const npcSpots = RABBIT_SPOTS.filter((s) => Math.hypot(s.x, s.z - RIVER.north) > 3).map((spot, index) => ({ id: `forest-rabbit-${index}`, roomId: 0, x: spot.x, z: spot.z }));

  const level: LevelDef = {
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
    width: LAND.w,
    depth: LAND.d,
    firstSpawnId: spawns[0].furnitureId,
    brooks: BROOKS,
  };
  // Las afueras llevan su propio azar: el campamento de siempre no se mueve.
  plantLands(level, random(0x1a4d5));
  plantMeadow(level);
  clearWays(level);
  return level;
}

/** Hueco cómodo entre dos bultos: cabe quien juega sin rozar. */
export const ELBOW_ROOM = 0.95;
/** Lo que crece suelto se quita donde estorba: torres, losas de salto, arcos y pasos estrechos entre objetos. */
function clearWays(level: LevelDef) {
  const loose = (f: FurnitureDef) => !f.burnable && (f.kind === "tree" || f.kind === "rock" || f.kind === "crate" || f.kind === "stump" || f.kind === "pine" && Math.abs(f.x) < LAND.w / 2 && f.z > northEdge(level) && f.z < southEdge(level));
  const fixed = level.furniture.filter((f) => !loose(f));
  const marks = fixed.filter((f) => f.kind === "tower" || f.kind === "hop" || f.kind === "arch");
  const solid = fixed.map((f) => ({ f, box: furnitureCollider(f) })).filter((o) => o.box && o.f.kind !== "water");
  level.furniture = level.furniture.filter((f) => {
    if (!loose(f)) return true;
    for (const o of marks) {
      const far = Math.hypot(o.x - f.x, o.z - f.z);
      // Alrededor de la torre no hay copas que tapen la vista, y delante se llega andando.
      if (o.kind === "tower" && (far < 4.6 || Math.abs(o.x - f.x) < 1.8 && f.z > o.z && f.z - o.z < 6)) return false;
      if (o.kind === "hop" && far < 2.7 || o.kind === "arch" && far < 2.6) return false;
    }
    const box = furnitureCollider(f);
    return !box || solid.every(({ f: o, box: b }) => {
      const gap = Math.hypot(Math.max(0, Math.abs(b!.x - box.x) - (b!.w + box.w) / 2), Math.max(0, Math.abs(b!.z - box.z) - (b!.d + box.d) / 2));
      // Al piano se acerca gente a cantar: necesita más corro.
      return gap >= (o.kind === "streetpiano" ? 1.5 : ELBOW_ROOM);
    });
  });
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
    z: (Math.floor(index / cols) + 0.5) * step + northEdge(level),
  });
  const indexAt = (x: number, z: number) =>
    Math.floor((z - northEdge(level)) / step) * cols + Math.floor((x + level.width / 2) / step);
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

/**
 * Comprueba que cada par de elementos sólidos del campamento tenga un hueco
 * transitable entre ellos (el jugador mide 0.6 de ancho). El agua, los puentes
 * y los pinos decorativos del borde quedan fuera por ser terreno o fondo.
 */
const corner = (id: string) => /^.*-rincon-\d+/.exec(id)?.[0];
export function checkScenarioClearance(level: LevelDef, minGap = 1.5) {
  const items = level.furniture
    .filter((f) => f.kind !== "water" && f.kind !== "bridge" && f.kind !== "pine")
    .map((f) => ({ f, c: furnitureCollider(f) }))
    .filter((x): x is { f: FurnitureDef; c: Rect } => x.c !== null);
  const violations: Array<{ a: string; b: string; gap: number }> = [];
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i].c;
      const b = items[j].c;
      const dx = Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, 0);
      const dz = Math.max(Math.abs(a.z - b.z) - (a.d + b.d) / 2, 0);
      const gap = Math.hypot(dx, dz);
      // Lo de un mismo rincón se compuso junto: una mesa va con su silla.
      if (corner(items[i].f.id) && corner(items[i].f.id) === corner(items[j].f.id)) continue;
      if (gap < minGap) violations.push({ a: items[i].f.id, b: items[j].f.id, gap });
    }
  }
  return { violations, count: items.length };
}
