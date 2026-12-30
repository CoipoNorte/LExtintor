import { beforeEach, expect, it } from "vitest";
import { Battery, Finds, SCOOTER } from "../src/game/rules/finds";

const saved = new Map<string, string>();
beforeEach(() => { saved.clear(); Object.assign(globalThis, { localStorage: { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => saved.set(k, v) } }); });

it("el escúter anda un minuto, espera medio y no parte a medio cargar", () => {
  const b = new Battery(); let time = 0;
  while (b.tick(0.1, true, true, false) === null) time += 0.1;
  expect(time).toBeCloseTo(SCOOTER.charge, 0); expect(b.flat).toBe(true);
  for (let t = 0; t < SCOOTER.refill - 1; t += 0.1) b.tick(0.1, false, false, false);
  expect(b.flat).toBe(true); expect(b.wait).toBeGreaterThan(0);
  for (let t = 0; t < 1.5; t += 0.1) b.tick(0.1, false, false, false);
  expect([b.flat, b.wait]).toEqual([false, 0]);
});
it("con sol y viento no se agota, y se guarda tras cinco segundos quieto", () => {
  const b = new Battery();
  for (let t = 0; t < 200; t += 0.1) expect(b.tick(0.1, true, true, true)).toBeNull();
  let still = 0; while (b.tick(0.1, true, false, true) === null) still += 0.1;
  expect(still).toBeCloseTo(SCOOTER.idle, 0);
});
it("lo encontrado se guarda y un guardado roto no rompe nada", () => {
  new Finds().set({ scooter: "ready", sun: true, kits: 2, worn: false });
  const f = new Finds(); expect([f.scooter, f.sun, f.endless, f.kits, f.worn]).toEqual(["ready", true, false, 2, false]);
  f.set({ wind: true }); expect(new Finds().endless).toBe(true);
  saved.set("patitas:cosas:v1", '{"scooter":"volador","kits":"x"}');
  expect([new Finds().scooter, new Finds().kits]).toEqual(["none", 0]);
});
it("MiPudu se guarda roto y reparado, y un guardado antiguo empieza sin él", () => {
  saved.set("patitas:cosas:v1", '{"scooter":"ready"}'); expect(new Finds().pet).toBe("none");
  new Finds().set({ pet: "broken" }); expect([new Finds().pet, new Finds().scooter]).toEqual(["broken", "ready"]);
});
