import * as THREE from "three";
import type { Builder } from "../render/builder";
import { Guided, type Spot } from "./gardenQuest";
import { buildStatue, STATUES, statuePool, statueTier } from "../furniture/haloStatues";
import type { TrailSave } from "../save/trailSave";

/**
 * Arqueología con Flora: pala en la pata, caja reforzada a la espalda y una
 * hadita que llama a gritos. Lo desenterrado no se sabe qué es hasta que Flora
 * lo limpia. Aquí, las reglas y los modelos; lo visible vive en `TrailQuests`.
 */
export const RELIC = { chance: [0.55, 0.42, 0.32], pity: 0.08, /** Segundos por pieza y momento en que se ve qué es. */ clean: 3.6, reveal: 2.2, statue: 120, twin: 60 };
/** Probabilidad de que salga una estatuilla; cada fallo seguido ayuda un poco. */
export const digChance = (tier: number, dry: number) => Math.min(0.85, RELIC.chance[Math.min(2, tier)] + dry * RELIC.pity);

export interface Scrap { name: string; line: string; points: number }
export const SCRAP: Scrap[] = [
  { name: "Cuchara milenaria", line: "Una cuchara. Alguien se quedó sin sopa hace mil años.", points: 6 },
  { name: "Tetera sin fondo", line: "Una tetera con agujero. Ideal para té muy rápido.", points: 8 },
  { name: "Engranaje misterioso", line: "Un engranaje. No sé de qué, pero algo dejó de girar.", points: 7 },
  { name: "Herradura torcida", line: "Una herradura. Media suerte sigue siendo suerte.", points: 7 },
  { name: "Lata del año de la pera", line: "Una lata. De peras, además. Lo pone aquí.", points: 5 },
  { name: "Llave de ninguna puerta", line: "Una llave. La puerta se habrá cansado de esperar.", points: 10 },
];
export type Relic = { kind: "scrap" | "statue" | "twin"; id: number; name: string; line: string; points: number };

/** Lo que aparece bajo el barro. Apunta en la colección lo que sea nuevo. */
export function reveal(save: TrailSave, random = Math.random, luck = 0): Relic {
  const pool = statuePool(save.statues);
  if (random() >= digChance(statueTier(save.statues), save.dry) + luck) {
    save.dry++;
    const id = Math.floor(random() * SCRAP.length);
    return { kind: "scrap", id, ...SCRAP[id] };
  }
  save.dry = 0;
  const list = pool.length ? pool : STATUES.map((_, i) => i);
  const id = list[Math.floor(random() * list.length)];
  save.statues.add(id);
  return { kind: pool.length ? "statue" : "twin", id, name: STATUES[id].name, line: STATUES[id].legend, points: pool.length ? RELIC.statue : RELIC.twin };
}

export interface Mound extends Spot { dug: boolean }
export class RelicQuest extends Guided {
  mounds: Mound[] = [];
  /** Piezas embarradas que van en la caja. */
  box = 0;
  found: Relic[] = [];
  protected get pace() { return 0.1; }
  get left() { return this.mounds.filter((m) => !m.dug).length; }
  /** Montículo al alcance de la pala. */
  job(player: Spot): (Spot & { index: number }) | null {
    if (this.phase !== "bloom") return null;
    let best = 1.35;
    let index = -1;
    this.mounds.forEach((m, i) => { const d = Math.hypot(m.x - player.x, m.z - player.z); if (!m.dug && d < best) { best = d; index = i; } });
    return index < 0 ? null : { x: this.mounds[index].x, z: this.mounds[index].z, index };
  }
  /** Devuelve true cuando ya no queda nada que cavar. */
  dig(index: number): boolean {
    this.mounds[index].dug = true;
    this.box++;
    if (this.left > 0) return false;
    this.phase = "carry";
    return true;
  }
  /** Flora limpia la siguiente pieza; con la última, se acaba la ronda. */
  clean(save: TrailSave, random = Math.random, luck = 0): Relic {
    const relic = reveal(save, random, luck);
    this.found.push(relic);
    this.box--;
    if (this.box <= 0) this.phase = "done";
    return relic;
  }
}

