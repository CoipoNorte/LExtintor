import * as THREE from "three";

/**
 * Giroscopio del teléfono para mirar en primera persona. Trabaja con giros
 * entre lecturas, no con posturas fijas: da igual cómo se sostenga el teléfono
 * y no hace falta calibrar.
 */
const RAD = Math.PI / 180;
const FLIP = new THREE.Quaternion(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);
const AXIS = new THREE.Vector3(0, 0, 1);

/** Postura de la pantalla en el mundo, con la y hacia arriba. */
export function screenPose(alpha: number, beta: number, gamma: number, screen: number): THREE.Quaternion {
  return new THREE.Quaternion()
    .setFromEuler(new THREE.Euler(beta * RAD, alpha * RAD, -gamma * RAD, "YXZ"))
    .multiply(FLIP)
    .multiply(new THREE.Quaternion().setFromAxisAngle(AXIS, -screen * RAD));
}

/** Giro de la mirada entre dos posturas, en radianes: derecha y arriba, positivos. */
export function gazeTurn(before: THREE.Quaternion, now: THREE.Quaternion): { yaw: number; pitch: number } {
  const d = before.clone().invert().multiply(now);
  if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);
  const [x, y, z] = [d.x * 2, d.y * 2, d.z * 2];
  // Girar el cuerpo cuenta igual con el teléfono de pie que casi tumbado.
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(now.clone().invert());
  const world = x * up.x + y * up.y + z * up.z;
  return { yaw: -Math.sign(world) * Math.min(Math.abs(world) * 1.41, Math.hypot(y, z)), pitch: x };
}

/** Cuánto cae el lado derecho de la pantalla, en radianes, se sostenga como se sostenga. */
export function sideLean(beta: number, gamma: number, screen: number): number {
  const [b, g, s] = [beta * RAD, gamma * RAD, screen * RAD];
  return Math.asin(Math.max(-1, Math.min(1, Math.cos(b) * Math.sin(g) * Math.cos(s) + Math.sin(b) * Math.sin(s))));
}

export class Gyro {
  private last: THREE.Quaternion | null = null;
  private readonly listen = (event: DeviceOrientationEvent) => {
    if (event.alpha == null || event.beta == null || event.gamma == null) return;
    const now = screenPose(event.alpha, event.beta, event.gamma, window.screen.orientation?.angle ?? 0);
    const before = this.last;
    this.last = now;
    // Un salto grande es un cambio de orientación de la pantalla, no la mano.
    if (!before || before.angleTo(now) > 0.7) return;
    const { yaw, pitch } = gazeTurn(before, now);
    if (yaw || pitch) this.turn(yaw, pitch);
  };
  constructor(private readonly turn: (yaw: number, pitch: number) => void) { window.addEventListener("deviceorientation", this.listen, true); }
  dispose() { window.removeEventListener("deviceorientation", this.listen, true); }
}
