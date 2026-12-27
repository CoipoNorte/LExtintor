import type * as THREE from "three";
import type { Builder } from "../builder";
import type { FurnitureDef, FurnitureKind } from "../level";
import type { Rect } from "../geometry";

/**
 * El centro de la ciudad: locales abiertos por delante, como casas de muñecas,
 * para entrar andando sin cambiar de escena; el Edificio X y sus vecinos altos.
 */
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => void;
const [CREAM, WOOD, DARK, STEEL, GLOW] = ["#fff6e4", "#a8744a", "#33343a", "#aeb6bb", "#ffe2a0"];

// Letras de molde de 3×5 (M, N y W, de 5): cada fila, un número en binario.
const FONT: Record<string, readonly [w: number, ...rows: number[]]> = {
  A: [3, 2, 5, 7, 5, 5], B: [3, 6, 5, 6, 5, 6], C: [3, 3, 4, 4, 4, 3], D: [3, 6, 5, 5, 5, 6], E: [3, 7, 4, 6, 4, 7], F: [3, 7, 4, 6, 4, 4], G: [3, 3, 4, 5, 5, 3], H: [3, 5, 5, 7, 5, 5], I: [1, 1, 1, 1, 1, 1], J: [3, 1, 1, 1, 5, 2],
  L: [3, 4, 4, 4, 4, 7], M: [5, 17, 27, 21, 17, 17], N: [4, 9, 13, 11, 9, 9], O: [3, 2, 5, 5, 5, 2], P: [3, 6, 5, 6, 4, 4], Q: [3, 2, 5, 5, 6, 3], R: [3, 6, 5, 6, 5, 5], S: [3, 3, 4, 2, 1, 6], T: [3, 7, 2, 2, 2, 2], U: [3, 5, 5, 5, 5, 7], V: [3, 5, 5, 5, 5, 2],
  W: [5, 17, 17, 21, 27, 17], X: [3, 5, 5, 2, 5, 5], Y: [3, 5, 5, 2, 2, 2], Z: [3, 7, 1, 2, 4, 7], "1": [2, 1, 3, 1, 1, 1], "9": [3, 7, 5, 7, 1, 6], " ": [1, 0, 0, 0, 0, 0],
};
/** Rótulo en relieve, centrado en x, mirando al sur. */
export function blockText(b: Builder, g: THREE.Object3D, text: string, x: number, y: number, z: number, wide: number, tall: number, color: string) {
  const glyphs = [...text].map((c) => FONT[c] ?? FONT[" "]);
  const total = glyphs.reduce((n, [w]) => n + w + 1, -1);
  const u = Math.min(wide / total, tall / 5);
  let at = x - (total * u) / 2;
  for (const [w, ...rows] of glyphs) {
    rows.forEach((bits, r) => {
      // Los píxeles seguidos van en una sola pieza.
      for (let c = 0; c < w; c++) {
        if (!(bits >> (w - 1 - c) & 1)) continue;
        let n = 1;
        while (c + n < w && bits >> (w - 1 - c - n) & 1) n++;
        b.box(g, at + (c + n / 2) * u, y + (2 - r) * u, z, n * u, u * 1.02, 0.05, color, false);
        c += n;
      }
    });
    at += (w + 1) * u;
  }
}

/** Los diez locales y las dos salas de la Compañía 19. El número es la variante del mueble. */
export const SHOPS = [
  { name: "Gimnasio", sign: "GIMNASIO", wall: "#cfdfe6", board: "#3f6f9a", floor: ["#8fa3ad", "#9db0b9"] },
  { name: "Cafetería", sign: "CAFETERIA", wall: "#ead2b4", board: "#7a4f36", floor: ["#b98a5e", "#c4966a"] },
  { name: "Pizzería", sign: "PIZZERIA", wall: "#f3dcc0", board: "#c9473a", floor: ["#d9c9ae", "#c9785a"] },
  { name: "Hamburguesería", sign: "BURGER", wall: "#f7e3b0", board: "#d9812e", floor: ["#f2ead8", "#d9574a"] },
  { name: "Lavandería", sign: "LAVANDERIA", wall: "#cfe8ea", board: "#3f8f9a", floor: ["#e6eef0", "#b9d6da"] },
  { name: "Florería", sign: "FLORERIA", wall: "#e3ecd0", board: "#5f8a45", floor: ["#d9c7a4", "#cdb98f"] },
  { name: "Joyería", sign: "JOYERIA", wall: "#e4d9ee", board: "#6a4f8a", floor: ["#c9bcd6", "#d9cfe4"] },
  { name: "Electrónica", sign: "TECNO", wall: "#d3d9e8", board: "#2f4f7f", floor: ["#aab4c6", "#b9c2d2"] },
  { name: "Repuestos", sign: "REPUESTOS", wall: "#dcd6cc", board: "#4a4d55", floor: ["#9a968e", "#a5a198"] },
  { name: "Cibercafé", sign: "CIBERCAFE", wall: "#d6cfe6", board: "#4f3f8f", floor: ["#6f6a8c", "#7b7699"] },
  { name: "Compañía 19", sign: "BOMBEROS 19", wall: "#f3ddd0", board: "#b83a30", floor: ["#b9b4ac", "#c6c1b8"] },
  { name: "Sala de entrenamiento", sign: "SALA DE FUEGO", wall: "#d9dfe2", board: "#2f4a5f", floor: ["#8f959c", "#9aa0a6"] },
] as const;

