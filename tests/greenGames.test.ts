import { expect, it } from "vitest";
import { FLAT, type FlatId } from "../src/game/arcade/flat";
import { medal } from "../src/game/rules/tokens";
import type { Flat, FlatInput } from "../src/game/arcade/flat/base";
import { Belt, BIN_X, Drops, Nets, STAGE_X } from "../src/game/arcade/flat/green";
import { Cup, Quarter, Royale, SHIFT, Squad } from "../src/game/arcade/flat/versus";
const seeded = (n: number) => () => { n = (n * 1664525 + 1013904223) % 4294967296; return n / 4294967296; };
const idle: FlatInput = { x: 0, y: 0, held: false, tap: false, px: 0, py: 0 };
const run = (g: Flat, play: (t: number, k: number) => Partial<FlatInput>, max = 170) => { for (let k = 0; k < 60 * max && !g.over; k++) g.step(1 / 60, { ...idle, ...play(k / 60, k) }); return g.score; };
const s1 = (v: number) => Math.max(-1, Math.min(1, v));
/** Manos que saben jugar: miran lo que hay en pantalla y responden. */
const PROS: Record<string, (seed: number) => Flat> = {
  belt: (s) => { const g = new Belt(seeded(s)); run(g, (_, k) => ({ x: s1((BIN_X[g.item.bin] - g.x) / 14), tap: g.dirty && k % 24 === 0 })); return g; },
  drops: (s) => { const g = new Drops(seeded(s)); run(g, (_, k) => { const l = g.lots.filter((o) => o.dirt.some((d, n) => d && o.x < STAGE_X[n] + 20)).sort((a, b) => b.x - a.x)[0]; if (!l) return {}; const n = l.dirt.findIndex((d, m) => d && l.x < STAGE_X[m] + 20); return { x: Math.sign(n - g.at), tap: n === g.at && Math.abs(l.x - STAGE_X[n]) < 26 && k % 4 === 0 }; }); return g; },
  nets: (s) => { const g = new Nets(seeded(s)); run(g, (_, k) => { if (g.state !== "swing" || k % 3) return {}; const dx = Math.sin(g.angle), dy = Math.cos(g.angle); const seen = g.things.map((o) => { const along = (o.x - 240) * dx + (o.y - 66) * dy, off = Math.abs((o.x - 240) * dy - (o.y - 66) * dx); return { o, along, off }; }).filter((q) => q.off < 13 && q.along > 0).sort((a, b) => a.along - b.along)[0]; return { tap: !!seen && !seen.o.v }; }); return g; },
  royale: (s) => { const g = new Royale(seeded(s)); run(g, (t) => { const m = g.me, r = g.ring, far = Math.hypot(m.x - r.x, m.y - r.y) > r.r - 70, foe = g.aim(m, 420); let dx = 0, dy = 0; if (far) { dx = r.x - m.x; dy = r.y - m.y; } else if (foe) { const d = Math.hypot(foe.x - m.x, foe.y - m.y), k = d > 140 ? 1 : -0.4, side = Math.sin(t * 2) > 0 ? 1 : -1; dx = (foe.x - m.x) * k - (foe.y - m.y) * side * 0.8; dy = (foe.y - m.y) * k + (foe.x - m.x) * side * 0.8; } const n = Math.hypot(dx, dy) || 1; return { x: dx / n, y: -dy / n, held: true }; }); return g; },
  cup: (s) => { const g = new Cup(seeded(s)); run(g, (_, k) => { const m = g.me, friends = g.units.filter((u) => u.side > 0 && u.kind === "drop" && u.hp > 0), front = Math.max(90, ...friends.map((u) => u.x)); const want = m.hp < 45 ? 60 : front - 12; const near = g.units.some((u) => u.side < 0 && u.hp > 0 && Math.abs(u.x - m.x - 70) < 80); return { x: s1((want - m.x) / 12), tap: near && k % 20 === 0 }; }); return g; },
  squad: (s) => { const g = new Squad(seeded(s)); let wait = 0; run(g, () => { if (--wait > 0) return { px: g.aim.x, py: g.aim.y }; const sp = g.sparks.sort((a, b) => b.t - a.t)[0], p = g.pops.find((o) => o.kind !== "friend" && !o.out && o.up > 0.6); if (sp) { wait = 22; return { px: sp.x, py: sp.y, tap: true }; } if (p) { wait = 26; const q = g.spot(p); return { px: q.x, py: q.y, tap: true }; } return {}; }); return g; },
  quarter: (s) => { const g = new Quarter(seeded(s)); run(g, () => ({ tap: g.phase === "run" && (g.v === 0 ? g.run > 0.16 : g.rpm > SHIFT.from + 0.05 && g.rpm < SHIFT.to) })); return g; },
};
it.each(Object.keys(PROS) as FlatId[])("%s: jugando bien se llega a la plata, y sin tocar nada no hay medalla", (id) => {
  const games = [1, 2, 3, 4, 5].map((n) => PROS[id](n));
  expect(games.every((g) => g.over && g.ending)).toBe(true);
  expect(games.filter((g) => medal(id, g.score) >= 2).length, `marcas ${games.map((g) => g.score)}`).toBeGreaterThanOrEqual(3);
  const still = FLAT[id].make(); run(still, () => ({})); expect(still.over).toBe(true); expect(medal(id, still.score)).toBe(0);
});
