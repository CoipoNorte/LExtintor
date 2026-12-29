import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** Una caja redondeada ya soldada: de cada punto, a qué esquina pertenece y hacia dónde mira. */
interface Mold { corner: Int8Array; normal: Float32Array; index: Uint16Array }
const molds = new Map<number, Mold>();
function moldOf(segments: number): Mold {
  let mold = molds.get(segments);
  if (!mold) {
    const raw = new RoundedBoxGeometry(2, 2, 2, segments, 0.5); raw.deleteAttribute("uv");
    const welded = mergeVertices(raw), p = welded.attributes.position.array, n = welded.attributes.normal.array;
    mold = { corner: Int8Array.from(p, (v, i) => Math.sign(v - n[i] * 0.5)), normal: Float32Array.from(n), index: Uint16Array.from(welded.index!.array) };
    raw.dispose(); welded.dispose(); molds.set(segments, mold);
  }
  return mold;
}
/**
 * Caja de cantos redondos a partir de un molde: solo se corren las esquinas.
 * Construirla y soldarla de cero, una por medida, era un segundo de cada carga.
 */
export function roundBox(w: number, h: number, d: number, segments: number, radius: number): THREE.BufferGeometry {
  const { corner, normal, index } = moldOf(segments), r = Math.min(w / 2, h / 2, d / 2, radius), half = [w / 2 - r, h / 2 - r, d / 2 - r], position = new Float32Array(normal.length);
  for (let i = 0; i < position.length; i += 3) for (let k = 0; k < 3; k++) position[i + k] = half[k] * corner[i + k] + normal[i + k] * r;
  const box = new THREE.BufferGeometry();
  box.setAttribute("position", new THREE.BufferAttribute(position, 3)); box.setAttribute("normal", new THREE.BufferAttribute(normal.slice(), 3)); box.setIndex(new THREE.BufferAttribute(index, 1));
  return box;
}
