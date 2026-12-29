import type { Bottle, Dress, Hat } from "./wardrobe";
import { Face, LOOKS } from "./faces";
import { Poise, Weight } from "../render/juice";
import * as THREE from "three";
import { loosen, reach, stretchy } from "./grip";
import { RELIEF_GLSL } from "../look/relief";
import { boneTail } from "../look/body";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { copyGeometry } from "../render/mergeSolid";
import { carvedDepth, carvedHead } from "../look/sculpt";
import { BASE_LOOK } from "./rabbitCast";
import { EXTINGUISHER_VISUALS, type ExtinguisherType } from "../rules/extinguishers";

/**
 * Momo, la vizcacha bombera. Built procedurally from primitives which are
 * baked into a handful of vertex-coloured toon meshes (one per animated
 * part), plus an inverted-hull outline for that cartoon look.
 */

export interface RatRig {
  root: THREE.Group;
  setExtinguisher: (type: ExtinguisherType) => void;
  body: THREE.Group;
  head: THREE.Group;
  eyes: THREE.Object3D;
  earL: THREE.Object3D;
  earR: THREE.Object3D;
  tail: THREE.Object3D;
  /** Huesos de la cola, de la base a la punta. */
  bones: THREE.Bone[];
  footL: THREE.Object3D;
  footR: THREE.Object3D;
  arm: THREE.Group;
  armL: THREE.Group;
  /** Intensidad del paso suavizada (0 quieto, 1 corriendo). */
  gait: number;
  /** Cara pintada (atlas de expresiones) y peso. */
  face: Face; weight: Weight; poise: Poise;
  /** Postura actual de los brazos, que persigue a la que pide cada estado. */
  armPose: { x: number; y: number; z: number; lift: number; left: number; leftOut: number };
  nozzleTip: THREE.Object3D;
  marker: THREE.Mesh;
  walkPhase: number;
  blinkTimer: number;
  blinkLeft: number;
  /** Pata izquierda y espalda, para llevar otras cosas. */
  hand: THREE.Object3D;
  back: THREE.Object3D;
  /** Boca y centro de cada pata, para sujetar lo que se come. */
  lips: THREE.Object3D;
  paws: readonly [THREE.Vector3, THREE.Vector3];
  /** Enseña o guarda el extintor entero. */
  gear: (on: boolean) => void;
  dispose: () => void;
}

export interface RatPose {
  speed: number; // 0..1
  spraying: boolean;
  heat: boolean;
  cheer: boolean;
  blocked: boolean;
  dancing: boolean;
  eating?: boolean;
  /** Sentado, con los pies colgando hacia delante. */
  sit?: boolean;
  /** Con los ojos cerrados. */
  asleep?: boolean;
}

const OUTLINE_VERT = /* glsl */ `${RELIEF_GLSL}
#include <morphtarget_pars_vertex>
uniform float uThick;
void main() {
  vec3 transformed = position;
  #include <morphtarget_vertex>
  vec4 world = modelMatrix * vec4( transformed + normal * uThick, 1. );
  world.y += reliefRise( world.xyz );
  vec4 at = viewMatrix * world;
  gl_Position = projectionMatrix * at;
  // Detrás de todo el cuerpo: solo asoma lo que sobresale de la silueta.
  vec4 far = projectionMatrix * vec4( at.xy, at.z - .55, 1. );
  gl_Position.z = far.z / far.w * gl_Position.w;
}
`;
const OUTLINE_FRAG = /* glsl */ `
  uniform vec3 uColor;
  void main() { gl_FragColor = vec4(uColor, 1.0); }
`;

export type MouseColorId = "cream" | "gray" | "cocoa" | "wood" | "chick" | "mono" | "degu";
const SKINS: Record<MouseColorId, { fur: string; furLight: string; pink: string; nose: string; cheek: string; mark: string }> = {
  cream: { fur: "#cbb596", furLight: "#fbf2e0", pink: "#d99f90", nose: "#a8625f", cheek: "#e0a08c", mark: "#7d6a56" },
  gray: { fur: "#9da5ab", furLight: "#ece8e0", pink: "#c28887", nose: "#a0606a", cheek: "#cd9291", mark: "#5b636a" },
  wood: { fur: "#b5824f", furLight: "#dcb580", pink: "#8f6039", nose: "#5a3b26", cheek: "#c9945f", mark: "#7d5430" },
  mono: { fur: "#dcdcdc", furLight: "#fbfbfb", pink: "#5c5c5c", nose: "#161616", cheek: "#a8a8a8", mark: "#6e6e6e" },
  chick: { fur: "#cbb596", furLight: "#fbf2e0", pink: "#d99f90", nose: "#a8625f", cheek: "#e0a08c", mark: "#7d6a56" },
  degu: { fur: "#a5814f", furLight: "#f2dfb6", pink: "#c79c86", nose: "#8a5a4c", cheek: "#c98f6c", mark: "#5b4024" },
  cocoa: { fur: "#8b6044", furLight: "#ecd6ba", pink: "#c07d6f", nose: "#a8525c", cheek: "#cd846e", mark: "#543725" },
};

const C = {
  cheek: "#f4a39a",
  eye: "#1c130f",
  white: "#ffffff",
  jacket: "#30506a",
  jacketDark: "#243d52",
  band: "#f5d25a",
  silver: "#e6edef",
  scarf: "#da4a2f",
  helmet: "#f4b63b",
  helmetDark: "#df9a26",
  shield: "#263c50",
  emblem: "#f8d871",
  tank: "#d33f2b",
  tankCap: "#e8c06a",
  hose: "#2c2b29",
  boot: "#3a2a22",
  sole: "#1d1612",
  brass: "#d8b25a",
  nozzle: "#3a3a36",
};

export const geo = {
  sphere: new THREE.SphereGeometry(1, 22, 16),
  hemi: new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 18),
  sleeve: new THREE.CylinderGeometry(1, 0.82, 1, 16),
  box: new THREE.BoxGeometry(1, 1, 1),
  tuft: new THREE.ConeGeometry(1, 1, 10),
  torus: new THREE.TorusGeometry(1, 0.13, 8, 28),
  arc: new THREE.TorusGeometry(1, 0.12, 8, 20, Math.PI),
  capsule: new THREE.CapsuleGeometry(1, 1.4, 6, 14),
};

type Profile = Array<[radius: number, y: number]>;
/** Silueta del chaquetón, de los bajos al cuello. Todo lo cosido encima sigue esta curva. */
const COAT: Profile = [[0.188, 0.125], [0.236, 0.132], [0.25, 0.165], [0.248, 0.215], [0.24, 0.27], [0.226, 0.33], [0.2, 0.39], [0.164, 0.438], [0.118, 0.472], [0.06, 0.49]];
/** Radio de la tela a esa altura. */
function coatAt(y: number): number {
  for (let i = 1; i < COAT.length; i++) if (y <= COAT[i][1]) {
    const [[a, p], [b, q]] = [COAT[i - 1], COAT[i]];
    return a + (b - a) * Math.max(0, (y - p) / (q - p || 1));
  }
  return 0;
}
export const spin = (profile: Profile, segments = 30, from = 0, sweep = Math.PI * 2) => new THREE.LatheGeometry(profile.map(([x, y]) => new THREE.Vector2(x, y)), segments, from, sweep);
/** Trozo de tela cosido sobre el chaquetón: entre dos alturas y dos ángulos (0 es el frente), con grosor. */
function patch(y0: number, y1: number, a0: number, a1: number, out: number): THREE.BufferGeometry {
  const steps = 5;
  const outer: Profile = Array.from({ length: steps }, (_, i) => { const y = y0 + (y1 - y0) * i / (steps - 1); return [coatAt(y) + out, y]; });
  return spin([[coatAt(y0) - 0.004, y0 - 0.002], ...outer, [coatAt(y1) - 0.004, y1 + 0.002]], Math.max(3, Math.ceil((a1 - a0) * 5)), a0, a1 - a0);
}
/** Tubo que se afina hacia la punta. */
function taperTube(path: THREE.Curve<THREE.Vector3>, segments: number, radius: number, sides: number, end: number | ((k: number) => number)) {
  const tube = new THREE.TubeGeometry(path, segments, radius, sides, false);
  const at = tube.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i <= segments; i++) {
    const c = path.getPointAt(i / segments);
    const k = typeof end === "number" ? 1 + (end - 1) * (i / segments) : end(i / segments);
    for (let j = 0; j <= sides; j++) { const n = i * (sides + 1) + j; v.fromBufferAttribute(at, n).sub(c).multiplyScalar(k).add(c); at.setXYZ(n, v.x, v.y, v.z); }
  }
  return tube;
}
/** Escudo del casco. */
const SHIELD = (() => {
  const shape = new THREE.Shape();
  shape.moveTo(-0.062, 0.052); shape.quadraticCurveTo(0, 0.082, 0.062, 0.052); shape.quadraticCurveTo(0.07, -0.02, 0, -0.07); shape.quadraticCurveTo(-0.07, -0.02, -0.062, 0.052);
  return new THREE.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.005, bevelSegments: 2, curveSegments: 8 });
})();

