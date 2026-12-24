import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";
import { Builder } from "../src/game/builder";
import { fireTypeForFurnitureKind } from "../src/game/extinguishers";
import { buildFurniture } from "../src/game/furniture";
import { findPath, generateLevel, inspectNavigation } from "../src/game/level";
import { createRabbit } from "../src/game/npc";
import { OFFICE_CAST } from "../src/game/rabbitCast";
import { eraOf, TOP_FLOOR, towerPlan } from "../src/game/tower";
import { castOf, CORPORATE_CAST, EXECUTIVE_CAST } from "../src/game/towerCast";

const floors = Array.from({ length: TOP_FLOOR }, (_, i) => i + 1);

test("treinta pisos y tres ambientes de diez", () => {
  assert.equal(TOP_FLOOR, 30);
  assert.deepEqual([1, 10, 11, 20, 21, 30].map(eraOf), ["classic", "classic", "corporate", "corporate", "executive", "executive"]);
});

test("todos los pisos altos se pueden recorrer, con pasillo y sin nada mal puesto", () => {
  const shapes = new Set<string>();
  for (const floor of floors.filter((f) => f > 10)) for (const seed of [1, 77]) {
    const level = generateLevel(floor, seed * 7919 + floor);
    const nav = inspectNavigation(level);
    const at = `piso ${floor}, semilla ${seed}`;
    assert.ok(nav.playerClear && nav.stairsReachable && !nav.unreachableDoors.length, at);
    assert.ok(findPath(level, level.playerStart, level.stairs), at);
    assert.ok(level.rooms.filter((r) => r.name === "Pasillo").length >= 3, at);
    assert.ok(level.npcSpots.length >= 3, `${at}: solo ${level.npcSpots.length} habitantes`);
    assert.ok(level.spawns.length >= 8, at);
    assert.equal(level.extinguisherStations.length, 6, at);
    shapes.add(level.layoutName);
  }
  assert.ok(shapes.size >= 4, "las plantas varían de forma");
});

test("toda sala y todo tramo de pasillo tienen al menos dos salidas", () => {
  let n = 7;
  const rng = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 400; i++) {
    const plan = towerPlan(rng);
    for (let id = 0; id < 12; id++) assert.ok([...plan.doors.keys(), ...plan.open].filter((key) => key.split(":").includes(String(id))).length >= 2, `sala ${id}, forma ${plan.shape}`);
  }
});

test("la misma semilla da siempre la misma planta", () => {
  assert.deepEqual(generateLevel(17, 99), generateLevel(17, 99));
  assert.deepEqual(generateLevel(27, 99), generateLevel(27, 99));
});

test("los tres ambientes tienen habitantes propios, sin nombres repetidos", () => {
  const all = [...OFFICE_CAST, ...CORPORATE_CAST, ...EXECUTIVE_CAST];
  assert.equal(new Set(all.map((c) => c.name)).size, all.length);
  assert.ok(castOf("corporate").every((c) => c.look.species === "mouse"));
  assert.deepEqual([...new Set(castOf("executive").map((c) => c.look.species))].sort(), ["goat", "gorilla", "sheep", "wolf"]);
  for (const c of [...CORPORATE_CAST, ...EXECUTIVE_CAST]) {
    assert.ok(c.lines.length >= 4, c.name);
    const rig = createRabbit(true, { look: c.look });
    const size = new THREE.Box3().setFromObject(rig.root).getSize(new THREE.Vector3());
    assert.ok(size.y > 0.75 && size.y < 1.75 && Math.max(size.x, size.z) < 1.5, `${c.name}: ${size.toArray().map((n) => n.toFixed(2))}`);
    rig.dispose();
  }
});

test("los muebles de la torre se construyen y su fuego es el que toca", () => {
  const b = new Builder(true);
  const kinds = new Set<string>();
  for (const floor of floors.filter((f) => f > 10)) for (const f of generateLevel(floor, floor * 31).furniture) {
    kinds.add(f.kind);
    const g = new THREE.Group();
    buildFurniture(b, g, f, floor);
    assert.ok(g.children[0].children.length > 0, f.kind);
  }
  for (const kind of ["treadmill", "shower", "espresso", "boardtable", "gold", "glass", "guestbed", "stove", "projector", "vending"]) assert.ok(kinds.has(kind), `falta ${kind}`);
  assert.deepEqual(["projector", "stove", "gold", "chesterfield"].map((k) => fireTypeForFurnitureKind(k, 0)), ["C", "K", "D", "A"]);
});
