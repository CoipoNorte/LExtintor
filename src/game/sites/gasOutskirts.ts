import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import type { Outskirts } from "./outskirts";
import { withShops } from "./venueLooks";

/**
 * Alrededores de la Gasolinera: Villa Retén al sur de la carretera, el Humedal
 * de las Totoras al oeste, el Bosque Quemado al norte y la Loma del Viento al
 * este. Todo lo que gotea en los surtidores acaba en ese arroyo.
 */
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
export const TOTORA_LOOK = look({ species: "cat", ...COATS.colocolo, eyes: "lashes", outfit: "overalls", cloth: "#3f8f86", trim: "#f2d25a", head: "explorer", headColor: "#d9c08a", gear: ["satchel"], tempo: 0.95 });

export const GAS_OUT: Outskirts = withShops<Outskirts>({
  w: 112, d: 104, centerZ: 4, seed: 0x6a57,
  bare: [
    { x: 0, z: 17.3, w: 112, d: 5.6 }, { x: 20, z: 20.8, w: 13, d: 2.4 }, { x: 20.6, z: 24, w: 13.6, d: 4 }, { x: -30.2, z: -4.6, w: 4.6, d: 2.8 }, { x: 7, z: 42.6, w: 13, d: 8.4 }, { x: 0, z: -1.8, w: 18, d: 11.4 }, { x: 0, z: 9.4, w: 24, d: 11 },
    { x: -19.4, z: -1.3, w: 8, d: 9.6 }, { x: -12.4, z: 0.6, w: 8, d: 3 }, { x: -17, z: 10.8, w: 15.4, d: 7.6 }, { x: 17.8, z: -3.2, w: 14, d: 6 }, { x: 18.2, z: 11.8, w: 15, d: 5.4 },
    { x: -17, z: -11.8, w: 12.4, d: 10 }, { x: 17, z: -11.8, w: 12.4, d: 10 }, { x: -10.4, z: -8, w: 4.6, d: 2.4 }, { x: 10.6, z: -8, w: 4.6, d: 2.4 },
  ],
  map: {
    kind: "trail",
    streams: [
      { width: 1.6, points: [[-29, -49], [-32.4, -41], [-29.4, -32], [-34, -23], [-36, -11], [-33.4, -1], [-34.6, 7], [-34, 13.4]] },
      { width: 1.7, points: [[-34, 21.2], [-36, 26.4], [-33, 32], [-31.4, 37]] },
      { width: 1.4, points: [[-30.4, 49.4], [-28.4, 53], [-30, 57]] },
    ],
    lake: { x: -30.6, z: 43.4, r: 6.4 },
    ponds: [{ x: 40, z: -37, r: 3.4 }],
    paths: [
      // Al norte: del patio al bosque quemado, puente y vuelta por el oeste.
      [[3.3, -19.6], [3.3, -25], [7, -30.4], [6, -36], [-2, -40], [-13, -39], [-22, -34.6], [-29.4, -32], [-38, -31.4], [-45, -25], [-47, -13], [-45, -3], [-41, 4.4], [-34, 5], [-26.2, 5]],
      // Por dentro: del bosque a los surtidores, y la vuelta entera por detrás de las fachadas.
      [[3.3, -19.6], [2.8, -14], [2.6, -8]], [[-26.2, 5], [-14.4, 4.6], [-10, 3]], [[-26.2, 5], [-27, -6], [-26.6, -16], [-18, -19.6], [-6, -20.2], [3.3, -19.6]], [[3.3, -19.6], [15, -20], [25.4, -18.4], [27.6, -8], [26.2, 10.3]], [[26.2, 10.3], [22, 7.4], [12, 7.4]],
      // Al este: la charca y la Loma del Viento.
      [[7, -30.4], [18, -31.4], [28, -30], [36, -31.6]], [[28, -30], [34, -22], [35, -11], [33, 1], [31, 10.3], [26.2, 10.3]], [[35, -11], [43.6, -10], [47, -2]],
      // Al sur: Villa Retén y el humedal.
      [[0, 20.4], [0, 25], [2, 31], [7, 36], [18, 36.6], [30, 37], [38, 31], [40, 20.8]],
      [[7, 36], [-4, 37.6], [-15, 38], [-21.4, 42]], [[-15, 38], [-20, 31], [-20, 20.8]],
      [[18, 36.6], [17, 46], [6, 50], [-8, 50.4], [-19, 48.4]], [[-41, 4.4], [-43, 13.4]], [[-43, 21], [-43, 32], [-42, 42]],
    ],
  },
  bridges: [{ stream: 0, z: -32 }, { stream: 0, z: 5 }],
  pieces: [
    // --- Villa Retén
    ["home", -8.4, 28.6, 4.6, 3.4, 3.4, { variant: 0 }], ["home", 9.6, 28.4, 4.6, 3.4, 3.4, { variant: 1 }], ["home", 19.6, 28.4, 4.6, 3.4, 3.4, { variant: 2 }],
    ["home", 30, 28, 4.6, 3.4, 3.4, { variant: 3 }], ["home", -4.4, 44, 4.6, 3.4, 3.4, { variant: 2 }], ["home", 26.4, 44.4, 4.6, 3.4, 3.4, { variant: 0 }],
    ["well", 13, 42.4, 1.4, 1.4, 2], ["mural", 1.8, 41.4, 3.6, 0.3, 1.9], ["plant", 2, 46, 0.8, 0.8, 1], ["seat", 6, 45.4, 1.6, 0.6, 0.8], ["picnic", 11.6, 45.4, 2.1, 1.5, 0.74],
    ["fruittree", 35.2, 42.8, 1, 1, 2.7, { variant: 0 }], ["fruittree", 41, 40, 1, 1, 2.7, { variant: 1 }], ["fruittree", 40, 48, 1, 1, 2.7, { variant: 3 }],
    ["blanket", 34.4, 49, 2.2, 1.9, 0.1, { variant: 1 }], ["scarecrow", 47, 34.4, 0.7, 0.5, 1.8],
    ["carrots", 46, 29.4, 5, 1.4, 0.4], ["carrots", 46, 38.6, 5, 1.4, 0.4],
    ["dumpster", 24.6, 33, 2, 1.1, 1.15, { fire: "A", name: "contenedor del barrio" }], ["crate", -13.4, 30.4, 1, 0.9, 0.8, { fire: "A", name: "leña apilada" }], ["crate", 35.4, 33, 1, 0.9, 0.8, { variant: 1, fire: "A", name: "cajas de cartón" }],
    // --- Humedal
    ["netpost", -26.2, 37, 1.4, 0.5, 1.2], ["fishing", -23.4, 44.4, 0.5, 1.2, 1.1, { rot: -Math.PI / 2 }], ["blanket", -21.4, 52, 2.2, 1.9, 0.1, { variant: 0 }], ["birdhouse", -40.2, 36, 0.5, 0.5, 2.2], ["quilt", -45.4, 46, 2.2, 2, 0.1],
    ...[[-36.8, 38.4], [-38, 42], [-37.4, 47], [-33, 51], [-26.6, 49.4], [-31.4, 35.4], [-38.4, 27.6], [-31, 27]].map(([x, z], i): Outskirts["pieces"][number] => ["reeds", x, z, 1.5, 1.5, 1.5, { variant: i }]),
    // --- La carretera pasa por encima del arroyo
    ["culvert", -34, 14, 2.8, 0.7, 0.7], ["culvert", -34, 20.7, 2.8, 0.7, 0.7],
    // --- Pastizal del oeste
    ["haybale", -50, -18, 1.6, 1.4, 1.4, { fire: "A", name: "fardo de paja" }], ["haybale", -49.6, -7, 1.6, 1.4, 1.4, { fire: "A", name: "fardo de paja" }], ["haybale", -41.4, -18, 1.6, 1.4, 1.4, { fire: "A", name: "fardo de paja" }],
    ["log", -39, -6, 2.2, 0.62, 0.5, { fire: "A", name: "pastizal seco" }], ["fruittree", -49, 6.6, 1, 1, 2.7, { variant: 2 }],
    // --- Bosque Quemado
    ["log", -7.4, -34, 2.2, 0.62, 0.5, { fire: "A", name: "tronco seco" }], ["log", 12, -37.6, 2.2, 0.62, 0.5, { variant: 1, fire: "A", name: "tronco seco" }], ["crate", -14, -30.4, 1, 0.9, 0.8, { fire: "A", name: "ramas amontonadas" }],
    ["hive", -20, -41.6, 0.8, 0.7, 1.1], ["birdhouse", 14.6, -27.4, 0.5, 0.5, 2.2], ["quilt", -18, -28, 2.2, 2, 0.1],
    // --- Loma del Viento
    ["windmill", 43, -19, 1, 1, 6.4, { variant: 0 }], ["windmill", 49.6, -9, 1, 1, 7, { variant: 1 }], ["windmill", 42, 4.4, 1, 1, 6.2, { variant: 2 }],
    ["solar", 40, -5.4, 2.8, 1.3, 1, {}], ["solar", 48, 4.4, 2.8, 1.3, 1, {}], ["panel", 40.4, -14.2, 1, 0.5, 1.6, { fire: "C", name: "inversor solar" }], ["panel", 48.6, 8.6, 1, 0.5, 1.6, { fire: "C", name: "caja de conexiones" }],
    ["court", 31, -17, 4.6, 2.6, 0.9], ["fishing", 40, -32.6, 0.5, 1.2, 1.1, { rot: Math.PI }], ["blanket", 46, -29, 2.2, 1.9, 0.1, { variant: 2 }],
    ["drums", 30.4, 5, 1.3, 0.9, 1, { variant: 1, fire: "B", name: "bidones abandonados" }],
  ],
  fires: [[48, -44], [-47, 52]],
  marks: [
    { name: "Surtidores", x: 0, z: -1 }, { name: "Minimarket", x: -17, z: -14 }, { name: "Taller", x: 17, z: -14 }, { name: "Villa Retén", x: 13, z: 33 }, { name: "Humedal", x: -31, z: 43 }, { name: "Pastizal", x: -46, z: -12 },
    { name: "Bosque Quemado", x: -3, z: -34 }, { name: "Loma del Viento", x: 41, z: -8 }, { name: "Charca", x: 40, z: -38 }, { name: "Huertos", x: 44, z: 43 },
  ],
  grow: { tree: 165, rock: 34, undergrowth: 600, flower: 820 },
  folk: [
    { name: "Zapallo", job: "Dueño del carrito de sopaipillas", x: 12.9, z: 25.2, look: look({ species: "beaver", ...COATS.coipo, eyes: "happy", girth: 1.16, outfit: "apron", cloth: "#d9573f", trim: "#fff1d2", head: "bandana", headColor: "#fff8ea" }), lines: [
      "¡Sopaipillas! ¡Calentitas las sopaipillas! La receta es de mi abuela. El carrito, también.",
      "Si el aceite humea, se apaga y se tapa. Agua jamás: salta como un volcán.",
      "Aquí para todo el mundo: camioneros, colectiveros, la micro entera una vez. Se acabó el pebre.",
      "Siéntate en el banco. Yo cuento camionetas; mi señora, colectivos. Vamos cuarenta a treinta y ocho.",
      "Nube Oscura quiso cobrarme arriendo por el aire. ¡Por el aire! Les regalé una sopaipilla fría.",
      "Para cruzar, las rayas blancas. Te lo digo porque ya he visto varios saltos.",
    ] },
    { name: "Decanta", job: "Operadora de la planta de agua", x: -28.6, z: -2.2, look: look({ species: "chinchilla", ...COATS.chinchilla, eyes: "lashes", outfit: "overalls", cloth: "#3f7f9a", trim: "#f0c419", head: "cap", headColor: "#fff1d2", gear: ["glasses"] }), lines: [
      "El agua del lavado llega aquí hecha una pena. Se va hecha un cristal. Es mi trabajo y mi terapia.",
      "Primero se deja quieta: lo pesado baja, lo grasiento sube. Con la gente pasa parecido.",
      "La arena filtra lo que queda. Arena arriba, piedras abajo. Un humedal en una caja.",
      "Tres vueltas da cada litro antes de irse. Evilla decía que con media bastaba. No bastaba.",
      "Totora me aprueba el agua con un vasito y mucha ceremonia. Nunca me ha reprobado.",
    ] },
    { name: "Totora", job: "Bióloga del humedal", x: -22.4, z: 39.6, roams: true, look: TOTORA_LOOK, lines: [
      "Soy gata y vivo en el agua. Mi familia sigue sin superarlo.",
      "Un litro de aceite estropea miles de litros de agua. Yo no hago drama: hago cuentas.",
      "Las totoras filtran el agua mejor que muchas máquinas. Y no mandan factura.",
      "El arroyo pasa por debajo de la carretera. Lo que cae en los surtidores, mañana está aquí.",
      "Nube Oscura quería secar el humedal para poner un estacionamiento. Con drenaje, decían. ¡Con drenaje!",
      "Aquel pato se llama Contrato. Es el único contrato de Evilla que respeto.",
      "Un humedal sano frena los incendios: donde hay agua, el fuego se da la vuelta.",
      "¿Vamos a la caña del humedal? Si me acompañas, te enseño una cosa que se hace con piedras planas.",
    ] },
    { name: "Goterón", job: "Fontanero de Villa Retén", x: 13.4, z: 39.4, roams: true, look: look({ species: "beaver", fur: "#9a6a44", light: "#ecd3ad", mark: "#5f3f28", eyes: "stern", brows: 1, girth: 1.14, outfit: "jumpsuit", cloth: "#4f7fae", trim: "#f4e3b5", head: "cap", headColor: "#d9573f", tempo: 0.85 }), lines: [
      "¿Oyes eso? Plic. Plic. Eso son treinta litros al día. ¡Al día! No puedo dormir.",
      "Construí mi primera presa a los tres años. Mi madre perdió el salón.",
      "El agua que se escapa por un grifo es la que falta en la manguera cuando hay fuego.",
      "La boca de incendios no es un banco, ni un perchero, ni un estacionamiento. Lo he puesto en verso y todo.",
      "Evilla lava los camiones con agua potable. ¡Con la nuestra! Les mandé una carta. Me contestaron con un cupón.",
      "Yo no lloro: es condensación.",
      "Si un día vienes conmigo al pozo, te cuento cómo se gana una guerra de agua. Con agua de lluvia, claro.",
    ] },
    { name: "Semilla", job: "Viverista del Bosque Quemado", x: 1.6, z: -36.6, roams: true, look: look({ species: "goat", fur: "#efe2c8", light: "#fffaf0", mark: "#b08a5a", marking: "patch", eyes: "happy", outfit: "apron", cloth: "#6f9a4c", trim: "#f7e3a0", head: "leaf", headColor: "#5f8f52", tempo: 1.05 }), lines: [
      "Planto árboles. Y no, no me los como. Bueno. Uno. Fue una época difícil.",
      "Este bosque ardió hace dos veranos. Dijeron que fue un rayo. Un rayo que llegó en camión.",
      "Quillay, maitén y litre: aguantan la sequía y arden despacio. Los de aquí saben vivir aquí.",
      "Un árbol tarda treinta años en crecer y media tarde en arder. Haz tú la cuenta.",
      "A cada brote le pongo nombre. Ese es Manolo. Ese otro también es Manolo. Se me dan mal los nombres.",
      "Quien quema un bosque quiere el terreno barato. Por eso plantamos rápido: para que no les salga la cuenta.",
      "¿Te vienes a la casita de pájaros? Cuando voy en compañía, bajan a jugar.",
    ] },
    { name: "Lata", job: "Inventora y recicladora", x: 21.6, z: 33.6, roams: true, look: look({ species: "mouse", fur: "#a9a4ad", light: "#f4eef0", mark: "#6f6a78", ears: "mouse", eyes: "wide", girth: 0.92, height: 0.92, outfit: "vest", cloth: "#f2a23c", trim: "#4f4a58", head: "bandana", headColor: "#c9483a", gear: ["glasses"], tempo: 1.4, bounce: 1.25 }), lines: [
      "¡No tires eso! ¡Eso es una lámpara! Bueno, todavía no. ¡Pero mañana!",
      "Hice una alarma de humo con una lata, un muelle y un susto. El susto es la parte importante.",
      "Una botella al sol hace de lupa. Pasto seco, botella, mediodía… y ya tienes un incendio que nadie quería.",
      "Las baterías no van a la basura. ¡Van a mi casa! No, espera: al punto limpio. Al punto limpio.",
      "Bidón me guarda las tapas. Yo le arreglé la radio. Ahora solo sintoniza tangos. De nada, Bidón.",
      "Encontré papeles de Evilla en el contenedor: «quemar antes de leer». ¡Los leí antes de quemar!",
      "Mi colmena preferida está en el Bosque Quemado. ¡Ven conmigo y salta con las abejas! Es ciencia. Creo.",
    ] },
    { name: "Doña Brasa", job: "Bombera retirada", x: -4.4, z: 32.6, roams: true, look: look({ species: "bear", fur: "#7a5240", light: "#e6c9a6", mark: "#523528", eyes: "stern", brows: 0, girth: 1.18, height: 1.08, outfit: "turnout", cloth: "#b5402f", trim: "#f5d25a", head: "none", gear: ["scarf", "mug"], tempo: 0.7, bounce: 0.7 }), lines: [
      "Cuarenta años apagando fuegos, criatura. El mejor fue el que no empezó.",
      "Pregúntame por mis medallas. No, mejor pregúntame por las veces que no hizo falta ir.",
      "Alrededor de cada casa, diez metros sin maleza seca. No es jardinería: es una puerta cerrada al fuego.",
      "En este pueblo todos saben por dónde salir, dónde juntarse y a quién llamar. Se ensaya. Aburre. Salva.",
      "He visto al dueño de Nube Oscura en la tele. Dice que los focos son mala suerte. Mala suerte con recibo.",
      "Un extintor en casa y un detector en el pasillo. Lo demás es presumir de cocina.",
      "El café, caliente. La cabeza, fría. Y las sartenes, vigiladas.",
    ] },
    { name: "Ráfaga", job: "Cuida los molinos", x: 41.4, z: -9, roams: true, look: look({ species: "dog", fur: "#f0d9b0", light: "#fff8ea", mark: "#c98f4c", marking: "blaze", eyes: "happy", height: 1.05, outfit: "stripes", cloth: "#5f9fd0", trim: "#fffaf0", head: "beanie", headColor: "#f2742e", gear: ["scarf"], tempo: 1.2, bounce: 1.2 }), lines: [
      "¡Siente eso! Diecisiete nudos del oeste. ¡Es como sacar la cabeza por la ventanilla, pero gratis!",
      "El viento mueve los molinos… y también las llamas. Con viento fuerte, ni asados ni fogatas. ¡Ni una!",
      "Estos tres molinos dan luz a todo el pueblo. Evilla dice que «afean el paisaje». ¡Mira su cartel y me cuentas!",
      "Cada mañana ladro la previsión del tiempo. Tengo seguidores. Son cuatro. Tres son molinos.",
      "Un inversor solar arde con electricidad: CO₂ o polvo. Con agua te peinas para siempre.",
      "Si un fuego sube la loma, corre más que tú. Nunca huyas cuesta arriba.",
      "¡Ven conmigo al molino grande! Tengo dos volantines. ¡Dos! Uno para ti y otro para mí. ¡Vamos, vamos, vamos!",
    ] },
    { name: "Pantuflas", job: "Abuelo del barrio", x: 8.2, z: 46.6, look: look({ species: "sheep", fur: "#f7f2e8", light: "#fffaf4", mark: "#d6cab4", eyes: "sleepy", outfit: "sweater", cloth: "#8a6fa8", trim: "#e9dff2", head: "nightcap", headColor: "#c9a7e4", gear: ["mug"], tempo: 0.6 }), lines: [
      "En mis tiempos el arroyo se bebía. Ahora se mira. Ya veremos si se vuelve a beber.",
      "Yo vendí la gasolinera… digo, la vendió mi primo. A Evilla. Aún no le hablo. Bueno, en Navidad.",
      "¿Sabes qué hago cuando no hace falta apagar nada? Esto. Sentarme. Es un trabajo a jornada completa.",
      "Nos querían comprar las casas, una por una. Nadie vendió. Luego empezaron los focos. Qué casualidad más puntual.",
      "Mi estufa, a un metro de la cortina. Lo mide mi nieta con una regla. La lleva siempre encima.",
    ] },
    { name: "Regla", job: "Inspectora (tiene ocho años)", x: 4.6, z: 32.2, roams: true, look: look({ species: "sheep", fur: "#fff6e6", light: "#fffdf6", mark: "#e8c9a0", eyes: "wide", girth: 0.9, height: 0.86, outfit: "dress", cloth: "#d9573f", trim: "#fff3dc", head: "bow", headColor: "#4f9ec0", gear: ["clipboard"], tempo: 1.3, bounce: 1.3 }), lines: [
      "Inspección. Enséñeme su extintor. ¿Tiene la aguja en verde? Bien. Puede circular.",
      "He puesto once multas hoy. Las pago yo, con pegatinas. Es un sistema con fallos.",
      "La salida de emergencia de mi casa es la ventana del baño. La he probado. Dos veces. Me castigaron una.",
      "Cuando sea mayor voy a inspeccionar Nube Oscura. Que vayan ordenando.",
      "Si hay humo se anda a gatas: abajo el aire es más limpio. ¡Yo voy más rápido a gatas!",
      "¿Sabe qué apaga más focos que un extintor? ¡Que no empiecen! Lo dice Doña Brasa. Yo lo apunté.",
    ] },
  ],
  care: [
    { id: "gas-aceite", title: "Barreras en el arroyo", scene: "El arroyo vuelve a llevar solo agua, hojas y algún pato.", giver: "Totora", label: "Poner una barrera absorbente", name: "Barrera", work: 1.6, before: "oil", after: "boom", clears: true, token: "tapa", pay: 5,
      ask: "El aceite de los surtidores baja hasta aquí. Hay cinco manchas en la orilla. Con una barrera absorbente en cada una, el agua sale limpia. ¿Me ayudas?",
      done: "Mira el arroyo. ¡Se ve el fondo! Contrato, el pato, ha dado tres vueltas de alegría. Toma, tapas de botella. Las saqué yo, una a una.",
      spots: [[-31.6, -26], [-33.6, -14], [-31, -4], [-31.6, 10], [-33.6, 24.4]],
      lessons: ["La barrera absorbe el aceite y deja pasar el agua.", "El aceite flota: por eso se frena en la superficie, antes de que se extienda.", "Nunca se tira aceite por el desagüe. Se guarda en un bidón y se lleva al punto limpio."] },
    { id: "gas-basura", title: "Humedal sin basura", scene: "Ni una lata entre los juncos. Las ranas ya han vuelto a discutir.", giver: "Lata", label: "Recoger la basura", name: "Recoger", work: 0.8, before: "trash", clears: true, token: "tapa", pay: 5, suit: "chispita-campo",
      ask: "¡Materiales! ¡Hay materiales por todas partes! La gente lo llama basura. Hay ocho montones entre la carretera y el humedal. ¿Los traes? ¡Yo hago el resto!",
      done: "¡Ocho! ¡Ocho montones! Con las lonas viejas le he cosido a Chispita un traje de campo. ¡Impermeable! Casi. Pruébatelo: está con tus personajes.",
      spots: [[-24.6, 25], [-38.6, 23.4], [-39.6, 31.4], [-25, 33.4], [-23.6, 48], [-39.6, 48.6], [-46.6, 38], [-12, 23.8]],
      lessons: ["Un vidrio al sol hace de lupa y prende el pasto seco.", "Las latas se reciclan una y otra vez, sin fin.", "Un neumático tarda cientos de años en irse. En la carretera rueda; en el agua, no."] },
    { id: "gas-brotes", title: "Que vuelva el bosque", scene: "Donde hubo ceniza hay brotes. Un día darán sombra a los surtidores.", giver: "Semilla", label: "Plantar un brote nativo", name: "Plantar", work: 1.7, before: "hole", after: "sprout", token: "tapa", pay: 5,
      ask: "He cavado siete hoyos y me duelen las cuatro patas. Falta ponerles un brote dentro. Nativos, de los que aguantan. ¿Te animas? Prometo no mirarlos con hambre.",
      done: "¡Siete! Manolo, Manolo, Manolo… y cuatro Manolos más. Dentro de treinta años ven a sentarte a la sombra. Yo invito.",
      spots: [[-9, -44], [-4, -34], [2, -44.4], [9.4, -41], [13, -33.4], [-14.6, -35], [18.6, -36.4]],
      lessons: ["Los árboles nativos necesitan menos agua y frenan mejor el fuego.", "Las raíces sujetan la tierra: sin ellas, la lluvia se lleva la ladera.", "Se plantan separados. Así, si uno arde, no arrastra a los demás."] },
    { id: "gas-fugas", title: "Ni una gota de más", scene: "Cada gota se queda en su sitio, lista para cuando haga falta.", giver: "Goterón", label: "Cerrar la fuga", name: "Cerrar", work: 1.3, before: "drip", clears: true, token: "tapa", pay: 5,
      ask: "Cinco fugas. ¡CINCO! Las oigo todas a la vez, es como vivir dentro de un reloj. Ciérralas y te deberé el sueño. Literalmente.",
      done: "Escucha. …Nada. No se oye nada. Qué maravilla. Perdona, se me ha metido condensación en un ojo.",
      spots: [[12.8, 31.4], [-11.6, 33], [29.6, 40], [43.6, 34.2], [-1, 48]],
      lessons: ["Un grifo que gotea pierde unos treinta litros al día.", "El agua que se cuida hoy es la que apaga el fuego mañana.", "Cuando hay sequía, la reserva del pueblo es también la de los bomberos."] },
    { id: "gas-maleza", title: "Anillo cortafuegos", scene: "Un anillo sin nada seco: aunque salte una chispa, el pueblo duerme.", giver: "Doña Brasa", label: "Retirar maleza seca", name: "Despejar", work: 1.1, before: "brush", token: "tapa", pay: 5,
      ask: "¿Ves esa maleza seca junto a las casas? Es una mecha con forma de planta. Hay siete matas. Quítalas y el fuego se quedará sin camino. Anda, que yo vigilo el café.",
      done: "Buen trabajo. Limpio, callado y a tiempo. ¿Sabes qué ha pasado hoy aquí? Nada. Pues eso. Ese es el oficio.",
      spots: [[-13.6, 26.4], [-1.8, 28.4], [15, 26], [25, 26], [36, 27.4], [22, 47.6], [-9.8, 46]],
      lessons: ["Un anillo limpio alrededor de casa le quita el camino al fuego.", "Lo que se corta, se retira: amontonado arde igual.", "Se desbroza antes del calor, y temprano: la chispa de una máquina también prende."] },
  ],
  secrets: [
    { id: "gas-piedras", who: "Totora", x: -23.4, z: 44.4, game: "skip", label: "Lanzar piedras planas con Totora", found: "¡Juego secreto! Totora sabe hacer saltar piedras.", hint: "la caña del humedal" },
    { id: "gas-volantin", who: "Ráfaga", x: 43, z: -17.2, game: "kite", label: "Volar los volantines de Ráfaga", found: "¡Juego secreto! Ráfaga tenía dos volantines.", hint: "el molino del norte" },
    { id: "gas-pajaros", who: "Semilla", x: 14.6, z: -26.4, game: "birds", label: "Volar con los pájaros de Semilla", found: "¡Juego secreto! Los pájaros se fían de Semilla.", hint: "la casita de pájaros" },
    { id: "gas-abejas", who: "Lata", x: -20, z: -40.4, game: "bees", label: "Saltar con las abejas de Lata", found: "¡Juego secreto! Las abejas de Lata también juegan.", hint: "la colmena del Bosque Quemado" },
    { id: "gas-agua", who: "Goterón", x: 12.2, z: 41.2, game: "water", label: "Guerra de agua con Goterón", found: "¡Juego secreto! Agua de lluvia, reglas de coipo.", hint: "el pozo de la plaza" },
  ],
  finale: { who: "Doña Brasa", hero: "totora", scene: "Ningún foco que apagar. Solo vecinos, farolillos y un arroyo limpio.", text: "Ven, siéntate. El arroyo, limpio. El bosque, plantado. El agua, en su sitio y el pueblo, con su anillo. ¿Sabes cuántos focos apagaste para lograrlo? Ninguno. Evilla y Nube Oscura pueden prender mil. Yo ya no los persigo: les quito dónde arder. Apagar nos salva una tarde. Al final, criatura, solo la prevención nos puede salvar. Ah, y Totora quiere salir contigo de patrulla. Se ha puesto hasta el sombrero." },
}, "gasolinera");

