import type { RiverPoint } from "../world/river";
import { Stream } from "../world/waterways";
import type { WildMap } from "../world/wildPlaces";

/**
 * Pasos para no dar rodeos: a lo largo de cada arroyo delgado, donde el puente
 * más cercano queda lejos y las dos orillas están libres, se deja uno más.
 */
export const FORD = { /** Metros que separan un paso de otro. */ apart: 11, /** Lo más ancho que se salta. */ wide: 2.8, most: 6 } as const;
type Spot = { x: number; z: number };

export function fordSpots(map: WildMap, passes: readonly Spot[], free: (x: number, z: number) => boolean): RiverPoint[] {
  const out: RiverPoint[] = [], far = (p: Spot) => Math.min(...[...passes, ...out].map((o) => Math.hypot(o.x - p.x, o.z - p.z)));
  const pools = [map.lake, ...(map.ponds ?? [])];
  const fits = (p: RiverPoint) => {
    if (pools.some((l) => Math.hypot(l.x - p.x, l.z - p.z) < l.r + 2.4)) return false;
    const [nx, nz] = [Math.cos(p.facing), -Math.sin(p.facing)];
    // Se pisa y se aterriza a cada lado, con sitio para tomar aire.
    return [-1, 1].every((s) => [p.width / 2 + 0.6, p.width / 2 + 1.5].every((k) => free(p.x + nx * s * k, p.z + nz * s * k)));
  };
  let spots = map.streams.filter((s) => s.width <= FORD.wide).flatMap((s) => new Stream(s).samples(0.5)).filter(fits);
  while (out.length < FORD.most) {
    spots = spots.filter((p) => far(p) >= FORD.apart);
    if (!spots.length) break;
    // Primero donde más lejos queda cualquier otro paso.
    out.push(spots.reduce((a, b) => (far(b) > far(a) + 1e-6 ? b : a)));
  }
  return out;
}
