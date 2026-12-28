import * as THREE from "three";
import { strokeDistance, type Point } from "./carrots";
import { Arcade, clamp, pick, rand, type ArcadeHost } from "./stage";
import { tasteOf } from "./tastingLines";

/**
 * A cortar: en la cocina todo sale volando y se corta en el aire de un gesto.
 * Cazuela canta pedidos; lo que no es comida, no se toca.
 */
export type Veg = "carrot" | "tomato" | "onion" | "pumpkin" | "pepper" | "cheese" | "ladle";
export const CHOP = { seconds: 50, reach: 0.085, stroke: 0.03, gravity: 7.6, combo: 3, order: 6 };
const VEGS: Record<Exclude<Veg, "ladle">, { name: string; many: string; skin: string; flesh: string; shape: [number, number]; points: number }> = {
  carrot: { name: "zanahoria", many: "zanahorias", skin: "#ef8a33", flesh: "#f9b566", shape: [0.62, 0.2], points: 1 },
  tomato: { name: "tomate", many: "tomates", skin: "#d9402f", flesh: "#f08a72", shape: [0.36, 0.34], points: 1 },
  onion: { name: "cebolla", many: "cebollas", skin: "#b06a8c", flesh: "#f7e6ee", shape: [0.34, 0.36], points: 1 },
  pumpkin: { name: "zapallo", many: "zapallos", skin: "#e0812a", flesh: "#f7c85a", shape: [0.52, 0.42], points: 2 },
  pepper: { name: "pimentón", many: "pimentones", skin: "#4f9a4a", flesh: "#cfe59a", shape: [0.34, 0.4], points: 1 },
  cheese: { name: "queso", many: "quesos", skin: "#f2c33c", flesh: "#fbe28a", shape: [0.42, 0.34], points: 4 },
};
const KINDS = ["carrot", "tomato", "onion", "pumpkin", "pepper"] as const;
/** Qué sale y cada cuánto: primero de a poco, al final a puñados. */
export function nextWave(time: number, random = Math.random): { items: Veg[]; wait: number } {
  const level = clamp(time / CHOP.seconds, 0, 1);
  const count = 1 + Math.floor(random() * (1.6 + level * 2.6));
  const items = Array.from({ length: count }, (): Veg => { const d = random(); return d < 0.05 ? "cheese" : d < 0.12 + level * 0.1 && time > 6 ? "ladle" : KINDS[Math.floor(random() * KINDS.length)]; });
  return { items, wait: 1.35 - level * 0.45 + random() * 0.25 };
}

interface Flying { kind: Veg; mesh: THREE.Group; halves: THREE.Group[]; x: number; y: number; vx: number; vy: number; spin: number; cut: number; dir: number }

export class ChopShop extends Arcade {
  readonly id = "chop" as const;
  private left = CHOP.seconds;
  private wait = 0.8;
  private items: Flying[] = [];
  private score = 0;
  private last: Point | null = null;
  private path = 0;
  private streak = 0;
  private streakTime = 0;
  private cursor: Point = { x: 0, y: 0 };
  private trail: THREE.Mesh[] = [];
  private mark = 0;
  private order: { kind: Exclude<Veg, "ladle" | "cheese">; left: number };
  private served = 0;
  private half = new THREE.SphereGeometry(1, 18, 12, 0, Math.PI);
  private face = new THREE.CircleGeometry(1, 20);

