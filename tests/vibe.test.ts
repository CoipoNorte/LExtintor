import { expect, it } from "vitest";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { SCENES } from "../src/game/furniture/scenes";
import { pathDistance, waterDistance } from "../src/game/world/wildPlaces";
import { VIBES, vibeOf } from "../src/game/sites/vibe";

const ZONES = ["fundidora", "gasolinera", "cocina", "servidores", "playa", "represa", "laboratorio", "centro", "reserva"] as const;
it("cada pieza cuenta algo y su zona responde al tocarla", () => {
  for (const p of VIBES) if (!p.far) expect(p.lines.length, p.label).toBeGreaterThan(1);
  for (const p of VIBES) if (p.scene) expect(SCENES[p.scene]?.length, p.label).toBeGreaterThan(0);
  for (const z of ZONES) expect(SCENES[`vibe-${z}`]?.length, z).toBeGreaterThan(0);
});
it.each(ZONES)("%s: lo suyo está por todo el mapa y no estorba", (id) => {
  const level = generateScenarioLevel(id), { width: w, depth: d, centerZ = 0 } = level, map = level.outside!;
  const inside = level.furniture.filter((f) => f.kind === "vibe" && Math.abs(f.x) < w / 2 && Math.abs(f.z - centerZ) < d / 2);
  expect(inside.map((f) => vibeOf(f).zone).every((z) => z === id)).toBe(true);
  // En los cuatro cuadrantes, no solo en el centro. La ciudad ya viene llena de edificios: ahí basta con que asome.
  if (id === "centro") expect(inside.length).toBeGreaterThan(5);
  else for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) expect(inside.filter((f) => f.x * sx > 0 && (f.z - centerZ) * sz > 0).length, `${sx},${sz}`).toBeGreaterThan(id === "reserva" || id === "playa" ? 0 : 5);
  // En la ciudad se camina por todas partes: las pruebas de los alrededores ya comprueban que se llega a todo.
  if (id !== "centro") for (const f of inside) {
    expect(pathDistance(map, f.x, f.z), vibeOf(f).label).toBeGreaterThan(Math.min(f.w, f.d) / 2);
    expect(waterDistance(map, f.x, f.z), vibeOf(f).label).toBeGreaterThan(0);
  }
});
it.each(["fundidora", "gasolinera", "cocina", "servidores", "laboratorio", "represa", "playa", "centro", "basural", "reserva"] as const)("%s: su pena callada está una sola vez, dentro del mapa", async (id) => {
  const { QUIET_VIBES } = await import("../src/game/sites/quietVibes");
  const level = generateScenarioLevel(id), all = level.furniture.filter((f) => f.kind === "vibe" && vibeOf(f).label === QUIET_VIBES[id].label);
  expect(all).toHaveLength(1); expect(Math.abs(all[0].x)).toBeLessThan(level.width / 2 - 2);
  const { keeperIn, KEEPERS } = await import("../src/game/sites/quietKeepers"), { NavGrid } = await import("../src/game/world/navgrid"), { levelColliders } = await import("../src/game/world/level");
  const nav = new NavGrid(level.width, level.depth, levelColliders(level), undefined, level.centerZ), who = keeperIn(level, nav);
  expect(who?.name).toBe(KEEPERS[id].name); expect(nav.path(level.playerStart, who!), `${id}: se llega a ${who!.name}`).toBeTruthy();
});
it("el Forestal tiene su pena callada: una sola vez, con su vecina al lado y a la que se llega", async () => {
  const { LAND_SPOTS } = await import("../src/game/world/campLands"), { NavGrid } = await import("../src/game/world/navgrid"), { levelColliders } = await import("../src/game/world/level");
  const level = generateScenarioLevel("forest"), all = level.furniture.filter((f) => f.kind === "vibe"), who = LAND_SPOTS.find((s) => s.name === "Tía Pehuenia")!;
  expect(all.map((f) => vibeOf(f).label)).toEqual(["Poste de las estaturas"]); expect(Math.hypot(who.x - all[0].x, who.z - all[0].z)).toBeLessThan(3);
  expect(new NavGrid(level.width, level.depth, levelColliders(level), undefined, level.centerZ).path(level.playerStart, who)).toBeTruthy();
});
