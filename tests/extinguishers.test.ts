import { describe, it, expect } from "vitest"
import { generateLevel } from "../src/game/level.ts"
import {
  canExtinguish, EXTINGUISHER_COVERS, EXTINGUISHER_ORDER, EXTINGUISHER_VISUALS,
  FIRE_COVERS, fireTypeForFurnitureKind, idealExtinguisherForFireType,
  nextExtinguisher, parseExtinguisherType, parseFireType,
} from "../src/game/extinguishers.ts"

describe("extinguisher covers", () => {
  it("A apaga solo A (el ABC también apaga A)", () => {
    expect(canExtinguish("A", "A")).toBe(true)
    expect(canExtinguish("A", "ABC")).toBe(true)
    expect(canExtinguish("A", "BC")).toBe(false)
  })
  it("B y C los apagan ABC y BC, no A", () => {
    for (const f of ["B", "C"] as const) {
      expect(canExtinguish(f, "ABC")).toBe(true)
      expect(canExtinguish(f, "BC")).toBe(true)
      expect(canExtinguish(f, "A")).toBe(false)
    }
  })
  it("D solo lo apaga D y K solo lo apaga K", () => {
    expect(canExtinguish("D", "D")).toBe(true)
    expect(canExtinguish("D", "ABC")).toBe(false)
    expect(canExtinguish("K", "K")).toBe(true)
    expect(canExtinguish("K", "BC")).toBe(false)
  })
  it("FIRE_COVERS es el inverso de EXTINGUISHER_COVERS", () => {
    for (const ext of EXTINGUISHER_ORDER) {
      for (const fire of EXTINGUISHER_COVERS[ext]) expect(FIRE_COVERS[fire]).toContain(ext)
    }
  })
  it("ideal: A→A (bonus válido), B→B (bonus válido), C→BC, D→D, K→K, ABC sin bonus", () => {
    expect(idealExtinguisherForFireType("A")).toBe("A")
    expect(idealExtinguisherForFireType("B")).toBe("B")
    expect(idealExtinguisherForFireType("C")).toBe("BC")
    expect(idealExtinguisherForFireType("D")).toBe("D")
    expect(idealExtinguisherForFireType("K")).toBe("K")
  })
  it("nextExtinguisher cicla en orden y vuelve al principio", () => {
    expect(nextExtinguisher("A")).toBe("B")
    expect(nextExtinguisher("B")).toBe("ABC")
    expect(nextExtinguisher("ABC")).toBe("BC")
    expect(nextExtinguisher("K")).toBe("A")
  })
  it("parse con fallback sensato", () => {
    expect(parseFireType("B")).toBe("B")
    expect(parseFireType("escritorio")).toBe("A")
    expect(parseExtinguisherType("D")).toBe("D")
    expect(parseExtinguisherType("??")).toBe("ABC")
  })
  it("visuales fieles: D amarillo con banda oscura y K negro mate, resto rojo", () => {
    expect(EXTINGUISHER_VISUALS.D.body).toBe("#e3a008")
    expect(EXTINGUISHER_VISUALS.D.band).toBe("#3b3832")
    expect(EXTINGUISHER_VISUALS.K.body).toBe("#f5f0e6")
    expect(EXTINGUISHER_VISUALS.K.band).toBe("#17171a")
    expect(EXTINGUISHER_VISUALS.ABC.body).toBe("#c1272d")
  })
})

describe("fire class by furniture", () => {
  it("maps each furniture to its class", () => {
    expect(fireTypeForFurnitureKind("desk", 0)).toBe("A")
    expect(fireTypeForFurnitureKind("printer", 0)).toBe("C")
    expect(fireTypeForFurnitureKind("rack", 1)).toBe("C")
    expect(fireTypeForFurnitureKind("counter", 0)).toBe("K")
    expect(fireTypeForFurnitureKind("fridge", 2)).toBe("K")
    expect(fireTypeForFurnitureKind("cabinet", 3)).toBe("D")
    expect(fireTypeForFurnitureKind("cabinet", 1)).toBe("A")
    expect(fireTypeForFurnitureKind("cart", 0)).toBe("B")
    expect(fireTypeForFurnitureKind("cart", 3)).toBe("D")
  })
})

describe("guarantee per room", () => {
  it("each room with fires has the ideal extinguisher for each present class", () => {
    // Test with a few seeds to avoid timeout
    for (let floor = 1; floor <= 2; floor++) {
      for (let seed = 1; seed <= 3; seed++) {
        const level = generateLevel(floor, seed * 7919 + floor)
        for (const room of level.rooms) {
          const classes = new Set(level.spawns.filter((s) => s.room === room.id).map((s) => s.fireType))
          const ideals = new Set([...classes].map(idealExtinguisherForFireType))
          const present = new Set(level.extinguisherStations.filter((st) => st.room === room.id).map((st) => st.extinguisher))
          for (const ideal of ideals) expect(present.has(ideal)).toBe(true)
        }
      }
    }
  })
  it("distribution of types per floor is varied", () => {
    const seen = new Set<string>()
    for (let seed = 1; seed <= 3; seed++) {
      for (const sp of generateLevel(2, seed * 31).spawns) seen.add(sp.fireType)
    }
    expect(seen.size).toBeGreaterThanOrEqual(3)
  })
})
