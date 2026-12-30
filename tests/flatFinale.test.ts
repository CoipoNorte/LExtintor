import { expect, it } from "vitest";
import { curtain, FINALE, tilt } from "../src/game/arcade/flat/finale";

it("la cortina tapa del todo justo al cambiar de escena y luego se va", () => {
  expect(curtain(0)).toBe(0);
  expect(curtain(FINALE.close - 0.001)).toBeGreaterThan(0.99);
  expect(curtain(FINALE.close)).toBeGreaterThan(0.99);
  expect(curtain(FINALE.close + FINALE.open)).toBe(0);
  expect(curtain(20)).toBe(0);
});
it("la foto solo se descuelga si salió mal, sin saltos, y acaba derecha", () => {
  let last = 0;
  for (let t = 0; t < 8; t += 1 / 60) { expect(tilt(t, true)).toBe(0); const now = tilt(t, false); expect(Math.abs(now - last)).toBeLessThan(0.08); last = now; }
  expect(tilt(FINALE.slip + 0.6, false)).toBeGreaterThan(0.2);
  expect(last).toBe(0);
});
