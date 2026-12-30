import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef } from "../world/levelTypes";

/**
 * Mobiliario del Edificio X. Cada pieza tiene varios diseños y su dueño deja
 * huella en ella, así que dos escritorios de la misma planta no son iguales.
 * El frente mira a +z. Las pistas de la clase de fuego (enchufe, charco,
 * aceite, metal) están en todos los diseños: el jugador las necesita.
 */

/** Azar fijo por mueble y piso: al recargar, todo sigue igual. */
export function furnitureDice(f: FurnitureDef, seed: number) {
  let h = (seed ^ 0x811c9dc5) >>> 0;
  // En la cabaña el aspecto depende del mueble, no del hueco: no cambia al moverlo.
  const id = f.id.replace(/^home-\d+-\d+-/, "");
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0;
  const roll = (salt: number) => {
    let t = (h + Math.imul(salt + 1, 0x9e3779b1)) >>> 0;
    t = Math.imul(t ^ (t >>> 16), 0x85ebca6b) >>> 0;
    t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35) >>> 0;
    return ((t ^ (t >>> 16)) >>> 0) / 4294967296;
  };
  const pick = <T,>(items: readonly T[], salt: number): T => items[Math.floor(roll(salt) * items.length)];
  return { roll, pick };
}

type Dice = ReturnType<typeof furnitureDice>;
type Build = (b: Builder, g: THREE.Object3D, f: FurnitureDef, dice: Dice) => void;

const INK = "#3a332d";
const CREAM = "#fbf3e0";
/** Madera: tablero, estructura y sombra. */
const WOODS = [
  { top: "#cf9d68", body: "#b98350", dark: "#7d5535" },
  { top: "#a8714a", body: "#8f5d3b", dark: "#5e3b26" },
  { top: "#ecd9b4", body: "#dcc295", dark: "#a98758" },
  { top: "#f4ead6", body: "#9fbfae", dark: "#6f9484" },
  { top: "#d9a877", body: "#e2c6a4", dark: "#a26f4c" },
] as const;
const FABRICS = [
  { main: "#7fa39a", light: "#9dbcb2", dark: "#5f837a", accent: "#f0c26a" },
  { main: "#d98a6b", light: "#eaa88c", dark: "#b56a4d", accent: "#f7e6c4" },
  { main: "#8b8fbf", light: "#a9acd6", dark: "#6c709f", accent: "#f2b8a6" },
  { main: "#d8b25e", light: "#e9cb84", dark: "#b18d41", accent: "#6f9c94" },
  { main: "#b5727f", light: "#d0919c", dark: "#925663", accent: "#f4dfc0" },
] as const;
const BOOKS = ["#cf6a50", "#6f9c8e", "#e3b95c", "#7b7fae", "#b0566a", "#f0e2c4", "#5f8a6b", "#dd9160"] as const;

/** Flor de cinco pétalos sobre un tallo. */
function bloom(b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, color: string) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    b.sphere(g, x + Math.cos(a) * r, y, z + Math.sin(a) * r, r * 0.72, color, 0.5);
  }
  b.sphere(g, x, y + r * 0.2, z, r * 0.6, "#fff0b0", 0.6);
}

const desk: Build = (b, g, f, { roll, pick }) => {
  const wood = pick(WOODS, 1);
  const top = f.h;
  const hw = f.w / 2;
  b.soft(g, 0, top - 0.045, 0, f.w, 0.09, f.d, wood.top, 0.035);
  // Cajonera a un lado y patas al otro: ya no es una tabla con cuatro palos.
  const side = roll(2) < 0.5 ? -1 : 1;
  const px = side * (hw - 0.31);
  const legH = top - 0.09;
  b.soft(g, px, legH / 2 + 0.02, 0, 0.5, legH - 0.04, f.d - 0.12, wood.body, 0.03);
  const drawer = pick(["#fbf3e0", "#e9a48a", "#9fc2b5", "#ecc979"], 3);
  for (let i = 0; i < 3; i++) {
    const y = 0.15 + i * 0.2;
    b.soft(g, px, y, f.d / 2 - 0.05, 0.42, 0.17, 0.04, i === 1 ? drawer : wood.top, 0.018);
    b.sphere(g, px, y, f.d / 2 - 0.018, 0.024, "#e8c060");
  }
  for (const sz of [-1, 1]) b.taper(g, -side * (hw - 0.12), legH / 2, sz * (f.d / 2 - 0.12), 0.03, 0.048, legH, wood.dark, 8);
  // Faldón trasero: el escritorio también se entiende visto por detrás.
  b.soft(g, -side * 0.2, legH - 0.17, -f.d / 2 + 0.07, f.w - 0.75, 0.3, 0.04, wood.body, 0.015);

  // Zona de trabajo. El hueco central delantero queda libre para taza y papeles.
  const wide = f.w > 2;
  const left = -hw + 0.3;
  const right = hw - 0.24;
  const screen = (x: number, w: number, h: number, frame: string, glow: string, turn = 0) => {
    b.soft(g, x, top + 0.015, -0.14, 0.26, 0.03, 0.17, frame, 0.012);
    b.box(g, x, top + 0.09, -0.17, 0.05, 0.16, 0.04, frame);
    b.soft(g, x, top + 0.14 + h / 2, -0.14, w, h, 0.06, frame, 0.025).rotation.y = turn;
    const panel = b.box(g, x + Math.sin(turn) * 0.034, top + 0.145 + h / 2, -0.14 + Math.cos(turn) * 0.034, w - 0.07, h - 0.07, 0.008, glow, false);
    panel.rotation.y = turn;
    panel.receiveShadow = false;
    return top + 0.14 + h / 2;
  };
  const keyboard = (color: string) => {
    b.soft(g, 0.12, top + 0.014, 0.13, 0.42, 0.026, 0.14, color, 0.01);
    b.box(g, 0.12, top + 0.03, 0.13, 0.36, 0.008, 0.09, CREAM, false);
  };
  switch (Math.floor(roll(4) * 6)) {
    case 0: { // Programación: dos pantallas con código y patito de goma.
      const y = screen(0.0, 0.5, 0.34, "#33363d", "#27455a");
      if (wide) screen(0.52, 0.42, 0.34, "#33363d", "#27455a", -0.35);
      for (let i = 0; i < 4; i++) b.box(g, -0.09 + (i % 2) * 0.05, y + 0.09 - i * 0.055, -0.102, 0.2 - (i % 3) * 0.05, 0.02, 0.006, ["#f2c65a", "#8fd0b4", "#ef8f74", "#a9d0ee"][i], false);
      keyboard("#454952");
      b.sphere(g, left + 0.16, top + 0.05, 0.05, 0.06, "#f7cf4b", 0.85);
      b.sphere(g, left + 0.17, top + 0.12, 0.08, 0.042, "#f7cf4b");
      b.box(g, left + 0.18, top + 0.115, 0.125, 0.03, 0.014, 0.03, "#ec7f3b");
      break;
    }
    case 1: { // Dibujo: tableta inclinada, bote de lápices y muestras de color.
      const board = b.soft(g, 0.1, top + 0.13, -0.12, 0.62, 0.035, 0.4, "#4b4f57", 0.015);
      board.rotation.x = 0.6;
      const sheet = b.box(g, 0.1, top + 0.152, -0.108, 0.54, 0.012, 0.32, CREAM, false);
      sheet.rotation.x = 0.6;
      b.sphere(g, 0.02, top + 0.165, -0.1, 0.07, "#ef8a5a", 0.3).rotation.x = 0.6;
      b.sphere(g, 0.19, top + 0.175, -0.12, 0.055, "#7fb59d", 0.3).rotation.x = 0.6;
      b.taper(g, left + 0.05, top + 0.075, -0.1, 0.055, 0.065, 0.15, "#6fa3b5");
      ["#e2543f", "#f2c14e", "#6f9c4e", "#7b7fae"].forEach((color, i) => {
        const pencil = b.taper(g, left + 0.02 + i * 0.022, top + 0.19, -0.115 + (i % 2) * 0.03, 0.012, 0.012, 0.17, color, 6);
        pencil.rotation.z = 0.24 - i * 0.16;
      });
      ["#e2543f", "#f2a65a", "#f7e08a", "#8fc2a5", "#7fa8d0"].forEach((color, i) => {
        const swatch = b.box(g, right - 0.02, top + 0.012 + i * 0.006, 0.08, 0.07, 0.006, 0.24, color, false);
        swatch.rotation.y = -0.5 + i * 0.25;
      });
      break;
    }
    case 2: { // Contabilidad: ordenador antiguo, archivadores y calculadora.
      b.soft(g, 0.08, top + 0.05, -0.14, 0.46, 0.1, 0.38, "#d9cdb0", 0.025);
      b.soft(g, 0.08, top + 0.28, -0.15, 0.44, 0.36, 0.34, "#e6dabd", 0.05);
      b.soft(g, 0.08, top + 0.285, 0.02, 0.33, 0.25, 0.02, "#2f4a3f", 0.01);
      for (let i = 0; i < 3; i++) b.box(g, 0.03 + (i % 2) * 0.04, top + 0.35 - i * 0.055, 0.033, 0.17, 0.018, 0.006, "#8fe0a8", false);
      ["#cf6a50", "#6f9c8e", "#e3b95c", "#7b7fae"].forEach((color, i) => {
        const folder = b.soft(g, left + i * 0.012, top + 0.03 + i * 0.05, -0.08, 0.32, 0.044, 0.25, color, 0.012);
        folder.rotation.y = (i % 2 ? 1 : -1) * 0.12;
      });
      b.soft(g, right - 0.02, top + 0.02, 0.16, 0.14, 0.035, 0.2, "#565b66", 0.012);
      b.box(g, right - 0.02, top + 0.041, 0.1, 0.1, 0.008, 0.05, "#bfe0c0", false);
      break;
    }
    case 3: { // Escritura: máquina de escribir y globo terráqueo.
      b.soft(g, 0.08, top + 0.075, -0.06, 0.46, 0.15, 0.34, "#5f9c96", 0.045);
      b.soft(g, 0.08, top + 0.165, -0.15, 0.42, 0.07, 0.13, "#4a7f7a", 0.03);
      b.box(g, 0.08, top + 0.27, -0.17, 0.27, 0.2, 0.012, CREAM);
      for (let row = 0; row < 2; row++) for (let i = 0; i < 5; i++) b.sphere(g, -0.06 + i * 0.07, top + 0.155 - row * 0.02, 0.01 + row * 0.06, 0.022, CREAM, 0.6);
      b.taper(g, left + 0.08, top + 0.03, -0.08, 0.09, 0.05, 0.06, wood.dark);
      b.sphere(g, left + 0.08, top + 0.2, -0.08, 0.13, "#7fb6cf");
      b.sphere(g, left + 0.13, top + 0.23, -0.02, 0.07, "#8fb56b", 0.8);
      b.sphere(g, left + 0.02, top + 0.16, -0.0, 0.055, "#8fb56b", 0.8);
      b.hoop(g, left + 0.08, top + 0.2, -0.08, 0.148, 0.01, "#e0b24c").rotation.y = 0.7;
      break;
    }
    case 4: { // Atención al público: portátil, flores y foto de familia.
      b.soft(g, 0.08, top + 0.014, 0.0, 0.46, 0.028, 0.31, "#f0b8b0", 0.012);
      const lid = b.soft(g, 0.08, top + 0.165, -0.2, 0.46, 0.3, 0.026, "#f0b8b0", 0.012);
      lid.rotation.x = -0.22;
      const glow = b.box(g, 0.08, top + 0.168, -0.182, 0.4, 0.24, 0.006, "#fff2cf", false);
      glow.rotation.x = -0.22;
      b.sphere(g, 0.08, top + 0.165, -0.222, 0.035, "#fff6ea");
      b.taper(g, left + 0.06, top + 0.08, -0.12, 0.05, 0.075, 0.16, "#8fc2c9");
      [[-0.05, 0.29, 0], [0.06, 0.32, 0.03], [0.0, 0.26, 0.09]].forEach(([x, y, z], i) => {
        b.taper(g, left + 0.06 + x * 0.6, top + y - 0.07, -0.12 + z * 0.6, 0.008, 0.008, 0.14, "#6f9c4e", 5);
        bloom(b, g, left + 0.06 + x, top + y, -0.12 + z, 0.04, ["#f08a8a", "#f7cf6b", "#fff4ea"][i]);
      });
      const frame = b.soft(g, right - 0.02, top + 0.1, 0.02, 0.18, 0.2, 0.025, "#d9a14f", 0.01);
      frame.rotation.set(-0.2, -0.25, 0);
      const photo = b.box(g, right - 0.026, top + 0.103, 0.036, 0.12, 0.14, 0.008, "#a9cbd0", false);
      photo.rotation.set(-0.2, -0.25, 0);
      break;
    }
    default: { // Mesa caótica: pantalla con notas pegadas y merienda.
      const y = screen(0.08, 0.54, 0.36, CREAM, "#89c2b0");
      [["#f7dc6b", -0.23, 0.15], ["#f2a0a0", 0.24, 0.12], ["#a8d8b0", 0.25, -0.02]].forEach(([color, x, dy], i) => {
        b.box(g, 0.08 + (x as number), y + (dy as number), -0.1, 0.085, 0.085, 0.01, color as string, false).rotation.z = 0.15 - i * 0.12;
      });
      keyboard("#d8cbb2");
      b.taper(g, left + 0.08, top + 0.02, 0.0, 0.1, 0.14, 0.04, "#f5efe2");
      b.hoop(g, left + 0.05, top + 0.06, 0.0, 0.05, 0.027, "#e79ab0").rotation.x = Math.PI / 2;
      b.hoop(g, left + 0.13, top + 0.075, 0.03, 0.05, 0.027, "#7a4a30").rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) b.sphere(g, right - 0.06 + (i % 2) * 0.09, top + 0.035, -0.02 + i * 0.09, 0.042, "#fdf8ec", 0.85);
    }
  }
  // Flexo de brazo articulado en las mesas largas.
  if (wide) {
    const lx = right - 0.04;
    const shade = pick(["#e2674a", "#f0c25a", "#6fa396", "#f7f0df"], 6);
    b.taper(g, lx, top + 0.02, -0.26, 0.09, 0.07, 0.035, INK);
    b.box(g, lx - 0.03, top + 0.15, -0.26, 0.022, 0.26, 0.022, INK).rotation.z = 0.24;
    b.box(g, lx - 0.13, top + 0.31, -0.24, 0.17, 0.022, 0.022, INK).rotation.z = -0.35;
    b.taper(g, lx - 0.2, top + 0.31, -0.22, 0.085, 0.035, 0.1, shade);
    b.sphere(g, lx - 0.2, top + 0.265, -0.22, 0.045, "#fff1bd");
  }
};

