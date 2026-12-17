import { test } from "node:test";
import assert from "node:assert/strict";
import { findPath, generateLevel, inspectNavigation, levelColliders } from "../src/game/level";
import { SAFE_SHOT_MAX, SAFE_SHOT_MIN, SPRAY_RANGE } from "../src/game/balance";
import { blocksPoint, clearLine } from "../src/game/geometry";

test("300 seeded arcade floors have safe fires, connected doors and no dead-end sectors", () => {
  const topologies = new Set<string>();
  for (let seed = 0; seed < 300; seed++) {
    const level = generateLevel(seed % 25 + 1, seed);
    const nav = inspectNavigation(level);
    assert.equal(nav.playerClear, true, `spawn ${seed}`);
    assert.equal(nav.stairsReachable, true, `stairs ${seed}`);
    assert.deepEqual(nav.unreachableDoors, [], `doors ${seed}`);
    assert.deepEqual(nav.unsafeFires, [], `fires ${seed}`);
    assert.ok(level.portals.filter((p) => p.shortcut).length >= 2);
    for (const room of level.rooms) {
      assert.ok(level.portals.filter((p) => p.from === room.id || p.to === room.id).length >= 2);
    }
    assert.ok(level.spawns.length >= 15);
    assert.ok(level.debris.length <= 5, `debris count ${level.debris.length}`);
    assert.equal(new Set(level.debris.map((d) => d.portalId)).size, level.debris.length, "one pile per doorway");
    for (const d of level.debris) {
      assert.ok(d.w >= 0.9 && d.d >= 0.9);
      assert.ok(!blocksPoint(levelColliders(level), d.x, d.z, 0.3), "pile does not swallow the player");
    }
    assert.deepEqual(nav.unreachableDebris, [], `debris reachable ${seed}`);
    assert.ok(level.npcSpots.length >= 3 && level.npcSpots.length <= 5);
    for (const spot of level.npcSpots) assert.ok(!blocksPoint(levelColliders(level), spot.x, spot.z));
    const close = level.npcSpots.some((spot) => Math.hypot(spot.x - level.playerStart.x, spot.z - level.playerStart.z) < 3);
    assert.equal(close, false, "no conejo should crowd the player entry");
    assert.ok(!blocksPoint(levelColliders(level), level.playerStart.x, level.playerStart.z));
    const first = level.spawns.find((f) => f.furnitureId === level.firstSpawnId)!;
    const d = Math.hypot(first.x - level.playerStart.x, first.z - level.playerStart.z);
    assert.ok(d > SAFE_SHOT_MIN && d < SPRAY_RANGE, `first fire reachable within ${SPRAY_RANGE}u (was ${d.toFixed(2)})`);
    assert.ok(d < SAFE_SHOT_MAX + 0.6, "first fire does not need a long walk");
    assert.ok(clearLine(level.walls, level.playerStart.x, level.playerStart.z, first.x, first.z));
    topologies.add(level.portals.map((p) => p.id).sort().join(","));
  }
  assert.ok(topologies.size > 10, "seeds vary routes, not only furniture colors");
});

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
    const level = generateLevel(seed % 25 + 1, seed * 7 + 3);
    const nav = inspectNavigation(level);
    assert.deepEqual(nav.unsafeFires, [], `seed ${seed}`);
    assert.ok(level.spawns.length >= 12, `seed ${seed} has too few targets`);
  }
});

test("decor never floats: pictures hang on real walls, corner pieces stay out of doorways", () => {
  for (let seed = 0; seed < 200; seed++) {
    const level = generateLevel(seed % 25 + 1, seed * 13 + 5);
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