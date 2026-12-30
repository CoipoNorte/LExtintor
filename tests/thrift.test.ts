import * as THREE from "three";
import { expect, it } from "vitest";
import { ball, dish, measure, tube } from "../src/game/render/thrift";

/** Área, volumen y caja: con las tres iguales, la superficie es la misma. */
function shape(g: THREE.BufferGeometry) {
  const p = g.attributes.position, n = g.attributes.normal, at = (i: number, a = p) => new THREE.Vector3(a.getX(i), a.getY(i), a.getZ(i));
  let area = 0, volume = 0, wrong = 0;
  for (let i = 0; i < g.index!.count; i += 3) {
    const v = [0, 1, 2].map((k) => g.index!.getX(i + k)), [a, b, c] = v.map((k) => at(k)), face = b.clone().sub(a).cross(c.clone().sub(a));
    area += face.length() / 2; volume += a.dot(b.clone().cross(c)) / 6;
    if (face.length() > 1e-7 && v.some((k) => at(k, n).dot(face) <= 0)) wrong++;
  }
  g.computeBoundingBox();
  return { area, volume, box: [...g.boundingBox!.min.toArray(), ...g.boundingBox!.max.toArray()], wrong, points: p.count };
}
const same = (mine: THREE.BufferGeometry, real: THREE.BufferGeometry) => {
  const [a, b] = [shape(mine), shape(real)];
  expect(a.area).toBeCloseTo(b.area, 4); expect(a.volume).toBeCloseTo(b.volume, 4); a.box.forEach((v, i) => expect(v).toBeCloseTo(b.box[i], 5));
  expect(a.wrong, "caras al revés").toBe(0); expect(a.points).toBeLessThan(b.points * 0.85);
};
it.each([[0.5, 0.5, 1, 14, false], [0.2, 0.4, 0.7, 7, false], [0, 0.3, 1.1, 5, false], [0.3, 0, 0.6, 8, false], [0.02, 0.028, 0.5, 4, true]])("cilindro %s/%s alto %s de %s lados", (t, b, h, n, open) => same(tube(t, b, h, n, open), new THREE.CylinderGeometry(t, b, h, n, 1, open)));
it.each([[14, 10], [7, 5], [5, 3]])("esfera de %s por %s", (a, r) => same(ball(0.5, a, r), new THREE.SphereGeometry(0.5, a, r)));
it("la medida de la parcela es la de siempre", () => {
  const g = tube(0.2, 0.6, 1.4, 9).translate(3, -2, 5), mine = g.clone(); g.computeBoundingSphere(); measure(mine);
  expect(mine.boundingSphere!.radius).toBeCloseTo(g.boundingSphere!.radius, 5); expect(mine.boundingSphere!.center.distanceTo(g.boundingSphere!.center)).toBeLessThan(1e-5);
});

it("el disco en anillos cubre su círculo y mira hacia arriba", () => {
  const g = dish(4, 24), p = g.attributes.position, at = (k: number) => new THREE.Vector3().fromBufferAttribute(p, g.index!.getX(k));
  let area = 0;
  for (let k = 0; k < g.index!.count; k += 3) { const n = at(k + 1).sub(at(k)).cross(at(k + 2).sub(at(k))); expect(n.y).toBeGreaterThan(0); area += n.y / 2; }
  expect(area).toBeCloseTo(Math.PI / 4, 1);
});
