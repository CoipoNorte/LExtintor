import * as THREE from "three";
import type { Builder } from "../builder";
import { Arcade, clamp, type ArcadeHost } from "./stage";

/**
 * Lo común de las bebidas que se preparan paso a paso (café y matcha): una
 * barra, una cámara que se planta delante de lo que toca en cada paso, los
 * puntos y el vapor. Cada bebida pone sus cacharros y sus gestos.
 */
export interface BrewStep { id: string; name: string; hint: string; action: string }
/** Encuadre de un paso: centro de lo que se usa y a qué distancia se mira. */
export interface Focus { x: number; y: number; far: number; /** Altura de la cámara sobre el centro. */ up?: number }
/** De 0 a 20 según lo lejos que quede de la franja. */
export const grade = (value: number, from: number, to: number, slack = 0.22) => Math.round(20 * Math.max(0, 1 - Math.max(0, from - value, value - to) / slack));

export abstract class BrewBar extends Arcade {
  protected step = 0;
  protected value = 0;
  protected clock = 0;
  protected total = 0;
  protected rest = 0;
  protected queued = false;
  /** Compás: cada vuelta entera es un golpe. */
  protected beat = 0;
  protected hits: number[] = [];
  protected pulse: THREE.Mesh;
  private steam: THREE.Mesh[] = [];
  private view: Focus | null = null;

  protected abstract readonly steps: readonly BrewStep[];
  protected abstract focus(id: string): Focus;
  protected abstract band(id: string): [number, number] | null;
  protected abstract work(id: string, dt: number, press: boolean): void;
  protected abstract dress(id: string, dt: number): void;
  protected abstract close(total: number): string;
  /** Por dónde sale el vapor y cuánto, o null. */
  protected abstract vapor(id: string): { x: number; y: number; z: number; much: number } | null;

  constructor(host: ArcadeHost, sky: string) {
    super(host, sky, [16, 40]);
    this.frame = { v: 34, h: 30 };
    this.shadeAt(0.6, 0.4, 7.5);
    this.pulse = this.part(new THREE.RingGeometry(0.93, 1, 56), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.95, depthTest: false }));
    this.pulse.visible = false;
    this.pulse.renderOrder = 5;
    for (let i = 0; i < 7; i++) this.steam.push(this.part(new THREE.SphereGeometry(0.13, 12, 10), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthWrite: false })));
  }
  protected part(geometry: THREE.BufferGeometry, material: THREE.Material) {
    const mesh = new THREE.Mesh(this.keep(geometry), this.keep(material));
    this.scene.add(mesh);
    return mesh;
  }
  protected get now() { return this.steps[Math.min(this.step, this.steps.length - 1)].id; }
  protected action() { return this.steps[Math.min(this.step, this.steps.length - 1)].action; }
  protected meter() {
    const band = this.rest > 0 ? null : this.band(this.now);
    return band && { value: clamp(this.value, 0, 1), from: band[0], to: band[1], label: this.steps[this.step].name };
  }
  tap() { if (this.over) super.tap(); else this.queued = true; }

  protected play(dt: number) {
    const press = this.input.pressed || this.queued;
    this.queued = false;
    const id = this.now;
    this.look(this.focus(this.over ? "end" : id), dt);
    this.dress(id, dt);
    this.puff(this.vapor(this.over ? "end" : id));
    if (this.over) return;
    if (this.rest > 0) { if ((this.rest -= dt) <= 0) this.advance(); return; }
    this.clock += dt;
    this.work(id, dt, press);
  }
  /** Siempre de frente y con el objeto en el centro, algo por encima de los botones. */
  private look(goal: Focus, dt: number) {
    const up = goal.up ?? 1.35;
    if (!this.view) this.view = { ...goal, up };
    const { view } = this;
    const k = 1 - Math.exp(-dt * 4.5);
    view.x += (goal.x - view.x) * k;
    view.y += (goal.y - view.y) * k;
    view.far += (goal.far - view.far) * k;
    view.up! += (up - view.up!) * k;
    this.camera.position.set(view.x, view.y + view.up!, view.far);
    this.camera.lookAt(view.x, view.y - view.far * 0.045, 0);
  }
  /** Aro que se cierra sobre un punto, para seguir el compás. Devuelve lo lejos que está del golpe. */
  protected ring(x: number, y: number, z: number, dt: number, pace: number, size: number) {
    this.beat += dt * pace;
    const phase = this.beat % 1;
    this.pulse.visible = true;
    this.pulse.position.set(x, y, z);
    this.pulse.lookAt(this.camera.position);
    this.pulse.scale.setScalar(size * (1 + (1 - phase) * 2));
    return Math.min(phase, 1 - phase);
  }
  protected score(points: number, sorry: string) {
    this.total += points;
    this.rest = 1.25;
    this.pulse.visible = false;
    if (points >= 18) { this.note(`¡Perfecto! +${points}`); this.host.sfx("clear", 0.5); this.host.bell(); } else { this.note(points >= 11 ? `Muy bien. +${points}` : `${sorry} +${points}`, points >= 11); this.host.sfx(points >= 11 ? "pickup" : "thud", 0.5); }
  }
  protected reset() { /* cada bebida limpia lo suyo entre pasos */ }
  private advance() {
    this.step++;
    this.value = this.clock = this.beat = 0;
    this.hits = [];
    this.reset();
    if (this.step < this.steps.length) { this.hint = this.steps[this.step].hint; return; }
    const record = this.host.keep(this.id, this.total);
    this.finish(`${this.total} de 100. ${this.close(this.total)}${record ? " ¡Tu mejor taza!" : ""}`, this.total >= 50);
  }
  private puff(from: { x: number; y: number; z: number; much: number } | null) {
    this.steam.forEach((m, i) => {
      const t = (this.time * 0.42 + i / this.steam.length) % 1;
      const material = m.material as THREE.MeshBasicMaterial;
      material.opacity = from ? from.much * 0.34 * (1 - t) * Math.min(1, t * 6) : 0;
      m.visible = !!from;
      if (from) m.position.set(from.x + Math.sin(t * 5 + i) * 0.13, from.y + t * 1.25, from.z);
      m.scale.setScalar(0.45 + t * 1.5);
    });
  }
  protected stats() { return [{ label: "Paso", value: `${Math.min(this.step + 1, this.steps.length)} de ${this.steps.length}` }, { label: "Taza", value: `${this.total}` }, { label: "Mejor", value: String(Math.max(this.host.best[this.id] ?? 0, this.over ? this.total : 0)) }]; }
}

