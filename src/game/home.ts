import type { FurnitureKind } from "./level";
import type { TokenId } from "./tokens";

/**
 * La cabaña del Centro: abandonada hasta que el bosque se fía de ti, después
 * una lista de materiales y, al repararla, una casa que se amuebla entera.
 */
export const HOME_KEY = "raton-bombero:home:v1";
/** Variantes de `lodge`: planta media, planta alta y subterráneo. */
export const HOME_MAIN = 3;
export const HOME_UPPER = 4;
export const HOME_CELLAR = 5;
export type HomeFloor = typeof HOME_MAIN | typeof HOME_UPPER | typeof HOME_CELLAR;
export const HOME_FLOORS: readonly HomeFloor[] = [HOME_MAIN, HOME_UPPER, HOME_CELLAR];
export const FLOOR_NAMES: Record<HomeFloor, string> = { [HOME_MAIN]: "Tu cabaña", [HOME_UPPER]: "Segundo piso", [HOME_CELLAR]: "Subterráneo" };
/** Puntos del Forestal, por focos y actividades, que hacen falta para que Anya confíe. */
export const REP_GOAL = 500;

export interface Part { id: string; token: TokenId; price: number; label: string; need: string; note: string }
export const PARTS: readonly Part[] = [
  { id: "vigas", token: "araucaria", price: 3, label: "Vigas de lenga", need: "vigas", note: "Secas dos inviernos. Aguantan nieve, viento y visitas." },
  { id: "tejas", token: "manzana", price: 3, label: "Tejuelas para el techo", need: "tejuelas", note: "De la poda del huerto. Aquí no se tira nada." },
  { id: "vidrios", token: "uva", price: 3, label: "Vidrios de ventana", need: "vidrios", note: "Fueron botellas. Con sol verás la casa un poco más alegre." },
  { id: "puerta", token: "zanahoria", price: 3, label: "Puerta con bisagras", need: "una puerta", note: "Era del granero. No chirría: saluda." },
  { id: "barniz", token: "caracol", price: 3, label: "Barniz de cera", need: "barniz", note: "Se pone despacito. Como todo lo bueno." },
  { id: "chimenea", token: "olla", price: 3, label: "Cañón de chimenea", need: "una chimenea", note: "Tira de maravilla. Límpialo cada otoño y no habrá sustos." },
  { id: "telas", token: "volantin", price: 3, label: "Telas para cortinas", need: "telas", note: "¡Sobraron de los volantines! Si hay viento, agarra la casa." },
  { id: "flores", token: "rosa", price: 3, label: "Jardineras con flores", need: "jardineras", note: "Riégalas y cuéntales cosas. Lo segundo es importante." },
  { id: "alarma", token: "mariquita", price: 3, label: "Detector de humo y extintor", need: "un detector de humo", note: "Lo primero de una casa. Antes que el sofá, incluso." },
];

