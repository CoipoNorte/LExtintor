import { expect, it } from "vitest";
import { SNACKS, buildSnack, type SnackId } from "../src/game/actors/snack";
import { MENUS, STANDS, standFolk } from "../src/game/sites/vendors";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import type { SectorId } from "../src/game/sites/venueLooks";
import type { ScenarioId } from "../src/game/world/scenarios";
import { siteOf } from "../src/game/sites";
import { STORY_CORNERS } from "../src/game/sites/cornersStory";

it("cada plato se ve: tiene cuatro bocados, o es una bebida", () => {
  for (const id of Object.keys(SNACKS) as SnackId[]) {
    const made = buildSnack(id), drink = "drink" in SNACKS[id];
    expect(made.parts.every((p) => p.children.length > 0), id).toBe(!drink);
    expect(made.group.children.length, id).toBeGreaterThan(3);
    made.dispose();
  }
});
it("cada carrito tiene quien lo atienda, con carta, y está en su mapa", () => {
  for (const [id, stands] of Object.entries(STANDS)) {
    const zone = id as ScenarioId, level = generateScenarioLevel(zone), site = siteOf(zone)!;
    const folk = [...site.folk, ...(site.out?.folk ?? [])];
    for (const { who, cart } of stands!) {
      expect(MENUS[who.name]?.dishes.length, who.name).toBeGreaterThan(1);
      expect(folk.filter((f) => f.name === who.name), who.name).toHaveLength(1);
      expect(level.furniture.some((f) => (f.kind === "snackcart" || f.kind === "foodtruck") && f.x === cart[1] && f.z === cart[2]), `carrito de ${who.name}`).toBe(true);
    }
    // Los carritos de las plazuelas los llevan sus propios vecinos.
    const tales = (STORY_CORNERS[zone as SectorId] ?? []).flatMap((c) => c.pieces ?? []).filter(([kind]) => kind === "snackcart").length;
    expect(standFolk(zone).length + tales).toBe(level.furniture.filter((f) => f.kind === "snackcart" || f.kind === "foodtruck").length);
  }
});
