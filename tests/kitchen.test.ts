import * as THREE from "three";
import { expect, it } from "vitest";
import { Builder } from "../src/game/render/builder";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders, type SpawnPoint } from "../src/game/world/level";
import { checkScenarioClearance, checkScenarioNavigation, generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { SCENARIO_KITCHEN } from "../src/game/world/scenarios";
import { groundLayers, siteOf } from "../src/game/sites";
import { PAN, SiteLife } from "../src/game/sites/siteLife";
import { canExtinguish } from "../src/game/rules/extinguishers";

const level = generateScenarioLevel("cocina", "cocina");
const site = siteOf("cocina", "cocina")!;
const solids = levelColliders(level);
const { center } = SCENARIO_KITCHEN;

it("los focos se alcanzan, la entrada es segura y hay extintor para todos", () => {
  const nav = checkScenarioNavigation(level);
  expect([nav.startClear, nav.unreachableSpawns]).toEqual([true, []]);
  expect(checkScenarioClearance(level).violations).toEqual([]);
  expect(level.spawns.length).toBeGreaterThanOrEqual(20);
  for (const s of level.spawns) {
    expect(Math.hypot(s.x - center.x, s.z - center.z), s.objectName).toBeGreaterThan(center.radius);
    expect(level.extinguisherStations.some((st) => canExtinguish(s.fireType, st.extinguisher)), s.fireType).toBe(true);
  }
});
it("vecinos, clientes, extintores y riesgos tienen sitio", () => {
  for (const p of [...center.rabbits, ...site.folk, ...level.npcSpots, ...level.extinguisherStations, level.playerStart]) expect(blocksPoint(solids, p.x, p.z, 0.3), JSON.stringify(p).slice(0, 80)).toBe(false);
  for (const h of site.plan.hazards) expect(Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).some((a) => !blocksPoint(solids, h.x + Math.cos(a) * 0.9, h.z + Math.sin(a) * 0.9, 0.35)), h.id).toBe(true);
});
it("el suelo no se amontona", () => { expect(Math.max(...groundLayers(site.ground))).toBeLessThan(6); });

function setup() {
  const fires: Array<{ id: string; age: number; spawn: SpawnPoint }> = [];
  const player = { x: 0, z: 9 };
  const life = new SiteLife({
    level, player, group: new THREE.Group(), builder: new Builder(false), fires: () => fires, ignite: (spawn) => fires.push({ id: spawn.furnitureId, age: 0, spawn }),
    reward: () => {}, toast: () => {}, sound: () => {},
  }, site.plan, () => 0.4);
  const use = (id: string, at: { x: number; z: number }) => { Object.assign(player, { x: at.x, z: at.z + 1 }); const o = life.options(false).find((item) => item.id.startsWith(id)); if (!o) throw new Error(`no se ofrece ${id}`); o.run(); };
  life.begin(10);
  life.update(PAN.first + 0.1);
  return { life, fires, use, lids: level.furniture.find((f) => f.kind === "lids")!, valve: level.furniture.find((f) => f.kind === "estop")! };
}
it("la sartén humea, se tapa y no prende", () => {
  const { life, fires, use, lids } = setup();
  const pan = life.pan!;
  expect(life.alert()).toMatch(/humea/);
  use("lid-", lids); use("pan-lid", pan);
  expect([life.pan, life.carrying, fires.length]).toEqual([null, false, 0]);
  expect(life.finish()).toMatch(/sartenes a salvo: 1 de 1/);
});
it("sin tapa prende ese mismo fogón; con el gas cortado, no", () => {
  const bad = setup();
  const { id } = bad.life.pan!;
  bad.life.update(PAN.burn + 0.1);
  expect(bad.fires.map((f) => f.id)).toEqual([id]);
  const good = setup();
  good.use("cut-", good.valve);
  good.life.update(60);
  expect([good.life.pan, good.fires.length]).toEqual([null, 0]);
});
