import * as THREE from "three";
import { flameShape } from "./looks";
import { Liquid } from "./liquid";
import { pour } from "./pouring";
import type { ActivityHud } from "../rules/campActivities";
import { createHero, type HeroRig } from "../actors/hero";
import type { FurnitureDef, FurnitureKind } from "../world/level";
import { GEAR, Protection, type GearId } from "../sites/protection";
import { FOUNDRY_FURNITURE } from "../sites/foundryFurniture";
import { Arcade, clamp, rand, type ArcadeHost } from "./stage";

/** Los cuatro minijuegos pequeños de la Fundidora. Las reglas van aparte del dibujo. */
type Random = () => number;
const Q = Math.PI / 2;

abstract class SmelterGame extends Arcade {
  protected points = 0;
  protected queued = false;
  constructor(host: ArcadeHost, sky = "#3a2c33") { super(host, sky, [18, 44]); }
  tap() { if (this.over) super.tap(); else this.queued = true; }
  protected tapped() { const on = this.input.pressed || this.queued; this.queued = false; return on; }
  /** Nave de fondo: ladrillo, ventanucos naranjas y suelo de hormigón. */
  protected hall(back = -4) {
    const { builder: b } = this.host;
    this.bake((g) => {
      b.box(g, 0, -0.1, 2, 30, 0.2, 22, "#5b4a48");
      for (let i = 0; i < 40; i++) b.box(g, -9 + (i % 10) * 2 + (Math.floor(i / 10) % 2), 0.008, back + 1.2 + Math.floor(i / 10) * 1.7, 1.86, 0.016, 1.56, i % 3 ? "#65524e" : "#524340", false);
      b.box(g, 0, 3.4, back, 30, 7, 0.3, "#5d3f3a");
      for (let k = 0; k < 11; k++) for (let i = 0; i < 20; i++) if ((i * 7 + k * 5) % 4) b.box(g, (i - 9.5) * 1.1 + (k % 2) * 0.5, 0.35 + k * 0.56, back + 0.17, 1, 0.48, 0.04, ["#7a4b41", "#8a5448", "#6d433b"][(i + k) % 3], false);
      for (const x of [-6.5, 6.5]) { b.box(g, x, 3.8, back + 0.2, 2, 1.7, 0.06, "#e8894a", false); b.box(g, x, 3.8, back + 0.25, 0.1, 1.7, 0.05, "#3f2a28"); b.box(g, x, 3.8, back + 0.25, 2, 0.1, 0.05, "#3f2a28"); }
      b.box(g, 0, 0.36, back + 0.22, 30, 0.14, 0.06, "#f0c419");
    });
  }
  protected prop(kind: FurnitureKind, w: number, d: number, h: number, variant = 0) {
    return this.bake((g) => FOUNDRY_FURNITURE[kind]!(this.host.builder, g, { id: kind, kind, x: 0, z: 0, w, d, h, rot: 0, room: 0, burnable: false, variant } as FurnitureDef));
  }
  protected actor(x: number, z: number, turn = 0): HeroRig {
    const hero = createHero(this.host.mobile, this.host.heroId);
    this.keep(hero); hero.marker.visible = false; hero.gear(false);
    hero.root.position.set(x, 0, z); hero.root.rotation.y = turn; this.scene.add(hero.root);
    return hero;
  }
  protected act(hero: HeroRig, dt: number, working: boolean) { hero.animate({ speed: 0, spraying: working && !this.over, heat: false, cheer: this.over, blocked: false, dancing: false }, this.time, dt); }
  protected close(text: string, good: number, tell: [name: string, well: string, badly: string]) {
    const record = this.host.keep(this.id, this.points);
    this.finish(`${text}${record && this.points ? " ¡Récord!" : ""}`, this.points >= good);
    this.tell(tell[0], this.points >= good ? tell[1] : tell[2]);
  }
}

// ------------------------------------------------------- vístete para el calor
export const DRESS = { seconds: 45, wrong: 1.5, pause: 0.7 } as const;
/** Lo que pide cada compañero: ya lleva algo puesto, y algo está roto. Se viste de abajo arriba. */
export interface Outfit { worn: GearId[]; missing: GearId[] }
export function nextOutfit(n: number, random: Random = Math.random): Outfit {
  const need = clamp(2 + Math.floor(n / 2), 2, 5);
  const order = GEAR.map((g) => g.id);
  const missing = [...order].sort(() => random() - 0.5).slice(0, need);
  return { worn: order.filter((id) => !missing.includes(id)), missing: order.filter((id) => missing.includes(id)) };
}
export const dressPoints = (count: number, clean: boolean) => count * 2 + (clean ? count : 0);

