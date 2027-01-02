import { zoneSeen } from "./storage";

/** Lo guardado de la historia: tarjetas vistas, misiones hechas y llaves dadas o quitadas a mano. */
export interface ActsSave { /** Qué misiones había al guardar. */ edicion: number; vistos: string[]; hechas: string[]; /** Lo que va de cada misión: veces, o cosas distintas. */ cuenta: Record<string, number | string[]>; /** Además de las que dan las misiones; `todo` abre todas. */ llaves: string[]; quitadas: string[]; /** Zonas que siguen abiertas al repetir la historia. */ abiertas: string[] }
const KEY = "patitas-actos:v1", STORY = "patitas-historia:v1", STEPS = "patitas-primeros-pasos:v1";
const EDITION = 2;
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
];
/** Un guardado de otra edición: lo ya pasado queda hecho y ninguna puerta abierta se cierra. */
function renew(save: ActsSave): ActsSave {
  if (save.edicion >= EDITION) return save;
  const left = FIRST.findIndex((id) => !save.hechas.includes(id)), at = left < 0 ? FIRST.length : left;
  const past = ADDED.filter(([edition, , before]) => edition > save.edicion && (save.hechas.includes(before) || FIRST.indexOf(before) <= at)).flatMap(([, ids]) => ids);
  // El aro se cruzaba desde el primer día en el Forestal.
  const keys = at >= FIRST.indexOf("metro") && !save.llaves.includes("todo") ? ["halo"] : [];
  return { ...save, edicion: EDITION, hechas: [...new Set([...save.hechas, ...past])], llaves: [...new Set([...save.llaves, ...keys])] };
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
