import { calmChart, type Manner } from "./calmBand";
import { isStyle, townChart, type Style } from "./townBand";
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
/** Cómo se toca en cada mapa. El bosque, al paso y contemplando; la Reserva, en silencio. */
export const ZONE_STYLE: Record<Zone, Style | "paseo"> = {
  forest: "paseo", gasolinera: "ruta", cocina: "fino", servidores: "digital", fundidora: "martillo", centro: "plaza", laboratorio: "ciencia", playa: "verano", represa: "vacaciones", basural: "estridente", reserva: "paseo",
};
/** El tema propio de cada mapa. Suena también en sus interiores. */
export const ZONE_THEME: Record<Zone, Song> = {
  forest: "araucaria", gasolinera: "bencina", cocina: "mantel", servidores: "paquetitos", fundidora: "remaches", centro: "fuente", laboratorio: "probeta", playa: "chala", represa: "maletas", basural: "chatarra", reserva: "",
};
/** La otra pieza propia de cada mapa: se turna con todas las de sus sectores y sus locales. */
export const ZONE_SECOND: Partial<Record<Zone, Song>> = { gasolinera: "peaje", cocina: "postre", servidores: "cablecito", fundidora: "chispas", centro: "semaforo", laboratorio: "pizarra", playa: "pelota", represa: "hamaca", basural: "gaviotas" };
/** Sectores: el lugar con nombre más cercano manda, así el mapa entero queda repartido. El primero lleva el tema del mapa. */
export const SECTOR_SONGS: Record<Zone, ReadonlyArray<readonly [place: string, ...songs: Song[]]>> = {
  forest: [["Campamento", "araucaria", "sendero", "rocio"], ["Viñedo", "tonada", "surco", "araucaria"], ["Cabaña de Nickolai", "arpillera", "cumbre", "araucaria"], ["Huerta", "rocio", "tonada", "araucaria"], ["Prado", "surco", "sendero", "rocio"], ["Pradera", "surco", "claro", "sendero"], ["Laguna", "claro", "dunas", "surco"]],
  gasolinera: [["Surtidores", "bencina", "carretera"], ["Villa Retén", "pueblito", "bencina"], ["Loma del Viento", "carretera", "bencina"], ["Explanada de los Bajitos", "colina", "bencina"], ["Bosque Quemado", "carretera", "bencina"], ["Humedal", "pueblito", "carretera"]],
  cocina: [["Terraza", "mantel", "sofrito"], ["Mercado", "molino", "mantel"], ["La Caleta", "sofrito", "mantel"], ["Monte de las Castañas", "mostrador", "mantel"], ["Patio de los Food Trucks", "vitrinas", "mantel"]],
  servidores: [["Plaza de Fibra", "paquetitos", "nave"], ["Colonia Antena", "nave", "paquetitos"], ["Observatorio", "lucecitas", "paquetitos"], ["Laguna Espejo", "vagon", "paquetitos"], ["Pasaje de los Faroles", "lucecitas", "nave"], ["Embalse", "vagon", "paquetitos"]],
  fundidora: [["Plaza del Engranaje", "remaches", "engranajes"], ["Barrio Yunque", "conejos", "remaches"], ["Lomas de Cobre", "sendero", "remaches"], ["Patio de Separación", "engranajes", "remaches"], ["Cerros de Escoria", "colina", "remaches"]],
  centro: [["Plaza de la Fuente", "fuente", "treinta"], ["Plaza de los Juegos", "vitrinas", "fuente"], ["Plaza de la Lectura", "mostrador", "fuente"], ["Parque del Canal", "molino", "fuente"]],
  laboratorio: [["Plaza del Matraz", "probeta", "conejos"], ["Gran Madriguera", "conejos", "probeta"], ["Laguna Clara", "mostrador", "probeta"], ["Cerro Nuevo", "nave", "probeta"], ["Frutales", "molino", "probeta"]],
  playa: [["Plaza de la Costanera", "chala", "marea"], ["Caleta", "marea", "chala"], ["Dunas", "conejos", "chala"], ["Puerto Puelche", "palafito", "chala"], ["Faro", "sendero", "chala"]],
  represa: [["Planta de Agua", "maletas", "puelche"], ["Refugio", "hogar", "maletas"], ["Prado Nuevo", "puelche", "maletas"], ["Parque Eólico", "sendero", "maletas"], ["Lago Embalsado", "pueblito", "maletas"]],
  basural: [["Entrada", "chatarra", "engranajes"], ["Las Torres", "engranajes", "chatarra"], ["Río Revuelto", "colina", "chatarra"], ["Rincón de la Sopa", "mostrador", "chatarra"], ["La Orilla Negra", "chatarra", "colina"]],
  // Aquí no toca nadie: suenan el viento, el agua y las aves (natureVoices.ts).
  reserva: [],
};
/** El Edificio X, por tramos: juguetón abajo, apurado en medio y un desfile de trombones arriba. */
export const TOWER_SONGS = { classic: ["jugueton", "ascensor", "mostrador", "merienda"], corporate: ["apurado", "fotocopias", "engranajes", "cablecito"], executive: ["trombones", "gerencia", "vitrinas"] } as const satisfies Record<string, readonly [Style, ...Song[]]>;
/** Canción propia de cada local; el resto, la campanita de la puerta. Siempre se turna con el tema de su mapa. */
const ROOM_SONGS: Readonly<Record<string, Song>> = {
  hospital: "hogar", farmacia: "mostrador", residencial: "hogar", posada: "hogar", pension: "hogar", miralagos: "hogar", biblioteca: "molino", colegio: "molino", galeria: "fuente", museo: "fuente", errores: "vitrinas",
  teatro: "vitrinas", corchea: "fuente", jugueteria: "vitrinas", floreria: "pueblito", semilla: "molino", joyeria: "vitrinas", ciencia: "probeta", quimica: "probeta", conejario: "conejos", veterinaria: "conejos", rescate: "conejos",
  cafeteria: "mantel", panaderia: "molino", pizzeria: "sofrito", burger: "pueblito", helados: "vitrinas", especias: "sofrito", fideos: "pueblito", cocina: "sofrito", grulla: "mantel", dragon: "sofrito", ciber: "nave", arcadia: "nave", tecno: "paquetitos",
  cine: "treinta", correo: "sendero", mercado: "molino", caleta: "marea", puerto: "palafito", monono: "vitrinas", bajitos: "colina", karts: "carretera", autos: "carretera", repuestos: "engranajes", taller: "engranajes", cobres: "remaches", reciclaje: "engranajes", potable: "puelche",
};
/** Minijuegos: aquí sí, la banda entera. */
const PARTY = {
  fiesta: ["himno", "conejos", "carnaval", "colina", "molino", "cueca"],
  carrera: ["colina", "engranajes", "torre", "sendero", "himno"],
  cocina: ["sofrito", "molino", "conejos", "cueca", "treinta"],
  calma: ["nave", "lucecitas", "molino", "carretera", "medianoche"],
} as const satisfies Record<string, readonly Song[]>;
/** Qué ánimo pide cada juego; los que no están, fiesta. */
const MOOD: Record<Exclude<keyof typeof PARTY, "fiesta">, string> = {
  carrera: "kart maze rally run jumper chase dune saber brawl royale squad quarter cup tennis pingpong volley swim olympic kayak crossing flag dogs gym forge belt retro",
  cocina: "frenzy pans rush hood pizza tray chop stack cafe burger sushi bento coffee matcha cocoa herbal pantry",
  calma: "stars kite falcon stream pairs words sums english blocks sweets dig tides skip vista dive water snails ants pet",
};
export const partyOf = (id: string): readonly Song[] => PARTY[(Object.keys(MOOD) as Array<keyof typeof MOOD>).find((m) => MOOD[m].split(" ").includes(id)) ?? "fiesta"];

