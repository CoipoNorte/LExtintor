import { expect, it, vi } from "vitest";
import { Builder } from "../src/game/render/builder";
import { openArcade, type ArcadeHost } from "../src/game/arcade";
import { orderScore, ready, useStation, type Held, type Order, type Station } from "../src/game/arcade/frenzy";
import { bestOf, isOpen, KITCHENS, STAR_MARKS, STEPS, type Food } from "../src/game/arcade/kitchens";
import { DayChallenge, dayKitchen, dayRoll } from "../src/game/arcade/kitchenDay";
import { GOALS, medal } from "../src/game/rules/tokens";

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

const PLACES = "BSRGPWQXEK";
const CRATE_OF: Record<string, Food> = { L: "lettuce", T: "tomato", C: "meat", N: "bread", A: "avocado", V: "sausage", M: "empanada", Z: "sopaipilla", F: "fish", O: "potato", H: "corn" };
it("cada cocina tiene lo que piden sus recetas y se llega andando a todo", () => {
  expect(new Set(KITCHENS.map((k) => k.id)).size).toBe(8);
  expect(GOALS.frenzy.marks).toEqual(STAR_MARKS);
  for (const k of KITCHENS) {
    const cells = new Map<string, string>();
    k.plan.forEach((row, r) => { expect(row.length, k.id).toBe(9); [...row].forEach((ch, c) => cells.set(`${c},${r}`, ch)); });
    const start = [...cells].find(([, ch]) => ".<>".includes(ch))![0], seen = new Set([start]), queue = [start], touch = new Set<string>();
    while (queue.length) {
      const [c, r] = queue.pop()!.split(",").map(Number);
      for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const key = `${c + dc},${r + dr}`, ch = cells.get(key) ?? " ";
        expect(ch, `${k.id}: se sale por ${key}`).not.toBe(" ");
        if (!".<>".includes(ch)) touch.add(ch.toUpperCase()); else if (!seen.has(key)) { seen.add(key); queue.push(key); }
      }
    }
    expect(seen.size).toBe([...cells.values()].filter((ch) => ".<>".includes(ch)).length);
    for (const ch of cells.values()) expect(".<> ".includes(ch) || PLACES.includes(ch.toUpperCase()) || ch in CRATE_OF, ch).toBe(true);
    const foods = new Set([...touch].map((ch) => CRATE_OF[ch]).filter(Boolean)), used = new Set(k.recipes.flatMap((x) => x.foods));
    expect([...used].sort(), k.id).toEqual([...foods].sort());
    const tool = { board: "B", stove: "S", oven: "R", pot: "G" };
    for (const f of used) for (const step of STEPS[f]) expect(touch.has(tool[step]), `${k.id}: ${step}`).toBe(true);
    for (const ch of "PWXE" + (k.plates ? "Q" : "")) expect(touch.has(ch), `${k.id}: ${ch}`).toBe(true);
    expect(new Set(k.recipes.map((x) => [...x.foods].sort().join())).size).toBe(k.recipes.length);
  }
});

it("la papa se corta y va a la olla; los platos contados se acaban", () => {
  const potato = { kind: "food", food: "potato", state: "raw" } as Held, cut = { ...potato, state: "cut" } as Held;
  expect(useStation(potato, st("pot"), []).ok).toBe(false);
  expect(ready(cut)).toBe(false);
  expect(useStation(cut, st("pot"), []).ok).toBe(true);
  expect(useStation(null, st("pot", cut), []).ok).toBe(false);
  expect(ready({ ...potato, state: "cooked" } as Held)).toBe(true);
  expect(ready({ kind: "food", food: "bread", state: "burnt" })).toBe(false);
  const rack = { ...st("plates"), count: 1 };
  expect(useStation(null, rack, []).ok).toBe(true);
  expect(useStation(null, rack, []).ok).toBe(false);
  expect(useStation({ kind: "plate", foods: [] }, rack, []).ok).toBe(true);
  expect(rack.count).toBe(1);
});

