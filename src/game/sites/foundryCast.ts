import { FELIPE, FUTURE_CAST } from "../actors/futureCast";
import { BASE_LOOK, type RabbitLook } from "../actors/rabbitCast";
import type { SiteFolk, SiteVisitor } from "./gasCast";

const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });

/** Quienes aguantan el calor, y el turno, en la Fundidora. */
export const FOUNDRY_FOLK: SiteFolk[] = [
  { name: "Felipe", job: "Supervisor", x: 5.2, z: 6.4, look: FELIPE.look, lines: [
    "El metal fundido no lee carteles. Tú sí. Aprovecha la ventaja.",
    "Luz verde, cruzas. Ámbar, sales. Roja, miras. No hay cuarto color.",
    "Me preguntan si soy serio. Llevo doscientos doce días sin accidentes. Me río por dentro.",
    "Presenté un informe sobre los bidones que salen de noche hacia el río. Me felicitaron por la letra.",
    "Polvo D en capa suave. Como azúcar en un bizcocho que quiere matarte.",
    "Evilla propuso quitar las caretas para ahorrar. Propuse que vinieran ellos a trabajar sin ellas. Sigo esperando.",
  ] },
  { name: "Fragua", job: "Maestro de forja", x: -12.8, z: 9.6, look: FUTURE_CAST.find((c) => c.id === "komodo-fundidora")!.look, lines: [
    "El hierro avisa: rojo, pide paciencia; naranja, pide martillo; blanco, pide perdón.",
    "Martillar en frío no da forma. Da grietas. Y vergüenza.",
    "A mí el calor no me molesta. Que me quiten el casco, sí.",
    "El agua templa el hierro sólido. Al fundido no se le acerca ni una gota: salta.",
    "Forjo herramientas para bomberos. Las que hace Evilla se doblan mirando un clavo.",
  ] },
  { name: "Limadura", job: "Almacenera de metales", x: -14.6, z: -13.8, look: look({ species: "mouse", fur: "#b9b3ad", light: "#f1ece6", mark: "#8a827a", ears: "mouse", eyes: "round", girth: 0.94, height: 0.9, outfit: "vest", cloth: "#e07a2f", trim: "#ffe9b0", head: "cap", headColor: "#4a5566", gear: ["badge"], tempo: 1.3 }), lines: [
    "Magnesio, aluminio, titanio: en lingote, unos santos. En viruta, unos petardos.",
    "Aquí no entra agua. Ni en botella. Ni para las plantas. Por eso no hay plantas.",
    "¿Ves polvo gris? No soples. En serio. No soples.",
    "Me faltan cuarenta bidones de residuos en el inventario. Salieron llenos y volvieron oliendo a río.",
  ] },
  { name: "Hebilla", job: "Encargada del vestuario", x: 14.6, z: 10.4, look: look({ species: "goat", fur: "#e7dccb", light: "#fffaf0", mark: "#a98a68", marking: "blaze", eyes: "lashes", girth: 1.06, height: 0.98, outfit: "apron", cloth: "#7a5638", trim: "#f0c419", gear: ["glasses"], tempo: 0.95 }), lines: [
    "De aquí no sale nadie sin las cinco cosas: casco, careta, guantes, delantal y botas.",
    "Con el equipo puesto, una salpicadura es un susto. Sin él, es una historia larga.",
    "Nada de tela sintética: se derrite encima. Algodón o cuero, cariño.",
    "Evilla quería cobrar el equipo a la plantilla. Perdí esa carta. Las doce veces.",
  ] },
];

/** Quienes vienen a recoger, a aprender o a entrar en calor. */
export const FOUNDRY_VISITORS: SiteVisitor[] = [
  { name: "Aldaba", job: "cerrajera", look: look({ species: "fox", fur: "#c9683a", light: "#fff1e0", mark: "#4a2f2a", ears: "fox", eyes: "sly", outfit: "coat", cloth: "#4a5566", trim: "#d9c08a", gear: ["satchel"], tempo: 1 }), lines: ["Vengo por una llave que abre todas las puertas. Me la hacen con forma de tarta.", "Una puerta de emergencia no lleva cerradura. Lo digo yo, que vivo de ellas."] },
  { name: "Aprendiz", job: "alumno de forja", look: look({ fur: "#d9b48a", mark: "#8a6242", marking: "patch", eyes: "wide", brows: -1, outfit: "jumpsuit", cloth: "#7a8f9a", trim: "#f2a03d", tempo: 1.4, bounce: 1.3 }), lines: ["Hoy he hecho un clavo. Me ha costado seis clavos.", "Fragua dice que escuche al hierro. De momento solo me chilla."] },
  { name: "Badajo", job: "campanero", look: look({ species: "bear", fur: "#7d5238", light: "#dfc09a", mark: "#5a3825", girth: 1.22, height: 1.08, outfit: "sweater", cloth: "#6a4a7a", trim: "#f0c419", tempo: 0.7 }), lines: ["Encargué una campana. ¿CÓMO DICES? Ah, sí. Una campana.", "Si suena tres veces seguidas, todo el mundo fuera. Eso sí lo oigo."] },
  { name: "Pala", job: "jardinera", look: look({ species: "sheep", fur: "#f2ede2", light: "#ffffff", mark: "#c9bda8", eyes: "round", outfit: "apron", cloth: "#5f9a5c", trim: "#fff6e4", head: "straw", headColor: "#e0c07a", tempo: 0.9 }), lines: ["Mi pala se dobló. Era de las de Evilla. Venía ya medio doblada, de regalo.", "Riego con agua del río. Hace un mes que las lechugas salen naranjas."] },
  { name: "Factura", job: "transportista", look: look({ species: "dog", fur: "#c08a55", light: "#ffe9cc", mark: "#7a5230", marking: "spots", eyes: "sleepy", outfit: "vest", cloth: "#3f6f9a", trim: "#ffe6b0", head: "cap", headColor: "#3f6f9a", tempo: 0.95 }), lines: ["Conduzco de noche, sin luces y sin preguntas. Hoy he empezado a tener preguntas.", "Me dijeron: «son aguas limpias». ¿Y por qué pesan tanto?"] },
  { name: "Inspección", job: "inspectora sin cita", look: look({ species: "cat", fur: "#4d4a52", light: "#e6e0e6", mark: "#2c2a30", marking: "mask", eyes: "stern", outfit: "office", cloth: "#7a2f3a", trim: "#f4e8d8", gear: ["glasses", "badge"], tempo: 1.05 }), lines: ["Llegué sin avisar y habían pintado hasta las macetas. Que son de plástico.", "Apunto lo que no me enseñan. Llevo dos libretas."] },
];
