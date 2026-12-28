import { good } from "./goods";
import { arm, bar, box, CREAM, critter, type Cue, dot, flame, Flat, type FlatInput, H, INK, near, type Pen, pine, text, W, within } from "./base";

/** Ritmo: levantar, nadar o comer cuando toca. */
export class Beat extends Flat {
  readonly help: string;
  mark = 0; dir = 1; zone = 0.6; reps = 0; miss = 0; rival = 0; left = 60; combo = 0; private t = 0; private pose = 0;
  constructor(readonly mode: "gym" | "swim" | "dogs", random?: () => number) {
    super(random); this.action = { gym: "¡Arriba!", swim: "Brazada", dogs: "Morder" }[mode];
    this.help = { gym: "Pulsa con la marca en verde. Espalda recta.", swim: "Una brazada en cada zona azul. Respira.", dogs: "Muerde en la zona dorada. Sin atragantarse." }[mode];
  }
  get goal() { return this.mode === "gym" ? 25 : 30; }
  step(dt: number, i: FlatInput): Cue {
    this.t += dt; this.pose = Math.max(0, this.pose - dt * 3); this.left -= dt; this.rival += dt * (this.mode === "swim" ? 0.62 : 0.55);
    this.mark += this.dir * dt * (0.75 + Math.min(0.75, this.reps * 0.035)); if (this.mark > 1 || this.mark < 0) { this.dir *= -1; this.mark = Math.max(0, Math.min(1, this.mark)); }
    if (this.left <= 0 || this.reps >= this.goal) { if (this.reps >= this.goal) this.score += Math.round(Math.max(0, this.left)); if (this.reps > this.rival) this.score += 15; this.over = true; return "good"; }
    if (!i.tap) return null;
    const off = Math.abs(this.mark - this.zone); const ok = off < 0.11;
    if (ok) { this.reps++; this.combo++; this.pose = 1; this.score += off < 0.04 ? 3 : 2; this.zone = 0.15 + this.random() * 0.7; return "good"; }
    this.combo = 0; this.miss++; this.score = Math.max(0, this.score - 1); return "bad";
  }
  draw(c: Pen) {
    const { mode, pose } = this;
    if (mode === "swim") {
      box(c, 0, 0, W, H, "#e8dcc4", 0); box(c, 0, 50, W, 170, "#6fc3d9", 0); for (const y of [106, 163]) for (let k = 0; k < 24; k++) dot(c, k * 20 + 10, y, 5, k % 2 ? "#e0402f" : CREAM);
      for (const [y, k, fur] of [[80, this.rival / this.goal, "#a9aeb9"], [136, this.reps / this.goal, "#c3ae90"], [192, this.rival / this.goal * 0.92, "#8d7a68"]] as const) { const x = 92 + Math.min(1, k) * 356; const mine = y === 136, cap = mine ? "#e0402f" : "#4f7fae", beat = mine ? pose : (this.rival * 1.4) % 1;
        // Estela, cuerpo tendido, patada y brazada por encima del agua.
        for (const [dx, r] of [[-74, 9], [-60, 13], [-88, 6]]) dot(c, x + dx, y + 6 + Math.sin(this.t * 7 + dx) * 2, r, "#c4edf5", 0.45);
        dot(c, x - 28, y + 5, 30, "#a6e0ec", 0.42); for (const s of [-1, 1]) dot(c, x - 52, y + 4 + s * Math.sin(this.t * 14) * 4, 7, fur, 0.55); dot(c, x - 26, y + 2, 25, mine ? "#2f5066" : "#6a5f78", 0.36);
        const a = 2.6 - beat * 3.4; arm(c, x - 12, y - 1, x - 12 + Math.cos(a) * 25, y - 3 - Math.sin(a) * 21, 8, fur, fur);
        for (const k of [-1, 1]) dot(c, x + k * 8, y - 12, 5, fur, 1.3); dot(c, x, y - 2, 14, fur, 0.92); c.fillStyle = cap; c.beginPath(); c.arc(x, y - 5, 14, Math.PI, 0); c.fill(); dot(c, x + 7, y + 3, 7, CREAM, 0.7); dot(c, x + 11, y + 1, 2.4, "#7a4a3a"); box(c, x - 4, y - 5, 17, 6, "#33404e", 3); dot(c, x + 8, y - 2, 2, "#a6e0ec"); dot(c, x - 6, y + 12, 26, "rgba(111,195,217,.75)", 0.28); }
    } else {
      box(c, 0, 0, W, H, mode === "gym" ? "#cfdfe6" : "#f6e2b0", 0); box(c, 0, 176, W, 124, mode === "gym" ? "#8fa3ad" : "#d9a066", 0);
      critter(c, 170, 146, 50, "#c3ae90", "#2f5066"); critter(c, 340, 146, 50, "#a98d6c", "#b83a30", "round");
      if (mode === "gym") for (const [x, up] of [[170, pose], [340, (this.rival % 1)]] as const) { const y = 158 - up * 88, [cloth, fur] = x === 170 ? ["#2f5066", "#c3ae90"] : ["#b83a30", "#a98d6c"]; box(c, x - 62, y, 124, 7, "#6a6f78", 3); for (const s of [-1, 1]) { box(c, x + s * 56 - 9, y - 18, 18, 42, "#e0402f", 5); box(c, x + s * 68 - 5, y - 11, 10, 28, "#b52f22", 4); arm(c, x + s * 20, 158, x + s * 33, y + 4, 11, cloth, fur); } }
      else for (const [x, eaten] of [[170, this.reps], [340, this.rival]] as const) { const part = 1 - eaten % 1; for (let k = 0; k < Math.min(7, Math.floor(eaten / 3)); k++) { dot(c, x + 78, 208 - k * 6, 24, "#d8c8a8", 0.24); dot(c, x + 78, 206 - k * 6, 24, CREAM, 0.24); } box(c, x - 36, 174, 72, 18, "#e0a455", 9); box(c, x - 40, 168, 80, 9, "#c25a3c", 4); box(c, x - 36, 160, 72 * Math.max(0.4, part), 7, "#d9402f", 3); box(c, x - 34, 154, 68 * Math.max(0.4, part), 7, "#8bb060", 3); box(c, x - 32, 148, 60 * Math.max(0.4, part), 6, CREAM, 3); for (const s of [-1, 1]) arm(c, x + s * 22, 164, x + s * 38, 182, 11, x === 170 ? "#2f5066" : "#b83a30", x === 170 ? "#c3ae90" : "#a98d6c"); }
      text(c, "Tú", 170, 232, 15); text(c, "Rival", 340, 232, 15);
    }
    box(c, 60, 252, 360, 26, CREAM, 13); box(c, 60 + (this.zone - 0.11) * 360, 252, 79, 26, { gym: "#8fc46a", swim: "#5fa3cf", dogs: "#f2c14e" }[mode], 10); box(c, 57 + this.mark * 360, 246, 7, 38, INK, 3);
    text(c, `${this.reps} de ${this.goal}`, 240, 24, 20); if (this.combo > 2) text(c, `¡${this.combo} seguidas!`, 430, 24, 13, "#d9574a"); bar(c, 20, 18, 90, 10, this.left / 60, "#e8745a");
  }
}

