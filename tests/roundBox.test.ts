import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { expect, it } from "vitest";
import { mergeSolid } from "../src/game/render/mergeSolid";
import { roundBox } from "../src/game/render/roundBox";

/** Triángulos sueltos, para comparar sin que importe cómo se numeran los puntos. */
const loose = (g: THREE.BufferGeometry, key: "position" | "normal") => { const a = g.attributes[key], out: number[] = [], n = g.index?.count ?? a.count; for (let i = 0; i < n; i++) { const v = g.index ? g.index.getX(i) : i; out.push(a.getX(v), a.getY(v), a.getZ(v)); } return out; };
const gap = (a: number[], b: number[]) => { expect(a.length).toBe(b.length); return Math.max(...a.map((v, i) => Math.abs(v - b[i]))); };
it.each([[1, 1, 1, 1, 0.05], [2.4, 0.3, 0.9, 1, 0.12], [0.1, 0.1, 3, 3, 0.049], [0.8, 0.8, 0.02, 1, 0.00995], [1.2, 0.5, 0.7, 4, 0.2]])("la caja de molde %s×%s×%s es la misma que la construida de cero", (w, h, d, s, r) => {
  const mine = roundBox(w, h, d, s, r), real = new RoundedBoxGeometry(w, h, d, s, r);
  for (const key of ["position", "normal"] as const) expect(gap(loose(mine, key), loose(real, key)), key).toBeLessThan(1e-5);
});
it("fundir una pieza que solo gira da lo mismo que por el camino largo", () => {
  const make = (stretch: number) => { const m = new THREE.Mesh(roundBox(1, 0.6, 0.4, 1, 0.1), new THREE.MeshLambertMaterial({ color: "#c0523f" })); m.position.set(3, 1, -2); m.rotation.set(0.4, 1.1, -0.3); m.scale.setScalar(stretch); m.updateMatrixWorld(true); return mergeSolid([m])!; };
  const quick = make(1), slow = make(1.00001);
  for (const key of ["position", "normal"] as const) expect(gap(loose(quick, key), loose(slow, key)), key).toBeLessThan(1e-4);
  expect(Array.from(quick.attributes.color.array)).toEqual(Array.from(slow.attributes.color.array));
});
