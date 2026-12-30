import * as THREE from "three";
import { flameShape } from "./looks";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";
import { ROW_COLORS, SERVER_FURNITURE } from "../sites/serverFurniture";
import { Arcade, clamp, pick, rand, type ArcadeHost } from "./stage";

/** Los minijuegos del Centro de datos: cables, fila correcta, aire frío y cámara térmica. */
const NIGHT = "#262c3a";
const PANEL = "#1b2130";
const CABLES = ["#ff6b5e", "#5fd0ff", "#ffd24a", "#7de37a", "#c58bff", "#ff9ad0"];
type Random = () => number;
const shuffle = <T,>(list: T[], random: Random) => { for (let i = list.length - 1; i > 0; i--) { const k = Math.floor(random() * (i + 1)); [list[i], list[k]] = [list[k], list[i]]; } return list; };

/** Un panel de frente que se toca; con teclado o mando, un cursor. */
abstract class PanelGame extends Arcade {
  protected queued = false;
  private way = { x: 0, y: 0 };
  protected left = 0;
  protected points = 0;
  protected readonly middle = 1.95;

  constructor(host: ArcadeHost, protected readonly wide: number, protected readonly tall: number) {
    super(host, "#1d2436", [12, 30]);
    this.frame = { v: 42, h: 42 };
    const { builder: b } = host;
    this.bake((g) => {
      b.box(g, 0, -0.1, 0, 24, 0.2, 14, "#59667c");
      for (let i = 0; i < 24; i++) b.box(g, (i % 8 - 3.5) * 2 + (Math.floor(i / 8) % 2), 0.005, 0.8 + Math.floor(i / 8) * 1.2, 0.96, 0.01, 1.1, "#66748c", false);
      b.box(g, 0, 2.6, -1.4, 24, 5.6, 0.2, "#3a4560"); b.box(g, 0, 0.3, -1.28, 24, 0.12, 0.06, "#5fd0ff", false);
      b.soft(g, 0, this.middle, -0.14, wide + 0.4, tall + 0.4, 0.2, "#4b566a", 0.08); b.box(g, 0, this.middle, -0.035, wide + 0.16, tall + 0.16, 0.02, PANEL, false);
      for (const s of [-1, 1]) b.box(g, s * wide * 0.4, (this.middle - tall / 2) / 2 - 0.1, -0.16, 0.16, this.middle - tall / 2, 0.2, "#39435a");
    });
    for (const s of [-1, 1]) this.prop("serverbank", 2.4, 0.9, 2.7, s > 0 ? 1 : 3).position.set(s * 4.4, 0, -0.7);
    // El panel queda por encima del centro: abajo van los botones.
    this.camera.position.set(0, this.middle - 0.45, 7.4);
    this.camera.lookAt(0, this.middle - 0.45, 0);
  }
  protected prop(kind: FurnitureKind, w: number, d: number, h: number, variant = 0) {
    return this.bake((g) => SERVER_FURNITURE[kind]!(this.host.builder, g, { id: kind, kind, x: 0, z: 0, w, d, h, rot: 0, room: 0, burnable: false, variant } as FurnitureDef));
  }
  tap() { if (this.over) super.tap(); else this.queued = true; }
  /** Dedo o ratón sobre el panel, en metros desde su centro. */
  protected touch(): { x: number; y: number } | null {
    const { at } = this.input;
    if (!at) return null;
    const dir = new THREE.Vector3(at.x / (0.5 * this.camera.aspect), -at.y * 2, 0.5).unproject(this.camera).sub(this.camera.position);
    const k = -this.camera.position.z / dir.z;
    return { x: this.camera.position.x + dir.x * k, y: this.camera.position.y + dir.y * k - this.middle };
  }
  update(dt: number) {
    // En cuanto se toca, la explicación deja de estorbar.
    const { input } = this;
    if (!this.over && this.time > 1 && (input.pressed || this.queued || Math.hypot(input.move.x, input.move.y) > 0.5)) { this.skipCaption(); this.hint = null; }
    super.update(dt);
  }
  /** Un paso de cursor por pulsación: derecha y abajo, positivos. */
  protected stepped() {
    const { move } = this.input;
    const now = { x: Math.abs(move.x) > 0.5 ? Math.sign(move.x) : 0, y: Math.abs(move.y) > 0.5 ? -Math.sign(move.y) : 0 };
    const step = { x: now.x !== this.way.x ? now.x : 0, y: now.y !== this.way.y ? now.y : 0 };
    this.way = now;
    return step;
  }
  protected cubes(count: number, geometry: THREE.BufferGeometry) {
    const mesh = new THREE.InstancedMesh(this.keep(geometry), this.keep(new THREE.MeshLambertMaterial({ emissive: "#ffffff", emissiveIntensity: 0 })), count);
    mesh.frustumCulled = false;
    mesh.count = 0;
    this.scene.add(this.keep(mesh));
    return mesh;
  }
  protected close(text: string, good: number, tell: [name: string, well: string, badly: string]) {
    this.left = Math.max(0, this.left);
    const record = this.host.keep(this.id, this.points);
    this.finish(`${text}${record && this.points ? " ¡Récord!" : ""}`, this.points >= good);
    this.tell(tell[0], this.points >= good ? tell[1] : tell[2]);
  }
}
class Pen {
  private m = new THREE.Matrix4();
  private c = new THREE.Color();
  private n = 0;
  constructor(private mesh: THREE.InstancedMesh) {}
  put(x: number, y: number, z: number, w: number, h: number, d: number, color: string) { this.mesh.setMatrixAt(this.n, this.m.makeScale(w, h, d).setPosition(x, y, z)); this.mesh.setColorAt(this.n++, this.c.set(color)); }
  done() { this.mesh.count = this.n; this.n = 0; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true; }
}