/** Con el traje de madera, cada color se cambia por su tono de veta. */
let grain = false;
/** Disfraz de ave: el uniforme se vuelve plumón y las botas, patas. */
let plume = false;
/** Momo malvado: pelaje en grises y uniforme en negativo, como una foto velada. */
let mono = false;
const KEEP = new Set(["#1c130f", "#ffffff", ...Object.values(SKINS.mono)]);
const [DOWN, BEAK, COMB] = ["#ffdb57", "#f28f2e", "#e4473c"];
const FEATHER: Record<string, string> = {
  "#30506a": DOWN, "#243d52": "#f6c238", "#f5d25a": "#fff1b8", "#e6edef": "#fff1b8", "#da4a2f": "#fff7dc", "#f4b63b": DOWN, "#df9a26": "#f6c238",
  "#3a2a22": BEAK, "#1d1612": "#d97722",
};
const [KNOT, SAP] = [new THREE.Color("#5a3823"), new THREE.Color("#e2bd86")];
const AMBER = "#ffc65c";
function tone(color: string | THREE.Color) {
  const name = typeof color === "string" ? color : "";
  const c = new THREE.Color(plume && name ? FEATHER[name] ?? name : color);
  if (mono) {
    const light = Math.sqrt(c.r * 0.3 + c.g * 0.59 + c.b * 0.11);
    const v = !name || KEEP.has(name) ? light : Math.min(0.92, Math.max(0.1, 1.08 - light * 1.25));
    return c.setScalar(v * v);
  }
  if (!grain || name === AMBER) return c;
  const light = Math.sqrt(c.r * 0.3 + c.g * 0.59 + c.b * 0.11);
  return KNOT.clone().lerp(SAP, light);
}

export class Kit {
  parts: THREE.BufferGeometry[] = [];
  private m = new THREE.Matrix4();
  private q = new THREE.Quaternion();
  private e = new THREE.Euler();
  private p = new THREE.Vector3();
  private s = new THREE.Vector3();

  add(
    g: THREE.BufferGeometry,
    color: string,
    pos: [number, number, number],
    scale: [number, number, number],
    rot: [number, number, number] = [0, 0, 0]
  ) {
    this.e.set(rot[0], rot[1], rot[2]);
    this.q.setFromEuler(this.e);
    this.p.set(pos[0], pos[1], pos[2]);
    this.s.set(scale[0], scale[1], scale[2]);
    this.m.compose(this.p, this.q, this.s);
    this.push(g, color, this.m);
  }

  push(g: THREE.BufferGeometry, color: string, matrix?: THREE.Matrix4) {
    const clone = copyGeometry(g);
    if (matrix) clone.applyMatrix4(matrix);
    clone.deleteAttribute("uv");
    const c = tone(color);
    const count = clone.attributes.position.count;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = c.r;
      arr[i * 3 + 1] = c.g;
      arr[i * 3 + 2] = c.b;
    }
    clone.setAttribute("color", new THREE.BufferAttribute(arr, 3));
    this.parts.push(clone.index ? clone : clone);
  }

  /** Pieza que ya trae el pelaje pintado por vértices. */
  paint(g: THREE.BufferGeometry, matrix: THREE.Matrix4) {
    g.applyMatrix4(matrix);
    const colors = g.getAttribute("color");
    const c = new THREE.Color();
    for (let i = 0; i < colors.count; i++) {
      const next = tone(c.setRGB(colors.getX(i), colors.getY(i), colors.getZ(i)));
      colors.setXYZ(i, next.r, next.g, next.b);
    }
    this.parts.push(g);
  }

  bake() {
    const indexed = this.parts.map((p) => (p.index ? p : p));
    const loose = indexed.some((p) => !p.index);
    const merged = mergeGeometries(loose ? indexed.map((p) => (p.index ? p.toNonIndexed() : p)) : indexed, false)!;
    for (const p of this.parts) p.dispose();
    this.parts = [];
    merged.computeBoundingSphere();
    return merged;
  }
}

/** Aros y dibujos sobre la botella. No tapan su color: ese dice qué fuego apaga. */
export function paintBottle({ hoops, sticker, ink, heart }: Bottle, at: [number, number, number]): THREE.BufferGeometry {
  const kit = new Kit();
  const place = new THREE.Matrix4().compose(new THREE.Vector3(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0, 0)), new THREE.Vector3(1, 1, 1));
  const put = (g: THREE.BufferGeometry, color: string, m: THREE.Matrix4) => kit.push(g, color, m.premultiply(place));
  hoops.forEach((color, i) => { const y = 0.072 + i * 0.022, r = 0.0955 - Math.max(0, y - 0.08) * 0.16; const g = new THREE.CylinderGeometry(r, r, 0.015, 24, 1, true); put(g, color, new THREE.Matrix4().makeTranslation(0, y, 0)); g.dispose(); });
  /** `u` y `v` son metros sobre la chapa; `a`, el giro alrededor de la botella. */
  const stick = (a: number, y: number, color: string, u: number, v: number, w: number, h: number, turn = 0, out = 0) => {
    const spot = a + u * 1.35 / 0.095, r = 0.0935 + out;
    put(geo.sphere, color, new THREE.Matrix4().compose(new THREE.Vector3(Math.sin(spot) * r, y + v * 1.35, -Math.cos(spot) * r), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -spot, turn, "YXZ")), new THREE.Vector3(w * 1.35, h * 1.35, 0.005)));
  };
  for (const [a, y] of [[-1.05, 0.005], [1.05, 0.005], [0, -0.085], [-2.1, -0.07], [2.1, -0.07]] as const) {
    if (sticker === "raya") stick(a, y, ink, 0, 0, 0.011, 0.05);
    else if (sticker === "lunar") { stick(a, y, ink, 0, 0, 0.022, 0.022); stick(a, y, heart, 0.03, 0.03, 0.011, 0.011); }
    else if (sticker === "huella") { stick(a, y, ink, 0, -0.008, 0.019, 0.015); for (const k of [-1, 0, 1]) stick(a, y, ink, k * 0.016, 0.016 - Math.abs(k) * 0.005, 0.007, 0.009); }
    else if (sticker === "copihue") { for (const k of [-1, 0, 1]) stick(a, y, ink, k * 0.012, -0.004, 0.011, 0.028, k * 0.35); stick(a, y, heart, 0, -0.03, 0.005, 0.009, 0, 0.003); }
    else if (sticker === "estrella") { for (const k of [0, 1, 2]) stick(a, y, ink, 0, 0, 0.007, 0.028, k * Math.PI / 3); stick(a, y, heart, 0, 0, 0.01, 0.01, 0, 0.003); }
    else if (sticker === "copo") { for (const k of [0, 1, 2]) stick(a, y, ink, 0, 0, 0.0045, 0.03, k * Math.PI / 3); for (const k of [-1, 1]) stick(a, y, heart, k * 0.022, 0.022, 0.006, 0.006); }
    else if (sticker === "hoja") { stick(a, y, ink, 0, 0, 0.014, 0.03, 0.5); stick(a, y, heart, 0, 0, 0.002, 0.026, 0.5, 0.004); }
    else for (const k of [-1, 0, 1]) stick(a, y, k ? ink : heart, k * 0.02, k ? 0 : 0.007, 0.014, 0.008);
  }
  return kit.bake();
}

