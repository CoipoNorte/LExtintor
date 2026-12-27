import type { ScenarioDef } from "../scenarios";
import { openWorld, type OutPiece, type Outskirts } from "./outskirts";
import type { Patch } from "./patch";
import type { SitePlan } from "./siteLife";
import type { TrafficPlan } from "./traffic";
import { DOWNTOWN_FOLK } from "./downtownCast";
import { SHOPS } from "./downtownFurniture";

/**
 * El centro, a los pies del Edificio X: un mall a cielo abierto. Dos hileras de
 * locales abiertos alrededor de la fuente, una avenida con cebras y, al otro
 * lado, más locales, la Compañía 19 y un parque junto al canal.
 */
const Q = Math.PI / 2;
/** Fondo de los locales, hacia el sur. */
const ROWS = { a: -17, b: 3.2, c: 23.4 };
export const SHOP_SIZE = { w: 9, d: 6.4 };
const WEST = [-28.6, -17.8], EAST = [17.8, 28.6];
/** Qué local va en cada sitio, en el orden de `SHOPS`. */
const PLOTS: ReadonlyArray<readonly [x: number, z: number]> = [[WEST[0], ROWS.a], [WEST[1], ROWS.a], [EAST[0], ROWS.a], [EAST[1], ROWS.a], [WEST[0], ROWS.b], [WEST[1], ROWS.b], [EAST[0], ROWS.b], [EAST[1], ROWS.b], [WEST[0], ROWS.c], [WEST[1], ROWS.c], [12, ROWS.c], [21.4, ROWS.c]];
/** Mobiliario de cada local, medido desde su centro. */
const table = (x: number, z: number, variant = 1): OutPiece => ["table", x, z, 0.95, 0.95, 0.5, { variant }];
const INSIDE: OutPiece[][] = [
  [["treadmill", -3.2, -1.6, 0.9, 1.7, 1.2], ["treadmill", -1.4, -1.6, 0.9, 1.7, 1.2], ["weights", 1.6, -2.3, 1.7, 0.7, 1.1], ["pingpong", 2, 1.2, 2.7, 1.5, 0.95]],
  [["coffeebar", -2.2, -2.3, 2.4, 0.8, 1, { fire: "C", name: "cafetera del local" }], ["teaset", 2.8, -1.9, 1.1, 0.9, 0.6], table(-2.8, 1.3), table(2.6, 1.3, 0)],
  [["woodoven", -2.9, -1.7, 1.9, 1.9, 1.6, { fire: "A", name: "horno de la pizzería" }], ["prep", 1.6, -2.2, 2.8, 1, 0.95, { variant: 1, fire: "A", name: "mesa de amasado" }], table(-2.8, 1.6), table(2.8, 1.4, 0)],
  [["range", -2.9, -2.2, 2.4, 1, 1.05, { variant: 1, fire: "K", name: "plancha con grasa" }], ["fryer", -0.2, -2.2, 1.7, 1, 1.05, { fire: "K", name: "freidora de papas" }], ["burgerbar", 2.8, -2.1, 2, 0.9, 1], table(-2.8, 1.4, 0), table(2.6, 1.4)],
  [["laundry", -2.1, -2.3, 3.6, 0.9, 1.15, { fire: "C", name: "secadora con pelusa" }], ["laundry", 2.4, -2.3, 2.7, 0.9, 1.15], ["seat", -1.4, 1.2, 1.6, 0.6, 0.8]],
  [["flowerstand", -2.4, -2.1, 2.8, 1.1, 1.1], ["flowerstand", 1.9, -2.1, 2.8, 1.1, 1.1, { variant: 1, fire: "A", name: "ramos secos" }], ["flowerbed", 3.2, 1.1, 1.3, 1.7, 0.7, { variant: 2 }]],
  [["jewels", -2.6, -2.2, 2.2, 0.8, 1], ["jewels", 0.8, -2.2, 2.2, 0.8, 1], ["anvil", 3, 0.6, 1.4, 0.9, 1], ["seat", -2.9, 1.3, 1.6, 0.6, 0.8]],
  [["gadgets", -2.6, -2.3, 2.6, 0.6, 1.7, { fire: "C", name: "vitrina de cargadores" }], ["serverbank", 2, -2.2, 4, 0.9, 1.7, { variant: 1, fire: "C", name: "servidor de muestra" }], ["telescope", -3, 1, 1.2, 1.2, 1.7]],
  [["lift", -2.4, -1.4, 3.1, 1.9, 2, { variant: 1, fire: "B", name: "auto en el elevador" }], ["tirerack", 2, -2.3, 2.6, 0.7, 1.3], ["sandbin", 3.4, 0.8, 1.1, 0.7, 0.8]],
  [["pcdesk", -3, -2.1, 1.8, 0.9, 1.3, { fire: "C", name: "computador recalentado" }], ["pcdesk", 0, -2.1, 1.8, 0.9, 1.3, { variant: 1 }], ["pcdesk", 3, -2.1, 1.8, 0.9, 1.3, { variant: 2, fire: "C", name: "regleta del cibercafé" }], ["slots", -3.4, 1, 0.9, 0.8, 1.7]],
  [["firetruck", -2, 1.2, 4.2, 1.8, 2], ["suitrack", 2.7, 1.7, 2.6, 0.9, 1.9]],
  [...[0, 1, 2, 3, 4].map((i): OutPiece => ["drillpad", -3.4 + i * 1.7, -2.1, 1.05, 0.95, 0.5, { variant: i }]), ["drillboard", 0, 0.5, 1.5, 0.4, 1.7]],
];
const SHOP_PIECES: OutPiece[] = PLOTS.flatMap(([x, z], i): OutPiece[] => [
  ["storefront", x, z, SHOP_SIZE.w, SHOP_SIZE.d, 2.3, { variant: i }],
  ...INSIDE[i].map(([kind, px, pz, w, d, h, extra]): OutPiece => [kind, x + px, z + pz, w, d, h, extra ?? {}]),
]);
const beds = (list: Array<[number, number, number, number]>): OutPiece[] => list.map(([x, z, w, d], i) => ["flowerbed", x, z, w, d, 0.7, { variant: i % 5 }]);
const lamps = (list: Array<[number, number]>): OutPiece[] => list.map(([x, z], i) => ["streetlamp", x, z, 0.4, 0.4, 3, { variant: i % 3, rot: i % 2 ? Math.PI : 0 }]);

