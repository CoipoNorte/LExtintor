import * as THREE from "three";
import type { Builder } from "../render/builder";
import { EXTINGUISHER_COVERS, EXTINGUISHER_NAMES, EXTINGUISHER_VISUALS, FIRE_VISUALS, type ExtinguisherType, type FireType } from "../rules/extinguishers";

/**
 * Extintores con las formas de los de verdad: agua y cocina en acero
 * inoxidable, espuma y polvo en rojo con su banda, CO₂ fino, sin manómetro y
 * con bocina, y polvo para metales en amarillo con lanza larga.
 */
interface Shape { r: number; h: number; gauge: boolean; nozzle: "tip" | "foam" | "horn" | "lance" | "wand" }
const SHAPES: Record<ExtinguisherType, Shape> = {
  A: { r: 0.145, h: 0.52, gauge: true, nozzle: "tip" },
  B: { r: 0.155, h: 0.45, gauge: true, nozzle: "foam" },
  ABC: { r: 0.14, h: 0.4, gauge: true, nozzle: "tip" },
  BC: { r: 0.115, h: 0.5, gauge: false, nozzle: "horn" },
  D: { r: 0.17, h: 0.48, gauge: true, nozzle: "lance" },
  K: { r: 0.165, h: 0.42, gauge: true, nozzle: "wand" },
  X: { r: 0.155, h: 0.44, gauge: true, nozzle: "tip" },
};
const RUBBER = "#26262a";
const STEEL = "#8f979c";

export function buildExtinguisher(b: Builder, parent: THREE.Object3D, type: ExtinguisherType) {
  const g = new THREE.Group();
  // La manguera y el manómetro quedan a la vista de la cámara.
  g.rotation.y = Math.PI / 4;
  parent.add(g);
  const { r, h, gauge, nozzle } = SHAPES[type];
  const { body, band } = EXTINGUISHER_VISUALS[type];
  const top = 0.05 + h;
  b.taper(g, 0, 0.03, 0, r * 1.06, r * 0.98, 0.06, RUBBER, 20);
  b.taper(g, 0, 0.05 + h / 2, 0, r, r, h, body, 22);
  b.sphere(g, 0, top, 0, r, body, 0.55);
  b.taper(g, 0, 0.05 + h * 0.62, 0, r + 0.006, r + 0.006, h * 0.3, band, 22);
  // Etiqueta con el pictograma de su clase, bajo la banda.
  b.box(g, 0, 0.05 + h * 0.27, r, r * 0.95, h * 0.24, 0.012, "#fbf7ec", false);
  EXTINGUISHER_COVERS[type].slice(0, 3).forEach((fire, i, all) => {
    b.box(g, (i - (all.length - 1) / 2) * r * 0.3, 0.05 + h * 0.27, r + 0.008, r * 0.22, r * 0.24, 0.008, FIRE_VISUALS[fire].background, false);
  });
  // Cuello, palanca doble y pasador con su anilla.
  const neck = top + r * 0.5;
  b.taper(g, 0, neck, 0, 0.048, 0.038, 0.08, STEEL, 12);
  b.box(g, -0.05, neck + 0.045, 0, 0.17, 0.02, 0.034, RUBBER, false);
  b.box(g, -0.055, neck + 0.095, 0, 0.17, 0.02, 0.034, type === "X" ? "#a86b12" : RUBBER, false).rotation.z = -0.22;
  b.hoop(g, 0.045, neck + 0.075, 0.03, 0.024, 0.006, "#e8c24a");
  if (gauge) {
    const dial = b.cylinder(g, 0.01, neck + 0.01, 0.05, 0.032, 0.02, "#f7f4ea", false);
    dial.rotation.x = Math.PI / 2;
    b.box(g, 0.01, neck + 0.016, 0.063, 0.01, 0.022, 0.006, "#2f9e5b", false);
  }
  // Manguera pegada al costado y su boquilla.
  const side = r + 0.035;
  const hose = nozzle === "lance" ? 0.2 : h * 0.62;
  b.box(g, side * 0.5, neck + 0.01, 0, side, 0.026, 0.026, RUBBER, false);
  b.taper(g, side, neck + 0.01 - hose / 2, 0, 0.017, 0.017, hose, RUBBER, 8);
  const end = neck + 0.01 - hose;
  if (nozzle === "horn") b.taper(g, side + 0.02, end - 0.1, 0, 0.078, 0.026, 0.24, "#1b1b1d", 16);
  else if (nozzle === "foam") b.taper(g, side, end - 0.06, 0, 0.04, 0.022, 0.13, "#3a3a3e", 12);
  else if (nozzle === "lance") {
    b.taper(g, side + 0.01, end - 0.16, 0, 0.015, 0.015, 0.32, STEEL, 8);
    b.taper(g, side + 0.01, Math.max(0.05, end - 0.34), 0, 0.055, 0.02, 0.07, "#3b3832", 12);
  } else if (nozzle === "wand") {
    b.taper(g, side, end - 0.05, 0, 0.012, 0.012, 0.12, STEEL, 8);
    b.sphere(g, side, end - 0.12, 0, 0.028, STEEL);
  } else b.taper(g, side, end - 0.035, 0, 0.011, 0.019, 0.07, "#111114", 10);
  if (type === "X") {
    for (const [angle, y, size] of [[0.1, 0.12, 0.03], [0.7, 0.2, 0.022], [-0.5, 0.17, 0.026], [0.5, 0.44, 0.03], [-0.2, 0.46, 0.02]]) {
      b.sphere(g, Math.sin(angle) * r * 0.94, y, Math.cos(angle) * r * 0.94, size, "#c98a18");
    }
  }
  return g;
}

/** Pictograma de clase: triángulo, cuadrado, círculo, estrella y hexágono. */
export function classShape(ctx: CanvasRenderingContext2D, fire: FireType, x: number, y: number, r: number) {
  ctx.beginPath();
  if (fire === "B") ctx.rect(x - r * 0.86, y - r * 0.86, r * 1.72, r * 1.72);
  else if (fire === "C") ctx.arc(x, y, r, 0, Math.PI * 2);
  else {
    const points = fire === "A" ? 3 : fire === "D" ? 10 : 6;
    for (let i = 0; i < points; i++) {
      const a = -Math.PI / 2 + (i / points) * Math.PI * 2;
      const k = fire === "D" ? (i % 2 ? 0.62 : 1.14) : fire === "A" ? 1.18 : 1;
      ctx.lineTo(x + Math.cos(a) * r * k, y + Math.sin(a) * r * k + (fire === "A" ? r * 0.2 : 0));
    }
  }
  ctx.closePath();
  ctx.fillStyle = FIRE_VISUALS[fire].background;
  ctx.fill();
}

/** Cartel de pared: la letra del extintor y los pictogramas de lo que apaga. */
export function extinguisherSign(type: ExtinguisherType): THREE.CanvasTexture {
  const v = EXTINGUISHER_VISUALS[type];
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 192;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = v.body;
  ctx.fillRect(0, 0, 192, 192);
  ctx.fillStyle = "#fffaf0";
  ctx.fillRect(10, 10, 172, 172);
  ctx.fillStyle = "#2a2119";
  const label = type === "X" ? "X" : EXTINGUISHER_NAMES[type];
  ctx.font = `bold ${label.length > 2 ? 78 : 92}px 'Trebuchet MS', sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 96, 68);
  const covers = EXTINGUISHER_COVERS[type];
  const r = covers.length > 3 ? 14 : 21;
  covers.forEach((fire, i) => classShape(ctx, fire, 96 + (i - (covers.length - 1) / 2) * r * 2.4, 143, r));
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
