import type { ScenarioDef } from "../world/scenarios";
import { KITCHEN_OUT } from "./kitchenOutskirts";
import { KITCHEN_PLAN } from "./kitchen";
import { openWorld, type OutPiece } from "./outskirts";
import type { Patch } from "./patch";
import { sectorDoors, sectorGround } from "./venueLooks";
import type { SitePlan } from "./siteLife";
import type { TrafficPlan } from "./traffic";

/** LomitosAlpaso por fuera: la casona, su terraza con fuente y el huerto de hierbas, entre el mercado, las huertas, el monte y el río. */
const PIECES: OutPiece[] = [
  ["streetpiano", -7.5, 13.5, 1.8, 1.5, 1.5, { variant: 2 }],
  ["dinerfront", 0, -9.6, 17, 9, 7.4],
  // --- terraza
  ["fountain", 0, 2.4, 2.6, 2.6, 2, { variant: 1 }], ...[[-6.8, -1.2], [-7.4, 3.4], [6.8, -1.2], [7.4, 3.4], [-6.4, 8.4], [6.6, 8.6]].map(([x, z], i): OutPiece => ["parasol", x, z, 1.7, 1.7, 2.6, { variant: i % 3, ...(i % 2 ? { fire: "A" as const, name: "mesa con velas" } : {}) }]),
  ["campmap", -4.8, 13.2, 1.6, 0.5, 1.6], ["menuboard", 3.6, -3, 1.4, 0.4, 1.45], ["bunting", 0, 6.2, 9.6, 0.3, 3, { variant: 1 }], ["seat", 3.4, 12.6, 1.6, 0.6, 0.8],
  ...[[-9.6, -3.6], [9.6, -3.6], [-9.4, 12.6], [9.4, 12.6]].map(([x, z], i): OutPiece => ["streetlamp", x, z, 0.4, 0.4, 2.8, { variant: 1, rot: i % 2 ? Math.PI : 0 }]),
  ["flowerbed", -10.8, 0.8, 1.4, 2.6, 0.7, { variant: 3 }], ["flowerbed", 10.8, 0.8, 1.4, 2.6, 0.7, { variant: 0 }], ["flowerbed", -10.4, 8.8, 1.6, 2, 0.7, { variant: 1 }], ["flowerbed", 10.4, 8.8, 1.6, 2, 0.7, { variant: 2 }],
  // --- huerto de hierbas, a la sombra de la chimenea
  ["carrots", -14.6, -8, 5, 1.4, 0.4], ["carrots", -14.6, -11.4, 5, 1.4, 0.4], ["scarecrow", -18.4, -9.6, 0.7, 0.5, 1.8], ["hive", -19, -5.4, 0.8, 0.7, 1.1], ["well", -15.6, -4, 1.4, 1.4, 2],
  // --- patio de reparto
  ["woodoven", 13.6, -3.4, 1.9, 1.9, 1.6, { fire: "A", name: "horno del patio" }], ["crate", 16.4, -4.4, 1, 0.9, 0.8, { fire: "A", name: "leña del horno" }], ["motorbike", 13, -7.6, 1.8, 0.7, 1.1, { fire: "B", name: "moto de reparto" }], ["dumpster", 17.4, -8.4, 2, 1.1, 1.15, { fire: "A", name: "contenedor de restos" }], ["drums", 17.6, -11.6, 1.3, 0.9, 1, { variant: 1, fire: "K", name: "bidones de aceite usado" }],
  // --- paseo y mercado
  ...[-46, -30, -18, -6.4, 6.4, 18.4, 28].map((x, i): OutPiece => ["streetlamp", x, i % 2 ? 16.3 : 22.9, 0.4, 0.4, 2.8, { variant: 1 }]),
  ["bunting", -3.6, 33.8, 6, 0.3, 2.8, { variant: 0 }], ["bunting", -13, 34.4, 5, 0.3, 2.8, { variant: 1 }], ["flowerbed", 6.4, 26.4, 1.8, 1.3, 0.7, { variant: 1 }], ["flowerbed", -9, 28.6, 2, 1.3, 0.7, { variant: 0 }], ["flowerbed", 28.4, 26.4, 1.8, 1.3, 0.7, { variant: 4 }], ["flowerbed", -22, 34.4, 1.8, 1.3, 0.7, { variant: 2 }],
];
const SPOTS: Array<[number, number]> = [[-3.4, -3], [4.6, 0.8], [-4.4, 1], [-4.6, 5.4], [4.6, 5], [8.6, 6.4], [-9, 6], [0, 13.6], [12, -5.6], [-12.6, -6], [-16, 15.4], [3, 23.9], [22, 19.8], [-3, 30.4], [-13.2, 1.4]];
export function generateKitchenWorld(def: ScenarioDef) {
  return openWorld(def, {
    seed: 0xc0d, pieces: PIECES, spots: SPOTS, start: { x: 0, z: 10 }, keep: KITCHEN_YARD.hazards,
    stations: [["A", -3.4, 4.6], ["ABC", 3.2, 4.8], ["K", 11.4, -9.6], ["B", 11, -5.6], ["A", -3.2, 32], ["BC", -32.8, 35.6], ["A", 11, -30], ["K", 46, 5.4], ["A", 42.6, 19], ["B", 18.4, 33.4]],
    doors: [{ x: 0, z: -4.4, label: "Entrar al restaurante", to: "cocina" }, ...sectorDoors("cocina")],
  }, KITCHEN_OUT);
}
const CROSSINGS = [0, -22, -44].map((x) => ({ x, z: 19.6, w: 3, d: 5.2 }));
/** Calle de los Proveedores: entra lo que se cocina, da la vuelta en la rotonda y sale vacío. */
export const KITCHEN_TRAFFIC: TrafficPlan = {
  count: 4, zebras: CROSSINGS, road: { z0: 17, z1: 22.2, x1: 17 },
  routes: [
    { id: "reparto", share: 1, kinds: ["van", "pickup", "city", "colectivo", "sedan"], points: [[-70, 20.9], [-40, 20.9], [-10, 20.9], [6, 20.9], [10.4, 21.3], [13.4, 21.9], [15.5, 20.9], [15.9, 19.6], [15.5, 18.3], [13.4, 17.3], [10.4, 17.9], [6, 18.3], [-10, 18.3], [-40, 18.3], [-70, 18.3]], stops: [{ x: -8, z: 18.3, time: [3, 6], kind: "van" }] },
  ],
};
const STREET: Patch[] = [
  [-29, 19.6, 82, 5.8, "#d8c6a2"], [-29, 19.6, 82, 5.2, "#5a565a"], [13.4, 19.6, 7.8, 7.8, "#d8c6a2", true], [13.4, 19.6, 7.2, 7.2, "#5a565a", true], [13.4, 19.6, 2.5, 2.5, "#d8c6a2", true], [13.4, 19.6, 2, 2, "#8fae5c", true],
  ...Array.from({ length: 19 }, (_, i): Patch => [-67 + i * 4, 19.6, 1.8, 0.16, "#f4e9c8"]).filter(([x]) => CROSSINGS.every((c) => Math.abs(c.x - x) > 2.4)),
  ...CROSSINGS.flatMap(({ x, z, w }): Patch[] => Array.from({ length: 6 }, (_, i): Patch => [x, z - 2.15 + i * 0.86, w, 0.44, "#f7f2e2"])),
];
export const KITCHEN_YARD_GROUND: Patch[] = [
  ...sectorGround("cocina"),
  [-12, 19.6, 84, 4.4, "#b8a68c"], ...Array.from({ length: 28 }, (_, i): Patch => [-52.4 + i * 3, 19.6, 1.4, 3.8, "#c6b59b"]),
  [-6, 38.6, 17, 10.4, "#c9a77c", true], [-6, 38.6, 15.8, 9.2, "#dcc096", true], ...[-11, -6, -1].map((x): Patch => [x, 38.9, 2.4, 2.4, "#c98a5f", true]),
  [0, 4.6, 21, 21, "#c9a77c", true], [0, 4.6, 19.8, 19.8, "#e6cfa4", true], [0, 2.4, 9, 9, "#c98a5f", true], [0, 2.4, 8, 8, "#f0dcb4", true], [0, 15.1, 4.4, 3.2, "#dcc096"], [0, -4.2, 4, 2, "#c25a43"],
  ...Array.from({ length: 12 }, (_, i): Patch => [Math.cos(i * 0.5236) * 6.9, 4.6 + Math.sin(i * 0.5236) * 6.9, 1.2, 1.2, i % 2 ? "#d9a878" : "#f6e6c4", true]),
  [14.6, -7, 9, 11, "#a89f92", true], [14.6, -7, 7.8, 9.8, "#bdb3a4", true], [-15.4, -9.4, 9.4, 7.4, "#7d6040", true],
  // La calle va encima de todo: nada tapa los pasos de cebra.
  ...STREET,
];
export const KITCHEN_YARD: SitePlan = {
  open: "Aquí fuera el fuego empieza con una vela, una brasa o un bidón mal cerrado. Da una vuelta y mira bien.",
  perRound: 5,
  hazards: [
    { id: "vela", x: -5.6, z: 1.2, prop: "rags", label: "Alejar la servilleta de la vela", done: "¡Vela sola!", lesson: "Una vela necesita un palmo libre a cada lado. Y a alguien mirándola." },
    { id: "brasa", x: 12.6, z: -1.4, prop: "butt", label: "Mojar la brasa del horno", done: "¡Brasa apagada!", lesson: "Las brasas parecen dormidas y no lo están. Agua, remover y tocar." },
    { id: "aceite", x: 15.6, z: -10.4, prop: "oil", label: "Recoger el aceite derramado", done: "¡Aceite recogido!", lesson: "El aceite usado, a su bidón. Al río, nunca: una gota ensucia mil litros." },
    { id: "bidon", x: 19, z: -10, prop: "can", label: "Tapar el bidón", done: "¡Bidón tapado!", lesson: "Tapado y a la sombra. El sol también calienta lo que no debe." },
    { id: "moto", x: 10.2, z: -7.8, prop: "exhaust", label: "Apagar la moto", done: "¡Motor apagado!", lesson: "Un tubo de escape caliente prende el pasto seco sin avisar." },
    { id: "cable", x: 5.2, z: 7, prop: "cable", label: "Recoger el cable de las luces", done: "¡Cable recogido!", lesson: "Las guirnaldas, con cable de exterior y sin regletas al aire." },
    { id: "cajas", x: 2.6, z: -2.4, prop: "boxes", label: "Apartar las cajas de la puerta", done: "¡Puerta despejada!", lesson: "Las puertas se dejan libres por los dos lados." },
  ],
  spills: [], cut: { kinds: [], label: "Cortar el gas", done: "¡Gas cortado!", lesson: "Sin gas no hay llama." }, lessons: KITCHEN_PLAN.lessons,
  uses: { ...KITCHEN_PLAN.uses,
    stretchbar: { label: "Estirar", name: "Estirar", pose: "stretch", lines: ["Arriba… abajo… y suena algo. Era el casco.", "Zancada cuenta contigo. Cuenta mal, pero con cariño."] },
    treadmill: { label: "Trotar en la cinta", name: "Trotar", pose: "stretch", lines: ["Trotas mucho y sigues viendo el mismo árbol. Es paciente.", "Un kilómetro. El lomito vale por dos."] },
    weights: { label: "Levantar pesas", name: "Pesas", pose: "stretch", lines: ["Con las piernas, no con la espalda. Como una camilla.", "¡Arriba! Pesa lo mismo que un saco de papas. Era un saco de papas."] },
    fountain: { label: "Mirar la fuente", name: "Mirar", lines: ["De la olla sale agua en vez de caldo. Los gorriones ya se han quejado.", "Dicen que si giras tres veces y pides un postre, Bruno te oye."] },
    parasol: { label: "Sentarse un momento", name: "Sentarse", lines: ["Pan, aceite y sombra. No hace falta más.", "En la servilleta alguien dibujó el valle entero. Con salsa."] },
    well: { label: "Asomarse al pozo", name: "Asomarse", lines: ["¡Hola! …ola …ola. El pozo saluda sin hache.", "Agua fresca. Con ella se riega el huerto, y nada se tira."] },
  },
};