const chair: Build = (b, g, f, { roll, pick }) => {
  const cloth = pick(FABRICS, 1);
  // El asiento va a una altura fija: hay sillas de distinta `h` para la misma mesa.
  const seat = 0.43;
  // En una carpa, silla de madera: sobre la tierra no hay ruedas que valgan.
  switch (/^(tent|lodge)-/.test(f.id) ? 1 : Math.floor(roll(2) * 3)) {
    case 0: // Giratoria con cinco ruedas.
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        b.soft(g, Math.sin(a) * 0.12, 0.075, Math.cos(a) * 0.12, 0.05, 0.035, 0.24, INK, 0.012).rotation.y = a;
        b.sphere(g, Math.sin(a) * 0.23, 0.04, Math.cos(a) * 0.23, 0.038, "#2a2622");
      }
      b.cylinder(g, 0, 0.23, 0, 0.035, 0.3, "#8d9296");
      b.soft(g, 0, seat, 0, 0.5, 0.12, 0.48, cloth.main, 0.055);
      b.soft(g, 0, seat + 0.37, -0.22, 0.44, 0.46, 0.1, cloth.main, 0.05);
      b.soft(g, 0, seat + 0.36, -0.165, 0.32, 0.3, 0.04, cloth.light, 0.018);
      for (const sx of [-1, 1]) {
        b.box(g, sx * 0.255, seat + 0.1, -0.02, 0.03, 0.2, 0.04, INK);
        b.soft(g, sx * 0.255, seat + 0.21, 0.02, 0.06, 0.04, 0.26, cloth.dark, 0.018);
      }
      break;
    case 1: { // De madera con cojín y respaldo de listones.
      const wood = pick(WOODS, 3);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.taper(g, sx * 0.19, seat / 2, sz * 0.18, 0.024, 0.034, seat, wood.dark, 8);
      b.soft(g, 0, seat, 0, 0.48, 0.06, 0.46, wood.top, 0.025);
      b.soft(g, 0, seat + 0.055, 0.015, 0.4, 0.07, 0.37, cloth.main, 0.032);
      for (const x of [-0.19, 0, 0.19]) b.soft(g, x, seat + 0.27, -0.2, 0.05, 0.48, 0.04, wood.body, 0.015);
      b.soft(g, 0, seat + 0.5, -0.2, 0.5, 0.11, 0.055, wood.top, 0.025);
      break;
    }
    default: // Butaca envolvente sobre patas cónicas.
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.taper(g, sx * 0.17, 0.13, sz * 0.16, 0.02, 0.032, 0.26, "#8a6040", 8);
      b.soft(g, 0, seat - 0.07, 0, 0.54, 0.24, 0.5, cloth.main, 0.09);
      b.soft(g, 0, seat + 0.24, -0.2, 0.54, 0.5, 0.14, cloth.main, 0.07);
      for (const sx of [-1, 1]) b.soft(g, sx * 0.25, seat + 0.13, -0.02, 0.1, 0.24, 0.42, cloth.dark, 0.045);
      b.soft(g, 0, seat + 0.17, -0.08, 0.26, 0.24, 0.1, cloth.accent, 0.045).rotation.x = -0.25;
  }
};

