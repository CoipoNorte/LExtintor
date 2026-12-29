import { DUMP_VIBES } from "./dumpVibes";
import { QUIET_VIBES } from "./quietVibes";
import * as THREE from "three";
import type { Builder } from "../render/builder";
import type { FurnitureDef } from "../world/level";
import { blockText } from "./downtownFurniture";

/**
 * La personalidad de cada zona, en todo su mapa: lo que hace que una captura
 * de cualquier rincón diga dónde estás. Son piezas propias que se reparten por
 * el terreno, un estilo para las casas del barrio y un horizonte.
 */
type Draw = (b: Builder, g: THREE.Object3D, f: FurnitureDef, n: number) => void;
export interface VibePiece { zone: string; label: string; w: number; d: number; h: number; draw: Draw; /** Lo que se dice al mirarla. */ lines: readonly string[]; /** Solo en el horizonte y las orillas lejanas a la cámara. */ far?: true; /** Cuántas veces entra en cada reparto. */ often?: number; /** Una sola en todo el mapa, y no en la orilla. */ once?: true; /** Qué se hace con ella, si no es solo mirarla, y qué escena la acompaña. */ ask?: string; scene?: string; /** Se sube uno de verdad (ride.ts). */ ride?: true }

const [INK, STEEL, PALE, CREAM, WOOD, GLOW] = ["#33343a", "#9aa4ab", "#e9edef", "#fff6e4", "#a8744a", "#ffe2a0"];
const PI = Math.PI;
/** Rueda de pie, mirando a `z` o, con `side`, a `x`. */
const wheel = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, side = false, hub = "#d5dade") => {
  const [tire, cap] = [b.cylinder(g, x, y, z, r, r * 0.62, INK), b.cylinder(g, x, y, z, r * 0.5, r * 0.66, hub)];
  for (const o of [tire, cap]) if (side) o.rotation.z = PI / 2; else o.rotation.x = PI / 2;
};
const lying = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r: number, color = INK) => { b.cylinder(g, x, y, z, r, r * 0.58, color); b.cylinder(g, x, y + 0.01, z, r * 0.5, r * 0.6, "#5a5c64"); };
const base = (b: Builder, g: THREE.Object3D, w: number, d: number, color = "#b7b1a4") => { b.soft(g, 0, 0.12, 0, w, 0.24, d, color, 0.05); b.soft(g, 0, 0.28, 0, w * 0.86, 0.1, d * 0.86, "#d8d2c4", 0.03); };
const checks = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, w: number, h: number, nx: number, ny: number, a = "#fbfbf6", c = INK) => {
  b.box(g, x, y, z, w, h, 0.05, a);
  for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) if ((i + k) % 2) b.box(g, x + ((i + 0.5) / nx - 0.5) * w, y + ((k + 0.5) / ny - 0.5) * h, z + 0.03, w / nx, h / ny, 0.03, c, false);
};
/** Carrocería sencilla, a lo largo de x. */
const carBody = (b: Builder, g: THREE.Object3D, y: number, color: string, k = 1, squash = 1) => {
  b.soft(g, 0, y + 0.22 * squash, 0, 2.2 * k, 0.4 * squash, 1 * k, color, 0.12); b.soft(g, -0.1 * k, y + 0.52 * squash, 0, 1.2 * k, 0.34 * squash, 0.86 * k, "#4a5a66", 0.1); b.soft(g, -0.1 * k, y + 0.7 * squash, 0, 1.05 * k, 0.07, 0.82 * k, color, 0.03);
};

// ------------------------------------------------------------ Fundidora: seco, metal, autos, forja
const FOUNDRY: Omit<VibePiece, "zone">[] = [
  { label: "Pila de autos prensados", w: 2.4, d: 1.3, h: 2.6, often: 2, lines: ["Cinco autos y ocupan lo que uno. El de abajo todavía cree que está en un taco.", "Suena una radio adentro. Muy bajito. Una cumbia."], draw: (b, g, f) => {
    ["#b5503f", "#4f7f8e", "#d8a23c", "#7a6a86", "#8f9a5c"].forEach((c, i) => { const car = b.soft(g, (i % 2 ? 0.08 : -0.08), 0.26 + i * 0.5, 0, 2.2, 0.42, 1.1, c, 0.08); car.rotation.y = (i % 3 - 1) * 0.06; b.soft(g, 0, 0.44 + i * 0.5, 0.02, 1.3, 0.12, 0.98, "#4a5a66", 0.04); for (const s of [-0.7, 0.7]) b.cylinder(g, s, 0.2 + i * 0.5, 0.56, 0.15, 0.08, INK).rotation.x = PI / 2; });
    b.sphere(g, 0.95, f.h + 0.02, 0.2, 0.12, "#6f9c4e", 0.8);
  } },
  { label: "Engranaje gigante", w: 2.2, d: 1, h: 2.7, lines: ["Movió el primer martillo del pueblo. Ahora mueve a los turistas.", "Tiene doce dientes y ninguna caries."], draw: (b, g) => {
    base(b, g, 2.2, 1); const y = 1.55;
    b.cylinder(g, 0, y, 0, 0.92, 0.34, "#a8643c").rotation.x = PI / 2; b.cylinder(g, 0, y, 0, 0.62, 0.38, "#c98352").rotation.x = PI / 2; b.cylinder(g, 0, y, 0, 0.24, 0.44, "#5a4038").rotation.x = PI / 2;
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; b.box(g, Math.sin(a) * 1.02, y + Math.cos(a) * 1.02, 0, 0.26, 0.26, 0.32, "#a8643c").rotation.z = -a; }
  } },
  { label: "Crisol volcado", w: 2, d: 1.7, h: 1.8, lines: ["Mil quinientos grados y buen carácter. No se toca: se admira.", "La chispa que salta se cree estrella. Dura lo mismo que un deseo."], draw: (b, g) => {
    for (const s of [-1, 1]) { b.box(g, s * 0.86, 0.75, 0, 0.16, 1.5, 0.5, "#5f646c"); b.box(g, s * 0.86, 0.08, 0, 0.36, 0.16, 1.1, "#4a4e56"); }
    const pot = b.taper(g, 0, 1.12, 0, 0.46, 0.68, 1, "#6a5550", 12); pot.rotation.x = 0.5; const metal = b.cylinder(g, 0, 1.55, 0.24, 0.56, 0.06, "#ff9a3c"); metal.rotation.x = 0.5;
    b.box(g, 0, 0.86, 0.72, 0.2, 1, 0.1, "#ffb84d", false); b.cylinder(g, 0, 0.05, 0.74, 0.42, 0.08, "#ffcf6a"); for (let i = 0; i < 5; i++) b.box(g, (i - 2) * 0.22, 0.5 + (i * 7 % 5) * 0.16, 0.9, 0.05, 0.05, 0.05, "#ffe08a", false);
  } },
  { label: "Vigas de acero", w: 2.8, d: 1.2, h: 0.95, lines: ["Aquí hay medio puente. El otro medio está en reunión.", "Se cargan entre dos, con guantes, y mirando los pies del otro."], draw: (b, g) => {
    for (const x of [-0.9, 0.9]) b.box(g, x, 0.08, 0, 0.2, 0.16, 1.2, WOOD);
    [[-0.36, 0], [0, 0], [0.36, 0], [-0.18, 1], [0.18, 1]].forEach(([z, row], i) => { const y = 0.34 + row * 0.33, c = i % 2 ? "#c4603f" : "#b5553a"; b.box(g, 0, y + 0.12, z, 2.8, 0.05, 0.3, c); b.box(g, 0, y - 0.12, z, 2.8, 0.05, 0.3, c); b.box(g, 0, y, z, 2.8, 0.22, 0.06, "#8f4630"); });
  } },
  { label: "Perro de chatarra", w: 1.8, d: 1, h: 1.6, lines: ["Guardián del patio. Come tornillos y no muerde: abolla.", "Le pusieron Tuerca. Contesta si le hablas con una llave inglesa."], draw: (b, g) => {
    b.cylinder(g, 0, 0.8, 0, 0.34, 1.1, "#a8643c").rotation.z = PI / 2; for (const x of [-0.4, 0.4]) for (const z of [-0.2, 0.2]) { b.box(g, x, 0.36, z, 0.11, 0.66, 0.11, "#6a6f78"); b.box(g, x + 0.05, 0.06, z, 0.24, 0.12, 0.16, "#4a4e56"); }
    b.soft(g, 0.72, 1.2, 0, 0.5, 0.42, 0.44, "#c98352", 0.06); b.soft(g, 1.02, 1.1, 0, 0.3, 0.22, 0.3, "#8f969c", 0.05); for (const z of [-0.14, 0.14]) { b.cylinder(g, 0.98, 1.32, z, 0.07, 0.05, "#ffe2a0").rotation.z = PI / 2; b.box(g, 0.62, 1.48, z * 1.3, 0.12, 0.26, 0.05, "#6a6f78"); }
    b.tube(g, [[-0.55, 0.95, 0], [-0.8, 1.2, 0], [-0.76, 1.5, 0]], 0.05, "#6a6f78");
  } },
  { label: "Cactus del horno", w: 0.9, d: 0.7, h: 2.1, often: 2, lines: ["Bebe una vez al mes y se queja menos que nadie.", "Una flor. En pleno desierto. Eso sí que es terquedad."], draw: (b, g, f) => {
    const c = "#6f9460"; b.cylinder(g, 0, 0.95, 0, 0.22, 1.9, c); b.sphere(g, 0, 1.9, 0, 0.22, c); b.tube(g, [[0, 0.8, 0], [0.42, 0.85, 0], [0.46, 1.35, 0]], 0.13, c); b.sphere(g, 0.46, 1.37, 0, 0.13, c); if (f.rot < 1) { b.tube(g, [[0, 1.1, 0], [-0.38, 1.14, 0], [-0.4, 1.5, 0]], 0.11, c); b.sphere(g, -0.4, 1.52, 0, 0.11, c); }
    for (let i = 0; i < 4; i++) b.box(g, Math.sin(i * PI / 2 + 0.4) * 0.2, 0.95, Math.cos(i * PI / 2 + 0.4) * 0.2, 0.04, 1.7, 0.04, "#8fb07c", false); b.sphere(g, 0, 2.12, 0, 0.12, "#e8587a", 0.7);
  } },
  { label: "Bobinas de acero", w: 2.1, d: 1.2, h: 1.7, lines: ["Un kilómetro de lata enrollada. Desenrollar solo con permiso.", "Van calzadas con cuñas: lo redondo y pesado siempre quiere irse."], draw: (b, g) => {
    for (const [x, y] of [[-0.52, 0.52], [0.52, 0.52], [0, 1.36]]) { const r = y > 1 ? 0.42 : 0.5; b.cylinder(g, x, y, 0, r, 1, "#aeb6bb").rotation.x = PI / 2; b.cylinder(g, x, y, 0, r * 0.76, 1.03, "#c8cfd3").rotation.x = PI / 2; b.cylinder(g, x, y, 0, r * 0.36, 1.05, INK).rotation.x = PI / 2; } for (const x of [-1, 0, 1]) b.box(g, x, 0.07, 0, 0.18, 0.14, 1.1, WOOD);
  } },
  { label: "Chasis en cuarentena", w: 2.6, d: 1.3, h: 1, lines: ["Sin ruedas, sin motor y con toda la ilusión.", "Letrero: «Proyecto. No es basura». Fecha: hace nueve años."], draw: (b, g) => {
    for (const x of [-0.9, 0.9]) for (const z of [-0.4, 0.4]) b.box(g, x, 0.16, z, 0.36, 0.32, 0.26, "#b8a89a"); for (const z of [-0.36, 0.36]) b.box(g, 0, 0.4, z, 2.5, 0.12, 0.12, "#a8643c"); for (const x of [-1.1, -0.4, 0.4, 1.1]) b.box(g, x, 0.4, 0, 0.12, 0.1, 0.8, "#8f4630");
    b.soft(g, 0.75, 0.66, 0, 0.6, 0.42, 0.56, "#6a6f78", 0.05); for (let i = 0; i < 3; i++) b.cylinder(g, 0.58 + i * 0.17, 0.92, 0, 0.05, 0.14, "#d8a23c"); b.hoop(g, -0.15, 0.85, 0.2, 0.2, 0.03, INK).rotation.y = PI / 2; b.soft(g, -0.6, 0.66, 0.1, 0.5, 0.14, 0.5, "#7a4a30", 0.05); b.soft(g, -0.84, 0.86, 0.1, 0.12, 0.46, 0.5, "#7a4a30", 0.05);
  } },
  { label: "Chimenea de la fundición", w: 3, d: 3, h: 13, far: true, lines: [], draw: (b, g, f) => {
    b.soft(g, 0, 0.8, 0, 3, 1.6, 3, "#a8674a", 0.08); b.taper(g, 0, f.h / 2 + 0.6, 0, 1.1, 0.62, f.h - 1.4, "#b9735a", 12); for (const k of [0.72, 0.84]) b.cylinder(g, 0, f.h * k, 0, 0.84 - k * 0.06, 0.6, "#f0dfc0"); b.cylinder(g, 0, f.h, 0, 0.74, 0.3, "#6a4238"); for (let i = 0; i < 3; i++) b.sphere(g, 0.5 + i * 0.8, f.h + 0.9 + i * 0.7, -0.2 * i, 0.6 + i * 0.22, "#d9d2c8", 0.8);
  } },
  { label: "Nave de la siderúrgica", w: 7, d: 4, h: 5, far: true, lines: [], draw: (b, g) => {
    b.soft(g, 0, 1.8, 0, 7, 3.6, 4, "#8a6a5c", 0.06); for (let i = 0; i < 3; i++) { const roof = b.box(g, -2.3 + i * 2.33, 4, 0, 2.5, 0.16, 4.1, "#5f646c"); roof.rotation.z = 0.42; b.box(g, -1.2 + i * 2.33, 4, 0, 0.1, 0.95, 4, "#ffc46a"); } for (let i = 0; i < 5; i++) b.box(g, -2.6 + i * 1.3, 1.9, 2.02, 0.7, 1, 0.06, i % 2 ? "#ffb84d" : "#ffd98a", false);
  } },
];

