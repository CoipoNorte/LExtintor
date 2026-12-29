import { expect, it } from "vitest";
import { FOLK_SCORES, NOOKS, nookAt } from "../src/game/audio/folkMusic";
import { LANDMARKS, MEADOW_MARKS } from "../src/game/world/campLands";
import { siteOf } from "../src/game/sites";
import type { ScenarioId } from "../src/game/world/scenarios";
import type { Band } from "../src/game/audio/zoneMusic";

const places = (zone: string) => zone === "forest" ? [...LANDMARKS, ...MEADOW_MARKS] : siteOf(zone as ScenarioId)!.out!.marks;
it("cada rincón existe en su mapa y no se queda pegado al salir", () => {
  for (const [zone, list] of Object.entries(NOOKS)) for (const [name, radius, theme] of list) {
    const spot = places(zone).find((p) => p.name === name)!;
    expect(spot, `${zone}: ${name}`).toBeTruthy();
    expect(nookAt(zone, places(zone), spot, null)).toBe(theme);
    expect(nookAt(zone, [spot], { x: spot.x + radius + 2, z: spot.z }, null)).toBeNull();
    expect(nookAt(zone, [spot], { x: spot.x + radius + 2, z: spot.z }, theme)).toBe(theme);
    expect(nookAt(zone, [spot], { x: spot.x + radius + 5, z: spot.z }, theme)).toBeNull();
  }
});
it("los temas dan la vuelta entera sin notas rotas ni saturar", () => {
  for (const [id, score] of Object.entries(FOLK_SCORES)) for (let step = 0; step < score.loop!; step++) {
    let voices = 0;
    const band: Band = { intensity: 0, calm: false, hit: () => undefined, tone: (_t, f, _a, s) => { voices++; expect(f > 30 && f < 5000 && s.hold >= 0 && s.release > 0, `${id} ${step}`).toBe(true); } };
    score.play(band, step, 0);
    expect(voices, `${id} ${step}`).toBeLessThan(22);
  }
});
