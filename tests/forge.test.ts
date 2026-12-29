import { expect, it, vi } from "vitest";
import { Builder } from "../src/game/render/builder";
import { openArcade, type ArcadeHost } from "../src/game/arcade";
import { band, DESIGNS, FORGE, payFor, slotAt } from "../src/game/arcade/forge";
import { medal } from "../src/game/rules/tokens";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any

it("el color manda, el martillo llega a toda la pieza y cuidarla compensa", () => {
  expect([0.2, 0.7, 1].map(band)).toEqual(["cold", "good", "white"]);
  expect([-1, -0.5, 0, 0.5, 1].map(slotAt)).toEqual([0, 1, 2, 3, 4]);
  for (const d of DESIGNS) expect([d.bumps.length, d.shape.length]).toEqual([FORGE.slots, FORGE.slots]);
  expect(payFor(20, 100, 0)).toBe(20);
  expect(payFor(20, 50, 0)).toBe(5);
});

const run = (brain: ((g: Loose, t: number) => void) | null) => {
  let score = 0;
  const host = { mobile: true, builder: new Builder(true), heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best: {}, keep: (_: string, v: number) => { score = v; return false; }, sfx() {}, nature() {}, bell() {}, buzz() {}, speak() {} } as unknown as ArcadeHost;
  const g = openArcade("forge", host) as unknown as Loose;
  let t = 0;
  while (!g.over && t < 600) { brain?.(g, t); g.update(1 / 60); t += 1 / 60; }
  g.dispose();
  return { over: g.over as boolean, score, made: g.made as number, t: Math.round(t) };
};
/** Un golpe o decisión cada `pace` segundos. */
const smith = (pace: number) => { let next = 0; return (g: Loose, t: number) => {
  const slot = g.bumps.findIndex((n: number) => n > 0);
  g.input.move.x = slot < 0 ? 0 : slot / 2 - 1;
  if (t < next) return;
  next = t + pace;
  if (g.tempered) g.choose("give");
  else if (g.heat < 0.55) g.choose("fire");
  else if (g.place === "fire" && g.heat < 0.75) g.choose("fire");
  else if (g.ready) g.choose("tub");
  else g.choose("hammer");
}; };

it("quien mira el color saca medalla; quieto o a golpes en frío, no", () => {
  const [calm, quick, idle, brute] = [run(smith(0.8)), run(smith(0.4)), run(null), run((g, t) => { if (Math.floor(t * 4) !== Math.floor((t - 1 / 60) * 4)) g.choose(["hammer", "hammer", "tub", "give"][Math.floor(t * 4) % 4]); })];

  expect([calm.over, quick.over, idle.over, brute.over]).toEqual([true, true, true, true]);
  expect(medal("forge", calm.score)).toBeGreaterThan(0);
  expect(quick.score).toBeGreaterThan(calm.score);
  expect([medal("forge", idle.score), medal("forge", brute.score)]).toEqual([0, 0]);
});
