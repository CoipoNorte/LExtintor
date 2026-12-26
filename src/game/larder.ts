import * as THREE from "three";
import { DECAL_RING } from "./fx";
import { buildFruit, buildHaul, FRUIT_SLOTS, treeFruit, type Haul } from "./landFurniture";
import { DROPS, FULL_HANDS, HAUL_DROP, HAUL_LAID, HAUL_NAMES, SIGNS, TABLE_SHARE, WINE } from "./landLines";
import { usableFurniture, type FurnitureDef } from "./level";
import type { QuestHost, QuestOption } from "./trailQuests";

/**
 * La despensa: fruta que se riega y se recoge, canastas que se llevan en las
 * patas y manteles donde se van juntando hasta el próximo pícnic. Vive fuera
 * del nivel, así que lo dejado sigue ahí al volver del sendero.
 */
export const BASKET_FRUIT = 5;
export const BLANKET_ROOM = 4;
/** Cosas que caben en el bolsillo. */
export const BAG_ROOM = 6;
/** Segundos en las patas antes de pasar al bolsillo. */
export const SHOW_HAUL = 3.5;
/** Riego: segundos de agua hasta llenar, frutas que caen y descanso del árbol. */
export const TREE = { fill: 2.4, drop: 3, rest: 60, /** Alcance del chorro hasta el tronco. */ reach: 3 };
/** Gotas del anillo que marca cuánto ha bebido. */
const RING = 14;
/** Huecos libres del mantel, sin tapar los platos ni a quien se sienta. */
const LAID_SLOTS: Array<[number, number]> = [[-0.92, 0.02], [0.9, -0.12], [-0.06, -0.68], [0.06, 0.62]];

