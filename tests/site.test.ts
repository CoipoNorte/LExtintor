import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { Builder } from "../src/game/render/builder";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders, type SpawnPoint } from "../src/game/world/level";
import { checkScenarioClearance, checkScenarioNavigation, generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { SCENARIO_GAS } from "../src/game/world/scenarios";
import { siteOf } from "../src/game/sites";
import { SITE_FURNITURE } from "../src/game/sites/siteFurniture";
import { SiteLife, SPILL, waveAfter } from "../src/game/sites/siteLife";
import { canExtinguish } from "../src/game/rules/extinguishers";

const level = generateScenarioLevel("gasolinera");
const site = siteOf("gasolinera")!;
const solids = levelColliders(level);
const { center } = SCENARIO_GAS;
const fromCenter = (p: { x: number; z: number }) => Math.hypot(p.x - center.x, p.z - center.z);

describe("mapa de la Gasolinera", () => {
  it("todos los focos se alcanzan y ninguno nace en la plaza", () => {
    const nav = checkScenarioNavigation(level);
    expect(nav.startClear).toBe(true);
    expect(nav.unreachableSpawns).toEqual([]);
    expect(level.spawns.length).toBeGreaterThanOrEqual(20);
    expect(new Set(level.spawns.map((s) => s.fireType))).toEqual(new Set(["A", "B", "C"]));
    expect(level.spawns.filter((s) => s.fireType === "B").length, "lo principal es el combustible").toBeGreaterThan(level.spawns.length / 3);
    for (const s of level.spawns) expect(fromCenter(s), s.objectName).toBeGreaterThan(center.radius);
  });

  it("los pasillos no aprietan", () => {
    for (const wing of ["tienda", "taller"]) expect(checkScenarioClearance(generateScenarioLevel("gasolinera", wing), 1.1).violations).toEqual([]);
  });

  it("vecinos, clientes, riesgos y extintores tienen sitio libre", () => {
    const { hazards, spills } = site.plan;
    const spots = [...center.rabbits.map((r) => ({ ...r, id: r.name })), ...site.folk.map((f) => ({ ...f, id: f.name })), ...level.npcSpots, ...level.extinguisherStations];
    for (const p of spots) expect(blocksPoint(solids, p.x, p.z, 0.3), p.id).toBe(false);
    // A cada riesgo se llega: hay sitio de pie a su alrededor.
    for (const h of hazards) expect(Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).some((a) => !blocksPoint(solids, h.x + Math.cos(a) * 0.9, h.z + Math.sin(a) * 0.9, 0.34)), h.id).toBe(true);
    for (const s of spills) expect(blocksPoint(solids, s.x, s.z, 0.1), `derrame ${s.x}, ${s.z}`).toBe(false);
  });

  it("hay un extintor para cada fuego, en el mapa y con el bombero", () => {
    for (const s of level.spawns) {
      expect(level.extinguisherStations.some((st) => canExtinguish(s.fireType, st.extinguisher))).toBe(true);
      expect(SCENARIO_GAS.extinguishers.some((e) => canExtinguish(s.fireType, e))).toBe(true);
    }
  });

  it("todos los muebles nuevos se dibujan", () => {
    const builder = new Builder(false);
    for (const [kind, build] of Object.entries(SITE_FURNITURE)) {
      const f = [level, ...["tienda", "taller"].map((wing) => generateScenarioLevel("gasolinera", wing))].flatMap((l) => l.furniture).find((item) => item.kind === kind);
      expect(f, `${kind} está en el mapa`).toBeDefined();
      const g = new THREE.Group();
      build(builder, g, f!);
      expect(g.children.length, kind).toBeGreaterThan(1);
    }
  });
});

function setup() {
  const fires: Array<{ id: string; age: number; spawn: SpawnPoint }> = [];
  const player = { x: 0, z: 8 };
  const got = { points: 0, seconds: 0 };
  const life = new SiteLife({
    level, player, group: new THREE.Group(), builder: new Builder(false), fires: () => fires,
    ignite: (spawn) => fires.push({ id: spawn.furnitureId, age: 0, spawn }),
    reward: (_t, _n, _x, _z, points, seconds) => { got.points += points; got.seconds += seconds; },
    toast: () => {}, sound: () => {},
  }, site.plan, () => 0.4);
  const at = (p: { x: number; z: number }) => Object.assign(player, { x: p.x, z: p.z });
  const use = (id: string, calm = false) => { const o = life.options(calm).find((item) => item.id.startsWith(id)); if (!o) throw new Error(`no se ofrece ${id}`); o.run(); };
  const find = (kind: string) => level.furniture.find((f) => f.kind === kind)!;
  return { life, fires, got, at, use, find };
}

describe("ronda de riesgos, derrame y parada", () => {
  it("cada riesgo corregido quita un foco, sin dejar la oleada vacía", () => {
    const { life, at, use, got } = setup();
    expect(life.left).toBe(site.plan.perRound);
    for (const h of [...life.hazards]) { at(h); use(`risk-${h.id}`, true); }
    expect(life.left).toBe(0);
    expect(life.tracker()).toBeNull();
    expect(got.points).toBe(15 * site.plan.perRound);
    expect(life.begin(10)).toBe(4);
    expect(waveAfter(4, 9)).toBe(4);
    expect(waveAfter(30, 6)).toBe(24);
  });

  it("la siguiente ronda trae otros riesgos", () => {
    const { life } = setup();
    const before = life.hazards.map((h) => h.id).sort();
    life.newRound();
    expect(life.hazards.map((h) => h.id).sort()).not.toEqual(before);
  });

  it("el derrame crece, se frena con arena y suma tiempo", () => {
    const { life, at, use, find, got } = setup();
    life.begin(10);
    life.update(SPILL.first + 0.1);
    const spill = life.spill!;
    const small = spill.r;
    life.update(5);
    expect(spill.r).toBeGreaterThan(small);
    expect(life.alert()).toMatch(/arena/);
    at(spill);
    expect(life.options(false).some((o) => o.id === "sand-drop"), "sin arena no se puede").toBe(false);
    at(find("sandbin")); use("sand-");
    at(spill); use("sand-drop");
    expect(life.spill).toBeNull();
    expect(got.seconds).toBe(8);
    expect(life.finish()).toMatch(/derrames contenidos: 1 de 1/);
  });

  it("si el fuego llega al charco, salta a otro sitio", () => {
    const { life, fires } = setup();
    life.begin(10);
    life.update(SPILL.first + 0.1);
    const { x, z } = life.spill!;
    fires.push({ id: "prueba", age: 1, spawn: { ...level.spawns[0], x: x + 1, z } });
    life.update(0.1);
    expect(life.spill).toBeNull();
    expect(fires.length).toBeGreaterThan(1);
  });

  it("la parada de emergencia corta los surtidores y no deja nacer derrames", () => {
    const { life, at, use, find } = setup();
    const pump = level.spawns.find((s) => s.furnitureId === find("pump").id)!;
    life.begin(10);
    expect(life.allows(pump)).toBe(true);
    at(find("estop")); use("cut-");
    expect(life.allows(pump)).toBe(false);
    life.update(60);
    expect(life.spill).toBeNull();
    expect(life.finish()).toMatch(/parada de emergencia: sí/);
    expect(life.allows(pump), "en calma vuelve la corriente").toBe(true);
  });
});
