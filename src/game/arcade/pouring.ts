import * as THREE from "three";
import { fallTime, type Liquid } from "./liquid";

/**
 * Verter bien: el recipiente se coloca por su pico, no por su centro, y el
 * chorro nace en el pico de verdad. Si el pico todavía no está encima, no sale
 * nada: nunca se moja la mesa.
 */
export interface Pour {
  vessel: THREE.Object3D;
  /** El pico, en coordenadas del recipiente. */
  lip: THREE.Vector3;
  stream: Liquid;
  /** Centro de lo que se llena y altura del líquido. */
  to: { x: number; z: number }; surface: number;
  /** Altura a la que queda el pico, y cuánto se inclina. */
  high: number; tilt: number;
  /** Caudal, de 0 a 1, y grosor del hilo. */
  flow: number; wide: number;
  /** Cuánto puede apartarse el pico sin salirse. */
  mouth: number;
}
const tip = new THREE.Vector3(), push = { x: 0, z: 0 };
export function pour({ vessel, lip, stream, to, surface, high, tilt, flow, wide, mouth }: Pour, dt: number, instant = false): boolean {
  const k = instant ? 1 : Math.min(1, dt * 7);
  vessel.rotation.z += (tilt - vessel.rotation.z) * k;
  // Dónde va el recipiente para que lo que sale del pico, ya inclinado, caiga en su sitio.
  tip.copy(lip).applyEuler(vessel.rotation);
  // Sale con un empujón hacia donde mira el pico, y por eso cae en curva.
  const side = Math.hypot(lip.x, lip.z) || 1, speed = Math.min(0.34, mouth) * (0.5 + flow * 0.5);
  push.x = lip.x / side * speed; push.z = lip.z / side * speed;
  const late = fallTime(high - surface, 0.75), x = to.x - tip.x - push.x * late, y = high - tip.y, z = to.z - tip.z - push.z * late, near = Math.hypot(vessel.position.x - x, vessel.position.y - y, vessel.position.z - z) < 0.12;
  // Ya encima, gira sobre el pico; de camino, se acerca con calma.
  if (near || instant) vessel.position.set(x, y, z); else vessel.position.lerp(tip.set(x, y, z), k);
  tip.copy(lip).applyEuler(vessel.rotation).add(vessel.position);
  const fall = tip.y - surface, ready = flow > 0.08 && fall > 0.05 && Math.hypot(tip.x + push.x * late - to.x, tip.z + push.z * late - to.z) < mouth && Math.abs(vessel.rotation.z - tilt) < 0.45;
  stream.run(dt, tip, push, surface, ready ? flow : 0, wide);
  return ready;
}