export class SuitUp extends SmelterGame {
  readonly id = "dress" as const;
  readonly keys = { Digit1: "boots", Digit2: "apron", Digit3: "gloves", Digit4: "helmet", Digit5: "mask" };
  outfit: Outfit = { worn: [], missing: [] };
  private left: number = DRESS.seconds;
  private done = 0;
  private clean = true;
  private pause = 0;
  private cursor = 0;
  private way = 0;
  private hero: HeroRig;
  private wear: Protection;
  private pops = new Map<GearId, number>();
  private lamp: THREE.Mesh;

  constructor(host: ArcadeHost) {
    super(host, "#40343a");
    this.frame = { v: 32, h: 34 };
    this.shadeAt(0, 0, 5);
    this.hall(-2.6);
    const { builder: b } = host;
    for (const s of [-1, 1]) this.prop("suitrack", 2.4, 0.9, 1.9, s > 0 ? 1 : 0).position.set(s * 2.9, 0, -1.5);
    this.bake((g) => { b.cylinder(g, 0, 0.1, 0, 1.05, 0.2, "#4a505b"); b.cylinder(g, 0, 0.21, 0, 0.92, 0.04, "#f0c419"); b.cylinder(g, 0, 0.235, 0, 0.8, 0.03, "#77604f"); b.soft(g, 0, 3.35, -2.3, 2.4, 0.7, 0.12, "#f0c419", 0.05); b.soft(g, 0, 3.35, -2.22, 2.2, 0.5, 0.08, "#2f2a2c", 0.03); });
    this.hero = this.actor(0, 0);
    this.hero.root.position.y = 0.25;
    this.hero.root.scale.setScalar(1.9);
    this.wear = new Protection(b, this.hero);
    this.lamp = new THREE.Mesh(this.keep(new THREE.SphereGeometry(0.16, 16, 10)), this.keep(new THREE.MeshBasicMaterial({ color: "#ff5a3a" }))); this.lamp.position.set(0, 3.35, -2.1); this.scene.add(this.lamp);
    this.camera.position.set(0, 2.5, 7.2); this.camera.lookAt(0, 1.25, 0);
    this.hint = "Ponte lo que falta, de los pies a la cabeza.";
    this.tell("Hebilla", "De abajo arriba, cariño: botas, delantal, guantes, casco y careta. Lo que ya llevas, no se repite.");
    this.next();
  }
  private next() {
    this.outfit = nextOutfit(this.done); this.clean = true;
    for (const { id } of GEAR) { this.wear.show(id, this.outfit.worn.includes(id)); this.pops.set(id, 0); }
  }
  hud(): ActivityHud { return { ...super.hud(), choices: this.over ? null : [{ label: "Equipo", items: GEAR.map((g, i) => ({ id: g.id, label: g.label, on: this.keyed && i === this.cursor })) }] }; }
  private keyed = false;
  choose(id: string) {
    const { outfit, host } = this;
    const want = GEAR.find((g) => g.id === id);
    if (this.over || this.pause > 0 || !want) return;
    if (id !== outfit.missing[0]) {
      this.clean = false; this.left = Math.max(0.1, this.left - DRESS.wrong);
      host.sfx("thud", 0.6); host.buzz(35);
      this.note(outfit.worn.includes(want.id) ? `${want.label}: ya está puesto.` : "Más abajo falta algo. De los pies a la cabeza.", false, 1);
      return;
    }
    outfit.missing.shift(); outfit.worn.push(want.id);
    this.wear.show(want.id, true); this.pops.set(want.id, 1);
    host.sfx("pickup", 0.5); host.buzz(10);
    if (outfit.missing.length) return;
    const count = clamp(2 + Math.floor(this.done / 2), 2, 5);
    const won = dressPoints(count, this.clean);
    this.points += won; this.done++; this.pause = DRESS.pause;
    host.sfx("clear", 0.5); this.note(`¡Equipo completo! +${won}`, true, 0.9);
    this.burst(0, 2.4, 0.5, ["#f0c419", "#fff3dc", "#5ff0a0"], 14, 2, 0.06);
  }
  protected play(dt: number) {
    const way = Math.abs(this.input.move.x) > 0.5 ? Math.sign(this.input.move.x) : 0;
    if (way && way !== this.way) { this.cursor = (this.cursor + way + 5) % 5; this.keyed = true; }
    this.way = way;
    if (this.tapped() && !this.input.at) { this.keyed = true; this.choose(GEAR[this.cursor].id); }
    this.act(this.hero, dt, false);
    for (const [id, pop] of this.pops) { const k = Math.max(0, pop - dt * 4); this.pops.set(id, k); this.wear.pop(id, 1 + Math.sin(k * Math.PI) * 0.1); }
    (this.lamp.material as THREE.MeshBasicMaterial).color.set(this.pause > 0 ? "#5ff0a0" : "#ff5a3a");
    if (this.over) return;
    if (this.time > 7) this.hint = null;
    if ((this.left -= dt) <= 0) { this.left = 0; this.close(`${this.done} equipos completos, ${this.points} puntos.`, 45, ["Hebilla", "Así sale una persona de aquí: entera y guapa.", "Con calma y en orden. El calor no perdona un cordón suelto."]); return; }
    if (this.pause > 0 && (this.pause -= dt) <= 0) this.next();
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Equipos", value: String(this.done) }, { label: "Puntos", value: String(this.points) }]; }
}

// ------------------------------------------------------------ colada perfecta
/** Pico de la cuchara de colada. */
const LADLE = new THREE.Vector3(0.94, 0.56, 0);
export const POURING = { molds: 7, rate: 0.62, lag: 0.16, band: 0.13 } as const;
export interface MoldGoal { from: number; to: number; speed: number }
export function moldGoal(n: number, random: Random = Math.random): MoldGoal {
  const band = POURING.band - n * 0.009;
  const from = 0.62 + random() * (0.94 - band - 0.62);
  return { from, to: from + band, speed: POURING.rate * (0.8 + n * 0.11) };
}
/** 12 en el centro, 7 dentro, 3 si falta poco; rebosar no da nada. */
export function pourPoints(level: number, { from, to }: Pick<MoldGoal, "from" | "to">): number {
  if (level > 1) return 0;
  if (level >= from && level <= to) return Math.abs(level - (from + to) / 2) < (to - from) * 0.22 ? 12 : 7;
  return level > from - 0.09 && level < to + 0.05 ? 3 : 0;
}
export class PerfectPour extends SmelterGame {
  readonly id = "cast" as const;
  goal: MoldGoal = moldGoal(0);
  level = 0;
  flow = 0;
  private n = 0;
  private phase: "in" | "pour" | "out" = "in";
  private wait = 0.8;
  private started = false;
  private best = 0;
  private ladle: THREE.Group;
  /** Horquilla y cable: la cuchara cuelga de la grúa. */
  private yoke: THREE.Group;
  private mold: THREE.Group;
  private metal: THREE.Mesh;
  private stream: Liquid;
  private zone: THREE.Mesh;
  private hero: HeroRig;

