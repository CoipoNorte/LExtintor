import { expect, it, vi } from "vitest";
import { Builder } from "../src/game/render/builder";
import { openArcade, type ArcadeHost } from "../src/game/arcade";
import { driftBoost, itemFor, nearest, TRACK } from "../src/game/arcade/kart";
import { medal } from "../src/game/rules/tokens";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any

const race = (drive: (g: Loose) => void) => {
  let score = 0;
  const host = { mobile: true, builder: new Builder(true), heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best: {}, keep: (_: string, v: number) => { score = v; return false; }, sfx() {}, nature() {}, bell() {}, buzz() {}, speak() {} } as unknown as ArcadeHost;
  const g = openArcade("kart", host) as unknown as Loose;
  let t = 0;
  while (!g.over && t < 200) { drive(g); g.update(1 / 60); t += 1 / 60; }
  const out = { over: g.over as boolean, t, score, lap: g.me.lap as number, place: g.me.place as number };
  g.dispose();
  return out;
};

it("el circuito es una vuelta cerrada que no se pisa a sí misma", () => {
  expect(TRACK.length).toBeGreaterThan(250);
  TRACK.forEach((p, i) => TRACK.forEach((q, j) => {
    const apart = Math.min(Math.abs(i - j), TRACK.length - Math.abs(i - j));
    if (apart > 40) expect(Math.hypot(p.x - q.x, p.z - q.z)).toBeGreaterThan(14);
  }));
  expect(nearest(TRACK[50].x, TRACK[50].z, 45)).toBe(50);
});

it("derrapar más da más turbo y quien va detrás recibe mejores objetos", () => {
  expect([0.2, 0.8, 2].map(driftBoost)).toEqual([0, 0.6, 1.15]);
  expect(itemFor(6, 0.5)).toBe("boost");
  expect(itemFor(1, 0.9)).toBe("oil");
});

it("quien conduce acaba con medalla; sin tocar nada, no", () => {
  const good = race((g) => {
    const { me } = g;
    const ahead = TRACK[(me.idx + 10) % TRACK.length];
    const want = Math.atan2(ahead.x - me.x, ahead.z - me.z) - me.angle;
    const turn = -Math.atan2(Math.sin(want), Math.cos(want));
    g.input.move.x = Math.max(-1, Math.min(1, turn * 2.5));
    if (!me.driftDir && Math.abs(turn) > 0.42) g.choose("drift");
    if (me.item) g.choose("item");
  });
  const idle = race(() => undefined);
  expect(good.over && idle.over).toBe(true);
  expect(medal("kart", good.score)).toBeGreaterThan(0);
  expect(medal("kart", idle.score)).toBe(0);
}, 60000);
