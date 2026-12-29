import { test } from "vitest";
import assert from "node:assert/strict";
import { findPath, generateLevel, inspectNavigation } from "../src/game/world/level";
import { clearLine } from "../src/game/world/geometry";

test("a saved seed regenerates byte-for-byte identical geometry", () => {
  assert.deepEqual(generateLevel(9, 329874), generateLevel(9, 329874));
  assert.notDeepEqual(generateLevel(9, 329874), generateLevel(9, 329875));
});

test("rescued conejitos always have a deterministic walk path to the stairs", () => {
  for (let seed = 0; seed < 60; seed++) {
    const level = generateLevel(seed % 20 + 1, seed ^ 0xabcdef);
    for (const spot of level.npcSpots) {
      const path = findPath(level, { x: spot.x, z: spot.z }, level.stairs);
      assert.ok(path && path.length >= 2, `path ${seed}:${spot.id}`);
    }
  }
});

test("every burnable object keeps a firing spot inside the short spray range", () => {
  for (let seed = 0; seed < 120; seed++) {
    const level = generateLevel(seed % 30 + 1, seed * 7 + 3);
    const nav = inspectNavigation(level);
    assert.deepEqual(nav.unsafeFires, [], `seed ${seed}`);
    assert.ok(level.spawns.length >= 12, `seed ${seed} has too few targets`);
  }
});

test("decor never floats: pictures hang on real walls, corner pieces stay out of doorways", () => {
  for (let seed = 0; seed < 200; seed++) {
    const level = generateLevel(seed % 30 + 1, seed * 13 + 5);
    for (const art of level.wallArt) {
      let wall;
      const orientation = art.orientation ?? 0;
      if (orientation === 0 || orientation === 2) {
        // horizontal wall: north (orientation 0) or south (orientation 2)
        const isNorth = orientation === 0;
        wall = level.walls.find((w) =>
          w.d < 0.5 &&
          Math.abs((isNorth ? w.z + w.d / 2 : w.z - w.d / 2) + (isNorth ? 0.02 : -0.02) - art.z) < 0.01 &&
          art.x - art.w / 2 >= w.x - w.w / 2 - 0.001 &&
          art.x + art.w / 2 <= w.x + w.w / 2 + 0.001);
      } else {
        // vertical wall: east (orientation 1) or west (orientation 3)
        const isEast = orientation === 1;
        wall = level.walls.find((w) =>
          w.w < 0.5 &&
          Math.abs((isEast ? w.x - w.w / 2 : w.x + w.w / 2) + (isEast ? -0.02 : 0.02) - art.x) < 0.01 &&
          art.z - art.w / 2 >= w.z - w.d / 2 - 0.001 &&
          art.z + art.w / 2 <= w.z + w.d / 2 + 0.001);
      }
      assert.ok(wall, `seed ${seed}: picture at ${art.x.toFixed(2)},${art.z.toFixed(2)} has no wall behind it`);
      for (const p of level.portals) {
        const overlapX = Math.abs(art.x - p.x) < art.w / 2 + p.w / 2;
        const overlapZ = Math.abs(art.z - p.z) < 0.4 + p.d / 2;
        assert.ok(!(overlapX && overlapZ), `seed ${seed}: picture hangs across doorway ${p.id}`);
      }
    }
    for (const f of level.furniture.filter((x) => x.id.startsWith("decor-"))) {
      for (const p of level.portals) {
        const inside = Math.abs(f.x - p.x) < p.w / 2 + 0.8 && Math.abs(f.z - p.z) < p.d / 2 + 0.8;
        assert.ok(!inside, `seed ${seed}: ${f.id} blocks doorway ${p.id}`);
      }
    }
  }
});

test("water and heat respect walls while door openings stay usable", () => {
  const wall = [{ x: 0, z: 0, w: 0.3, d: 4 }];
  assert.equal(clearLine(wall, -2, 0, 2, 0), false);
  assert.equal(clearLine(wall, -2, 3, 2, 3), true);
  assert.equal(clearLine(wall, -2, 0, -2, 2), true);
  assert.equal(clearLine(wall, 0, -3, 0, 3), false);
  assert.equal(clearLine(wall, -2, 0, -1, 0), true);
});