import { fireTypeForFurnitureKind, type ExtinguisherType, type FireType } from "../rules/extinguishers";
import type { FurnitureDef, FurnitureKind, LevelDef, RoomDef, SpawnPoint } from "./levelTypes";

export interface TutorialStage {
  fireType: FireType;
  kind: FurnitureKind;
  objectName: string;
  label: string;
  covers: ExtinguisherType[];
  /** Páginas del diálogo del Profesor Mara. La última pide elegir y apagar. */
  pages: string[];
  /** Frase al apagar el foco de esta sala. */
  guide: string;
}

/** Las 5 salas del tutorial, en orden. La puerta de Momo queda en la sexta sala. */
export const TUTORIAL_STAGES: TutorialStage[] = [
  {
    fireType: "A",
    kind: "desk",
    objectName: "escritorio de madera",
    label: "Madera, papel y tela",
    covers: ["A", "ABC"],
    pages: [
      "¡Hola! Soy el Profesor Mara. ¿Para qué sirve un extintor? Sirve para apagar un fuego pequeño antes de que crezca.",
      "El fuego clase A es de madera, papel o tela, como este escritorio.",
      "El extintor A es de agua a presión. El extintor ABC es de polvo químico seco. Los dos sirven para el fuego clase A.",
      "Elige el extintor A o ABC. Ponte a un par de pasos del foco y mantén el botón hasta que se apague.",
    ],
    guide: "¡Muy bien! Sígueme al siguiente cuarto.",
  },
  {
    fireType: "B",
    kind: "tank",
    objectName: "tanque de gasolina",
    label: "Líquidos inflamables",
    covers: ["B", "BC", "ABC"],
    pages: [
      "Fuego clase B: líquidos inflamables, como la gasolina de este tanque.",
      "El extintor B es de espuma. El BC es de dióxido de carbono (CO2). El ABC es de polvo químico. Los tres sirven para clase B.",
      "Fíjate siempre en la letra del foco antes de acercarte. El agua, aquí, esparce las llamas.",
      "Elige B, BC o ABC y apaga el foco.",
    ],
    guide: "¡Bien hecho! Sígueme al siguiente cuarto.",
  },
  {
    fireType: "C",
    kind: "rack",
    objectName: "rack de servidor",
    label: "Equipos eléctricos",
    covers: ["BC", "ABC"],
    pages: [
      "Fuego clase C: equipos eléctricos con corriente, como este servidor.",
      "El extintor BC (CO2) no deja residuos. El ABC (polvo químico) también sirve. Nunca uses agua en un fuego eléctrico.",
      "Elige BC o ABC y apaga el foco.",
    ],
    guide: "¡Excelente! Sígueme al siguiente cuarto.",
  },
  {
    fireType: "D",
    kind: "ingot",
    objectName: "lingote flamable",
    label: "Metales combustibles",
    covers: ["D"],
    pages: [
      "Fuego clase D: metales combustibles, como este lingote.",
      "Solo sirve el extintor D, un polvo especial para metales.",
      "Elige el extintor D y apaga el foco.",
    ],
    guide: "¡Muy bien! Sígueme al siguiente cuarto.",
  },
  {
    fireType: "K",
    kind: "counter",
    objectName: "cocina en llamas",
    label: "Aceites y grasas de cocina",
    covers: ["K"],
    pages: [
      "Fuego clase K: aceites y grasas de cocina, como esta cocina.",
      "Solo sirve el extintor K, de químico húmedo. Nunca eches agua al aceite: salta una llamarada.",
      "Elige el extintor K y apaga el foco.",
    ],
    guide: "¡Lo lograste!",
  },
];

export const TUTORIAL_COMPLETE_MESSAGE =
  "¡Lo lograste! Ya conoces los 5 tipos de fuego. Sal por la puerta de Momo para volver al menú de niveles. Si te queda una duda, en la pausa tienes «Ayuda».";

