import { expect, it, vi } from "vitest";
import { openArcade } from "../src/game/arcade";
import { Builder } from "../src/game/render/builder";
import { MetroLine, METRO, STATIONS } from "../src/game/arcade/metro";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders } from "../src/game/world/level";
import { checkScenarioNavigation, generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { gateFront } from "../src/game/sites/metroGate";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
interface Loose { [key: string]: any } // eslint-disable-line @typescript-eslint/no-explicit-any
it("el tren va solo: viaja quien esté dentro al cerrar, y la línea da la vuelta", () => {
  expect(STATIONS.map((s) => s.name)).toEqual(["Forestal", "Fundidora", "Restaurante", "Edificio X", "Gasolinera", "Centro de datos"]);
  const line = new MetroLine("forest");
  const events: string[] = [];
  const run = (secs: number, aboard: boolean) => { for (let t = 0; t < secs; t += 0.1) { const e = line.tick(0.1, aboard); if (e) events.push(e); } };
  run(METRO.wait + METRO.arrive + METRO.doors + 1, false);
  expect(events).toEqual(["arrive", "doors", "gone"]);
  expect(line.at).toBe(0);
  run((METRO.wait + METRO.arrive) + (METRO.doors + METRO.ride) * STATIONS.length + 1, true);
  expect([line.at, line.hops]).toEqual([0, STATIONS.length]);
});
it("en el Metro se anda: se sube y se baja por las puertas, uno se sienta y sale por la escalera", () => {
  const no = () => undefined;
  let out = "";
  const g = openArcade("metro", { mobile: true, builder: new Builder(true), heroId: "cream", heroKind: "mouse", heroName: "Momo", pal: null, best: {}, subject: 0, keep: () => true, sfx: no, nature: no, bell: no, buzz: no, speak: no, fx: no, travel: (id: string) => { out = id; } } as never) as unknown as Loose;
  const step = (x = 0, y = 0) => { g.input.move.x = x; g.input.move.y = y; g.update(1 / 20); };
  /** Anda hasta un punto con la palanca, como lo haría una persona. */
  const go = (x: number, z: number, secs = 12) => { for (let i = 0; i < secs * 20 && Math.hypot(g.me.x - x, g.me.z - z) > 0.12; i++) { const dx = x - g.me.x, dz = z - g.me.z, d = Math.hypot(dx, dz), k = Math.min(1, d * 2) / d; step(dx * k, -dz * k); } return Math.hypot(g.me.x - x, g.me.z - z) < 0.15; };
  expect(g.hud().choices).toBeUndefined();
  for (let i = 0; i < 60; i++) step();
  expect(go(0, 0.9)).toBe(true);
  // Con el tren fuera no se cae nadie a la vía.
  if (g.line.phase !== "doors") { for (let i = 0; i < 30; i++) step(0, 1); expect(g.me.z).toBeGreaterThan(0.2); }
  while (g.line.phase !== "doors") step();
  for (let i = 0; i < 25; i++) step();
  expect(go(0, -1.5)).toBe(true);
  while (g.line.phase !== "ride") step();
  // Con las puertas cerradas tampoco se sale.
  for (let i = 0; i < 30; i++) step(0, -1);
  expect(g.me.z).toBeLessThan(-0.6);
  const free = [-3.5, -2.5, -1.5, 1.6, 2.6, 3.6].find((x) => { go(x, -1.95); return g.near().some((o: Loose) => o.id === "sit"); });
  expect(free).toBeDefined();
  g.choose("sit");
  for (let i = 0; i < 30; i++) step();
  expect(g.me.seat).toBe("car");
  expect(g.hud().action).toBe("Ponerse de pie");
  while (g.line.at !== 1) step();
  while (g.line.phase !== "ride") step();
  while (g.line.at !== 2) step();
  for (let i = 0; i < 25; i++) step();
  expect(go(0, -1.5) && go(0, 1.4)).toBe(true);
  // Ya en otra estación, el botón principal saca a la calle; volver a subir es la otra opción.
  expect([g.hud().action, g.hud().leave]).toEqual(["Salir a la calle", null]);
  expect(go(3.7, 2.4)).toBe(true);
  go(8, 2.4);
  expect(out).toBe("cocina");
  g.dispose();
});
it("cada mapa tiene su boca de Metro, y se llega andando", () => {
  for (const id of ["forest", "gasolinera", "servidores", "cocina", "fundidora", "centro"] as const) {
    const level = generateScenarioLevel(id), front = gateFront(id)!;
    expect(level.furniture.filter((f) => f.kind === "metro"), id).toHaveLength(1);
    expect(blocksPoint(levelColliders(level), front.x, front.z, 0.34), id).toBe(false);
    const from = checkScenarioNavigation(level).reachableCells;
    expect(Math.abs(checkScenarioNavigation({ ...level, playerStart: front }).reachableCells - from), id).toBeLessThan(2);
  }
});
