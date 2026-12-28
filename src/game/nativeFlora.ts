import type * as THREE from "three";
import type { Builder } from "./builder";
import { treeFruit } from "./landFurniture";
import type { FurnitureDef, FurnitureKind, LevelDef } from "./level";

/**
 * Flora de Chile central. Los frutales se quedan donde estaban; todo lo demás
 * que crece suelto pasa a ser nativo, según la zona: boldos y docas en la
 * costa, espinos en el valle, quillayes y quiscos hacia la cordillera.
 * `variant` a partir de `NATIVE` dice qué especie es.
 */
export const NATIVE = 10;
export type FloraId = "quillay" | "peumo" | "boldo" | "espino" | "maiten" | "palma" | "patagua" | "litre" | "chagual" | "coiron" | "doca" | "quisco" | "ananuca" | "huilli" | "alstroemeria" | "azulillo" | "araucaria" | "lluvia";
export interface FloraKind { id: FloraId; name: string; latin: string; kind: FurnitureKind; variant: number; fact: string }
export const FLORA: readonly FloraKind[] = [
  { id: "quillay", name: "Quillay", latin: "Quillaja saponaria", kind: "tree", variant: 10, fact: "Su corteza hace espuma: fue jabón mucho antes que el jabón. Aguanta la sequía y le da flores a las abejas." },
  { id: "peumo", name: "Peumo", latin: "Cryptocarya alba", kind: "tree", variant: 11, fact: "Busca las quebradas húmedas. Sus frutos rojos se comen apenas entibiados en agua; si hierven, amargan." },
  { id: "boldo", name: "Boldo", latin: "Peumus boldus", kind: "tree", variant: 12, fact: "Una hoja basta para una agüita. Se saca una de cada rama, no la rama entera: crece muy lento." },
  { id: "espino", name: "Espino", latin: "Vachellia caven", kind: "tree", variant: 13, fact: "En invierno se llena de aromos amarillos. Tanto se cortó para hacer carbón que hoy se le vuelve a plantar." },
  { id: "maiten", name: "Maitén", latin: "Maytenus boaria", kind: "tree", variant: 14, fact: "Sus ramas cuelgan como flequillo y dan la mejor sombra del valle. Un árbol así refresca una calle entera." },
  { id: "palma", name: "Palma chilena", latin: "Jubaea chilensis", kind: "tree", variant: 15, fact: "Vive cientos de años y tarda décadas en dar sus primeros coquitos. Quien planta una, la planta para otros." },
  { id: "patagua", name: "Patagua", latin: "Crinodendron patagua", kind: "tree", variant: 16, fact: "Si ves una, hay agua cerca. Sus campanitas blancas caen al arroyo y sus raíces sujetan la orilla." },
  { id: "litre", name: "Litre", latin: "Lithraea caustica", kind: "tree", variant: 17, fact: "Se saluda de lejos: tocarlo puede dar una alergia muy fea en la piel. Ni leña ni bastón: su humo también irrita." },
  { id: "chagual", name: "Chagual", latin: "Puya chilensis", kind: "undergrowth", variant: 10, fact: "Un plumero gigante con hojas como serrucho. Las aves beben de sus flores y salen con el copete lleno de polen." },
  { id: "coiron", name: "Coirón", latin: "Festuca y parientes", kind: "undergrowth", variant: 11, fact: "Pasto duro de cordillera. Parece poca cosa, pero sus raíces evitan que el cerro se venga abajo con la lluvia." },
  { id: "doca", name: "Doca", latin: "Carpobrotus chilensis", kind: "undergrowth", variant: 12, fact: "Alfombra las dunas y no deja que el viento se lleve la arena. Por eso se camina por la pasarela, no por encima." },
  { id: "quisco", name: "Quisco", latin: "Leucostele chiloensis", kind: "rock", variant: 10, fact: "Le gusta la ladera que mira al sol. Guarda agua por dentro, así que en un incendio cuece antes que arder." },
  { id: "ananuca", name: "Añañuca", latin: "Phycella cyrtanthoides", kind: "flower", variant: 10, fact: "Duerme bajo tierra hecha un bulbo y despierta con la lluvia. Si la arrancas, no hay próxima primavera." },
  { id: "huilli", name: "Huilli", latin: "Leucocoryne ixioides", kind: "flower", variant: 11, fact: "Tan delicado como lo ves, y la hoja cortada huele a ajo. Mejor mirarlo: así también lo ve quien viene detrás." },
  { id: "alstroemeria", name: "Alstroemeria", latin: "Alstroemeria ligtu", kind: "flower", variant: 12, fact: "Las rayitas de sus pétalos son señales de tránsito para los abejorros: por aquí, al néctar." },
  { id: "azulillo", name: "Azulillo", latin: "Pasithea caerulea", kind: "flower", variant: 13, fact: "Un puñado de estrellas azules. Aparece en los cerros en primavera y a mediodía está en su mejor momento." },
  { id: "araucaria", name: "Araucaria", latin: "Araucaria araucana", kind: "araucaria", variant: 0, fact: "Es Monumento Natural y puede pasar los mil años. Si recoges piñones, deja: los necesitan el choroy y el próximo bosque." },
  { id: "lluvia", name: "Jardín de lluvia", latin: "Hecho entre vecinos", kind: "undergrowth", variant: -1, fact: "El cemento no bebe. Este hoyo con plantas recibe el agua de la vereda, la limpia y la guarda bajo tierra. Cero charcos." },
];
export const floraKind = (id: FloraId) => FLORA.find((f) => f.id === id)!;

