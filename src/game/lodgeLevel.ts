import type { FurnitureDef, FurnitureKind, LevelDef } from "./level";

/** Quien trabaja dentro de cada cabaña de las afueras. */
export const LODGE_FOLK = [
  [{ name: "Corcho", job: "Bodeguero", x: 1.5, z: -0.7 }],
  [{ name: "Romero", job: "Cocinero de ollas", x: -3, z: -1.05 }, { name: "Laurel", job: "Cocinero de cuchillo", x: 0.2, z: -1.05 }, { name: "Pimienta", job: "Cocinera de fuegos", x: 3.1, z: -1.05 }],
] as const;

/** Interiores de la bodega (0) y de la cocina del campamento (1). */
export function generateLodgeLevel(variant: number): LevelDef {
  const kitchen = variant === 1;
  const [w, d] = kitchen ? [10.8, 7.6] : [8, 6.2];
  const [north, west] = [-d / 2, -w / 2];
  const furniture: FurnitureDef[] = [];
  const add = (kind: FurnitureKind, x: number, z: number, fw: number, fd: number, h: number, extra: Partial<FurnitureDef> = {}) => {
    furniture.push({ id: `lodge-${kind}-${furniture.length}`, kind, x, z, w: fw, d: fd, h, rot: 0, room: 0, burnable: false, variant: 0, ...extra });
  };
  if (kitchen) {
    // Tres ollas gigantes al fondo, isla de preparar y despensa a los lados.
    for (const [i, x] of [-3, 0.2, 3.1].entries()) add("pot", x, north + 1.05, 1.7, 1.7, 1, { variant: i });
    add("fridge", west + 0.65, north + 0.65, 0.8, 0.8, 1.5);
    add("shelf", w / 2 - 0.55, -0.4, 1.3, 0.4, 1.5, { rot: -Math.PI / 2, variant: 1 });
    add("counter", -1.7, 0.9, 2.4, 0.8, 0.9);
    add("counter", 1.8, 0.9, 2.4, 0.8, 0.9, { variant: 1 });
    add("table", w / 2 - 1.25, d / 2 - 1.3, 1, 1, 0.5, { variant: 1 });
    add("chair", w / 2 - 2.2, d / 2 - 1.3, 0.5, 0.5, 0.5, { rot: Math.PI / 2 });
    add("crate", west + 0.75, 1.1, 0.9, 0.8, 0.7);
    add("crate", west + 0.75, 2.3, 0.9, 0.8, 0.7, { variant: 1 });
    add("plant", west + 0.6, -0.7, 0.55, 0.55, 0.9, { variant: 2 });
  } else {
    for (const x of [-2.6, -0.5]) add("cask", x, north + 0.85, 1.7, 1.1, 1.45);
    add("fireplace", 2.4, north + 0.62, 2, 0.9, 1.8);
    add("cask", west + 0.75, 0.3, 0.95, 0.95, 1, { variant: 1 });
    add("table", 1.8, 1.1, 1.05, 1.05, 0.5, { variant: 1 });
    add("chair", 0.85, 1.1, 0.5, 0.5, 0.5, { rot: Math.PI / 2 });
    add("chair", 2.8, 1.1, 0.5, 0.5, 0.5, { rot: -Math.PI / 2 });
    add("crate", west + 0.8, 2, 0.9, 0.8, 0.7);
    add("lamp", w / 2 - 0.6, -0.6, 0.4, 0.4, 1.2);
    add("plant", w / 2 - 0.6, d / 2 - 0.6, 0.55, 0.55, 0.9, { variant: 2 });
  }
  const name = kitchen ? "Cocina del campamento" : "Bodega del viñedo";
  const side = w / 2 - 0.7;
  return {
    floor: 0, seed: 0xc0c1 + variant, layoutName: name, scenario: "forest", lodge: variant,
    rooms: [{ id: 0, name, x0: west, x1: -west, z0: north, z1: -north, rug: kitchen ? "#d9654a" : "#7a4f6a", accent: "#8a5a38" }],
    walls: [
      { x: 0, z: north, w: w + 0.36, d: 0.36 }, { x: west, z: 0, w: 0.36, d }, { x: -west, z: 0, w: 0.36, d, h: 0.55 },
      ...[-1, 1].map((s) => ({ x: s * (0.7 + side / 2), z: -north, w: side, d: 0.36, h: 0.55 })), { x: 0, z: -north + 0.3, w: 1.6, d: 0.28, h: 0.12 },
    ],
    portals: [], furniture, debris: [], npcSpots: [], spawns: [], extinguisherStations: [],
    wallArt: [{ x: west + 0.2, z: 0.2, w: 0.9, color: "#f2dcc2", orientation: 3 }],
    playerStart: { x: 0, z: -north - 1.1 }, stairs: { x: 0, z: 0 },
    palette: { wall: kitchen ? "#ead9b5" : "#a9835a", wallTrim: "#8a5a38", floor: "#c99a66", corridor: "#a9b49b", stair: "#f2b968", ink: "#2a2119" },
    width: w, depth: d, firstSpawnId: "",
  };
}
