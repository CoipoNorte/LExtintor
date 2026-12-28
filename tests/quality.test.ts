import { describe, expect, it } from "vitest";
import { FLAT, FLAT_IDS, type FlatId } from "../src/game/arcade/flat";
import type { Pen } from "../src/game/arcade/flat/base";

/**
 * Auditoría de calidad de los minijuegos planos. No mira si se rompen: mira si
 * valen la pena. Los que aún no pasan están en `DEBTS`, a la vista; al
 * arreglar uno se borra de la lista, y la prueba avisa si sobra.
 */
const seeded = (n: number) => () => { n = (n * 1664525 + 1013904223) >>> 0; return n / 4294967296; };
/** Lienzo que solo cuenta y resume lo dibujado. */
function pen() {
  const seen = { strokes: 0, hash: 0 };
  const add = (v: unknown) => { const t = typeof v === "number" ? String(Math.round(v)) : String(v); for (let i = 0; i < t.length; i++) seen.hash = (seen.hash * 31 + t.charCodeAt(i)) | 0; };
  const c = new Proxy({} as Record<string | symbol, unknown>, {
    get: (own, k) => k in own ? own[k] : (...args: unknown[]) => { seen.strokes++; add(k.toString()); args.forEach(add); return { addColorStop() {}, width: 40 }; },
    set: (own, k, v) => { own[k] = v; add(v); return true; },
  });
  return { c: c as unknown as Pen, seen };
}
interface Report { time: number; first: number; silence: number; score: number; frozen: number; strokes: number }
function audit(id: FlatId, hands: "quiet" | "blind", seed = 11): Report {
  const real = Math.random, r = seeded(seed); Math.random = seeded(seed + 1);
  try {
    const game = FLAT[id].make(); let t = 0, first = Infinity, last = 0, silence = 0, still = 0, frozen = 0, before = 0, strokes = 0, x = 0, y = 0;
    for (let n = 0; !game.over && t < 100; n++) {
      if (n % 20 === 0) { x = Math.floor(r() * 3) - 1; y = Math.floor(r() * 3) - 1; }
      const cue = game.step(1 / 60, hands === "blind" ? { x, y, tap: r() < 0.05, held: r() < 0.5, px: r() * 480, py: r() * 300 } : { x: 0, y: 0, tap: false, held: false, px: 240, py: 150 });
      t += 1 / 60;
      if (cue) { first = Math.min(first, t); silence = Math.max(silence, t - last); last = t; }
      if (n % 15 === 0) { const { c, seen } = pen(); game.draw(c); strokes = Math.max(strokes, seen.strokes); still = seen.hash === before ? still + 0.25 : 0; frozen = Math.max(frozen, still); before = seen.hash; }
    }
    return { time: t, first, silence: Math.max(silence, t - last), score: game.score, frozen, strokes };
  } finally { Math.random = real; }
}
type Fault = "oro a ciegas" | "tarda en responder" | "se queda callado" | "pantalla congelada" | "dibujo pobre";
const faults = (id: FlatId): Fault[] => {
  const quiet = audit(id, "quiet"), blind = [11, 29, 47].map((s) => audit(id, "blind", s)), out: Fault[] = [];
  // Quien aprieta sin mirar no puede sacar oro.
  if (Math.min(...blind.map((b) => b.score)) >= FLAT[id].marks[2] * 0.9) out.push("oro a ciegas");
  if (Math.min(...blind.map((b) => b.first)) > 7) out.push("tarda en responder");
  if (Math.min(...blind.map((b) => b.silence)) > 16) out.push("se queda callado");
  if (quiet.frozen > 12) out.push("pantalla congelada");
  if (blind[0].strokes < 80) out.push("dibujo pobre");
  return out;
};
/** Lo que falta por arreglar, medido el 28-12-2026. */
const DEBTS: Partial<Record<FlatId, Fault[]>> = {
  sweets: ["pantalla congelada"], hide: ["pantalla congelada"], sums: ["dibujo pobre"], english: ["dibujo pobre"], brawl: ["oro a ciegas"],
  talk19: ["pantalla congelada", "dibujo pobre"], talk33: ["pantalla congelada", "dibujo pobre"], tour: ["pantalla congelada", "dibujo pobre"],
};
describe("los minijuegos planos valen la pena", () => {
  it.each(FLAT_IDS)("%s", (id) => { expect(faults(id), FLAT[id].name).toEqual(DEBTS[id] ?? []); });
});
