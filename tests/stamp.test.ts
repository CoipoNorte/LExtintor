import * as THREE from "three";
import { expect, it } from "vitest";
import { buildFurniture } from "../src/game/furniture/furniture";
import { Builder } from "../src/game/render/builder";
import { mergeSolid, standParts } from "../src/game/render/mergeSolid";
import type { FurnitureDef } from "../src/game/world/levelTypes";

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
