import * as THREE from "three";
import { clamp, plantTree, rand, type ArcadeHost } from "./stage";
import { FOAM, SeaGame } from "./sea";

/** Cruce a nado: río arriba, contra la corriente y contra un salmón que no sabe perder. */
export const UPSTREAM = {
  length: 80, half: 4.4, /** Impulso por brazada, y cuánto se va por segundo. */ push: 1.05, drag: 1.15, /** Cuanto más rápido, menos rinde cada brazada: con ritmo cómodo ya se compite. */ top: 9,
  current: 1, /** Lo que suma un rápido. */ rapid: 0.7, /** Lo que ahorra ir detrás del salmón. */ wake: 0.55,
  /** Metros que devuelve un golpe. */ back: 1.4, safe: 1.1, /** Medio tronco. */ log: 1.25, limit: 75, pace: 2.05,
} as const;
/** Tramos de agua blanca: ahí hay que apurar el botón. */
export const RAPIDS = [[24, 35], [52, 64]] as const;
interface Trunk { x: number; at: number; vx: number; turn: number; hit: boolean; mesh: THREE.Group }

export class SalmonRace extends SeaGame {
  readonly id = "crossing" as const;
  private x = 0;
  private vx = 0;
  private at = 0;
  private speed = 0;
  private clock = 0;
  private rest = 0;
  private strokes = 0;
  private hits = 0;
  private stroke = 0;
  private reach = 0;
  private shaken = 0;
  private safe = 0;
  private spawn = 1.2;
  private trunks: Trunk[] = [];
  private spare: THREE.Group[] = [];
  private fish = { at: 0, x: 1.8, leap: 0, done: false, mesh: new THREE.Group(), tail: new THREE.Group() };
  private foam: THREE.InstancedMesh;
  private told = new Set<string>();

  constructor(host: ArcadeHost) {
    super(host, "#c4e6ee", [34, 88]);
    this.frame = { v: 46, h: 44 };
    const { builder: b } = host, L = UPSTREAM.length, bank = UPSTREAM.half + 1.1;
    this.bake((g) => {
      b.box(g, 0, -0.52, -L / 2 - 10, bank * 2 + 1, 1, L + 130, "#45a5c0");
      for (const [from, to] of RAPIDS) b.box(g, 0, -0.012, -(from + to) / 2, bank * 2, 0.02, to - from, "#7cc6d8", false);
      for (const s of [-1, 1]) {
        b.box(g, s * (bank + 20), -0.35, -L / 2 - 10, 40, 1, L + 130, "#8fb05e"); b.box(g, s * (bank + 0.5), -0.28, -L / 2 - 10, 1.4, 0.9, L + 130, "#c9ae7c");
        for (let i = 0; i < 34; i++) {
          const z = 14 - i * 4.2;
          plantTree(b, g, s * (bank + 3.4 + (i % 3) * 2.3), 0.12, z, 1.2 + (i % 4) * 0.25, i + (s > 0 ? 1 : 0));
          b.sphere(g, s * (bank + rand(0, 0.7)), 0.14, z + 1.8, rand(0.25, 0.6), i % 2 ? "#a3a59c" : "#8c9088", 0.65);
          for (let k = 0; k < 3; k++) { const x = s * (bank + rand(-0.1, 0.3)), h = rand(0.5, 1.1); b.cylinder(g, x, h / 2, z + k * 0.3, 0.02, h, "#5f8f3f"); b.sphere(g, x, h, z + k * 0.3, 0.06, "#7a5236", 2.2); }
        }
      }
      // Piedras de los rápidos, pegadas a la orilla para no estorbar.
      for (const [from, to] of RAPIDS) for (let at = from; at <= to; at += 2.4) for (const s of [-1, 1]) b.sphere(g, s * (bank - 0.25), 0.1, -at, rand(0.45, 0.7), "#7d827b", 0.7);
      // La meta: dos postes y una cinta de colores.
      for (const s of [-1, 1]) b.taper(g, s * bank, 1.7, -L, 0.14, 0.1, 3.4, "#8a5a38", 9);
      const wide = bank * 2, n = 14; for (let i = 0; i < n; i++) b.box(g, -bank + (i + 0.5) * wide / n, 3.1, -L, wide / n, 0.55, 0.06, i % 2 ? "#e2574a" : "#fff8ea", false);
    });
    this.salmon();
    this.foam = new THREE.InstancedMesh(this.keep(new THREE.PlaneGeometry(0.1, 1.2).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshBasicMaterial({ color: "#eefbff", transparent: true, opacity: 0.75 })), 110);
    this.foam.frustumCulled = false; this.scene.add(this.foam);
    this.vest();
    this.hint = "¡Pulsa rápido para avanzar! Muévete a los lados y esquiva los troncos.";
    this.say("El río empuja hacia atrás. Y ese salmón ya me miró feo.", true);
    this.draw(0);
  }

