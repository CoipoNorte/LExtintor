import type { Gear, Headgear, Outfit } from "./rabbitCast";

/**
 * El armario: ropa de la modista y diseños de botella de ExtintoresXL. Se paga
 * con monedas, que se ganan en todas partes. Vestirse no cambia lo que se puede
 * hacer, y el color de la botella sigue diciendo qué fuego apaga.
 */
export const WARDROBE_KEY = "raton-bombero:wardrobe:v1";
export type Rack = "verano" | "invierno" | "elegante" | "calle" | "mundo";
export const RACKS: Record<Rack, { label: string; note: string }> = {
  verano: { label: "Verano", note: "Tela clara, sombrero y agua a mano. El sol de mediodía también quema." },
  invierno: { label: "Invierno", note: "Abriga por capas y seca la ropa lejos de la estufa: a un metro, como mínimo." },
  elegante: { label: "Elegante", note: "Para el cine, para una cena o para regar las plantas con estilo." },
  calle: { label: "De la calle", note: "Cómoda para correr, cocinar y subir a los juegos. Bolsillos de verdad." },
  mundo: { label: "Bomberos del mundo", note: "Cada país tiene su uniforme. Lo de dentro es igual: gente que va cuando los demás salen." },
};
export type Hat = "casco" | "paja" | "gorro" | "jockey" | "boina" | "copa";
export interface Suit {
  id: string; rack: Rack; label: string; price: number; note: string;
  /** Tela, oscuro de la tela, ribete y pañuelo. */
  cloth: string; dark: string; trim: string; scarf: string;
  hat: Hat; hatColor: string; hatDark: string;
  /** Corte en personajes que no son Momo. */
  cut: Outfit; gear?: Gear[];
}
const suit = (rack: Rack, id: string, label: string, price: number, cut: Outfit, [cloth, dark, trim, scarf]: [string, string, string, string], hat: Hat, [hatColor, hatDark]: [string, string], note: string, gear?: Gear[]): Suit =>
  ({ rack, id, label, price, cut, cloth, dark, trim, scarf, hat, hatColor, hatDark, note, gear });
