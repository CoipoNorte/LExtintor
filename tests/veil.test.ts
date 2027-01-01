import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ACTS, forgetActs, takeAct } from "../src/game/dialogue/acts";
import { VEIL, Veil } from "../src/game/render/veil";

// Un documento mínimo: basta para saber cuándo tapa, qué enseña y cuándo se abre.
class El {
  className = ""; textContent = ""; innerHTML = ""; dataset: Record<string, string> = {}; style: Record<string, string> = {}; kids: El[] = []; home: El | null = null; on: Record<string, () => void> = {};
  get classList() {
    const all = () => new Set(this.className.split(" ").filter(Boolean)), put = (s: Set<string>) => { this.className = [...s].join(" "); };
    return { add: (c: string) => put(all().add(c)), remove: (c: string) => { const s = all(); s.delete(c); put(s); }, contains: (c: string) => all().has(c) };
  }
  append(...kids: El[]) { for (const kid of kids) { kid.home = this; this.kids.push(kid); } }
  remove() { if (this.home) this.home.kids = this.home.kids.filter((k) => k !== this); }
  querySelector(q: string) { return this.kids.find((k) => k.className === q.slice(1)) ?? null; }
  addEventListener(name: string, run: () => void) { this.on[name] = run; }
}
let root: El, veil: Veil, keys: Array<(e: unknown) => void>;
const box = () => root.kids[0];
const press = () => { const stopped = vi.fn(); keys.forEach((k) => k({ preventDefault() {}, stopImmediatePropagation: stopped })); return stopped.mock.calls.length > 0; };
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  keys = [];
  vi.stubGlobal("requestAnimationFrame", (run: () => void) => setTimeout(run, 16)); vi.stubGlobal("cancelAnimationFrame", clearTimeout);
  const doc = { createElement: () => new El() };
  vi.stubGlobal("document", doc);
  vi.stubGlobal("window", { setTimeout, clearTimeout, addEventListener: (_: string, k: (e: unknown) => void) => keys.push(k), removeEventListener: (_: string, k: (e: unknown) => void) => { keys = keys.filter((x) => x !== k); } });
  vi.stubGlobal("getComputedStyle", (el: El) => ({ visibility: el.classList.contains("on") ? "visible" : "hidden" }));
  root = new El(); veil = new Veil(root as unknown as HTMLElement); forgetActs();
});
afterEach(() => { veil.dispose(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it("cambia la escena solo cuando ya no se ve nada, y se abre enseguida", () => {
  const swap = vi.fn(() => expect(veil.closed).toBe(true));
  veil.cover("Playa", swap, "iris");
  expect(box().dataset.kind).toBe("iris");
  vi.advanceTimersByTime(VEIL.close - 1); expect(swap).not.toHaveBeenCalled(); expect(press()).toBe(true);
  vi.advanceTimersByTime(100); expect(swap).toHaveBeenCalledOnce();
  expect(veil.closed).toBe(false); expect(veil.busy).toBe(false); expect(press()).toBe(false);
  // Cerrar más abrir, por debajo de 0,7 s.
  expect(VEIL.close + 300).toBeLessThan(700);
});

it("un cambio dentro de otro no lo reabre, no le quita el nombre y espera al dibujo", () => {
  const order: string[] = []; let warming = true; veil.hold = () => warming;
  veil.cover("Edificio X", () => { order.push("fuera"); veil.cancel(); veil.shut("Otro"); veil.cover("Piso 3", () => { order.push("dentro"); expect(veil.closed).toBe(true); }); });
  vi.advanceTimersByTime(1000);
  expect(order).toEqual(["fuera", "dentro"]); expect(veil.closed).toBe(true); expect(box().kids[0].textContent).toBe("Edificio X");
  warming = false; vi.advanceTimersByTime(100); expect(veil.closed).toBe(false);
});

it("la tarjeta de capítulo sale una vez, espera y se salta con un toque o una tecla", () => {
  const act = takeAct("recluta"); expect(act).toBe(ACTS.recluta); expect(takeAct("recluta")).toBeNull();
  // Aunque el mapa de detrás traiga su propio nombre.
  veil.cover(null, () => { veil.cancel(); veil.cover("Centro", () => veil.shut("Centro")); }, "act", act);
  vi.advanceTimersByTime(2000);
  expect(veil.closed).toBe(true); expect(box().kids[0].textContent).toBe(""); expect(box().querySelector(".act-card")!.kids.map((k) => k.textContent)).toEqual([act!.number, act!.title, act!.line]);
  box().on.pointerdown(); vi.advanceTimersByTime(100); expect(veil.closed).toBe(false);
  veil.cover(null, () => {}, "act", ACTS.bosque); vi.advanceTimersByTime(900); expect(veil.closed).toBe(true);
  expect(press()).toBe(true); vi.advanceTimersByTime(100); expect(veil.closed).toBe(false);
  veil.cover("Centro", () => {}); expect(box().querySelector(".act-card")).toBeNull();
  vi.advanceTimersByTime(900);
  veil.cover(null, () => {}, "act", ACTS.bosque); vi.advanceTimersByTime(VEIL.card + 200); expect(veil.closed).toBe(false);
});

it("desmontar el motor a medio cambio no deja nada pendiente", () => {
  const swap = vi.fn(); veil.cover(null, swap, "fade"); veil.dispose(); vi.advanceTimersByTime(2000);
  expect(swap).not.toHaveBeenCalled(); expect(keys).toEqual([]); expect(root.kids).toEqual([]);
});
