import * as THREE from "three";
import { CARE_LINES, PAL_LINES } from "../dialogue/campLines";
import { PAL_VOICES } from "../dialogue/natureLines";
import type { ActivityHud, Body, CampHost, CampSpot } from "./campSpots";

export type Phase = "climb" | "perch" | "watch" | "descend" | "sail" | "roast" | "taste" | "bow" | "fish" | "sit" | "slide" | "walk" | "hop" | "act";
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const rand = (a: number, b: number) => a + Math.random() * (b - a);
export const pick = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
export const turnTo = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, k);

/** Lo que comparten las actividades del campamento: en qué se está, el mando, los objetos y los comentarios. */
export abstract class CampCore {
  /** Altura del personaje sobre el suelo (torres, bancos y canoa). */
  lift = 0;
  /** Cámara propia de las vistas en primera persona. */
  readonly eye = new THREE.PerspectiveCamera(38, 1, 0.12, 240);
  phase: Phase | null = null;
  spot: CampSpot | null = null;
  time = 0;
  step = 0;
  held = false;
  pressed = false;
  released = false;
  drag = { x: 0, y: 0 };
  back: Body | null = null;
  palBack: Body | null = null;
  props = new THREE.Group();
  trash: Array<{ dispose: () => void }> = [];
  result: ActivityHud["result"] = null;
  caption: (NonNullable<ActivityHud["caption"]> & { acc: number; hold: number; voice: number }) | null = null;
  joy = 0;
  nibble = 0;
  lines = new Map<string, number>();
  constructor(readonly host: CampHost) { host.world.add(this.props); }

  abstract get firstPerson(): boolean;
  /** Lleva a cada cual a su sitio y luego empieza. */
  abstract walkTo(me: Body, pal: Body, then: () => void): void;
  /** Vuelve al suelo y a la vida normal. */
  abstract finish(at?: { x: number; z: number }): void;

  set(phase: Phase) {
    this.phase = phase;
    this.time = 0;
  }

  mesh(parent: THREE.Object3D, geometry: THREE.BufferGeometry, color: string, basic = false) {
    const material = basic ? new THREE.MeshBasicMaterial({ color }) : new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);
    this.trash.push(geometry, material);
    parent.add(mesh);
    return mesh;
  }

  /** Une dos puntos con un cilindro. */
  span(mesh: THREE.Mesh, a: THREE.Vector3, b: THREE.Vector3) {
    mesh.position.copy(a).add(b).multiplyScalar(0.5);
    mesh.scale.set(1, a.distanceTo(b), 1);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  }

  /** Sitio libre a esa distancia, el más cercano a donde ya está el personaje. */
  beside(x: number, z: number, distance: number, prefer = Math.atan2(this.host.player.x - x, this.host.player.z - z)) {
    for (let i = 0; i < 16; i++) {
      const a = prefer + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 8);
      const at = { x: x + Math.sin(a) * distance, z: z + Math.cos(a) * distance };
      if (!this.host.blocked(at.x, at.z, 0.3)) return at;
    }
    return { x, z };
  }

  placePal(x: number, z: number, facing: number, y = 0) {
    const friend = this.host.pal();
    if (!friend) return;
    friend.x = x;
    friend.z = z;
    friend.y = y;
    friend.facing = facing;
  }

  /** Quien acompaña comenta la jugada; sin compañía, silencio. */
  say(topic: keyof typeof PAL_LINES) {
    const friend = this.host.pal();
    if (friend) this.comment(friend.name, this.next(`${friend.name}-${topic}`, (PAL_VOICES[friend.name] ?? PAL_LINES)[topic]), 1);
  }

  /** Repaso de seguridad: lo dice quien acompaña o, a solas, el propio personaje. */
  care(topic: keyof typeof CARE_LINES) {
    if (this.host.pal()) this.say(topic);
    else this.comment(this.host.heroName(), this.next(`care-${topic}`, CARE_LINES[topic]), 1);
  }

  next(key: string, list: readonly string[]) {
    const turn = this.lines.get(key) ?? Math.floor(Math.random() * list.length);
    this.lines.set(key, turn + 1);
    return list[turn % list.length];
  }

  comment(name: string, text: string, voice = 1) {
    this.caption = { name, text, revealed: 0, acc: 0, hold: 2.6 + text.length * 0.025, voice };
  }

  celebrate(text: string, topic: keyof typeof PAL_LINES) {
    this.result = { text, tone: "good" };
    this.joy = 2.2;
    this.host.audio.sfx("cheese");
    navigator.vibrate?.([14, 30, 14]);
    const { player } = this.host;
    for (let i = 0; i < 22; i++) {
      this.host.confetti.spawn(player.x, this.lift + 1.1, player.z, rand(-1.8, 1.8), rand(1.4, 3), rand(-1.8, 1.8), rand(0.8, 1.3), pick([0xffd84d, 0xff9a5c, 0x8fd694, 0x8fd3e8]), 0.1, 0.05, 1);
    }
    this.say(topic);
  }
}
