import type { FurnitureKind, Palette } from "./level";

/**
 * Los 30 pisos del Edificio X. Del 1 al 10, la oficina de siempre; del 11 al
 * 20, una corporación gris de cubículos y café; del 21 al 30, la planta noble.
 */
export const TOP_FLOOR = 30;
export type Era = "classic" | "corporate" | "executive";
export const eraOf = (floor: number): Era => (floor <= 10 ? "classic" : floor <= 20 ? "corporate" : "executive");
export const ERA_INTRO: Partial<Record<number, string>> = {
  11: "Aquí la luz parpadea y todo huele a café. Bienvenido a la corporación.",
  21: "Mármol, cristal y una alfombra que se traga los pasos. La planta noble.",
  30: "El último piso. Más arriba solo queda la azotea.",
};
/** Menos luz en la corporación; la planta noble brilla. */
export const ERA_GLOOM: Record<Era, number> = { classic: 0, corporate: 0.62, executive: 0 };

export const ERA_PALETTES: Record<Exclude<Era, "classic">, Palette[]> = {
  corporate: [
    { wall: "#a9adad", wallTrim: "#7d8484", floor: "#8f9698", corridor: "#6f7a80", stair: "#e0a45c", ink: "#22262a" },
    { wall: "#a8a499", wallTrim: "#7c776c", floor: "#938f86", corridor: "#6d6a70", stair: "#dd9a58", ink: "#25221f" },
    { wall: "#9da9a3", wallTrim: "#6f7f78", floor: "#87928d", corridor: "#66757a", stair: "#e2b062", ink: "#20262a" },
  ],
  executive: [
    { wall: "#ede4d6", wallTrim: "#b08d4c", floor: "#4a3a34", corridor: "#7b2f38", stair: "#e8c163", ink: "#241c18" },
    { wall: "#dfe3e4", wallTrim: "#c0a05a", floor: "#33404a", corridor: "#27505a", stair: "#efc968", ink: "#1b2126" },
    { wall: "#e9ddd0", wallTrim: "#a88242", floor: "#53443c", corridor: "#3f5a45", stair: "#e8bd5c", ink: "#262019" },
  ],
};
export const ERA_COLORS: Record<Exclude<Era, "classic">, { rugs: string[]; accents: string[]; layouts: string[] }> = {
  corporate: { rugs: ["#7f8a90", "#8a8578", "#75857f", "#857c86"], accents: ["#4f6a78", "#8a6a3f", "#5d6f62", "#6f5f74"], layouts: ["El pasillo gris", "Doblar en la fotocopiadora", "Cruce de cubículos"] },
  executive: { rugs: ["#8d3b43", "#2f5a5e", "#6b5236", "#4b4468"], accents: ["#c9a24d", "#b08d4c", "#d8b765", "#a8803c"], layouts: ["La galería noble", "El recodo de mármol", "El crucero dorado"] },
};