/** Paredes de un local: fondo y costados; por delante se entra. */
export const shopWalls = (f: FurnitureDef): Rect[] => [
  { x: f.x, z: f.z - f.d / 2, w: f.w, d: 0.3 }, { x: f.x - f.w / 2, z: f.z, w: 0.3, d: f.d }, { x: f.x + f.w / 2, z: f.z, w: 0.3, d: f.d },
];
export const inShop = (f: FurnitureDef, x: number, z: number, pad = 0) => Math.abs(x - f.x) < f.w / 2 + pad && Math.abs(z - f.z) < f.d / 2 + pad;

const storefront: Build = (b, g, f) => {
  const { w, d } = f;
  const { wall, board, sign } = SHOPS[f.variant % SHOPS.length];
  const [back, high] = [-d / 2, 2.3];
  b.soft(g, 0, high / 2, back, w + 0.24, high, 0.24, wall, 0.05); b.box(g, 0, 0.22, back + 0.13, w, 0.44, 0.03, board, false);
  // Al oeste, pared entera; al este, baja: la cámara mira desde ahí.
  b.soft(g, -w / 2, high / 2, 0, 0.24, high, d, wall, 0.05); b.box(g, -w / 2 + 0.13, 0.22, 0, 0.03, 0.44, d - 0.1, board, false);
  b.soft(g, w / 2, 0.32, 0, 0.24, 0.64, d, wall, 0.05); b.soft(g, w / 2, 0.68, 0, 0.32, 0.1, d + 0.06, CREAM, 0.03);
  b.soft(g, 0, high + 0.05, back, w + 0.5, 0.14, 0.42, CREAM, 0.04); b.soft(g, -w / 2, high + 0.05, 0, 0.42, 0.14, d + 0.1, CREAM, 0.04);
  // Letrero en lo alto, con sus focos.
  b.soft(g, 0, high + 0.72, back + 0.02, w * 0.84, 1.12, 0.2, board, 0.08); b.soft(g, 0, high + 0.72, back + 0.1, w * 0.8, 0.98, 0.08, board, 0.05);
  blockText(b, g, sign, 0, high + 0.72, back + 0.17, w * 0.7, 0.66, CREAM);
  for (const s of [-1, 0, 1]) { b.cylinder(g, s * w * 0.3, high + 1.36, back + 0.2, 0.025, 0.34, DARK).rotation.x = 1.1; b.sphere(g, s * w * 0.3, high + 1.42, back + 0.36, 0.09, GLOW); }
  // Toldo a rayas pegado al fondo y a la pared oeste.
  const n = Math.round(w / 0.6);
  for (let i = 0; i < n; i++) b.box(g, -w / 2 + (i + 0.5) * w / n, high - 0.2, back + 0.34, w / n, 0.05, 0.5, i % 2 ? CREAM : board).rotation.x = 0.42;
  // Ventana interior, repisa y cuadros en la pared oeste.
  b.soft(g, -w / 2 + 0.13, 1.4, d * 0.18, 0.06, 0.9, 1.5, CREAM, 0.03); b.box(g, -w / 2 + 0.17, 1.4, d * 0.18, 0.03, 0.74, 1.32, "#bfe3ee", false);
  for (const [k, c] of [[-0.26, "#f2c43f"], [-0.12, "#d9574a"]] as const) { b.soft(g, -w / 2 + 0.14, 1.45, d * k, 0.05, 0.56, 0.44, WOOD, 0.02); b.box(g, -w / 2 + 0.17, 1.45, d * k, 0.02, 0.42, 0.32, c, false); }
  // Esquinas de la entrada: faroles bajos con maceta.
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.05), z = d / 2 - 0.12;
    b.soft(g, x, 0.5, z, 0.34, 1, 0.34, board, 0.05); b.soft(g, x, 1.03, z, 0.42, 0.1, 0.42, CREAM, 0.03);
    for (let i = 0; i < 5; i++) b.sphere(g, x + Math.cos(i * 1.26) * 0.12, 1.18 + (i % 2) * 0.06, z + Math.sin(i * 1.26) * 0.12, 0.12, i % 2 ? "#6f9c4e" : ["#f4a6b8", "#f7cf5b", "#e4d8f7"][f.variant % 3], 0.9);
  }
};