  constructor(host: ArcadeHost) {
    super(host);
    this.frame = { v: 36, h: 40 };
    this.shadeAt(0, 0, 6);
    this.hall();
    const { builder: b } = host;
    this.bake((g) => { b.soft(g, 0, 0.3, 0.2, 14, 0.5, 1.8, "#4a505b", 0.05); for (let i = 0; i < 14; i++) b.cylinder(g, -6.5 + i, 0.58, 0.2, 0.12, 1.7, "#8a929c").rotation.x = Q; b.box(g, 0, 4.9, -0.4, 16, 0.3, 0.5, "#e0b63f"); });
    this.mold = this.bake((g) => {
      // De frente es un corte: se ve subir el metal.
      b.soft(g, 0, 0.16, 0, 2, 0.3, 1.2, "#c9a66a", 0.05); for (const s of [-1, 1]) b.soft(g, s * 0.86, 0.86, 0, 0.3, 1.5, 1.2, "#c9a66a", 0.05); b.box(g, 0, 0.86, -0.5, 1.5, 1.4, 0.16, "#a98852"); b.box(g, 0, 0.32, 0, 1.44, 0.04, 1.1, "#8a6c3e");
    });
    this.metal = new THREE.Mesh(this.keep(new THREE.BoxGeometry(1.42, 1, 0.9)), this.keep(new THREE.MeshBasicMaterial({ color: "#ff8a2a" }))); this.mold.add(this.metal);
    this.zone = new THREE.Mesh(this.keep(new THREE.BoxGeometry(1.52, 1, 0.02)), this.keep(new THREE.MeshBasicMaterial({ color: "#5ff0a0", transparent: true, opacity: 0.5, depthWrite: false }))); this.mold.add(this.zone);
    this.ladle = this.bake((g) => { b.taper(g, 0, 0, 0, 0.72, 0.56, 1.1, "#4a4248", 18); b.hoop(g, 0, 0.5, 0, 0.72, 0.07, "#2f2a2c").rotation.x = Q; b.cylinder(g, 0, 0.46, 0, 0.62, 0.06, "#ffb03a"); b.taper(g, 0.74, 0.42, 0, 0.16, 0.1, 0.4, "#4a4248", 8).rotation.z = -1; for (const s of [-1, 1]) b.cylinder(g, 0, 0.05, s * 0.76, 0.09, 0.2, "#e0b63f").rotation.x = Q; });
    this.ladle.position.set(-1.05, 3.35, 0.2);
    this.yoke = this.bake((g) => { for (const s of [-1, 1]) b.box(g, 0, 0.5, s * 0.9, 0.12, 1.16, 0.06, "#e0b63f"); b.box(g, 0, 1.08, 0, 0.16, 0.12, 1.86, "#e0b63f"); b.cylinder(g, 0, 2.7, 0, 0.035, 3.2, "#2f2a2c"); });
    this.stream = this.keep(new Liquid({ color: "#ffb52e", hot: true })); this.scene.add(this.stream.group);
    const glow = new THREE.PointLight(0xff8a3a, 16, 10, 1.5); glow.position.set(0, 2.4, 2); this.scene.add(glow);
    this.hero = this.actor(-2.4, 1.9, 1);
    this.camera.position.set(0, 3.1, 7.8); this.camera.lookAt(0, 2, 0);
    this.hint = "Mantén para verter y suelta en la franja verde.";
    this.tell("Fragua", "Despacio y sin pausa. Al soltar, aún cae un hilo: cuenta con él. Y molde seco, siempre.");
    this.setup();
  }
  private setup() {
    this.goal = moldGoal(this.n); this.level = 0; this.flow = 0; this.started = false; this.phase = "in"; this.wait = 0.7;
    const { from, to } = this.goal; this.zone.position.set(0, 0.34 + (from + to) / 2 * 1.2, 0.56); this.zone.scale.y = (to - from) * 1.2;
  }
  press(down: boolean) { super.press(down); if (!down) this.queued = false; }
  protected action() { return "Verter"; }
  protected play(dt: number) {
    const { host, input } = this;
    this.act(this.hero, dt, this.flow > 0.05);
    const pouring = this.phase === "pour" && input.held && !this.over;
    if (pouring) this.started = true;
    this.flow = clamp(this.flow + (pouring ? dt : -dt) / POURING.lag, 0, 1);
    if (this.phase === "pour") {
      this.level += this.flow * this.goal.speed * dt;
      if (this.level > 1.02) { this.score(); host.sfx("boom", 0.35); this.burst(0, 2, 0.6, ["#ff8a2a", "#ffd35a", "#c9341a"], 22, 2.6, 0.08); }
      else if (this.started && !input.held && this.flow === 0) this.score();
    } else if (!this.over && (this.wait -= dt) <= 0) { if (this.phase === "in") this.phase = "pour"; else if (++this.n >= POURING.molds) this.end(); else this.setup(); }
    const slide = this.phase === "in" ? Math.max(0, this.wait / 0.7) ** 2 * 7 : this.phase === "out" ? -(Math.max(0, 1 - this.wait / 0.9) ** 2) * 7 : 0;
    this.mold.position.set(slide, 0.62, 0.2);
    const high = Math.max(0.001, Math.min(1.05, this.level) * 1.2);
    this.metal.scale.y = high; this.metal.position.set(0, 0.34 + high / 2, 0.08);
    (this.metal.material as THREE.MeshBasicMaterial).color.set(this.phase === "out" ? "#d9581f" : "#ff9a2e");
    const low = 0.96 + high;
    pour({ vessel: this.ladle, lip: LADLE, stream: this.stream, to: { x: 0, z: 0.2 }, surface: low, high: 3.3, tilt: -0.1 - this.flow * 0.75, flow: this.phase === "pour" ? this.flow : 0, wide: 0.06 + this.flow * 0.09, mouth: 0.4 }, dt, true);
    // Cuelga siempre a plomo, aunque la cuchara se incline.
    this.yoke.position.set(0, 0.05, 0).applyEuler(this.ladle.rotation).add(this.ladle.position);
    if (this.stream.landing && Math.random() < dt * 26) this.burst(0, low + 0.05, 0.5, ["#ffd35a", "#ff8a2a"], 1, 1.7, 0.035);
    if (this.stream.landing && Math.random() < dt * 5) host.nature("gust", 0.12);
  }
  private score() {
    const won = pourPoints(this.level, this.goal);
    this.points += won; this.best += won === 12 ? 1 : 0;
    this.phase = "out"; this.wait = 0.9; this.flow = 0;
    this.host.sfx(won >= 7 ? "pickup" : "thud", 0.6); this.host.buzz(won >= 7 ? 12 : 45);
    this.note(won === 12 ? "¡Pieza perfecta! +12" : won === 7 ? "¡Buena colada! +7" : won === 3 ? "Se puede limar. +3" : this.level > 1 ? "¡Rebosó!" : "Molde a medias.", won >= 7, 1.1);
  }
  private end() { this.close(`${this.best} piezas perfectas, ${this.points} puntos.`, 42, ["Fragua", "Ni una gota fuera. El molde te lo agradece.", "Suelta un poco antes. El metal siempre tiene la última palabra."]); }
  protected stats() { return [{ label: "Molde", value: `${Math.min(this.n + 1, POURING.molds)} de ${POURING.molds}` }, { label: "Perfectas", value: String(this.best) }, { label: "Puntos", value: String(this.points) }]; }
}

// ---------------------------------------------------------------- grúa puente
export const CRANE = { seconds: 60, speed: 3.4, accel: 5, long: 2.3, gravity: 9, damp: 0.42, calm: 0.17, reach: 0.42, half: 4.2 } as const;
export interface Swing { x: number; v: number; a: number; w: number }
/** Carro que se mueve y carga que se balancea detrás. */
export function stepCrane(s: Swing, want: number, dt: number) {
  const before = s.v;
  s.v += clamp(want * CRANE.speed - s.v, -CRANE.accel * dt, CRANE.accel * dt);
  s.x += s.v * dt;
  if (Math.abs(s.x) > CRANE.half) { s.x = clamp(s.x, -CRANE.half, CRANE.half); s.v = 0; }
  const push = (s.v - before) / Math.max(dt, 1e-4);
  s.w += (-CRANE.gravity / CRANE.long * Math.sin(s.a) - push / CRANE.long * Math.cos(s.a) - s.w * CRANE.damp) * dt;
  s.a += s.w * dt;
}
export const hookX = (s: Swing) => s.x + Math.sin(s.a) * CRANE.long;
export const canDrop = (s: Swing, goal: number) => Math.abs(hookX(s) - goal) < CRANE.reach && Math.abs(s.a) < CRANE.calm;
export const cranePoints = (s: Swing, goal: number, took: number) => 6 + (Math.abs(hookX(s) - goal) < 0.16 ? 4 : 0) + (took < 6 ? 3 : 0);
export class CraneRide extends SmelterGame {
  readonly id = "crane" as const;
  swing: Swing = { x: 0, v: 0, a: 0, w: 0 };
  goal = 2;
  private left: number = CRANE.seconds;
  private done = 0;
  private took = 0;
  private falling = 0;
  private trolley: THREE.Group;
  private rope: THREE.Mesh;
  private loads: THREE.Group[];
  private kind = 0;
  private pad: THREE.Group;
  private lamp: THREE.Mesh;

