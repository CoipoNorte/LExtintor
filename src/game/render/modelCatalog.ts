import * as THREE from "three";
import { Builder } from "./builder";
import { bakeProp } from "./bakeProp";
import { createFauna, FAUNA, poseFauna } from "../actors/chileFauna";
import { FURNITURE_LABELS } from "../furniture/furnitureLabels";
import { buildFurniture } from "../furniture/furniture";
import { FUTURE_CAST } from "../actors/futureCast";
import { createHero, HERO_CLOSE_UP, HEROES, type HeroId } from "../actors/hero";
import type { FurnitureDef, LevelDef } from "../world/levelTypes";
import { generateLevel } from "../world/level";
import { animateRabbit, createRabbit, type CritterAction, type RabbitCostume } from "../actors/npc";
import { CAMPER_CAST, COSPLAY_LOOKS, CREW_LOOKS, FOX_LOOKS, OFFICE_CAST, WILD_LOOKS, type RabbitLook } from "../actors/rabbitCast";
import { CORPORATE_CAST, EXECUTIVE_CAST } from "../tower/towerCast";
import { biomeOf } from "../world/biomes";
import { LANDMARKS, MEADOW_MARKS } from "../world/campLands";
import { FLORA } from "../world/nativeFlora";
import { generateCabinLevel } from "../world/cabinLevel";
import { generateScenarioLevel } from "../world/scenarioLevel";
import { SCENARIOS, type ScenarioId } from "../world/scenarios";
import { generateAncientLevel } from "../world/wildPlaces";
import { siteOf } from "../sites";
import { KEEPERS } from "../sites/quietKeepers";
import { VIBES, vibeOf } from "../sites/vibe";
import { ANCIENT_FOLK, TRAIL_FOLK } from "../dialogue/natureLines";

/** Todo lo que se puede ver en el inspector, con lo que sabe hacer cada cosa. */
export type StageAction = "idle" | "walk" | "run" | "talk" | "spray" | "cheer" | "dance" | "eat" | "sit" | "panic";
export const ACTION_LABELS: Record<StageAction, string> = {
  idle: "Quieto", walk: "Caminar", run: "Correr", talk: "Hablar", spray: "Rociar", cheer: "Celebrar", dance: "Bailar", eat: "Comer", sit: "Sentarse", panic: "Asustarse",
};
export interface StageModel {
  object: THREE.Object3D;
  update: (action: StageAction, t: number, dt: number) => void;
  dispose: () => void;
  /** Desde qué altura se mira al abrirlo; las escenas, desde más arriba. */
  pitch?: number;
}
export interface CatalogItem {
  id: string;
  name: string;
  note: string;
  actions: StageAction[];
  /** Versiones del mismo modelo: color, letrero o pose. */
  looks?: number;
  build: (mobile: boolean, look?: number) => StageModel;
  /** Personaje jugable, o aspecto que se le puede prestar a quien se juega. */
  hero?: HeroId;
  wear?: RabbitLook;
}
export interface CatalogGroup { id: string; label: string; items: () => CatalogItem[] }
export type ModelClass = "heroes" | "people" | "animals" | "furniture" | "buildings" | "nature" | "scenes";
export const MODEL_CLASSES: ReadonlyArray<{ id: ModelClass; label: string }> = [
  { id: "heroes", label: "Jugables" }, { id: "people", label: "NPC" }, { id: "animals", label: "Animales" }, { id: "furniture", label: "Muebles" },
  { id: "buildings", label: "Edificios" }, { id: "nature", label: "Naturaleza" }, { id: "scenes", label: "Escenas" },
];

const SPEED: Partial<Record<StageAction, number>> = { walk: 0.4, run: 1 };

export function heroModel(id: HeroId, mobile: boolean): StageModel {
  const rig = createHero(mobile, id, null);
  rig.root.scale.setScalar(HERO_CLOSE_UP);
  rig.marker.visible = false;
  return {
    object: rig.root,
    update: (action, t, dt) => rig.animate({
      speed: SPEED[action] ?? 0, spraying: action === "spray", heat: action === "panic", cheer: action === "cheer",
      blocked: false, dancing: action === "dance", eating: action === "eat", sit: action === "sit",
    }, t, dt),
    dispose: rig.dispose,
  };
}

