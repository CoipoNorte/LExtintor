import * as THREE from "three";
import type { Outskirts } from "./outskirts";

/**
 * El final de un mapa de trabajo: la cámara visita cada rincón cuidado, con
 * quien lo pidió, y acaba en la plaza con todo el vecindario al anochecer.
 */
interface Spot { x: number; z: number }
interface Block extends Spot { w: number; d: number; h: number; rot: number }
export interface Mark extends Spot { facing: number }
export interface Chapter { id: string; title: string; line: string; who: string; at: Spot; span: number; crowd: boolean; eyes: [THREE.Vector3, THREE.Vector3]; looks: [THREE.Vector3, THREE.Vector3] }
export interface EndingHud { title: string; line: string; step: number; of: number; last: boolean }
/** Sitio libre más cercano a un punto, si lo hay. */
export type FreeSpot = (x: number, z: number) => Spot | null;

const CARE_SPAN = 4.2;
const CROWD_SPAN = 11;
/** Delante de la fachada, junto a la plaza de cada mapa. */
export const STAGE: Spot = { x: 0, z: 11 };

/** Cuántos objetos altos hay entre la cámara y lo que mira. */
function hidden(blocks: readonly Block[], eye: THREE.Vector3, to: Spot): number {
  let hits = 0;
  for (const b of blocks) {
    if (b.h < 1.3) continue;
    const turned = Math.abs(Math.sin(b.rot)) > 0.7;
    const [hw, hd] = [(turned ? b.d : b.w) / 2 + 0.6, (turned ? b.w : b.d) / 2 + 0.6];
    for (let i = 0; i <= 12; i++) {
      const k = i / 12;
      if (Math.abs(eye.x + (to.x - eye.x) * k - b.x) > hw || Math.abs(eye.z + (to.z - eye.z) * k - b.z) > hd) continue;
      // Lo que queda en el propio sitio cuenta poco; lo que tapa el objetivo, mucho.
      hits += i < 10 ? 1 : 0.2;
      if (i === 0) hits += 6;
    }
  }
  return hits;
}
const around = (at: Spot, a: number, r: number, h: number) => new THREE.Vector3(at.x + Math.sin(a) * r, h, at.z + Math.cos(a) * r);

function careChapter(set: Outskirts["care"][number], blocks: readonly Block[]): Chapter {
  let best = { score: Infinity, at: { x: 0, z: 0 }, a: 0 };
  for (const [x, z] of set.spots) for (let i = -5; i <= 6; i++) {
    const a = i * Math.PI / 6;
    // De frente, el sol da en la cara: ante la duda, desde el sur.
    const score = Math.abs(i) * 0.12 + hidden(blocks, around({ x, z }, a - 0.2, 7.6, 0), { x, z }) + hidden(blocks, around({ x, z }, a + 0.2, 6, 0), { x, z });
    if (score < best.score) best = { score, at: { x, z }, a };
  }
  const { at, a } = best;
  const look = new THREE.Vector3(at.x, 0.75, at.z);
  return { id: set.id, title: set.title, line: set.scene, who: set.giver, at, span: CARE_SPAN, crowd: false, eyes: [around(at, a - 0.2, 7.6, 3.4), around(at, a + 0.2, 6, 2.3)], looks: [look, look] };
}

/** Los capítulos, en el orden de los cuidados; el último, en la plaza. */
export function chaptersOf(out: Pick<Outskirts, "care" | "finale">, blocks: readonly Block[]): Chapter[] {
  const { x, z } = STAGE;
  return [...out.care.map((set) => careChapter(set, blocks)), {
    id: "crowd", title: "Solo la prevención nos puede salvar", line: out.finale.scene, who: out.finale.who, at: STAGE, span: CROWD_SPAN, crowd: true,
    eyes: [new THREE.Vector3(x - 1.4, 1.9, z + 5.4), new THREE.Vector3(x + 2.6, 6.4, z + 12.5)],
    looks: [new THREE.Vector3(x, 0.45, z), new THREE.Vector3(x, 0.2, z - 0.4)],
  }];
}

/** Reparte a `count` alrededor de un punto sin que se pisen; el primero es quien juega. */
export function castMarks(chapter: Chapter, count: number, free: FreeSpot): Mark[] {
  const marks: Mark[] = [];
  const { at } = chapter;
  const eye = chapter.eyes[1];
  const front = Math.atan2(eye.x - at.x, eye.z - at.z);
  const add = (x: number, z: number, gap: number) => {
    const p = free(x, z);
    if (!p || Math.hypot(p.x - x, p.z - z) > 0.8 || marks.some((m) => Math.hypot(m.x - p.x, m.z - p.z) < gap)) return false;
    marks.push({ ...p, facing: Math.atan2(eye.x - p.x, eye.z - p.z) });
    return true;
  };
  if (!chapter.crowd) {
    // Uno a cada lado de lo cuidado, sin taparlo.
    for (const r of [1.3, 1.7, 2.2, 2.8, 3.6]) for (const turn of [-1.5, 1.5, -1.9, 1.9, -1.1, 1.1, Math.PI]) if (marks.length < count) add(at.x + Math.sin(front + turn) * r, at.z + Math.cos(front + turn) * r, 1.3);
    return marks;
  }
  add(at.x - 0.55, at.z, 0.9);
  add(at.x + 0.65, at.z, 0.9);
  // Detrás, en arcos abiertos hacia la cámara.
  for (let r = 1.9; r < 9 && marks.length < count; r += 1.25) {
    const seats = Math.floor(r * 2.3);
    for (let i = 0; i < seats && marks.length < count; i++) {
      // Del centro a los lados, alternando.
      const side = (i % 2 ? 1 : -1) * Math.ceil(i / 2) / seats;
      const a = Math.PI + side * 2.5;
      add(at.x + Math.sin(a) * r, at.z + Math.cos(a) * r, 0.95);
    }
  }
  return marks;
}

const smooth = (k: number) => k * k * (3 - 2 * k);

/** Lleva el tiempo y la cámara; a los personajes los coloca el motor. */
export class Ending {
  readonly kind = "ending" as const;
  readonly eye = new THREE.PerspectiveCamera(44, 1, 0.1, 260);
  step = 0;
  /** Segundos en el capítulo. */
  time = 0;
  private look = new THREE.Vector3();
  constructor(readonly chapters: readonly Chapter[]) { this.place(); }

  get chapter() { return this.chapters[Math.min(this.step, this.chapters.length - 1)]; }
  get done() { return this.step >= this.chapters.length; }
  get hud(): EndingHud { const { title, line, crowd } = this.chapter; return { title, line, step: Math.min(this.step, this.chapters.length - 1), of: this.chapters.length, last: crowd }; }
  next() { this.step++; this.time = 0; this.place(); }
  update(dt: number) {
    this.time += dt;
    if (this.time >= this.chapter.span) this.next();
    else this.place();
  }
  place() {
    const { eyes, looks, span } = this.chapter;
    const k = smooth(Math.min(1, this.time / span));
    this.look.lerpVectors(looks[0], looks[1], k);
    this.eye.position.lerpVectors(eyes[0], eyes[1], k);
    // En vertical cabe menos a lo ancho: la cámara se aparta.
    const back = Math.min(1.7, Math.max(1, 1.15 / this.eye.aspect));
    this.eye.position.sub(this.look).multiplyScalar(back).add(this.look);
    this.eye.lookAt(this.look);
  }
}
