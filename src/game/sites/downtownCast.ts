import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import type { SiteFolk, SiteVisitor } from "./gasCast";

/** La gente del centro: cada local con su dueño, y quien lo cuida todo. */
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
export const MERKEN_LOOK = look({ species: "cat", ...COATS.guina, eyes: "happy", brows: 1, girth: 1.06, outfit: "chef", cloth: "#fff6e4", trim: "#c9473a", head: "bandana", headColor: "#c9473a", gear: ["scarf"], tempo: 1.2, bounce: 1.1 });

export const DOWNTOWN_HOST: SiteFolk = { name: "Copihue", job: "Administradora del centro", x: 2.8, z: 0.4, look: look({ species: "vizcacha", ...COATS.vizcacha, eyes: "lashes", outfit: "coat", cloth: "#b5414f", trim: "#ffe3d3", head: "flower", headColor: "#e8536a", gear: ["clipboard"] }), lines: [
  "Veinticuatro puertas, una torre y tres plazas. Y ni una puerta trabada: las reviso con una regla.",
  "Aquí caben todos los barrios. Por eso el Metro para justo en medio.",
  "El Edificio X es el vecino alto. Cuando suena su alarma, todo el centro mira hacia arriba.",
  "Las macetas están donde están para que quepa una camilla. Mide. Te espero.",
  "El punto de encuentro es la fuente. Apréndetelo antes de necesitarlo.",
] };

