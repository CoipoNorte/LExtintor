import type * as THREE from "three";
import type { Builder } from "../render/builder";
import type { VibePiece } from "./vibe";

/**
 * El Basural, pieza a pieza. Las torres son el edificio de al lado: se
 * reconoce cada cosa que alguien quiso, compró y botó.
 */
const PI = Math.PI;
const GRIME = ["#6b665a", "#7a7060", "#585648", "#86785e", "#4f5148", "#6f5f4c"];
const BAGS = ["#2f3134", "#3b3f3a", "#4a4640", "#26292b", "#8a8f86"];
const FADED = ["#8f5f52", "#5f7480", "#9a8a5c", "#6f7f62", "#8a7f74", "#7d6a7a", "#a59a84"];
const dice = (seed: number) => { let s = (seed * 2654435761) >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const of = <T,>(list: readonly T[], roll: () => number) => list[Math.floor(roll() * list.length)];

type Thing = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, turn: number, roll: () => number) => void;
const bag: Thing = (b, g, x, y, z, _t, roll) => { const c = of(BAGS, roll), r = 0.3 + roll() * 0.18; b.sphere(g, x, y + r * 0.6, z, r, c, 0.82); b.taper(g, x, y + r * 1.42, z, 0.1, 0.05, 0.14, c, 6); };
const tyre: Thing = (b, g, x, y, z, turn) => { const o = b.hoop(g, x, y + 0.16, z, 0.32, 0.13, "#26272a"); o.rotation.set(PI / 2 + 0.2, turn, 0); };
const fridge: Thing = (b, g, x, y, z, turn, roll) => { const o = b.soft(g, x, y + 0.5, z, 0.8, 1.5, 0.75, of(["#cfccc0", "#b9b6a6", "#a9b0ac"], roll), 0.06); o.rotation.set(0.24, turn, roll() < 0.5 ? 1.3 : 0.2); };
const telly: Thing = (b, g, x, y, z, turn) => { const o = b.soft(g, x, y + 0.28, z, 0.7, 0.54, 0.5, "#4a4038", 0.05); o.rotation.y = turn; const s = b.soft(g, x + Math.sin(turn) * 0.25, y + 0.3, z + Math.cos(turn) * 0.25, 0.5, 0.36, 0.03, "#6f8a86", 0.02); s.rotation.y = turn; };
const sofa: Thing = (b, g, x, y, z, turn, roll) => { const c = of(FADED, roll), a = b.soft(g, x, y + 0.25, z, 1.5, 0.36, 0.7, c, 0.1), k = b.soft(g, x - Math.sin(turn) * 0.3, y + 0.55, z - Math.cos(turn) * 0.3, 1.5, 0.6, 0.2, c, 0.08); a.rotation.y = k.rotation.y = turn; k.rotation.x = -0.15; };
const mattress: Thing = (b, g, x, y, z, turn) => { const o = b.soft(g, x, y + 0.2, z, 1.7, 0.22, 1.05, "#b5ab94", 0.09); o.rotation.set(0.12, turn, 0.18); };
const washer: Thing = (b, g, x, y, z, turn) => { const o = b.soft(g, x, y + 0.42, z, 0.72, 0.84, 0.68, "#c4c2b8", 0.05); o.rotation.y = turn; const d = b.cylinder(g, x + Math.sin(turn) * 0.35, y + 0.42, z + Math.cos(turn) * 0.35, 0.24, 0.04, "#3f474a"); d.rotation.set(PI / 2, 0, -turn, "YXZ"); d.rotation.y = turn; };
const box: Thing = (b, g, x, y, z, turn, roll) => { const o = b.soft(g, x, y + 0.24, z, 0.6 + roll() * 0.3, 0.46, 0.5, "#94784f", 0.03); o.rotation.set(0.1, turn, roll() * 0.5 - 0.25); };
const drum: Thing = (b, g, x, y, z, turn, roll) => { const o = b.cylinder(g, x, y + 0.3, z, 0.3, 0.86, of(["#7a3f32", "#4a6a5a", "#8a7434"], roll)); o.rotation.set(PI / 2, 0, turn); };
const plank: Thing = (b, g, x, y, z, turn, roll) => { const o = b.box(g, x, y + 0.3, z, 0.14, 1.7 + roll(), 0.06, "#7a6248"); o.rotation.set(0.7, turn, 0.4); };
const THINGS: readonly Thing[] = [bag, bag, bag, tyre, fridge, telly, sofa, mattress, washer, box, box, drum, plank];

