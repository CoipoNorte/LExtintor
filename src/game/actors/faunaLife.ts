import * as THREE from "three";
import { createFauna, FAUNA, faunaKind, poseFauna, type FaunaId, type FaunaKind, type FaunaRig } from "./chileFauna";
import { campSpots } from "../rules/campSpots";
import { brookStreams, landPathDistance, LAND, LAND_SPOTS, MEADOW, MEADOW_Z } from "../world/campLands";
import { ANT_HILLS, BIRD_SPOTS } from "../rules/fieldwork";
import { blocksPoint, type Rect } from "../world/geometry";
import type { LevelDef } from "../world/levelTypes";
import { northEdge, southEdge } from "../world/levelShape";
import { PLAYABLES } from "../furniture/playables";
import { getScenario, type ScenarioId } from "../world/scenarios";
import { siteOf } from "../sites";
import { CAMP_RIVER, Stream, type Waterway } from "../world/waterways";
import { ANCIENT_R, ANCIENT_SPOTS, GARDEN_HOST, pathDistance, seeded, TRAIL_SPOTS, type WildMap } from "../world/wildPlaces";

/** Quién vive en cada mapa. Ninguno se repite: hay que visitarlos todos. */
export type FaunaPlace = "camp" | "meadow" | "ancient" | "gasolinera" | "cocina" | "servidores" | "fundidora" | "centro" | "laboratorio" | "playa" | "represa" | "reserva" | "basural";
export const HABITATS: Record<FaunaPlace, FaunaId[]> = {
  camp: ["chilla", "degu", "carpintero", "quique", "martin"],
  meadow: ["choique", "llama", "huemul", "cisne"],
  ancient: ["monito", "pudu", "darwin", "guina", "rana", "huillin"],
  gasolinera: ["colocolo", "coipo", "aguila"],
  cocina: ["culpeo", "zorrillo", "lechuza"],
  servidores: ["condor", "andino", "chinchilla", "puma"],
  fundidora: ["lobo", "elefante", "pinguino", "chungungo"],
  centro: ["queltehue", "loica", "tiuque"], laboratorio: ["choroy", "picaflor", "lagartija"], playa: ["pelicano", "pilpilen", "jaiba"], represa: ["guanaco", "vizcacha", "flamenco", "garza"], basural: ["tiuque", "garza", "coipo"], reserva: ["pudu", "monito", "condor", "puma", "carpintero", "darwin", "guina", "huemul", "picaflor", "chilla", "rana", "huillin", "choroy", "lechuza"],
};
const PLACE_NAMES: Record<FaunaPlace, string> = {
  camp: "el Forestal", meadow: "la Pradera del Forestal", ancient: "el bosque antiguo", gasolinera: "los alrededores de la Gasolinera",
  cocina: "los alrededores del Restaurante", servidores: "los alrededores del Centro de datos", fundidora: "los alrededores de la Fundidora", centro: "el centro", laboratorio: "los alrededores del Laboratorio", playa: "la playa", represa: "el cajón del Puelche", basural: "el Basural", reserva: "la Reserva de Araucarias",
};
/** A estos les gusta tener el agua a un paso. */
const SHORE = new Set<FaunaId>(["martin", "coipo", "lobo", "elefante", "pinguino", "rana", "flamenco", "garza"]);

export interface FaunaSpot { id: FaunaId; x: number; z: number; /** Los que nadan: radio de su vuelta. */ swim?: number }
export interface FaunaGround {
  blocked: (x: number, z: number, r: number) => boolean;
  /** Metros hasta el agua; negativo si ya se está dentro. */
  water: (x: number, z: number) => number;
  /** Gente, puertas y cosas que se usan: ahí no se ponen. */
  busy: Array<{ x: number; z: number }>;
}

