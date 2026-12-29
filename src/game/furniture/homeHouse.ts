import * as THREE from "three";
import type { Builder } from "../render/builder";
import { mergeSolid } from "../render/mergeSolid";

/** Medidas del solar: la misma casa, vieja o nueva. */
export const HOUSE = { w: 3.6, d: 2.9, h: 4.6 };
const { w: W, d: D } = HOUSE;
const F = D / 2;
const LOW = 1.45;
const MID = 0.22 + LOW;
const HIGH = 1.2;
const TOP = MID + 0.14 + HIGH;
type Draw = (b: Builder, g: THREE.Object3D) => void;

function roof(b: Builder, g: THREE.Object3D, tones: [string, string, string], holes: ReadonlySet<number> = new Set(), sag = 0) {
  const half = W / 2 + 0.42;
  const rise = 1.25;
  const run = Math.hypot(half, rise);
  const slope = Math.atan2(rise, half);
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
    if (holes.has((s > 0 ? 30 : 0) + i * 5 + j)) continue;
    const k = (i + 0.5) / 6;
    const tile = b.soft(g, s * half * k, TOP + rise * (1 - k) + 0.05 - sag * Math.sin(k * 3) * (j % 2 ? 1 : 0.4), (j - 2) * (D + 0.7) / 5, run / 6 + 0.06, 0.1, (D + 0.7) / 5 - 0.015, tones[(i * 2 + j) % 3], 0.025);
    tile.rotation.z = -s * slope + (sag ? ((i * 7 + j * 3) % 5 - 2) * 0.03 : 0);
  }
  return { half, rise };
}
const gables = (b: Builder, g: THREE.Object3D, color: string, trim: string) => {
  for (const s of [-1, 1]) { b.gable(g, 0, TOP, s * (F - 0.05), W, 1.1, 0.1, color); b.box(g, 0, TOP + 0.02, s * F, W + 0.1, 0.09, 0.07, trim); }
};
const planks = (b: Builder, g: THREE.Object3D, y: number, h: number, tones: string[], gone = 0) => {
  const rows = 7;
  for (let i = 0; i < rows; i++) for (const [x, z, w, d] of [[0, F + 0.015, W - 0.1, 0.04], [0, -F - 0.015, W - 0.1, 0.04], [W / 2 + 0.015, 0, 0.04, D - 0.1], [-W / 2 - 0.015, 0, 0.04, D - 0.1]]) {
    if (gone && (i * 5 + Math.round(x + z * 3)) % gone === 0) continue;
    const p = b.box(g, x, y + (i + 0.5) * h / rows, z, w, h / rows - 0.03, d, tones[i % tones.length]);
    if (gone && i % 3 === 1) { if (w > d) p.rotation.z = 0.025; else p.rotation.x = -0.025; }
  }
};
const posts = (b: Builder, g: THREE.Object3D, y: number, h: number, color: string) => { for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.soft(g, sx * W / 2, y + h / 2, sz * F, 0.2, h, 0.2, color, 0.04); };
const pane = (b: Builder, g: THREE.Object3D, x: number, y: number, w: number, h: number, trim: string) => {
  b.soft(g, x, y, F + 0.05, w + 0.18, h + 0.18, 0.08, trim, 0.03); b.box(g, x, y, F + 0.09, w, h, 0.03, "#ffe2a0");
  b.box(g, x, y, F + 0.11, 0.04, h, 0.02, trim, false); b.box(g, x, y, F + 0.11, w, 0.04, 0.02, trim, false);
};
const sidePane = (b: Builder, g: THREE.Object3D, s: number, y: number, z: number, trim: string) => {
  b.soft(g, s * (W / 2 + 0.05), y, z, 0.08, 0.8, 0.8, trim, 0.03); b.box(g, s * (W / 2 + 0.09), y, z, 0.03, 0.62, 0.62, "#ffe2a0"); b.box(g, s * (W / 2 + 0.11), y, z, 0.02, 0.62, 0.04, trim, false); b.box(g, s * (W / 2 + 0.11), y, z, 0.02, 0.04, 0.62, trim, false);
};

