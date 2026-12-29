import { expect, it } from "vitest";
import { DUCK } from "../src/game/rules/campActivities";
import { levelColliders } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { RIVER, RIVER_LENGTH, riverAt, riverNear } from "../src/game/world/river";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { SurfaceMap } from "../src/game/world/surfaces";
import { renderFireLoop } from "../src/game/audio/fireSound";

const level = generateScenarioLevel("forest");

it("el río da la vuelta entera sin cortes y no se sale del mapa", () => {
  let last = riverAt(0);
  for (let s = 0.5; s <= RIVER_LENGTH + 0.5; s += 0.5) {
    const p = riverAt(s);
    expect(Math.hypot(p.x - last.x, p.z - last.z)).toBeLessThan(0.7);
    expect(Math.abs(p.x) + p.width / 2).toBeLessThan(level.width / 2 + 0.3);
    last = p;
  }
  expect(Math.hypot(riverAt(RIVER_LENGTH).x - riverAt(0).x, riverAt(RIVER_LENGTH).z - riverAt(0).z)).toBeLessThan(0.01);
  expect(riverAt(riverNear(10, RIVER.north)).z).toBeCloseTo(RIVER.north, 1);
});

it("los animales y las personas llegan andando a todas partes sin pisar el agua", () => {
  const nav = new NavGrid(level.width, level.depth, levelColliders(level));
  for (const spot of level.npcSpots) expect(nav.path(level.playerStart, spot), `${spot.x},${spot.z}`).not.toBeNull();
});

it("cada sitio suena a lo que se pisa", () => {
  const ground = new SurfaceMap(level);
  expect(ground.at(0, 0)).toBe("stone");
  expect(ground.at(0, RIVER.south)).toBe("wood");
  expect(ground.at(29.2, RIVER.south)).toBe("wood");
  expect(ground.at(8.5, -11.3)).toBe("wet");
  expect(ground.at(15, -20)).toBe("dirt");
  const seen = new Set<string>();
  for (let x = -29; x < 29; x += 0.7) for (let z = -21; z < 20; z += 0.7) seen.add(ground.at(x, z));
  expect([...seen].sort()).toEqual(["dirt", "grass", "stone", "wet", "wood"]);
  const plant = level.furniture.find((f) => f.kind === "undergrowth")!;
  expect(ground.rustles(plant.x, plant.z)).toBe(true);
  expect(new SurfaceMap(level, "wood").at(0, 0)).toBe("wood");
});

it("los puentes de cuerda cuelgan sobre el agua", () => {
  const ground = new SurfaceMap(level);
  expect(ground.height(29.2, RIVER.south)).toBeGreaterThan(0.2);
  expect(ground.height(29.2, RIVER.south + 2)).toBeGreaterThan(ground.height(29.2, RIVER.south));
  expect(ground.height(0, 0)).toBe(0);
});

it("los puentes apenas se arquean y por debajo cabe la canoa con todos agachados", () => {
  const ground = new SurfaceMap(level);
  for (const bridge of level.furniture.filter((f) => f.kind === "bridge")) {
    const top = ground.height(bridge.x, riverAt(riverNear(bridge.x, bridge.z)).z);
    expect(top, bridge.id).toBeGreaterThan(1.4 - DUCK);
    expect(top, bridge.id).toBeLessThan(1.25);
    expect(ground.height(bridge.x, bridge.z + bridge.d / 2 - 0.05)).toBeLessThan(0.35);
  }
});

it("a los troncos se puede subir y suenan a madera", () => {
  const ground = new SurfaceMap(level);
  const log = level.furniture.find((f) => f.kind === "log")!;
  expect(ground.log(log.x, log.z)).toBeGreaterThan(0.4);
  expect(ground.at(log.x, log.z)).toBe("wood");
  expect(ground.log(log.x, log.z + 1.5)).toBe(0);
});

it("el fuego es un bucle sin costura ni saturación", () => {
  const loop = renderFireLoop(8000);
  const peak = loop.reduce((max, v) => Math.max(max, Math.abs(v)), 0);
  expect(peak).toBeGreaterThan(0.05);
  expect(peak).toBeLessThan(1);
  expect(Math.abs(loop[0] - loop[loop.length - 1])).toBeLessThan(0.25);
});
