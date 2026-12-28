import * as THREE from "three";

/**
 * El mar: ocupa todo el norte del mapa y sigue hasta perderse de vista. La
 * orilla y el borde de la arena son dos curvas; de ellas sale todo lo demás.
 */
export interface SeaDef { /** Altura media de la orilla. */ z: number; /** Hasta dónde llega la arena, tierra adentro. */ sand: number }
export const shoreAt = (sea: SeaDef, x: number) => sea.z + Math.sin(x * 0.11) * 1.2 + Math.sin(x * 0.27 + 1) * 0.45;
export const sandAt = (sea: SeaDef, x: number) => sea.sand + Math.sin(x * 0.09 + 2) * 1.6 + Math.sin(x * 0.23) * 0.7;
/** Metros de orilla en los que se puede chapotear antes de que cubra. */
export const WADE = 2.6;

type Edge = (x: number) => number;
/** Franja entre dos curvas, de lado a lado. `grain`: cada cuánto se repite el dibujo. */
function strip(from: Edge, to: Edge, half: number, y: number, grain = 4.5): THREE.BufferGeometry {
  const position: number[] = [], uv: number[] = [], index: number[] = [];
  const n = Math.ceil(half * 2 / 1.5);
  for (let i = 0; i <= n; i++) {
    const x = -half + (i / n) * half * 2, a = from(x), b = to(x);
    position.push(x, y, a, x, y, b);
    uv.push(x / grain, a / grain, x / grain, b / grain);
    if (i < n) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

const SAND = "#f0d9a4", DRY = "#e6ca8c", WET = "#d3b176", FOAM = "#ffffff";
const MUD = new THREE.Color("#a8683a");
/** Del agua clara de la orilla al azul de más allá. */
const DEPTHS: ReadonlyArray<readonly [out: number, color: string]> = [[0, "#8fdcd6"], [2.4, "#5fc6cd"], [6.5, "#3fa9c4"], [13, "#3190b6"]];

/** La costa dibujada: arena, agua por profundidades y olas que van y vienen. */
export class Coast {
  readonly group = new THREE.Group();
  private junk: Array<{ dispose(): void }> = [];
  private depths: Array<{ mat: THREE.MeshLambertMaterial; clear: THREE.Color }> = [];
  /** De 0 a 1: cuánto tiñe el mar lo que baja por el río. Junto a la orilla se nota más. */
  stain(k: number) { this.depths.forEach(({ mat, clear }, i) => mat.color.copy(clear).lerp(MUD, k * (0.8 - i * 0.16))); }
  private waves: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }> = [];

  constructor(sea: SeaDef, half: number, far: number) {
    const shore: Edge = (x) => shoreAt(sea, x), land: Edge = (x) => sandAt(sea, x);
    const lay = (geometry: THREE.BufferGeometry, mat: THREE.Material, order = 0) => {
      const mesh = new THREE.Mesh(geometry, mat);
      mesh.userData.dynamic = true; mesh.renderOrder = order; mesh.receiveShadow = !(mat instanceof THREE.MeshBasicMaterial);
      this.group.add(mesh); this.junk.push(geometry); return mesh;
    };
    const flat = (color: string) => { const mat = new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide }); this.junk.push(mat); return mat; };
    lay(strip((x) => shore(x) - 3, land, half, 0.0145), flat(SAND));
    // Vetas suaves de arena seca, y la franja que moja cada ola.
    for (const [k, w] of [[0.34, 0.5], [0.62, 0.9], [0.86, 0.6]] as const) {
      const mid: Edge = (x) => shore(x) + (land(x) - shore(x)) * k + Math.sin(x * 0.19 + k * 9) * 0.8;
      lay(strip((x) => mid(x) - w * (0.55 + 0.45 * Math.sin(x * 0.31 + k * 20)), (x) => mid(x) + w * (0.55 + 0.45 * Math.sin(x * 0.31 + k * 20)), half, 0.0165), flat(DRY));
    }
    lay(strip((x) => shore(x) - 3, (x) => shore(x) + 1.5 + Math.sin(x * 0.6) * 0.18, half, 0.0185), flat(WET));
    DEPTHS.forEach(([out, color], i) => {
      const mat = flat(color); mat.defines = { MIRROR: "" }; this.depths.push({ mat, clear: new THREE.Color(color) });
      lay(strip(() => far, (x) => shore(x) - out - (i ? Math.sin(x * 0.17 + i) * 0.5 : 0), half, 0.05 + i * 0.006), mat);
    });
    // Tres olas: una franja de espuma que sube, se queda un momento y se va.
    for (let i = 0; i < 3; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: FOAM, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
      const curl: Edge = (x) => shore(x) + Math.sin(x * 0.9 + i * 2) * 0.16 + Math.sin(x * 0.37 + i) * 0.22;
      this.junk.push(mat);
      this.waves.push({ mesh: lay(strip((x) => curl(x) - 0.2 - 0.14 * Math.sin(x * 1.3 + i * 4), curl, half, 0.082 + i * 0.002), mat, 4 + i), mat, phase: i / 3 });
    }
  }
  update(t: number) {
    for (const { mesh, mat, phase } of this.waves) {
      const k = (t * 0.085 + phase) % 1;
      // Entra desde lejos y frena al llegar a la arena.
      mesh.position.z = -11 + 11.9 * (1 - (1 - k) ** 2);
      mat.opacity = Math.min(1, k * 5) * Math.min(1, (1 - k) * 4) * 0.85;
    }
  }
  dispose() { for (const thing of this.junk) thing.dispose(); }
}
