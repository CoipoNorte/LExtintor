import * as THREE from "three";
import type { ActivityHud, PadButtonHud } from "../campActivities";
import { FUTURE_CAST } from "../futureCast";
import { createHero, type HeroRig } from "../hero";
import { animateRabbit, createRabbit, type RabbitRig } from "../npc";
import { Arcade, clamp, pick, rand, type ArcadeHost } from "./stage";

/**
 * Cocina a la carrera: llegan pedidos y hay que cortar, freír, emplatar y
 * entregar antes de que se cansen de esperar. Tizón ayuda a picar. La carne
 * olvidada se quema y prende: entonces, el extintor K, nunca agua.
 */
export type Food = "lettuce" | "tomato" | "meat" | "bread";
export type FoodState = "raw" | "cut" | "cooked" | "burnt";
export type Held = { kind: "food"; food: Food; state: FoodState } | { kind: "plate"; foods: Food[] } | { kind: "ext" };
export type StationKind = "crate" | "board" | "stove" | "plates" | "window" | "bin" | "ext" | "counter";
export interface Station { kind: StationKind; food?: Food; item: Held | null; /** Corte o cocción hecha, de 0 en adelante. */ done: number; fire: number }
export interface Order { name: string; foods: Food[]; left: number; total: number }

export const FRENZY = { seconds: 150, cook: 7, burn: 13, chop: 1.6, wait: 58, speed: 4.6 };
export const RECIPES: ReadonlyArray<{ name: string; foods: Food[] }> = [
  { name: "Ensalada", foods: ["lettuce", "tomato"] }, { name: "Lomito", foods: ["bread", "meat"] },
  { name: "Lomito fresco", foods: ["bread", "meat", "lettuce"] }, { name: "Lomito completo", foods: ["bread", "meat", "lettuce", "tomato"] },
];
const sameFoods = (a: readonly Food[], b: readonly Food[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join();
/** Listo para el plato: el pan tal cual, la verdura cortada y la carne hecha. */
export const ready = (item: Held | null): item is Extract<Held, { kind: "food" }> => item?.kind === "food" && (item.food === "bread" ? item.state === "raw" : item.food === "meat" ? item.state === "cooked" : item.state === "cut");
/** Lo que vale servir: más por platos largos y por rapidez. */
export const orderScore = (order: Order) => 10 + order.foods.length * 4 + Math.round((order.left / order.total) * 10);

/** Coger o dejar algo. Devuelve lo que queda en las manos, o `served` con el pedido entregado. */
export function useStation(held: Held | null, st: Station, orders: Order[]): { held: Held | null; ok: boolean; served?: number } {
  const no = { held, ok: false };
  if (st.fire > 0) return no;
  const { item } = st;
  if (!held) {
    if (st.kind === "crate") return { held: { kind: "food", food: st.food!, state: "raw" }, ok: true };
    if (st.kind === "plates") return { held: { kind: "plate", foods: [] }, ok: true };
    if (!item) return no;
    if (st.kind === "stove" && item.kind === "food" && item.state === "raw") return no;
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
  if (st.kind === "plates") return held.kind === "plate" && !held.foods.length ? { held: null, ok: true } : no;
  if (item) return no;
  const fits = st.kind === "counter" || st.kind === "ext" && held.kind === "ext"
    || st.kind === "board" && held.kind === "food" && held.state === "raw" && (held.food === "lettuce" || held.food === "tomato")
    || st.kind === "stove" && held.kind === "food" && held.food === "meat" && held.state === "raw";
  if (!fits) return no;
  st.item = held; st.done = 0;
  return { held: null, ok: true };
}

/** L lechuga, T tomate, C carne, N pan, B tabla, S fogón, P platos, W ventanilla, X basura, E extintor, K encimera. */
const PLAN = ["LTKBBKSSE", "K.......K", "C...K...P", "N...K...W", "K.......W", "KKKKXKKKK"];
const KINDS: Record<string, [StationKind, Food?]> = { L: ["crate", "lettuce"], T: ["crate", "tomato"], C: ["crate", "meat"], N: ["crate", "bread"], B: ["board"], S: ["stove"], P: ["plates"], W: ["window"], X: ["bin"], E: ["ext"], K: ["counter"] };
const CELL = 1.15;
const TOP = 0.86;
const place = (col: number, row: number) => ({ x: (col - 4) * CELL, z: (row - 2.5) * CELL });
interface Spot extends Station { x: number; z: number; view: THREE.Group | null; shown: string }
const COLORS: Record<Food, string> = { lettuce: "#7fb84c", tomato: "#dc4430", meat: "#c9605a", bread: "#e0a55a" };

export class KitchenFrenzy extends Arcade {
  readonly id = "frenzy" as const;
  readonly keys = { ShiftLeft: "use", KeyC: "use" };
  readonly padKeys = { y: "use", lb: "use" } as const;
  readonly spots: Spot[] = [];
  readonly me = { x: 0, z: 1.7, angle: Math.PI, speed: 0 };
  held: Held | null = null;
  orders: Order[] = [];
  left = FRENZY.seconds;
  private score = 0;
  private served = 0;
  private lost = 0;
  private next = 0.8;
  private busy = 0;
  private tick = 0;
  private hero: HeroRig;
  private helper: RabbitRig;
  private helperAt = { x: 0, z: 0, walk: 0 };
  private carry = new THREE.Group();
  private carried = "";
  private ring: THREE.Mesh;
  private bars: Array<{ root: THREE.Group; fill: THREE.Mesh; spot: Spot }> = [];

  constructor(host: ArcadeHost) {
    super(host, "#e9c79a", [22, 48]);
    this.frame = { v: 38, h: 44 };
    this.shadeAt(0, 0, 7);
    const { builder: b } = host;
    this.bake((g) => {
      b.box(g, 0, -0.15, 0, 34, 0.3, 26, "#b98f63");
      for (let x = -9; x <= 9; x++) for (let z = -6; z <= 6; z++) b.box(g, x * CELL, 0.005, z * CELL, CELL - 0.03, 0.02, CELL - 0.03, (x + z) % 2 ? "#f3e6cd" : "#d9826b", false);
      // Pared del fondo con azulejos, campana y estantes.
      b.box(g, 0, 1.9, -4.1, 24, 3.8, 0.3, "#f0dcb8");
      for (let i = 0; i < 34; i++) for (let k = 0; k < 3; k++) b.box(g, -10.9 + i * 0.66, 1.15 + k * 0.42, -3.93, 0.62, 0.38, 0.03, (i + k) % 3 ? "#fff6e4" : "#8fc4b8", false);
      b.soft(g, 2.9, 2.75, -3.45, 2.7, 0.8, 1.1, "#aeb6bb", 0.1); b.soft(g, 2.9, 3.4, -3.6, 1.1, 1, 0.7, "#c4cbcf", 0.08);
      for (const x of [-4.4, -1]) { b.soft(g, x, 2.65, -3.7, 2.4, 0.1, 0.5, "#8a6242", 0.03); for (let i = 0; i < 5; i++) b.lathe(g, x - 0.95 + i * 0.47, 2.7, -3.7, [[0.13, 0], [0.16, 0.2], [0.1, 0.32], [0.11, 0.38]], ["#e2543f", "#ffd24a", "#7ba352", "#4f8fc9", "#c9a7e4"][i]); }
    });
    PLAN.forEach((row, r) => [...row].forEach((ch, c) => {
      if (ch === ".") return;
      const [kind, food] = KINDS[ch];
      const { x, z } = place(c, r);
      const spot: Spot = { kind, food, item: kind === "ext" ? { kind: "ext" } : null, done: 0, fire: 0, x, z, view: null, shown: "" };
      this.spots.push(spot);
      this.bake((g) => { g.position.set(x, 0, z); this.furnish(g, spot, c); });
      if (kind === "board" || kind === "stove") this.bars.push({ ...this.bar(x, z), spot });
    }));
    this.ring = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.42, 0.52, 28).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshBasicMaterial({ color: "#fff2a8", transparent: true, opacity: 0.95, depthTest: false })));
    this.ring.renderOrder = 5;
    this.scene.add(this.ring);
    this.hero = createHero(host.mobile, host.heroId);
    this.keep(this.hero);
    this.hero.gear(false);
    this.hero.marker.visible = false;
    this.scene.add(this.hero.root, this.carry);
    this.helper = createRabbit(host.mobile, { look: FUTURE_CAST.find((c) => c.id === "gato-pinche")!.look });
    this.keep(this.helper);
    this.scene.add(this.helper.root);
    this.helperAt = { ...place(3.5, 1), walk: 0 };
    this.camera.position.set(0, 9.6, 7.4);
    this.camera.lookAt(0, 0.2, -0.1);
    this.hint = "Coge, corta, fríe, emplata y a la ventanilla.";
    this.tell("Bruno Osorio", "¡Comedor lleno! Tizón pica; tú, todo lo demás. ¡Y no me quemes la carne!");
  }

  // ------------------------------------------------------------- dibujo
  private furnish(g: THREE.Group, { kind, food }: Station, col: number) {
    const { builder: b } = this.host;
    b.soft(g, 0, 0.39, 0, CELL - 0.04, 0.78, CELL - 0.04, kind === "window" ? "#3f8f8a" : kind === "stove" ? "#5b5c67" : "#b8794a", 0.05);
    b.soft(g, 0, 0.81, 0, CELL, 0.1, CELL, kind === "stove" ? "#3a3b44" : kind === "window" ? "#fff6e4" : "#ecd2a4", 0.03);
    if (kind === "crate") {
      b.soft(g, 0, 1, 0, 0.92, 0.3, 0.92, "#8a6242", 0.04); b.box(g, 0, 1.14, 0, 0.78, 0.04, 0.78, "#5b3d28");
      for (let i = 0; i < 7; i++) this.food(g, food!, "raw", Math.cos(i * 0.9) * (i ? 0.24 : 0), 1.17, Math.sin(i * 0.9) * (i ? 0.24 : 0), 0.7);
    } else if (kind === "board") { b.soft(g, 0, 0.89, 0, 0.86, 0.07, 0.66, "#d9a765", 0.03); b.box(g, 0.32, 0.94, 0.05, 0.05, 0.02, 0.4, "#dfe5e8"); b.box(g, 0.32, 0.945, 0.32, 0.06, 0.04, 0.18, "#5b3d28"); }
    else if (kind === "stove") { b.hoop(g, 0, 0.88, 0, 0.32, 0.03, "#e2813f").rotation.x = Math.PI / 2; b.lathe(g, 0, 0.88, 0, [[0.02, 0], [0.34, 0], [0.42, 0.13], [0.38, 0.13], [0.32, 0.04], [0.02, 0.04]], "#2b2d33"); b.soft(g, 0, 0.98, 0.6, 0.08, 0.05, 0.5, "#5b3d28", 0.02); }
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
    else { b.sphere(g, x, y + 0.06 * s, z, 0.24 * s, color, 0.5); b.sphere(g, x, y + 0.16 * s, z, 0.23 * s, "#cf8f45", 0.55); for (let i = 0; i < 4; i++) b.sphere(g, x + Math.cos(i * 1.6) * 0.1 * s, y + 0.27 * s, z + Math.sin(i * 1.6) * 0.1 * s, 0.02 * s, "#fff2d4"); }
  }
  /** Modelo de lo que hay en una mesa o en las manos; se rehace solo si cambia. */
  private model(item: Held): THREE.Group {
    const { builder: b } = this.host;
    const g = new THREE.Group();
    if (item.kind === "food") this.food(g, item.food, item.state, 0, 0, 0, 1.25);
    else if (item.kind === "ext") { b.cylinder(g, 0, 0.3, 0, 0.14, 0.5, "#d9483b"); b.cylinder(g, 0, 0.3, 0, 0.145, 0.12, "#ffd24a"); b.sphere(g, 0, 0.55, 0, 0.13, "#d9483b", 0.6); b.soft(g, 0.04, 0.66, 0, 0.22, 0.08, 0.08, "#2b2d33", 0.02); b.tube(g, [[0.12, 0.62, 0], [0.26, 0.5, 0], [0.24, 0.25, 0]], 0.03, "#2b2d33"); }
    else { b.lathe(g, 0, 0, 0, [[0.02, 0], [0.24, 0], [0.4, 0.07], [0.38, 0.08], [0.22, 0.03], [0.02, 0.03]], "#ffffff"); item.foods.forEach((f, i) => this.food(g, f, f === "bread" ? "raw" : f === "meat" ? "cooked" : "cut", i % 2 ? 0.12 : -0.1, 0.04 + i * 0.05, i > 1 ? 0.12 : -0.06, 0.8)); }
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
  get front(): Spot | null {
    const { me } = this;
    const [ax, az] = [me.x + Math.sin(me.angle) * 0.62, me.z + Math.cos(me.angle) * 0.62];
    let best: Spot | null = null, far = 0.98;
    for (const s of this.spots) { const d = Math.hypot(s.x - ax, s.z - az); if (d < far) { far = d; best = s; } }
    return best;
  }
  tap() { if (this.over) super.tap(); else this.grab(); }
  choose(id: string) { if (id === "grab") this.grab(); else if (id === "use" || id === "scope") this.work(); }
  private grab() {
    const { front } = this;
    if (this.over || !front) return;
    const got = useStation(this.held, front, this.orders);
    if (!got.ok) { this.host.sfx("thud", 0.3); if (front.fire > 0) this.note("¡Arde! Trae el extintor K.", false); else if (front.kind === "window" && this.held) this.note("Nadie ha pedido eso.", false); return; }
    this.held = got.held;
    this.host.sfx("click", 0.6);
    if (got.served === undefined) return;
    const [order] = this.orders.splice(got.served, 1);
    const won = orderScore(order);
    this.score += won; this.served++;
    this.host.bell(); this.host.buzz(20);
    this.burst(front.x, 1.3, front.z, ["#ffd24a", "#fff6e4", "#7ed957"], 14, 2.6);
    this.note(`¡${order.name}! +${won}`);
  }
  private work() {
    const { front } = this;
    if (this.over) return;
    if (this.held?.kind === "ext") {
      const { me } = this;
      this.host.fx?.("jet", 0.7);
      this.burst(me.x + Math.sin(me.angle) * 0.9, 1.1, me.z + Math.cos(me.angle) * 0.9, ["#ffffff", "#e6f4fb", "#f6e9c4"], 14, 1.8, 0.13, 3);
      for (const s of this.spots) if (s.fire > 0 && Math.hypot(s.x - me.x, s.z - me.z) < 2.1 && (s.fire -= 0.36) <= 0) { s.fire = 0; s.item = null; s.done = 0; this.host.sfx("rescue", 0.7); this.note("¡Apagado! Clase K para la cocina."); }
      return;
    }
    if (front?.kind === "board" && front.item?.kind === "food" && front.item.state === "raw") this.busy = 1.1;
    else this.host.sfx("thud", 0.2);
  }

  protected play(dt: number) {
    if (this.input.pressed && !this.input.at) this.grab();
    if (!this.over) {
      this.left = Math.max(0, this.left - dt);
      this.walk(dt);
      if ((this.next -= dt) <= 0 && this.orders.length < 4) this.order();
      for (const o of this.orders) o.left -= dt;
      const gone = this.orders.filter((o) => o.left <= 0);
      if (gone.length) { this.orders = this.orders.filter((o) => o.left > 0); this.lost += gone.length; this.score = Math.max(0, this.score - 5 * gone.length); this.host.sfx("thud", 0.6); this.note("Un cliente se fue sin comer.", false); }
      if (this.left <= 0) this.end();
    } else this.me.speed = 0;
    this.cook(dt);
    this.draw(dt);
  }
  private order() {
    const easy = FRENZY.seconds - this.left < 25;
    const recipe = pick(easy ? RECIPES.slice(0, 2) : RECIPES);
    const total = FRENZY.wait + recipe.foods.length * 5;
    this.orders.push({ ...recipe, left: total, total });
    this.next = Math.max(8, 17 - this.served * 0.8);
    this.host.sfx("click", 0.4);
  }
  private blocked(x: number, z: number) { return this.spots.some((s) => Math.abs(s.x - x) < CELL / 2 + 0.24 && Math.abs(s.z - z) < CELL / 2 + 0.24); }
  private walk(dt: number) {
    const { me, input } = this;
    const push = Math.min(1, Math.hypot(input.move.x, input.move.y));
    me.speed += (push - me.speed) * Math.min(1, dt * 14);
    if (push < 0.12) return;
    const to = Math.atan2(input.move.x, -input.move.y);
    me.angle += Math.atan2(Math.sin(to - me.angle), Math.cos(to - me.angle)) * Math.min(1, dt * 16);
    const x = me.x + input.move.x * FRENZY.speed * dt;
    const z = me.z - input.move.y * FRENZY.speed * dt;
    if (!this.blocked(x, me.z)) me.x = x;
    if (!this.blocked(me.x, z)) me.z = z;
    this.busy = Math.max(0, this.busy - dt * 3);
  }
  private cook(dt: number) {
    this.busy = Math.max(0, this.busy - dt);
    const { front, helperAt } = this;
    const chore = this.spots.find((s) => s.kind === "board" && s.item?.kind === "food" && s.item.state === "raw");
    // Tizón va a la tabla que tenga algo y pica con calma.
    const goal = { x: chore?.x ?? place(3.5, 1).x, z: place(0, 1).z - 0.05 };
    const gap = goal.x - helperAt.x;
    helperAt.walk = Math.abs(gap) > 0.05 ? 1 : 0;
    helperAt.x += clamp(gap, -2.4 * dt, 2.4 * dt);
    helperAt.z = goal.z;
    for (const s of this.spots) {
      const { item } = s;
      if (s.kind === "board" && item?.kind === "food" && item.state === "raw") {
        const mine = this.busy > 0 && s === front;
        s.done += (dt / FRENZY.chop) * ((mine ? 1 : 0) + (chore === s && !helperAt.walk && !this.over ? 0.42 : 0));
        if ((this.tick -= dt) <= 0) { this.tick = mine ? 0.13 : 0.3; this.host.sfx("click", mine ? 0.5 : 0.2); }
        if (s.done >= 1) { s.item = { ...item, state: "cut" }; s.done = 0; this.host.sfx("pickup", 0.4); }
      } else if (s.kind === "stove" && item?.kind === "food") {
        if (!this.over) s.done += dt;
        if (item.state === "raw" && s.done >= FRENZY.cook) { s.item = { ...item, state: "cooked" }; this.host.bell(); }
        else if (item.state === "cooked" && s.done >= FRENZY.burn) { s.item = { ...item, state: "burnt" }; s.fire = 1; this.host.fx?.("alarm", 0.7); this.host.buzz([40, 40, 40]); this.note("¡La sartén arde! Extintor K.", false, 2); }
        if (Math.random() < dt * (s.fire > 0 ? 30 : 5)) this.burst(s.x + rand(-0.2, 0.2), 1.1, s.z, s.fire > 0 ? ["#ff8a3d", "#ffd24a", "#e2543f"] : item.state === "cooked" ? ["#8f8a86"] : ["#ffffff"], 1, s.fire > 0 ? 1.7 : 0.6, s.fire > 0 ? 0.17 : 0.09, -1.5);
      }
      if (s.fire > 0 && !this.over) s.fire = Math.min(1, s.fire + dt * 0.05);
    }
  }
  private end() {
    const record = this.host.keep(this.id, this.score);
    this.finish(`${this.served} platos y ${this.score} puntos.${this.lost ? ` Se fueron ${this.lost}.` : ""}${record && this.score ? " ¡Récord!" : ""}`, this.score >= 50);
    this.tell("Bruno Osorio", this.score >= 210 ? "¡Eso es un servicio! Mañana te doy delantal con tu nombre." : this.score >= 50 ? "Han comido, han pagado y nada se ha quemado del todo. Bien." : "Respira. Un plato cada vez: primero la carne, que tarda.");
  }

  private draw(dt: number) {
    const { me, hero, helper, helperAt, front } = this;
    const sign = (i: Held | null) => (i ? JSON.stringify(i) : "");
    for (const s of this.spots) {
      const now = sign(s.item);
      if (now === s.shown) continue;
      s.shown = now;
      if (s.view) this.scene.remove(s.view);
      s.view = s.item ? this.model(s.item) : null;
      if (s.view) { s.view.position.set(s.x, s.kind === "stove" ? 0.93 : s.kind === "board" ? 0.93 : TOP + 0.02, s.z); this.scene.add(s.view); }
    }
    const mine = sign(this.held);
    if (mine !== this.carried) { this.carried = mine; this.carry.clear(); if (this.held) this.carry.add(this.model(this.held)); }
    this.carry.position.set(me.x + Math.sin(me.angle) * 0.42, 0.5, me.z + Math.cos(me.angle) * 0.42);
    this.carry.rotation.y = me.angle;
    this.ring.visible = !!front && !this.over;
    if (front) { this.ring.position.set(front.x, 1.2, front.z); this.ring.scale.setScalar(1 + Math.sin(this.time * 6) * 0.06); }
    for (const { root, fill, spot } of this.bars) {
      const stove = spot.kind === "stove";
      const { item } = spot;
      const raw = item?.kind === "food" && item.state === "raw";
      const hot = stove && item?.kind === "food" && item.state === "cooked";
      root.visible = !!item && (raw && spot.done > 0 || hot);
      if (!root.visible) continue;
      const k = !stove ? spot.done : raw ? spot.done / FRENZY.cook : (spot.done - FRENZY.cook) / (FRENZY.burn - FRENZY.cook);
      fill.scale.x = clamp(k, 0.02, 1);
      (fill.material as THREE.MeshBasicMaterial).color.set(hot ? k > 0.55 && Math.sin(this.time * 20) > 0 ? "#ffffff" : "#e2543f" : "#7ed957");
    }
    hero.root.position.set(me.x, 0, me.z);
    hero.root.rotation.y = me.angle;
    const won = this.over && this.score >= 50;
    hero.animate({ speed: me.speed, spraying: this.busy > 0, heat: false, cheer: won, blocked: false, dancing: false } as Parameters<HeroRig["animate"]>[0], this.time, dt);
    helper.root.position.set(helperAt.x, 0, helperAt.z);
    helper.root.rotation.y = helperAt.walk ? (this.spots.some((s) => s.kind === "board" && s.item && s.x > helperAt.x) ? 1.57 : -1.57) : Math.PI;
    animateRabbit(helper, "walk", false, helperAt.walk * 2.4, this.time, dt, won ? "cheer" : undefined);
  }
  protected meter() { return { value: this.left / FRENZY.seconds, from: 0, to: 0, label: "Tiempo" }; }
  hud(): ActivityHud {
    const hud = super.hud();
    if (this.over) return hud;
    const { front, held } = this;
    const spray = held?.kind === "ext";
    const cut = front?.kind === "board" && front.item?.kind === "food" && front.item.state === "raw";
    const pad: PadButtonHud[] = [
      { id: "grab", icon: "hand", label: held ? "Dejar" : "Coger", at: "e", on: !!held, key: "␣" },
      { id: "use", icon: spray ? "spray" : "knife", label: spray ? "Apagar" : "Cortar", at: "s", on: spray || cut, key: "⇧" },
    ];
    return { ...hud, stick: true, pad, orders: this.orders.map((o) => ({ name: o.name, foods: o.foods, left: o.left / o.total })) };
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Platos", value: String(this.served) }, { label: "Puntos", value: String(this.score) }]; }
}
