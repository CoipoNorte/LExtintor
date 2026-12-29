import * as THREE from "three";
import { expect, it } from "vitest";
import { Builder } from "../src/game/render/builder";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { type Hand, HOUSE, KitchenService, STOPS, TABLES } from "../src/game/sites/kitchenService";
import { siteOf } from "../src/game/sites";
import { MENUS } from "../src/game/sites/vendors";

const level = generateScenarioLevel("cocina", "cocina"), solids = levelColliders(level), nav = new NavGrid(level.width, level.depth, solids, undefined, level.centerZ);
const hand = (x: number, z: number): Hand => { const part = () => new THREE.Object3D(); return { x, z, vx: 0, vz: 0, facing: 0, rig: { root: part(), body: part(), armL: part(), armR: part(), head: part() } }; };
function open() {
  const said: string[] = [], group = new THREE.Group(), hands = new Map<string, Hand>();
  for (const f of siteOf("cocina", "cocina")!.folk) hands.set(f.name, hand(f.x, f.z));
  for (const t of TABLES) hands.set(t.name, hand(t.x, t.z));
  const service = new KitchenService({ group, builder: new Builder(true), find: (n) => hands.get(n), path: (a, b) => nav.path(a, b), say: (n, t) => said.push(`${n}: ${t}`), sound: () => {}, steam: () => {} });
  const run = (seconds: number, calm = true, busy: (n: string) => boolean = () => false, each?: () => void) => { for (let t = 0; t < seconds; t += 1 / 30) { service.update(1 / 30, calm, busy); for (const [n, h] of hands) service.pose(n, h); each?.(); } };
  return { service, hands, said, group, run };
}

it("cada puesto de trabajo se alcanza andando y no está dentro de un mueble", () => {
  for (const [name, at] of Object.entries(STOPS)) { expect(blocksPoint(solids, at.x, at.z, 0.22), name).toBe(false); expect(nav.path(STOPS.rest, at), name).toBeTruthy(); }
  for (const t of TABLES) { const p = { x: t.x - t.side * 0.4, z: t.z + 1.05 }; expect(blocksPoint(solids, p.x, p.z, 0.22), t.name).toBe(false); expect(level.furniture.some((f) => f.kind === "diner" && f.x === t.x && f.z === t.z)).toBe(true); }
});
it("en cinco minutos salen platos distintos, llegan a todas las mesas y nadie cruza paredes", () => {
  const { service, hands, said, run, group } = open(), tables = new Set<number>(); let inside = 0, most = 0;
  run(300, true, undefined, () => { service.state.tables.forEach((t) => tables.add(t)); most = Math.max(most, group.children.length); for (const w of service.workers) { const h = hands.get(w.name)!; if (blocksPoint(solids, h.x, h.z, 0.05)) inside++; } });
  expect(service.served.length).toBeGreaterThan(6); expect(new Set(service.served).size).toBe(HOUSE.length); expect(tables.size).toBe(TABLES.length);
  expect(inside).toBe(0); expect(most).toBeLessThan(14); expect(said.some((t) => t.includes("lomito"))).toBe(true);
  service.dispose(); expect(group.children.length).toBe(0);
});
it("con fuego se deja de servir, y a quien se le habla se queda quieto", () => {
  const { service, hands, run } = open(); run(20); const before = [...hands.values()].map((h) => [h.x, h.z]); run(10, false);
  expect([...hands.values()].map((h) => [h.x, h.z])).toEqual(before);
  const tizon = hands.get("Tizón")!, at = [tizon.x, tizon.z]; run(12, true, (n) => n === "Tizón"); expect([tizon.x, tizon.z]).toEqual(at); expect(service.served.length).toBeGreaterThanOrEqual(0);
});
it("Bruno y Canela tienen carta propia", () => { for (const n of ["Bruno Osorio", "Canela"]) expect(MENUS[n].dishes.length).toBe(3); });
