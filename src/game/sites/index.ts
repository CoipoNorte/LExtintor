import type { LevelDef } from "../level";
import type { ScenarioDef, ScenarioId } from "../scenarios";
import { FOUNDRY_FOLK, FOUNDRY_VISITORS } from "./foundryCast";
import { FOUNDRY_GROUND, FOUNDRY_PLAN, generateFoundry } from "./foundry";
import { GAS_FOLK, GAS_VISITORS, type SiteFolk, type SiteVisitor } from "./gasCast";
import { GAS_GROUND, GAS_PLAN, generateGasStation } from "./gasStation";
import { KITCHEN_FOLK, KITCHEN_VISITORS } from "./kitchenCast";
import { generateKitchen, KITCHEN_GROUND, KITCHEN_PLAN } from "./kitchen";
import { SERVER_FOLK, SERVER_VISITORS } from "./serverCast";
import { generateServerRoom, SERVER_GROUND, SERVER_PLAN } from "./serverRoom";
import { GAS_OUT } from "./gasOutskirts";
import { SERVER_OUT } from "./serverOutskirts";
import { FOUNDRY_OUT } from "./foundryOutskirts";
import { KITCHEN_OUT } from "./kitchenOutskirts";
import type { Outskirts } from "./outskirts";
import type { SitePlan } from "./siteLife";

/** Todo lo propio de un mapa de trabajo. El motor solo conoce esta ficha. */
export interface SiteDef {
  generate: (def: ScenarioDef) => LevelDef;
  /** Suelo pintado: cada rectángulo va una pizca por encima del anterior. */
  ground: ReadonlyArray<readonly [x: number, z: number, w: number, d: number, color: string]>;
  plan: SitePlan;
  folk: SiteFolk[];
  visitors: SiteVisitor[];
  music: "road" | "diner" | "servers" | "foundry";
  /** Luz de atardecer, fría de máquinas o, sin nada, la de siempre. */
  light?: "dusk" | "cold";
  /** Techo que se ve al jugar desde dentro: nave con lucernarios, normal o alta. */
  roof?: "hall" | "foundry";
  /** Terreno, vecindario y cuidados de alrededor. */
  out?: Outskirts;
}

type Patch = SiteDef["ground"][number];
/** Altura de cada rectángulo: solo sube si pisa a otro anterior. */
export function groundLayers(ground: SiteDef["ground"]): number[] {
  const out: number[] = [];
  const over = (a: Patch, b: Patch) => Math.abs(a[0] - b[0]) < (a[2] + b[2]) / 2 && Math.abs(a[1] - b[1]) < (a[3] + b[3]) / 2;
  ground.forEach((patch, i) => out.push(ground.slice(0, i).reduce((top, other, k) => (over(patch, other) ? Math.max(top, out[k] + 1) : top), 0)));
  return out;
}

const SITES: Partial<Record<ScenarioId, SiteDef>> = {
  gasolinera: { generate: generateGasStation, ground: GAS_GROUND, plan: GAS_PLAN, folk: GAS_FOLK, visitors: GAS_VISITORS, music: "road", light: "dusk", out: GAS_OUT },
  cocina: { generate: generateKitchen, ground: KITCHEN_GROUND, plan: KITCHEN_PLAN, folk: KITCHEN_FOLK, visitors: KITCHEN_VISITORS, music: "diner", roof: "hall", out: KITCHEN_OUT },
  servidores: { generate: generateServerRoom, ground: SERVER_GROUND, plan: SERVER_PLAN, folk: SERVER_FOLK, visitors: SERVER_VISITORS, music: "servers", light: "cold", roof: "hall", out: SERVER_OUT },
  fundidora: { generate: generateFoundry, ground: FOUNDRY_GROUND, plan: FOUNDRY_PLAN, folk: FOUNDRY_FOLK, visitors: FOUNDRY_VISITORS, music: "foundry", light: "dusk", roof: "foundry", out: FOUNDRY_OUT },
};
/** El Forestal no tiene ficha: es un mundo aparte. */
export const siteOf = (id: ScenarioId | null | undefined): SiteDef | undefined => (id ? SITES[id] : undefined);
