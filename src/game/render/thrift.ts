import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/**
 * Las mismas formas de Three.js sin puntos repetidos ni coordenadas de textura.
 * Un mapa funde decenas de miles: la superficie es idéntica y pesa casi la mitad.
 */
export function tube(top: number, bottom: number, height: number, sides: number, open = false): THREE.BufferGeometry {
  const caps = open ? [] : [1, -1].filter((s) => (s > 0 ? top : bottom) > 0), count = sides * (2 + caps.length);
  const position = new Float32Array(count * 3), normal = new Float32Array(count * 3), index: number[] = [];
  const slope = (bottom - top) / height, size = Math.hypot(1, slope), half = height / 2;
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), next = (i + 1) % sides;
    const put = (v: number, r: number, y: number, nx: number, ny: number, nz: number) => { position.set([r * s, y, r * c], v * 3); normal.set([nx, ny, nz], v * 3); };
    put(i, top, half, s / size, slope / size, c / size); put(sides + i, bottom, -half, s / size, slope / size, c / size);
    if (top > 0) index.push(i, sides + i, next);
    if (bottom > 0) index.push(sides + i, sides + next, next);
    // La tapa es un abanico desde su primer punto: no le hace falta un centro.
    caps.forEach((up, k) => { const at = sides * (2 + k); put(at + i, up > 0 ? top : bottom, up * half, 0, up, 0); if (i > 0 && i < sides - 1) index.push(at, at + (up > 0 ? i : i + 1), at + (up > 0 ? i + 1 : i)); });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(position, 3)); g.setAttribute("normal", new THREE.BufferAttribute(normal, 3)); g.setIndex(index);
  return g;
}
export function ball(radius: number, around: number, rings: number): THREE.BufferGeometry {
  const raw = new THREE.SphereGeometry(radius, around, rings); raw.deleteAttribute("uv");
  const welded = mergeVertices(raw, 1e-5); raw.dispose();
  return welded;
}
/** Lo mismo que `computeBoundingSphere`, leyendo la memoria de corrido. */
export function measure(geometry: THREE.BufferGeometry) {
  const p = geometry.attributes.position.array, lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) { const v = p[i + k]; if (v < lo[k]) lo[k] = v; if (v > hi[k]) hi[k] = v; }
  const [x, y, z] = lo.map((v, k) => (v + hi[k]) / 2);
  let far = 0;
  for (let i = 0; i < p.length; i += 3) { const a = p[i] - x, b = p[i + 1] - y, c = p[i + 2] - z, d = a * a + b * b + c * c; if (d > far) far = d; }
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y, z), Math.sqrt(far));
}