// -------------------------------------------------------------------- modelos
export function buildMound(b: Builder, g: THREE.Object3D) {
  for (const [dx, dz, r] of [[0, 0, 0.44], [0.3, 0.12, 0.26], [-0.28, -0.1, 0.3], [0.05, 0.3, 0.22]]) b.sphere(g, dx, 0.03, dz, r, dx ? "#7d5b41" : "#6b4b36", 0.42);
  for (let i = 0; i < 4; i++) b.sphere(g, Math.cos(i * 1.7) * 0.42, 0.06, Math.sin(i * 1.7) * 0.36, 0.05, "#a89a86", 0.7);
  // Banderita de excavación, para que se vea entre la hierba.
  b.taper(g, 0.12, 0.36, 0, 0.014, 0.01, 0.5, "#e0b878", 6);
  b.box(g, 0.22, 0.54, 0, 0.18, 0.11, 0.012, "#4fb6e8", false);
}

/** Pieza cubierta de barro: no se adivina qué hay dentro. */
export function buildMuddy(b: Builder, g: THREE.Object3D) {
  for (const [x, y, z, r, c] of [[0, 0.18, 0, 0.19, "#6b4b36"], [0.11, 0.11, 0.05, 0.13, "#7d5b41"], [-0.11, 0.13, -0.04, 0.14, "#7d5b41"], [0.02, 0.33, 0.02, 0.12, "#6b4b36"], [-0.05, 0.06, 0.1, 0.11, "#8a674a"]] as const) b.sphere(g, x, y, z, r, c);
  for (const [x, y, z] of [[0.13, 0.24, 0.1], [-0.14, 0.23, 0.07], [0.03, 0.12, 0.18]]) b.sphere(g, x, y, z, 0.028, "#a89a86", 0.7);
}

export function buildScrap(b: Builder, g: THREE.Object3D, id: number) {
  const [steel, rust, dark] = ["#a9b3b8", "#b5673c", "#6d5a4c"];
  if (id === 0) { b.cylinder(g, 0, 0.2, 0, 0.022, 0.32, steel).rotation.z = 0.5; const bowl = b.sphere(g, 0.12, 0.4, 0, 0.09, steel); bowl.scale.set(0.075, 0.11, 0.03); bowl.rotation.z = -0.5; b.sphere(g, 0.03, 0.14, 0.02, 0.028, rust); }
  else if (id === 1) { b.sphere(g, 0, 0.18, 0, 0.17, "#7fa3a0", 0.88); b.cylinder(g, 0, 0.33, 0, 0.08, 0.02, rust); b.sphere(g, 0, 0.36, 0, 0.028, dark); b.taper(g, 0.2, 0.22, 0, 0.042, 0.02, 0.16, "#7fa3a0", 8).rotation.z = -0.9; b.hoop(g, -0.18, 0.2, 0, 0.08, 0.018, rust); b.sphere(g, 0.05, 0.15, 0.145, 0.045, dark, 0.8); }
  else if (id === 2) { b.hoop(g, 0, 0.24, 0, 0.15, 0.04, rust); b.hoop(g, 0, 0.24, 0, 0.05, 0.022, steel); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.box(g, Math.cos(a) * 0.2, 0.24 + Math.sin(a) * 0.2, 0, 0.06, 0.06, 0.06, rust, false).rotation.z = a; if (i % 2) b.box(g, Math.cos(a) * 0.1, 0.24 + Math.sin(a) * 0.1, 0, 0.12, 0.025, 0.03, steel, false).rotation.z = a; } }
  else if (id === 3) { for (let i = 0; i < 11; i++) { const a = -0.9 + i * 0.5; b.sphere(g, Math.cos(a) * 0.14, 0.24 + Math.sin(a) * 0.17, 0, 0.04, i % 4 ? steel : rust); } }
  else if (id === 4) { b.cylinder(g, 0, 0.17, 0, 0.13, 0.3, steel); b.cylinder(g, 0, 0.17, 0, 0.133, 0.17, "#8fae5a"); b.cylinder(g, 0, 0.325, 0, 0.135, 0.02, rust); const lid = b.cylinder(g, 0.09, 0.4, 0, 0.12, 0.012, steel); lid.rotation.z = 1; b.sphere(g, 0, 0.16, 0.115, 0.045, "#f2dd7a", 1.2); }
  else { b.hoop(g, 0, 0.4, 0, 0.085, 0.024, "#d6a93f"); b.cylinder(g, 0, 0.18, 0, 0.024, 0.32, "#d6a93f"); for (const y of [0.05, 0.12]) b.box(g, 0.055, y, 0, 0.1, 0.032, 0.026, "#d6a93f", false); b.sphere(g, 0, 0.29, 0, 0.034, rust); }
}
export const buildRelic = (b: Builder, g: THREE.Object3D, relic: Relic) => (relic.kind === "scrap" ? buildScrap(b, g, relic.id) : buildStatue(b, g, relic.id));

