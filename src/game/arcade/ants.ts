import * as THREE from "three";
import { Arcade, clamp, pick, PETALS, rand, type ArcadeHost } from "./stage";

/**
 * Hormigas a ras de suelo: se mira la hierba con los propios ojos y se baja un
 * tarro de cristal encima de la que pase por el centro. Al final se cuentan y
 * se sueltan junto a su hormiguero.
 */
export type AntKind = "worker" | "leaf" | "red" | "queen";
export const ANTS = { seconds: 60, field: 5.2, /** Radio del tarro sobre el suelo. */ jar: 0.42, drop: 0.16, /** Desfile: cuándo sale el primero, cada cuánto y cuántas van. */ parade: { first: 13, every: 16, count: 7, gap: 0.3 } };
const KINDS: Record<AntKind, { speed: number; points: number; body: string; size: number }> = {
  worker: { speed: 0.75, points: 1, body: "#3b2a26", size: 1 },
  leaf: { speed: 0.6, points: 2, body: "#7a4630", size: 1.1 },
  red: { speed: 1.5, points: 3, body: "#b23a2c", size: 0.95 },
  queen: { speed: 0.95, points: 6, body: "#d79a2b", size: 1.6 },
};
export const antPoints = (kind: AntKind) => KINDS[kind].points;
/** Lo que vale un tarro: varias a la vez y varios aciertos seguidos multiplican, con tope. */
export const jarTimes = (inside: number, streak: number) => Math.min(3, Math.max(1, inside)) + Math.min(2, Math.floor(streak / 4));
export const jarHaul = (kinds: readonly AntKind[], streak: number) => kinds.reduce((sum, kind) => sum + KINDS[kind].points, 0) * jarTimes(kinds.length, streak);
/** Quién sale ahora: las rojas y la reina se hacen esperar. */
export function nextAnt(time: number, random = Math.random): AntKind {
  const dice = random();
  if (time > 20 && dice < 0.05) return "queen";
  if (time > 9 && dice < 0.24) return "red";
  return dice < 0.5 ? "leaf" : "worker";
}
/** Se atrapa lo que quede dentro del cristal cuando toca el suelo. */
export const underJar = (jar: { x: number; z: number }, ant: { x: number; z: number }) => Math.hypot(jar.x - ant.x, jar.z - ant.z) < ANTS.jar;

interface Ant { kind: AntKind; x: number; z: number; facing: number; turn: number; mesh: THREE.Group; legs: THREE.Group[]; scared: number; /** Va en el desfile: camina recta y no espera a nadie. */ line: boolean }

export class AntWatch extends Arcade {
  readonly id = "ants" as const;
  private ants: Ant[] = [];
  private yaw = 0;
  private pitch = -0.66;
  private left = ANTS.seconds;
  private wait = 0;
  private caught = 0;
  private points = 0;
  private streak = 0;
  private march = ANTS.parade.first;
  private column: { left: number; wait: number; x: number; z: number; facing: number } | null = null;
  private jar: THREE.Group;
  /** 0: en la mano; 1: contra el suelo. */
  private lower = 0;
  private falling = false;
  private hold = 0;
  private shut = false;
  private nest = { x: 1.9, z: -3.4 };

