import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";
import type * as THREE from "three";

type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const WOOD = "#9a6b42";
const DARK = "#6b4630";

export function drawWindow(b: Builder, g: THREE.Object3D, style: number) {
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
  if (f.variant >= 10) { drawWindow(b, g, f.variant - 10); return; }
  if (f.variant === 0) {
    // Escalera de subida: peldaños macizos y pasamanos.
    for (let i = 0; i < 6; i++) b.soft(g, 0, 0.1 + i * 0.1, f.d / 2 - 0.11 - i * 0.215, f.w - 0.1, 0.2 + i * 0.2, 0.22, i % 2 ? "#b98350" : "#c99a66", 0.02);
    for (const s of [-1, 1]) { b.cylinder(g, s * (f.w / 2 - 0.03), 0.45, f.d / 2 - 0.1, 0.04, 0.9, DARK); const rail = b.soft(g, s * (f.w / 2 - 0.03), 1.24, -0.02, 0.07, 0.07, 1.6, DARK, 0.02); rail.rotation.x = 0.72; }
  } else if (f.variant === 3) {
    // Escalera de casa entera: doce peldaños con huella clara, alfombra al centro, zanca y baranda con balaustres.
    const n = 12, run = (f.d - 0.1) / n, rise = f.h / n, back = -f.d / 2, slope = Math.atan2(f.h - rise, f.d - run), long = Math.hypot(f.h - rise, f.d - run);
    for (let i = 0; i < n; i++) {
      const z = f.d / 2 - 0.05 - run * (i + 0.5), y = rise * (i + 1);
      b.box(g, 0, y - rise / 2 - 0.02, z, f.w - 0.16, rise, run, "#f3e4cb"); b.soft(g, 0, y - 0.02, z + 0.02, f.w - 0.12, 0.05, run + 0.05, i % 2 ? "#b98350" : "#c08b57", 0.015);
      b.box(g, 0, y + 0.008, z + 0.02, 0.58, 0.012, run + 0.02, "#b8473c", false); for (const s of [-1, 1]) b.box(g, s * 0.25, y + 0.016, z + 0.02, 0.04, 0.006, run + 0.02, "#f0d9a0", false);
      if (i < n - 1) b.box(g, 0, y / 2 - rise / 2, z, f.w - 0.2, Math.max(0.02, y - rise), run, "#e6d2b0");
    }
    for (const s of [-1, 1]) {
      const x = s * (f.w / 2 - 0.05);
      b.soft(g, x, f.h / 2 - 0.02, 0, 0.09, 0.24, long, WOOD, 0.02).rotation.x = slope;
      for (let i = 0; i < n; i += 1) { const z = f.d / 2 - 0.05 - run * (i + 0.5), y = rise * (i + 1); b.cylinder(g, x, y + 0.34, z, 0.022, 0.72, i % 3 ? "#fff6e4" : "#f0dcb8"); }
      b.soft(g, x, f.h / 2 + 0.72 + rise / 2, 0, 0.1, 0.08, long, DARK, 0.03).rotation.x = slope;
      b.soft(g, x, 0.52, f.d / 2 - 0.05, 0.15, 1.04, 0.15, DARK, 0.03); b.sphere(g, x, 1.12, f.d / 2 - 0.05, 0.1, "#e0b15a");
      b.soft(g, x, f.h + 0.4, back + 0.08, 0.13, 0.9, 0.13, DARK, 0.03);
    }
  } else if (f.variant === 4) {
    // Hueco de la escalera visto desde arriba: peldaños que bajan a la sombra y baranda en tres lados.
    b.box(g, 0, 0.012, 0, f.w - 0.1, 0.012, f.d - 0.06, "#1d1512", false);
    for (let i = 0; i < 8; i++) { const c = ["#c99a66", "#b58656", "#9a7048", "#7f5b3b", "#654830", "#4c3626", "#36271d", "#261b16"][i]; b.box(g, 0, 0.03 - i * 0.0015, f.d / 2 - 0.2 - i * 0.3, f.w - 0.24, 0.012, 0.25, c, false); if (i < 5) b.box(g, 0, 0.038 - i * 0.0015, f.d / 2 - 0.2 - i * 0.3, 0.5, 0.008, 0.25, ["#b8473c", "#9c3c33", "#7f312a", "#5f2620", "#421c18"][i], false); }
    b.soft(g, 0, 0.05, -f.d / 2 + 0.04, f.w, 0.1, 0.1, WOOD, 0.02); for (const s of [-1, 1]) b.soft(g, s * (f.w / 2 - 0.04), 0.05, 0, 0.1, 0.1, f.d, WOOD, 0.02);
    const post = (x: number, z: number) => { b.soft(g, x, 0.5, z, 0.12, 1, 0.12, DARK, 0.03); b.sphere(g, x, 1.05, z, 0.08, "#e0b15a"); };
    for (const s of [-1, 1]) { const x = s * (f.w / 2 - 0.04); post(x, f.d / 2 - 0.08); post(x, -f.d / 2 + 0.06); b.soft(g, x, 0.9, 0, 0.08, 0.07, f.d - 0.2, DARK, 0.02); for (let i = 0; i < 9; i++) b.cylinder(g, x, 0.48, -f.d / 2 + 0.32 + i * (f.d - 0.6) / 8, 0.02, 0.8, "#fff6e4"); }
    b.soft(g, 0, 0.9, -f.d / 2 + 0.06, f.w - 0.1, 0.07, 0.08, DARK, 0.02); for (let i = 0; i < 4; i++) b.cylinder(g, (i - 1.5) * 0.26, 0.48, -f.d / 2 + 0.06, 0.02, 0.8, "#fff6e4");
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
  const tones = [["#c9574a", "#f0dcb4", "#5f8a9a", "#f7c64f"], ["#6f9c4e", "#dcead0", "#4f7a3a", "#f4a6b8"], ["#b8733d", "#f2dcc2", "#7a4b35", "#e0b15a"],
    ["#3f6f9a", "#f2c14e", "#4f86b5", "#fff6e4"], ["#7a4f36", "#f2e0c4", "#a87a54", "#4f3022"], ["#8fdbe6", "#ffffff", "#4fb0c0", "#d8f6fa"], ["#a8b86a", "#5f7a3a", "#c4d08a", "#e0e6b4"], ["#f7b6c8", "#fff6e4", "#8a5a42", "#bfe8d4"], ["#3a3d44", "#f7f4ea", "#d9483b", "#f7f4ea"]][f.variant % 9];
  for (let i = 0; i < 4; i++) { const k = 1 - i * 0.24; b.soft(g, 0, 0.02 + i * 0.004, 0, f.w * k, 0.018, f.d * k, tones[i], 0.008).castShadow = false; }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) b.box(g, s * (f.w / 2 + 0.05), 0.02, (i / 8 - 0.5) * (f.d - 0.12), 0.1, 0.012, 0.04, tones[1], false);
};
/** Papel mural sobre una pared de `long` metros mirando a +z. Relieve de milímetros y color liso. */
export function hangPaper(b: Builder, g: THREE.Object3D, motif: string, ink: string, long: number, high: number) {
  if (motif === "rayas") for (let x = -long / 2 + 0.3; x < long / 2 - 0.1; x += 0.6) b.box(g, x, high / 2, 0, 0.26, high - 0.04, 0.012, ink, false);
  else if (motif === "zocalo") { b.box(g, 0, high * 0.22, 0, long, high * 0.44, 0.02, ink, false); b.box(g, 0, high * 0.45, 0, long, 0.05, 0.04, "#fff8ea", false); }
  else for (let i = 0, x = -long / 2 + 0.35; x < long / 2 - 0.2; x += 0.7, i++) for (let y = 0.3 + (i % 2) * 0.24; y < high - 0.12; y += 0.48) {
    if (motif === "lunares") b.taper(g, x, y, 0, 0.075, 0.075, 0.012, ink, 14).rotation.x = Math.PI / 2;
    else if (motif === "ondas") for (const s of [-1, 1]) b.box(g, x + s * 0.1, y, 0, 0.24, 0.045, 0.012, ink, false).rotation.z = s * -0.5;
    else if (motif === "hojas") for (const s of [-1, 1]) { const leaf = b.taper(g, x + s * 0.07, y + 0.04, 0, 0.07, 0.07, 0.012, ink, 10); leaf.rotation.set(Math.PI / 2, s * 0.7, 0); leaf.scale.x = 0.5; }
  }
}
export const HOME_FURNITURE: Partial<Record<FurnitureKind, Build>> = { homefit, homerug };
