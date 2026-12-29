import { FUTURE_CAST } from "../actors/futureCast";
import { BASE_LOOK, type RabbitLook } from "../actors/rabbitCast";
import type { SiteFolk, SiteVisitor } from "./gasCast";

const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
const cast = (id: string) => FUTURE_CAST.find((c) => c.id === id)!.look;

/** Quienes trabajan en LomitosAlpaso Juan Chonguito. */
export const KITCHEN_FOLK: SiteFolk[] = [
  { name: "Bruno Osorio", job: "Chef", x: -1.2, z: -12.4, look: cast("oso-chef"), lines: [
    "Aceite ardiendo: apago el fuego, tapo y espero. Nada de agua. Nunca. Ni un vasito.",
    "La sartén avisa antes de prender: primero humea. Quien mira, llega a tiempo.",
    "No muevas una sartén encendida. Te la echas encima y además pierdes la cena.",
    "¿Ves el poste rojo? Corta el gas de toda la cocina. Es lo primero que se pulsa.",
    "Mi soufflé subió ayer. Lloré. No se lo cuentes a Tizón.",
    "Los de Nube Oscura quitaron la limpieza de la campana. «Es un gasto». La grasa opina distinto.",
  ] },
  { name: "Canela", job: "Cocinera", x: 4.6, z: -7.6, look: cast("gata-chef"), lines: [
    "Los mangos, siempre hacia dentro. Una cola despistada y tenemos un drama.",
    "La freidora se llena hasta la marca. Más arriba, rebosa. Más abajo, llora.",
    "El extintor K es el de la cocina: hace una espuma que sella el aceite y lo enfría.",
    "Nunca dejo una sartén sola. Ni un plato sin probar. Es control de calidad.",
    "Pedimos detectores nuevos. Risco Alto dijo que pitan muy fuerte. ¡Para eso están!",
    "Hoy hay lomito, papas y paciencia. De la última queda poca.",
  ] },
  { name: "Tizón", job: "Pinche de cocina", x: -12.4, z: -12.4, look: cast("gato-pinche"), lines: [
    "Trapos lejos del fogón. Lo aprendí con un trapo. Era mi favorito.",
    "Las tapas cuelgan junto a la puerta. Grandes, medianas y la que nadie encuentra.",
    "Soy negro de nacimiento, no de hollín. Me lo preguntan todos los días.",
    "Si se me prende la ropa: me paro, me tiro al suelo y ruedo. Lo ensayo cada viernes.",
    "Las cajas no van delante del extintor. Las he movido siete veces esta semana.",
  ] },
  { name: "Propina", job: "Mesera", x: -5, z: -0.6, look: look({ fur: "#efe0c8", mark: "#b07f50", marking: "patch", eyes: "lashes", outfit: "apron", cloth: "#c1452f", trim: "#fff6e4", tempo: 1.4, bounce: 1.2 }), lines: [
    "Mesa cuatro, dos lomitos. Mesa seis, un incendio. ¡No! Una sopa. Perdón.",
    "Dejo siempre libre el pasillo. Una bandeja también tiene que poder huir.",
    "Bruno toca la campana, yo vuelo. Sin correr: volar con platos es caminar rápido.",
    "Si suena la alarma, dejo la bandeja y guío a las mesas. El postre espera. Casi siempre.",
    "Los de Nube Oscura no dejan propina. Yo me llamo Propina. Es personal.",
  ] },
  { name: "Juan Chonguito", job: "Dueño del restaurante", x: 7.6, z: 7.8, look: look({ species: "beaver", fur: "#a87448", light: "#f0d6ae", mark: "#6b4527", eyes: "round", brows: 0, girth: 1.18, height: 0.98, outfit: "vest", cloth: "#7a2f2a", trim: "#f0cf7a", tempo: 1.2, bounce: 0.7 }), lines: [
    "¡Bienvenido a LomitosAlpaso! Treinta años sirviendo rico. Los últimos dos, sudando.",
    "Los de Nube Oscura cenan aquí cada jueves. Reunión larga, langosta doble y ni un peso.",
    "Quieren comprarme el local. Primero no me pagan y luego me ofrecen «ayuda». Qué detalle.",
    "Pusieron normas nuevas: tapar las salidas con mesas «para aprovechar». Yo las quito de noche.",
    "Antes la verdura venía de la granja del río. Desde que la Fundidora tira ahí sus aguas, ya no me fío.",
    "Si salimos de esta, el lomito gigante va por mi cuenta. Y tú eliges la salsa.",
  ] },
];

/** Quienes vienen a comer. */
export const KITCHEN_VISITORS: SiteVisitor[] = [
  { name: "Migaja", job: "crítica gastronómica", look: look({ species: "cat", fur: "#cfc6d6", light: "#fbf7ff", mark: "#8d7f9b", marking: "mask", eyes: "sly", outfit: "coat", cloth: "#54406e", trim: "#e6d7f2", gear: ["glasses"], tempo: 0.8 }), lines: ["Cuatro estrellas. La quinta, cuando deje de oler a humo.", "Este lomito merece un poema. Corto, que se enfría."] },
  { name: "Servilleta", job: "comensal prudente", look: look({ species: "sheep", fur: "#f6f1e8", light: "#fffaf2", mark: "#d1c5b0", eyes: "wide", outfit: "dress", cloth: "#5f97b0", trim: "#e2f1f6" }), lines: ["Siempre me siento viendo la salida. Y el postre. Las dos cosas.", "¿Esa sartén humea o es ambiente?"] },
  { name: "Bocado", job: "cliente fijo", look: look({ species: "dog", fur: "#b9824e", light: "#ffe9cb", mark: "#74492a", marking: "blaze", girth: 1.16, outfit: "shirt", cloth: "#d98a2e", trim: "#fff0c9", tempo: 0.9 }), lines: ["Vengo todos los días. Es por la salsa. Y por la silla, que ya me conoce.", "Don Juan anda triste. Le dejé el doble de propina."] },
  { name: "Mantel", job: "abuelo de domingo", look: look({ species: "goat", fur: "#d9d4cc", light: "#f8f5ef", mark: "#8f8a82", eyes: "sleepy", outfit: "sweater", cloth: "#6d7f4e", trim: "#e7e3c8", gear: ["glasses"], tempo: 0.65 }), lines: ["En mis tiempos, el fuego de aceite se tapaba con la tapa. Y sigue siendo así.", "Vine por la sopa. Me quedo por la sopa."] },
  { name: "Cubierto", job: "repartidor", look: look({ species: "fox", fur: "#dd7f45", light: "#fff0dd", mark: "#5b3526", ears: "fox", outfit: "vest", cloth: "#2f8f7a", trim: "#f2e8c8", head: "cap", headColor: "#2f8f7a", gear: ["satchel"], tempo: 1.5 }), lines: ["¿El pedido? Ya casi. Llevo «ya casi» veinte minutos.", "La moto la dejo lejos de las bombonas. Me regañaron una vez. Con una."] },
];
