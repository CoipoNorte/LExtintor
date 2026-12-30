import type { ScenarioDef } from "../world/scenarios";
import { vibeNamed } from "./vibe";
import { openWorld, type OutPiece, type Outskirts } from "./outskirts";
import type { Patch } from "./patch";
import type { SitePlan } from "./siteLife";
import type { TrafficPlan } from "./traffic";
import { cornerFolk, cornerGround, cornerMarks, cornerPieces } from "./corners";
import { STREET_FOLK } from "./downtownCast";
import { PLOT, VENUES } from "./venueLooks";

/**
 * El centro, a los pies del Edificio X. Tres hileras de manzanas: arriba y al
 * medio, el paseo con sus tres plazas; al otro lado de la avenida, más locales,
 * las dos Compañías y el parque del canal. A cada local se entra por su puerta.
 */
const Q = Math.PI / 2;
const W = 162;
/** Edificios de la ciudad nueva: sus portales no se abren, pero hacen calle. */
const BLOCKS: ReadonlyArray<readonly [x: number, z: number, h: number, variant: number]> = [[-71.8, 3.2, 9.4, 2], [71.8, 23.4, 7, 3], [-71.8, 23.4, 7.6, 1]];
const HIGH = { shop: 3, civic: 4.4, tall: 6 } as const;
const SHOP_PIECES: OutPiece[] = VENUES.map(({ at: [x, z], style }, i): OutPiece => ["storefront", x, z, PLOT.w, PLOT.d, HIGH[style], { variant: i }]);
/** La puerta de cada local, mirando al sur. */
const DOORS = VENUES.map(({ id, name, at: [x, z] }) => ({ x, z: z + PLOT.d / 2 + 0.65, label: `Entrar: ${name}`, to: id }));
const beds = (list: Array<[number, number, number, number]>): OutPiece[] => list.map(([x, z, w, d], i) => ["flowerbed", x, z, w, d, 0.7, { variant: i % 5 }]);
const lamps = (list: Array<[number, number]>): OutPiece[] => list.map(([x, z], i) => ["streetlamp", x, z, 0.4, 0.4, 3, { variant: i % 3, rot: i % 2 ? Math.PI : 0 }]);

