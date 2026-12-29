import { expect, it } from "vitest";
import "../src/game/world/scenarioLevel";
import * as THREE from "three";
import { covers } from "../src/game/render/seeThrough";
import { heightOf, seat, setRelief, sink, standAt, withRelief, HOIST } from "../src/game/look/relief";
import { DAM_OUT, DAM_RELIEF } from "../src/game/sites/damWorld";

const h = (x: number, z: number) => heightOf(DAM_RELIEF, x, z);
it("se sube río arriba: la vega abajo, el prado a media ladera y el lago en lo alto", () => {
  expect(h(-14, 50)).toBeCloseTo(0, 1);
  expect(h(-34, 14)).toBeCloseTo(3, 0);
  expect(h(-11, -14)).toBeCloseTo(6, 1);
  const { x, z, r } = DAM_OUT.map.lake;
  for (let a = 0; a < 6.3; a += 0.4) expect(h(x + Math.cos(a) * r, z + Math.sin(a) * r), "el lago está a nivel").toBeCloseTo(11, 1);
});
it("todos los senderos tienen una cuesta que se puede caminar", () => {
  for (const path of DAM_OUT.map.paths) for (let i = 1; i < path.length; i++) {
    const [a, b] = [path[i - 1], path[i]], n = 20;
    for (let k = 0; k < n; k++) {
      const at = (t: number) => h(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
      expect(Math.abs(at((k + 1) / n) - at(k / n)) / (Math.hypot(b[0] - a[0], b[1] - a[1]) / n), JSON.stringify([a, b])).toBeLessThan(0.75);
    }
  }
});

it("un cuerpo sube entero y vuelve a su sitio después de dibujar", () => {
  setRelief(DAM_RELIEF); standAt(-14, 50);
  const actors = new THREE.Group(), body = new THREE.Group(), land = new THREE.Mesh(); actors.add(body, land); body.position.set(-34, 0.2, -30); actors.updateMatrixWorld(true);
  withRelief(true, () => { actors.updateMatrixWorld(); expect(body.position.y).toBeCloseTo(HOIST + 0.2 + h(-34, -30) - h(-14, 50), 4); expect(land.position.y).toBe(0); }, [actors]);
  expect([body.position.y, +body.matrixWorld.elements[13].toFixed(4)]).toEqual([0.2, 0.2]);
  setRelief(null);
});
it("una casa en la ladera queda recta y sin aire debajo", () => {
  const box = new THREE.Box3(new THREE.Vector3(18, 0, 36.4), new THREE.Vector3(23, 3, 40.4)), at = seat(DAM_RELIEF, box, "home")!, p = new THREE.BufferAttribute(new Float32Array([18, 0, 36.4, 23, 0, 40.4, 20, 3, 38]), 3);
  sink(DAM_RELIEF, p, at);
  const real = [0, 1, 2].map((i) => p.getY(i) + h(p.getX(i), p.getZ(i)));
  expect(real[0]).toBeCloseTo(at, 4); expect(real[1]).toBeCloseTo(at, 4); expect(real[2]).toBeCloseTo(at + 3, 4);
  for (const [x, z] of [[18, 36.4], [23, 40.4]]) expect(at).toBeLessThanOrEqual(h(x, z) + 1e-6);
});
it("sobre la coronación la represa no tapa a nadie; al pie, por detrás, sí", () => {
  const box = new THREE.Box3(new THREE.Vector3(-8, 0, -23), new THREE.Vector3(24, 5.7, -21.4)), up = seat(DAM_RELIEF, box, "dam")!;
  box.min.y += up; box.max.y += up;
  const dir = new THREE.Vector3(0.55, 0.65, 0.55).normalize(), item = { boxes: [box], bound: box };
  for (const x of [-4, 4, 12, 20]) expect(covers(item, { x, y: h(x, -25.9), z: -25.9 }, dir, 40, undefined, 2), `x ${x}`).toBe(false);
  expect(covers(item, { x: 4, y: up, z: -25.9 }, dir, 40, undefined, 2)).toBe(true);
});
