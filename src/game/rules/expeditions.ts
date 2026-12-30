import * as THREE from "three";
import type { Verb } from "../actors/actions";
import { bakeProp } from "../render/bakeProp";
import type { Builder } from "../render/builder";
import { biomeOf } from "../world/biomes";
import type { LevelDef } from "../world/levelTypes";
import type { NavGrid } from "../world/navgrid";
import type { ScenarioId } from "../world/scenarios";
import { pathDistance } from "../world/wildPlaces";

/**
 * Expediciones: salidas cortas por el propio mapa, en todas las zonas. Excavar,
 * plantar, buscar a alguien escondido, recolectar y apagar brasas. Las propone
 * quien dirige la brigada. Lo hallado y lo plantado se queda guardado.
 */
export type TrekKind = "dig" | "garden" | "seek" | "gather" | "embers" | "hide";
export const EXPEDITION_KEY = "raton-bombero:expediciones:v1";
export const BEDS = 8, RELICS = 4;
export const TREK = {
  dig: { spots: 5, limit: 0, work: 1.7, see: 3.4 }, garden: { spots: 4, limit: 0, work: 1.1, see: 99 }, seek: { spots: 3, limit: 0, work: 0.9, see: 2.4 },
  gather: { spots: 12, limit: 80, work: 0, see: 99 }, embers: { spots: 8, limit: 85, work: 0.8, see: 99 },
  hide: { spots: 5, limit: 100, work: 0.5, see: 4.2 },
} as const;
/** Las salidas con reloj crecen con la confianza de la zona; el tiempo es el mismo. */
const CROWD: Partial<Record<TrekKind, readonly number[]>> = { gather: [7, 10, 12, 14, 16], embers: [4, 6, 8, 9, 10], hide: [3, 4, 5, 6, 6] };
export const trekSize = (kind: TrekKind, level = 2): number => CROWD[kind]?.[level] ?? TREK[kind].spots;
/** Riego del jardín ya completo. */
export const WATERING = 60;
export interface RelicInfo { name: string; line: string }
interface ZoneTrek {
  relics: readonly [RelicInfo, RelicInfo, RelicInfo, RelicInfo];
  /** Qué se planta: nombre y dos colores. */
  plant: string; petals: readonly [string, string];
  /** A quién se busca y qué dice al aparecer. */
  hidden: string; found: readonly [string, string, string]; shell: string;
  fruit: string; fruitColor: string; leaf: string;
  ember: string;
}
const r = (name: string, line: string): RelicInfo => ({ name, line });
export const TREKS: Record<ScenarioId, ZoneTrek> = {
  forest: { relics: [r("Piñón de piedra", "Fósil. Sigue siendo mala idea morderlo."), r("Silbato de caña", "Suena. Un tiuque contestó."), r("Punta de flecha", "Pulida con más paciencia que fuerza."), r("Botón de campero", "Del primer campamento. O del segundo.")], plant: "Copihue", petals: ["#e2435a", "#f7b6c0"], hidden: "Un monito del monte", found: ["Dormía. Te abre un ojo y lo cierra.", "Cambió de rama sin despertarse.", "Bosteza. Ahora bostezas tú."], shell: "#8a6a4a", fruit: "Maqui", fruitColor: "#4a2f6a", leaf: "#5f8a45", ember: "Brasa entre hojas" },
  gasolinera: { relics: [r("Tapa de botella 1962", "Bebida de papaya. Ya no la hacen."), r("Patente oxidada", "Termina en 7. Alguien aún la busca."), r("Llave de bronce", "Abre algo. Todavía no sabemos qué."), r("Farol de carreta", "Antes de los autos también había tráfico.")], plant: "Dedal de oro", petals: ["#ffb52e", "#ffd97a"], hidden: "Una tuerca con patas", found: ["¡Era una lagartija con casco de tuerca!", "Se movió. Las tuercas no hacen eso.", "Posa como si fuera un repuesto."], shell: "#9aa4ad", fruit: "Tuna", fruitColor: "#d9486a", leaf: "#7f9a5a", ember: "Colilla mal apagada" },
  cocina: { relics: [r("Mate de plata", "Aún huele a cedrón."), r("Cuchara gigante", "Para una olla de cien personas. O un gigante."), r("Plato de greda", "Pomaire, sin una sola trizadura."), r("Receta en teja", "«Sal, a gusto». Muy útil.")], plant: "Albahaca", petals: ["#6fae4f", "#f2f0ff"], hidden: "Un choclo fugitivo", found: ["Era un degú con disfraz de choclo.", "Corre. Un choclo no corre.", "Se rinde a cambio de una galleta."], shell: "#f2c14e", fruit: "Zapallito", fruitColor: "#e8953a", leaf: "#6f9a4c", ember: "Rescoldo del asado" },
  servidores: { relics: [r("Tarjeta perforada", "Dice «hola». Tardaron una semana."), r("Teclado de barro", "Le falta la eñe. Pieza extranjera."), r("Antena de cobre", "Aún capta una radio de tangos."), r("Cassette fósil", "Lado B: ruido de módem.")], plant: "Lavanda", petals: ["#8f7fd0", "#c9bdf0"], hidden: "Un dron tímido", found: ["Se escondía de la lluvia. No llueve.", "Prende una luz: es su manera de reír.", "Lleva una bufanda. ¿Quién se la tejió?"], shell: "#5ff0d0", fruit: "Pila gastada", fruitColor: "#3fae8c", leaf: "#c9ced4", ember: "Pasto seco humeante" },
  fundidora: { relics: [r("Hacha de cobre", "Mil años y corta el pan."), r("Campanita minera", "Avisaba la hora de la merienda."), r("Lámpara de carburo", "Con abolladura de valiente."), r("Molde de sol", "Cada sol sale distinto.")], plant: "Añañuca", petals: ["#e2543f", "#f7a26a"], hidden: "Un carrito sin rieles", found: ["Lo empujaba una chinchilla.", "Dejó huellas de rueda y de pata.", "Pide que lo empujes. Una vez, dice."], shell: "#b87333", fruit: "Piedra de cobre", fruitColor: "#4fae98", leaf: "#b87333", ember: "Escoria tibia" },
  centro: { relics: [r("Ficha de tranvía", "Válida hasta 1959. Lástima."), r("Adoquín firmado", "«Aquí estuve yo». No dice quién."), r("Espejo de sombrerera", "Todavía favorece."), r("Tubo de carta neumática", "Con carta: «vuelvo a las seis».")], plant: "Cardenal", petals: ["#e2435a", "#ff8fa0"], hidden: "La oveja del conteo", found: ["Bee. La inspectora la contó dos veces.", "Se hacía pasar por una nube.", "Traía el diario de mañana."], shell: "#f7f4ea", fruit: "Volante perdido", fruitColor: "#f2c14e", leaf: "#fff8ea", ember: "Basurero humeante" },
  laboratorio: { relics: [r("Matraz de los abuelos", "Etiqueta: «no agitar». Está vacío. Creemos."), r("Regla de cálculo", "Calcula sin batería. Magia."), r("Lente de bronce", "Todo se ve más importante."), r("Cuaderno enterrado", "Última página: «¡funciona!» y una mancha.")], plant: "Menta azul", petals: ["#5fb0d9", "#c4ecf7"], hidden: "Un experimento suelto", found: ["Rebota. Fue feliz todo el rato.", "Es una bola de pelo con patas.", "Quiere volver, pero caminando."], shell: "#b7e36a", fruit: "Hongo de luz", fruitColor: "#8fe0c0", leaf: "#f2e9da", ember: "Papel tostándose" },
  playa: { relics: [r("Anzuelo de concha", "Funcionó antes que las ferreterías."), r("Botella con mapa", "La equis marca un puesto de empanadas."), r("Moneda de galeón", "Mordida. Alguien también dudó."), r("Brújula sin norte", "Apunta siempre al almuerzo.")], plant: "Doca", petals: ["#d94fa0", "#f7c6e4"], hidden: "Un cangrejo mudándose", found: ["Va en una taza. Le queda grande.", "Ahora prueba con una bota.", "Vuelve a su concha. Nada como casa."], shell: "#e8745a", fruit: "Cochayuyo", fruitColor: "#7a5a2a", leaf: "#a5803a", ember: "Fogata enterrada" },
  represa: { relics: [r("Huso de lana", "Con una hebra roja, todavía firme."), r("Estribo de madera", "Tallado con un cóndor chiquito."), r("Herradura fósil", "¿Había caballos? Había algo."), r("Plomada del ingeniero", "Cae derecho desde 1931.")], plant: "Llareta en flor", petals: ["#f2e05a", "#8fc46a"], hidden: "Un pañuelo que vuela", found: ["Lo llevaba un tiuque, muy elegante.", "Se enganchó en su propia cola.", "Te lo devuelve. Casi."], shell: "#e2574a", fruit: "Rosa mosqueta", fruitColor: "#d9402f", leaf: "#6f8f45", ember: "Tizón de arriero" },
  basural: { relics: [r("Teléfono de ayer", "Prende. Tiene tres llamadas perdidas."), r("Caja de música", "Le falta una nota. Suena mejor así."), r("Regalo sin abrir", "«Para Sofía». La cinta está intacta."), r("Boleta de 1987", "Garantía: un año.")], plant: "Totora", petals: ["#8a9a4a", "#b08a4a"], hidden: "Una rata con dignidad", found: ["Se hace la estatua. Mastica.", "Cambió de tarro. Dejó la cola afuera.", "«Buen ojo», dice. Te ofrece queso. No."], shell: "#7f877a", fruit: "Lata", fruitColor: "#a9b0a0", leaf: "#8f8571", ember: "Plástico humeante" },
  reserva: { relics: [r("Semilla de mil años", "No está muerta. Está pensando."), r("Cántaro de lluvia", "Suena a agua aunque esté seco."), r("Cinta de telar", "El dibujo es el río, visto de arriba."), r("Escama de araucaria", "Más vieja que el nombre del cerro.")], plant: "Brote de pehuén", petals: ["#4f8a4a", "#a8c86a"], hidden: "Un pudú con vergüenza", found: ["Se tapa con una hoja. Se le ve todo.", "Avanzó diez centímetros. Escondite nuevo.", "Te da la nariz. Honor máximo."], shell: "#a5683a", fruit: "Piñón", fruitColor: "#b0703a", leaf: "#d9a86a", ember: "Raíz humeante" },
};
/** El Forestal ya tiene la excavación y el huerto de Flora. */
export const treksOf = (zone: ScenarioId): TrekKind[] => zone === "forest" ? ["hide", "seek", "gather", "embers"] : ["dig", "garden", "hide", "seek", "gather", "embers"];
export const trekLabel = (zone: ScenarioId, kind: TrekKind, full = false): string => ({
  dig: "Excavación con detector", garden: full ? `Regar el jardín de ${TREKS[zone].plant.toLowerCase()}` : `Jardín: plantar ${TREKS[zone].plant.toLowerCase()}`,
  seek: `Búsqueda: ${TREKS[zone].hidden.toLowerCase()}`, gather: `Recolectar: ${TREKS[zone].fruit.toLowerCase()}`, embers: "Ronda de brasas", hide: "Escondidas con la pandilla",
})[kind];
export const trekHow = (kind: TrekKind, full = false, size = trekSize(kind)): string => ({
  dig: "Hay cinco puntos enterrados. El detector dice frío, tibio o caliente. Cava cuando veas el montículo.",
  garden: full ? "Ya no cabe ni una flor. Ahora tienen sed: riega los ocho maceteros en un minuto." : "Junta cuatro bolsitas de semillas por el mapa y plántalas en los maceteros. Lo que plantes se queda.",
  seek: "Se escondió, y se va a esconder tres veces. Guíate por el frío y el calor.",
  gather: `${size} por el mapa y ochenta segundos. Con pasar por encima basta.`,
  embers: `${size} brasas que nadie apagó. Agua o pala, y antes de que prendan.`,
  hide: `Se esconden ${size}, detrás de lo que pillen, y hay cien segundos. Se asoman, se ríen y no saben quedarse quietos.`,
})[kind];
/** Frío o caliente, según los metros que faltan. */
export const warmth = (d: number) => d < 4 ? "¡quema!" : d < 8 ? "caliente" : d < 15 ? "tibio" : d < 24 ? "fresco" : "frío";
/** De bronce a oro. Sin reloj, terminar ya es oro. */
export function trekMedal(kind: TrekKind, done: number, left: number, spots: number = TREK[kind].spots): 0 | 1 | 2 | 3 {
  const { limit } = TREK[kind];
  if (!limit) return done >= spots ? 3 : 0;
  return done >= spots ? left > limit * 0.12 ? 3 : 2 : done >= spots * 0.7 ? 2 : done >= spots * 0.4 ? 1 : 0;
}