/** Abandonada: tablas grises, techo hundido, musgo y ventanas tapiadas. */
const ruin: Draw = (b, g) => {
  b.soft(g, 0, 0.1, 0, W + 0.35, 0.2, D + 0.35, "#77756c", 0.05);
  b.box(g, 0, 0.2 + LOW / 2, 0, W - 0.06, LOW, D - 0.06, "#3d3731"); b.box(g, 0, MID + 0.07 + HIGH / 2, 0, W - 0.1, HIGH, D - 0.1, "#373029");
  planks(b, g, 0.2, LOW, ["#7d766a", "#6c655b", "#857c6d"], 6); planks(b, g, MID + 0.1, HIGH, ["#746d62", "#837a6c", "#665f56"], 5);
  posts(b, g, 0.2, LOW + HIGH + 0.1, "#5b534a");
  gables(b, g, "#6c655b", "#5b534a");
  roof(b, g, ["#5d5a52", "#6a665c", "#54614a"], new Set([3, 8, 9, 14, 17, 36, 37, 42, 48, 52]), 0.13);
  for (const [x, y, z, r] of [[-1.2, TOP + 0.62, 0.7, 0.24], [1.3, TOP + 0.45, -0.5, 0.28], [0.7, TOP + 0.95, 1.1, 0.18], [-1.9, 0.3, 1.2, 0.22], [1.9, 0.34, 0.9, 0.26]]) b.sphere(g, x, y, z, r, "#6f8a4a", 0.45);
  // Puerta descolgada y ventanas con tablones.
  b.box(g, 0, 0.74, F + 0.03, 0.8, 1.1, 0.05, "#1f1a16"); const door = b.soft(g, 0.13, 0.7, F + 0.12, 0.7, 1.04, 0.06, "#5e4a3a", 0.02); door.rotation.z = -0.13; door.rotation.y = -0.25;
  for (const [x, y, w] of [[-1.15, 0.95, 0.62], [1.15, 0.95, 0.62], [-0.8, MID + 0.75, 0.6], [0.8, MID + 0.75, 0.6]]) {
    b.box(g, x, y, F + 0.04, w, 0.56, 0.05, "#1f1a16"); for (const [k, tilt] of [[-0.12, 0.2], [0.1, -0.16]]) { const board = b.box(g, x, y + k, F + 0.09, w + 0.26, 0.12, 0.04, "#8a8070"); board.rotation.z = tilt; }
  }
  // Chimenea torcida, telarañas y trastos caídos.
  const stack = b.soft(g, -1.1, TOP + 1.05, -0.6, 0.44, 1.1, 0.44, "#6b5f58", 0.04); stack.rotation.z = 0.16;
  for (const [x, z, r] of [[-1.5, F + 0.6, 0.4], [1.4, F + 0.5, -0.5], [2.15, 0.2, 1.3]]) { const beam = b.box(g, x, 0.09, z, 1.1, 0.09, 0.16, "#746d62"); beam.rotation.y = r; }
  for (let i = 0; i < 14; i++) { const a = i * 0.9; const x = Math.cos(a) * (W / 2 + 0.3); const z = Math.sin(a) * (F + 0.35); if (z > F && Math.abs(x) < 0.7) continue; for (const s of [-1, 0, 1]) b.taper(g, x + s * 0.06, 0.2, z, 0.035, 0.005, 0.4 + (i % 3) * 0.1, i % 2 ? "#8a9a4e" : "#a39a55", 5).rotation.z = s * 0.3; }
  for (let i = 0; i < 5; i++) b.sphere(g, W / 2 + 0.05, 0.5 + i * 0.42, -0.9 + (i % 2) * 0.24, 0.2, i % 2 ? "#5f7a42" : "#6f8a4a", 0.8);
};

