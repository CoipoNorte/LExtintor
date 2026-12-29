import * as THREE from "three";
import { animateRabbit, createRabbit, type RabbitRig } from "../actors/npc";
import { LAND_LOOKS } from "../actors/rabbitCast";
import { fly, launch, meet, type Ball, type Court } from "./rally";
import { Arcade, clamp, pick, rand, type ArcadeHost } from "./stage";

/**
 * Ping-pong con Corcho en la bodega. Solo se lleva la paleta: con el dedo o el
 * ratón. Moverla al golpear da fuerza y dirección. A siete, con dos de ventaja.
 */
export const TABLE: Court = { gravity: 8.2, spring: 0.88, grip: 0.93, radius: 0.075, net: 0.27 };
export const PONG = { wide: 1.55, deep: 2.75, plane: 3.05, paddle: 0.44, goal: 7, fall: -1.55 };
export const pongDone = (a: number, b: number) => Math.max(a, b) >= PONG.goal && Math.abs(a - b) >= 2;
/** Tiro que sale según dónde se le da y cómo se mueve la paleta. */
export function pongShot(off: number, vx: number, vy: number): { x: number; time: number; hard: number } {
  const hard = clamp((Math.hypot(vx, vy) - 1.2) / 5, 0, 1);
  return { x: clamp(off * 1.6 + vx * 0.24, -1.95, 1.95), time: 0.82 - hard * 0.36, hard };
}
const SAYS = {
  mine: ["¡Ay, caramba! ¿De dónde ha salido ESA?", "Bien jugado… Mi abuelo la habría devuelto. Dormido.", "¡Por mis barricas! ¡Qué muñeca!"],
  his: ["Paciencia y muñeca. Como el buen vino.", "¡Je! Treinta años contra esa pared, muchacho.", "Esa la llamo «la gran reserva»."],
  long: ["¡No la sueltes, no la sueltes! ¡JA, JA!", "¡Esto sí que es una cosecha!"],
  match: ["¡Punto de partido! Me sudan hasta los corchos."],
};

export class PingPong extends Arcade {
  readonly id = "pingpong" as const;
  readonly hover = true;
  private corcho: RabbitRig;
  private paddle: THREE.Group;
  private other: THREE.Group;
  private ball: Ball | null = null;
  private mesh: THREE.Mesh;
  private shadow: THREE.Mesh;
  private mark: THREE.Mesh;
  private trail: THREE.Mesh[] = [];
  private at = { x: 0, y: 0.45, vx: 0, vy: 0 };
  private his = { x: 0, y: 0.45, body: 0, swing: 0, joy: 0, shock: 0 };
  private swing = 0;
  private toMe = false;
  private serving = true;
  private wait = 0.9;
  private idle = 0;
  private rally = 0;
  private longest = 0;
  private smashes = 0;
  private points = { me: 0, him: 0 };
  private lapse = 0;
  private energy = 0;
  private free = false;