export class ExpeditionBook {
  private relics = new Map<ScenarioId, Set<number>>();
  private beds = new Map<ScenarioId, number>();
  constructor() {
    try {
      const raw = JSON.parse(localStorage.getItem(EXPEDITION_KEY) ?? "{}") as { relics?: Record<string, unknown>; beds?: Record<string, unknown> };
      for (const zone of Object.keys(TREKS) as ScenarioId[]) {
        const list = raw.relics?.[zone], n = raw.beds?.[zone];
        if (Array.isArray(list)) this.relics.set(zone, new Set(list.filter((i): i is number => Number.isInteger(i) && i >= 0 && i < RELICS)));
        if (typeof n === "number" && Number.isInteger(n)) this.beds.set(zone, Math.max(0, Math.min(BEDS, n)));
      }
    } catch { /* sin almacenamiento o dañado: se empieza de cero */ }
  }
  private store() { try { localStorage.setItem(EXPEDITION_KEY, JSON.stringify({ relics: Object.fromEntries([...this.relics].map(([z, s]) => [z, [...s]])), beds: Object.fromEntries(this.beds) })); } catch { /* sin almacenamiento */ } }
  found(zone: ScenarioId): number[] { return [...(this.relics.get(zone) ?? [])].sort(); }
  planted(zone: ScenarioId) { return this.beds.get(zone) ?? 0; }
  plant(zone: ScenarioId) { this.beds.set(zone, Math.min(BEDS, this.planted(zone) + 1)); this.store(); }
  /** Una pieza al azar; primero suelen salir las que faltan. Verdadero si es nueva. */
  unearth(zone: ScenarioId, random = Math.random): { id: number; fresh: boolean } {
    const have = this.relics.get(zone) ?? new Set<number>(), missing = [0, 1, 2, 3].filter((i) => !have.has(i));
    const id = missing.length && random() < 0.45 ? missing[Math.floor(random() * missing.length)] : Math.floor(random() * RELICS), fresh = !have.has(id);
    this.relics.set(zone, have.add(id)); this.store();
    return { id, fresh };
  }
  /** Colecciones completas y jardines llenos: de ahí salen los dos trajes. */
  get museums() { return [...this.relics.values()].filter((s) => s.size === RELICS).length; }
  get gardens() { return [...this.beds.values()].filter((n) => n === BEDS).length; }
}
/** Trajes al completar esto en tres zonas. */
export const TREK_SUITS = { museums: "arqueologo", gardens: "jardinero" } as const;
export const TREK_ZONES = 3;

