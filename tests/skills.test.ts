import { beforeEach, expect, it } from "vitest";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { levelColliders } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { canExtinguish } from "../src/game/rules/extinguishers";
import { BOTTLE_HALF, BOTTLE_TOP, CRAFT_HALF, CRAFT_TOP, SLOWER, Skills, heatLimit, schoolOf, trialNeeds } from "../src/game/rules/skills";
import { BRIGADE } from "../src/game/rules/brigade";
import { trialSpec, trialWing } from "../src/game/sites/trialRoom";

const saved = new Map<string, string>();
beforeEach(() => { saved.clear(); Object.assign(globalThis, { localStorage: { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => saved.set(k, v), removeItem: (k: string) => saved.delete(k) } }); });

it("se empieza aguantando 5 focos y se termina en 16, sin saltos", () => {
  const steps = Array.from({ length: CRAFT_TOP + 1 }, (_, n) => heatLimit(n));
  expect([steps[0], steps[CRAFT_HALF], steps[CRAFT_TOP]]).toEqual([5, 12, 16]);
  steps.slice(1).forEach((n, i) => expect(n - steps[i]).toBeGreaterThanOrEqual(0));
  expect(Math.max(...steps.slice(1).map((n, i) => n - steps[i]))).toBe(1);
});
it("al principio cuesta el triple; al máximo, menos que antes, y el chorro llega un 36 % más lejos", () => {
  const s = new Skills();
  expect(s.speed("ABC") / SLOWER).toBeCloseTo(1 / 3);
  while (s.train("control")); while (s.train("heat")); while (s.raise("ABC"));
  expect([s.craft("control"), s.level("ABC"), s.limit]).toEqual([CRAFT_TOP, BOTTLE_TOP, 16]);
  expect(s.reach).toBeCloseTo(1.36); expect(s.speed("ABC") / SLOWER).toBeGreaterThan(1.5); expect(s.speed("ABC")).toBeGreaterThan(s.speed("K"));
  const again = new Skills(); expect([again.craft("heat"), again.level("ABC"), again.level("A")]).toEqual([CRAFT_TOP, BOTTLE_TOP, 0]);
});
it("lo que ya se había mejorado se conserva, y una sola vez", () => {
  saved.set("raton-bombero:mastery:v1", '{"A":40,"C":5}'); saved.set("raton-bombero:brigada:v1", '{"gear":{"reach":1,"flow":2}}');
  const s = new Skills(); expect([s.level("A"), s.level("BC"), s.craft("control")]).toEqual([3, 1, 6]);
  s.inherit(4); s.inherit(4); new Skills().inherit(4); expect(new Skills().craft("control")).toBe(10);
});
it("cada extintor tiene su escuela y las pruebas del ABC se pueden alcanzar", () => {
  expect((["forest", "gasolinera", "servidores", "fundidora", "cocina", "laboratorio", "playa"] as const).map(schoolOf)).toEqual(["A", "B", "BC", "D", "K", "ABC", null]);
  expect(trialNeeds(BOTTLE_TOP - 1)).toBeLessThanOrEqual(Object.values(BRIGADE).reduce((n, b) => n + b.missions.length, 0));
});
it("las salas crecen, todo se apaga con ABC y a todo se llega", () => {
  let area = 0, fires = 0;
  for (let n = 1; n <= BOTTLE_TOP; n++) {
    const spec = trialSpec(n), level = generateScenarioLevel("laboratorio", trialWing(n)), nav = new NavGrid(level.width, level.depth, levelColliders(level), undefined, level.centerZ);
    if (n <= BOTTLE_HALF) expect(spec.w * spec.d).toBeGreaterThan(area); else expect(spec.w * spec.d).toBe(area); area = spec.w * spec.d;
    expect(spec.fires).toBeGreaterThan(fires); fires = spec.fires;
    expect(level.spawns.length, `focos posibles en ${n}`).toBeGreaterThanOrEqual(9);
    for (const s of level.spawns) {
      expect(canExtinguish(s.fireType, "ABC"), `${n}: ${s.objectName}`).toBe(true);
      const near = nav.nearestFree(s.x, s.z)!, path = nav.path(level.playerStart, near);
      expect(path && Math.hypot(near.x - s.x, near.z - s.z) < 2.6, `${n}: se llega a ${s.objectName}`).toBe(true);
    }
  }
});
