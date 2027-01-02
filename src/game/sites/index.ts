import { RESERVE_HOST, RESERVE_VISITORS } from "./reserveCast";
import { stoneRing } from "../rules/stoneRing";
import { reserveSeason } from "./reserveState";
import { generateReserve, reserveGround, RESERVE_OUT, RESERVE_YARD } from "./reserveWorld";
import { standFolk } from "./vendors";
import type { LevelDef } from "../world/levelTypes";
import type { ScenarioDef, ScenarioId } from "../world/scenarios";
import { FOUNDRY_FOLK, FOUNDRY_VISITORS } from "./foundryCast";
import { FOUNDRY_GROUND, FOUNDRY_PLAN, generateFoundry } from "./foundry";
import { GAS_FOLK, GAS_VISITORS, type SiteFolk, type SiteVisitor } from "./gasCast";
import { GAS_GROUND, GAS_PLAN, GAS_TRAFFIC, generateGasStation } from "./gasStation";
import { GARAGE_GROUND, GARAGE_PLAN, generateGarage, generateShop, SHOP_GROUND, SHOP_PLAN } from "./gasRooms";
import { generateKitchenWorld, KITCHEN_TRAFFIC, KITCHEN_YARD, KITCHEN_YARD_GROUND } from "./kitchenWorld";
import { generateServerWorld, SERVER_YARD, SERVER_YARD_GROUND } from "./serverWorld";
import { FOUNDRY_YARD, FOUNDRY_YARD_GROUND, generateFoundryWorld } from "./foundryWorld";
import type { Patch } from "./patch";
import { KITCHEN_FOLK, KITCHEN_VISITORS } from "./kitchenCast";
import { generateKitchen, KITCHEN_GROUND, KITCHEN_PLAN } from "./kitchen";
import { SERVER_FOLK, SERVER_VISITORS } from "./serverCast";
import { generateServerRoom, SERVER_GROUND, SERVER_PLAN } from "./serverRoom";
import { GAS_OUT } from "./gasOutskirts";
import { SERVER_OUT } from "./serverOutskirts";
import { FOUNDRY_OUT } from "./foundryOutskirts";
import { KITCHEN_OUT } from "./kitchenOutskirts";
import { DOWNTOWN_HOST, DOWNTOWN_VISITORS } from "./downtownCast";
import { DOWNTOWN_GROUND, DOWNTOWN_OUT, DOWNTOWN_PLAN, DOWNTOWN_TRAFFIC, generateDowntown } from "./downtown";
import { ATRIO, SECTORS, type SectorId, VENUES } from "./venueLooks";
import { LAB_HOST, LAB_VISITORS } from "./labCast";
import { SECRET_WING } from "./acts/act5";
import { PUDOO_ROOM } from "./pudooRoom";
import { LAB_OUT } from "./labOutskirts";
import { generateLabWorld, LAB_YARD, LAB_YARD_GROUND } from "./labWorld";
import { BEACH_HOST, BEACH_VISITORS } from "./beachCast";
import { BEACH_OUT } from "./beachOutskirts";
import { BEACH_GROUND, BEACH_YARD, generateBeach } from "./beachWorld";
import { DAM_HOST, DAM_VISITORS } from "./damCast";
import { DAM_GROUND, DAM_OUT, DAM_YARD, generateDam } from "./damWorld";
import { USES, venueWing } from "./venues";
import { homeWing } from "./homes";
import { GAMES_VIA, gamesWing } from "./gamesHouse";
import { lowerOf, upperWing } from "./upstairs";
import type { Outskirts } from "./outskirts";
import { TRIAL_WINGS } from "./trialRoom";
import { DUMP_HOST, DUMP_VISITORS } from "./dumpCast";
import { DUMP_GROUND, DUMP_OUT, DUMP_YARD, generateDump } from "./dumpWorld";
import type { SitePlan } from "./siteLife";
import type { TrafficPlan } from "./traffic";