const CITY_LIFE = [
  ["Quiosco de diarios", -38, -10], ["Teléfono de monedas", 38, -10], ["Bicicletas compartidas", 52, -4], ["Reloj de la esquina", -59, -3], ["Estatua del bombero", 52.4, -11.6],
  ["Teléfono de monedas", -75, -11], ["Quiosco de diarios", 74, -10.4], ["Reloj de la esquina", 27, -11], ["Bicicletas compartidas", -20, -11], ["Teléfono de monedas", 9.2, 1], ["Reloj de la esquina", -10, 7],
  // El extremo oriente, que quedaba vacío.
  ["Bicicletas compartidas", 61.5, -3], ["Reloj de la esquina", 64, -7.5], ["Quiosco de diarios", 60, -11], ["Teléfono de monedas", 55, 8.5],
  // Al sur de la avenida, entre los locales y el parque.
  ["Quiosco de diarios", -63.4, 28.4], ["Reloj de la esquina", -52.5, 29], ["Quiosco de diarios", -42, 28.5], ["Teléfono de monedas", -31, 28.5], ["Bicicletas compartidas", -11.5, 20.5], ["Quiosco de diarios", 28, 28.5], ["Reloj de la esquina", 41.5, 29], ["Estatua del bombero", 52.6, 28.9], ["Teléfono de monedas", 69.4, 29.2],
  // La feria, donde había un bloque de departamentos: noria y carrusel al fondo, puestos por delante.
  ["Noria", 72.4, 0], ["Carrusel", 76.6, 3.4], ["Pesca de patitos", 69.4, 4.4], ["Algodón de azúcar", 72.8, 4.8], ["Boletería de la feria", 76.4, -2.4],
  ["Casa de cartón con visitas", 33, -10.5],
] as const;
const PIECES: OutPiece[] = [
  ["bunting", 72.4, -4, 7, 0.3, 3, { variant: 1 }],
  ["streetpiano", -8.7, 9.2, 1.8, 1.5, 1.5, { variant: 5 }],
  ["xtower", 0, -17, 17, 8, 13],
  // Vecinos altos, al fondo.
  ...([[-53, 9, 10], [-42, 9, 12.5], [42, 9, 11.5], [53, 9, 9.5], [-31, 9, 9], [-20, 8, 11.5], [-9.6, 8, 8.6], [9.6, 8, 10], [20, 8, 8.8], [31, 9, 11], [-64, 9, 11.4], [-75, 9, 8.8], [64, 9, 10.4], [75, 9, 12]] as const).map(([x, w, h], i): OutPiece => ["cityblock", x, -28.6, w, 5, h, { variant: i % 4 }]),
  // Ciudad viva: quioscos, relojes, cabinas y bicicletas, en los claros de la vereda.
  ...CITY_LIFE.map(([label, x, z]): OutPiece => { const { w, d, h, index } = vibeNamed(label, "centro"); return ["vibe", x, z, w, d, h, { variant: index }]; }),
  ...SHOP_PIECES,
  ...cornerPieces("centro"),
  ...BLOCKS.map(([x, z, h, variant]): OutPiece => ["cityblock", x, z, 9, 6.4, h, { variant }]),
  // --- las dos plazuelas nuevas: la feria al poniente, los artistas al oriente
  ["fountain", -66.4, -6.4, 2, 2, 1.8, { variant: 0 }], ["market", -73, -7, 3, 1.4, 2.2, { variant: 1 }], ["flowerstand", -60.4, -7.2, 1.8, 0.8, 1.1], ["parasol", -70, -3.6, 1.7, 1.7, 2.6, { variant: 1, fire: "A", name: "mesa con servilletas" }], ["bunting", -66.4, -10.6, 7, 0.3, 2.8, { variant: 0 }],
  ["streetpiano", 72.6, -6.4, 1.8, 1.5, 1.5, { variant: 1 }], ["mural", 78.4, -6.4, 0.5, 2.6, 2.2], ["belltower", 66.4, -6.4, 1.6, 1.6, 3], ["parasol", 61, -7, 1.7, 1.7, 2.6, { variant: 2, fire: "A", name: "mesa con afiches" }], ["bunting", 66.4, -10.6, 7, 0.3, 2.8, { variant: 2 }],
  ["recyclebins", -64.6, 8.9, 4, 0.9, 1.2, { play: "sort" }], ["recyclebins", 69.4, 8.9, 4, 0.9, 1.2, { play: "belt" }], ["car", -74.4, 8.7, 2.9, 1.4, 1.1, { variant: 3, fire: "B", name: "auto en doble fila" }], ["tunedcar", 74.6, 8.8, 3.2, 1.5, 1.1, { variant: 3 }],
  ["seat", -66.4, -2.8, 1.6, 0.6, 0.8], ["seat", 66.4, -2.4, 1.6, 0.6, 0.8], ["vending", -58.6, -12.9, 0.8, 0.75, 1.75, { fire: "C", name: "máquina de jugos" }], ["panel", 57.6, -21.4, 1, 0.5, 1.6, { fire: "C", name: "tablero de la cuadra" }], ["fruittree", -78.6, -7, 1, 1, 2.7, { variant: 3 }], ["fruittree", -69.2, 8.6, 1, 1, 2.7, { variant: 1 }], ["fruittree", 63.4, 9.2, 1, 1, 2.7, { variant: 0 }],
  // --- la plaza de la fuente
  ["fountain", 0, -4.6, 2.6, 2.6, 2, { variant: 2 }],
  ["parasol", -5.6, -7.4, 1.7, 1.7, 2.6, { variant: 0 }], ["parasol", 5.6, -7.4, 1.7, 1.7, 2.6, { variant: 3 }], ["parasol", -6.8, -2.4, 1.7, 1.7, 2.6, { variant: 1, fire: "A", name: "mesa con servilletas" }], ["parasol", 6.8, -2.8, 1.7, 1.7, 2.6, { variant: 2 }],
  ["snackcart", -9.8, 3.4, 1.9, 1, 2.3, { fire: "B", name: "aceite del carrito" }], ["menuboard", -5.4, 2.6, 1.4, 0.4, 1.45], ["busstop", -6, 8.8, 2.2, 1, 2.1], ["busstop", 6.4, 8.8, 2.2, 1, 2.1, { variant: 1 }], ["bunting", 0, -9.8, 8, 0.3, 2.8, { variant: 0 }],
  ["seat", -10.6, -5, 1.6, 0.6, 0.8, { rot: Q }], ["seat", 10.6, -5, 1.6, 0.6, 0.8, { rot: -Q }], ["seat", 5, 7.4, 1.6, 0.6, 0.8],
  // --- el paseo entre las dos hileras
  ...beds([[-28.6, -7.4, 3.4, 1.4], [-17.8, -7.4, 3.4, 1.4], [17.8, -7.4, 3.4, 1.4], [28.6, -7.4, 3.4, 1.4], [-11, 0.4, 1.4, 2], [11, 0.4, 1.4, 2], [-2.8, 8.8, 1.6, 1.1], [2.4, 8.8, 1.6, 1.1]]),
  ["parasol", -25.5, -4.4, 1.7, 1.7, 2.6, { variant: 3 }], ["parasol", 25.5, -4.4, 1.7, 1.7, 2.6, { variant: 1, fire: "A", name: "mesa con periódicos" }], ["fruittree", -36.4, -8.4, 1, 1, 2.7, { variant: 1 }], ["fruittree", 36.4, -8.4, 1, 1, 2.7, { variant: 2 }],
  ["vending", -13.6, -12.9, 0.8, 0.75, 1.75, { fire: "C", name: "máquina de aperitivos" }], ["dumpster", 25.8, -21.6, 2, 1.1, 1.15, { fire: "A", name: "contenedor de cartón" }], ["panel", -25.4, -21.4, 1, 0.5, 1.6, { fire: "C", name: "tablero del paseo" }],
  ...lamps([[-12.2, -9.8], [12.2, -9.8], [-24.8, -10.4], [24.8, -10.4], [-12.2, 9], [12.4, 9.4], [-24.8, 9.2], [24.8, 9.2], [-24.8, 18.8], [-10.8, 18.8], [4, 18.8], [27, 18.8]]),
  ...beds([[-78, 0, 1.4, 2], [-68.8, 28.2, 1.8, 1], [63.6, 28.8, 1.8, 1]]), ...lamps([[-62, 9.4], [-78, 9.4], [70.6, 9.4], [78.6, 9.4], [-78, -11], [78, -11], [-68, 18.8], [68, 18.8], [-78, 18.8], [78, 18.8]]),
  // --- las dos plazas de los barrios: juegos al poniente, lectura al oriente
  ["playground", -45, -6.4, 3.4, 2, 2.4], ["fountain", 45, -6.2, 2.2, 2.2, 2, { variant: 1 }], ["parasol", -50.6, -7, 1.7, 1.7, 2.6, { variant: 2, fire: "A", name: "mesa con manteles" }], ["parasol", 50.6, -7, 1.7, 1.7, 2.6, { variant: 0, fire: "A", name: "mesa con diarios" }],
  ["seat", -40.6, -5.4, 1.6, 0.6, 0.8], ["seat", 40.6, -5.4, 1.6, 0.6, 0.8], ["bunting", -45, -10.6, 7, 0.3, 2.8, { variant: 1 }], ["bunting", 45, -10.6, 7, 0.3, 2.8, { variant: 2 }],
  ["car", -54, 8.9, 2.9, 1.4, 1.1, { variant: 1, fire: "B", name: "auto estacionado" }], ["car", 42, 8.9, 2.9, 1.4, 1.1, { variant: 2, fire: "B", name: "auto mal estacionado" }], ["panel", 36.4, -21.4, 1, 0.5, 1.6, { fire: "C", name: "tablero del barrio" }], ["dumpster", -36.8, -21.6, 2, 1.1, 1.15, { fire: "A", name: "contenedor del barrio" }],
  ["snackcart", 36.8, 8.6, 1.9, 1, 2.3, { variant: 1, fire: "B", name: "aceite del carrito" }], ["vending", -36.6, -12.9, 0.8, 0.75, 1.75, { fire: "C", name: "máquina de jugos" }],
  ...beds([[-56.4, -8, 1.8, 1.4], [56.4, -8, 1.8, 1.4], [-34, 28.8, 1.8, 1], [47.6, 28.4, 1.8, 1.1], [-47.6, 28.4, 1.8, 1], [36.6, 28.4, 1.8, 1]]),
  ["fruittree", -49, 8.6, 1, 1, 2.7, { variant: 0 }], ["fruittree", 48.6, 8.8, 1, 1, 2.7, { variant: 3 }], ["fruittree", 53.4, -2, 1, 1, 2.7, { variant: 1 }], ["fruittree", -53.4, -2, 1, 1, 2.7, { variant: 2 }],
  ...lamps([[-35.6, 9.4], [-48, 9.4], [50, 9.4], [-57.4, -10.6], [57.4, -10.6], [-35.6, 18.8], [-53.6, 18.8], [38, 18.8], [54, 18.8]]),
  // --- al otro lado de la avenida: el parque del canal
  ["lookout", -4.4, 19.6, 1.8, 0.7, 0.9, { rot: Math.PI }], ["picnic", -4.6, 25, 2.1, 1.5, 0.74], ["quilt", 0.6, 27.4, 2.2, 2, 0.1], ["stretchbar", -9.6, 24.6, 2.4, 1.5, 1.6], ["compost", -9.6, 28, 2.1, 1.1, 1.1],
  ...beds([[1.4, 21, 1.8, 1.3], [-8.8, 20.8, 1.8, 1.3]]), ["fruittree", 3.4, 24.4, 1, 1, 2.7, { variant: 0 }], ["fruittree", -13, 29.2, 1, 1, 2.7, { variant: 3 }],
];