/** Sitio de cada animal: junto a un camino, con hueco libre y siempre el mismo. */
export function placeFauna(level: LevelDef, place: FaunaPlace, ground: FaunaGround): FaunaSpot[] {
  const map: WildMap | undefined = place === "meadow" ? level.meadow : place === "camp" ? undefined : level.wild ?? level.outside;
  const rng = seeded(0xfa0a + place.length * 97 + place.charCodeAt(0));
  const path = (x: number, z: number) => (map ? pathDistance(map, x, z) : landPathDistance(x, z));
  const [z0, z1] = place === "camp" ? [-LAND.d / 2, LAND.d / 2] : place === "meadow" ? [MEADOW_Z, MEADOW_Z + MEADOW.d] : [northEdge(level), southEdge(level)];
  const half = level.width / 2;
  const inside = (x: number, z: number) => Math.abs(x) < half - 3 && z > z0 + 3 && z < z1 - 3 && (place !== "ancient" || Math.hypot(x, z) < ANCIENT_R - 1.4);
  const spots: FaunaSpot[] = [];
  const ponds = map ? [...(map.ponds ?? []), map.lake].filter((p) => p.r > 2.4).sort((a, b) => b.r - a.r) : [];
  for (const id of HABITATS[place]) {
    const kind = faunaKind(id);
    if (kind.mode === "swim" && ponds.length) { spots.push({ id, x: ponds[0].x, z: ponds[0].z, swim: ponds[0].r * 0.62 }); continue; }
    const shore = SHORE.has(id);
    let found: FaunaSpot | null = null;
    // Cada vuelta es un poco menos exigente; la primera casi siempre basta.
    for (let tries = 0; tries < 2400 && !found; tries++) {
      const ease = tries / 2400;
      const x = (rng() * 2 - 1) * half;
      const z = z0 + rng() * (z1 - z0);
      if (!inside(x, z) || spots.some((s) => Math.hypot(s.x - x, s.z - z) < (place === "ancient" ? 5 : 13) * (1 - ease * 0.7) + (s.swim ?? 0) * 0.5)) continue;
      const off = path(x, z);
      if (off < 1 + kind.room || off > 4 + ease * 5) continue;
      if (ground.busy.some((b) => Math.hypot(b.x - x, b.z - z) < 3.2 + kind.room)) continue;
      const wet = ground.water(x, z);
      if (wet < 0.3 + kind.room || shore && wet > 2.6 + ease * 9) continue;
      if (ground.blocked(x, z, kind.room + 0.35)) continue;
      found = { id, x, z };
    }
    if (found) spots.push(found);
  }
  return spots;
}

/** Lo que hay que esquivar en un mapa. Es igual en el juego y en las pruebas. */
export function faunaGround(level: LevelDef, scenario: ScenarioId, colliders: () => readonly Rect[]): FaunaGround {
  const maps = [level.wild ?? level.outside, level.meadow].filter((m): m is WildMap => !!m);
  const ways: Waterway[] = [...(level.brooks ? [CAMP_RIVER, ...brookStreams()] : []), ...maps.flatMap((m) => m.streams.map((s) => new Stream(s)))];
  const wet = ways.flatMap((way) => Array.from({ length: Math.ceil(way.length / 0.7) }, (_, i) => { const p = way.at(i * 0.7); return { x: p.x, z: p.z, r: p.width / 2 }; }));
  wet.push(...maps.flatMap((m) => [m.lake, ...(m.ponds ?? [])]));
  const def = getScenario(scenario)!;
  const site = siteOf(scenario);
  const out = level.outside ? site?.out : undefined;
  const busy = [
    ...campSpots(level), ...level.furniture.filter((f) => PLAYABLES[f.kind] || f.kind === "home" || f.kind === "tent" || f.kind === "ring"), ...level.extinguisherStations, ...(level.doors ?? []), ...level.npcSpots, level.playerStart,
    ...(level.brooks ? [...def.center.rabbits, def.exitTent, ...LAND_SPOTS, ...TRAIL_SPOTS, GARDEN_HOST, ...ANT_HILLS, ...BIRD_SPOTS] : []),
    ...(level.wild?.kind === "ancient" ? ANCIENT_SPOTS : []),
    ...(site && out ? [...def.center.rabbits, def.exitTent, ...site.folk, ...out.folk, ...site.plan.hazards, ...out.secrets, ...out.care.flatMap((c) => c.spots.map(([x, z]) => ({ x, z })))] : []),
  ].map(({ x, z }) => ({ x, z }));
  return {
    blocked: (x, z, r) => blocksPoint(colliders() as Rect[], x, z, r),
    water: (x, z) => { let best = Infinity; for (const w of wet) best = Math.min(best, Math.hypot(w.x - x, w.z - z) - w.r); return best; },
    busy,
  };
}

