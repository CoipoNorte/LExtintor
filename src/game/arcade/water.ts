import * as THREE from "three";
import type { ActivityHud } from "../rules/campActivities";
import { createHero, type HeroRig } from "../actors/hero";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { WATER_KIDS } from "../actors/waterKids";
import { Arcade, clamp, pick, plantTree, rand, type ArcadeHost } from "./stage";

/**
 * Guerra de agua por niveles en el centro del Forestal. Empieza como un juego
 * de tarde y, nivel a nivel, se vuelve un campo de batalla: el cielo se nubla,
 * el césped se hace barro, llueven globos y los chorros suenan a artillería.
 * Se apunta a mano y el rifle dispara solo con alguien en el punto de mira.
 */
export const WATER = {
  speed: 3.3, scopedSpeed: 1.2, jump: 4.9, gravity: 12.5,
  /** Chorro normal. */
  burst: { every: 0.12, soak: 4.5, range: 11, speed: 19 },
  /** Con mira: medio segundo sobre el blanco, un buen chapuzón y retroceso. */
  scope: { wait: 0.5, soak: 48, head: 75, range: 30, speed: 44, rest: 0.7, kick: 0.055 },
  kid: { every: 0.3, soak: 2.4, range: 12, speed: 9.5 },
  dry: { after: 3.5, rate: 5 },
  /** Agachado: más bajo, más lento y más quieto. */
  crouch: { tall: 0.56, speed: 0.5 },
  /** Globos: los que se llevan, cuánto alcanza el chapuzón y cuánto moja. */
  balloon: { max: 3, back: 7, radius: 2.1, soak: 62, hurt: 24, gravity: 9 },
} as const;
export interface Cover { x: number; z: number; w: number; d: number; h: number }
type P3 = { x: number; y: number; z: number };

/** Dónde corta un tramo la primera mesa: de 0 a 1, o null si pasa limpio. */
export function blockedAt(a: P3, b: P3, covers: readonly Cover[]): number | null {
  let first: number | null = null;
  for (const c of covers) {
    let [t0, t1] = [0, 1];
    for (const [from, to, lo, hi] of [[a.x, b.x, c.x - c.w / 2, c.x + c.w / 2], [a.y, b.y, 0, c.h], [a.z, b.z, c.z - c.d / 2, c.z + c.d / 2]]) {
      const d = to - from;
      if (Math.abs(d) < 1e-9) { if (from < lo || from > hi) { t0 = 2; break; } continue; }
      const [near, far] = d > 0 ? [(lo - from) / d, (hi - from) / d] : [(hi - from) / d, (lo - from) / d];
      t0 = Math.max(t0, near); t1 = Math.min(t1, far);
    }
    if (t0 <= t1 && (first === null || t0 < first)) first = t0;
  }
  return first;
}
/** Distancia de un punto al rayo y a qué altura del rayo queda; `dir` mide uno. */
export function offRay(from: P3, dir: P3, p: P3): { off: number; along: number } {
  const [x, y, z] = [p.x - from.x, p.y - from.y, p.z - from.z];
  const along = x * dir.x + y * dir.y + z * dir.z;
  return { along, off: Math.hypot(x - dir.x * along, y - dir.y * along, z - dir.z * along) };
}
/** Suelo bajo unos pies: el césped, o la mesa si ya se está por encima. */
export const groundAt = (x: number, z: number, y: number, covers: readonly Cover[]) => covers.reduce((top, c) => (Math.abs(x - c.x) < c.w / 2 + 0.12 && Math.abs(z - c.z) < c.d / 2 + 0.12 && y >= c.h - 0.12 ? Math.max(top, c.h) : top), 0);
/** Diez puntos por cada empapado y veinte por cada nivel superado. */
export const waterScore = (soaked: number, level: number) => soaked * 10 + (level - 1) * 20;
/** Cuántos salen en cada nivel, cuántos lanzan globos y lo bélico que está todo, de 0 a 1. */
export const kidsAt = (level: number) => Math.min(6, 1 + level);
export const throwersAt = (level: number) => (level < 3 ? 0 : Math.min(3, level - 2));
export const fury = (level: number) => Math.min(1, (level - 1) / 6);
/** Cómo suena el rifle: de pistola de feria a cañón. */
export const gunSound = (level: number) => (level < 3 ? "squirt" : level < 5 ? "jet" : "shot") as "squirt" | "jet" | "shot";
export const LEVEL_NAMES = ["Tarde de agua", "Se pone serio", "¡Globos!", "Entre el barro", "Fuego cruzado", "Lluvia de globos", "La gran batalla"] as const;
/** Daño de un globo según lo lejos que revienta. */
export const splashOf = (distance: number, most: number) => (distance >= WATER.balloon.radius ? 0 : Math.round(most * (1 - (distance / WATER.balloon.radius) * 0.6)));

const HALF = { x: 10.5, z: 9 };
const COVERS: readonly Cover[] = [
  { x: 0, z: 4.6, w: 2.4, d: 0.5, h: 0.68 }, { x: -4.8, z: 2.6, w: 2.2, d: 0.5, h: 0.68 }, { x: 4.8, z: 2.4, w: 2.2, d: 0.5, h: 0.68 },
  { x: 0, z: 0, w: 1.5, d: 1.5, h: 0.62 }, { x: -7.4, z: -1.6, w: 0.9, d: 0.9, h: 0.95 }, { x: 7.4, z: -1.2, w: 0.9, d: 0.9, h: 0.95 },
  { x: -3.6, z: -3.4, w: 2.4, d: 0.5, h: 0.68 }, { x: 3.4, z: -3.8, w: 2.4, d: 0.5, h: 0.68 }, { x: 0, z: -6.4, w: 2.4, d: 0.5, h: 0.68 },
  { x: -6.8, z: -6.2, w: 2, d: 0.5, h: 0.68 }, { x: 6.8, z: -6.4, w: 2, d: 0.5, h: 0.68 },
];
const TALK = {
  start: ["¡A las mesas! ¡Que no te pillen!", "¡El último seco invita a la merienda!"],
  hit: ["¡Ay, qué fría!", "¡Por la oreja no!", "¡Eso no vale! Bueno, sí."],
  out: ["¡Me rindo! ¡Estoy hecho una sopa!", "¡Hasta los calcetines!", "Voy a por la toalla…"],
  me: ["¡Le he dado! ¡Le he dado!", "¡Chorro sorpresa!", "¡Ja! ¡Mojado!"],
  war: ["¡Cúbranse! ¡Que viene otra!", "¡Más agua en este flanco!", "¡No retrocedan! ¡Bueno, un poquito!", "¡Me queda medio depósito!", "¡Díganle a mamá que llego tarde a cenar!"],
  bomb: ["¡Globo va!", "¡Al suelo, al suelo!", "¡Entrega especial!"],
} as const;

