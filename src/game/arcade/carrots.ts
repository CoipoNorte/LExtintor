import * as THREE from "three";
import { Arcade, clamp, pick, plantTree, rand, type ArcadeHost } from "./stage";

/**
 * Cosecha de zanahorias: asoman al azar por los surcos y se arrancan pasando
 * el dedo por encima. Un toque no vale: hay que hacer el gesto. Las reglas van
 * aparte del dibujo para poder probarlas.
 */
export type Crop = "carrot" | "gold" | "mole";
export const HARVEST = { seconds: 45, basket: 10, /** Recorrido mínimo del gesto, en alturas de pantalla. */ stroke: 0.055, reach: 0.075, /** Seguidas que revuelven la tierra, y lo que dura. */ chain: 8, fever: 5 };
export interface Point { x: number; y: number }

/** Distancia de un punto al tramo que acaba de recorrer el dedo. */
export function strokeDistance(a: Point, b: Point, p: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(a.x + dx * t - p.x, a.y + dy * t - p.y);
}
/** Qué asoma y cuánto aguanta fuera, cada vez con más prisa. */
export function nextCrop(time: number, random = Math.random, fever = false): { kind: Crop; stay: number; wait: number } {
  const level = clamp(time / HARVEST.seconds, 0, 1);
  const dice = random();
  // Tierra revuelta: salen a montones y el topo se aparta.
  if (fever) return { kind: dice < 0.12 ? "gold" : "carrot", stay: 1.7 + random() * 0.4, wait: 0.2 };
  return {
    kind: dice < 0.07 ? "gold" : dice < 0.13 + level * 0.12 && time > 6 ? "mole" : "carrot",
    stay: 2.7 - level * 1.1 + random() * 0.5,
    wait: 0.72 - level * 0.4 + random() * 0.14,
  };
}
export const basketsOf = (carrots: number) => Math.floor(carrots / HARVEST.basket);

interface Hole { x: number; z: number; crop: Crop | null; age: number; stay: number; mesh: THREE.Group; carrot: THREE.Group; gold: THREE.Group; mole: THREE.Group }
interface Flying { mesh: THREE.Group; t: number; from: THREE.Vector3; to: THREE.Vector3; spin: number }

export class CarrotHarvest extends Arcade {
  readonly id = "carrots" as const;
  private holes: Hole[] = [];
  private flying: Flying[] = [];
  private left = HARVEST.seconds;
  private wait = 0.7;
  private picked = 0;
  private streak = 0;
  private chain = 0;
  private fever = 0;
  private best = 0;
  private last: Point | null = null;
  private path = 0;
  /** Cursor de teclado y mando. */
  private cursor: Point = { x: 0, y: 0 };
  private trail: THREE.Mesh[] = [];
  private pile: THREE.Group[] = [];
  private hinted = 0;

