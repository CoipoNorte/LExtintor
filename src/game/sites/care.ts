import { verbOf } from "../actors/actions";
import * as THREE from "three";
import type { Builder } from "../render/builder";
import { mergeSolid } from "../render/mergeSolid";
import type { TokenId } from "../rules/tokens";

/**
 * Cuidar el sitio: basura que recoger, brotes que plantar, fugas que cerrar…
 * Lo hecho se guarda y se ve: el arroyo se aclara y lo plantado se queda.
 */
export type CareProp = "oil" | "boom" | "trash" | "hole" | "sprout" | "drip" | "brush" | "peel" | "nestbox" | "beehotel" | "ewaste" | "slagbit" | "nest" | "sludge" | "blanket" | "tub" | "stakes" | "cordon" | "wildflower" | "planter" | "bloompot" | "slab" | "cactus" | "wilt" | "mushroom";
export interface CareSet {
  id: string; title: string; giver: string;
  /** Rótulo de su capítulo en la escena final. */
  scene: string;
  /** Lo que pide, y lo que dice al terminar. */
  ask: string; done: string;
  label: string; name: string;
  /** Segundos de faena en cada punto. */
  work: number;
  before: CareProp; after?: CareProp;
  spots: Array<[x: number, z: number]>;
  lessons: readonly string[];
  token: TokenId; pay: number;
  /** Al completarse, el arroyo corre más limpio. */
  clears?: boolean;
  /** Traje que se gana. */
  suit?: string;
  /** Es parte de esa misión de la historia: no se pide ni se cobra a un vecino. */
  quest?: string;
  /** Desde esa misión hecha, lo que dejó ya no está. */
  gone?: string;
  /** Lo que aparece en cada punto. */
  finds?: readonly string[];
}
export const CARE_KEY = "raton-bombero:care:v1";

export class CareBook {
  private spots = new Map<string, Set<number>>();
  readonly thanked = new Set<string>();
  readonly secrets = new Set<string>();
  constructor(private key = CARE_KEY) {}
  static load(key = CARE_KEY): CareBook {
    const book = new CareBook(key);
    try {
      const raw = JSON.parse(localStorage.getItem(key) ?? "{}") as { spots?: Record<string, unknown>; thanked?: unknown; secrets?: unknown };
      for (const [id, list] of Object.entries(raw.spots ?? {})) if (Array.isArray(list)) book.spots.set(id, new Set(list.filter((n): n is number => Number.isInteger(n))));
      for (const [from, to] of [[raw.thanked, book.thanked], [raw.secrets, book.secrets]] as const) if (Array.isArray(from)) for (const id of from) if (typeof id === "string") to.add(id);
    } catch { /* sin almacenamiento o dañado: se empieza de cero */ }
    return book;
  }
  count(set: CareSet) { return set.spots.filter((_, i) => this.has(set, i)).length; }
  has(set: CareSet, i: number) { return !!this.spots.get(set.id)?.has(i); }
  full(set: CareSet) { return this.count(set) === set.spots.length; }
  mark(set: CareSet, i: number) { this.spots.set(set.id, (this.spots.get(set.id) ?? new Set<number>()).add(i)); this.store(); }
  /** Pruebas: hechos los primeros `n` puntos; uno más, y además agradecido. */
  rig(set: CareSet, n: number) { this.spots.set(set.id, new Set(set.spots.map((_, i) => i).slice(0, n))); if (n > set.spots.length) this.thanked.add(set.id); else this.thanked.delete(set.id); this.store(); }
  thank(id: string) { this.thanked.add(id); this.store(); }
  secret(id: string): boolean { if (this.secrets.has(id)) return false; this.secrets.add(id); this.store(); return true; }
  private store() {
    try { localStorage.setItem(this.key, JSON.stringify({ spots: Object.fromEntries([...this.spots].map(([id, set]) => [id, [...set]])), thanked: [...this.thanked], secrets: [...this.secrets] })); } catch { /* sin almacenamiento */ }
  }
}

