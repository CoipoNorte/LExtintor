import * as THREE from "three";
import type { ActivityHud } from "../rules/campActivities";
import { createHero, HERO_CLOSE_UP, type HeroRig } from "../actors/hero";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { LAND_LOOKS } from "../actors/rabbitCast";
import { fly, launch, meet, type Ball, type Court } from "./rally";
import { Arcade, clamp, pick, PETALS, plantTree, rand, type ArcadeHost } from "./stage";

/**
 * Tenis en cancha propia. El joystick mueve; cuatro botones dicen adónde irá la
 * próxima bola y se quedan elegidos: no hay que acertar el instante. La raqueta
 * golpea sola si se llega. Se gana cambiando de lado y pillando a contrapié.
 */
export const COURT: Court = { gravity: 9.8, spring: 0.74, grip: 0.8, radius: 0.11, net: 0.92 };
export const TENNIS = { wide: 3.1, deep: 6.2, run: 5.4, rival: 4.1, reach: 1.32, games: 2 };
export type Shot = "drive" | "lob" | "soft";
export type Aim = "left" | "up" | "down" | "right";
/** Lo que hace cada botón: a los lados, a la esquina; arriba, al fondo; abajo, una dejada junto a la red. */
export const AIMS: Record<Aim, { x: number; shot: Shot; name: string; at: "n" | "s" | "w" | "e"; key: string }> = {
  left: { x: -2.5, shot: "drive", name: "Izquierda", at: "w", key: "←" }, right: { x: 2.5, shot: "drive", name: "Derecha", at: "e", key: "→" },
  up: { x: 0, shot: "lob", name: "Al fondo", at: "n", key: "↑" }, down: { x: 0, shot: "soft", name: "Dejada", at: "s", key: "↓" },
};
/** Probabilidad de que falle quien recibe: lejos de su sitio, a contrapié o con dejadas cuando está al fondo. */
export function lapseOf(aim: Aim, before: Aim | null, goalX: number, it: { x: number; z: number }, rally: number): number {
  const far = Math.max(0, Math.abs(goalX - it.x) - 1.8) * 0.1;
  const trick = aim === "down" ? (it.z < -4.6 ? 0.2 : 0) : aim === "up" ? (it.z > -3.6 ? 0.22 : 0) : 0;
  return Math.min(0.6, 0.03 + far + trick + (before && before !== aim ? 0.11 : 0) + Math.min(0.25, rally * 0.014));
}
/** Adónde cae cada golpe (profundidad) y cuánto tarda. */
export const SHOTS: Record<Shot, { deep: number; time: number; name: string }> = {
  drive: { deep: 4.7, time: 0.98, name: "Fuerte" }, lob: { deep: 5.3, time: 1.75, name: "Globo" }, soft: { deep: 2.1, time: 1.12, name: "Suave" },
};
/** Marcador de un juego, visto desde quien juega. */
export function tennisCall(me: number, them: number): string {
  if (me >= 3 && them >= 3) return me === them ? "Iguales" : me > them ? "Ventaja" : "En contra";
  const names = ["0", "15", "30", "40"];
  return `${names[Math.min(3, me)]} – ${names[Math.min(3, them)]}`;
}
export const wonGame = (a: number, b: number) => a >= 4 && a - b >= 2;

const inside = (x: number, z: number) => Math.abs(x) <= TENNIS.wide + 0.1 && Math.abs(z) <= TENNIS.deep + 0.1;
const LINES = {
  mine: ["¡Eso ha ido con intención!", "¡Vale, vale! Ese me lo apunto para copiarlo.", "¡No llegaba ni con patines!"],
  theirs: ["¡Toma! Digo… perdón. ¡No, no: toma!", "¿Lo has visto? ¿LO HAS VISTO?", "Las piernas, que me van solas."],
  long: ["¡Qué peloteo! ¡No respires todavía!", "¡Otra! ¡Y otra! ¡Mi corazón!"],
};