const RED = "#a8432f";
const CREAM = "#f3e2bd";
/** La casa nueva, por piezas y en el orden en que se levanta. */
const PIECES: Draw[] = [
  (b, g) => { // cimientos, porche y sendero
    b.soft(g, 0, 0.1, 0.05, W + 0.45, 0.2, D + 0.5, "#a7a297", 0.06);
    for (let i = 0; i < 13; i++) b.soft(g, -W / 2 - 0.05 + i * (W + 0.1) / 12, 0.1, F + 0.18, 0.28, 0.2, 0.2, i % 2 ? "#bdb8ab" : "#958f84", 0.06);
    b.soft(g, 0, 0.16, F + 0.5, 2.3, 0.12, 0.8, "#c08a55", 0.03); for (let i = 0; i < 7; i++) b.box(g, -0.96 + i * 0.32, 0.225, F + 0.5, 0.28, 0.02, 0.76, i % 2 ? "#cf9a63" : "#b98350", false);
    b.soft(g, 0, 0.06, F + 1.02, 1.1, 0.12, 0.3, "#a87646", 0.03);
  },
  (b, g) => { // planta baja
    b.box(g, 0, 0.2 + LOW / 2, 0, W, LOW, D, "#b5793f"); planks(b, g, 0.2, LOW, ["#c98a4c", "#b97b41", "#d59a5a"]); posts(b, g, 0.2, LOW, "#7a4b2e");
  },
  (b, g) => { // puerta y ventanas de abajo
    b.soft(g, 0, 0.78, F + 0.04, 0.96, 1.2, 0.1, "#7a4b2e", 0.03); b.soft(g, 0, 0.75, F + 0.09, 0.76, 1.06, 0.07, "#3f7a6a", 0.03); b.hoop(g, 0, 0.98, F + 0.13, 0.15, 0.03, "#e0b15a"); b.taper(g, 0, 0.98, F + 0.12, 0.14, 0.14, 0.02, "#ffe2a0", 16).rotation.x = Math.PI / 2; b.sphere(g, 0.27, 0.7, F + 0.15, 0.045, "#f0c668");
    for (const s of [-1, 1]) { pane(b, g, s * 1.15, 0.98, 0.6, 0.62, CREAM); for (const k of [-1, 1]) b.soft(g, s * 1.15 + k * 0.45, 0.98, F + 0.05, 0.14, 0.74, 0.05, "#3f7a6a", 0.02); sidePane(b, g, s, 0.98, 0.2, CREAM); }
  },
  (b, g) => { // segundo piso, un poco volado
    b.soft(g, 0, MID + 0.05, 0.03, W + 0.28, 0.16, D + 0.3, "#7a4b2e", 0.03); b.box(g, 0, MID + 0.1 + HIGH / 2, 0, W, HIGH, D, "#cf9a5c"); planks(b, g, MID + 0.12, HIGH, ["#e0b272", "#d3a263", "#e8bf84"]); posts(b, g, MID + 0.1, HIGH, "#7a4b2e"); gables(b, g, "#e0b272", "#7a4b2e");
  },
  (b, g) => { // ventanas altas y balcón
    for (const s of [-1, 1]) { pane(b, g, s * 0.85, MID + 0.78, 0.62, 0.66, CREAM); sidePane(b, g, s, MID + 0.78, -0.1, CREAM); }
    b.hoop(g, 0, TOP + 0.44, F + 0.05, 0.2, 0.045, CREAM); b.taper(g, 0, TOP + 0.44, F + 0.03, 0.19, 0.19, 0.05, "#ffe2a0", 18).rotation.x = Math.PI / 2;
    b.soft(g, 0, MID + 0.12, F + 0.28, 2.7, 0.1, 0.55, "#c08a55", 0.03); for (let i = 0; i < 10; i++) b.cylinder(g, -1.28 + i * 0.284, MID + 0.33, F + 0.52, 0.028, 0.4, CREAM); b.soft(g, 0, MID + 0.55, F + 0.52, 2.74, 0.07, 0.09, "#7a4b2e", 0.02);
    for (const s of [-1, 1]) { b.cylinder(g, s * 1.05, 0.95, F + 0.8, 0.07, 1.5, "#7a4b2e"); const brace = b.box(g, s * 1.05, MID - 0.12, F + 0.62, 0.07, 0.07, 0.5, "#7a4b2e"); brace.rotation.x = 0.7; }
    b.soft(g, 0, MID + 0.02, F + 0.56, 2.4, 0.09, 0.7, RED, 0.03);
  },
  (b, g) => { // techo
    const { half, rise } = roof(b, g, [RED, "#bb5038", "#973a29"]); b.soft(g, 0, TOP + rise + 0.09, 0, 0.26, 0.14, D + 0.84, "#7a2f22", 0.05);
    for (const s of [-1, 1]) for (const z of [-1, 1]) { const edge = b.soft(g, s * half / 2, TOP + rise / 2 + 0.04, z * (F + 0.36), Math.hypot(half, rise), 0.13, 0.07, CREAM, 0.02); edge.rotation.z = -s * Math.atan2(rise, half); }
  },
  (b, g) => { // chimenea
    b.soft(g, -1.1, TOP + 1.05, -0.6, 0.5, 1.3, 0.5, "#a8694f", 0.05); for (let i = 0; i < 5; i++) b.box(g, -1.1 + (i % 2 ? 0.1 : -0.08), TOP + 0.6 + i * 0.22, -0.6, 0.3, 0.09, 0.52, "#c07f62", false); b.soft(g, -1.1, TOP + 1.74, -0.6, 0.64, 0.12, 0.64, "#8f8b80", 0.03); b.taper(g, -1.1, TOP + 1.88, -0.6, 0.14, 0.11, 0.2, "#6b4a3a", 10);
  },
  (b, g) => { // jardineras, faroles, buzón y leña
    for (const [x, y, z, n] of [[-1.15, 0.58, F + 0.16, 5], [1.15, 0.58, F + 0.16, 5], [-0.7, MID + 0.6, F + 0.62, 6], [0.7, MID + 0.6, F + 0.62, 6]]) { b.soft(g, x, y, z, n * 0.17, 0.14, 0.18, "#7a4b2e", 0.03); for (let i = 0; i < n; i++) { b.sphere(g, x + (i - (n - 1) / 2) * 0.155, y + 0.1, z, 0.085, "#6f9c4e"); b.sphere(g, x + (i - (n - 1) / 2) * 0.155, y + 0.18, z + 0.03, 0.065, ["#e0503f", "#fff3d0", "#f4a6b8", "#f7c64f"][i % 4]); } }
    for (const s of [-1, 1]) { b.soft(g, s * 0.66, 1.22, F + 0.14, 0.14, 0.22, 0.14, "#3a3029", 0.02); b.sphere(g, s * 0.66, 1.2, F + 0.18, 0.06, "#ffd27a"); }
    b.cylinder(g, 1.75, 0.4, F + 0.75, 0.04, 0.8, "#7a4b2e"); b.soft(g, 1.75, 0.86, F + 0.75, 0.24, 0.22, 0.36, "#3f7a6a", 0.07); b.box(g, 1.9, 0.98, F + 0.68, 0.02, 0.16, 0.05, "#e0503f");
    for (let i = 0; i < 6; i++) { const log = b.cylinder(g, -W / 2 - 0.3, 0.13 + (i > 2 ? i > 4 ? 0.38 : 0.2 : 0), -0.7 + (i > 2 ? i > 4 ? 0.22 : (i - 3) * 0.22 + 0.11 : i * 0.22), 0.1, 0.5, i % 2 ? "#a8713f" : "#8a5f3c"); log.rotation.z = Math.PI / 2; }
    for (const [x, z] of [[-1.75, F + 0.7], [-1.45, F + 0.95], [1.4, F + 0.98]]) { b.sphere(g, x, 0.16, z, 0.2, "#6f9c4e", 0.8); for (let i = 0; i < 4; i++) b.sphere(g, x + Math.cos(i * 1.6) * 0.13, 0.3, z + Math.sin(i * 1.6) * 0.12, 0.05, ["#f4a6b8", "#fff3d0", "#c9a7e4"][i % 3]); }
  },
];
/** Segundos de la escena y momento en que aparece cada pieza. */
export const WORKS = { span: 11, first: 2.2, gap: 0.85, pop: 0.55 };
export const popAt = (i: number) => WORKS.first + i * WORKS.gap;
export const PIECE_COUNT = PIECES.length;