/**
 * Los pasos entre edificios. Unen las tres hileras de lado a lado: nada se pone
 * dentro, el suelo los marca y cada uno sale a su paso de cebra.
 */
const LANES = [-66.4, -55.6, -44.8, -34, -23.2, 23.2, 34, 44.8, 55.6, 66.4];
export const ALLEYS: ReadonlyArray<{ x: number; from: number; to: number }> = [
  ...LANES.flatMap((x) => [{ x, from: -21.4, to: -12.2 }, { x, from: -1.2, to: 7.8 }]),
  ...LANES.filter((x) => x !== 23.2 && x !== 34).map((x) => ({ x, from: 19, to: 28 })), { x: 17.4, from: 19, to: 28 },
];
const CROSSINGS = [0, ...LANES.filter((_, i) => i % 2 === 0 || i === 5 || i === 9), 44.8].filter((x, i, all) => all.indexOf(x) === i).map((x) => ({ x, z: 13.9, w: 3, d: 5.2 }));
const KINDS = ["city", "sedan", "suv", "colectivo", "van", "micro"] as const;
export const DOWNTOWN_TRAFFIC: TrafficPlan = {
  count: 13, zebras: CROSSINGS, road: { z0: 11.3, z1: 16.5 },
  routes: [
    { id: "poniente", share: 1, kinds: KINDS, points: [[118, 12.6], [62, 12.6], [48, 12.6], [22, 12.6], [0, 12.6], [-22, 12.6], [-48, 12.6], [-62, 12.6], [-118, 12.6]], stops: [{ x: -6.8, z: 12.6, time: [4, 7], kind: "micro" }] },
    { id: "oriente", share: 1, kinds: KINDS, points: [[-118, 15.2], [-62, 15.2], [-48, 15.2], [-22, 15.2], [0, 15.2], [22, 15.2], [48, 15.2], [62, 15.2], [118, 15.2]] },
  ],
};
const SPOTS: Array<[number, number]> = [[-63, -9.2], [-69.6, -8.8], [63.4, -9.4], [74.2, 2], [-58, 9], [70, 6.8], [-3.4, -9.2], [3.6, -9], [-8.4, -5], [8.8, -0.4], [-15, -10.6], [-21.4, -4], [15, -4], [21, -9.6], [-31.6, -10.4], [31.6, -4.4], [-20, 8.8], [16, 8.8], [30, 9], [-6.6, 22.4], [-1.6, 23], [-23.2, 22], [-47.6, -9.6], [-42, -2.4], [42, -9.4], [48, -2.6], [-44, 9], [39, 9], [-44.8, 28], [31, 20.4]];

