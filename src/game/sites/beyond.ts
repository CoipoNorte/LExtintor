import type { Rect } from "../world/geometry";
import type { LevelDef } from "../world/levelTypes";
import type { Line, StreamDef } from "../world/waterways";
import type { Patch } from "./patch";

/**
 * Lo que se ve más allá del límite de quien juega: calles, veredas y arroyos
 * siguen su camino, y nada termina en un corte.
 */
export const BEYOND = 52;
type Area = Pick<LevelDef, "width" | "depth" | "centerZ">;

/** Prolonga hacia fuera cada losa que toca el borde del mapa. El segundo número es a quién prolonga. */
export function longerGround(ground: ReadonlyArray<Patch>, { width, depth, centerZ = 0 }: Area): Array<{ patch: Patch; of: number }> {
  const out: Array<{ patch: Patch; of: number }> = [];
  ground.forEach(([x, z, w, d, color, round], of) => {
    if (round) return;
    const [east, west] = [x + w / 2 >= width / 2 - 0.6, x - w / 2 <= -width / 2 + 0.6];
    const [south, north] = [z + d / 2 >= centerZ + depth / 2 - 0.6, z - d / 2 <= centerZ - depth / 2 + 0.6];
    if (east) out.push({ patch: [x + w / 2 + BEYOND / 2, z, BEYOND, d, color], of });
    if (west) out.push({ patch: [x - w / 2 - BEYOND / 2, z, BEYOND, d, color], of });
    if (south) out.push({ patch: [x, z + d / 2 + BEYOND / 2, w, BEYOND, color], of });
    if (north) out.push({ patch: [x, z - d / 2 - BEYOND / 2, w, BEYOND, color], of });
  });
  return out;
}

/** Un arroyo que llega al borde sigue recto hasta perderse de vista. */
export function longerStream(stream: StreamDef, { width, depth, centerZ = 0 }: Area): StreamDef {
  const atEdge = ([x, z]: [number, number]) => Math.abs(x) > width / 2 - 2.5 || Math.abs(z - centerZ) > depth / 2 - 2.5;
  const reach = (end: [number, number], from: [number, number]): Line => {
    if (!atEdge(end)) return [];
    // Sale en perpendicular al lado que toca: así no vuelve a entrar.
    const side = width / 2 - Math.abs(end[0]) < depth / 2 - Math.abs(end[1] - centerZ);
    const [sx, sz] = side ? [Math.sign(end[0]), 0] : [0, Math.sign(end[1] - centerZ)];
    const drift = side ? (end[1] - from[1]) * 0.4 : (end[0] - from[0]) * 0.4;
    return [0.35, 1].map((k): [number, number] => [end[0] + sx * BEYOND * k + (side ? 0 : drift * k), end[1] + sz * BEYOND * k + (side ? drift * k : 0)]);
  };
  const p = stream.points;
  return { ...stream, points: [...reach(p[0], p[1]).reverse(), ...p, ...reach(p[p.length - 1], p[p.length - 2])] };
}

/** Tramos de seto del borde: se abren donde pasa una calle o el agua. */
export function hedgeRuns(wall: Rect, gaps: Rect[]): Rect[] {
  const along = wall.w > wall.d;
  const [size, step] = [along ? wall.w : wall.d, 2.6];
  const n = Math.max(1, Math.round(size / step));
  return Array.from({ length: n }, (_, i): Rect => {
    const at = ((i + 0.5) / n - 0.5) * size;
    return along ? { x: wall.x + at, z: wall.z, w: size / n - 0.12, d: 0.7 } : { x: wall.x, z: wall.z + at, w: 0.7, d: size / n - 0.12 };
  }).filter((r) => !gaps.some((g) => Math.abs(g.x - r.x) < (g.w + r.w) / 2 && Math.abs(g.z - r.z) < (g.d + r.d) / 2));
}
