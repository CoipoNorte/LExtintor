import * as THREE from "three";

/** Separación mínima entre dos caras que miran al mismo lado, y lo que se abre si no la hay. */
const TOUCH = 0.0026;
const GAP = 0.006;
const FACE = 0.01;

/**
 * Dos tablas con la cara en el mismo plano parpadean al moverse la cámara.
 * La que se puso después, que es la que va encima, sobresale unos milímetros.
 */
export function unglue(group: THREE.Object3D) {
  const boxes: Array<{ mesh: THREE.Mesh; lo: number[]; hi: number[] }> = [];
  for (const mesh of group.children) {
    if (!(mesh instanceof THREE.Mesh) || !mesh.geometry.userData.flat || mesh.rotation.x || mesh.rotation.y || mesh.rotation.z) continue;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    const { min, max } = mesh.geometry.boundingBox!;
    const at = [0, 1, 2].map((k) => [mesh.position.getComponent(k) + min.getComponent(k) * mesh.scale.getComponent(k), mesh.position.getComponent(k) + max.getComponent(k) * mesh.scale.getComponent(k)]);
    boxes.push({ mesh, lo: at.map((a) => a[0]), hi: at.map((a) => a[1]) });
  }
  let moved = false;
  for (let j = 1; j < boxes.length; j++) {
    const b = boxes[j];
    // Al separarse de una puede topar con otra: se vuelve a mirar, como mucho tres veces.
    for (let axis = 0, again = 0; axis < 3; again = again < 3 && moved ? again + 1 : (axis++, 0), moved = false) {
      const [u, v] = axis === 0 ? [1, 2] : axis === 1 ? [0, 2] : [0, 1];
      let push = false;
      for (let i = 0; i < j && !push; i++) {
        const a = boxes[i];
        if (a.mesh.material === b.mesh.material) continue;
        if (Math.abs(a.hi[axis] - b.hi[axis]) > TOUCH && Math.abs(a.lo[axis] - b.lo[axis]) > TOUCH) continue;
        const w = Math.min(a.hi[u], b.hi[u]) - Math.max(a.lo[u], b.lo[u]);
        const h = Math.min(a.hi[v], b.hi[v]) - Math.max(a.lo[v], b.lo[v]);
        push = w > 0 && h > 0 && w * h > FACE;
      }
      if (!push) continue;
      const size = b.hi[axis] - b.lo[axis];
      b.mesh.scale.setComponent(axis, b.mesh.scale.getComponent(axis) * (size + GAP * 2) / size);
      b.lo[axis] -= GAP;
      b.hi[axis] += GAP;
      moved = true;
    }
  }
}
