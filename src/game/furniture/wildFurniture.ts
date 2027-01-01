import { biomeOf } from "../world/biomes";
import { sandAt } from "../world/coast";
import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, LevelDef } from "../world/levelTypes";
import { mergeSolid } from "../render/mergeSolid";
import { groundPatches, groundRandom, logDeck } from "../world/surfaces";
import { paintPaving } from "../world/paving";
import type { Line } from "../world/waterways";

type Roll = (salt: number) => number;

/** Puente de troncos sobre el arroyo, con un arco de ramas en la entrada. */
export function buildCrossing(b: Builder, g: THREE.Object3D, f: FurnitureDef) {
  const half = f.d / 2;
  const deck = (z: number) => logDeck(Math.abs(z) / half);
  const planks = 13;
  const step = f.d / planks;
  for (let i = 0; i < planks; i++) {
    const z = -half + (i + 0.5) * step;
    const turn = -Math.atan((deck(z + 0.05) - deck(z - 0.05)) / 0.1);
    const long = step / Math.cos(turn);
    const log = b.cylinder(g, 0, deck(z) - 0.05, z, 0.075 + (i % 3) * 0.008, f.w, ["#a67c4e", "#b58a58", "#96703f"][i % 3]);
    log.rotation.z = Math.PI / 2;
    log.scale.z = long * 1.05;
    for (const sx of [-1, 1]) b.box(g, sx * (f.w / 2 - 0.08), deck(z) + 0.6, z, 0.08, 0.08, long + 0.02, "#8a6844").rotation.x = turn;
  }
  for (const sx of [-1, 1]) for (let i = 0; i <= 4; i++) {
    const z = -half + 0.12 + i * ((f.d - 0.24) / 4);
    b.taper(g, sx * (f.w / 2 - 0.08), deck(z) + 0.28, z, 0.055, 0.045, 0.7, "#6d5138", 7);
    b.sphere(g, sx * (f.w / 2 - 0.08), deck(z) + 0.66, z, 0.07, i % 2 ? "#7ba352" : "#93b45f", 0.6);
  }
}

/** Aro gigante de piedra, con grecas talladas, musgo y cintas de quien lo visitó. */
export function buildRing(b: Builder, g: THREE.Object3D, f: FurnitureDef) {
  // De las 22 del dibujo, cinco nunca se cayeron; las otras 17 van subiendo por los dos lados hasta la clave.
  const laid = f.variant >= 10 ? f.variant - 10 : 7, up = Math.floor(laid * 17 / 7);
  const cy = 1.78;
  const radius = 1.92;
  const stones = 22;
  for (let i = 0; i < stones; i++) {
    const a = (i / stones) * Math.PI * 2;
    const x = Math.cos(a) * radius;
    const y = cy + Math.sin(a) * radius;
    // Cuánto dista de la clave: 0 en la clave, 11 abajo.
    const climb = Math.abs(((i + 5.5) % 22 + 22) % 22 - 11), order = Math.round((11 - climb) * 2) + (Math.cos(a) > 0 ? 0 : 1) - 6;
    if (order >= up && laid < 7) {
      const side = i % 2 ? 1 : -1, stone = b.soft(g, side * (1.5 + (i * 7 % 10) * 0.17), 0.2, 0.75 + (i * 3 % 7) * 0.24, 0.5, 0.42, 0.52, ["#8d8f86", "#9b9c90", "#7f827b"][i % 3], 0.07);
      stone.rotation.set(0, i * 1.3, (i % 3 - 1) * 0.22);
      if (i % 3 === 0) b.sphere(g, stone.position.x, 0.4, stone.position.z, 0.16, "#6f9a4c", 0.5);
      continue;
    }
    const block = b.soft(g, x, y, 0, 0.5, 0.56, 0.52 + (i % 3) * 0.05, ["#8d8f86", "#9b9c90", "#7f827b"][i % 3], 0.07);
    block.rotation.z = a;
    // Greca en zigzag por las dos caras.
    for (const s of [-1, 1]) for (const k of [-1, 1]) {
      const mark = b.box(g, Math.cos(a + k * 0.055) * radius, cy + Math.sin(a + k * 0.055) * radius, s * 0.315, 0.05, 0.24, 0.03, i % 2 ? "#e6c069" : "#cf6b45", false);
      mark.rotation.z = a + k * 0.75;
    }
    if (Math.sin(a) > 0.25 && i % 2) b.sphere(g, Math.cos(a) * (radius + 0.24), cy + Math.sin(a) * (radius + 0.24), 0.05, 0.2, i % 4 === 1 ? "#6f9a4c" : "#8bb060", 0.5);
  }
  for (const [x, z, s] of [[-1.7, 0.4, 0.34], [-2.15, -0.1, 0.3], [1.8, 0.35, 0.36], [2.2, -0.2, 0.28], [-1.5, -0.45, 0.24], [1.45, -0.42, 0.26]]) b.taper(g, x, s * 0.42, z, s, s * 0.65, s * 0.9, "#8a8c83", 7).rotation.y = x;
  if (laid < 7) return;
  // Cintas y plumas que cuelgan por dentro.
  for (const [i, a] of [0.75, 1.15, 1.57, 1.99, 2.39].entries()) {
    const x = Math.cos(a) * 1.62;
    const y = cy + Math.sin(a) * 1.62;
    const len = 0.3 + (i % 2) * 0.16;
    b.box(g, x, y - len / 2, 0.1, 0.014, len, 0.014, "#e9dcc0", false);
    b.sphere(g, x, y - len, 0.1, 0.045, ["#d9573f", "#5f8fa8", "#e6c069"][i % 3]);
    b.taper(g, x, y - len - 0.13, 0.1, 0.008, 0.035, 0.2, "#f7efdd", 5);
  }
  for (let i = 0; i < 9; i++) b.taper(g, -1 + i * 0.25, 0.02, 0.45 + (i % 2) * 0.14, 0.13, 0.12, 0.04, i % 2 ? "#a3a498" : "#8d8f86", 7);
}