const PIECES: OutPiece[] = [
  ["xtower", 0, -17, 17, 8, 13],
  // Vecinos altos, al fondo.
  ...([[-31, 9, 9], [-20, 8, 11.5], [-9.6, 8, 8.6], [9.6, 8, 10], [20, 8, 8.8], [31, 9, 11]] as const).map(([x, w, h], i): OutPiece => ["cityblock", x, -28.6, w, 5, h, { variant: i % 4 }]),
  ...SHOP_PIECES,
  // --- la plaza de la fuente
  ["fountain", 0, -4.6, 2.6, 2.6, 2, { variant: 2 }],
  ["parasol", -5.6, -7.4, 1.7, 1.7, 2.6, { variant: 0 }], ["parasol", 5.6, -7.4, 1.7, 1.7, 2.6, { variant: 3 }], ["parasol", -6.8, -2.4, 1.7, 1.7, 2.6, { variant: 1, fire: "A", name: "mesa con servilletas" }], ["parasol", 6.8, -2.8, 1.7, 1.7, 2.6, { variant: 2 }],
  ["snackcart", -9.8, 3.4, 1.9, 1, 2.3, { fire: "B", name: "aceite del carrito" }], ["menuboard", -5.4, 2.6, 1.4, 0.4, 1.45], ["busstop", -6, 8.8, 2.2, 1, 2.1], ["bunting", 0, -9.8, 8, 0.3, 2.8, { variant: 0 }],
  ["seat", -10.6, -5, 1.6, 0.6, 0.8, { rot: Q }], ["seat", 10.6, -5, 1.6, 0.6, 0.8, { rot: -Q }], ["seat", 5, 7.4, 1.6, 0.6, 0.8],
  // --- el paseo entre las dos hileras
  ...beds([[-28.6, -7.4, 3.4, 1.4], [-17.8, -7.4, 3.4, 1.4], [17.8, -7.4, 3.4, 1.4], [28.6, -7.4, 3.4, 1.4], [-11, 0.4, 1.4, 2], [11, 0.4, 1.4, 2], [-2.8, 8.8, 1.6, 1.1], [2.4, 8.8, 1.6, 1.1]]),
  ["parasol", -23.2, -6, 1.7, 1.7, 2.6, { variant: 3 }], ["parasol", 23.2, -6, 1.7, 1.7, 2.6, { variant: 1, fire: "A", name: "mesa con periódicos" }], ["fruittree", -34.6, -7.4, 1, 1, 2.7, { variant: 1 }], ["fruittree", 34.6, -7.4, 1, 1, 2.7, { variant: 2 }],
  ["vending", -11.4, -13.8, 0.8, 0.75, 1.75, { fire: "C", name: "máquina de aperitivos" }], ["dumpster", 23.2, -21, 2, 1.1, 1.15, { fire: "A", name: "contenedor de cartón" }], ["panel", -23.2, -20.4, 1, 0.5, 1.6, { fire: "C", name: "tablero del paseo" }],
  ...lamps([[-12.2, -9.8], [12.2, -9.8], [-23.2, -10.4], [23.2, -10.4], [-12.2, 9], [12.4, 9.4], [-23.2, 9.2], [23.2, 9.2], [-23.2, 18.8], [-10.8, 18.8], [4, 18.8], [27, 18.8]]),
  // --- al otro lado de la avenida: el parque del canal
  ["lookout", -4.4, 19.6, 1.8, 0.7, 0.9, { rot: Math.PI }], ["picnic", -4.6, 25, 2.1, 1.5, 0.74], ["quilt", 0.6, 27.4, 2.2, 2, 0.1], ["stretchbar", -9.6, 24.6, 2.4, 1.5, 1.6], ["compost", -9.6, 28, 2.1, 1.1, 1.1],
  ...beds([[1.4, 21, 1.8, 1.3], [-8.8, 20.8, 1.8, 1.3]]), ["fruittree", 3.4, 24.4, 1, 1, 2.7, { variant: 0 }], ["fruittree", -13, 29.2, 1, 1, 2.7, { variant: 3 }],
];

