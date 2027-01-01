import { heroInfo, isHeroId, isUnlocked, type HeroId } from "../actors/hero";

export interface ScoreEntry {
  id: string;
  score: number;
  floor: number;
  extinguished: number;
  date: string;
  /** Quién jugó ese turno (los récords antiguos son de Momo). */
  hero?: string;
}

const SCORES_KEY = "raton-bombero:scores:v1";
const SCENARIO_RECORDS_KEY = "raton-bombero:scenario-records:v1";
const MUTE_KEY = "raton-bombero:muted:v1";
const TILT_KEY = "raton-bombero:tilt:v1";
const GYRO_KEY = "raton-bombero:gyro:v1";
const DEBUG_KEY = "raton-bombero:debug:v1";
// La v1 podía quedar marcada sin haber terminado el juego: ya no se lee.
const X_UNLOCK_KEY = "raton-bombero:x-unlock:v2";
const X_ENABLED_KEY = "raton-bombero:x-enabled:v2";

export function loadScores(): ScoreEntry[] {
  try {
    const raw = localStorage.getItem(SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ScoreEntry[];
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((e) => typeof e?.score === "number")
      .sort((a, b) => b.score - a.score)
      .slice(0, 6);
  } catch {
    return [];
  }
}

export function saveScore(entry: Omit<ScoreEntry, "id" | "date">): ScoreEntry[] {
  const scores = loadScores();
  const newEntry: ScoreEntry = {
    ...entry,
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    date: new Date().toISOString(),
  };
  const next = [...scores, newEntry].sort((a, b) => b.score - a.score).slice(0, 6);
  try {
    localStorage.setItem(SCORES_KEY, JSON.stringify(next));
  } catch {
    /* storage may be unavailable */
  }
  return next;
}

export function clearScores(): ScoreEntry[] {
  try {
    localStorage.removeItem(SCORES_KEY);
  } catch {
    /* ignore */
  }
  return [];
}

export interface ScenarioRecord {
  id: string;
  score: number;
  time: number;
  extinguished: number;
  calmed: number;
  date: string;
}

/** Mejor marca de cada escenario de supervivencia. */
export function loadScenarioRecords(): Record<string, ScenarioRecord> {
  try {
    const raw = JSON.parse(localStorage.getItem(SCENARIO_RECORDS_KEY) ?? "null") as Record<string, ScenarioRecord> | null;
    if (!raw || typeof raw !== "object") return {};
    const clean: Record<string, ScenarioRecord> = {};
    for (const [id, record] of Object.entries(raw)) {
      if (record && typeof record.score === "number" && Number.isFinite(record.score)) clean[id] = record;
    }
    return clean;
  } catch {
    return {};
  }
}

export function loadScenarioRecord(id: string): ScenarioRecord | null {
  return loadScenarioRecords()[id] ?? null;
}

/** Guarda la marca solo si mejora la anterior. Devuelve la marca vigente. */
export function saveScenarioRecord(entry: Omit<ScenarioRecord, "date">): ScenarioRecord {
  const records = loadScenarioRecords();
  const previous = records[entry.id];
  if (previous && previous.score >= entry.score) return previous;
  const next: ScenarioRecord = { ...entry, date: new Date().toISOString() };
  records[entry.id] = next;
  try {
    localStorage.setItem(SCENARIO_RECORDS_KEY, JSON.stringify(records));
  } catch {
    /* storage may be unavailable */
  }
  return next;
}

export function loadMuted(): boolean {
  try {
    return localStorage.getItem(MUTE_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveMuted(muted: boolean) {
  try {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
  } catch {
    /* ignore */
  }
}

export function loadTilt(): boolean {
  try {
    return localStorage.getItem(TILT_KEY) === "1";
  } catch {
    return false;
  }
}

/** Mirar moviendo el teléfono en primera persona. */
export function loadGyro(): boolean {
  try { return localStorage.getItem(GYRO_KEY) === "1"; } catch { return false; }
}
export function saveGyro(on: boolean) {
  try { localStorage.setItem(GYRO_KEY, on ? "1" : "0"); } catch { /* sin almacenamiento */ }
}

export function saveTilt(on: boolean) {
  try {
    localStorage.setItem(TILT_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
}

export function loadDebugMode(): boolean {
  try {
    return localStorage.getItem(DEBUG_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveDebugMode(on: boolean) {
  try {
    localStorage.setItem(DEBUG_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
}

export function loadXUnlocked(): boolean {
  try {
    return localStorage.getItem(X_UNLOCK_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveXUnlocked(on: boolean) {
  try {
    localStorage.setItem(X_UNLOCK_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
}

export function loadXEnabled(): boolean {
  try {
    return localStorage.getItem(X_ENABLED_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveXEnabled(on: boolean) {
  try {
    localStorage.setItem(X_ENABLED_KEY, on ? "1" : "0");
  } catch {
    /* ignore */
  }
}

export function formatScore(value: number) {
  return value.toLocaleString("es-ES");
}

const HERO_KEY = "raton-bombero:skin:v1";
const HEROES_KEY = "raton-bombero:heroes:v1";

/** Personajes ganados, además de los pelajes de Momo. */
export function loadUnlockedHeroes(): Set<HeroId> {
  try {
    const raw = JSON.parse(localStorage.getItem(HEROES_KEY) ?? "[]");
    return new Set(Array.isArray(raw) ? raw.filter(isHeroId) : []);
  } catch { return new Set(); }
}

export function saveUnlockedHeroes(heroes: ReadonlySet<HeroId>) {
  try { localStorage.setItem(HEROES_KEY, JSON.stringify([...heroes])); } catch { /* sin almacenamiento */ }
}

export function loadHero(): HeroId {
  try {
    const value = localStorage.getItem(HERO_KEY);
    if (isHeroId(value) && isUnlocked(heroInfo(value), loadUnlockedHeroes())) return value;
  } catch { /* sin almacenamiento */ }
  return "cream";
}

export function saveHero(value: HeroId) {
  try { localStorage.setItem(HERO_KEY, value); } catch { /* optional preference */ }
}

const DUELS_KEY = "raton-bombero:duels:v1";
/** Mejor tiempo ganado en cada dificultad del desafío, en segundos. */
export function loadDuelTimes(): Record<string, number> {
  try {
    const raw = JSON.parse(localStorage.getItem(DUELS_KEY) ?? "{}") as Record<string, unknown>;
    return Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, number] => typeof entry[1] === "number"));
  } catch { return {}; }
}

export function saveDuelTime(level: string, time: number): boolean {
  const times = loadDuelTimes();
  if (times[level] !== undefined && times[level] <= time) return false;
  times[level] = time;
  try { localStorage.setItem(DUELS_KEY, JSON.stringify(times)); } catch { /* sin almacenamiento */ }
  return true;
}

/** Todo lo ganado jugando. Los ajustes de sonido, controles y pantalla no están aquí. */
export function clearGameKeys() {
  const keys = [SCORES_KEY, SCENARIO_RECORDS_KEY, X_UNLOCK_KEY, X_ENABLED_KEY, "raton-bombero:x-unlock:v1", "raton-bombero:x-enabled:v1", HERO_KEY, HEROES_KEY, DUELS_KEY, "raton-bombero:trail:v1", "raton-bombero:care:v1", "raton-bombero:clima:v1", "raton-bombero:brigada:v1", "raton-bombero:expediciones:v1", "raton-bombero:guia:v1", "raton-bombero:mastery:v1", "raton-bombero:field:v1", "raton-bombero:tokens:v1", "raton-bombero:welcome:v1", "raton-bombero:buu:v1", "raton-bombero:nimbo:v1", "raton-bombero:catch:v1", "raton-bombero:proofs:v1", "raton-bombero:coins:v1", "raton-bombero:lola-map:v1", "raton-bombero:portada:v1", "raton-bombero:home:v1", "raton-bombero:wardrobe:v1", "raton-bombero:agenda:v1", "raton-bombero:flora:v1", "raton-bombero:derrame:v1", "raton-bombero:cielo:v1", "raton-bombero:derrame-faena:v1", "raton-bombero:viento:v1", "raton-bombero:encargos:v1", "raton-bombero:paseo:v1", "raton-bombero:reserva:v1", "raton-bombero:estate:v1", "raton-bombero:fauna:v1", "raton-bombero:drills:v1", "raton-bombero:lessons:v1", "raton-bombero:pet:v1", "raton-bombero:retrato:v1", "raton-bombero:visit:v1", "raton-bombero:ayudante:v1", "patitas-historia:v1", "patitas-actos:v1", "patitas-amistades:v1", "patitas-primeros-pasos:v1", "patitas:basural:v1", "patitas:mejoras:v1", "patitas:cosas:v1", "patitas:rio:v1", ZONES_KEY];
  try { for (const key of keys) localStorage.removeItem(key); } catch { /* sin almacenamiento */ }
}

/** Tamaño y transparencia de lo que se ve durante la partida, de 0 a 1. */
/** `zoom`: cuánto se acerca la cámara de siempre; 1 encuadra una habitación. */
export interface HudPrefs { size: number; opacity: number; mapSize: number; mapOpacity: number; padOpacity: number; zoom: number }
/** Valores de fábrica hasta la 0.82: quien no los tocó pasa a los nuevos. */
const OLD_HUD: Partial<HudPrefs> = { opacity: 0.7, mapOpacity: 0.6 };
export const DEFAULT_HUD_PREFS: HudPrefs = { size: 0.85, opacity: 0.5, mapSize: 0.75, mapOpacity: 0.45, padOpacity: 0.7, zoom: 1 };
export const HUD_LIMITS: Record<keyof HudPrefs, [number, number]> = { size: [0.7, 1.3], opacity: [0.2, 1], mapSize: [0.5, 1.4], mapOpacity: [0.2, 1], padOpacity: [0.25, 1], zoom: [0.6, 1.6] };
const WELCOME_KEY = "raton-bombero:welcome:v1";
/** La sugerencia del tutorial solo se enseña hasta que se responde. */
export function wasWelcomed(): boolean {
  try { return localStorage.getItem(WELCOME_KEY) === "1"; } catch { return true; }
}
export function markWelcomed() {
  try { localStorage.setItem(WELCOME_KEY, "1"); } catch { /* sin almacenamiento */ }
}

const ZONES_KEY = "raton-bombero:zones:v1";
const seenZones = (): string[] => {
  try { const list: unknown = JSON.parse(localStorage.getItem(ZONES_KEY) ?? "[]"); return Array.isArray(list) ? list.filter((id): id is string => typeof id === "string") : []; } catch { return []; }
};
/** Zonas cuya presentación ya se ha oído. */
export const zoneSeen = (id: string) => seenZones().includes(id);
export function markZone(id: string) {
  try { localStorage.setItem(ZONES_KEY, JSON.stringify([...new Set([...seenZones(), id])])); } catch { /* sin almacenamiento */ }
}

/** Pruebas: olvida que se conoció. */
export function forgetZone(id: string) { try { localStorage.setItem(ZONES_KEY, JSON.stringify(seenZones().filter((z) => z !== id))); } catch { /* sin almacenamiento */ } }

const HUD_KEY = "raton-bombero:hud:v1";

export function loadHudPrefs(): HudPrefs {
  const prefs = { ...DEFAULT_HUD_PREFS };
  try {
    const raw = JSON.parse(localStorage.getItem(HUD_KEY) ?? "{}") as Partial<Record<keyof HudPrefs, unknown>>;
    for (const key of Object.keys(prefs) as Array<keyof HudPrefs>) {
      const value = raw?.[key];
      if (raw.zoom === undefined && value === OLD_HUD[key]) continue;
      if (typeof value === "number" && Number.isFinite(value)) prefs[key] = Math.min(HUD_LIMITS[key][1], Math.max(HUD_LIMITS[key][0], value));
    }
  } catch { /* valores de fábrica */ }
  return prefs;
}

export function saveHudPrefs(prefs: HudPrefs) {
  try { localStorage.setItem(HUD_KEY, JSON.stringify(prefs)); } catch { /* sin almacenamiento */ }
}

export interface MusicSettings { enabled: boolean; volume: number }

export interface AudioSettings {
  music: MusicSettings;
  stepVolume: number;
  fireVolume: number;
  voiceVolume: number;
  /** Verdadero: las voces tararean. Falso: el lector de texto lee los diálogos. */
  humVoices: boolean;
}

export const DEFAULT_AUDIO: AudioSettings = {
  music: { enabled: true, volume: 0.4 },
  stepVolume: 0.75,
  fireVolume: 1,
  voiceVolume: 0.5,
  humVoices: true,
};

/** Valores de fábrica hasta la 0.13: quien no los tocó pasa a los nuevos. */
const isOldDefault = (s: AudioSettings) =>
  s.music.volume === 0.45 && s.stepVolume === 0.5 && s.fireVolume === 0.3 && s.voiceVolume === 0.5;

export function loadAudioSettings(): AudioSettings {
  try {
    const raw = JSON.parse(localStorage.getItem("raton-bombero:audio:v1") ?? "null");
    if (typeof raw?.music?.enabled === "boolean" && Number.isFinite(raw?.music?.volume) && Number.isFinite(raw?.stepVolume) && Number.isFinite(raw?.fireVolume)) {
      const voiceVolume = Number.isFinite(raw?.voiceVolume) ? Math.max(0, Math.min(1, raw.voiceVolume)) : 0.5;
      const saved: AudioSettings = {
        music: { enabled: raw.music.enabled, volume: Math.max(0, Math.min(1, raw.music.volume)) },
        stepVolume: Math.max(0, Math.min(1, raw.stepVolume)),
        fireVolume: Math.max(0, Math.min(1, raw.fireVolume)),
        voiceVolume,
        humVoices: raw.humVoices !== false,
      };
      return isOldDefault(saved)
        ? { ...DEFAULT_AUDIO, music: { ...DEFAULT_AUDIO.music, enabled: saved.music.enabled }, humVoices: saved.humVoices }
        : saved;
    }
  } catch { /* unavailable or invalid preferences */ }
  return { ...DEFAULT_AUDIO, music: { ...DEFAULT_AUDIO.music } };
}

export function saveAudioSettings(settings: AudioSettings) {
  try { localStorage.setItem("raton-bombero:audio:v1", JSON.stringify(settings)); }
  catch { /* Preferences are optional; progress uses IndexedDB. */ }
}
