/**
 * Pelota de los juegos de raqueta: vuela de verdad, bota y se puede adelantar
 * en el tiempo para saber adónde llegará. La mesa y la cancha están en y = 0.
 */
export interface Ball { x: number; y: number; z: number; vx: number; vy: number; vz: number; bounces: number }
export interface Court { gravity: number; /** Cuánto conserva al botar: hacia arriba y hacia delante. */ spring: number; grip: number; radius: number; /** Altura de la red, en z = 0. */ net: number }

/** Golpe que cae en (x, z) tras `time` segundos; si la red estorba, se alarga lo justo para pasarla. */
export function launch(from: { x: number; y: number; z: number }, to: { x: number; z: number }, time: number, court: Court): Ball {
  let t = time;
  for (let i = 0; i < 40; i++, t += 0.04) {
    const vz = (to.z - from.z) / t;
    const vy = (court.radius - from.y + 0.5 * court.gravity * t * t) / t;
    const over = -from.z / vz;
    const high = from.y + vy * over - 0.5 * court.gravity * over * over;
    if (over <= 0 || over >= t || high > court.net + court.radius * 1.6) return { ...from, vx: (to.x - from.x) / t, vy, vz, bounces: 0 };
  }
  return { ...from, vx: (to.x - from.x) / t, vy: (court.radius - from.y + 0.5 * court.gravity * t * t) / t, vz: (to.z - from.z) / t, bounces: 0 };
}
/** Un paso de vuelo. Devuelve true si acaba de botar. */
export function fly(ball: Ball, dt: number, court: Court): boolean {
  ball.x += ball.vx * dt;
  ball.z += ball.vz * dt;
  ball.y += ball.vy * dt - 0.5 * court.gravity * dt * dt;
  ball.vy -= court.gravity * dt;
  if (ball.y > court.radius || ball.vy > 0) return false;
  ball.y = court.radius;
  ball.vy = -ball.vy * court.spring;
  ball.vx *= court.grip;
  ball.vz *= court.grip;
  ball.bounces++;
  return true;
}
/** Dónde y cuándo cruza un plano de z tras botar una vez, o null si bota dos veces antes. */
export function meet(ball: Ball, z: number, court: Court): { x: number; y: number; t: number } | null {
  const b = { ...ball };
  for (let t = 0; t < 4; t += 1 / 120) {
    fly(b, 1 / 120, court);
    if (b.bounces > 1) return null;
    if (b.bounces === 1 && (b.vz > 0 ? b.z >= z : b.z <= z)) return { x: b.x, y: b.y, t };
  }
  return null;
}
