import { expect, it, vi } from "vitest";
import { Builder } from "../src/game/render/builder";
import { openArcade, type ArcadeHost } from "../src/game/arcade";
import { cellAt, chain, COLS, MAZE, open, route, ROWS } from "../src/game/arcade/maze";
import { medal } from "../src/game/rules/tokens";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any
const STEP = [[0, -1], [1, 0], [0, 1], [-1, 0]];

it("el laberinto cierra bien y se llega a todos los datos", () => {
  expect(new Set(MAZE.map((row) => row.length))).toEqual(new Set([COLS]));
  const seen = new Set(["9,11"]);
  const queue = [[9, 11]];
  for (let q = queue.pop(); q; q = queue.pop()) for (const [dc, dr] of STEP) { const c = (q[0] + dc + COLS) % COLS, r = q[1] + dr, k = `${c},${r}`; if (open(c, r) && !seen.has(k)) { seen.add(k); queue.push([c, r]); } }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (".o".includes(cellAt(c, r))) expect(seen.has(`${c},${r}`), `${c},${r}`).toBe(true);
});

it("los virus salen de su guarida, no dan media vuelta y no vuelven a entrar", () => {
  expect(route(9, 9, 0, { c: 9, r: 5 })).toBe(0);
  expect(route(9, 7, 3, { c: 9, r: 13 })).not.toBe(2);
  expect(route(4, 3, 1, { c: 1, r: 3 })).not.toBe(3);
  expect([0, 1, 2, 3, 9].map(chain)).toEqual([10, 20, 40, 80, 80]);
});

const run = (brain: ((g: Loose) => void) | null) => {
  let score = 0;
  const host = { mobile: true, builder: new Builder(true), heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best: {}, keep: (_: string, v: number) => { score = v; return false; }, sfx() {}, nature() {}, bell() {}, buzz() {}, speak() {} } as unknown as ArcadeHost;
  const g = openArcade("maze", host) as unknown as Loose;
  let t = 0;
  while (!g.over && t < 400) { brain?.(g); g.update(1 / 60); t += 1 / 60; }
  g.dispose();
  return { over: g.over as boolean, score, level: g.level as number, t: Math.round(t) };
};

it("huyendo y recogiendo se saca medalla; quieto, no", () => {
  // Busca el dato más cercano sin pasar cerca de un virus.
  const bot = run((g) => {
    const { me } = g;
    const risky = (c: number, r: number) => g.foes.some((f: Loose) => f.home <= 0 && f.out <= 0 && !f.scared && Math.abs(f.c - c) + Math.abs(f.r - r) < 3);
    const from = me.moving ? [me.c + STEP[me.dir][0], me.r + STEP[me.dir][1]] : [me.c, me.r];
    const seen = new Set([from.join()]);
    let queue = STEP.map(([dc, dr], d) => ({ c: (from[0] + dc + COLS) % COLS, r: from[1] + dr, d })).filter((q) => open(q.c, q.r));
    let any = queue[0]?.d ?? 0;
    for (const q of queue) if (!risky(q.c, q.r)) any = q.d;
    while (queue.length) {
      const next: typeof queue = [];
      for (const q of queue) {
        const k = `${q.c},${q.r}`;
        if (seen.has(k) || risky(q.c, q.r)) continue;
        seen.add(k);
        if (g.loot.has(k)) { any = q.d; next.length = 0; queue = []; break; }
        for (const [dc, dr] of STEP) { const c = (q.c + dc + COLS) % COLS, r = q.r + dr; if (open(c, r)) next.push({ c, r, d: q.d }); }
      }
      queue = queue.length ? next : [];
    }
    g.input.move.x = [0, 1, 0, -1][any]; g.input.move.y = [1, 0, -1, 0][any];
  });
  const idle = run(null);
  expect(idle.over).toBe(true);
  expect(medal("maze", bot.score || 999)).toBeGreaterThan(0);
  expect(medal("maze", idle.score)).toBe(0);
}, 60000);