// A short tapered cylinder overlaps the coat at the shoulder and the paw at
// the wrist, so the arm reads as one sleeve instead of a ball on a stick.
function addSleeve(kit: Kit, shoulder: [number, number, number], wrist: [number, number, number]) {
  const start = new THREE.Vector3(...shoulder);
  const end = new THREE.Vector3(...wrist);
  const direction = start.clone().sub(end);
  const length = direction.length();
  const rotation = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    direction.normalize()
  );
  const centre = start.clone().add(end).multiplyScalar(0.5);
  // Manga con cuerpo: capsula ancha arriba, puño con reflectante y remate.
  const sleeve = new THREE.Matrix4().compose(centre, rotation, new THREE.Vector3(0.068, length * 0.34, 0.066));
  kit.push(geo.capsule, C.jacket, sleeve);
  const ringAt = (k: number, radius: number, high: number, color: string) => kit.push(geo.cylinder, color, new THREE.Matrix4().compose(end.clone().addScaledVector(direction, k), rotation, new THREE.Vector3(radius, high, radius * 0.97)));
  ringAt(0.05, 0.071, 0.012, C.band);
  ringAt(0.064, 0.0715, 0.016, C.silver);
  ringAt(0.078, 0.071, 0.012, C.band);
  ringAt(0.016, 0.066, 0.034, C.jacketDark);
}

/** Contorno de los jugables: una opción, apagada de serie. Vale para los que ya existen y los que vengan. */
const contours = new Set<THREE.ShaderMaterial>();
let contour = false;
export function showContour(on: boolean) { contour = on; for (const m of contours) m.visible = on; }
/** Solo la silueta, fina y cálida: dentro del dibujo no traza nada. */
export function createOutline() {
  const material = new THREE.ShaderMaterial({
    vertexShader: OUTLINE_VERT,
    fragmentShader: OUTLINE_FRAG,
    uniforms: { uThick: { value: 0.008 }, uColor: { value: new THREE.Color("#8a6a56") } },
    side: THREE.BackSide,
  });
  material.visible = contour;
  contours.add(material);
  material.addEventListener("dispose", () => contours.delete(material));
  return material;
}

