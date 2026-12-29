import { expect, it } from "vitest";
import { soundOf, tuneOf } from "../src/game/audio/babble";
import { DayClock, daylightAt } from "../src/game/world/dayLight";
import { feelingOf } from "../src/game/actors/expression";
import { LOOKS } from "../src/game/actors/faces";
import { easeOutBack, Gaze, Spring, Weight } from "../src/game/render/juice";

it("los muelles se pasan un poco, se asientan y aguantan un tirón de imagen", () => {
  const s = new Spring(); let top = 0;
  for (let i = 0; i < 180; i++) top = Math.max(top, s.step(1, 1 / 60));
  expect(top).toBeGreaterThan(1.02); expect(s.value).toBeCloseTo(1, 2);
  expect(Math.abs(new Spring().step(1, 5))).toBeLessThan(3);
  expect([easeOutBack(0), easeOutBack(1)].map((v) => Math.round(v * 1e6) / 1e6)).toEqual([0, 1]); expect(easeOutBack(0.7)).toBeGreaterThan(1);
});
it("al arrancar el cuerpo se queda atrás; al frenar se vence y vuelve al sitio", () => {
  const joint = () => ({ rotation: { x: 0, y: 0 }, scale: { x: 1, y: 1, z: 1 } }), w = new Weight();
  const frame = (pace: number) => { const rig = { body: joint(), head: joint(), earL: joint(), earR: joint() }; w.update(rig, pace, 1 / 60); return rig; };
  const lean = (pace: number, n: number) => Array.from({ length: n }, () => frame(pace).body.rotation.x);
  expect(Math.min(...lean(1, 20))).toBeLessThan(-0.02);
  lean(1, 120);
  expect(Math.max(...lean(0, 20))).toBeGreaterThan(0.02);
  lean(0, 180);
  const still = frame(0);
  expect(Math.abs(still.body.rotation.x)).toBeLessThan(0.003); expect(still.body.scale.y).toBeCloseTo(1, 2);
});
it("la mirada busca lo cercano y no se tuerce hacia la espalda", () => {
  const look = (x: number, z: number) => { const g = new Gaze(); for (let i = 0; i < 90; i++) g.update({ rotation: { x: 0, y: 0 } }, 0, { x: 0, z: 0 }, { x, z }, 1 / 60); return g.yaw; };
  expect(look(1, 1)).toBeGreaterThan(0.5); expect(look(-1, 1)).toBeLessThan(-0.5); expect(look(0.1, -1)).toBeCloseTo(0, 2);
});
it("el cielo sigue al reloj sin saltos, y dormir cambia el día por la noche", () => {
  for (let h = 0; h < 24; h += 0.05) { const a = daylightAt(h), b = daylightAt(h + 0.05); expect(Math.abs(a.beam - b.beam) + Math.abs(a.dark - b.dark) + Math.abs(a.top.r - b.top.r), String(h)).toBeLessThan(0.12); }
  const day = new DayClock(); day.mode = "real"; day.now = () => 13;
  expect(day.night).toBe(false); day.sleep(); expect(day.night).toBe(true); day.sleep(); expect(day.night).toBe(false);
  day.set("night"); expect(day.night).toBe(true); day.set("day"); expect(day.night).toBe(false);
});
it("cada letra tiene su sonido, las preguntas suben y cada ánimo tiene cara", () => {
  expect(soundOf("Á")).toEqual(soundOf("a")); expect(soundOf("ñ")!.kind).toBe("hum"); expect(soundOf("s")!.kind).toBe("hiss"); expect(soundOf(" ")).toBeNull();
  expect(tuneOf(1, true)).toBeGreaterThan(1.1); expect(tuneOf(1, false)).toBeLessThan(0.95);
  for (const text of ["¡Ja, ja!", "¡Fuego!", "Te quiero", "¿Vienes?", "Qué sueño…"]) expect(LOOKS[feelingOf(text)], text).toBeDefined();
});
