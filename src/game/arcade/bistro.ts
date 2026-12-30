import * as THREE from "three";
import type { ActivityHud } from "../rules/campSpots";
import { KITCHEN_FURNITURE } from "../sites/kitchenFurniture";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";
import { dripShape, flameShape, Wisps } from "./looks";
import { Arcade, clamp, pick, rand, type ArcadeHost } from "./stage";

/** Los cinco minijuegos del Restaurante: tapar sartenes, hora punta, campana, pizza y bandeja. */
const Q = Math.PI / 2;
const DARK = "#2b2d33";
const STEEL = "#b9c0c4";

export abstract class BistroGame extends Arcade {
  protected prop(kind: FurnitureKind, w: number, d: number, h: number, variant = 0): THREE.Group {
    return this.bake((g) => KITCHEN_FURNITURE[kind]!(this.host.builder, g, { id: kind, kind, x: 0, z: 0, w, d, h, rot: 0, room: 0, burnable: false, variant } as FurnitureDef));
  }
  /** Cocina de fondo: suelo a cuadros, azulejo y repisa con ollas. */
  protected kitchen(back = -2.4) {
    const { builder: b } = this.host;
    this.bake((g) => {
      b.box(g, 0, -0.1, 4, 26, 0.2, 18, "#d9d6cb");
      for (let i = 0; i < 40; i++) b.box(g, -9.5 + (i % 10) * 2 + (Math.floor(i / 10) % 2), 0.005, back + 1 + Math.floor(i / 10) * 1.4, 1, 0.01, 0.7, "#c3c4bd");
      b.box(g, 0, 2.5, back, 26, 5.2, 0.2, "#f0e2c8");
      b.box(g, 0, 1.2, back + 0.12, 26, 0.12, 0.06, "#b5452f");
      b.box(g, 0, 2.5, back + 0.3, 9, 0.08, 0.5, "#a8703f");
      for (let i = 0; i < 7; i++) { const c = ["#4f8fc0", "#d98a2e", "#6fa04a", "#c1452f"][i % 4]; b.cylinder(g, -3.6 + i * 1.2, 2.72, back + 0.3, 0.16 + (i % 3) * 0.04, 0.34, c); }
    });
  }
  protected puffs(count: number) { return new Wisps(this.scene, (thing) => this.keep(thing), count); }
  private steer = 0;
  /** Teclado y mando: un paso por pulsación. */
  protected stepped(): number {
    const way = Math.abs(this.input.move.x) > 0.5 ? Math.sign(this.input.move.x) : 0;
    const step = way !== this.steer ? way : 0;
    this.steer = way;
    return step;
  }
  protected queued = false;
  tap() { if (this.over) super.tap(); else this.queued = true; }
  protected tapped() { const on = this.input.pressed || this.queued; this.queued = false; return on; }
}

/** Tres sartenes de distinto tamaño; `heat` de 0 a 1, y a 1 prende. */
export const LIDS = { seconds: 60, lives: 3, burn: 6.5 };
const SIZES = [{ id: "s", label: "Pequeña", r: 0.26 }, { id: "m", label: "Mediana", r: 0.37 }, { id: "l", label: "Grande", r: 0.49 }] as const;
interface Hob { size: number; heat: number; calm: number; pan: THREE.Group; lid: THREE.Group; covered: number }

export class LidDash extends BistroGame {
  readonly id = "pans" as const;
  private hobs: Hob[] = [];
  private smoke: Wisps;
  private hand: THREE.Group;
  private flames: THREE.Mesh[] = [];
  private cursor = 1;
  private left = LIDS.seconds;
  private lives = LIDS.lives;
  private points = 0;
  private saved = 0;

