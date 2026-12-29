import { describe, expect, it } from "vitest";
import { castMarks, chaptersOf } from "../src/game/sites/ending";
import { siteOf } from "../src/game/sites";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { NavGrid } from "../src/game/world/navgrid";
import { levelColliders } from "../src/game/world/level";

describe.each(["gasolinera", "cocina", "servidores", "fundidora"] as const)("escena final de %s", (id) => {
  const level = generateScenarioLevel(id);
  const out = siteOf(id)!.out!;
  const chapters = chaptersOf(out, level.furniture);
  it("un capítulo por cuidado y la plaza al final, con rótulo", () => {
    expect(chapters.map((c) => c.id)).toEqual([...out.care.map((c) => c.id), "crowd"]);
    for (const c of chapters) { expect(c.line.length).toBeGreaterThan(10); expect(c.line.length).toBeLessThan(90); expect(out.folk.some((f) => f.name === c.who)).toBe(true); }
  });
  it("todos caben, sin pisarse", () => {
    const nav = new NavGrid(level.width, level.depth, levelColliders(level), undefined, level.centerZ);
    for (const c of chapters) {
      const need = c.crowd ? 14 : 2;
      const marks = castMarks(c, c.crowd ? 22 : 2, (x, z) => nav.nearestFree(x, z));
      expect(marks.length, c.id).toBeGreaterThanOrEqual(need);
      marks.forEach((m, i) => marks.slice(i + 1).forEach((n) => expect(Math.hypot(m.x - n.x, m.z - n.z)).toBeGreaterThan(0.85)));
    }
  });
});
