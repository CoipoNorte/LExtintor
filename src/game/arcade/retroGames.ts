/** Los tres juegos del computador, sin dibujo: rejilla de 20 × 15 y lógica por pasos. */
export const COLS = 20;
export const ROWS = 15;
export interface RetroInput { x: number; y: number; fire: boolean }
export interface Pixel { x: number; y: number; w: number; h: number; color: string }
export interface RetroGame { readonly name: string; readonly help: string; score: number; over: boolean; step: (dt: number, input: RetroInput) => string | null; draw: () => Pixel[] }
type Cell = [number, number];
const INK = { green: "#7dff9a", dim: "#2f8f52", amber: "#ffc65c", red: "#ff7a6b", white: "#eafff0", blue: "#7fd4ff" };

/** «Tren de zanahorias»: la culebra de toda la vida, con conejos en fila. */
export class SnakeGame implements RetroGame {
  readonly name = "Tren de zanahorias";
  readonly help = "Gira con la palanca. No te muerdas la cola.";
  score = 0; over = false;
  body: Cell[] = [[6, 7], [5, 7], [4, 7]];
  food: Cell = [13, 7];
  private dir: Cell = [1, 0];
  private want: Cell = [1, 0];
  private clock = 0;
  constructor(private random = Math.random) {}
  step(dt: number, input: RetroInput) {
    if (this.over) return null;
    const [dx, dy] = this.dir;
    if (Math.abs(input.x) > 0.5 && Math.abs(input.x) >= Math.abs(input.y) && !dx) this.want = [Math.sign(input.x), 0];
    else if (Math.abs(input.y) > 0.5 && !dy) this.want = [0, -Math.sign(input.y)];
    if ((this.clock += dt) < Math.max(0.085, 0.17 - this.body.length * 0.0028)) return null;
    this.clock = 0;
    this.dir = this.want;
    const head: Cell = [(this.body[0][0] + this.dir[0] + COLS) % COLS, (this.body[0][1] + this.dir[1] + ROWS) % ROWS];
    const ate = head[0] === this.food[0] && head[1] === this.food[1];
    if (this.body.slice(0, ate ? undefined : -1).some(([x, y]) => x === head[0] && y === head[1])) { this.over = true; return "crash"; }
    this.body.unshift(head);
    if (!ate) { this.body.pop(); return null; }
    this.score += 2;
    do this.food = [Math.floor(this.random() * COLS), Math.floor(this.random() * ROWS)]; while (this.body.some(([x, y]) => x === this.food[0] && y === this.food[1]));
    return "eat";
  }
  draw() {
    const [fx, fy] = this.food;
    return [
      { x: fx + 0.25, y: fy + 0.3, w: 0.5, h: 0.65, color: INK.amber }, { x: fx + 0.35, y: fy, w: 0.3, h: 0.3, color: INK.green },
      ...this.body.flatMap(([x, y], i) => [{ x: x + 0.06, y: y + 0.06, w: 0.88, h: 0.88, color: i ? (i % 2 ? INK.green : INK.dim) : INK.white }, ...(i ? [] : [{ x: x + 0.2, y: y - 0.35, w: 0.18, h: 0.45, color: INK.white }, { x: x + 0.62, y: y - 0.35, w: 0.18, h: 0.45, color: INK.white }])]),
    ];
  }
}

/** «Rompequesos»: paleta, bola y un muro de quesos. */
export class BrickGame implements RetroGame {
  readonly name = "Rompequesos";
  readonly help = "Mueve la paleta. Que no se caiga la bola.";
  score = 0; over = false;
  lives = 3;
  x = COLS / 2;
  ball = { x: COLS / 2, y: 11, vx: 5, vy: -8 };
  bricks = new Set<number>(Array.from({ length: 40 }, (_, i) => i));
  private wait = 0.8;
  step(dt: number, input: RetroInput) {
    if (this.over) return null;
    this.x = Math.max(2, Math.min(COLS - 2, this.x + input.x * 17 * dt));
    if ((this.wait -= dt) > 0) { this.ball.x = this.x; this.ball.y = 12.6; return null; }
    const { ball } = this;
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    if (ball.x < 0.3 || ball.x > COLS - 0.3) { ball.x = Math.max(0.3, Math.min(COLS - 0.3, ball.x)); ball.vx *= -1; return "tick"; }
    if (ball.y < 0.3) { ball.y = 0.3; ball.vy = Math.abs(ball.vy); return "tick"; }
    if (ball.vy > 0 && ball.y > 13.2 && ball.y < 14 && Math.abs(ball.x - this.x) < 2) { ball.vy = -Math.min(13, Math.abs(ball.vy) * 1.03); ball.vx = (ball.x - this.x) * 5; ball.y = 13.2; return "tick"; }
    if (ball.y > ROWS + 0.5) { this.lives--; this.wait = 0.8; ball.vy = -8; ball.vx = 4; if (this.lives <= 0) this.over = true; return "crash"; }
    const at = Math.floor((ball.y - 1.5) / 0.9) * 10 + Math.floor(ball.x / 2);
    if (ball.y > 1.5 && ball.y < 1.5 + 4 * 0.9 && this.bricks.delete(at)) {
      ball.vy *= -1; this.score++;
      if (!this.bricks.size) { this.bricks = new Set(Array.from({ length: 40 }, (_, i) => i)); this.score += 10; ball.y = 11; }
      return "eat";
    }
    return null;
  }
  draw() {
    const colors = [INK.amber, INK.red, INK.blue, INK.green];
    return [
      ...[...this.bricks].map((i) => ({ x: (i % 10) * 2 + 0.08, y: 1.5 + Math.floor(i / 10) * 0.9, w: 1.84, h: 0.75, color: colors[Math.floor(i / 10)] })),
      { x: this.x - 1.8, y: 13.4, w: 3.6, h: 0.5, color: INK.white }, { x: this.ball.x - 0.25, y: this.ball.y - 0.25, w: 0.5, h: 0.5, color: INK.white },
      ...Array.from({ length: this.lives }, (_, i) => ({ x: 0.3 + i * 0.7, y: 0.3, w: 0.45, h: 0.45, color: INK.red })),
    ];
  }
}

