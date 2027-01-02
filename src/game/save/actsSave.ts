import { zoneSeen } from "./storage";

/** Lo guardado de la historia: tarjetas vistas, misiones hechas y llaves dadas o quitadas a mano. */
export interface ActsSave { /** Qué misiones había al guardar. */ edicion: number; vistos: string[]; hechas: string[]; /** Lo que va de cada misión: veces, o cosas distintas. */ cuenta: Record<string, number | string[]>; /** Además de las que dan las misiones; `todo` abre todas. */ llaves: string[]; quitadas: string[]; /** Zonas que siguen abiertas al repetir la historia. */ abiertas: string[] }
const KEY = "patitas-actos:v1", STORY = "patitas-historia:v1", STEPS = "patitas-primeros-pasos:v1";
const EDITION = 5;
const blank = (): ActsSave => ({ edicion: EDITION, vistos: [], hechas: [], cuenta: {}, llaves: [], quitadas: [], abiertas: [] });
const words = (list: unknown): string[] => Array.isArray(list) ? list.filter((x): x is string => typeof x === "string") : [];
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };

/** Huellas de quien ya jugaba antes de que hubiera misiones. */
const PLAYED = ["raton-bombero:tokens:v1", "raton-bombero:agenda:v1", "raton-bombero:care:v1", "raton-bombero:home:v1", "raton-bombero:brigada:v1", "patitas:mundo-abierto", STEPS];
const ZONES = ["centro", "forest", "gasolinera", "cocina", "servidores", "fundidora", "laboratorio", "playa", "represa", "reserva", "basural"];
/** Qué misiones da por hechas cada capítulo guardado. */
const BEFORE: Record<string, readonly string[]> = {
  vuelta: ["turno"],
  forestal: ["turno", "vecinos", "puertas", "mapa", "limpia", "juego", "pizarra", "retrato", "orden"],
  libre: ["turno", "vecinos", "puertas", "mapa", "limpia", "juego", "pizarra", "retrato", "orden", "metro", "practica", "mejora", "brigada", "emblema", "lola", "mundo"],
};
/** Misiones de la primera edición (0.147), en su orden. */
const FIRST = ["turno", "vecinos", "puertas", "mapa", "limpia", "juego", "pizarra", "retrato", "orden", "metro", "practica", "mejora", "brigada", "emblema", "lola", "mundo"];
/** Las que llegaron después: antes de cuál va cada una. Quien ya pasó por ahí no tiene que volver. */
const ADDED: ReadonlyArray<readonly [edition: number, ids: readonly string[], before: string]> = [
  [2, ["humo"], "juego"], [2, ["mantencion"], "retrato"], [2, ["flores", "macetas", "premios"], "orden"],
  [2, ["bienvenida"], "practica"], [2, ["huerta"], "emblema"], [2, ["paseo", "flora", "animales", "pudu", "halo", "regalos", "ataque", "alta"], "mundo"],
  [3, ["informe", "torre"], "mundo"],
];
/** Las que siguen a la última de la primera edición, según cuándo llegaron. Solo se dan por hechas a quien juega sin historia. */
const AFTER: ReadonlyArray<readonly [edition: number, ids: readonly string[]]> = [
  [3, ["gas-hola", "gas-turno", "gas-derrame", "gas-b", "gas-ola", "gas-campo", "gas-fotos", "datos-hola", "datos-sala", "datos-fila", "datos-c", "datos-ola", "datos-campo", "datos-fotos", "datos-pruebas", "general3", "techo",
    "calor", "refuerzos", "ola33", "bolsas", "restaurante", "coc-hola", "coc-turno", "coc-equipo", "coc-k", "coc-ola", "coc-campo", "coc-fotos", "voluntad", "cuerpo", "recorrido", "porquien", "general6", "fuerza", "horizonte"]],
  // El acto 5 va antes de «horizonte». Quien ya la hizo sigue por él, con todo lo que tenía abierto.
  [4, ["aviso", "fundidora", "fun-hola", "fun-turno", "fun-equipo", "fun-d", "fun-ola", "fun-seco", "fun-huyen", "laboratorio", "lab-hola", "lab-abc", "lab-ola", "lab-huyen", "pared", "piezas", "cobre", "remendar", "ayuda",
    "fun-hongos", "fun-animo", "fun-fotos", "lab-hongos", "lab-animo", "lab-fotos", "oficina", "fun-curar", "lab-curar", "parte", "ronda", "general9"]],
  [5, ["res-hola", "res-calma", "res-fotos", "res-fuego", "res-plantar", "res-adios", "represa", "rep-hola", "rep-campo", "rep-plantas", "rep-hongos", "rep-fotos", "rep-doble", "cascos", "aprendices", "letras7", "juntos", "abc", "letras3", "general15", "radio", "pedir", "costa"]],
];
export const LATER = AFTER.flatMap(([, ids]) => ids);
/** Lo que una edición daba antes de tiempo: desde qué misión, hasta qué edición y qué llaves. Nada abierto se cierra. */
const KEPT: ReadonlyArray<readonly [from: string, before: number, keys: readonly string[]]> = [
  // El aro se cruzaba desde el primer día en el Forestal.
  ["metro", 2, ["halo"]], ["emblema", 3, ["calma"]],
  ["mundo", 3, ["tiendas", "casas", "picnic", "hallazgos", "desafios", "pruebas", "bus", ...["fundidora", "cocina", "servidores", "gasolinera", "laboratorio", "playa", "represa", "basural", "reserva"].map((z) => `zona:${z}`)]],
  ["horizonte", 4, ["hallazgos", "bus", ...["fundidora", "laboratorio", "playa", "represa", "basural", "reserva"].map((z) => `zona:${z}`)]],
  // Desde la quinta, cada costa y cada cerro se abre en su acto.
  ["horizonte", 5, ["playa", "represa", "basural"].map((z) => `zona:${z}`)],
];
/** Un guardado de otra edición: lo ya pasado queda hecho y ninguna puerta abierta se cierra. */
function renew(save: ActsSave): ActsSave {
  if (save.edicion >= EDITION) return save;
  const was = [...FIRST], { hechas } = save, master = save.llaves.includes("todo");
  for (const [edition, ids, before] of ADDED) if (edition <= save.edicion) was.splice(was.indexOf(before), 0, ...ids);
  for (const [edition, ids] of AFTER) if (edition <= save.edicion) was.push(...ids);
  // Desde la cuarta, «horizonte» cierra el acto 5.
  if (save.edicion >= 4) was.push(...was.splice(was.indexOf("horizonte"), 1));
  const left = was.findIndex((id) => !hechas.includes(id)), at = left < 0 ? was.length : left, past = (id: string) => was.includes(id) && was.indexOf(id) <= at;
  const added = ADDED.filter(([edition, , before]) => edition > save.edicion && (hechas.includes(before) || past(before))).flatMap(([, ids]) => ids);
  const keys = master ? [] : KEPT.filter(([from, before]) => before > save.edicion && past(from)).flatMap(([, , list]) => list);
  // Con el mundo abierto y sin haber vuelto a empezar la historia, los actos nuevos no se imponen.
  const free = master && !save.abiertas.length && hechas.includes("mundo") ? LATER : [];
  return { ...save, edicion: EDITION, hechas: [...new Set([...hechas, ...added, ...free])], llaves: [...new Set([...save.llaves, ...keys])] };
}
/** Lo que quedaba pendiente en el curso «Primeros pasos» sigue pendiente como misión. */
const STEP_OF: Record<string, string> = { talk: "vecinos", enter: "puertas", map: "mapa", task: "limpia", agenda: "pizarra", photo: "retrato" };