export type Counter = "cafe" | "burger" | "sushi" | "bento";
interface Food { name: string; color: string; tall: number }
const food = (name: string, color: string, tall = 12): Food => ({ name, color, tall });
const COUNTERS: Record<Counter, { back: string; desk: string; help: string; base: Food; foods: Food[]; serve: string }> = {
  cafe: { back: "#ead2b4", desk: "#9a6b45", help: "Mira el pedido y sirve en el mismo orden.", base: food("Taza", CREAM), serve: "Servir", foods: [food("Café", "#5a3a28"), food("Leche", "#fbf3e2"), food("Cacao", "#8a5a3c", 7), food("Crema", "#ffe9d0", 15), food("Canela", "#c98a4e", 6), food("Miel", "#efb440", 8)] },
  burger: { back: "#f7e3b0", desk: "#d9574a", help: "Arma cada hamburguesa como la pide el cliente.", base: food("Pan", "#d99a4e"), serve: "Entregar", foods: [food("Carne", "#7a4a30", 14), food("Queso", "#f7cf5b", 7), food("Lechuga", "#7fb84c", 9), food("Tomate", "#dc4430", 9), food("Palta", "#a9c46a", 9), food("Cebolla", "#e9d6ea", 7)] },
  sushi: { back: "#e4d9ce", desk: "#7a5638", help: "Pon los rellenos del rollo en su orden.", base: food("Alga", "#2f4a3a"), serve: "Enrollar", foods: [food("Arroz", "#fffaf0", 14), food("Salmón", "#f0906a", 11), food("Palta", "#a9c46a", 11), food("Pepino", "#6fae5c", 9), food("Camarón", "#f4b49a", 11), food("Sésamo", "#d9c49a", 6)] },
  bento: { back: "#f3d9df", desk: "#5f6f9a", help: "Llena la cajita: color, fruta y verdura.", base: food("Caja", "#b83a30"), serve: "Cerrar", foods: [food("Arroz", "#fffaf0", 14), food("Huevo", "#f7cf5b", 12), food("Brócoli", "#5f9a4c", 13), food("Pollo", "#c98a4e", 13), food("Frutilla", "#e8536a", 11), food("Zanahoria", "#ef8a33", 10)] },
};
/** Atender un mostrador: cada pedido se arma pieza a pieza. */
export class Serve extends Flat {
  points = true; readonly help: string; left = 75; served = 0; order: number[] = []; made: number[] = []; patience = 1; private who = 0; private glad = 0;
  constructor(readonly kind: Counter, random?: () => number) { super(random); this.help = COUNTERS[kind].help; this.ask(); }
  private ask() { const n = Math.min(5, 2 + Math.floor(this.served / 3)); this.order = Array.from({ length: n }, () => Math.floor(this.random() * 6)); this.made = []; this.patience = 1; this.who = Math.floor(this.random() * 6); }
  step(dt: number, i: FlatInput): Cue {
    this.glad -= dt; if ((this.left -= dt) <= 0) { this.over = true; return "good"; }
    this.patience -= dt / (9 + this.order.length * 2.4 - Math.min(5, this.served * 0.25)); if (this.patience <= 0) { this.score = Math.max(0, this.score - 2); this.ask(); return "bad"; }
    if (!i.tap) return null;
    const k = COUNTERS[this.kind].foods.findIndex((_, n) => within(i.px, i.py, 14 + n * 76, 236, 72, 56)); if (k < 0) return null;
    if (this.order[this.made.length] !== k) { this.made = []; this.patience -= 0.12; return "bad"; }
    this.made.push(k); if (this.made.length < this.order.length) return "tick";
    this.score += this.order.length + Math.round(this.patience * 3); this.served++; this.glad = 0.8; this.ask(); return "good";
  }
  draw(c: Pen) {
    const k = COUNTERS[this.kind]; box(c, 0, 0, W, H, k.back, 0); box(c, 0, 176, W, 124, k.desk, 0); box(c, 0, 172, W, 10, CREAM, 0);
    critter(c, 92, 128, 48, ["#c3ae90", "#a9aeb9", "#c2703a", "#8d7a68", "#fbf7ef", "#b98a55"][this.who], ["#3fae8c", "#8a5f9a", "#e8973a", "#5f7f9c", "#d9574a", "#5fb0c9"][this.who], (["long", "round", "point"] as const)[this.who % 3]);
    if (this.glad > 0) text(c, "¡Rico!", 92, 52, 19, "#d9574a");
    const top = 146 - this.order.length * 25; c.fillStyle = CREAM; c.beginPath(); c.moveTo(140, 118); c.lineTo(162, 106); c.lineTo(162, 128); c.fill(); box(c, 158, top, 132, 166 - top, CREAM, 14); this.order.forEach((f, n) => { const y = 146 - n * 25; if (n === this.made.length) box(c, 163, y - 12, 122, 24, "#f8e3ae", 9); good(c, k.foods[f].name, 180, y, 11); text(c, k.foods[f].name, 198, y, 13, n < this.made.length ? "#a08a70" : INK, "left"); if (n < this.made.length) text(c, "✓", 277, y, 15, "#6fae5c"); }); bar(c, 158, top - 14, 132, 9, this.patience, this.patience < 0.3 ? "#e0402f" : "#8fc46a");
    // Lo que se va armando.
    const X = 384; if (this.kind === "cafe") { box(c, X - 34, 84, 68, 88, CREAM, 14); c.lineWidth = 8; c.strokeStyle = CREAM; c.beginPath(); c.arc(X + 40, 126, 16, -1.4, 1.4); c.stroke(); } else if (this.kind === "bento") { box(c, X - 62, 94, 124, 78, k.base.color, 12); box(c, X - 56, 100, 112, 66, "#5a1f1c", 9); for (const n of [1, 2]) box(c, X - 57 + n * 38, 100, 3, 66, k.base.color, 0); box(c, X - 56, 132, 112, 3, k.base.color, 0); } else box(c, X - 48, 158, 96, 14, k.base.color, 7);
    let y = this.kind === "cafe" ? 166 : 158;
    this.made.forEach((f, n) => { const o = k.foods[f]; if (this.kind === "bento") { good(c, o.name, X - 38 + (n % 3) * 38, 117 + Math.floor(n / 3) * 34, 15); return; } y -= o.tall; box(c, X - (this.kind === "cafe" ? 28 : 44), y, this.kind === "cafe" ? 56 : 88, o.tall, o.color, 5); });
    if (this.kind === "burger") { c.fillStyle = "#e0a455"; c.beginPath(); c.ellipse(X, y, 46, 22, 0, Math.PI, 0); c.fill(); }
    k.foods.forEach((o, n) => { box(c, 14 + n * 76, 240, 72, 54, "rgba(74,59,50,.25)", 12); box(c, 14 + n * 76, 236, 72, 54, CREAM, 12); good(c, o.name, 50 + n * 76, 256, 14); text(c, o.name, 50 + n * 76, 280, 12); });
    text(c, `${Math.ceil(this.left)} s`, 456, 22, 17, INK, "right");
  }
}

