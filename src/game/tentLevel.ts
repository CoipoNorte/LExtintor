import { ALTAR } from "./trailFurniture";
import type { FurnitureDef, FurnitureKind, LevelDef } from "./level";

/** Interiores de las carpas: cada una cuenta a qué se dedica quien duerme dentro. */
export type TentTheme = "viajero" | "arco" | "pesca" | "auxilios" | "bomberos" | "natura" | "flora";
/** El número va en `variant` de los objetos propios de cada carpa. */
export const TENT_THEMES: TentTheme[] = ["viajero", "arco", "pesca", "auxilios", "bomberos", "natura", "flora"];
export const TENT_W = 6.4;
export const TENT_D = 5.4;
export const TENT_DOOR = { x: 0, z: TENT_D / 2 - 0.2 };

const LOOKS: Record<TentTheme, { name: string; cloth: string; trim: string; rug: string; frame: string }> = {
  viajero: { name: "Carpa de viaje", cloth: "#dd8450", trim: "#fff0d0", rug: "#5f8a82", frame: "#f0dcb4" },
  arco: { name: "Carpa de arqueros", cloth: "#e0b04a", trim: "#7b5ea0", rug: "#7b5ea0", frame: "#efe3f2" },
  pesca: { name: "Carpa de pesca", cloth: "#5f93b0", trim: "#f7d98a", rug: "#3f6d8c", frame: "#d8e9ee" },
  auxilios: { name: "Hospital de campaña", cloth: "#f1ead9", trim: "#d0493c", rug: "#9fc2b5", frame: "#ffffff" },
  bomberos: { name: "Puesto de bomberos", cloth: "#d0493c", trim: "#f5d25a", rug: "#8a3a30", frame: "#f5e3b0" },
  natura: { name: "Carpa naturalista", cloth: "#5f9a72", trim: "#f5e3b0", rug: "#8a6242", frame: "#e6efcf" },
  flora: { name: "Carpa de Flora", cloth: "#f2c4cd", trim: "#fdf3e6", rug: "#e9a3b2", frame: "#fbe3e4" },
};
export const FLORA_HOST = { x: -1.25, z: 0.35 };
export const FLORA_ALTAR = { x: 0.75, z: -TENT_D / 2 + 0.85 };

/** Tema según el color de la carpa o lo que tiene al lado. */
export function tentTheme(tent: FurnitureDef, level: LevelDef): TentTheme {
  if (tent.variant === 5) return "flora";
  if (tent.variant % 4 === 2) return "bomberos";
  if (tent.variant % 4 === 3) return "auxilios";
  const near = (kind: FurnitureKind) => Math.min(...level.furniture.filter((f) => f.kind === kind).map((f) => Math.hypot(f.x - tent.x, f.z - tent.z)), Infinity);
  const bow = near("target");
  const rod = near("fishing");
  if (Math.min(bow, rod) < 9) return bow <= rod ? "arco" : "pesca";
  return Math.abs(Math.round(tent.x * 7 + tent.z * 3)) % 2 ? "viajero" : "natura";
}

export function generateTentLevel(theme: TentTheme): LevelDef {
  const look = LOOKS[theme];
  const variant = TENT_THEMES.indexOf(theme);
  const north = -TENT_D / 2;
  const west = -TENT_W / 2;
  const furniture: FurnitureDef[] = [];
  const add = (kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra: Partial<FurnitureDef> = {}) => {
    furniture.push({ id: `tent-${kind}-${furniture.length}`, kind, x, z, w, d, h, rot: 0, room: 0, burnable: false, variant, ...extra });
  };
  if (theme === "flora") {
    add("altar", FLORA_ALTAR.x, FLORA_ALTAR.z, ALTAR.w, ALTAR.d, 0.9);
    add("cot", west + 0.85, -1.35, 1.0, 2.1, 0.45, { variant: 0 });
    add("nightstand", west + 0.6, 0.3, 0.62, 0.55, 0.52);
    add("table", 2.3, 0.9, 0.95, 0.95, 0.5, { variant: 1 });
    add("chair", 2.3, 1.75, 0.5, 0.5, 0.5, { rot: Math.PI });
    add("dream", west + 0.3, -1.3, 0.6, 0.1, 0.9, { rot: Math.PI / 2, elevation: 1.05 });
    add("plant", west + 0.5, 1.9, 0.6, 0.6, 1, { variant: 2 });
  } else {
  add("cot", west + 0.85, -0.75, 1.0, 2.1, 0.45);
  if (theme === "auxilios" || theme === "bomberos") add("cot", west + 2.35, -0.95, 1.0, 2.1, 0.45);
  add("nightstand", west + 0.6, 0.85, 0.62, 0.55, 0.52);
  add("gear", 0.95, north + 0.5, 2.3, 0.6, 1.3);
  add("table", 1.75, 0.35, 0.95, 0.95, 0.5, { variant: 1 });
  add("chair", 1.75, 1.35, 0.5, 0.5, 0.5, { rot: Math.PI });
  add("lamp", 2.75, north + 0.5, 0.4, 0.4, 1.2, { variant: 0 });
  add("dream", west + 0.3, -0.75, 0.6, 0.1, 0.9, { rot: Math.PI / 2, elevation: 1.05 });
  add("dream", -0.95, north + 0.24, 0.6, 0.1, 0.9, { elevation: 1.05 });
  }
  return {
    floor: 0, seed: 0x7e27 + variant, layoutName: look.name, scenario: "forest",
    rooms: [{ id: 0, name: look.name, x0: west, x1: -west, z0: north, z1: -north, rug: look.rug, accent: look.trim }],
    walls: [
      { x: 0, z: north, w: TENT_W + 0.3, d: 0.3 },
      { x: west, z: 0, w: 0.3, d: TENT_D },
      { x: -west, z: 0, w: 0.3, d: TENT_D, h: 0.5 },
      { x: -(TENT_W / 4 + 0.35), z: -north, w: TENT_W / 2 - 0.7, d: 0.3, h: 0.5 },
      { x: TENT_W / 4 + 0.35, z: -north, w: TENT_W / 2 - 0.7, d: 0.3, h: 0.5 },
      { x: 0, z: -north + 0.28, w: 1.6, d: 0.26, h: 0.12 },
    ],
    portals: [], furniture, debris: [], npcSpots: [], spawns: [], extinguisherStations: [],
    wallArt: [],
    playerStart: { x: 0, z: -north - 1.15 }, stairs: { x: 0, z: 0 },
    palette: { wall: look.cloth, wallTrim: look.trim, floor: "#b79a6b", corridor: "#a9b49b", stair: "#f2b968", ink: "#2a2119" },
    width: TENT_W, depth: TENT_D, firstSpawnId: "",
  };
}
