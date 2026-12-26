import * as THREE from "three";

/** Copia barata: `clone()` modela antes otra esfera o cilindro completo para luego tirarlo. */
export const copyGeometry = (geometry: THREE.BufferGeometry) => new THREE.BufferGeometry().copy(geometry);

/**
 * Une miles de piezas de color liso en una sola malla. Escribe directamente en
 * el bloque final: clonar cada pieza y volver a copiarla costaba segundos en
 * equipos modestos. Las piezas se dejan intactas, porque se comparten.
 */
export function mergeSolid(meshes: readonly THREE.Mesh[]): THREE.BufferGeometry | null {
  let vertices = 0;
  let indices = 0;
  for (const { geometry } of meshes) {
    const count = geometry.attributes.position.count;
    vertices += count;
    indices += geometry.index?.count ?? count;
  }
  if (!vertices) return null;
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const color = new Float32Array(vertices * 3);
  const index = new Uint32Array(indices);
  const turn = new THREE.Matrix3();
  let v = 0;
  let k = 0;
  for (const mesh of meshes) {
    const { geometry, matrixWorld } = mesh;
    const m = matrixWorld.elements;
    const n = turn.getNormalMatrix(matrixWorld).elements;
    const p = geometry.attributes.position;
    const q = geometry.attributes.normal;
    const { r, g, b } = (mesh.material as THREE.MeshLambertMaterial).color;
    for (let i = 0; i < p.count; i++) {
      const o = (v + i) * 3;
      const x = p.getX(i);
      const y = p.getY(i);
      const z = p.getZ(i);
      position[o] = m[0] * x + m[4] * y + m[8] * z + m[12];
      position[o + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      position[o + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      const nx = q.getX(i);
      const ny = q.getY(i);
      const nz = q.getZ(i);
      const ax = n[0] * nx + n[3] * ny + n[6] * nz;
      const ay = n[1] * nx + n[4] * ny + n[7] * nz;
      const az = n[2] * nx + n[5] * ny + n[8] * nz;
      const size = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
      normal[o] = ax / size;
      normal[o + 1] = ay / size;
      normal[o + 2] = az / size;
      color[o] = r;
      color[o + 1] = g;
      color[o + 2] = b;
    }
    const source = geometry.index;
    if (source) for (let i = 0; i < source.count; i++) index[k++] = source.getX(i) + v;
    else for (let i = 0; i < p.count; i++) index[k++] = v + i;
    v += p.count;
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(position, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  merged.setAttribute("color", new THREE.BufferAttribute(color, 3));
  merged.setIndex(new THREE.BufferAttribute(index, 1));
  return merged;
}

/**
 * Separa caras que caen justo en el mismo plano (una viga a ras de un muro):
 * cada pieza crece un pelo, distinto del de sus vecinas. No se
 * nota, y dos colores dejan de parpadear peleándose por el mismo sitio.
 */
export function unflush(mesh: THREE.Mesh, order: number) {
  const { geometry, matrixWorld } = mesh;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const size = geometry.boundingBox!.getSize(new THREE.Vector3());
  const real = new THREE.Vector3().setFromMatrixScale(matrixWorld).multiply(size);
  // Las láminas finas ya llevan su altura medida: no se tocan.
  if (Math.min(real.x, real.y, real.z) < 0.03) return;
  const grow = 0.0006 + (order % 13) * 0.0013;
  matrixWorld.scale(new THREE.Vector3(1 + grow / real.x, 1 + grow / real.y, 1 + grow / real.z));
}