const SHELVES = [["Fríos", "#9fd0ea"], ["Despensa", "#e9c98a"], ["Verdulería", "#a9d48a"], ["Limpieza", "#d9b9e4"]] as const;
const GOODS: ReadonlyArray<readonly [name: string, shelf: number]> = [["Leche", 0], ["Yogur", 0], ["Queso", 0], ["Pescado", 0], ["Arroz", 1], ["Fideos", 1], ["Porotos", 1], ["Harina", 1], ["Manzana", 2], ["Lechuga", 2], ["Zanahoria", 2], ["Palta", 2], ["Cloro", 3], ["Jabón", 3], ["Desengrasante", 3], ["Esponja", 3]];
/** Despensa del supermercado: cada cosa en su pasillo, y lo químico lejos de la comida. */
export class Pantry extends Flat {
  points = true; readonly help = "Toca el pasillo de cada producto. Lo químico, aparte.";
  belt: Array<{ good: number; x: number }> = []; left = 60; lives = 5; private gap = 0;
  step(dt: number, i: FlatInput): Cue {
    if ((this.left -= dt) <= 0) { this.over = true; return "good"; } const speed = 62 + (60 - this.left) * 1.7;
    if ((this.gap -= dt) <= 0) { this.belt.push({ good: Math.floor(this.random() * GOODS.length), x: -30 }); this.gap = 118 / speed; }
    for (const o of this.belt) o.x += speed * dt;
    const lost = this.belt.length; this.belt = this.belt.filter((o) => o.x < W + 10); if (this.belt.length < lost && --this.lives <= 0) { this.over = true; return "bad"; }
    if (!i.tap || !this.belt.length) return null; const k = SHELVES.findIndex((_, n) => within(i.px, i.py, 12 + n * 116, 30, 108, 130)); if (k < 0) return null;
    const first = this.belt.shift()!; if (GOODS[first.good][1] === k) { this.score += 2; return "good"; } this.score = Math.max(0, this.score - 1); return "bad";
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#eef0dc", 0);
    SHELVES.forEach(([name, color], n) => { const x = 12 + n * 116; box(c, x, 30, 108, 130, color, 12); for (const y of [92, 142]) box(c, x + 8, y, 92, 6, "#8a5f3d", 2); GOODS.filter((g) => g[1] === n).forEach(([item], j) => good(c, item, x + 33 + (j % 2) * 42, 77 + Math.floor(j / 2) * 50, 14)); box(c, x + 8, 36, 92, 22, CREAM, 8); text(c, name, x + 54, 48, 14); });
    box(c, 0, 226, W, 26, "#5a5f68", 0); for (let k = 0; k < 14; k++) dot(c, k * 36 + 10, 252, 9, "#8a9098");
    this.belt.forEach((o, n) => { const [name] = GOODS[o.good]; if (!n) box(c, o.x - 28, 176, 56, 54, "#f6d98a", 10); good(c, name, o.x, 206, 19); if (!n) text(c, name, o.x, 270, 15); });
    text(c, "♥".repeat(Math.max(0, this.lives)), 14, 16, 16, "#e0402f", "left"); bar(c, 330, 10, 136, 10, this.left / 60, "#6fae5c");
  }
}

