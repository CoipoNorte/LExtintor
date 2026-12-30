import { biomeOf } from "./biomes";
import type { FurnitureDef, LevelDef } from "./levelTypes";
import { LOOKS } from "../sites/venueLooks";

/**
 * El dibujo del mapa: calles, techos con nombre, árboles y agua, sacado de los
 * propios objetos del nivel para que el plano y el mundo digan siempre lo mismo.
 */
export interface PlanBuild { x: number; z: number; w: number; d: number; color: string; name?: string; door?: number }
export interface MapPlan {
  /** Color del suelo, según el paisaje. */
  paper: string;
  trees: ReadonlyArray<readonly [x: number, z: number, r: number, tone: number]>;
  builds: readonly PlanBuild[];
  ponds: ReadonlyArray<{ x: number; z: number; r: number }>;
  road: { z0: number; z1: number; x1?: number; zebras: ReadonlyArray<{ x: number; z: number; w: number; d: number }> } | null;
  /** Qué hay al borde de arriba y al de abajo. */
  edges: readonly [up: string, down: string];
}
export const TREE_TONES = ["#6f9c55", "#86b05e", "#9cbf62"] as const;
const TREES: Record<string, readonly [r: number, tone: number]> = { pine: [1.05, 0], tree: [1.25, 1], palm: [1.1, 1], fruittree: [1.05, 2], fibertree: [1, 2] };
/** Lo que se dibuja como un techo, y su color. */
const ROOFS: Partial<Record<string, string>> = {
  home: "#d98a5a", lodge: "#9a6a42", cabin: "#a8683c", tent: "#e8a23a", cityblock: "#b9b5c0", greenhouse: "#bfe3d4", burrow: "#a5835a", market: "#e2574a", stall: "#e2574a", snackcart: "#f0785a",
  guardtower: "#e2574a", belltower: "#a8542f", lighthouse: "#f4f0e6", fountain: "#7cc4da", playground: "#f2c14e", court: "#d58a5c", solar: "#4a6b9e", windmill: "#fffaf0", turbine: "#fffaf0", dam: "#9a9aa4", cliff: "#a08d74",
  powerhouse: "#3d4150", transformer: "#7d8792", tower: "#b98a5a", canopy: "#e8584a", longtable: "#d3a874", volleynet: "#f1dca8", busstop: "#4a8fc0",
};
const FRONTS: Partial<Record<string, string>> = { xtower: "#4a4468", datafront: "#4a5a80", labfront: "#7a5aa8", dinerfront: "#b9543a", forgefront: "#a05a34", shopfront: "#4f8fae", garagefront: "#c0703a" };
const NAMED: Partial<Record<string, string>> = { cabin: "Casona de Anya", busstop: "Parada de bus", powerhouse: "Central Nube Oscura", lighthouse: "Faro", canopy: "Surtidores" };

export function mapPlan(level: LevelDef, marks: ReadonlyArray<{ name: string; x: number; z: number }>, road: MapPlan["road"] = null): MapPlan {
  const trees: Array<readonly [number, number, number, number]> = [];
  const builds: PlanBuild[] = [];
  const size = (f: FurnitureDef) => (Math.abs(Math.sin(f.rot)) > 0.7 ? { w: f.d, d: f.w } : { w: f.w, d: f.d });
  for (const f of level.furniture) {
    const tree = TREES[f.kind];
    if (tree) { trees.push([f.x, f.z, tree[0], tree[1]]); continue; }
    const look = f.kind === "storefront" ? LOOKS[f.variant] : undefined;
    const color = look?.board ?? FRONTS[f.kind] ?? ROOFS[f.kind];
    if (!color) continue;
    const big = !!look || !!FRONTS[f.kind];
    const name = look?.name ?? NAMED[f.kind] ?? (big ? marks.map((m) => ({ m, far: Math.hypot(m.x - f.x, m.z - f.z) })).filter((o) => o.far < 7).sort((a, b) => a.far - b.far)[0]?.m.name : undefined);
    builds.push({ x: f.x, z: f.z, ...size(f), color, name, ...(big && { door: f.x }) });
  }
  const out = level.outside;
  return { paper: biomeOf(level.scenario).paper, trees, builds, road, ponds: [out?.lake, ...(out?.ponds ?? [])].filter((p) => !!p), edges: level.relief ? ["Cordillera de los Andes", "Mar"] : ["Mar", "Cordillera de los Andes"] };
}

/** Hacia dónde se mira, en palabras que sirven para caminar. */
export function heading(facing: number, edges: MapPlan["edges"]): string {
  const [x, z] = [Math.sin(facing), Math.cos(facing)];
  if (Math.abs(z) > Math.abs(x) * 1.2) return z < 0 ? edges[0] === "Mar" ? "al mar" : "a la cordillera" : edges[1] === "Mar" ? "al mar" : "a la cordillera";
  // Con el mar arriba, la izquierda del plano es el sur; en la Represa, al revés.
  return x < 0 === (edges[0] === "Mar") ? "al sur" : "al norte";
}
