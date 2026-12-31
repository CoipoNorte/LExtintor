import * as THREE from "three";
import { dressPiece } from "../look/materials";
import type { Builder } from "../render/builder";
import { treeFruit } from "../furniture/landFurniture";
import type { FurnitureDef, FurnitureKind, LevelDef } from "./levelTypes";

/**
 * Flora de Chile central. Los frutales se quedan donde estaban; todo lo demás
 * que crece suelto pasa a ser nativo, según la zona: boldos y docas en la
 * costa, espinos en el valle, quillayes y quiscos hacia la cordillera.
 * `variant` a partir de `NATIVE` dice qué especie es.
 */
export const NATIVE = 10;
export type FloraId = "quillay" | "peumo" | "boldo" | "espino" | "maiten" | "palma" | "patagua" | "litre" | "chagual" | "coiron" | "doca" | "quisco" | "ananuca" | "huilli" | "alstroemeria" | "azulillo" | "araucaria" | "lluvia" | "canelo" | "arrayan" | "maqui" | "nalca" | "chilco" | "copihue" | "capachito";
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
  { id: "canelo", name: "Canelo", latin: "Drimys winteri", kind: "tree", variant: 18, fact: "Árbol sagrado del pueblo mapuche: el foye. Su corteza, llena de vitamina C, salvó del escorbuto a muchos marineros." },
  { id: "arrayan", name: "Arrayán", latin: "Luma apiculata", kind: "tree", variant: 19, fact: "Tronco color canela, liso y frío al tacto. Crece a la orilla del agua y tarda siglos en hacerse grande: no se le raya el nombre de nadie." },
  { id: "maqui", name: "Maqui", latin: "Aristotelia chilensis", kind: "tree", variant: 20, fact: "Es de los primeros en volver después de un incendio. Da sombra a los que vienen detrás, y sus frutos te dejan la lengua morada." },
  { id: "nalca", name: "Nalca", latin: "Gunnera tinctoria", kind: "undergrowth", variant: 13, fact: "Hojas del tamaño de un paraguas. El tallo se come con sal. Si se cortan todas, la planta no rebrota: se saca una y se deja el resto." },
  { id: "chilco", name: "Chilco", latin: "Fuchsia magellanica", kind: "undergrowth", variant: 14, fact: "Sus aros rojos y morados cuelgan sobre los arroyos. El picaflor los visita uno por uno, todos los días." },
  { id: "copihue", name: "Copihue", latin: "Lapageria rosea", kind: "undergrowth", variant: 15, fact: "La flor nacional de Chile. Trepa por los árboles en la sombra húmeda. No se corta ni se vende: está protegida." },
  { id: "capachito", name: "Capachito", latin: "Calceolaria", kind: "flower", variant: 14, fact: "Cada flor es una bolsita amarilla. No regala néctar sino aceite, y hay abejas nativas que viven de juntarlo." },
  { id: "lluvia", name: "Jardín de lluvia", latin: "Hecho entre vecinos", kind: "undergrowth", variant: -1, fact: "El cemento no bebe. Este hoyo con plantas recibe el agua de la vereda, la limpia y la guarda bajo tierra. Cero charcos." },
];
export const floraKind = (id: FloraId) => FLORA.find((f) => f.id === id)!;

/** Letrero junto a un ejemplar. */
export interface FloraSign { id: FloraId; x: number; z: number }
/** Jardín de lluvia: hondonada con plantas al lado del pavimento. */
export interface RainGarden { x: number; z: number; r: number }

