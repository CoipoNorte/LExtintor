import { expect, it } from "vitest";
import { BAG_ROOM, BASKET_FRUIT, BLANKET_ROOM, Larder, TREE } from "../src/game/rules/larder";
import { basketsOf, HARVEST, nextCrop, strokeDistance } from "../src/game/arcade/carrots";
import { FEAST_BITES, HAUL_LAID, LAND_LINES } from "../src/game/dialogue/landLines";
import { LAND_SPOTS } from "../src/game/world/campLands";
import { LAND_LOOKS } from "../src/game/actors/rabbitCast";
import { generateLodgeLevel, LODGE_FOLK } from "../src/game/world/lodgeLevel";
import { blocksPoint } from "../src/game/world/geometry";
import { levelColliders } from "../src/game/world/level";

it("el árbol se llena de agua, suelta tres frutas y descansa un minuto", () => {
  const larder = new Larder();
  expect(larder.soak("a", TREE.fill / 2)).toBe("filling");
  expect(larder.soak("a", TREE.fill / 2 + 0.01)).toBe("full");
  expect(larder.soak("a", 5)).toBe("resting");
  larder.grow(59);
  expect(larder.soak("a", 5)).toBe("resting");
  larder.grow(1.1);
  expect(larder.soak("a", 0.5), "se puede volver a regar").toBe("filling");
  expect([TREE.drop, TREE.rest]).toEqual([3, 60]);
  // A medio regar, se va secando.
  larder.grow(30);
  expect(larder.trees.size).toBe(0);
});

it("cinco frutas hacen una canasta y va al bolsillo", () => {
  const larder = new Larder();
  for (let i = 1; i < BASKET_FRUIT; i++) expect(larder.gather()).toBe("fruit");
  expect(larder.gather()).toBe("basket");
  expect([larder.picked, larder.hands]).toEqual([0, "fruit"]);
  expect(larder.holding, "primero se ve en las patas").toBe(true);
  larder.update(4, false);
  larder.grow(0);
  while (larder.take("wine"));
  expect(larder.bag).toHaveLength(BAG_ROOM);
  larder.picked = BASKET_FRUIT - 1;
  expect(larder.gather(), "sin sitio, la fruta espera en el suelo").toBeNull();
});

it("lo dejado en el mantel se queda hasta terminar el pícnic", () => {
  const larder = new Larder();
  const mat = { id: "m" };
  const kinds = ["fruit", "carrot", "sandwich", "wine"] as const;
  for (const kind of kinds) expect(larder.take(kind)).toBe(true);
  for (const kind of kinds) {
    expect(larder.lay(larder.key(mat), kind)).toBe(kind);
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
  for (let i = 0; i < 100; i++) expect(nextCrop(40, Math.random, true).kind, "sin topos en la tierra revuelta").not.toBe("mole");
  expect(nextCrop(0, () => 0.5, true).wait).toBeLessThan(nextCrop(HARVEST.seconds, () => 0.5).wait);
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
