import * as THREE from "three";
import { rand, type ArcadeHost } from "./stage";
import { FOAM, SeaGame } from "./sea";

/** Cien metros en piscina: un botón por brazo. Se nada alternándolos sin apurarse ni dormirse. */
export const POOL = { length: 50, lanes: 6, lane: 1.7, /** Segundos ideales entre un brazo y el otro, y margen a cada lado. */ gap: 0.54, slack: 0.15, /** Lo que cabe en la barra, en segundos. */ span: 1, push: 0.74, /** Metros antes de la pared en los que vale el viraje. */ turn: 3.4, limit: 95 } as const;
const RIVALS = [["#e2574a", 1.5], ["#ffd24a", 1.92], ["#4fa36a", 2.3], ["#8f7fd0", 1.72], ["#f0803c", 2.08]] as const;

type Side = "left" | "right";

export class OlympicPool extends SeaGame {
  readonly id = "olympic" as const;
  readonly keys = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right" } as const;
  readonly padKeys = { lb: "left" } as const;
  choose(id: string) { if (!this.over) this.queue.push(id === "left" ? "left" : "right"); }
  /** Tocar media pantalla vale como su brazo; el botón principal solo salta y vira. */
  private presses(): Array<Side | null> {
    const { pressed, at } = this.input, list: Array<Side | null> = this.queue.splice(0);
    if (pressed) list.push(at ? at.x < 0 ? "left" : "right" : null);
    return list;
  }
  private at = 0;
  private speed = 0;
  private count = 3.4;
  private go = false;
  private started = false;
  private clock = 0;
  private extra = 0;
  /** Segundos desde la última brazada, y con qué brazo fue. */
  private since = 0;
  private last: Side | null = null;
  private queue: Side[] = [];
  /** Tirón hacia la corchera por repetir brazo. */
  private sway = 0;
  private combo = 0;
  private best = 0;
  private stroke = 0;
  private reach = 0;
  private spin = 0;
  private turned = false;
  private gulp = 0;
  private view = 1;
  private rank = 0;
  private rivals: Array<{ mesh: THREE.Group; arms: THREE.Group[]; at: number; pace: number; lane: number; done: boolean }> = [];
  private foam: THREE.InstancedMesh;