  constructor(host: ArcadeHost) {
    super(host, "#f0d9ae", [16, 40]);
    this.frame = { v: 34, h: 42 };
    this.shadeAt(0, 0, 6);
    this.kitchen();
    const { builder: b } = host;
    this.bake((g) => {
      b.soft(g, 0, 0.44, 0, 5, 0.88, 1.6, STEEL, 0.05); b.box(g, 0, 0.9, 0, 4.9, 0.05, 1.5, DARK);
      for (const x of [-1.6, 0, 1.6]) { b.hoop(g, x, 0.94, 0, 0.42, 0.025, "#5fa8e8").rotation.x = Q; b.cylinder(g, x, 0.7, 0.82, 0.08, 0.08, "#c1452f").rotation.x = Q; }
    });
    this.smoke = this.puffs(18);
    this.hand = this.glove(this.scene, "kitchen", [0, 0, 0], [0.25, 0.1, 1], 1.1);
    this.hand.visible = false;
    const flame = this.keep(flameShape(0.3, 1));
    for (let i = 0; i < 3; i++) { const mesh = new THREE.Mesh(flame, this.keep(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.94 }))); mesh.visible = false; this.scene.add(mesh); this.flames.push(mesh); }
    [0, 1, 2].sort(() => Math.random() - 0.5).forEach((size, i) => this.hobs.push(this.nextHob(i, size, rand(0.4, 1.2) + i * 1.6)));
    this.camera.position.set(0, 3.9, 5.2);
    this.camera.lookAt(0, 0.95, 0);
    this.hint = "Mira cuál humea y elige una tapa de su tamaño.";
    this.tell("Tizón", "Primero humea, luego prende. ¡La tapa justa, y desde un lado!");
  }
  private nextHob(slot: number, size: number, calm: number): Hob {
    const { builder: b } = this.host;
    const { r } = SIZES[size];
    const pan = this.bake((g) => { b.cylinder(g, 0, 0.06, 0, r, 0.12, DARK); b.cylinder(g, 0, 0.125, 0, r * 0.86, 0.02, "#e8a33a"); b.box(g, 0, 0.08, r + 0.28, 0.09, 0.05, 0.56, "#4a3324"); });
    const lid = this.bake((g) => { b.cylinder(g, 0, 0.03, 0, r * 1.04, 0.05, "#d5dadc"); b.sphere(g, 0, 0.05, 0, r * 0.8, "#c4cbce", 0.25); b.sphere(g, 0, 0.05 + r * 0.24, 0, 0.06, "#c1452f"); });
    pan.position.set((slot - 1) * 1.6, 0.95, 0); lid.visible = false;
    return { size, heat: 0, calm, pan, lid, covered: 0 };
  }
  protected action() { return `Tapa ${SIZES[this.cursor].label.toLowerCase()}`; }
  hud(): ActivityHud {
    return { ...super.hud(), choices: this.over ? null : [{ label: "Tapa", items: SIZES.map((s, i) => ({ id: s.id, label: s.label, on: i === this.cursor })) }] };
  }
  choose(id: string) {
    const size = SIZES.findIndex((s) => s.id === id);
    if (this.over || size < 0) return;
    this.cursor = size;
    const hob = this.hobs.find((h) => h.size === size && h.heat > 0 && !h.covered);
    if (!hob) {
      this.points = Math.max(0, this.points - 1);
      this.host.sfx("thud", 0.6); this.note("Esa sartén no humea. −1", false, 0.9);
      return;
    }
    const won = hob.heat < 0.5 ? 3 : 2;
    this.points += won; this.saved++;
    hob.covered = 0.9; hob.lid.visible = true;
    this.host.sfx("pickup", 0.6); this.note(won === 3 ? "¡A tiempo! +3" : "¡Por los pelos! +2", true, 0.8);
  }
  protected play(dt: number) {
    if (this.over) return;
    this.cursor = (this.cursor + this.stepped() + 3) % 3;
    const tapped = this.tapped();
    if (tapped && !this.input.at) this.choose(SIZES[this.cursor].id);
    if ((this.left -= dt) <= 0) { this.left = 0; this.end(); return; }
    const rush = 1 + (LIDS.seconds - this.left) / 45;
    this.smoke.hide();
    this.hand.visible = false;
    this.hobs.forEach((hob, i) => {
      const x = (i - 1) * 1.6;
      if (hob.covered) {
        hob.covered -= dt;
        const near = Math.max(0, hob.covered - 0.7), away = Math.max(0, 0.6 - hob.covered);
        hob.lid.position.set(x + near * 5, 1.09 + near * 0.8, 0);
        // La mano trae la tapa, la deja y se retira.
        if (away < 0.45) { this.hand.visible = true; this.hand.position.set(hob.lid.position.x, hob.lid.position.y + 0.14 + SIZES[hob.size].r * 0.24 + away, 0.02 + away * 5); }
        if (hob.covered <= 0) this.swap(i);
        return;
      }
      if ((hob.calm -= dt * rush) > 0) return;
      hob.heat += dt * rush / LIDS.burn;
      for (let k = 0; k < 6; k++) {
        const t = (this.time * 0.6 + k / 6) % 1;
        this.smoke.put(i * 6 + k, x + Math.sin(t * 5 + k) * 0.14, 1.1 + t * 1.25, 0.05, t, (0.16 + t * 0.2) * (0.7 + hob.heat), hob.heat > 0.7 ? "#4a443f" : hob.heat > 0.4 ? "#8f8880" : "#fffaf2", 0.5 + hob.heat * 0.4);
      }
      if (hob.heat >= 1) {
        this.lives--; this.host.sfx("boom", 0.5); this.host.buzz(70);
        this.flames[i].position.set(x, 1.5, 0); this.flames[i].userData.t = 0.8;
        this.note("¡Prendió!", false, 1.1);
        this.swap(i);
      }
    });
    for (const flame of this.flames) { flame.userData.t = (flame.userData.t ?? 0) - dt; flame.visible = flame.userData.t > 0; flame.scale.setScalar(0.8 + Math.sin(this.time * 30) * 0.15); }
    if (this.lives <= 0) this.end();
  }
  /** La sartén se cambia por otra: el tamaño puede ser distinto, sin repetir con las vecinas. */
  private swap(i: number) {
    const old = this.hobs[i];
    old.pan.removeFromParent(); old.lid.removeFromParent();
    const other = this.hobs.findIndex((h, k) => k !== i && h.heat <= 0 && !h.covered);
    let { size } = old;
    if (other >= 0 && Math.random() < 0.6) {
      // Se intercambian los tamaños de dos sartenes frías.
      const mate = this.hobs[other];
      size = mate.size;
      mate.pan.removeFromParent(); mate.lid.removeFromParent();
      this.hobs[other] = this.nextHob(other, old.size, mate.calm);
    }
    this.hobs[i] = this.nextHob(i, size, rand(0.6, 2.4));
  }
  private end() {
    const record = this.host.keep("pans", this.points);
    this.finish(`${this.saved} sartenes a salvo, ${this.points} puntos.${record && this.points ? " ¡Récord de la cocina!" : ""}`, this.points >= 18);
    this.tell("Tizón", this.lives > 0 ? "Ni una llama. Mis bigotes te lo agradecen." : "El aceite no espera. Mira el humo, no la tapa.");
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Vidas", value: String(this.lives) }, { label: "Puntos", value: String(this.points) }]; }
}