const KEY = "raton-bombero:fauna:v1";
/** Álbum de la fauna: a quién se ha visto ya. */
export class FaunaBook {
  readonly seen = new Set<FaunaId>();
  constructor() {
    try {
      const raw: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(raw)) for (const id of raw) if (FAUNA.some((k) => k.id === id)) this.seen.add(id as FaunaId);
    } catch { /* Sin guardado: álbum vacío. */ }
  }
  get done() { return this.seen.size >= FAUNA.length; }
  /** Devuelve si es la primera vez. */
  add(id: FaunaId): boolean {
    if (this.seen.has(id)) return false;
    this.seen.add(id);
    try { localStorage.setItem(KEY, JSON.stringify([...this.seen])); } catch { /* Se queda en memoria. */ }
    return true;
  }
  /** Dónde buscar lo que falta, empezando por el mapa actual. */
  hint(here: readonly FaunaPlace[]): string {
    const left = (p: FaunaPlace) => HABITATS[p].filter((id) => !this.seen.has(id)).length;
    const next = [...here, ...(Object.keys(HABITATS) as FaunaPlace[])].find((p) => left(p) > 0);
    return next ? `Álbum: ${this.seen.size} de ${FAUNA.length}. Quedan ${left(next)} por ver en ${PLACE_NAMES[next]}.` : `Álbum completo: ${FAUNA.length} de ${FAUNA.length}.`;
  }
}

export const faunaPlaces = (scenario: ScenarioId, place: string, level: LevelDef): FaunaPlace[] =>
  scenario === "forest" ? (place === "ancient" ? ["ancient"] : place === "camp" ? (level.meadow ? ["camp", "meadow"] : ["camp"]) : []) : level.outside && scenario in HABITATS ? [scenario as FaunaPlace] : [];

interface Beast { rig: FaunaRig; spot: FaunaSpot; x: number; z: number; tx: number; tz: number; wait: number; move: number; alert: number; face: number; seed: number; ring: number; shadow: THREE.Mesh | null;
  /** Con miedo: cuánto lleva quieto o moviéndose quien se acerca, si ya confía, y cuánto le queda huyendo o escondido. */
  size: number; calm: number; nerve: number; trust: boolean; run: number; gone: number; solid: number }
export interface FaunaHost {
  group: THREE.Object3D;
  mobile: boolean;
  player: { x: number; z: number; facing: number };
  blocked: (x: number, z: number, r: number) => boolean;
  water: (x: number, z: number) => number;
  observe: (kind: FaunaKind, x: number, z: number) => void;
  random?: () => number;
  /** `flee`: huyen siempre. `wary`: confían en quien se detiene. Sin nada, están tranquilos. */
  shy?: () => "flee" | "wary" | null;
  mood?: (kind: FaunaKind, what: "quiet" | "trust" | "fled", x: number, z: number) => void;
  /** Otro nombre para la acción, si hoy no es solo mirar. */
  label?: (kind: FaunaKind) => string | null;
  solids?: () => Rect[];
}
const SEEN = 19;
const REACH = 2.1;
/** A qué distancia se asusta, cuánto aguanta a quien camina, cuánto hay que esperar quieto y cuánto tarda en volver. */
const FRIGHT = { far: 6.5, nerve: 1.9, calm: 1.6, run: 0.8, hide: 8, back: 11 } as const;
const turnTo = (from: number, to: number, k: number) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from)) * Math.min(1, k);

/** Los animales de un mapa: pasean, comen, nadan y levantan la vista si llegas. */
export class FaunaLife {
  readonly beasts: Beast[] = [];
  private root = new THREE.Group();
  private shade = new THREE.CircleGeometry(1, 16).rotateX(-Math.PI / 2);
  private shadeMat = new THREE.MeshBasicMaterial({ color: "#26180f", transparent: true, opacity: 0.2, depthWrite: false });
  private random: () => number;

  constructor(private host: FaunaHost, spots: readonly FaunaSpot[]) {
    this.random = host.random ?? Math.random;
    this.root.userData.dynamic = true;
    host.group.add(this.root);
    for (const spot of spots) {
      const kind = faunaKind(spot.id);
      for (let i = 0; i < (kind.herd ?? 1); i++) {
        const rig = createFauna(spot.id, host.mobile);
        const seed = i * 2.7 + spot.x;
        // Los demás del grupo son algo más pequeños y van cerca.
        rig.root.scale.setScalar(i ? 0.8 - (i % 2) * 0.06 : 1);
        let { x, z } = spot;
        for (let k = 0; i && !spot.swim && k < 14; k++) {
          const a = seed + k * 0.9;
          const [nx, nz] = [spot.x + Math.cos(a) * (kind.room * 2 + 0.35), spot.z + Math.sin(a) * (kind.room * 2 + 0.35)];
          if (!this.free(kind, nx, nz)) continue;
          [x, z] = [nx, nz];
          break;
        }
        let shadow: THREE.Mesh | null = null;
        if (kind.mode !== "swim") {
          shadow = new THREE.Mesh(this.shade, this.shadeMat);
          shadow.scale.set(kind.room * 0.62, 1, kind.room * 0.85);
          shadow.position.y = 0.016;
          shadow.renderOrder = 3;
          rig.root.add(shadow);
        }
        this.root.add(rig.root);
        // En reposo miran hacia la cámara, de tres cuartos.
        this.beasts.push({ rig, spot, x, z, tx: x, tz: z, wait: 2 + i * 1.7, move: 0, alert: 0, face: 0.5 + (i ? 0.7 : 0), seed, ring: i * -0.75, shadow, size: rig.root.scale.x, calm: 0, nerve: 0, trust: false, run: 0, gone: 0, solid: 0 });
      }
    }
  }

