import type { JobEvent } from "./agenda";
import { ZONE_LABEL } from "./agenda";
import { HOME_FLAT, HOME_LUX, HOME_OFFICE, HOME_ROOM, HOME_STORE, type HomeFloor } from "./home";
import type { ScenarioId } from "../world/scenarios";
import type { TokenId } from "./tokens";

/**
 * Las propiedades: cuando una zona ya conoce a quien juega, su mandamás ofrece
 * una cadena de encargos, y al final entrega la llave.
 */
export const ESTATE_KEY = "raton-bombero:estate:v1";
export type StepKind = "tokens" | "coins" | "play" | "fire" | "talk" | "venue";
export interface Step { kind: StepKind; goal: number; text: string; ask: string; done: string; token?: TokenId; want?: string; distinct?: true }
export interface Estate { id: string; floor: HomeFloor; zone: ScenarioId; name: string; boss: string; /** Dónde está su puerta, y el local que la guarda. */ where: string; wing: string; deeds: number; pitch: string; steps: readonly Step[]; keys: string }
export const ESTATES: readonly Estate[] = [
  { id: "almacen", floor: HOME_STORE, zone: "gasolinera", name: "Bodega 7", boss: "Bidón", where: "Bodegas El Candado", wing: "bodegas", deeds: 12, pitch: "La bodega 7 lleva años cerrada. Dentro había baterías, aceite y papeles, todo junto. Si la dejamos como debe ser, es tuya.", keys: "La llave de la 7. Guarda lo que quieras, menos bidones abiertos.", steps: [
    { kind: "tokens", token: "tapa", goal: 5, text: "Gánate la confianza de la Gasolinera (5)", ask: "Primero, que te conozcan: ayuda en los minijuegos y los encargos de la Gasolinera. Bidón sin tapa, vapor suelto.", done: "Ya preguntan por ti. Y no queda un solo bidón abierto en toda la calle." },
    { kind: "play", want: "tires", goal: 1, text: "Repara la cortina: medalla en el cambio de ruedas", ask: "La cortina se cayó de su riel. Quien cambia ruedas con medalla sabe usar esas mismas llaves.", done: "¿Oyes? Sube suave. Eso es una cortina reparada." },
    { kind: "fire", goal: 6, text: "Libera los pasillos: apaga 6 focos en la Gasolinera", ask: "Los pasillos están cortados por focos. Seis, y vuelve a pasar la gente.", done: "Pasillos libres. Ya entra una camilla. Y un sofá." },
    { kind: "coins", goal: 60, text: "Paga la deuda: 60 monedas", ask: "Quedan 60 monedas de arriendo atrasado. No son para mí: arreglan la bomba de agua del barrio.", done: "Cuenta saldada. La bomba ya empuja agua limpia." },
  ] },
  { id: "pieza", floor: HOME_ROOM, zone: "fundidora", name: "Tu pieza", boss: "Fragua", where: "la Pensión Crisol", wing: "pension", deeds: 12, pitch: "En la pensión hay una pieza chica con la mejor vista al río. La guardamos para alguien de fiar.", keys: "La llave está tibia: recién forjada. Desde hoy eres del barrio.", steps: [
    { kind: "tokens", token: "lingote", goal: 4, text: "Gánate la confianza de la Fundidora (4)", ask: "La puerta necesita bisagras nuevas. Echa una mano en la forja y las hago esta tarde.", done: "Buenas manos. Las bisagras eran una olla, y ni se nota." },
    { kind: "play", want: "dress", goal: 1, text: "Equipo completo: medalla en vestirse a contrarreloj", ask: "Aquí nadie sube a un techo sin equipo. Enséñame que te lo pones bien y a tiempo.", done: "Casco, guantes, arnés. Ahora sí te dejo subir a reparar las tejas." },
    { kind: "fire", goal: 6, text: "Cuida la nave: apaga 6 focos en la Fundidora", ask: "La nave está inquieta. Seis focos menos y todos dormimos.", done: "Silencio. El bueno, el de cuando nada arde." },
    { kind: "coins", goal: 50, text: "Ayuda con el filtro: 50 monedas", ask: "Falta un filtro para la chimenea. Con 50 monedas, el barrio respira.", done: "Humo blanco. Vapor, casi todo. Y tu pieza, lista." },
  ] },
  { id: "oficina", floor: HOME_OFFICE, zone: "servidores", name: "Tu oficina", boss: "Tronco", where: "la sala de Nube Oscura", wing: "sala", deeds: 12, pitch: "Hay una oficina vacía al fondo de la sala. Su último dueño apilaba regletas. Ya no trabaja aquí. Por eso.", keys: "Tarjeta de acceso a tu nombre. Al salir se apaga todo, ¿trato?", steps: [
    { kind: "play", want: "wires", goal: 1, text: "Repara el cableado: medalla en ordenar cables", ask: "Los cables de esa oficina parecen fideos. Ordénalos como se debe.", done: "Cada cable con su etiqueta. Se me empañaron los lentes." },
    { kind: "tokens", token: "chip", goal: 5, text: "Gánate la confianza del Centro de datos (5)", ask: "Hay equipos que se pueden salvar. Ayuda en la red y no tiramos ninguno.", done: "Cinco máquinas que no van al vertedero." },
    { kind: "talk", goal: 6, distinct: true, text: "Habla con 6 vecinos del Centro de datos", ask: "Nadie sabe dónde queda la salida de emergencia. Conversa con seis vecinos y se corre la voz.", done: "Ya lo saben hasta los que llevan audífonos." },
    { kind: "coins", goal: 70, text: "Paga el extintor de CO₂: 70 monedas", ask: "Una oficina con equipos necesita CO₂. Setenta monedas y queda colgado en la puerta.", done: "Colgado, cargado y a la vista." },
  ] },
  { id: "depto", floor: HOME_FLAT, zone: "centro", name: "Departamento 4B", boss: "Copihue", where: "el Edificio Mirador", wing: "residencial", deeds: 18, pitch: "El 4B del Mirador está libre. Es de quien conozca el centro de verdad, no de quien solo lo cruce.", keys: "La llave del 4B. Don Cerrojo ya puso tu nombre en el buzón.", steps: [
    { kind: "venue", goal: 8, distinct: true, text: "Conoce 8 locales del Centro", ask: "Entra en ocho locales. Mira dónde tienen las salidas; te lo voy a preguntar.", done: "Ocho locales y dieciséis salidas. Aprobado." },
    { kind: "tokens", token: "llave", goal: 3, text: "Gánate la confianza de Don Cerrojo (3)", ask: "Don Cerrojo le abre a quien juega con los niños del edificio. Empieza por ahí.", done: "Ya te saluda por tu nombre. Y los niños preguntan cuándo vuelves." },
    { kind: "play", want: "blocks", goal: 1, text: "Prepara la mudanza: medalla en «Mudanza perfecta»", ask: "La mudanza bloqueó la escalera una vez. Demuestra que sabes acomodar cajas.", done: "Ni una caja en la escalera. Así se muda la gente." },
    { kind: "coins", goal: 100, text: "Paga los gastos comunes: 100 monedas", ask: "Cien monedas de gastos comunes. Pagan la luz de emergencia y el jardín del techo.", done: "Todo al día. Sube, que el ascensor huele a pintura nueva." },
  ] },
  { id: "lujo", floor: HOME_LUX, zone: "cocina", name: "Ático Miralagos", boss: "Bruno Osorio", where: "Residencias Miralagos", wing: "miralagos", deeds: 25, pitch: "El ático de Miralagos: dos plantas, terraza y una cocina que da envidia. El dueño se fue sin pagarle a nadie. Hay que enderezar eso.", keys: "Dos plantas, terraza y mi número pegado en la nevera. Invita un día, y no cocines pescado.", steps: [
    { kind: "tokens", token: "gorro", goal: 8, text: "Gánate la confianza del Restaurante (8)", ask: "Ayuda a la cocina a salir de la hora punta, y la brigada te respalda.", done: "La brigada entera firmó por ti. Uno firmó con salsa." },
    { kind: "fire", goal: 10, text: "Libera la cuadra: apaga 10 focos en el Restaurante", ask: "Con las campanas sucias no hay ático que valga. Diez focos y hablamos.", done: "Campanas limpias, cuadra tranquila." },
    { kind: "venue", want: "helados", goal: 1, text: "Visita la Heladería Témpano", ask: "El dueño le debe a Vainilla. Pasa a verla y dile que ahora respondes tú.", done: "Vainilla te cree. Me mandó un cucurucho para probarlo." },
    { kind: "play", want: "chop", goal: 1, text: "Medalla en cortar verduras", ask: "Quien tenga esa cocina debe saber usarla. Verduras, tabla y dedos atrás.", done: "Corte parejo y diez dedos. Perfecto." },
    { kind: "coins", goal: 220, text: "Salda la deuda: 220 monedas", ask: "Doscientas veinte monedas para los proveedores que nadie pagó. Es mucho. Por eso es un ático.", done: "Todos cobraron. Hoy la cuadra brinda contigo." },
  ] },
];
export const estateOf = (boss: string) => ESTATES.find((e) => e.boss === boss);
export const estateById = (id: string) => ESTATES.find((e) => e.id === id);
/** Curiosidades de las bodegas numeradas de la Gasolinera. */
export const BODEGAS: ReadonlyArray<{ n: number; title: string; lines: readonly string[] }> = [
  { n: 1, title: "Mil paraguas", lines: ["Mil paraguas y ninguno abre. Alguien los está reparando de a uno. Va en el 340."] },
  { n: 2, title: "El archivo de meriendas", lines: ["Meriendas de cartón, con fecha y nota. La más alta: «sopaipilla con lluvia, 10»."] },
  { n: 3, title: "La orquesta dormida", lines: ["Un contrabajo, dos tubas y un triángulo enorme. Todos con funda. Todos esperando el sábado."] },
  { n: 4, title: "Semillas guardadas", lines: ["Cajones con semillas de quillay, peumo y canelo. «Para cuando toque plantar de nuevo.» Toca cada invierno."] },
  { n: 5, title: "El robot que barre", lines: ["Barre la misma esquina desde hace dos años. Es la esquina más limpia de Chile."] },
  { n: 6, title: "Letreros jubilados", lines: ["«NO CORRER», «CUIDADO: PISO MOJADO», «HAY PAN». El último es el que más se extraña."] },
  { n: 8, title: "La bodega vacía", lines: ["Vacía. Con extintor, luz y salida despejada. Es la preferida de los inspectores."] },
  { n: 9, title: "Coches de guagua a reacción", lines: ["Un inventor los retiró a pedido de todas las guaguas. Les gustaban demasiado."] },
  { n: 10, title: "El museo del enchufe", lines: ["Enchufes quemados, uno por historia. Todas empiezan igual: «total, es un ratito»."] },
  { n: 11, title: "Nieve de repuesto", lines: ["Un cartel dice «nieve». Dentro hay un congelador con una bola. Se llama Agustina."] },
  { n: 12, title: "Cartas sin dirección", lines: ["Miles de cartas. Alguien lee una cada tarde y sale a buscar a quién iba."] },
];

