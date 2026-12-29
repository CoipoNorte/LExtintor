import { expect, it } from "vitest";
import { siteOf } from "../src/game/sites";
import { TOKENS } from "../src/game/rules/tokens";
import { ZONE_INTROS } from "../src/game/dialogue/zoneIntro";

it("cada zona tiene quien la presente, y es alguien de allí", () => {
  for (const [id, intro] of Object.entries(ZONE_INTROS)) {
    const site = siteOf(id as never);
    if (site) expect(site.folk.map((f) => f.name)).toContain(intro.host);
    else expect(TOKENS.araucaria.holders).toContain(intro.host);
    expect(intro.steps.length).toBeGreaterThan(2);
    for (const step of intro.steps) expect(step.length).toBeLessThan(260);
  }
});
