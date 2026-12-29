import { expect, it, vi } from "vitest";
import * as THREE from "three";
import { createHero, HEROES } from "../src/game/actors/hero";
import { Builder } from "../src/game/render/builder";
import { Tasting } from "../src/game/arcade/tasting";
import { pawOf } from "../src/game/actors/grip";
import { ActionPlayer, MOVES, type Verb } from "../src/game/actors/actions";
import { Meal, SNACKS } from "../src/game/actors/snack";

vi.stubGlobal("document", { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true }) }) });
const still = { speed: 0, spraying: false, heat: false, cheer: false, blocked: false, dancing: false, eating: false };
const seen = new Set<string>();
/** Uno por personaje: la ropa no cambia los brazos. */
const cast = HEROES.filter((h) => !seen.has(h.who) && seen.add(h.who));
type Rig = ReturnType<typeof createHero>;
/** El hombro sigue dentro de la ropa y el brazo no engorda. */
const attached = (rig: Rig, what: string) => {
  for (const [arm, side] of [[rig.arm, 1], [rig.armL, -1]] as const) {
    const { x, y, z } = arm.position;
    expect(Math.hypot(x - side * 0.19, y - 0.42, z - 0.03), `${rig.id}: hombro suelto en ${what}`).toBeLessThan(0.055);
    expect(arm.scale.x, `${rig.id}: brazo hinchado en ${what}`).toBe(1);
  }
};
it("comer y beber: el hombro no se mueve y las dos patas tocan lo que sujetan", () => {
  const builder = new Builder(true);
  for (const { id } of cast) for (const dish of ["coffee", "matcha", "sandwich"] as const) {
    const scene = new THREE.Scene(), t = new Tasting({ mobile: true, builder, heroId: id, bake: (build, parent) => { const g = new THREE.Group(); build(g); (parent ?? scene).add(g); return g; }, burst() {}, sound() {} }, scene, dish, 3), cam = new THREE.PerspectiveCamera();
    const food = (t as unknown as { food: THREE.Object3D }).food, at = new THREE.Vector3(), to = new THREE.Vector3();
    for (let i = 0; i < 150; i++) {
      t.update(1 / 30, cam); attached(t.rig, dish);
      if (i < 20 || i > 110) continue;
      scene.updateMatrixWorld(true);
      for (const [arm, paw] of [[t.rig.arm, t.rig.paws[0]], [t.rig.armL, t.rig.paws[1]]] as const) {
        arm.localToWorld(pawOf(arm, paw, at)); food.getWorldPosition(to);
        expect(at.distanceTo(to), `${id}: la pata no llega a ${dish}`).toBeLessThan(0.36);
      }
    }
    t.dispose();
  }
});
it("en los gestos y con cualquier bocado, el hombro sigue en su sitio", () => {
  const actions = new ActionPlayer(new Builder(true));
  for (const { id } of cast) {
    const rig = createHero(true, id);
    for (const verb of Object.keys(MOVES) as Verb[]) for (const time of [0.1, 0.5, 0.9]) { rig.animate(still, time, 1 / 30); actions.pose(rig, verb, time, 1.2, time, 1 / 30); attached(rig, verb); }
    for (const pose of ["eating", "cheer", "dancing", "spraying", "heat"] as const) for (let i = 0; i < 20; i++) { rig.animate({ ...still, [pose]: true }, i / 10, 1 / 30); attached(rig, pose); }
    rig.dispose();
  }
  for (const id of ["cream", "fox"] as const) for (const snack of Object.keys(SNACKS)) {
    const rig = createHero(true, id), meal = new Meal(rig, snack as keyof typeof SNACKS);
    for (let i = 0; i < 60; i++) { rig.animate(still, i / 20, 0.05); meal.update(0.05); attached(rig, snack); }
    meal.dispose(); rig.dispose();
  }
});
