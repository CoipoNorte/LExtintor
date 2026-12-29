import type { ScenarioId } from "./scenarios";

/**
 * El tiempo del juego: un calendario apurado y el clima que trae cada hora.
 * Diez minutos de juego son dos horas allá, así que un día dura dos horas y
 * una estación, siete días. El clima sale de la fecha y de la zona: no se
 * guarda, y quien vuelve a la misma hora encuentra el mismo cielo.
 */
export const HOURS_PER_SECOND = 2 / 600;
export type DayPart = "madrugada" | "mañana" | "mediodía" | "tarde" | "noche";
export const PARTS: ReadonlyArray<{ id: DayPart; from: number }> = [{ id: "madrugada", from: 0 }, { id: "mañana", from: 6 }, { id: "mediodía", from: 12 }, { id: "tarde", from: 15 }, { id: "noche", from: 20 }];
export const partIndex = (hour: number) => { let i = PARTS.length - 1; while (PARTS[i].from > hour) i--; return i; };
export const partAt = (hour: number): DayPart => PARTS[partIndex(hour)].id;
export type Season = "primavera" | "verano" | "otoño" | "invierno";
export const SEASONS: readonly Season[] = ["primavera", "verano", "otoño", "invierno"];
export const SEASON_DAYS = 7;
const WEEK = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"] as const;

export type WeatherId = "despejado" | "seco" | "calor" | "viento" | "nublado" | "húmedo" | "neblina" | "llovizna" | "lluvia" | "tormenta";
export interface Weather {
  id: WeatherId; name: string;
  /** Con qué rapidez corre el fuego: 1 es lo normal. */
  fire: number;
  /** Lo que gana o pierde el agua de la zona en cada hora del juego. */
  water: number;
  /** Gotas (0 a 1), niebla (0 a 1), nubes que tapan el sol (0 a 1) y viento (0 a 1). */
  rain: number; mist: number; cloud: number; wind: number;
  /** Lo que se avisa al llegar. Siempre dice qué significa para el fuego. */
  tip: string;
}
const w = (id: WeatherId, name: string, fire: number, water: number, rain: number, mist: number, cloud: number, wind: number, tip: string): Weather => ({ id, name, fire, water, rain, mist, cloud, wind, tip });
export const WEATHER: Record<WeatherId, Weather> = {
  despejado: w("despejado", "Despejado", 1, 0, 0, 0, 0, 0.15, "Cielo limpio. Buen momento para revisar extintores."),
  seco: w("seco", "Aire seco", 1.45, -0.5, 0, 0, 0, 0.3, "El pasto cruje: cualquier brasa prende. Ojo con las colillas."),
  calor: w("calor", "Ola de calor", 1.6, -0.9, 0, 0, 0, 0.1, "Hace muchísimo calor. El agua baja y el fuego corre más."),
  viento: w("viento", "Viento", 1.75, -0.2, 0, 0, 0.15, 1, "Con viento, un foco salta al de al lado. Nada de fogatas."),
  nublado: w("nublado", "Nublado", 0.9, 0.1, 0, 0, 0.45, 0.2, "Nubes bajas. El fuego anda más lento."),
  "húmedo": w("húmedo", "Húmedo", 0.7, 0.3, 0, 0.2, 0.3, 0.05, "El aire viene húmedo: a las brasas les cuesta prender."),
  neblina: w("neblina", "Neblina", 0.65, 0.3, 0, 1, 0.35, 0, "Neblina. Se ve poco: acércate para distinguir el humo."),
  llovizna: w("llovizna", "Llovizna", 0.5, 0.8, 0.4, 0.3, 0.5, 0.1, "Llovizna. La tierra bebe y el fuego se achica."),
  lluvia: w("lluvia", "Lluvia", 0.35, 1.2, 1, 0.35, 0.7, 0.3, "Llueve. Al aire libre el fuego casi no avanza, pero el agua arrastra la basura al río."),
  tormenta: w("tormenta", "Tormenta eléctrica", 0.8, 0.8, 0.75, 0.2, 0.85, 0.7, "Tormenta. Un rayo puede encender un foco aunque llueva."),
};