export interface Program { songs: readonly string[]; /** Sin grabaciones a mano, qué sintetizador suple. */ base: "main" | "forest" | "ancient" | "road" | "diner" | "servers" | "foundry" | "vals" | "quebrada" | "corporate" | "executive" | "tonada" }
const BASE: Record<Zone, Program["base"]> = { forest: "forest", gasolinera: "road", cocina: "diner", servidores: "servers", fundidora: "foundry", centro: "tonada", laboratorio: "servers", playa: "vals", represa: "quebrada", basural: "foundry", reserva: "ancient" };
const as = (manner: Manner | Style, ...songs: string[]) => [...new Set(songs.filter(Boolean))].map((s) => `${s}~${manner}`);

/** La canción que mejor cuenta un lugar, tocada como allí. La Reserva no lleva ninguna. */
export const themeOf = (zone: Zone): string[] => as(ZONE_STYLE[zone], ZONE_THEME[zone]);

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
  if (w.menu) return cue("portada", "portada", "tonada", as("plaza", "invitacion", "postigo"));
  const base = w.zone ? BASE[w.zone] : "main";
  if (w.arcade === "metro") return cue("metro", "metro", base, as("plaza", "vagon", "treinta", "semaforo"));
  if (w.arcade) { const k = [...w.arcade].reduce((n, c) => n + c.charCodeAt(0), 0) % partyOf(w.arcade).length, list = partyOf(w.arcade); return cue(`juego:${w.arcade}`, `juego:${w.arcade}`, "main", [...list.slice(k), ...list.slice(0, k)]); }
  // El Profesor Mara también es de bata: ciencia con ritmo.
  if (w.tutorial) return cue("simulacro", "simulacro", "main", as("ciencia", "probeta", "molino", "pizarra"));
  if (!w.zone) { const era = w.era ?? "classic", [style, ...songs] = TOWER_SONGS[era]; return cue(`edificio:${era}`, `edificio:${era}`, era === "corporate" ? "corporate" : "main", as(style, ...songs)); }
  if (w.fire) return cue("foco", "foco", "main", as("foco", "brigada", "relevo"));
  const theme = ZONE_THEME[w.zone], style = ZONE_STYLE[w.zone], second = ZONE_SECOND[w.zone] ?? "";
  if (w.home) return cue(`casa:${w.zone}`, `casa:${w.zone}`, base, as("casa", "hogar", theme || "mostrador", "pantuflas"));
  if (w.games) return cue(`salon:${w.zone}`, `salon:${w.zone}`, "main", as("digital", "nave", "conejos", "mostrador"));
  if (w.room) return cue(`dentro:${w.room}`, `dentro:${w.room}`, base, as(w.zone === "reserva" ? "plaza" : style, ROOM_SONGS[w.room] ?? "mostrador", second || "merienda", theme || "hogar", "merienda"));
  if (w.ancient) return cue("bosque-antiguo", "bosque-antiguo", "ancient", as("paseo", "pehuenal", "claro", "cumbre"));
  const list = SECTOR_SONGS[w.zone];
  if (!list.length) return cue(`calle:${w.zone}`, `calle:${w.zone}`, base, []);
  const [place, own, ...rest] = list.find(([name]) => name === w.sector) ?? list[0];
  return cue(`calle:${w.zone}`, `calle:${w.zone}:${place}`, base, as(style, own, second, ...rest));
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
/** «canción~manera» para el fondo, tranquilo o de barrio; a secas, la banda entera. */
export function scoreOf(key: string): Chart {
  let chart = made.get(key);
  if (!chart) { const [id, manner] = key.split("~"); chart = manner ? isStyle(manner) ? townChart(id, manner) : calmChart(id, manner as Manner) : chartOf(id); made.set(key, chart); }
  return chart;
}
/** Todo lo que puede llegar a sonar, para las pruebas. */
export function everyCue(): Cue[] {
  const out: Cue[] = [cueFor({ menu: true, zone: null }), cueFor({ tutorial: true, zone: null }), cueFor({ zone: "centro", arcade: "metro" }), cueFor({ zone: "centro", fire: true }), cueFor({ zone: "centro", arcade: "kart" })];
  for (const era of ["classic", "corporate", "executive"] as const) out.push(cueFor({ zone: null, era }));
  for (const zone of Object.keys(ZONE_THEME) as Zone[]) {
    out.push(cueFor({ zone, home: true }), cueFor({ zone, games: true }), cueFor({ zone, ancient: true }));
    for (const [sector] of SECTOR_SONGS[zone]) out.push(cueFor({ zone, sector }));
    for (const room of [...Object.keys(ROOM_SONGS), "otro"]) out.push(cueFor({ zone, room }));
  }
  return out;
}
