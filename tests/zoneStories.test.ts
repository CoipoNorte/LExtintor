import { expect, it, vi } from "vitest";
import * as THREE from "three";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import type { ScenarioId } from "../src/game/world/scenarios";
import { blocksPoint } from "../src/game/world/geometry";
import { allColliders } from "../src/game/world/level";
import { siteOf } from "../src/game/sites";
import { SPILL, SPILL_CARE, SPILL_LINES, SpillClock, phaseOf, stainOf } from "../src/game/sites/spill";
import { WIND_QUIZ, WIND_STOPS } from "../src/game/sites/windFarm";
import { ERRANDS, ErrandBook } from "../src/game/sites/errands";
import { BOXES, CARGO, Delivery } from "../src/game/sites/delivery";
import { Companion, THINGS, THOUGHTS, mark } from "../src/game/actors/companion";
import { Builder } from "../src/game/render/builder";

const bag = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => bag.get(k) ?? null, setItem: (k: string, v: string) => bag.set(k, v), removeItem: (k: string) => bag.delete(k) });
const level = (id: ScenarioId) => generateScenarioLevel(id);
/** Hay sitio de pie a menos de `reach` de un punto. */
const standing = (id: ScenarioId, spots: ReadonlyArray<readonly [number, number]>, reach: number) => {
  const map = level(id), solid = allColliders(map);
  return spots.filter(([x, z]) => {
    for (let r = 0; r <= reach; r += 0.25) for (let a = 0; a < 6.28; a += 0.4) {
      const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r;
      if (!blocksPoint(solid, px, pz, 0.3)) return false;
    }
    return true;
  });
};
it("el derrame empieza a su hora, dura lo justo y sana", () => {
  bag.clear();
  const clock = new SpillClock();
  expect(clock.tick(SPILL.first - 1, true, 1000)).toBe(false);
  expect(clock.tick(5, false, 1000)).toBe(false);
  expect(clock.tick(1, true, 1000)).toBe(true);
  expect(clock.phase(2000)).toBe("spill");
  clock.heal(3000);
  expect(new SpillClock().phase(4000)).toBe("healing");
  expect(clock.phase(3000 + SPILL.heal * 1000)).toBe("clear");
  expect(phaseOf({ at: 1000, healed: 0, played: 0, count: 1 }, 1001 + SPILL.span * 1000)).toBe("healing");
  expect(stainOf({ count: () => 0 })).toBe(1);
  expect(stainOf({ count: (s) => s.spots.length })).toBe(0);
});
it("quien da la faena existe y se llega a cada punto", () => {
  for (const id of ["playa", "represa"] as const) {
    const folk = new Set([...siteOf(id)!.folk, ...siteOf(id)!.out!.folk].map((f) => f.name));
    for (const set of SPILL_CARE[id]!) { expect(folk, set.id).toContain(set.giver); expect(standing(id, set.spots, 1.1), set.id).toEqual([]); }
  }
  const all = new Set((["playa", "represa"] as const).flatMap((id) => [...siteOf(id)!.folk, ...siteOf(id)!.out!.folk]).map((f) => f.name));
  expect(Object.keys(SPILL_LINES).filter((n) => !all.has(n))).toEqual([]);
});
it("la ruta del viento y las cajas del camión se alcanzan", () => {
  expect(standing("represa", WIND_STOPS.map((s) => [s.x, s.z] as const), 1.5)).toEqual([]);
  expect(standing("cocina", BOXES, 1)).toEqual([]);
  for (const q of WIND_QUIZ) expect(new Set([q.good, ...q.bad]).size).toBe(3);
});
it("cada encargo va de alguien que existe a alguien que existe, en otra zona", () => {
  for (const e of ERRANDS) {
    expect(e.from.zone).not.toBe(e.to.zone);
    for (const { who, zone } of [e.from, e.to]) {
      const s = siteOf(zone)!, names = [...s.folk, ...s.out?.folk ?? [], ...["cocina", "sala", "tienda", "taller", "nave", "joyeria"].flatMap((w) => { const r = siteOf(zone, w); return r && r !== s ? r.folk : []; })].map((f) => f.name);
      expect(names, `${e.id}: ${who} en ${zone}`).toContain(who);
    }
  }
  bag.clear();
  const book = new ErrandBook(), e = book.offer("Cachureo")!;
  book.take(e);
  expect(book.offer("Aspa")).toBeNull();
  expect(new ErrandBook().delivery(e.to.who)?.id).toBe(e.id);
  expect(book.deliver()).toBe(false);
  expect(book.offer("Cachureo")!.id).not.toBe(e.id);
});
it("el camión llega, espera si hay alguien delante y se decide caja a caja", () => {
  expect(CARGO.filter((c) => c.good).length).toBeGreaterThan(3);
  const player = { x: -20, z: 20 }, asked: string[] = [];
  const d = new Delivery({ group: new THREE.Group(), builder: new Builder(true), player, ask: (c) => asked.push(c.id), murmur: () => {}, toast: () => {}, reward: () => {}, sound: () => {}, smoke: () => {} }, () => 0.5);
  d.call();
  for (let i = 0; i < 900; i++) d.update(1 / 30, true);
  expect(d.phase).toBe("arrive");
  player.z = 16;
  for (let i = 0; i < 900 && d.phase !== "stay"; i++) d.update(1 / 30, true);
  expect(d.phase).toBe("stay");
  for (const [x, z] of BOXES) { player.x = x; player.z = z - 0.8; const o = d.options().find((q) => q.x === x)!; o.run(); const c = CARGO.find((k) => k.id === asked.at(-1))!; expect(d.decide(c.good)).toBe(c.why); }
  d.update(1 / 30, true);
  expect(d.hits).toBe(3);
  expect(d.phase).toBe("leave");
  d.dispose();
});
it("quien acompaña no se repite hasta decirlo todo", () => {
  bag.clear();
  const c = new Companion(), said = THOUGHTS.map(() => c.pick(THOUGHTS));
  expect(new Set(said).size).toBe(THOUGHTS.length);
  const every = [...THOUGHTS, ...Object.values(THINGS).flat()];
  expect(new Set(every.map(mark)).size).toBe(new Set(every).size);
});