const CROSSINGS = [{ x: 0, z: 13.9, w: 3, d: 5.2 }, { x: -23.2, z: 13.9, w: 3, d: 5.2 }, { x: 23.2, z: 13.9, w: 3, d: 5.2 }];
const KINDS = ["city", "sedan", "suv", "colectivo", "van", "micro"] as const;
export const DOWNTOWN_TRAFFIC: TrafficPlan = {
  count: 6, zebras: CROSSINGS, road: { z0: 11.3, z1: 16.5 },
  routes: [
    { id: "poniente", share: 1, kinds: KINDS, points: [[45, 12.6], [22, 12.6], [0, 12.6], [-22, 12.6], [-45, 12.6]], stops: [{ x: -6.8, z: 12.6, time: [4, 7], kind: "micro" }] },
    { id: "oriente", share: 1, kinds: KINDS, points: [[-45, 15.2], [-22, 15.2], [0, 15.2], [22, 15.2], [45, 15.2]] },
  ],
};
const SPOTS: Array<[number, number]> = [[-3.4, -9.2], [3.6, -9], [-8.4, -5], [8.8, -0.4], [-15, -10.6], [-21.4, -4], [15, -4], [21, -9.6], [-31.6, -10.4], [31.6, -4.4], [-20, 8.8], [16, 8.8], [30, 9], [-6.6, 22.4], [-1.6, 23], [-23.2, 22]];

export function generateDowntown(def: ScenarioDef) {
  return openWorld(def, {
    seed: 0x19c1, pieces: PIECES, spots: SPOTS, start: { x: 0, z: 5.4 }, keep: DOWNTOWN_PLAN.hazards,
    stations: [
      // Los seis tipos, a mano, en la Compañía y junto a las bandejas de práctica.
      ["A", 8.3, 21.2], ["B", 10.2, 21.2], ["ABC", 12, 21.2], ["BC", 13.8, 21.2], ["D", 15.7, 21.2], ["K", 15.7, 23.1],
      ["A", 17.7, 25.6], ["B", 19.5, 25.6], ["ABC", 23.3, 25.6], ["BC", 25.1, 25.6], ["D", 17.7, 23.6], ["K", 25.1, 23.6],
      ["ABC", -4, -11], ["BC", 4, -11], ["K", 23.2, -14.6], ["A", -23.2, -14.6], ["ABC", -12.2, 5.6], ["BC", 23.2, 4], ["B", -23.2, 24.4], ["A", 12.2, 5.4], ["BC", -12, 24], ["K", 13.2, -12]],
    doors: [{ x: 0, z: -11.4, label: "Entrar al Edificio X", to: "edificio" }],
  }, DOWNTOWN_OUT);
}