const table: Build = (b, g, f, { roll, pick }) => {
  const wood = pick(WOODS, 1);
  const r = Math.min(f.w, f.d) / 2;
  const top = f.h;
  // Todos los centros de mesa quedan hacia +z: detrás van tazas y papeles.
  switch (Math.floor(roll(2) * 4)) {
    case 0: // Redonda de café con mantel de picos.
      b.taper(g, 0, top - 0.03, 0, r, r, 0.06, wood.top, 24);
      b.taper(g, 0, top - 0.075, 0, r * 0.9, r * 0.97, 0.05, wood.body, 24);
      b.taper(g, 0, top / 2, 0, 0.1, 0.06, top - 0.08, wood.dark);
      b.taper(g, 0, 0.035, 0, 0.36, 0.26, 0.07, wood.dark, 18);
      b.taper(g, 0, top + 0.004, 0, r * 0.6, r * 0.6, 0.008, pick(["#f3cfc0", "#cfe0d2", "#f6e3ae"], 3), 8);
      b.taper(g, 0.02, top + 0.08, 0.18, 0.05, 0.035, 0.14, "#7fa8c0");
      bloom(b, g, 0.02, top + 0.2, 0.18, 0.05, pick(["#f08a7a", "#fff4ea", "#b79ad8"], 4));
      break;
    case 1: { // Ajedrez a medio jugar.
      b.soft(g, 0, top - 0.04, 0, f.w * 0.94, 0.08, f.d * 0.94, wood.top, 0.035);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.taper(g, sx * f.w * 0.38, (top - 0.08) / 2, sz * f.d * 0.38, 0.03, 0.05, top - 0.08, wood.dark, 8);
      const cell = 0.085;
      b.soft(g, 0, top + 0.012, 0.18, cell * 6 + 0.06, 0.024, cell * 6 + 0.06, wood.dark, 0.01);
      for (let x = 0; x < 6; x++) for (let z = 0; z < 6; z++) if ((x + z) % 2) b.flat(g, (x - 2.5) * cell, top + 0.027, 0.18 + (z - 2.5) * cell, cell, cell, "#f4e4c2");
      ([[0, 0, 0], [2, 1, 0], [4, 0, 0], [1, 5, 1], [3, 4, 1], [5, 5, 1], [2, 3, 1]] as const).forEach(([x, z, team]) => {
        const color = team ? CREAM : "#7a4a34";
        b.taper(g, (x - 2.5) * cell, top + 0.06, 0.18 + (z - 2.5) * cell, 0.028, 0.012, 0.07, color, 8);
        b.sphere(g, (x - 2.5) * cell, top + 0.105, 0.18 + (z - 2.5) * cell, 0.02, color);
      });
      break;
    }
    case 2: // Reunión: planos extendidos y maqueta del edificio.
      b.taper(g, 0, top - 0.04, 0, r, r, 0.08, CREAM, 8);
      b.taper(g, 0, top - 0.1, 0, r * 0.86, r * 0.94, 0.05, wood.body, 8);
      for (const a of [0.4, 2.5, 4.6]) {
        const leg = b.taper(g, Math.cos(a) * r * 0.5, (top - 0.1) / 2, Math.sin(a) * r * 0.5, 0.028, 0.045, top - 0.1, wood.dark, 8);
        leg.rotation.z = -Math.cos(a) * 0.16;
        leg.rotation.x = Math.sin(a) * 0.16;
      }
      b.box(g, 0.02, top + 0.006, 0.17, 0.62, 0.01, 0.42, "#6d9cc4", false).rotation.y = 0.1;
      for (const [w, d, x, z] of [[0.4, 0.012, 0, 0.08], [0.4, 0.012, 0, 0.27], [0.012, 0.2, -0.19, 0.17], [0.012, 0.2, 0.05, 0.17]]) b.box(g, x, top + 0.014, z, w, 0.006, d, "#e8f3fa", false).rotation.y = 0.1;
      b.soft(g, 0.17, top + 0.11, 0.2, 0.13, 0.2, 0.13, "#f0d2a4", 0.015);
      for (let i = 0; i < 3; i++) b.box(g, 0.17, top + 0.05 + i * 0.055, 0.268, 0.09, 0.025, 0.008, "#7fb0c4", false);
      b.box(g, 0.17, top + 0.222, 0.2, 0.15, 0.025, 0.15, "#d0644a");
      break;
    default: // Merienda: tarta de zanahoria bajo campana y platos.
      b.taper(g, 0, top - 0.035, 0, r, r, 0.07, wood.top, 24);
      b.taper(g, 0, top - 0.17, 0, r * 0.99, r * 0.965, 0.2, pick(["#e9a08c", "#a5c9ba", "#efd08a"], 3), 24);
      b.taper(g, 0, top + 0.003, 0, r * 0.965, r * 0.965, 0.014, "#fff6e4", 24);
      b.taper(g, 0, top / 2 - 0.06, 0, 0.2, 0.08, top - 0.14, wood.dark);
      b.taper(g, 0, top + 0.045, 0.16, 0.07, 0.2, 0.06, "#cfe0e2", 18);
      b.taper(g, 0, top + 0.13, 0.16, 0.16, 0.155, 0.11, "#d99a55", 18);
      b.taper(g, 0, top + 0.195, 0.16, 0.165, 0.15, 0.035, "#fff8ec", 18);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        b.sphere(g, Math.cos(a) * 0.1, top + 0.225, 0.16 + Math.sin(a) * 0.1, 0.025, "#ec7f3b");
      }
      b.taper(g, 0.36, top + 0.018, 0.16, 0.06, 0.1, 0.02, "#fff8ec", 16);
      b.taper(g, -0.35, top + 0.018, 0.2, 0.06, 0.1, 0.02, "#fff8ec", 16);
  }
};

const sofa: Build = (b, g, f, { roll, pick }) => {
  const c = pick(FABRICS, 1);
  const { w, d } = f;
  const arm = 0.24;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.taper(g, sx * (w / 2 - 0.16), 0.06, sz * (d / 2 - 0.12), 0.028, 0.042, 0.12, "#7d5535", 8);
  b.soft(g, 0, 0.25, 0, w - 0.05, 0.28, d - 0.04, c.dark, 0.07);
  // Respaldo por módulos y brazos gordos.
  const seats = w > 2.2 ? 3 : 2;
  const inner = w - arm * 2 + 0.04;
  const seatW = inner / seats;
  const curved = roll(2) < 0.5;
  for (let i = 0; i < seats; i++) {
    const x = -inner / 2 + seatW * (i + 0.5);
    b.soft(g, x, 0.43, 0.08, seatW - 0.02, 0.18, d - 0.26, c.light, 0.07);
    const tall = curved && i === 1 ? 0.56 : 0.48;
    b.soft(g, x, 0.4 + tall / 2, -d / 2 + 0.15, seatW - 0.015, tall, 0.25, c.main, 0.1);
    b.sphere(g, x, 0.42 + tall / 2, -d / 2 + 0.275, 0.022, c.dark);
  }
  for (const sx of [-1, 1]) {
    b.soft(g, sx * (w / 2 - arm / 2), 0.42, 0, arm, 0.5, d, c.main, 0.1);
    const roller = b.cylinder(g, sx * (w / 2 - arm / 2), 0.62, 0.005, 0.125, d - 0.02, c.main);
    roller.rotation.x = Math.PI / 2;
    const cap = b.cylinder(g, sx * (w / 2 - arm / 2), 0.62, d / 2 - 0.004, 0.085, 0.025, c.accent);
    cap.rotation.x = Math.PI / 2;
  }
  // Quién se sienta aquí: cojines, manta, gato o libro olvidado.
  const pillow = (x: number, color: string, turn: number) => {
    const p = b.soft(g, x, 0.66, -0.03, 0.34, 0.33, 0.13, color, 0.06);
    p.rotation.set(-0.3, 0, turn);
  };
  pillow(-w / 2 + 0.46, c.accent, 0.2);
  const story = Math.floor(roll(3) * 4);
  if (story !== 1) pillow(w / 2 - 0.47, CREAM, -0.25);
  if (story === 0) { // Manta de cuadros sobre el brazo.
    b.soft(g, w / 2 - arm / 2, 0.6, 0.08, 0.3, 0.32, 0.36, "#e8dcc0", 0.12);
    for (const z of [-0.03, 0.08, 0.19]) b.soft(g, w / 2 - arm / 2, 0.601, z, 0.308, 0.328, 0.035, "#d0644a", 0.016);
  } else if (story === 1) { // Gato hecho un ovillo.
    const fur = pick(["#e6a35c", "#6d6a70", "#fbf3e6"], 4);
    const cx = w / 2 - 0.62;
    b.sphere(g, cx, 0.6, 0.1, 0.19, fur, 0.62);
    b.sphere(g, cx - 0.15, 0.65, 0.18, 0.1, fur, 0.9);
    for (const s of [-1, 1]) b.taper(g, cx - 0.15 + s * 0.05, 0.745, 0.17, 0.034, 0.002, 0.06, fur, 6);
    b.hoop(g, cx, 0.56, 0.12, 0.17, 0.035, fur, Math.PI).rotation.x = Math.PI / 2;
  } else if (story === 2) { // Libro abierto y taza en el brazo.
    for (const s of [-1, 1]) b.soft(g, 0.12 + s * 0.09, 0.545, 0.16, 0.18, 0.025, 0.24, "#fff8e6", 0.01).rotation.z = s * 0.16;
    b.box(g, 0.12, 0.53, 0.16, 0.38, 0.012, 0.26, "#7b5ea0");
    b.taper(g, -w / 2 + arm / 2, 0.795, 0.12, 0.045, 0.055, 0.1, CREAM);
    b.cylinder(g, -w / 2 + arm / 2, 0.846, 0.12, 0.045, 0.006, "#6b4226");
  } else { // Ovillo de lana con las agujas y la bufanda a medias.
    const wool = pick(["#e2806a", "#f0c668", "#7fa8d0"], 5);
    b.sphere(g, 0.24, 0.62, 0.12, 0.11, wool);
    b.hoop(g, 0.24, 0.62, 0.12, 0.108, 0.012, CREAM).rotation.y = 0.6;
    for (const s of [-1, 1]) b.taper(g, 0.24 + s * 0.05, 0.75, 0.1, 0.009, 0.012, 0.3, "#a8714a", 6).rotation.z = s * 0.5;
    b.soft(g, -0.08, 0.535, 0.16, 0.4, 0.03, 0.17, wool, 0.012).rotation.y = 0.2;
    for (const x of [-0.18, -0.06, 0.06]) b.box(g, x, 0.555, 0.16 - x * 0.2, 0.035, 0.01, 0.165, CREAM, false).rotation.y = 0.2;
  }
};

