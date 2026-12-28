import { andes, cloud, box, bar, CREAM, critter, type Cue, dot, flame, Flat, type FlatInput, H, near, type Pen, pine, text, W } from "./base";

/** «Coipo saltarín»: correr sin parar y saltar lo que venga. */
export class Dash extends Flat {
  readonly help = "Salta los obstáculos. Mantén para saltar más alto.";
  action = "Saltar";
  y = 0; vy = 0; far = 0; things: Array<{ x: number; w: number; h: number; fly: boolean }> = [];
  private gap = 1.4;
  get speed() { return 190 + Math.min(190, this.far * 0.05); }
  step(dt: number, i: FlatInput): Cue {
    const { speed } = this; this.far += speed * dt; this.score = Math.floor(this.far / 100);
    let cue: Cue = null;
    if ((i.tap || i.y > 0.6) && this.y === 0) { this.vy = 400; cue = "tick"; }
    if (this.y > 0 || this.vy > 0) { this.vy -= (i.held && this.vy > 0 ? 850 : 1350) * dt; this.y += this.vy * dt; if (this.y <= 0) { this.y = 0; this.vy = 0; } }
    if ((this.gap -= dt) <= 0) { const fly = this.score > 25 && this.random() < 0.25; this.things.push({ x: W + 20, w: 18 + this.random() * 22, h: fly ? 18 : 24 + this.random() * 18, fly }); this.gap = 0.85 + this.random() * 0.8; }
    for (const o of this.things) o.x -= speed * dt;
    this.things = this.things.filter((o) => o.x > -60);
    if (this.things.some((o) => Math.abs(o.x + o.w / 2 - 80) < o.w / 2 + 10 && (o.fly ? this.y > 44 && this.y < 96 : this.y < o.h - 5))) { this.over = true; return "bad"; }
    return cue;
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#f7e2bd", 0); dot(c, 390, 62, 30, "#f6b85a");
    for (let k = 0; k < 3; k++) cloud(c, ((k * 230 - this.far * 0.05) % 690 + 690) % 690 - 80, 60 + (k % 2) * 34, 26, "rgba(255,250,236,.75)");
    andes(c, 240, 128, this.far * 0.1, "#dcb68c", "#fff6e6"); for (let k = 0; k < 7; k++) dot(c, ((k * 110 - this.far * 0.3) % 770 + 770) % 770 - 100, 252, 62 + (k % 3) * 12, "#cda06c", 0.62);
    box(c, 0, 238, W, 62, "#cf9f68", 0); for (let k = 0; k < 9; k++) box(c, ((k * 61 - this.far) % 549 + 549) % 549 - 30, 256 + (k % 3) * 12, 22, 4, "#b98852", 2);
    for (const o of this.things) if (o.fly) { dot(c, o.x + o.w / 2, 238 - 70, 9, "#4a4a58", 0.7); for (const s of [-1, 1]) dot(c, o.x + o.w / 2 + s * 11, 166 + Math.sin(this.far * 0.05) * 4, 9, "#6a6a7c", 0.35); } else { box(c, o.x, 238 - o.h, o.w * 0.45, o.h, "#6f9a4c", 7); box(c, o.x + o.w * 0.5, 238 - o.h * 0.65, o.w * 0.4, o.h * 0.65, "#8bb060", 6); }
    critter(c, 80, 238 - this.y - 25 - (this.y ? 0 : Math.abs(Math.sin(this.far * 0.06)) * 4), 27, "#9a7350", "#d9574a", "round", true); text(c, `${this.score} m`, 440, 24, 18);
  }
}

