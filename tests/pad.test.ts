import assert from "node:assert/strict";
import { test, vi } from "vitest";
import { nearest } from "../src/components/ui/padMenu";
import { readPad, stick, translate, type RawPad } from "../src/game/input/pad";

const pad = (over: Partial<RawPad> = {}, down: number[] = [], count = 17): RawPad => ({ index: 0, connected: true, mapping: "standard", axes: [0, 0, 0, 0], buttons: Array.from({ length: count }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })), ...over });

test("la palanca hacia arriba avanza y el centro no se mueve solo", () => {
  assert.deepEqual(translate(pad({ axes: [0, -1, 0, 0] })).move, { x: 0, y: 1 });
  assert.equal(translate(pad({ axes: [1, 0, 0, 0] })).move.x, 1);
  assert.deepEqual(stick(0.1, 0.1), { x: 0, y: 0 });
  assert.ok(stick(0.3, 0).x > 0 && stick(0.3, 0).x < 0.2, "un toque leve mueve poco");
  assert.ok(stick(0.93, 0).x >= 0.999, "el tope llega antes del borde");
});

test("la cruceta vale en mandos estándar y en los que Linux no traduce", () => {
  assert.deepEqual(translate(pad({}, [12])).move, { x: 0, y: 1 });
  const linux = (axes: number[], down: number[] = []) => translate(pad({ mapping: "", axes }, down, 11));
  assert.deepEqual(linux([0, 0, -1, 0, 0, -1, 0, -1]).move, { x: 0, y: 1 });
  const aim = linux([0, 0, -1, 0.95, 0, 1, 0, 0], [7]);
  assert.ok(aim.look.x > 0.99 && aim.rt && !aim.lt && aim.start);
});

test("un aparato con ejes clavados no secuestra el control", () => {
  const ghost = pad({ index: 0, axes: [-1, -1, 0, 0] });
  const real = pad({ index: 1 });
  let pads: RawPad[] = [ghost, real];
  vi.stubGlobal("navigator", { getGamepads: () => pads });
  assert.equal(readPad(), null);
  pads = [ghost, pad({ index: 1 }, [0])];
  assert.equal(readPad()?.a, true);
  assert.equal(readPad()?.move.x, 0);
});

test("en los menús se salta al botón de al lado, no al más cercano en diagonal", () => {
  const box = (left: number, top: number, width = 100, height = 40) => ({ left, top, width, height, right: left + width, bottom: top + height }) as DOMRect;
  const from = box(0, 0);
  assert.equal(nearest(from, [box(120, 45), box(0, 90)], 0, 1), 1);
  assert.equal(nearest(from, [box(0, 45), box(160, 0)], 1, 0), 1);
  assert.equal(nearest(from, [box(0, 45)], 0, -1), -1);
});
