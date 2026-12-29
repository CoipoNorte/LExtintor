import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { createFauna, FAUNA, faunaKind, poseFauna } from "../src/game/actors/chileFauna";
import { FaunaBook, faunaGround, FaunaLife, type FaunaPlace, HABITATS, placeFauna } from "../src/game/actors/faunaLife";
import { levelColliders } from "../src/game/world/level";
import { HEROES, isUnlocked } from "../src/game/actors/hero";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { partyPosts, partySpot } from "../src/game/render/forestParty";
import { landPathDistance } from "../src/game/world/campLands";
import { homeGuest } from "../src/game/world/homeLevel";
import { Builder } from "../src/game/render/builder";
import { unglue } from "../src/game/render/unglue";
import type { ScenarioId } from "../src/game/world/scenarios";
import { generateAncientLevel, wildReach } from "../src/game/world/wildPlaces";

const PLACES: Array<[ScenarioId, FaunaPlace[], () => ReturnType<typeof generateAncientLevel>]> = [
  ["forest", ["camp", "meadow"], () => generateScenarioLevel("forest")], ["forest", ["ancient"], generateAncientLevel],
  ...(["gasolinera", "cocina", "servidores", "fundidora", "centro", "laboratorio", "playa", "represa", "reserva", "basural"] as const).map((id): [ScenarioId, FaunaPlace[], () => ReturnType<typeof generateAncientLevel>] => [id, [id], () => generateScenarioLevel(id)]),
];
describe.each(PLACES)("fauna de %s %s", (scenario, places, make) => {
  const level = make();
  const solids = levelColliders(level);
  const ground = faunaGround(level, scenario, () => solids);
  const spots = places.flatMap((p) => placeFauna(level, p, ground));
  it("están todos, separados, a mano y sin pisar nada que se use", () => {
    expect(spots.map((s) => s.id).sort()).toEqual(places.flatMap((p) => HABITATS[p]).sort());
    const reach = wildReach(level);
    for (const s of spots) {
      if (s.swim) { expect(ground.water(s.x, s.z), s.id).toBeLessThan(-1); continue; }
      expect(ground.blocked(s.x, s.z, faunaKind(s.id).room), s.id).toBe(false);
      expect(Array.from({ length: 12 }, (_, i) => i * Math.PI / 6).some((a) => reach(s.x + Math.cos(a) * 1.4, s.z + Math.sin(a) * 1.4)), `se llega a ${s.id}`).toBe(true);
      for (const o of spots) if (o !== s) expect(Math.hypot(o.x - s.x, o.z - s.z), `${s.id} ~ ${o.id}`).toBeGreaterThan(2.5);
    }
  });
  it("pasean sin meterse en nada y se dejan observar", () => {
    const player = { x: 999, z: 999, facing: 0 };
    const looked: string[] = [];
    let seed = 0.37;
    const life = new FaunaLife({ group: new THREE.Group(), mobile: true, player, blocked: ground.blocked, water: ground.water, observe: (k) => looked.push(k.id), random: () => (seed = (seed * 9301 + 0.49297) % 1) }, spots);
    for (const s of spots) {
      Object.assign(player, { x: s.x + (s.swim ? 0 : 8), z: s.z + (s.swim ? s.swim + 2 : 0) });
      for (let t = 0; t < 12; t += 0.1) life.update(0.1, t);
      for (const b of life.beasts) if (!b.spot.swim && b.rig.kind.mode === "walk") expect(ground.blocked(b.x, b.z, 0.1), `${b.spot.id} ${b.x},${b.z}`).toBe(false);
      const b = life.beasts.find((o) => o.spot === s)!;
      Object.assign(player, { x: b.x + 1, z: b.z });
      life.options()[0].run();
      Object.assign(player, { x: 999, z: 999 });
    }
    expect(new Set(looked).size).toBeGreaterThanOrEqual(spots.length - 1);
    life.dispose();
  });
});

it("cada especie vive en un solo mapa, salvo las que vuelven a la Reserva, y su modelo se mueve", () => {
  const { reserva, basural, ...rest } = HABITATS, first = Object.values(rest).flat();
  // Al Basural llegan buscando comida las que viven en otra parte.
  expect([...reserva, ...basural].filter((id) => !first.includes(id))).toEqual([]);
  expect(first.sort()).toEqual(FAUNA.map((k) => k.id).sort());
  for (const { id } of FAUNA) {
    const rig = createFauna(id, true);
    for (const t of [0, 1.7, 4]) poseFauna(rig, t, 1, 1, 0.4);
    const size = new THREE.Box3().setFromObject(rig.root).getSize(new THREE.Vector3());
    expect(size.y > 0.15 && size.y < 2.6, `${id} ${size.y}`).toBe(true);
    rig.dispose();
  }
});

it("el álbum se guarda y los modelos de antes siguen como trajes de su dueño", () => {
  const store = new Map<string, string>();
  globalThis.localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => { store.set(k, v); } } as unknown as Storage;
  const book = new FaunaBook();
  expect([book.add("pudu"), book.add("pudu"), new FaunaBook().seen.size]).toEqual([true, false, 1]);
  expect(book.hint(["ancient"])).toContain("Quedan 5 por ver en el bosque antiguo");
  for (const { id } of FAUNA) book.add(id);
  expect(new FaunaBook().done).toBe(true);
  for (const who of ["fox", "scientist", "flora", "canela", "totora", "pepino", "tronco"]) {
    const old = HEROES.find((h) => h.id === `${who}-clasico`)!;
    expect([old.who, isUnlocked(old, new Set()), isUnlocked(old, new Set([who]))]).toEqual([who, false, true]);
  }
  expect(isUnlocked(HEROES.find((h) => h.id === "degu")!, new Set())).toBe(false);
});

it("la fiesta del bosque cabe en un claro, sin cortar caminos", () => {
  const level = generateScenarioLevel("forest");
  const ground = faunaGround(level, "forest", () => solids);
  const solids = levelColliders(level);
  const at = partySpot(ground)!;
  expect(at).toBeTruthy();
  for (const p of partyPosts(at)) { expect(ground.blocked(p.x, p.z, 0.4)).toBe(false); expect(landPathDistance(p.x, p.z)).toBeGreaterThan(0.8); }
});

it("dos caras en el mismo plano se separan, y a la cabaña vienen visitas", () => {
  const b = new Builder(false);
  const g = new THREE.Group();
  const under = b.box(g, 0, 0, 0, 1, 1, 1, "#ff0000");
  const over = b.box(g, 0, 0, 0.4, 0.5, 0.5, 0.2, "#00ff00");
  const apart = b.box(g, 3, 0, 0, 1, 1, 1, "#0000ff");
  unglue(g);
  expect([under.scale.z, apart.scale.z]).toEqual([1, 1]);
  expect(over.position.z + over.scale.z / 2).toBeCloseTo(0.506, 4);
  expect([0, 8, 16, 24, 32, 40].map((m) => homeGuest(m)?.name)).toEqual(["Membrillo", undefined, "Lila", "Terrón", "Botón", "Membrillo"]);
});
