import { TREK_SUITS } from "../src/game/rules/expeditions";
import { beforeEach, expect, it, vi } from "vitest";
const saved = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) });
import { ARCADE_NAMES } from "../src/game/arcade";
import { BRIGADE, BrigadeBook, brigadeSpot, GEAR_PRICES } from "../src/game/rules/brigade";
import { findDecor } from "../src/game/rules/home";
import { levelColliders } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import type { ScenarioId } from "../src/game/world/scenarios";
import { siteOf } from "../src/game/sites";
import { PASSPORT, SHELVES } from "../src/game/sites/gamesHouse";
import { GOALS } from "../src/game/rules/tokens";
import { findSuit, SUITS } from "../src/game/actors/wardrobe";
beforeEach(() => saved.clear());
const ZONES = Object.keys(BRIGADE) as ScenarioId[];

it.each(ZONES)("%s: la brigada tiene sitio y sus misiones se pueden cumplir", (id) => {
  const level = generateScenarioLevel(id), site = siteOf(id), kinds = new Set(level.spawns.map((s) => s.fireType));
  const at = brigadeSpot(level, new NavGrid(level.width, level.depth, levelColliders(level)), [...(site?.folk ?? []), ...(site?.out?.folk ?? []), ...(site?.plan.hazards ?? [])], site?.traffic?.routes.map((r) => r.points));
  expect(at, "sitio").toBeTruthy();
  for (const o of BRIGADE[id].missions) {
    if (o.want) expect([...kinds], o.title).toContain(o.want);
    if (o.suit) expect(findSuit(o.suit)?.rack, o.suit).toBe("brigada");
    if (o.prize) expect(findDecor(o.prize), o.prize).toBeTruthy();
    if (o.duty === "mend") expect(site!.plan.hazards.length).toBeGreaterThan(0);
  }
});
it("todo traje de la brigada se gana en algún lado, una sola vez", () => {
  const won = [...Object.values(TREK_SUITS), ...ZONES.flatMap((z) => BRIGADE[z].missions.map((o) => o.suit)), ...PASSPORT.map((p) => p.suit)].filter(Boolean).sort();
  expect(won).toEqual(SUITS.filter((s) => s.rack === "brigada").map((s) => s.id).sort());
});
it("misión: se acepta, se cuenta, se entrega y se recuerda", () => {
  const b = new BrigadeBook();
  expect(b.note("forest", "fire", "A")).toBeNull();
  b.accept("forest");
  expect(b.note("forest", "fire", "C")).toBeNull(); expect(b.note("playa", "fire", "A")).toBeNull();
  for (let i = 0; i < 5; i++) expect(b.note("forest", "fire", "A")).toBeNull();
  expect(new BrigadeBook().got("forest")).toBe(5);
  expect(b.note("forest", "fire", "A")?.title).toBe("Brasas a cero");
  expect(b.claim("forest")?.coins).toBe(12); expect(b.claim("forest")).toBeNull();
  b.accept("forest"); b.note("forest", "talk", "Ana"); b.note("forest", "talk", "Ana");
  expect(b.got("forest")).toBe(1);
  for (const _ of GEAR_PRICES) b.upgrade("clock");
  b.upgrade("clock");
  expect([new BrigadeBook().level("clock"), b.price("clock")]).toEqual([3, null]);
  saved.set("raton-bombero:brigada:v1", '{"done":{"forest":"x"},"on":5}');
  expect(new BrigadeBook().finished("forest")).toBe(0);
});
it("la Casa de Juegos reúne juegos de verdad, con medalla y sin repetir", () => {
  const all = SHELVES.flatMap((s) => s.games);
  expect(new Set(all).size).toBe(all.length);
  for (const g of all) { expect(ARCADE_NAMES[g], g).toBeTruthy(); expect(GOALS[g], g).toBeTruthy(); }
  expect(PASSPORT.at(-1)!.need).toBeLessThanOrEqual(all.length);
});