const PETALS = ["#f4a6b8", "#f7cf5b", "#a98cc9", "#f08a5a"];
const flower = (b: Builder, g: THREE.Object3D, y: number, i: number, k: number) => {
  b.taper(g, 0, y + 0.17 * k, 0, 0.022, 0.016, 0.34 * k, "#5f9a4c", 6);
  for (let p = 0; p < 5; p++) b.sphere(g, Math.cos(p * 1.257) * 0.085 * k, y + 0.37 * k, Math.sin(p * 1.257) * 0.085 * k, 0.065 * k, PETALS[i % 4], 0.6);
  b.sphere(g, 0, y + 0.39 * k, 0, 0.05 * k, "#fff3dc");
};
const pot = (b: Builder, g: THREE.Object3D, i: number) => { b.taper(g, 0, 0.19, 0, 0.2, 0.28, 0.38, ["#cf3a2e", "#e08a5a", "#cf3a2e", "#e08a5a"][i % 4], 14); b.cylinder(g, 0, 0.38, 0, 0.3, 0.06, "#fbe2d2"); b.cylinder(g, 0, 0.405, 0, 0.25, 0.03, "#5a4330", false); };
type Build = (b: Builder, g: THREE.Object3D, i: number) => void;
const PROPS: Record<CareProp, Build> = {
  /** Flor nacida en una grieta, y su losa partida. */
  wildflower: (b, g, i) => {
    for (const [x, z, w, d, r] of [[-0.24, 0.05, 0.4, 0.6, 0.12], [0.26, -0.04, 0.42, 0.56, -0.16]] as const) b.soft(g, x, 0.05, z, w, 0.06, d, "#d8c6a4", 0.02).rotation.y = r;
    b.box(g, 0.01, 0.055, 0, 0.1, 0.05, 0.6, "#6b4f36", false);
    flower(b, g, 0.08, i, 1); for (const s of [-1, 1]) b.sphere(g, s * 0.1, 0.12, 0.08 * s, 0.08, "#79b35a", 0.35);
  },
  planter: (b, g, i) => pot(b, g, i),
  bloompot: (b, g, i) => { pot(b, g, i); for (const [x, z, k] of [[0, 0, 1.1], [0.13, 0.08, 0.8], [-0.13, 0.05, 0.75]] as const) { const sprig = new THREE.Group(); sprig.position.set(x, 0, z); g.add(sprig); flower(b, sprig, 0.4, i, k); } },
  /** Cactus con brazos, flor y su anillo de piedras. */
  cactus: (b, g, i) => {
    const green = ["#5f9a6c", "#6fa85a", "#4f8f78"][i % 3], tall = 0.9 + (i % 3) * 0.18;
    b.cylinder(g, 0, 0.07, 0, 0.5, 0.05, "#b08a5a", false);
    for (let k = 0; k < 6; k++) b.sphere(g, Math.cos(k * 1.05) * 0.46, 0.1, Math.sin(k * 1.05) * 0.46, 0.1, k % 2 ? "#cbb89a" : "#a8977c", 0.7);
    b.taper(g, 0, tall / 2 + 0.06, 0, 0.19, 0.16, tall, green, 10); b.sphere(g, 0, tall + 0.06, 0, 0.16, green);
    for (const [s, y] of [[-1, 0.42], [1, 0.6]] as const) { b.cylinder(g, s * 0.24, y, 0, 0.075, 0.24, green).rotation.z = Math.PI / 2; b.sphere(g, s * 0.35, y, 0, 0.085, green); b.taper(g, s * 0.35, y + 0.15, 0, 0.085, 0.075, 0.3, green, 8); b.sphere(g, s * 0.35, y + 0.31, 0, 0.075, green); }
    b.sphere(g, 0.03, tall + 0.24, 0, 0.09, PETALS[i % 4], 0.7); b.sphere(g, 0.03, tall + 0.29, 0, 0.04, "#fff3dc");
  },
  /** Brote que no prendió: tierra gris, tallo doblado y dos hojas caídas. */
  wilt: (b, g, i) => {
    b.cylinder(g, 0, 0.07, 0, 0.46, 0.05, "#7d7872", false); b.cylinder(g, 0, 0.1, 0, 0.3, 0.02, "#6a655f", false);
    const lean = i % 2 ? 1 : -1;
    b.taper(g, 0, 0.26, 0, 0.035, 0.028, 0.36, "#a08a5a", 6); b.taper(g, lean * 0.1, 0.44, 0, 0.028, 0.02, 0.24, "#a08a5a", 6).rotation.z = -lean * 1.1; b.sphere(g, lean * 0.24, 0.42, 0, 0.09, "#b59a5c", 0.5);
    for (const [x, z] of [[0.3, 0.14], [-0.26, 0.2]] as const) b.sphere(g, x, 0.11, z, 0.09, "#b08c4c", 0.25);
  },
  /** Setas de sombrero: una grande y dos que la imitan. */
  mushroom: (b, g, i) => {
    const cap = ["#e0705a", "#e0a23a", "#a98cc9", "#5fb0a6"][i % 4];
    b.cylinder(g, 0, 0.07, 0, 0.5, 0.05, "#4f4038", false);
    for (const [x, z, k] of [[0, 0, 1], [0.3, 0.14, 0.58], [-0.26, 0.2, 0.44]] as const) {
      b.taper(g, x, 0.08 + 0.26 * k, z, 0.11 * k, 0.085 * k, 0.5 * k, "#fbf1de", 10); b.cylinder(g, x, 0.08 + 0.5 * k, z, 0.28 * k, 0.04 * k, "#f2dcc0"); b.sphere(g, x, 0.08 + 0.54 * k, z, 0.34 * k, cap, 0.62);
      for (let d = 0; d < 5; d++) b.sphere(g, x + Math.cos(d * 1.26) * 0.2 * k, 0.08 + 0.67 * k, z + Math.sin(d * 1.26) * 0.2 * k, 0.045 * k, "#fff8ea", 0.6);
    }
  },
  /** Baldosas sueltas con una esquina levantada: abajo hay algo que brilla. */
  slab: (b, g) => {
    b.cylinder(g, 0, 0.06, 0, 0.62, 0.03, "#6b4f36", false);
    for (const [x, z, y, t] of [[-0.3, -0.24, 0.1, 0.06], [0.32, -0.2, 0.1, -0.08], [-0.26, 0.32, 0.1, -0.05], [0.34, 0.3, 0.2, 0.42]] as const) b.soft(g, x, y, z, 0.52, 0.07, 0.48, "#e6d3ae", 0.02).rotation.z = t;
    b.sphere(g, 0.14, 0.11, 0.12, 0.09, "#f0c24a", 0.6);
    for (const s of [-1, 1]) b.taper(g, s * 0.72, 0.16, 0.36, 0.13, 0.03, 0.3, "#f2742e", 9);
  },
  /** Barro de relave: cobrizo, con un borde verde agua. */
  sludge: (b, g, i) => { for (const [x, z, r, c] of [[0, 0, 0.78, "#8a4f2c"], [0.4, 0.24, 0.44, "#b0703a"], [-0.36, -0.16, 0.36, "#5f9a8e"], [0.1, -0.3, 0.24, "#c98a4a"]] as const) b.cylinder(g, x, 0.11 + (0.78 - r) * 0.05, z, r, 0.014, c, false); for (let k = 0; k < 4; k++) b.sphere(g, Math.cos(k * 1.7 + i) * 0.42, 0.13, Math.sin(k * 1.7 + i) * 0.42, 0.09, "#7a4526", 0.6); },
  blanket: (b, g, i) => { const c = ["#e0a23a", "#4f9ab0", "#c9576a", "#7fa857"][i % 4]; b.soft(g, 0.72, 0.11, 0.2, 0.5, 0.14, 0.36, c, 0.05); b.soft(g, 0.72, 0.2, 0.2, 0.46, 0.06, 0.34, "#fff6e4", 0.03); b.taper(g, -0.74, 0.16, 0.2, 0.14, 0.17, 0.26, "#5f97b0", 12); },
  tub: (b, g, i) => { const c = ["#4f9ab0", "#e0705a", "#7fa857", "#8a6ab0"][i % 4]; b.taper(g, 0, 0.17, 0, 0.62, 0.74, 0.3, c, 18); b.cylinder(g, 0, 0.32, 0, 0.68, 0.02, "#bfe8ee", false); for (let k = 0; k < 9; k++) b.sphere(g, Math.cos(k * 0.7 + i) * 0.56, 0.35, Math.sin(k * 0.7 + i) * 0.56, 0.08 + (k % 3) * 0.025, "#ffffff", 0.8); b.soft(g, 0.95, 0.09, 0.3, 0.36, 0.12, 0.26, "#fff6e4", 0.04); },
  stakes: (b, g) => { b.hoop(g, 1.1, 0.09, 0.6, 0.16, 0.05, "#e0452f").rotation.x = Math.PI / 2; for (let k = 0; k < 4; k++) b.cylinder(g, 1 + k * 0.07, 0.06 + (k % 2) * 0.05, 0.95, 0.03, 0.8, "#fff3dc").rotation.x = Math.PI / 2; },
  cordon: (b, g) => { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3, n = a + Math.PI / 3, r = 1.3, [x, z, u, w] = [Math.cos(a) * r, Math.sin(a) * r, Math.cos(n) * r, Math.sin(n) * r]; b.cylinder(g, x, 0.36, z, 0.035, 0.72, "#fff3dc"); b.sphere(g, x, 0.74, z, 0.06, "#e0452f"); const tape = b.box(g, (x + u) / 2, 0.6, (z + w) / 2, r, 0.07, 0.014, k % 2 ? "#e0452f" : "#fff3dc", false); tape.rotation.y = -Math.atan2(w - z, u - x); } },
  oil: (b, g) => { for (const [x, z, r, c] of [[0, 0, 0.7, "#2f2a3a"], [0.35, 0.2, 0.42, "#6d5a94"], [-0.3, -0.12, 0.34, "#4f93b0"]] as const) b.cylinder(g, x, 0.12 + (0.7 - r) * 0.06, z, r, 0.012, c, false); },
  boom: (b, g) => { for (let i = 0; i < 9; i++) b.soft(g, -1 + i * 0.25, 0.17, Math.sin(i * 0.8) * 0.12, 0.23, 0.16, 0.18, i % 2 ? "#f2742e" : "#fff3dc", 0.06); for (const s of [-1, 1]) { b.cylinder(g, s * 1.2, 0.3, 0, 0.04, 0.6, "#7a5638"); b.sphere(g, s * 1.2, 0.62, 0, 0.06, "#f7cf5b"); } },
  trash: (b, g, i) => {
    if (i % 3 === 0) { b.cylinder(g, 0, 0.1, 0, 0.09, 0.24, "#d9402f").rotation.z = 1.4; b.cylinder(g, 0.22, 0.09, 0.16, 0.08, 0.2, "#4f8fc0").rotation.x = 1.4; b.box(g, -0.2, 0.05, 0.12, 0.26, 0.02, 0.2, "#fff6e4"); }
    else if (i % 3 === 1) { b.sphere(g, 0, 0.18, 0, 0.24, "#3b3f48", 0.8); b.taper(g, 0, 0.42, 0, 0.1, 0.03, 0.14, "#3b3f48", 8); b.box(g, 0.3, 0.06, 0.05, 0.16, 0.1, 0.16, "#e0a23a"); }
    else { b.hoop(g, 0, 0.1, 0, 0.28, 0.1, "#2b2d33").rotation.x = Math.PI / 2; b.cylinder(g, 0.34, 0.09, 0.1, 0.06, 0.3, "#8fd0c0").rotation.z = 1.5; }
  },
  hole: (b, g) => { b.cylinder(g, 0, 0.07, 0, 0.44, 0.04, "#4a3727", false); b.cylinder(g, 0, 0.095, 0, 0.32, 0.02, "#2f2219", false); b.sphere(g, 0.52, 0.12, 0.1, 0.2, "#6b4f36", 0.6); b.taper(g, -0.5, 0.3, 0.2, 0.015, 0.012, 0.6, "#8a5f3d", 5); b.soft(g, -0.5, 0.62, 0.2, 0.2, 0.12, 0.03, "#8fbf5a", 0.02); },
  sprout: (b, g, i) => {
    b.cylinder(g, 0, 0.07, 0, 0.46, 0.05, "#5a4330", false);
    b.taper(g, 0, 0.42, 0, 0.05, 0.03, 0.8, "#7a5638", 7);
    const greens = ["#5f9a4c", "#79b35a", "#93c76a"];
    for (const [x, y, z, r] of [[0, 0.98, 0, 0.3], [0.2, 0.8, 0.08, 0.2], [-0.19, 0.82, -0.05, 0.2]]) b.sphere(g, x, y, z, r, greens[(i + Math.round(r * 10)) % 3], 0.9);
    b.cylinder(g, 0.26, 0.4, 0, 0.018, 0.8, "#c9a26b"); b.soft(g, 0.26, 0.62, 0.03, 0.16, 0.1, 0.02, ["#f7cf5b", "#f4a6b8", "#8fc0e0"][i % 3], 0.02);
  },
  drip: (b, g) => { b.cylinder(g, 0, 0.35, 0, 0.05, 0.7, "#8f969c"); b.cylinder(g, 0, 0.66, 0.12, 0.045, 0.26, "#aeb6bb").rotation.x = Math.PI / 2; b.hoop(g, 0, 0.8, 0, 0.09, 0.022, "#d9402f").rotation.x = Math.PI / 2; for (const [z, r] of [[0.3, 0.46], [0.36, 0.3]]) b.cylinder(g, 0, 0.075 + (0.46 - r) * 0.05, z, r, 0.012, r > 0.4 ? "#4f93b0" : "#8fd0e6", false); },
  /** Restos de comida: cáscaras, pan duro y un hueso. */
  peel: (b, g, i) => { const c = ["#f2c43f", "#e8742e", "#8fbf5a"][i % 3]; for (let k = 0; k < 4; k++) { const a = k * 1.57 + i; const strip = b.soft(g, Math.cos(a) * 0.16, 0.1, Math.sin(a) * 0.16, 0.3, 0.05, 0.11, c, 0.02); strip.rotation.y = -a; } b.sphere(g, 0.3, 0.12, 0.2, 0.12, "#d9402f", 0.8); b.soft(g, -0.28, 0.11, 0.22, 0.24, 0.14, 0.13, "#d9a25a", 0.05); b.cylinder(g, 0.02, 0.1, -0.32, 0.03, 0.3, "#fff6e4").rotation.z = 1.4; for (const s of [-1, 1]) b.sphere(g, 0.02 + s * 0.15, 0.1 + s * 0.02, -0.32, 0.055, "#fff6e4"); },
  nestbox: (b, g) => { b.soft(g, 0, 0.16, 0, 0.6, 0.14, 0.4, "#c99a66", 0.02).rotation.y = 0.4; b.soft(g, 0.1, 0.28, 0.05, 0.5, 0.1, 0.1, "#a9794c", 0.02).rotation.y = -0.5; for (let i = 0; i < 6; i++) b.cylinder(g, -0.3 + i * 0.07, 0.1, 0.34, 0.03, 0.34, i % 2 ? "#dcb75c" : "#b98f3c").rotation.x = Math.PI / 2; b.taper(g, -0.4, 0.5, -0.1, 0.05, 0.05, 1, "#8a5f3d", 6); },
  beehotel: (b, g, i) => { for (const s of [-1, 1]) b.cylinder(g, s * 0.34, 0.4, 0, 0.045, 0.8, "#8a5f3d"); b.soft(g, 0, 1.08, 0, 0.9, 0.7, 0.3, "#c99a66", 0.03); for (const s of [-1, 1]) b.soft(g, s * 0.26, 1.56, 0, 0.66, 0.08, 0.44, "#c9573f", 0.02).rotation.z = -s * 0.5; for (let k = 0; k < 15; k++) b.cylinder(g, -0.32 + (k % 5) * 0.16, 0.86 + Math.floor(k / 5) * 0.2, 0.15, 0.055, 0.06, (k + i) % 3 ? "#7a5638" : "#dcb75c").rotation.x = Math.PI / 2; for (const [x, y] of [[0.3, 1.8], [-0.5, 1.5]]) { b.sphere(g, x, y, 0.3, 0.06, "#f7cf5b"); b.sphere(g, x + 0.05, y, 0.3, 0.045, "#2b211c"); } },
  nest: (b, g, i) => { b.cylinder(g, 0, 0.7, 0, 0.05, 1.4, "#8a5f3d"); b.soft(g, 0, 1.6, 0, 0.42, 0.46, 0.4, ["#5f97b0", "#d98a5a", "#7fa857"][i % 3], 0.04); for (const s of [-1, 1]) b.soft(g, s * 0.13, 1.9, 0, 0.38, 0.06, 0.52, "#7a4a30", 0.02).rotation.z = -s * 0.7; b.cylinder(g, 0, 1.64, 0.2, 0.08, 0.04, "#2f2219").rotation.x = Math.PI / 2; b.sphere(g, 0.05, 1.44, 0.3, 0.09, "#f4a03a"); b.sphere(g, 0.05, 1.54, 0.33, 0.065, "#3f6f9a"); },
  ewaste: (b, g, i) => { if (i % 2) { b.soft(g, 0, 0.22, 0, 0.56, 0.4, 0.42, "#c9c2b0", 0.04).rotation.y = 0.4; b.box(g, 0.08, 0.24, 0.21, 0.36, 0.26, 0.03, "#33474f").rotation.y = 0.4; } else { b.soft(g, 0, 0.1, 0, 0.7, 0.1, 0.3, "#59667c", 0.03).rotation.y = -0.3; for (let k = 0; k < 8; k++) b.box(g, -0.24 + (k % 4) * 0.16, 0.17, -0.06 + Math.floor(k / 4) * 0.12, 0.1, 0.03, 0.08, "#dfe5ea", false); } b.hoop(g, 0.42, 0.09, 0.24, 0.15, 0.025, "#d9573f").rotation.x = Math.PI / 2; b.soft(g, -0.44, 0.1, 0.24, 0.2, 0.1, 0.12, "#3fae8c", 0.02); },
  slagbit: (b, g, i) => { for (const [x, y, z, r, c] of [[0, 0.2, 0, 0.34, "#4a4248"], [0.34, 0.14, 0.14, 0.22, "#b5663a"], [-0.3, 0.14, 0.12, 0.24, "#38343c"], [0.05, 0.42, -0.04, 0.2, "#6a605e"]] as const) b.sphere(g, x, y, z, r + (i % 2) * 0.03, c, 0.75); },
  brush: (b, g, i) => { for (let k = 0; k < 9; k++) { const a = k * 0.7 + i; const twig = b.taper(g, Math.cos(a) * 0.24, 0.28, Math.sin(a) * 0.24, 0.02, 0.008, 0.62, k % 2 ? "#c9a24f" : "#a97f3c", 4); twig.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6); } b.sphere(g, 0, 0.14, 0, 0.32, "#b8924a", 0.5); },
};

