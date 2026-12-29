import { expect, it } from "vitest";
import { siteOf } from "../src/game/sites";
import { wearOf } from "../src/game/world/plazaWear";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";

it.each(["gasolinera", "fundidora", "laboratorio", "represa", "cocina"] as const)("las plazas de %s se ven usadas, siempre igual y sin flores en la puerta", (id) => {
  const level = generateScenarioLevel(id), ground = siteOf(id)!.ground, wear = wearOf(level, ground);
  expect(wear.stones.length).toBeGreaterThan(20); expect(wear.stones.length).toBeLessThan(700); expect(wear.tufts.length).toBeLessThan(160);
  expect(wearOf(level, ground)).toEqual(wear);
  for (const t of wear.tufts) for (const d of level.doors ?? []) expect(Math.hypot(d.x - t.x, d.z - t.z)).toBeGreaterThan(2);
  console.log(id, wear.stones.length, wear.tufts.length);
});
