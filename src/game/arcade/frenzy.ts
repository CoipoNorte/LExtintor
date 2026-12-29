import * as THREE from "three";
import type { ActivityHud, PadButtonHud } from "../rules/campActivities";
import { FUTURE_CAST } from "../actors/futureCast";
import { createHero, type HeroRig } from "../actors/hero";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { HEAT, isHeat, isOpen, bestOf, kitchenKey, KITCHENS, starsOf, starText, STEPS, totalStars, type Food, type FoodState, type Kitchen, type Tool } from "./kitchens";
import { dayCard, DayChallenge, dayRoll } from "./kitchenDay";
import { shareDayCard } from "../render/dayCard";
import { buildKitchenScene, type KitchenScene } from "./kitchenScenes";
import { Arcade, clamp, rand, type ArcadeHost } from "./stage";

/**
 * Cocina a la carrera: llegan pedidos y hay que cortar, cocinar, emplatar y
 * entregar antes de que se cansen de esperar. Tizón ayuda a picar. Lo que se
 * olvida al fuego se quema y prende: entonces, el extintor K, nunca agua.
 * Son ocho cocinas (`kitchens.ts`), cada una con su truco y sus tres estrellas.
 */
export type { Food, FoodState } from "./kitchens";
export type Held = { kind: "food"; food: Food; state: FoodState } | { kind: "plate"; foods: Food[] } | { kind: "ext" };
export type StationKind = "crate" | Tool | "plates" | "sink" | "window" | "bin" | "ext" | "counter";
export interface Station { kind: StationKind; food?: Food; item: Held | null; /** Corte o cocción hecha, de 0 en adelante. */ done: number; fire: number; /** Platos que quedan, si están contados: limpios en la pila, sucios en el lavaplatos. */ count?: number }
export interface Order { name: string; foods: Food[]; left: number; total: number }

