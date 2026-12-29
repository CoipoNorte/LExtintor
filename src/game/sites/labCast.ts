import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import type { SiteFolk, SiteVisitor } from "./gasCast";

/** La gente del Laboratorio Nube Oscura. Casi todos son conejos: aquí se prueba primero, y luego se discute. */
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
const coat = (part: Partial<RabbitLook>): RabbitLook => look({ outfit: "coat", cloth: "#ffffff", trim: "#6a55b8", gear: ["glasses", "badge"], ...part });
export const NEBULA_LOOK = coat({ fur: "#cfc6e6", light: "#fbf8ff", mark: "#8f7bd4", marking: "blaze", ears: "long", eyes: "lashes", head: "bow", headColor: "#6a55b8" });
export const LAB_HOST: SiteFolk = { name: "Bigotes", job: "Portería del laboratorio", x: 2.8, z: -4.4, look: look({ fur: "#e9c79a", light: "#fff4e0", mark: "#b98a52", marking: "patch", ears: "half", eyes: "happy", girth: 1.12, outfit: "vest", cloth: "#6a55b8", trim: "#ffe9a8", head: "cap", headColor: "#6a55b8", gear: ["clipboard", "badge"] }), lines: [
  "Credencial, lentes y pelo recogido. Las orejas también cuentan como pelo.",
  "Aquí trabajan cuarenta conejos. Ayer eran treinta y ocho. No me mires así, es primavera.",
  "Si suena la alarma, todos a la madriguera grande. Está a barlovento: el humo no llega.",
  "Nube Oscura quería probar un spray «casi seguro». Los conejos votaron. Ganó «casi no».",
  "Lo que entra se anota y lo que sale, también. Lo que explota se anota dos veces.",
] };

export const LAB_FOLK: SiteFolk[] = [
  { name: "Nana Trébola", job: "La más antigua de la madriguera", x: -6.8, z: 38, look: look({ fur: "#d8d2c8", light: "#ffffff", mark: "#a79c8c", marking: "socks", ears: "lop", eyes: "sleepy", girth: 1.14, height: 0.92, outfit: "dress", cloth: "#7a9c3f", trim: "#fff1c9", head: "bandana", headColor: "#e0708a", gear: ["glasses", "mug"], tempo: 0.7 }), lines: [
    "Antes, aquí nos ponían números. Yo era la cuarenta y uno. Ahora tengo nombre, sindicato y jardín.",
    "Una madriguera decente tiene tres salidas. Una casa, por lo menos dos. Los humanos construyen con una y se sorprenden.",
    "Con humo se va agachado. Nosotros llevamos ventaja: vivimos agachados.",
    "Dieciséis nietos, doscientos bisnietos. Los cuento cada noche. Me duermo en el treinta.",
    "Alrededor de la casa, diez pasos de tierra limpia. El fuego llega, mira, y se aburre.",
  ] },
  { name: "Brinco", job: "Mensajero del laboratorio", x: 6.8, z: 32.4, roams: true, look: look({ fur: "#c98a52", light: "#fff0d8", mark: "#8a5a30", marking: "spots", ears: "up", eyes: "wide", girth: 0.92, height: 0.94, outfit: "stripes", cloth: "#e8745a", trim: "#fff6e4", head: "headphones", headColor: "#f2c14e", gear: ["satchel"], tempo: 1.5, bounce: 1.5 }), lines: [
    "¡Paquete! ¡Firma! ¡Gracias! ¡Paquete! …Perdón, estoy entrenando.",
    "Corro por fuera y camino por dentro. En un laboratorio, correr es un experimento.",
    "Llevé un frasco sin etiqueta. Nunca más. Todavía brilla la cola.",
    "Mi récord hasta el río son cuarenta segundos. Con chubasco, sesenta. Con barro, no se habla de eso.",
  ] },
  { name: "Doctora Eco", job: "Restauración de bosques", x: -14.6, z: -22.4, roams: true, look: coat({ fur: "#8a6a4c", light: "#f2dfc4", mark: "#5c442e", ears: "half", eyes: "round", trim: "#5f9a4c", head: "straw", headColor: "#e3c078", gear: ["satchel", "badge"] }), lines: [
    "Este cerro ardió por una prueba «controlada». Llevamos cuatro mil árboles plantados. Faltan los que quieras.",
    "Primero los que aguantan sol, después los que piden sombra. Un bosque se planta por turnos, como en la cocina.",
    "Quillay, maitén, peumo. Hojas con agua dentro: al fuego le cuestan.",
    "Se planta en invierno, se cuida en verano y se presume en diez años.",
    "Una semilla no parece gran cosa. Tú tampoco, antes del desayuno.",
  ] },
  { name: "Pompón", job: "Huertas y compost", x: 23.6, z: 35.6, look: look({ fur: "#fbf6ec", light: "#ffffff", mark: "#e0b8c0", marking: "patch", ears: "lop", eyes: "lashes", girth: 1.1, outfit: "overalls", cloth: "#5fa3cf", trim: "#fff1c9", head: "flower", headColor: "#f2a3b5", gear: [] }), lines: [
    "Las zanahorias son para compartir. Las lechugas son mías. Es un sistema justo.",
    "El compost se riega y se da vuelta: apilado y seco se calienta por dentro. A mí me pasa igual los lunes.",
    "Con las sobras del comedor alimentamos la huerta, y con la huerta, el comedor. Es un truco viejísimo.",
    "Las abejas trabajan gratis. Lo mínimo es no fumigarles la oficina.",
  ] },
  { name: "Zarza", job: "Guardiana del estero", x: 40.6, z: 3.2, roams: true, look: look({ species: "fox", ...COATS.chilla, eyes: "stern", brows: 1, outfit: "coat", cloth: "#2f7f6a", trim: "#f2e2b0", head: "explorer", headColor: "#8a6a4c", gear: ["satchel", "scarf"] }), lines: [
    "Una zorra entre cuarenta conejos. Sí, hubo una reunión. Sí, traje queque.",
    "Antes el agua bajaba morada los martes. Los martes tocaba «limpieza». Limpieza de ellos, claro.",
    "Un desagüe no es un tacho. Lo que echas en el lavaplatos lo bebe alguien más abajo.",
    "Donde hay coipos nadando, el agua está bien. Son mejores que cualquier aparato.",
    "La orilla con plantas filtra sola. La orilla con cemento solo sirve para resbalarse.",
  ] },
];

