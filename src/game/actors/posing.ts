import * as THREE from "three";
import type { RabbitRig } from "./npc";

/** «¡Atención!»: quien esté cerca mira a la cámara, sonríe y posa un momento. */
export const POSE = { time: 3, reach: 14, in: 0.28, out: 0.4 } as const;
export const POSES = ["wave", "victory", "proud", "jump", "cheeks", "ta-da", "salute", "shy"] as const;
export type Pose = (typeof POSES)[number];

interface Shape { /** Izquierdo x, z y derecho x, z (z positivo, hacia fuera). */ arms: [number, number, number, number]; head: [number, number]; lean: number; tilt: number; hop: number; ears: number }
export function poseShape(pose: Pose, t: number): Shape {
  const s = (speed: number, shift = 0) => Math.sin(t * speed + shift);
  switch (pose) {
    case "wave": return { arms: [-0.3, 0.2, -2.6, 0.45 + s(10) * 0.35], head: [-0.05, 0.12], lean: -0.02, tilt: 0.04, hop: 0, ears: 0.15 };
    case "victory": return { arms: [-0.35, 0.75, -2.25, 0.62], head: [-0.05, 0.24], lean: -0.03, tilt: 0.07, hop: 0, ears: 0.12 };
    case "proud": return { arms: [-0.45, 0.95, -0.45, 0.95], head: [-0.16, 0], lean: -0.12, tilt: s(1.6) * 0.03, hop: 0, ears: 0.2 };
    case "jump": return { arms: [-2.7, 0.4 + s(9) * 0.15, -2.7, 0.4 - s(9) * 0.15], head: [-0.1, 0], lean: -0.05, tilt: 0, hop: Math.abs(s(6.5)) * 0.16, ears: 0.25 };
    case "cheeks": return { arms: [-1.95, -0.4, -1.95, -0.4], head: [0, s(3) * 0.16], lean: 0.04, tilt: s(3) * 0.05, hop: 0, ears: 0.05 };
    case "ta-da": return { arms: [-1.5, 1.15 + s(5) * 0.06, -1.5, 1.15 - s(5) * 0.06], head: [-0.12, 0.08], lean: -0.07, tilt: 0, hop: Math.max(0, s(4)) * 0.03, ears: 0.22 };
    case "salute": return { arms: [-0.05, 0.05, -2.2, -0.12], head: [-0.06, 0], lean: -0.06, tilt: 0, hop: 0, ears: 0.18 };
    default: return { arms: [-0.6, -0.3, -0.6, -0.3], head: [0.08, 0.2 + s(2) * 0.05], lean: 0, tilt: s(2.4) * 0.06, hop: 0, ears: -0.15 };
  }
}

/** Sonrisa abierta: media luna oscura con su lengua. La comparten todos. */
let smileParts: [THREE.BufferGeometry, THREE.Material, THREE.BufferGeometry, THREE.Material] | null = null;
function grin(rig: RabbitRig): THREE.Object3D {
  const { mouth } = rig;
  const known = mouth.parent?.getObjectByName("grin");
  if (known) return known;
  smileParts ??= [new THREE.CircleGeometry(0.046, 18, Math.PI, Math.PI), new THREE.MeshBasicMaterial({ color: "#6e2430", side: THREE.DoubleSide }), new THREE.CircleGeometry(0.022, 14), new THREE.MeshBasicMaterial({ color: "#ef8a8f" })];
  const group = new THREE.Group();
  group.name = "grin";
  const tongue = new THREE.Mesh(smileParts[2], smileParts[3]);
  tongue.position.set(0, -0.026, 0.002); tongue.scale.set(1, 0.6, 1);
  group.add(new THREE.Mesh(smileParts[0], smileParts[1]), tongue);
  group.position.copy(mouth.position); group.position.y += 0.012; group.position.z += 0.014;
  mouth.parent!.add(group);
  return group;
}