export function generateDowntown(def: ScenarioDef) {
  return openWorld(def, {
    seed: 0x19c1, pieces: PIECES, spots: SPOTS, start: { x: 0, z: 5.4 }, keep: [...DOWNTOWN_PLAN.hazards, ...ALLEYS.flatMap(({ x, from, to }) => Array.from({ length: Math.ceil((to - from) / 1.4) + 1 }, (_, i) => ({ x, z: Math.min(to, from + i * 1.4) })))],
    stations: [
      ["ABC", -4, -11], ["BC", 4, -11], ["K", 17, -10.4], ["A", -17.5, -10.2], ["ABC", -12.2, 5.6], ["BC", 21, 7.2], ["B", -21, 27.4], ["A", 12.2, 5.4], ["BC", -12, 24], ["K", 13.2, -12],
      ["ABC", -47, -12.8], ["BC", 47, -12.8], ["B", -47.4, 7.2], ["A", 47.4, 7.2], ["ABC", 31.8, 7.2], ["B", 36.4, 27.2], ["ABC", -36.2, 27.4], ["B", 16.6, 28.8], ["ABC", -64, -13], ["B", -64, 7.2], ["BC", 64, -13], ["A", 64, 7.2]],
    doors: [...DOORS, { x: 0, z: -11.4, label: "Entrar al Edificio X", to: "edificio" }],
  }, DOWNTOWN_OUT);
}

