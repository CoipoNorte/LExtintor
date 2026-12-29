import { expect, it, vi } from "vitest";

vi.stubGlobal("localStorage", { getItem: () => null, setItem: () => undefined });
import { DECOR, HOME_CELLAR, HOME_FLOORS, HOME_MAIN, type Placed } from "../src/game/rules/home";
import { DecorGrid, magnet, STEP } from "../src/game/rules/homeDecorator";
import { fits, HOME_PLANS } from "../src/game/world/homeLevel";

const at = (piece: string, x: number, z: number, r = 0, floor: Placed["floor"] = HOME_CELLAR): Placed => ({ piece, floor, x, z, r });

it("cerca de una pared se arrima y le da la espalda; girado a mano, se respeta", () => {
  const { w, d } = HOME_PLANS[HOME_CELLAR];
  const north = magnet(at("sofa", 0.6, -d / 2 + 0.9, 2), []);
  expect([north.r, north.ok]).toEqual([0, true]); expect(north.z).toBeCloseTo(-d / 2 + 0.18 + 0.45); expect(north.guides.some((g) => g.wall)).toBe(true);
  const west = magnet(at("sofa", -w / 2 + 0.8, 0.6), []);
  expect([west.r, west.ok]).toEqual([1, true]); expect(west.x).toBeCloseTo(-w / 2 + 0.18 + 0.45);
  expect(magnet(at("sofa", 0.6, -d / 2 + 0.9, 2), [], false).r).toBe(2);
});

it("en medio usa la rejilla, y junto a otro mueble se alinea con él", () => {
  const alone = magnet(at("mesa", 0.57, 0.31), []);
  for (const n of [alone.x, alone.z]) expect(Math.abs(n / STEP - Math.round(n / STEP))).toBeLessThan(1e-9);
  const sofa = at("sofa", 0.4, -0.9), beside = magnet(at("mesa", 1.98, -0.83), [sofa]);
  // Pegada al costado (1 + 0,5) y con el mismo centro.
  expect(beside.ok).toBe(true); expect(beside.x).toBeCloseTo(1.9); expect(beside.guides.length).toBe(2);
});

it("si el sitio está ocupado busca el hueco de al lado, y nunca dice que cabe donde no cabe", () => {
  const sofa = at("sofa", 0.4, 0), pushed = magnet(at("silla", 0.4, 0.25), [sofa]);
  expect(pushed.ok).toBe(true); expect(fits({ ...at("silla", pushed.x, pushed.z), r: pushed.r }, [sofa])).toBe(true);
  let good = 0, all = 0;
  for (const floor of HOME_FLOORS) for (const d of DECOR.filter((_, i) => i % 5 === 0)) for (let k = 0; k < 24; k++) {
    const plan = HOME_PLANS[floor], p = at(d.id, Math.sin(k * 2.4) * plan.w / 2, Math.cos(k * 1.7) * plan.d / 2, k % 4, floor), snap = magnet(p, []);
    all++; if (snap.ok) { good++; expect(fits({ ...p, ...snap }, [])).toBe(true); }
  }
  expect(good / all).toBeGreaterThan(0.6);
});

it("la rejilla se monta, dibuja las guías y se desmonta", () => {
  const grid = new DecorGrid(HOME_MAIN), snap = magnet(at("sofa", 4, -3, 0, HOME_MAIN), []);
  grid.update(snap, 1); expect(grid.group.children.length).toBe(3); grid.dispose();
});