  private free(kind: FaunaKind, x: number, z: number) {
    return !this.host.blocked(x, z, kind.room * 0.8 + 0.12) && this.host.water(x, z) > 0.2 + kind.room * 0.4;
  }
  private clear(b: Beast, x: number, z: number) {
    const { kind } = b.rig;
    if (this.beasts.some((o) => o !== b && !o.spot.swim && Math.hypot(o.x - x, o.z - z) < (o.rig.kind.room + kind.room) * 0.85)) return false;
    // El tramo entero tiene que estar libre, no solo la llegada.
    const n = Math.ceil(Math.hypot(x - b.x, z - b.z) / 0.3);
    for (let i = 1; i <= n; i++) if (!this.free(kind, b.x + (x - b.x) * i / n, b.z + (z - b.z) * i / n)) return false;
    return true;
  }

  /** Lo que ocupa el animal deja de estorbar mientras no está. */
  private block(b: Beast, on: boolean) {
    const wall = this.host.solids?.().find((c) => c.x === b.spot.x && c.z === b.spot.z);
    if (!wall) return;
    b.solid ||= wall.w;
    wall.w = wall.d = on ? b.solid : 0;
  }
  private last = { x: 0, z: 0 };
  /** El miedo de un animal. Verdadero si huye o no está: no hay nada más que mover. */
  private scared(b: Beast, dt: number, far: number, still: boolean, shy: "flee" | "wary" | null): boolean {
    const { root, kind } = b.rig, { player } = this.host;
    if (b.run > 0) {
      b.run = Math.max(0, b.run - dt);
      const a = Math.atan2(b.x - player.x, b.z - player.z), k = b.run / FRIGHT.run;
      b.x += Math.sin(a) * dt * 5; b.z += Math.cos(a) * dt * 5;
      b.face = turnTo(b.face, a, dt * 14);
      root.position.set(b.x, b.spot.swim ? 0.02 - (1 - k) * 0.5 : 0.045 + Math.abs(Math.sin(k * 9)) * 0.12, b.z);
      root.rotation.y = b.face;
      root.scale.setScalar(b.size * Math.max(0.01, Math.min(1, k * 2.4)));
      poseFauna(b.rig, b.seed + b.run * 9, 1, 0, 0);
      if (!b.run) { b.gone = FRIGHT.hide; root.visible = false; b.x = b.tx = b.spot.x; b.z = b.tz = b.spot.z; }
      return true;
    }
    if (b.gone > 0) {
      // Vuelve cuando quien lo asustó ya no está cerca.
      b.gone = Math.max(0.01, b.gone - dt);
      if (shy && (b.gone > 0.01 || far < FRIGHT.back)) { root.visible = false; return true; }
      b.gone = 0; root.scale.setScalar(b.size); this.block(b, true);
    }
    if (!shy) { b.trust = false; b.calm = b.nerve = 0; return false; }
    const reach = FRIGHT.far + (b.spot.swim ?? 0);
    if (b.trust && shy === "wary") return false;
    if (far > reach) { if (far > reach + 2) b.calm = b.nerve = 0; return false; }
    if (shy === "wary") {
      if (!b.nerve && !b.calm) {
        // Avisa uno por todo el grupo.
        for (const o of this.beasts) if (o.spot === b.spot) o.nerve ||= 0.001;
        this.host.mood?.(kind, "quiet", b.x, b.z);
      }
      if (still) b.calm += dt; else b.nerve += dt;
      if (b.calm >= FRIGHT.calm) {
        // Confía la manada entera.
        for (const o of this.beasts) if (o.spot === b.spot) o.trust = true;
        this.host.mood?.(kind, "trust", b.x, b.z);
        return false;
      }
      if (b.nerve < FRIGHT.nerve) return false;
    }
    for (const o of this.beasts) if (o.spot === b.spot) { o.run = FRIGHT.run; o.calm = o.nerve = 0; }
    this.block(b, false);
    this.host.mood?.(kind, "fled", b.x, b.z);
    return true;
  }