/** «Escondidas»: alguien asoma un segundo; hay que recordar dónde. */
export class Hide extends Flat {
  points = true; readonly help = "Cuenta hasta tres y encuentra a tus amigos.";
  round = 1; spots: number[] = []; found = new Set<number>(); peek = 2; tries = 4; private t = 0; private shake = -1;
  constructor(random?: () => number) { super(random); this.deal(); }
  private deal() { this.spots = this.mix(Array.from({ length: 12 }, (_, k) => k)).slice(0, Math.min(6, 1 + this.round)); this.found.clear(); this.peek = Math.max(0.7, 2.2 - this.round * 0.18); }
  step(dt: number, i: FlatInput): Cue {
    this.t += dt; if (this.peek > 0) { this.peek -= dt; return null; } if (!i.tap) return null;
    const k = Array.from({ length: 12 }, (_, n) => n).findIndex((n) => near(i.px, i.py, 75 + (n % 4) * 110, 88 + Math.floor(n / 4) * 82, 42)); if (k < 0 || this.found.has(k)) return null; this.shake = k;
    if (!this.spots.includes(k)) { if (--this.tries <= 0) this.over = true; return "bad"; }
    this.found.add(k); this.score += 2; if (this.found.size === this.spots.length) { this.round++; this.score += 3; if (this.round > 9) { this.over = true; return "good"; } this.deal(); } return "good";
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#b9d98f", 0); for (let n = 0; n < 12; n++) { const [x, y] = [75 + (n % 4) * 110, 88 + Math.floor(n / 4) * 82]; const seen = this.found.has(n) || this.peek > 0.25 && this.spots.includes(n);
      if (seen) critter(c, x, y - 28, 25, ["#c3ae90", "#c2703a", "#a9aeb9"][n % 3], ["#d9574a", "#5f7f9c", "#8a5f9a"][n % 3], (["long", "point", "round"] as const)[n % 3]);
      const sway = this.shake === n ? Math.sin(this.t * 30) * 2 : 0; if (n % 3 === 0) { dot(c, x - 14 + sway, y + 6, 22, "#6f9a4c"); dot(c, x + 15 + sway, y + 6, 22, "#7ba352"); dot(c, x, y - 1, 20, "#8bb060"); } else if (n % 3 === 1) { box(c, x - 28, y - 14, 56, 40, "#c98a55", 5); box(c, x - 32, y - 18, 64, 10, "#a5683c", 4); } else { dot(c, x, y + 8, 30, "#9a948c", 0.72); dot(c, x - 9, y, 8, "#b5afa6", 0.6); } }
    text(c, this.peek > 0 ? "¡Mira bien!" : `Ronda ${this.round}`, 240, 20, 20); text(c, "♥".repeat(Math.max(0, this.tries)), 14, 20, 18, "#e0402f", "left");
  }
}

