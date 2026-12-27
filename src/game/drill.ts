import type { FireType } from "./extinguishers";

/**
 * Sala de entrenamiento de la Compañía 19: fuego de verdad en bandejas de
 * práctica. Cada desafío es una mezcla de focos contra el reloj.
 */
export interface DrillDef { id: string; name: string; fires: readonly FireType[]; time: number; /** Cuántos arden a la vez. */ most: number; tip: string }
export const DRILLS: readonly DrillDef[] = [
  { id: "primeros", name: "Primeros auxilios", fires: ["A", "B", "C"], time: 45, most: 3, tip: "El ABC puede con los tres. El ideal de cada uno, más rápido y con más puntos." },
  { id: "cocina", name: "Noche de cocina", fires: ["K", "A", "C"], time: 50, most: 3, tip: "La grasa pide K. Agua en la sartén, jamás." },
  { id: "taller", name: "Turno de taller", fires: ["D", "B", "C"], time: 50, most: 3, tip: "Metal ardiendo: extintor D y ninguno más." },
  { id: "sorpresa", name: "Lluvia de sorpresas", fires: ["A", "K", "C", "D", "B", "A", "K", "C"], time: 110, most: 2, tip: "Salen de dos en dos. Mira la letra antes de apretar." },
  { id: "cinco", name: "Las cinco letras", fires: ["A", "B", "C", "D", "K"], time: 80, most: 5, tip: "Piensa el recorrido antes de correr: menos cambios, más tiempo." },
];
/** Segundos que cuesta equivocarse de extintor. */
export const DRILL_FINE = 6;
export type DrillMedal = 1 | 2 | 3;
export const DRILL_MEDALS = ["", "Bronce", "Plata", "Oro"] as const;
export const DRILL_POINTS = [0, 20, 35, 60] as const;
export const drillMedal = (left: number, time: number): DrillMedal => (left / time >= 0.4 ? 3 : left / time >= 0.2 ? 2 : 1);

export class Drill {
  left: number;
  private queue: FireType[];
  private pause = 0.6;
  constructor(readonly def: DrillDef) { this.left = def.time; this.queue = [...def.fires]; }
  get waiting() { return this.queue.length; }
  /** Avanza el reloj. Devuelve el foco que hay que encender, o cómo terminó. */
  tick(dt: number, burning: readonly FireType[]): FireType | "won" | "lost" | null {
    this.left = Math.max(0, this.left - dt);
    if (!this.queue.length && !burning.length) return "won";
    if (this.left <= 0) return "lost";
    this.pause -= dt;
    if (this.pause > 0 || burning.length >= this.def.most) return null;
    // Cada bandeja arde de una en una.
    const at = this.queue.findIndex((type) => !burning.includes(type));
    if (at < 0) return null;
    this.pause = 0.25;
    return this.queue.splice(at, 1)[0];
  }
  fine() { this.left = Math.max(0, this.left - DRILL_FINE); }
}

const KEY = "raton-bombero:drills:v1";
/** Mejor medalla de cada desafío. */
export class DrillBook {
  private best: Record<string, number> = {};
  static load(): DrillBook {
    const book = new DrillBook();
    try {
      const raw = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, unknown>;
      for (const { id } of DRILLS) { const n = raw[id]; if (n === 1 || n === 2 || n === 3) book.best[id] = n; }
    } catch { /* sin almacenamiento o dañado: de cero */ }
    return book;
  }
  of(id: string) { return this.best[id] ?? 0; }
  /** Todas en oro. */
  get full() { return DRILLS.every((d) => this.of(d.id) === 3); }
  /** Devuelve true si mejora lo que había. */
  keep(id: string, medal: DrillMedal): boolean {
    if (medal <= this.of(id)) return false;
    this.best[id] = medal;
    try { localStorage.setItem(KEY, JSON.stringify(this.best)); } catch { /* sin almacenamiento */ }
    return true;
  }
}