export interface CareHost {
  group: THREE.Group; builder: Builder; player: { x: number; z: number; facing: number };
  book: CareBook;
  sound: (name: "pickup" | "clear" | "splash" | "thud", volume?: number) => void;
  /** Texto sobre el sitio y puntos para mejorar. */
  reward: (text: string, note: string, x: number, z: number, points: number) => void;
  toast: (text: string) => void;
  puff: (x: number, y: number, z: number, wet: boolean) => void;
  /** Algo cambió: el agua puede correr más clara. */
  changed: () => void;
  /** Se cumplió un punto de la historia. */
  story?: (quest: string) => void;
}
export interface CareOption { id: string; label: string; name: string; x: number; z: number; run: () => void }
interface Point { set: CareSet; i: number; x: number; z: number; mesh: THREE.Group; grow: number; done: boolean }

export class CareLife {
  /** Encargo en marcha: es el que marcan la flecha y el banderín. */
  task: CareSet | null = null;
  private points: Point[] = [];
  private work: { point: Point; time: number; beat: number } | null = null;
  private lesson = 0;
  private material = new THREE.MeshLambertMaterial({ vertexColors: true });

  constructor(private host: CareHost, readonly sets: readonly CareSet[]) {
    for (const set of sets) this.add(set);
  }
  /** Pone en el mapa los puntos de un conjunto. Los de la historia llegan así, cuando les toca. */
  add(set: CareSet, ready?: () => void): boolean {
    const { host } = this;
    if (this.points.some((p) => p.set === set)) return false;
    ready?.();
    set.spots.forEach(([x, z], i) => {
      const point: Point = { set, i, x, z, mesh: new THREE.Group(), grow: 1, done: host.book.has(set, i) };
      point.mesh.position.set(x, 0, z);
      point.mesh.userData.dynamic = true;
      host.group.add(point.mesh);
      this.points.push(point);
      this.dress(point);
    });
    return true;
  }

