import * as THREE from "three";
import type { ArcadeId } from "../arcade";
import { bakeProp } from "../render/bakeProp";
import type { Builder } from "../render/builder";
import { createFauna, type FaunaRig, poseFauna } from "../actors/chileFauna";
import { shoreAt } from "../world/coast";
import { lifeVest } from "../actors/critterShapes";
import type { HeroRig } from "../actors/hero";
import type { Rect } from "../world/geometry";
import type { LevelDef } from "../world/levelTypes";
import { furnitureCollider, northEdge } from "../world/levelShape";
import { SolidGrid } from "../world/solidGrid";

/**
 * El agua de verdad: en el mar y en las lagunas grandes se entra nadando, se
 * sube a un kayak, se da la vuelta a las boyas y se recoge lo que flota.
 */
export type WaterMode = "swim" | "kayak";
export interface Pool { x: number; z: number; r: number }
interface Point { x: number; z: number }
export const WATER = {
  /** Laguna más chica en la que se nada, y en la que caben kayaks. */
  pool: 4.5, boat: 5.6,
  /** Metros de agua desde los que se nada; el mar tiene playa y las lagunas, orilla. */
  deepSea: 2.3, deepLake: 0.8, /** Lo menos que flota un kayak. */ draft: 1.1,
  pace: { swim: 0.62, kayak: 1.25 }, near: 1.9, lapLimit: 120,
  /** Patitos a la deriva y segundos para traerlos. */
  ducks: 8, drift: 70,
} as const;

/** Dónde se puede nadar en un mapa. */
export function openWater(level: Pick<LevelDef, "outside" | "wing">): { sea: boolean; pools: Pool[] } {
  const { outside } = level;
  if (!outside || level.wing) return { sea: false, pools: [] };
  return { sea: !!outside.sea, pools: [outside.lake, ...(outside.ponds ?? [])].filter((p) => p.r >= WATER.pool) };
}
/** Metros agua adentro; negativo en tierra. */
export function depthAt(level: Pick<LevelDef, "outside" | "wing">, x: number, z: number): number {
  const { sea, pools } = openWater(level);
  let depth = -Infinity;
  if (sea) depth = shoreAt(level.outside!.sea!, x) - z;
  for (const p of pools) depth = Math.max(depth, p.r - Math.hypot(x - p.x, z - p.z));
  return depth;
}
const key = (r: Rect) => `${r.x.toFixed(3)},${r.z.toFixed(3)},${r.w.toFixed(3)}`;
/** Los bloques que cierran el agua donde sí se nada: a quien juega no lo frenan. */
export function wetBlocks(level: LevelDef): Set<string> {
  const wet = new Set<string>();
  for (const f of level.furniture) if (f.kind === "water" && depthAt(level, f.x, f.z) > 0) { const r = furnitureCollider(f); if (r) wet.add(key(r)); }
  return wet;
}
/** Recorrido de boyas, en orden. La primera es también la meta. */
export function buoysOf(level: LevelDef): Point[] {
  const { sea, pools } = openWater(level);
  if (sea) {
    const { sea: def } = level.outside!, far = northEdge(level) + 2.4;
    return ([[-2, 5], [-14, 9], [-25, 12.4], [-10, 13.4], [8, 13], [17, 8]] as const).map(([x, out]) => ({ x, z: Math.max(far, shoreAt(def!, x) - out) }));
  }
  const lake = pools.filter((p) => p.r >= WATER.boat).sort((a, b) => b.r - a.r)[0];
  return lake ? Array.from({ length: 5 }, (_, i) => { const a = Math.PI / 2 + i * 1.2566, r = lake.r - (i % 2 ? 2.4 : 3.6); return { x: lake.x + Math.cos(a) * r, z: lake.z + Math.sin(a) * r }; }) : [];
}
export const lapLength = (buoys: readonly Point[]) => buoys.reduce((sum, b, i) => { const n = buoys[(i + 1) % buoys.length]; return sum + Math.hypot(n.x - b.x, n.z - b.z); }, 0);
/** De bronce a oro según lo que se tardó, para el largo de esa vuelta. */
export function lapMedal(mode: WaterMode, length: number, seconds: number): 1 | 2 | 3 {
  const best = length / (3.9 * WATER.pace[mode]);
  return seconds <= best * 1.25 + 2 ? 3 : seconds <= best * 1.7 + 3 ? 2 : 1;
}

