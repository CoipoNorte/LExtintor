import type { Palette } from "./level";
import type { ExtinguisherType, FireType } from "./extinguishers";
import type { RabbitCostume } from "./npc";

/**
 * Modos de escenario (supervivencia).
 *
 * Un escenario es un único mapa abierto, sin salas ni escalera, con un
 * extintor fijo, focos espontáneos y un temporizador que sube al apagar.
 * Por ahora solo está disponible el Forestal; los demás se añadirán en sus
 * propias entregas.
 */
export type ScenarioId = "forest" | "gasolinera" | "servidores" | "cocina" | "fundidora";

export interface ScenarioGround {
  dirt: string;
  dirtDark: string;
  grass: string;
  grassDark: string;
  path: string;
}

export type ScenarioRabbitRole = "bombero" | "rescatista" | "instructor";

/** Conejo fijo del centro seguro, con su función al hablarle. */
export interface ScenarioCenterRabbit {
  id: string;
  role: ScenarioRabbitRole;
  name: string;
  x: number;
  z: number;
  costume: RabbitCostume;
}

/** Centro seguro del mapa: zona despejada sin focos y con conejos fijos. */
export interface ScenarioCenter {
  x: number;
  z: number;
  /** Radio sin puntos de foco ni obstáculos grandes. */
  radius: number;
  rabbits: ScenarioCenterRabbit[];
}

export interface ScenarioDef {
  id: ScenarioId;
  name: string;
  tagline: string;
  fireType: FireType;
  extinguisher: ExtinguisherType;
  costume: RabbitCostume;
  width: number;
  depth: number;
  /** Segundos iniciales del temporizador. */
  startTime: number;
  /** Segundos que da cada foco apagado. */
  bonusTime: number;
  /** Focos encendidos a la vez como máximo. */
  maxFires: number;
  /** Conejos nerviosos (fuera del centro) vivos a la vez como máximo. */
  maxRabbits: number;
  /** Centro seguro del mapa. */
  center: ScenarioCenter;
  /** Tamaño de cada oleada. Si hay más oleadas, se repite el último valor. */
  waves: number[];
  /** Carpa pequeña para salir del modo (EXIT). */
  exitTent: { x: number; z: number };
  /** Mejora Control Contra Focos: niveles, coste base y reducción por nivel. */
  fireControlMaxLevel: number;
  fireControlBaseCost: number;
  fireControlCostStep: number;
  fireControlReduction: number;
  palette: Palette;
  ground: ScenarioGround;
}

export const SCENARIO_FOREST: ScenarioDef = {
  id: "forest",
  name: "Forestal",
  tagline: "Un claro enorme entre pinos. El viento aviva las brasas.",
  fireType: "A",
  extinguisher: "A",
  costume: "campero",
  width: 64,
  depth: 46,
  startTime: 15,
  bonusTime: 15,
  maxFires: 4,
  maxRabbits: 3,
  center: {
    x: 0,
    z: 0,
    radius: 9,
    rabbits: [
      { id: "forest-center-bombero", role: "bombero", name: "Conejo Bombero", x: -2.8, z: 1.2, costume: "overol" },
      { id: "forest-center-rescatista", role: "rescatista", name: "Conejo Rescatista", x: 2.8, z: 1.2, costume: "campero" },
      { id: "forest-center-instructor", role: "instructor", name: "Conejo Instructor", x: 0, z: 2.4, costume: "lentes" },
    ],
  },
  waves: [10, 20, 30, 40],
  exitTent: { x: 5.9, z: 4.6 },
  fireControlMaxLevel: 3,
  fireControlBaseCost: 100,
  fireControlCostStep: 80,
  fireControlReduction: 0.12,
  palette: {
    wall: "#4e6b3f",
    wallTrim: "#6f8a4f",
    floor: "#8f7d55",
    corridor: "#6f8a4a",
    stair: "#f2b968",
    ink: "#2a2119",
  },
  ground: {
    dirt: "#8f7d55",
    dirtDark: "#7a6a46",
    grass: "#6f8a4a",
    grassDark: "#5d783d",
    path: "#b09a70",
  },
};

/** Escenarios jugables. La lista crece con cada entrega. */
export const SCENARIOS: ScenarioDef[] = [SCENARIO_FOREST];

export function getScenario(id: ScenarioId): ScenarioDef | undefined {
  return SCENARIOS.find((scenario) => scenario.id === id);
}
