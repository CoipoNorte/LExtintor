import type { Line } from "./waterways";

/**
 * Distancias a caminos y arroyos. Al montar un mapa se piden cientos de miles:
 * cada línea se guarda en tramos seguidos, por grupos con su caja, y los
 * grupos que quedan más lejos que lo ya encontrado no se miran.
 */
const GROUP = 8;
interface Packed { parts: Float64Array; boxes: Float64Array }
const packed = new WeakMap<Line, Packed>();
function pack(line: Line): Packed {
  const n = Math.max(0, line.length - 1), parts = new Float64Array(n * 5), boxes = new Float64Array(Math.ceil(n / GROUP) * 4);
  for (let i = 0; i < n; i++) {
    const [ax, az] = line[i], [bx, bz] = line[i + 1], dx = bx - ax, dz = bz - az, b = Math.floor(i / GROUP) * 4;
    parts.set([ax, az, dx, dz, dx * dx + dz * dz || 1], i * 5);
    if (i % GROUP === 0) boxes.set([Infinity, -Infinity, Infinity, -Infinity], b);
    boxes[b] = Math.min(boxes[b], ax, bx); boxes[b + 1] = Math.max(boxes[b + 1], ax, bx);
    boxes[b + 2] = Math.min(boxes[b + 2], az, bz); boxes[b + 3] = Math.max(boxes[b + 3], az, bz);
  }
  const out = { parts, boxes };
  packed.set(line, out);
  return out;
}

/** Distancia de un punto a una línea quebrada. Más allá de `limit` puede contestar Infinity: ya no interesa. */
export function lineDistance(line: Line, x: number, z: number, limit = Infinity): number {
  const { parts, boxes } = packed.get(line) ?? pack(line);
  // Un pelo de margen: el recorte nunca debe cambiar el resultado.
  const far = limit < 0 ? 0 : limit * limit * 1.0001 + 1e-6;
  let best = Infinity;
  for (let b = 0, from = 0; b < boxes.length; b += 4, from += GROUP * 5) {
    const gx = x < boxes[b] ? boxes[b] - x : x > boxes[b + 1] ? x - boxes[b + 1] : 0;
    const gz = z < boxes[b + 2] ? boxes[b + 2] - z : z > boxes[b + 3] ? z - boxes[b + 3] : 0;
    const gap = gx * gx + gz * gz;
    if (gap > far || gap * 0.9999 - 1e-6 > best) continue;
    for (let i = from, end = Math.min(from + GROUP * 5, parts.length); i < end; i += 5) {
      const ax = parts[i], az = parts[i + 1], dx = parts[i + 2], dz = parts[i + 3];
      let t = ((x - ax) * dx + (z - az) * dz) / parts[i + 4];
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ox = ax + dx * t - x, oz = az + dz * t - z, d = ox * ox + oz * oz;
      if (d < best) best = d;
    }
  }
  return Math.sqrt(best);
}
/** La más cercana de varias líneas; `widths`, si tienen ancho. */
export function nearestLine(lines: readonly Line[], x: number, z: number, widths?: ReadonlyArray<{ width: number }>, start = Infinity): number {
  let best = start;
  for (let i = 0; i < lines.length; i++) {
    const half = widths ? widths[i].width / 2 : 0, d = lineDistance(lines[i], x, z, best + half) - half;
    if (d < best) best = d;
  }
  return best;
}
