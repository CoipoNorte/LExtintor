import { describe, expect, it } from "vitest";
import { ARCADE_NAMES } from "../src/game/arcade";
import { GAME_CONTROLS, modeOf, needsMotion, readModes } from "../src/game/gameControls";
import { easeTurn, flatness } from "../src/game/gyro";

describe("control de cada minijuego", () => {
  it("todos tienen su ficha", () => {
    for (const id of Object.keys(ARCADE_NAMES)) expect(GAME_CONTROLS, id).toHaveProperty(id);
  });
  it("conserva el ajuste antiguo de la abeja y descarta lo que no vale", () => {
    expect(readModes(undefined, "tilt")).toEqual({ bees: "tilt" });
    expect(readModes({ bees: "drag", bow: "tilt", canoe: "touch", nada: "gyro" }, "tilt")).toEqual({ bees: "drag", canoe: "touch" });
  });
  it("mirar sigue al giroscopio general salvo que se elija otra cosa; mover, nunca", () => {
    expect(modeOf("bow", {}, true)).toBe("gyro");
    expect(modeOf("bow", { bow: "drag" }, true)).toBe("drag");
    expect(modeOf("photo", { photo: "gyro" }, false)).toBe("gyro");
    expect(modeOf("kite", {}, true)).toBe("drag");
    expect([needsMotion({ canoe: "touch" }), needsMotion({ canoe: "tilt" })]).toEqual([false, true]);
  });
});

describe("giroscopio suavizado", () => {
  /** Lo que gira la vista con lecturas a 60 Hz. */
  const run = (reading: (i: number) => number, frames: number) => {
    let left = 0; let seen = 0; let last = 0; const steps: number[] = [];
    for (let i = 0; i < frames; i++) { const now = reading(i); left += now - last; last = now; const move = easeTurn(left, 1 / 60); left -= move; seen += move; steps.push(move); }
    return { seen, steps };
  };
  it("el pulso de la mano no mueve la vista", () => {
    const { steps } = run((i) => (i % 2 ? 0.0015 : -0.0015), 240);
    expect(Math.max(...steps.map(Math.abs))).toBe(0);
  });
  it("temblando mientras gira, el paso sale parejo", () => {
    const { steps } = run((i) => i * 0.004 + (i % 2 ? 0.002 : -0.002), 240);
    const late = steps.slice(60);
    expect(Math.min(...late)).toBeGreaterThan(0.002);
    expect(Math.max(...late)).toBeLessThan(0.006);
  });
  it("un giro grande llega entero y enseguida", () => {
    expect(run((i) => Math.min(1, i / 12), 24).seen).toBeGreaterThan(0.97);
  });
  it("tumbar el teléfono cuenta igual de pie y apaisado", () => {
    expect(flatness(0, 40, 0, 0) - flatness(0, 60, 0, 0)).toBeCloseTo((20 * Math.PI) / 180, 2);
    expect(flatness(0, 0, -40, 90) - flatness(0, 0, -60, 90)).toBeCloseTo((20 * Math.PI) / 180, 2);
  });
});
