import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureKind, WallDef, WallDress } from "../world/levelTypes";
import type { Look } from "../render/mergeSolid";

/** Qué lleva corteza y qué lleva piedra. Lo que no está aquí se queda liso. */
const WOODEN: ReadonlySet<FurnitureKind> = new Set<FurnitureKind>(["log", "stump", "tree", "pine", "bigpine", "oak", "araucaria", "fruittree", "driftwood", "cabin", "lodge", "crossing", "hop", "signpost", "vine", "well", "rowboat", "canoe", "arch", "scarecrow"]);
const STONY: ReadonlySet<FurnitureKind> = new Set<FurnitureKind>(["rock", "stones", "well", "campfire", "lodge", "belltower", "lighthouse", "altar", "woodoven", "forgefire", "windmill"]);
const hsl = { h: 0, s: 0, l: 0 };
const wear = (g: THREE.Object3D, from: number, pick: (mesh: THREE.Mesh) => Look | undefined) => {
  for (const part of g.children.slice(from)) part.traverse((o) => { if (o instanceof THREE.Mesh && o.userData.paint === undefined && o.material instanceof THREE.MeshLambertMaterial) { const look = pick(o); if (look) o.userData.look = look; } });
};
/** Da a cada pieza su materia por el color: lo pardo es madera; lo gris, piedra. */
export function dressPiece(g: THREE.Object3D, kind: FurnitureKind, from: number) {
  const [wood, stone] = [WOODEN.has(kind), STONY.has(kind)];
  if (!wood && !stone) return;
  wear(g, from, (mesh) => {
    (mesh.material as THREE.MeshLambertMaterial).color.getHSL(hsl, THREE.SRGBColorSpace);
    if (wood && hsl.h > 0.035 && hsl.h < 0.125 && hsl.s > 0.16 && hsl.s < 0.62 && hsl.l < 0.66) return "bark";
    return stone && hsl.s < 0.2 && hsl.l > 0.3 && hsl.l < 0.86 ? "stone" : undefined;
  });
}
const LOOKS: Partial<Record<WallDress["style"], Look>> = { stone: "stone", wood: "bark", marble: "marble" };
/** Viste un muro ya levantado (`from`: su primera pieza). El mármol lleva zócalo, cornisa y paneles con filete dorado. */
export function dressWall(b: Builder, g: THREE.Object3D, wall: WallDef, tall: number, dress: WallDress | undefined, trim: string, from: number) {
  const look = dress && LOOKS[dress.style];
  if (!look) return;
  g.children[from].userData.look = look;
  if (dress.style !== "marble") return;
  const side = wall.d > wall.w, long = side ? wall.d : wall.w, thick = side ? wall.w : wall.d;
  if (long < 0.7 || tall < 0.5) return;
  const frame = new THREE.Group();
  frame.position.set(wall.x, 0, wall.z); frame.rotation.y = side ? Math.PI / 2 : 0; g.add(frame);
  b.box(frame, 0, 0.055, 0, long + 0.05, 0.11, thick + 0.07, trim, false);
  b.box(frame, 0, tall - 0.05, 0, long + 0.04, 0.05, thick + 0.05, "#d2a53c", false);
  const n = Math.max(1, Math.round(long / 1.5)), wide = long / n - 0.26, [low, high] = [0.2, tall - 0.15];
  if (wide < 0.3 || high - low < 0.2) return;
  for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
    const x = (i + 0.5) / n * long - long / 2, z = s * (thick / 2 + 0.008);
    for (const y of [low, high]) b.box(frame, x, y, z, wide, 0.024, 0.02, "#d2a53c", false);
    for (const k of [-1, 1]) b.box(frame, x + k * (wide / 2 - 0.012), (low + high) / 2, z, 0.024, high - low, 0.02, "#d2a53c", false);
  }
}