const shelf: Build = (b, g, f, { roll, pick }) => {
  // Armazón hueco de verdad: antes el cuerpo macizo tapaba los libros.
  const wood = pick(WOODS, 1);
  const { w, d, h } = f;
  const t = 0.06;
  for (const sx of [-1, 1]) b.soft(g, sx * (w / 2 - t / 2), h / 2, 0, t, h, d, wood.body, 0.02);
  b.box(g, 0, h / 2, -d / 2 + 0.02, w - t, h - 0.04, 0.03, wood.dark);
  b.soft(g, 0, h, 0, w + 0.06, 0.07, d + 0.05, wood.top, 0.025);
  b.soft(g, 0, 0.05, 0, w - 0.02, 0.1, d - 0.03, wood.body, 0.02);
  const rows = 4;
  const gap = (h - 0.13) / rows;
  const inner = w - t * 2 - 0.02;
  const special = Math.floor(roll(2) * rows);
  for (let i = 0; i < rows; i++) {
    const y = 0.11 + i * gap;
    if (i > 0) b.box(g, 0, y - 0.015, 0.01, inner + 0.02, 0.035, d - 0.05, wood.top);
    // Una balda es para recuerdos; las demás, libros de tamaños distintos.
    if (i === special) {
      const motif = Math.floor(roll(3) * 3);
      if (motif === 0) {
        b.taper(g, -inner * 0.26, y + 0.07, 0.04, 0.06, 0.08, 0.13, "#e08a6a");
        b.sphere(g, -inner * 0.26, y + 0.18, 0.04, 0.095, "#7da05a", 0.85);
        b.taper(g, inner * 0.22, y + 0.09, 0.04, 0.05, 0.07, 0.13, "#e9bd4f");
        b.taper(g, inner * 0.22, y + 0.02, 0.04, 0.07, 0.05, 0.03, wood.dark);
        for (const s of [-1, 1]) b.hoop(g, inner * 0.22 + s * 0.075, y + 0.1, 0.04, 0.03, 0.01, "#e9bd4f");
      } else if (motif === 1) {
        b.soft(g, -inner * 0.2, y + 0.1, 0.04, 0.32, 0.19, 0.17, "#c9573f", 0.035);
        for (const s of [-1, 1]) b.cylinder(g, -inner * 0.2 + s * 0.08, y + 0.1, 0.128, 0.05, 0.012, CREAM).rotation.x = Math.PI / 2;
        b.sphere(g, inner * 0.28, y + 0.075, 0.04, 0.075, "#8fb0cf");
      } else {
        b.soft(g, 0, y + 0.1, 0.03, 0.42, 0.19, 0.2, "#d9b683", 0.02);
        b.box(g, 0, y + 0.11, 0.134, 0.15, 0.07, 0.008, CREAM, false);
      }
      continue;
    }
    let x = -inner / 2;
    const stop = inner / 2 - (roll(30 + i) < 0.45 ? 0.2 : 0.02);
    for (let k = 0; x < stop - 0.05; k++) {
      const bw = 0.055 + roll(40 + i * 17 + k) * 0.05;
      const bh = gap * (0.58 + roll(140 + i * 17 + k) * 0.24);
      const book = b.box(g, x + bw / 2, y + bh / 2 + 0.003, 0.03, bw * 0.9, bh, d * 0.62, BOOKS[Math.floor(roll(240 + i * 17 + k) * BOOKS.length)]);
      if (x + bw * 2 > stop && stop < inner / 2 - 0.1) { book.rotation.z = 0.22; book.position.x += 0.035; }
      x += bw;
    }
  }
  // Copete: plantita colgante, cajas o reloj.
  const crest = Math.floor(roll(4) * 3);
  if (crest === 0) {
    b.taper(g, -w * 0.22, h + 0.1, 0, 0.075, 0.1, 0.14, CREAM);
    for (const [x, y, z] of [[-0.2, 0.2, 0], [-0.3, 0.17, 0.08], [-0.13, 0.17, 0.09], [-0.31, 0.03, 0.19], [-0.3, -0.12, 0.2]]) b.sphere(g, x * w, h + y, z, 0.075, "#7ba85c", 0.75);
  } else if (crest === 1) {
    b.soft(g, w * 0.16, h + 0.12, 0, 0.4, 0.17, 0.26, "#8fb0a4", 0.02);
    b.soft(g, w * 0.13, h + 0.265, 0, 0.3, 0.12, 0.22, "#e6b06a", 0.02).rotation.y = 0.2;
  } else {
    b.soft(g, 0, h + 0.14, 0, 0.24, 0.21, 0.1, wood.dark, 0.05);
    b.cylinder(g, 0, h + 0.15, 0.055, 0.08, 0.012, "#fff8e6").rotation.x = Math.PI / 2;
    b.box(g, 0, h + 0.175, 0.064, 0.012, 0.055, 0.006, INK, false);
    b.box(g, 0.02, h + 0.15, 0.064, 0.045, 0.012, 0.006, INK, false);
  }
};

const cabinet: Build = (b, g, f, { roll, pick }) => {
  const { w, d, h } = f;
  if (f.variant === 3) {
    // Armario de metales (clase D): chapa plateada, remaches, rombo y virutas.
    b.soft(g, 0, h / 2, 0, w, h, d, "#c3cad0", 0.035);
    b.box(g, 0, 0.05, 0, w - 0.06, 0.1, d + 0.012, "#6f7880");
    for (const sx of [-1, 1]) {
      b.soft(g, sx * w * 0.24, h * 0.54, d / 2 + 0.008, w * 0.45, h * 0.8, 0.03, "#dfe5e9", 0.012);
      b.box(g, sx * 0.04, h * 0.55, d / 2 + 0.04, 0.025, 0.2, 0.03, "#7b858d");
      for (const y of [0.2, 0.88]) b.sphere(g, sx * w * 0.4, h * y, d / 2 + 0.02, 0.022, "#7b858d");
    }
    const sign = b.box(g, w * 0.24, h * 0.72, d / 2 + 0.03, 0.18, 0.18, 0.012, "#e3a008");
    sign.rotation.z = Math.PI / 4;
    for (let i = 0; i < 3; i++) b.soft(g, -w * 0.18 + (i % 2) * 0.1, h + 0.045 + (i === 2 ? 0.085 : 0), i === 2 ? 0 : 0.05 - i * 0.14, 0.27, 0.08, 0.13, i % 2 ? "#eef2f4" : "#d2d9de", 0.02);
    b.taper(g, w * 0.28, h + 0.1, 0.02, 0.095, 0.095, 0.2, "#9aa5ad");
    b.sphere(g, w * 0.28, h + 0.2, 0.02, 0.085, "#e6ecef", 0.5);
    return;
  }
  const paint = pick([
    { body: "#8fae9f", face: "#a9c4b6" }, { body: "#c9ab7c", face: "#dcc297" },
    { body: "#8c9ab8", face: "#a7b4cf" }, { body: "#cf8a70", face: "#e0a58e" }, { body: "#a49a8b", face: "#bcb3a4" },
  ], 1);
  b.soft(g, 0, h / 2, 0, w, h, d, paint.body, 0.04);
  b.box(g, 0, 0.035, 0, w - 0.08, 0.07, d - 0.06, INK);
  const drawers = h > 1 ? 3 : 2;
  const step = (h - 0.12) / drawers;
  const open = roll(2) < 0.4 ? drawers - 1 : -1;
  for (let i = 0; i < drawers; i++) {
    const y = 0.09 + step * (i + 0.5);
    const out = i === open ? 0.17 : 0;
    if (out) {
      // Cajón a medio cerrar con carpetas asomando.
      b.box(g, 0, y - 0.03, d / 2 + out / 2, w - 0.14, step * 0.65, out, paint.body);
      for (let k = 0; k < 4; k++) b.box(g, -w * 0.26 + k * w * 0.17, y + step * 0.28, d / 2 + 0.05 + (k % 2) * 0.05, w * 0.15, step * 0.3, 0.014, ["#f3e4b8", "#e9a48a", "#a9cbb8", "#f7f0dc"][k]);
    }
    b.soft(g, 0, y, d / 2 + 0.014 + out, w - 0.09, step - 0.035, 0.04, paint.face, 0.016);
    b.soft(g, 0, y - 0.03, d / 2 + 0.046 + out, w * 0.3, 0.035, 0.035, "#e6c069", 0.014);
    b.box(g, 0, y + step * 0.24, d / 2 + 0.036 + out, w * 0.24, 0.06, 0.008, CREAM, false);
  }
  const top = Math.floor(roll(3) * 4);
  if (top === 0) { // Radio.
    b.soft(g, 0, h + 0.12, 0, 0.38, 0.23, 0.17, "#d0644a", 0.05);
    b.cylinder(g, -0.08, h + 0.12, 0.09, 0.07, 0.012, "#f7e6c4").rotation.x = Math.PI / 2;
    for (const y of [0.09, 0.15]) b.sphere(g, 0.1, h + y, 0.09, 0.022, "#f7e6c4");
    b.box(g, 0.13, h + 0.33, -0.03, 0.012, 0.24, 0.012, "#aab0b4").rotation.z = -0.4;
  } else if (top === 1) { // Pecera.
    b.sphere(g, 0, h + 0.15, 0, 0.17, "#a9dbe2", 0.86);
    b.taper(g, 0, h + 0.275, 0, 0.1, 0.12, 0.03, "#d6f0f2");
    b.sphere(g, 0.07, h + 0.15, 0.13, 0.05, "#f08a3c", 0.75);
    b.taper(g, 0, h + 0.015, 0, 0.12, 0.1, 0.03, "#d9b683");
  } else if (top === 2) { // Cactus con flor.
    b.taper(g, 0, h + 0.07, 0, 0.08, 0.11, 0.14, "#e08a6a");
    b.sphere(g, 0, h + 0.22, 0, 0.09, "#6f9c5e", 1.4);
    b.sphere(g, 0.1, h + 0.22, 0, 0.045, "#7fae6c", 1.3);
    b.sphere(g, 0, h + 0.355, 0.01, 0.035, "#f59ab0");
  } else { // Bandejas de correo.
    for (let i = 0; i < 3; i++) {
      b.soft(g, 0, h + 0.03 + i * 0.09, 0, 0.36, 0.025, 0.26, INK, 0.008);
      b.box(g, 0.01, h + 0.055 + i * 0.09, 0, 0.3, 0.022, 0.21, i % 2 ? "#f7e3b0" : "#fffaf0").rotation.y = 0.06 * (i - 1);
      if (i < 2) for (const s of [-1, 1]) b.box(g, s * 0.165, h + 0.075 + i * 0.09, -0.1, 0.015, 0.08, 0.015, INK);
    }
  }
};

const lamp: Build = (b, g, _f, { roll, pick }) => {
  b.flat(g, 0, 0.034, 0, 1.9, 1.9, "#ffd985", 0.13);
  const shade = pick(["#f2c66e", "#e98f73", "#9cc4b2", "#f7ecd2", "#c9a3cf"], 1);
  switch (Math.floor(roll(2) * 3)) {
    case 0: // Pantalla cónica plisada.
      b.taper(g, 0, 0.035, 0, 0.18, 0.14, 0.07, "#6b4a33", 18);
      b.cylinder(g, 0, 0.55, 0, 0.022, 1.0, "#8a6040");
      b.taper(g, 0, 1.16, 0, 0.25, 0.14, 0.27, shade, 12);
      b.taper(g, 0, 1.02, 0, 0.255, 0.255, 0.025, CREAM, 12);
      b.sphere(g, 0, 1.03, 0, 0.09, "#fff1c2");
      break;
    case 1: // Trípode con globo de papel.
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        const leg = b.taper(g, Math.cos(a) * 0.1, 0.45, Math.sin(a) * 0.1, 0.018, 0.026, 0.92, "#a8714a", 6);
        leg.rotation.z = Math.cos(a) * 0.17;
        leg.rotation.x = -Math.sin(a) * 0.17;
      }
      b.sphere(g, 0, 1.08, 0, 0.23, "#fff0c4", 0.92);
      for (const y of [-0.1, 0, 0.1]) b.hoop(g, 0, 1.08 + y, 0, Math.sqrt(0.0529 - y * y * 1.18), 0.008, shade).rotation.x = Math.PI / 2;
      break;
    default: // De arco, con campana.
      b.taper(g, -0.1, 0.035, 0, 0.15, 0.12, 0.07, "#f4ead6", 18);
      b.cylinder(g, -0.1, 0.55, 0, 0.02, 1.0, "#d9a94e");
      b.hoop(g, 0.05, 1.05, 0, 0.15, 0.02, "#d9a94e", Math.PI);
      b.taper(g, 0.2, 0.96, 0, 0.17, 0.05, 0.17, shade, 16);
      b.sphere(g, 0.2, 0.87, 0, 0.075, "#fff1c2");
  }
};

