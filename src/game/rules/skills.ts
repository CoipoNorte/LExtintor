import type { ScenarioId } from "../world/scenarios";
import type { ExtinguisherType, FireType } from "./extinguishers";

/**
 * Todo lo que se mejora para apagar focos, en un solo sitio:
 * - Cada extintor, 10 niveles, en la zona que lo conoce mejor.
 * - Control de focos, 20 niveles: se apaga antes y el chorro llega más lejos.
 * - Resistencia al calor, 20 niveles: cuántos focos a la vez se aguantan.
 */
export const SKILLS_KEY = "patitas:mejoras:v1";
export const BOTTLES = ["A", "B", "BC", "D", "K", "ABC"] as const;
export type Bottle = (typeof BOTTLES)[number];
export type Craft = "control" | "heat";
export const BOTTLE_TOP = 10, CRAFT_TOP = 20;
/** Quién enseña cada extintor. */
export const SCHOOL: Readonly<Record<Bottle, ScenarioId>> = { A: "forest", B: "gasolinera", BC: "servidores", D: "fundidora", K: "cocina", ABC: "laboratorio" };
export const CRAFTS: Readonly<Record<Craft, { label: string; note: string }>> = {
  control: { label: "Control de focos", note: "Apagas antes con cualquier extintor y el chorro llega más lejos." },
  heat: { label: "Resistencia al calor", note: "Aguantas más focos encendidos a la vez." },
};
/** Se empieza con casco prestado: un foco sin mejoras cuesta el triple que antes de que existieran. */
export const SLOWER = 3;
/** Lo que suma cada nivel. Con todo al máximo se apaga cinco veces más rápido. */
export const GAIN = { bottle: 0.1, control: 0.075, reach: 0.3 / CRAFT_TOP } as const;
export const HEAT = { from: 5, to: 12 } as const;

export const bottleFor = (type: ExtinguisherType): Bottle | null => (BOTTLES as readonly string[]).includes(type) ? type as Bottle : null;
/** La mejora que toca en una zona, si la hay. */
export const schoolOf = (zone: ScenarioId | null): Bottle | null => BOTTLES.find((b) => SCHOOL[b] === zone) ?? null;
/** Focos a la vez con los que se pierde. */
export const heatLimit = (level: number) => HEAT.from + Math.floor((Math.min(CRAFT_TOP, level) * (HEAT.to - HEAT.from)) / CRAFT_TOP);
/** Puntos de la zona por el nivel siguiente de su extintor. */
export const bottlePrice = (level: number) => 80 + level * 45;
/** Monedas por el nivel siguiente de una habilidad. */
export const craftPrice = (level: number) => 10 + level * 6;
/** Misiones de brigada, en cualquier parte del mundo, que piden los científicos para cada prueba del ABC. */
export const trialNeeds = (level: number) => 2 * (level + 1);

interface Saved { bottles: Partial<Record<Bottle, number>>; crafts: Partial<Record<Craft, number>>; moved: boolean; old: boolean }
const whole = (v: unknown, max: number) => typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
const read = (key: string): Record<string, unknown> => { try { const raw: unknown = JSON.parse(localStorage.getItem(key) ?? "{}"); return raw && typeof raw === "object" ? raw as Record<string, unknown> : {}; } catch { return {}; } };

export class Skills {
  private bottles: Partial<Record<Bottle, number>> = {};
  private crafts: Partial<Record<Craft, number>> = {};
  private old = false;
  constructor() {
    const raw = read(SKILLS_KEY) as Partial<Saved>;
    for (const b of BOTTLES) this.bottles[b] = whole(raw.bottles?.[b], BOTTLE_TOP);
    for (const c of ["control", "heat"] as const) this.crafts[c] = whole(raw.crafts?.[c], CRAFT_TOP);
    this.old = raw.old === true;
    if (!raw.moved) this.move();
  }
  /** Lo ganado con la maestría y el equipo de antes no se pierde: vale niveles aquí. */
  private move() {
    const done = read("raton-bombero:mastery:v1"), gear = (read("raton-bombero:brigada:v1").gear ?? {}) as Record<string, unknown>;
    const old = (id: string) => [5, 15, 35, 70, 120].filter((n) => whole(done[id], 9999) >= n).length;
    for (const [bottle, fire] of [["A", "A"], ["B", "B"], ["BC", "C"], ["D", "D"], ["K", "K"]] as const) this.bottles[bottle] = Math.max(this.level(bottle), old(fire));
    this.crafts.control = Math.max(this.craft("control"), Math.min(CRAFT_TOP, 2 * (whole(gear.reach, 3) + whole(gear.flow, 3))));
    this.store();
  }
  /** Niveles comprados zona por zona antes de que todo esto fuera uno solo. */
  inherit(levels: number) { if (this.old) return; this.old = true; this.crafts.control = Math.min(CRAFT_TOP, this.craft("control") + Math.max(0, Math.floor(levels))); this.store(); }
  private store() { try { localStorage.setItem(SKILLS_KEY, JSON.stringify({ bottles: this.bottles, crafts: this.crafts, moved: true, old: this.old } satisfies Saved)); } catch { /* sin almacenamiento: en memoria */ } }
  level(bottle: Bottle) { return this.bottles[bottle] ?? 0; }
  craft(id: Craft) { return this.crafts[id] ?? 0; }
  /** Sube un nivel. Falso si ya no queda. */
  raise(bottle: Bottle): boolean { const now = this.level(bottle); if (now >= BOTTLE_TOP) return false; this.bottles[bottle] = now + 1; this.store(); return true; }
  train(id: Craft): boolean { const now = this.craft(id); if (now >= CRAFT_TOP) return false; this.crafts[id] = now + 1; this.store(); return true; }
  /** Pruebas: fija un nivel. */
  rig(id: Bottle | Craft, level: number) { if (id === "control" || id === "heat") this.crafts[id] = level; else this.bottles[id] = level; this.store(); }
  /** Cuántas veces más rápido que sin mejoras se apaga con este extintor. */
  speed(type: ExtinguisherType) { const b = bottleFor(type); return (1 + (b ? this.level(b) * GAIN.bottle : 0)) * (1 + this.craft("control") * GAIN.control); }
  /** Por cuánto se multiplica el alcance del chorro. */
  get reach() { return 1 + this.craft("control") * GAIN.reach; }
  get limit() { return heatLimit(this.craft("heat")); }
}
/** El extintor propio de cada tipo de fuego, para explicar dónde se mejora. */
export const BOTTLE_OF: Readonly<Partial<Record<FireType, Bottle>>> = { A: "A", B: "B", C: "BC", D: "D", K: "K" };
