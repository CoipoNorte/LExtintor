import { bar, box, critter, type Cue, dot, flame, Flat, type FlatInput, H, near, pine, type Pen, text, W } from "./base";

/** Los géneros de siempre, a nuestra manera: se moja, se apaga y nadie sale herido. */
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
type Ears = "long" | "round" | "point";
const LOOKS: ReadonlyArray<[fur: string, cloth: string, ears: Ears]> = [["#c3ae90", "#d9503f", "long"], ["#a9784f", "#3f8fb8", "round"], ["#b99468", "#6aa04c", "point"], ["#8a8078", "#8a5fc9", "point"], ["#e2cfae", "#e8a53a", "long"], ["#7a6a5c", "#4fa39a", "round"]];
const shade = (c: Pen, x: number, y: number, r: number) => dot(c, x, y, r, "rgba(40,28,20,.2)", 0.4);

interface Rival { x: number; y: number; hp: number; cool: number; way: number; think: number; look: number; wet: number; bonus: boolean; me?: boolean }
interface Shot { x: number; y: number; vx: number; vy: number; life: number; by: Rival }
export const FIELD = { w: 960, h: 720, rivals: 11, reach: 165 } as const;
/** «La última madriguera»: doce llegan, la nube se cierra y gana quien quede seco. */
export class Royale extends Flat {
  readonly help = "Muévete y moja a los demás. La nube se cierra: quédate dentro."; action = "Mojar";
  t = 0; all: Rival[] = []; me: Rival; shots: Shot[] = []; bush: [number, number, number][] = []; loot: { x: number; y: number; kind: "hp" | "jet" }[] = []; kos = 0; place = 12; face = 0; ring = { x: 480, y: 360, r: 560 }; news = ""; newsIn = 0;
  constructor(random?: () => number) {
    super(random);
    for (let k = 0; k <= FIELD.rivals; k++) { const a = k / 12 * 6.283 + this.random() * 0.3, r = 250 + this.random() * 60; this.all.push({ x: 480 + Math.cos(a) * r, y: 360 + Math.sin(a) * r * 0.85, hp: 100, cool: 1 + this.random(), way: a + 3.14, think: this.random(), look: k % LOOKS.length, wet: 0, bonus: false }); }
    this.me = this.all[0]; this.me.me = true; this.ring.x += (this.random() - 0.5) * 240; this.ring.y += (this.random() - 0.5) * 160;
    for (let k = 0; k < 26; k++) this.bush.push([40 + this.random() * 880, 40 + this.random() * 640, 15 + this.random() * 12]);
    for (let k = 0; k < 9; k++) this.loot.push({ x: 90 + this.random() * 780, y: 90 + this.random() * 540, kind: k % 3 ? "hp" : "jet" });
  }
  get rest() { return clamp(this.me.cool / 0.3, 0, 1); }
  /** El más cercano a tiro. */
  aim(from: Rival, reach: number): Rival | null { let best: Rival | null = null, d = reach; for (const o of this.all) { const q = Math.hypot(o.x - from.x, o.y - from.y); if (o !== from && q < d) { d = q; best = o; } } return best; }
  private fire(by: Rival, at: Rival, spread: number) { const a = Math.atan2(at.y - by.y, at.x - by.x) + (this.random() - 0.5) * spread; this.shots.push({ x: by.x + Math.cos(a) * 14, y: by.y + Math.sin(a) * 14, vx: Math.cos(a) * 310, vy: Math.sin(a) * 310, life: FIELD.reach / 310 * 1.15, by }); if (by.me) this.face = a; }
  step(dt: number, i: FlatInput): Cue {
    this.t += dt; this.newsIn -= dt; let cue: Cue = null; const { me, ring } = this;
    ring.r = Math.max(26, 560 - Math.max(0, this.t - 5) * 8.4);
    for (const r of this.all) {
      r.cool -= dt; r.wet -= dt; let vx = 0, vy = 0;
      if (r.me) { const n = Math.hypot(i.x, i.y); if (n > 0.15) { vx = i.x / Math.max(1, n); vy = -i.y / Math.max(1, n); if (r.cool < 0) this.face = Math.atan2(vy, vx); } if ((i.tap || i.held) && r.cool <= 0) { const at = this.aim(r, FIELD.reach); r.cool = r.bonus ? 0.2 : 0.3; if (at) { this.fire(r, at, 0.06); cue = "tick"; } } }
      else {
        const out = Math.hypot(r.x - ring.x, r.y - ring.y) > ring.r - 46, foe = this.aim(r, FIELD.reach * 0.9);
        if ((r.think -= dt) <= 0) { r.think = 0.5 + this.random() * 0.9; r.way = out ? Math.atan2(ring.y - r.y, ring.x - r.x) : foe ? Math.atan2(foe.y - r.y, foe.x - r.x) + (this.random() < 0.5 ? 1.5 : -1.5) : r.way + (this.random() - 0.5) * 2; }
        vx = Math.cos(r.way); vy = Math.sin(r.way);
        if (foe && r.cool <= 0) { r.cool = 0.75 + this.random() * 0.6; this.fire(r, foe, 0.42); }
      }
      const pace = r.me ? 128 : 88; r.x = clamp(r.x + vx * pace * dt, 14, FIELD.w - 14); r.y = clamp(r.y + vy * pace * dt, 14, FIELD.h - 14);
      if (Math.hypot(r.x - ring.x, r.y - ring.y) > ring.r) r.hp -= (7 + this.t * 0.12) * dt;
      const k = this.loot.findIndex((l) => near(l.x, l.y, r.x, r.y, 20)); if (k >= 0) { if (this.loot[k].kind === "hp") r.hp = Math.min(100, r.hp + 35); else r.bonus = true; this.loot.splice(k, 1); if (r.me) cue = "good"; }
    }
    for (const s of this.shots) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt; const hit = this.all.find((r) => r !== s.by && near(r.x, r.y, s.x, s.y, 14));
      if (hit) { s.life = 0; hit.hp -= s.by.me ? 20 : hit.me ? 7 : 12; hit.wet = 0.25; if (hit.hp <= 0 && s.by.me) { this.kos++; this.news = "¡Empapado! A tomar chocolate caliente."; this.newsIn = 1.5; cue = "good"; } else if (hit.me) cue = "bad"; }
    }
    this.shots = this.shots.filter((s) => s.life > 0); this.all = this.all.filter((r) => r.hp > 0 || r.me);
    this.place = this.all.length; const lost = me.hp <= 0, won = !lost && this.all.length === 1;
    this.score = this.kos * 6 + (won ? 30 : 0) + (this.kos ? (12 - this.place) * 2 : 0);
    if (lost || won) { this.over = true; this.ending = won ? "¡La madriguera es tuya!" : `Puesto ${this.place} de 12, bien mojado.`; }
    return cue;
  }
  draw(c: Pen) {
    const { me, ring } = this, ox = clamp(me.x - W / 2, 0, FIELD.w - W), oy = clamp(me.y - H / 2, 0, FIELD.h - H);
    box(c, 0, 0, W, H, "#9cc06f", 0); c.save(); c.translate(-ox, -oy);
    for (let k = 0; k < 40; k++) dot(c, (k * 173) % FIELD.w, (k * 97) % FIELD.h, 26 + (k % 4) * 8, k % 2 ? "#a6c97a" : "#93b867", 0.6);
    c.fillStyle = "#dcc48e"; c.beginPath(); c.roundRect(0, 336, FIELD.w, 30, 8); c.roundRect(470, 0, 30, FIELD.h, 8); c.fill(); dot(c, 485, 351, 58, "#79c0d8", 0.72); dot(c, 485, 348, 50, "#93d2e6", 0.7);
    for (const l of this.loot) { shade(c, l.x, l.y + 9, 11); if (l.kind === "hp") { box(c, l.x - 11, l.y - 9, 22, 18, "#fff8e8", 5); box(c, l.x - 2, l.y - 6, 4, 12, "#d9503f", 1); box(c, l.x - 6, l.y - 2, 12, 4, "#d9503f", 1); } else { box(c, l.x - 7, l.y - 12, 14, 22, "#d9503f", 5); box(c, l.x - 3, l.y - 17, 6, 6, "#59636a", 2); } }
    for (const r of [...this.all].sort((a, b) => a.y - b.y)) { const [fur, cloth, ears] = LOOKS[r.look]; shade(c, r.x, r.y + 14, 13); if (r.me) { c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.beginPath(); c.ellipse(r.x, r.y + 14, 17, 7, 0, 0, 7); c.stroke(); } critter(c, r.x + (r.wet > 0 ? Math.sin(this.t * 60) * 2 : 0), r.y, 16, fur, r.wet > 0 ? "#bfe6f4" : cloth, ears, r.me); if (r.hp < 100) bar(c, r.x - 14, r.y - 34, 28, 4, r.hp / 100, r.me ? "#5fa84c" : "#e8743b"); }
    for (const s of this.shots) { dot(c, s.x, s.y, 5, "#e9f8ff"); dot(c, s.x - s.vx * 0.02, s.y - s.vy * 0.02, 3.4, "rgba(170,222,242,.8)"); }
    for (const [x, y, r] of this.bush) { shade(c, x, y + r * 0.6, r); dot(c, x - r * 0.4, y, r * 0.7, "#5f8f43"); dot(c, x + r * 0.4, y, r * 0.7, "#5f8f43"); dot(c, x, y - r * 0.4, r * 0.76, "#74a552"); }
    c.fillStyle = "rgba(74,58,92,.52)"; c.beginPath(); c.rect(-40, -40, FIELD.w + 80, FIELD.h + 80); c.arc(ring.x, ring.y, ring.r, 0, Math.PI * 2, true); c.fill("evenodd"); c.strokeStyle = "#e9d8ff"; c.lineWidth = 4; c.setLineDash([12, 9]); c.beginPath(); c.arc(ring.x, ring.y, ring.r, this.t * 0.2, this.t * 0.2 + 6.283); c.stroke(); c.setLineDash([]);
    c.restore();
    if (Math.hypot(me.x - ring.x, me.y - ring.y) > ring.r - 20) { const a = Math.atan2(ring.y - me.y, ring.x - me.x), x = me.x - ox + Math.cos(a) * 44, y = me.y - oy + Math.sin(a) * 44; c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = "#fff"; c.beginPath(); c.moveTo(12, 0); c.lineTo(-6, -9); c.lineTo(-6, 9); c.fill(); c.restore(); }
    box(c, 10, 8, 128, 24, "rgba(40,30,44,.6)", 12); text(c, `Quedan ${this.place}  ·  ${this.kos} fuera`, 74, 21, 12.5, "#fff"); bar(c, W - 134, 14, 120, 12, Math.max(0, me.hp) / 100, "#6fc05a");
    if (this.newsIn > 0) text(c, this.news, 240, 62, 16, "#fff");
  }
}

