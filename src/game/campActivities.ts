import * as THREE from "three";
import type { AudioEngine } from "./audio";
import type { Builder } from "./builder";
import { buildFurniture, TOWER_PLATFORM_Y } from "./furniture";
import type { FxLayer } from "./fx";
import type { HeroKind } from "./hero";
import type { FurnitureDef, LevelDef } from "./level";
import type { ParticlePool } from "./particles";
import { ARCHERY_RANGE, STREAM } from "./scenarioLevel";
import { CAMP_NIGHT_ASK, CARE_LINES, PAL_LINES, SIGHTS, WATCH_LINES } from "./campLines";
import { SCENE_NAMES } from "./moreLines";

/**
 * Ratos libres del Forestal: asar en la fogata, pescar, tirar con arco,
 * sentarse, subir a los miradores, navegar en canoa y acampar.
 * Este módulo lleva la lógica y sus objetos; el motor le presta el mundo.
 */
export type CampSpotKind = "fire" | "grill" | "archery" | "fishing" | "sit" | "tower" | "canoe" | "tent";
type Phase = "climb" | "perch" | "watch" | "descend" | "sail" | "sleep" | "roast" | "taste" | "bow" | "fish" | "sit" | "leave";

export interface ActivityHud {
  kind: CampSpotKind;
  /** Con false solo hay un comentario de quien acompaña: se sigue jugando. */
  active: boolean;
  view: "world" | "bow" | "binoculars";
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
  rangerLine: () => string;
  /** Personajes del mapa que se pueden reconocer con los binoculares. */
  people: () => Array<{ x: number; z: number; name: string }>;
  toggleNight: () => void;
  isNight: () => boolean;
}

export interface CampSpot { kind: CampSpotKind; x: number; z: number; reach: number; item: FurnitureDef }
export interface CampPose { eating: boolean; cheer: boolean; sit: boolean; hidden: boolean; walk: number }

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const TREAT: Record<HeroKind, { roast: string; fish: string; the: string }> = {
  mouse: { roast: "queso", fish: "un queso", the: "El queso" },
  rabbit: { roast: "zanahoria", fish: "una zanahoria", the: "La zanahoria" },
  fox: { roast: "malvavisco", fish: "una paleta helada", the: "El malvavisco" },
};
const ARROWS = 3;
/** Radio de cada anillo de la diana y lo que vale. */
export const RINGS = [[0.085, 10], [0.17, 8], [0.27, 6], [0.38, 4], [0.52, 2]] as const;
export const ringScore = (distance: number) => RINGS.find(([radius]) => distance <= radius)?.[1] ?? 0;
/** Margen, en segundos, para sacar la comida tras el «¡bum!» del humo. */
export const ROAST_WINDOW = 0.85;
/** Margen para tirar de la caña tras el chapoteo. */
export const BITE_WINDOW = 0.85;
export const roastResult = (heat: number, boom: number) => heat < boom ? "raw" as const : heat <= boom + ROAST_WINDOW ? "perfect" as const : "burnt" as const;

export function campSpots(level: LevelDef): CampSpot[] {
  const spots: CampSpot[] = [];
  for (const item of level.furniture) {
    const front = (k: number) => ({ x: item.x + Math.sin(item.rot) * k, z: item.z + Math.cos(item.rot) * k });
    if (item.kind === "campfire") spots.push({ kind: "fire", x: item.x, z: item.z, reach: 1.7, item });
    else if (item.kind === "grill") spots.push({ kind: "grill", x: item.x, z: item.z, reach: 1.55, item });
    else if (item.kind === "target") spots.push({ kind: "archery", ...front(1.2), reach: 1.8, item });
    else if (item.kind === "picnic") spots.push({ kind: "sit", x: item.x, z: item.z, reach: 1.6, item });
    else if (item.id.startsWith("forest-center-log") && !level.furniture.some((f) => f.variant === 4 && f.kind === "tent" && Math.hypot(f.x - item.x, f.z - item.z) < 3.4)) spots.push({ kind: "sit", x: item.x, z: item.z, reach: 1.1, item });
    else if (item.kind === "fishing") spots.push({ kind: "fishing", x: item.x, z: item.z, reach: 1.25, item });
    else if (item.kind === "canoe") spots.push({ kind: "canoe", x: item.x, z: item.z, reach: 1.75, item });
    else if (item.kind === "tower") spots.push({ kind: "tower", ...front(item.d / 2 + 0.5), reach: 1.05, item });
    else if (item.kind === "tent" && item.variant !== 4) spots.push({ kind: "tent", ...front(item.d / 2), reach: 1.45, item });
  }
  return spots;
}