/** Bufanda, tela y sombrero de `suit`; los disfraces enteros no se tapan. */
const DRESSED = ["jacket", "jacketDark", "band", "scarf", "helmet", "helmetDark"] as const;
export function createRat(mobile: boolean, skin: MouseColorId = "cream", dress: Dress | null = null): RatRig {
  const suit = skin === "wood" || skin === "chick" || skin === "mono" ? null : dress?.suit ?? null;
  const usual = Object.fromEntries(DRESSED.map((k) => [k, C[k]])) as Record<(typeof DRESSED)[number], string>;
  if (suit) Object.assign(C, { jacket: suit.cloth, jacketDark: suit.dark, band: suit.trim, scarf: suit.scarf, helmet: suit.hatColor, helmetDark: suit.hatDark });
  try { return buildRat(mobile, skin, suit?.hat ?? "casco", dress?.bottle ?? null); } finally { Object.assign(C, usual); }
}
function buildRat(mobile: boolean, skin: MouseColorId, hat: Hat, bottle: Bottle | null): RatRig {
  const P = { ...SKINS[skin] };
  grain = skin === "wood";
  plume = skin === "chick";
  mono = skin === "mono";
  const plain = mono;
  // El degú conserva orejas redondas y cola con pincel; los demás son vizcachas.
  const degu = skin === "degu";
  const disposables: Array<{ dispose: () => void }> = [];
  const toon = new THREE.MeshToonMaterial({ vertexColors: true });
  const outline = createOutline();
  if (mono) outline.uniforms.uColor.value.set("#0d0d0d");
  disposables.push(toon, outline);

  const mesh = (geometry: THREE.BufferGeometry, withOutline: boolean) => {
    disposables.push(geometry);
    const m = new THREE.Mesh(geometry, toon);
    m.castShadow = !mobile;
    if (!withOutline) return m;
    const group = new THREE.Group();
    group.add(m);
    const o = new THREE.Mesh(geometry, outline);
    group.add(o);
    return group;
  };

  const root = new THREE.Group();

  // --- ground: soft shadow + subtle selection ring
  const blobGeo = new THREE.CircleGeometry(0.4, 24);
  const blobMat = new THREE.MeshBasicMaterial({ color: "#2b1a10", transparent: true, opacity: 0.24, depthWrite: false });
  blobMat.depthTest = true;
  const blob = new THREE.Mesh(blobGeo, blobMat);
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = 0.032;
  root.add(blob);
  const markerGeo = new THREE.RingGeometry(0.44, 0.52, 36);
  const markerMat = new THREE.MeshBasicMaterial({
    color: "#fff1cf",
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const marker = new THREE.Mesh(markerGeo, markerMat);
  marker.renderOrder = 3;
  marker.rotation.x = -Math.PI / 2;
  marker.position.y = 0.038;
  root.add(marker);
  disposables.push(blobGeo, blobMat, markerGeo, markerMat);

  // --- feet / boots (animated, attached to root so they stay planted)
  const bootKit = new Kit();
  // Bota de goma: caña, puntera redonda, suela gruesa y ribete.
  const shaft = spin([[0, 0.13], [0.058, 0.13], [0.066, 0.12], [0.062, 0.08], [0.064, 0.03], [0, 0.03]], 18);
  bootKit.push(shaft, C.boot);
  shaft.dispose();
  bootKit.add(geo.sphere, C.boot, [0, 0.052, 0.052], [0.074, 0.05, 0.088]);
  bootKit.add(geo.sphere, C.boot, [0, 0.05, -0.012], [0.066, 0.048, 0.062]);
  bootKit.add(geo.sphere, C.sole, [0, 0.018, 0.046], [0.08, 0.022, 0.1]);
  bootKit.add(geo.sphere, C.sole, [0, 0.018, -0.02], [0.07, 0.022, 0.066]);
  bootKit.add(geo.torus, C.band, [0, 0.122, 0], [0.062, 0.062, 0.09], [Math.PI / 2, 0, 0]);
  const bootGeo = bootKit.bake();
  disposables.push(bootGeo);
  const footL = new THREE.Mesh(bootGeo, toon);
  const footR = new THREE.Mesh(bootGeo, toon);
  footL.position.set(-0.1, 0, 0.02);
  footR.position.set(0.1, 0, 0.02);
  footL.castShadow = footR.castShadow = !mobile;
  root.add(footL, footR);

  // --- body
  const body = new THREE.Group();
  root.add(body);
  const bodyKit = new Kit();
  const sew = (g: THREE.BufferGeometry, color: string) => { bodyKit.push(g, color); g.dispose(); };
  // Pantalón y chaquetón de intervención, de una sola curva.
  for (const sx of [-1, 1]) bodyKit.add(geo.capsule, C.jacketDark, [sx * 0.095, 0.125, 0], [0.078, 0.034, 0.08]);
  sew(spin(COAT, 32), C.jacket);
  sew(patch(0.13, 0.158, 0, Math.PI * 2, 0.006), C.jacketDark);
  // Reflectantes: plata entre dos amarillas, en la cintura y en el pecho.
  for (const y of [0.196, 0.352]) {
    sew(patch(y, y + 0.012, 0, Math.PI * 2, 0.007), C.band);
    sew(patch(y + 0.012, y + 0.03, 0, Math.PI * 2, 0.008), C.silver);
    sew(patch(y + 0.03, y + 0.042, 0, Math.PI * 2, 0.007), C.band);
  }
  if (!plume) {
    // Tapeta con broches de latón, bolsillos con solapa y placa.
    sew(patch(0.135, 0.455, -0.13, 0.13, 0.012), C.jacketDark);
    for (const y of [0.175, 0.268, 0.325]) {
      bodyKit.add(geo.sphere, C.brass, [-0.022, y, coatAt(y) + 0.013], [0.013, 0.013, 0.008]);
      bodyKit.add(geo.box, C.brass, [0.012, y, coatAt(y) + 0.013], [0.036, 0.012, 0.008]);
    }
    for (const sx of [-1, 1]) {
      const [a0, a1] = sx > 0 ? [0.42, 0.86] : [-0.86, -0.42];
      sew(patch(0.25, 0.318, a0, a1, 0.011), C.jacketDark);
      sew(patch(0.302, 0.326, a0 - 0.03, a1 + 0.03, 0.016), C.jacket);
    }
    bodyKit.add(geo.cylinder, C.emblem, [0.098, 0.41, 0.142], [0.024, 0.01, 0.024], [Math.PI / 2 - 0.55, 0, -0.5]);
  }
  // Hombros, cuello alto abierto y pañuelo con dos puntas.
  for (const sx of [-1, 1]) bodyKit.add(geo.sphere, C.jacket, [sx * 0.178, 0.402, 0.012], [0.072, 0.062, 0.074]);
  sew(spin([[0.112, 0.45], [0.148, 0.452], [0.166, 0.5], [0.17, 0.532], [0.158, 0.538], [0.148, 0.52], [0.112, 0.47]], 26, 0.62, Math.PI * 2 - 1.24), C.jacketDark);
  bodyKit.add(geo.torus, C.scarf, [0, 0.492, 0.012], [0.128, 0.122, 0.34], [Math.PI / 2, 0, 0]);
  bodyKit.add(geo.sphere, C.scarf, [0.035, 0.47, 0.148], [0.034, 0.03, 0.026]);
  bodyKit.add(geo.capsule, C.scarf, [0.066, 0.43, 0.158], [0.024, 0.022, 0.009], [-0.42, 0, 0.42]);
  bodyKit.add(geo.capsule, C.scarf, [0.02, 0.424, 0.17], [0.021, 0.021, 0.009], [-0.42, 0, -0.15]);
  // Extintor aparte del cuerpo: se puede dejar en el suelo.
  const gearKit = new Kit();
  // Botella de hombros redondos, con base, válvula, palanca y manómetro.
  const lay = (g: THREE.BufferGeometry, color: string) => { gearKit.push(g, color, new THREE.Matrix4().compose(new THREE.Vector3(0, 0.34, -0.268), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.1, 0, 0)), new THREE.Vector3(1, 1, 1))); g.dispose(); };
  lay(spin([[0, -0.15], [0.076, -0.15], [0.09, -0.136], [0.092, -0.08], [0.092, 0.08], [0.086, 0.12], [0.064, 0.152], [0.032, 0.17], [0, 0.172]], 24), C.tank);
  lay(spin([[0, -0.166], [0.08, -0.166], [0.086, -0.158], [0.084, -0.142], [0, -0.142]], 22), C.hose);
  lay(spin([[0.03, 0.166], [0.036, 0.172], [0.034, 0.2], [0.022, 0.212], [0, 0.212]], 16), C.tankCap);
  gearKit.add(geo.box, C.hose, [0, 0.572, -0.292], [0.026, 0.014, 0.105], [0.32, 0, 0]);
  gearKit.add(geo.box, C.tankCap, [0, 0.55, -0.292], [0.022, 0.012, 0.09], [0.02, 0, 0]);
  gearKit.add(geo.cylinder, C.silver, [0.036, 0.535, -0.262], [0.02, 0.014, 0.02], [0, 0, Math.PI / 2]);
  gearKit.add(geo.cylinder, "#57a55f", [0.045, 0.535, -0.262], [0.012, 0.004, 0.012], [0, 0, Math.PI / 2]);
  // Arnés que rodea los hombros y se abrocha delante.
  for (const sx of [-1, 1]) {
    const strap = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.1, 0.2, -0.235], [0.118, 0.34, -0.205], [0.122, 0.452, -0.1], [0.12, 0.462, 0.03], [0.118, 0.408, 0.158], [0.122, 0.32, 0.2], [0.13, 0.24, 0.21]].map(([x, y, z]) => new THREE.Vector3(sx * x, y, z))), 18, 0.0155, 6, false);
    gearKit.push(strap, C.hose);
    strap.dispose();
    gearKit.add(geo.box, C.silver, [sx * 0.12, 0.36, 0.2], [0.04, 0.028, 0.012], [-0.35, sx * 0.55, 0]);
  }
  // hose from the tank to the nozzle hand
  const hosePath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.03, 0.535, -0.29),
    new THREE.Vector3(0.15, 0.6, -0.19),
    new THREE.Vector3(0.27, 0.48, -0.02),
    new THREE.Vector3(0.27, 0.34, 0.1),
  ]);
  const hoseGeo = new THREE.TubeGeometry(hosePath, 14, 0.022, 6, false);
  gearKit.push(hoseGeo, C.hose);
  hoseGeo.dispose();
  if (grain) {
    // Anillos del tronco en la barriga y la veta encendida del rayo.
    for (const r of [0.034, 0.066, 0.098]) bodyKit.add(geo.torus, C.boot, [0, 0.275, 0.262 - r * r * 2.6], [r, r * 1.15, 0.04]);
    for (const [x, y, a] of [[0.13, 0.42, 0.5], [0.155, 0.34, -0.5], [0.14, 0.26, 0.4]]) bodyKit.add(geo.box, AMBER, [x, y, 0.2], [0.014, 0.1, 0.02], [0, 0.65, a]);
  }
  if (plume) {
    // Alitas por fuera, pechera de plumas y cola en abanico.
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) bodyKit.add(geo.sphere, i % 2 ? "#f6c238" : DOWN, [sx * (0.225 + i * 0.012), 0.33 - i * 0.06, -0.05 - i * 0.035], [0.035, 0.085, 0.09 - i * 0.012], [0.5, 0, sx * 0.3]);
    for (const sx of [-1, 0, 1]) bodyKit.add(geo.sphere, sx ? "#f6c238" : DOWN, [sx * 0.085, 0.2 + (sx ? 0 : 0.035), -0.285], [0.045, 0.1, 0.045], [-0.75, 0, -sx * 0.45]);
  }
  const bodyMesh = mesh(bodyKit.bake(), true);
  const gearMesh = mesh(gearKit.bake(), true);
  const gear = new THREE.Group();
  gear.add(gearMesh);
  body.add(bodyMesh, gear);
  // Banda de clase intercambiable sobre el depósito (colores reales por tipo).
  const bandKit = new Kit();
  bandKit.add(geo.cylinder, EXTINGUISHER_VISUALS.ABC.band, [0, 0.345, -0.268], [0.0945, 0.12, 0.0945], [0.1, 0, 0]);
  if (bottle) gear.add(mesh(paintBottle(bottle, [0, 0.34, -0.268]), false));
  const tankBand = new THREE.Mesh(bandKit.bake(), toon);
  gear.add(tankBand);
  // Manchas redondas (agujeros de queso) que solo se ven con el extintor Tipo X.
  const xSpots = new THREE.Group();
  xSpots.position.set(0, 0.34, -0.268);
  xSpots.rotation.x = 0.1;
  xSpots.visible = false;
  const spotKit = new Kit();
  const spotAngles = [-0.9, -0.45, 0, 0.45, 0.9, 1.35, 1.8, 2.4];
  const spotRows: Array<[number, number[]]> = [
    [-0.09, [0, 1, 3, 5, 7]],
    [-0.02, [2, 4, 6]],
    [0.05, [0, 2, 4, 6]],
    [0.12, [1, 3, 5, 7]],
  ];
  for (const [sy, idxs] of spotRows) {
    for (const i of idxs) {
      const a = spotAngles[i % spotAngles.length];
      const r = 0.088;
      spotKit.add(
        geo.sphere,
        "#c98a18",
        [Math.sin(a) * r, sy, Math.cos(a) * r],
        [0.026, 0.026, 0.012],
        [0, a, 0]
      );
    }
  }
  const xSpotsGeo = spotKit.bake();
  disposables.push(xSpotsGeo);
  xSpots.add(new THREE.Mesh(xSpotsGeo, toon));
  gear.add(xSpots);
  // Small type label on the front face of the tank
  const labelY = 0.345;
  const labelText = "ABC"; // initial label on the front face of the tank
  const canvas = document.createElement("canvas");
  canvas.width = 48;
  canvas.height = 24;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#2b2119";
  ctx.fillRect(0, 0, 48, 24);
  ctx.fillStyle = EXTINGUISHER_VISUALS.ABC.body;
  ctx.font = "bold 18px 'Trebuchet MS', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(labelText, 24, 12);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.055), mat);
  label.position.set(0, labelY, -0.364);
  label.rotation.set(-0.1, Math.PI, 0);
  gear.add(label);
  disposables.push(texture, mat);
  const labelGeo = label.geometry;
  disposables.push(labelGeo);
  let labelCanvas = canvas; let labelCtx = ctx; let labelTexture = texture; let labelMat = mat; let tankLabel = label;

  // --- tail (animated)
  const tail = new THREE.Group();
  tail.position.set(0, 0.17, -0.2);
  body.add(tail);
  const tailKit = new Kit();
  const tailPath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.07, -0.08, -0.14),
    new THREE.Vector3(0.02, -0.06, -0.3),
    new THREE.Vector3(-0.12, 0.04, -0.38),
    new THREE.Vector3(-0.2, 0.17, -0.33),
    new THREE.Vector3(-0.17, 0.26, -0.24),
  ]);
  const tailGeo = taperTube(tailPath, 26, degu ? 0.026 : 0.05, 12, degu ? 0.5 : (k) => 0.62 + Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.62);
  {
    // Lomo de la cola oscuro, vientre claro y punta teñida, sin cortes.
    tailGeo.deleteAttribute("uv");
    const n = tailGeo.attributes.normal;
    const color = new Float32Array(n.count * 3);
    const [fur, dark, c] = [new THREE.Color(P.fur), new THREE.Color(P.mark), new THREE.Color()];
    for (let i = 0; i < n.count; i++) {
      const k = Math.floor(i / 13) / 26;
      const up = n.getY(i) * (1 - k * 0.6) - n.getZ(i) * k * 0.9;
      c.copy(fur).lerp(dark, degu ? THREE.MathUtils.smoothstep(k, 0.7, 0.85) : Math.max(THREE.MathUtils.smoothstep(up, 0.1, 0.75), THREE.MathUtils.smoothstep(k, 0.72, 0.9)));
      color.set([c.r, c.g, c.b], i * 3);
    }
    tailGeo.setAttribute("color", new THREE.BufferAttribute(color, 3));
    tailKit.paint(tailGeo, new THREE.Matrix4());
  }
  if (degu) for (const k of [0.8, 0.88, 0.96, 1]) { const c = tailPath.getPointAt(k); tailKit.add(geo.sphere, P.mark, [c.x, c.y, c.z], [0.03 - (k - 0.8) * 0.04, 0.036, 0.03]); }
  else {
    // Cola tupida: pelos sueltos a lo largo de la cresta y pincel en la punta.
    for (let i = 0; i < 9; i++) {
      const k = 0.2 + i * 0.085, c = tailPath.getPointAt(k), way = tailPath.getTangentAt(k);
      const out = new THREE.Vector3(0, 1 - k * 0.6, -k * 0.9).normalize();
      const lean = way.clone().multiplyScalar(0.8).add(out).normalize();
      const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), lean));
      const r = 0.05 * (0.62 + Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.62);
      tailKit.add(geo.sphere, P.mark, [c.x + out.x * r * 0.8 + lean.x * 0.01, c.y + out.y * r * 0.8 + lean.y * 0.01, c.z + out.z * r * 0.8 + lean.z * 0.01], [0.013, 0.034, 0.013], [e.x, e.y, e.z]);
    }
    const tip = tailPath.getPointAt(1);
    tailKit.add(geo.capsule, P.mark, [tip.x + 0.012, tip.y + 0.02, tip.z + 0.02], [0.03, 0.026, 0.03], [0.5, 0, -0.3]);
  }
  const tailSkin = tailKit.bake();
  const { mesh: tailMesh, bones } = boneTail(tailSkin, toon, tailPath);
  tailMesh.castShadow = !mobile;
  disposables.push(tailSkin, tailMesh.skeleton);
  tail.add(tailMesh);

  // --- right arm and original nozzle, animated together at the shoulder
  const arm = new THREE.Group();
  arm.position.set(0.215, 0.42, 0.03);
  body.add(arm);
  const armKit = new Kit();
  addSleeve(armKit, [0, 0, -0.01], [0.04, -0.1, 0.17]);
  const paw = (kit: Kit, [x, y, z]: [number, number, number], side: number) => {
    kit.add(geo.sphere, P.fur, [x, y, z], [0.052, 0.046, 0.054]);
    for (const i of [-1, 0, 1]) kit.add(geo.sphere, P.fur, [x + i * 0.026, y - 0.012, z + 0.036], [0.019, 0.02, 0.024]);
    kit.add(geo.sphere, P.fur, [x - side * 0.044, y + 0.012, z + 0.012], [0.019, 0.018, 0.026]);
  };
  paw(armKit, [0.04, -0.1, 0.17], 1);
  const nozzleKit = new Kit();
  nozzleKit.add(geo.cylinder, C.nozzle, [0.04, -0.09, 0.26], [0.026, 0.17, 0.026], [Math.PI / 2, 0, 0]);
  nozzleKit.add(geo.cylinder, C.brass, [0.04, -0.09, 0.35], [0.036, 0.04, 0.036], [Math.PI / 2, 0, 0]);
  const nozzle = mesh(nozzleKit.bake(), true);
  const paws = [new THREE.Vector3(0.04, -0.1, 0.17), new THREE.Vector3(-0.055, -0.18, 0.058)] as const;
  arm.add(mesh(stretchy(armKit.bake(), paws[0]), true), nozzle);
  const nozzleTip = new THREE.Object3D();
  nozzleTip.position.set(0.04, -0.09, 0.38);
  arm.add(nozzleTip);

  // --- left arm: free, swings against the left foot
  const armL = new THREE.Group();
  armL.position.set(-0.2, 0.42, 0.02);
  body.add(armL);
  const armLKit = new Kit();
  addSleeve(armLKit, [0, 0, 0], [-0.05, -0.16, 0.05]);
  paw(armLKit, [-0.055, -0.18, 0.058], -1);
  const hand = new THREE.Object3D();
  hand.position.set(-0.055, -0.18, 0.058);
  hand.userData.held = true;
  armL.add(mesh(stretchy(armLKit.bake(), paws[1]), true), hand);
  const back = new THREE.Object3D();
  back.position.set(0, 0.36, -0.3);
  body.add(back);

  // --- head
  const head = new THREE.Group();
  head.position.set(0, 0.67, 0.03);
  body.add(head);
  const headKit = new Kit();
  const kin = degu ? "mouse" as const : "vizcacha" as const;
  const size = 1.07;
  headKit.paint(carvedHead({ ...BASE_LOOK, species: kin, fur: P.fur, light: P.furLight, mark: P.mark }), new THREE.Matrix4().compose(new THREE.Vector3(0, -0.665 * size, 0), new THREE.Quaternion(), new THREE.Vector3(size, size, size)));
  /** Punto de la cara: en altura desde el centro de la cabeza. */
  const face = (x: number, y: number, lift = 0): [number, number, number] => [x, y, carvedDepth(kin, x / size, y / size + 0.665) * size + lift];
  const lips = new THREE.Object3D();
  lips.position.set(...face(0, -0.092));
  head.add(lips);
  // Mechones de la quijada.
  for (const sx of [-1, 1]) for (const [x, y, z, len, fall] of [[0.226, -0.088, 0.02, 0.085, 2.2], [0.232, -0.045, -0.005, 0.075, 1.8], [0.2, -0.125, 0.03, 0.075, 2.6]]) headKit.add(geo.tuft, P.fur, [sx * x, y, z], [0.05, len, 0.03], [0.12, 0, -sx * fall]);
  const fineKit = new Kit(); // sin contorno: nariz, boca, dientes, bigotes y rubor
  const snoutY = degu ? -0.046 : -0.04;
  fineKit.add(geo.sphere, P.nose, face(0, snoutY, -0.002), [0.026, 0.018, 0.016]);
  fineKit.add(geo.sphere, P.nose, face(0, snoutY - 0.014, -0.002), [0.01, 0.014, 0.011]);
  fineKit.add(geo.sphere, C.white, face(0.008, snoutY + 0.008, 0.012), [0.006, 0.004, 0.003]);
  for (const sx of [-1, 1]) {
    fineKit.add(geo.arc, C.eye, face(sx * 0.023, -0.086, 0), [0.023, 0.015, 0.03], [0.1, sx * 0.3, Math.PI]);
    fineKit.add(geo.sphere, C.white, face(sx * 0.0115, -0.107, -0.004), [0.0115, 0.017, 0.008], [-0.1, 0, 0]);
    fineKit.add(geo.sphere, P.cheek, face(sx * 0.168, -0.062, -0.004), [0.036, 0.022, 0.008], [0, sx * 0.72, 0]);
    // Bigotes larguísimos, finos para que de lejos no rayen la cara.
    for (let i = 0; i < 3; i++) {
      const fall = 0.3 - i * 0.26, len = 0.16;
      const [x, y, z] = face(sx * 0.076, -0.044 - i * 0.012);
      fineKit.add(geo.box, mono ? "#3a3a3a" : "#fff4e2", [x + sx * Math.cos(fall) * len * 0.47, y + Math.sin(fall) * len * 0.5, z - len * 0.12], [len, 0.0022, 0.0022], [0, sx * 0.26, sx * fall]);
      fineKit.add(geo.sphere, "#8d7463", face(sx * 0.068, -0.044 - i * 0.012, 0.001), [0.004, 0.004, 0.003]);
    }
  }
  if (!mono) for (const sx of [-1, 1]) fineKit.add(geo.capsule, P.mark, face(sx * 0.106, 0.068, 0), [0.006, 0.013, 0.006], [0, sx * 0.4, Math.PI / 2 - sx * 0.16]);
  // Cejas de malas ideas.
  if (mono) for (const sx of [-1, 1]) fineKit.add(geo.box, C.eye, face(sx * 0.1, 0.05, 0.004), [0.082, 0.02, 0.016], [0, sx * 0.4, sx * 0.42]);
  // helmet
  const place = (g: THREE.BufferGeometry, color: string, y: number, z: number, tilt = -0.06) => { headKit.push(g, color, new THREE.Matrix4().compose(new THREE.Vector3(0, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(tilt, 0, 0)), new THREE.Vector3(1, 1, 1.05))); g.dispose(); };
  // Casco de cuero moldeado: cúpula, banda, ala que baja por detrás y cinco nervios.
  place(spin([[0.268, 0], [0.27, 0.04], [0.256, 0.105], [0.218, 0.166], [0.152, 0.212], [0.076, 0.234], [0, 0.24]], 32), C.helmet, 0.075, -0.02);
  if (hat !== "casco") {
    if (hat === "paja") {
      place(spin([[0.24, 0], [0.43, -0.012], [0.435, 0.004], [0.24, 0.022]], 34), C.helmet, 0.09, -0.03, -0.1);
      place(spin([[0.268, 0.01], [0.276, 0.012], [0.272, 0.06], [0.262, 0.062]], 32), C.helmetDark, 0.075, -0.02);
    } else if (hat === "gorro") {
      headKit.add(geo.torus, C.helmetDark, [0, 0.128, -0.02], [0.258, 0.258, 0.42], [Math.PI / 2 - 0.06, 0, 0]);
      headKit.add(geo.sphere, C.helmetDark, [0, 0.335, -0.035], [0.066, 0.066, 0.066]);
    } else if (hat === "jockey") {
      headKit.add(geo.sphere, C.helmetDark, [0, 0.1, 0.27], [0.17, 0.02, 0.15], [0.16, 0, 0]);
      headKit.add(geo.sphere, C.helmetDark, [0, 0.317, -0.03], [0.028, 0.016, 0.028]);
    } else if (hat === "boina") {
      headKit.add(geo.sphere, C.helmet, [0.05, 0.25, -0.03], [0.3, 0.09, 0.28], [0.06, 0, -0.16]);
      place(spin([[0.268, 0], [0.276, 0.004], [0.276, 0.03], [0.266, 0.032]], 32), C.helmetDark, 0.075, -0.02);
      headKit.add(geo.sphere, C.helmetDark, [0.065, 0.345, -0.03], [0.02, 0.034, 0.02]);
    } else {
      place(spin([[0.24, 0], [0.36, 0.004], [0.36, 0.022], [0.24, 0.024]], 34), C.helmet, 0.09, -0.03, -0.08);
      place(spin([[0.2, 0.08], [0.214, 0.44], [0.2, 0.452], [0, 0.456]], 32), C.helmet, 0.09, -0.03, -0.08);
      place(spin([[0.212, 0.13], [0.22, 0.132], [0.222, 0.19], [0.212, 0.192]], 32), C.helmetDark, 0.09, -0.03, -0.08);
    }
  } else if (!plume) {
    place(spin([[0.266, 0.004], [0.276, 0.006], [0.276, 0.034], [0.268, 0.038]], 32), C.shield, 0.075, -0.02);
    place(spin([[0.24, -0.012], [0.298, -0.018], [0.334, -0.034], [0.343, -0.024], [0.334, -0.01], [0.3, 0.006], [0.24, 0.014]], 34), C.helmetDark, 0.075, -0.052, -0.13);
    headKit.add(geo.arc, C.helmetDark, [0, 0.112, -0.022], [0.259, 0.212, 0.32], [0, Math.PI / 2, 0]);
    for (const sx of [-1, 1]) for (const a of [0.42, 0.84]) headKit.add(geo.arc, C.helmetDark, [0, 0.112, -0.022], [0.257, 0.203, 0.13], [0, Math.PI / 2 + sx * a, 0]);
  }
  if (plume) {
    // Capucha de pollo: pico de visera, ojos y cresta.
    headKit.add(geo.sphere, BEAK, [0, 0.125, 0.268], [0.075, 0.026, 0.085], [0.25, 0, 0]);
    headKit.add(geo.sphere, "#d97722", [0, 0.1, 0.256], [0.055, 0.02, 0.06], [0.3, 0, 0]);
    for (const sx of [-1, 1]) { headKit.add(geo.sphere, C.eye, [sx * 0.105, 0.205, 0.182], [0.03, 0.038, 0.02], [-0.5, sx * 0.4, 0]); headKit.add(geo.sphere, C.white, [sx * 0.1 + 0.008, 0.222, 0.196], [0.01, 0.011, 0.008]); }
    for (const [z, y, r] of [[0.1, 0.315, 0.045], [0.02, 0.345, 0.058], [-0.07, 0.325, 0.048]]) headKit.add(geo.sphere, COMB, [0, y, z], [0.026, r, r]);
  } else if (hat === "casco") {
    headKit.add(SHIELD, C.shield, [0, 0.176, 0.232], [1.08, 1.08, 1], [-0.42, 0, 0]);
    // Llama dorada del escudo.
    headKit.add(geo.sphere, C.emblem, [0, 0.166, 0.256], [0.026, 0.026, 0.008], [-0.42, 0, 0]);
    headKit.add(geo.sphere, C.emblem, [0.004, 0.192, 0.244], [0.013, 0.028, 0.007], [-0.42, 0, -0.16]);
  }
  head.add(mesh(headKit.bake(), true), mesh(fineKit.bake(), false));

  // eyes (blink + shock)
  const eyes = new THREE.Group();
  const eyeZ = face(0.106, 0.004)[2];
  eyes.position.set(0, 0.004, eyeZ);
  head.add(eyes);
  const eyeKit = new Kit();
  for (const sx of [-1, 1]) {
    eyeKit.add(geo.sphere, C.eye, [sx * 0.106, 0, -0.001], [0.036, 0.049, 0.018], [0, sx * 0.42, 0]);
    eyeKit.add(geo.sphere, C.white, [sx * 0.106 + 0.011, 0.018, 0.016], [0.0125, 0.0145, 0.005]);
    eyeKit.add(geo.sphere, C.white, [sx * 0.106 - 0.009, -0.018, 0.015], [0.005, 0.0055, 0.004]);
  }
  eyes.add(mesh(eyeKit.bake(), false));
  const painted = new Face({ eye: { x: 0.108, y: 0.004, z: eyeZ + 0.022, turn: 0.42, size: 0.052 }, mouth: { y: -0.1, z: face(0, -0.1)[2] + 0.016, size: 0.042, tilt: 0.2, drawn: true } });
  head.add(painted.mesh);

  // ears
  const earKit = new Kit();
  if (degu) {
    // Oreja en cuenco: borde grueso y fondo rosado hundido.
    earKit.add(geo.sphere, P.fur, [0, 0.074, -0.008], [0.125, 0.125, 0.032]);
    earKit.add(geo.torus, P.fur, [0, 0.074, 0.01], [0.107, 0.107, 0.13]);
    earKit.add(geo.sphere, P.pink, [0, 0.07, 0.012], [0.094, 0.094, 0.016]);
  } else {
    // Orejas de vizcacha: largas, de punta redonda y ribete oscuro.
    earKit.add(geo.capsule, P.fur, [0, 0.13, -0.004], [0.062, 0.096, 0.026]);
    earKit.add(geo.sphere, P.mark, [0, 0.262, -0.006], [0.046, 0.044, 0.025]);
    earKit.add(geo.capsule, P.pink, [0, 0.124, 0.014], [0.039, 0.074, 0.015]);
    for (const i of [-1, 0, 1]) earKit.add(geo.sphere, P.furLight, [i * 0.018, 0.04, 0.024], [0.009, 0.036, 0.007], [0, 0, -i * 0.25]);
  }
  const earGeo = earKit.bake();
  const earL = new THREE.Group();
  const earR = new THREE.Group();
  earL.position.set(-0.2, 0.1, -0.02);
  earR.position.set(0.2, 0.1, -0.02);
  earL.rotation.set(0, 0.45, 0.55);
  earR.rotation.set(0, -0.45, -0.55);
  earL.add(mesh(earGeo, true));
  const earRMesh = new THREE.Mesh(earGeo, toon);
  const earROutline = new THREE.Mesh(earGeo, outline);
  earR.add(earRMesh, earROutline);
  head.add(earL, earR);

  root.scale.setScalar(1.28);
  grain = plume = mono = false;
  let currentTankColor = C.tank;
  const setExtinguisher = (type: ExtinguisherType) => {
    const visual = EXTINGUISHER_VISUALS[type];
    const from = new THREE.Color(currentTankColor);
    const to = new THREE.Color(visual.body);
    const recolor = (obj: THREE.Object3D) => obj.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const colors = o.geometry.getAttribute("color") as THREE.BufferAttribute | undefined;
      if (!colors) return;
      for (let i = 0; i < colors.count; i++) {
        if (Math.abs(colors.getX(i) - from.r) < 0.02 && Math.abs(colors.getY(i) - from.g) < 0.02 && Math.abs(colors.getZ(i) - from.b) < 0.02) {
          colors.setXYZ(i, to.r, to.g, to.b);
        }
      }
      colors.needsUpdate = true;
    });
    // En blanco y negro solo la banda dice qué extintor lleva.
    if (!plain) recolor(gearMesh);
    currentTankColor = visual.body;
    xSpots.visible = type === "X";
    const bandColors = tankBand.geometry.getAttribute("color") as THREE.BufferAttribute;
    const bc = new THREE.Color(visual.band);
    for (let i = 0; i < bandColors.count; i++) bandColors.setXYZ(i, bc.r, bc.g, bc.b);
    bandColors.needsUpdate = true;
    // Reuse the single label canvas/texture (no leak, correct type text)
    labelCtx.fillStyle = "#2b2119";
    labelCtx.fillRect(0, 0, 48, 24);
    labelCtx.fillStyle = visual.body;
    labelCtx.font = "bold 18px 'Trebuchet MS', sans-serif";
    labelCtx.textAlign = "center";
    labelCtx.textBaseline = "middle";
    labelCtx.fillText(type, 24, 12);
    labelTexture.needsUpdate = true;
    void labelCanvas; void labelMat; void tankLabel;
  };

  return {
    root,
    setExtinguisher,
    body,
    head,
    eyes,
    earL,
    earR,
    tail,
    bones,
    footL,
    footR,
    arm,
    armL,
    nozzleTip,
    lips,
    paws,
    hand,
    back,
    gear: (on) => { gear.visible = nozzle.visible = on; },
    marker,
    gait: 0,
    face: painted, weight: new Weight(), poise: new Poise(),
    armPose: { x: 0.14, y: 0, z: 0, lift: 0.42, left: -0.1, leftOut: 0 },
    walkPhase: 0,
    blinkTimer: 2,
    blinkLeft: 0,
    dispose: () => {
      painted.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

export function animateRat(rig: RatRig, pose: RatPose, t: number, dt: number) {
  // El paso entra y sale con suavidad: nunca arranca ni frena de golpe.
  rig.gait += (Math.min(1, pose.speed) - rig.gait) * Math.min(1, dt * 11);
  const w = rig.gait < 0.004 ? 0 : rig.gait;
  if (w > 0.02) rig.walkPhase += dt * (6.5 + 7.5 * w);
  const ph = rig.walkPhase;
  const sw = Math.sin(ph);
  const cw = Math.cos(ph);
  // Más alto cuando un pie pasa junto al otro; más bajo al apoyar los dos.
  const bounce = cw * cw;
  const doubleStep = Math.cos(ph * 2);
  const cheerHop = pose.cheer ? Math.abs(Math.sin(t * 9)) * 0.22 : 0;
  const breathe = 1 + Math.sin(t * 2.6) * 0.022 * (1 - w);
  const squash = 1 + Math.cos(ph * 2 - 0.5) * 0.04 * w;

  // Reset everything the switchAnim overlay (engine.ts) may add on top of.
  rig.body.position.set(0, 0, 0);
  rig.body.rotation.set(0, 0, 0);
  rig.arm.position.y = 0.42;
  rig.arm.rotation.set(0, 0, 0);
  rig.head.position.y = 0.67;

  // Torso: leans into the run, twists opposite to the feet and bounces
  // twice per stride. The twist is what makes the hose feel carried.
  const torsoTwist = -sw * 0.11 * w;
  rig.body.rotation.y = torsoTwist;
  rig.body.rotation.z = -cw * 0.06 * w + (pose.cheer ? Math.sin(t * 9) * 0.06 : 0);
  rig.body.rotation.x = w * 0.15 + (pose.spraying ? 0.05 : 0) + doubleStep * 0.025 * w;
  rig.body.position.set(
    pose.heat ? Math.sin(t * 70) * 0.018 : cw * 0.012 * w,
    bounce * 0.06 * w + cheerHop,
    pose.spraying ? -0.03 : 0
  );
  const sy = breathe * squash;
  rig.body.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy));

  // Pies: apoyados retroceden con el suelo; en el aire avanzan, suben y
  // doblan la punta. `cos` es la velocidad del pie, por eso marca cuándo sube.
  const step = (foot: THREE.Object3D, side: number, s: number, c: number) => {
    const air = Math.max(0, c);
    foot.position.set(
      side * (0.1 - air * 0.012 * w),
      air * air * 0.105 * w + cheerHop * 0.6,
      0.02 + s * 0.16 * w,
    );
    // Talón arriba al despegar, punta arriba al aterrizar.
    foot.rotation.x = (air * 0.5 * -s - (1 - air) * 0.12 * s + air * 0.18) * w + cheerHop * 1.2;
    foot.rotation.y = side * 0.1;
    foot.rotation.z = 0;
  };
  step(rig.footL, -1, sw, cw);
  step(rig.footR, 1, -sw, -cw);

  // Head: counters the torso twist so the face keeps looking ahead, nods
  // with each step and wanders while idle.
  const idleLook = Math.sin(t * 0.9) * 0.26 * (1 - w);
  rig.head.position.y = 0.67 + Math.abs(Math.sin(ph * 2 + 0.5)) * 0.012 * w;
  rig.head.rotation.y = pose.spraying
    ? Math.sin(t * 24) * 0.03
    : idleLook - torsoTwist * 0.8;
  rig.head.rotation.z = cw * 0.045 * w + (pose.cheer ? Math.sin(t * 9) * 0.12 : 0);
  rig.head.rotation.x = -0.28 + Math.sin(ph * 2 + 0.4) * 0.045 * w + (pose.heat ? -0.12 : pose.spraying ? 0.1 : 0);

  // blink
  rig.blinkTimer -= dt;
  if (rig.blinkTimer <= 0) {
    rig.blinkLeft = 0.13;
    rig.blinkTimer = 1.8 + Math.random() * 3.2;
  }
  if (rig.blinkLeft > 0) rig.blinkLeft -= dt;
  const shock = pose.heat || pose.blocked;
  const targetY = pose.asleep ? 0.08 : rig.blinkLeft > 0 ? 0.12 : shock ? 1.28 : pose.cheer ? 0.55 : 1;
  rig.eyes.scale.y += (targetY - rig.eyes.scale.y) * Math.min(1, dt * 30);
  rig.eyes.scale.x = shock ? 1.15 : 1;
  // Solo cuando toca: en calma mandan los ojos de siempre.
  const mien = pose.asleep ? null : pose.heat || pose.blocked ? LOOKS.hot : pose.cheer ? LOOKS.cheer : pose.eating || pose.dancing ? LOOKS.joy : null;
  rig.eyes.visible = !rig.face.show(mien?.eye ?? null, pose.eating ? null : mien?.mouth ?? null).eyes;

  // Ears flop a beat behind the body bounce, as soft secondary motion.
  const earFlop = Math.sin(ph * 2 - 0.7) * 0.12 * w;
  const twitch = Math.sin(t * 3.1) * 0.06 + (Math.sin(t * 13) > 0.97 ? 0.25 : 0);
  rig.earL.rotation.z = 0.55 + twitch + earFlop + (shock ? 0.35 : 0);
  rig.earR.rotation.z = -0.55 - twitch - earFlop - (shock ? 0.35 : 0);

  // Cola: sigue el paso con retraso y se agita más al correr.
  rig.tail.rotation.y = Math.sin(t * 2.2 + ph * 0.35) * (0.2 + 0.2 * w);
  rig.tail.rotation.x = Math.sin(t * 1.6 - ph * 0.2) * 0.07 + w * 0.1 + (pose.cheer ? -0.3 : 0);
  rig.tail.rotation.z = Math.sin(t * 3.0 + ph * 0.5) * (0.06 + 0.08 * w) + sw * 0.07 * w;

  // Brazos: cada estado pide una postura y el brazo viaja hacia ella; el
  // balanceo va siempre contrario al pie del mismo lado.
  const goal = {
    x: 0.14 + Math.sin(t * 1.8) * 0.05 * (1 - w) + sw * -0.42 * w,
    y: 0, z: Math.sin(t * 1.5) * 0.03 * (1 - w), lift: 0.42 + bounce * 0.008 * w,
    left: -0.1 + Math.sin(t * 1.8 + 0.7) * 0.06 * (1 - w) + (sw * 0.78 - 0.1) * w,
    leftOut: -0.05 - Math.abs(sw) * 0.1 * w,
  };
  if (pose.spraying) {
    // Las dos patas en la manguera.
    Object.assign(goal, { x: -0.22 + doubleStep * 0.03 * w, z: 0, left: -0.95, leftOut: 0.5 });
  } else if (pose.cheer) {
    Object.assign(goal, { x: -1.4 + Math.sin(t * 9) * 0.2, z: 0, left: -2.5 - Math.sin(t * 9) * 0.25, leftOut: -0.35 });
  }

  // Comiendo queso: cabeza y patas cerca de la boca, mordisqueando rápido.
  if (pose.eating) {
    const nib = Math.sin(t * 19);
    rig.head.rotation.x = 0.2 + nib * 0.06;
    rig.head.rotation.z = nib * 0.05;
    rig.head.position.y = 0.62 + Math.abs(nib) * 0.02;
    Object.assign(goal, { x: -1.05 + nib * 0.14, y: -0.2, z: -0.35 + nib * 0.07, lift: 0.42, left: -1.75 - nib * 0.14, leftOut: 0.45 });
    rig.body.rotation.x = 0.12 + nib * 0.025;
    rig.body.position.y += Math.abs(nib) * 0.018;
    rig.earL.rotation.z += Math.sin(t * 9) * 0.08;
    rig.earR.rotation.z -= Math.sin(t * 9) * 0.08;
  }

  if (pose.sit) {
    rig.body.position.y -= 0.05;
    [rig.footL, rig.footR].forEach((foot, i) => {
      foot.position.set(i ? 0.11 : -0.11, 0.03, 0.2);
      foot.rotation.x = -0.75 + Math.sin(t * 2.4 + i * Math.PI) * 0.16;
    });
  }

  // Animación de baile cuando el jugador se queda quieto demasiado tiempo
  if (pose.dancing) {
    const beat = t * 3.2;
    const s = Math.sin(beat);
    // Brazos en ola, peso de un pie al otro y puntas al compás.
    Object.assign(goal, { x: -0.75 + s * 0.45, z: s * 0.2, left: -1.2 - s * 0.7, leftOut: -0.3 });
    rig.body.rotation.y = Math.cos(beat * 0.5) * 0.16;
    rig.body.rotation.z = s * 0.09;
    rig.body.position.x = s * 0.02;
    rig.body.position.y += Math.abs(s) * 0.03;
    rig.footL.position.y = Math.max(0, s) ** 2 * 0.05;
    rig.footR.position.y = Math.max(0, -s) ** 2 * 0.05;
    rig.footL.rotation.x = -Math.max(0, s) * 0.35;
    rig.footR.rotation.x = -Math.max(0, -s) * 0.35;
    rig.head.rotation.y = Math.sin(beat * 0.5) * 0.14;
    rig.head.rotation.z = -s * 0.08;
    rig.tail.rotation.y = s * 0.35;
    rig.tail.rotation.x = Math.sin(beat * 0.5) * 0.12;
  }

  const arms = rig.armPose;
  const follow = Math.min(1, dt * (pose.eating ? 30 : 20));
  for (const key of Object.keys(goal) as Array<keyof typeof goal>) arms[key] += (goal[key] - arms[key]) * follow;
  const tremor = pose.heat ? Math.sin(t * 52) * 0.035 : 0;
  loosen(rig.arm, rig.armL, 0.207);
  rig.arm.position.y = arms.lift;
  rig.arm.rotation.set(
    arms.x + tremor + (pose.spraying ? Math.sin(t * 46) * 0.05 : 0),
    arms.y + (pose.spraying ? Math.sin(t * 31) * 0.03 : 0),
    arms.z + (pose.spraying ? Math.sin(t * 23) * 0.025 : 0),
  );
  rig.armL.position.y = arms.lift;
  rig.armL.rotation.set(arms.left - tremor + (pose.spraying ? Math.sin(t * 46) * 0.04 : 0), 0, arms.leftOut);

  if (pose.eating) {
    // Las dos patas en la boca, siguiendo a la cabeza.
    rig.body.updateWorldMatrix(true, false); rig.lips.updateWorldMatrix(true, false);
    const at = rig.body.worldToLocal(rig.lips.getWorldPosition(new THREE.Vector3()));
    const { y, z } = at, nib = Math.sin(t * 19) * 0.01;
    for (const side of [1, -1]) reach(side > 0 ? rig.arm : rig.armL, rig.paws[side > 0 ? 0 : 1], side, at.set(side * 0.07, y - 0.045 + nib * side, z + 0.03));
  }
  if (!pose.sit && !pose.eating) rig.weight.update(rig, w, dt);
  rig.poise.update(rig, w, !pose.sit && !pose.eating && !pose.dancing && !pose.cheer && !pose.asleep && !pose.spraying && !pose.heat, dt);
  const markerMat = rig.marker.material as THREE.MeshBasicMaterial;
  markerMat.opacity = 0.35 + Math.sin(t * 3) * 0.12;
  rig.marker.scale.setScalar(1 + Math.sin(t * 3) * 0.04);
}