type Mix = Partial<Record<FloraId, number>>;
interface Habitat { trees: Mix; low: Mix; cactus: number; flowers: Mix; signs: FloraId[]; /** Parte del matorral que es nativo: lo demás es verde de jardín. */ cover?: number }
const VALLEY: Omit<Habitat, "signs"> = { trees: { espino: 3, quillay: 3, maiten: 2, litre: 1, peumo: 1, boldo: 1 }, low: { coiron: 2, chagual: 1 }, cactus: 0.16, flowers: { ananuca: 2, huilli: 2, alstroemeria: 2, azulillo: 1 } };
const HILLS: Omit<Habitat, "signs"> = { trees: { quillay: 3, peumo: 3, litre: 2, espino: 1, boldo: 1 }, low: { coiron: 3, chagual: 2 }, cactus: 0.32, flowers: { alstroemeria: 3, huilli: 1, ananuca: 2, azulillo: 1 } };
/** Sierra: espino, litre y quisco entre coirones dorados. */
const SIERRA: Omit<Habitat, "signs"> = { trees: { espino: 5, litre: 2, quillay: 2 }, low: { coiron: 5, chagual: 2 }, cactus: 0.45, cover: 0.9, flowers: { ananuca: 3, alstroemeria: 1, huilli: 1 } };
/** Qué crece en cada mapa y qué letreros tiene. Entre todos están las veinticinco fichas. */
export const FLORA_HABITATS: Record<string, Habitat> = {
  forest: { trees: { peumo: 3, quillay: 2, boldo: 2, maiten: 1, maqui: 2, canelo: 1 }, low: { coiron: 1, copihue: 2, chilco: 2, nalca: 1 }, cactus: 0, flowers: { alstroemeria: 2, huilli: 2, azulillo: 1, capachito: 1 }, signs: ["peumo", "boldo", "huilli", "copihue", "maqui"] },
  centro: { trees: { maiten: 3, quillay: 3, palma: 1, peumo: 1 }, low: { coiron: 1 }, cactus: 0, flowers: { alstroemeria: 3, azulillo: 2, ananuca: 1, capachito: 2 }, signs: ["maiten", "quillay", "lluvia"] },
  gasolinera: { ...SIERRA, signs: ["espino", "ananuca", "lluvia"] },
  cocina: { ...VALLEY, trees: { boldo: 3, peumo: 2, quillay: 2, maiten: 2, palma: 1 }, low: { coiron: 1 }, cactus: 0, signs: ["boldo", "palma", "alstroemeria"] },
  laboratorio: { ...VALLEY, trees: { litre: 2, maiten: 2, quillay: 2, espino: 1, boldo: 1, canelo: 2, maqui: 1 }, low: { coiron: 1, chilco: 2, nalca: 1 }, signs: ["litre", "azulillo", "lluvia", "canelo", "chilco"] },
  servidores: { ...SIERRA, flowers: { ...HILLS.flowers, capachito: 3 }, signs: ["quisco", "coiron", "quillay", "capachito"] },
  fundidora: { trees: { espino: 6, litre: 1 }, low: { coiron: 5, chagual: 2 }, cactus: 0.55, cover: 1, flowers: { ananuca: 1 }, signs: ["litre", "chagual", "espino"] },
  playa: { trees: { palma: 2, boldo: 1, litre: 2, espino: 2 }, low: { doca: 3, chagual: 2, coiron: 3 }, cactus: 0.42, cover: 0.9, flowers: { azulillo: 3, huilli: 2, ananuca: 1 }, signs: ["doca", "palma", "azulillo"] },
  represa: { ...HILLS, trees: { peumo: 3, quillay: 2, patagua: 2, litre: 1, arrayan: 3 }, low: { coiron: 3, chagual: 1, nalca: 2, chilco: 1 }, signs: ["patagua", "quisco", "chagual", "arrayan", "nalca"] },
  basural: { trees: { espino: 3, litre: 1 }, low: { coiron: 5 }, cactus: 0.05, cover: 0.6, flowers: { huilli: 1 }, signs: ["espino", "coiron"] },
  reserva: { trees: {}, low: { coiron: 2, copihue: 1, chilco: 1 }, cactus: 0, flowers: { alstroemeria: 3, huilli: 1, capachito: 2 }, signs: ["araucaria", "coiron", "alstroemeria"] },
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
    if (f.kind === "tree" && treeFruit(f, level.seed) === null) id = zone !== "reserva" && g.water(f.x, f.z) < 3.2 && k2 < 0.75 ? (home.trees.arrayan && k < 0.45 ? "arrayan" : "patagua") : draw(home.trees, k);
    else if (f.kind === "undergrowth" && k2 < (home.cover ?? 0.45)) id = draw(home.low, k);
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
  if (zone !== "forest" && zone !== "reserva") for (let i = 0; i < (rain.length ? 1400 : 7000) && rain.length < 5; i++) {
    // Si la zona está muy llena, se conforma con menos holgura: siempre hay al menos un jardín.
    const tight = i >= 1400;
    const x = (rng() * 2 - 1) * half, z = z0 + rng() * (level.depth - 8), far = g.path(x, z);
    if (far < 1.9 || far > (tight ? 9 : 3.4) || !g.paved(x, z) || g.water(x, z) < 2.4 || near(g.busy, x, z, tight ? 2.2 : 2.6) || near(rain, x, z, 13) || !g.free(x, z, 1.25)) continue;
    rain.push({ x, z, r: 1.2 });
  }
  if (rain.length) {
    level.furniture = level.furniture.filter((f) => f.kind !== "undergrowth" && f.kind !== "flower" || !near(rain, f.x, f.z, 1.6));
    rain.forEach((r, i) => { for (let k = 0; k < 7; k++) {
      const a = k * 2.4 + i, d = 0.24 + (k % 3) * 0.28, flower = k % 3 === 1;
      level.furniture.push({ id: `rain-${i}-${k}`, kind: flower ? "flower" : "undergrowth", x: r.x + Math.cos(a) * d, z: r.z + Math.sin(a) * d, w: flower ? 0.6 : 0.8, d: flower ? 0.6 : 0.8, h: flower ? 0.34 : 0.42, rot: a, room: 0, burnable: false, variant: flower ? 10 + (i + k) % 4 : 11 });
    } });
  }
  /** Pasos alrededor de un punto, primero los que van hacia el camino. */
  const around = (x: number, z: number, step: number) => Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, p = { x: x + Math.cos(a) * step, z: z + Math.sin(a) * step }; return { ...p, d: g.path(p.x, p.z) }; }).sort((p, q) => p.d - q.d);
  // El jardín de lluvia tiene pocos sitios donde ir: elige primero.
  for (const id of [...home.signs].sort((p, q) => Number(q === "lluvia") - Number(p === "lluvia"))) {
    const kind = floraKind(id);
    const pool = id === "lluvia" ? rain.map((r) => ({ f: null, ...r })) : level.furniture.filter((f) => f.kind === kind.kind && f.variant !== 9 && !f.burnable && (f.kind !== "tree" || treeFruit(f, level.seed) === null)).map((f) => ({ f, x: f.x, z: f.z, r: 0 }));
    // Primero los que ya son de esa especie; si ninguno sirve, se planta uno.
    const own = (f: FurnitureDef | null) => !f || f.variant === kind.variant || id === "araucaria" ? 0 : 1;
    const from = rng() * 6.28, turn = (p: { x: number; z: number }) => (Math.atan2(p.z, p.x) + from + 12.57) % 6.28;
    let best: { sign: FloraSign; f: FurnitureDef | null; score: number } | null = null;
    // Un mapa muy lleno no se queda sin letrero: si no hay sitio holgado, se busca uno más justo.
    for (const [apart, clear, reach, tries] of [[16, 2, 4.4, 1], [9, 1.3, 8, 16]]) if (!best) for (const { f, x, z } of pool) {
      const far = g.path(x, z);
      const street = !!f?.id.startsWith("street-");
      if (!street && far > (id === "araucaria" ? 7 : reach) || Math.abs(x) > half || z < z0 || z > z0 + level.depth - 8) continue;
      // Cuánto conviene se sabe antes de buscar el paso, que es lo caro.
      const score = own(f) * 100 + (street ? 0 : far * 0.6) + turn({ x, z });
      if (best && score >= best.score) continue;
      const at = (street ? [{ x: x + 0.95, z: z + 0.3, d: 1 }] : around(x, z, id === "araucaria" ? 1.9 : id === "lluvia" ? 1.45 : 0.95).slice(0, tries))
        .find((p) => p.d >= 0.55 && !near(g.busy, p.x, p.z, clear) && !near(signs, p.x, p.z, apart) && g.water(p.x, p.z) >= 0.5 && g.free(p.x, p.z, 0.12));
      if (!at) continue;
      best = { sign: { id, x: at.x, z: at.z }, f, score };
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
    for (let i = 0; i < 10; i++) { const a = roll(i) * 2.8 - 0.6, y = 0.6 + roll(i + 20) * 0.2, d = r * Math.sqrt(Math.max(0.1, 1 - ((y - 0.76) * h / (r * 0.72)) ** 2)); b.taper(g, Math.sin(a) * d, h * y - 0.03, Math.cos(a) * d, 0.06, 0.02, 0.11, "#fffaf0", 7); }
  },
  // Litre: compacto, azulado, de hojas tiesas.
  17: (b, g, f, roll) => {
    const r = f.w * 0.98, h = f.h;
    b.taper(g, 0, h * 0.28, 0, 0.15, 0.1, h * 0.56, "#5f554c", 8);
    b.sphere(g, 0, h * 0.7, 0, r, "#4a6d5c", 0.94); b.sphere(g, r * 0.4, h * 0.88, r * 0.2, r * 0.6, "#5c8270", 0.9);
    for (let i = 0; i < 7; i++) { const a = roll(i) * 2.8 - 0.6, y = 0.55 + roll(i + 20) * 0.36; b.sphere(g, Math.sin(a) * r * 0.95, h * y, Math.cos(a) * r * 0.95, 0.1, i % 2 ? "#c98a4a" : "#6f9680", 0.7); }
  },
  // Canelo: porte de cono, hojas grandes en pisos y ramilletes blancos.
  18: (b, g, f, roll) => {
    const r = f.w * 0.98, h = f.h * 1.08;
    b.taper(g, 0, h * 0.3, 0, 0.15, 0.09, h * 0.6, "#9a8d80", 9);
    for (const [y, s, c] of [[0.42, 1, "#3f7a48"], [0.6, 0.84, "#4b8a52"], [0.78, 0.62, "#5a9a5c"], [0.94, 0.36, "#6cab68"]] as const) {
      b.sphere(g, 0, h * y, 0, r * s, c, 0.5);
      const n = Math.round(9 * s) + 2;
      for (let i = 0; i < n; i++) { const a = i / n * 6.28 + y * 9; const leaf = b.sphere(g, Math.cos(a) * r * s * 0.95, h * y - 0.05, Math.sin(a) * r * s * 0.95, 0.15, i % 2 ? "#6fae66" : c, 0.28); leaf.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); }
    }
    for (let i = 0; i < 9; i++) { const a = roll(i) * 2.8 - 0.6, y = 0.45 + roll(i + 20) * 0.38, d = r * (1.32 - y) * 1.12; for (const k of [0, 1, 2]) b.sphere(g, Math.sin(a) * d + (k - 1) * 0.055, h * y + (k % 2) * 0.05, Math.cos(a) * d + 0.03, 0.045, "#fffdf2", 0.7); b.sphere(g, Math.sin(a) * d, h * y + 0.03, Math.cos(a) * d + 0.06, 0.024, "#f0d060"); }
  },
  // Arrayán: varios troncos canela con manchas claras, retorcidos, y florcitas blancas.
  19: (b, g, f, roll) => {
    const r = f.w * 1.05, h = f.h;
    for (const [a, t, w] of [[0.5, 0.2, 0.12], [2.2, 0.26, 0.1], [3.9, 0.18, 0.11], [5.3, 0.24, 0.085]] as const) {
      const c = Math.cos(a), s = Math.sin(a);
      b.taper(g, c * 0.14, h * 0.2, s * 0.14, w, w * 0.85, h * 0.42, "#c9703a", 8).rotation.set(s * t, 0, -c * t);
      b.sphere(g, c * (0.14 + t * h * 0.2), h * 0.4, s * (0.14 + t * h * 0.2), w * 0.87, "#d07a42"); b.taper(g, c * (0.14 + t * h * 0.2), h * 0.57, s * (0.14 + t * h * 0.2), w * 0.85, w * 0.55, h * 0.36, "#d8844a", 8);
      for (const y of [0.14, 0.27, 0.42]) b.sphere(g, c * (0.12 + y * 0.3) + 0.05, h * y, s * (0.12 + y * 0.3) + w * 0.75, 0.045, "#f3dcc0", 1.4);
    }
    b.sphere(g, 0, h * 0.8, 0, r * 0.92, "#3a6b45", 0.66); b.sphere(g, r * 0.55, h * 0.74, r * 0.25, r * 0.52, "#4a7f52", 0.72); b.sphere(g, -r * 0.5, h * 0.86, r * 0.22, r * 0.55, "#558c5a", 0.7); b.sphere(g, r * 0.05, h * 0.97, -r * 0.1, r * 0.48, "#679c66", 0.7);
    for (let i = 0; i < 12; i++) { const a = roll(i) * 2.9 - 0.65, y = 0.7 + roll(i + 20) * 0.2, d = r * 0.93 * Math.sqrt(Math.max(0.2, 1 - ((y - 0.8) * h / (r * 0.61)) ** 2)), x = Math.sin(a) * d, z = Math.cos(a) * d; b.sphere(g, x, h * y, z, 0.05, "#fffaf0", 0.7); b.sphere(g, x, h * y + 0.012, z + 0.035, 0.02, "#f0cf6a"); }
  },
  // Maqui: arbolito de varas rojizas, hojas claras y racimos morados.
  20: (b, g, f, roll) => {
    const r = f.w * 0.95, h = f.h * 0.84;
    for (const [a, t] of [[0.3, 0.22], [1.9, 0.3], [3.3, 0.2], [4.9, 0.28]]) b.taper(g, Math.cos(a) * 0.15, h * 0.3, Math.sin(a) * 0.15, 0.06, 0.04, h * 0.62, "#9a5a48", 6).rotation.set(Math.sin(a) * t, 0, -Math.cos(a) * t);
    for (const [x, y, z, s, c] of [[0, 0.76, 0, 0.8, "#5c9a4c"], [0.55, 0.64, 0.2, 0.5, "#6fae58"], [-0.52, 0.68, 0.25, 0.52, "#67a552"], [0.05, 0.96, 0, 0.46, "#85bd66"]] as const) b.sphere(g, x * r, h * y, z * r, s * r, c, 0.82);
    for (let i = 0; i < 10; i++) { const a = roll(i) * 2.8 - 0.6, y = 0.62 + roll(i + 20) * 0.26, d = r * 0.8 * Math.sqrt(Math.max(0.2, 1 - ((y - 0.76) * h / (r * 0.66)) ** 2)), x = Math.sin(a) * d, z = Math.cos(a) * d; for (const [dx, dy] of [[0, 0], [0.06, -0.035], [-0.05, -0.045], [0.01, -0.085]]) b.sphere(g, x + dx, h * y + dy, z, 0.038, i % 3 ? "#3d2350" : "#5b3473"); }
  },
};
/** Hojas de cada especie: cuántos penachos, su tamaño, qué tan planos y sus dos tonos. */
const LEAVES: Record<number, readonly [count: number, size: number, flat: number, light: string, dark: string]> = {
  10: [44, 0.095, 0.34, "#6f9f5c", "#416c3c"], 11: [46, 0.095, 0.4, "#457a48", "#2c5433"], 12: [44, 0.105, 0.32, "#88aa84", "#567a5d"], 13: [34, 0.085, 0.3, "#a0b86c", "#6f8a4b"],
  14: [38, 0.09, 0.34, "#a3ca72", "#75a24f"], 16: [44, 0.1, 0.34, "#5f966d", "#376647"], 17: [42, 0.09, 0.3, "#648b76", "#3f6050"],
};
const UP = new THREE.Vector3(0, 1, 0);
/** Hojas, frutos y flores del árbol, con pocas caras; copa y tronco, enteros. */
function smallLean(b: Builder): Builder {
  const out: Builder = Object.create(b);
  out.sphere = (parent, x, y, z, radius, color, scaleY = 1) => (radius > 0.16 ? b : b.lean()).sphere(parent, x, y, z, radius, color, scaleY);
  return out;
}
/** Hace crecer el árbol y le suma lo que se mira de cerca: penachos sobre la copa, raíces y vetas en la corteza. */
function detailed(b: Builder, g: THREE.Object3D, f: FurnitureDef, roll: Roll, grow: Grow) {
  const crowns: Array<{ x: number; y: number; z: number; r: number; flat: number }> = [];
  let trunk: { r: number; color: string } | null = null;
  const watch: Builder = Object.create(b);
  watch.sphere = (parent, x, y, z, radius, color, scaleY = 1) => { if (radius > 0.3) crowns.push({ x, y, z, r: radius, flat: scaleY }); return (radius > 0.12 ? b : b.lean()).sphere(parent, x, y, z, radius, color, scaleY); };
  watch.taper = (...args) => { trunk ??= { r: args[4], color: args[7] }; return b.taper(...args); };
  grow(watch, g, f, roll);
  const leaves = LEAVES[f.variant], bole = trunk as { r: number; color: string } | null;
  if (leaves && crowns.length) {
    const [full, size, flat, light, dark] = leaves, count = b.mobile ? Math.round(full * 0.4) : full, n = new THREE.Vector3();
    for (let i = 0; i < count; i++) {
      const c = crowns[i % crowns.length], a = i * 2.4 + roll(100 + i) * 0.9, up = -0.45 + roll(140 + i) * 1.35, side = Math.sqrt(Math.max(0, 1 - up * up));
      const x = c.x + Math.cos(a) * side * c.r, y = c.y + up * c.r * c.flat, z = c.z + Math.sin(a) * side * c.r;
      // Lo que quedaría dentro de otra parte de la copa no se ve: no se pone.
      if (crowns.some((o) => o !== c && Math.hypot(x - o.x, (y - o.y) / o.flat, z - o.z) < o.r * 0.98)) continue;
      n.set(Math.cos(a) * side, up / c.flat, Math.sin(a) * side).normalize();
      // De siete lados y no una esfera: son muchos y se ven chicos.
      const s = Math.round(size * (0.95 + roll(180 + i) * 0.45) * 50) / 50;
      b.lean().taper(g, x, y, z, s, s * 0.45, s * flat * 1.3, up > 0.15 ? light : dark, 7).quaternion.setFromUnitVectors(UP, n);
    }
  }
  if (!bole) return;
  const dark = `#${new THREE.Color(bole.color).multiplyScalar(0.72).getHexString()}`, single = f.variant !== 12 && f.variant !== 16;
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + roll(220) * 1.5; b.taper(g, Math.cos(a) * bole.r * 0.95, 0.07, Math.sin(a) * bole.r * 0.95, bole.r * 0.42, bole.r * 0.16, 0.24, bole.color, 5).rotation.set(-Math.sin(a) * 0.75, 0, Math.cos(a) * 0.75); }
  if (single && f.variant !== 15) for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.2, y = 0.3 + i * f.h * 0.06; b.taper(g, Math.cos(a) * bole.r * 0.86, y, Math.sin(a) * bole.r * 0.86, 0.022, 0.012, 0.26, dark, 4); }
}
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
  // Nalca: hojas como paraguas, con nervios, y la espiga rojiza en el centro.
  13: (b, g, f) => {
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047 + f.rot, c = Math.cos(a), s = Math.sin(a), d = f.w * 0.42, y = 0.42 + (i % 2) * 0.16, r = f.w * (0.34 - (i % 2) * 0.05);
      b.taper(g, c * d * 0.5, y * 0.5, s * d * 0.5, 0.045, 0.035, y * 1.15, "#a8604a", 6).rotation.set(s * 0.62, 0, -c * 0.62);
      const leaf = new THREE.Group(); leaf.position.set(c * d, y, s * d); leaf.rotation.set(s * 0.32, -a, -c * 0.32, "YXZ"); g.add(leaf);
      b.taper(leaf, 0, 0, 0, r * 0.35, r, 0.09, i % 2 ? "#5c9150" : "#4a7f45", 11);
      for (let k = 0; k < 7; k++) { const q = k * 0.898; b.taper(leaf, Math.cos(q) * r * 0.5, 0.05, Math.sin(q) * r * 0.5, 0.012, 0.006, r * 0.92, "#a5c27a", 4).rotation.set(0, -q, -Math.PI / 2 + 0.06, "YXZ"); b.sphere(leaf, Math.cos(q + 0.4) * r, 0.04, Math.sin(q + 0.4) * r, r * 0.17, i % 2 ? "#6a9f5a" : "#578c50", 0.4); }
    }
    b.taper(g, 0, 0.24, 0, 0.075, 0.03, 0.46, "#b5563f", 8);
    for (let i = 0; i < 8; i++) b.sphere(g, Math.cos(i * 2.4) * 0.06, 0.12 + i * 0.045, Math.sin(i * 2.4) * 0.06, 0.03, "#d0714f");
  },
  // Chilco: varas arqueadas con aros rojos y morados colgando.
  14: (b, g, f, roll) => {
    for (let i = 0; i < 7; i++) {
      const a = i * 0.898 + f.rot, c = Math.cos(a), s = Math.sin(a), h = 0.62 + roll(i) * 0.24, d = f.w * 0.36;
      b.taper(g, c * d * 0.36, h * 0.46, s * d * 0.36, 0.02, 0.014, h, "#9a5a4a", 5).rotation.set(s * 0.34, 0, -c * 0.34);
      for (let k = 0; k < 4; k++) { const u = 0.4 + k * 0.17; b.sphere(g, c * d * u * 1.15 + (k % 2 ? 0.05 : -0.05), h * u + 0.05, s * d * u * 1.15, 0.075, (i + k) % 2 ? "#4f8a4a" : "#659f56", 0.4); }
      const [x, y, z] = [c * d * 1.12, h * 0.8, s * d * 1.12];
      b.taper(g, x, y + 0.045, z, 0.004, 0.004, 0.08, "#b5304a", 4); b.sphere(g, x, y, z, 0.022, "#d8304a", 1.4);
      for (let k = 0; k < 4; k++) b.taper(g, x + Math.cos(k * 1.57) * 0.026, y - 0.045, z + Math.sin(k * 1.57) * 0.026, 0.005, 0.014, 0.07, "#e2384f", 4).rotation.set(-Math.sin(k * 1.57) * 0.5, 0, Math.cos(k * 1.57) * 0.5);
      b.sphere(g, x, y - 0.055, z, 0.021, "#6f3a9a", 1.2); b.taper(g, x, y - 0.1, z, 0.003, 0.003, 0.06, "#f0899a", 4);
    }
  },
  // Copihue: enredado en un tocón, con sus campanas rojas y una blanca.
  15: (b, g, _f, roll) => {
    const h = 0.95;
    b.taper(g, 0, h / 2, 0, 0.17, 0.12, h, "#6f5a48", 9); b.cylinder(g, 0, h, 0, 0.115, 0.03, "#b59670"); b.sphere(g, 0.12, 0.08, 0.1, 0.11, "#6f8f4c", 0.6); b.sphere(g, -0.13, 0.07, 0.06, 0.09, "#7d9c58", 0.6);
    for (let i = 0; i < 26; i++) { const a = i * 0.62, y = 0.06 + i * 0.035, r = 0.175 - y * 0.05; b.sphere(g, Math.cos(a) * r, y, Math.sin(a) * r, 0.02, "#5d7a3f"); if (i % 2) { const leaf = b.sphere(g, Math.cos(a) * (r + 0.05), y + 0.02, Math.sin(a) * (r + 0.05), 0.066, i % 4 === 1 ? "#3f7a42" : "#54914e", 0.3); leaf.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7); } }
    for (let i = 0; i < 6; i++) {
      const a = roll(1) + i * 1.05, y = 0.38 + (i * 0.37 % 1) * 0.52, x = Math.cos(a) * 0.235, z = Math.sin(a) * 0.235, c = i === 4 ? "#fbeef0" : "#d3203f", d = i === 4 ? "#f0d4da" : "#b81834";
      b.sphere(g, x, y + 0.075, z, 0.02, "#4f7f42"); b.taper(g, x, y, z, 0.062, 0.022, 0.14, c, 6);
      for (let k = 0; k < 3; k++) b.sphere(g, x + Math.cos(k * 2.09 + a) * 0.05, y - 0.075, z + Math.sin(k * 2.09 + a) * 0.05, 0.026, d, 1.1);
      b.taper(g, x, y - 0.09, z, 0.006, 0.006, 0.07, "#ffe27a", 4);
    }
  },
};
const PETALS: Record<number, Grow> = {
  14: (b, g, f) => stems(b, g, f, 5, (x, y, z, i) => { for (const [dx, dy, dz] of [[0, 0, 0.03], [0.055, -0.035, 0], [-0.05, -0.045, 0.01]]) { b.sphere(g, x + dx, y + dy, z + dz, 0.038, i % 2 ? "#f7c52e" : "#ffd84a", 0.82); b.sphere(g, x + dx, y + dy + 0.03, z + dz - 0.012, 0.021, "#e8a91f", 0.8); b.sphere(g, x + dx, y + dy + 0.008, z + dz + 0.033, 0.009, "#b5532f"); } }),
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
/** Tamaño redondeado a un escalón: el resto lo pone la escala, así pocas plantillas valen para todo. */
const rung = (v: number, step: number) => Math.exp(Math.round(Math.log(Math.max(v, 0.05)) / step) * step);
/**
 * Matas y flores: hay cientos por mapa y eran tres de cada cuatro piezas. Se
 * modelan tres ejemplares por especie y talla, y se estampan girados y a medida.
 */
export function stamped(b: Builder, g: THREE.Object3D, f: FurnitureDef, roll: Roll, grow: Grow, { takes, w, step }: { takes: number; w: number; step: number }) {
  // Un solo tamaño por ejemplar y proporción: cuantos menos moldes, menos dibujos.
  const take = Math.floor(roll(31) * takes) % takes, h = w * rung(f.h / f.w, step);
  const mesh = b.stamp(g, `${f.kind}|${f.variant}|${take}|${w.toFixed(2)}|${h.toFixed(2)}`, (into) => grow(b, into, { ...f, w, d: w, h, x: 0, z: 0, rot: 0 }, (n) => { const s = Math.sin((n + 1) * 127.1 + take * 311.7) * 43758.5453; return s - Math.floor(s); }));
  mesh.scale.set(f.w / w, f.h / h, f.w / w);
  mesh.rotation.y = roll(32) * Math.PI * 2;
}
export function buildNative(b: Builder, g: THREE.Object3D, f: FurnitureDef, roll: Roll): boolean {
  if (f.variant < NATIVE) return false;
  const grow = f.kind === "tree" ? TREES[f.variant] : f.kind === "undergrowth" ? LOW[f.variant] : f.kind === "flower" ? PETALS[f.variant] : f.kind === "rock" ? quisco : undefined;
  if (grow && f.kind === "tree" && f.variant <= 17) stamped(b, g, f, roll, (into, tree, ...rest) => { detailed(into, tree, ...rest, grow); dressPiece(tree, "tree", 0); }, { takes: 2, w: 1, step: 0.35 }); else if (grow && (f.kind === "undergrowth" || f.kind === "flower")) stamped(b, g, f, roll, (_, ...rest) => grow(b.lean(), ...rest), { takes: 3, w: f.kind === "flower" ? 0.65 : 1.1, step: 0.5 }); else grow?.(f.kind === "tree" ? smallLean(b) : b, g, f, roll);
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
