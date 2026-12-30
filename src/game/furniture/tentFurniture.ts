import { buildGrandTerrarium } from "./cozyFurniture";
import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef } from "../world/levelTypes";
import { TENT_THEMES } from "../world/tentLevel";

const BLANKETS = ["#dd8450", "#7b5ea0", "#3f6d8c", "#f7f2e4", "#c9483a", "#5f8a5a", "#e9a3b2", "#ffd26b", "#51679e"];

/** Catre con saco y almohada. */
export function buildCot(b: Builder, g: THREE.Group, f: FurnitureDef) {
  const { w, d, h } = f;
  const color = BLANKETS[f.variant % 9];
  for (const x of [-1, 1]) for (const z of [-1, 0, 1]) b.cylinder(g, x * (w / 2 - 0.07), h * 0.32, z * (d / 2 - 0.12), 0.03, h * 0.64, "#8a6242");
  for (const x of [-1, 1]) b.cylinder(g, x * (w / 2 - 0.05), h * 0.66, 0, 0.035, d, "#a87a4b").rotation.x = Math.PI / 2;
  b.soft(g, 0, h * 0.72, 0, w - 0.1, 0.09, d - 0.08, "#e9d8b0", 0.03);
  b.soft(g, 0, h * 0.95, 0.2, w - 0.08, 0.17, d * 0.72, color, 0.07);
  b.soft(g, 0, h * 1.04, -d * 0.16, w - 0.1, 0.09, 0.26, "#fff6e4", 0.04);
  b.soft(g, 0, h * 1.02, -d / 2 + 0.28, w * 0.66, 0.16, 0.34, "#fffaf0", 0.07);
  if (f.variant === 3) for (const [x, z] of [[0.28, 0.08], [0.08, 0.28]]) b.box(g, 0, h * 1.16, 0.45, x, 0.02, z, "#d0493c", false);
}

/** Mesita con farol encendido y lo que se deja a mano al dormir. */
export function buildNightstand(b: Builder, g: THREE.Group, f: FurnitureDef) {
  const { w, d, h } = f;
  b.soft(g, 0, h * 0.5, 0, w, h * 0.9, d, "#a87a4b", 0.04);
  b.soft(g, 0, h * 0.98, 0, w + 0.06, 0.06, d + 0.06, "#8a5a38", 0.02);
  b.soft(g, 0, h * 0.58, d / 2 + 0.006, w * 0.74, h * 0.3, 0.025, "#c99a5e", 0.01);
  b.sphere(g, 0, h * 0.58, d / 2 + 0.03, 0.022, "#f0c668");
  b.taper(g, -0.12, h + 0.06, 0, 0.09, 0.1, 0.05, "#3d4247");
  b.taper(g, -0.12, h + 0.18, 0, 0.07, 0.07, 0.2, "#ffe08a");
  b.taper(g, -0.12, h + 0.32, 0, 0.02, 0.1, 0.08, "#3d4247");
  b.soft(g, 0.16, h + 0.05, 0.04, 0.2, 0.05, 0.27, ["#5f8a82", "#7b5ea0", "#3f6d8c", "#d0493c", "#e0a63f", "#5f8a5a", "#e9a3b2", "#e2806a", "#f0dc8a"][f.variant % 9], 0.012).rotation.y = 0.3;
}

/** Atrapasueños: aro, red, cuentas y plumas. */
export function buildDream(b: Builder, g: THREE.Group, f: FurnitureDef) {
  const y = f.elevation ?? 1;
  const tint = ["#e2806a", "#7b5ea0", "#5f93b0", "#d0493c", "#e0a63f", "#5f9a72", "#e9a3b2", "#ffd26b", "#f0dc8a"][f.variant % 9];
  b.hoop(g, 0, y, 0, 0.2, 0.022, "#8a5a38");
  for (let i = 0; i < 6; i++) b.box(g, 0, y, 0, 0.38, 0.007, 0.007, "#fff6e4", false).rotation.z = (i * Math.PI) / 6;
  b.hoop(g, 0, y, 0.005, 0.08, 0.007, "#fff6e4");
  b.sphere(g, 0.03, y + 0.02, 0.012, 0.024, tint);
  for (const [x, long] of [[-0.12, 0.24], [0, 0.32], [0.12, 0.24]]) {
    b.cylinder(g, x, y - 0.18 - long / 2, 0, 0.006, long * 0.7, "#fff6e4");
    b.sphere(g, x, y - 0.2 - long * 0.3, 0, 0.02, tint);
    b.taper(g, x, y - 0.24 - long * 0.8, 0, 0.032, 0.004, 0.18, x ? "#fffaf0" : tint, 6).scale.z = 0.25;
  }
}