export const SUITS: readonly Suit[] = [
  suit("verano", "palmeras", "Camisa de palmeras", 20, "tropic", ["#3fb8a8", "#2c8f84", "#fff3b8", "#f2705a"], "paja", ["#f0d28a", "#c65f3f"], "Huele a protector solar y a vacaciones."),
  suit("verano", "marinero", "Marinero de costa", 24, "stripes", ["#f7f4ea", "#3f6fa8", "#3f6fa8", "#d9483b"], "boina", ["#3f6fa8", "#2c5486"], "Con esto dan ganas de recoger redes y botellas de la playa."),
  suit("verano", "sandia", "Conjunto sandía", 22, "dress", ["#ef6a6a", "#5fa04e", "#d8f0c4", "#5fa04e"], "paja", ["#f7e3a8", "#5fa04e"], "Fresco por fuera y sin pepitas por dentro."),
  suit("invierno", "chaleca", "Chaleca de lana", 24, "sweater", ["#b5533f", "#8a3b2c", "#fff1d8", "#f2c14e"], "gorro", ["#b5533f", "#fff4de"], "Tejida por alguien que cuenta puntos en voz alta."),
  suit("invierno", "nieve", "Parka de nieve", 32, "coat", ["#5f9fd0", "#3f78a8", "#ffffff", "#f2705a"], "gorro", ["#f2705a", "#ffffff"], "Con ella, el invierno es solo un paisaje."),
  suit("invierno", "poncho", "Poncho del sur", 28, "sweater", ["#7a4f8f", "#5a3870", "#f2c14e", "#e0705a"], "gorro", ["#5a3870", "#f2c14e"], "Lana de oveja contenta. Lo dijo la oveja."),
  suit("elegante", "gala", "Traje de gala", 45, "office", ["#2f3148", "#1f2033", "#f2e4c0", "#b8345e"], "copa", ["#2f3148", "#b8345e"], "Se saluda distinto con sombrero de copa.", ["bowtie"]),
  suit("elegante", "esmeralda", "Vestido esmeralda", 45, "dress", ["#2f8f6f", "#1f6b52", "#f2dca0", "#f2dca0"], "boina", ["#1f6b52", "#f2dca0"], "Gira una vez y verás por qué cuesta lo que cuesta."),
  suit("elegante", "jazz", "Noche de jazz", 40, "office", ["#8a3b4a", "#642836", "#f7d9a8", "#2f3148"], "jockey", ["#642836", "#8a3b4a"], "Suena a contrabajo aunque nadie toque.", ["tie"]),
  suit("calle", "patio", "Polerón de patio", 18, "sweater", ["#f2b52f", "#c98f1c", "#fff6e4", "#3f6f9a"], "jockey", ["#3f6f9a", "#2c5274"], "Aprobado para trepar, correr y mancharse."),
  suit("calle", "taller", "Overol de taller", 20, "overalls", ["#4f7fa8", "#365f84", "#ffe3a8", "#e0705a"], "jockey", ["#e0705a", "#b8503f"], "Trece bolsillos. En uno siempre hay una tuerca."),
  suit("calle", "huerta", "Ropa de huerta", 18, "overalls", ["#6f9c4e", "#4f7a3a", "#fff1c8", "#ef8a33"], "paja", ["#e8c878", "#6f9c4e"], "Para plantar árboles nativos, que beben poco y duran mucho."),
  suit("mundo", "chile", "Voluntario de Chile", 40, "turnout", ["#2f3f58", "#1f2c40", "#f5d25a", "#c9302c"], "casco", ["#c9302c", "#8f1f1c"], "Aquí son voluntarios: nadie cobra por ir. Van igual."),
  suit("mundo", "japon", "Brigada de Japón", 40, "turnout", ["#e0802f", "#b5601c", "#f7f4ea", "#2f3f58"], "casco", ["#e6edef", "#aeb8bd"], "Practican tanto los terremotos que evacúan en silencio."),
  suit("mundo", "alemania", "Cuerpo de Alemania", 40, "turnout", ["#26324a", "#192236", "#d8ec5a", "#d9402f"], "casco", ["#d8ec5a", "#a8bc30"], "Casco que brilla en la oscuridad y puntualidad de tren."),
  suit("mundo", "francia", "Zapadores de Francia", 40, "turnout", ["#2f3148", "#20223a", "#d9402f", "#d9402f"], "casco", ["#dfe6ea", "#c8a24a"], "Casco plateado: refleja el calor y todas las fotos."),
  suit("mundo", "brasil", "Bomberos de Brasil", 40, "turnout", ["#c98f2f", "#9a6a1c", "#fff6c8", "#2f8f5f"], "casco", ["#f2c62f", "#c99a1c"], "Cuidan selvas enteras. Un árbol en pie también apaga."),
  suit("mundo", "canada", "Bosques de Canadá", 40, "jumpsuit", ["#e8c02f", "#b8921c", "#c9302c", "#c9302c"], "casco", ["#f2f0ea", "#c9302c"], "Cortan franjas sin ramas para que el incendio no tenga por dónde pasar."),
];

