export interface ScoreEntry {
  id: string;
  score: number;
  floor: number;
  extinguished: number;
  date: string;
}

const SCORES_KEY = "raton-bombero:scores:v1";
const MUTE_KEY = "raton-bombero:muted:v1";
const TILT_KEY = "raton-bombero:tilt:v1";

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

export function loadMusicSettings(): MusicSettings {
  try {
    const raw = JSON.parse(localStorage.getItem("raton-bombero:music:v1") ?? "null");
    if (typeof raw?.enabled === "boolean" && Number.isFinite(raw?.volume)) {
      return { enabled: raw.enabled, volume: Math.max(0, Math.min(1, raw.volume)) };
    }
  } catch { /* unavailable or invalid preferences */ }
  return { enabled: true, volume: 0.45 };
}

export function saveMusicSettings(settings: MusicSettings) {
  try { localStorage.setItem("raton-bombero:music:v1", JSON.stringify(settings)); }
  catch { /* Preferences are optional; progress uses IndexedDB. */ }
}
