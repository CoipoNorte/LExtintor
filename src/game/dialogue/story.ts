/**
 * El comienzo de la aventura: tutorial, primera reunión en la Estación 19, el
 * Edificio X, el Centro y el Forestal. Se guarda en qué capítulo se va y el mapa
 * señala siempre el paso siguiente; quien quiera irse por su cuenta, puede.
 */
import { forgetActs } from "./acts";

export type Chapter = "nuevo" | "edificio" | "vuelta" | "forestal" | "libre";
const KEY = "patitas-historia:v1", ORDER: readonly Chapter[] = ["nuevo", "edificio", "vuelta", "forestal", "libre"];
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
    "Te presento al equipo: llega refuerzo nuevo a la compañía, con casco prestado y ganas propias. Así empezamos todos.",
    "Somos una empresa de bomberos que recién parte. El ayuntamiento nos llamó porque los focos no paran, ni en la ciudad ni en los bosques.",
    "Todo empezó cuando llegó Nube Oscura. No sigue ninguna regulación: ni salidas, ni detectores, ni cortafuegos. Donde se instala, algo se calienta.",
    "Estas son tus zonas. Ciudad: el Centro, la Gasolinera, el Restaurante, el Centro de Datos, la Fundidora y el Laboratorio.",
    "Y naturaleza: el Forestal, la Playa, la Represa y la Reserva. Más el Basural, que nadie pone en la lista. Once lugares, muchos vecinos y un solo termo de café.",
    "Ahora estamos en el Centro, así que partimos por lo más cercano: el Edificio X.",
    "Es una instalación logística de Nube Oscura. Quieren vender un extintor nuevo que, según ellos, sirve para todo.",
    "Y cada día, a toda hora, se les incendia la oficina. La misma donde lo venden. No me río porque soy capitana.",
    "Recorre el edificio, apaga los focos y ayuda a salir a quien esté dentro. Mira siempre la letra del fuego antes de elegir extintor. Y pregúntame cómo se mejora: al principio cada foco cuesta. ¿Vamos?",
  ].join("\n"),
  options: [{ id: "story:tower", label: "¡Al Edificio X!" }, { id: "train:lesson", label: "¿Cómo mejoro?" }, { id: "story:look", label: "Primero miro la estación" }, { id: "story:again", label: "Repetir la reunión" }],
};
/** De vuelta en la plaza, después de la primera vuelta al edificio. */
export const DEBRIEF: Beat = {
  text: [
    "¡Ahí estás! De una pieza, con hollín en la nariz y caminando. Para ser la primera vez, es muchísimo.",
    "El Edificio X va a seguir dando trabajo: mientras Nube Oscura no lo arregle, volveremos. Nadie apaga treinta pisos en una mañana.",
    "Ahora toca conocer el resto, de a poco. A cada lugar se llega, se saluda y se echa una mano. Con eso ya te abren la puerta siempre.",
    "Y todas las zonas nos necesitan, todo el tiempo. Date una vuelta seguido, corrige riesgos y conversa. Prevenir también es turno.",
    "Cada zona enseña a usar su extintor, y cualquier bombero te entrena el control de focos y el aguante al calor. Mejora seguido: se nota.",
    "Te encomiendo la primera: el Forestal. El Metro ya te lleva. Conócelo bien, sus senderos, su agua y su gente.",
    "Allá vas a capacitarte para incendios forestales grandes. Con viento y calor, el bosque no espera a que uno aprenda.",
  ].join("\n"),
  options: [{ id: "story:forest", label: "Ir al Forestal" }, { id: "story:stay", label: "Quedarme un rato en el Centro" }],
};
/** Al llegar al Forestal, por radio. */
export const ARRIVAL: Beat = {
  text: [
    "Capitana Raulí por la radio. ¿Me copias? Ya estás en el Forestal.",
    "Primero, camina: aprende dónde está el agua y por dónde se sale. En un incendio grande, el mapa va en la cabeza.",
    "Después habla con quien dirige la práctica. Te marqué el lugar con la flecha. Practica las oleadas hasta que te salgan tranquilas.",
    "Tres cosas del bosque: viento a la espalda, siempre una ruta de escape y nunca en solitario.",
    "Desde hoy el Metro también para en la Fundidora, el Restaurante, el Centro de datos y la Gasolinera. Te esperan. Cambio y fuera.",
  ].join("\n"),
  options: [{ id: "story:train", label: "¡Entendido!" }],
};