/** Edificio X: tres cuerpos con cornisas, hiedra, balcones y el arco amarillo de siempre. */
const xtower: Build = (b, g, f) => {
  const { w, d, h } = f;
  const front = d / 2;
  const tiers = [{ w, d, y: 0, h: h * 0.42 }, { w: w * 0.8, d: d * 0.82, y: h * 0.42, h: h * 0.32 }, { w: w * 0.56, d: d * 0.62, y: h * 0.74, h: h * 0.22 }];
  tiers.forEach((t, k) => {
    const z = -(d - t.d) / 2 * 0.6;
    b.soft(g, 0, t.y + t.h / 2, z, t.w, t.h, t.d, ["#e9d3b0", "#efdcbd", "#f4e5cb"][k], 0.1); b.soft(g, 0, t.y + t.h, z, t.w + 0.5, 0.26, t.d + 0.5, CREAM, 0.06);
    const rows = Math.max(1, Math.round(t.h / 1.35)), cols = Math.round(t.w / 1.5);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = (c - (cols - 1) / 2) * (t.w - 1) / cols * 1.08, y = t.y + (r + 0.55) * (t.h / rows);
      if (k === 0 && r < 2 && Math.abs(x) < 2.5) continue;
      const lit = (c * 7 + r * 5 + k) % 4 === 0;
      b.soft(g, x, y, z + t.d / 2 + 0.01, 0.86, 0.94, 0.07, CREAM, 0.02); b.box(g, x, y, z + t.d / 2 + 0.05, 0.68, 0.76, 0.03, lit ? GLOW : "#8fb9cc", false);
      if ((c + r) % 3 === 1) { b.soft(g, x, y - 0.5, z + t.d / 2 + 0.16, 0.94, 0.12, 0.26, "#c9774f", 0.03); for (let i = 0; i < 4; i++) b.sphere(g, x - 0.33 + i * 0.22, y - 0.38, z + t.d / 2 + 0.18, 0.11, i % 2 ? "#6f9c4e" : "#f28a5a", 0.9); }
    }
    for (let r = 0; r < rows; r++) for (const s of [-0.28, 0, 0.28]) { const y = t.y + (r + 0.55) * (t.h / rows); b.soft(g, t.w / 2 + 0.01, y, z + s * t.d, 0.07, 0.94, 0.86, CREAM, 0.02); b.box(g, t.w / 2 + 0.05, y, z + s * t.d, 0.03, 0.76, 0.68, (r + s * 10) % 2 ? "#8fb9cc" : GLOW, false); }
  });
  // Hiedra en las esquinas y terraza ajardinada.
  for (let i = 0; i < 16; i++) b.sphere(g, -w / 2 + 0.3 + Math.sin(i * 2.1) * 0.3, 0.5 + i * 0.27, front + 0.05, 0.3 - i * 0.008, i % 3 ? "#6f9c4e" : "#86b05e", 0.9).scale.z *= 0.4;
  for (let i = 0; i < 9; i++) b.sphere(g, -w * 0.45 + i * w * 0.112, h * 0.42 + 0.3, front - 0.5, 0.34, i % 2 ? "#7fa857" : "#5f8a45", 0.85);
  // Entrada: arco, escalones, toldo y rótulo.
  b.soft(g, 0, 0.08, front + 0.5, 4.6, 0.16, 1.2, "#cfc2a8", 0.04);
  b.soft(g, 0, 1.24, front + 0.06, 2.5, 2.5, 0.2, "#f2b33d", 0.2); b.box(g, 0, 1.06, front + 0.18, 1.7, 2.1, 0.04, "#3a2c22", false);
  for (const s of [-1, 1]) { b.box(g, s * 0.43, 1.02, front + 0.21, 0.78, 1.96, 0.03, "#7fb0c4", false); b.soft(g, s * 0.12, 1, front + 0.25, 0.05, 0.5, 0.05, "#f2b33d", 0.02); b.taper(g, s * 2, 0.4, front + 0.62, 0.34, 0.26, 0.56, "#c9704a"); b.sphere(g, s * 2, 0.98, front + 0.62, 0.42, "#6f9c4e", 1.05); }
  for (let i = 0; i < 9; i++) b.box(g, (i - 4) * 0.4, 2.72, front + 0.62, 0.4, 0.06, 1.2, i % 2 ? CREAM : "#e8973a").rotation.x = 0.34;
  b.soft(g, 0, 3.72, front + 0.1, 6.2, 1.1, 0.2, "#4a3428", 0.08); blockText(b, g, "EDIFICIO X", 0, 3.72, front + 0.22, 5.4, 0.7, GLOW);
  // Azotea: estanque, antena y banderín.
  b.cylinder(g, -w * 0.12, h * 1.02, -d * 0.1, 0.8, 1, "#c97b4a"); b.taper(g, -w * 0.12, h * 1.02 + 0.75, -d * 0.1, 0.1, 0.92, 0.5, "#8f5341");
  b.cylinder(g, w * 0.16, h * 1.06, -d * 0.1, 0.05, 2.4, STEEL); b.sphere(g, w * 0.16, h * 1.06 + 1.25, -d * 0.1, 0.13, "#e8412f");
};

