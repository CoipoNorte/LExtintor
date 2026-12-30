import type { FurnitureKind } from "../world/levelTypes";

/** Textos de la interacción por objetos. Para traducirla basta con este archivo y `furnitureLabels.ts`. */
export const ASK: { role: string; question: string; nothing: string; names: Partial<Record<FurnitureKind, string>> } = {
  role: "¿Qué hacemos?",
  question: "Aquí se pueden hacer varias cosas.",
  nothing: "Nada, gracias",
  // Solo donde el nombre del catálogo no dice qué es para quien juega.
  names: { desk: "Computadora", counter: "Cocina", stove: "Cocina", roulette: "Ruleta", slots: "Tragaperras" },
};
export const CANOE = { sail: "Navegar a la otra orilla", race: "Carrera de canoas" };
