import * as THREE from "three";
import type { ActivityHud, PadButtonHud } from "../rules/campSpots";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";
import { createHero, type HeroRig } from "../actors/hero";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { CREW_LOOKS, FOX_LOOKS, LAND_LOOKS, type RabbitLook } from "../actors/rabbitCast";
import { FUTURE_CAST } from "../actors/futureCast";
import { SITE_FURNITURE } from "../sites/siteFurniture";
import { Arcade, clamp, plantTree, rand, type ArcadeHost } from "./stage";

/**
 * Gran Premio Surtidor: seis karts y tres vueltas alrededor de la gasolinera.
 * El kart acelera solo. Se gira, se derrapa para cargar un turbo y se usan los
 * objetos de las cajas: refresco con gas, chorro de espuma y mancha de aceite.
 */
export const KART = { laps: 3, half: 3.6, verge: 2.6, top: 17.5, racers: 6, limit: 170 };
export type KartItem = "boost" | "foam" | "oil";
const ITEM_NAMES: Record<KartItem, string> = { boost: "Refresco con gas", foam: "Chorro de espuma", oil: "Mancha de aceite" };
/** Puntos por puesto, del primero al último. */
export const PLACES = [100, 78, 60, 40, 20, 0] as const;
/** Turbo ganado tras `seconds` derrapando: nada, corto o largo. */
export const driftBoost = (seconds: number) => (seconds < 0.55 ? 0 : seconds < 1.3 ? 0.6 : 1.15);
/** A quien va detrás le tocan mejores objetos. */
export const itemFor = (place: number, luck: number): KartItem => {
  const back = (place - 1) / (KART.racers - 1);
  return luck < 0.2 + back * 0.4 ? "boost" : luck < 0.55 + back * 0.35 ? "foam" : "oil";
};

const POINTS: Array<[number, number]> = [[0, 30], [0, -10], [6, -40], [32, -54], [58, -42], [60, -16], [42, 0], [44, 22], [66, 36], [62, 60], [38, 68], [10, 58]];
interface Spot { x: number; z: number; tx: number; tz: number }
/** El circuito, muestreado cada metro más o menos. `t` es hacia dónde se corre. */
export const TRACK: Spot[] = (() => {
  const curve = new THREE.CatmullRomCurve3(POINTS.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, "centripetal");
  const count = Math.round(curve.getLength());
  return Array.from({ length: count }, (_, i) => { const p = curve.getPointAt(i / count); const t = curve.getTangentAt(i / count); return { x: p.x, z: p.z, tx: t.x, tz: t.z }; });
})();
const N = TRACK.length;
const at = (i: number) => TRACK[((Math.round(i) % N) + N) % N];
/** Punto más cercano del circuito, buscando solo cerca de `from`: nadie ataja por el medio. */
export function nearest(x: number, z: number, from: number, reach = 14): number {
  let best = from, far = Infinity;
  for (let k = -reach; k <= reach; k++) { const i = (from + k + N * 2) % N; const p = TRACK[i]; const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < far) { far = d; best = i; } }
  return best;
}
/** Cuánto se sale a la derecha del eje. */
const side = (p: Spot, x: number, z: number) => (x - p.x) * -p.tz + (z - p.z) * p.tx;
const turnTo = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

interface Kart {
  name: string; me: boolean; root: THREE.Group; body: THREE.Group; flame: THREE.Mesh; hero: HeroRig | null; rig: RabbitRig | null;
  x: number; z: number; angle: number; speed: number; lap: number; idx: number; steer: number;
  drift: number; driftDir: number; boost: number; spin: number; item: KartItem | null; use: number;
  skill: number; lane: number; done: number; place: number;
}
interface Foam { from: Kart; target: Kart | null; s: number; lat: number; life: number; mesh: THREE.Group }
interface Oil { x: number; z: number; mesh: THREE.Group; age: number }
interface Box { x: number; z: number; mesh: THREE.Group; rest: number }