export const DOWNTOWN_FOLK: SiteFolk[] = [
  { name: "Trueno", job: "Entrenador del gimnasio", x: -28.4, z: -15.6, look: look({ species: "austral", ...COATS.austral, eyes: "stern", brows: 1, girth: 1.16, outfit: "stripes", cloth: "#3f6f9a", trim: "#ffffff", head: "bandana", headColor: "#d9574a" }), lines: [
    "¡Una más! No, esa no era. ¡Ahora sí, una más!", "Subir treinta pisos con equipo encima se entrena aquí abajo. Y con agua a mano.",
    "La salida de emergencia del gimnasio está libre. Las pesas NO se dejan ahí. Se lo dije a las pesas.", "Descansar también es entrenar. Es mi ejercicio favorito, no se lo cuentes a nadie." ] },
  { name: "Canelita", job: "Barista", x: -17.6, z: -16.4, look: look({ species: "chinchilla", ...COATS.chinchilla, eyes: "wide", outfit: "apron", cloth: "#7a4f36", trim: "#f6e2c4", head: "beret", headColor: "#c98a5a" }), lines: [
    "El café, a noventa y dos grados. La espuma, a sesenta y cinco. Mi paciencia, según el día.", "La cafetera descansa apagada. Un aparato encendido y solo se aburre, y aburrido hace tonterías.",
    "Hoy recomiendo el cortado y no correr con él.", "Un cliente pidió un café sin café. Le serví una taza. Quedó encantado." ] },
  { name: "Merkén", job: "Pizzaiolo", x: 18, z: -16.2, roams: true, look: MERKEN_LOOK, lines: [
    "La masa duerme veinticuatro horas. Ojalá yo.", "El horno de leña se limpia por fuera, por dentro y por arriba. El hollín del tiro también arde.",
    "¿Piña? En esta casa no se juzga. Se mira raro, pero no se juzga.", "Si algo arde en la bandeja: horno cerrado y sin aire. Lo peor que puedes hacer es abrir a mirar.",
    "De chico quería ser bombero. Todavía quiero. Tengo hasta el casco: era una olla." ] },
  { name: "Quesillo", job: "Rey de la plancha", x: 28.4, z: -16.2, look: look({ species: "beaver", ...COATS.coipo, eyes: "happy", girth: 1.14, outfit: "apron", cloth: "#d9812e", trim: "#fff1d2", head: "cap", headColor: "#d9574a" }), lines: [
    "Doble queso, triple queso y «eso ya es un problema». Son los tres tamaños.", "Grasa ardiendo: tapa, gas cerrado y extintor K. ¡Agua, jamás! El agua salta y la grasa con ella.",
    "La campana la limpio los lunes. Los martes la vuelvo a mirar, por orgullo.", "Mi récord son once pisos. De hamburguesa. El Edificio X me tiene envidia." ] },
  { name: "Burbuja", job: "Lavandera", x: -26.6, z: 3.8, look: look({ species: "otaria", ...COATS.otaria, eyes: "lashes", girth: 1.08, outfit: "dress", cloth: "#3f8f9a", trim: "#e6f6f8", head: "bow", headColor: "#f4a6b8" }), lines: [
    "Entran dos calcetines y sale uno. La ciencia sigue investigando.", "La pelusa de la secadora arde como papel. Aquí el filtro se vacía en cada carga. En CADA carga.",
    "Lo blanco con lo blanco, lo rojo con lo rojo, y los secretos, en los bolsillos. Los devuelvo todos.", "Ropa con aceite o con bencina no entra a la secadora. Ni aunque la traiga el alcalde." ] },
  { name: "Violeta Parque", job: "Florista", x: -18.6, z: 3.8, roams: true, look: look({ species: "monito", ...COATS.monito, eyes: "wide", height: 0.94, outfit: "overalls", cloth: "#5f8a45", trim: "#f7cf5b", head: "straw", headColor: "#e9c98a", gear: ["satchel"] }), lines: [
    "Las flores no se compran: se adoptan.", "Los jardines del centro llevan plantas con mucha agua en las hojas. Bonitas y difíciles de encender.",
    "Riego al amanecer. A mediodía se evapora hasta el buen humor.", "Las abejas me visitan a las once. Muy puntuales. Mejores clientes que las personas." ] },
  { name: "Quilate", job: "Joyero", x: 17.4, z: 3.8, look: look({ species: "owl", ...COATS.lechuza, eyes: "round", brows: 0, outfit: "vest", cloth: "#6a4f8a", trim: "#f2c43f", gear: ["glasses", "bowtie"], tempo: 0.8 }), lines: [
    "Esto es un diamante. Esto, un caramelo. Un martes me confundí. Diamante crujiente.", "Trabajo con soplete pequeño, cubeta de arena y extintor a la vista. La elegancia es eso.",
    "De noche no duermo: vigilo. Es una costumbre familiar.", "La joya más valiosa del centro es la llave de la salida. Cuelga siempre en su sitio." ] },
  { name: "Chicharra", job: "Técnica en aparatos", x: 28.4, z: 3.8, look: look({ species: "mara", ...COATS.mara, eyes: "sly", outfit: "jumpsuit", cloth: "#2f4f7f", trim: "#7fd0e8", head: "headphones", headColor: "#e8536a", gear: ["badge"] }), lines: [
    "¿Lo apagaste y lo encendiste? Listo. Son mil pesos. Es broma. Son dos mil.", "Batería hinchada: afuera, lejos y en arena. No se pincha. NO se pincha. ¿Qué dije?",
    "Un cargador barato sale caro. A veces sale en llamas.", "Este robot barre, canta y se pierde. Lo quiero como a un hijo." ] },
  { name: "Biela", job: "Repuestos de auto", x: -27.4, z: 25.6, look: look({ species: "dog", fur: "#8d7a68", light: "#efe2cf", mark: "#4d4036", marking: "mask", eyes: "happy", girth: 1.08, outfit: "overalls", cloth: "#4a4d55", trim: "#d9812e", head: "cap", headColor: "#d9812e" }), lines: [
    "Ruido «cla cla»: es la biela. Ruido «ñi ñi»: es la correa. Ruido «ay ay»: es el dueño.", "Los trapos con aceite van en tacho metálico con tapa. Amontonados se calientan solos. Solos, te digo.",
    "Un auto lleva extintor vigente. El tuyo venció cuando yo era cachorra.", "Vendo ruedas. Redondas. Las cuadradas no se movieron nunca del local." ] },
  { name: "Lag", job: "Encargado del cibercafé", x: -17.8, z: 24.6, look: look({ species: "vizcacha", ...COATS.vizcacha, eyes: "sleepy", outfit: "sweater", cloth: "#4f3f8f", trim: "#7fe0a0", head: "beanie", headColor: "#e8536a", gear: ["mug"], tempo: 0.7 }), lines: [
    "Bienv… … …enido. Perdón. Se me cayó la conexión.", "En estos computadores están todos los juegos de la ciudad. Todos. Yo no he visto el sol desde marzo.",
    "Una regleta por mesa. Y ninguna regleta colgando de otra regleta: eso no es una red, es una fogata.", "Récord del laberinto: mío. Récord de dormir sentado: también." ] },
];

DOWNTOWN_FOLK.push({ name: "Capitana Raulí", job: "Capitana de la Compañía 19", x: 12.4, z: 23, look: look({ species: "fox", ...COATS.culpeo, eyes: "stern", brows: 1, outfit: "turnout", cloth: "#2f3a4f", trim: "#f2d43f", head: "cap", headColor: "#b83a30", gear: ["badge"] }), lines: [
  "Compañía 19: voluntarios, puntuales y con olor a humo. Aquí tienes los seis extintores. Todos vigentes; compruébalo.",
  "Al lado está la sala de fuego. Eliges un desafío en la pizarra y arde de verdad. Con cuidado, pero de verdad.",
  "Esta es la base de Momo. La taza de la abolladura también es de Momo. No la laves.",
  "Un minuto para salir. No por correr: por tener cada bota en su sitio.",
  "Al Edificio X se entra de dos maneras: con la alarma sonando o con la carpeta de mantenimiento. La segunda evita la primera.",
] });

