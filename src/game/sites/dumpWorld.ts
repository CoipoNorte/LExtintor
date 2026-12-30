import type { ScenarioDef } from "../world/scenarios";
import { cornerGround, withCorners } from "./corners";
import { DUMP_FOLK } from "./dumpCast";
import { TOWER_LABELS } from "./dumpVibes";
import { openWorld, type OutPiece, type Outskirts } from "./outskirts";
import type { Patch } from "./patch";
import type { SitePlan } from "./siteLife";
import { nearest } from "./venueLooks";
import { vibeNamed, vibeVariant } from "./vibe";

/**
 * El Basural: río abajo de la Gasolinera, justo antes de la Playa. Chico y
 * apretado entre torres. El agua baja verde y negra. Se limpia todo el día y
 * no se acaba nunca: no hay final feliz, hay gente que viene igual.
 */
type Spot = [number, number];
const prop = (label: string, x: number, z: number, look = 0): OutPiece => { const { w, d, h, index } = vibeNamed(label); return ["vibe", x, z, w, d, h, { variant: vibeVariant(index, look) }]; };
/** Las torres: dónde está cada una. Las ratas suben por ellas. */
export const TOWERS: ReadonlyArray<readonly [label: string, x: number, z: number]> = [
  [TOWER_LABELS[3], -2, -22], [TOWER_LABELS[0], -22, -14], [TOWER_LABELS[2], -30, 4], [TOWER_LABELS[1], -11, -10],
  [TOWER_LABELS[2], 21, -27], [TOWER_LABELS[0], 33, -16], [TOWER_LABELS[1], 31, 3], [TOWER_LABELS[3], -34, -25], [TOWER_LABELS[1], -17, -28], [TOWER_LABELS[0], -34, 19],
];
const bags: Spot[] = [[-6.6, 17], [-13.6, 13], [-24, 10], [-14, -1.6], [-3, 2], [16, 10]];
const reeds: Spot[] = [[13, -12], [4.6, -5], [12.2, 13], [3.6, 21], [14, 25]];
const bowls: Spot[] = [[22.4, 21], [25, 11], [16.6, 21.4], [-24, 25], [-22, 0]];
const lids: Spot[] = [[22, -18], [28, -8], [-26, -6], [-6, -15.6]];
const LAND: Outskirts = {
  w: 84, d: 76, centerZ: 0, seed: 0xba5a,
  bare: [{ x: -5, z: 30, w: 20, d: 11 }],
  map: {
    kind: "trail", lake: { x: 34.5, z: 28.5, r: 1.8 },
    streams: [{ width: 2.7, points: [[11, -38], [8.4, -26], [11, -14], [7.4, -3], [9.6, 9], [7.8, 20], [10, 38]] }],
    ponds: [{ x: 25, z: -21, r: 2.6 }, { x: -26, z: 14.6, r: 2.2 }],
    paths: [
      [[-5, 30], [-7, 20], [-12, 8], [-16, -4], [-15, -18], [-8, -31]],
      [[-12, 8], [-23, 6], [-28, -4], [-29, -16]], [[-12, 8], [-1, 6], [8.8, 6], [18, 6], [24, -4], [26, -14]],
      [[18, 6], [20, 16], [26, 26]], [[-7, 20], [-19, 21], [-28, 27]], [[-16, -4], [-3, -5]],
    ],
  },
  bridges: [{ stream: 0, z: 6 }],
  pieces: [
    ...TOWERS.map(([label, x, z]) => prop(label, x, z)),
    ["recyclebins", -20.4, -7.6, 4, 0.9, 1.2, { play: "sort" }], ["bin", -10.4, 24.6, 0.7, 0.6, 1], ["seat", -2.4, 10.4, 1.6, 0.6, 0.8], ["well", 15.4, -2.4, 1.4, 1.4, 2],
    ["compost", 24.6, 15.4, 2.1, 1.1, 1.1], ["greenhouse", 30, 20.6, 4, 3, 2.6], ["picnic", 16, 29, 2.1, 1.5, 0.74],
    ["drums", 19.6, -9.6, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "tambor de solvente" }], ["crate", -21, 2.6, 1, 0.9, 0.8, { fire: "A", name: "cartones secos" }], ["drums", -31.4, -11, 1.3, 0.9, 1, { fire: "B", name: "aceite usado" }],
    ["crate", 27, -1.6, 1, 0.9, 0.8, { variant: 1, fire: "A", name: "cajas apiladas" }], ["panel", -8.8, -4.6, 1, 0.5, 1.6, { fire: "C", name: "baterías botadas" }], ["crate", -12.4, 2.4, 1, 0.9, 0.8, { fire: "A", name: "papeles y plástico" }],
  ],
  fires: [],
  marks: [{ name: "Entrada", x: -5, z: 30 }, { name: "Las Torres", x: -20, z: -14 }, { name: "Río Revuelto", x: 9, z: 6 }, { name: "Rincón de la Sopa", x: 21, z: 18 }, { name: "La Orilla Negra", x: 25, z: -18 }],
  grow: { tree: 26, rock: 60, undergrowth: 260, flower: 10 },
  folk: DUMP_FOLK,
  care: [
    { id: "ba-bolsas", title: "Seis bolsas, no seis mil", scene: "Un sendero por donde se puede pasar.", giver: "Mechas", label: "Separar la bolsa", name: "Separar", work: 1.2, before: "trash", token: "lata", pay: 5,
      ask: "No le pido que limpie esto. No se puede. Le pido seis bolsas: vidrio, lata y cartón. Seis.",
      done: "Seis. Ya llegó otro camión, sí, lo vi. Pero estas seis ya no están. Eso nadie lo quita.", spots: bags,
      lessons: ["El vidrio se recicla para siempre. Si se bota, dura para siempre.", "Una lata usada vuelve a ser lata en dos meses.", "Cartón con aceite ya no se recicla: a la compostera."] },
    { id: "ba-canas", title: "Cañas que filtran", scene: "Un metro de agua donde se ve el fondo.", giver: "Clorinda", label: "Plantar totora", name: "Plantar", work: 1.4, before: "sludge", after: "sprout", clears: true, token: "lata", pay: 6,
      ask: "La totora se come lo que el río no puede. Cinco matas. No lo van a arreglar. Lo van a intentar conmigo.",
      done: "Mire. Un pejerrey. Uno. Anoté la hora.", spots: reeds,
      lessons: ["Las raíces de la totora atrapan grasa y metales.", "Un litro de aceite por el desagüe ensucia mil litros de agua.", "Lo que se bota aquí se baña en la Playa."] },
    { id: "ba-sopa", title: "Alguien los espera", scene: "Cinco platos vacíos. De los buenos.", giver: "Tía Compasión", label: "Dejar un plato de comida", name: "Servir", work: 1, before: "tub", token: "lata", pay: 5,
      ask: "Hay cinco que no se acercan. Deje el plato y retírese. Sin mirarlos fijo. Comen cuando uno se va.",
      done: "Volvieron los platos. Lamidos. Hueso movió la cola. Una vez. La conté.", spots: bowls,
      lessons: ["A un animal flaco se le da poco y seguido.", "Adoptar es para siempre. Si no, mejor no.", "No es feo ni bravo. Tiene hambre."] },
    { id: "ba-pilas", title: "Lo que no se ve", scene: "Cuatro baldes tapados y marcados.", giver: "Lingote Segundo", label: "Guardar las pilas", name: "Guardar", work: 1.1, before: "ewaste", token: "lata", pay: 5,
      ask: "Yo busco metal y encuentro pilas. Reventadas. Júnteme cuatro montones en su balde, con guantes.",
      done: "Cuatro. Cada una iba a mojar la tierra durante cincuenta años. Doscientos años se ahorró, de una tarde.", spots: lids,
      lessons: ["Pilas y teléfonos van a un punto limpio, nunca al tacho.", "Arreglar gasta menos que reciclar. Y reciclar, menos que botar."] },
  ],
  secrets: [
    { id: "ba-separar", who: "Mechas", x: -23.6, z: -6.6, game: "sort", label: "Separar contra Mechas", found: "¡Juego secreto! Mechas separa con los ojos cerrados. Casi.", hint: "los contenedores bajo la torre" },
    { id: "ba-estrellas", who: "Lingote Segundo", x: 27.6, z: 9.6, game: "stars", label: "Buscar estrellas con Lingote Segundo", found: "¡Juego secreto! Entre dos torres se ve un pedacito de cielo.", hint: "el hueco entre las torres del oriente" },
  ],
  finale: { who: "Don Jote", hero: "jote", scene: "Mañana llega otro camión. Mañana estarán ellos.", text: "No quedó limpio. No va a quedar. Pero hoy pasó un pejerrey, comió un perro y nadie se tapó la nariz. Llevo treinta años esperando un día así. Si no le molesta el olor, voy con usted." },
};
export const DUMP_OUT: Outskirts = withCorners(LAND, "basural", nearest);
const PIECES: OutPiece[] = [
  ["busstop", -5.6, 32.6, 2.2, 1, 2.1, { variant: 1 }], ["menuboard", 1.6, 25.8, 1.4, 0.4, 1.45], ["signpost", -13, 26.4, 0.8, 0.6, 2], ["seat", -11.4, 32.6, 1.6, 0.6, 0.8],
];
export const generateDump = (def: ScenarioDef) => openWorld(def, {
  seed: 0xba5, pieces: PIECES, start: { x: -5, z: 28.6 }, keep: DUMP_YARD.hazards, doors: [],
  spots: [[-9, 14], [-20, 8], [-2, 7.6], [15, 8], [21, 12], [18.6, 24.6], [-24, 20], [-18.6, -11], [22, -2], [-26, -9]],
  stations: [["ABC", 1.8, 29], ["B", -10.6, 18.6], ["A", -15.4, 6], ["ABC", 11.6, 3.8], ["B", 23, -7.4], ["BC", -18.8, -1], ["A", 22.6, 7.6]],
}, DUMP_OUT);
export const DUMP_GROUND: Patch[] = [[-5, 30, 20, 11, "#6f675a", true], [-5, 30, 18.6, 9.6, "#8f8571", true], [-5.6, 34.6, 14, 1.8, "#4a4b4c", true], ...cornerGround("basural")];
export const DUMP_YARD: SitePlan = {
  open: "Aquí el fuego se come plástico y suelta veneno. Se ataca con el viento en la espalda, y lejos del humo negro.",
  perRound: 3,
  hazards: [
    { id: "vidrio", x: -9, z: 22, prop: "bottle", label: "Recoger la botella de vidrio", done: "¡Al contenedor!", lesson: "Con sol, un vidrio hace de lupa sobre el cartón seco." },
    { id: "lata", x: -18.6, z: 10.4, prop: "can", label: "Tapar la lata de solvente", done: "¡Tapada!", lesson: "El vapor del solvente camina a ras del suelo hasta encontrar una chispa." },
    { id: "colilla", x: 17, z: 13, prop: "butt", label: "Apagar la colilla", done: "¡Fría y guardada!", lesson: "Un basural arde por dentro durante semanas. Empieza con esto." },
    { id: "telefono", x: 22, z: -0.6, prop: "phone", label: "Apartar la batería hinchada", done: "¡A la arena!", lesson: "Una batería hinchada no se pincha ni se aplasta: a un balde con arena." },
  ],
  spills: [], cut: { kinds: [], label: "", done: "", lesson: "" },
  lessons: ["El humo del plástico es veneno: agáchate y aléjate contra el viento.", "Un fuego de basura vuelve a prender: se remueve y se moja otra vez.", "Quemar basura no la hace desaparecer. La hace respirarse."],
  uses: {
    menuboard: { label: "Leer el tablero", name: "Leer", lines: ["«Días sin accidentes: 212. Días sin basura: 0»."] },
    signpost: { label: "Leer el letrero", name: "Leer", lines: ["«Zona en recuperación». Debajo, con lápiz: «desde 1987».", "«Prohibido botar basura». Está apoyado en una lavadora."] },
    seat: { label: "Sentarse un rato", name: "Sentarse", pose: "sit", lines: ["Desde aquí las torres tapan media tarde. Alguien pasa con una bolsa. Vuelve por otra."] },
    greenhouse: { label: "Mirar los almácigos", name: "Mirar", lines: ["Tomates en latas de pintura. Tres. Uno ya está rojo."] },
    well: { label: "Oler el agua del pozo", name: "Oler", lines: ["Huele a moneda. Clorinda puso un letrero: «todavía no»."] },
  },
};
