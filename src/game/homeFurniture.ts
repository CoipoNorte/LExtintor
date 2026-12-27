import type { Builder } from "./builder";
import type { FurnitureDef, FurnitureKind } from "./level";
import type * as THREE from "three";

type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const WOOD = "#9a6b42";
const DARK = "#6b4630";

function window(b: Builder, g: THREE.Object3D, style: number) {
  const flower = (x: number, y: number, z: number, i: number) => b.sphere(g, x, y, z, 0.065, ["#e0503f", "#f7c64f", "#f4a6b8"][i % 3]);
  if (style === 3) {
    const pane = b.taper(g, 0, 0.36, 0, 0.36, 0.36, 0.05, "#bfe6f2", 24); pane.rotation.x = Math.PI / 2;
    b.hoop(g, 0, 0.36, 0.03, 0.37, 0.055, WOOD);
    b.box(g, 0, 0.36, 0.05, 0.7, 0.04, 0.04, WOOD); b.box(g, 0, 0.36, 0.05, 0.04, 0.7, 0.04, WOOD);
    return;
  }
  b.soft(g, 0, 0.36, 0, 1.24, 0.78, 0.08, DARK, 0.03);
  b.box(g, 0, 0.36, 0.035, 1.08, 0.62, 0.04, "#bfe6f2");
  b.taper(g, 0.26, 0.5, 0.058, 0.1, 0.1, 0.012, "#fff3c4", 16).rotation.x = Math.PI / 2;
  b.box(g, 0, 0.11, 0.058, 1.08, 0.12, 0.01, "#8fbf7f");
  b.box(g, 0, 0.36, 0.065, 0.05, 0.62, 0.03, WOOD); b.box(g, 0, 0.36, 0.065, 1.08, 0.05, 0.03, WOOD);
  b.soft(g, 0, -0.05, 0.08, 1.34, 0.07, 0.22, WOOD, 0.02);
  if (style === 1 || style === 2) {
    const cloth = style === 1 ? "#d0523f" : "#5f9a5a";
    b.cylinder(g, 0, 0.78, 0.13, 0.025, 1.5, "#e0b15a").rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.taper(g, s * (0.6 - i * 0.09), 0.4, 0.13, 0.055, 0.05, 0.76, i % 2 ? cloth : style === 1 ? "#e36b55" : "#79b373", 8);
  } else if (style === 4) {
    b.soft(g, 0, 0.03, 0.18, 1.1, 0.14, 0.18, "#b5532f", 0.03);
    for (let i = 0; i < 6; i++) { b.sphere(g, -0.44 + i * 0.176, 0.13, 0.18, 0.07, "#6f9c4e"); flower(-0.44 + i * 0.176, 0.2, 0.2, i); }
  } else if (style === 5) {
    for (const s of [-1, 1]) { b.soft(g, s * 0.29, 0.36, 0.1, 0.55, 0.66, 0.05, "#5f7f94", 0.02); for (let i = 0; i < 4; i++) b.box(g, s * 0.29, 0.14 + i * 0.15, 0.135, 0.42, 0.06, 0.02, "#7b9bb0", false); }
  }
}

const homefit: Build = (b, g, f) => {
  if (f.variant >= 10) { window(b, g, f.variant - 10); return; }
  if (f.variant === 0) {
    // Escalera de subida: peldaños macizos y pasamanos.
    for (let i = 0; i < 6; i++) b.soft(g, 0, 0.1 + i * 0.1, f.d / 2 - 0.11 - i * 0.215, f.w - 0.1, 0.2 + i * 0.2, 0.22, i % 2 ? "#b98350" : "#c99a66", 0.02);
    for (const s of [-1, 1]) { b.cylinder(g, s * (f.w / 2 - 0.03), 0.45, f.d / 2 - 0.1, 0.04, 0.9, DARK); const rail = b.soft(g, s * (f.w / 2 - 0.03), 1.24, -0.02, 0.07, 0.07, 1.6, DARK, 0.02); rail.rotation.x = 0.72; }
  } else if (f.variant === 1) {
    // Trampilla abierta con la escala que baja.
    b.soft(g, 0, 0.03, 0, f.w, 0.06, f.d, DARK, 0.02); b.box(g, 0, 0.065, 0, f.w - 0.16, 0.01, f.d - 0.16, "#231a14", false);
    for (let i = 0; i < 4; i++) b.box(g, 0, 0.075, -0.33 + i * 0.22, f.w - 0.3, 0.015, 0.07, i < 2 ? "#6b4630" : "#b98350", false);
    const lid = b.soft(g, 0, 0.42, -f.d / 2 + 0.02, f.w, 0.84, 0.07, WOOD, 0.02); lid.rotation.x = -0.12;
    b.hoop(g, 0, 0.62, -f.d / 2 + 0.08, 0.07, 0.016, "#e0b15a");
  } else {
    // Caja de mudanza, con el oso asomado.
    b.soft(g, 0, 0.27, 0, f.w, 0.54, f.d, "#d0a066", 0.03); b.box(g, 0, 0.545, 0, f.w - 0.1, 0.01, f.d - 0.1, "#7a5638", false);
    for (const s of [-1, 1]) { const flap = b.box(g, 0, 0.6, s * (f.d / 2 + 0.07), f.w, 0.02, 0.26, "#dcb47e"); flap.rotation.x = s * 0.7; }
    b.box(g, 0, 0.3, f.d / 2 + 0.005, 0.14, 0.5, 0.01, "#f0dcb4", false);
    b.sphere(g, 0.12, 0.62, 0, 0.15, "#a8713f"); for (const s of [-1, 1]) b.sphere(g, 0.12 + s * 0.12, 0.74, 0, 0.05, "#a8713f"); b.sphere(g, 0.12, 0.59, 0.12, 0.06, "#ecd3ad"); for (const s of [-1, 1]) b.sphere(g, 0.12 + s * 0.05, 0.66, 0.13, 0.018, "#2a2119");
    b.taper(g, -0.22, 0.68, 0, 0.05, 0.05, 0.36, "#5f8a5a", 10).rotation.z = 0.3;
  }
};
const homerug: Build = (b, g, f) => {
  const tones = [["#c9574a", "#f0dcb4", "#5f8a9a", "#f7c64f"], ["#6f9c4e", "#dcead0", "#4f7a3a", "#f4a6b8"], ["#b8733d", "#f2dcc2", "#7a4b35", "#e0b15a"]][f.variant % 3];
  for (let i = 0; i < 4; i++) { const k = 1 - i * 0.24; b.soft(g, 0, 0.02 + i * 0.004, 0, f.w * k, 0.018, f.d * k, tones[i], 0.008).castShadow = false; }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.box(g, s * (f.w / 2 + 0.05), 0.02, (i / 8 - 0.5) * (f.d - 0.12), 0.1, 0.012, 0.04, tones[1], false);
};
export const HOME_FURNITURE: Partial<Record<FurnitureKind, Build>> = { homefit, homerug };
