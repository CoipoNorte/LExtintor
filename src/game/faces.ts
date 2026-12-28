import * as THREE from "three";

/**
 * Caras de quita y pon: todas las expresiones viven en una sola imagen (atlas)
 * y cambiar de cara es mover las coordenadas de textura. En calma no se dibuja
 * nada: se ven los ojos de siempre.
 */
export type Eye = "happy" | "shut" | "squeeze" | "heart" | "star" | "wide" | "tear" | "dizzy";
export type Mouth = "smile" | "open" | "frown" | "oh" | "wavy" | "grin" | "flat" | "tongue";
const EYES: readonly Eye[] = ["happy", "shut", "squeeze", "heart", "star", "wide", "tear", "dizzy"];
const MOUTHS: readonly Mouth[] = ["smile", "open", "frown", "oh", "wavy", "grin", "flat", "tongue"];
export interface Look { eye: Eye | null; mouth: Mouth | null }
/** Cara de cada ánimo. */
export const LOOKS: Record<string, Look> = {
  joy: { eye: "happy", mouth: "open" }, laugh: { eye: "squeeze", mouth: "tongue" }, surprise: { eye: "wide", mouth: "oh" }, alarm: { eye: "wide", mouth: "wavy" }, ask: { eye: null, mouth: "oh" },
  sad: { eye: "tear", mouth: "frown" }, love: { eye: "heart", mouth: "smile" }, think: { eye: null, mouth: "flat" }, proud: { eye: "star", mouth: "grin" }, deny: { eye: "shut", mouth: "flat" },
  greet: { eye: "happy", mouth: "open" }, grumpy: { eye: null, mouth: "frown" }, sleepy: { eye: "shut", mouth: "oh" }, secret: { eye: null, mouth: "smile" }, point: { eye: null, mouth: "smile" },
  cheer: { eye: "happy", mouth: "tongue" }, scared: { eye: "wide", mouth: "wavy" }, hot: { eye: "squeeze", mouth: "wavy" }, dizzy: { eye: "dizzy", mouth: "wavy" },
};
const CELL = 128, COLS = 8;
const INK = "#241812";
type Pen = CanvasRenderingContext2D;
const line = (g: Pen, width: number, draw: () => void, color = INK) => { g.strokeStyle = color; g.lineWidth = width; g.lineCap = g.lineJoin = "round"; g.beginPath(); draw(); g.stroke(); };
const blob = (g: Pen, x: number, y: number, rx: number, ry: number, color: string) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
/** Un dibujo por casilla, con el centro en (64, 64). */
const DRAW: Record<Eye | Mouth, (g: Pen) => void> = {
  happy: (g) => line(g, 15, () => { g.moveTo(26, 78); g.quadraticCurveTo(64, 22, 102, 78); }),
  shut: (g) => line(g, 13, () => { g.moveTo(26, 58); g.quadraticCurveTo(64, 92, 102, 58); }),
  squeeze: (g) => line(g, 14, () => { g.moveTo(34, 34); g.lineTo(92, 64); g.lineTo(34, 94); }),
  heart: (g) => { g.fillStyle = "#e8526e"; g.beginPath(); g.moveTo(64, 112); g.bezierCurveTo(4, 70, 16, 18, 46, 20); g.quadraticCurveTo(60, 22, 64, 40); g.quadraticCurveTo(68, 22, 82, 20); g.bezierCurveTo(112, 18, 124, 70, 64, 112); g.fill(); blob(g, 42, 42, 9, 7, "#ffd3da"); },
  star: (g) => { blob(g, 64, 64, 44, 56, INK); g.fillStyle = "#ffe07a"; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 15 : 36; g.lineTo(64 + Math.cos(a) * r, 60 + Math.sin(a) * r); } g.fill(); blob(g, 84, 94, 6, 6, "#ffffff"); },
  wide: (g) => { blob(g, 64, 64, 54, 60, INK); blob(g, 64, 64, 48, 54, "#fffdf6"); blob(g, 64, 66, 36, 41, INK); blob(g, 77, 48, 13, 14, "#ffffff"); blob(g, 50, 86, 6, 6, "#ffffff"); },
  tear: (g) => { blob(g, 64, 62, 42, 52, INK); blob(g, 76, 40, 14, 15, "#ffffff"); blob(g, 50, 86, 17, 13, "#8fc6ea"); blob(g, 54, 78, 9, 6, "#e6f5ff"); },
  dizzy: (g) => line(g, 10, () => { for (let i = 0; i < 46; i++) { const a = i * 0.36, r = 4 + i * 1.02; g.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } }),
  smile: (g) => line(g, 11, () => { g.moveTo(30, 52); g.quadraticCurveTo(64, 96, 98, 52); }),
  open: (g) => { g.fillStyle = "#6e2430"; g.beginPath(); g.moveTo(28, 44); g.quadraticCurveTo(64, 56, 100, 44); g.quadraticCurveTo(94, 108, 64, 108); g.quadraticCurveTo(34, 108, 28, 44); g.fill(); blob(g, 64, 94, 20, 12, "#ee8a92"); },
  frown: (g) => line(g, 11, () => { g.moveTo(34, 86); g.quadraticCurveTo(64, 46, 94, 86); }),
  oh: (g) => { blob(g, 64, 68, 21, 27, "#6e2430"); blob(g, 64, 82, 12, 9, "#c25a66"); },
  wavy: (g) => line(g, 11, () => { g.moveTo(24, 68); g.bezierCurveTo(36, 44, 46, 44, 54, 66); g.bezierCurveTo(62, 90, 72, 90, 80, 66); g.quadraticCurveTo(90, 46, 104, 66); }),
  grin: (g) => { g.fillStyle = "#fffdf6"; g.strokeStyle = INK; g.lineWidth = 9; g.lineJoin = "round"; g.beginPath(); g.moveTo(24, 48); g.quadraticCurveTo(64, 58, 104, 48); g.quadraticCurveTo(94, 96, 64, 96); g.quadraticCurveTo(34, 96, 24, 48); g.fill(); g.stroke(); line(g, 4, () => { g.moveTo(64, 56); g.lineTo(64, 92); }); },
  flat: (g) => line(g, 11, () => { g.moveTo(38, 68); g.lineTo(90, 66); }),
  tongue: (g) => { DRAW.open(g); blob(g, 64, 104, 17, 18, "#ee8a92"); line(g, 3, () => { g.moveTo(64, 94); g.lineTo(64, 110); }, "#cf6a74"); },
};
let shared: THREE.MeshToonMaterial | null = null;
/** Hasta que haga falta la primera cara no se pinta el atlas. */
const blank = new THREE.MeshBasicMaterial({ visible: false });
function material(): THREE.MeshToonMaterial {
  if (shared) return shared;
  // Sin navegador (las pruebas) no hay dónde pintar.
  if (typeof document === "undefined") return shared = new THREE.MeshToonMaterial({ visible: false });
  const canvas = document.createElement("canvas");
  canvas.width = CELL * COLS; canvas.height = CELL * 2;
  const g = canvas.getContext("2d");
  if (g) [...EYES, ...MOUTHS].forEach((id, i) => { g.save(); g.translate((i % COLS) * CELL, Math.floor(i / COLS) * CELL); g.beginPath(); g.rect(1, 1, CELL - 2, CELL - 2); g.clip(); DRAW[id](g); g.restore(); });
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
  return shared = new THREE.MeshToonMaterial({ map, transparent: true, alphaTest: 0.35, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
}
export interface FaceSpots {
  /** Ojo derecho; el izquierdo es su espejo. Null si lleva gafas oscuras o los ojos dibujados. */
  eye: { x: number; y: number; z: number; turn: number; size: number } | null;
  mouth: { y: number; z: number; size: number; tilt?: number; /** El hocico ya trae su línea: solo se pintan bocas abiertas. */ drawn?: boolean } | null;
}
export class Face {
  readonly mesh: THREE.Mesh<THREE.BufferGeometry, THREE.Material>;
  readonly hasEyes: boolean; readonly hasMouth: boolean;
  private readonly drawn: boolean;
  private eye: Eye | null = null; private mouth: Mouth | null = null;
  constructor(spots: FaceSpots) {
    const at: number[] = [], normals: number[] = [], index: number[] = [];
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3();
    const quad = (x: number, y: number, z: number, size: number, turn: number, tilt: number) => {
      m.compose(v.set(x, y, z), q.setFromEuler(new THREE.Euler(tilt, turn, 0, "YXZ")), new THREE.Vector3(size, size, size));
      const n = at.length / 3, out = new THREE.Vector3(0, 0, 1).applyQuaternion(q);
      for (const [cx, cy] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) { v.set(cx, cy, 0).applyMatrix4(m); at.push(v.x, v.y, v.z); normals.push(out.x, out.y, out.z); }
      index.push(n, n + 2, n + 1, n + 1, n + 2, n + 3);
    };
    const { eye, mouth } = spots;
    for (const s of [-1, 1]) quad(s * (eye?.x ?? 0), eye?.y ?? 0, eye?.z ?? 0, eye?.size ?? 0, s * (eye?.turn ?? 0), 0);
    quad(0, mouth?.y ?? 0, mouth?.z ?? 0, mouth?.size ?? 0, 0, mouth?.tilt ?? 0.12);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3)); geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array(24), 2)); geometry.setIndex(index);
    this.mesh = new THREE.Mesh(geometry, blank as THREE.Material);
    this.mesh.visible = false; this.mesh.renderOrder = 1;
    this.drawn = !!mouth?.drawn;
    this.hasEyes = !!eye; this.hasMouth = !!mouth;
  }
  private cell(quad: number, id: Eye | Mouth | null, flip = false) {
    const uv = this.mesh.geometry.attributes.uv as THREE.BufferAttribute, i = id ? [...EYES, ...MOUTHS].indexOf(id) : -1;
    // Sin dibujo: las cuatro esquinas en un punto vacío.
    if (i < 0) { for (let k = 0; k < 4; k++) uv.setXY(quad * 4 + k, 0.0005, 0.9995); uv.needsUpdate = true; return; }
    const x = (i % COLS) / COLS, y = 1 - Math.floor(i / COLS) / 2, w = 1 / COLS, [l, r] = flip ? [x + w, x] : [x, x + w];
    uv.setXY(quad * 4, l, y); uv.setXY(quad * 4 + 1, r, y); uv.setXY(quad * 4 + 2, l, y - 0.5); uv.setXY(quad * 4 + 3, r, y - 0.5);
    uv.needsUpdate = true;
  }
  /** Pone una cara. Devuelve si tapa los ojos de siempre y la boca de siempre. */
  show(eye: Eye | null, mouth: Mouth | null): { eyes: boolean; mouth: boolean } {
    if (!this.hasEyes) eye = null;
    if (!this.hasMouth || this.drawn && mouth && !/open|oh|tongue|grin/.test(mouth)) mouth = null;
    if (eye !== this.eye) { this.eye = eye; this.cell(0, eye); this.cell(1, eye, true); }
    if (mouth !== this.mouth) { this.mouth = mouth; this.cell(2, mouth); }
    this.mesh.visible = !!eye || !!mouth;
    if (this.mesh.visible && this.mesh.material === blank) this.mesh.material = material();
    return { eyes: !!eye, mouth: !!mouth };
  }
  get now(): Look { return { eye: this.eye, mouth: this.mouth }; }
  dispose() { this.mesh.geometry.dispose(); }
}
