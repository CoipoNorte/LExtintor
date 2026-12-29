import * as THREE from "three";
import { expect, it } from "vitest";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders, usableFurniture } from "../src/game/world/level";
import { pruneEmpty, restWhenHidden } from "../src/game/render/lighten";
import { generateScenarioLevel } from "../src/game/world/scenarioLevel";
import { SolidGrid } from "../src/game/world/solidGrid";

const level = generateScenarioLevel("forest");

it("los choques por casillas dicen lo mismo que mirar todos los bultos", () => {
  const solids = levelColliders(level);
  const grid = new SolidGrid(solids);
  let seed = 7;
  const next = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let hits = 0, most = 0;
  for (let i = 0; i < 30000; i++) {
    const x = (next() - 0.5) * 108, z = -47 + next() * 184, r = 0.1 + next() * 0.5;
    const near = grid.near(x, z, r);
    most = Math.max(most, near.length);
    const hit = blocksPoint(near, x, z, r);
    if (hit) hits++;
    if (hit !== blocksPoint(solids, x, z, r)) expect.fail(`${x}, ${z}, radio ${r}`);
  }
  expect(hits).toBeGreaterThan(1000);
  expect(most, "cada casilla mira pocos").toBeLessThan(solids.length / 10);
  expect(grid.near(0, 0, 2)).toBe(solids);
  expect(grid.fits(solids)).toBe(true);
  solids.push({ x: 0, z: 0, w: 1, d: 1 });
  expect(grid.fits(solids), "si cambia la lista, se rehace").toBe(false);
});

it("los grupos vacíos dejan de recorrerse, pero vuelven si se les cuelga algo", () => {
  const root = new THREE.Group();
  const outer = new THREE.Group(), inner = new THREE.Group(), full = new THREE.Group(), light = new THREE.PointLight();
  inner.position.x = 2; outer.position.x = 3;
  root.add(outer.add(inner), full.add(new THREE.Mesh()), light);
  pruneEmpty(root);
  expect(root.children).toEqual([full, light]);
  expect(inner.getWorldPosition(new THREE.Vector3()).x, "su sitio se sigue sabiendo").toBe(5);
  const late = new THREE.Mesh();
  inner.add(late);
  expect(root.children).toContain(outer);
  expect(outer.children).toEqual([inner]);
  root.updateMatrixWorld();
  expect(late.getWorldPosition(new THREE.Vector3()).x).toBe(5);
});

it("quien no se ve no gasta, y al volver está en su sitio", () => {
  const root = new THREE.Group(), hand = new THREE.Group();
  root.add(hand); restWhenHidden(root);
  root.visible = false; root.position.x = 4;
  root.updateMatrixWorld();
  expect(hand.matrixWorld.elements[12]).toBe(0);
  root.visible = true;
  root.updateMatrixWorld();
  expect(hand.matrixWorld.elements[12]).toBe(4);
});

it("los muebles útiles son pocos y no falta ninguno con el que se haga algo", () => {
  const useful = usableFurniture(level);
  expect(useful.length).toBeLessThan(level.furniture.length / 3);
  for (const kind of ["fruittree", "canoe", "hop", "blanket", "log", "fishing", "plot", "stall"]) expect(useful.filter((f) => f.kind === kind).length, kind).toBe(level.furniture.filter((f) => f.kind === kind).length);
});
