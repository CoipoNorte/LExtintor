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
    // Elige con toda la calma, mucho antes del golpe.
    if (chance(0.02)) g.choose(["left", "right", "down", "up"][Math.floor(t) % 4]);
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

it("Felipito: quieto cae pronto; esquivando se limpia el primer sector", () => {
  const idle = play("falcon", () => undefined, 200);
  expect(idle.over).toBe(true);
  expect(idle.score).toBeLessThan(200);
  let best = 1;
  play("falcon", (g) => {
    best = Math.max(best, g.sector);
    if (best > 1) { g.over = true; return; }
    g.hearts = Math.max(g.hearts, 3);
    const near = [...g.theirs, ...g.enemies].filter((s: Loose) => Math.hypot(s.x - g.x, s.z - g.z) < 2.2);
    const goal = g.boss?.x ?? g.gifts[0]?.x ?? g.enemies[0]?.x ?? 0;
    g.input.move.x = near.length ? Math.sign(g.x - near[0].x) || 1 : clamp(goal - g.x, 1);
    if (near.length > 2) g.choose("roll");
    if (near.length > 5) g.choose("cry");
  }, 200);
  expect(best).toBe(2);
});

it("guerra de agua: quieto acaba empapado; apuntando y con globos se sube de nivel", () => {
  const idle = play("water", () => undefined, 240);
  expect(idle.over).toBe(true);
  expect(idle.score).toBeLessThan(40);
  let level = 0;
  play("water", (g) => {
    level = Math.max(level, g.level);
    if (level >= 4) { g.over = true; return; }
    g.wet = Math.min(g.wet, 60);
    const kid = g.kids.find((k: Loose) => !k.out);
    if (!kid) return;
    const want = Math.atan2(-(kid.x - g.eye.x), -(kid.z - g.eye.z));
    g.yaw += clamp(Math.atan2(Math.sin(want - g.yaw), Math.cos(want - g.yaw)), 0.05);
    g.pitch = -0.12;
    if (Math.hypot(kid.x - g.pos.x, kid.z - g.pos.z) > 6) g.input.move.y = 1; else g.input.move.y = 0;
    if (chance(0.01)) g.choose("balloon");
    if (chance(0.005)) g.choose("jump");
  }, 240);
  expect(level).toBe(4);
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
