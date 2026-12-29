import assert from "node:assert/strict";
import { beforeEach, test, vi } from "vitest";
import { BETS, CoinBag, COINS_KEY, fireCoins, isRed, paysCoins, REEL, slotPays, spinWheel, WHEEL } from "../src/game/rules/casino";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { LolaMap, mapMarks } from "../src/game/world/worldMap";

const data = new Map<string, string>();
beforeEach(() => {
  data.clear();
  vi.stubGlobal("localStorage", { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => { data.set(k, v); }, removeItem: (k: string) => { data.delete(k); } });
});

test("la bolsa de monedas cobra, paga, no se queda en negativo y se guarda", () => {
  const bag = CoinBag.load();
  bag.add(7);
  assert.equal(bag.spend(10), false);
  assert.equal(bag.spend(5), true);
  assert.equal(CoinBag.load().left, 2);
  data.set(COINS_KEY, "-4");
  assert.equal(CoinBag.load().left, 0);
  assert.deepEqual([20, 21, 30, 31].map(paysCoins), [false, true, true, false]);
  assert.deepEqual([0, 0.5, 0.999].map(fireCoins), [2, 3, 4]);
});

test("la rueda tiene cada número una vez y todas las apuestas devuelven lo mismo a la larga", () => {
  assert.deepEqual([...WHEEL].sort((a, b) => a - b), Array.from({ length: 25 }, (_, i) => i));
  assert.equal(WHEEL.filter(isRed).length, 12);
  for (const bet of BETS) assert.equal(WHEEL.filter(bet.wins).length * bet.pays, 24, bet.label);
  assert.equal(spinWheel(() => 0), 0);
  assert.equal(spinWheel(() => 0.9999), 6);
});

test("las tragaperras devuelven casi todo lo apostado, nunca más", () => {
  let paid = 0; let hits = 0;
  for (const a of REEL) for (const b of REEL) for (const c of REEL) { const won = slotPays([a, b, c]); paid += won; if (won) hits++; }
  const total = REEL.length ** 3;
  assert.ok(paid / total > 0.9 && paid / total < 1, `devuelve ${paid / total}`);
  assert.ok(hits / total > 0.2, `acierta ${hits / total}`);
});

test("el Mapa de Lola se gana paseando dos minutos y queda guardado", () => {
  const map = new LolaMap();
  assert.equal(map.open, false);
  let opened = 0;
  for (let i = 0; i < 125; i++) if (map.walk(1)) opened++;
  assert.equal(opened, 1);
  assert.equal(map.open, true);
  assert.equal(new LolaMap().open, true);
});

test("el mapa del Forestal marca cada actividad con un icono dentro del terreno y sin repetir", () => {
  const marks = mapMarks(generateScenarioLevel("forest"));
  for (const icon of ["bow", "fish", "tower", "fire", "canoe"]) assert.ok(marks.some((m) => m.icon === icon), icon);
  assert.equal(new Set(marks.map((m) => m.id)).size, marks.length);
  for (const m of marks) assert.ok(m.name && Number.isFinite(m.x) && Number.isFinite(m.z), m.id);
});
