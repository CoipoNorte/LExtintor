import type * as THREE from "three";
import type { Builder } from "../render/builder";
import { drawWindow } from "../furniture/homeFurniture";
import { blocksPoint } from "../world/geometry";
import type { FurnitureDef, FurnitureKind, LevelDef } from "../world/levelTypes";
import { furnitureBounds, levelColliders } from "../world/levelShape";

/**
 * Lo que cuelga de las paredes del fondo: ventanas, cuadros, repisas, faroles y
 * planos de evacuación. Colores planos y piezas originales. No estorba el paso.
 */
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const [WOOD, DARK, CREAM, GOLD, GREEN, RED] = ["#a8744a", "#4a3a34", "#fff6e4", "#f2c14e", "#6f9c4e", "#d9573f"];
const JOY = ["#e8745a", "#f2b53a", "#6fae5c", "#4f9fc9", "#9b7fc9", "#e58fb0"];
const flat = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, color: string, seg = 20) => { const m = b.taper(g, x, y, z, r, r, 0.02, color, seg); m.rotation.x = Math.PI / 2; return m; };
const frame = (b: Builder, g: THREE.Object3D, w: number, h: number, edge: string, inside: string) => { b.soft(g, 0, 0.4, 0, w, h, 0.07, edge, 0.03); b.box(g, 0, 0.4, 0.034, w - 0.13, h - 0.13, 0.02, inside, false); };
const DRAW: Record<string, (b: Builder, g: THREE.Object3D, n: number) => void> = {
  window: (b, g, n) => drawWindow(b, g, n % 5),
  andes: (b, g, n) => {
    frame(b, g, 1.24, 0.76, WOOD, n % 2 ? "#f7c79a" : "#a9d8ea");
    flat(b, g, n % 2 ? 0.3 : -0.3, 0.56, 0.05, 0.09, "#fff0b0");
    for (const [x, s, c] of [[-0.3, 0.3, "#6f86a8"], [0.06, 0.42, "#8298b8"], [0.36, 0.26, "#6f86a8"]] as const) { const m = b.taper(g, x, 0.12 + s / 2, 0.052, s * 0.62, 0.02, s, c, 4); m.rotation.y = Math.PI / 4; m.scale.z = 0.04; const t = b.taper(g, x, 0.12 + s * 0.87, 0.058, s * 0.17, 0.01, s * 0.26, "#ffffff", 4); t.rotation.y = Math.PI / 4; t.scale.z = 0.08; }
    b.box(g, 0, 0.14, 0.06, 1.1, 0.12, 0.012, GREEN, false);
  },
  family: (b, g, n) => {
    for (const [i, [x, y, w, h]] of ([[-0.4, 0.5, 0.42, 0.42], [0.1, 0.42, 0.44, 0.58], [0.52, 0.56, 0.3, 0.32], [-0.36, 0.1, 0.32, 0.26]] as const).entries()) {
      b.soft(g, x, y, 0, w, h, 0.06, [GOLD, WOOD, CREAM, RED][(i + n) % 4], 0.02); b.box(g, x, y, 0.032, w - 0.09, h - 0.09, 0.012, ["#cfe7ef", "#f6dcc0", "#dff0cf", "#f4d3dc"][(i + n) % 4], false);
      const k = Math.min(w, h) * 0.24; flat(b, g, x, y - k * 0.3, 0.045, k, ["#c98f5c", "#8d9aa6", "#f0e2cc", "#7a5a48"][(i + n) % 4]);
      for (const s of [-1, 1]) flat(b, g, x + s * k * 0.55, y + k * 0.75, 0.043, k * 0.34, ["#c98f5c", "#8d9aa6", "#f0e2cc", "#7a5a48"][(i + n) % 4]);
      for (const s of [-1, 1]) flat(b, g, x + s * k * 0.36, y - k * 0.2, 0.057, k * 0.1, DARK, 8);
    }
  },
  clock: (b, g, n) => { flat(b, g, 0, 0.42, 0, 0.34, JOY[n % 6], 28).scale.y = 3; flat(b, g, 0, 0.42, 0.035, 0.28, CREAM, 28); for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; b.box(g, Math.sin(a) * 0.23, 0.42 + Math.cos(a) * 0.23, 0.05, 0.022, 0.05, 0.01, DARK, false).rotation.z = -a; } b.box(g, 0.05, 0.47, 0.055, 0.03, 0.17, 0.01, DARK, false).rotation.z = -0.8; b.box(g, -0.02, 0.52, 0.058, 0.022, 0.22, 0.01, RED, false).rotation.z = 0.2; },
  shelf: (b, g, n) => {
    for (const y of [0.08, 0.5]) { b.soft(g, 0, y, 0.13, 1.3, 0.06, 0.28, WOOD, 0.02); for (const s of [-1, 1]) b.box(g, s * 0.5, y - 0.07, 0.07, 0.05, 0.1, 0.14, DARK, false); }
    for (let i = 0; i < 7; i++) { const h = 0.2 + ((i * 5 + n) % 4) * 0.035; b.soft(g, -0.52 + i * 0.085, 0.11 + h / 2, 0.13, 0.07, h, 0.17, JOY[(i + n) % 6], 0.01); }
    b.taper(g, 0.36, 0.19, 0.14, 0.07, 0.1, 0.16, "#c9744a", 14); for (let i = 0; i < 5; i++) b.sphere(g, 0.36 + Math.cos(i * 1.3) * 0.09, 0.31 + (i % 2) * 0.05, 0.14 + Math.sin(i * 1.3) * 0.06, 0.07, i % 2 ? GREEN : "#8dbb62");
    b.taper(g, -0.4, 0.62, 0.14, 0.09, 0.06, 0.18, JOY[(n + 2) % 6], 16); b.sphere(g, -0.05, 0.62, 0.14, 0.09, GOLD); for (let i = 0; i < 3; i++) b.soft(g, 0.3, 0.55 + i * 0.05, 0.13, 0.36 - i * 0.05, 0.045, 0.2, JOY[(i + n + 3) % 6], 0.01);
  },
  sconce: (b, g, n) => { b.soft(g, 0, 0.34, 0.02, 0.18, 0.34, 0.06, GOLD, 0.03); b.cylinder(g, 0, 0.36, 0.14, 0.022, 0.22, GOLD).rotation.x = Math.PI / 2; b.taper(g, 0, 0.5, 0.24, 0.17, 0.1, 0.22, n % 2 ? "#ffe2a0" : "#ffd0a8", 18); b.sphere(g, 0, 0.42, 0.24, 0.075, "#fffbe0"); },
  vine: (b, g, n) => { b.soft(g, 0, 0.66, 0.12, 0.62, 0.16, 0.22, n % 2 ? "#c9744a" : "#4f8f8a", 0.05); for (let i = 0; i < 7; i++) { const x = -0.27 + i * 0.09, long = 2 + ((i * 7 + n) % 4); for (let k = 0; k < long; k++) b.sphere(g, x + Math.sin(k + i) * 0.03, 0.68 - k * 0.13, 0.2 + (k % 2) * 0.02, 0.062, (i + k) % 3 ? GREEN : "#93bf66"); } },
  escape: (b, g) => {
    // Plano de evacuación: dos cuartos, la ruta verde y el punto donde estás.
    frame(b, g, 1.1, 0.78, "#2f8f5a", "#ffffff"); b.box(g, 0, 0.7, 0.05, 0.96, 0.1, 0.01, "#2f8f5a", false);
    for (const [x, y, w, h] of [[0, 0.61, 0.86, 0.025], [0, 0.13, 0.86, 0.025], [-0.43, 0.37, 0.025, 0.5], [0.43, 0.42, 0.025, 0.36], [0.02, 0.46, 0.025, 0.28]] as const) b.box(g, x, y, 0.05, w, h, 0.01, DARK, false);
    b.box(g, -0.12, 0.24, 0.056, 0.4, 0.04, 0.01, "#38b26a", false); b.box(g, 0.24, 0.24, 0.056, 0.3, 0.04, 0.01, "#38b26a", false); for (const s of [-1, 1]) b.box(g, 0.4, 0.24 + s * 0.04, 0.056, 0.13, 0.035, 0.01, "#38b26a", false).rotation.z = -s * 0.7;
    flat(b, g, -0.3, 0.27, 0.06, 0.045, RED, 14);
  },
  mirror: (b, g, n) => { const m = flat(b, g, 0, 0.4, 0, 0.34, JOY[(n + 1) % 6], 28); m.scale.set(1, 3, 1.15); const s = flat(b, g, 0, 0.4, 0.034, 0.28, "#d5eef4", 28); s.scale.z = 1.15; b.box(g, -0.08, 0.46, 0.05, 0.05, 0.26, 0.008, "#ffffff", false).rotation.z = -0.6; b.box(g, 0.02, 0.44, 0.05, 0.025, 0.22, 0.008, "#ffffff", false).rotation.z = -0.6; },
  flags: (b, g, n) => { for (let i = 0; i < 9; i++) { const x = -0.72 + i * 0.18, y = 0.66 - Math.sin((i + 0.5) / 9 * Math.PI) * 0.16; const t = b.taper(g, x, y - 0.1, 0.03, 0.012, 0.085, 0.2, JOY[(i + n) % 6], 3); t.scale.z = 0.2; b.box(g, x, y, 0.03, 0.18, 0.018, 0.02, CREAM, false); } },
  tools: (b, g, n) => { b.soft(g, 0, 0.4, 0, 1.3, 0.8, 0.05, "#d8c19a", 0.03); for (let i = 0; i < 4; i++) { b.soft(g, -0.48 + i * 0.2, 0.34, 0.05, 0.06, 0.34, 0.05, JOY[(i + n) % 6], 0.02); b.soft(g, -0.48 + i * 0.2, 0.58, 0.05, [0.16, 0.07, 0.12, 0.05][i], 0.13, 0.05, "#a9b2b8", 0.02); } b.hoop(g, 0.42, 0.52, 0.06, 0.14, 0.03, RED); b.soft(g, 0.42, 0.16, 0.06, 0.3, 0.14, 0.08, GOLD, 0.02); },
  screen: (b, g, n) => { b.soft(g, 0, 0.42, 0.02, 1.3, 0.76, 0.08, "#23262e", 0.03); b.box(g, 0, 0.43, 0.065, 1.18, 0.64, 0.01, "#173a4a", false); if (n % 2) for (let i = 0; i < 8; i++) { const h = 0.1 + ((i * 7 + n) % 5) * 0.08; b.box(g, -0.48 + i * 0.137, 0.16 + h / 2, 0.075, 0.09, h, 0.01, i % 3 ? "#5fe0c0" : GOLD, false); } else for (let i = 0; i < 5; i++) { b.box(g, -0.26 + (i % 2) * 0.05, 0.64 - i * 0.1, 0.075, 0.5 - (i % 3) * 0.12, 0.035, 0.01, i % 2 ? "#5fe0c0" : "#8fd0ff", false); flat(b, g, 0.36, 0.64 - i * 0.1, 0.075, 0.028, i === 3 ? GOLD : "#6be38f", 10); } },
  loom: (b, g, n) => { const [a, c] = [[RED, CREAM], ["#3f6f9a", GOLD], [GREEN, "#f4d3dc"]][n % 3]; b.cylinder(g, 0, 0.8, 0.04, 0.025, 1.1, WOOD).rotation.z = Math.PI / 2; b.box(g, 0, 0.42, 0.02, 0.96, 0.74, 0.025, a, false); for (const y of [0.14, 0.7]) b.box(g, 0, y, 0.036, 0.96, 0.07, 0.01, c, false); for (let i = 0; i < 3; i++) for (const [s, color] of [[0.2, c], [0.12, DARK], [0.06, c]] as const) b.box(g, -0.3 + i * 0.3, 0.42, 0.036 + (0.2 - s) * 0.05, s, s, 0.01, color, false).rotation.z = Math.PI / 4; for (let i = 0; i < 10; i++) b.box(g, -0.44 + i * 0.098, 0.0, 0.025, 0.02, 0.12, 0.012, c, false); },
  menu: (b, g, n) => { frame(b, g, 1.2, 0.8, WOOD, "#2c3b38"); b.box(g, 0, 0.68, 0.05, 0.6, 0.055, 0.01, GOLD, false); for (let i = 0; i < 4; i++) { b.box(g, -0.2, 0.55 - i * 0.12, 0.05, 0.44 - (i % 2) * 0.1, 0.03, 0.01, CREAM, false); b.box(g, 0.32, 0.55 - i * 0.12, 0.05, 0.13, 0.03, 0.01, JOY[(i + n) % 6], false); } },
  pans: (b, g) => { b.cylinder(g, 0, 0.74, 0.08, 0.022, 1.3, "#c98f4a").rotation.z = Math.PI / 2; for (const [i, r] of [0.15, 0.12, 0.17, 0.1].entries()) { const x = -0.48 + i * 0.32; b.box(g, x, 0.6, 0.09, 0.035, 0.26, 0.03, DARK, false); flat(b, g, x, 0.42 - r * 0.6, 0.09, r, i % 2 ? "#d98a4a" : "#8b949b", 22).scale.y = 2.4; flat(b, g, x, 0.42 - r * 0.6, 0.12, r * 0.78, i % 2 ? "#f0b070" : "#b5bdc2", 22); } },
  alarm: (b, g) => { b.soft(g, 0, 0.42, 0.02, 0.42, 0.42, 0.07, RED, 0.04); flat(b, g, 0, 0.42, 0.07, 0.13, CREAM); flat(b, g, 0, 0.42, 0.085, 0.07, RED); b.soft(g, 0, 0.12, 0.02, 0.5, 0.12, 0.03, CREAM, 0.02); for (let i = 0; i < 3; i++) b.box(g, -0.1 + i * 0.1, 0.12, 0.04, 0.06, 0.03, 0.01, RED, false); },
  board: (b, g, n) => { b.soft(g, 0, 0.4, 0, 1.3, 0.8, 0.06, "#8fc0b4", 0.03); b.box(g, 0, 0.4, 0.034, 1.18, 0.68, 0.01, "#f4faf6", false); for (let i = 0; i < 5; i++) { b.box(g, -0.42 + i * 0.21, 0.52 - (i % 2) * 0.16, 0.045, 0.17, 0.17, 0.01, JOY[(i + n) % 6], false).rotation.z = (i % 3 - 1) * 0.08; } for (let i = 0; i < 3; i++) b.box(g, 0, 0.2 - i * 0.05, 0.045, 0.9 - i * 0.2, 0.018, 0.01, "#5f7f94", false); },
};
export type Mood = "home" | "shop" | "food" | "tech" | "works" | "lab";
const MOODS: Record<Mood, readonly string[]> = {
  home: ["window", "family", "shelf", "sconce", "loom", "window", "clock", "vine", "andes", "mirror", "window", "flags"],
  shop: ["window", "andes", "sconce", "shelf", "escape", "window", "flags", "clock", "vine", "loom"],
  food: ["window", "pans", "menu", "sconce", "vine", "window", "escape", "shelf", "clock", "andes"],
  tech: ["screen", "escape", "board", "window", "screen", "clock", "alarm", "vine", "screen", "andes"],
  works: ["tools", "escape", "window", "alarm", "clock", "tools", "board", "sconce", "andes", "window"],
  lab: ["board", "window", "escape", "screen", "shelf", "clock", "vine", "window", "alarm", "board"],
};
const ALL = Object.keys(DRAW);
const walldecor: Build = (b, g, f) => DRAW[ALL[Math.floor(f.variant / 10)]](b, g, f.variant % 10);
export const WALL_FURNITURE: Partial<Record<FurnitureKind, Build>> = { walldecor };

