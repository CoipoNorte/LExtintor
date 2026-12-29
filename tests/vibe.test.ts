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