  update(dt: number, t: number) {
    const { player } = this.host, shy = this.host.shy?.() ?? null, still = Math.hypot(player.x - this.last.x, player.z - this.last.z) < dt * 0.35;
    this.last.x = player.x; this.last.z = player.z;
    for (const b of this.beasts) {
      const { rig, spot } = b;
      const { kind, root } = rig;
      const far = Math.hypot(b.x - player.x, b.z - player.z);
      root.visible = far < SEEN + (spot.swim ?? 0);
      if (this.scared(b, dt, far, still, shy) || !root.visible) continue;
      const near = far < 3.4 + kind.room;
      let goal = 0;
      if (spot.swim) {
        b.ring += dt * kind.pace / spot.swim * (near ? 0.35 : 1);
        b.x = spot.x + Math.cos(b.ring) * spot.swim;
        b.z = spot.z + Math.sin(b.ring) * spot.swim;
        b.face = -b.ring;
        goal = near ? 0.35 : 1;
      } else if (kind.mode === "walk") {
        const crowd = far < kind.room + 0.42;
        if (crowd && b.wait > 0) {
          // Le estás encima: se aparta un paso, sin asustarse.
          const a = Math.atan2(b.z - player.z, b.x - player.x);
          for (const turn of [0, 0.7, -0.7, 1.4, -1.4]) {
            const [x, z] = [b.x + Math.cos(a + turn) * 0.8, b.z + Math.sin(a + turn) * 0.8];
            if (this.clear(b, x, z)) { b.tx = x; b.tz = z; b.wait = 0; break; }
          }
        }
        const left = Math.hypot(b.tx - b.x, b.tz - b.z);
        if (left > 0.06 && (!near || crowd || b.wait <= 0 && far < 1.4)) {
          const step = Math.min(left, kind.pace * dt * (crowd ? 1.5 : 1));
          b.face = turnTo(b.face, Math.atan2(b.tx - b.x, b.tz - b.z), dt * 7);
          b.x += (b.tx - b.x) / left * step;
          b.z += (b.tz - b.z) / left * step;
          goal = 1;
        } else if (left <= 0.06) {
          if (b.wait <= 0) b.wait = 2.5 + this.random() * 5;
          else if (!near && (b.wait -= dt) <= 0) {
            // Otro rincón cerca de su sitio.
            for (let k = 0; k < 6; k++) {
              const a = this.random() * Math.PI * 2;
              const r = 0.5 + this.random() * (1.4 + kind.room);
              const [x, z] = [spot.x + Math.cos(a) * r, spot.z + Math.sin(a) * r];
              if (this.clear(b, x, z)) { b.tx = x; b.tz = z; break; }
            }
          }
        }
      }
      b.move += (goal - b.move) * Math.min(1, dt * 8);
      const look = near && goal === 0 || near && spot.swim ? 1 : 0;
      b.alert += (look - b.alert) * Math.min(1, dt * 4);
      const yaw = Math.atan2(player.x - b.x, player.z - b.z) - b.face;
      const seen = Math.atan2(Math.sin(yaw), Math.cos(yaw));
      // Si estás detrás, además de la cabeza gira el cuerpo.
      if (look && kind.mode === "walk" && Math.abs(seen) > 1) b.face += Math.sign(seen) * dt * 1.6;
      root.position.set(b.x, spot.swim ? 0.02 : 0.045, b.z);
      root.rotation.y = b.face;
      poseFauna(rig, t + b.seed, b.move, b.alert, seen);
    }
  }

  options() {
    const { player } = this.host;
    let best: Beast | null = null;
    let reach = Infinity;
    for (const b of this.beasts) {
      if (b.run > 0 || b.gone > 0) continue;
      const d = Math.hypot(b.x - player.x, b.z - player.z) - b.rig.kind.room - (b.spot.swim ? 2.4 : 0);
      if (d < REACH && d < reach) { reach = d; best = b; }
    }
    if (!best) return [];
    const { x, z, rig: { kind } } = best;
    // El objetivo es el animal, pero se le ve desde donde se está.
    return [{ id: `fauna-${kind.id}`, label: this.host.label?.(kind) ?? kind.name, x, z, run: () => this.host.observe(kind, x, z) }];
  }

  dispose() {
    this.root.removeFromParent();
    for (const b of this.beasts) b.rig.dispose();
    this.shade.dispose();
    this.shadeMat.dispose();
  }
}
