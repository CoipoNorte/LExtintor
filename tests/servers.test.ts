import { TOWER_FURNITURE } from "../src/game/furniture/towerFurniture";
import { LUXURY_FURNITURE } from "../src/game/furniture/towerLuxury";
import { SERVER_FURNITURE } from "../src/game/sites/serverFurniture";
import * as proofs from "../src/game/rules/proofs";
import * as THREE from "three";
import { expect, it } from "vitest";
import { Builder } from "../src/game/render/builder";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders, type SpawnPoint } from "../src/game/world/level";
import { checkScenarioClearance, checkScenarioNavigation, generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { SCENARIO_SERVERS } from "../src/game/world/scenarios";
import { groundLayers, siteOf } from "../src/game/sites";
import { LIVE, SiteLife } from "../src/game/sites/siteLife";
import { canExtinguish } from "../src/game/rules/extinguishers";

const level = generateScenarioLevel("servidores", "sala");
const site = siteOf("servidores", "sala")!;
const solids = levelColliders(level);
const { center } = SCENARIO_SERVERS;

it("los focos se alcanzan, la entrada es segura y hay extintor para todos", () => {
  const nav = checkScenarioNavigation(level);
  expect([nav.startClear, nav.unreachableSpawns]).toEqual([true, []]);
  expect(checkScenarioClearance(level).violations).toEqual([]);
  expect(level.spawns.length).toBeGreaterThanOrEqual(20);
  for (const s of level.spawns) {
    expect(Math.hypot(s.x - center.x, s.z - center.z), s.objectName).toBeGreaterThan(center.radius);
    expect(level.extinguisherStations.some((st) => canExtinguish(s.fireType, st.extinguisher)), s.fireType).toBe(true);
  }
});
it("vecinos, clientes, extintores y riesgos tienen sitio", () => {
  for (const p of [...center.rabbits, ...site.folk, ...level.npcSpots, ...level.extinguisherStations, level.playerStart]) expect(blocksPoint(solids, p.x, p.z, 0.3), JSON.stringify(p).slice(0, 80)).toBe(false);
  for (const h of site.plan.hazards) expect(Array.from({ length: 16 }, (_, i) => i * Math.PI / 8).some((a) => !blocksPoint(solids, h.x + Math.cos(a) * 0.9, h.z + Math.sin(a) * 0.9, 0.35)), h.id).toBe(true);
});
it("el suelo no se amontona", () => { expect(Math.max(...groundLayers(site.ground))).toBeLessThan(6); });

function setup() {
  let fires: Array<{ id: string; age: number; spawn: SpawnPoint }> = [];
  const player = { x: 0, z: 10 };
  const got = { points: 0 };
  const life = new SiteLife({
    level, player, group: new THREE.Group(), builder: new Builder(false), fires: () => fires, ignite: (spawn) => fires.push({ id: spawn.furnitureId, age: 0, spawn }),
    reward: (_t, _n, _x, _z, points) => { got.points += points; }, toast: () => {}, sound: () => {},
  }, site.plan, () => 0.4);
  const burn = (id: string) => fires.push({ id, age: 0, spawn: level.spawns.find((s) => s.furnitureId === id)! });
  const cut = (row: number) => { const f = level.furniture.find((o) => o.id === `dc-r${row}-breaker`)!; Object.assign(player, { x: f.x, z: f.z + 0.9 }); life.options(false).find((o) => o.id === `row-${row}`)!.run(); };
  life.begin(10);
  return { life, got, burn, cut, ids: () => fires.map((f) => f.id), out: () => { fires = []; } };
}
it("con corriente vuelve a prender; con su fila cortada, no", () => {
  const { life, burn, cut, ids, out, got } = setup();
  burn("dc-r2-bank-0"); life.update(0.1); out(); life.update(0.1);
  expect(life.alert()).toMatch(/Fila morada/);
  life.update(LIVE.back);
  expect(ids()).toEqual(["dc-r2-bank-0"]);
  life.update(0.1); cut(2); out(); life.update(0.1); life.update(LIVE.back * 2);
  expect([ids(), life.alert(), got.points]).toEqual([[], null, 20]);
  expect(life.allows(level.spawns.find((s) => s.furnitureId === "dc-r2-bank-1")!)).toBe(false);
  expect(life.finish()).toMatch(/filas cortadas a tiempo: 1/);
  expect(life.off.size, "tras la oleada vuelve la luz").toBe(0);
});
it("el calor pasa al vecino de fila, y cortar una fila sana cuesta puntos", () => {
  const { life, burn, cut, ids, got } = setup();
  burn("dc-r0-bank-0"); life.update(LIVE.spread + 0.1);
  expect(ids()).toEqual(["dc-r0-bank-0", "dc-r0-bank-1"]);
  cut(3);
  expect(got.points).toBe(-LIVE.fine);
});
it("cada fila tiene un interruptor de su color", () => {
  for (const f of level.furniture.filter((o) => o.kind === "breaker")) expect(level.furniture.filter((o) => o.kind === "serverbank" && o.variant === f.variant && o.z === f.z)).toHaveLength(3);
});
it("los muebles nuevos no pisan a los de la Torre", () => {
  const old = new Set([...Object.keys(TOWER_FURNITURE), ...Object.keys(LUXURY_FURNITURE)]);
  expect(Object.keys(SERVER_FURNITURE).filter((k) => old.has(k))).toEqual([]);
});

it("cada prueba tiene su mueble, se alcanza y se recoge una vez", () => {
  const { PROOFS: list } = proofs;
  const got = new Set<string>();
  const player = { x: 0, z: 10 };
  const life = new SiteLife({ level, player, group: new THREE.Group(), builder: new Builder(false), fires: () => [], ignite: () => {}, reward: () => {}, toast: () => {}, sound: () => {}, proofs: { has: (id) => got.has(id), add: (id) => got.add(id) } }, { ...site.plan, hazards: [] }, () => 0.4);
  for (const proof of list) {
    const f = level.furniture.find((o) => o.kind === proof.kind)!;
    const spot = Array.from({ length: 32 }, (_, i) => ({ a: (i % 16) * Math.PI / 8, r: i < 16 ? 1.1 : 1.6 })).map(({ a, r }) => ({ x: f.x + Math.cos(a) * r, z: f.z + Math.sin(a) * r }))
      .find((p) => !blocksPoint(solids, p.x, p.z, 0.3) && (Object.assign(player, p), life.options(true).some((o) => o.id === `proof-${proof.id}`)));
    expect(spot, proof.id).toBeTruthy();
    life.options(true).find((o) => o.id === `proof-${proof.id}`)!.run();
    expect(life.options(true).some((o) => o.id === `proof-${proof.id}`)).toBe(false);
  }
  expect(got.size).toBe(5);
});
