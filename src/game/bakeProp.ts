import * as THREE from "three";
import { mergeSolid } from "./mergeSolid";

/** Un objeto suelto en una sola malla: barato de dibujar y fácil de mover. */
export function bakeProp(build: (g: THREE.Group) => void, shadow: boolean, keep: (item: { dispose(): void }) => void): THREE.Group {
  const loose = new THREE.Group(), out = new THREE.Group(), parts: THREE.Mesh[] = [];
  build(loose); loose.updateMatrixWorld(true);
  loose.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
  const geometry = mergeSolid(parts);
  if (geometry) {
    const material = new THREE.MeshLambertMaterial({ vertexColors: true }), mesh = new THREE.Mesh(geometry, material);
    keep(geometry); keep(material);
    mesh.userData.dynamic = true; mesh.castShadow = shadow; out.add(mesh);
  }
  out.userData.dynamic = true;
  return out;
}
