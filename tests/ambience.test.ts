import * as THREE from "three";
import { expect, it } from "vitest";
import { blendNormals, boneTail } from "../src/game/look/body";
import { defaultAmbience, EFFECTS, lighter, preset, presetOf, PRESETS } from "../src/game/look/prefs";

it("las recetas se reconocen y bajan por escalones hasta lo mínimo", () => {
  for (const { id } of PRESETS) expect(presetOf(preset(id))).toBe(id);
  expect(EFFECTS.length + 1).toBe(12);
  const steps = [defaultAmbience(false)];
  for (let next = lighter(steps[0]); next; next = lighter(next)) steps.push(next);
  expect(steps.map(presetOf)).toEqual(["nice", "light", "off"]);
});
it("la malla esculpida deja normales unitarias y la cola pesa siempre 1", () => {
  const ball = new THREE.SphereGeometry(0.2, 16, 12);
  const n = blendNormals(ball); const v = new THREE.Vector3();
  for (let i = 0; i < n.count; i++) expect(v.fromBufferAttribute(n, i).length()).toBeCloseTo(1, 3);
  const path = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(0, 0.1, -0.3), new THREE.Vector3(0, 0.3, -0.4)]);
  const { mesh, bones } = boneTail(new THREE.TubeGeometry(path, 20, 0.03, 8), new THREE.MeshToonMaterial(), path);
  const w = mesh.geometry.attributes.skinWeight;
  for (let i = 0; i < w.count; i++) expect(w.getX(i) + w.getY(i)).toBeCloseTo(1, 5);
  expect(bones).toHaveLength(5);
});
