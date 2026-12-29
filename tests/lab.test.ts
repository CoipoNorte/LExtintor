import { expect, it } from "vitest";
import { HEROES, isUnlocked } from "../src/game/actors/hero";
import { LAB_ROOMS } from "../src/game/dialogue/labLines";
import { levelColliders } from "../src/game/world/level";
import { labPlan } from "../src/game/world/secretLab";
import { generateTutorialLevel } from "../src/game/world/tutorial";

const level = generateTutorialLevel();
const plan = labPlan(level);

it("el pasillo secreto mide lo mismo que las clases y tiene dos científicos por sala", () => {
  expect(plan.x1 - plan.x0).toBeCloseTo(level.width);
  expect(LAB_ROOMS).toHaveLength(level.rooms.length);
  level.rooms.forEach((_, i) => expect(plan.crew.filter((c) => c.room === i)).toHaveLength(2));
  expect(new Set(LAB_ROOMS.flatMap((r) => r.crew.map((c) => c.name))).size).toBe(12);
});

it("de la puerta oculta se llega andando a la jaula y a cada científico", () => {
  const r = 0.36;
  const solid = [...levelColliders(level), ...plan.walls, ...plan.machines, ...plan.crew.map((c) => ({ x: c.x, z: c.z, w: 0.34, d: 0.34 }))];
  const free = (x: number, z: number) => x > plan.x0 && x < plan.x1 && z > level.rooms[0].z0 && z < plan.z1 - 0.5
    && !solid.some((c) => Math.abs(x - c.x) < c.w / 2 + r && Math.abs(z - c.z) < c.d / 2 + r);
  const step = 0.2;
  const key = (i: number, j: number) => `${i},${j}`;
  const start = { x: plan.door.x, z: plan.door.z - 1 };
  const seen = new Set([key(0, 0)]);
  const queue: Array<[number, number]> = [[0, 0]];
  const reached: Array<{ x: number; z: number }> = [];
  while (queue.length) {
    const [i, j] = queue.pop()!;
    reached.push({ x: start.x + i * step, z: start.z + j * step });
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = key(i + a, j + b);
      if (seen.has(k) || !free(start.x + (i + a) * step, start.z + (j + b) * step)) continue;
      seen.add(k);
      queue.push([i + a, j + b]);
    }
  }
  const near = (p: { x: number; z: number }) => Math.min(...reached.map((q) => Math.hypot(q.x - p.x, q.z - p.z)));
  expect(near(plan.cage)).toBeLessThan(1.8);
  for (const c of plan.crew) expect(near(c), `sala ${c.room}`).toBeLessThan(1);
});

it("el traje en blanco y negro se gana aparte", () => {
  const suit = HEROES.find((h) => h.id === "mono")!;
  expect(suit.who).toBe("momo");
  expect([isUnlocked(suit, new Set(["momo"])), isUnlocked(suit, new Set(["mono"]))]).toEqual([false, true]);
});
