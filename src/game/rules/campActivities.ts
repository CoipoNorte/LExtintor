import type { Food } from "../arcade/kitchens";
import { type Body as SeatBody, freeSeats, isFree } from "../actors/seating";
import { inMeadow } from "../world/campLands";
import { CANOE } from "../dialogue/interactText";
import * as THREE from "three";
import { biteHold, carry, grasp, type Holder } from "../actors/grip";
import type { ArcadeId } from "../arcade";
import { home, HOME_MAIN } from "./home";
import { lodgeName } from "../world/lodgeLevel";
import { bowMeter, isCrisp, ringScore } from "../arcade/archery";
import { spyRays, type Spy } from "../render/seeThrough";
import { CATCHES, drawCatch, kilos, loadCatches, storeCatches, type Haulage } from "./catch";
import type { Haul } from "../furniture/landFurniture";
import { LAND_GUESTS } from "../dialogue/landLines";
import type { AudioEngine } from "../audio/audio";
import type { Builder } from "../render/builder";
import { buildFurniture, TOWER_PLATFORM_Y } from "../furniture/furniture";
import type { FxLayer } from "../render/fx";
import type { HeroKind } from "../actors/hero";
import type { FurnitureDef, LevelDef } from "../world/level";
import type { ParticlePool } from "../render/particles";
import type { NavPoint } from "../world/navgrid";
import { ARCHERY_RANGE } from "../world/scenarioLevel";
import { RIVER_LENGTH, riverAt, riverNear } from "../world/river";
import { CAMP_NIGHT_ASK, CARE_LINES, OLMO_SIGHT, PAL_LINES, SIGHTS, WATCH_LINES } from "../dialogue/campLines";
import { SCENE_NAMES } from "../dialogue/moreLines";
import { PAL_VOICES } from "../dialogue/natureLines";
import { actPlaces, AltarLook, CloudWatch, Picnic, type Act, type ActKit } from "./trailActs";
import { DERBY_LINES, GUEST_NAMES } from "../dialogue/trailLines";

/**
 * Ratos libres del Forestal: asar en la fogata, pescar, tirar con arco,
 * sentarse, subir a los miradores, navegar en canoa y acampar.
 * Este módulo lleva la lógica y sus objetos; el motor le presta el mundo.
 */
export type CampSpotKind = "fire" | "grill" | "archery" | "fishing" | "sit" | "tower" | "canoe" | "tent" | "arcade" | "gallery" | "race" | "birds" | "bees" | "picnic" | "paddles" | "clouds" | "altar";
type Phase = "climb" | "perch" | "watch" | "descend" | "sail" | "roast" | "taste" | "bow" | "fish" | "sit" | "slide" | "walk" | "hop" | "act";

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

interface Body { x: number; z: number; y?: number; facing: number }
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
/** Un asiento: dónde se sienta, a qué altura y por dónde se sube y se baja. */
interface Seat { x: number; z: number; y: number; facing: number; foot: NavPoint; up?: boolean }
interface Walker { body: Body; path: NavPoint[]; facing: number; stride: number; stuck: number }
/** Segundos que arde una fogata sin que nadie la use. */
export const FIRE_LASTS = 60;
export interface CampPose { eating: boolean; cheer: boolean; sit: boolean; hidden: boolean; walk: number; /** Las dos patas delante, sujetando algo. */ hold: boolean; /** Tumbado boca arriba. */ lie?: boolean }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const TREAT: Record<HeroKind, { roast: string; the: string }> = {
  mouse: { roast: "queso", the: "El queso" },
  rabbit: { roast: "zanahoria", the: "La zanahoria" },
  fox: { roast: "malvavisco", the: "El malvavisco" },
};
const ARROWS = 5;
/** Lo que valen los globos que rondan la diana y soltar en lo verde. */
export const CAMP_BOW = { balloon: 6, gold: 12, crisp: 2, reach: 0.17 };
const BOW_GOOD = 30;
const BOW_GREAT = 55;
/** Margen, en segundos, para sacar la comida tras el «¡bum!» del humo. */
export const ROAST_WINDOW = 0.85;
/** Margen para tirar de la caña tras el chapoteo. */
export const BITE_WINDOW = 0.85;
/** Lo que bajan en la canoa al pasar bajo un puente. */
export const DUCK = 0.5;
export const roastResult = (heat: number, boom: number) => heat < boom ? "raw" as const : heat <= boom + ROAST_WINDOW ? "perfect" as const : "burnt" as const;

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

export class CampLife {
  readonly spots: CampSpot[];
  /** Altura del personaje sobre el suelo (torres, bancos y canoa). */
  lift = 0;
  /** Cámara propia de las vistas en primera persona. */
  readonly eye = new THREE.PerspectiveCamera(38, 1, 0.12, 240);
  /** Fogatas encendidas y lo que les queda si nadie las atiende. */
  private lit = new Map<string, number>();
  /** A quién le toca andar o saltar al asiento, y qué viene después. */
  private walkers: Walker[] = [];
  private after: (() => void) | null = null;
  private seats: { me: Seat; pal: Seat; all: Seat[] } | null = null;
  /** El mando tiene que volver al centro antes de pedir otro movimiento. */
  private steady = false;
  private glide: { x: number; z: number; y: number } | null = null;
  /** Inclinación del palo de asar: arriba mientras se espera, abajo sobre el fuego. */
  private tilt = 0;
  private phase: Phase | null = null;
  private spot: CampSpot | null = null;
  private time = 0;
  private step = 0;
  private held = false;
  private pressed = false;
  private released = false;
  private drag = { x: 0, y: 0 };
  private back: Body | null = null;
  private palBack: Body | null = null;
  private props = new THREE.Group();
  private trash: Array<{ dispose: () => void }> = [];
  private result: ActivityHud["result"] = null;
  private caption: (NonNullable<ActivityHud["caption"]> & { acc: number; hold: number; voice: number }) | null = null;
  private joy = 0;
  private nibble = 0;
  // Asar.
  private heat = 0;
  private boom = 0;
  private boomed = false;
  private food: THREE.Group | null = null;
  private stick: THREE.Mesh | null = null;
  private tints: Array<{ material: THREE.MeshLambertMaterial; raw: THREE.Color }> = [];
  private smoke = 0;
  // Pescar.
  private cast: "throw" | "wait" | "bite" | "reel" | "rest" = "throw";
  /** Lo que ha picado y los tirones que faltan para sacarlo. */
  private hooked: Haulage | null = null;
  private tugs = 0;
  private readonly found = loadCatches();
  private biteAt = 0;
  private twitchAt = 0;
  private bobber: THREE.Mesh | null = null;
  private line: THREE.Line | null = null;
  // Arco.
  private aim = { x: 0, y: 0 };
  private sway = { x: 0, y: 0 };
  private draw = 0;
  private full = 0;
  private combo = 0;
  private balloons: Array<{ mesh: THREE.Group; seed: number; gold: boolean; gone: number; at: THREE.Vector3 }> = [];
  private arrowsLeft = 0;
  private score = 0;
  private bow: THREE.Group | null = null;
  private arrow: THREE.Group | null = null;
  private flight: { mesh: THREE.Group; from: THREE.Vector3; to: THREE.Vector3; t: number; points: number; crisp: boolean; balloon: number } | null = null;
  // Mirador.
  private yaw = 0;
  private pitch = 0;
  private zoom = false;
  private seen = "";
  private gaze = { id: "", time: 0 };
  // Canoa.
  private boat: THREE.Group | null = null;
  private paddle: THREE.Mesh | null = null;
  private route = { from: 0, to: 0 };
  /** Cuánto se agachan al pasar bajo un puente, de 0 a 1. */
  private duck = 0;
  private sailTime = 1;
  private lines = new Map<string, number>();

  constructor(private host: CampHost) {
    this.spots = campSpots(host.level);
    host.world.add(this.props);
  }

  get active() { return this.phase !== null; }
  get firstPerson() { return this.phase === "bow" || this.phase === "watch" || this.phase === "act" && !!this.act?.firstPerson; }
  private act: Act | null = null;
  private derby: { left: number; me: number; them: number; next: number; over: boolean } | null = null;
  /** Mientras se charla en la torre, el diálogo manda. */
  get perched() { return this.phase === "perch"; }
  /** Ya en el asiento, o corriéndose al de al lado. */
  get seated() { return this.phase === "sit" || this.phase === "slide"; }
  private get ranger() { return SCENE_NAMES[this.spot?.item.id ?? ""] ?? "Guardabosques"; }

  /** Con el cuerpo ya animado: lo asado, a la boca entre las dos patas. */
  grip(rig: Holder) {
    if (this.phase === "act") { this.act?.grip?.(rig); return; }
    if (this.phase !== "taste" || !this.food?.visible || this.time < 0.15) return;
    const hold = biteHold(0.11, 0.07, 0.02);
    carry(rig, this.food, hold, 0.86 + Math.sin(this.time * 9) * 0.06, 0.35); grasp(rig, this.food, hold);
  }
  pose(): CampPose {
    if (this.phase === "act" && this.act) return { eating: false, cheer: false, sit: false, hidden: this.firstPerson, walk: 0, hold: false, ...this.act.pose() };
    return {
      eating: this.phase === "taste" && this.time < 1.3 || this.nibble > 0,
      cheer: this.joy > 0 && !(this.phase === "taste" && this.time < 1.3),
      hold: this.phase === "roast" || this.phase === "fish" && this.cast !== "rest",
      sit: this.phase === "sit" || this.phase === "slide" || this.phase === "sail",
      walk: this.phase === "walk" && this.walkers[0]?.path.length ? 0.72 : this.phase === "climb" || this.phase === "descend" ? 0.6 : 0,
      hidden: this.firstPerson,
    };
  }

  /** Cuánto se acerca la cámara: lo que se hace con las manos se mira más de cerca. */
  get closeness(): number {
    if (!this.phase) return 0;
    if (this.phase === "act") return this.act?.closeness ?? 0;
    return ["fire", "grill", "fishing"].includes(this.spot?.kind ?? "") ? 0.46 : this.spot?.kind === "canoe" ? 0.16 : 0.3;
  }

  /** Centro de la escena: entre quien juega y lo que tiene entre manos. */
  get focus(): NavPoint | null {
    if (this.phase === "act") return this.act?.focus ?? null;
    if (!this.phase || !this.spot || !["fire", "grill", "fishing", "sit"].includes(this.spot.kind)) return null;
    const { player } = this.host;
    const f = this.spot.kind === "fishing" ? this.forward() : { x: 0, z: 0 };
    return { x: (player.x + this.spot.x) / 2 + f.x * 0.7, z: (player.z + this.spot.z) / 2 + f.z * 0.7 };
  }

