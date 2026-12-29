import { bar, box, CREAM, critter, type Cue, dot, Flat, type FlatInput, H, INK, lines, near, type Pen, text, W, within } from "./base";

const SHAPES: ReadonlyArray<readonly [color: string, cells: ReadonlyArray<readonly [number, number]>]> = [
  ["#e8745a", [[-1, 0], [0, 0], [1, 0], [2, 0]]], ["#f2c14e", [[0, 0], [1, 0], [0, 1], [1, 1]]], ["#9b7fc9", [[-1, 0], [0, 0], [1, 0], [0, 1]]], ["#6fae5c", [[0, 0], [1, 0], [-1, 1], [0, 1]]],
  ["#e58fb0", [[-1, 0], [0, 0], [0, 1], [1, 1]]], ["#5fa3cf", [[-1, 0], [0, 0], [1, 0], [1, 1]]], ["#e79a48", [[-1, 0], [0, 0], [1, 0], [-1, 1]]],
];
/** «Mudanza perfecta»: muebles que caen y hay que encajar en el camión. */
export class Blocks extends Flat {
  readonly help = "Desliza para mover y soltar. Un toque gira.";
  readonly cols = 10; readonly rows = 15;
  grid: Array<Array<string | null>> = Array.from({ length: 15 }, () => Array<string | null>(10).fill(null));
  piece = { kind: 0, x: 4, y: 0, cells: [] as Array<readonly [number, number]> };
  next = 0; cleared = 0;
  private fall = 0; private slide = 0; private side = 0;
  action = "Girar";
  constructor(random?: () => number) { super(random); this.next = Math.floor(this.random() * 7); this.spawn(); }
  private spawn() {
    this.piece = { kind: this.next, x: 4, y: 0, cells: [...SHAPES[this.next][1]] };
    this.next = Math.floor(this.random() * 7);
    if (!this.free(this.piece.cells, 4, 0)) this.over = true;
  }
  free(cells: ReadonlyArray<readonly [number, number]>, x: number, y: number) { return cells.every(([cx, cy]) => x + cx >= 0 && x + cx < this.cols && y + cy < this.rows && (y + cy < 0 || !this.grid[y + cy][x + cx])); }
  step(dt: number, i: FlatInput): Cue {
    const { piece } = this; let cue: Cue = null;
    if (i.tap && piece.kind !== 1) {
      const turned = piece.cells.map(([x, y]): readonly [number, number] => [-y, x]);
      const kick = [0, 1, -1, 2, -2].find((k) => this.free(turned, piece.x + k, piece.y));
      if (kick !== undefined) { piece.cells = turned; piece.x += kick; cue = "tick"; }
    }
    const dir = Math.abs(i.x) > 0.45 ? Math.sign(i.x) : 0;
    this.slide -= dt;
    if (dir !== this.side) { this.side = dir; this.slide = 0; }
    if (dir && this.slide <= 0) { if (this.free(piece.cells, piece.x + dir, piece.y)) piece.x += dir; this.slide = 0.13; }
    this.fall += dt * (i.y < -0.5 ? 14 : 1.4 + this.cleared * 0.09);
    if (this.fall < 1) return cue;
    this.fall = 0;
    if (this.free(piece.cells, piece.x, piece.y + 1)) { piece.y++; return cue; }
    for (const [x, y] of piece.cells) if (piece.y + y >= 0) this.grid[piece.y + y][piece.x + x] = SHAPES[piece.kind][0];
    const left = this.grid.filter((row) => row.some((cell) => !cell));
    const n = this.rows - left.length;
    this.grid = [...Array.from({ length: n }, () => Array<string | null>(10).fill(null)), ...left];
    this.cleared += n; this.score += [0, 10, 25, 45, 80][n];
    this.spawn();
    return n ? "good" : this.over ? "bad" : "tick";
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#cfe3e8", 0);
    const [s, ox, oy] = [18, 150, 15];
    box(c, ox - 8, oy - 8, s * 10 + 16, s * 15 + 16, "#8a5f3d", 12); box(c, ox, oy, s * 10, s * 15, CREAM, 4);
    const cell = (x: number, y: number, color: string) => { box(c, ox + x * s + 1, oy + y * s + 1, s - 2, s - 2, color, 5); box(c, ox + x * s + 4, oy + y * s + 4, s - 12, 3, "rgba(255,255,255,.5)", 2); };
    this.grid.forEach((row, y) => row.forEach((color, x) => { if (color) cell(x, y, color); }));
    let drop = this.piece.y; while (this.free(this.piece.cells, this.piece.x, drop + 1)) drop++;
    for (const [x, y] of this.piece.cells) box(c, ox + (this.piece.x + x) * s + 2, oy + (drop + y) * s + 2, s - 4, s - 4, "#eadfc6", 5);
    for (const [x, y] of this.piece.cells) if (this.piece.y + y >= 0) cell(this.piece.x + x, this.piece.y + y, SHAPES[this.piece.kind][0]);
    box(c, 356, 24, 96, 84, CREAM, 14); text(c, "Sigue", 404, 40, 13); for (const [x, y] of SHAPES[this.next][1]) box(c, 392 + x * 15, 62 + y * 15, 14, 14, SHAPES[this.next][0], 4);
    critter(c, 72, 210, 46, "#a98d6c", "#6f8a4a", "round"); text(c, `Filas ${this.cleared}`, 404, 140, 17);
  }
}

