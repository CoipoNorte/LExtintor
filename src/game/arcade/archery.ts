import * as THREE from "three";
import { ringScore, RINGS } from "../campActivities";
import { Arcade, clamp, pick, PETALS, plantTree, rand, type ArcadeHost } from "./stage";
import { buildBee } from "./critters";

/** Galería de arco: tres rondas, cada una con blancos más vivos que la anterior. */
export type Mark = "rings" | "apple" | "balloon" | "log" | "duck" | "mill" | "acorn" | "bell" | "hive";
export const BOW = { rounds: 3, arrows: 4, speed: 34, drop: 5, zero: 13 };
/** Puntos de cada blanco; la diana cuenta por anillos y la colmena resta. */
export const MARK_POINTS: Record<Exclude<Mark, "rings">, number> = { apple: 8, balloon: 6, log: 8, duck: 12, mill: 12, acorn: 15, bell: 20, hive: -10 };
const REACH: Record<Mark, number> = { rings: 0.52 * 1.3, apple: 0.24, balloon: 0.34, log: 0.46, duck: 0.42, mill: 0.3, acorn: 0.22, bell: 0.3, hive: 0.42 };
const HITS: Record<Mark, string> = { rings: "", apple: "¡Manzana al centro!", balloon: "¡Pum!", log: "¡Tronco!", duck: "¡Cuac de madera!", mill: "¡Molinillo!", acorn: "¡Bellota! Vaya puntería.", bell: "¡Tilín! La campana dorada.", hive: "¡La colmena no! Perdón, abejas." };
/** Puntos de un disparo a `distance` del centro; 0 si no lo toca. */
export function markScore(kind: Mark, distance: number): number {
  if (distance > REACH[kind]) return 0;
  return kind === "rings" ? ringScore(distance / 1.3) : MARK_POINTS[kind];
}
/** Altura extra con la que sale la flecha para dar donde se mira a `zero` metros. */
export const arrowDrop = (distance: number) => 0.5 * BOW.drop * ((distance / BOW.speed) ** 2 - distance * BOW.zero / BOW.speed ** 2);

interface Target { kind: Mark; mesh: THREE.Group; x: number; y: number; z: number; seed: number; gone: boolean; fall: number; move: (t: number, self: Target) => void }
interface Shot { mesh: THREE.Group; at: THREE.Vector3; v: THREE.Vector3; done: boolean; age: number }

export class BowGallery extends Arcade {
  readonly id = "bow" as const;
  private yaw = 0;
  private pitch = 0;
  private draw = 0;
  private wind = 0;
  private round = 0;
  private left = BOW.arrows;
  private score = 0;
  private targets: Target[] = [];
  private shot: Shot | null = null;
  private rest = 0;
  private bow = new THREE.Group();
  private nocked: THREE.Group;
  private strings: THREE.Mesh[] = [];
  private bees: Array<ReturnType<typeof buildBee>> = [];
  private angry = 0;
  private clouds: THREE.Group;