export type Sticker = "raya" | "estrella" | "copihue" | "huella" | "lunar" | "copo" | "hoja" | "ola";
export interface Bottle { id: string; label: string; price: number; note: string; hoops: string[]; sticker: Sticker; ink: string; heart: string }
export const BOTTLES: readonly Bottle[] = [
  { id: "carrera", label: "De carrera", price: 15, note: "No corre más, pero lo parece.", hoops: ["#ffffff", "#2a2b30", "#ffffff"], sticker: "raya", ink: "#ffffff", heart: "#2a2b30" },
  { id: "huellas", label: "Huellitas", price: 15, note: "Pisadas de quien ayudó a pintarla.", hoops: ["#ffe3a8"], sticker: "huella", ink: "#fff6e4", heart: "#ffe3a8" },
  { id: "copihue", label: "Copihue", price: 22, note: "La flor de la selva húmeda, donde el agua hace su trabajo.", hoops: ["#5f9a5a", "#f7c9d6"], sticker: "copihue", ink: "#f2879a", heart: "#fff1b8" },
  { id: "noche", label: "Noche del desierto", price: 25, note: "Estrellas de verdad: se ven porque nadie dejó luces prendidas.", hoops: ["#3f4a8a", "#f5d25a"], sticker: "estrella", ink: "#ffe08a", heart: "#fffbe0" },
  { id: "lunares", label: "Lunares", price: 15, note: "Un clásico que no pasa de moda porque nunca estuvo.", hoops: ["#f7f4ea"], sticker: "lunar", ink: "#f7f4ea", heart: "#f7f4ea" },
  { id: "escarcha", label: "Escarcha", price: 22, note: "Da frío mirarla. Al fuego, también.", hoops: ["#bfe6f2", "#ffffff", "#bfe6f2"], sticker: "copo", ink: "#ffffff", heart: "#bfe6f2" },
  { id: "bosque", label: "Bosque nativo", price: 25, note: "Hojas de quillay, litre y peumo. Raíces que sujetan cerros.", hoops: ["#4f7a3a", "#a8cc7a"], sticker: "hoja", ink: "#a8cc7a", heart: "#e8f4c8" },
  { id: "marea", label: "Marea alta", price: 22, note: "Olas limpias, sin una sola bolsa.", hoops: ["#2f7fa8", "#8fdbe6"], sticker: "ola", ink: "#d8f4f8", heart: "#ffffff" },
];
export const findSuit = (id: string | null) => SUITS.find((s) => s.id === id) ?? null;
export const findBottle = (id: string | null) => BOTTLES.find((s) => s.id === id) ?? null;
/** Sombrero equivalente en quien no es Momo. */
export const HEADS: Record<Hat, Headgear> = { casco: "cap", paja: "straw", gorro: "beanie", jockey: "cap", boina: "beret", copa: "explorer" };
export const coinsText = (n: number) => `${n} ${n === 1 ? "moneda" : "monedas"}`;

export class Wardrobe {
  readonly owned = new Set<string>();
  suit: string | null = null;
  bottle: string | null = null;
  constructor() { this.load(); }
  load() {
    this.owned.clear(); this.suit = this.bottle = null;
    try {
      const raw = JSON.parse(localStorage.getItem(WARDROBE_KEY) ?? "{}") as Record<string, unknown>;
      if (Array.isArray(raw.owned)) for (const id of raw.owned) if (typeof id === "string" && (findSuit(id) || findBottle(id))) this.owned.add(id);
      if (typeof raw.suit === "string" && findSuit(raw.suit) && this.owned.has(raw.suit)) this.suit = raw.suit;
      if (typeof raw.bottle === "string" && findBottle(raw.bottle) && this.owned.has(raw.bottle)) this.bottle = raw.bottle;
    } catch { /* sin almacenamiento o dañado: armario vacío */ }
  }
  private store() { try { localStorage.setItem(WARDROBE_KEY, JSON.stringify({ owned: [...this.owned], suit: this.suit, bottle: this.bottle })); } catch { /* sin almacenamiento */ } }
  gain(id: string) { this.owned.add(id); this.wear(id); }
  /** Se pone lo que se tiene; si ya estaba puesto, se guarda. */
  wear(id: string) {
    if (!this.owned.has(id)) return;
    if (findSuit(id)) this.suit = this.suit === id ? null : id; else this.bottle = this.bottle === id ? null : id;
    this.store();
  }
  get dress(): Dress { return { suit: findSuit(this.suit), bottle: findBottle(this.bottle) }; }
}
export interface Dress { suit: Suit | null; bottle: Bottle | null }
export const wardrobe = new Wardrobe();
