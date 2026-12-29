import * as THREE from "three";
import { createFauna, type FaunaId, type FaunaRig, poseFauna } from "../actors/chileFauna";
import { lifeVest } from "../actors/critterShapes";
import { createHero, type HeroRig } from "../actors/hero";
import { Arcade, type ArcadeHost, clamp, pick, plantTree, rand } from "./stage";

/** Los juegos del mar: buceo y kayak. El río y la piscina usan las mismas piezas. */
export const FOAM = ["#e9fbff", "#bfe8f2", "#ffffff"];
export abstract class SeaGame extends Arcade {
  protected hero: HeroRig;
  /** Lleva a quien juega: se mueve y gira entero. */
  protected holder = new THREE.Group();
  protected pets: FaunaRig[] = [];
  protected pool = new Map<string, THREE.Group>();

  constructor(host: ArcadeHost, sky: string, fog: [number, number]) {
    super(host, sky, fog);
    this.hero = createHero(host.mobile, host.heroId);
    this.keep(this.hero);
    this.hero.marker.visible = false;
    this.hero.gear(false);
    this.hero.root.rotation.order = "YXZ";
    this.hero.root.rotation.y = Math.PI;
    this.holder.add(this.hero.root);
    this.scene.add(this.holder);
  }
  protected vest() { this.hero.body.add(new THREE.Mesh(this.keep(lifeVest()), this.keep(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })))); }
  /** Copia de un molde que se esculpe una sola vez. */
  protected copy(key: string, build: (g: THREE.Group) => void): THREE.Group {
    let mold = this.pool.get(key);
    if (!mold) { mold = this.bake(build); this.scene.remove(mold); this.pool.set(key, mold); }
    const mesh = mold.clone();
    this.scene.add(mesh);
    return mesh;
  }
  protected animal(id: FaunaId): FaunaRig { const rig = createFauna(id, true); this.keep(rig); this.scene.add(rig.root); this.pets.push(rig); return rig; }
  /** Brazadas y patada, con el cuerpo tendido hacia delante. */
  protected crawl(phase: number, lean: number, kick = 1) {
    const { hero } = this;
    hero.animate({ speed: 0, spraying: false, heat: false, cheer: false, blocked: false, dancing: false }, this.time, 0.016);
    hero.root.rotation.x = lean;
    hero.arm.rotation.set(-phase, 0, 0.15); hero.armL.rotation.set(-phase - Math.PI, 0, -0.15);
    hero.footL.rotation.x = Math.sin(this.time * 9) * 0.5 * kick; hero.footR.rotation.x = -Math.sin(this.time * 9) * 0.5 * kick;
    // La cara mira al frente aunque el cuerpo vaya tendido.
    hero.head.rotation.x = -lean * 0.55;
  }
}

// ------------------------------------------------------------------ buceo
export const DIVE = { speed: 4.2, wide: 5, low: 0.9, high: 6.6, /** Aire que se va por segundo al empezar. */ drain: 0.019, bubble: 0.2, sting: 0.14, near: 9.5, frame: 2.5, fresh: 6, again: 2, litter: 2 } as const;
export type Sea = "corvina" | "jurel" | "raya" | "tortuga" | "pulpo" | "congrio" | "lobo" | "pinguino" | "chungungo";
export const SEA_NAMES: Record<Sea, string> = { corvina: "Corvina", jurel: "Cardumen de jureles", raya: "Raya", tortuga: "Tortuga verde", pulpo: "Pulpo", congrio: "Congrio colorado", lobo: "Lobo marino", pinguino: "Pingüino de Humboldt", chungungo: "Chungungo" };
const SEA_FACTS: Record<Sea, string> = {
  corvina: "Ronca bajo el agua. De ahí que se la oiga antes de verla.", jurel: "Mil peces y ni un choque. Tomen nota, conductores.", raya: "No nada: hace la ola.",
  tortuga: "Come medusas. Una bolsa flotando se parece demasiado.", pulpo: "Tres corazones y ninguna prisa.", congrio: "El del caldillo. Shhh, que no sepa.",
  lobo: "Se acerca a mirar. Aquí la foto rara eres tú.", pinguino: "En tierra tropieza. Aquí vuela.", chungungo: "La nutria marina más chica. Usa su panza de mesa.",
};
/** Quienes viven en el lago, con los mismos cuerpos y otro nombre. */
const LAKE_LIFE: Partial<Record<Sea, [name: string, fact: string]>> = {
  corvina: ["Trucha", "Trajeron a su abuela en un balde, hace un siglo. Se quedó."], jurel: ["Cardumen de pejerreyes", "Van juntos hasta para dar la vuelta."],
  chungungo: ["Huillín", "Nutria de río. Queda tan poca que verla ya es noticia."], congrio: ["Bagre", "Bigotes de sobra y ningún apuro."],
};
const RIGS: ReadonlySet<Sea> = new Set(["lobo", "pinguino", "chungungo"]);
interface Swimmer { kind: Sea | "medusa" | "botella" | "bolsa" | "aire"; x: number; y: number; at: number; mesh: THREE.Object3D; rig?: FaunaRig; phase: number; done: boolean }
const REEF = 40;

export class ReefDive extends SeaGame {
  readonly id = "dive" as const;
  private x = 0;
  private y = 3.4;
  private at = 0;
  private vx = 0;
  private vy = 0;
  private air = 1;
  private points = 0;
  private photos = 0;
  private litter = 0;
  private book = new Set<Sea>();
  private things: Swimmer[] = [];
  private next = 14;
  private turn = 0;
  private deck: Sea[] = [];
  private spare = new Map<Sea, FaunaRig[]>();
  private reefs: THREE.Group[] = [];
  private kelp: Array<{ mesh: THREE.Group; x: number; z: number; phase: number }> = [];
  private ring: THREE.Mesh;
  private target: Swimmer | null = null;
  private puff = 0;
  private sting = 0;
  private flashed = 0;
  private roof: THREE.Mesh;

