import { today, weekOf } from "../arcade/flat/talks";
import { isFlat, flatName } from "../arcade/flat";
import type { ScenarioId } from "../world/scenarios";
import type { TokenId } from "./tokens";
import type { Key } from "./unlocks";

/**
 * La agenda: seis encargos al día y cinco a la semana, sorteados con la fecha
 * (los mismos para quien vuelva ese día). Cumplirlos paga monedas aparte de lo
 * que ya da cada actividad.
 */
export const AGENDA_KEY = "raton-bombero:agenda:v1";
export type JobKind = "play" | "fire" | "venue" | "talk" | "token" | "riser" | "zone" | "coin" | "care" | "quiz" | "chore" | "sight";
export interface JobEvent { kind: JobKind; id?: string; zone?: ScenarioId | null; n?: number }
export interface Job { id: string; kind: JobKind; text: string; hint: string; goal: number; coins: number; want?: string; zone?: ScenarioId; /** Cuenta cosas distintas, no veces. */ distinct?: true }

export const ZONE_LABEL: Record<ScenarioId, string> = {
  forest: "Forestal", gasolinera: "Gasolinera", cocina: "Restaurante", servidores: "Centro de datos", fundidora: "Fundidora", centro: "Centro", laboratorio: "Laboratorio", playa: "Playa", represa: "Represa", reserva: "Reserva", basural: "Basural",
} as Record<ScenarioId, string>;
/** Con su artículo: «en el Centro». */
export const inZone = (zone: ScenarioId) => `en ${["gasolinera", "fundidora", "playa", "represa", "reserva"].includes(zone) ? "la" : "el"} ${ZONE_LABEL[zone]}`;
export const ZONES = Object.keys(ZONE_LABEL) as ScenarioId[];
/** Vecinos que dan emblema, por zona. */
export const ZONE_TOKENS: Record<string, readonly TokenId[]> = {
  forest: ["araucaria", "olla", "uva", "rosa", "cobre", "zanahoria", "manzana", "caracol", "volantin", "mariquita"],
  gasolinera: ["tapa", "volante", "almohada", "corchea"], cocina: ["gorro", "cucurucho", "aji"], servidores: ["chip", "pixel", "tornillo"], fundidora: ["lingote", "escudo", "campanita"],
  centro: ["pesa", "grano", "quesito", "burbuja", "gema", "circuito", "ficha", "casco", "venda", "estrella", "sello", "entrada", "llave", "silbato", "clavo", "cupon", "grulla"],
  laboratorio: ["probeta"], playa: ["perla"], represa: ["gota"], reserva: ["pinon"], basural: ["lata"],
};
/** Juegos sugeridos: cuál, en qué zona y en qué puerta. */
export const PLAYS: ReadonlyArray<readonly [game: string, zone: ScenarioId, wing: string, place: string]> = [
  ["cafe", "centro", "cafeteria", "la Cafetería"], ["burger", "centro", "burger", "la Hamburguesería"], ["dogs", "centro", "burger", "la Hamburguesería"], ["pairs", "centro", "lavanderia", "la Lavandería"],
  ["sweets", "centro", "joyeria", "la Joyería"], ["pet", "centro", "tecno", "Electrónica"], ["bridge", "centro", "ciber", "el Cibercafé"], ["lanes", "centro", "hospital", "el Hospital"],
  ["hide", "centro", "residencial", "el Edificio Mirador"], ["sums", "centro", "colegio", "el Colegio"], ["english", "centro", "colegio", "el Colegio"], ["words", "centro", "biblioteca", "la Biblioteca"],
  ["pantry", "centro", "supermercado", "el Supermercado"], ["sushi", "centro", "grulla", "Casa Grulla"], ["bento", "centro", "grulla", "Casa Grulla"], ["jumper", "centro", "cine", "el Cine Halo"], ["brawl", "centro", "cine", "el Cine Halo"], ["dune", "centro", "cine", "el Cine Halo"], ["saber", "centro", "cine", "el Cine Halo"], ["chase", "centro", "cine", "el Cine Halo"], ["braid", "centro", "cine", "el Cine Halo"],
  ["piano", "gasolinera", "corchea", "la Casa de Música"], ["dig", "playa", "museo", "el Museo de la Marea"], ["tides", "playa", "rescate", "Rescate Marino"],
  ["blocks", "centro", "muebleria", "la Mueblería"], ["flag", "centro", "bomberos33", "la Compañía 33"], ["gym", "centro", "gimnasio", "el Gimnasio"], ["swim", "centro", "gimnasio", "la piscina del Gimnasio"],
  ["belt", "fundidora", "reciclaje", "la Planta de Reciclaje"], ["drops", "represa", "potable", "la Planta de Agua"], ["nets", "playa", "caleta", "la Caleta El Congrio"], ["quarter", "gasolinera", "bajitos", "el Garaje Los Bajitos"], ["royale", "servidores", "dragon", "el Ciber Dragón de Jade"], ["cup", "servidores", "dragon", "el Ciber Dragón de Jade"], ["squad", "servidores", "dragon", "el Ciber Dragón de Jade"],
];
const VISITS: ReadonlyArray<readonly [zone: ScenarioId, wing: string, place: string]> = [
  ["gasolinera", "corchea", "la Casa de Música"], ["gasolinera", "karts", "Karts El Retén"], ["gasolinera", "posada", "la Posada del Camino"], ["servidores", "arcadia", "el Salón Arcadia"], ["servidores", "segunda", "Segunda Vida"], ["cocina", "helados", "la Heladería Témpano"], ["cocina", "especias", "la Casa de Especias"],
  ["fundidora", "reciclaje", "la Planta de Reciclaje"], ["represa", "potable", "la Planta de Agua"], ["playa", "caleta", "la Caleta El Congrio"], ["playa", "puerto", "el Terminal del Puerto"], ["gasolinera", "bajitos", "el Garaje Los Bajitos"], ["servidores", "dragon", "el Ciber Dragón de Jade"], ["servidores", "monono", "la tienda Monono"], ["cocina", "semilla", "La Semilla"], ["cocina", "fideos", "Fideos Volcán"], ["centro", "panaderia", "la Panadería"], ["centro", "mercado", "el Mercado Central"], ["centro", "teatro", "el Teatro Municipal"],
  ["fundidora", "escudo", "Equipo y Escudo"], ["fundidora", "cobres", "el Taller del Cobre"], ["playa", "museo", "el Museo de la Marea"], ["playa", "rescate", "Rescate Marino"], ["laboratorio", "conejario", "la Casa de los Conejos"], ["laboratorio", "errores", "el Museo de los Errores"], ["laboratorio", "quimica", "la Sala de Química"], ["centro", "floreria", "la Florería"], ["centro", "galeria", "la Galería de la ropa"], ["centro", "fuego", "la Sala de fuego"],
];
/** Sorteo con semilla: el mismo número da siempre lo mismo. */
const dice = (seed: number) => { let s = (seed * 2654435761) >>> 0; return (n: number) => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }; };
const of = <T,>(list: readonly T[], roll: (n: number) => number) => list[roll(list.length)];

