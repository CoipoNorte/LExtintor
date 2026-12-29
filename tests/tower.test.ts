import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";
import { Builder } from "../src/game/render/builder";
import { fireTypeForFurnitureKind } from "../src/game/rules/extinguishers";
import { buildFurniture } from "../src/game/furniture/furniture";
import { findPath, furnitureBounds, generateLevel, inspectNavigation, type FurnitureDef } from "../src/game/world/level";
import { createRabbit } from "../src/game/actors/npc";
import { OFFICE_CAST } from "../src/game/actors/rabbitCast";
import { eraOf, furnish, ROOM_POOL, TOP_FLOOR, towerPlan } from "../src/game/tower/tower";
import { CAREFREE_CAST, castOf, CORPORATE_CAST, EXECUTIVE_CAST, floorCast } from "../src/game/tower/towerCast";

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
  const all = [...OFFICE_CAST, ...CORPORATE_CAST, ...EXECUTIVE_CAST, ...CAREFREE_CAST];
  assert.equal(new Set(all.map((c) => c.name)).size, all.length);
  assert.ok(castOf("corporate").every((c) => c.look.species === "mouse"));
  assert.deepEqual([...new Set(castOf("executive").map((c) => c.look.species))].sort(), ["austral", "goat", "gorilla", "otaria", "sheep"]);
  for (const c of [...CORPORATE_CAST, ...EXECUTIVE_CAST, ...CAREFREE_CAST]) {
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
  // Un piso de cada ambiente, tal cual sale; y cada sala posible, con sus dos variantes.
  const pieces: FurnitureDef[] = [11, 21].flatMap((floor) => generateLevel(floor, floor * 31).furniture);
  for (const era of ["corporate", "executive"] as const) for (const [, kind] of ROOM_POOL[era]) for (const dice of [0.1, 0.9]) {
    furnish(kind, () => dice).forEach((p, i) => pieces.push({ id: `${kind}-${dice}-${i}`, kind: p.kind, x: p.x, z: p.z, w: p.w, d: p.d, h: p.h, rot: 0, room: 0, burnable: false, variant: p.variant ?? i % 4 }));
  }
  for (const f of pieces) {
    kinds.add(f.kind);
    const g = new THREE.Group();
    buildFurniture(b, g, f, 7);
    assert.ok(g.children[0].children.length > 0, f.kind);
  }
  for (const kind of ["treadmill", "shower", "espresso", "boardtable", "gold", "glass", "guestbed", "stove", "projector", "vending", "humidor", "cigarbox", "pipes", "console", "column", "ropes", "sportscar", "motorbike", "aicore", "bullion", "cash", "teller", "roulette", "slots", "banquet", "champagne", "piano"]) assert.ok(kinds.has(kind), `falta ${kind}`);
  assert.deepEqual(["projector", "stove", "gold", "chesterfield", "sportscar", "motorbike", "aicore", "bullion", "banquet", "cash"].map((k) => fireTypeForFurnitureKind(k, 0)), ["C", "K", "D", "A", "B", "B", "C", "D", "K", "A"]);
});

test("el pasillo tiene el centro libre y la planta noble, salas más amplias con las cinco clases de fuego", () => {
  for (const floor of [11, 15, 19, 21, 25, 30]) for (const seed of [3, 41]) {
    const level = generateLevel(floor, seed * 7919 + floor);
    const at = `piso ${floor}, semilla ${seed}`;
    const hall = level.rooms.filter((r) => r.hall);
    let pieces = 0;
    for (const room of hall) for (const f of level.furniture.filter((item) => item.room === room.id && item.elevation === undefined)) {
      const b = furnitureBounds(f);
      const gap = Math.min(...level.walls.map((w) => Math.hypot(Math.max(0, Math.abs(b.x - w.x) - (b.w + w.w) / 2), Math.max(0, Math.abs(b.z - w.z) - (b.d + w.d) / 2))));
      assert.ok(gap < 1.2, `${at}: ${f.kind} en mitad del pasillo`);
      pieces++;
    }
    assert.ok(pieces >= 4, `${at}: pasillo vacío`);
    // Pasillo estrecho y salas más grandes que la antigua celda de 6,5 u 8,5.
    const [thin, cell] = floor > 20 ? [3.3, 8.5] : [3, 6.5];
    for (const r of level.rooms) { const [w, d] = [r.x1 - r.x0, r.z1 - r.z0]; if (r.hall) assert.ok(Math.abs(Math.min(w, d) - thin) < 0.01, at); else assert.ok(w > cell - 0.01 && d > cell - 0.01 && w * d > cell * cell * 1.15, `${at}: sala de ${w} × ${d}`); }
    assert.equal(level.rooms.length, 12, at);
    if (floor > 20) assert.deepEqual([...new Set(level.spawns.map((s) => s.fireType))].sort(), ["A", "B", "C", "D", "K"], at);
  }
});

test("en cada piso noble hay dos cabras despreocupadas y alguien a quien calmar", () => {
  for (let seed = 1; seed < 40; seed++) {
    const cast = floorCast("executive", seed * 977, 5);
    assert.equal(new Set(cast.map((c) => c.name)).size, 5);
    assert.equal(cast.filter((c) => c.carefree).length, 2);
  }
  assert.ok(CAREFREE_CAST.every((c) => c.look.species === "goat"));
  assert.deepEqual([...new Set(CAREFREE_CAST.map((c) => c.look.gear.includes("cigar")))].sort(), [false, true]);
});
