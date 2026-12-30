import type { ExtinguisherType, FireType } from "../rules/extinguishers";
import { blocksPoint } from "../world/geometry";
import type { FurnitureKind, LevelDef, WallDef } from "../world/levelTypes";
import { levelColliders } from "../world/levelShape";
import { BASE_LOOK, type RabbitLook } from "../actors/rabbitCast";
import type { ScenarioDef, ScenarioId } from "../world/scenarios";
import type { SiteDef, Wing } from ".";
import { hallLevel, type OutPiece } from "./outskirts";
import type { Patch } from "./patch";
import type { PropKind } from "./siteFurniture";
import type { Hazard, SitePlan } from "./siteLife";
import { adorn } from "./wallDecor";

/**
 * Las casas de los alrededores, por dentro. Cada una es de un vecino de la zona:
 * abajo, living, cocina y baño; arriba, tres dormitorios y el rincón de su oficio.
 * Dentro vive su familia, y también hay riesgos que se corrigen en casa.
 */
const Q = Math.PI / 2;
export const HOME_W = 15, HOME_D = 11;
const [W, D] = [HOME_W, HOME_D];
type Extra = { rot?: number; variant?: number; fire?: FireType; name?: string };
const p = (kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra: Extra = {}): OutPiece => [kind, x, z, w, d, h, extra];
const HOME_ID = /^casa-(\d+)(-alto)?$/;
export const isHome = (wing?: string | null) => !!wing && HOME_ID.test(wing);

