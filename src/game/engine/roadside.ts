import * as THREE from "three";
import { audio } from "../audio/audio";
import { VEHICLES } from "../sites/vehicles";
import { mergeSolid } from "../render/mergeSolid";
import type { Builder } from "../render/builder";
import { rand } from "./constants";
import { System } from "./system";

/**
 * La pena chica de cada día: alguien baja la ventana, tira algo y sigue. Nadie
 * frena, nadie mira atrás. Se puede recoger; al rato pasará otro.
 */
export const TOSS = { every: [16, 34] as const, most: 7, see: 17, reach: 1.3, points: 5, dirt: 0.03 } as const;
export type Junk = "cup" | "bag" | "bottle" | "can" | "wrap";
export const JUNK: Record<Junk, { name: string; build: (b: Builder, g: THREE.Object3D) => void }> = {
  cup: { name: "el vaso", build: (b, g) => { b.taper(g, 0, 0.09, 0, 0.075, 0.055, 0.18, "#fff6e4").rotation.z = 1.35; b.cylinder(g, 0.1, 0.08, 0, 0.08, 0.02, "#e8584a").rotation.z = 1.35; } },
  bag: { name: "la bolsa", build: (b, g) => { b.soft(g, 0, 0.09, 0, 0.3, 0.18, 0.24, "#c9a46a", 0.05); b.soft(g, 0.06, 0.2, 0, 0.14, 0.08, 0.14, "#b58f58", 0.03).rotation.z = 0.4; } },
  bottle: { name: "la botella", build: (b, g) => { b.cylinder(g, 0, 0.06, 0, 0.06, 0.24, "#7fc4b4").rotation.z = Math.PI / 2; b.cylinder(g, 0.17, 0.06, 0, 0.026, 0.1, "#7fc4b4").rotation.z = Math.PI / 2; b.cylinder(g, 0.23, 0.06, 0, 0.032, 0.03, "#2f6fae").rotation.z = Math.PI / 2; } },
  can: { name: "la lata", build: (b, g) => { b.cylinder(g, 0, 0.055, 0, 0.055, 0.15, "#d0342f").rotation.z = Math.PI / 2; b.cylinder(g, 0, 0.055, 0, 0.057, 0.04, "#f4f0e6").rotation.z = Math.PI / 2; } },
  wrap: { name: "el envoltorio", build: (b, g) => { b.soft(g, 0, 0.03, 0, 0.26, 0.04, 0.2, "#f2b53a", 0.015).rotation.y = 0.5; b.soft(g, 0.08, 0.06, 0.05, 0.12, 0.05, 0.1, "#d0342f", 0.015).rotation.y = -0.4; } },
};
const KINDS = Object.keys(JUNK) as Junk[];
/** Lo que comenta quien iba por la vereda. */
export const SIGHS = ["Ni miró para atrás.", "Tenía el basurero a diez metros.", "Ayer recogí tres. Del mismo auto.", "Con la primera lluvia, eso llega al río.", "Mi hijo me preguntó por qué. No supe qué decirle."] as const;
export const PICKED = ["Una menos. El río no se entera, pero se la ahorró.", "No era tuya. Gracias igual.", "Alguien te vio recogerla. Eso también se contagia.", "Una botella tarda cuatrocientos años. Esta, no."] as const;

interface Trash { id: number; kind: Junk; mesh: THREE.Mesh; vx: number; vy: number; vz: number; spin: number; flying: boolean }

export class Roadside extends System {
  private trash: Trash[] = [];
  private wait: number = 9;
  private next = 0;
  private line = 0;
  private paint = new THREE.MeshLambertMaterial({ vertexColors: true });
  private shapes = new Map<Junk, THREE.BufferGeometry>();

