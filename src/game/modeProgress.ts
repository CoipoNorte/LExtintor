import type { ScenarioId } from "./scenarios";

export interface ModeProgress {
  id: ScenarioId;
  points: number;
  upgradeLevel: number;
  updatedAt: number;
}

const DB_NAME = "raton-bombero-modes";
const STORE = "modes";
const VERSION = 1;

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB no está disponible."));
      return;
    }
    const request = indexedDB.open(DB_NAME, VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "id" });
    };
    request.onerror = () => reject(request.error ?? new Error("No se pudo abrir el guardado de modos."));
    request.onsuccess = () => resolve(request.result);
  });
}

export async function loadModeProgress(id: ScenarioId): Promise<ModeProgress | null> {
  try {
    const db = await openDatabase();
    const value = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).get(id);
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    if (!value || typeof value !== "object") return null;
    const record = value as Partial<ModeProgress>;
    if (typeof record.points !== "number" || typeof record.upgradeLevel !== "number") return null;
    return {
      id,
      points: Math.max(0, Math.floor(record.points)),
      upgradeLevel: Math.max(0, Math.floor(record.upgradeLevel)),
      updatedAt: typeof record.updatedAt === "number" ? record.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

let sealed = false;

/** Borra puntos y mejoras de todos los modos; después ya no se guarda nada más. */
export async function wipeModeProgress(): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).clear();
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error("No se pudieron borrar los modos."));
  });
  sealed = true;
}

export async function saveModeProgress(entry: ModeProgress): Promise<void> {
  if (sealed) return;
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put(entry);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } catch {
    /* El guardado de puntos es best-effort; no debe romper la partida. */
  }
}

export async function loadAllModeProgress(): Promise<ModeProgress[]> {
  try {
    const db = await openDatabase();
    const value = await new Promise<unknown>((resolve, reject) => {
      const tx = db.transaction(STORE, "readonly");
      const request = tx.objectStore(STORE).getAll();
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
    if (!Array.isArray(value)) return [];
    return value
      .filter((item): item is ModeProgress => !!item && typeof item === "object" && typeof (item as ModeProgress).id === "string")
      .map((item) => ({
        id: item.id,
        points: Math.max(0, Math.floor(item.points ?? 0)),
        upgradeLevel: Math.max(0, Math.floor(item.upgradeLevel ?? 0)),
        updatedAt: typeof item.updatedAt === "number" ? item.updatedAt : Date.now(),
      }));
  } catch {
    return [];
  }
}