/** Piedras planas para cruzar el río a saltitos. */
export function buildStones(b: Builder, g: THREE.Object3D, f: FurnitureDef, roll: Roll) {
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * f.w / 6.4;
    b.taper(g, x, 0.08, (roll(i) - 0.5) * 0.5, 0.27, 0.22, 0.12, i % 2 ? "#9b9c90" : "#868a82", 8).rotation.y = i;
    if (i % 3 === 0) b.sphere(g, x + 0.16, 0.12, 0.2, 0.09, "#7ba352", 0.4);
  }
}

/** Embarcadero de salto: losas rectangulares bien ordenadas en cada orilla y un hito coral que se ve de lejos. */
export function buildHop(b: Builder, g: THREE.Object3D, f: FurnitureDef, roll: Roll) {
  const tones = ["#c9c3b1", "#b8b2a1", "#d6d0be"];
  for (const s of [-1, 1]) {
    const edge = s * (f.d / 2 - 0.5);
    b.soft(g, 0, 0.075, edge, f.w + 0.12, 0.1, 1.06, "#8d8878", 0.03);
    for (let row = 0; row < 2; row++) for (let col = 0; col < 3; col++) {
      b.soft(g, (col - 1) * f.w / 3, 0.115 + roll(row * 3 + col + (s > 0 ? 6 : 0)) * 0.012, edge + (row - 0.5) * 0.5, f.w / 3 - 0.05, 0.08, 0.45, tones[(row + col) % 3], 0.025);
    }
    // Dos huellas y una punta de flecha marcan hacia dónde se salta.
    for (const x of [-0.13, 0.13]) b.soft(g, x, 0.168, edge + s * 0.18, 0.13, 0.014, 0.21, "#e8644a", 0.006);
    for (const x of [-1, 1]) b.soft(g, x * 0.1, 0.168, edge - s * 0.25, 0.28, 0.014, 0.09, "#e8644a", 0.006).rotation.y = x * s * 0.75;
    // Hito: piedra coral con remate claro, a un lado para no estorbar.
    const x = s * (f.w / 2 + 0.24);
    b.taper(g, x, 0.27, edge, 0.23, 0.15, 0.5, "#e8644a", 7);
    b.taper(g, x, 0.58, edge, 0.16, 0.05, 0.16, "#fff3da", 7);
    b.hoop(g, x, 0.36, edge, 0.2, 0.022, "#fff3da").rotation.x = Math.PI / 2;
  }
}