/** Manías, rincones preferidos y amistades de Villa Retén. */
export const VILLAGE_HABITS = {
  "Totora": [["listen", "Shhh. Una rana. No, dos.", "Ese croar es nuevo."], ["write", "Patos: siete. Contrato: uno."], ["lookout", "La garza llega tarde. Como siempre."], ["sniff", "Hoy el agua huele a agua."]],
  "Goterón": [["listen", "Plic. ¿Lo has oído? Plic.", "Ese tubo me está mintiendo."], ["count", "Gota mil uno, gota mil dos…"], ["think", "¿Y si ponemos una presa? Pequeñita."], ["scratch"]],
  "Semilla": [["taste", "Solo lo huelo. Solo lo… ñam. Perdón.", "¡No era un brote! Era pasto."], ["sing", "♪ Crece, Manolo, crece… ♪"], ["dust", "Tierra hasta en los cuernos."], ["dance"]],
  "Lata": [["hop", "¡Un tornillo! ¡Un tornillo entero!"], ["think", "Muelle… lata… ¡susto! Falta el susto."], ["write", "Invento 212: paraguas para plantas."], ["count", "Cien tapas. ¡Ciento una!"], ["laugh"]],
  "Doña Brasa": [["lookout", "Viento del norte. Hoy, nada de asados."], ["warm", "El café, a su temperatura."], ["yawn", "No duermo. Vigilo por dentro."], ["nod"]],
  "Ráfaga": [["sniff", "¡Viento con olor a pan! ¡Al sur!"], ["hop", "¡Gira, gira, gira!"], ["dance", "♪ ¡Fiuuu! ♪"], ["lookout", "Nubes. ¡Muchas nubes! ¡Hola, nubes!"]],
  "Pantuflas": [["nap", "Zzz… un metro de la cortina…", "Zzz…"], ["yawn"], ["laugh", "Je. Nadie vendió."], ["warm"]],
  "Regla": [["write", "Multa. Por correr. A mí misma."], ["count", "Un paso, dos pasos… un metro y medio."], ["salute", "¡Todo en orden!"], ["hop"]],
} as const;
export const VILLAGE_HAUNTS = {
  "Totora": ["reeds", "fishing", "netpost"], "Goterón": ["well", "home"], "Semilla": ["log", "hive", "quilt"], "Lata": ["dumpster", "home", "crate"], "Doña Brasa": ["seat", "home", "picnic"], "Ráfaga": ["windmill", "solar"], "Regla": ["mural", "home", "well"],
};
export const VILLAGE_FRIENDS: Array<[string, string, string, string]> = [
  ["Regla", "Doña Brasa", "¡Sin novedad, jefa!", "Descanse, inspectora."], ["Doña Brasa", "Regla", "¿Cuántas multas hoy?", "Doce. Una era tuya."],
  ["Lata", "Goterón", "¡Te he hecho un grifo que canta!", "Que no gotee. Con eso me basta."], ["Goterón", "Lata", "¿Eso que suena es tuyo?", "¡Es una ducha para patos!"],
  ["Regla", "Pantuflas", "Abuelo, la estufa.", "Un metro, un metro. Ya la he movido."],
];
