import type * as THREE from "three";
import { dressPiece } from "../look/materials";
import type { Builder } from "../render/builder";
import type { FurnitureDef } from "../world/levelTypes";
import { buildFruit } from "./landFurniture";

type Kind = "birch" | "bloom" | "fruit" | "oak";
interface Look { kind: Kind; /** Cuál de los dos colores de copa o de tronco. */ tint: number; leaf: number; fruit: number; nest: boolean }
/** Ancho del molde, y cuánto puede estirarse a lo alto. */
const WIDE = 0.95, STEP = 0.16;

function draw(b: Builder, g: THREE.Object3D, w: number, h: number, { kind, tint, leaf: tone, fruit, nest }: Look) {
  const r = w * 1.1;
  if (kind === "birch") {
    // Abedul: tronco claro con marcas y copa alta y ovalada.
    b.taper(g, 0, h * 0.33, 0, 0.12, 0.085, h * 0.66, "#efe6d4", 10);
    for (const [y, a] of [[0.14, 0.4], [0.27, 1.5], [0.4, 0.8]]) b.box(g, Math.sin(a) * 0.09, h * y, Math.cos(a) * 0.09, 0.1, 0.028, 0.05, "#5b4b41", false).rotation.y = a;
    const [lo, hi] = [["#9dba5a", "#bcd277"], ["#e0b04a", "#f2cd6e"]][tint];
    b.sphere(g, 0, h * 0.78, 0, r * 0.74, lo, 1.4);
    b.sphere(g, r * 0.3, h * 0.94, r * 0.24, r * 0.46, hi, 1.25);
    b.sphere(g, -r * 0.32, h * 0.7, r * 0.3, r * 0.42, hi, 1.15);
    return;
  }
  const [trunk, root] = [["#7a5638", "#64442c"], ["#8a6242", "#6e4b32"]][kind === "bloom" ? 0 : tone % 2];
  b.taper(g, 0, h * 0.32, 0, 0.2 + w * 0.05, 0.12 + w * 0.03, h * 0.64, trunk, 10);
  for (const a of [0.5, 2.6, 4.7]) b.taper(g, Math.cos(a) * 0.2, 0.08, Math.sin(a) * 0.2, 0.12, 0.03, 0.2, root, 6).rotation.set(-Math.sin(a) * 0.7, 0, Math.cos(a) * 0.7);
  if (kind === "bloom") {
    // En flor: nube rosa o blanca, con pétalos caídos alrededor.
    const [lo, hi] = [["#eba3b5", "#f8c6d0"], ["#f3dfe0", "#fff6f2"]][tint];
    b.sphere(g, 0, h * 0.78, 0, r * 0.88, lo, 0.8);
    b.sphere(g, r * 0.55, h * 0.84, r * 0.2, r * 0.56, hi, 0.85);
    b.sphere(g, -r * 0.5, h * 0.82, r * 0.28, r * 0.52, hi, 0.85);
    for (let i = 0; i < 6; i++) b.sphere(g, Math.cos(i * 2.4) * (0.4 + i * 0.09), 0.08, Math.sin(i * 2.4) * (0.4 + i * 0.09), 0.045, hi, 0.25);
    return;
  }
  const leaf = ["#4f7a3f", "#5c8a48", "#3f6b39", "#6b9450"][tone], light = ["#6f9b55", "#7aaa5f", "#5c8a48", "#86b069"][tone];
  b.sphere(g, 0, h * 0.78, 0, r, leaf, 0.86);
  b.sphere(g, r * 0.5, h * 0.9, r * 0.2, r * 0.62, light, 0.9);
  if (kind === "fruit") {
    // Frutal, con la fruta a la vista de la cámara.
    for (const [x, y, z] of [[0.5, 0.62, 0.78], [-0.1, 0.72, 0.98], [0.9, 0.7, 0.4], [-0.55, 0.86, 0.72], [0.62, 0.98, 0.74]]) buildFruit(b, g, x * r, h * y, z * r, fruit);
    return;
  }
  // Roble frondoso, a veces con nido.
  b.sphere(g, -r * 0.55, h * 0.86, -r * 0.1, r * 0.6, light, 0.92);
  if (!nest) return;
  b.taper(g, r * 0.2, h * 0.79 + r * 0.72, r * 0.5, 0.11, 0.17, 0.1, "#8f6a44", 9);
  for (const x of [-0.05, 0.05]) b.sphere(g, r * 0.2 + x, h * 0.79 + r * 0.72 + 0.06, r * 0.5, 0.05, "#bfe0e6", 1.2);
}

/**
 * Los árboles corrientes: abedul, en flor, frutal y roble. Salen de molde y no
 * se giran, para que la fruta siga de cara a la cámara. `fruit` viene de
 * `treeFruit`: lo que se ve en la copa es lo que se cosecha.
 */
export function buildCommonTree(b: Builder, g: THREE.Object3D, f: FurnitureDef, roll: (n: number) => number, fruit: number | null) {
  const species = roll(1), kind: Kind = fruit !== null ? "fruit" : species < 0.24 ? "birch" : species < 0.42 ? "bloom" : "oak";
  const plain = kind === "birch" || kind === "bloom";
  const look: Look = { kind, tint: plain ? Math.floor(roll(2) * 2) : 0, leaf: plain ? 0 : f.variant % 4, fruit: fruit ?? 0, nest: kind === "oak" && roll(4) < 0.35 };
  const h = WIDE * Math.exp(Math.round(Math.log(f.h / f.w) / STEP) * STEP);
  const mesh = b.stamp(g, `tree|${kind}|${look.tint}|${look.leaf}|${look.fruit}|${look.nest}|${h.toFixed(2)}`, (into) => { draw(b, into, WIDE, h, look); dressPiece(into, "tree", 0); });
  mesh.scale.set(f.w / WIDE, f.h / h, f.w / WIDE);
}
