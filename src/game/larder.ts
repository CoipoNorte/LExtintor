import * as THREE from "three";
import { buildFruit, buildHaul, FRUIT_SLOTS, type Haul } from "./landFurniture";
import { FULL_HANDS, HAUL_DROP, HAUL_LAID, HAUL_NAMES, SIGNS, TABLE_SHARE, WINE } from "./landLines";
import type { FurnitureDef } from "./level";
import type { QuestHost, QuestOption } from "./trailQuests";

/**
 * La despensa: fruta que se riega y se recoge, canastas que se llevan en las
 * patas y manteles donde se van juntando hasta el próximo pícnic. Vive fuera
 * del nivel, así que lo dejado sigue ahí al volver del sendero.
 */
export const BASKET_FRUIT = 5;
export const BLANKET_ROOM = 4;
/** Segundos que tarda en dar fruta un árbol recién regado. */
export const RIPEN = 3.2;
/** Huecos libres del mantel, sin tapar los platos ni a quien se sienta. */
const LAID_SLOTS: Array<[number, number]> = [[-0.92, 0.02], [0.9, -0.12], [-0.06, -0.68], [0.06, 0.62]];

interface TreeState { stage: "growing" | "ripe"; time: number; left: number[] }
export interface LarderHost extends Pick<QuestHost, "level" | "builder" | "group" | "audio" | "fx" | "puffs" | "water" | "confetti" | "player" | "say" | "hero"> {
  place: string;
  arcade: () => void;
}
const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const rand = (a: number, b: number) => a + Math.random() * (b - a);

export class Larder {
  hands: Haul | null = null;
  /** Frutas sueltas recogidas, de cero a cinco. */
  picked = 0;
  /** Canastas de zanahorias que esperan en el puesto de la huerta. */
  crates = 0;
  /** Racimos cortados para Parra, o null si no hay trato. */
  bunches: number | null = null;
  readonly laid = new Map<string, Haul[]>();
  readonly trees = new Map<string, TreeState>();
  private host: LarderHost | null = null;
  private held: THREE.Group | null = null;
  private heldKey = "";
  private spreads = new Map<string, { key: string; group: THREE.Group }>();
  private fruit = new Map<string, THREE.Group[]>();
  private work: { kind: "water" | "pick"; time: number; span: number; x: number; z: number; beat: number; done: () => void } | null = null;

  // ------------------------------------------------------------------ reglas
  take(kind: Haul): boolean {
    if (this.hands) return false;
    this.hands = kind;
    return true;
  }
  /** Deja en el mantel lo que se lleva. */
  lay(id: string): Haul | null {
    const list = this.laid.get(id) ?? [];
    const { hands } = this;
    if (!hands || list.length >= BLANKET_ROOM) return null;
    this.laid.set(id, [...list, hands]);
    this.hands = null;
    return hands;
  }
  irrigate(tree: string): boolean {
    if (this.trees.has(tree)) return false;
    this.trees.set(tree, { stage: "growing", time: 0, left: FRUIT_SLOTS.map((_, i) => i) });
    return true;
  }
  /** Recoge una fruta. Con la quinta, aparece la canasta en las patas. */
  pluck(tree: string): { slot: number; basket: boolean } | null {
    const state = this.trees.get(tree);
    if (state?.stage !== "ripe" || this.hands) return null;
    const slot = state.left.shift()!;
    if (!state.left.length) this.trees.delete(tree);
    this.picked++;
    const basket = this.picked >= BASKET_FRUIT;
    if (basket) { this.picked = 0; this.hands = "fruit"; }
    return { slot, basket };
  }
  grow(dt: number) { for (const tree of this.trees.values()) if (tree.stage === "growing" && (tree.time += dt) >= RIPEN) tree.stage = "ripe"; }
  /** La cosecha llena canastas: una a las patas y el resto, al puesto. */
  harvest(baskets: number) {
    this.crates = Math.min(9, this.crates + baskets);
    if (this.crates > 0 && this.take("carrot")) this.crates--;
  }

