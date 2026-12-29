import { expect, test } from "vitest";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { levelColliders } from "../src/game/world/level"; import { blocksPoint } from "../src/game/world/geometry";
test("se baja del puente y se llega a la escalera", () => {
  const level = generateScenarioLevel("forest"); const c = levelColliders(level);
  for (const x of [-2, -1, 0, 1, 2]) for (let z = -14; z > -20.4; z -= 0.2) expect(blocksPoint(c, x, z, 0.4), `${x},${z}`).toBe(false);
  for (let x = -3.4; x < 0; x += 0.2) expect(blocksPoint(c, x, -19.6, 0.4), `${x}`).toBe(false);
});