it("una estrella abre la siguiente, y lo jugado antes de la campaña cuenta", () => {
  expect([0, 1].map((i) => isOpen({}, i))).toEqual([true, false]);
  expect(isOpen({ "frenzy-comedor": 49 }, 1)).toBe(false);
  expect(isOpen({ "frenzy-comedor": 50 }, 1)).toBe(true);
  expect(isOpen({ frenzy: 130 }, 1)).toBe(true);
  expect(bestOf({ frenzy: 200, "frenzy-carrito": 200 }, 0)).toBe(0);
});

/** Robot con andares: cada gesto le cuesta más de un segundo de paseo. */
const shift = (level: number, plays: boolean) => {
  const kept: Record<string, number> = {};
  const best = Object.fromEntries(KITCHENS.map((k) => [`frenzy-${k.id}`, 1]));
  const host = { mobile: true, builder: new Builder(true), heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best, keep: (id: string, v: number) => { kept[id] = v; return false; }, sfx() {}, nature() {}, bell() {}, buzz() {}, speak() {} } as unknown as ArcadeHost;
  const g = openArcade("frenzy", host) as unknown as Loose;
  g.choose(`room:${level}`);
  expect(g.level).toBe(level);
  g.tap();
  let t = 0, wait = 0;
  /** Se pone en una casilla libre pegada a la mesa, mirándola. */
  const go = (match: (s: Loose) => boolean, act = "grab") => {
    for (const s of g.spots.filter(match)) for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      const [x, z] = [s.x + dx * 0.9, s.z + dz * 0.9];
      if (Math.abs(x) > 4.1 || Math.abs(z) > 2.5 || g.blocked(x, z)) continue;
      Object.assign(g.me, { x, z, angle: Math.atan2(-dx, -dz), vx: 0, vz: 0 });
      if (g.front !== s) continue;
      g.choose(act);
      return true;
    }
    return false;
  };
  const isReady = (f: Food) => (s: Loose) => ready(s.item) && s.item.food === f;
  const drive = () => {
    const { held } = g, order = g.orders[0];
    const fire = g.spots.find((s: Loose) => s.fire > 0);
    if (held?.kind === "ext") { if (fire) go((s) => s === fire, "use"); else go((s) => s.kind === "ext"); return; }
    if (held?.kind === "food") {
      const step = held.state === "raw" ? STEPS[held.food as Food][0] : held.state === "cut" ? STEPS[held.food as Food][1] : undefined;
      if (!go((s) => s.kind === step && !s.item) && !(ready(held) && go((s) => s.kind === "counter" && !s.item))) go((s) => s.kind === "bin");
      return;
    }
    if (held?.kind === "plate") {
      if (!order) return;
      if (held.foods.some((f: Food) => !order.foods.includes(f))) { go((s) => s.kind === "bin"); return; }
      const need = order.foods.filter((f: Food) => !held.foods.includes(f)) as Food[];
      if (!need.length) { go((s) => s.kind === "window"); return; }
      if (need.some((f) => STEPS[f].length ? go(isReady(f)) : go((s) => s.kind === "crate" && s.food === f))) return;
      go((s) => s.kind === "counter" && !s.item);
      return;
    }
    if (fire) { go((s) => s.kind === "ext"); return; }
    if (!order) return;
    const cut = g.spots.find((s: Loose) => s.item?.kind === "food" && s.item.state === "cut" && STEPS[s.item.food as Food][1]);
    if (cut && g.spots.some((s: Loose) => s.kind === "pot" && !s.item)) { go((s) => s === cut); return; }
    const laid = g.spots.find((s: Loose) => s.item?.kind === "plate");
    const missing = (order.foods as Food[]).filter((f) => STEPS[f].length && !g.spots.some((s: Loose) => s.item?.food === f) && !laid?.item.foods.includes(f));
    if (missing.length) { go((s) => s.food === missing[0]); return; }
    const sink = g.spots.find((s: Loose) => s.kind === "sink");
    if (sink?.count && (g.spots.find((s: Loose) => s.kind === "plates").count < 1 || !laid && sink.count > 1)) { go((s) => s === sink, "use"); return; }
    if (laid) go((s) => s === laid); else go((s) => s.kind === "plates");
  };
  while (!g.over && t < 200) { if (plays && (wait -= 1 / 60) <= 0) { drive(); wait = 1.1; } g.update(1 / 60); t += 1 / 60; }
  const out = { over: g.over as boolean, score: kept.frenzy ?? 0, own: kept[`frenzy-${KITCHENS[level].id}`], served: g.served as number, me: { ...g.me } };
  g.dispose();
  return out;
};