export class KartRace extends Arcade {
  readonly id = "kart" as const;
  readonly keys = { ShiftLeft: "drift", KeyC: "drift" };
  readonly padKeys = { lb: "drift", y: "drift" } as const;
  private karts: Kart[] = [];
  private me: Kart;
  private boxes: Box[] = [];
  private foams: Foam[] = [];
  private oils: Oil[] = [];
  private foamMold: THREE.Group;
  private oilMold: THREE.Group;
  private count = 3.6;
  private clock = 0;
  private look = Math.PI;
  private wideness = 0;
  private aspect = 1.5;

  constructor(host: ArcadeHost) {
    super(host, "#f7c795", [60, 150]);
    this.frame = { v: 56, h: 62 };
    this.paintTrack();
    this.scenery();
    const { builder: b } = host;
    this.foamMold = this.bake((g) => { for (let i = 0; i < 7; i++) b.sphere(g, Math.cos(i * 1.7) * 0.28, 0.45 + Math.sin(i * 2.1) * 0.2, Math.sin(i * 1.7) * 0.28, 0.24 + (i % 3) * 0.05, i % 2 ? "#ffffff" : "#e6f4fb"); });
    this.oilMold = this.bake((g) => { b.cylinder(g, 0, 0.12, 0, 0.95, 0.02, "#3a3148"); b.cylinder(g, 0.7, 0.115, 0.3, 0.45, 0.02, "#3a3148"); b.cylinder(g, -0.2, 0.135, -0.1, 0.45, 0.02, "#6d5a94"); b.cylinder(g, -0.05, 0.15, -0.15, 0.22, 0.02, "#4f93b0"); });
    this.scene.remove(this.foamMold, this.oilMold);
    // Cajas de objetos: cuatro hileras de tres.
    for (const spot of [0.14, 0.38, 0.62, 0.86]) for (const lat of [-2.2, 0, 2.2]) {
      const p = at(spot * N);
      const mesh = this.bake((g) => { b.soft(g, 0, 0, 0, 0.95, 0.95, 0.95, "#e2543f", 0.14); for (const r of [0, 1, 2, 3]) { const face = new THREE.Group(); face.rotation.y = r * Math.PI / 2; b.soft(face, 0, 0, 0.47, 0.62, 0.62, 0.06, "#ffd84d", 0.05); b.sphere(face, 0, 0.02, 0.5, 0.16, "#fff6e4", 0.9); g.add(face); } });
      mesh.position.set(p.x - p.tz * lat, 0.85, p.z + p.tx * lat);
      this.boxes.push({ x: mesh.position.x, z: mesh.position.z, mesh, rest: 0 });
    }
    const cast = (id: string) => FUTURE_CAST.find((c) => c.id === id)!.look;
    const rivals: Array<[string, RabbitLook, string]> = ([
      ["Chispita", cast("perra-gasolinera"), "#e2543f"], ["Bidón", cast("perro-gasolinera"), "#3f8f8a"], ["Nickolai", FOX_LOOKS.nickolai, "#5c7f3a"],
      ["Rayo", LAND_LOOKS.Rayo, "#4f8fc9"], ["Conejo Bombero", CREW_LOOKS.bombero, "#7a4f9c"], ["Eucalipto", cast("koala-tienda"), "#d98a3a"],
    ] as Array<[string, RabbitLook, string]>).filter(([name]) => name !== host.heroName).slice(0, KART.racers - 1);
    rivals.forEach(([name, look, color], i) => this.karts.push(this.makeKart(name, look, color, i)));
    this.karts.push(this.me = this.makeKart(host.heroName, null, "#ffc93d", KART.racers - 1));
    this.rank();
    this.tell("Chispita", "¡Motores listos! Quien llegue al final, friega el taller.");
    this.draw(0, 1);
  }