interface Unit { x: number; y: number; hp: number; max: number; side: 1 | -1; kind: "drop" | "tower" | "core" | "hero"; cool: number; hit: number }
export const LANE = { long: 1120, top: 128, low: 246 } as const;
const POWER = { drop: { reach: 34, hurt: 5, every: 0.8, pace: 38 }, tower: { reach: 118, hurt: 15, every: 0.95, pace: 0 }, core: { reach: 0, hurt: 0, every: 9, pace: 0 }, hero: { reach: 92, hurt: 10, every: 0.5, pace: 118 } } as const;
/** «La copa de los faroles»: un sendero, dos bandos y el brasero rival al fondo. */
export class Cup extends Flat {
  readonly help = "Avanza con tus gotas, apaga las torres de brasa y llega al brasero. Botón: ola."; action = "Ola";
  t = 0; wave = 0.5; units: Unit[] = []; me: Unit; foe: Unit; ult = 0; sweep = 0; dead = 0; foeDead = 0; level = 1; xp = 0; news = "Las torres pegan fuerte: entra detrás de tus gotas."; newsIn = 3.5; won = false; way = 1; zaps: { a: Unit; b: Unit; t: number }[] = [];
  constructor(random?: () => number) {
    super(random); const make = (x: number, y: number, hp: number, side: 1 | -1, kind: Unit["kind"]): Unit => ({ x, y, hp, max: hp, side, kind, cool: 0, hit: 0 });
    this.me = make(110, 190, 130, 1, "hero"); this.foe = make(LANE.long - 110, 190, 130, -1, "hero");
    this.units = [make(44, 187, 260, 1, "core"), make(330, 150, 170, 1, "tower"), make(LANE.long - 44, 187, 230, -1, "core"), make(LANE.long - 250, 224, 160, -1, "tower"), make(640, 150, 130, -1, "tower"), this.me, this.foe];
  }
  get rest() { return clamp(this.ult / 5, 0, 1); }
  private gain(n: number) { this.score += n; this.xp += n; if (this.xp >= this.level * 9 && this.level < 6) { this.xp = 0; this.level++; this.me.max += 14; this.me.hp = Math.min(this.me.max, this.me.hp + 45); this.news = `¡Nivel ${this.level}!`; this.newsIn = 1.2; } }
  private hurt(u: Unit, n: number, mine: boolean): Cue {
    if (u.hp <= 0) return null; u.hp -= n; u.hit = 0.15; if (u.hp > 0) return null;
    if (u === this.me) { this.dead = 3.6; this.news = "A secarse un momento…"; this.newsIn = 2; return "bad"; }
    if (u === this.foe) { this.foeDead = 7; if (mine) this.gain(8); this.news = "¡Don Hollín, apagado!"; this.newsIn = 1.6; return "good"; }
    if (u.side < 0) { if (u.kind === "tower") { this.gain(14); this.news = "¡Torre apagada!"; this.newsIn = 1.8; return "good"; } if (u.kind === "core") { this.won = true; this.gain(40); return "good"; } if (mine) this.gain(1); }
    else if (u.kind === "tower") { this.news = "Perdimos la torre: ¡a defender!"; this.newsIn = 1.8; return "bad"; }
    return null;
  }
  step(dt: number, i: FlatInput): Cue {
    this.t += dt; this.newsIn -= dt; this.ult -= dt; this.sweep -= dt; this.zaps = this.zaps.filter((z) => (z.t -= dt) > 0); let cue: Cue = null; const { me, foe } = this;
    if ((this.wave -= dt) <= 0) { this.wave = 8.5; for (const side of [1, -1] as const) for (let k = 0; k < 3; k++) this.units.push({ x: side > 0 ? 70 - k * 20 : LANE.long - 70 + k * 20, y: 164 + k * 24, hp: 30, max: 30, side, kind: "drop", cool: 0, hit: 0 }); }
    if (me.hp <= 0 && (this.dead -= dt) <= 0) { me.hp = me.max; me.x = 80; me.y = 190; }
    if (foe.hp <= 0 && (this.foeDead -= dt) <= 0) { foe.max += 10; foe.hp = foe.max; foe.x = LANE.long - 80; }
    const live = this.units.filter((u) => u.hp > 0);
    for (const u of live) {
      const p = POWER[u.kind]; u.cool -= dt; u.hit -= dt; let best: Unit | null = null, d: number = p.reach;
      for (const o of live) { if (o.side === u.side || o.hp <= 0) continue; const q = Math.hypot(o.x - u.x, (o.y - u.y) * 0.8) - (o.kind === "core" ? 26 : o.kind === "tower" ? 14 : 0) + (u.kind === "tower" && o.kind === "hero" ? 40 : 0); if (q < d) { d = q; best = o; } }
      if (u === me) { me.x = clamp(me.x + (Math.abs(i.x) > 0.15 ? i.x : 0) * p.pace * dt, 24, LANE.long - 24); me.y = clamp(me.y - (Math.abs(i.y) > 0.15 ? i.y : 0) * 90 * dt, LANE.top + 14, LANE.low); if (Math.abs(i.x) > 0.15) this.way = Math.sign(i.x); if (me.x < 90) me.hp = Math.min(me.max, me.hp + 26 * dt); }
      else if (u === foe) { const back = foe.hp < 42; if (back || !best) foe.x += (back ? 1 : -1) * 66 * dt; foe.x = clamp(foe.x, 420, LANE.long - 60); foe.y = clamp(foe.y + Math.sin(this.t * 1.3) * 30 * dt, LANE.top + 14, LANE.low); if (foe.x > LANE.long - 80) foe.hp = Math.min(foe.max, foe.hp + 20 * dt); }
      else if (!best && p.pace) u.x += u.side * p.pace * dt;
      if (best && u.cool <= 0) { u.cool = p.every; if (u.kind !== "drop") this.zaps.push({ a: u, b: best, t: 0.14 }); const mine = u === me, got = this.hurt(best, mine ? p.hurt + this.level * 2 : u === foe ? 8 : p.hurt, mine); if (got) cue = got; else if (mine) cue = "tick"; else if (best === me) cue = "bad"; }
    }
    if (i.tap && this.ult <= 0 && me.hp > 0) { this.ult = 5; this.sweep = 0.4; cue = "good"; for (const u of live) if (u.side < 0 && Math.abs(u.x - me.x - this.way * 80) < 92) { const got = this.hurt(u, 24 + this.level * 4, true); if (got) cue = got; } }
    this.units = this.units.filter((u) => u.hp > 0 || u === me || u === foe);
    const home = this.units.some((u) => u.side > 0 && u.kind === "core");
    if (this.won || !home || this.t > 150) { this.over = true; this.ending = this.won ? "¡Brasero apagado! La copa es de tu equipo." : home ? "Se acabó el tiempo. ¡Casi!" : "Nos prendieron el farol. ¡Revancha!"; if (this.won) this.score += Math.max(0, Math.round((150 - this.t) / 6)); }
    return cue;
  }
  draw(c: Pen) {
    const { me } = this, ox = clamp(me.x - W * 0.42, 0, LANE.long - W);
    box(c, 0, 0, W, H, "#7fae5f", 0); c.save(); c.translate(-ox, 0);
    for (let k = 0; k < 24; k++) pine(c, k * 52 + 10, 106 + (k % 3) * 6, 42 + (k % 4) * 8, k * 52 > LANE.long / 2 ? "#8a7a4a" : "#4f8a4c");
    box(c, 0, LANE.top - 6, LANE.long, 140, "#d9bf88", 0); for (let k = 0; k < 30; k++) dot(c, (k * 131) % LANE.long, 140 + (k * 47) % 110, 14 + (k % 3) * 6, k % 2 ? "#e2cb98" : "#cfb37a", 0.4);
    for (let k = 0; k < 24; k++) { dot(c, k * 52, 282, 22, "#5f9447", 0.7); dot(c, k * 52 + 24, 292, 26, "#6fa653", 0.7); }
    for (const u of [...this.units].sort((a, b) => a.y - b.y)) {
      if (u.hp <= 0) continue; const cold = u.side > 0, x = u.x + (u.hit > 0 ? Math.sin(this.t * 70) * 2 : 0), { y } = u;
      if (u.kind === "core") { shade(c, x, y + 30, 40); box(c, x - 32, y - 2, 64, 34, "#8b8f94", 10); box(c, x - 38, y - 10, 76, 14, "#a4a8ad", 6); if (cold) { dot(c, x, y - 16, 24, "#bfeaf8", 0.7); dot(c, x, y - 30, 12, "#7fc8e6", 1.4); } else flame(c, x, y - 34, 30, this.t); }
      else if (u.kind === "tower") { shade(c, x, y + 22, 22); box(c, x - 12, y - 40, 24, 62, cold ? "#b9c9d2" : "#8a6a5a", 5); box(c, x - 18, y - 48, 36, 12, cold ? "#dbe6eb" : "#a5806c", 5); if (cold) dot(c, x, y - 58, 11, "#6fc4e8", 1.2); else flame(c, x, y - 60, 15, this.t); }
      else if (u.kind === "drop") { shade(c, x, y + 10, 9); if (cold) { dot(c, x, y, 9, "#6fc4e8"); c.fillStyle = "#6fc4e8"; c.beginPath(); c.moveTo(x - 7, y - 5); c.lineTo(x, y - 17); c.lineTo(x + 7, y - 5); c.fill(); } else flame(c, x, y - 1, 12, this.t + u.y); for (const k of [-1, 1]) dot(c, x + k * 3 + u.side * 2, y - 1, 1.5, "#201813"); }
      else { shade(c, x, y + 20, 17); if (u === me) { c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, y + 20, 20, 8, 0, 0, 7); c.stroke(); critter(c, x, y, 22, "#c3ae90", "#2f6fae", "long", true); } else { critter(c, x, y, 24, "#5a4a44", "#a03a2a", "round"); flame(c, x, y - 32, 10, this.t); } }
      if (u.hp < u.max) bar(c, x - 17, y - (u.kind === "tower" ? 80 : u.kind === "core" ? 72 : u.kind === "hero" ? 46 : 26), 34, 5, u.hp / u.max, cold ? "#5fb0d8" : "#e8602f");
    }
    for (const z of this.zaps) { c.strokeStyle = z.a.side > 0 ? "#c9f0ff" : "#ffb45a"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(z.a.x, z.a.y - (z.a.kind === "tower" ? 56 : 4)); c.lineTo(z.b.x, z.b.y); c.stroke(); }
    if (this.sweep > 0) { const k = 1 - this.sweep / 0.4; c.globalAlpha = 0.8 * (1 - k); for (let n = 0; n < 5; n++) dot(c, me.x + this.way * (20 + k * 140), 146 + n * 26, 22, n % 2 ? "#bfeaf8" : "#8fd4f0", 0.8); c.globalAlpha = 1; }
    c.restore();
    box(c, 90, 10, 300, 12, "rgba(40,30,30,.4)", 6); for (const u of this.units) if (u.hp > 0) dot(c, 96 + u.x / LANE.long * 288, 16, u.kind === "drop" ? 2.4 : u.kind === "hero" ? 5 : 4.4, u === me ? "#fff" : u.side > 0 ? "#7fd0f0" : "#ff8a4a");
    bar(c, 12, 32, 116, 11, Math.max(0, me.hp) / me.max, "#6fc05a"); text(c, `Nivel ${this.level}`, 160, 38, 12.5, "#fff"); text(c, `${Math.max(0, Math.ceil(150 - this.t))} s`, W - 28, 38, 14, "#fff");
    if (this.newsIn > 0) text(c, this.news, 240, 66, 15, "#fff"); if (me.hp <= 0) text(c, `Vuelves en ${Math.ceil(this.dead)}`, 240, 92, 18, "#fff");
  }
}

