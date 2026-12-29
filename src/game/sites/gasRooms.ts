import type { ScenarioDef } from "../world/scenarios";
import { hallLevel, type OutPiece } from "./outskirts";
import type { Patch } from "./patch";
import type { SitePlan } from "./siteLife";

/** Los dos interiores de la Gasolinera: el minimarket de Eucalipto y el taller de Chispita. */
const Q = Math.PI / 2;
const SHOP: OutPiece[] = [
  ...[-8.4, -4.6, -0.8].map((x, i): OutPiece => ["freezer", x, -6.2, 2.4, 0.8, 1.9, { variant: i, fire: "C", name: i === 1 ? "nevera de helados" : "nevera de bebidas" }]),
  ["coffeebar", 2.9, -6.2, 2.4, 0.8, 1, { fire: "C", name: "cafetera" }], ["vending", 5.7, -6.2, 0.8, 0.75, 1.75, { fire: "C", name: "máquina de aperitivos" }], ["panel", 8.6, -6.5, 1, 0.5, 1.6, { fire: "C", name: "tablero eléctrico" }],
  ["gondola", -5.8, -2.8, 2.6, 0.7, 1.3, { fire: "A", name: "góndola de papas fritas" }], ["gondola", -1.4, -2.8, 2.6, 0.7, 1.3, { variant: 1, fire: "A", name: "góndola de revistas" }],
  ["gondola", -5.8, 0, 2.6, 0.7, 1.3, { variant: 1, fire: "A", name: "góndola de mapas" }], ["gondola", -1.4, 0, 2.6, 0.7, 1.3, { fire: "A", name: "góndola de galletas" }],
  ["till", 5, -2.4, 2.2, 0.8, 1, { rot: Q, fire: "A", name: "caja del minimarket" }], ["shelf", 9.4, -2.6, 1.8, 0.6, 1.6, { rot: -Q, fire: "A", name: "estante de recuerdos" }],
  // Rincón de lectura, con el sofá de las siestas de Eucalipto.
  ["sofa", 9, 3.6, 2.2, 0.9, 0.8, { rot: -Q, fire: "A", name: "sofá de las siestas" }], ["teaset", 6.6, 3.4, 1.1, 0.9, 0.6], ["plant", 9.2, 6.1, 0.8, 0.8, 1], ["plant", 9.2, 0.8, 0.8, 0.8, 1],
  ["diner", -7, 4, 2.2, 1.2, 0.8, { variant: 1 }], ["menuboard", -4, 6.2, 1.4, 0.4, 1.45], ["plant", -9.2, 6.1, 0.8, 0.8, 1], ["crate", -9.2, -3.4, 1, 0.9, 0.8, { fire: "A", name: "cajas de cartón" }], ["estop", 6.2, 1, 0.4, 0.4, 1.4], ["bin", 3, 5.8, 0.7, 0.7, 0.95, { fire: "A", name: "papelera" }],
];
const GARAGE: OutPiece[] = [
  ["lift", -6.4, -2.6, 3.1, 1.9, 2, { variant: 2, fire: "B", name: "coche en el elevador" }], ["car", 0.2, -2.6, 2.9, 1.4, 1.1, { variant: 3, fire: "B", name: "coche en reparación" }], ["car", 7.4, 3.8, 2.9, 1.4, 1.1, { variant: 0, fire: "B", name: "kart de Chispita" }], ["motorbike", 5.6, -2.4, 1.8, 0.7, 1.1, { fire: "B", name: "moto desmontada" }],
  ["workbench", -3, -6.2, 2.4, 0.8, 1, { fire: "A", name: "banco con trapos" }], ["workbench", 1.4, -6.2, 2.4, 0.8, 1, { variant: 1, fire: "A", name: "banco de herramientas" }], ["drums", -9.8, -6, 1.3, 0.9, 1, { fire: "B", name: "bidones de aceite" }], ["drums", -7, -6.1, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bidones de gasolina" }],
  ["tires", 10, -5.8, 1.2, 1.2, 1, { fire: "A", name: "pila de neumáticos" }], ["tires", 10, -2.6, 1.2, 1.2, 1, { fire: "A", name: "neumáticos de lluvia" }], ["sandbin", 4.6, -6.2, 1.1, 0.7, 0.8], ["estop", 7, -6.2, 0.4, 0.4, 1.4], ["panel", 10.6, 0.4, 1, 0.5, 1.6, { rot: -Q, fire: "C", name: "tablero del taller" }],
  ["sofa", -10, 3.4, 2.2, 0.9, 0.8, { rot: Q, fire: "A", name: "sofá remendado" }], ["shelf", -7, 6.3, 1.8, 0.6, 1.2, { fire: "A", name: "estante de repuestos" }], ["charger", -10.2, -0.4, 0.7, 0.6, 1.5, { fire: "C", name: "cargador de baterías" }], ["crate", 4, 5.8, 1, 0.9, 0.8, { fire: "A", name: "cajas de repuestos" }],
];
export const generateShop = (def: ScenarioDef) => hallLevel(def, {
  wing: "tienda", name: "Minimarket", seed: 0x6a6, w: 20, d: 14, walls: [], pieces: SHOP, start: { x: 0, z: 5.2 },
  zones: [["Neveras", -10, 0, -7, -4.4, "#c3e0ec"], ["Pasillos", -10, 1, -4.2, 1.6, "#cfe3c4"], ["Caja", 3.4, 10, -5, 0.4, "#f6d2b0"], ["Rincón de lectura", 5, 10, 1, 7, "#e6d8ae"], ["Entrada", -3, 3, 2.6, 7, "#c9e5b0"]],
  spots: [[-3.6, -4.4], [-3.6, 1.8], [-8.8, 1.8], [1.8, -4.2], [-4.6, 3.8]],
  stations: [["BC", 0.4, -4.4], ["A", -9, 2.6], ["ABC", 1.4, 3.8], ["BC", 8, -4.6]],
});
export const generateGarage = (def: ScenarioDef) => hallLevel(def, {
  wing: "taller", name: "Taller de Chispita", seed: 0x6a7, w: 22, d: 14, walls: [], pieces: GARAGE, start: { x: 0, z: 5.2 },
  zones: [["Elevador", -9, -4, -5, 0, "#d5cbe0"], ["Bancos", -5, 4, -7, -5, "#f0c3b8"], ["Reparación", -2.4, 7.4, -4.4, -0.6, "#dcd8cc"], ["Karts", 4.6, 11, 1.6, 7, "#f6d2b0"], ["Entrada", -3, 3, 2.4, 7, "#c9e5b0"]],
  spots: [[-3.2, 0.4], [3.2, 0.6], [-7.6, 1.6], [8, 0.8], [2.8, -4.4]],
  stations: [["B", -4.8, -5], ["ABC", 2.6, 3.4], ["BC", 8.6, -0.6], ["A", -8, 4.4]],
});
const board = (x: number, z: number): Patch => [x, z, 0.98, 0.98, "#dfe9dc"];
export const SHOP_GROUND: Patch[] = [
  [0, 0, 20, 14, "#f4ead2"], ...Array.from({ length: 70 }, (_, i) => board(-9.5 + (i % 10) * 2 + (Math.floor(i / 10) % 2), -6.5 + Math.floor(i / 10) * 2)),
  [7.6, 3.6, 4.6, 4.8, "#4f8f7a", true], [7.6, 3.6, 4, 4.2, "#8fc0a4", true], [0, 5, 3.2, 2.6, "#c9573f"], [0, 5, 2.8, 2.2, "#e08a6a"],
];
export const GARAGE_GROUND: Patch[] = [
  [0, 0, 22, 14, "#a7a2a6"], [-6.4, -2.4, 4.6, 3.6, "#f2c43f"], [-6.4, -2.4, 4.2, 3.2, "#8f8a92"], [0.2, -2.6, 4.2, 2.6, "#f2c43f"], [0.2, -2.6, 3.8, 2.2, "#8f8a92"],
  [7.4, 3.8, 5, 3.6, "#d9573f"], [7.4, 3.8, 4.6, 3.2, "#f4eee3"], ...Array.from({ length: 12 }, (_, i): Patch => [5.5 + (i % 6) * 0.76 , 2.6 + Math.floor(i / 6) * 0.4 + (i % 2) * 0.2, 0.38, 0.2, "#33343a"]), [0, 5, 3.2, 2.6, "#5a4a78"], [0, 5, 2.8, 2.2, "#8a76a8"],
];

const LESSONS = [
  "Antes de tocar nada eléctrico, corta la corriente. Después, CO₂.",
  "Dentro, el humo baja en segundos: agáchate y sal. Las cosas se reponen.",
  "La salida se mira al entrar, no cuando ya hay humo.",
  "Un fuego pequeño, un extintor y la puerta a tu espalda. Si falta algo, fuera.",
];
export const SHOP_PLAN: SitePlan = {
  open: "En una tienda arde lo de siempre: enchufes, cartón y prisas. Mira detrás de las neveras y despeja la salida.",
  perRound: 5,
  hazards: [
    { id: "nevera", x: -2.7, z: -5.4, prop: "dust", label: "Limpiar detrás de la nevera", done: "¡La nevera respira!", lesson: "El polvo tapa el motor de la nevera, que se calienta. Se limpia desenchufada." },
    { id: "cajas", x: 2.5, z: 2, prop: "boxes", label: "Apartar las cajas de la salida", done: "¡Salida libre!", lesson: "La salida no es un almacén. Libre siempre, también cinco minutos." },
    { id: "regleta", x: 2.6, z: -4, prop: "strip", label: "Separar las regletas", done: "¡Una sola regleta!", lesson: "Regleta sobre regleta, calor sobre calor. Una sola, directa a la pared." },
    { id: "cafe", x: 6.8, z: 0, prop: "coffee", label: "Retirar el café de la caja", done: "¡Café a salvo!", lesson: "Café y enchufe, malos vecinos. Un vaso volcado es un cortocircuito." },
    { id: "extintor", x: -9, z: 4.8, prop: "boxes", label: "Despejar el extintor", done: "¡Extintor a la vista!", lesson: "El extintor debe verse y alcanzarse sin apartar nada." },
    { id: "colilla", x: 2.2, z: 5.9, prop: "butt", label: "Sacar la colilla de la papelera", done: "¡Colilla apagada!", lesson: "Una colilla en la papelera puede tardar horas en prender. Justo cuando no hay nadie." },
    { id: "cargador", x: 7.6, z: 5.2, prop: "phone", label: "Desenchufar el móvil del sofá", done: "¡Móvil al aire!", lesson: "Un móvil cargando bajo un cojín se recalienta. Siempre sobre algo duro." },
  ],
  spills: [], cut: { kinds: ["freezer", "coffeebar", "vending", "panel"], label: "Cortar la luz", done: "¡Luz cortada!", lesson: "Sin corriente, lo eléctrico deja de alimentar el fuego." }, lessons: LESSONS,
  uses: {
    freezer: { label: "Mirar la nevera", name: "Mirar", lines: ["Aire fresquito. Cierra pronto: si la nevera trabaja de más, se calienta por detrás.", "Quedan tres helados y una nota: «Los de Eucalipto NO».", "Zumba bajito. Bien: el motor respira."] },
    gondola: { label: "Curiosear", name: "Curiosear", lines: ["Papas con sabor a queso, a jamón y a «misterio».", "Una revista de 1998 todavía a la venta. Es optimismo.", "Un mapa de carreteras. Alguien marcó el Forestal con un corazón."] },
    till: { label: "Tocar el timbre", name: "Timbre", lines: ["¡Ding! Eucalipto levanta una oreja. La otra sigue durmiendo.", "Un cartel: «Prohibido descansar. Firmado: Evilla Corporativa». Alguien le dibujó bigotes."] },
    sofa: { label: "Mirar el sofá", name: "Mirar", lines: ["Tiene forma de koala. Forma permanente.", "Entre los cojines: cuatro monedas, un caramelo y una siesta a medias."] },
    shelf: { label: "Mirar los recuerdos", name: "Mirar", lines: ["Bolas de nieve con una gasolinera dentro. No nieva: gotea.", "Imanes de Villa Retén. El más vendido dice: «Aquí nadie vende»."] },
    vending: { label: "Comprar algo", name: "Comprar", lines: ["Cae una galleta. Está un poco triste, pero es tuya.", "La máquina se queda pensando. Tú también."] },
    menuboard: { label: "Leer la pizarra", name: "Leer", lines: ["«Hoy: café. Mañana: también». La letra se duerme hacia el final.", "«Se busca turno de noche. Y de día. Y a quien inventó los turnos»."] },
  },
};
export const GARAGE_PLAN: SitePlan = {
  open: "En un taller se juntan aceite, trapos y chispas. Los tres en su sitio, y aquí no pasa nada.",
  perRound: 5,
  hazards: [
    { id: "trapos", x: -0.8, z: -5.2, prop: "rags", label: "Guardar los trapos con aceite", done: "¡Trapos al cubo metálico!", lesson: "Los trapos con aceite pueden calentarse solos. Van a un cubo metálico con tapa." },
    { id: "aceite", x: 2.8, z: -1.4, prop: "oil", label: "Secar el aceite", done: "¡Suelo seco!", lesson: "Un charco de aceite resbala y arde. Se cubre con absorbente y se recoge." },
    { id: "bidon", x: -8.4, z: -5, prop: "can", label: "Tapar el bidón", done: "¡Bidón tapado!", lesson: "Un bidón abierto suelta vapores. Tapado, y lejos de todo lo que chispee." },
    { id: "bateria", x: -8.8, z: 0.8, prop: "battery", label: "Apartar la batería hinchada", done: "¡Batería aislada!", lesson: "Una batería hinchada no se carga ni se pincha. Se aísla y se lleva al punto limpio." },
    { id: "cable", x: 5.4, z: 1, prop: "cable", label: "Recoger el cable", done: "¡Cable recogido!", lesson: "Un cable por el suelo se pisa, se pela y suelta chispas." },
    { id: "motor", x: 5.4, z: 4.6, prop: "exhaust", label: "Apagar el motor del kart", done: "¡Motor apagado!", lesson: "Un motor en marcha en un sitio cerrado envenena el aire. Portón abierto o motor apagado." },
    { id: "botella", x: 8.6, z: -5, prop: "bottle", label: "Atar la botella de gas", done: "¡Botella sujeta!", lesson: "Las botellas de gas, de pie y con cadena." },
  ],
  spills: [{ x: -3, z: -2.6 }, { x: 2.8, z: -3.6 }, { x: -4.6, z: 1.4 }], cut: { kinds: ["lift", "charger", "panel"], label: "Cortar la corriente", done: "¡Taller sin corriente!", lesson: "Sin corriente no hay chispa. Y sin chispa, el vapor se aburre y se va." }, lessons: LESSONS,
  uses: {
    car: { label: "Mirar el motor", name: "Mirar", lines: ["El ruido era la radio. Chispita no se lo ha dicho al dueño: es buena persona.", "Lleva una pegatina: «Corro poco, pero con estilo»."] },
    workbench: { label: "Mirar las herramientas", name: "Mirar", lines: ["Cada llave tiene su silueta pintada. Falta la del trece. Siempre falta la del trece.", "Una taza con el logo de Evilla sirve para guardar tuercas. Por fin sirve para algo."] },
    tires: { label: "Contar neumáticos", name: "Contar", lines: ["Cuatro, ocho… uno tiene un nido dentro. Ese no se vende.", "Un neumático tarda siglos en irse. Por eso aquí se recauchutan."] },
    sofa: { label: "Mirar el sofá", name: "Mirar", lines: ["Más cinta aislante que sofá. Cómodo, eso sí.", "Debajo hay un casco de kart con el nombre borrado: «Bid_n»."] },
    drums: { label: "Leer la etiqueta", name: "Leer", lines: ["«Aceite usado. No al desagüe. NO». Subrayado tres veces.", "Una etiqueta de la Fundidora, a medio arrancar. Interesante."] },
  },
};
