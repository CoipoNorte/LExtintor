import { test } from "vitest";
import assert from "node:assert/strict";
import { generateLevel, inspectNavigation, levelColliders } from "../src/game/world/level";
import { SAFE_SHOT_MAX, SAFE_SHOT_MIN, SPRAY_RANGE } from "../src/game/rules/balance";
import { blocksPoint, clearLine } from "../src/game/world/geometry";

// En archivo aparte: es la prueba más lenta y así corre en paralelo con level.test.ts.
// 300 semillas en tres tramos, para poder ejecutarlos en paralelo.
test.each([[0, 100], [100, 200], [200, 300]])("seeded arcade floors %i-%i have safe fires, connected doors and no dead-end sectors", (from, to) => {
  const topologies = new Set<string>();
  for (let seed = from; seed < to; seed++) {
    const level = generateLevel(seed % 30 + 1, seed);
    const nav = inspectNavigation(level);
    assert.equal(nav.playerClear, true, `spawn ${seed}`);
    assert.equal(nav.stairsReachable, true, `stairs ${seed}`);
    assert.deepEqual(nav.unreachableDoors, [], `doors ${seed}`);
    assert.deepEqual(nav.unsafeFires, [], `fires ${seed}`);
    assert.ok(level.portals.filter((p) => p.shortcut).length >= 2);
    for (const room of level.rooms) {
      // Un tramo de pasillo está abierto a los demás: sus salidas se miden en tower.test.
      if (level.floor > 10 && /Pasillo|Recepción/.test(room.name)) continue;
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
