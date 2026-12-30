import type { FurnitureKind, Palette } from "../world/levelTypes";

/**
 * Los 30 pisos del Edificio X. Del 1 al 10, la oficina de siempre; del 11 al
 * 20, una corporación gris de cubículos y café; del 21 al 30, la planta noble.
 */
export const TOP_FLOOR = 30;
export type Era = "classic" | "corporate" | "executive";
export const eraOf = (floor: number): Era => (floor <= 10 ? "classic" : floor <= 20 ? "corporate" : "executive");
export const ERA_INTRO: Partial<Record<number, string>> = {
  2: "Una placa junto al ascensor: «Propiedad de Nube Oscura. Prohibido quejarse».",
  6: "Huele a cable caliente. Nube Oscura lleva años sin pasar una inspección.",
  11: "Aquí la luz parpadea y todo huele a café. Bienvenido a la corporación: nadie recuerda su hora de salida.",
  21: "Mármol, cristal y una alfombra que se traga los pasos. La planta noble: aquí Nube Oscura decide qué se quema.",
  26: "Un mapa del Forestal con una equis roja. Aquí se reúnen con Evilla Corporativa.",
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
export type RoomKind = "cubicles" | "maze" | "coffee" | "gym" | "showers" | "support" | "smoke" | "board" | "glass" | "gourmet" | "suite" | "vault" | "marble" | "cinema" | "lounge" | "garage" | "casino" | "bank" | "ai" | "cigars" | "banquet";
export const ROOM_POOL: Record<Exclude<Era, "classic">, ReadonlyArray<readonly [name: string, kind: RoomKind]>> = {
  corporate: [["Cubículos A", "cubicles"], ["Laberinto B", "maze"], ["Barra de café", "coffee"], ["Gimnasio", "gym"], ["Duchas", "showers"], ["Soporte técnico", "support"], ["Zona de humo", "smoke"], ["Cubículos C", "cubicles"], ["Laberinto D", "maze"], ["Café de filtro", "coffee"], ["Servidores", "support"], ["Cubículos E", "cubicles"]],
  executive: [["Casino privado", "casino"], ["Garaje de lujo", "garage"], ["Sala de la IA", "ai"], ["Bodega de metales", "vault"], ["Cocina gourmet", "gourmet"], ["Banco interno", "bank"], ["Suite real", "suite"], ["Salón de puros", "cigars"], ["Baños de mármol", "marble"], ["Sala de juntas", "board"], ["Despacho de cristal", "glass"], ["Salón de cuero", "lounge"], ["Sala de proyección", "cinema"], ["Gran banquete", "banquet"], ["Exposición de motos", "garage"], ["Mesa de apuestas", "casino"]],
};
export interface Piece { kind: FurnitureKind; x: number; z: number; w: number; d: number; h: number; burn?: boolean; turn?: number; /** Sobre otro mueble, a esta altura. */ on?: number; variant?: number }
/** Planta noble: cada piso tiene de todo lo que puede arder (A, B, C, D y K), y el resto cae al azar. */
const MUST: RoomKind[] = ["casino", "garage", "ai", "vault", "gourmet"];
/** Nombre y mobiliario de cada una de las doce celdas; `free` son las que no son pasillo, recepción ni escalera. */
export function assignRooms(era: Exclude<Era, "classic">, free: number[], mix: <T>(items: T[]) => T[]): ReadonlyArray<readonly [name: string, kind: RoomKind]> {
  const pool = mix([...ROOM_POOL[era]]);
  if (era !== "executive") return pool;
  const first = mix(MUST.slice()).map((kind) => pool.find(([, k]) => k === kind)!);
  const rest = pool.filter((room) => !first.includes(room));
  const order = mix(free.slice());
  const all: Array<readonly [string, RoomKind]> = [];
  order.forEach((id, i) => { all[id] = first[i] ?? rest.shift()!; });
  for (let id = 0; id < 12; id++) all[id] ??= rest.shift() ?? pool[id];
  return all;
}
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
      // Sofá, mesa con caja de puros, pipas, humidor y ceniceros de pie.
      at("sofa", 0, -1.1, 2.4, 0.85, 0.85, { burn: true }), at("table", 0, 0.25, 0.95, 0.95, 0.72, { burn: true }),
      at("cigarbox", -0.12, 0.2, 0.42, 0.3, 0.16, { on: 0.73 }), at("pipes", 0.3, 0.36, 0.26, 0.2, 0.2, { on: 0.73 }),
      at("ashtray", -1.6, -0.9, 0.36, 0.36, 0.8), at("ashtray", 1.2, 0.35, 0.36, 0.36, 0.8, { burn: true }), at("chair", -1.05, 0.3, 0.5, 0.5, 0.5, { turn: Q }),
      half ? at("humidor", 0.2, 1.65, 1.15, 0.45, 1.35, { burn: true, turn: Math.PI }) : at("vending", 0.2, 1.6, 0.8, 0.75, 1.75, { burn: true, turn: Math.PI }),
      at(half ? "vending" : "humidor", 1.75, -0.95, half ? 0.8 : 1.15, half ? 0.75 : 0.45, half ? 1.75 : 1.35, { burn: true, turn: -Q }),
    ];
    // --- planta noble: salas de 8,5 × 8,5; todo cabe entre -2,6 y 2,6, y las esquinas (±3,3) son para adornos.
    case "board": return [
      at("boardtable", 0, 0, 3.8, 1.35, 0.78, { burn: true }), at("projector", 0.1, 0, 0.42, 0.36, 0.2, { on: 0.79, burn: true }),
      ...[-1.25, 1.25].flatMap((x) => [at("notebook", x, 0.32, 0.4, 0.3, 0.3, { on: 0.79 }), at("notebook", x, -0.32, 0.4, 0.3, 0.3, { on: 0.79, turn: Math.PI })]),
      ...[-1.25, 0, 1.25].flatMap((x) => [at("execchair", x, 1.12, 0.56, 0.56, 1.1, { turn: Math.PI }), at("execchair", x, -1.12, 0.56, 0.56, 1.1)]),
      at("champagne", half ? 2.5 : -2.5, 1.9, 0.75, 0.75, 1.3), at("cash", half ? -2.1 : 2.1, 2.1, 1.1, 0.8, 0.7, { burn: true }), ...columns(),
    ];
    case "glass": return [
      at("glass", 0, 1.5, 3, 0.1, 1.5), at("glass", half ? 2.1 : -2.1, 0.1, 2.4, 0.1, 1.5, { turn: Q }),
      at("execdesk", 0, 0.2, 2.3, 0.95, 0.78, { burn: true, turn: Math.PI }), at("notebook", 0.2, 0.15, 0.4, 0.3, 0.3, { on: 0.79, turn: Math.PI, burn: true }), at("execchair", 0, -0.85, 0.56, 0.56, 1.1),
      at("piano", half ? -1.2 : 1.2, -2.1, 1.6, 1.3, 0.95, { burn: true }), at("cash", half ? -2.3 : 2.3, 0.6, 1.1, 0.8, 0.7, { burn: true, turn: Q }), ...columns(),
    ];
    case "gourmet": return [
      at("stove", -0.9, -1.5, 2.5, 0.9, 0.92, { burn: true }), at("fridge", 1.2, -1.5, 0.8, 0.8, 1.6, { burn: true }), at("counter", 0.1, 0.1, 2.2, 0.75, 0.9, { burn: true, turn: Math.PI }),
      at("espresso", 0.75, 0.12, 0.62, 0.46, 0.55, { on: 0.94, turn: Math.PI }), at("banquet", 0, 1.9, 2.6, 1, 0.78, { burn: true }), at("champagne", half ? 2.4 : -2.4, 0.4, 0.75, 0.75, 1.3), ...columns(),
    ];
    case "banquet": return [
      at("banquet", 0, -0.9, 3.4, 1.1, 0.78, { burn: true }), at("banquet", 0, 1.5, 2.6, 1, 0.78, { burn: true }), at("champagne", half ? 2.4 : -2.4, 1.4, 0.75, 0.75, 1.3),
      ...[-1.1, 0, 1.1].flatMap((x) => [at("execchair", x, 0.12, 0.56, 0.56, 1.1, { turn: Math.PI }), at("execchair", x, -1.95, 0.56, 0.56, 1.1)]), ...columns(),
    ];
    case "suite": return [
      at("guestbed", half ? 1 : -1, -1.1, 2, 2.3, 0.75, { burn: true }), at("lamp", half ? -0.45 : 0.45, -2, 0.45, 0.45, 1.25), at("chesterfield", half ? -2 : 2, -0.4, 1.7, 0.85, 0.85, { burn: true, turn: half ? Q : -Q }),
      at("piano", half ? -1.3 : 1.3, 1.9, 1.6, 1.3, 0.95, { burn: true, turn: Math.PI }), at("champagne", half ? 0.6 : -0.6, 1.2, 0.75, 0.75, 1.3), at("cash", half ? 2.1 : -2.1, 1.7, 1.1, 0.8, 0.7, { burn: true }), ...columns(),
    ];
    case "vault": return [
      at("bullion", -1.5, -1.3, 1.6, 1.1, 1, { burn: true }), at("bullion", 1.4, 1.3, 1.6, 1.1, 1, { burn: true, turn: Math.PI }), at("gold", 1.3, -1.3, 1.4, 1, 0.9, { burn: true, variant: 1 }),
      at("safe", -1.9, 1.5, 0.95, 0.85, 1.35, { turn: Math.PI }), at("safe", -0.7, 1.5, 0.95, 0.85, 1.35, { turn: Math.PI }), at("ropes", 0, 0.05, 2.4, 0.2, 0.9), ...columns(),
    ];
    case "bank": return [
      at("teller", 0, -1.3, 3.4, 0.8, 1.7, { burn: true }), at("cash", -1.7, 1.6, 1.1, 0.8, 0.7, { burn: true }), at("cash", 0, 1.9, 1.1, 0.8, 0.7, { burn: true, variant: 1 }), at("safe", 1.7, 1.7, 0.95, 0.85, 1.35, { turn: Math.PI }),
      at("ropes", -0.9, 0.2, 1.7, 0.2, 0.9), at("ropes", 1.1, 0.2, 1.7, 0.2, 0.9), at("execchair", 0, -2.35, 0.56, 0.56, 1.1), ...columns(),
    ];
    case "casino": return [
      at("roulette", 0.3, 0.75, 2.6, 1.25, 0.82, { burn: true }), ...[-1.3, -0.4, 0.5, 1.4].map((x, i) => at("slots", x, -1.9, 0.72, 0.62, 1.6, { burn: i % 2 === 0, variant: i })),
      at("cash", half ? 2.4 : -2.2, 0.6, 1.1, 0.8, 0.7, { burn: true, turn: Q }), at("ropes", 0.3, 2.35, 2.2, 0.2, 0.9), ...columns(),
    ];
    case "garage": return half ? [
      at("sportscar", 0, -1, 3.3, 1.5, 0.9, { burn: true }), at("motorbike", -1.5, 1.6, 1.6, 0.62, 1.05, { burn: true }), at("motorbike", 1.1, 1.6, 1.6, 0.62, 1.05, { burn: true, turn: Math.PI }), at("ropes", 0, 0.35, 2.6, 0.2, 0.9), ...columns(),
    ] : [
      at("sportscar", -1.3, 0, 3.3, 1.5, 0.9, { burn: true, turn: Q }), at("sportscar", 1.4, -0.2, 3.3, 1.5, 0.9, { burn: true, turn: -Q }), at("motorbike", 1.3, 2.35, 1.6, 0.62, 1.05, { burn: true }), ...columns(),
    ];
    case "ai": return [
      at("aicore", -1.5, -1.3, 1.25, 1.25, 1.3, { burn: true }), at("aicore", 1.5, -1.3, 1.25, 1.25, 1.3, { burn: true }), at("rack", 0, -1.6, 0.95, 0.75, 1.55, { burn: true }),
      at("execdesk", 0, 1.1, 2.3, 0.95, 0.78, { burn: true, turn: Math.PI }), at("notebook", 0.3, 1.05, 0.4, 0.3, 0.3, { on: 0.79, turn: Math.PI, burn: true }), at("execchair", 0, 0.1, 0.56, 0.56, 1.1), at("rack", half ? -2.3 : 2.3, 1.4, 0.95, 0.75, 1.55, { burn: true, turn: half ? Q : -Q }), ...columns(),
    ];
    case "cigars": return [
      at("chesterfield", 0, -1.7, 2.4, 0.9, 0.85, { burn: true }), at("chesterfield", half ? 1.9 : -1.9, 0, 1.7, 0.85, 0.85, { burn: true, turn: half ? -Q : Q }), at("table", 0, -0.1, 1.1, 1.1, 0.72, { burn: true }),
      at("cigarbox", -0.2, -0.15, 0.42, 0.3, 0.16, { on: 0.73 }), at("pipes", 0.3, 0.1, 0.26, 0.2, 0.2, { on: 0.73 }), at("ashtray", half ? -1.2 : 1.2, -0.3, 0.36, 0.36, 0.8, { burn: true }),
      at("humidor", -0.8, 2, 1.15, 0.45, 1.35, { burn: true, turn: Math.PI }), at("humidor", 0.8, 2, 1.15, 0.45, 1.35, { burn: true, turn: Math.PI }), ...columns(),
    ];
    case "marble": return [
      at("bath", -0.8, -1.5, 2.2, 1, 0.62), at("toilet", 1.8, -1.5, 0.5, 0.7, 0.85), at("sink", -0.3, 1.7, 2.1, 0.52, 0.9, { burn: true, turn: Math.PI }), at("box", 1.8, 1.6, 0.58, 0.48, 0.72, { burn: true }), at("glass", 1, -1.5, 1.3, 0.1, 1.5, { turn: Q }),
      at("chesterfield", 0, 0.2, 1.7, 0.85, 0.85, { burn: true }), at("champagne", half ? 2.2 : -2.2, 0.2, 0.75, 0.75, 1.3), ...columns(),
    ];
    case "cinema": return [
      at("projector", 0, -0.2, 0.42, 0.36, 0.2, { on: 0.73, burn: true }), at("table", 0, -0.2, 0.9, 0.9, 0.72, { burn: true }), at("screen", 0, -2.2, 2.6, 0.16, 1.7, { burn: true }),
      at("chesterfield", -1.2, 1.7, 2.1, 0.9, 0.85, { burn: true, turn: Math.PI }), at("chesterfield", 1.2, 1.7, 2.1, 0.9, 0.85, { burn: true, turn: Math.PI }), at("champagne", half ? 2.2 : -2.2, -0.6, 0.75, 0.75, 1.3), ...columns(),
    ];
    case "lounge": return [
      at("chesterfield", 0, -1.6, 2.4, 0.9, 0.85, { burn: true }), at("chesterfield", half ? 2 : -2, -0.1, 1.7, 0.85, 0.85, { burn: true, turn: half ? -Q : Q }), at("table", 0, -0.1, 1.1, 1.1, 0.72, { burn: true }),
      at("piano", half ? -1.2 : 1.2, 1.8, 1.6, 1.3, 0.95, { burn: true, turn: Math.PI }), at("champagne", half ? 1 : -1, 1.8, 0.75, 0.75, 1.3), ...columns(),
    ];
    default: return [];
  }
}
/** Columnas doradas en dos esquinas opuestas: visten la sala sin estorbar las puertas. */
function columns(): Piece[] { return [at("column", 3.35, 3.35, 0.5, 0.5, 2), at("column", -3.35, 3.35, 0.5, 0.5, 2)]; }

