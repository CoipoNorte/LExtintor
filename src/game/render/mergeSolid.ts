import * as THREE from "three";

/** Copia barata: `clone()` modela antes otra esfera o cilindro completo para luego tirarlo. */
export const copyGeometry = (geometry: THREE.BufferGeometry) => new THREE.BufferGeometry().copy(geometry);

export type Look = "bark" | "stone" | "marble";
/** Corteza: 1, 2 o 3 según el eje por el que corre la veta. Piedra, 4. Mármol, 5. */
function lookCode({ geometry, matrixWorld: { elements: e }, userData }: THREE.Mesh) {
  if (userData.look === "stone") return 4;
  if (userData.look === "marble") return 5;
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox!;
  const sides = [max.x - min.x, max.y - min.y, max.z - min.z].map((n, k) => n * Math.hypot(e[k * 4], e[k * 4 + 1], e[k * 4 + 2]));
  const long = sides.indexOf(Math.max(...sides)) * 4, along = [0, 1, 2].map((k) => Math.abs(e[long + k]));
  return 1 + along.indexOf(Math.max(...along));
}
/** Los números de un atributo de tres en tres, sin copiar cuando ya están así. */
function raw(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute): ArrayLike<number> {
  if (a instanceof THREE.BufferAttribute && a.itemSize === 3 && !a.normalized) return a.array;
  const out = new Float32Array(a.count * 3);
  for (let i = 0; i < a.count; i++) { out[i * 3] = a.getX(i); out[i * 3 + 1] = a.getY(i); out[i * 3 + 2] = a.getZ(i); }
  return out;
}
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
  // Material dibujado: corteza, piedra o mármol. Solo si alguna pieza lo pide.
  const look = meshes.some((mesh) => mesh.userData.look || mesh.geometry.attributes.aLook) ? new Float32Array(vertices) : null;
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
    // Leer el bloque de memoria directamente es varias veces más rápido que pedir punto por punto.
    const pa = raw(p), qa = raw(q), own = geometry.attributes.color ? raw(geometry.attributes.color) : null;
    // Sin estirar ni aplastar, la normal solo gira: no hay que volver a medirla.
    const unit = (c: number) => Math.abs(m[c] * m[c] + m[c + 1] * m[c + 1] + m[c + 2] * m[c + 2] - 1) < 1e-6, square = (c: number, e: number) => Math.abs(m[c] * m[e] + m[c + 1] * m[e + 1] + m[c + 2] * m[e + 2]) < 1e-6;
    if (!own && unit(0) && unit(4) && unit(8) && square(0, 4) && square(0, 8) && square(4, 8)) {
      const [m0, m1, m2, , m4, m5, m6, , m8, m9, m10, , m12, m13, m14] = m;
      for (let j = 0, o = v * 3, end = p.count * 3; j < end; j += 3, o += 3) {
        const x = pa[j], y = pa[j + 1], z = pa[j + 2], nx = qa[j], ny = qa[j + 1], nz = qa[j + 2];
        position[o] = m0 * x + m4 * y + m8 * z + m12; position[o + 1] = m1 * x + m5 * y + m9 * z + m13; position[o + 2] = m2 * x + m6 * y + m10 * z + m14;
        normal[o] = m0 * nx + m4 * ny + m8 * nz; normal[o + 1] = m1 * nx + m5 * ny + m9 * nz; normal[o + 2] = m2 * nx + m6 * ny + m10 * nz;
        color[o] = r; color[o + 1] = g; color[o + 2] = b;
      }
    } else for (let i = 0, j = 0; i < p.count; i++, j += 3) {
      const o = (v + i) * 3;
      const x = pa[j];
      const y = pa[j + 1];
      const z = pa[j + 2];
      position[o] = m[0] * x + m[4] * y + m[8] * z + m[12];
      position[o + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
      position[o + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
      const nx = qa[j];
      const ny = qa[j + 1];
      const nz = qa[j + 2];
      const ax = n[0] * nx + n[3] * ny + n[6] * nz;
      const ay = n[1] * nx + n[4] * ny + n[7] * nz;
      const az = n[2] * nx + n[5] * ny + n[8] * nz;
      const size = Math.sqrt(ax * ax + ay * ay + az * az) || 1;
      normal[o] = ax / size;
      normal[o + 1] = ay / size;
      normal[o + 2] = az / size;
      // Lo que ya venía fundido trae su propio color en cada punto.
      color[o] = own ? own[j] * r : r;
      color[o + 1] = own ? own[j + 1] * g : g;
      color[o + 2] = own ? own[j + 2] * b : b;
    }
    if (look && mesh.userData.look) look.fill(lookCode(mesh), v, v + p.count);
    else if (look && geometry.attributes.aLook) {
      // Un molde trae su veta: al girarlo, la tumbada cambia de eje; la del tronco sigue vertical.
      const own = geometry.attributes.aLook.array, turned = Math.abs(m[0]) < Math.abs(m[2]);
      for (let i = 0; i < p.count; i++) look[v + i] = turned && (own[i] === 1 || own[i] === 3) ? 4 - own[i] : own[i];
    }
    const source = geometry.index;
    if (source) { const list = source.array; for (let i = 0; i < source.count; i++) index[k++] = list[i] + v; }
    else for (let i = 0; i < p.count; i++) index[k++] = v + i;
    v += p.count;
  }
  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.BufferAttribute(position, 3));
  merged.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  merged.setAttribute("color", new THREE.BufferAttribute(color, 3));
  if (look) merged.setAttribute("aLook", new THREE.BufferAttribute(look, 1));
  merged.setIndex(new THREE.BufferAttribute(index, 1));
  return merged;
}

