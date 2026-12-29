import * as THREE from "three";
import type { ActivityHud } from "../rules/campActivities";
import { createHero, HERO_CLOSE_UP, type HeroRig } from "../actors/hero";
import { Arcade, pick, rand, type ArcadeHost } from "./stage";

/**
 * Virus en la red: un laberinto de servidores. Se recogen los datos sueltos
 * mientras cuatro virus persiguen, cada uno a su manera. El cortafuegos los
 * vuelve inofensivos un rato: entonces se los persigue a ellos.
 */
export const MAZE = [
  "###################",
  "#o.......#.......o#",
  "#.##.###.#.###.##.#",
  "#.................#",
  "#.##.#.#####.#.##.#",
  "#....#...#...#....#",
  "####.###.#.###.####",
  "    .#.......#.    ",
  "####.#.##-##.#.####",
  "#......#GGG#......#",
  "#.##.#.#####.#.##.#",
  "#..#.#...P...#.#..#",
  "##.#.###.#.###.#.##",
  "#o...............o#",
  "###################",
] as const;
export const COLS = MAZE[0].length;
export const ROWS = MAZE.length;
export const VIRUS = { count: 4, lives: 3, speed: 5.4, foe: 3.8, scared: 8, ready: 1.6 };
export type Dir = 0 | 1 | 2 | 3;
/** Arriba, derecha, abajo, izquierda. */
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;
const wrap = (c: number) => (c + COLS) % COLS;
export const cellAt = (c: number, r: number) => MAZE[r]?.[wrap(c)] ?? "#";
/** Los virus pueden cruzar la puerta de su guarida; quien juega, no. */
export const open = (c: number, r: number, virus = false) => { const ch = cellAt(c, r); return ch !== "#" && (virus || ch !== "-" && ch !== "G"); };
/** Puntos por cada virus seguido con el mismo cortafuegos. */
export const chain = (n: number) => 10 * 2 ** Math.min(3, n);
/** Por dónde tirar para acercarse a `goal` sin dar media vuelta. */
export function route(c: number, r: number, dir: Dir, goal: { c: number; r: number }): Dir {
  let best: Dir | null = null, far = Infinity;
  for (const d of [0, 3, 2, 1] as const) {
    if (d === (dir + 2) % 4) continue;
    const [x, y] = [c + STEP[d][0], r + STEP[d][1]];
    // Una vez fuera, no se vuelve a la guarida.
    if (!open(x, y, true) || cellAt(x, y) === "-" && d === 2) continue;
    const away = (wrap(x) - goal.c) ** 2 + (y - goal.r) ** 2;
    if (away < far) { far = away; best = d; }
  }
  return best ?? ((dir + 2) % 4) as Dir;
}

interface Walker { c: number; r: number; dir: Dir; t: number; moving: boolean }
interface Foe extends Walker { kind: number; mesh: THREE.Group; calm: THREE.Group; out: number; scared: boolean; home: number }
const CORNERS = [{ c: 17, r: 1 }, { c: 1, r: 1 }, { c: 17, r: 13 }, { c: 1, r: 13 }];
const FOE_COLORS = ["#e2453f", "#e86fb0", "#4fc3d9", "#f0a13a"];

export class VirusMaze extends Arcade {
  readonly id = "maze" as const;
  readonly me: Walker = { c: 9, r: 11, dir: 3, t: 0, moving: false };
  readonly foes: Foe[] = [];
  private want: Dir | null = null;
  readonly loot = new Map<string, { big: boolean; x: number; z: number }>();
  private bitDots: THREE.InstancedMesh;
  private shields: Array<{ key: string; mesh: THREE.Group }> = [];
  private hero: HeroRig;
  private lives = VIRUS.lives;
  private level = 1;
  private score = 0;
  private fear = 0;
  private caught = 0;
  private wait = VIRUS.ready;
  private clock = 0;
  private turn = Math.PI;
  private cheese: { mesh: THREE.Group; left: number } ;
  private cheeseAt = 14;
  private blip = 0;

