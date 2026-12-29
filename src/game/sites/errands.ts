import type { ScenarioId } from "../world/scenarios";
import type { TokenId } from "../rules/tokens";

/**
 * Encargos entre zonas: alguien necesita algo que a otra persona le sobra. Se
 * lleva de uno en uno, y así las zonas se conocen.
 */
export const ERRANDS_KEY = "raton-bombero:encargos:v1";
interface Stop { who: string; zone: ScenarioId; place: string }
export interface Errand { id: string; item: string; from: Stop; to: Stop; ask: string; thanks: string; token: TokenId; pay: number }
export const ERRANDS: readonly Errand[] = [
  { id: "bujias", item: "bujías recuperadas", from: { who: "Cachureo", zone: "fundidora", place: "la Fundidora" }, to: { who: "Chispita", zone: "gasolinera", place: "el taller de la Gasolinera" }, token: "tapa", pay: 5,
    ask: "Doce bujías que la Fundidora botó sin mirar. Limpias, medidas y con años por delante. A Chispita no le mandan repuestos desde hace cinco meses. ¿Se las llevas?",
    thanks: "¡Bujías! ¡De las buenas! La multinacional me mandó un afiche que dice «Repuestos muy pronto». Con esto hago andar tres autos sin que tiren humo." },
  { id: "radiador", item: "un radiador roto", from: { who: "Chispita", zone: "gasolinera", place: "el taller de la Gasolinera" }, to: { who: "Retazo", zone: "fundidora", place: "las Baratijas de la Fundidora" }, token: "lingote", pay: 5,
    ask: "Este radiador ya no enfría ni una sopa, pero tiene unas aletas preciosas. Retazo, el de los adornos, sabrá verlo. Ya le vacié el anticongelante: eso es veneno y va aparte.",
    thanks: "¡Son costillas de dragón! ¡Clarísimo! Dile a Chispita que la primera función es suya. El dragón todavía no sabe que es dragón." },
  { id: "anillo", item: "el anillo del tambor", from: { who: "Cachureo", zone: "fundidora", place: "la Fundidora" }, to: { who: "Quilate", zone: "centro", place: "la Joyería del Centro" }, token: "gema", pay: 5,
    ask: "Apareció en un tambor de tuercas. Tiene algo escrito por dentro, y mis ojos ya no leen tan chico. Quilate, del Centro, sabrá de quién es. No lo vendas en el camino.",
    thanks: "«Para Rosa, que esperó». Conozco esta letra: la grabó mi maestro. Voy a buscar a Rosa. Hay cosas que no se venden, se devuelven." },
  { id: "verduras", item: "un cajón de verduras limpias", from: { who: "Don Canelo", zone: "represa", place: "la Represa" }, to: { who: "Juan Chonguito", zone: "cocina", place: "el Restaurante" }, token: "gorro", pay: 5,
    ask: "Regadas con agua de vertiente, de más arriba de la central. Zanahoria, betarraga y un zapallo con carácter. Llévaselas a los del Restaurante, que cocinan como los dioses con lo que les mandan, y lo que les mandan da pena.",
    thanks: "¡Huele a tierra! ¡A tierra de verdad! El chef va a llorar encima de la olla. Tranquilidad: ya viene con sal." },
  { id: "cazuela", item: "una olla de cazuela", from: { who: "Juan Chonguito", zone: "cocina", place: "el Restaurante" }, to: { who: "Turno", zone: "servidores", place: "el Kiosco Insomnio" }, token: "chip", pay: 5,
    ask: "En el Centro de datos hay alguien que lleva treinta horas a galletas. Aquí va una cazuela con todo. Que se la tome sentado y con cuchara, no mirando una pantalla.",
    thanks: "¿Tiene… choclo? Hace meses que no mastico algo que no crujiera. Me voy a sentar. Me acordé de mi casa. Es por el vapor, lo de los ojos." },
  { id: "agua", item: "agua, fruta y una nota", from: { who: "Cafeína", zone: "servidores", place: "el Kiosco Insomnio" }, to: { who: "Eucalipto", zone: "gasolinera", place: "el minimarket" }, token: "tapa", pay: 5,
    ask: "A Eucalipto le vendo energéticas por cajas, y me dio cosa. Le mando agua, dos manzanas y una nota. La nota dice «apaga la luz y duerme». Es lo más caro que tengo.",
    thanks: "«Apaga la luz y duerme». …Si cierro, el sistema me descuenta. Pero la manzana me la como ahora. Y mañana cambio turno. Lo digo en serio esta vez." },
  { id: "muestras", item: "tres frascos de agua", from: { who: "Petrela", zone: "playa", place: "la Playa" }, to: { who: "Nevada", zone: "represa", place: "la Represa" }, token: "gota", pay: 5,
    ask: "Tres frascos: mar, estero y poza. Si Nevada los compara con los de arriba, sabremos en qué curva del río se ensucia. No los agites. No los pruebes. Hay gente que pregunta.",
    thanks: "Rotulados, con fecha y hora. Así trabaja la gente seria. Ya tengo el mapa: se ensucia justo debajo del cartel que dice «Comprometidos con el agua»." },
  { id: "planos", item: "los planos de un molino", from: { who: "Aspa", zone: "represa", place: "el Parque Eólico" }, to: { who: "Beca", zone: "servidores", place: "la Banca de la Beca" }, token: "chip", pay: 5,
    ask: "Hay alguien estudiando de noche en el Centro de datos, y su universidad cobra hasta por mirar los planos. Estos son míos. Con errores, tachados y una mancha de té: así se aprende.",
    thanks: "¿Gratis? ¿Sin suscripción? Hay una nota al margen: «Aquí me equivoqué, fíjate». Es lo mejor que me ha dicho alguien en cuatro años de carrera." },
  { id: "ancla", item: "un ancla vuelta a forjar", from: { who: "Colada", zone: "fundidora", place: "la Fundidora" }, to: { who: "Don Cochayuyo", zone: "playa", place: "la Caleta" }, token: "perla", pay: 5,
    ask: "Eran tres rejas viejas. Ahora es un ancla. Se la debo a Don Cochayuyo desde el invierno: me enseñó a nadar. Yo le dije que los dragones flotamos. No flotamos.",
    thanks: "Mira qué bonita. Pesa como una promesa. Dile que el lunes hay clase de nado otra vez. Y que ahora sí traiga flotador." },
  { id: "soya", item: "un pollo de soya calentito", from: { who: "Soya", zone: "gasolinera", place: "Soyas Hermanas" }, to: { who: "Escoria", zone: "fundidora", place: "el Descanso del Turno" }, token: "lingote", pay: 5,
    ask: "Para el turno de noche de la Fundidora. Va envuelto en tres paños y en mi reputación. Si se enfría, no vuelvas. Es broma. Pero no vuelvas.",
    thanks: "Tibio todavía. Con pan. Me quedan seis horas de horno y ya no me parecen tantas. Guárdame el paño: Soya cuenta los paños." },
];
interface Saved { carry: string | null; done: string[] }
export class ErrandBook {
  carry: Errand | null = null;
  readonly done = new Set<string>();
  constructor() {
    try {
      const raw = JSON.parse(localStorage.getItem(ERRANDS_KEY) ?? "{}") as Partial<Saved>;
      for (const id of Array.isArray(raw.done) ? raw.done : []) if (ERRANDS.some((e) => e.id === id)) this.done.add(id);
      this.carry = ERRANDS.find((e) => e.id === raw.carry && !this.done.has(e.id)) ?? null;
    } catch { /* Sin encargos a medias. */ }
  }
  /** Lo que ofrece alguien, si se tienen las patas libres. */
  offer(who: string): Errand | null { return this.carry ? null : ERRANDS.find((e) => e.from.who === who && !this.done.has(e.id)) ?? null; }
  delivery(who: string): Errand | null { return this.carry?.to.who === who ? this.carry : null; }
  take(e: Errand) { this.carry = e; this.store(); }
  /** Entregado. Devuelve true si era el último. */
  deliver(): boolean { if (this.carry) this.done.add(this.carry.id); this.carry = null; this.store(); return this.done.size >= ERRANDS.length; }
  /** Pruebas: entregados los primeros `n`, sin nada entre las patas. */
  rig(n: number) { this.carry = null; this.done.clear(); for (const e of ERRANDS.slice(0, n)) this.done.add(e.id); this.store(); }
  get tracker() { const { carry } = this; return carry ? `Llevas ${carry.item} para ${carry.to.who}, en ${carry.to.place}.` : null; }
  private store() { try { localStorage.setItem(ERRANDS_KEY, JSON.stringify({ carry: this.carry?.id ?? null, done: [...this.done] } satisfies Saved)); } catch { /* En memoria. */ } }
}