export interface Spot { x: number; z: number }
type Free = Pick<NavGrid, "nearestFree" | "path">;
/** Puntos repartidos por donde se puede llegar andando. */
export function trekSpots(level: LevelDef, nav: Free, count: number, random = Math.random): Spot[] {
  const list: Spot[] = [], from = level.playerStart, half = level.width / 2 - 3, mid = level.centerZ ?? 0, deep = level.depth / 2 - 3;
  for (let tries = 0; list.length < count && tries < 900; tries++) {
    const a = random() * Math.PI * 2, far = 7 + Math.sqrt(random()) * 27, x = from.x + Math.cos(a) * far, z = from.z + Math.sin(a) * far;
    if (Math.abs(x) > half || Math.abs(z - mid) > deep) continue;
    const at = nav.nearestFree(x, z);
    if (!at || Math.hypot(at.x - x, at.z - z) > 0.8 || list.some((s) => Math.hypot(s.x - at.x, s.z - at.z) < 6 - tries / 200)) continue;
    if (nav.path(from, at)) list.push(at);
  }
  return list;
}
/** Detrás de algo que tape, visto desde donde se empieza, y sin quedar nadie encerrado. */
export function hideSpots(level: LevelDef, nav: Free, count: number, random = Math.random): Spot[] {
  const from = level.playerStart, list: Spot[] = [];
  const covers = level.furniture.filter((f) => f.h >= 0.7 && Math.max(f.w, f.d) < 6 && Math.max(f.w, f.d) > 0.6 && !f.elevation).map((f) => ({ f, d: Math.hypot(f.x - from.x, f.z - from.z), k: random() })).filter(({ d }) => d > 7 && d < 36).sort((a, b) => a.k - b.k);
  for (const room of [7, 4.5]) for (const { f, d } of covers) {
    if (list.length >= count) return list;
    const away = Math.max(f.w, f.d) / 2 + 0.5, x = f.x + (f.x - from.x) / d * away, z = f.z + (f.z - from.z) / d * away, at = nav.nearestFree(x, z);
    if (at && Math.hypot(at.x - x, at.z - z) < 0.7 && list.every((s) => Math.hypot(s.x - at.x, s.z - at.z) > room) && nav.path(from, at)) list.push(at);
  }
  return list;
}
/** Sitio fijo de los ocho maceteros: a la vista, sin pisar sendero, calle ni nada puesto. */
export function gardenPlot(level: LevelDef, nav: Free, busy: readonly Spot[] = [], roads: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = []): Spot[] | null {
  const s = level.playerStart, taken = [...busy, ...level.npcSpots, ...level.extinguisherStations, ...(level.doors ?? [])], map = level.outside;
  const onRoad = (x: number, z: number) => roads.some((road) => road.some(([bx, bz], i) => {
    if (!i) return false;
    const [ax, az] = road[i - 1], dx = bx - ax, dz = bz - az, k = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
    return Math.hypot(ax + dx * k - x, az + dz * k - z) < 3.2;
  }));
  for (const strict of [true, false]) for (let far = 6; far < 34; far += 1) for (let i = 0; i < 28; i++) {
    const a = i * 0.2244, cx = s.x + Math.sin(a) * far, cz = s.z + Math.cos(a) * far;
    const beds = Array.from({ length: BEDS }, (_, k): Spot => ({ x: cx + (k % 4 - 1.5) * 1.25, z: cz + (k < 4 ? -0.75 : 0.75) }));
    if (beds.every(({ x, z }) => {
      const at = nav.nearestFree(x, z);
      return at && Math.hypot(at.x - x, at.z - z) < 0.5 && !onRoad(x, z) && !taken.some((p) => Math.hypot(p.x - x, p.z - z) < 1.7)
        && (!strict || !map || pathDistance(map, x, z) > 1.1) && !level.furniture.some((f) => f.h > 0.25 && Math.abs(f.x - x) < Math.max(f.w, f.d) / 2 + 0.6 && Math.abs(f.z - z) < Math.max(f.w, f.d) / 2 + 0.6);
    }) && nav.path(s, beds[0])) return beds;
  }
  return null;
}

