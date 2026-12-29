import { describe, expect, it } from "vitest";
import { Cabinet } from "../src/game/arcade/flat/cabinet";
import { ARCADE_NAMES } from "../src/game/arcade";
import { GAME_CONTROLS, GRIPS, modeOf, needsMotion, readModes } from "../src/game/input/gameControls";
import { easeTurn, flatness } from "../src/game/input/gyro";

describe("control de cada minijuego", () => {
  it("todos tienen su ficha", () => {
    for (const id of Object.keys(ARCADE_NAMES)) expect(GAME_CONTROLS, id).toHaveProperty(id);
  });
  it("conserva el ajuste antiguo de la abeja y descarta lo que no vale", () => {
    expect(readModes(undefined, "tilt")).toEqual({ bees: "tilt" });
    expect(readModes({ bees: "drag", bow: "tilt", grapes: "touch", nada: "gyro" }, "tilt")).toEqual({ bees: "drag", grapes: "touch" });
  });
  it("mirar sigue al giroscopio general salvo que se elija otra cosa; mover, nunca", () => {
    expect(modeOf("bow", {}, true)).toBe("gyro");
    expect(modeOf("bow", { bow: "drag" }, true)).toBe("drag");
    expect(modeOf("photo", { photo: "gyro" }, false)).toBe("gyro");
    expect(modeOf("kite", {}, true)).toBe("drag");
    expect([needsMotion({ grapes: "touch" }), needsMotion({ canoe: "tilt" })]).toEqual([false, true]);
  });
});

describe("cada juego, sus mandos", () => {
  const host = { best: {}, keep: () => false, sfx: () => {}, buzz: () => {} };
  /** La cabina sin lienzo: solo lo que pasa de los dedos al juego. */
  const cabin = (id: "blocks" | "lanes" | "castle") => {
    const seen: Array<{ x: number; y: number; tap: boolean }> = [];
    const input = { held: false, pressed: false, jump: false, drag: { x: 0, y: 0 }, move: { x: 0, y: 0 }, at: null };
    const game = Object.assign(Object.create(Cabinet.prototype), { id, host, input, over: false, time: 0, pull: { x: 0, y: 0 }, trail: { x: 0, y: 0, idle: 0, beat: false, drop: 0 }, cursor: { x: 0, y: 0, keys: false }, paint: () => {}, game: { points: false, over: false, step: (_: number, i: { x: number; y: number; tap: boolean }) => { seen.push(i); return null; } } });
    const run = (frames: number, x = 0, y = 0) => { for (let i = 0; i < frames; i++) { input.drag.x = x; input.drag.y = y; game.play(1 / 60); } };
    return { seen, input, run };
  };
  it("moverse no dispara la acción, y deslizar va por pasos", () => {
    const blocks = cabin("blocks"); blocks.run(10, 0.021); blocks.run(10);
    expect(blocks.seen.filter((i) => i.x === 1)).toHaveLength(4);
    expect(blocks.seen.some((i) => i.tap)).toBe(false);
    blocks.run(4, 0, 0.03); expect(blocks.seen.at(-1)!.y).toBe(-1); blocks.run(30); expect(blocks.seen.at(-1)!.y).toBe(0);
    const lanes = cabin("lanes"); lanes.run(5, 0.02); lanes.run(20); expect(lanes.seen.filter((i) => i.x)).toHaveLength(1);
    lanes.run(5, 0, -0.02); expect(lanes.seen.filter((i) => i.tap)).toHaveLength(1);
  });
  it("saltar y lanzar agua son dos botones distintos", () => {
    const castle = cabin("castle"); castle.input.jump = true; castle.run(1);
    expect(castle.seen[0]).toMatchObject({ y: 1, tap: false });
  });
  it("con palanca nunca se ofrece tocar los lados: se pisaría con la acción", () => {
    for (const [id, grip] of Object.entries(GRIPS)) if (grip.hands === "stick" || grip.hands === "swipe") expect(GAME_CONTROLS[id as keyof typeof GRIPS].modes, id).not.toContain("touch");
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