interface Kid {
  name: string; rig: RabbitRig; x: number; z: number; facing: number; wet: number; out: number;
  state: "run" | "hide" | "peek"; left: number; spot: { x: number; z: number }; cover: Cover | null; crouch: number; wait: number; hurt: number; side: number;
  bar: THREE.Group; fill: THREE.Mesh;
  /** Lanza globos, y lo que le falta para el siguiente. */
  bomber: boolean; bomb: number;
}
interface Bomb { x: number; y: number; z: number; vx: number; vy: number; vz: number; mine: boolean; mesh: THREE.Group; mark: THREE.Mesh | null; at: { x: number; z: number } }
interface Mess { x: number; z: number; r: number; full: number; mud: boolean; turn: number }
const MESS = 70;
interface Drop { x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number; soak: number; mine: boolean; size: number; head?: boolean }
const DROPS = 130;

export class WaterWar extends Arcade {
  readonly id = "water" as const;
  readonly keys = { KeyC: "cover", ControlLeft: "cover", KeyG: "balloon", KeyF: "balloon", KeyQ: "scope" };
  readonly padKeys = { y: "cover", lb: "balloon" } as const;
  private hero: HeroRig;
  private rifle: THREE.Group;
  private pos = { x: 0, y: 0, z: 7.4 };
  private rise = 0;
  private yaw = 0;
  private pitch = -0.08;
  private kick = 0;
  private wet = 0;
  private dryIn = 0;
  private scoped = false;
  private zoom = 0;
  private cool = 0;
  private charge = 0;
  private pace = 0;
  private level = 0;
  private low = false;
  /** Lo agachado que está, de 0 a 1. */
  private duck = 0;
  private balloons: number = WATER.balloon.max;
  private refill = 0;
  private bombs: Bomb[] = [];
  private bombMolds: THREE.Group[] = [];
  private marks: THREE.Mesh[] = [];
  /** Charcos y barro que se van quedando en el césped. */
  private mess: Mess[] = [];
  private messMesh: THREE.InstancedMesh;
  private messColor = new THREE.Color();
  private messAt = 0;
  private mud = 0;
  private jolt = 0;
  private rumble = 6;
  private rain: THREE.LineSegments;
  private gloom = 0;
  private lamp: THREE.HemisphereLight;
  private soaked = 0;
  private rest = 1.4;
  private kids: Kid[] = [];
  private drops: Drop[] = [];
  private dropMesh: THREE.InstancedMesh;
  private matrix = new THREE.Matrix4();
  private eye = new THREE.Vector3();
  private ahead = new THREE.Vector3();
  private shout = 0;