/** Letrero junto a un ejemplar. */
export interface FloraSign { id: FloraId; x: number; z: number }
/** Jardín de lluvia: hondonada con plantas al lado del pavimento. */
export interface RainGarden { x: number; z: number; r: number }

type Mix = Partial<Record<FloraId, number>>;
interface Habitat { trees: Mix; low: Mix; cactus: number; flowers: Mix; signs: FloraId[] }
const VALLEY: Omit<Habitat, "signs"> = { trees: { espino: 3, quillay: 3, maiten: 2, litre: 1, peumo: 1, boldo: 1 }, low: { coiron: 2, chagual: 1 }, cactus: 0.16, flowers: { ananuca: 2, huilli: 2, alstroemeria: 2, azulillo: 1 } };
const HILLS: Omit<Habitat, "signs"> = { trees: { quillay: 3, peumo: 3, litre: 2, espino: 1, boldo: 1 }, low: { coiron: 3, chagual: 2 }, cactus: 0.32, flowers: { alstroemeria: 3, huilli: 1, ananuca: 2, azulillo: 1 } };
/** Qué crece en cada mapa y qué letreros tiene. Entre todos están las dieciocho fichas. */
export const FLORA_HABITATS: Record<string, Habitat> = {
  forest: { trees: { peumo: 3, quillay: 2, boldo: 2, maiten: 1 }, low: { coiron: 1 }, cactus: 0, flowers: { alstroemeria: 2, huilli: 2, azulillo: 1 }, signs: ["peumo", "boldo", "huilli"] },
  centro: { trees: { maiten: 3, quillay: 3, palma: 1, peumo: 1 }, low: { coiron: 1 }, cactus: 0, flowers: { alstroemeria: 3, azulillo: 2, ananuca: 1 }, signs: ["maiten", "quillay", "lluvia"] },
  gasolinera: { ...VALLEY, signs: ["espino", "ananuca", "lluvia"] },
  cocina: { ...VALLEY, trees: { boldo: 3, peumo: 2, quillay: 2, maiten: 2, palma: 1 }, signs: ["boldo", "palma", "alstroemeria"] },
  laboratorio: { ...VALLEY, trees: { litre: 2, maiten: 2, quillay: 2, espino: 2, boldo: 1 }, signs: ["litre", "azulillo", "lluvia"] },
  servidores: { ...HILLS, signs: ["quisco", "coiron", "quillay"] },
  fundidora: { ...HILLS, signs: ["litre", "chagual", "espino"] },
  playa: { trees: { palma: 3, boldo: 3, litre: 1, maiten: 1 }, low: { doca: 4, chagual: 1 }, cactus: 0.2, flowers: { azulillo: 3, huilli: 2, ananuca: 1 }, signs: ["doca", "palma", "azulillo"] },
  represa: { ...HILLS, trees: { peumo: 3, quillay: 2, patagua: 2, litre: 1 }, signs: ["patagua", "quisco", "chagual"] },
  reserva: { trees: {}, low: { coiron: 2 }, cactus: 0, flowers: { alstroemeria: 3, huilli: 1 }, signs: ["araucaria", "coiron", "alstroemeria"] },
};

