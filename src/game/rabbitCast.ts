/**
 * Reparto de conejos. Cada uno está diseñado a mano: pelaje, orejas, mirada,
 * ropa, accesorio y forma de moverse, para que se reconozca de un vistazo.
 */

export type EarStyle = "up" | "long" | "short" | "lop" | "half";
export type EyeStyle = "round" | "wide" | "sleepy" | "happy" | "lashes";
export type Marking = "none" | "patch" | "blaze" | "spots" | "mask" | "socks";
export type Outfit = "vest" | "sweater" | "stripes" | "shirt" | "dress" | "overalls" | "coat" | "apron";
export type Headgear =
  | "none" | "bow" | "flower" | "headphones" | "beret" | "beanie" | "cap" | "pencil"
  | "nightcap" | "explorer" | "bandana" | "straw" | "crown" | "leaf";
export type Gear =
  | "glasses" | "tie" | "bowtie" | "scarf" | "satchel" | "badge" | "camera" | "mug"
  | "book" | "clipboard" | "brush" | "drum" | "ladle" | "teeth" | "freckles";

export interface RabbitLook {
  fur: string;
  /** Hocico y barriga. */
  light: string;
  /** Color de manchas, calcetines y puntas de las orejas. */
  mark: string;
  marking: Marking;
  ears: EarStyle;
  earTips?: boolean;
  eyes: EyeStyle;
  /** Cejas: preocupadas (-1), rectas (0) o decididas (1). Sin valor, no lleva. */
  brows?: -1 | 0 | 1;
  /** Anchura y altura del cuerpo respecto al conejo base (0.88 a 1.16). */
  girth: number;
  height: number;
  outfit: Outfit;
  /** Color principal y secundario de la ropa. */
  cloth: string;
  trim: string;
  head: Headgear;
  headColor: string;
  gear: Gear[];
  /** Carácter al moverse: ritmo, altura del salto y balanceo (1 = normal). */
  tempo: number;
  bounce: number;
  sway: number;
}

export interface RabbitCharacter {
  name: string;
  job: string;
  thanks: string;
  look: RabbitLook;
}

const base: RabbitLook = {
  fur: "#f4eee3", light: "#fffaf0", mark: "#c99a6b", marking: "none", ears: "up", eyes: "round",
  girth: 1, height: 1, outfit: "vest", cloth: "#7fae85", trim: "#e2f0cd", head: "none", headColor: "#d9694f",
  gear: [], tempo: 1, bounce: 1, sway: 1,
};
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...base, ...part });

