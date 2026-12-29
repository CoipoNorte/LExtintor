import { andes, bar, box, cloud, CREAM, critter, type Cue, dot, flame, Flat, type FlatInput, H, INK, near, type Pen, text, W } from "./base";

/**
 * La cartelera del Cine Halo: historias propias, con vecinos de la zona, cuentos
 * de acá y villanos de hollín.
 */
type Ears = "long" | "round" | "point";
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** Trazo con brillo: hojas de luz, rayos y turbo. */
function beam(c: Pen, x0: number, y0: number, x1: number, y1: number, color: string, wide = 5) {
  c.lineCap = "round";
  for (const [w, a, ink] of [[wide * 3.4, 0.2, color], [wide * 1.9, 0.45, color], [wide * 0.8, 1, "#fff"]] as const) { c.globalAlpha = a; c.strokeStyle = ink; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  c.globalAlpha = 1;
}
/** Palo de farolero: madera y, en la punta, el farol encendido. */
function pole(c: Pen, x0: number, y0: number, x1: number, y1: number, color: string, big = 1) {
  c.lineCap = "round"; c.strokeStyle = "#7a5638"; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  c.globalAlpha = 0.3; dot(c, x1, y1, 24 * big, color); c.globalAlpha = 1;
  box(c, x1 - 9 * big, y1 - 11 * big, 18 * big, 22 * big, "#2c2a33", 4); box(c, x1 - 6 * big, y1 - 7 * big, 12 * big, 14 * big, color, 3); dot(c, x1, y1, 3.4 * big, "#fffbe0", 1.4);
}
const shade = (c: Pen, x: number, y: number, r: number) => dot(c, x, y, r, "rgba(40,28,20,.22)", 0.24);

/** Toda película empieza con su rótulo; un toque lo salta. */
abstract class Movie extends Flat {
  t = 0;
  intro = 2.2;
  abstract readonly title: string;
  abstract readonly line: string;
  protected abstract scene(dt: number, i: FlatInput): Cue;
  protected abstract film(c: Pen): void;
  step(dt: number, i: FlatInput): Cue {
    if (this.intro > 0) { this.intro = i.tap && this.intro < 1.9 ? 0 : this.intro - dt; return null; }
    this.t += dt;
    return this.scene(dt, i);
  }
  draw(c: Pen) {
    this.film(c);
    if (this.intro <= 0) return;
    c.globalAlpha = Math.min(1, this.intro * 2.4); box(c, 0, 0, W, H, "#1d1722", 0);
    for (let k = 0; k < 13; k++) for (const y of [8, H - 20]) box(c, 8 + k * 37, y, 22, 12, "#3a3042", 3);
    text(c, "CINE HALO PRESENTA", 240, 92, 13, "#d9a94a"); text(c, this.title, 240, 138, 27, "#fff3d6"); text(c, this.line, 240, 178, 14, "#c9bfd6");
    c.globalAlpha = 1;
  }
}

interface Fighter { x: number; y: number; vy: number; hp: number; stun: number; swing: number; cool: number }
const HEROES: ReadonlyArray<{ name: string; fur: string; cloth: string; ears: Ears; tool: string }> = [
  { name: "Coipo Paila", fur: "#a9784f", cloth: "#5f8a4a", ears: "round", tool: "#c9743f" },
  { name: "Huemul Campana", fur: "#b99468", cloth: "#6a4fa0", ears: "point", tool: "#e0b04a" },
  { name: "Gata Soga", fur: "#8a8078", cloth: "#3f8a5a", ears: "point", tool: "#d9c19a" },
];
const VILLAINS = [
  { name: "Carboncillo", hp: 60, pace: 62, hit: 15, wait: 0.95, size: 30, cloth: "#5a4a44", ears: "round" },
  { name: "Doña Chispa", hp: 84, pace: 84, hit: 20, wait: 0.75, size: 31, cloth: "#a03a2a", ears: "point" },
  { name: "El Gran Ceniza", hp: 126, pace: 58, hit: 26, wait: 0.7, size: 46, cloth: "#3a3448", ears: "round" },
] as const;
const GROUND = 236;
/** «La cuadrilla del cerro»: pelea de a uno, con todo el equipo esperando su momento. */
export class Brawl extends Movie {
  readonly title = "LA CUADRILLA DEL CERRO"; readonly line = "Una paila, una campana, una soga y mucho barrio.";
  readonly help = "Golpea de cerca. Palanca abajo: cubrirse. Con la barra llena, golpe de equipo."; action = "Golpe";
  round = 0; power = 0; wind = 0; wave: { x: number; dir: number } | null = null; blows = 0; team = 0; grit = 0; rest0 = 1; guard = false;
  me: Fighter = { x: 120, y: 0, vy: 0, hp: 100, stun: 0, swing: 0, cool: 0 };
  foe: Fighter = { x: 360, y: 0, vy: 0, hp: VILLAINS[0].hp, stun: 0, swing: 0, cool: 1.4 };
  protected scene(dt: number, i: FlatInput): Cue {
    const { me, foe } = this, bad = VILLAINS[this.round]; let cue: Cue = null;
    if (this.rest0 > 0) { this.rest0 -= dt; return null; }
    this.team -= dt; this.grit = Math.max(0, this.grit - dt * 0.9);
    for (const f of [me, foe]) { f.stun -= dt; f.swing -= dt; f.cool -= dt; }
    this.guard = i.y < -0.5 && me.y === 0 && me.stun <= 0;
    if (me.stun <= 0 && !this.guard) me.x = clamp(me.x + (Math.abs(i.x) > 0.2 ? i.x : 0) * 190 * dt, 28, W - 28);
    if (i.y > 0.55 && me.y === 0 && me.stun <= 0) { me.vy = 370; cue = "tick"; }
    if (me.y > 0 || me.vy > 0) { me.vy -= 980 * dt; me.y += me.vy * dt; if (me.y <= 0) { me.y = 0; me.vy = 0; } }
    const gap = Math.abs(foe.x - me.x), reach = 44 + bad.size * 0.8;
    if (i.tap && me.cool <= 0 && me.stun <= 0) {
      me.cool = 0.32; me.swing = 0.2; this.guard = false;
      if (this.power >= 1) { this.power = 0; this.team = 0.9; foe.hp -= 34; foe.stun = 0.9; this.wind = 0; foe.x = clamp(foe.x + Math.sign(foe.x - me.x || 1) * 60, 40, W - 40); cue = "good"; }
      else if (gap < reach && (this.wind > 0 && this.grit > 3)) cue = "tick";
      else if (gap < reach) { if (++this.grit > 3 && this.wind <= 0) { this.wind = 0.5; foe.stun = 0; } foe.hp -= me.y > 12 ? 10 : 7; foe.stun = Math.max(foe.stun, 0.12); foe.x = clamp(foe.x + Math.sign(foe.x - me.x || 1) * 9, 40, W - 40); this.power = Math.min(1, this.power + 0.09); cue = "good"; } else cue = "tick";
    }
    // El rival se acerca, avisa con un destello y pega; el último, además, hace temblar el suelo.
    if (this.wind > 0) {
      if ((this.wind -= dt) <= 0) {
        foe.swing = 0.22; foe.cool = bad.wait; this.blows++;
        if (this.round === 2 && this.blows % 3 === 0) this.wave = { x: foe.x, dir: Math.sign(me.x - foe.x) || -1 };
        else if (gap < reach + 14 && me.y < 42) cue = this.hurt(bad.hit);
      }
    } else if (foe.stun <= 0) {
      if (gap > reach - 8) foe.x += Math.sign(me.x - foe.x) * bad.pace * dt;
      else if (foe.cool <= 0) this.wind = 0.46;
    }
    if (this.wave) { this.wave.x += this.wave.dir * 250 * dt; if (Math.abs(this.wave.x - me.x) < 16 && me.y < 20) { this.wave = null; cue = this.hurt(20); } else if (this.wave.x < -20 || this.wave.x > W + 20) this.wave = null; }
    if (foe.hp <= 0) {
      this.score += 8 + Math.round(me.hp / 5); this.round++; this.wave = null; this.wind = 0;
      if (this.round >= VILLAINS.length) { this.round = 2; this.over = true; this.ending = "¡El cerro a salvo y a tiempo para la once!"; return "good"; }
      Object.assign(foe, { x: 380, hp: VILLAINS[this.round].hp, stun: 0, swing: 0, cool: 1.2 }); Object.assign(me, { x: 110, y: 0, vy: 0, hp: Math.min(100, me.hp + 30), stun: 0 }); this.rest0 = 1.3; return "good";
    }
    if (me.hp <= 0) { this.over = true; this.ending = "Continuará…"; return "bad"; }
    return cue;
  }
  private hurt(amount: number): Cue {
    const { me, foe } = this;
    if (this.guard) { me.hp -= amount * 0.12; this.power = Math.min(1, this.power + 0.14); return "tick"; }
    me.hp -= amount; me.stun = 0.26; me.x = clamp(me.x + Math.sign(me.x - foe.x || -1) * 26, 28, W - 28); return "bad";
  }
  protected film(c: Pen) {
    const { me, foe, t } = this, bad = VILLAINS[this.round], hero = HEROES[this.round], side = Math.sign(foe.x - me.x) || 1;
    box(c, 0, 0, W, H, ["#f0b98a", "#c98a9a", "#57496e"][this.round], 0); andes(c, 206, 120, 30, ["#c98f78", "#9a6a80", "#40365a"][this.round], ["#ffe9d0", "#f3d6dc", "#8a7ea8"][this.round]);
    for (let k = 0; k < 9; k++) { const h = 40 + ((k * 37) % 50); box(c, k * 56 - 8, 212 - h, 42, h, ["#a8707a", "#6e4c66", "#2f2844"][this.round], 4); for (let j = 0; j < 3; j++) box(c, k * 56 + (j % 2) * 16, 220 - h + j * 14, 8, 7, (k + j) % 3 ? "rgba(255,224,150,.75)" : "rgba(30,20,30,.35)", 2); }
    box(c, 0, 208, W, 92, "#6b5a58", 0); box(c, 0, 208, W, 6, "#8d7871", 0); for (let k = 0; k < 7; k++) box(c, k * 74 + 12, 262, 38, 5, "#a5928a", 2);
    if (this.team > 0) { c.globalAlpha = Math.min(1, this.team * 1.6); box(c, 0, 62, W, 110, "rgba(255,240,190,.55)", 0); HEROES.forEach((h, k) => critter(c, 110 + k * 130 + (0.9 - this.team) * 60, 120, 40, h.fur, h.cloth, h.ears)); beam(c, 60, 150, foe.x, GROUND - 40, "#ffd24a", 9); c.globalAlpha = 1; }
    if (this.wave) for (const k of [0, 1, 2]) flame(c, this.wave.x - this.wave.dir * k * 13, GROUND - 2, 15 - k * 3, t);
    const shove = (f: Fighter, dir: number) => f.swing > 0 ? dir * 12 : f.stun > 0 ? -dir * 5 : 0;
    const fx = foe.x + shove(foe, -side), fy = GROUND - bad.size * 0.86; shade(c, foe.x, GROUND + 4, bad.size); critter(c, fx, fy, bad.size, "#7d7782", bad.cloth, bad.ears); for (const s of [-1, 1]) dot(c, fx + s * bad.size * 0.24, fy - bad.size * 0.36, bad.size * 0.09, "#ffb03a", 1.2); for (let k = 0; k < 3; k++) dot(c, fx + Math.sin(t * 2 + k * 2) * bad.size * 0.8, fy - bad.size - (t * 24 + k * 20) % 34, 5, "rgba(70,60,74,.35)");
    if (this.wind > 0) { text(c, "!", foe.x, fy - bad.size * 1.35, 28, "#ffef9a"); beam(c, fx - side * bad.size * 0.5, fy, fx - side * bad.size * 0.8, fy - 12, "#ff7a3a", 5); }
    if (foe.swing > 0) dot(c, fx - side * bad.size, fy + 2, bad.size * 0.3, "#7d7782");
    const mx = me.x + shove(me, side), my = GROUND - me.y - 28; shade(c, me.x, GROUND + 4, 26); critter(c, mx, my + (this.guard ? 5 : 0), 32, hero.fur, hero.cloth, hero.ears);
    if (this.round === 0) { const sx = mx + side * (this.guard ? 24 : me.swing > 0 ? 40 : 18); box(c, sx - 3, my + 8, 6, 26, "#6a4a34", 3); dot(c, sx, my + 4, 15, "#a85a2f"); dot(c, sx, my + 4, 11, "#d9864f"); dot(c, sx - 4, my, 3, "#f7c9a0"); }
    else if (this.guard) { c.globalAlpha = 0.45; dot(c, mx + side * 8, my, 40, hero.tool); c.globalAlpha = 1; }
    else if (me.swing > 0) beam(c, mx + side * 14, my + 6, mx + side * 58, my + (this.round === 1 ? -10 : 6), hero.tool, 4);
    if (me.swing > 0.12 && Math.abs(foe.x - me.x) < 44 + bad.size * 0.8) text(c, ["¡PAF!", "¡ZAS!", "¡PUM!"][Math.floor(t * 3) % 3], (me.x + foe.x) / 2, my - 40, 22, "#fff3a0");
    for (const [x, name, k, color] of [[12, hero.name, me.hp / 100, "#6fae5c"], [288, bad.name, foe.hp / bad.hp, "#e0563a"]] as const) { box(c, x, 8, 180, 34, "rgba(255,248,232,.92)", 9); text(c, name, x + 90, 18, 13); bar(c, x + 10, 28, 160, 8, Math.max(0, k), color); }
    bar(c, 12, 48, 180, 8, this.power, this.power >= 1 && Math.sin(t * 14) > 0 ? "#fff3a0" : "#f2b53a"); text(c, `${this.score}`, 240, 26, 22, CREAM); if (this.power >= 1) text(c, "¡Golpe de equipo listo!", 104, 66, 12, "#fff3a0");
    if (this.rest0 > 0) { text(c, this.round === 2 ? "ACTO FINAL" : `ACTO ${this.round + 1}`, 240, 118, 34, "#fff3a0"); text(c, `${hero.name} contra ${bad.name}`, 240, 148, 15, CREAM); }
  }
}

const SAND = 160;
/** «El culebrón de las dunas»: el del cuento del norte, con crines y todo. Guarda semillas, no oro. */
export class Dune extends Movie {
  readonly title = "EL CULEBRÓN"; readonly line = "Dicen que cuida un tesoro. Es verdad: son semillas.";
  readonly help = "Sube y baja con la palanca. Salta de la arena para puntos extra. Botón: rugido que parte rocas."; action = "Rugido";
  y = SAND + 20; vy = 0; speed = 175; lives = 3; safe = 0; roar = 0; left = 65; top = 0; far = 0; trail: number[] = Array(60).fill(SAND + 20);
  things: Array<{ x: number; y: number; r: number; kind: "seed" | "rock" }> = []; private gap = 0.6; private beat = 0; bonus = 0;
  override get rest() { return Math.max(0, this.roar) / 5; }
  protected scene(dt: number, i: FlatInput): Cue {
    let cue: Cue = null; this.safe -= dt; this.roar -= dt; this.bonus -= dt; this.speed = Math.min(290, 175 + this.t * 2); this.far += this.speed * dt;
    if ((this.left -= dt) <= 0) { this.over = true; this.ending = "¡Con la primera lluvia, desierto florido!"; return "good"; }
    // Bajo la arena se nada; fuera, manda la gravedad.
    const buried = this.y > SAND;
    if (buried) { this.vy += (-i.y * 900 - this.vy * 2.6 - (this.y - SAND - 34) * (Math.abs(i.y) > 0.2 ? 0 : 3)) * dt; if (this.top > 46) { this.score += 4; this.bonus = 0.9; cue = "good"; } this.top = 0; }
    else { this.vy += 620 * dt; this.top = Math.max(this.top, SAND - this.y); }
    this.y = clamp(this.y + this.vy * dt, 34, H - 26); if (this.y >= H - 26) this.vy = Math.min(0, this.vy);
    for (this.beat += dt; this.beat > 1 / 60; this.beat -= 1 / 60) { this.trail.unshift(this.y); this.trail.length = 60; }
    if ((this.gap -= dt) <= 0) {
      this.gap = 0.62 + this.random() * 0.4; const r = this.random();
      if (r < 0.46) this.things.push({ x: W + 40, y: this.random() < 0.72 ? SAND + 26 + this.random() * 84 : SAND - 6, r: 19 + this.random() * 9, kind: "rock" });
      else { const high = this.random() < 0.45, base = high ? SAND - 62 : SAND + 24 + this.random() * 70; for (let k = 0; k < 3; k++) this.things.push({ x: W + 30 + k * 30, y: base - (high ? Math.sin((k + 0.5) / 3 * Math.PI) * 20 : 0), r: 9, kind: "seed" }); }
    }
    if (i.tap && this.roar <= 0) { this.roar = 5; const before = this.things.length; this.things = this.things.filter((o) => o.kind !== "rock" || o.x > 400 || o.x < 130); this.score += (before - this.things.length); cue = "good"; }
    for (const o of this.things) {
      o.x -= this.speed * dt; if (!near(o.x, o.y, 150, this.y, o.r + 17)) continue;
      if (o.kind === "seed") { o.x = -99; this.score += 1; cue ??= "good"; }
      else if (this.safe <= 0) { o.x = -99; this.lives--; this.safe = 1.4; cue = "bad"; if (this.lives <= 0) { this.over = true; this.ending = "El culebrón pidió un descanso."; } }
    }
    this.things = this.things.filter((o) => o.x > -40);
    return cue;
  }
  protected film(c: Pen) {
    const { t } = this; box(c, 0, 0, W, H, "#f3b86a", 0); dot(c, 366, 62, 30, "#fff0c0"); dot(c, 414, 88, 13, "#ffdf9a");
    andes(c, SAND, 74, this.far * 0.05, "#d98f58", "#f7cf94");
    for (const [amp, y, k, color] of [[10, SAND - 16, 0.25, "#e8a05a"], [7, SAND - 5, 0.55, "#dd9048"]] as const) { c.fillStyle = color; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 12) c.lineTo(x, y + Math.sin((x + this.far * k) * 0.021) * amp); c.lineTo(W, H); c.fill(); }
    box(c, 0, SAND, W, H - SAND, "#c97f3e", 0); for (let k = 0; k < 26; k++) dot(c, ((k * 83 - this.far) % 520 + 520) % 520 - 20, SAND + 16 + (k * 47) % 116, 2 + k % 3, "rgba(255,214,150,.4)", 0.5);
    for (const o of this.things) if (o.kind === "seed") { dot(c, o.x, o.y, 11, "rgba(255,236,170,.45)"); dot(c, o.x, o.y, 7, "#c9508a"); dot(c, o.x - 2, o.y - 2, 2.4, "#ffd9a0"); } else { dot(c, o.x, o.y, o.r, "#6e4a34", 0.9); dot(c, o.x - o.r * 0.25, o.y - o.r * 0.25, o.r * 0.6, "#8a6146", 0.8); }
    for (let k = 26; k > 0; k--) { const y = this.trail[Math.min(59, k * 2)], x = 150 - k * 11, r = 19 - k * 0.4; dot(c, x, y, r, k % 3 ? "#5f8f6a" : "#d9b45a"); dot(c, x + 3, y - r * 0.95, r * 0.42, "#8a3f2f", 1.5); }
    if (this.safe <= 0 || Math.sin(t * 30) > -0.2) { const y = this.y; for (const k of [0, 1, 2, 3]) dot(c, 136 - k * 5, y - 18 + k * 7, 9, "#8a3f2f"); dot(c, 154, y, 23, "#6a9d75"); dot(c, 172, y + 6, 14, "#7fb08a", 0.7); dot(c, 162, y - 8, 6, CREAM); dot(c, 164, y - 8, 3, INK); dot(c, 180, y + 3, 1.8, INK); c.strokeStyle = "#3f5f4a"; c.lineWidth = 2.4; c.beginPath(); c.arc(168, y + 6, 10, 0.3, 1.8); c.stroke(); critter(c, 140, y - 33, 17, "#c3ae90", "#4a5f7a"); beam(c, 146, y - 26, 162, y - 12, "#fff0c0", 1.4); }
    if (Math.abs(this.y - SAND) < 20) for (let k = 0; k < 7; k++) dot(c, 140 - k * 9 + Math.sin(t * 20 + k) * 4, SAND - 4 - Math.abs(Math.sin(t * 11 + k)) * 20, 4, "rgba(255,222,160,.75)");
    if (this.roar > 4.6) for (const r of [60, 120, 180]) { c.strokeStyle = "rgba(255,248,220,.7)"; c.lineWidth = 5; c.beginPath(); c.arc(160, this.y, r * (1.3 - (this.roar - 4.6)), -0.6, 0.6); c.stroke(); }
    if (this.bonus > 0) text(c, "¡Saltazo! +4", 170, 60, 20, "#fff8e0");
    text(c, "♥".repeat(Math.max(0, this.lives)), 14, 20, 20, "#c23a2a", "left"); text(c, `${Math.max(0, Math.ceil(this.left))} s`, 240, 20, 17); text(c, `${this.score}`, 466, 20, 21, INK, "right");
  }
}

