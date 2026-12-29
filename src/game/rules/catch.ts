import type * as THREE from "three";
import type { Builder } from "../render/builder";

/** Lo que sale del agua: peces, tiburoncitos, calamares, zapatos y algún milagro. */
export interface Prize {
  id: string;
  name: string;
  /** Peso en kilos, de menos a más. */
  kg: [number, number];
  /** Cuántas papeletas tiene en el sorteo. */
  luck: number;
  line: string;
  /** Tirones que pide antes de salir del agua. */
  tugs?: number;
  build: (b: Builder, g: THREE.Object3D) => void;
}
const eye = (b: Builder, g: THREE.Object3D, x: number, y: number, z: number, r = 0.035) => { for (const s of [-1, 1]) { b.sphere(g, x, y, s * z, r, "#ffffff"); b.sphere(g, x + r * 0.35, y, s * (z + r * 0.45), r * 0.62, "#221c1c"); } };
interface Fish { long?: number; high?: number; bands?: string; dots?: string; belly?: string; tail?: number; crest?: boolean }
/** Pez de perfil que mira hacia +x. */
function fish(b: Builder, g: THREE.Object3D, coat: string, fin: string, { long = 0.25, high = 0.72, bands, dots, belly = "#fff3da", tail = 1, crest = false }: Fish = {}) {
  const tall = long * high;
  const body = b.sphere(g, 0, 0, 0, tall, coat); body.scale.set(long, tall, tall * 0.62);
  const under = b.sphere(g, 0.01, -tall * 0.24, 0, tall, belly); under.scale.set(long * 0.88, tall * 0.76, tall * 0.56);
  for (const s of [-1, 1]) { const t = b.sphere(g, -long - 0.07 * tail, s * 0.075 * tail, 0, 0.1, fin); t.scale.set(0.12 * tail, 0.055 * tail, 0.02); t.rotation.z = -s * 0.75; const side = b.sphere(g, long * 0.15, -tall * 0.25, s * tall * 0.6, 0.07, fin); side.scale.set(0.075, 0.035, 0.015); side.rotation.set(0, s * 0.6, -0.4); }
  const top = b.sphere(g, -long * 0.1, tall * 0.92, 0, 0.1, fin); top.scale.set(long * 0.45, crest ? tall * 0.75 : tall * 0.35, 0.02);
  if (bands) for (const x of [-0.45, 0, 0.42]) { const r = Math.sqrt(1 - x * x); const band = b.sphere(g, x * long, 0, 0, tall, bands); band.scale.set(long * 0.09, tall * r * 1.03, tall * 0.64 * r * 1.05); }
  if (dots) for (let i = 0; i < 7; i++) for (const s of [-1, 1]) b.sphere(g, (i / 6 - 0.55) * long * 1.25, tall * (0.25 + (i % 2) * 0.28), s * tall * 0.5, 0.018, dots);
  eye(b, g, long * 0.66, tall * 0.2, tall * 0.42, 0.036);
}
function shark(b: Builder, g: THREE.Object3D, coat: string, belly: string, hammer = false) {
  const body = b.sphere(g, 0, 0, 0, 0.3, coat); body.scale.set(0.42, 0.17, 0.16);
  const under = b.sphere(g, 0.03, -0.05, 0, 0.3, belly); under.scale.set(0.36, 0.135, 0.14);
  b.taper(g, -0.02, 0.22, 0, 0.1, 0.005, 0.22, coat, 4).rotation.z = 0.35;
  for (const s of [-1, 1]) { const f = b.taper(g, 0.06, -0.06, s * 0.19, 0.07, 0.005, 0.24, coat, 4); f.rotation.set(s * 1.9, 0, 0.3); const t = b.taper(g, -0.46, s * 0.09, 0, 0.055, 0.004, 0.24, coat, 4); t.rotation.z = s > 0 ? 0.6 : Math.PI - 0.6; b.sphere(g, 0.27, 0.01, s * 0.115, 0.022, "#ff9d9d", 0.7); }
  if (hammer) { b.soft(g, 0.42, 0.02, 0, 0.13, 0.08, 0.5, coat, 0.04); eye(b, g, 0.44, 0.04, 0.24, 0.035); } else eye(b, g, 0.31, 0.055, 0.1, 0.034);
  for (let i = 0; i < 5; i++) b.taper(g, 0.345, -0.075, -0.05 + i * 0.025, 0.012, 0.001, 0.03, "#ffffff", 4).rotation.x = Math.PI;
}
function squid(b: Builder, g: THREE.Object3D, coat: string, light: string, arms: number) {
  const head = b.sphere(g, 0, 0.12, 0, 0.17, coat, arms > 6 ? 1.05 : 1.55);
  head.position.y = arms > 6 ? 0.08 : 0.16;
  if (arms <= 6) for (const s of [-1, 1]) { const f = b.sphere(g, s * 0.13, 0.32, 0, 0.1, light, 0.5); f.scale.z = 0.02; f.rotation.z = -s * 0.7; }
  for (let i = 0; i < arms; i++) { const a = i / arms * 6.28; for (let k = 0; k < 4; k++) b.sphere(g, Math.cos(a) * (0.09 + k * 0.035), -0.06 - k * 0.055 + (k === 3 ? 0.03 : 0), Math.sin(a) * (0.09 + k * 0.035), 0.042 - k * 0.006, k % 2 ? light : coat); }
  for (const s of [-1, 1]) { b.sphere(g, s * 0.065, 0.09, 0.145, 0.042, "#ffffff"); b.sphere(g, s * 0.06, 0.09, 0.178, 0.025, "#221c1c"); b.sphere(g, s * 0.115, 0.035, 0.13, 0.024, "#ff9d9d", 0.6); }
}