/** Plantilla del Edificio X. En un mismo piso nunca se repite nadie. */
export const OFFICE_CAST: RabbitCharacter[] = [
  { name: "Abril", job: "recepcionista", thanks: "¡Y sin perder ni una llamada!", look: look({ fur: "#f7e6d2", mark: "#e0a878", earTips: true, eyes: "lashes", outfit: "dress", cloth: "#e58a86", trim: "#fff0dc", head: "bow", headColor: "#d9534f", tempo: 1.15, bounce: 1.1 }) },
  { name: "Nico", job: "programador", thanks: "Menos mal que guardé los cambios.", look: look({ fur: "#8d9299", light: "#dfe2e2", mark: "#5f656d", marking: "mask", ears: "half", eyes: "sleepy", girth: 0.92, height: 1.06, outfit: "sweater", cloth: "#4d6a8c", trim: "#a9c6dd", head: "headphones", headColor: "#e8743b", gear: ["glasses"], tempo: 0.85, bounce: 0.75 }) },
  { name: "Olga", job: "contable", thanks: "Todo cuadra: un conejo, una vida.", look: look({ fur: "#b98b62", light: "#f0dcc0", mark: "#8a6040", ears: "lop", eyes: "round", brows: 1, girth: 1.12, height: 0.95, outfit: "coat", cloth: "#6f5a86", trim: "#e6d5a8", gear: ["glasses", "clipboard"], tempo: 0.85, bounce: 0.7 }) },
  { name: "Teo", job: "diseñador", thanks: "¡Ese rojo fuego era demasiado!", look: look({ fur: "#fbf7ee", mark: "#3f3a3a", marking: "patch", ears: "long", girth: 0.9, height: 1.1, outfit: "stripes", cloth: "#f4f0e6", trim: "#33465f", head: "beret", headColor: "#c8463c", gear: ["scarf"], sway: 1.4 }) },
  { name: "Vera", job: "jefa de planta", thanks: "Le subo el sueldo. En zanahorias.", look: look({ fur: "#4c4648", light: "#cfc4bb", mark: "#2f2a2c", ears: "long", eyes: "lashes", brows: 1, height: 1.1, girth: 0.95, outfit: "coat", cloth: "#2f5d62", trim: "#f2c14e", gear: ["bowtie", "badge"], tempo: 0.9, bounce: 0.8, sway: 0.6 }) },
  { name: "Santi", job: "becario", thanks: "¡Era mi primer día!", look: look({ fur: "#e8c48f", light: "#fff3da", mark: "#c98f52", marking: "blaze", ears: "short", eyes: "wide", brows: -1, girth: 0.88, height: 0.86, outfit: "shirt", cloth: "#fbf8f0", trim: "#5c9bc4", gear: ["tie", "badge", "teeth"], tempo: 1.3, bounce: 1.35, sway: 1.3 }) },
  { name: "Carmela", job: "reina del café", thanks: "Le debo un café con zanahoria.", look: look({ fur: "#7b5138", light: "#e5c7a2", mark: "#55351f", marking: "socks", ears: "up", eyes: "happy", girth: 1.14, height: 0.96, outfit: "apron", cloth: "#d8a04c", trim: "#fff4dd", gear: ["mug"], tempo: 1.05 }) },
  { name: "Lupe", job: "jardinera", thanks: "¡Y mis plantas también se salvan!", look: look({ fur: "#d9b38c", light: "#fbeeda", mark: "#a9794f", marking: "spots", ears: "lop", eyes: "happy", girth: 1.06, outfit: "overalls", cloth: "#5b8a5a", trim: "#f4d9a0", head: "flower", headColor: "#f3a0b4", gear: ["freckles"], sway: 1.25 }) },
  { name: "Ramón", job: "mantenimiento", thanks: "Eso no se arregla con cinta.", look: look({ fur: "#a7a29a", light: "#eae5da", mark: "#77716a", ears: "short", eyes: "round", brows: 0, girth: 1.16, height: 1.02, outfit: "overalls", cloth: "#4b6fa3", trim: "#e9a13b", head: "cap", headColor: "#e9a13b", tempo: 0.8, bounce: 0.65, sway: 0.8 }) },
  { name: "Iris", job: "analista", thanks: "Probabilidad de rescate: ¡100 %!", look: look({ fur: "#cfd6e2", light: "#ffffff", mark: "#8f9db8", earTips: true, ears: "up", eyes: "wide", girth: 0.9, height: 1.04, outfit: "coat", cloth: "#f2f4f1", trim: "#7c8fc9", head: "pencil", headColor: "#f2b233", gear: ["glasses"], tempo: 1.1 }) },
  { name: "Félix", job: "del coro", thanks: "¡Bravo, bravísimo!", look: look({ fur: "#f1d9a8", light: "#fffbe9", mark: "#d2a75c", marking: "blaze", ears: "half", eyes: "happy", girth: 1.05, outfit: "vest", cloth: "#8a3f56", trim: "#f0c75e", gear: ["bowtie"], tempo: 1.1, bounce: 1.2, sway: 1.7 }) },
  { name: "Mora", job: "bibliotecaria", thanks: "Shhh… gracias.", look: look({ fur: "#96705f", light: "#ecd7c6", mark: "#6d4c3e", ears: "lop", eyes: "sleepy", girth: 0.98, height: 0.94, outfit: "sweater", cloth: "#7a4f7d", trim: "#d9b7da", gear: ["glasses", "book"], tempo: 0.75, bounce: 0.6, sway: 0.7 }) },
  { name: "Gael", job: "mensajero", thanks: "¡Entrega urgente: yo mismo!", look: look({ fur: "#c4774a", light: "#f8dfc2", mark: "#8d4a29", marking: "socks", ears: "long", eyes: "round", brows: 1, girth: 0.92, height: 1.02, outfit: "vest", cloth: "#e3b23c", trim: "#6b4a2f", head: "cap", headColor: "#6b4a2f", gear: ["satchel"], tempo: 1.35, bounce: 1.3 }) },
  { name: "Dora", job: "costurera", thanks: "Un poco más y me chamusco la cola.", look: look({ fur: "#f3cfc6", light: "#fff4ee", mark: "#dc9f94", ears: "short", eyes: "lashes", girth: 1.1, height: 0.9, outfit: "dress", cloth: "#5f9c96", trim: "#f7e3b2", head: "flower", headColor: "#f6cf57", gear: ["scarf"], sway: 1.2 }) },
  { name: "Hugo", job: "del turno de noche", thanks: "¿Eh? ¿Ya es de día?", look: look({ fur: "#6f7f93", light: "#d5dde2", mark: "#4b586a", ears: "lop", eyes: "sleepy", girth: 1.1, height: 0.98, outfit: "stripes", cloth: "#dfe7ec", trim: "#6d8fb3", head: "nightcap", headColor: "#5b7fa8", tempo: 0.65, bounce: 0.55, sway: 1.5 }) },
  { name: "Pía", job: "fotógrafa", thanks: "¡Quieto, que esta sale en portada!", look: look({ fur: "#fdf9f1", mark: "#c78754", marking: "spots", ears: "up", earTips: true, eyes: "wide", girth: 0.94, height: 0.97, outfit: "stripes", cloth: "#f6c7a0", trim: "#c65f3f", head: "beanie", headColor: "#3f7f78", gear: ["camera", "teeth"], tempo: 1.2, bounce: 1.15 }) },
];

