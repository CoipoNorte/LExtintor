import type { Rect } from "../world/geometry";
import type { ExtinguisherType, FireType } from "../rules/extinguishers";
import { BACK_WALL } from "./wallDecor";
import type { ScenarioDef } from "../world/scenarios";
import type { FurnitureDef, FurnitureKind, LevelDef, RoomDef, SpawnPoint, WallDef } from "../world/levelTypes";
import type { ArcadeId } from "../arcade";
import { Stream } from "../world/waterways";
import { Planter, seeded, type WildMap } from "../world/wildPlaces";
import type { CareSet } from "./care";
import type { SiteFolk } from "./gasCast";
import { longerStream } from "./beyond";
import { fordSpots } from "./fords";
import { sandAt } from "../world/coast";
import { biomeOf, drained } from "../world/biomes";
import { homeVariant, VIBE_DENSITY, VIBES, vibeVariant } from "./vibe";

/**
 * El mundo abierto de un mapa de trabajo: arroyos, vecindario, bosque y rincones
 * de recreo, con las fachadas en el corazón. No hay recinto: todos los caminos
 * se encuentran, y a los interiores se entra por su puerta.
 */
type Extra = { rot?: number; variant?: number; fire?: FireType; name?: string; play?: ArcadeId };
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
  finale: { who: string; text: string; hero: string; /** Rótulo de la escena final, en la plaza. */ scene: string };
}

const inside = (r: Rect, x: number, z: number, pad: number) => Math.abs(x - r.x) < r.w / 2 + pad && Math.abs(z - r.z) < r.d / 2 + pad;
export const onBare = (out: Pick<Outskirts, "bare">, x: number, z: number, pad = 0) => out.bare.some((r) => inside(r, x, z, pad));

/**
 * Reparte lo propio de la zona por todo el terreno: se divide en cuadros y en
 * cada uno se busca un hueco cerca del camino, para que se vea al pasar. Lo
 * alto queda al norte y al poniente, donde no tapa la vista, y sigue fuera.
 */
