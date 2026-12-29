import { expect, it } from "vitest";
import { FOLK_SCORES } from "../src/game/audio/folkMusic";
import type { Band } from "../src/game/audio/zoneMusic";

it("los temas dan la vuelta entera sin notas rotas ni saturar", () => {
  for (const [id, score] of Object.entries(FOLK_SCORES)) for (let step = 0; step < score.loop!; step++) {
    let voices = 0;
    const band: Band = { intensity: 0, calm: false, hit: () => undefined, tone: (_t, f, _a, s) => { voices++; expect(f > 30 && f < 5000 && s.hold >= 0 && s.release > 0, `${id} ${step}`).toBe(true); } };
    score.play(band, step, 0);
    expect(voices, `${id} ${step}`).toBeLessThan(22);
  }
});
