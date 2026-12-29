import { calmChart, type Manner } from "./calmBand";
import { chartOf, type Chart } from "./bandSongs";
import type { ScenarioId } from "../world/scenarios";

/**
 * Qué suena en cada lugar. Un «tema» es una lista corta de canciones; una
 * «escena» es donde se está de verdad (la calle, una casa, el Metro). Caminar
 * por el mapa nunca corta una canción: suena entera y la siguiente ya es del
 * sector en que se esté. Solo cambian la música otra escena o un incendio.
 * De ambiente solo suenan composiciones propias; los clásicos quedan para los pianos.
 */
export type Zone = ScenarioId;
type Song = string;
/** El tema propio de cada mapa. Sus interiores lo tocan bajito, con guitarra o vibráfono. */
export const ZONE_THEME: Record<Zone, Song> = {
  forest: "araucaria", gasolinera: "carretera", cocina: "sofrito", servidores: "lucecitas", fundidora: "yunque", centro: "fuente", laboratorio: "conejos", playa: "marea", represa: "puelche", basural: "sobras", reserva: "",
};
/** Sectores: el lugar con nombre más cercano manda, así el mapa entero queda repartido. El primero lleva el tema del mapa. */
export const SECTOR_SONGS: Record<Zone, ReadonlyArray<readonly [place: string, ...songs: Song[]]>> = {
  forest: [["Campamento", "araucaria", "sendero"], ["Viñedo", "tonada", "araucaria"], ["Cabaña de Nickolai", "arpillera", "araucaria"], ["Huerta", "rocio", "araucaria"], ["Prado", "surco", "araucaria"], ["Pradera", "surco", "claro"], ["Laguna", "claro", "surco"]],
  gasolinera: [["Surtidores", "carretera", "surco"], ["Villa Retén", "pueblito", "carretera"], ["Loma del Viento", "quebrada", "carretera"], ["Explanada de los Bajitos", "medianoche", "carretera"], ["Bosque Quemado", "nieve", "carretera"], ["Humedal", "claro", "carretera"]],
  cocina: [["Terraza", "sofrito", "molino"], ["Mercado", "molino", "sofrito"], ["La Caleta", "vals", "sofrito"], ["Monte de las Castañas", "arpillera", "sofrito"], ["Patio de los Food Trucks", "vitrinas", "sofrito"]],
  servidores: [["Plaza de Fibra", "lucecitas", "medianoche"], ["Colonia Antena", "nave", "lucecitas"], ["Observatorio", "faro", "lucecitas"], ["Laguna Espejo", "rocio", "lucecitas"], ["Pasaje de los Faroles", "medianoche", "lucecitas"], ["Embalse", "claro", "lucecitas"]],
  fundidora: [["Plaza del Engranaje", "yunque", "engranajes"], ["Barrio Yunque", "arpillera", "yunque"], ["Lomas de Cobre", "dunas", "yunque"], ["Patio de Separación", "engranajes", "yunque"], ["Cerros de Escoria", "cumbre", "yunque"]],
  centro: [["Plaza de la Fuente", "fuente", "treinta"], ["Plaza de los Juegos", "vitrinas", "fuente"], ["Plaza de la Lectura", "hojas", "fuente"], ["Parque del Canal", "rocio", "fuente"]],
  laboratorio: [["Plaza del Matraz", "conejos", "rocio"], ["Gran Madriguera", "cristales", "conejos"], ["Laguna Clara", "rocio", "conejos"], ["Cerro Nuevo", "claro", "conejos"], ["Frutales", "molino", "conejos"]],
  playa: [["Plaza de la Costanera", "marea", "dunas"], ["Caleta", "vals", "marea"], ["Dunas", "dunas", "marea"], ["Puerto Puelche", "palafito", "marea"], ["Faro", "faro", "marea"]],
  represa: [["Planta de Agua", "puelche", "surco"], ["Refugio", "nieve", "puelche"], ["Prado Nuevo", "surco", "puelche"], ["Parque Eólico", "quebrada", "puelche"], ["Lago Embalsado", "cumbre", "puelche"]],
  basural: [["Entrada", "sobras", "cima"], ["Las Torres", "cima", "sobras"], ["Río Revuelto", "sobras"], ["Rincón de la Sopa", "sobras", "nieve"], ["La Orilla Negra", "cima", "sobras"]],
  // Aquí no toca nadie: suenan el viento, el agua y las aves (natureVoices.ts).
  reserva: [],
};
/** Lo que duele se cuenta con cuerdas graves: las instalaciones que secan, queman o ensucian. */
const HARMFUL: Readonly<Record<string, Song>> = { sala: "lucecitas", nave: "yunque", atrio: "conejos" };
/** Canción propia de cada local; el resto, la campanita de la puerta. Siempre se turna con el tema de su mapa. */
const ROOM_SONGS: Readonly<Record<string, Song>> = {
  hospital: "nieve", farmacia: "nieve", residencial: "hogar", posada: "hogar", pension: "hogar", miralagos: "hogar", biblioteca: "hojas", colegio: "molino", galeria: "claro", museo: "claro", errores: "claro",
  teatro: "vitrinas", corchea: "fuente", jugueteria: "vitrinas", floreria: "rocio", semilla: "rocio", joyeria: "cristales", ciencia: "cristales", quimica: "rocio", conejario: "conejos", veterinaria: "dunas", rescate: "dunas",
  cafeteria: "hojas", panaderia: "molino", pizzeria: "sofrito", burger: "pueblito", helados: "vitrinas", especias: "arpillera", fideos: "pueblito", cocina: "sofrito", grulla: "dunas", dragon: "medianoche", ciber: "nave", arcadia: "nave", tecno: "lucecitas",
  cine: "medianoche", correo: "sendero", mercado: "molino", caleta: "marea", puerto: "palafito", monono: "vitrinas", bajitos: "medianoche", karts: "carretera", autos: "carretera", repuestos: "engranajes", taller: "engranajes", cobres: "yunque", reciclaje: "engranajes", potable: "puelche",
};
/** Minijuegos: aquí sí, la banda entera. */
const PARTY: readonly Song[] = ["himno", "conejos", "carnaval", "engranajes", "sofrito", "cueca"];