export type Room = "cocina" | "baño" | "living" | "dormitorio" | "bodega" | "todo";
export interface Decor { id: string; kind: FurnitureKind; label: string; token: TokenId; price: number; w: number; d: number; h: number; variant?: number }
const decor = (id: string, kind: FurnitureKind, label: string, token: TokenId, price: number, [w, d, h]: [number, number, number], variant = 0): Decor => ({ id, kind, label, token, price, w, d, h, variant });
/** Todo lo que se puede comprar, por vecino. Lo interactivo funciona igual que en el resto del juego. */
export const DECOR: readonly Decor[] = [
  decor("chimenea", "fireplace", "Chimenea", "araucaria", 5, [2.1, 0.9, 1.85]), decor("litera", "bunk", "Litera", "araucaria", 4, [1.15, 2.3, 1.7]), decor("trofeos", "trophies", "Vitrina de trofeos", "araucaria", 3, [1.15, 0.45, 1.05]),
  decor("cocina", "counter", "Cocina de madera", "olla", 4, [2.2, 0.8, 0.9]), decor("nevera", "fridge", "Nevera", "olla", 3, [0.8, 0.8, 1.5]), decor("mesa", "table", "Mesa", "olla", 2, [1, 1, 0.5], 1),
  decor("barrica", "cask", "Barrica", "uva", 2, [0.95, 0.95, 1], 1), decor("pingpong", "pingpong", "Mesa de ping-pong", "uva", 6, [2.3, 1.25, 0.62]), decor("sillon", "chesterfield", "Sillón de cuero", "uva", 4, [1.7, 0.85, 0.85]),
  decor("planta", "plant", "Planta", "rosa", 2, [0.55, 0.55, 0.9], 2), decor("jardinera", "flowerbed", "Jardinera de interior", "rosa", 3, [1.6, 1.2, 0.7], 2), decor("te", "teaset", "Mesita de matcha", "rosa", 4, [1.1, 0.9, 0.6]),
  decor("estatua", "gold", "Figura dorada", "cobre", 6, [0.8, 0.75, 1.3], 2), decor("alfombra-cobre", "homerug", "Alfombra de cobre", "cobre", 3, [2.2, 1.6, 0.03], 2),
  decor("silla", "chair", "Silla", "zanahoria", 1, [0.5, 0.5, 0.5]), decor("caja", "crate", "Caja de la huerta", "zanahoria", 1, [0.9, 0.8, 0.7]), decor("mesa-larga", "table", "Mesa redonda grande", "zanahoria", 3, [1.4, 1.4, 0.6], 1),
  decor("estante", "shelf", "Estantería", "manzana", 2, [1.1, 0.4, 1.6]), decor("velador", "nightstand", "Mesita de noche", "manzana", 2, [0.62, 0.55, 0.52]), decor("catre", "cot", "Cama sencilla", "manzana", 3, [1.1, 2.1, 0.45]),
  decor("lampara", "lamp", "Lámpara", "caracol", 2, [0.45, 0.45, 1.25]), decor("terrario", "terrarium", "Terrario de caracoles", "caracol", 6, [1.75, 1, 1.15], 1), decor("alfombra", "homerug", "Alfombra de colores", "caracol", 2, [2.2, 1.6, 0.03]),
  decor("sofa", "sofa", "Sofá", "volantin", 3, [2, 0.9, 0.85]), decor("telescopio", "telescope", "Telescopio", "volantin", 6, [1.2, 1.2, 1.7]), decor("alfombra-prado", "homerug", "Alfombra de prado", "volantin", 2, [2.6, 1.8, 0.03], 1),
  decor("cama", "guestbed", "Cama grande", "mariquita", 5, [2, 2.3, 0.75]), decor("lavabo", "sink", "Lavabo", "mariquita", 2, [1.5, 0.5, 0.9]), decor("inodoro", "toilet", "Inodoro", "mariquita", 2, [0.5, 0.7, 0.85]), decor("banera", "bath", "Bañera", "mariquita", 4, [2.2, 1, 0.62]),
  decor("ducha", "shower", "Ducha", "tapa", 4, [1.04, 1, 2]), decor("corredora", "treadmill", "Cinta de correr", "tapa", 5, [0.8, 1.7, 1.2]), decor("pesas", "weights", "Pesas", "tapa", 4, [1.6, 0.55, 0.95]),
  decor("fogones", "stove", "Fogones de chef", "gorro", 5, [2.5, 0.9, 0.92]), decor("tapas", "lids", "Colgador de tapas", "gorro", 4, [1.8, 0.7, 1.75]), decor("cafe", "coffeebar", "Barra de café", "gorro", 5, [2.4, 0.8, 1]),
  decor("escritorio", "desk", "Computadora con juegos", "chip", 6, [2, 0.9, 0.78]), decor("piano", "piano", "Piano", "chip", 8, [1.6, 1.3, 0.95]),
  decor("yunque", "anvil", "Yunque", "lingote", 5, [1.4, 0.9, 1]), decor("armario", "suitrack", "Perchero de bombero", "lingote", 4, [1.8, 0.7, 1.75]),
];
export const findDecor = (id: string) => DECOR.find((d) => d.id === id);

