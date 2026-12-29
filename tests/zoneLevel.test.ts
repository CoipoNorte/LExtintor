import { expect, it } from "vitest";
import { estates } from "../src/game/rules/estate";
import { FIRST_WAVE, gamePace, levelOf, trustRow, waveSizes, ZONE_LEVELS, zoneEase, zoneLevel } from "../src/game/rules/zoneLevel";

it("cada zona empieza suave y se complica al ayudar, sin saltos ni retrocesos", () => {
  for (let i = 1; i < ZONE_LEVELS.length; i++) {
    const a = ZONE_LEVELS[i - 1], b = ZONE_LEVELS[i];
    expect(b.from).toBeGreaterThan(a.from); expect(b.fires).toBeGreaterThanOrEqual(a.fires); expect(b.tempo).toBeGreaterThan(a.tempo); expect(b.sizes).toBeGreaterThanOrEqual(a.sizes);
    expect([levelOf(b.from - 1), levelOf(b.from)]).toEqual([i - 1, i]);
  }
  const waves = [10, 20, 30, 40];
  estates.rig({ zone: "cocina", deeds: 0 }); expect(waveSizes("cocina", waves)).toEqual([FIRST_WAVE, 10]);
  estates.rig({ zone: "cocina", deeds: 7 }); estates.note({ kind: "care", zone: "cocina" });
  expect(zoneLevel("cocina")).toBe(1); expect(waveSizes("cocina", waves)).toEqual([10, 20]); expect(zoneLevel("forest")).toBe(0);
  estates.rig({ zone: "cocina", deeds: 500 }); expect(waveSizes("cocina", waves)).toEqual(waves); expect(trustRow("cocina").have).toBe(trustRow("cocina").need);
  expect(zoneEase(null).fires).toBe(0);
});
it("los minijuegos de reflejos van al paso de la zona; los de música o calma, no", () => {
  const at = (deeds: number, game = "rush") => { estates.rig({ zone: "cocina", deeds }); return gamePace(game, "cocina"); };
  const paces = ZONE_LEVELS.map((l) => at(l.from));
  expect(paces).toEqual([...paces].sort((a, b) => a - b)); expect(paces[0]).toBeGreaterThan(0.8); expect(paces.at(-1)).toBeLessThan(1.15); expect(paces[2]).toBe(1);
  for (const id of ["piano", "metro", "frenzy", "stars"]) expect(at(500, id)).toBe(1);
  expect(gamePace("rush", null)).toBe(1);
});
