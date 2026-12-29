import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import type { SiteFolk, SiteVisitor } from "./gasCast";

/**
 * La gente del Basural: quien separa, quien mide el agua, quien cuida a los que
 * llegan mal y quien escarba sin vergüenza. Limpian todo el día y al otro día
 * hay más. Saben que no se acaba; vienen igual.
 */
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
/** El jote: cabeza pelada y colorada, plumas negras y modales impecables. */
export const JOTE_LOOK = look({ species: "owl", fur: "#b5483c", light: "#e8d2b0", mark: "#2b272c", ears: "short", eyes: "sleepy", brows: 0, girth: 0.92, height: 1.1, outfit: "plumage", cloth: "#2b272c", trim: "#5c5458", head: "none", gear: ["scarf"], tempo: 0.7, bounce: 0.5, sway: 1.3 });
/** El kiltro: de todas las razas y de ninguna, una oreja para cada lado. */
export const KILTRO_LOOK = look({ species: "dog", fur: "#b08a5e", light: "#efe0c4", mark: "#5e4632", marking: "patch", ears: "half", eyes: "round", brows: -1, girth: 0.88, height: 0.98, outfit: "vest", cloth: "#e07a2f", trim: "#f5e05a", head: "bandana", headColor: "#4f7f5e", gear: ["satchel"], tempo: 1.2, bounce: 1.2 });
export const RAT_LOOK = look({ species: "mouse", fur: "#7a7470", light: "#cbbfb2", mark: "#4b4644", ears: "mouse", eyes: "sly", brows: 1, girth: 0.94, height: 0.82, outfit: "overalls", cloth: "#6b6f4a", trim: "#d9b14a", head: "cap", headColor: "#8a3f2f", gear: ["teeth"], tempo: 1.5, bounce: 1.4 });