/** El oficio de quien vive aquí: un rincón abajo, otro arriba, y lo que su familia cuenta. */
interface Craft { below: OutPiece[]; above: OutPiece[]; lines: readonly [string, string]; }
const CRAFTS: readonly Craft[] = [
  { below: [p("piano", -2.2, -4.6, 1.6, 1.2, 0.95)], above: [p("instruments", -5.4, -4.9, 2.4, 0.7, 1.9)], lines: ["Aquí se ensaya de seis a siete. A las siete y uno, golpea la vecina.", "La guitarra duerme en su funda, lejos de la estufa. La madera también se quema del susto."] },
  { below: [p("bookwall", -2.2, -5, 2.2, 0.5, 1.9, { variant: 1, fire: "A", name: "estante de libros" })], above: [p("desk", -5.4, -4.7, 2, 0.9, 0.78)], lines: ["Cada libro prestado deja un hueco. Ese de ahí se fue en marzo.", "El velador lleva una sola lámpara y ninguna vela. Se lee mejor sin olor a humo."] },
  { below: [p("flowerstand", -2.2, -4.8, 1.8, 0.8, 1.1)], above: [p("flowerbed", -5.4, -4.4, 2.4, 1.3, 0.7, { variant: 2 })], lines: ["En esta casa se le habla a las plantas. Contestan con hojas.", "La tierra de hoja, afuera y húmeda. Seca y al sol, humea."] },
  { below: [p("workbench", -2.2, -4.9, 2.2, 0.8, 1, { variant: 1, fire: "A", name: "banco con aserrín" })], above: [p("gadgets", -5.4, -4.9, 2, 0.6, 1.7)], lines: ["Todo lo que ves lo arreglamos aquí. Bueno, casi todo. No te apoyes ahí.", "Antes de cenar se barre el aserrín. Fino y seco, arde como papel."] },
  { below: [p("teaset", -2.2, -4.4, 1.1, 0.9, 0.6)], above: [p("telescope", -5.4, -4.4, 1.2, 1.2, 1.7)], lines: ["El té primero. Los problemas después, y más tibios.", "Arriba tenemos el cielo a mano. Los viernes contamos estrellas y perdemos la cuenta."] },
  { below: [p("weights", -2.2, -4.8, 1.7, 0.7, 1.1)], above: [p("treadmill", -5.4, -4.2, 0.9, 1.7, 1.2, { fire: "C", name: "trotadora enchufada" })], lines: ["Se entrena antes del desayuno. El desayuno opina que después.", "La trotadora se desenchufa al terminar. Ella también descansa."] },
  { below: [p("trophies", -2.2, -5, 1.15, 0.45, 1.05), p("arcadebox", -3.6, -4.8, 0.9, 0.9, 1.8, { variant: 2 })], above: [p("pcdesk", -5.4, -4.6, 1.8, 0.9, 1.3, { fire: "C", name: "computador sin ventilar" })], lines: ["La copa es de un concurso de comer sopaipillas. Tercer lugar. Eran tres.", "Un enchufe, un aparato. Las regletas en cadena no son un tren."] },
];
interface Style { wall: string; trim: string; floor: readonly [string, string]; paper: readonly [string, string] | null; rug: number; tile: readonly [string, string] }
const STYLES: readonly Style[] = [
  { wall: "#f6e3c8", trim: "#a8744a", floor: ["#c99a66", "#bd8c58"], paper: ["hojas", "#dcc99a"], rug: 1, tile: ["#f2ecdc", "#cfe0d4"] },
  { wall: "#dfeaf0", trim: "#4f7f9a", floor: ["#d9b88a", "#cfac7c"], paper: ["rayas", "#c6dbe6"], rug: 3, tile: ["#ffffff", "#bcd8e6"] },
  { wall: "#f7dcd4", trim: "#b8564a", floor: ["#b98458", "#ad784c"], paper: ["lunares", "#eebcae"], rug: 0, tile: ["#fff6e4", "#eec2b4"] },
  { wall: "#e2edd3", trim: "#5f8a4a", floor: ["#c4a070", "#b89462"], paper: ["ondas", "#c4dba6"], rug: 6, tile: ["#fbf8ec", "#c9dcb0"] },
  { wall: "#ece0f2", trim: "#7a5f9a", floor: ["#cda878", "#c19c6c"], paper: ["zocalo", "#d3bfe2"], rug: 7, tile: ["#ffffff", "#dccbe8"] },
];
/** Quién está en casa. `{}` es el nombre del vecino al que visitas. */
const KIN: ReadonlyArray<{ names: readonly string[]; job: string; size: number; cloth: string; outfit: RabbitLook["outfit"]; eyes: RabbitLook["eyes"]; lines: readonly string[] }> = [
  { names: ["Canelo", "Ruda", "Bruma", "Alcayota", "Laurel", "Cedrón"], job: "Comparte casa con {}", size: 1, cloth: "#4f8f8a", outfit: "sweater", eyes: "happy", lines: ["Pasa, pasa. {} anda afuera, como siempre. La tetera no.", "Aquí la salida es esa y la otra es la ventana del living. Ya eres de la casa.", "¿Hambre? Contesta que sí. Es más rápido."] },
  { names: ["Pepita", "Chispa", "Tomatito", "Lulo", "Miga", "Trompo"], job: "Peque de la casa", size: 0.78, cloth: "#f0b04a", outfit: "overalls", eyes: "wide", lines: ["¿Eres de verdad? ¿Y el casco? ¿Y la sirena? ¿Me la prestas?", "Yo sé el número: 132. Y sé mi dirección. Y sé un chiste, pero es largo.", "{} dice que no juegue con fósforos. Yo juego con una caja de cartón. Es una nave."] },
  { names: ["Mamá Toya", "Tata Lucho", "Nona Pía", "Abuelo Coirón", "Mamita Rosa", "Tata Quillay"], job: "Mandaba aquí antes que {}", size: 0.94, cloth: "#9b5f7f", outfit: "vest", eyes: "sleepy", lines: ["A {} lo crié con sopa y con cuentos. Se nota más la sopa.", "Mi cama, lejos de la estufa, y la frazada también. Setenta inviernos sin un susto.", "Escalera despejada, luz de noche y pantuflas firmes. Así se llega a mi edad."] },
  { names: ["Brinco Chico", "Zeta", "Moca", "Percal", "Ñire", "Cardamomo"], job: "Vino por el fin de semana. Hace un año", size: 0.96, cloth: "#c9574a", outfit: "stripes", eyes: "sly", lines: ["Me voy el lunes. No dije cuál lunes.", "Probé el detector de humo con una tostada. Funciona. Era mi tostada.", "La pieza de arriba tiene vista a la zona entera. Y a la cocina, que es lo que importa."] },
];
type Risk = readonly [id: string, prop: PropKind, label: string, done: string, lesson: string];
const BELOW: readonly Risk[] = [
  ["cargador", "phone", "Sacar el teléfono del cojín", "¡Teléfono al aire!", "Cargando bajo un cojín se recalienta. Siempre sobre algo duro."], ["pano", "rags", "Alejar el paño de la cocina", "¡Paño colgado lejos!", "Un paño junto a la llama es la mecha más común de una casa."],
  ["alargador", "strip", "Quitar el alargador de sobra", "¡Un aparato, un enchufe!", "Alargador sobre alargador calienta los cables por dentro."], ["aceite", "oil", "Tapar el aceite del sartén", "¡Tapado y frío!", "Aceite prendido: tapa y apagar la llama. Agua, jamás."], ["cajas", "boxes", "Despejar la entrada", "¡Salida libre!", "La puerta por donde se sale no es una bodega."],
];
const ABOVE: readonly Risk[] = [
  ["guatero", "plug", "Desenchufar el calientacamas", "¡Cama a salvo!", "El calientacamas se apaga antes de dormir, nunca doblado."], ["juguetes", "boxes", "Despejar la escalera", "¡Escalera libre!", "De noche y con humo, la escalera tiene que estar vacía."],
  ["vela", "butt", "Apagar la vela del velador", "¡Vela apagada!", "Ninguna vela se queda despierta sola."], ["bateria", "battery", "Sacar la batería de debajo de la cama", "¡Batería al aire!", "Las baterías no se cargan bajo la cama ni mientras se duerme."],
];
const spread = <T>(list: readonly T[], seed: number, n: number) => Array.from({ length: n }, (_, i) => list[(seed + i * 2) % list.length]).filter((v, i, all) => all.indexOf(v) === i);
const risks = (list: readonly Risk[], seed: number, at: ReadonlyArray<readonly [number, number]>): Hazard[] => spread(list, seed, at.length).map(([id, prop, label, done, lesson], i) => ({ id, prop, label, done, lesson, x: at[i][0], z: at[i][1] }));

