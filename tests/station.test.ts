import { expect, it, vi } from "vitest";
import { Builder } from "../src/game/render/builder";
import { GAS_GAMES, openArcade, type ArcadeHost, type ArcadeId } from "../src/game/arcade";
import { guardScore, pourScore, Puddle, TIRES } from "../src/game/arcade/station";
import { createHero, HEROES } from "../src/game/actors/hero";
import { GOALS, medal } from "../src/game/rules/tokens";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any
const nothing = () => undefined;
/** Robots: jugar bien da medalla; quedarse quieto, no, y la partida acaba igual. */
const play = (id: ArcadeId, drive: (game: Loose) => void, limit = 260) => {
  let score: number | null = null;
  const host = { mobile: true, builder: new Builder(true), heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best: {}, keep: (_: string, value: number) => { score = value; return true; }, sfx: nothing, nature: nothing, bell: nothing, buzz: nothing, speak: nothing } as unknown as ArcadeHost;
  const game = openArcade(id, host) as unknown as Loose;
  game.resize(1.6);
  for (let t = 0; !game.over && t < limit; t += 1 / 60) { game.scene.updateMatrixWorld(); game.camera.updateMatrixWorld(); drive(game); game.update(1 / 60); game.hud(); }
  const out = { over: game.over as boolean, score, medal: score === null ? 0 : medal(id, score) };
  game.dispose();
  return out;
};
const skilled: Record<string, (g: Loose) => void> = {
  fuel: (g) => g.press(g.phase === "pour" && g.litres + g.flow * 0.03 < g.target),
  spill: (g) => {
    // Cerco cerrado de radio 3 alrededor del origen, empezando por la bajada.
    g.ringAt = g.rest > 0 ? 0 : (g.ringAt ?? 0) + 0.075;
    const a = Math.PI / 2 + g.ringAt;
    const [x, y] = [7 + Math.cos(a) * 4.4, 3 + Math.sin(a) * 4.4];
    g.x = Math.max(0, Math.min(14, x)); g.y = Math.max(0, y); g.input.held = g.rest <= 0; g.input.pressed = true;
  },
  unload: (g) => { if (!g.arriving && Math.random() < 0.03) g.choose(g.next.id); },
  wash: (g) => {
    const wide = 0.5 * g.camera.aspect;
    const spot = g.spots.find((s: Loose) => s.state === (g.tool === "soap" ? 0 : 1));
    if (!spot || g.leaving || Math.abs(g.car.position.x) > 0.01) { g.press(false); return; }
    const p = spot.at.clone().applyMatrix4(g.car.matrixWorld).project(g.camera);
    const [dx, dy] = [p.x * wide - g.cur.x, -p.y / 2 - g.cur.y];
    const far = Math.hypot(dx, dy) || 1;
    const step = Math.min(far, 0.02);
    g.input.at = { x: g.cur.x + dx / far * step, y: g.cur.y + dy / far * step };
    g.press(true);
  },
  tires: (g) => {
    const good = g.phase === "loose" ? Math.random() < 0.1 : g.phase === "swap" ? Math.abs(g.slide - 0.5) < 0.08 : g.phase === "tight" && Math.abs(g.needle - 0.52) < 0.06;
    if (good) g.tap();
  },
};

it("los cinco se acaban, y jugar bien da medalla", () => {
  for (const id of GAS_GAMES) {
    const run = play(id, skilled[id]);
    expect(run.over, id).toBe(true);
    expect(run.medal, `${id}: ${run.score}`).toBeGreaterThanOrEqual(1);
    expect(GOALS[id].token).toBe("tapa");
  }
});
it("sin tocar nada también terminan, sin medalla", () => {
  for (const id of GAS_GAMES) { const run = play(id, nothing); expect(run.over, id).toBe(true); expect(run.medal, `${id}: ${run.score}`).toBe(0); }
});
it("las notas premian la precisión", () => {
  expect([0, 1, 2, -5, 3].map(pourScore)).toEqual([20, 15, 9, 3, 0]);
  expect(guardScore(10)).toBeGreaterThan(guardScore(60));
  expect(TIRES.from).toBeLessThan(TIRES.to);
});
it("el charco cercado no crece; suelto llega al desagüe", () => {
  const shut = new Puddle();
  for (const [x, y] of shut.edge()) shut.sand(x, y);
  expect(shut.grow()).toBe(false);
  const free = new Puddle();
  let n = 0;
  while (!free.drained && n++ < 400) free.grow();
  expect(free.drained).toBe(true);
});
it("Chispita se gana y tiene su propio cuerpo", () => {
  expect(HEROES.find((h) => h.id === "chispita")!.unlock).toBeTruthy();
  expect(createHero(true, "chispita").root.children.length).toBeGreaterThan(0);
});
