import * as THREE from "three";
import { Arcade, clamp, pick, PETALS, plantTree, rand, type ArcadeHost } from "./stage";
import { buildBird, buildSnail } from "./critters";

/**
 * Carrera de caracoles: cada toque empuja al tuyo y el impulso se gasta solo,
 * así que hay que tocar sin parar. La lechuga del camino da un turbo.
 */
export const SNAIL_RACE = { length: 15, base: 0.33, crawl: 0.25, boost: 0.64, tap: 0.17, turbo: 0.38, turboTime: 1.5, leaves: [3.2, 6.4, 9.4, 12.2],
  /** Dónde aparece el zorzal, lo que avisa, lo que mira y lo que cuesta que te vea. */ thrush: [4.7, 10.6], warn: 0.9, watch: 1.3, scare: 1.2 };
/** Primero avisa y luego mira: solo cuenta tocar mientras mira. */
export const thrushPhase = (elapsed: number): "warn" | "watch" | "gone" => (elapsed < SNAIL_RACE.warn ? "warn" : elapsed < SNAIL_RACE.warn + SNAIL_RACE.watch ? "watch" : "gone");
/** Impulso, de 0 a 1, tras `dt` segundos y los toques dados en ellos. */
export const snailPush = (push: number, dt: number, taps: number) => clamp(push + taps * SNAIL_RACE.tap - (0.35 + 0.9 * push) * dt, 0, 1);
export const snailSpeed = (push: number, turbo = false) => SNAIL_RACE.crawl + push * SNAIL_RACE.boost + (turbo ? SNAIL_RACE.turbo : 0);
const RIVALS = [["Siesta", "#7b8fd0", "#dfe5fb"], ["Don Prisas", "#e0a63f", "#fff3da"], ["Lechuga", "#8fb56b", "#f3f7dc"]] as const;
interface Racer { name: string; x: number; push: number; hide: number; pace: number; nap: number; model: ReturnType<typeof buildSnail>; done: number }

export class SnailRace extends Arcade {
  readonly id = "snails" as const;
  private racers: Racer[] = [];
  private count = 3.4;
  private taps = 0;
  private turbo = 0;
  private leaves: Array<{ x: number; mesh: THREE.Group }> = [];
  private places = 0;
  private thrushes = [...SNAIL_RACE.thrush];
  /** Segundos desde que se vio al zorzal; null si no está. */
  private alarm: number | null = null;
  private seen = false;
  private thrush: ReturnType<typeof buildBird>;
  private shade: THREE.Mesh;
  private follow = 0;