/** Punto de cada plato: crudo hasta `from`, en su punto hasta `to`, quemado al llegar a 1. */
export const RUSH = { seconds: 60, lives: 3, from: 0.55, to: 0.8 };
export const dishScore = (done: number) => (done < RUSH.from ? 0 : done <= RUSH.to ? 3 : 1);
const DISHES = [["Lomito", "#d98a86", "#9a5a34"], ["Papas", "#f3e2a8", "#e0a02e"], ["Huevo", "#f7f2e2", "#f0b93a"], ["Pescado", "#cfd8dc", "#d59a4e"]] as const;

export class RushHour extends BistroGame {
  readonly id = "rush" as const;
  readonly hover = true;
  private slots: Array<{ done: number; speed: number; rest: number; food: THREE.Mesh; ring: THREE.Mesh }> = [];
  private cursor = 0;
  private left = RUSH.seconds;
  private lives = RUSH.lives;
  private points = 0;
  private served = 0;
  private smoke: Wisps;

  constructor(host: ArcadeHost) {
    super(host, "#f0d9ae", [16, 40]);
    this.frame = { v: 34, h: 48 };
    this.shadeAt(0, 0, 6);
    this.kitchen();
    const { builder: b } = host;
    this.bake((g) => {
      b.soft(g, 0, 0.44, 0, 6.4, 0.88, 1.5, STEEL, 0.05); b.box(g, 0, 0.9, 0, 6.3, 0.05, 1.4, DARK);
      DISHES.forEach((_, i) => { const x = (i - 1.5) * 1.5; b.cylinder(g, x, 1, 0, 0.5, 0.12, "#3a3c43"); b.box(g, x, 1.02, 0.78, 0.1, 0.05, 0.6, "#4a3324"); });
    });
    const ball = this.keep(new THREE.SphereGeometry(1, 14, 10));
    const ringShape = this.keep(new THREE.TorusGeometry(0.58, 0.045, 8, 32));
    this.slots = DISHES.map((_, i) => {
      const food = new THREE.Mesh(ball, this.keep(new THREE.MeshLambertMaterial()));
      food.position.set((i - 1.5) * 1.5, 1.09, 0); food.scale.set(0.33, 0.09, 0.27);
      const ring = new THREE.Mesh(ringShape, this.keep(new THREE.MeshBasicMaterial({ color: "#ffffff" })));
      ring.position.set((i - 1.5) * 1.5, 1.09, 0); ring.rotation.x = Q;
      this.scene.add(food, ring);
      return { done: 0, speed: rand(0.09, 0.13), rest: i * 1.1 + 0.3, food, ring };
    });
    this.smoke = this.puffs(16);
    this.camera.position.set(0, 4.2, 5.2);
    this.camera.lookAt(0, 0.95, 0);
    this.hint = "Sirve cada plato con el aro en verde.";
    this.tell("Bruno Osorio", "Cuatro fuegos y dos manos. ¡No me dejes ninguno solo!");
  }
  protected action() { return `Servir: ${DISHES[this.cursor][0]}`; }
  hud(): ActivityHud {
    return { ...super.hud(), choices: this.over ? null : [{ label: "Servir", items: DISHES.map(([label], i) => ({ id: String(i), label, on: i === this.cursor })) }] };
  }
  choose(id: string) {
    const slot = this.slots[Number(id)];
    if (this.over || !slot || slot.rest > 0) return;
    this.cursor = Number(id);
    const won = dishScore(slot.done);
    if (!won) { this.host.sfx("thud", 0.5); this.note("Aún está crudo.", false, 0.7); return; }
    this.points += won; this.served++;
    this.host.sfx(won === 3 ? "pickup" : "click", 0.6);
    this.note(won === 3 ? "¡En su punto! +3" : "Un poco hecho. +1", true, 0.7);
    this.burst(slot.food.position.x, 1.2, 0, ["#fff6e4", "#f3c55a"], 8, 1.5, 0.05);
    this.refill(slot);
  }
  private refill(slot: RushHour["slots"][number]) { slot.done = 0; slot.rest = rand(0.5, 1.4); slot.speed = rand(0.1, 0.15) * (1 + (RUSH.seconds - this.left) / 80); }
  protected play(dt: number) {
    if (this.over) return;
    const { input } = this;
    this.cursor = (this.cursor + this.stepped() + 4) % 4;
    const tapped = this.tapped();
    if (tapped) {
      // Con el dedo se sirve la sartén que se toca; con teclado, la elegida.
      if (input.at) {
        const wide = 0.5 * this.camera.aspect;
        const p = new THREE.Vector3();
        const far = this.slots.map((s) => { p.copy(s.food.position).project(this.camera); return Math.hypot(p.x * wide - input.at!.x, -p.y / 2 - input.at!.y); });
        const near = far.indexOf(Math.min(...far));
        if (far[near] < 0.17) this.choose(String(near));
      } else this.choose(String(this.cursor));
    }
    if ((this.left -= dt) <= 0) { this.left = 0; this.end(); return; }
    const color = new THREE.Color();
    this.smoke.hide();
    this.slots.forEach((slot, i) => {
      const cooking = (slot.rest -= dt) <= 0;
      slot.food.visible = cooking;
      const ring = slot.ring.material as THREE.MeshBasicMaterial;
      slot.ring.scale.setScalar(i === this.cursor ? 1.1 : 1);
      if (!cooking) { ring.color.set("#7d858a"); return; }
      slot.done += slot.speed * dt;
      const [, raw, ready] = DISHES[i];
      color.set(raw).lerp(new THREE.Color(ready), Math.min(1, slot.done / RUSH.from));
      if (slot.done > RUSH.to) color.lerp(new THREE.Color("#241d1a"), (slot.done - RUSH.to) / (1 - RUSH.to));
      (slot.food.material as THREE.MeshLambertMaterial).color.copy(color);
      ring.color.set(slot.done < RUSH.from ? "#f4ead2" : slot.done <= RUSH.to ? "#5fce6a" : "#e8432e");
      // Vapor claro cuando está a punto; humo oscuro cuando se pasa.
      if (slot.done > RUSH.from) for (let k = 0; k < 4; k++) { const t = (this.time * 0.6 + k / 4 + i * 0.13) % 1, burnt = slot.done > RUSH.to; this.smoke.put(i * 4 + k, slot.food.position.x + Math.sin(t * 5 + k * 2) * 0.1, 1.05 + t, 0.05, t, 0.13 + t * 0.14, burnt ? "#4a443f" : "#fffaf2", burnt ? 0.8 : 0.5); }
      if (slot.done >= 1) { this.lives--; this.host.sfx("thud", 0.7); this.host.buzz(50); this.note("¡Quemado!", false, 0.9); this.refill(slot); }
    });
    if (this.lives <= 0) this.end();
  }
  private end() {
    const record = this.host.keep("rush", this.points);
    this.finish(`${this.served} platos y ${this.points} puntos.${record && this.points ? " ¡Récord de la hora punta!" : ""}`, this.points >= 24);
    this.tell("Bruno Osorio", this.points >= 45 ? "Manos de oso y vista de lince. Quédate el delantal." : "Fuego solo, fuego malo. Mira los cuatro a la vez.");
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Vidas", value: String(this.lives) }, { label: "Puntos", value: String(this.points) }]; }
}

export const HOOD = { w: 12, h: 5, seconds: 45, drips: 8 };

export class HoodScrub extends BistroGame {
  readonly id = "hood" as const;
  readonly hover = true;
  private grease = new Float32Array(HOOD.w * HOOD.h);
  private blobs: THREE.InstancedMesh;
  private sponge: THREE.Group;
  private cur = { x: 0, y: 0 };
  private left = HOOD.seconds;
  private drips = 0;
  private points = 0;
  private wiped = 0;

