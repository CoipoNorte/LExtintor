import * as THREE from "three";
import { isCrisp, ringScore } from "../arcade/archery";
import { ARCHERY_RANGE } from "../world/scenarioLevel";
import { type CampCore, clamp, rand } from "./campCore";

export const ARROWS = 5;
/** Lo que valen los globos que rondan la diana y soltar en lo verde. */
export const CAMP_BOW = { balloon: 6, gold: 12, crisp: 2, reach: 0.17 };
const BOW_GOOD = 30;
const BOW_GREAT = 55;

/** Tiro con arco del campamento: cinco flechas, la diana y tres globos. */
export class CampBow {
  aim = { x: 0, y: 0 };
  sway = { x: 0, y: 0 };
  draw = 0;
  full = 0;
  combo = 0;
  balloons: Array<{ mesh: THREE.Group; seed: number; gold: boolean; gone: number; at: THREE.Vector3 }> = [];
  arrowsLeft = 0;
  score = 0;
  bow: THREE.Group | null = null;
  arrow: THREE.Group | null = null;
  flight: { mesh: THREE.Group; from: THREE.Vector3; to: THREE.Vector3; t: number; points: number; crisp: boolean; balloon: number } | null = null;

  constructor(private camp: CampCore) {}
  clear() { this.balloons = []; this.bow = null; this.arrow = null; this.flight = null; }

