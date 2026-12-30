import * as THREE from "three";
import type { Builder } from "../render/builder";
import { mergeSolid } from "../render/mergeSolid";
import { MEADOW_Z } from "../world/campLands";
import type { LevelDef } from "../world/levelTypes";
import { southEdge } from "../world/levelShape";
import { GARDEN_HOST, pathDistance, PLOTS, waterDistance } from "../world/wildPlaces";

/**
 * El huerto de Flora: pala en la pata izquierda, maceta a la espalda y una
 * abeja, Zumba, que guía hasta las flores. Aquí está la lógica, sin dibujo,
 * para poder jugarla entera en una prueba; lo visible vive en `TrailQuests`.
 */
export interface Spot { x: number; z: number }
export interface Showy { name: string; petals: string[]; heart: string; smell: string }
export const SHOWY: Showy[] = [
  { name: "Peonía de fuego", petals: ["#ff5a4d", "#ff8a5c", "#ffc27a"], heart: "#ffe08a", smell: "Huele a canela y a fogata bien apagada." },
  { name: "Lirio lunar", petals: ["#7f8cff", "#b6c0ff", "#f2f4ff"], heart: "#fff2a8", smell: "Huele a noche fresca. Se abre un poco más cuando nadie mira." },
  { name: "Dalia real", petals: ["#a43fd6", "#d873e8", "#ffc2f0"], heart: "#ffd84f", smell: "Tiene tantos pétalos que huele por capas." },
  { name: "Hibisco coral", petals: ["#ff4f93", "#ff8fb8", "#ffd3e2"], heart: "#fff08a", smell: "Dulce, con un puntito de mar. Y eso que el mar queda lejos." },
  { name: "Sol de medianoche", petals: ["#ffb21c", "#ffd34a", "#fff0a3"], heart: "#9c4a22", smell: "Calienta un poco la nariz. Me quedaría aquí toda la tarde." },
  { name: "Campana del Halo", petals: ["#17b5b0", "#62dcd0", "#d1fff3"], heart: "#ffef9a", smell: "No huele a nada… y de pronto, a lluvia." },
];

/** Bancales llenos al empezar cada clase y al acabarla. La última se repite: siempre hay tres huecos. */
const FULL = [0, 1, 3, 3];
const GOAL = [1, 3, 6, 6];
export const startBeds = (garden: number): Array<number | null> => PLOTS.map((_, i) => (i < (garden >= 3 ? 6 : FULL[garden]) ? i : null));
export const flowerPoints = (lost: number) => Math.max(20, 60 - lost * 10);
export const ROUND_POINTS = 150;

export const BEE = { speed: 3.05, home: 7.4, ahead: 4.6, meet: 3.1, lost: 8, grace: 1.5, patience: 8 };
export type GardenPhase = "tools" | "follow" | "bloom" | "carry" | "done";
export type BeeMood = "guide" | "wait" | "back" | "scold";
/** Lo que acaba de pasar, para que alguien lo cuente. */
export type GardenEvent = "scold" | "turn" | "arrive" | null;
export interface Bloom extends Spot { kind: number }

/** Un encargo con pala en el que hay que seguir a alguien que vuela. */
export abstract class Guided {
  phase: GardenPhase = "tools";
  /** Veces que se ha perdido a la abeja en esta flor. */
  lost = 0;
  bee = { x: 0, z: 0, heading: 0, mood: "guide" as BeeMood, time: 0 };
  route: Spot[] = [];
  leg = 0;
  private away = 0;

  /** Lo que corre de más quien guía. */
  protected abstract get pace(): number;
  /** Con la pala en la pata, y por tanto sin extintor. */
  get armed() { return this.phase !== "tools"; }

  /** La abeja sale junto a quien juega y recorre la ruta. */
  lead(from: Spot, route: Spot[]) {
    this.phase = "follow";
    this.route = route;
    this.leg = this.away = 0;
    this.lost = 0;
    this.bee = { x: from.x + 0.8, z: from.z + 0.8, heading: 0, mood: "guide", time: 0 };
  }

