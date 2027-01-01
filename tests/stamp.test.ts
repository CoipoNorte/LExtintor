import * as THREE from "three";
import { expect, it } from "vitest";
import { buildFurniture } from "../src/game/furniture/furniture";
import { treeFruit } from "../src/game/furniture/landFurniture";
import { GIANT_KINDS, Giants } from "../src/game/furniture/wildFurniture";
import { Builder } from "../src/game/render/builder";
import { mergeSolid, standParts } from "../src/game/render/mergeSolid";
import type { FurnitureDef } from "../src/game/world/levelTypes";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";

const tree = (id: string, x: number, variant = 10): FurnitureDef => ({ id, kind: "tree", x, z: 0, w: 1, d: 1, h: 3, rot: 0, room: 0, burnable: false, variant });
it("un árbol de molde es una sola pieza, guarda la veta de la corteza y separa copa de tronco", () => {
  const b = new Builder(true), g = new THREE.Group(), meshes: THREE.Mesh[] = [];
  for (let i = 0; i < 12; i++) buildFurniture(b, g, tree(`t${i}`, i * 4, 11), 3);
  g.updateMatrixWorld(true); g.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
  expect(meshes).toHaveLength(12);
  expect(new Set(meshes.map((m) => m.geometry)).size).toBeLessThan(4);
  const look = mergeSolid(meshes)!.attributes.aLook;
  expect(look.array).toContain(2); expect(look.array).toContain(0);
  const parts = standParts(meshes[0].geometry, meshes[0].matrixWorld, 1)!;
  expect(parts.length).toBeGreaterThan(3); expect(Math.min(...parts.map((p) => p.min.y))).toBeGreaterThan(0.5);
  expect(standParts(new THREE.BoxGeometry(), new THREE.Matrix4(), 0)).toBeUndefined();
});
it("la veta sale en las mismas especies que antes: el molde ni la quita ni la inventa", () => {
  const bark = [10, 11, 12, 13, 14, 15, 16, 17].map((variant) => {
    const b = new Builder(true), g = new THREE.Group(), meshes: THREE.Mesh[] = [];
    buildFurniture(b, g, tree("t", 0, variant), 3); g.updateMatrixWorld(true); g.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); });
    return meshes.some((m) => !!m.geometry.attributes.aLook);
  });
  // Solo los troncos pardos: peumo, espino y litre. Los grises van lisos.
  expect(bark).toEqual([false, true, false, true, false, false, false, true]);
});
it("los árboles corrientes también salen de molde, y su copa enseña la fruta que se cosecha", () => {
  const b = new Builder(true), g = new THREE.Group(), byFruit = new Map<THREE.BufferGeometry, Set<number | null>>();
  let pieces = 0;
  for (let i = 0; i < 200; i++) {
    const f = { ...tree(`c${i}`, i * 4, i % 4), w: 0.75 + (i % 10) * 0.045, h: 2.5 + (i % 7) * 0.2 }, from = g.children.length;
    buildFurniture(b, g, f, 3);
    g.children[from].traverse((o) => { if (o instanceof THREE.Mesh) { pieces++; const seen = byFruit.get(o.geometry) ?? new Set(); byFruit.set(o.geometry, seen.add(treeFruit(f, 3))); } });
  }
  expect(pieces).toBe(200);
  expect(byFruit.size).toBeLessThan(110);
  for (const seen of byFruit.values()) expect(seen.size).toBe(1);
});
it("los gigantes de la Reserva comparten molde sin perder su talla ni su especie", () => {
  const level = generateScenarioLevel("reserva"), defs = level.furniture.filter((f) => GIANT_KINDS.has(f.kind));
  const { trees } = new Giants(new Builder(true), new THREE.Group(), level, true), kinds = new Map<THREE.BufferGeometry, string>();
  expect(trees).toHaveLength(defs.length);
  for (const { mesh, f } of trees) {
    expect(kinds.get(mesh.geometry) ?? f.kind).toBe(f.kind); kinds.set(mesh.geometry, f.kind);
    for (const k of [mesh.scale.x, mesh.scale.y]) expect(Math.abs(k - 1)).toBeLessThan(0.07);
  }
  expect(kinds.size).toBeLessThan(50);
  expect(new Set(trees.map(({ mesh }) => mesh.rotation.y)).size).toBe(trees.length);
});
