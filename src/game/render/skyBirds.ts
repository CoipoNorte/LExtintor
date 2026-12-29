import * as THREE from "three";
import type { ScenarioId } from "../world/scenarios";

/**
 * Aves que cruzan muy arriba, de vez en cuando y según el lugar. Pasan entre la
 * cámara y el suelo, así que además se les ve la sombra correr por el pasto.
 */
export type Flyer = "condor" | "aguila" | "gaviota" | "paloma" | "choroy" | "tiuque" | "pelicano";
interface Kind { span: number; body: string; wing: string; tip: string; head: string; flap: number; /** Parte del tiempo que planea. */ glide: number; pace: number; high: number; flock: readonly [number, number]; circle?: boolean }
export const FLYERS: Record<Flyer, Kind> = {
  condor: { span: 2.9, body: "#1f1d22", wing: "#26242a", tip: "#e8e6e0", head: "#c98a7a", flap: 2.2, glide: 0.94, pace: 4.2, high: 11, flock: [1, 2], circle: true },
  aguila: { span: 1.7, body: "#4a4f58", wing: "#5b616b", tip: "#2e3138", head: "#6b717a", flap: 4, glide: 0.8, pace: 5.4, high: 10, flock: [1, 1], circle: true },
  gaviota: { span: 1.15, body: "#f4f2ea", wing: "#c9ced2", tip: "#2f3236", head: "#f4f2ea", flap: 5, glide: 0.55, pace: 4.8, high: 8, flock: [2, 5] },
  paloma: { span: 0.72, body: "#8b929c", wing: "#a3aab3", tip: "#5b616b", head: "#5f8078", flap: 13, glide: 0.2, pace: 7, high: 7, flock: [5, 9] },
  choroy: { span: 0.62, body: "#3f8f4a", wing: "#4fa858", tip: "#2f6f7a", head: "#4fa858", flap: 14, glide: 0.1, pace: 7.6, high: 9, flock: [5, 9] },
  tiuque: { span: 0.95, body: "#7a6248", wing: "#8d7355", tip: "#d9c7a4", head: "#8d7355", flap: 6, glide: 0.5, pace: 5, high: 8, flock: [1, 3] },
  pelicano: { span: 2, body: "#6f6a66", wing: "#5c5a5c", tip: "#38363a", head: "#e9dcc0", flap: 3, glide: 0.72, pace: 5, high: 7, flock: [3, 6] },
};
export const SKIES: Readonly<Record<ScenarioId, readonly Flyer[]>> = {
  forest: ["choroy", "aguila", "tiuque", "condor"], gasolinera: ["tiuque", "aguila"], cocina: ["tiuque", "paloma", "aguila"], servidores: ["condor", "aguila"], fundidora: ["gaviota", "tiuque"],
  centro: ["paloma", "paloma", "tiuque"], laboratorio: ["choroy", "tiuque"], playa: ["gaviota", "pelicano", "gaviota"], represa: ["condor", "aguila"], reserva: ["condor", "choroy", "aguila", "condor"], basural: ["tiuque", "gaviota", "tiuque"],
};
interface Bird { root: THREE.Group; wings: THREE.Mesh[]; shadow: THREE.Mesh; kind: Kind; seed: number; side: number; back: number }
/** Paso en marcha: por dónde entra, hacia dónde y cuánto lleva. */
interface Pass { birds: Bird[]; kind: Kind; at: number; long: number; yaw: number; cx: number; cz: number; turn: number }

const mat = (color: string) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
function wingShape(span: number): THREE.BufferGeometry {
  // Media ala vista desde arriba: brazo, mano y dedos.
  const s = span / 2, g = new THREE.BufferGeometry(), chord = span * 0.17;
  const p = [0, 0, -chord * 0.5, 0, 0, chord * 0.6, s * 0.55, 0.02 * span, -chord * 0.62, s * 0.55, 0.02 * span, chord * 0.42, s, 0, -chord * 0.1, s * 0.94, 0, chord * 0.32];
  g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5]); g.computeVertexNormals();
  g.clearGroups(); g.addGroup(0, 6, 0); g.addGroup(6, 6, 1);
  return g;
}
export class SkyBirds {
  private pass: Pass | null = null;
  private wait = 9;
  private turn = 0;
  private junk: Array<{ dispose(): void }> = [];
  constructor(private parent: THREE.Object3D, private zone: ScenarioId, private sing: (who: Flyer) => void, private random: () => number = Math.random) {}
  get flying() { return this.pass?.birds.length ?? 0; }