// ------------------------------------------------------------- distribución
const COLS = 4;
const SHAPES: ReadonlyArray<{ cells: number[]; starts: number[] }> = [
  // Recto, en L y en cruz sobre la rejilla de cuatro por tres.
  { cells: [4, 5, 6, 7], starts: [4] },
  { cells: [0, 4, 8, 9, 10, 11], starts: [0] },
  { cells: [4, 5, 6, 7, 2, 10], starts: [4] },
  { cells: [4, 5, 6, 7, 1, 9], starts: [4] },
];
const near = (a: number, b: number) => (Math.abs(a - b) === COLS) || (Math.abs(a - b) === 1 && Math.floor(a / COLS) === Math.floor(b / COLS));
const cells = Array.from({ length: 12 }, (_, i) => i);
export const pairKey = (a: number, b: number) => `${Math.min(a, b)}:${Math.max(a, b)}`;
export interface TowerPlan { shape: number; start: number; corridor: ReadonlySet<number>; /** Puertas: true si es un atajo. */ doors: Map<string, boolean>; /** Tramos de pasillo sin pared. */ open: Set<string> }
/** Pasillo central y salas a los lados, cada una con su puerta y algún atajo. */
export function towerPlan(rng: () => number): TowerPlan {
  const shape = Math.floor(rng() * SHAPES.length);
  const { cells: hall, starts } = SHAPES[shape];
  const corridor = new Set(hall);
  const open = new Set<string>();
  const doors = new Map<string, boolean>();
  for (const a of hall) for (const b of hall) if (a < b && near(a, b)) open.add(pairKey(a, b));
  const joined = new Set(hall);
  const mix = <T,>(items: T[]) => { for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; } return items; };
  for (let round = 0; joined.size < cells.length && round < 4; round++) for (const room of mix(cells.filter((c) => !joined.has(c)))) {
    const to = mix(cells.filter((c) => near(room, c) && joined.has(c)))[0];
    if (to === undefined) continue;
    doors.set(pairKey(room, to), false);
    joined.add(room);
  }
  const spare = mix(cells.flatMap((a) => cells.filter((b) => b > a && near(a, b)).map((b) => pairKey(a, b))).filter((key) => !doors.has(key) && !open.has(key)));
  // Norma de la casa: ninguna sala con una sola salida.
  const exits = (id: number) => [...doors.keys(), ...open].filter((key) => key.split(":").includes(String(id))).length;
  for (const id of cells) for (const key of spare) if (exits(id) < 2 && key.split(":").includes(String(id))) doors.set(key, true);
  for (const key of spare) if ([...doors.values()].filter(Boolean).length < 4) doors.set(key, true);
  return { shape, start: starts[0], corridor, doors, open };
}