/** Campistas del Forestal, en el orden de su nombre y vestidos según su oficio. */
export const CAMPER_CAST: Array<{ name: string; look: RabbitLook }> = [
  // cocinero
  { name: "Miga", look: look({ fur: "#f3dfbd", mark: "#cf9f62", ears: "lop", eyes: "happy", girth: 1.14, height: 0.94, outfit: "apron", cloth: "#d8654a", trim: "#fff4dd", head: "bandana", headColor: "#d8654a", gear: ["ladle"] }) },
  // lector
  { name: "Tomás", look: look({ fur: "#9b7a62", light: "#ead8c4", mark: "#6e513d", ears: "up", eyes: "round", brows: 0, girth: 0.9, height: 1.06, outfit: "sweater", cloth: "#b5893f", trim: "#f0dcae", gear: ["glasses", "book"], tempo: 0.8, bounce: 0.7 }) },
  // pintora
  { name: "Nube", look: look({ fur: "#ffffff", mark: "#b9cbe0", marking: "patch", ears: "long", eyes: "lashes", girth: 0.94, height: 1.05, outfit: "overalls", cloth: "#6f9fc4", trim: "#f3b1a0", head: "beret", headColor: "#6f9fc4", gear: ["brush"], sway: 1.3 }) },
  // bromista
  { name: "Pipo", look: look({ fur: "#e0a35c", light: "#fff0d2", mark: "#b0713a", marking: "blaze", ears: "half", eyes: "wide", brows: 1, girth: 0.92, height: 0.9, outfit: "stripes", cloth: "#f7e08a", trim: "#d5543f", head: "cap", headColor: "#d5543f", gear: ["teeth", "freckles"], tempo: 1.4, bounce: 1.5, sway: 1.6 }) },
  // dormilón
  { name: "Maní", look: look({ fur: "#c9a57c", light: "#f6e6cd", mark: "#9c774f", ears: "lop", eyes: "sleepy", girth: 1.16, height: 0.92, outfit: "sweater", cloth: "#7d8fb5", trim: "#d3dcee", head: "nightcap", headColor: "#8b6fae", tempo: 0.6, bounce: 0.5, sway: 1.6 }) },
  // senderista
  { name: "Lola", look: look({ fur: "#d58c5f", light: "#ffe6cf", mark: "#9d5836", marking: "socks", ears: "up", eyes: "lashes", brows: 1, height: 1.02, outfit: "vest", cloth: "#4f7f5e", trim: "#f0d58c", head: "explorer", headColor: "#9a7850", gear: ["satchel", "scarf"], tempo: 1.2, bounce: 1.15 }) },
  // tímido
  { name: "Bruno", look: look({ fur: "#6a4a38", light: "#d9bda2", mark: "#48301f", ears: "short", eyes: "wide", brows: -1, girth: 1.1, height: 1.04, outfit: "sweater", cloth: "#8fa86b", trim: "#dfe6bd", gear: ["scarf"], tempo: 0.8, bounce: 0.6, sway: 0.6 }) },
  // músico
  { name: "Ceniza", look: look({ fur: "#8f8f94", light: "#e4e2de", mark: "#5b5b61", marking: "spots", ears: "half", eyes: "happy", girth: 0.98, outfit: "vest", cloth: "#a8453d", trim: "#f2c65a", head: "straw", headColor: "#e3c06c", gear: ["drum"], tempo: 1.15, bounce: 1.1, sway: 1.9 }) },
  // cocinera
  { name: "Pepa", look: look({ fur: "#4f4542", light: "#cdbdb0", mark: "#2f2826", ears: "long", eyes: "lashes", girth: 1.08, height: 1.0, outfit: "apron", cloth: "#5f9a8a", trim: "#fdf1d6", head: "flower", headColor: "#ef8a5a", gear: ["ladle"] }) },
  // lector
  { name: "Tino", look: look({ fur: "#f6ecdc", mark: "#a88a6c", marking: "mask", ears: "lop", eyes: "wide", girth: 0.92, height: 0.88, outfit: "shirt", cloth: "#9ec5b0", trim: "#476b5b", head: "leaf", headColor: "#6f9c4e", gear: ["bowtie", "book"], tempo: 0.95 }) },
  // pintora
  { name: "Rita", look: look({ fur: "#e9b9a6", light: "#fff0e8", mark: "#c98672", earTips: true, ears: "up", eyes: "happy", girth: 1.04, height: 0.94, outfit: "dress", cloth: "#f0b84f", trim: "#7b5ea0", head: "bandana", headColor: "#7b5ea0", gear: ["brush"], sway: 1.3 }) },
  // bromista
  { name: "Boni", look: look({ fur: "#fbf5ea", mark: "#3a3432", marking: "spots", ears: "short", eyes: "happy", brows: 1, girth: 1.12, height: 0.92, outfit: "overalls", cloth: "#e07b39", trim: "#fbe3b0", head: "beanie", headColor: "#4a8fa8", gear: ["teeth"], tempo: 1.3, bounce: 1.4, sway: 1.5 }) },
  // dormilona
  { name: "Trufa", look: look({ fur: "#5d4038", light: "#d8b9a5", mark: "#3d2822", ears: "lop", eyes: "sleepy", girth: 1.12, height: 0.94, outfit: "dress", cloth: "#b7a3cf", trim: "#f4e6f4", head: "bow", headColor: "#f0c8d6", tempo: 0.65, bounce: 0.55, sway: 1.3 }) },
  // senderista
  { name: "Chispa", look: look({ fur: "#e2743d", light: "#ffe2c4", mark: "#fff4e0", marking: "socks", ears: "long", eyes: "round", brows: 1, girth: 0.9, height: 1.04, outfit: "vest", cloth: "#3f6d8c", trim: "#f5d25a", head: "explorer", headColor: "#5f7a4a", gear: ["satchel"], tempo: 1.4, bounce: 1.35 }) },
  // tímida
  { name: "Bruma", look: look({ fur: "#bcc6cc", light: "#f7fafa", mark: "#8c9aa4", marking: "blaze", ears: "lop", eyes: "lashes", brows: -1, girth: 0.92, height: 0.94, outfit: "coat", cloth: "#7fa6a0", trim: "#e8f0e4", head: "leaf", headColor: "#8fae5d", tempo: 0.8, bounce: 0.65, sway: 0.7 }) },
  // músico
  { name: "Coco", look: look({ fur: "#a86f48", light: "#fbe8cf", mark: "#fbe8cf", marking: "patch", ears: "half", eyes: "happy", girth: 1.06, height: 0.98, outfit: "stripes", cloth: "#fbf0d8", trim: "#3f8f7d", head: "crown", headColor: "#f3a0b4", gear: ["drum"], tempo: 1.15, sway: 1.9 }) },
];

