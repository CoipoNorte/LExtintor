import { expect, it } from "vitest";
import { type Flat, type FlatInput } from "../src/game/arcade/flat/base";
import { FLAT, MOVIES } from "../src/game/arcade/flat";
import { Braid, Brawl, Chase, Dune, Saber } from "../src/game/arcade/flat/movies";
import { medal } from "../src/game/rules/tokens";
import { findSuit } from "../src/game/actors/wardrobe";

const seeded = (n: number) => () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };
const idle: FlatInput = { x: 0, y: 0, held: false, tap: false, px: 0, py: 0 };
const run = (game: Flat, play: (t: number) => Partial<FlatInput>) => { for (let k = 0; k < 60 * 140 && !game.over; k++) game.step(1 / 60, { ...idle, ...play(k / 60) }); return game.score; };
const beat = (t: number, every: number) => Math.round(t * 60) % every === 0;
/** Manos que saben jugar: miran lo que hay en pantalla y responden. */
const PROS: Record<keyof typeof MOVIES, (seed: number) => number> = {
  brawl: (s) => { const g = new Brawl(seeded(s)); return run(g, (t) => { const gap = g.foe.x - g.me.x, near = Math.abs(gap) < 58; if (g.wave && Math.abs(g.wave.x - g.me.x) < 70) return { y: 1 }; if (g.wind > 0 && near) return { y: -1 }; return { x: near ? 0 : Math.sign(gap), tap: near && beat(t, 21) }; }); },
  dune: (s) => { const g = new Dune(seeded(s)); return run(g, () => { const o = g.things.filter((p) => p.x > 150 && p.x < 330).sort((a, b) => a.x - b.x)[0]; if (!o) return {}; const want = o.kind === "spice" ? o.y : o.y > 215 ? o.y - 62 : o.y + 62; return { y: Math.max(-1, Math.min(1, (g.y - want) / 18)), tap: o.kind === "rock" && o.x < 230 }; }); },
  saber: (s) => { const g = new Saber(seeded(s)); return run(g, (t) => ({ y: g.high - 1, tap: g.state === "open" && beat(t, 12) })); },
  chase: (s) => { const g = new Chase(seeded(s)); return run(g, () => { const o = g.cars.filter((c) => c.x > 60 && c.x < 260 && Math.abs(c.y - g.y) < 30).sort((a, b) => a.x - b.x)[0]; const y = o ? (g.y > 200 && o.y >= g.y - 2 || g.y > 246 ? 1 : g.y < 152 ? -1 : o.y >= g.y ? 1 : -1) : g.gap < 120 ? Math.sign(g.y - g.van.y) : 0; return { x: 1, y, tap: !!o }; }); },
  braid: (s) => { const g = new Braid(seeded(s)); return run(g, () => { const o = g.things.filter((p) => p.up > g.high - 1 && p.up < g.high + 9 && Math.abs(p.x - g.x) < 0.55).sort((a, b) => a.up - b.up)[0]; return { x: o ? (g.x > 0.6 ? -1 : g.x < -0.6 ? 1 : o.x > g.x ? -1 : 1) : 0, held: g.warn <= 0 && g.gust <= 0 }; }); },
};
it.each(Object.keys(MOVIES) as Array<keyof typeof MOVIES>)("%s: jugando bien se llega a la plata, y sin tocar nada no hay medalla", (id) => {
  const scores = [1, 2, 3, 4, 5].map((s) => PROS[id](s));
  expect(scores.filter((n) => medal(id, n) >= 2).length, `marcas ${scores}`).toBeGreaterThanOrEqual(3);
  expect(medal(id, run(FLAT[id].make(), () => ({})))).toBe(0);
  expect(findSuit(MOVIES[id])?.rack).toBe("cine");
});
it("un toque salta el rótulo, pero no el instante en que aparece", () => {
  const g = new Saber(seeded(1)); g.step(0.1, { ...idle, tap: true }); expect(g.intro).toBeGreaterThan(1);
  for (let k = 0; k < 30; k++) g.step(1 / 60, idle); g.step(1 / 60, { ...idle, tap: true }); expect(g.intro).toBe(0);
});