/** A esta altura cuelga todo; lo que tapa la pared por delante no deja sitio. */
const HANG = 0.98, HIDES = 1.15, STEP = 1.75;
/** Alto de las dos paredes del fondo, las que mira la cámara. */
export const BACK_WALL = 2.05;
/** Viste las paredes del fondo y las esquinas de un interior ya montado. */
export function adorn(level: LevelDef, mood: Mood, seed: number): LevelDef {
  const [w, d] = [level.width, level.depth], before = [...level.furniture], list = MOODS[mood];
  let n = seed;
  const hang = (x: number, z: number, rot: number) => {
    const wide = 0.72, side = rot !== 0;
    if (before.some((f) => { const r = furnitureBounds(f), near = side ? r.x - r.w / 2 < -w / 2 + 1.3 && Math.abs(r.z - z) < r.d / 2 + wide : r.z - r.d / 2 < -d / 2 + 1.3 && Math.abs(r.x - x) < r.w / 2 + wide; return near && f.h > HIDES; })) return;
    if (level.walls.some((o) => o.h === undefined && (side ? o.w > o.d && Math.abs(o.z - z) < 0.9 && o.x - o.w / 2 < -w / 2 + 0.5 && o.z > -d / 2 + 0.5 : o.d > o.w && Math.abs(o.x - x) < 0.9 && o.z - o.d / 2 < -d / 2 + 0.5 && o.x > -w / 2 + 0.5))) return;
    const kind = ALL.indexOf(list[n % list.length]); n++;
    level.furniture.push({ id: `${level.wing ?? "sala"}-decor-${level.furniture.length}`, kind: "walldecor", x, z, w: 1.3, d: 0.1, h: 0.8, rot, room: 0, burnable: false, variant: kind * 10 + (n * 3 + seed) % 10, elevation: HANG });
  };
  const span = (long: number) => { const count = Math.max(1, Math.floor((long - 1.4) / STEP)); return Array.from({ length: count }, (_, i) => -long / 2 + (i + 0.5) * long / count); };
  for (const x of span(w)) hang(x, -d / 2 + 0.2, 0);
  for (const z of span(d)) hang(-w / 2 + 0.2, z, Math.PI / 2);
  // Una planta o una lámpara en cada esquina que quede libre.
  const solids = levelColliders(level), taken = [...level.npcSpots, ...level.extinguisherStations, ...(level.doors ?? [])];
  for (const [i, [sx, sz]] of ([[-1, -1], [1, -1], [-1, 1], [1, 1]] as const).entries()) {
    const [x, z] = [sx * (w / 2 - 0.62), sz * (d / 2 - 0.62)], lamp = (i + seed) % 2 === 0 && mood !== "works";
    if (blocksPoint(solids.filter((r) => Math.max(r.w, r.d) < Math.min(w, d) - 1), x, z, 1.6) || taken.some((p) => Math.hypot(p.x - x, p.z - z) < 1.3)) continue;
    level.furniture.push({ id: `${level.wing ?? "sala"}-corner-${i}`, kind: lamp ? "lamp" : "plant", x, z, w: lamp ? 0.45 : 0.6, d: lamp ? 0.45 : 0.6, h: lamp ? 1.3 : 0.95, rot: 0, room: 0, burnable: false, variant: (i + seed) % 3 });
  }
  return level;
}
