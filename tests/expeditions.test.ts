import * as THREE from "three";
import { expect, it } from "vitest";
import { Builder } from "../src/game/render/builder";
import { BEDS, Expedition, ExpeditionBook, gardenPlot, hideSpots, TREK, TREKS, trekMedal, trekSize, trekSpots, TREK_SUITS, warmth } from "../src/game/rules/expeditions";
import { levelColliders, northEdge, southEdge } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import type { ScenarioId } from "../src/game/world/scenarios";
import { siteOf } from "../src/game/sites";
import { findSuit } from "../src/game/actors/wardrobe";
import { waterDistance } from "../src/game/world/wildPlaces";

const nothing = () => undefined;
it.each(Object.keys(TREKS) as ScenarioId[])("%s: cada expedición se puede empezar y terminar andando", (zone) => {
  const level = generateScenarioLevel(zone), nav = new NavGrid(level.width, level.depth, levelColliders(level), undefined, level.centerZ), site = siteOf(zone), book = new ExpeditionBook();
  const player = { ...level.playerStart, facing: 0 }, ends: string[] = [], roads = site?.traffic?.routes.map((r) => r.points);
  const trek = new Expedition({ zone, level, nav, world: new THREE.Group(), builder: new Builder(true), mobile: true, player, book, busy: site?.plan.hazards ?? [], roads, spraying: () => false, puff: nothing, sfx: nothing, toast: nothing, end: (kind, medal) => ends.push(`${kind} ${medal}`) });
  if (zone !== "forest") {
    expect(trek.plot, `${zone}: jardín`).toHaveLength(BEDS);
    for (const bed of trek.plot!) { expect(bed.z).toBeGreaterThan(northEdge(level)); expect(bed.z).toBeLessThan(southEdge(level)); if (level.outside) expect(waterDistance(level.outside, bed.x, bed.z)).toBeGreaterThan(0.2); }
  }
  const go = (at: { x: number; z: number }) => { player.x = at.x + 0.3; player.z = at.z; trek.update(1 / 60); };
  const act = () => { const [option] = trek.options(); expect(option, trek.tracker ?? "").toBeTruthy(); option.run(); for (let i = 0; i < 160 && trek.busy; i++) trek.update(1 / 60); };
  const loose = trek as unknown as { marks: Array<{ x: number; z: number; done: boolean }>; step: number };
  // El jardín se hace tres veces: dos para llenarlo y una para regarlo.
  for (const kind of [...trek.kinds, ...(trek.plot ? ["garden", "garden"] as const : [])]) {
    const before = ends.length;
    expect(trek.start(kind), `${zone}: ${kind}`).toBe(true);
    trek.draw(1);
    for (let guard = 0; guard < 40 && trek.kind; guard++) {
      const next = kind === "seek" ? loose.marks[loose.step] : loose.marks.find((m) => !m.done) ?? trek.beacon!;
      go(next); if (trek.kind && kind !== "gather") act();
    }
    expect(ends.length, `${zone}: ${kind}`).toBe(before + 1);
    expect(ends.at(-1)).toBe(`${kind} 3`);
  }
  if (trek.plot) { expect(book.planted(zone)).toBe(BEDS); expect(trek.full).toBe(true); }
  expect(book.found(zone).length > 0).toBe(zone !== "forest");
  trek.dispose();
}, 60_000);

it("sin moverse no hay premio, y el detector avisa según la distancia", () => {
  const level = generateScenarioLevel("playa"), nav = new NavGrid(level.width, level.depth, levelColliders(level), undefined, level.centerZ), medals: number[] = [];
  expect(trekSpots(level, nav, 12)).toHaveLength(12);
  expect(gardenPlot(level, nav)).toEqual(gardenPlot(level, nav));
  const trek = new Expedition({ zone: "playa", level, nav, world: new THREE.Group(), builder: new Builder(true), mobile: true, player: { x: 900, z: 900, facing: 0 }, book: new ExpeditionBook(), busy: [], spraying: () => true, puff: nothing, sfx: nothing, toast: nothing, end: (_, medal) => medals.push(medal) });
  for (const kind of ["gather", "embers"] as const) { trek.start(kind); for (let t = 0; t <= TREK[kind].limit * 10 + 5; t++) trek.update(0.1); }
  expect(medals).toEqual([0, 0]);
  expect([warmth(2), warmth(10), warmth(40)]).toEqual(["¡quema!", "tibio", "frío"]);
  expect(trekMedal("gather", 9, 0)).toBe(2);
  expect([0, 2, 4].map((l) => trekSize("gather", l))).toEqual([7, 12, 16]); expect(trekSize("dig", 0)).toBe(TREK.dig.spots);
  expect(trekSpots(level, nav, 16)).toHaveLength(16); expect(trekMedal("embers", 4, 40, trekSize("embers", 0))).toBe(3);
  for (const id of Object.values(TREK_SUITS)) expect(findSuit(id)?.rack).toBe("brigada");
});

it.each(Object.keys(TREKS) as ScenarioId[])("%s: la pandilla cabe escondida, se la encuentra andando y sigue en fila", (zone) => {
  const level = generateScenarioLevel(zone), nav = new NavGrid(level.width, level.depth, levelColliders(level), undefined, level.centerZ);
  expect(hideSpots(level, nav, 6), zone).toHaveLength(6);
  const player = { ...level.playerStart, facing: 0 }, ends: string[] = []; let gone = 0;
  const kids = { make: () => new THREE.Group(), line: () => "", animate: nothing, clear: () => { gone++; } };
  const trek = new Expedition({ zone, level, nav, world: new THREE.Group(), builder: new Builder(true), mobile: true, player, book: new ExpeditionBook(), busy: [], kids, trust: () => 0, spraying: () => false, puff: nothing, sfx: nothing, toast: nothing, end: (kind, medal) => ends.push(`${kind} ${medal}`) });
  expect(trek.kinds).toContain("hide"); expect(trek.start("hide")).toBe(true);
  const { marks } = trek as unknown as { marks: Array<{ x: number; z: number; done: boolean }> }; expect(marks).toHaveLength(3);
  for (const m of [...marks]) {
    player.x = m.x + 0.8; player.z = m.z; trek.update(0.02); trek.draw(1); const [o] = trek.options(); expect(o?.label).toBe("¡Te vi!"); o.run(); for (let i = 0; i < 60; i++) trek.update(0.02);
    if (trek.kind) { for (let i = 0; i < 90; i++) { player.x += 0.1; trek.update(0.05); } expect(Math.hypot(m.x - player.x, m.z - player.z)).toBeLessThan(4); }
  }
  expect(ends).toEqual(["hide 3"]); expect(gone).toBeGreaterThan(0); trek.dispose();
});
