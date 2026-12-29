import { expect, it } from "vitest";
import * as THREE from "three";
import { createRabbit } from "../src/game/actors/npc";
import { PhotoCall, POSE } from "../src/game/actors/posing";
import { SnapCam } from "../src/game/render/snapCam";

it("al pedir atención miran, sonríen y posan 3 s, y después siguen como estaban", () => {
  const people = [{ x: 0, z: 4, facing: 0, rig: createRabbit(true) }, { x: 1, z: 4, facing: 2, rig: createRabbit(true) }, { x: 0, z: 40, facing: 1, rig: createRabbit(true) }];
  const eye = { x: 0, z: 0 };
  const call = new PhotoCall(people, eye);
  expect(call.size).toBe(2);
  expect(call.poseOf(people[0])).not.toBe(call.poseOf(people[1]));
  call.step(1.5, eye);
  people[0].x = 3;
  for (const p of people) { call.hold(p); call.apply(p, p.rig, 1.5); }
  expect(people[0].x).toBe(0);
  expect(Math.cos(people[0].facing)).toBeCloseTo(-1);
  expect(people[0].rig.root.getObjectByName("grin")!.visible).toBe(true);
  expect(people[2].facing).toBe(1);
  call.step(POSE.time + POSE.out - 1.5, eye);
  expect(call.over).toBe(true);
  call.release((p) => p.rig);
  expect(people.map((p) => p.facing)).toEqual([0, 2, 1]);
  expect(people[0].rig.root.getObjectByName("grin")!.visible).toBe(false);
});
it("con la cámara, adelante es hacia donde se mira", () => {
  const cam = new SnapCam(Math.PI / 2), right = new THREE.Vector3(), ahead = new THREE.Vector3();
  cam.axes(right, ahead);
  expect([ahead.x, ahead.z].map(Math.round)).toEqual([1, 0]);
  cam.place({ x: 0, z: 0 }, 0, null);
  expect(right.dot(new THREE.Vector3(1, 0, 0).applyQuaternion(cam.eye.quaternion))).toBeCloseTo(1);
  cam.flip(); cam.axes(right, ahead); cam.place({ x: 0, z: 0 }, 0, null);
  expect(right.dot(new THREE.Vector3(1, 0, 0).applyQuaternion(cam.eye.quaternion))).toBeCloseTo(1);
});