export interface Program { songs: readonly string[]; /** Sin grabaciones a mano, qué sintetizador suple. */ base: "main" | "forest" | "ancient" | "road" | "diner" | "servers" | "foundry" | "vals" | "quebrada" | "corporate" | "executive" | "tonada" }
const BASE: Record<Zone, Program["base"]> = { forest: "forest", gasolinera: "road", cocina: "diner", servidores: "servers", fundidora: "foundry", centro: "tonada", laboratorio: "servers", playa: "vals", represa: "quebrada", basural: "executive", reserva: "ancient" };
const as = (manner: Manner, ...songs: string[]) => songs.filter(Boolean).map((s) => `${s}~${manner}`);

/** Dónde se está, con lo justo para elegir música. */
export interface Whereabouts {
  menu?: boolean; tutorial?: boolean; zone: Zone | null;
  /** Edificio X: época del piso. */
  era?: "classic" | "corporate" | "executive";
  /** Local o casa en que se está; null al aire libre. */
  room?: string | null; home?: boolean; ancient?: boolean; games?: boolean;
  /** Minijuego abierto; el Metro también lo es. */
  arcade?: string | null;
  /** Hay un incendio en marcha en un mapa. */
  fire?: boolean;
  sector?: string | null;
}
export interface Cue { scene: string; theme: string; program: Program }
export function cueFor(w: Whereabouts): Cue {
  const cue = (scene: string, theme: string, base: Program["base"], songs: readonly string[]): Cue => ({ scene, theme, program: { songs, base } });
  if (w.menu) return cue("portada", "portada", "tonada", as("paseo", "invitacion"));
  const base = w.zone ? BASE[w.zone] : "main";
  if (w.arcade === "metro") return cue("metro", "metro", base, as("paseo", "vagon", "medianoche"));
  if (w.arcade) { const k = [...w.arcade].reduce((n, c) => n + c.charCodeAt(0), 0) % PARTY.length; return cue(`juego:${w.arcade}`, `juego:${w.arcade}`, "main", [...PARTY.slice(k), ...PARTY.slice(0, k)]); }
  if (w.tutorial) return cue("simulacro", "simulacro", "main", as("paseo", "sendero", "molino"));
  if (!w.zone) {
    const era = w.era ?? "classic", own = { classic: "peso", corporate: "oficina", executive: "cima" }[era];
    return cue(`edificio:${era}`, `edificio:${era}`, era === "classic" ? "ancient" : era, as("drama", own, era === "classic" ? "nieve" : "peso"));
  }
  if (w.fire) return cue("foco", "foco", "main", as("foco", "brigada"));
  const theme = ZONE_THEME[w.zone];
  if (w.home) return cue(`casa:${w.zone}`, `casa:${w.zone}`, base, [...as("casa", theme), ...as("paseo", "hogar")]);
  if (w.games) return cue(`salon:${w.zone}`, `salon:${w.zone}`, "main", [...as("plaza", "nave", "conejos"), ...as("paseo", "mostrador")]);
  if (w.room && HARMFUL[w.room]) return cue(`dentro:${w.room}`, `dentro:${w.room}`, base, as("drama", HARMFUL[w.room], "oficina"));
  if (w.room) return cue(`dentro:${w.room}`, `dentro:${w.room}`, base, as("casa", ROOM_SONGS[w.room] ?? "mostrador", theme || "hogar"));
  if (w.ancient) return cue("bosque-antiguo", "bosque-antiguo", "ancient", as("paseo", "pehuenal", "claro"));
  const list = SECTOR_SONGS[w.zone];
  if (!list.length) return cue(`calle:${w.zone}`, `calle:${w.zone}`, base, []);
  const [place, ...songs] = list.find(([name]) => name === w.sector) ?? list[0];
  return cue(`calle:${w.zone}`, `calle:${w.zone}:${place}`, base, as(w.zone === "centro" && place === "Plaza de la Fuente" ? "plaza" : w.zone === "basural" ? "escombro" : "paseo", ...songs));
}