/** Lo que se arrima a las paredes del pasillo. `w` corre a lo largo de la pared. */
const HALL_POOL: Record<Exclude<Era, "classic">, Piece[]> = {
  corporate: [
    at("bench", 0, 0, 1.6, 0.5, 0.5, { burn: true }), at("vending", 0, 0, 0.8, 0.75, 1.75, { burn: true }), at("printer", 0, 0, 1.1, 0.8, 0.9, { burn: true }), at("plant", 0, 0, 0.6, 0.6, 1, { variant: 2 }),
    at("cooler", 0, 0, 0.55, 0.5, 1.3), at("cabinet", 0, 0, 0.85, 0.6, 1.15, { burn: true, variant: 1 }), at("plant", 0, 0, 0.6, 0.6, 1, { variant: 2 }),
  ],
  executive: [
    at("console", 0, 0, 1.5, 0.45, 0.85, { burn: true }), at("gold", 0, 0, 0.8, 0.75, 1.3, { burn: true, variant: 2 }), at("chesterfield", 0, 0, 1.7, 0.85, 0.85, { burn: true }), at("column", 0, 0, 0.5, 0.5, 2),
    at("slots", 0, 0, 0.72, 0.62, 1.6, { burn: true }), at("ropes", 0, 0, 1.5, 0.2, 0.9), at("plant", 0, 0, 0.6, 0.6, 1, { variant: 2 }), at("champagne", 0, 0, 0.75, 0.75, 1.3), at("column", 0, 0, 0.5, 0.5, 2),
  ],
};
/** Un tramo de pared libre: de `from` a `to` a lo largo, con la cara en `face` y mirando hacia `side`. */
export interface HallWall { side: "n" | "s" | "w" | "e"; from: number; to: number; face: number }
const TURN = { n: 0, s: Math.PI, w: Q, e: -Q } as const;
/**
 * Un pasillo de verdad: el centro queda libre y todo va arrimado a las paredes,
 * de frente al paso. Devuelve posiciones absolutas y el giro de cada pieza.
 */