export interface TrekHost {
  zone: ScenarioId; level: LevelDef; nav: Free; world: THREE.Object3D; builder: Builder; mobile: boolean;
  player: { x: number; z: number; facing: number }; book: ExpeditionBook;
  busy: readonly Spot[]; roads?: ReadonlyArray<ReadonlyArray<readonly [number, number]>>;
  /** Si sale el chorro del extintor. */
  spraying: () => boolean;
  puff: (x: number, y: number, z: number, color: number, count: number) => void;
  sfx: (name: "pickup" | "clear" | "thud" | "click" | "splash", volume?: number) => void;
  toast: (text: string, tone: "good" | "info") => void;
  end: (kind: TrekKind, medal: 0 | 1 | 2 | 3, text: string) => void;
  random?: () => number;
  /** Confianza en la zona, de 0 a 4. */
  trust?: () => number;
  /** La pandilla que se esconde. Sin ella, no se ofrece jugar. */
  kids?: Gang;
}
export interface Gang { make: (i: number) => THREE.Group; /** Lo que dice al ser descubierto. */ line: (i: number) => string; animate: (i: number, walk: number, found: boolean, t: number) => void; clear: () => void }
export interface TrekOption { id: string; label: string; name: string; x: number; z: number; run: () => void }
interface Mark extends Spot { mesh: THREE.Group; done: boolean; seen: boolean; heat: number; bed?: boolean; /** Puesto en la fila de descubiertos. */ order?: number }