  /** Paso de quien acompaña mientras va a su sitio, de 0 a 1. */
  get palStride() { return this.phase === "walk" && this.walkers[1]?.path.length ? 0.72 : 0; }

  /** Lo que hace quien acompaña mientras tanto. */
  palPose(): "sit" | "cheer" | "dance" | "talk" | "work" | undefined {
    if (!this.phase) return undefined;
    if (this.phase === "act" && this.act) return this.act.palPose();
    // Sentado sigue sentado aunque hable.
    if (this.phase === "sit" || this.phase === "slide") return this.seats?.pal.y ? "sit" : undefined;
    if (this.caption && this.caption.name === this.host.pal()?.name && this.caption.revealed < this.caption.text.length) return "talk";
    if (this.joy > 0 && this.phase !== "sail") return "cheer";
    return this.phase === "sail" ? "sit" : undefined;
  }

  /** Sitios al alcance en los que se puede hacer algo, del más cercano al más lejano. */
  near(x: number, z: number): Array<{ spot: CampSpot; label: string }> {
    return this.spots.map((spot) => ({ spot, d: Math.hypot(spot.x - x, spot.z - z) / spot.reach }))
      .filter(({ d }) => d < 1).sort((a, b) => a.d - b.d).slice(0, 3)
      .map(({ spot }) => ({ spot, label: this.label(spot) }));
  }

  private label(spot: CampSpot): string {
    switch (spot.kind) {
      case "fire": return this.lit.has(spot.item.id) ? `Asar ${TREAT[this.host.heroKind()].roast}` : "Encender fogata";
      case "grill": return `Asar ${TREAT[this.host.heroKind()].roast}`;
      case "archery": return "Tirar con arco";
      case "fishing": return "Pescar";
      case "sit": return "Sentarse";
      case "tower": return "Subir a la torre";
      case "canoe": return inMeadow(spot.z) ? CANOE.race : CANOE.sail;
      case "tent": return spot.item.kind === "lodge" && spot.item.variant === HOME_MAIN ? home.fixed ? "Entrar a tu cabaña" : "Cabaña abandonada" : spot.item.kind === "lodge" ? `Entrar a la ${lodgeName(spot.item.variant).replace(/^./, (c) => c.toLowerCase())}` : spot.item.variant === 5 ? "Carpa de Flora" : "Carpa";
      case "gallery": return "Galería de arco";
      case "race": return "Carrera de caracoles";
      case "birds": return "Vuelo de pájaros";
      case "bees": return "Salto de abejas";
      case "picnic": return "Hacer un pícnic";
      case "paddles": return "Jugar al tenis";
      case "clouds": return "Mirar las nubes";
      case "altar": return "Ver las tallas";
      case "arcade": return "Jugar";
    }
  }

  // ------------------------------------------------------------------ entrada
  press(down: boolean) {
    if (down && !this.held) this.pressed = true;
    if (!down && this.held) this.released = true;
    this.held = down;
  }

  /** Suelta los controles sin que cuente como jugada (pausa, cambio de ventana). */
  drop() {
    this.held = this.pressed = this.released = false;
  }

  /** Arrastre en fracciones de la altura de la pantalla. */
  look(dx: number, dy: number) {
    this.drag.x += dx;
    this.drag.y += dy;
  }

  /** Se está mirando con los ojos del personaje y se puede girar la vista. */
  get gazing() { return this.firstPerson && (this.phase !== "act" || !!this.act?.gaze); }
  /** Qué se mira, para saber su control. */
  get gazeId(): "archery" | "tower" | "clouds" { return this.phase === "bow" ? "archery" : this.phase === "watch" ? "tower" : "clouds"; }
  /** Giro de la mirada en radianes (derecha y arriba): lo manda el giroscopio. */
  turnGaze(yaw: number, pitch: number) {
    if (!this.gazing) return;
    if (this.phase === "bow") return this.look(yaw / 2.1, -pitch / 2.1);
    const turn = this.phase === "act" ? this.act!.gaze! : (this.eye.fov * Math.PI) / 180;
    this.look(yaw / turn, -pitch / turn);
  }

  // ------------------------------------------------------------------ empezar
  start(spot: CampSpot) {
    const { host } = this;
    if (spot.kind === "fire" && !this.lit.has(spot.item.id)) {
      this.lit.set(spot.item.id, FIRE_LASTS);
      host.audio.sfx("spread", 0.3);
      for (let i = 0; i < 12; i++) host.embers.spawn(spot.x + rand(-0.2, 0.2), 0.3, spot.z + rand(-0.2, 0.2), rand(-0.6, 0.6), rand(0.8, 2), rand(-0.6, 0.6), 0.9, 0xffb347, 0.09, 0.02, 1);
      this.care("fire");
      return;
    }
    const game = ({ gallery: "bow", race: "snails", birds: "birds", bees: "bees", paddles: "tennis", canoe: inMeadow(spot.z) ? "canoe" : undefined } as Partial<Record<CampSpotKind, ArcadeId>>)[spot.kind];
    if (game) { host.arcade?.(game); return; }
    if (spot.kind === "tent" && (spot.item.kind === "lodge" || spot.item.variant === 5)) { host.enterTent(spot.item); return; }
    if ((inMeadow(spot.z) ? ["fishing", "picnic"] : ["picnic"]).includes(spot.kind)) {
      this.spot = spot;
      const pal = host.pal()?.name;
      // Fuera del Forestal no están los amigos de siempre: se invita a quien ande cerca.
      const folk = host.people(), friends = (inMeadow(spot.z) ? GUEST_NAMES : LAND_GUESTS).map((name) => folk.find((p) => p.name === name)).filter((p) => !!p);
      const guest = (friends.length ? friends : folk).sort((a, b) => Math.hypot(a.x - spot.x, a.z - spot.z) - Math.hypot(b.x - spot.x, b.z - spot.z))[0]?.name;
      this.guest = guest ?? null;
      if (spot.kind === "fishing") {
        host.ask("El agua está clarísima. ¿Con calma, o a ver quién saca más?", [{ id: "act-solo", label: "Pescar con calma" }, { id: "act-derby", label: `Competir con ${pal ?? guest}` }, { id: "close", label: "Ahora no" }]);
        return;
      }
      if (!pal) {
        host.ask("Mantel puesto y tetera caliente. ¿A solas o en compañía?", [{ id: "act-solo", label: "Un ratito a solas" }, ...(guest ? [{ id: "act-guest", label: `Invitar a ${guest}` }] : []), { id: "close", label: "Ahora no" }]);
        return;
      }
    }
    if (spot.kind === "tent") {
      this.spot = spot;
      host.ask(host.isNight() ? CAMP_NIGHT_ASK.night : CAMP_NIGHT_ASK.day, [{ id: "tent-enter", label: "Entrar a la carpa" }, { id: "camp-sleep", label: "Sí, acampar" }, { id: "close", label: "Ahora no" }]);
      return;
    }
    this.spot = spot;
    this.launch();
  }
  private guest: string | null = null;

  /** Empieza de verdad, ya elegido con quién. */
  private launch() {
    const { player } = this.host;
    const spot = this.spot!;
    this.begin();
    if (["picnic", "clouds", "altar"].includes(spot.kind)) { this.startAct(spot); return; }
    if (spot.kind === "fire" || spot.kind === "grill") this.startRoast();
    else if (spot.kind === "archery") this.startBow();
    else if (spot.kind === "fishing") this.startFishing();
    else if (spot.kind === "sit") this.startSit();
    else if (spot.kind === "canoe") this.startCanoe();
    else {
      this.set("climb");
      player.x = spot.item.x;
      player.z = spot.item.z + spot.item.d / 2 + 0.42;
      player.facing = Math.PI;
    }
  }

  private begin() {
    const { player, pal } = this.host;
    this.back = { x: player.x, z: player.z, facing: player.facing };
    const friend = pal();
    this.palBack = friend ? { x: friend.x, z: friend.z, facing: friend.facing } : null;
    this.result = null;
    this.caption = null;
    this.joy = 0;
    this.held = this.pressed = this.released = false;
    this.drag.x = this.drag.y = 0;
  }

  private set(phase: Phase) {
    this.phase = phase;
    this.time = 0;
  }

  /** Respuestas de las conversaciones propias. Devuelve true si la atendió. */
  choose(id: string): boolean {
    const { host } = this;
    if (id === "act-solo" || id === "act-guest" || id === "act-derby") {
      host.closeTalk();
      if (id !== "act-solo" && !host.pal()) host.invite?.(this.guest);
      this.derby = id === "act-derby" ? { left: DERBY_SECONDS, me: 0, them: 0, next: 5, over: false } : null;
      this.launch();
      return true;
    }
    if (id === "tent-enter" || id === "camp-sleep") {
      const { item } = this.spot!;
      this.spot = null;
      host.closeTalk();
      host.enterTent(item, id === "camp-sleep");
    } else if (id === "tower-watch") {
      host.closeTalk();
      this.startWatch();
    } else if (id === "tower-talk") {
      host.talkRanger(this.spot!.item.id, host.rangerLine(this.spot!.item.id), [{ id: "tower-talk", label: "Cuéntame más" }, { id: "tower-watch", label: "Binoculares" }, { id: "tower-down", label: "Bajar" }]);
    } else if (id === "tower-down") {
      host.closeTalk();
      host.fade();
      this.set("descend");
    } else return false;
    return true;
  }

  private rangerMenu(first: boolean) {
    this.host.talkRanger(this.spot!.item.id, first
      ? "¡Bienvenido al mirador! Desde aquí se ve antes el humo que el fuego. ¿Quieres echar un vistazo?"
      : pick(WATCH_LINES.after), [{ id: "tower-watch", label: "Binoculares" }, { id: "tower-talk", label: "Hablar" }, { id: "tower-down", label: "Bajar" }]);
  }

  /** Deja la actividad. En la torre, soltar los binoculares vuelve a la charla. */
  leave() {
    if (this.phase === "act") this.finish();
    else if (this.phase === "watch") {
      this.host.fade();
      this.standOnTower();
      this.set("perch");
      this.rangerMenu(false);
    } else if (this.phase === "sail") this.time = this.sailTime;
    else if (this.phase && ["walk", "sit"].includes(this.phase) && this.seats) this.standUp();
    else if (this.phase && ["roast", "taste", "bow", "fish", "walk"].includes(this.phase)) {
      const fire = (this.phase === "roast" || this.phase === "taste") && this.spot?.kind === "fire" ? this.spot : null;
      this.finish();
      if (fire) this.putOut(fire);
    }
  }

