import type { ScenarioDef } from "../world/scenarios";
import { FOUNDRY_OUT } from "./foundryOutskirts";
import { FOUNDRY_PLAN } from "./foundry";
import { openWorld, type OutPiece } from "./outskirts";
import type { Patch } from "./patch";
import { sectorDoors, sectorGround } from "./venueLooks";
import type { SitePlan } from "./siteLife";

/** La Fundidora por fuera: la nave de ladrillo con sus chimeneas, la plaza de los engranajes y un jardín de flores de chatarra que el barrio planta donde antes había escoria. */
const PIECES: OutPiece[] = [
  ["streetpiano", 7.5, 10, 1.8, 1.5, 1.5, { variant: 4 }],
  ["forgefront", 0, -11.8, 20, 10, 8.4],
  // --- plaza de los engranajes
  ["fountain", 0, 2.6, 2.6, 2.6, 2, { variant: 3 }], ...[[-7.4, -3.6], [7.4, -3.6], [-8.8, 7.6], [8.8, 7.6]].map(([x, z], i): OutPiece => ["gearflower", x, z, 0.9, 0.9, 2.6 + (i % 2) * 0.4, { variant: i }]),
  ["parasol", -6.6, 3, 1.7, 1.7, 2.6, { variant: 2, fire: "A", name: "mesa del almuerzo" }], ["parasol", 6.6, 3, 1.7, 1.7, 2.6, { variant: 0 }], ["busstop", -5.6, 13.2, 2.2, 1, 2.1], ["menuboard", 3.8, -5, 1.4, 0.4, 1.45], ["seat", 3.6, 13, 1.6, 0.6, 0.8],
  ["flowerbed", -11.2, -0.6, 1.5, 2.6, 0.7, { variant: 3 }], ["flowerbed", 11.2, -0.6, 1.5, 2.6, 0.7, { variant: 1 }], ["flowerbed", -4.4, 9.8, 1.6, 1.3, 0.7, { variant: 0 }], ["flowerbed", 5, 10, 1.6, 1.3, 0.7, { variant: 3 }],
  ...[[-10.6, 13], [10.6, 13], [-3.4, 16.8], [3.4, 16.8]].map(([x, z], i): OutPiece => ["streetlamp", x, z, 0.4, 0.4, 3, { variant: 3, rot: i % 2 ? Math.PI : 0 }]),
  // --- al este, la forja al aire libre
  ["anvil", 15.6, 3.6, 1.4, 0.9, 1], ["forgefire", 18.6, 2.6, 2.4, 1.3, 1.5], ["quench", 14.4, 6.4, 1.1, 1.1, 0.9], ["bunting", 16.6, 8, 6, 0.3, 2.8, { variant: 1 }], ["crate", 21.6, 5, 1, 0.9, 0.8, { fire: "A", name: "carbón y leña" }],
  ["scrap", 16, -7.6, 1.8, 1.3, 0.9, { fire: "D", name: "viruta al raso" }], ["ingot", 19.4, -10.6, 1.8, 1.2, 0.8, { fire: "D", name: "lingotes por cargar" }], ["drums", 15, -12.4, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bidones de disolvente" }],
  // --- al oeste, el jardín de chatarra y la vía vieja
  ["truck", -17.4, -11.6, 5.4, 1.9, 2.3, { fire: "B", name: "camión de la Fundidora" }], ["minecart", -15.4, -6.4, 1.6, 0.9, 1.1, { variant: 1 }], ["minecart", -19.8, -6.4, 1.6, 0.9, 1.1, { variant: 0 }],
  ...[[-14.4, 3.4], [-17.2, 5], [-20, 3.4], [-15.4, 7.6], [-19, 8]].map(([x, z], i): OutPiece => ["gearflower", x, z, 0.8, 0.8, 1.9 + (i % 3) * 0.35, { variant: i }]), ["flowerbed", -17.4, 2, 1.8, 1.2, 0.7, { variant: 1 }], ["quilt", -22.4, 6, 2.2, 2, 0.1],
  // --- paseo y Barrio Yunque
  ...[-50, -38, -26, -14, 14, 27].map((x, i): OutPiece => ["streetlamp", x, i % 2 ? 19.2 : 24, 0.4, 0.4, 3, { variant: 3 }]),
  ["bunting", -3, 37, 6.4, 0.3, 2.8, { variant: 0 }], ["gearflower", 4.6, 28.6, 0.8, 0.8, 2.2, { variant: 1 }], ["gearflower", -14.6, 28.2, 0.8, 0.8, 2.4, { variant: 2 }], ["flowerbed", 3.4, 26.4, 1.6, 1.2, 0.7, { variant: 1 }], ["flowerbed", 16.4, 34.4, 1.6, 1.2, 0.7, { variant: 0 }], ["flowerbed", -28.8, 38.6, 1.8, 1.3, 0.7, { variant: 3 }],
];
const SPOTS: Array<[number, number]> = [[-3.6, -3.6], [4.6, -2.4], [-4.4, 1], [4.4, 5.6], [-8.8, 4.8], [9.4, 4.8], [0, 13.8], [13, 1], [-12.6, 5.6], [13.4, -9.6], [-16, 21.6], [8, 21.4], [-30, 21.8], [18, 21.4], [0, 33], [0, -4.8]];
export function generateFoundryWorld(def: ScenarioDef) {
  return openWorld(def, {
    seed: 0xfd2, pieces: PIECES, spots: SPOTS, start: { x: 0, z: 10 }, keep: FOUNDRY_YARD.hazards,
    stations: [["D", 3.4, 7], ["ABC", -3.4, 5], ["D", 13.4, -6.4], ["B", 12.8, -11], ["B", -14, -9.4], ["A", 19.8, 6.8], ["BC", 3, 32.4], ["D", 16, -32], ["D", -12.8, 45.4], ["B", 44, 2.4], ["A", -45, 16], ["BC", -30.4, -4]],
    doors: [{ x: 0, z: -6.1, label: "Entrar a la nave", to: "nave" }, ...sectorDoors("fundidora")],
  }, FOUNDRY_OUT);
}
export const FOUNDRY_YARD_GROUND: Patch[] = [
  ...sectorGround("fundidora"),
  [-12, 21.6, 88, 4.4, "#a08c7c"], ...Array.from({ length: 29 }, (_, i): Patch => [-54.4 + i * 3, 21.6, 1.4, 3.8, "#b39e8c"]),
  [-3, 41, 16.4, 10.4, "#b98a6a", true], [-3, 41, 15.2, 9.2, "#d0a684", true], [-3, 40.4, 3.6, 3.6, "#e6c9a4", true],
  // El engranaje del suelo: dientes, corona y cubo.
  ...Array.from({ length: 16 }, (_, i): Patch => [Math.cos(i * Math.PI / 8) * 10.6, 4 + Math.sin(i * Math.PI / 8) * 10.2, 2.2, 2.2, "#8a6f5e", true]),
  [0, 4, 21.4, 20.6, "#8a6f5e", true], [0, 4, 20, 19.2, "#c2a48c", true], [0, 2.6, 9.6, 9.6, "#7a5a4a", true], [0, 2.6, 8.6, 8.6, "#dcc0a4", true], [0, 17, 4.6, 5.4, "#b39e8c"], [0, -5.8, 4.6, 2, "#e0a23a"],
  [17.4, 4.4, 9.4, 7.4, "#a08c7c", true], [17, -10, 9, 7.4, "#6f6460", true], [-17.4, -11.4, 9, 4.4, "#6f6460", true], [-17.4, -6.4, 9.4, 1.5, "#8a7468"], [-17.6, 5, 9.4, 8, "#7d6040", true],
];
export const FOUNDRY_YARD: SitePlan = {
  open: "Aquí fuera también se guarda metal, y el metal no perdona la lluvia. Viruta tapada, bidones cerrados y los ojos abiertos.",
  first: "Polvo D para la viruta, en capa suave. Y al camión, espuma o polvo.",
  perRound: 5,
  hazards: [
    { id: "viruta", x: 13.8, z: -8.6, prop: "shavings", label: "Tapar la viruta", done: "¡Viruta tapada!", lesson: "La viruta mojada suelta gas que arde. Seca, poca y con tapa." },
    { id: "disolvente", x: 16.8, z: -13, prop: "can", label: "Cerrar el disolvente", done: "¡Disolvente cerrado!", lesson: "Sus vapores viajan pegados al suelo hasta encontrar una chispa." },
    { id: "brasa", x: 17.4, z: 4.6, prop: "butt", label: "Enfriar la brasa de la forja", done: "¡Brasa fría!", lesson: "La forja se apaga del todo antes de irse. Del todo es del todo." },
    { id: "botella", x: 13, z: 4.4, prop: "bottle", label: "Atar la botella de gas", done: "¡Botella sujeta!", lesson: "De pie, a la sombra y con cadena." },
    { id: "motor", x: -14, z: -11.6, prop: "exhaust", label: "Apagar el camión", done: "¡Motor apagado!", lesson: "Un motor al ralentí junto a la carga: ruido, humo y una chispa de regalo." },
    { id: "aceite", x: -14.8, z: -7.4, prop: "oil", label: "Secar el aceite", done: "¡Suelo limpio!", lesson: "El aceite del suelo acaba en el río con la primera lluvia." },
    { id: "careta", x: 5.4, z: 5, prop: "mask", label: "Colgar la careta", done: "¡Careta en su sitio!", lesson: "La careta en el suelo no protege a nadie." },
  ],
  spills: [], cut: { kinds: [], label: "Parar la colada", done: "¡Colada parada!", lesson: "Primero se para. Después se apaga." }, lessons: FOUNDRY_PLAN.lessons,
  uses: { ...FOUNDRY_PLAN.uses,
    gearflower: { label: "Mirar la flor", name: "Mirar", lines: ["Pétalos de lata y tallo de tubería. Chirría un poco cuando está contenta.", "Etiqueta: «No regar. Aceitar los martes»."] },
    fountain: { label: "Mirar la fuente", name: "Mirar", lines: ["El engranaje no mueve nada. Es la primera vez que descansa.", "El agua sale limpia. El barrio lo celebró tres días."] },
    parasol: { label: "Sentarse un momento", name: "Sentarse", lines: ["Una fiambrera abierta y un termo. El turno empieza dentro de nada.", "Bajo la mesa duerme un gato con casco."] },
    truck: { label: "Mirar la carga", name: "Mirar", lines: ["Lona atada con mucha prisa. Debajo, bidones sin etiqueta.", "En el polvo de la puerta alguien escribió: «Al río, no»."] },
  },
};