/** Un cerro de cosas: anillos que se angostan, cada uno torcido sobre el anterior. */
function heap(b: Builder, g: THREE.Object3D, seed: number, wide: number, high: number, slim = 0.55) {
  const roll = dice(seed), rows = Math.max(2, Math.round(high / 1.15));
  for (let i = 0; i < rows; i++) {
    const k = i / rows, y = k * high, r = wide / 2 * (1 - k * slim), lean = Math.sin(seed + i * 0.9) * 0.12 * i / rows * wide;
    // El corazón va apretado; por fuera asoma lo que todavía se reconoce.
    const core = b.soft(g, lean, y + high / rows * 0.55, 0, r * 1.55, high / rows * 1.25, r * 1.5, of(GRIME, roll), 0.16);
    core.rotation.set((roll() - 0.5) * 0.12, roll() * PI, (roll() - 0.5) * 0.12);
    const around = Math.max(3, Math.round(r * 3.1));
    for (let j = 0; j < around; j++) { const a = (j + roll() * 0.6) / around * PI * 2 + i, d = r * (0.72 + roll() * 0.24); of(THINGS, roll)(b, g, lean + Math.sin(a) * d, y + (roll() - 0.2) * 0.4, Math.cos(a) * d, a, roll); }
  }
  return roll;
}
export const TOWER_LABELS = ["Torre de los Refrigeradores", "Torre del Domingo", "Torre de las Pantallas", "Torre sin Nombre"] as const;
export const DUMP_VIBES: Omit<VibePiece, "zone">[] = [
  { label: TOWER_LABELS[0], w: 4.6, d: 4.6, h: 12, far: true, lines: ["Trescientos refrigeradores. A la mayoría le faltaba una pieza de dos lucas.", "Si uno se queda callado, la torre cruje. Como un edificio, pero sin nadie."], draw: (b, g, f) => {
    const roll = heap(b, g, 11 + f.variant, 4.6, f.h - 1); for (let i = 0; i < 9; i++) { const a = roll() * PI * 2, k = roll() * 0.8; fridge(b, g, Math.sin(a) * 1.9 * (1 - k * 0.5), k * f.h, Math.cos(a) * 1.9 * (1 - k * 0.5), a, roll); }
    b.box(g, 0.4, f.h - 0.4, 0, 0.05, 2.2, 0.05, "#5f5a50").rotation.z = 0.2; b.box(g, 0.75, f.h + 0.4, 0, 0.8, 0.05, 0.05, "#5f5a50");
  } },
  { label: TOWER_LABELS[1], w: 5, d: 4.4, h: 10, far: true, lines: ["Todo esto se compró un domingo. Se nota porque aún trae la etiqueta de oferta.", "Un triciclo, a media altura. Nadie quiere mirarlo mucho rato."], draw: (b, g, f) => {
    const roll = heap(b, g, 31 + f.variant, 4.8, f.h - 0.6, 0.48); for (let i = 0; i < 6; i++) { const a = roll() * PI * 2, k = roll() * 0.7; b.soft(g, Math.sin(a) * 2 * (1 - k * 0.45), k * f.h + 0.4, Math.cos(a) * 2 * (1 - k * 0.45), 0.5, 0.36, 0.03, "#d9b23f", 0.02).rotation.y = a; }
    for (const [x, r] of [[-0.3, 0.2], [0.34, 0.28]]) b.hoop(g, x, f.h * 0.42, 1.9, r, 0.035, "#b8433a"); b.box(g, 0, f.h * 0.42 + 0.28, 1.9, 0.62, 0.06, 0.06, "#b8433a").rotation.z = 0.35;
  } },
  { label: TOWER_LABELS[2], w: 4.2, d: 4.2, h: 13, far: true, lines: ["Pantallas. De noche una se enciende sola y muestra nieve. Nadie sube a apagarla.", "Cada una reemplazó a otra que funcionaba. Están en orden, si uno sabe leerlas."], draw: (b, g, f) => {
    const roll = heap(b, g, 53 + f.variant, 4.2, f.h - 0.8, 0.6); for (let i = 0; i < 16; i++) { const a = roll() * PI * 2, k = roll() * 0.9; telly(b, g, Math.sin(a) * 1.8 * (1 - k * 0.55), k * f.h, Math.cos(a) * 1.8 * (1 - k * 0.55), a, roll); }
    b.soft(g, 0.6, f.h * 0.5, 1.55, 0.62, 0.44, 0.04, "#cfe3dc", 0.02);
  } },
  { label: TOWER_LABELS[3], w: 5.4, d: 5, h: 15, far: true, lines: ["La más vieja. Lo de abajo ya es piedra. Piedra con código de barras.", "Tapa el sol hasta las once. Los de la sombra aprendieron a madrugar."], draw: (b, g, f) => {
    heap(b, g, 71 + f.variant, 5.4, f.h, 0.62);
    b.box(g, -1.5, f.h * 0.56, 1.4, 0.1, 3.4, 0.1, "#6f6a5e").rotation.z = 0.3; b.soft(g, -0.7, f.h * 0.68, 1.6, 1.8, 0.8, 0.08, "#a8876a", 0.03).rotation.z = 0.24;
  } },
  { label: "Cerro de bolsas", w: 2.6, d: 2.2, h: 1.9, often: 3, lines: ["Bolsas dentro de bolsas. La de más adentro lleva otra bolsa.", "Una se mueve. Es el viento. Diremos que es el viento."], draw: (b, g, f) => { const roll = dice(f.variant + 5); for (let i = 0; i < 17; i++) { const a = roll() * PI * 2, d = Math.sqrt(roll()) * 1.05; bag(b, g, Math.sin(a) * d, (1 - d) * 1.2 * roll(), Math.cos(a) * d * 0.8, a, roll); } } },
  { label: "Sillón al aire libre", w: 1.8, d: 1.1, h: 1.1, lines: ["Mira hacia el camino. Como si alguien fuera a volver por él.", "Tiene la forma de una persona. Alguien se sentó aquí veinte años."], draw: (b, g, f) => { const roll = dice(f.variant + 9); sofa(b, g, 0, 0, 0, 0, roll); b.soft(g, 0.3, 0.46, 0.1, 0.5, 0.05, 0.5, "#4a4640", 0.02); tyre(b, g, -0.9, 0, 0.35, 0.4, roll); } },
  { label: "Neumáticos hundidos", w: 2, d: 1.6, h: 1, often: 2, lines: ["Uno tarda quinientos años. Aquí hay cincuenta. Hagan la cuenta ustedes, yo no puedo.", "Junta agua, y el agua junta zancudos. Se guardan tapados."], draw: (b, g, f) => { const roll = dice(f.variant + 13); for (let i = 0; i < 9; i++) tyre(b, g, (roll() - 0.5) * 1.5, Math.floor(i / 4) * 0.24, (roll() - 0.5) * 1.1, roll() * 3, roll); } },
  { label: "Tambor que gotea", w: 1.6, d: 1, h: 1.1, lines: ["La etiqueta dice «inofensivo». Alguien la pegó encima de otra etiqueta.", "No se toca. Ni con guantes. Se avisa y se marca el lugar."], draw: (b, g) => { b.cylinder(g, 0, 0.02, 0.2, 0.85, 0.03, "#5f8a3a"); b.cylinder(g, 0.2, 0.035, 0.3, 0.5, 0.02, "#8fbf3f"); for (const [x, c] of [[-0.4, "#8a7434"], [0.36, "#7a3f32"]] as const) { b.cylinder(g, x, 0.46, -0.05, 0.33, 0.92, c); for (const y of [0.26, 0.64]) b.cylinder(g, x, y, -0.05, 0.345, 0.05, "#3f3a34"); } b.box(g, 0.36, 0.4, 0.28, 0.12, 0.6, 0.03, "#8fbf3f", false); } },
  { label: "Carro de compras vacío", w: 1.3, d: 0.8, h: 1.1, lines: ["Vino lleno y se fue vacío. No, al revés. Qué raro, aquí todo es al revés.", "Le falla una rueda. A todos les falla una rueda."], draw: (b, g) => { for (const y of [0.42, 0.6, 0.78]) { for (const z of [-0.26, 0.26]) b.box(g, 0, y, z, 0.95, 0.025, 0.025, "#9aa09c", false); for (const x of [-0.46, 0.46]) b.box(g, x, y, 0, 0.025, 0.025, 0.52, "#9aa09c", false); } for (let i = 0; i < 6; i++) for (const z of [-0.26, 0.26]) b.box(g, -0.45 + i * 0.18, 0.6, z, 0.02, 0.4, 0.02, "#9aa09c", false); b.box(g, -0.62, 0.92, 0, 0.05, 0.05, 0.56, "#8f4a3f"); for (const x of [-0.36, 0.36]) for (const z of [-0.2, 0.2]) b.cylinder(g, x, 0.1, z, 0.09, 0.05, "#26272a").rotation.x = PI / 2; } },
  { label: "Árbol de bolsas", w: 1.2, d: 1.2, h: 3, often: 2, lines: ["De lejos parecían flores.", "Seco hace años. Lo único que le brota es lo que trae el viento."], draw: (b, g, f) => { const roll = dice(f.variant + 21); b.tube(g, [[0, 0, 0], [0.08, 0.9, 0], [-0.05, 1.7, 0.04], [0.1, 2.5, 0]], 0.09, "#5a5044"); for (let i = 0; i < 6; i++) { const a = i * 1.05 + roll(), y = 1.2 + i * 0.22, r = 0.75 - i * 0.05; b.tube(g, [[0, y, 0], [Math.sin(a) * r * 0.6, y + 0.24, Math.cos(a) * r * 0.6], [Math.sin(a) * r, y + 0.3, Math.cos(a) * r]], 0.035, "#5a5044"); const c = of(["#d8d6cc", "#a9c0b8", "#c9b39a"], roll); b.sphere(g, Math.sin(a) * r, y + 0.12, Math.cos(a) * r, 0.17, c, 1.3); } } },
];