  constructor(host: ArcadeHost) {
    super(host, "#f0d9ae", [16, 40]);
    this.frame = { v: 34, h: 48 };
    this.shadeAt(0, 0, 6);
    this.kitchen();
    const { builder: b } = host;
    this.prop("range", 4, 1.4, 1.05).position.z = -0.2;
    this.bake((g) => {
      const face = b.box(g, 0, 2.75, 0, 5.4, 2.1, 0.12, "#cfd5d8"); face.rotation.x = -0.35;
      b.soft(g, 0, 1.7, 0.4, 5.7, 0.2, 0.3, STEEL, 0.05); b.box(g, 0, 4.1, -0.6, 2, 1.2, 0.8, STEEL);
    });
    this.blobs = new THREE.InstancedMesh(this.keep(dripShape()), this.keep(new THREE.MeshLambertMaterial({ color: "#c4893a" })), HOOD.w * HOOD.h);
    this.blobs.frustumCulled = false; this.keep(this.blobs); this.scene.add(this.blobs);
    this.sponge = this.bake((g) => { b.soft(g, 0, 0, 0, 0.5, 0.34, 0.2, "#f5c542", 0.08); b.soft(g, 0, 0, 0.1, 0.5, 0.34, 0.07, "#5fae6a", 0.03); });
    this.glove(this.sponge, "kitchen", [0, -0.02, 0.17], [0.6, -0.8, 0.7], 1.3);
    this.grease.forEach((_, i) => { this.grease[i] = Math.random() < 0.55 ? rand(0.1, 0.5) : 0; });
    this.camera.position.set(0, 2.9, 6.4);
    this.camera.lookAt(0, 2.4, 0);
    this.hint = "Mantén y frota la grasa antes de que gotee.";
    this.tell("Tizón", "Grasa arriba, fuego abajo. Mala pareja. ¡A frotar!");
  }
  private place(i: number) {
    const x = ((i % HOOD.w) - (HOOD.w - 1) / 2) * 0.42;
    const v = (Math.floor(i / HOOD.w) - (HOOD.h - 1) / 2) * 0.4;
    return new THREE.Vector3(x, 2.75 - v * Math.cos(0.35), 0.08 + v * Math.sin(0.35));
  }
  protected action() { return "Frotar"; }
  protected play(dt: number) {
    if (this.over) return;
    const { input, cur } = this;
    if ((this.left -= dt) <= 0) { this.left = 0; this.end(); return; }
    if (input.at) { cur.x = input.at.x; cur.y = input.at.y; } else { cur.x += input.move.x * dt; cur.y += input.move.y * dt; }
    const wide = 0.5 * this.camera.aspect;
    cur.x = clamp(cur.x, -wide, wide); cur.y = clamp(cur.y, -0.5, 0.5);
    const hand = new THREE.Vector3(cur.x / wide, -cur.y * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize().multiplyScalar(5.6).add(this.camera.position);
    this.sponge.position.copy(hand);
    this.sponge.rotation.z = input.held ? Math.sin(this.time * 24) * 0.25 : 0;
    // Cae grasa nueva, cada vez más deprisa.
    const pace = 1 + (HOOD.seconds - this.left) / 30;
    if (Math.random() < dt * 3.2 * pace) { const i = Math.floor(Math.random() * this.grease.length); this.grease[i] += 0.12; }
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    this.grease.forEach((value, i) => {
      const at = this.place(i);
      if (value > 0) {
        value += dt * 0.045 * pace;
        if (input.held) {
          p.copy(at).project(this.camera);
          if (Math.hypot(p.x * wide - cur.x, -p.y / 2 - cur.y) < 0.075) {
            value -= dt * 5;
            if (value <= 0) { value = 0; this.wiped++; this.points++; if (this.wiped % 3 === 0) this.host.nature("plop", 0.2); this.burst(at.x, at.y, at.z + 0.2, ["#ffffff", "#d7f2fb"], 2, 1, 0.04); }
          }
        }
        if (value >= 1) {
          value = 0.2; this.drips++; this.points = Math.max(0, this.points - 2);
          this.host.sfx("splash", 0.4); this.note("¡Goteó en el fogón! −2", false, 0.8);
          this.burst(at.x, 1.3, 0.2, ["#ff8a2a", "#ffd84d"], 8, 1.4, 0.06);
        }
        this.grease[i] = value;
      }
      // Plana y pegada a la chapa: ancha al principio, y más colgante cuanto más cargada.
      const size = value > 0 ? 0.13 + value * 0.11 : 0;
      this.blobs.setMatrixAt(i, m.makeRotationX(-0.35).scale(p.set(size * (1.15 - value * 0.2), size * (0.7 + value * 0.65), 0.012)).setPosition(at.x + Math.sin(i * 12.9) * 0.09, at.y + Math.sin(i * 7.3) * 0.05, at.z));
    });
    this.blobs.instanceMatrix.needsUpdate = true;
    if (this.drips >= HOOD.drips) this.end();
  }
  private end() {
    const record = this.host.keep("hood", this.points);
    this.finish(`${this.wiped} manchas fuera y ${this.drips} gotas.${record && this.points ? " ¡Récord de brillo!" : ""}`, this.points >= 20);
    this.tell("Tizón", this.drips < 3 ? "Me veo reflejado. Qué gato tan guapo." : "Ataca primero las gordas: son las que gotean.");
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Gotas", value: `${this.drips}/${HOOD.drips}` }, { label: "Puntos", value: String(this.points) }]; }
}

export const PIZZA = { pies: 3, tosses: 5, perfect: 0.09, good: 0.2, from: 0.58, to: 0.74 };
/** Puntos de un giro según los segundos entre el toque y la mano. */
export const tossScore = (off: number) => (Math.abs(off) <= PIZZA.perfect ? 4 : Math.abs(off) <= PIZZA.good ? 2 : 0);

export class PizzaFly extends BistroGame {
  readonly id = "pizza" as const;
  private dough: THREE.Mesh;
  private topping: THREE.Group;
  private shade: THREE.Mesh;
  private hands: THREE.Group[];
  /** Pala de madera para sacarla del horno. */
  private peel: THREE.Group;
  private phase: "toss" | "bake" | "serve" = "toss";
  private pie = 0;
  private toss = 0;
  private air = 0;
  private span = 1.5;
  private bake01 = 0;
  private wait = 0;
  private points = 0;
  private wide = 0.35;
  private done = false;

  constructor(host: ArcadeHost) {
    super(host, "#f0d9ae", [16, 40]);
    this.frame = { v: 36, h: 38 };
    this.shadeAt(0, 0, 6);
    this.kitchen();
    const { builder: b } = host;
    const oven = this.prop("woodoven", 1.9, 1.9, 1.6); oven.position.set(2.1, 0, -0.9); oven.scale.setScalar(1.25);
    const table = this.prop("prep", 2.8, 1, 0.95, 1); table.position.set(-1.1, 0, 0.5);
    this.dough = new THREE.Mesh(this.keep(new THREE.CylinderGeometry(1, 1, 1, 30)), this.keep(new THREE.MeshLambertMaterial({ color: "#f3e2bd" })));
    this.dough.castShadow = !host.mobile;
    this.topping = this.bake((g) => { b.cylinder(g, 0, 0, 0, 0.62, 0.03, "#c9402f"); b.cylinder(g, 0, 0.02, 0, 0.55, 0.02, "#f6d873"); for (let i = 0; i < 7; i++) b.cylinder(g, Math.cos(i * 2.4) * (0.15 + (i % 3) * 0.14), 0.04, Math.sin(i * 2.4) * (0.15 + (i % 3) * 0.14), 0.08, 0.02, i % 3 ? "#b5352a" : "#4f8a3f"); });
    this.shade = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.8, 0.95, 36)), this.keep(new THREE.MeshBasicMaterial({ color: "#ffd84d", transparent: true, depthTest: false })));
    this.shade.rotation.x = -Q; this.shade.renderOrder = 9;
    this.scene.add(this.dough, this.shade);
    this.hands = ([-1, 1] as const).map((s) => this.glove(this.scene, "kitchen", [0, 0, 0], [s * 0.3, -0.7, 1], 1.15, s));
    this.peel = this.bake((g) => { b.soft(g, 0, -0.06, 0, 1.36, 0.05, 1.3, "#c99a5f", 0.02); b.cylinder(g, 0, -0.06, 1.35, 0.045, 1.5, "#a8703f").rotation.x = Q; });
    this.glove(this.peel, "kitchen", [0, -0.06, 1.55], [0.25, -0.6, 1], 1.15);
    this.camera.position.set(0, 2.9, 6.2);
    this.camera.lookAt(0.2, 1.7, 0);
    this.hint = "Toca justo cuando la masa vuelva a las manos.";
    this.tell("Bruno Osorio", "La masa vuela, tú no. Muñeca suelta y ojos arriba.");
  }
  protected action() { return this.phase === "toss" ? "¡Gira!" : this.phase === "bake" ? "Sacar" : null; }
  protected meter() { return this.phase === "bake" ? { value: clamp(this.bake01, 0, 1), from: PIZZA.from, to: PIZZA.to, label: "Horno" } : null; }
  protected play(dt: number) {
    if (this.over) return;
    const tapped = this.tapped();
    const hand = new THREE.Vector3(-0.9, 1.35, 1.1);
    this.topping.visible = this.phase !== "toss";
    this.shade.visible = this.phase === "toss";
    this.peel.visible = this.phase === "serve";
    this.hands.forEach((glove, i) => {
      glove.visible = this.phase === "toss";
      // Empujan al lanzar y suben un poco a recibirla.
      const push = Math.exp(-this.air * 7) * 0.2;
      glove.position.set(hand.x + (i ? 1 : -1) * Math.max(0.2, this.wide * 0.6), hand.y - 0.16 + push, hand.z + 0.06);
    });
    if (this.phase === "toss") {
      this.air += dt;
      const off = this.air - this.span;
      if (tapped && !this.done && this.air > 0.25) { this.done = true; this.catch(tossScore(off)); if (this.phase !== "toss") return; }
      else if (off > PIZZA.good) this.catch(0);
      const k = clamp(this.air / this.span, 0, 1.15);
      const y = hand.y + 4 * k * (1 - k) * 1.9;
      this.dough.position.set(hand.x, y, hand.z); this.dough.scale.set(this.wide, 0.06, this.wide);
      this.dough.rotation.set(Math.sin(this.time * 5) * 0.16, this.time * 9, 0);
      const near = Math.abs(this.air - this.span);
      this.shade.position.copy(hand); this.shade.scale.setScalar(this.wide * (1 + Math.max(0, this.span - this.air) * 1.4));
      (this.shade.material as THREE.MeshBasicMaterial).color.set(near < PIZZA.good ? "#6fe07a" : "#ffd84d");
    } else if (this.phase === "bake") {
      this.bake01 += dt * (0.2 + this.pie * 0.045);
      const at = new THREE.Vector3(2.1, 1.25, 0.55);
      this.dough.position.copy(at); this.topping.position.set(at.x, at.y + 0.05, at.z); this.dough.rotation.set(0, 0, 0);
      this.dough.scale.set(0.62, 0.06, 0.62); this.topping.scale.setScalar(0.86);
      (this.dough.material as THREE.MeshLambertMaterial).color.set("#f3e2bd").lerp(new THREE.Color(this.bake01 > PIZZA.to ? "#2e211b" : "#d0893f"), clamp(this.bake01 > PIZZA.to ? (this.bake01 - PIZZA.to) * 3.5 : this.bake01 / PIZZA.from, 0, 1));
      if (tapped || this.bake01 >= 1) {
        const v = this.bake01;
        const won = v >= PIZZA.from && v <= PIZZA.to ? 14 : v > PIZZA.from - 0.12 && v < PIZZA.to + 0.1 ? 7 : 0;
        this.points += won; this.phase = "serve"; this.wait = 1.3;
        this.host.sfx(won ? "pickup" : "thud", 0.6);
        this.note(won === 14 ? "¡Dorada y crujiente! +14" : won ? "Se deja comer. +7" : v < PIZZA.from ? "Está cruda por dentro." : "Eso ya es carbón.", won > 0, 1.2);
      }
    } else {
      this.wait -= dt;
      const x = 2.1 - (1.3 - this.wait) * 2.6;
      this.dough.position.set(x, 1.25 + Math.sin((1.3 - this.wait) * 2.4) * 0.5, 1.2); this.topping.position.copy(this.dough.position); this.topping.position.y += 0.05; this.peel.position.copy(this.dough.position);
      if (this.wait <= 0) {
        this.pie++;
        if (this.pie >= PIZZA.pies) { this.end(); return; }
        this.phase = "toss"; this.toss = 0; this.air = 0; this.wide = 0.35; this.span = 1.5 - this.pie * 0.15; this.done = false;
        (this.dough.material as THREE.MeshLambertMaterial).color.set("#f3e2bd");
        this.hint = "Toca justo cuando la masa vuelva a las manos.";
      }
    }
  }
  private catch(won: number) {
    this.points += won; this.toss++;
    this.wide = Math.min(0.72, this.wide + (won ? 0.075 : 0.02));
    if (won) { this.host.sfx("bow", 0.4); this.host.buzz(won === 4 ? 18 : 8); this.burst(-0.9, 1.4, 1.1, ["#fffaf0", "#f3e2bd"], won * 3, 1.4, 0.05); }
    else this.host.sfx("thud", 0.4);
    this.note(won === 4 ? pick(["¡Perfecta!", "¡Qué muñeca!", "¡Vuela!"]) : won ? "Bien." : "¡Uy, casi al suelo!", won > 0, 0.6);
    this.air = 0; this.done = false;
    this.span = Math.max(0.85, 1.5 - this.pie * 0.15 - this.toss * 0.08);
    if (this.toss >= PIZZA.tosses) { this.phase = "bake"; this.bake01 = 0; this.hint = "Saca la pizza en lo verde."; }
  }
  private end() {
    const record = this.host.keep("pizza", this.points);
    this.finish(`${this.points} de 102 puntos.${record && this.points ? " ¡Récord del horno!" : ""}`, this.points >= 45);
    this.tell("Bruno Osorio", this.points >= 80 ? "Redonda, fina y dorada. Se me escapa una lágrima." : "Tiene forma de… mapa. Pero huele a gloria.");
  }
  protected stats() { return [{ label: "Pizza", value: `${Math.min(this.pie + 1, PIZZA.pies)}/${PIZZA.pies}` }, { label: "Giros", value: `${this.toss}/${PIZZA.tosses}` }, { label: "Puntos", value: String(this.points) }]; }
}

