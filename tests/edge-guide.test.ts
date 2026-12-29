import { expect, it } from "vitest";
import { EDGE, inSight, onEdge } from "../src/game/engine/edgeGuide";

const phone = [390, 844] as const, wide = [1600, 900] as const, hud = [{ left: 0, top: 0, right: 200, bottom: 90 }];
it("se posa en cuanto el objetivo se ve, en cualquier pantalla", () => {
  for (const [w, h] of [phone, wide]) {
    expect(inSight({ x: w * 0.9, y: h * 0.8 }, w, h, hud, false)).toBe(true);
    expect(inSight({ x: w + 5, y: h / 2 }, w, h, hud, false)).toBe(false);
    expect(inSight({ x: 100, y: 50 }, w, h, hud, false)).toBe(false);
  }
});
it("en el filo no parpadea", () => {
  expect(inSight({ x: 15, y: 400 }, ...phone, [], false)).toBe(false);
  expect(inSight({ x: 15, y: 400 }, ...phone, [], true)).toBe(true);
});
it("fuera de pantalla queda en el borde, apunta bien y no pisa los paneles", () => {
  for (const [w, h] of [phone, wide]) for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12, p = onEdge({ x: w / 2, y: h / 2 }, { x: w / 2 + Math.cos(a) * 5000, y: h / 2 + Math.sin(a) * 5000 }, w, h, hud);
    expect(p.x).toBeGreaterThanOrEqual(EDGE - 0.01); expect(p.x).toBeLessThanOrEqual(w - EDGE + 0.01);
    expect(p.y).toBeGreaterThanOrEqual(EDGE - 0.01); expect(p.y).toBeLessThanOrEqual(h - EDGE + 0.01);
    expect(p.x < 200 && p.y < 90).toBe(false);
    expect(Math.cos(p.angle - a)).toBeCloseTo(1, 5);
  }
});