/** Conejos con papel fijo: llevan uniforme, pero cara y pelaje propios. */
export const CREW_LOOKS = {
  cientifico: look({ fur: "#f6f0e6", mark: "#c9b79f", earTips: true, ears: "half", eyes: "round", brows: 0, outfit: "coat", cloth: "#eef2ee", trim: "#7f97a8", gear: ["glasses", "bowtie", "badge"] }),
  bombero: look({ fur: "#c98d5b", light: "#fbe6cc", mark: "#94613a", marking: "blaze", ears: "short", brows: 1, girth: 1.14, height: 1.04, outfit: "overalls", cloth: "#4f6f9e", trim: "#f5d25a", tempo: 0.9, bounce: 0.8 }),
  rescatista: look({ fur: "#fbf6ec", mark: "#6e625c", earTips: true, ears: "up", eyes: "lashes", girth: 0.98, outfit: "coat", cloth: "#d9483b", trim: "#fff3d6", gear: ["satchel"] }),
  instructor: look({ fur: "#9a9da0", light: "#f0efea", mark: "#e7e4dc", ears: "long", eyes: "round", brows: 1, height: 1.1, girth: 1.02, outfit: "vest", cloth: "#5d6b3e", trim: "#f0d58c", gear: ["glasses", "tie", "clipboard"], tempo: 0.8, bounce: 0.7 }),
  "nino-1": look({ fur: "#e9bf84", mark: "#bd8848", ears: "half", eyes: "wide", outfit: "stripes", cloth: "#fff3d8", trim: "#3f8fb0", head: "cap", headColor: "#3f8fb0", gear: ["teeth"], tempo: 1.4, bounce: 1.5, sway: 1.5 }),
  "nino-2": look({ fur: "#fff6ee", mark: "#efb7ae", earTips: true, ears: "lop", eyes: "lashes", outfit: "dress", cloth: "#f2a65a", trim: "#fff0d0", head: "crown", headColor: "#e77d9a", tempo: 1.25, bounce: 1.3, sway: 1.4 }),
  "nino-3": look({ fur: "#6d5a52", light: "#dcc8b6", mark: "#463833", marking: "socks", ears: "up", eyes: "happy", outfit: "overalls", cloth: "#7aa35a", trim: "#f5d98b", head: "leaf", headColor: "#7ab04f", gear: ["freckles"], tempo: 1.3, bounce: 1.4 }),
  vigia: look({ fur: "#d9c3a0", mark: "#a5835a", marking: "mask", ears: "short", brows: 1, height: 1.02, outfit: "vest", cloth: "#5f8a52", trim: "#f5d25a", head: "explorer", headColor: "#8a6b45", gear: ["scarf"] }),
} satisfies Record<string, RabbitLook>;

