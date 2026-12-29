import { describe, it, expect } from "vitest"
import { generateLevel, xStationForLevel } from "../src/game/world/level.ts"
import {
  canExtinguish, EXTINGUISHER_COVERS, EXTINGUISHER_ORDER, EXTINGUISHER_VISUALS,
  FIRE_COVERS, FIRE_TYPES, fireTypeForFurnitureKind, idealExtinguisherForFireType,
  misuseOf, nextExtinguisher, parseExtinguisherType, parseFireType,
} from "../src/game/rules/extinguishers.ts"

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
  it("el Tipo X apaga todas las clases y su estación va junto a la escalera", () => {
    for (const fire of FIRE_TYPES) expect(canExtinguish(fire, "X")).toBe(true)
    expect(parseExtinguisherType("X")).toBe("X")
    expect(EXTINGUISHER_VISUALS.X.body).toBe("#f7c948")
    const level = generateLevel(3, 12345)
    const st = xStationForLevel(level)
    expect(st.extinguisher).toBe("X")
    expect(st.x).toBeGreaterThan(level.stairs.x)
    expect(st.z).toBeLessThan(level.stairs.z)
    const room = level.rooms[st.room]
    expect(st.x).toBeGreaterThan(room.x0)
    expect(st.x).toBeLessThan(room.x1)
    expect(st.z).toBeGreaterThan(room.z0)
    expect(st.z).toBeLessThan(room.z1)
  })
  it("visuales fieles: cada extintor lleva el cuerpo y la banda de su agente, y no hay dos iguales", () => {
    expect(EXTINGUISHER_VISUALS.D.body).toBe("#e3a008")
    expect(EXTINGUISHER_VISUALS.D.band).toBe("#3b3832")
    expect(EXTINGUISHER_VISUALS.K.body).toBe("#dde2e4")
    expect(EXTINGUISHER_VISUALS.K.band).toBe("#f0c419")
    expect(EXTINGUISHER_VISUALS.ABC.body).toBe("#c1272d")
    expect(new Set(Object.values(EXTINGUISHER_VISUALS).map((v) => v.body + v.band)).size).toBe(7)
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

describe("extinguisher showcase", () => {
  it("places the 6 types once each in 6 distinct random rooms, top corner, clear surroundings", () => {
    const layouts = new Set<string>()
    for (let floor = 1; floor <= 2; floor++) {
      for (let seed = 1; seed <= 4; seed++) {
        const level = generateLevel(floor, seed * 7919 + floor)
        expect(level.rooms.length).toBe(12)
        const stations = level.extinguisherStations
        expect(stations.length).toBe(EXTINGUISHER_ORDER.length)
        for (const type of EXTINGUISHER_ORDER) {
          expect(stations.filter((st) => st.extinguisher === type).length).toBe(1)
        }
        expect(new Set(stations.map((st) => st.room)).size).toBe(stations.length)
        layouts.add(stations.map((st) => `${st.room}:${st.extinguisher}`).sort().join("|"))
        for (const st of stations) {
          const room = level.rooms[st.room]
          expect(room).toBeTruthy()
          expect(st.x).toBeGreaterThanOrEqual(room.x0 + 0.4)
          expect(st.z).toBeGreaterThanOrEqual(room.z0 + 0.4)
          expect(st.x).toBeLessThanOrEqual(room.x0 + 1.15)
          expect(st.z).toBeLessThanOrEqual(room.z0 + 1.15)
          for (const f of level.furniture) {
            if (f.room !== room.id) continue
            const dist = Math.hypot(Math.max(Math.abs(st.x - f.x) - f.w / 2, 0), Math.max(Math.abs(st.z - f.z) - f.d / 2, 0))
            expect(dist).toBeGreaterThanOrEqual(0.9)
          }
          for (const art of level.wallArt) {
            expect(Math.hypot(art.x - st.x, art.z - st.z)).toBeGreaterThan(1.0)
          }
        }
      }
    }
    // El reparto de salas y tipos cambia entre semillas.
    expect(layouts.size).toBeGreaterThan(1)
  })
  it("distribution of fire types per floor is varied", () => {
    const seen = new Set<string>()
    for (let seed = 1; seed <= 3; seed++) {
      for (const sp of generateLevel(2, seed * 31).spawns) seen.add(sp.fireType)
    }
    expect(seen.size).toBeGreaterThanOrEqual(3)
  })
})

it("cada extintor equivocado tiene su consecuencia real y su explicación", () => {
  for (const type of EXTINGUISHER_ORDER) for (const fire of FIRE_TYPES) if (!canExtinguish(fire, type)) expect(misuseOf(type, fire).lesson.length, `${type} en ${fire}`).toBeGreaterThan(20)
  expect(misuseOf("A", "C")).toMatchObject({ effect: "shock", spreads: true })
  expect(misuseOf("A", "K").effect).toBe("boil")
  expect(misuseOf("BC", "D").effect).toBe("blast")
  expect(misuseOf("BC", "A").spreads).toBe(false)
})
