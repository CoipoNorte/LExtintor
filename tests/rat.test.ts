import assert from "node:assert/strict";
import { vi, test } from "vitest";
import * as THREE from "three";
import { animateRat, createRat, type RatPose } from "../src/game/rat";

// createRat dibuja la etiqueta del extintor en un canvas 2D; en Node basta con uno simulado.
vi.stubGlobal("document", {
  createElement: () => ({ width: 0, height: 0, getContext: () => ({ fillRect() {}, clearRect() {}, fillText() {} }) }),
});

const idle: RatPose = { speed: 0, spraying: false, heat: false, cheer: false, blocked: false };

function visibleArm(rig: ReturnType<typeof createRat>) {
  const group = rig.arm.children[0] as THREE.Group;
  return group.children[0] as THREE.Mesh<THREE.BufferGeometry>;
}

function colorCount(geometry: THREE.BufferGeometry, hex: string) {
  const color = new THREE.Color(hex);
  const attr = geometry.getAttribute("color");
  let count = 0;
  for (let i = 0; i < attr.count; i++) {
    if (Math.abs(attr.getX(i) - color.r) < 0.005 &&
        Math.abs(attr.getY(i) - color.g) < 0.005 &&
        Math.abs(attr.getZ(i) - color.b) < 0.005) count++;
  }
  return count;
}

test("the sleeve stays compact, colored and attached to the original nozzle", () => {
  const rig = createRat(false, "cream");
  const geometry = visibleArm(rig).geometry;
  geometry.computeBoundingBox();
  const size = geometry.boundingBox!.getSize(new THREE.Vector3());
  assert.ok(geometry.getAttribute("color"), "the toon sleeve must not render black");
  assert.ok(colorCount(geometry, "#30506a") > 0, "the sleeve matches the jacket");
  assert.ok(colorCount(geometry, "#f4e4cd") > 0, "the paw retains the fur color");
  assert.ok(size.x < 0.25 && size.y < 0.3 && size.z < 0.6, "no oversized spheres or antenna-like arm");
  assert.equal(rig.nozzleTip.parent, rig.arm, "the nozzle follows the hand");
  assert.deepEqual(rig.nozzleTip.position.toArray(), [0.04, -0.09, 0.38]);

  animateRat(rig, idle, 0.8, 1 / 60);
  rig.root.updateMatrixWorld(true);
  const idleTip = rig.nozzleTip.getWorldPosition(new THREE.Vector3());
  for (let i = 0; i < 20; i++) animateRat(rig, { ...idle, spraying: true }, 0.8, 1 / 60);
  rig.root.updateMatrixWorld(true);
  const sprayTip = rig.nozzleTip.getWorldPosition(new THREE.Vector3());
  assert.ok(idleTip.y > 0.15 && sprayTip.y > 0.2, "the water starts above the floor");
  assert.ok(idleTip.distanceTo(sprayTip) > 0.05, "the nozzle follows the spray animation");
  assert.ok(sprayTip.y < 1, "the nozzle remains below the helmet");
  rig.dispose();
});

test("both paws follow the selected fur without changing the other skin palettes", () => {
  const gray = createRat(false, "gray");
  const arm = visibleArm(gray).geometry;
  const body = ((gray.armL.children[0] as THREE.Group).children[0] as THREE.Mesh<THREE.BufferGeometry>).geometry; // pata izquierda
  assert.ok(colorCount(arm, "#9da5ab") > 0);
  assert.ok(colorCount(body, "#9da5ab") > 0);

  gray.applySkin("cocoa");
  assert.ok(colorCount(arm, "#8b6044") > 0);
  assert.ok(colorCount(body, "#8b6044") > 0);
  assert.equal(colorCount(arm, "#9da5ab"), 0);

  const anotherGray = createRat(false, "gray");
  assert.ok(colorCount(visibleArm(anotherGray).geometry, "#9da5ab") > 0);
  gray.applySkin("cream");
  assert.ok(colorCount(arm, "#f4e4cd") > 0);
  gray.dispose();
  anotherGray.dispose();
});