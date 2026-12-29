import type { ScenarioDef } from "../world/scenarios";
import { BEACH_OUT } from "./beachOutskirts";
import { openWorld, type OutPiece } from "./outskirts";
import type { Patch } from "./patch";
import type { SitePlan } from "./siteLife";
import { sectorDoors, sectorGround } from "./venueLooks";

/** La plaza de la costanera: donde para el bus y empieza el verano. */
const PIECES: OutPiece[] = [
  ["streetpiano", -6, 8.3, 1.8, 1.5, 1.5, { variant: 7 }],
  ["fountain", 0, 14.6, 2.6, 2.6, 2, { variant: 1 }], ["busstop", -5.6, 15.4, 2.2, 1, 2.1, { variant: 1 }], ["parasol", 6.4, 11.8, 1.7, 1.7, 2.6, { variant: 1 }], ["parasol", 6.4, 16, 1.7, 1.7, 2.6, { variant: 3, fire: "A", name: "mesa con servilletas" }],
  ["snackcart", 4.4, 5, 2, 1.2, 2.2, { fire: "K", name: "carrito de churros" }], ["seat", -3.4, 4.9, 1.6, 0.6, 0.8, { rot: Math.PI }], ["seat", -14, 4.9, 1.6, 0.6, 0.8, { rot: Math.PI }], ["menuboard", 2.6, 17.4, 1.4, 0.4, 1.45],
  ["flowerbed", -8.6, 11.6, 1.5, 1.4, 0.7, { variant: 2 }], ["flowerbed", 9, 14, 1.4, 1.6, 0.7, { variant: 4 }], ["vending", -8.8, 14.6, 0.8, 0.75, 1.75, { fire: "C", name: "máquina de bebidas" }], ["bin", -3.2, 17.4, 0.7, 0.6, 1],
  ...[[-7.4, 10.4], [7.6, 9.6], [-7.6, 17.8], [7.6, 18]].map(([x, z], i): OutPiece => ["streetlamp", x, z, 0.4, 0.4, 3, { variant: i % 3, rot: i % 2 ? Math.PI : 0 }]),
];
const SPOTS: Array<[number, number]> = [[-3.4, 11.2], [3.4, 15.6], [-22.6, 8.2], [16, 8], [-38, 8.2], [-11, -8], [4, -8.4], [22, -8.4], [-22, -8.6], [-2.4, 25], [21, 28.8], [-3.8, 40.6], [-28, 27.4], [-52, 5], [48.6, 16]];
export function generateBeach(def: ScenarioDef) {
  return openWorld(def, {
    seed: 0x5ea, pieces: PIECES, spots: SPOTS, start: { x: 0, z: 10.8 }, keep: BEACH_YARD.hazards,
    stations: [["ABC", -3.6, 13], ["K", 8.4, 7.4], ["A", -20, 10.6], ["B", 26.4, 30], ["A", -29.6, -11], ["BC", 24.6, 23], ["K", 7.6, 31.4], ["B", 50.4, 14.6], ["A", -20.6, 29.6], ["ABC", 13.6, -7]],
    doors: sectorDoors("playa"),
  }, BEACH_OUT);
}
export const BEACH_GROUND: Patch[] = [
  // Costanera de tablas claras.
  [-15, 8, 82, 4.4, "#d9b98a"], ...Array.from({ length: 27 }, (_, i): Patch => [-54.5 + i * 3, 8, 1.5, 3.9, "#e8cda0"]),
  [0, 14, 20, 12.6, "#4fb0c9", true], [0, 14, 18.8, 11.4, "#fdf3dc", true], [0, 14.6, 7.4, 7, "#8fdcd6", true], [0, 14.6, 6.4, 6, "#fff8ea", true],
  [0, 35.4, 17, 11, "#c9a870", true], [0, 35.4, 15.8, 9.8, "#ecd29c", true],
  ...sectorGround("playa"),
];
export const BEACH_YARD: SitePlan = {
  open: "Mar, viento, aceite caliente y sol. Demos la vuelta con la lista, que de vacaciones también se previene.",
  perRound: 5,
  hazards: [
    { id: "fogata", x: -20.6, z: -9.8, prop: "wetmold", label: "Apagar bien la fogata", done: "¡Brasas mojadas y frías!", lesson: "Una fogata tapada con arena sigue caliente horas y quema pies. Agua, revolver, más agua." },
    { id: "colilla", x: -10.6, z: 5.6, prop: "butt", label: "Apagar la colilla", done: "¡Colilla apagada!", lesson: "La colilla no es arena. Apagada, fría y al tacho." },
    { id: "gas", x: 6.4, z: 6.4, prop: "bottle", label: "Sujetar el cilindro del carrito", done: "¡Cilindro sujeto!", lesson: "El cilindro del carrito, de pie, con cadena y a la sombra." },
    { id: "bidon", x: 27.6, z: 33.6, prop: "can", label: "Tapar la bencina", done: "¡Bidón tapado!", lesson: "La bencina del motor fuera de borda, tapada y lejos de la cocinería." },
    { id: "trapos", x: -37.4, z: -7, prop: "rags", label: "Guardar la estopa", done: "¡Estopa en su lata!", lesson: "La estopa con aceite se calienta sola al sol. Lata metálica y con tapa." },
    { id: "telefono", x: -16.4, z: -7, prop: "phone", label: "Poner el teléfono a la sombra", done: "¡Batería a la sombra!", lesson: "Una batería al sol se hincha. El teléfono también usa quitasol." },
    { id: "cable", x: 11.4, z: 38, prop: "cable", label: "Recoger el cable del festival", done: "¡Cable recogido!", lesson: "Cable, arena mojada y pies descalzos: los tres juntos, jamás." },
  ],
  spills: [], cut: { kinds: [], label: "Cortar la corriente", done: "¡Sin corriente!", lesson: "Primero se corta. Después se apaga." },
  lessons: ["Bandera verde, amarilla y roja: la mira todo el mundo antes de mojarse.", "Si tiembla fuerte cerca del mar, no se espera la sirena: se sube a pie a la zona segura.", "En la playa no se hacen fogatas. En la duna, menos: el pasto seco corre más que tú."],
  uses: {
    fountain: { label: "Mirar la fuente", name: "Mirar", pose: "watch", lines: ["Tiene un pez de bronce. Alguien le puso lentes de sol."] },
    guardtower: { label: "Mirar desde la torre", name: "Mirar", pose: "watch", lines: ["Desde arriba se ven las corrientes: agua lisa entre dos olas. Por ahí, no.", "Un cartel: «No se corre alrededor de la torre». Hay huellas alrededor de la torre."] },
    flagpost: { label: "Leer las banderas", name: "Leer", lines: ["Verde, se puede. Amarilla, con cuidado. Roja, helado."] },
    beachspot: { label: "Tenderse a la sombra", name: "Sombra", pose: "sit", lines: ["Bloqueador, agua y sombra. Lo demás es adorno.", "El libro se llama «Cómo no hacer nada». Está en la página uno."] },
    sandcastle: { label: "Mirar el castillo", name: "Mirar", lines: ["Tiene dos salidas. Alguien prestó atención en clases.", "Foso, torre y bandera. Falta el extintor."] },
    rowboat: { label: "Mirar el bote", name: "Mirar", lines: ["Se llama «Espérame». Chaleco salvavidas para cada asiento. Bien.", "Remos, chalecos, bengala y extintor de polvo. Este bote sale tranquilo."] },
    driftwood: { label: "Mirar el tronco", name: "Mirar", lines: ["Vino flotando desde un río muy al sur. Ahora es casa de pulgas de mar.", "Los caracoles vacíos se quedan: un cangrejo anda buscando departamento."] },
    lighthouse: { label: "Saludar al faro", name: "Saludar", pose: "watch", lines: ["Un destello, pausa, dos destellos. Significa: «por aquí hay rocas»."] },
    surfrack: { label: "Elegir una tabla", name: "Tabla", lines: ["La amarilla. No, la azul. Para entrar al agua ya: nadando desde la orilla, o en los kayaks de la arena."] },
    lookout: { label: "Mirar el horizonte", name: "Mirar", pose: "watch", lines: ["¿Eso es una ballena o una ola con carácter? …Era una ballena."] },
    palm: { label: "Mirar la palma", name: "Mirar", lines: ["Palma chilena. Tarda cincuenta años en dar cocos. Sin apuro."] },
    seat: { label: "Sentarse un rato", name: "Sentarse", pose: "sit", lines: ["Ola. Ola. Ola. Se me pasó la prisa."] },
    parasol: { label: "Sentarse un momento", name: "Mesa", pose: "sit", lines: ["Jugo de naranja con vista. Las servilletas, con una piedra encima."] },
    vending: { label: "Comprar una bebida", name: "Comprar", pose: "eat", lines: ["Lata fría. Vacía, va al tacho amarillo."] },
    snackcart: { label: "Pedir churros", name: "Pedir", pose: "eat", lines: ["Crujen. El aceite, con termómetro y tapa al lado. Buen puesto."] },
    menuboard: { label: "Leer el tablón", name: "Leer", lines: ["«Sábado: limpieza de playa. Trae guantes y ganas». Abajo, treinta firmas."] },
  },
};