export class TennisMatch extends Arcade {
  readonly id = "tennis" as const;
  readonly twin = true;
  readonly keys = { ArrowLeft: "left", ArrowUp: "up", ArrowDown: "down", ArrowRight: "right" };
  private hero: HeroRig;
  private rival: RabbitRig;
  private rivalName: string;
  private me = { x: 0, z: 5.2, speed: 0, swing: 0, side: 1 };
  private it = { x: 0, z: -5.4, speed: 0, swing: 0, side: 1, joy: 0, sad: 0 };
  private rackets: THREE.Group[] = [];
  private ball: Ball | null = null;
  private ballMesh: THREE.Mesh;
  private shadow: THREE.Mesh;
  private spot: THREE.Mesh;
  private target: THREE.Mesh;
  private trail: THREE.Mesh[] = [];
  private aim4: Aim = "up";
  private before: Aim | null = null;
  private toMe = false;
  private serving = true;
  private toss = -1;
  private wait = 0;
  private idle = 0;
  /** Se pidió sacar. */
  private go = false;
  private rally = 0;
  private longest = 0;
  private aces = 0;
  private points = { me: 0, them: 0 };
  private games = { me: 0, them: 0 };
  /** Fallo decidido al ver venir la pelota: así no «cambia de idea» a mitad. */
  private lapse = 0;