function critter(id: string, name: string, note: string, look: RabbitLook, costume?: RabbitCostume): CatalogItem {
  return {
    id, name, note, wear: look, actions: ["idle", "walk", "run", "talk", "cheer", "dance", "eat", "sit", "panic"],
    build: (mobile) => {
      const rig = createRabbit(mobile, { look, costume });
      rig.root.scale.setScalar(1.24);
      return {
        object: rig.root,
        update: (action, t, dt) => {
          const act: CritterAction | undefined = action === "talk" || action === "cheer" || action === "dance" || action === "eat" || action === "sit" ? action : undefined;
          const voice = action === "talk" ? Math.max(0, Math.sin(t * 13) * 0.6 + Math.sin(t * 7.3) * 0.4) : 0;
          animateRabbit(rig, action === "panic" ? "panic" : "walk", action === "panic", (SPEED[action] ?? 0) * 3.6, t, dt, act, voice);
        },
        dispose: rig.dispose,
      };
    },
  };
}

const memo = <T,>(make: () => T) => { let kept: T | undefined; return () => (kept ??= make()); };
const sheets = new Map<string, LevelDef>();
const levelOf = (key: string, make: () => LevelDef) => { let l = sheets.get(key); if (!l) sheets.set(key, l = make()); return l; };
const outdoors = (zone: ScenarioId) => levelOf(zone, () => generateScenarioLevel(zone));
const indoors = (zone: ScenarioId, wing: string) => levelOf(`${zone}/${wing}`, () => generateScenarioLevel(zone, wing));
const wingsOf = (zone: ScenarioId) => Object.entries(siteOf(zone)?.wings ?? {}).map(([id, { name }]) => ({ id, name }));
const cap = (text: string) => text[0].toUpperCase() + text.slice(1);

const BUILDINGS = new Set<string>(["home", "homefit", "cabin", "lodge", "bodega", "burrow", "labfront", "storefront", "xtower", "cityblock", "metro", "lighthouse", "guardtower", "tower", "windmill", "greenhouse", "belltower", "dam", "powerhouse", "waterplant", "pylon", "turbine", "transformer", "shopfront", "garagefront", "dinerfront", "datafront", "forgefront", "paifang", "container", "portcrane", "cargoship", "trawler", "pier", "tent", "arch", "busstop", "solar", "dish"]);
const NATURE = new Set<string>(["tree", "pine", "rock", "log", "stump", "undergrowth", "flower", "stones", "araucaria", "bigpine", "oak", "palm", "fruittree", "vine", "driftwood", "cliff", "carrots", "slag", "haybale"]);
type Sort = "furniture" | "buildings" | "nature";
const sortOf = (f: FurnitureDef): Sort => (f.kind === "vibe" ? (vibeOf(f).far ? "buildings" : "furniture") : BUILDINGS.has(f.kind) ? "buildings" : NATURE.has(f.kind) ? "nature" : "furniture");
/** Piezas sueltas de unos mapas, una por clase y con todas sus versiones. */
function pieces(id: string, levels: () => LevelDef[], sort: Sort): CatalogItem[] {
  const found = new Map<string, { name: string; note: string; defs: Map<number, FurnitureDef> }>();
  for (const level of levels()) for (const f of level.furniture) {
    if (sortOf(f) !== sort) continue;
    const vibe = f.kind === "vibe" ? vibeOf(f) : null, key = vibe ? `vibe-${vibe.label}` : f.kind;
    let entry = found.get(key);
    if (!entry) found.set(key, entry = { name: vibe?.label ?? FURNITURE_LABELS[f.kind] ?? cap(f.kind), note: vibe?.lines[0] ?? "", defs: new Map() });
    const version = vibe ? Math.floor(f.variant / VIBES.length) % 4 : f.variant;
    if (!entry.defs.has(version) && entry.defs.size < 24) entry.defs.set(version, f);
  }
  return [...found].map(([key, { name, note, defs }]): CatalogItem => {
    const list = [...defs].sort((a, b) => a[0] - b[0]).map(([, f]) => f), [first] = list;
    return {
      id: `${id}-${key}`, name, note: note || `${first.w.toFixed(1)} × ${first.d.toFixed(1)} m y ${first.h.toFixed(1)} de alto.`, actions: [], looks: list.length,
      build: (mobile, look = 0) => single(mobile, list[look % list.length]),
    };
  }).sort((a, b) => a.name.localeCompare(b.name, "es"));
}
function single(mobile: boolean, def: FurnitureDef): StageModel {
  const builder = new Builder(mobile), object = new THREE.Group();
  buildFurniture(builder, object, { ...def, x: 0, z: 0, rot: 0, elevation: 0 });
  return { object, update: () => {}, dispose: () => builder.dispose() };
}
/** De dónde salen las piezas: cada mapa y, aparte, sus interiores. */
const SOURCES: ReadonlyArray<{ id: string; label: string; levels: () => LevelDef[] }> = [
  { id: "torre", label: "Edificio X", levels: () => [4, 14, 26].map((floor) => levelOf(`torre-${floor}`, () => generateLevel(floor, 4242))) },
  ...SCENARIOS.flatMap(({ id, name }) => [
    { id, label: name, levels: () => id === "forest" ? [outdoors(id), levelOf("casona", generateCabinLevel)] : id === "reserva" ? [outdoors(id), levelOf("antiguo", generateAncientLevel)] : [outdoors(id)] },
    ...(wingsOf(id).length ? [{ id: `${id}-dentro`, label: `${name}, interiores`, levels: () => wingsOf(id).map((w) => indoors(id, w.id)) }] : []),
  ]),
];
const piecesBy = (sort: Sort, extra: CatalogGroup[] = []): CatalogGroup[] => [...extra, ...SOURCES.map(({ id, label, levels }) => ({ id, label, items: memo(() => pieces(id, levels, sort)) }))];

