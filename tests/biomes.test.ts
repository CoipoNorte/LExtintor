import { expect, it } from "vitest";
import { biomeOf } from "../src/game/world/biomes";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { siteOf } from "../src/game/sites";
import { BUS_STOPS, wayGoals } from "../src/game/sites/wayfinding";

const count = (id: Parameters<typeof generateScenarioLevel>[0], kind: string) => generateScenarioLevel(id).furniture.filter((f) => f.kind === kind).length;
it("cada zona tiene su paisaje y su agua", () => {
  expect(["gasolinera", "servidores", "playa", "cocina", "laboratorio", "fundidora", "forest"].map((id) => biomeOf(id).name)).toEqual(["sierra", "sierra", "sierra", "prado", "prado", "desierto", "valle"]);
  const water = (id: "fundidora" | "servidores" | "cocina") => generateScenarioLevel(id).outside!.streams[0].width / siteOf(id)!.out!.map.streams[0].width;
  expect(water("fundidora")).toBeLessThan(water("servidores"));
  expect(water("servidores")).toBeLessThan(water("cocina"));
  expect(count("fundidora", "tree")).toBeLessThan(count("servidores", "tree"));
  expect(count("servidores", "rock")).toBeGreaterThan(count("cocina", "rock") * 3);
});
it.each(["cocina", "laboratorio"] as const)("%s: por dentro, pasto sin árboles", (id) => {
  const { furniture, width, depth, centerZ = 0 } = generateScenarioLevel(id);
  expect(furniture.filter((f) => ["tree", "fruittree", "pine"].includes(f.kind) && Math.min(width / 2 - Math.abs(f.x), depth / 2 - Math.abs(f.z - centerZ)) > 16).map((f) => [f.kind, f.x, f.z])).toEqual([]);
});
it("el bus para donde pasa, y nadie se queda sin transporte", () => {
  for (const id of ["cocina", "forest"] as const) expect(wayGoals(id).map((g) => g.to)).toEqual(["metro"]);
  expect(wayGoals("laboratorio").map((g) => g.to)).toEqual(["roja"]);
  for (const id of BUS_STOPS) expect(wayGoals(id).some((g) => g.to !== "metro"), id).toBe(true);
});