const SWEETS = ["#e8745a", "#f2c14e", "#6fae5c", "#5fa3cf", "#9b7fc9", "#e58fb0"];
/** «Piedras del río»: intercambiar vecinas para juntar tres. */
export class Sweets extends Flat {
  readonly help = "Toca una gema y luego su vecina. Junta tres.";
  points = true;
  readonly cols = 8; readonly rows = 7;
  moves = 18;
  grid: number[][] = [];
  chosen: [number, number] | null = null;
  private pause = 0; private t = 0; private idle = 0; private drop = new Map<number, number>(); private cheer = 0; private clue: [number, number, number, number] | null = null;
  constructor(random?: () => number) { super(random); do { this.grid = Array.from({ length: 7 }, () => Array.from({ length: 8 }, () => Math.floor(this.random() * 6))); while (this.crush()); } while (!this.hint()); this.score = 0; }
  matches(): Set<number> {
    const out = new Set<number>();
    const at = (x: number, y: number) => this.grid[y]?.[x] ?? -1;
    for (let y = 0; y < 7; y++) for (let x = 0; x < 8; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) if (at(x, y) >= 0 && at(x, y) === at(x + dx, y + dy) && at(x, y) === at(x + dx * 2, y + dy * 2)) for (let k = 0; k < 3; k++) out.add((y + dy * k) * 8 + x + dx * k);
    return out;
  }
  /** Quita lo que coincide y deja caer lo de encima. */
  crush(): number {
    const gone = this.matches();
    if (!gone.size) return 0;
    for (let x = 0; x < 8; x++) {
      const column = Array.from({ length: 7 }, (_, y) => y).filter((y) => !gone.has(y * 8 + x)).map((y) => this.grid[y][x]);
      while (column.length < 7) column.unshift(Math.floor(this.random() * 6));
      column.forEach((v, y) => { this.grid[y][x] = v; });
    }
    this.score += gone.size;
    return gone.size;
  }
  private swap(ax: number, ay: number, bx: number, by: number) { const g = this.grid; [g[ay][ax], g[by][bx]] = [g[by][bx], g[ay][ax]]; }
  hint(): [number, number, number, number] | null {
    for (let y = 0; y < 7; y++) for (let x = 0; x < 8; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) {
      if (x + dx > 7 || y + dy > 6) continue;
      this.swap(x, y, x + dx, y + dy); const ok = this.matches().size > 0; this.swap(x, y, x + dx, y + dy);
      if (ok) return [x, y, x + dx, y + dy];
    }
    return null;
  }
  step(dt: number, i: FlatInput): Cue {
    this.t += dt; this.idle += dt; this.cheer -= dt; for (const [k, v] of this.drop) if (v - dt * 5 <= 0) this.drop.delete(k); else this.drop.set(k, v - dt * 5);
    // Quien lleva rato mirando recibe una pista: dos gemas que se saludan.
    this.clue = this.idle > 5 ? this.clue ?? this.hint() : null;
    if ((this.pause -= dt) > 0) return null;
    const gone = this.matches(); if (this.crush()) { this.pause = 0.3; this.idle = 0; this.cheer = 0.9; for (const k of gone) for (let y = Math.floor(k / 8); y >= 0; y--) this.drop.set(y * 8 + k % 8, Math.min(2, (this.drop.get(y * 8 + k % 8) ?? 0) + 1)); return "good"; }
    if (this.moves <= 0) { this.over = true; return "tick"; }
    if (!this.hint()) { this.grid = this.grid.map((row) => row.map(() => Math.floor(this.random() * 6))); return "tick"; }
    if (!i.tap) return null;
    this.idle = 0; this.clue = null;
    const [x, y] = [Math.floor((i.px - 104) / 34), Math.floor((i.py - 38) / 34)];
    if (x < 0 || y < 0 || x > 7 || y > 6) return null;
    const c = this.chosen;
    if (!c || Math.abs(c[0] - x) + Math.abs(c[1] - y) !== 1) { this.chosen = [x, y]; return "tick"; }
    this.chosen = null;
    this.swap(c[0], c[1], x, y);
    if (!this.matches().size) { this.swap(c[0], c[1], x, y); return "bad"; }
    this.moves--; this.pause = 0.12;
    return "tick";
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#d9cdea", 0); for (let k = 0; k < 16; k++) dot(c, (k * 83 + 20) % W, H + 20 - (this.t * (14 + k % 5 * 6) + k * 47) % 340, 4 + k % 4 * 2, "rgba(255,255,255,.5)"); box(c, 96, 30, 288, 254, CREAM, 16); c.save(); c.beginPath(); c.rect(96, 30, 288, 254); c.clip();
    this.grid.forEach((row, y) => row.forEach((v, x) => {
      const wave = Math.max(0, Math.sin(this.t * 2.2 - (x + y) * 0.55) - 0.72) * 9, hey = this.clue && (this.clue[0] === x && this.clue[1] === y || this.clue[2] === x && this.clue[3] === y) ? Math.sin(this.t * 12) * 3 : 0;
      const [cx, cy] = [121 + x * 34 + hey, 55 + y * 34 - (this.drop.get(y * 8 + x) ?? 0) * 26]; const on = this.chosen?.[0] === x && this.chosen[1] === y;
      if (on) box(c, cx - 17, cy - 17, 34, 34, "#f6d98a", 9);
      if (v % 3 === 0) dot(c, cx, cy, 13, SWEETS[v]); else if (v % 3 === 1) { c.save(); c.translate(cx, cy); c.rotate(Math.PI / 4); box(c, -10, -10, 20, 20, SWEETS[v], 4); c.restore(); } else box(c, cx - 12, cy - 12, 24, 24, SWEETS[v], 9);
      dot(c, cx - 4 + wave, cy - 5 + wave, 3.4 + wave * 0.5, "rgba(255,255,255,.65)");
    }));
    c.restore(); text(c, `Quedan ${this.moves}`, 48, 60, 14); text(c, `${this.score}`, 48, 92, 26); critter(c, 432, 220 - Math.abs(Math.sin(this.t * (this.cheer > 0 ? 11 : 2))) * (this.cheer > 0 ? 18 : 4), 36, "#fbf7ef", "#6a4f8a", "point");
  }
}

