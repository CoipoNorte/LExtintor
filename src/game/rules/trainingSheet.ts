import { inZone } from "./agenda";
import { BOTTLES, BOTTLE_HALF, BOTTLE_TOP, BRANCHES, BRANCH_TASTE, BRANCH_TOP, CRAFTS, CRAFT_HALF, CRAFT_TOP, GAIN, SCHOOL, bottlePrice, branchPrice, craftPrice, gain, heatLimit, trialNeeds, type Skills } from "./skills";
import { RANKS, TOKENS, trustText, type Purse } from "./tokens";
import { TRADES, branchEffect, teachersOf } from "./trades";

/** «Mi entrenamiento»: qué tengo, qué hace el siguiente nivel, cuánto cuesta y quién lo enseña. */
export interface TrainingRow { id: string; label: string; level: number; top: number; /** Lo que da el siguiente nivel; `null` al máximo. */ next: string | null; price: number | null; /** Dónde o con quién. */ who: string }
export interface TrainingGroup { id: "self" | "bottles" | "branches"; label: string; rows: TrainingRow[] }
const pct = (n: number) => `${Math.round(n * 100)}\u00a0%`;
export const bottleEffect = (level: number) => `apaga un ${pct(gain(GAIN.bottle, level, BOTTLE_HALF))} más rápido`;
export const controlEffect = (level: number) => `apagas un ${pct(gain(GAIN.control, level, CRAFT_HALF))} más rápido y llegas un ${pct(gain(GAIN.reach, level, CRAFT_HALF))} más lejos`;
/** Niveles que faltan para aguantar un foco más. */
export const toNextFire = (level: number) => { let n = level; while (n < CRAFT_TOP && heatLimit(n) === heatLimit(level)) n++; return heatLimit(n) > heatLimit(level) ? n - level : 0; };
export function trainingSheet(skills: Skills, purse: Purse, missions: number): TrainingGroup[] {
  const control = skills.craft("control"), heat = skills.craft("heat"), wait = toNextFire(heat), trainer = "Cualquier bombero. También la capitana, en la 19.";
  return [
    { id: "self", label: "General", rows: [
      { id: "control", label: CRAFTS.control.label, level: control, top: CRAFT_TOP, next: control < CRAFT_TOP ? controlEffect(control + 1) : null, price: control < CRAFT_TOP ? craftPrice(control) : null, who: trainer },
      { id: "heat", label: CRAFTS.heat.label, level: heat, top: CRAFT_TOP, next: heat < CRAFT_TOP ? wait === 1 ? `aguantas hasta ${heatLimit(heat + 1)} focos a la vez` : `a ${wait} niveles de aguantar ${heatLimit(heat) + 1} focos` : null, price: heat < CRAFT_TOP ? craftPrice(heat) : null, who: trainer },
    ] },
    { id: "bottles", label: "Extintores", rows: BOTTLES.map((b) => {
      const level = skills.level(b), full = level >= BOTTLE_TOP, needs = trialNeeds(level);
      return { id: b, label: `Extintor ${b}`, level, top: BOTTLE_TOP, next: full ? null : bottleEffect(level + 1), price: full || b === "ABC" ? null : bottlePrice(level),
        who: b !== "ABC" ? `Un bombero, ${inZone(SCHOOL[b])}.` : missions >= needs || full ? "Con una prueba en el Laboratorio. Te esperan." : `Con una prueba en el Laboratorio. Pide ${needs} misiones de brigada; llevas ${missions}.` };
    }) },
    { id: "branches", label: "Oficios", rows: BRANCHES.map((b) => {
      const level = skills.branch(b), top = BRANCH_TOP[b], [best, ...rest] = teachersOf(b, purse), rank = purse.rank(best.id), blocked = rank < 1 || rank < 2 && level >= BRANCH_TASTE;
      const name = (t: typeof best) => t.holders[0];
      return { id: b, label: TRADES[b].label, level, top, next: level < top ? branchEffect(b, level + 1) : null, price: level < top ? branchPrice(b, level) : null,
        who: level >= top ? `Ya sabes más que ${name(best)}.` : blocked ? `${name(best)}, con su ${RANKS[rank].name.toLowerCase()} (${trustText(purse.of(best.id))}).` : `${name(best)}, en ${TOKENS[best.id].from}.${rest.length && !level ? ` También ${name(rest[0])}.` : ""}` };
    }) },
  ];
}
