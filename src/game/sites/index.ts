import type { LevelDef } from "../level";
import type { ScenarioDef, ScenarioId } from "../scenarios";
import { GAS_FOLK, GAS_VISITORS, type SiteFolk, type SiteVisitor } from "./gasCast";
import { GAS_GROUND, GAS_PLAN, generateGasStation } from "./gasStation";
import type { SitePlan } from "./siteLife";

/** Todo lo propio de un mapa de trabajo. El motor solo conoce esta ficha. */
export interface SiteDef {
  generate: (def: ScenarioDef) => LevelDef;
  /** Suelo pintado: cada rectángulo va una pizca por encima del anterior. */
  ground: ReadonlyArray<readonly [x: number, z: number, w: number, d: number, color: string]>;
  plan: SitePlan;
  folk: SiteFolk[];
  visitors: SiteVisitor[];
}

const SITES: Partial<Record<ScenarioId, SiteDef>> = {
  gasolinera: { generate: generateGasStation, ground: GAS_GROUND, plan: GAS_PLAN, folk: GAS_FOLK, visitors: GAS_VISITORS },
};
/** El Forestal no tiene ficha: es un mundo aparte. */
export const siteOf = (id: ScenarioId | null | undefined): SiteDef | undefined => (id ? SITES[id] : undefined);