/** Un trozo de mapa en maqueta: su suelo, sus muebles, sus muros y su gente. */
function scene(id: string, name: string, note: string, level: () => LevelDef, area: (level: LevelDef) => { x: number; z: number; w: number; d: number }, folk: () => ReadonlyArray<{ x: number; z: number; look: RabbitLook }> = () => []): CatalogItem {
  return {
    id, name, note, actions: ["idle", "talk", "dance"],
    build: (mobile) => {
      const l = level(), { x, z, w, d } = area(l), b = new Builder(mobile), trash: Array<{ dispose(): void }> = [], object = new THREE.Group(), inside = l.wing || !l.outside;
      const near = (p: { x: number; z: number }, pad = 0) => Math.abs(p.x - x) < w / 2 + pad && Math.abs(p.z - z) < d / 2 + pad;
      object.add(bakeProp((g) => {
        b.box(g, 0, -0.16, 0, w + 0.4, 0.3, d + 0.4, inside ? "#d9c2a0" : biomeOf(l.scenario).dirt);
        for (const wall of l.walls) { const wx = Math.max(x - w / 2, wall.x - wall.w / 2), wX = Math.min(x + w / 2, wall.x + wall.w / 2), wz = Math.max(z - d / 2, wall.z - wall.d / 2), wZ = Math.min(z + d / 2, wall.z + wall.d / 2); if (inside && wX > wx && wZ > wz) b.box(g, (wx + wX) / 2 - x, 0.3, (wz + wZ) / 2 - z, wX - wx, 0.6, wZ - wz, "#f3e6cf"); }
        for (const f of l.furniture) if (near(f, -0.2) && Math.max(f.w, f.d) < Math.max(w, d) * 1.1) buildFurniture(b, g, { ...f, x: f.x - x, z: f.z - z });
      }, false, (item) => trash.push(item)));
      const cast = folk().filter((f) => near(f)).slice(0, 8).map((f) => { const rig = createRabbit(true, { look: f.look }); rig.root.position.set(f.x - x, 0, f.z - z); object.add(rig.root); return rig; });
      return {
        object, pitch: 0.62, update: (action, t, dt) => cast.forEach((rig, i) => animateRabbit(rig, "walk", false, 0, t + i * 1.7, dt, action === "talk" || action === "dance" ? action : undefined, action === "talk" ? Math.max(0, Math.sin(t * 13 + i)) * 0.6 : 0)),
        dispose: () => { cast.forEach((rig) => rig.dispose()); trash.forEach((item) => item.dispose()); b.dispose(); },
      };
    },
  };
}
const slice = (x: number, z: number, size = 24) => () => ({ x, z, w: size, d: size });
const whole = (l: LevelDef) => ({ x: 0, z: l.centerZ ?? 0, w: l.width, d: l.depth });
function scenesOf(zone: ScenarioId): CatalogItem[] {
  const site = siteOf(zone), marks = zone === "forest" ? [...LANDMARKS, ...MEADOW_MARKS] : site?.out?.marks ?? [], people = [...(site?.folk ?? []), ...(site?.out?.folk ?? [])];
  return [
    ...marks.map(({ name, x, z }, i) => scene(`${zone}-mapa-${i}`, name, "Al aire libre.", () => outdoors(zone), slice(x, z), () => people)),
    ...wingsOf(zone).map(({ id, name }) => scene(`${zone}-${id}`, name, "Interior.", () => indoors(zone, id), whole, () => site!.wings![id].folk)),
    ...(zone === "forest" ? [scene("casona", "Casona", "Interior.", () => levelOf("casona", generateCabinLevel), whole)] : zone === "reserva" ? [scene("antiguo", "Bosque antiguo", "Al otro lado del aro.", () => levelOf("antiguo", generateAncientLevel), (l) => slice(l.playerStart.x, l.playerStart.z, 22)())] : []),
  ];
}
const TOWER_FLOORS = [["Planta de abajo", 4], ["Planta corporativa", 14], ["Planta noble", 26]] as const;

