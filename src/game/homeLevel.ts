import { findDecor, findPaper, FLOOR_NAMES, home, HOME_CELLAR, HOME_MAIN, HOME_UPPER, type HomeBook, type HomeFloor, type Placed } from "./home";
import type { FurnitureDef, LevelDef, RoomDef, WallDef } from "./level";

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
    ...(floor === HOME_UPPER ? [{ x: 0.8, z: 1.35, w: 1.4, d: 1.4 }] : []),
  ];
}
export function placedDef(p: Placed, i: number): FurnitureDef {
  const d = findDecor(p.piece)!;
  return { id: `home-${p.floor}-${i}-${p.piece}`, kind: d.kind, x: p.x, z: p.z, w: d.w, d: d.d, h: d.h, rot: p.r * Math.PI / 2, room: 0, burnable: false, variant: d.variant ?? 0 };
}
const turned = (p: Placed) => { const d = findDecor(p.piece)!; return p.r % 2 ? { w: d.d, d: d.w } : { w: d.w, d: d.d }; };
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
  const door = floor === HOME_MAIN;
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