export const duckMedal = (got: number): 0 | 1 | 2 | 3 => got >= WATER.ducks ? 3 : got >= 6 ? 2 : got >= 3 ? 1 : 0;

export interface WaterHost {
  level: LevelDef; world: THREE.Object3D; builder: Builder; mobile: boolean;
  player: { x: number; z: number; vx: number; vz: number; facing: number };
  colliders: () => readonly Rect[];
  /** Tierra firme más cercana a un punto. */
  land: (x: number, z: number) => Point | null;
  splash: (x: number, z: number, count: number, speed: number) => void;
  sfx: (name: "splash" | "pickup" | "clear" | "click", volume?: number) => void;
  toast: (text: string, tone: "good" | "info") => void;
  play: (id: ArcadeId) => void;
  /** Vuelta completa, con su medalla. */
  lap: (medal: 1 | 2 | 3, seconds: number, mode: WaterMode) => void;
  /** Rescate de patitos terminado. */
  ducks: (got: number, medal: 0 | 1 | 2 | 3) => void;
  /** Se llega andando desde donde se empieza. */
  reach: (x: number, z: number) => boolean;
  /** Algo recogido del agua; `left`: lo que falta. */
  litter: (left: number) => void;
}
export interface WaterOption { id: string; label: string; name: string; x: number; z: number; run: () => void }
interface Boat extends Point { mesh: THREE.Group; home: Point; rot: number }

export class WaterPlay {
  mode: WaterMode | null = null;
  readonly buoys: Point[];
  private wet: Set<string>;
  private dry: SolidGrid | null = null;
  private from: readonly Rect[] | null = null;
  private count = 0;
  private group = new THREE.Group();
  private junk: Array<{ dispose(): void }> = [];
  private boats: Boat[] = [];
  private riding: Boat | null = null;
  private paddle: THREE.Group;
  private vest: THREE.Mesh;
  private marks: THREE.Group[] = [];
  private pointer: THREE.Group;
  private flag: { x: number; z: number; mesh: THREE.Group } | null = null;
  private trash: Array<Point & { mesh: THREE.Group }> = [];
  private pet: FaunaRig | null = null;
  private fish: { mesh: THREE.Group; t: number; x: number; z: number; a: number };
  private race: { next: number; time: number; mode: WaterMode } | null = null;
  private flock: { left: number; got: number; ducks: Array<Point & { mesh: THREE.Group; a: number }> } | null = null;
  private lean = 0;
  private phase = 0;
  private stroke = 0;
  private time = 0;
  private told = false;
  private readonly sea: boolean;

