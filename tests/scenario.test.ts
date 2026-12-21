import { test } from "node:test";
import assert from "node:assert/strict";
import { blocksPoint } from "../src/game/geometry";
import { levelColliders } from "../src/game/level";
import { generateScenarioLevel, checkScenarioNavigation } from "../src/game/scenarioLevel";
import { getScenario, SCENARIO_FOREST } from "../src/game/scenarios";

test("el escenario Forestal es grande, abierto y con todos los focos alcanzables", () => {
  const level = generateScenarioLevel("forest");
  const nav = checkScenarioNavigation(level);

  assert.equal(level.scenario, "forest");
  assert.equal(level.rooms.length, 1, "un solo escenario, sin salas");
  assert.ok(level.width >= 40 && level.depth >= 30, "mapa grande");
  assert.equal(level.portals.length, 0, "sin separaciones ni puertas");
  assert.equal(level.debris.length, 0);
  assert.equal(level.extinguisherStations.length, 0, "el extintor va equipado");
  assert.ok(level.spawns.length >= 12, "varios puntos donde puede nacer un foco");

  assert.equal(nav.startClear, true);
  assert.deepEqual(nav.unreachableSpawns, []);
  for (const spawn of level.spawns) {
    assert.equal(spawn.fireType, SCENARIO_FOREST.fireType);
    assert.ok(level.furniture.some((f) => f.id === spawn.furnitureId), "el foco nace sobre un objeto");
  }
  for (const spot of level.npcSpots) {
    assert.equal(blocksPoint(levelColliders(level), spot.x, spot.z), false, "los conejos tienen sitio libre");
  }

  const kinds = level.furniture.map((f) => f.kind);
  assert.equal(kinds.includes("box"), false, "sin cajas de oficina");
  assert.ok(kinds.filter((k) => k === "crate").length >= 3, "cajas de madera");
  assert.ok(kinds.filter((k) => k === "arch").length >= 9, "arcos en cada paso");
  assert.ok(kinds.filter((k) => k === "undergrowth").length >= 20, "maleza atravesable");
  assert.equal(getScenario("forest")?.extinguisher, "A");
});