const UP = new THREE.Vector3(0, 1, 0);
/** Tumba una pieza vertical hacia el rumbo `a`, `tilt` radianes desde la vertical. */
function lean(mesh: THREE.Mesh, a: number, tilt: number) {
  const flat = Math.sin(tilt);
  mesh.quaternion.setFromUnitVectors(UP, new THREE.Vector3(Math.cos(a) * flat, Math.cos(tilt), Math.sin(a) * flat));
}

function roots(b: Builder, g: THREE.Object3D, r: number, color: string, count = 7) {
  for (let i = 0; i < count; i++) {
    const a = i * (Math.PI * 2 / count) + 0.4;
    lean(b.taper(g, Math.cos(a) * r * 1.35, 0.17, Math.sin(a) * r * 1.35, r * 0.42, r * 0.1, r * 1.5, color, 7), a, 1.85);
    if (i % 2) b.sphere(g, Math.cos(a) * r * 1.35, 0.1, Math.sin(a) * r * 1.35, r * 0.32, "#6f9a4c", 0.45);
  }
}

/** Araucaria: tronco recto de corteza en placas y un paraguas de brazos en lo alto. */
export function buildAraucaria(b: Builder, g: THREE.Object3D, f: FurnitureDef, roll: Roll) {
  const r = f.w * 0.36;
  if (f.variant === 9) {
    // Quemada: el fuste negro, unos muñones y, si se mira bien, un brote.
    b.taper(g, 0, f.h * 0.4, 0, r, r * 0.4, f.h * 0.8, "#2f2a28", 9);
    for (let i = 0; i < 6; i++) { const a = i * 1.3 + roll(i), y = f.h * (0.5 + i * 0.05); lean(b.taper(g, Math.cos(a) * 0.35, y, Math.sin(a) * 0.35, 0.07, 0.03, 0.7, i % 2 ? "#3a3431" : "#262220", 5), a, 1.2); }
    b.cylinder(g, 0, 0.02, 0, r * 2.4, 0.03, "#4a4440"); b.sphere(g, r * 0.9, 0.3, r * 0.5, 0.09, "#7fb158", 0.8);
    return;
  }
  b.taper(g, 0, f.h * 0.46, 0, r, r * 0.55, f.h * 0.92, "#7c6a5c", 11);
  for (let i = 0; i < 15; i++) {
    const y = 0.5 + i * f.h * 0.045;
    const a = i * 2.4;
    const at = r * (1 - 0.45 * (y / (f.h * 0.92)));
    b.taper(g, Math.cos(a) * at * 0.9, y, Math.sin(a) * at * 0.9, at * 0.38, at * 0.34, 0.24, i % 2 ? "#8f7d6d" : "#6a594d", 6);
  }
  roots(b, g, r, "#6a594d", 6);
  const greens = ["#35583c", "#3f6845", "#4b7850"];
  for (let tier = 0; tier < 5; tier++) {
    const y = f.h * (0.68 + tier * 0.072);
    const long = [2.5, 2.75, 2.45, 1.85, 1.1][tier];
    const arms = tier === 4 ? 6 : 9;
    for (let i = 0; i < arms; i++) {
      const a = (i / arms) * Math.PI * 2 + tier * 0.35 + roll(tier) * 0.4;
      const c = Math.cos(a);
      const s = Math.sin(a);
      // Cada brazo sale casi horizontal y levanta la punta.
      lean(b.taper(g, c * long * 0.32, y, s * long * 0.32, 0.13, 0.17, long * 0.64, greens[tier % 3], 6), a, 1.5);
      lean(b.taper(g, c * long * 0.8, y + long * 0.1, s * long * 0.8, 0.2, 0.05, long * 0.5, greens[(tier + 1) % 3], 6), a, 1.1);
      if (i % 4 === 0 && tier < 3) b.sphere(g, c * long * 0.6, y - 0.12, s * long * 0.6, 0.16, "#9a7b45", 1.1);
    }
  }
  b.taper(g, 0, f.h * 1.02, 0, 0.42, 0.04, f.h * 0.14, greens[2], 8);
}

