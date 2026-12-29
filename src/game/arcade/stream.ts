import * as THREE from "three";
import { RiverWater } from "./liquid";
import { createHero, type HeroRig } from "../actors/hero";
import { Arcade, clamp, pick, plantTree, rand, type ArcadeHost } from "./stage";

/**
 * Arroyo limpio: lo que tiran arriba baja por el agua. Con la red se saca la
 * basura y se deja pasar a quien vive allí. Las reglas van aparte del dibujo.
 */
export type Drift = "can" | "bottle" | "tire" | "oil" | "duck" | "turtle";
export const STREAM = { seconds: 50, half: 2.6, speed: 5.6, from: -15, net: 1.6, reach: 0.62 } as const;
export const DRIFT_POINTS: Record<Drift, number> = { can: 1, bottle: 1, tire: 3, oil: 2, duck: -4, turtle: -4 };
export const alive = (kind: Drift) => kind === "duck" || kind === "turtle";
export interface Wave { kind: Drift; x: number; wait: number }
/** Qué baja y por dónde. Lo que hay que sacar siempre da tiempo a alcanzarlo. */
export function nextDrift(last: number, time: number, random = Math.random): Wave {
  const level = clamp(time / STREAM.seconds, 0, 1);
  const wait = 1.05 - level * 0.5 + random() * 0.14;
  const dice = random();
  const kind: Drift = time > 4 && dice < 0.2 + level * 0.08 ? (random() < 0.5 ? "duck" : "turtle") : dice < 0.42 ? "bottle" : dice < 0.55 ? "tire" : dice < 0.68 ? "oil" : "can";
  return { kind, wait, x: clamp(last + (random() * 2 - 1) * STREAM.speed * wait * 0.75, -STREAM.half, STREAM.half) };
}
export const driftSpeed = (time: number) => 4.4 + clamp(time / STREAM.seconds, 0, 1) * 2.4;

interface Floating { kind: Drift; mesh: THREE.Group; x: number; z: number; seed: number }
export class StreamClean extends Arcade {
  readonly id = "stream" as const;
  private x = 0;
  private left: number = STREAM.seconds;
  private wait = 0.8;
  private last = 0;
  private points = 0;
  private caught = 0;
  private saved = 0;
  private streak = 0;
  private stun = 0;
  private floating: Floating[] = [];
  private hero: HeroRig;
  private raft = new THREE.Group();
  private foam: THREE.Mesh[] = [];
  private water: RiverWater;
  private readonly murk = new THREE.Color("#6f8a83");
  private readonly clear = new THREE.Color("#4fb3d6");