  fly(dt: number, player: Spot): GardenEvent {
    if (this.phase !== "follow") return null;
    const { bee } = this;
    const gap = Math.hypot(player.x - bee.x, player.z - bee.z);
    bee.time += dt;
    const go = (to: Spot, speed: number) => {
      const dx = to.x - bee.x;
      const dz = to.z - bee.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.01) return d;
      const step = Math.min(d, speed * dt);
      bee.x += dx / d * step;
      bee.z += dz / d * step;
      bee.heading = Math.atan2(dx, dz);
      return d - step;
    };
    const mood = (next: BeeMood) => { bee.mood = next; bee.time = 0; };
    if (bee.mood === "back") {
      if (go(player, BEE.home) < 1.2) { mood("scold"); this.lost++; return "scold"; }
      return null;
    }
    if (bee.mood === "scold") { if (bee.time > 2.6) mood("guide"); return null; }
    this.away = gap > BEE.lost ? this.away + dt : 0;
    if (this.away > BEE.grace || bee.mood === "wait" && bee.time > BEE.patience) { this.away = 0; mood("back"); return null; }
    if (bee.mood === "guide") {
      // Un poco más lista en cada clase, pero sin salirse de la vista por gusto.
      const speed = (BEE.speed + this.pace) * (gap > BEE.ahead ? 0.55 : 1);
      if (go(this.route[this.leg], speed) < 0.05) mood("wait");
      return null;
    }
    if (gap > BEE.meet) return null;
    if (this.leg < this.route.length - 1) { this.leg++; mood("guide"); return "turn"; }
    this.phase = "bloom";
    return "arrive";
  }
}

export class GardenQuest extends Guided {
  pot: number | null = null;
  blooms: Bloom[] = [];

  constructor(readonly level: number, readonly beds: Array<number | null>) {
    super();
    if (this.left <= 0) beds.forEach((_, i) => { if (i >= FULL[level]) beds[i] = null; });
  }
  protected get pace() { return this.level * 0.15; }
  get left() { return GOAL[this.level] - this.beds.filter((b) => b !== null).length; }
  get total() { return GOAL[this.level] - FULL[this.level]; }

  /** Lo que haría la pala desde ahí: desenterrar, plantar o nada. */
  job(player: Spot): (Spot & { verb: "lift" | "plant"; index: number }) | null {
    const list: Spot[] = this.phase === "bloom" ? this.blooms : this.phase === "carry" ? PLOTS : [];
    let best = this.phase === "bloom" ? 1.35 : 1.7;
    let found = -1;
    list.forEach((p, i) => {
      if (this.phase === "carry" && this.beds[i] !== null) return;
      const d = Math.hypot(p.x - player.x, p.z - player.z);
      if (d < best) { best = d; found = i; }
    });
    return found < 0 ? null : { x: list[found].x, z: list[found].z, verb: this.phase === "bloom" ? "lift" : "plant", index: found };
  }
  lift(index: number) {
    this.pot = this.blooms[index].kind;
    this.blooms = [];
    this.phase = "carry";
  }
  /** Devuelve true si con esa flor se acaba la ronda. */
  plant(index: number): boolean {
    this.beds[index] = this.pot;
    this.pot = null;
    this.phase = this.left > 0 ? "follow" : "done";
    return this.phase === "done";
  }
}

