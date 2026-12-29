import * as THREE from "three";
import type { Builder } from "./builder";
import { landPathDistance } from "../world/campLands";
import type { FaunaGround } from "../actors/faunaLife";

/** La fiesta del Forestal: pancarta, banderines y faroles cuando el bosque ya no se tala. */
const HALF = 1.9;
/** De cara a la cámara, que mira desde +x y +z. */
export const PARTY_TURN = Math.PI / 4;
const along = (x: number, z: number, s: number) => ({ x: x + Math.cos(PARTY_TURN) * s, z: z - Math.sin(PARTY_TURN) * s });
export const partyPosts = (at: { x: number; z: number }) => [-HALF, HALF].map((s) => along(at.x, at.z, s));

/** El primer claro donde cabe la pancarta, buscando desde el centro del campamento. */
export function partySpot(ground: FaunaGround): { x: number; z: number } | null {
  for (let r = 3; r < 18; r += 0.5) for (let i = 0; i < 24; i++) {
    const x = Math.cos(i * Math.PI / 12) * r;
    const z = Math.sin(i * Math.PI / 12) * r;
    const ok = [-2.3, -1.2, 0, 1.2, 2.3].every((s) => {
      const p = along(x, z, s);
      return !ground.blocked(p.x, p.z, 0.4) && ground.water(p.x, p.z) > 0.7 && landPathDistance(p.x, p.z) > 0.9 && ground.busy.every((b) => Math.hypot(b.x - p.x, b.z - p.z) > 1.9);
    });
    if (ok) return { x, z };
  }
  return null;
}

const FLAGS = ["#e2543f", "#f2c65a", "#3f8f8a", "#7ba352", "#8b6fae"];
export class ForestParty {
  readonly root = new THREE.Group();
  private sway: THREE.Object3D[] = [];
  private texture: THREE.CanvasTexture;
  private board: THREE.MeshBasicMaterial;
  private plane = new THREE.PlaneGeometry(3.3, 0.82);

  constructor(b: Builder, parent: THREE.Object3D, readonly at: { x: number; z: number }) {
    const g = this.root;
    g.userData.dynamic = true;
    g.position.set(at.x, 0.04, at.z);
    g.rotation.y = PARTY_TURN;
    parent.add(g);
    for (const s of [-1, 1]) {
      b.cylinder(g, s * HALF, 1.25, 0, 0.07, 2.5, "#8a5f3c");
      b.sphere(g, s * HALF, 2.56, 0, 0.12, "#f2c65a");
      // Globos atados al poste.
      for (const [i, [dx, y]] of ([[0.28, 2.05], [0.08, 2.3], [-0.16, 2.02]] as const).entries()) {
        const float = new THREE.Group();
        float.position.set(s * (HALF + 0.12), 1.2, 0.08);
        g.add(float);
        b.tube(float, [[0, 0, 0], [dx * 0.4, (y - 1.2) * 0.5, 0.02], [dx, y - 1.34, 0.04]], 0.008, "#fff3dc");
        b.sphere(float, dx, y - 1.18, 0.04, 0.17, FLAGS[(i + (s > 0 ? 2 : 0)) % FLAGS.length], 1.15);
        this.sway.push(float);
      }
    }
    // Cuerda de banderines, combada entre los dos postes.
    const sag = (k: number) => 2.45 - Math.sin(k * Math.PI) * 0.34;
    b.tube(g, Array.from({ length: 9 }, (_, i): [number, number, number] => [-HALF + i / 8 * HALF * 2, sag(i / 8), 0]), 0.012, "#fff3dc");
    for (let i = 0; i < 11; i++) {
      const k = (i + 0.7) / 12.4;
      const flag = b.taper(g, -HALF + k * HALF * 2, sag(k) - 0.13, 0, 0.012, 0.11, 0.24, FLAGS[i % FLAGS.length], 3);
      flag.scale.z *= 0.18;
      this.sway.push(flag);
    }
    const canvas = document.createElement("canvas");
    canvas.width = 660;
    canvas.height = 164;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#fff6e0"; c.fillRect(0, 0, 660, 164);
    c.fillStyle = "#4f8a5a"; c.fillRect(0, 0, 660, 14); c.fillRect(0, 150, 660, 14);
    c.fillStyle = "#b5452f"; c.textAlign = "center"; c.textBaseline = "middle"; c.font = "900 62px Nunito, sans-serif";
    c.fillText("¡EL BOSQUE SE QUEDA!", 330, 86, 610);
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.board = new THREE.MeshBasicMaterial({ map: this.texture, side: THREE.DoubleSide });
    const cloth = new THREE.Mesh(this.plane, this.board);
    cloth.position.set(0, 1.42, 0.02);
    g.add(cloth);
  }
  /** `light`: pinta el resplandor de los faroles. */
  update(t: number, light: (x: number, y: number, z: number, size: number, alpha: number) => void) {
    this.sway.forEach((o, i) => { o.rotation.z = Math.sin(t * 1.5 + i * 1.3) * 0.09; });
    for (const p of partyPosts(this.at)) light(p.x, 2.6, p.z, 0.9, 0.22 + Math.sin(t * 2.2 + p.x) * 0.05);
  }
  dispose() { this.root.removeFromParent(); this.texture.dispose(); this.board.dispose(); this.plane.dispose(); }
}
