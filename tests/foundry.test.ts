import { TOWER_FURNITURE } from "../src/game/furniture/towerFurniture";
import { LUXURY_FURNITURE } from "../src/game/furniture/towerLuxury";
import { FOUNDRY_FURNITURE } from "../src/game/sites/foundryFurniture";
import * as THREE from "three";
import { expect, it } from "vitest";
import { Builder } from "../src/game/render/builder";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders, type SpawnPoint } from "../src/game/world/level";
import { checkScenarioClearance, checkScenarioNavigation, generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { SCENARIO_FOUNDRY } from "../src/game/world/scenarios";
import { groundLayers, siteOf } from "../src/game/sites";
import { POUR, SiteLife } from "../src/game/sites/siteLife";
import { canExtinguish } from "../src/game/rules/extinguishers";

const level = generateScenarioLevel("fundidora", "nave");
const site = siteOf("fundidora", "nave")!;
const solids = levelColliders(level);
const { center } = SCENARIO_FOUNDRY;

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
  let fires: Array<{ id: string; age: number; spawn: SpawnPoint }> = [];
  const player = { x: 0, z: 10 };
  const got = { seconds: 0 };
  const life = new SiteLife({
    level, player, group: new THREE.Group(), builder: new Builder(false), fires: () => fires, ignite: (spawn) => fires.push({ id: spawn.furnitureId, age: 0, spawn }),
    reward: (_t, _n, _x, _z, _p, seconds) => { got.seconds += seconds; }, toast: () => {}, sound: () => {},
  }, site.plan, () => 0.4);
  const run = (seconds: number) => { for (let t = 0; t < seconds; t += 0.05) life.update(0.05); };
  const until = (phase: string) => { for (let i = 0; life.pour.phase !== phase && i < 2000; i++) life.update(0.05); };
  return { life, player, got, run, until, lit: () => fires.length, out: () => { fires = []; } };
}
it("pisar la colada quema y aparta; con el equipo, menos", () => {
  const { life, player, got, run, until } = setup();
  run(60);
  expect(life.pour.phase, "en calma no corre").toBe("idle");
  life.begin(10); until("run");
  Object.assign(player, { x: -9, z: -4.6 }); run(1);
  expect(got.seconds).toBe(-POUR.burn);
  expect(player.z < -5 || player.z > -3.8).toBe(true);
  // El cruce de los dos canales también tiene salida.
  run(POUR.again); Object.assign(player, { x: 0, z: -4.4 }); run(0.1);
  expect(Math.abs(player.x) > 0.6 || player.z > -3.8).toBe(true);
  life.rest();
  const rack = level.furniture.find((f) => f.kind === "suitrack")!;
  Object.assign(player, { x: rack.x, z: rack.z + 0.9 });
  life.options(true).find((o) => o.id.startsWith("suit-"))!.run();
  got.seconds = 0;
  life.begin(10); until("run"); run(1); Object.assign(player, { x: 9, z: -4.4 }); run(0.2);
  expect(got.seconds).toBe(-POUR.geared);
  expect(life.finish()).toMatch(/protección puesta: sí, quemaduras: 1/);
  life.dispose();
});
it("un charco junto al canal salta; con arena o con la parada, no", () => {
  const wet = () => { const s = setup(); s.life.begin(10); for (let i = 0; !s.life.spill && i < 4000; i++) s.life.update(0.05); expect(s.life.spill).not.toBeNull(); s.out(); return s; };
  const bad = wet(); bad.until("run"); bad.run(0.2);
  expect(bad.lit()).toBeGreaterThan(0);
  const sand = wet(); const box = level.furniture.find((f) => f.kind === "sandbin")!;
  Object.assign(sand.player, { x: box.x, z: box.z + 0.9 }); sand.life.options(false).find((o) => o.id.startsWith("sand-"))!.run();
  Object.assign(sand.player, sand.life.beacon()!); sand.life.options(false).find((o) => o.id === "sand-drop")!.run();
  sand.until("run"); sand.run(1);
  expect(sand.lit()).toBe(0);
  const shut = wet(); const stop = level.furniture.find((f) => f.kind === "estop")!;
  Object.assign(shut.player, { x: stop.x, z: stop.z + 0.9 }); shut.life.options(false).find((o) => o.id.startsWith("cut-"))!.run(); shut.run(60);
  expect([shut.lit(), shut.life.pour.phase, shut.life.allows(level.spawns.find((s) => s.furnitureId.includes("mold"))!)]).toEqual([0, "idle", false]);
});
it("los charcos quedan junto al canal, y las luces no estorban", () => {
  for (const p of site.plan.spills) expect(blocksPoint(solids, p.x, p.z, 0.3), JSON.stringify(p)).toBe(false);
  for (const [x, z] of site.plan.pour!.lamps) expect(blocksPoint(solids, x, z, 0.1), `${x},${z}`).toBe(false);
});
it("los muebles nuevos no pisan a los de la Torre", () => {
  const old = new Set([...Object.keys(TOWER_FURNITURE), ...Object.keys(LUXURY_FURNITURE)]);
  expect(Object.keys(FOUNDRY_FURNITURE).filter((k) => old.has(k))).toEqual([]);
});
