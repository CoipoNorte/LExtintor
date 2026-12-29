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

/** Por debajo de este giro es el pulso de la mano o el ruido del sensor: se guarda hasta que se confirme. */
const STILL = 0.0035;
/**
 * Reparte el giro pendiente entre fotogramas. Despacio, filtra mucho y no
 * tirita; deprisa, casi no filtra y no se nota retraso.
 */
export function easeTurn(left: number, dt: number): number {
  const size = Math.abs(left);
  if (size <= STILL) return 0;
  const lag = 0.035 + 0.085 / (1 + size * 28);
  return Math.sign(left) * (size - STILL) * (1 - Math.exp(-dt / lag));
}

export class Gyro {
  private left = { yaw: 0, pitch: 0 };
  private last: THREE.Quaternion | null = null;
  private readonly listen = (event: DeviceOrientationEvent) => {
    if (event.alpha == null || event.beta == null || event.gamma == null) return;
    const now = screenPose(event.alpha, event.beta, event.gamma, window.screen.orientation?.angle ?? 0);
    const before = this.last;
    this.last = now;
    // Un salto grande es un cambio de orientación de la pantalla, no la mano.
    if (!before || before.angleTo(now) > 0.7) return;
    const { yaw, pitch } = gazeTurn(before, now);
    this.left.yaw += yaw;
    this.left.pitch += pitch;
  };
  constructor(private readonly turn: (yaw: number, pitch: number) => void) { window.addEventListener("deviceorientation", this.listen, true); }
  /** Una vez por fotograma. Sin nadie mirando, lo pendiente se olvida. */
  step(dt: number, watching: boolean) {
    const { left } = this;
    if (!watching) { left.yaw = left.pitch = 0; return; }
    const [yaw, pitch] = [easeTurn(left.yaw, dt), easeTurn(left.pitch, dt)];
    left.yaw -= yaw;
    left.pitch -= pitch;
    if (yaw || pitch) this.turn(yaw, pitch);
  }
  dispose() { window.removeEventListener("deviceorientation", this.listen, true); }
}

/** Inclinación que lleva todo el recorrido, en radianes (unos 20 grados). */
const FULL = 0.36;
const push = (angle: number) => { const v = Math.max(-1, Math.min(1, angle / FULL)); return Math.abs(v) < 0.08 ? 0 : v; };
/** Cuánto mira la pantalla al techo: 0 de pie, π/2 tumbada. */
export function flatness(alpha: number, beta: number, gamma: number, screen: number): number {
  const up = new THREE.Vector3(0, 1, 0).applyQuaternion(screenPose(alpha, beta, gamma, screen).invert());
  return Math.atan2(up.z, up.y);
}
/** Teléfono inclinado como palanca. La postura del principio es el centro de arriba y abajo. */
export class Lean {
  readonly at = { x: 0, y: 0 };
  private goal = { x: 0, y: 0 };
  private rest: number | null = null;
  private readonly listen = (event: DeviceOrientationEvent) => {
    if (event.beta == null || event.gamma == null) return;
    const screen = window.screen.orientation?.angle ?? 0;
    const flat = flatness(event.alpha ?? 0, event.beta, event.gamma, screen);
    this.rest ??= flat;
    this.goal.x = push(sideLean(event.beta, event.gamma, screen));
    this.goal.y = push(flat - this.rest);
  };
  constructor() { window.addEventListener("deviceorientation", this.listen, true); }
  step(dt: number) {
    const k = 1 - Math.exp(-dt / 0.06);
    this.at.x += (this.goal.x - this.at.x) * k;
    this.at.y += (this.goal.y - this.at.y) * k;
  }
  dispose() { window.removeEventListener("deviceorientation", this.listen, true); }
}