  // ------------------------------------------------------------- escenario
  /** Cinta entre dos distancias al eje, con el color que toque en cada tramo. */
  private ribbon(from: number, to: number, y: number, color: (i: number) => string) {
    const position: number[] = [], colors: number[] = [], normal: number[] = [];
    const tint = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const [a, c] = [TRACK[i], at(i + 1)];
      const spot = (p: Spot, l: number) => [p.x - p.tz * l, y, p.z + p.tx * l];
      const [p, q, r, s] = [spot(a, from), spot(a, to), spot(c, from), spot(c, to)];
      position.push(...p, ...q, ...r, ...q, ...s, ...r);
      tint.set(color(i));
      for (let k = 0; k < 6; k++) { colors.push(tint.r, tint.g, tint.b); normal.push(0, 1, 0); }
    }
    const geometry = this.keep(new THREE.BufferGeometry());
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    const mesh = new THREE.Mesh(geometry, this.keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
    this.scene.add(mesh);
  }
  private paintTrack() {
    const { builder: b } = this.host;
    const { half } = KART;
    this.bake((g) => b.box(g, 30, -0.5, 8, 260, 1, 260, "#b9ab6e"));
    this.ribbon(-half - KART.verge, half + KART.verge, 0.03, (i) => (Math.floor(i / 9) % 2 ? "#d8b57c" : "#cfa96e"));
    this.ribbon(-half, half, 0.06, (i) => (Math.floor(i / 14) % 2 ? "#62636e" : "#5b5c67"));
    for (const s of [-1, 1]) this.ribbon(s * half - 0.28, s * half + 0.28, 0.1, (i) => (Math.floor(i / 2) % 2 ? "#f6efe2" : "#d9483b"));
    this.bake((g) => {
      for (let i = 0; i < N; i += 7) { const p = TRACK[i]; const dash = b.box(g, p.x, 0.085, p.z, 0.16, 0.02, 2.4, "#f2d679", false); dash.rotation.y = Math.atan2(p.tx, p.tz); }
      // Meta a cuadros y su arco.
      const m = TRACK[0]; const gate = new THREE.Group(); gate.position.set(m.x, 0, m.z); gate.rotation.y = Math.atan2(m.tx, m.tz); g.add(gate);
      for (let i = 0; i < 12; i++) for (let k = 0; k < 3; k++) b.box(gate, -3.3 + i * 0.6, 0.11, k * 0.6, 0.6, 0.02, 0.6, (i + k) % 2 ? "#2b2d33" : "#fffaf0", false);
      for (const s of [-1, 1]) { b.cylinder(gate, s * 4.6, 2.6, 0.6, 0.2, 5.2, "#d9483b"); b.cylinder(gate, s * 4.6, 0.25, 0.6, 0.45, 0.5, "#f6efe2"); }
      b.soft(gate, 0, 5, 0.6, 9.8, 1.1, 0.4, "#d9483b", 0.1);
      for (let i = 0; i < 14; i++) for (let k = 0; k < 2; k++) for (const f of [0.38, 0.82]) b.box(gate, -4.2 + i * 0.646, 4.84 + k * 0.32, f, 0.32, 0.32, 0.04, (i + k) % 2 ? "#2b2d33" : "#fffaf0", false);
    });
  }
  private scenery() {
    const { builder: b } = this.host;
    const clear = (x: number, z: number, r: number) => TRACK.every((p, i) => i % 3 > 0 || Math.hypot(p.x - x, p.z - z) > r);
    const prop = (kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, turn = 0, variant = 0) => {
      const g = this.bake((q) => SITE_FURNITURE[kind]!(b, q, { id: kind, kind, x: 0, z: 0, w, d, h, rot: 0, room: 0, burnable: false, variant } as FurnitureDef));
      g.position.set(x, 0, z); g.rotation.y = turn;
    };
    // La gasolinera, en medio del circuito.
    this.bake((g) => {
      b.box(g, 21, 0.02, 4, 24, 0.1, 40, "#8b8f98", false);
      for (const [x, z] of [[14, -4], [28, -4], [14, 8], [28, 8]]) b.cylinder(g, x, 2.6, z, 0.32, 5.2, "#fff6e4");
      b.soft(g, 21, 5.5, 2, 18, 0.8, 16, "#d9483b", 0.2); b.soft(g, 21, 5.2, 2, 18.4, 0.3, 16.4, "#fff6e4", 0.1);
      b.soft(g, 21, 1.9, 19, 14, 3.8, 6, "#f3dfb8", 0.15); b.soft(g, 21, 4, 19, 14.6, 0.5, 6.6, "#3f8f8a", 0.1); for (let i = 0; i < 4; i++) b.box(g, 16.4 + i * 3, 1.9, 15.97, 2.2, 1.8, 0.06, "#bfe3ee", false);
      // Pilas de neumáticos y vallas en el exterior de las curvas.
      for (let i = 0; i < N; i += 4) {
        const [p, q] = [TRACK[i], at(i + 12)];
        const bend = p.tx * q.tz - p.tz * q.tx;
        if (Math.abs(bend) < 0.28) continue;
        const l = -Math.sign(bend) * (KART.half + KART.verge + 0.7);
        const [x, z] = [p.x - p.tz * l, p.z + p.tx * l];
        for (let k = 0; k < 2; k++) { b.cylinder(g, x, 0.24 + k * 0.46, z, 0.62, 0.44, (i / 4 + k) % 2 ? "#2f3038" : "#f2ede0"); b.cylinder(g, x, 0.47 + k * 0.46, z, 0.3, 0.02, "#17181d"); }
      }
      for (let i = 0; i < 230; i++) {
        const [x, z] = [rand(-50, 112), rand(-98, 112)];
        if (!clear(x, z, 9.5) || x > 6 && x < 36 && z > -18 && z < 26) continue;
        if (i % 7 === 0) { b.sphere(g, x, 0.1, z, rand(0.7, 1.6), "#a89a86", 0.7); continue; }
        plantTree(b, g, x, 0, z, rand(1.6, 2.9), i);
      }
      // Gradas con público de colores en la recta de salida.
      for (let k = 0; k < 3; k++) { b.box(g, -9 - k * 1.2, 0.4 + k * 0.5, 14, 1.2, 0.8 + k, 24, k % 2 ? "#c79a63" : "#b8874f"); for (let i = 0; i < 15; i++) { const z = 3.4 + i * 1.5 + (k % 2) * 0.6; const c = ["#e2543f", "#4f8fc9", "#ffd24a", "#7ba352", "#c9a7e4"][(i * 2 + k) % 5]; b.sphere(g, -9 - k * 1.2, 1.15 + k, z, 0.38, c, 1.1); b.sphere(g, -9 - k * 1.2, 1.72 + k, z, 0.3, ["#f3dfbd", "#e2743a", "#c9b08f"][(i + k) % 3]); for (const s of [-1, 1]) b.sphere(g, -9 - k * 1.2, 2.02 + k, z + s * 0.17, 0.12, "#e9c9a8"); } }
      for (let i = 0; i < 9; i++) b.sphere(g, -110 + i * 36, -8, -128, rand(22, 34), i % 2 ? "#a4895d" : "#b59a68", 0.6);
    });
    for (const [x, z] of [[16, -1], [21, -1], [26, -1], [16, 5], [21, 5], [26, 5]]) prop("pump", x, z, 1.3, 0.7, 1.6);
    prop("car", 21, -9, 2.9, 1.4, 1.1, 0.4, 1); prop("car", 27, 11.6, 2.9, 1.4, 1.1, 2, 2); prop("tanker", 12.4, 12, 6, 2, 2.4, Math.PI / 2);
  }
  private makeKart(name: string, look: RabbitLook | null, color: string, i: number): Kart {
    const { host } = this;
    const { builder: b } = host;
    const root = new THREE.Group();
    const body = new THREE.Group();
    root.add(body);
    this.scene.add(root);
    this.bake((g) => {
      b.soft(g, 0, 0.3, 0, 1.05, 0.26, 1.9, color, 0.1); b.soft(g, 0, 0.36, 0.86, 0.72, 0.26, 0.6, color, 0.1); b.soft(g, 0, 0.26, 1.2, 1.25, 0.12, 0.3, "#fff6e4", 0.05);
      for (const s of [-1, 1]) { b.soft(g, s * 0.56, 0.48, -0.05, 0.16, 0.34, 1.15, color, 0.07); b.soft(g, s * 0.65, 0.48, -0.05, 0.04, 0.1, 0.9, "#fff6e4", 0.02); b.cylinder(g, s * 0.26, 0.5, -1.02, 0.09, 0.4, "#aeb6bb").rotation.x = Math.PI / 2 - 0.25; }
      b.soft(g, 0, 0.72, -0.62, 0.72, 0.62, 0.16, "#2f3038", 0.07); b.soft(g, 0, 0.56, -0.88, 0.8, 0.36, 0.42, "#5b5c67", 0.08);
      b.hoop(g, 0, 0.82, 0.42, 0.17, 0.03, "#2f3038").rotation.x = -0.6;
      for (const [x, z, r] of [[-0.66, 0.72, 0.27], [0.66, 0.72, 0.27], [-0.7, -0.66, 0.33], [0.7, -0.66, 0.33]]) { b.cylinder(g, x, r, z, r, 0.28, "#2b2d33").rotation.z = Math.PI / 2; b.cylinder(g, x, r, z, r * 0.52, 0.31, "#f6d34a").rotation.z = Math.PI / 2; }
    }, body);
    const flame = new THREE.Mesh(this.keep(new THREE.ConeGeometry(0.2, 0.9, 8).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshBasicMaterial({ color: "#7fe3ff" })));
    flame.position.set(0, 0.52, -1.6);
    flame.visible = false;
    body.add(flame);
    let hero: HeroRig | null = null, rig: RabbitRig | null = null;
    if (look) { rig = createRabbit(host.mobile, { look }); this.keep(rig); rig.root.position.set(0, 0.34, -0.2); body.add(rig.root); }
    else { hero = createHero(host.mobile, host.heroId); this.keep(hero); hero.gear(false); hero.marker.visible = false; hero.root.position.set(0, 0.34, -0.2); body.add(hero.root); }
    const idx = N - 5 - i * 3;
    const p = at(idx), lat = i % 2 ? 1.6 : -1.6;
    return { name, me: !look, root, body, flame, hero, rig, x: p.x - p.tz * lat, z: p.z + p.tx * lat, angle: Math.atan2(p.tx, p.tz), speed: 0, lap: -1, idx, steer: 0, drift: 0, driftDir: 0, boost: 0, spin: 0, item: null, use: 0, skill: look ? 0.985 - i * 0.018 : 1, lane: lat, done: 0, place: 0 };
  }