export const CATCHES: Prize[] = [
  { id: "trucha", name: "una trucha del arroyo", kg: [0.4, 1.2], luck: 10, line: "Pinta de buena vecina. Al agua otra vez.", build: (b, g) => fish(b, g, "#8fa86a", "#c98b4a", { dots: "#5c4632" }) },
  { id: "perca", name: "una perca rayada", kg: [0.3, 0.9], luck: 10, line: "Lleva pijama. Será que madruga.", build: (b, g) => fish(b, g, "#e0b04a", "#e2643f", { bands: "#6f7a3a", crest: true }) },
  { id: "dorado", name: "un pez dorado", kg: [0.2, 0.5], luck: 9, line: "Ya se le ha olvidado que lo he pescado.", build: (b, g) => fish(b, g, "#ff9a2e", "#ffc65c", { long: 0.18, high: 0.95, tail: 1.6, belly: "#ffe0a0" }) },
  { id: "arcoiris", name: "un pez arcoíris", kg: [0.4, 1], luck: 5, line: "Tiene más colores que el armario de Flora.", build: (b, g) => { fish(b, g, "#5fb7e8", "#ff7fb0", { bands: "#ffd84f", belly: "#b6f0d2", crest: true, tail: 1.3 }); for (const [i, c] of ["#ff6f6f", "#8fd66f", "#a784f0"].entries()) for (const s of [-1, 1]) b.sphere(g, -0.12 + i * 0.09, 0.05, s * 0.095, 0.026, c); } },
  { id: "koi", name: "una carpa koi", kg: [0.8, 2], luck: 5, line: "Me ha mirado como si me debiera un deseo.", build: (b, g) => { fish(b, g, "#fff6ea", "#fff0dc", { long: 0.3, high: 0.55, tail: 1.4 }); for (const [x, r] of [[0.14, 0.09], [-0.06, 0.1], [-0.2, 0.06]]) b.sphere(g, x, 0.085, 0, r, "#ec5a32", 0.75); } },
  { id: "lucio", name: "un lucio larguísimo", kg: [1.4, 2.8], luck: 4, line: "Ocupa dos asientos en la canoa.", build: (b, g) => fish(b, g, "#6f8f55", "#a9763f", { long: 0.42, high: 0.3, dots: "#dfe8a8" }) },
  { id: "globo", name: "un pez globo", kg: [0.3, 0.8], luck: 5, line: "No está enfadado. Es su cara de concentrarse.", build: (b, g) => { b.sphere(g, 0, 0, 0, 0.2, "#f2cf5a"); b.sphere(g, 0.01, -0.05, 0, 0.18, "#fff6e0"); for (let i = 0; i < 26; i++) { const y = 1 - (i / 25) * 2; const r = Math.sqrt(1 - y * y); const a = i * 2.4; const s = b.taper(g, Math.cos(a) * r * 0.215, y * 0.215, Math.sin(a) * r * 0.215, 0.016, 0.001, 0.06, "#c9963a", 4); s.rotation.set(Math.acos(y) * Math.sin(a), 0, -Math.acos(y) * Math.cos(a), "YXZ"); } eye(b, g, 0.15, 0.06, 0.1, 0.045); b.hoop(g, 0.2, -0.03, 0, 0.022, 0.01, "#d9705a").rotation.y = Math.PI / 2; const t = b.sphere(g, -0.24, 0, 0, 0.08, "#e0a83e"); t.scale.set(0.07, 0.09, 0.02); } },
  { id: "luna", name: "un pez luna", kg: [2, 3.4], luck: 2, tugs: 4, line: "De noche se confunde con la de arriba.", build: (b, g) => { const body = b.sphere(g, 0, 0, 0, 0.26, "#b9c9e8"); body.scale.set(0.27, 0.29, 0.1); for (const s of [-1, 1]) { const f = b.taper(g, -0.08, s * 0.36, 0, 0.09, 0.03, 0.3, "#93a8d2", 5); f.scale.z = 0.02; if (s < 0) f.rotation.z = Math.PI; } for (const [x, y] of [[-0.1, 0.1], [0, -0.12], [-0.14, -0.06]]) b.sphere(g, x, y, 0.08, 0.035, "#e6edfb", 0.8); eye(b, g, 0.16, 0.05, 0.07, 0.038); } },
  { id: "tiburon", name: "un tiburoncito", kg: [3, 4.4], luck: 2, tugs: 6, line: "Aún no le han salido los dientes de asustar.", build: (b, g) => shark(b, g, "#7f98ad", "#f3f6f7") },
  { id: "martillo", name: "un tiburón martillo", kg: [3.4, 5], luck: 1.3, tugs: 7, line: "Ha venido a colgar un cuadro.", build: (b, g) => shark(b, g, "#8a86b8", "#efeaf7", true) },
  { id: "calamar", name: "un calamar rosa", kg: [0.6, 1.8], luck: 4, line: "Me ha dejado una firma en la camisa.", build: (b, g) => squid(b, g, "#f08aa8", "#ffc2d2", 6) },
  { id: "pulpo", name: "un pulpo cariñoso", kg: [1, 2.4], luck: 3, tugs: 4, line: "Ocho abrazos. He pedido uno más.", build: (b, g) => squid(b, g, "#a06ad0", "#cfa6f0", 8) },
  { id: "medusa", name: "una medusa brillante", kg: [0.2, 0.6], luck: 3, line: "Parece una lámpara que decidió viajar.", build: (b, g) => { b.sphere(g, 0, 0.1, 0, 0.19, "#9fe8ec", 0.75); b.sphere(g, 0, 0.12, 0, 0.12, "#e6fdff", 0.8); for (let i = 0; i < 8; i++) { const a = i * 0.785; b.cylinder(g, Math.cos(a) * 0.12, -0.1, Math.sin(a) * 0.12, 0.011, 0.32 + (i % 3) * 0.06, i % 2 ? "#7fd4dc" : "#ffb8dc"); } } },
  { id: "cangrejo", name: "un cangrejo elegante", kg: [0.3, 0.8], luck: 5, line: "Se ha ido de lado, con mucha dignidad.", build: (b, g) => { const c = b.sphere(g, 0, 0, 0, 0.17, "#e8553c"); c.scale.set(0.2, 0.11, 0.14); for (const s of [-1, 1]) { b.sphere(g, s * 0.25, 0.08, 0.08, 0.07, "#f0705a"); b.taper(g, s * 0.27, 0.17, 0.08, 0.035, 0.005, 0.1, "#f0705a", 5); b.cylinder(g, s * 0.06, 0.13, 0.09, 0.01, 0.08, "#c43e2a"); b.sphere(g, s * 0.06, 0.18, 0.09, 0.032, "#ffffff"); b.sphere(g, s * 0.06, 0.18, 0.115, 0.018, "#221c1c"); for (let i = 0; i < 3; i++) b.taper(g, s * (0.2 + i * 0.015), -0.08, 0.06 - i * 0.07, 0.02, 0.006, 0.13, "#c43e2a", 5).rotation.z = s * 0.5; } } },
  { id: "estrella", name: "una estrella de mar", kg: [0.1, 0.4], luck: 4, line: "¿Qué hacía en un arroyo? Turismo, dice.", build: (b, g) => { for (let i = 0; i < 5; i++) { const a = i * 1.2566 + 1.57; const arm = b.sphere(g, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0, 0.12, "#ffa048"); arm.scale.set(0.14, 0.055, 0.045); arm.rotation.z = a; b.sphere(g, Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.045, 0.014, "#fff0c4"); } b.sphere(g, 0, 0, 0.01, 0.09, "#ffb566", 0.95).scale.z = 0.06; for (const s of [-1, 1]) b.sphere(g, s * 0.03, 0.02, 0.07, 0.014, "#221c1c"); } },
  { id: "caballito", name: "un caballito de agua", kg: [0.1, 0.3], luck: 2.5, line: "Pide una cinta de carreras. Pequeña.", build: (b, g) => { for (let i = 0; i < 12; i++) { const k = i / 11; b.sphere(g, Math.sin(k * 5.2) * 0.07 * (0.6 + k), 0.12 - k * 0.42, 0, 0.075 * (1 - k * 0.75), i % 2 ? "#ffcf4f" : "#f7a83a"); } b.sphere(g, 0.03, 0.24, 0, 0.08, "#ffcf4f"); b.taper(g, 0.14, 0.22, 0, 0.028, 0.02, 0.13, "#f7a83a", 8).rotation.z = -1.57; for (let i = 0; i < 3; i++) b.taper(g, 0.01 - i * 0.04, 0.33 - i * 0.02, 0, 0.018, 0.002, 0.06, "#ff7f6a", 5); eye(b, g, 0.06, 0.26, 0.06, 0.024); } },
  { id: "tortuga", name: "una tortuga paciente", kg: [1.2, 2.6], luck: 3, line: "Llevaba el anzuelo en la mano. Me lo devolvía.", build: (b, g) => { b.sphere(g, 0, 0.03, 0, 0.2, "#6f8f45", 0.62); for (let i = 0; i < 6; i++) b.sphere(g, Math.cos(i * 1.05) * 0.12, 0.1, Math.sin(i * 1.05) * 0.12, 0.05, "#a3bf5f", 0.5); b.sphere(g, 0, 0.145, 0, 0.055, "#a3bf5f", 0.4); b.sphere(g, 0.24, 0.04, 0, 0.075, "#c9d68a"); eye(b, g, 0.28, 0.07, 0.045, 0.02); for (const sx of [-1, 1]) for (const s of [-1, 1]) b.sphere(g, sx * 0.13, -0.05, s * 0.15, 0.06, "#c9d68a", 0.55); } },
  { id: "zapato", name: "un zapato izquierdo", kg: [0.4, 0.9], luck: 7, line: "El derecho lo pescó mi primo en 2009.", build: (b, g) => { b.soft(g, -0.09, 0.09, 0, 0.19, 0.27, 0.18, "#8a5a38", 0.06); b.soft(g, 0.05, -0.04, 0, 0.42, 0.15, 0.19, "#9c6841", 0.07); b.soft(g, 0.05, -0.12, 0, 0.44, 0.045, 0.21, "#3a2c21", 0.015); for (let i = 0; i < 3; i++) b.box(g, 0.02 + i * 0.045, 0.055 - i * 0.016, 0, 0.018, 0.018, 0.15, "#fff3da", false); b.cylinder(g, -0.09, 0.225, 0, 0.065, 0.01, "#4a3324"); } },
  { id: "calcetin", name: "un calcetín con agujero", kg: [0.1, 0.2], luck: 6, line: "Bien lavado, eso sí.", build: (b, g) => { b.soft(g, -0.05, 0.08, 0, 0.13, 0.32, 0.08, "#e2543f", 0.04); b.soft(g, 0.04, -0.1, 0, 0.3, 0.12, 0.085, "#e2543f", 0.045); for (const y of [0.18, 0.08, -0.02]) b.box(g, -0.05, y, 0, 0.136, 0.035, 0.086, "#fff3da", false); b.sphere(g, 0.17, -0.09, 0.02, 0.035, "#4a2a22"); } },
  { id: "tetera", name: "una tetera con inquilino", kg: [0.8, 1.6], luck: 4, line: "Hay alguien dentro. Dice que ocupado.", build: (b, g) => { b.sphere(g, 0, 0, 0, 0.18, "#5f9fb0", 0.88); b.cylinder(g, 0, 0.15, 0, 0.09, 0.025, "#4a8494"); b.sphere(g, 0, 0.19, 0, 0.03, "#f7cf6b"); const n = b.taper(g, 0.22, 0.04, 0, 0.045, 0.022, 0.17, "#5f9fb0", 8); n.rotation.z = -0.9; b.hoop(g, -0.21, 0.02, 0, 0.085, 0.02, "#4a8494"); b.sphere(g, 0.29, 0.11, 0, 0.035, "#ff9a2e"); eye(b, g, 0.305, 0.12, 0.016, 0.014); } },
  { id: "patito", name: "un patito de goma", kg: [0.1, 0.2], luck: 5, line: "¡Cuac! Alguien se está bañando sin él.", build: (b, g) => { const d = b.sphere(g, 0, 0, 0, 0.16, "#ffd83d"); d.scale.set(0.2, 0.13, 0.14); b.sphere(g, 0.1, 0.17, 0, 0.105, "#ffd83d"); b.sphere(g, 0.21, 0.15, 0, 0.05, "#ff8a2e", 0.45); b.taper(g, -0.2, 0.06, 0, 0.05, 0.005, 0.12, "#ffd83d", 5).rotation.z = 0.8; eye(b, g, 0.16, 0.2, 0.065, 0.02); } },
  { id: "botella", name: "un mensaje en una botella", kg: [0.4, 0.7], luck: 3, line: "Dice: «Si lees esto, devuelve la botella».", build: (b, g) => { b.cylinder(g, 0, -0.03, 0, 0.09, 0.28, "#8fd0b0"); b.taper(g, 0, 0.16, 0, 0.09, 0.035, 0.1, "#8fd0b0", 14); b.cylinder(g, 0, 0.23, 0, 0.034, 0.08, "#a5dcc0"); b.cylinder(g, 0, 0.29, 0, 0.032, 0.06, "#b98a56"); b.cylinder(g, 0, -0.03, 0, 0.094, 0.13, "#fff3da"); b.box(g, 0, -0.03, 0.095, 0.05, 0.05, 0.01, "#e2543f", false); } },
  { id: "corona", name: "la corona del rey rana", kg: [0.7, 1.1], luck: 1.2, line: "Alguien croa muy enfadado en la orilla.", build: (b, g) => { b.cylinder(g, 0, -0.04, 0, 0.17, 0.11, "#f7c63d"); b.cylinder(g, 0, 0.02, 0, 0.145, 0.02, "#a8323a"); for (let i = 0; i < 7; i++) { const a = i * 0.8976; b.taper(g, Math.cos(a) * 0.155, 0.08, Math.sin(a) * 0.155, 0.04, 0.004, 0.14, "#f7c63d", 5); b.sphere(g, Math.cos(a) * 0.155, 0.16, Math.sin(a) * 0.155, 0.022, i % 2 ? "#ff6f91" : "#7fd4f0"); b.sphere(g, Math.cos(a) * 0.17, -0.04, Math.sin(a) * 0.17, 0.022, i % 2 ? "#7fd4f0" : "#e2543f"); } } },
  { id: "ballena", name: "una ballena de bolsillo", kg: [4.5, 6], luck: 0.8, tugs: 9, line: "No cabe en la foto. Ni en el arroyo. No pregunto.", build: (b, g) => { const c = b.sphere(g, 0, 0, 0, 0.27, "#4f84b8"); c.scale.set(0.36, 0.25, 0.25); const u = b.sphere(g, 0.03, -0.07, 0, 0.27, "#eaf4fb"); u.scale.set(0.32, 0.19, 0.225); const t = b.sphere(g, -0.36, 0.09, 0, 0.1, "#4f84b8"); t.scale.set(0.14, 0.07, 0.07); t.rotation.z = -0.5; for (const s of [-1, 1]) { const f = b.sphere(g, -0.47, 0.18, s * 0.08, 0.1, "#4f84b8"); f.scale.set(0.09, 0.025, 0.11); f.rotation.x = s * 0.4; const p = b.sphere(g, 0.05, -0.13, s * 0.25, 0.1, "#3f70a2"); p.scale.set(0.09, 0.025, 0.1); } eye(b, g, 0.24, 0, 0.2, 0.026); for (const s of [-1, 0, 1]) for (let k = 0; k < 3; k++) b.sphere(g, 0.05 + s * 0.035 * (k + 1), 0.29 + k * 0.06, 0, 0.024 - k * 0.004, "#c4ecfa"); } },
];
/** Con qué se cuenta un kilo en la libreta. */
export const kilos = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString("es")} kg`;
export interface Haulage { prize: Prize; kg: number }
export function drawCatch(random = Math.random): Haulage {
  const total = CATCHES.reduce((sum, c) => sum + c.luck, 0);
  let ticket = random() * total;
  const prize = CATCHES.find((c) => (ticket -= c.luck) < 0) ?? CATCHES[0];
  return { prize, kg: Math.round((prize.kg[0] + random() * (prize.kg[1] - prize.kg[0])) * 10) / 10 };
}

export const CATCH_KEY = "raton-bombero:catch:v1";
/** Lo ya pescado alguna vez, para ir llenando la libreta. */
export function loadCatches(): Set<string> {
  try {
    const raw = JSON.parse(localStorage.getItem(CATCH_KEY) ?? "[]") as unknown;
    return new Set(Array.isArray(raw) ? raw.filter((id): id is string => CATCHES.some((c) => c.id === id)) : []);
  } catch { return new Set(); }
}
export function storeCatches(found: ReadonlySet<string>) {
  try { localStorage.setItem(CATCH_KEY, JSON.stringify([...found])); } catch { /* sin almacenamiento */ }
}