export const TRAY = { metres: 100, plates: 4, speed: 2.3, limit: 0.62 };

export class TrayWalk extends BistroGame {
  readonly id = "tray" as const;
  private tray: THREE.Group;
  private plates: THREE.Group[] = [];
  private floor: THREE.Group;
  private tilt = 0.05;
  private spin = 0;
  private gust = 0;
  private gustFor = 1.5;
  private metres = 0;
  private left: number = TRAY.plates;
  private falling: Array<{ mesh: THREE.Group; vx: number; vy: number }> = [];
  private rest = 0;

  constructor(host: ArcadeHost) {
    super(host, "#f2dcb4", [14, 34]);
    this.frame = { v: 40, h: 40 };
    const { builder: b } = host;
    this.bake((g) => { b.box(g, 0, -0.1, -14, 16, 0.2, 50, "#a8754c"); for (let i = 0; i < 9; i++) b.box(g, -6.4 + i * 1.6, 0.005, -14, 0.05, 0.01, 50, "#8d5f3e"); b.box(g, 0, 0.01, -14, 3, 0.02, 50, "#b5452f"); });
    // Dos hileras de mesas que se repiten cada seis metros.
    this.floor = this.bake((g) => { for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const seat = new THREE.Group(); KITCHEN_FURNITURE.diner!(b, seat, { w: 2.2, d: 1.2, h: 0.8, variant: i + (s > 0 ? 1 : 0) } as FurnitureDef); seat.position.set(s * 3.5, 0, -i * 6); g.add(seat); } });
    this.tray = new THREE.Group(); this.tray.position.set(0, 1.25, 2.4);
    this.scene.add(this.tray);
    this.bake((g) => { b.cylinder(g, 0, 0, 0, 0.78, 0.05, STEEL); b.hoop(g, 0, 0.03, 0, 0.77, 0.03, "#e6ebee").rotation.x = Q; b.sphere(g, 0, -0.06, 0, 0.16, "#fff6e4", 0.6); }, this.tray);
    this.glove(this.tray, "kitchen", [0, -0.14, 0.05], [0.3, -0.9, 0.5], 1.3);
    for (let i = 0; i < TRAY.plates; i++) {
      const plate = this.bake((g) => { b.cylinder(g, 0, 0.03, 0, 0.23, 0.04, "#ffffff"); b.sphere(g, 0, 0.09, 0, 0.13, ["#c9713a", "#6fa04a", "#f0b93a", "#d9483b"][i], 0.7); }, this.tray);
      plate.position.set((i % 2 ? 1 : -1) * 0.33, 0.03, i < 2 ? -0.28 : 0.28);
      this.plates.push(plate);
    }
    this.camera.position.set(0, 2.7, 6);
    this.camera.lookAt(0, 1, -1);
    this.hint = "Inclina hacia el lado contrario para no tirar nada.";
    this.tell("Juan Chonguito", "Mesa del fondo, cuatro platos. ¡Y sonríe, que hay críticos!");
  }
  protected play(dt: number) {
    if (this.over) return;
    const { input } = this;
    if ((this.gustFor -= dt) <= 0) { this.gust = rand(-1, 1) * (0.7 + this.metres / 80); this.gustFor = rand(0.8, 1.9); }
    if (this.rest > 0) this.rest -= dt;
    else {
      // La bandeja se vence sola hacia donde ya cae; la mano la endereza.
      this.spin += (this.tilt * (3 + this.metres / 45) + this.gust) * dt + input.move.x * dt * 5.2 + input.drag.x * 7;
      this.spin *= Math.exp(-dt * 1.5);
      this.tilt += this.spin * dt;
      this.metres = Math.min(TRAY.metres, this.metres + dt * TRAY.speed * (1 + this.metres / 160));
    }
    if (Math.abs(this.tilt) > TRAY.limit) {
      const plate = this.plates.pop()!;
      const from = plate.getWorldPosition(new THREE.Vector3());
      this.scene.attach(plate); plate.position.copy(from);
      this.falling.push({ mesh: plate, vx: Math.sign(this.tilt) * 1.6, vy: 1 });
      this.left--; this.tilt = 0.04 * Math.sign(this.tilt); this.spin = 0; this.rest = 0.6;
      this.host.sfx("hit", 0.6); this.host.buzz(60);
      this.note(this.left ? pick(["¡Crash!", "Ese era el postre…", "¡Plato al suelo!"]) : "Bandeja vacía.", false, 1);
    }
    this.tray.rotation.z = -this.tilt;
    this.tray.position.y = 1.25 + Math.abs(Math.sin(this.time * 5)) * 0.03;
    this.falling = this.falling.filter((f) => { f.vy -= dt * 9; f.mesh.position.x += f.vx * dt; f.mesh.position.y += f.vy * dt; f.mesh.rotation.z += dt * 6; if (f.mesh.position.y > -0.3) return true; f.mesh.removeFromParent(); return false; });
    this.floor.position.z = this.metres % 6;
    if (!this.left || this.metres >= TRAY.metres) this.end();
  }
  protected meter() { return { value: clamp(0.5 + this.tilt / TRAY.limit / 2, 0, 1), from: 0.32, to: 0.68, label: "Equilibrio" }; }
  get score() { return Math.floor(this.metres * 0.6) + (this.metres >= TRAY.metres ? this.left * 10 : 0); }
  private end() {
    const { score } = this;
    const all = this.metres >= TRAY.metres;
    const record = this.host.keep("tray", score);
    this.finish(`${all ? `Llegaste con ${this.left} de ${TRAY.plates} platos` : `${Math.floor(this.metres)} metros`}: ${score} puntos.${record && score ? " ¡Récord del comedor!" : ""}`, all);
    this.tell("Juan Chonguito", all && this.left === TRAY.plates ? "¡Todo entero! Voy a enmarcar la bandeja." : all ? "Llegó casi todo. El resto ya estaba en el suelo, diremos." : "Tranquilo. Los platos eran de Nube Oscura.");
  }
  protected stats() { return [{ label: "Metros", value: `${Math.floor(this.metres)}/${TRAY.metres}` }, { label: "Platos", value: String(this.left) }]; }
}
