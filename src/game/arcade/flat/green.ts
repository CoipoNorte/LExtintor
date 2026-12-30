import { box, cloud, critter, type Cue, dot, Flat, type FlatInput, H, lines, near, type Pen, text, W } from "./base";

/** Juegos de cuidar lo que se usa: reciclar, limpiar el agua y sacar redes del mar. */
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const hearts = (c: Pen, n: number, of: number, x: number, y: number, color: string) => { for (let k = 0; k < of; k++) dot(c, x + k * 15, y, 5, k < n ? color : "rgba(60,45,35,.2)"); };

/** Los colores de los contenedores en Chile. */
export const BINS = [
  { id: "papel", name: "Papel", color: "#3f78b8" }, { id: "plastico", name: "Plástico", color: "#e9b92e" }, { id: "vidrio", name: "Vidrio", color: "#4f9a56" }, { id: "metal", name: "Metal", color: "#9aa3aa" }, { id: "organico", name: "Orgánico", color: "#8f6038" },
] as const;
type Thing = { name: string; bin: number; tint: string; form: "sheet" | "box" | "bottle" | "jar" | "can" | "peel" | "core"; /** Con restos: se enjuaga antes. */ dirty?: boolean };
const WASTE: readonly Thing[] = [
  { name: "Diario viejo", bin: 0, tint: "#e9e2d0", form: "sheet" }, { name: "Caja de cartón", bin: 0, tint: "#c99a63", form: "box" }, { name: "Cuaderno usado", bin: 0, tint: "#7fa8d0", form: "sheet" },
  { name: "Botella plástica", bin: 1, tint: "#a9d8ea", form: "bottle" }, { name: "Bidón de yogur", bin: 1, tint: "#f3b8c8", form: "bottle", dirty: true }, { name: "Envase de champú", bin: 1, tint: "#b79ae0", form: "bottle", dirty: true },
  { name: "Frasco de mermelada", bin: 2, tint: "#d9707a", form: "jar", dirty: true }, { name: "Botella de vidrio", bin: 2, tint: "#6fb07a", form: "bottle" }, { name: "Frasco vacío", bin: 2, tint: "#cfe8e4", form: "jar" },
  { name: "Lata de bebida", bin: 3, tint: "#d9503f", form: "can" }, { name: "Tarro de atún", bin: 3, tint: "#b9c2c8", form: "can", dirty: true }, { name: "Lata de conserva", bin: 3, tint: "#c9b27a", form: "can" },
  { name: "Cáscara de plátano", bin: 4, tint: "#f0cf4f", form: "peel" }, { name: "Corazón de manzana", bin: 4, tint: "#e9dcae", form: "core" }, { name: "Hojas secas", bin: 4, tint: "#b9803f", form: "peel" },
];
export const BIN_X = [48, 144, 240, 336, 432] as const;
function thing(c: Pen, x: number, y: number, t: Thing, dirty: boolean, turn: number) {
  c.save(); c.translate(x, y); c.rotate(turn);
  if (t.form === "sheet") { box(c, -14, -17, 28, 34, t.tint, 3); for (let k = 0; k < 5; k++) box(c, -10, -12 + k * 6, k === 4 ? 11 : 20, 2, "rgba(70,60,50,.4)", 1); }
  else if (t.form === "box") { box(c, -18, -13, 36, 28, t.tint, 3); box(c, -18, -13, 36, 8, "#b5864f", 3); box(c, -3, -13, 6, 28, "#e8cf9a", 1); }
  else if (t.form === "bottle") { box(c, -4, -22, 8, 10, t.tint, 2); box(c, -5, -24, 10, 5, "#fff8e8", 2); box(c, -9, -14, 18, 34, t.tint, 7); box(c, -9, -4, 18, 10, "rgba(255,255,255,.6)", 1); box(c, -6, -11, 3, 26, "rgba(255,255,255,.55)", 2); }
  else if (t.form === "jar") { box(c, -13, -12, 26, 28, t.tint, 7); box(c, -14, -18, 28, 8, "#c9a24a", 3); box(c, -9, -7, 4, 18, "rgba(255,255,255,.55)", 2); }
  else if (t.form === "can") { box(c, -11, -16, 22, 32, t.tint, 4); dot(c, 0, -16, 11, "#e3e8ea", 0.32); dot(c, 0, 16, 11, "rgba(60,60,60,.25)", 0.28); box(c, -11, -4, 22, 9, "rgba(255,255,255,.4)", 0); }
  else if (t.form === "peel") { c.fillStyle = t.tint; for (const a of [-0.9, 0, 0.9]) { c.save(); c.rotate(a); c.beginPath(); c.ellipse(0, 9, 6, 17, 0, 0, 7); c.fill(); c.restore(); } dot(c, 0, -5, 5, "#8a6a34"); }
  else { box(c, -5, -13, 10, 26, t.tint, 4); dot(c, 0, -12, 11, "#d9503f", 0.5); dot(c, 0, 13, 11, "#d9503f", 0.5); box(c, -1, -22, 3, 8, "#7a5230", 1); }
  if (dirty) for (const [dx, dy, r] of [[-7, 3, 5], [6, -5, 4], [4, 10, 4.5]] as const) dot(c, dx, dy, r, "rgba(110,74,40,.85)");
  c.restore();
}
/** «Cinta verde»: cae de la tolva, se enjuaga si trae restos y va a su contenedor. */
export class Belt extends Flat {
  readonly help = "Llévalo a su contenedor. ¿Trae restos? Enjuágalo antes con el botón."; action = "Enjuagar";
  time = 62; lives = 4; streak = 0; x = 240; y = 40; item: Thing; dirty = false; turn = 0; note = ""; noteIn = 0; good = true; done = 0; spray = 0; pop: { x: number; t: number; ok: boolean }[] = [];
  constructor(random?: () => number) { super(random); this.item = this.pick(WASTE); this.drop(); }
  private drop() { const next = WASTE.filter((w) => w !== this.item); this.item = this.pick(next); this.dirty = !!this.item.dirty; this.x = 90 + this.random() * 300; this.y = 34; }
  get pace() { return 62 + Math.min(70, this.done * 2.6); }
  step(dt: number, i: FlatInput): Cue {
    this.time -= dt; this.noteIn -= dt; this.spray -= dt; this.turn = Math.sin(this.time * 2.4) * 0.16; let cue: Cue = null;
    this.pop = this.pop.filter((p) => (p.t -= dt) > 0);
    this.x = clamp(this.x + (Math.abs(i.x) > 0.15 ? i.x : 0) * 330 * dt, 24, W - 24);
    if (i.tap) { this.spray = 0.25; if (this.dirty) { this.dirty = false; cue = "tick"; } }
    this.y += this.pace * dt * (i.y < -0.5 ? 2.6 : 1);
    if (this.y >= 214) {
      const k = BIN_X.reduce((best, bx, n) => Math.abs(bx - this.x) < Math.abs(BIN_X[best] - this.x) ? n : best, 0), ok = k === this.item.bin;
      if (ok && !this.dirty) { this.streak++; this.done++; const more = 3 + Math.min(3, Math.floor(this.streak / 4)); this.score += more; this.note = `+${more}`; cue = "good"; }
      else if (ok) { this.score += 1; this.done++; this.streak = 0; this.note = "Con restos ensucia a los demás: enjuaga antes."; cue = "tick"; }
      else { this.lives--; this.streak = 0; this.note = `${this.item.name}: va en ${BINS[this.item.bin].name.toLowerCase()}.`; cue = "bad"; }
      this.good = ok; this.noteIn = 1.7; this.pop.push({ x: BIN_X[k], t: 0.4, ok }); this.drop();
    }
    if (this.time <= 0 || this.lives <= 0) { this.over = true; this.ending = this.lives > 0 ? "¡Turno cumplido! Todo eso vuelve a ser algo." : "La carga se mezcló demasiado."; }
    return cue;
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#dfe9d8", 0); for (let k = 0; k < 6; k++) box(c, k * 84 + 12, 40, 62, 74, "#cddcc6", 6); box(c, 0, 236, W, 64, "#b9a98a", 0);
    for (let k = 0; k < 12; k++) box(c, k * 42 - (this.time * 30) % 42, 236, 20, 6, "#a3926f", 1);
    box(c, 150, 0, 180, 22, "#7a8a86", 8); box(c, 170, 18, 140, 10, "#5f6f6b", 4);
    BINS.forEach((b, k) => {
      const hit = this.pop.find((p) => p.x === BIN_X[k]), up = hit ? Math.sin(hit.t * 7.8) * 7 : 0, x = BIN_X[k];
      box(c, x - 38, 232 - up, 76, 60, b.color, 8); box(c, x - 42, 225 - up, 84, 12, "rgba(0,0,0,.18)", 5); box(c, x - 42, 223 - up, 84, 11, b.color, 5); box(c, x - 31, 226 - up, 62, 5, "rgba(30,24,20,.45)", 2);
      text(c, b.name, x, 262 - up, 13, "#fff"); if (hit) dot(c, x, 214, 14 * (1 - hit.t), hit.ok ? "rgba(255,230,120,.6)" : "rgba(210,70,50,.5)");
    });
    c.setLineDash([4, 7]); c.strokeStyle = "rgba(70,60,50,.28)"; c.lineWidth = 2; c.beginPath(); c.moveTo(this.x, this.y + 24); c.lineTo(this.x, 216); c.stroke(); c.setLineDash([]);
    if (this.spray > 0) for (let k = 0; k < 9; k++) dot(c, this.x - 24 + (k * 13) % 50, this.y - 22 + ((k * 17 + this.time * 300) % 46), 3, "#8fd0ee", 1.5);
    // El nombre, en su etiqueta: suelto se perdía sobre la tolva.
    const name = this.dirty ? `${this.item.name}, con restos` : this.item.name, wide = name.length * 7.4 + 18, tagX = clamp(this.x, 80, W - 80), tagY = this.y < 62 ? this.y + 36 : this.y - 34;
    thing(c, this.x, this.y, this.item, this.dirty, this.turn); box(c, tagX - wide / 2, tagY - 10, wide, 20, "rgba(255,249,236,.94)", 8); text(c, name, tagX, tagY, 13);
    hearts(c, this.lives, 4, 16, 16, "#5f9a4a"); text(c, `${Math.ceil(Math.max(0, this.time))} s`, W - 30, 16, 15); if (this.streak > 3) text(c, `Racha ${this.streak}`, W - 46, 36, 12, "#4f8a3a");
    if (this.noteIn > 0) lines(c, this.note, 240, 146, 340, 17, this.good ? "#3f7a34" : "#b8402e");
  }
}

