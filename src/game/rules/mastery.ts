import type { FireType } from "./extinguishers";

/**
 * Maestría por tipo de fuego: cada foco bien apagado enseña, y también se puede
 * entrenar con el bombero. Cuanto más se sabe de un tipo, antes se apaga.
 */
export const MASTERY_KEY = "raton-bombero:mastery:v1";
/** Focos que hacen falta para cada nivel. */
export const STEPS = [5, 15, 35, 70, 120] as const;
export const GAIN = 0.08;
export const FIRE_KINDS: Record<string, string> = { A: "sólidos", B: "líquidos", C: "eléctricos", D: "metales", K: "grasas" };

export class Mastery {
  private done: Record<string, number> = {};
  static load(): Mastery {
    const m = new Mastery();
    try {
      const raw = JSON.parse(localStorage.getItem(MASTERY_KEY) ?? "{}") as Record<string, unknown>;
      for (const id of Object.keys(FIRE_KINDS)) { const n = raw[id]; if (typeof n === "number" && Number.isFinite(n) && n > 0) m.done[id] = Math.floor(n); }
    } catch { /* sin almacenamiento o dañado: de cero */ }
    return m;
  }
  count(type: FireType) { return this.done[type] ?? 0; }
  level(type: FireType) { return STEPS.filter((n) => this.count(type) >= n).length; }
  speed(type: FireType) { return 1 + this.level(type) * GAIN; }
  /** Puntos que pide el bombero por el nivel siguiente, o null si ya es el último. */
  price(type: FireType): number | null { const level = this.level(type); return level < STEPS.length ? 60 + level * 50 : null; }
  /** Apunta un foco. Devuelve el nivel nuevo si se acaba de subir. */
  gain(type: FireType): number | null { return this.raise(type, this.count(type) + 1); }
  train(type: FireType): number | null { const level = this.level(type); return level < STEPS.length ? this.raise(type, STEPS[level]) : null; }
  private raise(type: FireType, to: number): number | null {
    const before = this.level(type);
    this.done[type] = to;
    try { localStorage.setItem(MASTERY_KEY, JSON.stringify(this.done)); } catch { /* sin almacenamiento */ }
    return this.level(type) > before ? this.level(type) : null;
  }
}