  startBow() {
    const { host } = this.camp;
    const { item } = this.camp.spot!;
    host.fade();
    host.player.x = item.x + Math.sin(item.rot) * ARCHERY_RANGE;
    host.player.z = item.z + Math.cos(item.rot) * ARCHERY_RANGE;
    host.player.facing = item.rot + Math.PI;
    this.arrowsLeft = ARROWS;
    this.score = 0;
    this.aim = { x: rand(-0.35, 0.35), y: rand(-0.25, 0.1) };
    this.draw = 0;
    this.camp.eye.fov = 34;
    this.camp.set("bow");
    // Arco en la mano, sujeto a la vista.
    host.scene.add(this.camp.eye);
    this.bow = new THREE.Group();
    const limb = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.05, 0.34], [0.0, 0.24], [-0.07, 0.1], [-0.075, 0], [-0.07, -0.1], [0.0, -0.24], [0.05, -0.34]].map(([x, y]) => new THREE.Vector3(x, y, 0))), 26, 0.011, 7);
    this.camp.mesh(this.bow, limb, "#8a5a38");
    this.camp.mesh(this.bow, new THREE.CylinderGeometry(0.0145, 0.0145, 0.11, 10), "#d9643a").position.x = -0.075;
    for (const s of [-1, 1]) {
      const string = this.camp.mesh(this.bow, new THREE.CylinderGeometry(0.0022, 0.0022, 1, 4), "#fff8ea", true);
      string.userData.side = s;
    }
    this.bow.position.set(0.13, -0.1, -0.8);
    this.bow.rotation.z = -0.34;
    this.camp.eye.add(this.bow);
    this.arrow = this.makeArrow();
    this.bow.add(this.arrow);
    this.full = this.combo = 0;
    // Tres globos rondan la diana: uno de ellos, dorado.
    this.balloons = ["#e2643f", "#5f93b0", "#f7c63d"].map((color, i) => {
      const mesh = new THREE.Group();
      this.camp.mesh(mesh, new THREE.SphereGeometry(0.15, 16, 12), color).scale.y = 1.15;
      this.camp.mesh(mesh, new THREE.SphereGeometry(0.03, 8, 6), "#ffffff", true).position.set(0.05, 0.07, 0.125);
      this.camp.mesh(mesh, new THREE.ConeGeometry(0.03, 0.05, 8), color).position.y = -0.19;
      this.camp.mesh(mesh, new THREE.CylinderGeometry(0.004, 0.004, 0.45, 4), "#fff8ea", true).position.y = -0.42;
      this.camp.props.add(mesh);
      return { mesh, seed: i * 2.1, gold: i === 2, gone: 0, at: new THREE.Vector3() };
    });
    this.camp.care("bowStart");
  }

  makeArrow() {
    const arrow = new THREE.Group();
    const shaft = this.camp.mesh(arrow, new THREE.CylinderGeometry(0.007, 0.007, 0.62, 6), "#d8b47a");
    shaft.rotation.x = Math.PI / 2;
    const head = this.camp.mesh(arrow, new THREE.ConeGeometry(0.018, 0.05, 8), "#8d99a3");
    head.rotation.x = -Math.PI / 2;
    head.position.z = -0.33;
    for (const r of [0, Math.PI / 2]) {
      const feather = this.camp.mesh(arrow, new THREE.BoxGeometry(0.042, 0.003, 0.08), "#e2543f");
      feather.position.z = 0.25;
      feather.rotation.z = r;
    }
    return arrow;
  }

  shoot(dt: number, move: { x: number; y: number }) {
    const { host } = this.camp;
    const { item } = this.camp.spot!;
    const t = this.camp.time;
    const done = this.arrowsLeft === 0 && !this.flight;
    // El pulso tiembla; con la cuerda tensa, algo menos.
    const shake = 0.17 * (1 - this.draw * 0.35) * (1 + clamp(this.full - 0.9, 0, 1.6));
    this.sway = { x: Math.sin(t * 1.35) * shake + Math.sin(t * 2.9) * shake * 0.35, y: Math.cos(t * 1.1) * shake * 0.8 + Math.sin(t * 2.3) * shake * 0.3 };
    this.aim.x = clamp(this.aim.x + this.camp.drag.x * 2.1 + move.x * dt * 0.85, -0.85, 0.85);
    this.aim.y = clamp(this.aim.y - this.camp.drag.y * 2.1 + move.y * dt * 0.85, -0.7, 0.7);
    // Derecha de quien mira hacia la diana.
    const right = new THREE.Vector3(Math.cos(item.rot), 0, -Math.sin(item.rot));
    const face = new THREE.Vector3(item.x + Math.sin(item.rot) * 0.15, item.h * 0.66, item.z + Math.cos(item.rot) * 0.15);
    this.camp.eye.position.set(host.player.x, 1.18, host.player.z);
    this.camp.eye.lookAt(face.clone().addScaledVector(right, (this.aim.x + this.sway.x) * 0.3).add(new THREE.Vector3(0, (this.aim.y + this.sway.y) * 0.3, 0)));
    this.camp.eye.fov = 34 - this.draw * 5;
    const target = face.clone().addScaledVector(right, this.aim.x + this.sway.x);
    target.y += this.aim.y + this.sway.y;
    this.aimPoint = target;
    for (const balloon of this.balloons) {
      balloon.gone = Math.max(0, balloon.gone - dt);
      balloon.mesh.visible = balloon.gone === 0;
      const a = t * (balloon.gold ? 0.95 : 0.55) + balloon.seed;
      balloon.at.copy(face).addScaledVector(right, Math.sin(a) * 1.02).add(new THREE.Vector3(0, 0.16 + Math.cos(a * 1.4) * 0.42, 0));
      balloon.mesh.position.copy(balloon.at).addScaledVector(new THREE.Vector3(Math.sin(item.rot), 0, Math.cos(item.rot)), 0.25);
      balloon.mesh.rotation.y = item.rot;
    }

    if (this.camp.held && !this.flight && !done && t > 0.4) {
      this.draw = Math.min(1, this.draw + dt * 2.6);
      const before = this.full;
      this.full = this.draw === 1 ? this.full + dt : 0;
      if (!isCrisp(before) && isCrisp(this.full)) { host.audio.sfx("click", 0.6); navigator.vibrate?.(8); }
    }
    else if (this.camp.released && this.draw > 0.45 && !this.flight && !done) this.loose(target, face);
    else if (!this.camp.held) { this.draw = Math.max(0, this.draw - dt * 6); this.full = 0; }
    if (done && this.camp.pressed && t > this.doneAt + 0.7) {
      this.finishBow();
      return;
    }
    if (this.bow && this.arrow) {
      this.bow.rotation.y = this.draw * 0.05;
      this.arrow.visible = this.arrowsLeft > 0 && !this.flight;
      this.arrow.position.set(-0.05, 0, -0.08 + this.draw * 0.16);
      const nock = new THREE.Vector3(0.05, 0, this.draw * 0.16);
      for (const child of this.bow.children) {
        const s = child.userData.side as number | undefined;
        if (s && child instanceof THREE.Mesh) this.camp.span(child, new THREE.Vector3(0.05, s * 0.34, 0), nock);
      }
    }
    if (!this.flight) return;
    const shot = this.flight;
    shot.t += dt / 0.24;
    const k = Math.min(1, shot.t);
    shot.mesh.position.lerpVectors(shot.from, shot.to, k);
    shot.mesh.position.y += Math.sin(k * Math.PI) * 0.12;
    if (k < 1) return;
    this.flight = null;
    const balloon = this.balloons[shot.balloon];
    this.combo = shot.points ? this.combo + 1 : 0;
    // Desde el segundo acierto seguido, cada flecha suma un poco más.
    const extra = shot.points ? (shot.crisp ? CAMP_BOW.crisp : 0) + Math.max(0, this.combo - 1) : 0;
    this.score += shot.points + extra;
    if (balloon) {
      balloon.gone = 2.2;
      shot.mesh.visible = false;
      host.audio.sfx("boom", 0.5);
      for (let i = 0; i < 16; i++) host.confetti.spawn(shot.to.x, shot.to.y, shot.to.z, rand(-1.6, 1.6), rand(0.6, 2.4), rand(-1.6, 1.6), 0.9, balloon.gold ? 0xf7c63d : 0xe2643f, 0.08, 0.03, 2);
    }
    host.audio.sfx(shot.points ? "hit" : "thud", 0.8);
    navigator.vibrate?.(shot.points >= 8 ? [20, 30, 20] : 15);
    const gain = shot.points + extra;
    this.camp.result = { text: `${balloon ? balloon.gold ? "¡Globo dorado!" : "¡Pum!" : shot.points >= 10 ? "¡En el centro!" : shot.points ? "¡Diana!" : "Fuera de la diana"}${gain ? ` +${gain}` : ""}${shot.crisp && gain ? " · Suelta perfecta" : this.combo > 1 ? ` · Racha de ${this.combo}` : ""}`, tone: shot.points >= 6 ? "good" : "soft" };
    if (this.arrowsLeft === 0) {
      this.doneAt = this.camp.time;
      const total = this.score;
      this.camp.result = { text: `${total} puntos. ${total >= BOW_GREAT ? "¡Ojo de halcón!" : total >= BOW_GOOD ? "¡Buen pulso!" : "La próxima, más cerca."}`, tone: total >= BOW_GOOD ? "good" : "soft" };
      if (total >= BOW_GOOD) host.audio.sfx("clear", 0.6);
      this.camp.say(total >= BOW_GOOD ? "bowGood" : "bowBad");
    } else if (shot.points >= 10) this.camp.say("bowGood");
  }
  aimPoint: THREE.Vector3 | null = null;
  doneAt = 0;

  loose(target: THREE.Vector3, face: THREE.Vector3) {
    const mesh = this.makeArrow();
    this.camp.props.add(mesh);
    const from = this.camp.eye.localToWorld(new THREE.Vector3(0.1, -0.1, -0.9));
    const balloon = this.balloons.findIndex((b) => b.gone === 0 && b.at.distanceTo(target) < CAMP_BOW.reach);
    const points = balloon >= 0 ? this.balloons[balloon].gold ? CAMP_BOW.gold : CAMP_BOW.balloon : ringScore(target.distanceTo(face));
    // Lo que falla pasa de largo y se pierde entre la hierba.
    const to = points ? target.clone() : target.clone().lerp(from, -0.7).setY(0.1);
    if (points) to.lerp(from, 0.045);
    mesh.position.copy(from);
    mesh.lookAt(from.clone().multiplyScalar(2).sub(target));
    this.flight = { mesh, from, to, t: 0, points, crisp: isCrisp(this.full), balloon };
    this.full = 0;
    this.arrowsLeft -= 1;
    this.draw = 0;
    this.camp.host.audio.sfx("bow", 1);
  }

  /** Al terminar la ronda, todos lo celebran junto a la diana. */
  finishBow() {
    const good = this.score >= BOW_GOOD;
    this.camp.finish();
    if (good) this.camp.joy = 2.4;
  }
}
