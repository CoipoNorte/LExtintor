/**
 * Regla común de los asientos (mapas, oficina y campamento): un sitio, una
 * persona. Quien se sienta lo hace al lado; si no queda hueco, no se sienta.
 */
export interface Body { x: number; z: number; /** Altura: por encima del suelo, está sentado. */ y?: number; /** Hacia dónde mira su asiento fijo. */ seat?: number }
/** Entre dos sentados caben los hombros; quien está de pie delante estorba menos. */
export const SEAT_GAP = 0.56, STAND_GAP = 0.42;

export const isSeated = (body: Body) => !!body.y || body.seat !== undefined;
export const clashes = (at: { x: number; z: number }, body: Body) => Math.hypot(at.x - body.x, at.z - body.z) < (isSeated(body) ? SEAT_GAP : STAND_GAP);
export const isFree = (at: { x: number; z: number }, bodies: readonly Body[]) => !bodies.some((body) => clashes(at, body));
export const freeSeats = <T extends { x: number; z: number }>(seats: readonly T[], bodies: readonly Body[]): T[] => seats.filter((seat) => isFree(seat, bodies));
