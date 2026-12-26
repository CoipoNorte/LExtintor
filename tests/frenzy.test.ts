import { expect, it, vi } from "vitest";
import { Builder } from "../src/game/builder";
import { openArcade, type ArcadeHost } from "../src/game/arcade";
import { orderScore, ready, useStation, type Held, type Order, type Station } from "../src/game/arcade/frenzy";
import { medal } from "../src/game/tokens";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any
const st = (kind: Station["kind"], item: Held | null = null, food?: Station["food"]): Station => ({ kind, food, item, done: 0, fire: 0 });
const food = (f: "lettuce" | "tomato" | "meat" | "bread", state: "raw" | "cut" | "cooked" = "raw"): Held => ({ kind: "food", food: f, state });

it("solo va al plato lo que está listo, y la ventanilla acepta lo pedido", () => {
  expect([food("bread"), food("meat"), food("meat", "cooked"), food("tomato", "cut")].map((f) => ready(f))).toEqual([true, false, true, true]);
  const stove = st("stove", food("meat", "cooked"));
  const plate = useStation({ kind: "plate", foods: ["bread"] }, stove, []);
  expect(plate.held).toEqual({ kind: "plate", foods: ["bread", "meat"] });
  expect(stove.item).toBeNull();
  const orders: Order[] = [{ name: "A", foods: ["lettuce", "tomato"], left: 20, total: 60 }, { name: "B", foods: ["meat", "bread"], left: 30, total: 60 }];
  expect(useStation(plate.held, st("window"), orders).served).toBe(1);
  expect(useStation({ kind: "plate", foods: ["bread"] }, st("window"), orders).ok).toBe(false);
  expect(orderScore({ ...orders[1], left: 60 })).toBeGreaterThan(orderScore(orders[1]));
});

it("al fogón solo la carne cruda, a la tabla solo verdura, y con fuego no se toca", () => {
  expect(useStation(food("tomato"), st("stove"), []).ok).toBe(false);
  expect(useStation(food("meat"), st("stove"), []).ok).toBe(true);
  expect(useStation(food("meat"), st("board"), []).ok).toBe(false);
  expect(useStation(null, { ...st("stove", food("meat", "cooked")), fire: 1 }, []).ok).toBe(false);
});

/** Robot con andares: cada gesto le cuesta un segundo de paseo. */
const shift = (drive: ((g: Loose, go: (match: (s: Loose) => boolean) => boolean) => void) | null) => {
  let score = 0;
  const host = { mobile: true, builder: new Builder(true), heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best: {}, keep: (_: string, v: number) => { score = v; return false; }, sfx() {}, nature() {}, bell() {}, buzz() {}, speak() {} } as unknown as ArcadeHost;
  const g = openArcade("frenzy", host) as unknown as Loose;
  let t = 0, wait = 0;
  const go = (match: (s: Loose) => boolean) => {
    const s = g.spots.find(match);
    if (!s) return false;
    const [dx, dz] = Math.abs(s.x) > Math.abs(s.z) ? [Math.sign(s.x), 0] : [0, Math.sign(s.z)];
    Object.assign(g.me, { x: s.x - dx * 1.1, z: s.z - dz * 1.1, angle: Math.atan2(dx, dz) });
    g.choose("grab");
    return true;
  };
  while (!g.over && t < 200) { if (drive && (wait -= 1 / 60) <= 0) { drive(g, go); wait = 1.1; } g.update(1 / 60); t += 1 / 60; }
  g.dispose();
  return { over: g.over as boolean, score, served: g.served as number };
};

it("quien cocina con orden saca medalla; quien mira, no", () => {
  const good = shift((g, go) => {
    const { held } = g;
    const order = g.orders[0];
    const has = (f: string, state: string) => (s: Loose) => s.item?.kind === "food" && s.item.food === f && s.item.state === state;
    const stove = g.spots.find((s: Loose) => s.kind === "stove" && !s.item);
    if (held?.kind === "food") { if (held.food === "meat" && held.state === "raw") go((s) => s === stove) || go((s) => s.kind === "bin"); else go((s) => s.kind === "board" && !s.item) || go((s) => s.kind === "bin"); return; }
    if (held?.kind === "plate") {
      if (!order) return;
      const need = order.foods.find((f: string) => !held.foods.includes(f));
      if (held.foods.some((f: string) => !order.foods.includes(f))) { go((s) => s.kind === "bin"); return; }
      if (!need) go((s) => s.kind === "window");
      else if (need === "bread") go((s) => s.food === "bread");
      else if (!go(has(need, need === "meat" ? "cooked" : "cut"))) { const spare = g.spots.find((s: Loose) => s.kind === "counter" && !s.item); go((s) => s === spare); }
      return;
    }
    if (!order) return;
    const laid = g.spots.find((s: Loose) => s.item?.kind === "plate");
    const missing = (order.foods as string[]).filter((f) => f !== "bread" && !g.spots.some((s: Loose) => s.item?.food === f) && !laid?.item.foods.includes(f));
    if (missing.length) { go((s) => s.food === missing[0]); return; }
    if (laid) go((s) => s === laid); else go((s) => s.kind === "plates");
  });
  const idle = shift(null);
  expect(good.over && idle.over).toBe(true);
  expect(medal("frenzy", good.score)).toBeGreaterThan(0);
  expect(medal("frenzy", idle.score)).toBe(0);
}, 60000);
