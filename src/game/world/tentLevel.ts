import type { FurnitureDef, FurnitureKind, LevelDef } from "./levelTypes";

/** Interiores de las carpas: cada una cuenta a qué se dedica quien duerme dentro. */
export type TentTheme = "viajero" | "arco" | "pesca" | "auxilios" | "bomberos" | "natura" | "flora" | "musica" | "estrellas";
/** El número va en `variant` de los objetos propios de cada carpa. */
export const TENT_THEMES: TentTheme[] = ["viajero", "arco", "pesca", "auxilios", "bomberos", "natura", "flora", "musica", "estrellas"];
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
  musica: { name: "Carpa de los músicos", cloth: "#8a4f9c", trim: "#ffd26b", rug: "#e2806a", frame: "#f5e3b0" },
  estrellas: { name: "Carpa de las estrellas", cloth: "#33477a", trim: "#f0dc8a", rug: "#51679e", frame: "#dfe6f5" },
};
export const FLORA_HOST = { x: -1.25, z: 0.35 };
/** El altar de Flora: sus escalones y cuántas cosas caben en cada uno. */
export const ALTAR = { w: 3.5, d: 1.15, steps: [{ y: 0.86, z: -0.36, count: 7 }, { y: 0.7, z: 0, count: 6 }, { y: 0.54, z: 0.36, count: 6 }] };
export const FLORA_ALTAR = { x: 0.75, z: -TENT_D / 2 + 0.85 };

/** Reparto del campamento: ninguna carpa repite dueño. Primero mandan los colores y lo que hay al lado. */
export function tentThemes(level: LevelDef): Map<string, TentTheme> {
  const tents = level.furniture.filter((f) => f.kind === "tent" && f.variant !== 4);
  const out = new Map<string, TentTheme>();
  const free = new Set<TentTheme>(["arco", "pesca", "natura", "musica", "estrellas", "viajero"]);
  for (const tent of tents) {
    if (tent.variant === 5) out.set(tent.id, "flora");
    else if (tent.variant % 4 === 2) out.set(tent.id, "bomberos");
    else if (tent.variant % 4 === 3) out.set(tent.id, "auxilios");
  }
  const claim = (theme: TentTheme, kind: FurnitureKind) => {
    const spots = level.furniture.filter((f) => f.kind === kind);
    const far = (t: FurnitureDef) => Math.min(...spots.map((f) => Math.hypot(f.x - t.x, f.z - t.z)), Infinity);
    const best = tents.filter((t) => !out.has(t.id)).sort((p, q) => far(p) - far(q))[0];
    if (best && spots.length) { out.set(best.id, theme); free.delete(theme); }
  };
  claim("arco", "target");
  claim("pesca", "fishing");
  const rest = [...free];
  tents.filter((t) => !out.has(t.id)).forEach((t, i) => out.set(t.id, rest[i % rest.length]));
  return out;
}
export const tentTheme = (tent: FurnitureDef, level: LevelDef): TentTheme => tentThemes(level).get(tent.id) ?? "viajero";
export const tentName = (tent: FurnitureDef, level: LevelDef) => LOOKS[tentTheme(tent, level)].name;

