import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import { ZONE_THEME } from "../src/game/audio/musicPlan";
import { VIBES, vibeOf } from "../src/game/sites/vibe";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import type { ScenarioId } from "../src/game/world/scenarios";

const CITY = ["centro", "cocina", "gasolinera", "servidores"], ZONES = Object.keys(ZONE_THEME);
it("los teléfonos de monedas solo existen en la ciudad", () => {
  expect(VIBES.filter((p) => p.call).map((p) => p.zone).sort()).toEqual([...CITY].sort());
});
it("cada lugar tiene sus cuatro fotos para la tarjeta de viaje", () => {
  for (const zone of ZONES) for (const n of [1, 2, 3, 4]) expect(existsSync(`public/places/${zone}-${n}.webp`), `${zone}-${n}`).toBe(true);
});
it.each(CITY)("%s: hay teléfonos repartidos y uno cerca de la entrada", (zone) => {
  const level = generateScenarioLevel(zone as ScenarioId), { playerStart: s } = level;
  const phones = level.furniture.filter((f) => f.kind === "vibe" && vibeOf(f).call), near = Math.min(...phones.map((f) => Math.hypot(f.x - s.x, f.z - s.z)));
  expect(phones.length).toBeGreaterThan(1); expect(phones.length).toBeLessThan(9); expect(near).toBeLessThan(26);
}, 60000);