  constructor(host: ArcadeHost) {
    super(host, "#bfe3ea", [30, 90]);
    this.frame = { v: 40, h: 40 };
    const { builder: b } = host;
    this.scene.add(this.camera);
    this.bake((g) => {
      b.box(g, 0, -0.5, -22, 90, 1, 64, "#7f9f5c");
      for (let i = 0; i < 9; i++) b.sphere(g, -32 + i * 8, -2, -46, rand(6, 9), i % 2 ? "#a3bf86" : "#93b27a", 0.7);
      for (let i = 0; i < 44; i++) { const s = i % 2 ? 1 : -1; plantTree(b, g, i < 24 ? s * rand(9, 17) : rand(-20, 20), 0, i < 24 ? -rand(3, 27) : -rand(29, 36), rand(1.3, 2.1), i); }
      for (let i = 0; i < 90; i++) { const x = rand(-9, 9); const z = -rand(3.5, 27); if (i % 3) { b.cylinder(g, x, 0.12, z, 0.018, 0.26, "#5f8f49"); b.sphere(g, x, 0.28, z, 0.08, PETALS[i % 6], 0.6); } else b.sphere(g, x, 0.02, z, rand(0.14, 0.3), "#8bb060", 0.5); }
      // Mostrador, setos y vallas que separan las distancias.
      b.soft(g, 0, 0.72, -1.05, 5, 0.1, 0.5, "#c99a5e", 0.03);
      for (const z of [-9, -15, -21]) for (let i = 0; i < 9; i++) { b.soft(g, -7.2 + i * 1.8, 0.3, z - 0.7, 1.66, 0.09, 0.07, "#c9a070", 0.02); b.taper(g, -8.1 + i * 1.8, 0.25, z - 0.7, 0.06, 0.05, 0.6, "#8a6242", 6); }
    });
    this.clouds = this.bake((g) => { for (let i = 0; i < 7; i++) for (const [x, y, r] of [[0, 0, 1.6], [1.7, -0.2, 1.1], [-1.6, -0.2, 1.1]]) b.sphere(g, -36 + i * 12 + x, 13 + (i % 3) * 3 + y, -52, r, "#fbfdfb", 0.7); });
    const limb = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.05, 0.34], [0, 0.24], [-0.07, 0.1], [-0.075, 0], [-0.07, -0.1], [0, -0.24], [0.05, -0.34]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 26, 0.011, 7);
    this.part(this.bow, limb, "#7b5ea0");
    this.part(this.bow, new THREE.CylinderGeometry(0.0145, 0.0145, 0.11, 10), "#f2a93b").position.x = -0.075;
    for (let i = 0; i < 2; i++) this.strings.push(this.part(this.bow, new THREE.CylinderGeometry(0.0022, 0.0022, 1, 4), "#fff8ea"));
    this.bow.position.set(0.13, -0.1, -0.8);
    this.bow.rotation.z = -0.34;
    this.nocked = this.makeArrow();
    this.bow.add(this.nocked);
    this.camera.add(this.bow);
    this.hint = "Mantén, arrastra para apuntar y suelta.";
    this.setRound(0);
    this.say("Hay blancos de todo tipo. Cuanto más pequeño o más lejos, más vale. ¡Y a la colmena, ni mirarla!");
  }

  private part(parent: THREE.Object3D, geometry: THREE.BufferGeometry, color: string) {
    const mesh = new THREE.Mesh(this.keep(geometry), this.keep(new THREE.MeshLambertMaterial({ color })));
    parent.add(mesh);
    return mesh;
  }
  private makeArrow() {
    const arrow = new THREE.Group();
    this.part(arrow, new THREE.CylinderGeometry(0.007, 0.007, 0.62, 6), "#d8b47a").rotation.x = Math.PI / 2;
    const head = this.part(arrow, new THREE.ConeGeometry(0.018, 0.05, 8), "#8d99a3");
    head.rotation.x = -Math.PI / 2;
    head.position.z = -0.33;
    for (const r of [0, Math.PI / 2]) { const feather = this.part(arrow, new THREE.BoxGeometry(0.042, 0.003, 0.08), "#e2543f"); feather.position.z = 0.25; feather.rotation.z = r; }
    return arrow;
  }

  private add(kind: Mark, x: number, y: number, z: number, move: Target["move"] = () => {}, color = 0) {
    const { builder: b } = this.host;
    const mesh = this.bake((g) => {
      const post = (h: number) => b.taper(g, 0, -h / 2 - 0.12, 0, 0.05, 0.04, h, "#8a6242", 7);
      if (kind === "rings") { RINGS.slice().reverse().forEach(([r], i) => { b.cylinder(g, 0, 0, i * 0.012, r * 1.3, 0.05, ["#fff6e4", "#4f8a92", "#fff6e4", "#d9483b", "#f7c64f"][i]).rotation.x = Math.PI / 2; }); for (const s of [-1, 1]) b.taper(g, s * 0.36, -y / 2, -0.09, 0.045, 0.04, y + 0.3, "#8a6242", 6).rotation.z = s * 0.2; }
      else if (kind === "apple") { b.sphere(g, 0, 0, 0, 0.21, "#e0503f", 0.92); b.cylinder(g, 0.02, 0.23, 0, 0.014, 0.12, "#7a5638").rotation.z = -0.3; b.sphere(g, 0.09, 0.24, 0, 0.06, "#7ba352", 0.4); b.taper(g, 0, -y / 2 - 0.1, 0, 0.36, 0.3, y - 0.2, "#8c6846", 12); b.cylinder(g, 0, -0.2, 0, 0.28, 0.02, "#e0c08c"); }
      else if (kind === "balloon") { const c = PETALS[color % 6]; b.sphere(g, 0, 0, 0, 0.3, c, 1.15); b.sphere(g, -0.1, 0.12, 0.23, 0.05, "#ffffff"); b.taper(g, 0, -0.36, 0, 0.05, 0.02, 0.07, c, 8); b.cylinder(g, 0, -0.85, 0, 0.008, 0.95, "#fff8ea"); }
      else if (kind === "log") { b.cylinder(g, 0, 0, 0, 0.44, 0.3, "#7d5a3b").rotation.x = Math.PI / 2; for (const [r, c] of [[0.38, "#e0c08c"], [0.27, "#c99a5e"], [0.17, "#e0c08c"], [0.08, "#d9483b"]] as const) b.cylinder(g, 0, 0, 0.16 + (0.4 - r) * 0.03, r, 0.02, c).rotation.x = Math.PI / 2; for (const s of [-1, 1]) b.cylinder(g, s * 0.2, 1.5, 0, 0.012, 2.3, "#e6d2a8"); }
      else if (kind === "duck") { b.soft(g, 0, -0.05, 0, 0.62, 0.36, 0.12, "#f7c64f", 0.09); b.sphere(g, 0.24, 0.24, 0, 0.17, "#f7c64f").scale.z = 0.07; b.soft(g, 0.45, 0.22, 0, 0.16, 0.07, 0.06, "#f0862f", 0.02); b.sphere(g, 0.28, 0.28, 0.07, 0.03, "#2b2222"); b.soft(g, -0.06, -0.03, 0.07, 0.3, 0.17, 0.04, "#fff3da", 0.06); b.soft(g, 0, -0.27, 0, 0.7, 0.07, 0.2, "#8a6242", 0.02); }
      else if (kind === "mill") { for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; const v = b.gable(g, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0, 0.3, 0.5, 0.03, PETALS[i]); v.rotation.z = a - Math.PI / 2; } b.cylinder(g, 0, 0, 0.04, 0.17, 0.05, "#fff6e4").rotation.x = Math.PI / 2; b.cylinder(g, 0, 0, 0.06, 0.09, 0.05, "#d9483b").rotation.x = Math.PI / 2; }
      else if (kind === "acorn") { b.sphere(g, 0, -0.04, 0, 0.16, "#c98b4a", 1.2); b.sphere(g, 0, 0.1, 0, 0.18, "#7a5638", 0.6); b.cylinder(g, 0, 0.24, 0, 0.02, 0.1, "#7a5638"); b.cylinder(g, 0, 1.4, 0, 0.007, 2.3, "#e6d2a8"); }
      else if (kind === "bell") { b.taper(g, 0, 0, 0, 0.27, 0.13, 0.36, "#f2c04a", 16); b.sphere(g, 0, 0.18, 0, 0.13, "#f2c04a", 0.7); b.sphere(g, 0, -0.22, 0, 0.07, "#a8712d"); b.cylinder(g, 0, -0.17, 0, 0.285, 0.04, "#ffe08a"); b.cylinder(g, 0, 1.3, 0, 0.012, 2.1, "#e6d2a8"); }
      else { for (let i = 0; i < 5; i++) b.taper(g, 0, -0.3 + i * 0.16, 0, [0.28, 0.36, 0.38, 0.3, 0.18][i], [0.36, 0.38, 0.3, 0.18, 0.05][i], 0.17, i % 2 ? "#e0a93f" : "#edbf5c", 14); b.cylinder(g, 0, -0.1, 0.36, 0.08, 0.04, "#4a3324").rotation.x = Math.PI / 2; post(y); }
    });
    if (kind === "mill") { const pole = this.bake((g) => b.taper(g, x, y / 2, z - 0.08, 0.06, 0.05, y, "#8a6242", 7)); mesh.userData.pole = pole; }
    if (kind === "log" || kind === "acorn" || kind === "bell") mesh.userData.pole = this.bake((g) => { b.taper(g, x - 1.7, 1.9, z - 0.1, 0.12, 0.09, 3.8, "#7a5638", 8); b.taper(g, x - 0.2, 3.7, z - 0.1, 0.08, 0.06, 3.2, "#7a5638", 7).rotation.z = Math.PI / 2; for (let i = 0; i < 4; i++) b.sphere(g, x - 1.9 + i * 0.5, 3.9 + (i % 2) * 0.2, z - 0.1, 0.45, i % 2 ? "#7ba352" : "#93b45f", 0.75); });
    this.targets.push({ kind, mesh, x, y, z, seed: rand(0, 6.28), gone: false, fall: 0, move });
  }

  private setRound(round: number) {
    for (const t of this.targets) { t.mesh.removeFromParent(); (t.mesh.userData.pole as THREE.Group | undefined)?.removeFromParent(); }
    this.targets = [];
    this.bees = [];
    this.round = round;
    this.left = BOW.arrows;
    this.wind = round < 2 ? 0 : rand(2, 4) * (Math.random() < 0.5 ? -1 : 1);
    const drift = (wide: number, speed: number, high = 0): Target["move"] => (t, self) => { const k = t * speed + self.seed; self.mesh.position.set(self.x + Math.sin(k) * wide, self.y + Math.sin(k * 1.7) * high, self.z); };
    const swing = (long: number, wide: number, speed: number): Target["move"] => (t, self) => { const a = Math.sin(t * speed + self.seed) * wide; self.mesh.position.set(self.x + Math.sin(a) * long, self.y + long - Math.cos(a) * long, self.z); self.mesh.rotation.z = a; };
    const spin: Target["move"] = (t, self) => { self.mesh.position.set(self.x, self.y, self.z); self.mesh.rotation.z = t * 2.4; };
    if (round === 0) {
      this.add("rings", 0, 1.5, -10);
      this.add("apple", -2.6, 0.95, -8);
      for (let i = 0; i < 3; i++) this.add("balloon", 2.3 + i * 0.85, 1.9 + (i % 2) * 0.55, -9.5, drift(0.12, 1.2, 0.12), i);
      this.add("hive", 4.6, 1.15, -13);
    } else if (round === 1) {
      this.add("log", -2.2, 1.7, -12, swing(2.2, 0.55, 1.5));
      this.add("duck", 0.6, 0.95, -9, drift(2.8, 0.75));
      this.add("mill", 3.7, 1.9, -14, spin);
      this.add("acorn", -4.9, 1.8, -13, swing(2, 0.22, 1.8));
      this.add("hive", 1.2, 1.35, -14.5);
      this.add("balloon", 2.6, 2.5, -11, drift(0.3, 0.9, 0.5), 3);
    } else {
      this.add("bell", 1.8, 2.2, -21, swing(1.6, 0.16, 1.3));
      this.add("rings", -2.4, 1.6, -16, drift(1.7, 0.6));
      this.add("duck", 1, 0.95, -11, drift(3.4, 1.05));
      this.add("acorn", 5.2, 1.9, -15, swing(2, 0.4, 1.7));
      this.add("hive", -0.4, 1.3, -13.5, drift(1.3, 0.5));
      for (let i = 0; i < 2; i++) this.add("balloon", -4.6 + i * 1.4, 2, -13, drift(0.4, 0.8, 1.1), i + 2);
    }
    this.note(["Ronda 1: buen pulso", "Ronda 2: se mueven", "Ronda 3: hay viento"][round], true, 1.8);
    if (round) this.host.sfx("clear", 0.45);
  }

  protected play(dt: number) {
    const { input } = this;
    const t = this.time;
    this.clouds.position.x = Math.sin(t * 0.02) * 6 + this.wind * t * 0.05;
    for (const target of this.targets) {
      if (!target.gone) target.move(t, target);
      else if (target.kind === "balloon") target.mesh.visible = false;
      else if (target.kind === "apple" || target.kind === "acorn" || target.kind === "duck") { target.fall += dt; target.mesh.rotation.x -= dt * 5; target.mesh.position.y = Math.max(0.1, target.mesh.position.y - target.fall * 9 * dt); if (target.fall > 1) target.mesh.visible = false; }
      else target.move(t, target);
      if (target.kind === "hive" && this.angry > 0) target.mesh.rotation.z = Math.sin(t * 40) * 0.06;
    }
    if (this.angry > 0) {
      this.angry -= dt;
      this.bees.forEach((bee, i) => { const a = t * 5 + i * 1.3; bee.flap(Math.sin(t * 60) * 0.7); bee.root.position.set(Math.sin(a) * (0.5 + i * 0.1) + Math.sin(this.yaw) * -4, 1.6 + Math.cos(a * 1.3) * 0.4, -4 + Math.cos(a) * 0.6); });
      if (this.angry <= 0) { for (const bee of this.bees) bee.root.removeFromParent(); this.bees = []; }
    }
    // El pulso tiembla más en cada ronda; con la cuerda tensa, menos.
    this.yaw = clamp(this.yaw + input.drag.x * 0.55 + input.move.x * dt * 0.26, -0.5, 0.5);
    this.pitch = clamp(this.pitch - input.drag.y * 0.55 + input.move.y * dt * 0.22, -0.2, 0.28);
    const shake = (0.007 + this.round * 0.0025) * (1 - this.draw * 0.35);
    const yaw = this.yaw + (Math.sin(t * 1.35) + Math.sin(t * 2.9) * 0.35) * shake;
    const pitch = this.pitch + (Math.cos(t * 1.1) * 0.8 + Math.sin(t * 2.3) * 0.3) * shake;
    const dir = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    this.camera.position.set(0, 1.55, 0.4);
    this.camera.lookAt(this.camera.position.clone().add(dir));
    this.camera.updateMatrixWorld();
    if (!this.over && !this.shot && this.left > 0 && t > 0.5) {
      if (input.held) this.draw = Math.min(1, this.draw + dt * 2.4);
      else if (input.released && this.draw > 0.45) this.loose(dir);
      else this.draw = Math.max(0, this.draw - dt * 6);
    }
    this.nocked.visible = this.left > 0 && !this.shot;
    this.nocked.position.set(-0.05, 0, -0.08 + this.draw * 0.16);
    this.strings.forEach((string, i) => {
      const a = new THREE.Vector3(0.05, i ? 0.34 : -0.34, 0);
      const c = new THREE.Vector3(0.05, 0, this.draw * 0.16);
      string.position.copy(a).add(c).multiplyScalar(0.5);
      string.scale.set(1, a.distanceTo(c), 1);
      string.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.sub(a).normalize());
    });
    if (this.shot) this.fly(dt);
    else if (this.left === 0 && !this.over && (this.rest -= dt) <= 0) {
      if (this.round + 1 < BOW.rounds) this.setRound(this.round + 1);
      else this.end();
    }
    if (t > 14) this.hint = this.round === 2 ? "Compensa el viento y, de lejos, apunta más alto." : null;
  }

  private loose(dir: THREE.Vector3) {
    const mesh = this.makeArrow();
    this.scene.add(mesh);
    const v = dir.clone().multiplyScalar(BOW.speed);
    v.y += BOW.drop * BOW.zero / BOW.speed / 2;
    this.shot = { mesh, at: this.camera.position.clone().add(new THREE.Vector3(0, -0.02, 0)), v, done: false, age: 0 };
    this.left--;
    this.draw = 0;
    this.rest = 1;
    this.host.sfx("bow", 1);
  }

  private fly(dt: number) {
    const shot = this.shot!;
    shot.age += dt;
    // Pasos cortos: a esta velocidad se saltaría un blanco fino.
    const steps = Math.max(1, Math.ceil((BOW.speed * dt) / 0.25));
    for (let i = 0; i < steps; i++) {
      const h = dt / steps;
      const before = shot.at.z;
      shot.v.y -= BOW.drop * h;
      shot.v.x += this.wind * h;
      shot.at.addScaledVector(shot.v, h);
      for (const target of this.targets) {
        const p = target.mesh.position;
        if (target.gone || p.z > before || p.z < shot.at.z) continue;
        const points = markScore(target.kind, Math.hypot(shot.at.x - p.x, shot.at.y - p.y));
        if (points) { this.strike(target, points, shot); return; }
      }
      if (shot.at.y < 0.05 || shot.at.z < -32) { this.shot = null; this.host.sfx("thud", 0.4); if (shot.at.z < -32) shot.mesh.visible = false; this.note("Entre la hierba. La recogemos luego.", false); return; }
    }
    shot.mesh.position.copy(shot.at);
    shot.mesh.lookAt(shot.at.clone().sub(shot.v));
  }

  private strike(target: Target, points: number, shot: Shot) {
    const { host } = this;
    const p = target.mesh.position;
    this.shot = null;
    this.score = Math.max(0, this.score + points);
    target.gone = !["rings", "log", "mill", "hive"].includes(target.kind);
    if (target.gone && target.kind !== "bell") shot.mesh.visible = false;
    else { shot.mesh.position.copy(target.mesh.worldToLocal(shot.at.clone())); target.mesh.add(shot.mesh); }
    this.burst(p.x, p.y, p.z + 0.3, points > 0 ? PETALS : ["#4a3324", "#f7c445"], points > 0 ? 18 : 10, 2.4, 0.07);
    host.buzz(points >= 10 ? [20, 30, 20] : 15);
    if (target.kind === "balloon") host.sfx("boom", 0.5);
    else if (target.kind === "bell") host.bell();
    else host.sfx(points < 0 ? "splash" : "hit", 0.8);
    if (target.kind === "hive") {
      this.angry = 2.6;
      if (!this.bees.length) for (let i = 0; i < 5; i++) { const bee = buildBee(host.builder); bee.root.scale.setScalar(0.4); this.scene.add(bee.root); this.bees.push(bee); }
      this.say(pick(["Pídeles perdón. Bajito.", "Son muy buenas vecinas… si no les tiras flechas."]));
    } else if (points >= 12) this.say(pick(["¡Pero qué ojo!", "¿Has visto eso? ¡Otra vez, otra vez!", "Eso no ha sido suerte. Bueno, un poquito."]));
    const text = target.kind === "rings" ? points === 10 ? "¡En el centro!" : "¡Diana!" : HITS[target.kind];
    this.note(`${text} ${points > 0 ? "+" : ""}${points}`, points > 0);
  }

  private end() {
    const { score } = this;
    const record = this.host.keep("bow", score);
    this.finish(`${score} puntos.${record && score ? " ¡Tu mejor marca!" : score >= 90 ? " ¡Ojo de halcón!" : " Buen pulso."}`, score >= 60 || record && score > 0);
    this.say(score >= 60 ? "Los blancos piden una tregua. Yo también." : "Con este viento, ni la flecha sabía adónde iba. ¿Otra ronda?");
  }
  protected aim() { return { x: 0.5, y: 0.5 }; }
  protected stats() {
    const stats = [{ label: "Ronda", value: `${this.round + 1}/${BOW.rounds}` }, { label: "Flechas", value: String(this.left) }, { label: "Puntos", value: String(this.score) }];
    if (this.wind) stats.push({ label: "Viento", value: `${this.wind < 0 ? "←" : "→"} ${Math.round(Math.abs(this.wind) * 3)}` });
    return stats;
  }
}
