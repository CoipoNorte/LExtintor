import * as THREE from "three";
import { expect, it, vi } from "vitest";
import { Builder } from "../src/game/render/builder";
import { createHero } from "../src/game/actors/hero";
import { levelColliders } from "../src/game/world/level";
import { NavGrid } from "../src/game/world/navgrid";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import type { ScenarioId } from "../src/game/world/scenarios";
import { buoysOf, depthAt, lapLength, lapMedal, WATER, WaterPlay, wetBlocks } from "../src/game/rules/waterPlay";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
const nothing = () => undefined;
const world = (id: ScenarioId) => {
  const level = generateScenarioLevel(id), player = { x: 0, z: 0, vx: 0, vz: 0, facing: 0 }, colliders = levelColliders(level), told: string[] = [], laps: number[] = [];
  let litter = 9;
  const wet = wetBlocks(level);
  const water = new WaterPlay({ level, world: new THREE.Group(), builder: new Builder(true), mobile: true, player, colliders: () => colliders, land: (x, z) => ({ x, z }), splash: nothing, sfx: nothing, toast: (t) => told.push(t), play: (g) => told.push(g), lap: (m) => laps.push(m), ducks: (n) => told.push(`patos ${n}`), reach: () => true, litter: (left) => { litter = left; } });
  return { level, player, water, wet, told, laps, left: () => litter };
};
it.each(["playa", "represa", "reserva"] as ScenarioId[])("%s: se entra nadando, se rema, se da la vuelta a las boyas y se vuelve", (id) => {
  const { level, player, water, wet, laps } = world(id);
  expect(wet.size).toBeGreaterThan(4);
  const buoys = buoysOf(level);
  expect(buoys.length).toBeGreaterThanOrEqual(5);
  // Boya a boya hay paso libre, a nado y en kayak.
  for (const mode of ["swim", "kayak"] as const) for (const [i, b] of buoys.entries()) {
    const n = buoys[(i + 1) % buoys.length];
    water.mode = mode;
    for (let k = 0; k <= 20; k++) expect(water.free(b.x + (n.x - b.x) * k / 20, b.z + (n.z - b.z) * k / 20, 0.3), `${id} ${mode} boya ${i} tramo ${k}`).toBe(true);
  }
  water.mode = null;
  const boats = (water as unknown as { boats: Array<{ x: number; z: number }> }).boats;
  expect(boats.length).toBe(2);
  for (const b of boats) { expect(depthAt(level, b.x, b.z)).toBeLessThan(0); expect(Math.abs(b.x)).toBeLessThan(level.width / 2); }
  // Subir al kayak lo deja a flote.
  Object.assign(player, { x: boats[0].x + 0.8, z: boats[0].z });
  water.options().find((o) => o.label === "Subir al kayak")!.run();
  expect(water.mode).toBe("kayak");
  expect(depthAt(level, player.x, player.z)).toBeGreaterThan(WATER.draft);
  // Una vuelta remando al paso normal da medalla.
  Object.assign(player, buoys[0]);
  water.options().find((o) => o.id === "agua-boyas")!.run();
  const step = 3.9 * WATER.pace.kayak * 0.85 / 60;
  for (let i = 1; i <= buoys.length; i++) for (let t = 0; t < 4000 && !(laps.length || Math.hypot(buoys[i % buoys.length].x - player.x, buoys[i % buoys.length].z - player.z) < 1); t++) {
    const g = buoys[i % buoys.length], d = Math.hypot(g.x - player.x, g.z - player.z);
    player.x += (g.x - player.x) / d * step; player.z += (g.z - player.z) / d * step; water.update(1 / 60); water.draw(1 / 60, t / 60);
  }
  expect(laps).toEqual([3]);
  expect(water.options().some((o) => o.id === "agua-bajar")).toBe(true);
  water.dispose();
}, 60_000);

it("nadar: se entra y se sale solo por la orilla, con chaleco, y la basura se acaba", () => {
  const { level, player, water, told, left } = world("playa"), rig = createHero(true, "fox");
  Object.assign(player, { x: 2, z: -24 }); water.update(1 / 60); water.pose(rig, 1 / 60, 0);
  expect(water.mode).toBe("swim");
  expect(rig.body.children.includes((water as unknown as { vest: THREE.Object3D }).vest)).toBe(true);
  for (const item of [...(water as unknown as { trash: Array<{ x: number; z: number }> }).trash]) { Object.assign(player, { x: item.x, z: item.z }); water.update(1 / 60); }
  expect(left()).toBe(0);
  const flag = (water as unknown as { flag: { x: number; z: number } }).flag;
  Object.assign(player, { x: flag.x, z: flag.z }); water.options().find((o) => o.id === "agua-bucear")!.run();
  expect(told).toContain("dive");
  expect(water.free(flag.x, flag.z, 0.3)).toBe(true);
  Object.assign(player, { x: 2, z: -8 }); water.update(1 / 60); water.pose(rig, 1 / 60, 0);
  expect(water.mode).toBeNull();
  expect(water.free(2, -8, 0.3)).toBeUndefined();
  expect(depthAt(level, 2, -8)).toBeLessThan(0);
  expect(lapMedal("swim", lapLength(buoysOf(level)), 119)).toBeLessThan(3);
});

it("todas las zonas con laguna grande tienen dos kayaks a los que se llega andando", () => {
  const zones = ["gasolinera", "cocina", "servidores", "fundidora", "laboratorio", "playa", "represa", "reserva"] as ScenarioId[], out: Record<string, number> = {};
  for (const id of zones) {
    const level = generateScenarioLevel(id), colliders = levelColliders(level), nav = new NavGrid(level.width, level.depth, colliders, undefined, level.centerZ);
    if (!buoysOf(level).length) { out[id] = -1; continue; }
    const water = new WaterPlay({ level, world: new THREE.Group(), builder: new Builder(true), mobile: true, player: { x: 0, z: 0, vx: 0, vz: 0, facing: 0 }, colliders: () => colliders, land: (x, z) => nav.nearestFree(x, z), splash: nothing, sfx: nothing, toast: nothing, play: nothing, lap: nothing, ducks: nothing, litter: nothing,
      reach: (x, z) => { const at = nav.nearestFree(x, z); return !!at && Math.hypot(at.x - x, at.z - z) < 0.9 && !!nav.path(level.playerStart, at); } });
    const boats = (water as unknown as { boats: Array<{ x: number; z: number }> }).boats;
    for (const b of boats) { const at = nav.nearestFree(b.x, b.z); expect(!!at && Math.hypot(at.x - b.x, at.z - b.z) < WATER.near && !!nav.path(level.playerStart, at), id).toBe(true); }
    out[id] = boats.length;
  }
  expect(Object.entries(out).filter(([, n]) => n !== 2 && n !== -1), JSON.stringify(out)).toEqual([]);
  expect(Object.values(out).filter((n) => n === 2).length, JSON.stringify(out)).toBeGreaterThanOrEqual(6);
}, 60_000);
