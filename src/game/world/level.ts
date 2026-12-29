import type { FloraSign, RainGarden } from "./nativeFlora";
import type { ArcadeId } from "../arcade";
import { blocksPoint, clearLine, type Rect } from "./geometry";
import { assignRooms, ERA_COLORS, ERA_PALETTES, eraOf, furnish, furnishHall, towerPlan, type HallWall } from "../tower/tower";
import { INTERACT_RANGE, SAFE_SHOT_MAX, SAFE_SHOT_MIN, STAIRS_RANGE } from "../rules/balance";
import { EXTINGUISHER_ORDER, fireTypeForFurnitureKind, type ExtinguisherType, type FireType, FIRE_TYPES } from "../rules/extinguishers";
import type { ScenarioId } from "./scenarios";
import type { Relief } from "../look/relief";
import type { WildMap } from "./wildPlaces";
import { crossingRails } from "./campLands";
import type { StreamDef } from "./waterways";

export const GENERATOR_VERSION = 21;
export interface WallDress { style: "stone" | "wood" | "marble" | "paper" }
/** Muebles de los pisos altos. */
export type TowerKind = "treadmill" | "weights" | "shower" | "sink" | "toilet" | "bath" | "vending" | "espresso" | "ashtray" | "boardtable" | "execchair" | "projector" | "notebook" | "glass" | "execdesk" | "stove" | "guestbed" | "gold" | "safe" | "chesterfield" | "screen"
  | "cigarbox" | "pipes" | "humidor" | "bench" | "console" | "column" | "ropes" | "sportscar" | "motorbike" | "aicore" | "bullion" | "cash" | "teller" | "roulette" | "slots" | "banquet" | "champagne" | "piano";
export type FurnitureKind = TowerKind | "desk" | "chair" | "table" | "sofa" | "shelf" | "cabinet" | "plant" | "cooler" | "printer" | "rack" | "counter" | "fridge" | "cart" | "tank" | "ingot" | "partition" | "lamp" | "mug" | "papers" | "box" | "tree" | "pine" | "log" | "stump" | "rock" | "tent" | "cabin" | "grill" | "campfire" | "crate" | "arch" | "undergrowth" | "flower" | "picnic" | "target" | "canoe" | "fishing" | "paddle" | "ball" | "tower" | "water" | "bridge" | "fireplace" | "bunk" | "trophies" | "campmap" | "cot" | "nightstand" | "gear" | "dream" | "terrarium"
  | "streetpiano" | "instruments" | "palm" | "lighthouse" | "guardtower" | "volleynet" | "digsite" | "sandcastle" | "surfrack" | "beachspot" | "rowboat" | "driftwood" | "flagpost" | "rescuetank"
  | "bodega" | "homedoor" | "labfront" | "burrow" | "flasks" | "cloudtank" | "hutch"
  | "clothesrack" | "mannequin" | "extrack" | "bookwall" | "schooldesk" | "blackboard" | "medbed" | "medshelf" | "arcadebox" | "bigscreen" | "cineseats" | "popcorn" | "sushibar" | "frontdesk" | "mailboxes" | "propboard" | "pool" | "playground" | "dreamhoop"
  | "storefront" | "xtower" | "cityblock" | "laundry" | "jewels" | "gadgets" | "flowerstand" | "tirerack" | "pcdesk" | "burgerbar" | "firetruck" | "drillpad" | "drillboard"
  | "recyclebins" | "bale" | "conveyor" | "baler" | "settler" | "fishstall" | "container" | "portcrane" | "trawler" | "cargoship" | "pier" | "tunedcar" | "lantern" | "paifang" | "plushwall" | "clawmachine" | "foodtruck"
  | "metro" | "crossing" | "hop" | "ring" | "stones" | "barrier" | "araucaria" | "bigpine" | "oak"
  | "lodge" | "vine" | "cask" | "longtable" | "carrots" | "fruittree" | "well" | "scarecrow" | "stall" | "signpost" | "pot"
  | "blanket" | "court" | "quilt" | "gallery" | "snailtrack" | "birdhouse" | "hive" | "plot" | "tools" | "altar"
  | "perch" | "pingpong" | "teaset" | "mess" | "homefit" | "homerug" | "walldecor" | "wayfinder" | "keepsake" | "trinket" | SiteKind;
/** Muebles de los mapas de trabajo: gasolinera y siguientes. */
export type SiteKind = "pump" | "canopy" | "post" | "car" | "lift" | "bin" | "sandbin" | "estop" | "freezer" | "gondola" | "till" | "gascage" | "dumpster" | "panel" | "drums" | "workbench" | "tires" | "washer" | "vacuum" | "charger" | "tanker" | "truck" | "busstop" | "totem" | "seat"
  | "range" | "fryer" | "woodoven" | "prep" | "diner" | "lids" | "menuboard" | "coffeebar"
  | "serverbank" | "breaker" | "ups" | "chiller" | "genset" | "controldesk" | "screenwall" | "accessgate"
  | "furnace" | "ladle" | "mold" | "crane" | "scrap" | "sawbench" | "suitrack" | "anvil" | "quench" | "forgefire"
  | "archive" | "maquette"
  /** Alrededores de los mapas de trabajo. */
  | "home" | "windmill" | "solar" | "haybale" | "reeds" | "culvert" | "netpost" | "mural"
  | "market" | "greenhouse" | "compost" | "dish" | "telescope" | "slag" | "minecart" | "belltower"
  /** Fachadas y adornos de los mundos abiertos. */
  | "shopfront" | "garagefront" | "dinerfront" | "datafront" | "forgefront" | "streetlamp" | "flowerbed" | "fountain" | "parasol" | "busgarden" | "fibertree" | "gearflower" | "bunting" | "doorway"
  /** Lo propio de cada zona, repartido por su mapa (sites/vibe.ts). */
  | "vibe"
  | "snackcart" | "lookout" | "stretchbar" | "waterplant"
  /** El cajón del Puelche: presa, central y viento. */
  | "dam" | "cliff" | "powerhouse" | "pylon" | "transformer" | "turbine";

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
  /** Altura sobre el suelo para adornos que se apoyan en un mueble. */
  elevation?: number;
  /** Actividad propia de este mueble; sin ella, la de su tipo. */
  play?: ArcadeId;
  /** Destinos de una señal de caminos. */
  ways?: Array<{ to: "metro" | "roja" | "azul"; dir: number; far: number }>;
}

