import * as THREE from "three";
import { Arcade, clamp, PETALS, pick, plantTree, rand, type ArcadeHost } from "./stage";

/**
 * Encumbrar un volantín: el viento empuja por rachas, las cintas pasan
 * flotando y hay que esquivar nubarrones. Con el botón se da hilo: sube y
 * aguanta la racha.
 */
export const KITE = { seconds: 55, x: 5.2, low: 2.7, high: 7.8, speed: 5.8, reach: 0.95, combo: 5 };
export type Drift = "ribbon" | "gold" | "storm";
export function nextDrift(time: number, random = Math.random): { kind: Drift; y: number; speed: number; wait: number } {
  const level = clamp(time / KITE.seconds, 0, 1);
  const dice = random();
  return { kind: dice < 0.07 ? "gold" : dice < 0.2 + level * 0.14 && time > 5 ? "storm" : "ribbon", y: KITE.low + random() * (KITE.high - KITE.low), speed: 2.4 + level * 2 + random(), wait: 0.85 - level * 0.35 };
}
/** Racha de viento lateral en cada momento, entre −1 y 1. */
export const gust = (time: number) => Math.sin(time * 0.55) * 0.55 + Math.sin(time * 1.37 + 1) * 0.45;

export class KiteFlight extends Arcade {
  readonly id = "kite" as const;
  private kite = new THREE.Group();
  private tail: THREE.Mesh[] = [];
  private line: THREE.Line;
  private x = 0;
  private y = 4.4;
  private vx = 0;
  private vy = 0;
  private left = KITE.seconds;
  private wait = 1;
  private score = 0;
  private streak = 0;
  private spin = 0;
  private things: Array<{ kind: Drift; mesh: THREE.Group; x: number; y: number; speed: number; phase: number }> = [];
  private leaves: THREE.Mesh[] = [];