  /** Vuelve al suelo y a la vida normal. */
  finish(at?: { x: number; z: number }) {
    const { player, pal } = this.host;
    if (this.act?.pose().lie) { const { item } = this.spot!; at = this.beside(item.x, item.z, 1.7, 0); player.facing = 0; }
    this.act = null;
    this.derby = null;
    if (this.firstPerson) this.host.fade();
    // Lo que se hace a pie termina donde se está; solo se vuelve si no hay hueco.
    const stay = !at && !this.firstPerson && this.lift === 0 && !this.host.blocked(player.x, player.z, 0.3);
    const home = at ?? (stay ? null : this.back);
    if (home) { player.x = home.x; player.z = home.z; }
    if (this.back && !at && !stay) player.facing = this.back.facing;
    const friend = pal();
    if (friend) {
      const settled = stay && !this.host.blocked(friend.x, friend.z, 0.3);
      const spot = settled ? null : at ? this.beside(at.x, at.z, 0.9) : this.palBack;
      if (spot) { friend.x = spot.x; friend.z = spot.z; }
      friend.y = 0;
    }
    this.lift = 0;
    this.host.vests(false);
    this.phase = null;
    this.spot = null;
    this.back = this.palBack = null;
    this.walkers = [];
    this.after = null;
    this.seats = null;
    this.result = null;
    this.caption = null;
    this.joy = 0;
    this.nibble = 0;
    this.clearProps();
    this.host.invite?.(null);
  }

  /** Tocar el comentario lo completa; otro toque lo quita. Nunca cuenta como jugada. */
  skipCaption() {
    if (!this.caption) return;
    if (this.caption.revealed < this.caption.text.length) this.caption.revealed = this.caption.text.length;
    else this.caption = null;
  }

  /** Lo que se oye arder desde donde está el jugador, de 0 a 1. */
  get crackle(): number {
    const { player } = this.host;
    let level = this.spot?.kind === "grill" && this.phase === "roast" ? 0.4 : 0;
    for (const spot of this.spots) {
      if (!this.lit.has(spot.item.id)) continue;
      const near = Math.hypot(player.x - spot.x, player.z - spot.z);
      if (near < 4) level = Math.max(level, (1 - near / 4) ** 1.2 * 0.8);
    }
    return level;
  }