const guest = (name: string, job: string, part: Partial<RabbitLook>, ...lines: string[]): SiteVisitor => ({ name, job, look: look(part), lines });
export const LAB_VISITORS: SiteVisitor[] = [
  guest("Algodón", "Practicante", { fur: "#ffffff", light: "#ffffff", mark: "#d8d2c8", ears: "up", eyes: "wide", height: 0.92, outfit: "coat", cloth: "#ffffff", trim: "#5fa3cf", gear: ["clipboard"] }, "Mi primer día. Ya sé dónde está la ducha de emergencia. No pregunte por qué.", "Los guantes se cambian. No se lavan, no se soplan y no se prestan."),
  guest("Orejón", "Técnico de sonido", { fur: "#6b5a4c", light: "#e8d8c0", mark: "#43372d", ears: "long", eyes: "sly", height: 1.06, outfit: "sweater", cloth: "#e0a23a", trim: "#fff6e4", head: "headphones", headColor: "#3a3b44" }, "Oí la alarma antes de que sonara. Son estas dos. No es mérito, es tamaño.", "Un detector de humo pita cada minuto cuando pide pila. No lo descuelgues: dásela."),
  guest("Saltarina", "Profesora de gimnasia", { fur: "#d9a27a", light: "#fff1de", mark: "#a56f4a", marking: "socks", ears: "half", eyes: "happy", outfit: "stripes", cloth: "#3fae8c", trim: "#ffffff", head: "bandana", headColor: "#f2c14e", tempo: 1.3, bounce: 1.3 }, "¡Dos saltos y una respiración! El simulacro empieza calentando.", "En una evacuación no se salta. Lo digo con dolor."),
  guest("Copito", "Meteorólogo", { fur: "#c4ccd8", light: "#f6f9fc", mark: "#8d9ab0", ears: "lop", eyes: "sleepy", outfit: "sweater", cloth: "#6f86b8", trim: "#ffffff", head: "beanie", headColor: "#6f86b8", gear: ["scarf"] }, "Treinta grados, treinta nudos de viento y menos de treinta de humedad: ese día no se enciende nada.", "Fabricamos una nube. Llovió dentro. Ahora tenemos paraguas de interior."),
  guest("Mechón", "Aseo y orden", { fur: "#a8794c", light: "#f0dcc0", mark: "#5a3c26", marking: "mask", ears: "short", eyes: "round", girth: 1.08, outfit: "overalls", cloth: "#6a55b8", trim: "#ffe9a8", head: "cap", headColor: "#e8745a" }, "Cloro con amoníaco: jamás. Cloro con vinagre: jamás. Cloro con agua: con ventana abierta.", "El tacho amarillo es para lo que pincha, el rojo para lo que quema y el verde para mi almuerzo. No los confundas."),
  guest("Chungo", "Inspector de aguas", { species: "otaria", ...COATS.otaria, eyes: "stern", outfit: "jumpsuit", cloth: "#2f86a8", trim: "#f2e2b0", head: "cap", headColor: "#2f86a8", gear: ["clipboard"] }, "Vengo cada mes. Antes me escondían el desagüe. Ahora me ofrecen té.", "Agua clara no siempre es agua limpia. Por eso se mide."),
];
export const LAB_HABITS = {
  "Nana Trébola": [["count", "Treinta y uno, treinta y dos… Zzz."], ["warm", "El sol de la tarde cura los lunes."], ["nap", "Zzz… tres salidas… Zzz."], ["laugh"]],
  "Brinco": [["hop", "¡Hop! Cuarenta segundos.", "¡Entrega especial!"], ["stretch", "Patas listas."], ["lookout", "¿Alguien pidió algo? ¿Nadie?"], ["wave"]],
  "Doctora Eco": [["write", "Peumo doce: hoja nueva."], ["sniff", "Tierra mojada. El mejor perfume."], ["listen", "Shhh. Está creciendo."], ["dust"]],
  "Pompón": [["count", "Lechuga uno, lechuga mía…"], ["sing", "♪ Crece, zanahoria… ♪"], ["taste", "Le falta un día. O me falta paciencia."]],
  "Zarza": [["lookout", "El agua baja clara. Bien."], ["sniff", "¿Jabón? No. Menta."], ["write", "Hoy: tres coipos y ningún problema."], ["listen"]],
  "Bigotes": [["count", "Cuarenta. Cuarenta y uno. ¡Felicidades!"], ["write", "Entrada: diez cajas de guantes."], ["nod"]],
} as const;
export const LAB_HAUNTS = { "Brinco": ["fountain", "burrow", "campmap"], "Doctora Eco": ["greenhouse", "fruittree", "birdhouse"], "Zarza": ["fishing", "reeds", "netpost"] };
export const LAB_FRIENDS: Array<[string, string, string, string]> = [["Brinco", "Zarza", "¿Me ganas hasta el puente?", "Soy un zorro. ¿Seguro que quieres saberlo?"], ["Doctora Eco", "Zarza", "¿Cómo amaneció el estero?", "Claro. ¿Y el bosque?"]];
