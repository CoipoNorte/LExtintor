import type { ArcadeId } from "../arcade/stage";
import type { FireType } from "../rules/extinguishers";
import type { FurnitureKind, LevelDef } from "../world/levelTypes";
import { furnitureCollider } from "../world/levelShape";
import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import type { ScenarioDef, ScenarioId } from "../world/scenarios";
import type { SiteFolk } from "./gasCast";
import type { Wing } from ".";
import { hallLevel, type OutPiece } from "./outskirts";
import type { Patch } from "./patch";
import { isUpper, landing, LANDING, stairwell } from "./upstairs";
import { LOOKS, PLOT, PLOT_H } from "./venueLooks";

/**
 * La Casa de Juegos: un solo lugar para todos los minijuegos. Está en cada zona
 * y por dentro es la misma. En la Reserva no: allí no se construye nada. Abajo, las máquinas y las mesas; arriba, los oficios.
 * En el Forestal, la lista entera la guarda Anya en su casona.
 */
export const GAMES_WING = "juegos";
export const GAMES_HOSTS = ["Tía Rayuela", "Don Dominó"] as const;
export const isGames = (wing?: string | null) => wing === GAMES_WING || wing === `${GAMES_WING}-alto`;
/** Los estantes: todo lo que se puede jugar, ordenado por lo que apetece. */
export const SHELVES: ReadonlyArray<{ id: string; label: string; games: readonly ArcadeId[] }> = [
  { id: "maquinas", label: "Máquinas y carreras", games: ["kart", "dash", "sonic", "castle", "slug", "jumper", "lanes", "bridge", "maze", "retro", "canoe"] },
  { id: "cine", label: "Películas del Cine Halo", games: ["brawl", "dune", "saber", "chase", "braid"] },
  { id: "torneos", label: "Torneos del Dragón", games: ["royale", "cup", "squad", "quarter"] },
  { id: "verde", label: "Cuidar y reciclar", games: ["belt", "drops", "nets"] },
  { id: "mar", label: "Mar y remo", games: ["dive", "kayak", "crossing", "olympic"] },
  { id: "cabeza", label: "Mesa y cabeza", games: ["blocks", "sweets", "pairs", "words", "sums", "english", "pet", "pantry", "piano", "sort"] },
  { id: "cocina", label: "Cocina y barra", games: ["pans", "rush", "hood", "pizza", "tray", "frenzy", "chop", "stack", "cafe", "burger", "sushi", "bento", "coffee", "matcha"] },
  { id: "oficios", label: "Oficios de la brigada", games: ["spill", "fuel", "unload", "dress", "powder", "cast", "crane", "forge", "wires", "breakers", "air", "thermal", "tires", "wash"] },
  { id: "aire", label: "Aire libre", games: ["bow", "kite", "skip", "carrots", "grapes", "stream", "stars", "falcon", "dig", "tides", "water", "ants"] },
  { id: "deporte", label: "Deporte", games: ["pingpong", "tennis", "volley", "gym", "swim", "flag", "hide", "dogs"] },
];
export const SHELF_PAGE = 6;
/** Premios por juegos distintos con medalla. */
export const PASSPORT: ReadonlyArray<{ need: number; coins: number; suit?: string }> = [{ need: 5, coins: 20 }, { need: 12, coins: 30, suit: "arlequin" }, { need: 25, coins: 50 }, { need: 40, coins: 80, suit: "campeon" }];

