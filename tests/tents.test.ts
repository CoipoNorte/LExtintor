import { expect, it } from "vitest";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { generateTentLevel, TENT_D, TENT_THEMES, TENT_W, tentThemes } from "../src/game/world/tentLevel";
import { bedSpot } from "../src/game/tower/officeLife";
import { shoulderShift } from "../src/game/render/viewCam";

it("ninguna carpa del campamento repite dueño", () => {
  const themes = [...tentThemes(generateScenarioLevel("forest")).values()];
  expect(themes.length).toBeGreaterThan(7);
  expect(new Set(themes).size).toBe(themes.length);
});

it("cada carpa tiene su planta y se puede recorrer", () => {
  const plans = new Set<string>();
  for (const theme of TENT_THEMES) {
    const level = generateTentLevel(theme);
    plans.add(level.furniture.map((f) => `${f.kind}@${f.x},${f.z}`).join());
    const solids = levelColliders(level);
    const door = { x: 0, z: TENT_D / 2 - 0.75 };
    expect(blocksPoint(solids, level.playerStart.x, level.playerStart.z, 0.3), `${theme}: entrada`).toBe(false);
    expect(blocksPoint(solids, door.x, door.z, 0.3), `${theme}: puerta`).toBe(false);
    const nav = new NavGrid(level.width, level.depth, solids);
    expect(nav.path(level.playerStart, { x: 0, z: 0.6 }), theme).not.toBeNull();
    for (const f of level.furniture) if (f.kind !== "dream") {
      const turned = Math.abs(Math.sin(f.rot)) > 0.7;
      expect(Math.abs(f.x) + (turned ? f.d : f.w) / 2, `${theme}: ${f.kind}`).toBeLessThan(TENT_W / 2 + 0.12);
      expect(Math.abs(f.z) + (turned ? f.w : f.d) / 2, `${theme}: ${f.kind}`).toBeLessThan(TENT_D / 2 + 0.12);
    }
  }
  expect(plans.size).toBe(TENT_THEMES.length);
});

it("sobre el hombro, el cuerpo entero cabe hasta en un teléfono estrecho", () => {
  for (const aspect of [0.45, 0.56, 1, 1.78, 2.2]) {
    const shift = Math.abs(shoulderShift(0.6, 3.1, 58, aspect));
    const half = Math.tan((58 * Math.PI) / 360) * aspect * 3.1;
    expect(shift + 0.4, `aspecto ${aspect}`).toBeLessThan(half + 0.02);
  }
});

it("en cada carpa donde se acampa hay una cama, y la cabeza cae en la almohada", () => {
  const level = generateScenarioLevel("forest");
  const themes = new Set([...tentThemes(level).values()].filter((theme) => theme !== "flora"));
  expect(themes.size).toBeGreaterThan(4);
  for (const theme of themes) {
    const bed = generateTentLevel(theme).furniture.find((f) => f.kind === "cot" || f.kind === "bunk");
    expect(bed, theme).toBeTruthy();
    const at = bedSpot(bed!);
    // La cabeza queda 0,66 por detrás de los pies.
    const along = (at.x - bed!.x) * Math.sin(bed!.rot) + (at.z - bed!.z) * Math.cos(bed!.rot) - 0.66;
    expect(along, theme).toBeCloseTo(-(bed!.d / 2 - 0.28), 5);
    expect(at.lift, theme).toBeGreaterThan(bed!.kind === "bunk" ? 1.3 : bed!.h);
  }
});