const whole = (n: unknown, top: number) => typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.min(top, Math.floor(n)) : 0;
export class EstateBook {
  /** Cosas hechas en cada zona: un juego vale dos; un foco o un cuidado, uno. */
  readonly deeds = new Map<string, number>();
  /** Encargo en curso de cada propiedad; -1, aún sin aceptar. */
  private readonly at = new Map<string, number>();
  private readonly got = new Map<string, number | string[]>();
  readonly found = new Set<number>();
  constructor() { this.load(); }
  load() {
    this.deeds.clear(); this.at.clear(); this.got.clear(); this.found.clear();
    try {
      const raw = JSON.parse(localStorage.getItem(ESTATE_KEY) ?? "{}") as Record<string, Record<string, unknown> | undefined>;
      for (const [zone, n] of Object.entries(raw.deeds ?? {})) if (whole(n, 999)) this.deeds.set(zone, whole(n, 999));
      for (const e of ESTATES) {
        const step = raw.at?.[e.id];
        if (typeof step === "number" && Number.isInteger(step) && step >= 0) this.at.set(e.id, Math.min(e.steps.length, step));
        const got = raw.got?.[e.id];
        if (Array.isArray(got)) this.got.set(e.id, got.filter((x): x is string => typeof x === "string").slice(0, 60)); else if (whole(got, 999)) this.got.set(e.id, whole(got, 999));
      }
      const found = raw.found as unknown;
      if (Array.isArray(found)) for (const n of found) if (BODEGAS.some((b) => b.n === n)) this.found.add(n as number);
    } catch { /* sin almacenamiento o dañado: se empieza de cero */ }
  }
  private store() {
    try { localStorage.setItem(ESTATE_KEY, JSON.stringify({ deeds: Object.fromEntries(this.deeds), at: Object.fromEntries(this.at), got: Object.fromEntries(this.got), found: [...this.found] })); } catch { /* sin almacenamiento */ }
  }
  known(e: Estate) { return Math.min(e.deeds, this.deeds.get(e.zone) ?? 0); }
  /** Encargo que toca, o -1 si aún no se ha aceptado. */
  index(e: Estate) { return this.at.get(e.id) ?? -1; }
  owns(e: Estate) { return this.index(e) >= e.steps.length; }
  step(e: Estate): Step | null { return e.steps[this.index(e)] ?? null; }
  count(e: Estate) { const got = this.got.get(e.id); return Array.isArray(got) ? got.length : got ?? 0; }
  /** Lo que se hace fuera (jugar, apagar, visitar, hablar) ya está cumplido. */
  ready(e: Estate) { const step = this.step(e); return !!step && this.count(e) >= step.goal; }
  accept(e: Estate) { if (this.index(e) < 0 && this.known(e) >= e.deeds) { this.at.set(e.id, 0); this.store(); } }
  /** Pasa al siguiente encargo. Devuelve true si era el último. */
  advance(e: Estate): boolean { this.at.set(e.id, this.index(e) + 1); this.got.delete(e.id); this.store(); return this.owns(e); }
  /** Pruebas: fija lo hecho en una zona o el encargo por el que va una propiedad (-1, sin aceptar). */
  rig(what: { zone: string; deeds: number } | { estate: Estate; step: number }) {
    if ("zone" in what) this.deeds.set(what.zone, what.deeds);
    else { this.got.delete(what.estate.id); if (what.step < 0) this.at.delete(what.estate.id); else this.at.set(what.estate.id, what.step); }
    this.store();
  }
  find(n: number): boolean { if (this.found.has(n) || !BODEGAS.some((b) => b.n === n)) return false; this.found.add(n); this.store(); return true; }
  /** Apunta lo que pasa. Devuelve avisos: confianza ganada o encargo listo. */
  note({ kind, id, zone, n = 1 }: JobEvent): string[] {
    if (!zone) return [];
    const news: string[] = [];
    const worth = kind === "play" ? 2 : kind === "fire" || kind === "token" || kind === "care" ? 1 : 0;
    const before = this.deeds.get(zone) ?? 0;
    if (worth) this.deeds.set(zone, Math.min(999, before + worth));
    let changed = worth > 0;
    for (const e of ESTATES) {
      // La medalla vale aunque se consiga en otra zona; lo demás es cosa del barrio.
      if (e.zone === zone && before < e.deeds && before + worth >= e.deeds && this.index(e) < 0) news.push(`${e.boss} tiene algo que ofrecerte en ${ZONE_LABEL[zone]}.`);
      const step = this.step(e);
      if (!step || step.kind !== kind || kind !== "play" && e.zone !== zone || step.want && step.want !== id || this.ready(e)) continue;
      if (step.distinct) {
        const list = (this.got.get(e.id) as string[] | undefined) ?? [];
        if (!id || list.includes(id)) continue;
        this.got.set(e.id, [...list, id]);
      } else this.got.set(e.id, this.count(e) + n);
      changed = true;
      if (this.ready(e)) news.push(`${e.name}: listo. Cuéntaselo a ${e.boss}.`);
    }
    if (changed) this.store();
    return news;
  }
}
export const estates = new EstateBook();
