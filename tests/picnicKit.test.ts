import { beforeEach, expect, it, vi } from "vitest";
const saved = new Map<string, string>();
vi.stubGlobal("localStorage", { getItem: (k: string) => saved.get(k) ?? null, setItem: (k: string, v: string) => void saved.set(k, v), removeItem: (k: string) => void saved.delete(k) });
import { dutyGuide } from "../src/game/rules/missionGuide";
import { BRIGADE } from "../src/game/rules/brigade";
import { PIECES, PicnicKit } from "../src/game/rules/picnicKit";

beforeEach(() => saved.clear());
it("el pícnic se arma con las tres piezas, se guarda entre mapas y se gasta una vez", () => {
  const kit = new PicnicKit();
  kit.take("manta");
  expect(kit.spend()).toBe(false);
  const later = new PicnicKit();
  expect(later.missing).toEqual(["canasta", "termo"]);
  for (const id of PIECES) later.take(id);
  expect(later.spend()).toBe(true);
  expect(new PicnicKit().held.size).toBe(0);
});
it("cada misión dice cuál, cómo y con qué botón", () => {
  const keys = { move: "el joystick", spray: "SOLTAR", act: "ACCIÓN", swap: "CAMBIO", map: "MAPA" };
  for (const { missions } of Object.values(BRIGADE)) for (const { duty, want } of missions) for (const spot of [null, { name: "Coihue", label: "Cortar verdura" }]) {
    const { which, how } = dutyGuide(duty, want, spot, keys);
    if (spot) expect(which.toLowerCase(), duty).toContain("coihue");
    expect(which.length, which).toBeLessThan(90); expect(how.length, how).toBeLessThan(190);
    if (want) expect(how).toContain(`fuegos ${want}`);
  }
});