  /** El rival: plateado, colorado de esfuerzo y con cinta de deportista. */
  private salmon() {
    const { builder: b } = this.host, { mesh, tail } = this.fish;
    this.bake((g) => {
      b.sphere(g, 0, 0, 0, 0.4, "#d9836f", 0.95).scale.z = 1.9;
      b.sphere(g, 0, -0.1, -0.05, 0.36, "#f0d8cc", 0.8).scale.z = 1.8;
      b.sphere(g, 0, 0.02, -0.72, 0.27, "#8f9a86", 0.95);
      for (const s of [-1, 1]) {
        b.sphere(g, s * 0.2, 0.16, -0.78, 0.1, "#fffdf6"); b.sphere(g, s * 0.24, 0.17, -0.85, 0.05, "#2b211a");
        b.box(g, s * 0.2, 0.3, -0.8, 0.16, 0.04, 0.05, "#4b3a32", false).rotation.z = s * -0.5;
        const fin = b.sphere(g, s * 0.42, -0.08, -0.2, 0.2, "#b9604f", 0.3); fin.rotation.z = s * -0.5;
      }
      b.cylinder(g, 0, 0.09, -0.58, 0.31, 0.09, "#ffd24a").rotation.x = Math.PI / 2;
      b.sphere(g, 0, 0.42, 0.05, 0.2, "#b9604f", 1).scale.x = 0.25;
    }, mesh);
    this.bake((g) => { b.sphere(g, 0, 0, 0.16, 0.2, "#d9836f", 0.9).scale.x = 0.5; for (const s of [-1, 1]) { const f = b.sphere(g, 0, s * 0.17, 0.42, 0.2, "#b9604f", 1.3); f.scale.x = 0.18; f.rotation.x = s * -0.6; } }, tail);
    tail.position.z = 0.7; mesh.add(tail); this.scene.add(mesh);
  }

  /** Se dice una sola vez por partida. */
  private once(key: string, text: string) { if (!this.told.has(key)) { this.told.add(key); this.say(text, true); } }
  private flow(at: number) { return UPSTREAM.current + (RAPIDS.some(([a, b]) => at > a && at < b) ? UPSTREAM.rapid : 0); }