export class Expedition {
  kind: TrekKind | null = null;
  readonly plot: Spot[] | null;
  private group = new THREE.Group();
  private junk: Array<{ dispose(): void }> = [];
  private trash: Array<{ dispose(): void }> = [];
  private beds: THREE.Group[] = [];
  private marks: Mark[] = [];
  private left = 0;
  private seeds = 0;
  private thirsty = false;
  private work: { time: number; total: number; mark: Mark; run: () => void } | null = null;
  private beep = 0;
  private step = 0;
  /** Por dónde ha pasado quien busca: la fila de descubiertos va por ahí. */
  private trail: Spot[] = [];
  private card: ZoneTrek;

  constructor(private host: TrekHost) {
    this.card = TREKS[host.zone];
    this.group.userData.dynamic = true;
    host.world.add(this.group);
    this.plot = host.zone === "forest" ? null : gardenPlot(host.level, host.nav, host.busy, host.roads);
    this.dress();
  }
  get busy() { return !!this.work; }
  get doing() {
    const { work, kind } = this;
    if (!work || !kind) return null;
    const verb: Verb = this.thirsty ? "water" : ({ dig: "dig", garden: work.mark.bed === false ? "plant" : "pick", seek: "wave", gather: "pick", embers: "pour", hide: "wave" } as const)[kind];
    return { verb, time: work.time, span: work.total };
  }
  get pose() { return this.work ? { hold: true, dip: 0.14 + Math.sin(this.work.time * 9) * 0.09 } : null; }
  /** Qué se puede proponer aquí: sin sitio para el jardín, no se ofrece. */
  get kinds() { return treksOf(this.host.zone).filter((k) => (k !== "garden" || this.plot) && (k !== "hide" || this.host.kids)); }
  get full() { return this.host.book.planted(this.host.zone) >= BEDS; }
  private make(build: (g: THREE.Group) => void, list = this.trash) { const mesh = bakeProp(build, !this.host.mobile, (item) => list.push(item)); this.group.add(mesh); return mesh; }

  /** Los maceteros, con lo que ya se plantó en otras visitas. */
  private dress() {
    this.beds.forEach((b) => b.removeFromParent()); this.junk.forEach((j) => j.dispose()); this.junk = []; this.beds = [];
    const { builder: b, book, zone } = this.host, { petals: [one, two] } = this.card, soil = biomeOf(zone).dirt;
    this.plot?.forEach((at, i) => {
      const mesh = this.make((g) => {
        b.soft(g, 0, 0.13, 0, 0.92, 0.24, 0.72, "#a9794c", 0.04); b.soft(g, 0, 0.24, 0, 0.8, 0.05, 0.6, soil, 0.02);
        if (i < book.planted(zone)) for (let n = 0; n < 5; n++) {
          const x = (n % 3 - 1) * 0.26, z = n < 3 ? -0.13 : 0.15, h = 0.3 + (n * 7 % 3) * 0.05;
          b.cylinder(g, x, 0.24 + h / 2, z, 0.016, h, "#5f8a45"); b.soft(g, x + 0.06, 0.34, z, 0.13, 0.025, 0.06, "#79a857", 0.01);
          for (let p = 0; p < 5; p++) b.sphere(g, x + Math.cos(p * 1.257) * 0.075, 0.25 + h, z + Math.sin(p * 1.257) * 0.075, 0.058, n % 2 ? one : two, 0.6);
          b.sphere(g, x, 0.265 + h, z, 0.045, "#ffe08a");
        }
      }, this.junk);
      mesh.position.set(at.x, 0, at.z); this.beds.push(mesh);
    });
  }

