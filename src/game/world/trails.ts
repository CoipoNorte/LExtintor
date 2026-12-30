import { landPathDistance } from "./campLands";

// Los senderos del Forestal, para no cortarlos y para saber cuándo se pisan.

/** Centros (eje x) de los tres puentes de madera que cruzan el río. */
export const BRIDGES = [-15, 0, 15];
/** Puentes de cuerda delgados en los extremos lejanos del río. */
export const ROPE_BRIDGES = [-29.2, 29.2];
/** Rutas principales del campamento: nadie ni nada debe cortarlas. */
const ROUTES: Array<[number, number, number, number]> = [
  [0, 8, 0, 20.4],
  [0, -8, 0, -22],
  [8, 0, 29.6, 0],
  [-8, 0, -29.6, 0],
  ...BRIDGES.flatMap((bx): Array<[number, number, number, number]> => [
    [0, -8, bx, -10.4],
    [bx, -17.5, bx, -22],
    [bx, -22, bx - 8, -21],
    [bx, -22, bx + 8, -21],
  ]),
  ...ROPE_BRIDGES.flatMap((bx): Array<[number, number, number, number]> => [
    [bx, 0, bx, -22],
    [bx, -22, bx + (bx < 0 ? 7 : -7), -21],
  ]),
];

export function distanceToRoute(x: number, z: number): number {
  let best = Infinity;
  for (const [ax, az, bx, bz] of ROUTES) {
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz;
    const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / len2));
    const px = ax + dx * t;
    const pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) best = d;
  }
  return best;
}

/** Distancia al sendero más cercano, contando el anillo del centro. */
export function distanceToTrail(x: number, z: number): number {
  return Math.min(distanceToRoute(x, z), landPathDistance(x, z), Math.abs(Math.hypot(x, z) - 6.4));
}