// ------------------------------------------------------------------ cacharros
/** Tarro de cristal con tapa de corcho y algo dentro. */
export function jar(b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, h: number, fill: string) {
  b.lathe(g, x, y, z, [[r * 0.86, 0], [r, h * 0.06], [r, h * 0.7], [r * 0.78, h * 0.86]], fill);
  b.cylinder(g, x, y + h * 0.93, z, r * 0.8, h * 0.15, "#c99a63");
  b.soft(g, x, y + h * 0.4, z + r * 0.97, r * 1.05, h * 0.26, 0.03, "#fff6e2", 0.02);
}
/** Taza o cuenco con grosor: se ve por dentro. */
export function cup(b: Builder, g: THREE.Object3D, x: number, y: number, z: number, foot: number, rim: number, h: number, color: string, inside: string) {
  b.lathe(g, x, y, z, [[0, 0], [foot * 0.8, 0], [foot * 0.86, h * 0.07], [foot, h * 0.12], [rim * 0.92, h * 0.55], [rim, h], [rim * 0.95, h * 1.025], [rim * 0.9, h]], color);
  // La cara de dentro mira al revés que la de fuera.
  b.lathe(g, x, y, z, [[rim * 0.9, h], [rim * 0.83, h * 0.55], [foot * 0.7, h * 0.18], [0.001, h * 0.15]], inside);
}
/** Plato con borde levantado. */
export const saucer = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, color: string) => b.lathe(g, x, y, z, [[0, 0], [r * 0.55, 0], [r * 0.62, 0.02], [r, 0.1], [r * 0.99, 0.125], [r * 0.6, 0.05], [0, 0.04]], color);
/** Hornillo de hierro con parrilla. */
export function burner(b: Builder, g: THREE.Object3D, x: number, z: number) {
  b.lathe(g, x, 0, z, [[0.66, 0], [0.7, 0.05], [0.66, 0.17], [0.58, 0.21], [0.2, 0.19], [0, 0.19]], "#4d4b52");
  b.lathe(g, x, 0.19, z, [[0.2, 0], [0.21, 0.05], [0.13, 0.07], [0, 0.07]], "#c9a24f");
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const bar = b.soft(g, x + Math.cos(a) * 0.4, 0.29, z + Math.sin(a) * 0.4, 0.4, 0.05, 0.07, "#2d2c32", 0.02); bar.rotation.y = -a; }
  b.sphere(g, x + 0.42, 0.1, z + 0.55, 0.07, "#d8a94a", 0.9);
}
/** Mueble, pared de tablas, ventana y estante: el fondo de la barra. */
export function backdrop(b: Builder, g: THREE.Object3D, look: { wall: string; slat: string; wood: string; dark: string; sky: string }, window: number) {
  b.box(g, 0, 3, -2.6, 30, 11, 0.3, look.wall);
  for (let i = 0; i < 23; i++) b.box(g, -14 + i * 1.28, 3, -2.44, 0.035, 11, 0.02, look.slat);
  b.box(g, 0, 0.42, -2.4, 30, 0.84, 0.08, look.slat);
  b.soft(g, 0, -0.14, 0, 19, 0.28, 3.5, look.wood, 0.1);
  for (let i = 0; i < 7; i++) b.box(g, 0, 0.003, -1.5 + i * 0.5, 18.8, 0.004, 0.012, look.dark);
  b.box(g, 0, -1.7, 0.05, 18.6, 2.9, 3.1, look.dark);
  for (let i = 0; i < 9; i++) b.soft(g, -7.6 + i * 1.9, -1.2, 1.62, 1.6, 1.6, 0.06, look.wood, 0.04);
  // Ventana con luz de la mañana.
  b.soft(g, window, 2.5, -2.4, 2.5, 2, 0.14, look.wood, 0.05);
  b.box(g, window, 2.5, -2.31, 2.2, 1.72, 0.02, look.sky);
  b.sphere(g, window - 0.5, 1.9, -2.32, 0.62, "#9fc07a", 0.62).scale.z = 0.03; b.sphere(g, window + 0.55, 1.8, -2.32, 0.7, "#86ad63", 0.55).scale.z = 0.03;
  b.box(g, window, 2.5, -2.28, 0.07, 1.74, 0.04, look.wood); b.box(g, window, 2.6, -2.28, 2.2, 0.07, 0.04, look.wood);
  b.soft(g, window, 1.46, -2.2, 2.7, 0.1, 0.42, look.wood, 0.04);
}
/** Estante con soportes, a la altura que se pida. */
export function shelf(b: Builder, g: THREE.Object3D, x: number, y: number, w: number, wood: string, dark: string) {
  b.soft(g, x, y, -2.12, w, 0.1, 0.62, wood, 0.04);
  for (const s of [-1, 1]) b.soft(g, x + s * (w / 2 - 0.35), y - 0.2, -2.24, 0.08, 0.34, 0.3, dark, 0.03);
}
