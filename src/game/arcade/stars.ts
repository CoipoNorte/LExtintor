import * as THREE from "three";
import { starShape } from "./looks";
import { createHero, type HeroRig } from "../actors/hero";
import { Arcade, clamp, pick, plantTree, rand, type ArcadeHost } from "./stage";

/**
 * Cielo de Cometa: la figura se enseña un momento y luego se dibuja de memoria,
 * estrella a estrella. Las reglas van aparte del dibujo.
 */
export const STARS = { seconds: 60, wrong: 1.5, look: 1.5 } as const;
type Point = readonly [x: number, y: number];
export interface Figure { name: string; line: string; points: readonly Point[]; closed?: boolean }
/** De menos a más estrellas: el orden es el de los trazos. */
export const FIGURES: readonly Figure[] = [
  { name: "La Tienda", line: "Para acampar sin fogata.", points: [[-0.8, -0.6], [0, 0.7], [0.8, -0.6]], closed: true },
  { name: "La Gota", line: "La que faltaba en el embalse.", points: [[0, 0.9], [0.55, -0.1], [0, -0.75], [-0.55, -0.1]], closed: true },
  { name: "La Zanahoria", line: "Se ve mejor en ayunas.", points: [[-0.35, 0.45], [0.35, 0.45], [0, -0.9], [-0.35, 0.45], [-0.15, 0.95]] },
  { name: "La Casa", line: "Con la salida despejada.", points: [[-0.65, -0.75], [-0.65, 0.2], [0, 0.85], [0.65, 0.2], [0.65, -0.75]], closed: true },
  { name: "El Pez", line: "Vuelve a haber en el embalse.", points: [[0.95, 0.45], [0.35, 0], [-0.4, 0.5], [-0.95, 0], [-0.4, -0.5], [0.35, 0], [0.95, -0.45]] },
  { name: "El Molino", line: "Gira muy, muy despacio.", points: [[0, -0.9], [0, 0.2], [-0.75, 0.65], [0, 0.2], [0.8, 0.55], [0, 0.2], [0.1, 0.95]] },
  { name: "El Casco", line: "También protege de meteoritos. Pequeños.", points: [[-1, -0.35], [-0.6, -0.2], [-0.5, 0.45], [0, 0.8], [0.5, 0.45], [0.6, -0.2], [1, -0.35]], closed: true },
  { name: "El Extintor", line: "La más útil de todas.", points: [[-0.35, -0.9], [-0.35, 0.35], [0, 0.6], [0.35, 0.35], [0.35, -0.9], [-0.35, -0.9], [0, 0.6], [0.8, 0.85]] },
  { name: "La Osa Dormida", line: "No la despiertes.", points: [[-1, 0.35], [-0.6, 0.5], [-0.25, 0.3], [0.15, 0.2], [0.2, -0.35], [0.8, -0.4], [0.9, 0.2], [0.15, 0.2]] },
];
/** Trazo completo: índices de estrella, con el cierre si lo lleva. */
export const strokes = (f: Figure): number[] => {
  const seen: Point[] = [];
  const path = f.points.map((p) => { const k = seen.findIndex((q) => q[0] === p[0] && q[1] === p[1]); return k >= 0 ? k : seen.push(p) - 1; });
  return f.closed ? [...path, path[0]] : path;
};
export const starsOf = (f: Figure): Point[] => f.points.filter((p, i) => f.points.findIndex((q) => q[0] === p[0] && q[1] === p[1]) === i);
export const figureAt = (n: number, random = Math.random): Figure => { const top = clamp(2 + n, 2, FIGURES.length - 1); return n < 3 ? FIGURES[n] : FIGURES[Math.max(0, top - Math.floor(random() * 4))]; };
/** Segundos que se ve la figura antes de apagarse. */
export const lookTime = (count: number) => STARS.look + count * 0.12;

