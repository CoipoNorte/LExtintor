import * as THREE from "three";
import { expect, it } from "vitest";
import { capsule, colorize, piece, ring, sphere } from "../src/game/actors/critterShapes";

it("coloca cada pieza igual que three, y sin tocar el molde", () => {
  for (const mold of [sphere, capsule, ring]) {
    const before = Array.from(mold.attributes.position.array);
    const got = piece(mold, "#c1272d", [0.1, -0.4, 2], [0.3, 0.05, 1.7], [0.6, -1.1, 0.2]);
    const want = colorize(mold, "#c1272d").applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(0.1, -0.4, 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.6, -1.1, 0.2)), new THREE.Vector3(0.3, 0.05, 1.7)));
    for (const name of ["position", "normal", "color"]) {
      const a = got.attributes[name].array, b = want.attributes[name].array;
      expect(a.length).toBe(b.length);
      let off = 0;
      for (let i = 0; i < a.length; i++) off = Math.max(off, Math.abs(a[i] - b[i]));
      expect(off).toBeLessThan(1e-5);
    }
    expect(got.index!.count).toBe(mold.index!.count);
    expect(got.attributes.uv).toBeUndefined();
    expect(Array.from(mold.attributes.position.array)).toEqual(before);
  }
});