  constructor(host: ArcadeHost) {
    super(host);
    this.frame = { v: 38, h: 52 };
    this.shadeAt(0, 0, 7);
    this.hall();
    const { builder: b } = host;
    this.bake((g) => { b.soft(g, 0, 4.9, 0, 11.4, 0.4, 0.7, "#e0b63f", 0.05); for (let i = 0; i < 12; i++) b.box(g, -5.4 + i * 0.98, 4.9, 0.36, 0.4, 0.3, 0.02, "#2f2a2c", false).rotation.z = 0.5; for (const s of [-1, 1]) { b.soft(g, s * 5.6, 2.4, 0, 0.44, 5, 0.6, "#c99a2e", 0.05); b.soft(g, s * 5.6, 0.12, 0, 0.9, 0.24, 1.1, "#4a505b", 0.04); } });
    this.trolley = this.bake((g) => { b.soft(g, 0, 4.6, 0, 1, 0.4, 0.9, "#c1452f", 0.06); for (const s of [-1, 1]) b.cylinder(g, s * 0.32, 4.72, 0.4, 0.14, 0.12, "#2f2a2c").rotation.x = Q; });
    this.rope = new THREE.Mesh(this.keep(new THREE.CylinderGeometry(0.035, 0.035, 1, 6)), this.keep(new THREE.MeshLambertMaterial({ color: "#2f2a2c" }))); this.scene.add(this.rope);
    this.loads = [
      this.bake((g) => { for (let i = 0; i < 3; i++) b.soft(g, 0, -0.5 - i * 0.22, 0, 1 - i * 0.02, 0.2, 0.7, i % 2 ? "#b8c0c8" : "#d3dade", 0.04); b.hoop(g, 0, -0.22, 0, 0.14, 0.04, "#2f2a2c"); }),
      this.bake((g) => { b.taper(g, 0, -0.7, 0, 0.52, 0.2, 0.74, "#d8a23c", 18); b.cylinder(g, 0, -1.08, 0, 0.56, 0.08, "#b98329"); b.hoop(g, 0, -0.24, 0, 0.14, 0.04, "#2f2a2c"); }),
      this.bake((g) => { b.cylinder(g, 0, -0.76, 0, 0.5, 0.26, "#8f98a2").rotation.x = Q; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.soft(g, Math.cos(a) * 0.54, -0.76 + Math.sin(a) * 0.54, 0, 0.2, 0.2, 0.24, "#8f98a2", 0.03).rotation.z = a; } b.hoop(g, 0, -0.18, 0, 0.12, 0.04, "#2f2a2c"); }),
    ];
    this.pad = this.bake((g) => { b.soft(g, 0, 0.12, 0, 1.6, 0.24, 1.3, "#8a5f3d", 0.03); for (const s of [-1, 1]) b.box(g, s * 0.74, 0.25, 0, 0.1, 0.02, 1.3, "#f0c419", false); });
    this.lamp = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.5, 0.62, 30).rotateX(-Q)), this.keep(new THREE.MeshBasicMaterial({ color: "#ff5a3a" }))); this.scene.add(this.lamp);
    const hero = this.actor(-5, 2.4, 2.4); this.hero = hero;
    this.camera.position.set(0, 3.6, 9.4); this.camera.lookAt(0, 2.3, 0);
    this.hint = "Mueve la grúa, espera a que la carga se calme y suéltala en el palé.";
    this.tell("Limadura", "Arranca suave y frena antes. Debajo de una carga no se pone nadie. Ni yo, que quepo.");
    this.next();
  }
  private hero: HeroRig;
  private next() {
    this.kind = this.done % 3; this.took = 0; this.falling = 0;
    let to = rand(-3.8, 3.8);
    for (let i = 0; i < 20 && Math.abs(to - hookX(this.swing)) < 2.2; i++) to = rand(-3.8, 3.8);
    this.goal = to; this.pad.position.x = to;
    this.loads.forEach((l, i) => { l.visible = i === this.kind; });
  }
  protected action() { return "Soltar"; }
  protected play(dt: number) {
    const { swing: s, host, input } = this;
    this.act(this.hero, dt, Math.abs(s.v) > 0.3);
    const free = this.over || this.falling > 0;
    const drag = clamp(input.drag.x * 14, -1, 1);
    for (let i = 0; i < 2; i++) stepCrane(s, free ? 0 : clamp(input.move.x + drag, -1, 1), dt / 2);
    const hx = hookX(s); const hy = 4.4 - Math.cos(s.a) * CRANE.long;
    this.trolley.position.x = s.x;
    this.rope.position.set((s.x + hx) / 2, (4.4 + hy) / 2, 0); this.rope.scale.y = CRANE.long; this.rope.rotation.z = s.a;
    const load = this.loads[this.kind];
    const ok = canDrop(s, this.goal);
    (this.lamp.material as THREE.MeshBasicMaterial).color.set(ok ? "#5ff0a0" : Math.abs(hx - this.goal) < CRANE.reach ? "#ffd24a" : "#ff5a3a");
    this.lamp.position.set(this.goal, 0.27, 0.05);
    if (this.falling > 0) {
      this.falling -= dt;
      const k = clamp(1 - this.falling / 0.9, 0, 1);
      load.position.set(hx + (this.goal - hx) * k, hy - (hy - 1.36) * Math.min(1, k * 1.7) ** 2, 0); load.rotation.z = s.a * (1 - k);
      if (this.falling <= 0 && !this.over) this.next();
    } else { load.position.set(hx, hy, 0); load.rotation.z = s.a; }
    if (this.over) return;
    if ((this.left -= dt) <= 0) { this.left = 0; this.close(`${this.done} cargas en su sitio, ${this.points} puntos.`, 55, ["Limadura", "Ni un balanceo. Podrías llevar una sopa.", "La prisa balancea. Suéltalo cuando se aburra de moverse."]); return; }
    if (this.time > 8) this.hint = null;
    this.took += dt;
    const press = this.queued || input.pressed && !input.at;
    this.queued = false;
    if (!press || this.falling > 0) return;
    if (!ok) { host.sfx("thud", 0.5); host.buzz(30); this.note(Math.abs(hx - this.goal) < CRANE.reach ? "Aún se balancea. Espera." : "No está encima del palé.", false, 0.9); return; }
    const won = cranePoints(s, this.goal, this.took);
    this.points += won; this.done++; this.falling = 0.9;
    host.sfx("pickup", 0.6); host.buzz(14); this.note(won >= 13 ? `¡Al milímetro! +${won}` : `¡En su sitio! +${won}`, true, 0.9);
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Cargas", value: String(this.done) }, { label: "Puntos", value: String(this.points) }]; }
}

