import * as THREE from "three";
import type { LevelDef } from "./level";

/**
 * Techos y remate de los muros. En la vista isométrica no existen: solo se
 * enseñan cuando se juega desde dentro (hombro, primera o tercera persona).
 */
export type RoofStyle = "office" | "wood" | "tent" | "hall" | "foundry";
export const CEILING = { hall: 3.6, foundry: 5.4, office: 2.75, wood: 2.8, tent: 2.75, /** Alto de la lona en los costados. */ eave: 1.45 } as const;

/** Alto máximo de la cámara bajo ese techo. La lona baja hacia los costados. */
export const cameraTop = (style: RoofStyle, width: number, depth = Infinity) => (x: number, z = 0): number => (Math.abs(x) > width / 2 || Math.abs(z) > depth / 2 ? Infinity :
  style === "tent" ? CEILING.eave + (CEILING.tent - CEILING.eave) * Math.max(0, 1 - Math.abs(x) / (width / 2)) - 0.3 : CEILING[style] - 0.3);

export class Ceiling {
  readonly group = new THREE.Group();
  private junk: Array<{ dispose: () => void }> = [];

  constructor(level: LevelDef, readonly style: RoofStyle, wallHeight: number) {
    this.group.visible = false;
    const { palette } = level;
    // Con terreno alrededor, el techo cubre solo el edificio.
    const { w, d } = level.hull ?? { w: level.width, d: level.depth };
    const top = style === "tent" ? CEILING.eave : CEILING[style];
    const lift: Array<[number, number, number, number, number, number]> = [];
    const bands: typeof lift = [];
    const nave = style === "hall" || style === "foundry";
    for (const wall of level.walls) {
      const tall = wall.h ?? wallHeight;
      if (Math.abs(wall.x) > w / 2 + 0.3 || Math.abs(wall.z) > d / 2 + 0.3) continue;
      // En las naves, las mamparas de dentro no llegan al techo.
      if (nave && Math.abs(wall.x) < w / 2 - 0.5 && Math.abs(wall.z) < d / 2 - 0.5) continue;
      // Umbrales y cristales bajos se quedan como están.
      if (tall < 0.3) continue;
      lift.push([wall.x, (tall + top) / 2, wall.z, wall.w, top - tall, wall.d]);
      if (style !== "tent") bands.push([wall.x, top - 0.09, wall.z, wall.w + 0.05, 0.16, wall.d + 0.05]);
    }
    this.boxes(lift, palette.wall);
    this.boxes(bands, palette.wallTrim);
    if (style === "tent") {
      const rise = CEILING.tent - top;
      const half = w / 2 + 0.1;
      const slope = Math.hypot(half, rise);
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
        const mesh = this.box(slope, 0.05, d / 6 + 0.01, i % 2 ? palette.wallTrim : palette.wall);
        mesh.position.set(s * half / 2, top + rise / 2, -d / 2 + (i + 0.5) * d / 6);
        mesh.rotation.z = -s * Math.atan2(rise, half);
      }
      // Hastiales: triángulos que cierran delante y detrás.
      const shape = new THREE.Shape([new THREE.Vector2(-half, 0), new THREE.Vector2(half, 0), new THREE.Vector2(0, rise)]);
      const gable = this.keep(new THREE.ShapeGeometry(shape));
      for (const s of [-1, 1]) { const mesh = new THREE.Mesh(gable, this.paint(palette.wall, true)); mesh.position.set(0, top, s * d / 2); this.group.add(mesh); }
      const ridge = this.box(0.09, 0.09, d, "#8a6242"); ridge.position.set(0, CEILING.tent - 0.07, 0);
    } else if (nave) {
      // Lucernarios translúcidos entre cerchas: la nave se ve amplia y con luz de día.
      const steel = style === "hall" ? "#8f9bab" : "#4a4248";
      this.box(w + 0.3, 0.1, d + 0.3, style === "hall" ? "#e6ebf0" : "#6e5a55").position.set(0, top + 0.05, 0);
      const n = Math.round(w / 6);
      const beams: typeof lift = [], lights: typeof lift = [], lamps: typeof lift = [];
      for (let i = 0; i <= n; i++) beams.push([-w / 2 + i * w / n, top - 0.16, 0, 0.2, 0.32, d]);
      for (const z of [-d / 4, d / 4]) beams.push([0, top - 0.1, z, w, 0.14, 0.14]);
      for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; if (i % 2) lights.push([x, top - 0.01, 0, 1.7, 0.03, d * 0.86]); else for (const z of [-d * 0.36, -d * 0.12, d * 0.12, d * 0.36]) lamps.push([x, top - 0.28, z, 0.34, 0.08, 1.8]); }
      this.boxes(beams, steel);
      this.boxes(lights, style === "hall" ? "#cfeaf7" : "#f2b98a", true);
      this.boxes(lamps, "#fffbe8", true);
    } else if (style === "wood") {
      this.box(w + 0.3, 0.1, d + 0.3, "#c99a66").position.set(0, top + 0.05, 0);
      this.boxes(Array.from({ length: Math.round(w / 1.6) }, (_, i, n = Math.round(w / 1.6)) => [-w / 2 + (i + 0.5) * w / n, top - 0.08, 0, 0.18, 0.18, d]), "#8a5a38");
      this.boxes([[0, top - 0.2, 0, w, 0.16, 0.22]], "#7a4b30");
    } else {
      this.box(w + 0.3, 0.1, d + 0.3, "#f1ece0").position.set(0, top + 0.05, 0);
      // Perfiles de las placas y una luminaria por sala.
      const grid: typeof lift = [];
      for (let x = -w / 2 + 1.3; x < w / 2; x += 1.3) grid.push([x, top - 0.006, 0, 0.035, 0.016, d]);
      for (let z = -d / 2 + 1.3; z < d / 2; z += 1.3) grid.push([0, top - 0.006, z, w, 0.016, 0.035]);
      this.boxes(grid, "#cfc8b8");
      const lamps: typeof lift = level.rooms.flatMap((r): typeof lift => {
        const [cx, cz] = [(r.x0 + r.x1) / 2, (r.z0 + r.z1) / 2];
        return [-1, 1].map((s) => [cx + s * Math.min(1.3, (r.x1 - r.x0) / 4), top - 0.03, cz, 0.5, 0.05, 1.2]);
      });
      this.boxes(lamps, "#fffbe8", true);
    }
  }

  private keep<T extends { dispose: () => void }>(item: T): T { this.junk.push(item); return item; }
  private paint(color: string, both = false) { return this.keep(new THREE.MeshLambertMaterial({ color, side: both ? THREE.DoubleSide : THREE.FrontSide, emissive: color, emissiveIntensity: 0.16 })); }
  private box(w: number, h: number, d: number, color: string) {
    const mesh = new THREE.Mesh(this.keep(new THREE.BoxGeometry(w, h, d)), this.paint(color));
    this.group.add(mesh);
    return mesh;
  }
  /** Muchas cajas de un color en un solo dibujo. */
  private boxes(list: Array<[number, number, number, number, number, number]>, color: string, glow = false) {
    if (!list.length) return;
    const material = glow ? this.keep(new THREE.MeshBasicMaterial({ color })) : this.paint(color);
    const mesh = new THREE.InstancedMesh(this.keep(new THREE.BoxGeometry(1, 1, 1)), material, list.length);
    const m = new THREE.Matrix4();
    list.forEach(([x, y, z, w, h, d], i) => mesh.setMatrixAt(i, m.makeScale(w, h, d).setPosition(x, y, z)));
    mesh.frustumCulled = false;
    this.group.add(this.keep(mesh));
  }
  dispose() { this.group.removeFromParent(); for (const item of this.junk) item.dispose(); }
}
