import { STATUES } from "../furniture/haloStatues";

/** Lo conseguido en el sendero: tallas, nivel del huerto y mejores marcas. */
export interface TrailSave { statues: Set<number>; garden: number; dry: number; rains: number; /** Etapas de tallas que Flora ya ha celebrado. */ told: number; best: Record<string, number> }
export const TRAIL_KEY = "raton-bombero:trail:v1";
const count = (v: unknown, max: number) => typeof v === "number" && Number.isInteger(v) && v >= 0 ? Math.min(max, v) : 0;

export function loadTrail(): TrailSave {
  const save: TrailSave = { statues: new Set(), garden: 0, dry: 0, rains: 0, told: 0, best: {} };
  try {
    const raw = JSON.parse(localStorage.getItem(TRAIL_KEY) ?? "{}") as Record<string, unknown>;
    if (Array.isArray(raw.statues)) for (const id of raw.statues) if (Number.isInteger(id) && id >= 0 && id < STATUES.length) save.statues.add(id);
    save.garden = count(raw.garden, 3);
    save.dry = count(raw.dry, 99);
    save.rains = count(raw.rains, 9999);
    save.told = count(raw.told, 3);
    for (const [key, value] of Object.entries(raw.best ?? {})) if (typeof value === "number" && Number.isFinite(value)) save.best[key] = value;
  } catch { /* sin almacenamiento o dañado: se empieza de cero */ }
  return save;
}

export function storeTrail(save: TrailSave) {
  try { localStorage.setItem(TRAIL_KEY, JSON.stringify({ ...save, statues: [...save.statues] })); } catch { /* sin almacenamiento */ }
}

/** Apunta una marca si es la mejor. `low`: gana la más pequeña (tiempos y puestos). */
export function keepBest(save: TrailSave, id: string, value: number, low = false): boolean {
  const old = save.best[id];
  if (old !== undefined && (low ? old <= value : old >= value)) return false;
  save.best[id] = value;
  storeTrail(save);
  return true;
}