/** Metros de más que hay que acercarse a otro sector para que cuente: en la frontera no se duda. */
const LEAN = 9;
export function sectorAt(zone: Zone, marks: ReadonlyArray<{ name: string; x: number; z: number }>, at: { x: number; z: number }, now: string | null): string | null {
  let best: string | null = null, near = Infinity;
  for (const [name] of SECTOR_SONGS[zone]) {
    const spot = marks.find((m) => m.name === name);
    if (!spot) continue;
    const d = Math.hypot(spot.x - at.x, spot.z - at.z) - (name === now ? LEAN : 0);
    if (d < near) { near = d; best = name; }
  }
  return best;
}

/** Tiempos del director, en segundos. */
export const PACE = {
  /** Silencio entre canción y canción: que se oiga el lugar. */
  rest: [4, 8],
  /** Cruce al cambiar de escena: cuánto tarda en irse la que suena, cuándo asoma la nueva y en cuánto sube. */
  fade: 4.2, enter: 2, rise: 1.6,
  /** Con un incendio no hay tiempo que perder, pero tampoco se corta en seco. */
  alarm: { fade: 1.8, enter: 0.7, rise: 0.4 },
  /** Al volver a una escena antes de esto, sigue la canción que quedó a medias. */
  recall: 600,
} as const;

const made = new Map<string, Chart>();
/** «canción~manera» para el conjunto tranquilo; a secas, la banda entera. */
export function scoreOf(key: string): Chart {
  let chart = made.get(key);
  if (!chart) { const [id, manner] = key.split("~"); chart = manner ? calmChart(id, manner as Manner) : chartOf(id); made.set(key, chart); }
  return chart;
}
/** Todo lo que puede llegar a sonar, para las pruebas. */
export function everyCue(): Cue[] {
  const out: Cue[] = [cueFor({ menu: true, zone: null }), cueFor({ tutorial: true, zone: null }), cueFor({ zone: "centro", arcade: "metro" }), cueFor({ zone: "centro", fire: true }), cueFor({ zone: "centro", arcade: "kart" })];
  for (const era of ["classic", "corporate", "executive"] as const) out.push(cueFor({ zone: null, era }));
  for (const zone of Object.keys(ZONE_THEME) as Zone[]) {
    out.push(cueFor({ zone, home: true }), cueFor({ zone, games: true }), cueFor({ zone, ancient: true }));
    for (const [sector] of SECTOR_SONGS[zone]) out.push(cueFor({ zone, sector }));
    for (const room of [...Object.keys(ROOM_SONGS), ...Object.keys(HARMFUL), "otro"]) out.push(cueFor({ zone, room }));
  }
  return out;
}