/** «Marcianos en llamas»: bajan en fila y se apagan a chorros. */
export class FlameGame implements RetroGame {
  readonly name = "Llamas del espacio";
  readonly help = "Muévete y dispara agua. Que no toquen el suelo.";
  score = 0; over = false;
  x = COLS / 2;
  flames: Array<{ x: number; y: number }> = [];
  shots: Array<{ x: number; y: number }> = [];
  private dir = 1;
  private wave = 0;
  private cool = 0;
  private beat = 0;
  constructor() { this.fill(); }
  private fill() { this.wave++; this.flames = Array.from({ length: 21 }, (_, i) => ({ x: 2 + (i % 7) * 2.1, y: 1.5 + Math.floor(i / 7) * 1.5 })); }
  step(dt: number, input: RetroInput) {
    if (this.over) return null;
    this.beat += dt;
    this.x = Math.max(0.8, Math.min(COLS - 0.8, this.x + input.x * 12 * dt));
    this.cool -= dt;
    let cue: string | null = null;
    if (input.fire && this.cool <= 0) { this.shots.push({ x: this.x, y: 12.8 }); this.cool = 0.32; cue = "tick"; }
    const pace = (1.1 + this.wave * 0.5 + (21 - this.flames.length) * 0.16) * dt;
    if (this.flames.some((f) => (this.dir > 0 ? f.x > COLS - 1 : f.x < 1))) { this.dir *= -1; for (const f of this.flames) f.y += 0.6; }
    for (const f of this.flames) f.x += this.dir * pace;
    this.shots = this.shots.filter((s) => {
      s.y -= 15 * dt;
      const hit = this.flames.findIndex((f) => Math.abs(f.x - s.x) < 0.75 && Math.abs(f.y - s.y) < 0.6);
      if (hit < 0) return s.y > 0;
      this.flames.splice(hit, 1); this.score++; cue = "eat";
      return false;
    });
    if (!this.flames.length) { this.score += 5; this.fill(); }
    if (this.flames.some((f) => f.y > 12.4)) { this.over = true; return "crash"; }
    return cue;
  }
  draw() {
    const lick = Math.sin(this.beat * 8) > 0 ? 0.12 : 0;
    return [
      ...this.flames.flatMap((f) => [{ x: f.x - 0.55, y: f.y - 0.2, w: 1.1, h: 0.75, color: INK.red }, { x: f.x - 0.3 + lick, y: f.y - 0.6, w: 0.5, h: 0.5, color: INK.amber }, { x: f.x - 0.3, y: f.y + 0.05, w: 0.18, h: 0.22, color: "#10261a" }, { x: f.x + 0.14, y: f.y + 0.05, w: 0.18, h: 0.22, color: "#10261a" }]),
      ...this.shots.map((s) => ({ x: s.x - 0.12, y: s.y - 0.35, w: 0.24, h: 0.7, color: INK.blue })),
      { x: this.x - 0.7, y: 13.2, w: 1.4, h: 0.8, color: INK.white }, { x: this.x - 0.16, y: 12.7, w: 0.32, h: 0.6, color: INK.amber }, { x: this.x - 0.8, y: 12.7, w: 0.35, h: 0.5, color: INK.white }, { x: this.x + 0.45, y: 12.7, w: 0.35, h: 0.5, color: INK.white },
      { x: 0, y: 14.4, w: COLS, h: 0.12, color: INK.dim },
    ];
  }
}
export const RETRO: ReadonlyArray<() => RetroGame> = [() => new SnakeGame(), () => new BrickGame(), () => new FlameGame()];
