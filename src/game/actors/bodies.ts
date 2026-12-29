/** Choques entre personajes: se resbala alrededor de los demás, sin atravesarlos ni quedarse encerrado. */
export interface Body { x: number; z: number; /** Subido a un banco, una torre o una canoa. */ y?: number }

/** Distancia mínima entre los centros de dos personajes. */
export const ELBOW = 0.56;
/** Segundos empujando hasta que el otro se aparta, y hasta que se le deja pasar si no tiene adónde ir. */
export const YIELD = { aside: 0.25, through: 1.6 };

const onFloor = (b: Body) => !b.y || b.y < 0.3;

/** Adónde llega de verdad un paso. Si ya estaban encima, solo se impide acercarse más. */
export function slide<T extends Body>(from: Body, to: { x: number; z: number }, others: readonly T[]): { x: number; z: number; hit: T | null } {
  let { x, z } = to;
  let hit: T | null = null;
  for (const b of others) {
    if (!onFloor(b) || Math.abs(b.x - x) > ELBOW || Math.abs(b.z - z) > ELBOW) continue;
    const before = Math.hypot(from.x - b.x, from.z - b.z);
    const after = Math.hypot(x - b.x, z - b.z);
    const room = Math.min(ELBOW, before);
    if (after >= room) continue;
    hit = b;
    // Justo de frente no hay lado: se queda donde estaba.
    if (after < 1e-4) { x = from.x; z = from.z; continue; }
    x = b.x + (x - b.x) / after * room;
    z = b.z + (z - b.z) / after * room;
  }
  return { x, z, hit };
}

/** Paso con el que `b` se aparta de `from`: hacia fuera y un poco de lado, para rodearlo. */
export function stepAside(b: Body, from: Body, step: number): { x: number; z: number } {
  const d = Math.hypot(b.x - from.x, b.z - from.z);
  const [nx, nz] = d > 1e-4 ? [(b.x - from.x) / d, (b.z - from.z) / d] : [1, 0];
  return { x: b.x + (nx * 0.8 - nz * 0.6) * step, z: b.z + (nz * 0.8 + nx * 0.6) * step };
}
