import { expect, it, vi } from "vitest";
import { Builder } from "../src/game/render/builder";
import { DATA_GAMES, openArcade, type ArcadeHost, type ArcadeId } from "../src/game/arcade";
import { AIR, around, flowing, follow, makeDucts, makeWires, turned } from "../src/game/arcade/netroom";
import { createHero, HEROES } from "../src/game/actors/hero";
import { PROOFS, ProofBook } from "../src/game/rules/proofs";
import { GOALS, medal } from "../src/game/rules/tokens";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any
const play = (id: ArcadeId, drive: (g: Loose, t: number) => void) => {
  let score = 0;
  const host = { mobile: true, builder: new Builder(true), heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best: {}, keep: (_: string, v: number) => { score = v; return true; }, sfx() {}, nature() {}, bell() {}, buzz() {}, speak() {} } as unknown as ArcadeHost;
  const g = openArcade(id, host) as unknown as Loose;
  g.resize(1.6);
  let t = 0;
  for (; !g.over && t < 200; t += 1 / 60) { g.camera.updateMatrixWorld(); drive(g, t); g.update(1 / 60); g.hud(); }
  const over = g.over as boolean;
  g.dispose();
  return { over, score, medal: medal(id, score) };
};
/** Una decisión cada `pace` segundos, como quien mira y luego toca. */
const every = (pace: number, act: (g: Loose) => void) => { let next = 1; return (g: Loose, t: number) => { if (t < next) return; next = t + pace; act(g); }; };
const skilled = (k: number): Record<string, (g: Loose, t: number) => void> => ({
  wires: every(0.22 * k, (g) => {
    if (g.active !== null) { const s = g.solution[g.active], p = g.paths[g.active]; g.pull(s[s.indexOf(p[p.length - 1]) + 1]); return; }
    const color = g.solution.findIndex((_: unknown, i: number) => !g.joined(i));
    if (color >= 0 && g.rest <= 0) g.grab(g.solution[color][0]);
  }),
  breakers: every(3.2 * k, (g) => g.cutAt(g.answer)),
  air: every(0.55 * k, (g) => { const cell = g.masks.findIndex((m: number, i: number) => m !== g.ducts.goal[i]); if (cell >= 0) g.turn(cell); }),
  thermal: (g) => {
    const hot = g.units.filter((u: Loose) => u.rate && u.heat > 0.3 + 0.12 * k).sort((a: Loose, b: Loose) => b.heat - a.heat)[0];
    if (!hot) return;
    const far = Math.hypot(hot.yaw - g.yaw, hot.pitch - g.pitch), step = Math.min(1, 1.1 / k / 60 / Math.max(far, 0.001));
    g.yaw += (hot.yaw - g.yaw) * step; g.pitch += (hot.pitch - g.pitch) * step;
    if (far < 0.06) g.tap();
  },
});

it("los paneles de cables y los conductos siempre tienen solución", () => {
  for (let k = 0; k < 40; k++) {
    const wires = makeWires(6, 6);
    expect(new Set(wires.flat()).size).toBe(36);
    for (const path of wires) for (let i = 1; i < path.length; i++) expect(around(path[i], 6)).toContain(path[i - 1]);
    const { goal, source, racks } = makeDucts(1 + k % 4);
    const wet = flowing(goal, source);
    for (const r of racks) { const cell = r * AIR.cols + AIR.cols - 1; expect(wet.has(cell) && !!(goal[cell] & 2)).toBe(true); }
  }
  expect([1, 2, 4, 8].map(turned)).toEqual([2, 4, 8, 1]);
  expect(follow(0, [{ col: 0, y: 0.2 }, { col: 1, y: 0.6 }, { col: 0, y: 0.8 }])).toBe(2);
});
it("los cuatro se acaban: con maña hay medalla y sin tocar nada, no", () => {
  const table: Record<string, number[]> = {};
  for (const id of DATA_GAMES) {
    const [good, slow, idle] = [play(id, skilled(1)[id]), play(id, skilled(1.8)[id]), play(id, () => {})];
    table[id] = [good.score, slow.score, idle.score];
    expect([good.over, slow.over, idle.over], id).toEqual([true, true, true]);
    expect(good.medal, `${id}: ${good.score}`).toBeGreaterThanOrEqual(2);
    expect(slow.medal, `${id}: ${slow.score}`).toBeGreaterThan(0);
    expect(idle.medal, id).toBe(0);
    expect(GOALS[id].token).toBe("chip");
  }
  process.stdout.write(`${JSON.stringify(table)}\n`);
});
it("cruzar un cable lo corta, y pasar por una clavija ajena no se puede", () => {
  const g = openArcade("wires", { mobile: true, builder: new Builder(true), heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best: {}, keep: () => false, sfx() {}, nature() {}, bell() {}, buzz() {}, speak() {} } as unknown as ArcadeHost) as unknown as Loose;
  g.size = 5; g.solution = [[0, 1, 2], [10, 5, 6, 7], [20, 21]]; g.paths = [[], [], []]; g.active = null;
  g.grab(10); g.pull(5); g.pull(6); g.pull(7);
  expect(g.joined(1)).toBe(true);
  g.grab(0); g.pull(1); g.pull(6);
  expect([g.paths[1], g.joined(1)]).toEqual([[10, 5], false]);
  expect(g.pull(7)).toBe(false);
  g.dispose();
});
it("las cinco pruebas se guardan y solo entonces se pueden entregar", () => {
  const box = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => box.set(k, v) });
  const book = ProofBook.load();
  book.tell(1);
  expect(book.stage).toBe(0);
  for (const { id } of PROOFS) book.add(id);
  book.tell(1);
  expect([ProofBook.load().full, ProofBook.load().stage]).toEqual([true, 1]);
  box.set("raton-bombero:proofs:v1", "{mal");
  expect(ProofBook.load().found.size).toBe(0);
  vi.unstubAllGlobals();
});
it("Tronco se gana y tiene su propio cuerpo", () => {
  vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
  expect(HEROES.find((h) => h.id === "tronco")!.unlock).toBeTruthy();
  expect(createHero(true, "tronco").root.children.length).toBeGreaterThan(0);
});