  // ------------------------------------------------------------- partida
  private way(k: Kart) { return k.lap * N + k.idx; }
  private rank() {
    [...this.karts].sort((a, c) => (a.done && c.done ? a.done - c.done : a.done ? -1 : c.done ? 1 : this.way(c) - this.way(a))).forEach((k, i) => { k.place = i + 1; });
  }
  choose(id: string) { if (id === "drift" || id === "scope") this.startDrift(); else if (id === "item") this.launch(this.me); }
  tap() { if (this.over) super.tap(); else this.launch(this.me); }
  private startDrift() {
    const { me } = this;
    if (this.over || this.count > 0 || me.spin > 0 || me.speed < 7) return;
    if (me.driftDir) { this.endDrift(me); return; }
    if (Math.abs(me.steer) < 0.25) { this.note("Gira y derrapa a la vez.", false, 0.9); return; }
    me.driftDir = Math.sign(me.steer);
    me.drift = 0;
    this.host.nature("gust", 0.4); this.host.buzz(10);
  }
  private endDrift(k: Kart) {
    const gain = driftBoost(k.drift);
    k.driftDir = k.drift = 0;
    if (!gain) return;
    k.boost = Math.max(k.boost, gain);
    if (k.me) { this.host.fx?.("jet", 0.8); this.note(gain > 1 ? "¡Superturbo!" : "¡Turbo!", true, 0.8); }
  }
  private launch(k: Kart) {
    const { item } = k;
    if (!item || k.spin > 0 || this.count > 0 || k.done) return;
    k.item = null;
    const loud = k.me ? 1 : clamp(0.8 - Math.hypot(k.x - this.me.x, k.z - this.me.z) * 0.03, 0, 0.6);
    if (item === "boost") { k.boost = 1.7; this.burst(k.x, 0.6, k.z, ["#ffffff", "#ffd84d", "#e2543f"], 12, 3); this.host.fx?.("jet", loud); }
    else if (item === "oil") {
      const mesh = this.oilMold.clone(); mesh.position.set(k.x - Math.sin(k.angle) * 2.2, 0, k.z - Math.cos(k.angle) * 2.2); this.scene.add(mesh);
      this.oils.push({ x: mesh.position.x, z: mesh.position.z, mesh, age: 0 });
      if (this.oils.length > 10) this.scene.remove(this.oils.shift()!.mesh);
      if (loud) this.host.sfx("splash", 0.5 * loud);
    } else {
      const target = this.karts.find((o) => o.place === k.place - 1 && !o.done) ?? null;
      const mesh = this.foamMold.clone(); this.scene.add(mesh);
      this.foams.push({ from: k, target, s: this.way(k) + 2, lat: clamp(side(at(k.idx), k.x, k.z), -KART.half, KART.half), life: 5, mesh });
      this.host.fx?.("squirt", loud);
      if (target?.me) this.note("¡Espuma detrás! Gira.", false, 1.2);
    }
  }
  private slip(k: Kart) {
    if (k.spin > 0) return;
    k.spin = 1.1; k.boost = k.drift = k.driftDir = 0;
    if (k.me) { this.host.sfx("thud", 0.7); this.host.buzz([30, 30, 60]); this.note("¡Trompo!", false, 1); }
  }

