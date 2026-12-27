import { bar, box, CREAM, critter, type Cue, dot, Flat, type FlatInput, H, INK, near, type Pen, text, W, within } from "./base";

/** Los tres juegos de la playa: excavar, rescatar en la marea y el vóley. */
const COLS = 9, ROWS = 5, CELL = 44, LEFT = 42, TOP = 46;
/** Lo que puede haber enterrado: casillas que ocupa, color y lo que cuenta quien excava. */
export const RELICS = [
  { name: "Vasija", cells: [[0, 0], [1, 0], [0, 1], [1, 1]], color: "#cf7a45" }, { name: "Anzuelo de concha", cells: [[0, 0], [1, 0]], color: "#f3e2c8" },
  { name: "Punta de piedra", cells: [[0, 0]], color: "#7d8a99" }, { name: "Collar", cells: [[0, 0], [1, 0], [2, 0]], color: "#4fb0c9" },
  { name: "Fósil de caracola", cells: [[0, 0], [0, 1]], color: "#d9b98a" }, { name: "Remo antiguo", cells: [[0, 0], [1, 0], [2, 0], [3, 0]], color: "#9a6b42" },
] as const;
interface Cell { depth: number; relic: number; /** Desgaste de la pieza si se sigue golpeando. */ worn: number; near: number }
/**
 * «Arqueología de arena»: cada toque quita una capa. Donde asoma color, algo
 * hay cerca. Una pieza ya descubierta no se vuelve a golpear: se cuida.
 */
export class Dig extends Flat {
  points = true; readonly help = "Quita arena. El número dice cuántas piezas hay alrededor. No golpees lo que ya asoma.";
  grid: Cell[] = []; relics: Array<{ kind: number; cells: number[]; out: boolean; broken: boolean }> = []; left = 75; site = 1; note = ""; private shown = 0;
  constructor(random?: () => number) { super(random); this.bury(); }
  private bury() {
    this.grid = Array.from({ length: COLS * ROWS }, () => ({ depth: 1 + Math.floor(this.random() * 2), relic: -1, worn: 0, near: 0 })); this.relics = [];
    for (let tries = 0; tries < 200 && this.relics.length < Math.min(6, 3 + this.site); tries++) {
      const kind = Math.floor(this.random() * RELICS.length), x = Math.floor(this.random() * COLS), y = Math.floor(this.random() * ROWS);
      const spots = RELICS[kind].cells.map(([dx, dy]) => [x + dx, y + dy]);
      if (spots.some(([cx, cy]) => cx >= COLS || cy >= ROWS || this.grid[cy * COLS + cx].relic >= 0)) continue;
      const cells = spots.map(([cx, cy]) => cy * COLS + cx); cells.forEach((c) => { this.grid[c].relic = this.relics.length; }); this.relics.push({ kind, cells, out: false, broken: false });
    }
    this.grid.forEach((cell, i) => { cell.near = this.around(i).filter((k) => this.grid[k].relic >= 0).length; });
  }
  private around(i: number) { const [x, y] = [i % COLS, Math.floor(i / COLS)], out: number[] = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && x + dx >= 0 && x + dx < COLS && y + dy >= 0 && y + dy < ROWS) out.push((y + dy) * COLS + x + dx); return out; }
  step(dt: number, i: FlatInput): Cue {
    this.shown -= dt; if ((this.left -= dt) <= 0) { this.over = true; this.ending = "¡Al museo, con su ficha!"; return "good"; }
    if (!i.tap) return null;
    const [x, y] = [Math.floor((i.px - LEFT) / CELL), Math.floor((i.py - TOP) / CELL)]; if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
    const cell = this.grid[y * COLS + x], relic = this.relics[cell.relic];
    if (cell.depth > 0) {
      cell.depth--; if (cell.depth || !relic) return "tick";
      this.score += 2; if (relic.broken || !relic.cells.every((c) => this.grid[c].depth === 0)) return "good";
      relic.out = true; this.score += 4 + relic.cells.length * 2; this.note = RELICS[relic.kind].name; this.shown = 2;
      if (this.relics.every((r) => r.out || r.broken)) { this.site++; this.left = Math.min(75, this.left + 12); this.bury(); } return "good";
    }
    if (!relic || relic.out || relic.broken) return null;
    cell.worn++; if (cell.worn > 1) { relic.broken = true; this.note = "¡Se quebró! Con pincel, no a golpes"; this.shown = 2; } this.score = Math.max(0, this.score - 2); return "bad";
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#f3dfb0", 0); box(c, LEFT - 8, TOP - 8, COLS * CELL + 16, ROWS * CELL + 16, "#a97f4c", 10);
    this.grid.forEach((cell, i) => {
      const [x, y] = [LEFT + (i % COLS) * CELL, TOP + Math.floor(i / COLS) * CELL], relic = this.relics[cell.relic];
      if (cell.depth) { box(c, x + 1, y + 1, CELL - 2, CELL - 2, cell.depth > 1 ? "#f0d59a" : "#e0bd7c", 6); dot(c, x + 14, y + 16, 2, "#cfa766"); dot(c, x + 30, y + 28, 2, "#cfa766"); return; }
      box(c, x + 1, y + 1, CELL - 2, CELL - 2, "#c0935a", 6);
      if (relic) { box(c, x + 5, y + 5, CELL - 10, CELL - 10, relic.broken ? "#8a7f78" : RELICS[relic.kind].color, 10); if (relic.out) dot(c, x + CELL / 2, y + CELL / 2, 6, "#fff3cf"); else if (cell.worn) box(c, x + 12, y + 20, 20, 3, INK, 1); }
      else if (cell.near) text(c, String(cell.near), x + CELL / 2, y + CELL / 2 + 1, 19, ["#fff", "#fff3cf", "#ffe08a", "#ffc05a", "#ff9a4a"][Math.min(4, cell.near)]);
    });
    text(c, `Sitio ${this.site}`, 44, 20, 16, INK, "left"); bar(c, 330, 14, 136, 12, this.left / 75, "#c9803f"); text(c, this.shown > 0 ? this.note : `Faltan ${this.relics.filter((r) => !r.out && !r.broken).length} piezas`, 220, 20, 15); 
  }
}