  constructor(host: ArcadeHost) {
    super(host, "#cfe6ea", [26, 70]);
    this.frame = { v: 40, h: 40 };
    this.shadeAt(0, -0.5, 10);
    const { builder: b } = host;
    this.bake((g) => {
      b.box(g, 0, -0.62, -8, 90, 1, 70, "#8fae5e");
      b.box(g, 0, -0.1, 0, 10.4, 0.16, 18.4, "#a9643f");
      b.box(g, 0, -0.045, 0, TENNIS.wide * 2 + 0.3, 0.07, TENNIS.deep * 2 + 0.3, "#c97a50");
      const line = (x: number, z: number, w: number, d: number) => b.box(g, x, -0.004, z, w, 0.012, d, "#fff6e4");
      for (const s of [-1, 1]) { line(s * TENNIS.wide, 0, 0.09, TENNIS.deep * 2 + 0.09); line(0, s * TENNIS.deep, TENNIS.wide * 2, 0.09); line(0, s * 3.2, TENNIS.wide * 2, 0.07); }
      line(0, 0, 0.07, 6.4);
      // Red con malla, cinta y postes.
      for (const s of [-1, 1]) { b.lathe(g, s * 3.6, -0.02, 0, [[0.16, 0], [0.09, 0.08], [0.07, 0.12], [0.065, 1.06], [0.09, 1.1], [0, 1.16]], "#6e452b"); b.sphere(g, s * 3.6, 1.18, 0, 0.09, "#d8b25a"); }
      for (let i = 0; i <= 44; i++) b.box(g, -3.55 + i * 0.1614, 0.46, 0, 0.014, 0.82, 0.014, "#4a5148");
      for (let i = 0; i < 6; i++) b.box(g, 0, 0.1 + i * 0.14, 0, 7.1, 0.014, 0.014, "#4a5148");
      b.soft(g, 0, 0.9, 0, 7.15, 0.09, 0.05, "#fff8ea", 0.02); b.box(g, 0, 0.45, 0, 0.09, 0.86, 0.03, "#fff8ea");
      // Banco con toallas, cesta de pelotas, silla de quien arbitra y vallas de madera.
      for (const s of [-1, 1]) {
        b.soft(g, s * 4.65, 0.42, 3, 0.6, 0.1, 2, "#b07c4c", 0.04); for (const z of [2.2, 3.8]) b.soft(g, s * 4.65, 0.17, z, 0.5, 0.4, 0.1, "#7a5638", 0.03);
        b.soft(g, s * 4.65, 0.5, 2.6, 0.5, 0.07, 0.42, s > 0 ? "#f4a6b8" : "#7fc4e0", 0.03);
        for (let i = 0; i < 9; i++) { b.soft(g, s * 5.6, 0.32, -8 + i * 2, 0.12, 0.95, 0.14, "#8a6242", 0.04); if (i < 8) for (const y of [0.3, 0.62]) b.soft(g, s * 5.6, y, -7 + i * 2, 0.07, 0.1, 1.95, "#a97c52", 0.03); }
      }
      for (let i = 0; i < 7; i++) { b.soft(g, -5.4 + i * 1.8, 0.32, -8.6, 0.14, 0.95, 0.12, "#8a6242", 0.04); if (i < 6) for (const y of [0.3, 0.62]) b.soft(g, -4.5 + i * 1.8, y, -8.6, 1.75, 0.1, 0.07, "#a97c52", 0.03); }
      b.lathe(g, 4.6, 0, 4.7, [[0.26, 0], [0.34, 0.4], [0.36, 0.42], [0.32, 0.42]], "#c99a63"); for (let i = 0; i < 8; i++) { const a = i * 0.8; b.sphere(g, 4.6 + Math.cos(a) * 0.17, 0.44 + (i % 2) * 0.05, 4.7 + Math.sin(a) * 0.17, 0.1, "#e3ee5a"); }
      for (const [x, z] of [[-0.32, -0.3], [0.32, -0.3], [-0.32, 0.3], [0.32, 0.3]]) b.taper(g, -4.7 + x, 0.7, z, 0.07, 0.05, 1.5, "#7a5638", 10); b.soft(g, -4.7, 1.48, 0, 0.85, 0.1, 0.8, "#b07c4c", 0.04); b.soft(g, -5.06, 1.95, 0, 0.1, 0.86, 0.8, "#b07c4c", 0.04); for (const y of [0.4, 0.8, 1.15]) b.soft(g, -4.3, y, 0, 0.06, 0.07, 0.7, "#8a6242", 0.02);
      // Banderines, gradas de tronco y bosque.
      for (let i = 0; i < 15; i++) { const k = i / 14; const f = b.taper(g, -5.4 + k * 10.8, 2.7 - Math.sin(k * Math.PI) * 0.55, -8.5, 0.02, 0.16, 0.3, PETALS[i % 6], 3); f.scale.z *= 0.2; }
      for (const s of [-1, 1]) b.taper(g, s * 5.4, 1.4, -8.5, 0.08, 0.06, 2.8, "#7a5638", 10);
      for (let i = 0; i < 26; i++) plantTree(b, g, -20 + i * 1.6 + rand(-0.4, 0.4), 0, -12 - (i % 4) * 2, 1.7 + (i % 3) * 0.35, i);
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) plantTree(b, g, s * (8 + (i % 2) * 2), 0, -9 + i * 2.8, 1.4 + (i % 3) * 0.2, i + 1);
      for (let i = 0; i < 40; i++) { const s = i % 2 ? 1 : -1; const [x, z] = [s * rand(6, 7.6), rand(-9, 7)]; b.sphere(g, x, -0.02, z, 0.11, PETALS[i % 6], 0.7); }
      for (let i = 0; i < 5; i++) b.sphere(g, -22 + i * 11, -1.5, -34, rand(6, 9), i % 2 ? "#a9c79a" : "#98bb8c", 0.7);
    });
    this.hero = createHero(host.mobile, host.heroId);
    this.keep(this.hero);
    this.hero.root.scale.setScalar(HERO_CLOSE_UP);
    this.hero.gear(false);
    this.hero.marker.visible = false;
    this.scene.add(this.hero.root);
    this.rivalName = host.pal?.name ?? "Rayo";
    this.rival = createRabbit(host.mobile, { look: host.pal?.look ?? LAND_LOOKS.Rayo, costume: host.pal?.costume });
    this.keep(this.rival);
    this.rival.root.scale.setScalar(1.24);
    this.scene.add(this.rival.root);
    for (const color of ["#d9483b", "#3f7fb0"]) this.rackets.push(this.bake((g) => this.racket(g, color)));
    const flat = (geometry: THREE.BufferGeometry, color: string, opacity: number) => {
      const mesh = new THREE.Mesh(this.keep(geometry), this.keep(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })));
      this.scene.add(mesh);
      return mesh;
    };
    this.ballMesh = new THREE.Mesh(this.keep(new THREE.SphereGeometry(COURT.radius, 20, 16)), this.keep(new THREE.MeshLambertMaterial({ color: "#e6f05a", emissive: "#8a9420", emissiveIntensity: 0.35 })));
    this.scene.add(this.ballMesh);
    for (let i = 0; i < 6; i++) this.trail.push(flat(new THREE.SphereGeometry(COURT.radius * (0.85 - i * 0.1), 10, 8), "#fbffc4", 0.4 - i * 0.06));
    this.shadow = flat(new THREE.CircleGeometry(0.15, 20), "#3a2418", 0.4);
    this.spot = flat(new THREE.RingGeometry(0.34, 0.42, 36), "#ffd86b", 0.9);
    this.target = flat(new THREE.RingGeometry(0.2, 0.3, 32), "#ffffff", 0.85);
    for (const mesh of [this.shadow, this.spot, this.target]) mesh.rotation.x = -Math.PI / 2;
    this.hint = "Elige adónde sacar.";
    this.tell(this.rivalName, "¡Saca tú! ¡Yo ya estoy dando saltitos!");
  }
  private racket(g: THREE.Group, color: string) {
    const { builder: b } = this.host;
    const hoop = b.hoop(g, 0, 0.5, 0, 0.2, 0.022, color); hoop.scale.y *= 1.2;
    for (let i = -3; i <= 3; i++) { const h = Math.sqrt(1 - (i / 4) ** 2); b.box(g, i * 0.05, 0.5, 0, 0.006, 0.46 * h, 0.006, "#fffaf0"); b.box(g, 0, 0.5 + i * 0.06, 0, 0.38 * h, 0.006, 0.006, "#fffaf0"); }
    b.tube(g, [[-0.09, 0.29, 0], [-0.02, 0.2, 0], [0, 0.12, 0]], 0.016, color); b.tube(g, [[0.09, 0.29, 0], [0.02, 0.2, 0], [0, 0.12, 0]], 0.016, color);
    b.cylinder(g, 0, 0, 0, 0.03, 0.26, "#fff6e4"); for (let i = 0; i < 5; i++) b.hoop(g, 0, -0.09 + i * 0.045, 0, 0.03, 0.006, "#c9b79a").rotation.x = Math.PI / 2;
  }

  private get shot() { return AIMS[this.aim4].shot; }
  /** Queda elegido hasta que se cambie: se puede decidir con toda la calma. */
  choose(id: string) {
    if (this.over || !(id in AIMS)) return;
    if (this.aim4 !== id) this.host.sfx("click", 0.35);
    this.aim4 = id as Aim;
    if (this.serving && !this.ball && this.toss < 0 && this.wait <= 0 && this.idle > 0.25) this.go = true;
  }

  protected play(dt: number) {
    const { me, it, input } = this;
    if (input.pressed) this.go = true;
    // La palanca derecha del mando también elige.
    const { x: lx, y: ly } = input.look;
    if (this.stickRest && Math.hypot(lx, ly) > 0.6) { this.stickRest = false; this.choose(Math.abs(lx) > Math.abs(ly) ? lx > 0 ? "right" : "left" : ly > 0 ? "down" : "up"); } else if (Math.hypot(lx, ly) < 0.3) this.stickRest = true;
    me.swing = Math.max(0, me.swing - dt * 3);
    it.swing = Math.max(0, it.swing - dt * 3);
    it.joy = Math.max(0, it.joy - dt); it.sad = Math.max(0, it.sad - dt);
    if (!this.over) this.walk(dt);
    if (this.over) { /* se quedan saludando */ }
    else if (this.wait > 0) { if (this.ball) this.roll(dt); if ((this.wait -= dt) <= 0) this.newPoint(); }
    else if (this.toss >= 0) this.serve(dt);
    else if (!this.ball) this.beforeServe(dt);
    else { this.roll(dt); if (this.wait <= 0) this.strike(); }
    this.follow(dt);
    this.draw(dt);
  }
  private stickRest = true;
  private walk(dt: number) {
    const { me, it, input } = this;
    const held = this.serving && !this.ball;
    const pace = Math.min(1, Math.hypot(input.move.x, input.move.y));
    me.speed += (pace - me.speed) * Math.min(1, dt * 12);
    me.x = clamp(me.x + input.move.x * TENNIS.run * dt, -4.1, 4.1);
    me.z = held ? 6.1 : clamp(me.z - input.move.y * TENNIS.run * dt, 1, 7.4);
    // Quien está enfrente lee el bote y corre; no vuela.
    let [gx, gz] = [this.ball ? me.x * 0.15 : 0, -5.3];
    if (this.ball && !this.toMe && this.wait <= 0) {
      const at = this.plan();
      if (at) [gx, gz] = [at.x - it.side * 0.35, at.z];
    }
    const [dx, dz] = [gx - it.x, gz - it.z];
    const far = Math.hypot(dx, dz);
    const step = Math.min(far, (TENNIS.rival + this.games.me * 0.35) * dt);
    if (far > 0.02) { it.x += dx / far * step; it.z += dz / far * step; }
    it.speed += ((far > 0.1 ? Math.min(1, far) : 0) - it.speed) * Math.min(1, dt * 10);
  }
  /** Punto donde le viene mejor golpear: el más cercano al que llega a tiempo. */
  private plan(): { x: number; z: number; t: number } | null {
    const { ball, it } = this;
    if (!ball) return null;
    let best: { x: number; z: number; t: number } | null = null;
    let least = Infinity;
    for (const z of [-2.4, -3.4, -4.4, -5.4, -6.4, -7.3]) {
      const at = meet(ball, z, COURT);
      if (!at || at.y > 1.75) continue;
      const need = Math.hypot(at.x - it.x, z - it.z) - TENNIS.rival * at.t;
      if (need < least - 0.05) { least = need; best = { x: at.x, z, t: at.t }; }
    }
    return best;
  }
  private beforeServe(dt: number) {
    this.idle += dt;
    this.hint = this.serving ? "Elige adónde sacar." : null;
    if (this.serving ? this.go || this.idle > 8 : this.idle > 1.1) { this.toss = 0; this.go = false; this.host.sfx("click", 0.4); }
  }
  /** La pelota sube, y se golpea arriba. */
  private serve(dt: number) {
    this.toss += dt;
    const body = this.serving ? this.me : this.it;
    const y = 1.1 + 4.4 * this.toss - 4.9 * this.toss * this.toss;
    this.ballMesh.position.set(body.x + 0.3, y, body.z - (this.serving ? 0.3 : -0.3));
    if (this.toss < 0.5) return;
    const from = { x: body.x + 0.3, y: Math.max(1.5, y), z: body.z - (this.serving ? 0.3 : -0.3) };
    this.toss = -1; this.idle = 0; this.rally = 0; this.toMe = !this.serving;
    body.swing = 1;
    const goal = this.serving ? { x: AIMS[this.aim4].x * 0.95, z: this.aim4 === "down" ? -2.7 : -4.2 } : { x: rand(-2, 2), z: rand(3.6, 4.6) };
    this.ball = launch(from, goal, this.serving ? 0.92 : 1.12, COURT);
    this.lapse = this.serving && this.before !== this.aim4 ? 0.2 : 0.05;
    if (this.serving) this.before = this.aim4;
    this.host.sfx("hit", 0.6);
    if (this.serving) this.host.buzz(16);
    this.hint = null;
  }
  private roll(dt: number) {
    const { ball } = this;
    if (!ball) return;
    const before = ball.z;
    // La red también juega: un golpe bajo se queda en ella.
    const bounced = fly(ball, dt, COURT);
    if (before * ball.z < 0 && ball.y < COURT.net - 0.05 && Math.abs(ball.x) < 3.5) { ball.z = before; ball.vz *= -0.08; ball.vx *= 0.2; if (this.wait <= 0) this.award(this.toMe, "En la red."); return; }
    if (!bounced || ball.bounces > 3) return;
    this.host.sfx("thud", 0.3);
    this.burst(ball.x, 0.05, ball.z, ["#dca27c", "#c97a50"], 4, 0.8, 0.04);
    if (this.wait > 0) return;
    if (ball.bounces === 1 && !inside(ball.x, ball.z)) this.award(this.toMe, "Fuera.");
    else if (ball.bounces >= 2) this.award(!this.toMe, this.toMe ? "Dos botes." : this.rally < 2 ? "¡Saque directo!" : "¡No llega!");
  }
  private strike() {
    const { ball, me, it } = this;
    if (!ball) return;
    if (this.toMe) {
      const [dx, dz] = [ball.x - me.x, ball.z - me.z];
      // Se golpea al pasar junto al cuerpo, a la altura de la raqueta.
      if (ball.y > 2.1 || Math.abs(dx) > TENNIS.reach || Math.abs(dz) > 0.75 || ball.bounces === 0 && ball.z < 2 || dz < -0.32) return;
      this.rally++;
      me.side = dx >= 0 ? 1 : -1;
      me.swing = 1;
      const clean = Math.abs(dx) < TENNIS.reach * 0.72;
      const plan = SHOTS[this.shot];
      const { x: aimX } = AIMS[this.aim4];
      // A contrapié: cambiar de sitio cuesta más de devolver que repetir.
      const power = clean && this.before !== null && this.before !== this.aim4;
      const wild = clean ? 0.15 : 0.8;
      const goal = { x: clamp(aimX + rand(-wild, wild), -3.7, 3.7), z: -plan.deep + rand(-wild, wild) * 0.6 };
      this.send(goal, plan.time * (power ? 0.88 : 1) * Math.max(0.86, 1 - this.rally * 0.008));
      this.lapse = lapseOf(this.aim4, this.before, goal.x, it, this.rally);
      this.before = this.aim4;
      this.host.sfx(power ? "hit" : "bow", 0.7);
      this.host.buzz(power ? 24 : 10);
      if (power) { if (this.rally < 4 || this.rally % 4 === 0) this.note("¡A contrapié!", true, 0.8); this.burst(ball.x, ball.y, ball.z, ["#ffd86b", "#fff6e4", "#f08a5a"], 12, 2.4); } else this.burst(ball.x, ball.y, ball.z, ["#fff6e4"], 3, 1);
      if (this.rally === 12) this.tell(this.rivalName, pick(LINES.long));
    } else {
      if (ball.bounces === 0 || ball.y > 2 || Math.hypot(ball.x - it.x, ball.z - it.z) > 0.85) return;
      this.rally++;
      it.side = ball.x >= it.x ? 1 : -1;
      it.swing = 1;
      if (Math.random() < this.lapse) { this.lapse = 0; const wide = Math.random() < 0.5; this.send(wide ? { x: pick([-1, 1]) * 3.9, z: 4 } : { x: rand(-2, 2), z: 7.2 }, 1.2); return; }
      const kind: Shot = Math.random() < 0.16 ? "lob" : Math.random() < 0.16 ? "soft" : "drive";
      // Apunta lejos de quien juega, pero no siempre a la línea.
      const away = this.me.x > 0 ? -1 : 1;
      this.send({ x: clamp(away * rand(-0.6, 2.4), -2.7, 2.7), z: SHOTS[kind].deep - 0.3 }, SHOTS[kind].time * 1.14 * Math.max(0.85, 1 - this.rally * 0.008 - this.games.me * 0.03));
      this.host.sfx("bow", 0.55);
    }
  }
  private send(goal: { x: number; z: number }, time: number) {
    const { ball } = this;
    if (!ball) return;
    this.ball = launch({ x: ball.x, y: Math.max(0.35, ball.y), z: ball.z }, goal, time, COURT);
    this.toMe = !this.toMe;
  }
  private award(mine: boolean, why: string) {
    const { points, games } = this;
    this.wait = 1.7;
    this.longest = Math.max(this.longest, this.rally);
    if (mine) { points.me++; if (why === "¡Saque directo!") this.aces++; } else points.them++;
    this.host.sfx(mine ? "pickup" : "rescue", 0.6);
    if (mine) { this.it.sad = 1.5; this.hero && this.burst(this.me.x, 1.6, this.me.z, PETALS, 14, 2.2); } else this.it.joy = 1.5;
    const done = wonGame(points.me, points.them) || wonGame(points.them, points.me);
    this.note(done ? `${why} Juego para ${mine ? "ti" : this.rivalName}.` : `${why} ${tennisCall(points.me, points.them)}`, mine, 1.6);
    if (done) {
      if (mine) games.me++; else games.them++;
      points.me = points.them = 0;
      this.serving = !this.serving;
      this.host.bell();
    }
    if (Math.random() < 0.6 || done) this.tell(this.rivalName, pick(mine ? LINES.mine : LINES.theirs));
    if (Math.max(games.me, games.them) >= TENNIS.games) this.end();
  }
  private end() {
    const won = this.games.me > this.games.them;
    // Puntos: juegos ganados, saques directos y el peloteo más largo.
    const total = this.games.me * 20 + this.aces * 4 + this.longest + (won ? 20 : 0);
    const record = this.host.keep(this.id, total);
    this.it[won ? "sad" : "joy"] = 60;
    this.ball = null;
    this.tell(this.rivalName, won ? "¡Me has dejado las orejas del revés! ¿Revancha? ¡Di que sí!" : "¡Ha estado reñidísimo! Me tiemblan hasta los bigotes. ¿Otra?");
    this.finish(`${won ? "¡Partido!" : "Casi, casi."} ${this.games.me} a ${this.games.them}. Peloteo más largo: ${this.longest}.${record ? " ¡Tu mejor partido!" : ""}`, won);
  }
  private newPoint() { this.ball = null; this.toss = -1; this.idle = 0; this.go = false; this.before = null; this.me.z = this.serving ? 6.1 : 5.4; }

  /** Cámara baja a la espalda de quien juega. */
  private follow(dt: number) {
    const { camera, me } = this;
    const portrait = camera.aspect < 0.9;
    const goal = new THREE.Vector3(me.x * 0.5, portrait ? 4.9 : 3.9, (portrait ? 13.2 : 11.6) + (me.z - 5.4) * 0.35);
    if (this.time < 0.1) camera.position.copy(goal); else camera.position.lerp(goal, 1 - Math.exp(-dt * 5));
    camera.lookAt(camera.position.x * 0.7, portrait ? -0.2 : 0.35, -1);
  }
  private draw(dt: number) {
    const { me, it, ball, hero, rival } = this;
    if (ball) this.ballMesh.position.set(ball.x, ball.y, ball.z);
    else if (this.toss < 0) { const body = this.serving ? me : it; this.ballMesh.position.set(body.x - 0.3, 0.85, body.z + (this.serving ? -0.25 : 0.25)); }
    this.ballMesh.visible = !this.over;
    const { position: p } = this.ballMesh;
    this.trail.forEach((m, i) => { const to = i ? this.trail[i - 1].position : p; m.visible = !!ball && this.wait <= 0; m.position.lerp(to, ball && m.position.distanceTo(p) < 5 ? Math.min(1, dt * 26) : 1); });
    this.shadow.visible = this.ballMesh.visible; this.shadow.position.set(p.x, 0.012, p.z); this.shadow.scale.setScalar(clamp(1.3 - p.y * 0.2, 0.5, 1.3));
    // Aro dorado: donde hay que estar.
    const at = ball && this.toMe && this.wait <= 0 ? meet(ball, clamp(me.z, 2.5, 7.4), COURT) ?? meet(ball, 4.5, COURT) : null;
    this.spot.visible = !!at;
    if (at) { this.spot.position.set(at.x, 0.016, clamp(me.z, 2.5, 7.4)); this.spot.scale.setScalar(1 + Math.min(1.6, at.t) * 0.7); }
    this.target.visible = !this.over && (this.toMe || this.serving && !ball);
    this.target.position.set(AIMS[this.aim4].x, 0.016, -SHOTS[this.shot].deep);
    (this.target.material as THREE.MeshBasicMaterial).color.set(this.shot === "lob" ? "#8fd8ff" : this.shot === "soft" ? "#ffc0d0" : "#ffffff");

    const won = this.over && this.games.me > this.games.them;
    hero.root.position.set(me.x, 0, me.z);
    const lean = me.speed > 0.3 && me.swing < 0.2 ? clamp(this.input.move.x, -1, 1) : 0;
    hero.root.rotation.y = this.over ? 0.3 : Math.PI - lean * 0.75;
    hero.animate({ speed: this.over ? 0 : me.speed, spraying: false, heat: false, cheer: won, blocked: false, dancing: this.over && !won } as Parameters<HeroRig["animate"]>[0], this.time, dt);
    hero.body.rotation.y += Math.sin(me.swing * Math.PI) * 0.7 * me.side;
    rival.root.position.set(it.x, 0, it.z);
    rival.root.rotation.y = Math.atan2(me.x - it.x, me.z - it.z) * 0.6;
    animateRabbit(rival, "walk", false, it.speed * 3, this.time, dt, it.joy > 0 ? "cheer" : undefined);
    if (it.sad > 0) { rival.head.rotation.x += 0.35; rival.ears.rotation.x -= 0.4; }
    if (this.wait <= 0 && it.speed < 0.2 && it.joy <= 0) rival.root.position.y = Math.abs(Math.sin(this.time * 7)) * 0.05;
    this.hold(this.rackets[0], me, -1);
    this.hold(this.rackets[1], it, 1);
  }
  /** La raqueta va al lado del golpe y barre de atrás adelante. */
  private hold(racket: THREE.Group, body: { x: number; z: number; swing: number; side: number }, face: number) {
    const k = 1 - body.swing;
    const arc = body.swing > 0 ? Math.sin(Math.min(1, k * 1.6) * Math.PI) : 0;
    racket.position.set(body.x + body.side * (0.42 - arc * 0.1), 0.62 + arc * 0.18, body.z + face * (0.12 + arc * 0.42));
    racket.rotation.set(face * (0.25 + arc * 0.5), body.side * arc * 0.9, -body.side * (0.55 + arc * 0.5), "YXZ");
  }

  hud(): ActivityHud {
    const hud = super.hud();
    return this.over ? { ...hud, twin: false } : {
      ...hud, twin: false, stick: true,
      pad: (Object.keys(AIMS) as Aim[]).map((id) => ({ id, icon: id, label: AIMS[id].name, at: AIMS[id].at, key: AIMS[id].key, on: id === this.aim4 })),
    };
  }
  protected stats() {
    return [
      { label: "Juegos", value: `${this.games.me} – ${this.games.them}` }, { label: "Punto", value: tennisCall(this.points.me, this.points.them) },
      { label: "Bola", value: AIMS[this.aim4].name },
    ];
  }
}