// ------------------------------------------------------------ Gasolinera: carreras, neumáticos, gas, camiones, mecánica
const GAS: Omit<VibePiece, "zone">[] = [
  { label: "Torre de neumáticos", w: 1.5, d: 1.5, h: 2, often: 2, lines: ["Rojo, blanco, rojo, blanco. Hasta los neumáticos se visten de carrera.", "Un neumático que arde tarda días en apagarse. Mejor así, apilado y tranquilo."], draw: (b, g) => {
    for (const [x, z, n] of [[-0.36, -0.3, 5], [0.38, -0.3, 4], [0, 0.4, 3]]) for (let i = 0; i < n; i++) lying(b, g, x, 0.13 + i * 0.25, z, 0.37, i % 2 ? "#fbfbf6" : "#d9402f");
  } },
  { label: "Pórtico de meta", w: 1.1, d: 0.6, h: 3, often: 2, lines: ["La meta de una carrera que nadie terminó: pararon a comer completos.", "Aquí se corre en la pista. En la calle, el que llega primero es el que llega."], draw: (b, g) => {
    b.soft(g, -0.4, 0.14, 0, 0.6, 0.28, 0.6, "#d9402f", 0.04); b.cylinder(g, -0.4, 1.5, 0, 0.06, 3, STEEL); checks(b, g, 0.14, 2.5, 0, 1, 0.8, 5, 4); lying(b, g, 0.3, 0.13, 0, 0.3);
  } },
  { label: "Auto de carreras", w: 2.4, d: 1.2, h: 1.2, often: 2, lines: ["Neón por debajo, alerón por detrás y cinturón por delante. Sobre todo el cinturón.", "Botella azul en el maletero. Pone «jugo». No es jugo."], draw: (b, g, _f, n) => {
    const c = ["#f28a2e", "#2f8fd0", "#8fc43a", "#d9402f"][n]; b.box(g, 0, 0.05, 0, 2.3, 0.05, 1.15, "#5ff0d8", false); for (const x of [-0.72, 0.74]) for (const z of [-0.46, 0.46]) wheel(b, g, x, 0.25, z, 0.25);
    carBody(b, g, 0.16, c); b.box(g, 0, 0.6, 0.0, 2.21, 0.02, 0.2, "#fbfbf6", false); b.box(g, -1, 0.98, 0, 0.3, 0.05, 1.1, INK); for (const z of [-0.4, 0.4]) { b.box(g, -1, 0.8, z, 0.06, 0.34, 0.05, INK); b.soft(g, 1.09, 0.42, z * 0.8, 0.06, 0.12, 0.24, GLOW, 0.02); }
  } },
  { label: "Motor en la pluma", w: 1.4, d: 1.2, h: 2.2, lines: ["Seis cilindros colgando. No te pares debajo ni para la foto.", "Suena mejor aquí arriba que en el auto, dice el mecánico."], draw: (b, g) => {
    for (const z of [-0.45, 0.45]) b.box(g, 0, 0.1, z, 1.4, 0.12, 0.12, "#d9402f"); b.box(g, -0.55, 1.05, 0, 0.16, 2, 0.16, "#d9402f"); b.box(g, 0, 2.05, 0, 1.3, 0.14, 0.14, "#d9402f"); b.cylinder(g, 0.5, 1.72, 0, 0.025, 0.6, INK);
    b.soft(g, 0.42, 1.12, 0, 0.6, 0.56, 0.6, STEEL, 0.05); for (const z of [-0.2, 0.2]) for (let i = 0; i < 3; i++) b.cylinder(g, 0.24 + i * 0.18, 1.46, z, 0.06, 0.16, "#f2c14e"); b.cylinder(g, 0.42, 1.06, 0.34, 0.2, 0.08, INK).rotation.x = PI / 2;
  } },
  { label: "Camión de ruta", w: 3.6, d: 1.5, h: 2.3, lines: ["Dieciocho ruedas y un osito en el tablero. El osito maneja mejor.", "«Si puede leer esto, guarde distancia». Lo lee todo el mundo. Nadie la guarda."], draw: (b, g, _f, n) => {
    const c = ["#c9473a", "#2f6f9a", "#e0a23a", "#5f8f5a"][n]; for (const x of [-1.3, -0.8, 0.5, 1.4]) for (const z of [-0.6, 0.6]) wheel(b, g, x, 0.3, z, 0.3); b.box(g, 0, 0.46, 0, 3.5, 0.16, 1.1, INK);
    b.soft(g, -0.7, 1.4, 0, 2.2, 1.7, 1.4, PALE, 0.06); b.box(g, -0.7, 1.3, 0.72, 2.1, 0.3, 0.02, c, false); b.soft(g, 1.05, 1.24, 0, 0.9, 1.4, 1.34, c, 0.12); b.box(g, 1.5, 1.5, 0, 0.04, 0.5, 1.1, "#a9dcea"); b.box(g, 1.1, 1.5, 0.68, 0.5, 0.46, 0.03, "#a9dcea"); b.soft(g, 1.62, 0.72, 0, 0.3, 0.6, 1.24, c, 0.08); b.box(g, 1.78, 0.72, 0, 0.03, 0.4, 0.8, STEEL); for (const z of [-0.56, 0.56]) b.cylinder(g, 0.56, 1.7, z, 0.06, 1.4, STEEL);
  } },
  { label: "Letrero de la ruta", w: 1.6, d: 0.6, h: 3.6, lines: ["Parpadea en GAS. Los viernes parpadea en GAS… GAS… y la gente acelera.", "Un clásico de la ruta: se ve de lejos y se entiende de cerca."], draw: (b, g) => {
    for (const x of [-0.5, 0.5]) b.cylinder(g, x, 1.1, 0, 0.07, 2.2, STEEL); b.soft(g, 0, 2.7, 0, 1.6, 1.1, 0.3, "#d9402f", 0.12); b.soft(g, 0, 2.7, 0.06, 1.42, 0.92, 0.24, "#fff0c9", 0.1); blockText(b, g, "GAS", 0, 2.72, 0.2, 1.1, 0.56, "#d9402f"); b.soft(g, 0, 3.42, 0, 0.9, 0.26, 0.24, "#f2c14e", 0.08); for (let i = 0; i < 6; i++) b.sphere(g, -0.66 + i * 0.26, 2.16, 0.18, 0.06, GLOW);
  } },
  { label: "Botellas de nitro", w: 1.1, d: 0.7, h: 1.4, lines: ["Azul para correr, roja para apagar. Nunca las confundas.", "Amarradas y de pie. Una botella suelta es un cohete sin piloto."], draw: (b, g) => {
    b.box(g, 0, 0.08, 0, 1.1, 0.12, 0.66, INK); b.box(g, 0, 0.7, -0.28, 1.1, 1.2, 0.06, STEEL); for (let i = 0; i < 3; i++) { const x = (i - 1) * 0.33; b.cylinder(g, x, 0.62, 0, 0.14, 0.9, i === 1 ? "#5fd0ff" : "#2f6fd0"); b.sphere(g, x, 1.07, 0, 0.14, i === 1 ? "#5fd0ff" : "#2f6fd0"); b.cylinder(g, x, 1.24, 0, 0.05, 0.16, "#f2c14e"); } b.box(g, 0, 0.7, 0.13, 1.1, 0.07, 0.05, "#f2c14e");
  } },
  { label: "Curva con conos", w: 2.3, d: 0.8, h: 0.8, lines: ["La horquilla del Puelche. El récord lo tiene una señora con bolsas.", "Conos, barrera y neumáticos: así se hace una curva que perdona."], draw: (b, g) => {
    for (let i = 0; i < 4; i++) { b.box(g, -0.86 + i * 0.57, 0.3, -0.16, 0.56, 0.6, 0.3, i % 2 ? "#fbfbf6" : "#d9402f"); } for (const x of [-0.7, 0.1, 0.9]) { b.box(g, x, 0.03, 0.26, 0.3, 0.05, 0.3, "#f28a2e"); b.taper(g, x, 0.27, 0.26, 0.12, 0.03, 0.46, "#f28a2e", 8); b.cylinder(g, x, 0.28, 0.26, 0.09, 0.08, "#fbfbf6"); }
  } },
  { label: "Copa del circuito", w: 1.2, d: 1.2, h: 2.2, lines: ["Gran Premio de la Vuelta Entera. Participaron dos. Ganó el camión de helados.", "Está hecha con una llanta y tres embudos. Brilla igual."], draw: (b, g) => {
    checks(b, g, 0, 0.36, 0.55, 1.1, 0.5, 6, 3); b.soft(g, 0, 0.36, 0, 1.12, 0.7, 1.08, INK, 0.05); b.cylinder(g, 0, 0.8, 0, 0.32, 0.18, "#c98a2c"); b.cylinder(g, 0, 1.06, 0, 0.09, 0.42, "#f2c14e"); b.taper(g, 0, 1.62, 0, 0.2, 0.48, 0.8, "#f2c14e", 14); for (const s of [-1, 1]) b.hoop(g, s * 0.5, 1.66, 0, 0.2, 0.05, "#e0a83a"); b.cylinder(g, 0, 2.03, 0, 0.42, 0.04, "#c98a2c");
  } },
  { label: "Valla de carretera", w: 6, d: 1, h: 5.4, far: true, lines: [], draw: (b, g, _f, n) => {
    for (const x of [-2, 2]) b.box(g, x, 1.4, 0, 0.24, 2.8, 0.24, STEEL); const c = ["#f28a2e", "#2f8fd0"][n % 2]; b.soft(g, 0, 4, 0, 6, 2.6, 0.3, c, 0.06); checks(b, g, -2.2, 4, 0.16, 1.3, 2.4, 4, 7); blockText(b, g, n % 2 ? "NITRO" : "TURBO", 0.75, 4.1, 0.2, 3.6, 1.1, "#fbfbf6"); for (const x of [-1.6, 0, 1.6]) b.box(g, x, 2.6, 0.4, 0.3, 0.12, 0.3, GLOW);
  } },
  { label: "Estanques de combustible", w: 5, d: 3, h: 5, far: true, lines: [], draw: (b, g) => {
    for (const [x, r, h] of [[-1.3, 1.3, 4.4], [1.5, 1, 3.4]]) { b.cylinder(g, x, h / 2, 0, r, h, PALE); b.cylinder(g, x, h * 0.7, 0, r + 0.02, 0.4, "#d9402f"); b.sphere(g, x, h, 0, r, PALE, 0.3); for (let i = 0; i < 8; i++) b.box(g, x + r * 0.6, 0.3 + i * h / 8, r * 0.84, 0.4, 0.05, 0.05, STEEL, false); }
  } },
];

