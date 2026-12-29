import type { ScenarioDef } from "../world/scenarios";
import { SERVER_OUT } from "./serverOutskirts";
import { SERVER_PLAN } from "./serverRoom";
import { openWorld, type OutPiece } from "./outskirts";
import type { Patch } from "./patch";
import { sectorDoors, sectorGround } from "./venueLooks";
import type { SitePlan } from "./siteLife";

/** Nube Oscura por fuera: cristal y ventiladores en una plaza que la Colonia ha ido llenando de árboles de fibra, flores y un invernadero que se calienta con las máquinas. */
const PIECES: OutPiece[] = [
  ["streetpiano", -5, 7.5, 1.8, 1.5, 1.5, { variant: 3 }],
  ["datafront", 0, -11.4, 20, 9, 7.6],
  // --- plaza
  ["fountain", 0, 2.6, 2.6, 2.6, 2, { variant: 2 }], ...[[-7.6, -3.4], [7.6, -3.4], [-8.6, 8.6], [8.6, 8.6]].map(([x, z], i): OutPiece => ["fibertree", x, z, 1.2, 1.2, 3.6 + (i % 2) * 0.4, { variant: i }]),
  ["parasol", -6.6, 3, 1.7, 1.7, 2.6, { variant: 3, fire: "A", name: "mesa con papeles" }], ["parasol", 6.6, 3, 1.7, 1.7, 2.6, { variant: 1 }], ["busstop", -5.6, 13.2, 2.2, 1, 2.1], ["menuboard", 3.8, -5, 1.4, 0.4, 1.45], ["seat", 3.6, 13, 1.6, 0.6, 0.8],
  ["flowerbed", -11.2, -0.6, 1.5, 2.6, 0.7, { variant: 2 }], ["flowerbed", 11.2, -0.6, 1.5, 2.6, 0.7, { variant: 4 }], ["flowerbed", -4.4, 9.8, 1.6, 1.3, 0.7, { variant: 1 }], ["flowerbed", 5, 10, 1.6, 1.3, 0.7, { variant: 0 }],
  ...[[-10.6, 13], [10.6, 13], [-3.4, 16.8], [3.4, 16.8]].map(([x, z], i): OutPiece => ["streetlamp", x, z, 0.4, 0.4, 3, { variant: 2, rot: i % 2 ? Math.PI : 0 }]),
  // --- al este, el invernadero que vive del calor sobrante, y la mesa de los descansos
  ["greenhouse", 17, -4.4, 4.4, 2.8, 2.5, { variant: 1 }], ["pingpong", 16.4, 5.4, 2.7, 1.5, 0.95], ["carrots", 22.4, 7, 5, 1.4, 0.4], ["genset", 16.6, -11.4, 3.4, 1.5, 1.7, { fire: "B", name: "generador diésel" }], ["drums", 21, -11.4, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bidones de diésel" }], ["bunting", 16.4, 2.4, 6, 0.3, 2.8, { variant: 1 }],
  // --- al oeste, paneles y la antena vieja
  ["solar", -15.4, -11, 2.8, 1.3, 1], ["solar", -19.4, -11, 2.8, 1.3, 1], ["solar", -15.4, -7.6, 2.8, 1.3, 1], ["panel", -19.4, -7.6, 1, 0.5, 1.6, { fire: "C", name: "inversor de la plaza" }], ["dish", -17.6, 0, 1, 1, 3.6, { variant: 0 }], ["quilt", -15.6, 8.6, 2.2, 2, 0.1], ["crate", -21, -3.6, 1, 0.9, 0.8, { fire: "A", name: "cajas de embalaje" }], ["fibertree", -20, 5, 1.2, 1.2, 3.4, { variant: 1 }],
  // --- paseo y Colonia
  ...[-26, -14, 14, 26, 38, 50].map((x, i): OutPiece => ["streetlamp", x, i % 2 ? 19.2 : 24, 0.4, 0.4, 3, { variant: 2 }]),
  ["fibertree", 5.8, 33.4, 1.2, 1.2, 3.4, { variant: 2 }], ["fibertree", -8.4, 38, 1.2, 1.2, 3.8, { variant: 3 }], ["bunting", 2, 37, 6.4, 0.3, 2.8, { variant: 0 }], ["flowerbed", 5, 27, 1.8, 1.3, 0.7, { variant: 2 }], ["flowerbed", -6, 28.6, 2, 1.3, 0.7, { variant: 4 }], ["flowerbed", 21, 35.6, 1.8, 1.3, 0.7, { variant: 0 }], ["flowerbed", -20, 40, 1.8, 1.3, 0.7, { variant: 1 }],
];
const SPOTS: Array<[number, number]> = [[-3.6, -3.6], [4.6, -2.4], [-4.4, 1], [4.4, 5.6], [-8.8, 5.4], [9.4, 5.4], [0, 13.8], [13.4, 1], [-13.6, 3.4], [13.4, -7.6], [-12.6, 21.6], [8, 21.4], [24, 21.8], [36, 21.6], [-3.6, 33.4], [0, -4.6]];
export function generateServerWorld(def: ScenarioDef) {
  return openWorld(def, {
    seed: 0xdc2, pieces: PIECES, spots: SPOTS, start: { x: 0, z: 10 }, keep: SERVER_YARD.hazards,
    stations: [["BC", -3.4, 5], ["ABC", 3.4, 7], ["B", 13.6, -9.4], ["A", -11.6, 6], ["BC", -13, -9.4], ["A", 11.4, 36], ["BC", 26.4, -3], ["B", 38, 12.6], ["A", 47, 10], ["BC", -40, -12], ["A", -47, 16]],
    doors: [{ x: 0, z: -6.2, label: "Entrar a Nube Oscura", to: "sala" }, ...sectorDoors("servidores")],
  }, SERVER_OUT);
}
export const SERVER_YARD_GROUND: Patch[] = [
  ...sectorGround("servidores"),
  [12, 21.6, 88, 4.4, "#aeb4ba"], ...Array.from({ length: 29 }, (_, i): Patch => [-30.4 + i * 3, 21.6, 1.4, 3.8, "#c1c7cc"]),
  [2, 41, 16.4, 10.4, "#b9a98e", true], [2, 41, 15.2, 9.2, "#d3c5a8", true], [4.6, 42.8, 3.4, 3.4, "#9fb6c4", true], [-2, 41.6, 2.6, 2.6, "#c98f6a", true],
  [0, 4, 23, 22, "#93a7b8", true], [0, 4, 21.8, 20.8, "#c9d5de", true], [0, 2.6, 9.6, 9.6, "#4f7fae", true], [0, 2.6, 8.8, 8.8, "#dfe9f0", true], [0, 17, 4.6, 5.4, "#c1c7cc"], [0, -5.8, 4.4, 2, "#55799b"],
  // Circuitos en el suelo: cuatro pistas que salen de la fuente.
  ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].flatMap(([sx, sz]): Patch[] => [[sx * 5, 2.6 + sz * 2.4, 3.4, 0.16, "#5fb4d8"], [sx * 6.7, 2.6 + sz * 4, 0.16, 3.4, "#5fb4d8"], [sx * 6.7, 2.6 + sz * 5.7, 0.6, 0.6, "#ffd98a", true]]),
  [17.6, -11.4, 9.6, 4.4, "#8f979f", true], [16.6, 4.6, 7.6, 6.4, "#d3c5a8", true], [-17.4, -9.4, 9, 7, "#b5a987", true],
];
export const SERVER_YARD: SitePlan = {
  open: "Por fuera parece solo cristal, pero hay diésel, paneles y cables al sol. Una ronda y te cuento.",
  perRound: 5,
  hazards: [
    { id: "diesel", x: 19.2, z: -9.6, prop: "can", label: "Tapar el bidón de diésel", done: "¡Bidón tapado!", lesson: "El diésel tarda más en prender que la gasolina. Pero prende." },
    { id: "inversor", x: -18, z: -5.6, prop: "cable", label: "Sujetar el cable del panel", done: "¡Cable sujeto!", lesson: "Un conector flojo hace arco, y el arco quema. Se revisa con el panel tapado." },
    { id: "enchufe", x: 14, z: 4, prop: "plug", label: "Secar el enchufe de las luces", done: "¡Enchufe seco!", lesson: "Al aire libre, enchufes con tapa. La lluvia no llama antes de entrar." },
    { id: "bateria", x: -19, z: -2, prop: "battery", label: "Acordonar la batería tirada", done: "¡Zona acordonada!", lesson: "Las baterías no van a la basura: aplastadas, arden solas." },
    { id: "cajas", x: 2.8, z: -3.6, prop: "boxes", label: "Apartar las cajas de la puerta", done: "¡Puerta despejada!", lesson: "Una salida tapada por fuera tampoco es una salida." },
    { id: "colilla", x: -5.6, z: 5, prop: "butt", label: "Apagar la colilla", done: "¡Colilla apagada!", lesson: "En la plaza hay papeles y viento. A la colilla le sobra con eso." },
    { id: "regleta", x: 8.6, z: 5.8, prop: "strip", label: "Recoger la regleta", done: "¡Regleta recogida!", lesson: "Una regleta de interior no sale a la calle." },
  ],
  spills: [], cut: { kinds: [], label: "Cortar la corriente", done: "¡Sin corriente!", lesson: "Primero se corta. Después se apaga." }, lessons: SERVER_PLAN.lessons,
  uses: { ...SERVER_PLAN.uses,
    fibertree: { label: "Escuchar el árbol", name: "Escuchar", lines: ["Por esta rama pasa un «buenas noches, abuela». Por aquella, un gato con sombrero.", "Las luces parpadean. Alguien, en algún sitio, se está riendo."] },
    greenhouse: { label: "Mirar el invernadero", name: "Mirar", lines: ["Tomates calentados con vídeos de gatos. El calor de las máquinas, por una vez, sirve.", "Una placa: «Lo que sobra ahí, falta aquí. Firmado: la Colonia»."] },
    fountain: { label: "Mirar la fuente", name: "Mirar", lines: ["La estrella gira con el agua de lluvia. Del embalse, ni una gota.", "En el fondo hay un chip oxidado. Pidió ser pez."] },
    parasol: { label: "Sentarse un momento", name: "Sentarse", lines: ["Aquí la señal es malísima. Qué descanso.", "Un papel olvidado: «Forestal, fase uno». Con una mancha de café encima."] },
    genset: { label: "Escuchar el generador", name: "Mirar", lines: ["Ronronea. Si se va la luz, despierta en diez segundos.", "Bebe diésel y tose. Los paneles de al lado lo miran con pena."] },
  },
};