/** Con qué llaves se sortea: sin lista, con todas. */
type Known = readonly Key[] | undefined;
/** Zonas cuyos animales solo piden que alguien los mire. */
const WATCHED: readonly ScenarioId[] = ["forest", "cocina", "gasolinera", "servidores", "centro"];
const LOCAL: readonly string[] = ["cafe", "pairs", "words", "sums", "hide"];

/** `reach`: zonas a las que ya se puede ir; `known`: lo que ya se sabe hacer. No se encarga nada fuera de eso. */
export function dailyJobs(day = today(), reach: readonly ScenarioId[] = ZONES, known?: Known): Job[] {
  const roll = dice(day + 77), near = (z: ScenarioId) => reach.includes(z), can = (key: Key) => !known || known.includes(key);
  const [game, zone, , place] = of(PLAYS.filter((p) => near(p[1]) && (can("juegos") || LOCAL.includes(p[0]))), roll);
  const [where, wing, shop] = of(VISITS.filter((v) => near(v[0])), roll);
  const hot = of(ZONES.filter(near), roll);
  const cared = of(ZONES.filter((z) => near(z) && (z !== hot || reach.length < 2)), roll);
  const extra: Job[] = [
    { id: "charlas", kind: "talk", text: "Conversa con 6 vecinos distintos", hint: "Con cualquiera, en cualquier zona. Muchos cuentan secretos.", goal: 6, coins: 8, distinct: true },
    { id: "insignias", kind: "token", text: `Suma 4 de confianza ${inZone(cared)}`, hint: "Cuidados y juegos dan confianza con quien los propone.", goal: 4, coins: 10, zone: cared },
    { id: "metro", kind: "zone", text: "Pasa por 3 zonas distintas", hint: "El Metro da la vuelta entera sin salir de la partida.", goal: 3, coins: 8, distinct: true },
  ];
  // Encargos de foto: vigilar es la mitad de cuidar. Solo cambian el sorteo de quien ya hizo la ronda.
  if (can("avistar")) { const wild = of(WATCHED.filter(near), dice(day + 311)); if (wild) extra.push({ id: "avistar", kind: "sight", text: `Fotografía a 2 animales ${inZone(wild)}`, hint: "Dos distintos, con la cámara de la mochila. Lola quiere saber cómo siguen.", goal: 2, coins: 10, distinct: true, zone: wild }); }
  const fit = extra.filter((job) => job.kind === "token" ? can("emblemas") : job.kind !== "zone" || can("metro") && reach.length > 2);
  return [
    { id: "juego", kind: "play", text: `Consigue una medalla en «${isFlat(game) ? flatName(game) : game}»`, hint: `Se juega en ${place}, ${inZone(zone)}.`, goal: 1, coins: 12, want: game, zone },
    can("oleadas") ? { id: "focos", kind: "fire", text: `Apaga ${4 + roll(3)} focos ${inZone(hot)}`, hint: "Mira la letra del fuego antes de elegir extintor.", goal: 0, coins: 10, zone: hot }
      : { id: "focos", kind: "fire", text: `Apaga ${4 + roll(3)} focos en el Edificio X`, hint: "Su puerta está al norte de la plaza. Mira la letra del fuego.", goal: 0, coins: 10 },
    { id: "visita", kind: "venue", text: `Visita ${shop}`, hint: `Su puerta está ${inZone(where)}.`, goal: 1, coins: 6, want: wing, zone: where },
    of(fit, roll),
    { id: "saber", kind: "quiz", text: "Responde las 3 preguntas del día", hint: "Aquí mismo, en la hoja «Saber». Fallar no quita nada.", goal: 1, coins: 8 },
    day % 2 || !can("casas") ? { id: "cuidados", kind: "care", text: "Haz 3 cuidados del lugar", hint: "Lo que piden los vecinos: recoger, plantar, regar, reparar.", goal: 3, coins: 8 }
      : { id: "labores", kind: "chore", text: "Haz 2 labores en tu casa", hint: "Acércate a un mueble. Si aún no tienes casa, valen los cuidados de cualquier lugar.", goal: 2, coins: 8 },
  ].map((job) => job.goal ? job : { ...job, goal: Number(/\d+/.exec(job.text)![0]) }) as Job[];
}
export function weeklyJobs(week = weekOf(today()), reach: readonly ScenarioId[] = ZONES, known?: Known): Job[] {
  const roll = dice(week * 131 + 5), all = !known || known.includes("juegos");
  const big: Job[] = [
      { id: "tiendas", kind: "venue", text: "Entra en 8 locales distintos", hint: "En el Centro hay veinticuatro puertas; en cada barrio, dos más.", goal: 8, coins: 25, distinct: true },
      { id: "brigada", kind: "fire", text: "Apaga 25 focos donde haga falta", hint: "Cuenta en todas partes, también en el Edificio X.", goal: 25, coins: 30 },
      { id: "vecindad", kind: "talk", text: "Conversa con 20 vecinos distintos", hint: "Vuelve a pasar: no siempre dicen lo mismo.", goal: 20, coins: 25, distinct: true },
  ];
  return [
    ...(!all ? [] : [{ id: "s19", kind: "play", text: flatName("talk19"), hint: "Sala de conferencias de la Compañía 19, en el Centro. Diapositivas y preguntas.", goal: 1, coins: 25, want: "talk19" },
    { id: "s33", kind: "play", text: flatName("talk33"), hint: "La 33 recibe a la 19 en su cuartel del Centro.", goal: 1, coins: 25, want: "talk33" }] as Job[]),
    !all || !reach.includes("laboratorio") ? { id: "nube", kind: "fire", text: "Apaga 12 focos en el Centro o en el Edificio X", hint: "Nube Oscura sigue sin arreglar sus enchufes.", goal: 12, coins: 25 } : { id: "nube", kind: "play", text: "Excursión a Nube Oscura: lo que no se hace", hint: "En el Museo de los Errores del Laboratorio. Hay que hacer justo lo contrario.", goal: 1, coins: 25, want: "tour" },
    { id: "evilla", kind: "riser", text: "Excursión a la multinacional: revisa 4 líneas de agua", hint: "Edificio X en visita de mantenimiento. Es de Evilla Corporativa y nadie las había revisado.", goal: 4, coins: 30 },
    ...(all ? [of(big, roll)] : big),
  ];
}
export const DAY_BONUS = 15;
/** Con tantos encargos el día cuenta para la racha: no hace falta hacerlo todo. */
export const DAY_GOOD = 4;
/** Lo que paga cada día de racha, hasta una semana. */
export const streakPay = (days: number) => 3 * Math.min(7, days);
export const WEEK_BONUS = 60;