interface Pop { slot: number; kind: "ember" | "boss" | "friend"; t: number; stay: number; hp: number; up: number; out: boolean }
interface Spark { x: number; y: number; fx: number; fy: number; t: number }
/** Parapetos: x, y de donde asoma y tamaño según la distancia. */
export const SLOTS: ReadonlyArray<readonly [number, number, number]> = [[70, 206, 34], [240, 214, 36], [410, 206, 34], [150, 150, 24], [330, 150, 24], [60, 122, 17], [240, 118, 17], [420, 122, 17]];
/** «Operación Espuma»: primera persona, parapetos y buena puntería. */
export class Squad extends Flat {
  readonly help = "Toca a los focos que asoman y las chispas que lanzan. A los vecinos, no."; points = true;
  time = 60; t = 0; lives = 5; foam = 8; load = 0; next = 0.8; pops: Pop[] = []; sparks: Spark[] = []; aim = { x: 240, y: 150 }; kick = 0; puffs: { x: number; y: number; t: number; r: number }[] = []; streak = 0; hurt = 0; done = 0; note = ""; noteIn = 0;
  get rest() { return this.load > 0 ? this.load / 1.1 : 0; }
  spot(p: Pop) { const [x, y, r] = SLOTS[p.slot]; return { x, y: y - p.up * r * 1.1 + r * 0.5, r: p.kind === "boss" ? r * 1.35 : r }; }
  step(dt: number, i: FlatInput): Cue {
    this.t += dt; this.time -= dt; this.kick = Math.max(0, this.kick - dt * 5); this.hurt -= dt; this.noteIn -= dt; let cue: Cue = null; this.puffs = this.puffs.filter((p) => (p.t -= dt) > 0);
    if (i.px || i.py) this.aim = { x: i.px, y: i.py };
    if (this.load > 0 && (this.load -= dt) <= 0) this.foam = 8;
    const heat = Math.min(1, this.t / 55);
    if ((this.next -= dt) <= 0) {
      this.next = 1.15 - heat * 0.5 + this.random() * 0.4; const free = SLOTS.map((_, k) => k).filter((k) => !this.pops.some((p) => p.slot === k));
      if (free.length) { const dice = this.random(), kind = dice < 0.16 && this.t > 6 ? "friend" : dice > 0.93 && this.t > 18 ? "boss" : "ember"; this.pops.push({ slot: this.pick(free), kind, t: 0, stay: kind === "boss" ? 4.6 : 2.7 - heat * 0.9, hp: kind === "boss" ? 4 : 1, up: 0, out: false }); }
    }
    for (const p of this.pops) {
      p.t += dt; const leave = p.out || p.t > p.stay; p.up = clamp(p.up + (leave ? -4 : 5) * dt, 0, 1);
      if (!p.out && p.t > p.stay) { p.out = true; if (p.kind !== "friend") { const { x, y } = this.spot(p); this.sparks.push({ x, y, fx: x, fy: y, t: 0 }); } }
    }
    this.pops = this.pops.filter((p) => !(p.out && p.up <= 0));
    for (const s of this.sparks) { s.t += dt / 1.5; s.x = s.fx + (240 - s.fx) * s.t; s.y = s.fy + (250 - s.fy) * s.t - Math.sin(Math.min(1, s.t) * 3.14) * 60; if (s.t >= 1) { this.lives--; this.streak = 0; this.hurt = 0.35; cue = "bad"; } }
    this.sparks = this.sparks.filter((s) => s.t < 1);
    if (i.tap && this.load <= 0) {
      this.foam--; this.kick = 1; const { x, y } = this.aim; this.puffs.push({ x, y, t: 0.4, r: 20 }); cue ??= "tick"; if (this.foam <= 0) this.load = 1.1;
      const spark = this.sparks.find((s) => near(x, y, s.x, s.y, 17 + s.t * 18)), hit = spark ? null : this.pops.filter((p) => !p.out && p.up > 0.3).find((p) => { const q = this.spot(p); return near(x, y, q.x, q.y - q.r * 0.3, q.r + 6); });
      if (spark) { this.sparks = this.sparks.filter((s) => s !== spark); this.score += 1; cue = "good"; }
      else if (hit?.kind === "friend") { hit.out = true; this.score = Math.max(0, this.score - 4); this.streak = 0; this.note = "¡Era un vecino! Primero se mira."; this.noteIn = 1.4; cue = "bad"; }
      else if (hit && --hit.hp <= 0) { hit.out = true; this.streak++; this.done++; this.score += (hit.kind === "boss" ? 8 : 2) + (this.streak % 5 === 0 ? 2 : 0); this.puffs.push({ ...this.spot(hit), t: 0.6 }); cue = "good"; }
    }
    if (this.time <= 0 || this.lives <= 0) { this.over = true; this.ending = this.lives > 0 ? `Misión cumplida: ${this.done} focos fuera.` : "Te cubriste tarde. ¡Otra ronda!"; }
    return cue;
  }
  draw(c: Pen) {
    const sky = c.createLinearGradient(0, 0, 0, 130); sky.addColorStop(0, "#6f8fae"); sky.addColorStop(1, "#f0c79a"); c.fillStyle = sky; c.fillRect(0, 0, W, 130);
    for (let k = 0; k < 8; k++) box(c, k * 66 - 10, 34 + (k * 29) % 34, 54, 90, k % 2 ? "#a8907f" : "#97808a", 4); for (let k = 0; k < 8; k++) for (let n = 0; n < 4; n++) box(c, k * 66 + (n % 2) * 24, 52 + (k * 29) % 34 + Math.floor(n / 2) * 20, 12, 11, n === k % 4 ? "#ffdf8a" : "#6f6070", 2);
    box(c, 0, 118, W, 182, "#b9a184", 0); for (const [y, h] of [[136, 3], [170, 5], [222, 8]] as const) box(c, 0, y, W, h, "rgba(90,70,55,.16)", 0);
    // De atrás hacia delante: quien asoma y, encima, su parapeto.
    for (const k of [5, 6, 7, 3, 4, 0, 1, 2]) {
      const [x, y, r] = SLOTS[k], p = this.pops.find((o) => o.slot === k);
      if (p && p.up > 0.02) { const q = this.spot(p); c.save(); c.beginPath(); c.rect(0, 0, W, y + r * 0.6); c.clip(); if (p.kind === "friend") { critter(c, q.x, q.y, q.r, LOOKS[k % 6][0], "#5fa84c", LOOKS[k % 6][2]); text(c, "¡Hola!", q.x, q.y - q.r * 1.6, Math.max(10, r * 0.42), "#fff"); } else { flame(c, q.x, q.y - q.r * 0.3, q.r, this.t); for (const s of [-1, 1]) { dot(c, q.x + s * q.r * 0.24, q.y, q.r * 0.1, "#3a1f16"); c.strokeStyle = "#3a1f16"; c.lineWidth = q.r * 0.08; c.beginPath(); c.moveTo(q.x + s * q.r * 0.4, q.y - q.r * 0.26); c.lineTo(q.x + s * q.r * 0.12, q.y - q.r * 0.14); c.stroke(); } if (p.t > p.stay - 0.7 && !p.out) text(c, "!", q.x, q.y - q.r * 1.6, r * 0.9, "#fff"); } c.restore(); }
      if (k % 3 === 0) for (let n = 0; n < 3; n++) dot(c, x + (n - 1) * r * 0.8, y + r * 0.72, r * 0.5, n % 2 ? "#a58a5c" : "#b89b6a", 0.66); else if (k % 3 === 1) { box(c, x - r * 1.2, y + r * 0.42, r * 2.4, r * 0.9, "#9a6b3f", 4); box(c, x - r * 1.2, y + r * 0.66, r * 2.4, r * 0.1, "#7a5230", 0); } else { box(c, x - r * 1.1, y + r * 0.42, r * 2.2, r * 0.9, "#c9503c", r * 0.2); box(c, x - r * 1.1, y + r * 0.7, r * 2.2, r * 0.2, "#fff3dc", 0); }
    }
    for (const s of this.sparks) { flame(c, s.x, s.y, 8 + s.t * 18, this.t); c.strokeStyle = "rgba(255,255,255,.8)"; c.lineWidth = 2; c.beginPath(); c.arc(s.x, s.y, 14 + s.t * 20, 0, 7); c.stroke(); }
    for (const p of this.puffs) for (let k = 0; k < 6; k++) dot(c, p.x + Math.cos(k * 1.05) * p.r * (0.9 - p.t), p.y + Math.sin(k * 1.05) * p.r * (0.9 - p.t), p.r * 0.5 * Math.min(1, p.t * 3), "rgba(255,255,255,.85)");
    // La boquilla, siempre mirando adonde se apunta.
    const { x, y } = this.aim, a = Math.atan2(y - 318, x - 330), back = this.kick * 9; c.save(); c.translate(330 - Math.cos(a) * back, 318 - Math.sin(a) * back); c.rotate(a); box(c, -30, -15, 92, 30, "#c9402f", 10); box(c, 54, -9, 30, 18, "#3d4348", 5); box(c, 80, -12, 12, 24, "#59636a", 4); box(c, 0, -15, 9, 30, "#fff3dc", 0); c.restore(); dot(c, 306, 296, 17, "#c3ae90", 0.8);
    c.strokeStyle = "#fff"; c.lineWidth = 2.5; c.beginPath(); c.arc(x, y, 13 + this.kick * 5, 0, 7); c.stroke(); for (let k = 0; k < 4; k++) { const q = k * 1.571; c.beginPath(); c.moveTo(x + Math.cos(q) * 9, y + Math.sin(q) * 9); c.lineTo(x + Math.cos(q) * 19, y + Math.sin(q) * 19); c.stroke(); }
    if (this.hurt > 0) { c.globalAlpha = this.hurt; box(c, 0, 0, W, H, "#ff7a3a", 0); c.globalAlpha = 1; }
    for (let k = 0; k < 5; k++) dot(c, 18 + k * 17, 18, 6, k < this.lives ? "#fff" : "rgba(255,255,255,.28)"); for (let k = 0; k < 8; k++) box(c, 14 + k * 9, 276, 6, 14, k < this.foam && this.load <= 0 ? "#fff" : "rgba(255,255,255,.28)", 2); if (this.load > 0) text(c, "Recargando…", 54, 264, 12, "#fff");
    text(c, `${Math.ceil(Math.max(0, this.time))} s`, W - 28, 18, 15, "#fff"); if (this.noteIn > 0) text(c, this.note, 240, 32, 16, "#fff");
  }
}

