import { test } from "vitest";
import assert from "node:assert/strict";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders, northEdge, southEdge } from "../src/game/world/level";
import { generateScenarioLevel, checkScenarioNavigation, checkScenarioClearance } from "../src/game/world/scenarioLevel";
import { getScenario, SCENARIO_FOREST } from "../src/game/world/scenarios";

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
  const river = level.furniture.filter((f) => f.id.startsWith("forest-river-"));
  assert.equal(kinds.includes("box"), false, "sin cajas de oficina");
  assert.ok(kinds.filter((k) => k === "crate").length >= 3, "cajas de madera");
  assert.ok(kinds.filter((k) => k === "arch").length >= 4, "arcos en las entradas del centro");
  assert.ok(kinds.filter((k) => k === "undergrowth").length >= 100, "maleza atravesable y densa");
  assert.ok(kinds.filter((k) => k === "flower").length >= 30, "flores atravesables");
  assert.equal(getScenario("forest")?.extinguisher, "A");
  assert.equal(level.width, 104, "el Forestal, de 104 × 90, y la Pradera al sur, igual de grande");
  assert.deepEqual([level.depth, northEdge(level), southEdge(level)], [180, -45, 135]);
  assert.equal(river.length, 6, "río en seis tramos entre cinco puentes");
  assert.equal(kinds.filter((k) => k === "bridge").length, 5, "tres puentes de madera y dos de cuerda");
  assert.ok(kinds.filter((k) => k === "picnic").length >= 4, "mesas de picnic del campamento");
  assert.ok(kinds.filter((k) => k === "grill").length >= 2, "asadores del campamento");
  assert.equal(kinds.filter((k) => k === "cabin").length, 1, "casona de madera en el centro");
  assert.ok(level.furniture.filter((f) => f.id.startsWith("forest-decor-target-")).length >= 3, "dianas de tiro con arco");
  assert.ok(level.furniture.filter((f) => f.id.startsWith("forest-decor-canoe-")).length >= 3, "canoas junto al río");
  assert.ok(level.furniture.filter((f) => f.id.startsWith("forest-decor-fishing-")).length >= 4, "cañas de pescar");
  assert.ok(level.furniture.filter((f) => f.id.startsWith("forest-decor-paddle-")).length >= 4, "paletas de juego");
  assert.ok(level.furniture.filter((f) => f.id.startsWith("forest-decor-ball-")).length >= 3, "pelotas");
  assert.equal(level.furniture.filter((f) => f.id.startsWith("forest-center-log-")).length, 4, "solo cuatro troncos en el centro");
  const pines = level.furniture.filter((f) => f.kind === "pine");
  assert.ok(pines.length >= 80, "pinos en el borde oscuro");
  assert.ok(
    pines.every((p) => Math.abs(p.x) > level.width / 2 || p.z < northEdge(level) || p.z > southEdge(level)),
    "los pinos quedan fuera de la valla",
  );
  assert.ok(pines.every((p) => p.h >= 3.5 && p.h <= 5.2), "pinos de altura parecida a los árboles del campamento");
  const southSpawns = level.spawns.filter((s) => s.z < -16.2);
  assert.ok(southSpawns.length >= 4, "hay focos en la zona de acampada al otro lado del río");
  assert.deepEqual(
    level.furniture.filter((f) => f.kind === "bridge").map((b) => b.x).sort((a, b) => a - b),
    [-29.2, -15, 0, 15, 29.2],
    "los puentes abren el paso hacia el sur",
  );
  const ropeBridges = level.furniture.filter((f) => f.id.startsWith("forest-rope-bridge-"));
  assert.ok(ropeBridges.every((b) => b.variant >= 3 && b.w < 3), "puentes de cuerda delgados en los extremos");
  const colliders = levelColliders(level);
  const mainRoutes: Array<[number, number, number, number]> = [
    [-8, 0, 8, 0], [0, -8, 0, 8], [0, 8, 0, 20.4], [0, -8, 0, -22], [8, 0, 29.6, 0], [-8, 0, -29.6, 0],
    [0, -8, -15, -10.4], [0, -8, 15, -10.4], [-29.2, 0, -29.2, -22], [29.2, 0, 29.2, -22],
  ];
  for (const [ax, az, bx, bz] of mainRoutes) {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.4);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      assert.equal(
        blocksPoint(colliders, ax + (bx - ax) * t, az + (bz - az) * t, 0.34),
        false,
        `camino principal libre entre (${ax},${az}) y (${bx},${bz})`,
      );
    }
  }
  assert.ok(level.npcSpots.length >= 28, "muchos puntos para conejos campistas");
  // La Pradera no arde: sus bancales van juntos a propósito, y su paso lo prueba lands.test.ts.
  const tight = checkScenarioClearance(level).violations.filter((v) => !(v.a.startsWith("trail-") && v.b.startsWith("trail-")));
  assert.equal(tight.length, 0, JSON.stringify(tight));
  assert.ok(SCENARIO_FOREST.maxRabbits >= 9, "más conejos campistas a la vez");

  const def = getScenario("forest")!;
  const center = def.center;
  assert.equal(Math.hypot(level.playerStart.x - center.x, level.playerStart.z - center.z) < center.radius, true, "empieza en el centro");
  assert.equal(level.furniture.filter((f) => f.id.startsWith("forest-center-tent-")).length, 2, "dos carpas en el centro");
  assert.equal(level.furniture.some((f) => f.id === "forest-center-cabin"), true, "casona de madera en el centro");
  assert.equal(level.furniture.some((f) => f.id === "forest-exit-tent"), true, "carpa EXIT en el centro");
  assert.equal(def.fireControlMaxLevel, 3, "tres niveles de mejora");
  assert.equal(center.rabbits.length, 6, "conejos del centro, incluidos tres niños campistas");
  assert.equal(center.rabbits.filter((r) => r.role === "nino").length, 3, "tres conejitos niños campistas");
  for (const rabbit of center.rabbits) {
    assert.equal(blocksPoint(colliders, rabbit.x, rabbit.z, 0.3), false, `${rabbit.id} tiene sitio libre`);
  }
  // La puerta/cartel de salida queda delante de la carpa y se puede alcanzar.
  const exitFrontX = def.exitTent.x + Math.sin(def.exitTent.rot) * 1.75;
  const exitFrontZ = def.exitTent.z + Math.cos(def.exitTent.rot) * 1.75;
  assert.equal(blocksPoint(colliders, exitFrontX, exitFrontZ, 0.3), false, "la salida se puede alcanzar");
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