  /** `dir` apunta a la cámara: sirve para que el vuelo cruce de verdad por la pantalla. */
  update(dt: number, player: { x: number; z: number }, dir: THREE.Vector3, calm: boolean) {
    const { pass } = this;
    if (!pass) { if (calm && (this.wait -= dt) < 0) this.launch(player, dir); return; }
    pass.at += dt;
    const { kind } = pass, k = pass.at / pass.long;
    if (k >= 1) { this.clear(); this.wait = 22 + this.random() * 45; return; }
    const reach = 19, run = (k * 2 - 1) * reach, bend = Math.sin(k * Math.PI) * pass.turn;
    const [c, s] = [Math.cos(pass.yaw), Math.sin(pass.yaw)];
    for (const b of pass.birds) {
      const along = run - b.back, across = b.side + bend, t = pass.at + b.seed;
      const x = pass.cx + s * along + c * across, z = pass.cz + c * along - s * across, y = kind.high + Math.sin(t * 0.7) * 0.35;
      const slope = Math.cos(k * Math.PI) * Math.PI * pass.turn / (reach * 2);
      b.root.position.set(x, y, z); b.root.rotation.set(0, pass.yaw + slope, 0); b.root.children[0].rotation.z = -slope * 0.9;
      // Unos aletazos y a planear.
      const beat = (t * 0.23 + b.seed) % 1 > kind.glide ? Math.sin(t * kind.flap) * 0.6 : 0.12 + Math.sin(t * 1.1) * 0.04;
      b.wings[0].rotation.z += (beat - b.wings[0].rotation.z) * Math.min(1, dt * 16); b.wings[1].rotation.z = -b.wings[0].rotation.z;
      b.shadow.position.set(x, 0.09, z); b.shadow.rotation.y = b.root.rotation.y;
      // Aparece y se va sin saltos.
      const fade = Math.min(1, Math.min(k, 1 - k) * 9); b.root.scale.setScalar(0.4 + fade * 0.6); (b.shadow.material as THREE.MeshBasicMaterial).opacity = 0.17 * fade;
    }
  }
  /** Manda un vuelo ahora mismo. */
  launch(player: { x: number; z: number }, dir: THREE.Vector3, who?: Flyer) {
    this.clear();
    const list = SKIES[this.zone], id = who ?? list[this.turn++ % list.length], kind = FLYERS[id], { random } = this;
    const count = kind.flock[0] + Math.floor(random() * (kind.flock[1] - kind.flock[0] + 1)), lift = kind.high / Math.max(0.2, dir.y);
    const wing = wingShape(kind.span), body = new THREE.SphereGeometry(1, 8, 6).scale(kind.span * 0.075, kind.span * 0.07, kind.span * 0.2), head = new THREE.SphereGeometry(kind.span * 0.06, 7, 6), tail = new THREE.ConeGeometry(kind.span * 0.1, kind.span * 0.24, 4).rotateX(Math.PI / 2).scale(1, 0.2, 1), dark = new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2);
    const paint = { body: mat(kind.body), wing: mat(kind.wing), tip: mat(kind.tip), head: mat(kind.head) }, shade = new THREE.MeshBasicMaterial({ color: "#1c1a14", transparent: true, opacity: 0, depthWrite: false });
    this.junk = [wing, body, head, tail, dark, ...Object.values(paint), shade];
    const birds = Array.from({ length: count }, (_, i): Bird => {
      const root = new THREE.Group(), tilt = new THREE.Group(); root.add(tilt); root.userData.dynamic = true;
      tilt.add(new THREE.Mesh(body, paint.body));
      const face = new THREE.Mesh(head, paint.head); face.position.set(0, kind.span * 0.02, kind.span * 0.21); tilt.add(face);
      const rear = new THREE.Mesh(tail, paint.wing); rear.position.z = -kind.span * 0.26; tilt.add(rear);
      const wings = [1, -1].map((s) => { const m = new THREE.Mesh(wing, [paint.wing, paint.tip]); m.scale.x = s; m.position.set(s * kind.span * 0.05, kind.span * 0.03, 0); tilt.add(m); return m; });
      const shadow = new THREE.Mesh(dark, shade); shadow.scale.set(kind.span * 0.45, 1, kind.span * 0.18); shadow.renderOrder = 3; shadow.userData.dynamic = true;
      this.parent.add(root, shadow);
      const row = Math.ceil(i / 2), wide = kind.span * 1.15;
      return { root, wings, shadow, kind, seed: i * 1.37, side: (i % 2 ? 1 : -1) * row * wide + (random() - 0.5) * 0.4, back: row * wide * 0.9 + random() * 0.3 };
    });
    this.pass = { birds, kind, at: 0, long: 38 / kind.pace, yaw: random() * Math.PI * 2, cx: player.x + dir.x * lift, cz: player.z + dir.z * lift, turn: (random() - 0.5) * (kind.circle ? 16 : 6) };
    this.sing(id);
  }
  private clear() {
    for (const b of this.pass?.birds ?? []) { b.root.removeFromParent(); b.shadow.removeFromParent(); }
    this.pass = null; this.junk.forEach((j) => j.dispose()); this.junk = [];
  }
  dispose() { this.clear(); }
}