function dressZone(plant: Planter, zone: string, out: Pick<Outskirts, "w" | "d" | "centerZ" | "seed">) {
  const mine = VIBES.map((piece, index) => ({ piece, index })).filter(({ piece }) => piece.zone === zone);
  if (!mine.length || !VIBE_DENSITY[zone]) return;
  const rng = seeded(out.seed ^ 0x5b1e), { w, d, centerZ } = out, [west, north] = [-w / 2, centerZ - d / 2];
  const deck = (far: boolean) => {
    const all = mine.filter(({ piece }) => !!piece.far === far && !piece.once && !piece.call).flatMap((m) => Array.from({ length: m.piece.often ?? 1 }, () => m));
    let hand: typeof all = [];
    // Se baraja y se agota antes de repetir: nada sale dos veces seguidas.
    return () => { if (!hand.length) { hand = [...all]; for (let i = hand.length - 1; i > 0; i--) { const k = Math.floor(rng() * (i + 1)); [hand[i], hand[k]] = [hand[k], hand[i]]; } } return hand.pop()!; };
  };
  const placed: { index: number; x: number; z: number }[] = [];
  /** Si la que toca ya está a la vista, se prueba con otra. */
  const fresh = (next: () => (typeof mine)[number], x: number, z: number) => {
    let pick = next();
    for (let i = 0; i < 6 && placed.some((p) => p.index === pick.index && Math.hypot(p.x - x, p.z - z) < 22); i++) pick = next();
    return pick;
  };
  const put = ({ piece, index }: (typeof mine)[number], x: number, z: number) => {
    placed.push({ index, x, z });
    plant.add("vibe", x, z, piece.w, piece.d, piece.h, { variant: vibeVariant(index, Math.floor(rng() * 4)) });
    plant.solids.push({ x, z, r: Math.max(piece.w, piece.d) / 2 + 1.3 });
  };
  const small = deck(false), tall = deck(true), cell = 8;
  const single = mine.filter(({ piece }) => piece.once);
  // Teléfonos: uno cerca de la entrada y otro a cada lado, siempre a mano.
  const phone = mine.find(({ piece }) => piece.call);
  if (phone) for (const [ax, az] of [[0, 0], [-w * 0.27, centerZ], [w * 0.27, centerZ]]) search: for (let far = ax ? 0 : 7; far < 26; far += 1.5) for (let i = 0; i < 16; i++) {
    const x = ax + Math.sin(i * 0.3927) * far, z = az + Math.cos(i * 0.3927) * far;
    if (plant.fits(x, z, 0.6, 0.75)) { put(phone, x, z); break search; }
  }
  const [nx, nz] = [Math.floor(w / cell), Math.floor(d / cell)], hasTall = mine.some(({ piece }) => piece.far);
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) {
    if (rng() > (VIBE_DENSITY[zone])) continue;
    const heart = Math.abs(i + 0.5 - nx / 2) < nx / 4 && Math.abs(k + 0.5 - nz / 2) < nz / 4;
    const edge = hasTall && (i < 2 || k < 2) && rng() < 0.5, usual = fresh(edge ? tall : small, west + (i + 0.5) * w / nx, north + (k + 0.5) * d / nz), pick = heart && single.length ? single[0] : usual, r = Math.max(pick.piece.w, pick.piece.d) / 2;
    for (let tries = 0; tries < 26; tries++) {
      const [x, z] = [west + (i + rng()) * w / nx, north + (k + rng()) * d / nz];
      if (!plant.fits(x, z, r, 0.75) || tries < 14 && plant.fits(x, z, r, 4.5)) continue;
      put(pick, x, z);
      if (pick === single[0]) single.shift();
      break;
    }
  }
  // Horizonte: detrás de la cerca, por donde la cámara mira a lo lejos.
  if (hasTall) {
    for (let x = west; x < w / 2; x += 8.5) put(tall(), x + rng() * 2, north - 6 - rng() * 5);
    for (let z = north + 4; z < centerZ + d / 2; z += 8.5) put(tall(), west - 6 - rng() * 5, z + rng() * 2);
  }
}