export const FRENZY = { seconds: 150, chop: 1.6, wash: 1.3, wait: 58, speed: 4.6 };
const sameFoods = (a: readonly Food[], b: readonly Food[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
/** Lo que le falta a un alimento antes del plato; nada si ya está listo. */
export const nextTool = ({ food, state }: Extract<Held, { kind: "food" }>): Tool | undefined => (state === "raw" ? STEPS[food][0] : state === "cut" ? STEPS[food][1] : undefined);
/** Listo para el plato: ya pasó por todos sus pasos y no se quemó. */
export const ready = (item: Held | null): item is Extract<Held, { kind: "food" }> => item?.kind === "food" && item.state !== "burnt" && !nextTool(item);
/** Lo que vale servir: más por platos largos y por rapidez. */
export const orderScore = (order: Order) => 10 + order.foods.length * 4 + Math.round((order.left / order.total) * 10);

/** Coger o dejar algo. Devuelve lo que queda en las manos, o `served` con el pedido entregado. */
export function useStation(held: Held | null, st: Station, orders: Order[]): { held: Held | null; ok: boolean; served?: number } {
  const no = { held, ok: false };
  if (st.fire > 0) return no;
  const { item } = st;
  if (!held) {
    if (st.kind === "crate") return { held: { kind: "food", food: st.food!, state: "raw" }, ok: true };
    if (st.kind === "plates") {
      if (st.count === 0) return no;
      if (st.count !== undefined) st.count--;
      return { held: { kind: "plate", foods: [] }, ok: true };
    }
    if (!item) return no;
    if (isHeat(st.kind) && item.kind === "food" && nextTool(item)) return no;
    st.item = null; st.done = 0;
    return { held: item, ok: true };
  }
  if (st.kind === "bin") return held.kind === "food" ? { held: null, ok: true } : held.kind === "plate" && held.foods.length ? { held: { kind: "plate", foods: [] }, ok: true } : no;
  if (st.kind === "window") {
    if (held.kind !== "plate") return no;
    // Entre iguales, se entrega el que lleva más tiempo esperando.
    const match = orders.map((o, i) => ({ o, i })).filter(({ o }) => sameFoods(o.foods, held.foods)).sort((a, b) => a.o.left - b.o.left)[0];
    return match ? { held: null, ok: true, served: match.i } : no;
  }
  // Juntar en un plato, lo lleve quien lo lleve.
  const add = (plate: Extract<Held, { kind: "plate" }>, food: Food) => (plate.foods.includes(food) ? null : { kind: "plate" as const, foods: [...plate.foods, food] });
  if (held.kind === "plate") {
    const extra: Held | null = st.kind === "crate" ? { kind: "food", food: st.food!, state: "raw" } : item;
    if (ready(extra)) { const next = add(held, extra.food); if (!next) return no; if (st.kind !== "crate") { st.item = null; st.done = 0; } return { held: next, ok: true }; }
  }
  if (ready(held) && item?.kind === "plate") { const next = add(item, held.food); if (!next) return no; st.item = next; return { held: null, ok: true }; }
  if (st.kind === "crate" && held.kind === "food" && held.food === st.food && held.state === "raw") return { held: null, ok: true };
  if (st.kind === "plates") {
    if (held.kind !== "plate" || held.foods.length) return no;
    if (st.count !== undefined) st.count++;
    return { held: null, ok: true };
  }
  if (item) return no;
  const fits = st.kind === "counter" || st.kind === "ext" && held.kind === "ext"
    || held.kind === "food" && nextTool(held) === st.kind;
  if (!fits) return no;
  st.item = held; st.done = 0;
  return { held: null, ok: true };
}

const CRATES: Record<string, Food> = { L: "lettuce", T: "tomato", C: "meat", N: "bread", A: "avocado", V: "sausage", M: "empanada", Z: "sopaipilla", F: "fish", O: "potato", H: "corn" };
const KINDS: Record<string, StationKind> = { B: "board", S: "stove", R: "oven", G: "pot", P: "plates", W: "window", Q: "sink", X: "bin", E: "ext", K: "counter" };
const CELL = 1.15;
const TOP = 0.86;
const place = (col: number, row: number) => ({ x: (col - 4) * CELL, z: (row - 2.5) * CELL });
interface Spot extends Station { /** Sitio en reposo; el mesón que se mueve se aparta de él. */ home: number; island: boolean; rig: THREE.Group; x: number; z: number; view: THREE.Group | null; shown: string }
const COLORS: Record<Food, string> = { lettuce: "#7fb84c", tomato: "#dc4430", meat: "#c9605a", bread: "#e0a55a", avocado: "#5f8a45", sausage: "#e07a5a", empanada: "#f0d9a8", sopaipilla: "#f2b45a", fish: "#8fb4c4", potato: "#c99a62", corn: "#f7cf4b" };
/** Compases de los trucos, en segundos. */
const SWAY = { every: 8.5, last: 1.7, push: 2.7 }, WAVE = { every: 11, last: 1.3, push: 3.1, wet: 4.5 }, NIGHT = { lit: 11, dark: 13 }, BELT = { flip: 19, push: 1.9 }, ISLE = { every: 16, reach: CELL, speed: 1.1 };
/** Quien cocina: dónde está, qué lleva y su figura. */
interface Cook { x: number; z: number; angle: number; speed: number; vx: number; vz: number; held: Held | null; busy: number; hero: HeroRig; carry: THREE.Group; carried: string; ring: THREE.Mesh }
/** La cocina elegida, y si se juega de a dos, se recuerdan entre partidas. */
let lastPick = -1, duo = false;
/** De a dos se sirve el doble de rápido: los pedidos llegan antes y cada plato vale algo menos. */
const DUO = { rush: 0.62, pay: 0.75 };

export class KitchenFrenzy extends Arcade {
  readonly id = "frenzy" as const;
  readonly keys = { ShiftLeft: "use", KeyC: "use" };
  readonly padKeys = { y: "use", lb: "use" } as const;
  spots: Spot[] = [];
  readonly cooks: Cook[] = [];
  get me() { return this.cooks[0]; }
  get held() { return this.me.held; }
  set held(item: Held | null) { this.me.held = item; }
  /** Jugando el reto de hoy: cocina y pedidos iguales para todos. */
  daily = false;
  private readonly today = new DayChallenge();
  private roll: () => number = Math.random;
  /** Hasta elegir cocina, se muestra la carta. */
  choosing = true;
  level = 0;
  private tilt = 0;
  private floor = new Map<string, string>();
  private stage: KitchenScene | null = null;
  private rooms: THREE.Group[] = [];
  private arrows: THREE.Object3D[] = [];
  /** Reloj del truco, su fuerza de ahora y si el aviso ya salió. */
  private trick = { t: 0, push: 0, side: 1, wet: 0, dark: 0, shift: 0, warned: false };
  private dirty: number[] = [];
  private lamps: Array<{ light: THREE.Light; full: number }> = [];
  private torch: THREE.PointLight;
  orders: Order[] = [];
  left = FRENZY.seconds;
  private score = 0;
  private served = 0;
  private lost = 0;
  private next = 0.8;
  private tick = 0;
  private helper: RabbitRig;
  private helperAt = { x: 0, z: 0, walk: 0 };
  private bars: Array<{ root: THREE.Group; fill: THREE.Mesh; spot: Spot }> = [];

  constructor(host: ArcadeHost) {
    super(host, "#e9c79a", [22, 48]);
    this.frame = { v: 38, h: 53 };
    this.shadeAt(0, 0, 7);
    this.scene.traverse((o) => { if (o instanceof THREE.Light) this.lamps.push({ light: o, full: o.intensity }); });
    // La linterna está siempre, apagada: así cambiar de cocina no recompila nada.
    this.torch = new THREE.PointLight("#ffe2a8", 0, 6, 1.3);
    this.scene.add(this.torch);
    this.cooks.push(this.enter(host.heroId, "#fff2a8"));
    this.helper = createRabbit(host.mobile, { look: FUTURE_CAST.find((c) => c.id === "gato-pinche")!.look });
    this.keep(this.helper);
    this.scene.add(this.helper.root);
    this.camera.position.set(0, 9.6, 7.4);
    this.camera.lookAt(0, 0.2, -0.1);
    const next = KITCHENS.findIndex((_, i) => isOpen(host.best, i) && !starsOf(bestOf(host.best, i)));
    if (duo) this.pair(true);
    this.load(lastPick >= 0 && isOpen(host.best, lastPick) ? lastPick : Math.max(0, next));
  }
  /** Entra alguien a la cocina, con su aro de color. */
  private enter(id: ArcadeHost["heroId"], color: string): Cook {
    const ring = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.42, 0.52, 28).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthTest: false })));
    ring.renderOrder = 5;
    const hero = this.keep(createHero(this.host.mobile, id)), carry = new THREE.Group();
    hero.gear(false); hero.marker.visible = false;
    this.scene.add(ring, hero.root, carry);
    return { x: 0, z: 1.7, angle: Math.PI, speed: 0, vx: 0, vz: 0, held: null, busy: 0, hero, carry, carried: "", ring };
  }
  /** Suma o quita a quien acompaña. */
  private pair(on: boolean) {
    duo = on; this.mate = on ? { move: { x: 0, y: 0 }, pressed: false, use: false } : null;
    if (on && !this.cooks[1]) this.cooks.push(this.enter(this.host.heroId === "fox" ? "cream" : "fox", "#8fd8ff"));
    const second = this.cooks[1];
    if (second) for (const o of [second.hero.root, second.carry]) o.visible = on;
    if (second) { second.ring.visible = false; second.held = null; second.busy = 0; }
    this.settle();
  }
  /** Quienes cocinan ahora. */
  private get team() { return this.mate ? this.cooks : this.cooks.slice(0, 1); }
  /** Se empieza en el último pasillo, al centro o lo más cerca que se pueda. */
  private settle() {
    const { plan } = this.kitchen, free: Array<{ x: number; z: number }> = [];
    for (let r = plan.length - 1; r >= 0 && free.length < 2; r--) for (const c of [4, 3, 5, 2, 6]) if (plan[r][c] === "." && free.length < 2) free.push(place(c, r));
    this.cooks.forEach((cook, i) => Object.assign(cook, free[i] ?? free[0], { angle: Math.PI, speed: 0, vx: 0, vz: 0 }));
  }
  get kitchen(): Kitchen { return KITCHENS[this.level]; }

  /** Monta una cocina entera y retira la anterior. */
  private load(level: number) {
    for (const room of this.rooms) { this.scene.remove(room); room.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } }); }
    for (const s of this.spots) if (s.view) this.scene.remove(s.view);
    for (const { root } of this.bars) this.scene.remove(root);
    for (const o of this.arrows) this.scene.remove(o);
    if (this.stage) this.scene.remove(this.stage.root);
    this.rooms = []; this.spots = []; this.bars = []; this.arrows = []; this.floor.clear();
    this.level = level;
    const { kitchen, host: { builder: b } } = this;
    this.stage = buildKitchenScene(kitchen.scene, b, (build, parent) => { const g = this.bake(build, parent); this.rooms.push(g); return g; });
    this.scene.add(this.stage.root);
    (this.scene.background as THREE.Color).set(this.stage.sky);
    this.scene.fog!.color.set(this.stage.sky);
    kitchen.plan.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch === " ") return;
      const { x, z } = place(c, r);
      const up = ch.toUpperCase();
      if (ch === "." || ch === "<" || ch === ">") {
        this.floor.set(`${c},${r}`, ch);
        if (ch !== ".") {
          const arrow = b.stamp(this.scene, "cinta", (g) => {
            b.box(g, 0, 0.03, 0, CELL - 0.02, 0.03, CELL - 0.1, "#5b5c67", false);
            for (const side of [-1, 1]) b.box(g, 0.08, 0.055, side * 0.14, 0.42, 0.02, 0.12, "#ffd24a", false).rotation.y = side * 0.75;
          });
          arrow.position.set(x, 0, z); arrow.userData.way = ch === ">" ? 1 : -1;
          this.arrows.push(arrow);
        }
        return;
      }
      const island = ch !== up;
      // Bajo el mesón que se corre también hay suelo.
      if (island) this.floor.set(`${c},${r}`, ".");
      const kind: StationKind = CRATES[up] ? "crate" : KINDS[up];
      const spot: Spot = { kind, food: CRATES[up], item: kind === "ext" ? { kind: "ext" } : null, done: 0, fire: 0, x, z, home: x, island, rig: new THREE.Group(), view: null, shown: "" };
      if (kitchen.plates && kind === "plates") spot.count = kitchen.plates;
      if (kitchen.plates && kind === "sink") spot.count = 0;
      this.spots.push(spot);
      spot.rig = this.bake((g) => { g.position.set(x, 0, z); this.furnish(g, spot, c); });
      this.rooms.push(spot.rig);
      if (kind === "board" || kind === "sink" || isHeat(kind)) this.bars.push({ ...this.bar(x, z), spot });
    }));
    this.settle();
    this.helperAt = { ...place(3.5, 1), walk: 0 };
    this.trick = { t: 0, push: 0, side: 1, wet: 0, dark: 0, shift: 0, warned: false };
    for (const cook of this.cooks) cook.held = null;
    this.hint = `${kitchen.name}: ${kitchen.gist.toLowerCase()}. ${starText(starsOf(bestOf(this.host.best, level)))}`;
  }
  private challenge(on: boolean) {
    this.daily = on; this.host.sfx("click", 0.4);
    if (on) { this.load(this.today.level); this.hint = `Reto de hoy en «${this.kitchen.name}»: los mismos pedidos para todos.${this.today.best ? ` Tu marca: ${this.today.best}.` : ""}`; }
    else this.load(lastPick >= 0 && isOpen(this.host.best, lastPick) ? lastPick : 0);
  }
  private look(level: number) {
    if (this.daily) this.daily = false;
    if (!KITCHENS[level] || level === this.level) return;
    if (!isOpen(this.host.best, level)) { this.host.sfx("thud", 0.3); this.note("Consigue una estrella en la cocina anterior.", false, 2); return; }
    this.host.sfx("click", 0.4);
    this.load(level);
  }
  /** Se abre el local: empieza a correr el reloj. */
  start() {
    if (!this.choosing || this.over) return;
    this.choosing = false;
    if (this.daily) this.roll = dayRoll(this.today.day); else lastPick = this.level;
    this.hint = "Coge, corta, cocina, emplata y a la ventanilla.";
    this.host.bell();
    this.tell("Bruno Osorio", this.kitchen.intro);
  }
  /** La carta: arriba y abajo cambian de cocina; el botón principal la abre. */
  private menu() {
    const { x, y } = this.input.move, way = Math.abs(y) > 0.5 ? -Math.sign(y) : Math.abs(x) > 0.5 ? Math.sign(x) : 0;
    if (way && way !== this.tilt) this.look(this.level + way);
    this.tilt = way;
    if (this.input.pressed && !this.input.at) this.start();
  }

  // ------------------------------------------------------------- dibujo
  private furnish(g: THREE.Group, { kind, food }: Station, col: number) {
    const { builder: b } = this.host;
    b.soft(g, 0, 0.39, 0, CELL - 0.04, 0.78, CELL - 0.04, kind === "window" ? "#3f8f8a" : isHeat(kind) ? "#5b5c67" : kind === "sink" ? "#7f97a3" : this.stage!.desk, 0.05);
    b.soft(g, 0, 0.81, 0, CELL, 0.1, CELL, isHeat(kind) ? "#3a3b44" : kind === "sink" ? "#c4cbcf" : kind === "window" ? "#fff6e4" : "#ecd2a4", 0.03);
    if (kind === "crate") {
      b.soft(g, 0, 1, 0, 0.92, 0.3, 0.92, "#8a6242", 0.04); b.box(g, 0, 1.14, 0, 0.78, 0.04, 0.78, "#5b3d28");
      for (let i = 0; i < 7; i++) this.food(g, food!, "raw", Math.cos(i * 0.9) * (i ? 0.24 : 0), 1.17, Math.sin(i * 0.9) * (i ? 0.24 : 0), 0.7);
    } else if (kind === "board") { b.soft(g, 0, 0.89, 0, 0.86, 0.07, 0.66, "#d9a765", 0.03); b.box(g, 0.32, 0.94, 0.05, 0.05, 0.02, 0.4, "#dfe5e8"); b.box(g, 0.32, 0.945, 0.32, 0.06, 0.04, 0.18, "#5b3d28"); }
    else if (kind === "stove") { b.hoop(g, 0, 0.88, 0, 0.32, 0.03, "#e2813f").rotation.x = Math.PI / 2; b.lathe(g, 0, 0.88, 0, [[0.02, 0], [0.34, 0], [0.42, 0.13], [0.38, 0.13], [0.32, 0.04], [0.02, 0.04]], "#2b2d33"); b.soft(g, 0, 0.98, 0.6, 0.08, 0.05, 0.5, "#5b3d28", 0.02); }
    else if (kind === "oven") {
      // Horno de barro con la boca hacia arriba y adelante, para que se vea lo que hay dentro.
      b.soft(g, 0, 1.16, -0.42, 1, 0.62, 0.2, "#b5653f", 0.08); for (const x of [-0.46, 0.46]) b.soft(g, x, 1.05, 0.02, 0.16, 0.4, 0.9, "#c4774c", 0.06);
      b.box(g, 0, 0.875, 0.05, 0.76, 0.03, 0.78, "#3b2a22"); for (let i = 0; i < 4; i++) b.sphere(g, -0.24 + i * 0.16, 0.92, -0.24, 0.07, i % 2 ? "#ff8a3d" : "#ffd24a", 0.6);
    } else if (kind === "pot") {
      b.hoop(g, 0, 0.88, 0, 0.32, 0.03, "#e2813f").rotation.x = Math.PI / 2;
      b.lathe(g, 0, 0.88, 0, [[0.02, 0], [0.36, 0], [0.42, 0.06], [0.42, 0.36], [0.45, 0.38], [0.39, 0.38], [0.37, 0.08], [0.02, 0.04]], "#d9483b");
      b.cylinder(g, 0, 1.08, 0, 0.375, 0.02, "#f0c987"); for (const x of [-0.48, 0.48]) b.soft(g, x, 1.14, 0, 0.12, 0.06, 0.2, "#2b2d33", 0.02);
    } else if (kind === "sink") {
      for (const [x, z, w, d] of [[0, -0.36, 0.86, 0.12], [0, 0.36, 0.86, 0.12], [-0.38, 0, 0.12, 0.84], [0.38, 0, 0.12, 0.84]] as const) b.soft(g, x, 0.92, z, w, 0.1, d, "#dfe5e8", 0.03);
      b.box(g, 0, 0.88, 0, 0.66, 0.03, 0.62, "#8fd0e6"); b.tube(g, [[0, 0.92, -0.38], [0, 1.3, -0.38], [0, 1.34, -0.2], [0, 1.24, -0.12]], 0.04, "#aeb6bb");
      for (let i = 0; i < 5; i++) b.sphere(g, -0.22 + i * 0.11, 0.91, 0.16 + (i % 2) * 0.08, 0.06, "#ffffff", 0.7);
    } else if (kind === "plates" && this.kitchen.plates) b.soft(g, 0, 0.875, 0, 0.9, 0.04, 0.9, "#8fc4b8", 0.02);
    else if (kind === "plates") for (let i = 0; i < 5; i++) b.lathe(g, 0, 0.86 + i * 0.05, 0, [[0.02, 0], [0.24, 0], [0.38, 0.06], [0.36, 0.07], [0.22, 0.02], [0.02, 0.02]], i % 2 ? "#ffffff" : "#eaf2f4");
    else if (kind === "window") { b.box(g, 0, 0.88, 0, 0.7, 0.03, 0.7, "#ffd24a"); b.box(g, 0.05, 0.9, 0, 0.36, 0.02, 0.14, "#e2543f"); const tip = b.taper(g, 0.3, 0.9, 0, 0.2, 0.01, 0.02, "#e2543f", 3); tip.rotation.y = Math.PI / 2; }
    else if (kind === "bin") { b.cylinder(g, 0, 0.92, 0, 0.36, 0.2, "#4b7850"); b.cylinder(g, 0, 1.03, 0, 0.3, 0.02, "#1f2a22"); }
    else if (kind === "ext") b.soft(g, 0, 0.88, 0, 0.7, 0.05, 0.7, "#d9483b", 0.03);
    else if (col % 3 === 0) { b.soft(g, 0.28, 0.91, -0.3, 0.2, 0.1, 0.2, "#fff6e4", 0.03); b.cylinder(g, 0.28, 1, -0.3, 0.05, 0.12, "#e2543f"); }
  }
  private food(g: THREE.Object3D, food: Food, state: FoodState, x: number, y: number, z: number, s = 1) {
    const { builder: b } = this.host;
    const color = state === "burnt" ? "#2b221d" : COLORS[food];
    if (food === "lettuce") { if (state === "cut") for (let i = 0; i < 6; i++) b.sphere(g, x + Math.cos(i * 1.1) * 0.15 * s, y + 0.03 + (i % 2) * 0.04, z + Math.sin(i * 1.1) * 0.15 * s, 0.1 * s, i % 2 ? "#a8d468" : color, 0.4); else { b.sphere(g, x, y + 0.13 * s, z, 0.2 * s, color, 0.85); for (let i = 0; i < 5; i++) b.sphere(g, x + Math.cos(i * 1.26) * 0.13 * s, y + 0.12 * s, z + Math.sin(i * 1.26) * 0.13 * s, 0.13 * s, i % 2 ? "#a8d468" : "#8fc75a", 0.9); } }
    else if (food === "tomato") { if (state === "cut") for (let i = 0; i < 3; i++) { const slice = b.cylinder(g, x + (i - 1) * 0.13 * s, y + 0.04 + i * 0.02, z, 0.15 * s, 0.04, color); slice.rotation.z = 0.2; b.cylinder(g, x + (i - 1) * 0.13 * s, y + 0.065 + i * 0.02, z, 0.1 * s, 0.02, "#f08a6a").rotation.z = 0.2; } else { b.sphere(g, x, y + 0.13 * s, z, 0.17 * s, color, 0.88); b.sphere(g, x, y + 0.28 * s, z, 0.06 * s, "#5a8a48", 0.5); } }
    else if (food === "meat") { b.soft(g, x, y + 0.06 * s, z, 0.42 * s, 0.12 * s, 0.3 * s, state === "cooked" ? "#8a4f2f" : color, 0.05); b.soft(g, x - 0.05 * s, y + 0.125 * s, z, 0.24 * s, 0.02, 0.05, state === "cooked" ? "#5b3320" : state === "burnt" ? "#17120f" : "#f2c4b8", 0.01); }
    else if (food === "avocado") {
      if (state === "cut") for (let i = 0; i < 4; i++) { b.soft(g, x + (i - 1.5) * 0.1 * s, y + 0.05, z, 0.08 * s, 0.07, 0.3 * s, i % 2 ? "#cfe08a" : "#b5cf6a", 0.03); }
      else { b.sphere(g, x, y + 0.13 * s, z, 0.17 * s, color, 1); b.sphere(g, x, y + 0.27 * s, z, 0.1 * s, color, 1.1); b.cylinder(g, x, y + 0.38 * s, z, 0.02, 0.05, "#7a5638"); }
    } else if (food === "sausage") {
      const skin = state === "cooked" ? "#b8452f" : color;
      for (const d of state === "raw" ? [-0.09, 0.09] : [0]) { const link = b.cylinder(g, x, y + 0.09 * s, z + d * s, 0.075 * s, 0.34 * s, skin); link.rotation.z = Math.PI / 2; for (const e of [-0.17, 0.17]) b.sphere(g, x + e * s, y + 0.09 * s, z + d * s, 0.075 * s, skin); }
    } else if (food === "empanada") {
      const crust = state === "cooked" ? "#d9973f" : color;
      b.sphere(g, x, y + 0.08 * s, z, 0.24 * s, crust, 0.45); b.soft(g, x, y + 0.04 * s, z + 0.14 * s, 0.46 * s, 0.05, 0.12 * s, crust, 0.02);
      for (let i = 0; i < 5; i++) b.sphere(g, x + (i - 2) * 0.1 * s, y + 0.07 * s, z + 0.2 * s, 0.045 * s, state === "cooked" ? "#b8732c" : "#dcc08a", 0.7);
    } else if (food === "sopaipilla") {
      const gold = state === "cooked" ? "#dd8a2e" : color;
      for (let i = 0; i < 2; i++) { b.cylinder(g, x + (i ? 0.08 : -0.06) * s, y + (0.04 + i * 0.06) * s, z + (i ? 0.05 : -0.04) * s, 0.2 * s, 0.05 * s, gold); for (let k = 0; k < 3; k++) b.cylinder(g, x + (i ? 0.08 : -0.06) * s + Math.cos(k * 2.1) * 0.08 * s, y + (0.07 + i * 0.06) * s, z + (i ? 0.05 : -0.04) * s + Math.sin(k * 2.1) * 0.08 * s, 0.018, 0.01, "#a8601c"); }
    } else if (food === "fish") {
      const scale = state === "cooked" ? "#d9a04a" : color;
      const body = b.sphere(g, x, y + 0.08 * s, z, 0.13 * s, scale, 0.6); body.scale.x = 0.46 * s; const tail = b.taper(g, x + 0.25 * s, y + 0.08 * s, z, 0.13 * s, 0.01, 0.14 * s, scale, 3); tail.rotation.z = Math.PI / 2; b.sphere(g, x - 0.15 * s, y + 0.14 * s, z + 0.04 * s, 0.022 * s, "#2b2d33");
    } else if (food === "potato") {
      if (state === "raw") { const spud = b.sphere(g, x, y + 0.12 * s, z, 0.17 * s, color, 0.75); spud.scale.x = 0.42 * s; b.sphere(g, x + 0.06 * s, y + 0.23 * s, z + 0.03 * s, 0.02 * s, "#8a6242"); }
      else for (let i = 0; i < 6; i++) b.soft(g, x + ((i % 3) - 1) * 0.13 * s, y + 0.06 * s, z + (i > 2 ? 0.08 : -0.08) * s, 0.11 * s, 0.1 * s, 0.13 * s, state === "cooked" ? "#ffdf7a" : "#f3e2a8", 0.03);
    } else if (food === "corn") {
      const cob = b.cylinder(g, x, y + 0.09 * s, z, 0.085 * s, 0.36 * s, state === "cooked" ? "#ffbf2e" : color); cob.rotation.z = Math.PI / 2; b.sphere(g, x - 0.18 * s, y + 0.09 * s, z, 0.083 * s, state === "cooked" ? "#ffbf2e" : color);
      for (let i = 0; i < 4; i++) b.hoop(g, x - 0.12 * s + i * 0.08 * s, y + 0.09 * s, z, 0.085 * s, 0.008, "#d99a1e").rotation.y = Math.PI / 2;
      if (state === "raw") for (const d of [-1, 1]) { const leaf = b.sphere(g, x + 0.12 * s, y + 0.08 * s, z + d * 0.08 * s, 0.07 * s, "#7fb84c", 0.6); leaf.scale.x = 0.3 * s; } else b.sphere(g, x + 0.18 * s, y + 0.09 * s, z, 0.083 * s, "#ffbf2e");
    } else { b.sphere(g, x, y + 0.06 * s, z, 0.24 * s, color, 0.5); b.sphere(g, x, y + 0.16 * s, z, 0.23 * s, "#cf8f45", 0.55); for (let i = 0; i < 4; i++) b.sphere(g, x + Math.cos(i * 1.6) * 0.1 * s, y + 0.27 * s, z + Math.sin(i * 1.6) * 0.1 * s, 0.02 * s, "#fff2d4"); }
  }
  /** Modelo de lo que hay en una mesa o en las manos; se rehace solo si cambia. */
  private model(item: Held): THREE.Group {
    const { builder: b } = this.host;
    const g = new THREE.Group();
    if (item.kind === "food") this.food(g, item.food, item.state, 0, 0, 0, 1.25);
    else if (item.kind === "ext") { b.cylinder(g, 0, 0.3, 0, 0.14, 0.5, "#d9483b"); b.cylinder(g, 0, 0.3, 0, 0.145, 0.12, "#ffd24a"); b.sphere(g, 0, 0.55, 0, 0.13, "#d9483b", 0.6); b.soft(g, 0.04, 0.66, 0, 0.22, 0.08, 0.08, "#2b2d33", 0.02); b.tube(g, [[0.12, 0.62, 0], [0.26, 0.5, 0], [0.24, 0.25, 0]], 0.03, "#2b2d33"); }
    else { b.lathe(g, 0, 0, 0, [[0.02, 0], [0.24, 0], [0.4, 0.07], [0.38, 0.08], [0.22, 0.03], [0.02, 0.03]], "#ffffff"); item.foods.forEach((f, i) => this.food(g, f, !STEPS[f].length ? "raw" : STEPS[f].at(-1) === "board" ? "cut" : "cooked", i % 2 ? 0.12 : -0.1, 0.04 + i * 0.05, i > 1 ? 0.12 : -0.06, 0.8)); }
    return g;
  }
  /** Pila de platos contados: limpios, o sucios con su mancha. */
  private pile(count: number, dirty: boolean): THREE.Group {
    const { builder: b } = this.host, g = new THREE.Group();
    for (let i = 0; i < count; i++) { b.lathe(g, 0, i * 0.06, 0, [[0.02, 0], [0.22, 0], [0.34, 0.06], [0.32, 0.07], [0.2, 0.02], [0.02, 0.02]], i % 2 ? "#ffffff" : "#eaf2f4"); if (dirty) b.sphere(g, 0.08 - i * 0.05, i * 0.06 + 0.04, 0.05, 0.12, "#b8452f", 0.2); }
    return g;
  }
  private bar(x: number, z: number) {
    const root = new THREE.Group();
    const back = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(0.9, 0.16)), this.keep(new THREE.MeshBasicMaterial({ color: "#3a2a1c", depthTest: false })));
    const fill = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(0.84, 0.1).translate(0.42, 0, 0)), this.keep(new THREE.MeshBasicMaterial({ color: "#7ed957", depthTest: false })));
    fill.position.set(-0.42, 0, 0.01); back.renderOrder = 6; fill.renderOrder = 7;
    root.add(back, fill); root.position.set(x, 1.62, z - 0.25); root.rotation.x = -0.9; root.visible = false;
    this.scene.add(root);
    return { root, fill };
  }

  // ------------------------------------------------------------- partida
  /** La mesa que queda delante: la más cercana hacia donde se mira. */
  get front(): Spot | null { return this.frontOf(this.me); }
  private frontOf(me: Cook): Spot | null {
    const [ax, az] = [me.x + Math.sin(me.angle) * 0.62, me.z + Math.cos(me.angle) * 0.62];
    let best: Spot | null = null, far = 0.98;
    for (const s of this.spots) { const d = Math.hypot(s.x - ax, s.z - az); if (d < far) { far = d; best = s; } }
    return best;
  }
  tap() { if (this.over) super.tap(); else if (this.choosing) this.start(); else this.grab(); }
  choose(id: string) {
    if (this.over) { if (id === "card") void shareDayCard(dayCard(this.level, this.score, this.served, this.lost, this.mate ? 2 : 1)).then((said) => said && this.tell("Bruno Osorio", said)); return; }
    if (this.choosing && id.startsWith("team:")) { this.host.sfx("click", 0.4); this.pair(id === "team:2"); this.hint = this.mate ? "Con teclado: letras y Mayús; flechas, Entrar y Mayús derecha. O un mando para quien acompaña." : "Una sola persona en la cocina, y Tizón."; return; }
    if (this.choosing && id === "day") { this.challenge(!this.daily); return; }
    if (this.choosing) { if (id.startsWith("room:")) this.look(Number(id.slice(5))); else if (id === "grab") this.start(); return; }
    if (id === "grab") this.grab(); else if (id === "use" || id === "scope") this.work();
  }
  private grab(me = this.me) {
    const front = this.frontOf(me);
    if (this.over || !front) return;
    const got = useStation(me.held, front, this.orders);
    if (!got.ok) { this.host.sfx("thud", 0.3); if (front.fire > 0) this.note("¡Arde! Trae el extintor K.", false); else if (front.kind === "window" && me.held) this.note("Nadie ha pedido eso.", false); else if (front.kind === "plates" && front.count === 0) this.note("Sin platos limpios. ¡Al lavaplatos!", false); else if (front.kind === "sink") this.note("Se lava con el botón de cortar.", false); return; }
    me.held = got.held;
    this.host.sfx("click", 0.6);
    if (got.served === undefined) return;
    const [order] = this.orders.splice(got.served, 1);
    const won = Math.round(orderScore(order) * this.kitchen.pay * (this.mate ? DUO.pay : 1));
    if (this.kitchen.plates) this.dirty.push(5);
    this.score += won; this.served++;
    this.host.bell(); this.host.buzz(20);
    this.burst(front.x, 1.3, front.z, ["#ffd24a", "#fff6e4", "#7ed957"], 14, 2.6);
    this.note(`¡${order.name}! +${won}`);
  }
  private work(me = this.me) {
    const front = this.frontOf(me);
    if (this.over) return;
    if (me.held?.kind === "ext") {
      this.host.fx?.("jet", 0.7);
      this.burst(me.x + Math.sin(me.angle) * 0.9, 1.1, me.z + Math.cos(me.angle) * 0.9, ["#ffffff", "#e6f4fb", "#f6e9c4"], 14, 1.8, 0.13, 3);
      for (const s of this.spots) if (s.fire > 0 && Math.hypot(s.x - me.x, s.z - me.z) < 2.1 && (s.fire -= 0.36) <= 0) { s.fire = 0; s.item = null; s.done = 0; this.host.sfx("rescue", 0.7); this.note("¡Apagado! Clase K para la cocina."); }
      return;
    }
    if (front?.kind === "board" && front.item?.kind === "food" && front.item.state === "raw" || front?.kind === "sink" && front.count) me.busy = 1.1;
    else this.host.sfx("thud", 0.2);
  }

  protected play(dt: number) {
    this.stage?.update(dt, this.time);
    if (this.choosing && !this.over) { this.menu(); this.draw(dt); return; }
    if (this.input.pressed && !this.input.at) this.grab();
    const { mate } = this;
    if (mate) { if (mate.pressed) this.grab(this.cooks[1]); if (mate.use) this.work(this.cooks[1]); mate.pressed = mate.use = false; }
    if (!this.over) {
      this.stir(dt);
      this.left = Math.max(0, this.left - dt);
      // La pista se quita sola: abajo también hay ollas que mirar.
      if (this.left < FRENZY.seconds - 9) this.hint = null;
      this.walk(dt, this.me, this.input.move);
      if (mate) this.walk(dt, this.cooks[1], mate.move);
      if ((this.next -= dt) <= 0 && this.orders.length < 4) this.order();
      for (const o of this.orders) o.left -= dt;
      const gone = this.orders.filter((o) => o.left <= 0);
      if (gone.length) { this.orders = this.orders.filter((o) => o.left > 0); this.lost += gone.length; this.score = Math.max(0, this.score - 5 * gone.length); this.host.sfx("thud", 0.6); this.note("Un cliente se fue sin comer.", false); }
      if (this.left <= 0) this.end();
    } else for (const c of this.cooks) c.speed = 0;
    this.cook(dt);
    this.draw(dt);
  }
  private order() {
    const easy = FRENZY.seconds - this.left < 25;
    const { recipes } = this.kitchen;
    const list = easy ? recipes.slice(0, 2) : recipes, recipe = list[Math.floor(this.roll() * list.length)];
    const total = FRENZY.wait + recipe.foods.reduce((n, f) => n + 5 * Math.max(1, STEPS[f].length), 0);
    this.orders.push({ ...recipe, left: total, total });
    // En el reto, el ritmo no depende de lo servido: así nadie recibe otros pedidos.
    this.next = Math.max(8, 17 - (this.daily ? (FRENZY.seconds - this.left) / 16 : this.served) * 0.8) * (this.mate ? DUO.rush : 1);
    this.host.sfx("click", 0.4);
  }
  private blocked(x: number, z: number) { return this.spots.some((s) => Math.abs(s.x - x) < CELL / 2 + 0.24 && Math.abs(s.z - z) < CELL / 2 + 0.24); }
  /** Casilla de suelo que se pisa. */
  private under(me: Cook) { return this.floor.get(`${Math.round(me.x / CELL + 4)},${Math.round(me.z / CELL + 2.5)}`); }
  private slide(me: Cook, dx: number, dz: number) {
    if (dx && !this.blocked(me.x + dx, me.z)) me.x += dx; else if (dx) me.vx = 0;
    if (dz && !this.blocked(me.x, me.z + dz)) me.z += dz; else if (dz) me.vz = 0;
  }
  private walk(dt: number, me: Cook, move: { x: number; y: number }) {
    const { trick, kitchen } = this;
    const push = Math.min(1, Math.hypot(move.x, move.y)), going = push >= 0.12;
    me.speed += (push - me.speed) * Math.min(1, dt * 14);
    if (going) {
      const to = Math.atan2(move.x, -move.y);
      me.angle += Math.atan2(Math.sin(to - me.angle), Math.cos(to - me.angle)) * Math.min(1, dt * 16);
      me.busy = Math.max(0, me.busy - dt * 3);
    }
    const [wx, wz] = going ? [move.x * FRENZY.speed, -move.y * FRENZY.speed] : [0, 0];
    // En seco se frena en seco; en hielo o mojado, cuesta arrancar y parar.
    const grip = kitchen.trick === "ice" ? Math.min(1, dt * 3.6) : trick.wet > 0 ? Math.min(1, dt * 5) : 1;
    me.vx += (wx - me.vx) * grip; me.vz += (wz - me.vz) * grip;
    let [dx, dz] = [me.vx, me.vz];
    if (kitchen.trick === "sway") dx += trick.push;
    if (kitchen.trick === "waves") dz += trick.push;
    const tile = this.under(me);
    if (tile === "<" || tile === ">") dx += (tile === ">" ? 1 : -1) * trick.side * BELT.push;
    this.slide(me, dx * dt, dz * dt);
  }
  /** El truco de cada cocina. Siempre avisa antes de molestar. */
  private stir(dt: number) {
    const { trick, kitchen, me } = this, kind = kitchen.trick;
    if (!kind) return;
    trick.t += dt;
    const warn = (text: string) => { if (trick.warned) return; trick.warned = true; this.note(text, false, 1.4); this.host.sfx("thud", 0.4); };
    if (kind === "sway" || kind === "waves") {
      const beat = kind === "sway" ? SWAY : WAVE, at = trick.t % (beat.every + beat.last);
      if (at > beat.every - 1.3) warn(kind === "waves" ? "¡Viene la ola!" : trick.side > 0 ? "¡Curva! Te vas a la derecha." : "¡Curva! Te vas a la izquierda.");
      const on = at > beat.every;
      if (on && !trick.push) { this.host.buzz(20); if (kind === "waves") { this.host.sfx("splash", 0.7); this.burst(me.x, 0.4, -2, ["#ffffff", "#8fd0e6"], 20, 3); } }
      if (!on && trick.push) { trick.side *= -1; trick.warned = false; if (kind === "waves") trick.wet = WAVE.wet; }
      trick.push = on ? (kind === "sway" ? trick.side : 1) * beat.push * Math.sin(((at - beat.every) / beat.last) * Math.PI) || 0.001 : 0;
      trick.wet = Math.max(0, trick.wet - dt);
    } else if (kind === "dark") {
      const at = trick.t % (NIGHT.lit + NIGHT.dark), out = at > NIGHT.lit;
      if (out) warn("¡Se cortó la luz!"); else if (trick.warned) { trick.warned = false; this.note("¡Volvió la luz!"); this.host.sfx("pickup", 0.4); }
      trick.dark = clamp(trick.dark + (out ? dt : -dt) * 2.5, 0, 1);
    } else if (kind === "belts") {
      const at = trick.t % BELT.flip;
      if (at > BELT.flip - 2) warn("Las cintas van a cambiar de sentido.");
      else if (trick.warned) { trick.warned = false; trick.side *= -1; this.host.sfx("click", 0.7); }
    } else if (kind === "island") {
      const at = trick.t % ISLE.every;
      if (at > ISLE.every - 1.6) warn("¡Se corre el mesón!");
      else if (trick.warned) { trick.warned = false; trick.side = trick.side === 1 && trick.shift > 0.5 ? -1 : 1; trick.push = trick.side; }
      const to = trick.push * ISLE.reach, step = clamp(to - trick.shift, -ISLE.speed * dt, ISLE.speed * dt);
      if (!step) return;
      trick.shift += step;
      for (const s of this.spots) if (s.island) s.x = s.home + trick.shift;
      // A quien estorba lo empuja con suavidad.
      for (const c of this.team) if (this.blocked(c.x, c.z) && !this.blocked(c.x + step * 1.01, c.z)) c.x += step * 1.01;
    }
  }
  private cook(dt: number) {
    for (const c of this.cooks) c.busy = Math.max(0, c.busy - dt);
    const { helperAt } = this, hands = this.team.filter((c) => c.busy > 0).map((c) => this.frontOf(c));
    const chore = this.spots.find((s) => s.kind === "board" && s.item?.kind === "food" && s.item.state === "raw");
    // Tizón va a la tabla que tenga algo y pica con calma.
    const goal = { x: chore?.x ?? place(3.5, 1).x, z: place(0, 1).z - 0.05 };
    const gap = goal.x - helperAt.x;
    helperAt.walk = Math.abs(gap) > 0.05 ? 1 : 0;
    helperAt.x += clamp(gap, -2.4 * dt, 2.4 * dt);
    helperAt.z = goal.z;
    this.dirty = this.dirty.map((t) => t - dt);
    if (this.dirty.some((t) => t <= 0)) {
      const back = this.dirty.filter((t) => t <= 0).length, sink = this.spots.find((s) => s.kind === "sink");
      this.dirty = this.dirty.filter((t) => t > 0);
      if (sink) sink.count = (sink.count ?? 0) + back;
      this.host.sfx("click", 0.3);
    }
    for (const s of this.spots) {
      const { item } = s;
      if (s.kind === "sink" && s.count && hands.includes(s) && !this.over) {
        s.done += dt / FRENZY.wash;
        if (Math.random() < dt * 14) this.burst(s.x + rand(-0.25, 0.25), 1.05, s.z, ["#ffffff", "#c9ecf6"], 1, 0.8, 0.08, 1);
        if (s.done >= 1) { s.done = 0; s.count--; const rack = this.spots.find((p) => p.kind === "plates"); if (rack) rack.count = (rack.count ?? 0) + 1; this.host.sfx("pickup", 0.5); this.host.nature("plop", 0.4); if (!s.count) this.note("¡Platos relucientes!"); }
      }
      if (s.kind === "board" && item?.kind === "food" && item.state === "raw") {
        const mine = hands.includes(s);
        s.done += (dt / FRENZY.chop) * ((mine ? 1 : 0) + (chore === s && !helperAt.walk && !this.over ? 0.42 : 0));
        if ((this.tick -= dt) <= 0) { this.tick = mine ? 0.13 : 0.3; this.host.sfx("click", mine ? 0.5 : 0.2); }
        if (s.done >= 1) { s.item = { ...item, state: "cut" }; s.done = 0; this.host.sfx("pickup", 0.4); }
      } else if (isHeat(s.kind) && item?.kind === "food") {
        const { cook, burn } = HEAT[s.kind], hot = item.state === "cooked";
        if (!this.over) s.done += dt;
        if (nextTool(item) && s.done >= cook) { s.item = { ...item, state: "cooked" }; this.host.bell(); }
        else if (hot && s.done >= burn) { s.item = { ...item, state: "burnt" }; s.fire = 1; this.host.fx?.("alarm", 0.7); this.host.buzz([40, 40, 40]); this.note(`¡${s.kind === "oven" ? "El horno" : "La sartén"} arde! Extintor K.`, false, 2); }
        if (Math.random() < dt * (s.fire > 0 ? 30 : 5)) this.burst(s.x + rand(-0.2, 0.2), 1.1, s.z, s.fire > 0 ? ["#ff8a3d", "#ffd24a", "#e2543f"] : hot && s.kind !== "pot" ? ["#8f8a86"] : ["#ffffff"], 1, s.fire > 0 ? 1.7 : 0.6, s.fire > 0 ? 0.17 : 0.09, -1.5);
      }
      if (s.fire > 0 && !this.over) s.fire = Math.min(1, s.fire + dt * 0.05);
    }
  }
  private end() {
    const { host, score, kitchen, level } = this, { best } = host;
    const before = bestOf(best, level), stars = starsOf(score), old = starsOf(before);
    if (this.daily) {
      const record = this.today.keep(score);
      // Sin campaña empezada, la marca general se tomaría por la de la primera cocina.
      if (best["frenzy-comedor"] === undefined) host.keep("frenzy-comedor", Math.max(1, bestOf(best, 0)));
      host.keep(this.id, score);
      this.finish(`Reto de hoy: ${starText(stars)} ${this.served} platos y ${score} puntos.${record ? " ¡Tu mejor marca de hoy!" : ` Tu marca: ${this.today.best}.`}`, stars > 0);
      this.tell("Bruno Osorio", "Llévate el ticket y mándalo. A ver quién lo mejora.");
      return;
    }
    const wasOpen = level + 1 >= KITCHENS.length || isOpen(best, level + 1);
    // Lo jugado antes de la campaña pasa a ser la marca de la primera cocina.
    if (best["frenzy-comedor"] === undefined && best.frenzy) host.keep("frenzy-comedor", bestOf(best, 0));
    host.keep(this.id, score);
    host.keep(kitchenKey(kitchen), score);
    const opens = !wasOpen && stars > 0;
    // La próxima vez se propone lo nuevo; si no salió, la misma.
    if (opens) lastPick = level + 1;
    this.finish(`${starText(stars)} ${this.served} platos y ${score} puntos.${this.lost ? ` Se fueron ${this.lost}.` : ""}${opens ? ` ¡Se abre «${KITCHENS[level + 1].name}»!` : score > before && score ? " ¡Récord!" : ""}`, stars > 0);
    this.tell("Bruno Osorio", stars > old && level === KITCHENS.length - 1 && !old ? "¡Ocho cocinas y ni una quemada del todo! Ya eres chef de verdad."
      : stars === 3 ? "¡Eso es un servicio! Mañana te doy delantal con tu nombre."
      : stars ? "Han comido, han pagado y nada se ha quemado del todo. ¡A por otra estrella!" : "Respira. Un plato cada vez: primero lo que va al fuego, que tarda.");
  }

  private draw(dt: number) {
    const { me, helper, helperAt } = this;
    const { trick, kitchen } = this;
    const sign = (i: Held | null) => (i ? JSON.stringify(i) : "");
    for (const s of this.spots) {
      if (s.island) { s.rig.position.x = s.x - s.home; if (s.view) s.view.position.x = s.x; }
      const now = s.count === undefined ? sign(s.item) : `x${s.count}`;
      if (now === s.shown) continue;
      s.shown = now;
      if (s.view) this.scene.remove(s.view);
      s.view = s.count ? this.pile(s.count, s.kind === "sink") : s.item ? this.model(s.item) : null;
      if (s.view) { s.view.position.set(s.x, s.kind === "pot" ? 1.06 : isHeat(s.kind) || s.kind === "board" ? 0.93 : TOP + 0.02, s.z); this.scene.add(s.view); }
    }
    const won = this.over && this.score >= 50;
    for (const c of this.team) {
      const mine = sign(c.held), front = this.frontOf(c);
      if (mine !== c.carried) { c.carried = mine; c.carry.clear(); if (c.held) c.carry.add(this.model(c.held)); }
      c.carry.position.set(c.x + Math.sin(c.angle) * 0.42, 0.5, c.z + Math.cos(c.angle) * 0.42);
      c.carry.rotation.y = c.angle;
      c.ring.visible = !!front && !this.over && !this.choosing;
      if (front) { c.ring.position.set(front.x, c === me ? 1.2 : 1.21, front.z); c.ring.scale.setScalar((c === me ? 1 : 0.84) + Math.sin(this.time * 6) * 0.06); }
      c.hero.root.position.set(c.x, 0, c.z);
      c.hero.root.rotation.y = c.angle;
      c.hero.animate({ speed: c.speed, spraying: c.busy > 0, heat: false, cheer: won, blocked: false, dancing: false } as Parameters<HeroRig["animate"]>[0], this.time, dt);
    }
    for (const { root, fill, spot } of this.bars) {
      root.position.x = spot.x;
      const { item, kind } = spot, heat = isHeat(kind) ? HEAT[kind] : null;
      const raw = item?.kind === "food" && !!nextTool(item);
      const hot = !!heat && heat.burn < Infinity && item?.kind === "food" && item.state === "cooked";
      root.visible = kind === "sink" ? !!spot.count && spot.done > 0 : !!item && (raw && spot.done > 0 || hot);
      if (!root.visible) continue;
      const k = !heat ? spot.done : hot ? (spot.done - heat.cook) / (heat.burn - heat.cook) : spot.done / heat.cook;
      fill.scale.x = clamp(k, 0.02, 1);
      (fill.material as THREE.MeshBasicMaterial).color.set(hot ? k > 0.55 && Math.sin(this.time * 20) > 0 ? "#ffffff" : "#e2543f" : "#7ed957");
    }
    for (const o of this.arrows) o.rotation.y = o.userData.way * trick.side > 0 ? 0 : Math.PI;
    // La cocina se inclina con la curva y con la ola.
    const lean = kitchen.trick === "sway" ? trick.push * 0.018 : 0, lift = kitchen.trick === "waves" ? trick.push * 0.05 : 0;
    this.camera.up.set(lean, 1, 0);
    this.camera.position.set(0, 9.6 + lift, 7.4);
    this.camera.lookAt(0, 0.2, -0.1);
    this.stage?.swell(kitchen.trick === "waves" ? Math.max(trick.push / WAVE.push, Math.min(1, trick.wet / 2) * 0.35) : 0);
    for (const { light, full } of this.lamps) light.intensity = full * (1 - trick.dark * 0.86);
    this.torch.intensity = trick.dark * 26;
    this.torch.position.set(me.x + Math.sin(me.angle) * 0.6, 2.3, me.z + Math.cos(me.angle) * 0.6);
    helper.root.position.set(helperAt.x, 0, helperAt.z);
    helper.root.rotation.y = helperAt.walk ? (this.spots.some((s) => s.kind === "board" && s.item && s.x > helperAt.x) ? 1.57 : -1.57) : Math.PI;
    animateRabbit(helper, "walk", false, helperAt.walk * 2.4, this.time, dt, won ? "cheer" : undefined);
  }
  protected action() { return this.choosing ? "Abrir cocina" : null; }
  protected meter() { return this.choosing ? null : { value: this.left / FRENZY.seconds, from: 0, to: 0, label: "Tiempo" }; }
  hud(): ActivityHud {
    const hud = super.hud();
    if (this.over) return this.daily ? { ...hud, extras: [{ id: "card", label: "Compartir tarjeta" }] } : hud;
    if (this.choosing) {
      const { best } = this.host;
      return { ...hud, leave: "Volver", stick: true, ladder: null, choices: [{ label: "Cocinas", items: KITCHENS.map((k, i) => ({ id: `room:${i}`, label: `${i + 1}. ${k.name}`, on: i === this.level && !this.daily, off: !isOpen(best, i), note: isOpen(best, i) ? `${starText(starsOf(bestOf(best, i)))} · ${k.gist}` : "Cerrada: falta una estrella" })) }, { label: "Turno", items: [{ id: "team:1", label: "Para uno", on: !this.mate }, { id: "team:2", label: "Para dos", on: !!this.mate }, { id: "day", label: "Reto de hoy", on: this.daily }] }] };
    }
    const { front, held } = this;
    const spray = held?.kind === "ext";
    const cut = front?.kind === "board" && front.item?.kind === "food" && front.item.state === "raw";
    const wash = front?.kind === "sink" && !!front.count;
    const pad: PadButtonHud[] = [
      { id: "grab", icon: "hand", label: held ? "Dejar" : "Coger", at: "e", on: !!held, key: "␣" },
      { id: "use", icon: spray ? "spray" : wash ? "foam" : "knife", label: spray ? "Apagar" : wash ? "Lavar" : "Cortar", at: "s", on: spray || cut || wash, key: "⇧" },
    ];
    return { ...hud, stick: true, pad, orders: this.orders.map((o) => ({ name: o.name, foods: o.foods, left: o.left / o.total })) };
  }
  protected stats() {
    if (this.choosing) return [{ label: "Estrellas", value: `${totalStars(this.host.best)}/${KITCHENS.length * 3}` }];
    return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Platos", value: String(this.served) }, { label: "Puntos", value: String(this.score) }];
  }
}
