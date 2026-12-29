import { expect, it } from "vitest";
import { blocksPoint } from "../src/game/world/geometry";
import { generateLevel, levelColliders } from "../src/game/world/level";

it("cada piso tiene ventanas a la calle, libres y a mano", () => {
  const sides = new Set<number>();
  for (const floor of [1, 4, 9, 12, 18, 22, 29]) for (const seed of [3, 41, 777]) {
    const level = generateLevel(floor, seed);
    const solids = levelColliders(level);
    expect(level.windows!.length, `${floor}/${seed}`).toBeGreaterThanOrEqual(2);
    for (const w of level.windows!) {
      sides.add(w.side);
      const inward = [[0, 1], [-1, 0], [0, -1], [1, 0]][w.side];
      expect(blocksPoint(solids, w.x + inward[0] * 0.75, w.z + inward[1] * 0.75, 0.3), `${floor}/${seed} lado ${w.side}`).toBe(false);
    }
  }
  expect(sides.size).toBe(4);
});