// ------------------------------------------------------------ cables en orden
export const WIRES = { seconds: 90, pair: 2, board: 6 } as const;
/** Un camino que pasa por todas las casillas, cortado en tramos: así siempre tiene solución. */
export function makeWires(n: number, count: number, random: Random = Math.random): number[][] {
  let path = Array.from({ length: n * n }, (_, i) => { const r = Math.floor(i / n); return r * n + (r % 2 ? n - 1 - i % n : i % n); });
  for (let k = 0; k < n * n * 12; k++) {
    if (random() < 0.5) path.reverse();
    const near = around(path[0], n).filter((c) => c !== path[1]);
    const at = path.indexOf(near[Math.floor(random() * near.length)]);
    path = [...path.slice(0, at).reverse(), ...path.slice(at)];
  }
  // Tramos de tres casillas o más; lo que sobra se reparte al azar.
  const sizes = Array.from({ length: count }, () => 3);
  for (let rest = n * n - count * 3; rest > 0; rest--) sizes[Math.floor(random() * count)]++;
  return sizes.map((size) => path.splice(0, size));
}
export const around = (cell: number, n: number) => [cell % n ? cell - 1 : -1, cell % n < n - 1 ? cell + 1 : -1, cell - n, cell + n].filter((c) => c >= 0 && c < n * n);

export class WireTidy extends PanelGame {
  readonly id = "wires" as const;
  size = 5;
  solution: number[][] = [];
  /** Lo tendido de cada color, desde la clavija por la que se empezó. */
  paths: number[][] = [];
  active: number | null = null;
  private cursor = 12;
  private boards = 0;
  private rest = 0;
  private cable: Pen;
  private ends: Pen;

