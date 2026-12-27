import { expect, it } from "vitest";
import { SNACKS, buildSnack, type SnackId } from "../src/game/snack";
import { MENUS, STANDS, standFolk } from "../src/game/sites/vendors";
import { generateScenarioLevel } from "../src/game/scenarioLevel";
import type { ScenarioId } from "../src/game/scenarios";
import { siteOf } from "../src/game/sites";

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
      expect(level.furniture.some((f) => f.kind === "snackcart" && f.x === cart[1] && f.z === cart[2]), `carrito de ${who.name}`).toBe(true);
    }
    expect(standFolk(zone).length).toBe(level.furniture.filter((f) => f.kind === "snackcart").length);
  }
});
