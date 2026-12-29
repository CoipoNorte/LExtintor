import { describe, expect, it } from "vitest";
import { GAGS } from "../src/game/rules/gags";

describe("gags mudos", () => {
  it("nadie se teletransporta a la vista: los saltos solo ocurren a escondidas", () => {
    for (const gag of GAGS) for (let t = 1 / 30; t < gag.span; t += 1 / 30) {
      const [a, b] = [gag.act(t - 1 / 30), gag.act(t)];
      expect(b).toHaveLength(gag.cast.length);
      b.forEach((p, i) => { if (!p.hidden && !a[i].hidden) expect(Math.abs(p.s - a[i].s), `${gag.id} ${t.toFixed(2)}`).toBeLessThan(0.45); });
      expect(gag.move?.(t) ?? []).toHaveLength(gag.props?.length ?? 0);
    }
  });
  it("todos caben en la franja que se reserva, son mudos y breves", () => {
    for (const gag of GAGS) {
      expect(gag.span).toBeLessThan(13);
      for (let t = 0; t < gag.span; t += 0.1) for (const p of gag.act(t)) { expect(Math.abs(p.s)).toBeLessThanOrEqual(5.4); expect(p.sign ?? "").not.toMatch(/[a-záéíóú]/i); }
    }
  });
});
