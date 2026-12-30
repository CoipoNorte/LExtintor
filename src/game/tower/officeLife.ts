import { INDOOR_SCENES, type Scene, type SceneSpot } from "../furniture/scenes";
import * as THREE from "three";import { carry, cupHold, grasp, type Hold, type Holder } from "../actors/grip";

import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { AudioEngine } from "../audio/audio";
import type { FxLayer } from "../render/fx";
import { blocksPoint, type Rect } from "../world/geometry";
import type { HeroKind } from "../actors/hero";
import type { FurnitureDef, FurnitureKind, LevelDef, WallArtDef } from "../world/levelTypes";
import { artMotif } from "../world/levelTypes";
import { findPath } from "../world/levelShape";
import { Bubbles } from "../render/bubbles";
import { furnitureDice } from "../furniture/officeFurniture";
import { ART_THOUGHTS, BOOKS, CALM_THOUGHTS, FRIDGE_NOTES, GEAR_LINES, INDOOR_LINES, MAILS, POSTER_LESSONS, SIT_THOUGHTS } from "../dialogue/officeLines";
import { TOWER_PLAYS } from "./towerCast";
import { MOVES, type Verb } from "../actors/actions";
import type { ParticlePool } from "../render/particles";
import { TENT_THEMES } from "../world/tentLevel";
import { type Body, freeSeats, isFree } from "../actors/seating";

/**
 * La oficina cuando ya no arde nada: los conejos vuelven a sus puestos y el
 * jugador puede trastear con casi todo. Son gestos cortos; andar los corta.
 */
export type OfficePlay = "chair" | "cook" | "disco" | "chess" | "cookie" | "read" | "plant" | "lamp" | "cooler" | "papers" | "files" | "mail" | "fridge" | "art"
  | "warm" | "coffee" | "terrarium" | "trophies" | "map" | "rest" | "dream" | "gear" | "stew" | "cask" | "tower";
export interface OfficeSpot { kind: OfficePlay; /** Solo en los cuadros. */ art?: WallArtDef; item: FurnitureDef; x: number; z: number }
export interface OfficePose { eating: boolean; sit: boolean; /** Tumbado en una cama. */ lie: boolean; dancing: boolean; reach: boolean }

/** Dormir: cuándo se cierran los ojos, cuándo cambia la luz y cuándo se despierta. */
export const NAP = { doze: 1.1, turn: 3, wake: 4.1 };
/** Sitio de quien se acuesta: cabeza en la almohada y pies hacia fuera. En la litera, arriba, donde se le ve. */
export function bedSpot(bed: FurnitureDef) {
  const along = 0.66 - (bed.d / 2 - 0.28);
  return { x: bed.x + Math.sin(bed.rot) * along, z: bed.z + Math.cos(bed.rot) * along, lift: bed.kind === "bunk" ? 1.54 : bed.h * 1.04 + 0.2, facing: bed.rot };
}

interface Spot { x: number; z: number; lift: number; facing: number }
interface Worker { x: number; z: number; vx: number; vz: number; facing: number; seed: number }
interface Job {
  item: FurnitureDef | null;
  path: Array<{ x: number; z: number }>;
  cursor: number;
  facing: number;
  /** Segundos que quedan en el puesto. */
  left: number;
  wait: number;
  room: number;
  cue: number;
}

export interface OfficeHost {
  level: LevelDef;
  world: THREE.Group;
  audio: AudioEngine;
  fx: FxLayer;
  water: ParticlePool;
  puffs: ParticlePool;
  confetti: ParticlePool;
  player: { x: number; z: number; facing: number };
  heroKind: () => HeroKind;
  colliders: () => Rect[];
  /** Los demás: nadie se sienta ni se baja encima. */
  bodies?: () => readonly Body[];
  /** Cuánto se oye algo desde donde está el jugador, de 0 a 1. */
  hearing: (x: number, z: number, range: number) => number;
  /** Salas donde hace falta un compañero: se va allí antes que a otra. */
  needy?: () => number[];
  /** Una escena breve en el mueble. */
  scene?: (scene: Scene, at: SceneSpot) => void;
  /** Echarse en una cama de campaña: pasa el rato hasta que cambia la luz. */
  rest?: () => void;
}

/** Tiempo en cada puesto, y ritmo: unos segundos de faena y un respiro. */
export const SHIFT_SECONDS = 15;
const PACE = 1.7;
const WORKPLACES: FurnitureKind[] = ["desk", "cabinet", "counter", "rack", "plant", "printer", "shelf", "fridge", "cooler", "execdesk", "stove", "boardtable", "sink", "gold", "safe", "vending", "weights",
  "humidor", "teller", "roulette", "slots", "cash", "aicore", "banquet", "bullion", "piano", "console"];
