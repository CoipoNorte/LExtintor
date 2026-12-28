import * as THREE from "three";

/**
 * Verter bien: el recipiente se coloca por su pico, no por su centro, y el
 * chorro nace en el pico de verdad y cae a plomo. Si el pico todavía no está
 * encima, no sale nada: nunca se moja la mesa.
 */
export interface Pour {
  vessel: THREE.Object3D;
  /** El pico, en coordenadas del recipiente. */
  lip: THREE.Vector3;
  stream: THREE.Mesh;
  /** Centro de lo que se llena y altura del líquido. */
  to: { x: number; z: number }; surface: number;
  /** Altura a la que queda el pico, y cuánto se inclina. */
  high: number; tilt: number;
  /** Caudal, de 0 a 1, y grosor del hilo. */
  flow: number; wide: number;
  /** Cuánto puede apartarse el pico sin salirse. */
  mouth: number;
}
const tip = new THREE.Vector3();
export function pour({ vessel, lip, stream, to, surface, high, tilt, flow, wide, mouth }: Pour, dt: number, instant = false): boolean {
  const k = instant ? 1 : Math.min(1, dt * 7);
  vessel.rotation.z += (tilt - vessel.rotation.z) * k;
  // Dónde va el recipiente para que el pico, ya inclinado, quede en su sitio.
  tip.copy(lip).applyEuler(vessel.rotation);
  const x = to.x - tip.x, y = high - tip.y, z = to.z - tip.z, near = Math.hypot(vessel.position.x - x, vessel.position.y - y, vessel.position.z - z) < 0.12;
  // Ya encima, gira sobre el pico; de camino, se acerca con calma.
  if (near || instant) vessel.position.set(x, y, z); else vessel.position.lerp(tip.set(x, y, z), k);
  tip.copy(lip).applyEuler(vessel.rotation).add(vessel.position);
  const fall = tip.y - surface;
  stream.visible = flow > 0.08 && fall > 0.05 && Math.hypot(tip.x - to.x, tip.z - to.z) < mouth && Math.abs(vessel.rotation.z - tilt) < 0.45;
  if (stream.visible) { stream.scale.set(wide, fall, wide); stream.position.set(tip.x, surface + fall / 2, tip.z); }
  return stream.visible;
}
