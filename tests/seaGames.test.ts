import { expect, it, vi } from "vitest";
import { ARCADE_NAMES, openArcade, SEA_GAMES, type ArcadeHost } from "../src/game/arcade";
import { Builder } from "../src/game/render/builder";
import { medal } from "../src/game/rules/tokens";
import { findSuit } from "../src/game/actors/wardrobe";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any
const nothing = () => undefined;
type Sea = keyof typeof SEA_GAMES;
const play = (id: Sea, drive: (g: Loose) => void) => {
  let score: number | null = null;
  const host = { mobile: true, builder: new Builder(true), heroId: "fox", heroKind: "fox", heroName: "Momo", pal: null, best: {}, keep: (_: string, value: number) => { score = value; return true; }, sfx: nothing, nature: nothing, bell: nothing, buzz: nothing, speak: nothing } as unknown as ArcadeHost;
  const g = openArcade(id, host) as unknown as Loose;
  let t = 0;
  while (!g.over && t < 400) { drive(g); g.update(1 / 60); t += 1 / 60; }
  const over = g.over as boolean; g.dispose();
  return { over, t, score, medal: score === null ? 0 : medal(id, score) };
};
const steer = (d: number) => (Math.abs(d) < 0.15 ? 0 : Math.max(-1, Math.min(1, d)));
/** Quien juega con cuidado, sin reflejos de máquina. */
const PRO: Record<Sea, (g: Loose) => void> = {
  dive: (g) => {
    const goal = g.things.filter((s: Loose) => !s.done && s.kind !== "medusa" && s.at > g.at + 0.2).sort((a: Loose, b: Loose) => a.at - b.at)[0];
    g.input.move.x = goal ? steer(goal.x - g.x) : 0; g.input.move.y = goal ? steer(goal.y - g.y) : 0;
    g.input.pressed = !!g.target && Math.random() < 0.08;
  },
  kayak: (g) => {
    const wave = g.swells.filter((s: Loose) => !s.hit && g.gap(s, g.x, g.at) < 7).sort((a: Loose, b: Loose) => a.d - b.d)[0], gate = g.gates.find((s: Loose) => !s.done);
    const rock = g.rocks.find((r: Loose) => r.at > g.at && r.at < g.at + 7 && Math.abs(r.x - g.x) < 1.9);
    g.input.held = !g.winded && g.breath > (g.input.held ? 0.08 : 0.6);
    g.input.move.x = wave ? wave.angle / 0.8 : rock ? Math.sign(g.x - rock.x) : gate ? steer((gate.x - g.x) * 0.7) : 0;
  },
  olympic: (g) => {
    if (!g.go) return;
    const wall = g.started && !g.turned && 50 - g.at < 2.2;
    if (!g.started || wall) { if (Math.random() < 0.15) g.choose("left"); return; }
    // Diez veces por segundo mira la marca; a veces se adelanta.
    if (g.since > g.gap - 0.12 && Math.random() < 0.25 || Math.random() < 0.003) g.choose(g.last === "left" ? "right" : "left");
  },
  crossing: (g) => {
    const log = g.trunks.filter((t: Loose) => !t.hit && t.at > g.at - 0.6 && t.at < g.at + 7).sort((a: Loose, b: Loose) => a.at - b.at)[0];
    const near = log && Math.abs(log.x - g.x) < 2, way = near ? (log.x > 2 ? -1 : log.x < -2 ? 1 : Math.sign(g.x - log.x) || 1) : 0;
    g.input.move.x = near ? way : steer((g.fish.x - g.x) * 0.5);
    g.input.pressed = Math.random() < 6 / 60;
  },
};
it.each(Object.keys(SEA_GAMES) as Sea[])("%s: jugando bien se llega a la plata, y sin tocar nada no hay medalla", (id) => {
  const runs = Array.from({ length: 5 }, () => play(id, PRO[id])), idle = Array.from({ length: 5 }, () => play(id, nothing));
  const report = JSON.stringify({ id, runs, idle });
  expect([...runs, ...idle].every((r) => r.over), report).toBe(true);
  expect(runs.filter((r) => r.medal >= 2).length, report).toBeGreaterThanOrEqual(4);
  expect(Math.max(...idle.map((r) => r.medal)), report).toBe(0);
  expect(findSuit(SEA_GAMES[id])?.rack).toBe("mar");
  expect(ARCADE_NAMES[id]).toBeTruthy();
}, 120_000);
it("en la piscina, repetir brazo o aporrear los botones no lleva a ninguna parte", () => {
  const mash = play("olympic", (g) => { if (g.go) g.choose("left"); });
  const hurry = play("olympic", (g) => { if (g.go) g.choose(g.last === "left" ? "right" : "left"); });
  expect(mash.medal, JSON.stringify(mash)).toBe(0);
  expect(hurry.medal, JSON.stringify(hurry)).toBeLessThan(2);
}, 60_000);
it("contra el salmón, quedarse detrás de los troncos cuesta más que esquivarlos", () => {
  const blind = Array.from({ length: 4 }, () => play("crossing", (g) => { g.input.pressed = Math.random() < 6 / 60; }));
  const sharp = Array.from({ length: 4 }, () => play("crossing", PRO.crossing));
  const mean = (list: typeof blind) => list.reduce((sum, r) => sum + r.t, 0) / list.length;
  expect(mean(sharp), JSON.stringify({ blind, sharp })).toBeLessThan(mean(blind));
}, 60_000);
