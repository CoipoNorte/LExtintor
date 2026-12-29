import * as THREE from "three";
import { expect, it } from "vitest";
import { Builder } from "../src/game/render/builder";
import { Ride } from "../src/game/rules/ride";
import { turnOutside } from "../src/game/sites/outFurniture";
import { buildVibe, vibeNamed } from "../src/game/sites/vibe";

const fair = (label: string) => {
  const { w, d, h, index } = vibeNamed(label), root = new THREE.Group(), spinners: THREE.Object3D[] = [];
  buildVibe(new Builder(), root, { id: "x", kind: "vibe", x: 0, z: 0, w, d, h, rot: 0, room: 0, burnable: false, variant: index });
  root.traverse((o) => { if (o.userData.spin) spinners.push(o); });
  return { spinners, group: spinners.find((o) => o.userData.ride)! };
};
it("la noria sube a quien monta, lo lleva derecho y lo deja abajo", () => {
  const { spinners, group } = fair("Noria"), ride = new Ride(group, { x: 0, z: 1.5 });
  const low = ride.at().y, ys: number[] = [];
  expect(low).toBeLessThan(1.1);
  while (ride.laps < 1) { turnOutside(spinners, 0, 0.05); expect(ride.update(0.05)).toBe(false); const p = ride.at(); ys.push(p.y); expect(Math.abs(p.facing)).toBeLessThan(0.01); }
  expect(Math.max(...ys) - low).toBeGreaterThan(4);
  // Pedir bajarse a media altura no suelta desde el aire.
  for (let i = 0; i < 200; i++) { turnOutside(spinners, 0, 0.05); ride.update(0.05); }
  expect(ride.at().y).toBeGreaterThan(2);
  ride.leaving = true;
  let wait = 0, down = false;
  while (!down && wait < 30) { turnOutside(spinners, 0, 0.05); down = ride.update(0.05); wait += 0.05; }
  expect(down).toBe(true); expect(wait).toBeLessThan(6); expect(ride.at().y).toBeLessThan(low + 0.35);
});
it("el carrusel lleva mirando hacia donde se avanza y devuelve su techo", () => {
  const { spinners, group } = fair("Carrusel"), roof: THREE.Mesh[] = [];
  group.traverse((o) => { if (o.userData.canopy) o.traverse((m) => { if (m instanceof THREE.Mesh) roof.push(m); }); });
  const before = roof.map((m) => m.material), ride = new Ride(group, { x: 0, z: 2.4 });
  expect(roof.length).toBeGreaterThan(5); expect(roof.every((m, i) => m.material !== before[i])).toBe(true);
  for (let i = 0; i < 40; i++) {
    const a = ride.at(); turnOutside(spinners, 0, 0.1); ride.update(0.1); const b = ride.at();
    const way = Math.atan2(b.x - a.x, b.z - a.z); expect(Math.cos(way - b.facing)).toBeGreaterThan(0.95);
  }
  ride.end(); expect(roof.map((m) => m.material)).toEqual(before);
});
