import type { Palette } from "./level";
import type { ExtinguisherType, FireType } from "../rules/extinguishers";
import type { RabbitCostume } from "../actors/npc";
import { CREW_LOOKS, type RabbitLook } from "../actors/rabbitCast";

/**
 * Modos de escenario (supervivencia).
 *
 * Un escenario es un único mapa abierto, sin salas ni escalera, con un
 * extintor fijo, focos espontáneos y un temporizador que sube al apagar.
 * Están el Forestal, la Gasolinera, el Restaurante y el Centro de datos; los demás se añadirán en sus propias
 * entregas. Lo propio de cada mapa de trabajo vive en `sites/`.
 */
export type ScenarioId = "forest" | "gasolinera" | "servidores" | "cocina" | "fundidora" | "centro" | "laboratorio" | "playa" | "represa" | "reserva" | "basural";

export interface ScenarioGround {
  dirt: string;
  dirtDark: string;
  grass: string;
  grassDark: string;
  path: string;
}

export type ScenarioRabbitRole = "bombero" | "rescatista" | "instructor" | "nino" | "zorro" | "lider" | "paseante";

/** Conejo fijo del centro seguro, con su función al hablarle. */
export interface ScenarioCenterRabbit {
  id: string;
  role: ScenarioRabbitRole;
  name: string;
  x: number;
  z: number;
  costume: RabbitCostume;
  look: RabbitLook;
  /** Escala del conejo (los niños campistas son más pequeños). */
  scale?: number;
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
  /** Con el que se empieza. */
  extinguisher: ExtinguisherType;
  /** Los que ofrece el bombero. */
  extinguishers: ExtinguisherType[];
  /** Lo que se lee al ir a salir. */
  exitLabel: string;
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
  /** Carpa pequeña para salir del modo (EXIT). `rot` orienta la puerta y el cartel. */
  exitTent: { x: number; z: number; rot: number };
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
  extinguishers: ["A", "ABC"],
  exitLabel: "Salir del campamento",
  costume: "campero",
  width: 104,
  depth: 90,
  startTime: 15,
  bonusTime: 15,
  maxFires: 4,
  maxRabbits: 9,
  center: {
    x: 0,
    z: 0,
    radius: 9,
    rabbits: [
      { id: "forest-center-bombero", role: "bombero", name: "Conejo Bombero", x: -2.8, z: 1.2, costume: "overol", look: CREW_LOOKS.bombero },
      { id: "forest-center-rescatista", role: "rescatista", name: "Caléndula", x: 2.8, z: 1.2, costume: "rescatista", look: CREW_LOOKS.rescatista },
      { id: "forest-center-instructor", role: "instructor", name: "Conejo Instructor", x: 0, z: 2.4, costume: "lentes", look: CREW_LOOKS.instructor },
      { id: "forest-center-nino-1", role: "nino", name: "Conejito Campista", x: -1.3, z: 5.4, costume: "campero", scale: 0.6, look: CREW_LOOKS["nino-1"] },
      { id: "forest-center-nino-2", role: "nino", name: "Conejita Campista", x: 2.6, z: 5.2, costume: "campero", scale: 0.58, look: CREW_LOOKS["nino-2"] },
      { id: "forest-center-nino-3", role: "nino", name: "Conejito Campista", x: -3.4, z: -2.6, costume: "campero", scale: 0.62, look: CREW_LOOKS["nino-3"] },
    ],
  },
  waves: [10, 20, 30, 40],
  exitTent: { x: 3.2, z: -6.4, rot: 0 },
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

export const SCENARIO_GAS: ScenarioDef = {
  id: "gasolinera",
  name: "Gasolinera",
  tagline: "Vapores, derrames y mucha prisa. Prevenir vale más que apagar.",
  fireType: "B",
  extinguisher: "B",
  extinguishers: ["B", "BC", "A", "ABC"],
  exitLabel: "Tomar el bus de vuelta",
  costume: "lentes",
  width: 52,
  depth: 40,
  startTime: 25,
  bonusTime: 15,
  maxFires: 4,
  maxRabbits: 7,
  center: {
    x: 0,
    z: 9.8,
    radius: 6.4,
    rabbits: [
      { id: "gas-center-bombero", role: "bombero", name: "Conejo Bombero", x: -2.6, z: 9.2, costume: "overol", look: CREW_LOOKS.bombero },
      { id: "gas-center-instructor", role: "instructor", name: "Conejo Instructor", x: 1.8, z: 10.4, costume: "lentes", look: CREW_LOOKS.instructor },
    ],
  },
  waves: [10, 15, 20, 30],
  exitTent: { x: -5.4, z: 11.2, rot: 0 },
  fireControlMaxLevel: 3,
  fireControlBaseCost: 100,
  fireControlCostStep: 80,
  fireControlReduction: 0.12,
  palette: { wall: "#e9dcc3", wallTrim: "#c9473a", floor: "#6c7788", corridor: "#a9a69d", stair: "#f2b968", ink: "#2a2119" },
  ground: { dirt: "#8f8d88", dirtDark: "#7d7b77", grass: "#9fb36c", grassDark: "#879a58", path: "#a9a69d" },
};

export const SCENARIO_KITCHEN: ScenarioDef = {
  id: "cocina",
  name: "Restaurante",
  tagline: "Aceite, gas y hora punta. Aquí manda la tapa.",
  fireType: "K",
  extinguisher: "K",
  extinguishers: ["K", "A", "BC", "ABC"],
  exitLabel: "Tomar el bus de vuelta",
  costume: "cocinero",
  width: 44,
  depth: 32,
  startTime: 25,
  bonusTime: 15,
  maxFires: 4,
  maxRabbits: 6,
  center: {
    x: 0,
    z: 9.2,
    radius: 6,
    rabbits: [
      { id: "kitchen-center-bombero", role: "bombero", name: "Conejo Bombero", x: -2.4, z: 7.8, costume: "overol", look: CREW_LOOKS.bombero },
      { id: "kitchen-center-instructor", role: "instructor", name: "Conejo Instructor", x: 2.2, z: 8.4, costume: "lentes", look: CREW_LOOKS.instructor },
    ],
  },
  waves: [10, 15, 20, 30],
  exitTent: { x: -4.8, z: 13.2, rot: 0 },
  fireControlMaxLevel: 3,
  fireControlBaseCost: 100,
  fireControlCostStep: 80,
  fireControlReduction: 0.12,
  palette: { wall: "#f0e2c8", wallTrim: "#b5452f", floor: "#a8754c", corridor: "#c9a878", stair: "#f2b968", ink: "#2a2119" },
  ground: { dirt: "#a8754c", dirtDark: "#8d5f3e", grass: "#c9a878", grassDark: "#b08d5e", path: "#c9a878" },
};

export const SCENARIO_SERVERS: ScenarioDef = {
  id: "servidores",
  name: "Centro de datos",
  tagline: "Corriente, calor y lucecitas. Corta la fila y luego apaga.",
  fireType: "C",
  extinguisher: "BC",
  extinguishers: ["BC", "A", "B", "ABC"],
  exitLabel: "Tomar el bus de vuelta",
  costume: "lentes",
  width: 48,
  depth: 36,
  startTime: 25,
  bonusTime: 15,
  maxFires: 4,
  maxRabbits: 6,
  center: {
    x: 0,
    z: 10,
    radius: 6,
    rabbits: [
      { id: "dc-center-bombero", role: "bombero", name: "Conejo Bombero", x: -2.4, z: 8.4, costume: "overol", look: CREW_LOOKS.bombero },
      { id: "dc-center-instructor", role: "instructor", name: "Conejo Instructor", x: 2.2, z: 9, costume: "lentes", look: CREW_LOOKS.instructor },
    ],
  },
  waves: [10, 15, 20, 30],
  exitTent: { x: -5.6, z: 13.2, rot: 0 },
  fireControlMaxLevel: 3,
  fireControlBaseCost: 100,
  fireControlCostStep: 80,
  fireControlReduction: 0.12,
  palette: { wall: "#d7e0ea", wallTrim: "#4f7fae", floor: "#8d98a6", corridor: "#a9b4c0", stair: "#f2b968", ink: "#2a2119" },
  ground: { dirt: "#8d98a6", dirtDark: "#76818f", grass: "#a9b4c0", grassDark: "#939eab", path: "#a9b4c0" },
};

export const SCENARIO_FOUNDRY: ScenarioDef = {
  id: "fundidora",
  name: "Fundidora",
  tagline: "Metal que arde y metal que corre. Mira la luz antes de cruzar.",
  fireType: "D",
  extinguisher: "D",
  extinguishers: ["D", "BC", "ABC", "B", "A"],
  exitLabel: "Tomar el bus de vuelta",
  costume: "fundidor",
  width: 48,
  depth: 36,
  startTime: 25,
  bonusTime: 15,
  maxFires: 4,
  maxRabbits: 6,
  center: {
    x: 0,
    z: 10,
    radius: 6,
    rabbits: [
      { id: "fd-center-bombero", role: "bombero", name: "Conejo Bombero", x: -2.4, z: 8.4, costume: "overol", look: CREW_LOOKS.bombero },
      { id: "fd-center-instructor", role: "instructor", name: "Conejo Instructor", x: 2.2, z: 9, costume: "lentes", look: CREW_LOOKS.instructor },
    ],
  },
  waves: [10, 15, 20, 30],
  exitTent: { x: -5.6, z: 13.2, rot: 0 },
  fireControlMaxLevel: 3,
  fireControlBaseCost: 100,
  fireControlCostStep: 80,
  fireControlReduction: 0.12,
  palette: { wall: "#8a5f52", wallTrim: "#e0a23a", floor: "#6b5f5c", corridor: "#7d6f69", stair: "#f2b968", ink: "#2a2119" },
  ground: { dirt: "#6b5f5c", dirtDark: "#574c4a", grass: "#7d6f69", grassDark: "#695c58", path: "#7d6f69" },
};

export const SCENARIO_DOWNTOWN: ScenarioDef = {
  id: "centro",
  name: "Centro",
  tagline: "Tres plazas, dos docenas de puertas y la torre más alta de la ciudad.",
  fireType: "A",
  extinguisher: "ABC",
  extinguishers: ["ABC", "A", "BC", "K", "B"],
  exitLabel: "Tomar el bus de vuelta",
  costume: "rescatista",
  width: 118,
  depth: 68,
  startTime: 25,
  bonusTime: 15,
  maxFires: 4,
  maxRabbits: 6,
  center: {
    x: 0,
    z: 4.6,
    radius: 5,
    rabbits: [
      { id: "ct-center-bombero", role: "bombero", name: "Conejo Bombero", x: -2.6, z: 3.4, costume: "overol", look: CREW_LOOKS.bombero },
      { id: "ct-center-instructor", role: "instructor", name: "Conejo Instructor", x: 1.8, z: 3.8, costume: "lentes", look: CREW_LOOKS.instructor },
    ],
  },
  waves: [10, 15, 20, 30],
  exitTent: { x: -6, z: 8.8, rot: 0 },
  fireControlMaxLevel: 3,
  fireControlBaseCost: 100,
  fireControlCostStep: 80,
  fireControlReduction: 0.12,
  palette: { wall: "#e9d3b0", wallTrim: "#c98f74", floor: "#e2d6c0", corridor: "#d9b79a", stair: "#f2b968", ink: "#2a2119" },
  ground: { dirt: "#c9b08a", dirtDark: "#a98f6a", grass: "#8fae5c", grassDark: "#7a9a4c", path: "#d9c49a" },
};

export const SCENARIO_LAB: ScenarioDef = {
  id: "laboratorio",
  name: "Laboratorio",
  tagline: "Cuarenta conejos, una nube en un frasco y un cerro que vuelve a crecer.",
  fireType: "B",
  extinguisher: "BC",
  extinguishers: ["BC", "B", "ABC", "A", "K", "D"],
  exitLabel: "Tomar el bus de vuelta",
  costume: "lentes",
  width: 108,
  depth: 96,
  startTime: 25,
  bonusTime: 15,
  maxFires: 4,
  maxRabbits: 6,
  center: {
    x: 0,
    z: 10,
    radius: 6,
    rabbits: [
      { id: "lb-center-bombero", role: "bombero", name: "Conejo Bombero", x: -2.4, z: 8.4, costume: "overol", look: CREW_LOOKS.bombero },
      { id: "lb-center-instructor", role: "instructor", name: "Conejo Instructor", x: 2.2, z: 9, costume: "lentes", look: CREW_LOOKS.instructor },
    ],
  },
  waves: [10, 15, 20, 30],
  exitTent: { x: -5.6, z: 13.2, rot: 0 },
  fireControlMaxLevel: 3,
  fireControlBaseCost: 100,
  fireControlCostStep: 80,
  fireControlReduction: 0.12,
  palette: { wall: "#eae4f8", wallTrim: "#6a55b8", floor: "#efeafa", corridor: "#d9cdb4", stair: "#f2b968", ink: "#2a2119" },
  ground: { dirt: "#c9b08a", dirtDark: "#a98f6a", grass: "#93bb5e", grassDark: "#7ea54e", path: "#dcc79a" },
};

export const SCENARIO_BEACH: ScenarioDef = {
  id: "playa",
  name: "Playa",
  tagline: "Mar, pozas, una excavación y gente que cuida lo que quiere.",
  fireType: "A",
  extinguisher: "ABC",
  extinguishers: ["ABC", "A", "K", "B", "BC"],
  exitLabel: "Tomar el bus de vuelta",
  costume: "campero",
  width: 112,
  depth: 80,
  startTime: 25,
  bonusTime: 15,
  maxFires: 4,
  maxRabbits: 6,
  center: {
    x: 0,
    z: 12.4,
    radius: 6,
    rabbits: [
      { id: "pl-center-bombero", role: "bombero", name: "Conejo Bombero", x: -2.6, z: 11, costume: "overol", look: CREW_LOOKS.bombero },
      { id: "pl-center-instructor", role: "instructor", name: "Conejo Instructor", x: 4.4, z: 13.4, costume: "lentes", look: CREW_LOOKS.instructor },
    ],
  },
  waves: [10, 15, 20, 30],
  exitTent: { x: -5.6, z: 15.4, rot: 0 },
  fireControlMaxLevel: 3,
  fireControlBaseCost: 100,
  fireControlCostStep: 80,
  fireControlReduction: 0.12,
  palette: { wall: "#fdf3dc", wallTrim: "#4fb0c9", floor: "#f0d9a4", corridor: "#d9b98a", stair: "#f2b968", ink: "#2a2119" },
  ground: { dirt: "#c9b08a", dirtDark: "#a98f6a", grass: "#93bb5e", grassDark: "#7ea54e", path: "#dcc79a" },
};

export const SCENARIO_DAM: ScenarioDef = {
  id: "represa",
  name: "Represa",
  tagline: "Una presa, un lago, cinco molinos y un prado que quiere volver.",
  fireType: "A",
  extinguisher: "ABC",
  extinguishers: ["ABC", "A", "K", "B", "BC"],
  exitLabel: "Tomar el bus de vuelta",
  costume: "campero",
  width: 104,
  depth: 132,
  startTime: 25,
  bonusTime: 15,
  maxFires: 4,
  maxRabbits: 6,
  center: {
    x: -14,
    z: 49,
    radius: 6,
    rabbits: [
      { id: "rp-center-bombero", role: "bombero", name: "Conejo Bombero", x: -17, z: 49.6, costume: "overol", look: CREW_LOOKS.bombero },
      { id: "rp-center-instructor", role: "instructor", name: "Conejo Instructor", x: -10.6, z: 49, costume: "lentes", look: CREW_LOOKS.instructor },
    ],
  },
  waves: [10, 15, 20, 30],
  exitTent: { x: -20.6, z: 52.6, rot: 0 },
  fireControlMaxLevel: 3,
  fireControlBaseCost: 100,
  fireControlCostStep: 80,
  fireControlReduction: 0.12,
  palette: { wall: "#fdf3dc", wallTrim: "#5f8f5a", floor: "#dfe0c4", corridor: "#b9b48a", stair: "#f2b968", ink: "#2a2119" },
  ground: { dirt: "#c9b08a", dirtDark: "#a98f6a", grass: "#8fae5c", grassDark: "#7a9a4c", path: "#d3bd90" },
};

export const SCENARIO_DUMP: ScenarioDef = {
  id: "basural",
  name: "Basural",
  tagline: "Torres de lo que alguien quiso, y gente que limpia igual.",
  fireType: "A",
  extinguisher: "ABC",
  extinguishers: ["ABC", "A", "B", "BC"],
  exitLabel: "Tomar el bus",
  costume: "campero",
  width: 84,
  depth: 76,
  startTime: 25,
  bonusTime: 15,
  maxFires: 4,
  maxRabbits: 5,
  center: {
    x: -5,
    z: 28,
    radius: 6,
    rabbits: [
      { id: "ba-center-bombero", role: "bombero", name: "Conejo Bombero", x: -8, z: 28.4, costume: "overol", look: CREW_LOOKS.bombero },
      { id: "ba-center-instructor", role: "instructor", name: "Conejo Instructor", x: -1.8, z: 28, costume: "lentes", look: CREW_LOOKS.instructor },
    ],
  },
  waves: [10, 15, 20, 30],
  exitTent: { x: -5.6, z: 32.6, rot: 0 },
  fireControlMaxLevel: 3,
  fireControlBaseCost: 100,
  fireControlCostStep: 80,
  fireControlReduction: 0.12,
  palette: { wall: "#c9c2ae", wallTrim: "#6b6a4f", floor: "#a59d88", corridor: "#8f8571", stair: "#b89a5c", ink: "#2a2119" },
  ground: { dirt: "#7d725c", dirtDark: "#665d4b", grass: "#7f7f55", grassDark: "#6a6b46", path: "#8f8571" },
};

export const SCENARIO_RESERVE: ScenarioDef = {
  id: "reserva",
  name: "Reserva",
  tagline: "Araucarias de mil años, senderos delgados y mucho que cuidar.",
  fireType: "A",
  extinguisher: "ABC",
  extinguishers: ["ABC", "A", "K"],
  exitLabel: "Tomar el bus azul",
  costume: "campero",
  width: 122,
  depth: 126,
  startTime: 25,
  bonusTime: 15,
  maxFires: 4,
  maxRabbits: 6,
  center: {
    x: 0,
    z: 53,
    radius: 6,
    rabbits: [
      { id: "ra-center-bombero", role: "bombero", name: "Conejo Bombero", x: -5.4, z: 54.6, costume: "overol", look: CREW_LOOKS.bombero },
      { id: "ra-center-instructor", role: "instructor", name: "Conejo Instructor", x: 3, z: 54, costume: "lentes", look: CREW_LOOKS.instructor },
    ],
  },
  waves: [10, 15, 20, 30],
  exitTent: { x: 9, z: 57.4, rot: 0 },
  fireControlMaxLevel: 3,
  fireControlBaseCost: 100,
  fireControlCostStep: 80,
  fireControlReduction: 0.12,
  palette: { wall: "#fdf3dc", wallTrim: "#5f8f5a", floor: "#dfe0c4", corridor: "#b9b48a", stair: "#f2b968", ink: "#2a2119" },
  ground: { dirt: "#c9b08a", dirtDark: "#a98f6a", grass: "#7fa352", grassDark: "#6a8f44", path: "#d3bd90" },
};

/** Escenarios jugables. La lista crece con cada entrega. */
export const SCENARIOS: ScenarioDef[] = [SCENARIO_FOREST, SCENARIO_GAS, SCENARIO_KITCHEN, SCENARIO_SERVERS, SCENARIO_FOUNDRY, SCENARIO_DOWNTOWN, SCENARIO_LAB, SCENARIO_BEACH, SCENARIO_DAM, SCENARIO_RESERVE, SCENARIO_DUMP];

export function getScenario(id: ScenarioId): ScenarioDef | undefined {
  return SCENARIOS.find((scenario) => scenario.id === id);
}