  constructor(host: ArcadeHost) {
    super(host, 3.3, 3.3);
    this.left = WIRES.seconds;
    this.cable = new Pen(this.cubes(90, new THREE.BoxGeometry(1, 1, 1)));
    this.ends = new Pen(this.cubes(14, new THREE.SphereGeometry(0.5, 18, 12)));
    this.hint = "Arrastra de una clavija a la de su color, sin cruzar cables.";
    this.tell("Tronco", "Esto lo cableó alguien con prisa y sin amor. Cada color con su pareja, y ninguno por encima de otro.");
    this.next();
  }
  private next() {
    this.size = this.boards < 2 ? 5 : 6;
    this.solution = makeWires(this.size, this.boards < 1 ? 4 : this.boards < 4 ? 5 : 6);
    this.paths = this.solution.map(() => []);
    this.active = null;
    this.cursor = Math.floor(this.size * this.size / 2);
  }
  joined(color: number) { const s = this.solution[color], p = this.paths[color]; return p.length > 1 && [s[0], s[s.length - 1]].every((end) => end === p[0] || end === p[p.length - 1]); }
  private endOf(cell: number) { return this.solution.findIndex((s) => s[0] === cell || s[s.length - 1] === cell); }
  grab(cell: number) {
    const end = this.endOf(cell);
    if (end >= 0) { this.paths[end] = [cell]; this.active = end; this.host.sfx("click", 0.4); return; }
    const on = this.paths.findIndex((p) => p.includes(cell));
    if (on < 0) return;
    this.paths[on].length = this.paths[on].indexOf(cell) + 1;
    this.active = on;
  }
  /** Avanza una casilla. Devuelve si pudo. */
  pull(cell: number): boolean {
    const { active } = this;
    if (active === null) return false;
    const path = this.paths[active];
    if (!around(path[path.length - 1], this.size).includes(cell)) return false;
    const back = path.indexOf(cell);
    if (back >= 0) { path.length = back + 1; return true; }
    const end = this.endOf(cell);
    if (end >= 0 && end !== active) return false;
    // Pasar por encima de otro cable lo corta: chispazo.
    const other = this.paths.findIndex((p, i) => i !== active && p.includes(cell));
    if (other >= 0) { this.paths[other].length = this.paths[other].indexOf(cell); const p = this.spot(cell); this.burst(p.x, p.y, 0.2, ["#fff6c0", "#ffd24a"], 8, 1.6, 0.04); this.host.sfx("thud", 0.4); }
    path.push(cell);
    if (end === active) { this.active = null; this.host.sfx("pickup", 0.7); this.host.buzz(16); if (this.solution.every((_, i) => this.joined(i))) this.solved(); }
    return true;
  }
  private solved() {
    const won = this.solution.length * WIRES.pair + WIRES.board;
    this.points += won; this.boards++; this.rest = 0.8;
    this.host.sfx("clear", 0.6); this.note(`¡Panel en orden! +${won}`);
  }
  private get step() { return 3.1 / this.size; }
  private spot(cell: number) { const { size, step } = this; return { x: (cell % size - (size - 1) / 2) * step, y: this.middle + ((size - 1) / 2 - Math.floor(cell / size)) * step }; }
  private cellAt(p: { x: number; y: number }) { const { size, step } = this; const c = Math.round(p.x / step + (size - 1) / 2), r = Math.round((size - 1) / 2 - p.y / step); return c < 0 || r < 0 || c >= size || r >= size ? -1 : r * size + c; }
  protected action() { return this.active === null ? "Coger" : "Soltar"; }
  protected play(dt: number) {
    if (!this.over) {
      if (this.rest > 0) { if ((this.rest -= dt) <= 0) this.next(); } else this.hands();
      if ((this.left -= dt) <= 0) this.close(`${this.boards} ${this.boards === 1 ? "panel" : "paneles"}, ${this.points} puntos.`, 24, ["Tronco", "Mira qué bonito. Casi me da pena taparlo con la puerta.", "Empieza por los del borde: se rodean solos."]);
    }
    this.draw();
  }
  private hands() {
    const { input } = this;
    const at = this.touch();
    if (at && (input.held || input.released)) {
      const cell = this.cellAt(at);
      if (cell >= 0) {
        if (input.pressed) this.grab(cell);
        // El dedo va más deprisa que las casillas: se recorren las intermedias.
        for (let i = 0; i < 10 && this.active !== null; i++) {
          const path = this.paths[this.active], from = path[path.length - 1], n = this.size;
          const dx = cell % n - from % n, dy = Math.floor(cell / n) - Math.floor(from / n);
          if (!dx && !dy) break;
          const [a, b] = [from + Math.sign(dx), from + Math.sign(dy) * n];
          if (!(Math.abs(dx) >= Math.abs(dy) ? this.pull(a) || !!dy && this.pull(b) : this.pull(b) || !!dx && this.pull(a))) break;
        }
      }
      if (input.released) this.active = null;
    }
    const step = this.stepped();
    if (step.x || step.y) {
      const n = this.size, c = clamp(this.cursor % n + step.x, 0, n - 1), r = clamp(Math.floor(this.cursor / n) + (step.x ? 0 : step.y), 0, n - 1);
      if (this.active === null || this.pull(r * n + c)) this.cursor = r * n + c;
    }
    if (this.queued) { if (this.active === null) this.grab(this.cursor); else this.active = null; }
    this.queued = false;
  }
  private draw() {
    const { step, cable, ends } = this;
    for (let i = 0; i < this.size * this.size; i++) { const p = this.spot(i); const on = !this.input.at && i === this.cursor && !this.over; cable.put(p.x, p.y, 0.005, step * 0.92, step * 0.92, 0.02, on ? "#6d7fa8" : (i % this.size + Math.floor(i / this.size)) % 2 ? "#2b3448" : "#303a50"); }
    this.paths.forEach((path, color) => path.forEach((cell, i) => {
      if (!i) return;
      const a = this.spot(path[i - 1]), b = this.spot(cell), w = step * 0.26;
      cable.put((a.x + b.x) / 2, (a.y + b.y) / 2, 0.09, Math.abs(a.x - b.x) + w, Math.abs(a.y - b.y) + w, 0.12, CABLES[color]);
    }));
    this.solution.forEach((s, color) => { for (const cell of [s[0], s[s.length - 1]]) { const p = this.spot(cell); const r = step * (0.62 + (this.joined(color) ? 0.08 : color === this.active ? Math.sin(this.time * 9) * 0.06 : 0)); ends.put(p.x, p.y, 0.12, r, r, 0.26, CABLES[color]); } });
    cable.done(); ends.done();
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Paneles", value: String(this.boards) }, { label: "Puntos", value: String(this.points) }]; }
}

// ------------------------------------------------------------ corta la fila correcta
export const CUT = { seconds: 75, lives: 3, first: 9, least: 4.2 } as const;
export interface Rung { col: number; y: number }
/** Baja por el cable: en cada puente se cambia de lado. Devuelve la columna en cada altura. */
export function follow(col: number, rungs: readonly Rung[]): number {
  for (const rung of [...rungs].sort((a, b) => a.y - b.y)) { if (rung.col === col) col++; else if (rung.col === col - 1) col--; }
  return col;
}

export class RowCut extends PanelGame {
  readonly id = "breakers" as const;
  rungs: Rung[] = [];
  hot = 0;
  colors: number[] = [];
  private cursor = 0;
  private clock = 0;
  private limit = 1;
  private show = 0;
  private lives = CUT.lives;
  private done = 0;
  private lines: Pen;
  private flame: THREE.Mesh;

