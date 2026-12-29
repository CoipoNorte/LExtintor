import { expect, it } from "vitest";
import { breath, envelope, GRIP, gripPull, SHAKE_TIME, SWAP_HOLD, SWAP_TIME, swapFlight, wobble } from "../src/game/actors/gestures";

it("cambiar de extintor pide al menos un 75 % menos que antes, y los gestos no se eternizan", () => {
  expect(SWAP_HOLD).toBeLessThanOrEqual(0.5 * 0.25);
  expect(SWAP_TIME).toBeLessThan(0.5);
  expect(SHAKE_TIME).toBeLessThan(1);
});
it("el viejo sale de la espalda al soporte y el nuevo hace el camino contrario", () => {
  const back = { x: 0, y: 0.4, z: 0 };
  const stand = { x: 1.5, y: 0, z: 1 };
  const at = (k: number) => swapFlight(k, back, stand);
  expect(at(0)).toMatchObject({ x: 0, z: 0, fresh: false });
  expect(at(0.4999).x).toBeCloseTo(1.5, 3);
  expect(at(0.5)).toMatchObject({ x: 1.5, z: 1, fresh: true, scale: 1 });
  expect(at(1).x).toBeCloseTo(0);
});
it("quien se sujeta se queda delante aunque el héroe corra", () => {
  const hero = { x: 0, z: 0, facing: 0 };
  const npc = { x: 1.7, z: 0 };
  for (let i = 0; i < 26; i++) { hero.z += 3.9 / 60; const v = gripPull(npc, hero); npc.x += v.vx / 60; npc.z += v.vz / 60; }
  expect(Math.hypot(npc.x - hero.x, npc.z - hero.z)).toBeLessThan(GRIP + 0.35);
  expect(gripPull({ x: 0, z: 0 }, { x: 0, z: 0, facing: 0 }).vz).toBeGreaterThan(0);
});
it("calmar es suave: un solo vaivén y una respiración, sin tirones", () => {
  for (const k of [0, 1, 1.4]) expect([envelope(k), Math.abs(wobble(k)), breath(k)]).toEqual([0, 0, 0]);
  const swings = Array.from({ length: 100 }, (_, i) => wobble(i / 100));
  expect(swings.filter((v, i) => i > 1 && Math.sign(v) !== Math.sign(swings[i - 1])).length).toBe(1);
  expect(Math.max(...swings.slice(1).map((v, i) => Math.abs(v - swings[i])))).toBeLessThan(0.08);
});
