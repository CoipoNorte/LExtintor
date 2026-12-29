import * as THREE from "three";
import { geo, Kit, spin } from "./rat";
import type { Suit } from "./wardrobe";

/** Volumen de los trajes de fantasía, a la espalda y por detrás de la botella. */
export type Flair = "capa" | "alas" | "dragon" | "dino" | "propulsor";
type V3 = [number, number, number];
const tube = (kit: Kit, points: V3[], radius: number, color: string) => {
  const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p))), 18, radius, 8);
  kit.push(g, color); g.dispose();
};
/** Paño con pliegues y forro: nace de los hombros, rodea la botella y se ondula abajo. */
function cape(kit: Kit, outer: string, lining: string) {
  const COLS = 28, ROWS = 7;
  const at = (c: number, r: number, gap: number): V3 => {
    const u = c / COLS * 2 - 1, v = r / ROWS, fold = Math.cos(u * Math.PI * 3.5) * 0.024 * v * v;
    const a = u * (1.02 - 0.14 * v), out = 0.265 + 0.075 * v + fold - gap;
    return [Math.sin(a) * out * 0.98, 0.53 - 0.44 * v + Math.abs(u) ** 2 * 0.05 * v + fold * 0.6, -0.135 - Math.cos(a) * out];
  };
  for (const [gap, color] of [[0, outer], [0.012, lining]] as const) {
    const xyz: number[] = [], faces: number[] = [];
    for (let r = 0; r <= ROWS; r++) for (let c = 0; c <= COLS; c++) {
      xyz.push(...at(c, r, gap));
      if (r === ROWS || c === COLS) continue;
      const a = r * (COLS + 1) + c, b = a + 1, d = a + COLS + 1, e = d + 1;
      faces.push(...(gap ? [a, d, b, b, d, e] : [a, b, d, b, e, d]));
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(xyz, 3)); g.setIndex(faces); g.computeVertexNormals();
    kit.push(g, color); g.dispose();
  }
  tube(kit, [[-0.2, 0.52, -0.24], [-0.16, 0.5, 0.02], [-0.06, 0.47, 0.19], [0.06, 0.47, 0.19], [0.16, 0.5, 0.02], [0.2, 0.52, -0.24]], 0.022, lining);
  kit.add(geo.sphere, "#f2d27a", [0, 0.465, 0.205], [0.035, 0.035, 0.02]);
}
/** Cola con púas que apoya cerca del suelo. */
function tail(kit: Kit, skin: string, spike: string) {
  for (const [i, r] of [0.13, 0.11, 0.09, 0.07, 0.048, 0.026].entries()) {
    const z = -0.27 - i * 0.085, y = 0.15 - Math.sin(i / 5 * Math.PI) * 0.06 + i * 0.012;
    kit.add(geo.sphere, skin, [0, y, z], [r, r * 0.92, 0.085]);
    if (i < 5) kit.add(geo.tuft, spike, [0, y + r * 0.92 + 0.02, z], [0.032, 0.08, 0.032]);
  }
}
export function suitFlair({ flair, cloth, dark, trim, scarf }: Suit): THREE.BufferGeometry | null {
  if (!flair) return null;
  const kit = new Kit();
  if (flair === "capa") cape(kit, scarf, trim);
  if (flair === "dino") tail(kit, cloth, trim);
  if (flair === "dragon") tail(kit, cloth, trim);
  if (flair === "alas") for (const s of [-1, 1]) {
    kit.add(geo.sphere, scarf, [s * 0.27, 0.5, -0.37], [0.2, 0.11, 0.014], [0, s * 0.35, s * 0.5]);
    kit.add(geo.sphere, trim === scarf ? dark : "#dff2fa", [s * 0.22, 0.32, -0.38], [0.14, 0.08, 0.012], [0, s * 0.35, s * -0.35]);
  }
  if (flair === "dragon") for (const s of [-1, 1]) {
    // Ala de murciélago: tres dedos y su membrana.
    const at = (x: number, y: number): V3 => [s * x, y, -0.36 - x * 0.18];
    const shape = new THREE.Shape([[0.08, 0.34], [0.2, 0.62], [0.5, 0.7], [0.47, 0.52], [0.38, 0.45], [0.33, 0.31], [0.22, 0.32], [0.14, 0.2]].map(([x, y]) => new THREE.Vector2(s * x, y)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.014, bevelEnabled: false }), p = g.getAttribute("position");
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 0.367 - Math.abs(p.getX(i)) * 0.18);
    g.computeVertexNormals(); kit.push(g, trim); g.dispose();
    tube(kit, [at(0.08, 0.34), at(0.2, 0.62), at(0.5, 0.7)], 0.018, dark);
    tube(kit, [at(0.2, 0.62), at(0.34, 0.5), at(0.36, 0.36)], 0.012, dark);
    tube(kit, [at(0.2, 0.62), at(0.2, 0.45), at(0.16, 0.24)], 0.012, dark);
  }
  if (flair === "propulsor") for (const s of [-1, 1]) {
    const pod = spin([[0, -0.17], [0.05, -0.17], [0.062, -0.12], [0.062, 0.1], [0.04, 0.16], [0, 0.19]], 16);
    kit.push(pod, cloth, new THREE.Matrix4().makeTranslation(s * 0.165, 0.36, -0.31)); pod.dispose();
    kit.add(geo.cylinder, trim, [s * 0.165, 0.4, -0.31], [0.066, 0.03, 0.066]);
    kit.add(geo.cylinder, dark, [s * 0.165, 0.175, -0.31], [0.045, 0.04, 0.045]);
    kit.add(geo.tuft, "#ffb43a", [s * 0.165, 0.1, -0.31], [0.036, 0.12, 0.036], [Math.PI, 0, 0]);
    kit.add(geo.tuft, "#fff1b0", [s * 0.165, 0.12, -0.31], [0.018, 0.07, 0.018], [Math.PI, 0, 0]);
  }
  return kit.bake();
}