  constructor(host: ArcadeHost) {
    super(host, 3.9, 3.3);
    this.left = CUT.seconds;
    this.lines = new Pen(this.cubes(90, new THREE.BoxGeometry(1, 1, 1)));
    this.flame = new THREE.Mesh(this.keep(flameShape(0.17, 0.5)), this.keep(new THREE.MeshBasicMaterial({ vertexColors: true })));
    this.scene.add(this.flame);
    this.hint = "Sigue el cable de la fila que arde y toca su interruptor.";
    this.tell("Clavija", "Los cables se cruzan y nadie puso etiquetas. Baja con el dedo desde la fila que arde: ese interruptor, y ningún otro.");
    this.next();
  }
  private next() {
    const levels = Math.min(9, 4 + Math.floor(this.done / 2));
    // Un puente por altura: el camino nunca es ambiguo.
    this.rungs = Array.from({ length: levels }, (_, i) => ({ col: Math.floor(Math.random() * 3), y: (i + 0.5) / levels }));
    this.colors = shuffle([0, 1, 2, 3], Math.random);
    this.hot = Math.floor(Math.random() * 4);
    this.limit = this.clock = Math.max(CUT.least, CUT.first - this.done * 0.35);
    this.show = 0;
  }
  get answer() { return follow(this.hot, this.rungs); }
  cutAt(col: number) {
    if (this.over || this.show > 0) return;
    this.cursor = col;
    this.show = 0.9;
    if (col === this.answer) {
      const won = 3 + Math.round(3 * this.clock / this.limit);
      this.points += won; this.done++;
      this.host.sfx("clear", 0.6); this.host.buzz(18); this.note(`¡Esa era! +${won}`);
      this.burst(this.colX(this.hot), this.middle + 1.4, 0.2, ["#dbe8ee", "#9fb3c2"], 12, 1.4, 0.07, -1);
    } else this.miss("Fila sana apagada: medio barrio sin luz.");
  }
  private miss(text: string) { this.show = 1.2; this.lives--; this.host.sfx("thud", 0.7); this.host.buzz([40, 30, 60]); this.note(text, false, 1.3); }
  private colX(col: number) { return (col - 1.5) * 0.95; }
  protected action() { return "Cortar"; }
  protected play(dt: number) {
    if (!this.over) {
      const at = this.touch();
      const step = this.stepped().x;
      if (step) this.cursor = clamp(this.cursor + step, 0, 3);
      if (this.queued) this.cutAt(this.cursor);
      else if (this.input.pressed && at && at.y < -0.85 && Math.abs(at.x) < 2.1) this.cutAt(clamp(Math.round(at.x / 0.95 + 1.5), 0, 3));
      this.queued = false;
      if (this.show > 0) { if ((this.show -= dt) <= 0 && this.lives > 0) this.next(); }
      else if ((this.clock -= dt) <= 0) this.miss("Demasiado tarde: volvió a prender.");
      if ((this.left -= dt) <= 0 || this.lives <= 0 && this.show <= 0) this.close(`${this.done} ${this.done === 1 ? "fila cortada" : "filas cortadas"}, ${this.points} puntos.`, 24, ["Clavija", "Ni un corte de más. Te contrataba, si pagaran.", "No corras: baja puente a puente. El cable no miente."]);
    }
    this.draw();
  }
  private draw() {
    const { lines, middle } = this;
    const [top, low] = [middle + 1.02, middle - 0.98];
    const y = (k: number) => top + (low - top) * k;
    const lit = this.show > 0 || this.over;
    for (let c = 0; c < 4; c++) {
      const x = this.colX(c);
      lines.put(x, (top + low) / 2, 0.02, 0.06, top - low, 0.05, "#8b97ad");
      // Arriba, las filas; abajo, los interruptores numerados por su lugar.
      lines.put(x, top + 0.3, 0.06, 0.78, 0.5, 0.16, ROW_COLORS[this.colors[c]]); for (let i = 0; i < 3; i++) lines.put(x - 0.2 + i * 0.2, top + 0.24, 0.15, 0.13, 0.18, 0.03, c === this.hot && Math.sin(this.time * 12) > 0 ? "#ff4a2a" : NIGHT);
      const on = c === this.cursor && !this.input.at, right = lit && c === this.answer;
      lines.put(x, low - 0.32, 0.05, 0.74, 0.56, 0.14, right ? "#5ff0a0" : on ? "#fff6e4" : "#c3ccd6"); lines.put(x, low - (this.show > 0 && c === this.cursor ? 0.42 : 0.24), 0.16, 0.2, 0.26, 0.12, "#d0342f");
    }
    for (const r of this.rungs) lines.put((this.colX(r.col) + this.colX(r.col + 1)) / 2, y(r.y), 0.02, 0.95, 0.06, 0.05, "#8b97ad");
    if (lit) {
      // Al decidir, se enseña el camino entero.
      let col = this.hot, from = 0;
      for (const r of [...this.rungs, { col: -9, y: 1 }]) {
        lines.put(this.colX(col), (y(from) + y(r.y)) / 2, 0.06, 0.11, y(from) - y(r.y) + 0.11, 0.06, "#ffb03a");
        from = r.y;
        const to = follow(col, [r]);
        if (to !== col) lines.put((this.colX(col) + this.colX(to)) / 2, y(r.y), 0.06, 0.95, 0.11, 0.06, "#ffb03a");
        col = to;
      }
    }
    lines.done();
    this.flame.visible = !(this.show > 0 && this.cursor === this.answer);
    this.flame.position.set(this.colX(this.hot), top + 0.72, 0.16);
    this.flame.scale.setScalar(1 + Math.sin(this.time * 18) * 0.14 + (1 - this.clock / this.limit) * 0.5);
  }
  protected meter() { return this.show > 0 ? null : { value: clamp(this.clock / this.limit, 0, 1), from: 0, to: 0, label: "Antes de que vuelva" }; }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Vidas", value: "♥".repeat(Math.max(0, this.lives)) || "0" }, { label: "Puntos", value: String(this.points) }]; }
}

// ------------------------------------------------------------ aire frío
export const AIR = { seconds: 90, cols: 5, rows: 4, rack: 3, board: 4 } as const;
/** Bocas de cada tramo: arriba 1, derecha 2, abajo 4, izquierda 8. */
export const turned = (mask: number) => ((mask << 1) | (mask >> 3)) & 15;
const WAYS = [[1, 0, -1, 4], [2, 1, 0, 8], [4, 0, 1, 1], [8, -1, 0, 2]] as const;
export interface Ducts { source: number; racks: number[]; goal: number[] }
/** Conducto con solución: caminos de la toma a cada equipo, y piezas sueltas de relleno. */
export function makeDucts(racks: number, random: Random = Math.random): Ducts {
  const { cols, rows } = AIR;
  const goal = Array.from({ length: cols * rows }, () => 0);
  const source = Math.floor(random() * rows);
  const parent = new Map<number, number>([[source * cols, -1]]);
  const open = [source * cols];
  while (open.length) {
    const cell = open[open.length - 1];
    const next = shuffle(WAYS.map(([, dx, dy]) => ({ x: cell % cols + dx, y: Math.floor(cell / cols) + dy })).filter((p) => p.x >= 0 && p.y >= 0 && p.x < cols && p.y < rows && !parent.has(p.y * cols + p.x)), random)[0];
    if (!next) { open.pop(); continue; }
    parent.set(next.y * cols + next.x, cell);
    open.push(next.y * cols + next.x);
  }
  goal[source * cols] |= 8;
  const list = shuffle(Array.from({ length: rows }, (_, i) => i), random).slice(0, racks).sort((a, b) => a - b);
  for (const row of list) {
    let cell = row * cols + cols - 1;
    goal[cell] |= 2;
    for (let up = parent.get(cell)!; up >= 0; cell = up, up = parent.get(cell)!) {
      const way = WAYS.find(([, dx, dy]) => up + dx + dy * cols === cell && Math.floor(up / cols) + dy === Math.floor(cell / cols))!;
      goal[up] |= way[0]; goal[cell] |= way[3];
    }
  }
  return { source, racks: list, goal: goal.map((m) => m || [3, 5, 6, 10][Math.floor(random() * 4)]) };
}
/** Tramos por los que pasa aire con las piezas como están. */
export function flowing(masks: readonly number[], source: number): Set<number> {
  const { cols, rows } = AIR;
  const seen = new Set<number>();
  const open = masks[source * cols] & 8 ? [source * cols] : [];
  for (let cell = open.pop(); cell !== undefined; cell = open.pop()) {
    if (seen.has(cell)) continue;
    seen.add(cell);
    for (const [bit, dx, dy, back] of WAYS) {
      const x = cell % cols + dx, y = Math.floor(cell / cols) + dy;
      if (masks[cell] & bit && x >= 0 && y >= 0 && x < cols && y < rows && masks[y * cols + x] & back) open.push(y * cols + x);
    }
  }
  return seen;
}

const CELL = 0.7;
export class ColdAir extends PanelGame {
  readonly id = "air" as const;
  ducts: Ducts = { source: 0, racks: [], goal: [] };
  masks: number[] = [];
  private spin: number[] = [];
  private cursor = 0;
  private boards = 0;
  private rest = 0;
  private wet = new Set<number>();
  private boxes: Pen;
  private arms: THREE.InstancedMesh;