/** Bomberos de apoyo que salen de los agujeros: mismo uniforme, distinta cara. */
export const HELPER_LOOKS: RabbitLook[] = [
  CREW_LOOKS.bombero,
  look({ fur: "#efe7da", mark: "#8b8178", marking: "patch", ears: "lop", eyes: "happy", girth: 1.08, height: 0.94, outfit: "overalls", cloth: "#4f6f9e", trim: "#f5d25a" }),
  look({ fur: "#5a5358", light: "#d0c8c4", mark: "#3b3539", ears: "long", eyes: "round", brows: 1, girth: 0.9, height: 1.08, outfit: "overalls", cloth: "#4f6f9e", trim: "#f5d25a", tempo: 1.2 }),
  look({ fur: "#e6a06a", light: "#ffeeda", mark: "#fff4e6", marking: "socks", ears: "half", eyes: "wide", girth: 0.94, height: 0.9, outfit: "overalls", cloth: "#4f6f9e", trim: "#f5d25a", gear: ["freckles"], tempo: 1.3, bounce: 1.3 }),
];

/** `count` índices distintos del reparto, siempre los mismos para una semilla. */
export function pickCast(seed: number, count: number, size: number): number[] {
  const order = Array.from({ length: size }, (_, i) => i);
  let a = (seed ^ 0x5bd1e995) >>> 0;
  for (let i = size - 1; i > 0; i--) {
    a = (Math.imul(a, 1664525) + 1013904223) >>> 0;
    const j = Math.floor((a / 4294967296) * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return Array.from({ length: count }, (_, i) => order[i % size]);
}
