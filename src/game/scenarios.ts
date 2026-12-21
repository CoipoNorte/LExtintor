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
  /** Conejos vivos a la vez como máximo. */
  maxRabbits: number;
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
  width: 46,
  depth: 34,
  startTime: 15,
  bonusTime: 15,
  maxFires: 4,
  maxRabbits: 3,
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
