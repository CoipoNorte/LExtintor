import { today } from "./flat/talks";
import { KITCHENS, starsOf } from "./kitchens";

/**
 * El reto del día de «¡Comedor lleno!»: la misma cocina y los mismos pedidos
 * para todo el mundo. Se puede repetir; cuenta la mejor marca de hoy.
 */
export const DAY_KEY = "patitas-reto-comedor:v1";
export const dayKitchen = (day: number) => ((day * 5) % KITCHENS.length + KITCHENS.length) % KITCHENS.length;
/** Azar que siempre sale igual con la misma semilla. */
export function dayRoll(day: number): () => number {
  let s = (day * 0x9e3779b1) >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export class DayChallenge {
  constructor(private readonly clock: () => number = today) {}
  get day() { return this.clock(); }
  get level() { return dayKitchen(this.day); }
  get best(): number {
    try { const raw = JSON.parse(localStorage.getItem(DAY_KEY) ?? "null") as { day?: unknown; best?: unknown } | null; return raw?.day === this.day && typeof raw.best === "number" && raw.best > 0 ? raw.best : 0; } catch { return 0; }
  }
  /** Apunta la marca; dice si es la mejor de hoy. */
  keep(score: number): boolean {
    if (score <= this.best) return false;
    try { localStorage.setItem(DAY_KEY, JSON.stringify({ day: this.day, best: score })); } catch { /* sin almacenamiento */ }
    return true;
  }
}
export interface DayCard { kitchen: string; date: string; score: number; served: number; lost: number; stars: number; cooks: 1 | 2 }
export const dayCard = (level: number, score: number, served: number, lost: number, cooks: 1 | 2, now = new Date()): DayCard =>
  ({ kitchen: KITCHENS[level].name, date: now.toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" }), score, served, lost, stars: starsOf(score), cooks });
