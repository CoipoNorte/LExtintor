import { expect, it, vi } from "vitest";
import { Builder } from "../src/game/builder";
import { openArcade, type ArcadeHost, type ArcadeId } from "../src/game/arcade";
import { TASTING, type Dish, type Taste } from "../src/game/arcade/tastingLines";

// Los personajes pintan alguna textura; aquí basta con un lienzo de mentira.
vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });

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

it("cada receta se prueba al acabar y el comentario depende de cómo quedó", () => {
  const cook = (id: ArcadeId, end: (g: Loose) => void) => {
    const host = { mobile: true, builder: new Builder(true), heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best: {}, keep: () => false, sfx: nothing, nature: nothing, bell: nothing, buzz: nothing, speak: nothing } as unknown as ArcadeHost;
    const game = openArcade(id, host) as unknown as Loose;
    end(game);
    const said = new Set<string>();
    for (let t = 0; t < 9; t += 1 / 30) { game.update(1 / 30); if (game.meal?.told && game.voice?.name === "Momo") said.add(game.voice.text); }
    const { meal, camera } = game;
    expect(meal.scene.bites, id).toBeGreaterThanOrEqual(3);
    expect(camera.position.x, "la cámara mira a quien come").toBeGreaterThan(70);
    game.dispose();
    return [meal.dish, meal.taste, [...said]] as [Dish, Taste, string[]];
  };
  const brew = (total: number) => (g: Loose) => { g.step = g.steps.length - 1; g.total = total; g.advance(); };
  const runs = [cook("coffee", brew(20)), cook("coffee", brew(96)), cook("matcha", brew(80)), cook("chop", (g) => { g.score = 40; g.end(); }), cook("stack", (g) => { g.layers = 8; g.end(); })];
  expect(runs.map(([dish, taste]) => `${dish} ${taste}`)).toEqual(["coffee 0", "coffee 3", "matcha 2", "soup 3", "sandwich 2"]);
  for (const [dish, taste, said] of runs) { expect(said, dish).toHaveLength(1); expect(TASTING[dish][taste]).toContain(said[0]); }
});
