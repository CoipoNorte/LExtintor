import { bindings } from "./controls";

/**
 * Mando físico. Traduce cualquier distribución a una sola: la estándar del
 * navegador y la que entrega Linux sin traducir (gatillos y cruceta como ejes).
 */
export interface PadState {
  /** Palanca izquierda más cruceta. Arriba es +y, como en el teclado. */
  move: { x: number; y: number };
  /** Palanca derecha. Abajo es +y, como al arrastrar. */
  look: { x: number; y: number };
  a: boolean; b: boolean; x: boolean; y: boolean;
  lb: boolean; rb: boolean; lt: boolean; rt: boolean;
  start: boolean; back: boolean;
}
export type PadButton = Exclude<keyof PadState, "move" | "look">;
export interface RawPad { index: number; connected: boolean; mapping: string; axes: readonly number[]; buttons: ReadonlyArray<{ pressed: boolean; value: number }> }

const DEAD = 0.16;
const FULL = 0.92;
/** Zona muerta redonda y respuesta suave: fina en el centro, entera antes del tope. */
export function stick(x: number, y: number): { x: number; y: number } {
  const size = Math.hypot(x, y);
  if (!(size > DEAD)) return { x: 0, y: 0 };
  const k = Math.min(1, (size - DEAD) / (FULL - DEAD)) ** 1.25 / size;
  return { x: x * k, y: y * k };
}

export const emptyPad = (): PadState => ({ move: { x: 0, y: 0 }, look: { x: 0, y: 0 }, a: false, b: false, x: false, y: false, lb: false, rb: false, lt: false, rt: false, start: false, back: false });

export function translate(pad: RawPad): PadState {
  const axis = (i: number) => { const v = pad.axes[i]; return Number.isFinite(v) ? v : 0; };
  const on = (i: number) => !!pad.buttons[i] && (pad.buttons[i].pressed || pad.buttons[i].value > 0.4);
  // Ocho ejes sin traducir: gatillos en 2 y 5, cruceta en 6 y 7.
  const linux = pad.mapping !== "standard" && pad.axes.length >= 8;
  const left = stick(axis(0), axis(1));
  const cross = linux
    ? { x: Math.round(axis(6)), y: Math.round(axis(7)) }
    : { x: Number(on(15)) - Number(on(14)), y: Number(on(13)) - Number(on(12)) };
  const [x, y] = [left.x + cross.x, -(left.y + cross.y)];
  const size = Math.max(1, Math.hypot(x, y));
  return {
    move: { x: x / size, y: y / size },
    look: linux ? stick(axis(3), axis(4)) : stick(axis(2), axis(3)),
    a: on(0), b: on(1), x: on(2), y: on(3), lb: on(4), rb: on(5),
    lt: linux ? axis(2) > 0.3 : on(6), rt: linux ? axis(5) > 0.3 : on(7),
    back: on(linux ? 6 : 8), start: on(linux ? 7 : 9),
  };
}

const idle = (s: PadState) => !s.move.x && !s.move.y && !s.look.x && !s.look.y && !(["a", "b", "x", "y", "lb", "rb", "lt", "rt", "start", "back"] as PadButton[]).some((key) => s[key]);

/** Último mando tocado. Teclados y receptores que se anuncian como mando no estorban. */
let current = -1;
const resting = new Map<number, string>();
export function readPad(): PadState | null {
  if (typeof navigator === "undefined" || !navigator.getGamepads) return null;
  let pads: ReadonlyArray<RawPad | null>;
  try { pads = Array.from(navigator.getGamepads()) as ReadonlyArray<RawPad | null>; } catch { return null; }
  let chosen: PadState | null = null;
  for (const pad of pads) {
    if (!pad?.connected) continue;
    const state = translate(pad);
    // Un aparato con un eje clavado desde el principio no cuenta hasta que cambie.
    const print = [...pad.axes.map((v) => v.toFixed(1)), ...pad.buttons.map((b) => (b.pressed ? 1 : 0))].join();
    if (!resting.has(pad.index)) resting.set(pad.index, pad.buttons.some((b) => b.pressed) ? "" : print);
    if (pad.index !== current && !idle(state) && resting.get(pad.index) !== print) { current = pad.index; alive.add(current); }
    if (pad.index === current) chosen = state;
  }
  return chosen;
}

/** Mandos que ya dieron señales de vida, en orden de llegada. */
const alive = new Set<number>();
/** Dos en la misma pantalla. Con un solo mando, es de quien acompaña: la otra persona usa el teclado o la pantalla. */
export function readPair(): { lead: PadState | null; mate: PadState | null } {
  readPad();
  let pads: ReadonlyArray<RawPad | null> = [];
  try { pads = Array.from(navigator.getGamepads?.() ?? []) as ReadonlyArray<RawPad | null>; } catch { /* sin mandos */ }
  const live = pads.filter((p): p is RawPad => !!p?.connected && (alive.has(p.index) || p.index === current)).sort((a, b) => a.index - b.index).map(translate);
  return live.length > 1 ? { lead: live[0], mate: live[1] } : { lead: null, mate: live[0] ?? null };
}

/** Vibra lo que se tenga en las manos: el móvil o el mando. */
export function buzz(pattern: number | number[]) {
  if (typeof navigator === "undefined") return;
  navigator.vibrate?.(pattern);
  if (!bindings.pad) return;
  const ms = typeof pattern === "number" ? pattern : pattern.reduce((sum, part) => sum + part, 0);
  // Los motores de un mando tardan en arrancar: menos de 40 ms no se nota.
  rumble(Math.min(1, 0.2 + ms / 220), Math.max(40, ms));
}

/** Vibración corta, si el mando la tiene. */
function rumble(strong: number, ms: number) {
  try {
    const pad = navigator.getGamepads?.()[current] as unknown as { vibrationActuator?: { playEffect?: (kind: string, o: object) => Promise<unknown> } } | null;
    pad?.vibrationActuator?.playEffect?.("dual-rumble", { duration: ms, strongMagnitude: strong, weakMagnitude: strong * 0.6 })?.catch(() => {});
  } catch { /* sin vibración */ }
}