  constructor(host: ArcadeHost) {
    super(host, 4.7, 3.1);
    this.left = AIR.seconds;
    this.boxes = new Pen(this.cubes(60, new THREE.BoxGeometry(1, 1, 1)));
    this.arms = this.cubes(100, new THREE.BoxGeometry(0.2, CELL / 2 + 0.1, 0.12).translate(0, CELL / 4 - 0.05, 0));
    this.hint = "Toca un tramo para girarlo. Lleva el aire a los equipos rojos.";
    this.tell("Escarcha", "El aire frío entra por la izquierda y se pierde por el camino. Gira los tramos hasta que llegue a todos.");
    this.next();
  }
  private next() {
    this.ducts = makeDucts(Math.min(4, 1 + Math.floor((this.boards + 1) / 2)));
    do this.masks = this.ducts.goal.map((m) => { for (let k = Math.floor(rand(0, 4)); k > 0; k--) m = turned(m); return m; }); while (this.cooled() === this.ducts.racks.length);
    this.spin = this.masks.map(() => 0);
    this.wet = flowing(this.masks, this.ducts.source);
  }
  private cooled() { const wet = flowing(this.masks, this.ducts.source); return this.ducts.racks.filter((r) => { const cell = r * AIR.cols + AIR.cols - 1; return wet.has(cell) && this.masks[cell] & 2; }).length; }
  turn(cell: number) {
    if (this.over || this.rest > 0) return;
    const before = this.cooled();
    this.masks[cell] = turned(this.masks[cell]); this.spin[cell] = 1; this.cursor = cell;
    this.wet = flowing(this.masks, this.ducts.source);
    const now = this.cooled();
    this.host.sfx(now > before ? "pickup" : "click", now > before ? 0.6 : 0.35);
    if (now < this.ducts.racks.length) return;
    const won = now * AIR.rack + AIR.board;
    this.points += won; this.boards++; this.rest = 1;
    this.host.sfx("clear", 0.6); this.host.nature("gust", 0.5); this.host.buzz(20); this.note(`¡Qué fresquito! +${won}`);
  }
  private spot(cell: number) { return { x: (cell % AIR.cols - 2) * CELL - 0.1, y: this.middle + (1.5 - Math.floor(cell / AIR.cols)) * CELL }; }
  protected action() { return "Girar"; }
  protected play(dt: number) {
    if (!this.over) {
      const { cols, rows } = AIR;
      const step = this.stepped();
      this.cursor = clamp(Math.floor(this.cursor / cols) + step.y, 0, rows - 1) * cols + clamp(this.cursor % cols + step.x, 0, cols - 1);
      if (this.rest > 0) { if ((this.rest -= dt) <= 0) this.next(); }
      else if (this.queued) this.turn(this.cursor);
      else if (this.input.pressed) {
        const at = this.touch();
        const c = at ? Math.round((at.x + 0.1) / CELL + 2) : -1, r = at ? Math.round(1.5 - at.y / CELL) : -1;
        if (c >= 0 && r >= 0 && c < cols && r < rows) this.turn(r * cols + c);
      }
      this.queued = false;
      if ((this.left -= dt) <= 0) this.close(`${this.boards} ${this.boards === 1 ? "sala fría" : "salas frías"}, ${this.points} puntos.`, 16, ["Escarcha", "Dieciocho grados clavados. Se me ha erizado la lana de gusto.", "Empieza por el equipo y vuelve hacia la toma. Al revés, sale antes."]);
    }
    this.draw(dt);
  }
  private draw(dt: number) {
    const { boxes, arms, ducts, wet } = this;
    const m = new THREE.Matrix4(), color = new THREE.Color(), turn = new THREE.Matrix4();
    let n = 0;
    this.masks.forEach((mask, cell) => {
      const p = this.spot(cell), cold = wet.has(cell);
      this.spin[cell] = Math.max(0, this.spin[cell] - dt * 7);
      const on = !this.input.at && cell === this.cursor && !this.over;
      boxes.put(p.x, p.y, 0.005, CELL * 0.94, CELL * 0.94, 0.02, on ? "#6d7fa8" : "#2b3448");
      color.set(cold ? "#6fdcff" : "#8792a6");
      WAYS.forEach(([bit], i) => { if (!(mask & bit)) return; turn.makeRotationZ(-i * Math.PI / 2 + this.spin[cell] * Math.PI / 2); arms.setMatrixAt(n, m.makeTranslation(p.x, p.y, 0.09).multiply(turn)); arms.setColorAt(n++, color); });
      boxes.put(p.x, p.y, 0.1, 0.24, 0.24, 0.15, cold ? "#a8ecff" : "#9fa9ba");
    });
    arms.count = n; arms.instanceMatrix.needsUpdate = true; if (arms.instanceColor) arms.instanceColor.needsUpdate = true;
    const from = this.spot(ducts.source * AIR.cols);
    boxes.put(from.x - CELL * 0.72, from.y, 0.1, 0.36, 0.42, 0.2, "#6fdcff");
    for (const row of ducts.racks) {
      const p = this.spot(row * AIR.cols + 4), ok = wet.has(row * AIR.cols + 4) && !!(this.masks[row * AIR.cols + 4] & 2);
      boxes.put(p.x + CELL * 0.86, p.y, 0.1, 0.5, 0.56, 0.24, ok ? "#4f8fc0" : Math.sin(this.time * 7 + row) > 0 ? "#ff5a3a" : "#c9402a");
      for (let i = 0; i < 3; i++) boxes.put(p.x + CELL * 0.86, p.y + 0.16 - i * 0.16, 0.24, 0.34, 0.07, 0.03, ok ? "#a8ecff" : "#ffd24a");
    }
    boxes.done();
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Salas", value: String(this.boards) }, { label: "Puntos", value: String(this.points) }]; }
}

// ------------------------------------------------------------ cámara térmica
export const HEAT = { seconds: 75, lives: 3, yaw: 1.2, pitch: 0.42, reach: 0.17, cols: 9, rows: 3 } as const;
const THERMAL = ["#1c2a7a", "#3f3fc0", "#8a35b8", "#d93a7a", "#ff7a2e", "#ffd24a", "#fffbe0"];
export const heatTint = (heat: number, out = new THREE.Color()) => { const k = clamp(heat, 0, 1) * (THERMAL.length - 1), i = Math.min(THERMAL.length - 2, Math.floor(k)); return out.set(THERMAL[i]).lerp(new THREE.Color(THERMAL[i + 1]), k - i); };
interface Unit { yaw: number; pitch: number; x: number; y: number; z: number; base: number; heat: number; rate: number }

export class HeatWatch extends Arcade {
  readonly id = "thermal" as const;
  units: Unit[] = [];
  yaw = 0;
  pitch = 0;
  private left: number = HEAT.seconds;
  private lives = HEAT.lives;
  private points = 0;
  private found = 0;
  private wait = 1.2;
  private queued = false;
  private travel = 0;
  private beep = 0;
  private racks: THREE.InstancedMesh;
  private vents: THREE.InstancedMesh;