export const WINDOW_STYLES = ["Clásica", "Cortinas rojas", "Cortinas verdes", "Redonda", "Con flores", "Postigos cerrados"] as const;

/** Un mueble puesto: `r` son cuartos de vuelta. */
export interface Placed { piece: string; floor: HomeFloor; x: number; z: number; r: number }
export type HomeStage = "wait" | "call" | "repair" | "home";
const whole = (n: unknown, top: number) => (typeof n === "number" && Number.isInteger(n) && n > 0 ? Math.min(top, n) : 0);

export class HomeBook {
  rep = 0;
  /** Puntos que había la última vez: solo lo nuevo suma reputación. */
  points = 0;
  asked = false;
  fixed = false;
  readonly parts = new Set<string>();
  /** Cuántos hay de cada mueble, puestos o en la caja. */
  readonly owned = new Map<string, number>();
  placed: Placed[] = [];
  readonly windows = new Map<string, number>();
  /** De qué planta se viene: decide dónde se aparece. No se guarda. */
  from: HomeFloor | null = null;

  constructor() { this.load(); }
  load() {
    this.rep = this.points = 0; this.asked = this.fixed = false; this.parts.clear(); this.owned.clear(); this.windows.clear(); this.placed = [];
    try {
      const raw = JSON.parse(localStorage.getItem(HOME_KEY) ?? "{}") as Record<string, unknown>;
      this.rep = whole(raw.rep, 1e6); this.points = whole(raw.points, 1e9); this.asked = raw.asked === true; this.fixed = raw.fixed === true;
      if (Array.isArray(raw.parts)) for (const id of raw.parts) if (PARTS.some((p) => p.id === id)) this.parts.add(id as string);
      for (const [id, n] of Object.entries((raw.owned ?? {}) as Record<string, unknown>)) if (findDecor(id) && whole(n, 99)) this.owned.set(id, whole(n, 99));
      for (const [id, n] of Object.entries((raw.windows ?? {}) as Record<string, unknown>)) if (whole(n, WINDOW_STYLES.length - 1)) this.windows.set(id, whole(n, WINDOW_STYLES.length - 1));
      if (Array.isArray(raw.placed)) for (const p of raw.placed as Placed[]) {
        if (p && findDecor(p.piece) && HOME_FLOORS.includes(p.floor) && Number.isFinite(p.x) && Number.isFinite(p.z) && this.spare(p.piece) > 0) this.placed.push({ piece: p.piece, floor: p.floor, x: p.x, z: p.z, r: Math.abs(Math.trunc(p.r) || 0) % 4 });
      }
    } catch { /* sin almacenamiento o dañado: se empieza de nuevo */ }
  }
  store() {
    try {
      localStorage.setItem(HOME_KEY, JSON.stringify({ rep: this.rep, points: this.points, asked: this.asked, fixed: this.fixed, parts: [...this.parts], owned: Object.fromEntries(this.owned), windows: Object.fromEntries(this.windows), placed: this.placed }));
    } catch { /* sin almacenamiento */ }
  }
  get stage(): HomeStage { return this.fixed ? "home" : this.asked ? "repair" : this.rep >= REP_GOAL ? "call" : "wait"; }
  get missing() { return PARTS.filter((p) => !this.parts.has(p.id)); }
  /** Apunta el saldo de puntos del Forestal. Devuelve true justo al llegar a la meta. */
  track(points: number): boolean {
    if (points === this.points) return false;
    const before = this.rep;
    this.rep += Math.max(0, points - this.points);
    this.points = points;
    this.store();
    return before < REP_GOAL && this.rep >= REP_GOAL;
  }
  spare(id: string) { return (this.owned.get(id) ?? 0) - this.placed.filter((p) => p.piece === id).length; }
  /** Lo que espera en la caja de mudanza. */
  get boxed() { return DECOR.filter((d) => this.spare(d.id) > 0); }
  gain(id: string) { this.owned.set(id, Math.min(99, (this.owned.get(id) ?? 0) + 1)); this.store(); }
  get name() { return this.fixed ? "Tu cabaña" : "Cabaña abandonada"; }
}
export const home = new HomeBook();
