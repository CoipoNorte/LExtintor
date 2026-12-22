export interface ScoreEntry {
  id: string;
  score: number;
  floor: number;
  extinguished: number;
  date: string;
}

const SCORES_KEY = "raton-bombero:scores:v1";
const SCENARIO_RECORDS_KEY = "raton-bombero:scenario-records:v1";
const MUTE_KEY = "raton-bombero:muted:v1";
const TILT_KEY = "raton-bombero:tilt:v1";
const DEBUG_KEY = "raton-bombero:debug:v1";
const X_UNLOCK_KEY = "raton-bombero:x-unlock:v1";
const X_ENABLED_KEY = "raton-bombero:x-enabled:v1";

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
    return localStorage.getItem(X_ENABLED_KEY) !== "0";
  } catch {
    return true;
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

export type MouseColor = "cream" | "gray" | "cocoa";

export function loadMouseColor(): MouseColor {
  try {
    const value = localStorage.getItem("raton-bombero:skin:v1");
    return value === "gray" || value === "cocoa" ? value as MouseColor : "cream";
  } catch { return "cream"; }
}

export function saveMouseColor(value: MouseColor) {
  try { localStorage.setItem("raton-bombero:skin:v1", value); } catch { /* optional preference */ }
}

export interface MusicSettings { enabled: boolean; volume: number }

export interface AudioSettings {
  music: MusicSettings;
  stepVolume: number;
  fireVolume: number;
  voiceVolume: number;
}

export const DEFAULT_AUDIO: AudioSettings = {
  music: { enabled: true, volume: 0.4 },
  stepVolume: 0.75,
  fireVolume: 1,
  voiceVolume: 0.5,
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
      };
      return isOldDefault(saved)
        ? { ...DEFAULT_AUDIO, music: { ...DEFAULT_AUDIO.music, enabled: saved.music.enabled } }
        : saved;
    }
  } catch { /* unavailable or invalid preferences */ }
  return { ...DEFAULT_AUDIO, music: { ...DEFAULT_AUDIO.music } };
}

export function saveAudioSettings(settings: AudioSettings) {
  try { localStorage.setItem("raton-bombero:audio:v1", JSON.stringify(settings)); }
  catch { /* Preferences are optional; progress uses IndexedDB. */ }
}