// ------------------------------------------------------------ Restaurante: alta cocina de ratones y comida al paso
const FOOD: Omit<VibePiece, "zone">[] = [
  { label: "Estatua del chef ratón", w: 1.4, d: 1.4, h: 2.9, lines: ["Fundó el pueblo con una cuchara y ningún permiso.", "Placa: «Cualquiera puede cocinar. Fregar, eso ya es de valientes»."], draw: (b, g) => {
    base(b, g, 1.4, 1.4, "#c9473a"); b.taper(g, 0, 0.95, 0, 0.46, 0.3, 1.2, CREAM, 12); b.sphere(g, 0, 1.72, 0, 0.36, "#8f9bb0"); b.sphere(g, 0, 1.64, 0.3, 0.17, "#c9d2e0"); b.sphere(g, 0, 1.68, 0.46, 0.06, "#e58f9f"); for (const s of [-1, 1]) { b.cylinder(g, s * 0.36, 1.98, -0.05, 0.22, 0.08, "#8f9bb0").rotation.x = PI / 2; b.cylinder(g, s * 0.36, 1.98, 0, 0.14, 0.08, "#f0b8c0").rotation.x = PI / 2; b.sphere(g, s * 0.13, 1.82, 0.31, 0.05, INK); }
    b.cylinder(g, 0, 2.18, 0, 0.27, 0.34, "#fffdf6"); for (let i = 0; i < 5; i++) b.sphere(g, Math.sin(i * 1.26) * 0.2, 2.5, Math.cos(i * 1.26) * 0.2, 0.2, "#fffdf6"); b.box(g, 0, 1.36, 0.27, 0.36, 0.12, 0.1, "#c9473a"); b.cylinder(g, 0.55, 1.3, 0.14, 0.04, 1.2, WOOD); b.sphere(g, 0.55, 1.98, 0.14, 0.14, WOOD, 1.3);
  } },
  { label: "Hamburguesa monumental", w: 1.8, d: 1.8, h: 1.7, lines: ["Doble queso, doble piso y sin ascensor.", "Tiene más semillas que la huerta. Los pájaros están confundidos."], draw: (b, g) => {
    b.cylinder(g, 0, 0.24, 0, 0.84, 0.36, "#e0a24f"); for (let i = 0; i < 9; i++) b.sphere(g, Math.sin(i * 0.7) * 0.76, 0.5, Math.cos(i * 0.7) * 0.76, 0.2, "#7fb85c", 0.5); b.cylinder(g, 0, 0.66, 0, 0.88, 0.22, "#7a4630"); const cheese = b.box(g, 0, 0.8, 0, 1.36, 0.06, 1.36, "#f7c23c"); cheese.rotation.y = 0.5; b.cylinder(g, 0, 0.9, 0, 0.82, 0.13, "#d9402f"); b.sphere(g, 0, 0.98, 0, 0.88, "#e8ab55", 0.82); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.18 + (i % 4) * 0.14; b.sphere(g, Math.sin(a) * r, 1.7 - r * r * 0.62, Math.cos(a) * r, 0.05, CREAM, 0.6); }
  } },
  { label: "Papas fritas gigantes", w: 1.2, d: 0.9, h: 2, often: 2, lines: ["Mediana. La grande no pasó por la puerta.", "Aceite nuevo, temperatura justa y la tapa a mano. Eso es alta cocina."], draw: (b, g) => {
    for (let i = 0; i < 14; i++) { const p = b.box(g, -0.42 + (i % 7) * 0.14, 1.25 + (i * 5 % 4) * 0.13, i < 7 ? -0.12 : 0.1, 0.12, 1.1, 0.12, i % 3 ? "#f7cf5b" : "#f0bd42"); p.rotation.z = ((i % 7) - 3) * -0.05; } const box = b.taper(g, 0, 0.55, 0, 0.5, 0.68, 1.1, "#d9402f", 4); box.rotation.y = PI / 4; box.scale.z = 1; b.cylinder(g, 0, 0.6, 0.42, 0.2, 0.05, "#f7c23c").rotation.x = PI / 2;
  } },
  { label: "Mesa con mantel largo", w: 1.7, d: 1.7, h: 1.4, often: 2, lines: ["Debajo de la campana hay… otra campana, más chica. Alta cocina.", "Reservada a nombre de «el crítico». Lleva tres años sin aparecer."], draw: (b, g) => {
    b.taper(g, 0, 0.42, 0, 0.7, 0.62, 0.8, "#fffaf0", 16); b.cylinder(g, 0, 0.84, 0, 0.66, 0.05, "#fffaf0"); b.cylinder(g, 0, 0.87, 0, 0.34, 0.03, STEEL); b.sphere(g, 0, 0.88, 0, 0.27, "#d5dade", 0.9); b.sphere(g, 0, 1.15, 0, 0.05, "#f2c14e"); for (const s of [-1, 1]) { b.cylinder(g, s * 0.46, 1, 0.1, 0.04, 0.26, CREAM); b.sphere(g, s * 0.46, 1.18, 0.1, 0.055, "#ffb84d", 1.5); }
    for (const [x, z] of [[-0.72, 0.62], [0.72, -0.62]]) { b.cylinder(g, x, 0.24, z, 0.2, 0.44, "#c9473a"); b.cylinder(g, x, 0.48, z, 0.23, 0.08, "#e8745a"); }
  } },
  { label: "Molinillo de pimienta", w: 0.9, d: 0.9, h: 2.4, lines: ["Un giro: para el plato. Dos: para la nariz.", "¡Achís! Salud. Del pueblo entero."], draw: (b, g) => { b.lathe(g, 0, 0, 0, [[0.42, 0], [0.42, 0.24], [0.28, 0.5], [0.24, 1], [0.34, 1.5], [0.36, 1.62]], "#7a4630", 16); b.cylinder(g, 0, 1.66, 0, 0.34, 0.08, "#f2c14e"); b.sphere(g, 0, 1.92, 0, 0.32, "#8f5638", 0.95); b.sphere(g, 0, 2.28, 0, 0.1, "#f2c14e"); } },
  { label: "Cuchara y tenedor", w: 1.6, d: 0.7, h: 3.1, lines: ["Cruzados, como en los escudos. Aquí las batallas son a mordiscos.", "El tenedor mide tres metros. La boca, todavía no la encuentran."], draw: (b, g) => {
    base(b, g, 1.6, 0.7, "#7fae6a"); for (const s of [-1, 1]) { const o = b.box(g, s * 0.05, 1.3, s * 0.09, 0.13, 2.1, 0.08, "#d5dade"); o.rotation.z = -s * 0.32; } const spoon = b.sphere(g, 0.52, 2.62, 0.09, 0.3, "#d5dade", 1.4); spoon.scale.z *= 0.3; spoon.rotation.z = -0.32; b.soft(g, -0.42, 2.38, -0.09, 0.44, 0.24, 0.08, "#d5dade", 0.04).rotation.z = 0.32; for (let i = 0; i < 4; i++) b.box(g, -0.66 + i * 0.13, 2.68 + i * 0.043, -0.09, 0.06, 0.52, 0.07, "#d5dade").rotation.z = 0.32;
  } },
  { label: "Queso del pueblo", w: 1.7, d: 1.3, h: 1.2, lines: ["Los agujeros son originales. Los mordiscos, también.", "Madurado dos años y vigilado por catorce ratones. Demasiados."], draw: (b, g) => {
    b.cylinder(g, 0, 0.08, 0, 0.84, 0.14, WOOD); const c = b.taper(g, -0.05, 0.58, 0, 0.82, 0.82, 0.84, "#f7cf5b", 3); c.rotation.y = 0.5; for (const [x, y, z, r] of [[0.1, 0.6, 0.42, 0.13], [-0.28, 0.42, 0.5, 0.09], [0.36, 0.36, 0.26, 0.1], [0, 1.0, 0.1, 0.12], [-0.3, 1.0, -0.1, 0.08]]) b.sphere(g, x, y, z, r, "#dca83a"); b.sphere(g, 0.62, 0.3, 0.52, 0.14, "#8f9bb0"); for (const s of [-1, 1]) b.sphere(g, 0.62 + s * 0.1, 0.44, 0.5, 0.08, "#f0b8c0");
  } },
  { label: "Bebida con bombilla", w: 0.9, d: 0.9, h: 2.4, lines: ["Medio litro de bebida y litro y medio de hielo.", "Rellenos gratis. La torre de agua del pueblo empezó a sospechar."], draw: (b, g) => { b.taper(g, 0, 0.8, 0, 0.32, 0.44, 1.56, "#c9473a", 16); b.cylinder(g, 0, 0.95, 0, 0.415, 0.34, CREAM); b.cylinder(g, 0, 1.62, 0, 0.48, 0.12, "#fffaf0"); b.tube(g, [[0.1, 1.6, 0], [0.14, 2.1, 0], [0.4, 2.36, 0]], 0.05, "#d9402f"); } },
  { label: "Puesto de especias", w: 1.8, d: 1, h: 1.9, lines: ["Merkén, comino, orégano y una sin etiqueta que da risa.", "Se compra con la nariz. La billetera solo acompaña."], draw: (b, g) => {
    b.soft(g, 0, 0.4, 0, 1.8, 0.8, 0.9, WOOD, 0.05); ["#d9402f", "#e8a83a", "#7a4630", "#7fae6a", "#c98a2c", "#f7cf5b"].forEach((c, i) => { const [x, z] = [-0.58 + (i % 3) * 0.58, i < 3 ? -0.2 : 0.22]; b.cylinder(g, x, 0.84, z, 0.22, 0.12, "#d8b98a"); b.taper(g, x, 1, z, 0.2, 0.02, 0.24, c, 10); }); for (const s of [-1, 1]) b.cylinder(g, s * 0.84, 1.2, -0.4, 0.04, 1.4, WOOD); for (let i = 0; i < 6; i++) b.box(g, -0.75 + i * 0.3, 1.86, -0.1, 0.3, 0.06, 0.9, i % 2 ? CREAM : "#c9473a").rotation.x = 0.22;
  } },
  { label: "Olla del pueblo", w: 4, d: 4, h: 7, far: true, lines: [], draw: (b, g) => { for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(g, x, 1.6, z, 0.22, 3.2, 0.22, "#8a6a5c"); b.cylinder(g, 0, 4.3, 0, 1.7, 2.4, "#c9473a"); b.cylinder(g, 0, 5.5, 0, 1.82, 0.2, "#e8745a"); b.sphere(g, 0, 5.55, 0, 1.7, "#d5dade", 0.45); b.sphere(g, 0, 6.45, 0, 0.26, INK); for (const s of [-1, 1]) b.hoop(g, s * 1.85, 4.8, 0, 0.34, 0.1, INK); for (let i = 0; i < 3; i++) b.sphere(g, 0.3 + i * 0.5, 7 + i * 0.6, 0, 0.4 + i * 0.15, "#fffdf6", 0.8); } },
  { label: "Bistró de la loma", w: 5, d: 4, h: 7, far: true, lines: [], draw: (b, g) => { b.soft(g, 0, 2.2, 0, 5, 4.4, 4, "#f4dfc0", 0.08); const roof = b.taper(g, 0, 5.2, 0, 3.4, 1.8, 1.7, "#5f7f9c", 4); roof.rotation.y = PI / 4; for (let i = 0; i < 3; i++) for (const y of [1.3, 3.2]) { b.soft(g, -1.5 + i * 1.5, y, 2.02, 0.8, 1.1, 0.08, GLOW, 0.05); b.box(g, -1.5 + i * 1.5, y - 0.66, 2.16, 1, 0.18, 0.24, "#c9473a"); } b.cylinder(g, 1.3, 6.4, 0, 0.3, 1.4, "#b9735a"); } },
  { label: "Tocón de los cien anillos", w: 1.5, d: 1.5, h: 0.9, lines: ["Alguien contó los anillos con alfileres. Llegó a ciento doce.", "Un alfiler dice «nació el abuelo». Otro dice «terremoto». El último dice «estacionamiento».", "Al lado salió un brote. Nadie lo plantó."], draw: (b, g) => {
    b.taper(g, 0, 0.27, 0, 0.72, 0.58, 0.54, "#6f5238", 14); b.cylinder(g, 0, 0.55, 0, 0.57, 0.03, "#d9b884"); for (const r of [0.13, 0.24, 0.35, 0.46]) b.hoop(g, 0, 0.568, 0, r, 0.009, "#a87f4e").rotation.x = PI / 2;
    [["#e2574a", 0.18], ["#5fa3cf", 0.33], ["#ffd24a", 0.5]].forEach(([c, r], i) => { const a = i * 0.5 + 0.4; b.cylinder(g, Math.sin(a) * Number(r), 0.63, Math.cos(a) * Number(r), 0.008, 0.14, "#d9dde0"); b.sphere(g, Math.sin(a) * Number(r), 0.71, Math.cos(a) * Number(r), 0.032, String(c)); });
    b.cylinder(g, 0.62, 0.3, 0.42, 0.022, 0.6, "#6f8f4a"); for (const k of [-1, 1]) b.sphere(g, 0.62 + k * 0.09, 0.62, 0.42, 0.09, "#7fae5a", 0.45);
  } },
];

// ------------------------------------------------------------ Centro de datos: ciudad del mañana
const [CYAN, NIGHT, GLASS, NEON] = ["#5ff0ff", "#26324a", "#7fb6d8", "#c08bff"];
const tower = (shape: number): Draw => (b, g, f) => {
  const { w, d, h } = f, skin = ["#3f587c", "#e4ecf2", "#5b6f96", "#2f8f9f"][shape], lit = shape === 1 ? "#6fb0d8" : "#9fe8ff";
  b.soft(g, 0, 0.5, 0, w + 0.4, 1, d + 0.4, "#cfd8df", 0.08); b.box(g, 0, 0.6, d / 2 + 0.22, 1.2, 0.9, 0.06, CYAN, false);
  const rows = Math.floor(h / 0.95);
  if (shape === 1) { b.cylinder(g, 0, h / 2, 0, w / 2, h, skin); for (let i = 1; i < rows; i++) b.cylinder(g, 0, i * 0.95 + 0.4, 0, w / 2 + 0.03, 0.42, i % 5 === 3 ? CYAN : lit); b.cylinder(g, 0, h + 0.1, 0, w * 0.62, 0.24, "#fbfdff"); b.hoop(g, 0, h + 0.7, 0, w * 0.4, 0.1, CYAN).rotation.x = PI / 2; } else {
    const steps = shape === 2 ? 3 : 1; for (let s = 0; s < steps; s++) { const [k, top] = [1 - s * 0.24, h * (s + 1) / steps], low = h * s / steps; b.soft(g, 0, (low + top) / 2, 0, w * k, top - low, d * k, skin, 0.1); for (let y = low + 1.2; y < top - 0.4; y += 0.95) { b.box(g, 0, y, d * k / 2 + 0.02, w * k * 0.84, 0.46, 0.04, (y * 7 | 0) % 6 === 2 ? GLOW : lit, false); b.box(g, w * k / 2 + 0.02, y, 0, 0.04, 0.46, d * k * 0.84, (y * 5 | 0) % 6 === 1 ? GLOW : lit, false); } b.box(g, 0, top + 0.05, 0, w * k + 0.12, 0.12, d * k + 0.12, CYAN); }
    if (shape === 3) { for (const x of [-1, 1]) b.box(g, x * w / 2, h / 2, d / 2, 0.14, h, 0.14, NEON, false); b.soft(g, 0, h + 0.5, 0, w * 0.6, 0.9, d * 0.6, NIGHT, 0.1); }
  }
  b.cylinder(g, 0, h + 1.4, 0, 0.06, 2.2, STEEL); b.sphere(g, 0, h + 2.5, 0, 0.14, "#ff5f7a");
};
const DATA: Omit<VibePiece, "zone">[] = [
  { label: "Robot de barrio", w: 1, d: 0.9, h: 1.9, often: 2, lines: ["«Hola, vecino. Batería al 80 %. Ánimo al 100 %».", "Saluda en catorce idiomas. En todos dice que evacúes con calma."], draw: (b, g, _f, n) => {
    const c = ["#f4f8fb", "#5fb4d8", "#f2b84e", "#e8748a"][n]; b.cylinder(g, 0, 0.12, 0, 0.36, 0.2, INK); b.box(g, 0, 0.24, 0, 0.5, 0.05, 0.5, CYAN, false); b.soft(g, 0, 0.72, 0, 0.62, 0.86, 0.5, c, 0.16); b.soft(g, 0, 0.8, 0.25, 0.36, 0.28, 0.05, NIGHT, 0.04); b.box(g, 0, 0.8, 0.285, 0.24, 0.05, 0.02, "#7dffb0", false); b.cylinder(g, 0, 1.2, 0, 0.1, 0.14, STEEL); b.soft(g, 0, 1.46, 0, 0.72, 0.46, 0.48, c, 0.16); b.soft(g, 0, 1.46, 0.23, 0.56, 0.28, 0.06, NIGHT, 0.06); for (const s of [-1, 1]) { b.sphere(g, s * 0.13, 1.47, 0.27, 0.06, CYAN); b.tube(g, [[s * 0.32, 0.98, 0], [s * 0.5, 0.8, 0.06], [s * 0.46, s > 0 ? 1.2 : 0.5, 0.2]], 0.06, STEEL); b.sphere(g, s * 0.46, s > 0 ? 1.24 : 0.46, 0.2, 0.09, c); } b.cylinder(g, 0, 1.78, 0, 0.025, 0.2, STEEL); b.sphere(g, 0, 1.9, 0, 0.06, "#ff5f7a");
  } },
  { label: "Quiosco holográfico", w: 1.3, d: 1.3, h: 2.5, often: 2, lines: ["El planeta gira en el aire. Si lo tocas, te dice que te laves las manos.", "Noticia flotante: «Hoy tampoco se cayó la red». Aplausos."], draw: (b, g) => { b.cylinder(g, 0, 0.14, 0, 0.62, 0.28, NIGHT); b.cylinder(g, 0, 0.3, 0, 0.5, 0.06, CYAN); b.taper(g, 0, 0.62, 0, 0.3, 0.2, 0.6, "#e4ecf2", 12); b.cylinder(g, 0, 0.95, 0, 0.32, 0.06, CYAN); b.sphere(g, 0, 1.72, 0, 0.42, "#6fd6f2"); b.sphere(g, 0.12, 1.84, 0.2, 0.26, "#8ff0c0", 0.8); b.hoop(g, 0, 1.72, 0, 0.64, 0.03, NEON).rotation.x = 1.2; b.hoop(g, 0, 1.72, 0, 0.56, 0.025, CYAN).rotation.y = 0.8; } },
  { label: "Pista de drones", w: 1.8, d: 1.8, h: 1.7, lines: ["Reparto en ocho minutos. En siete, si no hay gaviotas.", "Trae un paquete para ti. Es otro dron, más chico, con otro paquete."], draw: (b, g) => { b.cylinder(g, 0, 0.1, 0, 0.88, 0.2, "#cfd8df"); b.cylinder(g, 0, 0.21, 0, 0.66, 0.03, NIGHT); b.hoop(g, 0, 0.23, 0, 0.5, 0.03, CYAN).rotation.x = PI / 2; b.soft(g, 0, 1.2, 0, 0.5, 0.2, 0.5, "#f4f8fb", 0.08); b.sphere(g, 0, 1.18, 0.26, 0.07, CYAN); b.soft(g, 0, 0.92, 0, 0.36, 0.3, 0.36, "#c99a62", 0.03); for (const x of [-1, 1]) for (const z of [-1, 1]) { b.box(g, x * 0.3, 1.26, z * 0.3, 0.4, 0.05, 0.05, STEEL).rotation.y = -x * z * PI / 4; b.cylinder(g, x * 0.46, 1.34, z * 0.46, 0.24, 0.02, "#a9dcea"); } b.cylinder(g, 0, 0.55, 0, 0.03, 0.6, "#a9e8ff"); } },
  { label: "Auto flotante", w: 2.4, d: 1.3, h: 1.3, lines: ["No tiene ruedas. Tampoco tiene dónde estacionar.", "Va a treinta centímetros del suelo y a ningún apuro."], draw: (b, g, _f, n) => { b.box(g, 0, 0.04, 0, 1.9, 0.04, 0.9, CYAN, false); for (const x of [-0.7, 0.7]) b.cylinder(g, x, 0.3, 0, 0.3, 0.14, "#6fd6f2"); b.soft(g, 0, 0.6, 0, 2.3, 0.44, 1.15, ["#f4f8fb", "#3f587c", "#e8748a", "#f2b84e"][n], 0.2); b.sphere(g, 0, 0.8, 0, 0.6, GLASS, 0.62); b.box(g, 1.13, 0.6, 0, 0.05, 0.08, 0.8, GLOW, false); b.box(g, -1.13, 0.6, 0, 0.05, 0.08, 0.8, "#ff5f7a", false); } },
  { label: "Monolito de datos", w: 1.1, d: 0.8, h: 2.8, often: 2, lines: ["Aquí viven tres millones de fotos de almuerzos. Y una de un tío.", "Zumba en do mayor. Dicen que si tarareas, baja el consumo."], draw: (b, g, _f, n) => { b.soft(g, 0, 0.1, 0, 1.1, 0.2, 0.8, "#cfd8df", 0.04); b.soft(g, 0, 1.45, 0, 0.86, 2.6, 0.5, NIGHT, 0.06); for (let i = 0; i < 9; i++) { b.box(g, 0, 0.45 + i * 0.25, 0.26, 0.66, 0.08, 0.02, "#3f587c", false); b.box(g, -0.24 + (i * 3 % 5) * 0.12, 0.45 + i * 0.25, 0.28, 0.1, 0.06, 0.02, [CYAN, "#7dffb0", "#ffd98a"][(i + n) % 3], false); } b.box(g, 0, 2.78, 0, 0.9, 0.06, 0.54, CYAN); } },
  { label: "Cápsula de carga", w: 1.3, d: 1.3, h: 2.3, lines: ["Para robots cansados. Los bomberos hacen fila igual.", "Diez minutos y sales al 100 %. O dormido. Cuenta igual."], draw: (b, g) => { b.cylinder(g, 0, 0.14, 0, 0.62, 0.28, "#cfd8df"); b.cylinder(g, 0, 1.15, -0.1, 0.48, 1.8, "#e4ecf2"); b.soft(g, 0, 1.15, 0.24, 0.62, 1.5, 0.3, GLASS, 0.12); b.sphere(g, 0, 2.05, -0.1, 0.48, "#e4ecf2", 0.5); for (const y of [0.5, 1.8]) b.hoop(g, 0, y, -0.1, 0.5, 0.04, "#7dffb0").rotation.x = PI / 2; } },
  { label: "Pantalla flotante", w: 2.4, d: 0.6, h: 2.8, lines: ["«Mañana: sol, viento sur y ningún incendio. Depende de ti».", "Anuncio: «Compre nube». Y abajo, en chiquito: «no llueve»."], draw: (b, g, _f, n) => { for (const x of [-0.8, 0.8]) { b.soft(g, x, 0.12, 0, 0.4, 0.24, 0.5, "#cfd8df", 0.05); b.cylinder(g, x, 0.36, 0, 0.12, 0.2, CYAN); } b.soft(g, 0, 1.9, 0, 2.4, 1.3, 0.14, NIGHT, 0.08); b.box(g, 0, 1.9, 0.08, 2.2, 1.1, 0.02, ["#2f8f9f", "#7a5ab8", "#d8587a", "#3f78c0"][n], false); blockText(b, g, ["ROBOT", "NUBE", "CHIP", "DATA"][n], 0, 1.98, 0.12, 1.7, 0.5, "#f4f8fb"); for (let i = 0; i < 6; i++) b.box(g, -0.8 + i * 0.32, 1.46 + (i * 3 % 4) * 0.03, 0.1, 0.2, 0.1 + (i * 3 % 4) * 0.06, 0.02, CYAN, false); } },
  ...[0, 1, 2].map((n): Omit<VibePiece, "zone"> => ({ label: "Torre de oficinas", w: 2.5, d: 2.5, h: 5 + n * 0.9, often: 2, lines: ["Aquí programan los semáforos para que saluden.", "El ascensor habla. A veces se guarda cosas."], draw: tower(n) })),
  ...[0, 1, 2, 3].map((n): Omit<VibePiece, "zone"> => ({ label: "Rascacielos tecnológico", w: 4 + (n % 2) * 0.4, d: 4 + (n % 2) * 0.4, h: 11 + n * 2.6, far: true, often: 2, lines: ["Sesenta pisos de ideas y un solo extintor por piso. Bien puesto, eso sí.", "En la azotea hay una huerta. La riegan los robots y se la comen los programadores."], draw: tower(n) })),
];

