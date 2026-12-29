import { beforeEach, expect, it, vi } from "vitest";
import { DANGER_RADIUS, SPRAY_RANGE } from "../src/game/rules/balance";
import { CLOSE, COACH_KEY, Coach, REACH, REST, serves, TIPS, type Moment, type TipId } from "../src/game/rules/coach";
import { keyNames } from "../src/game/input/controls";
import { answer, findQuestions, QUESTIONS, questionsAt } from "../src/game/dialogue/faq";

const kept = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => kept.set(k, v) });
beforeEach(() => kept.clear());
const calm: Moment = { free: true, moving: true, wants: false, fire: null, held: "ABC", busy: false, fires: 0, burning: 0, rooms: 0, limit: 12, scared: false, wave: false, tutorial: false, ride: false };
const make = () => { const said: Array<[TipId, string]> = [], coach = new Coach((text, id) => said.push([id, text]), keyNames); const run = (s: number, m: Partial<Moment>) => { for (let i = 0; i < s * 20; i++) coach.update(0.05, { ...calm, ...m }); }; coach.start(); return { said, coach, run, ids: () => said.map(([id]) => id) }; };

it("usa las mismas distancias que el juego", () => { expect([CLOSE, REACH]).toEqual([DANGER_RADIUS, SPRAY_RANGE]); });
it("quien juega bien no oye nada", () => {
  const { run, said } = make();
  for (let i = 0; i < 10; i++) { run(5, { fires: 2, fire: { type: "A", distance: 2.5 }, wants: true }); run(6, { fires: 1 }); }
  expect(said).toEqual([]);
});
it("cada atasco recibe su pista, con lo que hace falta saber", () => {
  const cases: Array<[TipId, Partial<Moment>, RegExp]> = [
    ["close", { wants: true, fires: 1, fire: { type: "A", distance: 1.2 } }, /paso atrás/],
    ["far", { wants: true, fires: 1, fire: { type: "A", distance: 5 } }, /Acércate/],
    ["mismatch", { fires: 1, fire: { type: "K", distance: 3 } }, /aceite.*ABC no sirve; busca K/],
    ["lost", { fires: 2 }, /mapa/], ["calm", { scared: true }, /pulsa E/], ["rooms", { fires: 5, burning: 4, rooms: 6 }, /4 de 6/], ["rooms", { fires: 9, burning: 2, rooms: 6 }, /9 focos, y con 12/],
    ["wave", { wave: true }, /5 segundos/], ["ride", { ride: true }, /Bajarse/], ["move", { moving: false }, /WASD/],
  ];
  for (const [id, m, text] of cases) { kept.clear(); const { run, said } = make(); run(TIPS[id].after + 3, m); expect(said, id).toHaveLength(1); expect(said[0][0]).toBe(id); expect(said[0][1]).toMatch(text); }
});
it("los toquecitos se notan; un chorro largo, no", () => {
  const { run, ids } = make(), fire = { type: "A" as const, distance: 2.5 };
  run(3, {}); for (let i = 0; i < 5; i++) { run(0.1, { wants: true, fire, fires: 1 }); run(0.2, { fire, fires: 1 }); }
  expect(ids()).toEqual(["tap"]);
});
it("no agobia: descansa, se cansa de repetir, recuerda y calla si se apaga", () => {
  const bad: Partial<Moment> = { wants: true, fires: 1, fire: { type: "A", distance: 1.2 } };
  const one = make(); one.run(REST - 1, bad); expect(one.said).toHaveLength(1); one.run(60, bad); expect(one.said).toHaveLength(2);
  expect(JSON.parse(kept.get(COACH_KEY)!)).toEqual({ close: 2 });
  const two = make(); two.run(60, bad); expect(two.said).toHaveLength(2); const three = make(); three.run(60, bad); expect(three.said).toHaveLength(0);
  kept.clear(); const off = make(); off.coach.on = false; off.run(30, bad); expect(off.said).toHaveLength(0);
  const talk = make(); talk.run(30, { ...bad, free: false }); expect(talk.said).toHaveLength(0);
  kept.set(COACH_KEY, "{roto"); expect(() => make()).not.toThrow();
});
it("al perder aconseja sobre lo que más falló", () => {
  const { run, coach } = make(); expect(coach.advice()).toMatch(/12 focos/);
  for (let i = 0; i < 3; i++) { run(2, { fires: 1, fire: { type: "D", distance: 3 } }); run(1, {}); }
  expect(coach.advice()).toMatch(/extintor que no servía/); coach.start(); expect(coach.advice()).toMatch(/12 focos/);
});
it("las preguntas se encuentran sin tildes y se responden en corto", () => {
  const keys = keyNames(); expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(QUESTIONS.length);
  for (const q of QUESTIONS) { const a = answer(q, keys); expect(a.length, q.id).toBeLessThan(190); expect(a, q.id).not.toMatch(/undefined/); }
  const first = (t: string) => findQuestions(t, keys).map((q) => q.id);
  expect(first("ESCALERA")).toContain("stairs"); expect(first("panico")).toContain("scared"); expect(first("noria")).toContain("sit"); expect(first("  ")).toEqual([]); expect(first("xilófono")).toEqual([]);
  for (const place of ["tower", "zone", "tutorial"] as const) expect(questionsAt(place).length).toBeGreaterThan(2);
  expect([serves("C"), serves("K")]).toEqual(["ABC o BC", "K"]);
});