/** Cuatro o cinco tramos por el sendero, cada uno hacia otro lado. */
export function beeRoute(level: LevelDef, from: Spot, random = Math.random): Spot[] {
  const wild = level.meadow;
  const solid = level.furniture.filter((f) => f.z > MEADOW_Z && f.kind !== "undergrowth" && f.kind !== "flower");
  const open = (p: Spot) => !wild || pathDistance(wild, p.x, p.z) < 1.1 && waterDistance(wild, p.x, p.z) > 1.2
    && Math.hypot(p.x - GARDEN_HOST.x, p.z - GARDEN_HOST.z) > 6.5
    && !solid.some((f) => Math.hypot(f.x - p.x, f.z - p.z) < Math.max(f.w, f.d) / 2 + 0.9);
  const legs = 4 + Math.floor(random() * 2);
  let best: Spot[] = [];
  // Un camino puede acabar en un rincón sin salida: se prueba otro desde el principio.
  for (let round = 0; best.length < legs && round < 14; round++) {
    const route: Spot[] = [];
    let at = from;
    let heading: number | null = null;
    for (let tries = 0; route.length < legs && tries < 420; tries++) {
      // Si no hay hueco con giro y distancia ideales, se va aflojando.
      const slack = tries / 420;
      const a = random() * Math.PI * 2;
      const r = 6 + random() * (4 + slack * 6);
      const p = { x: at.x + Math.sin(a) * r, z: at.z + Math.cos(a) * r };
      if (Math.abs(p.x) > level.width / 2 - 3 || p.z < MEADOW_Z + 2.5 || p.z > southEdge(level) - 3) continue;
      if (heading !== null) {
        const turn = Math.abs(Math.atan2(Math.sin(a - heading), Math.cos(a - heading)));
        if (turn < 0.7 - slack * 0.6 || turn > 2.6) continue;
      }
      if (route.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 5 - slack * 2) || !open(p)) continue;
      route.push(p);
      at = p;
      heading = a;
      tries = 0;
    }
    if (route.length > best.length) best = route;
  }
  return best.length ? best : [{ x: 9.6, z: 56.9 }];
}

/** Tres flores distintas alrededor de la abeja, en suelo libre. */
export function bloomSpots(center: Spot, beds: ReadonlyArray<number | null>, free: (x: number, z: number) => boolean, random = Math.random): Bloom[] {
  const kinds = SHOWY.map((_, i) => i).sort((a, b) => Number(beds.includes(a)) - Number(beds.includes(b)) || random() - 0.5);
  const list: Bloom[] = [];
  for (let i = 0; i < 60 && list.length < 3; i++) {
    const a = random() * Math.PI * 2;
    const r = 0.7 + random() * 1.4;
    const p = { x: center.x + Math.cos(a) * r, z: center.z + Math.sin(a) * r };
    if (free(p.x, p.z) && list.every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 1.15)) list.push({ ...p, kind: kinds[list.length] });
  }
  return list.length ? list : [{ ...center, kind: kinds[0] }];
}

// -------------------------------------------------------------------- modelos
const flowers = new Map<string, THREE.BufferGeometry>();
const flowerMat = new THREE.MeshLambertMaterial({ vertexColors: true });
/** Flor enorme de tres coronas de pétalos. Cada especie se modela una vez y se dibuja de un trazo. */
export function buildShowy(b: Builder, parent: THREE.Object3D, kind: number, stem = 0.62) {
  const key = `${kind}|${stem}`;
  let geometry = flowers.get(key);
  if (!geometry) {
    const g = new THREE.Group();
    modelShowy(b, g, kind, stem);
    g.updateMatrixWorld(true);
    const parts: THREE.Mesh[] = [];
    g.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
    flowers.set(key, geometry = mergeSolid(parts)!);
  }
  const mesh = new THREE.Mesh(geometry, flowerMat);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
}
function modelShowy(b: Builder, g: THREE.Object3D, kind: number, stem: number) {
  const { petals, heart } = SHOWY[kind];
  b.taper(g, 0, stem / 2, 0, 0.034, 0.024, stem, "#4f9a4a", 7);
  for (const [turn, y] of [[0.5, 0.3], [3.3, 0.45], [5, 0.2]]) {
    const leaf = b.sphere(g, Math.cos(turn) * 0.12, stem * y, Math.sin(turn) * 0.12, 0.1, "#6cbd58");
    leaf.scale.set(0.3, 0.045, 0.13);
    leaf.rotation.set(0, -turn, 0.45, "YXZ");
  }
  const head = new THREE.Group();
  head.position.y = stem;
  head.rotation.set(-0.72, Math.PI / 4, 0, "YXZ");
  g.add(head);
  petals.forEach((color, ring) => {
    const n = [9, 7, 5][ring];
    const r = [0.19, 0.125, 0.07][ring];
    for (let i = 0; i < n; i++) {
      const a = (i + ring * 0.5) / n * Math.PI * 2;
      const petal = b.sphere(head, Math.cos(a) * r, Math.sin(a) * r, ring * 0.045, 0.1, color);
      petal.scale.set([0.23, 0.17, 0.12][ring], [0.14, 0.115, 0.085][ring], 0.05);
      petal.rotation.set(0, -0.35 - ring * 0.2, a, "ZYX");
    }
  });
  b.sphere(head, 0, 0, 0.12, 0.062, heart);
}

