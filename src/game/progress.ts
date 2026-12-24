import { GENERATOR_VERSION } from "./level";
import { TOP_FLOOR } from "./tower";
import { parseExtinguisherType, type ExtinguisherType } from "./extinguishers";
import type { FloorClearInfo } from "./engine";

export interface RunSave {
  version: 1;
  generatorVersion: number;
  runId: string;
  savedAt: number;
  phase: "playing" | "floorclear";
  floor: number;
  seed: number;
  score: number;
  panic: number;
  elapsed: number;
  extinguished: number;
  streak: number;
  lastExtinguish: number;
  initialFires: number;
  spreadTotal: number;
  spreadRemaining: number;
  player: { x: number; z: number; facing: number };
  npcs: Array<{ id: string; x: number; z: number; state: "panic" | "walk" | "safe" }> | null;
  debris: Array<{ id: string; cleared: boolean; progress: number }> | null;
  fires: Array<{ id: string; hp: number; maxHp: number; age: number; seed: number }>;
  extinguisher?: ExtinguisherType;
  /** Qué extintor queda en cada sitio del piso, tras los cambios. */
  stations?: Array<{ id: string; extinguisher: ExtinguisherType }>;
  /** Se usó el Tipo X: el turno no cuenta para los récords. */
  xUsed?: boolean;
  cleared: boolean;
  floorClear: FloorClearInfo | null;
}

const DB_NAME = "raton-bombero-progress";
const STORE = "checkpoints";
const SLOT = "active";
let connection: Promise<IDBDatabase> | null = null;
let writes: Promise<unknown> = Promise.resolve();

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object";
const number = (v: unknown, min = 0, max = Number.MAX_SAFE_INTEGER): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= min && v <= max;

export function validSave(v: unknown): v is RunSave {
  if (!record(v)) return false;
  const fail = (why: string) => {
    if (typeof process !== "undefined" && process.env?.RATON_DEBUG) console.error("[validSave]", why);
    return false;
  };
  // Los pisos 1 a 10 no cambiaron con los de la torre: esos turnos siguen valiendo.
  const known = v.generatorVersion === GENERATOR_VERSION || (v.generatorVersion === 18 || v.generatorVersion === 19) && number(v.floor, 1, 10);
  if (v.version !== 1 || !known) return fail("version");
  if (typeof v.runId !== "string" || !v.runId || !number(v.savedAt)) return fail("runId/savedAt");
  if (v.phase !== "playing" && v.phase !== "floorclear") return fail("phase");
  if (!number(v.floor, 1, TOP_FLOOR) || !Number.isInteger(v.floor) || !number(v.seed, 0, 2 ** 32 - 1)) return fail("floor/seed");
  if (!number(v.score) || !number(v.panic, 0, 100) || !number(v.elapsed) || !number(v.extinguished)) return fail("score/panic");
  if (!number(v.streak, 1, 5) || !number(v.lastExtinguish, -100) || !number(v.initialFires, 1, 8)) return fail("streak");
  if (!number(v.spreadTotal, 1, 300) || !number(v.spreadRemaining, 0, v.spreadTotal)) return fail("spread");
  if (!record(v.player) || !number(v.player.x, -19, 19) || !number(v.player.z, -14.5, 14.5) || !number(v.player.facing, -10000, 10000)) return fail("player");
  if (!Array.isArray(v.fires) || v.fires.length > 12) return fail("fires");
  if (!v.fires.every((f: unknown) => record(f) && typeof f.id === "string" && number(f.hp, 0.001) && number(f.maxHp, 1) && f.hp <= f.maxHp && number(f.age, -1) && number(f.seed, 0, 1))) return fail("fire fields");
  if (new Set(v.fires.map((f) => f.id)).size !== v.fires.length) return fail("fire dupes");
  if (v.extinguisher !== undefined && parseExtinguisherType(String(v.extinguisher)) !== v.extinguisher) return fail("extinguisher");
  if (v.stations !== undefined) {
    if (!Array.isArray(v.stations) || v.stations.length > 8) return fail("stations");
    if (!v.stations.every((s: unknown) => record(s) && typeof s.id === "string" && parseExtinguisherType(String(s.extinguisher)) === s.extinguisher)) return fail("station fields");
    if (new Set(v.stations.map((s) => s.id)).size !== v.stations.length) return fail("station dupes");
  }
  if (v.cleared !== (v.fires.length === 0)) return fail("cleared");
  if (v.debris != null) {
    if (!Array.isArray(v.debris) || v.debris.length > 12) return fail("debris");
    if (!v.debris.every((d: unknown) => record(d) && typeof d.id === "string" && typeof d.cleared === "boolean" && number(d.progress, 0, 1))) return fail("debris fields");
    if (new Set(v.debris.map((d) => d.id)).size !== v.debris.length) return fail("debris dupes");
  }
  if (v.npcs != null) {
    if (!Array.isArray(v.npcs) || v.npcs.length > 12) return fail("npcs");
    if (!v.npcs.every((n: unknown) => record(n) && typeof n.id === "string" && number(n.x, -19, 19) && number(n.z, -14.5, 14.5) && (n.state === "panic" || n.state === "walk" || n.state === "safe"))) return fail("npc fields");
    if (new Set(v.npcs.map((n) => n.id)).size !== v.npcs.length) return fail("npc dupes");
  }
  if (v.phase === "floorclear") {
    const f = v.floorClear;
    if (!v.cleared || !record(f) || f.floor !== v.floor || f.nextFloor !== v.floor + 1 || f.score !== v.score ||
      !number(f.bonus) || !number(f.time) || !number(f.extinguished)) return fail("floorClear");
  } else if (v.floorClear !== null) return fail("floorClear present");
  return true;
}