/** «Ruta de emergencia»: tres carriles, material que recoger y obstáculos que esquivar. */
export class Lanes extends Flat {
  readonly help = "Desliza de carril y recoge botiquines. Hacia arriba: saltar.";
  action = "Saltar";
  lane = 1; x = 1; jump = 0; far = 0; lives = 3; hurt = 0;
  things: Array<{ lane: number; z: number; kind: "kit" | "cone" | "car" | "fire" }> = [];
  private gap = 0.8; private side = 0;
  step(dt: number, i: FlatInput): Cue {
    const speed = 0.52 + Math.min(0.5, this.far * 0.006); this.far += dt * 6; this.hurt -= dt; let cue: Cue = null;
    const dir = Math.abs(i.x) > 0.45 ? Math.sign(i.x) : 0;
    if (dir && dir !== this.side) { this.lane = Math.max(0, Math.min(2, this.lane + dir)); cue = "tick"; }
    this.side = dir; this.x += (this.lane - this.x) * Math.min(1, dt * 14); this.jump = Math.max(0, this.jump - dt);
    if (i.tap && !this.jump) this.jump = 0.75;
    if ((this.gap -= dt) <= 0) {
      const free = Math.floor(this.random() * 3);
      for (let lane = 0; lane < 3; lane++) if (lane === free) this.things.push({ lane, z: 0, kind: "kit" }); else if (this.random() < 0.6) this.things.push({ lane, z: 0, kind: this.pick(["cone", "car", "fire"] as const) });
      this.gap = 0.95 / (speed * 1.5);
    }
    for (const o of this.things) {
      const before = o.z; o.z += dt * speed;
      if (before < 0.86 && o.z >= 0.86 && o.lane === this.lane) {
        if (o.kind === "kit") { this.score += 2; o.z = 9; cue = "good"; }
        else if (!(this.jump > 0.1 && o.kind !== "car") && this.hurt <= 0) { this.lives--; this.hurt = 1.2; cue = "bad"; if (this.lives <= 0) this.over = true; }
      }
    }
    this.things = this.things.filter((o) => o.z < 1.15);
    return cue;
  }
  draw(c: Pen) {
    box(c, 0, 0, W, H, "#bfe0ee", 0); for (let k = 0; k < 3; k++) cloud(c, 70 + k * 170, 32 + (k % 2) * 16, 20); andes(c, 92, 56, 40, "#9fb7c6", "#ffffff"); box(c, 0, 90, W, 210, "#9cc77f", 0);
    const at = (lane: number, z: number): [number, number, number] => { const k = z * z * 0.9 + z * 0.1; return [240 + (lane - 1) * (20 + k * 116), 92 + k * 190, 0.12 + k * 0.95]; };
    c.fillStyle = "#77727c"; c.beginPath(); c.moveTo(206, 90); c.lineTo(274, 90); c.lineTo(450, 300); c.lineTo(30, 300); c.fill();
    for (const s of [-0.5, 0.5]) for (let k = 0; k < 8; k++) { const z = (k / 8 + this.far * 0.055) % 1; const [x, y, r] = at(1 + s, z); box(c, x - 2 * r, y, 5 * r, 16 * r, CREAM, 2); }
    for (let k = 0; k < 6; k++) { const z = (k / 6 + this.far * 0.055) % 1; for (const s of [-1.3, 3.3]) { const [x, y, r] = at(s, z); pine(c, x, y + 12 * r, 70 * r); } }
    for (const o of [...this.things].sort((a, b) => a.z - b.z)) { if (o.z > 1.1) continue; const [x, y, r] = at(o.lane, o.z);
      if (o.kind === "kit") { box(c, x - 19 * r, y - 30 * r, 38 * r, 28 * r, "#fff", 6 * r); box(c, x - 4 * r, y - 26 * r, 8 * r, 20 * r, "#e0402f", 1); box(c, x - 10 * r, y - 20 * r, 20 * r, 8 * r, "#e0402f", 1); }
      else if (o.kind === "cone") { c.fillStyle = "#ee7b3a"; c.beginPath(); c.moveTo(x - 17 * r, y); c.lineTo(x + 17 * r, y); c.lineTo(x, y - 44 * r); c.fill(); box(c, x - 9 * r, y - 22 * r, 18 * r, 6 * r, "#fff", 1); }
      else if (o.kind === "fire") flame(c, x, y - 18 * r, 26 * r, this.far); else { box(c, x - 34 * r, y - 40 * r, 68 * r, 40 * r, "#5fa3cf", 9 * r); box(c, x - 26 * r, y - 62 * r, 52 * r, 28 * r, "#dff0f6", 8 * r); for (const s of [-1, 1]) dot(c, x + s * 24 * r, y - 18 * r, 6 * r, "#e0402f"); }
    }
    const up = Math.sin((this.jump / 0.75) * Math.PI) * 54; if (this.hurt <= 0 || Math.sin(this.hurt * 30) > 0) critter(c, at(this.x, 0.86)[0], 226 - up, 36, "#c3ae90", "#2f5066", "long", true);
    text(c, "♥".repeat(Math.max(0, this.lives)), 16, 22, 20, "#e0402f", "left"); text(c, `${this.score}`, 464, 22, 20, "#4a3b32", "right");
  }
}