/** Pino gigante: fuste limpio y copa en pisos que se pierde arriba. */
export function buildBigPine(b: Builder, g: THREE.Object3D, f: FurnitureDef, roll: Roll) {
  const r = f.w * 0.38;
  b.taper(g, 0, f.h * 0.45, 0, r, r * 0.4, f.h * 0.9, "#75492f", 11);
  for (let i = 0; i < 10; i++) b.box(g, Math.cos(i * 2.4) * r * 0.86, 0.6 + i * 0.5, Math.sin(i * 2.4) * r * 0.86, 0.09, 0.62, 0.09, i % 2 ? "#5f3a25" : "#8b5a3c", false).rotation.y = -i * 2.4;
  roots(b, g, r, "#5f3a25");
  const greens = ["#2c4f3a", "#386047", "#487356"];
  for (let i = 0; i < 6; i++) {
    const hh = f.h * 0.17;
    const tier = b.taper(g, 0, f.h * (0.5 + i * 0.095), 0, 2.25 - i * 0.33 + roll(i) * 0.2, 0.12, hh, greens[i % 3], 10);
    tier.rotation.y = i * 0.5;
  }
  for (const [y, a] of [[0.34, 0.6], [0.4, 3.4]]) lean(b.taper(g, Math.cos(a) * 0.6, f.h * y, Math.sin(a) * 0.6, 0.07, 0.04, 1, "#5f3a25", 6), a, 1.3);
}

/** Roble: tronco retorcido que se abre en brazos y nubes de hojas. */
export function buildOak(b: Builder, g: THREE.Object3D, f: FurnitureDef, roll: Roll) {
  const r = f.w * 0.44;
  b.taper(g, 0, f.h * 0.27, 0, r, r * 0.66, f.h * 0.54, "#6b5240", 11);
  roots(b, g, r, "#5a4434", 8);
  for (const [y, a] of [[0.12, 0.7], [0.2, 2.6], [0.3, 4.4], [0.38, 1.4]]) b.sphere(g, Math.cos(a) * r * 0.8, f.h * y, Math.sin(a) * r * 0.8, r * 0.3, y > 0.25 ? "#6f9a4c" : "#7b6250", 0.8);
  const leaf = ["#55803f", "#688f49", "#7ea256", "#4a7239"];
  for (let i = 0; i < 6; i++) {
    const a = i * 1.047 + roll(1);
    const c = Math.cos(a);
    const s = Math.sin(a);
    const len = 2.1 + roll(i + 2) * 0.5;
    lean(b.taper(g, c * len * 0.42, f.h * 0.6, s * len * 0.42, r * 0.36, r * 0.16, len * 1.15, "#5a4434", 7), a, 0.85);
    b.sphere(g, c * len * 0.86, f.h * (0.72 + (i % 2) * 0.07), s * len * 0.86, 1.05 + roll(i + 9) * 0.35, leaf[i % 4], 0.78);
  }
  b.sphere(g, 0, f.h * 0.88, 0, 1.7, leaf[2], 0.75);
  b.sphere(g, 0.7, f.h * 0.95, 0.4, 1.1, leaf[1], 0.8);
  // Barbas de liquen que cuelgan de los brazos.
  for (let i = 0; i < 6; i++) b.taper(g, Math.cos(i * 1.05 + 0.4) * 1.5, f.h * 0.58, Math.sin(i * 1.05 + 0.4) * 1.5, 0.015, 0.06, 0.55 + (i % 3) * 0.2, "#b9c79a", 5);
}

export const GIANT_KINDS = new Set(["araucaria", "bigpine", "oak"]);
const BUILD = { araucaria: buildAraucaria, bigpine: buildBigPine, oak: buildOak } as const;

/**
 * Marca lo recién puesto como pintura del suelo. Son losas casi pegadas: se
 * dibujan en orden, unas sobre otras, en vez de competir por la profundidad,
 * que de lejos y en primera persona las hacía parpadear.
 */
export function paintLayer(g: THREE.Object3D, from: number, layer: number) {
  for (let i = from; i < g.children.length; i++) g.children[i].userData.paint = layer;
}