  /** Sin misión: se mira y ya. */
  private get calm() { return this.host.calm; }
  private named(kind: Sea) { return this.calm === "lake" ? LAKE_LIFE[kind]?.[0] ?? SEA_NAMES[kind] : SEA_NAMES[kind]; }
  constructor(host: ArcadeHost) {
    super(host, host.calm === "lake" ? "#3f8f86" : "#2f8fae", [7, 44]);
    this.frame = { v: 50, h: 46 };
    const { builder: b } = host;
    for (let k = 0; k < 3; k++) this.reefs.push(this.bake((g) => this.reef(g, k)));
    for (let i = 0; i < 26; i++) {
      const s = i % 2 ? 1 : -1, mesh = this.copy(`huiro${i % 3}`, (g) => this.huiro(g, i % 3));
      this.kelp.push({ mesh, x: s * rand(5.4, 10.5), z: -(i / 26) * REEF * 3 + rand(-1, 1), phase: i });
    }
    // La superficie, vista desde abajo.
    this.roof = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(70, 130).rotateX(Math.PI / 2)), this.keep(new THREE.MeshBasicMaterial({ color: "#a9e6ee", transparent: true, opacity: 0.55 })));
    this.scene.add(this.roof);
    this.ring = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.9, 1, 4, 1, Math.PI / 4)), this.keep(new THREE.MeshBasicMaterial({ color: "#fff3a8", transparent: true, opacity: 0.95, depthTest: false, fog: false })));
    this.ring.renderOrder = 9; this.ring.visible = false;
    this.scene.add(this.ring);
    // Botella, visor y aletas.
    this.bake((g) => { b.cylinder(g, 0, 0.36, -0.36, 0.12, 0.42, "#f2b53a"); b.sphere(g, 0, 0.58, -0.36, 0.12, "#f2b53a", 0.6); b.cylinder(g, 0, 0.66, -0.36, 0.035, 0.1, "#4b5158"); b.box(g, 0, 0.36, -0.36, 0.26, 0.05, 0.26, "#2f3f4a"); }, this.hero.body);
    for (const foot of [this.hero.footL, this.hero.footR]) this.bake((g) => { b.soft(g, 0, 0, 0.2, 0.17, 0.035, 0.4, "#2fb0a0", 0.015); }, foot);
    this.hint = host.calm ? "Palanca: nadar. Botón: saber quién es." : "Palanca: nadar. Botón: foto cuando el marco lo encuadre.";
    this.say(host.calm ? "Sin apuro y sin puntos. Nunca a solas, nunca aguantando la respiración." : "Nunca se bucea a solas y nunca se aguanta la respiración. Lo demás es mirar.", true);
    this.pose();
  }

  private reef(g: THREE.Group, k: number) {
    const { builder: b } = this.host;
    b.box(g, 0, -0.3, -REEF / 2, 60, 0.6, REEF + 0.1, "#d8c690");
    for (let i = 0; i < 22; i++) b.sphere(g, rand(-12, 12), 0, -rand(0, REEF), rand(0.5, 1.4), "#cdb87e", 0.1);
    for (let i = 0; i < 26; i++) {
      const side = i % 2 ? 1 : -1, x = i < 18 ? side * rand(4.6, 11) : rand(-4, 4), z = -rand(0, REEF), r = i < 18 ? rand(0.6, 1.9) : rand(0.25, 0.5);
      b.sphere(g, x, r * 0.3, z, r, ["#6f7a78", "#7f6f78", "#5f7280"][(i + k) % 3], 0.8);
      b.sphere(g, x + r * 0.5, r * 0.25, z + r * 0.4, r * 0.55, "#8a8f88", 0.75);
      // Encima de cada roca: anémona, erizo, estrella o alga rosada.
      const top = r * 1.02;
      if (i % 4 === 0) for (let n = 0; n < 9; n++) { const a = n * 0.7; b.taper(g, x + Math.cos(a) * 0.17, top + 0.12, z + Math.sin(a) * 0.17, 0.035, 0.05, 0.3, n % 2 ? "#e88aa8" : "#f7c6d4", 6).rotation.z = -Math.cos(a) * 0.5; }
      else if (i % 4 === 1) { b.sphere(g, x, top + 0.06, z, 0.17, "#4a2f5a", 0.8); for (let n = 0; n < 10; n++) { const a = n * 0.63, spine = b.cylinder(g, x + Math.cos(a) * 0.2, top + 0.12, z + Math.sin(a) * 0.2, 0.012, 0.24, "#6a4a7f"); spine.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); } }
      else if (i % 4 === 2) for (let n = 0; n < 5; n++) { const a = n * 1.2566; b.sphere(g, x + Math.cos(a) * 0.15, top + 0.02, z + Math.sin(a) * 0.15, 0.1, "#f0803c", 0.4); }
      else for (let n = 0; n < 5; n++) b.sphere(g, x + rand(-0.4, 0.4), top + 0.08, z + rand(-0.4, 0.4), rand(0.1, 0.2), "#c96a8a", 0.8);
    }
    // Un tesoro de cada tramo: ancla, cofre con patitos de goma o un letrero.
    const s = k % 2 ? 1 : -1;
    if (k === 0) { b.cylinder(g, s * 4, 0.9, -22, 0.09, 1.9, "#7a5a48").rotation.z = 0.5; b.hoop(g, s * 4.5, 1.9, -22, 0.2, 0.05, "#7a5a48"); b.hoop(g, s * 3.6, 0.35, -22, 0.7, 0.08, "#7a5a48", Math.PI).rotation.z = Math.PI + 0.5; }
    else if (k === 1) { b.soft(g, s * 3.8, 0.35, -18, 1, 0.6, 0.7, "#8a5f3d", 0.08); b.soft(g, s * 3.8, 0.9, -18.4, 1, 0.12, 0.7, "#a9794c", 0.05).rotation.x = -0.9; for (let i = 0; i < 4; i++) { b.sphere(g, s * 3.8 - 0.3 + i * 0.2, 0.74, -18, 0.13, "#ffd24a"); b.sphere(g, s * 3.8 - 0.3 + i * 0.2, 0.9, -17.95, 0.08, "#ffd24a"); b.taper(g, s * 3.8 - 0.3 + i * 0.2, 0.9, -17.84, 0.03, 0.01, 0.07, "#f0803c", 6).rotation.x = Math.PI / 2; } }
    else { b.cylinder(g, s * 3.7, 0.7, -25, 0.05, 1.4, "#a9794c"); b.soft(g, s * 3.7, 1.35, -24.94, 1.1, 0.5, 0.08, "#fff3da", 0.04); b.taper(g, s * 3.7 - 0.2, 1.35, -24.88, 0.13, 0.01, 0.3, "#e2574a", 3).rotation.z = -Math.PI / 2; b.box(g, s * 3.7 + 0.12, 1.35, -24.88, 0.34, 0.08, 0.02, "#e2574a", false); }
  }
  /** Huiro: la alga gigante de la costa chilena, con sus flotadores. */
  private huiro(g: THREE.Group, k: number) {
    const { builder: b } = this.host, high = 5.4 + k * 0.9;
    for (let n = 0; n < 3; n++) {
      const ox = (n - 1) * 0.4, oz = (n % 2) * 0.35, wave = (h: number) => Math.sin(h * 0.9 + n * 2 + k) * 0.25;
      b.tube(g, [0, 0.25, 0.5, 0.75, 1].map((t): [number, number, number] => [ox + wave(t * high), t * high, oz]), 0.035, "#7a6a2a");
      for (let i = 1; i < 11; i++) {
        const h = (i / 11) * high, s = i % 2 ? 1 : -1, x = ox + wave(h);
        const leaf = b.soft(g, x + s * 0.34, h + 0.1, oz, 0.62, 0.16, 0.03, i % 3 ? "#8a8a36" : "#a89c44", 0.014); leaf.rotation.z = s * 0.45; leaf.rotation.y = n + i;
        b.sphere(g, x + s * 0.07, h, oz, 0.062, "#c9b456");
      }
    }
    b.sphere(g, 0, 0.06, 0, 0.5, "#6a5a2a", 0.4);
  }

  private body(kind: Exclude<Swimmer["kind"], "lobo" | "pinguino" | "chungungo">): THREE.Object3D {
    const { builder: b } = this.host;
    /** Pez de perfil, con la nariz hacia +z. */
    const fish = (g: THREE.Group, x: number, y: number, z: number, s: number, back: string, side: string) => {
      const body = b.sphere(g, x, y, z, 0.3 * s, side, 0.85); body.scale.x *= 0.45; body.scale.z *= 1.9;
      const top = b.sphere(g, x, y + 0.07 * s, z - 0.02 * s, 0.27 * s, back, 0.72); top.scale.x *= 0.46; top.scale.z *= 1.95;
      for (const u of [-1, 1]) { b.soft(g, x, y + u * 0.13 * s, z - 0.66 * s, 0.03 * s, 0.32 * s, 0.13 * s, back, 0.012).rotation.x = u * 0.6; b.sphere(g, x + u * 0.1 * s, y + 0.05 * s, z + 0.38 * s, 0.05 * s, "#fff8ea"); b.sphere(g, x + u * 0.125 * s, y + 0.05 * s, z + 0.4 * s, 0.03 * s, "#24191a"); }
      b.soft(g, x, y + 0.27 * s, z, 0.03 * s, 0.16 * s, 0.4 * s, back, 0.012);
    };
    return this.copy(kind, (g) => {
      if (kind === "corvina") fish(g, 0, 0, 0, 1.5, "#6f8496", "#d9e2e6");
      else if (kind === "jurel") for (let i = 0; i < 12; i++) fish(g, Math.sin(i * 2.4) * 0.9, Math.cos(i * 1.7) * 0.6, (i - 6) * 0.26, 0.55, "#3f7f8f", "#e6eef0");
      else if (kind === "raya") { const body = b.sphere(g, 0, 0, 0, 0.8, "#8a7458", 0.16); body.scale.z *= 0.85; for (const s of [-1, 1]) { b.sphere(g, s * 0.2, 0.12, 0.42, 0.08, "#8a7458"); b.sphere(g, s * 0.2, 0.17, 0.46, 0.045, "#24191a"); for (let i = 0; i < 3; i++) b.sphere(g, s * (0.25 + i * 0.13), 0.1, -0.05 - i * 0.1, 0.07, "#c9b48a", 0.4); } b.taper(g, 0, 0, -1.2, 0.05, 0.01, 1.2, "#6a563f", 6).rotation.x = -Math.PI / 2; }
      else if (kind === "tortuga") { b.sphere(g, 0, 0, 0, 0.6, "#5f7f4a", 0.45).scale.z *= 1.2; for (let i = 0; i < 6; i++) b.sphere(g, Math.sin(i * 1.047) * 0.3, 0.2, Math.cos(i * 1.047) * 0.38, 0.16, "#86a05a", 0.4); b.sphere(g, 0, -0.06, 0, 0.55, "#e6d9a4", 0.34); b.sphere(g, 0, 0.05, 0.86, 0.2, "#a4b57a"); for (const s of [-1, 1]) { b.sphere(g, s * 0.13, 0.11, 0.98, 0.035, "#24191a"); const fin = b.sphere(g, s * 0.76, -0.02, 0.35, 0.36, "#8fa466", 0.14); fin.scale.z *= 0.5; fin.rotation.y = s * 0.5; b.sphere(g, s * 0.42, -0.04, -0.66, 0.18, "#8fa466", 0.2); } }
      else if (kind === "pulpo") { b.sphere(g, 0, 0.35, -0.1, 0.4, "#c9694a", 1.15); for (const s of [-1, 1]) { b.sphere(g, s * 0.17, 0.2, 0.26, 0.11, "#fff3da"); b.box(g, s * 0.17, 0.2, 0.36, 0.12, 0.03, 0.03, "#24191a", false); } for (let i = 0; i < 8; i++) { const a = i * 0.785; b.tube(g, [[Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], [Math.cos(a) * 0.55, -0.2, Math.sin(a) * 0.55], [Math.cos(a + 0.3) * 0.85, -0.1, Math.sin(a + 0.3) * 0.85]], 0.07, "#d98564"); } }
      else if (kind === "congrio") { b.tube(g, [[0, 0, 0.8], [0.25, 0.05, 0.3], [-0.2, 0, -0.3], [0.2, 0.02, -1]], 0.15, "#c1553b"); b.sphere(g, 0, 0.02, 0.86, 0.21, "#d0694a", 0.85); for (const s of [-1, 1]) { b.sphere(g, s * 0.13, 0.12, 0.96, 0.05, "#fff3da"); b.sphere(g, s * 0.14, 0.12, 1, 0.03, "#24191a"); b.cylinder(g, s * 0.07, -0.18, 0.95, 0.014, 0.18, "#f0b090"); } }
      else if (kind === "medusa") { b.sphere(g, 0, 0.2, 0, 0.5, "#e8a8d0", 0.7); b.sphere(g, 0, 0.12, 0, 0.42, "#f7d4ea", 0.6); for (let i = 0; i < 7; i++) { const a = i * 0.9; b.tube(g, [[Math.cos(a) * 0.28, 0, Math.sin(a) * 0.28], [Math.cos(a) * 0.36, -0.45, Math.sin(a) * 0.2], [Math.cos(a) * 0.22, -1, Math.sin(a) * 0.32]], 0.03, "#d484b8"); } }
      else if (kind === "botella") { b.cylinder(g, 0, 0, 0, 0.14, 0.42, "#9fd9c4"); b.taper(g, 0, 0.28, 0, 0.14, 0.05, 0.16, "#9fd9c4", 10); b.cylinder(g, 0, 0.4, 0, 0.06, 0.08, "#e2574a"); b.cylinder(g, 0, 0, 0, 0.146, 0.16, "#fff3da"); }
      else if (kind === "bolsa") { b.sphere(g, 0, 0, 0, 0.3, "#f4f1e8", 1.1); b.box(g, 0, 0, 0.29, 0.22, 0.2, 0.03, "#e2574a", false); for (const s of [-1, 1]) b.hoop(g, s * 0.12, 0.36, 0, 0.09, 0.025, "#f4f1e8"); }
      else for (let i = 0; i < 12; i++) b.sphere(g, Math.sin(i * 2.1) * 0.35, (i - 6) * 0.28, Math.cos(i * 2.7) * 0.35, 0.09 + (i % 4) * 0.045, i % 2 ? "#dff7fb" : "#ffffff");
    });
  }

  private put(kind: Swimmer["kind"], x: number, y: number, at: number) {
    let rig: FaunaRig | undefined;
    if (RIGS.has(kind as Sea)) { rig = this.spare.get(kind as Sea)?.pop() ?? this.animal(kind as FaunaId); rig.root.visible = true; }
    const mesh = rig?.root ?? this.body(kind as "corvina");
    this.things.push({ kind, x, y, at, mesh, rig, phase: rand(0, 6), done: false });
  }
  /** Cada pocos metros, algo: un animal, basura, burbujas o una medusa. */
  private stock() {
    while (this.next < this.at + 44) {
      const n = this.turn++, at = this.next, x = () => rand(-DIVE.wide + 0.6, DIVE.wide - 0.6), y = () => rand(1.6, DIVE.high - 0.6);
      if (n % 5 === 3) this.put("aire", x(), rand(2.4, 4.4), at);
      else if (n % 5 === 1) this.put(pick(["botella", "bolsa"] as const), x(), y(), at);
      else {
        if (!this.deck.length) this.deck = (Object.keys(this.calm === "lake" ? LAKE_LIFE : SEA_NAMES) as Sea[]).sort(() => Math.random() - 0.5);
        const kind = this.deck.pop()!;
        this.put(kind, x(), kind === "pulpo" || kind === "congrio" || kind === "raya" ? rand(0.8, 1.6) : y(), at);
        if (!this.calm && this.at > 60 && Math.random() < 0.6) this.put("medusa", x(), y(), at + 2.6);
      }
      this.next += rand(4.6, 6);
    }
  }
  private stow(thing: Swimmer) {
    this.things.splice(this.things.indexOf(thing), 1);
    if (thing.rig) { thing.mesh.visible = false; const list = this.spare.get(thing.kind as Sea) ?? []; list.push(thing.rig); this.spare.set(thing.kind as Sea, list); }
    else this.scene.remove(thing.mesh);
  }

  private snap() {
    const { target, host } = this;
    if (this.flashed > 0) return;
    this.flashed = 0.35;
    host.sfx("click", 0.8);
    if (!target) { this.note("Nada en el marco. Acércate un poco.", false, 0.9); return; }
    const kind = target.kind as Sea, fresh = !this.book.has(kind);
    target.done = true; this.book.add(kind); this.photos++;
    if (!this.calm) this.points += fresh ? DIVE.fresh : DIVE.again;
    this.note(this.calm ? this.named(kind) : `${SEA_NAMES[kind]} · +${fresh ? DIVE.fresh : DIVE.again}`, true, 1.2);
    this.burst(target.x, target.y, -target.at, ["#fff3a8", "#ffffff"], 10, 1.6, 0.06, 0);
    host.sfx("pickup", 0.6); host.buzz(14);
    if (fresh) this.say((this.calm === "lake" && LAKE_LIFE[kind]?.[1]) || SEA_FACTS[kind], true);
  }

  protected play(dt: number) {
    const { input, host } = this;
    for (const key of ["sting", "flashed"] as const) this[key] = Math.max(0, this[key] - dt);
    if (this.over) { this.y += (7.4 - this.y) * Math.min(1, dt * 0.8); this.vx *= 0.95; this.vy = 0.4; this.at += dt * 0.8; this.pose(); return; }
    if (this.time > 7) this.hint = null;
    const k = Math.min(1, dt * 4);
    this.vx += (clamp(input.move.x, -1, 1) * 4.4 - this.vx) * k;
    this.vy += (clamp(input.move.y, -1, 1) * 3.4 - this.vy) * k;
    this.x = clamp(this.x + this.vx * dt + input.drag.x * 9, -DIVE.wide, DIVE.wide);
    this.y = clamp(this.y + this.vy * dt - input.drag.y * 8, DIVE.low, DIVE.high);
    this.at += DIVE.speed * (this.calm ? 0.62 : 1) * (this.sting > 0 ? 0.5 : 1) * dt;
    this.stock();
    this.target = null;
    let best: number = DIVE.frame;
    for (const thing of [...this.things]) {
      const ahead = thing.at - this.at;
      if (ahead < -7) { this.stow(thing); continue; }
      const side = Math.hypot(thing.x - this.x, thing.y - this.y);
      if (thing.done) continue;
      if (thing.kind in SEA_NAMES) { if (ahead > 0.6 && ahead < DIVE.near && side < best) { best = side; this.target = thing; } continue; }
      if (Math.abs(ahead) > 0.8 || side > (thing.kind === "aire" ? 1.25 : 1)) continue;
      thing.done = true;
      if (thing.kind === "medusa") {
        this.air -= DIVE.sting; this.sting = 0.9; host.sfx("hit", 0.6); host.buzz(40);
        this.note("¡Ay! Medusa: se rodea, no se toca.", false, 1.3);
      } else {
        thing.mesh.visible = false;
        if (thing.kind === "aire") { this.air = Math.min(1, this.air + DIVE.bubble); host.nature("plop", 0.8); this.note("¡Aire!", true, 0.7); }
        else { this.litter++; if (!this.calm) this.points += DIVE.litter; host.sfx("pickup", 0.5); this.note(this.calm ? "Una menos aquí abajo" : `Basura fuera del mar · +${DIVE.litter}`, true, 0.9); }
        this.burst(thing.x, thing.y, -thing.at, FOAM, 12, 1.6, 0.07, -2.4);
      }
    }
    if (input.pressed) this.snap();
    this.air -= this.calm ? DIVE.drain * 0.3 * dt : DIVE.drain * (1 + this.time / 80) * dt;
    if ((this.puff -= dt) <= 0) { this.puff = 1.5; this.burst(this.x, this.y + 0.3, -this.at - 0.8, ["#ffffff", "#dff7fb"], 5, 0.5, 0.06, -3.4); }
    if (this.air < 0.25 && this.air + dt * 0.03 >= 0.25) { host.bell(); this.note("Reserva de aire: busca burbujas.", false, 1.6); }
    if (this.air <= 0) this.surface();
    this.pose();
  }
  private surface() {
    this.air = 0;
    if (this.calm) {
      const seen = this.book.size;
      this.finish(seen ? `Viste ${[...this.book].map((k) => this.named(k)).join(", ")}.` : "Agua, luz y silencio.", true);
      this.say("Arriba despacio, sin adelantar a tus burbujas.", true);
      return;
    }
    const record = this.host.keep("dive", this.points);
    this.finish(`${this.points} puntos · ${this.book.size} especies · ${this.litter} basuras${record ? " · ¡Récord!" : ""}`, this.points >= 30);
    this.say("Arriba despacio, sin adelantar a tus burbujas.", true);
  }

  private pose() {
    const { at, x, y, time } = this;
    this.holder.position.set(x, y, -at + 0.6);
    this.holder.rotation.set(this.vy * 0.09, -this.vx * 0.07, -this.vx * 0.07);
    this.crawl(0.5 + Math.sin(time * 2.2) * 0.35, 1.4);
    // Con aletas se bracea poco: las dos manos adelante, para la cámara.
    this.hero.arm.rotation.set(-2.5, 0, -0.2); this.hero.armL.rotation.set(-2.5, 0, 0.2);
    this.reefs.forEach((g, k) => { const lap = Math.floor((at + REEF * (2 - k)) / (REEF * 3)); g.position.z = 8 - (k + lap * 3) * REEF; });
    for (const { mesh, x: kx, z, phase } of this.kelp) {
      const span = REEF * 3; mesh.position.set(kx, 0, z - Math.ceil((at - 9 + z) / span) * span);
      mesh.rotation.z = Math.sin(time * 0.8 + phase) * 0.09;
    }
    this.roof.position.set(0, 8.4 + Math.sin(time) * 0.08, -at - 30);
    for (const t of this.things) {
      const bob = t.kind === "medusa" ? Math.sin(time * 1.7 + t.phase) * 0.35 : t.kind === "aire" ? 0 : Math.sin(time * 1.2 + t.phase) * 0.14;
      const glide = t.kind in SEA_NAMES && t.kind !== "pulpo" ? Math.sin(time * 0.6 + t.phase) * 0.7 : 0;
      t.mesh.position.set(t.x + glide, t.y + bob, -t.at);
      if (t.kind === "medusa") t.mesh.scale.setScalar(1 + Math.sin(time * 3.4 + t.phase) * 0.09);
      else if (t.kind === "botella" || t.kind === "bolsa") t.mesh.rotation.set(time * 0.4 + t.phase, time * 0.5, 0.5);
      else if (t.kind !== "aire" && t.kind !== "pulpo") t.mesh.rotation.y = (t.phase > 3 ? 1 : -1) * 1.1 + Math.sin(time * 2 + t.phase) * 0.12;
      if (t.kind === "raya") t.mesh.rotation.z = Math.sin(time * 2.4 + t.phase) * 0.22;
      if (t.rig) { poseFauna(t.rig, time + t.phase, 0.8); t.mesh.rotation.x = t.kind === "pinguino" ? 1.2 : 0.1; }
    }
    this.ring.visible = !!this.target && !this.over;
    if (this.target) { const { mesh } = this.target; this.ring.position.copy(mesh.position); this.ring.scale.setScalar(1.25 + Math.sin(time * 8) * 0.06); this.ring.lookAt(this.camera.position); }
    this.camera.position.set(x * 0.72, y * 0.8 + 1.9, -at + 5.6);
    this.camera.lookAt(x * 0.85, y * 0.88 + 0.5, -at - 6);
  }
  protected action() { return "Foto"; }
  protected meter() { return { value: clamp(this.air, 0, 1), from: 0, to: 0, label: "Aire" }; }
  protected stats() { return [{ label: "Puntos", value: String(this.points) }, { label: "Especies", value: `${this.book.size}/9` }, { label: "Basura", value: String(this.litter) }]; }
}