/** Las etapas de una planta de agua potable, en su orden. */
export const STAGES = [
  { name: "Rejas", dirt: "hojas", color: "#7aa04c" }, { name: "Decantador", dirt: "barro", color: "#a5703f" }, { name: "Filtro", dirt: "arenilla", color: "#d9b45f" }, { name: "Cloro", dirt: "microbios", color: "#b05fb8" },
] as const;
export const STAGE_X = [96, 192, 288, 384] as const;
interface Lot { x: number; dirt: boolean[]; seed: number }
/** «Gota a gota»: el agua del río pasa por cuatro etapas y llega limpia a la llave. */
export class Drops extends Flat {
  readonly help = "Muévete entre etapas y acciónala cuando pase la gota que la necesita."; action = "Accionar";
  time = 64; lives = 4; at = 0; held = 0; next = 0.4; lots: Lot[] = []; cool = 0; pulse = [0, 0, 0, 0]; clean = 0; note = ""; noteIn = 0; t = 0;
  get rest() { return clamp(this.cool / 0.28, 0, 1); }
  get pace() { return 40 + Math.min(34, this.clean * 1.5); }
  step(dt: number, i: FlatInput): Cue {
    this.t += dt; this.time -= dt; this.cool -= dt; this.noteIn -= dt; this.held -= dt; this.pulse = this.pulse.map((p) => Math.max(0, p - dt * 2.6)); let cue: Cue = null;
    const way = Math.abs(i.x) > 0.4 ? Math.sign(i.x) : 0;
    if (!way) this.held = 0; else if (this.held <= 0) { this.at = clamp(this.at + way, 0, 3); this.held = 0.2; cue = "tick"; }
    if ((this.next -= dt) <= 0) {
      const dirt = [0, 1, 2, 3].map(() => this.random() < 0.36); if (!dirt.includes(true)) dirt[Math.floor(this.random() * 4)] = true;
      this.lots.push({ x: 6, dirt, seed: this.random() * 9 }); this.next = Math.max(1.35, 2.7 - this.clean * 0.05);
    }
    if (i.tap && this.cool <= 0) {
      this.cool = 0.28; this.pulse[this.at] = 1;
      const lot = this.lots.find((l) => Math.abs(l.x - STAGE_X[this.at]) < 34 && l.dirt[this.at]);
      if (lot) { lot.dirt[this.at] = false; this.score += 1; cue = "good"; }
    }
    for (const l of this.lots) l.x += this.pace * dt;
    for (const l of this.lots.filter((o) => o.x > 446)) {
      const left = l.dirt.indexOf(true);
      if (left < 0) { this.clean++; this.score += 3; this.note = "¡Agua limpia!"; cue = "good"; } else { this.lives--; this.note = `Llegó con ${STAGES[left].dirt}: faltó ${STAGES[left].name.toLowerCase()}.`; cue = "bad"; }
      this.noteIn = 1.5;
    }
    this.lots = this.lots.filter((o) => o.x <= 446);
    if (this.time <= 0 || this.lives <= 0) { this.over = true; this.ending = this.lives > 0 ? `${this.clean} litros buenos para el barrio.` : "Se detuvo la planta: el agua no estaba lista."; }
    return cue;
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#d3ebf2", 0); cloud(c, 90, 40, 30); cloud(c, 380, 30, 24); box(c, 0, 226, W, 74, "#9cba78", 0); box(c, 0, 226, W, 6, "#b4cf8e", 0);
    // El tubo, con su agua corriendo.
    box(c, 0, 132, W, 56, "#8f9ba3", 12); box(c, 0, 138, W, 44, "#5fb2d6", 6); for (let k = 0; k < 9; k++) box(c, ((k * 61 + this.t * this.pace) % (W + 60)) - 50, 146 + (k % 3) * 12, 34, 3, "rgba(255,255,255,.45)", 2);
    STAGES.forEach((s, k) => {
      const x = STAGE_X[k], on = k === this.at, p = this.pulse[k];
      box(c, x - 36, 66 - (on ? 5 : 0), 72, 62, on ? "#fff6dc" : "#e6e2d6", 10); box(c, x - 36, 66 - (on ? 5 : 0), 72, 17, s.color, 8); text(c, s.name, x, 75 - (on ? 5 : 0), 11.5, "#fff");
      dirt(c, x, 105 - (on ? 5 : 0), k, 1.25, this.t); box(c, x - 4, 122, 8, 18, "#6f7b83", 2);
      c.globalAlpha = 0.24 + p * 0.5; box(c, x - 30, 138, 60, 44, p > 0 ? s.color : "#ffffff", 6); c.globalAlpha = 1;
      if (on) { c.fillStyle = "#e8743b"; c.beginPath(); c.moveTo(x - 9, 48); c.lineTo(x + 9, 48); c.lineTo(x, 58 + Math.sin(this.t * 6) * 2); c.fill(); }
    });
    for (const l of this.lots) { const left = l.dirt.filter(Boolean).length; dot(c, l.x, 162, 19, left ? "#8fb7a4" : "#bfeaf8", 1.05); c.fillStyle = left ? "#8fb7a4" : "#bfeaf8"; c.beginPath(); c.moveTo(l.x - 14, 151); c.lineTo(l.x, 130); c.lineTo(l.x + 14, 151); c.fill(); dot(c, l.x - 7, 157, 4, "rgba(255,255,255,.75)", 1.6); let n = 0; l.dirt.forEach((d, k) => { if (d) { dirt(c, l.x + (n % 2 ? 7 : -6), 158 + Math.floor(n / 2) * 11, k, 0.62, this.t + l.seed); n++; } }); }
    box(c, 446, 120, 34, 78, "#c9d3d8", 8); critter(c, 440, 236, 26, "#a9784f", "#3f8fb8", "round"); critter(c, 40, 238, 24, "#c3ae90", "#e8743b", "long", true);
    hearts(c, this.lives, 4, 16, 16, "#3f8fb8"); text(c, `${Math.ceil(Math.max(0, this.time))} s`, W - 28, 16, 15); if (this.noteIn > 0) text(c, this.note, 240, 210, 15, "#2f5a70");
  }
}
function dirt(c: Pen, x: number, y: number, k: number, s: number, t: number) {
  if (k === 0) for (const [dx, dy, a] of [[-6, 0, 0.6], [6, 3, -0.5], [0, -6, 1.6]] as const) { c.save(); c.translate(x + dx * s, y + dy * s); c.rotate(a); c.fillStyle = "#5f8a34"; c.beginPath(); c.ellipse(0, 0, 8 * s, 3.6 * s, 0, 0, 7); c.fill(); c.restore(); }
  else if (k === 1) for (const [dx, dy, r] of [[-5, 1, 6], [5, 2, 5], [0, -4, 5]] as const) dot(c, x + dx * s, y + dy * s, r * s, "#855530", 0.8);
  else if (k === 2) for (let n = 0; n < 8; n++) dot(c, x + Math.cos(n * 2.4) * (3 + n) * s, y + Math.sin(n * 2.4) * (2 + n * 0.8) * s, 2 * s, n % 2 ? "#c99a3f" : "#e6c877");
  else for (const [dx, dy] of [[-5, -2], [6, 3]] as const) { const q = Math.sin(t * 5 + dx) * s; for (let n = 0; n < 6; n++) dot(c, x + dx * s + Math.cos(n) * 6.5 * s + q, y + dy * s + Math.sin(n) * 6.5 * s, 1.6 * s, "#7a3a86"); dot(c, x + dx * s + q, y + dy * s, 5.4 * s, "#b05fb8"); dot(c, x + (dx - 2) * s + q, y + (dy - 1) * s, 1.3 * s, "#fff"); dot(c, x + (dx + 2) * s + q, y + (dy - 1) * s, 1.3 * s, "#fff"); }
}