type Float = { kind: "bag" | "bottle" | "net" | "can" | "turtle" | "seal" | "tangled"; x: number; y: number; v: number; phase: number; hits: number; gone: boolean };
const JUNK = new Set<Float["kind"]>(["bag", "bottle", "net", "can"]);
/** «Rescate en la marea»: la basura se saca, los animales se dejan pasar y a quien viene enredado se le ayuda. */
export class Tides extends Flat {
  points = true; readonly help = "Toca la basura. A los animales, déjalos nadar. Si alguien viene enredado, tres toques.";
  things: Float[] = []; left = 60; lives = 5; saved = 0; private gap = 0.4; private t = 0; private splash = { x: 0, y: 0, k: 0 };
  step(dt: number, i: FlatInput): Cue {
    this.t += dt; this.splash.k -= dt * 3; if ((this.left -= dt) <= 0) { this.over = true; this.ending = "¡Marea limpia!"; return "good"; }
    const pace = 1 + (60 - this.left) / 60;
    if ((this.gap -= dt) <= 0) {
      const roll = this.random(), kind = roll < 0.2 ? "bag" : roll < 0.38 ? "bottle" : roll < 0.52 ? "net" : roll < 0.64 ? "can" : roll < 0.76 ? "turtle" : roll < 0.87 ? "seal" : "tangled";
      this.things.push({ kind, x: 40 + this.random() * 400, y: -24, v: (34 + this.random() * 22) * pace, phase: this.random() * 6, hits: 0, gone: false }); this.gap = 1.05 / pace;
    }
    let cue: Cue = null;
    for (const o of this.things) { o.y += o.v * dt; o.x += Math.sin(this.t * 1.6 + o.phase) * 12 * dt;
      if (o.y > 236 && !o.gone) { o.gone = true; if (JUNK.has(o.kind) || o.kind === "tangled") { this.lives--; cue = "bad"; } else this.score += 1; } }
    if (i.tap) {
      const hit = this.things.filter((o) => !o.gone && near(i.px, i.py, o.x, o.y, 30)).sort((a, b) => b.y - a.y)[0];
      if (hit) { this.splash = { x: hit.x, y: hit.y, k: 1 };
        if (JUNK.has(hit.kind)) { hit.gone = true; this.score += 2; cue = "good"; }
        else if (hit.kind === "tangled") { hit.v *= 0.6; if (++hit.hits >= 3) { hit.kind = this.random() < 0.5 ? "turtle" : "seal"; hit.v = -70; this.saved++; this.score += 6; cue = "good"; } else cue = "tick"; }
        else if (hit.v > 0) { this.score = Math.max(0, this.score - 3); hit.v *= 1.8; cue = "bad"; } }
    }
    this.things = this.things.filter((o) => !o.gone && o.y > -60); if (this.lives <= 0) this.over = true; return cue;
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#3fa9c4", 0); box(c, 0, 90, W, 90, "#5fc6cd", 0); box(c, 0, 176, W, 80, "#8fdcd6", 0); box(c, 0, 244, W, 60, "#f0d9a4", 0);
    for (let k = 0; k < 14; k++) dot(c, k * 38, 244 + Math.sin(this.t * 1.3 + k) * 5, 24, "#ffffff", 0.24); for (let k = 0; k < 9; k++) box(c, ((k * 71 + this.t * 14) % 540) - 40, 30 + (k * 53) % 190, 34, 4, "rgba(255,255,255,.4)", 2);
    for (const o of this.things) { const { x, y } = o, tilt = Math.sin(this.t * 2 + o.phase) * 4;
      if (o.kind === "bag") { box(c, x - 15, y - 14 + tilt * 0.4, 30, 30, "#fff", 9); box(c, x - 11, y - 24, 6, 14, "#fff", 3); box(c, x + 5, y - 24, 6, 14, "#fff", 3); box(c, x - 8, y - 2, 16, 6, "#e2574a", 3); }
      else if (o.kind === "bottle") { box(c, x - 9, y - 16, 18, 36, "#bfe8c8", 7); box(c, x - 5, y - 25, 10, 11, "#4fae7a", 3); box(c, x - 9, y - 2, 18, 10, "#f2b53a", 1); }
      else if (o.kind === "can") { box(c, x - 11, y - 15, 22, 30, "#e2574a", 5); box(c, x - 11, y - 15, 22, 5, "#e4e8ea", 2); box(c, x - 11, y - 2, 22, 5, CREAM, 0); }
      else if (o.kind === "net") { c.strokeStyle = "#e8a04a"; c.lineWidth = 3; for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x - 20, y + k * 11); c.lineTo(x + 20, y + k * 11 + tilt); c.stroke(); c.beginPath(); c.moveTo(x + k * 13, y - 18); c.lineTo(x + k * 13 + tilt, y + 18); c.stroke(); } dot(c, x - 20, y - 11, 5, "#f2742e"); }
      else { const turtle = o.kind === "turtle" || (o.kind === "tangled" && o.phase > 3);
        if (turtle) { for (const s of [-1, 1]) { dot(c, x + s * 19, y - 9 + tilt, 8, "#b9d38a", 0.6); dot(c, x + s * 14, y + 14 - tilt, 6, "#b9d38a", 0.7); } dot(c, x, y - 21, 8, "#b9d38a"); dot(c, x, y, 19, "#6f9f5a"); for (const [dx, dy] of [[0, 0], [-9, -6], [9, -6], [0, 10]]) dot(c, x + dx, y + dy, 5, "#8fbf6a"); for (const s of [-1, 1]) dot(c, x + s * 3, y - 23, 1.6, INK); }
        else { dot(c, x, y, 17, "#8f7a6a", 1.25); dot(c, x, y - 20, 12, "#a08a78"); for (const s of [-1, 1]) { dot(c, x + s * 18, y + 2 + tilt * s, 7, "#8f7a6a", 0.6); dot(c, x + s * 4.5, y - 23, 2.4, INK); } dot(c, x, y - 17, 3, INK, 0.7); }
        if (o.kind === "tangled") { c.strokeStyle = "#f2742e"; c.lineWidth = 3; for (let k = o.hits; k < 3; k++) { c.beginPath(); c.ellipse(x, y - 8 + k * 9, 22, 7, 0.2, 0, Math.PI * 2); c.stroke(); } text(c, "!", x, y - 44, 24, "#fff"); } }
    }
    if (this.splash.k > 0) { c.strokeStyle = `rgba(255,255,255,${this.splash.k})`; c.lineWidth = 4; c.beginPath(); c.arc(this.splash.x, this.splash.y, 40 - this.splash.k * 24, 0, Math.PI * 2); c.stroke(); }
    text(c, "♥".repeat(Math.max(0, this.lives)), 16, 278, 18, "#e2574a", "left"); text(c, `Rescates: ${this.saved}`, 240, 278, 15); bar(c, 330, 272, 136, 12, this.left / 60, "#3f8fb5");
  }
}