/** Hace crecer el mapa alrededor de lo ya montado. `keep`: puntos que deben quedar libres. */
function growOutskirts(level: LevelDef, out: Outskirts, keep: Array<{ x: number; z: number }>) {
  const { w, d, centerZ } = out, biome = biomeOf(level.scenario), map = drained(out.map, biome);
  const [north, south] = [centerZ - d / 2, centerZ + d / 2];
  // En la arena no crece nada por su cuenta.
  // En el prado los árboles quedan en la orilla del mapa.
  let rim = false;
  const edge = (x: number, z: number, deep: number) => Math.min(w / 2 - Math.abs(x), z - north, south - z) < deep;
  const dry = (x: number, z: number, pad: number) => !map.sea || z > sandAt(map.sea, x) + pad;
  const plant = new Planter(map, seeded(out.seed), (x, z) => dry(x, z, 1.2) && (!rim || edge(x, z, 10)) && Math.abs(x) < w / 2 - 1.8 && z > north + 1.8 && z < south - 1.8 && !onBare(out, x, z, 1.5), [w / 2, d / 2, centerZ]);
  const crossings = out.bridges.map(({ stream, z }) => {
    const p = new Stream(map.streams[stream]).samples(0.2).reduce((a, b) => (Math.abs(b.z - z) < Math.abs(a.z - z) ? b : a));
    return { x: p.x, z: p.z };
  });
  for (const p of crossings) { plant.add("crossing", p.x, p.z, 2.2, 3.6, 1.6, { rot: Math.PI / 2, variant: 0 }); plant.solids.push({ ...p, r: 2.8 }); }
  // Lo que ya está puesto ocupa su sitio entero, por largo que sea.
  for (const f of level.furniture) {
    const turned = Math.abs(Math.sin(f.rot)) > 0.7;
    const [fw, fd] = turned ? [f.d, f.w] : [f.w, f.d];
    const [nx, nz] = [Math.max(1, Math.ceil(fw / 1.6)), Math.max(1, Math.ceil(fd / 1.6))];
    for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) plant.solids.push({ x: f.x + ((i + 0.5) / nx - 0.5) * fw, z: f.z + ((k + 0.5) / nz - 0.5) * fd, r: 1.35 });
    if (f.h < 3) plant.solids.push({ x: f.x + 1.9, z: f.z + 1.9, r: 1.2 });
  }
  for (const p of keep) plant.solids.push({ x: p.x, z: p.z, r: 1.3 });
  for (const p of [...out.folk, ...out.secrets, ...out.care.flatMap((set) => set.spots.map(([x, z]) => ({ x, z })))]) plant.solids.push({ x: p.x, z: p.z, r: 1.2 });
  out.pieces.forEach(([kind, x, z, pw, pd, h, extra = {}]) => {
    if (biome.open && kind === "fruittree" && !edge(x, z, 16)) return;
    plant.add(kind, x, z, pw, pd, h, { rot: extra.rot ?? 0, variant: kind === "home" ? homeVariant(level.scenario, extra.variant ?? 0) : extra.variant ?? 0, burnable: !!extra.fire });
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
  // Más pasos para el agua: losas de salto y, en la Reserva, solo piedras del río.
  const natural = level.scenario === "reserva", fords = fordSpots(map, crossings, (x, z) => dry(x, z, 1.2) && Math.abs(x) < w / 2 - 2 && z > north + 2 && z < south - 2 && !onBare(out, x, z, 0.6) && plant.solids.every((s) => Math.hypot(s.x - x, s.z - z) > s.r + 0.2));
  for (const p of fords) {
    if (natural) plant.add("stones", p.x, p.z, 2.4, 2.2, 0.16, { rot: p.facing }); else plant.add("hop", p.x, p.z, 1.5, p.width + 2, 0.2, { rot: p.facing + Math.PI / 2, variant: 0 });
    for (const s of [-1, 1]) plant.solids.push({ x: p.x + Math.cos(p.facing) * s * (p.width / 2 + 0.9), z: p.z - Math.sin(p.facing) * s * (p.width / 2 + 0.9), r: 1.5 });
  }
  plant.flood([...crossings, ...(natural ? fords : [])].map(({ x, z }) => ({ x, z, r: 1.65 })));
  // En la Reserva manda el bosque: primero los árboles y lo demás donde quede hueco.
  const wild = level.scenario === "reserva";
  if (!wild) dressZone(plant, level.scenario ?? "", out);
  rim = !!biome.open;
  plant.scatter("tree", Math.round(out.grow.tree * biome.tree), [0.75, 1.2], [2.5, 3.9], 1.7, 1.55);
  rim = false;
  if (wild) dressZone(plant, "reserva", out);
  plant.scatter("rock", Math.round(out.grow.rock * biome.rock), [0.8, 1.4], [0.35, 0.56], 1.3, 1.55);
  plant.scatter("undergrowth", Math.round(out.grow.undergrowth * biome.undergrowth), [0.75, 1.5], [0.26, 0.46], 0.85, 0);
  plant.scatter("flower", Math.round(out.grow.flower * biome.flower), [0.45, 0.85], [0.18, 0.32], 0.6, 0);
  // Cinturón de pinos por fuera de la cerca, más lejos del lado de la cámara.
  const { rng } = plant;
  // Ni en la calle ni en el agua que siguen fuera del mapa.
  const area = { width: w, depth: d, centerZ };
  const far = { ...map, streams: map.streams.map((s) => longerStream(s, area)) };
  const wet = far.streams.flatMap((s) => new Stream(s).samples(2).map((p) => ({ x: p.x, z: p.z, r: s.width / 2 + 1.4 })));
  const paved = (x: number, z: number) => out.bare.some((r) => (Math.abs(x) > w / 2 && Math.abs(r.x) + r.w / 2 > w / 2 - 2 && Math.abs(z - r.z) < r.d / 2 + 0.8) || (Math.abs(z - centerZ) > d / 2 && Math.abs(r.z - centerZ) + r.d / 2 > d / 2 - 2 && Math.abs(x - r.x) < r.w / 2 + 0.8));
  const pine = (x: number, z: number) => { if (!dry(x, z, 1.5) || paved(x, z) || wet.some((p) => Math.hypot(p.x - x, p.z - z) < p.r)) return; if (rng() < biome.belt) plant.add("pine", x + rng() - 0.5, z + rng() - 0.5, 1 + rng() * 0.3, 1, 3.6 + rng() * 1.3); };
  for (const off of [2.2, 5.4, 9.2, 13.4]) {
    for (let x = -w / 2 - off; x <= w / 2 + off; x += 3.7) { pine(x, north - off); pine(x, south + off + 3.2); }
    for (let z = north; z <= south + off; z += 3.7) { pine(w / 2 + off + 3.2, z); pine(-w / 2 - off, z); }
  }
  plant.furniture.forEach((f, i) => { f.id = `out-${f.kind}-${i}`; });
  // Los focos guardan el nombre del mueble: se renuevan a la vez.
  for (const s of level.spawns) if (s.out) s.furnitureId = plant.furniture.find((f) => f.burnable && f.x === s.x && f.z === s.z)?.id ?? s.furnitureId;
  level.furniture.push(...plant.furniture);
  for (const [x, z, ww, dd] of [[0, north, w, 0.3], [0, south, w, 0.3], [-w / 2, centerZ, 0.3, d], [w / 2, centerZ, 0.3, d]]) level.walls.push({ x, z, w: ww, d: dd, h: 0.42, edge: true });
  level.outside = far;
  level.bare = out.bare;
  level.width = w;
  level.depth = d;
  level.centerZ = centerZ;
  Object.assign(level.rooms[0], { x0: -w / 2, x1: w / 2, z0: north, z1: south });
}

/** Lo que hay en el corazón de un mundo abierto. */
export interface Heart {
  seed: number;
  pieces: OutPiece[];
  /** Los focos de aquí son de la estación, no de los alrededores. */
  own?: boolean;
  /** Puntos de paseo de la gente de paso. */
  spots: ReadonlyArray<readonly [x: number, z: number]>;
  stations: ReadonlyArray<readonly [type: ExtinguisherType, x: number, z: number]>;
  start: { x: number; z: number };
  doors: NonNullable<LevelDef["doors"]>;
  keep: ReadonlyArray<{ x: number; z: number }>;
}
type Kit = Pick<Heart, "pieces" | "own">;
function furnish(def: ScenarioDef, tag: string, { pieces, own }: Kit) {
  const furniture: FurnitureDef[] = [];
  const spawns: SpawnPoint[] = [];
  pieces.forEach(([kind, x, z, w, d, h, extra = {}], i) => {
    const id = `${tag}-${kind}-${i}`;
    furniture.push({ id, kind, x, z, w, d, h, rot: extra.rot ?? 0, room: 0, burnable: !!extra.fire, variant: extra.variant ?? 0, ...(extra.play && { play: extra.play }) });
    if (extra.fire) spawns.push({ x, y: Math.min(h, 1.3), z, room: 0, roomName: def.name, objectName: extra.name ?? kind, furnitureId: id, fireType: extra.fire, ...(!own && { out: true }) });
  });
  return { furniture, spawns };
}
const ground = (def: ScenarioDef, w: number, d: number): RoomDef => ({ id: 0, name: def.name, x0: -w / 2, x1: w / 2, z0: -d / 2, z1: d / 2, rug: def.ground.path, accent: def.ground.path });

export function openWorld(def: ScenarioDef, heart: Heart, out: Outskirts): LevelDef {
  const tag = `${def.id}-core`;
  const { furniture, spawns } = furnish(def, tag, heart);
  const level: LevelDef = {
    floor: 0, seed: heart.seed, layoutName: def.name, scenario: def.id, rooms: [ground(def, out.w, out.d)], doors: heart.doors.map((d) => ({ ...d })),
    walls: [], portals: [], furniture, wallArt: [], debris: [], spawns,
    npcSpots: heart.spots.map(([x, z], i) => ({ id: `${tag}-visitor-${i}`, roomId: 0, x, z })),
    extinguisherStations: heart.stations.map(([extinguisher, x, z], i) => ({ id: `${tag}-station-${i}`, room: 0, extinguisher, x, z })),
    playerStart: { ...heart.start }, stairs: { x: 0, z: 0 }, palette: def.palette, width: out.w, depth: out.d, firstSpawnId: "",
  };
  growOutskirts(level, out, [heart.start, ...heart.keep, ...def.center.rabbits, ...level.npcSpots, ...level.extinguisherStations, ...heart.doors.map((d) => ({ x: d.x, z: d.z + 1 }))]);
  level.firstSpawnId = level.spawns[0].furnitureId;
  return level;
}

/** Interior con una sola puerta, al sur. */
export interface Hall extends Kit {
  wing: string; name: string; seed: number; w: number; d: number; walls: WallDef[];
  zones: ReadonlyArray<readonly [name: string, x0: number, x1: number, z0: number, z1: number, tint: string]>;
  spots: Heart["spots"]; stations: Heart["stations"]; start: { x: number; z: number };
}
export const shell = (w: number, d: number): WallDef[] => [{ x: 0, z: -d / 2, w, d: 0.3, h: BACK_WALL }, { x: 0, z: d / 2, w, d: 0.3, h: 0.45 }, { x: -w / 2, z: 0, w: 0.3, d, h: BACK_WALL }, { x: w / 2, z: 0, w: 0.3, d }];
export function hallLevel(def: ScenarioDef, hall: Hall): LevelDef {
  const { wing, w, d } = hall;
  const tag = `${def.id}-${wing}`;
  const { furniture, spawns } = furnish(def, tag, { pieces: hall.pieces, own: true });
  return enclose({
    floor: 0, seed: hall.seed, layoutName: hall.name, scenario: def.id, rooms: [ground(def, w, d)],
    zones: hall.zones.map(([name, x0, x1, z0, z1, tint], id) => ({ id, name, x0, x1, z0, z1, rug: tint, accent: tint })),
    walls: [...shell(w, d), ...hall.walls], portals: [], furniture, wallArt: [], debris: [], spawns,
    npcSpots: hall.spots.map(([x, z], i) => ({ id: `${tag}-visitor-${i}`, roomId: 0, x, z })),
    extinguisherStations: hall.stations.map(([extinguisher, x, z], i) => ({ id: `${tag}-station-${i}`, room: 0, extinguisher, x, z })),
    playerStart: { ...hall.start }, stairs: { x: 0, z: 0 }, palette: def.palette, width: w, depth: d, firstSpawnId: spawns[0].furnitureId,
  }, wing);
}
/** Cierra una sala y le pone su puerta a la calle. */
export function enclose(level: LevelDef, wing: string): LevelDef {
  const z = level.depth / 2 - 0.3;
  level.wing = wing;
  level.doors = [{ x: 0, z: z - 0.5, label: "Salir a la calle", to: null }];
  level.furniture.push({ id: `${wing}-doorway`, kind: "doorway", x: 0, z, w: 2.2, d: 0.3, h: 1.9, rot: 0, room: 0, burnable: false, variant: 0 });
  return level;
}
