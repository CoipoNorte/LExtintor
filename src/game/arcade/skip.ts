import * as THREE from "three";
import { Arcade, PETALS, pick, plantTree, rand, type ArcadeHost } from "./stage";
import { buildFrog, buildRange, SkipFinale } from "./skipFinale";

/** Piedras saltarinas: se elige la inclinación, se lanza rasa y se toca justo cuando besa el agua. */
export const SKIP = { throws: 3, gravity: 9, /** Margen del toque, en segundos. */ perfect: 0.075, good: 0.16, keep: { perfect: 0.97, good: 0.86, miss: 0.55 }, stop: 3.2 };
/** Largo del tramo que se repite, y de la fila de ranas. */
const REACH = 90, FROGS = REACH;
/** El viaje final: a qué distancia queda la cascada, desde dónde se mira y cuánto se tarda. */
const HOME = { ahead: 82, view: 18, seconds: 4.4, pause: 0.7 };
/** Saltos para que salga el arcoíris. */
const GOOD = 8;
export type Touch = keyof typeof SKIP.keep;
/** Cómo de a tiempo fue el toque. `off`: segundos entre el toque y el agua; null si no hubo. */
export const judge = (off: number | null): Touch => (off === null || Math.abs(off) > SKIP.good ? "miss" : Math.abs(off) <= SKIP.perfect ? "perfect" : "good");
/** Empuje inicial: la franja ideal queda un poco por encima de la mitad. */
export const launch = (tilt: number) => 9 + (1 - Math.min(1, Math.abs(tilt - 0.6) / 0.6)) * 8;

export class StoneSkip extends Arcade {
  readonly id = "skip" as const;
  private stone: THREE.Group;
  private phase: "aim" | "fly" | "sink" = "aim";
  private tilt = 0;
  private left = SKIP.throws;
  private speed = 0;
  private z = 0;
  private y = 0.7;
  private vy = 0;
  private hops = 0;
  private best = 0;
  private total = 0;
  private tapped: number | null = null;
  private flight = 0;
  private wait = 0;
  private rings: Array<{ mesh: THREE.Mesh; t: number }> = [];
  private cue: THREE.Mesh;
  private eye = 0;
  private bends: THREE.Group[] = [];
  /** Tras el último tiro se baja por el arroyo hasta la cascada. */
  private finale: SkipFinale | null = null;
  private trip = 0;
  private from = 0;
  private range: THREE.Group;
  private frogs: Array<{ mesh: THREE.Group; z: number; x: number }> = [];