export class CampLife {
  readonly spots: CampSpot[];
  /** Altura del personaje sobre el suelo (torres, bancos y canoa). */
  lift = 0;
  /** Cámara propia de las vistas en primera persona. */
  readonly eye = new THREE.PerspectiveCamera(38, 1, 0.12, 170);
  private lit = new Set<string>();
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
  private cast: "throw" | "wait" | "bite" | "rest" = "throw";
  private biteAt = 0;
  private twitchAt = 0;
  private bobber: THREE.Mesh | null = null;
  private line: THREE.Line | null = null;
  // Arco.
  private aim = { x: 0, y: 0 };
  private sway = { x: 0, y: 0 };
  private draw = 0;
  private arrowsLeft = 0;
  private score = 0;
  private bow: THREE.Group | null = null;
  private arrow: THREE.Group | null = null;
  private flight: { mesh: THREE.Group; from: THREE.Vector3; to: THREE.Vector3; t: number; points: number } | null = null;
  // Mirador.
  private yaw = 0;
  private pitch = 0;
  private zoom = false;
  private seen = "";
  private gaze = { id: "", time: 0 };
  // Canoa.
  private boat: THREE.Group | null = null;
  private paddle: THREE.Mesh | null = null;
  private legs: Array<{ x0: number; x1: number; z: number; time: number }> = [];
  private leg = 0;
  private lines = new Map<string, number>();

  constructor(private host: CampHost) {
    this.spots = campSpots(host.level);
    host.world.add(this.props);
  }

  get active() { return this.phase !== null; }
  get firstPerson() { return this.phase === "bow" || this.phase === "watch"; }
  /** Mientras se charla en la torre, el diálogo manda. */
  get perched() { return this.phase === "perch"; }
  private get ranger() { return SCENE_NAMES[this.spot?.item.id ?? ""] ?? "Guardabosques"; }

  pose(): CampPose {
    return {
      eating: this.phase === "taste" && this.time < 1.3 || this.nibble > 0,
      cheer: this.joy > 0 && !(this.phase === "taste" && this.time < 1.3),
      sit: this.phase === "sit" || this.phase === "sail",
      walk: this.phase === "climb" || this.phase === "descend" ? 0.6 : this.phase === "sleep" && this.time < 0.45 ? 0.5 : 0,
      hidden: this.firstPerson || (this.phase === "sleep" && this.time > 0.45),
    };
  }

  /** Lo que hace quien acompaña mientras tanto. */
  palPose(): "sit" | "cheer" | "dance" | "talk" | undefined {
    if (!this.phase) return undefined;
    if (this.caption && this.caption.name === this.host.pal()?.name && this.caption.revealed < this.caption.text.length) return "talk";
    if (this.joy > 0 && this.phase !== "sail") return "cheer";
    return this.phase === "sit" || this.phase === "sail" ? "sit" : undefined;
  }

  /** El sitio más cercano en el que se puede hacer algo. */
  near(x: number, z: number): { spot: CampSpot; label: string; distance: number } | null {
    let best: { spot: CampSpot; distance: number } | null = null;
    for (const spot of this.spots) {
      const distance = Math.hypot(spot.x - x, spot.z - z);
      if (distance < spot.reach && (!best || distance / spot.reach < best.distance / best.spot.reach)) best = { spot, distance };
    }
    return best && { ...best, label: this.label(best.spot) };
  }