const RIVALS = [{ name: "Aprendiz Hollín", hp: 5, wind: 0.95, color: "#ff5a4a" }, { name: "Capitana Humareda", hp: 7, wind: 0.74, color: "#ff8a3a" }, { name: "Don Tizne", hp: 9, wind: 0.6, color: "#e03a5a" }] as const;
/** «Duelo de faroleros»: leer el golpe, pararlo a su altura y responder. */
export class Saber extends Movie {
  readonly title = "DUELO DE FAROLEROS"; readonly line = "Puerto sin luz, noche cerrada. Alguien tiene que encenderlo.";
  readonly help = "Pon tu farol a la altura de la suya: palanca arriba, al medio o abajo. Tras parar, ¡golpea!"; action = "Golpe";
  duel = 0; hp: number = RIVALS[0].hp; lives = 5; state: "wait" | "wind" | "open" = "wait"; clock = 1.1; high = 1; guard = 1; slip = 0; spark = 0; swing = 0; left = 90; feint = false; pause = 0.8;
  protected scene(dt: number, i: FlatInput): Cue {
    if ((this.left -= dt) <= 0) { this.over = true; this.ending = "Se acabó la parafina."; return "bad"; }
    this.slip -= dt; this.spark -= dt; this.swing -= dt; if (this.pause > 0) { this.pause -= dt; return null; }
    const foe = RIVALS[this.duel]; let cue: Cue = null; this.guard = i.y > 0.4 ? 2 : i.y < -0.4 ? 0 : 1; this.clock -= dt;
    if (i.tap) {
      this.swing = 0.2;
      if (this.state === "open") {
        this.hp--; this.score += 3; this.spark = 0.25; cue = "good"; this.state = "wait"; this.clock = 0.45 + this.random() * 0.4;
        if (this.hp <= 0) { this.score += 5; this.duel++; if (this.duel >= RIVALS.length) { this.duel = 2; this.over = true; this.score += this.lives * 2; this.ending = "El puerto vuelve a tener luz."; return "good"; } this.hp = RIVALS[this.duel].hp; this.lives = Math.min(5, this.lives + 1); this.pause = 1.4; this.clock = 1; }
        return cue;
      }
      this.slip = 0.42;
    }
    if (this.clock > 0) {
      // Los dos últimos amagan: cambian de altura a mitad del gesto.
      if (this.state === "wind" && this.feint && this.clock < foe.wind * 0.55) { this.feint = false; this.high = (this.high + 1 + Math.floor(this.random() * 2)) % 3; this.clock += 0.16; }
      return cue;
    }
    if (this.state === "wait") { this.state = "wind"; this.high = Math.floor(this.random() * 3); this.clock = foe.wind; this.feint = this.duel > 0 && this.random() < 0.3; }
    else if (this.state === "wind") {
      this.spark = 0.25;
      if (this.guard === this.high && this.slip <= 0) { this.score += 1; this.state = "open"; this.clock = 0.85 - this.duel * 0.12; cue = "tick"; }
      else { this.lives--; this.state = "wait"; this.clock = 0.9; cue = "bad"; if (this.lives <= 0) { this.over = true; this.ending = "La oscuridad gana… por hoy."; } }
    } else { this.state = "wait"; this.clock = 0.4 + this.random() * 0.4; }
    return cue;
  }
  protected film(c: Pen) {
    const foe = RIVALS[this.duel]; box(c, 0, 0, W, H, "#1c2140", 0); for (let k = 0; k < 46; k++) dot(c, (k * 97) % W, (k * k * 31) % 170, k % 5 ? 1 : 2, "#dfe6ff"); dot(c, 392, 70, 34, "#8a93b8"); dot(c, 380, 60, 8, "#747da3"); dot(c, 404, 82, 5, "#747da3");
    for (let k = 0; k < 6; k++) { box(c, k * 92 - 14, 96, 14, 130, "#39406a", 3); box(c, k * 92 - 11, 104, 3, 112, k % 2 ? "#7fd8e8" : "#59618f", 1); } box(c, 0, 220, W, 80, "#2b3054", 0); box(c, 0, 220, W, 4, "#7fd8e8", 0); for (let k = 0; k < 7; k++) { c.strokeStyle = "rgba(127,216,232,.22)"; c.lineWidth = 2; c.beginPath(); c.moveTo(240 + (k - 3) * 40, 224); c.lineTo(240 + (k - 3) * 130, H); c.stroke(); }
    const tip = (line: number) => [-58, -16, 30][2 - line], hot = this.state === "wind" ? 1 - this.clock / foe.wind : 0;
    const ax = 176 + (this.swing > 0 ? 34 : 0), ay = 196; shade(c, ax, 236, 34); critter(c, ax, ay, 40, "#c3ae90", "#7a5f45"); const down = this.slip > 0 && this.state !== "open"; if (this.swing > 0) pole(c, ax + 26, ay + 6, ax + 92, ay - 6, "#ffd27a"); else pole(c, ax + 26, ay + 8, ax + 58, ay + (down ? 34 : tip(this.guard)), "#ffd27a");
    const lunge = this.state === "wind" ? -10 + hot * 10 : this.state === "open" ? 16 : 0, bx = 312 + lunge; shade(c, bx, 236, 38); box(c, bx - 28, ay - 6, 56, 52, "#14121e", 16); critter(c, bx, ay - 4, 44, "#5e5866", "#231f30", "point"); for (const s of [-1, 1]) dot(c, bx + s * 11, ay - 20, 4, foe.color);
    if (this.state === "open") pole(c, bx - 28, ay + 14, bx - 6, ay + 46, foe.color); else pole(c, bx - 28, ay + 8, bx - 62 - hot * 8, ay + (this.state === "wind" ? tip(this.high) : -2), foe.color, 1 + hot * 0.35);
    if (this.state === "open") text(c, "¡AHORA!", bx, ay - 74, 22, "#ffef9a"); if (this.spark > 0) for (let k = 0; k < 9; k++) dot(c, 244 + Math.cos(k * 0.7) * (0.3 - this.spark) * 190, ay - 6 + Math.sin(k * 0.7) * (0.3 - this.spark) * 190, 3, "#fff8c0");
    for (const k of [0, 1, 2]) { dot(c, 30, 214 - k * 34, 12, k === this.guard ? "#ffd27a" : "rgba(255,255,255,.16)"); if (this.state === "wind" && k === this.high) { c.strokeStyle = foe.color; c.lineWidth = 4; c.beginPath(); c.arc(30, 214 - k * 34, 16, 0, 6.3); c.stroke(); } }
    text(c, "♥".repeat(Math.max(0, this.lives)), 14, 20, 18, "#ff7a6a", "left"); text(c, foe.name, 330, 16, 14, CREAM); bar(c, 250, 28, 160, 8, this.hp / foe.hp, foe.color); text(c, `${this.score}`, 466, 20, 21, CREAM, "right"); if (this.pause > 0) text(c, `Duelo ${this.duel + 1}`, 240, 110, 32, "#ffef9a");
  }
}