// ------------------------------------------------------------- manto de polvo
export const POWDER = { seconds: 55, n: 9, full: 1, rate: 2.5, fast: 5.2, regrow: 0.05 } as const;
/** Cuánto tapa cada pasada: con calma cubre; a lo loco, levanta la viruta. */
export const dustRate = (speed: number) => (speed > POWDER.fast ? -0.9 : POWDER.rate * (speed < 0.25 ? 0.55 : 1));
export function hotSpots(level: number, random: Random = Math.random): number[] {
  const cells = Array.from({ length: POWDER.n * POWDER.n }, () => 0);
  const spots = 1 + Math.min(3, level);
  for (let k = 0; k < spots; k++) {
    const [cx, cy, r] = [1.5 + random() * (POWDER.n - 4), 1.5 + random() * (POWDER.n - 4), 1.35 + random() * 0.7 + level * 0.08];
    cells.forEach((_, i) => { if (Math.hypot(i % POWDER.n - cx, Math.floor(i / POWDER.n) - cy) < r) cells[i] = 1; });
  }
  return cells;
}
export class PowderBlanket extends SmelterGame {
  readonly id = "powder" as const;
  hot: number[] = [];
  cover: number[] = [];
  private left: number = POWDER.seconds;
  private done = 0;
  private rest = 0;
  private spout = { x: 0, z: 0 };
  private seen = false;
  private hush = 0;
  private beat = 0;
  private tiles: THREE.InstancedMesh;
  private flames: THREE.InstancedMesh;
  private nozzle: THREE.Group;
  private lance: THREE.Mesh;
  private hero: HeroRig;

