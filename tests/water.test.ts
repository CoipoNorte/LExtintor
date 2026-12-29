import assert from "node:assert/strict";
import { test } from "vitest";
import { blockedAt, fury, groundAt, gunSound, kidsAt, offRay, splashOf, throwersAt, waterScore, type Cover } from "../src/game/arcade/water";
import { medal } from "../src/game/rules/tokens";
import { WATER_KIDS } from "../src/game/actors/waterKids";

const table: Cover = { x: 0, z: 0, w: 2, d: 0.5, h: 0.7 };

test("la mesa para el chorro bajo y deja pasar el alto", () => {
  const cut = blockedAt({ x: 0, y: 0.4, z: 4 }, { x: 0, y: 0.4, z: -4 }, [table]);
  assert.ok(cut !== null && Math.abs(cut - 3.75 / 8) < 0.001, `corta en ${cut}`);
  assert.equal(blockedAt({ x: 0, y: 0.9, z: 4 }, { x: 0, y: 0.9, z: -4 }, [table]), null);
  assert.equal(blockedAt({ x: 1.5, y: 0.4, z: 4 }, { x: 1.5, y: 0.4, z: -4 }, [table]), null);
  assert.equal(blockedAt({ x: 0, y: 0.4, z: 4 }, { x: 0, y: 0.4, z: 1 }, [table]), null);
});

test("la mira mide lo lejos que queda el blanco y a las mesas se sube desde arriba", () => {
  const { off, along } = offRay({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: -1 }, { x: 0.3, y: 1, z: -6 });
  assert.ok(Math.abs(off - 0.3) < 1e-9 && Math.abs(along - 6) < 1e-9);
  assert.equal(groundAt(0, 0, 0.9, [table]), 0.7);
  assert.equal(groundAt(0, 0, 0.2, [table]), 0);
  assert.equal(groundAt(3, 0, 0.9, [table]), 0);
});

test("cada nivel aprieta: más gente, globos y sonido de batalla", () => {
  assert.deepEqual(WATER_KIDS.map((k) => k.look?.species ?? "rabbit").slice(0, 2), ["rabbit", "beaver"]);
  assert.deepEqual([1, 2, 5, 20].map(kidsAt), [2, 3, 6, 6]);
  assert.deepEqual([1, 2, 3, 9].map(throwersAt), [0, 0, 1, 3]);
  assert.deepEqual([1, 3, 6].map(gunSound), ["squirt", "jet", "shot"]);
  assert.ok(fury(1) === 0 && fury(4) > 0.4 && fury(50) === 1);
  assert.ok(splashOf(0, 60) > splashOf(1.5, 60) && splashOf(9, 60) === 0);
});

test("las medallas piden subir de nivel", () => {
  assert.equal(medal("water", waterScore(0, 1)), 0);
  assert.equal(medal("water", waterScore(5, 3)), 1);
  assert.equal(medal("water", waterScore(9, 4)), 2);
  assert.equal(medal("water", waterScore(20, 6)), 3);
});