/** Tabique con sus pasos: `from`–`to` a lo largo, y los huecos que se dejan. */
function partition(vertical: boolean, at: number, from: number, to: number, gaps: ReadonlyArray<readonly [number, number]>): WallDef[] {
  const out: WallDef[] = []; let a = from;
  for (const [g0, g1] of [...gaps, [to, to] as const]) { if (g0 - a > 0.2) out.push(vertical ? { x: at, z: (a + g0) / 2, w: 0.22, d: g0 - a, h: 0.95 } : { x: (a + g0) / 2, z: at, w: g0 - a, d: 0.22, h: 0.95 }); a = g1; }
  return out;
}
const planks = (x: number, z: number, w: number, d: number, [a, b]: readonly [string, string]): Patch[] => [[x, z, w, d, a], ...Array.from({ length: Math.floor(d / 1.4) }, (_, i): Patch => [x, z - d / 2 + i * 1.4 + 0.35, w, 0.7, b])];
const tiles = (x: number, z: number, w: number, d: number, [a, b]: readonly [string, string], s = 0.9): Patch[] => { const out: Patch[] = [[x, z, w, d, a]]; for (let r = 0; (r + 1) * s <= d + 0.01; r++) for (let c = r % 2; (c + 1) * s <= w + 0.01; c += 2) out.push([x - w / 2 + (c + 0.5) * s, z - d / 2 + (r + 0.5) * s, s - 0.004, s - 0.004, b]); return out; };
const line = (label: string, name: string, lines: string[], pose?: "sit" | "eat" | "stretch" | "watch") => ({ label, name, lines, ...(pose && { pose }) });
const USES: NonNullable<SitePlan["uses"]> = {
  sofa: line("Sentarse", "Sofá", ["Hundirse está permitido. Salir es otro tema.", "Entre los cojines: un botón, dos semillas y el control remoto de 1998."], "sit"), chesterfield: line("Sentarse", "Sillón", ["Es el sillón de alguien. Se nota en la forma."], "sit"),
  fireplace: line("Calentarse", "Chimenea", ["Rejilla puesta, un metro libre y la ventana un poquito abierta. Casa que sabe.", "Crepita bajito. Dan ganas de contar algo."], "watch"), diner: line("Sentarse a la mesa", "Mesa", ["Hay un plato de más. Siempre hay un plato de más.", "Sopa, pan y tres conversaciones a la vez."], "eat"),
  stove: line("Mirar la olla", "Olla", ["Mango hacia dentro y la tapa a mano. Aquí cocina alguien con oficio."]), fridge: line("Abrir la nevera", "Nevera", ["Un imán sujeta el número de Bomberos, y otro, un dibujo de ti. Creo.", "Media torta con un papel: «sé que fuiste tú»."]),
  bath: line("Mirar la tina", "Tina", ["Un pato de goma, capitán de un tapón.", "Agua tibia y nadie con prisa."]), toilet: line("Tirar la cadena", "Baño", ["Fshhh. Doble botón: el chico ahorra seis litros."]), sink: line("Lavarse las patas", "Lavarse", ["Agua, jabón y una canción entera. Llave cerrada mientras tanto."]), laundry: line("Mirar la lavadora", "Lavadora", ["Da vueltas un calcetín solo. Busca pareja.", "Filtro sin pelusa: así se evita la mitad de los sustos."]),
  guestbed: line("Probar la cama", "Cama", ["Cinco minutos. …Siete.", "La colcha tiene un bosque bordado. Alguien contó cada árbol."], "sit"), bunk: line("Mirar la litera", "Litera", ["Arriba duerme la valentía; abajo, los peluches.", "Una linterna en cada cama. Buena familia."]), cot: line("Sentarse en la cama", "Cama", ["Cruje igual que un grillo. A lo mejor es un grillo."], "sit"), nightstand: line("Mirar el velador", "Velador", ["Un vaso de agua, un libro y cero velas."]),
  bookwall: line("Hojear un libro", "Leer", ["Entre las páginas hay una hoja de quillay, de separador."]), desk: line("Mirar el escritorio", "Mirar", ["Una carta a medio escribir: «Querida Nube Oscura: no»."]), piano: line("Mirar el piano", "Piano", ["Una partitura con migas. Se toca con hambre."]), teaset: line("Servirse un té", "Té", ["Boldo y miel. Baja como un abrazo."], "eat"), telescope: line("Mirar el cielo", "Mirar", ["La Cruz del Sur, justo sobre el tejado."], "watch"),
  weights: line("Levantar pesas", "Pesas", ["Con las piernas, no con la espalda."], "stretch"), treadmill: line("Trotar", "Trotar", ["Llegaste al dormitorio. Otra vez."], "stretch"), trophies: line("Mirar las copas", "Mirar", ["«Tercer lugar». Brilla como si fuera el primero."]), flowerstand: line("Oler las flores", "Oler", ["Ruda, cedrón y algo que estornuda."]), workbench: line("Mirar el banco", "Mirar", ["Tornillos por tamaño y por cariño."]), gadgets: line("Mirar los aparatos", "Mirar", ["Una radio que solo capta boleros."]), instruments: line("Mirar los instrumentos", "Mirar", ["Un charango, un cultrún y una cuchara con experiencia."]), pcdesk: line("Mirar el computador", "Mirar", ["Rejilla sin polvo y un papel: «respira»."]), flowerbed: line("Mirar la jardinera", "Mirar", ["Tres brotes. Uno se llama Ernesto."]), arcadebox: line("Mirar la máquina", "Mirar", ["Récord de la casa: «Abuela, 99.990»."]),
};
const LESSONS = ["En casa también hay dos salidas. Muéstraselas a quien se quede a dormir.", "Detector de humo en el pasillo de los dormitorios, y una prueba al mes.", "Si hay humo de noche: gatear, tocar la puerta antes de abrir y salir. Las cosas se quedan."];