/** Salas amplias para que la fila de extintores y el foco se lean bien. */
export const TUTORIAL_ROOM_W = 7.4;
export const TUTORIAL_ROOM_D = 6.2;
/** Separación entre extintores de la fila central. */
export const TUTORIAL_STATION_SPACING = 2.0;
/** Laboratorio secreto: fondo del pasillo, media puerta, medio espejo y murete que lo sostiene. */
export const LAB_DEPTH = 5.4;
export const LAB_DOOR_HALF = 0.8;
export const LAB_GLASS_HALF = 2.5;
export const LAB_WALL_LOW = 0.38;
const TUTORIAL_ROOMS = TUTORIAL_STAGES.length + 1;
const WIDTH = TUTORIAL_ROOM_W * TUTORIAL_ROOMS;
const DEPTH = TUTORIAL_ROOM_D;
const COLORS = ["#a8b7a6", "#c8b690", "#9fb2bc", "#c9a6a0", "#b9a9c0", "#e3d3b5"];
const ACCENTS = ["#5d8f86", "#d96f3c", "#b9844c", "#8d77a8", "#c26a5a", "#6e8f5f"];

/** Fila central de extintores de cada sala (mismo orden que `covers`). */
export function tutorialStationSpots(room: RoomDef, count: number): Array<{ x: number; z: number }> {
  const cx = (room.x0 + room.x1) / 2;
  const cz = (room.z0 + room.z1) / 2;
  return Array.from({ length: count }, (_, slot) => ({
    x: cx + (slot - (count - 1) / 2) * TUTORIAL_STATION_SPACING,
    z: cz,
  }));
}

/**
 * Nivel especial "Tipos de Extintores": salas amplias en línea recta, una por
 * clase de fuego. Cada sala tiene su mueble (apagado hasta que toca), la fila
 * central de extintores útiles y un Profesor Mara que explica la clase.
 * La última sala guarda la puerta de Momo para volver al menú.
 */