const W = 2.9;
const H = 1.75;
export class StarDraw extends Arcade {
  readonly id = "stars" as const;
  private left: number = STARS.seconds;
  private points = 0;
  private done = 0;
  private figure!: Figure;
  private last: Figure | null = null;
  private spots: THREE.Vector3[] = [];
  private decoys: THREE.Vector3[] = [];
  private path: number[] = [];
  private step = 0;
  private show = 0;
  private rest = 0;
  private miss = 0;
  private cursor = 0;
  private pad = false;
  private way = { x: 0, y: 0 };
  private queued = false;
  private stars: THREE.InstancedMesh;
  private lines: THREE.Mesh[] = [];
  private ghosts: THREE.Mesh[] = [];
  private ring: THREE.Mesh;
  private hero: HeroRig;

  constructor(host: ArcadeHost) {
    super(host, "#1b2350", [40, 90]);
    this.frame = { v: 42, h: 44 };
    const { builder: b } = host;
    this.bake((g) => {
      b.sphere(g, 0, -7.6, -3, 7.6, "#39583f", 0.86); b.sphere(g, -9, -8, -9, 8, "#2b4438", 0.9); b.sphere(g, 10, -8.4, -10, 8, "#2f4a3c", 0.9);
      for (let i = 0; i < 12; i++) plantTree(b, g, (i < 6 ? -1 : 1) * (4.2 + (i % 6) * 1.2), -1.7 - (i % 6) * 0.25, -4 - (i % 3), 0.9 + (i % 3) * 0.2, i);
      // El telescopio, al lado de quien mira.
      for (let i = 0; i < 3; i++) { const a = i * 2.09 + 0.5; const leg = b.taper(g, 0.95 + Math.cos(a) * 0.2, -0.75, -0.6 + Math.sin(a) * 0.2, 0.03, 0.025, 0.8, "#8a5f3d", 6); leg.rotation.set(Math.sin(a) * -0.46, 0, Math.cos(a) * 0.46); }
      b.cylinder(g, 0.95, -0.22, -0.7, 0.1, 0.9, "#3f7fb0").rotation.x = -0.9; b.cylinder(g, 0.95, 0.05, -1.04, 0.13, 0.12, "#d8b25a").rotation.x = -0.9;
    });
    // Cielo de fondo: cientos de puntitos que no se tocan.
    const dot = this.keep(new THREE.CircleGeometry(1, 10));
    const far = new THREE.InstancedMesh(dot, this.keep(new THREE.MeshBasicMaterial({ color: "#8f9ad8", fog: false })), 170);
    const m = new THREE.Matrix4();
    for (let i = 0; i < 170; i++) { const s = rand(0.012, 0.04); far.setMatrixAt(i, m.makeScale(s, s, s).setPosition(rand(-13, 13), rand(-1, 11), -9)); }
    this.scene.add(this.keep(far));
    this.stars = new THREE.InstancedMesh(this.keep(starShape()), this.keep(new THREE.MeshBasicMaterial({ fog: false })), 24);
    this.stars.frustumCulled = false; this.scene.add(this.keep(this.stars));
    const bar = this.keep(new THREE.BoxGeometry(1, 1, 0.01));
    const bright = this.keep(new THREE.MeshBasicMaterial({ color: "#ffe9a8", fog: false }));
    const faint = this.keep(new THREE.MeshBasicMaterial({ color: "#9fb0ff", transparent: true, opacity: 0.8, fog: false }));
    for (let i = 0; i < 10; i++) for (const [list, mat] of [[this.lines, bright], [this.ghosts, faint]] as const) { const line = new THREE.Mesh(bar, mat); line.visible = false; list.push(line); this.scene.add(line); }
    this.ring = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.17, 0.21, 24)), this.keep(new THREE.MeshBasicMaterial({ color: "#fff6e4", fog: false }))); this.ring.visible = false; this.scene.add(this.ring);
    this.hero = createHero(host.mobile, host.heroId); this.keep(this.hero); this.hero.marker.visible = false; this.hero.gear(false);
    this.hero.root.position.set(-0.1, -1.05, -0.5); this.hero.root.rotation.y = Math.PI; this.scene.add(this.hero.root);
    this.camera.position.set(0, 1.3, 6.2); this.camera.lookAt(0, 1.35, 0);
    this.hint = "Mira la figura y luego únela de memoria, desde la estrella dorada.";
    this.tell(host.pal?.name ?? "Cometa", "Se mira, se cierra un ojo y se unen los puntos. Así se inventó el cielo.");
    this.next();
  }
  private at(p: Point) { return new THREE.Vector3(p[0] * W * 0.62, 2.15 + p[1] * H * 0.78, 0); }
  private next() {
    let f = figureAt(this.done);
    for (let i = 0; i < 6 && f === this.last; i++) f = figureAt(this.done);
    this.figure = this.last = f;
    const flip = this.done > 2 && Math.random() < 0.5 ? -1 : 1;
    this.spots = starsOf(f).map(([x, y]) => this.at([x * flip, y]));
    this.path = strokes(f);
    this.step = 0; this.rest = 0;
    this.show = lookTime(this.path.length);
    this.decoys = [];
    const want = Math.min(6, Math.floor(this.done * 0.9));
    for (let i = 0; i < 60 && this.decoys.length < want; i++) { const p = new THREE.Vector3(rand(-W * 0.72, W * 0.72), 2.15 + rand(-H * 0.8, H * 0.85), 0); if ([...this.spots, ...this.decoys].every((q) => q.distanceTo(p) > 0.5)) this.decoys.push(p); }
    this.cursor = this.path[0];
    for (const line of this.lines) line.visible = false;
    this.ghosts.forEach((line, i) => { line.visible = i < this.path.length - 1; if (line.visible) this.lay(line, this.spots[this.path[i]], this.spots[this.path[i + 1]], 0.022); });
  }
  private lay(line: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3, thick: number) {
    line.visible = true;
    line.position.copy(a).add(b).multiplyScalar(0.5); line.position.z = -0.03;
    line.scale.set(a.distanceTo(b), thick, 1); line.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
  }
  tap() { if (this.over) super.tap(); else this.queued = true; }

  protected play(dt: number) {
    const { input, host } = this;
    this.hero.animate({ speed: 0, spraying: false, heat: false, cheer: this.over || this.rest > 0, blocked: false, dancing: false }, this.time, dt);
    this.miss = Math.max(0, this.miss - dt);
    this.paint();
    if (this.over) return;
    if ((this.left -= dt) <= 0) { this.left = 0; this.end(); return; }
    if (this.time > 7) this.hint = null;
    if (this.rest > 0) { if ((this.rest -= dt) <= 0) this.next(); return; }
    if (this.show > 0) {
      this.show -= dt;
      if (this.show <= 0) { for (const g of this.ghosts) g.visible = false; host.sfx("click", 0.4); }
      input.pressed = false; this.queued = false;
      return;
    }
    const all = [...this.spots, ...this.decoys];
    this.steer(all);
    let hit = -1;
    if (input.at && (input.pressed || input.held)) {
      const p = new THREE.Vector3();
      const far = all.map((s) => { p.copy(s).project(this.camera); return Math.hypot(p.x * 0.5 * this.camera.aspect - input.at!.x, -p.y / 2 - input.at!.y); });
      const near = far.indexOf(Math.min(...far));
      if (far[near] < 0.06) hit = near;
    } else if (this.queued || input.pressed) { hit = this.cursor; this.pad = true; }
    this.queued = false;
    if (hit < 0) { this.over0 = -1; return; }
    // Al arrastrar, cada estrella cuenta una sola vez al pasar por encima.
    if (hit === this.over0 && input.at) return;
    this.over0 = hit;
    this.touch(hit, input.pressed || !input.at);
  }
  private over0 = -1;
  private steer(all: THREE.Vector3[]) {
    const { move } = this.input;
    const now = { x: Math.abs(move.x) > 0.5 ? Math.sign(move.x) : 0, y: Math.abs(move.y) > 0.5 ? Math.sign(move.y) : 0 };
    if ((now.x || now.y) && (now.x !== this.way.x || now.y !== this.way.y)) {
      this.pad = true;
      const from = all[this.cursor] ?? all[0];
      let best = Infinity;
      all.forEach((s, i) => { const [dx, dy] = [s.x - from.x, s.y - from.y]; const along = dx * now.x + dy * now.y; if (i === this.cursor || along < 0.1) return; const cost = along + Math.abs(dx * now.y - dy * now.x) * 2; if (cost < best) { best = cost; this.cursor = i; } });
    }
    this.way = now;
  }
  private touch(i: number, firm: boolean) {
    const { host } = this;
    if (this.step === 0) { if (i === this.path[0]) { this.step = 1; host.sfx("pickup", 0.4); } else if (firm) this.fail(); return; }
    if (i === this.path[this.step - 1]) return;
    if (i !== this.path[this.step]) { this.fail(); return; }
    this.lay(this.lines[this.step - 1], this.spots[this.path[this.step - 1]], this.spots[i], 0.05);
    this.points++; this.step++;
    host.sfx("pickup", 0.35); host.buzz(8);
    this.burst(this.spots[i].x, this.spots[i].y, 0.1, ["#ffe9a8", "#fffaf0"], 5, 0.8, 0.035, 1);
    if (this.step < this.path.length) return;
    this.done++; this.points += this.path.length - 1; this.rest = 1;
    host.sfx("clear", 0.5); host.bell();
    this.note(`${this.figure.name}. ${this.figure.line}`, true, 1.5);
  }
  private fail() {
    if (this.miss > 0) return;
    this.miss = 0.6; this.left = Math.max(0.1, this.left - STARS.wrong); this.points = Math.max(0, this.points - 1);
    this.host.sfx("thud", 0.5); this.host.buzz(35);
    this.note("Esa estrella no era. Mira otra vez.", false, 0.9);
    // La figura vuelve un instante para refrescar la memoria.
    this.ghosts.forEach((g, i) => { g.visible = i < this.path.length - 1; });
    this.show = 0.7;
  }
  private paint() {
    const m = new THREE.Matrix4();
    const c = new THREE.Color();
    const next = this.path[Math.max(0, this.step - 1)];
    let n = 0;
    const put = (p: THREE.Vector3, size: number, color: string) => { this.stars.setMatrixAt(n, m.makeScale(size, size, size).setPosition(p.x, p.y, p.z)); this.stars.setColorAt(n++, c.set(color)); };
    this.spots.forEach((p, i) => { const on = i === next; put(p, (on ? 0.105 : 0.07) + Math.sin(this.time * 3 + i) * 0.01, this.miss > 0 && on ? "#ff8a7a" : on ? "#ffd24a" : "#fffaf0"); });
    for (const [i, p] of this.decoys.entries()) put(p, 0.066 + Math.sin(this.time * 3 + i * 2) * 0.01, "#fffaf0");
    this.stars.count = n;
    this.stars.instanceMatrix.needsUpdate = true;
    if (this.stars.instanceColor) this.stars.instanceColor.needsUpdate = true;
    const aim = [...this.spots, ...this.decoys][this.cursor];
    this.ring.visible = this.pad && !this.over && !!aim;
    if (aim) this.ring.position.copy(aim);
  }
  private end() {
    const record = this.host.keep("stars", this.points);
    this.finish(`${this.done} constelaciones, ${this.points} puntos.${record && this.points ? " ¡Récord del observatorio!" : ""}`, this.points >= 50);
    this.tell(this.host.pal?.name ?? "Cometa", this.points >= 50 ? pick(["El cielo entero, y sin salirte de la línea.", "Voy a ponerle tu nombre a una. A una de las buenas."]) : "Las estrellas no se van. Bueno, de día sí. ¿Otra vez?");
  }
  protected action() { return "Unir estrella"; }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Figuras", value: String(this.done) }, { label: "Puntos", value: String(this.points) }]; }
}