type Person = { name: string; job: string; look: RabbitLook };
const people = (id: string, cast: readonly Person[], costume?: RabbitCostume) => [...new Map(cast.map((c) => [c.name, c])).values()].map((c) => critter(`${id}-${c.name}`, c.name, cap(c.job), c.look, costume));
const townsfolk = (zone: ScenarioId): Person[] => { const site = siteOf(zone), keeper = KEEPERS[zone]; return !site ? [] : [...site.folk, ...(site.out?.folk ?? []), ...(keeper ? [keeper] : []), ...Object.values(site.wings ?? {}).flatMap((w) => w.folk), ...site.visitors]; };

const CLASSES: Record<ModelClass, () => CatalogGroup[]> = {
  heroes: () => [...new Set(HEROES.map((h) => h.who))].map((who) => {
    const mine = HEROES.filter((h) => h.who === who);
    return { id: who, label: mine[0].name, items: memo(() => mine.map((hero): CatalogItem => ({
      id: hero.id, name: `${hero.name} · ${hero.outfit}`, note: hero.about, hero: hero.id,
      actions: ["idle", "walk", "run", "spray", "cheer", "dance", "eat", "sit", "panic"], build: (mobile) => heroModel(hero.id, mobile),
    }))) };
  }),
  people: () => [
    { id: "office", label: "Edificio X", items: memo(() => people("oficina", OFFICE_CAST)) },
    { id: "tower", label: "Edificio X, pisos altos", items: memo(() => people("torre", [...CORPORATE_CAST, ...EXECUTIVE_CAST])) },
    { id: "camp", label: "Campamento", items: memo(() => [
      critter("anya", "Anya", "Líder Campista", FOX_LOOKS.anya, "campero"), critter("bombero", "Conejo Bombero", "Apaga lo que otros no ven", CREW_LOOKS.bombero, "overol"),
      critter("rescatista", "Caléndula", "Botiquín y calma", CREW_LOOKS.rescatista, "rescatista"), critter("instructor", "Conejo Instructor", "Organiza las oleadas", CREW_LOOKS.instructor, "lentes"),
      critter("olmo", "Olmo", "Guardabosques del mirador sur", CREW_LOOKS.vigia, "campero"), critter("sabina", "Sabina", "Guardabosques del mirador norte", CREW_LOOKS.vigiaNorte, "campero"),
      ...CAMPER_CAST.map((c) => critter(`campista-${c.name}`, c.name, "Campista", c.look, "campero")),
      critter("momo-zorro", "Momo de Nickolai", "Disfraz de cartulina", COSPLAY_LOOKS.fox, "overol"), critter("momo-conejo", "Momo de Científico", "Profe suplente", COSPLAY_LOOKS.scientist),
    ]) },
    { id: "wild", label: "Sendero y bosque antiguo", items: memo(() => Object.entries({ ...TRAIL_FOLK, ...ANCIENT_FOLK }).map(([name, { job }]) => critter(`salvaje-${name}`, name, job, WILD_LOOKS[name]))) },
    ...SCENARIOS.filter((s) => siteOf(s.id)).map(({ id, name }) => ({ id, label: name, items: memo(() => people(id, townsfolk(id))) })),
    { id: "future", label: "Reparto principal", items: memo(() => FUTURE_CAST.map((c) => critter(c.id, c.name, `${c.job}. ${c.about}`, c.look, c.costume))) },
  ],
  animals: () => [{ id: "fauna", label: "Fauna de Chile", items: memo(() => FAUNA.map((kind): CatalogItem => ({
    id: `fauna-${kind.id}`, name: kind.name, note: `${kind.latin}. ${kind.fact}`, actions: kind.pace ? ["idle", "walk", "run"] : ["idle"],
    build: (mobile) => {
      const rig = createFauna(kind.id, mobile);
      // Todos caben en la misma vitrina, del degú al huemul.
      const box = new THREE.Box3().setFromObject(rig.root);
      rig.root.scale.setScalar(1.15 / Math.max(0.3, box.max.y, (box.max.z - box.min.z) * 0.85));
      return { object: rig.root, update: (action, t) => poseFauna(rig, action === "run" ? t * 1.5 : t, SPEED[action] ? 1 : 0), dispose: rig.dispose };
    },
  }))) }],
  furniture: () => piecesBy("furniture"),
  // La torre no tiene edificios dentro: se empieza por el primer mapa que sí.
  buildings: () => piecesBy("buildings").filter((g) => g.id !== "torre"),
  nature: () => piecesBy("nature", [{ id: "flora", label: "Flora de Chile", items: memo(() => FLORA.filter((k) => k.variant >= 10).map((k): CatalogItem => ({
    id: `flora-${k.id}`, name: k.name, note: `${k.latin}. ${k.fact}`, actions: [],
    build: (mobile) => single(mobile, { id: `flora-${k.id}`, kind: k.kind, variant: k.variant, x: 0, z: 0, w: k.kind === "tree" ? 1 : 0.85, d: 0.85, h: k.kind === "tree" ? 3 : k.kind === "rock" ? 1.8 : 0.42, rot: 0, room: 0, burnable: false }),
  }))) }]),
  scenes: () => [
    ...SCENARIOS.map(({ id, name }) => ({ id, label: name, items: memo(() => scenesOf(id)) })),
    { id: "torre", label: "Edificio X", items: memo(() => TOWER_FLOORS.flatMap(([label, floor]) => { const l = levelOf(`torre-${floor}`, () => generateLevel(floor, 4242)); return l.rooms.map((r, i) => scene(`torre-${floor}-${i}`, `${label}: ${r.name}`, "Sala del edificio.", () => l, () => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, w: r.x1 - r.x0 + 0.4, d: r.z1 - r.z0 + 0.4 }))); })) },
  ],
};
const groups = new Map<ModelClass, CatalogGroup[]>();
/** Los grupos de una clase; cada grupo prepara lo suyo la primera vez que se abre. */
export function catalogOf(kind: ModelClass): CatalogGroup[] {
  let list = groups.get(kind);
  if (!list) groups.set(kind, list = CLASSES[kind]());
  return list;
}
