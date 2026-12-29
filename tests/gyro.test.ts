import { describe, expect, it } from "vitest";
import { gazeTurn, screenPose, sideLean } from "../src/game/input/gyro";

const turn = (a: [number, number, number], b: [number, number, number], screen = 0) => gazeTurn(screenPose(...a, screen), screenPose(...b, screen));

describe("inclinar para llevar a la abeja", () => {
  it("bajar el lado derecho lleva a la derecha, en vertical y en horizontal", () => {
    expect(sideLean(45, 0, 0)).toBeCloseTo(0, 3);
    expect(sideLean(45, 20, 0)).toBeGreaterThan(0.2);
    expect(sideLean(45, -20, 0)).toBeLessThan(-0.2);
    // Apaisado, lo que cae a la derecha es la parte de arriba del teléfono, o la de abajo.
    expect(sideLean(20, -45, 90)).toBeGreaterThan(0.2);
    expect(sideLean(20, 45, 270)).toBeLessThan(-0.2);
  });
});

describe("giroscopio en primera persona", () => {
  it("de pie, girar a la derecha mira a la derecha y levantarlo mira arriba", () => {
    expect(turn([90, 90, 0], [88, 90, 0]).yaw).toBeCloseTo((2 * Math.PI) / 180, 2);
    const up = turn([90, 80, 0], [90, 83, 0]);
    expect(up.pitch).toBeCloseTo((3 * Math.PI) / 180, 2);
    expect(up.yaw).toBeCloseTo(0, 3);
  });
  it("inclinado como se sostiene normalmente, el giro sigue siendo completo", () => {
    expect(turn([90, 45, 0], [87, 45, 0]).yaw).toBeCloseTo((3 * Math.PI) / 180, 2);
  });
  it("en horizontal los ejes acompañan a la pantalla", () => {
    // Apaisado con la parte de arriba a la izquierda: gamma negativa levanta la vista.
    const now = turn([0, 0, -80], [0, 0, -83], 90);
    expect(now.pitch).toBeCloseTo((3 * Math.PI) / 180, 2);
    expect(Math.abs(now.yaw)).toBeLessThan(0.005);
    expect(turn([90, 0, -88], [87, 0, -88], 90).yaw).toBeGreaterThan(0.04);
  });
});