export const DUMP_HOST: SiteFolk = { name: "Ñato", job: "Kiltro. Recibe a quien llega", x: 4, z: 27.6, look: KILTRO_LOOK, lines: [
  "Nací aquí, entre un refrigerador y un colchón. El refrigerador no enfriaba. El colchón, menos.",
  "Me preguntan qué raza soy. De todas un poco. Como este lugar: hay de todo y nada venía junto.",
  "Cada mañana barro la entrada. Cada tarde llega el camión. No estoy enojado con el camión: solo barro.",
  "Si ves a alguien flaco mirándote, no corras. Se acuerdan de cuando alguien les tiró algo que no era comida.",
] };
export const DUMP_FOLK: SiteFolk[] = [
  { name: "Don Jote", job: "Carroñero con treinta años de oficio", x: -9.4, z: 9.6, look: JOTE_LOOK, lines: [
    "Mi familia limpia desde siempre. Antes venía el cóndor, después yo, y al final quedaba el puro hueso. Orden.",
    "Un animal muerto lo limpio en una mañana. Una bolsa de plástico me va a sobrevivir a mí, a mis nietos y a la palabra «nietos».",
    "La gente se tapa la nariz cuando paso. Yo no digo nada. Yo no traje todo esto.",
    "¿Ve esa torre? Lo de abajo es de cuando yo volaba bien. Nada de eso se ha ido. Aquí nada se va.",
  ] },
  { name: "Clorinda", job: "Mide y filtra el agua", x: 13.4, z: 3, look: look({ species: "beaver", ...COATS.coipo, eyes: "stern", brows: -1, girth: 0.94, outfit: "coat", cloth: "#dfe8df", trim: "#6fa85a", head: "none", gear: ["glasses", "clipboard"], tempo: 0.9 }), lines: [
    "Verde es por los abonos. Negro es por el aceite. Cuando brilla de colores, es que están los dos.",
    "Yo nací río arriba, nadando. Aquí no me meto. Una coipa que no se mete al agua: anote eso.",
    "Con cañas, grava y carbón, un litro sale casi limpio en una hora. El río trae cuarenta mil. Sigo con el primero.",
    "Lo que pasa por aquí llega a la Playa en dos días. Se lo cuento a quien pregunta. Preguntan pocos.",
  ] },
  { name: "Mechas", job: "Separa y recicla", x: -17.6, z: -3.4, roams: true, look: look({ species: "sheep", fur: "#c9c0b0", light: "#efe6d6", mark: "#8a8072", eyes: "sleepy", girth: 0.96, outfit: "jumpsuit", cloth: "#4f7f8e", trim: "#f2d58a", head: "beanie", headColor: "#c9573f", gear: ["scarf"], tempo: 1.05 }), lines: [
    "Vidrio, lata, cartón. Lo que se puede salvar, se salva. El resto… el resto es esa torre.",
    "Encontré un teléfono de este año. Funcionaba. Lo botaron porque salió otro del mismo color.",
    "El mejor tacho es el que no se llena. Eso no lo reciclo yo: eso lo decide usted en la tienda.",
    "Hoy separé trescientos kilos. Llegaron nueve mil. No es una carrera. Si fuera carrera, lloraría.",
  ] },
  { name: "Tía Compasión", job: "Cuida a los que llegan mal", x: 19, z: 17.4, look: look({ species: "goat", fur: "#e2d6c6", light: "#fbf4e8", mark: "#a59482", eyes: "lashes", brows: -1, outfit: "apron", cloth: "#8fb0a0", trim: "#fff6e4", head: "bandana", headColor: "#d98a7a", gear: ["ladle"], tempo: 0.8 }), lines: [
    "Sopa a las doce y a las seis. No pregunto de dónde vienen: se les nota en las costillas.",
    "A la garza le saqué un anillo de lata del pico. Se quedó tres días sin comer, mirándome. Después comió.",
    "No los apuro. El miedo se va igual que llegó: de a poco.",
    "Si va a dejar comida, sin sal y en plato. Si va a dejar basura, llévesela.",
  ] },
  { name: "Lingote Segundo", job: "Busca metales. Encuentra otras cosas", x: 24.4, z: -12, roams: true, look: look({ species: "cat", ...COATS.andino, eyes: "sly", girth: 0.88, outfit: "vest", cloth: "#7a5a3c", trim: "#e0b04a", head: "explorer", headColor: "#8a6a45", gear: ["satchel"], tempo: 1.1 }), lines: [
    "Cobre, aluminio y a veces una foto de alguien. Las fotos no las vendo. Las guardo por si vuelven.",
    "Todo esto fue el regalo de alguien. Con papel, moño y todo. El moño también está aquí.",
    "Una pila suelta parece poca cosa. Moja la tierra con lo que tiene dentro durante cincuenta años.",
  ] },
];
const guest = (name: string, job: string, part: Partial<RabbitLook>, ...lines: string[]): SiteVisitor => ({ name, job, look: look(part), lines });
/** Flacos, callados y con el pelo opaco. Aquí nadie hace chistes sobre ellos. */
export const DUMP_VISITORS: SiteVisitor[] = [
  guest("Hueso", "Perro sin nadie, todavía", { species: "dog", fur: "#8f8374", light: "#c9bda8", mark: "#5b5248", marking: "spots", eyes: "sleepy", brows: -1, girth: 0.72, height: 0.96, outfit: "shirt", cloth: "#7d7668", trim: "#9a9282", tempo: 0.55, bounce: 0.3 }, "…", "Me trajeron en auto. Dijeron que ya volvían.", "Si te quedas un rato, no hace falta que traigas nada."),
  guest("Garúa", "Garza gris que antes era blanca", { species: "owl", fur: "#a9a79c", light: "#d2cdbd", mark: "#6e6c62", ears: "short", eyes: "sleepy", brows: -1, girth: 0.7, height: 1.12, outfit: "plumage", cloth: "#a19f93", trim: "#7d7b70", tempo: 0.5, bounce: 0.3 }, "Pesqué tres veces hoy. Las tres eran bolsas.", "Mis plumas no salieron así. Se pusieron."),
  guest("Migaja", "Come lo que haya", { species: "mouse", ears: "mouse", fur: "#857c70", light: "#c4b8a4", mark: "#5a5249", eyes: "wide", brows: -1, girth: 0.74, height: 0.8, outfit: "stripes", cloth: "#8d7f63", trim: "#b5a888", tempo: 0.8, bounce: 0.5 }, "¿Eso es comida? …Parecía comida.", "Hoy encontré medio pan. Se lo llevé a Hueso. Él tiene más tamaño que llenar."),
  guest("Boya Rota", "Lobo marino que subió por el río", { species: "otaria", fur: "#6f665e", light: "#b9ab98", mark: "#473f3a", eyes: "sleepy", brows: -1, girth: 0.8, outfit: "none" as RabbitLook["outfit"], cloth: "#6f665e", trim: "#8a8076", tempo: 0.5, bounce: 0.3 }, "Seguí un cardumen. No era un cardumen. Era plástico, brillando igual.", "Me sacaron un zuncho del cuello. Se me quedó la costumbre de no tragar."),
  guest("Seba", "Vino a botar un sillón y se quedó", { species: "rabbit", fur: "#d8b48a", light: "#fff4e0", mark: "#a5784c", eyes: "wide", brows: -1, outfit: "sweater", cloth: "#5f7fa8", trim: "#f2e4c0", gear: ["glasses"] }, "Vine a dejar un sillón. Vi la torre. Me llevé el sillón de vuelta y volví sin él, a ayudar.", "Pensaba que «botar» era un lugar que quedaba lejos. Queda aquí."),
];
/** Lo que gritan desde arriba de la torre. */
export const RAT_NAMES = ["Roquefeo", "Gruyera", "Don Moho", "La Chipi"] as const;
export const RAT_FINDS = [
  { cheese: "queso con pelo", say: "¡Le salió pelo! ¡Es queso de invierno!" },
  { cheese: "queso que se mueve", say: "¡Se mueve! ¡Está fresquísimo!" },
  { cheese: "queso con calcetín", say: "¡Viene envuelto! …Es un calcetín. ¡Mejor!" },
  { cheese: "queso verde fosforescente", say: "¡Con luz propia! ¡Sirve para leer!" },
  { cheese: "queso del 98", say: "¡Cosecha del noventa y ocho! ¡Huele a historia!" },
  { cheese: "queso con antena", say: "¡Agarra la radio! ¡Suena una cumbia!" },
] as const;
