import { findDecor, findPaper, FLOOR_NAMES, home, HOME_CELLAR, HOME_FLAT, HOME_LUX, HOME_LUX_UP, HOME_MAIN, HOME_OFFICE, HOME_ROOM, HOME_STORE, HOME_UPPER, isEntry, type HomeBook, type HomeFloor, type Placed } from "../rules/home";
import type { FurnitureDef, LevelDef, RoomDef, WallDef } from "./levelTypes";

/** Por dentro es bastante más grande que por fuera. */
interface Plan {
  w: number; d: number;
  rooms: Array<Pick<RoomDef, "name" | "x0" | "x1" | "z0" | "z1" | "rug">>;
  walls: WallDef[];
  /** Escaleras: a qué planta llevan y dónde se pisa para usarlas. */
  stairs: Array<{ to: HomeFloor; x: number; z: number; up: boolean; stand: { x: number; z: number } }>;
  windows: Array<{ id: string; x: number; z: number; side: "north" | "west" }>;
  box: { x: number; z: number };
  palette: [wall: string, trim: string, floor: string];
  /** Pasos entre habitaciones que ningún mueble puede tapar. */
  gaps?: Array<{ x: number; z: number }>;
}
const LOW = 0.55;
export const HOME_PLANS: Record<HomeFloor, Plan> = {
  [HOME_MAIN]: {
    w: 13, d: 9,
    rooms: [
      { name: "Cocina", x0: -6.5, x1: -2, z0: -4.5, z1: 4.5, rug: "#d9654a" }, { name: "Baño", x0: -2, x1: 1.6, z0: -4.5, z1: -0.9, rug: "#7fb7c9" },
      { name: "Entrada", x0: -2, x1: 1.6, z0: -0.9, z1: 4.5, rug: "#6f8a4a" }, { name: "Living", x0: 1.6, x1: 6.5, z0: -4.5, z1: 4.5, rug: "#c9803f" },
    ],
    walls: [
      { x: -2, z: -2, w: 0.16, d: 5, h: LOW }, { x: -2, z: 3.45, w: 0.16, d: 2.1, h: LOW }, { x: 1.6, z: -2, w: 0.16, d: 5, h: LOW }, { x: 1.6, z: 3.45, w: 0.16, d: 2.1, h: LOW },
      { x: -1.45, z: -0.9, w: 1.1, d: 0.16, h: LOW }, { x: 0.95, z: -0.9, w: 1.3, d: 0.16, h: LOW },
    ],
    stairs: [{ to: HOME_UPPER, x: 1.02, z: 0, up: true, stand: { x: 0.9, z: 1.15 } }, { to: HOME_CELLAR, x: -1.35, z: 3.3, up: false, stand: { x: -1.3, z: 2.9 } }],
    windows: [{ id: "cocina", x: -5, z: -4.5, side: "north" }, { id: "cocina-2", x: -6.5, z: 1, side: "west" }, { id: "bano", x: -0.2, z: -4.5, side: "north" }, { id: "living", x: 3, z: -4.5, side: "north" }, { id: "living-2", x: 5.2, z: -4.5, side: "north" }],
    box: { x: 1.05, z: 2.95 }, palette: ["#c79a63", "#8a5a38", "#c99a66"],
  },
  [HOME_UPPER]: {
    w: 11, d: 7.4,
    rooms: [{ name: "Habitación principal", x0: -5.5, x1: 0.8, z0: -3.7, z1: 3.7, rug: "#8a6fb0" }, { name: "Cuarto", x0: 0.8, x1: 5.5, z0: -3.7, z1: 3.7, rug: "#5f9a86" }],
    walls: [{ x: 0.8, z: -1.6, w: 0.16, d: 4.2, h: LOW }, { x: 0.8, z: 2.95, w: 0.16, d: 1.5, h: LOW }],
    stairs: [{ to: HOME_MAIN, x: -0.4, z: 2.9, up: false, stand: { x: -0.4, z: 2.2 } }],
    windows: [{ id: "principal", x: -3.4, z: -3.7, side: "north" }, { id: "principal-2", x: -5.5, z: 0.6, side: "west" }, { id: "cuarto", x: 3.2, z: -3.7, side: "north" }],
    box: { x: -1.9, z: 3.05 }, palette: ["#d8b98a", "#8a5a38", "#bf8f5b"],
  },
  [HOME_CELLAR]: {
    w: 9, d: 7,
    rooms: [{ name: "Subterráneo", x0: -4.5, x1: 4.5, z0: -3.5, z1: 3.5, rug: "#8f8b80" }],
    walls: [],
    stairs: [{ to: HOME_MAIN, x: -3.7, z: -2.6, up: true, stand: { x: -3.6, z: -1.4 } }],
    windows: [], box: { x: -3.8, z: 2.8 }, palette: ["#8f8b80", "#6e6a62", "#a08d74"],
  },
  [HOME_FLAT]: {
    w: 10, d: 7.5,
    rooms: [{ name: "Living", x0: -5, x1: 1, z0: -3.75, z1: 3.75, rug: "#c9744a" }, { name: "Dormitorio", x0: 1, x1: 5, z0: -3.75, z1: 0.4, rug: "#6f9ab5" }, { name: "Baño", x0: 1, x1: 5, z0: 0.4, z1: 3.75, rug: "#8fc4cf" }],
    walls: [{ x: 1, z: -3.05, w: 0.16, d: 1.4, h: LOW }, { x: 1, z: 0.2, w: 0.16, d: 2.5, h: LOW }, { x: 1, z: 3.25, w: 0.16, d: 1, h: LOW }, { x: 3, z: 0.4, w: 4, d: 0.16, h: LOW }],
    gaps: [{ x: 1, z: -1.7 }, { x: 1, z: 2.1 }], stairs: [],
    windows: [{ id: "4b", x: -3.2, z: -3.75, side: "north" }, { id: "4b-2", x: -0.6, z: -3.75, side: "north" }, { id: "4b-3", x: 3.2, z: -3.75, side: "north" }, { id: "4b-4", x: -5, z: 0.4, side: "west" }],
    box: { x: -1.6, z: 3.1 }, palette: ["#f3dcc0", "#c9744a", "#d9ac7c"],
  },
  [HOME_OFFICE]: {
    w: 8, d: 6,
    rooms: [{ name: "Oficina", x0: -4, x1: 1.6, z0: -3, z1: 3, rug: "#3f8f9a" }, { name: "Sala de reuniones", x0: 1.6, x1: 4, z0: -3, z1: 3, rug: "#f2b53a" }],
    walls: [{ x: 1.6, z: -1.55, w: 0.16, d: 2.9, h: LOW }, { x: 1.6, z: 2.1, w: 0.16, d: 1.8, h: LOW }], gaps: [{ x: 1.6, z: 0.55 }], stairs: [],
    windows: [{ id: "oficina", x: -2.4, z: -3, side: "north" }, { id: "oficina-2", x: 2.8, z: -3, side: "north" }], box: { x: -1.6, z: 2.35 }, palette: ["#dcecee", "#2f7f8a", "#c9c4b8"],
  },
  [HOME_ROOM]: {
    w: 6.2, d: 5.2, rooms: [{ name: "Pieza", x0: -3.1, x1: 3.1, z0: -2.6, z1: 2.6, rug: "#b8662f" }], walls: [], stairs: [],
    windows: [{ id: "pieza", x: 0.6, z: -2.6, side: "north" }, { id: "pieza-2", x: -3.1, z: 0, side: "west" }], box: { x: -1.7, z: 1.95 }, palette: ["#f0cfa4", "#a8542f", "#b98350"],
  },
  [HOME_STORE]: {
    w: 9.4, d: 7, rooms: [{ name: "Bodega", x0: -4.7, x1: 4.7, z0: -3.5, z1: 3.5, rug: "#e8a53a" }], walls: [], stairs: [], windows: [], box: { x: -1.8, z: 2.85 }, palette: ["#d6dade", "#e8a53a", "#b8bcc0"],
  },
  [HOME_LUX]: {
    w: 16, d: 10.5,
    rooms: [
      { name: "Cocina", x0: -8, x1: -2.5, z0: -5.25, z1: 5.25, rug: "#e07a5a" }, { name: "Living", x0: -2.5, x1: 3.5, z0: -5.25, z1: 5.25, rug: "#7a5aa8" },
      { name: "Comedor", x0: 3.5, x1: 8, z0: -5.25, z1: 0.5, rug: "#c9a24a" }, { name: "Baño", x0: 3.5, x1: 8, z0: 0.5, z1: 5.25, rug: "#8fc4cf" },
    ],
    walls: [
      { x: -2.5, z: -2.175, w: 0.16, d: 6.15, h: LOW }, { x: -2.5, z: 3.775, w: 0.16, d: 2.95, h: LOW }, { x: 3.5, z: -3.975, w: 0.16, d: 2.55, h: LOW }, { x: 3.5, z: 0.5, w: 0.16, d: 3.6, h: LOW },
      { x: 3.5, z: 4.475, w: 0.16, d: 1.55, h: LOW }, { x: 5.75, z: 0.5, w: 4.5, d: 0.16, h: LOW },
    ],
    gaps: [{ x: -2.5, z: 1.6 }, { x: 3.5, z: -2 }, { x: 3.5, z: 3 }], stairs: [{ to: HOME_LUX_UP, x: 2.8, z: -4.3, up: true, stand: { x: 2.7, z: -3.1 } }],
    windows: [{ id: "atico", x: -6, z: -5.25, side: "north" }, { id: "atico-2", x: -3.9, z: -5.25, side: "north" }, { id: "atico-3", x: -0.6, z: -5.25, side: "north" }, { id: "atico-4", x: 5, z: -5.25, side: "north" }, { id: "atico-5", x: 6.9, z: -5.25, side: "north" }, { id: "atico-6", x: -8, z: 0, side: "west" }],
    box: { x: 1.9, z: 4.5 }, palette: ["#efe2f4", "#6a4a8a", "#d8b184"],
  },
  [HOME_LUX_UP]: {
    w: 12, d: 8, rooms: [{ name: "Dormitorio principal", x0: -6, x1: 0.5, z0: -4, z1: 4, rug: "#7a5aa8" }, { name: "Terraza", x0: 0.5, x1: 6, z0: -4, z1: 4, rug: "#6f9c4e" }],
    walls: [{ x: 0.5, z: -1.85, w: 0.16, d: 4.3, h: LOW }, { x: 0.5, z: 2.85, w: 0.16, d: 2.3, h: LOW }], gaps: [{ x: 0.5, z: 1 }], stairs: [{ to: HOME_LUX, x: -0.6, z: 3.1, up: false, stand: { x: -0.6, z: 2.4 } }],
    windows: [{ id: "alto", x: -4.2, z: -4, side: "north" }, { id: "alto-2", x: -1.4, z: -4, side: "north" }, { id: "alto-3", x: 2.2, z: -4, side: "north" }, { id: "alto-4", x: 4.4, z: -4, side: "north" }, { id: "alto-5", x: -6, z: 0.4, side: "west" }],
    box: { x: -2.6, z: 3.3 }, palette: ["#e2edf4", "#6a4a8a", "#c9986a"],
  },
};
/** Vecinos que se pasan por la cabaña ya arreglada. Uno cada rato, y a veces nadie. */
const GUESTS: ReadonlyArray<{ name: string; job: string; scale?: number; lines: string[] } | null> = [
  { name: "Membrillo", job: "De visita, con fruta", lines: ["¡Qué bien ha quedado! Te traía ciruelas. Lila me ha encontrado por el camino, así que te traigo saludos.", "Yo vi esta casa cuando no tenía ni techo. Ahora tiene techo y alguien dentro. Es mejor así."] },
  null,
  { name: "Lila", job: "De visita, por si hay merienda", scale: 0.6, lines: ["He olido galletas. ¿No hay galletas? Entonces he olido mal, pero me quedo.", "Si pones una alfombra, me tumbo. Si pones dos, invito a Garbanzo."] },
  { name: "Terrón", job: "De visita, con barro en las botas", lines: ["Me he limpiado las patas. Las cuatro. Bueno, las dos que pisan.", "Ese subterráneo es perfecto para guardar zanahorias. O para esconderse de ellas."] },
  { name: "Botón", job: "De visita, sin el arco", scale: 0.6, lines: ["El arco lo he dejado fuera. Anya dice que dentro de las casas no se apunta a nada.", "¿Dónde está el extintor? En mi casa está junto a la puerta. Con la aguja en verde. La miro todos los días."] },
];
export const HOME_GUEST_SPOT = { x: 3.4, z: 2 };
export const homeGuest = (minutes: number) => GUESTS[Math.floor(minutes / 8) % GUESTS.length];
/** Sitio que hay que dejar libre: puertas, escaleras y la caja. */
export function homeKeep(floor: HomeFloor): Array<{ x: number; z: number; w: number; d: number }> {
  const plan = HOME_PLANS[floor];
  return [
    ...plan.stairs.map(({ stand }) => ({ ...stand, w: 0.9, d: 0.9 })), { x: plan.box.x, z: plan.box.z - 0.8, w: 0.9, d: 0.7 },
    ...(floor === HOME_MAIN ? [{ x: 0, z: 3.6, w: 1.2, d: 1.6 }, { x: 0, z: 1.4, w: 1, d: 3 }, { x: -2, z: 1.45, w: 1.4, d: 1.5 }, { x: 1.6, z: 1.45, w: 1.4, d: 1.5 }, { x: -0.3, z: -0.9, w: 1, d: 1.4 }] : []),
    ...(floor > HOME_CELLAR && isEntry(floor) ? [{ x: 0, z: plan.d / 2 - 0.95, w: 1.2, d: 1.7 }] : []), ...(plan.gaps ?? []).map((g) => ({ ...g, w: 1.5, d: 1.3 })),
    ...(floor === HOME_UPPER ? [{ x: 0.8, z: 1.35, w: 1.4, d: 1.4 }] : []),
  ];
}
export function placedDef(p: Placed, i: number): FurnitureDef {
  const d = findDecor(p.piece)!;
  return { id: `home-${p.floor}-${i}-${p.piece}`, kind: d.kind, x: p.x, z: p.z, w: d.w, d: d.d, h: d.h, rot: p.r * Math.PI / 2, room: 0, burnable: false, variant: d.variant ?? 0 };
}
export const turned = (p: Placed) => { const d = findDecor(p.piece)!; return p.r % 2 ? { w: d.d, d: d.w } : { w: d.w, d: d.d }; };
/** ¿Cabe aquí? No pisa paredes, pasos ni otros muebles; las alfombras solo se miden con las paredes. */
export function fits(p: Placed, others: readonly Placed[], player?: { x: number; z: number }): boolean {
  const plan = HOME_PLANS[p.floor];
  const size = turned(p);
  if (Math.abs(p.x) + size.w / 2 > plan.w / 2 - 0.16 || Math.abs(p.z) + size.d / 2 > plan.d / 2 - 0.16) return false;
  const hits = (o: { x: number; z: number; w: number; d: number }, air = 0) => Math.abs(o.x - p.x) < (o.w + size.w) / 2 + air && Math.abs(o.z - p.z) < (o.d + size.d) / 2 + air;
  if (plan.walls.some((w) => hits(w))) return false;
  if (findDecor(p.piece)!.kind === "homerug") return true;
  if (plan.stairs.some((s) => hits({ x: s.x, z: s.z, w: 1, d: 1.4 })) || hits({ ...plan.box, w: 0.9, d: 0.8 }) || homeKeep(p.floor).some((k) => hits(k))) return false;
  if (player && hits({ ...player, w: 0.5, d: 0.5 })) return false;
  return !others.some((o) => o !== p && o.floor === p.floor && findDecor(o.piece)!.kind !== "homerug" && hits({ x: o.x, z: o.z, ...turned(o) }, -0.02));
}

