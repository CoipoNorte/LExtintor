import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";

/** Muebles del Centro de datos: metal oscuro, lucecitas y mucho cable. */
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const Q = Math.PI / 2;
const NIGHT = "#262c3a";
const STEEL = "#aab4c0";
const ICE = "#8fe0ff";
const YELLOW = "#f0c419";
const RED = "#d0342f";
/** Un color por fila: el mismo en los racks y en su interruptor. */
export const ROW_COLORS = ["#f2a03d", "#4fb8a8", "#b07fe0", "#e86a7a"] as const;

export const SERVER_FURNITURE: Partial<Record<FurnitureKind, Build>> = {
  serverbank: (b, g, f) => {
    const n = 4;
    const w = f.w / n;
    b.box(g, 0, 0.05, 0, f.w, 0.1, f.d, "#171b25");
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * w;
      b.soft(g, x, f.h / 2 + 0.05, 0, w * 0.95, f.h - 0.1, f.d * 0.94, i % 2 ? NIGHT : "#2f3646", 0.03);
      for (const s of [-1, 1]) for (let k = 0; k < 5; k++) {
        const y = 0.32 + k * (f.h - 0.5) / 4.6;
        b.box(g, x, y, s * f.d * 0.475, w * 0.76, 0.16, 0.02, "#11151d", false);
        for (let j = 0; j < 3; j++) b.box(g, x - w * 0.26 + j * 0.09, y, s * f.d * 0.49, 0.045, 0.045, 0.02, (i * 3 + k * 5 + j) % 7 === 0 ? "#ffb84d" : (i + k + j) % 3 ? "#5ff0a0" : ICE, false);
      }
    }
    b.box(g, 0, f.h + 0.03, 0, f.w * 0.98, 0.07, f.d * 0.5, ROW_COLORS[f.variant % 4]);
    b.tube(g, [[-f.w * 0.42, f.h + 0.1, 0], [-f.w * 0.1, f.h + 0.17, 0.1], [f.w * 0.2, f.h + 0.1, -0.06], [f.w * 0.44, f.h + 0.13, 0.05]], 0.035, "#4f8fc0");
  },
  breaker: (b, g, f) => {
    const color = ROW_COLORS[f.variant % 4];
    b.cylinder(g, 0, 0.4, 0, 0.06, 0.8, STEEL); b.cylinder(g, 0, 0.03, 0, 0.2, 0.06, NIGHT);
    b.soft(g, 0, 1.12, 0, 0.5, 0.68, 0.24, color, 0.05);
    b.soft(g, 0, 1.1, 0.12, 0.34, 0.44, 0.05, "#fff6e4", 0.03);
    b.box(g, 0, 1.16, 0.18, 0.09, 0.24, 0.1, RED); b.box(g, 0, 1.4, 0.13, 0.2, 0.06, 0.02, NIGHT, false);
    b.sphere(g, 0, 1.53, 0, 0.08, color);
  },
  ups: (b, g, f) => {
    b.soft(g, 0, f.h / 2, 0, f.w, f.h, f.d, "#d3dae2", 0.06);
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * f.w * 0.31;
      b.soft(g, x, f.h * 0.46, f.d * 0.49, f.w * 0.27, f.h * 0.7, 0.04, "#aeb9c6", 0.02);
      b.box(g, x, f.h * 0.66, f.d * 0.53, f.w * 0.16, 0.14, 0.02, "#22313a", false); b.box(g, x - f.w * 0.03, f.h * 0.66, f.d * 0.545, f.w * 0.08, 0.07, 0.02, "#5ff0a0", false);
    }
    b.box(g, 0, f.h * 0.28, f.d * 0.53, 0.24, 0.24, 0.02, YELLOW).rotation.z = Math.PI / 4;
  },
  chiller: (b, g, f) => {
    b.soft(g, 0, f.h / 2, 0, f.w, f.h, f.d, "#e4ebf0", 0.07);
    for (const s of [-1, 1]) {
      const x = s * f.w * 0.24;
      b.hoop(g, x, f.h * 0.58, f.d * 0.5, f.w * 0.17, 0.04, "#4f8fc0");
      for (let k = 0; k < 3; k++) b.box(g, x, f.h * 0.58, f.d * 0.5, f.w * 0.3, 0.07, 0.02, STEEL).rotation.z = k * 1.047;
      b.sphere(g, x, f.h * 0.58, f.d * 0.51, 0.06, NIGHT);
    }
    for (let k = 0; k < 3; k++) b.box(g, 0, 0.16 + k * 0.1, f.d * 0.5, f.w * 0.8, 0.035, 0.03, "#9fb3c2", false);
    b.cylinder(g, f.w * 0.4, f.h + 0.22, 0, 0.09, 0.46, "#7fc4e0"); b.cylinder(g, f.w * 0.24, f.h + 0.22, 0, 0.09, 0.46, RED);
  },
  genset: (b, g, f) => {
    b.box(g, 0, 0.1, 0, f.w, 0.2, f.d, NIGHT);
    b.soft(g, -f.w * 0.08, 0.75, 0, f.w * 0.74, 1.1, f.d * 0.86, YELLOW, 0.08);
    for (let k = 0; k < 6; k++) b.box(g, -f.w * 0.3 + k * 0.15, 0.78, f.d * 0.435, 0.06, 0.7, 0.02, "#7a5f14", false);
    b.soft(g, f.w * 0.4, 0.62, 0, f.w * 0.17, 0.84, f.d * 0.7, "#3b4454", 0.05); b.box(g, f.w * 0.4, 0.8, f.d * 0.36, f.w * 0.11, 0.2, 0.02, "#5ff0a0", false);
    b.cylinder(g, -f.w * 0.3, 1.55, 0, 0.1, 0.6, STEEL); b.cylinder(g, -f.w * 0.3, 1.88, 0, 0.14, 0.08, NIGHT);
  },
  controldesk: (b, g, f) => {
    b.soft(g, 0, 0.74, 0, f.w, 0.08, f.d, "#dfe5ea", 0.03);
    for (const s of [-1, 1]) b.box(g, s * f.w * 0.42, 0.36, 0, 0.1, 0.72, f.d * 0.8, "#4b566a");
    const shows = [ICE, "#5ff0a0", "#ffb84d"];
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * f.w * 0.3;
      b.cylinder(g, x, 0.86, -f.d * 0.18, 0.03, 0.2, NIGHT); b.soft(g, x, 1.14, -f.d * 0.2, f.w * 0.27, 0.42, 0.05, NIGHT, 0.03);
      for (let k = 0; k < 3; k++) b.box(g, x - 0.05 * k, 1.24 - k * 0.1, -f.d * 0.2 + 0.035, f.w * (0.18 - k * 0.04), 0.04, 0.01, shows[(i + f.variant) % 3], false);
    }
    b.soft(g, 0, 0.8, f.d * 0.2, f.w * 0.3, 0.04, 0.18, "#4b566a", 0.02); b.cylinder(g, f.w * 0.34, 0.84, f.d * 0.16, 0.06, 0.12, RED);
  },
  screenwall: (b, g, f) => {
    b.soft(g, 0, 1.2, 0, f.w, 1.5, f.d * 0.5, NIGHT, 0.05);
    for (const s of [-1, 1]) b.box(g, s * f.w * 0.36, 0.22, 0, 0.12, 0.44, f.d * 0.7, "#4b566a");
    for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) b.box(g, (i - 1) * f.w * 0.31, 0.88 + k * 0.62, f.d * 0.27, f.w * 0.28, 0.52, 0.02, (i + k) % 3 === 0 ? "#2f6f9a" : (i + k) % 3 === 1 ? "#24576f" : "#3a4f86", false);
    b.box(g, -f.w * 0.31, 1.5, f.d * 0.29, 0.3, 0.05, 0.02, ICE, false);
    // Nube con sonrisa: el logo de la casa.
    for (const [x, y, r] of [[-0.14, 0.9, 0.11], [0, 0.96, 0.15], [0.15, 0.9, 0.11]]) { const puff = b.sphere(g, x, y, f.d * 0.3, r, "#11151d"); puff.scale.z = 0.05; }
    b.hoop(g, 0, 0.93, f.d * 0.33, 0.07, 0.012, "#f4f0e6", Math.PI).rotation.z = Math.PI;
  },
  archive: (b, g, f) => {
    b.soft(g, 0, f.h / 2, 0, f.w, f.h, f.d, "#5b4038", 0.05);
    for (let k = 0; k < 4; k++) { const open = k === 2 ? 0.12 : 0; const y = f.h * (0.14 + k * 0.24); b.soft(g, 0, y, f.d * 0.48 + open, f.w * 0.88, f.h * 0.2, 0.08 + open, "#7a574b", 0.02); b.box(g, 0, y, f.d * 0.54 + open * 1.6, f.w * 0.3, 0.05, 0.04, "#d8b25a"); if (open) for (let i = 0; i < 3; i++) b.box(g, -0.14 + i * 0.14, y + 0.12, f.d * 0.5 + 0.03, 0.12, 0.16, 0.06, ["#fff6e4", "#f3d58a", "#e8b0a0"][i]); }
    b.soft(g, 0, f.h + 0.1, 0, f.w * 0.5, 0.2, f.d * 0.5, NIGHT, 0.04); b.sphere(g, 0, f.h + 0.26, 0, 0.09, "#d8b25a");
  },
  maquette: (b, g, f) => {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.box(g, sx * f.w * 0.42, 0.34, sz * f.d * 0.4, 0.1, 0.68, 0.1, "#5b4038");
    b.soft(g, 0, 0.72, 0, f.w, 0.12, f.d, "#7a574b", 0.03); b.box(g, 0, 0.79, 0, f.w * 0.92, 0.03, f.d * 0.9, "#a8a294", false); b.box(g, f.w * 0.06, 0.81, 0, 0.2, 0.02, f.d * 0.9, "#c98a4a", false);
    for (let i = 0; i < 10; i++) { const x = (i % 5 - 2) * f.w * 0.18 + (i % 5 > 2 ? 0.08 : 0), z = (i > 4 ? 0.22 : -0.24) * f.d; const tall = 0.14 + (i % 3) * 0.05; b.box(g, x, 0.8 + tall / 2, z, 0.26, tall, 0.34, i % 2 ? "#8b93a0" : "#6f7785"); b.box(g, x, 0.81 + tall, z, 0.1, 0.03, 0.1, RED, false); }
    b.cylinder(g, f.w * 0.42, 0.87, f.d * 0.4, 0.02, 0.12, "#7a5638"); b.sphere(g, f.w * 0.42, 0.99, f.d * 0.4, 0.09, "#5f9a4c");
    b.box(g, -f.w * 0.3, 0.68, f.d * 0.52, 0.6, 0.14, 0.02, "#d8b25a");
  },
  accessgate: (b, g, f) => {
    for (const s of [-1, 1]) { b.soft(g, s * f.w * 0.36, 0.5, 0, f.w * 0.24, 1, f.d, "#dfe5ea", 0.06); b.box(g, s * f.w * 0.36, 1.02, 0, f.w * 0.2, 0.04, f.d * 0.8, s > 0 ? "#5ff0a0" : ICE, false); }
    b.cylinder(g, 0, 0.72, 0, 0.035, f.w * 0.5, STEEL).rotation.z = Q;
  },
};