  constructor(host: ArcadeHost) {
    super(host, "#a9c878", [9, 20]);
    this.frame = { v: 54, h: 44 };
    const { builder: b } = host;
    this.bake((g) => {
      b.box(g, 0, -0.5, 0, 40, 1, 40, "#7f9a4f");
      for (let i = 0; i < 46; i++) { const p = b.cylinder(g, rand(-7, 7), 0.004 + i * 0.0003, rand(-9, 5), rand(0.5, 1.5), 0.01, ["#8bab59", "#74904a", "#93794f", "#a08457"][i % 4]); p.receiveShadow = false; }
      // Hierba, tréboles, piedrecitas y hojas caídas: aquí todo es enorme.
      for (let i = 0; i < 190; i++) { const [x, z] = this.edge(i); const h = rand(0.35, 1.05); const l = b.taper(g, x, h / 2, z, 0.05, 0.004, h, ["#5f8f3f", "#77a54c", "#8dbb5c"][i % 3], 4); l.rotation.set(rand(-0.4, 0.4), 0, rand(-0.4, 0.4)); }
      for (let i = 0; i < 26; i++) { const x = rand(-5.5, 5.5); const z = rand(-7, 3); for (let k = 0; k < 3; k++) b.sphere(g, x + Math.cos(k * 2.09) * 0.13, 0.07, z + Math.sin(k * 2.09) * 0.13, 0.13, i % 2 ? "#5b9148" : "#6da654", 0.22); }
      for (let i = 0; i < 24; i++) b.sphere(g, rand(-6, 6), 0.04, rand(-7, 3.4), rand(0.07, 0.24), i % 2 ? "#a9a08e" : "#c0b6a2", 0.6);
      for (let i = 0; i < 16; i++) { const l = b.sphere(g, rand(-5.5, 5.5), 0.05, rand(-7, 3), 0.34, ["#c98444", "#b0622f", "#d9a94e"][i % 3], 0.1); l.scale.z *= 0.5; l.rotation.y = rand(0, 6); }
      for (let i = 0; i < 12; i++) { const x = rand(-6, 6); const z = rand(-8, -1); const h = rand(0.8, 1.3); b.cylinder(g, x, h / 2, z, 0.03, h, "#5f8f3f"); for (let k = 0; k < 6; k++) b.sphere(g, x + Math.cos(k * 1.05) * 0.17, h, z + Math.sin(k * 1.05) * 0.17, 0.12, PETALS[i % 6], 0.4); b.sphere(g, x, h + 0.03, z, 0.1, "#f7c64f", 0.6); }
      // El hormiguero, con su boca.
      b.sphere(g, this.nest.x, 0, this.nest.z, 0.95, "#a37b4c", 0.62); b.sphere(g, this.nest.x, 0.3, this.nest.z, 0.55, "#b68c58", 0.7); b.cylinder(g, this.nest.x, 0.665, this.nest.z, 0.17, 0.05, "#3a2a1e");
      const twig = b.cylinder(g, -2.6, 0.09, -2.2, 0.09, 2.6, "#7a5638"); twig.rotation.set(Math.PI / 2, 0, 0.7);
    });
    this.jar = new THREE.Group();
    const glass = this.keep(new THREE.MeshLambertMaterial({ color: "#e9fbff", transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }));
    const rim = this.keep(new THREE.MeshLambertMaterial({ color: "#d9f1f6", transparent: true, opacity: 0.85 }));
    const wall = new THREE.Mesh(this.keep(new THREE.CylinderGeometry(0.34, 0.42, 0.8, 24, 1, true)), glass);
    const roof = new THREE.Mesh(this.keep(new THREE.CylinderGeometry(0.34, 0.34, 0.03, 24)), glass);
    const ring = new THREE.Mesh(this.keep(new THREE.TorusGeometry(0.42, 0.022, 6, 28)), rim);
    wall.position.y = 0.4; roof.position.y = 0.8; ring.rotation.x = Math.PI / 2; ring.position.y = 0.02;
    this.jar.add(wall, roof, ring);
    this.scene.add(this.jar);
    this.hint = "Arrastra para mirar. Toca para bajar el tarro.";
    this.say("De rodillas y sin hacer ruido. Ahí abajo hay una ciudad entera.", true);
  }

  /** La hierba alta rodea el claro por donde se camina. */
  private edge(i: number): [number, number] {
    const a = i * 2.39996;
    const r = 3.6 + (i % 17) * 0.28;
    return [Math.cos(a) * r, Math.sin(a) * r * 0.95 - 1.4];
  }

  /** Dónde mira el centro de la pantalla sobre el suelo. */
  private get target() {
    const reach = this.camera.position.y / Math.tan(-this.pitch);
    return { x: this.camera.position.x - Math.sin(this.yaw) * reach, z: this.camera.position.z - Math.cos(this.yaw) * reach };
  }

  protected play(dt: number) {
    const { input } = this;
    this.yaw = clamp(this.yaw - input.drag.x * 0.8 - input.move.x * dt * 0.75, -0.95, 0.95);
    this.pitch = clamp(this.pitch - input.drag.y * 0.8 + input.move.y * dt * 0.6, -1.35, -0.42);
    this.camera.position.set(Math.sin(this.time * 0.7) * 0.03, 2.5 + Math.sin(this.time * 1.3) * 0.02, 2.4);
    this.camera.rotation.set(this.pitch, this.yaw, 0, "YXZ");
    if (!this.over) {
      this.left = Math.max(0, this.left - dt);
      if ((this.wait -= dt) <= 0 && this.ants.length < 9) { this.spawn(nextAnt(this.time)); this.wait = rand(0.7, 1.5); }
      this.parade(dt);
      if (this.time > 7 && this.caught > 0) this.hint = null;
      // Tocar baja el tarro; arrastrar solo mira.
      if (input.pressed) this.travel = 0;
      this.travel += Math.hypot(input.drag.x, input.drag.y);
      if ((input.released && this.travel < 0.025 || this.queued) && !this.falling && this.hold <= 0) this.falling = true;
      this.queued = false;
    }
    this.moveJar(dt);
    this.carry(dt);
    for (const ant of this.ants) this.walk(ant, dt);
    if (!this.over && this.left === 0) this.end();
  }
  private travel = 0;
  private queued = false;
  tap() { if (this.over) super.tap(); else this.queued = true; }