  private dress(p: Point) {
    this.strip(p);
    const prop = p.done ? p.set.after : p.set.before;
    if (!prop) return;
    const raw = new THREE.Group();
    PROPS[prop](this.host.builder, raw, p.i);
    raw.updateMatrixWorld(true);
    const parts: THREE.Mesh[] = [];
    raw.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
    const geometry = mergeSolid(parts);
    if (geometry) { const mesh = new THREE.Mesh(geometry, this.material); mesh.castShadow = !this.host.builder.mobile; p.mesh.add(mesh); }
  }
  private strip(p: Point) { for (const o of [...p.mesh.children]) if (o instanceof THREE.Mesh) o.geometry.dispose(); p.mesh.clear(); }
  dispose() { for (const p of this.points) { this.strip(p); p.mesh.removeFromParent(); } this.points = []; this.work = null; this.material.dispose(); }

  /** De 0 a 1: cuánto del agua está ya cuidada. */
  get clean(): number {
    const water = this.sets.filter((s) => s.clears);
    const all = water.reduce((n, s) => n + s.spots.length, 0);
    return all ? water.reduce((n, s) => n + this.host.book.count(s), 0) / all : 1;
  }
  get complete() { return this.sets.every((s) => this.host.book.full(s)); }
  get busy() { return !!this.work; }
  /** Lo que se está haciendo, con su gesto: regar, barrer, plantar… */
  get doing() { return this.work ? { verb: verbOf(this.work.point.set.label), time: this.work.time, span: this.work.point.set.work } : null; }
  /** Los puntos pendientes de una misión. */
  openOf(quest: string) { return this.points.filter((p) => !p.done && p.set.quest === quest); }
  /** Lo que aún necesita una mano. */
  get open() { return this.points.filter((p) => !p.done).map((p) => ({ id: `care-${p.set.id}-${p.i}`, label: p.set.label, x: p.x, z: p.z })); }
  get pose() { return this.work ? { hold: true, dip: 0.12 + Math.sin(this.work.time * 9) * 0.07 } : null; }
  get focus() { return this.work ? { x: this.work.point.x, z: this.work.point.z } : null; }
  setsOf(name: string) { return this.sets.filter((s) => s.giver === name); }
  tracker(): string | null { const { task } = this; return task ? this.host.book.full(task) ? `${task.title}: listo. Cuéntaselo a ${task.giver}.` : `${task.title}: ${this.host.book.count(task)} de ${task.spots.length}.` : null; }
  /** El punto pendiente más cercano del encargo en marcha. */
  beacon(): { x: number; z: number } | null {
    const { x, z } = this.host.player;
    return this.points.filter((p) => p.set === this.task && !p.done).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0] ?? null;
  }

  options(): CareOption[] {
    if (this.work) return [];
    const { x, z } = this.host.player;
    return this.points.filter((p) => !p.done && Math.hypot(p.x - x, p.z - z) < 1.7).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z)).slice(0, 1).map((p) => ({
      id: `care-${p.set.id}-${p.i}`, label: p.set.label, name: p.set.name, x: p.x, z: p.z, run: () => { this.work = { point: p, time: 0, beat: 0 }; if (!p.set.quest) this.task ??= p.set; },
    }));
  }

  update(dt: number) {
    for (const p of this.points) if (p.grow < 1) { p.grow = Math.min(1, p.grow + dt * 1.7); p.mesh.scale.setScalar(Math.max(0.01, p.grow + Math.sin(p.grow * Math.PI) * 0.28)); }
    const { work, host } = this;
    if (!work) return;
    const { point } = work;
    work.time += dt;
    host.player.facing = Math.atan2(point.x - host.player.x, point.z - host.player.z);
    const wet = ["oil", "drip", "sludge", "blanket"].includes(point.set.before);
    if ((work.beat -= dt) <= 0) { work.beat = 0.32; host.puff(point.x, 0.3, point.z, wet); host.sound(wet ? "splash" : "thud", 0.25); }
    if (!point.set.after) point.mesh.scale.setScalar(Math.max(0.01, 1 - work.time / point.set.work));
    if (work.time < point.set.work) return;
    this.work = null;
    this.finish(point);
  }

  private finish(p: Point) {
    const { host } = this;
    p.done = true;
    host.book.mark(p.set, p.i);
    this.dress(p);
    if (p.set.after) p.grow = 0; else p.mesh.scale.setScalar(1);
    const full = host.book.full(p.set);
    if (p.set.quest) {
      host.sound("pickup", 0.7);
      host.reward(p.set.finds ? `«${p.set.finds[p.i]}»` : "¡Bien!", `${host.book.count(p.set)} de ${p.set.spots.length}`, p.x, p.z, 10);
      host.toast(full ? p.set.done : p.set.lessons[(host.book.count(p.set) - 1) % p.set.lessons.length]);
      host.story?.(p.set.quest);
      return;
    }
    host.sound(full ? "clear" : "pickup", 0.7);
    host.reward("+10", `${host.book.count(p.set)} de ${p.set.spots.length}`, p.x, p.z, 10);
    host.toast(full ? `¡${p.set.title}: completado! Cuéntaselo a ${p.set.giver}.` : p.set.lessons[this.lesson++ % p.set.lessons.length]);
    host.changed();
  }
}
