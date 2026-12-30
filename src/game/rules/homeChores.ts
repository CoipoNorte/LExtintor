import { today } from "../arcade/flat/talks";
import type { FurnitureKind } from "../world/levelTypes";
import type { Verb } from "../actors/actions";

/**
 * Labores de casa: cada clase de mueble abre una, una vez al día. Tener más
 * cosas da más que hacer, y cada labor es una costumbre que evita un accidente.
 */
export interface Chore { id: string; kinds: readonly FurnitureKind[]; label: string; name: string; verb: Verb; lesson: string }
export const CHORES: readonly Chore[] = [
  { id: "regar", kinds: ["plant", "flowerbed", "palm"], label: "Regar plantas", name: "Regar", verb: "water", lesson: "Se riega temprano o al caer la tarde: al mediodía, el agua se evapora." },
  { id: "compost", kinds: ["compost"], label: "Revolver compost", name: "Revolver", verb: "stir", lesson: "Cáscaras y hojas secas, por capas. En unos meses, tierra buena." },
  { id: "reciclar", kinds: ["recyclebins"], label: "Separar envases", name: "Separar", verb: "sort", lesson: "Limpios, secos y aplastados. Las pilas van aparte, al punto limpio." },
  { id: "extintor", kinds: ["extrack"], label: "Ver extintores", name: "Revisar", verb: "check", lesson: "Aguja en verde, seguro puesto y fecha al día. Diez segundos al mes." },
  { id: "gas", kinds: ["counter", "stove"], label: "Limpiar cocina", name: "Limpiar", verb: "wipe", lesson: "La grasa pegada arde. Una campana limpia no le da comida al fuego." },
  { id: "nevera", kinds: ["fridge"], label: "Ordenar la nevera", name: "Ordenar", verb: "open", lesson: "Lo que vence antes, adelante. Botar menos comida también es cuidar el agua." },
  { id: "pelusa", kinds: ["laundry"], label: "Sacar la pelusa", name: "Pelusa", verb: "pull", lesson: "La pelusa seca prende sola con el calor. El filtro se limpia en cada lavado." },
  { id: "chimenea", kinds: ["fireplace"], label: "Barrer la ceniza", name: "Barrer", verb: "sweep", lesson: "Un metro libre alrededor, y la ceniza, fría y en un balde de metal." },
  { id: "enchufes", kinds: ["desk", "pcdesk", "gadgets", "arcadebox"], label: "Desenchufar", name: "Desenchufar", verb: "pull", lesson: "Un alargador no lleva otro alargador. Si está tibio, está pidiendo ayuda." },
  { id: "botiquin", kinds: ["medshelf"], label: "Ver el botiquín", name: "Botiquín", verb: "sort", lesson: "Gasas, suero y guantes a mano. Los remedios vencidos van a la farmacia, no al lavaplatos." },
  { id: "leer", kinds: ["bookwall", "shelf"], label: "Leer un capítulo", name: "Leer", verb: "read", lesson: "Capítulo tres: «El que avisa a tiempo, llega a tiempo»." },
  { id: "plan", kinds: ["cot", "bunk", "guestbed"], label: "Plan de escape", name: "Plan", verb: "check", lesson: "Dos salidas y un punto de encuentro. La linterna, al lado de la cama." },
  { id: "bano", kinds: ["sink", "bath", "shower"], label: "¿Gotea algo?", name: "Revisar", verb: "wrench", lesson: "Una gota por segundo son decenas de litros al día." },
  { id: "caracoles", kinds: ["terrarium", "hutch"], label: "Dar agua fresca", name: "Atender", verb: "water", lesson: "Agua fresca, sombra y silencio. Agradecen despacio." },
];
/** Monedas por labor, y cuántas al día se pagan. */
export const CHORE_COINS = 2, CHORES_PAID = 6;
export const CHORES_KEY = "patitas-labores:v1";
export class ChoreBook {
  private at = 0;
  private done = new Set<string>();
  constructor(private readonly clock: () => number = today) {
    try { const raw = JSON.parse(localStorage.getItem(CHORES_KEY) ?? "{}") as { at?: unknown; done?: unknown }; if (Number.isInteger(raw.at) && Array.isArray(raw.done)) { this.at = raw.at as number; this.done = new Set(CHORES.filter((c) => (raw.done as unknown[]).includes(c.id)).map((c) => c.id)); } } catch { /* sin guardado: nada hecho hoy */ }
  }
  private turn() { const now = this.clock(); if (this.at !== now) { this.at = now; this.done.clear(); } }
  /** Lo que ese mueble pide hoy, si aún no se hizo. */
  of(kind: FurnitureKind): Chore | null { this.turn(); return CHORES.find((c) => c.kinds.includes(kind) && !this.done.has(c.id)) ?? null; }
  get count() { this.turn(); return this.done.size; }
  /** Monedas que paga; cero si ya se hizo o se pasó el tope del día. */
  finish(id: string): number {
    this.turn();
    if (this.done.has(id)) return 0;
    this.done.add(id);
    try { localStorage.setItem(CHORES_KEY, JSON.stringify({ at: this.at, done: [...this.done] })); } catch { /* sin almacenamiento */ }
    return this.done.size > CHORES_PAID ? 0 : CHORE_COINS;
  }
  /** Pruebas: hechas las primeras `n` de hoy. */
  rig(n: number) { this.turn(); this.done = new Set(CHORES.slice(0, n).map((c) => c.id)); try { localStorage.setItem(CHORES_KEY, JSON.stringify({ at: this.at, done: [...this.done] })); } catch { /* sin almacenamiento */ } }
}
export const chores = new ChoreBook();
