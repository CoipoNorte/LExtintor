import { actsSave, storeActs } from "../save/actsSave";
import { quests, QUESTS } from "./quests";

/**
 * Las llaves: qué partes del juego están abiertas. Las da cada misión al empezar
 * y todo el juego pregunta aquí. Lo que no tiene llave no se dibuja: ni en gris
 * ni con candado. Las partidas de antes de las misiones las tienen todas.
 */
export const KEYS = {
  encargos: "Encargos de vecinos", oleadas: "Oleadas de focos", mejoras: "Mejorar equipo", brigada: "Brigada y expediciones", compania: "Acompañantes",
  salidas: "Fotos, huerto y rescates", desafios: "Desafíos y duelos", hallazgos: "Escúter, patito y MiPudu", picnic: "Pícnic", casas: "Casas y decoración", pruebas: "Pruebas contra Nube Oscura", calma: "Aprender a calmar", avistar: "Encargos de foto", radio: "Walkie-talkie",
  "juegos-barrio": "Juegos del Centro", juegos: "Todos los juegos", tiendas: "Tiendas de vecinos",
  mochila: "Mochila", agenda: "Agenda", camara: "Cámara y álbum", emblemas: "Emblemas", coleccion: "Colección y marcas",
  metro: "Metro", bus: "Buses", halo: "Aro de piedra",
  "zona:forest": "Forestal", "zona:fundidora": "Fundidora", "zona:cocina": "Restaurante", "zona:servidores": "Centro de datos", "zona:gasolinera": "Gasolinera",
  "zona:laboratorio": "Laboratorio", "zona:playa": "Playa", "zona:represa": "Represa", "zona:basural": "Basural", "zona:reserva": "Reserva",
} as const;
export type Key = keyof typeof KEYS;
export const ALL_KEYS = Object.keys(KEYS) as Key[];

/** Con el mundo entero abierto, como en las partidas anteriores a las misiones. */
export const worldWide = () => actsSave().llaves.includes("todo");
export function has(key: Key): boolean {
  const { llaves, quitadas } = actsSave();
  if (quitadas.includes(key)) return false;
  return llaves.includes("todo") || llaves.includes(key) || quests.reached.some((q) => q.opens.includes(key));
}
export const heldKeys = () => ALL_KEYS.filter(has);
/** Pruebas: dar o quitar una llave; `null`, la maestra. */
export function setKey(key: Key | null, on: boolean) {
  const save = actsSave(), name = key ?? "todo";
  save.llaves = save.llaves.filter((k) => k !== name); save.quitadas = save.quitadas.filter((k) => k !== name);
  if (on && (!key || !has(key))) save.llaves.push(name);
  if (!on && key && has(key)) save.quitadas.push(name);
  storeActs();
}
/** Qué misión abre cada llave. */
export const giverOf = (key: Key) => QUESTS.find((q) => q.opens.includes(key)) ?? null;

/** Juegos que se enseñan en el acto 1. */
export const LOCAL_GAMES: readonly string[] = ["cafe", "pairs", "words", "sums", "hide"];
export const gameKey = (game: string): Key => LOCAL_GAMES.includes(game) ? "juegos-barrio" : "juegos";
export const mayPlay = (game: string) => has(gameKey(game));

/**
 * La llave que pide cada opción de diálogo y cada acción, por su identificador.
 * Manda la primera regla que encaja; `null` es siempre libre. `tests/unlocks.test.ts`
 * comprueba que ninguna opción del juego quede sin declarar.
 */
const RULES: ReadonlyArray<readonly [RegExp, Key | null]> = [
  // Charla, salidas y emergencias
  [/^(close|more|act-|ext:|intro:|nature|learn:|eat:|nimbo:|buu|lab[:-]|reserve:|story:|go:|visit:|tower|trial:|wind|cook-|brew:?$|(act|jump)$)/, null], [/^bus:/, "bus"],
  [/^(wild-more|wild-chat|brigada:(more|menu|how)|bombero-(menu|chat|ext)|inst-chat|anya-(menu|chat)|fox-(menu|tip)|mate-(menu|life)|flora-(menu|halo|life|unlock|wood)|ranger-(life|more)|bug-(tip|why)|relic-clean)$/, null],
  // Encargos
  [/^(care:|care-(finale|scene)$|errand:|cargo)/, "encargos"],
  // Focos y equipo
  [/^wave/, "oleadas"], [/^(train:|bombero-upgrade$|brigada:gear$)/, "mejoras"], [/^brigada:/, "brigada"],
  [/^(anya-duel|duel|duelgo|drill|blaze-start)/, "desafios"],
  // Compañía
  [/^(mate|fox|buddy)-/, "compania"],
  // Salidas al campo
  [/^(photo|bug|relic|flora-(dig|garden|more|stop)|ranger|wine-(help|buy)|field|plot|tool)/, "salidas"],
  [/^proofs?[:-]/, "pruebas"], [/^(find[:-]|scooter|duck)/, "hallazgos"], [/^kit-/, "picnic"],
  // Casas y tiendas
  [/^(cabin:|deco:|home-|chore-|way-home)/, "casas"], [/^(shop:|buy:|pin:|how:|wear:)/, "tiendas"],
  // Juegos sueltos que no dicen su nombre
  [/^(wine-catch|farm-play|race-|terrarium-games|secret-|juegos:|mar:|agua-(travesia|cruce|boyas|patos))/, "juegos"],
];
const GAME = /^(?:play|land-play|brew)[:-]([a-z0-9]+)/;
/** La llave de una opción; `undefined`, si nadie la declaró. */
export function optionKey(id: string): Key | null | undefined {
  const game = GAME.exec(id)?.[1];
  return game ? gameKey(game) : RULES.find(([rule]) => rule.test(id))?.[1];
}
/** ¿Se enseña? Lo no declarado se ve: mejor de más que perder una salida. */
export function optionOpen(id: string): boolean { const key = optionKey(id); return !key || has(key); }