/** Vecinos altos: cuatro fachadas distintas, con jardín o ropa en la azotea. */
const cityblock: Build = (b, g, f) => {
  const { w, d, h } = f;
  const { wall, trim } = [{ wall: "#e3b59a", trim: "#b5604a" }, { wall: "#bcd3cc", trim: "#4f8076" }, { wall: "#ecd9a8", trim: "#b98a3c" }, { wall: "#c9c3dc", trim: "#6a5f94" }][f.variant % 4];
  b.soft(g, 0, h / 2, 0, w, h, d, wall, 0.1); b.soft(g, 0, h, 0, w + 0.36, 0.24, d + 0.36, trim, 0.05); b.box(g, 0, 0.5, 0, w + 0.06, 1, d + 0.06, trim);
  const rows = Math.round(h / 1.5), cols = Math.round(w / 1.6);
  for (let r = 1; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = (c - (cols - 1) / 2) * (w - 0.8) / cols * 1.05, y = (r + 0.42) * (h / rows);
    b.soft(g, x, y, d / 2 + 0.02, 0.84, 0.92, 0.06, CREAM, 0.02); b.box(g, x, y, d / 2 + 0.05, 0.66, 0.74, 0.03, (c * 5 + r * 3 + f.variant) % 3 ? "#8fb9cc" : GLOW, false);
    if ((c + r + f.variant) % 4 === 0) { b.soft(g, x, y - 0.46, d / 2 + 0.24, 1, 0.08, 0.4, trim, 0.02); for (let i = 0; i < 5; i++) b.box(g, x - 0.44 + i * 0.22, y - 0.24, d / 2 + 0.42, 0.03, 0.36, 0.03, DARK, false); b.sphere(g, x + 0.24, y - 0.28, d / 2 + 0.26, 0.15, "#6f9c4e"); }
  }
  if (f.variant % 2) for (let i = 0; i < 7; i++) b.sphere(g, (i - 3) * w * 0.13, h + 0.36, Math.sin(i * 2.4) * d * 0.26, 0.42, i % 2 ? "#6f9c4e" : "#8fb560", 0.85);
  else { for (const s of [-1, 1]) b.cylinder(g, s * w * 0.3, h + 0.6, 0, 0.04, 1.2, WOOD); b.box(g, 0, h + 1.1, 0, w * 0.6, 0.02, 0.02, CREAM, false); ["#d9574a", "#fff6e4", "#5f9fd0", "#f2c43f"].forEach((c, i) => b.box(g, (i - 1.5) * w * 0.13, h + 0.82, 0, w * 0.09, 0.5, 0.03, c)); }
};

