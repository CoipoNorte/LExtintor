import * as THREE from "three";
import { expect, it } from "vitest";
import { flameShape, Ooze, Wisps } from "../src/game/arcade/looks";

it("el humo nace, crece y se borra", () => {
  const scene = new THREE.Scene(), smoke = new Wisps(scene, (t) => t, 2), wisp = scene.children[0] as THREE.Sprite;
  smoke.put(0, 0, 1, 0, 0.2, 0.2, "#fff"); const [size, seen] = [wisp.scale.x, wisp.material.opacity];
  smoke.put(0, 0, 1, 0, 0.99, 0.2, "#fff");
  expect(seen).toBeGreaterThan(0.3); expect(wisp.scale.x).toBeGreaterThan(size); expect(wisp.material.opacity).toBeLessThan(0.02);
  smoke.hide(); expect(wisp.visible).toBe(false);
});

it("la llama se afina hacia la punta y el charco copia la cuadrícula del derecho", () => {
  const at = flameShape(0.3, 1).attributes.position; let belly = 0, tip = 0;
  for (let i = 0; i < at.count; i++) { const r = Math.abs(at.getZ(i)); if (at.getY(i) > 0.45) tip = Math.max(tip, r); else belly = Math.max(belly, r); }
  expect(belly).toBeGreaterThan(0.2); expect(tip).toBeLessThan(0.05);
  const ooze = new Ooze((t) => t, 2, 2, 0.5); ooze.paint([1, 0, 0, 2]);
  const data = (ooze.mesh.material.uniforms.uMap.value as THREE.DataTexture).image.data as Uint8Array;
  // La textura empieza abajo: la primera fila queda arriba.
  expect([data[8], data[9], data[4], data[5]]).toEqual([255, 0, 0, 255]);
});
