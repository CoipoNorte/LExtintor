import * as THREE from "three";
import { Arcade, clamp, pick, PETALS, plantTree, rand, type ArcadeHost } from "./stage";
import { buildBird } from "./critters";

/** Pajarito entre troncos: un toque, un aleteo. */
export const BIRD = { gravity: 12.5, flap: 4.7, radius: 0.27, every: 4.4, /** Racimos que hacen una burbuja y respiro tras gastarla. */ bubble: 3, safe: 1.3 };
/** Desde el octavo tronco se mecen, sin pasarse. */
export const birdSway = (score: number) => (score < 8 ? 0 : Math.min(0.5, 0.2 + (score - 8) * 0.02));
export const birdSpeed = (score: number) => 2.9 + Math.min(1.7, score * 0.05);
export const birdGap = (score: number) => Math.max(2.05, 3 - score * 0.035);
export function birdHits(y: number, dx: number, gate: { y: number; gap: number }): boolean {
  return Math.abs(dx) < 0.5 + BIRD.radius * 0.6 && Math.abs(y - gate.y) > gate.gap / 2 - BIRD.radius;
}
interface Gate { x: number; y: number; base: number; sway: number; phase: number; snack: number; gap: number; top: THREE.Group; low: THREE.Group; berry: THREE.Group; passed: boolean; eaten: boolean }

export class BirdFlight extends Arcade {
  readonly id = "birds" as const;
  private bird: ReturnType<typeof buildBird>;
  private y = 0.6;
  private vy = 0;
  private beat = 0;
  private started = false;
  private falling = false;
  private score = 0;
  private berries = 0;
  private shield = false;
  private safe = 0;
  private bubble: THREE.Mesh;
  private gates: Gate[] = [];
  private back: THREE.Group[] = [];
  private ground: THREE.Group[] = [];

  constructor(host: ArcadeHost) {
    super(host, "#cfe8e4", [18, 46]);
    this.frame = { v: 38, h: 34 };
    const { builder: b } = host;
    for (let k = 0; k < 2; k++) {
      this.back.push(this.bake((g) => {
        for (let i = 0; i < 6; i++) b.sphere(g, i * 6, -5.4, -14, rand(3.6, 5), i % 2 ? "#a9c79a" : "#98bb8c", 0.8);
        for (let i = 0; i < 18; i++) plantTree(b, g, i * 2 + rand(-0.4, 0.4), -4.2, -7 - (i % 3) * 1.6, 1.5 + (i % 4) * 0.25, i);
      }));
      this.ground.push(this.bake((g) => {
        b.box(g, 18, -4.6, 0, 36.1, 1.2, 9, "#7a9650");
        for (let i = 0; i < 54; i++) { const x = rand(0, 36); const z = rand(-3, 3); if (i % 3) { b.cylinder(g, x, -3.85, z, 0.02, 0.35, "#5f8f49"); b.sphere(g, x, -3.65, z, 0.1, PETALS[i % 6], 0.6); } else b.sphere(g, x, -3.95, z, rand(0.2, 0.42), i % 2 ? "#6f9a4c" : "#8bb060", 0.6); }
      }));
    }
    for (let i = 0; i < 6; i++) this.gates.push(this.makeGate(i));
    this.gates.forEach((gate, i) => this.placeGate(gate, 7 + i * BIRD.every));
    this.bird = buildBird(b);
    this.scene.add(this.bird.root);
    this.bubble = new THREE.Mesh(this.keep(new THREE.SphereGeometry(0.56, 20, 14)), this.keep(new THREE.MeshLambertMaterial({ color: "#d6f3ff", transparent: true, opacity: 0.36, depthWrite: false })));
    this.bubble.visible = false;
    this.scene.add(this.bubble);
    this.camera.position.set(1.4, 0, 12.4);
    this.camera.lookAt(1.4, 0, 0);
    this.hint = "Toca para aletear. Tres racimos hacen una burbuja.";
    this.say("Vuela entre los troncos huecos. Un toque, un aleteo.");
  }

