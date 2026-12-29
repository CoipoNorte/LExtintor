import { expect, it, vi } from "vitest";
import * as THREE from "three";
import { Builder } from "../src/game/render/builder";
import { KITCHEN_GAMES, openArcade, type ArcadeHost, type ArcadeId } from "../src/game/arcade";
import { dishScore, tossScore } from "../src/game/arcade/bistro";
import { createHero, HEROES } from "../src/game/actors/hero";
import { GOALS, medal } from "../src/game/rules/tokens";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any
const nothing = () => undefined;
const play = (id: ArcadeId, drive: (game: Loose) => void, limit = 200) => {
  let score: number | null = null;
  const host = { mobile: true, builder: new Builder(true), heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best: {}, keep: (_: string, value: number) => { score = value; return true; }, sfx: nothing, nature: nothing, bell: nothing, buzz: nothing, speak: nothing } as unknown as ArcadeHost;
  const game = openArcade(id, host) as unknown as Loose;
  game.resize(1.6);
  let t = 0;
  for (; !game.over && t < limit; t += 1 / 60) { game.camera.updateMatrixWorld(); drive(game); game.update(1 / 60); game.hud(); }
  const out = { over: game.over as boolean, score, medal: score === null ? 0 : medal(id, score), t };
  game.dispose();
  return out;
};
const skilled: Record<string, (g: Loose) => void> = {
  pans: (g) => { const hob = g.hobs.find((h: Loose) => h.heat > 0.15 && !h.covered); if (hob && Math.random() < 0.06) g.choose(["s", "m", "l"][hob.size]); },
  rush: (g) => { const i = g.slots.findIndex((s: Loose) => s.rest <= 0 && s.done > 0.58); if (i >= 0 && Math.random() < 0.08) g.choose(String(i)); },
  hood: (g) => {
    const wide = 0.5 * g.camera.aspect;
    const i = g.grease.indexOf(Math.max(...g.grease));
    const p = (g.place(i) as THREE.Vector3).project(g.camera);
    const [dx, dy] = [p.x * wide - g.cur.x, -p.y / 2 - g.cur.y];
    const far = Math.hypot(dx, dy) || 1;
    const step = Math.min(far, 0.02);
    g.input.at = { x: g.cur.x + dx / far * step, y: g.cur.y + dy / far * step }; g.press(true);
  },
  pizza: (g) => { if (g.phase === "toss" ? g.air > g.span - 0.05 : g.phase === "bake" && g.bake01 > 0.62) g.tap(); },
  tray: (g) => { g.input.move.x = Math.max(-1, Math.min(1, -(g.tilt * 4 + g.spin * 1.5))); },
};

it("los cinco se acaban, y jugar bien da medalla", () => {
  for (const id of KITCHEN_GAMES) {
    const run = play(id, skilled[id]);
    expect(run.over, id).toBe(true);
    expect(run.medal, `${id}: ${run.score}`).toBeGreaterThanOrEqual(2);
    expect(GOALS[id].token).toBe("gorro");
  }
});
it("sin tocar nada también terminan, sin medalla", () => {
  for (const id of KITCHEN_GAMES) { const run = play(id, nothing); expect(run.over, id).toBe(true); expect(run.medal, `${id}: ${run.score}`).toBe(0); }
});
it("las notas premian el punto justo", () => {
  expect([0.3, 0.7, 0.9].map(dishScore)).toEqual([0, 3, 1]);
  expect([0, 0.15, -0.5].map(tossScore)).toEqual([4, 2, 0]);
});
it("Canela se gana y tiene su propio cuerpo", () => {
  expect(HEROES.find((h) => h.id === "canela")!.unlock).toBeTruthy();
  expect(createHero(true, "canela").root.children.length).toBeGreaterThan(0);
});