const plant: Build = (b, g, f, { roll, pick }) => {
  const pot = pick(["#d07f5e", "#f1e4ca", "#7fa8a0", "#e0b35a", "#a9849f"], 1);
  const rim = pick(["#fff3dc", "#b9684a", "#5f857e"], 2);
  if (f.variant % 4 === 0) { // Maceta de sobremesa.
    b.taper(g, 0, 0.08, 0, 0.09, 0.125, 0.16, pot);
    b.taper(g, 0, 0.165, 0, 0.135, 0.135, 0.03, rim);
    if (roll(3) < 0.5) {
      b.sphere(g, 0, 0.27, 0, 0.1, "#6f9c5e", 1.15);
      for (const a of [0, 2.1, 4.2]) b.sphere(g, Math.cos(a) * 0.08, 0.25, Math.sin(a) * 0.08, 0.055, "#8ab873", 1.1);
      bloom(b, g, 0.02, 0.39, 0.02, 0.032, "#f59ab0");
    } else {
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const leaf = b.taper(g, Math.cos(a) * 0.06, 0.25, Math.sin(a) * 0.06, 0.034, 0.003, 0.2, i % 2 ? "#7fae6c" : "#5f8f58", 5);
        leaf.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
      }
    }
    return;
  }
  // Plantas de esquina: cuatro especies de silueta muy distinta.
  b.taper(g, 0, 0.21, 0, 0.19, 0.27, 0.42, pot, 18);
  b.taper(g, 0, 0.42, 0, 0.29, 0.29, 0.06, rim, 18);
  b.taper(g, 0, 0.452, 0, 0.25, 0.25, 0.012, "#5b4130", 18);
  const leafy = (x: number, y: number, z: number, len: number, wide: number, turn: number, tilt: number, color: string) => {
    const leaf = b.sphere(g, x, y, z, 0.06, color);
    leaf.scale.set(wide, 0.035, len);
    leaf.rotation.set(tilt, turn, 0, "YXZ");
  };
  const greens = ["#5f8f4f", "#76a65c", "#4f7f4a", "#8dba6e"];
  switch (Math.floor(roll(3) * 4)) {
    case 0: // Monstera: hojas anchas que salen en abanico.
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        const y = 0.72 + i * 0.09;
        const r = 0.34 - i * 0.02;
        const stem = b.taper(g, Math.cos(a) * r * 0.4, (0.45 + y) / 2, Math.sin(a) * r * 0.4, 0.014, 0.012, y - 0.4, "#6f8a4a", 5);
        stem.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
        leafy(Math.cos(a) * r, y, Math.sin(a) * r, 0.42, 0.32, Math.PI / 2 - a, 0.35, greens[i % 4]);
      }
      break;
    case 1: // Palmera de interior.
      for (let i = 0; i < 4; i++) b.taper(g, 0, 0.54 + i * 0.17, 0, 0.075, 0.055, 0.18, i % 2 ? "#a67c4e" : "#8f673f", 10);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        leafy(Math.cos(a) * 0.2, 1.21, Math.sin(a) * 0.2, 0.42, 0.13, Math.PI / 2 - a, -0.35, greens[i % 2]);
        leafy(Math.cos(a) * 0.45, 1.16, Math.sin(a) * 0.45, 0.34, 0.1, Math.PI / 2 - a, 0.65, greens[1 + (i % 2) * 2]);
      }
      break;
    case 2: // Naranjo podado con frutos.
      b.taper(g, 0, 0.75, 0, 0.045, 0.035, 0.62, "#7d5a3a", 8);
      b.sphere(g, 0, 1.28, 0, 0.36, "#5f8f4f");
      b.sphere(g, 0.12, 1.42, 0.1, 0.26, "#76a65c");
      b.sphere(g, -0.16, 1.2, 0.14, 0.24, "#6a9a55");
      for (const [x, y, z] of [[0.3, 1.3, 0.2], [0.05, 1.18, 0.37], [-0.2, 1.42, 0.22], [0.33, 1.5, -0.02], [-0.05, 1.62, 0.14], [0.3, 1.1, 0.12]]) b.sphere(g, x, y, z, 0.06, "#f09a3e");
      break;
    default: // Lengua de suegra con borde claro.
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        const r = 0.05 + (i % 3) * 0.055;
        const h = 0.95 - (i % 4) * 0.14;
        for (const [k, color] of [[1, "#d9d98a"], [0.68, greens[i % 3]]] as const) {
          const blade = b.taper(g, Math.cos(a) * r, 0.44 + h / 2, Math.sin(a) * r, 0.062 * k, 0.012 * k, h * (k === 1 ? 1 : 0.97), color, 6);
          blade.scale.z = k === 1 ? 0.45 : 0.85;
          blade.rotation.set(Math.sin(a) * 0.17, 0, -Math.cos(a) * 0.17);
        }
      }
  }
};

const mug: Build = (b, g, _f, { roll, pick }) => {
  const cup = pick(["#f5ead4", "#7fa396", "#e28a6e", "#f0c668", "#8f9cc4", "#e9a8b4"], 1);
  b.taper(g, 0, 0.01, 0, 0.09, 0.12, 0.02, CREAM);
  b.taper(g, 0, 0.082, 0, 0.066, 0.082, 0.125, cup);
  b.cylinder(g, 0, 0.143, 0, 0.068, 0.008, roll(2) < 0.7 ? "#5b3a24" : "#9bb86a");
  b.hoop(g, 0.09, 0.085, 0, 0.036, 0.012, cup);
  if (roll(3) < 0.6) { // La zanahoria del café, costumbre de la casa.
    b.taper(g, 0.01, 0.2, 0.0, 0.012, 0.036, 0.17, "#ee8434", 8).rotation.z = 0.3;
    for (const s of [-1, 0, 1]) b.taper(g, -0.026 + s * 0.02, 0.315, s * 0.014, 0.012, 0.003, 0.08, "#7bab55", 5).rotation.z = 0.3 - s * 0.35;
  } else {
    b.box(g, 0.02, 0.19, 0, 0.012, 0.13, 0.012, "#c9ced3").rotation.z = -0.35;
  }
};

const papers: Build = (b, g, _f, { roll, pick }) => {
  if (roll(1) < 0.55) { // Pila con pisapapeles.
    for (let i = 0; i < 4; i++) b.box(g, (i % 2) * 0.012, 0.012 + i * 0.022, 0, 0.29, 0.02, 0.23, i % 2 ? "#fffaf0" : "#efe3cb").rotation.y = (i - 1.5) * 0.09;
    b.box(g, -0.07, 0.092, -0.03, 0.09, 0.008, 0.09, pick(["#f7dc6b", "#f2a0a0", "#a8d8b0"], 2), false);
    b.sphere(g, 0.07, 0.105, 0.04, 0.04, pick(["#7fa8d0", "#d0644a", "#7fae6c"], 3), 0.8);
  } else { // Cuaderno abierto con lápiz.
    b.soft(g, 0, 0.012, 0, 0.34, 0.02, 0.24, pick(["#c9573f", "#5f8f8a", "#8b6fae"], 2), 0.008);
    for (const s of [-1, 1]) b.box(g, s * 0.08, 0.027, 0, 0.15, 0.014, 0.21, "#fffaf0").rotation.z = s * 0.05;
    for (let i = 0; i < 3; i++) b.box(g, 0.08, 0.041, -0.05 + i * 0.045, 0.1, 0.003, 0.008, "#a9b8c4", false);
    b.taper(g, -0.05, 0.048, 0.02, 0.009, 0.009, 0.18, "#f2b233", 6).rotation.set(Math.PI / 2, 0, 0.6);
  }
};

const boxes: Build = (b, g, _f, { roll, pick }) => {
  const card = pick(["#cda06b", "#bd8d59", "#d9b683"], 1);
  const tape = pick(["#f3e4c4", "#e9a48a", "#a9cbb8"], 2);
  b.soft(g, 0, 0.19, 0, 0.52, 0.38, 0.42, card, 0.015);
  b.box(g, 0, 0.19, 0, 0.1, 0.384, 0.424, tape);
  b.box(g, 0.15, 0.13, 0.213, 0.12, 0.08, 0.006, CREAM, false);
  if (roll(3) < 0.5) { // Caja abierta: mudanza con peluche o cachivaches.
    b.soft(g, 0.02, 0.5, 0, 0.42, 0.24, 0.35, "#dcbc8c", 0.012);
    b.box(g, 0.02, 0.615, 0, 0.37, 0.02, 0.3, "#8a6643");
    for (const s of [-1, 1]) b.box(g, 0.02 + s * 0.255, 0.6, 0, 0.13, 0.014, 0.34, "#e6cba0").rotation.z = -s * 0.5;
    if (roll(4) < 0.5) {
      b.sphere(g, 0.02, 0.68, 0, 0.1, "#b98a5e");
      for (const s of [-1, 1]) b.sphere(g, 0.02 + s * 0.075, 0.76, 0, 0.04, "#b98a5e");
      b.sphere(g, 0.02, 0.665, 0.085, 0.042, "#f0dcc0");
      for (const s of [-1, 1]) b.sphere(g, 0.02 + s * 0.038, 0.705, 0.088, 0.014, INK);
    } else {
      b.taper(g, -0.06, 0.7, 0.03, 0.03, 0.03, 0.26, "#7fa8d0", 8).rotation.z = 0.25;
      b.taper(g, 0.06, 0.69, -0.04, 0.03, 0.03, 0.24, "#f5ead4", 8).rotation.z = -0.2;
      b.sphere(g, 0.1, 0.66, 0.08, 0.055, "#e2674a");
    }
  } else { // Dos bultos atados, el de arriba torcido.
    const upper = b.soft(g, 0.03, 0.51, -0.01, 0.4, 0.26, 0.34, "#d9b683", 0.015);
    upper.rotation.y = 0.28;
    b.box(g, 0.03, 0.51, -0.01, 0.41, 0.266, 0.03, "#c9573f").rotation.y = 0.28;
    b.box(g, 0.03, 0.51, -0.01, 0.03, 0.266, 0.35, "#c9573f").rotation.y = 0.28;
    for (const s of [-1, 1]) b.sphere(g, 0.03 + s * 0.045, 0.665, -0.01, 0.045, "#c9573f", 0.6);
  }
};