  constructor(host: ArcadeHost) {
    super(host, "#dff2f5", [40, 130]);
    this.frame = { v: 46, h: 44 };
    const { builder: b } = host, wide = POOL.lanes * POOL.lane, L = POOL.length;
    this.bake((g) => {
      b.box(g, 0, -0.35, -L / 2, 40, 0.3, L + 30, "#e8e2d4");
      b.box(g, 0, -0.14, -L / 2, wide + 0.5, 0.2, L + 0.4, "#46b4d6");
      for (const s of [-1, 1]) { b.box(g, s * (wide / 2 + 1.7), 0.02, -L / 2, 3, 0.3, L + 6, "#f7f4ea"); b.box(g, s * (wide / 2 + 0.28), 0.1, -L / 2, 0.2, 0.2, L + 0.6, "#4f8fc0"); }
      for (const z of [1.7, -L - 1.7]) { b.box(g, 0, 0.02, z, wide + 6.4, 0.3, 3, "#f7f4ea"); }
      // Líneas del fondo y corcheras de colores.
      for (let i = 0; i < POOL.lanes; i++) b.box(g, (i - (POOL.lanes - 1) / 2) * POOL.lane, -0.03, -L / 2, 0.2, 0.01, L - 4, "#2f7fae", false);
      for (let i = 1; i < POOL.lanes; i++) for (let k = 0; k < 50; k++) b.sphere(g, (i - POOL.lanes / 2) * POOL.lane, 0.04, -0.5 - k, 0.09, k < 5 || k > 44 ? "#e2574a" : k % 2 ? "#fff8ea" : "#4f8fc0", 0.8);
      for (let i = 0; i < POOL.lanes; i++) for (const z of [1, -L - 1]) { const x = (i - (POOL.lanes - 1) / 2) * POOL.lane; b.soft(g, x, 0.45, z, 0.8, 0.6, 0.7, "#fff8ea", 0.06); b.soft(g, x, 0.78, z, 0.84, 0.08, 0.76, "#2f5fa8", 0.03); }
      // Graderías con público de colores y banderines.
      for (const s of [-1, 1]) for (let r = 0; r < 4; r++) {
        b.box(g, s * (wide / 2 + 4.4 + r * 1.3), 0.2 + r * 0.55, -L / 2, 1.3, 0.8 + r * 0.6, L, r % 2 ? "#c9d4da" : "#b4c4cc");
        for (let k = 0; k < 24; k++) if ((k * 7 + r * 5) % 4) { const x = s * (wide / 2 + 4.4 + r * 1.3), z = -1.5 - k * 2.05, c = ["#c98a5a", "#e8d8c0", "#8a6a4a", "#d9b98a"][(k + r) % 4], y = 0.95 + r * 0.87; b.sphere(g, x, y, z, 0.3, ["#e2574a", "#ffd24a", "#4f8fc0", "#8fc46a", "#f29ac0"][(k * 3 + r) % 5], 1.1); b.sphere(g, x, y + 0.45, z, 0.23, c); for (const u of [-1, 1]) b.sphere(g, x, y + 0.66, z + u * 0.13, 0.085, c); }
      }
      for (const z of [-5, -L + 5]) { for (const s of [-1, 1]) b.cylinder(g, s * (wide / 2 + 0.6), 1.5, z, 0.05, 3, "#fff8ea"); for (let i = 0; i < 14; i++) b.taper(g, -wide / 2 + 0.2 + i * 0.75, 2.75, z, 0.02, 0.2, 0.4, ["#e2574a", "#ffd24a", "#4f8fc0"][i % 3], 3); }
    });
    RIVALS.forEach(([cap, pace], i) => {
      const lane = i < 2 ? i : i + 1, mesh = new THREE.Group(), fur = ["#c98a5a", "#8a6a4a", "#e8d8c0", "#a59a90", "#d9b98a"][i];
      this.bake((g) => { b.sphere(g, 0, 0, 0.2, 0.25, fur, 0.8).scale.z = 1.05; b.sphere(g, 0, 0.1, -0.42, 0.21, fur); b.sphere(g, 0, 0.17, -0.42, 0.215, cap, 0.85); for (const s of [-1, 1]) b.sphere(g, s * 0.13, 0.02, 0.75, 0.09, fur, 0.7); }, mesh);
      const arms = [-1, 1].map((s) => { const arm = new THREE.Group(); arm.position.set(s * 0.24, 0.05, -0.15); this.bake((g) => { b.sphere(g, 0, 0, -0.26, 0.08, fur, 1).scale.z = 0.55; }, arm); mesh.add(arm); return arm; });
      this.scene.add(mesh);
      this.rivals.push({ mesh, arms, at: 0, pace: pace * rand(0.96, 1.04), lane, done: false });
    });
    this.foam = new THREE.InstancedMesh(this.keep(new THREE.PlaneGeometry(0.07, 0.9).rotateX(-Math.PI / 2)), this.keep(new THREE.MeshBasicMaterial({ color: "#f2fdff", transparent: true, opacity: 0.6 })), 60);
    this.foam.frustumCulled = false; this.scene.add(this.foam);
    const m = new THREE.Matrix4(); for (let i = 0; i < 60; i++) this.foam.setMatrixAt(i, m.makeTranslation(Math.sin(i * 12.9) * wide / 2, 0, -(i * 3.71) % L));
    this.hint = "Espera el «¡Ya!». Antes de tiempo hay recargo.";
    this.say("Cien metros: ida, viraje y vuelta. El gorro también nada.", true);
    this.draw(0);
  }
  private static readonly mine = 2;
  private laneX(lane: number) { return (lane - (POOL.lanes - 1) / 2) * POOL.lane; }
  private get goal() { return POOL.length * 2; }

