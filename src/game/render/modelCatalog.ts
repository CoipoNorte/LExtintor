import * as THREE from "three";
import { Builder } from "./builder";
import { FLORA } from "../world/nativeFlora";
import { createFauna, FAUNA, poseFauna } from "../actors/chileFauna";
import { CABIN_FURNITURE_KINDS, FURNITURE_LABELS } from "../furniture/furnitureLabels";
import { buildFurniture } from "../furniture/furniture";
import { FUTURE_CAST } from "../actors/futureCast";
import { createHero, HERO_CLOSE_UP, HEROES, type HeroId } from "../actors/hero";
import { generateLevel, type FurnitureDef } from "../world/level";
import { animateRabbit, createRabbit, type CritterAction, type RabbitCostume } from "../actors/npc";
import { CAMPER_CAST, COSPLAY_LOOKS, CREW_LOOKS, FOX_LOOKS, OFFICE_CAST, WILD_LOOKS, type RabbitLook } from "../actors/rabbitCast";
import { CORPORATE_CAST, EXECUTIVE_CAST } from "../tower/towerCast";
import { generateCabinLevel } from "../world/cabinLevel";
import { generateScenarioLevel } from "../world/scenarioLevel";
import { generateAncientLevel } from "../world/wildPlaces";
import { GAS_VISITORS } from "../sites/gasCast";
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
}
export interface CatalogItem {
  id: string;
  name: string;
  note: string;
  actions: StageAction[];
  build: (mobile: boolean) => StageModel;
}
export interface CatalogGroup { id: string; label: string; items: CatalogItem[] }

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
    id, name, note, actions: ["idle", "walk", "run", "talk", "cheer", "dance", "eat", "sit", "panic"],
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

function furniture(def: FurnitureDef): CatalogItem {
  return {
    id: `mueble-${def.kind}`, name: FURNITURE_LABELS[def.kind] ?? def.kind, note: "Gíralo para verlo por todos lados.", actions: [],
    build: (mobile) => {
      const builder = new Builder(mobile);
      const object = new THREE.Group();
      buildFurniture(builder, object, { ...def, x: 0, z: 0, rot: 0, elevation: 0 });
      return { object, update: () => {}, dispose: () => builder.dispose() };
    },
  };
}

let cache: CatalogGroup[] | null = null;
export function modelCatalog(): CatalogGroup[] {
  if (cache) return cache;
  const seen = new Set<string>();
  const pieces = [generateLevel(12, 4242), generateScenarioLevel("forest"), generateCabinLevel(), generateAncientLevel(), generateScenarioLevel("gasolinera"), generateScenarioLevel("cocina"), generateScenarioLevel("servidores"), generateScenarioLevel("fundidora"), generateScenarioLevel("laboratorio"), generateScenarioLevel("playa")].flatMap((level) => level.furniture)
    .filter((f) => FURNITURE_LABELS[f.kind] && !seen.has(f.kind) && !!seen.add(f.kind));
  const home = new Set<string>(CABIN_FURNITURE_KINDS);
  cache = [
    { id: "heroes", label: "Protagonistas", items: HEROES.map((hero) => ({
      id: hero.id, name: `${hero.name} · ${hero.outfit}`, note: hero.about,
      actions: ["idle", "walk", "run", "spray", "cheer", "dance", "eat", "sit", "panic"], build: (mobile) => heroModel(hero.id, mobile),
    })) },
    { id: "future", label: "Próximos niveles", items: FUTURE_CAST.map((c) => critter(c.id, c.name, `${c.job}. ${c.about}`, c.look, c.costume)) },
    { id: "office", label: "Oficina", items: OFFICE_CAST.map((c) => critter(`oficina-${c.name}`, c.name, c.job[0].toUpperCase() + c.job.slice(1), c.look)) },
    { id: "tower", label: "Pisos altos", items: [...CORPORATE_CAST, ...EXECUTIVE_CAST].map((c) => critter(`torre-${c.name}`, c.name, c.job[0].toUpperCase() + c.job.slice(1), c.look)) },
    { id: "camp", label: "Campamento", items: [
      critter("anya", "Anya", "Líder Campista", FOX_LOOKS.anya, "campero"),
      critter("bombero", "Conejo Bombero", "Apaga lo que otros no ven", CREW_LOOKS.bombero, "overol"),
      critter("rescatista", "Caléndula", "Botiquín y calma", CREW_LOOKS.rescatista, "rescatista"),
      critter("instructor", "Conejo Instructor", "Organiza las oleadas", CREW_LOOKS.instructor, "lentes"),
      critter("olmo", "Olmo", "Guardabosques del mirador sur", CREW_LOOKS.vigia, "campero"),
      critter("sabina", "Sabina", "Guardabosques del mirador norte", CREW_LOOKS.vigiaNorte, "campero"),
      ...CAMPER_CAST.map((c) => critter(`campista-${c.name}`, c.name, "Campista", c.look, "campero")),
      critter("momo-zorro", "Momo de Nickolai", "Disfraz de cartulina", COSPLAY_LOOKS.fox, "overol"),
      critter("momo-conejo", "Momo de Científico", "Profe suplente", COSPLAY_LOOKS.scientist),
    ] },
    { id: "fauna", label: "Fauna de Chile", items: FAUNA.map((kind): CatalogItem => ({
      id: `fauna-${kind.id}`, name: kind.name, note: `${kind.latin}. ${kind.fact}`, actions: kind.pace ? ["idle", "walk", "run"] : ["idle"],
      build: (mobile) => {
        const rig = createFauna(kind.id, mobile);
        // Todos caben en la misma vitrina, del degú al huemul.
        const box = new THREE.Box3().setFromObject(rig.root);
        rig.root.scale.setScalar(1.15 / Math.max(0.3, box.max.y, (box.max.z - box.min.z) * 0.85));
        return { object: rig.root, update: (action, t) => poseFauna(rig, action === "run" ? t * 1.5 : t, SPEED[action] ? 1 : 0), dispose: rig.dispose };
      },
    })) },
    { id: "flora", label: "Flora de Chile", items: FLORA.filter((k) => k.variant >= 10).map((k): CatalogItem => {
      const tall = k.kind === "tree" ? 3 : k.kind === "rock" ? 1.8 : 0.42;
      return { ...furniture({ id: `flora-${k.id}`, kind: k.kind, variant: k.variant, x: 0, z: 0, w: k.kind === "tree" ? 1 : 0.85, d: 0.85, h: tall, rot: 0, room: 0, burnable: false }), id: `flora-${k.id}`, name: k.name, note: `${k.latin}. ${k.fact}` };
    }) },
    { id: "wild", label: "Sendero y bosque antiguo", items: Object.entries({ ...TRAIL_FOLK, ...ANCIENT_FOLK }).map(([name, { job }]) => critter(`salvaje-${name}`, name, job, WILD_LOOKS[name])) },
    { id: "objects", label: "Oficina y casona", items: pieces.filter((f) => home.has(f.kind)).map(furniture) },
    { id: "outdoors", label: "Bosque", items: pieces.filter((f) => !home.has(f.kind) && !f.id.startsWith("gas-")).map(furniture) },
    { id: "gas", label: "Gasolinera", items: [...GAS_VISITORS.map((c) => critter(`gas-${c.name}`, c.name, c.job[0].toUpperCase() + c.job.slice(1), c.look)), ...pieces.filter((f) => !home.has(f.kind) && f.id.startsWith("gas-")).map(furniture)] },
  ];
  return cache;
}