/** Todo lo propio de un mapa de trabajo. El motor solo conoce esta ficha. */
export interface SiteDef {
  generate: (def: ScenarioDef) => LevelDef;
  /** Suelo pintado: cada rectángulo va una pizca por encima del anterior. */
  ground: ReadonlyArray<Patch>;
  plan: SitePlan;
  /** Vehículos en marcha: solo al aire libre. */
  traffic?: TrafficPlan;
  folk: SiteFolk[];
  visitors: SiteVisitor[];
  music: "road" | "diner" | "servers" | "foundry";
  /** Luz de atardecer, fría de máquinas o, sin nada, la de siempre. */
  light?: "dusk" | "cold";
  /** Estado cambiante del mapa: con cada uno se monta de nuevo. */
  season?: () => string;
  /** Techo que se ve al jugar desde dentro: nave con lucernarios, normal o alta. */
  roof?: "hall" | "foundry";
  /** Terreno, vecindario y cuidados de alrededor. */
  out?: Outskirts;
  /** Dónde se ponen el bombero y el instructor, si no es en el centro. */
  crew?: ReadonlyArray<readonly [x: number, z: number]>;
  /** Interiores: cada uno es otra escena, con su gente, sus riesgos y su puerta. */
  wings?: Record<string, Wing>;
}
export interface Wing extends Omit<SiteDef, "wings" | "out" | "music"> { name: string }

/** Altura de cada rectángulo: solo sube si pisa a otro anterior. */
export function groundLayers(ground: SiteDef["ground"]): number[] {
  const out: number[] = [];
  const over = (a: Patch, b: Patch) => Math.abs(a[0] - b[0]) < (a[2] + b[2]) / 2 && Math.abs(a[1] - b[1]) < (a[3] + b[3]) / 2;
  ground.forEach((patch, i) => out.push(ground.slice(0, i).reduce((top, other, k) => (over(patch, other) ? Math.max(top, out[k] + 1) : top), 0)));
  return out;
}