/** Zumba: rayas, alas y un lazo, para que se la distinga entre las flores. */
export function buildBee(b: Builder) {
  const bee = new THREE.Group();
  const body = b.sphere(bee, 0, 0, 0, 0.17, "#ffc933");
  body.scale.set(0.32, 0.3, 0.4);
  for (const [z, r] of [[0.0, 0.15], [-0.1, 0.13]]) b.hoop(bee, 0, 0, z, r, 0.022, "#33261d");
  b.sphere(bee, 0, 0.02, 0.17, 0.125, "#ffd861");
  for (const s of [-1, 1]) {
    b.sphere(bee, s * 0.055, 0.045, 0.275, 0.026, "#2a1f18");
    b.sphere(bee, s * 0.095, 0.0, 0.258, 0.022, "#ff9d8a");
    const stalk = b.taper(bee, s * 0.05, 0.17, 0.2, 0.01, 0.007, 0.13, "#33261d", 5);
    stalk.rotation.z = -s * 0.35;
    b.sphere(bee, s * 0.075, 0.24, 0.2, 0.024, "#33261d");
  }
  for (const s of [-1, 1]) b.sphere(bee, s * 0.045, 0.155, 0.13, 0.036, "#ff6f91", 0.75);
  b.taper(bee, 0, -0.01, -0.22, 0.03, 0.002, 0.08, "#33261d", 6).rotation.x = -Math.PI / 2;
  const wings = [-1, 1].map((s) => {
    const wing = new THREE.Group();
    wing.position.set(s * 0.06, 0.12, -0.02);
    const pane = b.sphere(wing, s * 0.13, 0, -0.03, 0.12, "#eefaff");
    pane.scale.set(0.27, 0.02, 0.16);
    bee.add(wing);
    return wing;
  });
  return { bee, wings };
}

export function buildShovel(b: Builder) {
  const g = new THREE.Group();
  b.cylinder(g, 0, 0.12, 0, 0.026, 0.72, "#e0b878");
  b.soft(g, 0, 0.55, 0, 0.19, 0.12, 0.035, "#aab6bf", 0.03);
  b.taper(g, 0, 0.67, 0, 0.095, 0.035, 0.14, "#c4ced6", 10).scale.z = 0.035;
  b.soft(g, 0, -0.26, 0, 0.17, 0.05, 0.05, "#d9483b", 0.02);
  return g;
}

/** Maceta de barro con correas. `kind`: la flor que lleva dentro. */
export function buildPot(b: Builder, kind: number | null) {
  const g = new THREE.Group();
  b.taper(g, 0, -0.03, 0, 0.09, 0.135, 0.22, "#c9693f", 14);
  b.taper(g, 0, 0.09, 0, 0.15, 0.15, 0.05, "#de8152", 14);
  b.taper(g, 0, 0.115, 0, 0.125, 0.125, 0.02, "#5b3d2b", 12);
  for (const s of [-1, 1]) b.box(g, s * 0.11, 0.02, 0.13, 0.028, 0.2, 0.17, "#6d4a30", false);
  if (kind !== null) {
    const flower = new THREE.Group();
    flower.position.y = 0.12;
    flower.rotation.y = Math.PI * 0.75;
    buildShowy(b, flower, kind, 0.4);
    flower.scale.setScalar(0.95);
    g.add(flower);
  }
  return g;
}
