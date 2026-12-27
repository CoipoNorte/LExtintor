import { BASE_LOOK, COATS, type RabbitLook } from "../rabbitCast";
import { CLOUD_LOOK } from "./damCast";
import type { SiteFolk, SiteVisitor } from "./gasCast";

/** Gente de la Reserva: quien la cuida, quien la escucha y quien la visita con más o menos cabeza. */
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
export const PEHUEN_LOOK = look({ species: "mara", ...COATS.mara, eyes: "stern", brows: 1, height: 1.06, outfit: "vest", cloth: "#4f6f3a", trim: "#f2d58a", head: "explorer", headColor: "#8a6a3c", gear: ["badge", "satchel"] });
export const RESERVE_HOST: SiteFolk = { name: "Don Azulino", job: "Chofer del bus azul", x: 5.6, z: 56, look: look({ species: "bear", fur: "#7a6656", light: "#e8d8c0", mark: "#54443a", ears: "short", eyes: "happy", girth: 1.18, outfit: "office", cloth: "#2f6fb0", trim: "#fff6e4", head: "cap", headColor: "#2f6fb0", gear: ["tie"], tempo: 0.8 }), lines: [
  "El bus es azul para que lo encuentres. Entre tanto verde, un bus verde se me perdió dos semanas.",
  "Fósforos y colillas viajan conmigo de vuelta. Tengo un frasco. Está lleno. No de orgullo.",
  "Hay araucarias aquí que ya estaban cuando nadie había inventado el bus. Les toco la bocina bajito.",
  "Si ves humo, bajas al paradero. Yo no me voy sin contar cabezas.",
] };
export const RESERVE_FOLK: SiteFolk[] = [
  { name: "Pehuén", job: "Guardaparque", x: -3.6, z: 49.4, look: PEHUEN_LOOK, lines: [
    "Ese árbol tiene mil años. Yo tengo un silbato. Entre los dos cuidamos esto.",
    "La araucaria aguanta un fuego de vez en cuando: tiene corteza gruesa. Lo que no aguanta es uno cada verano.",
    "Sendero marcado, fuego jamás y la basura, a la mochila. Son tres cosas. Hay gente que olvida las tres.",
    "Nueve focos a la vez y no hay brigada que alcance. Por eso se apaga el primero.",
    "Pehuén es el nombre antiguo del árbol. Me lo pusieron porque era alto. Después dejé de crecer.",
  ] },
  { name: "Abuela Piñón", job: "Junta piñones con permiso", x: -28, z: 20.4, look: look({ species: "sheep", fur: "#efe2cf", light: "#fffaf0", mark: "#b89c7c", eyes: "happy", girth: 1.14, outfit: "dress", cloth: "#7a3c4a", trim: "#f2d58a", head: "bandana", headColor: "#c9573f", gear: ["satchel"], tempo: 0.7 }), lines: [
    "El piñón cae solo. Quien sacude la rama no tiene hambre: tiene apuro.",
    "Se junta un poco y se deja mucho: para la cachaña, para el ratón y para el árbol que viene.",
    "Los pehuenches han cuidado estos bosques por generaciones. Cuando cuentan cómo, uno se sienta y escucha.",
    "Tostado, cocido o en harina. Crudo no, que después no me digas que no te dije.",
    "Un piñón tarda dos años en estar listo. Mi pan, veinte minutos. Cada uno con su dignidad.",
  ] },
  { name: "Humedal", job: "Vigía de humos", x: 33.6, z: -9.4, roams: true, look: look({ species: "owl", ...COATS.lechuza, eyes: "wide", outfit: "turnout", cloth: "#d99a24", trim: "#fff6e4", head: "cap", headColor: "#d9402f", gear: ["badge"], tempo: 1.15 }), lines: [
    "Humo blanco, quizá vapor. Humo gris, al teléfono. Humo negro, ya voy corriendo.",
    "Si ves humo en el cerro, el 130 es CONAF. Di dónde estás, qué ves y hacia dónde sopla.",
    "Con treinta grados, treinta por ciento de humedad y treinta kilómetros de viento, ni una chispa. Regla del treinta.",
    "Una vez di la alarma por una nube. La nube se disculpó.",
  ] },
  { name: "Chucao", job: "Escucha pájaros", x: -34.4, z: -21.6, roams: true, look: look({ species: "monito", ...COATS.monito, eyes: "round", height: 0.88, outfit: "sweater", cloth: "#a8542f", trim: "#f2e2c4", head: "leaf", headColor: "#5f8a45", gear: ["scarf"], tempo: 0.9 }), lines: [
    "Shhh. Si el chucao canta a tu derecha, buen viaje. A tu izquierda, también, pero llévate paraguas.",
    "El monito del monte es tan antiguo que conoció a los dinosaurios. O eso dice en las fiestas.",
    "Hay un carpintero negro en ese tronco. Trabaja sin planos y sin factura.",
    "El bosque quemado suena a nada. Lo oí una vez. Por eso estoy aquí.",
  ] },
  { name: "Brizna", job: "Voluntaria del Forestal", x: 12.4, z: 24.6, roams: true, look: look({ fur: "#dfe6c8", light: "#ffffff", mark: "#8aa65a", marking: "socks", ears: "lop", eyes: "lashes", outfit: "overalls", cloth: "#5f8a45", trim: "#ffe9a8", head: "straw", headColor: "#e3c078", gear: ["satchel"], tempo: 1.2 }), lines: [
    "Vengo los sábados. Y los domingos. Y hoy, que no sé qué día es.",
    "Una araucaria crece unos centímetros al año. Planto para la nieta de tu nieta.",
    "Junté cuarenta colillas en un kilómetro. Una sola basta. Me sobraban treinta y nueve.",
    "Lo que más me gusta es la tierra después de regar. Huele a que todavía hay tiempo.",
  ] },
  { name: "Señor Tasación", job: "Nube Oscura, Terrenos", x: 41, z: 18.4, look: { ...CLOUD_LOOK, species: "fox", fur: "#8f8a94", light: "#ece8f0" }, lines: [
    "¿Mil años? Entonces ya está amortizado.",
    "Yo no traje esa bencina. Esa bencina me trajo a mí.",
    "Un terreno quemado es muchísimo más barato. Lo digo como dato. Curioso. Al aire.",
    "Me picó una hormiga. Voy a presentar un reclamo a la hormiga.",
  ] },
];
const guest = (name: string, job: string, part: Partial<RabbitLook>, ...lines: string[]): SiteVisitor => ({ name, job, look: look(part), lines });
export const RESERVE_VISITORS: SiteVisitor[] = [
  guest("Carpa", "Acampa sin dejar huella", { species: "beaver", ...COATS.coipo, eyes: "happy", outfit: "vest", cloth: "#c9573f", trim: "#fff1c9", head: "beanie", headColor: "#3f8f86", gear: ["satchel"] }, "Traje cocinilla, no fogata. Y dos bolsas: una para mi basura y otra para la del prójimo.", "Dormí junto a un árbol de mil años. Roncó menos que mi hermano."),
  guest("Selfina", "Vino por la foto", { species: "cat", fur: "#f0c8a8", light: "#fff6ea", mark: "#c98a5a", eyes: "lashes", outfit: "tropic", cloth: "#e8709a", trim: "#fff6e4", head: "flower", headColor: "#f2c14e", gear: ["camera", "shades"] }, "¿Esa botella? Es… decoración. Bueno, ya, la recojo.", "Me salí del sendero por la foto y pisé un arbolito. No voy a subir esa foto."),
  guest("Humito", "Promete que lo está dejando", { species: "goat", fur: "#c9bda8", light: "#f6f0e2", mark: "#8a7c66", eyes: "sleepy", outfit: "shirt", cloth: "#7f8fa0", trim: "#ffffff", gear: ["shades"] }, "La apagué. Creo. ¿Tú dirías que eso es humo?", "Pehuén me regaló una latita para las colillas. Me la regaló mirándome fijo."),
  guest("Contrato", "Empleado de Nube Oscura", { ...CLOUD_LOOK, species: "mouse", fur: "#a49cae", ears: "mouse", eyes: "wide", brows: -1 }, "Este bidón es… agua. Agua inflamable.", "Me dijeron «limpia el terreno». Yo traje una escoba. Se rieron.", "Si alguien me mojara la mercadería, tendría que volver a casa temprano. Qué pena más grande."),
  guest("Raicita", "Vino con el curso", { species: "mouse", fur: "#d8b48a", light: "#fff4e0", mark: "#a5784c", ears: "mouse", eyes: "wide", height: 0.82, outfit: "stripes", cloth: "#4f86b8", trim: "#ffe08a", head: "cap", headColor: "#e8536a", gear: ["satchel"] }, "¡Lo abracé y no alcancé ni la mitad! Necesito seis amigos más.", "La profe dijo que hiciéramos silencio. Aguanté nueve segundos. Récord."),
];
export const RESERVE_HABITS = {
  "Don Azulino": [["count", "Suben veinte, bajan veinte. Así me gusta."], ["dust", "Azul, limpio y a la hora."], ["yawn"]],
  "Pehuén": [["lookout", "Sin humo. Sigan así."], ["write", "Colillas de hoy: tres. Demasiadas."], ["salute"]],
  "Abuela Piñón": [["count", "Uno para mí, tres para el bosque."], ["sniff", "Va a llover. Me lo dijo la rodilla."], ["sing", "♪ Duerme, piñoncito… ♪"]],
  "Humedal": [["lookout", "Norte, limpio. Este, limpio."], ["listen"], ["salute"]],
  "Chucao": [["listen", "Shhh. Ese es nuevo."], ["shy"], ["write", "Canto número catorce: precioso."]],
  "Brizna": [["dust", "Tierra bajo las uñas: buen día."], ["hop", "¡Brotó una!"], ["stretch"]],
  "Señor Tasación": [["write", "Árbol: viejo. Vista: cara."], ["scratch", "¡Otra hormiga!"], ["lookout"]],
} as const;
export const RESERVE_HAUNTS = { "Humedal": ["guardtower", "lookout"], "Chucao": ["birdhouse", "log"], "Brizna": ["compost", "well"] };
export const RESERVE_FRIENDS: Array<[string, string, string, string]> = [["Brizna", "Abuela Piñón", "¿Cuántos piñones planto hoy?", "Los que alcances a regar mañana."], ["Chucao", "Humedal", "Bajito, por favor.", "¡PERDÓN! Perdón."], ["Humedal", "Chucao", "¿Qué canta ahora?", "Que te calles. Con mucho cariño."]];
