import { beforeEach, expect, it, vi } from "vitest";
const saved = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) });
import { BODEGAS, ESTATES, EstateBook } from "../src/game/rules/estate";
import { HOME_PLANS } from "../src/game/world/homeLevel";
import { isEntry } from "../src/game/rules/home";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { siteOf } from "../src/game/sites";
import { GOALS, TOKENS } from "../src/game/rules/tokens";

beforeEach(() => saved.clear());

it("cada propiedad tiene plano, puerta, mandamás presente y encargos posibles", () => {
  for (const e of ESTATES) {
    expect([!!HOME_PLANS[e.floor], isEntry(e.floor)], e.id).toEqual([true, true]);
    const site = siteOf(e.zone)!;
    const wings = Object.keys(site.wings!);
    const doors = wings.flatMap((w) => generateScenarioLevel(e.zone, w).doors ?? []);
    expect(doors.filter((d) => d.to === `home:${e.id}`).length, e.id).toBe(1);
    expect([...site.folk, ...(site.out?.folk ?? []), ...wings.flatMap((w) => site.wings![w].folk)].some((f) => f.name === e.boss), e.boss).toBe(true);
    for (const s of e.steps) {
      if (s.kind === "play") expect(GOALS[s.want!], s.want).toBeTruthy();
      if (s.kind === "venue" && s.want) expect(wings).toContain(s.want);
      if (s.kind === "tokens") expect(TOKENS[s.token!]).toBeTruthy();
    }
  }
  const units = generateScenarioLevel("gasolinera", "bodegas").furniture.filter((f) => f.kind === "bodega").map((f) => f.variant).sort((a, b) => a - b);
  expect(units).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  expect(units.filter((n) => n !== 7)).toEqual(BODEGAS.map((b) => b.n));
});

it("la confianza abre la oferta, los encargos avanzan en orden y la llave se guarda", () => {
  for (const e of ESTATES) {
    const book = new EstateBook();
    book.accept(e);
    expect(book.index(e), "sin confianza no hay trato").toBe(-1);
    for (let i = 0; i < e.deeds; i++) book.note({ kind: "fire", zone: e.zone });
    book.accept(e);
    expect(book.index(e)).toBe(0);
    e.steps.forEach((s, k) => {
      expect(book.step(e)).toBe(s);
      if (s.kind !== "tokens" && s.kind !== "coins") {
        expect(book.ready(e)).toBe(false);
        for (let i = 0; i < s.goal; i++) book.note({ kind: s.kind, id: s.want ?? `x${i}`, zone: e.zone });
        expect(book.ready(e), s.text).toBe(true);
      }
      expect(book.advance(e)).toBe(k === e.steps.length - 1);
    });
    expect(new EstateBook().owns(e)).toBe(true);
  }
  saved.set("raton-bombero:estate:v1", JSON.stringify({ deeds: 4, at: { depto: "x" }, got: { lujo: { a: 1 } }, found: [1, 99] }));
  const hurt = new EstateBook();
  expect([hurt.index(ESTATES[0]), [...hurt.found]]).toEqual([-1, [1]]);
  expect([hurt.find(1), hurt.find(7), hurt.find(2)]).toEqual([false, false, true]);
});