  protected play(dt: number) {
    const { me } = this;
    if (this.input.pressed && !this.input.at) this.launch(me);
    if (this.count > 0) {
      const before = Math.ceil(this.count);
      this.count -= dt;
      const now = Math.ceil(this.count);
      if (now !== before && now > 0) { this.host.sfx("click", 0.8); this.note(String(now), true, 0.95); }
      if (this.count <= 0) { this.host.bell(); this.note("¡Ya!", true, 0.9); }
    } else if (!this.over) this.clock += dt;
    for (const k of this.karts) this.drive(k, dt);
    this.bump();
    this.rank();
    this.moveItems(dt);
    if (!this.over && (me.done || this.clock > KART.limit || this.karts.every((k) => k.me || k.done))) this.end();
    this.hint = this.count > 0 || this.clock < 5 ? "Acelera solo: tú gira." : this.clock < 26 && !me.driftDir && this.clock > 9 ? "Derrapa en las curvas: da turbo." : null;
    this.draw(dt, Math.min(1, dt * 5));
  }
  private drive(k: Kart, dt: number) {
    const ready = this.count <= 0;
    k.boost = Math.max(0, k.boost - dt);
    k.spin = Math.max(0, k.spin - dt);
    let want: number;
    if (k.me && !this.over) want = clamp(this.input.move.x, -1, 1);
    else {
      // Los demás miran más adelante, cada uno por su carril, y esquivan el aceite.
      const ahead = at(k.idx + 9);
      let lane = k.lane + Math.sin(this.time * 0.5 + k.skill * 400) * 0.9;
      for (const o of this.oils) { const d = Math.hypot(o.x - k.x, o.z - k.z); if (d < 10 && Math.abs(side(ahead, o.x, o.z) - lane) < 1.4) lane += lane > 0 ? -2.2 : 2.2; }
      lane = clamp(lane, -2.7, 2.7);
      const goal = Math.atan2(ahead.x - ahead.tz * lane - k.x, ahead.z + ahead.tx * lane - k.z);
      want = clamp(-turnTo(k.angle, goal) * 2.6, -1, 1);
      if (ready && k.item && (k.use -= dt) <= 0) this.launch(k);
    }
    k.steer += (want - k.steer) * Math.min(1, dt * 9);
    if (k.driftDir) { k.drift += dt; if (k.steer * k.driftDir < -0.1 || Math.abs(want) < 0.12) this.endDrift(k); }
    const p = at(k.idx);
    const lat = side(p, k.x, k.z);
    const grass = Math.abs(lat) > KART.half + 0.3 && k.boost <= 0;
    // Goma elástica suave: nadie se escapa ni se queda solo.
    const pull = k.me || !ready ? 0 : clamp((this.way(this.me) - this.way(k)) * 0.0016, -0.07, 0.05);
    const top = !ready ? 0 : KART.top * (k.skill + pull) * (grass ? 0.52 : 1) * (k.boost > 0 ? 1.38 : 1) * (k.spin > 0 ? 0.25 : 1) * (this.over && k.me ? 0.6 : 1);
    k.speed += (top - k.speed) * Math.min(1, dt * (top > k.speed ? k.boost > 0 ? 4 : 1.1 : 2.6));
    const grip = Math.min(1, k.speed / 7);
    const rate = k.driftDir ? k.driftDir * 1.25 + k.steer * 0.75 : k.steer * 1.5;
    if (k.spin <= 0) k.angle -= rate * grip * dt;
    k.x += Math.sin(k.angle) * k.speed * dt;
    k.z += Math.cos(k.angle) * k.speed * dt;
    const before = k.idx;
    k.idx = nearest(k.x, k.z, before);
    if (before > N * 0.75 && k.idx < N * 0.25) { k.lap++; this.crossed(k); } else if (before < N * 0.25 && k.idx > N * 0.75) k.lap--;
    // Muro de neumáticos: rebota y endereza un poco.
    const q = at(k.idx), out = side(q, k.x, k.z), max = KART.half + KART.verge;
    if (Math.abs(out) > max) {
      const l = Math.sign(out) * max;
      const along = (k.x - q.x) * q.tx + (k.z - q.z) * q.tz;
      k.x = q.x - q.tz * l + q.tx * along; k.z = q.z + q.tx * l + q.tz * along;
      if (k.me && k.speed > 9) { this.host.sfx("thud", 0.5); this.host.buzz(30); this.burst(k.x, 0.4, k.z, ["#d8b57c", "#2f3038"], 8, 2.4); }
      k.speed *= 1 - Math.min(0.9, dt * 3);
      k.angle += turnTo(k.angle, Math.atan2(q.tx, q.tz) + Math.sign(out) * 0.12) * Math.min(1, dt * 3.2);
    }
  }
  private crossed(k: Kart) {
    if (k.lap >= KART.laps && !k.done) { k.done = this.clock || 0.01; return; }
    if (!k.me || k.lap < 1) return;
    this.host.bell();
    this.note(k.lap === KART.laps - 1 ? "¡Última vuelta!" : `Vuelta ${k.lap + 1}`, true, 1.3);
  }
  private bump() {
    const { karts } = this;
    for (let i = 0; i < karts.length; i++) for (let j = i + 1; j < karts.length; j++) {
      const [a, c] = [karts[i], karts[j]];
      const [dx, dz] = [c.x - a.x, c.z - a.z];
      const d = Math.hypot(dx, dz);
      if (d > 1.5 || d < 0.001) continue;
      const push = (1.5 - d) / 2 / d;
      a.x -= dx * push; a.z -= dz * push; c.x += dx * push; c.z += dz * push;
    }
  }
  private moveItems(dt: number) {
    for (const box of this.boxes) {
      box.rest = Math.max(0, box.rest - dt);
      box.mesh.visible = box.rest <= 0;
      box.mesh.rotation.y += dt * 1.6;
      box.mesh.position.y = 0.85 + Math.sin(this.time * 3 + box.x) * 0.08;
      if (box.rest > 0) continue;
      const k = this.karts.find((o) => Math.hypot(o.x - box.x, o.z - box.z) < 1.25);
      if (!k) continue;
      box.rest = 4;
      this.burst(box.x, 0.9, box.z, ["#e2543f", "#ffd84d", "#fff6e4"], 9, 3);
      if (k.item) continue;
      k.item = itemFor(k.place, Math.random());
      k.use = rand(1.2, 5);
      if (k.me) { this.host.sfx("pickup", 0.7); this.note(ITEM_NAMES[k.item], true, 1.1); }
    }
    this.oils = this.oils.filter((oil) => {
      oil.age += dt;
      const k = this.karts.find((o) => o.spin <= 0 && Math.hypot(o.x - oil.x, o.z - oil.z) < 1.15);
      if (!k) return true;
      this.slip(k); this.scene.remove(oil.mesh);
      return false;
    });
    this.foams = this.foams.filter((f) => {
      f.life -= dt; f.s += 31 * dt;
      const { target } = f;
      if (target) f.lat += (side(at(target.idx), target.x, target.z) - f.lat) * Math.min(1, dt * 2.2);
      const p = at(f.s);
      const [x, z] = [p.x - p.tz * f.lat, p.z + p.tx * f.lat];
      f.mesh.position.set(x, 0, z); f.mesh.rotation.y += dt * 9;
      const hit = this.karts.find((k) => k !== f.from && k.spin <= 0 && Math.hypot(k.x - x, k.z - z) < 1.3);
      if (hit) { this.slip(hit); this.burst(x, 0.6, z, ["#ffffff", "#e6f4fb", "#bfe3ee"], 18, 3.4, 0.14); if (f.from.me) { this.host.sfx("hit", 0.7); this.note(`¡Espuma para ${hit.name}!`); } }
      if (!hit && f.life > 0) return true;
      this.scene.remove(f.mesh);
      return false;
    });
  }
  private end() {
    const { me } = this;
    const { place } = me;
    const score = me.done ? PLACES[place - 1] : 0;
    const record = this.host.keep(this.id, score);
    this.finish(me.done ? `¡${place}.º puesto! ${this.time > 0 ? `Tiempo: ${this.clock.toFixed(1)} s.` : ""}${record && score ? " ¡Récord!" : ""}` : "Se acabó la carrera sin ti en la meta.", me.done > 0 && place <= 3);
    this.tell("Chispita", place === 1 && me.done ? "¡Qué manera de derrapar! El taller lo friego yo." : place <= 3 && me.done ? "¡Al podio! La próxima no te dejo pasar." : "La fregona está detrás de la puerta. Ánimo, campeón.");
  }

