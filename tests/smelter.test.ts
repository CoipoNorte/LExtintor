import { expect, it } from "vitest";
import { canDrop, CRANE, cranePoints, DRESS, dressPoints, dustRate, hookX, hotSpots, moldGoal, nextOutfit, POURING, pourPoints, POWDER, stepCrane, type Swing } from "../src/game/arcade/smelter";
import { medal } from "../src/game/rules/tokens";

const mean = (run: () => number, n = 40) => Array.from({ length: n }, run).reduce((a, b) => a + b) / n;

it("vestirse: en orden da medalla; a voleo, no", () => {
  const play = (pace: number, hit: number) => {
    let [left, points, done] = [DRESS.seconds as number, 0, 0];
    while (left > 0) {
      const count = nextOutfit(done).missing.length;
      let clean = true;
      for (let i = 0; i < count && left > 0;) { left -= pace; if (Math.random() < hit) i++; else { clean = false; left -= DRESS.wrong; } }
      if (left > 0) { points += dressPoints(count, clean); done++; left -= DRESS.pause; }
    }
    return points;
  };
  const [good, random] = [mean(() => play(0.8, 0.95)), mean(() => play(0.35, 0.2))];
  console.log(JSON.stringify({ dress: good, random }));
  expect(medal("dress", good)).toBeGreaterThanOrEqual(2);
  expect(medal("dress", random)).toBe(0);
});

it("colada: soltar en lo verde da medalla; soltar al azar, no", () => {
  const play = (error: number) => Array.from({ length: POURING.molds }, (_, n) => { const g = moldGoal(n); return pourPoints((g.from + g.to) / 2 + (Math.random() * 2 - 1) * error, g); }).reduce((a, b) => a + b, 0);
  const [good, random] = [mean(() => play(0.06)), mean(() => play(0.45))];
  console.log(JSON.stringify({ cast: good, random }));
  expect(medal("cast", good)).toBeGreaterThanOrEqual(2);
  expect(medal("cast", random)).toBe(0);
});

it("grúa: frenar a tiempo coloca cargas; machacar el botón parado, no", () => {
  const play = (brain: boolean) => {
    const s: Swing = { x: 0, v: 0, a: 0, w: 0 };
    let [goal, took, points, rest] = [2, 0, 0, 0];
    for (let t = 0; t < CRANE.seconds; t += 1 / 60) {
      const gap = goal - s.x;
      const want = brain && rest <= 0 ? (Math.abs(gap) < 0.06 ? 0 : Math.max(-1, Math.min(1, gap * 0.75))) : 0;
      stepCrane(s, want, 1 / 60);
      if ((rest -= 1 / 60) > 0) continue;
      took += 1 / 60;
      if (!canDrop(s, goal) || took < 0.5) continue;
      points += cranePoints(s, goal, took); took = 0; rest = 0.9;
      do goal = Math.random() * 7.6 - 3.8; while (Math.abs(goal - hookX(s)) < 2.2);
    }
    return points;
  };
  const [good, still] = [mean(() => play(true), 12), mean(() => play(false), 3)];
  console.log(JSON.stringify({ crane: good, still }));
  expect(medal("crane", good)).toBeGreaterThanOrEqual(2);
  expect(medal("crane", still)).toBe(0);
});

it("polvo: despacio cubre y deprisa destapa", () => {
  expect(dustRate(1.5)).toBeGreaterThan(0);
  expect(dustRate(POWDER.fast + 1)).toBeLessThan(0);
  for (let k = 0; k < 8; k++) expect(hotSpots(k).some(Boolean)).toBe(true);
});