  private launch() {
    const { half, log } = UPSTREAM, near = this.trunks.filter((t) => t.at > this.at + 14);
    // Siempre queda paso: dos troncos seguidos nunca tapan el ancho entero.
    let x = rand(-half + 0.6, half - 0.6);
    if (near.some((t) => Math.abs(t.at - this.at - 26) < 3.5 && Math.abs(t.x - x) > log)) x = near[0].x;
    const mesh = this.spare.pop() ?? this.copy("tronco", (g) => {
      const { builder: b } = this.host;
      b.cylinder(g, 0, 0.08, 0, 0.34, UPSTREAM.log * 2, "#8a5a38").rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) { b.cylinder(g, s * (UPSTREAM.log + 0.01), 0.08, 0, 0.27, 0.04, "#e0b981").rotation.z = Math.PI / 2; b.cylinder(g, s * (UPSTREAM.log + 0.03), 0.08, 0, 0.13, 0.04, "#c08f58").rotation.z = Math.PI / 2; }
      b.taper(g, 0.4, 0.5, 0, 0.09, 0.05, 0.4, "#7a4d30", 6); b.sphere(g, 0.44, 0.76, 0, 0.15, "#8fc46a", 0.6);
    });
    mesh.visible = true; mesh.rotation.set(0, 0, 0);
    this.trunks.push({ x, at: this.at + 26, vx: this.at > 40 ? rand(-0.5, 0.5) : 0, turn: rand(-0.16, 0.16), hit: false, mesh });
  }

  protected play(dt: number) {
    const { input, host, fish } = this;
    this.shaken = Math.max(0, this.shaken - dt); this.safe = Math.max(0, this.safe - dt); this.rest = Math.max(0, this.rest - dt);
    if (this.over) { this.speed *= Math.exp(-2 * dt); this.draw(dt); return; }
    this.clock += dt;
    if (this.time > 9) this.hint = null;
    if (input.pressed && this.rest === 0 && this.shaken === 0) {
      this.rest = 0.06; this.strokes++; this.reach += Math.PI;
      this.speed = this.speed + UPSTREAM.push * (1 - this.speed / UPSTREAM.top);
      if (this.strokes % 2) host.sfx("splash", 0.18);
      this.burst(this.x + (this.strokes % 2 ? 0.5 : -0.5), 0.15, -this.at - 0.6, FOAM, 3, 1.5, 0.06);
    }
    this.speed *= Math.exp(-UPSTREAM.drag * dt);
    const wake = !fish.done && fish.at - this.at > 0.8 && fish.at - this.at < 6 && Math.abs(fish.x - this.x) < 0.9;
    if (wake) this.once("estela", "¡Detrás del salmón empuja menos! Gracias, pescado.");
    this.vx += (clamp(input.move.x, -1, 1) * 3.6 - this.vx) * Math.min(1, dt * 6);
    this.x = clamp(this.x + this.vx * dt, -UPSTREAM.half, UPSTREAM.half);
    this.at = Math.max(0, this.at + (this.speed - this.flow(this.at) * (wake ? UPSTREAM.wake : 1)) * dt);
    if (this.flow(this.at) > UPSTREAM.current) this.once("rapido", "¡Rápidos! ¡Más brazos, más brazos!");
    this.race(dt);
    this.drift(dt);
    if (this.at >= UPSTREAM.length) this.arrive();
    else if (this.clock >= UPSTREAM.limit) this.finish("La corriente te devolvió a la playa. El salmón saluda.", false);
    this.draw(dt);
  }

  /** El salmón va a lo suyo: si se escapa mucho afloja, y si se queda atrás aprieta. */
  private race(dt: number) {
    const { fish } = this;
    if (fish.done) return;
    const gap = fish.at - this.at, pace = UPSTREAM.pace * (gap > 8 ? 0.86 : gap < -6 ? 1.12 : 1) * (this.flow(fish.at) > UPSTREAM.current ? 0.85 : 1);
    fish.at += pace * dt;
    fish.x += (Math.sin(this.clock * 0.45 + 1) * 2.7 - fish.x) * Math.min(1, dt * 1.4);
    fish.leap = Math.max(0, fish.leap - dt);
    if (!fish.leap && this.trunks.some((t) => t.at - fish.at > 0 && t.at - fish.at < 1.9 && Math.abs(t.x - fish.x) < UPSTREAM.log + 0.4)) { fish.leap = 0.9; this.host.nature("plop", 0.4); }
    if (fish.at >= UPSTREAM.length) { fish.done = true; this.host.sfx("thud", 0.4); this.note("El salmón ya llegó. ¡Termina igual!", false, 1.4); }
  }

  private drift(dt: number) {
    const { host } = this;
    if ((this.spawn -= dt) <= 0 && this.at < UPSTREAM.length - 14) { this.spawn = rand(1.5, 2.3) - Math.min(0.5, this.at / 160); this.launch(); }
    this.trunks = this.trunks.filter((t) => {
      t.at -= (this.flow(t.at) + 0.9) * dt;
      t.x = clamp(t.x + t.vx * dt, -UPSTREAM.half + 0.3, UPSTREAM.half - 0.3);
      if (!t.hit && this.safe === 0 && Math.abs(t.at - this.at) < 0.6 && Math.abs(t.x - this.x) < UPSTREAM.log + 0.35) {
        t.hit = true; this.hits++; this.safe = UPSTREAM.safe; this.shaken = 0.35;
        this.speed *= 0.25; this.at = Math.max(0, this.at - UPSTREAM.back);
        host.sfx("hit", 0.7); host.buzz(50); this.note("¡Tronco!", false, 0.8);
        this.burst(this.x, 0.3, -this.at - 0.8, ["#8a5a38", "#e9fbff"], 14, 2.2, 0.08);
      }
      if (t.at > this.at - 9) return true;
      t.mesh.visible = false; this.spare.push(t.mesh); return false;
    });
  }

  private arrive() {
    const seconds = Math.round(this.clock * 10) / 10, won = !this.fish.done, record = this.host.keep("crossing", seconds, true);
    this.burst(this.x, 1, -this.at, ["#ffd24a", "#e2574a", "#ffffff", "#4f8fc0"], 34, 3, 0.09);
    this.finish(`${won ? "¡Le ganaste al salmón!" : "Ganó el salmón."} ${seconds.toLocaleString("es")} s${this.hits ? `, ${this.hits} ${this.hits === 1 ? "tronco" : "troncos"}` : " sin tocar un tronco"}.${record ? " ¡Tu mejor tiempo!" : ""}`, won);
    this.say(won ? "Él lo hace para poner huevos. Yo, por un pan amasado." : "Entrena desde que era una ova. No es comparable.", true);
  }

  private draw(dt: number) {
    const { x, at, time, fish } = this;
    this.stroke += (this.reach - this.stroke) * Math.min(1, dt * 11);
    this.holder.position.set(x, 0.02 + Math.sin(time * 2.4) * 0.05 - this.shaken * 0.5, -at + 0.6);
    this.holder.rotation.set(0, -this.vx * 0.1, Math.sin(this.stroke) * 0.16 + (this.shaken ? Math.sin(time * 40) * 0.2 : 0));
    this.crawl(this.stroke, 1.36, Math.min(1.2, 0.4 + this.speed * 0.2));
    if (this.over) { this.hero.root.rotation.x = 0; this.holder.position.y = -0.35; this.hero.arm.rotation.set(-2.8, 0, 0.2); this.hero.armL.rotation.set(-2.8, 0, -0.2); }
    // El salto del salmón: arco limpio, casi presumido.
    const k = fish.leap ? 1 - fish.leap / 0.9 : 0, proud = fish.done ? Math.abs(Math.sin(time * 3.4)) * 0.7 : 0;
    fish.mesh.position.set(fish.x, 0.05 + Math.sin(k * Math.PI) * 1.35 + proud, -fish.at + 0.4);
    fish.mesh.rotation.set(fish.leap ? Math.cos(k * Math.PI) * 0.8 : 0, Math.sin(time * 9) * 0.1, 0);
    fish.tail.rotation.y = Math.sin(time * 14) * 0.6;
    for (const t of this.trunks) { t.mesh.position.set(t.x, Math.sin(time * 2 + t.at) * 0.05 - (t.hit ? 0.25 : 0), -t.at); t.mesh.rotation.y = t.turn; t.mesh.rotation.x = time * 0.8; }
    const m = new THREE.Matrix4(), scale = new THREE.Vector3(), turn = new THREE.Quaternion(), spot = new THREE.Vector3();
    for (let i = 0; i < 110; i++) {
      // La espuma corre río abajo: así se ve que el agua empuja.
      const span = 60, z = -at + 8 - ((((i * 3.7 - time * 2.6 - at) % span) + span) % span), fast = this.flow(-z) > UPSTREAM.current;
      spot.set(Math.sin(i * 12.9) * (UPSTREAM.half + 0.7), 0.03, z);
      this.foam.setMatrixAt(i, m.compose(spot, turn, scale.set(fast ? 2.4 : 1, 1, (fast ? 1.3 : 0.6) + (i % 4) * 0.25)));
    }
    this.foam.instanceMatrix.needsUpdate = true;
    this.camera.position.set(x * 0.55, 4.3, -at + 6.4);
    this.camera.lookAt(x * 0.6, 0.2, -at - 6.5);
  }
  protected action() { return "¡Nada!"; }
  protected meter() { return { value: Math.min(1, this.speed / 5), from: 0, to: 0, label: "Impulso" }; }
  protected stats() { return [{ label: "Puesto", value: this.fish.at > this.at ? "2.º" : "1.º" }, { label: "Tiempo", value: `${Math.floor(this.clock)} s` }, { label: "Meta", value: `${Math.max(0, Math.ceil(UPSTREAM.length - this.at))} m` }]; }
}