/** «Calcetines perdidos»: parejas de memoria. */
export class Pairs extends Flat {
  readonly help = "Destapa dos y recuerda dónde estaban.";
  points = true;
  cards: number[]; shown: number[] = []; done = new Set<number>(); left = 70;
  private wait = 0;
  constructor(random?: () => number) { super(random); this.cards = this.mix(Array.from({ length: 24 }, (_, i) => i >> 1)); }
  step(dt: number, i: FlatInput): Cue {
    this.left -= dt;
    if (this.left <= 0) { this.over = true; return "bad"; }
    if (this.shown.length === 2) { if ((this.wait -= dt) > 0) return null; this.shown = []; }
    if (!i.tap) return null;
    const [x, y] = [Math.floor((i.px - 60) / 60), Math.floor((i.py - 40) / 62)];
    const k = y * 6 + x;
    if (x < 0 || x > 5 || y < 0 || y > 3 || this.done.has(k) || this.shown.includes(k)) return null;
    this.shown.push(k);
    if (this.shown.length < 2) return "tick";
    const [a, b] = this.shown;
    if (this.cards[a] !== this.cards[b]) { this.wait = 0.8; return "tick"; }
    this.done.add(a); this.done.add(b); this.shown = []; this.score += 5;
    if (this.done.size === 24) { this.score += Math.round(this.left); this.over = true; }
    return "good";
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#cfe8ea", 0); bar(c, 60, 14, 360, 12, this.left / 70, "#3f8f9a");
    this.cards.forEach((v, k) => {
      const [x, y] = [60 + (k % 6) * 60, 40 + Math.floor(k / 6) * 62]; const open = this.done.has(k) || this.shown.includes(k);
      box(c, x + 3, y + 3, 54, 56, open ? CREAM : "#3f8f9a", 10);
      if (!open) { dot(c, x + 30, y + 31, 12, "#5fb0ba"); return; }
      const [a, b] = [SWEETS[v % 6], v > 5 ? INK : "#fff"];
      box(c, x + 22, y + 12, 15, 26, a, 4); box(c, x + 22, y + 30, 25, 14, a, 7); box(c, x + 22, y + 17, 15, 4, b, 1); box(c, x + 22, y + 24, 15, 4, b, 1);
    });
  }
}