/** Lo que solo hay en esa carpa. */
export function buildGear(b: Builder, g: THREE.Group, f: FurnitureDef) {
  const { w, d } = f;
  const theme = TENT_THEMES[f.variant];
  const wood = "#a87a4b";
  const dark = "#7a5638";
  const rack = (h = 1.15) => {
    for (const s of [-1, 1]) b.soft(g, s * (w / 2 - 0.06), h / 2, 0, 0.09, h, 0.3, dark, 0.02);
    for (const y of [0.35, h - 0.12]) b.soft(g, 0, y, 0, w - 0.1, 0.07, 0.09, wood, 0.02);
  };
  if (theme === "arco") {
    rack();
    for (let i = 0; i < 3; i++) {
      const x = -0.75 + i * 0.36;
      const bow = b.hoop(g, x, 0.72, 0.16, 0.42, 0.024, ["#b4562f", "#5f8a5a", "#e0a63f"][i]);
      bow.scale.x = 0.34;
      b.cylinder(g, x + 0.02, 0.72, 0.16, 0.006, 0.82, "#fff6e4");
    }
    b.taper(g, 0.42, 0.34, 0.16, 0.12, 0.1, 0.62, "#7b5ea0", 10);
    for (let i = 0; i < 5; i++) {
      b.cylinder(g, 0.36 + i * 0.035, 0.76, 0.13 + (i % 2) * 0.05, 0.009, 0.34, "#e6d2a8");
      b.soft(g, 0.36 + i * 0.035, 0.92, 0.13 + (i % 2) * 0.05, 0.05, 0.1, 0.012, i % 2 ? "#d9483b" : "#5f93b0", 0.004);
    }
    [[0.3, "#fff6e4"], [0.22, "#7b5ea0"], [0.14, "#fff6e4"], [0.07, "#f0c668"]].forEach(([r, c], i) => { b.cylinder(g, 0.88, 0.95, 0.1 + i * 0.012, r as number, 0.03, c as string).rotation.x = Math.PI / 2; });
  } else if (theme === "pesca") {
    rack();
    for (let i = 0; i < 4; i++) {
      const rod = b.taper(g, -0.8 + i * 0.26, 0.82, 0.14, 0.022, 0.008, 1.55, ["#c9573a", "#3f6d8c", "#e0a63f", "#5f8a5a"][i], 7);
      rod.rotation.z = -0.07;
      b.sphere(g, -0.8 + i * 0.26, 0.34, 0.2, 0.05, "#3d4247", 0.8);
    }
    b.soft(g, 0.62, 0.95, 0.1, 0.78, 0.4, 0.05, wood, 0.03);
    b.sphere(g, 0.6, 0.95, 0.15, 0.17, "#7fb0c4", 0.55).scale.z = 0.35;
    b.taper(g, 0.85, 0.95, 0.15, 0.1, 0.01, 0.16, "#5f93b0", 4).rotation.z = Math.PI / 2;
    b.taper(g, 0.55, 0.16, 0.12, 0.17, 0.14, 0.3, "#8f9aa0", 14);
    b.hoop(g, 0.98, 0.42, 0.14, 0.19, 0.016, dark);
    b.taper(g, 0.98, 0.3, 0.14, 0.02, 0.18, 0.24, "#e6e2cf", 9);
  } else if (theme === "auxilios") {
    b.soft(g, -0.5, 0.6, 0, 1.1, 1.2, d * 0.8, "#fffaf0", 0.05);
    for (const s of [-1, 1]) b.soft(g, -0.5 + s * 0.27, 0.6, d * 0.4, 0.5, 1.05, 0.03, "#e9f0ea", 0.015);
    for (const [x, y] of [[0.32, 0.11], [0.11, 0.32]]) b.box(g, -0.5, 0.78, d * 0.4 + 0.03, x, y, 0.02, "#d0493c", false);
    b.cylinder(g, 0.45, 0.75, 0.08, 0.018, 1.4, "#aeb8bb");
    b.taper(g, 0.45, 0.05, 0.08, 0.2, 0.2, 0.05, "#8f9aa0", 12);
    b.soft(g, 0.45, 1.22, 0.14, 0.17, 0.27, 0.06, "#cfe9f2", 0.03);
    b.soft(g, 0.92, 0.3, 0.02, 0.44, 0.6, 0.4, "#9fc2b5", 0.04);
    for (let i = 0; i < 3; i++) b.taper(g, 0.8 + i * 0.13, 0.68, 0.02, 0.045, 0.045, 0.15, ["#e0a63f", "#5f93b0", "#d9694f"][i], 10);
  } else if (theme === "bomberos") {
    rack(1.2);
    for (let i = 0; i < 3; i++) {
      b.sphere(g, -0.78 + i * 0.4, 1.02, 0.14, 0.16, i === 1 ? "#d0342f" : "#f4b63b", 0.75);
      b.taper(g, -0.78 + i * 0.4, 0.93, 0.15, 0.21, 0.19, 0.03, i === 1 ? "#a82822" : "#d9982a", 16);
      b.soft(g, -0.78 + i * 0.4, 0.55, 0.13, 0.3, 0.5, 0.09, "#24425a", 0.04);
      b.box(g, -0.78 + i * 0.4, 0.48, 0.18, 0.29, 0.06, 0.01, "#f5d25a", false);
    }
    for (const r of [0.25, 0.17, 0.09]) b.hoop(g, 0.62, 0.78, 0.14, r, 0.05, "#e6d2a8");
    b.taper(g, 0.98, 0.3, 0.12, 0.11, 0.11, 0.5, "#c1272d", 14);
    b.sphere(g, 0.98, 0.55, 0.12, 0.11, "#c1272d", 0.7);
    b.cylinder(g, 0.98, 0.66, 0.12, 0.03, 0.09, "#3d4247");
    b.box(g, 0.98, 0.34, 0.235, 0.13, 0.13, 0.01, "#fffaf0", false);
  } else if (theme === "musica") {
    // Tarima con tambor, guitarra, acordeón y un micrófono que nadie necesita.
    b.soft(g, 0, 0.07, 0, w, 0.14, d + 0.3, "#8a5a38", 0.03);
    for (let i = 0; i < 6; i++) b.box(g, -w / 2 + 0.24 + i * (w - 0.48) / 5, 0.145, 0, 0.02, 0.008, d + 0.26, dark, false);
    b.taper(g, -0.85, 0.42, 0, 0.3, 0.3, 0.5, "#d0493c", 18); b.taper(g, -0.85, 0.68, 0, 0.31, 0.31, 0.05, "#fff3da", 18);
    for (let i = 0; i < 8; i++) b.box(g, -0.85 + Math.cos(i * 0.785) * 0.3, 0.42, Math.sin(i * 0.785) * 0.3, 0.02, 0.44, 0.02, "#ffd26b", false).rotation.z = 0.3;
    for (const s of [-1, 1]) b.cylinder(g, -0.85 + s * 0.1, 0.74, 0.02, 0.014, 0.42, "#e6d2a8").rotation.z = Math.PI / 2 + s * 0.35;
    b.sphere(g, 0.05, 0.42, 0.05, 0.2, "#d98a3a", 1.1).scale.z = 0.12; b.sphere(g, 0.05, 0.7, 0.05, 0.15, "#d98a3a", 1).scale.z = 0.12;
    b.soft(g, 0.05, 1.05, 0.05, 0.06, 0.62, 0.04, dark, 0.01); b.soft(g, 0.05, 1.4, 0.05, 0.11, 0.14, 0.04, "#5a3a28", 0.02);
    b.cylinder(g, 0.05, 0.5, 0.12, 0.055, 0.01, "#3f2a1a").rotation.x = Math.PI / 2;
    b.soft(g, 0.7, 0.42, 0, 0.2, 0.42, 0.32, "#5f8a82", 0.04); b.soft(g, 1.08, 0.42, 0, 0.2, 0.42, 0.32, "#5f8a82", 0.04);
    for (let i = 0; i < 5; i++) b.soft(g, 0.8 + i * 0.045, 0.42, 0, 0.03, 0.38, 0.29, i % 2 ? "#fff3da" : "#e2806a", 0.01);
    for (let i = 0; i < 5; i++) b.box(g, 1.19, 0.3 + i * 0.06, 0.06, 0.012, 0.045, 0.14, "#fffaf0", false);
    b.cylinder(g, 0.42, 0.75, 0.24, 0.014, 1.25, "#5d6468"); b.sphere(g, 0.42, 1.42, 0.27, 0.06, "#3d4247", 1.2);
  } else if (theme === "estrellas") {
    // Telescopio de latón sobre trípode y una alfombra con constelaciones.
    for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; const leg = b.cylinder(g, Math.cos(a) * 0.22, 0.42, Math.sin(a) * 0.22, 0.028, 0.92, dark); leg.rotation.set(Math.sin(a) * 0.42, 0, -Math.cos(a) * 0.42); }
    b.sphere(g, 0, 0.88, 0, 0.09, "#c99a3e");
    const tube = new THREE.Group(); tube.position.set(0, 0.98, 0); tube.rotation.set(-0.75, 0.5, 0, "YXZ"); g.add(tube);
    const part = (z: number, r: number, long: number, c: string) => { b.taper(tube, 0, 0, z, r, r, long, c, 18).rotation.x = Math.PI / 2; };
    part(0, 0.13, 0.95, "#3c5490"); part(0.5, 0.155, 0.12, "#e0b04a"); part(-0.42, 0.145, 0.08, "#e0b04a"); part(-0.6, 0.06, 0.3, "#e0b04a"); part(-0.77, 0.075, 0.05, "#3d4247");
    part(0.565, 0.13, 0.012, "#cfe9f5"); b.cylinder(tube, 0.13, 0.12, -0.1, 0.03, 0.4, "#e0b04a").rotation.x = Math.PI / 2;
    for (let i = 0; i < 9; i++) { const a = i * 2.4; const r = 0.28 + (i % 4) * 0.13; b.taper(g, Math.cos(a) * r, 0.045, Math.sin(a) * r, 0.045, 0.045, 0.01, "#f0dc8a", 5); }
  } else if (theme === "natura") {
    b.soft(g, -0.45, 0.42, 0, 1.25, 0.84, d * 0.75, wood, 0.03);
    b.soft(g, -0.45, 0.88, 0, 1.33, 0.06, d * 0.8, dark, 0.02);
    b.box(g, -0.72, 1.08, 0, 0.56, 0.34, 0.34, "#cfe6e4", false);
    b.box(g, -0.72, 0.95, 0, 0.52, 0.08, 0.3, "#8a6242", false);
    for (const [x, r] of [[-0.88, 0.07], [-0.66, 0.1], [-0.55, 0.06]]) b.sphere(g, x, 1.04, 0, r, "#6f9c4e");
    for (let i = 0; i < 3; i++) b.taper(g, -0.2 + i * 0.13, 1.0, 0.05, 0.05, 0.05, 0.17, ["#e7c98a", "#c5dcae", "#e2b8c4"][i], 10);
    b.soft(g, 0.72, 0.75, 0, 0.82, 0.62, 0.05, "#f6ecd2", 0.02);
    for (let i = 0; i < 6; i++) b.sphere(g, 0.45 + (i % 3) * 0.27, 0.9 - Math.floor(i / 3) * 0.27, 0.035, 0.07, ["#6f9c4e", "#d9a14f", "#a8513a"][i % 3], 1.3).scale.z = 0.12;
    for (const s of [-1, 1]) b.cylinder(g, 0.72 + s * 0.3, 0.24, 0, 0.022, 0.48, dark);
  } else {
    b.soft(g, -0.7, 0.4, 0, 0.62, 0.78, 0.42, "#5f8a82", 0.12);
    b.soft(g, -0.7, 0.86, 0, 0.66, 0.2, 0.3, "#e0a63f", 0.09);
    b.soft(g, -0.7, 0.32, 0.24, 0.4, 0.34, 0.1, "#4a7068", 0.04);
    b.soft(g, 0.55, 0.95, 0, 1.1, 0.68, 0.05, "#f3dfb0", 0.02);
    b.box(g, 0.45, 0.93, 0.03, 0.7, 0.05, 0.01, "#5fa0bd", false).rotation.z = 0.35;
    for (const [x, y, c] of [[0.25, 1.08, "#d9483b"], [0.72, 0.85, "#5f8a5a"], [0.9, 1.12, "#d9483b"]] as const) b.sphere(g, x, y, 0.035, 0.03, c);
    for (const s of [-1, 1]) b.cylinder(g, 0.55 + s * 0.42, 0.32, 0, 0.022, 0.64, dark);
    b.sphere(g, 0.05, 0.3, 0.12, 0.2, "#c9853a", 1.1).scale.z = 0.35;
    b.sphere(g, 0.05, 0.56, 0.12, 0.15, "#c9853a", 1).scale.z = 0.35;
    b.soft(g, 0.05, 0.94, 0.12, 0.06, 0.6, 0.04, dark, 0.01);
    b.cylinder(g, 0.05, 0.46, 0.2, 0.05, 0.01, "#3f2a1a").rotation.x = Math.PI / 2;
  }
}