  start(kind: TrekKind): boolean {
    this.stop();
    const { host } = this, { limit } = TREK[kind], spots = trekSize(kind, host.trust?.());
    this.thirsty = kind === "garden" && this.full;
    const places = this.thirsty ? this.plot! : (kind === "hide" ? hideSpots : trekSpots)(host.level, host.nav, spots, host.random);
    if (places.length < (this.thirsty ? BEDS : spots)) return false;
    this.kind = kind; this.left = this.thirsty ? WATERING : limit; this.seeds = 0; this.step = 0;
    this.marks = places.map(({ x, z }, i) => {
      const mesh = kind === "hide" ? host.kids!.make(i) : this.make((g) => this.prop(g, kind, i)); mesh.position.set(x, 0, z);
      if (kind === "hide") this.group.add(mesh);
      const seen = TREK[kind].see > 50; mesh.visible = seen || kind === "hide";
      return { x, z, mesh, done: false, seen, heat: 0, bed: true };
    });
    host.toast(trekHow(kind, this.thirsty, spots), "info");
    return true;
  }
  stop() {
    this.marks.forEach((m) => m.mesh.removeFromParent()); this.trash.forEach((t) => t.dispose());
    if (this.kind === "hide") this.host.kids?.clear();
    this.marks = []; this.trash = []; this.trail = []; this.work = null; this.kind = null;
  }
  private prop(g: THREE.Group, kind: TrekKind, i: number) {
    const { builder: b } = this.host, { shell, fruitColor, leaf, petals } = this.card;
    if (this.thirsty) { b.sphere(g, 0, 1.2, 0, 0.13, "#5fb8e0"); b.taper(g, 0, 1.36, 0, 0.1, 0.01, 0.2, "#5fb8e0", 10); }
    else if (kind === "dig") { b.sphere(g, 0, 0.02, 0, 0.55, "#8a6a48", 0.42); b.sphere(g, 0.28, 0.02, 0.2, 0.3, "#a17f58", 0.4); b.sphere(g, -0.1, 0.22, 0, 0.12, "#6f5338", 0.6); b.cylinder(g, 0.4, 0.4, -0.2, 0.025, 0.8, "#fff3da"); b.soft(g, 0.54, 0.7, -0.2, 0.28, 0.17, 0.02, "#e2574a", 0.008); }
    else if (kind === "garden") { b.soft(g, 0, 0.2, 0, 0.3, 0.36, 0.18, "#e6d3a4", 0.06); b.soft(g, 0, 0.4, 0, 0.2, 0.08, 0.12, "#b98a5a", 0.03); for (let p = 0; p < 5; p++) b.sphere(g, Math.cos(p * 1.257) * 0.07, 0.22 + Math.sin(p * 1.257) * 0.07, 0.1, 0.045, petals[0], 0.9); b.sphere(g, 0, 0.22, 0.11, 0.035, "#ffe08a"); }
    else if (kind === "seek") { b.sphere(g, 0, 0.26, 0, 0.27, shell, 0.92); for (const s of [-1, 1]) { b.sphere(g, s * 0.1, 0.34, 0.22, 0.065, "#ffffff"); b.sphere(g, s * 0.1, 0.34, 0.275, 0.035, "#24191a"); b.sphere(g, s * 0.13, 0.04, 0.06, 0.09, shell, 0.6); b.sphere(g, s * 0.17, 0.5, 0, 0.07, shell); } b.sphere(g, 0, 0.26, 0.27, 0.035, "#d9707f"); }
    else if (kind === "gather") { for (const [x, z, s] of [[-0.12, 0.05, 1], [0.12, 0.08, 0.9], [0, -0.1, 1.1]]) b.sphere(g, x, 0.17 * s, z, 0.13 * s, fruitColor, i % 2 ? 1.1 : 0.95); for (const s of [-1, 1]) b.soft(g, s * 0.14, 0.34, 0, 0.22, 0.03, 0.12, leaf, 0.012).rotation.z = s * 0.4; }
    else { b.cylinder(g, 0, 0.03, 0, 0.42, 0.05, "#3a3230"); for (let n = 0; n < 5; n++) { b.sphere(g, Math.cos(n * 1.26) * 0.2, 0.08, Math.sin(n * 1.26) * 0.2, 0.11, n % 2 ? "#2f2826" : "#ff7a2e", 0.7); } b.sphere(g, 0, 0.12, 0, 0.12, "#ffc23d", 0.8); b.cylinder(g, 0.1, 0.16, 0, 0.045, 0.6, "#5a4232").rotation.z = 1.2; }
  }

  private get done() { return this.marks.filter((m) => m.done).length; }
  /** Dónde está lo que falta, para la flecha: en lo escondido no hay ayuda. */
  get beacon(): Spot | null {
    if (!this.kind || this.kind === "dig" || this.kind === "seek" || this.kind === "hide") return null;
    if (this.kind === "garden" && !this.thirsty && this.marks.every((m) => m.done)) return this.plot![Math.min(BEDS - 1, this.host.book.planted(this.host.zone))];
    return this.nearest(this.marks.filter((m) => !m.done));
  }
  private nearest<T extends Spot>(list: readonly T[]): T | null { const { player: p } = this.host; let best: T | null = null, d = Infinity; for (const s of list) { const n = Math.hypot(s.x - p.x, s.z - p.z); if (n < d) { d = n; best = s; } } return best; }
  private get next(): Mark | null { return this.kind === "seek" ? this.marks[this.step] ?? null : this.nearest(this.marks.filter((m) => !m.done)); }
  get tracker(): string | null {
    const { kind, card } = this;
    if (!kind) return null;
    const next = this.next, far = next ? Math.hypot(next.x - this.host.player.x, next.z - this.host.player.z) : 0, clock = this.left > 0 ? ` · ${Math.ceil(this.left)} s` : "";
    if (this.thirsty) return `Regar: ${this.done} de ${BEDS}${clock}`;
    if (kind === "dig") return `Excavación ${this.done} de ${TREK.dig.spots}. Detector: ${warmth(far)}`;
    if (kind === "garden") return this.done < TREK.garden.spots ? `Semillas: ${this.done} de ${TREK.garden.spots}` : `A plantar en los maceteros: quedan ${this.seeds}`;
    if (kind === "seek") return `${card.hidden}, escondite ${this.step + 1} de ${TREK.seek.spots}: ${warmth(far)}`;
    if (kind === "hide") return `Escondidas: ${this.done} de ${this.marks.length}${clock}. Se oye reír: ${warmth(far)}`;
    return kind === "gather" ? `${card.fruit}: ${this.done} de ${this.marks.length}${clock}` : `Brasas: ${this.done} de ${this.marks.length}${clock}`;
  }