/** Un guardado anterior a las misiones conserva abierto todo lo que tenía. */
function inherit(save: ActsSave): ActsSave {
  const chapter = read(STORY);
  const played = chapter !== null && chapter !== "nuevo" || ZONES.some(zoneSeen) || PLAYED.some((key) => read(key) !== null);
  if (!played) return save;
  let left: string[] = [];
  try {
    const steps = JSON.parse(read(STEPS) ?? "null") as { on?: boolean; at?: unknown } | null, at = words(steps?.at);
    if (steps?.on === true && at.length) left = Object.keys(STEP_OF).filter((id) => !at.includes(id)).map((id) => STEP_OF[id]);
  } catch { /* curso dañado: nada pendiente */ }
  return { ...save, llaves: ["todo"], hechas: (BEFORE[chapter ?? ""] ?? []).filter((id) => !left.includes(id)) };
}

let now: ActsSave | null = null;
export function actsSave(): ActsSave {
  if (now) return now;
  const save = blank();
  let known = false;
  try {
    const raw = JSON.parse(read(KEY) ?? "null") as Partial<Record<keyof ActsSave, unknown>> | null;
    if (raw && typeof raw === "object") {
      for (const key of ["vistos", "hechas", "llaves", "quitadas", "abiertas"] as const) save[key] = words(raw[key]);
      for (const [id, n] of Object.entries(raw.cuenta ?? {})) if (typeof n === "number" && n > 0) save.cuenta[id] = Math.floor(n); else if (Array.isArray(n)) save.cuenta[id] = words(n);
      known = Array.isArray(raw.hechas);
      save.edicion = typeof raw.edicion === "number" ? raw.edicion : 1;
    }
  } catch { /* dañado: se mira el resto del guardado */ }
  const fresh = known && save.edicion >= EDITION;
  now = fresh ? save : renew(known ? save : inherit({ ...save, edicion: 1 }));
  if (!fresh) storeActs();
  return now;
}
export function storeActs() { try { localStorage.setItem(KEY, JSON.stringify(actsSave())); } catch { /* sin guardado, basta con la memoria */ } }
/** Partida nueva, sin nada abierto. */
export function blankActs() { now = blank(); storeActs(); }
/** Olvida lo leído: se vuelve a mirar el guardado. */
export function rereadActs() { now = null; }