/** «Captura la bandera», entre la 19 y la 33. */
export class FlagRun extends Flat {
  readonly help = "Trae la bandera roja a tu lado sin que te toquen. Botón: carrera.";
  action = "Carrera"; x = 40; y = 160; has = false; left = 75; dash = 0; wait = 0; stun = 0;
  override get rest() { return Math.max(0, this.wait) / 2; }
  guards = Array.from({ length: 4 }, (_, k) => ({ x: 280 + (k % 2) * 90, y: 70 + k * 58, home: 70 + k * 58 }));
  step(dt: number, i: FlatInput): Cue {
    if ((this.left -= dt) <= 0) { this.over = true; return "good"; } this.dash -= dt; this.wait -= dt; this.stun -= dt; let cue: Cue = null;
    if (i.tap && this.wait <= 0) { this.dash = 0.45; this.wait = 2; cue = "tick"; }
    if (this.stun <= 0) { const k = 135 * (this.dash > 0 ? 2 : 1) * (this.has ? 0.9 : 1) * dt; const n = Math.max(1, Math.hypot(i.x, i.y)); this.x = Math.max(16, Math.min(464, this.x + i.x / n * k)); this.y = Math.max(52, Math.min(276, this.y - i.y / n * k)); }
    const pace = 58 + this.score * 1.4;
    for (const g of this.guards) { const hunt = this.x > 232 && (this.has || near(g.x, g.y, this.x, this.y, 120)); const [tx, ty] = hunt ? [this.x, this.y] : [g.x + Math.sin(this.left * 1.3 + g.home) * 20, g.home]; const far = Math.hypot(tx - g.x, ty - g.y) || 1; g.x = Math.max(246, Math.min(455, g.x + (tx - g.x) / far * pace * dt)); g.y += (ty - g.y) / far * Math.min(far, pace * dt);
      if (this.x > 240 && near(g.x, g.y, this.x, this.y, 24)) { this.has = false; this.x = 40; this.y = 160; this.stun = 0.7; return "bad"; } }
    if (!this.has && near(this.x, this.y, 446, 160, 26)) { this.has = true; return "good"; } if (this.has && this.x < 200) { this.has = false; this.score += 10; return "good"; } return cue;
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#8fc46a", 0); box(c, 0, 40, 240, 260, "#a5d280", 0); box(c, 237, 40, 6, 260, CREAM, 0); for (const [x, y] of [[120, 60], [150, 262], [330, 48], [400, 285]]) pine(c, x, y + 12, 34, "#5f8f4a");
    const flag = (x: number, y: number, color: string) => { box(c, x - 2, y - 30, 4, 40, "#8a5f3d", 2); c.fillStyle = color; c.beginPath(); c.moveTo(x + 2, y - 30); c.lineTo(x + 28, y - 21); c.lineTo(x + 2, y - 12); c.fill(); };
    flag(20, 160, "#3f7fbf"); if (!this.has) flag(446, 160, "#e0402f"); for (const g of this.guards) critter(c, g.x, g.y - 8, 21, "#a98d6c", "#b83a30", "round", true); critter(c, this.x, this.y - 8, 21, "#c3ae90", "#2f5066", "long", true); if (this.has) flag(this.x + 14, this.y - 12, "#e0402f");
    box(c, 0, 0, W, 38, CREAM, 0); text(c, `Banderas ${this.score / 10}`, 16, 20, 17, INK, "left"); bar(c, 180, 14, 120, 10, 1 - this.rest, "#5fa3cf"); text(c, `${Math.ceil(this.left)} s`, 464, 20, 17, INK, "right");
  }
}

