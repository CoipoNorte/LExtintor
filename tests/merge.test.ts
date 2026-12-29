import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { expect, it } from "vitest";
import { mergeSolid } from "../src/game/render/mergeSolid";

it("unir directo da lo mismo que clonar y fusionar", () => {
  const meshes = [new THREE.BoxGeometry(1, 2, 3), new THREE.SphereGeometry(0.5, 8, 6), new THREE.TorusGeometry(1, 0.2, 5, 9)].map((geometry, i) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color: ["#ff0000", "#33aa55", "#1122cc"][i] }));
    mesh.position.set(i, i * 2, -i);
    mesh.rotation.set(i * 0.4, 0.3, i);
    mesh.scale.set(1, 1 + i * 0.5, 0.7);
    mesh.updateMatrixWorld(true);
    return mesh;
  });
  const old = mergeGeometries(meshes.map((mesh) => { const g = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld); g.deleteAttribute("uv"); return g; }))!;
  const now = mergeSolid(meshes)!;
  for (const name of ["position", "normal"]) {
    const [a, b] = [old.attributes[name].array, now.attributes[name].array];
    expect(b.length).toBe(a.length);
    for (let i = 0; i < a.length; i++) expect(Math.abs(a[i] - b[i])).toBeLessThan(1e-4);
  }
  expect([...now.index!.array]).toEqual([...old.index!.array]);
  expect(mergeSolid([])).toBeNull();
});
