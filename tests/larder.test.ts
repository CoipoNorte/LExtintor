import { expect, it } from "vitest";
import { BASKET_FRUIT, BLANKET_ROOM, Larder, RIPEN } from "../src/game/larder";
import { basketsOf, HARVEST, nextCrop, strokeDistance } from "../src/game/arcade/carrots";
import { FEAST_BITES, HAUL_LAID, LAND_LINES } from "../src/game/landLines";
import { LAND_SPOTS } from "../src/game/campLands";
import { LAND_LOOKS } from "../src/game/rabbitCast";
import { generateLodgeLevel, LODGE_FOLK } from "../src/game/lodgeLevel";
import { blocksPoint } from "../src/game/geometry";
import { levelColliders } from "../src/game/level";

it("un árbol regado da cinco frutas y con la quinta aparece la canasta", () => {
  const larder = new Larder();
  expect(larder.pluck("a")).toBeNull();
  expect(larder.irrigate("a")).toBe(true);
  expect(larder.irrigate("a")).toBe(false);
  expect(larder.pluck("a")).toBeNull();
  larder.grow(RIPEN);
  for (let i = 1; i < BASKET_FRUIT; i++) expect(larder.pluck("a")?.basket).toBe(false);
  expect(larder.pluck("a")?.basket).toBe(true);
  expect(larder.hands).toBe("fruit");
  expect(larder.irrigate("a"), "se puede volver a regar").toBe(true);
});

it("lo dejado en el mantel se queda hasta terminar el pícnic", () => {
  const larder = new Larder();
  const mat = { id: "m" };
  for (const kind of ["fruit", "carrot", "sandwich", "wine"] as const) {
    expect(larder.take(kind)).toBe(true);
    expect(larder.take("wine"), "de una en una").toBe(false);
    expect(larder.lay(larder.key(mat))).toBe(kind);
    expect(FEAST_BITES[kind].line && HAUL_LAID[kind].length).toBeTruthy();
  }
  expect(larder.laidOn(mat)).toHaveLength(BLANKET_ROOM);
  larder.take("fruit");
  expect(larder.lay(larder.key(mat))).toBeNull();
  expect(larder.hands).toBe("fruit");
  larder.clear(mat);
  expect(larder.laidOn(mat)).toHaveLength(0);
});

it("las canastas de más esperan en el puesto", () => {
  const larder = new Larder();
  larder.harvest(3);
  expect([larder.hands, larder.crates]).toEqual(["carrot", 2]);
  larder.harvest(0);
  expect(larder.crates).toBe(2);
});

it("arrancar una zanahoria pide un gesto que pase por encima", () => {
  expect(strokeDistance({ x: -0.1, y: 0 }, { x: 0.1, y: 0 }, { x: 0, y: 0.01 })).toBeLessThan(HARVEST.reach);
  expect(strokeDistance({ x: -0.1, y: 0 }, { x: 0.1, y: 0 }, { x: 0, y: 0.3 })).toBeGreaterThan(HARVEST.reach);
  expect(basketsOf(29)).toBe(2);
  expect(nextCrop(HARVEST.seconds, () => 0.5).wait).toBeLessThan(nextCrop(0, () => 0.5).wait);
});

it("cada vecino nuevo tiene cara, voz y sitio; dentro de las cabañas nadie está encima de un mueble", () => {
  for (const { name } of [...LAND_SPOTS, ...LODGE_FOLK.flat()]) {
    expect(LAND_LOOKS[name], name).toBeDefined();
    expect(LAND_LINES[name]?.length, name).toBeGreaterThan(1);
  }
  LODGE_FOLK.forEach((folk, i) => {
    const level = generateLodgeLevel(i);
    const solid = levelColliders(level);
    for (const p of [...folk, level.playerStart]) expect(blocksPoint(solid, p.x, p.z, 0.28), `${i}: ${p.x}`).toBe(false);
  });
});