const cooler: Build = (b, g, f, { roll, pick }) => {
  const { w, d } = f;
  const body = pick(["#eee6d2", "#a9c9c4", "#e9b29c", "#c9d2e0"], 1);
  b.soft(g, 0, 0.43, 0, w * 0.84, 0.86, d * 0.8, body, 0.05);
  b.soft(g, 0, 0.87, 0, w * 0.88, 0.06, d * 0.84, CREAM, 0.025);
  // Nicho con grifos de agua fría y caliente, y bandeja.
  b.soft(g, 0, 0.64, d * 0.4 - 0.008, w * 0.62, 0.26, 0.03, "#5d7478", 0.012);
  b.box(g, -0.07, 0.7, d * 0.44, 0.045, 0.06, 0.06, "#4f93c4");
  b.box(g, 0.07, 0.7, d * 0.44, 0.045, 0.06, 0.06, "#d9573f");
  b.soft(g, 0, 0.51, d * 0.45, w * 0.55, 0.03, 0.1, "#8fa3a4", 0.01);
  b.taper(g, -0.07, 0.565, d * 0.45, 0.025, 0.033, 0.07, "#fffaf0", 10);
  // Bidón con hombros, nivel de agua y burbujas.
  b.taper(g, 0, 0.93, 0, 0.08, 0.07, 0.08, "#7fb6c4");
  b.taper(g, 0, 1.01, 0, 0.08, w * 0.31, 0.1, "#8fcadb", 16);
  b.taper(g, 0, 1.2, 0, w * 0.31, w * 0.31, 0.28, "#8fcadb", 16);
  b.taper(g, 0, 1.4, 0, w * 0.31, w * 0.29, 0.12, "#d3eef3", 16);
  for (const y of [1.12, 1.27]) b.hoop(g, 0, y, 0, w * 0.312, 0.012, "#b9e2ec").rotation.x = Math.PI / 2;
  b.sphere(g, 0.1, 1.2, w * 0.27, 0.026, "#effbfd");
  b.sphere(g, 0.05, 1.33, w * 0.29, 0.019, "#effbfd");
  // Vasos apilados o nota con un dibujo.
  if (roll(2) < 0.5) for (let i = 0; i < 4; i++) b.taper(g, w * 0.46, 0.5 + i * 0.05, 0.05, 0.035, 0.048, 0.07, i % 2 ? "#fffaf0" : "#f3d9b0", 10);
  else {
    b.box(g, 0, 0.26, d * 0.405, 0.2, 0.22, 0.008, "#fff6dc", false).rotation.z = 0.06;
    b.sphere(g, 0, 0.27, d * 0.41, 0.045, "#7fb6cf", 1.3).scale.z = 0.02;
  }
};

const printer: Build = (b, g, f, { roll, pick }) => {
  const { w, d } = f;
  const trim = pick(["#e2806a", "#6fa396", "#7f8fc0", "#e0b35a"], 1);
  // Mueble con bandejas de papel y, encima, la máquina con su escáner.
  b.soft(g, 0, 0.21, 0, w * 0.96, 0.34, d * 0.94, "#cfc3ab", 0.04);
  for (const x of [-1, 1]) b.soft(g, x * w * 0.23, 0.22, d * 0.47, w * 0.42, 0.25, 0.03, "#e6dcc6", 0.014);
  for (const x of [-1, 1]) b.soft(g, x * w * 0.23, 0.28, d * 0.49, 0.16, 0.03, 0.03, trim, 0.012);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.sphere(g, sx * w * 0.4, 0.035, sz * d * 0.36, 0.04, INK);
  b.soft(g, 0, 0.54, -0.02, w, 0.32, d * 0.92, "#f0e9da", 0.06);
  b.box(g, -w * 0.08, 0.5, d * 0.44, w * 0.62, 0.1, 0.02, "#4a4f55");
  const sheet = b.box(g, -w * 0.08, 0.485, d * 0.53, w * 0.46, 0.012, 0.24, "#fffdf6");
  sheet.rotation.x = 0.18;
  b.box(g, -w * 0.12, 0.497, d * 0.54, w * 0.26, 0.008, 0.07, trim, false).rotation.x = 0.18;
  // Tapa del escáner entreabierta o alimentador cargado.
  if (roll(2) < 0.5) {
    b.box(g, -w * 0.08, 0.705, -0.02, w * 0.74, 0.012, d * 0.62, "#9fd8d2", false);
    const lid = b.soft(g, -w * 0.08, 0.86, -d * 0.28, w * 0.78, 0.05, d * 0.66, "#e2d8c2", 0.02);
    lid.rotation.x = -0.6;
  } else {
    b.soft(g, -w * 0.08, 0.745, -0.04, w * 0.78, 0.09, d * 0.7, "#e2d8c2", 0.035);
    for (let i = 0; i < 3; i++) b.box(g, -w * 0.08, 0.83 + i * 0.012, -0.1, w * 0.42, 0.008, 0.3, i % 2 ? "#fffdf6" : "#f0e2c4").rotation.x = -0.18;
  }
  const panel = b.soft(g, w * 0.38, 0.75, d * 0.2, 0.2, 0.05, 0.26, trim, 0.02);
  panel.rotation.x = 0.35;
  b.box(g, w * 0.38, 0.785, d * 0.17, 0.13, 0.01, 0.1, "#bfeadb", false).rotation.x = 0.35;
  b.sphere(g, w * 0.36, 0.765, d * 0.29, 0.018, "#e2543f");
  b.sphere(g, w * 0.41, 0.765, d * 0.29, 0.018, "#6fc48a");
  // Señal eléctrica C: cable y enchufe amarillo.
  b.box(g, w * 0.5, 0.34, d * 0.5, 0.035, 0.5, 0.035, "#2a2a2a");
  b.soft(g, w * 0.5, 0.075, d * 0.56, 0.15, 0.1, 0.09, "#f0cb45", 0.025);
  for (const s of [-1, 1]) b.box(g, w * 0.5 + s * 0.03, 0.075, d * 0.56 + 0.06, 0.016, 0.03, 0.05, "#8d9296");
};

const rack: Build = (b, g, f, { roll, pick }) => {
  const { w, d, h } = f;
  const shell = pick(["#48505c", "#5b4f63", "#3f5a5c", "#5e564c"], 1);
  const glow = pick(["#79e0a5", "#8fd3f0", "#ffb86b"], 2);
  b.soft(g, 0, h / 2 + 0.02, 0, w, h - 0.04, d, shell, 0.045);
  b.box(g, 0, h * 0.5, d / 2 + 0.004, w - 0.12, h - 0.2, 0.02, "#23272d");
  const units = 6;
  const step = (h - 0.26) / units;
  const odd = Math.floor(roll(3) * units);
  for (let i = 0; i < units; i++) {
    const y = 0.13 + step * (i + 0.5);
    b.soft(g, 0, y, d / 2 + 0.022, w - 0.16, step - 0.03, 0.035, i === odd ? "#d9d2c2" : i % 2 ? "#7b8592" : "#66707d", 0.012);
    // Cada bandeja hace algo distinto: rejilla, discos o luces.
    const kind = Math.floor(roll(10 + i) * 3);
    for (let k = 0; k < 4; k++) {
      const x = -w * 0.3 + k * 0.09;
      if (kind === 0) b.box(g, x, y, d / 2 + 0.042, 0.045, step * 0.45, 0.008, "#2d323a", false);
      else if (kind === 1) b.cylinder(g, x, y, d / 2 + 0.042, 0.03, 0.01, "#2d323a").rotation.x = Math.PI / 2;
      else b.sphere(g, x, y, d / 2 + 0.042, 0.018, k % 2 ? glow : "#ffd34d");
    }
    b.sphere(g, w * 0.3, y, d / 2 + 0.045, 0.028, i % 3 === 0 ? "#ff8f6b" : glow);
    b.sphere(g, w * 0.22, y, d / 2 + 0.043, 0.018, "#ffe08a");
  }
  // Trasera y lateral: el rack puede quedar de espaldas a la cámara.
  b.soft(g, 0, h * 0.52, -d / 2 - 0.008, w - 0.14, h - 0.26, 0.03, "#7b8592", 0.012);
  for (let i = 0; i < 7; i++) b.box(g, -w * 0.13, h * 0.26 + i * h * 0.085, -d / 2 - 0.027, w * 0.44, 0.032, 0.008, "#2d323a", false);
  ["#e2674a", "#f0cb45", "#4f93c4", "#79c08a"].forEach((color, i) => {
    const y = h * (0.78 - i * 0.12);
    b.cylinder(g, w * (0.2 + i * 0.045), y / 2 + 0.06, -d / 2 - 0.045, 0.02, y - 0.1, color);
    b.box(g, w * (0.2 + i * 0.045), y, -d / 2 - 0.04, 0.04, 0.05, 0.04, "#2a2a2a");
    b.sphere(g, w * (0.2 + i * 0.045), y + 0.07, -d / 2 - 0.028, 0.02, glow);
  });
  for (let i = 0; i < 5; i++) b.box(g, -w / 2 - 0.006, h * 0.5 + i * h * 0.075, 0, 0.014, 0.035, d * 0.55, "#23272d", false);
  b.soft(g, -w / 2 - 0.008, h * 0.3, 0.06, 0.02, 0.2, 0.26, "#fff3c4", 0.008);
  b.box(g, -w / 2 - 0.02, h * 0.3, 0.06, 0.008, 0.05, 0.16, "#e2674a", false);
  // Señal eléctrica C: mazo de cables de colores por el lateral y enchufe.
  ["#e2674a", "#f0cb45", "#4f93c4"].forEach((color, i) => {
    b.cylinder(g, w / 2 + 0.022, h * 0.48, -d * 0.18 + i * 0.12, 0.022, h * (0.62 - i * 0.1), color);
    b.sphere(g, w / 2 + 0.022, h * 0.48 + h * (0.31 - i * 0.05), -d * 0.18 + i * 0.12, 0.035, "#2a2a2a");
  });
  b.soft(g, w / 2 + 0.06, 0.07, 0.05, 0.11, 0.1, 0.32, "#f0cb45", 0.025);
  // Alguien le ha cogido cariño: ventilador, cara pegada o gorro.
  const pet = Math.floor(roll(4) * 3);
  if (pet === 0) {
    b.hoop(g, 0, h + 0.17, 0, 0.13, 0.016, "#d5dadd");
    for (let i = 0; i < 3; i++) b.sphere(g, Math.cos(i * 2.1) * 0.055, h + 0.17 + Math.sin(i * 2.1) * 0.055, 0, 0.05, "#8fb0cf").scale.z = 0.03;
    b.taper(g, 0, h + 0.02, 0, 0.09, 0.05, 0.05, "#d5dadd");
  } else if (pet === 1) {
    b.box(g, 0, h - 0.045, d / 2 + 0.006, 0.36, 0.09, 0.012, "#fff3c4", false);
    for (const s of [-1, 1]) b.sphere(g, s * 0.07, h - 0.035, d / 2 + 0.014, 0.016, INK);
    b.box(g, 0, h - 0.062, d / 2 + 0.014, 0.06, 0.012, 0.006, INK, false);
  } else {
    b.soft(g, -0.12, h + 0.05, 0.02, 0.34, 0.1, 0.24, "#e6dcc6", 0.025);
    b.sphere(g, -0.02, h + 0.055, 0.145, 0.016, glow);
    for (const s of [-1, 1]) b.box(g, -0.12 + s * 0.12, h + 0.2, -0.06, 0.014, 0.22, 0.014, INK).rotation.z = -s * 0.2;
  }
};