// ------------------------------------------------------------ Playa: verano y paz
const BEACH: Omit<VibePiece, "zone">[] = [
  { label: "Quitasol y toallas", w: 2.2, d: 1.8, h: 2.3, often: 2, lines: ["Reservado con una toalla desde las seis de la mañana. Nadie ha venido.", "Media hora de sombra vale por una de siesta."], draw: (b, g, _f, n) => { const c = ["#e8745a", "#f2b84e", "#4fa8b8", "#e58fb0"][n]; for (const s of [-1, 1]) { b.box(g, s * 0.6, 0.03, 0.3, 0.7, 0.05, 1.3, s > 0 ? c : "#fbf3df"); b.box(g, s * 0.6, 0.06, 0.3, 0.7, 0.01, 0.2, s > 0 ? "#fbf3df" : c, false); b.soft(g, s * 0.6, 0.1, -0.2, 0.46, 0.12, 0.24, "#fffaf0", 0.05); } b.cylinder(g, 0, 1.05, -0.3, 0.04, 2.1, CREAM); for (let i = 0; i < 8; i++) { const a = i * PI / 4, p = b.taper(g, 0, 2, -0.3, 1.05, 0.05, 0.5, i % 2 ? c : "#fbf3df", 8); p.scale.set(1 - i * 0.004, 1, 1 - i * 0.004); p.rotation.y = a; if (i > 1) { g.remove(p); b.box(g, Math.sin(a) * 0.52, 2.01, -0.3 + Math.cos(a) * 0.52, 0.16, 0.05, 0.98, i % 2 ? "#fbf3df" : c, false).rotation.set(0.45, a, 0, "YXZ"); } } } },
  { label: "Hamaca", w: 2.8, d: 1, h: 1.9, often: 2, lines: ["Se mece sola. Es el viento, o es la envidia.", "Letrero: «Prohibido trabajar a menos de dos metros»."], draw: (b, g) => { for (const s of [-1, 1]) b.cylinder(g, s * 1.3, 0.9, 0, 0.08, 1.8, WOOD).rotation.z = -s * 0.12; for (let i = 0; i < 7; i++) { const x = -0.9 + i * 0.3, y = 0.55 + x * x * 0.42, o = b.box(g, x, y, 0, 0.32, 0.05, 0.8, i % 2 ? "#fbf3df" : "#4fa8b8"); o.rotation.z = Math.atan(0.84 * x); } for (const s of [-1, 1]) b.tube(g, [[s * 1, 0.96, 0], [s * 1.18, 1.2, 0], [s * 1.36, 1.5, 0]], 0.03, CREAM); b.soft(g, -0.72, 0.9, 0, 0.3, 0.14, 0.5, "#f2b84e", 0.06); } },
  { label: "Helado que no se derrite", w: 1.1, d: 1.1, h: 2.6, lines: ["Lúcuma, frutilla y chirimoya. De yeso, avisan, después del primer lengüetazo.", "Las gaviotas lo han intentado. Todas."], draw: (b, g) => { b.cylinder(g, 0, 0.1, 0, 0.5, 0.2, "#fbf3df"); b.taper(g, 0, 0.85, 0, 0.1, 0.42, 1.4, "#dca35a", 12); for (const [x, y, z, c] of [[-0.2, 1.7, 0, "#f4a6b8"], [0.22, 1.7, 0.06, "#f7d77a"], [0, 2.08, 0, "#fffaf0"]] as const) b.sphere(g, x, y, z, 0.34, c); b.sphere(g, 0, 2.42, 0, 0.1, "#d9402f"); const w = b.box(g, 0.32, 2.26, -0.08, 0.1, 0.6, 0.1, "#c98a4a"); w.rotation.z = -0.4; } },
  { label: "Tablas en la arena", w: 1.9, d: 0.7, h: 2.3, often: 2, lines: ["La de rayas es rápida. La de flores es valiente.", "Se pide prestada con una sonrisa y se devuelve sin arena."], draw: (b, g) => { ["#4fa8b8", "#f2b84e", "#e8745a"].forEach((c, i) => { const x = (i - 1) * 0.58, o = b.sphere(g, x, 1.1, 0, 0.26, c, 4.2); o.scale.z *= 0.24; o.rotation.z = (i - 1) * -0.08; const s = b.box(g, x, 1.1, 0.065, 0.08, 1.7, 0.02, CREAM, false); s.rotation.z = (i - 1) * -0.08; }); b.box(g, 0, 0.62, -0.1, 1.9, 0.09, 0.08, WOOD); b.sphere(g, 0, 0.02, 0, 0.8, "#f0dcae", 0.16); } },
  { label: "Flamenco inflable", w: 1.8, d: 1.3, h: 1.6, lines: ["Capitán de la piscina natural. Ascendió por flotar mejor que nadie.", "Se desinfla un poquito cuando le cuentan penas."], draw: (b, g) => { b.hoop(g, 0, 0.26, 0, 0.6, 0.24, "#f48fb0").rotation.x = PI / 2; b.tube(g, [[0.55, 0.3, 0], [0.82, 0.9, 0], [0.6, 1.3, 0], [0.76, 1.42, 0]], 0.13, "#f48fb0"); b.sphere(g, 0.76, 1.42, 0, 0.19, "#f48fb0"); b.sphere(g, 0.96, 1.36, 0, 0.09, INK); for (const s of [-1, 1]) b.sphere(g, 0.82, 1.48, s * 0.15, 0.04, INK); b.sphere(g, -0.68, 0.56, 0, 0.2, "#f7b3c8", 1.3); } },
  { label: "Barra de jugos", w: 2.2, d: 1.5, h: 2.6, lines: ["Jugo de melón con vista al mar. La vista va incluida.", "Hoy no hay prisa. Mañana tampoco. Vuelva pasado y vemos."], draw: (b, g) => { b.soft(g, 0, 0.5, 0.3, 2, 1, 0.6, "#c99a62", 0.05); for (let i = 0; i < 9; i++) b.cylinder(g, -0.92 + i * 0.23, 0.48, 0.62, 0.09, 0.94, i % 2 ? "#d8b06a" : "#c99a52"); b.soft(g, 0, 1.04, 0.32, 2.2, 0.1, 0.8, WOOD, 0.03); for (const x of [-0.95, 0.95]) for (const z of [-0.6, 0.55]) b.cylinder(g, x, 1.05, z, 0.06, 2.1, WOOD); const roof = b.taper(g, 0, 2.3, 0, 1.6, 0.2, 0.7, "#dcb75c", 4); roof.rotation.y = PI / 4; ["#f28a2e", "#f4a6b8", "#8fc43a"].forEach((c, i) => { b.cylinder(g, -0.5 + i * 0.5, 1.22, 0.4, 0.09, 0.26, c); b.cylinder(g, -0.46 + i * 0.5, 1.42, 0.4, 0.015, 0.2, CREAM); }); } },
  { label: "Campanas de conchas", w: 1.2, d: 0.6, h: 2.2, lines: ["Suenan como si el mar pensara en voz alta.", "Cierra los ojos. Eso era. Ya puedes seguir."], draw: (b, g) => { for (const s of [-1, 1]) b.cylinder(g, s * 0.52, 1.05, 0, 0.05, 2.1, "#c9b795"); b.cylinder(g, 0, 2.06, 0, 0.05, 1.24, "#c9b795").rotation.z = PI / 2; for (let i = 0; i < 6; i++) { const l = 0.5 + (i * 5 % 4) * 0.18, x = -0.4 + i * 0.16; b.cylinder(g, x, 2.04 - l / 2, 0, 0.012, l, CREAM); for (let k = 1; k < 3; k++) b.sphere(g, x, 2.04 - l * k / 2, 0, 0.075, ["#f7c9b8", "#fffaf0", "#a9dcd8"][(i + k) % 3], 0.8); } } },
  { label: "Cabañas de colores", w: 5, d: 3, h: 4, far: true, lines: [], draw: (b, g) => { ["#4fa8b8", "#f2b84e", "#e8745a"].forEach((c, i) => { const x = (i - 1) * 1.7; for (const s of [-1, 1]) b.cylinder(g, x + s * 0.55, 0.4, 0, 0.08, 0.8, WOOD); b.soft(g, x, 1.7, 0, 1.45, 1.8, 2, c, 0.05); b.gable(g, x, 2.6, 1, 1.6, 0.9, 0.1, c); for (const s of [-1, 1]) b.box(g, x + s * 0.42, 3.02, 0, 1.24, 0.12, 2.3, "#fbf3df").rotation.z = -s * 0.82; b.box(g, x, 1.5, 1.03, 0.6, 1.2, 0.05, "#fbf3df"); }); } },
];