export function furnishHall(era: Exclude<Era, "classic">, walls: HallWall[], rng: () => number, blocked: (x: number, z: number, w: number, d: number, piece: Piece) => boolean): Piece[] {
  const out: Piece[] = [];
  const pool = HALL_POOL[era];
  let next = Math.floor(rng() * pool.length);
  for (const { side, from, to, face } of walls) {
    let cursor = from + rng() * 0.3;
    for (let tries = 0; tries < 12; tries++) {
      const piece = pool[next++ % pool.length];
      const end = cursor + piece.w;
      if (end > to) { if (to - cursor < 0.6) break; continue; }
      const along = (cursor + end) / 2;
      const depth = face + (side === "n" || side === "w" ? 1 : -1) * (piece.d / 2 + 0.24);
      const flat = side === "n" || side === "s";
      const [x, z, w, d] = flat ? [along, depth, piece.w, piece.d] : [depth, along, piece.d, piece.w];
      if (blocked(x, z, w, d, piece) || out.some((o) => { const across = Math.abs(Math.sin(o.turn!)) > 0.5; return Math.abs(o.x - x) < ((across ? o.d : o.w) + w) / 2 + 0.3 && Math.abs(o.z - z) < ((across ? o.w : o.d) + d) / 2 + 0.3; })) { cursor += 0.3; continue; }
      out.push({ ...piece, x, z, turn: TURN[side] });
      cursor = end + 0.45 + rng() * 0.5;
    }
  }
  return out;
}