type Odds = Partial<Record<WeatherId, number>>;
/** Tabla de clima: una fila por zona y una casilla por franja, en el orden de PARTS. */
export const CLIMATE: Record<string, readonly [Odds, Odds, Odds, Odds, Odds]> = {
  // Costa: camanchaca de noche y brisa por la tarde.
  playa: [{ neblina: 5, "húmedo": 3, llovizna: 1 }, { neblina: 3, nublado: 3, despejado: 3 }, { despejado: 5, viento: 2, nublado: 1 }, { viento: 5, despejado: 4 }, { "húmedo": 3, despejado: 3, neblina: 2, lluvia: 1 }],
  // Cajón cordillerano: viento puelche y tormentas de tarde.
  represa: [{ despejado: 4, "húmedo": 2, neblina: 1 }, { despejado: 5, nublado: 2 }, { despejado: 3, viento: 3, seco: 2 }, { viento: 4, tormenta: 2, nublado: 2, lluvia: 1 }, { despejado: 4, viento: 1, lluvia: 1 }],
  // Sierra seca junto a la carretera.
  gasolinera: [{ despejado: 6, "húmedo": 1 }, { despejado: 4, seco: 3 }, { calor: 4, seco: 4, viento: 1 }, { viento: 4, seco: 3, nublado: 1 }, { despejado: 5, seco: 1, llovizna: 1 }],
  servidores: [{ despejado: 5, "húmedo": 1 }, { despejado: 4, seco: 2, nublado: 1 }, { seco: 4, calor: 3 }, { viento: 3, seco: 3, tormenta: 1 }, { despejado: 5, llovizna: 1 }],
  // Valle: rocío y pasto verde.
  cocina: [{ "húmedo": 4, neblina: 2, despejado: 2 }, { "húmedo": 2, despejado: 4, llovizna: 1 }, { despejado: 5, nublado: 2 }, { despejado: 3, viento: 1, lluvia: 1, nublado: 2 }, { "húmedo": 3, despejado: 3, llovizna: 1 }],
  laboratorio: [{ neblina: 3, "húmedo": 3, despejado: 2 }, { llovizna: 1, nublado: 3, despejado: 3 }, { despejado: 4, nublado: 2 }, { nublado: 2, lluvia: 2, despejado: 2 }, { "húmedo": 3, llovizna: 2, despejado: 2 }],
  // Casi desierto.
  fundidora: [{ despejado: 7 }, { seco: 4, despejado: 3 }, { calor: 6, seco: 3 }, { seco: 3, viento: 4 }, { despejado: 5, seco: 2 }],
  centro: [{ despejado: 3, neblina: 2, "húmedo": 1 }, { nublado: 3, despejado: 3, llovizna: 1 }, { despejado: 4, calor: 2, nublado: 1 }, { despejado: 3, viento: 2, lluvia: 1 }, { despejado: 4, nublado: 2, lluvia: 1 }],
  forest: [{ neblina: 3, "húmedo": 3, despejado: 2 }, { despejado: 3, "húmedo": 2, nublado: 2 }, { despejado: 4, seco: 3 }, { seco: 2, viento: 2, tormenta: 1, despejado: 2 }, { "húmedo": 2, despejado: 3, lluvia: 1 }],
  // Junto a la costa, con la bruma que no se levanta.
  basural: [{ neblina: 5, nublado: 3 }, { neblina: 3, nublado: 5 }, { nublado: 4, calor: 2, seco: 1 }, { nublado: 4, viento: 3, llovizna: 1 }, { neblina: 3, nublado: 3, "húmedo": 2 }],
  // Selva fría y araucarias.
  reserva: [{ neblina: 4, lluvia: 2, "húmedo": 3 }, { neblina: 2, llovizna: 3, nublado: 2 }, { nublado: 3, despejado: 3, llovizna: 1 }, { lluvia: 3, tormenta: 1, despejado: 2 }, { lluvia: 2, "húmedo": 3, neblina: 2 }],
};
/** Lo que cada estación empuja: en verano casi no llueve, en invierno no hay olas de calor. */
const TILT: Record<Season, Odds> = {
  primavera: { llovizna: 1.3, viento: 1.2, calor: 0.4 }, verano: { calor: 2, seco: 1.8, lluvia: 0.25, llovizna: 0.4, neblina: 0.7 },
  "otoño": { nublado: 1.6, neblina: 1.4, calor: 0.2, lluvia: 1.4 }, invierno: { lluvia: 3, llovizna: 2.4, calor: 0, seco: 0.3, neblina: 1.5, tormenta: 1.5 },
};
const roll = (text: string) => { let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

export interface Calendar { day: number; hour: number; part: DayPart; season: Season; year: number; weekday: string; dayOfSeason: number }
/** De horas totales a fecha. La partida empieza un lunes de primavera a las ocho. */
export function calendarAt(hours: number): Calendar {
  const day = Math.floor(hours / 24), hour = hours - day * 24, cycle = Math.floor(day / SEASON_DAYS);
  return { day: day + 1, hour, part: partAt(hour), season: SEASONS[cycle % 4], year: Math.floor(cycle / 4) + 1, weekday: WEEK[day % 7], dayOfSeason: day % SEASON_DAYS + 1 };
}
/** El tiempo que hace en una zona a una hora dada. */
export function weatherAt(zone: ScenarioId | string, hours: number): Weather {
  const { day, hour, season } = calendarAt(hours), part = partIndex(hour), row = (CLIMATE[zone] ?? CLIMATE.centro)[part], tilt = TILT[season];
  const list = (Object.keys(row) as WeatherId[]).map((id) => [id, row[id]! * (tilt[id] ?? 1)] as const).filter(([, n]) => n > 0);
  let left = roll(`${zone}/${day}/${part}`) * list.reduce((n, [, v]) => n + v, 0);
  for (const [id, n] of list) if ((left -= n) < 0) return WEATHER[id];
  return WEATHER[list[list.length - 1][0]];
}

/** Lo que cada zona arrastra: la basura sin retirar y cómo viene el agua (0 a 100). */
export interface ZoneState { litter: number; water: number; seen: number }
export interface ClimateSave { hours: number; zones: Record<string, ZoneState> }
export const CLIMATE_KEY = "raton-bombero:clima:v1";
export const START_HOUR = 8;
/** Horas del juego que tarda la basura en llenar una zona que nadie limpia: dos días. */
export const LITTER_HOURS = 48;
/** Desde aquí la basura acumulada ya puede arder sola. */
export const LITTER_DANGER = 0.7;
/** Cuánto se recuerda, como mucho, de una zona sin visitar. */
const AWAY = 72;
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));
const fresh = (seen: number): ZoneState => ({ litter: 0.2, water: 80, seen });