  constructor(host: ArcadeHost) {
    super(host, "#cbe6ea", [26, 78]);
    this.frame = { v: 46, h: 34 };
    const { builder: b } = host;
    this.range = buildRange({ keep: (item) => this.keep(item) }, "#cbe6ea"); this.scene.add(this.range);
    // Un tramo de arroyo que se repite: por lejos que llegue la piedra, siempre hay orilla.
    const bend = this.bake((g) => {
      b.box(g, 0, -0.52, -REACH / 2, 13, 1, REACH, "#5fb0c6");
      for (let i = 0; i < 44; i++) b.box(g, rand(-5.6, 5.6), -0.012, rand(-REACH + 1, -1), 0.05, 0.01, rand(0.6, 2.2), i % 2 ? "#a9dbe4" : "#7cc4d4");
      for (const s of [-1, 1]) {
        b.box(g, s * 86, -0.4, -REACH / 2, 160, 1, REACH, "#8fb05e"); b.box(g, s * 6.4, -0.32, -REACH / 2, 1.2, 0.9, REACH, "#c9ae7c");
        for (let i = 0; i < 22; i++) { const z = -2 - i * 4; plantTree(b, g, s * (9.5 + (i % 3) * 2.2), 0.1, z, 1.2 + (i % 4) * 0.25, i + (s > 0 ? 1 : 0)); b.sphere(g, s * (6.2 + rand(-0.4, 0.5)), 0.12, z + 1.6, rand(0.2, 0.5), i % 2 ? "#a3a59c" : "#8c9088", 0.6); for (let k = 0; k < 3; k++) { const x = s * (5.9 + rand(-0.2, 0.3)); const h = rand(0.5, 1.1); b.cylinder(g, x, h / 2, z + k * 0.3, 0.02, h, "#5f8f3f"); b.sphere(g, x, h, z + k * 0.3, 0.06, "#7a5236", 2.2); } }
      }
      // Marcas de distancia en banderines.
      for (let i = 1; i <= 6; i++) for (const s of [-1, 1]) { b.cylinder(g, s * 5.7, 0.8, -i * 15, 0.045, 1.8, "#8a5a38"); b.box(g, s * 5.35, 1.45, -i * 15, 0.7, 0.4, 0.04, PETALS[i % 6]); }
    });
    this.bends = [bend, bend.clone(), bend.clone()];
    this.scene.add(...this.bends);
    this.bake((g) => {
      b.box(g, 0, -0.08, 3.4, 4, 0.2, 3.4, "#b98350"); for (let i = 0; i < 6; i++) b.box(g, -1.7 + i * 0.68, 0.03, 3.4, 0.6, 0.04, 3.3, i % 2 ? "#c0905e" : "#a9794c");
    });
    for (let i = 0; i < 7; i++) {
      const x = rand(-4, 4), z = -12 - i * FROGS / 7;
      const mesh = this.bake((g) => buildFrog(b, g));
      mesh.position.set(Math.abs(x) < 1.2 ? 2 : x, 0, z);
      this.frogs.push({ mesh, z, x: mesh.position.x });
    }
    this.stone = this.bake((g) => { b.sphere(g, 0, 0, 0, 0.26, "#8c9088", 0.36); b.sphere(g, 0.05, 0.05, 0.04, 0.15, "#b9bdb4", 0.4); });
    const ring = this.keep(new THREE.RingGeometry(0.86, 1, 32));
    for (let i = 0; i < 8; i++) { const mesh = new THREE.Mesh(ring, this.keep(new THREE.MeshBasicMaterial({ color: "#f4fdff", transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }))); mesh.rotation.x = -Math.PI / 2; this.scene.add(mesh); this.rings.push({ mesh, t: 9 }); }
    this.cue = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.8, 0.95, 36)), this.keep(new THREE.MeshBasicMaterial({ color: "#ffd84d", transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthTest: false })));
    this.cue.rotation.x = -Math.PI / 2; this.cue.visible = false; this.scene.add(this.cue);
    this.hint = "Toca con la marca en lo verde: piedra bien rasa.";
    this.tell("Membrillo", "Plana, redonda y sin prisa. Como los buenos consejos.");
  }
  protected action() { return this.phase === "aim" ? "Lanzar" : "¡Rebota!"; }
  protected meter() { return this.phase === "aim" ? { value: this.tilt, from: 0.5, to: 0.7, label: "Inclinación" } : null; }
  private queued = false;
  tap() { if (this.over) super.tap(); else this.queued = true; }

  protected play(dt: number) {
    const press = this.input.pressed || this.queued;
    this.queued = false;
    if (this.phase === "aim" && !this.over) {
      this.tilt = (Math.sin(this.time * 2.6) + 1) / 2;
      this.z = 1.6; this.y = 1;
      if (press && this.time > 0.5) {
        this.speed = launch(this.tilt);
        this.phase = "fly"; this.vy = 1.4; this.hops = 0; this.flight = 0; this.tapped = null;
        this.host.sfx("bow", 0.6);
        this.hint = "Toca justo cuando roce el agua.";
      }
    } else if (this.phase === "fly") {
      this.flight += dt;
      if (press && this.tapped === null) this.tapped = this.flight;
      this.vy -= SKIP.gravity * dt;
      this.y += this.vy * dt; this.z -= this.speed * dt;
      const eta = (this.vy + Math.sqrt(Math.max(0, this.vy * this.vy + 2 * SKIP.gravity * Math.max(0, this.y)))) / SKIP.gravity;
      this.cue.visible = true;
      this.cue.position.set(0, 0.03, this.z - this.speed * eta);
      this.cue.scale.setScalar(0.35 + eta * 3.2);
      (this.cue.material as THREE.MeshBasicMaterial).color.set(eta < SKIP.good ? "#8fe08a" : "#ffd84d");
      // Se espera un suspiro por si el toque llega justo después.
      if (this.y <= 0 && (this.late += dt) > (this.tapped === null ? 0.07 : 0)) this.touch();
    } else if (this.phase === "sink") {
      this.y -= dt * 1.2;
      if ((this.wait -= dt) <= 0) { if (!this.left) this.travel(dt); else { this.phase = "aim"; this.time = 0; this.eye %= REACH; this.hint = "Otra vez: busca lo verde."; } }
    }
    if (this.phase !== "fly") this.cue.visible = false;
    this.stone.position.set(0, Math.max(this.y, this.phase === "fly" ? 0 : -2) + 0.08, this.z);
    this.stone.rotation.y += dt * this.speed * 1.8;
    if (!this.finale) this.eye += ((this.phase === "aim" ? 0 : this.z - 1.6) - this.eye) * Math.min(1, dt * (this.phase === "aim" ? 4 : 9));
    const k = this.trip * this.trip * (3 - 2 * this.trip);
    this.camera.position.set(0.8 * (1 - k), 2.7 + k * 0.9, 7.4 + this.eye);
    this.camera.lookAt(0, 0.4 + k * 2, -2.6 + this.eye - k * 6);
    this.range.position.z = this.camera.position.z - 150;
    const from = Math.floor(-(this.eye + 11) / REACH);
    this.bends.forEach((bend, i) => { bend.position.z = -(from + i) * REACH; });
    for (const r of this.rings) { r.t += dt; r.mesh.scale.setScalar(0.4 + r.t * 2.4); (r.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.75 - r.t * 0.8); }
    for (const f of this.frogs) { f.mesh.position.z = f.z + FROGS * Math.floor((this.eye + 10 - f.z) / FROGS); f.mesh.position.y = Math.abs(this.z - f.mesh.position.z) < 3 && this.phase === "fly" ? Math.abs(Math.sin(this.time * 9)) * 0.5 : 0; f.mesh.visible = !this.finale || f.mesh.position.z > this.finale.group.position.z + HOME.view; }
  }
  /** De donde se hundió la última piedra a la cascada, sin cortes. */
  private travel(dt: number) {
    if (!this.finale) {
      this.finale = new SkipFinale({ mobile: this.host.mobile, builder: this.host.builder, heroId: this.host.heroId, bake: (build, parent) => this.bake(build, parent), keep: (item) => this.keep(item), splash: (x, y, z) => this.burst(x, y, z, ["#f4fdff", "#d9f1f5"], 2, 1.1, 0.08) }, this.total >= GOOD);
      this.finale.group.position.z = this.z - HOME.ahead; this.scene.add(this.finale.group);
      this.from = this.eye; this.hint = "El arroyo sigue. A ver dónde acaba…";
    }
    this.trip = Math.min(1, this.trip + dt / HOME.seconds);
    const k = this.trip * this.trip * (3 - 2 * this.trip);
    this.eye = this.from + (this.finale.group.position.z + HOME.view - 7.4 - this.from) * k;
    this.finale.update(dt, this.time, this.trip);
    if (this.trip > 0.88 && !this.over) this.end();
  }
  private late = 0;
  private spot = 0;

  private touch() {
    const off = this.tapped === null ? null : this.tapped - (this.flight - this.late);
    this.late = 0;
    const how = judge(off);
    const ring = this.rings[this.spot++ % this.rings.length];
    ring.t = 0; ring.mesh.position.set(0, 0.02, this.z);
    this.speed *= SKIP.keep[how];
    this.y = 0.01; this.flight = 0; this.tapped = null;
    this.burst(0, 0.1, this.z, ["#e9fbff", "#a9dbe4"], how === "miss" ? 5 : 11, 2, 0.06);
    if (this.speed < SKIP.stop) {
      this.host.nature("plop", 0.8);
      this.phase = "sink"; this.left--; this.wait = this.left ? 1.3 : HOME.pause;
      this.total += this.hops; this.best = Math.max(this.best, this.hops);
      this.note(this.hops ? `${this.hops} ${this.hops === 1 ? "salto" : "saltos"}` : "Al fondo, y sin saludar.", this.hops > 3, 1.1);
      return;
    }
    this.hops++;
    this.vy = 2.1 + this.speed * 0.09;
    this.host.nature("plop", 0.45); this.host.buzz(how === "perfect" ? 18 : 8);
    if (how === "perfect") { this.host.sfx("pickup", 0.45); this.note(pick(["¡Rasante!", "¡Ni la mojó!", "¡Fina, fina!"]), true, 0.6); this.burst(0, 0.25, this.z, PETALS, 5, 1.4, 0.05); }
  }
  private end() {
    const record = this.host.keep("skip", this.total);
    this.finish(`${this.total} ${this.total === 1 ? "salto" : "saltos"} en total; el mejor tiro, ${this.best}.${record && this.total ? " ¡Récord del arroyo!" : ""}`, this.total >= GOOD);
    this.tell("Membrillo", this.total >= 16 ? "Mi padre hizo once una vez. Se lo contó a todo el mundo durante años. Las ranas aún se ríen." : "El arroyo devuelve las piedras. Tarda, pero las devuelve. Mira quién las trae.");
  }
  protected stats() { return [{ label: "Piedras", value: String(this.left) }, { label: "Saltos", value: String(this.hops) }, { label: "Total", value: String(this.total + (this.phase === "fly" ? this.hops : 0)) }]; }
}