// ------------------------------------------------------------------ kayak de mar
export const KAYAK = { length: 360, half: 7, cruise: 6.4, drift: 1.1, limit: 110, gate: 1.7, /** Cuánto puede desviarse la proa de la ola. */ bow: 0.3, good: 3, door: 4 } as const;
interface Swell { d: number; angle: number; high: number; hit: boolean }
interface Gate { x: number; at: number; done: boolean; mesh: THREE.Group }

export class SeaKayak extends SeaGame {
  readonly id = "kayak" as const;
  private x = 0;
  private at = 0;
  private speed = 0;
  private heading = 0;
  private breath = 1;
  private winded = false;
  private balance = 1;
  private roll = 0;
  private sunk = 0;
  private clock = 0;
  private points = 0;
  private waves = 0;
  private streak = 0;
  private swells: Swell[] = [];
  private wait = 3;
  private gates: Gate[] = [];
  private rocks: Array<{ x: number; at: number; rig: FaunaRig | null; mesh: THREE.Group; hit: boolean }> = [];
  private sea: THREE.Mesh;
  private cols: number;
  private rows: number;
  private paddle = new THREE.Group();
  private boat = new THREE.Group();
  private puff = 0;
  private arrow: THREE.Group;

  constructor(host: ArcadeHost) {
    super(host, "#bfe3ee", [40, 120]);
    this.frame = { v: 48, h: 46 };
    const { builder: b } = host;
    [this.cols, this.rows] = host.mobile ? [18, 44] : [30, 72];
    this.sea = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(46, 96, this.cols, this.rows).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshPhongMaterial({ color: "#3a9dbb", specular: "#cfeef5", shininess: 50, flatShading: true })));
    this.sea.frustumCulled = false;
    const far = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshLambertMaterial({ color: "#3a97b5" })));
    far.position.y = -0.9; this.sea.add(far);
    this.scene.add(this.sea);
    // Islotes a los lados, con pelícanos y un faro al final.
    this.bake((g) => {
      for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, z = -i * 26 - 12, x = s * rand(17, 26), r = rand(2.2, 4.6); b.sphere(g, x, -0.3, z, r, "#8a8f88", 0.6); b.sphere(g, x + r * 0.6, -0.3, z + 1, r * 0.6, "#7a807c", 0.7); b.sphere(g, x, r * 0.36, z, r * 0.7, i % 3 ? "#8aa860" : "#f4f1e8", 0.4); if (i % 3 === 0) plantTree(b, g, x, r * 0.5, z, 1.4, i); }
      const z = -KAYAK.length - 26; b.sphere(g, 7, -0.8, z, 7, "#8a8f88", 0.5); b.taper(g, 7, 6, z, 1.3, 0.9, 8, "#fff8ea"); for (const y of [4, 7]) b.taper(g, 7, y, z, 1.28 - (y - 2) * 0.05, 1.2 - (y - 2) * 0.05, 1.2, "#e2574a"); b.cylinder(g, 7, 10.6, z, 0.8, 1.2, "#ffe9a0"); b.taper(g, 7, 11.7, z, 1.1, 0.1, 1, "#e2574a");
    });
    let gx = 0;
    for (let at = 30, i = 0; at < KAYAK.length - 8; at += 24, i++) {
      gx = clamp(gx + rand(-4.4, 4.4), -KAYAK.half + 1.6, KAYAK.half - 1.6);
      const mesh = this.copy("puerta", (g) => { for (const s of [-1, 1]) { const c = s < 0 ? "#e2574a" : "#4fa36a"; b.sphere(g, s * (KAYAK.gate + 0.25), 0.15, 0, 0.42, c, 0.8); b.taper(g, s * (KAYAK.gate + 0.25), 0.95, 0, 0.13, 0.05, 1.4, c, 10); b.soft(g, s * (KAYAK.gate + 0.25) - s * 0.24, 1.5, 0, 0.5, 0.3, 0.03, "#fff3da", 0.012); } });
      this.gates.push({ x: gx, at, done: false, mesh });
      if (i % 2) {
        const rx = gx > 0 ? rand(-6.4, gx - 4.4) : rand(gx + 4.4, 6.4), rock = this.copy("roca", (g) => { b.sphere(g, 0, 0.05, 0, 1.15, "#7a807c", 0.6); b.sphere(g, 0.7, 0, 0.3, 0.7, "#8a8f88", 0.6); b.sphere(g, -0.6, 0, 0.3, 0.6, "#6a716e", 0.6); });
        const rig = i % 4 === 1 ? this.animal("lobo") : null;
        if (rig) { rig.root.scale.setScalar(0.85); rig.root.rotation.y = rand(-0.6, 0.6); }
        this.rocks.push({ x: rx, at: at + 11, rig, mesh: rock, hit: false });
      }
    }
    this.bake((g) => {
      const part = (y: number, w: number, h: number, d: number, c: string) => { b.sphere(g, 0, y, 0, 0.5, c).scale.set(w, h, d); };
      part(0.16, 0.86, 0.42, 4.4, "#f0803c"); part(0.24, 0.88, 0.14, 4.42, "#fff3da"); part(0.33, 0.66, 0.12, 1.5, "#33424c");
      for (const s of [-1, 1]) { b.box(g, 0, 0.35, s * 1.3, 0.34, 0.02, 0.04, "#33424c", false); b.sphere(g, 0, 0.3, s * 2.1, 0.06, "#ffd24a"); }
    }, this.boat);
    this.bake((g) => { b.cylinder(g, 0, 0, 0, 0.03, 2.1, "#33424c").rotation.z = Math.PI / 2; for (const s of [-1, 1]) b.soft(g, s * 1.15, 0, 0, 0.44, 0.2, 0.035, "#ffd24a", 0.016); }, this.paddle);
    this.paddle.position.set(0, 0.92, -0.32);
    this.boat.add(this.paddle);
    this.holder.add(this.boat);
    this.hero.root.position.set(0, 0.12, 0.1);
    this.vest();
    // Flecha sobre la proa: hacia dónde conviene apuntar.
    this.arrow = this.bake((g) => { b.taper(g, 0, 0, -0.5, 0.3, 0.01, 0.6, "#fff3a8", 4).rotation.x = -Math.PI / 2; b.box(g, 0, 0, 0.1, 0.16, 0.06, 0.7, "#fff3a8", false); });
    this.arrow.visible = false;
    this.hint = "Palanca: girar. Mantén el botón para remar y toma las olas de proa.";
    this.say("La ola se saluda de frente. De costado, te saluda ella.", true);
    this.draw(0);
  }

  private height(x: number, at: number) {
    let h = Math.sin(x * 0.5 + this.time * 1.1) * 0.09 + Math.sin(at * 0.42 + this.time * 1.5) * 0.11;
    for (const s of this.swells) { const d = this.gap(s, x, at); if (Math.abs(d) < 6) h += s.high * Math.exp(-((d / 1.9) ** 2)); }
    return h;
  }
  /** Metros que le faltan a la ola para llegar a un punto. */
  private gap(s: Swell, x: number, at: number) { return s.d - x * Math.sin(s.angle) - at * Math.cos(s.angle); }

  protected play(dt: number) {
    const { input, host } = this;
    if (!this.over) {
      this.clock += dt;
      if (this.time > 8) this.hint = null;
      if (this.sunk > 0) {
        if ((this.sunk -= dt) <= 0) { this.balance = 0.7; this.note("¡Arriba otra vez!", true, 1); host.sfx("splash", 0.8); this.burst(this.x, 0.5, -this.at, FOAM, 24, 3, 0.1); }
        this.speed *= Math.exp(-2 * dt);
      } else {
        const rowing = input.held && !this.winded;
        this.breath = clamp(this.breath + (rowing ? -0.13 : 0.34) * dt, 0, 1);
        if (this.breath <= 0) { this.winded = true; this.note("Suelta y respira.", false, 1); } else if (this.breath > 0.3) this.winded = false;
        this.speed += ((rowing ? KAYAK.cruise : KAYAK.drift) - this.speed) * Math.min(1, dt * (rowing ? 1.5 : 0.7));
        const goal = clamp(input.move.x, -1, 1) * 0.8;
        this.heading += (goal - this.heading) * Math.min(1, dt * 3);
        this.balance = Math.min(1, this.balance + dt * 0.09);
        if (rowing && (this.puff -= dt) <= 0) { this.puff = 0.42; const s = Math.sin(this.time * 7) > 0 ? 1 : -1; this.burst(this.x + s * 1, 0.25, -this.at, FOAM, 3, 1, 0.06); host.sfx("splash", 0.13); }
      }
      this.x = clamp(this.x + Math.sin(this.heading) * this.speed * dt, -KAYAK.half, KAYAK.half);
      this.at += Math.cos(this.heading) * this.speed * dt;
      this.meet(dt);
      if (this.at >= KAYAK.length || this.clock >= KAYAK.limit) this.end();
    } else { this.speed *= Math.exp(-dt); this.at += this.speed * dt; }
    this.draw(dt);
  }
  private meet(dt: number) {
    const { host } = this;
    if ((this.wait -= dt) <= 0) {
      const hard = this.at / KAYAK.length;
      const angle = rand(0.25, 0.4 + hard * 0.3) * (Math.random() < 0.5 ? -1 : 1);
      this.swells.push({ angle, high: 0.8 + hard * 0.7, hit: false, d: this.x * Math.sin(angle) + this.at * Math.cos(angle) + 34 });
      this.wait = rand(5, 6.6) - hard * 1.4;
    }
    for (const s of this.swells) {
      s.d -= 3.4 * dt;
      if (s.hit || this.gap(s, this.x, this.at) > 0) continue;
      s.hit = true;
      if (this.sunk > 0) continue;
      const off = Math.abs(this.heading - s.angle);
      host.sfx("splash", 0.7);
      this.burst(this.x, 0.8, -this.at - 1.8, FOAM, 20, 3, 0.1);
      if (off < KAYAK.bow && this.speed > 2) { this.waves++; this.points += KAYAK.good; this.breath = Math.min(1, this.breath + 0.2); this.note(`¡De proa! +${KAYAK.good}`, true, 0.9); host.buzz(16); }
      else { this.balance -= 0.24 + Math.min(0.4, off * 0.5); this.roll = -Math.sign(s.angle) * 0.8; this.speed *= 0.6; host.buzz(35); if (this.balance > 0) this.note("¡Uy, de costado!", false, 0.9); else this.tip(); }
    }
    this.swells = this.swells.filter((s) => this.gap(s, this.x, this.at) > -26);
    for (const gate of this.gates) {
      if (gate.done || this.at < gate.at) continue;
      gate.done = true;
      if (this.sunk <= 0 && Math.abs(this.x - gate.x) < KAYAK.gate) {
        this.streak++; const extra = Math.min(3, this.streak - 1); this.points += KAYAK.door + extra;
        host.sfx("pickup", 0.6); this.note(`Puerta · +${KAYAK.door + extra}`, true, 0.8); this.burst(this.x, 0.8, -this.at, ["#fff3a8", "#ffffff"], 10, 2, 0.07);
      } else this.streak = 0;
    }
    for (const r of this.rocks) {
      if (r.hit || Math.abs(r.at - this.at) > 1.7 || Math.abs(r.x - this.x) > 1.5) continue;
      r.hit = true; this.speed = 1; this.balance -= 0.4; this.streak = 0; host.sfx("thud", 0.8); host.buzz(45);
      this.x = clamp(this.x + Math.sign(this.x - r.x || 1) * 0.9, -KAYAK.half, KAYAK.half);
      if (this.balance <= 0) this.tip(); else this.note(r.rig ? "¡Perdón, señor lobo!" : "¡Roca!", false, 1);
    }
  }
  private tip() {
    this.sunk = 2.4; this.streak = 0; this.host.sfx("splash", 1); this.host.buzz([30, 40, 60]);
    this.note("¡Volcado! El chaleco te saca a flote.", false, 1.8);
  }
  private end() {
    const quick = this.at >= KAYAK.length ? Math.max(0, Math.round((90 - this.clock) / 2)) : 0;
    this.points += quick;
    const record = this.host.keep("kayak", this.points);
    this.finish(`${this.points} puntos · ${this.waves} olas de proa${quick ? ` · ${quick} por rapidez` : ""}${record ? " · ¡Récord!" : ""}`, this.points >= 30);
    this.say(this.waves > 5 ? "Le tomaste el pulso al mar. Él también a ti." : "El mar enseña igual, solo que te moja mientras.", true);
  }

  private draw(dt: number) {
    const { time, at, x } = this;
    const position = this.sea.geometry.getAttribute("position") as THREE.BufferAttribute;
    // La malla avanza a saltos de una fila, para que las crestas no bailen.
    const step = 96 / this.rows, base = Math.floor((at + 32) / step) * step;
    this.sea.position.set(0, 0, -base);
    for (let i = 0; i < position.count; i++) position.setY(i, this.height(position.getX(i), base - position.getZ(i)));
    position.needsUpdate = true;
    this.roll *= Math.exp(-1.6 * dt);
    const ahead = this.height(x, at + 1.4), back = this.height(x, at - 1.4), mid = (ahead + back) / 2;
    const over = this.sunk > 0 ? Math.sin(clamp((2.4 - this.sunk) / 2.4, 0, 1) * Math.PI) * Math.PI : 0;
    this.holder.position.set(x, mid - 0.05, -at);
    this.holder.rotation.order = "YXZ";
    this.holder.rotation.set(Math.atan2(ahead - back, 2.8), -this.heading, this.roll + over + Math.sin(time * 5) * (1 - this.balance) * 0.12);
    const row = this.input.held && !this.winded && !this.over && this.sunk <= 0 ? 1 : 0, phase = time * 7;
    this.paddle.rotation.set(Math.cos(phase) * 0.5 * row, Math.cos(phase) * 0.45 * row, Math.sin(phase) * 0.55 * row);
    this.hero.animate({ speed: 0, spraying: false, heat: false, cheer: this.over && this.points >= 30, blocked: false, dancing: false, sit: true }, time, dt);
    if (!this.over) { this.hero.arm.rotation.set(-1.25 + Math.sin(phase) * 0.35 * row, 0, -0.25); this.hero.armL.rotation.set(-1.25 - Math.sin(phase) * 0.35 * row, 0, 0.25); }
    for (const g of this.gates) { g.mesh.visible = g.at > at - 8 && g.at < at + 70; g.mesh.position.set(g.x, this.height(g.x, g.at), -g.at); }
    for (const r of this.rocks) { const seen = r.at > at - 8 && r.at < at + 70; r.mesh.visible = seen; r.mesh.position.set(r.x, 0, -r.at); if (r.rig) { r.rig.root.visible = seen; r.rig.root.position.set(r.x, 0.62, -r.at); if (seen) poseFauna(r.rig, time + r.at, 0, r.hit ? 1 : 0); } }
    const near = this.swells.filter((s) => !s.hit && this.gap(s, x, at) < 24).sort((a, b) => this.gap(a, x, at) - this.gap(b, x, at))[0];
    this.arrow.visible = !!near && !this.over && this.sunk <= 0;
    if (near) { this.arrow.position.set(x + Math.sin(near.angle) * 3, mid + 1.5, -at - Math.cos(near.angle) * 3); this.arrow.rotation.y = -near.angle; const ok = Math.abs(this.heading - near.angle) < KAYAK.bow; this.arrow.scale.setScalar(ok ? 1.3 : 0.9 + Math.sin(time * 10) * 0.12); }
    this.camera.position.set(x * 0.8, 3.9 + mid * 0.4, -at + 7.4);
    this.camera.lookAt(x * 0.86, 0.7, -at - 7);
  }
  protected action() { return "Remar"; }
  protected meter() { return { value: this.breath, from: 0, to: 0, label: "Aliento" }; }
  protected stats() { return [{ label: "Puntos", value: String(this.points) }, { label: "Olas", value: String(this.waves) }, { label: "Equilibrio", value: `${Math.max(0, Math.round(this.balance * 100))} %` }, { label: "Meta", value: `${Math.max(0, Math.ceil(KAYAK.length - this.at))} m` }]; }
}
