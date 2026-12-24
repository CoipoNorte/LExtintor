/**
 * Sistema de extintores por tipo de fuego (fuente única de verdad).
 *
 * Clases de fuego:
 *   A  Madera, papel, tela y demás combustibles ordinarios.
 *   B  Líquidos inflamables (gasolina, disolventes…).
 *   C  Equipos eléctricos bajo tensión.
 *   D  Metales combustibles (sodio, potasio, magnesio…).
 *   K  Aceites y grasas vegetales de cocina.
 *
 * Extintores portados por Momo (se cambian con la tecla secundaria, B por defecto):
 *   A   Solo clase A (agua).
 *   B   Solo clase B (espuma AFFF).
 *   ABC Multipropósito: apaga A, B y C. Es el extintor inicial.
 *   BC  Apaga B y C (CO2), pero NO la clase A.
 *   D   Solo metales combustibles.
 *   K   Solo aceites y grasas vegetales.
 *
 * No hay cargas ni recarga: lo que decide si un foco se apaga es el tipo
 * elegido. El generador reparte los 6 tipos de extintor (A, B, ABC, BC, D, K)
 * en 6 salas distintas elegidas de forma semialeatoria: una muestra completa
 * por piso y como máximo una estación por habitación. El ideal de cada fuego
 * da +50% de puntos. ABC es válido para A/B/C pero no ideal.
 */

export type ExtinguisherType = "A" | "B" | "ABC" | "BC" | "D" | "K" | "X";
export type FireType = "A" | "B" | "C" | "D" | "K";

/** Los 6 tipos normales que se reparten por piso y ciclan con la tecla B. */
export const EXTINGUISHER_ORDER: ExtinguisherType[] = ["A", "B", "ABC", "BC", "D", "K"];
/** Todos los tipos, incluido el especial X (se desbloquea al terminar el juego). */
export const EXTINGUISHER_TYPES: ExtinguisherType[] = [...EXTINGUISHER_ORDER, "X"];
export const FIRE_TYPES: FireType[] = ["A", "B", "C", "D", "K"];

/** Qué fuegos apaga cada extintor. X sirve para todas las clases. */
export const EXTINGUISHER_COVERS: Record<ExtinguisherType, FireType[]> = {
  A: ["A"],
  B: ["B"],
  ABC: ["A", "B", "C"],
  BC: ["B", "C"],
  D: ["D"],
  K: ["K"],
  X: ["A", "B", "C", "D", "K"],
};

/** Qué extintores pueden apagar cada clase de fuego (inverso de arriba). Ojo: la A también la apaga el ABC. */
export const FIRE_COVERS: Record<FireType, ExtinguisherType[]> = {
  A: ["A", "ABC", "X"],
  B: ["B", "ABC", "BC", "X"],
  C: ["ABC", "BC", "X"],
  D: ["D", "X"],
  K: ["K", "X"],
};

/**
 * Extintor ideal por clase (bonus +50%). ABC nunca es ideal.
 */
export const IDEAL_EXTINGUISHER: Record<FireType, ExtinguisherType> = {
  A: "A",
  B: "B",
  C: "BC",
  D: "D",
  K: "K",
};

export function idealExtinguisherForFireType(fireType: FireType): ExtinguisherType {
  return IDEAL_EXTINGUISHER[fireType];
}

export function nextExtinguisher(current: ExtinguisherType): ExtinguisherType {
  const i = EXTINGUISHER_ORDER.indexOf(current);
  return EXTINGUISHER_ORDER[(i + 1) % EXTINGUISHER_ORDER.length] ?? "ABC";
}

/** Qué pasa de verdad al usar el extintor que no toca. */
export type MisuseEffect = "shock" | "splash" | "boil" | "blast" | "rekindle" | "useless";
export interface Misuse {
  effect: MisuseEffect;
  /** Aviso corto sobre el foco. */
  title: string;
  /** Por qué ocurre, en una frase. */
  lesson: string;
  /** Si además nace un foco nuevo al insistir. */
  spreads: boolean;
}

export function misuseOf(extinguisher: ExtinguisherType, fire: FireType): Misuse {
  const wet = extinguisher === "A" || extinguisher === "B" || extinguisher === "K";
  if (fire === "C" && wet) return { effect: "shock", title: "¡Cortocircuito!", lesson: "El líquido conduce la electricidad: saltan chispas y prenden otro foco.", spreads: true };
  if (fire === "D" && (wet || extinguisher === "BC")) {
    return { effect: "blast", title: "¡Reacción del metal!", lesson: extinguisher === "BC" ? "El metal ardiendo roba el oxígeno del CO₂ y arde con más fuerza." : "El metal ardiendo separa el hidrógeno del agua, y ese gas estalla.", spreads: true };
  }
  if (fire === "K" && (extinguisher === "A" || extinguisher === "B")) return { effect: "boil", title: "¡Llamarada de aceite!", lesson: "El agua hierve de golpe bajo el aceite y lo lanza en llamas.", spreads: true };
  if (fire === "K") return { effect: "splash", title: "¡Salpica el aceite!", lesson: "El chorro a presión salpica y el aceite, aún caliente, vuelve a prender.", spreads: extinguisher === "BC" };
  if (fire === "B" && wet) return { effect: "splash", title: "¡El líquido se esparce!", lesson: "El combustible flota sobre el agua y lleva las llamas a otra parte.", spreads: true };
  if (fire === "A" && extinguisher === "BC") return { effect: "rekindle", title: "¡Vuelve a prender!", lesson: "El CO₂ ahoga la llama, pero no enfría la brasa: se reaviva.", spreads: false };
  return { effect: "useless", title: "No hace efecto", lesson: "Este agente no está hecho para ese combustible: pierdes un tiempo valioso.", spreads: false };
}

