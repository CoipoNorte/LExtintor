import type { ScenarioDef } from "../world/scenarios";
import { LAB_OUT } from "./labOutskirts";
import { openWorld, type OutPiece } from "./outskirts";
import type { Patch } from "./patch";
import type { SitePlan } from "./siteLife";
import { sectorDoors, sectorGround } from "./venueLooks";

/** El Laboratorio por fuera: una plaza redonda, máquinas de nubes y mucha oreja asomada. */
const PIECES: OutPiece[] = [
  ["streetpiano", 6.5, 14.5, 1.8, 1.5, 1.5, { variant: 6 }],
  ["labfront", 0, -11.4, 22, 9, 7.4],
  ["fountain", 0, 2.6, 2.6, 2.6, 2, { variant: 1 }], ["cloudtank", -7.4, -3.2, 1.6, 1.6, 2.4, { variant: 1 }], ["cloudtank", 7.4, -3.2, 1.6, 1.6, 2.4, { variant: 0 }],
  ["parasol", -6.6, 3, 1.7, 1.7, 2.6, { variant: 2, fire: "A", name: "mesa con apuntes" }], ["parasol", 6.6, 3, 1.7, 1.7, 2.6, { variant: 3 }], ["campmap", -5.6, 13.2, 1.6, 0.5, 1.6], ["menuboard", 4.6, -4.6, 1.4, 0.4, 1.45], ["seat", 3.6, 13, 1.6, 0.6, 0.8],
  ["flowerbed", -11.2, -0.6, 1.5, 2.6, 0.7, { variant: 4 }], ["flowerbed", 11.2, -0.6, 1.5, 2.6, 0.7, { variant: 1 }], ["flowerbed", -4.4, 9.8, 1.6, 1.3, 0.7, { variant: 3 }], ["flowerbed", 5, 10, 1.6, 1.3, 0.7, { variant: 2 }],
  ["hutch", -8.8, 8.8, 2.4, 0.9, 1.5, { variant: 0 }], ["carrots", 9.6, 8.6, 3.6, 1.4, 0.4], ["vending", -4.2, -5.2, 0.8, 0.75, 1.75, { fire: "C", name: "máquina de jugos" }], ["drums", -12.4, -16.4, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bidones de solvente" }],
  ...[[-10.6, 13], [10.6, 13], [-3.4, 16.8], [3.4, 16.8]].map(([x, z], i): OutPiece => ["streetlamp", x, z, 0.4, 0.4, 3, { variant: i % 3, rot: i % 2 ? Math.PI : 0 }]),
  ["bunting", 0, 6.8, 7, 0.3, 2.8, { variant: 1 }],
];
const SPOTS: Array<[number, number]> = [[-3.6, -2.6], [4.4, -1.6], [-4.4, 1], [4.4, 5.6], [-8.8, 5.4], [9.4, 5.4], [0, 13.8], [13.6, 1.4], [-13.8, 5.6], [-9.6, 21.6], [8, 21.4], [-24, 21.8], [16, 21.6], [-3.6, 33.4], [3, 35.4], [-11, 38.4], [10, 32.6], [-20, 33.4]];
export function generateLabWorld(def: ScenarioDef) {
  return openWorld(def, {
    seed: 0x1ab, pieces: PIECES, spots: SPOTS, start: { x: 0, z: 10 }, keep: LAB_YARD.hazards,
    stations: [["BC", -3.4, 5], ["ABC", 3.4, 7.4], ["B", 13.6, -3], ["A", -11.6, 4.4], ["ABC", -13.6, -3], ["A", 7.4, 37.4], ["BC", -9.4, 34.6], ["B", 43.4, -8], ["A", 46, 28], ["BC", 46.8, 2.6], ["B", -41, -4], ["A", -14.6, -33], ["ABC", 6, -36.6], ["A", -30, 40.4]],
    doors: [{ x: 0, z: -6.2, label: "Entrar al laboratorio", to: "atrio" }, ...sectorDoors("laboratorio")],
  }, LAB_OUT);
}
export const LAB_YARD_GROUND: Patch[] = [
  [-14, 21.6, 80, 4.4, "#d9cdb4"], ...Array.from({ length: 27 }, (_, i): Patch => [-53 + i * 3, 21.6, 1.4, 3.8, "#ebe1ca"]),
  [-3, 41, 16.4, 10.4, "#c9a870", true], [-3, 41, 15.2, 9.2, "#e6cb94", true], [-3, 41, 6, 5, "#a9d67e", true],
  [0, 4, 23, 22, "#b7a9e0", true], [0, 4, 21.8, 20.8, "#efeafa", true], [0, 2.6, 9.6, 9.6, "#8f7bd4", true], [0, 2.6, 8.8, 8.8, "#fff6e4", true], [0, 17, 4.6, 5.4, "#ebe1ca"], [0, -5.8, 4.4, 2, "#6a55b8"],
  ...[[-7.4, -3.2], [7.4, -3.2], [-8.8, 9], [9.6, 8.6]].map(([x, z], i): Patch => [x, z, 4.6, 3.6, ["#d6efe6", "#fbe3c4", "#f9d6de", "#dcefc0"][i], true]),
  ...sectorGround("laboratorio"),
];
export const LAB_YARD: SitePlan = {
  open: "Frascos, enchufes y conejos con prisa. Demos una vuelta con la lista y te enseño qué miro yo.",
  perRound: 5,
  hazards: [
    { id: "bidon", x: -9.4, z: -5.4, prop: "can", label: "Tapar el bidón de solvente", done: "¡Bidón tapado!", lesson: "Los vapores del solvente van por el suelo y buscan una chispa. Tapado y a la sombra." },
    { id: "cajas", x: 2.4, z: -2.4, prop: "boxes", label: "Apartar las cajas de la puerta", done: "¡Puerta despejada!", lesson: "Cuarenta conejos y una puerta tapada: mala cuenta." },
    { id: "enchufe", x: 9.6, z: 1, prop: "plug", label: "Secar el enchufe de la fuente", done: "¡Enchufe seco!", lesson: "Al aire libre, enchufes con tapa y diferencial." },
    { id: "bateria", x: -9.8, z: 11, prop: "battery", label: "Acordonar la batería hinchada", done: "¡Zona acordonada!", lesson: "Una batería hinchada se aísla. No se pincha, ni por ciencia." },
    { id: "colilla", x: -5.2, z: 5.6, prop: "butt", label: "Apagar la colilla", done: "¡Colilla apagada!", lesson: "Donde hay solventes no se fuma. Donde hay heno, tampoco. O sea, aquí no se fuma." },
    { id: "gas", x: 12, z: 5, prop: "bottle", label: "Encadenar el cilindro", done: "¡Cilindro sujeto!", lesson: "Un cilindro de gas que cae y pierde la válvula sale volando. De pie y con cadena." },
    { id: "cable", x: 6, z: 12, prop: "cable", label: "Recoger el cable", done: "¡Cable recogido!", lesson: "Un cable al sol y pisado se pela. Y uno mordido, más. No miro a nadie." },
  ],
  spills: [], cut: { kinds: [], label: "Cortar la corriente", done: "¡Sin corriente!", lesson: "Primero se corta. Después se apaga." },
  lessons: ["En un laboratorio: lentes, guantes, delantal cerrado y pelo recogido. Siempre, también «solo un segundo».", "Todo frasco lleva etiqueta con nombre y fecha. Sin etiqueta es peligroso hasta el agua.", "Ducha y lavaojos libres y a la vista. Si te salpica, quince minutos de agua.", "Se pregunta antes de mezclar. Siempre."],
  uses: {
    fountain: { label: "Mirar la fuente", name: "Mirar", pose: "watch", lines: ["Agua del techo, filtrada tres veces. Los conejos aprueban.", "Un cartel: «No beber». Otro, más nuevo: «Bueno, ahora sí»."] },
    cloudtank: { label: "Saludar a la nube", name: "Saludar", pose: "watch", lines: ["Hola, nube. …Ha llovido un poquito. Creo que es timidez.", "Una nube de bolsillo. Cabe en un frasco, no en un bolsillo."] },
    hutch: { label: "Asomarse a la litera", name: "Mirar", lines: ["Tres pares de orejas y un «shhh».", "Turno de siesta: de dos a tres. Y de tres a cuatro."] },
    burrow: { label: "Tocar la puerta redonda", name: "Tocar", lines: ["«¡Está abierto!», dicen quince voces.", "Huele a pan de zanahoria. En la pared, un plano con tres salidas."] },
    parasol: { label: "Sentarse un momento", name: "Mesa", pose: "sit", lines: ["Apuntes de alguien: «Hipótesis: la siesta mejora todo». Subrayado."] },
    seat: { label: "Sentarse un rato", name: "Sentarse", pose: "sit", lines: ["Pasa un conejo. Pasan ocho. Pasan todos."] },
    carrots: { label: "Mirar las zanahorias", name: "Mirar", lines: ["Crecen derechitas. Tienen público."] },
    greenhouse: { label: "Mirar el vivero", name: "Mirar", lines: ["Mil quillayes en macetas de papel. Cada uno con su nombre. El de la esquina se llama Gonzalo."] },
    quilt: { label: "Echarse a mirar nubes", name: "Tumbarse", pose: "watch", lines: ["Esa es de verdad. Esa la hicimos nosotros. Se nota: va con credencial."] },
    lookout: { label: "Mirar el valle", name: "Mirar", pose: "watch", lines: ["Desde aquí se ve la ciudad entera. Y ni una columna de humo."] },
    menuboard: { label: "Leer el tablón", name: "Leer", lines: ["«Días sin accidentes: 212». El 2 último está recién pintado.", "«Se busca voluntario para probar NADA. Firmado: el sindicato»."] },
    vending: { label: "Comprar un jugo", name: "Comprar", pose: "eat", lines: ["Zanahoria con naranja. Los colores no se distinguen y el sabor tampoco."] },
  },
};