function openDatabase() {
  if (connection) return connection;
  connection = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("IndexedDB no está disponible en este navegador."));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    let expired = false;
    const timeout = setTimeout(() => {
      expired = true;
      reject(new Error("El guardado no responde. Cierra otras pestañas del juego y reintenta."));
    }, 8000);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE);
    };
    request.onerror = () => {
      clearTimeout(timeout);
      reject(request.error ?? new Error("No se pudo abrir el guardado local."));
    };
    request.onsuccess = () => {
      clearTimeout(timeout);
      if (expired) {
        request.result.close();
        return;
      }
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        connection = null;
      };
      db.onclose = () => { connection = null; };
      resolve(db);
    };
  }).catch((error: unknown) => {
    connection = null;
    throw error;
  });
  return connection;
}

function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  // Deletion shares the write queue so an older autosave cannot resurrect a lost run.
  const next = writes.then(operation, operation);
  writes = next.catch(() => undefined);
  return next;
}

export async function readProgress(): Promise<RunSave | null> {
  await writes;
  const db = await openDatabase();
  const value = await new Promise<unknown>((resolve, reject) => {
    const transaction = db.transaction(STORE, "readonly");
    const request = transaction.objectStore(STORE).get(SLOT);
    transaction.oncomplete = () => resolve(request.result);
    transaction.onabort = () => reject(transaction.error ?? new Error("No se pudo leer la partida."));
    transaction.onerror = () => reject(transaction.error);
  });
  if (value === undefined) return null;
  if (!validSave(value)) {
    // Old or incompatible save: delete it and start fresh instead of blocking the game.
    try {
      const db2 = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db2.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(SLOT);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } catch { /* ignore cleanup errors */ }
    return null;
  }
  return value;
}

export async function clearProgress(): Promise<void> {
  await enqueue(async () => {
    try {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite");
        tx.objectStore(STORE).delete(SLOT);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      });
    } catch { /* ignore */ }
  });
}

export async function forceWriteProgress(save: RunSave): Promise<void> {
  await clearProgress();
  await writeProgress(save);
}

/** Tras borrar los datos nadie vuelve a guardar: la página está a punto de recargarse. */
let sealed = false;

export async function wipeProgress(): Promise<void> {
  sealed = true;
  try {
    await enqueue(async () => {
      const db = await openDatabase();
      await new Promise<void>((resolve, reject) => {
        const tx = db.transaction(STORE, "readwrite", { durability: "strict" });
        tx.objectStore(STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onabort = () => reject(tx.error ?? new Error("No se pudo borrar la partida."));
      });
    });
  } catch (error) {
    sealed = false;
    throw error;
  }
}

export function writeProgress(save: RunSave | null) {
  if (sealed) return Promise.resolve();
  if (save && !validSave(save)) return Promise.reject(new Error("La partida no pudo validarse para guardar."));
  return enqueue(async () => {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(STORE, "readwrite", { durability: "strict" });
      const store = transaction.objectStore(STORE);
      if (save) store.put(save, SLOT);
      else store.delete(SLOT);
      // Request success is not sufficient: only report success after commit.
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error ?? new Error("El guardado se interrumpió."));
      transaction.onerror = () => reject(transaction.error ?? new Error("No se pudo guardar la partida."));
    });
  });
}