  private draw(dt: number, ease: number) {
    const { me, camera } = this;
    for (const k of this.karts) {
      k.root.position.set(k.x, 0, k.z);
      k.root.rotation.y = k.angle - k.driftDir * 0.42 + (k.spin > 0 ? (1.1 - k.spin) * 11.4 : 0);
      k.body.rotation.z = k.steer * 0.07 * Math.min(1, k.speed / 8);
      k.body.position.y = Math.abs(Math.sin(this.time * 21 + k.idx)) * 0.018 * Math.min(1, k.speed / 6);
      k.flame.visible = k.boost > 0;
      if (k.boost > 0) k.flame.scale.set(1, 1, rand(0.8, 1.6));
      const won = this.over && k.place <= 3;
      if (k.rig) animateRabbit(k.rig, "walk", false, 0, this.time, dt, won ? "cheer" : "sit");
      k.hero?.animate({ speed: 0, spraying: false, heat: false, cheer: won, blocked: false, dancing: false } as Parameters<HeroRig["animate"]>[0], this.time, dt);
      if (k.driftDir && Math.random() < dt * 40) { const hot = driftBoost(k.drift); this.burst(k.x - Math.sin(k.angle) * 1.1, 0.15, k.z - Math.cos(k.angle) * 1.1, hot > 1 ? ["#ff8a3d", "#ffd84d"] : hot ? ["#7fe3ff", "#ffffff"] : ["#d9d2c4"], 1, 1.4, 0.09, 1); }
    }
    this.look += turnTo(this.look, me.angle + (this.over ? this.time * 0.35 : 0)) * ease;
    const back = 5.6;
    camera.position.set(me.x - Math.sin(this.look) * back, 2.9, me.z - Math.cos(this.look) * back);
    camera.lookAt(me.x + Math.sin(this.look) * 4, 0.9, me.z + Math.cos(this.look) * 4);
    // El turbo abre el ángulo: se nota la velocidad.
    const wide = me.boost > 0 ? 1 : 0;
    this.wideness += (wide - this.wideness) * Math.min(1, dt * 6);
    this.frame.v = 56 + this.wideness * 13;
    super.resize(this.aspect);
  }
  resize(aspect: number) { this.aspect = aspect; super.resize(aspect); }

  hud(): ActivityHud {
    const hud = super.hud();
    if (this.over) return hud;
    const { me } = this;
    const pad: PadButtonHud[] = [
      { id: "item", icon: me.item ?? "box", label: me.item ? ITEM_NAMES[me.item] : "Sin objeto", at: "e", on: !!me.item, rest: me.item ? 0 : 0.001, key: "␣" },
      { id: "drift", icon: "drift", label: "Derrapar", at: "s", on: me.driftDir !== 0, key: "⇧" },
    ];
    return { ...hud, stick: (this.host.mode ?? "drag") === "drag", pad };
  }
  protected stats() {
    const { me } = this;
    return [{ label: "Puesto", value: `${me.place}/${KART.racers}` }, { label: "Vuelta", value: `${clamp(me.lap + 1, 1, KART.laps)}/${KART.laps}` }, { label: "Tiempo", value: this.clock.toFixed(1) }];
  }
}
