import { expect, it } from "vitest";
import { Builder } from "../src/game/builder";
import { openArcade, type ArcadeHost, type ArcadeId } from "../src/game/arcade";

/** Partidas jugadas por un robot: ninguna se atasca y ganar depende de jugar bien. */
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any
const nothing = () => undefined;
const play = (id: ArcadeId, drive: (game: Loose, t: number) => void, limit: number) => {
  const scores: Record<string, number> = {};
  const host = { mobile: true, builder: new Builder(true), heroId: "fox", heroKind: "fox", heroName: "Momo", pal: null, best: {}, keep: (key: string, value: number) => { scores[key] = value; return true; }, sfx: nothing, nature: nothing, bell: nothing, buzz: nothing, speak: nothing } as unknown as ArcadeHost;
  const game = openArcade(id, host) as unknown as Loose;
  let t = 0;
  while (!game.over && t < limit) { drive(game, t); game.update(1 / 60); t += 1 / 60; }
  const out = { over: game.over as boolean, t: Math.round(t), score: scores[id] ?? 0, games: game.games, points: game.points };
  game.dispose();
  return out;
};
const clamp = (v: number, a: number) => Math.max(-a, Math.min(a, v));
const chance = (n: number) => Math.random() < n;

it("tenis: un partido acaba, y quien corre y apunta gana más que quien se queda quieto", () => {
  const good = play("tennis", (g, t) => {
    const dx = g.spot.visible ? g.spot.position.x - g.me.x : 0;
    g.input.move.x = Math.abs(dx) > 0.2 ? Math.sign(dx) : 0;
    g.input.at = { x: Math.floor(t * 0.7) % 2 ? -0.7 : 0.7, y: 0 };
    if (!g.ball && chance(0.03)) g.input.pressed = true;
  }, 600);
  const idle = play("tennis", () => undefined, 600);
  expect(good.over && idle.over).toBe(true);
  expect(idle.games.them).toBe(2);
  expect(good.score).toBeGreaterThan(idle.score);
});

it("ping-pong: una partida acaba, y seguir la pelota da más que mirarla", () => {
  const follow = (skill: number) => (g: Loose) => {
    if (g.mark.visible) { g.input.drag.x = clamp((g.mark.position.x - g.at.x) / 7.5, 0.022 * skill); g.input.drag.y = clamp((g.at.y - g.mark.position.y) / 6, 0.022 * skill); }
    if (!g.ball && chance(0.03)) g.input.pressed = true;
  };
  const good = play("pingpong", follow(1), 600);
  const idle = play("pingpong", () => undefined, 600);
  expect(good.over && idle.over).toBe(true);
  expect(idle.points.him).toBeGreaterThan(idle.points.me);
  expect(good.score).toBeGreaterThan(idle.score);
});

it("Felipito: quieto dura poco; con gritos y volteretas se pasa hasta el muro", () => {
  const idle = play("falcon", () => undefined, 200);
  expect(idle.over).toBe(true);
  expect(idle.score).toBeLessThan(400);
  let walls = 0;
  play("falcon", (g) => {
    g.hearts = 3; g.metres = Math.max(g.metres, 500);
    const wall = g.flyers.filter((f: Loose) => f.kind === "cone" && f.z < 0 && f.z > -7).length > 15;
    if (wall && g.roll <= 0 && g.rollRest <= 0 && g.flyers.some((f: Loose) => f.z > -4 && f.z < 0)) { g.choose("roll"); walls++; }
  }, 60);
  expect(walls).toBeGreaterThan(0);
});

it("café y matcha: tocando sin mirar se llega al final con su nota", () => {
  for (const id of ["coffee", "matcha"] as const) {
    const run = play(id, (g, t) => { g.input.held = Math.floor(t) % 3 !== 0; if (chance(0.03)) g.input.pressed = true; if (Math.floor(t * 6) % 2) g.input.move.x = 1; else g.input.move.x = -1; }, 180);
    expect(run.over, id).toBe(true);
    expect(run.score, id).toBeLessThanOrEqual(100);
  }
});
