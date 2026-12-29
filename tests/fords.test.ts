import { expect, it, vi } from "vitest";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import type { ScenarioId } from "../src/game/world/scenarios";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
it.each(["gasolinera", "servidores", "cocina", "fundidora", "laboratorio", "playa", "represa", "reserva", "basural"] as ScenarioId[])("%s: los arroyos se cruzan por varios sitios, y a cada losa se llega por las dos orillas", (id) => {
  const level = generateScenarioLevel(id), solids = levelColliders(level), nav = new NavGrid(level.width, level.depth, solids, undefined, level.centerZ);
  const hops = level.furniture.filter((f) => f.kind === "hop"), stones = level.furniture.filter((f) => f.kind === "stones");
  expect(id === "reserva" ? stones.length : hops.length, id).toBeGreaterThanOrEqual(2);
  if (id === "reserva") expect(hops).toEqual([]);
  for (const f of hops) for (const s of [-1, 1]) {
    const at = { x: f.x + Math.sin(f.rot) * s * (f.d / 2 - 0.45), z: f.z + Math.cos(f.rot) * s * (f.d / 2 - 0.45) };
    expect(blocksPoint(solids, at.x, at.z, 0.3), `${id} ${f.id} ${at.x.toFixed(1)},${at.z.toFixed(1)}`).toBe(false);
    const end = nav.nearestFree(at.x, at.z)!;
    expect(Math.hypot(end.x - at.x, end.z - at.z)).toBeLessThan(0.9);
    expect(nav.path(level.playerStart, end), `${id} ${f.id}`).toBeTruthy();
  }
});
