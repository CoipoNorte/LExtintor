import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { ActivityHud } from "../rules/campActivities";
import { CupArt, FOLDS, titleOf, type ArtTool } from "./cupArt";
import { Arcade, clamp, type ArcadeHost } from "./stage";
import type { Dish } from "./tastingLines";

export { cup, saucer } from "./cups";

/**
 * Lo común de las bebidas: un ritual, no una prueba. Cada paso es un gesto de
 * verdad y espera a quien lo hace; nada se quema, se derrama ni resta. Lo que
 * se elige y cómo se hace da el sabor; al final, la taza es un lienzo.
 */
export type Gesture = "pick" | "hold" | "tap" | "heat" | "sway" | "breathe" | "art";
export interface BrewStep {
  id: string; name: string; hint: string; action: string; kind: Gesture;
  /** Segundos de gesto seguido, golpes o respiraciones que pide. */
  span?: number;
  /** Agua: grados buenos, y de cuántos a cuántos sube. */
  heat?: { from: number; to: number; low: number; high: number };
  /** Para elegir: nombre, lo que aporta al sabor y su color. */
  picks?: readonly { id: string; label: string; flavor: string; color: string }[]; /** Cuántos se eligen. */ many?: number;
  /** Lo que se cuenta al terminar el gesto: el porqué del paso. */
  done: string;
}
/** Encuadre de un paso: centro de lo que se usa y a qué distancia se mira. */
export interface Focus { x: number; y: number; far: number; /** Altura de la cámara sobre el centro. */ up?: number }
/** De 0 a 20 según lo lejos que quede de la franja. */
export const grade = (value: number, from: number, to: number, slack = 0.22) => Math.round(20 * Math.max(0, 1 - Math.max(0, from - value, value - to) / slack));
/** Batir: cada cambio de sentido suma; quieto, se apaga. */
export const WHISK = { gain: 0.17, fade: 0.62, band: [0.5, 0.82] as const };
export const whiskPace = (pace: number, dt: number, turns: number) => clamp(pace + turns * WHISK.gain - pace * WHISK.fade * dt * 1.6, 0, 1);

export abstract class BrewBar extends Arcade {
  protected step = 0;
  /** Avance del paso, de 0 a 1; en el agua, los grados. */
  protected value = 0;
  protected clock = 0;
  protected rest = 0;
  protected queued = false;
  protected hits = 0;
  /** Se está haciendo el gesto ahora mismo. */
  protected busy = false;
  /** Vaivén: ritmo y lado de la mano. */
  protected pace = 0; protected side = 0;
  /** Lo elegido, en orden, y el sabor que deja. */
  protected chosen: { id: string; label: string; flavor: string; color: string }[] = [];
  protected care = 0;
  protected art: CupArt;
  protected tool = 0;
  private cursor = 0; private nudged = false; private cooling = false;
  private brush = { x: 0, y: 0 };
  private tip: THREE.Mesh;
  protected pulse: THREE.Mesh;
  private steam: THREE.Sprite[] = [];
  private view: Focus | null = null; private lift = 0;
  readonly keys = { KeyQ: "tool", KeyR: "fold", KeyF: "done", Digit1: "tool:0", Digit2: "tool:1", Digit3: "tool:2", Digit4: "tool:3" };
  readonly padKeys = { y: "done", lb: "tool" } as const;

  protected abstract readonly steps: readonly BrewStep[];
  protected abstract readonly tools: readonly ArtTool[];
  protected abstract focus(id: string): Focus;
  protected abstract dress(id: string, dt: number): void;
  protected abstract readonly dish: Dish;
  /** Dónde está la taza que se decora. */
  protected abstract readonly table: { x: number; y: number; z: number };
  /** Por dónde sale el vapor y cuánto, o null. */
  protected abstract vapor(id: string): { x: number; y: number; z: number; much: number } | null;
  /** Ruido y chispas del gesto, a cada rato. */
  protected feel(_id: string) { /* cada bebida suena a lo suyo */ }