// ------------------------------------------------------------ Represa: lagos, agua y viento
const LAKE: Omit<VibePiece, "zone">[] = [
  { label: "Rueda de agua", w: 2.4, d: 1.2, h: 2.4, lines: ["Gira con lo que el lago regala. Ni una gota se pierde: solo pasea.", "Muele harina los lunes y pensamientos el resto de la semana."], draw: (b, g) => { for (const z of [-0.5, 0.5]) for (const s of [-1, 1]) b.box(g, s * 0.36, 0.6, z, 0.12, 1.36, 0.1, WOOD).rotation.z = s * 0.42; b.hoop(g, 0, 1.24, -0.24, 0.98, 0.07, "#8a5f3d"); b.hoop(g, 0, 1.24, 0.24, 0.98, 0.07, "#8a5f3d"); b.cylinder(g, 0, 1.24, 0, 0.1, 1.2, INK).rotation.x = PI / 2; for (let i = 0; i < 10; i++) { const a = i * PI / 5; b.box(g, Math.sin(a) * 0.98, 1.24 + Math.cos(a) * 0.98, 0, 0.3, 0.05, 0.5, i % 2 ? "#6fb7d8" : "#a8744a").rotation.z = -a; if (i < 5) b.box(g, 0, 1.24, 0.24, 0.06, 1.9, 0.05, "#a8744a").rotation.z = -a; } b.soft(g, 0, 0.08, 0, 2.2, 0.14, 0.9, "#6fb7d8", 0.06); } },
  { label: "Estante de canoas", w: 2.8, d: 1, h: 1.9, often: 2, lines: ["Tres canoas y dos chalecos por canoa. Así se reman los lagos.", "La verde se llama Paciencia. La roja, Mojada."], draw: (b, g) => { for (const x of [-0.8, 0.8]) { b.box(g, x, 0.9, -0.3, 0.1, 1.8, 0.1, WOOD); for (let i = 0; i < 3; i++) b.box(g, x, 0.3 + i * 0.58, 0.05, 0.09, 0.08, 0.8, WOOD); } ["#5f9f8a", "#c9573f", "#e0a83a"].forEach((c, i) => { const o = b.sphere(g, 0, 0.52 + i * 0.58, 0.08, 1.36, c, 0.13); o.scale.z = 0.56; const k = b.sphere(g, 0, 0.62 + i * 0.58, 0.08, 1.1, WOOD, 0.06); k.scale.z = 0.36; }); } },
  { label: "Trucha saltarina", w: 1.7, d: 1, h: 2.1, lines: ["La que se escapó. Aquí todos la tuvieron «así de cerca».", "Mide lo que mide el cuento, más un poquito cada año."], draw: (b, g) => { b.cylinder(g, 0, 0.1, 0, 0.72, 0.2, "#6fb7d8"); for (let i = 0; i < 6; i++) b.sphere(g, Math.sin(i) * 0.5, 0.28, Math.cos(i) * 0.36, 0.15, "#d9f0fa", 1.4); b.tube(g, [[-0.42, 0.3, 0], [-0.4, 0.95, 0], [0, 1.45, 0], [0.45, 1.4, 0]], 0.24, "#7f9fae"); b.sphere(g, 0.52, 1.36, 0, 0.27, "#8fb0be"); b.sphere(g, 0.64, 1.44, 0.2, 0.05, INK); for (const s of [-1, 1]) b.box(g, 0.02 + s * 0.02, 1.76, s * 0.02, 0.34, 0.3, 0.05, "#e8745a").rotation.z = 0.5; for (let i = 0; i < 5; i++) b.sphere(g, -0.36 + i * 0.16, 0.95 + i * 0.11, 0.22, 0.05, "#e8745a"); } },
  { label: "Muelle de pesca", w: 2.2, d: 1.3, h: 1.6, lines: ["Balde, caña y silencio. El almuerzo es negociable.", "Se devuelve lo chico. Y lo que mira con pena."], draw: (b, g) => { for (let i = 0; i < 7; i++) b.box(g, -0.94 + i * 0.31, 0.3, 0, 0.28, 0.08, 1.3, i % 2 ? "#b98a5c" : "#a87a4e"); for (const x of [-0.9, 0.9]) for (const z of [-0.5, 0.5]) b.cylinder(g, x, 0.3, z, 0.08, 0.62, "#7a5636"); b.taper(g, 0.5, 0.52, 0.2, 0.15, 0.2, 0.34, "#5f8fae", 12); b.sphere(g, 0.5, 0.7, 0.2, 0.15, "#8fb0be", 0.5); b.box(g, -0.5, 0.95, 0, 0.04, 1.5, 0.04, WOOD).rotation.z = 0.5; b.soft(g, -0.1, 0.46, -0.2, 0.44, 0.24, 0.34, "#e8745a", 0.05); b.hoop(g, 0.95, 0.72, 0.52, 0.2, 0.06, "#fbf3df"); } },
  { label: "Boya del lago", w: 1.1, d: 1.1, h: 2, lines: ["Marca hasta dónde llega el nadar tranquilo.", "Se vino a tierra a secarse. Le gustó."], draw: (b, g) => { b.cylinder(g, 0, 0.26, 0, 0.5, 0.36, "#d9402f"); b.cylinder(g, 0, 0.46, 0, 0.52, 0.1, "#fbf3df"); for (let i = 0; i < 3; i++) { const a = i * 2.1; b.box(g, Math.sin(a) * 0.2, 1.05, Math.cos(a) * 0.2, 0.06, 1.1, 0.06, "#d9402f"); } b.cylinder(g, 0, 1.6, 0, 0.24, 0.08, "#fbf3df"); b.sphere(g, 0, 1.78, 0, 0.16, "#ffd98a"); } },
  { label: "Gota de la represa", w: 1.4, d: 1.4, h: 2.4, lines: ["Monumento a la gota que faltaba. Llegó un martes.", "Un baño corto deja llena esta gota cien veces."], draw: (b, g) => { base(b, g, 1.4, 1.4, "#8fa3ae"); b.sphere(g, 0, 1.05, 0, 0.58, "#5fb0dc"); b.taper(g, 0, 1.78, 0, 0.46, 0.03, 1, "#5fb0dc", 16); b.sphere(g, -0.2, 1.24, 0.42, 0.13, "#d9f0fa", 1.4); for (const s of [-1, 1]) b.sphere(g, s * 0.16, 1.06, 0.54, 0.055, INK); b.hoop(g, 0, 0.98, 0.53, 0.12, 0.025, INK, PI).rotation.z = PI; } },
  { label: "Casa de botes", w: 5, d: 3.4, h: 4, far: true, lines: [], draw: (b, g) => { b.soft(g, 0, 1.3, 0, 5, 2.6, 3.4, "#7f9f8a", 0.06); b.gable(g, 0, 2.6, 1.7, 5.2, 1.4, 0.12, "#8fae98"); for (const s of [-1, 1]) b.box(g, s * 1.32, 3.32, 0, 3, 0.16, 3.8, "#5a6f7a").rotation.z = -s * 0.49; b.box(g, 0, 1, 1.74, 2.4, 1.9, 0.06, "#4a3b30"); const o = b.sphere(g, 0, 0.5, 2, 0.9, "#c9573f", 0.4); o.scale.x = 1.2; } },
  { label: "Nido de colores", w: 1, d: 1, h: 2.3, lines: ["Está hecho con bombillas, cordel y una bolsa. De lejos parece un adorno.", "Los huevos son de verdad. Lo demás, no.", "Usó lo que encontró. Buscó ramas primero."], draw: (b, g) => {
    b.cylinder(g, 0, 0.9, 0, 0.12, 1.8, WOOD); for (const [k, h] of [[1, 1.5], [-1, 1.2]]) b.cylinder(g, k * 0.24, h, 0, 0.05, 0.56, WOOD).rotation.z = -k * 0.9;
    b.hoop(g, 0, 1.86, 0, 0.27, 0.09, "#a98a5a").rotation.x = PI / 2; b.cylinder(g, 0, 1.8, 0, 0.26, 0.06, "#8a6f48");
    ["#e2574a", "#5fa3cf", "#ffd24a", "#fffdf6", "#7fc4b4", "#e58fb0"].forEach((c, i) => { const a = i * 1.05, o = b.cylinder(g, Math.sin(a) * 0.27, 1.9, Math.cos(a) * 0.27, 0.018, 0.44, c); o.rotation.set(1.3, a + 1.2, 0.3); });
    for (const [x, z] of [[-0.07, 0.03], [0.08, 0.05], [0, -0.08]]) b.sphere(g, x, 1.91, z, 0.075, "#e6efe9", 1.25);
  } },
  { label: "Columpio vacío", w: 2, d: 1.2, h: 2.4, lines: ["El árbol se quemó por un lado. La rama del columpio aguantó.", "Las cuerdas las cambiaron este año. Todavía no viene nadie.", "Se mueve un poco. Hoy no hay viento."], draw: (b, g) => {
    b.taper(g, -0.7, 1.1, 0, 0.24, 0.15, 2.2, "#2f2a28"); b.cylinder(g, 0.05, 2.1, 0, 0.09, 1.6, "#4a4038").rotation.z = PI / 2 - 0.08; b.cylinder(g, -0.95, 1.9, 0, 0.05, 0.6, "#2f2a28").rotation.z = 0.8;
    for (const k of [-1, 1]) b.cylinder(g, 0.35 + k * 0.22, 1.28, 0, 0.018, 1.56, "#c9b48a"); b.soft(g, 0.35, 0.5, 0, 0.56, 0.06, 0.24, "#a9794c", 0.02);
    b.cylinder(g, -0.42, 0.14, 0.32, 0.03, 0.28, "#6f8f4a"); for (const k of [-1, 1]) b.sphere(g, -0.42 + k * 0.07, 0.3, 0.32, 0.07, "#7fae5a", 0.5);
  } },
];

// ------------------------------------------------------------ Laboratorio: ciencia curiosa
const LAB: Omit<VibePiece, "zone">[] = [
  { label: "Matraz gigante", w: 1.6, d: 1.6, h: 2.5, often: 2, lines: ["Burbujea en verde. Es jugo de pepino. Casi seguro.", "Se mira con lentes y se huele con la mano, nunca con la nariz encima."], draw: (b, g, _f, n) => { const c = ["#8fe07a", "#c08bff", "#ff9ac0", "#6fd6f2"][n]; b.cylinder(g, 0, 0.1, 0, 0.76, 0.2, "#dfe6ea"); b.taper(g, 0, 0.72, 0, 0.72, 0.42, 1.04, c, 18); b.taper(g, 0, 1.5, 0, 0.42, 0.22, 0.54, "#d5eef2", 18); b.cylinder(g, 0, 2, 0, 0.21, 0.5, "#d5eef2"); b.hoop(g, 0, 2.26, 0, 0.24, 0.05, "#fbfdff").rotation.x = PI / 2; for (let i = 0; i < 6; i++) b.sphere(g, Math.sin(i * 1.7) * 0.4, 0.5 + i * 0.14, Math.cos(i * 1.7) * 0.4 + 0.12, 0.09 + (i % 3) * 0.03, "#fbfdff"); b.sphere(g, 0.12, 2.52, 0, 0.13, c); } },
  { label: "Escultura de ADN", w: 1.2, d: 1.2, h: 3.2, lines: ["La receta de un conejo en un paso de escalera. Lleva zanahoria.", "Nos parecemos casi todo. El resto es peinado."], draw: (b, g) => { b.cylinder(g, 0, 0.12, 0, 0.6, 0.24, "#dfe6ea"); for (let i = 0; i < 12; i++) { const a = i * 0.55, y = 0.42 + i * 0.24, [x, z] = [Math.cos(a) * 0.42, Math.sin(a) * 0.42]; b.sphere(g, x, y, z, 0.13, "#e8748a"); b.sphere(g, -x, y, -z, 0.13, "#5fb4d8"); b.cylinder(g, 0, y, 0, 0.035, 0.84, i % 2 ? "#f2c14e" : "#8fd08a").rotation.set(PI / 2, 0, PI / 2 + 0, "XYZ"); g.children[g.children.length - 1].rotation.set(0, -a, PI / 2, "YXZ"); } } },
  { label: "Átomo de plaza", w: 1.8, d: 1.2, h: 2.6, lines: ["Los electrones están atornillados. Se escapaban en primavera.", "Todo está hecho de esto. Hasta los lunes."], draw: (b, g) => { base(b, g, 1.2, 1.2, "#a9b8c0"); b.cylinder(g, 0, 0.7, 0, 0.07, 0.8, STEEL); for (const [x, y, z, c] of [[0, 0, 0, "#e8748a"], [0.15, 0.12, 0.05, "#5fb4d8"], [-0.14, 0.1, 0.06, "#f2c14e"], [0.02, -0.13, 0.12, "#5fb4d8"]] as const) b.sphere(g, x, 1.7 + y, z, 0.18, c); for (let i = 0; i < 3; i++) { const o = b.hoop(g, 0, 1.7, 0, 0.8, 0.03, "#8fa3ae"); o.rotation.set(1.2, 0, i * PI / 3, "ZXY"); b.sphere(g, Math.cos(i * PI / 3) * 0.8, 1.7 + Math.sin(i * PI / 3) * 0.8, 0, 0.1, "#7dffb0"); } } },
  { label: "Microscopio monumental", w: 1.5, d: 1.5, h: 2.7, lines: ["Mirando por aquí, una pulga saluda con sombrero.", "Lo chiquito también cuenta. Lo pequeñísimo, más."], draw: (b, g) => { b.soft(g, 0, 0.14, 0, 1.3, 0.28, 1.4, "#4a5a7a", 0.08); b.tube(g, [[0, 0.3, -0.5], [0, 1.2, -0.66], [0, 1.9, -0.3]], 0.15, "#e4ecf2"); b.soft(g, 0, 0.92, 0.1, 0.9, 0.1, 0.8, INK, 0.03); b.sphere(g, 0, 1, 0.16, 0.14, "#8fe07a", 0.5); const t = b.cylinder(g, 0, 1.92, 0, 0.2, 1.1, "#e4ecf2"); t.rotation.x = -0.3; b.cylinder(g, 0, 1.3, 0.16, 0.12, 0.4, STEEL).rotation.x = -0.3; b.cylinder(g, 0, 2.5, -0.18, 0.24, 0.2, INK).rotation.x = -0.3; } },
  { label: "Gradilla de tubos", w: 2, d: 0.8, h: 1.8, often: 2, lines: ["Rojo, azul y uno que cambia cuando nadie mira.", "Etiqueta: «No beber». Alguien escribió abajo: «¿ni un poquito?»."], draw: (b, g) => { for (const y of [0.34, 0.95]) b.soft(g, 0, y, 0, 2, 0.12, 0.6, "#c99a62", 0.03); for (const s of [-1, 1]) b.box(g, s * 0.95, 0.55, 0, 0.1, 1.1, 0.6, WOOD); ["#e8748a", "#5fb4d8", "#f2c14e", "#8fe07a", "#c08bff"].forEach((c, i) => { const x = -0.7 + i * 0.35, h = 0.5 + (i * 3 % 4) * 0.14; b.cylinder(g, x, 0.22 + h / 2, 0, 0.13, h, c); b.sphere(g, x, 0.24, 0, 0.13, c); b.cylinder(g, x, 0.22 + h + (1.5 - h) / 2, 0, 0.125, 1.5 - h, "#e4f4f6"); b.hoop(g, x, 1.72, 0, 0.13, 0.03, "#fbfdff").rotation.x = PI / 2; }); } },
  { label: "Brazo robótico", w: 1.3, d: 1.3, h: 2.4, lines: ["Sabe soldar, servir té y hacer orejas de conejo en las fotos.", "Dentro del círculo amarillo manda él. Tú, por fuera."], draw: (b, g) => { b.cylinder(g, 0, 0.03, 0, 0.64, 0.05, "#f2c14e"); b.cylinder(g, 0, 0.22, 0, 0.36, 0.38, "#4a5a7a"); b.box(g, 0.1, 0.95, 0, 0.26, 1.2, 0.26, "#f28a2e").rotation.z = -0.25; b.sphere(g, 0.26, 1.55, 0, 0.2, INK); b.box(g, -0.08, 1.86, 0, 0.9, 0.2, 0.2, "#f28a2e").rotation.z = -0.7; b.sphere(g, -0.42, 2.14, 0, 0.13, INK); b.cylinder(g, -0.42, 1.94, 0, 0.05, 0.3, STEEL); for (const s of [-1, 1]) b.box(g, -0.42 + s * 0.09, 1.74, 0, 0.05, 0.2, 0.08, STEEL); b.sphere(g, -0.42, 1.58, 0, 0.12, "#8fe07a"); } },
  { label: "Observatorio", w: 4.4, d: 4.4, h: 6, far: true, lines: [], draw: (b, g) => { b.cylinder(g, 0, 1.6, 0, 2.1, 3.2, "#eef3f5"); b.cylinder(g, 0, 3.2, 0, 2.24, 0.24, "#5fb4d8"); b.sphere(g, 0, 3.3, 0, 2.05, "#b9cdd8", 0.95); b.box(g, 0.5, 4.5, 0.9, 0.7, 1.9, 1.5, NIGHT).rotation.set(-0.6, 0.5, 0); b.cylinder(g, 0.9, 5, 1.5, 0.3, 1.9, "#fbfdff").rotation.set(0.8, 0, -0.4); } },
];