  constructor(host: ArcadeHost) {
    const speak = host.speak;
    super({ ...host, speak: (ch) => { this.energy = 1; speak(ch); } }, "#6b4a35", [14, 34]);
    this.frame = { v: 40, h: 34 };
    this.shadeAt(0, -0.4, 6);
    const { builder: b } = host;
    const { wide: w, deep: d, fall } = PONG;
    this.bake((g) => {
      // Suelo de tablas, muro de piedra y vigas.
      for (let i = 0; i < 22; i++) b.box(g, -7.35 + i * 0.7, fall - 0.1, -1, 0.68, 0.2, 18, ["#a9744a", "#b17d52", "#a06b43"][i % 3]);
      b.box(g, 0, 1.6, -6.7, 16, 6.6, 0.4, "#9a8a78");
      for (let i = 0; i < 84; i++) { const row = Math.floor(i / 14); b.soft(g, -6.9 + (i % 14) * 1.06 + (row % 2) * 0.5, fall + 0.35 + row * 0.62, -6.48, 0.98, 0.54, 0.14, ["#b5a48f", "#a89681", "#c0b09b", "#9f8d79"][(i * 7 + row) % 4], 0.06); }
      for (const s of [-1, 1]) b.box(g, s * 7.4, 1.6, -1, 0.3, 6.6, 18, "#8a6a50");
      for (let i = 0; i < 4; i++) b.soft(g, 0, 3.6, -5.4 + i * 2.4, 15, 0.32, 0.32, "#6e452b", 0.05);
      // Barricas de verdad: panza, aros y grifo.
      for (const [x, y, s] of [[-5.3, fall + 1, 1], [-3.1, fall + 1, 1], [3.1, fall + 1, 1], [5.3, fall + 1, 1], [-4.2, fall + 2.72, 1], [4.2, fall + 2.72, 1]] as const) {
        const cask = new THREE.Group(); cask.position.set(x, y, -5.6); cask.rotation.x = Math.PI / 2; g.add(cask);
        b.lathe(cask, 0, -0.8, 0, [[0, 0], [0.76, 0], [0.8, 0.06], [0.94, 0.5], [0.98, 0.8], [0.94, 1.1], [0.8, 1.54], [0.76, 1.6], [0.72, 1.54], [0, 1.54]], "#a9713f");
        for (const [h, r] of [[-0.62, 0.86], [-0.28, 0.955], [0.28, 0.955], [0.62, 0.86]]) b.hoop(cask, 0, h, 0, r * s, 0.03, "#5c5f66").rotation.x = Math.PI / 2;
        for (let i = -3; i <= 3; i++) b.box(cask, i * 0.2, 0.75, 0, 0.012, 0.012, 1.4 * Math.sqrt(1 - (i / 4) ** 2), "#7d5230");
        b.cylinder(cask, 0, 0.86, 0.45, 0.05, 0.22, "#d8b25a"); b.soft(cask, 0, 0.98, 0.36, 0.05, 0.05, 0.2, "#d8b25a", 0.02);
      }
      // Estante de botellas, farolillos y cartel del club.
      b.soft(g, 0, 1.0, -6.25, 3.1, 0.1, 0.5, "#6e452b", 0.03);
      for (let i = 0; i < 9; i++) b.lathe(g, -1.3 + i * 0.325, 1.05, -6.25, [[0.1, 0], [0.115, 0.03], [0.115, 0.4], [0.045, 0.56], [0.04, 0.74], [0.05, 0.76], [0, 0.77]], ["#4f7a52", "#5b2a3a", "#7a5a2c"][i % 3]);
      b.soft(g, 0, 2.35, -6.35, 3, 0.75, 0.12, "#f0d9a8", 0.06); b.hoop(g, -0.95, 2.4, -6.27, 0.2, 0.035, "#b0413a"); b.cylinder(g, -0.95, 2.4, -6.28, 0.2, 0.03, "#c9544a").rotation.x = Math.PI / 2; b.soft(g, -0.8, 2.17, -6.27, 0.07, 0.2, 0.04, "#7a5638", 0.02).rotation.z = 0.6; b.sphere(g, -0.35, 2.4, -6.27, 0.08, "#fffdf6");
      for (let i = 0; i < 3; i++) b.lathe(g, 0.2 + i * 0.4, 2.18, -6.27, [[0.09, 0], [0.02, 0.03], [0.02, 0.12], [0.13, 0.2], [0.14, 0.36]], "#d8b25a");
      for (const x of [-2.6, 0, 2.6]) { b.cylinder(g, x, 3.05, -2.2, 0.012, 0.9, "#3a2c21"); b.lathe(g, x, 2.38, -2.2, [[0.32, 0], [0.24, 0.12], [0.06, 0.24], [0, 0.26]], "#4f6a4c"); b.sphere(g, x, 2.4, -2.2, 0.13, "#ffe9a8"); }
      // La mesa: tablero, líneas, faldón, patas y red con sus tensores.
      b.soft(g, 0, -0.06, 0, w * 2, 0.12, d * 2, "#2f6f5a", 0.03);
      const line = (x: number, z: number, lw: number, ld: number) => b.box(g, x, 0.004, z, lw, 0.008, ld, "#fffaf0");
      for (const s of [-1, 1]) { line(s * (w - 0.03), 0, 0.05, d * 2 - 0.02); line(0, s * (d - 0.03), w * 2 - 0.02, 0.05); }
      line(0, 0, 0.025, d * 2);
      b.soft(g, 0, -0.2, 0, w * 1.8, 0.16, d * 1.8, "#24523f", 0.03);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { b.soft(g, sx * 1.2, fall / 2 - 0.1, sz * 2.05, 0.14, -fall - 0.15, 0.14, "#6e452b", 0.03); b.sphere(g, sx * 1.2, fall + 0.07, sz * 2.05, 0.1, "#3a3a40"); }
      for (const s of [-1, 1]) { b.cylinder(g, s * (w + 0.1), 0.12, 0, 0.022, 0.32, "#5c5f66"); b.soft(g, s * (w + 0.05), -0.04, 0, 0.16, 0.1, 0.12, "#5c5f66", 0.02); }
      for (let i = 0; i <= 40; i++) b.box(g, -w - 0.08 + i * ((w + 0.08) / 20), 0.12, 0, 0.007, 0.22, 0.007, "#e9efe6"); for (let i = 0; i < 4; i++) b.box(g, 0, 0.03 + i * 0.055, 0, w * 2 + 0.16, 0.007, 0.007, "#e9efe6");
      b.box(g, 0, 0.25, 0, w * 2 + 0.2, 0.03, 0.016, "#fffaf0");
    });
    this.corcho = createRabbit(host.mobile, { look: LAND_LOOKS.Corcho });
    this.keep(this.corcho);
    this.corcho.root.scale.setScalar(2.35);
    this.scene.add(this.corcho.root);
    this.paddle = this.bake((g) => this.bat(g, "#cf3f35"));
    this.other = this.bake((g) => this.bat(g, "#2f5f9a"));
    this.other.scale.setScalar(0.92);
    this.mesh = new THREE.Mesh(this.keep(new THREE.SphereGeometry(TABLE.radius, 22, 18)), this.keep(new THREE.MeshLambertMaterial({ color: "#fffaf0", emissive: "#d8b070", emissiveIntensity: 0.4 })));
    this.scene.add(this.mesh);
    const flat = (geometry: THREE.BufferGeometry, color: string, opacity: number) => { const m = new THREE.Mesh(this.keep(geometry), this.keep(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }))); this.scene.add(m); return m; };
    this.shadow = flat(new THREE.CircleGeometry(0.09, 20), "#0d2a20", 0.5); this.shadow.rotation.x = -Math.PI / 2;
    this.mark = flat(new THREE.RingGeometry(0.15, 0.19, 32), "#ffe08a", 0.85);
    for (let i = 0; i < 6; i++) this.trail.push(flat(new THREE.SphereGeometry(TABLE.radius * (0.85 - i * 0.1), 10, 8), "#fff1c4", 0.4 - i * 0.055));
    this.camera.position.set(0, 1.75, 5.9);
    this.hint = "Mueve la paleta hasta la pelota. Un golpe rápido sale fuerte.";
    this.tell("Corcho", "¡Hombre, visita! ¿Una partidita? El vino puede esperar. ¡La pelota, no!");
  }
  private bat(g: THREE.Group, color: string) {
    const { builder: b } = this.host;
    for (const [z, c, r] of [[0.024, color, 0.36], [0, "#d9b27a", 0.375], [-0.024, "#2b2a2e", 0.36]] as const) { const face = b.cylinder(g, 0, 0, z, r, 0.024, c); face.rotation.x = Math.PI / 2; }
    b.soft(g, 0, -0.36, 0, 0.17, 0.14, 0.07, "#d9b27a", 0.03); b.soft(g, 0, -0.55, 0, 0.12, 0.34, 0.1, "#a9713f", 0.04); b.soft(g, 0, -0.7, 0, 0.14, 0.05, 0.11, "#7a4f2c", 0.02);
  }

  protected play(dt: number) {
    this.steer(dt);
    this.swing = Math.max(0, this.swing - dt * 5);
    const { his } = this;
    his.swing = Math.max(0, his.swing - dt * 4); his.joy = Math.max(0, his.joy - dt); his.shock = Math.max(0, his.shock - dt);
    this.think(dt);
    if (!this.over) {
      if (this.wait > 0) { if (this.ball) this.roll(dt); if ((this.wait -= dt) <= 0) { this.ball = null; this.idle = 0; } }
      else if (!this.ball) this.serve(dt);
      else this.roll(dt);
    }
    this.draw(dt);
  }
  /** Con ratón, la paleta va donde apunta; con el dedo, se arrastra sin taparla. */
  private steer(dt: number) {
    const { at, input } = this;
    const { x, y } = at;
    if (input.drag.x || input.drag.y) { this.free = true; at.x += input.drag.x * 7.5; at.y -= input.drag.y * 6; }
    else if (input.at && !this.free) {
      // Del punto de la pantalla al plano de la paleta.
      const half = Math.tan(this.camera.fov * Math.PI / 360) * (this.camera.position.z - PONG.plane);
      const k = Math.min(1, dt * 30);
      at.x += (this.camera.position.x + input.at.x * 2 * half - at.x) * k;
      at.y += (0.95 - input.at.y * 2 * half - at.y) * k;
    }
    const stick = { x: clamp(input.move.x, -1, 1), y: clamp(input.move.y, -1, 1) };
    at.x = clamp(at.x + stick.x * 5.2 * dt, -2.1, 2.1);
    at.y = clamp(at.y + stick.y * 4 * dt, 0.05, 1.6);
    const k = Math.min(1, dt * 16);
    at.vx += ((at.x - x) / Math.max(dt, 0.004) - at.vx) * k;
    at.vy += ((at.y - y) / Math.max(dt, 0.004) - at.vy) * k;
    if (!input.held) this.free = false;
  }
  private think(dt: number) {
    const { his, ball } = this;
    const coming = ball && !this.toMe && this.wait <= 0 ? meet(ball, -PONG.plane, TABLE) : null;
    const goal = coming ? { x: coming.x, y: clamp(coming.y, 0.1, 1.5) } : { x: 0, y: 0.45 };
    const pace = 3.1 + (this.points.me + this.points.him) * 0.09;
    his.x += clamp(goal.x - his.x, -pace * dt, pace * dt);
    his.y += clamp(goal.y - his.y, -3 * dt, 3 * dt);
    his.body += clamp(his.x * 0.8 - 0.35 - his.body, -2.6 * dt, 2.6 * dt);
  }
  private serve(dt: number) {
    this.idle += dt;
    if (this.serving) {
      this.hint = "Toca para sacar.";
      if (!this.input.pressed && this.idle < 6) return;
      const { at } = this;
      this.ball = launch({ x: at.x, y: Math.max(0.4, at.y), z: PONG.plane - 0.1 }, { x: clamp(at.x * 0.4 + at.vx * 0.1, -1.2, 1.2), z: -1.7 }, 0.86, TABLE);
      this.toMe = false; this.swing = 1; this.lapse = 0.02;
    } else {
      if (this.idle < 0.9) return;
      const { his } = this;
      this.ball = launch({ x: his.x, y: 0.5, z: -PONG.plane + 0.1 }, { x: rand(-0.9, 0.9), z: 1.6 }, 0.9, TABLE);
      this.toMe = true; his.swing = 1;
    }
    this.hint = null; this.rally = 0; this.idle = 0;
    this.host.sfx("click", 0.7);
  }
  private roll(dt: number) {
    const { ball, at, his } = this;
    if (!ball) return;
    const before = ball.z;
    // Fuera del tablero no bota: cae al suelo.
    const on = Math.abs(ball.x) <= PONG.wide + 0.05 && Math.abs(ball.z) <= PONG.deep + 0.05;
    if (on && ball.y > -0.05) { if (fly(ball, dt, TABLE)) this.host.sfx("click", 0.45); }
    else { ball.x += ball.vx * dt; ball.z += ball.vz * dt; ball.vy -= TABLE.gravity * dt; ball.y += ball.vy * dt; if (ball.y < PONG.fall + 0.08) { ball.y = PONG.fall + 0.08; ball.vy *= -0.6; ball.vx *= 0.8; ball.vz *= 0.8; } }
    if (this.wait > 0) return;
    const plane = this.toMe ? PONG.plane : -PONG.plane;
    const crossed = this.toMe ? before < plane && ball.z >= plane : before > plane && ball.z <= plane;
    if (crossed && this.toMe) {
      const off = ball.x - at.x;
      if (Math.hypot(off, (ball.y - at.y) * 0.8) > PONG.paddle) { this.award(ball.bounces === 0, ball.bounces ? "¡Se escapa!" : "¡Larga!"); return; }
      const shot = pongShot(off, at.vx, at.vy);
      this.rally++; this.swing = 1; this.toMe = false;
      this.ball = launch({ x: ball.x, y: Math.max(0.12, ball.y), z: plane - 0.05 }, { x: shot.x, z: -rand(1.6, 2.1) }, shot.time, TABLE);
      this.lapse = 0.05 + Math.min(0.3, this.rally * 0.012) + shot.hard * 0.34 + Math.max(0, Math.abs(shot.x - his.x) - 1.1) * 0.12;
      this.host.sfx(shot.hard > 0.55 ? "hit" : "click", 0.8);
      this.host.buzz(shot.hard > 0.55 ? 22 : 9);
      if (shot.hard > 0.55) { this.smashes++; his.shock = 0.5; this.note("¡Cañonazo!"); this.burst(ball.x, ball.y, plane, ["#ffd86b", "#fff6e4", "#f08a5a"], 12, 2); }
      else this.burst(ball.x, ball.y, plane, ["#fff6e4"], 3, 0.9, 0.04);
      if (this.rally === 10) this.tell("Corcho", pick(SAYS.long));
    } else if (crossed) {
      if (ball.bounces === 0) { this.award(false, "Fuera."); return; }
      if (Math.abs(ball.x - his.x) > PONG.paddle + 0.08 || Math.random() < this.lapse) { this.award(true, "¡Punto!"); return; }
      this.rally++; his.swing = 1; this.toMe = true;
      const reach = Math.min(1.38, 0.75 + this.rally * 0.05 + this.points.me * 0.06);
      this.ball = launch({ x: ball.x, y: Math.max(0.15, ball.y), z: plane + 0.05 }, { x: rand(-reach, reach), z: rand(1.3, 1.9) }, Math.max(0.4, 0.82 - this.rally * 0.022 - (this.points.me + this.points.him) * 0.014), TABLE);
      this.host.sfx("click", 0.7);
    } else if (ball.bounces >= 2 || ball.y < -0.4) this.award(this.toMe ? ball.bounces === 0 : ball.bounces > 0, this.toMe && ball.bounces ? "¡Se escapa!" : "¡Punto!");
  }
  private award(mine: boolean, why: string) {
    const { points, his } = this;
    if (mine) points.me++; else points.him++;
    this.wait = 1.35;
    this.longest = Math.max(this.longest, this.rally);
    this.note(`${why} ${points.me} – ${points.him}`, mine, 1.2);
    this.host.sfx(mine ? "pickup" : "thud", 0.6);
    if (mine) his.shock = 1.2; else his.joy = 1.2;
    if ((points.me + points.him) % 2 === 0) this.serving = !this.serving;
    if (pongDone(points.me, points.him)) { this.end(); return; }
    if (Math.max(points.me, points.him) === PONG.goal - 1) this.tell("Corcho", SAYS.match[0]);
    else if (Math.random() < 0.55) this.tell("Corcho", pick(mine ? SAYS.mine : SAYS.his));
  }
  private end() {
    const { points, his } = this;
    const won = points.me > points.him;
    const total = points.me * 3 + this.smashes + this.longest + (won ? 15 : 0);
    const record = this.host.keep(this.id, total);
    this.ball = null;
    his[won ? "shock" : "joy"] = won ? 1.6 : 60;
    this.tell("Corcho", won ? "¡Me quito la boina! Hacía años que nadie me ganaba en mi propia mesa. ¡Ven aquí, campeón de barrica!" : "¡Ja! Todavía me quedan taninos. Pero oye… me has hecho sudar.");
    this.finish(`${won ? "¡Le ganaste a Corcho!" : "Gana Corcho."} ${points.me} a ${points.him}. Peloteo más largo: ${this.longest}.${record ? " ¡Tu mejor partida!" : ""}`, won);
  }

  private draw(dt: number) {
    const { ball, at, his, mesh, camera, corcho } = this;
    if (ball) mesh.position.set(ball.x, ball.y, ball.z);
    else if (this.serving) mesh.position.set(at.x, at.y + 0.1, PONG.plane - 0.35); else mesh.position.set(his.x, his.y + 0.1, -PONG.plane + 0.35);
    mesh.visible = !this.over;
    const { position: p } = mesh;
    this.trail.forEach((m, i) => { const to = i ? this.trail[i - 1].position : p; m.visible = !!ball && this.wait <= 0; m.position.lerp(to, ball && m.position.distanceTo(p) < 3 ? Math.min(1, dt * 30) : 1); });
    const on = Math.abs(p.x) <= PONG.wide && Math.abs(p.z) <= PONG.deep && p.y > 0;
    this.shadow.visible = mesh.visible; this.shadow.position.set(p.x, on ? 0.012 : PONG.fall + 0.012, p.z);
    // Aro que avisa de por dónde llegará.
    const coming = ball && this.toMe && this.wait <= 0 ? meet(ball, PONG.plane, TABLE) : null;
    this.mark.visible = !!coming;
    if (coming) { this.mark.position.set(coming.x, coming.y, PONG.plane - 0.12); this.mark.scale.setScalar(1 + Math.min(1, coming.t) * 1.8); }
    const push = Math.sin(this.swing * Math.PI);
    this.paddle.position.set(at.x, at.y, PONG.plane - push * 0.35);
    this.paddle.rotation.set(-0.25 - push * 0.35 + clamp(at.vy, -5, 5) * 0.05, clamp(-at.vx, -6, 6) * 0.07, clamp(-at.x * 0.28 - at.vx * 0.03, -0.9, 0.9));
    const back = Math.sin(his.swing * Math.PI);
    this.other.position.set(his.x, his.y, -PONG.plane + back * 0.35);
    this.other.rotation.set(0.25 + back * 0.35, 0, his.x * 0.25);
    camera.position.x += (at.x * 0.28 - camera.position.x) * Math.min(1, dt * 6);
    camera.position.y = 1.75; camera.position.z = camera.aspect < 0.9 ? 6.7 : 5.9;
    camera.lookAt(camera.position.x * 0.5, 0.32, -0.8);
    corcho.root.position.set(his.body, PONG.fall + 0.72, -3.75 + back * 0.12);
    corcho.root.rotation.y = clamp((p.x - his.body) * 0.18, -0.4, 0.4);
    this.energy *= Math.exp(-13 * dt);
    animateRabbit(corcho, "walk", false, 0, this.time, dt, his.joy > 0 ? "cheer" : this.energy > 0.05 ? "talk" : undefined, this.energy);
    // Sigue la pelota con la cabeza y se sorprende con los ojos.
    corcho.head.rotation.y += clamp((p.x - his.body) * 0.3, -0.6, 0.6);
    corcho.body.rotation.y += back * 0.35;
    if (his.shock > 0) { corcho.eyes.scale.y = 1.4; corcho.ears.rotation.x -= 0.4 * Math.min(1, his.shock); corcho.body.position.y += Math.abs(Math.sin(his.shock * 9)) * 0.03; }
  }
  protected action() { return this.serving && !this.ball && this.wait <= 0 ? "Sacar" : null; }
  protected stats() { return [{ label: "Tú", value: String(this.points.me) }, { label: "Corcho", value: String(this.points.him) }, { label: "Peloteo", value: String(this.rally) }]; }
}