/** Solar de la casa en cada zona. En el Centro no queda ninguno: se entra por el Cibercafé. */
export const GAMES_PLOTS: Readonly<Partial<Record<ScenarioId, readonly [x: number, z: number]>>> = {
  gasolinera: [40, 12], cocina: [0, -22.6], servidores: [-8, 45], fundidora: [5, -22.8], laboratorio: [26, -1.2], playa: [6, 23], represa: [-31, 49],
};
export const GAMES_VIA: Readonly<Partial<Record<ScenarioId, string>>> = { centro: "ciber" };
export const gamesDoor = (id: ScenarioId) => { const at = GAMES_PLOTS[id]; return at ? { x: at[0], z: at[1] + PLOT.d / 2 + 0.65 } : null; };
const LOOSE = new Set<FurnitureKind>(["tree", "rock", "undergrowth", "flower", "stump", "stones"]);
export function addGamesHouse(level: LevelDef, id: ScenarioId): LevelDef {
  const at = GAMES_PLOTS[id], door = gamesDoor(id), variant = LOOKS.findIndex((l) => l.id === GAMES_WING);
  if (!at || !door) return level;
  const [x, z] = at, { w, d } = PLOT;
  level.furniture = level.furniture.filter((f) => {
    if (!LOOSE.has(f.kind) || f.burnable) return true;
    const c = furnitureCollider(f), [fw, fd] = c ? [c.w, c.d] : [f.w, f.d];
    return !(Math.abs(f.x - x) < (w + fw) / 2 + 0.9 && f.z > z - d / 2 - fd / 2 - 0.6 && f.z < z + d / 2 + fd / 2 + 4);
  });
  level.furniture.push({ id: `${id}-juegos`, kind: "storefront", x, z, w, d, h: PLOT_H.civic, rot: 0, room: 0, burnable: false, variant });
  (level.doors ??= []).push({ ...door, label: "Entrar: Casa de Juegos", to: GAMES_WING });
  return level;
}
const Q = Math.PI / 2, W = 22, D = 14;
type Extra = { rot?: number; variant?: number; fire?: FireType; name?: string; play?: ArcadeId };
const p = (kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra: Extra = {}): OutPiece => [kind, x, z, w, d, h, extra];
const box = (x: number, z: number, play: ArcadeId, variant: number, hot = false, rot = 0) => p("arcadebox", x, z, 0.95, 0.9, 1.8, { variant, play, rot, ...(hot && { fire: "C" as const, name: "máquina recalentada" }) });
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
const who = (name: string, job: string, x: number, z: number, part: Partial<RabbitLook>, ...lines: string[]): SiteFolk => ({ name, job, x, z, look: look(part), lines });
const BELOW: OutPiece[] = [
  box(-9.6, -6, "sonic", 0, true), box(-7.8, -6, "castle", 1), box(-6, -6, "slug", 2), box(-4.2, -6, "dash", 3), box(-2.4, -6, "lanes", 4, true), p("bigscreen", 1.2, -6.5, 3.6, 0.3, 2.2, { play: "jumper" }), box(4.8, -6, "bridge", 5), box(6.6, -6, "maze", 1, true),
  p("pcdesk", -8, -2, 1.8, 0.9, 1.3, { play: "blocks" }), p("pcdesk", -5, -2, 1.8, 0.9, 1.3, { variant: 1, play: "sweets", fire: "C", name: "computador de torneo" }), p("pingpong", -6.6, 2.2, 2.7, 1.5, 0.95), p("longtable", 5.6, -1.8, 3, 1, 0.75, { play: "pairs" }), p("longtable", 5.6, 2, 3, 1, 0.75, { play: "words" }),
  p("sofa", 10.1, 0.6, 2.2, 0.9, 0.8, { rot: -Q, fire: "A", name: "sofá de la espera" }), p("vending", -10.4, 3.4, 0.8, 0.75, 1.75, { rot: Q, fire: "C", name: "máquina de jugos" }), p("trophies", -10.5, 0.6, 1.15, 0.45, 1.05, { rot: Q }), p("plant", 10.2, 6, 0.8, 0.8, 1), p("plant", -10.2, 6.1, 0.8, 0.8, 1),
  p("homefit", 9.6, -5.4, 1.3, 2.7, 2.3, { variant: 3 }),
];
const ABOVE: OutPiece[] = [
  stairwell, p("lids", -4, -5, 1.8, 0.7, 1.75), box(-1.8, -4.9, "pizza", 0), box(0, -4.9, "rush", 3, true), box(1.8, -4.9, "wires", 1), box(3.6, -4.9, "thermal", 2), p("suitrack", 6.2, -5, 2.2, 0.7, 1.9),
  p("sandbin", -5.6, 1, 1.1, 0.7, 0.8), p("workbench", -2.6, 1, 2.4, 0.8, 1, { play: "tires", fire: "A", name: "banco con trapos" }), p("anvil", 1, 1, 1.4, 0.9, 1), p("frontdesk", 4.6, 1, 2.2, 0.8, 1, { variant: 1, play: "cafe" }),
  p("telescope", -6.8, 4.4, 1.2, 1.2, 1.7), p("piano", -3.4, 4.5, 1.6, 1.2, 0.95, { rot: Math.PI }), p("teaset", 0, 4.3, 1.1, 0.9, 0.6), box(3, 4.8, "stream", 4, true, Math.PI), box(4.8, 4.8, "crane", 5, false, Math.PI), p("chesterfield", 7.2, 3, 1.7, 0.85, 0.85, { rot: -Q, fire: "A", name: "sillón del descanso" }),
];
const HOST = who(GAMES_HOSTS[0], "Dueña de la Casa de Juegos", 1.2, -3.4, { species: "cat", ...COATS.guina, eyes: "happy", outfit: "dress", cloth: "#7a4ac0", trim: "#f2d27a", head: "bow", headColor: "#f2c14e", bounce: 1.2 }, "Antes había que cruzar media región para jugar a todo. Ahora solo hay que cruzar esa puerta.", "Una máquina, un enchufe. Si calienta, descansa. Igual que tú.", "Se puede perder. Lo que no se puede es no pedir la revancha.", "Arriba están los oficios: se aprende jugando y nadie se quema.");
const TEACHER = who(GAMES_HOSTS[1], "Maestro de oficios", 1.2, -2.6, { species: "bear", fur: "#5a4a44", light: "#f0dcc0", mark: "#3a2e2a", eyes: "sleepy", girth: 1.1, outfit: "vest", cloth: "#b8564a", trim: "#fff6e4", gear: ["glasses", "bowtie"], tempo: 0.8 }, "Se practica aquí para no improvisar allá.", "Tapa, corte, arena, polvo. Cuatro palabras que salvan cocinas, tableros, talleres y fundiciones.", "Llevo cuarenta años haciendo filas de fichas. Una vez estornudé.");
export function gamesWing(wing: string, via: string | null): Wing | undefined {
  if (!isGames(wing)) return undefined;
  const up = isUpper(wing), v = LOOKS.find((l) => l.id === GAMES_WING)!, [w, d] = up ? [16, 11] : [W, D], [a, b] = v.floor;
  const ground: Patch[] = [[0, 0, w, d, a]];
  for (let r = 0; r * 2 < d; r++) for (let c = r % 2; c * 2 < w; c += 2) { const x0 = -w / 2 + c * 2, z0 = -d / 2 + r * 2, ww = Math.min(2, w / 2 - x0), dd = Math.min(2, d / 2 - z0); ground.push([x0 + ww / 2, z0 + dd / 2, ww, dd, b]); }
  if (!up) ground.push([0, 1, 4, 4, v.board, true], [0, 1, 3.4, 3.4, "#fff6e4", true], [0, 1, 2.8, 2.8, v.board, true]);
  return {
    name: up ? "Casa de Juegos, oficios" : "Casa de Juegos", visitors: [], folk: [up ? TEACHER : HOST], ground, roof: "hall", crew: [],
    generate: (def: ScenarioDef) => {
      const level = hallLevel({ ...def, palette: { ...def.palette, wall: v.wall, wallTrim: v.board } }, {
        wing, name: "Casa de Juegos", seed: up ? 0x7a02 : 0x7a01, w, d, walls: [], pieces: up ? ABOVE : BELOW, start: up ? { x: LANDING.x, z: -1 } : { x: 0, z: D / 2 - 2 },
        zones: up ? [["Taller de oficios", -8, 8, -5.5, 2.4, a], ["Rincón de calma", -8, 8, 2.4, 5.5, b]] : [["Máquinas", -11, 11, -7, -3.6, a], ["Mesas de juego", -11, 11, -3.6, 4, b], ["Entrada", -3, 3, 4, 7, "#fff6e4"]],
        spots: [], stations: up ? [["BC", -4.4, -2.6], ["ABC", 7.3, -1], ["K", -7.3, 1.6]] : [["BC", -10.2, -3.6], ["ABC", 3.2, 6], ["A", 10.2, 3.4]],
      });
      if (up) return landing(level, GAMES_WING);
      if (via) level.doors![0] = { ...level.doors![0], label: "Volver al Cibercafé", to: via };
      level.doors!.push({ x: 9.6, z: -3.5, label: "Subir a los oficios", to: `${GAMES_WING}-alto` });
      return level;
    },
    plan: { open: "Muchas máquinas juntas dan calor. Aire por detrás y pasillos libres.", perRound: 2, spills: [], hazards: up ? [
      { id: "trapos", prop: "rags", x: -4.2, z: -1.4, label: "Guardar los trapos", done: "¡Trapos al tacho con tapa!", lesson: "Los trapos con aceite se calientan solos. Tacho metálico y con tapa." }, { id: "cajas", prop: "boxes", x: -5, z: -0.8, label: "Despejar la escalera", done: "¡Escalera libre!", lesson: "La escalera es la salida. Nada la ocupa, ni un ratito." }, { id: "cable", prop: "cable", x: 5.6, z: -2, label: "Recoger el cable", done: "¡Cable recogido!", lesson: "Un cable pisado mil veces se pela por dentro." },
    ] : [
      { id: "regleta", prop: "strip", x: -3.2, z: -3.8, label: "Separar las regletas", done: "¡Una sola regleta!", lesson: "Regleta sobre regleta, calor sobre calor. Una sola y directa a la pared." }, { id: "cafe", prop: "coffee", x: 2.6, z: 0.4, label: "Retirar el vaso", done: "¡Vaso a salvo!", lesson: "Líquido y enchufe, malos vecinos. Un vaso volcado es un cortocircuito." }, { id: "cajas", prop: "boxes", x: -3, z: 5, label: "Despejar la salida", done: "¡Salida libre!", lesson: "La salida no es una bodega. Libre siempre, también cinco minutos." },
    ], cut: { kinds: ["arcadebox", "pcdesk", "vending"], label: "Cortar la corriente", done: "¡Sin corriente!", lesson: "Primero se corta. Después se apaga." }, lessons: ["Una sala llena de gente necesita dos salidas y las dos abiertas.", "Si una máquina huele a quemado, se corta la corriente. No se sopla."] },
  };
}
