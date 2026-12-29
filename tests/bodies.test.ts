import { expect, it } from "vitest";
import { ELBOW, slide, stepAside } from "../src/game/actors/bodies";

const walk = (from: { x: number; z: number }, dir: [number, number], others: Array<{ x: number; z: number; y?: number }>, steps = 120) => {
  const me = { ...from };
  let nearest = Infinity;
  for (let i = 0; i < steps; i++) {
    const at = slide(me, { x: me.x + dir[0] * 0.06, z: me.z + dir[1] * 0.06 }, others);
    me.x = at.x; me.z = at.z;
    for (const b of others) nearest = Math.min(nearest, Math.hypot(me.x - b.x, me.z - b.z));
  }
  return { me, nearest };
};

it("no se atraviesa a nadie: de frente se para y de refilón se rodea", () => {
  const front = walk({ x: -2, z: 0 }, [1, 0], [{ x: 0, z: 0 }]);
  expect(front.me.x).toBeLessThan(-ELBOW + 0.07);
  const side = walk({ x: -2, z: 0.2 }, [1, 0], [{ x: 0, z: 0 }]);
  expect(side.nearest).toBeGreaterThan(ELBOW - 1e-6);
  expect(side.me.x, "acaba al otro lado").toBeGreaterThan(1);
});

it("quien aparece encima puede salir, y a quien está en alto no se le toca", () => {
  expect(Math.hypot(...Object.values(walk({ x: 0.1, z: 0 }, [1, 0], [{ x: 0, z: 0 }], 20).me) as [number, number])).toBeGreaterThan(1);
  expect(walk({ x: -2, z: 0 }, [1, 0], [{ x: 0, z: 0, y: 1.5 }]).me.x).toBeGreaterThan(3);
});

it("quien se aparta se aleja de verdad", () => {
  const me = { x: 0, z: 0 };
  let b = { x: 0.5, z: 0 };
  for (let i = 0; i < 20; i++) b = stepAside(b, me, 0.03);
  expect(Math.hypot(b.x, b.z)).toBeGreaterThan(0.85);
  expect(Math.abs(b.z), "y hacia un lado").toBeGreaterThan(0.2);
});
