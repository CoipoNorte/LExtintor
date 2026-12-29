import { expect, it } from "vitest";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { checkScenarioNavigation, generateScenarioLevel } from "../src/game/world/scenarioLevel";
import type { ScenarioId } from "../src/game/world/scenarios";
import { groundLayers, siteOf } from "../src/game/sites";
import { GAMES_PLOTS } from "../src/game/sites/gamesHouse";
import { UPPERS } from "../src/game/sites/upstairs";

const HOUSE: Record<string, ScenarioId> = { hospital: "centro", colegio: "centro", biblioteca: "centro", residencial: "centro", bomberos19: "centro", posada: "gasolinera", pension: "fundidora", museo: "playa" };
function walk(id: ScenarioId, wing: string) {
  const level = generateScenarioLevel(id, wing), room = siteOf(id, wing)!, solids = levelColliders(level), nav = new NavGrid(level.width, level.depth, solids), from = level.playerStart;
  expect(blocksPoint(solids, from.x, from.z, 0.34), `${wing} inicio`).toBe(false);
  for (const p of [...room.folk, ...level.extinguisherStations, ...level.doors!, ...room.plan.hazards]) {
    const at = nav.nearestFree(p.x, p.z)!, tag = `${wing} ${JSON.stringify(p).slice(0, 80)}`;
    expect(Math.hypot(at.x - p.x, at.z - p.z), tag).toBeLessThan(0.75); expect(nav.path(from, at), tag).toBeTruthy();
  }
  expect(checkScenarioNavigation(level).unreachableSpawns, wing).toEqual([]);
  expect(Math.max(...groundLayers(room.ground)), wing).toBeLessThan(6);
  // Ningún mueble encima de otro ni fuera de la sala.
  const solid = level.furniture.filter((f) => f.h > 0.1 && !["walldecor", "doorway"].includes(f.kind)).map((f) => { const side = Math.abs(Math.sin(f.rot)) > 0.7; return { f, w: side ? f.d : f.w, d: side ? f.w : f.d }; });
  for (const [i, a] of solid.entries()) for (const b of solid.slice(i + 1)) expect(Math.abs(a.f.x - b.f.x) < (a.w + b.w) / 2 - 0.12 && Math.abs(a.f.z - b.f.z) < (a.d + b.d) / 2 - 0.12, `${wing}: ${a.f.kind} (${a.f.x}, ${a.f.z}) sobre ${b.f.kind} (${b.f.x}, ${b.f.z})`).toBe(false);
  return level;
}
it("todo edificio con piso alto está en la lista", () => { expect(Object.keys(HOUSE).sort()).toEqual(Object.keys(UPPERS).sort()); });
it.each(Object.entries(HOUSE))("%s: se sube y se baja por la escalera", (wing, id) => {
  const low = generateScenarioLevel(id, wing);
  const up = low.doors!.find((d) => d.to === `${wing}-alto`)!;
  expect(up, "escalera abajo").toBeTruthy();
  expect(low.furniture.some((f) => f.kind === "homefit" && f.variant === 3)).toBe(true);
  const nav = new NavGrid(low.width, low.depth, levelColliders(low));
  expect(nav.path(low.playerStart, nav.nearestFree(up.x, up.z)!)).toBeTruthy();
  expect(walk(id, `${wing}-alto`).doors!.map((d) => d.to)).toEqual([wing]);
});
it("la Casa de Juegos está en cada zona", () => {
  walk("playa", "juegos"); expect(walk("playa", "juegos-alto").doors!.map((d) => d.to)).toEqual(["juegos"]);
  expect(generateScenarioLevel("centro", "ciber").doors!.some((d) => d.to === "juegos")).toBe(true);
  expect(generateScenarioLevel("centro", "juegos").doors!.map((d) => d.to)).toEqual(["ciber", "juegos-alto"]);
});
it.each(Object.keys(GAMES_PLOTS) as ScenarioId[])("%s: se llega caminando a la Casa de Juegos", (id) => {
  const yard = generateScenarioLevel(id), solids = levelColliders(yard), nav = new NavGrid(yard.width, yard.depth, solids), door = yard.doors!.find((d) => d.to === "juegos")!;
  expect(blocksPoint(solids, door.x, door.z + 1.1, 0.34)).toBe(false);
  expect(nav.path(yard.playerStart, nav.nearestFree(door.x, door.z)!)).toBeTruthy();
});