export type World = "jumper" | "sonic" | "castle" | "slug";
const WORLDS: Record<World, { sky: string; far: string; soil: string; top: string; speed: number; shot: number; coin: string; help: string; action: string }> = {
  jumper: { sky: "#aadcf0", far: "#8cc9a0", soil: "#c98a55", top: "#7fb84c", speed: 165, shot: 0, coin: "#f2c14e", help: "Salta, junta semillas y pisa las brasas.", action: "Saltar" },
  sonic: { sky: "#9fd6e8", far: "#6fbf9a", soil: "#a5683c", top: "#5fae4c", speed: 270, shot: 0, coin: "#ffd24a", help: "¡Corre! Cuanto más tiempo sin frenar, más rápido.", action: "Saltar" },
  castle: { sky: "#574a72", far: "#6d5e8c", soil: "#6a5f78", top: "#8f82a8", speed: 140, shot: 62, coin: "#f0a8c0", help: "Un botón salta; el otro lanza agua.", action: "Manguera" },
  slug: { sky: "#f0c890", far: "#d9a068", soil: "#9a6f48", top: "#b98f5c", speed: 150, shot: 300, coin: "#bfe08a", help: "Un botón salta; mantén el otro: espuma.", action: "Espuma" },
};
interface Foe { x: number; y: number; vx: number; hp: number; from: number; to: number }
/** Plataformas de lado, en cuatro mundos. Se apaga, no se lastima. */
export class Side extends Flat {
  readonly help: string;
  readonly long = 3600;
  x = 60; y = 0; vx = 0; vy = 0; face = 1; lives = 3; safe = 1; grounded = true;
  ground: Array<{ x0: number; x1: number; y: number }> = []; coins: Array<{ x: number; y: number }> = []; foes: Foe[] = []; shots: Array<{ x: number; y: number; v: number; far: number }> = [];
  private t = 0; private cool = 0; private rush = 0; private swing = 0;
  constructor(readonly world: World, random?: () => number) {
    super(random); const w = WORLDS[world]; this.help = w.help; this.action = w.action;
    // Suelo con huecos que siempre se pueden saltar, y repisas encima.
    let at = -200;
    while (at < this.long + 300) {
      const wide = at < 0 ? 560 : 260 + this.random() * 320; const y = at < 0 ? 0 : Math.floor(this.random() * 3) * 22;
      this.ground.push({ x0: at, x1: at + wide, y });
      if (at > 0) { const mid = at + wide / 2; if (this.random() < 0.75) { this.ground.push({ x0: mid - 50, x1: mid + 50, y: y + 72 }); for (const k of [-24, 0, 24]) this.coins.push({ x: mid + k, y: y + 92 }); } this.foes.push({ x: mid, y, vx: world === "slug" ? -26 : -40, hp: world === "slug" ? 3 : 1, from: at + 20, to: at + wide - 20 }); if (wide > 420) this.foes.push({ x: at + wide - 60, y, vx: 40, hp: 1, from: at + 20, to: at + wide - 20 }); for (const k of [70, 100, 130]) this.coins.push({ x: at + k, y: y + 24 }); }
      at += wide + 44 + this.random() * (world === "sonic" ? 80 : world === "jumper" ? 42 : 12);
    }
  }
  private floor(x: number, y: number) { let best = -Infinity; for (const g of this.ground) if (x > g.x0 - 8 && x < g.x1 + 8 && g.y <= y + 9 && g.y > best) best = g.y; return best; }
  private hurt(): Cue { if (this.safe > 0) return null; this.lives--; this.safe = 1.6; if (this.lives <= 0) this.over = true; return "bad"; }
  step(dt: number, i: FlatInput): Cue {
    const w = WORLDS[this.world]; let cue: Cue = null; this.t += dt; this.safe -= dt; this.cool -= dt; this.swing -= dt;
    const dir = Math.abs(i.x) > 0.25 ? Math.sign(i.x) : 0; if (dir) this.face = dir;
    this.rush = this.world === "sonic" && dir ? Math.min(1, this.rush + dt * 0.4) : 0;
    this.vx += (dir * w.speed * (1 + this.rush * 0.45) - this.vx) * Math.min(1, dt * 9); this.x = Math.max(10, this.x + this.vx * dt);
    if (this.grounded && (i.y > 0.55 || !w.shot && i.tap)) { this.vy = 390; this.grounded = false; cue = "tick"; }
    this.vy -= (!w.shot && i.held && this.vy > 0 ? 850 : 1050) * dt;
    const before = this.y; this.y += this.vy * dt;
    const f = this.floor(this.x, before);
    if (this.vy <= 0 && this.y <= f) { this.y = f; this.vy = 0; this.grounded = true; } else if (this.y > f + 1) this.grounded = false;
    if (this.y < -130) { this.safe = 0; cue = this.hurt(); const g = this.ground.filter((o) => o.x0 < this.x && o.x1 - o.x0 > 150).at(-1)!; this.x = g.x1 - 70; this.y = g.y + 60; this.vy = 0; this.vx = 0; }
    if (w.shot && this.cool <= 0 && (this.world === "slug" ? i.held || i.tap : i.tap)) { this.cool = this.world === "slug" ? 0.17 : 0.34; this.swing = 0.2; if (this.world === "slug") this.shots.push({ x: this.x + this.face * 18, y: this.y + 20, v: this.face * 420, far: w.shot }); else for (const o of this.foes) if (Math.abs(o.y - this.y) < 40 && (o.x - this.x) * this.face > -8 && Math.abs(o.x - this.x) < w.shot + 14) o.hp--; cue ??= "tick"; }
    for (const s of this.shots) { s.x += s.v * dt; s.far -= Math.abs(s.v) * dt; for (const o of this.foes) if (o.hp > 0 && s.far > 0 && near(s.x, s.y, o.x, o.y + 15, 20)) { o.hp--; s.far = 0; } }
    this.shots = this.shots.filter((s) => s.far > 0);
    for (const o of this.foes) {
      if (o.hp <= 0) continue; o.x += o.vx * dt; if (o.x < o.from && o.vx < 0 || o.x > o.to && o.vx > 0) o.vx *= -1;
      if (Math.abs(o.x - this.x) < 22 && Math.abs(o.y + 12 - this.y - 14) < 28) { if (!w.shot && this.vy < 0 && this.y > o.y + 9) { o.hp = 0; this.vy = 270; } else cue = this.hurt() ?? cue; }
    }
    const gone = this.foes.length; this.foes = this.foes.filter((o) => o.hp > 0); if (this.foes.length < gone) { this.score += 3 * (gone - this.foes.length); cue = "good"; }
    const left = this.coins.length; this.coins = this.coins.filter((o) => !near(o.x, o.y, this.x, this.y + 18, 24)); if (this.coins.length < left) { this.score += left - this.coins.length; cue ??= "good"; }
    if (this.x > this.long) { this.score += 20 + this.lives * 5; this.over = true; this.ending = "¡Llegaste a la meta!"; cue = "good"; }
    return cue;
  }
  draw(c: Pen) {
    const w = WORLDS[this.world]; const cam = Math.max(0, this.x - 170); const Y = (y: number) => 236 - y;
    box(c, 0, 0, W, H, w.sky, 0);
    if (this.world === "castle") { dot(c, 390, 66, 26, "#f3e6c4"); dot(c, 400, 58, 24, w.sky); for (let k = 0; k < 22; k++) dot(c, (k * 97) % W, 40 + (k * k * 37) % 88, k % 4 ? 1.2 : 2, "#d9cdf0"); }
    else { for (let k = 0; k < 4; k++) cloud(c, ((k * 170 - cam * 0.08) % 680 + 680) % 680 - 80, 62 + (k % 3) * 26, 22 + (k % 2) * 8, this.world === "slug" ? "rgba(255,244,222,.6)" : undefined); andes(c, 236, 122, cam * 0.14, this.world === "slug" ? "#e2b380" : "#a3cbd6", this.world === "slug" ? "#fbe6c6" : "#f4fbfd"); }
    for (let k = 0; k < 6; k++) { const x = ((k * 130 - cam * 0.3) % 780 + 780) % 780 - 120; if (this.world === "castle") { box(c, x, 110, 60, 200, w.far, 4); for (const j of [0, 24, 48]) box(c, x + j, 98, 14, 16, w.far, 2); box(c, x + 24, 140, 12, 24, "#f2c14e", 6); } else { dot(c, x + 40, 262, 80 + (k % 3) * 18, w.far); if (this.world !== "slug") for (const j of [0, 1]) pine(c, x + 26 + j * 34, 186 - (k % 3) * 16 + j * 6, 26, "rgba(70,120,90,.45)"); } }
    for (const g of this.ground) { if (g.x1 < cam - 20 || g.x0 > cam + W + 20) continue; const thin = g.x1 - g.x0 < 110; box(c, g.x0 - cam, Y(g.y), g.x1 - g.x0, thin ? 16 : 200, w.soil, 8); box(c, g.x0 - cam, Y(g.y), g.x1 - g.x0, 10, w.top, 5); }
    for (const o of this.coins) { dot(c, o.x - cam, Y(o.y), 7, w.coin, 1.1); dot(c, o.x - cam - 2, Y(o.y) - 2, 2, "#fff"); }
    for (const o of this.foes) flame(c, o.x - cam, Y(o.y) - 15, 17 + o.hp * 2, this.t);
    for (const s of this.shots) dot(c, s.x - cam, Y(s.y), 6, "#fff");
    if (this.swing > 0 && this.world === "castle") { const x = this.x - cam; box(c, this.face > 0 ? x + 10 : x - 72, Y(this.y) - 26, 62, 9, "#8fd8f2", 5); }
    pine(c, this.long - cam, Y(this.floor(this.long, 999)), 90, "#e58fb0"); if (this.safe <= 0 || Math.sin(this.t * 34) > -0.2) critter(c, this.x - cam, Y(this.y) - 22 - (this.grounded && Math.abs(this.vx) > 20 ? Math.abs(Math.sin(this.t * 14)) * 3 : 0), 24, "#c3ae90", this.world === "sonic" ? "#3f7fbf" : "#2f5066", "long", true);
    text(c, "♥".repeat(Math.max(0, this.lives)), 14, 20, 20, "#e0402f", "left"); text(c, String(this.score), 466, 20, 20, this.world === "castle" ? CREAM : "#4a3b32", "right"); bar(c, 160, 15, 160, 9, this.x / this.long, "#f2c14e");
  }
}
export { H };
