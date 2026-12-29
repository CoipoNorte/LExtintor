import { describe, expect, it } from "vitest";
import { blend, MOVES, stance, verbOf, type Verb } from "../src/game/actors/actions";

const verbs = Object.keys(MOVES) as Verb[];
describe("acciones con cuerpo", () => {
  it("cada botón pide el movimiento de lo que dice", () => {
    for (const [label, verb] of [["Plantar un quillay", "plant"], ["Ajustar la válvula", "wrench"], ["Tocar el timbre", "knock"], ["Leer el cartel", "read"], ["Escuchar el molino", "listen"], ["Comprar un jugo", "pay"], ["Tapar la sartén", "cover"], ["Recoger basura", "pick"], ["Mirar las estrellas", "gaze"], ["Entrar: Hospital", "open"], ["Retirar maleza seca", "sweep"], ["Separar los restos", "sort"], ["Tocar el piano", "piano"]] as const) expect(verbOf(label), label).toBe(verb);
  });
  it("ninguna postura da saltos: entre dos cuadros el brazo se mueve poco", () => {
    for (const verb of verbs) {
      const { span } = MOVES[verb];
      let last = stance(verb, 0, 0);
      for (let time = 1 / 60; time < span; time += 1 / 60) {
        const now = stance(verb, time / span, time);
        for (const [a, b] of [[now.r[0], last.r[0]], [now.l[0], last.l[0]], [now.r[1], last.r[1]], [now.lean, last.lean]]) expect(Math.abs(a - b), `${verb} en ${time.toFixed(2)}`).toBeLessThan(0.42);
        last = now;
      }
    }
  });
  it("empieza y termina en reposo", () => { for (const verb of verbs) { const { span } = MOVES[verb]; expect(blend(0, span)).toBe(0); expect(blend(span, span)).toBe(0); expect(blend(span * 0.5, span)).toBe(1); } });
  it("no hay dos acciones con el mismo movimiento", () => {
    const seen = new Set(verbs.map((verb) => JSON.stringify([0.2, 0.5, 0.8].map((k) => stance(verb, k, k * MOVES[verb].span)))));
    expect(seen.size).toBe(verbs.length);
  });
});