const PLAY: Partial<Record<FurnitureKind, OfficePlay>> = {
  chair: "chair", sofa: "chair", counter: "cook", rack: "disco", table: "cookie", shelf: "read", plant: "plant", lamp: "lamp", cooler: "cooler",
  printer: "papers", cabinet: "files", desk: "mail", fridge: "fridge", fireplace: "warm", campmap: "map", trophies: "trophies", terrarium: "terrarium", bunk: "rest", cot: "rest", nightstand: "lamp", gear: "gear", pot: "stew", cask: "cask",
  execchair: "chair", chesterfield: "chair", stove: "cook", execdesk: "mail", 
  ...Object.fromEntries(Object.keys(TOWER_PLAYS).map((kind) => [kind, "tower"])),
};
const LABELS: Record<OfficePlay, string> = {
  chair: "Sentarse", cook: "Hacer un panqueque", disco: "Encender luces", chess: "Meditar", cookie: "Comer una galleta", read: "Mirar libros", plant: "Regar",
  lamp: "Lámpara", cooler: "Hacer burbujas", papers: "Imprimir", files: "Abrir cajones", mail: "Mirar el correo", fridge: "Abrir la nevera", art: "Apreciar el cuadro",
  warm: "Abrigarse al fuego", coffee: "Tomar un cafecito", terrarium: "Mirar el terrario", trophies: "Ver las copas", map: "Mirar el mapa", rest: "Echarse un rato", dream: "Mirar el atrapasueños", gear: "Curiosear", stew: "Remover la olla", cask: "Escuchar la barrica", tower: "Probar",
};
/** Lo que dura cada gesto, en segundos. Sentarse no tiene fin: se deja al andar. */
const SPAN: Record<OfficePlay, number> = {
  chair: Infinity, cook: 4.4, disco: 6, chess: 5.5, cookie: 2.4, read: 4.6, plant: 2.6, lamp: 0.7, cooler: 3, papers: 2.6, files: 2.2, mail: 3.6, fridge: 3, art: 5,
  warm: 6, coffee: 4.6, terrarium: 5, trophies: 4, map: 4, rest: 5, dream: 4.5, gear: 4.5, stew: 4.2, cask: 3.6, tower: 4,
};
/** Con qué movimiento se hace cada cosa. Sentarse, dormir, comer y bailar ya tienen el suyo. */
const VERBS: Partial<Record<OfficePlay, Verb>> = {
  cook: "stir", read: "read", plant: "water", lamp: "lever", papers: "type", files: "sort", mail: "type", fridge: "open", art: "gaze", warm: "warm", terrarium: "look", trophies: "wipe",
  map: "check", dream: "gaze", gear: "sort", stew: "stir", cask: "listen", cooler: "pour",
};
const TOWER_VERBS: Record<string, Verb> = {
  weights: "lift", guestbed: "use", sink: "wash", toilet: "lever", vending: "pay", ashtray: "pour", boardtable: "wave", screen: "look", gold: "smell", safe: "spin", humidor: "look", bench: "read", console: "dress",
  sportscar: "spin", aicore: "listen", bullion: "read", cash: "sort", teller: "pay", roulette: "spin", slots: "lever", banquet: "pick", champagne: "look", piano: "piano", shower: "wash",
};
const DISCO = [0xff5f8a, 0x5fd0ff, 0xffd84d, 0x8fe08a, 0xc08bff];

const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const box = (item: FurnitureDef) => {
  const turned = Math.abs(Math.sin(item.rot)) > 0.5;
  return { w: turned ? item.d : item.w, d: turned ? item.w : item.d };
};
/** Distancia al borde del mueble, no a su centro. */
function gap(item: FurnitureDef, x: number, z: number) {
  const { w, d } = box(item);
  return Math.hypot(Math.max(0, Math.abs(x - item.x) - w / 2), Math.max(0, Math.abs(z - item.z) - d / 2));
}

/** Asientos de una silla o un sofá, del más cercano al más lejano. */
const SOFAS: ReadonlySet<string> = new Set(["sofa", "chesterfield"]);
export function officeSeats(item: FurnitureDef, x: number, z: number): Spot[] {
  const places = SOFAS.has(item.kind) ? (item.w > 2.2 ? 3 : 2) : 1;
  const inner = item.w - 0.44;
  const out = SOFAS.has(item.kind) ? 0.12 : 0.05;
  return Array.from({ length: places }, (_, i) => {
    const along = places === 1 ? 0 : -inner / 2 + (inner / places) * (i + 0.5);
    return {
      x: item.x + Math.cos(item.rot) * along + Math.sin(item.rot) * out, z: item.z - Math.sin(item.rot) * along + Math.cos(item.rot) * out,
      lift: SOFAS.has(item.kind) ? 0.53 : 0.5, facing: item.rot,
    };
  }).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z));
}