  constructor(host: ArcadeHost) {
    super(host, "#10163c", [9, 24]);
    this.frame = { v: 44, h: 40 };
    const box = this.keep(new THREE.BoxGeometry(1, 1, 1));
    const total = HEAT.cols * HEAT.rows;
    this.racks = new THREE.InstancedMesh(box, this.keep(new THREE.MeshBasicMaterial({ fog: false })), total);
    this.vents = new THREE.InstancedMesh(box, this.keep(new THREE.MeshBasicMaterial({ fog: false })), total * 3);
    for (const mesh of [this.racks, this.vents]) { mesh.frustumCulled = false; this.scene.add(this.keep(mesh)); }
    for (let i = 0; i < total; i++) {
      const yaw = (i % HEAT.cols - (HEAT.cols - 1) / 2) * 0.27, y = 0.62 + Math.floor(i / HEAT.cols) * 0.98;
      this.units.push({ yaw, pitch: Math.atan2(y - 1.5, 4.4), x: -Math.sin(yaw) * 4.4, y, z: -Math.cos(yaw) * 4.4, base: rand(0.06, 0.2), heat: 0, rate: 0 });
    }
    // Señuelos: están templados siempre, pero no suben.
    for (const u of shuffle([...this.units], Math.random).slice(0, 5)) u.base = rand(0.42, 0.52);
    for (const u of this.units) u.heat = u.base;
    const { builder: b } = host;
    this.bake((g) => { b.box(g, 0, -0.1, 0, 14, 0.2, 14, "#18205a"); b.box(g, 0, 3.4, 0, 14, 0.2, 14, "#141a48"); for (let i = 0; i < 10; i++) { const a = (i - 4.5) * 0.27; b.box(g, -Math.sin(a) * 4.7, 1.65, -Math.cos(a) * 4.7, 0.09, 3.3, 0.09, "#232d80", false); } });
    this.scene.add(this.camera);
    const line = this.keep(new THREE.MeshBasicMaterial({ color: "#8dffb8", depthTest: false, transparent: true, opacity: 0.95 }));
    const bar = this.keep(new THREE.PlaneGeometry(1, 1));
    for (const s of [-1, 1]) for (const up of [0, 1]) { const mesh = new THREE.Mesh(bar, line); mesh.scale.set(up ? 0.006 : 0.05, up ? 0.05 : 0.006, 1); mesh.position.set(up ? 0 : s * 0.075, up ? s * 0.075 : 0, -1); mesh.renderOrder = 20; this.camera.add(mesh); }
    this.hint = "Arrastra para mirar. Toca cuando apuntes al equipo que se calienta.";
    this.tell("Clavija", "A simple vista, todos iguales. Con la cámara, no: busca el que pasa de morado a naranja y córtalo antes del blanco.");
  }
  tap() { if (this.over) super.tap(); else this.queued = true; }
  protected action() { return "Cortar"; }
  protected aim() { return { x: 0.5, y: 0.5 }; }
  /** Lo que hay en el centro de la mira. */
  private seen(): Unit | null {
    const far = (u: Unit) => Math.hypot(u.yaw - this.yaw, u.pitch - this.pitch);
    const near = [...this.units].sort((a, b) => far(a) - far(b))[0];
    return far(near) < HEAT.reach ? near : null;
  }
  private shoot() {
    const unit = this.seen();
    if (!unit) { this.note("Ahí no hay nada.", false, 0.8); return; }
    if (!unit.rate) {
      this.points = Math.max(0, this.points - 2);
      this.host.sfx("thud", 0.5); this.note(unit.base > 0.4 ? "Templado, pero no sube. −2" : "Ese está frío. −2", false, 1);
      return;
    }
    const won = unit.heat < 0.62 ? 5 : 3;
    this.points += won; this.found++;
    unit.rate = 0; unit.base = rand(0.06, 0.2);
    this.host.sfx("clear", 0.55); this.host.buzz(18); this.note(won === 5 ? "¡Buen ojo! +5" : "¡A tiempo! +3", true, 0.9);
    this.burst(unit.x, unit.y, unit.z + 0.5, ["#8fe0ff", "#dff6ff"], 14, 1.6, 0.07, 0);
  }
  protected play(dt: number) {
    const { input } = this;
    if (!this.over) {
      this.yaw = clamp(this.yaw - input.drag.x * 0.9 - input.move.x * dt * 1.5, -HEAT.yaw, HEAT.yaw);
      this.pitch = clamp(this.pitch - input.drag.y * 0.9 + input.move.y * dt * 1.1, -HEAT.pitch, HEAT.pitch);
      if (input.pressed) this.travel = 0;
      this.travel += Math.hypot(input.drag.x, input.drag.y);
      if (input.released && this.travel < 0.025 || this.queued) this.shoot();
      this.warm(dt);
      if ((this.left -= dt) <= 0 || this.lives <= 0) {
        this.left = Math.max(0, this.left);
        const record = this.host.keep(this.id, this.points);
        const good = this.points >= 30;
        this.finish(`${this.found} equipos a salvo, ${this.points} puntos.${record && this.points ? " ¡Récord!" : ""}`, good);
        this.tell("Clavija", good ? "Los viste antes que el humo. Así se previene." : pick(["No mires el color: mira el que cambia.", "Barre despacio, de lado a lado. El calor no se esconde, tarda."]));
      }
    }
    this.queued = false;
    this.camera.position.set(0, 1.5, 0);
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    this.draw();
  }
  private warm(dt: number) {
    const pace = 1 + (HEAT.seconds - this.left) / 60;
    const hot = this.units.filter((u) => u.rate);
    if ((this.wait -= dt) <= 0 && hot.length < (pace > 1.6 ? 3 : 2)) {
      const unit = pick(this.units.filter((u) => !u.rate && u.base < 0.4));
      unit.rate = 0.09 * pace; this.wait = rand(2.2, 3.8) / pace;
    }
    this.beep = Math.max(0, this.beep - dt);
    for (const u of this.units) {
      if (!u.rate) { u.heat += (u.base - u.heat) * Math.min(1, dt * 3); continue; }
      u.heat += u.rate * dt;
      if (u.heat > 0.72 && !this.beep) {
        this.beep = 1.6; this.host.bell();
        const off = u.yaw - this.yaw;
        if (Math.abs(off) > 0.5) this.note(off > 0 ? "◀ ¡Pita por la izquierda!" : "¡Pita por la derecha! ▶", false, 1.1);
      }
      if (u.heat < 1) continue;
      u.rate = 0; this.lives--;
      this.burst(u.x, u.y, u.z + 0.5, ["#ff8a2a", "#ffd24a", "#fffbe0"], 26, 2.6, 0.1);
      this.host.sfx("boom", 0.6); this.host.buzz([50, 40, 80]); this.note("¡Prendió!", false, 1.2);
    }
  }
  private draw() {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), tint = new THREE.Color();
    this.units.forEach((u, i) => {
      const wave = u.rate && u.heat > 0.7 ? Math.sin(this.time * 14) * 0.05 : 0;
      q.setFromAxisAngle(up, u.yaw);
      this.racks.setMatrixAt(i, m.compose(at.set(u.x, u.y, u.z), q, new THREE.Vector3(1.08, 0.88, 0.4)));
      this.racks.setColorAt(i, heatTint(u.heat * 0.86 + wave, tint));
      for (let k = 0; k < 3; k++) {
        this.vents.setMatrixAt(i * 3 + k, m.compose(at.set(u.x + Math.sin(u.yaw) * 0.22, u.y + 0.24 - k * 0.24, u.z + Math.cos(u.yaw) * 0.22), q, new THREE.Vector3(0.78, 0.09, 0.03)));
        this.vents.setColorAt(i * 3 + k, heatTint(u.heat + 0.13 + wave, tint));
      }
    });
    for (const mesh of [this.racks, this.vents]) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Vidas", value: "♥".repeat(Math.max(0, this.lives)) || "0" }, { label: "Puntos", value: String(this.points) }]; }
}
