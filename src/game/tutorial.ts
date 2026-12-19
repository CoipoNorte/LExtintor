import { fireTypeForFurnitureKind, type ExtinguisherType, type FireType } from "./extinguishers";
import type { FurnitureDef, FurnitureKind, LevelDef, RoomDef, SpawnPoint } from "./level";

export interface TutorialStage {
  fireType: FireType;
  kind: FurnitureKind;
  objectName: string;
  label: string;
  text: string;
  covers: ExtinguisherType[];
}

/** Las 5 salas del tutorial, en orden. La puerta de ratón queda en la sexta sala. */
export const TUTORIAL_STAGES: TutorialStage[] = [
  {
    fireType: "A",
    kind: "desk",
    objectName: "escritorio de madera",
    label: "Madera, papel y tela",
    text: "¡Hola! Soy el Conejo Científico. El fuego clase A es de madera, papel o tela. Para apagarlo sirven los extintores A y ABC.",
    covers: ["A", "ABC"],
  },
  {
    fireType: "B",
    kind: "tank",
    objectName: "tanque de gasolina",
    label: "Líquidos inflamables",
    text: "El fuego clase B es de líquidos inflamables, como la gasolina. Sirven los extintores B, BC y ABC.",
    covers: ["B", "BC", "ABC"],
  },
  {
    fireType: "C",
    kind: "rack",
    objectName: "rack de servidor",
    label: "Equipos eléctricos",
    text: "El fuego clase C es de equipos eléctricos con corriente, como este servidor. Sirven los extintores BC y ABC.",
    covers: ["BC", "ABC"],
  },
  {
    fireType: "D",
    kind: "ingot",
    objectName: "lingote flamable",
    label: "Metales combustibles",
    text: "El fuego clase D es de metales combustibles, como este lingote. Solo sirve el extintor D.",
    covers: ["D"],
  },
  {
    fireType: "K",
    kind: "counter",
    objectName: "cocina en llamas",
    label: "Aceites y grasas de cocina",
    text: "El fuego clase K es de aceites y grasas de cocina. Solo sirve el extintor K.",
    covers: ["K"],
  },
];

export const TUTORIAL_COMPLETE_MESSAGE =
  "¡Lo lograste! Ya conoces los 5 tipos de fuego. Sal por la puerta de ratón para volver al menú de niveles.";

const ROOM_W = 4.2;
const ROOM_D = 5.0;
const TUTORIAL_ROOMS = TUTORIAL_STAGES.length + 1;
const WIDTH = ROOM_W * TUTORIAL_ROOMS;
const DEPTH = ROOM_D;
const COLORS = ["#a8b7a6", "#c8b690", "#9fb2bc", "#c9a6a0", "#b9a9c0", "#e3d3b5"];
const ACCENTS = ["#5d8f86", "#d96f3c", "#b9844c", "#8d77a8", "#c26a5a", "#6e8f5f"];

/**
 * Nivel especial "Tipos de Extintores": salas en línea recta, una por clase de
 * fuego. Cada sala tiene su foco, las estaciones de extintor útiles y un
 * Conejo Científico que explica la clase. La última sala guarda la puerta de
 * ratón para volver al menú.
 */
export function generateTutorialLevel(): LevelDef {
  const rooms: RoomDef[] = Array.from({ length: TUTORIAL_ROOMS }, (_, id) => {
    const x0 = -WIDTH / 2 + id * ROOM_W;
    return {
      id,
      name: id < TUTORIAL_STAGES.length ? `Fuego ${TUTORIAL_STAGES[id].fireType}` : "Salida",
      x0,
      x1: x0 + ROOM_W,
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
    playerStart: { x: rooms[0].x0 + 1.0, z: 1.2 },
    stairs: { x: (rooms[TUTORIAL_ROOMS - 1].x0 + rooms[TUTORIAL_ROOMS - 1].x1) / 2, z: rooms[0].z0 + 1.05 },
    palette: { wall: "#efe3cd", wallTrim: "#cdb898", floor: "#e9dcc4", corridor: "#a9b49b", stair: "#f2b968", ink: "#2a2119" },
    width: WIDTH,
    depth: DEPTH,
    firstSpawnId: "",
  };

  // Muros exteriores.
  level.walls.push(
    { x: 0, z: -DEPTH / 2, w: WIDTH + 0.3, d: 0.3 },
    { x: 0, z: DEPTH / 2, w: WIDTH + 0.3, d: 0.3 },
    { x: -WIDTH / 2, z: 0, w: 0.3, d: DEPTH },
    { x: WIDTH / 2, z: 0, w: 0.3, d: DEPTH },
  );

  // Tabiques interiores con una puerta central entre salas contiguas.
  for (let i = 1; i < TUTORIAL_ROOMS; i++) {
    const bound = -WIDTH / 2 + i * ROOM_W;
    level.walls.push(
      { x: bound, z: -1.75, w: 0.28, d: 1.5 },
      { x: bound, z: 1.75, w: 0.28, d: 1.5 },
    );
    level.portals.push({
      id: `tut-${i - 1}`,
      from: i - 1,
      to: i,
      shortcut: false,
      x: bound,
      z: 0,
      w: 0.6,
      d: 2.0,
    });
  }

  // Muebles en llamas y estaciones de extintor por sala.
  TUTORIAL_STAGES.forEach((stage, index) => {
    const room = rooms[index];
    const cx = (room.x0 + room.x1) / 2;
    const cz = (room.z0 + room.z1) / 2;
    const dims: Record<FurnitureKind, { w: number; d: number; h: number; variant: number }> = {
      desk: { w: 1.8, d: 0.85, h: 0.76, variant: 0 },
      tank: { w: 1.0, d: 0.8, h: 1.0, variant: 0 },
      rack: { w: 0.95, d: 0.75, h: 1.55, variant: 0 },
      ingot: { w: 1.0, d: 0.7, h: 0.55, variant: 0 },
      counter: { w: 2.0, d: 0.8, h: 0.9, variant: 0 },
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
    };
    const shape = dims[stage.kind];
    const furniture: FurnitureDef = {
      id: `tut-${index}-fire`,
      kind: stage.kind,
      x: cx,
      z: cz - 0.55,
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

    // Estaciones de los extintores útiles, en la pared del fondo de la sala.
    const count = stage.covers.length;
    stage.covers.forEach((extinguisher, slot) => {
      const offset = (slot - (count - 1) / 2) * 1.0;
      level.extinguisherStations.push({
        id: `tut-${index}-station-${extinguisher}`,
        x: cx + offset,
        z: room.z0 + 0.62,
        room: room.id,
        extinguisher,
      });
    });
  });

  return level;
}

/** Posición del Conejo Científico de cada sala (incluida la sala de salida). */
export function tutorialScientistSpots(level: LevelDef): Array<{ x: number; z: number; room: number }> {
  return level.rooms.map((room, index) => {
    const cx = (room.x0 + room.x1) / 2;
    if (index < TUTORIAL_STAGES.length) {
      return { x: cx - 1.45, z: room.z0 + 1.15, room: room.id };
    }
    return { x: cx + 1.25, z: room.z0 + 1.15, room: room.id };
  });
}