type Piece = [kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra?: Partial<FurnitureDef>];
const COT = [1, 2.1, 0.45] as const;
const EAST = -Math.PI / 2;
/** Cada carpa se amuebla según quien duerme en ella. Medidas en metros; el fondo es -z y la puerta, +z. */
const ROOMS: Record<Exclude<TentTheme, "flora">, Piece[]> = {
  // Mochila hecha, mapa en el atril y media vida en cajas.
  viajero: [["cot", 2.25, -1.05, ...COT], ["nightstand", 1.2, -2.25, 0.62, 0.55, 0.52], ["gear", -1.55, -2.2, 2.3, 0.6, 1.3], ["crate", -2.55, 0.5, 0.8, 0.8, 0.6], ["crate", -2.5, 1.4, 0.6, 0.6, 0.45, { variant: 1 }], ["table", 0.1, -0.75, 0.95, 0.95, 0.5, { variant: 1 }], ["stump", -0.95, -0.35, 0.5, 0.5, 0.42], ["lamp", 2.75, 1.6, 0.4, 0.4, 1.2, { variant: 0 }], ["dream", 2.9, -1.1, 0.6, 0.1, 0.9, { rot: EAST, elevation: 1.05 }]],
  // Galería corta: la diana manda y el catre se aparta.
  arco: [["target", 0, -2.05, 1.2, 0.6, 1.9, { variant: 1 }], ["gear", -2.72, 0.35, 2.3, 0.6, 1.3, { rot: Math.PI / 2 }], ["cot", 2.35, -1.1, ...COT], ["nightstand", 2.55, 0.5, 0.62, 0.55, 0.52], ["stump", -1.6, 1.75, 0.5, 0.5, 0.42], ["dream", -1.75, -2.46, 0.6, 0.1, 0.9, { elevation: 1.05 }], ["rock", -2.5, -1.75, 0.6, 0.6, 0.4]],
  // Todo mira a la mesa de moscas; las cañas, junto a la entrada.
  pesca: [["cot", -1.05, -2, ...COT, { rot: Math.PI / 2 }], ["nightstand", -2.65, -1.95, 0.62, 0.55, 0.52], ["gear", 2.72, -0.6, 2.3, 0.6, 1.3, { rot: EAST }], ["table", -1.75, 0.35, 0.95, 0.95, 0.5, { variant: 1 }], ["chair", -0.85, 0.35, 0.5, 0.5, 0.5, { rot: EAST }], ["cask", 2.45, 1.7, 0.75, 0.75, 0.85, { variant: 1 }], ["crate", -2.55, 1.65, 0.7, 0.7, 0.45], ["dream", 1.35, -2.46, 0.6, 0.1, 0.9, { elevation: 1.05 }]],
  // Sala de curas: tres camas en fila y todo a mano.
  auxilios: [["cot", -2.4, -1.3, ...COT], ["cot", -0.95, -1.3, ...COT], ["cot", 0.5, -1.3, ...COT], ["nightstand", -1.68, -2.3, 0.4, 0.45, 0.52], ["gear", 2.72, -1.1, 2.3, 0.6, 1.3, { rot: EAST }], ["table", 1.95, 1.35, 0.95, 0.95, 0.5, { variant: 1 }], ["chair", 1.05, 1.35, 0.5, 0.5, 0.5, { rot: Math.PI / 2 }], ["plant", -2.7, 1.8, 0.6, 0.6, 1, { variant: 1 }], ["lamp", -2.7, 0.35, 0.4, 0.4, 1.2, { variant: 0 }]],
  // Litera, mapa de operaciones y equipo listo junto a la salida.
  bomberos: [["bunk", -2.45, -1.3, 1.1, 2.1, 1.75, { variant: 0 }], ["campmap", 0.35, -1.45, 1.7, 0.95, 0.72], ["gear", 2.72, 0.2, 2.3, 0.6, 1.3, { rot: EAST }], ["cabinet", 2.45, -2.1, 0.9, 0.55, 1.1], ["stump", -0.35, -0.45, 0.45, 0.45, 0.42], ["stump", 1.05, -0.45, 0.45, 0.45, 0.42], ["crate", -2.55, 0.85, 0.7, 0.7, 0.5], ["dream", -1.2, -2.46, 0.6, 0.1, 0.9, { elevation: 1.05 }]],
  // Un jardín puertas adentro.
  natura: [["terrarium", 0.1, -2.1, 1.3, 0.7, 0.75], ["gear", -1.95, -2.2, 2.0, 0.6, 1.3], ["cot", 2.3, 0.1, ...COT], ["nightstand", 2.55, -1.6, 0.62, 0.55, 0.52], ["plant", 1.5, -2.2, 0.6, 0.6, 1, { variant: 2 }], ["plant", -2.7, 1.75, 0.7, 0.7, 1.2, { variant: 0 }], ["plant", -2.7, 0.8, 0.5, 0.5, 0.8, { variant: 1 }], ["pot", -2.45, -0.45, 0.6, 0.6, 0.5], ["stump", -0.75, -0.75, 0.5, 0.5, 0.42]],
  // Escenario al fondo, público en troncos y el catre arrinconado.
  musica: [["gear", 0, -2.15, 2.6, 0.7, 1.3], ["stump", -1.55, -0.55, 0.5, 0.5, 0.42], ["stump", -0.2, -0.3, 0.5, 0.5, 0.42], ["stump", 1.15, -0.55, 0.5, 0.5, 0.42], ["cot", 2.4, 0.55, ...COT], ["lamp", -2.05, -2.2, 0.4, 0.4, 1.2, { variant: 0 }], ["lamp", 2.05, -2.2, 0.4, 0.4, 1.2, { variant: 0 }], ["nightstand", -2.6, 1.5, 0.62, 0.55, 0.52], ["sofa", -2.6, 0.2, 1.6, 0.75, 0.7, { rot: Math.PI / 2, variant: 1 }]],
  // Telescopio en el centro y la cama justo debajo del claro del techo.
  estrellas: [["gear", -0.1, -1.0, 1.2, 1.2, 1.5], ["cot", -2.4, -1.25, ...COT], ["nightstand", -2.6, 0.4, 0.62, 0.55, 0.52], ["shelf", 1.95, -2.35, 1.6, 0.45, 1.3, { variant: 1 }], ["table", 2.3, 0.35, 0.95, 0.95, 0.5, { variant: 1 }], ["chair", 1.4, 0.35, 0.5, 0.5, 0.5, { rot: Math.PI / 2 }], ["quilt", -1.7, 1.75, 1.5, 1.1, 0.1], ["dream", 0.35, -2.46, 0.6, 0.1, 0.9, { elevation: 1.05 }]],
};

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
    add("teaset", 2.35, -0.95, 0.95, 0.6, 0.62);
    add("dream", west + 0.3, -1.3, 0.6, 0.1, 0.9, { rot: Math.PI / 2, elevation: 1.05 });
    add("plant", west + 0.5, 1.9, 0.6, 0.6, 1, { variant: 2 });
  } else {
    for (const [kind, x, z, w, d, h, extra] of ROOMS[theme]) add(kind, x, z, w, d, h, { ...(["crate", "stump", "rock", "cask", "cabinet", "shelf", "sofa", "pot", "campmap", "bunk", "plant", "quilt", "terrarium"].includes(kind) ? { variant: 0 } : {}), ...extra });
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
