import type { Keys } from "./coach";
import { chapter } from "../dialogue/story";

/**
 * «Primeros pasos»: un curso que se hace jugando. Cada paso pide UNA cosa, la
 * señala con la flecha y solo pasa al siguiente cuando se hizo de verdad. Lo
 * imposible en el mapa actual (no hay bus, nadie pide ayuda) espera o se salta.
 */
export type StepId = "walk" | "talk" | "enter" | "use" | "leave" | "map" | "bag" | "shop" | "home" | "task" | "agenda" | "photo" | "metro" | "bus";
export interface Step { id: StepId; title: string; /** Qué hacer, con los botones de quien juega. */ how: (k: Keys) => string; /** Se dice al lograrlo. */ done: string }
export const STEPS: readonly Step[] = [
  { id: "walk", title: "Camina", how: (k) => `Da un paseo corto con ${k.move}.`, done: "¡Eso es! Ya sabes andar." },
  { id: "talk", title: "Habla con alguien", how: (k) => `Sigue la flecha hasta un vecino. A su lado, usa ${k.act}.`, done: "Hablar abre encargos, tiendas y juegos." },
  { id: "enter", title: "Entra en un edificio", how: (k) => `Párate frente a una puerta y usa ${k.act}.`, done: "¡Dentro! Cada local tiene su gente y sus cosas." },
  { id: "use", title: "Usa algo de aquí", how: (k) => `Acércate a un mueble o a una persona. Si sale un botón, usa ${k.act}.`, done: "Todo lo que muestra un botón se puede usar." },
  { id: "leave", title: "Vuelve a la calle", how: (k) => `Se sale por la misma puerta, con ${k.act}.`, done: "De vuelta al aire libre." },
  { id: "map", title: "Abre el mapa", how: () => "Toca el icono del plano, arriba a la derecha. Es el que brilla.", done: "En el mapa, «Llévame» te pone una flecha." },
  { id: "bag", title: "Mira tu mochila", how: () => "Es el icono que brilla, junto al mapa. Ahí están tus fichas y colecciones.", done: "Con esas fichas se compran muebles y ropa." },
  { id: "shop", title: "Mira una tienda", how: (k) => `Sigue la flecha hasta quien vende. Háblale con ${k.act} y elige qué mirar.`, done: "Unos cobran en monedas y otros en sus fichas. Mirar es gratis." },
  { id: "home", title: "Busca tu casa", how: (k) => `Hay casas que pueden ser tuyas. Sigue la flecha y toca la puerta con ${k.act}.`, done: "Se gana ayudando en el barrio. Dentro, la caja de mudanza sirve para decorar." },
  { id: "task", title: "Acepta un encargo", how: (k) => `Quien lleva un «!» en el mapa necesita ayuda. Habla con ${k.act} y acepta.`, done: "¡Encargo aceptado! La flecha te lleva a cada punto." },
  { id: "agenda", title: "Revisa la agenda", how: () => "Toca Pausa y luego Agenda. Hay tareas nuevas cada día.", done: "Las tareas del día dan monedas." },
  { id: "photo", title: "Saca una foto", how: () => "Abre la mochila y elige la cámara. Encuadra y dispara.", done: "¡Qué foto! Queda guardada en tu álbum." },
  { id: "metro", title: "Viaja en Metro", how: (k) => `Sigue la flecha a la boca roja y baja con ${k.act}. Sube al tren y bájate en otra estación.`, done: "¡Llegaste! El Metro une la ciudad y llega hasta el Forestal." },
  { id: "bus", title: "Toma el bus", how: (k) => `Sigue la flecha del bus: la Línea Roja va por la ciudad y la Azul, a la naturaleza. Con ${k.act} eliges a dónde ir.`, done: "¡Buen viaje! La Azul llega al mar, al cerro y a la Reserva; la Roja, al Laboratorio." },
];
/** Monedas por cada paso y al terminar. */
export const STEP_COINS = 3, ALL_COINS = 25;
export const STEPS_KEY = "patitas-primeros-pasos:v1";
interface Saved { on: boolean; at: StepId[] }

export class FirstSteps {
  private saved: Saved | null = null;
  private load(): Saved {
    if (this.saved) return this.saved;
    let on = chapter() !== "libre", at: StepId[] = [];
    try {
      const raw = JSON.parse(localStorage.getItem(STEPS_KEY) ?? "null") as Partial<Saved> | null;
      // Quien ya jugaba antes de que existiera el curso no lo necesita: lo puede pedir en «Ayuda».
      if (raw && typeof raw === "object") { on = raw.on === true; at = STEPS.map((s) => s.id).filter((id) => Array.isArray(raw.at) && raw.at.includes(id)); }
    } catch { /* sin guardado o dañado: como quien empieza */ }
    return this.saved = { on, at };
  }
  private store() { try { localStorage.setItem(STEPS_KEY, JSON.stringify(this.saved)); } catch { /* sin almacenamiento */ } }
  get on() { return this.load().on; }
  get count() { return this.load().at.length; }
  /** Paso en curso, sin los que aquí no se pueden hacer. */
  current(can: (id: StepId) => boolean = () => true): Step | null {
    const { on, at } = this.load();
    return on ? STEPS.find((s) => !at.includes(s.id) && can(s.id)) ?? null : null;
  }
  /** Verdadero si con esto se cumplió algo nuevo. */
  finish(id: StepId): boolean {
    const saved = this.load();
    if (!saved.on || saved.at.includes(id)) return false;
    saved.at.push(id);
    if (saved.at.length >= STEPS.length) saved.on = false;
    this.store();
    return true;
  }
  /** Aún no se ha hecho nunca y el curso está en marcha. */
  pending(id: StepId) { const { on, at } = this.load(); return on && !at.includes(id); }
  get complete() { return this.count >= STEPS.length; }
  stop() { this.load().on = false; this.store(); }
  restart() { this.saved = { on: true, at: [] }; this.store(); }
  /** Pruebas: los primeros `n` pasos hechos y el curso en marcha si queda alguno. */
  jump(n: number) { this.saved = { on: n < STEPS.length, at: STEPS.slice(0, n).map((s) => s.id) }; this.store(); }
  /** Olvida lo leído: tras borrar los datos se vuelve a mirar el guardado. */
  forget() { this.saved = null; }
}
export const firstSteps = new FirstSteps();