/** Cajas de cada parte de un molde ya plantado, subidas `up` por la ladera. Sin molde, nada. */
export const standParts = ({ userData }: THREE.BufferGeometry, at: THREE.Matrix4, up: number) => (userData.parts as THREE.Box3[] | undefined)?.map((part) => { const box = part.clone().applyMatrix4(at); box.min.y += up; box.max.y += up; return box; });

/** Lo que crece cada pieza que comparte plano con otra. Ni se ve ni parpadea. */
const GAP = 0.0035;
interface Slab { mesh: THREE.Mesh; box: THREE.Box3; color: number }
const near = (a: number, b: number) => Math.abs(a - b) < GAP - 0.0005;
/**
 * Dos colores en el mismo plano se pelean por él y parpadean (una viga a ras de
 * un muro, el rótulo dentro de su marco). Dentro de cada elemento, la pieza que
 * se puso después sobresale lo justo para quedar encima.
 */
export function settleFaces(meshes: readonly THREE.Mesh[]) {
  const done: Slab[] = [], size = new THREE.Vector3(), mid = new THREE.Vector3(), grow = new THREE.Matrix4(), back = new THREE.Matrix4();
  for (const mesh of meshes) {
    const { geometry } = mesh;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const box = geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld);
    const color = (mesh.material as THREE.MeshLambertMaterial).color.getHex();
    for (let pass = 0; pass < 4; pass++) {
      const flush = [false, false, false];
      for (const other of done) {
        if (other.color === color || !other.box.intersectsBox(box)) continue;
        for (let k = 0; k < 3; k++) {
          const [u, v] = [(k + 1) % 3, (k + 2) % 3];
          if (Math.min(box.max.getComponent(u), other.box.max.getComponent(u)) - Math.max(box.min.getComponent(u), other.box.min.getComponent(u)) < 0.01) continue;
          if (Math.min(box.max.getComponent(v), other.box.max.getComponent(v)) - Math.max(box.min.getComponent(v), other.box.min.getComponent(v)) < 0.01) continue;
          if (near(box.max.getComponent(k), other.box.max.getComponent(k)) || near(box.min.getComponent(k), other.box.min.getComponent(k))) flush[k] = true;
        }
      }
      if (!flush.includes(true)) break;
      box.getSize(size); box.getCenter(mid);
      const by = flush.map((on, k) => (on ? 1 + (GAP * 2) / Math.max(size.getComponent(k), 0.004) : 1));
      grow.makeTranslation(mid.x, mid.y, mid.z).scale(new THREE.Vector3(by[0], by[1], by[2])).multiply(back.makeTranslation(-mid.x, -mid.y, -mid.z));
      mesh.matrixWorld.premultiply(grow);
      box.applyMatrix4(grow);
    }
    done.push({ mesh, box, color });
  }
}