function draw(mix: Mix, k: number): FloraId | null {
  const all = Object.entries(mix) as Array<[FloraId, number]>;
  let at = k * all.reduce((sum, [, n]) => sum + n, 0);
  for (const [id, n] of all) if ((at -= n) < 0) return id;
  return null;
}
export interface FloraGround {
  /** Metros al camino y al agua más cercanos. */
  path: (x: number, z: number) => number; water: (x: number, z: number) => number;
  /** Losas o asfalto a un paso. */
  paved: (x: number, z: number) => boolean;
  /** Gente, puertas y cosas que se usan. */
  busy: ReadonlyArray<{ x: number; z: number }>;
  free: (x: number, z: number, r: number) => boolean;
  rng: () => number;
}
/** Hileras de árboles: frente a los locales y a los dos lados de la avenida. */
const STREET_ROWS = [-12, -2.4, 10.4, 17.7];
const LOOSE = new Set<FurnitureKind>(["tree", "rock", "undergrowth", "flower", "pine"]);
/** Vuelve nativo lo que crece suelto y reparte letreros y jardines de lluvia. No mueve nada de sitio. */
export function plantNatives(level: LevelDef, zone: string, g: FloraGround) {
  const home = FLORA_HABITATS[zone];
  if (!home) return;
  const { rng } = g;
  for (const f of level.furniture) {
    if (!LOOSE.has(f.kind) || f.burnable) continue;
    const k = rng(), k2 = rng();
    let id: FloraId | null = null;
    if (f.kind === "tree" && treeFruit(f, level.seed) === null) id = zone !== "reserva" && g.water(f.x, f.z) < 3.2 && k2 < 0.75 ? "patagua" : draw(home.trees, k);
    else if (f.kind === "undergrowth" && k2 < 0.45) id = draw(home.low, k);
    else if (f.kind === "flower" && k2 < 0.85) id = draw(home.flowers, k);
    else if (f.kind === "rock" && k2 < home.cactus && g.path(f.x, f.z) > 1.7) id = "quisco";
    if (!id) continue;
    f.variant = floraKind(id).variant;
    // La palma asoma por encima de todas; el espino se queda bajo y ancho.
    if (id === "palma") f.h *= 1.35; else if (id === "espino" || id === "litre") f.h *= 0.86; else if (id === "quisco") f.h = 1.5 + k * 0.7;
  }
  // En el Centro, árboles de vereda: cada uno en su alcorque, a paso de sombra.
  if (zone === "centro") {
    const put: Array<{ x: number; z: number }> = [];
    for (const row of STREET_ROWS) for (let x = 6 - level.width / 2; x < level.width / 2 - 6; x += 1.1) {
      if (put.some((p) => Math.hypot(p.x - x, p.z - row) < 7) || g.busy.some((p) => Math.hypot(p.x - x, p.z - row) < 2.3) || !g.free(x, row, 1.15)) continue;
      const id = draw(home.trees, rng())!;
      put.push({ x, z: row });
      level.furniture.push({ id: `street-${put.length}`, kind: "tree", x, z: row, w: 0.8 + rng() * 0.2, d: 0.9, h: (3 + rng() * 0.6) * (id === "palma" ? 1.35 : 1), rot: 0, room: 0, burnable: false, variant: floraKind(id).variant });
    }
  }
  const signs: FloraSign[] = [], rain: RainGarden[] = [];
  const near = (list: ReadonlyArray<{ x: number; z: number }>, x: number, z: number, r: number) => list.some((p) => Math.hypot(p.x - x, p.z - z) < r);
  const half = level.width / 2 - 4, z0 = (level.centerZ ?? 0) - level.depth / 2 + 4;
  if (zone !== "forest" && zone !== "reserva") for (let i = 0; i < 1400 && rain.length < 5; i++) {
    const x = (rng() * 2 - 1) * half, z = z0 + rng() * (level.depth - 8), far = g.path(x, z);
    if (far < 1.9 || far > 3.4 || !g.paved(x, z) || g.water(x, z) < 2.4 || near(g.busy, x, z, 2.6) || near(rain, x, z, 13) || !g.free(x, z, 1.25)) continue;
    rain.push({ x, z, r: 1.2 });
  }
  if (rain.length) {
    level.furniture = level.furniture.filter((f) => f.kind !== "undergrowth" && f.kind !== "flower" || !near(rain, f.x, f.z, 1.6));
    rain.forEach((r, i) => { for (let k = 0; k < 7; k++) {
      const a = k * 2.4 + i, d = 0.24 + (k % 3) * 0.28, flower = k % 3 === 1;
      level.furniture.push({ id: `rain-${i}-${k}`, kind: flower ? "flower" : "undergrowth", x: r.x + Math.cos(a) * d, z: r.z + Math.sin(a) * d, w: flower ? 0.6 : 0.8, d: flower ? 0.6 : 0.8, h: flower ? 0.34 : 0.42, rot: a, room: 0, burnable: false, variant: flower ? 10 + (i + k) % 4 : 11 });
    } });
  }
  /** Paso hacia el camino desde un punto. */
  const toPath = (x: number, z: number, step: number) => {
    let best = { x, z, d: Infinity };
    for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, p = { x: x + Math.cos(a) * step, z: z + Math.sin(a) * step }, d = g.path(p.x, p.z); if (d < best.d) best = { ...p, d }; }
    return best;
  };
  // El jardín de lluvia tiene pocos sitios donde ir: elige primero.
  for (const id of [...home.signs].sort((p, q) => Number(q === "lluvia") - Number(p === "lluvia"))) {
    const kind = floraKind(id);
    const pool = id === "lluvia" ? rain.map((r) => ({ f: null, ...r })) : level.furniture.filter((f) => f.kind === kind.kind && f.variant !== 9 && !f.burnable && (f.kind !== "tree" || treeFruit(f, level.seed) === null)).map((f) => ({ f, x: f.x, z: f.z, r: 0 }));
    // Primero los que ya son de esa especie; si ninguno sirve, se planta uno.
    const own = (f: FurnitureDef | null) => !f || f.variant === kind.variant || id === "araucaria" ? 0 : 1;
    const from = rng() * 6.28, turn = (p: { x: number; z: number }) => (Math.atan2(p.z, p.x) + from + 12.57) % 6.28;
    let best: { sign: FloraSign; f: FurnitureDef | null; score: number } | null = null;
    for (const { f, x, z } of pool) {
      const far = g.path(x, z);
      const street = !!f?.id.startsWith("street-");
      if (!street && far > (id === "araucaria" ? 7 : 4.4) || Math.abs(x) > half || z < z0 || z > z0 + level.depth - 8) continue;
      const at = street ? { x: x + 0.95, z: z + 0.3, d: 1 } : toPath(x, z, id === "araucaria" ? 1.9 : id === "lluvia" ? 1.45 : 0.95);
      if (at.d < 0.55 || near(g.busy, at.x, at.z, 2) || near(signs, at.x, at.z, 16) || g.water(at.x, at.z) < 0.5 || !g.free(at.x, at.z, 0.12)) continue;
      const score = own(f) * 100 + (street ? 0 : far * 0.6) + turn({ x, z });
      if (!best || score < best.score) best = { sign: { id, x: at.x, z: at.z }, f, score };
    }
    if (!best) continue;
    if (best.f && id !== "araucaria" && best.f.variant !== kind.variant) { best.f.variant = kind.variant; if (id === "quisco") best.f.h = 1.8; }
    signs.push(best.sign);
  }
  level.flora = signs; level.rain = rain;
}

