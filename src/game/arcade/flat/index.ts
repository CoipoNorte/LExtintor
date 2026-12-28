import { type Flat } from "./base";
import { Beat, Bridge, FlagRun, Hide, Pantry, Serve } from "./busy";
import { Dig, Tides, Volley } from "./beach";
import { Blocks, english, Pairs, Quiz, sums, Sweets, Words } from "./puzzle";
import { Pet } from "./pet";
import { Braid, Brawl, Chase, Dune, Saber } from "./movies";
import { Dash, Lanes, Side } from "./run";
import { Belt, Drops, Nets } from "./green";
import { Cup, Quarter, Royale, Squad } from "./versus";
import { type Talk, talkOfWeek } from "./talks";

const talk = (t: Talk) => new Quiz({ title: `${t.title} · ${t.by}`, color: t.color, help: "Mira las diapositivas y responde.", time: 75, slides: t.slides, next: (n) => t.asks[n] ?? null });
/** Título, juego, insignia que paga y marcas de bronce, plata y oro. */
export const FLAT = {
  blocks: { name: "Mudanza perfecta", make: () => new Blocks(), token: "clavo", marks: [30, 90, 180] },
  sweets: { name: "Gemas de soda", make: () => new Sweets(), token: "gema", marks: [60, 90, 130] },
  pairs: { name: "Calcetines perdidos", make: () => new Pairs(), token: "burbuja", marks: [35, 62, 78] },
  sums: { name: "Cálculo relámpago", make: () => new Quiz({ title: "¿Cuánto es?", color: "#f7e3b0", help: "Toca el resultado correcto.", time: 45, next: sums }), token: "estrella", marks: [40, 100, 170] },
  english: { name: "English time!", make: () => new Quiz({ title: "¿Cómo se dice en inglés?", color: "#cfe3e8", help: "Toca la palabra en inglés.", time: 45, next: (n, r) => english(n, r) }), token: "estrella", marks: [40, 100, 170] },
  words: { name: "Sopa de letras", make: () => new Words(), token: "sello", marks: [30, 60, 80] },
  pet: { name: "Pudú de bolsillo", make: () => new Pet(), token: "circuito", marks: [30, 70, 120] },
  dash: { name: "Coipo saltarín", make: () => new Dash(), token: "ficha", marks: [25, 70, 150] },
  lanes: { name: "Ruta de emergencia", make: () => new Lanes(), token: "venda", marks: [20, 50, 100] },
  jumper: { name: "Semillas al viento", make: () => new Side("jumper"), token: "entrada", marks: [20, 50, 90] },
  sonic: { name: "Liebre turbo", make: () => new Side("sonic"), token: "ficha", marks: [20, 45, 80] },
  castle: { name: "El castillo de ceniza", make: () => new Side("castle"), token: "ficha", marks: [20, 45, 80] },
  slug: { name: "Brigada de espuma", make: () => new Side("slug"), token: "ficha", marks: [20, 50, 90] },
  bridge: { name: "Puente de los cristales", make: () => new Bridge(), token: "ficha", marks: [15, 40, 70] },
  gym: { name: "Levanta con técnica", make: () => new Beat("gym"), token: "pesa", marks: [20, 45, 75] },
  swim: { name: "Doscientos metros", make: () => new Beat("swim"), token: "pesa", marks: [20, 45, 80] },
  dogs: { name: "Concurso de completos", make: () => new Beat("dogs"), token: "quesito", marks: [20, 45, 80] },
  cafe: { name: "Hora del café", make: () => new Serve("cafe"), token: "grano", marks: [15, 40, 65] },
  burger: { name: "Mostrador a tope", make: () => new Serve("burger"), token: "quesito", marks: [15, 40, 65] },
  sushi: { name: "Rollos al paso", make: () => new Serve("sushi"), token: "grulla", marks: [15, 40, 65] },
  bento: { name: "Almuerzo en cajita", make: () => new Serve("bento"), token: "grulla", marks: [15, 40, 65] },
  pantry: { name: "Despensa en orden", make: () => new Pantry(), token: "cupon", marks: [20, 50, 75] },
  hide: { name: "Escondidas", make: () => new Hide(), token: "llave", marks: [15, 40, 70] },
  flag: { name: "Captura la bandera", make: () => new FlagRun(), token: "silbato", marks: [10, 30, 50] },
  talk19: { name: "Charla de la semana", make: () => talk(talkOfWeek("19")), token: "casco", marks: [6, 18, 30] },
  talk33: { name: "Encuentro de compañías", make: () => talk(talkOfWeek("33")), token: "silbato", marks: [6, 18, 30] },
  dig: { name: "Arqueología de arena", make: () => new Dig(), token: "perla", marks: [30, 70, 120] },
  tides: { name: "Rescate en la marea", make: () => new Tides(), token: "perla", marks: [25, 60, 95] },
  volley: { name: "Vóley en la arena", make: () => new Volley(), token: "perla", marks: [25, 45, 75] },
  tour: { name: "Excursión: lo que no se hace", make: () => talk(talkOfWeek("nube")), token: "circuito", marks: [6, 18, 30] },
  // La cartelera del Cine Halo.
  brawl: { name: "Los Reunidos", make: () => new Brawl(), token: "entrada", marks: [15, 40, 62] },
  dune: { name: "Arenas de canela", make: () => new Dune(), token: "entrada", marks: [25, 55, 90] },
  saber: { name: "Guerra de linternas", make: () => new Saber(), token: "entrada", marks: [15, 40, 85] },
  chase: { name: "Pudúpolis: persecución", make: () => new Chase(), token: "entrada", marks: [20, 60, 100] },
  braid: { name: "La trenza infinita", make: () => new Braid(), token: "entrada", marks: [35, 70, 110] },
  // Cuidar lo que se usa.
  belt: { name: "Cinta verde", make: () => new Belt(), token: "lingote", marks: [40, 90, 150] },
  drops: { name: "Gota a gota", make: () => new Drops(), token: "gota", marks: [12, 24, 38] },
  nets: { name: "Redes fantasma", make: () => new Nets(), token: "perla", marks: [28, 50, 80] },
  // Los géneros de siempre, con agua en vez de balas.
  royale: { name: "La última madriguera", make: () => new Royale(), token: "pixel", marks: [30, 60, 92] },
  cup: { name: "La copa de los faroles", make: () => new Cup(), token: "pixel", marks: [40, 75, 112] },
  squad: { name: "Operación Espuma", make: () => new Squad(), token: "pixel", marks: [30, 70, 115] },
  quarter: { name: "Cuarto de milla", make: () => new Quarter(), token: "volante", marks: [16, 34, 52] },
} as const satisfies Record<string, { name: string; make: () => Flat; token: string; marks: readonly [number, number, number] }>;
export type FlatId = keyof typeof FLAT;
/** Las películas y el traje que da cada una con plata. */
export const MOVIES = { brawl: "reunido", dune: "dunas", saber: "linterna", chase: "patrulla", braid: "torre" } as const satisfies Partial<Record<FlatId, string>>;
export const FLAT_IDS = Object.keys(FLAT) as FlatId[];
export const isFlat = (id: string): id is FlatId => id in FLAT;
export const flatName = (id: FlatId) => id === "talk19" ? `Charla: ${talkOfWeek("19").title}` : id === "talk33" ? `Encuentro: ${talkOfWeek("33").title}` : FLAT[id].name;
