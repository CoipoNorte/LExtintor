import * as THREE from "three";

/**
 * Lo que tapa a quien juega se vuelve translúcido entero: un árbol, una casa,
 * una pared. El nivel está unido en pocas mallas, así que cada elemento guarda
 * su tramo de triángulos: al taparnos, ese tramo se apaga en la malla grande y
 * lo dibuja un «fantasma» que comparte los mismos vértices.
 */
export const GHOST_ALPHA = 0.26;
/** Alturas del personaje que no deben quedar tapadas. */
const SIGHT = [0.35, 0.65, 0.95];
/** Cuánto hay que tapar para que valga la pena: medio cuerpo. Un banco delante de los pies no molesta. */
export const HIDDEN = 2;
const MARGIN = 0.02;
/** Segundos tapado antes de aclararse, y despejado antes de volver: al pasar de largo nada parpadea. */
const HOLD = { hide: 0.14, show: 0.3 };
/** Farolas, letreros y troncos sueltos: finos, no llegan a esconder a nadie. */
const THIN = 0.34;
/** En una charla o al enfocar algo, casi invisible: ahí lo que importa es la cara de quien habla. */
export const CLEAR_ALPHA = 0.1;
/** Algo que hay que ver: desde dónde y hacia qué cámara. */
export interface Sight { from: Point; dir: Point; reach: number }
export interface Tall { boxes: THREE.Box3[]; bound: THREE.Box3 }
/** Vista de binoculares: desde dónde, hacia dónde, cuánto abarca y hasta dónde estorba un árbol. */
export interface Spy { from: Point; rays: Point[]; reach: number }
interface Item extends Tall {
  geometry: THREE.BufferGeometry; start: number; index: THREE.TypedArray; alpha: number; wait: number; thin: boolean;
  veil: THREE.Mesh | null;
  ghost: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial> | null; tree: boolean;
}
export interface Point { x: number; y: number; z: number }

/** ¿Alguna pieza se cruza entre el personaje y la cámara? `reach`: distancia a la cámara. */
export function covers(item: Tall, from: Point, dir: Point, reach: number, heights: readonly number[] = SIGHT, need = 1): boolean {
  // Descarte rápido: lo que queda más lejos que la cámara no puede tapar.
  const { min, max } = item.bound;
  if (min.x - from.x > reach + MARGIN || from.x - max.x > reach + MARGIN || min.z - from.z > reach + MARGIN || from.z - max.z > reach + MARGIN) return false;
  let hidden = 0;
  for (const h of heights) {
    const crosses = (box: THREE.Box3) => {
      let enter = 0.05;
      let leave = reach;
      for (const axis of ["x", "y", "z"] as const) {
        const o = from[axis] + (axis === "y" ? h : 0);
        const lo = box.min[axis] - MARGIN - o;
        const hi = box.max[axis] + MARGIN - o;
        const d = dir[axis];
        if (Math.abs(d) < 1e-5) { if (lo > 0 || hi < 0) return false; continue; }
        enter = Math.max(enter, Math.min(lo / d, hi / d));
        leave = Math.min(leave, Math.max(lo / d, hi / d));
      }
      return enter < leave;
    };
    if (crosses(item.bound) && item.boxes.some(crosses) && ++hidden >= need) return true;
  }
  return false;
}

/** Mirada al centro y a los lados, para que un tronco en el borde no se cuele. `spread` en radianes. */
export function spyRays(yaw: number, pitch: number, spread: number): Point[] {
  return [[0, 0], [1, 0], [-1, 0], [0.5, -0.5], [-0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => {
    const [y, p] = [yaw + a * spread, pitch + b * spread];
    return { x: Math.sin(y) * Math.cos(p), y: Math.sin(p), z: Math.cos(y) * Math.cos(p) };
  });
}
export const spied = (item: Tall, spy: Spy) => spy.rays.some((ray) => covers(item, spy.from, ray, spy.reach, [0]));

const VEIL = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true });

export class SeeThrough {
  private items: Item[] = [];
  constructor(private parent: THREE.Object3D, private shadows: boolean) {}