  protected play(dt: number) {
    const { host } = this, presses = this.presses(), pressed = presses.length > 0;
    this.gulp = Math.max(0, this.gulp - dt); this.sway *= Math.exp(-3 * dt);
    if (this.over) { this.speed *= Math.exp(-2 * dt); this.draw(dt); return; }
    if (!this.go) {
      const before = Math.ceil(this.count); this.count -= dt;
      if (Math.ceil(this.count) !== before) { if (this.count > 0) { host.sfx("thud", 0.6); this.note(String(Math.min(3, Math.ceil(this.count))), true, 0.8); } else { this.go = true; host.bell(); this.note("¡Ya!", true, 0.9); this.hint = "Izquierda, derecha, izquierda… Cambia de brazo cuando la marca llegue a lo verde."; } }
      if (pressed && this.count < 1.6 && !this.extra) { this.extra = 2; host.sfx("hit", 0.6); this.note("Salida en falso: +2 s", false, 1.1); }
      this.draw(dt); return;
    }
    this.clock += dt;
    if (this.clock > 9) this.hint = null;
    if (!this.started) {
      if (pressed) { this.started = true; const fast = this.clock < 0.45; this.speed = fast ? 4.4 : 3.3; host.sfx("splash", 0.9); host.buzz(24); this.burst(this.laneX(OlympicPool.mine), 0.3, -2, FOAM, 24, 3, 0.09); if (fast) this.note("¡Salida perfecta!", true, 1); }
    } else this.swimOn(dt, presses);
    for (const r of this.rivals) if (!r.done) {
      const near = r.at % POOL.length > POOL.length - 2 ? 0.75 : 1;
      r.at += r.pace * near * (this.clock < 1 ? 1.5 : 1) * (1 + Math.sin(this.clock * 0.7 + r.lane) * 0.06) * dt;
      if (r.at >= this.goal) { r.at = this.goal; r.done = true; this.rank++; }
    }
    if (this.at >= this.goal) this.touch(); else if (this.clock >= POOL.limit) this.finish("Se apagaron las luces de la piscina. Mañana hay otra serie.", false);
    this.draw(dt);
  }
  /** Con el envión, los brazos piden ir algo más seguidos. */
  private get gap() { return POOL.gap - Math.min(0.12, this.combo * 0.007); }
  private swimOn(dt: number, presses: ReadonlyArray<Side | null>) {
    this.since += dt;
    for (const side of presses) if (!this.turned && POOL.length - this.at < POOL.turn) this.turn(); else if (side) this.pull(side);
    this.speed *= Math.exp(-0.56 * dt);
    this.at += this.speed * dt;
    if (!this.turned && this.at >= POOL.length) { this.turned = true; this.spin = 0.7; this.at = POOL.length; this.speed = 0.6; this.combo = 0; this.last = null; this.host.sfx("thud", 0.7); this.note("¡La pared! Te dio la vuelta ella.", false, 1.1); }
  }
  private turn() {
    const { host } = this, close = POOL.length - this.at < 1.6;
    this.turned = true; this.spin = 0.7; this.at = POOL.length; this.speed = close ? 4.4 : 3.6; this.last = null;
    host.sfx("splash", 0.9); host.buzz(30); this.note(close ? "¡Viraje perfecto!" : "Buen viraje", true, 1); this.burst(this.laneX(OlympicPool.mine), 0.3, -POOL.length + 0.4, FOAM, 24, 3, 0.09);
  }
  private pull(side: Side) {
    const { host, since, gap } = this;
    if (side === this.last) {
      this.combo = 0; this.speed *= 0.82; this.gulp = 0.4; this.sway = side === "left" ? 0.4 : -0.4;
      host.sfx("thud", 0.4); host.buzz(30); this.note(`Ahora toca el ${side === "left" ? "derecho" : "izquierdo"}`, false, 0.8);
      return;
    }
    // El primer brazo es libre: el dibujo empieza por el que se haya pedido.
    const first = this.last === null;
    if (first && Math.round(this.reach / Math.PI) % 2 !== (side === "left" ? 0 : 1)) { this.reach += Math.PI; this.stroke = this.reach; }
    this.last = side; this.since = 0; this.reach += Math.PI;
    const x = this.laneX(OlympicPool.mine) + (side === "left" ? -0.4 : 0.4);
    if (first || Math.abs(since - gap) <= POOL.slack) {
      this.combo++; this.best = Math.max(this.best, this.combo); this.speed += POOL.push;
      host.sfx("splash", 0.3); host.buzz(8);
      const { z, dir } = this.spot(this.at); this.burst(x, 0.15, z - dir * 0.6, FOAM, 5, 1.4, 0.06);
      if (this.combo % 10 === 0) this.note(`${this.combo} seguidas`, true, 0.9);
    } else if (since < gap) { this.combo = 0; this.speed += 0.3 * (since / gap) ** 2; this.gulp = 0.25; host.sfx("thud", 0.25); this.note("Muy rápido: estira el brazo", false, 0.7); }
    else { this.combo = Math.max(0, this.combo - 3); this.speed += 0.45; host.sfx("splash", 0.2); }
  }
  private touch() {
    const seconds = Math.round((this.clock + this.extra) * 10) / 10, place = this.rank + 1, record = this.host.keep("olympic", seconds, true);
    this.at = this.goal;
    this.burst(this.laneX(OlympicPool.mine), 1, -0.4, ["#ffd24a", "#e2574a", "#ffffff", "#4f8fc0"], 34, 3, 0.09);
    this.finish(`${place}.º en ${seconds.toLocaleString("es")} s · ${this.best} brazadas seguidas.${record ? " ¡Tu mejor marca!" : ""}`, place <= 3);
    this.say(place === 1 ? "¡Oro! Que alguien le avise al cronómetro, que no lo cree." : "Tocaste la pared con estilo. La pared agradece.", true);
  }
  private spot(at: number) { return at <= POOL.length ? { z: -at, dir: 1 } : { z: -(POOL.length * 2 - at), dir: -1 }; }
  private draw(dt: number) {
    const { time } = this, { z, dir } = this.spot(this.at), x = this.laneX(OlympicPool.mine) + this.sway;
    this.stroke += (this.reach - this.stroke) * Math.min(1, dt * 6);
    this.spin = Math.max(0, this.spin - dt);
    // La cámara da la vuelta con el viraje.
    this.view += (dir - this.view) * Math.min(1, dt * 3.4);
    if (!this.started) {
      this.holder.position.set(x, 0.82, 1); this.holder.rotation.set(0, 0, 0);
      this.hero.animate({ speed: 0, spraying: false, heat: false, cheer: false, blocked: false, dancing: false }, time, dt);
      this.hero.root.rotation.x = this.go || this.count < 1.6 ? 0.5 : 0; this.hero.arm.rotation.set(-0.6, 0, 0); this.hero.armL.rotation.set(-0.6, 0, 0);
    } else {
      this.holder.position.set(x, 0.06 + Math.sin(time * 2) * 0.03 - this.gulp * 0.25, z + 0.5 * dir);
      this.holder.rotation.set(this.spin > 0 ? (0.7 - this.spin) / 0.7 * -Math.PI * 2 : 0, dir > 0 ? 0 : Math.PI, Math.sin(this.stroke) * 0.16);
      this.crawl(this.stroke, 1.38, Math.min(1, this.speed * 0.4));
      if (this.over) { this.holder.rotation.x = 0; this.hero.root.rotation.x = 0; this.holder.position.y = -0.35; this.hero.arm.rotation.set(-2.8, 0, 0.2); this.hero.armL.rotation.set(-2.8, 0, -0.2); }
    }
    for (const r of this.rivals) {
      const p = this.spot(r.at); r.mesh.position.set(this.laneX(r.lane), 0.03 + Math.sin(time * 2.4 + r.lane) * 0.03, r.at ? p.z : -0.5); r.mesh.rotation.y = p.dir > 0 ? 0 : Math.PI;
      r.arms.forEach((arm, i) => { arm.rotation.x = this.go && !r.done ? time * 6 * (r.pace / 1.9) + i * Math.PI + r.lane : 0; });
    }
    const angle = (1 - this.view) / 2 * Math.PI, back = 5.6;
    this.camera.position.set(x + Math.sin(angle) * back + 0.9, 3.7, z + Math.cos(angle) * back);
    this.camera.lookAt(x - Math.sin(angle) * 5 + 0.2, 0.2, z - Math.cos(angle) * 5);
  }
  protected meter() { const { gap } = this; return this.started ? { value: Math.min(1, this.since / POOL.span), from: (gap - POOL.slack) / POOL.span, to: (gap + POOL.slack) / POOL.span, label: "Cambio de brazo" } : null; }
  /** Un botón por pulgar. Se enciende el brazo que toca; en la pared, los dos. */
  hud() {
    const shown = super.hud();
    if (this.over) return shown;
    const wall = this.started && !this.turned && POOL.length - this.at < POOL.turn, label = !this.started ? "Saltar" : wall ? "¡Virar!" : null;
    const lit = (side: Side) => !this.started ? this.go : wall || this.last !== null && this.last !== side && this.since >= this.gap - POOL.slack;
    const arm = (id: Side, name: string, key: string) => ({ id, label: label ?? name, icon: id, at: id === "left" ? "l" as const : "r" as const, on: lit(id), key });
    return { ...shown, action: null, pad: [arm("left", "Izquierdo", "←"), arm("right", "Derecho", "→")] };
  }
  protected stats() { const place = 1 + this.rivals.filter((r) => r.at > this.at).length; return [{ label: "Puesto", value: `${place}.º` }, { label: "Tiempo", value: `${Math.floor(this.clock + this.extra)} s` }, { label: "Seguidas", value: String(this.combo) }, { label: "Meta", value: `${Math.max(0, Math.ceil(this.goal - this.at))} m` }]; }
}