  constructor(host: ArcadeHost) {
    super(host, "#bfe0f0", [30, 90]);
    this.frame = { v: 46, h: 40 };
    const { builder: b } = host;
    this.camera.position.set(0, 2.6, 12.5);
    this.camera.lookAt(0, 4.3, 0);
    this.bake((g) => {
      b.box(g, 0, -1.5, -20, 160, 2, 70, "#93b562");
      for (let i = 0; i < 9; i++) b.sphere(g, -40 + i * 10, -3, -38, rand(8, 12), i % 2 ? "#a9c48a" : "#96b678", 0.7);
      // La cordillera, con nieve arriba.
      for (let i = 0; i < 11; i++) { const h = 11 + (i * 7 % 5) * 1.6; b.taper(g, -48 + i * 9.6, h / 2 - 2, -56, 8, 0.4, h, i % 2 ? "#8fa6bd" : "#9db2c6", 6); b.taper(g, -48 + i * 9.6, h - 3.2, -55.9, 1.75, 0.3, 2.6, "#fbfdff", 6); }
      for (let i = 0; i < 12; i++) if (Math.abs(i - 5.5) > 1.6) plantTree(b, g, -16 + i * 2.9, -0.5, -6 - (i % 3) * 2, 1.1 + (i % 3) * 0.3, i);
      for (let i = 0; i < 50; i++) { const x = rand(-10, 10), z = rand(-5, 5); b.cylinder(g, x, -0.35, z, 0.015, 0.4, "#5f8f3f"); b.sphere(g, x, -0.13, z, 0.07, PETALS[i % 6], 0.6); }
    });
    const cloud = (x: number, y: number, z: number, s: number) => this.bake((g) => { for (const [cx, cy, r] of [[0, 0, 1], [1, -0.15, 0.75], [-1, -0.1, 0.8], [0.4, 0.45, 0.7]]) b.sphere(g, x + cx * s, y + cy * s, z, r * s, "#ffffff", 0.75); });
    for (const [x, y, s] of [[-13, 11, 1.8], [10, 13, 2.2], [1, 9.6, 1.2], [19, 8, 1.5]]) cloud(x, y, -28, s);
    // Volantín chileno: cuadrado de papel de dos colores, con flecos.
    const paper = new THREE.PlaneGeometry(1.15, 1.15);
    this.keep(paper);
    const paint = (color: string) => this.keep(new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    const sheet = new THREE.Mesh(paper, paint("#fbf6ea"));
    const half = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(1.15, 0.5)), paint("#d9402f")); half.position.set(0, -0.325, 0.01);
    const corner = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(0.5, 0.65)), paint("#2f5fa8")); corner.position.set(-0.325, 0.25, 0.012);
    const star = new THREE.Mesh(this.keep(new THREE.CircleGeometry(0.13, 5)), paint("#fffdf6")); star.position.set(-0.325, 0.27, 0.02);
    const inner = new THREE.Group(); inner.add(sheet, half, corner, star); inner.rotation.z = Math.PI / 4;
    for (const a of [0, 1]) { const stick = new THREE.Mesh(this.keep(new THREE.BoxGeometry(0.03, 1.6, 0.03)), paint("#a9794c")); stick.rotation.z = a * Math.PI / 2; stick.position.z = -0.03; this.kite.add(stick); }
    this.kite.add(inner);
    this.scene.add(this.kite);
    const knot = this.keep(new THREE.SphereGeometry(0.11, 8, 6));
    for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(knot, paint(PETALS[i % 6])); this.tail.push(m); this.scene.add(m); }
    this.line = new THREE.Line(this.keep(new THREE.BufferGeometry().setFromPoints(Array.from({ length: 14 }, () => new THREE.Vector3()))), this.keep(new THREE.LineBasicMaterial({ color: "#fffdf4", transparent: true, opacity: 0.75 })));
    this.line.frustumCulled = false;
    this.scene.add(this.line);
    const leaf = this.keep(new THREE.PlaneGeometry(0.2, 0.09));
    for (let i = 0; i < 16; i++) { const m = new THREE.Mesh(leaf, paint(i % 3 ? "#c9d98a" : "#f4a6b8")); m.position.set(rand(-9, 9), rand(0, 9), rand(-3, 2)); this.leaves.push(m); this.scene.add(m); }
    this.hint = "Muévelo con el dedo o la palanca. Mantén para dar hilo y subir.";
    this.tell(host.heroKind === "rabbit" ? "Rayo" : "Trébol", "¡Viento bueno! ¡Corre, corre, corre! ¡Ahora no corras, que ya vuela!");
  }
  protected action() { return "Dar hilo"; }

  private send() {
    const next = nextDrift(this.time);
    this.wait = next.wait;
    const { builder: b } = this.host;
    const color = pick(PETALS);
    const mesh = this.bake((g) => {
      if (next.kind === "storm") { for (const [x, y, r] of [[0, 0, 0.62], [0.55, -0.1, 0.45], [-0.55, -0.06, 0.48], [0.2, 0.32, 0.4]]) b.sphere(g, x, y, 0, r, "#6d7683", 0.8); b.box(g, 0.05, -0.68, 0.2, 0.12, 0.42, 0.06, "#ffd84d").rotation.z = 0.4; b.box(g, -0.05, -0.98, 0.2, 0.1, 0.36, 0.06, "#ffd84d").rotation.z = -0.3; for (const s of [-1, 1]) b.sphere(g, s * 0.18, 0, 0.55, 0.06, "#23282f"); return; }
      const c = next.kind === "gold" ? "#ffd24a" : color;
      const r = next.kind === "gold" ? 0.44 : 0.34;
      b.hoop(g, 0, 0, 0, r, 0.09, c); b.sphere(g, 0, -r, 0.06, 0.13, "#fffdf6");
      for (const s of [-1, 1]) { const tail = b.box(g, s * 0.13, -r - 0.28, 0, 0.11, 0.42, 0.03, c); tail.rotation.z = s * 0.3; }
    });
    this.things.push({ kind: next.kind, mesh, x: 11, y: next.y, speed: next.speed, phase: rand(0, 6) });
  }

  protected play(dt: number) {
    const { input } = this;
    const wind = gust(this.time);
    if (!this.over) {
      this.left = Math.max(0, this.left - dt);
      if ((this.wait -= dt) <= 0) this.send();
      if (this.time > 9) this.hint = null;
    }
    const drive = this.over || this.spin > 0 ? 0 : 1;
    const grip = input.held ? 0.35 : 1;
    this.vx += (input.move.x * KITE.speed * drive - this.vx) * Math.min(1, dt * 6);
    this.vy += ((input.move.y * KITE.speed + (input.held ? 2.2 : -0.4)) * drive - this.vy) * Math.min(1, dt * 6);
    this.x = clamp(this.x + (this.vx + wind * 1.9 * grip) * dt + input.drag.x * 11 * drive, -KITE.x, KITE.x);
    this.y = clamp(this.y + this.vy * dt - input.drag.y * 11 * drive, KITE.low, KITE.high);
    this.spin = Math.max(0, this.spin - dt);
    this.kite.position.set(this.x, this.y, 0);
    this.kite.rotation.set(-0.15, wind * 0.4, clamp(-this.vx * 0.07, -0.6, 0.6) - wind * 0.18 + (this.spin ? this.spin * 9 : 0) + Math.sin(this.time * 6) * 0.04);
    let [px, py] = [this.x, this.y - 0.75];
    this.tail.forEach((m, i) => { const tx = px - wind * 0.1 + Math.sin(this.time * 5 - i * 0.7) * 0.06; const k = Math.min(1, dt * (15 - i)); m.position.x += (tx - m.position.x) * k; m.position.y += (py - 0.21 - m.position.y) * k; px = m.position.x; py = m.position.y; m.scale.setScalar(1 - i * 0.05); });
    const at = this.line.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < 14; i++) { const k = i / 13; at.setXYZ(i, this.x * (1 - k) * (1 - k * 0.2), this.y * (1 - k) - 1.2 * k - Math.sin(k * Math.PI) * (input.held ? 0.9 : 0.35), k * 9); }
    at.needsUpdate = true;
    for (const m of this.leaves) { m.position.x += (wind * 5 - 1.4) * dt; m.position.y += Math.sin(this.time * 2 + m.position.z * 5) * dt * 0.5; m.rotation.z += dt * 2.5; if (m.position.x < -10) m.position.x = 10; if (m.position.x > 10) m.position.x = -10; }
    this.things = this.things.filter((t) => {
      t.x -= t.speed * dt;
      const y = t.y + Math.sin(this.time * 1.8 + t.phase) * 0.35;
      t.mesh.position.set(t.x, y, 0.1);
      t.mesh.rotation.y = t.kind === "storm" ? 0 : Math.sin(this.time * 3 + t.phase) * 0.7;
      if (!this.over && Math.hypot(t.x - this.x, y - this.y) < KITE.reach) { this.catch(t.kind, t.x, y); t.mesh.removeFromParent(); return false; }
      if (t.x > -11) return true;
      t.mesh.removeFromParent();
      return false;
    });
    if (Math.random() < dt * 0.25) this.host.nature("gust", 0.2);
    if (!this.over && this.left === 0) this.end();
  }
  private catch(kind: Drift, x: number, y: number) {
    if (kind === "storm") {
      this.score = Math.max(0, this.score - 3); this.streak = 0; this.spin = 0.7;
      this.host.sfx("thud", 0.6); this.host.buzz(60);
      this.note("¡Chispas! −3", false);
      this.burst(x, y, 0.4, ["#ffd84d", "#6d7683"], 10, 2.6, 0.07);
      return;
    }
    this.streak++;
    const more = kind === "gold" ? 5 : 1;
    const bonus = this.streak % KITE.combo === 0 ? 3 : 0;
    this.score += more + bonus;
    this.host.sfx(kind === "gold" ? "cheese" : "pickup", 0.45); this.host.buzz(9);
    this.burst(x, y, 0.4, PETALS, 7, 2, 0.06, 2);
    if (bonus) this.note(`¡${this.streak} cintas seguidas! +3`); else if (kind === "gold") this.note("¡Cinta dorada! +5");
  }
  private end() {
    const record = this.host.keep("kite", this.score);
    this.finish(`${this.score} puntos de cinta.${record ? " ¡El vuelo más bonito!" : ""}`, this.score >= 10);
    this.tell("Trébol", this.score >= 22 ? "¡Casi toca la cordillera! Yo lo he visto. Y Rayo también." : "Si se va el volantín, se saluda. Es la norma.");
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Puntos", value: String(this.score) }, { label: "Viento", value: gust(this.time) > 0.25 ? "→" : gust(this.time) < -0.25 ? "←" : "·" }]; }
}