  constructor(host: ArcadeHost) {
    super(host, "#d8ecdf", [20, 48]);
    this.frame = { v: 44, h: 40 };
    const { builder: b } = host;
    this.bake((g) => {
      for (const s of [-1, 1]) {
        b.soft(g, s * 9.9, 0.05, -10, 12, 0.5, 44, "#86ad58", 0.2); b.soft(g, s * 3.75, 0.08, -10, 0.9, 0.36, 44, "#c0a06c", 0.16);
        for (let i = 0; i < 9; i++) { plantTree(b, g, s * (6.2 + (i % 3) * 1.8), 0.25, 0.5 - i * 3.1, 1.5 + (i % 3) * 0.3, i); b.sphere(g, s * (3.6 + (i % 2) * 0.3), 0.2, 2 - i * 2.7, rand(0.22, 0.4), i % 2 ? "#a8a294" : "#8f8b80", 0.7); }
        for (let i = 0; i < 14; i++) { const [x, z] = [s * (4.5 + (i % 3) * 0.4), 2.6 - i * 1.5]; b.taper(g, x, 0.85, z, 0.03, 0.015, 1.2, "#7a9a4c", 5); b.taper(g, x, 1.4, z, 0.05, 0.05, 0.24, "#7a4f30", 7); }
      }
      // Arriba del todo, el puente de la carretera y su letrero.
      b.soft(g, 0, 2.1, -19, 15, 0.5, 2.4, "#9aa0a8", 0.06); for (const s of [-1, 1]) b.soft(g, s * 4.2, 0.9, -19, 1, 2.2, 2, "#b5b0a6", 0.06);
      b.soft(g, 0, 2.95, -17.8, 5, 0.9, 0.14, "#c9473a", 0.05); b.soft(g, 0, 2.95, -17.7, 4.7, 0.62, 0.06, "#fff3dc", 0.03);
    });
    this.water = this.keep(new RiverWater(this.murk, 3.4));
    const plane = this.keep(new THREE.PlaneGeometry(7.2, 46).rotateX(-Math.PI / 2));
    const river = new THREE.Mesh(plane, this.water); river.position.set(0, 0.02, -10); this.scene.add(river);
    const white = this.keep(new THREE.MeshBasicMaterial({ color: "#eafaf6", transparent: true, opacity: 0.2, depthWrite: false }));
    const streak = this.keep(new THREE.PlaneGeometry(0.1, 1.3).rotateX(-Math.PI / 2));
    for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(streak, white); m.position.set(rand(-3.2, 3.2), 0.035, rand(-18, 5)); this.foam.push(m); this.scene.add(m); }
    this.bake((g) => {
      for (let i = 0; i < 5; i++) b.cylinder(g, -0.6 + i * 0.3, 0.12, 0, 0.16, 1.7, i % 2 ? "#a9794c" : "#8a5f3d").rotation.x = Math.PI / 2;
      for (const z of [-0.5, 0.5]) b.soft(g, 0, 0.26, z, 1.5, 0.06, 0.12, "#e9dcc0", 0.02);
      const hoop = b.hoop(g, 0, 0.22, -1.5, 0.62, 0.05, "#f2742e"); hoop.rotation.x = Math.PI / 2;
      for (let i = -3; i <= 3; i++) { b.box(g, i * 0.16, 0.14, -1.5, 0.02, 0.02, 1.1, "#fff6e4", false); b.box(g, 0, 0.14, -1.5 + i * 0.16, 1.1, 0.02, 0.02, "#fff6e4", false); }
      b.cylinder(g, 0, 0.42, -0.7, 0.035, 1, "#8a5f3d").rotation.x = Math.PI / 2 - 0.4;
    }, this.raft);
    this.scene.add(this.raft);
    this.hero = createHero(host.mobile, host.heroId);
    this.keep(this.hero);
    this.hero.marker.visible = false;
    this.hero.gear(false);
    this.scene.add(this.hero.root);
    this.hint = "Muévete a los lados: saca la basura y deja pasar a los animales.";
    this.tell("Totora", "Lo que sobra, a la red. Quien nada, tiene preferencia. ¡Siempre!");
  }

  private build(kind: Drift): THREE.Group {
    const { builder: b } = this.host;
    const g = new THREE.Group();
    this.bake((o) => {
      if (kind === "can") { b.cylinder(o, 0, 0.12, 0, 0.2, 0.52, "#d9402f").rotation.z = 1.45; b.cylinder(o, 0, 0.12, 0, 0.205, 0.16, "#fff3dc").rotation.z = 1.45; }
      else if (kind === "bottle") { b.cylinder(o, 0, 0.12, 0, 0.17, 0.6, "#8fe0cf").rotation.z = 1.5; b.cylinder(o, 0.4, 0.12, 0, 0.07, 0.2, "#f2742e").rotation.z = 1.5; }
      else if (kind === "tire") { b.hoop(o, 0, 0.12, 0, 0.38, 0.15, "#2b2d33").rotation.x = Math.PI / 2; }
      else if (kind === "oil") { for (const [x, z, r, c] of [[0, 0, 0.55, "#2f2a3a"], [0.2, 0.1, 0.36, "#7d6aa8"], [-0.18, -0.12, 0.26, "#4f93b0"]] as const) b.cylinder(o, x, 0.03 + r * 0.01, z, r, 0.02, c); }
      else if (kind === "duck") { b.sphere(o, 0, 0.18, 0, 0.32, "#f7cf5b", 0.75); b.sphere(o, 0, 0.5, 0.2, 0.2, "#f7cf5b"); b.taper(o, 0, 0.47, 0.43, 0.09, 0.03, 0.16, "#f2742e", 8).rotation.x = Math.PI / 2; for (const s of [-1, 1]) { b.sphere(o, s * 0.1, 0.56, 0.35, 0.035, "#2b211c"); b.sphere(o, s * 0.28, 0.22, -0.04, 0.17, "#e8b93c", 0.7); } }
      else { b.sphere(o, 0, 0.14, 0, 0.4, "#5f8f52", 0.6); for (const [x, z] of [[0, 0], [0.2, 0.12], [-0.2, 0.1], [0.02, -0.22]]) b.sphere(o, x, 0.3, z, 0.12, "#8fb56a", 0.4); b.sphere(o, 0, 0.16, 0.48, 0.15, "#a9c77a"); for (const s of [-1, 1]) { b.sphere(o, s * 0.08, 0.22, 0.58, 0.03, "#2b211c"); b.sphere(o, s * 0.38, 0.08, 0.2, 0.12, "#a9c77a", 0.5); } }
    }, g);
    this.scene.add(g);
    return g;
  }

  protected play(dt: number) {
    const { input, host } = this;
    this.stun = Math.max(0, this.stun - dt);
    const old = this.x;
    if (!this.over) {
      this.left = Math.max(0, this.left - dt);
      if (this.left > 3 && (this.wait -= dt) <= 0) {
        const next = nextDrift(this.last, this.time);
        this.wait = next.wait;
        this.last = next.x;
        this.floating.push({ kind: next.kind, mesh: this.build(next.kind), x: next.x, z: STREAM.from, seed: rand(0, 6) });
      }
      const slow = this.stun > 0 ? 0.35 : 1;
      this.x = clamp(this.x + input.move.x * STREAM.speed * slow * dt + input.drag.x * 8 * slow, -STREAM.half, STREAM.half);
      if (this.time > 6) this.hint = null;
    }
    const pace = (this.x - old) / Math.max(dt, 0.001);
    const bob = Math.sin(this.time * 2.6) * 0.04;
    this.raft.position.set(this.x, bob, STREAM.net + 1.5);
    this.raft.rotation.z = clamp(-pace * 0.03, -0.16, 0.16);
    this.hero.root.position.set(this.x, 0.28 + bob, STREAM.net + 1.75);
    this.hero.root.rotation.y = Math.PI;
    this.hero.animate({ speed: 0, spraying: true, heat: this.stun > 0, cheer: this.over, blocked: false, dancing: false }, this.time, dt);
    const flow = driftSpeed(this.time);
    for (const m of this.foam) { m.position.z += flow * dt; if (m.position.z > 6) m.position.set(rand(-3.2, 3.2), 0.035, -18); }
    this.water.run(dt, flow);
    this.water.color.lerpColors(this.murk, this.clear, clamp(this.caught / 28, 0, 1));
    this.floating = this.floating.filter((f) => this.drift(f, flow, dt));
    this.camera.position.set(this.x * 0.16, 6.4, 10.2);
    this.camera.lookAt(this.x * 0.1, 0, -2.6);
    if (!this.over && this.left === 0) this.end();
    else if (!this.over && this.left <= 5 && Math.ceil(this.left) !== Math.ceil(this.left + dt)) host.sfx("thud", 0.35);
  }

  private drift(f: Floating, flow: number, dt: number) {
    const before = f.z;
    f.z += flow * dt;
    f.mesh.position.set(f.x + (alive(f.kind) ? Math.sin(this.time * 2 + f.seed) * 0.12 : 0), Math.sin(this.time * 3 + f.seed) * 0.04, f.z);
    f.mesh.rotation.y = alive(f.kind) ? Math.sin(this.time * 2 + f.seed) * 0.2 : this.time * 0.8 + f.seed;
    const line = STREAM.net;
    if (before < line && f.z >= line && !this.over) {
      const hit = Math.abs(f.x - this.x) < STREAM.reach;
      if (hit) { this.grab(f); f.mesh.removeFromParent(); return false; }
      if (alive(f.kind)) { this.saved++; this.host.nature("chirp", 0.35); }
      else { this.streak = 0; }
    }
    if (f.z < 9) return true;
    f.mesh.removeFromParent();
    return false;
  }

  private grab(f: Floating) {
    const { host } = this;
    if (alive(f.kind)) {
      this.streak = 0;
      this.stun = 0.7;
      this.points = Math.max(0, this.points + DRIFT_POINTS[f.kind]);
      host.sfx("thud", 0.6); host.buzz(40);
      this.note(f.kind === "duck" ? "¡Cuac! Déjalo pasar" : "¡La tortuga va a su ritmo!", false);
      this.tell("Totora", pick(["¡Eh! Ese vive aquí. Tú estás de visita.", "Perdona, don Pato. Es nuevo.", "Con cuidado: las tortugas tienen memoria."]));
      return;
    }
    this.caught++;
    this.streak++;
    const bonus = 1 + Math.min(2, Math.floor(this.streak / 6));
    this.points += DRIFT_POINTS[f.kind] * bonus;
    host.sfx("splash", 0.3); host.sfx("pickup", 0.4); host.buzz(9);
    this.burst(this.x, 0.4, STREAM.net, ["#8fd0e6", "#eafaf6"], 8, 1.6, 0.07);
    if (this.streak % 6 === 0 && this.streak <= 12) this.note(`¡${this.streak} seguidas! Puntos ×${bonus}`);
  }

  private end() {
    const record = this.host.keep("stream", this.points);
    const good = this.points >= 45;
    this.finish(`${this.caught} cosas fuera del agua, ${this.saved} vecinos a salvo: ${this.points} puntos.${record ? " ¡Récord del arroyo!" : ""}`, good);
    this.tell("Totora", good ? "Mira. Se ve el fondo. Hacía años que no se veía el fondo." : "Un poco más clara ya baja. ¿Otra pasada?");
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Basura", value: String(this.caught) }, { label: "Puntos", value: String(this.points) }]; }
}
