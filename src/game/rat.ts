import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { copyGeometry } from "./mergeSolid";
import { EXTINGUISHER_VISUALS, type ExtinguisherType } from "./extinguishers";

/**
 * Momo, the firefighter rat. Built procedurally from primitives which are
 * baked into a handful of vertex-coloured toon meshes (one per animated
 * part), plus an inverted-hull outline for that cartoon look.
 */

export interface RatRig {
  root: THREE.Group;
  applySkin: (skin: MouseColorId) => void;
  setExtinguisher: (type: ExtinguisherType) => void;
  body: THREE.Group;
  head: THREE.Group;
  eyes: THREE.Object3D;
  earL: THREE.Object3D;
  earR: THREE.Object3D;
  tail: THREE.Object3D;
  footL: THREE.Object3D;
  footR: THREE.Object3D;
  arm: THREE.Group;
  armL: THREE.Group;
  /** Intensidad del paso suavizada (0 quieto, 1 corriendo). */
  gait: number;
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
}

const OUTLINE_VERT = /* glsl */ `
  uniform float uThick;
  void main() {
    vec3 p = position + normalize(normal) * uThick;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const OUTLINE_FRAG = /* glsl */ `
  uniform vec3 uColor;
  void main() { gl_FragColor = vec4(uColor, 1.0); }