// ----------------------------------------------------------------- mobiliario
export type RoomKind = "cubicles" | "maze" | "coffee" | "gym" | "showers" | "support" | "smoke" | "board" | "glass" | "gourmet" | "suite" | "vault" | "marble" | "cinema" | "lounge" | "hall";
export const ROOM_POOL: Record<Exclude<Era, "classic">, ReadonlyArray<readonly [name: string, kind: RoomKind]>> = {
  corporate: [["Cubículos A", "cubicles"], ["Laberinto B", "maze"], ["Barra de café", "coffee"], ["Gimnasio", "gym"], ["Duchas", "showers"], ["Soporte técnico", "support"], ["Zona de humo", "smoke"], ["Cubículos C", "cubicles"], ["Laberinto D", "maze"], ["Café de filtro", "coffee"], ["Servidores", "support"], ["Cubículos E", "cubicles"]],
  executive: [["Sala de juntas", "board"], ["Despacho de cristal", "glass"], ["Cocina gourmet", "gourmet"], ["Suite de invitados", "suite"], ["Bodega de oro", "vault"], ["Baños de mármol", "marble"], ["Sala de proyección", "cinema"], ["Salón de cuero", "lounge"], ["Consejo privado", "board"], ["Bodega de metales", "vault"], ["Presidencia", "glass"], ["Suite real", "suite"]],
};
export interface Piece { kind: FurnitureKind; x: number; z: number; w: number; d: number; h: number; burn?: boolean; turn?: number; /** Sobre otro mueble, a esta altura. */ on?: number; variant?: number }
const at = (kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, more: Partial<Piece> = {}): Piece => ({ kind, x, z, w, d, h, ...more });
const Q = Math.PI / 2;
/** Muebles de una sala, medidos desde su centro. Dejan libres las paredes, que es donde caen las puertas. */
export function furnish(kind: RoomKind, rng: () => number): Piece[] {
  const half = rng() < 0.5;
  switch (kind) {
    case "cubicles": return [
      at("partition", 0, 0, 3.3, 0.16, 1.15), at("partition", 0, 0, 2.7, 0.16, 1.15, { turn: Q }),
      ...[-1, 1].flatMap((sx) => [-1, 1].flatMap((sz) => [at("desk", sx * 0.86, sz * 0.52, 1.35, 0.72, 0.76, { burn: true, turn: sz > 0 ? 0 : Math.PI }), at("chair", sx * 0.86, sz * 1.25, 0.5, 0.5, 0.5, { turn: sz > 0 ? Math.PI : 0 })])),
    ];
    case "maze": return [
      // Tabiques en zigzag: hay que serpentear, y siempre se puede rodear.
      at("partition", -0.75, -1.35, 1.9, 0.16, 1.15), at("partition", 0.75, 0, 1.9, 0.16, 1.15), at("partition", -0.75, 1.35, 1.9, 0.16, 1.15),
      at("partition", half ? 1.7 : -1.7, 0, 1.2, 0.16, 1.15, { turn: Q }),
      at("desk", 0.95, -0.52, 1.25, 0.7, 0.76, { burn: true, turn: Math.PI }), at("desk", -0.9, 0.86, 1.25, 0.7, 0.76, { burn: true, turn: Math.PI }),
      at("chair", 0.95, -1.2, 0.5, 0.5, 0.5), at("chair", -0.9, 0.2, 0.5, 0.5, 0.5),
    ];
    case "coffee": return [
      at("counter", -0.25, -0.7, 2.3, 0.8, 0.9, { burn: true }), at("espresso", -0.75, -0.75, 0.62, 0.46, 0.55, { on: 0.94 }), at("vending", 1.45, -0.7, 0.8, 0.75, 1.75, { burn: true }),
      at("table", half ? -0.7 : 0.6, 0.95, 1.05, 1.05, 0.72, { burn: true }), at("chair", half ? 0.25 : -0.4, 1.05, 0.5, 0.5, 0.5, { turn: half ? -Q : Q }),
    ];
    case "gym": return [
      at("treadmill", -1.05, 0.1, 0.8, 1.7, 1.2, { burn: true }), at("treadmill", 0.05, 0.1, 0.8, 1.7, 1.2, { burn: true }),
      at("weights", 1.35, 0.1, 1.6, 0.55, 0.95, { turn: -Q }), at("cooler", 0.05, -1.5, 0.55, 0.5, 1.3),
    ];
    case "showers": return [
      ...[-1.1, 0, 1.1].map((x) => at("shower", x, -0.75, 1.04, 1, 2)),
      at("sink", -0.6, 1.1, 1.5, 0.5, 0.9, { burn: true, turn: Math.PI }), at("box", 1.1, 1.1, 0.58, 0.48, 0.72, { burn: true }),
    ];
    case "support": return [
      at("rack", -1.1, -0.6, 0.95, 0.75, 1.55, { burn: true }), at("rack", -0.05, -0.6, 0.95, 0.75, 1.55, { burn: true }),
      at("desk", 0.4, 0.95, 2, 0.82, 0.76, { burn: true, turn: Math.PI }), at("notebook", 0.75, 0.95, 0.4, 0.3, 0.3, { on: 0.77, turn: Math.PI }), at("chair", 0.4, 0.2, 0.5, 0.5, 0.5),
    ];
    case "smoke": return [
      at("sofa", 0, -0.85, 2.4, 0.85, 0.85, { burn: true }), at("ashtray", -1.6, -0.6, 0.36, 0.36, 0.8), at("ashtray", 0.2, 0.55, 0.36, 0.36, 0.8, { burn: true }),
      at("vending", 1.5, 0.75, 0.8, 0.75, 1.75, { burn: true, turn: -Q }), at("chair", -0.8, 0.9, 0.5, 0.5, 0.5, { turn: Math.PI }),
    ];
    case "board": return [
      at("boardtable", 0, 0, 3.4, 1.25, 0.78, { burn: true }), at("projector", 0.1, 0, 0.42, 0.36, 0.2, { on: 0.79, burn: true }),
      ...[-1.1, 1.1].flatMap((x) => [at("notebook", x, 0.3, 0.4, 0.3, 0.3, { on: 0.79 }), at("notebook", x, -0.3, 0.4, 0.3, 0.3, { on: 0.79, turn: Math.PI })]),
      ...[-1.1, 0, 1.1].flatMap((x) => [at("execchair", x, 1.05, 0.56, 0.56, 1.1, { turn: Math.PI }), at("execchair", x, -1.05, 0.56, 0.56, 1.1)]),
    ];
    case "glass": return [
      at("glass", 0, 1.15, 2.4, 0.1, 1.5), at("glass", half ? 1.55 : -1.55, 0.2, 1.7, 0.1, 1.5, { turn: Q }),
      at("execdesk", 0, 0.05, 2.1, 0.9, 0.78, { burn: true, turn: Math.PI }), at("notebook", 0.2, 0, 0.4, 0.3, 0.3, { on: 0.79, turn: Math.PI, burn: true }), at("execchair", 0, -0.95, 0.56, 0.56, 1.1),
    ];
    case "gourmet": return [
      at("stove", -0.2, -0.65, 2.5, 0.9, 0.92, { burn: true }), at("fridge", 1.55, -0.65, 0.8, 0.8, 1.6, { burn: true }), at("counter", 0.1, 1, 2, 0.75, 0.9, { burn: true, turn: Math.PI }),
      at("espresso", 0.65, 1.02, 0.62, 0.46, 0.55, { on: 0.94, turn: Math.PI }),
    ];
    case "suite": return [
      at("guestbed", half ? 0.6 : -0.6, -0.2, 1.8, 2.2, 0.75, { burn: true }), at("lamp", half ? -0.65 : 0.65, -1.05, 0.45, 0.45, 1.25), at("chesterfield", half ? -1.2 : 1.2, 0.7, 1.5, 0.8, 0.85, { burn: true, turn: half ? Q : -Q }),
    ];
    case "vault": return [
      at("gold", -0.85, -0.5, 1.4, 1, 0.9, { burn: true }), at("gold", 0.85, 0.6, 1.4, 1, 0.9, { burn: true, turn: Math.PI, variant: 1 }), at("safe", 1.1, -0.75, 0.95, 0.85, 1.35), at("ingot", -0.95, 0.85, 1.1, 0.85, 0.65, { burn: true }),
    ];
    case "marble": return [
      at("bath", -0.55, -0.7, 2, 0.95, 0.62), at("toilet", 1.35, -0.75, 0.5, 0.7, 0.85), at("sink", -0.1, 1.05, 1.9, 0.52, 0.9, { burn: true, turn: Math.PI }), at("box", 1.4, 1.05, 0.58, 0.48, 0.72, { burn: true }), at("glass", 0.85, -0.7, 1, 0.1, 1.5, { turn: Q }),
    ];
    case "cinema": return [
      at("projector", 0, -0.2, 0.42, 0.36, 0.2, { on: 0.73, burn: true }), at("table", 0, -0.2, 0.9, 0.9, 0.72, { burn: true }), at("screen", 0, -1.5, 2.2, 0.16, 1.7, { burn: true }),
      ...[-1.1, 0, 1.1].map((x) => at("execchair", x, 1.1, 0.56, 0.56, 1.1, { turn: Math.PI })),
    ];
    case "lounge": return [
      at("chesterfield", 0, -0.95, 2.4, 0.9, 0.85, { burn: true }), at("chesterfield", half ? 1.45 : -1.45, 0.4, 1.5, 0.8, 0.85, { burn: true, turn: half ? -Q : Q }), at("table", 0, 0.4, 1, 1, 0.72, { burn: true }),
    ];
    default: return [];
  }
}
/** El pasillo no se llena: una cosa por tramo, contra su centro o su esquina. */
export function furnishHall(era: Era, rng: () => number): Piece[] {
  const dice = rng();
  if (era === "corporate") return dice < 0.4 ? [at("printer", 0, 0, 1.1, 0.8, 0.9, { burn: true })] : dice < 0.7 ? [at("ashtray", 0, 0, 0.36, 0.36, 0.8, { burn: true })] : [at("vending", 0, 0, 0.8, 0.75, 1.75, { burn: true })];
  return dice < 0.45 ? [at("gold", 0, 0, 1.1, 0.8, 0.9, { burn: true, variant: 2 })] : [at("chesterfield", 0, 0, 1.7, 0.85, 0.85, { burn: true })];
}