const NET = 240, FLOOR = 250, HIGH = 92, R = 15, HEAD = 34;
/** «Vóley en la arena»: contra un cangrejo muy serio. Se salta, se cabecea y nadie se enoja. */
export class Volley extends Flat {
  readonly help = "Golpea en movimiento o saltando para pasar la pelota. Tres toques por lado, once puntos."; action = "Saltar";
  me = { x: 110, y: 0, vy: 0 }; rival = { x: 370, y: 0, vy: 0 }; ball = { x: 175, y: 70, vx: 0, vy: 0 }; points2: [number, number] = [0, 0]; left = 90; private touches = 0; private quiet = 0; /** ¿Hubo un golpe con ganas en esta jugada? */ private mine = false; private side = 0; private hold = 0.8; private aim = 0;
  private serve(side: 0 | 1) { this.ball = { x: side ? 370 : 40 + this.random() * 150, y: 70, vx: 0, vy: 0 }; this.hold = 0.9; this.side = side; this.touches = 0; this.mine = false; }
  private bump(p: { x: number; y: number; vy: number }, toward: number): boolean {
    const { ball } = this, [dx, dy] = [ball.x - p.x, ball.y - (FLOOR - 30 - p.y)], far = Math.hypot(dx, dy); if (far > R + HEAD) return false;
    const [nx, ny] = [dx / (far || 1), dy / (far || 1)]; ball.x = p.x + nx * (R + HEAD); ball.y = FLOOR - 30 - p.y + ny * (R + HEAD);
    ball.vx = nx * 190 + toward * 70; ball.vy = Math.min(-300, ny * 330 - p.vy * 0.25); return true;
  }
  step(dt: number, i: FlatInput): Cue {
    if ((this.left -= dt) <= 0 || Math.max(...this.points2) >= 11) { this.over = true; this.ending = this.points2[0] > this.points2[1] ? "¡Partido tuyo!" : "¡Buen partido!"; return "good"; }
    const { me, rival, ball } = this; let cue: Cue = null;
    me.x = Math.max(28, Math.min(NET - 34, me.x + i.x * 235 * dt)); if ((i.tap || i.y > 0.6) && me.y === 0) { me.vy = 330; cue = "tick"; }
    // Quien juega al otro lado calcula dónde caerá, con un poco de error.
    const skill = 150 + Math.min(60, this.points2[0] * 8); let want = 360; if (ball.vx > 0 || ball.x > NET) { const t = Math.max(0, (ball.vy + Math.sqrt(Math.max(0, ball.vy ** 2 + 2 * 520 * Math.max(0, 200 - ball.y)))) / 520); want = ball.x + ball.vx * t + 10 + this.aim; }
    rival.x = Math.max(NET + 34, Math.min(W - 28, rival.x + Math.max(-skill * dt, Math.min(skill * dt, want - rival.x)))); if (rival.y === 0 && Math.abs(ball.x - rival.x) < 34 && ball.y > 120 && ball.y < 170 && ball.x > NET) rival.vy = 270;
    for (const p of [me, rival]) if (p.y > 0 || p.vy > 0) { p.vy -= 900 * dt; p.y += p.vy * dt; if (p.y <= 0) { p.y = 0; p.vy = 0; } }
    if ((this.hold -= dt) > 0) return cue;
    ball.vy += 520 * dt; ball.x += ball.vx * dt; ball.y += ball.vy * dt; if (ball.x < R) { ball.x = R; ball.vx = Math.abs(ball.vx); } if (ball.x > W - R) { ball.x = W - R; ball.vx = -Math.abs(ball.vx); }
    if (Math.abs(ball.x - NET) < R + 3 && ball.y > FLOOR - HIGH - R) { if (ball.y < FLOOR - HIGH) ball.vy = -Math.abs(ball.vy) * 0.7; else { const side = ball.x < NET ? -1 : 1; ball.x = NET + side * (R + 3); ball.vx = side * Math.abs(ball.vx) * 0.7; } }
    if (this.quiet > 0) this.quiet -= dt;
    const side = ball.x > NET ? 1 : 0; if (side !== this.side) { if (side) this.score += 1; this.side = side; this.touches = 0; }
    // Tres toques por lado, como en el reglamento.
    // Con impulso, la pelota sale hacia el otro lado; de pie y sin moverse, solo rebota.
    const eager = me.y > 0 || Math.abs(i.x) > 0.2;
    if (this.bump(me, eager ? 1 : -0.4)) { this.mine ||= eager; if (this.quiet <= 0) { this.touches++; this.quiet = 0.25; } cue = "tick"; if (this.touches > 3) { this.points2[1]++; this.serve(1); return "bad"; } }
    if (this.bump(rival, -1)) { cue = "tick"; this.aim = (this.random() - 0.5) * 44; }
    if (ball.y > FLOOR - R) { const won = ball.x > NET; this.points2[won ? 0 : 1]++; if (won) this.score += this.mine ? 5 : 1; this.serve(won ? 0 : 1); return won ? "good" : "bad"; }
    return cue;
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#bfe8f2", 0); dot(c, 400, 50, 24, "#fff0b0"); box(c, 0, 150, W, 60, "#4fb8c9", 0); for (let k = 0; k < 8; k++) box(c, k * 66 + 12, 164 + (k % 3) * 12, 32, 4, "#a4e2e4", 2); box(c, 0, 204, W, 96, "#f0d9a4", 0); box(c, 0, FLOOR + 4, W, 50, "#e6ca8c", 0);
    box(c, NET - 4, FLOOR - HIGH, 8, HIGH + 6, "#b98254", 3); for (let k = 0; k < 4; k++) box(c, NET - 7, FLOOR - HIGH + k * 14, 14, 3, CREAM, 1);
    for (const p of [this.me, this.rival, { x: this.ball.x }]) dot(c, p.x, FLOOR + 8, 22, "rgba(120,90,50,.22)", 0.24);
    critter(c, this.me.x, FLOOR - 22 - this.me.y, 30, "#c3ae90", "#e8745a", "long", true);
    const { x, y } = this.rival, top = FLOOR - 22 - y; for (const s of [-1, 1]) { dot(c, x + s * 32, top - 20, 11, "#e2574a", 0.8); box(c, x + s * 32 - 3, top - 32, 6, 12, "#f0d9a4", 2); for (let k = 0; k < 3; k++) box(c, x + s * (16 + k * 7) - 2, top + 12, 5, 14 - k * 2, "#c9473a", 2); box(c, x + s * 10 - 2, top - 34, 5, 16, "#e2574a", 2); dot(c, x + s * 10, top - 36, 7, "#fff"); dot(c, x + s * 10 - 2, top - 36, 3, INK); } dot(c, x, top, 27, "#e2574a", 0.7); box(c, x - 8, top + 4, 16, 3, INK, 1);
    const { ball } = this; dot(c, ball.x, ball.y, R, "#fff8ea"); c.strokeStyle = "#f2b53a"; c.lineWidth = 3; c.beginPath(); c.ellipse(ball.x, ball.y, R, R * 0.4, ball.x * 0.03, 0, Math.PI * 2); c.stroke(); c.strokeStyle = "#4fb0c9"; c.beginPath(); c.ellipse(ball.x, ball.y, R * 0.4, R, ball.x * 0.03, 0, Math.PI * 2); c.stroke();
    text(c, `${this.points2[0]} · ${this.points2[1]}`, 240, 26, 26); bar(c, 330, 20, 136, 12, this.left / 90, "#f29a3a"); if (within(ball.x, ball.y, 0, -400, W, 392)) text(c, "▲", ball.x, 14, 14);
  }
}