`;

export type MouseColorId = "cream" | "gray" | "cocoa" | "wood" | "chick" | "mono";
const SKINS: Record<MouseColorId, { fur: string; furLight: string; pink: string; nose: string; cheek: string }> = {
  cream: { fur: "#f4e4cd", furLight: "#fdf5e8", pink: "#ec9f95", nose: "#e67f7b", cheek: "#f4a39a" },
  gray: { fur: "#9da5ab", furLight: "#ded8cf", pink: "#c28887", nose: "#b86b76", cheek: "#cd9291" },
  wood: { fur: "#b5824f", furLight: "#dcb580", pink: "#8f6039", nose: "#5a3b26", cheek: "#c9945f" },
  mono: { fur: "#dcdcdc", furLight: "#fbfbfb", pink: "#5c5c5c", nose: "#161616", cheek: "#a8a8a8" },
  chick: { fur: "#f4e4cd", furLight: "#fdf5e8", pink: "#ec9f95", nose: "#e67f7b", cheek: "#f4a39a" },
  cocoa: { fur: "#8b6044", furLight: "#e2c9ab", pink: "#c07d6f", nose: "#cf6f79", cheek: "#cd846e" },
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

const geo = {
  sphere: new THREE.SphereGeometry(1, 22, 16),
  hemi: new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2),
  cylinder: new THREE.CylinderGeometry(1, 1, 1, 18),
  sleeve: new THREE.CylinderGeometry(1, 0.82, 1, 16),
  box: new THREE.BoxGeometry(1, 1, 1),
  torus: new THREE.TorusGeometry(1, 0.13, 8, 28),
  arc: new THREE.TorusGeometry(1, 0.12, 8, 20, Math.PI),
};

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
function tone(color: string) {
  const c = new THREE.Color(plume ? FEATHER[color] ?? color : color);
  if (mono) {
    const light = Math.sqrt(c.r * 0.3 + c.g * 0.59 + c.b * 0.11);
    const v = KEEP.has(color) ? light : Math.min(0.92, Math.max(0.1, 1.08 - light * 1.25));
    return c.setScalar(v * v);
  }
  if (!grain || color === AMBER) return c;
  const light = Math.sqrt(c.r * 0.3 + c.g * 0.59 + c.b * 0.11);
  return KNOT.clone().lerp(SAP, light);
}

class Kit {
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

  bake() {
    const indexed = this.parts.map((p) => (p.index ? p : p));
    const merged = mergeGeometries(indexed, false)!;
    for (const p of this.parts) p.dispose();
    this.parts = [];
    merged.computeBoundingSphere();
    return merged;
  }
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
  const sleeve = new THREE.Matrix4().compose(centre, rotation, new THREE.Vector3(0.066, length, 0.063));
  kit.push(geo.sleeve, C.jacket, sleeve);

  const cuffCentre = end.clone().addScaledVector(direction, 0.014);
  const cuff = new THREE.Matrix4().compose(cuffCentre, rotation, new THREE.Vector3(0.055, 0.024, 0.053));
  kit.push(geo.cylinder, C.band, cuff);
}

function gradientMap() {
  const data = new Uint8Array([105, 105, 105, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

/** Contorno de dibujo animado: solo lo llevan los protagonistas. */
export function createOutline() {
  return new THREE.ShaderMaterial({
    vertexShader: OUTLINE_VERT,
    fragmentShader: OUTLINE_FRAG,
    uniforms: { uThick: { value: 0.0075 }, uColor: { value: new THREE.Color("#6b4a38") } },
    side: THREE.BackSide,
  });
}

export function createRat(mobile: boolean, skin: MouseColorId = "cream"): RatRig {
  const P = { ...SKINS[skin] };
  grain = skin === "wood";
  plume = skin === "chick";
  mono = skin === "mono";
  const plain = mono;
  const disposables: Array<{ dispose: () => void }> = [];
  const grad = gradientMap();
  const toon = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: grad });
  const outline = createOutline();
  if (mono) outline.uniforms.uColor.value.set("#0d0d0d");
  disposables.push(grad, toon, outline);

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
  bootKit.add(geo.sphere, C.boot, [0, 0.055, 0.03], [0.075, 0.06, 0.11]);
  bootKit.add(geo.cylinder, C.sole, [0, 0.012, 0.03], [0.072, 0.024, 0.105]);
  bootKit.add(geo.torus, C.band, [0, 0.085, 0.0], [0.06, 0.06, 0.25], [Math.PI / 2, 0, 0]);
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
  bodyKit.add(geo.sphere, C.jacket, [0, 0.31, 0], [0.235, 0.25, 0.22]);
  bodyKit.add(geo.cylinder, C.jacketDark, [0, 0.16, 0], [0.205, 0.12, 0.19]);
  bodyKit.add(geo.sphere, P.furLight, [0, 0.3, 0.1], [0.125, 0.15, 0.145]);
  bodyKit.add(geo.torus, C.band, [0, 0.21, 0], [0.228, 0.212, 0.3], [Math.PI / 2, 0, 0]);
  bodyKit.add(geo.torus, C.silver, [0, 0.36, 0], [0.222, 0.206, 0.22], [Math.PI / 2, 0, 0]);
  // buttons
  bodyKit.add(geo.sphere, C.band, [0, 0.27, 0.228], [0.018, 0.018, 0.012]);
  bodyKit.add(geo.sphere, C.band, [0, 0.19, 0.21], [0.018, 0.018, 0.012]);
  // scarf
  bodyKit.add(geo.torus, C.scarf, [0, 0.5, 0.0], [0.15, 0.135, 0.42], [Math.PI / 2, 0, 0]);
  bodyKit.add(geo.sphere, C.scarf, [0.08, 0.455, 0.13], [0.04, 0.036, 0.03]);
  bodyKit.add(geo.box, C.scarf, [0.09, 0.42, 0.13], [0.05, 0.1, 0.02], [0.2, 0, 0.35]);
  // Extintor aparte del cuerpo: se puede dejar en el suelo.
  const gearKit = new Kit();
  // extinguisher tank
  gearKit.add(geo.cylinder, C.tank, [0, 0.34, -0.235], [0.085, 0.3, 0.085], [0.12, 0, 0]);
  gearKit.add(geo.cylinder, C.silver, [0, 0.36, -0.237], [0.088, 0.035, 0.088], [0.12, 0, 0]);
  gearKit.add(geo.hemi, C.tank, [0, 0.49, -0.253], [0.085, 0.05, 0.085], [0.12, 0, 0]);
  gearKit.add(geo.cylinder, C.tankCap, [0, 0.53, -0.258], [0.04, 0.05, 0.04], [0.12, 0, 0]);
  // straps
  gearKit.add(geo.box, C.hose, [0.12, 0.37, -0.11], [0.03, 0.26, 0.2], [0.2, 0, 0]);
  gearKit.add(geo.box, C.hose, [-0.12, 0.37, -0.11], [0.03, 0.26, 0.2], [0.2, 0, 0]);
  // hose from the tank to the nozzle hand
  const hosePath = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.02, 0.54, -0.26),
    new THREE.Vector3(0.14, 0.62, -0.16),
    new THREE.Vector3(0.27, 0.48, -0.02),
    new THREE.Vector3(0.27, 0.34, 0.1),
  ]);
  const hoseGeo = new THREE.TubeGeometry(hosePath, 14, 0.022, 6, false);
  gearKit.push(hoseGeo, C.hose);
  hoseGeo.dispose();
  if (grain) {
    // Anillos del tronco en la barriga y la veta encendida del rayo.
    for (const r of [0.034, 0.066, 0.098]) bodyKit.add(geo.torus, C.boot, [0, 0.3, 0.243 - r * r * 3.2], [r, r * 1.15, 0.04]);
    for (const [x, y, a] of [[0.13, 0.42, 0.5], [0.155, 0.34, -0.5], [0.14, 0.26, 0.4]]) bodyKit.add(geo.box, AMBER, [x, y, 0.172], [0.014, 0.1, 0.02], [0, 0.65, a]);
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
  bandKit.add(geo.cylinder, EXTINGUISHER_VISUALS.ABC.band, [0, 0.36, -0.237], [0.09, 0.13, 0.09], [0.12, 0, 0]);
  const tankBand = new THREE.Mesh(bandKit.bake(), toon);
  gear.add(tankBand);
  // Manchas redondas (agujeros de queso) que solo se ven con el extintor Tipo X.
  const xSpots = new THREE.Group();
  xSpots.position.set(0, 0.34, -0.235);
  xSpots.rotation.x = 0.12;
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
      const r = 0.082;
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
  const labelY = 0.38;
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
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.12), mat);
  label.position.set(0, labelY, -0.15);
  label.rotation.y = -Math.PI / 6; // angled for readability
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
  const tailGeo = new THREE.TubeGeometry(tailPath, 22, 0.03, 6, false);
  tailKit.push(tailGeo, P.pink);
  tailGeo.dispose();
  tailKit.add(geo.sphere, P.pink, [-0.17, 0.26, -0.24], [0.032, 0.032, 0.032]);
  tail.add(mesh(tailKit.bake(), false));

  // --- right arm and original nozzle, animated together at the shoulder
  const arm = new THREE.Group();
  arm.position.set(0.215, 0.42, 0.03);
  body.add(arm);
  const armKit = new Kit();
  addSleeve(armKit, [0, 0, -0.01], [0.04, -0.1, 0.17]);
  armKit.add(geo.sphere, P.fur, [0.04, -0.1, 0.17], [0.055, 0.05, 0.055]);
  const nozzleKit = new Kit();
  nozzleKit.add(geo.cylinder, C.nozzle, [0.04, -0.09, 0.26], [0.026, 0.17, 0.026], [Math.PI / 2, 0, 0]);
  nozzleKit.add(geo.cylinder, C.brass, [0.04, -0.09, 0.35], [0.036, 0.04, 0.036], [Math.PI / 2, 0, 0]);
  const nozzle = mesh(nozzleKit.bake(), true);
  arm.add(mesh(armKit.bake(), true), nozzle);
  const nozzleTip = new THREE.Object3D();
  nozzleTip.position.set(0.04, -0.09, 0.38);
  arm.add(nozzleTip);

  // --- left arm: free, swings against the left foot
  const armL = new THREE.Group();
  armL.position.set(-0.2, 0.42, 0.02);
  body.add(armL);
  const armLKit = new Kit();
  addSleeve(armLKit, [0, 0, 0], [-0.05, -0.16, 0.05]);
  armLKit.add(geo.sphere, P.fur, [-0.055, -0.18, 0.058], [0.055, 0.05, 0.055]);
  const hand = new THREE.Object3D();
  hand.position.set(-0.055, -0.18, 0.058);
  armL.add(mesh(armLKit.bake(), true), hand);
  const back = new THREE.Object3D();
  back.position.set(0, 0.36, -0.3);
  body.add(back);

  // --- head
  const head = new THREE.Group();
  head.position.set(0, 0.67, 0.03);
  body.add(head);
  const headKit = new Kit();
  headKit.add(geo.sphere, P.fur, [0, 0, 0], [0.25, 0.23, 0.235]);
  // Morrito corto y nariz de botón: nada de mofletes.
  headKit.add(geo.sphere, P.furLight, [0, -0.072, 0.168], [0.075, 0.052, 0.076]);
  const fineKit = new Kit(); // sin contorno: nariz, dientes y rubor
  headKit.add(geo.sphere, P.furLight, [0, -0.062, 0.205], [0.052, 0.038, 0.058]);
  fineKit.add(geo.sphere, P.nose, [0, -0.046, 0.262], [0.024, 0.019, 0.016]);
  // Dos palas rectas de ratón, bien visibles.
  for (const sx of [-1, 1]) fineKit.add(geo.box, C.white, [sx * 0.0175, -0.128, 0.222], [0.031, 0.062, 0.014], [-0.12, 0, 0]);
  for (const sx of [-1, 1]) {
    fineKit.add(geo.sphere, P.cheek, [sx * 0.155, -0.068, 0.168], [0.028, 0.015, 0.008], [0, sx * 0.72, 0]);
  }
  // Cejas de malas ideas.
  if (mono) for (const sx of [-1, 1]) fineKit.add(geo.box, C.eye, [sx * 0.1, 0.036, 0.222], [0.082, 0.02, 0.016], [0, sx * 0.4, sx * 0.42]);
  // helmet
  headKit.add(geo.hemi, C.helmet, [0, 0.075, -0.02], [0.258, 0.225, 0.272]);
  headKit.add(geo.cylinder, C.helmetDark, [0, 0.075, -0.06], [0.285, 0.024, 0.32]);
  if (!plume) headKit.add(geo.arc, C.helmetDark, [0, 0.075, -0.02], [0.262, 0.235, 0.4], [0, Math.PI / 2, 0]);
  if (plume) {
    // Capucha de pollo: pico de visera, ojos y cresta.
    headKit.add(geo.sphere, BEAK, [0, 0.125, 0.268], [0.075, 0.026, 0.085], [0.25, 0, 0]);
    headKit.add(geo.sphere, "#d97722", [0, 0.1, 0.256], [0.055, 0.02, 0.06], [0.3, 0, 0]);
    for (const sx of [-1, 1]) { headKit.add(geo.sphere, C.eye, [sx * 0.105, 0.205, 0.182], [0.03, 0.038, 0.02], [-0.5, sx * 0.4, 0]); headKit.add(geo.sphere, C.white, [sx * 0.1 + 0.008, 0.222, 0.196], [0.01, 0.011, 0.008]); }
    for (const [z, y, r] of [[0.1, 0.315, 0.045], [0.02, 0.345, 0.058], [-0.07, 0.325, 0.048]]) headKit.add(geo.sphere, COMB, [0, y, z], [0.026, r, r]);
  } else {
    headKit.add(geo.box, C.shield, [0, 0.18, 0.226], [0.12, 0.1, 0.02], [-0.5, 0, 0]);
    headKit.add(geo.sphere, C.emblem, [0, 0.182, 0.238], [0.032, 0.032, 0.012], [-0.5, 0, 0]);
  }
  head.add(mesh(headKit.bake(), true), mesh(fineKit.bake(), false));

  // eyes (blink + shock)
  const eyes = new THREE.Group();
  eyes.position.set(0, -0.025, 0.21);
  head.add(eyes);
  const eyeKit = new Kit();
  for (const sx of [-1, 1]) {
    eyeKit.add(geo.sphere, C.eye, [sx * 0.105, 0, 0], [0.027, 0.036, 0.018], [0, sx * 0.4, 0]);
    eyeKit.add(geo.sphere, C.white, [sx * 0.105 + 0.008, 0.013, 0.016], [0.008, 0.009, 0.005]);
  }
  eyes.add(mesh(eyeKit.bake(), false));

  // ears
  const earKit = new Kit();
  earKit.add(geo.sphere, P.fur, [0, 0.07, 0], [0.12, 0.12, 0.04]);
  earKit.add(geo.sphere, P.pink, [0, 0.07, 0.022], [0.078, 0.078, 0.025]);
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

  // whiskers
  const whiskerMat = new THREE.LineBasicMaterial({ color: mono ? "#3a3a3a" : "#c9a888", transparent: true, opacity: 0.9 });
  const pts: THREE.Vector3[] = [];
  for (const sx of [-1, 1]) {
    pts.push(new THREE.Vector3(sx * 0.07, -0.062, 0.215), new THREE.Vector3(sx * 0.2, -0.05, 0.23));
    pts.push(new THREE.Vector3(sx * 0.07, -0.08, 0.215), new THREE.Vector3(sx * 0.195, -0.1, 0.222));
  }
  const whiskerGeo = new THREE.BufferGeometry().setFromPoints(pts);
  head.add(new THREE.LineSegments(whiskerGeo, whiskerMat));
  disposables.push(whiskerGeo, whiskerMat);

  root.scale.setScalar(1.28);
  grain = plume = mono = false;
  const applySkin = (next: MouseColorId) => {
    const nextP = SKINS[next];
    const keys: Array<keyof typeof nextP> = ["fur", "furLight", "pink", "nose", "cheek"];
    const source = keys.map((key) => new THREE.Color(P[key]));
    const target = keys.map((key) => new THREE.Color(nextP[key]));
    const updated = new Set<THREE.BufferGeometry>();
    root.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      if (updated.has(object.geometry)) return;
      updated.add(object.geometry);
      const colors = object.geometry.getAttribute("color") as THREE.BufferAttribute | undefined;
      if (!colors) return;
      for (let i = 0; i < colors.count; i++) {
        for (let c = 0; c < source.length; c++) {
          if (Math.abs(colors.getX(i) - source[c].r) > 0.01 || Math.abs(colors.getY(i) - source[c].g) > 0.01 || Math.abs(colors.getZ(i) - source[c].b) > 0.01) continue;
          colors.setXYZ(i, target[c].r, target[c].g, target[c].b);
          break;
        }
      }
      colors.needsUpdate = true;
    });
    Object.assign(P, nextP);
  };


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
    applySkin,
    setExtinguisher,
    body,
    head,
    eyes,
    earL,
    earR,
    tail,
    footL,
    footR,
    arm,
    armL,
    nozzleTip,
    hand,
    back,
    gear: (on) => { gear.visible = nozzle.visible = on; },
    marker,
    gait: 0,
    armPose: { x: 0.14, y: 0, z: 0, lift: 0.42, left: -0.1, leftOut: 0 },
    walkPhase: 0,
    blinkTimer: 2,
    blinkLeft: 0,
    dispose: () => {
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
  const targetY = rig.blinkLeft > 0 ? 0.12 : shock ? 1.28 : pose.cheer ? 0.55 : 1;
  rig.eyes.scale.y += (targetY - rig.eyes.scale.y) * Math.min(1, dt * 30);
  rig.eyes.scale.x = shock ? 1.15 : 1;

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
    Object.assign(goal, { x: -1.05 + nib * 0.14, y: -0.2, z: -0.35 + nib * 0.07, lift: 0.55, left: -1.75 - nib * 0.14, leftOut: 0.45 });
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
  rig.arm.position.y = arms.lift;
  rig.arm.rotation.set(
    arms.x + tremor + (pose.spraying ? Math.sin(t * 46) * 0.05 : 0),
    arms.y + (pose.spraying ? Math.sin(t * 31) * 0.03 : 0),
    arms.z + (pose.spraying ? Math.sin(t * 23) * 0.025 : 0),
  );
  rig.armL.position.y = arms.lift;
  rig.armL.rotation.set(arms.left - tremor + (pose.spraying ? Math.sin(t * 46) * 0.04 : 0), 0, arms.leftOut);

  const markerMat = rig.marker.material as THREE.MeshBasicMaterial;
  markerMat.opacity = 0.35 + Math.sin(t * 3) * 0.12;
  rig.marker.scale.setScalar(1 + Math.sin(t * 3) * 0.04);
}
