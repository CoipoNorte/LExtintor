import { Store } from "./idb";
import type { ScenarioId } from "../world/scenarios";

export interface ModeProgress {
  id: ScenarioId;
  points: number;
  upgradeLevel: number;
  updatedAt: number;
}

const store = new Store("raton-bombero-modes", "modes", { keyPath: "id" });
const whole = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0);

function clean(value: unknown): ModeProgress | null {
  if (!value || typeof value !== "object") return null;
  const { id, points, upgradeLevel, updatedAt } = value as Partial<ModeProgress>;
  if (typeof id !== "string") return null;
  return { id, points: whole(points), upgradeLevel: whole(upgradeLevel), updatedAt: typeof updatedAt === "number" ? updatedAt : Date.now() };
}

/** Lo guardado de un modo, o null si es nuevo. Falla si no se pudo leer: no es lo mismo que no tener nada. */
export async function loadModeProgress(id: ScenarioId): Promise<ModeProgress | null> {
  return clean(await store.read<unknown>((s) => s.get(id)));
}

/** Borra puntos y mejoras de todos los modos; después ya no se guarda nada más. */
export const wipeModeProgress = () => store.wipe();

/** Los puntos se guardan si se puede; no deben romper la partida. */
export async function saveModeProgress(entry: ModeProgress): Promise<void> {
  try { await store.write((s) => s.put(entry)); } catch { /* sin almacenamiento */ }
}

export async function loadAllModeProgress(): Promise<ModeProgress[]> {
  try { return (await store.read<unknown[]>((s) => s.getAll())).flatMap((item) => clean(item) ?? []); } catch { return []; }
}
