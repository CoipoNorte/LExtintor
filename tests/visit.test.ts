import { expect, it } from "vitest";
import { Drill, DRILL_FINE, drillMedal, DRILLS } from "../src/game/rules/drill";
import type { FireType } from "../src/game/rules/extinguishers";
import { blocksPoint } from "../src/game/world/geometry";
import { generateLevel, levelColliders } from "../src/game/world/level";
import { answersOf, FAULTS, faultOf, risersOf, visitSeed } from "../src/game/rules/visit";

it("los treinta pisos de la visita tienen sus dos redes, a mano", () => {
  const seen = new Set<string>();
  for (let floor = 1; floor <= 30; floor++) {
    const level = generateLevel(floor, visitSeed(floor));
    const solids = levelColliders(level);
    const risers = risersOf(level);
    expect(risers.map((r) => r.kind), `piso ${floor}`).toEqual(["wet", "dry"]);
    for (const r of risers) {
      const inward = [[0, 1], [-1, 0], [0, -1], [1, 0]][r.side];
      expect(blocksPoint(solids, r.x + inward[0] * 0.75, r.z + inward[1] * 0.75, 0.3), `piso ${floor}, ${r.kind}`).toBe(false);
      expect([0, 3], `piso ${floor}, ${r.kind}`).toContain(r.side);
      seen.add(faultOf(floor, r.kind).see);
      expect(answersOf(floor, r.kind).filter((a) => a.id === "right")).toHaveLength(1);
    }
  }
  expect(seen.size).toBe(FAULTS.wet.length + FAULTS.dry.length);
});

it("cada desafío enciende todos sus focos, multa el error y termina", () => {
  for (const def of DRILLS) {
    const drill = new Drill(def);
    let burning: FireType[] = [], lit = 0, end: string | null = null;
    for (let t = 0; t < def.time * 10 && !end; t++) {
      const step = drill.tick(0.1, burning);
      if (step === "won" || step === "lost") end = step;
      else if (step) { expect(burning).not.toContain(step); burning.push(step); lit++; expect(burning.length).toBeLessThanOrEqual(def.most); }
      else if (t % 40 === 39) burning = burning.slice(1);
    }
    expect([end, lit]).toEqual(["won", def.fires.length]);
    const slow = new Drill(def);
    slow.fine();
    expect(slow.left).toBe(def.time - DRILL_FINE);
    expect(slow.tick(def.time, ["A"])).toBe("lost");
  }
  expect([drillMedal(30, 50), drillMedal(12, 50), drillMedal(1, 50)]).toEqual([3, 2, 1]);
});