  // ------------------------------------------------------------------ montaje
  attach(host: LarderHost) { this.detach(); this.host = host; }
  detach() {
    for (const group of [this.held, ...[...this.spreads.values()].map((s) => s.group), ...[...this.fruit.values()].flat()]) group?.removeFromParent();
    this.spreads.clear();
    this.fruit.clear();
    this.held = this.work = this.host = null;
    this.heldKey = "";
  }
  key(item: { id: string }) { return `${this.host?.place ?? "camp"}:${item.id}`; }
  laidOn(item: { id: string }): readonly Haul[] { return this.laid.get(this.key(item)) ?? []; }
  clear(item: { id: string }) { this.laid.delete(this.key(item)); }
  get busy() { return !!this.work; }
  get pose() { return this.work ? { hold: true, dip: this.work.kind === "water" ? 0.12 + Math.sin(this.work.time * 5) * 0.05 : 0 } : null; }
  get focus() { return this.work ? { x: this.work.x, z: this.work.z } : null; }
  get tracker(): string | null {
    if (this.hands) return `Llevas ${HAUL_NAMES[this.hands]}. Busca un mantel de pícnic.`;
    if (this.bunches !== null) return this.bunches < WINE.bunches ? `Racimos para Parra: ${this.bunches} de ${WINE.bunches}.` : "Llévale los racimos a Parra.";
    return this.picked ? `Frutas: ${this.picked} de ${BASKET_FRUIT} para la canasta.` : null;
  }

