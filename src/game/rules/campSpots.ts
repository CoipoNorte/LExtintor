import type { Food } from "../arcade/kitchens";
import type { Body as SeatBody } from "../actors/seating";
import * as THREE from "three";
import type { ArcadeId } from "../arcade";
import type { Haul } from "../furniture/landFurniture";
import type { AudioEngine } from "../audio/audio";
import type { Builder } from "../render/builder";
import type { FxLayer } from "../render/fx";
import type { HeroKind } from "../actors/hero";
import type { FurnitureDef, LevelDef } from "../world/levelTypes";
import type { ParticlePool } from "../render/particles";
import type { NavPoint } from "../world/navgrid";

// Dónde se puede hacer algo al aire libre, qué necesita del mundo y qué enseña en pantalla.
export type CampSpotKind = "fire" | "grill" | "archery" | "fishing" | "sit" | "tower" | "canoe" | "tent" | "arcade" | "gallery" | "race" | "birds" | "bees" | "picnic" | "paddles" | "clouds" | "altar";

/** Botón con dibujo de un minijuego. `at` es su sitio en la cruz; `rest`, lo que le falta para recargarse (0 a 1). */
export interface PadButtonHud {
  id: string; label: string; at: "n" | "s" | "w" | "e" | /** Uno por pulgar, en las dos esquinas. */ "l" | "r"; on?: boolean; rest?: number; count?: number;
  icon: "left" | "right" | "up" | "down" | "jump" | "cover" | "scope" | "balloon" | "cry" | "roll" | "drift" | "box" | "boost" | "foam" | "oil" | "hand" | "knife" | "spray" | "flame" | "hammer" | "tub" | "oar" | "spool" | "fist" | "saber" | "siren";
  /** Se puede mantener: avisa al apretar y al soltar. */
  hold?: boolean;
  /** Tecla que se enseña cuando no se juega con los dedos. */
  key?: string;
}

export interface ActivityHud {
  kind: CampSpotKind;
  /** Con false solo hay un comentario de quien acompaña: se sigue jugando. */
  active: boolean;
  view: "world" | "bow" | "binoculars" | "scope";
  /** Pantalla apaisada: de pie se ve chica y conviene girar el teléfono. */
  wide?: boolean;
  /** La pantalla hace de joystick: se arrastra para moverse. */
  stick?: boolean;
  /** Media pantalla para cada pulgar: la izquierda mira, la derecha tensa y apunta. */
  split?: boolean;
  /** Andar con el pulgar izquierdo y mirar con el derecho; con ratón, se mira moviéndolo. */
  dual?: boolean;
  /** Palanca a la izquierda y puntería a la derecha, con la vista quieta. */
  twin?: boolean;
  /** Reparto de los dedos: palanca y acción, o deslizar por pasos. */
  hands?: "stick" | "swipe";
  /** Con ratón, el puntero manda sin pulsar. */
  hover?: boolean;
  /** De 0 a 1: gotas en los bordes de la pantalla. */
  wet?: number;
  /** Flechas en pantalla: solo de lado o en cruz. */
  dirs?: "x" | "xy" | null;
  /** Botones de acción con icono, bajo el pulgar derecho. */
  pad?: PadButtonHud[] | null;
  /** Pedidos en espera: lo que llevan y cuánto les queda, de 0 a 1. */
  orders?: Array<{ name: string; foods: Food[]; left: number }>;
  /** Escalera de medallas del minijuego. */
  ladder?: { now: number; best: number | null; got: number; steps: number[]; next: string | null } | null;
  /** De 0 a 1: barro pegado a la pantalla. */
  mud?: number;
  /** Otros botones de la partida. */
  extras?: Array<{ id: string; label: string }> | null;
  /** Qué hacer ahora, en pocas palabras. */
  hint: string | null;
  /** Texto del botón de acción, o null si basta con tocar la pantalla. */
  action: string | null;
  /** Texto del botón de salida, o null si no se puede salir todavía. */
  leave: string | null;
  result: { text: string; tone: "good" | "soft" } | null;
  /** Alguien comenta algo sin parar la escena. */
  caption: { name: string; text: string; revealed: number } | null;
  arrows: { left: number; total: number; score: number } | null;
  /** Punto de mira, de 0 a 1 en cada eje de la pantalla. */
  aim: { x: number; y: number } | null;
  /** Marcador de los minijuegos: puesto, metros, puntos… */
  stats?: Array<{ label: string; value: string }> | null;
  /** Barra de 0 a 1; `from`–`to` es la zona buena, si la hay. */
  meter?: { value: number; from: number; to: number; label?: string } | null;
  /** Filas de botones para elegir antes de jugar. */
  choices?: Array<{ label: string; items: Array<{ id: string; label: string; on: boolean; off?: boolean; /** Título bajo el que va, y una línea pequeña. */ group?: string; note?: string }> }> | null;
}