  private moveJar(dt: number) {
    const goal = this.target;
    if (this.falling) {
      this.lower = Math.min(1, this.lower + dt / ANTS.drop);
      if (this.lower === 1 && !this.shut) { this.shut = true; this.falling = false; this.hold = 0.75; this.close(); }
    } else if (this.hold > 0) this.hold -= dt;
    else { this.shut = false; this.lower = Math.max(0, this.lower - dt * 5); }
    if (!this.shut) {
      const k = Math.min(1, dt * 16);
      this.jar.position.x += (goal.x - this.jar.position.x) * k;
      this.jar.position.z += (goal.z - this.jar.position.z) * k;
    }
    this.jar.position.y = (1 - this.lower) * 0.62 + 0.02;
    this.jar.rotation.x = (1 - this.lower) * 0.16;
  }

  /** Cada tanto cruza una fila entera por el mismo hilo de olor: un buen tarro coge varias. */
  private kept: Array<{ ant: Ant; dx: number; dz: number; gone: number }> = [];
  /** Dan vueltas pegadas al vidrio y suben con el tarro. */
  private carry(dt: number) {
    const { position: jar } = this.jar;
    this.kept = this.kept.filter((k) => {
      const { mesh, legs } = k.ant;
      if (this.shut) {
        const a = Math.atan2(k.dx, k.dz) + dt * 3.2, r = Math.min(0.24, Math.hypot(k.dx, k.dz) + dt * 0.2);
        k.dx = Math.sin(a) * r; k.dz = Math.cos(a) * r; mesh.rotation.y = a + Math.PI / 2;
      } else k.gone += dt / 0.32;
      mesh.position.set(jar.x + k.dx, jar.y + (k.gone > 0 ? 0.06 : 0), jar.z + k.dz);
      mesh.scale.setScalar(Math.max(0.01, KINDS[k.ant.kind].size * 1.15 * (1 - k.gone)));
      legs.forEach((leg, i) => { leg.rotation.y = Math.sin(this.time * 30 + i * Math.PI) * 0.32; });
      if (k.gone < 1) return true;
      mesh.removeFromParent();
      return false;
    });
  }
  private parade(dt: number) {
    if (!this.column) {
      if ((this.march -= dt) > 0 || this.left < 9) return;
      this.march = ANTS.parade.every;
      const side = Math.random() < 0.5 ? -1 : 1;
      const x = side * 2.9;
      const z = rand(-2, -0.6);
      this.column = { left: ANTS.parade.count, wait: 0, x, z, facing: Math.atan2(-x, rand(-1.5, -0.4) - z) };
      this.note("¡Desfile! Van en fila", true, 1.6);
      this.host.sfx("rescue", 0.4);
    }
    const { column } = this;
    if ((column.wait -= dt) > 0) return;
    column.wait = ANTS.parade.gap / this.pace("worker");
    this.spawn("worker", column);
    if (--column.left === 0) this.column = null;
  }
  private pace(kind: AntKind) { return KINDS[kind].speed * (1 + this.time / 140); }

  private close() {
    const inside = this.ants.filter((ant) => underJar(this.jar.position, ant));
    this.host.sfx("thud", 0.4);
    this.burst(this.jar.position.x, 0.1, this.jar.position.z, ["#a08457", "#8bab59"], 7, 1.2, 0.04);
    if (!inside.length) {
      this.streak = 0;
      for (const ant of this.ants) if (Math.hypot(ant.x - this.jar.position.x, ant.z - this.jar.position.z) < 1.3) { ant.scared = 1.4; ant.line = false; }
      this.note(pick(["¡Se escapó!", "Casi…"]), false, 0.8);
      return;
    }
    const gain = jarHaul(inside.map((ant) => ant.kind), this.streak);
    this.streak++;
    this.caught += inside.length;
    this.points += gain;
    // Siguen a la vista bajo el vidrio; se van cuando el tarro sube con ellas.
    this.ants = this.ants.filter((ant) => !inside.includes(ant));
    for (const ant of inside) this.kept.push({ ant, dx: ant.x - this.jar.position.x, dz: ant.z - this.jar.position.z, gone: 0 });
    this.host.sfx(inside.some((a) => a.kind === "queen") ? "cheese" : "pickup", 0.6);
    this.host.buzz(18);
    this.note(inside.some((a) => a.kind === "queen") ? `¡La reina! +${gain}` : inside.length > 1 ? `¡${inside.length} a la vez! +${gain}` : this.streak % 4 === 0 && this.streak <= 8 ? `¡${this.streak} tarros seguidos! +${gain}` : `+${gain}`);
    if (this.caught === 1 || this.caught % 6 === 0) this.say(pick(["Una hormiga levanta cincuenta veces su peso. Yo, un queso.", "Se saludan con las antenas. Fíjate: siempre se paran a saludar.", "Las que llevan hojas no se las comen: cultivan un huerto con ellas.", "Siguen un hilo de olor. Por eso nunca se pierden."]), true);
  }

