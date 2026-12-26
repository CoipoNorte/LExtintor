import * as THREE from "three";
import { merge, piece, dot, drum, sphere, spike, box, ring, type V3 } from "./critterShapes";
import type { TokenId } from "./tokens";

/** Insignia de solapa: disco de latón con el emblema de quien la da. */
const paint = new THREE.MeshToonMaterial({ vertexColors: true });
const cache = new Map<TokenId, THREE.BufferGeometry>();
type Bit = [geometry: THREE.BufferGeometry, color: string, pos: V3, scale: V3, rot?: V3];
const petals = (color: string, heart: string): Bit[] => [...Array.from({ length: 5 }, (_, i): Bit => [dot, color, [Math.sin(i * 1.257) * 0.021, Math.cos(i * 1.257) * 0.021, 0.012], [0.015, 0.015, 0.006]]), [dot, heart, [0, 0, 0.016], [0.012, 0.012, 0.007]]];
const EMBLEMS: Record<TokenId, Bit[]> = {
  // Copa en parasol sobre tronco largo.
  araucaria: [[box, "#7a5638", [0, -0.012, 0.012], [0.008, 0.05, 0.008]], [dot, "#3f7a52", [0, 0.024, 0.014], [0.036, 0.012, 0.008]], [dot, "#4f9a62", [0, 0.01, 0.015], [0.026, 0.008, 0.008]], [dot, "#3f7a52", [0, -0.003, 0.015], [0.017, 0.006, 0.007]]],
  olla: [[sphere, "#4a4a50", [0, -0.006, 0.01], [0.03, 0.023, 0.01]], [box, "#8f969c", [0, 0.018, 0.014], [0.062, 0.008, 0.01]], [dot, "#d9483b", [0, 0.028, 0.014], [0.008, 0.008, 0.008]], [box, "#4a4a50", [0.036, 0.004, 0.012], [0.014, 0.008, 0.008]], [box, "#4a4a50", [-0.036, 0.004, 0.012], [0.014, 0.008, 0.008]]],
  uva: [...([[-0.016, 0.01], [0, 0.01], [0.016, 0.01], [-0.008, -0.005], [0.008, -0.005], [0, -0.02]] as const).map(([x, y]): Bit => [dot, "#8a55b0", [x, y, 0.014], [0.011, 0.011, 0.009]]), [dot, "#6fa04a", [0.01, 0.028, 0.014], [0.014, 0.007, 0.005], [0, 0, 0.5]]],
  rosa: petals("#f48fb5", "#ffe08a"),
  cobre: petals("#b8733d", "#f0c28a"),
  zanahoria: [[spike, "#ef8a33", [0, -0.008, 0.013], [0.015, 0.05, 0.009], [Math.PI, 0, 0]], [dot, "#6fa04a", [-0.008, 0.025, 0.013], [0.006, 0.013, 0.005], [0, 0, 0.4]], [dot, "#6fa04a", [0.008, 0.025, 0.013], [0.006, 0.013, 0.005], [0, 0, -0.4]]],
  manzana: [[dot, "#d9483b", [-0.008, -0.004, 0.013], [0.019, 0.022, 0.01]], [dot, "#d9483b", [0.008, -0.004, 0.013], [0.019, 0.022, 0.01]], [dot, "#6fa04a", [0.01, 0.024, 0.014], [0.012, 0.006, 0.005], [0, 0, 0.5]]],
  caracol: [[dot, "#efd9ae", [0.004, -0.018, 0.012], [0.034, 0.009, 0.008]], [ring, "#c9823a", [-0.006, 0.002, 0.014], [0.016, 0.016, 0.02]], [dot, "#e8b06a", [-0.006, 0.002, 0.014], [0.012, 0.012, 0.008]], [dot, "#efd9ae", [0.031, -0.006, 0.013], [0.009, 0.012, 0.007]]],
  volantin: [[box, "#d9402f", [0, 0.004, 0.012], [0.036, 0.036, 0.008], [0, 0, Math.PI / 4]], [box, "#fffdf6", [0, 0.013, 0.0165], [0.018, 0.018, 0.004], [0, 0, Math.PI / 4]], [dot, "#2f5fa8", [0, -0.03, 0.013], [0.006, 0.006, 0.005]]],
  gorro: [[dot, "#fff9ec", [-0.015, 0.012, 0.013], [0.017, 0.016, 0.009]], [dot, "#fff9ec", [0.015, 0.012, 0.013], [0.017, 0.016, 0.009]], [dot, "#fffdf6", [0, 0.019, 0.015], [0.019, 0.017, 0.009]], [box, "#c1452f", [0, -0.016, 0.014], [0.044, 0.016, 0.01]]],
  chip: [...[-0.016, 0, 0.016].flatMap((k): Bit[] => [[box, "#d8b25a", [k, 0, 0.011], [0.006, 0.066, 0.006]], [box, "#d8b25a", [0, k, 0.011], [0.066, 0.006, 0.006]]]), [box, "#2f8f72", [0, 0, 0.014], [0.048, 0.048, 0.01]], [box, "#7df0c0", [0, 0, 0.02], [0.022, 0.022, 0.006]]],
  tapa: [[dot, "#a3231f", [0, 0, 0.011], [0.032, 0.032, 0.008]], [dot, "#d9402f", [0, 0, 0.014], [0.027, 0.027, 0.008]], [box, "#f3b53c", [0, 0, 0.021], [0.014, 0.046, 0.006]], [dot, "#3a2c21", [0, -0.003, 0.0245], [0.008, 0.011, 0.004]]],
  lingote: [[box, "#a86a2c", [0, -0.012, 0.012], [0.06, 0.022, 0.012]], [box, "#d99a4a", [0, -0.01, 0.016], [0.05, 0.016, 0.01]], [box, "#e8b86a", [0, 0.012, 0.014], [0.036, 0.018, 0.012]], [box, "#fff0c0", [0, 0.016, 0.0205], [0.022, 0.004, 0.004]]],
  mariquita: [[dot, "#e0382f", [0, -0.004, 0.012], [0.026, 0.024, 0.011]], [dot, "#2b211c", [0, 0.022, 0.012], [0.014, 0.01, 0.009]], [box, "#2b211c", [0, -0.004, 0.0225], [0.003, 0.044, 0.003]], ...[-1, 1].flatMap((s): Bit[] => [[dot, "#2b211c", [s * 0.012, 0.004, 0.021], [0.005, 0.005, 0.004]], [dot, "#2b211c", [s * 0.012, -0.014, 0.02], [0.005, 0.005, 0.004]]])],
};
export function buildPin(id: TokenId): THREE.Group {
  let geometry = cache.get(id);
  if (!geometry) {
    geometry = merge([piece(drum, "#d8b25a", [0, 0, 0], [0.052, 0.012, 0.052], [Math.PI / 2, 0, 0]), piece(drum, "#fff6e0", [0, 0, 0.004], [0.044, 0.012, 0.044], [Math.PI / 2, 0, 0]), ...EMBLEMS[id].map(([g, color, pos, scale, rot]) => piece(g, color, pos, scale, rot))]);
    cache.set(id, geometry);
  }
  const root = new THREE.Group();
  root.add(new THREE.Mesh(geometry, paint));
  // En la solapa izquierda, siguiendo la curva del pecho.
  root.position.set(-0.108, 0.4, 0.172);
  root.rotation.set(-0.5, -0.55, 0);
  root.scale.setScalar(1.15);
  return root;
}
