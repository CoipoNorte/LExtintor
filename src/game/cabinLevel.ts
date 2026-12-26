import type { FurnitureDef, FurnitureKind, LevelDef, RoomDef } from "./level";

/** Interior de la casona del Forestal: la sala de Anya, la Líder Campista. */
export const CABIN_W = 10.4;
export const CABIN_D = 8;
export const CABIN_DOOR = { x: 0, z: CABIN_D / 2 - 0.25 };
/** Hueco de las dos ventanas de la esquina noreste. */
export const CABIN_WINDOWS = { sill: 0.42, head: 1.36, north: { from: 2.95 }, east: { to: -1.75 } };
export const TERRARIUM = { x: 2.05, z: 1.95 };
export const CABIN_HOST = { x: 0.4, z: -1.1 };

export function generateCabinLevel(): LevelDef {
  const room: RoomDef = {
    id: 0, name: "Casona", x0: -CABIN_W / 2, x1: CABIN_W / 2, z0: -CABIN_D / 2, z1: CABIN_D / 2, rug: "#c9803f", accent: "#7a4b35",
  };
  const furniture: FurnitureDef[] = [];
  const add = (kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra: Partial<FurnitureDef> = {}) => {
    furniture.push({ id: `cabin-${kind}-${furniture.length}`, kind, x, z, w, d, h, rot: 0, room: 0, burnable: false, variant: 0, ...extra });
  };
  const north = -CABIN_D / 2;
  const west = -CABIN_W / 2;
  // Pared norte: chimenea en el centro, copas y biblioteca a los lados.
  add("fireplace", 0.4, north + 0.62, 2.3, 0.9, 1.9);
  add("trophies", 2.3, north + 0.45, 1.15, 0.45, 1.05);
  add("shelf", -1.75, north + 0.4, 1.1, 0.4, 1.6);
  add("shelf", -2.95, north + 0.4, 1.1, 0.4, 1.6, { variant: 1 });
  // Rincón de lectura frente al fuego.
  add("sofa", -2.35, -0.35, 2.3, 0.9, 0.85, { rot: Math.PI / 2 });
  add("table", -0.95, -0.35, 1.0, 1.0, 0.5, { variant: 1 });
  // Rincón de Anya: las dos ventanas de la esquina que se ven desde fuera.
  add("sofa", CABIN_W / 2 - 0.75, north + 1.35, 1.75, 0.85, 0.85, { rot: -Math.PI / 2, variant: 1 });
  add("table", 3.35, north + 1.55, 0.8, 0.8, 0.48, { variant: 1 });
  // Dormitorio del este y cocina del oeste.
  add("bunk", CABIN_W / 2 - 0.85, 0.65, 1.15, 2.3, 1.7);
  add("counter", west + 0.62, 1.4, 2.2, 0.8, 0.9, { rot: Math.PI / 2 });
  // Mapa del bosque y equipo junto a la entrada.
  add("campmap", -2.45, 1.75, 1.7, 0.9, 0.85);
  // El gran terrario de los minijuegos: lo primero que se ve a la derecha al entrar.
  add("terrarium", TERRARIUM.x, TERRARIUM.z, 1.75, 1, 1.15, { variant: 1 });
  add("plant", west + 0.6, north + 0.6, 0.6, 0.6, 1, { variant: 2 });
  add("plant", CABIN_W / 2 - 0.6, CABIN_D / 2 - 0.6, 0.6, 0.6, 1, { variant: 2 });
  add("lamp", west + 0.55, -2.15, 0.45, 0.45, 1.25);
  add("crate", -2.1, CABIN_D / 2 - 0.62, 0.9, 0.8, 0.7);

  return {
    floor: 0, seed: 0xca51, layoutName: "Casona", scenario: "forest", rooms: [room],
    walls: [
      { x: (CABIN_WINDOWS.north.from - CABIN_W / 2) / 2 - 0.09, z: -CABIN_D / 2, w: CABIN_WINDOWS.north.from + CABIN_W / 2 + 0.18, d: 0.36 },
      { x: (CABIN_WINDOWS.north.from + CABIN_W / 2) / 2 + 0.09, z: -CABIN_D / 2, w: CABIN_W / 2 - CABIN_WINDOWS.north.from + 0.18, d: 0.36, h: CABIN_WINDOWS.sill },
      { x: -CABIN_W / 2, z: 0, w: 0.36, d: CABIN_D },
      { x: CABIN_W / 2, z: (CABIN_WINDOWS.east.to + CABIN_D / 2) / 2, w: 0.36, d: CABIN_D / 2 - CABIN_WINDOWS.east.to },
      { x: CABIN_W / 2, z: (CABIN_WINDOWS.east.to - CABIN_D / 2) / 2, w: 0.36, d: CABIN_WINDOWS.east.to + CABIN_D / 2, h: CABIN_WINDOWS.sill },
      // La fachada deja el hueco de la puerta.
      { x: -(CABIN_W / 4 + 0.35), z: CABIN_D / 2, w: CABIN_W / 2 - 0.7, d: 0.36 },
      { x: CABIN_W / 4 + 0.35, z: CABIN_D / 2, w: CABIN_W / 2 - 0.7, d: 0.36 },
      { x: 0, z: CABIN_D / 2 + 0.3, w: 1.6, d: 0.3 },
    ],
    portals: [], furniture, debris: [], npcSpots: [], spawns: [], extinguisherStations: [],
    wallArt: [
      { x: west + 0.2, z: -1.6, w: 0.9, color: "#f2dcc2", orientation: 3 },
      { x: -3.3, z: CABIN_D / 2 - 0.2, w: 0.85, color: "#d8e6db", orientation: 2 },
    ],
    playerStart: { x: 0, z: CABIN_D / 2 - 1.5 },
    stairs: { x: 0, z: 0 },
    palette: { wall: "#b98350", wallTrim: "#8a5a38", floor: "#c99a66", corridor: "#a9b49b", stair: "#f2b968", ink: "#2a2119" },
    width: CABIN_W, depth: CABIN_D, firstSpawnId: "",
  };
}