export function generateTutorialLevel(): LevelDef {
  const rooms: RoomDef[] = Array.from({ length: TUTORIAL_ROOMS }, (_, id) => {
    const x0 = -WIDTH / 2 + id * TUTORIAL_ROOM_W;
    return {
      id,
      name: id < TUTORIAL_STAGES.length ? `Fuego ${TUTORIAL_STAGES[id].fireType}` : "Salida",
      x0,
      x1: x0 + TUTORIAL_ROOM_W,
      z0: -DEPTH / 2,
      z1: DEPTH / 2,
      rug: COLORS[id % COLORS.length],
      accent: ACCENTS[id % ACCENTS.length],
    };
  });

  const level: LevelDef = {
    floor: 0,
    seed: 1,
    layoutName: "Tipos de extintores",
    tutorial: true,
    rooms,
    walls: [],
    portals: [],
    furniture: [],
    wallArt: [],
    debris: [],
    npcSpots: [],
    spawns: [],
    extinguisherStations: [],
    playerStart: { x: rooms[0].x0 + 1.35, z: 2.05 },
    stairs: {
      x: (rooms[TUTORIAL_ROOMS - 1].x0 + rooms[TUTORIAL_ROOMS - 1].x1) / 2,
      z: rooms[0].z0 + 1.1,
    },
    palette: { wall: "#e3ecec", wallTrim: "#83a9ac", floor: "#d3dfdf", corridor: "#a9b49b", stair: "#f2b968", ink: "#2a2119" },
    width: WIDTH,
    depth: DEPTH,
    firstSpawnId: "",
  };

  // Muros exteriores.
  level.walls.push(
    { x: 0, z: -DEPTH / 2, w: WIDTH + 0.3, d: 0.3 },
    { x: -WIDTH / 2, z: 0, w: 0.3, d: DEPTH },
    { x: WIDTH / 2, z: 0, w: 0.3, d: DEPTH },
  );

  // Muro sur: un espejo por sala sobre un murete y, frente a la salida, un hueco
  // que tapa la puerta secreta (secretLab.ts).
  let from = -WIDTH / 2 - 0.15;
  const south = (to: number, h?: number) => {
    level.walls.push({ x: (from + to) / 2, z: DEPTH / 2, w: to - from, d: 0.3, ...(h ? { h } : {}) });
    from = to;
  };
  for (const room of rooms.slice(0, -1)) {
    const cx = (room.x0 + room.x1) / 2;
    south(cx - LAB_GLASS_HALF);
    south(cx + LAB_GLASS_HALF, LAB_WALL_LOW);
  }
  south(level.stairs.x - LAB_DOOR_HALF);
  from = level.stairs.x + LAB_DOOR_HALF;
  south(WIDTH / 2 + 0.15);

  // Tabiques interiores con una puerta central entre salas contiguas.
  const doorHalf = 1.0;
  for (let i = 1; i < TUTORIAL_ROOMS; i++) {
    const bound = -WIDTH / 2 + i * TUTORIAL_ROOM_W;
    const segLen = DEPTH / 2 - doorHalf;
    for (const side of [-1, 1]) {
      level.walls.push({
        x: bound,
        z: side * (doorHalf + segLen / 2),
        w: 0.28,
        d: segLen,
      });
    }
    level.portals.push({
      id: `tut-${i - 1}`,
      from: i - 1,
      to: i,
      shortcut: false,
      x: bound,
      z: 0,
      w: 0.6,
      d: doorHalf * 2,
    });
  }

  // Mueble de cada fuego, fila central de extintores y puntos de spawn.
  const dims: Partial<Record<FurnitureKind, { w: number; d: number; h: number; variant: number }>> = {
    desk: { w: 2.0, d: 0.9, h: 0.78, variant: 0 },
    tank: { w: 1.15, d: 0.9, h: 1.05, variant: 0 },
    rack: { w: 1.05, d: 0.85, h: 1.55, variant: 0 },
    ingot: { w: 1.15, d: 0.8, h: 0.58, variant: 0 },
    counter: { w: 2.2, d: 0.9, h: 0.92, variant: 0 },
    chair: { w: 0.5, d: 0.5, h: 0.5, variant: 0 },
    table: { w: 1.2, d: 1.2, h: 0.72, variant: 0 },
    sofa: { w: 2.6, d: 0.85, h: 0.85, variant: 0 },
    shelf: { w: 0.95, d: 0.36, h: 1.55, variant: 0 },
    cabinet: { w: 0.85, d: 0.75, h: 1.15, variant: 3 },
    plant: { w: 0.6, d: 0.6, h: 1, variant: 2 },
    cooler: { w: 0.55, d: 0.5, h: 1.3, variant: 0 },
    printer: { w: 1.1, d: 0.8, h: 0.9, variant: 0 },
    fridge: { w: 0.8, d: 0.8, h: 1.5, variant: 0 },
    cart: { w: 0.9, d: 0.7, h: 0.8, variant: 0 },
    partition: { w: 2.6, d: 0.25, h: 1.1, variant: 0 },
    lamp: { w: 0.45, d: 0.45, h: 1.25, variant: 0 },
    mug: { w: 0.26, d: 0.26, h: 0.1, variant: 0 },
    papers: { w: 0.36, d: 0.28, h: 0.1, variant: 0 },
    box: { w: 0.58, d: 0.48, h: 0.72, variant: 0 },
    // Muebles de escenario (no se usan en este nivel).
    tree: { w: 1.0, d: 1.0, h: 3.0, variant: 0 },
    log: { w: 2.4, d: 0.7, h: 0.55, variant: 0 },
    stump: { w: 0.9, d: 0.9, h: 0.5, variant: 0 },
    rock: { w: 1.2, d: 1.2, h: 0.5, variant: 0 },
    crossing: { w: 2.2, d: 3.6, h: 1.6, variant: 0 },
    ring: { w: 4.6, d: 0.7, h: 4.2, variant: 0 },
    stones: { w: 2.4, d: 2.2, h: 0.16, variant: 0 },
    barrier: { w: 1, d: 1, h: 1, variant: 0 },
    araucaria: { w: 1.4, d: 1.4, h: 11, variant: 0 },
    lodge: { w: 5, d: 3.6, h: 2.3, variant: 0 },
    vine: { w: 4.4, d: 0.6, h: 1.25, variant: 0 },
    cask: { w: 1.5, d: 0.9, h: 1.4, variant: 0 },
    longtable: { w: 4.4, d: 1.9, h: 0.78, variant: 0 },
    carrots: { w: 4, d: 1.15, h: 0.35, variant: 0 },
    fruittree: { w: 1, d: 1, h: 2.7, variant: 0 },
    well: { w: 1.4, d: 1.4, h: 1.9, variant: 0 },
    scarecrow: { w: 0.6, d: 0.5, h: 2, variant: 0 },
    stall: { w: 2, d: 0.9, h: 1.7, variant: 0 },
    signpost: { w: 0.5, d: 0.5, h: 1.7, variant: 0 },
    pot: { w: 1.5, d: 1.5, h: 1, variant: 0 },
    blanket: { w: 2.2, d: 1.9, h: 0.1, variant: 0 },
    court: { w: 4.6, d: 2.4, h: 0.9, variant: 0 },
    quilt: { w: 2.2, d: 2, h: 0.1, variant: 0 },
    gallery: { w: 2.7, d: 0.6, h: 2.1, variant: 0 },
    snailtrack: { w: 3, d: 1.5, h: 0.9, variant: 0 },
    birdhouse: { w: 0.5, d: 0.5, h: 2.2, variant: 0 },
    hive: { w: 0.8, d: 0.7, h: 1.1, variant: 0 },
    plot: { w: 1.7, d: 1.1, h: 0.25, variant: 0 },
    tools: { w: 0.6, d: 0.6, h: 0.4, variant: 0 },
    hop: { w: 1.5, d: 3.5, h: 0.2, variant: 0 },
    altar: { w: 3.5, d: 1.15, h: 0.9, variant: 0 },
    bigpine: { w: 1.4, d: 1.4, h: 11, variant: 0 },
    oak: { w: 1.4, d: 1.4, h: 11, variant: 0 },
    tent: { w: 2.6, d: 2.2, h: 1.5, variant: 0 },
    campfire: { w: 1.3, d: 1.3, h: 0.3, variant: 0 },
    crate: { w: 1.0, d: 0.9, h: 0.8, variant: 0 },
    arch: { w: 4.0, d: 0.5, h: 2.1, variant: 0 },
    undergrowth: { w: 1.0, d: 1.0, h: 0.35, variant: 0 },
    flower: { w: 0.5, d: 0.5, h: 0.22, variant: 0 },
    pine: { w: 1.3, d: 1.3, h: 4.6, variant: 0 },
    picnic: { w: 2.1, d: 1.5, h: 0.74, variant: 0 },
    cabin: { w: 5.0, d: 3.4, h: 2.4, variant: 0 },
    grill: { w: 1.5, d: 0.85, h: 0.95, variant: 0 },
    target: { w: 1.2, d: 0.6, h: 1.9, variant: 0 },
    canoe: { w: 3.2, d: 0.9, h: 0.45, variant: 0 },
    fishing: { w: 0.5, d: 1.2, h: 1.1, variant: 0 },
    paddle: { w: 1.1, d: 0.45, h: 0.2, variant: 0 },
    ball: { w: 0.4, d: 0.4, h: 0.4, variant: 0 },
    tower: { w: 2.4, d: 2.4, h: 4.2, variant: 0 },
    water: { w: 4.0, d: 4.6, h: 0.08, variant: 0 },
    bridge: { w: 5.2, d: 6.6, h: 1.0, variant: 0 },
    fireplace: { w: 2.3, d: 0.9, h: 1.9, variant: 0 },
    cot: { w: 1, d: 2.1, h: 0.45, variant: 0 }, nightstand: { w: 0.62, d: 0.55, h: 0.52, variant: 0 }, gear: { w: 2.3, d: 0.6, h: 1.3, variant: 0 },
    dream: { w: 0.6, d: 0.1, h: 0.9, variant: 0 }, terrarium: { w: 0.95, d: 0.6, h: 1, variant: 0 },
    bunk: { w: 1.15, d: 2.3, h: 1.7, variant: 0 },
    trophies: { w: 1.5, d: 0.45, h: 1.05, variant: 0 },
    campmap: { w: 1.7, d: 0.9, h: 0.85, variant: 0 },
  };

  TUTORIAL_STAGES.forEach((stage, index) => {
    const room = rooms[index];
    const cx = (room.x0 + room.x1) / 2;
    const shape = dims[stage.kind]!;
    const furniture: FurnitureDef = {
      id: `tut-${index}-fire`,
      kind: stage.kind,
      x: cx + 2.0,
      z: room.z0 + 1.35,
      w: shape.w,
      d: shape.d,
      h: shape.h,
      rot: 0,
      room: room.id,
      burnable: true,
      variant: shape.variant,
    };
    level.furniture.push(furniture);
    const spawn: SpawnPoint = {
      x: furniture.x,
      y: furniture.h,
      z: furniture.z,
      room: room.id,
      roomName: room.name,
      objectName: stage.objectName,
      furnitureId: furniture.id,
      fireType: stage.fireType ?? fireTypeForFurnitureKind(stage.kind, shape.variant),
    };
    level.spawns.push(spawn);
    if (index === 0) level.firstSpawnId = furniture.id;

    // Fila central de extintores útiles, con separación para elegir con calma.
    const spots = tutorialStationSpots(room, stage.covers.length);
    stage.covers.forEach((extinguisher, slot) => {
      level.extinguisherStations.push({
        id: `tut-${index}-station-${extinguisher}`,
        x: spots[slot].x,
        z: spots[slot].z,
        room: room.id,
        extinguisher,
      });
    });
  });

  // Ambientación: cada sala cuenta de qué va su clase de fuego. Va pegada a la
  // pared norte y a las esquinas del sur, fuera del camino del científico.
  const decorate = (room: RoomDef, kind: FurnitureKind, dx: number, dz: number, variant: number) => {
    level.furniture.push({
      id: `tut-${room.id}-decor-${kind}-${dx}`,
      kind,
      x: (room.x0 + room.x1) / 2 + dx,
      z: dz < 0 ? room.z0 - dz : room.z1 - dz,
      ...dims[kind]!,
      variant,
      rot: 0,
      room: room.id,
      burnable: false,
    });
  };
  const themes: Array<[FurnitureKind, number]> = [["shelf", 0], ["cart", 0], ["printer", 0], ["cabinet", 3], ["fridge", 0], ["shelf", 1]];
  rooms.forEach((room, index) => {
    const [kind, variant] = themes[index];
    const exit = index === TUTORIAL_STAGES.length;
    decorate(room, kind, exit ? -2.2 : -1.0, kind === "shelf" ? -0.38 : -0.62, variant);
    decorate(room, "plant", 3.05, 0.6, 1 + (index % 3));
    if (index % 2 === 1) decorate(room, "box", -3.0, 0.6, index % 4);
    if (exit) return;
    level.wallArt.push({
      x: (room.x0 + room.x1) / 2 + 0.3,
      z: room.z0 + 0.17,
      w: 0.8,
      color: "#f7ecd2",
      isPoster: true,
      posterType: TUTORIAL_STAGES[index].fireType,
      orientation: 0,
    });
  });

  return level;
}

/** Posición del Profesor Mara de cada sala (incluida la sala de salida). */
export function tutorialScientistSpots(level: LevelDef): Array<{ x: number; z: number; room: number }> {
  return level.rooms.map((room, index) => {
    const cx = (room.x0 + room.x1) / 2;
    if (index < TUTORIAL_STAGES.length) {
      return { x: cx - 2.55, z: room.z0 + 1.1, room: room.id };
    }
    return { x: cx + 1.7, z: room.z0 + 1.1, room: room.id };
  });
}