export interface Ask { q: string; right: string; wrong: readonly string[]; note?: string }
/** Preguntas con cuatro respuestas: cálculo, inglés y charlas. */
export class Quiz extends Flat {
  points = true;
  /** Duelo de pizarra: quien compite al lado también sabe, y no espera. */
  rival = 0; think = 0; private t = 0; private snatched = false; private opened = 0;
  readonly help: string;
  options: string[] = []; ask!: Ask; left: number; streak = 0; asked = 0;
  private hold = 0; private verdict: boolean | null = null; private chosen = "";
  /** Diapositivas que se ven antes de preguntar. */
  page = 0;
  constructor(private deck: { title: string; color: string; help: string; time: number; duel?: string; next: (n: number, random: () => number) => Ask | null; slides?: ReadonlyArray<{ title: string; body: string; art?: (c: Pen) => void }> }, random?: () => number) {
    super(random); this.help = deck.help; this.left = deck.time; this.deal();
  }
  private deal() {
    const ask = this.deck.next(this.asked, this.random);
    if (!ask) { this.over = true; return; }
    this.ask = ask; this.options = this.mix([ask.right, ...ask.wrong].slice(0, 4)); this.verdict = null; this.snatched = false; this.opened = this.t;
    this.think = Math.max(3.4, 8 - this.asked * 0.24) * (0.8 + this.random() * 0.5);
  }
  get slides() { return this.deck.slides ?? []; }
  step(dt: number, i: FlatInput): Cue {
    this.t += dt;
    if (this.page < this.slides.length) { if (!i.tap) return null; this.page++; this.opened = this.t; return "tick"; }
    if (this.verdict !== null) {
      if ((this.hold -= dt) > 0) return null;
      this.asked++; this.deal(); return null;
    }
    if ((this.left -= dt) <= 0) { this.over = true; if (this.deck.duel) this.ending = this.score > this.rival ? `¡Le ganaste a ${this.deck.duel}!` : `${this.deck.duel} se llevó la tiza.`; return "bad"; }
    if (this.deck.duel && (this.think -= dt) <= 0) { this.snatched = true; this.verdict = false; this.chosen = ""; this.streak = 0; this.rival += 8; this.hold = 1.1; return "bad"; }
    if (!i.tap) return null;
    const k = this.options.findIndex((_, n) => within(i.px, i.py, 40 + (n % 2) * 205, 170 + Math.floor(n / 2) * 56, 195, 48));
    if (k < 0) return null;
    this.chosen = this.options[k]; this.verdict = this.chosen === this.ask.right;
    this.streak = this.verdict ? this.streak + 1 : 0;
    if (this.verdict) this.score += 5 + Math.min(5, this.streak);
    this.hold = this.ask.note ? 2.6 : this.verdict ? 0.45 : 1.3;
    return this.verdict ? "good" : "bad";
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, this.deck.color, 0);
    const slide = this.slides[this.page];
    if (slide) {
      box(c, 30, 18, 420, 236, "#6a4a34", 12); box(c, 38, 26, 404, 220, CREAM, 6);
      const told = Math.floor((this.t - this.opened) * 34); text(c, slide.title, 240, 52, 21, "#b83a30"); lines(c, slide.body.slice(0, Math.max(1, told)), 240, slide.art ? 108 : 146, 360, 16);
      slide.art?.(c); this.room(c, told < slide.body.length ? "talk" : "wait"); text(c, `${this.page + 1} de ${this.slides.length} · Toca para seguir`, 240, 276, 13); return;
    }
    bar(c, 40, 14, 400, 12, this.left / this.deck.time, "#e8745a"); box(c, 30, 38, 420, 116, CREAM, 18);
    if (this.deck.duel) this.race(c); else this.room(c, this.verdict === null ? "ask" : this.verdict ? "yes" : "no");
    text(c, this.deck.title, 240, 56, 12, "#a08a70"); lines(c, this.snatched ? `¡${this.deck.duel} respondió antes: ${this.ask.right}!` : this.verdict !== null && this.ask.note ? this.ask.note : this.ask.q, 240, 104, this.deck.duel ? 270 : 390, this.ask.q.length < 18 && this.verdict === null ? 34 : 17);
    this.options.forEach((option, n) => {
      const [x, y] = [40 + (n % 2) * 205, 170 + Math.floor(n / 2) * 56];
      const color = this.verdict === null ? "#fff8e8" : option === this.ask.right ? "#a9d48a" : option === this.chosen ? "#f0a08a" : "#efe4cc";
      box(c, x, y + 4, 195, 48, "rgba(74,59,50,.18)", 14); box(c, x, y, 195, 48, color, 14); lines(c, option, x + 97, y + 24, 180, option.length > 22 ? 12 : 17);
    });
  }
  /** Las dos sillas del duelo, a cada lado de la pizarra. */
  private race(c: Pen) {
    const { t } = this, mine = this.verdict === true, theirs = this.snatched, hop = (on: boolean, k: number) => (on ? Math.abs(Math.sin(t * 11)) * 12 : Math.abs(Math.sin(t * 2.2 + k)) * 2.5);
    critter(c, 66, 116 - hop(mine, 0), 25, "#c3ae90", "#2f5066", "long", true); critter(c, 414, 116 - hop(theirs, 1), 25, "#c2703a", "#8a5f9a", "point");
    text(c, String(this.score), 66, 66, 15); text(c, String(this.rival), 414, 66, 15);
    // Sobre su cabeza se llena la idea: al completarse, contesta.
    if (this.verdict === null) { const k = Math.max(0, Math.min(1, 1 - this.think / 8)); for (let n = 0; n < 3; n++) dot(c, 398 + n * 15, 82, 4, k > n * 0.33 ? "#e8745a" : "#e6d8bd"); }
    if (this.streak > 1) text(c, `x${this.streak}`, 96, 84, 13, "#d9831c");
  }
  /** El público de las charlas: atiende, levanta la pata, celebra y se lamenta. */
  private room(c: Pen, mood: "talk" | "wait" | "ask" | "yes" | "no") {
    const { t } = this, low = mood === "talk" || mood === "wait";
    if (low) { const x = 62 + Math.sin(t * 0.8) * 6; critter(c, x, 214 - (mood === "talk" ? Math.abs(Math.sin(t * 9)) * 4 : 0), 25, "#a98d6c", "#b83a30", "round", true); if (mood === "talk") for (let k = 0; k < 3; k++) dot(c, x + 30 + k * 9, 196 - k * 5, 2.5 + Math.abs(Math.sin(t * 8 + k)) * 2, "#e8745a"); }
    for (let k = 0; k < 5; k++) {
      const x = low ? 130 + k * 72 : 48 + k * 96, y = low ? 262 : 292, jump = mood === "yes" ? Math.abs(Math.sin(t * 9 + k)) * 9 : mood === "no" ? 0 : Math.abs(Math.sin(t * 1.7 + k * 1.3)) * 2, fur = ["#c3ae90", "#c2703a", "#a9aeb9", "#e8d3b0", "#8a6a50"][k];
      dot(c, x - 9, y - 17 - jump, 5, fur, k % 2 ? 1.8 : 1); dot(c, x + 9, y - 17 - jump, 5, fur, k % 2 ? 1.8 : 1); dot(c, x, y - jump, 17, fur, 0.92);
      if (mood === "ask" && Math.sin(t * 0.9 + k * 2.1) > 0.55) { box(c, x + 14, y - 26, 6, 24, fur, 3); dot(c, x + 17, y - 27, 5, CREAM); }
      if (mood === "no" && k % 2) dot(c, x + 13, y - 14 + (t * 14 + k * 5) % 12, 3, "#8fd0ec", 1.4);
    }
  }
}
export const sums = (n: number, random: () => number): Ask => {
  const r = (a: number, b: number) => a + Math.floor(random() * (b - a + 1));
  const level = Math.min(3, Math.floor(n / 4));
  const [a, b] = level === 0 ? [r(1, 9), r(1, 9)] : level === 1 ? [r(10, 30), r(2, 15)] : [r(2, 9), r(2, level === 2 ? 6 : 9)];
  const kind = level === 0 ? "+" : level === 1 ? (random() < 0.5 ? "−" : "+") : "×";
  const right = kind === "+" ? a + b : kind === "−" ? a - b : a * b;
  const wrong = new Set<number>(); while (wrong.size < 3) { const v = right + r(-6, 6); if (v !== right && v >= 0) wrong.add(v); }
  return { q: `${a} ${kind} ${b}`, right: String(right), wrong: [...wrong].map(String) };
};
export const WORDS: ReadonlyArray<readonly [es: string, en: string]> = [
  ["árbol", "tree"], ["bosque", "forest"], ["fuego", "fire"], ["agua", "water"], ["río", "river"], ["casco", "helmet"], ["guantes", "gloves"], ["botas", "boots"], ["escalera", "ladder"], ["manguera", "hose"],
  ["salida", "exit"], ["humo", "smoke"], ["extintor", "fire extinguisher"], ["semilla", "seed"], ["hoja", "leaf"], ["tierra", "soil"], ["reciclar", "to recycle"], ["basura", "trash"], ["playa", "beach"], ["mar", "sea"],
  ["ayuda", "help"], ["amigo", "friend"], ["zorro", "fox"], ["conejo", "rabbit"], ["abeja", "bee"], ["arnés", "harness"], ["peligro", "danger"], ["limpio", "clean"], ["sombra", "shade"], ["cuidar", "to take care"],
];
export const english = (_n: number, random: () => number): Ask => {
  const at = Math.floor(random() * WORDS.length); const wrong = new Set<string>();
  while (wrong.size < 3) { const w = WORDS[Math.floor(random() * WORDS.length)][1]; if (w !== WORDS[at][1]) wrong.add(w); }
  return { q: `«${WORDS[at][0]}»`, right: WORDS[at][1], wrong: [...wrong] };
};