const [BRICK, BRICK2, SLAB, ROAD] = ["#efc9a4", "#e6b894", "#f3e6cc", "#7b7f8c"];
export const DOWNTOWN_GROUND: Patch[] = [
  // Baldosas del paseo, con su dibujo.
  [0, -10.5, W, 43, SLAB], [0, -4.6, 24, 25, BRICK], [0, -7, W, 3.2, BRICK2],
  [0, -4.6, 13, 13, "#f0cfac", true], [0, -4.6, 10.6, 10.6, "#d99a7c", true], [0, -4.6, 8.4, 8.4, "#f8e4c8", true], [0, -4.6, 4.6, 4.6, "#96cfc6", true],
  ...Array.from({ length: 25 }, (_, i): Patch => [-76.3 + i * 6.36, -7, 0.24, 3.2, SLAB]).filter(([x]) => LANES.every((l) => Math.abs(l - x) > 0.9)),
  // La avenida.
  [0, 13.9, W, 6.4, "#d9cfba"], [0, 13.9, W, 5.2, ROAD],
  ...Array.from({ length: 41 }, (_, i): Patch => [-80 + i * 4, 13.9, 1.7, 0.16, "#ffe08e"]).filter(([x]) => CROSSINGS.every((c) => Math.abs(c.x - x) > 2.6)),
  ...CROSSINGS.flatMap(({ x, w }): Patch[] => Array.from({ length: 6 }, (_, i): Patch => [x, 11.75 + i * 0.86, w, 0.44, "#fffaf0"])),
  // Al sur: vereda, locales y senderos del parque.
  [0, 18.4, W, 2.6, SLAB], [-34, 23.8, 45, 8.6, SLAB], [17.4, 23.8, 20.6, 8.6, SLAB], [44.8, 23.8, 20.4, 8.6, SLAB], [-68, 23.8, 23, 8.6, SLAB], [67.6, 23.8, 25.2, 8.6, SLAB],
  // Sendero entre edificios: una huella clara con su borde, de la calle de atrás a la avenida.
  ...LANES.flatMap((x): Patch[] => [[x, -5.45, 1.5, 32.1, BRICK2], [x, -5.45, 1.1, 32.1, "#f8e4c8"], ...Array.from({ length: 11 }, (_, i): Patch => [x, -20 + i * 2.9, 0.62, 0.62, "#d99a7c", true])]),
  // Plaza de los juegos y plaza de la lectura.
  [-45, -6.4, 9, 7.4, "#a9d67e", true], [-45, -6.4, 7.4, 5.8, "#f6dc9a", true], [45, -6.4, 9, 7.4, "#a9d67e", true], [45, -6.4, 7, 5.6, "#f2c9d2", true],
  [-66.4, -6.4, 9, 7.4, "#e8b45a", true], [-66.4, -6.4, 7.6, 6, "#fbeac4", true], [66.4, -6.4, 9, 7.4, "#a98cc9", true], [66.4, -6.4, 7.6, 6, "#efe2f4", true],
  // La feria.
  [73.4, 2.8, 13, 10.8, "#f0b85a"], ...Array.from({ length: 12 }, (_, i): Patch => [67.67 + i * 1.042, 2.8, 1.036, 10.3, i % 2 ? "#f8d9c4" : "#fbeac4"]),
  ...LANES.filter((x) => x !== 23.2 && x !== 34).concat(17.4).flatMap((x): Patch[] => [[x, 23.6, 1.5, 9, BRICK2], [x, 23.6, 1.1, 9, "#f8e4c8"], ...Array.from({ length: 4 }, (_, i): Patch => [x, 20 + i * 2.4, 0.62, 0.62, "#d99a7c", true])]),
  ...VENUES.map(({ at: [x, z], board }): Patch => [x, z + PLOT.d / 2 + 0.7, 2.6, 1.2, board]),
  // Sin el círculo de en medio: aquí ya hay muchas capas de baldosas.
  ...cornerGround("centro").filter((_, i) => i % 3 !== 2),
];