/** Quienes trabajan en la calle y piden una mano. */
const STREET: Record<string, readonly [number, number]> = { "Merkén": [15, -12.2], Burbuja: [-26, 8.4], "Violeta Parque": [-15.2, 7.2], Biela: [-25.6, 28.2] };
export const STREET_FOLK: SiteFolk[] = DOWNTOWN_FOLK.filter((f) => STREET[f.name]).map((f) => ({ ...f, x: STREET[f.name][0], z: STREET[f.name][1] }));

export const DOWNTOWN_VISITORS: SiteVisitor[] = [
  { name: "Peldaño", job: "Oficinista", look: look({ species: "mouse", fur: "#b9a48c", light: "#f6ecdc", mark: "#8a735c", ears: "mouse", outfit: "office", cloth: "#5f7f9c", trim: "#fff6e4", gear: ["tie", "badge"] }), lines: ["Trabajo en el piso doce. Bajo por la escalera: es mi simulacro diario.", "Tengo veinte minutos para almorzar y dos docenas de locales. Es un drama precioso."] },
  { name: "Doña Ulmo", job: "Vecina de siempre", look: look({ species: "mara", ...COATS.mara, eyes: "sleepy", height: 0.94, outfit: "dress", cloth: "#8a5f9a", trim: "#ffe6c2", head: "straw", headColor: "#d9b98a", gear: ["glasses"] }), lines: ["Esta plaza la hicimos los vecinos. La fuente la elegí yo. Los colores, por desgracia, no.", "Antes de salir reviso tres cosas: llaves, gas y gato."] },
  { name: "Rayita", job: "Skater", look: look({ species: "cat", ...COATS.colocolo, eyes: "sly", height: 0.94, outfit: "stripes", cloth: "#3fae8c", trim: "#fff6e4", head: "cap", headColor: "#e8536a", tempo: 1.3 }), lines: ["¿Viste ese truco? Yo tampoco, cerré los ojos.", "Por la calle no se patina. Por la cebra, caminando y con la tabla en la mano."] },
  { name: "Turista Alerce", job: "Turista", look: look({ species: "goat", fur: "#c9a27a", light: "#f8ead2", mark: "#8a6645", eyes: "wide", outfit: "tropic", cloth: "#5fb0c9", trim: "#fff1c9", head: "explorer", headColor: "#d9b98a", gear: ["camera"] }), lines: ["¡Qué edificio más alto! ¡Qué perro más amable! ¡Qué semáforo más… normal!", "Vengo del sur. Allá los edificios son de madera y siguen creciendo."] },
  { name: "Cartulina", job: "Estudiante", look: look({ species: "chinchilla", ...COATS.chinchilla, eyes: "happy", height: 0.88, outfit: "sweater", cloth: "#e8973a", trim: "#fff6e4", head: "pencil", headColor: "#f2c43f", gear: ["satchel", "book"] }), lines: ["Mi maqueta es el Edificio X. A escala. Con extintores del tamaño de un arroz.", "En el colegio ganamos el simulacro. Nadie corrió. ¡Fue emocionantísimo!"] },
  { name: "Motorín", job: "Repartidor", look: look({ species: "fox", ...COATS.chilla, eyes: "happy", outfit: "jumpsuit", cloth: "#d9574a", trim: "#fff1d2", head: "cap", headColor: "#d9574a", gear: ["satchel"], tempo: 1.3 }), lines: ["Pedido para el piso treinta. Por la escalera. Voy a necesitar otra pizza, para el camino.", "Dejo la moto donde no tapa el grifo. El grifo es sagrado."] },
];

export const DOWNTOWN_HABITS = {
  "Copihue": [["count", "Maceta uno, maceta dos… todas en su sitio."], ["write", "Local seis: impecable."], ["lookout", "La torre, tranquila."], ["nod"]],
  "Merkén": [["sniff", "Orégano. Leña. ¿Humo? No: leña."], ["sing", "♪ Masa, masita… ♪"], ["stretch"], ["wave"]],
  "Violeta Parque": [["sniff", "Jazmín. Y un poco de bencina, qué lástima."], ["count", "Once menos cinco. Ya vienen las abejas."], ["dust"], ["sing", "♪ Crece, crece… ♪"]],
} as const;
export const DOWNTOWN_HAUNTS = { "Merkén": ["fountain", "parasol", "snackcart"], "Violeta Parque": ["flowerbed", "fountain", "fruittree"] };
export const DOWNTOWN_FRIENDS: Array<[string, string, string, string]> = [["Merkén", "Violeta Parque", "¿Albahaca fresca?", "Recién cortada. ¿Pizza fresca?"], ["Violeta Parque", "Merkén", "Hueles a horno.", "¡Gracias!"]];