  private makeGate(i: number): Gate {
    const { builder: b } = this.host;
    const bark = ["#8c6846", "#7d5a3b", "#96703f"][i % 3];
    const low = this.bake((g) => {
      b.taper(g, 0, -3.1, 0, 0.56, 0.47, 6, bark, 12);
      b.cylinder(g, 0, -0.09, 0, 0.5, 0.18, "#6b4b34"); b.cylinder(g, 0, 0.005, 0, 0.42, 0.02, "#e0c08c"); b.cylinder(g, 0, 0.012, 0, 0.24, 0.02, "#b98d5a");
      for (let k = 0; k < 5; k++) { const a = k * 1.3 + i; b.sphere(g, Math.cos(a) * 0.46, -0.16 - (k % 2) * 0.2, Math.sin(a) * 0.46, 0.17, k % 2 ? "#7ba352" : "#93b45f", 0.6); }
      for (const y of [-0.9, -1.7]) { const cap = b.taper(g, 0.44, y, 0.25, 0.24, 0.06, 0.12, y > -1 ? "#dd5a45" : "#e8a24a", 10); cap.rotation.z = -0.2; }
    });
    const top = this.bake((g) => {
      b.taper(g, 0, 3.1, 0, 0.42, 0.52, 6, bark, 12);
      b.cylinder(g, 0, 0.09, 0, 0.47, 0.18, "#6b4b34");
      for (let k = 0; k < 7; k++) { const a = k * 0.9 + i; b.sphere(g, Math.cos(a) * 0.45, 0.25 + (k % 3) * 0.25, Math.sin(a) * 0.45, 0.22, ["#6f9a4c", "#8bb060", "#5f8a45"][k % 3], 0.75); b.taper(g, Math.cos(a) * 0.4, -0.1 - (k % 2) * 0.12, Math.sin(a) * 0.4, 0.006, 0.02, 0.36, "#93b45f", 4); }
      for (let k = 0; k < 3; k++) b.sphere(g, Math.cos(k * 2 + i) * 0.52, 0.2 + k * 0.15, 0.4, 0.09, PETALS[(k + i) % 6]);
    });
    const berry = this.bake((g) => { for (const [x, y] of [[-0.08, 0], [0.09, 0.02], [0, -0.12]]) b.sphere(g, x, y, 0, 0.11, "#d9483b"); b.sphere(g, 0.04, 0.13, 0, 0.09, "#6f9c4e", 0.35); });
    return { x: 0, y: 0, base: 0, sway: 0, phase: 0, snack: 0, gap: 3, top, low, berry, passed: false, eaten: false };
  }
  private placeGate(gate: Gate, x: number) {
    const ahead = this.score + 3;
    gate.x = x;
    gate.gap = birdGap(ahead);
    gate.base = gate.y = rand(-1.25, 1.55);
    gate.sway = birdSway(ahead);
    gate.phase = rand(0, 6.28);
    gate.snack = rand(-0.4, 0.4);
    gate.passed = gate.eaten = false;
    gate.berry.visible = Math.random() < 0.6;
    this.setGate(gate);
  }
  private setGate(gate: Gate) {
    gate.y = gate.base + Math.sin(this.time * 1.4 + gate.phase) * gate.sway;
    gate.low.position.y = gate.y - gate.gap / 2;
    gate.top.position.y = gate.y + gate.gap / 2;
    gate.berry.position.set(gate.x, gate.y + gate.snack, 0);
  }