/** Las casas de una zona, en el orden en que están puestas en el mapa. */
const FLATS: Partial<Record<ScenarioId, { count: number; from: string }>> = { centro: { count: 3, from: "residencial" } };
export const homesOf = (site: Pick<SiteDef, "out">) => (site.out?.pieces ?? []).filter(([kind]) => kind === "home").map(([, x, z, w, d]) => ({ x, z, w, d }));
const COMPANY = /Nube Oscura|multinacional|empresa/i;
const owners = (site: Pick<SiteDef, "out">) => (site.out?.folk ?? []).filter((f) => !COMPANY.test(f.job));
export const homeName = (site: Pick<SiteDef, "out">, i: number) => `Casa de ${owners(site)[i]?.name ?? "los Araya"}`;

/** Pone una puerta en cada casa del mapa y deja libre el umbral. */
export function addHomeDoors(level: LevelDef, site: Pick<SiteDef, "out">): LevelDef {
  homesOf(site).forEach(({ x, z, d }, i) => {
    const at = { x, z: z + d / 2 + 1.15 };
    level.furniture = level.furniture.filter((f) => !["tree", "rock", "undergrowth", "flower", "stump", "stones"].includes(f.kind) || f.burnable || Math.hypot(f.x - at.x, f.z - at.z - 0.5) > 1.7);
    (level.doors ??= []).push({ ...at, label: `Entrar: ${homeName(site, i)}`, to: `casa-${i}` });
  });
  return level;
}