// ------------------------------------------------------------ Centro: ciudad viva
const CITY: Omit<VibePiece, "zone">[] = [
  { label: "Quiosco de diarios", w: 1.7, d: 1.2, h: 2.4, often: 2, lines: ["Titular: «Ayer no se quemó nada». Agotado.", "Diarios, dulces y opiniones. Las opiniones van gratis."], draw: (b, g) => { b.soft(g, 0, 1, 0, 1.6, 2, 1, "#3f7f5f", 0.06); b.box(g, 0, 1.3, 0.52, 1.2, 0.8, 0.04, GLOW, false); b.soft(g, 0, 0.8, 0.6, 1.4, 0.08, 0.36, WOOD, 0.02); ["#e8745a", "#fffaf0", "#5fa3cf", "#f2c14e"].forEach((c, i) => b.box(g, -0.48 + i * 0.32, 0.88, 0.62, 0.24, 0.08, 0.28, c)); for (let i = 0; i < 6; i++) b.box(g, -0.7 + i * 0.28, 1.96, 0.72, 0.28, 0.06, 0.6, i % 2 ? CREAM : "#c9473a").rotation.x = 0.4; b.soft(g, 0, 2.16, 0, 1.8, 0.2, 1.2, "#2f5f48", 0.05); } },
  { label: "Reloj de la esquina", w: 0.8, d: 0.8, h: 3.3, lines: ["Va cinco minutos adelantado. Por eso aquí todos llegan justo.", "Punto de encuentro oficial de media ciudad y tres palomas."], draw: (b, g) => { b.cylinder(g, 0, 0.16, 0, 0.34, 0.32, "#2f4f48"); b.cylinder(g, 0, 1.3, 0, 0.08, 2.2, "#2f4f48"); b.soft(g, 0, 2.72, 0, 0.8, 0.8, 0.34, "#2f4f48", 0.14); b.cylinder(g, 0, 2.72, 0.17, 0.31, 0.04, "#fffaf0").rotation.x = PI / 2; b.box(g, 0, 2.82, 0.21, 0.04, 0.22, 0.02, INK, false); b.box(g, 0.08, 2.72, 0.21, 0.18, 0.04, 0.02, INK, false); b.sphere(g, 0, 3.2, 0, 0.11, "#f2c14e"); } },
  { label: "Cabina telefónica", w: 1, d: 1, h: 2.4, lines: ["Todavía da tono. Nadie sabe a quién.", "Adentro hay una guía de 1994. Falta la página de los bomberos: la 132 se sabe de memoria."], draw: (b, g) => { b.soft(g, 0, 0.1, 0, 1, 0.2, 1, INK, 0.03); for (const x of [-1, 1]) for (const z of [-1, 1]) b.box(g, x * 0.42, 1.15, z * 0.42, 0.1, 2, 0.1, "#d9402f"); b.box(g, 0, 1.15, -0.42, 0.8, 1.9, 0.05, "#d9402f"); for (const y of [0.75, 1.3, 1.85]) { b.box(g, 0, y, 0.42, 0.8, 0.05, 0.05, "#d9402f"); b.box(g, 0.42, y, 0, 0.05, 0.05, 0.8, "#d9402f"); } b.soft(g, 0, 1.2, -0.3, 0.34, 0.5, 0.16, INK, 0.04); b.soft(g, 0, 2.26, 0, 1.04, 0.24, 1.04, "#d9402f", 0.08); b.box(g, 0, 2.26, 0.53, 0.7, 0.12, 0.02, GLOW, false); } },
  { label: "Bicicletas compartidas", w: 2.8, d: 1.7, h: 1.5, lines: ["La tercera tiene timbre de trompeta. Es la más pedida.", "Casco, luces y campana. En ese orden."], draw: (b, g) => {
    // Losa celeste, marcos gruesos y ruedas del color de cada una: de lejos se tienen que leer como bicicletas.
    b.soft(g, 0, 0.03, 0, 2.8, 0.06, 1.7, "#8fd0dc", 0.03); b.soft(g, 0, 0.3, -0.76, 2.7, 0.14, 0.12, "#fffaf0", 0.03); for (const x of [-1.2, 1.2]) b.cylinder(g, x, 0.2, -0.76, 0.06, 0.34, "#fffaf0");
    ["#2fa8c0", "#f7b52e", "#ef5f45"].forEach((c, i) => {
      const x = -0.88 + i * 0.88;
      for (const z of [-0.46, 0.46]) { b.hoop(g, x, 0.4, z, 0.31, 0.06, INK).rotation.y = PI / 2; b.hoop(g, x, 0.4, z, 0.23, 0.035, c).rotation.y = PI / 2; b.cylinder(g, x, 0.4, z, 0.07, 0.14, "#fffaf0").rotation.z = PI / 2; b.soft(g, x, 0.77, z, 0.16, 0.05, 0.44, c, 0.02); }
      b.tube(g, [[x, 0.4, -0.46], [x, 0.86, -0.2], [x, 0.9, 0.3], [x, 0.4, 0.46]], 0.075, c); b.tube(g, [[x, 0.86, -0.2], [x, 0.44, 0.02], [x, 0.9, 0.3]], 0.065, c);
      b.soft(g, x, 1.08, -0.24, 0.26, 0.11, 0.4, "#7a4a30", 0.05); b.cylinder(g, x, 0.96, -0.22, 0.04, 0.2, STEEL); b.cylinder(g, x, 1.06, 0.34, 0.04, 0.34, STEEL); b.box(g, x, 1.24, 0.32, 0.6, 0.06, 0.06, STEEL); for (const k of [-1, 1]) b.box(g, x + k * 0.28, 1.24, 0.27, 0.1, 0.09, 0.16, c);
      b.soft(g, x, 1.06, 0.6, 0.42, 0.28, 0.32, "#d8a763", 0.04); if (i === 1) for (const k of [-1, 0, 1]) b.sphere(g, x + k * 0.12, 1.24, 0.6, 0.09, k ? "#f48fb0" : "#fffaf0");
    });
  } },
  { label: "Estatua del bombero", w: 1.3, d: 1.3, h: 2.6, lines: ["«A quien llegó primero y salió último».", "Las palomas lo respetan. A su manera."], draw: (b, g) => { base(b, g, 1.3, 1.3); const c = "#7f9a86"; b.soft(g, 0, 0.6, 0, 0.8, 0.56, 0.8, "#c9c2b2", 0.04); b.taper(g, 0, 1.36, 0, 0.36, 0.24, 0.96, c, 12); b.sphere(g, 0, 2.02, 0, 0.3, c); b.cylinder(g, 0, 2.18, 0, 0.42, 0.06, c); b.sphere(g, 0, 2.2, 0, 0.29, c, 0.8); b.sphere(g, 0, 1.96, 0.26, 0.12, c); for (const s of [-1, 1]) b.sphere(g, s * 0.28, 2.3, -0.04, 0.14, c); b.cylinder(g, 0.42, 1.36, 0.14, 0.13, 0.5, "#8fae98"); } },
  { label: "Perro que espera", w: 1.2, d: 1, h: 0.9, lines: ["Viene todos los días a la misma hora. El bus llega. Él mira bajar a todos.", "Alguien le deja agua. Alguien más, una manta. Él sigue mirando la calle.", "Tiene collar. El teléfono ya no existe."], draw: (b, g) => {
    b.soft(g, 0, 0.04, 0, 1.1, 0.07, 0.8, "#7f6a8a", 0.03); b.sphere(g, 0, 0.3, -0.08, 0.25, "#b08a5e", 1.15); b.sphere(g, 0, 0.62, 0.1, 0.19, "#b08a5e"); b.sphere(g, 0, 0.56, 0.27, 0.09, "#e8d2b0"); b.sphere(g, 0, 0.59, 0.35, 0.035, INK);
    for (const k of [-1, 1]) { b.sphere(g, k * 0.08, 0.66, 0.26, 0.025, INK); b.soft(g, k * 0.18, 0.6, 0.06, 0.07, 0.22, 0.13, "#7f5f3f", 0.03).rotation.z = k * 0.25; b.cylinder(g, k * 0.1, 0.16, 0.16, 0.05, 0.26, "#e8d2b0"); }
    b.hoop(g, 0, 0.47, 0.06, 0.15, 0.025, "#c9473a").rotation.x = PI / 2; b.cylinder(g, 0.42, 0.11, 0.2, 0.12, 0.09, "#6fa8c9");
  } },
];