/** Cinco marchas: velocidad tope (m/s) y empuje. */
export const GEARS: ReadonlyArray<readonly [top: number, push: number]> = [[14, 9.4], [25, 7.4], [37, 5.8], [49, 4.6], [64, 3.6]];
const RIVALS = [{ name: "Don Bujía", time: 13.9, color: "#e8a53a" }, { name: "Turbina", time: 12.8, color: "#8a5fc9" }, { name: "La Sombra", time: 11.8, color: "#3a3f48" }] as const;
export const SHIFT = { from: 0.8, to: 0.94 } as const;
/** «Cuarto de milla»: en pista cerrada, dos luces y cambios en el punto justo. */
export class Quarter extends Flat {
  readonly help = "Sal con el verde y cambia de marcha con la aguja en la zona verde."; action = "Salir / cambiar";
  t = 0; race = 0; phase: "lights" | "run" | "end" = "lights"; clock = 0; green = 0; v = 0; at = 0; gear = 0; boost = 0; run = 0; good = 0; note = ""; noteIn = 0; wins = 0; dud = 0; early = 0;
  constructor(random?: () => number) { super(random); this.line(); }
  private line() { this.phase = "lights"; this.clock = 0; this.green = 2.4 + this.random() * 1.2; this.v = this.at = this.gear = this.run = this.boost = this.dud = this.early = 0; }
  get rpm() { return clamp(this.v / GEARS[this.gear][0], 0, 1); }
  get rival() { const { time } = RIVALS[this.race], k = Math.max(0, (this.phase === "lights" ? 0 : this.run) / time); return 400 * Math.min(1.1, k * k * (1.45 - 0.45 * k)); }
  private say(s: string) { this.note = s; this.noteIn = 1; }
  step(dt: number, i: FlatInput): Cue {
    this.t += dt; this.noteIn -= dt; this.clock += dt; let cue: Cue = null;
    if (this.phase === "lights") {
      const ahead = this.clock - this.green;
      if (i.tap && ahead < 0 && this.early < 3) { this.early++; this.say("¡Antes del verde no! Espera la luz."); this.dud = 1; this.green = this.clock + 1.6; return "bad"; }
      if (ahead >= 0) { this.phase = "run"; this.boost = 0; this.run = 0; cue = "tick"; }
      return cue;
    }
    if (this.phase === "run") {
      this.run += dt; this.boost -= dt; const moving = this.at > 0 || this.v > 0;
      if (!moving) { if (i.tap) { this.v = 0.1; this.at = 0.01; if (this.run < 0.35) { this.boost = 0.9; this.say("¡Salida perfecta!"); this.score += 2; this.good++; cue = "good"; } else this.say("¡Vamos!"); } }
      else {
        const [top, push] = GEARS[this.gear], r = this.rpm;
        // Cada marcha empuja más cerca de su tope… hasta que se pasa.
        this.v = Math.min(top, this.v + push * (r > 0.985 ? 0 : 0.55 + r * 0.55) * (this.boost > 0 ? 1.45 : 1) * (this.dud > 0 && this.run < 1 ? 0.7 : 1) * dt);
        if (i.tap && this.gear < 4) { const ok = r >= SHIFT.from && r <= SHIFT.to; if (ok) { this.boost = 0.8; this.good++; this.score += 1; this.say("¡Cambio perfecto!"); cue = "good"; } else { this.v *= r < SHIFT.from ? 0.9 : 0.97; this.say(r < SHIFT.from ? "Muy pronto" : "Muy tarde"); cue = "bad"; } this.gear++; }
      }
      this.at += this.v * dt;
      if (this.at >= 400 || this.rival >= 400 && this.run > RIVALS[this.race].time + 2.5) {
        const won = this.at >= 400 && this.run <= RIVALS[this.race].time; if (won) { this.wins++; this.score += 14; cue = "good"; } else cue = "bad";
        this.phase = "end"; this.clock = 0; this.note = won ? `¡Ganaste en ${this.run.toFixed(2)} s!` : `${RIVALS[this.race].name} llegó primero.`; this.noteIn = 2.4;
      }
      return cue;
    }
    if (this.clock > 2.4) { if (this.race === 2) { this.over = true; this.ending = `${this.wins} de 3 carreras. Y en la calle, a velocidad de barrio.`; } else { this.race++; this.line(); } }
    return cue;
  }
  draw(c: Pen) {
    const { t, at } = this, sky = c.createLinearGradient(0, 0, 0, 130); sky.addColorStop(0, "#2b2f57"); sky.addColorStop(1, "#d97a5a"); c.fillStyle = sky; c.fillRect(0, 0, W, 130);
    for (let k = 0; k < 9; k++) { const x = ((k * 78 - at * 2.2) % 700 + 700) % 700 - 90; box(c, x, 66 - (k * 17) % 34, 58, 80, k % 2 ? "#3c3a5e" : "#46406a", 4); for (let n = 0; n < 6; n++) if ((n + k) % 3) box(c, x + 8 + (n % 3) * 16, 76 - (k * 17) % 34 + Math.floor(n / 3) * 18, 9, 9, "#ffd98a", 2); }
    // Gente segura, detrás de la barrera.
    for (let k = 0; k < 16; k++) { const x = ((k * 44 - at * 9) % 704 + 704) % 704 - 60, look = LOOKS[k % 6]; critter(c, x, 116 + Math.abs(Math.sin(t * 5 + k)) * -5, 13, look[0], look[1], look[2]); }
    box(c, 0, 128, W, 14, "#e9e2d4", 0); for (let k = 0; k < 14; k++) box(c, ((k * 48 - at * 12) % 672 + 672) % 672 - 60, 128, 24, 14, "#d9503f", 0); box(c, 0, 142, W, 100, "#4b4d57", 0); for (let k = 0; k < 9; k++) box(c, ((k * 80 - at * 16) % 720 + 720) % 720 - 80, 190, 42, 4, "#f3ead6", 1);
    const end = 150 + (400 - at) * 16; if (end < W + 60) for (let k = 0; k < 16; k++) box(c, end + (k % 2) * 9, 142 + Math.floor(k / 2) * 12.5, 9, 12.5, k % 4 < 2 ? "#fff" : "#23242b", 0);
    const foe = RIVALS[this.race]; racer(c, 150 + (this.rival - at) * 16, 172, foe.color, t, false); racer(c, 150, 222, "#d9402f", t, this.boost > 0 && this.v > 1);
    box(c, 0, 242, W, 58, "#2c2a33", 0);
    // Cuentavueltas en barra: lo verde es el momento.
    box(c, 96, 254, 288, 20, "#4a4754", 10); box(c, 96 + 288 * SHIFT.from, 254, 288 * (SHIFT.to - SHIFT.from), 20, "#5fc46a", 3); box(c, 96 + 288 * SHIFT.to, 254, 288 * (1 - SHIFT.to), 20, "#d9402f", 8); box(c, 93 + 288 * this.rpm, 249, 6, 30, "#fff", 3);
    text(c, `${this.gear + 1}ª`, 58, 265, 26, "#ffd98a"); text(c, `${Math.round(this.v * 3.6)}`, 420, 260, 22, "#fff"); text(c, "km/h", 420, 280, 10, "#b9b4c4"); bar(c, 96, 284, 288, 6, Math.min(1, at / 400), "#ffd98a"); dot(c, 96 + 288 * Math.min(1, this.rival / 400), 287, 5, foe.color);
    if (this.phase === "lights") { box(c, 214, 14, 52, 104, "#23222a", 12); const left = this.green - this.clock; for (const [k, on, color] of [[0, left < 1.6, "#ffb43a"], [1, left < 0.8, "#ffb43a"], [2, left <= 0, "#5fe07a"]] as const) dot(c, 240, 32 + k * 33, 12, on ? color : "#4a4754"); text(c, `Carrera ${this.race + 1}: ${foe.name}`, 110, 30, 15, "#fff"); }
    else if (this.phase === "run" && this.v === 0) { box(c, 214, 14, 52, 104, "#23222a", 12); dot(c, 240, 98, 13, "#5fe07a"); text(c, "¡YA!", 320, 60, 34, "#5fe07a"); }
    else if (this.phase === "run") text(c, `${this.run.toFixed(1)} s`, W - 36, 20, 15, "#fff");
    if (this.noteIn > 0) text(c, this.note, 240, this.phase === "lights" ? 136 : 56, 21, "#fff");
  }
}
function racer(c: Pen, x: number, y: number, color: string, t: number, boost: boolean) {
  if (x < -80 || x > W + 80) return;
  dot(c, x, y + 11, 50, "rgba(10,10,16,.35)", 0.14); if (boost) for (const s of [1, 0.6]) { c.fillStyle = s === 1 ? "#6fb8ff" : "#fff"; c.beginPath(); c.moveTo(x - 48, y - 4); c.lineTo(x - 48 - (30 + Math.sin(t * 50) * 9) * s, y + 1); c.lineTo(x - 48, y + 5); c.fill(); }
  c.fillStyle = color; c.beginPath(); c.moveTo(x - 50, y + 6); c.lineTo(x - 50, y - 10); c.quadraticCurveTo(x - 32, y - 14, x - 24, y - 15); c.quadraticCurveTo(x - 12, y - 31, x + 4, y - 30); c.quadraticCurveTo(x + 18, y - 28, x + 24, y - 15); c.quadraticCurveTo(x + 48, y - 12, x + 52, y - 2); c.lineTo(x + 52, y + 6); c.fill();
  c.fillStyle = "#bfe3ee"; c.beginPath(); c.moveTo(x - 16, y - 15); c.quadraticCurveTo(x - 8, y - 26, x + 3, y - 26); c.quadraticCurveTo(x + 13, y - 24, x + 17, y - 15); c.fill(); box(c, x - 1, y - 27, 3, 13, color, 0);
  box(c, x - 54, y - 21, 15, 4, "#2a2a32", 2); box(c, x - 49, y - 19, 3, 10, "#2a2a32", 0); box(c, x - 46, y - 5, 94, 4, "rgba(255,255,255,.75)", 2); dot(c, x + 48, y - 5, 4, "#fff2b0", 0.8);
  for (const k of [-29, 30]) { dot(c, x + k, y + 6, 11, "#1f1f26"); dot(c, x + k, y + 6, 6.4, "#c9ced4"); c.strokeStyle = "#5a5f68"; c.lineWidth = 2; for (let n = 0; n < 3; n++) { const a = x * 0.09 + t * 20 + n * 2.1; c.beginPath(); c.moveTo(x + k, y + 6); c.lineTo(x + k + Math.cos(a) * 6, y + 6 + Math.sin(a) * 6); c.stroke(); } }
}
