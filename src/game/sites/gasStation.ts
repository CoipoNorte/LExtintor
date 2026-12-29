import type { ScenarioDef } from "../world/scenarios";
import { GAS_OUT } from "./gasOutskirts";
import { openWorld, type OutPiece } from "./outskirts";
import type { Patch } from "./patch";
import { sectorDoors, sectorGround } from "./venueLooks";
import type { SitePlan } from "./siteLife";
import type { TrafficPlan } from "./traffic";

/**
 * La Gasolinera, al aire libre: los surtidores en medio del valle, con el
 * minimarket y el taller al fondo (a los dos se entra), un jardín entre ambos y
 * los caminos que llevan al pueblo, al humedal, al bosque y a la loma.
 */
const Q = Math.PI / 2;
const PIECES: OutPiece[] = [
  ["streetpiano", 4.5, 9.5, 1.8, 1.5, 1.5, { variant: 1 }],
  // --- fachadas
  ["shopfront", -17, -13.6, 11, 6.4, 4.6], ["garagefront", 17, -13.6, 11, 6.4, 5],
  // --- surtidores
  ["canopy", 0, -1.8, 15, 9, 3.3],
  ...[-6.6, 6.6].flatMap((x): OutPiece[] => [["post", x, -5.4, 0.4, 0.4, 3.2], ["post", x, 1.8, 0.4, 0.4, 3.2]]),
  ...[[-3.6, -4], [3.6, -4], [-3.6, 0.4], [3.6, 0.4]].map(([x, z], i): OutPiece => ["pump", x, z, 1.3, 0.7, 1.6, { variant: i, fire: "B", name: "surtidor" }]),
  ["car", -3.4, -6.7, 2.9, 1.4, 1.1, { variant: 0, fire: "B", name: "coche repostando" }], ["car", 3.4, 3.05, 2.9, 1.4, 1.1, { variant: 1, rot: Math.PI, fire: "B", name: "coche repostando" }],
  ["motorbike", -3.6, 3, 1.8, 0.7, 1.1, { fire: "B", name: "moto" }], ["bin", 0, -4, 0.7, 0.7, 0.95, { fire: "A", name: "papelera" }],
  ["sandbin", -8.3, 3.3, 1.1, 0.7, 0.8], ["sandbin", 8.3, 3.3, 1.1, 0.7, 0.8], ["estop", 0, 1.2, 0.4, 0.4, 1.4], ["estop", -10.4, -6.6, 0.4, 0.4, 1.4],
  // --- el jardín del autobús, entre la tienda y el taller
  ["busgarden", -4.6, -13.4, 4.6, 2, 3.9], ["parasol", -1, -16.6, 1.6, 1.6, 2.6, { variant: 1 }], ["parasol", 7.6, -16.4, 1.6, 1.6, 2.6, { variant: 0 }], ["fountain", 6.6, -12.4, 2.4, 2.4, 2, { variant: 0 }],
  ["flowerbed", -7.4, -17.2, 2.6, 1.3, 0.7, { variant: 0 }], ["flowerbed", -0.2, -12.4, 1.6, 1.2, 0.7, { variant: 2 }], ["flowerbed", 9.6, -9.8, 1.5, 1.2, 0.7, { variant: 1 }], ["bunting", 3, -10.4, 5.4, 0.3, 2.9, { variant: 1 }],
  // --- junto a las fachadas
  ["gascage", -9.4, -11.4, 1.8, 0.9, 1.6, { fire: "B", name: "jaula de bombonas" }], ["dumpster", -24.6, -11.4, 2, 1.1, 1.15, { rot: Q, fire: "A", name: "contenedor de basura" }], ["panel", 24, -11, 1, 0.5, 1.6, { fire: "C", name: "tablero eléctrico" }], ["tires", 10, -13, 1.2, 1.2, 1, { fire: "A", name: "pila de neumáticos" }],
  // --- lavado
  ["washer", -20, -4.6, 1.2, 1, 1.9, { fire: "C", name: "rodillo de lavado" }], ["washer", -20, 2, 1.2, 1, 1.9, { fire: "C", name: "rodillo de lavado" }], ["car", -20, -1.3, 2.9, 1.4, 1.1, { variant: 4 }], ["vacuum", -16.4, -1.3, 0.8, 0.7, 1.5, { fire: "C", name: "aspiradora" }],
  ["flowerbed", -13, -2.4, 2.4, 1.5, 0.7, { variant: 4 }], ["flowerbed", -12.8, 6, 1.8, 1.1, 0.7, { variant: 3 }],
  // --- descarga
  ["tanker", 18, -4.3, 6.2, 1.9, 2.3, { fire: "B", name: "camión cisterna" }], ["tank", 23, -1.6, 2.2, 1.3, 1.3, { fire: "B", name: "depósito de gasolina" }], ["drums", 13, -1.2, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bidones de gasolina" }],
  // --- estacionamiento
  ["car", -20.6, 11.6, 2.9, 1.4, 1.1, { variant: 5, fire: "B", name: "coche aparcado" }], ["car", -14.6, 11.6, 2.9, 1.4, 1.1, { variant: 1, rot: Math.PI }], ["charger", -14.6, 8.6, 0.7, 0.6, 1.5, { fire: "C", name: "cargador eléctrico" }], ["crate", -23.6, 8.4, 1, 0.9, 0.8, { fire: "A", name: "palés viejos" }],
  // --- plaza segura
  ["busstop", -5.4, 11.4, 2.2, 1, 2.1], ["totem", 6.4, 12.4, 1.1, 0.4, 3.4], ["seat", 4.4, 7.4, 1.6, 0.6, 0.8], ["lookout", 4, 13.8, 1.7, 0.7, 0.9], ["flowerbed", -7.6, 7.6, 1.9, 1.3, 0.7, { variant: 1 }], ["flowerbed", 7.8, 8.6, 1.7, 1.3, 0.7, { variant: 0 }],
  // --- pradera de los camioneros
  ["truck", 18.6, 12, 6, 1.9, 2.3, { fire: "B", name: "camión de reparto" }], ["picnic", 15, 4, 2.1, 1.5, 0.74, { fire: "A", name: "mesa de pícnic" }], ["picnic", 20.4, 4, 2.1, 1.5, 0.74, { variant: 1, fire: "A", name: "mesa de pícnic" }],
  ["bin", 13.1, 11.4, 0.7, 0.7, 0.95, { fire: "A", name: "papelera" }], ["vending", 24.4, 11.4, 0.8, 0.75, 1.75, { rot: -Q, fire: "C", name: "máquina de aperitivos" }], ["flowerbed", 24.6, 5, 1.6, 1.8, 0.7, { variant: 2 }],
  // --- bahía de descanso: comer algo, estirar las patas y mirar la calle
  ["snackcart", 15.6, 24, 1.9, 1, 2.3, { fire: "B", name: "aceite del carrito" }], ["parasol", 18.6, 24.4, 1.6, 1.6, 2.6, { variant: 1 }], ["lookout", 21.6, 23, 1.7, 0.7, 0.9, { rot: Math.PI }], ["stretchbar", 25, 23.8, 2.4, 1.5, 1.6],
  // --- lo que baja del lavado, se limpia aquí
  ["waterplant", -30.2, -4.6, 4.2, 2.2, 1.7],
  // --- farolas de la carretera y de la calle del pueblo
  ...[[-25.4, 13.9], [-8.6, 13.9], [9.4, 13.9], [25.6, 13.9], [-12, 21.4], [12, 21.4], [28, 21.4], [13.8, 33.8], [-2.4, 36], [25, 35.4], [-10.6, 40]].map(([x, z], i): OutPiece => ["streetlamp", x, z, 0.4, 0.4, 2.9, { variant: 0, rot: i % 2 ? Math.PI : 0 }]),
  ["bunting", 7, 38.4, 6.4, 0.3, 2.8, { variant: 0 }], ["fountain", 7, 42.6, 2.6, 2.6, 2, { variant: 0 }], ["flowerbed", 3.6, 28.4, 2, 1.3, 0.7, { variant: 0 }], ["flowerbed", 14.6, 30.4, 1.8, 1.2, 0.7, { variant: 3 }], ["flowerbed", 24.8, 29, 1.8, 1.2, 0.7, { variant: 4 }], ["flowerbed", -14.4, 34.4, 2, 1.3, 0.7, { variant: 2 }],
];
const SPOTS: Array<[number, number]> = [
  [-17, -8.6], [-12.4, -8.7], [13, -8.8], [2.6, -8.6], [-8.4, -4.8], [8.6, -6.6], [-16.6, 1.4], [-13.6, 3], [11.6, -5.6], [13.6, 1.6], [-7, 10], [-17.6, 8.6], [8.2, 11], [-7.4, 12.6], [22.4, 7.4], [1.4, -14.6], [-14, 23], [16, 32.6],
];
export function generateGasStation(def: ScenarioDef) {
  return openWorld(def, {
    seed: 0x6a5, own: true, pieces: PIECES, spots: SPOTS, start: { x: 0, z: 8 }, keep: [...GAS_PLAN.hazards, ...GAS_PLAN.spills],
    stations: [["B", 0, 3.4], ["ABC", -3.2, 6.4], ["BC", -11.6, -8.4], ["A", 10, 7], ["BC", 11.4, -8.4], ["B", 13, -7], ["BC", -12, 1], ["A", 4.4, 34.4], ["A", 4.6, -28], ["BC", 33, 8.6], ["A", -43.4, -13]],
    doors: [{ x: -17, z: -9.7, label: "Entrar al minimarket", to: "tienda" }, { x: 17, z: -9.7, label: "Entrar al taller", to: "taller" }, ...sectorDoors("gasolinera")],
  }, GAS_OUT);
}

const CROSSINGS = [{ x: 0, z: 17.3, w: 3, d: 5.2 }, { x: -20, z: 17.3, w: 2.6, d: 5.2 }];
/** La carretera del pueblo: por la derecha, con parada de micro, bahía de descanso y vuelta por los surtidores. */
export const GAS_TRAFFIC: TrafficPlan = {
  count: 8, zebras: CROSSINGS, road: { z0: 14.7, z1: 19.9 },
  routes: [
    { id: "oeste", share: 4, kinds: ["city", "sedan", "suv", "pickup", "colectivo", "van", "micro", "truck"], points: [[71, 16], [30, 16], [0, 16], [-30, 16], [-71, 16]], stops: [{ x: -6.4, z: 16, time: [4, 7], kind: "micro" }] },
    { id: "este", share: 4, kinds: ["city", "sedan", "suv", "pickup", "colectivo", "van", "micro", "truck"], points: [[-71, 18.6], [-30, 18.6], [0, 18.6], [30, 18.6], [71, 18.6]] },
    { id: "bahia", share: 1.4, kinds: ["sedan", "suv", "pickup", "van"], points: [[-71, 18.6], [-20, 18.6], [6, 18.6], [12, 18.7], [16, 20.6], [20, 20.8], [24, 20.6], [28, 18.8], [34, 18.6], [71, 18.6]], stops: [{ x: 20, z: 20.8, time: [8, 18] }], merge: { x: 24, z: 20.6 } },
    { id: "carga", share: 3, calm: true, kinds: ["city", "sedan", "suv", "colectivo"], points: [[71, 16], [30, 16], [17, 16], [13, 15.6], [11.3, 13.4], [11, 9], [11.1, 4], [10.4, 0.4], [8, -1.6], [4, -1.8], [0, -1.8], [-5, -1.8], [-8.4, -1.6], [-10.2, 0.4], [-10.4, 5], [-10.4, 11], [-11, 13.8], [-13.4, 15.8], [-18, 16], [-32, 16], [-71, 16]], stops: [{ x: 0.6, z: -1.8, time: [6, 11] }], merge: { x: -10.5, z: 12.6 } },
  ],
};
const STRIPES = CROSSINGS.flatMap(({ x, z, w }): Patch[] => [
  ...Array.from({ length: 6 }, (_, i): Patch => [x, z - 2.15 + i * 0.86, w, 0.44, "#f7f2e2"]),
  [x + w / 2 + 0.5, 16, 0.2, 2.3, "#f7f2e2"], [x - w / 2 - 0.5, 18.6, 0.2, 2.3, "#f7f2e2"],
]);

/** Asfalto solo donde ruedan coches; el resto es pasto, y crece. */
export const GAS_GROUND: Patch[] = [
  ...sectorGround("gasolinera"),
  [7, 42.6, 15, 10, "#c9b48c", true], [7, 42.6, 13.8, 8.8, "#dcc9a2", true], [7, 42.6, 5.4, 5.4, "#cbb68e", true],
  [0, 17.3, 112, 5.2, "#4d4f55"], ...Array.from({ length: 27 }, (_, i): Patch => [-52 + i * 4, 17.3, 1.8, 0.16, "#f4e9c8"]).filter(([x]) => CROSSINGS.every((c) => Math.abs(c.x - x) > 2.4)),
  [20, 20.7, 13, 2, "#4d4f55"], [20, 19.86, 11, 0.12, "#f4e9c8"], ...STRIPES,
  [0, -1.8, 18, 11.4, "#6c7788"], [0, 9.4, 24, 11, "#6c7788"], [-19.4, -1.3, 8, 9.6, "#6c7788"], [-12.4, 0.6, 8, 3, "#6c7788"], [-17, 10.8, 15.4, 7.6, "#6c7788"], [17.8, -3.2, 14, 6, "#6c7788"], [18.2, 11.8, 15, 5.4, "#6c7788"],
  [-17, -9, 12.4, 2.6, "#e2d3b4"], [-10.4, -8, 4.6, 2.4, "#e2d3b4"], [17, -9, 12.4, 2.6, "#c9bfd6"], [10.6, -8, 4.6, 2.4, "#c9bfd6"],
  [6.6, -12.6, 5.6, 5, "#dcc9a2", true], [-2.6, -15.4, 9.4, 5.6, "#d2c39a", true],
  [0, -1.8, 15, 9, "#8f98a6"], [-3.6, -4, 2.4, 1.5, "#d8d4c6"], [3.6, -4, 2.4, 1.5, "#d8d4c6"], [-3.6, 0.4, 2.4, 1.5, "#d8d4c6"], [3.6, 0.4, 2.4, 1.5, "#d8d4c6"],
  [-20, -1.3, 5, 8.6, "#9ec6d6"], [18, -4.3, 8, 3.4, "#d9b23c"], [18, -4.3, 7.7, 3.1, "#6c7788"],
  ...[-23.4, -17.6, -11.8].map((x): Patch => [x, 11.6, 0.12, 3.6, "#f7f2e2"]),
  [0, 9.6, 9.6, 6.8, "#b9ad92", true], [0, 9.6, 8.4, 5.7, "#d9cba8", true],
];

export const GAS_PLAN: SitePlan = {
  open: "Aquí el peligro no siempre se ve: la gasolina suelta vapores que arden con una chispa. Antes de la oleada, busca descuidos y corrígelos.",
  perRound: 6,
  uses: {
    busgarden: { label: "Mirar el autobús", name: "Mirar", lines: ["Línea 7. Se averió en 1994 y le salieron margaritas. Nadie ha querido arreglarlo.", "En el asiento del chófer duerme un gnomo de jardín. Lleva gorra."] },
    fountain: { label: "Mirar la fuente", name: "Mirar", lines: ["Es agua de lluvia, siempre la misma. El pato de arriba no opina.", "Hay tres monedas en el fondo. Y una tapa de gasolina: alguien pidió un deseo raro."] },
    snackcart: { label: "Pedir una sopaipilla", name: "Pedir", pose: "eat", lines: ["Crujiente por fuera, zapallo por dentro. Con pebre, como debe ser.", "«Una con mostaza y otra con pebre, caserito.» Las dos eran para ti.", "El aceite, a la vista y con tapa cerca. Así se fríe tranquilo.", "Quema un poco. Merece la pena."] },
    lookout: { label: "Sentarse a ver pasar vehículos", name: "Sentarse", pose: "watch", lines: ["Te acomodas. A ver qué pasa hoy por la carretera.", "Pasan los vehículos, y tú no tienes prisa. Qué lujo."] },
    stretchbar: { label: "Estirar las patas", name: "Estirar", pose: "stretch", lines: ["Arriba… abajo… y cruje algo. Era la rodilla. Todo bien.", "Cada dos horas de viaje, cinco minutos de estirarse. El cuello lo agradece.", "Quien maneja con sueño llega tarde o no llega. Se para, se estira y se sigue."] },
    waterplant: { label: "Mirar la planta de agua", name: "Mirar", lines: ["Primer estanque: el barro se va al fondo. Segundo: el aceite sube y se retira.", "El agua del lavado vuelve al lavado. Tres vueltas da antes de ir al humedal, ya limpia.", "Entra café con leche y sale transparente. Totora viene a comprobarlo con un vasito."] },
    seat: { label: "Descansar un rato", name: "Sentarse", pose: "sit", lines: ["Un respiro. La carretera sigue ahí, y tú también.", "Desde aquí se oye todo: la bomba, la micro y un grillo."] },
    picnic: { label: "Merendar", name: "Merendar", pose: "eat", lines: ["Pan con palta. Oficialmente, la mejor parada del viaje.", "Té de termo y vista al arroyo. Nadie te apura."] },
    parasol: { pose: "sit", label: "Sentarse un momento", name: "Sentarse", lines: ["Café templado, sombra y viento del este. Casi no huele a gasolina.", "Alguien dejó un crucigrama a medias. Siete letras, «evita incendios»: cuidado."] },
    mural: { label: "Mirar el mural", name: "Mirar", lines: ["Un arroyo azul, tres árboles y el barrio entero pintado con los dedos. En la esquina: «Aquí nadie vende».", "Hay un hueco sin pintar. Dice: «Reservado para quien nos ayude»."] },
    windmill: { label: "Escuchar el molino", name: "Escuchar", lines: ["Fuuum… fuuum… Suena a mar, pero sin mojarte.", "Una placa: «Energía limpia. No gotea, no explota y no huele»."] },
    solar: { label: "Mirar el panel", name: "Mirar", lines: ["El cable, sujeto y sin roces. Un panel mal conectado también prende.", "Sol gratis desde hace cuatro mil millones de años. Evilla aún busca cómo cobrarlo."] },
    home: { label: "Llamar a la puerta", name: "Llamar", lines: ["«¡Está abierto! Y la estufa, apagada.» Así da gusto.", "Huele a pan y a detector de humo recién probado.", "Un cartel: «No vendemos la casa. Ni a Evilla ni a su primo.»"] },
    vending: { label: "Comprar algo", name: "Comprar", lines: ["Cae una galleta. Está un poco triste, pero es tuya.", "La máquina se queda pensando. Tú también.", "Dos galletas por el precio de una. No se lo digas a Evilla."] },
    freezer: { label: "Mirar la nevera", name: "Mirar", lines: ["Aire fresquito. Cierra pronto: si la nevera trabaja de más, se calienta por detrás.", "Quedan tres helados y una nota: «Los de Eucalipto NO».", "Zumba bajito. Bien: el motor respira."] },
    gondola: { label: "Curiosear", name: "Curiosear", lines: ["Papas con sabor a queso, a jamón y a «misterio».", "Una revista de 1998 todavía a la venta. Es optimismo.", "Un mapa de carreteras. Alguien marcó el Forestal con un corazón."] },
    till: { label: "Tocar el timbre", name: "Timbre", lines: ["¡Ding! Eucalipto levanta una oreja. La otra sigue durmiendo.", "Un cartel: «Prohibido descansar. Firmado: Evilla Corporativa». Alguien le dibujó bigotes."] },
    dumpster: { label: "Mirar entre los papeles", name: "Mirar", lines: ["Recibos rotos: «Fundidora, 3.000 litros, sin declarar». Qué raro que los tiren.", "Otro papel: «Nube Oscura paga el turno de noche». Bidón querrá guardarlo.", "Solo quedan cáscaras de plátano. Y son inocentes."] },
    gascage: { label: "Revisar las bombonas", name: "Revisar", lines: ["Cerradas, de pie y al aire libre. Así deben estar.", "El candado está puesto. Nadie juega con bombonas."] },
    charger: { label: "Mirar el cargador", name: "Mirar", lines: ["El cable, bien enrollado y seco. Un cable pisado acaba soltando chispas.", "Si este se quema, CO₂. Agua, jamás."] },
    totem: { label: "Leer los precios", name: "Leer", lines: ["Normal, súper y «súper cara».", "Debajo, en pequeño: «Una empresa de Evilla Corporativa»."] },
    busstop: { label: "Mirar los horarios", name: "Horarios", lines: ["El próximo bus pasa en cinco minutos. Lo pone desde el martes.", "Alguien escribió: «Vendrá. Hay que creer»."] },
  },
  hazards: [
    { id: "motor", x: -1.3, z: -6.8, prop: "exhaust", label: "Pedir que apague el motor", done: "¡Motor apagado!", lesson: "Motor apagado antes de cargar: una chispa basta para prender los vapores." },
    { id: "colilla", x: 1.6, z: -5.8, prop: "butt", label: "Apagar la colilla", done: "¡Colilla apagada!", lesson: "Nadie fuma en una gasolinera. Los vapores viajan pegados al suelo." },
    { id: "telefono", x: 3.6, z: -6.8, prop: "phone", label: "Guardar el teléfono", done: "¡Teléfono guardado!", lesson: "Al cargar se mira la manguera, no la pantalla: los descuidos acaban en derrame." },
    { id: "tapa", x: -5.5, z: -4.4, prop: "can", label: "Tapar el bidón", done: "¡Bidón tapado!", lesson: "Gasolina solo en envases homologados, cerrados y en el suelo al llenarlos." },
    { id: "manguera", x: -1.9, z: 1.7, prop: "hose", label: "Retirar la manguera gastada", done: "¡Manguera retirada!", lesson: "Una manguera agrietada gotea. Se deja fuera de uso y se avisa." },
    { id: "tierra", x: 16.2, z: -1.8, prop: "cable", label: "Conectar la toma de tierra", done: "¡Cisterna a tierra!", lesson: "La cisterna se conecta a tierra antes de descargar: así no salta electricidad estática." },
    { id: "cargador", x: -12.6, z: 9.6, prop: "cable", label: "Enrollar el cable del cargador", done: "¡Cable recogido!", lesson: "Un cable pisado se pela por dentro. Se enrolla y se cuelga." },
    { id: "merienda", x: 17.6, z: 6.6, prop: "butt", label: "Apagar la brasa del pícnic", done: "¡Brasa apagada!", lesson: "Una brasa en el pasto espera al viento. Agua, remover y tocar: si quema, no está apagada." },
    { id: "enchufe", x: -17.2, z: 1.2, prop: "plug", label: "Desconectar el cable mojado", done: "¡Cable desconectado!", lesson: "Agua y electricidad no se juntan. Primero se corta la corriente." },
  ],
  spills: [{ x: 0, z: -1.9 }, { x: 0.4, z: -6.6 }, { x: 15.4, z: -1.4 }, { x: 8, z: -3.4 }, { x: -7.4, z: -2.8 }],
  cut: { kinds: ["pump"], label: "Cortar los surtidores", done: "¡Surtidores cortados!", lesson: "La parada de emergencia corta todos los surtidores a la vez. Púlsala antes de coger el extintor." },
  lessons: [
    "El agua no apaga la gasolina: flota encima y la esparce. Espuma o polvo.",
    "Apunta a la base de la llama y barre de lado a lado, con el viento a la espalda.",
    "Si el fuego es más alto que tú, no lo pelees: aléjate y llama a los bomberos.",
    "Ten siempre la salida a tu espalda. Nunca dejes que el fuego te la quite.",
    "Si la manguera arde mientras cargas, no la saques: aléjate y pulsa la parada.",
  ],
};
