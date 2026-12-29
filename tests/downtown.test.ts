import { expect, it } from "vitest";
import "../src/game/sites";
import { ALLEYS } from "../src/game/sites/downtown";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";

const level = generateScenarioLevel("centro"), solids = levelColliders(level);
it("ningún callejón del Centro tiene nada en medio", () => {
  const stuck: string[] = [];
  for (const { x, from, to } of ALLEYS) for (let z = from; z <= to; z += 0.4) for (const side of [-0.15, 0, 0.15]) if (blocksPoint(solids, x + side, z, 0.34)) {
    const by = level.furniture.filter((f) => Math.abs(f.x - x) < f.w / 2 + 0.8 && Math.abs(f.z - z) < f.d / 2 + 0.8).map((f) => `${f.kind}@${f.x.toFixed(1)},${f.z.toFixed(1)}`);
    stuck.push(`${x} ${z.toFixed(1)} ${by.join(" ")}`);
  }
  for (const st of level.extinguisherStations) if (ALLEYS.some((a) => Math.abs(a.x - st.x) < 0.95 && st.z > a.from && st.z < a.to)) stuck.push(`extintor ${st.x},${st.z}`);
  expect([...new Set(stuck)]).toEqual([]);
});
it("se cruza de una hilera a otra casi en línea recta", () => {
  const nav = new NavGrid(level.width, level.depth, solids, undefined, level.centerZ);
  for (const { x, from, to } of ALLEYS) {
    const path = nav.path({ x, z: from }, { x, z: to }); expect(path?.length, `${x} ${from}`).toBeGreaterThan(0);
    let long = 0, at = { x, z: from }; for (const p of path!) { long += Math.hypot(p.x - at.x, p.z - at.z); at = p; }
    expect(long, `${x} ${from}`).toBeLessThan((to - from) * 1.3 + 1);
  }
});
