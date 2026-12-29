import "fake-indexeddb/auto";
import { test } from "vitest";
import assert from "node:assert/strict";
import { generateLevel, GENERATOR_VERSION } from "../src/game/world/level";
import { readProgress, writeProgress, validSave, type RunSave } from "../src/game/save/progress";

function checkpoint(): RunSave {
  const level = generateLevel(1, 9898);
  return {
    version: 1, generatorVersion: GENERATOR_VERSION, runId: "test-turn", savedAt: 12345678,
    phase: "playing", floor: 1, seed: 9898, score: 142, panic: 18.25, elapsed: 25.31,
    extinguished: 1, streak: 2, lastExtinguish: 24, initialFires: 3,
    spreadTotal: 100, spreadRemaining: 80.5,
    player: { ...level.playerStart, facing: 0.65 },
    npcs: null,
    debris: null,
    fires: level.spawns.slice(0, 2).map((s, i) => ({ id: s.furnitureId, hp: 43 + i, maxHp: 100, age: 15, seed: 0.3 })),
    cleared: false, floorClear: null,
  };
}

test("IndexedDB round-trips position, partial fire health, timers and score exactly", async () => {
  const save = checkpoint();
  await writeProgress(save);
  assert.deepEqual(await readProgress(), save);
});

test("ordered writes keep the most recent checkpoint and deletion cannot be overtaken", async () => {
  const save = checkpoint();
  await Promise.all([writeProgress(save), writeProgress({ ...save, score: 999 }), writeProgress(null)]);
  assert.equal(await readProgress(), null);
  await Promise.all([writeProgress(save), writeProgress(null), writeProgress({ ...save, runId: "new-turn" })]);
  assert.equal((await readProgress())?.runId, "new-turn");
});

test("floor-clear checkpoint preserves the already awarded bonus", async () => {
  const save: RunSave = {
    ...checkpoint(), phase: "floorclear", fires: [], cleared: true, score: 710,
    floorClear: { floor: 1, nextFloor: 2, score: 710, bonus: 284, time: 35, extinguished: 3 },
  };
  await writeProgress(save);
  assert.deepEqual(await readProgress(), save);
});

test("invalid or incompatible saves are rejected without destroying the good checkpoint", async () => {
  const save = checkpoint();
  await writeProgress(save);
  assert.equal(validSave({ ...save, generatorVersion: -1 }), false);
  assert.equal(validSave({ ...save, score: NaN }), false);
  assert.equal(validSave({ ...save, player: { x: Infinity, z: 0, facing: 0 } }), false);
  assert.equal(validSave({ ...save, cleared: true }), false);
  assert.equal(validSave({ ...save, fires: [save.fires[0], save.fires[0]] }), false);
  assert.equal(validSave({ ...save, npcs: [{ id: "a", x: 99, z: 0, state: "safe" }] }), false);
  assert.equal(validSave({ ...save, debris: [{ id: "x", cleared: false, progress: 2 }] }), false);
  const withDebris = { ...save, debris: [{ id: "debris-1:2", cleared: false, progress: 0.45 }, { id: "debris-3:4", cleared: true, progress: 1 }] };
  await writeProgress(withDebris);
  assert.deepEqual(await readProgress(), withDebris);
  await writeProgress(save);
  const withNpcs = { ...save, npcs: [{ id: "npc-2-0", x: 0, z: 0, state: "walk" as const }] };
  await writeProgress(withNpcs);
  assert.deepEqual(await readProgress(), withNpcs);
  await writeProgress(save);
  await assert.rejects(writeProgress({ ...save, spreadRemaining: -10 }));
  assert.deepEqual(await readProgress(), save);
});

test("los extintores cambiados de sitio se guardan, y no valen repetidos ni desconocidos", () => {
  const save = checkpoint();
  save.fires = [];
  save.cleared = true;
  const stations = [{ id: "station-3", extinguisher: "ABC" as const }, { id: "station-5", extinguisher: "K" as const }];
  assert.equal(validSave({ ...save, extinguisher: "D", stations }), true);
  assert.equal(validSave({ ...save, stations: [stations[0], stations[0]] }), false);
  assert.equal(validSave({ ...save, stations: [{ id: "station-3", extinguisher: "Z" }] }), false);
  // Los pisos 1 a 10 no cambiaron: sus turnos anteriores siguen valiendo.
  assert.equal(validSave({ ...save, floor: 4, generatorVersion: 19 }), true);
  assert.equal(validSave({ ...save, floor: 14, generatorVersion: 19 }), false);
  assert.equal(validSave({ ...save, floor: 4, generatorVersion: 20 }), true);
  assert.equal(validSave({ ...save, floor: 14, generatorVersion: 20 }), false);
});

test("todo lo que cabe en un piso, del 1 al 30, cabe también en lo que se puede guardar", () => {
  for (let floor = 1; floor <= 30; floor++) for (const seed of [9898, 77123]) {
    const level = generateLevel(floor, seed);
    const spots = [level.playerStart, level.stairs, ...level.npcSpots, ...level.rooms.flatMap((r) => [{ x: r.x0, z: r.z0 }, { x: r.x1, z: r.z1 }])];
    const save: RunSave = {
      ...checkpoint(), floor, seed,
      npcs: level.npcSpots.map((s, i) => ({ id: `npc-${i}`, x: s.x, z: s.z, state: "panic" as const })),
      debris: level.debris.map((d) => ({ id: d.id, cleared: false, progress: 0 })),
      stations: level.extinguisherStations.map((s) => ({ id: s.id, extinguisher: s.extinguisher })),
      fires: level.spawns.slice(0, 12).map((s) => ({ id: s.furnitureId, hp: 60, maxHp: 100, age: 3, seed: 0.4 })),
    };
    for (const { x, z } of spots) assert.equal(validSave({ ...save, player: { x, z, facing: 0 } }), true, `piso ${floor}, ${x}, ${z}, vecinos ${save.npcs!.length}, escombros ${save.debris!.length}, extintores ${save.stations!.length}`);
  }
});
