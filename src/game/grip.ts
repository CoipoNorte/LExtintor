import * as THREE from "three";

/**
 * Sujetar de verdad: lo que se come o se bebe va del pecho a la boca de cada
 * especie, y las dos patas llegan a su borde. Se llama después de animar el
 * cuerpo; la siguiente animación devuelve los hombros a su sitio con `loosen`.
 */
export interface Holder {
  body: THREE.Object3D;
  arm: THREE.Object3D;
  armL: THREE.Object3D;
  /** Punto de la boca, colgado de la cabeza. */
  lips: THREE.Object3D;
  /** Centro de cada pata en su brazo: derecha e izquierda. */
  paws: readonly [THREE.Vector3, THREE.Vector3];
}
/** Cómo se agarra algo, en sus propias medidas. */
export interface Hold {
  /** Del centro al borde donde se apoya cada pata, y a qué altura. */
  half: number; drop: number;
  /** Lo que toca la boca. */
  tip: readonly [x: number, y: number, z: number];
  /** Inclinación en el pecho y en la boca. */
  rest: number; bite: number;
  /** Cuánto sobresale hacia el pecho. */
  deep: number;
}
const SHOULDER = { x: 0.19, y: 0.42, z: 0.02 };
/** Por dónde pasa la ropa: nada se hunde en la barriga. */
const FRONT = 0.255;
const CHEST = 0.35;
const [a, b, c, scale] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
const q = new THREE.Quaternion(), p = new THREE.Quaternion(), e = new THREE.Euler(), m = new THREE.Matrix4();

/** Taza, tazón o vaso, según sus medidas. */
export const cupHold = (radius: number, top: number): Hold => ({ half: radius, drop: 0, tip: [0, top, -radius * 0.92], rest: 0, bite: -0.62, deep: radius });
/** Bocado: por los lados, y a la boca el borde de atrás. */
export const biteHold = (half: number, deep = 0.06, high = 0.03): Hold => ({ half: Math.min(half, 0.15), drop: -0.01, tip: [0, high, -deep], rest: -0.2, bite: -0.12, deep });

/**
 * Una manga que se alarga: el hombro no se mueve de su sitio, la tela da de sí
 * y la pata conserva su tamaño. Se llama una vez, antes de crear la malla.
 */
export function stretchy<T extends THREE.BufferGeometry>(geometry: T, paw: THREE.Vector3): T {
  const at = geometry.getAttribute("position"), more = new Float32Array(at.count * 3), long = paw.length();
  for (let i = 0; i < at.count; i++) {
    const k = Math.min(1, Math.max(0, (at.getX(i) * paw.x + at.getY(i) * paw.y + at.getZ(i) * paw.z) / long / (long * 0.58)));
    more.set([paw.x * k, paw.y * k, paw.z * k], i * 3);
  }
  geometry.morphAttributes.position = [new THREE.BufferAttribute(more, 3)];
  geometry.morphTargetsRelative = true;
  return geometry;
}
const long = (arm: THREE.Object3D): number => (arm.userData.long as number | undefined) ?? 1;
/** Deja el brazo `k` veces lo que mide, con lo que lleve colgado de la pata. */
export function lengthen(arm: THREE.Object3D, k: number, paw?: THREE.Vector3) {
  if (long(arm) === k) return;
  arm.userData.long = k;
  arm.traverse((o) => { if (o instanceof THREE.Mesh && o.morphTargetInfluences?.length) o.morphTargetInfluences[0] = k - 1; });
  for (const o of arm.children) if (o.userData.held) { const home = (o.userData.home ??= o.position.clone()) as THREE.Vector3; o.position.copy(home); if (paw) o.position.addScaledVector(paw, k - 1); }
}
/** Dónde queda la pata, en el brazo, con lo que esté estirado. */
export const pawOf = (arm: THREE.Object3D, paw: THREE.Vector3, out: THREE.Vector3) => out.copy(paw).multiplyScalar(long(arm));
/** Hombros en su sitio y brazos sin estirar. */
export function loosen(right: THREE.Object3D, left: THREE.Object3D, wide = SHOULDER.x) {
  right.position.x = wide; left.position.x = -wide;
  right.position.z = left.position.z = SHOULDER.z;
  lengthen(right, 1); lengthen(left, 1);
}
/** Gira y alarga el brazo hasta que la pata llega a `to` (en el cuerpo). El hombro no sale de la chaqueta. */
export function reach(arm: THREE.Object3D, paw: THREE.Vector3, side: number, to: THREE.Vector3, on = 1) {
  // El hombro acompaña apenas hacia delante, siempre dentro de la ropa.
  arm.position.set(side * (SHOULDER.x - 0.025 * on), arm.position.y, SHOULDER.z + 0.03 * on);
  a.copy(to).sub(arm.position);
  const far = a.length(), own = paw.length();
  if (far < 1e-3) return;
  q.setFromUnitVectors(b.copy(paw).normalize(), a.divideScalar(far));
  arm.quaternion.slerp(q, on);
  lengthen(arm, 1 + (Math.min(2.4, Math.max(0.8, far / own)) - 1) * on, paw);
}
const size = (rig: Holder, thing: THREE.Object3D) => {
  const own = thing.getWorldScale(scale).x;
  return own / Math.max(1e-4, rig.body.getWorldScale(scale).y);
};
/** Lleva `thing` entre el pecho (0) y la boca (1). `ease` menor que 1 lo hace llegar poco a poco. */
export function carry(rig: Holder, thing: THREE.Object3D, hold: Hold, k: number, ease = 1) {
  const { parent } = thing;
  if (!parent) return;
  rig.body.updateWorldMatrix(true, false); rig.lips.updateWorldMatrix(true, false); thing.updateWorldMatrix(true, false);
  const s = size(rig, thing), tilt = hold.rest + (hold.bite - hold.rest) * k;
  q.setFromEuler(e.set(tilt, 0, 0));
  const lips = rig.body.worldToLocal(rig.lips.getWorldPosition(a));
  b.set(hold.tip[0], hold.tip[1], hold.tip[2]).multiplyScalar(s).applyQuaternion(q);
  lips.sub(b);
  c.set(0, CHEST, FRONT + hold.deep * s);
  c.lerp(lips, k);
  // Al subir se aparta de la barriga: nunca la atraviesa.
  c.z = Math.max(c.z, FRONT + hold.deep * s * (1 - k) - 0.02 * k);
  m.copy(parent.matrixWorld).invert().multiply(rig.body.matrixWorld);
  c.applyMatrix4(m);
  rig.body.getWorldQuaternion(p).multiply(q);
  parent.getWorldQuaternion(q).invert().multiply(p);
  thing.position.lerp(c, ease); thing.quaternion.slerp(q, ease);
}
/** Las dos patas, a los lados de lo que haya, esté donde esté. */
export function grasp(rig: Holder, thing: THREE.Object3D, hold: Hold, on = 1) {
  rig.body.updateWorldMatrix(true, false); thing.updateWorldMatrix(true, false);
  const s = size(rig, thing);
  for (const side of [1, -1]) {
    c.set(side * hold.half, hold.drop, 0);
    rig.body.worldToLocal(thing.localToWorld(c));
    c.x += side * 0.026 * Math.min(1, s + 0.2);
    reach(side > 0 ? rig.arm : rig.armL, rig.paws[side > 0 ? 0 : 1], side, c, on);
  }
}
