import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind, LevelDef } from "../world/levelTypes";
import { furnitureCollider } from "../world/levelShape";
import type { ScenarioId } from "../world/scenarios";

/** Dónde está la boca de Metro de cada mapa; a la playa y al Laboratorio solo se llega en bus. La escalera mira al sur, hacia la cámara. */
export const METRO_GATES: Readonly<Partial<Record<ScenarioId, readonly [x: number, z: number]>>> = {
  forest: [15, 4.5], gasolinera: [-1, 23], servidores: [12, 9], cocina: [12.5, 13.5], fundidora: [7.5, 14], centro: [9.4, 6.2],
};
export const GATE = { w: 2.6, d: 3.4, h: 2.5 } as const;
/** Donde se aparece al salir, y donde se ofrece bajar. */
export const gateFront = (id: ScenarioId) => { const at = METRO_GATES[id]; return at ? { x: at[0], z: at[1] + GATE.d / 2 + 0.75 } : null; };

const LOOSE = new Set<FurnitureKind>(["tree", "rock", "undergrowth", "flower", "stump", "stones"]);
/** Pone la boca en un mapa ya montado y aparta solo lo que crece suelto. */
export function addMetroGate(level: LevelDef, id: ScenarioId): LevelDef {
  const at = METRO_GATES[id];
  if (!at) return level;
  const [x, z] = at;
  const front = gateFront(id)!;
  level.furniture = level.furniture.filter((f) => {
    // Ninguna escultura delante de quien sale: lo primero que se ve es a uno mismo.
    if (f.kind === "vibe" && f.id.startsWith("out-")) return Math.hypot(f.x - front.x, f.z - front.z) > 1.8 + Math.max(f.w, f.d) / 2 || f.h < 0.8;
    if (!LOOSE.has(f.kind) || f.burnable) return true;
    const c = furnitureCollider(f);
    const [w, d, room] = c ? [c.w, c.d, 1.5] : [f.w, f.d, 0.1];
    if (Math.hypot(Math.max(0, Math.abs(f.x - x) - w / 2 - GATE.w / 2), Math.max(0, Math.abs(f.z - z) - d / 2 - GATE.d / 2)) < room) return false;
    // Nada con copa entre la entrada y la cámara.
    return f.h < 1.2 || [1.6, 3.2, 4.8].every((k) => Math.hypot(f.x - x - k, f.z - z - k) > 1.9);
  });
  level.furniture.push({ id: `${id}-metro`, kind: "metro", x, z, w: GATE.w, d: GATE.d, h: GATE.h, rot: 0, room: 0, burnable: false, variant: 0 });
  return level;
}

/** Entrada: pretil de ladrillo, escalones que se pierden abajo, marquesina curva y el poste con la M. */
export function buildMetroGate(b: Builder, g: THREE.Object3D, f: FurnitureDef) {
  const { w, d } = f;
  const [RED, CREAM, STEEL, DARK] = ["#c9473a", "#fff6e4", "#8f979c", "#24252c"];
  b.soft(g, 0, 0.05, 0.1, w + 0.3, 0.1, d + 0.5, "#cfc6b4", 0.04);
  // Los escalones se oscurecen hacia el fondo.
  const steps = ["#e4dccb", "#c8c0b0", "#a8a196", "#87827c", "#666363", "#48474c", "#32323a"];
  steps.forEach((c, i) => { const z = d / 2 - 0.3 - i * 0.42; b.box(g, 0, 0.115 - i * 0.002, z, w - 0.5, 0.03, 0.42, c, false); if (i < 5) b.box(g, 0, 0.134 - i * 0.002, z + 0.18, w - 0.5, 0.012, 0.05, "#f0c419", false); });
  for (const s of [-1, 1]) {
    b.soft(g, s * (w / 2 - 0.12), 0.45, 0, 0.24, 0.8, d, RED, 0.05); b.soft(g, s * (w / 2 - 0.12), 0.88, 0, 0.32, 0.1, d + 0.08, CREAM, 0.03);
    b.cylinder(g, s * (w / 2 - 0.34), 0.8, 0.2, 0.03, d - 0.6, "#f0c419").rotation.x = Math.PI / 2;
    for (const z of [-d / 2 + 0.16, d / 2 - 0.9]) b.cylinder(g, s * (w / 2 - 0.12), 1.4, z, 0.055, 1.1, STEEL);
    b.sphere(g, s * (w / 2 - 0.12), 1.05, d / 2 - 0.12, 0.15, "#fff0b8", 1);
  }
  b.soft(g, 0, 0.62, -d / 2 + 0.12, w, 1.14, 0.24, RED, 0.05); b.box(g, 0, 0.62, -d / 2 + 0.26, w - 0.5, 1.04, 0.04, DARK, false); b.soft(g, 0, 1.06, -d / 2 + 0.3, 0.9, 0.1, 0.05, "#fff0b8", 0.02);
  // Marquesina en tres paños.
  b.soft(g, 0, 2.08, -0.35, w * 0.52, 0.09, d - 0.5, CREAM, 0.03);
  for (const s of [-1, 1]) { b.soft(g, s * w * 0.4, 1.98, -0.35, w * 0.32, 0.09, d - 0.5, CREAM, 0.03).rotation.z = -s * 0.42; b.soft(g, 0, 2.1, -0.35 + s * (d / 2 - 0.27), w * 0.6, 0.16, 0.08, RED, 0.03); }
  // Poste con el rótulo a dos caras.
  const px = -w / 2 - 0.02, pz = d / 2 + 0.02;
  b.cylinder(g, px, 1.25, pz, 0.06, 2.5, STEEL); b.cylinder(g, px, 0.08, pz, 0.16, 0.16, "#6a6f74");
  b.cylinder(g, px, 2.55, pz, 0.4, 0.14, CREAM).rotation.x = Math.PI / 2; b.cylinder(g, px, 2.55, pz, 0.35, 0.17, RED).rotation.x = Math.PI / 2;
  for (const face of [-1, 1]) {
    const z = pz + face * 0.095;
    for (const s of [-1, 1]) { b.box(g, px + s * 0.17, 2.54, z, 0.07, 0.36, 0.02, CREAM, false); b.box(g, px + s * 0.08, 2.6, z, 0.07, 0.24, 0.02, CREAM, false).rotation.z = s * -0.62; }
  }
}