export const DOWNTOWN_PLAN: SitePlan = {
  open: "Treinta y dos locales, mil enchufes y mucho cartón. Aquí se previene paseando. Una ronda y te cuento.",
  perRound: 5,
  hazards: [
    { id: "cajas", x: -7, z: -11.4, prop: "boxes", label: "Despejar la salida", done: "¡Salida despejada!", lesson: "Las cajas de la mañana no pueden seguir en la salida por la tarde." },
    { id: "regleta", x: -20.4, z: -12.6, prop: "strip", label: "Desconectar la regleta", done: "¡Regleta fuera!", lesson: "Una regleta colgando de otra se calienta donde nadie mira." },
    { id: "enchufe", x: 9.2, z: -8.6, prop: "plug", label: "Secar el enchufe", done: "¡Enchufe seco!", lesson: "Cerca de una fuente, enchufes con tapa y diferencial." },
    { id: "bateria", x: 25.4, z: 8.2, prop: "battery", label: "Acordonar la batería", done: "¡Zona acordonada!", lesson: "Una batería hinchada se aísla y se avisa. No se pincha ni se tira." },
    { id: "colilla", x: 3.2, z: 2.8, prop: "butt", label: "Apagar la colilla", done: "¡Colilla apagada!", lesson: "Una colilla en una maceta seca puede arder horas después." },
    { id: "bencina", x: -31.4, z: 28, prop: "can", label: "Cerrar el bidón", done: "¡Bidón cerrado!", lesson: "Los vapores van por el suelo hasta encontrar una chispa." },
    { id: "cable", x: 20.6, z: -11.6, prop: "cable", label: "Recoger el cable", done: "¡Cable recogido!", lesson: "Un cable pisado mil veces se pela por dentro." },
  ],
  spills: [], cut: { kinds: [], label: "Cortar la corriente", done: "¡Sin corriente!", lesson: "Primero se corta. Después se apaga." },
  lessons: ["Conoce dos salidas de cada sitio en el que entres.", "Al evacuar: caminando, sin volver por nada y por la escalera, nunca por el ascensor.", "El grifo de la esquina no se tapa: es agua para todos.", "Un local cerrado también se revisa: gas, luces y aparatos."],
  uses: {
    fountain: { label: "Descansar en la fuente", name: "Fuente", pose: "watch", lines: ["Punto de encuentro. Y de monedas. Y de palomas.", "El agua suena más fuerte que los autos. Buena idea la de Copihue."] },
    playground: { label: "Tirarse por el tobogán", name: "Tobogán", pose: "watch", lines: ["¡Otra vez! …Con permiso de la fila.", "Hecho con plástico reciclado. Resbala igual de bien."] },
    parasol: { label: "Sentarse a comer", name: "Mesa", pose: "eat", lines: ["Algo de cada local en la misma bandeja. Esto es la felicidad.", "La sombra se mueve; tú, no. Trato justo."] },
    table: { label: "Comer algo", name: "Mesa", pose: "eat", lines: ["Está calentito. Sopla.", "Servilletas lejos de la vela. Costumbre de bombero."] },
    seat: { label: "Sentarse un rato", name: "Sentarse", pose: "sit", lines: ["Se ve pasar media ciudad.", "Un minuto sin apagar nada. Qué lujo."] },
    lookout: { label: "Ver pasar los autos", name: "Mirar", pose: "watch", lines: ["¡Una micro! ¡Un colectivo! ¡Otra micro!"] },
    snackcart: { label: "Pedir una sopaipilla", name: "Pedir", pose: "eat", lines: ["Con pebre. En pleno centro. Perfecta."] },
    stretchbar: { label: "Estirar", name: "Estirar", pose: "stretch", lines: ["Brazos arriba. La torre también se estira."] },
    treadmill: { label: "Trotar en la cinta", name: "Trotar", pose: "stretch", lines: ["Tres kilómetros sin salir del local. Trueno aplaude.", "La cinta no lleva a ninguna parte, pero llegas con hambre."] },
    weights: { label: "Levantar pesas", name: "Pesas", pose: "stretch", lines: ["¡Arriba! Pesa como un extintor de doce kilos.", "Con las rodillas, no con la espalda. Como una camilla."] },
    firetruck: { label: "Subir al carro bomba", name: "Subir", pose: "watch", lines: ["Huele a cuero, a jabón y a aventura.", "No toques la sirena. …Bueno, una vez."] },
    jewels: { label: "Mirar las joyas", name: "Mirar", lines: ["Un anillo con forma de casco. Cuesta un casco de verdad y medio.", "Brilla todo menos el precio, que está boca abajo."] },
    quilt: { label: "Echarse a mirar nubes", name: "Tumbarse", pose: "watch", lines: ["Una nube con forma de vizcacha. O al revés."] },
  },
};

