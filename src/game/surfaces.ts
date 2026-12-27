import { sandAt } from "./coast";
import type { LevelDef } from "./level";
import { riverAt, riverNear } from "./river";
import { brookDistance, inMeadow } from "./campLands";
import { distanceToTrail } from "./scenarioLevel";
import { getScenario } from "./scenarios";
import { pathDistance, waterDistance } from "./wildPlaces";

/** Lo que se pisa. Cada superficie tiene su propio sonido. */
export type Surface = "interior" | "dirt" | "wood" | "stone" | "grass" | "wet";

export interface Patch { x: number; z: number; r: number }
interface Ground { grass: Patch[]; dirt: Patch[] }

/** Manchas de hierba y de tierra del suelo. Mandan en lo que se ve y en lo que suena. */
export function groundPatches(width: number, depth: number, rng: () => number, centerZ = 0): Ground {
  const ground: Ground = { grass: [], dirt: [] };
  // La misma densidad en cualquier mapa grande.
  const more = Math.max(1, (width * depth) / 2944);
  for (let i = 0; i < Math.round(120 * more); i++) {
    const x = -width / 2 + 1.6 + rng() * (width - 3.2);
    const z = centerZ - depth / 2 + 1.6 + rng() * (depth - 3.2);
    ground.grass.push({ x, z, r: 0.8 + rng() * 1.8 });
  }
  for (let i = 0; i < Math.round(90 * more); i++) {
    const x = -width / 2 + 1.4 + rng() * (width - 2.8);
    const z = centerZ - depth / 2 + 1.4 + rng() * (depth - 2.8);
    ground.dirt.push({ x, z, r: 0.7 + rng() * 1.5 });
  }
  return ground;
}