const [BRICK, BRICK2, SLAB, ROAD] = ["#d9b79a", "#cfa98a", "#e2d6c0", "#6d6f78"];
export const DOWNTOWN_GROUND: Patch[] = [
  // Baldosas del paseo, con su dibujo.
  [0, -10.5, 76, 43, SLAB], [0, -4.6, 24, 25, BRICK], [0, -7, 76, 3.2, BRICK2],
  [0, -4.6, 13, 13, "#e9c9a8", true], [0, -4.6, 10.6, 10.6, "#c98f74", true], [0, -4.6, 8.4, 8.4, "#f1dcc0", true], [0, -4.6, 4.6, 4.6, "#8fb9b4", true],
  ...Array.from({ length: 12 }, (_, i): Patch => [-35 + i * 6.36, -7, 0.24, 3.2, SLAB]),
  // La avenida.
  [0, 13.9, 76, 6.4, "#c9c0ae"], [0, 13.9, 76, 5.2, ROAD],
  ...Array.from({ length: 19 }, (_, i): Patch => [-36 + i * 4, 13.9, 1.7, 0.16, "#f2d98a"]).filter(([x]) => CROSSINGS.every((c) => Math.abs(c.x - x) > 2.6)),
  ...CROSSINGS.flatMap(({ x, w }): Patch[] => Array.from({ length: 6 }, (_, i): Patch => [x, 11.75 + i * 0.86, w, 0.44, "#f7f2e2"])),
  // Al sur: vereda, locales y senderos del parque.
  [0, 18.4, 76, 2.6, SLAB], [-23.2, 23.6, 23, 8, SLAB], [16.7, 23.6, 19.5, 8, SLAB],
  // Pisos de los locales, a cuadros.
  ...PLOTS.flatMap(([x, z], i): Patch[] => [[x, z + 0.1, SHOP_SIZE.w, SHOP_SIZE.d, SHOPS[i].floor[0]], ...Array.from({ length: 6 }, (_, k): Patch => [x - 3.75 + k * 1.5, z + (k % 2 ? 1.6 : -1.4), 1.5, 3, SHOPS[i].floor[1]]), [x, z + SHOP_SIZE.d / 2 + 0.3, 3.4, 0.9, SHOPS[i].board]]),
];

export const DOWNTOWN_PLAN: SitePlan = {
  open: "Diez locales, cien enchufes y mucho cartón. Aquí se previene paseando. Una ronda y te cuento.",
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
  w: 76, d: 68, centerZ: 0, seed: 0x19c2,
  bare: [{ x: 0, z: -11, w: 73, d: 44 }, { x: 0, z: 14, w: 76, d: 11 }, { x: -23.2, z: 23.4, w: 22, d: 8 }, { x: 16.7, z: 23.4, w: 19.4, d: 8.4 }],
  map: {
    kind: "trail", streams: [{ width: 1.3, points: [[-42, 31.4], [-20, 31], [0, 31.5], [20, 31.1], [42, 31.4]] }], lake: { x: 31.4, z: 25, r: 2.4 }, ponds: [],
    paths: [[[0, 17.6], [-0.6, 21], [-1.8, 25.6], [-6.8, 27.2]], [[-1.8, 25.6], [5.6, 28.4], [16, 28.8], [26.6, 28.2]], [[26.6, 28.2], [27, 22]]],
  },
  bridges: [], pieces: [], fires: [],
  marks: [{ name: "Edificio X", x: 0, z: -17 }, { name: "Plaza de la Fuente", x: 0, z: -4 }, { name: "Parque del Canal", x: -2, z: 26 }, ...SHOPS.map((s, i) => ({ name: s.name, x: PLOTS[i][0], z: PLOTS[i][1] }))],
  grow: { tree: 26, rock: 9, undergrowth: 90, flower: 220 },
  folk: DOWNTOWN_FOLK,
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
  finale: { who: "Burbuja", hero: "merken", scene: "Una ciudad que se cuida entre todos.", text: "Calles limpias, agua en los grifos y sombra nueva junto al canal. Copihue revisó los diez locales con su regla: todo en orden. Merkén dice que ya no aguanta más y que quiere ponerse un casco de verdad. ¿Miramos juntos lo que hicimos?" },
};