/** `h`: alto propio del muro; sin él, el del resto del nivel. */
export type WallDef = Rect & { h?: number; /** Límite del mapa: se ve como un seto, abierto donde pasan calles y arroyos. */ edge?: boolean };

export interface RoomDef {
  id: number;
  name: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  rug: string;
  accent: string;
  /** Tramo del pasillo: se une a los vecinos sin pared. */
  hall?: true;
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
  /** Nace en los alrededores, fuera del recinto. */
  out?: boolean;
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

/** Motivo del cuadro (0 a 3): el mismo dibujo y la misma reflexión en cada visita. */
export const artMotif = (art: WallArtDef) => Math.floor(Math.abs(Math.floor(art.x * 37 + art.z * 53)) / 4) % 4;

export interface WindowDef { x: number; z: number; side: 0 | 1 | 2 | 3; w: number }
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
function placeWindows(level: LevelDef): WindowDef[] {
  const out: WindowDef[] = [];
  for (const side of [0, 1, 2, 3] as const) {
    // La más centrada, pero no siempre la misma.
    const best = freeWall(level, side).sort((a, b) => Math.abs(a.k - ((level.seed * (side + 3)) % 9 - 4)) - Math.abs(b.k - ((level.seed * (side + 3)) % 9 - 4)))[0];
    if (best) out.push({ x: best.x, z: best.z, side, w: 1.3 });
  }
  return out;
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

function rectsOverlap(a: Rect, b: Rect, margin = 0): boolean {
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + margin && Math.abs(a.z - b.z) < (a.d + b.d) / 2 + margin;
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

/** Bordes de arriba y de abajo del mapa. */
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

export const northEdge = (level: Pick<LevelDef, "depth" | "centerZ">) => (level.centerZ ?? 0) - level.depth / 2;
export const southEdge = (level: Pick<LevelDef, "depth" | "centerZ">) => (level.centerZ ?? 0) + level.depth / 2;

export interface LevelDef {
  floor: number;
  seed: number;
  layoutName: string;
  /** Nivel especial "Tipos de Extintores" (sin escalera ni colisión de escalera). */
  tutorial?: boolean;
  /** Escenario de supervivencia: mapa abierto, sin escalera ni salas. */
  scenario?: ScenarioId;
  /** Sendero o bosque antiguo: aguas y caminos propios. */
  wild?: WildMap;
  /** Arroyos que bajan por el campamento, además de su río. */
  brooks?: StreamDef[];
  /** La Pradera, al sur del Forestal y en su mismo mapa. */
  meadow?: WildMap;
  /** Interior de un mapa de trabajo: cuál de sus salas es. */
  wing?: string;
  /** Puertas a otra escena: `to` es la sala, o nada para salir a la calle. */
  doors?: Array<{ x: number; z: number; label: string; to: string | null }>;
  /** Alrededores de un mapa de trabajo: sus aguas y caminos, y lo que está asfaltado. */
  outside?: WildMap;
  bare?: Rect[];
  /** Letreros del herbario y jardines de lluvia. */
  flora?: FloraSign[];
  rain?: RainGarden[];
  /** Centro del mapa de norte a sur, si no es el origen. */
  centerZ?: number;
  /** Interior de una cabaña de las afueras: bodega (0) o cocina (1). */
  lodge?: number;
  /** Papel mural: dibujo plano sobre las paredes altas. */
  paper?: { motif: string; ink: string };
  /** Acabado de los muros: piedra, tabla, mármol con molduras o papel. Sin él, pintura lisa. */
  dress?: WallDress;
  rooms: RoomDef[];
  /** Zonas con nombre de un mapa de trabajo: solo para el plano. */
  zones?: RoomDef[];
  walls: WallDef[];
  /** Alturas del terreno; sin él, todo es llano. */
  relief?: Relief;
  portals: PortalDef[];
  furniture: FurnitureDef[];
  wallArt: WallArtDef[];
  /** Ventanas a la calle: 0 norte, 1 este, 2 sur, 3 oeste. */
  windows?: WindowDef[];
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
/** Ambientación de la sala según su nombre, para repartir adornos con sentido. */
function roomTheme(name: string): "cafe" | "archive" | "tech" | "office" {
  if (/Cafeter|Recep|café|Café|Cocina/.test(name)) return "cafe";
  if (/Archivo|Almac|Taller|Imprenta/.test(name)) return "archive";
  if (/CPU|Control|Laboratorio|Diseño/.test(name)) return "tech";
  return "office";
}

const OBJECT_NAMES: Record<FurnitureKind, string> = {
  streetpiano: "piano del barrio", instruments: "muro de instrumentos", palm: "palma chilena", lighthouse: "faro", guardtower: "torre de salvavidas", volleynet: "red de vóley", digsite: "excavación", sandcastle: "castillo de arena", surfrack: "tablas", beachspot: "quitasol", rowboat: "bote de pesca", driftwood: "tronco de mar", flagpost: "banderas del mar", rescuetank: "estanque de rescate",
  bodega: "bodega numerada", homedoor: "puerta de casa", labfront: "laboratorio", burrow: "madriguera", flasks: "mesón de química", cloudtank: "máquina de nubes", hutch: "litera de conejos",
  clothesrack: "perchero de ropa", mannequin: "maniquí", extrack: "extintores de colores", bookwall: "estante de libros", schooldesk: "pupitre", blackboard: "pizarra", medbed: "camilla", medshelf: "estante de remedios", arcadebox: "máquina de juegos", bigscreen: "pantalla grande", cineseats: "butacas", popcorn: "máquina de cabritas", sushibar: "barra de sushi", frontdesk: "mostrador", mailboxes: "buzones", propboard: "maquetas de casas", pool: "piscina", playground: "juegos infantiles", dreamhoop: "atrapasueños",
  recyclebins: "punto limpio", bale: "fardo", conveyor: "cinta de reciclaje", baler: "prensa", settler: "decantador", fishstall: "puesto de pescado", container: "contenedor del puerto", portcrane: "grúa del puerto", trawler: "lancha", cargoship: "barco carguero", pier: "muelle", tunedcar: "auto bajito", lantern: "farol rojo", paifang: "pórtico", plushwall: "muro de peluches", clawmachine: "máquina de peluches", foodtruck: "food truck",
  metro: "boca de Metro", storefront: "local", xtower: "Edificio X", cityblock: "edificio", laundry: "lavadoras", jewels: "vitrina de joyas", gadgets: "estante de aparatos", flowerstand: "puesto de flores", tirerack: "estante de repuestos", pcdesk: "computador", burgerbar: "barra de hamburguesas", firetruck: "carro bomba", drillpad: "bandeja de práctica", drillboard: "pizarra de desafíos",
  treadmill: "cinta de correr", weights: "pesas", shower: "ducha", sink: "lavabo", toilet: "inodoro", bath: "bañera", vending: "máquina de aperitivos", espresso: "cafetera", ashtray: "cenicero", boardtable: "mesa de juntas", execchair: "sillón", projector: "proyector", notebook: "portátil", glass: "mampara", execdesk: "escritorio noble", stove: "cocina gourmet", guestbed: "cama de invitados", gold: "lingotes de oro", safe: "caja fuerte", chesterfield: "sofá de cuero", screen: "pantalla",
  cigarbox: "caja de puros", pipes: "pipas", humidor: "humidor de puros", bench: "banco del pasillo", console: "consola dorada", column: "columna dorada", ropes: "cordón de terciopelo", sportscar: "deportivo de lujo", motorbike: "moto de lujo", aicore: "supercomputadora con IA", bullion: "metales preciosos con inflamables", cash: "montaña de billetes", teller: "ventanilla del banco", roulette: "mesa de ruleta", slots: "tragaperras", banquet: "mesa de manjares", champagne: "torre de copas", piano: "piano de cola",
  desk: "escritorio", chair: "silla", table: "mesa", sofa: "sofá", shelf: "estantería",
  cabinet: "archivador", plant: "planta", cooler: "dispensador", printer: "impresora",
  rack: "servidor",   counter: "encimera", fridge: "nevera", cart: "carrito", tank: "tanque de gasolina", ingot: "lingote metálico", partition: "biombo", lamp: "lámpara",
  mug: "taza", papers: "papeles", box: "caja",
  tree: "árbol", pine: "pino", log: "tronco", stump: "tocón", rock: "roca", tent: "tienda de campaña", cabin: "casona de madera", grill: "asador", campfire: "fogata",
  crate: "caja de madera", arch: "arco de madera", undergrowth: "maleza", flower: "flor silvestre",
  picnic: "mesa de picnic", target: "diana de tiro con arco", canoe: "canoa", fishing: "caña de pescar", paddle: "paleta", ball: "pelota", tower: "torre de observación", water: "agua del río", bridge: "puente", fireplace: "chimenea", bunk: "litera", trophies: "vitrina", campmap: "mapa del bosque",
  cot: "catre", nightstand: "mesita", gear: "equipo", dream: "atrapasueños", terrarium: "terrario",
  crossing: "puente de troncos", hop: "losas de salto", ring: "aro de piedra", stones: "piedras de paso", barrier: "matorral cerrado", araucaria: "araucaria", bigpine: "pino gigante", oak: "roble",
  lodge: "cabaña", vine: "hilera de vides", cask: "barrica", longtable: "mesa larga", carrots: "bancal de zanahorias", fruittree: "árbol frutal", well: "pozo", scarecrow: "espantapájaros", stall: "puesto de la huerta", signpost: "cartel", pot: "olla gigante",
  blanket: "manta de pícnic", court: "cancha de tenis", quilt: "colcha", gallery: "puesto de tiro con arco", snailtrack: "pista de caracoles", birdhouse: "casita de pájaros", hive: "colmena", plot: "bancal", tools: "herramienta de jardín", altar: "mesa de las tallas",
  keepsake: "recuerdo de amistad", trinket: "adorno con gracia", perch: "percha de Felipito", pingpong: "mesa de ping-pong", teaset: "mesita de té", mess: "desorden", homefit: "parte de la cabaña", walldecor: "adorno de pared", wayfinder: "señal de caminos", homerug: "alfombra",
  pump: "surtidor", canopy: "marquesina", post: "poste", car: "coche", lift: "elevador", bin: "papelera", sandbin: "cajón de arena", estop: "parada de emergencia", freezer: "nevera", gondola: "góndola", till: "caja",
  gascage: "jaula de bombonas", dumpster: "contenedor", panel: "tablero eléctrico", drums: "bidones", workbench: "banco de trabajo", tires: "neumáticos", washer: "rodillo de lavado", vacuum: "aspiradora",
  charger: "cargador eléctrico", tanker: "camión cisterna", truck: "camión", busstop: "parada de bus", totem: "cartel de precios", seat: "banco",
  range: "fogones", fryer: "freidora", woodoven: "horno de leña", prep: "mesa de trabajo", diner: "mesa del comedor", lids: "colgador de tapas", menuboard: "pizarra", coffeebar: "barra de café",
  serverbank: "fila de servidores", breaker: "interruptor de fila", ups: "armario de baterías", chiller: "climatizador", genset: "generador", controldesk: "puesto de control", screenwall: "pantalla gigante", accessgate: "control de acceso",
  furnace: "horno", ladle: "cuchara de colada", mold: "molde", crane: "grúa puente", scrap: "contenedor de viruta", sawbench: "sierra de metal", suitrack: "perchero de protección", anvil: "yunque", quench: "tina de templar", forgefire: "fragua", archive: "archivador", maquette: "maqueta del Forestal",
  home: "casa del barrio", windmill: "molino de viento", solar: "panel solar", haybale: "fardo de paja", reeds: "totoras", culvert: "paso del arroyo", netpost: "red del arroyo", mural: "mural del barrio", market: "puesto del mercado", greenhouse: "invernadero", compost: "compostera", dish: "antena", telescope: "telescopio", slag: "montón de escoria", minecart: "vagoneta", belltower: "campanario",
  vibe: "adorno de la zona", snackcart: "carrito de sopaipillas", dam: "presa", cliff: "roca", powerhouse: "central hidroeléctrica", pylon: "torre de alta tensión", transformer: "transformador", turbine: "aerogenerador", lookout: "banco mirador", stretchbar: "barras para estirar", waterplant: "planta de agua",
  shopfront: "minimarket", garagefront: "taller", dinerfront: "restaurante", datafront: "centro de datos", forgefront: "fundidora", streetlamp: "farola", flowerbed: "arriate", fountain: "fuente", parasol: "mesa con sombrilla", busgarden: "autobús jardín", fibertree: "árbol de fibra", gearflower: "flor de chatarra", bunting: "guirnalda", doorway: "puerta",
};
const COLS = 4;
const ROWS = 3;
/** Lado de cada sala. La planta noble es más ancha: los mismos cuartos, con sitio para el lujo. */
/** Ancho del pasillo de la torre: cabe un mueble arrimado y se pasa con holgura. */
export const HALL_WIDTH = { corporate: 3, executive: 3.3 } as const;
export const cellOf = (floor: number) => (eraOf(floor) === "executive" ? 8.5 : 6.5);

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
  const era = eraOf(floor);
  const CELL = cellOf(floor);
  const WIDTH = COLS * CELL;
  const DEPTH = ROWS * CELL;
  const plan = era === "classic" ? null : towerPlan(rng);
  const circuit = plan ? [] : makeCircuit(rng);
  const edges = new Map<string, boolean>(plan?.doors);
  circuit.forEach((id, i) => edges.set(edgeKey(id, circuit[(i + 1) % circuit.length]), false));
  const extras: string[] = [];
  for (let id = 0; id < COLS * ROWS; id++) {
    for (const next of neighbors(id)) {
      const key = edgeKey(id, next);
      if (next > id && !edges.has(key)) extras.push(key);
    }
  }
  if (!plan) shuffle(extras, rng).slice(0, floor > 3 ? 3 : 2).forEach((key) => edges.set(key, true));

  const entryId = [0, 4, 8][Math.floor(rng() * 3)];
  const startId = plan ? plan.start : floor === 1 ? 4 : entryId;
  const distance = new Map<number, number>([[startId, 0]]);
  const queue = [startId];
  for (let i = 0; i < queue.length; i++) {
    for (const next of neighbors(queue[i])) {
      const key = edgeKey(queue[i], next);
      if (!edges.has(key) && !plan?.open.has(key) || distance.has(next)) continue;
      distance.set(next, distance.get(queue[i])! + 1);
      queue.push(next);
    }
  }
  // La escalera nunca cae en el pasillo.
  const exitId = [...distance].filter(([id]) => !plan?.corridor.has(id)).sort((a, b) => b[1] - a[1])[0][0];
  const themes = era === "classic" ? null
    : assignRooms(era, Array.from({ length: COLS * ROWS }, (_, id) => id).filter((id) => id !== exitId && !plan!.corridor.has(id)), (items) => shuffle(items, rng));
  // Donde una fila o columna entera es pasillo se queda en lo justo; lo que sobra se lo reparten las salas.
  const tracks = (count: number, total: number, isHall: (i: number) => boolean) => {
    const thin = plan ? Array.from({ length: count }, (_, i) => isHall(i)) : [];
    const narrow = era === "classic" ? 0 : HALL_WIDTH[era];
    const wide = (total - thin.filter(Boolean).length * narrow) / (count - thin.filter(Boolean).length);
    const edges = [-total / 2];
    for (let i = 0; i < count; i++) edges.push(edges[i] + (thin[i] ? narrow : wide));
    return edges;
  };
  const spanX = tracks(COLS, WIDTH, (col) => Array.from({ length: ROWS }, (_, row) => row * COLS + col).every((id) => plan!.corridor.has(id)));
  const spanZ = tracks(ROWS, DEPTH, (row) => Array.from({ length: COLS }, (_, col) => row * COLS + col).every((id) => plan!.corridor.has(id)));
  const names = themes ? themes.map(([name], id) => (plan!.corridor.has(id) ? "Pasillo" : name)) : shuffle(NAMES, rng);
  const { rugs, accents } = era === "classic" ? { rugs: COLORS, accents: ACCENTS } : ERA_COLORS[era];
  const rooms: RoomDef[] = Array.from({ length: COLS * ROWS }, (_, id) => ({
    id,
    name: id === exitId ? "Escalera" : id === startId ? "Recepción" : names[id],
    ...(plan ? { x0: spanX[id % COLS], x1: spanX[id % COLS + 1], z0: spanZ[Math.floor(id / COLS)], z1: spanZ[Math.floor(id / COLS) + 1] } : {
      x0: (id % COLS) * CELL - WIDTH / 2,
      x1: (id % COLS + 1) * CELL - WIDTH / 2,
      z0: Math.floor(id / COLS) * CELL - DEPTH / 2,
      z1: (Math.floor(id / COLS) + 1) * CELL - DEPTH / 2,
    }),
    rug: plan?.corridor.has(id) ? ERA_PALETTES[era as "corporate" | "executive"][(floor - 1) % 3].corridor : rugs[(id + floor) % rugs.length],
    accent: accents[(id + floor) % accents.length],
    ...(plan?.corridor.has(id) ? { hall: true as const } : {}),
  }));
  const center = (id: number) => ({ x: (rooms[id].x0 + rooms[id].x1) / 2, z: (rooms[id].z0 + rooms[id].z1) / 2 });
  const start = center(startId);
  /** La recepción cierra una punta del pasillo: `along` se mide desde su pared y `across`, desde el centro. */
  const upright = rooms[startId].x1 - rooms[startId].x0 < rooms[startId].z1 - rooms[startId].z0;
  const desk = (along: number, across: number) => (upright ? { x: start.x + across, z: rooms[startId].z0 + along } : { x: rooms[startId].x0 + along, z: start.z + across });
  const level: LevelDef = {
    floor, seed,
    layoutName: era === "classic" ? ["Circuito de guardia", "La doble vuelta", "Cruces de rescate"][Math.floor(rng() * 3)] : ERA_COLORS[era].layouts[Math.min(2, plan!.shape)],
    rooms, walls: [], portals: [], furniture: [], wallArt: [], spawns: [], extinguisherStations: [], debris: [], npcSpots: [],
    // En los pisos altos se entra por la punta del pasillo, frente al mostrador de la pared.
    playerStart: plan ? desk(3.3, 0) : { x: start.x - 1.8, z: start.z - 1.5 },
    stairs: center(exitId),
    palette: (era === "classic" ? PALETTES : ERA_PALETTES[era])[(floor - 1) % 3],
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
      const high = acrossX ? room.z1 : room.x1;
      const size = plan ? high - low : CELL;
      const makeWall = (from: number, to: number) => level.walls.push(acrossX
        ? { x: bound, z: (from + to) / 2, w: 0.28, d: to - from }
        : { x: (from + to) / 2, z: bound, w: to - from, d: 0.28 });
      if (plan?.open.has(key)) continue;
      if (!edges.has(key)) {
        makeWall(low, low + size);
        continue;
      }
      const shortcut = edges.get(key)!;
      const span = shortcut ? 2.4 : 2.65;
      // Junto a la recepción, la puerta se abre lejos del mostrador.
      const away = plan && (id === startId || next === startId);
      const opening = low + size / 2 + (rng() < 0.5 && !away ? -1 : 1) * (0.75 + rng() * 0.25);
      makeWall(low, opening - span / 2);
      makeWall(opening + span / 2, low + size);
      level.portals.push({
        id: key, from: id, to: next, shortcut,
        x: acrossX ? bound : opening, z: acrossX ? opening : bound,
        w: acrossX ? 0.6 : span, d: acrossX ? span : 0.6,
      });
    }
  }

  /** Paredes libres de un tramo de pasillo: sin puertas y sin el hueco hacia el tramo siguiente. */
  const hallWalls = (room: RoomDef): HallWall[] => {
    const gap = 0.5;
    const list: HallWall[] = [];
    for (const wall of level.walls) {
      const flat = wall.d < 0.5;
      const [low, high] = flat ? [room.x0, room.x1] : [room.z0, room.z1];
      const from = Math.max((flat ? wall.x - wall.w / 2 : wall.z - wall.d / 2), low);
      const to = Math.min((flat ? wall.x + wall.w / 2 : wall.z + wall.d / 2), high);
      if (to - from < 1.4) continue;
      const at = flat ? wall.z : wall.x;
      const side = flat ? (Math.abs(at - room.z0) < 0.2 ? "n" : Math.abs(at - room.z1) < 0.2 ? "s" : null) : Math.abs(at - room.x0) < 0.2 ? "w" : Math.abs(at - room.x1) < 0.2 ? "e" : null;
      if (side) list.push({ side, from: from + gap, to: to - gap, face: at });
    }
    return list;
  };

  for (const room of rooms) {
    const c = center(room.id);
    let serial = 0;
    // Arriba los muebles tienen mucha cara: solo se giran de modo que la cámara la vea.
    const rotation = room.id === startId ? 0 : Math.floor(rng() * (era === "executive" ? 2 : 4)) * Math.PI / 2;
    const add = (kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, burnable = true, rotOffset = 0, forcedVariant?: number, elevation?: number) => {
      const variant = forcedVariant ?? Math.floor(rng() * 4);
      const f: FurnitureDef = {
        id: `sector-${room.id}-${serial++}-${kind}`, kind,
        x: c.x + x * Math.cos(rotation) + z * Math.sin(rotation),
        z: c.z - x * Math.sin(rotation) + z * Math.cos(rotation),
        w, d, h, rot: rotation + rotOffset, room: room.id, burnable, variant, ...(elevation === undefined ? {} : { elevation }),
      };
      level.furniture.push(f);
      if (burnable) level.spawns.push({
        x: f.x, y: (elevation ?? 0) + h, z: f.z, room: room.id, roomName: room.name,
        objectName: OBJECT_NAMES[kind], furnitureId: f.id,
        fireType: fireTypeForFurnitureKind(kind, variant),
      });
      return f.id;
    };
    if (room.id === exitId) {
      // Sala de escalera: despejada a propósito. Sin plantas ni muebles que
      // tapen la subida; la escalera y su huella son la única pieza central.
      continue;
    }
    /** Pieza en su sitio exacto, sin el giro de la sala. */
    const put = (p: { kind: FurnitureKind; x: number; z: number; w: number; d: number; h: number; burn?: boolean; turn?: number; variant?: number }) => {
      const [dx, dz] = [p.x - c.x, p.z - c.z];
      return add(p.kind, dx * Math.cos(rotation) - dz * Math.sin(rotation), dx * Math.sin(rotation) + dz * Math.cos(rotation), p.w, p.d, p.h, !!p.burn, (p.turn ?? 0) - rotation, p.variant);
    };
    const byDoor = (x: number, z: number, w: number, d: number, p: { burn?: boolean }) =>
      level.portals.some((door) => Math.abs(door.x - x) < (door.w + w) / 2 + 0.55 && Math.abs(door.z - z) < (door.d + d) / 2 + 0.55)
      || Math.abs(x - room.x0 - 0.7) < w / 2 + (p.burn ? 1.2 : 0.95) && Math.abs(z - room.z0 - 0.7) < d / 2 + (p.burn ? 1.2 : 0.95);
    if (plan && room.id === startId) {
      // Recepción arrimada a la pared del fondo, con el paso libre por delante.
      const noble = era === "executive";
      level.firstSpawnId = put({ kind: "printer", ...desk(0.68, 0.8), w: 1.1, d: 0.8, h: 0.9, burn: true, turn: upright ? 0 : Math.PI / 2 });
      put({ kind: noble ? "execdesk" : "desk", ...desk(1.5, -0.55), w: 1.5, d: 0.8, h: 0.76, burn: true, turn: upright ? Math.PI : -Math.PI / 2 });
      put({ kind: noble ? "execchair" : "chair", ...desk(0.68, -0.55), w: 0.5, d: 0.5, h: 0.5, turn: upright ? 0 : Math.PI / 2 });
    } else if (room.id === startId) {
      level.firstSpawnId = add("printer", 0.6, 0.7, 1.1, 0.8, 0.9);
      add("desk", 0.15, -0.65, 2.5, 0.85, 0.76, true, Math.PI); // la pantalla mira a la silla
      add("chair", 0.1, -1.5, 0.5, 0.5, 0.5, false);
    } else if (themes && room.hall) {
      // Deja libres las puertas y la esquina donde puede ir un extintor.
      // Solo se amuebla un costado, y nada que arda: el paso es estrecho.
      for (const p of furnishHall(era as "corporate" | "executive", hallWalls(room).filter((wall) => wall.side === "n" || wall.side === "w"), rng, byDoor)) put({ ...p, burn: false });
      continue; // la planta del pasillo ya va contra la pared
    } else if (themes) {
      for (const p of furnish(themes[room.id][1], rng)) add(p.kind, p.x, p.z, p.w, p.d, p.h, !!p.burn, p.turn ?? 0, p.variant, p.on);
      // El sitio de más se viste por las paredes, dejando paso alrededor de lo del centro.
      const inside = level.furniture.filter((f) => f.room === room.id).map(furnitureBounds);
      // Lo alto, solo contra las paredes del fondo: en las de delante se vería por la espalda y taparía.
      const tight = (x: number, z: number, w: number, d: number, p: { burn?: boolean; h: number }) => byDoor(x, z, w, d, p)
        || p.h > 0.95 && (room.x1 - x < 1.2 || room.z1 - z < 1.2)
        || inside.some((r) => Math.abs(r.x - x) < (r.w + w) / 2 + 0.95 && Math.abs(r.z - z) < (r.d + d) / 2 + 0.95)
        || [room.x0, room.x1].some((ex) => [room.z0, room.z1].some((ez) => Math.abs(ex - x) < w / 2 + 1.1 && Math.abs(ez - z) < d / 2 + 1.1));
      const extra = shuffle(furnishHall(era as "corporate" | "executive", hallWalls(room), rng, tight), rng).slice(0, era === "executive" ? 5 : 4);
      // En la planta noble ya sobra qué quemar; en las oficinas, lo de las paredes también arde.
      for (const p of extra) put({ ...p, burn: era === "corporate" && !!p.burn });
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
    // Plantas tipo árbol: solo en una esquina de la sala (una por sala, grande).
    const corner = CELL / 2 - 0.6;
    const plantVariants = [
      { x: corner, z: -corner, w: 0.6, d: 0.6 },  // right-back
      { x: -corner, z: corner, w: 0.6, d: 0.6 },  // left-front
      { x: -corner, z: -corner, w: 0.6, d: 0.6 }, // left-back
      { x: corner, z: corner, w: 0.6, d: 0.6 },   // right-front
    ];
    // La planta noble lleva columnas en las esquinas del frente: la suya va detrás.
    const pv = plantVariants[era === "executive" ? (room.id % 2) * 2 : room.id % plantVariants.length];
    if (plan) put({ kind: "plant", x: c.x + Math.sign(pv.x) * ((room.x1 - room.x0) / 2 - 0.6), z: c.z + Math.sign(pv.z) * ((room.z1 - room.z0) / 2 - 0.6), w: pv.w, d: pv.d, h: 1, variant: 2 });
    else add("plant", pv.x, pv.z, pv.w, pv.d, 1, false, 0, 2);
  }

  // Extintores: muestra completa con 6 estaciones, una de cada tipo
  // (A, B, ABC, BC, D, K), repartidas en 6 salas distintas elegidas de forma
  // semialeatoria. Nunca hay más de 1 estación por habitación. Se colocan solo
  // en la esquina superior visible desde la cámara isométrica o en la pared
  // izquierda/derecha junto a esa esquina, siempre dentro de la sala y nunca
  // dentro de un muro. Se deja libre el espacio alrededor del extintor.
  const STATION_WALL_OFFSET = 0.42; // fuera del muro (0.15) y del radio del extintor (0.19)
  const STATION_CORNER_OFFSET = 0.55;
  const STATION_CLEARANCE = 0.95;
  const distanceToFurniture = (f: FurnitureDef, x: number, z: number) => {
    const b = furnitureBounds(f);
    const dx = Math.max(Math.abs(x - b.x) - b.w / 2, 0);
    const dz = Math.max(Math.abs(z - b.z) - b.d / 2, 0);
    return Math.hypot(dx, dz);
  };
  const hasWallAlongZ = (xWall: number, z: number) => level.walls.some((w) =>
    w.w < 0.5 && Math.abs(w.x - xWall) < 0.2 &&
    z >= w.z - w.d / 2 + 0.25 && z <= w.z + w.d / 2 - 0.25);
  const hasWallAlongX = (zWall: number, x: number) => level.walls.some((w) =>
    w.d < 0.5 && Math.abs(w.z - zWall) < 0.2 &&
    x >= w.x - w.w / 2 + 0.25 && x <= w.x + w.w / 2 - 0.25);

  type RoomSpot = { room: RoomDef; x: number; z: number };
  const availableSpots: RoomSpot[] = [];
  for (const room of rooms) {
    const candidates = [
      {
        key: "corner",
        x: room.x0 + STATION_CORNER_OFFSET,
        z: room.z0 + STATION_CORNER_OFFSET,
        wallOk: hasWallAlongZ(room.x0, room.z0 + STATION_CORNER_OFFSET) && hasWallAlongX(room.z0, room.x0 + STATION_CORNER_OFFSET),
      },
      {
        key: "left",
        x: room.x0 + STATION_WALL_OFFSET,
        z: room.z0 + 1.0,
        wallOk: hasWallAlongZ(room.x0, room.z0 + 1.0),
      },
      {
        key: "right",
        x: room.x0 + 1.0,
        z: room.z0 + STATION_WALL_OFFSET,
        wallOk: hasWallAlongX(room.z0, room.x0 + 1.0),
      },
    ];
    const roomFurniture = level.furniture.filter((f) => f.room === room.id);
    const spot = candidates.find((c) =>
      c.wallOk &&
      roomFurniture.every((f) => !f.burnable || distanceToFurniture(f, c.x, c.z) >= STATION_CLEARANCE)
    );
    if (spot) availableSpots.push({ room, x: spot.x, z: spot.z });
  }

  // RNG propio para no alterar la secuencia del resto del nivel.
  const stationRng = random((seed ^ 0x9e3779b9 ^ Math.imul(floor, 0x85ebca6b)) >>> 0);
  const chosenRooms = shuffle(availableSpots, stationRng).slice(0, EXTINGUISHER_ORDER.length);
  const chosenTypes = shuffle(EXTINGUISHER_ORDER, stationRng);
  chosenRooms.forEach((entry, index) => {
    // Ningún elemento decorativo puede tapar el extintor: se retiran los
    // adornos no quemables (plantas, lámparas, etc.) que queden cerca.
    level.furniture = level.furniture.filter((f) =>
      f.room !== entry.room.id || f.burnable || distanceToFurniture(f, entry.x, entry.z) >= STATION_CLEARANCE);
    level.extinguisherStations.push({
      id: `station-${entry.room.id}`, x: entry.x, z: entry.z, room: entry.room.id,
      extinguisher: chosenTypes[index],
    });
  });

  // Cuadros y carteles no pueden colgarse junto a un extintor.
  const artNearStation = (x: number, z: number, halfW: number, horizontal: boolean) =>
    level.extinguisherStations.some((st) => {
      const dx = horizontal ? Math.max(Math.abs(x - st.x) - halfW, 0) : Math.abs(x - st.x);
      const dz = horizontal ? Math.abs(z - st.z) : Math.max(Math.abs(z - st.z) - halfW, 0);
      return Math.hypot(dx, dz) < 1.05;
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
    const pieces = room.id === exitId || room.id === startId ? 1 : 1 + (rng() > 0.55 ? 1 : 0);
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
    // El pasillo ya está amueblado: sus lados abiertos no son pared.
    if (room.id === startId || room.id === exitId || room.hall) continue;
    const taken = level.furniture.filter((f) => f.room === room.id).map(furnitureBounds);
    const artRects = level.wallArt.map(wallArtFootprint);
    const free = (x: number, z: number, w: number, d: number) =>
      !nearPortal(x, z, 0.9) &&
      !level.extinguisherStations.some((st) => Math.abs(st.x - x) < w / 2 + 0.95 && Math.abs(st.z - z) < d / 2 + 0.95) &&
      !taken.some((r) => Math.abs(r.x - x) < (r.w + w) / 2 + 0.55 && Math.abs(r.z - z) < (r.d + d) / 2 + 0.55) &&
      !artRects.some((r) => Math.abs(r.x - x) < (r.w + w) / 2 + 0.1 && Math.abs(r.z - z) < (r.d + d) / 2 + 0.1);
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

    // Adornos de pared (no esquinas): dispensador de agua potable con bidón y
    // librero repleto, según la ambientación. Las plantas grandes quedan solo
    // en las esquinas; nunca se ponen "árboles" en mitad de la pared.
    const theme = roomTheme(room.name);
    const wallSpots = shuffle([
      { x: room.x0 + 0.45, z: (room.z0 + room.z1) / 2, rot: Math.PI / 2 },
      { x: room.x1 - 0.45, z: (room.z0 + room.z1) / 2, rot: -Math.PI / 2 },
      { x: (room.x0 + room.x1) / 2, z: room.z0 + 0.45, rot: 0 },
      { x: (room.x0 + room.x1) / 2, z: room.z1 - 0.45, rot: Math.PI },
    ], rng);
    const mainKind: "cooler" | "shelf" = theme === "cafe"
      ? (rng() < 0.7 ? "cooler" : "shelf")
      : theme === "archive"
        ? (rng() < 0.75 ? "shelf" : "cooler")
        : (rng() < 0.6 ? "shelf" : "cooler");
    let placedMain = false;
    let placedBox = false;
    for (const spot of wallSpots) {
      if (!placedMain) {
        const w = mainKind === "cooler" ? 0.55 : 0.95;
        const d = mainKind === "cooler" ? 0.5 : 0.36;
        const h = mainKind === "cooler" ? 1.3 : 1.55;
        const alongWall = Math.abs(Math.sin(spot.rot)) > 0.5;
        const bw = alongWall ? d : w;
        const bd = alongWall ? w : d;
        if (rng() > 0.15 && free(spot.x, spot.z, bw, bd)) {
          level.furniture.push({ id: `decor-${room.id}-${mainKind}`, kind: mainKind, x: spot.x, z: spot.z, w, d, h, rot: spot.rot, room: room.id, burnable: false, variant: Math.floor(rng() * 4) });
          taken.push({ x: spot.x, z: spot.z, w: bw, d: bd });
          placedMain = true;
          continue;
        }
      }
      if ((theme === "archive" || theme === "cafe") && !placedBox && rng() > 0.35 && free(spot.x, spot.z, 0.58, 0.48)) {
        level.furniture.push({ id: `decor-${room.id}-box`, kind: "box", x: spot.x, z: spot.z, w: 0.58, d: 0.48, h: 0.72, rot: Math.floor(rng() * 4) * Math.PI / 2, room: room.id, burnable: false, variant: Math.floor(rng() * 4) });
        taken.push({ x: spot.x, z: spot.z, w: 0.58, d: 0.48 });
        placedBox = true;
      }
    }
  }

  // Adornos de sobremesa: tazas de café con zanahoria, pilas de papeles y
  // alguna maceta pequeña de escritorio.
  const tableTops = level.furniture.filter((f) => f.kind === "desk" || f.kind === "table" || f.kind === "counter");
  let tableSerial = 0;
  for (const f of tableTops) {
    const theme = roomTheme(rooms[f.room].name);
    const cos = Math.cos(f.rot);
    const sin = Math.sin(f.rot);
    const elevation = f.h + (f.kind === "counter" ? 0.03 : f.kind === "table" ? 0.01 : 0);
    const addTop = (kind: "mug" | "papers" | "plant", lx: number, lz: number) => {
      const x = f.x + lx * cos + lz * sin;
      const z = f.z - lx * sin + lz * cos;
      level.furniture.push({
        id: `decor-${f.room}-${kind}-${tableSerial++}`, kind, x, z,
        w: kind === "mug" ? 0.26 : kind === "plant" ? 0.34 : 0.36,
        d: kind === "mug" ? 0.26 : kind === "plant" ? 0.34 : 0.28,
        h: f.h, rot: f.rot + (kind === "papers" ? (rng() - 0.5) * 0.5 : 0), room: f.room,
        burnable: false, variant: kind === "plant" ? 0 : Math.floor(rng() * 4), elevation,
      });
    };
    if (f.kind === "counter") {
      if (rng() < (theme === "cafe" ? 1 : 0.6)) addTop("mug", -f.w * 0.04, 0.22);
      if (theme === "cafe" && rng() < 0.85) addTop("mug", f.w * 0.47, 0.16);
      if (rng() < 0.5) addTop("papers", -f.w * 0.15, 0.24);
      continue;
    }
    if (f.kind === "table") {
      if (rng() < 0.9) addTop("mug", 0.3, -0.3);
      if (rng() < (theme === "archive" ? 0.8 : 0.45)) addTop("papers", -0.3, -0.3);
      continue;
    }
    const mugLeft = rng() < 0.5;
    if (rng() < (theme === "cafe" ? 0.95 : 0.8)) addTop("mug", mugLeft ? -0.22 : 0.5, 0.24);
    if (rng() < (theme === "archive" ? 0.85 : 0.5)) addTop("papers", mugLeft ? 0.5 : -0.22, 0.24);
    if (f.kind === "desk" && theme !== "archive" && rng() < 0.35) addTop("plant", f.w / 2 - 0.3, -0.18);
  }

  // Ningún cuadro o cartel puede quedar tapado por un mueble.
  const artBlockers = level.furniture.filter((f) => f.elevation === undefined).map(furnitureBounds);
  level.wallArt = level.wallArt.filter((art) => {
    const footprint = wallArtFootprint(art);
    return !artBlockers.some((r) => rectsOverlap(r, footprint, 0.05));
  });

  // Rubble piles: 3-5 of them, each plugging a different portal. They never
  // disconnect the circuit (every sector keeps a second exit) and the player
  // can always reach them to clear the way.
  {
    const wanted = 3 + Math.floor(rng() * 3);
    // En la torre, además, ninguna sala puede quedar tapiada del todo.
    const sealed = plan ? inspectNavigation(level).unsafeFires.length : 0;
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
      if (!check.stairsReachable || plan && check.unsafeFires.length > sealed) level.debris.pop();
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
  // Los cuadros y carteles nunca deben quedar junto a un extintor.
  level.wallArt = level.wallArt.filter((art) =>
    !artNearStation(art.x, art.z, art.w / 2, (art.orientation ?? 0) === 0 || (art.orientation ?? 0) === 2));
  level.windows = placeWindows(level);
  return level;
}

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
  // Los tipos de extintor y sus salas quedan fijados en createLayout mediante
  // el reparto semialeatorio; no se recolocan según los fuegos.
  return level;
}