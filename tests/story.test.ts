import { expect, it } from "vitest";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { SCENARIOS } from "../src/game/world/scenarios";
import { siteOf } from "../src/game/sites";
import { wayGoals } from "../src/game/sites/wayfinding";
import { BRIEFING, CAPTAIN, chapter, reach, STATION } from "../src/game/dialogue/story";
import { TapWalk } from "../src/game/input/tapWalk";

it("la historia avanza y nunca retrocede", () => {
  expect(chapter()).toBe("nuevo");
  reach("vuelta"); reach("edificio"); expect(chapter()).toBe("vuelta");
  reach("libre"); expect(chapter()).toBe("libre");
});
it("la reunión nombra las diez zonas y tiene su sala", () => {
  for (const name of ["Centro", "Gasolinera", "Restaurante", "Centro de Datos", "Fundidora", "Laboratorio", "Forestal", "Playa", "Represa", "Reserva"]) expect(BRIEFING.text).toContain(name);
  const room = generateScenarioLevel("centro", STATION);
  expect(room.furniture.some((f) => f.kind === "cineseats")).toBe(true);
  expect(siteOf("centro", STATION)!.folk.some((f) => f.name === CAPTAIN)).toBe(true);
});
it.each(SCENARIOS.map((s) => s.id))("%s tiene letreros a la vista y se puede ir a pie al Metro y al bus", (id) => {
  const level = generateScenarioLevel(id), solids = levelColliders(level), nav = new NavGrid(level.width, level.depth, solids, undefined, level.centerZ);
  const posts = level.furniture.filter((f) => f.kind === "wayfinder");
  expect(posts.length).toBeGreaterThanOrEqual(3);
  for (const goal of wayGoals(id)) { const end = nav.nearestFree(goal.x, goal.z)!; expect(nav.path(level.playerStart, end), goal.to).toBeTruthy(); expect(blocksPoint(solids, end.x, end.z, 0.2)).toBe(false); }
});
it("tocar el suelo lleva hasta ahí y avisa al llegar", () => {
  const at = { x: 0, z: 0 }, walk = new TapWalk<"act">((_, to) => [{ x: 2, z: 0 }, to]);
  expect(walk.go(at, { x: 2, z: 3 }, "act")).toBe(true);
  let done: unknown; for (let i = 0; i < 400 && !done; i++) { const s = walk.steer(at, 0.02); at.x += s.x * 0.078; at.z += s.z * 0.078; done = s.arrived; }
  expect(done).toBe("act"); expect(Math.hypot(at.x - 2, at.z - 3)).toBeLessThan(0.3);
});