/** Centro de cada ventana de la fachada, para encenderlas de noche. */
export const HOUSE_WINDOWS: ReadonlyArray<readonly [number, number, number]> = [-1, 1].flatMap((s) => [[s * 1.15, 0.98, F + 0.2], [s * 0.85, MID + 0.78, F + 0.2]] as const);

export class HomeHouse {
  readonly group = new THREE.Group();
  private material = new THREE.MeshLambertMaterial({ vertexColors: true });
  private old: THREE.Mesh | null = null;
  private pieces: THREE.Mesh[] = [];
  constructor(private b: Builder, at: { x: number; z: number; rot: number }, fixed: boolean) {
    this.group.position.set(at.x, 0.02, at.z);
    this.group.rotation.y = at.rot;
    if (fixed) this.build(); else this.old = this.bake(ruin);
  }
  private bake(draw: Draw): THREE.Mesh {
    const raw = new THREE.Group();
    draw(this.b, raw);
    raw.updateMatrixWorld(true);
    const parts: THREE.Mesh[] = [];
    raw.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
    const mesh = new THREE.Mesh(mergeSolid(parts) ?? new THREE.BufferGeometry(), this.material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.dynamic = true;
    this.group.add(mesh);
    return mesh;
  }
  private build() { if (!this.pieces.length) this.pieces = PIECES.map((draw) => this.bake(draw)); }
  /** Prepara la escena: la casa nueva espera escondida dentro de la vieja. */
  begin() { this.build(); this.at(0); }
  /** Coloca la obra en su segundo `t`. */
  at(t: number) {
    this.pieces.forEach((mesh, i) => {
      const k = Math.min(1, Math.max(0, (t - popAt(i)) / WORKS.pop));
      mesh.visible = k > 0;
      // Sube de un salto y rebota un poco al asentarse.
      const bounce = 1 + Math.sin(k * Math.PI) * 0.16;
      mesh.scale.set(0.7 + 0.3 * k + (bounce - 1) * 0.3, Math.max(0.01, k * bounce), 0.7 + 0.3 * k + (bounce - 1) * 0.3);
      mesh.position.y = (1 - k) * 1.1;
    });
    if (this.old) {
      const gone = Math.min(1, Math.max(0, (t - WORKS.first + 0.5) / 2.6));
      this.old.visible = gone < 1;
      const shake = t > 0.8 && gone < 1 ? Math.sin(t * 46) * 0.03 : 0;
      this.old.position.set(shake, 0, 0);
      this.old.scale.set(1 - gone * 0.08, Math.max(0.01, 1 - gone), 1 - gone * 0.08);
    }
  }
  finish() { this.build(); this.at(WORKS.span); if (this.old) { this.old.geometry.dispose(); this.old.removeFromParent(); this.old = null; } }
  dispose() { for (const m of [this.old, ...this.pieces]) m?.geometry.dispose(); this.material.dispose(); this.group.removeFromParent(); }
}