  options(): TrekOption[] {
    const { kind, host: { player, book, zone } } = this;
    if (!kind || this.work) return [];
    const near = (s: Spot) => Math.hypot(s.x - player.x, s.z - player.z) < 1.5, at = (label: string, name: string, s: Spot, run: () => void): TrekOption[] => [{ id: `trek-${kind}`, label, name, x: s.x, z: s.z, run }];
    if (kind === "garden" && !this.thirsty && this.seeds > 0) {
      const bed = this.plot![book.planted(zone)];
      // Vale cualquier macetero vacío del jardín: se llenan en orden.
      if (bed && this.plot!.some((s, i) => i >= book.planted(zone) && near(s))) return at(`Plantar ${this.card.plant.toLowerCase()}`, "Plantar", bed, () => this.toil({ ...bed, mesh: this.beds[0], done: false, seen: true, heat: 0, bed: false }, () => this.plantOne()));
    }
    const mark = this.nearest(this.marks.filter((m) => !m.done && m.seen && (kind !== "seek" || m === this.marks[this.step])));
    if (!mark || !near(mark) || kind === "gather") return [];
    const [label, name] = this.thirsty ? ["Regar", "Regar"] : { dig: ["Excavar", "Cavar"], garden: ["Recoger las semillas", "Semillas"], seek: ["¡Te encontré!", "Encontrar"], embers: [`Apagar: ${this.card.ember.toLowerCase()}`, "Apagar"], hide: ["¡Te vi!", "¡Te vi!"] }[kind];
    return at(label, name, mark, () => this.toil(mark, () => this.finish(mark)));
  }
  private toil(mark: Mark, run: () => void) {
    const { player } = this.host;
    player.facing = Math.atan2(mark.x - player.x, mark.z - player.z);
    this.work = { time: 0, total: this.kind ? TREK[this.kind].work : 1, mark, run };
  }
  private plantOne() {
    const { host } = this;
    host.book.plant(host.zone); this.seeds--; this.dress(); host.sfx("pickup", 0.7);
    const bed = this.plot![host.book.planted(host.zone) - 1]; host.puff(bed.x, 0.6, bed.z, 0x9fd97a, 10);
    if (this.seeds <= 0 || this.full) this.close(3, this.full ? `¡Jardín completo de ${this.card.plant.toLowerCase()}! Desde ahora se puede regar.` : `Quedaron plantadas. El jardín va en ${host.book.planted(host.zone)} de ${BEDS}.`);
  }
  private finish(mark: Mark) {
    const { host, kind, card } = this;
    mark.done = true; mark.mesh.visible = kind === "hide"; mark.order = this.done;
    if (kind === "dig") {
      const { id, fresh } = host.book.unearth(host.zone), relic = card.relics[id];
      host.sfx("pickup", 0.8); host.puff(mark.x, 0.4, mark.z, 0xcbb089, 12);
      host.toast(`${fresh ? "¡Pieza nueva! " : ""}${relic.name}. ${relic.line}`, "good");
    } else if (kind === "seek") {
      host.sfx("pickup", 0.8); host.puff(mark.x, 0.5, mark.z, 0xfff0c0, 12); host.toast(card.found[this.step % 3], "good"); this.step++;
    } else if (kind === "hide") { host.sfx("pickup", 0.8); host.puff(mark.x, 0.7, mark.z, 0xffd27a, 14); if (!this.marks.every((m) => m.done)) host.toast(host.kids!.line(this.marks.indexOf(mark)), "good");
    } else if (kind === "embers" || this.thirsty) { host.sfx("splash", 0.5); host.puff(mark.x, 0.4, mark.z, this.thirsty ? 0x8fd0f0 : 0xd8d4cc, 12); }
    else { host.sfx("pickup", 0.6); this.seeds++; host.puff(mark.x, 0.4, mark.z, 0xfff0c0, 8); if (this.marks.every((m) => m.done)) host.toast("Semillas listas. A los maceteros.", "info"); }
    if (kind !== "garden" || this.thirsty) if (this.marks.every((m) => m.done)) this.close(this.thirsty ? 3 : trekMedal(kind!, this.done, this.left, this.marks.length));
  }
  private close(medal: 0 | 1 | 2 | 3, text?: string) {
    const { kind, host, card } = this, done = this.done;
    const line = text ?? (this.thirsty ? "Jardín regado. Hasta las abejas saludan." : { dig: `Cinco puntos excavados. Colección: ${host.book.found(host.zone).length} de ${RELICS}.`, garden: "", seek: `${card.hidden}: tres escondites, tres veces descubierto.`, gather: `${card.fruit}: ${done} de ${this.marks.length}.`, embers: `Brasas apagadas: ${done} de ${this.marks.length}.`, hide: done === this.marks.length ? "¡Toda la pandilla en fila!" : `Descubriste a ${done} de ${this.marks.length}. El resto sale a cantar victoria.` }[kind!]);
    this.stop();
    host.end(kind!, medal, line);
  }