  private label(spot: CampSpot): string {
    switch (spot.kind) {
      case "fire": return this.lit.has(spot.item.id) ? `Asar ${TREAT[this.host.heroKind()].roast}` : "Encender fogata";
      case "grill": return `Asar ${TREAT[this.host.heroKind()].roast}`;
      case "archery": return "Tirar con arco";
      case "fishing": return "Pescar";
      case "sit": return "Sentarse";
      case "tower": return "Subir a la torre";
      case "canoe": return "Navegar";
      case "tent": return "Acampar";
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

  // ------------------------------------------------------------------ empezar
  start(spot: CampSpot) {
    const { host } = this;
    const { player } = host;
    if (spot.kind === "fire" && !this.lit.has(spot.item.id)) {
      this.lit.add(spot.item.id);
      host.audio.sfx("spread", 0.3);
      for (let i = 0; i < 12; i++) host.embers.spawn(spot.x + rand(-0.2, 0.2), 0.3, spot.z + rand(-0.2, 0.2), rand(-0.6, 0.6), rand(0.8, 2), rand(-0.6, 0.6), 0.9, 0xffb347, 0.09, 0.02, 1);
      this.care("fire");
      return;
    }
    if (spot.kind === "tent") {
      this.spot = spot;
      host.ask(host.isNight() ? CAMP_NIGHT_ASK.night : CAMP_NIGHT_ASK.day, [{ id: "camp-sleep", label: "Sí, acampar" }, { id: "close", label: "Ahora no" }]);
      return;
    }
    this.spot = spot;
    this.begin();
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
    if (id === "camp-sleep") {
      host.closeTalk();
      this.begin();
      const { item } = this.spot!;
      host.player.facing = item.rot + Math.PI;
      this.set("sleep");
    } else if (id === "tower-watch") {
      host.closeTalk();
      this.startWatch();
    } else if (id === "tower-talk") {
      host.talkRanger(this.spot!.item.id, host.rangerLine(), [{ id: "tower-talk", label: "Cuéntame más" }, { id: "tower-watch", label: "Binoculares" }, { id: "tower-down", label: "Bajar" }]);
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
    if (this.phase === "watch") {
      this.host.fade();
      this.standOnTower();
      this.set("perch");
      this.rangerMenu(false);
    } else if (this.phase && ["roast", "taste", "bow", "fish", "sit"].includes(this.phase)) {
      const fire = (this.phase === "roast" || this.phase === "taste") && this.spot?.kind === "fire" ? this.spot : null;
      this.finish();
      if (fire) this.putOut(fire);
    }
  }

  /** Vuelve al suelo y a la vida normal. */
  finish(at?: { x: number; z: number }) {
    const { player, pal } = this.host;
    if (this.firstPerson) this.host.fade();
    const home = at ?? this.back;
    if (home) { player.x = home.x; player.z = home.z; }
    if (this.back && !at) player.facing = this.back.facing;
    const friend = pal();
    if (friend) {
      const spot = at ? this.beside(at.x, at.z, 0.9) : this.palBack;
      if (spot) { friend.x = spot.x; friend.z = spot.z; }
      friend.y = 0;
    }
    this.lift = 0;
    this.host.vests(false);
    this.phase = null;
    this.spot = null;
    this.back = this.palBack = null;
    this.result = null;
    this.caption = null;
    this.joy = 0;
    this.nibble = 0;
    this.clearProps();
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
    if (friend) this.comment(friend.name, this.next(topic, PAL_LINES[topic]), 1);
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

  private comment(name: string, text: string, voice: number) {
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
      if (!this.lit.has(spot.item.id)) continue;
      const s = 0.62 + Math.sin(time * 5 + spot.x) * 0.04;
      host.fx.flame(spot.x, 0.16, spot.z, 0.8 * s, 1.25 * s, 0.31, 0.8);
      host.fx.flame(spot.x + 0.13, 0.12, spot.z - 0.13, 0.5 * s, 0.8 * s, 0.77, 0.7);
      host.fx.glow(spot.x, 0.06, spot.z, host.isNight() ? 6.4 : 3.2, 0.36 + Math.sin(time * 9) * 0.04, true);
      if (Math.random() < dt * 5) host.embers.spawn(spot.x + rand(-0.2, 0.2), 0.4, spot.z + rand(-0.2, 0.2), rand(-0.3, 0.3), rand(0.7, 1.5), rand(-0.3, 0.3), rand(0.6, 1.2), 0xffa347, 0.07, 0.02, 1);
      const near = Math.hypot(host.player.x - spot.x, host.player.z - spot.z);
      if (near < 3.6 && Math.random() < dt * 2.4) host.audio.sfx("fire-ambient", (1 - near / 3.6) * 0.8);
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
        if (this.time > 0.6 && (Math.hypot(move.x, move.y) > 0.4 || this.pressed)) { this.finish(); break; }
        if (this.time > 3 && Math.floor(this.time / 11) !== Math.floor((this.time - dt) / 11)) { if (Math.random() < 0.45) this.nibble = 1.4; else this.say("sit"); }
        break;
      case "watch": this.watch(dt, move); break;
      case "sail": this.sail(dt); break;
      case "sleep": this.sleep(dt); break;
    }
    this.pressed = this.released = false;
    this.drag.x = this.drag.y = 0;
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
    if (Math.floor(k * 7) !== Math.floor(((this.time - this.step) / total) * 7)) audio.sfx("step", 0.7);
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
    this.yaw += this.drag.x * turn + -move.x * dt * turn * 0.9;
    this.pitch = clamp(this.pitch + this.drag.y * turn + move.y * dt * turn * 0.7, -0.62, 0.3);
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
    for (const [id, x, y, z, text] of SIGHTS) consider(id, x, y, z, () => text);
    for (const who of this.host.people()) consider(who.name, who.x, 0.6, who.z, () => `Mira, es ${who.name}. ${this.next("who", WATCH_LINES.people)}`);
    this.gaze = best.id === this.gaze.id ? { id: best.id, time: this.gaze.time + dt } : { id: best.id, time: 0 };
    const talking = this.caption && this.caption.revealed < this.caption.text.length;
    if (best.id && this.gaze.time > 0.35 && best.id !== this.seen && !talking) {
      this.seen = best.id;
      this.comment(this.ranger, best.text, 0.92);
    }
  }
  private actionTap = false;
  /** Botón de acción explícito (no un simple arrastre). */
  tapAction() {
    this.actionTap = true;
    this.pressed = true;
  }

  // ------------------------------------------------------------------ asar
  private startRoast() {
    const { player } = this.host;
    const { x, z, kind } = this.spot!;
    const front = Math.atan2(this.host.cameraDir.x, this.host.cameraDir.z);
    // De lado a la cámara: se ve la cara, el fuego y la comida.
    const at = this.beside(x, z, kind === "grill" ? 1.05 : 1.1, front + 1.95);
    player.x = at.x;
    player.z = at.z;
    player.facing = Math.atan2(x - at.x, z - at.z);
    const other = this.beside(x, z, 1.25, front - 1.95);
    this.placePal(other.x, other.z, Math.atan2(x - other.x, z - other.z));
    this.food = new THREE.Group();
    this.stick = this.mesh(this.props, new THREE.CylinderGeometry(0.014, 0.018, 1, 6), "#a8794f");
    this.newFood();
    if (kind === "fire") {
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
    const hand = new THREE.Vector3(player.x + Math.sin(player.facing) * 0.24, 0.52, player.z + Math.cos(player.facing) * 0.24);
    const cooking = this.held && this.time > 0.35;
    const goal = cooking ? new THREE.Vector3(x, top, z) : new THREE.Vector3(hand.x + (x - hand.x) * 0.42, top + 0.32, hand.z + (z - hand.z) * 0.42);
    if (this.time < 0.05) this.food.position.copy(goal);
    this.food.position.lerp(goal, Math.min(1, dt * 12));
    this.food.rotation.y += dt * (cooking ? 1.6 : 0.4);
    this.span(this.stick, hand, this.food.position);
    if (cooking) {
      this.heat += dt;
      this.smoke -= dt;
      if (this.smoke <= 0) {
        this.smoke = 0.3 - Math.min(0.16, (this.heat / this.boom) * 0.16);
        host.puffs.spawn(x + rand(-0.06, 0.06), top + 0.1, z + rand(-0.06, 0.06), rand(-0.1, 0.1), rand(0.6, 0.9), rand(-0.1, 0.1), 1.1, this.heat > this.boom + ROAST_WINDOW ? 0x3a322d : 0xd8d2c8, 0.09, 0.32, 0.5);
        if (Math.random() < 0.5) host.audio.sfx("fire-ambient", 0.5);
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
    const { player } = this.host;
    const { x, z } = this.spot!;
    const f = this.forward();
    // Al lado de la caña apoyada, mirando al agua.
    const side = this.host.blocked(x + 0.65, z - f.z * 0.15, 0.24) ? -0.65 : 0.65;
    player.x = x + side;
    player.z = z - f.z * 0.1;
    player.facing = Math.atan2(f.x, f.z);
    this.placePal(x - side * 1.2, z - f.z * 0.35, player.facing);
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
    this.care("fishStart");
    this.host.audio.sfx("bow", 0.4);
  }

  private fish(dt: number) {
    const { host } = this;
    const { player } = host;
    const f = this.forward();
    const pull = this.cast === "bite" ? Math.sin(this.time * 40) * 0.05 : 0;
    const hand = new THREE.Vector3(player.x + f.x * 0.26, 0.5, player.z + f.z * 0.26);
    const tip = new THREE.Vector3(player.x + f.x * 1.2, (this.cast === "bite" ? 1.12 : 1.36) + pull, player.z + f.z * 1.2);
    const float = { x: player.x + f.x * (this.spot!.z > 15 ? 1.3 : 2.35), z: player.z + f.z * (this.spot!.z > 15 ? 1.3 : 2.35) };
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
      if (this.pressed) this.land(float);
      else if (this.time > BITE_WINDOW) this.miss("¡Se escapó! Toca justo cuando chapotee.");
    } else {
      const k = clamp(this.time / 0.7, 0, 1);
      if (this.food) {
        this.food.position.set(float.x + (player.x - float.x) * k, 0.1 + k * 1.75 + Math.sin(k * Math.PI) * 0.7, float.z + (player.z - float.z) * k);
        this.food.rotation.y += dt * 3;
      }
      bobber.position.set(tip.x, tip.y - 0.35, tip.z);
      if (this.time > 1 && this.pressed || this.time > (this.food ? 5.5 : 2.2)) this.throwLine();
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
    this.food = this.treat();
    const big = Math.random() < 0.25;
    this.food.scale.setScalar(big ? 1.5 : 0.95);
    this.splash(from.x, from.z, 18);
    this.celebrate(`¡Pescaste ${TREAT[this.host.heroKind()].fish}${big ? " enorme" : ""}!`, "fishGood");
  }

  private miss(text: string) {
    this.cast = "rest";
    this.time = 0;
    this.result = { text, tone: "soft" };
    this.host.audio.sfx("splash", 0.25);
    this.say("fishMiss");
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
    const shake = 0.17 * (1 - this.draw * 0.35);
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

    if (this.held && !this.flight && !done && t > 0.4) this.draw = Math.min(1, this.draw + dt * 2.6);
    else if (this.released && this.draw > 0.45 && !this.flight && !done) this.loose(target, face);
    else if (!this.held) this.draw = Math.max(0, this.draw - dt * 6);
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
    this.score += shot.points;
    host.audio.sfx(shot.points ? "hit" : "thud", 0.8);
    navigator.vibrate?.(shot.points >= 8 ? [20, 30, 20] : 15);
    this.result = { text: shot.points === 10 ? "¡En el centro! +10" : shot.points ? `+${shot.points}` : "Fuera de la diana", tone: shot.points >= 6 ? "good" : "soft" };
    if (this.arrowsLeft === 0) {
      this.doneAt = this.time;
      const total = this.score;
      this.result = { text: `${total} de ${ARROWS * 10} puntos. ${total >= 26 ? "¡Ojo de halcón!" : total >= 16 ? "¡Buen pulso!" : "La próxima, más cerca."}`, tone: total >= 16 ? "good" : "soft" };
      if (total >= 16) host.audio.sfx("clear", 0.6);
      this.say(total >= 16 ? "bowGood" : "bowBad");
    } else if (shot.points === 10) this.say("bowGood");
  }
  private aimPoint: THREE.Vector3 | null = null;
  private doneAt = 0;

  private loose(target: THREE.Vector3, face: THREE.Vector3) {
    const mesh = this.makeArrow();
    this.props.add(mesh);
    const from = this.eye.localToWorld(new THREE.Vector3(0.1, -0.1, -0.9));
    const points = ringScore(target.distanceTo(face));
    // Lo que falla pasa de largo y se pierde entre la hierba.
    const to = points ? target.clone() : target.clone().lerp(from, -0.7).setY(0.1);
    if (points) to.lerp(from, 0.045);
    mesh.position.copy(from);
    mesh.lookAt(from.clone().multiplyScalar(2).sub(target));
    this.flight = { mesh, from, to, t: 0, points };
    this.arrowsLeft -= 1;
    this.draw = 0;
    this.host.audio.sfx("bow", 1);
  }

  /** Al terminar la ronda, todos lo celebran junto a la diana. */
  private finishBow() {
    const good = this.score >= 16;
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
  private startSit() {
    const { host } = this;
    const { item } = this.spot!;
    const { cameraDir, player } = host;
    if (item.kind === "log") {
      const front = Math.atan2(cameraDir.x, cameraDir.z);
      player.x = item.x - 0.4;
      player.z = item.z;
      player.facing = front;
      this.lift = item.h - 0.12;
      this.placePal(item.x + 0.45, item.z, front, item.h - 0.12);
    } else {
      // El banco del fondo: de cara a la mesa y a la cámara.
      const nx = Math.sin(item.rot);
      const nz = Math.cos(item.rot);
      const side = nx * cameraDir.x + nz * cameraDir.z > 0 ? -1 : 1;
      const at = (along: number) => ({ x: item.x + Math.cos(item.rot) * along + nx * side * item.d * 0.42, z: item.z - Math.sin(item.rot) * along + nz * side * item.d * 0.42 });
      const facing = Math.atan2(-nx * side, -nz * side);
      const me = at(-0.42);
      const other = at(0.45);
      player.x = me.x;
      player.z = me.z;
      player.facing = facing;
      this.lift = 0.34;
      this.placePal(other.x, other.z, facing, 0.34);
    }
    host.audio.sfx("thud", 0.4);
    this.set("sit");
    this.say("sit");
  }

  // ------------------------------------------------------------------ canoa
  private startCanoe() {
    const { host } = this;
    const { item } = this.spot!;
    const down = item.z < 15;
    if (down) {
      // Tramo del río hasta el siguiente puente y, tras la curva, el arroyo.
      const gaps = [[-26.8, -18.4], [-11.4, -3.6], [3.6, 11.4], [18.6, 26.8]];
      const gap = gaps.reduce((a, b) => Math.abs((a[0] + a[1]) / 2 - item.x) <= Math.abs((b[0] + b[1]) / 2 - item.x) ? a : b);
      this.legs = [{ x0: gap[0], x1: gap[1], z: -14, time: 3.4 }, { x0: 29, x1: 10.8, z: STREAM.z, time: 6 }];
    } else this.legs = [{ x0: 11, x1: 28, z: STREAM.z, time: 5.4 }, { x0: 11.4, x1: 6.4, z: -14, time: 2.8 }];
    this.leg = 0;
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
    const leg = this.legs[this.leg];
    const k = clamp(this.time / leg.time, 0, 1);
    const last = this.leg === this.legs.length - 1;
    // Sale con calma y, al llegar, frena.
    const e = last ? 1 - (1 - k) ** 1.7 : k ** 1.15;
    const x = leg.x0 + (leg.x1 - leg.x0) * e;
    const dir = Math.sign(leg.x1 - leg.x0);
    const z = leg.z + Math.sin(this.time * 1.1) * 0.07;
    const boat = this.boat!;
    boat.position.set(x, 0.02 + Math.sin(this.time * 2.2) * 0.025, z);
    boat.rotation.set(Math.sin(this.time * 1.9) * 0.04, dir > 0 ? 0 : Math.PI, 0);
    const stroke = this.time * 3;
    this.paddle!.position.set(-0.1, 0.72, 0.42);
    this.paddle!.rotation.set(-0.45, 0, Math.sin(stroke) * 0.55);
    const { player } = host;
    player.x = x - dir * 0.5;
    player.z = z;
    player.facing = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
    this.lift = 0.24 + boat.position.y;
    this.placePal(x + dir * 0.55, z, player.facing, this.lift);
    if (Math.floor(stroke / Math.PI) !== Math.floor((stroke - dt * 3) / Math.PI)) {
      host.audio.sfx("splash", 0.22);
      this.splash(x, z + 0.55, 5);
      host.ripple(x - dir * 1.3, z, 0.9);
    }
    if (k < 1) return;
    if (!last) {
      this.leg += 1;
      this.time = 0;
      host.fade();
      return;
    }
    const down = this.spot!.item.z < 15;
    host.fade();
    host.audio.sfx("splash", 0.4);
    const shore = down ? { x: 9.6, z: 20.3 } : { x: 6.4, z: -9.7 };
    this.finish(host.blocked(shore.x, shore.z, 0.3) ? this.beside(shore.x, shore.z, 0.8) : shore);
    this.say("arrive");
  }

  // ------------------------------------------------------------------ acampar
  private sleep(dt: number) {
    const { host } = this;
    const { item } = this.spot!;
    const k = clamp(this.time / 0.45, 0, 1);
    const mouth = { x: item.x + Math.sin(item.rot) * (item.d / 2 + 0.35), z: item.z + Math.cos(item.rot) * (item.d / 2 + 0.35) };
    host.player.x = this.back!.x + (mouth.x - this.back!.x) * k;
    host.player.z = this.back!.z + (mouth.z - this.back!.z) * k;
    if (this.time >= 1.5 && this.time - dt < 1.5) {
      host.fade();
      host.toggleNight();
      host.audio.sfx("rescue");
    }
    if (this.time > 2.2) {
      const out = { x: item.x + Math.sin(item.rot) * (item.d / 2 + 0.75), z: item.z + Math.cos(item.rot) * (item.d / 2 + 0.75) };
      this.finish(host.blocked(out.x, out.z, 0.3) ? this.beside(item.x, item.z, 2) : out);
      host.player.facing = item.rot;
      this.joy = 1.4;
      this.say(host.isNight() ? "night" : "morning");
    }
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
      case "fish":
        return { ...base, hint: this.cast === "wait" ? "Espera… y toca justo al chapotear." : this.cast === "bite" ? "¡AHORA!" : null, leave: "Recoger" };
      case "bow": {
        const point = this.aimPoint?.clone().project(this.eye);
        const done = this.arrowsLeft === 0 && !this.flight;
        return {
          ...base, view: "bow", leave: "Dejarlo",
          hint: done ? "Toca para volver." : this.draw > 0.45 ? "Suelta para disparar." : "Mantén, arrastra para apuntar y suelta.",
          arrows: { left: this.arrowsLeft, total: ARROWS, score: this.score },
          aim: point && !done ? { x: (point.x + 1) / 2, y: (1 - point.y) / 2 } : null,
          result: this.flight || this.draw > 0.1 ? null : this.result,
        };
      }
      case "watch": return { ...base, view: "binoculars", hint: this.time < 5 ? "Arrastra para mirar." : null, action: this.zoom ? "Alejar" : "Acercar", leave: "Soltar" };
      case "sit": return { ...base, hint: this.time < 3.5 ? "Toca para levantarte." : null, leave: "Levantarse" };
      default: return base;
    }
  }
}

const GOLD = new THREE.Color("#b8691f");
const CHAR = new THREE.Color("#241b17");
