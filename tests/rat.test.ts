import assert from "node:assert/strict";
import { vi, test } from "vitest";
import * as THREE from "three";
import { createHero } from "../src/game/actors/hero";
import { Meal } from "../src/game/actors/snack";
import { animateRat, createRat, type RatPose } from "../src/game/actors/rat";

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
  assert.ok(colorCount(geometry, "#cbb596") > 0, "the paw retains the fur color");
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

  const cocoa = createRat(false, "cocoa");
  assert.ok(colorCount(visibleArm(cocoa).geometry, "#8b6044") > 0);
  assert.equal(colorCount(visibleArm(cocoa).geometry, "#9da5ab"), 0);

  const anotherGray = createRat(false, "gray");
  assert.ok(colorCount(visibleArm(anotherGray).geometry, "#9da5ab") > 0);
  gray.dispose();
  cocoa.dispose();
  anotherGray.dispose();
});

test("al comer, las dos patas llegan de verdad a lo que se come", () => {
  for (const id of ["cream", "fox", "scientist", "flora", "buu", "canela", "marejada"] as const) for (const snack of ["cafe", "completo", "paleta"] as const) {
    const hero = createHero(true, id, null), meal = new Meal(hero, snack);
    for (let t = 0; t < 1.55; t += 0.03) { hero.animate({ speed: 0, spraying: false, heat: false, cheer: false, blocked: false, dancing: false, eating: false }, t, 0.03); meal.update(0.03); }
    hero.root.updateMatrixWorld(true);
    const food = meal.where(new THREE.Vector3()), paws = [hero.arm.localToWorld(hero.paws[0].clone()), hero.armL.localToWorld(hero.paws[1].clone())];
    for (const paw of paws) assert.ok(paw.distanceTo(food) < 0.42, `${id} con ${snack}: ${paw.distanceTo(food).toFixed(2)}`);
    // Un hombro que se separa del cuerpo deja la manga flotando.
    assert.ok(Math.abs(hero.arm.position.z) < 0.08 && hero.arm.scale.x <= 1.5, `hombro de ${id}`);
    hero.animate({ speed: 0, spraying: false, heat: false, cheer: false, blocked: false, dancing: false, eating: false }, 2, 0.03);
    assert.equal(hero.arm.scale.x, 1, "el brazo vuelve a su largo");
    meal.dispose(); hero.dispose();
  }
});