type Roll = (salt: number) => number;
type Grow = (b: Builder, g: THREE.Object3D, f: FurnitureDef, roll: Roll) => void;
const TREES: Record<number, Grow> = {
  // Quillay: fuste gris, copa ovalada y brillante con estrellitas blancas.
  10: (b, g, f, roll) => {
    const r = f.w * 1.02, h = f.h;
    b.taper(g, 0, h * 0.34, 0, 0.17 + f.w * 0.04, 0.1, h * 0.68, "#8a7d70", 9);
    b.taper(g, 0.16, h * 0.55, 0.05, 0.07, 0.05, h * 0.3, "#7a6d61", 6).rotation.z = -0.5;
    b.sphere(g, 0, h * 0.74, 0, r * 0.88, "#4c7a45", 1.12); b.sphere(g, r * 0.42, h * 0.62, r * 0.36, r * 0.52, "#5d8d50", 0.95); b.sphere(g, -r * 0.34, h * 0.94, r * 0.2, r * 0.56, "#6fa05c", 0.95);
    for (let i = 0; i < 9; i++) { const a = roll(i) * 2.6 - 0.5, y = 0.6 + roll(i + 20) * 0.42; b.sphere(g, Math.sin(a) * r * 0.93, h * y, Math.cos(a) * r * 0.9, 0.055, "#f4f0d8", 0.6); }
  },
  // Peumo: copa baja, densa y oscura, con frutos rojos.
  11: (b, g, f, roll) => {
    const r = f.w * 1.08, h = f.h;
    b.taper(g, 0, h * 0.26, 0, 0.2, 0.13, h * 0.52, "#7b6552", 9);
    b.sphere(g, 0, h * 0.66, 0, r, "#35613a", 0.98); b.sphere(g, r * 0.46, h * 0.84, r * 0.12, r * 0.58, "#437546", 0.9); b.sphere(g, -r * 0.5, h * 0.55, r * 0.34, r * 0.55, "#3c6b3f", 0.85);
    for (let i = 0; i < 9; i++) { const a = roll(i) * 2.8 - 0.6, y = 0.48 + roll(i + 20) * 0.32; b.sphere(g, Math.sin(a) * r * 0.98, h * y, Math.cos(a) * r * 0.98, 0.065, "#d9433a", 1.15); }
  },
  // Boldo: varios troncos desde el suelo y copa gris verdosa, redonda.
  12: (b, g, f) => {
    const r = f.w * 1.05, h = f.h * 0.9;
    for (const [a, t] of [[0.4, 0.16], [2.5, 0.2], [4.6, 0.18]]) b.taper(g, Math.cos(a) * 0.15, h * 0.26, Math.sin(a) * 0.15, 0.1, 0.07, h * 0.54, "#7d7062", 7).rotation.set(Math.sin(a) * t, 0, -Math.cos(a) * t);
    b.sphere(g, 0, h * 0.68, 0, r, "#5f8262", 0.86); b.sphere(g, r * 0.55, h * 0.6, r * 0.3, r * 0.58, "#7a9c78", 0.9); b.sphere(g, -r * 0.45, h * 0.78, r * 0.3, r * 0.56, "#6d9070", 0.9); b.sphere(g, r * 0.1, h * 0.95, -r * 0.1, r * 0.5, "#86a883", 0.8);
  },
  // Espino: tronco torcido y copa plana, encendida de aromos.
  13: (b, g, f, roll) => {
    const r = f.w * 1.25, h = f.h;
    b.taper(g, 0, h * 0.25, 0, 0.17, 0.12, h * 0.5, "#574639", 8).rotation.z = 0.08;
    for (const a of [0.3, 2.3, 4.3]) b.taper(g, Math.cos(a) * r * 0.32, h * 0.62, Math.sin(a) * r * 0.32, 0.08, 0.04, h * 0.46, "#66523f", 6).rotation.set(Math.sin(a) * 0.62, 0, -Math.cos(a) * 0.62);
    for (const [x, y, z, s, c] of [[0, 0.88, 0, 0.72, "#86a05a"], [0.62, 0.8, 0.24, 0.5, "#94ad64"], [-0.58, 0.82, 0.3, 0.52, "#7a9551"], [0.02, 0.8, -0.6, 0.5, "#7a9551"]] as const) b.sphere(g, x * r, h * y, z * r, s * r, c, 0.42);
    for (let i = 0; i < 13; i++) { const a = roll(i) * 6.28, d = Math.sqrt(roll(i + 20)) * 0.68; b.sphere(g, Math.cos(a) * d * r, h * 0.88 + r * 0.31 * Math.sqrt(1 - (d / 0.72) ** 2), Math.sin(a) * d * r, 0.085, i % 3 ? "#f2b632" : "#ffd45e", 0.9); }
  },
  // Maitén: copa clara y ramas que cuelgan.
  14: (b, g, f, roll) => {
    const r = f.w * 1.05, h = f.h;
    b.taper(g, 0, h * 0.34, 0, 0.16, 0.1, h * 0.68, "#8d8274", 9);
    b.sphere(g, 0, h * 0.84, 0, r * 0.94, "#84b05a", 0.72); b.sphere(g, r * 0.35, h * 0.95, r * 0.2, r * 0.55, "#9cc56c", 0.8);
    for (let i = 0; i < 13; i++) { const a = (i / 13) * 6.28, long = h * (0.36 + roll(i) * 0.16), tip = b.taper(g, Math.cos(a) * r * 0.86, h * 0.8 - long / 2, Math.sin(a) * r * 0.86, 0.045, 0.16, long, i % 3 ? "#8fbb62" : "#78a451", 6); tip.rotation.set(-Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1); }
  },
  // Palma chilena: tronco gris y panzón, plumero de hojas y racimo de coquitos.
  15: (b, g, f, roll) => {
    const h = f.h, top = h * 0.76, r = 0.28;
    b.taper(g, 0, top * 0.28, 0, r * 0.9, r * 1.08, top * 0.56, "#a39a8c", 12); b.taper(g, 0, top * 0.76, 0, r * 1.08, r * 0.62, top * 0.48, "#978d7f", 12);
    for (let i = 1; i < 6; i++) b.cylinder(g, 0, top * i * 0.16, 0, r * (i > 3 ? 0.97 : 1.05), 0.035, "#857b6e");
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4 + roll(1), low = i % 2, c = Math.cos(a), s = Math.sin(a), long = f.w * (low ? 1.15 : 1.3), t = low ? 1.25 : 0.72, green = i % 3 ? "#5f8a4a" : "#74a058";
      const base = b.taper(g, c * Math.sin(t) * long * 0.45, top + Math.cos(t) * long * 0.45, s * Math.sin(t) * long * 0.45, 0.05, 0.17, long, green, 5); base.rotation.order = "YXZ"; base.rotation.set(0, -a, -t);
      const end = b.taper(g, c * (Math.sin(t) * long + 0.24), top + Math.cos(t) * long - 0.14, s * (Math.sin(t) * long + 0.24), 0.17, 0.01, 0.62, green, 5); end.rotation.order = "YXZ"; end.rotation.set(0, -a, -t - 0.95);
    }
    for (let i = 0; i < 6; i++) b.sphere(g, 0.24 + (i % 2) * 0.09, top - 0.06 - Math.floor(i / 2) * 0.1, 0.22 + (i % 3) * 0.05, 0.06, "#e0a53c");
  },
  // Patagua: copa amplia y oscura con campanitas blancas.
  16: (b, g, f, roll) => {
    const r = f.w * 1.14, h = f.h;
    b.taper(g, -0.1, h * 0.3, 0, 0.17, 0.11, h * 0.62, "#6f6156", 8).rotation.z = 0.1; b.taper(g, 0.18, h * 0.3, 0.08, 0.11, 0.08, h * 0.6, "#7d6e62", 7).rotation.z = -0.22;
    b.sphere(g, 0, h * 0.76, 0, r, "#3f7050", 0.72); b.sphere(g, r * 0.6, h * 0.7, r * 0.25, r * 0.55, "#4f8560", 0.8); b.sphere(g, -r * 0.5, h * 0.88, r * 0.2, r * 0.56, "#5a916a", 0.75);
    for (let i = 0; i < 10; i++) { const a = roll(i) * 2.8 - 0.6, y = 0.52 + roll(i + 20) * 0.2; b.taper(g, Math.sin(a) * r * 0.98, h * y, Math.cos(a) * r * 0.98, 0.06, 0.02, 0.11, "#fffaf0", 7); }
  },
  // Litre: compacto, azulado, de hojas tiesas.
  17: (b, g, f, roll) => {
    const r = f.w * 0.98, h = f.h;
    b.taper(g, 0, h * 0.28, 0, 0.15, 0.1, h * 0.56, "#5f554c", 8);
    b.sphere(g, 0, h * 0.7, 0, r, "#4a6d5c", 0.94); b.sphere(g, r * 0.4, h * 0.88, r * 0.2, r * 0.6, "#5c8270", 0.9);
    for (let i = 0; i < 7; i++) { const a = roll(i) * 2.8 - 0.6, y = 0.55 + roll(i + 20) * 0.36; b.sphere(g, Math.sin(a) * r * 0.95, h * y, Math.cos(a) * r * 0.95, 0.1, i % 2 ? "#c98a4a" : "#6f9680", 0.7); }
  },
};
const LOW: Record<number, Grow> = {
  // Chagual: roseta de espadas y la vara florida.
  10: (b, g, f, roll) => {
    for (let i = 0; i < 12; i++) { const a = i * 2.4, t = 0.5 + (i % 3) * 0.3; b.taper(g, Math.cos(a) * 0.2, 0.16, Math.sin(a) * 0.2, 0.045, 0.004, 0.5, i % 2 ? "#8aa07c" : "#738b69", 4).rotation.set(Math.sin(a) * t, 0, -Math.cos(a) * t); }
    if (roll(3) > 0.55) return;
    const h = 1.15 + f.w * 0.25;
    b.taper(g, 0, h * 0.5, 0, 0.035, 0.025, h, "#7d6a4c", 6);
    for (let i = 0; i < 9; i++) b.sphere(g, Math.cos(i * 2.4) * 0.09, h * (0.66 + i * 0.045), Math.sin(i * 2.4) * 0.09, 0.085, i % 2 ? "#c9d65a" : "#a9bf4e", 1.1);
  },
  // Coirón: mata dorada que se abre.
  11: (b, g, f) => { for (let i = 0; i < 13; i++) { const a = i * 2.4, t = 0.12 + (i % 4) * 0.15, h = f.h * (1.35 - (i % 3) * 0.2); b.taper(g, Math.cos(a) * h * t * 0.5, h / 2, Math.sin(a) * h * t * 0.5, 0.028, 0.003, h, ["#d8bd72", "#c4a65c", "#a9a860"][i % 3], 4).rotation.set(Math.sin(a) * t, 0, -Math.cos(a) * t); } },
  // Doca: alfombra carnosa con flores fucsias.
  12: (b, g, f, roll) => {
    for (let i = 0; i < 11; i++) { const a = i * 2.4, d = f.w * 0.13 * Math.sqrt(i); b.taper(g, Math.cos(a) * d, 0.07, Math.sin(a) * d, 0.045, 0.02, 0.17, i % 3 ? "#6f9a5a" : "#a97a55", 5).rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); }
    for (let i = 0; i < 3; i++) { const a = roll(i) * 6.28, d = f.w * 0.26; b.taper(g, Math.cos(a) * d, 0.17, Math.sin(a) * d, 0.02, 0.085, 0.05, "#e0559a", 10); b.sphere(g, Math.cos(a) * d, 0.2, Math.sin(a) * d, 0.03, "#ffe08a", 0.6); }
  },
};
const PETALS: Record<number, Grow> = {
  10: (b, g, f) => stems(b, g, f, 4, (x, y, z, i) => { const m = b.taper(g, x, y, z, 0.018, 0.07, 0.15, i % 2 ? "#e2452f" : "#f0633c", 6); m.rotation.z = i % 2 ? 0.7 : -0.7; }),
  11: (b, g, f) => stems(b, g, f, 5, (x, y, z) => { for (let k = 0; k < 6; k++) b.sphere(g, x + Math.cos(k * 1.047) * 0.042, y, z + Math.sin(k * 1.047) * 0.042, 0.028, k % 2 ? "#f6f2ff" : "#d9ccf2", 0.45); b.sphere(g, x, y + 0.012, z, 0.018, "#f2d85c"); }),
  12: (b, g, f) => stems(b, g, f, 4, (x, y, z, i) => { for (let k = 0; k < 5; k++) b.sphere(g, x + Math.cos(k * 1.257) * 0.048, y, z + Math.sin(k * 1.257) * 0.048, 0.036, k === 2 ? "#ffe08a" : i % 2 ? "#f0899a" : "#f7a9a2", 0.6); b.sphere(g, x, y - 0.01, z, 0.025, "#b8405a"); }),
  13: (b, g, f) => stems(b, g, f, 5, (x, y, z) => { for (let k = 0; k < 6; k++) b.sphere(g, x + Math.cos(k * 1.047) * 0.04, y, z + Math.sin(k * 1.047) * 0.04, 0.024, "#4f7fd6", 0.45); b.sphere(g, x, y + 0.014, z, 0.016, "#ffe27a"); }),
};
function stems(b: Builder, g: THREE.Object3D, f: FurnitureDef, count: number, bloom: (x: number, y: number, z: number, i: number) => void) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * 6.28 + f.variant, d = f.w * 0.3, h = f.h * (1.25 - (i % 2) * 0.3), x = Math.cos(a) * d, z = Math.sin(a) * d;
    b.taper(g, x, h * 0.46, z, 0.012, 0.01, h * 0.92, "#5f8a4a", 4); bloom(x, h * 0.95, z, i);
  }
  for (let k = 0; k < 3; k++) b.taper(g, Math.cos(k * 2.1) * 0.06, 0.08, Math.sin(k * 2.1) * 0.06, 0.02, 0.004, 0.2, "#6f9a4c", 4).rotation.set(Math.sin(k * 2.1) * 0.6, 0, -Math.cos(k * 2.1) * 0.6);
}
/** Quisco sobre su roca, a veces con las flores rojas del quintral. */
const quisco: Grow = (b, g, f, roll) => {
  const h = f.h, arms: Array<[number, number, number, number]> = [[0, 0, h, 0.15], [0.24, 0.1, h * 0.68, 0.12], [-0.2, 0.16, h * 0.5, 0.115]];
  b.taper(g, 0, 0.1, 0, f.w * 0.5, f.w * 0.38, 0.22, "#a0978a", 7); b.taper(g, f.w * 0.36, 0.08, f.w * 0.26, 0.17, 0.1, 0.17, "#b6ac9e", 6);
  arms.forEach(([x, z, tall, r], n) => {
    b.cylinder(g, x, tall / 2, z, r, tall, n % 2 ? "#5d8a5c" : "#517c53"); b.sphere(g, x, tall, z, r, "#6a9867", 0.8);
    for (let i = 0; i < 7; i++) { const a = i * 0.8976; b.box(g, x + Math.cos(a) * r, tall / 2, z + Math.sin(a) * r, 0.022, tall * 0.96, 0.022, "#d9d3a8", false).rotation.y = -a; }
  });
  if (roll(5) < 0.6) for (let i = 0; i < 5; i++) b.sphere(g, 0.12 * Math.cos(i * 1.3), h * (0.55 + i * 0.08), 0.15, 0.045, "#d8402f");
  else b.taper(g, 0, h + 0.14, 0, 0.03, 0.1, 0.13, "#fffaf0", 9);
};
/** Dibuja la planta si es nativa. */
export function buildNative(b: Builder, g: THREE.Object3D, f: FurnitureDef, roll: Roll): boolean {
  if (f.variant < NATIVE) return false;
  const grow = f.kind === "tree" ? TREES[f.variant] : f.kind === "undergrowth" ? LOW[f.variant] : f.kind === "flower" ? PETALS[f.variant] : f.kind === "rock" ? quisco : undefined;
  grow?.(b, g, f, roll);
  // Alcorque: el cemento le deja sitio a la raíz y el agua entra.
  if (grow && f.id.startsWith("street-")) {
    b.box(g, 0, 0.085, 0, 1.2, 0.05, 1.2, "#6a5843", false);
    for (const s of [-1, 1]) { b.box(g, s * 0.62, 0.1, 0, 0.1, 0.12, 1.34, "#d2ccbf", false); b.box(g, 0, 0.098, s * 0.62, 1.14, 0.12, 0.1, "#cbc5b8", false); }
    for (let i = 0; i < 4; i++) b.sphere(g, Math.cos(i * 1.57 + 0.8) * 0.42, 0.14, Math.sin(i * 1.57 + 0.8) * 0.42, 0.11, i % 2 ? "#7fa35a" : "#94b46a", 0.7);
  }
  return !!grow;
}
/** Letrero inclinado, con la hoja pintada y su nombre en dos rayas. */
export function buildFloraSign(b: Builder, g: THREE.Object3D) {
  b.taper(g, 0, 0.3, 0, 0.045, 0.04, 0.6, "#8a6844", 6);
  const board = b.soft(g, 0, 0.66, 0.03, 0.56, 0.38, 0.05, "#3f6b4a", 0.02), face = b.soft(g, 0, 0.665, 0.062, 0.49, 0.31, 0.02, "#fbf3dc", 0.012);
  board.rotation.x = face.rotation.x = -0.42;
  const at = (x: number, y: number, w: number, h: number, c: string) => { b.box(g, x, 0.665 + y * 0.913, 0.077 - y * 0.407, w, h, 0.008, c, false).rotation.x = -0.42; };
  b.sphere(g, -0.13, 0.67, 0.078, 0.075, "#6fa05c", 1.25).scale.z = 0.02; at(-0.13, -0.03, 0.012, 0.15, "#3f6b4a");
  at(0.09, 0.07, 0.23, 0.035, "#3f6b4a"); at(0.07, 0.01, 0.19, 0.02, "#b9a98a"); at(0.08, -0.04, 0.21, 0.02, "#b9a98a"); at(0.05, -0.09, 0.15, 0.02, "#b9a98a");
}

