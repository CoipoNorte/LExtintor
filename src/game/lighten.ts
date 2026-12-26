import * as THREE from "three";

/**
 * Al fundir el mapa quedan miles de grupos vacíos, y Three.js los recorre en
 * cada fotograma. Aquí salen de la lista de su padre, pero sin perderlo: si
 * más tarde alguien les cuelga algo, vuelven solos a su sitio.
 */
export function pruneEmpty(root: THREE.Object3D) {
  const { children } = root;
  for (const child of children) pruneEmpty(child);
  const kept = children.filter((child) => child.children.length > 0 || child.type !== "Group" || child.userData.dynamic);
  if (kept.length === children.length) return;
  for (const child of children) if (!kept.includes(child)) sleep(child, root);
  children.length = 0;
  children.push(...kept);
}

function sleep(group: THREE.Object3D, parent: THREE.Object3D) {
  group.add = function (...objects: THREE.Object3D[]) {
    delete (group as Partial<THREE.Object3D>).add;
    // Si entretanto lo quitaron o cambió de sitio, no se le devuelve.
    if (group.parent === parent && !parent.children.includes(group)) { group.parent = null; parent.add(group); }
    return group.add(...objects);
  };
}

/** Lo que no se ve no recalcula sus piezas; al volver a verse, se pone al día solo. */
export function restWhenHidden(root: THREE.Object3D) {
  root.updateMatrixWorld = function (force?: boolean) {
    if (root.visible || force) THREE.Object3D.prototype.updateMatrixWorld.call(root, force);
  };
}
