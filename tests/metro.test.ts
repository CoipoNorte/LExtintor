import { expect, it } from "vitest";
import { MetroLine, METRO, STATIONS } from "../src/game/arcade/metro";
import { blocksPoint } from "../src/game/geometry";
import { levelColliders } from "../src/game/level";
import { checkScenarioNavigation, generateScenarioLevel } from "../src/game/scenarioLevel";
import { gateFront } from "../src/game/sites/metroGate";

const until = (line: MetroLine, phase: string) => { let t = 0; while (line.phase !== phase && t < 200) { line.tick(0.1); t += 0.1; } return t; };
it("la línea es circular: 10 s entre paradas, se baja donde se quiera o se da la vuelta", () => {
  expect(STATIONS.map((s) => s.name)).toEqual(["Forestal", "Fundidora", "Centro de datos", "Restaurante", "Laboratorio", "Edificio X", "Gasolinera"]);
  const line = new MetroLine("forest");
  expect(line.board()).toBe(false);
  until(line, "doors");
  line.aim("servidores");
  expect(line.board()).toBe(true);
  expect(until(line, "stop")).toBeCloseTo(METRO.ride, 0);
  expect([STATIONS[line.at].id, line.arrived]).toEqual(["fundidora", false]);
  until(line, "ride"); until(line, "stop");
  expect([STATIONS[line.at].id, line.arrived]).toEqual(["servidores", true]);
  expect(line.leave()).toBe(true);
  const loop = new MetroLine("gasolinera");
  until(loop, "doors"); loop.aim("round"); loop.board();
  for (let i = 0; i < STATIONS.length; i++) { until(loop, "ride"); until(loop, "stop"); expect(loop.arrived).toBe(i === STATIONS.length - 1); }
  expect(STATIONS[loop.at].id).toBe("gasolinera");
});
it("cada mapa tiene su boca de Metro, y se llega andando", () => {
  for (const id of ["forest", "gasolinera", "servidores", "cocina", "fundidora", "centro", "laboratorio"] as const) {
    const level = generateScenarioLevel(id), front = gateFront(id)!;
    expect(level.furniture.filter((f) => f.kind === "metro"), id).toHaveLength(1);
    expect(blocksPoint(levelColliders(level), front.x, front.z, 0.34), id).toBe(false);
    const from = checkScenarioNavigation(level).reachableCells;
    expect(Math.abs(checkScenarioNavigation({ ...level, playerStart: front }).reachableCells - from), id).toBeLessThan(2);
  }
});