const LANES = [148, 182, 216, 250];
/** «Cabritas a la fuga»: persecución por la avenida, con sirena y mucho tráfico. */
export class Chase extends Movie {
  readonly title = "CABRITAS A LA FUGA"; readonly line = "Se robaron las cabritas. Nadie roba las cabritas.";
  readonly help = "Palanca: acelera y esquiva. Alcanza la furgoneta en su misma pista. Botón: sirena que abre paso."; action = "Sirena";
  y = LANES[2]; gap = 290; van = { y: LANES[1], to: LANES[1], think: 1 }; stun = 0; siren = 0; left = 75; far = 0; caught = 0; glad = 0;
  cars: Array<{ x: number; y: number; v: number; tone: string; kind: "car" | "peel"; off: number }> = []; private next = 0.8; private drop = 3;
  override get rest() { return Math.max(0, this.siren) / 6; }
  protected scene(dt: number, i: FlatInput): Cue {
    if ((this.left -= dt) <= 0) { this.over = true; this.ending = this.caught ? "¡Cabritas a salvo!" : "Se escaparon por la autopista."; return "good"; }
    let cue: Cue = null; const { van } = this, pace = 250 + this.caught * 14; this.stun -= dt; this.siren -= dt; this.glad -= dt; const go = this.stun <= 0; this.far += (go ? pace : pace * 0.45) * dt;
    if (go) this.y = clamp(this.y - i.y * 170 * dt, LANES[0] - 4, LANES[3] + 6);
    this.gap = clamp(this.gap + (go ? 7 + this.caught * 2 - Math.max(0, i.x) * 46 - Math.min(0, i.x) * 40 : 60) * dt, 40, 330);
    if ((van.think -= dt) <= 0) { van.think = 1.5 + this.random() * 1.6; van.to = LANES[Math.floor(this.random() * 4)]; } van.y += clamp(van.to - van.y, -70 * dt, 70 * dt);
    if ((this.next -= dt) <= 0) { this.next = 0.72 + this.random() * 0.5; this.cars.push({ x: W + 50, y: LANES[Math.floor(this.random() * 4)], v: 90 + this.random() * 50, tone: this.pick(["#f2c14e", "#5fa3cf", "#8fc46a", "#e88aa0", "#b79ae0"]), kind: "car", off: 0 }); }
    if ((this.drop -= dt) <= 0) { this.drop = 2.6 + this.random() * 2; this.cars.push({ x: 104 + this.gap, y: van.y, v: 0, tone: "#ffd24a", kind: "peel", off: 0 }); }
    if (i.tap && this.siren <= 0) { this.siren = 6; for (const o of this.cars) if (o.x < 400) o.off = o.y < 199 ? -1 : 1; cue = "good"; }
    for (const o of this.cars) { o.x -= (pace - o.v) * dt; if (o.off) o.y += o.off * 130 * dt; if (go && Math.abs(o.x - 104) < (o.kind === "car" ? 44 : 26) && Math.abs(o.y - this.y) < 21) { o.x = -99; this.stun = 0.7; cue = "bad"; } }
    this.cars = this.cars.filter((o) => o.x > -60 && o.y > 136 && o.y < 266);
    if (this.gap <= 66 && Math.abs(van.y - this.y) < 22) { this.caught++; this.score += 20; this.gap = 300; this.glad = 1.4; van.to = LANES[Math.floor(this.random() * 4)]; cue = "good"; }
    return cue;
  }
  protected film(c: Pen) {
    const { t, far } = this; box(c, 0, 0, W, H, "#9edbe8", 0); dot(c, 70, 46, 20, "#fff3c0"); for (let k = 0; k < 3; k++) cloud(c, ((k * 210 - far * 0.04) % 640 + 640) % 640 - 60, 40 + k * 14, 24); andes(c, 126, 86, far * 0.06, "#8fb9c9", "#f4fbfd");
    for (const [n, span, slow, tones] of [[9, 66, 0.2, ["#8fb0c8", "#a5bdd0"]], [8, 84, 0.45, ["#e8a878", "#d98aa0", "#8fc4a0", "#c9a7e4"]]] as const) for (let k = 0; k < n; k++) { const x = ((k * span - far * slow) % (n * span) + n * span) % (n * span) - span, h = 44 + ((k * 29) % 34) - (slow < 0.3 ? -16 : 0); box(c, x, 128 - h, span - 12, h + 4, tones[k % tones.length], 7); if (slow > 0.3) { for (const s of k % 2 ? [-1, 1] : []) dot(c, x + (span - 12) / 2 + s * 16, 126 - h, 8, tones[k % tones.length]); for (let j = 0; j < 4; j++) box(c, x + 12 + (j % 2) * 26, 138 - h + Math.floor(j / 2) * 18, 13, 10, "rgba(255,246,214,.85)", 3); } }
    box(c, 0, 126, W, 150, "#6d6f7c", 0); box(c, 0, 122, W, 8, "#d9d2c0", 0); box(c, 0, 272, W, 28, "#8fbf6a", 0); box(c, 0, 270, W, 5, "#d9d2c0", 0); for (const y of [165, 199, 233]) for (let k = 0; k < 9; k++) box(c, ((k * 60 - far) % 540 + 540) % 540 - 40, y - 1.5, 30, 3, "rgba(255,255,255,.6)", 1);
    const auto = (x: number, y: number, tone: string, w = 62) => { shade(c, x, y + 13, w * 0.55); box(c, x - w / 2, y - 8, w, 20, tone, 8); box(c, x - w * 0.26, y - 20, w * 0.5, 16, tone, 7); box(c, x - w * 0.2, y - 17, w * 0.38, 10, "#dff3f8", 4); for (const s of [-1, 1]) { dot(c, x + s * w * 0.3, y + 12, 7, "#2f2a33"); dot(c, x + s * w * 0.3, y + 12, 3, "#c9c4bc"); } };
    const draw: Array<[number, () => void]> = this.cars.map((o) => [o.y, () => { if (o.kind === "car") { auto(o.x, o.y, o.tone, 54); critter(c, o.x, o.y - 15, 8, "#b99468", o.tone, "round"); } else { dot(c, o.x, o.y + 6, 9, "#ffd24a", 0.4); dot(c, o.x, o.y + 2, 4, "#e0a82a"); } }]);
    draw.push([this.van.y, () => { const x = 104 + this.gap, y = this.van.y + Math.sin(t * 22); shade(c, x, y + 14, 44); box(c, x - 40, y - 32, 62, 44, "#5a4f78", 8); box(c, x + 12, y - 18, 30, 30, "#6e6190", 8); box(c, x + 22, y - 14, 15, 12, "#dff3f8", 4); text(c, "CABRITAS", x - 9, y - 12, 10, "#ffd9a0"); for (const s of [-24, 26]) dot(c, x + s, y + 13, 8, "#2f2a33"); critter(c, x - 26, y - 40, 11, "#8a8594", "#3a3448", "point"); for (let k = 0; k < 4; k++) dot(c, x - 48 - k * 8, y - 30 + Math.sin(t * 9 + k * 2) * 8, 3, "#fff6d8"); }]);
    draw.push([this.y, () => { const y = this.y + (this.stun > 0 ? Math.sin(t * 40) * 3 : 0); auto(104, y, "#e8503a", 68); critter(c, 98, y - 20, 11, "#c3ae90", "#2f5066"); critter(c, 114, y - 19, 10, "#d98a52", "#4f8a5a", "point"); const blink = this.siren > 4.6 && Math.sin(t * 26) > 0; dot(c, 106, y - 34, 5, blink ? "#fff" : "#4fa3e0"); if (this.siren > 4.6) for (const r of [30, 52]) { c.strokeStyle = blink ? "rgba(255,120,110,.7)" : "rgba(110,180,255,.7)"; c.lineWidth = 3; c.beginPath(); c.arc(106, y - 34, r, 0, 6.3); c.stroke(); } if (this.stun <= 0) for (let k = 0; k < 3; k++) box(c, 40 - k * 16 - (t * 160) % 14, y - 6 + k * 7, 22, 2, "rgba(255,255,255,.6)", 1); }]);
    draw.sort((a, b) => a[0] - b[0]).forEach(([, go]) => go()); if (this.glad > 0) text(c, "¡Cabritas recuperadas! +20", 240, 92, 22, "#fff8d0");
    box(c, 0, 0, W, 30, "rgba(255,248,232,.9)", 0); text(c, `${Math.ceil(this.left)} s`, 16, 16, 16, INK, "left"); text(c, "Distancia", 170, 16, 13); bar(c, 208, 11, 130, 10, 1 - (this.gap - 40) / 290, "#e8503a"); text(c, `${this.score}`, 466, 16, 20, INK, "right");
  }
}

