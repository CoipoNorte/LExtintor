import type { Rect } from "../geometry";
import type { FireType } from "../extinguishers";
import type { FurnitureDef, FurnitureKind, LevelDef, WallDef } from "../level";
import type { ArcadeId } from "../arcade";
import { Stream } from "../waterways";
import { Planter, seeded, type WildMap } from "../wildPlaces";
import type { CareSet } from "./care";
import type { SiteFolk } from "./gasCast";

/**
 * El terreno que rodea a un mapa de trabajo: arroyos, vecindario, bosque y
 * rincones de recreo. El recinto de siempre queda en el centro, con sus mismas
 * medidas, y por sus puertas se sale a todo lo demás.
 */
type Extra = { rot?: number; variant?: number; fire?: FireType; name?: string };
export type OutPiece = [kind: FurnitureKind, x: number, z: number, w: number, d: number, h: number, extra?: Extra];
/** Minijuego escondido: solo se abre si se llega allí con esa compañía. */
export interface Secret { id: string; who: string; x: number; z: number; game: ArcadeId; label: string; found: string; hint: string }
export interface Outskirts {
  w: number; d: number; centerZ: number; seed: number;
  /** Recinto y asfalto: aquí no crece nada. */
  bare: Rect[];
  map: WildMap;
  /** Puentes de troncos: qué arroyo y a qué altura del mapa lo cruzan. */
  bridges: Array<{ stream: number; z: number }>;
  pieces: OutPiece[];
  /** Fogatas con sus troncos alrededor. */
  fires: Array<[x: number, z: number]>;
  marks: Array<{ name: string; x: number; z: number }>;
  grow: { tree: number; rock: number; undergrowth: number; flower: number };
  folk: SiteFolk[];
  care: CareSet[];
  secrets: Secret[];
  /** Quien cierra la historia cuando todo está cuidado, y lo que dice. */
  finale: { who: string; text: string; hero: string };
}

const inside = (r: Rect, x: number, z: number, pad: number) => Math.abs(x - r.x) < r.w / 2 + pad && Math.abs(z - r.z) < r.d / 2 + pad;
export const onBare = (out: Pick<Outskirts, "bare">, x: number, z: number, pad = 0) => out.bare.some((r) => inside(r, x, z, pad));

/** Parte un muro largo en tramos, con huecos para pasar. */
export function gated(wall: WallDef, gaps: Array<[from: number, to: number]>): WallDef[] {
  const across = wall.w >= wall.d;
  const long = across ? wall.w : wall.d;
  const mid = across ? wall.x : wall.z;
  const out: WallDef[] = [];
  let from = mid - long / 2;
  for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0]).concat([[mid + long / 2, Infinity]])) {
    if (a - from > 0.05) out.push(across ? { ...wall, x: (from + a) / 2, w: a - from } : { ...wall, z: (from + a) / 2, d: a - from });
    from = b;
  }
  return out;
}

/** Hace crecer el mapa alrededor de un recinto ya montado. */
export function growOutskirts(level: LevelDef, out: Outskirts) {
  const { w, d, centerZ, map } = out;
  const [north, south] = [centerZ - d / 2, centerZ + d / 2];
  const plant = new Planter(map, seeded(out.seed), (x, z) => Math.abs(x) < w / 2 - 1.8 && z > north + 1.8 && z < south - 1.8 && !onBare(out, x, z, 1.5), [w / 2, d / 2, centerZ]);
  const crossings = out.bridges.map(({ stream, z }) => {
    const p = new Stream(map.streams[stream]).samples(0.2).reduce((a, b) => (Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a));
    return { x: p.x, z: p.z };
  });
  for (const p of crossings) { plant.add("crossing", p.x, p.z, 2.2, 3.6, 1.6, { rot: Math.PI / 2, variant: 0 }); plant.solids.push({ ...p, r: 2.8 }); }
  for (const p of [...out.folk, ...out.secrets, ...out.care.flatMap((set) => set.spots.map(([x, z]) => ({ x, z })))]) plant.solids.push({ x: p.x, z: p.z, r: 1.2 });
  out.pieces.forEach(([kind, x, z, pw, pd, h, extra = {}]) => {
    plant.add(kind, x, z, pw, pd, h, { rot: extra.rot ?? 0, variant: extra.variant ?? 0, burnable: !!extra.fire });
    const item = plant.furniture[plant.furniture.length - 1];
    if (extra.fire) level.spawns.push({ x, y: Math.min(h, 1.3), z, room: 0, roomName: level.layoutName, objectName: extra.name ?? kind, furnitureId: item.id, fireType: extra.fire, out: true });
    plant.solids.push({ x, z, r: Math.max(pw, pd) / 2 + 1.5 });
    // Delante, hacia la cámara, sin copas que tapen la escena.
    if (h < 3) for (const k of [1.9, 3.6]) plant.solids.push({ x: x + k, z: z + k, r: 1.5 });
  });
  for (const [x, z] of out.fires) {
    plant.add("campfire", x, z, 1.3, 1.3, 0.3, { variant: 0 });
    for (const [dx, dz, rot] of [[0, 2.15, Math.PI], [-2.3, 0.2, Math.PI / 2], [2.3, 0.2, -Math.PI / 2]]) plant.add("log", x + dx, z + dz, 1.9, 0.62, 0.5, { rot, variant: 2 });
    plant.solids.push({ x, z, r: 3.8 });
  }
  plant.flood(crossings.map((p) => ({ ...p, r: 1.65 })));
  plant.scatter("tree", out.grow.tree, [0.75, 1.2], [2.5, 3.9], 1.7, 1.55);
  plant.scatter("rock", out.grow.rock, [0.8, 1.4], [0.35, 0.56], 1.3, 1.55);
  plant.scatter("undergrowth", out.grow.undergrowth, [0.75, 1.5], [0.26, 0.46], 0.85, 0);
  plant.scatter("flower", out.grow.flower, [0.45, 0.85], [0.18, 0.32], 0.6, 0);
  // Cinturón de pinos por fuera de la cerca, más lejos del lado de la cámara.
  const { rng } = plant;
  const pine = (x: number, z: number) => { if (rng() > 0.2) plant.add("pine", x + rng() - 0.5, z + rng() - 0.5, 1 + rng() * 0.3, 1, 3.6 + rng() * 1.3); };
  for (const off of [2.2, 5.4]) {
    for (let x = -w / 2 - off; x <= w / 2 + off; x += 3.7) { pine(x, north - off); pine(x, south + off + 3.2); }
    for (let z = north; z <= south + off; z += 3.7) { pine(w / 2 + off + 3.2, z); pine(-w / 2 - off, z); }
  }
  plant.furniture.forEach((f, i) => { f.id = `out-${f.kind}-${i}`; });
  // Los focos guardan el nombre del mueble: se renuevan a la vez.
  for (const s of level.spawns) if (s.out) s.furnitureId = (plant.furniture.find((f) => f.burnable && f.x === s.x && f.z === s.z) as FurnitureDef).id;
  level.furniture.push(...plant.furniture);
  for (const [x, z, ww, dd] of [[0, north, w, 0.3], [0, south, w, 0.3], [-w / 2, centerZ, 0.3, d], [w / 2, centerZ, 0.3, d]]) level.walls.push({ x, z, w: ww, d: dd, h: 0.42 });
  level.hull = { w: level.width, d: level.depth };
  level.outside = map;
  level.bare = out.bare;
  level.width = w;
  level.depth = d;
  level.centerZ = centerZ;
  Object.assign(level.rooms[0], { x0: -w / 2, x1: w / 2, z0: north, z1: south });
}