it.each(KITCHENS.map((k, i) => [k.name, i] as const))("%s: con orden se ganan estrellas; mirando, no", (name, i) => {
  const good = shift(i, true), idle = shift(i, false);
  if (process.env.VER) console.log(name, good.score, good.served);
  if (process.env.VER) console.log(`${name} ${good.score} ${good.served}`);
  expect(good.over && idle.over).toBe(true);
  expect(good.own).toBe(good.score);
  expect(medal("frenzy", good.score)).toBeGreaterThan(0);
  expect(medal("frenzy", idle.score)).toBe(0);
  // Los empujones del suelo nunca sacan a nadie de la cocina.
  expect(Math.abs(idle.me.x)).toBeLessThan(4.2);
  expect(Math.abs(idle.me.z)).toBeLessThan(2.6);
}, 60000);

it("el reto del día da la misma cocina y los mismos pedidos a todos, y recorre las ocho", () => {
  expect(new Set(Array.from({ length: 8 }, (_, d) => dayKitchen(20000 + d))).size).toBe(8);
  const take = (day: number) => { const roll = dayRoll(day); return Array.from({ length: 20 }, roll); };
  expect(take(20001)).toEqual(take(20001)); expect(take(20001)).not.toEqual(take(20002));
  const saved = new Map<string, string>(); vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) });
  let day = 20000; const book = new DayChallenge(() => day);
  expect([book.keep(80), book.keep(60), book.best]).toEqual([true, false, 80]); day++; expect(book.best).toBe(0);
});

it("de a dos, cada quien camina y carga lo suyo; a solas, la segunda persona no está", () => {
  const host = { mobile: true, builder: new Builder(true), heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best: {}, keep: () => false, sfx() {}, nature() {}, bell() {}, buzz() {}, speak() {} } as unknown as ArcadeHost;
  const kept: Record<string, number> = {}; Object.assign(host, { keep: (id: string, v: number) => { kept[id] = v; return false; } });
  const g = openArcade("frenzy", host) as unknown as Loose;
  g.choose("team:2"); expect(g.mate).toBeTruthy(); expect(g.cooks).toHaveLength(2);
  expect(Math.hypot(g.cooks[0].x - g.cooks[1].x, g.cooks[0].z - g.cooks[1].z)).toBeGreaterThan(0.5);
  g.tap(); const [a, b] = g.cooks, was = { ax: a.x, bx: b.x };
  g.mate.move = { x: 1, y: 0 }; for (let i = 0; i < 6; i++) g.update(0.05);
  expect(a.x).toBe(was.ax); expect(b.x).toBeGreaterThan(was.bx + 0.5);
  const crate = g.spots.find((s: Loose) => s.kind === "crate" && s.x < -4); Object.assign(b, { x: crate.x + 0.9, z: crate.z, angle: -Math.PI / 2, vx: 0, vz: 0 });
  g.mate.move = { x: 0, y: 0 }; g.mate.pressed = true; g.update(0.02);
  expect(b.held?.food).toBe(crate.food); expect(a.held).toBeNull();
  g.dispose();
  const again = openArcade("frenzy", host) as unknown as Loose; expect(again.mate).toBeTruthy(); again.choose("team:1"); expect(again.mate).toBeNull(); expect(again.team).toHaveLength(1);
  again.choose("day"); expect(again.daily).toBe(true); again.tap(); again.update(1); expect(again.orders).toHaveLength(1); again.score = 130; again.left = 0.01; again.update(0.1); expect(again.over).toBe(true); expect(kept).toEqual({ frenzy: 130, "frenzy-comedor": 1 }); again.dispose();
});