const counter: Build = (b, g, f, { roll, pick }) => {
  const { w, d, h } = f;
  const paint = pick([
    { body: "#8fb0a0", face: "#abc7b8" }, { body: "#d99478", face: "#e9b29a" },
    { body: "#8c9cc0", face: "#a9b7d6" }, { body: "#e0bd72", face: "#efd398" },
  ], 1);
  b.box(g, 0, 0.04, 0, w - 0.1, 0.08, d - 0.1, INK);
  b.soft(g, 0, 0.46, 0, w, 0.78, d, paint.body, 0.035);
  b.soft(g, 0, h - 0.02, 0, w + 0.08, 0.08, d + 0.08, "#f3e6cc", 0.03);
  // Horno con ventanilla, cajones y puerta con trapo.
  const third = w / 3;
  b.soft(g, -third, 0.44, d / 2 + 0.01, third - 0.07, 0.68, 0.035, "#e9e2d2", 0.015);
  b.soft(g, -third, 0.38, d / 2 + 0.032, third - 0.24, 0.32, 0.02, "#46352c", 0.008);
  b.box(g, -third, 0.36, d / 2 + 0.044, third - 0.32, 0.12, 0.006, "#f2a04e", false);
  b.soft(g, -third, 0.6, d / 2 + 0.055, third - 0.2, 0.035, 0.035, "#8d9296", 0.014);
  for (let i = 0; i < 3; i++) b.cylinder(g, -third - 0.16 + i * 0.16, 0.71, d / 2 + 0.035, 0.032, 0.025, i ? "#e2674a" : INK).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) {
    b.soft(g, 0, 0.21 + i * 0.235, d / 2 + 0.01, third - 0.07, 0.2, 0.035, paint.face, 0.015);
    b.sphere(g, 0, 0.21 + i * 0.235, d / 2 + 0.04, 0.026, "#e8c060");
  }
  b.soft(g, third, 0.445, d / 2 + 0.01, third - 0.07, 0.67, 0.035, paint.face, 0.015);
  b.soft(g, third, 0.68, d / 2 + 0.055, 0.32, 0.03, 0.03, "#e8c060", 0.012);
  b.box(g, third + 0.03, 0.55, d / 2 + 0.07, 0.2, 0.28, 0.012, "#fff6e4");
  for (const y of [0.48, 0.55]) b.box(g, third + 0.03, y, d / 2 + 0.078, 0.2, 0.025, 0.006, "#d9573f", false);
  // Señal K: fogón con olla de aceite y sartén.
  const top = h + 0.02;
  b.soft(g, -w * 0.28, top + 0.005, -0.02, 0.56, 0.025, 0.5, "#4a4f55", 0.01);
  b.taper(g, -w * 0.28, top + 0.12, -0.08, 0.15, 0.165, 0.2, pick(["#d9573f", "#5f9c96", "#e0b35a"], 2), 18);
  b.cylinder(g, -w * 0.28, top + 0.218, -0.08, 0.145, 0.01, "#7a5420");
  for (const s of [-1, 1]) {
    b.hoop(g, -w * 0.28 + s * 0.175, top + 0.16, -0.08, 0.032, 0.012, INK).rotation.x = Math.PI / 2;
    b.sphere(g, -w * 0.28 + s * 0.05, top + 0.225, -0.06, 0.022, "#c79a45", 0.6);
  }
  b.taper(g, w * 0.22, top + 0.04, -0.1, 0.13, 0.17, 0.06, "#3d4046", 18);
  b.cylinder(g, w * 0.22, top + 0.064, -0.1, 0.145, 0.01, "#7a5420");
  b.sphere(g, w * 0.21, top + 0.07, -0.09, 0.065, "#fffaf0", 0.25);
  b.sphere(g, w * 0.21, top + 0.085, -0.09, 0.028, "#f5b13d", 0.7);
  b.soft(g, w * 0.22 + 0.27, top + 0.055, -0.1, 0.24, 0.03, 0.045, "#8a6040", 0.012);
  // Detalle del cocinero.
  const chef = Math.floor(roll(3) * 3);
  if (chef === 0) {
    b.taper(g, 0.02, top + 0.09, -0.22, 0.06, 0.07, 0.16, CREAM);
    [["#c99a5e", 0.2], ["#c9ced3", -0.05], ["#d9573f", -0.28]].forEach(([color, a], i) => {
      b.box(g, (i - 1) * 0.035 + 0.02, top + 0.24, -0.22, 0.018, 0.2, 0.018, color as string).rotation.z = a as number;
      b.sphere(g, (i - 1) * 0.06 + 0.02, top + 0.34, -0.22, 0.034, color as string, 1.2);
    });
  } else if (chef === 1) {
    b.soft(g, 0.03, top + 0.012, -0.14, 0.3, 0.025, 0.24, "#c99a5e", 0.01);
    for (let i = 0; i < 3; i++) {
      const carrot = b.taper(g, 0.0 + i * 0.05, top + 0.05, -0.15 + i * 0.02, 0.008, 0.03, 0.17, "#ee8434", 8);
      carrot.rotation.set(Math.PI / 2, 0, 0.3 * (i - 1));
      b.sphere(g, 0.0 + i * 0.07, top + 0.055, -0.25, 0.03, "#7bab55");
    }
  } else {
    [["#e2674a", 0.17], ["#f0c668", 0.14], ["#7fa396", 0.11]].forEach(([color, height], i) => {
      b.taper(g, -0.1 + i * 0.12, top + (height as number) / 2, -0.24, 0.05, 0.05, height as number, color as string);
      b.taper(g, -0.1 + i * 0.12, top + (height as number) + 0.01, -0.24, 0.045, 0.035, 0.03, "#8a6040");
    });
  }
};

const fridge: Build = (b, g, f, { roll, pick }) => {
  const { w, d, h } = f;
  const paint = pick([
    { body: "#a9cfc4", face: "#c0dfd5" }, { body: "#eba493", face: "#f5bfb0" },
    { body: "#f1e3bd", face: "#fbf1d4" }, { body: "#a9bfe0", face: "#c2d3ec" },
  ], 1);
  // Nevera retro de esquinas redondas con dos puertas.
  b.soft(g, 0, h / 2 + 0.03, 0, w, h - 0.06, d * 0.94, paint.body, 0.11);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) b.cylinder(g, sx * w * 0.36, 0.03, sz * d * 0.34, 0.035, 0.06, INK);
  b.soft(g, 0, h * 0.35, d * 0.47, w * 0.93, h * 0.55, 0.07, paint.face, 0.03);
  b.soft(g, 0, h * 0.8, d * 0.47, w * 0.93, h * 0.29, 0.07, paint.face, 0.03);
  for (const [y, len] of [[h * 0.5, 0.26], [h * 0.75, 0.15]]) b.soft(g, -w * 0.36, y, d * 0.47 + 0.06, 0.04, len, 0.05, "#e8edf0", 0.018);
  b.soft(g, w * 0.2, h * 0.86, d * 0.47 + 0.038, 0.2, 0.04, 0.012, "#e8edf0", 0.005);
  for (let i = 0; i < 6; i++) b.box(g, 0, h * 0.34 + i * h * 0.075, -d * 0.47 - 0.012, w * 0.62, 0.02, 0.02, "#5b6066", false);
  b.soft(g, 0, h * 0.16, -d * 0.47 - 0.01, w * 0.5, h * 0.16, 0.05, "#5b6066", 0.02);
  // La puerta de la oficina: dibujo, imanes, lista o foto.
  b.box(g, w * 0.08, h * 0.46, d * 0.47 + 0.04, 0.22, 0.26, 0.008, "#fffaf0", false).rotation.z = 0.06;
  if (roll(2) < 0.5) {
    b.sphere(g, w * 0.05, h * 0.47, d * 0.47 + 0.046, 0.05, "#f2b04e").scale.z = 0.012;
    for (const s of [-1, 1]) b.box(g, w * 0.05 + s * 0.028, h * 0.47 + 0.062, d * 0.47 + 0.047, 0.018, 0.06, 0.006, "#f2b04e", false);
  } else for (let i = 0; i < 4; i++) b.box(g, w * 0.08, h * 0.46 + 0.075 - i * 0.045, d * 0.47 + 0.047, 0.14 - (i % 2) * 0.04, 0.012, 0.004, "#8fa3b0", false);
  [["#d9573f", 0.08, 0.565], ["#f0c668", 0.33, 0.4], ["#6fa396", 0.3, 0.6]].forEach(([color, x, y]) => b.sphere(g, w * (x as number), h * (y as number), d * 0.47 + 0.05, 0.026, color as string));
  // Encima: cereales, tarro de galletas o planta.
  const top = Math.floor(roll(3) * 3);
  if (top === 0) {
    b.soft(g, -0.15, h + 0.15, 0, 0.2, 0.3, 0.1, "#e2674a", 0.012);
    b.sphere(g, -0.15, h + 0.16, 0.05, 0.06, "#f7dc8a").scale.z = 0.02;
    b.soft(g, 0.08, h + 0.12, -0.02, 0.18, 0.24, 0.1, "#7f9fc8", 0.012);
  } else if (top === 1) {
    b.taper(g, 0.05, h + 0.12, 0, 0.14, 0.15, 0.24, "#fbf3e0");
    b.taper(g, 0.05, h + 0.26, 0, 0.15, 0.08, 0.06, "#d9573f");
    b.sphere(g, 0.05, h + 0.305, 0, 0.032, "#fbf3e0");
    b.sphere(g, 0.05, h + 0.12, 0.14, 0.05, "#c98f52").scale.z = 0.03;
  } else {
    b.soft(g, 0, h + 0.1, 0, 0.46, 0.2, 0.3, "#d9b06e", 0.05);
    for (const x of [-0.13, 0, 0.13]) b.sphere(g, x, h + 0.21, 0.02, 0.08, x ? "#e2674a" : "#8fb56b");
  }
  // Señal K: freidora de mesa con aceite usado a un lado.
  b.taper(g, w * 0.58, 0.06, d * 0.26, 0.13, 0.17, 0.09, "#4a4f55", 16);
  b.cylinder(g, w * 0.58, 0.102, d * 0.26, 0.145, 0.01, "#7a5420");
  b.soft(g, w * 0.58, 0.075, d * 0.26 + 0.24, 0.045, 0.03, 0.2, "#8a6040", 0.012);
};