  protected play(dt: number) {
    const { input, host } = this;
    this.beat += dt * (this.vy > 0 ? 30 : 9);
    this.bird.flap(0.25 + Math.sin(this.beat) * 0.75);
    if (!this.started) {
      this.y = 0.6 + Math.sin(this.time * 2.6) * 0.18;
      if (input.pressed && this.time > 0.4) this.started = true;
    }
    if (this.started && !this.falling && input.pressed) { this.vy = BIRD.flap; host.nature("flutter", 0.5); }
    this.safe = Math.max(0, this.safe - dt);
    const speed = this.falling || this.over ? 0 : this.started ? birdSpeed(this.score) : 1.6;
    if (this.started) { this.vy -= BIRD.gravity * dt; this.y = Math.max(-3.7, this.y + this.vy * dt); }
    for (const [list, k, wide] of [[this.back, 0.3, 36], [this.ground, 1, 36]] as const) list.forEach((g, i) => {
      const at = ((this.shift * k) % wide) + i * wide - 26;
      g.position.x = at < -26 - wide + 12 ? at + wide * 2 : at;
    });
    this.shift -= speed * dt;
    for (const gate of this.gates) {
      if (this.started) gate.x -= speed * dt;
      if (!this.falling) this.setGate(gate);
      gate.top.position.x = gate.low.position.x = gate.x;
      gate.berry.rotation.y += dt * 2;
      if (gate.x < -6.5) this.placeGate(gate, Math.max(...this.gates.map((g) => g.x)) + BIRD.every);
      if (this.falling) continue;
      if (!gate.passed && gate.x < 0) {
        gate.passed = true;
        this.score++;
        host.sfx("pickup", 0.4);
        if (this.score % 10 === 0) { this.note(`¡${this.score} troncos!`); this.say(pick(["¡Eso es volar!", "Ese pájaro va a pedirte clases.", "Respira. El pajarito respira contigo."])); }
      }
      if (gate.berry.visible && Math.hypot(gate.berry.position.x, gate.berry.position.y - this.y) < 0.5) {
        gate.berry.visible = false;
        this.berries++;
        if (!this.shield && this.berries % BIRD.bubble === 0) { this.shield = true; this.note("¡Burbuja! Perdona un golpe", true, 1.5); }
        host.sfx("cheese", 0.5);
        this.burst(0, this.y, 0.2, ["#d9483b", "#f7cf6b"], 9, 1.6, 0.06);
      }
      if (this.started && !this.falling && this.safe === 0 && birdHits(this.y, gate.x, gate)) this.bump();
    }
    if (this.started && !this.falling && this.y <= -3.6) { if (this.safe > 0) this.vy = BIRD.flap; else this.bump(); }
    if (this.y > 4.2) { this.y = 4.2; this.vy = Math.min(0, this.vy); }
    const { root } = this.bird;
    // Al chocar rebota hacia quien mira y cae delante de los troncos, no dentro.
    if (this.falling) this.front = Math.min(1.05, this.front + dt * 2.4);
    root.position.set(0, this.y, this.front);
    root.visible = this.safe === 0 || Math.sin(this.time * 26) > -0.3;
    this.bubble.visible = this.shield;
    this.bubble.position.set(0, this.y, 0);
    this.bubble.scale.setScalar(1 + Math.sin(this.time * 4) * 0.04);
    if (this.falling && this.y <= -3.65) {
      // En la hierba: un rebotito, se endereza y sacude la cabeza, algo mareado.
      this.vy = 0; this.landed += dt;
      const hop = Math.max(0, Math.sin(Math.min(1, this.landed * 2.6) * Math.PI)) * 0.28;
      root.position.y += 0.12 + hop;
      root.rotation.z += (0 - root.rotation.z) * Math.min(1, dt * 7);
      root.rotation.y = Math.sin(this.landed * 11) * 0.45 * Math.exp(-this.landed * 1.1);
    } else root.rotation.z = clamp(this.vy * 0.11, -1.1, 0.5);
    if (this.time > 6) this.hint = null;
    if (this.falling && !this.over && this.y <= -3.65) this.end();
  }
  private shift = 0;
  private front = 0;
  private landed = 0;

  private bump() {
    if (this.shield) {
      this.shield = false;
      this.safe = BIRD.safe;
      this.vy = BIRD.flap;
      this.host.sfx("splash", 0.5);
      this.host.buzz(20);
      this.burst(0, this.y, 0.3, ["#d6f3ff", "#ffffff"], 16, 2.2, 0.06, 2);
      this.note("¡Salvado por la burbuja!");
      return;
    }
    this.falling = true;
    this.vy = 2.6;
    this.host.sfx("thud", 0.7);
    this.host.buzz(35);
    this.burst(0, this.y, 0.3, ["#5f9fd0", "#fbe9c8"], 12, 1.8, 0.06, 2.5);
  }
  private end() {
    const record = this.host.keep("birds", this.score);
    this.finish(`${this.score} troncos y ${this.berries} racimos.${record && this.score ? " ¡Tu mejor vuelo!" : ""}`, this.score >= 10 || record && this.score > 0);
    this.say(this.score >= 10 ? "¡Precioso! Y ha caído de pie, como los buenos." : "Tranquilo, está bien: cayó en un nido de hierba. ¿Probamos otra vez?");
  }
  protected meter() { return { value: this.shield ? 1 : (this.berries % BIRD.bubble) / BIRD.bubble, from: 0, to: 0, label: "Burbuja" }; }
  protected action() { return "Aletear"; }
  protected stats() { return [{ label: "Troncos", value: String(this.score) }, { label: "Racimos", value: String(this.berries) }, { label: "Mejor", value: String(this.host.best.birds ?? 0) }]; }
}
