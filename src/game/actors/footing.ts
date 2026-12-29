import type * as THREE from "three";

/**
 * Pies en el suelo: el cuerpo va a la altura del centro, pero cada pie busca la
 * suya, se inclina con la cuesta y el cuerpo baja lo justo para que ninguna
 * pierna quede colgando. Se llama después de animar; lo plano no cambia nada.
 */
interface Walker { root: THREE.Object3D; body: THREE.Object3D; footL: THREE.Object3D; footR: THREE.Object3D }
export interface Footing { /** Alto del suelo en ese punto del mundo. */ height: (x: number, z: number) => number; /** Peldaños: el pie pisa plano. */ steps?: boolean }
/** Más alto que esto es un borde, no una cuesta: el pie no lo busca. */
export const LEDGE = 0.3;
const LEAN = 0.6, SOLE = 0.09;
const near = (h: number) => Math.abs(h) > LEDGE ? 0 : h;

export function plantFeet(rig: Walker, { height, steps }: Footing) {
  const { x, y, z } = rig.root.position, turn = rig.root.rotation.y, [s, c] = [Math.sin(turn), Math.cos(turn)], size = rig.root.scale.y || 1;
  // Desnivel, respecto al cuerpo, en un punto del cuerpo: `a` a la izquierda y `f` hacia delante.
  const at = (a: number, f: number) => near(height(x + (a * c + f * s) * size, z + (f * c - a * s) * size) - y) / size;
  let low = 0, rise = 0;
  for (const foot of [rig.footL, rig.footR]) {
    const { x: a, z: f } = foot.position, h = at(a, f);
    low = Math.min(low, h);
    foot.position.y += h;
    if (steps) continue;
    const up = Math.max(-LEAN, Math.min(LEAN, Math.atan2(at(a, f + SOLE) - at(a, f - SOLE), SOLE * 2)));
    const side = Math.max(-LEAN, Math.min(LEAN, Math.atan2(at(a + SOLE, f) - at(a - SOLE, f), SOLE * 2)));
    foot.rotation.x -= up; foot.rotation.z += side; rise += up / 2;
  }
  if (!low && !rise) return;
  rig.body.position.y += low;
  // Cuesta arriba el cuerpo se echa adelante; cuesta abajo, atrás.
  rig.body.rotation.x += rise * 0.3;
}

/** Altura de los peldaños de la escalera del Edificio: ocho, de 0,27 de huella y 0,24 de alto, subiendo hacia −x. */
export const treadHeight = (ahead: number) => Math.max(0, Math.min(8, Math.floor((1.08 - ahead) / 0.27) + 1)) * 0.24;