export interface Body { x: number; z: number; y?: number; facing: number }
export interface CampHost {
  level: LevelDef;
  builder: Builder;
  mobile: boolean;
  world: THREE.Group;
  scene: THREE.Scene;
  audio: AudioEngine;
  fx: FxLayer;
  water: ParticlePool;
  puffs: ParticlePool;
  embers: ParticlePool;
  confetti: ParticlePool;
  cameraDir: THREE.Vector3;
  player: { x: number; z: number; facing: number };
  heroKind: () => HeroKind;
  heroName: () => string;
  /** Quien acompaña, si lo hay. */
  pal: () => (Body & { name: string }) | null;
  blocked: (x: number, z: number, r: number) => boolean;
  /** Los demás vecinos: nadie se sienta encima. */
  bodies?: () => readonly SeatBody[];
  /** Con quién se puede charlar sin levantarse, y hacerlo. */
  neighbour?: () => { name: string; talk: () => void } | null;
  fade: () => void;
  ripple: (x: number, z: number, size: number) => void;
  buildTreat: (group: THREE.Group) => void;
  /** Chalecos salvavidas para quien sube a la canoa. */
  vests: (on: boolean) => void;
  speak: (ch: string, voice: number) => void;
  /** Conversación con el guardabosques de esa torre. */
  talkRanger: (towerId: string, text: string, options: Array<{ id: string; label: string }>) => void;
  ask: (text: string, options: Array<{ id: string; label: string }>) => void;
  closeTalk: () => void;
  rangerLine: (towerId: string) => string;
  /** Camino andando hasta un punto, o null si no se puede llegar. */
  route: (from: NavPoint, to: NavPoint) => NavPoint[] | null;
  footstep: (x: number, z: number, volume: number) => void;
  /** Personajes del mapa que se pueden reconocer con los binoculares. */
  people: () => Array<{ x: number; z: number; name: string }>;
  /** `sleep`: directo a la cama. */
  enterTent: (tent: FurnitureDef, sleep?: boolean) => void;
  isNight: () => boolean;
  /** Abre un minijuego con escenario propio. */
  arcade?: (id: ArcadeId) => void;
  /** Un vecino se une cuando se va sin compañía; null lo devuelve a lo suyo. */
  invite?: (name: string | null) => void;
  /** Lo guardado del sendero. */
  trail?: { statues: () => ReadonlySet<number>; best: (id: string) => number | undefined; keep: (id: string, value: number) => boolean };
  tell: (name: string, text: string) => void;
  /** Lo que se ha dejado en cada mantel. */
  feast?: { on: (item: FurnitureDef) => readonly Haul[]; clear: (item: FurnitureDef) => void };
}

export interface CampSpot { kind: CampSpotKind; x: number; z: number; reach: number; item: FurnitureDef }
export interface CampPose { eating: boolean; cheer: boolean; sit: boolean; hidden: boolean; walk: number; /** Las dos patas delante, sujetando algo. */ hold: boolean; /** Tumbado boca arriba. */ lie?: boolean }

export function campSpots(level: LevelDef): CampSpot[] {
  const spots: CampSpot[] = [];
  for (const item of level.furniture) {
    const front = (k: number) => ({ x: item.x + Math.sin(item.rot) * k, z: item.z + Math.cos(item.rot) * k });
    if (item.kind === "campfire") spots.push({ kind: "fire", x: item.x, z: item.z, reach: 1.7, item });
    else if (item.kind === "grill") spots.push({ kind: "grill", x: item.x, z: item.z, reach: 1.55, item });
    else if (item.kind === "target") spots.push({ kind: "archery", ...front(1.2), reach: 1.8, item });
    else if (item.kind === "picnic") { spots.push({ kind: "sit", x: item.x, z: item.z, reach: 1.6, item }, { kind: "picnic", x: item.x, z: item.z, reach: 1.6, item }); }
    else if (item.kind === "log" && !level.furniture.some((f) => f.variant === 4 && f.kind === "tent" && Math.hypot(f.x - item.x, f.z - item.z) < 3.4)) spots.push({ kind: "sit", x: item.x, z: item.z, reach: item.w / 2 + 0.35, item });
    else if (item.kind === "fishing") spots.push({ kind: "fishing", x: item.x, z: item.z, reach: 1.25, item });
    else if (item.kind === "canoe") spots.push({ kind: "canoe", x: item.x, z: item.z, reach: 1.75, item });
    else if (item.kind === "gallery") spots.push({ kind: "gallery", ...front(0.9), reach: 1.6, item });
    else if (item.kind === "snailtrack") spots.push({ kind: "race", x: item.x, z: item.z, reach: 2, item });
    else if (item.kind === "birdhouse") spots.push({ kind: "birds", x: item.x, z: item.z, reach: 1.5, item });
    else if (item.kind === "hive") spots.push({ kind: "bees", x: item.x, z: item.z, reach: 1.7, item });
    else if (item.kind === "blanket") spots.push({ kind: "picnic", x: item.x, z: item.z, reach: 1.6, item });
    else if (item.kind === "court") spots.push({ kind: "paddles", x: item.x, z: item.z, reach: 2.9, item });
    else if (item.kind === "quilt") spots.push({ kind: "clouds", x: item.x, z: item.z, reach: 1.6, item });
    else if (item.kind === "altar") spots.push({ kind: "altar", ...front(0.9), reach: 1.5, item });
    else if (item.kind === "tower") spots.push({ kind: "tower", ...front(item.d / 2 + 0.5), reach: 1.05, item });
    else if (item.kind === "lodge") spots.push({ kind: "tent", ...front(item.d / 2 + 0.3), reach: 1.3, item });
    else if (item.kind === "tent" && item.variant !== 4) spots.push({ kind: "tent", ...front(item.d / 2), reach: 1.45, item });
  }
  return spots;
}