  private spawn(kind: AntKind, line?: { x: number; z: number; facing: number }) {
    const { builder: b } = this.host;
    const { body, size } = KINDS[kind];
    const mesh = new THREE.Group();
    this.bake((g) => {
      b.sphere(g, 0, 0.1, -0.17, 0.115, body, 0.85); b.sphere(g, 0, 0.1, 0, 0.06, body); b.sphere(g, 0, 0.12, 0.13, 0.085, body, 0.9);
      for (const s of [-1, 1]) { b.sphere(g, s * 0.045, 0.15, 0.19, 0.022, "#fffaf0"); b.sphere(g, s * 0.047, 0.152, 0.208, 0.011, "#1f1717"); const a = b.cylinder(g, s * 0.05, 0.2, 0.24, 0.008, 0.14, body); a.rotation.set(0.9, 0, -s * 0.4); }
      if (kind === "leaf") { const l = b.sphere(g, 0, 0.33, 0.02, 0.24, "#6fae48", 0.12); l.rotation.x = 0.5; l.rotation.z = 0.6; }
      if (kind === "queen") { for (let i = 0; i < 5; i++) b.taper(g, Math.cos(i * 1.257) * 0.045, 0.23, 0.12 + Math.sin(i * 1.257) * 0.045, 0.018, 0.003, 0.08, "#ffe27a", 5); b.sphere(g, 0, 0.1, -0.2, 0.15, "#c8862a", 0.8); }
    }, mesh);
    const legs = [0, 1].map((side) => this.bake((g) => { for (const z of [-0.07, 0, 0.07]) { const l = b.cylinder(g, (side ? 1 : -1) * 0.1, 0.06, z, 0.011, 0.17, body); l.rotation.z = (side ? 1 : -1) * 0.95; } }, mesh));
    mesh.scale.setScalar(size * 1.15);
    // Salen del hormiguero o de entre la hierba.
    const home = Math.random() < 0.45;
    const a = rand(-2.6, -0.5);
    const from = line ? { x: line.x, z: line.z } : home ? { x: this.nest.x + rand(-0.5, 0.1), z: this.nest.z + 0.95 } : { x: Math.cos(a) * 3.4, z: Math.sin(a) * 3 - 0.6 };
    const facing = line?.facing ?? Math.atan2(rand(-1, 1) - from.x, rand(-1.6, 0.2) - from.z);
    this.scene.add(mesh);
    this.ants.push({ kind, ...from, facing, turn: 0, mesh, legs, scared: 0, line: !!line });
  }

  private walk(ant: Ant, dt: number) {
    ant.scared = Math.max(0, ant.scared - dt);
    if (ant.line) ant.turn = 0;
    else ant.turn += (rand(-1, 1) * 5 - ant.turn * 1.4) * dt;
    ant.facing += ant.turn * dt * 1.6;
    // Al llegar al borde del claro dan la vuelta, siempre a la vista.
    const cx = ant.x;
    const cz = ant.z + 1.1;
    if (ant.line) { if (Math.hypot(cx, cz) > 3.1 && cx * Math.sin(ant.facing) > 0) { this.remove(ant); return; } }
    else if (Math.hypot(cx, cz * 1.15) > 2.7) { const home = Math.atan2(-cx, -cz); ant.facing += Math.atan2(Math.sin(home - ant.facing), Math.cos(home - ant.facing)) * dt * 2.6; }
    const speed = this.pace(ant.kind) * (ant.scared ? 1.9 : 1);
    ant.x += Math.sin(ant.facing) * speed * dt;
    ant.z += Math.cos(ant.facing) * speed * dt;
    ant.mesh.position.set(ant.x, Math.abs(Math.sin(this.time * 20 + ant.x)) * 0.012, ant.z);
    ant.mesh.rotation.y = ant.facing;
    ant.legs.forEach((leg, i) => { leg.rotation.y = Math.sin(this.time * 24 * speed + i * Math.PI) * 0.32; });
  }
  private remove(ant: Ant) {
    this.ants = this.ants.filter((a) => a !== ant);
    ant.mesh.removeFromParent();
  }

  private end() {
    const record = this.host.keep("ants", this.points);
    this.finish(`${this.caught} hormigas, ${this.points} puntos.${record ? " ¡Tu mejor marca!" : ""}`, record || this.points >= 20);
    this.say(this.caught ? "Y ahora, todas de vuelta a casa. Que las esperan para cenar." : "Hoy han ganado ellas. Son muchas y muy listas.", true);
  }
  protected action() { return "Bajar el tarro"; }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Hormigas", value: String(this.caught) }, { label: "Puntos", value: String(this.points) }]; }
}