  // ------------------------------------------------------------------ opciones
  options(): QuestOption[] {
    const { host } = this;
    if (!host || this.work) return [];
    const { player, level } = host;
    const list: QuestOption[] = [];
    const add = (id: string, label: string, at: { x: number; z: number }, run: () => void) => list.push({ id: `larder-${id}`, label, x: at.x, z: at.z, run });
    const near = (f: FurnitureDef, reach: number) => {
      const dx = Math.max(0, Math.abs(player.x - f.x) - f.w / 2);
      const dz = Math.max(0, Math.abs(player.z - f.z) - f.d / 2);
      return Math.hypot(dx, dz) < reach;
    };
    for (const f of level.furniture) {
      if (f.kind === "blanket" && this.hands && near(f, 0.9) && this.laidOn(f).length < BLANKET_ROOM) add("lay", HAUL_DROP[this.hands], f, () => this.putDown(f));
      else if (f.kind === "fruittree" && near(f, 1.15)) {
        const state = this.trees.get(this.key(f));
        if (!state) add(`water-${f.id}`, "Regar el árbol", f, () => this.startWater(f));
        else if (state.stage === "ripe") add(`pick-${f.id}`, `Recoger (${this.picked}/${BASKET_FRUIT})`, f, () => this.startPick(f));
      } else if (f.kind === "longtable" && near(f, 0.9)) {
        if (!this.hands) add("sandwich", "Tomar sándwiches", f, () => this.grab("sandwich", "De la fuente grande. Cazuela asiente desde la cocina."));
        else if (this.hands !== "wine") add("share", "Compartir", f, () => this.share(f));
      } else if (f.kind === "stall" && this.crates > 0 && near(f, 0.9)) add("crate", `Tomar canasta (${this.crates})`, f, () => { if (this.grab("carrot", "Con la tierra puesta. Así saben a zanahoria.")) this.crates--; });
      else if (f.kind === "carrots" && near(f, 1) && !list.some((o) => o.id === "larder-harvest")) add("harvest", "Cosechar", player, () => host.arcade());
      else if (f.kind === "vine" && this.bunches !== null && this.bunches < WINE.bunches && near(f, 0.9)) add("bunch", `Cortar uvas (${this.bunches}/${WINE.bunches})`, player, () => this.cutBunch());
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
  private putDown(f: FurnitureDef) {
    const kind = this.lay(this.key(f));
    const { host } = this;
    if (!kind || !host) return;
    host.audio.sfx("thud", 0.4);
    host.audio.sfx("pickup", 0.5);
    host.say(host.hero(), pick(HAUL_LAID[kind]));
    this.sparkle(f.x, 0.4, f.z);
  }
  private share(f: FurnitureDef) {
    const { host } = this;
    this.hands = null;
    host!.audio.sfx("cheese", 0.7);
    host!.say(host!.hero(), pick(TABLE_SHARE));
    this.sparkle(f.x, 1, f.z);
  }
  private cutBunch() {
    const { host } = this;
    this.bunches = (this.bunches ?? 0) + 1;
    host!.audio.sfx("pickup", 0.8);
    const { player } = host!;
    for (let i = 0; i < 9; i++) host!.confetti.spawn(player.x + rand(-0.2, 0.2), 0.9, player.z + rand(-0.2, 0.2), rand(-0.7, 0.7), rand(0.5, 1.6), rand(-0.7, 0.7), 0.7, i % 2 ? 0x7a4f9c : 0x86b05a, 0.09, 0.04, 3);
    if (this.bunches === WINE.bunches) host!.say(host!.hero(), "Tres racimos. Y solo me he comido… ninguno. Casi ninguno.");
  }
  private startWater(f: FurnitureDef) {
    this.startWork("water", f, 1.7, () => {
      this.irrigate(this.key(f));
      this.host!.say(this.host!.hero(), pick(["Bebe, bebe. Hay de sobra.", "Al pie y sin prisa, como dice Membrillo.", "Creo que ha suspirado. Los árboles suspiran, ¿no?"]));
    });
  }
  private startPick(f: FurnitureDef) {
    const { host } = this;
    if (this.hands) { host!.say(host!.hero(), pick(FULL_HANDS)); return; }
    this.startWork("pick", f, 0.42, () => {
      const got = this.pluck(this.key(f));
      if (!got) return;
      const [x, y, z] = FRUIT_SLOTS[got.slot];
      host!.audio.sfx("pickup", 0.7);
      for (let i = 0; i < 5; i++) host!.confetti.spawn(f.x + x, y, f.z + z, rand(-0.6, 0.6), rand(-0.2, 0.8), rand(-0.6, 0.6), 0.8, 0x7fae55, 0.1, 0.05, 2);
      if (got.basket) { host!.audio.sfx("cheese", 0.7); this.sparkle(host!.player.x, 0.9, host!.player.z); host!.say(host!.hero(), "¡Canasta llena! Esto pide un mantel a cuadros."); }
    });
  }
  private startWork(kind: "water" | "pick", f: FurnitureDef, span: number, done: () => void) {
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
    if (!host) return;
    const { work } = this;
    if (work) {
      work.time += dt;
      if (work.kind === "water" && (work.beat -= dt) <= 0) {
        work.beat = 0.1;
        host.audio.sfx("splash", 0.12);
        for (let i = 0; i < 5; i++) host.water.spawn(host.player.x + (work.x - host.player.x) * 0.55 + rand(-0.15, 0.15), 0.78, host.player.z + (work.z - host.player.z) * 0.55 + rand(-0.15, 0.15), (work.x - host.player.x) * 0.5, 0.2, (work.z - host.player.z) * 0.5, 0.6, 0xbfe8f5, 0.08, 0.04, 5);
      }
      if (work.time >= work.span) { this.work = null; work.done(); }
    }
    this.showHeld(hide);
    this.showSpreads();
    this.showFruit();
  }

  private showHeld(hide: boolean) {
    const host = this.host!;
    const key = this.work?.kind === "water" ? "can" : hide ? "" : this.hands ?? "";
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
    for (const f of host.level.furniture) {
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
    for (const f of host.level.furniture) {
      if (f.kind !== "fruittree") continue;
      const state = this.trees.get(this.key(f));
      let meshes = this.fruit.get(f.id);
      if (!state) { if (meshes) { for (const m of meshes) m.removeFromParent(); this.fruit.delete(f.id); } continue; }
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
      const { time, stage, left } = state;
      meshes.forEach((m, i) => {
        m.visible = left.includes(i);
        const k = stage === "ripe" ? 1 : Math.max(0.01, Math.min(1, (time - 0.5 - i * 0.35) / 0.9));
        m.scale.setScalar(k * (1 + Math.sin(Math.min(1, k) * Math.PI) * 0.35));
      });
      if (stage === "ripe") host.fx.glow(f.x, 0.08, f.z, 2.6, 0.16, true);
    }
  }
}
