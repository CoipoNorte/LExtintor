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
  assert.ok(kinds.filter((k) => k === "arch").length >= 4, "arcos en las entradas del centro");
  assert.ok(kinds.filter((k) => k === "undergrowth").length >= 100, "maleza atravesable y densa");
  assert.ok(kinds.filter((k) => k === "flower").length >= 30, "flores atravesables");
  assert.equal(getScenario("forest")?.extinguisher, "A");
  assert.equal(level.width, 64, "mapa ampliado a 64 × 46");
  assert.equal(level.depth, 46);
  assert.equal(kinds.filter((k) => k === "water").length, 3, "río en tres tramos");
  assert.equal(kinds.filter((k) => k === "bridge").length, 2, "dos puentes sobre el río");
  assert.ok(kinds.filter((k) => k === "picnic").length >= 4, "mesas de picnic del campamento");
  const pines = level.furniture.filter((f) => f.kind === "pine");
  assert.ok(pines.length >= 80, "pinos altos en el borde oscuro");
  assert.ok(
    pines.every((p) => Math.abs(p.x) > level.width / 2 || Math.abs(p.z) > level.depth / 2),
    "los pinos altos quedan fuera de la valla",
  );
  assert.ok(pines.every((p) => p.h >= 7), "pinos bien altos");
  const southSpawns = level.spawns.filter((s) => s.z < -16.2);
  assert.ok(southSpawns.length >= 4, "hay focos en la zona de acampada al otro lado del río");
  assert.equal(
    level.furniture.filter((f) => f.kind === "bridge").every((b) => b.x === -15 || b.x === 15),
    true,
    "los puentes abren el paso hacia el sur",
  );

  const def = getScenario("forest")!;
  const center = def.center;
  assert.equal(Math.hypot(level.playerStart.x - center.x, level.playerStart.z - center.z) < center.radius, true, "empieza en el centro");
  assert.equal(level.furniture.filter((f) => f.id.startsWith("forest-center-tent-")).length, 3, "tres carpas en el centro");
  assert.equal(level.furniture.some((f) => f.id === "forest-exit-tent"), true, "carpa EXIT en el centro");
  assert.equal(def.fireControlMaxLevel, 3, "tres niveles de mejora");
  assert.equal(center.rabbits.length, 3, "tres conejos fijos en el centro");
  for (const spawn of level.spawns) {
    assert.ok(
      Math.hypot(spawn.x - center.x, spawn.z - center.z) > center.radius,
      "ningún foco nace dentro del centro seguro",
    );
  }
  for (const spot of level.npcSpots) {
    assert.ok(Math.hypot(spot.x - center.x, spot.z - center.z) > center.radius, "los conejos nerviosos quedan fuera del centro");
  }
  assert.deepEqual(def.waves, [10, 20, 30, 40]);
});