/** Suelo del sendero y del bosque: manchas de hierba, tierra y el camino. */
export function buildWildGround(b: Builder, g: THREE.Object3D, level: LevelDef) {
  const map = (level.wild ?? level.outside)!;
  // Sobre el asfalto no hay manchas de hierba ni camino.
  const free = (x: number, z: number, r: number) => (!map.sea || z - r > sandAt(map.sea, x) + 0.3) && !level.bare?.some((b) => Math.abs(x - b.x) < b.w / 2 + r && Math.abs(z - b.z) < b.d / 2 + r);
  const dark = map.kind === "ancient", land = biomeOf(level.scenario);
  const rng = groundRandom(level.seed);
  const patches = groundPatches(level.width, level.depth, rng, level.centerZ);
  const [grass, grassDark, dirt, path] = dark ? ["#5f7a42", "#4c6637", "#5b4d36", "#8d7a56"] : [land.grass, land.shade, land.dirt, "#b09a70"];
  const from = g.children.length;
  patches.grass.forEach((p, i) => { if (free(p.x, p.z, p.r * 1.25)) b.cylinder(g, p.x, 0.02 + i * (level.outside ? 0.00003 : 0.00012), p.z, p.r * 1.25, 0.008, i % 3 ? grass : grassDark, false); });
  paintLayer(g, from, 0);
  const soil = g.children.length;
  patches.dirt.forEach((p, i) => { if (i % 2 && free(p.x, p.z, p.r * 0.8)) b.cylinder(g, p.x, 0.041 + i * (level.outside ? 0.00003 : 0.00012), p.z, p.r * 0.8, 0.007, dirt, false); });
  paintLayer(g, soil, 1);
  if (level.outside) { paintPaving(b, g, level, free); return; }
  let layer = 0;
  const trace = (line: Line) => {
    for (let i = 1; i < line.length; i++) {
      const [ax, az] = line[i - 1];
      const [bx, bz] = line[i];
      const steps = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 0.8));
      for (let s = 0; s < steps; s++) {
        const t = s / steps;
        const [px, pz] = [ax + (bx - ax) * t + (rng() - 0.5) * 0.3, az + (bz - az) * t + (rng() - 0.5) * 0.3];
        if (free(px, pz, 0)) b.cylinder(g, px, 0.056 + layer++ * 0.00002, pz, 0.44 + rng() * 0.2, 0.006, path, false).userData.paint = 2;
      }
    }
  };
  map.paths.forEach(trace);
}

/**
 * Los gigantes van sueltos: al que se cruza entre la cámara y quien juega se le
 * abre la copa y queda el tronco. Es un tramado, no una transparencia: con
 * tantas ramas unas sobre otras, lo translúcido acababa en una mancha.
 */
interface Giant { mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; f: FurnitureDef; turn: number; seed: number; alpha: number; trunk: number; cut: { uCrown: { value: number }; uTrunk: { value: number } } }
function cutaway(mat: THREE.Material, cut: Giant["cut"]) {
  mat.onBeforeCompile = function (shader, renderer) {
    THREE.Material.prototype.onBeforeCompile.call(this, shader, renderer);
    Object.assign(shader.uniforms, cut);
    shader.vertexShader = shader.vertexShader.replace("void main() {", "varying float vCutY;\nvoid main() {\n  vCutY = position.y;");
    shader.fragmentShader = shader.fragmentShader.replace("void main() {", `varying float vCutY; uniform float uCrown, uTrunk;
void main() {
  float keep = mix( uTrunk, uCrown, smoothstep( 1.7, 3.1, vCutY ) );
  if ( keep < .995 && fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ) ) >= keep ) discard;`);
  };
  mat.customProgramCacheKey = function () { return `${THREE.Material.prototype.customProgramCacheKey.call(this)}|copa`; };
}
/** Tallas de molde: cada una, un doce por ciento mayor que la anterior. El resto lo pone la escala. */
const rung = (v: number) => Math.exp(Math.round(Math.log(v) / 0.12) * 0.12);
/** Modela un gigante y lo funde en una sola pieza. */
function grow(b: Builder, f: FurnitureDef, take: number) {
  const group = new THREE.Group(), parts: THREE.Mesh[] = [];
  BUILD[f.kind as keyof typeof BUILD](b, group, f, (salt) => { const v = Math.sin((take + 1) * 91.7 + salt * 37.3) * 4375.5; return v - Math.floor(v); });
  group.updateMatrixWorld(true);
  group.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
  const geometry = mergeSolid(parts);
  geometry?.computeBoundingSphere();
  return geometry;
}
export class Giants {
  readonly trees: Giant[] = [];
  /** Modelar los doscientos de la Reserva uno a uno costaba más de medio segundo: los parecidos comparten molde. */
  private readonly moulds = new Map<string, THREE.BufferGeometry>();

