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
it("la malla esculpida es rápida con muchos vértices y se parece a comparar todos con todos", () => {
  const two = (n: number) => {
    const parts = [0, 0.16].map((x) => new THREE.SphereGeometry(0.12, n, n).translate(x, 0, 0));
    const g = new THREE.BufferGeometry();
    for (const name of ["position", "normal"]) g.setAttribute(name, new THREE.Float32BufferAttribute(parts.flatMap((p) => [...p.attributes[name].array]), 3));
    return g;
  };
  // Referencia exacta, en una malla pequeña.
  const g = two(20); const fast = blendNormals(g); const { position: p, normal: n } = g.attributes;
  const [a, b, m, sum] = Array.from({ length: 4 }, () => new THREE.Vector3());
  let worst = 0; let total = 0;
  for (let i = 0; i < p.count; i++) {
    a.fromBufferAttribute(p, i); m.fromBufferAttribute(n, i); sum.set(0, 0, 0);
    for (let j = 0; j < p.count; j++) {
      const far = b.fromBufferAttribute(p, j).distanceTo(a);
      if (far < 0.055 && b.fromBufferAttribute(n, j).dot(m) >= 0) sum.addScaledVector(b, (1 - far / 0.055) ** 2);
    }
    const angle = sum.angleTo(b.fromBufferAttribute(fast, i)) * 180 / Math.PI;
    worst = Math.max(worst, angle); total += angle;
  }
  console.log(JSON.stringify({ media: total / p.count, peor: worst }));
  expect(total / p.count).toBeLessThan(4);
  // Con nueve veces más vértices, comparar todos con todos costaría 81 veces más. Se mide el crecimiento, no los segundos del equipo.
  const cost = (size: number) => { const mesh = two(size); return Math.min(...[0, 1, 2].map(() => { const start = performance.now(); blendNormals(mesh); return performance.now() - start; })); };
  cost(50);
  expect(cost(150) / cost(50)).toBeLessThan(60);
});

it("el contorno del personaje va aparte: apagado de serie y sin perderse al cambiar de receta", () => {
  expect(defaultAmbience(false).contour).toBe(false);
  expect(lighter(preset("full", "cine", true))?.contour).toBe(true);
  expect(presetOf(preset("nice", "cine", true))).toBe("nice");
});