  constructor(host: ArcadeHost) {
    super(host, "#cfe6dc", [22, 48]);
    this.frame = { v: 44, h: 37 };
    const { builder: b } = host;
    this.camera.position.set(0, 8.4, 7.6);
    this.camera.lookAt(0, 0, 0.15);
    this.bake((g) => {
      b.box(g, 0, -1, -6, 70, 2, 40, "#86a655");
      b.box(g, 0, 0.01, -0.4, 8.2, 0.06, 7.8, "#8a6240");
      for (let i = 0; i < 5; i++) {
        const z = -3.5 + i * 1.55;
        const row = b.cylinder(g, 0, 0.02, z, 0.44, 7.7, "#6e4a2f"); row.rotation.z = Math.PI / 2; row.scale.x *= 0.5;
        for (let k = 0; k < 13; k++) b.sphere(g, -3.7 + k * 0.62 + rand(-0.1, 0.1), 0.2, z + rand(-0.2, 0.2), rand(0.06, 0.12), k % 2 ? "#7d5738" : "#5f3f28", 0.6);
      }
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.box(g, s * 4.5, 0.35, -4.2 + i * 1.3, 0.1, 0.7, 0.1, "#a9794c");
      for (const s of [-1, 1]) for (const y of [0.3, 0.56]) b.box(g, s * 4.5, y, -0.3, 0.06, 0.08, 8, "#c0905e");
      for (let i = 0; i < 18; i++) plantTree(b, g, -17 + i * 2, 0, -8 - (i % 3) * 1.6, 1 + (i % 4) * 0.2, i);
      // Espantapájaros: brazos abiertos, sombrero de paja y remiendos.
      b.box(g, 0, 1, -5.3, 0.1, 2, 0.1, "#8a6240"); b.box(g, 0, 1.25, -5.3, 1.7, 0.09, 0.09, "#8a6240");
      b.box(g, 0, 1.05, -5.28, 0.72, 0.8, 0.28, "#c9605a"); b.box(g, 0.16, 0.95, -5.12, 0.2, 0.2, 0.03, "#f0d58c");
      b.sphere(g, 0, 1.75, -5.28, 0.32, "#ecd2a0"); b.cylinder(g, 0, 1.96, -5.28, 0.55, 0.05, "#d8a94e"); b.taper(g, 0, 2.14, -5.28, 0.3, 0.2, 0.34, "#e2b75e", 10);
      for (const s of [-1, 1]) { b.sphere(g, s * 0.11, 1.8, -4.99, 0.045, "#2b211a"); b.sphere(g, s * 0.86, 1.25, -5.3, 0.13, "#e8c878", 0.8); }
    });
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) this.holes.push(this.makeHole(-3 + c * 1.5 + (r % 2 ? 0.3 : -0.3), -3.5 + r * 1.55));
    for (let i = 0; i < 3; i++) this.makeBasket(-1.7 + i * 1.7, 4.25);
    const dot = this.keep(new THREE.SphereGeometry(0.11, 8, 6));
    for (let i = 0; i < 9; i++) {
      const mesh = new THREE.Mesh(dot, this.keep(new THREE.MeshBasicMaterial({ color: "#fffdf0", transparent: true, opacity: 0, depthTest: false })));
      mesh.renderOrder = 9;
      this.trail.push(mesh);
      this.scene.add(mesh);
    }
    this.hint = "Desliza el dedo por encima para arrancarlas. Ocho sin fallar revuelven la tierra.";
    this.say("Con decisión y hacia arriba, que la tierra no muerde.", true);
  }

  private makeHole(x: number, z: number): Hole {
    const { builder: b } = this.host;
    const root = (g: THREE.Group, body: string, ring: string, leaf: string, k = 1) => {
      b.taper(g, 0, 0, 0, 0.03 * k, 0.21 * k, 0.9 * k, body, 10);
      for (const y of [-0.12, 0.08, 0.26]) b.cylinder(g, 0, y * k, 0, (0.13 + (y + 0.12) * 0.2) * k, 0.02, ring);
      for (let i = 0; i < 6; i++) { const a = i * 1.05; const l = b.sphere(g, Math.cos(a) * 0.13 * k, 0.68 * k, Math.sin(a) * 0.13 * k, 0.13 * k, i % 2 ? leaf : "#7fae52", 2.3); l.rotation.set(Math.sin(a) * 0.4, 0, -Math.cos(a) * 0.4); }
    };
    const mesh = new THREE.Group();
    const carrot = this.bake((g) => root(g, "#ef8a33", "#d8742a", "#5f9443"), mesh);
    const gold = this.bake((g) => { root(g, "#f7c93d", "#e0a822", "#8bb060", 1.28); b.sphere(g, 0.1, 0.3, 0.2, 0.06, "#fff6cf"); }, mesh);
    const mole = this.bake((g) => {
      b.sphere(g, 0, 0.1, 0, 0.36, "#5d4a48", 1.1); b.sphere(g, 0, 0.12, 0.27, 0.15, "#7a6460"); b.sphere(g, 0, 0.16, 0.4, 0.06, "#ee9aa5");
      for (const s of [-1, 1]) { b.sphere(g, s * 0.13, 0.27, 0.28, 0.03, "#1f1717"); b.sphere(g, s * 0.3, 0.02, 0.24, 0.1, "#ee9aa5", 0.6); }
      b.sphere(g, 0, 0.44, 0, 0.27, "#d8a94e", 0.5); b.cylinder(g, 0, 0.36, 0, 0.42, 0.04, "#e2b75e");
    }, mesh);
    mesh.position.set(x, -1, z);
    mesh.visible = false;
    this.scene.add(mesh);
    return { x, z, crop: null, age: 0, stay: 2, mesh, carrot, gold, mole };
  }

  private makeBasket(x: number, z: number) {
    const { builder: b } = this.host;
    const holder = this.bake((g) => {
      b.taper(g, 0, 0.3, 0, 0.5, 0.66, 0.6, "#c0905e", 14); b.cylinder(g, 0, 0.6, 0, 0.7, 0.09, "#a9794c"); b.cylinder(g, 0, 0.34, 0, 0.61, 0.06, "#a9794c"); b.cylinder(g, 0, 0.63, 0, 0.56, 0.04, "#6b4a30");
    });
    holder.position.set(x, 0, z);
    const load = this.bake((g) => { for (let i = 0; i < 9; i++) { const a = i * 0.7; const c = b.taper(g, Math.cos(a) * 0.3, 0.78, Math.sin(a) * 0.3, 0.1, 0.03, 0.5, "#ef8a33", 8); c.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); b.sphere(g, Math.cos(a) * 0.5, 0.75, Math.sin(a) * 0.5, 0.1, "#6fa04a"); } }, holder);
    load.scale.setScalar(0.001);
    this.pile.push(load);
  }

  /** Punto del suelo en la pantalla, en alturas de pantalla desde el centro. */
  private onScreen(x: number, y: number, z: number): Point {
    const p = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: p.x * this.camera.aspect / 2, y: -p.y / 2 };
  }

  protected play(dt: number) {
    const { input } = this;
    if (!this.over) {
      this.left = Math.max(0, this.left - dt);
      this.fever = Math.max(0, this.fever - dt);
      if ((this.wait -= dt) <= 0) this.sprout();
      if (this.time > 7 && this.picked > 0) this.hint = null;
    }
    // El dedo manda; sin él, el cursor se mueve con las flechas y el botón arranca.
    let now = input.at;
    if (!now && (input.move.x || input.move.y || input.held)) {
      this.cursor.x = clamp(this.cursor.x + input.move.x * dt * 0.95, -this.camera.aspect / 2, this.camera.aspect / 2);
      this.cursor.y = clamp(this.cursor.y - input.move.y * dt * 0.95, -0.45, 0.45);
      now = { ...this.cursor };
    }
    if (now && input.held && !this.over) {
      if (this.last) {
        const step = Math.hypot(now.x - this.last.x, now.y - this.last.y);
        this.path = step > 0.0015 ? this.path + step : Math.max(0, this.path - dt * 0.12);
        if (step > 0.0015 && this.path >= HARVEST.stroke) this.pull(this.last, now);
      }
      this.last = { ...now };
    } else { this.last = null; this.path = 0; }
    this.showTrail(now, dt);
    for (const hole of this.holes) this.grow(hole, dt);
    this.flying = this.flying.filter((f) => {
      f.t += dt * 1.7;
      const k = Math.min(1, f.t);
      f.mesh.position.lerpVectors(f.from, f.to, k);
      f.mesh.position.y += Math.sin(k * Math.PI) * 2.3;
      f.mesh.rotation.set(k * f.spin, 0, k * f.spin * 0.6);
      f.mesh.scale.setScalar(1 - k * 0.35);
      if (k < 1) return true;
      f.mesh.removeFromParent();
      this.host.sfx("pickup", 0.35);
      return false;
    });
    this.pile.forEach((load, i) => {
      const goal = clamp((this.picked - i * HARVEST.basket) / HARVEST.basket, 0.001, 1);
      load.scale.setScalar(load.scale.x + (goal - load.scale.x) * Math.min(1, dt * 6));
    });
    if (!this.over && this.left === 0) this.end();
  }

  private sprout() {
    const free = this.holes.filter((h) => !h.crop);
    const next = nextCrop(this.time, Math.random, this.fever > 0);
    this.wait = next.wait;
    if (!free.length) return;
    const hole = pick(free);
    Object.assign(hole, { crop: next.kind, stay: next.stay, age: 0 });
    hole.mesh.visible = true;
    hole.carrot.visible = next.kind === "carrot";
    hole.gold.visible = next.kind === "gold";
    hole.mole.visible = next.kind === "mole";
    this.burst(hole.x, 0.2, hole.z, ["#6e4a2f", "#8a6240"], 4, 1, 0.06);
  }

  private grow(hole: Hole, dt: number) {
    if (!hole.crop) return;
    hole.age += dt;
    const out = Math.min(1, hole.age / 0.28) * Math.min(1, Math.max(0, (hole.stay - hole.age) / 0.3));
    hole.mesh.position.set(hole.x, -0.75 + out * 0.8, hole.z);
    hole.mesh.rotation.z = Math.sin(this.time * 7 + hole.x) * 0.09 * out;
    if (hole.age < hole.stay) return;
    if (hole.crop !== "mole" && !this.over && this.fever === 0) { this.streak = 0; this.chain = Math.floor(this.chain / 2); }
    hole.crop = null;
    hole.mesh.visible = false;
  }

  private pull(a: Point, b: Point) {
    for (const hole of this.holes) {
      if (!hole.crop || hole.age < 0.12) continue;
      if (strokeDistance(a, b, this.onScreen(hole.x, 0.45, hole.z)) > HARVEST.reach) continue;
      const { crop } = hole;
      hole.crop = null;
      hole.mesh.visible = false;
      this.burst(hole.x, 0.3, hole.z, ["#6e4a2f", "#8a6240", "#5f3f28"], 9, 2, 0.08);
      if (crop === "mole") {
        this.streak = this.chain = 0;
        this.left = Math.max(0, this.left - 2);
        this.host.sfx("thud", 0.6);
        this.host.buzz(40);
        this.note("¡Era el topo! −2 s", false);
        this.say(pick(["Perdón, señor topo. Bonito sombrero.", "Ese vive aquí. No va en la canasta."]), true);
        continue;
      }
      const before = basketsOf(this.picked);
      this.picked += crop === "gold" ? 3 : 1;
      this.streak++;
      this.best = Math.max(this.best, this.streak);
      if (this.fever === 0) this.chain++;
      this.host.sfx(crop === "gold" ? "cheese" : "hit", 0.45);
      this.host.buzz(crop === "gold" ? 24 : 9);
      const mesh = (crop === "gold" ? hole.gold : hole.carrot).clone();
      mesh.visible = true;
      this.scene.add(mesh);
      const slot = Math.min(2, before);
      this.flying.push({ mesh, t: 0, from: new THREE.Vector3(hole.x, 0.4, hole.z), to: new THREE.Vector3(-1.7 + slot * 1.7, 0.8, 4.25), spin: rand(5, 9) });
      const now = basketsOf(this.picked);
      if (now > before && now <= 3) { this.note(now === 3 ? "¡Tres canastas!" : `¡Canasta ${now} llena!`); this.host.sfx("clear", 0.5); }
      else if (this.fever > 0 && this.streak % 10 === 0) this.note(`¡${this.streak} seguidas!`);
      else if (crop === "gold") this.note("¡Zanahoria dorada! +3");
      if (this.chain >= HARVEST.chain) this.stir();
    }
  }

  /** Premio a la buena mano: la huerta entera se pone a brotar. */
  private stir() {
    this.chain = 0;
    this.fever = HARVEST.fever;
    this.wait = 0;
    this.host.sfx("boom", 0.45);
    this.host.buzz([20, 40, 20]);
    for (const row of [0, 2, 4]) this.burst(0, 0.3, this.holes[row * 5].z, ["#6e4a2f", "#8a6240", "#ef8a33"], 10, 3.4, 0.09);
    this.note("¡Tierra revuelta! ¡Todas!", true, 1.6);
    this.say(pick(["¡Salen solas! ¡No des abasto!", "¡Hasta el topo se ha apartado!"]), true);
  }

  private showTrail(now: Point | null, dt: number) {
    for (const dot of this.trail) { const m = dot.material as THREE.MeshBasicMaterial; m.opacity = Math.max(0, m.opacity - dt * 3.4); }
    if (!now) return;
    const dot = this.trail[this.hinted++ % this.trail.length];
    dot.position.set((now.x * 4) / this.camera.aspect, -now.y * 2, 0.5).unproject(this.camera);
    const dir = dot.position.sub(this.camera.position).normalize();
    dot.position.copy(this.camera.position).addScaledVector(dir, 6);
    (dot.material as THREE.MeshBasicMaterial).opacity = this.input.held ? 0.75 : 0.45;
  }

  private end() {
    const record = this.host.keep("carrots", this.picked);
    const full = Math.min(3, basketsOf(this.picked));
    this.host.reward?.("carrots", full);
    this.finish(`${this.picked} zanahorias, ${full === 1 ? "una canasta" : `${full} canastas`}.${record ? " ¡Récord de la huerta!" : ""}`, full > 0);
    this.say(full ? "Las canastas te esperan junto a la cerca. En un mantel quedan de foto." : "Diez hacen una canasta. La tierra sigue llena: ¿otra?", true);
  }
  protected meter() { return { value: this.fever > 0 ? this.fever / HARVEST.fever : this.chain / HARVEST.chain, from: 0, to: 0, label: this.fever > 0 ? "¡Tierra revuelta!" : "Buena mano" }; }
  protected action() { return "Arrancar"; }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Zanahorias", value: String(this.picked) }, { label: "Mejor", value: String(Math.max(this.host.best.carrots ?? 0, this.picked)) }]; }
}