  constructor(b: Builder, parent: THREE.Object3D, level: LevelDef, mobile: boolean) {
    for (const [i, f] of level.furniture.filter((item) => GIANT_KINDS.has(item.kind)).entries()) {
      const w = rung(f.w), h = rung(f.h), key = `${f.kind}|${f.variant === 9}|${w.toFixed(2)}|${h.toFixed(2)}`;
      let geometry = this.moulds.get(key);
      if (!geometry) {
        const made = grow(b, { ...f, w, d: w, h }, this.moulds.size);
        if (!made) continue;
        this.moulds.set(key, geometry = made);
      }
      const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
      const cut = { uCrown: { value: 1 }, uTrunk: { value: 1 } };
      cutaway(mat, cut);
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.position.set(f.x, 0, f.z);
      mesh.scale.set(f.w / w, f.h / h, f.w / w);
      // Los del mismo molde, cada uno girado a su manera: no se nota que son iguales.
      const turn = f.rot + i * 2.4;
      mesh.rotation.y = turn;
      mesh.castShadow = mesh.receiveShadow = !mobile;
      mesh.userData.dynamic = true;
      parent.add(mesh);
      this.trees.push({ mesh, mat, f, turn, seed: i * 1.7, alpha: 1, trunk: 1, cut });
    }
  }

  /** `dir` apunta de la escena a la cámara. Con `open`, la cámara va a ras de suelo y no estorba nadie; con `close`, está encima de una charla. */
  update(dt: number, t: number, player: { x: number; z: number }, dir: THREE.Vector3, sway: number, open: boolean, close: boolean, watch: ReadonlyArray<{ x: number; z: number }> = []) {
    const flat = Math.hypot(dir.x, dir.z);
    const [ux, uz] = [dir.x / flat, dir.z / flat];
    const slope = dir.y / flat;
    const block = (tree: Giant, to: { x: number; z: number }) => {
      const dx = tree.f.x - to.x, dz = tree.f.z - to.z, along = dx * ux + dz * uz, side = Math.abs(dx * uz - dz * ux);
      // Altura a la que la vista de quien se mira cruzaría este árbol.
      const cross = along * slope, crown = cross > tree.f.h * 0.38;
      return { crown, side, hides: !open && along > -0.6 && cross < tree.f.h * 1.1 + 2 && side < (crown ? 5 : 1.7) };
    };
    for (const tree of this.trees) {
      let { crown, side, hides } = block(tree, player);
      for (const other of watch) { const more = block(tree, other); if (more.hides) { hides = true; crown &&= more.crown; side = Math.min(side, more.side); } }
      const ease = Math.min(1, dt * 5);
      tree.alpha += ((hides ? 0 : 1) - tree.alpha) * ease;
      // El tronco solo estorba si queda justo delante, o en plena charla.
      tree.trunk += ((hides ? close ? 0 : side < 0.9 && !crown ? 0.3 : 1 : 1) - tree.trunk) * ease;
      tree.cut.uCrown.value = tree.alpha < 0.02 ? 0 : tree.alpha > 0.985 ? 1 : tree.alpha;
      tree.cut.uTrunk.value = tree.trunk > 0.985 ? 1 : tree.trunk;
      tree.mesh.visible = tree.alpha > 0.02 || tree.trunk > 0.02;
      const bend = (0.004 + sway * 0.022) * Math.sin(t * (0.8 + sway) + tree.seed);
      tree.mesh.rotation.set(bend, tree.turn, bend * 0.7);
    }
  }

  dispose() {
    for (const { mesh, mat } of this.trees) { mesh.removeFromParent(); mat.dispose(); }
    for (const geometry of this.moulds.values()) geometry.dispose();
    this.moulds.clear();
    this.trees.length = 0;
  }
}