  constructor(host: ArcadeHost) {
    super(host, "#171a2c", [34, 70]);
    this.frame = { v: 40, h: 57 };
    const { builder: b } = host;
    this.bake((g) => {
      b.box(g, 0, -0.1, 0, COLS + 14, 0.2, ROWS + 14, "#1c2036");
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const { x, z } = this.spot(c, r);
        const ch = cellAt(c, r);
        if (ch !== "#") { b.box(g, x, 0.01, z, 0.94, 0.03, 0.94, ch === "G" ? "#4a2440" : (c + r) % 2 ? "#2c3352" : "#293049", false); if (ch === "-") b.box(g, x, 0.25, z, 1, 0.08, 0.12, "#e86fb0"); continue; }
        // Armario de servidores: solo se pinta la cara que da a un pasillo.
        const near = (dc: number, dr: number) => r + dr >= 0 && r + dr < ROWS && c + dc >= 0 && c + dc < COLS && cellAt(c + dc, r + dr) !== "#";
        b.box(g, x, 0.36, z, 1, 0.72, 1, "#3d4a7a"); b.box(g, x, 0.74, z, 0.86, 0.05, 0.86, "#53639c");
        if ((c * 7 + r * 3) % 4 === 0) for (let i = 0; i < 3; i++) b.box(g, x - 0.24 + i * 0.24, 0.775, z, 0.1, 0.03, 0.5, "#2c3557", false);
        if (near(0, 1)) { b.box(g, x, 0.36, z + 0.505, 0.84, 0.56, 0.03, "#262c4a", false); for (let i = 0; i < 6; i++) b.box(g, x - 0.3 + (i % 3) * 0.3, 0.24 + Math.floor(i / 3) * 0.24, z + 0.53, 0.12, 0.07, 0.02, ["#7dffb0", "#5fd0ff", "#7dffb0", "#ffd24a", "#7dffb0", "#ff6f7f"][(i * 5 + c * 3 + r) % 6], false); }
        for (const [dc, dr, w, d] of [[1, 0, 0.05, 1], [-1, 0, 0.05, 1], [0, 1, 1, 0.05], [0, -1, 1, 0.05]] as const) if (near(dc, dr)) b.box(g, x + dc * 0.49, 0.75, z + dr * 0.49, w, 0.06, d, "#5fd0ff", false);
      }
    });
    this.bitDots = new THREE.InstancedMesh(this.keep(new THREE.OctahedronGeometry(0.11, 0)), this.keep(new THREE.MeshBasicMaterial({ color: "#9dffc4", fog: false })), COLS * ROWS);
    this.bitDots.frustumCulled = false;
    this.scene.add(this.bitDots);
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (cellAt(c, r) === "o") {
      const mesh = this.bake((g) => { const s = b.sphere(g, 0, 0, 0, 0.3, "#ff9a3d", 1.1); s.scale.z *= 0.4; b.sphere(g, 0, 0.02, 0.09, 0.19, "#ffe08a", 1.1).scale.z *= 0.4; b.hoop(g, 0, 0, 0, 0.38, 0.035, "#fff6e4"); });
      this.shields.push({ key: `${c},${r}`, mesh });
    }
    for (let kind = 0; kind < VIRUS.count; kind++) {
      const mold = (color: string, spike: string, scared: boolean) => this.bake((g) => {
        b.sphere(g, 0, 0.42, 0, 0.32, color);
        for (let i = 0; i < 9; i++) { const a = i * 0.698; const up = i % 3 === 0 ? 0.32 : i % 3 === 1 ? 0.1 : -0.16; b.sphere(g, Math.cos(a) * 0.36, 0.42 + up, Math.sin(a) * 0.36, 0.085, spike); }
        b.sphere(g, 0, 0.8, 0, 0.09, spike);
        for (const s of [-1, 1]) { b.sphere(g, s * 0.13, 0.5, 0.25, 0.115, "#ffffff"); b.sphere(g, s * 0.13, 0.49, 0.34, scared ? 0.035 : 0.06, "#1b1830"); if (!scared) b.box(g, s * 0.13, 0.63, 0.29, 0.17, 0.045, 0.05, spike).rotation.z = s * 0.45; }
        if (scared) for (let i = -2; i <= 2; i++) b.sphere(g, i * 0.06, 0.3 + (i % 2 ? 0.03 : 0), 0.3, 0.028, "#ffffff"); else b.box(g, 0, 0.31, 0.3, 0.16, 0.04, 0.04, "#1b1830");
      });
      this.foes.push({ kind, mesh: mold(FOE_COLORS[kind], ["#8f2430", "#a83f7c", "#2b7f94", "#a8641c"][kind], false), calm: mold("#5468e8", "#aab6ff", true), c: 9, r: 9, dir: 0, t: 0, moving: true, out: 0, scared: false, home: 0 });
    }
    const cheese = this.bake((g) => { const w = b.taper(g, 0, 0.26, 0, 0.36, 0.36, 0.3, "#ffd24a", 3); w.rotation.y = 0.5; b.sphere(g, 0.05, 0.4, 0.05, 0.07, "#e0a92e"); b.sphere(g, -0.1, 0.41, -0.05, 0.05, "#e0a92e"); });
    cheese.visible = false;
    this.cheese = { mesh: cheese, left: 0 };
    this.hero = createHero(host.mobile, host.heroId);
    this.keep(this.hero);
    this.hero.gear(false);
    this.hero.marker.visible = false;
    this.hero.root.scale.setScalar(HERO_CLOSE_UP * 0.82);
    this.scene.add(this.hero.root);
    this.fill();
    this.reset();
    this.camera.position.set(0, 20, 8.6);
    this.camera.lookAt(0, 0, 0.5);
    this.hint = "Recoge todos los datos y huye de los virus.";
    this.tell("Tronco", "Se nos ha colado un virus. Bueno, cuatro. Recoge los datos antes que ellos.");
  }
  private spot(c: number, r: number) { return { x: c - (COLS - 1) / 2, z: r - (ROWS - 1) / 2 }; }
  private fill() {
    this.loot.clear();
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) { const ch = cellAt(c, r); if (ch === "." || ch === "o") this.loot.set(`${c},${r}`, { big: ch === "o", ...this.spot(c, r) }); }
  }
  private reset() {
    Object.assign(this.me, { c: 9, r: 11, dir: 3, t: 0, moving: false });
    this.want = null;
    this.wait = VIRUS.ready;
    this.fear = this.clock = 0;
    this.foes.forEach((f, i) => Object.assign(f, i ? { c: 7 + i, r: 9, dir: 0, out: i * 6 } : { c: 9, r: 7, dir: 3, out: 0 }, { t: 0, scared: false, home: 0, moving: true }));
  }

  protected play(dt: number) {
    const { me, input } = this;
    // La última dirección pedida se recuerda hasta el próximo cruce.
    const { x, y } = input.move;
    if (Math.max(Math.abs(x), Math.abs(y)) > 0.35) this.want = Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 0 : 2;
    if (!this.over) {
      if (this.wait > 0) this.wait -= dt;
      else {
        this.clock += dt;
        this.fear = Math.max(0, this.fear - dt);
        if (!this.fear) { this.caught = 0; for (const f of this.foes) f.scared = false; }
        this.walk(dt);
        for (const f of this.foes) this.chase(f, dt);
        this.snack(dt);
        this.touch();
      }
      if (this.level === 1 && this.score > 25) this.hint = null;
    }
    this.draw(dt);
    me.moving &&= !this.over;
  }
  private walk(dt: number) {
    const { me } = this;
    const can = (d: Dir) => open(me.c + STEP[d][0], me.r + STEP[d][1]);
    // Media vuelta, en cualquier momento.
    if (this.want !== null && me.moving && this.want === (me.dir + 2) % 4 && me.t > 0) { me.c = wrap(me.c + STEP[me.dir][0]); me.r += STEP[me.dir][1]; me.dir = this.want; me.t = 1 - me.t; }
    if (!me.moving) { if (this.want !== null && can(this.want)) { me.dir = this.want; me.moving = true; me.t = 0; } else return; }
    me.t += dt * (VIRUS.speed + Math.min(1, (this.level - 1) * 0.15));
    while (me.t >= 1 && me.moving) {
      me.t -= 1;
      me.c = wrap(me.c + STEP[me.dir][0]); me.r += STEP[me.dir][1];
      this.eat();
      if (this.wait > 0) return;
      if (this.want !== null && can(this.want)) me.dir = this.want;
      else if (!can(me.dir)) { me.moving = false; me.t = 0; }
    }
  }
  private eat() {
    const key = `${this.me.c},${this.me.r}`;
    const bit = this.loot.get(key);
    if (!bit) return;
    this.loot.delete(key);
    this.score += bit.big ? 5 : 1;
    if (bit.big) {
      this.fear = Math.max(3, VIRUS.scared - this.level * 0.6);
      this.caught = 0;
      for (const f of this.foes) if (!f.home && f.out <= 0) { f.scared = true; if (f.t < 0.5) { f.c = wrap(f.c + STEP[f.dir][0]); f.r += STEP[f.dir][1]; f.dir = ((f.dir + 2) % 4) as Dir; f.t = 1 - f.t; } }
      this.host.sfx("rescue", 0.6); this.host.buzz(24); this.note("¡Cortafuegos! Ahora huyen ellos.", true, 1.1);
    } else if ((this.blip = 1 - this.blip)) this.host.sfx("click", 0.28);
    if (this.loot.size) return;
    this.score += 50; this.level++;
    this.host.sfx("clear", 0.7);
    this.note(`¡Red limpia! Nivel ${this.level}`, true, 1.8);
    this.fill(); this.reset(); this.wait = 2.2;
  }
  private target(f: Foe): { c: number; r: number } {
    const { me } = this;
    const corner = CORNERS[f.kind];
    // Cada cierto rato se dispersan: un respiro.
    if (this.clock % 20 < 6) return corner;
    if (f.kind === 0) return me;
    if (f.kind === 1) return { c: me.c + STEP[me.dir][0] * 4, r: me.r + STEP[me.dir][1] * 4 };
    if (f.kind === 2) return Math.hypot(me.c - f.c, me.r - f.r) > 6 ? me : corner;
    return Math.random() < 0.55 ? me : { c: Math.floor(rand(0, COLS)), r: Math.floor(rand(0, ROWS)) };
  }
  private chase(f: Foe, dt: number) {
    if (f.home > 0) { if ((f.home -= dt) <= 0) Object.assign(f, { c: 9, r: 9, dir: 0, t: 0, scared: false }); return; }
    if (f.out > 0) { if ((f.out -= dt) <= 0) Object.assign(f, { c: 9, r: 9, dir: 0, t: 0 }); return; }
    const inside = cellAt(f.c, f.r) === "G" || cellAt(f.c, f.r) === "-";
    f.t += dt * (f.scared ? VIRUS.foe * 0.58 : Math.min(VIRUS.speed + 0.9, VIRUS.foe + (this.level - 1) * 0.4));
    if (f.t < 1) return;
    f.t -= 1;
    f.c = wrap(f.c + STEP[f.dir][0]); f.r += STEP[f.dir][1];
    const goal = inside ? { c: 9, r: 5 } : f.scared ? { c: Math.floor(rand(0, COLS)), r: Math.floor(rand(0, ROWS)) } : this.target(f);
    f.dir = route(f.c, f.r, f.dir, goal);
  }
  private snack(dt: number) {
    const { cheese } = this;
    if (cheese.left <= 0) { if (this.clock > this.cheeseAt) { cheese.left = 9; this.cheeseAt = this.clock + 26; } return; }
    cheese.left -= dt;
    if (this.me.c !== 9 || this.me.r !== 7) return;
    cheese.left = 0; this.score += 25;
    this.host.sfx("cheese", 0.8); this.note("¡Queso! +25");
  }
  private at(w: Walker) { const { x, z } = this.spot(w.c, w.r); const k = w.moving ? w.t : 0; return { x: x + STEP[w.dir][0] * k, z: z + STEP[w.dir][1] * k }; }
  private touch() {
    const p = this.at(this.me);
    for (const f of this.foes) {
      if (f.home > 0 || f.out > 0) continue;
      const q = this.at(f);
      if (Math.hypot(p.x - q.x, p.z - q.z) > 0.55) continue;
      if (f.scared) {
        const won = chain(this.caught++);
        this.score += won; f.scared = false; f.home = 3;
        this.burst(q.x, 0.5, q.z, ["#5468e8", "#aab6ff", "#ffffff"], 16, 3); this.host.sfx("hit", 0.7); this.host.buzz(20); this.note(`¡Virus borrado! +${won}`, true, 0.9);
        continue;
      }
      this.lives--;
      this.burst(p.x, 0.6, p.z, ["#ffd24a", "#fff6e4", FOE_COLORS[f.kind]], 20, 3); this.host.sfx("thud", 0.8); this.host.buzz([50, 40, 80]);
      if (this.lives > 0) { this.note(this.lives === 1 ? "¡Última vida!" : "¡Te pilló!", false, 1.4); this.reset(); return; }
      const record = this.host.keep(this.id, this.score);
      this.finish(`${this.score} puntos, nivel ${this.level}.${record && this.score ? " ¡Récord!" : ""}`, this.score >= 60);
      this.tell("Tronco", this.level > 1 ? "Red limpia y tú con vida. Contratado. Es broma: no hay presupuesto." : pick(["Apaga y enciende. A ti también te funciona.", "Consejo: guarda el cortafuegos para cuando te rodeen."]));
      return;
    }
  }

  private draw(dt: number) {
    const m = new THREE.Matrix4();
    let n = 0;
    const s = 1 + Math.sin(this.time * 5) * 0.12;
    for (const bit of this.loot.values()) if (!bit.big) this.bitDots.setMatrixAt(n++, m.makeScale(s, s, s).setPosition(bit.x, 0.3, bit.z));
    this.bitDots.count = n;
    this.bitDots.instanceMatrix.needsUpdate = true;
    for (const { key, mesh } of this.shields) { const bit = this.loot.get(key); mesh.visible = !!bit; if (bit) { mesh.position.set(bit.x, 0.5 + Math.sin(this.time * 4) * 0.07, bit.z); mesh.rotation.set(-0.6, Math.sin(this.time * 2) * 0.5, 0); } }
    const { cheese, hero, me } = this;
    cheese.mesh.visible = cheese.left > 0;
    if (cheese.left > 0) { const p = this.spot(9, 7); cheese.mesh.position.set(p.x, Math.sin(this.time * 4) * 0.05, p.z); cheese.mesh.rotation.y = this.time; }
    for (const f of this.foes) {
      const gone = f.home > 0;
      // Al acabarse el cortafuegos, parpadean para avisar.
      const blue = f.scared && (this.fear > 2 || Math.sin(this.time * 16) > 0);
      f.mesh.visible = !gone && !blue; f.calm.visible = !gone && blue;
      const p = f.out > 0 ? this.spot(f.c, f.r) : this.at(f);
      for (const mesh of [f.mesh, f.calm]) { mesh.position.set(p.x, 0.06 + Math.abs(Math.sin(this.time * 7 + f.kind)) * 0.1, p.z); mesh.rotation.set(-0.35, Math.atan2(STEP[f.dir][0], STEP[f.dir][1]) * 0.55, Math.sin(this.time * 6 + f.kind * 2) * 0.1); }
    }
    const p = this.at(me);
    const face = Math.atan2(STEP[me.dir][0], STEP[me.dir][1]);
    this.turn += Math.atan2(Math.sin(face - this.turn), Math.cos(face - this.turn)) * Math.min(1, dt * 16);
    hero.root.position.set(p.x, 0.02, p.z);
    hero.root.rotation.y = this.turn;
    hero.animate({ speed: me.moving && this.wait <= 0 ? 1 : 0, spraying: false, heat: false, cheer: this.over && this.score >= 60, blocked: false, dancing: false } as Parameters<HeroRig["animate"]>[0], this.time, dt);
  }
  hud(): ActivityHud { const hud = super.hud(); return this.over ? hud : { ...hud, stick: true, pad: [] }; }
  protected stats() { return [{ label: "Vidas", value: "♥".repeat(Math.max(0, this.lives)) || "0" }, { label: "Nivel", value: String(this.level) }, { label: "Puntos", value: String(this.score) }]; }
  dispose() { this.bitDots.dispose(); super.dispose(); }
}
