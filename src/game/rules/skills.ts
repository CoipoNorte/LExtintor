import type { ScenarioId } from "../world/scenarios";
import type { ExtinguisherType, FireType } from "./extinguishers";

/**
 * Todo lo que se mejora, en un solo sitio y con una sola moneda:
 * - Cada extintor, 20 niveles, en la zona que lo conoce mejor.
 * - Control de focos, 40 niveles: se apaga antes y el chorro llega más lejos.
 * - Resistencia al calor, 40 niveles: cuántos focos a la vez se aguantan.
 * - Cinco ramas de oficio, que enseñan los vecinos (`trades.ts`).
 * La primera mitad de cada extintor y de lo general rinde igual que siempre; la
 * segunda suma menos por nivel. Los precios, todos juntos aquí abajo.
 */
export const SKILLS_KEY = "patitas:mejoras:v1";
export const BOTTLES = ["A", "B", "BC", "D", "K", "ABC"] as const;
export type Bottle = (typeof BOTTLES)[number];
export type Craft = "control" | "heat";
export const BRANCHES = ["calm", "photo", "garden", "relic", "bag"] as const;
export type Branch = (typeof BRANCHES)[number];
export const BOTTLE_TOP = 20, CRAFT_TOP = 40;
/** Hasta aquí cada nivel rinde lo de siempre. */
export const BOTTLE_HALF = 10, CRAFT_HALF = 20;
export const BRANCH_TOP: Readonly<Record<Branch, number>> = { calm: 10, photo: 10, garden: 10, relic: 10, bag: 6 };
/** Lo que enseña un vecino con su primer emblema; el resto, con el de oficio. */
export const BRANCH_TASTE = 2;
/** Quién enseña cada extintor. */
export const SCHOOL: Readonly<Record<Bottle, ScenarioId>> = { A: "forest", B: "gasolinera", BC: "servidores", D: "fundidora", K: "cocina", ABC: "laboratorio" };
export const CRAFTS: Readonly<Record<Craft, { label: string; note: string }>> = {
  control: { label: "Control de focos", note: "Apagas antes con cualquier extintor y el chorro llega más lejos." },
  heat: { label: "Resistencia al calor", note: "Aguantas más focos encendidos a la vez." },
};
/** Se empieza con casco prestado: un foco sin mejoras cuesta el triple que antes de que existieran. */
export const SLOWER = 3;
/** Lo que suma cada nivel, en la primera mitad y en la segunda. */
export const GAIN = { bottle: [0.1, 0.03], control: [0.075, 0.02], reach: [0.015, 0.003] } as const;
export const HEAT = { from: 5, mid: 12, to: 16 } as const;
/** Suma de una mejora: entera hasta la mitad y más suave después. */
export const gain = ([first, later]: readonly [number, number], level: number, half: number) => Math.min(level, half) * first + Math.max(0, level - half) * later;

export const bottleFor = (type: ExtinguisherType): Bottle | null => (BOTTLES as readonly string[]).includes(type) ? type as Bottle : null;
/** La mejora que toca en una zona, si la hay. */
export const schoolOf = (zone: ScenarioId | null): Bottle | null => BOTTLES.find((b) => SCHOOL[b] === zone) ?? null;
/** Focos a la vez con los que se pierde. */
export const heatLimit = (level: number) => level <= CRAFT_HALF ? HEAT.from + Math.floor((level * (HEAT.mid - HEAT.from)) / CRAFT_HALF)
  : HEAT.mid + Math.floor(((Math.min(CRAFT_TOP, level) - CRAFT_HALF) * (HEAT.to - HEAT.mid)) / (CRAFT_TOP - CRAFT_HALF));
// Precios, en monedas, del nivel siguiente. Un día de juego con la agenda da unas cien (`tests/economy.test.ts`).
export const bottlePrice = (level: number) => level < BOTTLE_HALF ? 8 + level * 3 : 40 + (level - BOTTLE_HALF) * 5;
export const craftPrice = (level: number) => level < CRAFT_HALF ? 10 + level * 4 : 90 + (level - CRAFT_HALF) * 5;
export const branchPrice = (id: Branch, level: number) => id === "bag" ? 20 + level * 12 : 12 + level * 6;
/** Puntos de zona por cada moneda, al cambiar los ahorrados de antes. Así rinden lo mismo que comprando niveles. */
export const POINTS_PER_COIN = 12;
/** Misiones de brigada, en cualquier parte del mundo, que piden los científicos para cada prueba del ABC. */
export const trialNeeds = (level: number) => level < BOTTLE_HALF ? 2 * (level + 1) : Math.min(TRIAL_MISSIONS, 2 * BOTTLE_HALF + level + 1 - BOTTLE_HALF);

/** Nunca se piden más misiones de las que hay en el mundo. */
const TRIAL_MISSIONS = 24;