const only = (folk: SiteFolk[], ...names: string[]) => folk.filter((f) => names.includes(f.name));
const except = (folk: SiteFolk[], ...names: string[]) => folk.filter((f) => !names.includes(f.name));
const at = (folk: SiteFolk[], x: number, z: number) => folk.map((f) => ({ ...f, x, z }));
/** Los interiores de las tiendas de un barrio, con su propia gente de paso. */
const shops = (zone: SectorId, visitors: SiteVisitor[]): Record<string, Wing> => Object.fromEntries(SECTORS.filter((v) => v.zone === zone).map((v, i) => [v.id, venueWing(v, visitors.map((_, k) => visitors[(k + i * 2) % visitors.length]).slice(0, 5))]));
const SITES: Partial<Record<ScenarioId, SiteDef>> = {
  gasolinera: {
    generate: generateGasStation, ground: GAS_GROUND, plan: GAS_PLAN, traffic: GAS_TRAFFIC, folk: only(GAS_FOLK, "Bidón"), visitors: GAS_VISITORS, music: "road", light: "dusk", out: GAS_OUT,
    wings: {
      ...shops("gasolinera", GAS_VISITORS),
      tienda: { name: "Minimarket", generate: generateShop, ground: SHOP_GROUND, plan: SHOP_PLAN, folk: at(only(GAS_FOLK, "Eucalipto"), 6.8, -2.2), visitors: GAS_VISITORS.slice(0, 4), roof: "hall", crew: [[-1.6, 2.6], [3.6, 2.4]] },
      taller: { name: "Taller", generate: generateGarage, ground: GARAGE_GROUND, plan: GARAGE_PLAN, folk: at(only(GAS_FOLK, "Chispita"), -3, -2.4), visitors: GAS_VISITORS.slice(4), roof: "hall", crew: [[-2, 2.6], [1.4, 2]] },
    },
  },
  cocina: {
    generate: generateKitchenWorld, ground: KITCHEN_YARD_GROUND, plan: KITCHEN_YARD, traffic: KITCHEN_TRAFFIC, folk: at(only(KITCHEN_FOLK, "Juan Chonguito"), 3.6, 0), visitors: KITCHEN_VISITORS, music: "diner", out: KITCHEN_OUT,
    wings: { ...shops("cocina", KITCHEN_VISITORS), cocina: { name: "LomitosAlpaso", generate: generateKitchen, ground: KITCHEN_GROUND, plan: KITCHEN_PLAN, folk: except(KITCHEN_FOLK, "Juan Chonguito"), visitors: KITCHEN_VISITORS, roof: "hall" } },
  },
  servidores: {
    generate: generateServerWorld, ground: SERVER_YARD_GROUND, plan: SERVER_YARD, folk: at(only(SERVER_FOLK, "Acceso"), 2.6, -5.8), visitors: SERVER_VISITORS, music: "servers", out: SERVER_OUT,
    wings: { ...shops("servidores", SERVER_VISITORS), sala: { name: "Nube Oscura", generate: generateServerRoom, ground: SERVER_GROUND, plan: SERVER_PLAN, folk: except(SERVER_FOLK, "Acceso"), visitors: SERVER_VISITORS, light: "cold", roof: "hall" } },
  },
  centro: {
    generate: generateDowntown, ground: DOWNTOWN_GROUND, plan: DOWNTOWN_PLAN, traffic: DOWNTOWN_TRAFFIC, folk: [DOWNTOWN_HOST, ...standFolk("centro")], visitors: DOWNTOWN_VISITORS, music: "diner", out: DOWNTOWN_OUT,
    wings: Object.fromEntries(VENUES.map((v, i) => [v.id, venueWing(v, [0, 2, 4, 1, 3].map((k) => DOWNTOWN_VISITORS[(i + k) % DOWNTOWN_VISITORS.length]))])),
  },
  laboratorio: {
    generate: generateLabWorld, ground: LAB_YARD_GROUND, plan: LAB_YARD, folk: [LAB_HOST], visitors: LAB_VISITORS, music: "servers", out: LAB_OUT,
    wings: { ...shops("laboratorio", LAB_VISITORS), atrio: venueWing(ATRIO, LAB_VISITORS), [SECRET_WING]: PUDOO_ROOM, ...TRIAL_WINGS },
  },
  playa: { generate: generateBeach, ground: BEACH_GROUND, plan: BEACH_YARD, folk: [BEACH_HOST], visitors: BEACH_VISITORS, music: "road", out: BEACH_OUT, wings: shops("playa", BEACH_VISITORS) },
  represa: { generate: generateDam, ground: DAM_GROUND, plan: DAM_YARD, folk: [DAM_HOST], visitors: DAM_VISITORS, music: "road", out: DAM_OUT, wings: shops("represa", DAM_VISITORS) },
  reserva: { generate: generateReserve, get ground() { return reserveGround(reserveSeason()); }, plan: RESERVE_YARD, folk: [RESERVE_HOST], visitors: RESERVE_VISITORS, music: "road", out: RESERVE_OUT, wings: {}, season: () => `${reserveSeason()}${stoneRing.laid}` },
  basural: { generate: generateDump, ground: DUMP_GROUND, plan: DUMP_YARD, folk: [DUMP_HOST], visitors: DUMP_VISITORS, music: "foundry", light: "dusk", out: DUMP_OUT, wings: {} },
  fundidora: {
    generate: generateFoundryWorld, ground: FOUNDRY_YARD_GROUND, plan: FOUNDRY_YARD, folk: at(only(FOUNDRY_FOLK, "Felipe"), 2.8, -4), visitors: FOUNDRY_VISITORS, music: "foundry", light: "dusk", out: FOUNDRY_OUT,
    wings: { ...shops("fundidora", FOUNDRY_VISITORS), nave: { name: "La nave", generate: generateFoundry, ground: FOUNDRY_GROUND, plan: FOUNDRY_PLAN, folk: except(FOUNDRY_FOLK, "Felipe"), visitors: FOUNDRY_VISITORS, light: "dusk", roof: "foundry" } },
  },
};
const houses = new Map<string, Wing | undefined>();
/** Las casas del vecindario se montan solo cuando alguien las visita. */
function houseOf(id: ScenarioId, wing: string, site: SiteDef): Wing | undefined {
  const key = `${id}/${wing}`;
  if (!houses.has(key)) houses.set(key, homeWing(id, wing, site) ?? gamesWing(wing, GAMES_VIA[id] ?? null) ?? (site.wings?.[lowerOf(wing)] ? upperWing(wing) : undefined));
  return houses.get(key);
}
const rooms = new Map<Wing, SiteDef & { name?: string }>();
/** El Forestal no tiene ficha: es un mundo aparte. Con `wing`, la ficha de esa sala. */
export function siteOf(id: ScenarioId | null | undefined, wing?: string | null): (SiteDef & { name?: string }) | undefined {
  const site = id ? SITES[id] : undefined;
  const room = wing && site ? site.wings?.[wing] ?? houseOf(id!, wing, site) : undefined;
  if (!site || !room) return site;
  let made = rooms.get(room);
  if (!made) rooms.set(room, made = { ...room, plan: { ...room.plan, uses: { ...USES, ...room.plan.uses } }, music: site.music });
  return made;
}