// ------------------------------------------------------------ Feria del Centro
const FAIR = ["#ef5f45", "#f7b52e", "#2fa8c0", "#f48fb0", "#8fc45a", "#a98cc9"];
/** Lo que gira va suelto: no se funde con lo quieto. */
const turning = (parent: THREE.Object3D, spin: number, draw: (o: THREE.Object3D) => void) => { const o = new THREE.Group(); o.userData.spin = spin; draw(o); o.traverse((n) => { n.userData.dynamic = true; }); parent.add(o); };
/** Sitio de pasajero, mirando a su +z. */
const seatAt = (parent: THREE.Object3D, x: number, y: number, z: number, turn = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.y = turn; o.userData.seat = true; parent.add(o); };
const awning = (b: Builder, g: THREE.Object3D, w: number, d: number, y: number, color: string) => { const n = Math.round(w / 0.3); for (let i = 0; i < n; i++) { const c = i % 2 ? CREAM : color; b.box(g, (i + 0.5) * w / n - w / 2, y, 0, w / n, 0.08, d, c).rotation.x = 0.18; b.box(g, (i + 0.5) * w / n - w / 2, y - d * 0.09 - 0.1, d / 2, w / n, 0.2, 0.05, c, false); } };
const FAIRGROUND: Omit<VibePiece, "zone">[] = [
  { label: "Noria", ask: "Subir a la noria", scene: "feria-noria", ride: true, w: 5, d: 1.8, h: 6.4, lines: ["Desde arriba se ve el mar por un lado y la cordillera por el otro.", "Se detuvo justo en lo más alto. Dicen que lo hace siempre que hay buena vista.", "Barra abajo, manos adentro y ni un fuego en todo el horizonte."], draw: (b, g) => {
    b.soft(g, 0, 0.12, 0, 4.4, 0.24, 1.7, "#a98cc9", 0.06); for (const z of [-0.78, 0.78]) { for (const k of [-1, 1]) b.box(g, k * 0.82, 1.75, z, 0.18, 3.5, 0.16, CREAM).rotation.z = k * 0.46; b.cylinder(g, 0, 3.3, z, 0.24, 0.16, "#f7b52e").rotation.x = PI / 2; }
    const hub = new THREE.Group(); hub.position.y = 3.3; g.add(hub);
    turning(hub, 0.22, (o) => {
      o.userData.ride = "tall"; o.userData.reach = 2.62;
      b.cylinder(o, 0, 0, 0, 0.16, 1.7, STEEL).rotation.x = PI / 2; for (const z of [-0.52, 0.52]) { b.hoop(o, 0, 0, z, 2.3, 0.07, "#ef5f45"); b.hoop(o, 0, 0, z, 1.2, 0.045, "#f7b52e"); for (let i = 0; i < 4; i++) b.box(o, 0, 0, z, 0.07, 4.6, 0.06, CREAM).rotation.z = i * PI / 4; }
      for (let i = 0; i < 8; i++) { const a = i * PI / 4, [x, y] = [Math.sin(a) * 2.3, Math.cos(a) * 2.3]; b.cylinder(o, x, y, 0, 0.05, 1.16, STEEL).rotation.x = PI / 2;
        // Góndola abierta: gira al revés que la rueda, así que va siempre derecha.
        const cab = new THREE.Group(); cab.position.set(x, y, 0); o.add(cab);
        turning(cab, -0.22, (c) => { const color = FAIR[i % 6]; b.soft(c, 0, -0.5, 0, 0.86, 0.12, 0.8, color, 0.05); b.soft(c, 0, -0.32, -0.36, 0.86, 0.46, 0.1, color, 0.05); b.soft(c, 0, -0.38, 0.37, 0.86, 0.26, 0.08, color, 0.04); for (const k of [-1, 1]) { b.soft(c, k * 0.4, -0.36, 0, 0.08, 0.32, 0.78, color, 0.04); b.cylinder(c, k * 0.4, -0.08, -0.36, 0.03, 0.5, CREAM); b.cylinder(c, k * 0.4, -0.08, 0.36, 0.03, 0.34, CREAM); } b.soft(c, 0, -0.36, -0.12, 0.7, 0.12, 0.36, CREAM, 0.04); seatAt(c, 0, -0.32, -0.08); });
        for (const z of [-0.58, 0.58]) b.sphere(o, Math.sin(a + PI / 8) * 2.3, Math.cos(a + PI / 8) * 2.3, z, 0.09, GLOW); }
    });
  } },
  { label: "Carrusel", ask: "Dar una vuelta en el carrusel", scene: "feria-carrusel", ride: true, w: 3.4, d: 3.4, h: 3.6, lines: ["El caballo celeste se llama Relámpago. Va a tres kilómetros por hora.", "Una vuelta más. Y otra. Los bomberos también tienen cinco años a ratos.", "Suena un vals, un poquito desafinado. Así es mejor."], draw: (b, g) => {
    b.cylinder(g, 0, 0.12, 0, 1.68, 0.24, "#f48fb0"); b.cylinder(g, 0, 0.26, 0, 1.56, 0.06, CREAM); b.cylinder(g, 0, 1.3, 0, 0.3, 2.1, "#f7b52e"); const lie = new THREE.Group(); lie.rotation.x = -PI / 2; g.add(lie);
    turning(lie, 0.5, (o) => {
      o.userData.ride = "round";
      const up = new THREE.Group(); up.rotation.x = PI / 2; o.add(up);
      for (let i = 0; i < 6; i++) { const a = i * PI / 3, h = new THREE.Group(); h.position.set(Math.sin(a) * 1.12, 0, Math.cos(a) * 1.12); h.rotation.y = a; h.scale.setScalar(1.14); up.add(h); seatAt(h, -0.06, (i % 2 ? 1.06 : 0.82) + 0.2, 0, PI / 2); const c = ["#8fd0dc", "#fffaf0", "#f7cf5b", "#f4a6b8", "#fffaf0", "#b9a0d8"][i], y = 0.82 + (i % 2) * 0.24;
        b.cylinder(h, 0, 1.3, 0, 0.035, 2.1, "#f7b52e"); b.soft(h, 0, y, 0, 0.62, 0.28, 0.26, c, 0.1); b.soft(h, 0.32, y + 0.26, 0, 0.18, 0.36, 0.18, c, 0.06); b.soft(h, 0.44, y + 0.4, 0, 0.28, 0.17, 0.17, c, 0.05); b.soft(h, 0.2, y + 0.32, 0, 0.09, 0.34, 0.1, FAIR[i], 0.03); b.soft(h, -0.04, y + 0.16, 0, 0.24, 0.07, 0.3, FAIR[i], 0.03); b.soft(h, -0.36, y, 0, 0.1, 0.28, 0.1, FAIR[i], 0.04); for (const [x, z] of [[0.22, 0.08], [0.22, -0.08], [-0.22, 0.08], [-0.22, -0.08]]) b.box(h, x, y - 0.24, z, 0.07, 0.26, 0.07, c); }
      const roof = new THREE.Group(); roof.userData.canopy = true; up.add(roof);
      for (let i = 0; i < 12; i++) { const a = i * PI / 6, p = new THREE.Group(); p.rotation.y = a; roof.add(p); b.box(p, 0, 2.38, 1.6, 0.86, 0.32, 0.07, i % 2 ? CREAM : "#ef5f45", false); b.sphere(p, 0, 2.2, 1.64, 0.07, GLOW); }
      b.cylinder(roof, 0, 2.42, 0, 1.62, 0.12, CREAM); b.taper(roof, 0, 2.84, 0, 1.68, 0.1, 0.8, "#ef5f45", 12); b.sphere(roof, 0, 3.34, 0, 0.17, "#f7b52e"); 
    });
  } },
  { label: "Pesca de patitos", ask: "Pescar un patito", scene: "feria-patos", w: 2.6, d: 1.4, h: 2.5, lines: ["¡Pescaste uno! Premio: otro patito. Para que no se sienta solo.", "Todos los patitos ganan. El dueño nunca entendió bien el negocio."], draw: (b, g) => {
    b.soft(g, 0, 0.36, 0.12, 2.5, 0.72, 1.1, "#2fa8c0", 0.08); b.box(g, 0, 0.74, 0.12, 2.24, 0.04, 0.86, "#8fd8ea"); for (let i = 0; i < 6; i++) { const [x, z] = [-0.85 + (i % 3) * 0.8 + (i > 2 ? 0.2 : 0), i > 2 ? 0.34 : -0.08]; b.sphere(g, x, 0.84, z, 0.14, "#f7cf3c", 0.8); b.sphere(g, x + 0.08, 0.99, z, 0.09, "#f7cf3c"); b.sphere(g, x + 0.17, 0.98, z, 0.04, "#ef7a2e"); }
    for (const x of [-1.2, 1.2]) for (const z of [-0.6, 0.6]) b.cylinder(g, x, 1.15, z, 0.05, 2.3, CREAM); awning(b, g, 2.7, 1.5, 2.36, "#2fa8c0"); for (let i = 0; i < 4; i++) { const x = -0.84 + i * 0.56, c = FAIR[(i + 3) % 6]; b.sphere(g, x, 1.66, -0.56, 0.2, c); b.sphere(g, x, 1.92, -0.54, 0.14, c); for (const k of [-1, 1]) b.sphere(g, x + k * 0.1, 2.04, -0.54, 0.055, c); }
  } },
  { label: "Algodón de azúcar", ask: "Comprar algodón de azúcar", scene: "feria-algodon", w: 1.8, d: 1.2, h: 2.5, lines: ["Una nube rosada en un palito. De las nubes, la única que da gusto.", "Se deshace en el hocico antes de dar las gracias."], draw: (b, g) => {
    b.soft(g, 0, 0.5, 0, 1.6, 0.76, 0.9, "#f48fb0", 0.08); b.soft(g, 0, 0.92, 0, 1.76, 0.1, 1.04, CREAM, 0.03); for (const x of [-0.56, 0.56]) wheel(b, g, x, 0.24, 0.5, 0.24, false, "#f7b52e"); b.cylinder(g, -0.36, 1.06, 0, 0.32, 0.2, STEEL); b.sphere(g, -0.36, 1.18, 0, 0.25, "#ffc3d8", 0.6);
    for (const [x, c] of [[0.14, "#ffb3cf"], [0.42, "#bfe6f4"], [0.7, "#ffb3cf"]] as const) { b.cylinder(g, x, 1.12, 0.26, 0.02, 0.4, CREAM); b.sphere(g, x, 1.42, 0.26, 0.17, c, 1.2); } for (const x of [-0.8, 0.8]) b.cylinder(g, x, 1.6, -0.4, 0.04, 1.4, CREAM); awning(b, g, 1.9, 1.3, 2.34, "#f48fb0");
  } },
  { label: "Boletería de la feria", ask: "Pedir un boleto", scene: "feria-boletos", w: 1.3, d: 1.1, h: 2.9, lines: ["Boleto para todo el día. Precio: una sonrisa. Vuelto: otra.", "Salidas despejadas, dos extintores y cables por arriba. Feria revisada."], draw: (b, g) => {
    b.soft(g, 0, 0.9, 0, 1.2, 1.8, 1, "#a98cc9", 0.08); b.soft(g, 0, 1.2, 0.5, 0.8, 0.7, 0.06, GLOW, 0.08); b.soft(g, 0, 0.78, 0.58, 0.96, 0.08, 0.26, CREAM, 0.02); for (const x of [-0.5, 0.5]) b.box(g, x, 0.9, 0.51, 0.1, 1.7, 0.03, CREAM, false); const top = b.taper(g, 0, 2.08, 0, 1, 0.2, 0.56, "#ef5f45", 4); top.rotation.y = PI / 4;
    b.soft(g, 0, 2.52, 0.2, 1.5, 0.52, 0.14, "#f7b52e", 0.08); blockText(b, g, "FERIA", 0, 2.53, 0.29, 1.2, 0.3, "#fffaf0"); for (let i = 0; i < 7; i++) b.sphere(g, -0.66 + i * 0.22, 2.82, 0.2, 0.05, GLOW);
  } },
];

// ------------------------------------------------------------ Reserva: bosque antiguo, sagrado y callado
const WILD: Omit<VibePiece, "zone">[] = [
  { label: "Puma de madera", w: 1.8, d: 0.9, h: 1.4, often: 2, lines: ["Tallado donde lo vieron por última vez. Dicen que viene a corregir las orejas.", "Si te lo cruzas de verdad: quieto, grande y sin correr."], draw: (b, g) => { b.soft(g, 0, 0.12, 0, 1.8, 0.22, 0.8, "#7a5a3c", 0.08); const c = "#b98a5c"; b.soft(g, -0.1, 0.78, 0, 1.1, 0.4, 0.4, c, 0.14); for (const x of [-0.5, 0.32]) for (const z of [-0.13, 0.13]) b.cylinder(g, x, 0.42, z, 0.09, 0.46, c); b.sphere(g, 0.62, 1.02, 0, 0.25, c); b.sphere(g, 0.84, 0.95, 0, 0.12, "#d8b98a"); for (const s of [-1, 1]) b.sphere(g, 0.56, 1.25, s * 0.15, 0.08, c); b.tube(g, [[-0.62, 0.85, 0], [-0.9, 0.9, 0], [-0.86, 1.25, 0]], 0.06, c); } },
  { label: "Pudú de madera", w: 1.3, d: 0.9, h: 1.5, lines: ["El ciervo más chiquito del mundo. Aquí, a tamaño de orgullo.", "Si oyes un paso muy suave, era él. Ya no está."], draw: (b, g) => {
    b.soft(g, 0, 0.12, 0, 1.3, 0.22, 0.8, "#7a5a3c", 0.08); const c = "#c08a58"; b.soft(g, -0.08, 0.78, 0, 0.78, 0.42, 0.42, c, 0.16); for (const x of [-0.34, 0.2]) for (const z of [-0.12, 0.12]) b.cylinder(g, x, 0.42, z, 0.055, 0.44, "#8a5f3d");
    b.tube(g, [[0.24, 0.9, 0], [0.4, 1.12, 0]], 0.12, c); b.sphere(g, 0.44, 1.2, 0, 0.19, c); b.sphere(g, 0.6, 1.14, 0, 0.1, "#e0bd90"); b.sphere(g, 0.69, 1.15, 0, 0.04, INK); for (const k of [-1, 1]) { b.sphere(g, 0.36, 1.34, k * 0.18, 0.08, "#d8a878", 1.4); b.taper(g, 0.42, 1.44, k * 0.07, 0.035, 0.01, 0.18, "#5a4030", 6); b.sphere(g, 0.55, 1.25, k * 0.13, 0.03, INK); } b.sphere(g, -0.5, 0.92, 0, 0.09, "#fff6e4");
  } },
  { label: "Cóndor de madera", w: 1.5, d: 2.2, h: 2.3, lines: ["Tres metros de ala y ni un aleteo de más.", "Mira al este, hacia la cordillera. Siempre está por irse."], draw: (b, g) => {
    b.cylinder(g, 0, 0.62, 0, 0.32, 1.24, "#7a5638"); b.cylinder(g, 0, 1.25, 0, 0.26, 0.04, "#d8b07a"); const c = "#4f4038"; b.sphere(g, 0, 1.6, 0, 0.3, c, 1.15); b.hoop(g, 0.08, 1.88, 0, 0.13, 0.07, "#fff6e4").rotation.x = PI / 2; b.sphere(g, 0.14, 2.04, 0, 0.14, "#d89a86"); b.sphere(g, 0.3, 2, 0, 0.07, "#f0dcae"); b.box(g, 0.16, 2.2, 0, 0.18, 0.09, 0.05, "#c97a66");
    for (const k of [-1, 1]) { b.sphere(g, 0.22, 2.08, k * 0.11, 0.03, INK); const w = b.soft(g, -0.04, 1.86, k * 0.62, 0.5, 0.09, 0.86, c, 0.04); w.rotation.x = -k * 0.42; const p = b.soft(g, 0.04, 1.93, k * 0.6, 0.26, 0.07, 0.6, "#e9e2d4", 0.03); p.rotation.x = -k * 0.42; for (let i = 0; i < 3; i++) { const f = b.box(g, -0.2 + i * 0.16, 2.1, k * 1.02, 0.1, 0.06, 0.3, "#3a2f2a"); f.rotation.x = -k * 0.6; } } b.soft(g, -0.34, 1.46, 0, 0.44, 0.08, 0.34, c, 0.03).rotation.z = 0.5;
  } },
  { label: "Mojón de piedras", w: 1, d: 1, h: 1.3, lines: ["Cada quien deja una. Nadie se lleva ninguna.", "Indica el camino y, de paso, la paciencia."], draw: (b, g) => { [[0.46, 0.2, "#8f948c"], [0.38, 0.52, "#a3a79c"], [0.3, 0.78, "#7f857c"], [0.21, 1, "#b0b3a6"], [0.12, 1.16, "#8f948c"]].forEach(([r, y, c], i) => { b.sphere(g, (i % 2 ? 0.05 : -0.04), y as number, 0, r as number, c as string, 0.48); }); b.sphere(g, 0.36, 0.1, 0.3, 0.2, "#6f9460", 0.5); } },
  { label: "Tronco milenario", w: 1.9, d: 1.4, h: 1.2, lines: ["Mil anillos. En el 412 llovió precioso.", "Cayó solo, de viejo, y ahora alimenta a doscientos. Eso es jubilarse bien."], draw: (b, g) => { b.cylinder(g, 0, 0.58, 0, 0.56, 1.8, "#7a5638").rotation.z = PI / 2; for (const [r, c] of [[0.5, "#d8b07a"], [0.38, "#c49a64"], [0.25, "#d8b07a"], [0.12, "#a87a4e"]] as const) b.cylinder(g, 0.9 + (0.5 - r) * 0.05, 0.58, 0, r, 0.05, c).rotation.z = PI / 2; for (let i = 0; i < 5; i++) b.sphere(g, -0.7 + i * 0.3, 1.06, (i % 2 - 0.5) * 0.4, 0.2, "#6f9460", 0.5); for (let i = 0; i < 3; i++) { b.cylinder(g, -0.4 + i * 0.3, 0.2, 0.62, 0.035, 0.24, CREAM); b.sphere(g, -0.4 + i * 0.3, 0.34, 0.62, 0.1, "#c9573f", 0.6); } } },
];