export function generateHomeLevel(floor: HomeFloor, book: HomeBook = home): LevelDef {
  const { w, d, rooms, walls, stairs, windows, box, palette } = HOME_PLANS[floor];
  const furniture: FurnitureDef[] = [];
  const paper = findPaper(book.papers.get(floor));
  const fit = (id: string, x: number, z: number, variant: number, size: [number, number, number], extra: Partial<FurnitureDef> = {}) => furniture.push({ id: `home-${id}`, kind: "homefit", x, z, w: size[0], d: size[1], h: size[2], rot: 0, room: 0, burnable: false, variant, ...extra });
  for (const s of stairs) if (s.up) fit(`stairs-${s.to}`, s.x, s.z, 0, [0.95, 1.3, 1.3]); else fit(`stairs-${s.to}`, s.x, s.z, 1, [0.95, 1.1, 0.1], { elevation: 0 });
  fit("box", box.x, box.z, 2, [0.85, 0.7, 0.6]);
  for (const win of windows) fit(`window-${win.id}`, win.x + (win.side === "west" ? 0.19 : 0), win.z + (win.side === "north" ? 0.19 : 0), 10 + (book.windows.get(win.id) ?? 0), [1.3, 0.12, 0.8], { elevation: 0.36, rot: win.side === "west" ? Math.PI / 2 : 0 });
  book.placed.forEach((p, i) => { if (p.floor === floor) furniture.push(placedDef(p, i)); });
  const door = isEntry(floor);
  const side = w / 2 - 0.7;
  const back = book.from ? stairs.find((s) => s.to === book.from)?.stand : undefined;
  return {
    floor: 0, seed: 0xca50, layoutName: FLOOR_NAMES[floor], scenario: "forest", lodge: floor,
    rooms: rooms.map((room, id) => ({ id, accent: "#8a5a38", ...room })),
    walls: [
      { x: 0, z: -d / 2, w: w + 0.36, d: 0.36 }, { x: -w / 2, z: 0, w: 0.36, d }, { x: w / 2, z: 0, w: 0.36, d, h: LOW },
      ...(door ? [...[-1, 1].map((s) => ({ x: s * (0.7 + side / 2), z: d / 2, w: side, d: 0.36, h: LOW })), { x: 0, z: d / 2 + 0.3, w: 1.6, d: 0.28, h: 0.12 }] : [{ x: 0, z: d / 2, w, d: 0.36, h: LOW }]),
      ...walls,
    ],
    portals: [], furniture, debris: [], npcSpots: [], spawns: [], extinguisherStations: [], wallArt: [],
    playerStart: back ?? (door ? { x: 0, z: d / 2 - 1.1 } : stairs[0].stand), stairs: { x: 0, z: 0 },
    ...(paper ? { paper: { motif: paper.motif, ink: paper.ink } } : {}),
    palette: { wall: paper?.wall ?? palette[0], wallTrim: paper?.trim ?? palette[1], floor: palette[2], corridor: "#a9b49b", stair: "#f2b968", ink: "#2a2119" },
    width: w, depth: d, firstSpawnId: "",
  };
}