export function loadClimate(): ClimateSave {
  const save: ClimateSave = { hours: START_HOUR, zones: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(CLIMATE_KEY) ?? "{}") as Partial<ClimateSave>;
    if (Number.isFinite(raw.hours) && raw.hours! >= 0) save.hours = raw.hours!;
    for (const [id, z] of Object.entries(raw.zones ?? {})) if (CLIMATE[id] && z && [z.litter, z.water, z.seen].every(Number.isFinite)) save.zones[id] = { litter: clamp(z.litter, 0, 1), water: clamp(z.water, 0, 100), seen: Math.min(z.seen, save.hours) };
  } catch { /* guardado ilegible: se empieza de nuevo */ }
  return save;
}

/** Lleva la cuenta de los días y de cómo está cada zona. */
export class Climate {
  readonly save = loadClimate();
  private unsaved = 0;
  get now() { return calendarAt(this.save.hours); }
  get hours() { return this.save.hours; }
  weather(zone: string) { return weatherAt(zone, this.save.hours); }
  /** Estado de la zona, puesto al día con lo que pasó mientras nadie miraba. */
  zone(id: string): ZoneState {
    const z = (this.save.zones[id] ??= fresh(this.save.hours)), end = this.save.hours;
    let at = Math.max(z.seen, end - AWAY);
    while (end - at > 1e-6) {
      const step = Math.min(1, end - at), sky = weatherAt(id, at);
      // La lluvia limpia el río si no hay basura; si la hay, la arrastra toda adentro.
      z.water = clamp(z.water + step * (sky.rain > 0.3 && z.litter > 0.5 ? -sky.rain * 2.2 : sky.water) - step * z.litter * 0.35, 5, 100);
      z.litter = clamp(z.litter + step / LITTER_HOURS, 0, 1);
      at += step;
    }
    z.seen = end;
    return z;
  }
  /** Avanza el reloj. Devuelve la franja nueva cuando cambia. */
  tick(seconds: number): DayPart | null {
    const before = this.now.part; this.save.hours += seconds * HOURS_PER_SECOND;
    if ((this.unsaved += seconds) > 10) this.store();
    return this.now.part !== before ? this.now.part : null;
  }
  /** Dormir también gasta días. */
  skip(hours: number) { this.save.hours += Math.max(0, hours); this.store(); }
  /** Recoger, arreglar o ensuciar: `litter` y `water` se suman. */
  touch(id: string, litter: number, water: number) { const z = this.zone(id); z.litter = clamp(z.litter + litter, 0, 1); z.water = clamp(z.water + water, 5, 100); this.store(); }
  store() { this.unsaved = 0; try { localStorage.setItem(CLIMATE_KEY, JSON.stringify(this.save)); } catch { /* sin almacenamiento */ } }
}
export const waterWord = (n: number) => (n >= 75 ? "clara" : n >= 45 ? "turbia" : "sucia");

/** Por qué se enciende un foco sin aviso, y cuánto pesa cada motivo ahora mismo. */
export type Origin = "descuido" | "maldad" | "basura" | "natural";
export function originOdds(sky: Weather, part: DayPart, litter: number): Record<Origin, number> {
  const dark = part === "noche" || part === "madrugada";
  return {
    descuido: dark ? 2 : 5,
    maldad: dark ? 2.5 : 0.8,
    basura: litter < LITTER_DANGER ? 0 : 1 + (litter - LITTER_DANGER) * 14 * (sky.rain > 0.3 ? 0.2 : 1),
    natural: sky.id === "tormenta" ? 6 : part === "mediodía" && (sky.id === "seco" || sky.id === "calor") ? 3 : sky.id === "viento" ? 1.5 : 0,
  };
}
export function pickOrigin(odds: Record<Origin, number>, random: number): Origin {
  const list = Object.entries(odds) as Array<[Origin, number]>; let left = random * list.reduce((n, [, v]) => n + v, 0);
  for (const [id, n] of list) if (n > 0 && (left -= n) < 0) return id;
  return "descuido";
}
