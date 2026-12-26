import * as THREE from "three";
import { Arcade, pick, type ArcadeHost } from "./stage";
import { tasteOf } from "./tastingLines";

/** El sándwich imposible: cada capa pasa de largo y hay que soltarla justo encima. Lo que sobresale, se cae. */
export const STACK = { width: 2.6, thick: 0.3, perfect: 0.09, swing: 3.1, speed: 2.1 };
export interface Slab { x: number; w: number }
/** Dónde queda la capa al soltarla. Null si no pisa nada. */
export function land(below: Slab, x: number, w: number): { slab: Slab; perfect: boolean; lost: number } | null {
  if (Math.abs(x - below.x) < STACK.perfect) return { slab: { x: below.x, w: Math.min(STACK.width, below.w + 0.08) }, perfect: true, lost: 0 };
  const from = Math.max(x - w / 2, below.x - below.w / 2);
  const to = Math.min(x + w / 2, below.x + below.w / 2);
  if (to - from < 0.12) return null;
  return { slab: { x: (from + to) / 2, w: to - from }, perfect: false, lost: w - (to - from) };
}
const LAYERS: Array<{ name: string; color: string; edge: string; thick: number }> = [
  { name: "queso", color: "#f2c33c", edge: "#e0aa24", thick: 0.2 }, { name: "tomate", color: "#d9402f", edge: "#f08a72", thick: 0.24 }, { name: "lechuga", color: "#7fb255", edge: "#5f943f", thick: 0.18 },
  { name: "pan", color: "#dca562", edge: "#b97f42", thick: 0.36 }, { name: "palta", color: "#a9c45a", edge: "#5a7a35", thick: 0.24 }, { name: "beterraga", color: "#9a3560", edge: "#b85580", thick: 0.22 }, { name: "zanahoria", color: "#ef8a33", edge: "#d8742a", thick: 0.2 },
];

export class SandwichTower extends Arcade {
  readonly id = "stack" as const;
  private slabs: Slab[] = [{ x: 0, w: STACK.width }];
  private top = 0.42;
  private layers = 0;
  /** Colores de lo que lleva, de abajo arriba: es el que se prueba al final. */
  private filling: string[] = [];
  private perfects = 0;
  private run = 0;
  private live: { mesh: THREE.Group; kind: (typeof LAYERS)[number]; phase: number } | null = null;
  private falling: { mesh: THREE.Group; to: number; vy: number } | null = null;
  private scraps: Array<{ mesh: THREE.Group; vx: number; vy: number }> = [];
  private queued = false;
  private eye = 0;
  private wobble = 0;
  private tower = new THREE.Group();

  constructor(host: ArcadeHost) {
    super(host, "#cfe3d2", [20, 46]);
    this.frame = { v: 40, h: 34 };
    const { builder: b } = host;
    this.bake((g) => {
      b.box(g, 0, -1.2, -9, 60, 2, 34, "#8fae5f");
      b.soft(g, 0, -0.12, 0, 7, 0.24, 3.4, "#b98350", 0.06);
      for (const x of [-3, 3]) for (const z of [-1.2, 1.2]) b.box(g, x, -1.2, z, 0.22, 2, 0.22, "#8a5a38");
      for (let i = 0; i < 7; i++) b.box(g, -3 + i, 0.012, 1.1, 0.5, 0.01, 1, i % 2 ? "#fffaf0" : "#d9483b");
      b.cylinder(g, 0, 0.04, 0, 1.9, 0.07, "#fffaf0"); b.cylinder(g, 0, 0.085, 0, 1.6, 0.02, "#8fc0e0");
      b.cylinder(g, -2.7, 0.35, 0.5, 0.26, 0.6, "#d9705a"); b.cylinder(g, 2.7, 0.3, 0.4, 0.22, 0.5, "#e8b83f");
      // Un muro de árboles y farolillos hasta muy arriba: así se nota la altura.
      for (let i = 0; i < 14; i++) { b.sphere(g, -14 + i * 2.2, 1.6 + (i % 3) * 0.6, -7 - (i % 2) * 2, 1.7, i % 2 ? "#7fa857" : "#6f9a4c", 0.9); b.cylinder(g, -14 + i * 2.2, 0, -7, 0.18, 2, "#7a5638"); }
      for (let k = 0; k < 9; k++) { b.sphere(g, (k % 2 ? 5 : -5) + (k % 3), 5 + k * 1.5, -8, 0.9, "#fffdf6", 0.5); b.sphere(g, (k % 2 ? 6 : -4.2) + (k % 3), 5.1 + k * 1.5, -8, 0.65, "#fffdf6", 0.5); }
    });
    this.scene.add(this.tower);
    const base = this.slice({ name: "pan", color: "#dca562", edge: "#b97f42", thick: 0.42 }, STACK.width);
    base.position.y = 0.1 + 0.21;
    this.top = 0.52;
    this.spawn();
    this.hint = "Toca cuando la capa esté justo encima.";
    this.tell(this.host.cook ?? "Pimienta", "¡El sándwich más alto del campamento! Nadie lo ha pedido. Eso es lo mejor.");
  }
  private slice(kind: (typeof LAYERS)[number], w: number, parent: THREE.Object3D = this.tower) {
    const { builder: b } = this.host;
    const holder = this.bake((g) => {
      b.soft(g, 0, 0, 0, w, kind.thick, 1.7, kind.color, 0.05);
      b.soft(g, 0, -kind.thick * 0.18, 0, w + 0.05, kind.thick * 0.4, 1.76, kind.edge, 0.04);
      if (kind.name === "lechuga") for (let i = 0; i < Math.ceil(w * 4); i++) b.sphere(g, -w / 2 + (i + 0.5) * 0.25, 0, 0.86, 0.13, i % 2 ? kind.color : "#93c266", 0.5);
      if (kind.name === "tomate") for (let i = 0; i < Math.ceil(w * 2.5); i++) b.sphere(g, -w / 2 + (i + 0.5) * 0.4, 0, 0.85, 0.04, "#fbe28a");
      if (kind.name === "queso") for (let i = 0; i < Math.ceil(w * 1.6); i++) b.taper(g, -w / 2 + (i + 0.5) * 0.6, -0.12, 0.84, 0.02, 0.12, 0.24, kind.color, 5);
    }, parent);
    return holder;
  }
  private spawn() {
    const kind = LAYERS[(this.layers * 3 + (this.layers >> 2)) % LAYERS.length];
    const mesh = this.slice(kind, this.slabs[this.slabs.length - 1].w);
    this.live = { mesh, kind, phase: this.layers % 2 ? 0 : Math.PI };
  }
  tap() { if (this.over) super.tap(); else this.queued = true; }
  protected action() { return "¡Suelta!"; }