export const DOWNTOWN_OUT: Outskirts = {
  w: W, d: 68, centerZ: 0, seed: 0x19c2,
  bare: [{ x: 0, z: -11, w: W - 3, d: 44 }, { x: 0, z: 14, w: W, d: 11 }, { x: -34, z: 23.8, w: 45, d: 9.4 }, { x: 17.4, z: 23.8, w: 20.6, d: 9.4 }, { x: 44.8, z: 23.8, w: 20.4, d: 9.4 }, { x: -68, z: 23.8, w: 23, d: 9.4 }, { x: 67.6, z: 23.8, w: 25.2, d: 9.4 }],
  map: {
    kind: "trail", streams: [{ width: 1.3, points: [[-84, 31.4], [-62, 31.6], [-40, 31.3], [-20, 31], [0, 31.5], [20, 31.1], [42, 31.5], [62, 31.3], [84, 31.6]] }], lake: { x: 31.4, z: 25, r: 2.4 }, ponds: [],
    paths: [[[0, 17.6], [-0.6, 21], [-1.8, 25.6], [-6.8, 27.2]], [[-1.8, 25.6], [5.6, 28.4], [16, 28.8], [26.6, 28.2]], [[26.6, 28.2], [29.6, 28.6], [29.4, 21]]],
  },
  bridges: [], pieces: [], fires: [],
  marks: [{ name: "Edificio X", x: 0, z: -17 }, { name: "Plaza de la Fuente", x: 0, z: -4 }, { name: "Parque del Canal", x: -2, z: 26 }, { name: "Plaza de los Juegos", x: -45, z: -6 }, { name: "Plaza de la Lectura", x: 45, z: -6 }, { name: "Plazuela de la Feria", x: -66.4, z: -6 }, { name: "Plazuela de los Artistas", x: 66.4, z: -6 }, ...cornerMarks("centro"), ...VENUES.map(({ name, at: [x, z] }) => ({ name, x, z }))],
  grow: { tree: 34, rock: 10, undergrowth: 120, flower: 320 },
  folk: [...STREET_FOLK, ...cornerFolk("centro")],
  care: [
    { id: "ct-reciclaje", title: "El centro, sin papeles", scene: "Ni un papel en el suelo. El viento se aburre.", giver: "Burbuja", label: "Recoger basura", name: "Recoger", work: 0.8, before: "trash", token: "chip", pay: 5,
      ask: "El viento junta papeles en las esquinas, y una esquina con papeles es una fogata esperando. Hay ocho montoncitos. ¿Me ayudas?",
      done: "¡Impecable! Ni en mi centrifugado queda todo tan limpio.",
      spots: [[-34.4, -12.4], [-12.4, -18.6], [12.6, -18.4], [34.4, -12.4], [-34.6, 3], [34.6, 3], [12.6, 7.4], [6.4, 26]],
      lessons: ["El cartón se aplana y se saca el mismo día.", "Un tacho metálico con tapa apaga solo lo que cae dentro.", "Cristal al sol y pasto seco: mala pareja."] },
    { id: "ct-grifos", title: "Agua para todos", scene: "Los grifos, secos por fuera y llenos por dentro.", giver: "Biela", label: "Ajustar la válvula", name: "Ajustar", work: 1.2, before: "drip", token: "chip", pay: 5,
      ask: "La red húmeda gotea en cinco puntos. Si gota a gota se va la presión, los bomberos abren y sale un suspiro. ¿Traes manos?",
      done: "¡Presión perfecta! Si pones la oreja, zumba. No la pongas mucho.",
      spots: [[-12.6, -12], [14.8, -9.8], [-15, 9.4], [20, 9], [-15.4, 19]],
      clears: true,
      lessons: ["Red húmeda: siempre con agua, la usa cualquiera que sepa. Red seca: vacía, la llenan los bomberos.", "Frente a un grifo no se estaciona. Nunca.", "Una manguera guardada mojada se pudre."] },
    { id: "ct-arboles", title: "Sombra en el canal", scene: "Seis arbolitos nuevos. La ciudad respira más despacio.", giver: "Violeta Parque", label: "Plantar un árbol", name: "Plantar", work: 1.6, before: "hole", after: "sprout", token: "chip", pay: 5,
      ask: "Entre tanto cemento falta sombra. Tengo seis arbolitos nativos esperando casa junto al canal. ¿Los plantamos?",
      done: "¡Quedaron preciosos! En diez años darán sombra. En cinco minutos ya dan alegría.",
      spots: [[-4.6, 28.8], [9, 28.8], [20, 29], [33, 20.6], [-20, 29], [34, 29]],
      lessons: ["Un árbol nativo se riega el primer verano y luego se las arregla.", "La sombra baja la temperatura de la calle varios grados.", "Junto a cables y fachadas, árboles que no crezcan demasiado."] },
  ],
  secrets: [
    { id: "ct-tenis", who: "Merkén", x: 2.4, z: 26.2, game: "kite", label: "Encumbrar volantines con Merkén", found: "¡Juego secreto! Merkén tenía un volantín en el delantal.", hint: "la colcha del parque" },
    { id: "ct-abejas", who: "Violeta Parque", x: -12, z: 27.4, game: "ants", label: "Mirar hormigas con Violeta", found: "¡Juego secreto! Violeta conoce a cada hormiga del compost.", hint: "el compost del parque" },
  ],
  finale: { who: "Burbuja", hero: "merken", scene: "Una ciudad que se cuida entre todos.", text: "Calles limpias, agua en los grifos y sombra nueva junto al canal. Copihue revisó todos los locales con su regla: todo en orden. Merkén dice que ya no aguanta más y que quiere ponerse un casco de verdad. ¿Miramos juntos lo que hicimos?" },
};
/** El Edificio X y lo que lo rodea, para la animación de entrada. */
export const DOWNTOWN_SKYLINE = PIECES.filter(([kind, x, z]) => ["xtower", "cityblock", "storefront"].includes(kind) && Math.abs(x) < 33 && z < -14);