type Catch = "net" | "tire" | "bottle" | "bag" | "seal" | "turtle" | "fish";
const HAUL: Record<Catch, { name: string; gain: number; pull: number; r: number; alive?: boolean }> = {
  net: { name: "Red fantasma", gain: 9, pull: 62, r: 25 }, tire: { name: "Neumático", gain: 6, pull: 84, r: 17 }, bottle: { name: "Botella", gain: 2, pull: 190, r: 11 }, bag: { name: "Bolsa", gain: 3, pull: 160, r: 13 },
  seal: { name: "Lobo marino", gain: -5, pull: 200, r: 21, alive: true }, turtle: { name: "Tortuga", gain: -5, pull: 200, r: 18, alive: true }, fish: { name: "Pejerrey", gain: -3, pull: 200, r: 11, alive: true },
};
interface Sunk { kind: Catch; x: number; y: number; v: number; seed: number }
/** «Redes fantasma»: el gancho va y viene; se suelta a tiempo y sube lo que el mar no pidió. */
export class Nets extends Flat {
  readonly help = "Suelta el gancho cuando apunte a la basura. A los animales, ni tocarlos."; action = "Soltar";
  time = 66; t = 0; angle = 0; long = 26; state: "swing" | "down" | "up" = "swing"; hold: Sunk | null = null; things: Sunk[] = []; note = ""; noteIn = 0; good = true; loads = 0;
  constructor(random?: () => number) { super(random); this.fill(); }
  private fill() {
    const plan: Catch[] = ["net", "net", "tire", "tire", "bottle", "bottle", "bag", "bag", "fish", "seal", "turtle"], live = this.things.filter((s) => HAUL[s.kind].alive);
    for (const kind of plan) {
      if (HAUL[kind].alive && live.some((l) => l.kind === kind)) continue;
      const deep = kind === "net" || kind === "tire", alive = HAUL[kind].alive; let x = 0, y = 0;
      for (let n = 0; n < 30; n++) { x = 36 + this.random() * 408; y = deep ? 208 + this.random() * 56 : 134 + this.random() * 116; if (!this.things.some((o) => near(x, y, o.x, o.y, HAUL[kind].r + HAUL[o.kind].r + 4))) break; }
      this.things.push({ kind, x, y, v: alive ? (this.random() < 0.5 ? -1 : 1) * (22 + this.random() * 20) : 0, seed: this.random() * 9 });
    }
  }
  get tip() { return { x: 240 + Math.sin(this.angle) * this.long, y: 66 + Math.cos(this.angle) * this.long }; }
  step(dt: number, i: FlatInput): Cue {
    this.t += dt; this.time -= dt; this.noteIn -= dt; let cue: Cue = null;
    for (const s of this.things) if (s.v && s !== this.hold) { s.x += s.v * dt; if (s.x < 24 && s.v < 0 || s.x > W - 24 && s.v > 0) s.v *= -1; }
    if (this.state === "swing") { this.angle = Math.sin(this.t * 1.5) * 1.18; this.long = 26; if (i.tap && this.t > 0.3) { this.state = "down"; cue = "tick"; } }
    else if (this.state === "down") {
      this.long += 235 * dt; const { x, y } = this.tip;
      const hit = this.things.find((s) => near(x, y, s.x, s.y, HAUL[s.kind].r + 5));
      if (hit) { this.hold = hit; this.state = "up"; const h = HAUL[hit.kind]; if (h.alive) { this.score = Math.max(0, this.score + h.gain); this.note = `¡${h.name}! Se suelta con cuidado.`; this.good = false; this.noteIn = 1.6; this.hold = null; hit.v = (hit.x < 240 ? -1 : 1) * 70; cue = "bad"; } else cue = "tick"; }
      else if (x < 6 || x > W - 6 || y > 282) this.state = "up";
    } else {
      this.long -= (this.hold ? HAUL[this.hold.kind].pull : 260) * dt; if (this.hold) Object.assign(this.hold, this.tip);
      if (this.long <= 26) { this.state = "swing"; if (this.hold) { const h = HAUL[this.hold.kind]; this.score += h.gain; this.loads++; this.note = `${h.name}: +${h.gain}`; this.good = true; this.noteIn = 1.3; this.things = this.things.filter((s) => s !== this.hold); this.hold = null; cue = "good"; if (this.things.filter((s) => !HAUL[s.kind].alive).length < 2) this.fill(); } }
    }
    if (this.time <= 0) { this.over = true; this.ending = `${this.loads} bultos fuera del mar.`; }
    return cue;
  }
  draw(c: Pen) {
    const { t } = this; box(c, 0, 0, W, 72, "#cfeaf4", 0); cloud(c, 80, 26, 24); cloud(c, 400, 20, 20);
    const sea = c.createLinearGradient(0, 70, 0, H); sea.addColorStop(0, "#6cc3dc"); sea.addColorStop(1, "#1f6386"); c.fillStyle = sea; c.fillRect(0, 70, W, H - 70);
    c.globalAlpha = 0.1; c.fillStyle = "#fff"; for (let k = 0; k < 5; k++) { const x = 60 + k * 100 + Math.sin(t * 0.4 + k) * 14; c.beginPath(); c.moveTo(x, 70); c.lineTo(x + 26, 70); c.lineTo(x + 64, H); c.lineTo(x + 4, H); c.fill(); } c.globalAlpha = 1;
    box(c, 0, 276, W, 24, "#cdb688", 0); for (let k = 0; k < 14; k++) { const x = 14 + k * 36; c.strokeStyle = k % 2 ? "#8a6a2f" : "#6f7f36"; c.lineWidth = 5; c.lineCap = "round"; c.beginPath(); c.moveTo(x, 282); c.quadraticCurveTo(x + Math.sin(t + k) * 12, 262, x + Math.sin(t * 1.2 + k) * 9, 246 - (k % 3) * 8); c.stroke(); }
    for (const s of this.things) sunk(c, s, t);
    // Bote de la caleta y su gancho.
    const { x, y } = this.tip, bob = Math.sin(t * 1.8) * 2; c.strokeStyle = "#5b4632"; c.lineWidth = 2.5; c.beginPath(); c.moveTo(240, 62 + bob); c.lineTo(x, y); c.stroke(); c.lineWidth = 4; c.strokeStyle = "#59636a"; c.beginPath(); c.arc(x, y + 5, 7, -0.2, Math.PI + 0.5); c.stroke();
    critter(c, 212, 34 + bob, 20, "#a9784f", "#e8a53a", "round"); critter(c, 266, 34 + bob, 19, "#c3ae90", "#3f8fb8", "long", true);
    c.fillStyle = "#d9503f"; c.beginPath(); c.moveTo(168, 50 + bob); c.lineTo(312, 50 + bob); c.lineTo(292, 74 + bob); c.lineTo(188, 74 + bob); c.fill(); box(c, 166, 47 + bob, 148, 7, "#f7e3b0", 3); box(c, 184, 62 + bob, 112, 4, "#fff6e0", 2);
    for (let k = 0; k < 13; k++) dot(c, k * 42 + Math.sin(t * 1.5 + k) * 5, 73, 22, "rgba(255,255,255,.32)", 0.16);
    text(c, `${Math.ceil(Math.max(0, this.time))} s`, W - 28, 16, 15); if (this.noteIn > 0) text(c, this.note, 240, 104, 16, this.good ? "#fff" : "#ffd9a0");
  }
}
function sunk(c: Pen, s: Sunk, t: number) {
  const { x, kind, seed } = s, y = s.y + Math.sin(t * 1.4 + seed) * 2, way = s.v < 0 ? -1 : 1;
  if (kind === "net") { dot(c, x, y, 25, "rgba(220,235,225,.18)", 0.8); c.strokeStyle = "#d9e6cf"; c.lineWidth = 1.7; for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(x + k * 7 - 9, y - 17); c.quadraticCurveTo(x + k * 7, y, x + k * 7 + 8, y + 17); c.stroke(); c.beginPath(); c.moveTo(x + k * 7 + 9, y - 17); c.quadraticCurveTo(x + k * 7, y, x + k * 7 - 8, y + 17); c.stroke(); } for (const k of [-1, 0, 1]) dot(c, x + k * 17, y - 17, 5, "#e8743b"); }
  else if (kind === "tire") { dot(c, x, y, 17, "#2f2c2e"); dot(c, x, y, 8, "#2b7391"); c.strokeStyle = "#55514f"; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 13, 0, 7); c.stroke(); }
  else if (kind === "bottle") { c.save(); c.translate(x, y); c.rotate(0.7 + Math.sin(t + seed) * 0.2); box(c, -5, -10, 10, 21, "rgba(200,240,250,.85)", 4); box(c, -3, -15, 6, 6, "#d9503f", 2); box(c, -5, -3, 10, 6, "#5fa3cf", 0); c.restore(); }
  else if (kind === "bag") { c.fillStyle = "rgba(255,255,255,.8)"; c.beginPath(); c.moveTo(x - 8, y - 11); c.quadraticCurveTo(x - 17, y + 13, x, y + 12); c.quadraticCurveTo(x + 17, y + 13, x + 8, y - 11); c.fill(); c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y - 11, 6, Math.PI, 0); c.stroke(); }
  else { c.save(); c.translate(x, y); c.scale(way, 1);
    if (kind === "seal") { dot(c, -4, 0, 19, "#6b5240", 0.52); dot(c, 14, -5, 9, "#7a5f4a"); c.fillStyle = "#5b4535"; c.beginPath(); c.moveTo(-20, 0); c.lineTo(-33, -8 + Math.sin(t * 6) * 4); c.lineTo(-31, 7 + Math.sin(t * 6) * 4); c.fill(); dot(c, 17, -7, 1.7, "#201813"); dot(c, 22, -3, 2.2, "#201813"); c.beginPath(); c.moveTo(2, 6); c.lineTo(-8, 18); c.lineTo(10, 9); c.fillStyle = "#5b4535"; c.fill(); }
    else if (kind === "turtle") { for (const [dx, dy] of [[9, 11], [-9, 10]] as const) dot(c, dx, dy + Math.sin(t * 4 + dx) * 3, 7, "#8fae6a", 0.55); dot(c, 18, -1, 6, "#9dbb78"); dot(c, 0, 0, 16, "#5f7f45", 0.72); for (const [dx, dy] of [[-6, -3], [5, -3], [0, 4]] as const) dot(c, dx, dy, 4, "#7fa05a", 0.8); dot(c, 20, -3, 1.5, "#201813"); }
    else { dot(c, 0, 0, 12, "#cfdde2", 0.42); c.fillStyle = "#a9bfc8"; c.beginPath(); c.moveTo(-10, 0); c.lineTo(-19, -6); c.lineTo(-19, 6); c.fill(); box(c, -8, -1.5, 16, 2.4, "#6fa3b8", 1); dot(c, 7, -1, 1.5, "#201813"); }
    c.restore(); }
}
