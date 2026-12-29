import { beforeEach, expect, it, vi } from "vitest";
const saved = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) });
import { BOTTLES, RACKS, SUITS, Wardrobe } from "../src/game/actors/wardrobe";
import { createHero } from "../src/game/actors/hero";

beforeEach(() => saved.clear());

it("solo se pone lo comprado, y se recuerda", () => {
  const w = new Wardrobe();
  w.wear("gala");
  expect(w.suit).toBeNull();
  w.gain("gala"); w.gain("noche");
  expect([new Wardrobe().suit, new Wardrobe().bottle]).toEqual(["gala", "noche"]);
  w.wear("gala");
  expect([new Wardrobe().suit, new Wardrobe().owned.has("gala")]).toEqual([null, true]);
  saved.set("raton-bombero:wardrobe:v1", JSON.stringify({ owned: ["nada", 3], suit: "gala", bottle: {} }));
  expect([new Wardrobe().suit, new Wardrobe().bottle, new Wardrobe().owned.size]).toEqual([null, null, 0]);
});

it("cada percha tiene ropa, los nombres no se repiten y todo se construye", () => {
  expect(new Set([...SUITS, ...BOTTLES].map((s) => s.id)).size).toBe(SUITS.length + BOTTLES.length);
  for (const rack of Object.keys(RACKS)) expect(SUITS.filter((s) => s.rack === rack).length, rack).toBeGreaterThan(2);
  for (const [i, suit] of SUITS.entries()) createHero(true, i % 2 ? "fox" : "scientist", { suit, bottle: BOTTLES[i % BOTTLES.length] }).dispose();
}, 60000);
