/** Juegos de pantalla plana: lógica y dibujo en un lienzo de 480 × 300, sin nada de 3D. */
export const W = 480;
export const H = 300;
export type Pen = CanvasRenderingContext2D;
export interface FlatInput {
  /** Dirección, de −1 a 1; arriba es positivo. */
  x: number; y: number;
  held: boolean; tap: boolean;
  /** Puntero en el lienzo. */
  px: number; py: number;
}
export type Cue = "good" | "bad" | "tick" | null;
export abstract class Flat {
  score = 0;
  over = false;
  /** Botón principal; null si se juega tocando. */
  action: string | null = null;
  /** De 0 a 1: lo que falta para repetir la acción. */
  get rest() { return 0; }
  /** Se juega señalando: con teclas se mueve un cursor. */
  points = false;
  /** Teléfono de pie: los lados del lienzo quedan fuera de la vista. */
  narrow = false;
  abstract readonly help: string;
  /** Lo que se dice al acabar. */
  ending: string | null = null;
  /** Datos propios para la pantalla, en vez de los puntos. */
  get facts(): Array<{ label: string; value: string }> | null { return null; }
  /** Se va a apagar la pantalla. */
  close() { /* la mayoría no guarda nada */ }
  constructor(protected random: () => number = Math.random) {}
  abstract step(dt: number, i: FlatInput): Cue;
  abstract draw(c: Pen): void;
  protected pick<T>(list: readonly T[]): T { return list[Math.floor(this.random() * list.length)]; }
  protected mix<T>(list: readonly T[]): T[] {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) { const k = Math.floor(this.random() * (i + 1)); [out[i], out[k]] = [out[k], out[i]]; }
    return out;
  }
}
export const INK = "#4a3b32";
export const CREAM = "#fff8e8";
export const near = (a: number, b: number, c: number, d: number, r: number) => Math.hypot(a - c, b - d) < r;
export const within = (x: number, y: number, bx: number, by: number, w: number, h: number) => x >= bx && x <= bx + w && y >= by && y <= by + h;
export function box(c: Pen, x: number, y: number, w: number, h: number, color: string, r = 8) { c.fillStyle = color; c.beginPath(); c.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); c.fill(); }
export function dot(c: Pen, x: number, y: number, r: number, color: string, tall = 1) { c.fillStyle = color; c.beginPath(); c.ellipse(x, y, r, r * tall, 0, 0, Math.PI * 2); c.fill(); }
export function text(c: Pen, value: string, x: number, y: number, size = 16, color = INK, align: CanvasTextAlign = "center") {
  c.fillStyle = color; c.font = `800 ${size}px Nunito, "Baloo 2", system-ui, sans-serif`; c.textAlign = align; c.textBaseline = "middle"; c.fillText(value, x, y);
}
/** Texto en varias líneas, centrado. Devuelve cuántas salieron. */
export function lines(c: Pen, value: string, x: number, y: number, wide: number, size = 16, color = INK): number {
  c.font = `800 ${size}px Nunito, "Baloo 2", system-ui, sans-serif`;
  const rows: string[] = [""];
  for (const word of value.split(" ")) { const next = `${rows[rows.length - 1]} ${word}`.trim(); if (c.measureText(next).width > wide && rows[rows.length - 1]) rows.push(word); else rows[rows.length - 1] = next; }
  rows.forEach((row, i) => text(c, row, x, y + (i - (rows.length - 1) / 2) * size * 1.25, size, color));
  return rows.length;
}
/** Barra de progreso, de 0 a 1. */
export function bar(c: Pen, x: number, y: number, w: number, h: number, k: number, color: string) { box(c, x, y, w, h, "#e6d8bd", h / 2); if (k > 0.01) box(c, x, y, Math.max(h, w * Math.min(1, k)), h, color, h / 2); }
/** Un vecino de cuerpo entero, visto de frente. `s` es medio alto. */
export function critter(c: Pen, x: number, y: number, s: number, fur = "#c3ae90", cloth = "#2f5066", ears: "long" | "round" | "point" = "long", helmet = false) {
  if (ears === "long") for (const k of [-1, 1]) { dot(c, x + k * s * 0.3, y - s * 0.98, s * 0.15, fur, 2.2); dot(c, x + k * s * 0.3, y - s * 0.95, s * 0.07, "#f0b9a8", 2.2); }
  else for (const k of [-1, 1]) dot(c, x + k * s * 0.42, y - s * 0.8, s * (ears === "round" ? 0.22 : 0.17), fur, ears === "round" ? 1 : 1.5);
  box(c, x - s * 0.42, y + s * 0.02, s * 0.84, s * 0.8, cloth, s * 0.3);
  for (const k of [-1, 1]) dot(c, x + k * s * 0.24, y + s * 0.84, s * 0.2, INK, 0.6);
  dot(c, x, y - s * 0.32, s * 0.56, fur, 0.88);
  dot(c, x, y - s * 0.14, s * 0.27, CREAM, 0.72);
  for (const k of [-1, 1]) { dot(c, x + k * s * 0.24, y - s * 0.36, s * 0.09, "#2b211a", 1.25); dot(c, x + k * s * 0.26, y - s * 0.4, s * 0.03, "#fff"); dot(c, x + k * s * 0.4, y - s * 0.2, s * 0.09, "#f3a79b", 0.6); }
  dot(c, x, y - s * 0.22, s * 0.06, "#7a4a3a", 0.8);
  if (helmet) { c.fillStyle = "#f0a52a"; c.beginPath(); c.arc(x, y - s * 0.5, s * 0.52, Math.PI, 0); c.fill(); box(c, x - s * 0.66, y - s * 0.55, s * 1.32, s * 0.14, "#d9831c", s * 0.07); }
}
export function flame(c: Pen, x: number, y: number, s: number, t = 0) {
  const k = 1 + Math.sin(t * 9 + x) * 0.09;
  for (const [r, color, dy] of [[1, "#ee6a35", 0], [0.66, "#f8a53a", 0.22], [0.36, "#ffe08a", 0.42]] as const) {
    c.fillStyle = color; c.beginPath(); c.moveTo(x, y + s * dy - s * r * 1.25 * k);
    c.bezierCurveTo(x + s * r, y + s * dy - s * r * 0.2, x + s * r * 0.8, y + s * 0.72, x, y + s * 0.72);
    c.bezierCurveTo(x - s * r * 0.8, y + s * 0.72, x - s * r, y + s * dy - s * r * 0.2, x, y + s * dy - s * r * 1.25 * k); c.fill();
  }
}
export function pine(c: Pen, x: number, y: number, s: number, color = "#6a9a52") { box(c, x - s * 0.1, y - s * 0.3, s * 0.2, s * 0.35, "#8a5f3d", 2); for (const k of [0, 1, 2]) { c.fillStyle = color; c.beginPath(); c.moveTo(x - s * (0.5 - k * 0.1), y - s * (0.25 + k * 0.32)); c.lineTo(x + s * (0.5 - k * 0.1), y - s * (0.25 + k * 0.32)); c.lineTo(x, y - s * (0.85 + k * 0.32)); c.fill(); } }
/** Brazo redondo del hombro a la mano, con su guante. */
export function arm(c: Pen, x0: number, y0: number, x1: number, y1: number, wide: number, cloth: string, hand: string) { c.strokeStyle = cloth; c.lineWidth = wide; c.lineCap = "round"; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + (x1 - x0) * 0.25, Math.max(y0, y1) + wide * 0.4, x1, y1); c.stroke(); dot(c, x1, y1, wide * 0.62, hand); }
export function cloud(c: Pen, x: number, y: number, s: number, color = "rgba(255,255,255,.8)") { c.fillStyle = color; c.beginPath(); for (const [dx, dy, r] of [[-0.8, 0.1, 0.42], [-0.25, -0.12, 0.6], [0.4, -0.02, 0.5], [0.9, 0.14, 0.34]]) { c.moveTo(x + (dx + r) * s, y + dy * s); c.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); } c.fill(); }
/** Cordillera con nieve que se repite cada `W + 220`. `at` es lo que se ha avanzado. */
export function andes(c: Pen, base: number, high: number, at: number, rock: string, snow: string) {
  const span = W + 220;
  for (let k = 0; k < 5; k++) {
    const x = ((k * 140 - at) % span + span) % span - 110, h = high * (0.72 + ((k * 7) % 5) * 0.08), w = 104 + (k % 3) * 16;
    c.fillStyle = rock; c.beginPath(); c.moveTo(x - w, base); c.lineTo(x - w * 0.34, base - h * 0.62); c.lineTo(x - w * 0.2, base - h * 0.58); c.lineTo(x, base - h); c.lineTo(x + w * 0.3, base - h * 0.6); c.lineTo(x + w * 0.46, base - h * 0.64); c.lineTo(x + w, base); c.fill();
    c.fillStyle = snow; c.beginPath(); c.moveTo(x, base - h); c.lineTo(x + w * 0.2, base - h * 0.73); c.lineTo(x + w * 0.1, base - h * 0.66); c.lineTo(x + w * 0.03, base - h * 0.74); c.lineTo(x - w * 0.06, base - h * 0.64); c.lineTo(x - w * 0.13, base - h * 0.73); c.closePath(); c.fill();
  }
}