  private shape(kind: Junk) {
    let made = this.shapes.get(kind);
    if (!made) {
      const g = new THREE.Group(), parts: THREE.Mesh[] = [];
      JUNK[kind].build(this.g.builder, g);
      g.updateMatrixWorld(true);
      g.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
      this.shapes.set(kind, made = mergeSolid(parts)!);
    }
    return made;
  }
  update(dt: number) {
    const { g } = this, cars = g.roads.traffic?.vehicles;
    if (!cars) return;
    if ((this.wait -= dt) <= 0) {
      const { x, z } = g.player;
      const car = cars.filter((o) => o.v > 2 && o.kind !== "micro" && Math.hypot(o.x - x, o.z - z) < TOSS.see && Math.hypot(o.x - x, o.z - z) > 2.5)[0];
      if (!car || this.trash.length >= TOSS.most) this.wait = 1.5;
      else { this.wait = rand(TOSS.every[0], TOSS.every[1]); this.toss(car); }
    }
    for (const t of this.trash) {
      if (!t.flying) continue;
      const { position, rotation } = t.mesh;
      t.vy -= 9.8 * dt;
      position.x += t.vx * dt; position.y += t.vy * dt; position.z += t.vz * dt;
      rotation.y += t.spin * dt; rotation.x += t.spin * 1.4 * dt;
      if (position.y > 0.02) continue;
      position.y = 0.02;
      if (t.vy < -1.6) { t.vy *= -0.32; t.vx *= 0.5; t.vz *= 0.5; t.spin *= 0.5; continue; }
      t.flying = false; rotation.x = 0;
      const free = g.blocked(position.x, position.z, 0.3) ? g.nav?.nearestFree(position.x, position.z) : null;
      if (free) { position.x = free.x; position.z = free.z; }
      g.light.tollZone(TOSS.dirt, -1);
      this.sigh(position.x, position.z);
    }
  }
  /** Por la ventana del lado de la vereda. */
  private toss(car: { x: number; z: number; yaw: number; v: number; kind: keyof typeof VEHICLES }) {
    const { g } = this, { wide, top } = VEHICLES[car.kind], [c, s] = [Math.cos(car.yaw), -Math.sin(car.yaw)];
    const kind = KINDS[Math.floor(Math.random() * KINDS.length)], mesh = new THREE.Mesh(this.shape(kind), this.paint), side = wide / 2 + 0.1, out = rand(1.8, 2.6);
    mesh.userData.dynamic = true;
    mesh.scale.setScalar(1.25);
    mesh.position.set(car.x - s * side, top * 0.72, car.z + c * side);
    mesh.castShadow = !g.mobile;
    g.levelGroup.add(mesh);
    this.trash.push({ id: this.next++, kind, mesh, vx: c * car.v * 0.45 - s * out, vz: s * car.v * 0.45 + c * out, vy: 1.6, spin: rand(4, 8), flying: true });
    const heard = g.hearing(car.x, car.z, 12);
    if (heard > 0) audio.sfx("pickup", 0.25 * heard);
  }
  private sigh(x: number, z: number) {
    const { g } = this, near = g.npcs.filter((n) => n.role && n.state !== "panic").map((n) => ({ n, d: Math.hypot(n.x - x, n.z - z) })).sort((a, b) => a.d - b.d)[0];
    if (!near || near.d > 9 || Math.random() < 0.35) return;
    near.n.facing = Math.atan2(x - near.n.x, z - near.n.z);
    g.people.murmur(near.n, SIGHS[this.line++ % SIGHS.length], true, 4);
  }
  options() {
    const { g } = this, { x, z } = g.player;
    return this.trash.filter((t) => !t.flying && Math.hypot(t.mesh.position.x - x, t.mesh.position.z - z) < TOSS.reach)
      .map((t) => ({ id: `toss-${t.id}`, label: `Recoger ${JUNK[t.kind].name}`, name: "Recoger", x: t.mesh.position.x, z: t.mesh.position.z, run: () => this.pick(t) }));
  }
  private pick(t: Trash) {
    const at = this.trash.indexOf(t), { g } = this;
    if (at < 0) return;
    this.trash.splice(at, 1);
    g.levelGroup.remove(t.mesh);
    g.scenarioPoints += TOSS.points; g.score += TOSS.points;
    g.light.tollZone(-TOSS.dirt * 1.5, 1);
    audio.sfx("pickup", 0.6);
    g.marks.emitPopup(`+${TOSS.points}`, t.mesh.position.x, 1.3, t.mesh.position.z, PICKED[this.line++ % PICKED.length], "score");
    g.saves.saveScenarioProgress();
  }
  clear() {
    for (const t of this.trash) t.mesh.removeFromParent();
    this.trash = [];
    for (const shape of this.shapes.values()) shape.dispose();
    this.shapes.clear();
    this.wait = 9;
  }
}
