/**
 * El comienzo de la aventura: tutorial, primera reunión en la Estación 19, el
 * Edificio X, el Centro y el Forestal. Se guarda en qué capítulo se va y el mapa
 * señala siempre el paso siguiente. Qué se abre en cada paso lo dicen las misiones
 * (`rules/quests.ts`).
 */
import { forgetActs } from "./acts";

export type Chapter = "nuevo" | "edificio" | "vuelta" | "barrio" | "forestal" | "libre";
const KEY = "patitas-historia:v1", ORDER: readonly Chapter[] = ["nuevo", "edificio", "vuelta", "barrio", "forestal", "libre"];
export const CHAPTERS = ORDER;
let now: Chapter | null = null;
export function chapter(): Chapter {
  if (now) return now;
  try { const saved = localStorage.getItem(KEY) as Chapter | null; now = saved && ORDER.includes(saved) ? saved : "nuevo"; } catch { now = "nuevo"; }
  return now;
}
/** Solo avanza: repetir la reunión no borra lo hecho. */
export function reach(next: Chapter) {
  if (ORDER.indexOf(next) <= ORDER.indexOf(chapter())) return;
  now = next;
  try { localStorage.setItem(KEY, next); } catch { /* sin guardado, la historia sigue en memoria */ }
}
/** Pruebas: la historia vuelve a empezar. */
export function rewind() { now = "nuevo"; forgetActs(); try { localStorage.removeItem(KEY); localStorage.removeItem("raton-bombero:zones:v1"); } catch { /* sin almacenamiento */ } }
/** Pruebas: salta a un capítulo, también hacia atrás. */
export function jumpTo(next: Chapter) { now = next; forgetActs(); try { localStorage.setItem(KEY, next); } catch { /* sin almacenamiento */ } }
export const resetStory = () => { now = null; };

export const CAPTAIN = "Capitana Raulí", STATION = "bomberos19";
export interface Beat { text: string; options: ReadonlyArray<{ id: string; label: string }> }
/** Primera mañana, en la sala de conferencias. */
export const BRIEFING: Beat = {
  text: [
    "Buenos días. Tomen asiento. Ese asiento no, que cruje. …Ese también cruje. Da igual.",
    "Hoy todas las sillas miran a la pizarra. Ayer miraban a la pared y nadie lo notó hasta la tercera lámina.",
    "Te presento al equipo: llega refuerzo nuevo a la compañía, con casco prestado y ganas propias. Así empezamos todos. Yo empecé apagando una tostadora. Ganó la tostadora.",
    "Somos una empresa de bomberos que recién parte. El ayuntamiento nos llamó porque los focos no paran, ni en la ciudad ni en los bosques.",
    "Todo empezó cuando llegó Nube Oscura. No sigue ninguna regulación: ni salidas, ni detectores, ni cortafuegos. Donde se instala, algo se calienta.",
    "Estas son tus zonas. Ciudad: el Centro, la Gasolinera, el Restaurante, el Centro de Datos, la Fundidora y el Laboratorio.",
    "Y naturaleza: el Forestal, la Playa, la Represa y la Reserva. Más el Basural, que nadie pone en la lista. Once lugares, muchos vecinos y un solo termo de café.",
    "Ahora estamos en el Centro, así que partimos por lo más cercano: el Edificio X.",
    "Es una instalación logística de Nube Oscura. Quieren vender un extintor nuevo que, según ellos, sirve para todo.",
    "Y cada día, a toda hora, se les incendia la oficina. La misma donde lo venden. No me río porque soy capitana.",
    "Recorre el edificio, apaga los focos y ayuda a salir a quien esté dentro. Mira siempre la letra del fuego antes de elegir extintor: la letra manda, el color despista. ¿Vamos?",
  ].join("\n"),
  options: [{ id: "story:tower", label: "¡Al Edificio X!" }, { id: "train:lesson", label: "¿Cómo mejoro?" }, { id: "story:look", label: "Primero miro la estación" }, { id: "story:again", label: "Repetir la reunión" }],
};
/** De vuelta en la plaza, después de la primera vuelta al edificio. */
export const DEBRIEF: Beat = {
  text: [
    "¡Ahí estás! De una pieza, con hollín en la nariz y caminando. Para ser la primera vez, es muchísimo.",
    "El Edificio X va a seguir dando trabajo: mientras Nube Oscura no lo arregle, volveremos. Nadie apaga treinta pisos en una mañana.",
    "El Metro está en mantención y los buses, en el taller. Alguien los lavó con sopa. No pregunté de qué.",
    "Mejor: así conoces el barrio a pie. Saluda, entra a los locales y echa una mano. Un bombero que nadie conoce llega tarde a todo.",
    "Yo estaré en la estación. Cuando el Centro te salude por tu nombre, ven a verme.",
  ].join("\n"),
  options: [{ id: "story:around", label: "¡A conocer el barrio!" }],
};
/** En la estación, con el acto 1 hecho: el encargo del Forestal. */
export const ORDERS: Beat = {
  text: [
    "Me llegaron tres saludos para ti y una queja. La queja era porque te fuiste muy pronto. Vas bien.",
    "El Metro volvió a andar. Por ahora para en un solo lugar: el Forestal. Parece a propósito, pero es presupuesto.",
    "Allá vas a capacitarte para incendios grandes. Con viento y calor, el bosque no espera a que uno aprenda.",
    "Conócelo bien: sus senderos, su agua y su gente. Y lleva abrigo. Lo digo como capitana, no como tía.",
  ].join("\n"),
  options: [{ id: "story:forest", label: "Ir al Forestal" }, { id: "story:stay", label: "Quedarme un rato en el Centro" }],
};
/** Al llegar al Forestal, por radio. */
export const ARRIVAL: Beat = {
  text: [
    "Capitana Raulí por la radio. ¿Me copias? Ya estás en el Forestal.",
    "Primero, camina: aprende dónde está el agua y por dónde se sale. En un incendio grande, el mapa va en la cabeza.",
    "En la casona te espera Anya. Te marqué la puerta con la flecha. Ella te presenta a Nickolai, y él te enseña la letra A.",
    "Tres cosas del bosque: viento a la espalda, siempre una ruta de escape y nunca en solitario.",
    "Cuando el bosque ya te conozca, el Metro parará en más estaciones. Sin apuro. Cambio y fuera.",
  ].join("\n"),
  options: [{ id: "story:train", label: "¡Entendido!" }],
};