interface Unit { x: number; y: number; hp: number; mine: boolean; cool: number }
/** «Puente de los cristales»: un solo carril, dos equipos y mucha espuma. */
export class Bridge extends Flat {
  readonly help = "Acércate para atacar. Botón: ola que cura y empuja.";
  action = "Gran ola"; x = 70; y = 160; hp = 100; down = 0; wave = 0; left = 120; mine = 100; theirs = 100; units: Unit[] = []; foe = { x: 410, y: 160, hp: 100, down: 0 }; private spawn = 0; private cool = 0; private splash = 0;
  override get rest() { return Math.max(0, this.wave) / 8; }
  step(dt: number, i: FlatInput): Cue {
    this.left -= dt; this.wave -= dt; this.cool -= dt; this.splash -= dt; let cue: Cue = null;
    if ((this.spawn -= dt) <= 0) { this.spawn = 6; for (let k = 0; k < 3; k++) for (const mine of [true, false]) this.units.push({ x: mine ? 50 - k * 14 : 430 + k * 14, y: 140 + k * 22, hp: 24, mine, cool: 0 }); }
    const { foe } = this; const alive = this.down <= 0;
    if (alive) { const n = Math.max(1, Math.hypot(i.x, i.y)); this.x = Math.max(20, Math.min(460, this.x + i.x / n * 120 * dt)); this.y = Math.max(105, Math.min(215, this.y - i.y / n * 120 * dt)); if (this.x < 60) this.hp = Math.min(100, this.hp + dt * 18); } else if ((this.down -= dt) <= 0) { this.hp = 100; this.x = 40; }
    if (foe.down > 0) { if ((foe.down -= dt) <= 0) { foe.hp = 100; foe.x = 440; } } else { const back = foe.hp < 30; const to = back ? 450 : alive ? Math.max(this.x + 62, 190) : 170; foe.x += Math.sign(to - foe.x) * Math.min(Math.abs(to - foe.x), 62 * dt); foe.y += (this.y - foe.y) * dt * 0.9; if (foe.x > 430) foe.hp = Math.min(100, foe.hp + dt * 14); if (alive && near(foe.x, foe.y, this.x, this.y, 78)) this.hp -= dt * 11; }
    if (alive && i.tap && this.wave <= 0) { this.wave = 8; this.splash = 0.5; this.hp = Math.min(100, this.hp + 22); for (const u of this.units) if (!u.mine && near(u.x, u.y, this.x, this.y, 105)) u.hp -= 24; if (foe.down <= 0 && near(foe.x, foe.y, this.x, this.y, 105)) { foe.hp -= 30; foe.x = Math.min(455, foe.x + 34); } cue = "good"; }
    for (const u of this.units) { const rival = this.units.find((o) => o.mine !== u.mine && o.hp > 0 && Math.abs(o.x - u.x) < 26); u.cool -= dt; if (rival) { if (u.cool <= 0) { rival.hp -= 6; u.cool = 0.7; } } else { u.x += (u.mine ? 34 : -34) * dt; if (u.mine && u.x > 442) { this.theirs -= dt * 5; u.x = 442; u.hp -= dt * 5; } if (!u.mine && u.x < 38) { this.mine -= dt * 5; u.x = 38; u.hp -= dt * 5; } if (!u.mine && alive && near(u.x, u.y, this.x, this.y, 26)) this.hp -= dt * 5; } }
    if (alive && this.cool <= 0) { const u = this.units.find((o) => !o.mine && o.hp > 0 && near(o.x, o.y, this.x, this.y, 74)); if (u) { u.hp -= 12; this.cool = 0.42; if (u.hp <= 0) { this.score += 1; cue ??= "good"; } } else if (foe.down <= 0 && near(foe.x, foe.y, this.x, this.y, 84)) { foe.hp -= 9; this.cool = 0.42; } else if (this.x > 395) { this.theirs -= 5; this.cool = 0.42; cue ??= "tick"; } }
    if (foe.down <= 0 && foe.hp <= 0) { foe.down = 7; this.score += 10; cue = "good"; } if (alive && this.hp <= 0) { this.down = 5; cue = "bad"; }
    this.units = this.units.filter((u) => u.hp > 0);
    if (this.theirs <= 0 || this.mine <= 0 || this.left <= 0) { this.over = true; if (this.theirs <= 0) { this.score += 30; this.ending = "¡El cristal gris vuelve a ser verde!"; } else if (this.mine > this.theirs) this.score += 10; return this.theirs <= 0 ? "good" : "bad"; } return cue;
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#a9d9e4", 0); for (let k = 0; k < 9; k++) dot(c, k * 62, 268 + (k % 2) * 14, 22, "#8cc9d9", 0.3); box(c, 0, 92, W, 148, "#d9c49a", 0); box(c, 0, 84, W, 12, "#a08a68", 0); box(c, 0, 236, W, 12, "#a08a68", 0); for (let k = 0; k < 16; k++) box(c, k * 31, 96, 2, 140, "#cbb488", 0);
    for (const [x, k, color] of [[22, this.mine, "#6fae5c"], [458, this.theirs, "#8a8594"]] as const) { c.save(); c.translate(x, 160); c.rotate(Math.PI / 4); box(c, -17, -17, 34, 34, color, 6); box(c, -10, -10, 12, 12, "rgba(255,255,255,.45)", 3); c.restore(); bar(c, x < 99 ? 6 : 414, 60, 60, 9, k / 100, color); }
    for (const u of this.units) { if (u.mine) { dot(c, u.x, u.y, 9, "#5fa3cf"); dot(c, u.x + 2, u.y - 2, 2, "#fff"); } else flame(c, u.x, u.y - 4, 11, this.left); }
    if (this.splash > 0) { c.globalAlpha = this.splash; dot(c, this.x, this.y, 105 * (1.1 - this.splash), "#dff6fb"); c.globalAlpha = 1; }
    const { foe } = this; if (foe.down <= 0) { critter(c, foe.x, foe.y - 14, 26, "#8a8594", "#4a4458", "point"); bar(c, foe.x - 22, foe.y - 54, 44, 6, foe.hp / 100, "#e0402f"); } if (this.down <= 0) { critter(c, this.x, this.y - 14, 26, "#c3ae90", "#2f5066", "long", true); bar(c, this.x - 22, this.y - 58, 44, 6, this.hp / 100, "#6fae5c"); } else text(c, `Vuelves en ${Math.ceil(this.down)}`, 240, 160, 24);
    text(c, `${Math.ceil(this.left)} s`, 240, 22, 18); text(c, this.wave > 0 ? `Ola en ${Math.ceil(this.wave)}` : "¡Ola lista!", 240, 46, 14, this.wave > 0 ? "#6a5a4a" : "#2f7f9a"); text(c, `${this.score}`, 466, 22, 20, INK, "right");
  }
}
export { H };