/** Caja de arqueología: madera, cantoneras, acolchado y herramientas en el lateral. */
export function buildCrate(b: Builder, load: number) {
  const g = new THREE.Group();
  b.soft(g, 0, 0, 0, 0.38, 0.27, 0.25, "#c08a52", 0.02);
  for (const y of [-0.07, 0.05]) b.box(g, 0, y, -0.128, 0.37, 0.012, 0.006, "#8f6238", false);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.soft(g, sx * 0.185, 0, sz * 0.118, 0.035, 0.29, 0.035, "#7c8790", 0.01);
  for (const y of [-0.12, 0.12]) b.box(g, 0, y, 0, 0.392, 0.024, 0.262, "#7c8790", false);
  // Acolchado de paja y tela asomando por arriba.
  b.soft(g, 0, 0.135, 0, 0.33, 0.03, 0.2, "#f2dfae", 0.012);
  for (let i = 0; i < 7; i++) b.sphere(g, -0.14 + i * 0.047, 0.148, i % 2 ? 0.05 : -0.05, 0.034, "#e6c981", 0.6);
  b.cylinder(g, 0.215, 0.02, 0.04, 0.014, 0.22, "#e0b878"); b.taper(g, 0.215, 0.15, 0.04, 0.014, 0.026, 0.05, "#5b4636", 8);
  b.cylinder(g, 0.215, 0, -0.05, 0.012, 0.18, "#d9483b"); b.box(g, 0.215, 0.11, -0.05, 0.012, 0.05, 0.05, "#c4ced6", false);
  b.hoop(g, -0.07, 0, -0.135, 0.045, 0.01, "#4fb6e8"); b.box(g, 0.07, 0, -0.132, 0.1, 0.06, 0.006, "#fff3da", false);
  for (const s of [-1, 1]) b.box(g, s * 0.11, 0.02, 0.15, 0.028, 0.24, 0.12, "#6d4a30", false);
  for (let i = 0; i < load; i++) { const lump = new THREE.Group(); buildMuddy(b, lump); lump.scale.setScalar(0.42); lump.position.set(-0.1 + i * 0.1, 0.12, i % 2 ? 0.03 : -0.02); g.add(lump); }
  return g;
}

/** La Luciérnaga Extraña: una bolita de luz con alas de hada y mucha prisa. */
export function buildFairy() {
  const bee = new THREE.Group();
  const glow = (color: string, opacity: number) => new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity === 1, side: THREE.DoubleSide });
  const ball = (r: number, color: string, opacity: number) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), glow(color, opacity)); bee.add(m); return m; };
  ball(0.1, "#f4fdff", 1);
  ball(0.145, "#9be4ff", 0.55);
  ball(0.21, "#5cc4ff", 0.26);
  ball(0.32, "#4ab4ff", 0.12);
  const pane = new THREE.SphereGeometry(1, 14, 10);
  const wings = [-1, 1].map((s) => {
    const wing = new THREE.Group();
    wing.position.set(s * 0.05, 0.05, -0.04);
    for (const [x, y, w, h, tilt] of [[0.2, 0.14, 0.2, 0.085, 0.6], [0.15, -0.07, 0.13, 0.055, -0.45]]) {
      const m = new THREE.Mesh(pane, glow("#dff6ff", 0.72));
      m.scale.set(w, h, 0.008);
      m.position.set(s * x, y, 0);
      m.rotation.z = s * tilt;
      wing.add(m);
    }
    bee.add(wing);
    return wing;
  });
  return { bee, wings };
}
/** Pincel con el que Flora quita el barro. */
export function buildBrush(b: Builder) {
  const g = new THREE.Group();
  b.cylinder(g, 0, 0.2, 0, 0.018, 0.26, "#e0b878"); b.cylinder(g, 0, 0.07, 0, 0.03, 0.05, "#c4ced6"); b.taper(g, 0, 0, 0, 0.012, 0.036, 0.1, "#5b4636", 9);
  return g;
}
