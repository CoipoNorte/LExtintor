import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import type { SiteFolk, SiteVisitor } from "./gasCast";

/** Gente del cajón del Puelche: quien siembra, quien mide el agua, quien cuida el viento y quien la quiere vender. */
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
export const NEVADA_LOOK = look({ species: "vizcacha", ...COATS.vizcacha, eyes: "lashes", brows: 1, outfit: "vest", cloth: "#2f7fa8", trim: "#fff6e4", head: "beanie", headColor: "#e8574a", gear: ["scarf", "satchel"] });
/** Uniforme de la empresa: gris, negro y ni una sonrisa. */
export const CLOUD_LOOK = look({ species: "owl", fur: "#7a7f8c", light: "#dfe1e8", mark: "#4c505c", ears: "up", eyes: "sly", brows: 1, outfit: "office", cloth: "#33363f", trim: "#a88be0", head: "cap", headColor: "#33363f", gear: ["tie", "clipboard"], tempo: 0.85 });

export const DAM_HOST: SiteFolk = { name: "Cuesta", job: "Chofer del bus del cajón", x: -10.4, z: 52.4, look: look({ species: "bear", fur: "#8f6a4c", light: "#f0dcc0", mark: "#664832", ears: "short", eyes: "happy", girth: 1.16, outfit: "office", cloth: "#5f8f5a", trim: "#fff6e4", head: "cap", headColor: "#3f6f4a", gear: ["scarf"] }), lines: [
  "Aquí el mar queda abajo y la cordillera, arriba. Si te pierdes, sigue el río: siempre baja hacia el mar.",
  "En subida, primera marcha. En bajada, también. Los frenos calientes huelen a susto.",
  "Subo gente con botellas llenas y las bajo vacías. Las botellas, digo. Ninguna se queda en el cerro.",
] };
export const DAM_FOLK: SiteFolk[] = [
  { name: "Flotador", job: "Acampa y arregla inflables", x: 27.4, z: -40.4, look: look({ species: "beaver", ...COATS.coipo, eyes: "happy", outfit: "stripes", cloth: "#f0803c", trim: "#fff8ea", head: "cap", headColor: "#ffd24a" }), lines: [
    "Tengo flamencos, donas y un tiburón que se cree delfín. Todos con parche. Yo también, en la rodilla.",
    "Un inflable no es un salvavidas. Es un amigo. El salvavidas es el chaleco.",
    "Vine por un fin de semana. Los inflables no preguntan qué día es.",
    "La gente bota lo que se pincha. Con un parche dura diez veranos más.",
  ] },
  { name: "Don Canelo", job: "Regante del cajón", x: -40.6, z: 21.4, look: look({ species: "goat", fur: "#d8c4a4", light: "#fff8ea", mark: "#a5835a", eyes: "sleepy", outfit: "sweater", cloth: "#b5503f", trim: "#f2d58a", head: "straw", headColor: "#d9b56a", gear: ["scarf"], tempo: 0.8 }), lines: [
    "Mi abuelo regaba con este río. Yo riego con lo que sobra. Mi nieta pregunta cuánto va a sobrar.",
    "Riego de noche y por goteo. A mediodía el sol se toma la mitad y no da ni las gracias.",
    "Dicen que el agua tiene dueño. Yo solo le he visto cauce.",
    "Pasto cortado alrededor de la casa, leña lejos del muro. Así esperamos el verano por aquí.",
  ] },
  { name: "Aspa", job: "Cuida el parque eólico", x: 33.4, z: 13.4, roams: true, look: look({ species: "fox", ...COATS.chilla, eyes: "happy", outfit: "jumpsuit", cloth: "#e8b23a", trim: "#fff6e4", head: "cap", headColor: "#fff8ea", gear: ["badge"], tempo: 1.15 }), lines: [
    "Cinco molinos y una sola regla: si el viento se enoja, se frenan solos. Más listos que varios que conozco.",
    "Aquí arriba se sube con arnés, casco y alguien mirando desde abajo. Siempre alguien mirando.",
    "El viento no pide permiso ni manda boletas. Por eso hay quien no lo quiere.",
    "Pintamos una aspa oscura en cada molino. Los cóndores la ven y dan la vuelta.",
  ] },
  { name: "Retoño", job: "Planta el prado nuevo", x: -27.6, z: 13.6, roams: true, look: look({ fur: "#e6c79a", light: "#fffaf0", mark: "#b98a56", marking: "socks", ears: "lop", eyes: "wide", height: 0.86, outfit: "overalls", cloth: "#6f9c4e", trim: "#fff1c9", head: "bandana", headColor: "#e8745a", gear: ["satchel"], tempo: 1.3, bounce: 1.3 }), lines: [
    "¡Ese quillay lo planté yo! Y ese. Y ese otro era una piedra, pero lo regué igual.",
    "Quillay, peumo, boldo y espino. Aguantan el verano sin que nadie les lleve agua en camión.",
    "Un árbol nuevo es un palito con ganas. Hay que creerle.",
    "Dejamos una faja sin pasto alrededor. Si viene un fuego, llega a la faja y se aburre.",
  ] },
  { name: "Nevada", job: "Mide la nieve y el agua", x: -14.6, z: -43.4, roams: true, look: NEVADA_LOOK, lines: [
    "La cordillera es un estanque: guarda el invierno en nieve y lo reparte en verano. Cada año guarda menos.",
    "Un río necesita quedarse con una parte de su agua. Se llama caudal ecológico. Los peces le dicen «casa».",
    "Anoto el nivel todos los días. Los números no gritan, pero se acuerdan de todo.",
    "Cerca de la compuerta no se nada ni se rema. El agua ahí parece quieta y no lo está.",
    "Si suena la sirena, sal del cauce y sube. El río crece más rápido de lo que corres.",
  ] },
  { name: "Tagüita", job: "Observa aves del lago", x: 31.6, z: -44.6, look: look({ species: "chinchilla", ...COATS.chinchilla, eyes: "round", height: 0.86, outfit: "stripes", cloth: "#4fb0a0", trim: "#fff8ea", head: "explorer", headColor: "#e3c078", gear: ["camera"], tempo: 1.2 }), lines: [
    "¡Shhh! Taguas. Tienen patas verdes. Verdes de verdad, no de pintura.",
    "Hoy conté once patos y un señor de corbata. El señor hizo más ruido.",
    "Cuando el agua baja de golpe, los nidos quedan en seco. Les avisé. No me contestaron el correo.",
  ] },
  { name: "Señor Cuota", job: "Nube Oscura, Aguas y Negocios", x: -1.4, z: -12.6, look: CLOUD_LOOK, lines: [
    "Nube Oscura administra este río. ¿El río? No firmó nada, no. Estamos en eso.",
    "El agua que sale turbia es responsabilidad de… mire, qué bonito el logo.",
    "Si falta agua abajo, tenemos agua embotellada. Con descuento para quienes se queden sin pozo.",
    "¿Caudal qué? ¿Ecológico? Esa palabra no aparece en mi planilla.",
    "Medimos el cerro de allá. Y el bosque de más allá. Por si algún día… no, por nada.",
  ] },
];
const guest = (name: string, job: string, part: Partial<RabbitLook>, ...lines: string[]): SiteVisitor => ({ name, job, look: look(part), lines });
export const DAM_VISITORS: SiteVisitor[] = [
  guest("Piolet", "Sube cerros los domingos", { species: "goat", fur: "#efe4d2", light: "#ffffff", mark: "#b79c84", eyes: "happy", outfit: "vest", cloth: "#e8574a", trim: "#fff1c9", head: "beanie", headColor: "#2f7fa8", gear: ["satchel"] }, "Le avisé a mi hermana por dónde subo y a qué hora vuelvo. Eso pesa cero gramos.", "Cocinilla sobre piedra pelada, nunca sobre pasto. Y hoy, con este viento, sándwich."),
  guest("Remolino", "Rema los fines de semana", { species: "beaver", ...COATS.coipo, eyes: "wide", outfit: "stripes", cloth: "#f2b53a", trim: "#fff8ea", head: "none" }, "Chaleco abrochado antes de tocar el agua. El lago es frío aunque sea enero.", "Remar río arriba enseña paciencia. O brazos."),
  guest("Doña Loica", "Vende miel de quillay", { species: "sheep", fur: "#f6eadc", light: "#fffdf8", mark: "#c9a890", eyes: "lashes", girth: 1.14, outfit: "apron", cloth: "#c9422a", trim: "#fff8ea", head: "bandana", headColor: "#fff1c9", gear: ["mug"] }, "Mis abejas trabajan en ese prado. Sin quillay no hay miel, y sin agua no hay quillay.", "El ahumador se apaga con agua y se guarda en lata. Lo aprendí con un susto chico."),
  guest("Paso Corto", "Camina despacio a propósito", { species: "mouse", fur: "#c4a688", light: "#fbf0de", mark: "#8a6a4c", ears: "mouse", eyes: "sleepy", height: 0.94, outfit: "tropic", cloth: "#5f8f9c", trim: "#fff1c9", head: "explorer", headColor: "#e3c078" }, "Voy por el sendero marcado. El atajo es una cicatriz en el cerro.", "Desde aquí se ve el mar. Y si no se ve, se huele."),
  guest("Granizo", "Fotografía nubes", { species: "cat", ...COATS.andino, eyes: "sly", outfit: "jumpsuit", cloth: "#5f6f9c", trim: "#fff6e4", head: "none", gear: ["camera"] }, "Nube blanca, buena foto. Nube oscura, buena denuncia.", "Trueno en la montaña: se baja. La foto se repite, uno no."),
];
export const DAM_HABITS = {
  "Cuesta": [["count", "Frenos, luces, extintor. Todo sí."], ["dust"], ["lookout", "Viento del este. Puelche."]],
  "Don Canelo": [["lookout", "Bajó el nivel. Otra vez."], ["think", "¿Y si riego un surco sí y otro no?"], ["sing", "♪ Agüita del cerro, baja… ♪"], ["nap", "Zzz… poroto… Zzz."]],
  "Aspa": [["lookout", "Doce metros por segundo. Contentos los cinco."], ["write", "Molino tres: gira. Yo también."], ["stretch"]],
  "Retoño": [["dust", "Hoyo listo. ¡El siguiente!"], ["hop", "¡Brotó! ¡Brotó!"], ["count", "Ocho, nueve… ese es Aspa."]],
  "Nevada": [["write", "Nivel: dos dedos menos."], ["lookout", "Queda nieve en la cumbre sur. Poca."], ["think"]],
  "Tagüita": [["wave"], ["count", "Once patos. Doce. Ese es una boya."], ["listen", "Shhh. Un huala."]],
  "Señor Cuota": [["write", "Un río… tasado en… mucho."], ["lookout", "Desde aquí se ve todo lo que falta por comprar."], ["dust", "Tierra. Qué cosa más poco rentable."]],
} as const;
export const DAM_HAUNTS = { "Aspa": ["turbine", "lookout"], "Retoño": ["greenhouse", "compost", "hive"], "Nevada": ["fishing", "rowboat", "panel"] };
export const DAM_FRIENDS: Array<[string, string, string, string]> = [["Retoño", "Don Canelo", "¿Cuánto tarda en crecer un quillay?", "Más que yo en contarlo. Riega y conversa."], ["Aspa", "Retoño", "¿Quieres ver el molino por dentro?", "¡SÍ! ¿Hay ascensor?"]];