export class OfficeLife {
  readonly spots: OfficeSpot[];
  /** Altura del asiento mientras se está sentado. */
  lift = 0;
  private jobs = new Map<string, Job>();
  private lit = new Set<string>();
  private spot: OfficeSpot | null = null;
  private time = 0;
  private cue = 0;
  /** Trayecto corto hasta el asiento, y del asiento al suelo. */
  private hop: { from: Spot; to: Spot; t: number; leaving: boolean } | null = null;
  private note: { name: string; text: string; left: number } | null = null;
  private props = new THREE.Group();
  private trash: Array<{ dispose: () => void }> = [];
  private food: THREE.Object3D | null = null;
  private sheets: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; age: number; spin: number }> = [];
  private sheetGeo = new THREE.PlaneGeometry(0.2, 0.27);
  private lastBook = -1;
  private seen = new Map<string, number>();
  readonly bubbles: Bubbles;
  /** Mueble en el que se está sentado, si lo hay. */
  private seat: FurnitureDef | null = null;
  private steady = false;

  constructor(private host: OfficeHost) {
    host.world.add(this.props);
    this.bubbles = new Bubbles(host.world);
    this.spots = host.level.furniture.flatMap((item) => {
      if (item.elevation !== undefined) return [];
      let kind = PLAY[item.kind];
      if (!kind) return [];
      if (item.kind === "table" && Math.floor(furnitureDice(item, host.level.seed).roll(2) * 4) === 1) kind = "chess";
      return [{ kind, item, x: item.x, z: item.z }];
    }) as OfficeSpot[];
    // En la casona y en las carpas la mesita es para el café.
    if (host.level.scenario) for (const spot of this.spots) if (spot.item.kind === "table") spot.kind = "coffee";
    for (const item of host.level.furniture) if (item.kind === "dream" && item.rot) this.spots.push({ kind: "dream", item, x: item.x, z: item.z });
    host.level.wallArt.forEach((art, i) => {
      const rot = ((4 - (art.orientation ?? 0)) % 4) * (Math.PI / 2);
      this.spots.push({ kind: "art", art, x: art.x, z: art.z, item: { id: `art-${i}`, kind: "partition", x: art.x, z: art.z, w: art.w, d: 0.1, h: 0.9, rot, room: -1, burnable: false, variant: 0 } });
    });
  }

  private get bodies() { return this.host.bodies?.() ?? []; }
  /** Sentado y quieto: se puede charlar sin levantarse. */
  get seated() { return this.seat !== null && !this.hop && this.lift > 0.3 && this.spot?.kind !== "rest"; }
  get playing() { return this.spot !== null; }
  get caption() { return this.note && { name: this.note.name, text: this.note.text, revealed: this.note.text.length }; }

  // ---------------------------------------------------------------- jugador
  /** Muebles al alcance, primero el que se tiene delante. */
  near(x: number, z: number): Array<{ spot: OfficeSpot; label: string }> {
    const { facing } = this.host.player;
    const found: Array<{ spot: OfficeSpot; score: number }> = [];
    for (const spot of this.spots) {
      const d = gap(spot.item, x, z);
      const dx = spot.x - x;
      const dz = spot.z - z;
      const ahead = (dx * Math.sin(facing) + dz * Math.cos(facing)) / (Math.hypot(dx, dz) || 1);
      // Un cuadro se mira desde su lado de la pared y de frente.
      if (spot.kind === "art" ? d > 1.05 || dx * Math.sin(spot.item.rot) + dz * Math.cos(spot.item.rot) > 0 : d > 0.62) continue;
      found.push({ spot, score: d - ahead * 0.22 + (spot.kind === "art" ? 0.3 : 0) });
    }
    return found.sort((a, b) => a.score - b.score).slice(0, 3).map(({ spot }) => ({ spot, label: this.label(spot) }));
  }

  private label(spot: OfficeSpot) {
    if (spot.kind === "lamp") return this.lit.has(spot.item.id) ? "Apagar lámpara" : "Encender lámpara";
    if (spot.kind === "tower") return TOWER_PLAYS[spot.item.kind].label;
    return spot.art?.isPoster ? "Leer el cartel" : LABELS[spot.kind];
  }

  /** Salto corto hasta un asiento. */
  private cameFrom: { x: number; z: number } | null = null;
  private sitOn(item: FurnitureDef, to: Spot) {
    const { player, audio } = this.host;
    // Al cambiar de asiento se recuerda el suelo de antes, no el cojín.
    if (this.lift === 0) this.cameFrom = { x: player.x, z: player.z };
    this.seat = item;
    this.steady = false;
    this.hop = { from: { x: player.x, z: player.z, lift: this.lift, facing: player.facing }, to, t: 0, leaving: false };
    audio.sfx("step", 0.8);
  }

  start(spot: OfficeSpot) {
    this.stop();
    const { host } = this;
    const { player, audio } = host;
    this.spot = spot;
    this.time = this.cue = 0;
    player.facing = Math.atan2(spot.x - player.x, spot.z - player.z);
    const scenes = INDOOR_SCENES[spot.kind];
    if (scenes) { const n = this.seen.get(spot.kind) ?? 0; this.seen.set(spot.kind, n + 1); host.scene?.(scenes[n % scenes.length], spot.item); }
    switch (spot.kind) {
      case "chair":
        {
          const [place] = freeSeats(officeSeats(spot.item, player.x, player.z), this.bodies);
          if (!place) { this.spot = null; this.say("Ocupado", "Aquí ya no cabe nadie más. Mejor busco otro asiento.", 3); return; }
          this.sitOn(spot.item, place);
        }
        this.say("Descanso", pick(SIT_THOUGHTS), 4);
        break;
      case "cook": {
        const pancake = this.piece(new THREE.CylinderGeometry(0.17, 0.17, 0.045, 18), "#e8b45c");
        this.piece(new THREE.CylinderGeometry(0.13, 0.13, 0.047, 18), "#c9853a", pancake);
        this.food = pancake;
        break;
      }
      case "cookie": {
        const cookie = this.piece(new THREE.CylinderGeometry(0.09, 0.095, 0.03, 14), "#d79a55");
        for (const [x, z] of [[0.03, 0.02], [-0.04, 0.01], [0, -0.05]]) this.piece(new THREE.SphereGeometry(0.014, 6, 5), "#5a3421", cookie).position.set(x, 0.016, z);
        this.food = cookie;
        break;
      }
      case "coffee": {
        const cup = this.piece(new THREE.CylinderGeometry(0.075, 0.06, 0.12, 14), "#fff6e4");
        this.piece(new THREE.CylinderGeometry(0.064, 0.064, 0.01, 14), "#5a3421", cup).position.y = 0.058;
        this.piece(new THREE.TorusGeometry(0.035, 0.011, 6, 12), "#fff6e4", cup).position.x = 0.085;
        this.food = cup;
        this.say("Cafecito", pick(INDOOR_LINES.coffee), 4.4);
        break;
      }
      case "warm": this.say("Chimenea", pick(INDOOR_LINES.warm), 5.5); break;
      case "terrarium": this.say("Terrario", pick(INDOOR_LINES.terrarium), 5); break;
      case "trophies": this.say("Copas", pick(INDOOR_LINES.trophies), 4); break;
      case "map": this.say("Mapa del bosque", pick(INDOOR_LINES.map), 4); break;
      case "dream": this.say("Atrapasueños", pick(INDOOR_LINES.dream), 4.5); break;
      case "gear": this.say(host.level.layoutName, pick(GEAR_LINES[TENT_THEMES[spot.item.variant] ?? "viajero"]), 4.5); audio.sfx("thud", 0.25); break;
      case "rest": {
        const bed = bedSpot(spot.item);
        if (!isFree(bed, this.bodies)) { this.spot = null; this.say("Ocupado", "Shhh… Aquí ya duerme alguien.", 3); return; }
        this.sitOn(spot.item, bed);
        // La manta lo tapa hasta el pecho, con el embozo blanco doblado y cayendo por los lados.
        const wide = spot.item.w + 0.04;
        this.food = this.piece(new RoundedBoxGeometry(wide, 0.44, 1.05, 4, 0.16), "#e8806a");
        this.food.position.set(bed.x + Math.sin(bed.facing) * 0.2, bed.lift + 0.06, bed.z + Math.cos(bed.facing) * 0.2);
        this.piece(new RoundedBoxGeometry(wide + 0.02, 0.45, 0.17, 4, 0.08), "#fff6e4", this.food).position.z = -0.47;
        for (const z of [-0.12, 0.22]) this.piece(new RoundedBoxGeometry(wide + 0.012, 0.452, 0.07, 4, 0.034), "#f6c667", this.food).position.z = z;
        this.food.rotation.y = bed.facing;
        this.food.visible = false;
        this.say("A dormir", pick(["Solo cierro los ojos un momentito…", "Cinco minutos. O hasta que cambie el cielo.", "La almohada ha ganado. Buenas…"]), 2.6);
        break;
      }
      case "tower": { const play = TOWER_PLAYS[spot.item.kind]; this.say(play.title, pick(play.lines), play.span); audio.sfx(play.sound, 0.5); break; }
      case "stew": this.say("Olla gigante", pick(["Tres vueltas a la derecha, una a la izquierda. Ya soy del oficio.", "Aquí cabe un campamento entero. De hombros para abajo.", "Huele a que hoy nadie se queda con hambre."]), 4.2); break;
      case "cask": this.say("Barrica", pick(["Pego la oreja. Dentro alguien piensa muy despacio.", "Huele a madera, a uva y a no tener prisa.", "Toc, toc. No contesta. Está madurando."]), 3.6); audio.sfx("thud", 0.4); break;
      case "read": {
        let i = Math.floor(Math.random() * BOOKS.length);
        if (i === this.lastBook) i = (i + 1) % BOOKS.length;
        this.lastBook = i;
        const [title, author, place] = BOOKS[i];
        this.say("Estantería", `«${title}», de ${author} (${place}).`, 5);
        audio.office("page");
        break;
      }
      case "chess": {
        // Se piensa sentado, pero solo si hay silla: nunca en el aire.
        const chair = this.spots.filter((s) => s.item.kind === "chair" && Math.hypot(s.x - spot.x, s.z - spot.z) < 1.7 && isFree(officeSeats(s.item, player.x, player.z)[0], this.bodies))
          .sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
        if (chair) this.sitOn(chair.item, officeSeats(chair.item, player.x, player.z)[0]);
        this.say("Ajedrez", pick(CALM_THOUGHTS), 5.5);
        audio.office("bowl");
        break;
      }
      case "art": {
        const { art } = spot;
        if (art?.isPoster && art.posterType) this.say("Cartel", POSTER_LESSONS[art.posterType], 6);
        else if (art) this.say("Cuadro", pick(ART_THOUGHTS[artMotif(art)]), 5);
        break;
      }
      case "mail": this.say("Correo", pick(MAILS), 4.4); break;
      case "fridge": this.say("Nevera", pick(FRIDGE_NOTES), 4); audio.sfx("thud", 0.4); break;
      case "disco": audio.office("disco"); break;
      case "lamp":
        if (!this.lit.delete(spot.item.id)) this.lit.add(spot.item.id);
        audio.sfx("click", 0.9);
        break;
    }
  }

  /** Se acuesta en la cama más cercana del sitio. Falso si no hay ninguna. */
  turnIn(): boolean {
    const { player } = this.host;
    const [bed] = this.spots.filter((s) => s.kind === "rest").sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z));
    if (!bed) return false;
    Object.assign(player, this.exitFrom(bed.item));
    this.start(bed);
    return true;
  }

  /** Pide dejarlo. De una silla se baja con un saltito, por delante si hay sitio. */
  leave(toward?: { x: number; z: number }) {
    if (!this.seat) { this.stop(); return; }
    if (this.hop) return;
    const { player } = this.host;
    const to = this.exitFrom(this.seat, toward);
    this.hop = { from: { x: player.x, z: player.z, lift: this.lift, facing: player.facing }, to: { ...to, lift: 0, facing: Math.atan2(to.x - player.x, to.z - player.z) }, t: 0, leaving: true };
    this.host.audio.sfx("step", 0.7);
  }

  /** Mando en el asiento: se corre al sitio de ese lado o, si no lo hay, se levanta. */
  steer(dx: number, dz: number) {
    const push = Math.hypot(dx, dz);
    if (push < 0.25) { this.steady = true; return; }
    if (!this.seat) { if (push > 0.35) this.leave(); return; }
    if (this.hop || !this.steady || push < 0.45) return;
    this.steady = false;
    const { player, audio } = this.host;
    const next = freeSeats(officeSeats(this.seat, player.x, player.z), this.bodies).find((seat) => {
      const d = Math.hypot(seat.x - player.x, seat.z - player.z);
      return d > 0.2 && d < 1.1 && ((seat.x - player.x) * dx + (seat.z - player.z) * dz) / (d * push) > 0.72;
    });
    if (!next) { this.leave({ x: dx / push, z: dz / push }); return; }
    this.hop = { from: { x: player.x, z: player.z, lift: this.lift, facing: player.facing }, to: next, t: 0, leaving: false };
    audio.sfx("thud", 0.2);
  }

  private exitFrom(item: FurnitureDef, toward?: { x: number; z: number }) {
    const colliders = this.host.colliders();
    const { player } = this.host, { bodies } = this;
    const open = (at: { x: number; z: number }) => !blocksPoint(colliders, at.x, at.z, 0.3) && isFree(at, bodies);
    if (toward) for (const reach of [0.8, 0.95]) {
      const at = { x: player.x + toward.x * reach, z: player.z + toward.z * reach };
      if (open(at)) return at;
    }
    if (SOFAS.has(item.kind)) {
      const at = { x: player.x + Math.sin(item.rot) * 0.85, z: player.z + Math.cos(item.rot) * 0.85 };
      if (open(at)) return at;
    }
    for (const reach of [0.62, 0.75, 0.9]) for (const turn of [0, 0.8, -0.8, Math.PI / 2, -Math.PI / 2, Math.PI]) {
      const at = { x: item.x + Math.sin(item.rot + turn) * reach, z: item.z + Math.cos(item.rot + turn) * reach };
      if (open(at)) return at;
    }
    // Sin hueco libre se vuelve por donde se vino, nunca a la otra punta del piso.
    if (this.cameFrom && !blocksPoint(colliders, this.cameFrom.x, this.cameFrom.z, 0.2)) return { ...this.cameFrom };
    return { x: this.host.level.playerStart.x, z: this.host.level.playerStart.z };
  }

  /** Suelta lo que se esté haciendo, sin más. */
  stop() {
    if (this.seat && (this.lift > 0 || this.hop && !this.hop.leaving)) Object.assign(this.host.player, this.exitFrom(this.seat));
    this.seat = null;
    this.hop = null;
    this.spot = null;
    this.lift = 0;
    this.food?.removeFromParent();
    this.food = null;
    for (const item of this.trash) item.dispose();
    this.trash = [];
  }

  pose(): OfficePose | null {
    if (!this.spot) return null;
    const { kind } = this.spot;
    return {
      sit: kind !== "rest" && this.seat !== null && !this.hop?.leaving && this.lift > 0.3,
      lie: kind === "rest" && !this.hop && this.time < NAP.wake,
      dancing: kind === "disco" || kind === "tower" && TOWER_PLAYS[this.spot.item.kind].move === "dance",
      eating: kind === "cookie" && this.time > 0.5 || kind === "cook" && this.time > 3.1 || kind === "coffee" && this.time > 0.8 && this.time % 1.6 < 0.7,
      reach: kind === "tower" && TOWER_PLAYS[this.spot.item.kind].move === "reach" || kind === "warm" || kind === "coffee" || kind === "gear" || kind === "stew" || kind === "plant" || kind === "files" || kind === "mail" || kind === "cook" && this.time <= 3.1,
    };
  }

  /** Lo que se hace ahora con las patas, si tiene movimiento propio. */
  get doing(): { verb: Verb; time: number; span: number } | null {
    if (!this.spot || this.seat) return null;
    const { kind, item } = this.spot;
    const verb = kind === "tower" ? TOWER_VERBS[item.kind] : kind === "cook" && this.time > 3.1 ? undefined : VERBS[kind];
    if (!verb) return null;
    const span = kind === "tower" ? TOWER_PLAYS[item.kind].span : kind === "cook" ? 3.1 : Math.max(SPAN[kind], kind === "lamp" ? 0 : MOVES[verb].span);
    return this.time < span ? { verb, time: this.time, span } : null;
  }

  update(dt: number) {
    if (!this.spot) return;
    this.time += dt;
    this.cue -= dt;
    const { host, time } = this;
    const { kind, item, x, z } = this.spot;
    const { player, audio } = host;
    const beat = (every: number) => {
      if (this.cue > 0) return false;
      this.cue = every;
      return true;
    };
    const top = item.h;
    if (this.hop) {
      const { hop } = this;
      hop.t = Math.min(1, hop.t + dt / 0.42);
      const k = hop.t * hop.t * (3 - 2 * hop.t);
      player.x = hop.from.x + (hop.to.x - hop.from.x) * k;
      player.z = hop.from.z + (hop.to.z - hop.from.z) * k;
      this.lift = hop.from.lift + (hop.to.lift - hop.from.lift) * k + Math.sin(k * Math.PI) * 0.2;
      const turn = hop.to.facing - hop.from.facing;
      player.facing = hop.from.facing + Math.atan2(Math.sin(turn), Math.cos(turn)) * k;
      if (hop.t < 1) return;
      this.hop = null;
      if (!hop.leaving) {
        this.lift = hop.to.lift;
        audio.sfx("thud", 0.3);
      } else {
        this.lift = 0;
        this.seat = null;
        this.stop();
        return;
      }
    }
    if (kind === "rest") {
      this.food!.visible = time > 0.8 && time < NAP.wake;
      if (time > NAP.doze && time < NAP.wake && beat(0.55)) host.puffs.spawn(player.x - Math.sin(player.facing) * 0.6, this.lift + 0.35, player.z - Math.cos(player.facing) * 0.6, 0.12, 0.32, 0, 1.3, 0xffffff, 0.04, 0.12, 0.5);
      if (time >= NAP.turn && time - dt < NAP.turn) host.rest?.();
      if (time >= SPAN.rest) this.leave();
      return;
    }
    if (kind === "coffee" && this.food) {
      const sip = time > 0.8 && time % 1.6 < 0.7 ? 0.14 : 0;
      this.food.position.set(player.x + Math.sin(player.facing) * (0.42 - sip), 0.62 + sip, player.z + Math.cos(player.facing) * (0.42 - sip));
      if (beat(0.22)) host.puffs.spawn(this.food.position.x, 0.75 + sip, this.food.position.z, rand(-0.05, 0.05), 0.35, rand(-0.05, 0.05), 0.9, 0xffffff, 0.05, 0.16, 0.45);
    } else if (kind === "warm") {
      if (beat(0.35)) host.puffs.spawn(player.x + rand(-0.2, 0.2), 0.7, player.z + rand(-0.2, 0.2), 0, 0.3, 0, 1.2, 0xffc98a, 0.06, 0.2, 0.35);
      host.fx.glow(player.x, 0.08, player.z, 2.4 + Math.sin(time * 5) * 0.12, 0.3, true);
    } else if (kind === "tower") {
      const play = TOWER_PLAYS[item.kind];
      const near = play.move === "still" || play.puff === "drops" && play.move === "dance" ? player : { x, z };
      if (play.puff === "drops" && beat(0.05)) host.water.spawn(near.x + rand(-0.18, 0.18), play.move === "still" ? 1.7 : top + 0.25, near.z + rand(-0.18, 0.18), 0, -1.4, 0, 0.6, 0xaee4f5, 0.06, 0.05, 1);
      else if (play.puff && play.puff !== "drops" && beat(0.2)) host.puffs.spawn(x + rand(-0.3, 0.3), top + 0.1, z + rand(-0.2, 0.2), rand(-0.1, 0.1), 0.5, rand(-0.1, 0.1), 1.1, play.puff === "gleam" ? 0xffe08a : play.puff === "smoke" ? 0xb9b4ae : 0xffffff, play.puff === "gleam" ? 0.05 : 0.12, play.puff === "gleam" ? 0.02 : 0.4, play.puff === "gleam" ? 0.9 : 0.4);
      if (play.move === "dance" && time % 0.44 < dt) audio.sfx(play.sound, 0.35);
    } else if (kind === "stew") {
      if (beat(0.18)) host.puffs.spawn(x + rand(-0.4, 0.4), top + 0.1, z + rand(-0.4, 0.4), rand(-0.1, 0.1), 0.7, rand(-0.1, 0.1), 1.2, 0xfff6e4, 0.14, 0.4, 0.2);
      if (time % 1.4 < dt) audio.office("bubbles");
    } else if (kind === "cook" && this.food) {
      if (time < 3.1) {
        // Dos volteretas y a la boca.
        const hop = (time % 1.5) / 1.5;
        this.food.position.set(x + (player.x - x) * 0.25, top + 0.12 + Math.sin(hop * Math.PI) * 0.85, z + (player.z - z) * 0.25);
        this.food.rotation.x = hop * Math.PI * 2;
        if (beat(1.5)) audio.office("flip");
        if (Math.random() < dt * 6) host.puffs.spawn(x, top + 0.2, z, rand(-0.1, 0.1), 0.6, rand(-0.1, 0.1), 0.9, 0xfff3df, 0.16, 0.5, 0.4);
      } else this.bite(dt, 0.45);
    } else if (kind === "cookie") this.bite(dt, 0.45);
    else if (kind === "disco") {
      for (let i = 0; i < 5; i++) {
        const a = time * 1.6 + (i / 5) * Math.PI * 2;
        host.fx.glow(x + Math.cos(a) * 1.5, 0.07, z + Math.sin(a) * 1.5, 1.5 + Math.sin(time * 9 + i) * 0.3, 0.5, true);
      }
      if (beat(0.24)) {
        const a = Math.random() * Math.PI * 2;
        host.confetti.spawn(x + Math.cos(a) * 0.4, top + 0.2, z + Math.sin(a) * 0.4, Math.cos(a) * 0.9, rand(1, 2), Math.sin(a) * 0.9, 1.1, pick(DISCO), 0.13, 0.05, 0.8);
      }
    } else if (kind === "plant") {
      if (beat(0.05)) host.water.spawn(x + rand(-0.12, 0.12), top + 0.55, z + rand(-0.12, 0.12), 0, -0.4, 0, 0.7, 0xaee4f5, 0.07, 0.05, 1);
      if (time - dt <= 0) audio.office("bubbles");
    } else if (kind === "cooler") {
      if (time - dt <= 0) audio.office("bubbles");
      if (beat(0.17)) this.bubbles.emit(x + rand(-0.14, 0.14), top * 0.85, z + rand(-0.14, 0.14));
    } else if (kind === "papers" || kind === "files") {
      if (beat(kind === "papers" ? 0.3 : 0.2)) {
        this.sheet(x, top + 0.1, z);
        audio.office("page");
      }
    } else if (kind === "mail" && beat(0.16)) audio.sfx("click", 0.25);
    if (time >= (kind === "tower" ? TOWER_PLAYS[item.kind].span : SPAN[kind])) { if (this.seat) this.leave(); else this.stop(); }
  }

  /** Con el cuerpo ya animado: la taza o el bocado, entre las patas. */
  grip(rig: Holder) {
    const { food, spot, time } = this;
    if (!food || !spot) return;
    if (spot.kind === "coffee") {
      const c = (time - 0.8) % 1.9 / 1.9, k = time < 0.8 ? 0 : Math.sin(Math.min(1, c / 0.72) * Math.PI);
      const hold = cupHold(0.075, 0.06);
      carry(rig, food, hold, k * k * (3 - 2 * k)); grasp(rig, food, hold);
    } else if (spot.kind === "cookie" && time > 0.5 || spot.kind === "cook" && time > 3.1) {
      const wide = spot.kind === "cook" ? 0.15 : 0.085, hold: Hold = { half: wide, drop: 0, tip: [0, 0.02, -wide], rest: 0.5, bite: 0.5, deep: 0.05 };
      carry(rig, food, hold, 0.86 + Math.sin(time * 9) * 0.06); grasp(rig, food, hold);
    }
  }
  private bite(dt: number, height: number) {
    const { player } = this.host;
    if (!this.food) return;
    this.food.position.set(player.x + Math.sin(player.facing) * 0.36, height + 0.42, player.z + Math.cos(player.facing) * 0.36);
    this.food.rotation.set(1.1, player.facing, 0);
    const left = Math.max(0.05, 1 - Math.max(0, this.time - (this.spot!.kind === "cook" ? 3.1 : 0.5)) / 1.5);
    this.food.scale.setScalar(left);
    if (this.time % 0.42 < dt) this.host.audio.sfx("eat", 0.6);
  }

  private say(name: string, text: string, left: number) {
    this.note = { name, text, left };
  }

  private piece(geometry: THREE.BufferGeometry, color: string, parent: THREE.Object3D = this.props) {
    const material = new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);
    this.trash.push(geometry, material);
    parent.add(mesh);
    return mesh;
  }

  /** Una hoja que salta, revolotea y se desvanece antes de tocar el suelo. */
  private sheet(x: number, y: number, z: number) {
    if (this.sheets.length > 14) return;
    const mesh = new THREE.Mesh(this.sheetGeo, new THREE.MeshBasicMaterial({ color: "#fffaf0", side: THREE.DoubleSide, transparent: true }));
    mesh.position.set(x, y, z);
    this.props.add(mesh);
    this.sheets.push({ mesh, vx: rand(-0.9, 0.9), vy: rand(1.7, 2.5), vz: rand(-0.9, 0.9), age: 0, spin: rand(-6, 6) });
  }

  /** Lo que sigue vivo aunque no se toque nada: lámparas encendidas y papeles. */
  ambient(dt: number) {
    if (this.note && (this.note.left -= dt) <= 0) this.note = null;
    this.bubbles.update(dt);
    for (const { item } of this.spots) {
      if (!this.lit.has(item.id)) continue;
      this.host.fx.glow(item.x, 0.06, item.z, 4.2, 0.42, true);
      this.host.fx.glow(item.x, 1.1, item.z, 0.9, 0.5);
    }
    this.sheets = this.sheets.filter((sheet) => {
      sheet.age += dt;
      sheet.vy -= 2.6 * dt;
      const { mesh } = sheet;
      mesh.position.x += sheet.vx * dt;
      mesh.position.y += Math.max(-0.5, sheet.vy) * dt;
      mesh.position.z += sheet.vz * dt;
      mesh.rotation.set(Math.sin(sheet.age * 5) * 0.8, sheet.age * sheet.spin, Math.cos(sheet.age * 4) * 0.5);
      (mesh.material as THREE.MeshBasicMaterial).opacity = Math.min(1, (1.5 - sheet.age) * 2.5);
      if (sheet.age < 1.5) return true;
      mesh.removeFromParent();
      (mesh.material as THREE.Material).dispose();
      return false;
    });
  }

  // --------------------------------------------------------------- oficinistas
  /** Mueve a quien trabaja. Devuelve true si ahora mismo está con las patas en la faena. */
  work(id: string, worker: Worker, dt: number, likes?: ReadonlySet<string>): boolean {
    const job = this.jobs.get(id) ?? this.assign(id, worker, likes);
    if (job.wait > 0) {
      job.wait -= dt;
      this.brake(worker, dt);
      if (job.wait <= 0) this.assign(id, worker, likes);
      return false;
    }
    const target = job.path[job.cursor];
    if (target) {
      const dx = target.x - worker.x;
      const dz = target.z - worker.z;
      const d = Math.hypot(dx, dz);
      const move = PACE * dt;
      if (d <= move) {
        worker.x = target.x;
        worker.z = target.z;
        job.cursor++;
      } else {
        // El camino ya esquiva muebles y escombros: basta con seguirlo.
        worker.vx = (dx / d) * PACE;
        worker.vz = (dz / d) * PACE;
        worker.x += worker.vx * dt;
        worker.z += worker.vz * dt;
      }
      return false;
    }
    this.brake(worker, dt);
    let turn = job.facing - worker.facing;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    worker.facing += turn * Math.min(1, dt * 8);
    job.left -= dt;
    if (job.left <= 0) {
      this.assign(id, worker, likes);
      return false;
    }
    const busy = Math.sin(job.left * 1.15 + worker.seed * 6) > -0.35;
    job.cue -= dt;
    if (busy && job.cue <= 0 && job.item) {
      job.cue = rand(1.6, 3.4);
      const { kind, x, z, h } = job.item;
      const heard = this.host.hearing(x, z, 3);
      if (kind === "printer" || kind === "cabinet") {
        this.sheet(x, h + 0.1, z);
        if (heard > 0.05) this.host.audio.office("page", heard * 0.5);
      } else if (kind === "plant") for (let i = 0; i < 5; i++) this.host.water.spawn(x + rand(-0.1, 0.1), h + 0.5, z + rand(-0.1, 0.1), 0, -0.3, 0, 0.7, 0xaee4f5, 0.06, 0.05, 1);
      else if (kind === "desk" && heard > 0.05) this.host.audio.sfx("click", 0.25 * heard);
    }
    return busy;
  }

  /** Mueble en el que alguien está ahora mismo. */
  itemOf(id: string): FurnitureDef | null {
    const job = this.jobs.get(id);
    return job && job.cursor >= job.path.length ? job.item : null;
  }

  private brake(worker: Worker, dt: number) {
    worker.vx *= Math.exp(-14 * dt);
    worker.vz *= Math.exp(-14 * dt);
  }

  /** Elige sala y puesto: primero una cercana; después, donde caiga. */
  private assign(id: string, worker: Worker, likes?: ReadonlySet<string>): Job {
    const suits = (f: FurnitureDef) => f.elevation === undefined && (likes ? likes.has(f.kind) : WORKPLACES.includes(f.kind));
    const { level } = this.host;
    const colliders = this.host.colliders();
    const before = this.jobs.get(id);
    const taken = new Set([...this.jobs].filter(([key]) => key !== id).map(([, job]) => job.item?.id));
    const far = (room: number) => {
      const r = level.rooms.find((item) => item.id === room)!;
      return Math.hypot((r.x0 + r.x1) / 2 - worker.x, (r.z0 + r.z1) / 2 - worker.z);
    };
    const rooms = [...new Set(level.furniture.filter(suits).map((f) => f.room))]
      .filter((room) => room !== before?.room && level.rooms.some((r) => r.id === room));
    if (!before) rooms.sort((a, b) => far(a) - far(b));
    const pool = before ? rooms : rooms.slice(0, 4);
    const calls = likes ? [] : this.host.needy?.() ?? [];
    for (let attempt = 0; attempt < 4 && pool.length; attempt++) {
      const call = pool.findIndex((room) => calls.includes(room));
      const room = pool.splice(attempt === 0 && call >= 0 ? call : Math.floor(Math.random() * pool.length), 1)[0];
      const items = level.furniture.filter((f) => f.room === room && suits(f) && !taken.has(f.id));
      const item = items.length ? pick(items) : null;
      const at = item && this.standAt(item, colliders);
      const path = at && findPath(level, worker, at, colliders);
      if (!item || !at || !path) continue;
      const job: Job = { item, room, path: [...path.slice(1), at], cursor: 0, facing: Math.atan2(item.x - at.x, item.z - at.z), left: SHIFT_SECONDS, wait: 0, cue: 1 };
      this.jobs.set(id, job);
      return job;
    }
    const idle: Job = { item: null, room: before?.room ?? -1, path: [], cursor: 0, facing: worker.facing, left: 0, wait: 1.5 + Math.random(), cue: 0 };
    this.jobs.set(id, idle);
    return idle;
  }

  /** Sitio libre pegado al mueble; de frente, si se puede. */
  private standAt(item: FurnitureDef, colliders: Rect[]) {
    const { w, d } = box(item);
    for (const turn of [0, Math.PI / 2, -Math.PI / 2, Math.PI]) {
      const a = item.rot + turn;
      const reach = (Math.abs(Math.sin(a)) > 0.5 ? w : d) / 2 + 0.42;
      const at = { x: item.x + Math.sin(a) * reach, z: item.z + Math.cos(a) * reach };
      const room = this.host.level.rooms.find((r) => r.id === item.room);
      if (room && (at.x < room.x0 + 0.3 || at.x > room.x1 - 0.3 || at.z < room.z0 + 0.3 || at.z > room.z1 - 0.3)) continue;
      if (!blocksPoint(colliders, at.x, at.z, 0.26)) return at;
    }
    return null;
  }

  /** Tocar la nota la cierra. */
  skipCaption() { this.note = null; }

  dispose() {
    this.bubbles.dispose();
    this.seat = null;
    this.spot = null;
    this.stop();
    for (const { mesh } of this.sheets) (mesh.material as THREE.Material).dispose();
    this.sheets = [];
    this.sheetGeo.dispose();
    this.props.removeFromParent();
  }
}