  constructor(host: ArcadeHost) {
    super(host, "#bfe3ee", [22, 52]);
    this.frame = { v: 50, h: 46 };
    const { builder: b } = host;
    this.bake((g) => {
      b.box(g, 0, -0.5, 0, 70, 1, 70, "#8fb35e");
      for (let i = 0; i < 40; i++) b.cylinder(g, rand(-11, 11), 0.004 + i * 0.0008, rand(-10, 10), rand(0.7, 2), 0.01, ["#9cc06a", "#84a855", "#a8c878"][i % 3]);
      // Cerco de troncos, banderines y el campamento de fondo.
      for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) { b.cylinder(g, s * (HALF.x + 0.5), 0.2, -7.5 + i * 3, 0.24, 2.8, "#8a6040").rotation.x = Math.PI / 2; b.cylinder(g, -9.2 + i * 3.68, 0.2, s * (HALF.z + 0.5), 0.24, 3.4, "#7a5638").rotation.z = Math.PI / 2; }
        for (let i = 0; i < 5; i++) { const x = -10 + i * 5; b.cylinder(g, x, 1.3, s * (HALF.z + 0.9), 0.07, 2.6, "#7a5638"); }
        for (let i = 0; i < 20; i++) { const f = b.taper(g, -9.5 + i, 2.32 - Math.sin(((i % 5) + 0.5) / 5 * Math.PI) * 0.3, s * (HALF.z + 0.9), 0.02, 0.17, 0.3, ["#e2543f", "#ffd766", "#5aa6d8", "#fffaf0"][i % 4], 3); f.scale.z *= 0.2; }
      }
      for (let i = 0; i < 34; i++) { const a = i * 0.185; const r = 15 + (i % 4) * 2.2; plantTree(b, g, Math.cos(a) * r * 1.1, 0, Math.sin(a) * r, 1.3 + (i % 3) * 0.35, i); }
      for (const [x, z, c, turn] of [[-8.5, -12.4, "#e2743d", 0.3], [0, -13, "#5f8f8a", 0], [8.5, -12.4, "#d9b23f", -0.3]] as const) {
        const tent = b.taper(g, x, 1.25, z, 2.3, 0.05, 2.5, c, 4); tent.rotation.y = Math.PI / 4 + turn; const door = b.taper(g, x, 0.7, z + 1.35, 0.62, 0.03, 1.4, "#4a3324", 3); door.scale.z *= 0.35;
      }
      // Mesas volcadas, la mesa del centro y barriles de agua.
      COVERS.forEach((c, i) => {
        if (i === 3) { b.soft(g, c.x, c.h - 0.05, c.z, c.w, 0.1, c.d, "#a9744a", 0.03); for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cylinder(g, sx * 0.58, 0.28, sz * 0.58, 0.06, 0.56, "#7a5638"); b.box(g, 0, 0.29, 0, 1.3, 0.5, 1.3, "#fff3dc"); for (let k = 0; k < 4; k++) b.box(g, -0.49 + k * 0.33, 0.3, 0, 0.14, 0.51, 1.31, "#d9604a"); b.cylinder(g, 0.2, 0.7, 0.2, 0.14, 0.18, "#5aa6d8"); return; }
        if (c.h > 0.9) { b.cylinder(g, c.x, c.h / 2, c.z, 0.46, c.h, "#9a6a42"); for (const y of [0.16, 0.5, 0.82]) b.hoop(g, c.x, y, c.z, 0.47, 0.025, "#6d7378").rotation.x = Math.PI / 2; b.cylinder(g, c.x, c.h + 0.005, c.z, 0.4, 0.02, "#6fc0dc"); return; }
        b.soft(g, c.x, c.h / 2, c.z, c.w, c.h, 0.12, ["#b98350", "#a9744a"][i % 2], 0.03);
        for (const y of [0.22, 0.45]) b.box(g, c.x, y, c.z + 0.065, c.w * 0.96, 0.025, 0.01, "#7f5534", false);
        for (const s of [-1, 1]) b.box(g, c.x + s * c.w * 0.38, 0.34, c.z - 0.22, 0.09, 0.09, 0.4, "#7a5638");
      });
    });
    this.hero = createHero(host.mobile, host.heroId);
    this.keep(this.hero);
    this.hero.gear(false);
    this.hero.marker.visible = false;
    this.stand = this.hero.root.scale.y;
    this.scene.add(this.hero.root);
    this.rifle = this.bake((g) => this.gun(g, true), this.hero.body);
    this.rifle.position.set(-0.13, 0.42, 0.36);
    this.rifle.scale.setScalar(1.15);
    const geometry = this.keep(new THREE.SphereGeometry(1, 8, 6));
    this.dropMesh = new THREE.InstancedMesh(geometry, this.keep(new THREE.MeshLambertMaterial({ color: "#6cc7ec", emissive: "#2a7da6", emissiveIntensity: 0.45 })), DROPS);
    this.dropMesh.frustumCulled = false;
    this.dropMesh.count = 0;
    this.scene.add(this.dropMesh);
    // Charcos: todos en una malla, cada uno a su altura para que no parpadeen.
    this.messMesh = new THREE.InstancedMesh(this.keep(new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.86, depthWrite: false })), MESS);
    this.messMesh.frustumCulled = false;
    this.messMesh.count = 0;
    this.messMesh.renderOrder = 1;
    this.scene.add(this.messMesh);
    for (const color of ["#e2543f", "#3f8fd0"]) {
      const mold = this.bake((g) => { b.sphere(g, 0, 0, 0, 0.17, color, 1.15); b.taper(g, 0, 0.21, 0, 0.02, 0.05, 0.06, color, 8); b.sphere(g, -0.06, 0.07, 0.11, 0.035, "#ffffff"); });
      this.scene.remove(mold);
      this.bombMolds.push(mold);
    }
    for (let i = 0; i < 4; i++) {
      const mark = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.86, 1, 36).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshBasicMaterial({ color: "#ff4a3d", transparent: true, opacity: 0.85, depthWrite: false })));
      mark.visible = false; mark.renderOrder = 2;
      this.scene.add(mark);
      this.marks.push(mark);
    }
    const streaks = new Float32Array(Array.from({ length: 260 }, () => { const [x, y, z] = [rand(-11, 11), rand(0, 9), rand(-11, 11)]; return [x, y, z, x + 0.03, y - 0.42, z]; }).flat());
    const falling = this.keep(new THREE.BufferGeometry());
    falling.setAttribute("position", new THREE.BufferAttribute(streaks, 3));
    this.rain = new THREE.LineSegments(falling, this.keep(new THREE.LineBasicMaterial({ color: "#cfe6f2", transparent: true, opacity: 0, depthWrite: false })));
    this.rain.frustumCulled = false;
    this.scene.add(this.rain);
    this.lamp = this.scene.children.find((o) => o instanceof THREE.HemisphereLight) as THREE.HemisphereLight;
    this.hint = "Apunta: el rifle dispara solo.";
    this.look();
  }

  /** El rifle de verdad (de agua) lleva depósito y mira; las pistolas, solo ganas. */
  private gun(g: THREE.Group, big: boolean) {
    const { builder: b } = this.host;
    if (big) {
      b.soft(g, 0, 0, 0.1, 0.1, 0.13, 0.52, "#2f8fcb", 0.03); b.cylinder(g, 0, 0.02, 0.5, 0.032, 0.34, "#ffd24a").rotation.x = Math.PI / 2; b.cylinder(g, 0, 0.02, 0.68, 0.045, 0.05, "#e2543f").rotation.x = Math.PI / 2;
      b.sphere(g, 0, 0.13, -0.02, 0.095, "#a9e2f4", 0.9).scale.z *= 1.7; b.cylinder(g, 0, 0.17, 0.24, 0.03, 0.2, "#3a3a44").rotation.x = Math.PI / 2; b.cylinder(g, 0, 0.17, 0.345, 0.038, 0.02, "#8fe0ff").rotation.x = Math.PI / 2;
      b.box(g, 0, -0.1, 0.0, 0.05, 0.13, 0.07, "#e2543f"); b.soft(g, 0, -0.075, 0.36, 0.07, 0.06, 0.16, "#e2543f", 0.02); b.soft(g, 0, -0.02, -0.22, 0.07, 0.12, 0.16, "#ffd24a", 0.02);
    } else {
      b.soft(g, 0, 0, 0.06, 0.07, 0.09, 0.22, "#7bc142", 0.02); b.cylinder(g, 0, 0.01, 0.2, 0.022, 0.1, "#ffd24a").rotation.x = Math.PI / 2; b.sphere(g, 0, 0.075, 0.02, 0.055, "#a9e2f4"); b.box(g, 0, -0.07, 0, 0.04, 0.1, 0.05, "#e2743d");
    }
  }

  private spawn(count: number) {
    for (const kid of this.kids) { this.scene.remove(kid.rig.root, kid.bar); }
    this.kids = Array.from({ length: count }, (_, i): Kid => {
      const { name, look } = WATER_KIDS[i % WATER_KIDS.length];
      const rig = createRabbit(this.host.mobile, { look });
      this.keep(rig);
      rig.root.scale.setScalar(0.86);
      const gun = this.bake((g) => this.gun(g, false), rig.body);
      gun.position.set(0.17, 0.4, 0.32);
      const bar = new THREE.Group();
      const plate = (color: string, w: number, h: number, z: number) => { const m = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(w, h)), this.keep(new THREE.MeshBasicMaterial({ color, fog: false }))); m.position.z = z; bar.add(m); return m; };
      plate("#4a3729", 0.76, 0.13, 0);
      const fill = plate("#59bdea", 0.7, 0.08, 0.005);
      const x = (i - (count - 1) / 2) * 3.4;
      this.scene.add(rig.root, bar);
      const lead = i < throwersAt(this.level);
      return { bomber: lead, bomb: 3 + i * 2.2, name, rig, x, z: -8, facing: 0, wet: 0, out: 0, state: "run", left: 0, spot: { x, z: -8 }, cover: null, crouch: 0, wait: 0.6 + i * 0.3, hurt: 0, side: 1, bar, fill };
    });
    for (const kid of this.kids) this.move(kid);
  }
  /** Busca otra mesa tras la que esconderse, del lado contrario al jugador. */
  private move(kid: Kid) {
    const taken = new Set(this.kids.filter((k) => k !== kid && !k.out).map((k) => k.cover));
    const near = (c: Cover) => Math.hypot(c.x - this.pos.x, c.z - this.pos.z);
    const free = COVERS.filter((c) => c !== kid.cover && !taken.has(c) && near(c) > 2.4 && near(c) < 12), { bold } = this;
    // Normalmente, la mesa de al lado; si nadie se mueve, cada vez más cerca y desde donde haya tiro limpio.
    const cost = (c: Cover) => Math.hypot(c.x - kid.x, c.z - kid.z) * (1 - bold) + bold * (near(c) + (blockedAt({ x: c.x, y: 0.72, z: c.z }, { x: this.pos.x, y: this.pos.y + 0.5, z: this.pos.z }, COVERS.filter((o) => o !== c)) === null ? 0 : 6));
    const cover = free.length ? pick([...free].sort((p, q) => cost(p) - cost(q)).slice(0, bold > 0.5 ? 2 : 3)) : kid.cover ?? COVERS[8];
    kid.cover = cover;
    const [dx, dz] = [cover.x - this.pos.x, cover.z - this.pos.z];
    const long = Math.hypot(dx, dz) || 1;
    kid.spot = { x: clamp(cover.x + (dx / long) * (cover.w / 2 * 0.35 + 0.25), -HALF.x + 0.3, HALF.x - 0.3), z: clamp(cover.z + Math.sign(dz || -1) * (cover.d / 2 + 0.42), -HALF.z + 0.3, HALF.z - 0.3) };
    kid.state = "run";
    kid.left = 5;
  }

  protected aim() { return { x: 0.5, y: 0.5 }; }
  protected meter(): ActivityHud["meter"] { return this.scoped ? { value: this.charge / WATER.scope.wait, from: 0, to: 0, label: "Presión" } : { value: this.wet / 100, from: 0, to: 0, label: `Mojado: ${Math.round(this.wet)} %` }; }
  protected stats() { return [{ label: "Nivel", value: String(Math.max(1, this.level)) }, { label: "Secos", value: String(this.kids.filter((k) => !k.out).length) }, { label: "Empapados", value: String(this.soaked) }]; }
  hud(): ActivityHud {
    const base = super.hud();
    if (this.over) return { ...base, dual: false, wet: this.wet / 100, mud: this.mud };
    return {
      ...base, view: this.scoped ? "scope" : base.view, dual: true, wet: this.wet / 100, mud: this.mud,
      pad: [
        { id: "scope", icon: "scope", label: this.scoped ? "Quitar la mira" : "Usar la mira", at: "n", on: this.scoped, key: "Q" },
        { id: "cover", icon: "cover", label: this.low ? "Levantarse" : "Cubrirse", at: "w", on: this.low, key: "C" },
        { id: "balloon", icon: "balloon", label: "Lanzar un globo", at: "e", count: this.balloons, rest: this.balloons ? 0 : this.refill / WATER.balloon.back, key: "F" },
        { id: "jump", icon: "jump", label: "Saltar", at: "s", key: "␣" },
      ],
    };
  }
  choose(id: string) {
    if (this.over) return;
    if (id === "jump") { this.jump(); return; }
    if (id === "cover") { this.low = !this.low; this.host.nature("flutter", 0.35); return; }
    if (id === "balloon") { this.lob(); return; }
    if (id !== "scope") return;
    this.scoped = !this.scoped;
    this.charge = 0;
    this.host.sfx("click", 0.5);
  }
  /** Saltar es solo del botón o la tecla: arrastrar la vista no salta. */
  private jump() {
    if (this.pos.y > groundAt(this.pos.x, this.pos.z, this.pos.y, COVERS) + 0.02) return;
    this.low = false;
    this.rise = WATER.jump;
    this.host.nature("flutter", 0.4);
  }

  protected play(dt: number) {
    if (!this.over) {
      this.steer(dt);
      if (Math.hypot(this.pos.x - this.camp.x, this.pos.z - this.camp.z) > 1.6) { this.camp = { x: this.pos.x, z: this.pos.z }; this.camped = 0; } else if (this.rest <= 0) this.camped += dt;
      if (this.balloons < WATER.balloon.max && (this.refill -= dt) <= 0) { this.balloons++; this.refill = WATER.balloon.back; }
      if (this.rest > 0) { if ((this.rest -= dt) <= 0) this.nextLevel(); }
      else this.shoot(dt);
      this.dryIn = Math.max(0, this.dryIn - dt);
      if (this.dryIn === 0) this.wet = Math.max(0, this.wet - WATER.dry.rate * (1 - this.bold) * dt);
    }
    this.shout = Math.max(0, this.shout - dt);
    for (const kid of this.kids) this.think(kid, dt);
    this.fly(dt);
    this.flyBombs(dt);
    this.ambience(dt);
    this.look(dt);
  }
  private nextLevel() {
    this.level += 1;
    this.spawn(kidsAt(this.level));
    this.note(`Nivel ${this.level}: ${LEVEL_NAMES[Math.min(this.level, LEVEL_NAMES.length) - 1]}`, true, 2);
    if (this.level < 4) this.host.bell(); else this.host.fx?.("alarm", 0.8);
    if (this.level === 1) this.tell(this.kids[0].name, pick(TALK.start));
    else if (this.level >= 4) this.tell(this.kids[0].name, pick(TALK.war));
  }
  /** Para las pruebas: empieza en un nivel concreto. */
  setLevel(level: number) { this.level = level - 1; this.rest = 0; this.nextLevel(); this.gloom = fury(level); for (let i = 0; i < level * 9; i++) this.puddle(rand(-9, 9), rand(-8, 8), rand(0.4, 1.1)); }

  // ---------------------------------------------------------------- globos
  private lob() {
    if (this.balloons <= 0) { this.host.sfx("thud", 0.3); return; }
    if (this.rest > 0 && this.level === 0) return;
    if (this.balloons === WATER.balloon.max) this.refill = WATER.balloon.back;
    this.balloons--;
    // Hacia donde se mira: cuanto más arriba, más lejos.
    const reach = clamp(6.5 + this.pitch * 9, 2.5, 13);
    const to = { x: this.pos.x - Math.sin(this.yaw) * reach, z: this.pos.z - Math.cos(this.yaw) * reach };
    this.toss({ x: this.pos.x, y: this.pos.y + 0.9, z: this.pos.z }, to, true);
    this.host.nature("flutter", 0.5);
  }
  private hurl(kid: Kid) {
    const { x: mx, y: my } = this.input.move;
    const [sin, cos] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    // Tira adonde vas, con algo de mala puntería.
    const to = { x: this.pos.x + (mx * cos - my * sin) * 1.6 + rand(-1, 1), z: this.pos.z + (-mx * sin - my * cos) * 1.6 + rand(-1, 1) };
    this.toss({ x: kid.x, y: 1, z: kid.z }, to, false);
    this.host.fx?.("whistle", 0.8);
    if (Math.random() < 0.5) this.tell(kid.name, pick(TALK.bomb));
  }
  private toss(from: P3, to: { x: number; z: number }, mine: boolean) {
    const at = { x: clamp(to.x, -HALF.x, HALF.x), z: clamp(to.z, -HALF.z, HALF.z) };
    const time = 0.75 + Math.hypot(at.x - from.x, at.z - from.z) * 0.055;
    const mesh = this.bombMolds[mine ? 1 : 0].clone();
    this.scene.add(mesh);
    const mark = mine ? null : this.marks.find((m) => !m.visible) ?? null;
    if (mark) { mark.visible = true; mark.position.set(at.x, 0.13, at.z); }
    this.bombs.push({ ...from, vx: (at.x - from.x) / time, vz: (at.z - from.z) / time, vy: (0.1 - from.y + 0.5 * WATER.balloon.gravity * time * time) / time, mine, mesh, mark, at });
  }
  private flyBombs(dt: number) {
    this.bombs = this.bombs.filter((bomb) => {
      const from = { x: bomb.x, y: bomb.y, z: bomb.z };
      bomb.vy -= WATER.balloon.gravity * dt;
      bomb.x += bomb.vx * dt; bomb.y += bomb.vy * dt; bomb.z += bomb.vz * dt;
      bomb.mesh.position.set(bomb.x, bomb.y, bomb.z);
      bomb.mesh.rotation.set(this.time * 7, 0, this.time * 4);
      if (bomb.mark) bomb.mark.scale.setScalar(WATER.balloon.radius * (0.86 + Math.sin(this.time * 16) * 0.1));
      const near = bomb.mine && this.kids.some((k) => !k.out && Math.hypot(k.x - bomb.x, k.z - bomb.z) < 0.5 && bomb.y < 1.1);
      if (bomb.y > 0.1 && !near && blockedAt(from, bomb, COVERS) === null) return true;
      this.scene.remove(bomb.mesh);
      if (bomb.mark) bomb.mark.visible = false;
      this.explode(bomb);
      return false;
    });
  }
  private explode({ x, y, z, mine }: Bomb) {
    this.burst(x, Math.max(0.2, y), z, ["#8fd8f4", "#c9f0fb", "#5fb6dc", ...(fury(this.level) > 0.3 ? ["#7a5a3a"] : [])], 26, 4.2, 0.09, 8);
    this.puddle(x, z, 1.3);
    const far = Math.hypot(x - this.pos.x, z - this.pos.z);
    this.host.sfx("splash", 0.7);
    this.host.fx?.(this.level < 4 ? "blast" : "boom", clamp(1.1 - far * 0.07, 0.25, 1));
    if (mine) { for (const kid of this.kids) if (!kid.out) { const wet = splashOf(Math.hypot(kid.x - x, kid.z - z), WATER.balloon.soak); if (wet) this.soak(kid, wet); } return; }
    if (this.over) return;
    this.jolt = Math.max(this.jolt, clamp(1.1 - far * 0.16, 0, 1));
    const wet = splashOf(far, WATER.balloon.hurt);
    // Detrás de una mesa, el chapuzón llega a la mitad.
    const saved = blockedAt({ x, y: 0.4, z }, { x: this.pos.x, y: this.pos.y + 0.4, z: this.pos.z }, COVERS) !== null;
    if (far < 3.4) this.mud = Math.min(1, this.mud + (0.2 + fury(this.level) * 0.35) * (saved ? 0.4 : 1));
    if (!wet || this.pos.y > 0.55) return;
    this.wet = Math.min(100, this.wet + (saved ? wet / 2 : wet));
    this.dryIn = WATER.dry.after;
    this.host.buzz([30, 30, 50]);
    if (this.wet >= 100) this.end();
  }

  // ---------------------------------------------------------------- ambiente
  /** Un charco; en los niveles altos, barro. El más viejo deja sitio. */
  private puddle(x: number, z: number, r: number) {
    if (Math.abs(x) > HALF.x + 0.4 || Math.abs(z) > HALF.z + 0.4) return;
    const close = this.mess.find((m) => Math.hypot(m.x - x, m.z - z) < m.full * 0.7);
    if (close) { close.full = Math.min(1.9, close.full + r * 0.18); if (Math.random() < fury(this.level)) close.mud = true; return; }
    const next: Mess = { x, z, r: 0.05, full: r, mud: Math.random() < fury(this.level) * 1.1, turn: rand(0, 6) };
    if (this.mess.length < MESS) this.mess.push(next); else this.mess[this.messAt++ % MESS] = next;
  }
  /** Nubes, lluvia, truenos lejanos y temblor: suben con el nivel. */
  private ambience(dt: number) {
    const heat = fury(this.level);
    this.gloom += (heat - this.gloom) * Math.min(1, dt * 0.5);
    this.jolt = Math.max(0, this.jolt - dt * 2.2);
    this.mud = Math.max(0, this.mud - dt * (this.over ? 0.3 : 0.075));
    const sky = this.scene.background as THREE.Color;
    sky.set("#bfe3ee").lerp(this.messColor.set("#8b7f86"), this.gloom);
    const fog = this.scene.fog as THREE.Fog;
    fog.color.copy(sky);
    fog.near = 22 - this.gloom * 13; fog.far = 52 - this.gloom * 20;
    this.lamp.intensity = 1.9 - this.gloom * 0.75;
    (this.rain.material as THREE.LineBasicMaterial).opacity = clamp((this.gloom - 0.45) * 1.1, 0, 0.55);
    this.rain.visible = this.gloom > 0.46;
    this.rain.position.set(this.pos.x, -((this.time * 13) % 3), this.pos.z);
    if (!this.over && this.level > 3 && (this.rumble -= dt) <= 0) { this.rumble = rand(2.4, 6.5) - heat * 1.6; this.host.fx?.("far", rand(0.5, 1)); this.jolt = Math.max(this.jolt, 0.16); }
    this.mess.forEach((m, i) => {
      m.r += (m.full - m.r) * Math.min(1, dt * 5);
      this.matrix.makeRotationY(m.turn).scale(new THREE.Vector3(m.r, 1, m.r * 0.78)).setPosition(m.x, 0.05 + i * 0.001, m.z);
      this.messMesh.setMatrixAt(i, this.matrix);
      this.messMesh.setColorAt(i, this.messColor.set(m.mud ? (i % 2 ? "#7a5a3c" : "#6a4c32") : (i % 2 ? "#8cc6d6" : "#a3d3df")));
    });
    this.messMesh.count = this.mess.length;
    this.messMesh.instanceMatrix.needsUpdate = true;
    if (this.messMesh.instanceColor) this.messMesh.instanceColor.needsUpdate = true;
  }

  private steer(dt: number) {
    const { input, pos } = this;
    // Con alguien en el punto de mira la vista va más despacio: ayuda a no pasarse.
    const slow = (this.scoped ? 0.3 : 1) * (this.target() ? 0.62 : 1);
    this.yaw -= (input.drag.x * 2.9 + input.look.x * dt * 2.6) * slow;
    this.pitch = clamp(this.pitch - (input.drag.y * 2.1 + input.look.y * dt * 1.7) * slow, -0.75, 0.6);
    this.kick *= Math.max(0, 1 - dt * 5);
    const { x: mx, y: my } = input.move;
    const long = Math.max(1, Math.hypot(mx, my));
    this.duck += ((this.low ? 1 : 0) - this.duck) * Math.min(1, dt * 11);
    const speed = (this.scoped ? WATER.scopedSpeed : WATER.speed) * (this.low ? WATER.crouch.speed : 1) / long;
    const [sin, cos] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const [vx, vz] = [(mx * cos - my * sin) * speed, (-mx * sin - my * cos) * speed];
    this.pace += (Math.hypot(vx, vz) - this.pace) * Math.min(1, dt * 10);
    const solid = (x: number, z: number) => Math.abs(x) > HALF.x || Math.abs(z) > HALF.z || COVERS.some((c) => pos.y < c.h - 0.12 && Math.abs(x - c.x) < c.w / 2 + 0.24 && Math.abs(z - c.z) < c.d / 2 + 0.24);
    if (!solid(pos.x + vx * dt, pos.z)) pos.x += vx * dt;
    if (!solid(pos.x, pos.z + vz * dt)) pos.z += vz * dt;
    if (input.pressed && !input.at) this.jump();
    this.rise -= WATER.gravity * dt;
    pos.y += this.rise * dt;
    const floor = groundAt(pos.x, pos.z, pos.y - Math.min(0, this.rise * dt), COVERS);
    if (pos.y <= floor) { pos.y = floor; this.rise = Math.max(0, this.rise); }
  }

  /** Cámara: sobre el hombro, o en la mira. */
  private look(dt = 1) {
    this.zoom += ((this.scoped && !this.over ? 1 : 0) - this.zoom) * Math.min(1, dt * 12);
    const { pos, yaw } = this;
    const pitch = this.pitch + this.kick;
    this.ahead.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    const [rx, rz] = [Math.cos(yaw), -Math.sin(yaw)];
    const back = 1 - this.zoom;
    this.eye.set(pos.x - this.ahead.x * 3.1 * back + rx * 0.95 * back, pos.y + 0.86 - this.duck * 0.36 + 0.5 * back - this.ahead.y * 2.4 * back, pos.z - this.ahead.z * 3.1 * back + rz * 0.95 * back);
    this.eye.y = Math.max(0.22, this.eye.y);
    if (this.jolt > 0) { this.eye.x += rand(-1, 1) * this.jolt * 0.12; this.eye.y += rand(-1, 1) * this.jolt * 0.1; }
    this.camera.position.copy(this.eye);
    this.camera.lookAt(this.eye.x + this.ahead.x, this.eye.y + this.ahead.y, this.eye.z + this.ahead.z);
    const v = 50 - this.zoom * 34;
    if (Math.abs(v - this.frame.v) > 0.05) { this.frame = { v, h: 46 - this.zoom * 32 }; this.resize(this.camera.aspect); }
    // Se camina medio de lado, con el rifle siempre al frente.
    const { hero } = this;
    const twist = this.over ? 0 : -0.75;
    hero.root.visible = this.zoom < 0.6;
    hero.root.position.set(pos.x, pos.y, pos.z);
    hero.root.rotation.y = yaw + Math.PI + twist;
    hero.root.scale.y = this.stand * (1 - this.duck * 0.4);
    hero.animate({ speed: Math.min(1, this.pace / 3.6), pace: this.pace, spraying: false, heat: false, cheer: false, blocked: false, dancing: false } as Parameters<HeroRig["animate"]>[0], this.time, dt);
    this.rifle.visible = !this.over;
    if (this.over) return;
    hero.arm.rotation.set(-1.42 - pitch * 0.7, 0, -0.62);
    hero.armL.rotation.set(-1.36 - pitch * 0.7, 0, -0.06);
    this.rifle.rotation.set(-pitch - this.kick, -twist, 0, "YXZ");
  }

  /** Quién está en el punto de mira y al descubierto. */
  private target(): { kid: Kid; head: boolean } | null {
    const range = this.scoped ? WATER.scope.range : WATER.burst.range;
    let best: { kid: Kid; head: boolean; along: number } | null = null;
    for (const kid of this.kids) {
      if (kid.out) continue;
      const tall = 1 - kid.crouch * 0.42;
      for (const [y, r, head] of [[0.72, this.scoped ? 0.24 : 0.42, true], [0.36, this.scoped ? 0.26 : 0.46, false]] as const) {
        const p = { x: kid.x, y: y * tall, z: kid.z };
        const { off, along } = offRay(this.eye, this.ahead, p);
        if (off > r || along < 0.5 || Math.hypot(kid.x - this.pos.x, kid.z - this.pos.z) > range || best && along >= best.along) continue;
        if (blockedAt(this.muzzle(), p, COVERS) !== null) continue;
        best = { kid, head, along };
      }
    }
    return best;
  }
  /** Segundos sin apenas moverse del sitio: quien acampa acaba rodeado. */
  private camped = 0;
  private camp = { x: 0, z: 7.4 };
  private get bold() { return clamp((this.camped - 7) / 14, 0, 1); }
  private stand = 1;
  private muzzle(): P3 { return { x: this.pos.x + this.ahead.x * 0.5, y: this.pos.y + 0.52 - this.duck * 0.2 + this.ahead.y * 0.5 + (this.scoped ? 0.2 : 0), z: this.pos.z + this.ahead.z * 0.5 }; }

  private shoot(dt: number) {
    this.cool = Math.max(0, this.cool - dt);
    const aimed = this.target();
    this.hint = this.scoped ? aimed ? "Quieto… la presión sube." : "Busca a alguien con la mira." : this.level === 1 && this.soaked === 0 ? "Apunta: el rifle dispara solo." : null;
    if (this.scoped) {
      this.charge = aimed && this.cool === 0 ? this.charge + dt : Math.max(0, this.charge - dt * 2);
      if (!aimed || this.charge < WATER.scope.wait) return;
      this.charge = 0;
      this.cool = WATER.scope.rest;
      this.fire(aimed, WATER.scope.speed, aimed.head ? WATER.scope.head : WATER.scope.soak, 0, 0.085);
      this.kick = WATER.scope.kick;
      if (this.level < 4) this.host.sfx("splash", 0.9); else this.host.fx?.("heavy", 0.9);
      this.host.buzz(26);
      return;
    }
    if (!aimed || this.cool > 0) return;
    this.cool = WATER.burst.every;
    this.fire(aimed, WATER.burst.speed, WATER.burst.soak, 0.05, 0.05);
    this.kick = Math.min(0.012, this.kick + 0.004);
    const sound = gunSound(this.level);
    // Las ráfagas suenan una de cada dos: así se oyen los golpes y no un zumbido.
    if ((this.beat = !this.beat)) this.host.fx?.(sound, sound === "shot" ? 0.62 : 0.8);
    if (sound === "shot" && Math.random() < 0.3) { const m = this.muzzle(); this.burst(m.x, m.y, m.z, ["#ffffff", "#c9f0fb"], 2, 1.4, 0.04, 3); }
  }
  private beat = false;
  private fire({ kid, head }: { kid: Kid; head: boolean }, speed: number, soak: number, spread: number, size: number) {
    this.throw(this.muzzle(), { x: kid.x, y: (head ? 0.72 : 0.4) * (1 - kid.crouch * 0.42), z: kid.z }, speed, soak, spread, size, true, head);
  }
  private throw(from: P3, to: P3, speed: number, soak: number, spread: number, size: number, mine: boolean, head = false) {
    if (this.drops.length >= DROPS) this.drops.shift();
    const long = Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z) || 1;
    const wide = () => rand(-spread, spread) * speed;
    // Se apunta algo por encima para que la caída lo deje en el blanco.
    this.drops.push({ ...from, vx: ((to.x - from.x) / long) * speed + wide(), vy: ((to.y - from.y) / long) * speed + 2.2 * (long / speed) + wide(), vz: ((to.z - from.z) / long) * speed + wide(), life: (long + 3) / speed, soak, mine, size, head });
  }

  private think(kid: Kid, dt: number) {
    const { rig } = kid;
    kid.hurt = Math.max(0, kid.hurt - dt);
    const [px, pz] = [this.pos.x - kid.x, this.pos.z - kid.z];
    let walk = 0;
    if (kid.out) {
      kid.out += dt;
      kid.crouch = 0;
      if (kid.out > 2.2) { kid.z -= dt * 2.4; walk = 2.4; kid.facing = Math.PI; }
      rig.root.visible = kid.out < 5;
    } else if (this.over) kid.crouch = 0;
    else {
      kid.left -= dt;
      kid.wait -= dt;
      kid.bomb -= dt;
      if (kid.state === "run") {
        const [dx, dz] = [kid.spot.x - kid.x, kid.spot.z - kid.z];
        const far = Math.hypot(dx, dz);
        const speed = Math.min(3.6, 2.5 + this.level * 0.14);
        kid.crouch = Math.max(0, kid.crouch - dt * 5);
        if (far < 0.15 || kid.left <= 0) { kid.state = "hide"; kid.left = rand(0.5, 1.2); }
        else {
          // Rodea las mesas: si la de delante estorba, resbala por su costado.
          const free = (x: number, z: number) => !COVERS.some((c) => Math.abs(x - c.x) < c.w / 2 + 0.2 && Math.abs(z - c.z) < c.d / 2 + 0.2);
          const step = Math.min(far, speed * dt);
          const [ux, uz] = [dx / far, dz / far];
          if (free(kid.x + ux * step, kid.z + uz * step)) { kid.x += ux * step; kid.z += uz * step; }
          else {
            const slide = Math.abs(ux) < 0.25 ? kid.side : Math.sign(ux);
            if (free(kid.x + slide * step, kid.z)) kid.x += slide * step; else if (free(kid.x, kid.z + Math.sign(uz) * step)) kid.z += Math.sign(uz) * step; else { kid.side *= -1; kid.z -= Math.sign(uz) * step; }
          }
          walk = speed;
          kid.facing = Math.atan2(dx, dz);
        }
        if (Math.hypot(px, pz) < 6) this.squirt(kid);
      } else {
        const up = kid.state === "peek";
        kid.crouch = clamp(kid.crouch + (up ? -dt : dt) * 5, 0, 1);
        kid.facing = Math.atan2(px, pz);
        if (up && kid.crouch < 0.2) this.squirt(kid);
        if (kid.left <= 0) {
          if (up && Math.random() < 0.45 || Math.hypot(px, pz) < 2.4) this.move(kid);
          else { kid.state = up ? "hide" : "peek"; kid.left = up ? rand(0.8, 1.9) : rand(1.1, 2); }
        }
      }
    }
    const cheer = kid.out > 0 && kid.out < 2.2 || this.over && this.wet >= 100;
    animateRabbit(rig, "walk", kid.hurt > 0.25, walk, this.time + kid.x, dt, cheer ? "cheer" : kid.hurt > 0 ? "heat" : undefined);
    if (!cheer && !kid.out) rig.armR.rotation.set(-1.5, 0, -0.1);
    rig.root.position.set(kid.x, 0, kid.z);
    rig.root.rotation.y = kid.facing;
    rig.root.scale.set(0.86, 0.86 * (1 - kid.crouch * 0.42), 0.86);
    kid.bar.visible = !kid.out && kid.wet > 0;
    kid.bar.position.set(kid.x, 1.24 * (1 - kid.crouch * 0.3), kid.z);
    kid.bar.quaternion.copy(this.camera.quaternion);
    kid.fill.scale.x = Math.max(0.001, kid.wet / 100);
    kid.fill.position.x = -0.35 * (1 - kid.wet / 100);
  }
  private squirt(kid: Kid) {
    if (this.level > 0 && kid.bomber && kid.bomb <= 0 && this.rest <= 0) { kid.bomb = rand(5, 8) - Math.min(2.5, this.level * 0.3); this.hurl(kid); return; }
    if (kid.wait > 0 || this.rest > 0 || Math.hypot(this.pos.x - kid.x, this.pos.z - kid.z) > WATER.kid.range) return;
    kid.wait = WATER.kid.every * rand(0.8, 1.6) * Math.max(0.72, 1 - this.level * 0.035);
    if (this.level > 2 && Math.random() < 0.5) this.host.fx?.(gunSound(this.level), 0.22);
    const lead = rand(0, 0.35);
    const [sin, cos] = [Math.sin(this.yaw), Math.cos(this.yaw)];
    const { x: mx, y: my } = this.input.move;
    this.throw({ x: kid.x + Math.sin(kid.facing) * 0.4, y: 0.78, z: kid.z + Math.cos(kid.facing) * 0.4 }, { x: this.pos.x + (mx * cos - my * sin) * lead * 2.4, y: this.pos.y + 0.5, z: this.pos.z + (-mx * sin - my * cos) * lead * 2.4 }, WATER.kid.speed, WATER.kid.soak, 0.045, 0.06, false);
  }

  private fly(dt: number) {
    this.drops = this.drops.filter((d) => {
      const from = { x: d.x, y: d.y, z: d.z };
      d.vy -= 4.4 * dt;
      d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt;
      d.life -= dt;
      const splash = (n: number) => this.burst(d.x, Math.max(0.05, d.y), d.z, ["#8fd8f4", "#c9f0fb", "#5fb6dc"], n, 1.5, 0.04, 7);
      const wall = blockedAt(from, d, COVERS);
      // Quien esté en el camino antes que la mesa se moja.
      const passes = (x: number, y: number, z: number, r: number, tall: number) => {
        const [vx, vz] = [d.x - from.x, d.z - from.z];
        const t = clamp(((x - from.x) * vx + (z - from.z) * vz) / (vx * vx + vz * vz || 1), 0, 1);
        const h = from.y + (d.y - from.y) * t;
        return (wall === null || t <= wall) && Math.hypot(from.x + vx * t - x, from.z + vz * t - z) < r && h > y - 0.05 && h < y + tall;
      };
      if (d.mine) {
        const kid = this.kids.find((k) => !k.out && passes(k.x, 0, k.z, 0.34, 1.05 * (1 - k.crouch * 0.42)));
        if (kid) { this.soak(kid, d.soak); splash(d.soak > 20 ? 22 : 3); return false; }
      } else if (!this.over && passes(this.pos.x, this.pos.y, this.pos.z, 0.3, 1 - this.duck * (1 - WATER.crouch.tall))) {
        this.wet = Math.min(100, this.wet + d.soak);
        this.dryIn = WATER.dry.after;
        splash(4);
        this.host.nature("plop", 0.6);
        this.host.buzz(10);
        // Con el suelo hecho barro, cada chorro salpica la cara.
        this.mud = Math.min(1, this.mud + fury(this.level) * 0.05);
        if (this.shout === 0 && Math.random() < 0.3) { this.shout = 5; const kid = this.kids.find((k) => !k.out); if (kid) this.tell(kid.name, pick(this.level > 3 ? TALK.war : TALK.me)); }
        if (this.wet >= 100) this.end();
        return false;
      }
      if (wall !== null || d.y <= 0) { splash(2); if (d.y <= 0 && Math.random() < 0.3) this.puddle(d.x, d.z, rand(0.16, 0.34)); return false; }
      return d.life > 0;
    });
    this.drops.forEach((d, i) => { this.matrix.makeScale(d.size, d.size, d.size).setPosition(d.x, d.y, d.z); this.dropMesh.setMatrixAt(i, this.matrix); });
    this.dropMesh.count = this.drops.length;
    this.dropMesh.instanceMatrix.needsUpdate = true;
  }
  private soak(kid: Kid, amount: number) {
    kid.wet = Math.min(100, kid.wet + amount);
    kid.hurt = 0.4;
    if (kid.wet < 100) {
      if (this.shout === 0 && Math.random() < 0.25) { this.shout = 4.5; this.tell(kid.name, pick(TALK.hit)); }
      if (kid.state === "peek" && Math.random() < 0.06) { kid.state = "hide"; kid.left = rand(0.7, 1.3); }
      return;
    }
    kid.out = 0.01;
    this.soaked += 1;
    this.shout = 3;
    this.tell(kid.name, pick(TALK.out));
    this.note(`¡${kid.name} hasta las orejas!`, true, 1.6);
    this.host.sfx("rescue", 0.7);
    this.puddle(kid.x, kid.z, 1);
    if (this.kids.every((k) => k.out)) { this.rest = 3.2; this.dryIn = 0; this.wet = Math.max(0, this.wet - 35); this.balloons = WATER.balloon.max; this.host.sfx("clear", 0.6); }
  }
  private end() {
    if (this.over) return;
    const score = waterScore(this.soaked, this.level);
    const record = this.host.keep("water", score);
    this.scoped = this.low = false;
    this.finish(`Nivel ${this.level}: ${this.soaked} empapados y ${score} puntos.${record && score ? " ¡Récord!" : ""}`, this.level >= 3);
  }
  dispose() { this.dropMesh.dispose(); this.messMesh.dispose(); super.dispose(); }
}
