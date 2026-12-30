import type { FloraSign, RainGarden } from "./nativeFlora";
import type { ArcadeId } from "../arcade";
import type { Rect } from "./geometry";
import type { ExtinguisherType, FireType } from "../rules/extinguishers";
import type { ScenarioId } from "./scenarios";
import type { Relief } from "../look/relief";
import type { WildMap } from "./wildPlaces";
import type { StreamDef } from "./waterways";

/** De qué está hecho un nivel: muebles, salas, muros y puertas. */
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