const cart: Build = (b, g, f, { pick }) => {
  const { w, d, h } = f;
  const frame = pick(["#e0b35a", "#8fa3b0", "#d98a6b"], 1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    b.cylinder(g, sx * (w / 2 - 0.06), h / 2 + 0.05, sz * (d / 2 - 0.06), 0.02, h - 0.08, frame);
    b.sphere(g, sx * (w / 2 - 0.06), 0.045, sz * (d / 2 - 0.06), 0.045, INK);
  }
  for (const y of [0.22, h]) {
    b.soft(g, 0, y, 0, w, 0.05, d, y > 0.5 ? "#f0e6d0" : "#d9ccb0", 0.02);
    b.box(g, 0, y + 0.045, d / 2 - 0.01, w - 0.06, 0.03, 0.016, frame);
  }
  // Manillar.
  b.box(g, w / 2 + 0.05, h + 0.12, 0, 0.025, 0.025, d - 0.1, frame);
  for (const s of [-1, 1]) b.box(g, w / 2 + 0.01, h + 0.07, s * (d / 2 - 0.06), 0.1, 0.022, 0.022, frame).rotation.z = 0.85;
  if (f.variant < 2) {
    // Clase B: latas de combustible con pictograma y charco irisado al pie.
    const can = (x: number, z: number, color: string, tall: number) => {
      b.soft(g, x, h + 0.03 + tall / 2, z, 0.2, tall, 0.15, color, 0.03);
      b.hoop(g, x, h + tall + 0.045, z, 0.045, 0.013, "#7f1d1f", Math.PI);
      b.cylinder(g, x + 0.07, h + tall + 0.05, z, 0.022, 0.05, "#f0cb45");
      b.box(g, x, h + 0.03 + tall / 2, z + 0.079, 0.1, 0.1, 0.006, "#f0cb45", false).rotation.z = Math.PI / 4;
    };
    can(-w * 0.24, 0.04, "#d0342f", 0.27);
    can(w * 0.1, -0.05, "#b52a30", 0.22);
    b.taper(g, w * 0.34, h + 0.09, 0.08, 0.05, 0.05, 0.13, "#7f98a8");
    b.taper(g, 0, 0.33, 0, 0.13, 0.13, 0.17, "#d0342f", 16);
    b.cylinder(g, 0, 0.32, 0, 0.134, 0.05, "#f0cb45");
    b.taper(g, 0, 0.026, d * 0.66, 0.36, 0.36, 0.008, "#7a5ea8", 18).scale.z = 0.62;
    b.taper(g, -0.05, 0.034, d * 0.64, 0.22, 0.22, 0.006, "#4f93b0", 16).scale.z = 0.62;
    b.taper(g, 0.04, 0.041, d * 0.66, 0.1, 0.1, 0.004, "#8fd0b4", 14).scale.z = 0.62;
  } else {
    // Clase D: bobinas, virutas y piezas de metal brillante.
    b.cylinder(g, -w * 0.22, h + 0.13, 0, 0.13, 0.13, "#dfe5e9").rotation.x = Math.PI / 2;
    b.cylinder(g, -w * 0.22, h + 0.13, 0.0, 0.05, 0.15, "#7b858d").rotation.x = Math.PI / 2;
    for (let i = 0; i < 3; i++) b.soft(g, w * 0.17, h + 0.055 + i * 0.065, (i % 2) * 0.03, 0.26 - i * 0.03, 0.06, 0.15, i % 2 ? "#eef2f4" : "#c3cad0", 0.015);
    for (let i = 0; i < 6; i++) b.hoop(g, -0.2 + i * 0.075, 0.28, (i % 2 ? 0.08 : -0.06), 0.04, 0.012, i % 2 ? "#dfe5e9" : "#aeb8bf").rotation.set(0.9, i, 0);
    b.box(g, 0, h * 0.55, d / 2 - 0.02, 0.17, 0.17, 0.012, "#e3a008").rotation.z = Math.PI / 4;
  }
};

const partition: Build = (b, g, f, { roll, pick }) => {
  const { w, d, h } = f;
  const c = pick(FABRICS, 1);
  const wood = pick(WOODS, 2);
  // Biombo por paneles con marco, y un uso distinto en cada uno.
  const panels = Math.max(2, Math.round(w / 0.9));
  const pw = w / panels;
  for (let i = 0; i <= panels; i++) {
    const x = -w / 2 + pw * i;
    b.soft(g, Math.max(-w / 2 + 0.04, Math.min(w / 2 - 0.04, x)), h / 2 + 0.01, 0, 0.08, h, d * 0.62, wood.body, 0.02);
    b.sphere(g, Math.max(-w / 2 + 0.04, Math.min(w / 2 - 0.04, x)), h + 0.03, 0, 0.05, wood.top);
  }
  b.soft(g, 0, h - 0.05, 0, w - 0.1, 0.07, d * 0.5, wood.top, 0.02);
  b.soft(g, 0, 0.1, 0, w - 0.1, 0.07, d * 0.5, wood.top, 0.02);
  const start = Math.floor(roll(3) * 4);
  for (let i = 0; i < panels; i++) {
    const x = -w / 2 + pw * (i + 0.5);
    b.soft(g, x, h / 2 + 0.02, 0, pw - 0.1, h - 0.2, d * 0.32, i % 2 ? c.light : c.main, 0.03);
    for (const side of [-1, 1]) {
      const z = side * (d * 0.16 + 0.012);
      const kind = (start + i + (side > 0 ? 0 : 2)) % 4;
      if (kind === 0) { // Corcho con notas.
        b.soft(g, x, h * 0.58, z, pw * 0.66, h * 0.4, 0.025, "#cf9d68", 0.01);
        ["#f7dc6b", "#f2a0a0", "#a8d8b0", "#fffaf0"].forEach((color, k) => {
          b.box(g, x - pw * 0.19 + (k % 2) * pw * 0.33 + (k > 1 ? 0.03 : 0), h * (0.67 - Math.floor(k / 2) * 0.17), z + side * 0.017, 0.13, 0.12, 0.008, color, false).rotation.z = (k - 1.5) * 0.09;
        });
      } else if (kind === 1) { // Banderines.
        for (let k = 0; k < 5; k++) {
          const flag = b.taper(g, x - pw * 0.32 + k * pw * 0.16, h * 0.74 - Math.sin((k / 4) * Math.PI) * 0.05, z + side * 0.01, 0.004, 0.065, 0.11, [c.accent, CREAM, "#e2806a"][k % 3], 3);
          flag.scale.z = 0.14;
        }
      } else if (kind === 2) { // Calendario.
        b.box(g, x, h * 0.57, z, 0.32, 0.36, 0.012, "#fffaf0", false);
        b.box(g, x, h * 0.57 + 0.15, z + side * 0.004, 0.32, 0.08, 0.012, "#d9573f", false);
        for (let k = 0; k < 9; k++) b.box(g, x - 0.09 + (k % 3) * 0.09, h * 0.57 + 0.055 - Math.floor(k / 3) * 0.075, z + side * 0.008, 0.045, 0.04, 0.008, k === 4 ? "#f0c668" : "#c9d2d6", false);
      } else { // Macetero colgado.
        b.soft(g, x, h * 0.5, z + side * 0.04, 0.36, 0.12, 0.1, wood.dark, 0.025);
        for (let k = 0; k < 4; k++) b.sphere(g, x - 0.13 + k * 0.087, h * 0.5 + 0.09 + (k % 2) * 0.025, z + side * 0.045, 0.062, k % 2 ? "#8dba6e" : "#5f8f4f");
        b.sphere(g, x + 0.06, h * 0.5 + 0.15, z + side * 0.07, 0.03, "#f59ab0");
      }
    }
  }
};

export const OFFICE_FURNITURE: Partial<Record<FurnitureDef["kind"], Build>> = {
  desk, chair, table, sofa, shelf, cabinet, lamp, plant, mug, papers, box: boxes, cooler, printer, rack, counter, fridge, cart, partition,
};