  update(dt: number) {
    const { host, kind, work } = this, { player } = host;
    if (!kind) return;
    if (work) {
      const before = work.time; work.time += dt;
      if (Math.floor(before / 0.4) !== Math.floor(work.time / 0.4)) { host.sfx(kind === "embers" || this.thirsty ? "splash" : "thud", 0.3); host.puff(work.mark.x, 0.3, work.mark.z, kind === "embers" || this.thirsty ? 0x9fd8f0 : 0xb8966a, 3); }
      if (work.time >= work.total) { this.work = null; work.run(); }
      return;
    }
    for (const m of this.marks) if (!m.done) {
      const d = Math.hypot(m.x - player.x, m.z - player.z);
      if (!m.seen && d < TREK[kind].see && (kind !== "seek" || m === this.marks[this.step])) { m.seen = true; m.mesh.visible = true; host.sfx("click", 0.8); host.puff(m.x, 0.3, m.z, 0xfff0c0, 6); }
      if (kind === "gather" && d < 1) { this.finish(m); if (!this.kind) return; }
      // El chorro también vale: de cerca y apuntando.
      if (kind === "embers" && d < 2.6 && host.spraying()) { const aim = Math.atan2(m.x - player.x, m.z - player.z) - player.facing; if (Math.cos(aim) > 0.6 && (m.heat += dt) > 0.7) { this.finish(m); if (!this.kind) return; } }
    }
    // El detector pita más seguido cuanto más cerca.
    if (kind === "hide") {
      const last = this.trail[0];
      if (!last || Math.hypot(last.x - player.x, last.z - player.z) > 0.25) { this.trail.unshift({ x: player.x, z: player.z }); this.trail.length = Math.min(this.trail.length, 40); }
      for (const m of this.marks) if (m.done) { const to = this.trail[Math.min(this.trail.length - 1, 3 * (m.order ?? 1))], d = Math.hypot(to.x - m.x, to.z - m.z), k = d > 0.05 ? Math.min(1, dt * 5.5 / Math.max(0.4, d)) : 0; m.x += (to.x - m.x) * k; m.z += (to.z - m.z) * k; m.heat = Math.min(1, d); }
      // La risa los delata: más seguida cuanto más cerca.
      const next = this.next; if (next && (this.beep -= dt) <= 0) { const d = Math.hypot(next.x - player.x, next.z - player.z); this.beep = Math.max(1.1, Math.min(4, d * 0.2)); if (d < 20) { host.sfx("click", Math.max(0.12, 0.5 - d * 0.02)); host.puff(next.x, 0.9, next.z, 0xffe7a8, 3); } }
    }
    if (kind === "dig" || kind === "seek") { const next = this.next; if (next && (this.beep -= dt) <= 0) { const d = Math.hypot(next.x - player.x, next.z - player.z); this.beep = Math.max(0.28, Math.min(2.6, d * 0.11)); if (d < 24) host.sfx("click", Math.max(0.1, 0.5 - d * 0.016)); } }
    if (this.left > 0 && (this.left -= dt) <= 0) { this.left = 0; const n = this.done; this.close(this.thirsty ? n >= 5 ? 2 : n >= 3 ? 1 : 0 : trekMedal(kind, n, 0, this.marks.length)); }
  }
  draw(t: number) {
    for (const m of this.marks) if (m.mesh.visible) {
      if (this.kind === "gather" || this.kind === "garden") { m.mesh.position.y = 0.08 + Math.sin(t * 2.6 + m.x) * 0.05; if (!this.thirsty) m.mesh.rotation.y = t * 0.8 + m.z; }
      else if (this.kind === "seek") { m.mesh.rotation.y = Math.atan2(this.host.player.x - m.x, this.host.player.z - m.z); m.mesh.position.y = Math.abs(Math.sin(t * 5)) * 0.08; }
      else if (this.kind === "hide") {
        const { player } = this.host, dx = player.x - m.x, dz = player.z - m.z, d = Math.hypot(dx, dz) || 1;
        // Se asoma de lado cada pocos segundos, y vuelve a esconderse.
        const peek = m.done ? 0 : Math.max(0, Math.sin(t * 1.5 + m.x * 3)) ** 6 * 0.5;
        m.mesh.position.set(m.x - dz / d * peek, 0, m.z + dx / d * peek);
        m.mesh.rotation.y = Math.atan2(dx, dz);
        this.host.kids?.animate(this.marks.indexOf(m), m.done ? m.heat * 4 : 0, m.done, t);
      } else if (this.kind === "embers") { m.mesh.scale.setScalar(1 - Math.min(0.5, m.heat)); if (Math.random() < 0.05) this.host.puff(m.x, 0.3, m.z, 0x9a938c, 1); }
    }
  }
  dispose() { this.stop(); this.junk.forEach((j) => j.dispose()); this.junk = []; this.group.removeFromParent(); }
}
