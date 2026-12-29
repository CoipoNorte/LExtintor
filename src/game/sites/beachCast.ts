import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import type { SiteFolk, SiteVisitor } from "./gasCast";

/** La gente de Caleta Pilpilén: pesca, salvavidas, ciencia y mucha arena en los zapatos. */
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
export const MAREJADA_LOOK = look({ species: "otaria", fur: "#7d6a62", light: "#e8d8c4", mark: "#54463f", eyes: "lashes", brows: 1, outfit: "vest", cloth: "#e2574a", trim: "#fff8ea", head: "cap", headColor: "#e2574a", gear: ["badge"] });
export const BEACH_HOST: SiteFolk = { name: "Timonel", job: "Chofer del bus de la playa", x: 2.6, z: 12.4, look: look({ species: "dog", fur: "#d9b98a", light: "#fff4e0", mark: "#a5835a", marking: "patch", eyes: "happy", girth: 1.16, outfit: "office", cloth: "#4f8fb0", trim: "#fff6e4", head: "cap", headColor: "#33506a", gear: ["tie", "badge"] }), lines: [
  "Última parada: mar. Lo que traes, te lo llevas. La arena no cuenta, esa se va contigo quieras o no.",
  "Treinta y dos asientos, cinturón en todos y un extintor junto a la puerta. Lo reviso cada mes. La aguja, en verde.",
  "Un niño me preguntó si el mar tiene tapón. Llevo dos semanas pensándolo.",
  "Si un motor echa humo, se detiene, se baja todo el mundo y después se mira. En ese orden.",
] };
export const BEACH_FOLK: SiteFolk[] = [
  { name: "Don Cochayuyo", job: "Pescador más antiguo de la caleta", x: -30.6, z: -5.2, look: look({ species: "otaria", ...COATS.otaria, eyes: "sleepy", girth: 1.2, outfit: "sweater", cloth: "#2f5f86", trim: "#f2c14e", head: "beanie", headColor: "#e2574a", gear: ["scarf"] }), lines: [
    "El mar presta. Quien no devuelve, un día encuentra la red vacía.",
    "La merluza chica vuelve al agua. Le digo: «crece y hablamos».",
    "Una red perdida sigue pescando sola, años enteros, para nadie. Por eso las contamos al volver.",
    "Motor, estopa con aceite y sol: así ardió el bote de mi compadre. Ahora los trapos van en lata con tapa.",
    "¿Que si me gusta el cochayuyo? Me pusieron el nombre por eso. O al revés. Ya no me acuerdo.",
  ] },
  { name: "Marejada", job: "Salvavidas", x: -7.6, z: -6.4, look: MAREJADA_LOOK, lines: [
    "Verde, se puede. Amarilla, con cuidado. Roja, castillos de arena. No es discusión, es una bandera.",
    "Si la corriente te lleva, no pelees contra ella: nada de lado, hacia la orilla de al lado.",
    "Si el mar se recoge de golpe o tiembla fuerte, no se mira. Se sube al cerro. A pie y sin volver por nada.",
    "Bloqueador, sombra y agua. A mediodía hasta los cangrejos se meten a la cueva.",
    "Primera regla del rescate: no convertirse en la segunda persona por rescatar.",
  ] },
  { name: "Doctora Vasija", job: "Arqueóloga de la costa", x: 13.4, z: -4.2, roams: true, look: look({ species: "mouse", fur: "#c4a688", light: "#fbf0de", mark: "#8a6a4c", ears: "mouse", eyes: "round", height: 0.94, outfit: "vest", cloth: "#c98a4a", trim: "#fff1c9", head: "explorer", headColor: "#e3c078", gear: ["glasses", "satchel"] }), lines: [
    "Aquí cenaban mariscos hace siete mil años. Y dejaban las conchas en un montón. Qué ordenados.",
    "Lo que encuentras no te lo llevas: avisas. Sacado de su sitio, un objeto pierde la mitad de lo que sabía contar.",
    "Pincel, paciencia y libreta. El martillo es para los domingos y para los clavos.",
    "Los pueblos de la costa pescaban con anzuelos de concha. Los probé. Pescan. Y pinchan.",
  ] },
  { name: "Duna", job: "Cuidadora de las dunas", x: -31, z: 29.4, roams: true, look: look({ species: "fox", ...COATS.chilla, eyes: "happy", outfit: "overalls", cloth: "#7f9c5a", trim: "#fff1c9", head: "straw", headColor: "#e3c078", gear: ["satchel"] }), lines: [
    "Una duna parece un cerro de arena sin hacer nada. Está parando el mar. Trabaja más que yo.",
    "Las plantas de la duna son la malla que la sujeta. Una moto pasa en un segundo y ellas tardan diez años.",
    "En verano, el pasto seco de la duna prende con una chispa. Aquí no se hacen fogatas, ni chiquititas.",
    "El pilpilén pone los huevos en la arena, sin nido ni nada. Confía en que mires dónde pisas.",
  ] },
  { name: "Burbujín", job: "Explorador de pozas", x: 41.6, z: -1.6, roams: true, look: look({ fur: "#f3d8b0", light: "#fffaf0", mark: "#d9a56c", marking: "spots", ears: "lop", eyes: "wide", girth: 0.9, height: 0.84, outfit: "stripes", cloth: "#4fb0c9", trim: "#fff8ea", head: "bandana", headColor: "#f2b53a", gear: ["teeth"], tempo: 1.35, bounce: 1.3 }), lines: [
    "¡Encontré una estrella! Le conté cinco brazos. Me contó dos. Quedamos en siete.",
    "Se mira con los ojos. Con las manos, solo mojadas y poquito. Y la piedra se deja como estaba.",
    "El erizo no pincha: es que tú lo abrazas mal.",
    "¿Sabías que las pozas son como ciudades? Hay vecinos, casas y uno que siempre está enojado. El cangrejo.",
  ] },
  { name: "Tía Caracola", job: "Cocinería de la caleta", x: 9.6, z: 34.2, look: look({ species: "sheep", fur: "#f6eadc", light: "#fffdf8", mark: "#c9a890", eyes: "lashes", girth: 1.18, outfit: "apron", cloth: "#4fb0c9", trim: "#fff8ea", head: "bandana", headColor: "#e8745a", gear: ["mug"] }), lines: [
    "Hoy hay empanadas de alga. Mañana, también, pero con otro nombre.",
    "Sartén encendida, cocinera delante. Si suena el teléfono, que aprenda a esperar.",
    "El aceite prendido se tapa y se le corta el gas. Ni agua, ni carreras, ni gritos. Bueno, un gritito.",
    "Las sobras van al compost, y el compost a la huerta. Aquí hasta la cebolla da la vuelta al mundo.",
  ] },
];
const guest = (name: string, job: string, part: Partial<RabbitLook>, ...lines: string[]): SiteVisitor => ({ name, job, look: look(part), lines });
export const BEACH_VISITORS: SiteVisitor[] = [
  guest("Salmuera", "Buceadora", { species: "cat", ...COATS.andino, eyes: "sly", outfit: "jumpsuit", cloth: "#33506a", trim: "#f2c14e", head: "none", gear: ["scarf"] }, "Bajo el agua no hay señal de teléfono. Por eso bajo.", "Saqué una bolsa que llevaba más tiempo en el mar que yo."),
  guest("Flotador", "Aprende a nadar", { species: "beaver", ...COATS.coipo, eyes: "wide", height: 0.88, outfit: "stripes", cloth: "#f2b53a", trim: "#fff8ea", head: "none" }, "Llevo tres flotadores. Uno es por si los otros dos se cansan.", "Hoy metí las patas. ¡Las dos!"),
  guest("Doña Brisa", "Encumbra volantines", { species: "goat", fur: "#efe4d2", light: "#ffffff", mark: "#b79c84", eyes: "happy", outfit: "dress", cloth: "#a88be0", trim: "#fff1c9", head: "straw", headColor: "#f0d9a4", gear: ["shades"] }, "Lejos de los cables. El volantín se compra otra vez; una, no.", "Viento del sur: hoy vuelan hasta las servilletas. ¡Recójanlas!"),
  guest("Pelícano Paz", "Fotógrafo de olas", { species: "owl", fur: "#e4ddd2", light: "#ffffff", mark: "#a79c8c", ears: "up", eyes: "round", outfit: "tropic", cloth: "#4fb0c9", trim: "#fff1c9", gear: ["camera"] }, "La ola buena siempre es la siguiente. Llevo así desde marzo.", "Esa de ahí. No. Esa. Tampoco."),
  guest("Quitasol", "Vendedor de sombra", { species: "bear", fur: "#8a6a52", light: "#f0dcc0", mark: "#5c442e", ears: "short", eyes: "sleepy", girth: 1.2, outfit: "tropic", cloth: "#f08fae", trim: "#fff8ea", head: "straw", headColor: "#e3c078" }, "Sombra grande, sombra chica y sombra con vista al mar.", "Se entierra bien hondo. Un quitasol volador no es un pájaro."),
  guest("Murmullo", "Coleccionista de sonidos", { species: "chinchilla", ...COATS.chinchilla, eyes: "lashes", outfit: "sweater", cloth: "#f29a7a", trim: "#fff8ea", head: "headphones", headColor: "#4fb0c9", gear: ["satchel"] }, "Grabo olas. Ninguna repite. Ni una sola vez.", "Los caracoles se quedan en la playa: alguien los necesita de casa."),
];
export const BEACH_HABITS = {
  "Timonel": [["count", "Suben doce, bajan doce. Bien."], ["dust"], ["lookout", "Mar en calma. Tráfico, también."]],
  "Don Cochayuyo": [["lookout", "Viene viento. Lo dice la rodilla."], ["count", "Red uno, red dos… están todas."], ["nap", "Zzz… merluza… Zzz."], ["sing", "♪ Boga, boga, marinero… ♪"]],
  "Marejada": [["lookout", "Uno, dos, tres nadando. Tres saliendo."], ["stretch"], ["write", "Bandera verde. Agua: helada."]],
  "Doctora Vasija": [["dust", "Con cuidado. Siete mil años esperando y yo con prisa."], ["write", "Cuadrícula cuatro: conchas. Más conchas."], ["think"]],
  "Duna": [["sniff", "Huele a sal y a doca."], ["dust"], ["listen", "Shhh. Pilpilén a las tres."]],
  "Burbujín": [["hop", "¡Un cangrejo! ¡Dos! ¡El mismo!"], ["count", "Cinco brazos. O seis."], ["laugh"]],
  "Tía Caracola": [["taste", "Le falta mar. Digo, sal."], ["sing", "♪ Empanaditas calientes… ♪"], ["lookout", "¡A comer, que se enfría!"]],
} as const;
export const BEACH_HAUNTS = { "Doctora Vasija": ["digsite", "driftwood"], "Duna": ["driftwood", "reeds", "birdhouse"], "Burbujín": ["sandcastle", "rowboat", "lighthouse"] };
export const BEACH_FRIENDS: Array<[string, string, string, string]> = [["Burbujín", "Doctora Vasija", "¿Esta piedra es antigua?", "Todas lo son, querido. Esa, además, es bonita."], ["Duna", "Burbujín", "¿Por dónde caminaste?", "¡Por la pasarela! Casi todo el rato."]];