const TOWER = 100;
/** «La trenza infinita»: subir a la torre agarrándose bien cuando sopla. */
export class Braid extends Movie {
  readonly title = "LA TRENZA INFINITA"; readonly line = "Cien metros de pelo y ni una escalera.";
  readonly help = "Mantén el botón para trepar. Muévete para esquivar. Cuando sople el viento, ¡suelta el botón y agárrate!"; action = "Trepar";
  high = 0; x = 0; stun = 0; left = 70; gust = 0; warn = 0; calm = 6; climb = 0; dir = 1;
  things: Array<{ x: number; up: number; kind: number }> = []; private next = 1.4;
  protected scene(dt: number, i: FlatInput): Cue {
    let cue: Cue = null; this.stun -= dt; const go = this.stun <= 0;
    if ((this.left -= dt) <= 0) { this.over = true; this.ending = `${Math.floor(this.high)} metros de trenza.`; return "good"; }
    if (this.warn > 0) { if ((this.warn -= dt) <= 0) this.gust = 1.3; } else if (this.gust > 0) { if ((this.gust -= dt) <= 0) this.calm = 4 + this.random() * 4; } else if ((this.calm -= dt) <= 0) { this.warn = 0.95; this.dir = this.random() < 0.5 ? -1 : 1; }
    if (go) this.x = clamp(this.x + (Math.abs(i.x) > 0.2 ? i.x : 0) * 2.6 * dt, -1, 1);
    const pull = go && i.held; this.climb += pull ? dt : 0;
    if (pull && this.gust > 0 && this.gust < 1.1) { this.stun = 0.8; this.gust = 0.01; this.high = Math.max(0, this.high - 7); return "bad"; }
    if (pull) this.high += 2.9 * dt; this.score = Math.floor(this.high);
    if ((this.next -= dt) <= 0) { this.next = Math.max(0.55, 1.25 - this.high * 0.006) + this.random() * 0.5; if (this.high > 3) this.things.push({ x: [-0.85, 0, 0.85][Math.floor(this.random() * 3)], up: this.high + 22, kind: Math.floor(this.random() * 3) }); }
    for (const o of this.things) { o.up -= (8.5 + this.high * 0.03) * dt; if (go && Math.abs(o.up - this.high - 0.6) < 1.1 && Math.abs(o.x - this.x) < 0.42) { o.up = -99; this.stun = 0.8; this.high = Math.max(0, this.high - 5); cue = "bad"; } }
    this.things = this.things.filter((o) => o.up > this.high - 9 && o.up > -9);
    if (this.high >= TOWER) { this.score = TOWER + Math.floor(this.left); this.over = true; this.ending = "«¿Y no viste la escalera de atrás?»"; return "good"; }
    return cue;
  }
  protected film(c: Pen) {
    const { t, high } = this, k = Math.min(1, high / TOWER), Y = (m: number) => 214 - (m - high) * 12, sway = Math.sin(t * 1.4) * 3 + (this.gust > 0 ? this.dir * 13 : 0);
    box(c, 0, 0, W, H, "#f7c9a8", 0); c.globalAlpha = k; box(c, 0, 0, W, H, "#6f7fc0", 0); c.globalAlpha = 1; andes(c, 268 + high * 0.5, 120, 40, "#a88ab0", "#fbeef0"); box(c, 0, 267 + high * 0.5, W, 60, "#a88ab0", 0); for (let n = 0; n < 5; n++) cloud(c, (n * 131 + t * 7) % 580 - 50, ((n * 97 + high * 5) % 380) - 40, 26);
    if (high > 45) for (let n = 0; n < 9; n++) { const y = (n * 71 + high * 7) % 340 - 20, x = (n * 157) % W; dot(c, x, y, 7, "rgba(255,220,130,.45)", 1.3); box(c, x - 4, y - 6, 8, 11, "#ffcf6a", 3); }
    box(c, 138, -10, 204, H + 20, "#d9c8b4", 0); box(c, 138, -10, 26, H + 20, "#c2ae98", 0); box(c, 318, -10, 24, H + 20, "#e6d8c6", 0);
    for (let m = Math.floor(high / 2) * 2 - 8; m < high + 20; m += 2) for (let n = 0; n < 4; n++) box(c, 146 + n * 50 + (m / 2 % 2 ? 24 : 0), Y(m), 34, 11, (n + m) % 5 ? "#cdbba5" : "#bfab94", 4); for (let m = Math.floor(high / 14) * 14; m < high + 28; m += 14) { box(c, 214, Y(m + 6), 52, 44, "#7a6a80", 20); box(c, 220, Y(m + 6) + 6, 40, 38, "#ffe0a0", 16); box(c, 238, Y(m + 6) + 6, 4, 38, "#7a6a80", 1); }
    if (Y(TOWER) > -120) { const y = Y(TOWER); box(c, 120, y - 34, 240, 40, "#b08a6a", 8); c.fillStyle = "#7a5ac0"; c.beginPath(); c.moveTo(116, y - 34); c.lineTo(240, y - 150); c.lineTo(364, y - 34); c.fill(); critter(c, 240, y - 52, 24, "#e8c48a", "#9a6ac0", "long"); }
    for (const s of [-1, 0, 1]) for (let n = -3; n < 20; n++) { const y = H + 10 - n * 18 + (high * 12) % 18, x = 240 + s * 70 + sway * (1 - y / 420); dot(c, x + (n % 2 ? 4 : -4), y, 11, n % 2 ? "#f2c14e" : "#e0a838", 1); if (((n + Math.floor(high * 12 / 18)) % 7 + 7) % 7 === 0) dot(c, x, y, 5, "#f08aa8"); }
    for (const o of this.things) { const x = 240 + o.x * 82, y = Y(o.up); if (o.kind === 0) { box(c, x - 11, y - 8, 22, 20, "#c9683f", 5); dot(c, x, y - 12, 9, "#6fae5c"); } else if (o.kind === 1) { dot(c, x, y, 13, "#4a4a55"); dot(c, x, y, 9, "#6a6a78"); box(c, x + 10, y - 3, 20, 6, "#4a4a55", 3); } else { box(c, x - 13, y - 9, 26, 18, "#8f5fb0", 4); box(c, x - 10, y - 6, 20, 3, CREAM, 1); } if (y < 44) text(c, "▼", x, 48, 16, "#c23a2a"); }
    const x = 240 + this.x * 72 + sway * 0.6, reach = Math.sin(this.climb * 11); for (const s of [-1, 1]) { c.strokeStyle = "#c3ae90"; c.lineWidth = 9; c.lineCap = "round"; c.beginPath(); c.moveTo(x + s * 13, 216); c.lineTo(x + s * 6, 178 + s * reach * 11); c.stroke(); } critter(c, x, 218, 27, "#c3ae90", this.stun > 0 ? "#8a8594" : "#4f8a5a");
    if (this.warn > 0) { box(c, 118, 76, 244, 34, "#4a3b52", 12); text(c, "¡Viene viento! Suelta", 240, 94, 20, "#fff8d0"); } if (this.gust > 0) { box(c, 156, 76, 168, 34, "#4a3b52", 12); text(c, "¡Agárrate!", 240, 94, 22, "#fff8d0"); for (let n = 0; n < 9; n++) box(c, ((n * 77 + this.dir * t * 640) % 560 + 560) % 560 - 40, 60 + n * 24, 60, 3, "rgba(255,255,255,.7)", 2); }
    box(c, 8, 8, 104, 30, "rgba(255,248,232,.9)", 9); text(c, `${Math.floor(high)} m`, 60, 24, 18); box(c, 382, 8, 90, 30, "rgba(255,248,232,.9)", 9); text(c, `${Math.max(0, Math.ceil(this.left))} s`, 427, 24, 17); box(c, 456, 60, 10, 200, "rgba(255,248,232,.6)", 5); dot(c, 461, 256 - k * 190, 9, "#4f8a5a");
  }
}
