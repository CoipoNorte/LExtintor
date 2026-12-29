import * as THREE from "three";
import { expect, it } from "vitest";
import { plantFeet, treadHeight } from "../src/game/actors/footing";
import { archDeck } from "../src/game/world/surfaces";

const walker = (x: number, z: number, turn: number, height: (x: number, z: number) => number) => {
  const part = () => new THREE.Object3D(), rig = { root: part(), body: part(), footL: part(), footR: part() };
  rig.root.add(rig.body, rig.footL, rig.footR); rig.root.position.set(x, height(x, z), z); rig.root.rotation.y = turn;
  rig.footL.position.set(-0.09, 0.05, 0.12); rig.footR.position.set(0.09, 0.05, -0.12);
  return rig;
};
const bridge = (_x: number, z: number) => archDeck(Math.abs(z) / 3);

it("en llano no cambia nada", () => {
  const rig = walker(0, 0, 1, () => 0); plantFeet(rig, { height: () => 0 });
  expect([rig.footL.position.y, rig.footR.position.y, rig.body.position.y, rig.footL.rotation.x + 0]).toEqual([0.05, 0.05, 0, 0]);
});
it("en la cuesta de un puente cada pie queda a la altura de sus tablas y con su inclinación", () => {
  for (const turn of [0, 0.8, Math.PI / 2, 2.4, Math.PI]) {
    const rig = walker(0, 1.5, turn, bridge); plantFeet(rig, { height: bridge }); rig.root.updateMatrixWorld(true);
    for (const foot of [rig.footL, rig.footR]) { const p = foot.getWorldPosition(new THREE.Vector3()); expect(p.y - 0.05).toBeCloseTo(bridge(p.x, p.z), 5); }
  }
  // Se baja hacia +z: la punta apunta abajo; de vuelta, arriba.
  const down = walker(0, 1.5, 0, bridge), up = walker(0, 1.5, Math.PI, bridge); plantFeet(down, { height: bridge }); plantFeet(up, { height: bridge });
  expect(down.footL.rotation.x).toBeGreaterThan(0.2); expect(up.footL.rotation.x).toBeLessThan(-0.2);
});
it("no se estira hacia un borde alto, y en los peldaños pisa plano", () => {
  const log = (x: number) => Math.abs(x) < 0.05 ? 0.6 : 0, edge = walker(0, 0, 0, log); plantFeet(edge, { height: log });
  expect(edge.footL.position.y).toBe(0.05);
  expect([treadHeight(1.5), treadHeight(1), treadHeight(-0.9), treadHeight(-2)].map((n) => +n.toFixed(2))).toEqual([0, 0.24, 1.92, 1.92]);
});