interface Saved { branches?: Partial<Record<Branch, number>>; /** Los puntos ahorrados ya se cambiaron por monedas. */ paid?: boolean; bottles: Partial<Record<Bottle, number>>; crafts: Partial<Record<Craft, number>>; moved: boolean; old: boolean }
const whole = (v: unknown, max: number) => typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0;
const read = (key: string): Record<string, unknown> => { try { const raw: unknown = JSON.parse(localStorage.getItem(key) ?? "{}"); return raw && typeof raw === "object" ? raw as Record<string, unknown> : {}; } catch { return {}; } };

export class Skills {
  private bottles: Partial<Record<Bottle, number>> = {};
  private crafts: Partial<Record<Craft, number>> = {};
  private branches: Partial<Record<Branch, number>> = {};
  private old = false;
  private paid = false;
  constructor() {
    const raw = read(SKILLS_KEY) as Partial<Saved>;
    for (const b of BOTTLES) this.bottles[b] = whole(raw.bottles?.[b], BOTTLE_TOP);
    for (const c of ["control", "heat"] as const) this.crafts[c] = whole(raw.crafts?.[c], CRAFT_TOP);
    for (const b of BRANCHES) this.branches[b] = whole(raw.branches?.[b], BRANCH_TOP[b]);
    this.old = raw.old === true; this.paid = raw.paid === true;
    if (!raw.moved) this.move();
  }
  /** Lo ganado con la maestría y el equipo de antes no se pierde: vale niveles aquí. */
  private move() {
    const done = read("raton-bombero:mastery:v1"), gear = (read("raton-bombero:brigada:v1").gear ?? {}) as Record<string, unknown>;
    const old = (id: string) => [5, 15, 35, 70, 120].filter((n) => whole(done[id], 9999) >= n).length;
    for (const [bottle, fire] of [["A", "A"], ["B", "B"], ["BC", "C"], ["D", "D"], ["K", "K"]] as const) this.bottles[bottle] = Math.max(this.level(bottle), old(fire));
    this.crafts.control = Math.max(this.craft("control"), Math.min(CRAFT_HALF, 2 * (whole(gear.reach, 3) + whole(gear.flow, 3))));
    this.store();
  }
  /** Niveles comprados zona por zona antes de que todo esto fuera uno solo. */
  inherit(levels: number) { if (this.old) return; this.old = true; this.crafts.control = Math.min(CRAFT_TOP, this.craft("control") + Math.max(0, Math.floor(levels))); this.store(); }
  /** Monedas por los puntos que se tenían ahorrados, en todas las zonas. Una sola vez. */
  cashIn(points: number): number { if (this.paid) return 0; this.paid = true; this.store(); return Number.isFinite(points) ? Math.ceil(Math.max(0, points) / POINTS_PER_COIN) : 0; }
  private store() { try { localStorage.setItem(SKILLS_KEY, JSON.stringify({ bottles: this.bottles, crafts: this.crafts, branches: this.branches, paid: this.paid, moved: true, old: this.old } satisfies Saved)); } catch { /* sin almacenamiento: en memoria */ } }
  level(bottle: Bottle) { return this.bottles[bottle] ?? 0; }
  branch(id: Branch) { return this.branches[id] ?? 0; }
  craft(id: Craft) { return this.crafts[id] ?? 0; }
  /** Sube un nivel. Falso si ya no queda. */
  raise(bottle: Bottle): boolean { const now = this.level(bottle); if (now >= BOTTLE_TOP) return false; this.bottles[bottle] = now + 1; this.store(); return true; }
  train(id: Craft): boolean { const now = this.craft(id); if (now >= CRAFT_TOP) return false; this.crafts[id] = now + 1; this.store(); return true; }
  learn(id: Branch): boolean { const now = this.branch(id); if (now >= BRANCH_TOP[id]) return false; this.branches[id] = now + 1; this.store(); return true; }
  /** Pruebas: fija un nivel. */
  rig(id: Bottle | Craft | Branch, level: number) { if ((BRANCHES as readonly string[]).includes(id)) this.branches[id as Branch] = level; else if (id === "control" || id === "heat") this.crafts[id] = level; else this.bottles[id as Bottle] = level; this.store(); }
  /** Cuántas veces más rápido que sin mejoras se apaga con este extintor. */
  speed(type: ExtinguisherType) { const b = bottleFor(type); return (1 + (b ? gain(GAIN.bottle, this.level(b), BOTTLE_HALF) : 0)) * (1 + gain(GAIN.control, this.craft("control"), CRAFT_HALF)); }
  /** Por cuánto se multiplica el alcance del chorro. */
  get reach() { return 1 + gain(GAIN.reach, this.craft("control"), CRAFT_HALF); }
  get limit() { return heatLimit(this.craft("heat")); }
}
/** El extintor propio de cada tipo de fuego, para explicar dónde se mejora. */
export const BOTTLE_OF: Readonly<Partial<Record<FireType, Bottle>>> = { A: "A", B: "B", C: "BC", D: "D", K: "K" };