interface TreeState { charge: number; rest: number; dry: number }
interface Drop { place: string; kind: number; from: [number, number, number]; x: number; z: number; time: number; mesh: THREE.Group | null }
export interface LarderHost extends Pick<QuestHost, "level" | "builder" | "group" | "audio" | "fx" | "puffs" | "water" | "confetti" | "player" | "say" | "hero"> {
  place: string;
  arcade: (id: "carrots" | "grapes") => void;
  /** Canasta de fruta completa. */
  basket: () => void;
}
/** Segundos que tarda una fruta en llegar al suelo. */
const FALL = 0.55;
const DROP_SHAPE = new THREE.SphereGeometry(0.085, 10, 8);
const DROP_PAINT = new THREE.MeshBasicMaterial({ color: "#2f9bff" });
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class Larder {
  /** Ventajas ganadas: sitio, caudal y descanso de los árboles. */
  room = BAG_ROOM;
  pour = 1;
  sap = 1;
  /** Bolsillo: lo que se lleva encima. Lo último en entrar se ve un momento en las patas. */
  readonly bag: Haul[] = [];
  /** Segundos que quedan con lo último en las patas, antes de guardarlo. */
  private shown = 0;
  /** Frutas sueltas recogidas, de cero a cinco. */
  picked = 0;
  /** Canastas de zanahorias que esperan en el puesto de la huerta. */
  crates = 0;
  /** Mejor ronda de racimos atajados para Parra, o null si no hay trato. */
  bunches: number | null = null;
  readonly laid = new Map<string, Haul[]>();
  /** Mantas cuyo aviso se quitó desde el mapa. Dejar algo más lo devuelve. */
  private readonly quiet = new Set<string>();
  spreadMarks() {
    return (this.host?.level.furniture ?? []).filter((f) => f.kind === "blanket" && this.laidOn(f).length > 0).map((f) => ({ id: f.id, x: f.x, z: f.z, muted: this.quiet.has(this.key(f)) }));
  }
  toggleMark(id: string) { const key = this.key({ id }); if (!this.quiet.delete(key)) this.quiet.add(key); }
  readonly trees = new Map<string, TreeState>();
  private host: LarderHost | null = null;
  private held: THREE.Group | null = null;
  private heldKey = "";
  private rings = new Map<string, THREE.Mesh[]>();
  readonly drops: Drop[] = [];
  private sulk = 0;
  private spreads = new Map<string, { key: string; group: THREE.Group }>();
  private fruit = new Map<string, THREE.Group[]>();
  private work: { kind: "water"; time: number; span: number; x: number; z: number; beat: number; done: () => void } | null = null;

  // ------------------------------------------------------------------ reglas
  /** Lo último que se guardó, o null con el bolsillo vacío. */
  get hands(): Haul | null { return this.bag[this.bag.length - 1] ?? null; }
  get full() { return this.bag.length >= this.room; }
  /** Se está enseñando algo en las patas; después, al bolsillo. */
  get holding() { return this.shown > 0 && !!this.hands; }
  take(kind: Haul): boolean {
    if (this.full) return false;
    this.bag.push(kind);
    this.shown = SHOW_HAUL;
    return true;
  }
  /** Saca una cosa del bolsillo; sin decir cuál, la última. */
  private draw(kind = this.hands): Haul | null {
    const at = kind ? this.bag.lastIndexOf(kind) : -1;
    if (at < 0) return null;
    this.shown = 0;
    return this.bag.splice(at, 1)[0];
  }
  /** Deja en el mantel algo del bolsillo. */
  lay(id: string, kind?: Haul): Haul | null {
    const list = this.laid.get(id) ?? [];
    const out = list.length < BLANKET_ROOM ? this.draw(kind) : null;
    if (out) { this.laid.set(id, [...list, out]); this.quiet.delete(id); }
    return out;
  }
  /** Agua al pie de un árbol durante `dt` segundos. Al llenarse suelta fruta y descansa un minuto. */
  soak(tree: string, dt: number): "filling" | "full" | "resting" {
    const state = this.trees.get(tree) ?? { charge: 0, rest: 0, dry: 0 };
    this.trees.set(tree, state);
    if (state.rest > 0) return "resting";
    state.dry = 0;
    state.charge = Math.min(1, state.charge + dt * this.pour / TREE.fill);
    if (state.charge < 1) return "filling";
    state.charge = 0;
    state.rest = TREE.rest * this.sap;
    return "full";
  }
  /** Recoge una fruta caída. Con la quinta se arma la canasta. */
  gather(): "fruit" | "basket" | null {
    if (this.picked + 1 >= BASKET_FRUIT) {
      if (!this.take("fruit")) return null;
      this.picked = 0;
      return "basket";
    }
    this.picked++;
    return "fruit";
  }
  grow(dt: number) {
    for (const [id, tree] of this.trees) {
      tree.rest = Math.max(0, tree.rest - dt);
      // Sin agua, lo ya regado se va secando despacio.
      if ((tree.dry += dt) > 2.5) tree.charge = Math.max(0, tree.charge - dt / 9);
      if (!tree.rest && !tree.charge) this.trees.delete(id);
    }
  }
  /** La cosecha llena canastas: una a las patas y el resto, al puesto. */
  harvest(baskets: number) {
    this.crates = Math.min(9, this.crates + baskets);
    if (baskets > 0 && this.take("carrot")) this.crates--;
  }

  /** Lo atajado en una ronda de vendimia. Vale la mejor. */
  vintage(caught: number) { this.bunches = Math.max(this.bunches ?? 0, Math.min(WINE.bunches, caught)); }

  // ------------------------------------------------------------------ montaje
  attach(host: LarderHost) { this.detach(); this.host = host; }
  detach() {
    for (const group of [this.held, ...[...this.spreads.values()].map((s) => s.group), ...[...this.fruit.values()].flat(), ...[...this.rings.values()].flat(), ...this.drops.map((d) => d.mesh)]) group?.removeFromParent();
    this.spreads.clear();
    this.fruit.clear();
    this.rings.clear();
    for (const d of this.drops) d.mesh = null;
    this.held = this.work = this.host = null;
    this.heldKey = "";
  }
  key(item: { id: string }) { return `${this.host?.place ?? "camp"}:${item.id}`; }
  laidOn(item: { id: string }): readonly Haul[] { return this.laid.get(this.key(item)) ?? []; }
  clear(item: { id: string }) { this.laid.delete(this.key(item)); this.quiet.delete(this.key(item)); }
  get busy() { return !!this.work; }
  get pose() { return this.work ? { hold: true, dip: 0.12 + Math.sin(this.work.time * 5) * 0.05 } : null; }
  get focus() { return this.work ? { x: this.work.x, z: this.work.z } : null; }
  get tracker(): string | null {
    if (this.bunches !== null) return this.bunches < WINE.bunches ? `Ataja ${WINE.bunches} racimos en una ronda${this.bunches ? ` (mejor: ${this.bunches})` : ""}.` : "Parra te debe una botella.";
    if (this.drops.some((d) => d.place === this.host?.place)) return `Frutas: ${this.picked} de ${BASKET_FRUIT}. Hay más caídas al pie del árbol.`;
    if (this.holding) return `Al bolsillo: ${HAUL_NAMES[this.hands!]}. Déjalo en un mantel de pícnic.`;
    return this.picked ? `Frutas: ${this.picked} de ${BASKET_FRUIT} para la canasta.` : null;
  }

  // ------------------------------------------------------------------ opciones
  options(): QuestOption[] {
    const { host } = this;
    if (!host || this.work) return [];
    const { player, level } = host;
    const list: QuestOption[] = [];
    const add = (id: string, label: string, at: { x: number; z: number }, run: () => void) => list.push({ id: `larder-${id}`, label, x: at.x, z: at.z, run, owner: "kind" in at ? at as FurnitureDef : undefined });
    const near = (f: FurnitureDef, reach: number) => {
      const dx = Math.max(0, Math.abs(player.x - f.x) - f.w / 2);
      const dz = Math.max(0, Math.abs(player.z - f.z) - f.d / 2);
      return Math.hypot(dx, dz) < reach;
    };
    for (const f of usableFurniture(level)) {
      if (f.kind === "blanket" && this.hands && near(f, 0.9) && this.laidOn(f).length < BLANKET_ROOM) for (const kind of [...new Set([...this.bag].reverse())]) add(`lay-${kind}`, HAUL_DROP[kind], f, () => this.putDown(f, kind));
      else if (f.kind === "fruittree" && near(f, 1.15)) {
        if (!this.trees.get(this.key(f))?.rest) add(`water-${f.id}`, "Regar el árbol", f, () => this.startWater(f));
      } else if (f.kind === "longtable" && near(f, 0.9)) {
        if (!this.bag.includes("sandwich")) add("sandwich", "Tomar sándwiches", f, () => this.grab("sandwich", "De la fuente grande. Cazuela asiente desde la cocina."));
        const treat = this.bag.find((kind) => kind !== "wine");
        if (treat) add("share", `Compartir ${HAUL_NAMES[treat]}`, f, () => this.share(f, treat));
      } else if (f.kind === "stall" && this.crates > 0 && near(f, 0.9)) add("crate", `Tomar canasta (${this.crates})`, f, () => { if (this.grab("carrot", "Con la tierra puesta. Así saben a zanahoria.")) this.crates--; });
      else if (f.kind === "carrots" && near(f, 1) && !list.some((o) => o.id === "larder-harvest")) add("harvest", "Cosechar", player, () => host.arcade("carrots"));
      else if (f.kind === "vine" && near(f, 0.9) && !list.some((o) => o.id === "larder-grapes")) add("grapes", "Atajar uvas", player, () => host.arcade("grapes"));
      else if (f.kind === "signpost" && near(f, 0.9)) add("sign", "Leer el cartel", f, () => host.say("Cartel", SIGNS[f.variant % SIGNS.length]));
      else if (f.kind === "well" && near(f, 0.8)) add("well", "Asomarse al pozo", f, () => { host.audio.nature("plop", 0.7); host.say(host.hero(), pick(["Eco… eco… Me ha contestado mejor de lo que he hablado.", "Abajo se ve el cielo. Un cielo pequeñito, para emergencias."])); });
      else if (f.kind === "scarecrow" && near(f, 0.8)) add("scarecrow", "Saludar", f, () => host.say(host.hero(), pick(["Buenas, Eustaquio. Bonita camisa. Bonito… todo.", "No contesta. Es el mejor oyente de la huerta."])));
    }
    return list;
  }

  /** Toma algo si hay patas libres; si no, lo comenta. */
  grab(kind: Haul, text?: string): boolean {
    const { host } = this;
    const ok = this.take(kind);
    if (!host) return ok;
    if (!ok) { host.say(host.hero(), pick(FULL_HANDS)); host.audio.sfx("click", 0.5); return false; }
    host.audio.sfx("pickup", 0.8);
    if (text) host.say(host.hero(), text);
    return true;
  }
  private putDown(f: FurnitureDef, what: Haul) {
    const kind = this.lay(this.key(f), what);
    const { host } = this;
    if (!kind || !host) return;
    host.audio.sfx("thud", 0.4);
    host.audio.sfx("pickup", 0.5);
    host.say(host.hero(), pick(HAUL_LAID[kind]));
    this.sparkle(f.x, 0.4, f.z);
  }
  private share(f: FurnitureDef, kind: Haul) {
    const { host } = this;
    this.draw(kind);
    host!.audio.sfx("cheese", 0.7);
    host!.say(host!.hero(), pick(TABLE_SHARE));
    this.sparkle(f.x, 1, f.z);
  }
  private startWater(f: FurnitureDef) {
    this.startWork("water", f, 1.8, () => {
      this.water(f, TREE.fill);
      this.host!.say(this.host!.hero(), pick(["Bebe, bebe. Hay de sobra.", "Al pie y sin prisa, como dice Membrillo.", "Creo que ha suspirado. Los árboles suspiran, ¿no?"]));
    });
  }
  /** El árbol o el frutal al que llega el chorro, o null. El agua cae en su raíz. */
  aim(x: number, z: number, facing: number): FurnitureDef | null {
    let best: FurnitureDef | null = null;
    let score = Infinity;
    for (const f of this.host ? usableFurniture(this.host.level) : []) {
      if (treeFruit(f, this.host!.level.seed) === null) continue;
      const dx = f.x - x;
      const dz = f.z - z;
      const far = Math.hypot(dx, dz);
      if (far > TREE.reach || far > 0.9 && (dx * Math.sin(facing) + dz * Math.cos(facing)) / far < 0.6) continue;
      if (far < score) { score = far; best = f; }
    }
    return best;
  }
  /** Agua en la raíz. Al llenarse, tres frutas al suelo. */
  water(f: FurnitureDef, dt: number) {
    const { host } = this;
    if (!host) return;
    const state = this.soak(this.key(f), dt);
    if (state === "resting") {
      if (this.sulk > 0) return;
      this.sulk = 7;
      host.say(host.hero(), `${pick(DROPS.rest)} Le quedan ${Math.ceil(this.trees.get(this.key(f))!.rest)} s.`);
      return;
    }
    if (state === "filling") return;
    const kind = treeFruit(f, host.level.seed)!;
    this.sulk = 7;
    host.audio.sfx("cheese", 0.6);
    host.say(host.hero(), pick(DROPS.fall));
    this.sparkle(f.x, 1.6, f.z);
    for (let i = 0; i < TREE.drop; i++) {
      const [x, y, z] = FRUIT_SLOTS[i];
      // Caen hacia el lado de la cámara, donde se ven y se pisan sin rodear el tronco.
      const a = 0.1 + i * 0.7 + rand(-0.12, 0.12);
      this.drops.push({ place: host.place, kind, from: [f.x + x, y, f.z + z], x: f.x + Math.cos(a) * 1.35, z: f.z + Math.sin(a) * 1.35, time: -i * 0.16, mesh: null });
    }
  }
  private updateDrops(dt: number) {
    const host = this.host!;
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      if (d.place !== host.place) continue;
      const before = d.time;
      d.time += dt;
      if (!d.mesh) { d.mesh = new THREE.Group(); buildFruit(host.builder, d.mesh, 0, 0, 0, d.kind, 0.17); host.group.add(d.mesh); }
      const k = Math.max(0, Math.min(1, d.time / FALL));
      if (before < FALL && d.time >= FALL) host.audio.sfx("thud", 0.3);
      const bounce = d.time > FALL ? Math.abs(Math.sin((d.time - FALL) * 9)) * Math.max(0, 0.3 - (d.time - FALL) * 0.45) : 0;
      d.mesh.position.set(d.from[0] + (d.x - d.from[0]) * k, d.from[1] + (0.2 - d.from[1]) * k * k + bounce, d.from[2] + (d.z - d.from[2]) * k);
      if (d.time < FALL + 0.15) continue;
      host.fx.glow(d.x, 0.12, d.z, 0.95, 0.4 + Math.sin(d.time * 5) * 0.12, true);
      if (Math.hypot(host.player.x - d.x, host.player.z - d.z) > 0.8) continue;
      const got = this.gather();
      if (got === "basket") host.basket();
      if (!got) continue;
      d.mesh.removeFromParent();
      this.drops.splice(i, 1);
      host.audio.sfx("pickup", 0.7);
      this.sparkle(d.x, 0.3, d.z);
      if (got === "basket") { host.audio.sfx("cheese", 0.7); host.say(host.hero(), "¡Cinco! Canasta hecha y al bolsillo. Esto pide un mantel a cuadros."); }
    }
  }
  /** Anillo de gotas azules al pie: se van encendiendo según bebe el árbol. */
  private showCharge() {
    const host = this.host!;
    for (const f of usableFurniture(host.level)) {
      if (f.kind !== "fruittree" && f.kind !== "tree") continue;
      const charge = this.trees.get(this.key(f))?.charge ?? 0;
      let ring = this.rings.get(f.id);
      if (!charge) { if (ring) { for (const m of ring) m.removeFromParent(); this.rings.delete(f.id); } continue; }
      if (!ring) {
        const r = f.kind === "fruittree" ? 0.86 : 0.7;
        ring = Array.from({ length: RING }, (_, i) => {
          const a = (i / RING) * Math.PI * 2 + Math.PI / 4;
          const m = new THREE.Mesh(DROP_SHAPE, DROP_PAINT);
          m.position.set(f.x + Math.cos(a) * r, 0.2, f.z + Math.sin(a) * r);
          m.userData.dynamic = true;
          host.group.add(m);
          return m;
        });
        this.rings.set(f.id, ring);
      }
      ring.forEach((m, i) => m.scale.setScalar(Math.max(0.28, Math.min(1, charge * RING - i))));
      host.fx.decal(DECAL_RING, f.x, 0.13, f.z, 2.3 + Math.sin(charge * 40) * 0.05, 0.25 + charge * 0.75, 0x2f9bff, 0.4);
    }
  }
  private startWork(kind: "water", f: FurnitureDef, span: number, done: () => void) {
    const { player } = this.host!;
    player.facing = Math.atan2(f.x - player.x, f.z - player.z);
    this.work = { kind, time: 0, span, x: f.x, z: f.z, beat: 0, done };
  }
  private sparkle(x: number, y: number, z: number) {
    for (let i = 0; i < 14; i++) this.host!.confetti.spawn(x + rand(-0.4, 0.4), y, z + rand(-0.4, 0.4), rand(-1, 1), rand(1, 2.4), rand(-1, 1), rand(0.6, 1.1), [0xfff3c4, 0xf4a6b8, 0x8fc0e0][i % 3], 0.1, 0.04, 3);
  }

  // ------------------------------------------------------------------ dibujo
  /** `hide`: las patas están en otra cosa (pícnic, apagar fuego). */
  update(dt: number, hide: boolean) {
    const { host } = this;
    this.grow(dt);
    this.shown = Math.max(0, this.shown - dt);
    this.sulk = Math.max(0, this.sulk - dt);
    if (!host) return;
    const { work } = this;
    if (work) {
      work.time += dt;
      if ((work.beat -= dt) <= 0) {
        work.beat = 0.1;
        host.audio.sfx("splash", 0.12);
        for (let i = 0; i < 5; i++) host.water.spawn(host.player.x + (work.x - host.player.x) * 0.55 + rand(-0.15, 0.15), 0.78, host.player.z + (work.z - host.player.z) * 0.55 + rand(-0.15, 0.15), (work.x - host.player.x) * 0.5, 0.2, (work.z - host.player.z) * 0.5, 0.6, 0xbfe8f5, 0.08, 0.04, 5);
      }
      if (work.time >= work.span) { this.work = null; work.done(); }
    }
    this.showHeld(hide);
    this.showSpreads();
    this.showFruit();
    this.showCharge();
    this.updateDrops(dt);
  }

  private showHeld(hide: boolean) {
    const host = this.host!;
    const key = this.work ? "can" : hide || !this.holding ? "" : this.hands ?? "";
    if (key !== this.heldKey) {
      this.heldKey = key;
      this.held?.removeFromParent();
      this.held = null;
      if (key) {
        const g = this.held = new THREE.Group();
        const b = host.builder;
        if (key === "can") { b.taper(g, 0, 0, 0, 0.12, 0.1, 0.2, "#5f9cb5", 14); b.taper(g, 0, 0.05, 0.2, 0.024, 0.02, 0.24, "#5f9cb5", 8).rotation.x = 0.85; b.hoop(g, 0, 0.08, -0.1, 0.09, 0.016, "#3f7d97").rotation.y = Math.PI / 2; }
        else buildHaul(b, g, key as Haul);
        host.group.add(g);
      }
    }
    if (!this.held) return;
    const { player } = host;
    const can = key === "can";
    this.held.position.set(player.x + Math.sin(player.facing) * 0.44, can ? 0.72 : 0.52, player.z + Math.cos(player.facing) * 0.44);
    this.held.rotation.set(can ? 0.5 : 0, player.facing, 0, "YXZ");
  }

  private showSpreads() {
    const host = this.host!;
    for (const f of usableFurniture(host.level)) {
      if (f.kind !== "blanket") continue;
      const list = this.laidOn(f);
      const key = list.join();
      const old = this.spreads.get(f.id);
      if ((old?.key ?? "") === key) continue;
      old?.group.removeFromParent();
      const group = new THREE.Group();
      group.position.set(f.x, 0.08, f.z);
      list.forEach((kind, i) => { const one = new THREE.Group(); one.position.set(LAID_SLOTS[i][0], 0, LAID_SLOTS[i][1]); one.scale.setScalar(0.92); buildHaul(host.builder, one, kind); group.add(one); });
      host.group.add(group);
      this.spreads.set(f.id, { key, group });
    }
  }

  private showFruit() {
    const host = this.host!;
    for (const f of usableFurniture(host.level)) {
      if (f.kind !== "fruittree") continue;
      const rest = this.trees.get(this.key(f))?.rest ?? 0;
      let meshes = this.fruit.get(f.id);
      if (!meshes) {
        meshes = FRUIT_SLOTS.map(([x, y, z]) => {
          const g = new THREE.Group();
          // Sin girar con el árbol: siempre cuelgan del lado que se ve.
          g.position.set(f.x + x, y, f.z + z);
          buildFruit(host.builder, g, 0, 0, 0, f.variant, 0.13);
          host.group.add(g);
          return g;
        });
        this.fruit.set(f.id, meshes);
      }
      const close = Math.abs(f.x - host.player.x) + Math.abs(f.z - host.player.z) < 24;
      // Las que cayeron vuelven a crecer mientras el árbol descansa.
      meshes.forEach((m, i) => { const k = i < TREE.drop ? Math.max(0, 1 - rest / (TREE.rest * 0.85)) : 1; m.visible = k > 0.02 && close; m.scale.setScalar(Math.max(0.01, k)); });
    }
  }
}
