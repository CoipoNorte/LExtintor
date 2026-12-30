import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind, LevelDef } from "../world/levelTypes";
import { blockText } from "./downtownFurniture";

/** Puertas de las propiedades y bodegas numeradas. */
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const [CREAM, WOOD, DARK, GOLD] = ["#fff6e4", "#a8744a", "#33343a", "#f2c14e"];
const JOY = ["#e8745a", "#f2b53a", "#6fae5c", "#4f9fc9", "#9b7fc9", "#e58fb0"];
/** Cortina metálica con su número: `variant` es el número pintado. */
const bodega: Build = (b, g, f) => {
  const { w, h, d } = f, color = JOY[f.variant % 6];
  b.soft(g, 0, h / 2, -d * 0.1, w, h, d * 0.8, "#e9e4da", 0.05);
  b.soft(g, 0, h * 0.93, d * 0.32, w, h * 0.14, d * 0.36, color, 0.05);
  for (let i = 0; i < 8; i++) b.soft(g, 0, 0.1 + i * h * 0.105, d * 0.32, w * 0.8, h * 0.1, 0.07, color, 0.03);
  for (const s of [-1, 1]) b.soft(g, s * w * 0.45, h * 0.43, d * 0.34, w * 0.09, h * 0.86, 0.14, "#c9c2b6", 0.03);
  b.soft(g, 0, h * 0.56, d * 0.42, w * 0.44, h * 0.24, 0.04, CREAM, 0.04);
  blockText(b, g, String(f.variant).padStart(2, "0"), 0, h * 0.56, d * 0.42 + 0.03, w * 0.3, h * 0.15, DARK);
  b.soft(g, 0, 0.17, d * 0.42, 0.3, 0.07, 0.06, DARK, 0.02);
  b.sphere(g, w * 0.38, h * 0.28, d * 0.46, 0.075, GOLD);
};
/** Puerta de casa con marco, mirilla, farol y felpudo. */
const homedoor: Build = (b, g, f) => {
  const { w, h } = f, [door, mat] = [["#3f7f8f", "#f2c14e"], ["#b8542f", "#6f9c4e"], ["#2f7f8a", "#f2b53a"], ["#5a3a78", "#d9b25a"]][f.variant % 4];
  b.soft(g, 0, h / 2, 0, w, h, 0.2, CREAM, 0.05); b.soft(g, 0, h * 0.47, 0.08, w * 0.76, h * 0.9, 0.12, door, 0.05);
  for (const y of [0.26, 0.68]) b.soft(g, 0, h * y, 0.15, w * 0.52, h * 0.28, 0.03, mat, 0.03);
  b.sphere(g, w * 0.28, h * 0.45, 0.19, 0.06, GOLD); b.sphere(g, 0, h * 0.86, 0.16, 0.035, DARK);
  b.soft(g, 0, 0.03, 0.62, w * 0.86, 0.04, 0.55, mat, 0.02); b.soft(g, 0, 0.045, 0.62, w * 0.66, 0.04, 0.38, CREAM, 0.02);
  b.cylinder(g, w * 0.62, h * 0.86, 0.12, 0.05, 0.16, WOOD); b.sphere(g, w * 0.62, h * 0.76, 0.14, 0.1, "#ffe2a0");
};
export const ESTATE_FURNITURE: Partial<Record<FurnitureKind, Build>> = { bodega, homedoor };

/** Pone en la pared del fondo de un interior la puerta de una propiedad. */
export function withHomeDoor(level: LevelDef, id: string, name: string, x: number, variant: number, unit?: number): LevelDef {
  const z = -level.depth / 2 + 0.42;
  level.furniture.push({ id: `door-${id}`, kind: unit ? "bodega" : "homedoor", x, z, w: unit ? 2.2 : 1.2, d: unit ? 0.6 : 0.3, h: 2, rot: 0, room: 0, burnable: false, variant: unit ?? variant });
  level.doors = [...(level.doors ?? []), { x, z: z + 1, label: name, to: `home:${id}` }];
  return level;
}