  protected play(dt: number) {
    const { live, falling } = this;
    const below = this.slabs[this.slabs.length - 1];
    this.eye += (Math.max(0, this.top - 1.6) - this.eye) * Math.min(1, dt * 3);
    this.camera.position.set(Math.sin(this.time * 0.25) * 0.5, 2.6 + this.eye, 9.4);
    this.camera.lookAt(0, 1.55 + this.eye, 0);
    this.wobble = Math.max(0, this.wobble - dt * 1.6);
    this.tower.rotation.z = Math.sin(this.time * 9) * 0.014 * this.wobble * Math.min(1.8, this.layers / 6);
    if (live && !falling && !this.over) {
      live.phase += dt * Math.min(4.6, STACK.speed + this.layers * 0.12);
      live.mesh.position.set(Math.cos(live.phase) * STACK.swing, this.top + 1.1, 0);
      if (this.input.pressed || this.queued) this.falling = { mesh: live.mesh, to: this.top + live.kind.thick / 2, vy: 0 };
    }
    this.queued = false;
    if (falling && live) {
      falling.vy -= 26 * dt;
      falling.mesh.position.y += falling.vy * dt;
      if (falling.mesh.position.y <= falling.to) this.settle(below, live, falling.mesh.position.x);
    }
    this.scraps = this.scraps.filter((s) => { s.vy -= 12 * dt; s.mesh.position.x += s.vx * dt; s.mesh.position.y += s.vy * dt; s.mesh.rotation.z -= s.vx * dt; if (s.mesh.position.y > -4) return true; s.mesh.removeFromParent(); return false; });
  }
  private settle(below: Slab, live: NonNullable<typeof this.live>, x: number) {
    const spot = land(below, x, below.w);
    this.falling = this.live = null;
    live.mesh.removeFromParent();
    if (!spot) {
      const whole = this.slice(live.kind, below.w);
      whole.position.set(x, this.top + 0.2, 0);
      this.scraps.push({ mesh: whole, vx: Math.sign(x - below.x) * 2, vy: 1 });
      this.end();
      return;
    }
    const kept = this.slice(live.kind, spot.slab.w);
    kept.position.set(spot.slab.x, this.top + live.kind.thick / 2, 0);
    this.slabs.push(spot.slab);
    this.top += live.kind.thick;
    this.layers++;
    this.filling.push(live.kind.color);
    if (spot.perfect) {
      this.perfects++; this.run++;
      this.host.sfx("pickup", 0.6); this.host.buzz(12);
      this.note(this.run > 1 ? `¡Perfecto × ${this.run}!` : "¡Perfecto!", true, 0.9);
      this.burst(spot.slab.x, this.top, 0.9, ["#fff3c4", live.kind.color], 10, 1.8, 0.06);
    } else {
      this.run = 0; this.wobble = 1;
      this.host.sfx("thud", 0.4);
      const side = Math.sign(x - below.x);
      const bit = this.slice(live.kind, spot.lost);
      bit.position.set(spot.slab.x + side * (spot.slab.w + spot.lost) / 2, this.top - live.kind.thick / 2, 0);
      this.scraps.push({ mesh: bit, vx: side * 1.6, vy: 1.4 });
    }
    if (this.layers > 2) this.hint = null;
    if (this.layers === 10) this.tell(this.host.cook ?? "Pimienta", "¡Diez! Que nadie respire cerca.");
    this.spawn();
  }
  /** Capas, más una por cada dos perfectas. */
  private get score() { return this.layers + Math.floor(this.perfects / 2); }
  private end() {
    const record = this.host.keep("stack", this.score);
    this.finish(`${this.layers} capas, ${this.perfects} perfectas.${record && this.layers ? " ¡El más alto hasta hoy!" : ""}`, this.layers >= 5);
    this.taste("sandwich", tasteOf(this.layers, [3, 7, 12]), this.filling);
    this.tell(this.host.cook ?? "Pimienta", pick(["Se ha caído con mucha dignidad.", "Lo de arriba era decoración. ¡A comer!", "Garbanzo ya viene. Lo ha olido."]));
  }
  protected stats() { return [{ label: "Capas", value: String(this.layers) }, { label: "Perfectas", value: String(this.perfects) }, { label: "Mejor", value: String(Math.max(this.host.best.stack ?? 0, this.score)) }]; }
}