export function canExtinguish(fireType: FireType, extinguisher: ExtinguisherType): boolean {
  return EXTINGUISHER_COVERS[extinguisher].includes(fireType);
}

export function parseFireType(value: string | null | undefined): FireType {
  const v = (value ?? "").trim().toUpperCase();
  return (FIRE_TYPES as string[]).includes(v) ? (v as FireType) : "A";
}

export function parseExtinguisherType(value: string | null | undefined): ExtinguisherType {
  const v = (value ?? "").trim().toUpperCase();
  return (EXTINGUISHER_TYPES as string[]).includes(v) ? (v as ExtinguisherType) : "ABC";
}

export const EXTINGUISHER_NAMES: Record<ExtinguisherType, string> = {
  A: "A",
  B: "B",
  ABC: "ABC",
  BC: "BC",
  D: "D",
  K: "K",
  X: "Tipo X",
};
  /** Solo la letra para mensajes rápidos de cambio de extintor. */

export const FIRE_NAMES: Record<FireType, string> = {
  A: "Fuego de madera y tela",
  B: "Fuego de gasolina y líquidos",
  C: "Fuego eléctrico",
  D: "Fuego de metales",
  K: "Fuego de aceites y grasas",
};

/** Colores fieles a los extintores reales: cuerpo y banda de clase. */
export interface ExtinguisherVisual {
  body: string;
  band: string;
  bandText: string;
}
export const EXTINGUISHER_VISUALS: Record<ExtinguisherType, ExtinguisherVisual> = {
  // Tipo A (agua): acero inoxidable, con la banda verde de su clase.
  A: { body: "#c3cad0", band: "#2e7d46", bandText: "#ffffff" },
  // Tipo ABC (polvo): rojo con banda azul, como en la norma europea.
  ABC: { body: "#c1272d", band: "#2456a6", bandText: "#ffffff" },
  // Tipo BC (CO₂): rojo con banda negra.
  BC: { body: "#c1272d", band: "#1b1b1d", bandText: "#ffffff" },
  // Tipo B (espuma): rojo con banda crema.
  B: { body: "#c1272d", band: "#f0dfae", bandText: "#2a2119" },
  // Tipo D: cuerpo amarillo.
  D: { body: "#e3a008", band: "#3b3832", bandText: "#2a2119" },
  // Tipo K (acetato de potasio): acero inoxidable con banda amarilla.
  K: { body: "#dde2e4", band: "#f0c419", bandText: "#2a2119" },
  // Tipo X: cuerpo amarillo queso con manchas redondas más oscuras. Apaga todas las clases.
  X: { body: "#f7c948", band: "#c98a18", bandText: "#3a2508" },
};

/** Insignia que se muestra sobre cada fuego: fondo por clase, letra del fuego. */
export interface FireVisual {
  background: string;
  text: string;
}
export const FIRE_VISUALS: Record<FireType, FireVisual> = {
  A: { background: "#2e7d46", text: "#ffffff" },
  B: { background: "#c1272d", text: "#ffffff" },
  C: { background: "#2456a6", text: "#ffffff" },
  D: { background: "#e3a008", text: "#2a2119" },
  K: { background: "#232326", text: "#ffffff" },
};

/**
 * Clase de fuego de un mueble quemable, decidida por el generador.
 * `variant` (0-3, del propio generador) separa los casos ambiguos:
 * el archivador metálico con polvo especial es D y el carrito con bidones es B.
 */
export function fireTypeForFurnitureKind(kind: string, variant: number): FireType {
  switch (kind) {
    case "printer":
    case "rack":
    case "treadmill":
    case "vending":
    case "projector":
    case "notebook":
    case "screen":
    case "aicore":
    case "slots":
      return "C";
    case "counter":
    case "fridge":
    case "stove":
    case "banquet":
      return "K";
    case "cabinet":
      return variant === 3 ? "D" : "A";
    case "cart":
      return variant < 2 ? "B" : "D";
    case "tank":
    case "sportscar":
    case "motorbike":
      return "B";
    case "ingot":
    case "gold":
    case "bullion":
      return "D";
    default:
      // desk, table, sofa, shelf y cualquier otro combustible ordinario.
      return "A";
  }
}