export const VIBES: readonly VibePiece[] = Object.entries({ fundidora: FOUNDRY, gasolinera: GAS, cocina: FOOD, servidores: DATA, playa: BEACH, represa: LAKE, laboratorio: LAB, centro: [...CITY, ...FAIRGROUND], reserva: WILD, basural: DUMP_VIBES })
  .flatMap(([zone, list]) => [...list, ...(QUIET_VIBES[zone] ? [{ ...QUIET_VIBES[zone], once: true as const }] : [])].map((piece) => ({ ...piece, zone })));
/** De cada cuadro del mapa, en cuántos se busca sitio: en la ciudad, que ya viene llena, se ponen a mano. */
export const VIBE_DENSITY: Readonly<Record<string, number>> = { servidores: 0.85, fundidora: 0.8, gasolinera: 0.8, cocina: 0.8, playa: 0.75, laboratorio: 0.75, represa: 0.55, reserva: 0.3, basural: 0.7 };
export const vibeOf = (f: { variant: number }) => VIBES[f.variant % VIBES.length];
/** Para ponerla a mano. */
export const vibeNamed = (label: string) => { const index = VIBES.findIndex((p) => p.label === label); return { ...VIBES[index], index }; };
/** Cuatro versiones de cada pieza: color, letrero o pose. */
export const vibeVariant = (index: number, look: number) => index + VIBES.length * look;
/** El piso que pisa cada pieza también es de la zona: placa, asfalto, damero, baldosa o tablas. */
const PADS: Readonly<Record<string, (b: Builder, g: THREE.Object3D, w: number, d: number) => void>> = {
  fundidora: (b, g, w, d) => { b.soft(g, 0, 0.02, 0, w, 0.04, d, "#7d8087", 0.02); for (const x of [-1, 1]) for (const z of [-1, 1]) b.cylinder(g, x * (w / 2 - 0.16), 0.045, z * (d / 2 - 0.16), 0.07, 0.03, "#5a5c64"); },
  gasolinera: (b, g, w, d) => { b.soft(g, 0, 0.02, 0, w, 0.04, d, "#4a4b52", 0.02); const n = Math.round(w / 0.3); for (let i = 0; i < n; i++) for (const k of [0, 1]) if ((i + k) % 2) b.box(g, (i + 0.5) * w / n - w / 2, 0.045, d / 2 - 0.1 - k * 0.16, w / n, 0.02, 0.16, "#fbfbf6", false); },
  cocina: (b, g, w, d) => { b.soft(g, 0, 0.02, 0, w, 0.04, d, "#fff3dc", 0.02); const [nx, nz] = [Math.round(w / 0.55), Math.round(d / 0.55)]; for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) if ((i + k) % 2) b.box(g, (i + 0.5) * w / nx - w / 2, 0.045, (k + 0.5) * d / nz - d / 2, w / nx, 0.02, d / nz, "#d4574a", false); },
  servidores: (b, g, w, d) => { b.soft(g, 0, 0.02, 0, w, 0.04, d, "#dfe8ee", 0.02); for (const s of [-1, 1]) { b.box(g, 0, 0.045, s * (d / 2 - 0.12), w - 0.2, 0.02, 0.07, CYAN, false); b.box(g, s * (w / 2 - 0.12), 0.045, 0, 0.07, 0.02, d - 0.2, CYAN, false); } },
  laboratorio: (b, g, w, d) => { b.soft(g, 0, 0.02, 0, w, 0.04, d, "#eef3f8", 0.02); b.box(g, 0, 0.045, 0, w - 0.4, 0.02, d - 0.4, "#c9e6dc", false); },
  represa: (b, g, w, d) => { const n = Math.round(d / 0.32); for (let i = 0; i < n; i++) b.box(g, 0, 0.02, (i + 0.5) * d / n - d / 2, w, 0.04, d / n - 0.04, i % 2 ? "#b98a5c" : "#a87a4e"); },
};
export const buildVibe = (b: Builder, g: THREE.Object3D, f: FurnitureDef) => {
  const piece = vibeOf(f); if (!piece.far) PADS[piece.zone]?.(b, g, piece.w + 1, piece.d + 1);
  piece.draw(b, g, f, Math.floor(f.variant / VIBES.length) % 4);
};

// ------------------------------------------------------------ casas del barrio
type Palette = { wall: string; roof: string; trim: string; door: string };
const four = (walls: string[], roofs: string[], trim: string, doors: string[]): Palette[] => walls.map((wall, i) => ({ wall, roof: roofs[i], trim, door: doors[i] }));
/** Remate de cada casa: `y` es la cumbrera. La puerta y las ventanas no cambian de sitio. */
interface HomeStyle { zone: string; palettes: Palette[]; top?: (b: Builder, g: THREE.Object3D, f: FurnitureDef, y: number) => void }
const HOME_STYLES: readonly HomeStyle[] = [
  { zone: "fundidora", palettes: four(["#c98f6a", "#b5a596", "#c9a27a", "#a8948a"], ["#8f5638", "#6a6f78", "#a8643c", "#5f646c"], "#e0cdb4", ["#4a4e56", "#a8643c", "#5f646c", "#8f4630"]), top: (b, g, f, y) => {
    // Chapa ondulada, tubo de fragua y un engranaje por escudo.
    for (let i = 0; i < 9; i++) b.box(g, -f.w / 2 + 0.2 + i * (f.w - 0.4) / 8, 1.75, f.d / 2 + 0.03, 0.06, 0.5, 0.05, "#8f969c", false);
    b.cylinder(g, f.w * 0.28, y + 0.3, -0.3, 0.16, 1.6, INK); b.taper(g, f.w * 0.28, y + 1.16, -0.3, 0.3, 0.08, 0.2, "#8f4630", 10);
    b.cylinder(g, f.w / 2 + 0.1, 1.5, 0, 0.42, 0.12, "#a8643c").rotation.z = PI / 2; for (let i = 0; i < 8; i++) { const a = i * PI / 4; b.box(g, f.w / 2 + 0.1, 1.5 + Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0.12, 0.16, 0.16, "#a8643c").rotation.x = a; }
  } },
  { zone: "gasolinera", palettes: four(["#f0e4cc", "#d8e2e6", "#f4d2a8", "#e4dcd0"], ["#d9402f", "#2f6f9a", "#33343a", "#e0862e"], "#fffaf0", ["#33343a", "#d9402f", "#2f6f9a", "#33343a"]), top: (b, g, f, y) => {
    // Franja de carrera sobre el techo, neumáticos apilados y número de competencia.
    checks(b, g, 0, 1.98, f.d / 2 + 0.05, f.w * 0.96, 0.24, 18, 2); for (let i = 0; i < 3; i++) lying(b, g, f.w / 2 + 0.5, 0.14 + i * 0.25, f.d * 0.2, 0.34, i % 2 ? "#fbfbf6" : INK);
    b.cylinder(g, f.w / 2 + 0.05, 1.5, -f.d * 0.05, 0.46, 0.08, "#fbfbf6").rotation.z = PI / 2; b.cylinder(g, f.w / 2 + 0.09, 1.5, -f.d * 0.05, 0.3, 0.06, "#d9402f").rotation.z = PI / 2; b.box(g, 0, y + 0.12, 0, 0.5, 0.12, f.d * 0.3, "#fbfbf6");
  } },
  { zone: "cocina", palettes: four(["#fff0d0", "#f7d9b0", "#fbe3d4", "#f4ecd2"], ["#c9473a", "#7a4630", "#e0862e", "#5f8f5a"], "#fffdf6", ["#5f8f5a", "#c9473a", "#7a4630", "#c9473a"]), top: (b, g, f, y) => {
    // La chimenea lleva gorro de chef; bajo el alero, ajos y ajíes.
    b.cylinder(g, -f.w * 0.28, y + 0.62, -f.d * 0.18, 0.34, 0.34, "#fffdf6"); for (let i = 0; i < 5; i++) b.sphere(g, -f.w * 0.28 + Math.sin(i * 1.26) * 0.26, y + 0.94, -f.d * 0.18 + Math.cos(i * 1.26) * 0.26, 0.25, "#fffdf6");
    for (let i = 0; i < 8; i++) b.sphere(g, -f.w * 0.42 + i * f.w * 0.12, 1.76 - (i % 2) * 0.08, f.d / 2 + 0.14, 0.09, i % 2 ? "#fffaf0" : "#d9402f", 1.5);
  } },
  { zone: "servidores", palettes: four(["#f4f8fb", "#e4ecf2", "#dfe9f0", "#eef0fa"], ["#3f587c", "#2f8f9f", "#5b6f96", "#6a5fb0"], "#cfe6f0", ["#2f8f9f", "#3f587c", "#6a5fb0", "#2f8f9f"]) },
  { zone: "playa", palettes: four(["#bfe6e4", "#fbe3b0", "#f9cfc2", "#fffaf0"], ["#dcb75c", "#d3ab54", "#dcb75c", "#d3ab54"], "#fffdf6", ["#4fa8b8", "#e8745a", "#4fa8b8", "#f2b84e"]), top: (b, g, f) => {
    // Tabla de surf contra la pared y salvavidas en la fachada.
    const o = b.sphere(g, f.w / 2 + 0.2, 1, f.d * 0.24, 0.24, "#e8745a", 4); o.scale.x *= 0.24; o.rotation.z = 0.08; b.hoop(g, f.w / 2 + 0.12, 1.5, -f.d * 0.2, 0.3, 0.09, "#fbfbf6").rotation.y = PI / 2; for (let i = 0; i < 9; i++) b.cylinder(g, -f.w * 0.44 + i * f.w * 0.11, 1.78, f.d / 2 + 0.3, 0.05, 0.34, i % 2 ? "#dcb75c" : "#c99f4a");
  } },
  { zone: "represa", palettes: four(["#b98a5c", "#a87a4e", "#c49a6a", "#9f7850"], ["#4f7f8e", "#3f6f7a", "#5a8f7a", "#4f7f8e"], "#e8d9b8", ["#3f6f7a", "#c9573f", "#4f7f8e", "#e0a83a"]), top: (b, g, f) => {
    // Refugio de troncos con canoa colgada y remos cruzados.
    for (let i = 0; i < 5; i++) b.cylinder(g, 0, 0.36 + i * 0.32, f.d / 2 + 0.01, 0.06, f.w, "#8a6444").rotation.z = PI / 2; const o = b.sphere(g, f.w / 2 + 0.24, 1.6, 0, 1.2, "#c9573f", 0.16); o.scale.x = 0.34; for (const s of [-1, 1]) { const r = b.box(g, f.w / 2 + 0.1, 0.9, 0, 0.05, 1.5, 0.07, "#e8d9b8"); r.rotation.x = s * 0.7; }
  } },
  { zone: "laboratorio", palettes: four(["#f3f0fa", "#e2f0ea", "#fbeef2", "#eaf2f8"], ["#8f7fc0", "#5fa08a", "#c07f9a", "#5f8fb4"], "#fffdff", ["#5fa08a", "#8f7fc0", "#5f8fb4", "#c07f9a"]), top: (b, g, f, y) => {
    // Cúpula de observación y pararrayos de bobina.
    b.sphere(g, f.w * 0.2, y + 0.1, 0, 0.62, "#a9dcea", 0.9); b.hoop(g, f.w * 0.2, y + 0.12, 0, 0.62, 0.06, "#fffdff").rotation.x = PI / 2; b.cylinder(g, f.w * 0.42, y + 0.2, 0, 0.04, 1.4, STEEL); for (let i = 0; i < 3; i++) b.hoop(g, f.w * 0.42, y + 0.3 + i * 0.2, 0, 0.16, 0.03, "#c08bff").rotation.x = PI / 2; b.sphere(g, f.w * 0.42, y + 0.96, 0, 0.12, "#c08bff");
  } },
];
export const homeVariant = (zone: string | undefined, variant: number) => { const at = HOME_STYLES.findIndex((s) => s.zone === zone); return at < 0 ? variant : variant % 4 + 4 * (at + 1); };
export const homeStyle = (variant: number): HomeStyle | null => HOME_STYLES[Math.floor(variant / 4) - 1] ?? null;
/** Casa cápsula del Centro de datos: vidrio, luz y techo que se cultiva. */
export function buildPod(b: Builder, g: THREE.Object3D, f: FurnitureDef) {
  const { w, d, h } = f, { wall, roof, trim, door } = homeStyle(f.variant)!.palettes[f.variant % 4], front = d / 2, high = h * 0.72;
  b.soft(g, 0, 0.1, 0.1, w + 0.4, 0.2, d + 0.6, "#cfd8df", 0.08); b.soft(g, 0, 0.2 + high / 2, 0, w, high, d, wall, 0.4); b.box(g, 0, 0.3, 0, w * 0.9, 0.06, d + 0.04, CYAN, false); b.soft(g, 0, high + 0.28, 0, w + 0.3, 0.2, d + 0.3, roof, 0.1); b.box(g, 0, high + 0.2, front + 0.14, w, 0.05, 0.04, CYAN, false);
  b.soft(g, -w * 0.18, high + 0.7, -d * 0.1, w * 0.5, 0.7, d * 0.6, GLASS, 0.2); for (let i = 0; i < 4; i++) b.sphere(g, w * 0.2 + (i % 2) * 0.5, high + 0.5, -0.5 + Math.floor(i / 2) * 0.8, 0.26, i % 2 ? "#8fd08a" : "#6fb87a", 0.8);
  for (const s of [-1, 1]) { b.soft(g, s * w * 0.31, 1.2, front + 0.02, 1, 1, 0.1, NIGHT, 0.16); b.soft(g, s * w * 0.31, 1.2, front + 0.06, 0.84, 0.84, 0.06, GLOW, 0.14); b.soft(g, w / 2 + 0.02, 1.3, s * d * 0.22, 0.08, 0.8, 0.8, GLOW, 0.12); }
  b.soft(g, 0, 0.88, front + 0.05, 0.96, 1.4, 0.12, trim, 0.2); b.soft(g, 0, 0.84, front + 0.09, 0.76, 1.2, 0.1, door, 0.16); b.box(g, 0.26, 0.84, front + 0.15, 0.06, 0.2, 0.02, CYAN, false);
  b.soft(g, 0, 1.76, front + 0.42, 1.5, 0.1, 0.9, GLASS, 0.05); b.soft(g, 0, 0.1, front + 0.72, 1.7, 0.12, 0.9, "#dfe9f0", 0.03); b.cylinder(g, w * 0.4, high + 0.9, d * 0.3, 0.03, 1.1, STEEL); b.sphere(g, w * 0.4, high + 1.5, d * 0.3, 0.09, "#ff5f7a");
  // Casa prevenida, también la del futuro.
  b.cylinder(g, 0.66, 0.52, front + 0.2, 0.085, 0.4, "#d9402f"); b.cylinder(g, 0.66, 0.76, front + 0.2, 0.04, 0.09, "#2b2d33");
}
