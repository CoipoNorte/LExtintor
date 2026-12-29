import { describe, expect, it } from "vitest";
import { buuCorner } from "../src/game/actors/buu";
import { blocksPoint } from "../src/game/world/geometry";
import { findPath, generateLevel, levelColliders } from "../src/game/world/level";
import { BOOKS, BUU_TALKS, WORK_LINES } from "../src/game/dialogue/officeLines";

describe("la oficina en calma", () => {
  it("Buu siempre encuentra una esquina junto al muro de fuera a la que se puede llegar", () => {
    for (let floor = 1; floor <= 40; floor++) {
      const level = generateLevel(floor, floor * 977);
      const colliders = levelColliders(level);
      const spot = buuCorner(level, level.playerStart, colliders);
      expect(spot, `piso ${floor}`).not.toBeNull();
      expect(blocksPoint(colliders, spot!.x, spot!.z, 0.3)).toBe(false);
      expect(findPath(level, level.playerStart, spot!, colliders)).not.toBeNull();
      expect(Math.abs(spot!.outX) + Math.abs(spot!.outZ)).toBe(1);
    }
  });

  it("los libros son de todo el mundo y no se repiten", () => {
    expect(new Set(BOOKS.map(([title]) => title)).size).toBe(BOOKS.length);
    expect(new Set(BOOKS.map(([, , place]) => place)).size).toBeGreaterThan(25);
    expect(new Set(WORK_LINES).size).toBe(WORK_LINES.length);
    expect(new Set(BUU_TALKS.flatMap((talk) => talk.lines)).size).toBe(BUU_TALKS.length * 3);
  });
});