/** Los departamentos de un edificio: puertas con su felpudo, donde quede pared libre. */
export function addFlatDoors(level: LevelDef, id: ScenarioId, site: Pick<SiteDef, "out">, busy: ReadonlyArray<{ x: number; z: number }>): LevelDef {
  const flats = FLATS[id];
  if (!flats || level.wing !== flats.from) return level;
  const solids = levelColliders(level), taken = [...busy, ...level.npcSpots, ...level.extinguisherStations, ...(level.doors ?? []), level.playerStart, ...level.furniture.filter((f) => f.h > 0.1)];
  let n = 0;
  for (const z of [-level.depth / 2 + 1.1, 0, 2, level.depth / 2 - 1.4]) for (let x = level.width / 2 - 1.2; x > -level.width / 2 + 1; x -= 0.4) {
    if (n >= flats.count || blocksPoint(solids, x, z, 0.45) || blocksPoint(solids, x, z + 0.8, 0.4) || taken.some((p) => Math.hypot(p.x - x, p.z - z) < 1.7)) continue;
    const at = { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10 };
    level.doors!.push({ ...at, label: `Departamento ${n + 1}: ${homeName(site, n)}`, to: `casa-${n}` }); taken.push(at);
    level.furniture.push({ id: `felpudo-${n}`, kind: "homerug", ...at, w: 1.3, d: 0.9, h: 0.03, rot: 0, room: 0, burnable: false, variant: n + 1 });
    n++;
  }
  return level;
}

