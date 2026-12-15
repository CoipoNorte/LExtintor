import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  canExtinguish, EXTINGUISHER_COVERS, EXTINGUISHER_ORDER, EXTINGUISHER_VISUALS,
  FIRE_COVERS, fireTypeForFurnitureKind, idealExtinguisherForFireType,
  nextExtinguisher, parseExtinguisherType, parseFireType,
} from "../src/game/extinguishers.ts";
import { generateLevel } from "../src/game/level.ts";

describe("coberturas de extintores", () => {
  it("A apaga solo A (el ABC también apaga A)", () => {
    assert.equal(canExtinguish("A", "A"), true);
    assert.equal(canExtinguish("A", "ABC"), true);
    assert.equal(canExtinguish("A", "BC"), false);
  });
  it("B y C los apagan ABC y BC, no A", () => {
    for (const f of ["B", "C"] as const) {
      assert.equal(canExtinguish(f, "ABC"), true);
      assert.equal(canExtinguish(f, "BC"), true);
      assert.equal(canExtinguish(f, "A"), false);
    }
  });
  it("D solo lo apaga D y K solo lo apaga K", () => {
    assert.equal(canExtinguish("D", "D"), true);
    assert.equal(canExtinguish("D", "ABC"), false);
    assert.equal(canExtinguish("K", "K"), true);
    assert.equal(canExtinguish("K", "BC"), false);
  });
  it("FIRE_COVERS es el inverso de EXTINGUISHER_COVERS", () => {
    for (const ext of EXTINGUISHER_ORDER) {
      for (const fire of EXTINGUISHER_COVERS[ext]) assert.ok(FIRE_COVERS[fire].includes(ext));
    }
  });
  it("ideal: A→A (bonus válido), B→B (bonus válido), C→BC, D→D, K→K, ABC sin bonus", () => {
    assert.equal(idealExtinguisherForFireType("A"), "A");
    assert.equal(idealExtinguisherForFireType("B"), "B");
    assert.equal(idealExtinguisherForFireType("C"), "BC");
    assert.equal(idealExtinguisherForFireType("D"), "D");
    assert.equal(idealExtinguisherForFireType("K"), "K");
  });
  it("nextExtinguisher cicla en orden y vuelve al principio", () => {
    assert.equal(nextExtinguisher("A"), "B");
    assert.equal(nextExtinguisher("B"), "ABC");
    assert.equal(nextExtinguisher("ABC"), "BC");
    assert.equal(nextExtinguisher("K"), "A");
  });
  it("parse con fallback sensato", () => {
    assert.equal(parseFireType("B"), "B");
    assert.equal(parseFireType("escritorio"), "A");
    assert.equal(parseExtinguisherType("D"), "D");
    assert.equal(parseExtinguisherType("??"), "ABC");
  });
  it("visuales fieles: D oliva con banda metalica oscura y K negro mate, el resto rojo", () => {
    assert.match(EXTINGUISHER_VISUALS.D.body, /^#8a9a/);
    assert.equal(EXTINGUISHER_VISUALS.D.band, "#3b3832");
    assert.equal(EXTINGUISHER_VISUALS.K.body, "#232326");
    assert.equal(EXTINGUISHER_VISUALS.K.band, "#17171a");
    assert.equal(EXTINGUISHER_VISUALS.ABC.body, "#c1272d");
  });
});

describe("clase de fuego por mueble", () => {
  it("mapea cada mueble a su clase", () => {
    assert.equal(fireTypeForFurnitureKind("desk", 0), "A");
    assert.equal(fireTypeForFurnitureKind("printer", 0), "C");
    assert.equal(fireTypeForFurnitureKind("rack", 1), "C");
    assert.equal(fireTypeForFurnitureKind("counter", 0), "K");
    assert.equal(fireTypeForFurnitureKind("fridge", 2), "K");
    assert.equal(fireTypeForFurnitureKind("cabinet", 3), "D");
    assert.equal(fireTypeForFurnitureKind("cabinet", 1), "A");
    assert.equal(fireTypeForFurnitureKind("cart", 0), "B");
    assert.equal(fireTypeForFurnitureKind("cart", 3), "D");
  });
});

describe("garantía por habitación", () => {
  it("cada habitación con fuegos tiene el extintor ideal de cada clase presente", () => {
    for (let floor = 1; floor <= 3; floor++) {
      for (let seed = 1; seed <= 8; seed++) {
        const level = generateLevel(floor, seed * 7919 + floor);
        for (const room of level.rooms) {
          const classes = new Set(level.spawns.filter((s) => s.room === room.id).map((s) => s.fireType));
          const ideals = new Set([...classes].map(idealExtinguisherForFireType));
          const present = new Set(level.extinguisherStations.filter((st) => st.room === room.id).map((st) => st.extinguisher));
          for (const ideal of ideals) assert.ok(present.has(ideal), `piso ${floor} seed ${seed} sala ${room.id} sin ${ideal}`);
        }
      }
    }
  });
  it("distribución de tipos por piso es variada", () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 6; seed++) {
      for (const sp of generateLevel(2, seed * 31).spawns) seen.add(sp.fireType);
    }
    assert.ok(seen.size >= 3, `solo se vieron ${[...seen]}`);
  });
});
