import { expect, it } from "vitest";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { checkScenarioNavigation, generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { groundLayers, siteOf } from "../src/game/sites";
import { homesOf } from "../src/game/sites/homes";
import { sittersOf } from "../src/game/sites/sitters";

const ZONES = ["gasolinera", "cocina", "servidores", "fundidora", "playa", "represa"] as const;
it.each(ZONES)("las casas de %s se visitan: puerta, dos pisos, cuartos y familia", (id) => {
  const yard = generateScenarioLevel(id), site = siteOf(id)!, homes = homesOf(site), solidsOut = levelColliders(yard);
  expect(homes.length).toBeGreaterThan(0);
  homes.forEach((_, i) => {
    const door = yard.doors!.find((d) => d.to === `casa-${i}`)!;
    expect(blocksPoint(solidsOut, door.x, door.z + 1.1, 0.34), door.label).toBe(false);
    for (const wing of [`casa-${i}`, `casa-${i}-alto`]) {
      const level = generateScenarioLevel(id, wing), room = siteOf(id, wing)!, solids = levelColliders(level), nav = new NavGrid(level.width, level.depth, solids);
      expect(level.zones!.length).toBeGreaterThanOrEqual(3); expect(room.folk.length).toBe(2);
      const from = level.playerStart;
      expect(blocksPoint(solids, from.x, from.z, 0.34), `${id} ${wing} inicio`).toBe(false);
      for (const p of [...room.folk, ...level.extinguisherStations, ...level.doors!, ...room.plan.hazards]) {
        const at = nav.nearestFree(p.x, p.z)!;
        expect(Math.hypot(at.x - p.x, at.z - p.z), `${id} ${wing} ${JSON.stringify(p).slice(0, 70)}`).toBeLessThan(0.75);
        expect(nav.path(from, at), `${id} ${wing} ${JSON.stringify(p).slice(0, 70)}`).toBeTruthy();
      }
      expect(checkScenarioNavigation(level).unreachableSpawns, wing).toEqual([]);
      expect(Math.max(...groundLayers(room.ground))).toBeLessThan(6);
      expect(level.furniture.filter((f) => f.kind === "walldecor").length, wing).toBeGreaterThan(4);
    }
    expect(generateScenarioLevel(id, `casa-${i}`).doors!.map((d) => d.to)).toEqual([null, `casa-${i}-alto`]);
  });
});
it("la Reserva no tiene casas", () => { expect(homesOf(siteOf("reserva")!)).toEqual([]); });
it("no se inventan casas que no están en el mapa", () => { expect(siteOf("represa", "casa-9")).toBe(siteOf("represa")); });
it("la gente sentada tiene asiento y nadie repite", () => {
  for (const [id, wing] of [["gasolinera", "tienda"], ["centro", "cafeteria"], ["centro", "cine"], ["servidores", "sala"], ["cocina", "helados"]] as const) { const s = sittersOf(generateScenarioLevel(id, wing), 7); expect(new Set(s.map((p) => p.name)).size).toBe(s.length); }
});
it("la residencial del Centro tiene tres departamentos con dos pisos", () => {
  const hall = generateScenarioLevel("centro", "residencial"), nav = new NavGrid(hall.width, hall.depth, levelColliders(hall));
  const doors = hall.doors!.filter((d) => d.to?.startsWith("casa-"));
  expect(doors.length).toBe(3);
  for (const d of doors) {
    expect(nav.path(hall.playerStart, nav.nearestFree(d.x, d.z)!), d.label).toBeTruthy();
    const flat = generateScenarioLevel("centro", d.to!);
    expect(flat.doors!.map((o) => o.to)).toEqual(["residencial", `${d.to}-alto`]);
    expect(generateScenarioLevel("centro", `${d.to}-alto`).doors!.map((o) => o.to)).toEqual([d.to]);
  }
});
