import { beforeEach, describe, expect, it, vi } from "vitest";
import { FirstSteps, STEPS, STEPS_KEY } from "../src/game/rules/firstSteps";
import { TapWalk } from "../src/game/input/tapWalk";
import { reach, resetStory } from "../src/game/dialogue/story";

const keys = { move: "MOVER", spray: "APAGAR", act: "ACCIÓN", swap: "CAMBIAR", map: "MAPA" };
beforeEach(() => {
  const box = new Map<string, string>();
  vi.stubGlobal("localStorage", { getItem: (k: string) => box.get(k) ?? null, setItem: (k: string, v: string) => void box.set(k, v), removeItem: (k: string) => void box.delete(k) });
  resetStory();
});

describe("Primeros pasos", () => {
  it("van en orden, se guardan y terminan", () => {
    const steps = new FirstSteps();
    for (const step of STEPS) { expect(steps.current()?.id).toBe(step.id); expect(steps.finish(step.id)).toBe(true); expect(steps.finish(step.id)).toBe(false); }
    expect(steps.complete).toBe(true);
    expect(steps.current()).toBeNull();
    expect(new FirstSteps().current()).toBeNull();
  });
  it("hacer algo antes de tiempo también cuenta, y lo imposible se salta", () => {
    const steps = new FirstSteps();
    steps.finish("map");
    for (const id of ["walk", "talk", "enter", "use", "leave"] as const) steps.finish(id);
    expect(steps.current()?.id).toBe("bag");
    expect(steps.current((id) => id !== "bag")?.id).toBe("shop");
    expect(steps.current((id) => !["bag", "shop", "home"].includes(id))?.id).toBe("task");
  });
  it("no molesta a quien ya jugaba, pero se puede pedir", () => {
    reach("libre");
    const steps = new FirstSteps();
    expect(steps.current()).toBeNull();
    steps.restart();
    expect(steps.current()?.id).toBe("walk");
    steps.stop();
    expect(new FirstSteps().on).toBe(false);
  });
  it("aguanta un guardado dañado", () => {
    localStorage.setItem(STEPS_KEY, "{mal");
    expect(new FirstSteps().current()?.id).toBe("walk");
    localStorage.setItem(STEPS_KEY, '{"on":true,"at":"x"}');
    expect(new FirstSteps().current()?.id).toBe("walk");
  });
  it("cada paso cabe en la tarjeta", () => { for (const s of STEPS) expect(s.how(keys).length, s.id).toBeLessThan(120); });
});

describe("tocar para ir", () => {
  it("si algo estorba, avisa y conserva el destino para buscar otra ruta", () => {
    const walk = new TapWalk<"act">((_, to) => [to]);
    walk.go({ x: 0, z: 0 }, { x: 5, z: 0 }, "act");
    let out = walk.steer({ x: 0, z: 0 }, 0.1);
    for (let i = 0; i < 20 && !out.lost; i++) out = walk.steer({ x: 0, z: 0 }, 0.1);
    expect(out.lost).toBe(true);
    expect(walk.last).toEqual({ goal: { x: 5, z: 0 }, aim: "act" });
  });
});
it("cada propiedad está en un local de su zona, y tras esa puerta está la de la casa", async () => {
  const { ESTATES } = await import("../src/game/rules/estate"), { siteOf } = await import("../src/game/sites"), { getScenario } = await import("../src/game/world/scenarios");
  for (const e of ESTATES) {
    const wing = siteOf(e.zone)!.wings![e.wing];
    expect(wing, e.id).toBeTruthy();
    expect(wing.generate(getScenario(e.zone)!).doors?.some((d) => d.to === `home:${e.id}`), e.id).toBe(true);
  }
});