const HIDDEN = ["BOSQUE", "AGUA", "SEMILLA", "CASCO", "GUANTES", "ARNES", "BOTAS", "SALIDA", "SOMBRA", "RIEGO", "ABEJA", "RECICLA", "ALARMA", "EXTINTOR", "BRIGADA", "COPIHUE", "HUMEDAL", "NATIVO"] as const;
/** «Sopa de letras»: se toca la primera letra y luego la última. */
export class Words extends Flat {
  readonly help = "Toca la primera letra y después la última.";
  points = true;
  readonly n = 11;
  grid: string[] = []; words: Array<{ word: string; cells: number[]; found: boolean }> = []; first: number | null = null; left = 120;
  constructor(random?: () => number) {
    super(random);
    const cells = Array<string>(this.n * this.n).fill("");
    for (const word of this.mix(HIDDEN)) {
      if (this.words.length === 6) break;
      for (let tries = 0; tries < 60; tries++) {
        const [dx, dy] = this.pick([[1, 0], [0, 1], [1, 1]] as const);
        const [x, y] = [Math.floor(this.random() * (this.n - dx * (word.length - 1))), Math.floor(this.random() * (this.n - dy * (word.length - 1)))];
        if (x < 0 || y < 0) continue;
        const at = [...word].map((_, k) => (y + dy * k) * this.n + x + dx * k);
        if (at.some((cell, k) => cell >= cells.length || cells[cell] && cells[cell] !== word[k])) continue;
        at.forEach((cell, k) => { cells[cell] = word[k]; }); this.words.push({ word, cells: at, found: false }); break;
      }
    }
    this.grid = cells.map((v) => v || this.pick([..."AEIOURSNLTCDMPBG"]));
  }
  step(dt: number, i: FlatInput): Cue {
    if ((this.left -= dt) <= 0) { this.over = true; return "bad"; }
    if (!i.tap) return null;
    const [x, y] = [Math.floor((i.px - 24) / 24), Math.floor((i.py - 20) / 24)];
    if (x < 0 || y < 0 || x >= this.n || y >= this.n) return null;
    const cell = y * this.n + x;
    if (this.first === null) { this.first = cell; return "tick"; }
    const hit = this.words.find((w) => !w.found && [w.cells[0], w.cells[w.cells.length - 1]].sort().join() === [this.first!, cell].sort().join());
    this.first = null;
    if (!hit) return "bad";
    hit.found = true; this.score += 10;
    if (this.words.every((w) => w.found)) { this.score += Math.round(this.left / 3); this.over = true; }
    return "good";
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#dfe8c8", 0); box(c, 16, 12, 280, 280, CREAM, 14);
    for (const w of this.words) if (w.found) for (const cell of w.cells) dot(c, 36 + (cell % this.n) * 24, 32 + Math.floor(cell / this.n) * 24, 12, "#bfe08a");
    this.grid.forEach((letter, k) => { const [x, y] = [36 + (k % this.n) * 24, 32 + Math.floor(k / this.n) * 24]; if (k === this.first) dot(c, x, y, 12, "#f6d98a"); text(c, letter, x, y + 1, 16); });
    bar(c, 316, 20, 144, 12, this.left / 120, "#6fae5c"); this.words.forEach((w, k) => text(c, `${w.found ? "✓ " : ""}${w.word}`, 388, 62 + k * 28, 17, w.found ? "#6fae5c" : INK));
    critter(c, 388, 256, 28, "#a9aeb9", "#8a5f9a", "round");
  }
}

export { near, H };