/** Fila de lavadoras de carga frontal con la ropa girando dentro. */
const laundry: Build = (b, g, f) => {
  const { w, d, h } = f;
  const n = Math.round(w / 0.9), colors = ["#d9574a", "#f2c43f", "#5f9fd0", "#8fbf7a"];
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w / n);
    b.soft(g, x, h / 2, 0, w / n - 0.06, h, d, CREAM, 0.05); b.box(g, x, h - 0.14, d / 2 + 0.01, w / n - 0.14, 0.16, 0.02, "#3f8f9a", false);
    b.cylinder(g, x, h * 0.46, d / 2 + 0.02, 0.29, 0.06, STEEL).rotation.x = Math.PI / 2; b.cylinder(g, x, h * 0.46, d / 2 + 0.05, 0.23, 0.04, "#8fd0e0").rotation.x = Math.PI / 2;
    for (let k = 0; k < 3; k++) b.sphere(g, x + Math.cos(k * 2.1 + i) * 0.1, h * 0.44 + Math.sin(k * 2.1 + i) * 0.09, d / 2 + 0.07, 0.08, colors[(i + k) % 4], 0.8).scale.z *= 0.3;
    b.sphere(g, x + 0.24, h - 0.14, d / 2 + 0.03, 0.035, "#f2c43f");
  }
  b.soft(g, 0, h + 0.03, 0, w + 0.04, 0.06, d + 0.04, "#3f8f9a", 0.02);
  for (const [k, c] of [[-0.3, "#fff6e4"], [-0.24, "#f4a6b8"], [0.2, "#5f9fd0"]] as const) b.soft(g, w * k, h + 0.16, -0.06, 0.42, 0.2, 0.34, c, 0.05);
};
/** Vitrina de joyas: relojes, anillos y un collar sobre terciopelo. */
const jewels: Build = (b, g, f) => {
  const { w, d, h } = f;
  b.soft(g, 0, h * 0.34, 0, w, h * 0.68, d, "#6a4f8a", 0.05); b.soft(g, 0, h * 0.7, 0, w + 0.06, 0.06, d + 0.06, "#f2c43f", 0.02); b.box(g, 0, h * 0.75, 0, w - 0.1, 0.04, d - 0.1, "#3f2f58", false);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * (w / 6.4), c = ["#e8f6fb", "#f28a9a", "#8fe0c0"][i % 3];
    b.hoop(g, x, h * 0.86, 0.05, 0.08, 0.018, "#f2c43f"); b.sphere(g, x, h * 0.86 + 0.1, 0.05, 0.05, c, 1.1);
    if (i % 2) b.soft(g, x, h * 0.84, -0.2, 0.14, 0.18, 0.05, "#d9dee2", 0.03);
  }
  for (const s of [-1, 1]) for (const k of [-1, 1]) b.cylinder(g, s * (w / 2 - 0.04), h * 0.88, k * (d / 2 - 0.04), 0.018, h * 0.3, "#f2c43f");
  b.box(g, 0, h * 1.03, 0, w, 0.03, d, "#d3ecf2"); b.taper(g, 0, h * 1.18, -0.05, 0.1, 0.16, 0.26, CREAM); b.hoop(g, 0, h * 1.2, 0.05, 0.12, 0.022, "#f2c43f").rotation.x = 0.4;
};
/** Estantería de aparatos: pantallas, parlantes, teléfonos y un robot. */
const gadgets: Build = (b, g, f) => {
  const { w, d, h } = f;
  b.soft(g, 0, h / 2, -d / 2 + 0.05, w, h, 0.1, "#2f4f7f", 0.03);
  for (const y of [0.1, 0.62, 1.16]) b.soft(g, 0, y, 0, w, 0.07, d, CREAM, 0.02);
  for (let i = 0; i < 3; i++) { const x = (i - 1) * w * 0.31; b.soft(g, x, 1.46, 0, w * 0.27, 0.46, 0.07, DARK, 0.03); b.box(g, x, 1.46, 0.045, w * 0.24, 0.38, 0.01, ["#7fd0e8", "#f2a65a", "#a9dc8a"][i], false); b.box(g, x, 1.4, 0.055, w * 0.1, 0.12, 0.01, CREAM, false); }
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * w * 0.23; if (i % 2) { b.soft(g, x, 0.86, 0, 0.26, 0.4, 0.26, DARK, 0.04); b.cylinder(g, x, 0.92, 0.14, 0.08, 0.03, STEEL).rotation.x = Math.PI / 2; b.cylinder(g, x, 0.76, 0.14, 0.05, 0.03, STEEL).rotation.x = Math.PI / 2; } else for (const k of [-1, 1]) b.soft(g, x + k * 0.1, 0.78, 0.05, 0.12, 0.24, 0.04, k > 0 ? "#d9574a" : "#5f9fd0", 0.02).rotation.x = -0.2; }
  b.soft(g, -w * 0.3, 0.32, 0, 0.3, 0.3, 0.24, "#f2c43f", 0.05); b.sphere(g, -w * 0.3 - 0.07, 0.36, 0.13, 0.035, DARK); b.sphere(g, -w * 0.3 + 0.07, 0.36, 0.13, 0.035, DARK);
  for (const k of [0, 0.3]) b.soft(g, w * k, 0.3, 0, 0.5, 0.28, 0.3, k ? "#8fbf7a" : "#e9d3b0", 0.03);
};
/** Gradas de flores: cubos por colores, o ramos ya hechos. */
const flowerstand: Build = (b, g, f) => {
  const { w, d } = f;
  for (let r = 0; r < 3; r++) {
    const y = 0.14 + r * 0.26, z = d / 2 - 0.2 - r * 0.32;
    b.soft(g, 0, y, z, w, 0.28 + r * 0.1, 0.32, WOOD, 0.03);
    const n = Math.round(w / 0.42);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (w / n), c = ["#f4a6b8", "#f7cf5b", "#b9a2e0", "#f28a5a", "#fff3dc", "#e8536a"][(i + r * 2 + f.variant) % 6];
      b.taper(g, x, y + 0.24 + r * 0.05, z, 0.13, 0.1, 0.2, f.variant ? "#d9b48a" : STEEL);
      for (let k = 0; k < 4; k++) b.sphere(g, x + Math.cos(k * 1.7) * 0.08, y + 0.44 + r * 0.05 + (k % 2) * 0.06, z + Math.sin(k * 1.7) * 0.08, 0.075, k === 3 ? "#6f9c4e" : c, 0.9);
    }
  }
};
/** Neumáticos apilados y repisa con aceites, faros y un volante. */
const tirerack: Build = (b, g, f) => {
  const { w, d, h } = f;
  for (const s of [-1, 1]) b.box(g, s * (w / 2 - 0.04), h / 2, 0, 0.08, h, d, "#d9812e");
  for (const y of [0.12, 0.86]) { b.box(g, 0, y, 0, w, 0.06, d, STEEL); for (let i = 0; i < 6; i++) { const t = b.hoop(g, (i - 2.5) * w * 0.152, y + 0.34, 0, 0.22, 0.09, DARK); t.rotation.y = Math.PI / 2; } }
  b.box(g, 0, h, 0, w, 0.06, d, STEEL); b.hoop(g, -w * 0.3, h + 0.26, 0, 0.2, 0.035, DARK); b.cylinder(g, -w * 0.3, h + 0.26, 0, 0.06, 0.05, "#d9574a").rotation.x = Math.PI / 2;
  for (const [k, c] of [[-0.04, "#d9574a"], [0.08, "#5f9fd0"], [0.2, "#f2c43f"]] as const) { b.soft(g, w * k, h + 0.17, 0, 0.2, 0.3, 0.16, c, 0.03); b.cylinder(g, w * k + 0.05, h + 0.35, 0, 0.03, 0.06, CREAM); }
  b.cylinder(g, w * 0.36, h + 0.18, 0.05, 0.14, 0.12, "#fff2b8").rotation.x = Math.PI / 2;
};
/** Puesto de cibercafé: escritorio, computador panzón y silla de ruedas chillona. */
const pcdesk: Build = (b, g, f) => {
  const { w, d, h } = f;
  const tone = ["#e8536a", "#3fae8c", "#f2a23c"][f.variant % 3];
  b.soft(g, 0, 0.62, -0.08, w, 0.08, d - 0.16, "#5a4a94", 0.03); for (const s of [-1, 1]) b.soft(g, s * (w / 2 - 0.05), 0.3, -0.08, 0.08, 0.6, d - 0.2, "#4a3c80", 0.02);
  b.soft(g, 0, 0.98, -0.18, 0.72, 0.58, 0.44, "#e6dcc8", 0.07); b.box(g, 0, 1, 0.05, 0.56, 0.42, 0.02, ["#5fd0b0", "#f2a65a", "#8fb4f2"][f.variant % 3], false); b.box(g, -0.1, 1.05, 0.065, 0.2, 0.06, 0.01, CREAM, false); b.box(g, 0.08, 0.94, 0.065, 0.24, 0.06, 0.01, "#2f2a5a", false);
  b.soft(g, 0, 0.68, 0.22, 0.56, 0.04, 0.2, CREAM, 0.02); b.soft(g, 0.42, 0.68, 0.22, 0.1, 0.05, 0.14, tone, 0.02); b.cylinder(g, -0.62, 0.76, 0.1, 0.07, 0.2, tone);
  b.soft(g, w * 0.36, 0.95, -0.2, 0.22, 0.58, 0.42, DARK, 0.03); b.box(g, w * 0.36, 1.05, 0.02, 0.14, 0.03, 0.01, "#7fe0a0", false);
  b.soft(g, 0, h * 0.5 + 0.72, -d / 2 + 0.05, w, 0.5, 0.05, tone, 0.03);
};
/** Barra de hamburguesas con su montaña de ingredientes. */
const burgerbar: Build = (b, g, f) => {
  const { w, d, h } = f;
  b.soft(g, 0, h * 0.44, 0, w, h * 0.88, d, "#d9574a", 0.05); for (let i = 0; i < 6; i++) b.box(g, (i - 2.5) * w / 6, h * 0.4, d / 2 + 0.01, w / 12, h * 0.6, 0.02, CREAM, false); b.soft(g, 0, h * 0.92, 0, w + 0.1, 0.1, d + 0.1, CREAM, 0.03);
  const layers: Array<[string, number, number]> = [["#d99a4e", 0.3, 0.12], ["#6f9c4e", 0.34, 0.05], ["#7a4a30", 0.3, 0.1], ["#f7cf5b", 0.33, 0.03], ["#d9574a", 0.29, 0.05], ["#7a4a30", 0.3, 0.1]];
  let y = h * 0.98;
  for (const [c, r, t] of layers) { b.cylinder(g, 0, y + t / 2, 0, r, t, c); y += t; }
  b.sphere(g, 0, y, 0, 0.32, "#e0a455", 0.62); for (let i = 0; i < 7; i++) b.sphere(g, Math.cos(i * 0.9) * 0.17, y + 0.16, Math.sin(i * 0.9) * 0.17, 0.02, CREAM);
  for (const [k, c] of [[-0.36, "#d9574a"], [-0.27, "#f2c43f"], [0.32, "#8fd0e0"]] as const) { b.taper(g, w * k, h + 0.17, 0.05, 0.05, 0.07, 0.26, c); b.taper(g, w * k, h + 0.34, 0.05, 0.012, 0.045, 0.1, c); }
};

