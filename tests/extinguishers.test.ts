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
  it("max 1 extinguisher per room, every fire has its ideal within 1 room, top corner placement, clear surroundings", () => {
    for (let floor = 1; floor <= 2; floor++) {
      for (let seed = 1; seed <= 3; seed++) {
        const level = generateLevel(floor, seed * 7919 + floor)
        const roomCenter = (r: (typeof level.rooms)[number]) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 })
        for (const room of level.rooms) {
          const stations = level.extinguisherStations.filter((st) => st.room === room.id)
          expect(stations.length).toBeLessThanOrEqual(1)
          const rc = roomCenter(room)
          const firesNear = level.spawns.filter((sp) => {
            const frc = roomCenter(level.rooms[sp.room])
            return Math.hypot(frc.x - rc.x, frc.z - rc.z) <= 6.51
          })
          if (!firesNear.length) {
            expect(stations.length).toBe(0)
            continue
          }
          expect(stations.length).toBe(1)
          const st = stations[0]
          // El tipo debe corresponder al ideal de algún fuego dentro de 1 habitación.
          expect(firesNear.some((sp) => idealExtinguisherForFireType(sp.fireType) === st.extinguisher)).toBe(true)
          // Visible top corner region and never inside a wall.
          expect(st.x).toBeGreaterThanOrEqual(room.x0 + 0.4)
          expect(st.z).toBeGreaterThanOrEqual(room.z0 + 0.4)
          expect(st.x).toBeLessThanOrEqual(room.x0 + 1.15)
          expect(st.z).toBeLessThanOrEqual(room.z0 + 1.15)
          // No furniture or wall art next to the extinguisher.
          for (const f of level.furniture) {
            if (f.room !== room.id) continue
            const dist = Math.hypot(Math.max(Math.abs(st.x - f.x) - f.w / 2, 0), Math.max(Math.abs(st.z - f.z) - f.d / 2, 0))
            expect(dist).toBeGreaterThanOrEqual(0.9)
          }
          for (const art of level.wallArt) {
            expect(Math.hypot(art.x - st.x, art.z - st.z)).toBeGreaterThan(1.0)
          }
        }
        // Cada foco del piso debe tener su extintor ideal en su sala o en una vecina.
        for (const sp of level.spawns) {
          const ideal = idealExtinguisherForFireType(sp.fireType)
          const frc = roomCenter(level.rooms[sp.room])
          const reachable = level.extinguisherStations.some((st) => {
            if (st.extinguisher !== ideal) return false
            const rc = roomCenter(level.rooms[st.room])
            return Math.hypot(rc.x - frc.x, rc.z - frc.z) <= 6.51
          })
          expect(reachable, `floor ${floor} seed ${seed}: falta extintor ${ideal} cerca del foco ${sp.fireType}`).toBe(true)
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