  /** Al irse, la fogata se apaga con agua: nunca se deja sola. */
  private putOut(spot: CampSpot) {
    const { host } = this;
    if (!this.lit.delete(spot.item.id)) return;
    host.audio.sfx("splash", 0.6);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      host.water.spawn(spot.x + Math.cos(a) * 0.35, 0.7, spot.z + Math.sin(a) * 0.35, Math.cos(a) * -0.5, 0.6, Math.sin(a) * -0.5, 0.5, 0xbfe8f5, 0.12, 0.05, 6);
      host.puffs.spawn(spot.x, 0.3, spot.z, rand(-0.4, 0.4), rand(0.7, 1.6), rand(-0.4, 0.4), rand(0.9, 1.5), 0xf3efe6, 0.24, 0.8, 0.4);
    }
    this.care("douse");
  }

  isLit(spot: CampSpot) { return spot.kind === "fire" && this.lit.has(spot.item.id); }
  /** Fogata encendida a la que llega el chorro. */
  litNear(x: number, z: number, facing: number): CampSpot | null {
    return this.spots.find((s) => {
      const d = Math.hypot(s.x - x, s.z - z);
      return this.isLit(s) && d < 3.1 && (d < 0.9 || ((s.x - x) * Math.sin(facing) + (s.z - z) * Math.cos(facing)) / d > 0.55);
    }) ?? null;
  }
  private damp = 0;
  /** Agua sobre la fogata: chisporrotea, echa vapor y se apaga. */
  wet(spot: CampSpot, dt: number) {
    if (!this.isLit(spot)) return;
    this.damp += dt;
    this.host.puffs.spawn(spot.x + rand(-0.2, 0.2), 0.35, spot.z + rand(-0.2, 0.2), rand(-0.3, 0.3), rand(0.8, 1.6), rand(-0.3, 0.3), rand(0.8, 1.4), 0xf3efe6, 0.2, 0.7, 0.4);
    if (this.damp < 0.9) return;
    this.damp = 0;
    this.putOut(spot);
  }

  /** Apaga las fogatas: antes de una oleada no queda ni una brasa. */
  douse() {
    this.lit.clear();
  }

  dispose() {
    this.clearProps();
    this.props.removeFromParent();
  }

  private clearProps() {
    this.props.clear();
    this.eye.clear();
    this.eye.removeFromParent();
    for (const item of this.trash) item.dispose();
    this.trash = [];
    this.balloons = [];
    this.hooked = null;
    this.tints = [];
    this.food = this.boat = this.bow = this.arrow = null;
    this.flight = null;
    this.stick = this.bobber = this.paddle = null;
    this.line = null;
  }

  // ------------------------------------------------------------------ utilería
  private mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, color: string, basic = false) {
    const material = basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);
    this.trash.push(geometry, material);
    parent.add(mesh);
    return mesh;
  }

  /** Une dos puntos con un cilindro. */
  private span(mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.scale.set(1, a.distanceTo(b), 1);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  }

  private treat(): THREE.Group {
    const group = new THREE.Group();
    this.host.buildTreat(group);
    group.traverse((o) => { if (o instanceof THREE.Mesh) this.trash.push(o.geometry, o.material as THREE.Material); });
    this.props.add(group);
    return group;
  }

  /** Sitio libre a esa distancia, el más cercano a donde ya está el personaje. */
  private beside(x: number, z: number, distance: number, prefer = Math.atan2(this.host.player.x - x, this.host.player.z - z)) {
    for (let i = 0; i < 16; i++) {
      const a = prefer + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 8);
      const at = { x: x + Math.sin(a) * distance, z: z + Math.cos(a) * distance };
      if (!this.host.blocked(at.x, at.z, 0.3)) return at;
    }
    return { x, z };
  }

  private placePal(x: number, z: number, facing: number, y = 0) {
    const friend = this.host.pal();
    if (!friend) return;
    friend.x = x;
    friend.z = z;
    friend.y = y;
    friend.facing = facing;
  }

  /** Quien acompaña comenta la jugada; sin compañía, silencio. */
  private say(topic: keyof typeof PAL_LINES) {
    const friend = this.host.pal();
    if (friend) this.comment(friend.name, this.next(`${friend.name}-${topic}`, (PAL_VOICES[friend.name] ?? PAL_LINES)[topic]), 1);
  }

  /** Repaso de seguridad: lo dice quien acompaña o, a solas, el propio personaje. */
  private care(topic: keyof typeof CARE_LINES) {
    if (this.host.pal()) this.say(topic);
    else this.comment(this.host.heroName(), this.next(`care-${topic}`, CARE_LINES[topic]), 1);
  }

  private next(key: string, list: readonly string[]) {
    const turn = this.lines.get(key) ?? Math.floor(Math.random() * list.length);
    this.lines.set(key, turn + 1);
    return list[turn % list.length];
  }

  comment(name: string, text: string, voice = 1) {
    this.caption = { name, text, revealed: 0, acc: 0, hold: 2.6 + text.length * 0.025, voice };
  }

  private celebrate(text: string, topic: keyof typeof PAL_LINES) {
    this.result = { text, tone: "good" };
    this.joy = 2.2;
    this.host.audio.sfx("cheese");
    navigator.vibrate?.([14, 30, 14]);
    const { player } = this.host;
    for (let i = 0; i < 22; i++) {
      this.host.confetti.spawn(player.x, this.lift + 1.1, player.z, rand(-1.8, 1.8), rand(1.4, 3), rand(-1.8, 1.8), rand(0.8, 1.3), pick([0xffd84d, 0xff9a5c, 0x8fd694, 0x8fd3e8]), 0.1, 0.05, 1);
    }
    this.say(topic);
  }

  // ------------------------------------------------------------------ bucle
  /** Lo que sigue vivo aunque no se esté haciendo nada: fogatas y comentarios. */
  ambient(dt: number, time: number) {
    const { host } = this;
    for (const spot of this.spots) {
      const left = this.lit.get(spot.item.id);
      if (left === undefined) continue;
      // Sin nadie que la atienda, la leña se consume en un minuto.
      const tended = this.phase !== null && this.spot === spot;
      const rest = tended ? FIRE_LASTS : left - dt;
      this.lit.set(spot.item.id, rest);
      if (rest <= 0) {
        this.lit.delete(spot.item.id);
        for (let i = 0; i < 9; i++) host.puffs.spawn(spot.x + rand(-0.15, 0.15), 0.3, spot.z + rand(-0.15, 0.15), rand(-0.15, 0.15), rand(0.5, 1), rand(-0.15, 0.15), rand(1, 1.8), 0xb9b2a6, 0.16, 0.6, 0.4);
        continue;
      }
      const s = (0.3 + 0.7 * Math.min(1, rest / 14)) * 0.62 + Math.sin(time * 5 + spot.x) * 0.04;
      host.fx.flame(spot.x, 0.16, spot.z, 0.8 * s, 1.25 * s, 0.31, 0.8);
      host.fx.flame(spot.x + 0.13, 0.12, spot.z - 0.13, 0.5 * s, 0.8 * s, 0.77, 0.7);
      host.fx.glow(spot.x, 0.06, spot.z, host.isNight() ? 6.4 : 3.2, 0.36 + Math.sin(time * 9) * 0.04, true);
      if (Math.random() < dt * 5) host.embers.spawn(spot.x + rand(-0.2, 0.2), 0.4, spot.z + rand(-0.2, 0.2), rand(-0.3, 0.3), rand(0.7, 1.5), rand(-0.3, 0.3), rand(0.6, 1.2), 0xffa347, 0.07, 0.02, 1);
    }
    if (this.spot?.kind === "grill" && this.phase === "roast") host.fx.glow(this.spot.x, 0.95, this.spot.z, 1.5, 0.42 + Math.sin(time * 8) * 0.06);
    const c = this.caption;
    if (!c) return;
    c.acc += dt;
    while (c.revealed < c.text.length && c.acc >= 0.034) {
      c.acc -= 0.034;
      const ch = c.text[c.revealed++];
      if (ch !== " ") host.speak(ch, c.voice);
      if (/[.,!?;:]/.test(ch)) c.acc -= 0.1;
    }
    if (c.revealed >= c.text.length && (c.hold -= dt) <= 0) this.caption = null;
  }

  update(dt: number, move: { x: number; y: number }) {
    if (!this.phase) return;
    this.time += dt;
    this.step = dt;
    this.joy = Math.max(0, this.joy - dt);
    this.nibble = Math.max(0, this.nibble - dt);
    if (this.phase !== "watch") this.actionTap = false;
    switch (this.phase) {
      case "climb": this.climb(1); break;
      case "descend": this.climb(-1); break;
      case "roast": case "taste": this.roast(dt); break;
      case "bow": this.shoot(dt, move); break;
      case "fish": this.fish(dt); break;
      case "sit":
        if (Math.hypot(move.x, move.y) < 0.25) this.steady = true;
        if (this.time > 0.6 && this.pressed) {
          const mate = this.host.neighbour?.();
          // El toque que abre la charla no debe quedar pulsado al volver.
          if (mate) { this.held = this.pressed = false; mate.talk(); } else this.standUp();
          break;
        }
        if (this.time > 0.25 && this.steady && Math.hypot(move.x, move.y) > 0.45) { this.steer(move); break; }
        if (this.time > 3 && Math.floor(this.time / 11) !== Math.floor((this.time - dt) / 11)) { if (Math.random() < 0.45) this.nibble = 1.4; else this.say("sit"); }
        break;
      case "walk":
        if (this.time > 0.35 && !this.seats?.me.up && Math.hypot(move.x, move.y) > 0.6) { this.finish(); break; }
        this.walk(dt);
        break;
      case "slide": this.slide(); break;
      case "hop": this.hop(dt); break;
      case "act": this.act?.update(dt, { pressed: this.pressed, held: this.held, drag: this.drag, move }); if (this.act) this.lift = this.act.lift; break;
      case "watch": this.watch(dt, move); break;
      case "sail": this.sail(dt); break;
    }
    this.pressed = this.released = false;
    this.drag.x = this.drag.y = 0;
  }

  // ------------------------------------------------------------------ recreo
  private startAct(spot: CampSpot) {
    const { host } = this;
    // En una mesa se come sentado en el banco: cada quien en su lado.
    const seats = spot.item.kind === "picnic" ? this.seatsOf(spot.item) : [];
    const far = (seat: Seat) => Math.hypot(seat.foot.x - host.player.x, seat.foot.z - host.player.z);
    const mine = [...seats].sort((a, b) => far(a) - far(b))[0];
    const theirs = mine && [...seats].sort((a, b) => Math.hypot(b.x - mine.x, b.z - mine.z) - Math.hypot(a.x - mine.x, a.z - mine.z))[0];
    const { me, pal } = mine ? { me: { ...mine.foot, facing: mine.facing }, pal: { ...theirs.foot, facing: theirs.facing } } : actPlaces(spot.item);
    const kit: ActKit = {
      host, eye: this.eye, props: this.props,
      mesh: (parent, geometry, color, basic) => this.mesh(parent, geometry, color, basic),
      pal: (text) => { const friend = host.pal(); if (friend) this.comment(friend.name, text); },
      me: (text) => this.comment(host.heroName(), text),
      talking: () => !!this.caption,
      cheer: (text) => { this.result = { text, tone: "good" }; host.audio.sfx("cheese"); },
      note: (text, good = true) => { this.result = text ? { text, tone: good ? "good" : "soft" } : null; },
      close: () => { this.finish(); this.joy = 2; },
    };
    this.walkTo(me, pal, () => {
      const Scene = { picnic: Picnic, clouds: CloudWatch, altar: AltarLook }[spot.kind as "picnic"];
      if (this.firstPerson || spot.kind === "altar") host.fade();
      this.act = new Scene(kit, spot.item);
      this.lift = this.act.lift;
      const friend = host.pal();
      if (friend) friend.y = this.act.lift;
      if (mine) {
        host.fade();
        Object.assign(host.player, { x: mine.x, z: mine.z, facing: mine.facing });
        if (friend) Object.assign(friend, { x: theirs.x, z: theirs.z, facing: theirs.facing });
      }
      this.set("act");
    });
  }

  /** Competencia de pesca: un minuto y gana quien saque más peso. */
  private race(dt: number) {
    const { derby, host } = this;
    if (!derby) return;
    if (derby.over) { if (this.time > 1 && this.pressed) this.finish(); return; }
    derby.left = Math.max(0, derby.left - dt);
    const friend = host.pal();
    if ((derby.next -= dt) <= 0 && derby.left > 0) {
      derby.next = rand(6.5, 11.5);
      derby.them += drawCatch().kg;
      if (friend) { this.splash(friend.x + this.forward().x * 1.6, friend.z + this.forward().z * 1.6, 14); host.audio.sfx("splash", 0.4); }
    }
    if (derby.left > 0) return;
    derby.over = true;
    this.cast = "rest";
    this.time = 0;
    const [me, them] = [Math.round(derby.me * 10), Math.round(derby.them * 10)];
    const kind = me > them ? "win" : me < them ? "lose" : "tie";
    if (me) host.trail?.keep("derby", me / 10);
    this.result = { text: `${kilos(derby.me)} contra ${kilos(derby.them)}. ${kind === "win" ? "¡Ganas la competencia!" : kind === "lose" ? `Gana ${friend?.name ?? "el río"}.` : "¡Empate!"}`, tone: kind === "lose" ? "soft" : "good" };
    host.audio.sfx(kind === "win" ? "clear" : "rescue", 0.7);
    if (kind === "win") this.joy = 3;
    if (friend) this.comment(friend.name, this.next(`derby-${kind}`, DERBY_LINES[kind]));
  }

  // ------------------------------------------------------------------ torre
  private standOnTower() {
    const { item } = this.spot!;
    this.lift = TOWER_PLATFORM_Y;
    this.host.player.x = item.x - 0.5;
    this.host.player.z = item.z + 0.45;
  }

  private climb(dir: 1 | -1) {
    const { player, audio, blocked } = this.host;
    const { item } = this.spot!;
    const total = 1.5;
    const k = clamp(this.time / total, 0, 1);
    const up = dir > 0 ? k : 1 - k;
    this.lift = TOWER_PLATFORM_Y * Math.min(1, up * 1.12);
    player.facing = Math.PI;
    player.x = item.x;
    player.z = item.z + item.d / 2 + 0.42 - (up > 0.9 ? (up - 0.9) * 6 : 0);
    if (Math.floor(k * 7) !== Math.floor(((this.time - this.step) / total) * 7)) audio.footstep("wood", 0.8);
    if (k < 1) return;
    if (dir > 0) {
      this.standOnTower();
      this.set("perch");
      this.rangerMenu(true);
    } else {
      const foot = { x: item.x, z: item.z + item.d / 2 + 0.62 };
      this.finish(blocked(foot.x, foot.z, 0.3) ? this.beside(item.x, item.z, 1.9, 0) : foot);
    }
  }

  private startWatch() {
    const { item } = this.spot!;
    this.host.fade();
    this.set("watch");
    this.yaw = Math.atan2(-item.x, -item.z);
    this.pitch = -0.16;
    this.zoom = false;
    this.seen = "";
    this.gaze = { id: "", time: 0 };
    this.result = null;
    this.comment(this.ranger, pick(WATCH_LINES.start), 0.92);
  }

  private watch(dt: number, move: { x: number; y: number }) {
    const { item } = this.spot!;
    const fov = this.zoom ? 15 : 30;
    this.eye.fov += (fov - this.eye.fov) * Math.min(1, dt * 8);
    const turn = (this.eye.fov * Math.PI) / 180;
    if (this.actionTap) this.zoom = !this.zoom;
    this.actionTap = false;
    this.yaw += -this.drag.x * turn - move.x * dt * turn * 0.9;
    this.pitch = clamp(this.pitch - this.drag.y * turn + move.y * dt * turn * 0.7, -0.62, 0.3);
    const eye = new THREE.Vector3(item.x, TOWER_PLATFORM_Y + 1.12, item.z);
    const dir = new THREE.Vector3(Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(this.yaw) * Math.cos(this.pitch));
    this.eye.position.copy(eye).addScaledVector(dir, 1.35);
    this.eye.lookAt(eye.addScaledVector(dir, 20));
    // Qué hay en el centro de la vista: el guardabosques lo reconoce.
    let best = { id: "", angle: this.zoom ? 0.05 : 0.075, text: "" };
    const consider = (id: string, x: number, y: number, z: number, text: () => string) => {
      const to = new THREE.Vector3(x, y, z).sub(this.eye.position);
      if (to.length() < 3) return;
      const angle = to.normalize().angleTo(dir);
      if (angle < best.angle) best = { id, angle, text: text() };
    };
    if (item.id === "forest-tower") consider("ventana", -4.4, 1.05, -6.4, () => this.next("olmo", OLMO_SIGHT));
    for (const [id, x, y, z, text] of SIGHTS) consider(id, x, y, z, () => text);
    for (const who of this.host.people()) consider(who.name, who.x, 0.6, who.z, () => `Mira, es ${who.name}. ${this.next("who", WATCH_LINES.people)}`);
    this.gaze = best.id === this.gaze.id ? { id: best.id, time: this.gaze.time + dt } : { id: best.id, time: 0 };
    const talking = this.caption && this.caption.revealed < this.caption.text.length;
    if (best.id && this.gaze.time > 0.35 && best.id !== this.seen && !talking) {
      this.seen = best.id;
      this.comment(this.ranger, best.text, 0.92);
    }
  }
  /** Con los binoculares puestos: los árboles cercanos que tapen lo que se mira no se dibujan. */
  get spy(): Spy | null {
    if (this.phase !== "watch") return null;
    const { x, y, z } = this.eye.position;
    return { from: { x, y, z }, rays: spyRays(this.yaw, this.pitch, (this.eye.fov * Math.PI) / 360), reach: this.zoom ? 34 : 24 };
  }
  private actionTap = false;
  /** Botón de acción explícito (no un simple arrastre). */
  tapAction() {
    this.actionTap = true;
    this.pressed = true;
  }

  // ------------------------------------------------------------------ asar
  private startRoast() {
    const { x, z, kind } = this.spot!;
    const front = Math.atan2(this.host.cameraDir.x, this.host.cameraDir.z);
    // En la parrilla, siempre por delante; en la fogata, de lado a la cámara.
    const { rot } = this.spot!.item;
    const at = this.beside(x, z, kind === "grill" ? 1.16 : 1.1, kind === "grill" ? rot : front + 1.95);
    const other = this.beside(x, z, 1.3, kind === "grill" ? rot + 1.1 : front - 1.95);
    this.walkTo({ ...at, facing: Math.atan2(x - at.x, z - at.z) }, { ...other, facing: Math.atan2(x - other.x, z - other.z) }, () => this.lightRoast(kind === "fire", front));
  }

  private lightRoast(fire: boolean, front: number) {
    const { x, z } = this.spot!;
    this.food = new THREE.Group();
    this.stick = this.mesh(this.props, new THREE.CylinderGeometry(0.014, 0.018, 1, 6), "#a8794f");
    this.newFood();
    if (fire) {
      // El cubo de agua, siempre a mano.
      const spot = this.beside(x, z, 0.95, front + 0.5);
      const bucket = this.mesh(this.props, new THREE.CylinderGeometry(0.13, 0.1, 0.22, 14), "#5f8fb0");
      bucket.position.set(spot.x, 0.12, spot.z);
      const water = this.mesh(bucket, new THREE.CylinderGeometry(0.115, 0.115, 0.01, 14), "#bfe8f5", true);
      water.position.y = 0.107;
    }
    this.care("roast");
  }

  private newFood() {
    const { host } = this;
    this.food?.removeFromParent();
    if (host.heroKind() === "fox") {
      this.food = new THREE.Group();
      this.mesh(this.food, new THREE.CapsuleGeometry(0.085, 0.06, 5, 14), "#fff8ee");
      this.props.add(this.food);
    } else {
      this.food = this.treat();
      this.food.scale.setScalar(0.62);
    }
    this.tints = [];
    this.food.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        const material = o.material as THREE.MeshLambertMaterial;
        this.tints.push({ material, raw: material.color.clone() });
      }
    });
    this.heat = 0;
    this.tilt = 1;
    this.boom = rand(1.9, 4.2);
    this.boomed = false;
    this.result = null;
    this.set("roast");
  }

  private roast(dt: number) {
    const { host } = this;
    const { x, z, kind } = this.spot!;
    const { player } = host;
    const top = kind === "grill" ? 1.05 : 0.8;
    if (this.phase === "taste") {
      const near = new THREE.Vector3(player.x + Math.sin(player.facing) * 0.3, 0.72, player.z + Math.cos(player.facing) * 0.3);
      if (this.food) {
        this.food.position.lerp(near, Math.min(1, dt * 9));
        this.food.visible = this.time < 1.25 || this.result?.tone !== "good";
      }
      if (this.stick) this.stick.visible = false;
      if (this.time > 1.2 && this.pressed) this.newFood();
      return;
    }
    if (!this.food || !this.stick) return;
    this.stick.visible = true;
    const cooking = this.held && this.time > 0.35;
    // Un palo de largo fijo que gira en las manos: baja al fuego y vuelve a subir.
    player.facing = turnTo(player.facing, Math.atan2(x - player.x, z - player.z), dt * 14);
    const fx = Math.sin(player.facing);
    const fz = Math.cos(player.facing);
    const hand = new THREE.Vector3(player.x + fx * 0.3, 0.5, player.z + fz * 0.3);
    const reach = Math.hypot(x - hand.x, z - hand.z);
    const down = Math.atan2(top - hand.y, reach);
    const long = Math.hypot(reach, top - hand.y);
    this.tilt += ((cooking ? 0 : 1) - this.tilt) * Math.min(1, dt * 9);
    const angle = down + this.tilt * 0.62 + (cooking ? 0 : Math.sin(this.time * 2) * 0.02);
    const tip = new THREE.Vector3(hand.x + fx * Math.cos(angle) * long, hand.y + Math.sin(angle) * long, hand.z + fz * Math.cos(angle) * long);
    this.food.position.copy(tip);
    this.food.rotation.y += dt * (cooking ? 1.6 : 0.4);
    const grip = new THREE.Vector3(hand.x - fx * Math.cos(angle) * 0.22, hand.y - Math.sin(angle) * 0.22, hand.z - fz * Math.cos(angle) * 0.22);
    this.span(this.stick, grip, tip);
    if (cooking) {
      this.heat += dt;
      this.smoke -= dt;
      if (this.smoke <= 0) {
        this.smoke = 0.3 - Math.min(0.16, (this.heat / this.boom) * 0.16);
        host.puffs.spawn(x + rand(-0.06, 0.06), top + 0.1, z + rand(-0.06, 0.06), rand(-0.1, 0.1), rand(0.6, 0.9), rand(-0.1, 0.1), 1.1, this.heat > this.boom + ROAST_WINDOW ? 0x3a322d : 0xd8d2c8, 0.09, 0.32, 0.5);
      }
      if (!this.boomed && this.heat >= this.boom) {
        this.boomed = true;
        host.audio.sfx("boom");
        navigator.vibrate?.(35);
        for (let i = 0; i < 20; i++) {
          const a = (i / 20) * Math.PI * 2;
          host.puffs.spawn(x, top + 0.12, z, Math.cos(a) * 1.5, rand(0.5, 1.7), Math.sin(a) * 1.5, rand(0.7, 1.1), i % 3 ? 0xfff3d6 : 0xffc96b, 0.24, 0.75, 0.9);
        }
      }
    }
    // Se dora poco a poco; si te pasas, carbón.
    const golden = clamp(this.heat / this.boom, 0, 1);
    const char = clamp((this.heat - this.boom - ROAST_WINDOW * 0.6) / 1.1, 0, 1);
    for (const { material, raw } of this.tints) material.color.copy(raw).lerp(GOLD, golden * 0.5).lerp(CHAR, char * 0.88);
    const over = this.heat > this.boom + 2.1;
    if ((this.released && this.heat > 0.3) || over) this.judgeRoast();
    else if (this.released) this.heat = 0;
  }

  private judgeRoast() {
    const { the } = TREAT[this.host.heroKind()];
    const outcome = roastResult(this.heat, this.boom);
    this.set("taste");
    if (outcome === "perfect") this.celebrate("¡En su punto! Crujiente por fuera, tierno por dentro.", "roastGood");
    else {
      this.host.audio.sfx("eat", 0.6);
      this.result = { tone: "soft", text: outcome === "raw" ? `${the} sigue frío. Espera al ¡bum! del humo.` : `${the} parece carbón. ¡Más rápido la próxima!` };
      this.say(outcome === "raw" ? "roastRaw" : "roastBurnt");
    }
  }

  // ------------------------------------------------------------------ pescar
  private forward() {
    const { rot } = this.spot!.item;
    return { x: Math.sin(rot), z: Math.cos(rot) };
  }

  private startFishing() {
    const { x, z } = this.spot!;
    const f = this.forward();
    // Al lado de la caña apoyada, mirando al agua.
    const side = this.host.blocked(x + 0.65, z - f.z * 0.15, 0.24) ? -0.65 : 0.65;
    const facing = Math.atan2(f.x, f.z);
    this.walkTo({ x: x + side, z: z - f.z * 0.1, facing }, { x: x - side * 1.2, z: z - f.z * 0.35, facing }, () => this.castOff());
  }

  private castOff() {
    this.stick = this.mesh(this.props, new THREE.CylinderGeometry(0.01, 0.022, 1, 6), "#a8714a");
    this.bobber = this.mesh(this.props, new THREE.SphereGeometry(0.07, 12, 10), "#e2543f");
    const cap = this.mesh(this.bobber, new THREE.SphereGeometry(0.055, 12, 10), "#fff8ea");
    cap.position.y = 0.045;
    const geometry = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    const material = new THREE.LineBasicMaterial({ color: "#fff8ea" });
    this.trash.push(geometry, material);
    this.line = new THREE.Line(geometry, material);
    this.line.frustumCulled = false;
    this.props.add(this.line);
    this.throwLine();
  }

  private throwLine() {
    this.food?.removeFromParent();
    this.food = null;
    this.cast = "throw";
    this.result = null;
    this.set("fish");
    if (!this.derby) this.care("fishStart");
    this.host.audio.sfx("bow", 0.4);
  }

  private fish(dt: number) {
    this.race(dt);
    if (!this.phase) return;
    const { host } = this;
    const { player } = host;
    const f = this.forward();
    const pull = this.cast === "bite" || this.cast === "reel" ? Math.sin(this.time * 40) * 0.05 : 0;
    const hand = new THREE.Vector3(player.x + f.x * 0.26, 0.5, player.z + f.z * 0.26);
    const tip = new THREE.Vector3(player.x + f.x * 1.2, (this.cast === "bite" || this.cast === "reel" ? 1.12 : 1.36) + pull, player.z + f.z * 1.2);
    const float = { x: player.x + f.x * (this.spot!.z > 15 ? 1.45 : 2.35), z: player.z + f.z * (this.spot!.z > 15 ? 1.45 : 2.35) };
    const { bobber } = this;
    if (!bobber || !this.stick || !this.line) return;
    let y = 0.13 + Math.sin(this.time * 2.6) * 0.018;
    if (this.cast === "throw") {
      const k = clamp(this.time / 0.55, 0, 1);
      bobber.position.set(tip.x + (float.x - tip.x) * k, tip.y + (0.13 - tip.y) * k + Math.sin(k * Math.PI) * 0.6, tip.z + (float.z - tip.z) * k);
      if (k >= 1) {
        host.audio.sfx("splash", 0.3);
        host.ripple(float.x, float.z, 0.6);
        this.cast = "wait";
        this.time = 0;
        this.biteAt = rand(1.8, 5.4);
        this.twitchAt = rand(0.8, this.biteAt - 0.7);
      }
    } else if (this.cast === "wait") {
      const twitch = this.time - this.twitchAt;
      if (twitch > 0 && twitch < 0.25) {
        y -= 0.03;
        if (twitch - dt <= 0) host.ripple(float.x, float.z, 0.4);
      }
      bobber.position.set(float.x, y, float.z);
      if (this.pressed) this.miss("Demasiado pronto. Espera al chapoteo.");
      else if (this.time >= this.biteAt) {
        this.cast = "bite";
        this.time = 0;
        host.audio.sfx("splash", 1);
        navigator.vibrate?.([30, 20, 30]);
        for (let i = 0; i < 3; i++) host.ripple(float.x + rand(-0.15, 0.15), float.z + rand(-0.12, 0.12), rand(0.7, 1.2));
        this.splash(float.x, float.z, 26);
      }
    } else if (this.cast === "bite") {
      bobber.position.set(float.x + Math.sin(this.time * 34) * 0.04, 0.05, float.z);
      if (Math.random() < dt * 30) this.splash(float.x, float.z, 2);
      if (this.pressed) {
        this.hooked = drawCatch();
        this.tugs = this.hooked.prize.tugs ?? 0;
        if (!this.tugs) this.land(float);
        else { this.cast = "reel"; this.time = 0; host.audio.sfx("splash", 0.9); navigator.vibrate?.(60); }
      }
      else if (this.time > BITE_WINDOW) this.miss("¡Se escapó! Toca justo cuando chapotee.");
    } else if (this.cast === "reel") {
      // Pieza grande: tirones seguidos antes de que se canse la caña.
      bobber.position.set(float.x + Math.sin(this.time * 9) * 0.32, 0.04, float.z + Math.cos(this.time * 7) * 0.2);
      if (Math.random() < dt * 40) this.splash(bobber.position.x, bobber.position.z, 2);
      if (this.pressed) { this.tugs--; host.audio.sfx("splash", 0.5); navigator.vibrate?.(12); this.splash(bobber.position.x, bobber.position.z, 7); }
      if (this.tugs <= 0) this.land(float);
      else if (this.time > REEL_TIME) this.miss("¡Se soltó! Era enorme. Lo juro.");
    } else {
      const k = clamp(this.time / 0.7, 0, 1);
      if (this.food) {
        this.food.position.set(float.x + (player.x - float.x) * k, 0.1 + k * 2.15 + Math.sin(k * Math.PI) * 0.7, float.z + (player.z - float.z) * k);
        this.food.rotation.y += dt * 3;
      }
      bobber.position.set(tip.x, tip.y - 0.35, tip.z);
      if (!this.derby?.over && (this.time > 1 && this.pressed || this.time > (this.derby ? 1.5 : this.food ? 5.5 : 2.2))) this.throwLine();
    }
    this.span(this.stick, hand, tip);
    const points = this.line.geometry.attributes.position as THREE.BufferAttribute;
    points.setXYZ(0, tip.x, tip.y, tip.z);
    points.setXYZ(1, bobber.position.x, bobber.position.y + 0.06, bobber.position.z);
    points.needsUpdate = true;
  }

  private splash(x: number, z: number, count: number) {
    for (let i = 0; i < count; i++) this.host.water.spawn(x + rand(-0.12, 0.12), 0.12, z + rand(-0.12, 0.12), rand(-0.9, 0.9), rand(1.4, 3), rand(-0.9, 0.9), 0.75, i % 2 ? 0xe9fbff : 0xbfe8f2, 0.1, 0.06, 0.9);
  }

  private land(from: { x: number; z: number }) {
    this.cast = "rest";
    this.time = 0;
    const { prize, kg } = this.hooked ?? drawCatch();
    this.hooked = null;
    this.food = new THREE.Group();
    prize.build(this.host.builder, this.food);
    this.food.scale.setScalar(1.55);
    this.props.add(this.food);
    this.splash(from.x, from.z, 18);
    const fresh = !this.found.has(prize.id);
    if (fresh) { this.found.add(prize.id); storeCatches(this.found); }
    if (this.derby) {
      this.derby.me += kg;
      this.result = { text: `¡${sentence(prize.name)}! ${kilos(kg)}`, tone: "good" };
      this.host.audio.sfx("cheese");
      return;
    }
    this.celebrate(`¡Pescaste ${prize.name}! ${kilos(kg)}${fresh ? ` · Nuevo: ${this.found.size} de ${CATCHES.length}` : ""}`, "fishGood");
    if (fresh || !this.host.pal()) this.comment(this.host.heroName(), prize.line);
  }

  private miss(text: string) {
    this.cast = "rest";
    this.time = 0;
    this.hooked = null;
    this.result = { text, tone: "soft" };
    this.host.audio.sfx("splash", 0.25);
    if (!this.derby) this.say("fishMiss");
  }

  // ------------------------------------------------------------------ arco
  private startBow() {
    const { host } = this;
    const { item } = this.spot!;
    host.fade();
    host.player.x = item.x + Math.sin(item.rot) * ARCHERY_RANGE;
    host.player.z = item.z + Math.cos(item.rot) * ARCHERY_RANGE;
    host.player.facing = item.rot + Math.PI;
    this.arrowsLeft = ARROWS;
    this.score = 0;
    this.aim = { x: rand(-0.35, 0.35), y: rand(-0.25, 0.1) };
    this.draw = 0;
    this.eye.fov = 34;
    this.set("bow");
    // Arco en la mano, sujeto a la vista.
    host.scene.add(this.eye);
    this.bow = new THREE.Group();
    const limb = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.05, 0.34], [0.0, 0.24], [-0.07, 0.1], [-0.075, 0], [-0.07, -0.1], [0.0, -0.24], [0.05, -0.34]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 26, 0.011, 7);
    this.mesh(this.bow, limb, "#8a5a38");
    this.mesh(this.bow, new THREE.CylinderGeometry(0.0145, 0.0145, 0.11, 10), "#d9643a").position.x = -0.075;
    for (const s of [-1, 1]) {
      const string = this.mesh(this.bow, new THREE.CylinderGeometry(0.0022, 0.0022, 1, 4), "#fff8ea", true);
      string.userData.side = s;
    }
    this.bow.position.set(0.13, -0.1, -0.8);
    this.bow.rotation.z = -0.34;
    this.eye.add(this.bow);
    this.arrow = this.makeArrow();
    this.bow.add(this.arrow);
    this.full = this.combo = 0;
    // Tres globos rondan la diana: uno de ellos, dorado.
    this.balloons = ["#e2643f", "#5f93b0", "#f7c63d"].map((color, i) => {
      const mesh = new THREE.Group();
      this.mesh(mesh, new THREE.SphereGeometry(0.15, 16, 12), color).scale.y = 1.15;
      this.mesh(mesh, new THREE.SphereGeometry(0.03, 8, 6), "#ffffff", true).position.set(0.05, 0.07, 0.125);
      this.mesh(mesh, new THREE.ConeGeometry(0.03, 0.05, 8), color).position.y = -0.19;
      this.mesh(mesh, new THREE.CylinderGeometry(0.004, 0.004, 0.45, 4), "#fff8ea", true).position.y = -0.42;
      this.props.add(mesh);
      return { mesh, seed: i * 2.1, gold: i === 2, gone: 0, at: new THREE.Vector3() };
    });
    this.care("bowStart");
  }

  private makeArrow() {
    const arrow = new THREE.Group();
    const shaft = this.mesh(arrow, new THREE.CylinderGeometry(0.007, 0.007, 0.62, 6), "#d8b47a");
    shaft.rotation.x = Math.PI / 2;
    const head = this.mesh(arrow, new THREE.ConeGeometry(0.018, 0.05, 8), "#8d99a3");
    head.rotation.x = -Math.PI / 2;
    head.position.z = -0.33;
    for (const r of [0, Math.PI / 2]) {
      const feather = this.mesh(arrow, new THREE.BoxGeometry(0.042, 0.003, 0.08), "#e2543f");
      feather.position.z = 0.25;
      feather.rotation.z = r;
    }
    return arrow;
  }

  private shoot(dt: number, move: { x: number; y: number }) {
    const { host } = this;
    const { item } = this.spot!;
    const t = this.time;
    const done = this.arrowsLeft === 0 && !this.flight;
    // El pulso tiembla; con la cuerda tensa, algo menos.
    const shake = 0.17 * (1 - this.draw * 0.35) * (1 + clamp(this.full - 0.9, 0, 1.6));
    this.sway = { x: Math.sin(t * 1.35) * shake + Math.sin(t * 2.9) * shake * 0.35, y: Math.cos(t * 1.1) * shake * 0.8 + Math.sin(t * 2.3) * shake * 0.3 };
    this.aim.x = clamp(this.aim.x + this.drag.x * 2.1 + move.x * dt * 0.85, -0.85, 0.85);
    this.aim.y = clamp(this.aim.y - this.drag.y * 2.1 + move.y * dt * 0.85, -0.7, 0.7);
    // Derecha de quien mira hacia la diana.
    const right = new THREE.Vector3(Math.cos(item.rot), 0, -Math.sin(item.rot));
    const face = new THREE.Vector3(item.x + Math.sin(item.rot) * 0.15, item.h * 0.66, item.z + Math.cos(item.rot) * 0.15);
    this.eye.position.set(host.player.x, 1.18, host.player.z);
    this.eye.lookAt(face.clone().addScaledVector(right, (this.aim.x + this.sway.x) * 0.3).add(new THREE.Vector3(0, (this.aim.y + this.sway.y) * 0.3, 0)));
    this.eye.fov = 34 - this.draw * 5;
    const target = face.clone().addScaledVector(right, this.aim.x + this.sway.x);
    target.y += this.aim.y + this.sway.y;
    this.aimPoint = target;
    for (const balloon of this.balloons) {
      balloon.gone = Math.max(0, balloon.gone - dt);
      balloon.mesh.visible = balloon.gone === 0;
      const a = t * (balloon.gold ? 0.95 : 0.55) + balloon.seed;
      balloon.at.copy(face).addScaledVector(right, Math.sin(a) * 1.02).add(new THREE.Vector3(0, 0.16 + Math.cos(a * 1.4) * 0.42, 0));
      balloon.mesh.position.copy(balloon.at).addScaledVector(new THREE.Vector3(Math.sin(item.rot), 0, Math.cos(item.rot)), 0.25);
      balloon.mesh.rotation.y = item.rot;
    }

    if (this.held && !this.flight && !done && t > 0.4) {
      this.draw = Math.min(1, this.draw + dt * 2.6);
      const before = this.full;
      this.full = this.draw === 1 ? this.full + dt : 0;
      if (!isCrisp(before) && isCrisp(this.full)) { host.audio.sfx("click", 0.6); navigator.vibrate?.(8); }
    }
    else if (this.released && this.draw > 0.45 && !this.flight && !done) this.loose(target, face);
    else if (!this.held) { this.draw = Math.max(0, this.draw - dt * 6); this.full = 0; }
    if (done && this.pressed && t > this.doneAt + 0.7) {
      this.finishBow();
      return;
    }
    if (this.bow && this.arrow) {
      this.bow.rotation.y = this.draw * 0.05;
      this.arrow.visible = this.arrowsLeft > 0 && !this.flight;
      this.arrow.position.set(-0.05, 0, -0.08 + this.draw * 0.16);
      const nock = new THREE.Vector3(0.05, 0, this.draw * 0.16);
      for (const child of this.bow.children) {
        const s = child.userData.side as number | undefined;
        if (s && child instanceof THREE.Mesh) this.span(child, new THREE.Vector3(0.05, s * 0.34, 0), nock);
      }
    }
    if (!this.flight) return;
    const shot = this.flight;
    shot.t += dt / 0.24;
    const k = Math.min(1, shot.t);
    shot.mesh.position.lerpVectors(shot.from, shot.to, k);
    shot.mesh.position.y += Math.sin(k * Math.PI) * 0.12;
    if (k < 1) return;
    this.flight = null;
    const balloon = this.balloons[shot.balloon];
    this.combo = shot.points ? this.combo + 1 : 0;
    // Desde el segundo acierto seguido, cada flecha suma un poco más.
    const extra = shot.points ? (shot.crisp ? CAMP_BOW.crisp : 0) + Math.max(0, this.combo - 1) : 0;
    this.score += shot.points + extra;
    if (balloon) {
      balloon.gone = 2.2;
      shot.mesh.visible = false;
      host.audio.sfx("boom", 0.5);
      for (let i = 0; i < 16; i++) host.confetti.spawn(shot.to.x, shot.to.y, shot.to.z, rand(-1.6, 1.6), rand(0.6, 2.4), rand(-1.6, 1.6), 0.9, balloon.gold ? 0xf7c63d : 0xe2643f, 0.08, 0.03, 2);
    }
    host.audio.sfx(shot.points ? "hit" : "thud", 0.8);
    navigator.vibrate?.(shot.points >= 8 ? [20, 30, 20] : 15);
    const gain = shot.points + extra;
    this.result = { text: `${balloon ? balloon.gold ? "¡Globo dorado!" : "¡Pum!" : shot.points >= 10 ? "¡En el centro!" : shot.points ? "¡Diana!" : "Fuera de la diana"}${gain ? ` +${gain}` : ""}${shot.crisp && gain ? " · Suelta perfecta" : this.combo > 1 ? ` · Racha de ${this.combo}` : ""}`, tone: shot.points >= 6 ? "good" : "soft" };
    if (this.arrowsLeft === 0) {
      this.doneAt = this.time;
      const total = this.score;
      this.result = { text: `${total} puntos. ${total >= BOW_GREAT ? "¡Ojo de halcón!" : total >= BOW_GOOD ? "¡Buen pulso!" : "La próxima, más cerca."}`, tone: total >= BOW_GOOD ? "good" : "soft" };
      if (total >= BOW_GOOD) host.audio.sfx("clear", 0.6);
      this.say(total >= BOW_GOOD ? "bowGood" : "bowBad");
    } else if (shot.points >= 10) this.say("bowGood");
  }
  private aimPoint: THREE.Vector3 | null = null;
  private doneAt = 0;

  private loose(target: THREE.Vector3, face: THREE.Vector3) {
    const mesh = this.makeArrow();
    this.props.add(mesh);
    const from = this.eye.localToWorld(new THREE.Vector3(0.1, -0.1, -0.9));
    const balloon = this.balloons.findIndex((b) => b.gone === 0 && b.at.distanceTo(target) < CAMP_BOW.reach);
    const points = balloon >= 0 ? this.balloons[balloon].gold ? CAMP_BOW.gold : CAMP_BOW.balloon : ringScore(target.distanceTo(face));
    // Lo que falla pasa de largo y se pierde entre la hierba.
    const to = points ? target.clone() : target.clone().lerp(from, -0.7).setY(0.1);
    if (points) to.lerp(from, 0.045);
    mesh.position.copy(from);
    mesh.lookAt(from.clone().multiplyScalar(2).sub(target));
    this.flight = { mesh, from, to, t: 0, points, crisp: isCrisp(this.full), balloon };
    this.full = 0;
    this.arrowsLeft -= 1;
    this.draw = 0;
    this.host.audio.sfx("bow", 1);
  }

  /** Al terminar la ronda, todos lo celebran junto a la diana. */
  private finishBow() {
    const good = this.score >= BOW_GOOD;
    this.finish();
    if (good) this.joy = 2.4;
  }

  /** Alegría que dura un poco más que la actividad. */
  takeJoy(): number {
    const joy = this.phase ? 0 : this.joy;
    if (joy) this.joy = 0;
    return joy;
  }

  // ------------------------------------------------------------------ sentarse
  /** Todos los asientos de un banco o un tronco, cada uno con su sitio en el suelo. */
  private seatsOf(item: FurnitureDef): Seat[] {
    const { host } = this;
    const front = Math.atan2(host.cameraDir.x, host.cameraDir.z);
    const ax = Math.cos(item.rot);
    const az = -Math.sin(item.rot);
    const seats: Seat[] = [];
    if (item.kind === "log") {
      // Se mira hacia el lado que da a la cámara: así se ve la cara.
      const facing = Math.cos(item.rot - front) >= 0 ? item.rot : item.rot + Math.PI;
      const count = Math.max(2, Math.floor(item.w / 0.75));
      const gap = (item.w - 0.7) / (count - 1);
      for (let i = 0; i < count; i++) {
        const along = (i - (count - 1) / 2) * gap;
        const at = (out: number) => ({ x: item.x + ax * along + Math.sin(facing) * out, z: item.z + az * along + Math.cos(facing) * out });
        seats.push({ ...at(0.04), y: item.d * 0.985 + 0.02, facing, foot: at(item.d / 2 + 0.42) });
      }
    } else {
      const nx = Math.sin(item.rot);
      const nz = Math.cos(item.rot);
      for (const bench of [1, -1]) for (const along of [-0.62, 0, 0.62]) {
        const at = (out: number) => ({ x: item.x + ax * along + nx * bench * out, z: item.z + az * along + nz * bench * out });
        seats.push({ ...at(item.d * 0.39), y: 0.48, facing: Math.atan2(-nx * bench, -nz * bench), foot: at(item.d / 2 + 0.42) });
      }
    }
    for (const seat of seats) if (host.blocked(seat.foot.x, seat.foot.z, 0.28)) seat.foot = this.beside(seat.x, seat.z, 0.95, seat.facing);
    return seats;
  }

  private startSit() {
    const { player } = this.host;
    const all = freeSeats(this.seatsOf(this.spot!.item), this.host.bodies?.() ?? []);
    if (!all.length) { this.finish(); this.host.tell(this.host.heroName(), "Está completo. Busco otro asiento."); return; }
    const far = (seat: Seat, x: number, z: number) => Math.hypot(seat.x - x, seat.z - z);
    // Siempre en el sitio más cercano; quien acompaña, al lado o enfrente.
    const me = [...all].sort((a, b) => far(a, player.x, player.z) - far(b, player.x, player.z))[0];
    const free = all.filter((seat) => far(seat, me.x, me.z) > 0.55).sort((a, b) => far(a, me.x, me.z) - far(b, me.x, me.z));
    // Sin más asientos, la compañía se queda de pie al lado; nunca encima.
    const side = this.beside(me.foot.x, me.foot.z, 0.9);
    const pal = free[Math.random() < 0.6 ? 0 : free.length - 1] ?? { ...side, y: 0, facing: me.facing, foot: side };
    this.seats = { me, pal, all };
    this.steady = false;
    this.walkTo({ ...me.foot, facing: me.facing }, { ...pal.foot, facing: pal.facing }, () => { me.up = true; this.set("hop"); });
  }

  /** Mover el mando sentado: correrse al asiento de ese lado o, si no lo hay, levantarse. */
  private steer(move: { x: number; y: number }) {
    const { cameraDir, player, pal, blocked } = this.host;
    this.steady = false;
    const size = Math.hypot(cameraDir.x, cameraDir.z);
    const dx = (cameraDir.z * move.x - cameraDir.x * move.y) / size;
    const dz = (-cameraDir.x * move.x - cameraDir.z * move.y) / size;
    const push = Math.hypot(dx, dz);
    const { me, pal: buddy, all } = this.seats!, others = this.host.bodies?.() ?? [];
    const next = all.find((seat) => {
      const gap = Math.hypot(seat.x - me.x, seat.z - me.z);
      if (seat === me || gap > 1 || !isFree(seat, others) || pal() && Math.hypot(seat.x - buddy.x, seat.z - buddy.z) < 0.4) return false;
      return ((seat.x - me.x) * dx + (seat.z - me.z) * dz) / (gap * push) > 0.72 && Math.abs(Math.cos(seat.facing - me.facing)) > 0.9 && seat.facing === me.facing;
    });
    if (next) {
      this.glide = { x: player.x, z: player.z, y: this.lift };
      next.up = true;
      this.seats!.me = next;
      this.set("slide");
      return;
    }
    const foot = { x: me.x + (dx / push) * 0.95, z: me.z + (dz / push) * 0.95 };
    if (!blocked(foot.x, foot.z, 0.3)) me.foot = foot;
    this.standUp();
  }

  private slide() {
    const from = this.glide!;
    const { me } = this.seats!;
    const { player } = this.host;
    const k = clamp(this.time / 0.3, 0, 1);
    player.x = from.x + (me.x - from.x) * k;
    player.z = from.z + (me.z - from.z) * k;
    player.facing = me.facing;
    this.lift = from.y + (me.y - from.y) * k + Math.sin(k * Math.PI) * 0.08;
    if (k < 1) return;
    this.host.audio.sfx("thud", 0.25);
    this.set("sit");
  }

  /** Bajan del asiento por donde están y se quedan allí. */
  private standUp() {
    if (this.phase === "walk") { this.finish(); return; }
    if (!this.seats) return;
    this.seats.me.up = false;
    this.set("hop");
  }

  /** Saltito al asiento o de vuelta al suelo. */
  private hop(dt: number) {
    const { me, pal } = this.seats!;
    const total = 0.36;
    const k = clamp(this.time / total, 0, 1);
    const u = me.up ? k : 1 - k;
    const place = (body: Body, seat: Seat) => {
      body.x = seat.foot.x + (seat.x - seat.foot.x) * u;
      body.z = seat.foot.z + (seat.z - seat.foot.z) * u;
      body.facing = me.up ? seat.facing : Math.atan2(seat.foot.x - seat.x || Math.sin(seat.facing), seat.foot.z - seat.z || Math.cos(seat.facing));
      return seat.y * u + Math.sin(k * Math.PI) * 0.24;
    };
    this.lift = place(this.host.player, me);
    const friend = this.host.pal();
    if (friend) friend.y = place(friend, pal);
    if (k < 1) return;
    if (this.time - dt < total) this.host.audio.sfx("thud", 0.35);
    if (me.up) {
      this.lift = me.y;
      if (friend) friend.y = pal.y;
      this.set("sit");
      this.say("sit");
    } else {
      this.lift = 0;
      this.finish();
    }
  }

  // ------------------------------------------------------------------ andar
  /** Cada uno va por su camino hasta su sitio; al llegar los dos, sigue la escena. */
  private walkTo(me: Body, pal: Body, then: () => void) {
    const { host } = this;
    const friend = host.pal();
    const walker = (body: Body, goal: Body): Walker => {
      const path = Math.hypot(goal.x - body.x, goal.z - body.z) < 0.06 ? [] : [...(host.route(body, goal)?.slice(0, -1) ?? []), { x: goal.x, z: goal.z }];
      return { body, path, facing: goal.facing, stride: 0, stuck: 0 };
    };
    this.walkers = [walker(host.player, me)];
    if (friend) {
      friend.y = 0;
      this.walkers.push(walker(friend, pal));
    }
    this.after = then;
    this.set("walk");
  }

  private walk(dt: number) {
    let busy = false;
    this.walkers.forEach((w, i) => {
      const { body } = w;
      let left = dt * 2.9;
      while (w.path.length && left > 0) {
        const to = w.path[0];
        const gap = Math.hypot(to.x - body.x, to.z - body.z);
        if (gap > 0.02) body.facing = turnTo(body.facing, Math.atan2(to.x - body.x, to.z - body.z), dt * 12);
        const step = Math.min(gap, left);
        if (gap > 0) { body.x += (to.x - body.x) * step / gap; body.z += (to.z - body.z) * step / gap; }
        left -= Math.max(step, 0.0001);
        w.stride += step;
        if (gap - step < 0.02) w.path.shift();
      }
      if (i === 0 && w.stride > 0.62) { w.stride = 0; this.host.footstep(body.x, body.z, 0.8); }
      if (!w.path.length) body.facing = turnTo(body.facing, w.facing, dt * 12);
      const turn = Math.abs(Math.atan2(Math.sin(w.facing - body.facing), Math.cos(w.facing - body.facing)));
      busy ||= w.path.length > 0 || turn > 0.12;
    });
    // Nadie espera para siempre: pasados unos segundos, cada uno a su sitio.
    if (busy && this.time < 6) return;
    for (const w of this.walkers) {
      const end = w.path.at(-1);
      if (end) { w.body.x = end.x; w.body.z = end.z; }
      w.body.facing = w.facing;
    }
    const then = this.after;
    this.walkers = [];
    this.after = null;
    then?.();
  }

  // ------------------------------------------------------------------ canoa
  private startCanoe() {
    const { host } = this;
    const { item } = this.spot!;
    // Siempre a favor de la corriente: del sur al norte por el este, y del
    // norte al sur por el oeste. Entre las dos salidas se da la vuelta entera.
    const start = riverNear(item.x, item.z);
    const dock = host.level.furniture.filter((f) => f.kind === "canoe" && !inMeadow(f.z) && f.z > 15 !== item.z > 15).sort((a, b) => a.x - b.x)[0];
    let end = riverNear(dock.x, dock.z);
    while (end <= start + 8) end += RIVER_LENGTH;
    this.route = { from: start, to: end };
    this.sailTime = (end - start) / 5.2 + 0.8;
    this.duck = 0;
    this.boat = new THREE.Group();
    this.props.add(this.boat);
    buildFurniture(host.builder, this.boat, { ...item, id: item.id, x: 0, z: 0, rot: 0 }, host.level.seed);
    this.paddle = this.mesh(this.boat, new THREE.CylinderGeometry(0.022, 0.022, 1.25, 7), "#c99a5e");
    const blade = this.mesh(this.paddle, new THREE.BoxGeometry(0.16, 0.3, 0.03), "#fff3da");
    blade.position.y = -0.7;
    host.fade();
    host.audio.sfx("splash", 0.7);
    this.set("sail");
    host.vests(true);
    this.care("sail");
  }

  private sail(dt: number) {
    const { host } = this;
    const k = clamp(this.time / this.sailTime, 0, 1);
    // Sale con calma, sigue de un tirón bajo los puentes y frena al llegar.
    const edge = Math.min(0.12, 2.4 / this.sailTime);
    const e = k < edge ? (k * k) / (2 * edge) : k > 1 - edge ? 1 - edge - ((1 - k) ** 2) / (2 * edge) : k - edge / 2;
    const p = riverAt(this.route.from + (this.route.to - this.route.from) * (e / (1 - edge)));
    const { x, z, facing } = p;
    const fx = Math.sin(facing);
    const fz = Math.cos(facing);
    const boat = this.boat!;
    boat.position.set(x, 0.02 + Math.sin(this.time * 2.2) * 0.025, z);
    boat.rotation.set(Math.sin(this.time * 1.9) * 0.04, facing - Math.PI / 2, 0, "YXZ");
    const stroke = this.time * 3;
    this.paddle!.position.set(-0.1, 0.72, 0.42);
    this.paddle!.rotation.set(-0.45, 0, Math.sin(stroke) * 0.55);
    const { player } = host;
    player.x = x - fx * 0.5;
    player.z = z - fz * 0.5;
    player.facing = facing;
    // Bajo cada puente, todos cabeza abajo dentro del casco.
    const near = Math.min(...host.level.furniture.filter((f) => f.kind === "bridge").map((f) => Math.hypot(f.x - x, f.z - z) - f.w / 2));
    const goal = near < 1.5 ? 1 : 0;
    if (goal && this.duck < 0.05) this.result = { text: "¡Cabezas abajo!", tone: "good" };
    this.duck += (goal - this.duck) * Math.min(1, dt * 6);
    if (!goal && this.duck < 0.3) this.result = null;
    this.lift = 0.24 + boat.position.y - this.duck * DUCK;
    this.placePal(x + fx * 0.55, z + fz * 0.55, facing, this.lift);
    if (Math.floor(stroke / Math.PI) !== Math.floor((stroke - dt * 3) / Math.PI)) {
      host.audio.sfx("splash", 0.22);
      this.splash(x + fz * 0.5, z - fx * 0.5, 5);
      host.ripple(x - fx * 1.3, z - fz * 1.3, 0.9);
    }
    if (k < 1) return;
    host.fade();
    host.audio.sfx("splash", 0.4);
    const shore = z > 0 ? { x: x - 1.8, z: 20.1 } : { x: x + 2, z: -10 };
    this.finish(host.blocked(shore.x, shore.z, 0.3) ? this.beside(shore.x, shore.z, 0.8) : shore);
    this.say("arrive");
  }

  // ------------------------------------------------------------------ interfaz
  hud(): ActivityHud | null {
    const caption = this.caption ? { name: this.caption.name, text: this.caption.text, revealed: this.caption.revealed } : null;
    const base: ActivityHud = { kind: this.spot?.kind ?? "sit", active: this.phase !== null, view: "world", hint: null, action: null, leave: null, result: this.result, caption, arrows: null, aim: null };
    switch (this.phase) {
      case null: return caption ? base : null;
      case "roast":
        return { ...base, hint: this.heat > 0.2 ? "Suelta en cuanto el humo haga ¡bum!" : "Mantén pulsado para ponerlo al fuego.", leave: "Dejarlo" };
      case "taste": return { ...base, hint: this.time > 1.2 ? "Toca para asar otra vez." : null, leave: "Dejarlo" };
      case "act": return { ...base, ...this.act?.hud() };
      case "fish":
        return { ...base, ...(this.derby ? { stats: [{ label: "Tiempo", value: `${Math.ceil(this.derby.left)} s` }, { label: "Tú", value: kilos(this.derby.me) }, { label: this.host.pal()?.name ?? "Rival", value: kilos(this.derby.them) }] } : {}), hint: this.derby?.over ? "Toca para volver." : this.cast === "wait" ? "Espera… y toca justo al chapotear." : this.cast === "bite" ? "¡AHORA!" : this.cast === "reel" ? "¡Tira, tira, tira!" : null, meter: this.cast === "reel" && this.hooked ? { value: 1 - this.tugs / this.hooked.prize.tugs!, from: 0, to: 0, label: "Sedal" } : null, leave: "Recoger" };
      case "bow": {
        const point = this.aimPoint?.clone().project(this.eye);
        const done = this.arrowsLeft === 0 && !this.flight;
        return {
          ...base, view: "bow", split: !done, leave: "Dejarlo",
          hint: done ? "Toca para volver." : this.draw > 0.45 ? "Apunta y suelta en lo verde." : "Izquierda: mirar. Derecha: tensar y apuntar.",
          meter: this.draw > 0.02 ? { ...bowMeter(this.draw, this.full), label: "Tensión" } : null,
          arrows: { left: this.arrowsLeft, total: ARROWS, score: this.score },
          aim: point && !done ? { x: (point.x + 1) / 2, y: (1 - point.y) / 2 } : null,
          result: this.flight || this.draw > 0.1 ? null : this.result,
        };
      }
      case "watch": return { ...base, view: "binoculars", hint: this.time < 5 ? "Arrastra para mirar." : null, action: this.zoom ? "Alejar" : "Acercar", leave: "Soltar" };
      case "sit": case "slide": { const mate = this.phase === "sit" ? this.host.neighbour?.() : null; return { ...base, hint: null, action: mate ? `Hablar con ${mate.name}` : null, leave: "Levantarse" }; }
      case "sail": return { ...base, leave: this.time > 2 ? "Desembarcar" : null };
      case "walk": return { ...base, leave: this.seats?.me.up ? null : "Dejarlo" };
      default: return base;
    }
  }
}

const sentence = (text: string) => text[0].toUpperCase() + text.slice(1);
/** Segundos para sacar una pieza grande. */
export const REEL_TIME = 4;
/** Segundos de una competencia de pesca. */
export const DERBY_SECONDS = 60;
const turnTo = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, k);
const GOLD = new THREE.Color("#b8691f");
const CHAR = new THREE.Color("#241b17");