/** Terrario de la casona: musgo, helechos y un caracol con mucha paciencia. */
export function buildTerrarium(b: Builder, g: THREE.Group, f: FurnitureDef) {
  const { w, d, h } = f;
  if (w > 1.5) { buildGrandTerrarium(b, g, f); return; }
  b.soft(g, 0, h * 0.27, 0, w, h * 0.54, d, "#8a5a38", 0.03);
  b.soft(g, 0, h * 0.6, 0, w * 0.92, 0.12, d * 0.86, "#6b4a33", 0.03);
  for (let i = 0; i < 5; i++) b.sphere(g, -w * 0.34 + i * w * 0.17, h * 0.67, (i % 2 ? 1 : -1) * d * 0.14, 0.1 + (i % 3) * 0.02, ["#6f9c4e", "#87b05a", "#557f45"][i % 3], 0.7);
  for (let i = 0; i < 4; i++) b.taper(g, -w * 0.25 + i * 0.17, h * 0.8, -d * 0.12, 0.03, 0.004, 0.24, "#4a7a50", 5).rotation.z = (i - 1.5) * 0.25;
  b.sphere(g, w * 0.26, h * 0.71, d * 0.2, 0.055, "#c98d5b");
  b.soft(g, w * 0.26 + 0.05, h * 0.675, d * 0.2, 0.13, 0.03, 0.04, "#ead8c4", 0.014);
  for (const x of [-1, 1]) for (const z of [-1, 1]) b.cylinder(g, x * w * 0.46, h * 0.8, z * d * 0.43, 0.013, h * 0.42, "#d9e6e0");
  for (const z of [-1, 1]) b.box(g, 0, h, z * d * 0.43, w * 0.94, 0.02, 0.02, "#d9e6e0", false);
  for (const x of [-1, 1]) b.box(g, x * w * 0.46, h, 0, 0.02, 0.02, d * 0.88, "#d9e6e0", false);
}