export function homeWing(id: ScenarioId, wing: string, site: SiteDef): Wing | undefined {
  const match = HOME_ID.exec(wing), i = Number(match?.[1]);
  const flats = FLATS[id];
  if (!match || i >= (flats?.count ?? homesOf(site).length)) return undefined;
  const above = !!match[2], owner = owners(site)[i], who = owner?.name ?? "los Araya", seed = i * 3 + id.length * 5 + id.charCodeAt(0);
  const style = STYLES[seed % STYLES.length], craft = CRAFTS[(i + id.length) % CRAFTS.length];
  const fill = (text: string) => text.split("{}").join(who);
  const base = owner?.look ?? BASE_LOOK;
  const kin = (k: number, x: number, z: number) => { const o = KIN[k]; return { name: o.names[(i + k * 2) % o.names.length], job: fill(o.job), x, z, look: { ...base, outfit: o.outfit, cloth: o.cloth, trim: "#fff6e4", eyes: o.eyes, head: "none", gear: [], helmet: undefined, height: Math.min(1, base.height) * o.size, girth: Math.min(1.08, base.girth), tempo: o.size < 0.9 ? 1.5 : 0.95 } as RabbitLook, lines: [...o.lines.map(fill), craft.lines[k % 2]] }; };
  const [a, b] = style.floor;
  let ground: Patch[] = above
    ? [...planks(-2.8, 0, 9.4, D, [a, b]), ...planks(4.7, 0, 5.6, D, [b, a])]
    : [...planks(-2.8, 0, 9.4, D, [a, b]), ...tiles(4.7, 2.55, 5.6, 5.9, style.tile), ...tiles(4.7, -2.95, 5.6, 5.1, ["#e6f1f3", "#c4dfe4"], 0.7)];
  let pieces: OutPiece[] = above ? [
    p("homefit", 0.7, -4.1, 1.3, 2.6, 0.9, { variant: 4 }), ...craft.above, p("homerug", -4.2, -2.2, 2.2, 1.6, 0.03, { variant: style.rug }),
    // Dormitorio grande.
    p("guestbed", -6.1, 3.7, 2, 2.3, 0.75, { variant: seed % 3, fire: "A", name: "cama con calientacamas" }), p("nightstand", -4.6, 4.8, 0.62, 0.55, 0.52), p("homerug", -4, 2.6, 2.6, 1.8, 0.03, { variant: (style.rug + 2) % 8 }), p("shelf", -1.4, 5, 1.1, 0.4, 1.1, { rot: Math.PI, fire: "A", name: "ropero" }),
    // Pieza de la niñez.
    p("bunk", 6.7, -4.1, 1.15, 2.3, 1.7), p("homerug", 4.4, -3, 2.2, 1.6, 0.03, { variant: (style.rug + 4) % 8 }), p("schooldesk", 3.2, -4.6, 1, 0.9, 0.8), p("crate", 6.8, -1.4, 0.8, 0.7, 0.6),
    // Pieza de la abuela.
    p("cot", 6.6, 3.9, 1.1, 2.1, 0.45, { fire: "A", name: "cama junto a la estufa" }), p("nightstand", 5.5, 4.8, 0.62, 0.55, 0.52), p("chesterfield", 3.2, 4.5, 1.7, 0.85, 0.85, { rot: Math.PI }), p("homerug", 4.6, 2.4, 2.2, 1.6, 0.03, { variant: (style.rug + 5) % 8 }),
  ] : [
    p("homefit", 0.75, -4.1, 1.3, 2.7, 2.3, { variant: 3 }), ...craft.below,
    p("fireplace", -5.2, -4.9, 2.1, 0.9, 1.85, { variant: seed % 2, fire: "A", name: "chimenea sin rejilla" }), p("sofa", -6.7, -1.2, 2, 0.9, 0.85, { rot: Q, variant: seed % 2, fire: "A", name: "sofá con un cargador" }), p("homerug", -4.7, -1.2, 2.6, 1.8, 0.03, { variant: style.rug }), p("table", -4.7, -1.2, 0.9, 0.9, 0.45, { variant: 1 }), p("chesterfield", -4.5, 1.3, 1.7, 0.85, 0.85, { rot: Math.PI }),
    p("shelf", -6.9, 3.4, 1.1, 0.4, 1.1, { rot: Q }), p("terrarium", -4, 4.7, 1.6, 0.8, 1, { rot: Math.PI, variant: 1 }),
    // Cocina y comedor.
    p("stove", 4.75, 0.3, 2.3, 0.85, 0.92, { fire: "K", name: "olla olvidada" }), p("fridge", 6.85, 0.35, 0.8, 0.8, 1.5, { variant: seed % 2 }), p("diner", 5.1, 3.3, 2.2, 1.2, 0.8, { variant: seed % 2 }),
    // Baño y lavado.
    p("bath", 6, -4.7, 2.2, 1, 0.62), p("toilet", 4.1, -4.8, 0.5, 0.7, 0.85), p("sink", 2.9, -5, 1.2, 0.5, 0.9), p("laundry", 6.8, -2, 1.7, 0.8, 1, { rot: -Q, fire: "C", name: "secadora con pelusa" }),
  ];
  let walls = above
    ? [...partition(true, 1.9, -D / 2, D / 2, [[-2.1, -0.9], [0.7, 1.9]]), ...partition(false, 0.3, -W / 2, 1.9, [[-2.6, -1.3]]), ...partition(false, 0, 1.9, W / 2, [])]
    : [...partition(true, 1.9, -D / 2, D / 2, [[1.5, 2.8]]), ...partition(false, -0.4, 1.9, W / 2, [[2.1, 3.45]]).filter((w) => w.w > 0.3)];
  let stations: ReadonlyArray<readonly [ExtinguisherType, number, number]> = above ? [["A", 0.9, 1.1], ["ABC", -2, -1.6]] : [["K", 2.6, 3.9], ["ABC", 1.2, 4.6], ["A", -1.3, 4.6]];
  let hazards = above ? risks(ABOVE, i, [[-0.6, -1.4], [-2.4, 3.9]]) : risks(BELOW, i, [[-2.2, 2.7], [3.3, 1.9], [-2.4, -2]]);
  let folk = above ? [kin(2, 3.6, 1.8), kin(3, -3.4, -2.3)] : [kin(0, -1, -0.6), kin(1, -3, 0)];
  let zones: Array<[string, number, number, number, number, string]> = above
    ? [["Rincón de arriba", -W / 2, 1.9, -D / 2, 0.3, a], ["Dormitorio grande", -W / 2, 1.9, 0.3, D / 2, b], ["Pieza de los peques", 1.9, W / 2, -D / 2, 0, a], ["Pieza tranquila", 1.9, W / 2, 0, D / 2, b]]
    : [["Living", -W / 2, 1.9, -D / 2, D / 2, a], ["Cocina y comedor", 1.9, W / 2, -0.4, D / 2, style.tile[1]], ["Baño y lavado", 1.9, W / 2, -D / 2, -0.4, "#c4dfe4"]];
  // Cuatro repartos: la planta de siempre, otra con cocina al frente y living al fondo, y las dos en espejo.
  const kind = (i + id.length) % 4, other = kind % 2 === 1, flip = kind > 1 ? -1 : 1;
  let stair = above ? { x: 0.7, z: -2.25 } : { x: 0.75, z: -2.2 }, start = above ? { x: 0.7, z: -1.5 } : { x: 0, z: D / 2 - 2 };
  if (other) ({ ground, pieces, walls, stations, hazards, folk, zones, stair, start } = above ? {
    ground: [...planks(0, 0, W, D, [a, b]), [0.9, -0.05, 12.6, 1.5, style.trim, true] as Patch, [0.9, -0.05, 12.2, 1.1, "#fff6e4", true] as Patch],
    // Del pasillo salen el dormitorio grande, la pieza de los peques y la de la abuela; el oficio, en el rincón abierto.
    pieces: [p("homefit", -6.7, -4.1, 1.3, 2.6, 0.9, { variant: 4 }), ...craft.above.map(([k, x, z, w, d, h, e]): OutPiece => [k, x, -z, w, d, h, { ...e, rot: Math.PI + (e?.rot ?? 0) }]), p("homerug", -3.6, 2.4, 2.2, 1.6, 0.03, { variant: style.rug }),
      p("guestbed", -4.3, -4.1, 2, 2.3, 0.75, { variant: seed % 3, fire: "A", name: "cama con calientacamas" }), p("nightstand", -2.8, -5, 0.62, 0.55, 0.52), p("shelf", 0, -5.1, 1.1, 0.4, 1.1, { fire: "A", name: "ropero" }), p("homerug", -1.5, -3.2, 2.2, 1.6, 0.03, { variant: (style.rug + 2) % 8 }),
      p("bunk", 6.7, -4.1, 1.15, 2.3, 1.7), p("schooldesk", 2.2, -4.7, 1, 0.9, 0.8), p("crate", 4.9, -5, 0.8, 0.7, 0.6), p("homerug", 4.3, -3, 2.2, 1.6, 0.03, { variant: (style.rug + 4) % 8 }),
      p("cot", 6.8, 4, 1.1, 2.1, 0.45, { fire: "A", name: "cama junto a la estufa" }), p("nightstand", 5.7, 4.9, 0.62, 0.55, 0.52), p("chesterfield", 2.7, 4.7, 1.7, 0.85, 0.85, { rot: Math.PI }), p("homerug", 4.2, 2.9, 2.2, 1.6, 0.03, { variant: (style.rug + 5) % 8 })],
    walls: [...partition(false, -1.3, -5.6, W / 2, [[-3.6, -2.3], [3, 4.3]]), ...partition(true, -5.6, -D / 2, -1.3, []), ...partition(true, 0.9, -D / 2, -1.3, []), ...partition(false, 1.2, -0.4, W / 2, [[1.4, 2.7]]), ...partition(true, -0.4, 1.2, D / 2, [])],
    stations: [["A", -7, 0.5], ["ABC", 6.9, 0]], hazards: risks(ABOVE, i, [[-4.7, -0.2], [0.5, 3]]), folk: [kin(2, 4.4, 2.2), kin(3, -2.6, 1.9)],
    zones: [["Dormitorio grande", -5.6, 0.9, -D / 2, -1.3, b], ["Pieza de los peques", 0.9, W / 2, -D / 2, -1.3, a], ["Pieza tranquila", -0.4, W / 2, 1.2, D / 2, b], ["Rincón de arriba", -W / 2, -0.4, -1.3, D / 2, a]], stair: { x: -6.7, z: -2.2 }, start: { x: -6.7, z: -1.1 },
  } : {
    ground: [...planks(0, 0, W, D, [a, b]), ...tiles(-4.05, 2.3, 6.9, 6.3, style.tile), ...tiles(-2.75, -3.2, 4.2, 4.4, ["#e6f1f3", "#c4dfe4"], 0.7)],
    pieces: [p("homefit", -6.7, -4.1, 1.3, 2.7, 2.3, { variant: 3 }), ...craft.below.map(([k, x, z, w, d, h, e]): OutPiece => [k, x + 3.9, z, w, d, h, e]),
      // Baño bajo la escalera.
      p("bath", -1.9, -4.8, 2.2, 1, 0.62), p("toilet", -4.2, -4.9, 0.5, 0.7, 0.85), p("sink", -2.2, -1.4, 1.2, 0.5, 0.9, { rot: Math.PI }),
      // Living al fondo, alrededor de la chimenea.
      p("fireplace", 5.3, -4.9, 2.1, 0.9, 1.85, { variant: seed % 2, fire: "A", name: "chimenea sin rejilla" }), p("sofa", 6.8, -1.6, 2, 0.9, 0.85, { rot: -Q, variant: seed % 2, fire: "A", name: "sofá con un cargador" }), p("homerug", 4.8, -1.6, 2.6, 1.8, 0.03, { variant: style.rug }), p("table", 4.8, -1.6, 0.9, 0.9, 0.45, { variant: 1 }), p("chesterfield", 4.8, 0.6, 1.7, 0.85, 0.85, { rot: Math.PI }),
      // Cocina y comedor, con luz de la calle.
      p("stove", -4.3, -0.4, 2.3, 0.85, 0.92, { fire: "K", name: "olla olvidada" }), p("fridge", -2.3, -0.4, 0.8, 0.8, 1.5, { variant: seed % 2 }), p("diner", -4.4, 2.9, 2.2, 1.2, 0.8, { variant: seed % 2 }), p("laundry", -6.9, 3.9, 1.7, 0.8, 1, { rot: Q, fire: "C", name: "secadora con pelusa" }),
      p("shelf", 7.1, 3.6, 1.1, 0.4, 1.1, { rot: -Q }), p("terrarium", 4.4, 4.9, 1.6, 0.8, 1, { rot: Math.PI, variant: 1 })],
    walls: [...partition(false, -0.95, -W / 2, -0.6, [[-7.3, -5.7]]), ...partition(true, -4.9, -D / 2, -0.95, [[-2.7, -1.4]]), ...partition(true, -0.6, -D / 2, -0.95, [])],
    stations: [["K", -6.9, 1.5], ["ABC", 1.6, 4.7], ["A", 6.9, 1.7]], hazards: risks(BELOW, i, [[-1.6, 1.9], [2.2, 2.4], [1.8, -2]]), folk: [kin(0, 0.6, 0.6), kin(1, 3.4, 2.8)],
    zones: [["Living", -0.6, W / 2, -D / 2, D / 2, a], ["Cocina y comedor", -W / 2, -0.6, -0.95, D / 2, style.tile[1]], ["Baño y escalera", -W / 2, -0.6, -D / 2, -0.95, "#c4dfe4"]], stair: { x: -6.7, z: -2.15 }, start: { x: 0, z: D / 2 - 2 },
  });
  if (flip < 0) {
    ground = ground.map(([x, ...rest]): Patch => [-x, ...rest] as unknown as Patch); walls = walls.map((w) => ({ ...w, x: -w.x }));
    pieces = pieces.map(([k, x, z, w, d, h, e]): OutPiece => [k, -x, z, w, d, h, { ...e, rot: -(e?.rot ?? 0) }]);
    stations = stations.map(([t, x, z]) => [t, -x, z] as const); hazards = hazards.map((h) => ({ ...h, x: -h.x })); folk = folk.map((f) => ({ ...f, x: -f.x }));
    zones = zones.map(([n, x0, x1, z0, z1, c]) => [n, -x1, -x0, z0, z1, c]); stair = { ...stair, x: -stair.x }; start = { ...start, x: -start.x };
  }
  return {
    name: above ? `${homeName(site, i)}, piso de arriba` : homeName(site, i), visitors: [], folk, ground, roof: "hall", crew: [],
    generate: (def: ScenarioDef) => {
      const level = hallLevel({ ...def, palette: { ...def.palette, wall: style.wall, wallTrim: style.trim } }, { wing, name: homeName(site, i), seed: 0x9100 + seed, w: W, d: D, walls, pieces, start, zones, spots: [], stations });
      if (above) { level.furniture = level.furniture.filter((f) => f.kind !== "doorway"); level.doors = [{ ...stair, label: "Bajar la escalera", to: `casa-${i}` }]; }
      else { if (flats) level.doors = [{ ...level.doors![0], label: "Volver a la residencial", to: flats.from }]; level.doors!.push({ ...stair, label: "Subir al segundo piso", to: `casa-${i}-alto` }); }
      level.dress = { style: "paper" };
      if (style.paper) level.paper = { motif: style.paper[0], ink: style.paper[1] };
      return adorn(level, "home", seed);
    },
    plan: { open: `Una casa también se revisa: ${above ? "dormitorios, escalera y lo que se queda enchufado." : "cocina, estufa y enchufes."}`, perRound: 2, hazards, spills: [], cut: { kinds: ["stove", "laundry", "pcdesk", "treadmill"], label: "Cortar la corriente", done: "¡Sin corriente!", lesson: "Primero se corta. Después se apaga." }, lessons: LESSONS, uses: USES },
  };
}