  constructor(host: ArcadeHost) {
    super(host, "#cdE6d2", [16, 40]);
    this.frame = { v: 34, h: 34 };
    const { builder: b } = host;
    const long = SNAIL_RACE.length;
    this.bake((g) => {
      b.box(g, long / 2, -0.55, -2, long + 40, 1, 26, "#7a9650");
      b.box(g, long / 2, -0.03, 0, long + 2.4, 0.08, 3.7, "#c0a06c");
      for (let i = 0; i <= 4; i++) b.box(g, long / 2, 0.03, -1.8 + i * 0.9, long + 2.2, 0.05, 0.06, "#fff3da");
      for (let i = 0; i < 4; i++) for (let k = 0; k < 6; k++) for (let c = 0; c < 3; c++) if ((k + c + i) % 2) b.box(g, long + c * 0.15, 0.018, -1.72 + i * 0.9 + k * 0.15, 0.15, 0.012, 0.15, "#3a2c21");
      for (const s of [-1, 1]) { b.taper(g, long + 0.15, 1, s * 2, 0.07, 0.06, 2.1, "#8a6242", 8); b.sphere(g, long + 0.15, 2.1, s * 2, 0.11, "#e8743b"); }
      b.soft(g, long + 0.15, 1.85, 0, 0.08, 0.45, 4, "#fff3da", 0.03);
      for (let i = 0; i < 12; i++) b.sphere(g, long + 0.1, 2.12, -1.8 + i * 0.33, 0.12, PETALS[i % 6], 0.7);
      for (let i = 0; i < 46; i++) { const x = -6 + i * 0.62; const z = i % 2 ? rand(-3.4, -2.3) : rand(2.2, 3); b.cylinder(g, x, 0.12, z, 0.018, 0.3, "#5f8f49"); b.sphere(g, x, 0.3, z, 0.1, PETALS[i % 6], 0.6); if (i % 4 === 0) b.sphere(g, x, 0.05, z - 0.3, 0.3, "#8bb060", 0.6); }
      for (let i = 0; i < 24; i++) plantTree(b, g, -10 + i * 1.7, -0.1, -7 - (i % 4) * 1.3, 1.1 + (i % 3) * 0.25, i);
      // Público: mariquitas en una ramita.
      for (let i = 0; i < 9; i++) { const x = 1.5 + i * 1.6; b.sphere(g, x, 0.15, -2.15, 0.14, "#d9483b", 0.75); b.sphere(g, x, 0.13, -2.02, 0.08, "#2b2222"); for (const s of [-1, 1]) b.sphere(g, x + s * 0.06, 0.23, -2.07, 0.028, "#2b2222"); }
    });
    const mine = ["Turbo", "#d9573f", "#fff3da"] as const;
    const order = [RIVALS[0], mine, RIVALS[1], RIVALS[2]];
    order.forEach(([name, shell, accent], i) => {
      const model = buildSnail(b, shell, accent);
      model.root.position.set(0, 0.02, -1.35 + i * 0.9);
      this.scene.add(model.root);
      this.racers.push({ name, x: 0, push: 0, hide: 0, pace: rand(0.92, 1.1), nap: rand(4, 9), model, done: 0 });
    });
    for (const x of SNAIL_RACE.leaves) {
      const mesh = this.bake((g) => { for (let i = 0; i < 5; i++) { const a = i * 1.26; const l = b.sphere(g, Math.cos(a) * 0.1, 0.1 + (i % 2) * 0.05, Math.sin(a) * 0.1, 0.13, i % 2 ? "#8fc963" : "#a9da7a", 0.45); l.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); } });
      mesh.position.set(x, 0.02, -0.45);
      this.leaves.push({ x, mesh });
    }
    this.thrush = buildBird(b, "#6d5847", "#e8cfa4", "#54422f");
    this.thrush.root.scale.setScalar(1.5);
    this.shade = new THREE.Mesh(this.keep(new THREE.CircleGeometry(1.1, 24)), this.keep(new THREE.MeshBasicMaterial({ color: "#2b2a1c", transparent: true, opacity: 0.28, depthWrite: false })));
    this.shade.rotation.x = -Math.PI / 2;
    this.thrush.root.visible = this.shade.visible = false;
    this.scene.add(this.thrush.root, this.shade);
    this.hint = "¡Toca muchas veces seguidas para darle velocidad!";
    this.say("El tuyo es Turbo, el rojo. ¡Dale, dale, dale! Y que no se deje la lechuga.");
  }
  private get mine() { return this.racers[1]; }

  protected play(dt: number) {
    const { host, input, mine } = this;
    if (this.count > 0) {
      const before = Math.ceil(this.count);
      this.count -= dt;
      const now = Math.ceil(this.count);
      if (now !== before) { host.sfx(now > 0 ? "thud" : "clear", 0.6); this.note(now > 0 ? String(Math.min(3, now)) : "¡Ya!", true, 0.8); }
    } else {
      this.watchOut(dt);
      const tap = input.pressed && !mine.done && !this.over && mine.hide === 0;
      if (tap) this.cheer();
      if (!mine.done) mine.push = snailPush(mine.push, dt, tap ? 1 : 0);
      this.turbo = Math.max(0, this.turbo - dt);
      this.graze();
      for (const r of this.racers) this.crawl(r, dt);
    }
    for (const [i, r] of this.racers.entries()) this.pose(r, i, dt);
    this.follow += (clamp(mine.x + 1.1, 1.6, SNAIL_RACE.length - 0.6) - this.follow) * Math.min(1, dt * 3);
    this.camera.position.set(this.follow + 1.6, 4.3, 9.4);
    this.camera.lookAt(this.follow, 0.25, 0);
    if (!this.over && mine.done) this.end();
    if (this.taps > 12) this.hint = null;
  }

  private cheer() {
    const { mine, host } = this;
    this.taps++;
    host.sfx("pickup", 0.28 + mine.push * 0.3);
    host.buzz(8);
    this.burst(mine.x - 0.4, 0.2, mine.model.root.position.z, ["#fff3da", "#f7cf6b"], mine.push > 0.7 ? 4 : 2, 0.9, 0.05, 3);
    if (this.taps % 40 === 0) { this.note("¡Turbo va lanzado!"); this.say(pick(["¡Vamos, Turbo! ¡Que se te despeina la concha!", "¡Mira cómo estira los ojos!", "¡Más, más! Hasta las mariquitas aplauden."])); }
  }
  /** Lechuga al paso: bocado y acelerón. */
  private graze() {
    const { mine, host } = this;
    const next = this.leaves[0];
    if (!next || mine.x + 0.3 < next.x) return;
    this.leaves.shift();
    next.mesh.removeFromParent();
    this.turbo = SNAIL_RACE.turboTime;
    host.sfx("cheese", 0.6);
    this.burst(next.x, 0.3, -0.45, ["#8fc963", "#a9da7a"], 12, 1.5, 0.06);
    this.note("¡Lechuga turbo!");
  }

  /** Pasa un zorzal: quien se queda quieto dentro de la concha sale con ventaja. */
  private watchOut(dt: number) {
    const { mine, host } = this;
    if (this.alarm === null) {
      if (mine.done || this.thrushes.length === 0 || mine.x < this.thrushes[0]) return;
      this.thrushes.shift();
      this.alarm = 0;
      this.seen = false;
      host.nature("chirp", 1);
      this.note("¡Un zorzal! ¡No toques!", true, SNAIL_RACE.warn + SNAIL_RACE.watch);
    } else this.alarm += dt;
    const total = SNAIL_RACE.warn + SNAIL_RACE.watch;
    const phase = thrushPhase(this.alarm);
    const k = this.alarm / total;
    const { root } = this.thrush;
    root.visible = this.shade.visible = phase !== "gone";
    root.position.set(this.follow - 7 + k * 14, 1.75 + Math.abs(k - 0.5) * 1.6, -0.9);
    this.thrush.flap(Math.sin(this.time * 12) * 0.6);
    this.shade.position.set(root.position.x, 0.05, 0);
    if (phase === "watch") {
      if (this.input.pressed && !mine.done && !this.seen) {
        this.seen = true;
        host.sfx("thud", 0.6);
        host.buzz(40);
        this.note("¡Te ha visto! ¡A la concha!", false, 1.4);
      }
      for (const r of this.racers) if (!r.done) r.hide = Math.max(r.hide, total - this.alarm);
      mine.push = 0;
    } else if (phase === "gone") {
      this.alarm = null;
      if (mine.done) return;
      if (this.seen) mine.hide = SNAIL_RACE.scare;
      else {
        mine.hide = 0;
        this.turbo = SNAIL_RACE.turboTime;
        host.sfx("cheese", 0.6);
        this.note("¡Ni te ha visto! ¡Turbo!");
      }
    }
  }

  private crawl(r: Racer, dt: number) {
    if (r.done) { r.x += dt * 0.12 * Math.max(0, 1 - (this.time - r.done)); return; }
    r.hide = Math.max(0, r.hide - dt);
    if (r !== this.mine) {
      r.push = Math.max(0, r.push - dt * 1.05);
      // Cada rival con su carácter: siestas, arranques y lechugas.
      r.nap -= dt;
      if (r.nap <= 0) { r.nap = rand(3.2, 7.5); if (Math.random() < 0.4) r.hide = rand(0.6, 1.6); else r.push = rand(0.7, 1.15); }
      const gap = this.mine.x - r.x;
      r.push = Math.max(r.push, clamp(gap * 0.16, 0, 0.42));
      if (r.hide === 0) r.x += (SNAIL_RACE.base * r.pace + r.push * SNAIL_RACE.boost * 0.78) * dt;
    } else if (r.hide === 0) r.x += snailSpeed(r.push, this.turbo > 0) * dt;
    if (r.x >= SNAIL_RACE.length) { r.done = this.time; this.places++; if (r === this.mine) this.rank = this.places; this.burst(r.x, 0.8, r.model.root.position.z, PETALS, 16, 1.8, 0.08); }
  }
  private rank = 0;

  private pose(r: Racer, i: number, dt: number) {
    const { root, flesh, house } = r.model;
    const wave = Math.sin(this.time * (4 + r.push * 5) + i * 1.7);
    root.position.x = r.x;
    const tucked = r.hide > 0 ? 0.22 : 1;
    const k = Math.min(1, dt * 9);
    flesh.scale.x += ((r.hide > 0 ? 0.4 : 1 + wave * (0.05 + r.push * 0.09)) - flesh.scale.x) * k;
    flesh.scale.y += (tucked - flesh.scale.y) * k;
    house.position.y = 0.36 - (1 - flesh.scale.y) * 0.08 + Math.abs(wave) * 0.02;
    house.rotation.z = wave * 0.04 - r.push * 0.08;
    (root as THREE.Group).rotation.z = 0;
  }
  private get place() { return this.mine.done ? this.rank : 1 + this.racers.filter((r) => r !== this.mine && r.x > this.mine.x).length; }

  private end() {
    const { place } = this;
    const record = this.host.keep("snails", place, true);
    this.finish(place === 1 ? `¡Turbo gana la carrera!${record ? " Primera victoria." : ""}` : `Turbo llega en el puesto ${place} de 4, y muy digno.`, place === 1);
    this.say(place === 1 ? "¡Una hoja de lechuga para el campeón! Y otra para los demás, claro." : "Ha disfrutado del paisaje. Eso también cuenta.");
  }
  protected action() { return this.count > 0 ? null : this.alarm !== null ? "¡Quieto!" : "¡Vamos!"; }
  protected meter() { return this.count > 0 ? null : { value: this.mine.push, from: 0, to: 0, label: "Impulso" }; }
  protected stats() { return [{ label: "Puesto", value: `${this.place}.º` }, { label: "Toques", value: String(this.taps) }, { label: "Meta", value: `${Math.max(0, Math.ceil((SNAIL_RACE.length - this.mine.x) * 10))} cm` }]; }
}