  constructor(host: ArcadeHost, sky: string, tones: { base: string; edge: string; glow: string }, radius: number) {
    super(host, sky, [16, 40]);
    this.frame = { v: 34, h: 30 };
    this.shadeAt(0.6, 0.4, 7.5);
    this.art = this.keep(new CupArt(radius, tones));
    this.art.mesh.visible = false;
    this.scene.add(this.art.mesh);
    this.tip = this.part(new THREE.RingGeometry(0.045, 0.06, 28), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.85, depthTest: false }));
    this.tip.rotation.x = -Math.PI / 2; this.tip.renderOrder = 6; this.tip.visible = false;
    this.pulse = this.part(new THREE.RingGeometry(0.95, 1, 56), new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.7, depthTest: false }));
    this.pulse.visible = false;
    this.pulse.renderOrder = 5;
    // Vapor de bordes difusos: nada de discos.
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 64;
    const pen = canvas.getContext("2d")!, soft = pen.createRadialGradient(32, 32, 0, 32, 32, 32);
    soft.addColorStop(0, "rgba(255,255,255,1)"); soft.addColorStop(0.45, "rgba(255,255,255,.5)"); soft.addColorStop(1, "rgba(255,255,255,0)");
    pen.fillStyle = soft; pen.fillRect(0, 0, 64, 64);
    const map = this.keep(new THREE.CanvasTexture(canvas));
    for (let i = 0; i < 7; i++) { const puff = new THREE.Sprite(this.keep(new THREE.SpriteMaterial({ map, transparent: true, opacity: 0, depthWrite: false }))); this.scene.add(puff); this.steam.push(puff); }
  }
  protected part(geometry: THREE.BufferGeometry, material: THREE.Material) {
    const mesh = new THREE.Mesh(this.keep(geometry), this.keep(material));
    this.scene.add(mesh);
    return mesh;
  }
  protected get current() { return this.steps[Math.min(this.step, this.steps.length - 1)]; }
  protected get now() { return this.current.id; }
  /** Ese paso ya quedó atrás. */
  protected past(id: string) { return this.over || this.step > this.steps.findIndex((s) => s.id === id); }
  /** Avance de un paso: 0 antes, 1 después. */
  protected how(id: string) { return this.past(id) ? 1 : this.now === id ? clamp(this.value, 0, 1) : 0; }
  protected action() { return this.rest > 0 || this.current.kind === "breathe" ? null : this.current.action; }
  private get degrees() { const { heat } = this.current; return heat ? Math.round(heat.low + (heat.high - heat.low) * this.value) : 0; }
  protected meter() {
    const { heat, kind, name } = this.current;
    if (this.rest > 0 || kind === "pick" || kind === "art") return null;
    const part = (t: number) => (t - heat!.low) / (heat!.high - heat!.low);
    return heat ? { value: clamp(this.value, 0, 1), from: part(heat.from), to: part(heat.to), label: `${this.degrees} grados` } : { value: clamp(this.value, 0, 1), from: 0, to: 0, label: name };
  }
  tap() { if (this.over) super.tap(); else this.queued = true; }
  choose(id: string) {
    if (this.over || this.rest > 0) return;
    const { kind, picks } = this.current;
    if (kind === "pick") { if (id === "done") { if (this.chosen.length) this.settle(); return; } const n = picks!.findIndex((p) => p.id === id); if (n >= 0) { this.cursor = n; this.take(); } return; }
    if (kind !== "art") return;
    if (id === "done") this.queued = true;
    else if (id === "clear") { this.art.clear(); this.host.nature("gust", 0.25); }
    else if (id === "fold") { this.art.fold = (this.art.fold + 1) % FOLDS.length; this.host.sfx("click", 0.4); }
    else if (id === "tool") { this.tool = (this.tool + 1) % this.tools.length; this.host.sfx("click", 0.4); }
    else if (id.startsWith("tool:")) { const n = Number(id.slice(5)); if (this.tools[n]) { this.tool = n; this.host.sfx("click", 0.4); } }
    else { const n = FOLDS.findIndex((f) => f.id === id); if (n >= 0) { this.art.fold = n; this.host.sfx("click", 0.4); } }
  }
  /** Se elige de uno en uno; los tés admiten varias hierbas. */
  private take() {
    const { picks, many = 1 } = this.current, item = picks![this.cursor];
    if (this.chosen.includes(item)) return;
    this.chosen.push(item);
    this.host.sfx("pickup", 0.45);
    if (this.chosen.length >= many) this.settle();
  }
  hud(): ActivityHud {
    const base = super.hud();
    if (this.over || this.rest > 0) return base;
    const { kind, picks, name } = this.current;
    if (kind === "pick") return { ...base, choices: [{ label: name, items: picks!.map((p, i) => ({ id: p.id, label: p.label, on: this.chosen.includes(p) || !this.nudged ? this.chosen.includes(p) : i === this.cursor })) }] };
    if (kind === "art") return { ...base, choices: [{ label: "Con", items: this.tools.map((t, i) => ({ id: `tool:${i}`, label: t.label, on: i === this.tool })) }, { label: "Trazo", items: [...FOLDS.map((f, i) => ({ id: f.id, label: f.label, on: i === this.art.fold })), { id: "clear", label: "Empezar de nuevo", on: false }] }] };
    return base;
  }

  protected play(dt: number) {
    const press = this.input.pressed || this.queued, finish = this.queued;
    this.queued = false;
    const id = this.now;
    this.look(this.focus(this.over ? "end" : id), dt);
    this.tip.visible = this.pulse.visible = false;
    this.art.mesh.visible = this.over || this.current.kind === "art" || this.step > this.steps.findIndex((q) => q.kind === "art");
    this.art.mesh.position.set(this.table.x, this.table.y, this.table.z);
    this.busy = false;
    if (!this.over) {
      if (this.rest > 0) { if ((this.rest -= dt) <= 0) this.advance(); }
      else { this.clock += dt; this.gesture(dt, press, finish); }
    }
    if (this.busy && Math.random() < dt * 8) this.feel(id);
    this.dress(id, dt);
    this.puff(this.vapor(this.over ? "end" : id));
  }
  private gesture(dt: number, press: boolean, finish: boolean) {
    const { input } = this, { kind, span = 5, heat, picks } = this.current;
    if (kind === "pick") {
      const way = Math.abs(input.move.x) > 0.5 ? Math.sign(input.move.x) : 0;
      if (way && way !== this.side) { this.nudged = true; this.cursor = (this.cursor + way + picks!.length) % picks!.length; }
      this.side = way;
      if (press && !input.at && this.clock > 0.4) { if (finish && this.chosen.length) this.settle(); else this.take(); }
    } else if (kind === "hold") {
      // Mantener o dibujar círculos: vale lo mismo. Si se suelta, espera.
      this.busy = input.held || Math.hypot(input.move.x, input.move.y) > 0.4;
      if (this.busy) this.value += dt / span;
      if (this.value >= 1) this.settle();
    } else if (kind === "tap") {
      if (press) { this.hits++; this.pace = 1; this.busy = true; this.host.buzz(8); this.feel(this.now); }
      this.pace = Math.max(0, this.pace - dt * 4);
      this.value = this.hits / span;
      if (this.hits >= span) this.settle();
    } else if (kind === "heat") {
      const from = (heat!.from - heat!.low) / (heat!.high - heat!.low), to = (heat!.to - heat!.low) / (heat!.high - heat!.low);
      if (this.cooling) { this.value -= dt * 0.09; if (this.value <= to - 0.02) this.settle(); return; }
      this.value = Math.min(1, this.value + dt * 0.105);
      this.busy = this.value > from;
      if (press && this.clock > 0.4) {
        if (this.value < from) this.note(`Va por ${this.degrees} grados. Un poquito más.`, true, 2);
        else if (this.value <= to) { this.care++; this.settle(); }
        else { this.cooling = true; this.note("Hirvió: destapa y deja que repose. Volverá a su punto.", true, 3.5); }
      }
    } else if (kind === "sway") {
      // Vale cualquier vaivén: dedo, palanca, teclas o el propio botón.
      const way = Math.abs(input.drag.x) > 0.004 ? Math.sign(input.drag.x) : Math.abs(input.move.x) > 0.4 ? Math.sign(input.move.x) : press && !input.at ? -(this.side || 1) : 0;
      const turn = way !== 0 && way !== this.side;
      if (turn) { this.side = way; this.busy = true; this.feel(this.now); }
      this.pace = whiskPace(this.pace, dt, turn ? 1 : 0);
      this.value += dt / span * Math.min(1, this.pace * 1.7);
      if (this.value >= 1) this.settle();
    } else if (kind === "breathe") {
      // Inspira cuatro, suelta cuatro. El aro lleva la cuenta.
      const phase = this.clock % 8, open = phase < 4 ? phase / 4 : 2 - phase / 4;
      const { x, y } = this.focus(this.now);
      this.value = this.clock / (span * 8);
      this.pulse.visible = true; this.pulse.position.set(x, y, 0.4); this.pulse.lookAt(this.camera.position);
      this.pulse.scale.setScalar(0.75 + (0.5 - Math.cos(open * Math.PI) * 0.5) * 0.65);
      this.hint = phase < 4 ? "Inspira…" : "Y suelta, despacio…";
      if (this.value >= 1) this.settle();
    } else this.draw(dt, finish);
  }
  /** Pintar en la taza: con el dedo o el ratón, o llevando el aro con la palanca. */
  private draw(dt: number, finish: boolean) {
    const { input, art, table, brush, camera } = this;
    if (finish && this.clock > 0.8) { this.settle(); return; }
    if (input.at) {
      const ray = new THREE.Vector3(input.at.x / (0.5 * camera.aspect), -input.at.y * 2, 0.5).unproject(camera).sub(camera.position);
      const k = (table.y - camera.position.y) / ray.y;
      brush.x = (camera.position.x + ray.x * k - table.x) / art.radius; brush.y = (camera.position.z + ray.z * k - table.z) / art.radius;
    } else {
      brush.x += input.move.x * dt * 0.9; brush.y -= input.move.y * dt * 0.9;
      const far = Math.hypot(brush.x, brush.y); if (far > 0.94) { brush.x *= 0.94 / far; brush.y *= 0.94 / far; }
    }
    this.tip.visible = Math.hypot(brush.x, brush.y) < 1;
    this.tip.position.set(table.x + brush.x * art.radius, table.y + 0.02, table.z + brush.y * art.radius);
    if (!input.held && !input.pressed) { art.lift(); return; }
    if (art.paint(this.tools[this.tool], brush.x, brush.y, dt) && Math.random() < dt * 5) this.host.nature("plop", 0.1);
  }
  /** Cámara de frente y con el objeto en el centro, algo por encima de los botones. */
  private look(goal: Focus, dt: number) {
    const up = goal.up ?? 1.35;
    if (!this.view) this.view = { ...goal, up };
    const { view } = this;
    const k = 1 - Math.exp(-dt * 2.8);
    view.x += (goal.x - view.x) * k;
    view.y += (goal.y - view.y) * k;
    view.far += (goal.far - view.far) * k;
    view.up! += (up - view.up!) * k;
    this.camera.position.set(view.x, view.y + view.up!, view.far);
    // Al pintar, la taza sube un poco: abajo van las herramientas.
    this.lift += ((!this.over && this.current.kind === "art" ? 0.42 : 0) - this.lift) * k;
    this.camera.lookAt(view.x, view.y - view.far * 0.045, this.lift);
  }
  /** Gesto terminado: una campanita, el porqué y un respiro antes del siguiente. */
  private settle() {
    const { done, kind } = this.current;
    this.rest = kind === "art" ? 0.4 : 3.1;
    this.hint = null;
    if (kind !== "art") { this.note(done, true, 3); this.host.bell(); }
    this.settled(this.now);
  }
  protected settled(_id: string) { /* por si alguien quiere comentar */ }
  private advance() {
    this.step++;
    this.value = this.clock = this.pace = this.side = this.hits = 0;
    this.cooling = false;
    if (this.step < this.steps.length) { this.hint = this.current.hint; return; }
    this.finishCup();
  }
  /** La obra terminada: título, un momento para mirarla y a probarla. */
  protected finishCup() {
    const { art, chosen } = this;
    const perfect = this.care > 0 && art.strokes > 0;
    const title = titleOf(art.used, art.fold, Math.floor(this.time * 10));
    this.host.keep(this.id, perfect ? 100 : art.strokes ? 80 : 60);
    this.finish(`«${title}». Una taza única: nadie volverá a hacer otra igual.`, true);
    const flavor = chosen.map((c) => c.flavor).join(" y ") || "calma";
    const told = [...art.used].map((id) => this.tools.find((t) => t.id === id)?.told).filter(Boolean).slice(0, 2).join(" y ");
    this.taste(this.dish, perfect ? 3 : 2, [], { flavor, told, title, art: art.texture, wait: 4.2 });
  }
  private puff(from: { x: number; y: number; z: number; much: number } | null) {
    this.steam.forEach((m, i) => {
      const t = (this.time * 0.3 + i / this.steam.length) % 1;
      const { material } = m;
      material.opacity = from ? from.much * 0.6 * (1 - t) * Math.min(1, t * 6) : 0;
      m.visible = !!from;
      if (from) m.position.set(from.x + Math.sin(t * 5 + i) * 0.13, from.y + t * 1.25, from.z);
      m.scale.setScalar((0.45 + t * 1.5) * 0.42);
    });
  }
  protected stats() { return [{ label: "Paso", value: `${Math.min(this.step + 1, this.steps.length)} de ${this.steps.length}` }, { label: "Ahora", value: this.over ? "Disfrutar" : this.current.name }]; }
}

// ------------------------------------------------------------------ cacharros
/** Tarro de cristal con tapa de corcho y algo dentro. */
export function jar(b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, h: number, fill: string) {
  b.lathe(g, x, y, z, [[r * 0.86, 0], [r, h * 0.06], [r, h * 0.7], [r * 0.78, h * 0.86]], fill);
  b.cylinder(g, x, y + h * 0.93, z, r * 0.8, h * 0.15, "#c99a63");
  b.soft(g, x, y + h * 0.4, z + r * 0.97, r * 1.05, h * 0.26, 0.03, "#fff6e2", 0.02);
}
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
