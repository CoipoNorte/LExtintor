import { box, critter, dot, H, INK, type Pen, text, W } from "./base";

/**
 * Final de los juegos planos: una cortina redonda se cierra y la última escena
 * queda en una foto colgada en la pared. Si salió bien, la celebran. Si no, la
 * foto se descuelga de un clavo, asusta a quien mira y la enderezan.
 */
export const FINALE = { wait: 1.4, close: 0.45, open: 0.45, count: 1.1, slip: 1.6, fix: 3 } as const;
const WALLS = [["#f3d9a8", "#ecca8c", "#c9713a"], ["#cfe3d4", "#bcd6c3", "#4f8f7a"], ["#d5e2ee", "#c0d3e5", "#4f76a0"], ["#f0d3cd", "#e8c0b8", "#b8566a"], ["#dfd7ec", "#cec2e2", "#6f5a9c"]] as const;
const PHOTO = { x: 172, y: 118, w: 208, h: 130 };
const soft = (k: number) => { const v = Math.max(0, Math.min(1, k)); return v * v * (3 - 2 * v); };

/** Cuánto se inclina la foto: recta si salió bien; si no, cuelga de un clavo y luego la enderezan. */
export function tilt(t: number, good: boolean): number {
  if (good || t < FINALE.slip) return 0;
  const hang = t - FINALE.slip;
  return t < FINALE.fix ? 0.34 + Math.exp(-hang * 2.4) * Math.cos(hang * 9) * -0.34 : 0.34 * (1 - soft((t - FINALE.fix) / 0.4));
}
/** De 0 a 1: cuánto tapa la cortina. */
export const curtain = (t: number) => t < 0 ? 0 : t < FINALE.close ? soft(t / FINALE.close) : 1 - soft((t - FINALE.close) / FINALE.open);

export interface FinaleCard { score: number; stars: number; good: boolean; /** Cambia el color de la sala. */ tint: number; scene: (c: Pen) => void }
/** `t`: segundos desde que empieza a cerrarse la cortina. */
export function drawFinale(c: Pen, t: number, card: FinaleCard) {
  const [wall, stripe, rim] = WALLS[card.tint % WALLS.length];
  if (t < FINALE.close) card.scene(c); else room(c, t - FINALE.close, card, wall, stripe, rim);
  const k = curtain(t);
  if (k > 0) dot(c, W / 2, H / 2, k * Math.hypot(W, H) * 0.51, rim);
}
function room(c: Pen, t: number, { score, stars, good, scene }: FinaleCard, wall: string, stripe: string, rim: string) {
  box(c, 0, 0, W, H, wall, 0);
  for (let x = 0; x < W; x += 48) box(c, x, 0, 24, 236, stripe, 0);
  box(c, 0, 232, W, 68, rim, 0); box(c, 0, 232, W, 6, "rgba(255,255,255,.35)", 0);
  // La foto, colgada de dos clavos: se descuelga del derecho.
  const { x, y, w, h } = PHOTO, turn = tilt(t, good);
  c.save(); c.translate(x - w / 2, y - h / 2); c.rotate(turn);
  box(c, -8, -4, w + 24, h + 24, "rgba(60,40,30,.18)", 8); box(c, -10, -10, w + 20, h + 20, "#fffaf0", 7);
  c.save(); c.beginPath(); c.rect(0, 0, w, h); c.clip(); c.scale(w / W, h / H); scene(c); c.restore();
  c.restore();
  for (const s of [0, 1]) dot(c, x - w / 2 + s * w, y - h / 2 - 5, 3.4, "#8a6a3c");
  // Los puntos suben contando y las estrellas caen de una en una.
  const k = Math.min(1, t / FINALE.count);
  text(c, String(Math.round(score * (1 - (1 - k) ** 3))), 384, 76, 44, INK); text(c, score === 1 ? "punto" : "puntos", 384, 106, 15, INK);
  for (let i = 0; i < 3; i++) { const pop = soft((t - FINALE.count - i * 0.22) / 0.25), won = i < stars; star(c, 344 + i * 40, 142, won ? 17 * (pop + Math.sin(pop * Math.PI) * 0.35) : 13, won ? "#f2b632" : "rgba(74,59,50,.16)"); }
  // Quien jugó y un vecino.
  const scared = !good && t > FINALE.slip && t < FINALE.slip + 0.7, fixing = !good && t >= FINALE.fix - 0.4 && t < FINALE.fix + 0.4, glad = good || t > FINALE.fix + 0.4;
  const hop = (at: number) => glad ? Math.abs(Math.sin(t * 6 + at)) * 15 : scared ? Math.sin(Math.min(1, (t - FINALE.slip) / 0.35) * Math.PI) * 26 : 0;
  const walk = fixing ? 1 : t >= FINALE.fix ? 1 - soft((t - FINALE.fix - 0.4) / 0.5) : good ? 0 : soft((t - FINALE.slip - 0.7) / 0.5);
  for (const [px, at, s, fur, cloth, ears, hat] of [[384 - walk * 86, 0, 31, "#e3b98a", "#2f5066", "point", true], [436, 1.4, 25, "#c3ae90", "#c9713a", "long", false]] as const) { dot(c, px, 270, s * 0.75, "rgba(60,40,30,.2)", 0.25); critter(c, px, 243 + (31 - s) * 0.9 - hop(at), s, fur, cloth, ears, hat); }
  if (scared) for (const px of [384, 436]) text(c, "!", px + 26, 186, 24, "#d9402f");
  if (good) for (let i = 0; i < 22; i++) { const fall = t * (46 + (i % 5) * 13) + i * 61; box(c, (i * 97 + Math.sin(t * 2 + i) * 12) % W, fall % (H + 20) - 10, 6, 9, ["#f08a8a", "#ffd24a", "#7fb8d8", "#9ccb7c"][i % 4], 2); }
}
function star(c: Pen, x: number, y: number, r: number, color: string) {
  if (r <= 0) return;
  c.fillStyle = color; c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.48 : r; c[i ? "lineTo" : "moveTo"](x + Math.cos(a) * q, y + Math.sin(a) * q); }
  c.closePath(); c.fill();
}
