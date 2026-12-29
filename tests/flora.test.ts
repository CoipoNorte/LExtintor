import { expect, test } from "vitest";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders } from "../src/game/world/level";
import { FLORA, FLORA_HABITATS } from "../src/game/world/nativeFlora";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import type { ScenarioId } from "../src/game/world/scenarios";

test("entre todos los mapas están todas las fichas del herbario", () => {
  const signed = new Set(Object.values(FLORA_HABITATS).flatMap((h) => h.signs));
  expect(FLORA.filter((k) => !signed.has(k.id)).map((k) => k.id)).toEqual([]);
});
for (const zone of Object.keys(FLORA_HABITATS)) test(`${zone}: letreros puestos y al alcance`, () => {
  const level = generateScenarioLevel(zone as ScenarioId), solid = levelColliders(level);
  expect((level.flora ?? []).map((s) => s.id).sort()).toEqual([...FLORA_HABITATS[zone].signs].sort());
  for (const s of level.flora!) {
    const open = Array.from({ length: 12 }, (_, i) => i * Math.PI / 6).some((a) => !blocksPoint(solid, s.x + Math.cos(a) * 0.8, s.z + Math.sin(a) * 0.8, 0.34));
    expect(open, s.id).toBe(true);
  }
});