  /** `start` y `count`: tramo del índice de `geometry` que ocupa el elemento. Las cajas van a su altura de verdad; `ground`, la del suelo que pisa. */
  add(geometry: THREE.BufferGeometry, start: number, count: number, boxes: THREE.Box3[], tree = false, ground = 0) {
    const bound = boxes.reduce((all, box) => all.union(box), new THREE.Box3());
    if (bound.max.y - ground < 1.05) return;
    this.items.push({ geometry, start, index: geometry.index!.array.slice(start, start + count), boxes, bound, alpha: 1, wait: 0, veil: null, ghost: null, tree, thin: Math.max(bound.max.x - bound.min.x, bound.max.z - bound.min.z) < THIN });
  }

  /** `dir` va del personaje a la cámara. Sin `on`, todo vuelve a ser sólido. Con `spy`, los árboles que estorban desaparecen del todo. `using`: el mueble que se usa, siempre a la vista. */
  update(dt: number, from: Point, dir: Point, reach: number, on: boolean, spy: Spy | null = null, watch: readonly Sight[] = [], using: { x: number; z: number } | null = null) {
    // Con alguien en foco, estorba cualquier cosa que lo roce, también lo fino.
    const strict = watch.length > 0;
    for (const item of this.items) {
      const mine = !!using && using.x > item.bound.min.x && using.x < item.bound.max.x && using.z > item.bound.min.z && using.z < item.bound.max.z && !item.tree;
      const over = !spy && on && !mine && (strict ? covers(item, from, dir, reach) || watch.some((w) => covers(item, w.from, w.dir, w.reach)) : !item.thin && covers(item, from, dir, reach, SIGHT, HIDDEN));
      // Aguanta un instante en cada sentido antes de cambiar de idea.
      item.wait = over ? Math.min(HOLD.hide, Math.max(0, item.wait) + dt) : item.wait > 0 && item.alpha < 1 ? item.wait - dt * (HOLD.hide / HOLD.show) : 0;
      const goal = spy ? item.tree && spied(item, spy) ? 0 : 1 : over ? item.wait >= HOLD.hide || item.alpha < 1 ? strict ? CLEAR_ALPHA : GHOST_ALPHA : 1 : item.wait > 0 ? Math.min(GHOST_ALPHA, item.alpha) : 1;
      if (goal === 1 && item.alpha === 1) continue;
      item.alpha += (goal - item.alpha) * Math.min(1, dt * 7);
      if (goal === 1 && item.alpha > 0.97) item.alpha = 1;
      if (item.alpha === 1) { this.solid(item); continue; }
      item.ghost ??= this.haunt(item);
      item.ghost.material.opacity = item.alpha < 0.03 ? 0 : item.alpha;
    }
  }

  private write(item: Item, indices: THREE.TypedArray | null) {
    const index = item.geometry.index!;
    if (indices) index.array.set(indices, item.start); else index.array.fill(0, item.start, item.start + item.index.length);
    index.addUpdateRange(item.start, item.index.length);
    index.needsUpdate = true;
  }
  private haunt(item: Item) {
    this.write(item, null);
    const geometry = new THREE.BufferGeometry();
    for (const [name, attribute] of Object.entries(item.geometry.attributes)) geometry.setAttribute(name, attribute);
    geometry.setIndex(new THREE.BufferAttribute(item.index, 1));
    geometry.boundingSphere = item.bound.getBoundingSphere(new THREE.Sphere());
    const ghost = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
    ghost.castShadow = this.shadows;
    ghost.renderOrder = 5;
    this.parent.add(ghost);
    // Primero solo profundidad: así se ve un cristal limpio y no las tripas del mueble.
    const veil = new THREE.Mesh(geometry, VEIL);
    veil.renderOrder = 4;
    this.parent.add(veil);
    item.veil = veil;
    return ghost;
  }
  private solid(item: Item) {
    if (!item.ghost) return;
    this.write(item, item.index);
    item.ghost.removeFromParent();
    item.veil?.removeFromParent(); item.veil = null;
    item.ghost.material.dispose();
    // Los vértices son de la malla grande: se sueltan antes de liberar.
    for (const name of Object.keys(item.ghost.geometry.attributes)) item.ghost.geometry.deleteAttribute(name);
    item.ghost.geometry.dispose();
    item.ghost = null;
  }

  dispose() {
    for (const item of this.items) this.solid(item);
    this.items = [];
  }
}