const KEY = "raton-bombero:flora:v1";
/** Herbario: las especies leídas. */
export class FloraBook {
  readonly seen = new Set<FloraId>();
  constructor() {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(raw)) for (const id of raw) if (FLORA.some((k) => k.id === id)) this.seen.add(id as FloraId);
    } catch { /* Sin guardado: herbario vacío. */ }
  }
  get done() { return this.seen.size >= FLORA.length; }
  add(id: FloraId): boolean {
    if (this.seen.has(id)) return false;
    this.seen.add(id);
    try { localStorage.setItem(KEY, JSON.stringify([...this.seen])); } catch { /* Se queda en memoria. */ }
    return true;
  }
  hint(here: readonly FloraSign[], names: (zone: string) => string): string {
    if (this.done) return `Herbario completo: ${FLORA.length} de ${FLORA.length}.`;
    const count = `Herbario: ${this.seen.size} de ${FLORA.length}.`, left = here.filter((s) => !this.seen.has(s.id)).length;
    if (left) return `${count} ${left === 1 ? "Queda un letrero" : `Quedan ${left} letreros`} por aquí.`;
    const next = Object.entries(FLORA_HABITATS).find(([, h]) => h.signs.some((id) => !this.seen.has(id)));
    return next ? `${count} El próximo, en ${names(next[0])}.` : count;
  }
}