  constructor(host: ArcadeHost) {
    super(host, "#f0d9ae", [18, 40]);
    this.frame = { v: 44, h: 38 };
    this.keep(this.half);
    this.keep(this.face);
    const { builder: b } = host;
    this.camera.position.set(0, 2.2, 8.4);
    this.camera.lookAt(0, 1.8, 0);
    this.bake((g) => {
      b.box(g, 0, 3, -3.2, 26, 12, 0.3, "#ead9b5");
      for (let i = 0; i < 13; i++) for (let k = 0; k < 3; k++) b.box(g, -9 + i * 1.5, 0.4 + k * 0.72, -3.02, 1.42, 0.66, 0.05, (i + k) % 2 ? "#f7efdc" : "#8fb5ad");
      b.soft(g, 0, -1.5, 0.2, 16, 0.4, 4.4, "#a9794c", 0.08); b.box(g, 0, -3, 0.2, 15.4, 2.6, 4, "#8a5a38");
      b.soft(g, 0, -1.22, 1, 4.6, 0.16, 2, "#dcb580", 0.06); b.cylinder(g, 2, -1.13, 1, 0.14, 0.02, "#8a5a38");
      for (const x of [-5.4, 5.2]) { b.cylinder(g, x, -0.85, 0, 0.8, 0.9, x < 0 ? "#c0563f" : "#5f8f8a"); b.cylinder(g, x, -0.38, 0, 0.86, 0.08, "#e9e2d0"); b.sphere(g, x, -0.24, 0, 0.1, "#3a2a22"); for (const s of [-1, 1]) b.box(g, x + s * 0.9, -0.7, 0, 0.26, 0.1, 0.24, "#3a2a22"); }
      b.box(g, 0, 4.6, -2.9, 9, 0.12, 0.12, "#8a5a38");
      for (let i = 0; i < 7; i++) { const x = -3.9 + i * 1.3; b.cylinder(g, x, 4.25, -2.8, 0.03, 0.6, "#7a6a5a"); if (i % 2) { const pan = b.cylinder(g, x, 3.6, -2.75, 0.44, 0.1, "#4a4a50"); pan.rotation.x = Math.PI / 2; } else for (let k = 0; k < 4; k++) b.sphere(g, x + (k % 2 ? 0.1 : -0.1), 3.9 - k * 0.16, -2.75, 0.12, i % 4 ? "#f7e6ee" : "#d9402f"); }
      for (let i = 0; i < 4; i++) { b.cylinder(g, -3.2 + i * 0.6, -0.95, -1.3, 0.2, 0.7, ["#e8b83f", "#7fae55", "#d9705a", "#f3e6d0"][i]); b.cylinder(g, -3.2 + i * 0.6, -0.57, -1.3, 0.21, 0.08, "#8a5a38"); }
    });
    const dot = this.keep(new THREE.SphereGeometry(0.07, 8, 6));
    for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(dot, this.keep(new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0, depthTest: false }))); m.renderOrder = 9; this.trail.push(m); this.scene.add(m); }
    this.order = this.nextOrder();
    this.hint = "Desliza para cortar en el aire. ¡El cucharón no se toca!";
    this.tell(this.host.cook ?? "Cazuela", "¡Que vuela, que vuela! Tú corta, que yo tiro.");
  }
  private nextOrder() { return { kind: pick(KINDS), left: CHOP.order }; }

  private paint(color: string) { return this.keep(new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide })); }
  private paints = new Map<string, THREE.MeshLambertMaterial>();
  private tint(color: string) { let m = this.paints.get(color); if (!m) this.paints.set(color, m = this.paint(color)); return m; }
  private make(kind: Veg): { mesh: THREE.Group; halves: THREE.Group[] } {
    const mesh = new THREE.Group();
    if (kind === "ladle") {
      this.bake((g) => { this.host.builder.box(g, 0, 0.35, 0, 0.09, 1.1, 0.07, "#8f969c"); this.host.builder.sphere(g, 0, -0.32, 0.05, 0.28, "#a9b0b6", 0.7); this.host.builder.box(g, 0, 0.82, 0, 0.15, 0.3, 0.1, "#d9483b"); }, mesh);
      return { mesh, halves: [] };
    }
    const v = VEGS[kind];
    const halves = [-1, 1].map((side) => {
      const g = new THREE.Group();
      const shell = new THREE.Mesh(this.half, this.tint(v.skin));
      shell.scale.set(v.shape[1], v.shape[1], v.shape[0]);
      const cut = new THREE.Mesh(this.face, this.tint(v.flesh));
      cut.scale.set(v.shape[1] * 0.96, v.shape[1] * 0.96, 1);
      const core = new THREE.Mesh(this.face, this.tint(v.skin));
      core.scale.set(v.shape[1] * 0.4, v.shape[1] * 0.4, 1); core.position.z = -0.008;
      // Cada mitad es media esfera con su cara de corte.
      shell.rotation.x = 0; shell.scale.set(v.shape[1], v.shape[1], v.shape[0]);
      g.add(shell, cut, core);
      g.rotation.y = side * Math.PI / 2;
      mesh.add(g);
      if (side > 0) { const leaf = new THREE.Mesh(this.half, this.tint("#6f9c4e")); leaf.scale.set(0.05, 0.12, 0.12); leaf.position.z = v.shape[0]; g.add(leaf); }
      return g;
    });
    return { mesh, halves };
  }
  private toss(kind: Veg) {
    const { mesh, halves } = this.make(kind);
    const x = rand(-2.8, 2.8);
    const item: Flying = { kind, mesh, halves, x, y: -1.9, vx: -x * 0.22 + rand(-0.6, 0.6), vy: rand(7.3, 8.6), spin: rand(-2.4, 2.4), cut: -1, dir: 0 };
    this.items.push(item);
    this.scene.add(mesh);
  }
  private onScreen(x: number, y: number): Point { const p = new THREE.Vector3(x, y, 0).project(this.camera); return { x: p.x * this.camera.aspect / 2, y: -p.y / 2 }; }

  protected play(dt: number) {
    const { input } = this;
    if (!this.over) {
      this.left = Math.max(0, this.left - dt);
      if ((this.wait -= dt) <= 0 && this.left > 1.5) { const wave = nextWave(this.time); this.wait = wave.wait; wave.items.forEach((k) => this.toss(k)); this.host.sfx("bow", 0.25); }
      if (this.time > 7) this.hint = null;
    }
    let now = input.at;
    if (!now && (input.move.x || input.move.y || input.held)) {
      this.cursor.x = clamp(this.cursor.x + input.move.x * dt * 1.5, -this.camera.aspect / 2, this.camera.aspect / 2);
      this.cursor.y = clamp(this.cursor.y - input.move.y * dt * 1.5, -0.48, 0.48);
      now = { ...this.cursor };
    }
    if (now && input.held && !this.over) {
      if (this.last) {
        const step = Math.hypot(now.x - this.last.x, now.y - this.last.y);
        this.path = step > 0.002 ? this.path + step : Math.max(0, this.path - dt * 0.3);
        if (step > 0.002 && this.path > CHOP.stroke) this.slice(this.last, now);
      }
      this.last = { ...now };
    } else { this.last = null; this.path = 0; }
    this.streakTime -= dt;
    if (this.streakTime <= 0) this.closeStreak();
    this.showTrail(now, dt);
    this.items = this.items.filter((f) => {
      f.vy -= CHOP.gravity * dt;
      f.x += f.vx * dt; f.y += f.vy * dt;
      f.mesh.position.set(f.x, f.y, 0);
      f.mesh.rotation.z += f.spin * dt;
      if (f.cut >= 0) { f.cut += dt; f.halves.forEach((h, i) => { h.position.x = (i ? 1 : -1) * f.cut * 1.5; h.rotation.x += dt * 3 * (i ? 1 : -1); }); }
      else f.mesh.rotation.x = Math.sin(this.time * 2 + f.spin) * 0.3;
      if (f.y > -2.6 || f.vy > 0) return true;
      f.mesh.removeFromParent();
      return false;
    });
    if (!this.over && this.left === 0) this.end();
  }

  private slice(a: Point, b: Point) {
    for (const f of this.items) {
      if (f.cut >= 0 || strokeDistance(a, b, this.onScreen(f.x, f.y)) > CHOP.reach) continue;
      f.cut = 0;
      f.mesh.rotation.z = Math.atan2(-(b.y - a.y), b.x - a.x) + Math.PI / 2;
      f.mesh.rotation.x = 0;
      f.spin *= 0.3;
      if (f.kind === "ladle") {
        this.score = Math.max(0, this.score - 4);
        this.streak = 0;
        f.vy = -2; f.spin = 9;
        this.host.sfx("thud", 0.7); this.host.buzz(60);
        this.note("¡Clonc! El cucharón, no. −4", false);
        this.tell(this.host.cook ?? "Cazuela", pick(["¡Ese era de mi abuela!", "¡El cucharón es de la casa!", "Eso no lleva piel, corazón. Lleva apellido."]));
        continue;
      }
      const v = VEGS[f.kind];
      f.vy = Math.max(f.vy, 1.6);
      this.score += v.points;
      this.streak++;
      this.streakTime = 0.42;
      this.host.sfx(f.kind === "cheese" ? "cheese" : "hit", 0.4);
      this.host.buzz(10);
      this.burst(f.x, f.y, 0.3, [v.flesh, v.skin], 8, 2.4, 0.07);
      if (f.kind === this.order.kind && --this.order.left === 0) {
        this.score += 8; this.served++;
        this.note(`¡Pedido listo! +8`, true, 1.6);
        this.host.bell();
        this.order = this.nextOrder();
        this.tell(this.host.cook ?? "Cazuela", pick(["¡Oído! Marchando el siguiente.", "Eso es cortar. Lo demás es partir.", "¡A la olla con ellos!"]));
      }
    }
  }
  private closeStreak() {
    if (this.streak >= CHOP.combo) { this.score += this.streak; this.note(`¡${this.streak} de un tajo! +${this.streak}`); this.host.sfx("pickup", 0.6); }
    this.streak = 0;
  }
  private showTrail(now: Point | null, dt: number) {
    for (const dot of this.trail) { const m = dot.material as THREE.MeshBasicMaterial; m.opacity = Math.max(0, m.opacity - dt * 5); }
    if (!now) return;
    const dot = this.trail[this.mark++ % this.trail.length];
    dot.position.set((now.x * 2) / this.camera.aspect, -now.y * 2, 0.5).unproject(this.camera);
    const dir = dot.position.sub(this.camera.position).normalize();
    dot.position.copy(this.camera.position).addScaledVector(dir, 6);
    (dot.material as THREE.MeshBasicMaterial).opacity = this.input.held ? 0.9 : 0.4;
  }
  private end() {
    this.closeStreak();
    const record = this.host.keep("chop", this.score);
    this.finish(`${this.score} puntos y ${this.served === 1 ? "un pedido" : `${this.served} pedidos`}.${record ? " ¡Récord de la cocina!" : ""}`, this.score >= 15);
    this.taste("soup", tasteOf(this.score, [15, 25, 35]));
    this.tell(this.host.cook ?? "Cazuela", this.score >= 35 ? "Tú has nacido con delantal. No me lo discutas." : "Bien, bien. Mañana, sopa de trozos grandes.");
  }
  protected action() { return "Cortar"; }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Puntos", value: String(this.score) }, { label: "Pedido", value: `${this.order.left} ${this.order.left === 1 ? VEGS[this.order.kind].name : VEGS[this.order.kind].many}` }]; }
}