interface Page { at: number; got: Record<string, number | string[]>; paid: string[]; /** Zonas abiertas al pasar la hoja: así la lista no cambia a mitad del día. */ reach?: ScenarioId[]; /** Lo que se sabía hacer al pasar la hoja. */ keys?: Key[] }
const blank = (at: number): Page => ({ at, got: {}, paid: [] });
export class Agenda {
  /** Adónde se puede ir hoy. Lo dice `journey.ts`. */
  reach: () => ScenarioId[] = () => ZONES;
  /** Qué llaves se tienen; sin lista, todas. Lo dice `journey.ts`. */
  keys: () => Key[] | undefined = () => undefined;
  /** Aún no se ha presentado la agenda: no se apunta ni se pasa la hoja. */
  private get shut() { const keys = this.keys(); return !!keys && !keys.includes("agenda"); }
  private day = blank(0);
  private week = blank(0);
  /** Encargos cumplidos cada día, para el calendario. */
  readonly stamps = new Map<number, number>();
  constructor(private readonly clock: () => number = today) { this.load(); }
  load() {
    this.day = blank(0); this.week = blank(0); this.stamps.clear();
    try {
      const raw = JSON.parse(localStorage.getItem(AGENDA_KEY) ?? "{}") as Record<string, unknown>;
      const page = (value: unknown): Page => {
        const p = (value ?? {}) as Partial<Page>, clean = blank(Number.isInteger(p.at) ? p.at! : 0);
        for (const [id, got] of Object.entries(p.got ?? {})) if (typeof got === "number" && got > 0) clean.got[id] = Math.floor(got); else if (Array.isArray(got)) clean.got[id] = got.filter((x) => typeof x === "string").slice(0, 60);
        if (Array.isArray(p.reach)) { const list = p.reach.filter((z) => ZONES.includes(z)); if (list.length) clean.reach = list; }
        if (Array.isArray(p.keys)) clean.keys = p.keys.filter((k) => typeof k === "string");
        if (Array.isArray(p.paid)) clean.paid = p.paid.filter((x) => typeof x === "string");
        return clean;
      };
      this.day = page(raw.day); this.week = page(raw.week);
      for (const [d, n] of Object.entries((raw.stamps ?? {}) as Record<string, unknown>)) if (Number.isInteger(Number(d)) && typeof n === "number" && n > 0) this.stamps.set(Number(d), Math.min(6, Math.floor(n)));
    } catch { /* sin almacenamiento o dañado: agenda en blanco */ }
  }
  private store() {
    const old = this.clock() - 70;
    for (const d of this.stamps.keys()) if (d < old) this.stamps.delete(d);
    try { localStorage.setItem(AGENDA_KEY, JSON.stringify({ day: this.day, week: this.week, stamps: Object.fromEntries(this.stamps) })); } catch { /* sin almacenamiento */ }
  }
  /** Página en curso: al cambiar de día o de semana se pasa la hoja. */
  private turn() {
    const now = this.clock(), week = weekOf(now);
    if (this.day.at !== now) this.day = { ...blank(now), reach: this.reach(), keys: this.keys() };
    if (this.week.at !== week) this.week = { ...blank(week), reach: this.reach(), keys: this.keys() };
  }
  private read(page: Page, jobs: Job[]) {
    return jobs.map((job) => { const got = page.got[job.id]; const n = Math.min(job.goal, Array.isArray(got) ? got.length : got ?? 0); return { job, n, done: n >= job.goal }; });
  }
  /** Días seguidos con la hoja bien trabajada; hoy cuenta cuando ya se cumplió. */
  get streak(): number {
    const now = this.clock(), good = (d: number) => (this.stamps.get(d) ?? 0) >= DAY_GOOD;
    let days = good(now) ? 1 : 0;
    while (good(now - 1 - (days - (good(now) ? 1 : 0)))) days++;
    return days;
  }
  get daily() { this.turn(); return this.read(this.day, dailyJobs(this.day.at, this.day.reach, this.day.keys)); }
  get weekly() { this.turn(); return this.read(this.week, weeklyJobs(this.week.at, this.week.reach, this.week.keys)); }
  /** Apunta lo que acaba de pasar. Devuelve lo recién cumplido y lo que paga. */
  note(event: JobEvent): Array<{ text: string; coins: number }> {
    if (this.shut) return [];
    this.turn();
    const news: Array<{ text: string; coins: number }> = [];
    let changed = false;
    for (const [page, jobs, bonus, all] of [[this.day, dailyJobs(this.day.at, this.day.reach, this.day.keys), DAY_BONUS, "Todo lo de hoy, hecho"], [this.week, weeklyJobs(this.week.at, this.week.reach, this.week.keys), WEEK_BONUS, "La semana completa"]] as const) {
      for (const job of jobs) {
        if (job.kind !== event.kind && !(job.kind === "chore" && event.kind === "care") || page.paid.includes(job.id) || job.want && job.want !== event.id || job.zone && job.zone !== event.zone) continue;
        if (job.distinct) {
          const list = (page.got[job.id] as string[] | undefined) ?? [];
          if (!event.id || !Array.isArray(list) || list.includes(event.id)) continue;
          page.got[job.id] = [...list, event.id];
        } else page.got[job.id] = (Number(page.got[job.id]) || 0) + (event.n ?? 1);
        changed = true;
        const got = page.got[job.id];
        if ((Array.isArray(got) ? got.length : got) < job.goal) continue;
        page.paid.push(job.id);
        news.push({ text: job.text, coins: job.coins });
        if (page === this.day) {
          this.stamps.set(page.at, page.paid.length);
          if (page.paid.length === DAY_GOOD) news.push({ text: this.streak > 1 ? `Racha de ${this.streak} días` : "Un buen día de trabajo", coins: streakPay(this.streak) });
        }
        if (page.paid.length === jobs.length) news.push({ text: all, coins: bonus });
      }
    }
    if (changed) this.store();
    return news;
  }
  /** Pruebas: cumplidos los primeros `n` encargos de hoy o de la semana, sin pagar. */
  rig(which: "day" | "week", n: number) {
    this.turn();
    const page = this[which], jobs = (which === "day" ? dailyJobs : weeklyJobs)(page.at, page.reach, page.keys).slice(0, n);
    page.paid = jobs.map((job) => job.id);
    page.got = Object.fromEntries(jobs.map((job) => [job.id, job.distinct ? Array.from({ length: job.goal }, (_, i) => `prueba-${i}`) : job.goal]));
    if (which === "day") { if (n) this.stamps.set(page.at, n); else this.stamps.delete(page.at); }
    this.store();
  }
}
export const agenda = new Agenda();