/** Mismo azar que usa el dibujo del suelo del Forestal. */
export function groundRandom(levelSeed: number) {
  let seed = (levelSeed ^ 0x27d4eb2f) >>> 0;
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Distancia al eje y al centro de un puente, esté girado o no. */
const local = (f: { x: number; z: number; rot: number }, x: number, z: number): [number, number] => (
  Math.abs(Math.sin(f.rot)) > 0.5 ? [Math.abs(z - f.z), Math.abs(x - f.x)] : [Math.abs(x - f.x), Math.abs(z - f.z)]);

export class SurfaceMap {
  private ground: Ground | null = null;
  private bridges: LevelDef["furniture"];
  private plants: LevelDef["furniture"];
  private logs: LevelDef["furniture"];
  private stones: LevelDef["furniture"];

  constructor(private level: LevelDef, private indoor: "interior" | "wood" = "interior") {
    const forest = !!level.scenario && !level.zones && indoor === "interior";
    this.bridges = level.furniture.filter((f) => f.kind === "bridge" || f.kind === "crossing");
    this.plants = level.furniture.filter((f) => f.kind === "undergrowth");
    this.logs = level.furniture.filter((f) => f.kind === "log" || f.kind === "stump");
    this.stones = level.furniture.filter((f) => f.kind === "stones");
    if (forest) this.ground = groundPatches(level.width, level.depth, groundRandom(level.seed), level.centerZ);
  }

  /** Siempre devuelve una superficie válida, esté donde esté el personaje. */
  at(x: number, z: number): Surface {
    if (this.level.zones) return "stone";
    const { outside } = this.level;
    if (outside) {
      if (this.bridge(x, z) || this.log(x, z)) return "wood";
      if (this.level.bare?.some((r) => Math.abs(x - r.x) < r.w / 2 && Math.abs(z - r.z) < r.d / 2)) return "stone";
      if (waterDistance(outside, x, z) < 0.6) return "wet";
      if (outside.sea && z < sandAt(outside.sea, x)) return "dirt";
      return pathDistance(outside, x, z) < 0.6 ? "dirt" : "grass";
    }
    if (!this.ground) return this.indoor;
    if (this.bridge(x, z) || this.log(x, z)) return "wood";
    const inside = (p: Patch) => Math.hypot(p.x - x, p.z - z) < p.r;
    const { wild } = this.level;
    if (wild) {
      if (this.stones.some((f) => Math.hypot(f.x - x, f.z - z) < 1.3)) return "stone";
      if (waterDistance(wild, x, z) < 0.6) return "wet";
      return pathDistance(wild, x, z) < 0.6 ? "dirt" : "grass";
    }
    if (this.level.brooks && this.stones.some((f) => Math.hypot(f.x - x, f.z - z) < 1.3)) return "stone";
    if (this.level.brooks && brookDistance(x, z) < 0.6) return "wet";
    const { meadow } = this.level;
    if (meadow && inMeadow(z)) {
      if (waterDistance(meadow, x, z) < 0.6) return "wet";
      return pathDistance(meadow, x, z) < 0.6 ? "dirt" : "grass";
    }
    const river = riverAt(riverNear(x, z));
    if (Math.hypot(river.x - x, river.z - z) < river.width / 2 + 0.75) return "wet";
    const center = getScenario(this.level.scenario!)?.center;
    if (center && Math.hypot(x - center.x, z - center.z) < center.radius * 0.6) return "stone";
    if (distanceToTrail(x, z) < 0.55 || this.ground.dirt.some(inside)) return "dirt";
    return this.ground.grass.some(inside) || this.rustles(x, z) ? "grass" : "dirt";
  }

  /** Hay hierbas o arbustos que rozar en ese punto. */
  rustles(x: number, z: number): boolean {
    return this.plants.some((f) => Math.hypot(f.x - x, f.z - z) < f.w * 0.5 + 0.12);
  }

  private bridge(x: number, z: number) {
    return this.bridges.find((f) => { const [across, along] = local(f, x, z); return across < f.w / 2 && along < f.d / 2; });
  }

  /** Lo alto del tronco que haya en ese punto, o 0. Se sube de un salto. */
  log(x: number, z: number): number {
    for (const f of this.logs) {
      const dx = x - f.x;
      const dz = z - f.z;
      const reach = (f.w + f.d) / 2 + 0.1;
      if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
      const along = Math.abs(dx * Math.cos(f.rot) - dz * Math.sin(f.rot));
      const across = Math.abs(dx * Math.sin(f.rot) + dz * Math.cos(f.rot));
      if (along < f.w / 2 + 0.05 && across < f.d / 2 + 0.04) return f.kind === "log" ? f.d * 0.96 : f.h;
    }
    return 0;
  }

  /** Altura de las tablas: arco en los de madera; los de cuerda cuelgan entre dos rampas. */
  height(x: number, z: number): number {
    const f = this.bridges.length ? this.bridge(x, z) : undefined;
    if (!f) return 0;
    const u = local(f, x, z)[1] / (f.d / 2);
    return f.kind === "crossing" ? logDeck(u) : f.variant >= 3 ? ropeDeck(u) : archDeck(u);
  }
}

/** Perfil del puente de cuerda: `u` es 0 en el centro y 1 en los postes. */
export const ropeDeck = (u: number) => u < ROPE_RAMP ? 0.96 + 0.2 * (u / ROPE_RAMP) ** 2 : ROPE_TOP * Math.max(0, 1 - (u - ROPE_RAMP) / (1 - ROPE_RAMP));
export const ROPE_RAMP = 0.52;
/** Altura de las tablas del puente de cuerda junto a los postes. */
export const ROPE_TOP = 1.16;
const arch = (top: number, u: number) => (top / 2) * (1 + Math.cos(Math.PI * Math.min(1, u)));
/** Puente grande de madera: una loma suave. Quien pasa en canoa por debajo se agacha. */
export const archDeck = (u: number) => arch(0.96, u);
/** Puente corto de troncos: apenas se levanta del agua. */
export const logDeck = (u: number) => arch(0.36, u);