  constructor(host: ArcadeHost) {
    super(host, "#3a2c33");
    this.frame = { v: 40, h: 42 };
    this.shadeAt(0, 0, 6);
    this.hall(-4.6);
    const { builder: b } = host;
    this.bake((g) => { b.soft(g, 0, 0.3, 0, 5.2, 0.5, 5.2, "#4a505b", 0.06); b.box(g, 0, 0.56, 0, 4.8, 0.04, 4.8, "#6f737b"); for (const s of [-1, 1]) { b.soft(g, s * 2.55, 0.66, 0, 0.16, 0.26, 5.2, "#8f98a2", 0.03); b.soft(g, 0, 0.66, s * 2.55, 5.2, 0.26, 0.16, "#8f98a2", 0.03); } });
    const count = POWDER.n * POWDER.n;
    this.tiles = new THREE.InstancedMesh(this.keep(new THREE.IcosahedronGeometry(0.5, 0)), this.keep(new THREE.MeshLambertMaterial()), count);
    this.flames = new THREE.InstancedMesh(this.keep(flameShape(0.21, 0.85, ["#ffffff", "#ffe9a0", "#ff9a2e"])), this.keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.94 })), count);
    for (const m of [this.tiles, this.flames]) { m.frustumCulled = false; this.scene.add(this.keep(m)); }
    this.nozzle = this.bake((g) => { b.taper(g, 0, 1.5, 0, 0.26, 0.1, 0.5, "#2b2d33", 14); b.cylinder(g, 0, 1.95, 0, 0.07, 0.6, "#2b2d33"); b.hoop(g, 0, 1.24, 0, 0.27, 0.03, "#f0c419").rotation.x = Q; });
    this.hero = this.actor(-3.4, 1.6, 1.9);
    this.lance = new THREE.Mesh(this.keep(new THREE.CylinderGeometry(0.05, 0.05, 1, 10)), this.keep(new THREE.MeshLambertMaterial({ color: "#8f98a2" })));
    this.scene.add(this.lance);
    this.camera.position.set(0, 7, 6.4); this.camera.lookAt(0, 0.2, 0.2);
    this.hint = "Pasa despacio por encima del metal que arde. Con prisa, la viruta vuela.";
    this.tell("Felipe", "Capa suave. Como azúcar en un bizcocho que quiere matarte. Sin prisa.");
    this.next();
  }
  private next() { this.hot = hotSpots(this.done); this.cover = this.hot.map(() => 0); this.rest = 0; }
  protected play(dt: number) {
    const { input, host } = this;
    const last = { ...this.spout };
    if (input.at) {
      const dir = new THREE.Vector3(input.at.x / (0.5 * this.camera.aspect), -input.at.y * 2, 0.5).unproject(this.camera).sub(this.camera.position);
      const k = (0.6 - this.camera.position.y) / dir.y;
      this.spout.x = this.camera.position.x + dir.x * k; this.spout.z = this.camera.position.z + dir.z * k;
    } else { this.spout.x += input.move.x * 3 * dt; this.spout.z -= input.move.y * 3 * dt; }
    this.spout.x = clamp(this.spout.x, -2.4, 2.4); this.spout.z = clamp(this.spout.z, -2.4, 2.4);
    const working = !this.over && this.rest <= 0 && (input.held || !input.at && Math.hypot(input.move.x, input.move.y) > 0.15 || this.queued);
    const speed = this.seen && working ? Math.hypot(this.spout.x - last.x, this.spout.z - last.z) / Math.max(dt, 0.001) : 0;
    this.seen = working;
    this.act(this.hero, dt, working);
    this.nozzle.position.set(this.spout.x, 0, this.spout.z);
    // La lanza va de las manos a la boquilla, y quien la lleva se gira con ella.
    const { root } = this.hero, turn = Math.atan2(this.spout.x - root.position.x, this.spout.z - root.position.z);
    root.rotation.y = turn;
    const from = new THREE.Vector3(root.position.x + Math.sin(turn) * 0.38, 0.72, root.position.z + Math.cos(turn) * 0.38), to = new THREE.Vector3(this.spout.x, 2.2, this.spout.z);
    this.lance.position.copy(from).add(to).multiplyScalar(0.5);
    this.lance.scale.y = from.distanceTo(to);
    this.lance.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
    const { n } = POWDER; const step = 4.6 / n;
    let open = 0;
    this.hush = Math.max(0, this.hush - dt);
    this.hot.forEach((hot, i) => {
      if (!hot) return;
      const [x, z] = [(i % n - (n - 1) / 2) * step, (Math.floor(i / n) - (n - 1) / 2) * step];
      if (working && Math.hypot(x - this.spout.x, z - this.spout.z) < 0.72) this.cover[i] = clamp(this.cover[i] + dustRate(speed) * dt, 0, POWDER.full);
      else if (!this.over && this.rest <= 0 && this.cover[i] < 0.85) this.cover[i] = Math.max(0, this.cover[i] - POWDER.regrow * dt);
      if (this.cover[i] < 0.85) open++;
    });
    if (working) {
      if (speed > POWDER.fast) { this.burst(this.spout.x, 0.8, this.spout.z, ["#fff3d0", "#ffd35a", "#ffffff"], 3, 3, 0.05); if (!this.hush) { this.hush = 1.2; host.sfx("thud", 0.5); host.buzz(30); this.note("¡Más despacio! La viruta vuela", false, 0.9); } }
      else this.burst(this.spout.x, 1.1, this.spout.z, ["#f4ead2", "#e6d7ae"], 1, 0.6, 0.05, 7);
      if ((this.beat -= dt) <= 0) { this.beat = 0.28; host.nature("gust", 0.14); }
    }
    this.paint(step);
    this.queued = false;
    if (this.over) return;
    if ((this.left -= dt) <= 0) { this.left = 0; const part = this.hot.filter((h, i) => h && this.cover[i] >= 0.85).length; this.points += Math.floor(part / 3); this.close(`${this.done} fuegos cubiertos, ${this.points} puntos.`, 45, ["Felipe", "Correcto. Es el mayor elogio que tengo.", "El polvo cubre; la prisa destapa. Otra vez."]); return; }
    if (this.time > 8) this.hint = null;
    if (this.rest > 0) { if ((this.rest -= dt) <= 0) this.next(); return; }
    if (open) return;
    const won = 10 + Math.min(10, this.done * 2);
    this.points += won; this.done++; this.rest = 1;
    host.sfx("clear", 0.5); this.note(`¡Cubierto y enfriando! +${won}`, true, 1);
  }
  private paint(step: number) {
    const m = new THREE.Matrix4(); const q = new THREE.Quaternion(); const e = new THREE.Euler();
    const [bare, burning, dust, c] = [new THREE.Color("#7d828a"), new THREE.Color("#ff9a3a"), new THREE.Color("#efe3c4"), new THREE.Color()];
    let f = 0;
    this.hot.forEach((hot, i) => {
      const x = (i % POWDER.n - (POWDER.n - 1) / 2) * step, z = (Math.floor(i / POWDER.n) - (POWDER.n - 1) / 2) * step;
      const cover = this.cover[i]; const high = 0.24 + ((i * 37) % 10) * 0.012 + cover * 0.12;
      this.tiles.setMatrixAt(i, m.compose(new THREE.Vector3(x, 0.6, z), q.setFromEuler(e.set(0, i * 1.7, 0)), new THREE.Vector3(step * 1.15, high, step * 1.15)));
      this.tiles.setColorAt(i, hot ? c.copy(burning).lerp(dust, cover) : c.copy(bare));
      if (!hot || cover >= 0.85) return;
      const lick = (1 - cover) * (0.8 + Math.sin(this.time * 11 + i * 2.3) * 0.25);
      this.flames.setMatrixAt(f++, m.compose(new THREE.Vector3(x, 0.72 + lick * 0.3, z), q.setFromEuler(e.set(0, 0, Math.sin(this.time * 7 + i) * 0.1)), new THREE.Vector3(1, lick, 1)));
    });
    this.flames.count = f;
    this.tiles.instanceMatrix.needsUpdate = this.flames.instanceMatrix.needsUpdate = true;
    if (this.tiles.instanceColor) this.tiles.instanceColor.needsUpdate = true;
  }
  protected action() { return "Echar polvo"; }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Cubiertos", value: String(this.done) }, { label: "Puntos", value: String(this.points) }]; }
}