export interface Sitter { x: number; z: number; facing: number }
interface Held { x: number; z: number; facing: number; pose: Pose; wait: number }
const smooth = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };

export class PhotoCall<T extends Sitter> {
  private held = new Map<T, Held>();
  age = 0;
  constructor(people: readonly T[], private eye: { x: number; z: number }, seed = Math.random()) {
    const near = people.map((who) => ({ who, d: Math.hypot(who.x - eye.x, who.z - eye.z) })).filter(({ d }) => d < POSE.reach).sort((a, b) => a.d - b.d);
    // Los de al lado nunca repiten gesto.
    const first = Math.floor(seed * POSES.length);
    near.forEach(({ who }, i) => this.held.set(who, { x: who.x, z: who.z, facing: who.facing, pose: POSES[(first + i * 3) % POSES.length], wait: Math.min(0.35, i * 0.06) }));
  }
  get size() { return this.held.size; }
  get over() { return this.age >= POSE.time + POSE.out; }
  step(dt: number, eye: { x: number; z: number }) { this.age += dt; this.eye = eye; }
  /** Cuánto posa ya, de 0 a 1; null si no le toca. */
  weight(who: T): number | null {
    const it = this.held.get(who);
    return it ? smooth((this.age - it.wait) / POSE.in) * smooth((POSE.time + POSE.out - this.age) / POSE.out) : null;
  }
  poseOf(who: T) { return this.held.get(who)?.pose ?? null; }
  /** Se queda en su sitio y gira hacia la cámara; al acabar, vuelve a mirar adonde miraba. */
  hold(who: T): number | null {
    const it = this.held.get(who), k = this.weight(who);
    if (!it || k === null) return null;
    who.x = it.x; who.z = it.z;
    const turn = Math.atan2(this.eye.x - it.x, this.eye.z - it.z) - it.facing;
    who.facing = it.facing + Math.atan2(Math.sin(turn), Math.cos(turn)) * k;
    return k;
  }
  /** Se suma a la animación normal: gesto, sonrisa y ojos contentos. */
  apply(who: T, rig: RabbitRig, t: number) {
    const it = this.held.get(who), k = this.weight(who);
    if (!it || k === null) return;
    const p = poseShape(it.pose, t);
    const arm = (joint: THREE.Object3D, side: number, i: number) => { joint.rotation.x += (p.arms[i] - joint.rotation.x) * k; joint.rotation.z += (side * p.arms[i + 1] - joint.rotation.z) * k; };
    // Quien lleva algo en las patas no lo suelta.
    if (rig.holding === "none" || rig.holding === "right") arm(rig.armL, -1, 0);
    if (rig.holding === "none") arm(rig.armR, 1, 2);
    rig.head.rotation.x += (p.head[0] - rig.head.rotation.x) * k; rig.head.rotation.y *= 1 - k; rig.head.rotation.z += (p.head[1] - rig.head.rotation.z) * k;
    rig.body.rotation.x += (p.lean - rig.body.rotation.x) * k; rig.body.rotation.y *= 1 - k; rig.body.rotation.z += (p.tilt - rig.body.rotation.z) * k;
    rig.body.position.y += p.hop * k; rig.footL.position.y += p.hop * k * 0.9; rig.footR.position.y += p.hop * k * 0.9;
    rig.ears.rotation.x -= p.ears * k * 0.6;
    rig.eyes.scale.y += (0.62 - rig.eyes.scale.y) * k;
    const smile = grin(rig);
    smile.visible = k > 0.15; smile.scale.setScalar(Math.max(0.01, k));
    if (smile.visible) rig.mouth.visible = false;
  }
  /** Se acabó antes de tiempo: nadie se queda con la sonrisa puesta. */
  release(rigOf: (who: T) => RabbitRig) {
    for (const [who, it] of this.held) { who.facing = it.facing; const smile = rigOf(who).mouth.parent?.getObjectByName("grin"); if (smile) smile.visible = false; }
    this.held.clear();
  }
}