  constructor(private host: WaterHost) {
    const { level, builder: b } = host;
    this.sea = openWater(level).sea;
    this.wet = wetBlocks(level);
    this.buoys = buoysOf(level);
    this.group.userData.dynamic = true;
    host.world.add(this.group);
    this.vest = new THREE.Mesh(this.keep(lifeVest()), this.keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    this.paddle = this.make((g) => { b.cylinder(g, 0, 0, 0, 0.03, 2, "#33424c").rotation.z = Math.PI / 2; for (const s of [-1, 1]) b.soft(g, s * 1.08, 0, 0, 0.42, 0.2, 0.035, "#ffd24a", 0.016); });
    this.paddle.visible = false;
    this.buoys.forEach((p, i) => {
      const color = i ? "#f0803c" : "#ffd24a";
      const mesh = this.make((g) => { b.sphere(g, 0, 0.14, 0, 0.42, color, 0.8); b.taper(g, 0, 0.66, 0, 0.24, 0.07, 0.8, color, 12); b.cylinder(g, 0, 0.5, 0, 0.23, 0.12, "#fff8ea"); b.sphere(g, 0, 1.1, 0, 0.09, "#ffe9a0"); });
      mesh.position.set(p.x, 0, p.z); this.marks.push(mesh);
    });
    this.pointer = this.make((g) => { b.taper(g, 0, 0, 0, 0.02, 0.26, 0.42, "#fff3a8", 4); });
    this.pointer.visible = false;
    this.moor();
    if (this.sea) {
      // Bandera de buceo: roja con franja blanca, para que los botes se aparten.
      const z = Math.max(northEdge(level) + 2.4, shoreAt(level.outside!.sea!, 29) - 11);
      const mesh = this.make((g) => { b.sphere(g, 0, 0.12, 0, 0.5, "#fff8ea", 0.6); b.cylinder(g, 0, 1, 0, 0.035, 1.8, "#fff8ea"); b.soft(g, 0.42, 1.56, 0, 0.8, 0.56, 0.04, "#e2574a", 0.012); b.box(g, 0.42, 1.56, 0, 0.92, 0.12, 0.05, "#fff8ea", false).rotation.z = -0.6; });
      mesh.position.set(29, 0, z); this.flag = { x: 29, z, mesh };
      this.pet = createFauna("chungungo", host.mobile); this.keep(this.pet); this.group.add(this.pet.root);
    }
    this.scatter();
    const jumper = this.make((g) => { const body = b.sphere(g, 0, 0, 0, 0.14, "#8fb0c0", 0.85); body.scale.x *= 0.5; body.scale.z *= 2; b.soft(g, 0, 0, -0.32, 0.02, 0.22, 0.12, "#6f8496", 0.008); });
    jumper.visible = false;
    this.fish = { mesh: jumper, t: 3, x: 0, z: 0, a: 0 };
  }
  private keep<T extends { dispose(): void }>(item: T): T { this.junk.push(item); return item; }
  private make(build: (g: THREE.Group) => void): THREE.Group {
    const out = bakeProp(build, !this.host.mobile, (item) => this.junk.push(item));
    this.group.add(out);
    return out;
  }

  depth(x: number, z: number) { return depthAt(this.host.level, x, z); }
  get active() { return this.mode !== null; }
  /** Cuánto cambia el paso, y si resbala como un bote. */
  get pace() { return this.mode ? WATER.pace[this.mode] : 1; }

  // --- Los kayaks, varados en la orilla
  private moor() {
    const { host } = this, { level, builder: b } = host;
    const spots: Point[] = [];
    if (this.sea) for (const x of [-7.4, 12]) spots.push({ x, z: shoreAt(level.outside!.sea!, x) + 1.5 });
    else {
      const lake = openWater(level).pools.filter((p) => p.r >= WATER.boat).sort((p, q) => q.r - p.r)[0];
      // En la laguna, donde la orilla esté despejada: primero la que da al sur.
      if (lake) for (let i = 0; i < 40 && spots.length < 2; i++) {
        const a = Math.PI / 2 + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.157, at = { x: lake.x + Math.cos(a) * (lake.r + 1), z: lake.z + Math.sin(a) * (lake.r + 1) };
        if (!this.solid(at.x, at.z, 0.8) && spots.every((s) => Math.hypot(s.x - at.x, s.z - at.z) > 3) && host.reach(lake.x + Math.cos(a) * (lake.r + 1.6), lake.z + Math.sin(a) * (lake.r + 1.6))) spots.push(at);
      }
    }
    spots.forEach((home, i) => {
      const hull = i ? "#3f8fb5" : "#f0803c";
      const mesh = this.make((g) => {
        const part = (y: number, w: number, h: number, d: number, c: string) => { b.sphere(g, 0, y, 0, 0.5, c).scale.set(w, h, d); };
        part(0.14, 0.78, 0.36, 3.5, hull); part(0.21, 0.8, 0.12, 3.52, "#fff3da"); part(0.28, 0.58, 0.1, 1.3, "#33424c");
        for (const s of [-1, 1]) { b.box(g, 0, 0.3, s * 1.05, 0.3, 0.02, 0.04, "#33424c", false); b.sphere(g, 0, 0.26, s * 1.66, 0.05, "#ffd24a"); }
      });
      const rot = this.sea ? 0.35 * (i ? 1 : -1) : i * 0.8;
      mesh.position.set(home.x, 0.04, home.z); mesh.rotation.y = rot;
      this.boats.push({ ...home, home, mesh, rot });
    });
  }
  private scatter() {
    const { builder: b } = this.host;
    if (!this.buoys.length) return;
    for (let i = 0; i < 6; i++) {
      const p = this.buoys[i % this.buoys.length], n = this.buoys[(i + 1) % this.buoys.length], k = 0.35 + (i % 3) * 0.15, side = i % 2 ? 1.1 : -1.1;
      const at = { x: p.x + (n.x - p.x) * k + side, z: p.z + (n.z - p.z) * k + side * 0.4 };
      if (this.depth(at.x, at.z) < 1.4) continue;
      const mesh = this.make((g) => {
        if (i % 3 === 0) { b.cylinder(g, 0, 0.08, 0, 0.1, 0.34, "#9fd9c4").rotation.z = 1.4; b.cylinder(g, 0.21, 0.12, 0, 0.045, 0.07, "#e2574a").rotation.z = 1.4; }
        else if (i % 3 === 1) { b.sphere(g, 0, 0.08, 0, 0.22, "#f4f1e8", 0.6); b.hoop(g, 0.16, 0.18, 0, 0.08, 0.02, "#f4f1e8"); }
        else { b.soft(g, 0, 0.1, 0, 0.42, 0.14, 0.3, "#fff8ea", 0.04); b.box(g, 0, 0.18, 0, 0.3, 0.02, 0.2, "#e88aa8", false); }
      });
      this.trash.push({ ...at, mesh });
    }
  }

  // --- Choques
  /** Lo sólido sin contar el agua en la que se nada. */
  private solid(x: number, z: number, r: number): boolean {
    const all = this.host.colliders();
    if (!this.dry || this.from !== all || this.count !== all.length) { this.from = all; this.count = all.length; this.dry = new SolidGrid(all.filter((c) => !this.wet.has(key(c)))); }
    return this.dry.near(x, z, r).some((c) => x > c.x - c.w / 2 - r && x < c.x + c.w / 2 + r && z > c.z - c.d / 2 - r && z < c.z + c.d / 2 + r);
  }
  /** Si se puede estar ahí; `undefined` lejos del agua: que decida el mapa. */
  free(x: number, z: number, r: number): boolean | undefined {
    const depth = this.depth(x, z);
    if (this.mode === "kayak") return depth > WATER.draft && !this.solid(x, z, r + 0.25);
    return depth < -0.7 ? undefined : !this.solid(x, z, r);
  }
  /** Camino al dedo cuando hay agua en medio: por tierra hasta la orilla y luego recto. */
  route(from: Point, to: Point, walk: (a: Point, b: Point) => Point[] | null): Point[] | null {
    const [here, there] = [this.depth(from.x, from.z) > 0.2, this.depth(to.x, to.z) > 0.2];
    if (this.mode === "kayak" || here && there) return [to];
    if (there) { const path = walk(from, to); return path ? [...path, to] : [to]; }
    if (here) { const bank = this.host.land(from.x, from.z), path = bank && walk(bank, to); return bank ? [bank, ...(path ?? [])] : [to]; }
    return null;
  }

  // --- Subir, bajar y jugar
  private board(boat: Boat) {
    const { player } = this.host;
    this.riding = boat; this.mode = "kayak";
    if (this.depth(boat.x, boat.z) < WATER.draft + 0.5) {
      // Lo empuja hasta que flota.
      for (let k = 1; k < 40 && this.depth(boat.x, boat.z) < WATER.draft + 0.9; k++) {
        if (this.sea) boat.z -= 0.25;
        else { const p = openWater(this.host.level).pools.reduce((a, c) => (Math.hypot(c.x - boat.x, c.z - boat.z) - c.r < Math.hypot(a.x - boat.x, a.z - boat.z) - a.r ? c : a)); const d = Math.hypot(p.x - boat.x, p.z - boat.z) || 1; boat.x += (p.x - boat.x) / d * 0.25; boat.z += (p.z - boat.z) / d * 0.25; }
      }
    }
    player.x = boat.x; player.z = boat.z; player.vx = player.vz = 0;
    this.host.splash(boat.x, boat.z, 14, 1.6); this.host.sfx("splash", 0.6);
    this.race = null;
    this.host.toast("Chaleco puesto. A remar: el kayak sigue un poco solo al soltar.", "info");
  }
  private leave() {
    const boat = this.riding, { player } = this.host;
    if (!boat) return;
    const bank = this.depth(player.x, player.z) < 4 ? this.host.land(player.x, player.z) : null;
    this.riding = null; this.race = null; this.paddle.visible = false;
    player.vx = player.vz = 0;
    if (bank) { this.mode = null; Object.assign(boat, boat.home); player.x = bank.x; player.z = bank.z; }
    else { this.mode = "swim"; boat.x = player.x; boat.z = player.z; player.x += 0.9; }
    this.host.splash(player.x, player.z, 12, 1.6); this.host.sfx("splash", 0.6);
  }
  options(): WaterOption[] {
    const { player, play } = this.host, list: WaterOption[] = [];
    const near = (p: Point, r: number = WATER.near) => Math.hypot(p.x - player.x, p.z - player.z) < r;
    if (this.riding) list.push({ id: "agua-bajar", label: this.depth(player.x, player.z) < 4 ? "Volver a la orilla" : "Tirarse al agua", name: "Bajar", x: player.x, z: player.z, run: () => this.leave() });
    else for (const [i, boat] of this.boats.entries()) if (near(boat)) {
      list.push({ id: `agua-kayak-${i}`, label: "Subir al kayak", name: "Kayak", x: boat.x, z: boat.z, run: () => this.board(boat) });
      if (this.sea && !this.mode) list.push({ id: `agua-travesia-${i}`, label: "Travesía entre olas", name: "Travesía", x: boat.x, z: boat.z, run: () => play("kayak") });
    }
    if (this.flag && near(this.flag, 3)) list.push({ id: "agua-bucear", label: "Bucear aquí", name: "Bucear", x: this.flag.x, z: this.flag.z, run: () => play("dive") });
    const first = this.buoys[0];
    if (first && this.mode && !this.race && !this.flock && near(first, 2.6)) {
      const mode = this.mode;
      list.push({ id: "agua-patos", label: "Rescatar patitos de goma", name: "Patitos", x: first.x, z: first.z, run: () => this.release() });
      list.push({ id: "agua-boyas", label: "Vuelta a las boyas", name: "Boyas", x: first.x, z: first.z, run: () => { this.race = { next: 1, time: 0, mode }; this.host.sfx("clear", 0.4); this.host.toast("¡Ya! Sigue la flecha de boya en boya y vuelve a la amarilla.", "info"); } });
      if (this.sea && mode === "swim") list.push({ id: "agua-cruce", label: "Cruce a nado", name: "Cruce", x: first.x, z: first.z, run: () => play("crossing") });
    }
    return list;
  }

  /** Ocho patitos se sueltan por la laguna y la corriente se los lleva. */
  private release() {
    const { builder: b, toast, sfx } = this.host, ducks: Array<Point & { mesh: THREE.Group; a: number }> = [];
    for (let tries = 0; ducks.length < WATER.ducks && tries < 400; tries++) {
      const p = this.buoys[tries % this.buoys.length], q = this.buoys[(tries + 1 + tries % 3) % this.buoys.length], k = Math.random(), at = { x: p.x + (q.x - p.x) * k + (Math.random() - 0.5) * 3, z: p.z + (q.z - p.z) * k + (Math.random() - 0.5) * 3 };
      if (this.depth(at.x, at.z) < 1.5 || this.free(at.x, at.z, 0.5) === false || Math.hypot(at.x - this.buoys[0].x, at.z - this.buoys[0].z) < 1.8) continue;
      const mesh = this.make((g) => { b.sphere(g, 0, 0.12, 0, 0.2, "#ffd24a", 0.8); b.sphere(g, 0, 0.34, 0.1, 0.13, "#ffd24a"); b.taper(g, 0, 0.32, 0.25, 0.05, 0.02, 0.1, "#f0803c", 8).rotation.x = Math.PI / 2; for (const s of [-1, 1]) b.sphere(g, s * 0.07, 0.38, 0.2, 0.022, "#24191a"); b.taper(g, 0, 0.2, -0.2, 0.07, 0.01, 0.14, "#ffd24a", 8).rotation.x = -0.9; });
      ducks.push({ ...at, mesh, a: Math.random() * 6.28 });
    }
    this.flock = { left: WATER.drift, got: 0, ducks }; sfx("clear", 0.4);
    toast(`¡${ducks.length} patitos a la deriva! Tienes ${WATER.drift} segundos.`, "info");
  }
  private herd(dt: number) {
    const { flock, host: { player, splash, sfx, ducks: report } } = this;
    if (!flock) return;
    flock.left -= dt;
    for (const d of [...flock.ducks]) {
      d.a += Math.sin(this.time * 0.7 + d.x) * dt;
      const x = d.x + Math.sin(d.a) * 0.35 * dt, z = d.z + Math.cos(d.a) * 0.35 * dt;
      if (this.depth(x, z) > 1.4) { d.x = x; d.z = z; } else d.a += Math.PI;
      if (this.mode && Math.hypot(d.x - player.x, d.z - player.z) < 1.2) { flock.ducks.splice(flock.ducks.indexOf(d), 1); d.mesh.removeFromParent(); flock.got++; sfx("pickup", 0.6); splash(d.x, d.z, 6, 1.2); }
    }
    if (flock.left > 0 && flock.ducks.length) return;
    flock.ducks.forEach((d) => d.mesh.removeFromParent()); this.flock = null;
    report(flock.got, duckMedal(flock.got));
  }
  /** Lo que se está haciendo en el agua, para el aviso de arriba. */
  get tracker(): string | null {
    if (this.flock) return `Patitos: ${this.flock.got} de ${this.flock.got + this.flock.ducks.length} · ${Math.max(0, Math.ceil(this.flock.left))} s`;
    return this.race ? `Boyas: ${this.race.next - 1} de ${this.buoys.length} · ${Math.floor(this.race.time)} s` : null;
  }

  // --- Cada cuadro
  update(dt: number) {
    const { host } = this, { player } = host;
    this.time += dt;
    const depth = this.depth(player.x, player.z), speed = Math.hypot(player.vx, player.vz);
    if (this.mode !== "kayak") {
      const deep = this.sea ? WATER.deepSea : WATER.deepLake;
      // Un poco de margen, para no entrar y salir en cada paso.
      if (!this.mode && depth > deep) {
        this.mode = "swim"; host.splash(player.x, player.z, 16, 1.8); host.sfx("splash", 0.7);
        if (!this.told) { this.told = true; host.toast(this.sea ? "A nadar, con chaleco. La boya amarilla empieza la vuelta y la bandera roja marca dónde bucear." : "A nadar, con chaleco. La boya amarilla empieza la vuelta.", "info"); }
      } else if (this.mode && depth < deep - 0.5) { this.mode = null; this.race = null; host.splash(player.x, player.z, 8, 1.2); }
    }
    if (this.mode && speed > 0.6 && (this.stroke += dt * speed) > 1.9) { this.stroke = 0; host.splash(player.x, player.z, 4, 0.9); host.sfx("splash", 0.14); }
    if (this.riding) { this.riding.x = player.x; this.riding.z = player.z; }
    if (this.mode) for (const item of [...this.trash]) if (Math.hypot(item.x - player.x, item.z - player.z) < 1.2) {
      this.trash.splice(this.trash.indexOf(item), 1); item.mesh.visible = false;
      host.splash(item.x, item.z, 8, 1.3); host.sfx("pickup", 0.6); host.litter(this.trash.length);
    }
    this.herd(dt);
    const { race } = this;
    if (race) {
      race.time += dt;
      const goal = this.buoys[race.next % this.buoys.length];
      if (this.mode !== race.mode || race.time > WATER.lapLimit) { this.race = null; host.toast("Vuelta terminada antes de tiempo. La boya amarilla espera.", "info"); }
      else if (Math.hypot(goal.x - player.x, goal.z - player.z) < 1.9) {
        host.sfx("pickup", 0.6); host.splash(goal.x, goal.z, 8, 1.4);
        if (race.next === this.buoys.length) { this.race = null; host.sfx("clear", 0.6); host.lap(lapMedal(race.mode, lapLength(this.buoys), race.time), Math.round(race.time * 10) / 10, race.mode); }
        else race.next++;
      }
    }
  }
  /** Lo que flota se mece aunque el juego esté en pausa de acción. */
  draw(dt: number, t: number) {
    const bob = (p: Point) => Math.sin(t * 1.7 + p.x * 1.3) * 0.05;
    this.buoys.forEach((p, i) => { this.marks[i].position.y = bob(p); this.marks[i].rotation.z = Math.sin(t * 1.1 + i) * 0.1; });
    for (const item of this.trash) { item.mesh.position.set(item.x, 0.04 + bob(item), item.z); item.mesh.rotation.y = t * 0.3 + item.x; }
    for (const d of this.flock?.ducks ?? []) { d.mesh.position.set(d.x, 0.02 + bob(d), d.z); d.mesh.rotation.set(0, d.a, Math.sin(t * 2.2 + d.x) * 0.12); }
    if (this.flag) { this.flag.mesh.position.y = bob(this.flag); this.flag.mesh.rotation.z = Math.sin(t * 0.9) * 0.07; }
    for (const boat of this.boats) if (boat !== this.riding) { const wet = this.depth(boat.x, boat.z) > 0; boat.mesh.position.set(boat.x, wet ? bob(boat) : 0.04, boat.z); if (!wet) boat.mesh.rotation.set(0, boat.rot, 0); }
    this.pointer.visible = !!this.race;
    if (this.race) { const goal = this.buoys[this.race.next % this.buoys.length]; this.pointer.position.set(goal.x, 1.75 + Math.sin(t * 5) * 0.14, goal.z); this.pointer.rotation.y = t * 2; }
    if (this.pet) {
      // Da vueltas por su cuenta y, si hay alguien nadando, se acerca a curiosear.
      const { player } = this.host, a = t * 0.24, home = this.buoys[1] ?? player, root = this.pet.root;
      const to = this.mode ? { x: player.x + Math.cos(t * 0.7) * 2.4, z: player.z + Math.sin(t * 0.7) * 1.8 } : { x: home.x + Math.cos(a) * 4, z: home.z + Math.sin(a) * 2 };
      if (!root.userData.placed) { root.userData.placed = true; root.position.set(to.x, 0, to.z); }
      const [dx, dz] = [to.x - root.position.x, to.z - root.position.z], d = Math.hypot(dx, dz), go = Math.min(d, dt * Math.min(3, 0.6 + d));
      if (d > 0.05) { const x = root.position.x + dx / d * go, z = root.position.z + dz / d * go; if (this.depth(x, z) > 1.6) { root.position.x = x; root.position.z = z; } const face = Math.atan2(dx, dz); root.rotation.y += Math.atan2(Math.sin(face - root.rotation.y), Math.cos(face - root.rotation.y)) * Math.min(1, dt * 3); }
      root.position.y = -0.03;
      poseFauna(this.pet, t, 0.6);
    }
    this.leapFish(dt);
  }
  private leapFish(dt: number) {
    const { fish, host: { player } } = this;
    fish.t -= dt;
    if (fish.t < -0.9) { fish.mesh.visible = false; this.host.splash(fish.x + Math.sin(fish.a) * 1.5, fish.z + Math.cos(fish.a) * 1.5, 6, 1.1); fish.t = 4 + Math.random() * 5; return; }
    if (fish.t > 0) return;
    if (!fish.mesh.visible) {
      const a = Math.random() * 6.28, r = 3 + Math.random() * 4; fish.x = player.x + Math.cos(a) * r; fish.z = player.z + Math.sin(a) * r; fish.a = Math.random() * 6.28;
      if (this.depth(fish.x, fish.z) < 1.8 || this.depth(fish.x + Math.sin(fish.a) * 1.5, fish.z + Math.cos(fish.a) * 1.5) < 1.5) { fish.t = 1.2; return; }
      fish.mesh.visible = true; this.host.splash(fish.x, fish.z, 5, 1);
    }
    const k = -fish.t / 0.9;
    fish.mesh.position.set(fish.x + Math.sin(fish.a) * 1.5 * k, Math.sin(k * Math.PI) * 0.85, fish.z + Math.cos(fish.a) * 1.5 * k);
    fish.mesh.rotation.set(-Math.cos(k * Math.PI) * 0.9, fish.a, 0, "YXZ");
  }

  /** Postura de quien juega; se llama después de animarlo. */
  pose(rig: HeroRig, dt: number, t: number) {
    const { player } = this.host, { root } = rig, speed = Math.hypot(player.vx, player.vz);
    if (!this.mode) {
      if (this.vest.parent) { this.vest.removeFromParent(); rig.gear(true); rig.marker.visible = true; }
      if (this.lean > 0) { this.lean = 0; root.rotation.x = 0; }
      return;
    }
    if (this.vest.parent !== rig.body) { rig.body.add(this.vest); rig.gear(false); }
    rig.marker.visible = false;
    if (this.mode === "kayak" && this.riding) {
      const { mesh } = this.riding, lift = Math.sin(t * 1.9) * 0.05, turn = root.rotation.y, row = Math.min(1, speed / 2.4);
      this.phase += dt * (2 + speed * 1.2) * Math.min(1, row * 3);
      this.lean = 0; root.rotation.x = 0;
      mesh.position.set(player.x, lift, player.z); mesh.rotation.set(0, turn, Math.sin(t * 1.4) * 0.03);
      root.position.set(player.x, lift + 0.1, player.z);
      rig.arm.rotation.set(-1.25 + Math.sin(this.phase) * 0.35 * row, 0, -0.25); rig.armL.rotation.set(-1.25 - Math.sin(this.phase) * 0.35 * row, 0, 0.25);
      this.paddle.visible = true;
      this.paddle.position.set(player.x + Math.sin(turn) * 0.36, lift + 0.72, player.z + Math.cos(turn) * 0.36);
      this.paddle.rotation.set(0, turn + Math.cos(this.phase) * 0.4 * row, Math.sin(this.phase) * 0.5 * row, "YXZ");
      return;
    }
    this.paddle.visible = false;
    const go = Math.min(1, speed / 1.2);
    this.lean += (go * 1.36 - this.lean) * Math.min(1, dt * 5);
    this.phase += dt * (2.2 + speed * 1.7);
    const k = this.lean / 1.36;
    root.rotation.order = "YXZ"; root.rotation.x = this.lean;
    // Quieto flota de pie, con el agua al pecho; al avanzar se tiende.
    root.position.set(player.x - Math.sin(root.rotation.y) * 0.45 * k, (1 - k) * -0.42 + Math.sin(t * 2.1) * 0.035, player.z - Math.cos(root.rotation.y) * 0.45 * k);
    const scull = Math.sin(t * 3.2) * 0.35;
    rig.arm.rotation.set(-this.phase * k - 0.5 * (1 - k), 0, 0.15 + (0.9 + scull) * (1 - k)); rig.armL.rotation.set((-this.phase - Math.PI) * k - 0.5 * (1 - k), 0, -0.15 - (0.9 + scull) * (1 - k));
    rig.footL.rotation.x = Math.sin(t * 9) * 0.5; rig.footR.rotation.x = -rig.footL.rotation.x;
    rig.head.rotation.x -= this.lean * 0.55;
  }

  dispose() {
    this.vest.removeFromParent(); this.group.removeFromParent();
    for (const item of this.junk) item.dispose();
    this.junk = [];
  }
}