/** Carro bomba: cabina, escalera, mangueras y sirenas. El morro mira al oeste. */
const firetruck: Build = (b, g, f) => {
  const { w, d, h } = f;
  const red = "#d9402f";
  b.soft(g, w * 0.12, h * 0.44, 0, w * 0.74, h * 0.56, d, red, 0.08); b.soft(g, -w * 0.36, h * 0.5, 0, w * 0.28, h * 0.68, d, red, 0.12);
  b.box(g, 0, h * 0.3, 0, w * 0.98, 0.1, d + 0.03, CREAM, false); b.soft(g, -w * 0.5, h * 0.24, 0, 0.12, 0.24, d * 0.96, STEEL, 0.04);
  b.box(g, -w * 0.505, h * 0.62, 0, 0.03, h * 0.26, d * 0.8, "#bfe3ee", false); for (const s of [-1, 1]) { b.box(g, -w * 0.37, h * 0.62, s * (d / 2 + 0.005), w * 0.17, h * 0.24, 0.03, "#bfe3ee", false); b.sphere(g, -w * 0.5, h * 0.34, s * d * 0.36, 0.1, "#fff2b8"); b.sphere(g, -w * 0.36, h * 0.88, s * d * 0.28, 0.11, s > 0 ? "#5f9fd0" : "#ff7a5a"); }
  for (const x of [-0.32, 0.1, 0.34]) for (const s of [-1, 1]) { b.cylinder(g, w * x, 0.3, s * d * 0.46, 0.3, 0.2, DARK).rotation.x = Math.PI / 2; b.cylinder(g, w * x, 0.3, s * d * 0.52, 0.14, 0.12, STEEL).rotation.x = Math.PI / 2; }
  // Cortinas metálicas, mangueras y el número de la Compañía.
  for (let i = 0; i < 3; i++) { const x = w * (-0.1 + i * 0.2); b.soft(g, x, h * 0.5, d / 2 + 0.01, w * 0.17, h * 0.34, 0.04, STEEL, 0.02); for (let k = 0; k < 4; k++) b.box(g, x, h * (0.39 + k * 0.07), d / 2 + 0.035, w * 0.16, 0.015, 0.01, "#8f969c", false); }
  blockText(b, g, "19", -w * 0.37, h * 0.36, d / 2 + 0.02, 0.4, 0.26, "#f2c43f");
  for (const s of [-1, 1]) b.soft(g, w * 0.08, h * 0.86, s * 0.26, w * 0.84, 0.08, 0.08, CREAM, 0.02); for (let i = 0; i < 9; i++) b.box(g, w * (-0.3 + i * 0.095), h * 0.86, 0, 0.05, 0.05, 0.5, CREAM);
  b.hoop(g, w * 0.42, h * 0.8, 0, 0.24, 0.07, "#efe0b8").rotation.y = Math.PI / 2;
};
/** Bandeja de práctica: cada letra con lo suyo. */
export const PAD_TYPES = ["A", "B", "C", "D", "K"] as const;
const drillpad: Build = (b, g, f) => {
  const { w, d } = f, color = ["#5f9a4c", "#d9402f", "#3f7fbf", "#e0a02f", "#7a5a9a"][f.variant % 5];
  b.soft(g, 0, 0.08, 0, w, 0.16, d, DARK, 0.03); b.soft(g, 0, 0.3, 0, w * 0.86, 0.28, d * 0.86, STEEL, 0.04); b.box(g, 0, 0.45, 0, w * 0.74, 0.02, d * 0.74, "#4a4f55", false);
  b.soft(g, 0, 0.3, d * 0.44, 0.3, 0.24, 0.03, color, 0.03); blockText(b, g, "ABCDK"[f.variant % 5], 0, 0.3, d * 0.46, 0.14, 0.17, CREAM);
  if (f.variant === 0) for (let i = 0; i < 4; i++) b.soft(g, 0, 0.52 + (i >> 1) * 0.12, (i % 2 ? 0.14 : -0.14) * (i > 1 ? 0.6 : 1), w * 0.6, 0.1, 0.12, WOOD, 0.02).rotation.y = i > 1 ? 1.2 : 0;
  else if (f.variant === 1) { b.cylinder(g, -0.12, 0.62, 0, 0.17, 0.34, "#d9402f"); b.cylinder(g, 0.2, 0.48, 0.08, 0.2, 0.02, "#6d5a94", false); }
  else if (f.variant === 2) { b.soft(g, 0, 0.66, 0, 0.44, 0.42, 0.24, "#aeb6bb", 0.03); b.box(g, 0, 0.68, 0.13, 0.32, 0.28, 0.01, "#2f3a44", false); b.sphere(g, 0.1, 0.72, 0.14, 0.03, "#7fe0a0"); }
  else if (f.variant === 3) for (let i = 0; i < 7; i++) b.hoop(g, Math.cos(i * 0.9) * 0.18, 0.52 + (i % 3) * 0.05, Math.sin(i * 0.9) * 0.16, 0.07, 0.018, "#d9dee2").rotation.x = i;
  else { b.cylinder(g, 0, 0.52, 0, 0.25, 0.1, DARK); b.cylinder(g, 0, 0.575, 0, 0.21, 0.01, "#e0b04a", false); b.box(g, 0.36, 0.55, 0, 0.3, 0.04, 0.06, DARK); }
};
/** Pizarra con los cinco desafíos y sus medallas. */
const drillboard: Build = (b, g, f) => {
  const { w, h } = f;
  for (const s of [-1, 1]) b.box(g, s * w * 0.44, h / 2, 0, 0.08, h, 0.1, WOOD);
  b.soft(g, 0, h * 0.66, 0, w, h * 0.6, 0.1, "#2f4a40", 0.04); b.soft(g, 0, h, 0, w + 0.12, 0.1, 0.16, "#d9402f", 0.03); b.soft(g, 0, h * 0.36, 0.08, w, 0.06, 0.14, WOOD, 0.02);
  for (let i = 0; i < 5; i++) { const y = h * (0.88 - i * 0.105); b.sphere(g, -w * 0.38, y, 0.06, 0.045, ["#5f9a4c", "#7a5a9a", "#e0a02f", "#5f9fd0", "#d9402f"][i], 1).scale.z *= 0.4; b.box(g, w * 0.02, y, 0.055, w * (0.5 - (i % 3) * 0.07), 0.035, 0.01, CREAM, false); b.sphere(g, w * 0.4, y, 0.06, 0.04, "#f2c43f").scale.z *= 0.4; }
};

export const DOWNTOWN_FURNITURE: Partial<Record<FurnitureKind, Build>> = { storefront, xtower, cityblock, laundry, jewels, gadgets, flowerstand, tirerack, pcdesk, burgerbar, firetruck, drillpad, drillboard };
