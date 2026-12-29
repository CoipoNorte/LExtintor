import { describe, expect, it } from "vitest";
import { FramePacer } from "../src/game/render/framePacer";

/** Simula una pantalla durante diez segundos, con el temblor habitual de los refrescos. */
function run(fps: number, hz: number, seconds = 10) {
  const pacer = new FramePacer(0, fps);
  let frames = 0;
  let time = 0;
  for (let i = 1; i <= hz * seconds; i++) {
    const dt = pacer.step((i * 1000) / hz + Math.sin(i * 7) * 0.8);
    if (dt === null) continue;
    frames++;
    time += dt;
  }
  return { rate: frames / seconds, time };
}

describe("ritmo de fotogramas", () => {
  for (const fps of [60, 40, 30, 24]) {
    for (const hz of [60, 90, 120]) {
      it(`a ${fps} fps en ${hz} Hz cumple el límite y el juego va a velocidad real`, () => {
        const { rate, time } = run(fps, hz);
        expect(rate).toBeGreaterThan(fps * 0.95);
        expect(rate).toBeLessThan(fps * 1.05);
        expect(time).toBeGreaterThan(9.9);
        expect(time).toBeLessThan(10.01);
      });
    }
  }

  it("si el teléfono solo da 20 fps, el juego no va a cámara lenta", () => {
    expect(run(60, 20).time).toBeGreaterThan(9.9);
  });

  it("al volver de una pausa no hay un salto de tiempo", () => {
    const pacer = new FramePacer(0, 30);
    pacer.reset(60_000);
    expect(pacer.step(60_034)).toBeCloseTo(0.034, 3);
  });
});
