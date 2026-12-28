import * as THREE from "three";
import { biteHold, carry, cupHold, grasp, type Hold } from "./grip";
import type { HeroRig } from "./hero";

/**
 * Comer de verdad: lo que se pide se ve en las patas, sube a la boca y pierde
 * un trozo en cada bocado. Está hecho grande a propósito: a esta distancia, una
 * sopaipilla de tamaño real sería un punto.
 */
export const SNACKS = {
  sopaipilla: { name: "sopaipilla", crumb: 0xe39a3c }, completo: { name: "completo", crumb: 0xe8b45c }, churro: { name: "churro", crumb: 0xd9964a }, empanada: { name: "empanada", crumb: 0xe0a458 },
  algodon: { name: "algodón de azúcar", crumb: 0xf5a8c8 }, choclo: { name: "choclo asado", crumb: 0xf2c53d }, brocheta: { name: "brocheta", crumb: 0xc9683a }, pizza: { name: "porción de pizza", crumb: 0xf2c53d },
  helado: { name: "helado", crumb: 0xf7c1d4 }, rollo: { name: "rollo de verduras", crumb: 0xffffff }, manzana: { name: "manzana", crumb: 0xf6e7b8 }, tostada: { name: "tostada con mermelada", crumb: 0xd98a3a },
  lomito: { name: "lomito a lo pobre", crumb: 0xb5623a }, pastel: { name: "pastel de choclo", crumb: 0xf2c53d }, leche: { name: "leche asada", crumb: 0xf3dca0 },
  galleta: { name: "galleta", crumb: 0xd79a55 }, queso: { name: "queso", crumb: 0xf7c948 }, zanahoria: { name: "zanahoria", crumb: 0xee8434 }, paleta: { name: "paleta helada", crumb: 0xe2483f }, cabritas: { name: "cabritas", crumb: 0xfff1c4 },
  cafe: { name: "café", crumb: 0x6b4330, drink: true }, te: { name: "té", crumb: 0xc98a3a, drink: true }, jugo: { name: "jugo", crumb: 0xf59a2e, drink: true }, chocolate: { name: "chocolate caliente", crumb: 0x6e3f28, drink: true }, cazuela: { name: "cazuela", crumb: 0xe0a040, drink: true },
} as const;
export type SnackId = keyof typeof SNACKS;
const HOT = new Set<SnackId>(["lomito", "pastel", "cafe", "te", "chocolate", "cazuela", "empanada", "choclo", "sopaipilla", "pizza"]);
const Q = Math.PI / 2;

interface Piece { parts: THREE.Group[]; group: THREE.Group; dispose: () => void }
/** Monta lo que se come en cuatro trozos, del primero al último bocado. */
export function buildSnack(id: SnackId, shadows = false): Piece {
  const group = new THREE.Group(), kept: Array<{ dispose: () => void }> = [], mats = new Map<string, THREE.Material>();
  const parts = [0, 1, 2, 3].map(() => { const g = new THREE.Group(); group.add(g); return g; });
  const put = (to: THREE.Group, geometry: THREE.BufferGeometry, color: string, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    let mat = mats.get(color);
    if (!mat) { mat = new THREE.MeshLambertMaterial({ color }); mats.set(color, mat); kept.push(mat); }
    kept.push(geometry);
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); mesh.castShadow = shadows; to.add(mesh);
    return mesh;
  };
  const ball = (r: number) => new THREE.SphereGeometry(r, 14, 10), rod = (a: number, b: number, h: number, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
  /** Redondo y de cara a la cámara, en cuartos. */
  const disc = (r: number, h: number, rim: string, top: string, dots: string[] = []) => parts.forEach((part, i) => {
    const from = i * Q;
    put(part, new THREE.CylinderGeometry(r, r * 0.96, h, 8, 1, false, from, Q), rim, 0, 0, 0, Q);
    put(part, new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.012, 8, 1, false, from, Q), top, 0, 0, h / 2 + 0.002, Q);
    dots.forEach((color, k) => { const a = from + Q * (0.3 + 0.4 * (k % 2)), d = r * (0.32 + 0.24 * (k % 3)); put(part, ball(0.026), color, Math.sin(a) * d, -Math.cos(a) * d, h / 2 + 0.012); });
  });
  /** Alargado, en cuatro tramos de derecha a izquierda. */
  const bar = (length: number, slice: (part: THREE.Group, x: number, size: number, i: number) => void) => parts.forEach((part, i) => slice(part, length * (0.375 - i * 0.25), length / 4, i));
  const cup = (color: string, drink: string, r = 0.11, h = 0.17, foam?: string) => {
    put(group, rod(r, r * 0.8, h, 18), color); put(group, rod(r * 0.9, r * 0.9, 0.012, 18), drink, 0, h / 2 + 0.001);
    put(group, new THREE.TorusGeometry(h * 0.3, 0.016, 6, 14), color, r + 0.02, 0, 0);
    if (foam) for (const [x, z] of [[0.03, 0.02], [-0.04, 0], [0.01, -0.04]] as const) put(group, ball(0.032), foam, x, h / 2 + 0.01, z);
  };
  switch (id) {
    case "sopaipilla": disc(0.19, 0.05, "#d9882e", "#f0ad4c", ["#c93a2c", "#5f9a4e", "#c93a2c"]); break;
    case "lomito":
      // En plato llano: carne, papas fritas, cebolla y huevo encima.
      put(group, rod(0.2, 0.13, 0.03, 24), "#ffffff", 0, -0.02); put(group, rod(0.15, 0.15, 0.008, 24), "#e9e2d4", 0, -0.003);
      parts.forEach((p, i) => { const x = -0.075 + i * 0.05; put(p, new THREE.BoxGeometry(0.052, 0.045, 0.15), i % 2 ? "#8a4a2c" : "#7a3f26", x, 0.03, 0.03); put(p, rod(0.03, 0.03, 0.012, 10), "#fffdf6", x, 0.06, 0.03 + (i % 2) * 0.02); for (let k = 0; k < 4; k++) put(p, new THREE.BoxGeometry(0.018, 0.018, 0.085), k % 2 ? "#f3c55a" : "#e8b13e", x + (k % 2) * 0.02 - 0.01, 0.02 + k * 0.014, -0.09, 0.2 * k, k * 0.8); if (i === 1 || i === 2) put(p, ball(0.024), "#f6a92e", x + (i === 1 ? 0.02 : -0.02), 0.068, 0.04).scale.y = 0.6; }); break;
    case "pastel":
      // En su paila de greda, dorado y con azúcar tostada.
      put(group, rod(0.19, 0.15, 0.1, 24), "#8a4a2c", 0, 0); put(group, new THREE.TorusGeometry(0.185, 0.018, 8, 24), "#a55a36", 0, 0.05, 0, Q); for (const s of [-1, 1]) put(group, ball(0.035), "#a55a36", s * 0.21, 0.03); put(group, rod(0.165, 0.165, 0.01, 24), "#6e3b24", 0, 0.035);
      parts.forEach((p, i) => { put(p, new THREE.CylinderGeometry(0.168, 0.168, 0.05, 8, 1, false, i * Q, Q), "#f0bd48", 0, 0.055); for (let k = 0; k < 3; k++) { const a = i * Q + 0.3 + k * 0.45, d = 0.07 + (k % 2) * 0.05; put(p, ball(0.024), k % 2 ? "#c9822e" : "#dd9a35", Math.sin(a) * d, 0.08, Math.cos(a) * d).scale.y = 0.35; } }); break;
    case "leche":
      put(group, rod(0.17, 0.11, 0.025, 24), "#cfe3e8", 0, -0.03); put(group, rod(0.13, 0.13, 0.012, 20), "#b8641f", 0, -0.012);
      parts.forEach((p, i) => { put(p, new THREE.CylinderGeometry(0.095, 0.115, 0.09, 8, 1, false, i * Q, Q), "#f3dca0", 0, 0.04); put(p, new THREE.CylinderGeometry(0.097, 0.097, 0.014, 8, 1, false, i * Q, Q), "#a5541c", 0, 0.09); }); break;
    case "galleta": disc(0.15, 0.045, "#c98a45", "#dfa765", ["#5a3421", "#5a3421", "#5a3421"]); break;
    case "tostada": disc(0.18, 0.055, "#b97a3a", "#c2314a", ["#e86a80"]); break;
    case "manzana": parts.forEach((part, i) => put(part, new THREE.SphereGeometry(0.16, 8, 14, i * Q, Q), "#d9483b")); put(group, ball(0.075), "#f6e7b8"); put(group, rod(0.012, 0.012, 0.1, 6), "#6b4a30", 0, 0.19); put(group, ball(0.035), "#7fae55", 0.05, 0.2); break;
    case "completo": bar(0.46, (p, x, w, i) => {
      for (const s of [-1, 1]) put(p, new THREE.BoxGeometry(w, 0.1, 0.07), i % 3 ? "#e8b45c" : "#dda24a", x, -0.02, s * 0.06);
      put(p, rod(0.046, 0.046, w * (i % 3 ? 1 : 1.3), 10), "#c9503a", x, 0.035, 0, 0, 0, Q); put(p, new THREE.BoxGeometry(w * 0.96, 0.03, 0.07), "#9cc25a", x, 0.075); put(p, ball(0.024), i % 2 ? "#fff6dc" : "#d63c2c", x, 0.1);
    }); break;
    case "churro": bar(0.46, (p, x, w) => { for (let k = 0; k < 3; k++) put(p, new THREE.TorusGeometry(0.03, 0.026, 6, 8), k % 2 ? "#d9964a" : "#c98239", x + (k - 1) * w * 0.33, 0, 0, 0, Q, 0.4); put(p, ball(0.014), "#ffffff", x, 0.055, 0.02); }); break;
    case "empanada": bar(0.42, (p, x, w, i) => { const r = i === 0 || i === 3 ? 0.075 : 0.12; put(p, rod(r, r, w * 1.02, 12), "#e0a458", x, 0, 0, 0, 0, Q).scale.z = 0.62; put(p, ball(0.03), "#c98239", x, -r * 0.85, 0.02); }); break;
    case "rollo": bar(0.4, (p, x, w) => { put(p, rod(0.085, 0.085, w * 0.86, 16), "#2f4a3a", x, 0, 0, 0, 0, Q); put(p, rod(0.076, 0.076, w * 0.9, 16), "#fffdf4", x, 0, 0, 0, 0, Q); put(p, rod(0.036, 0.036, w * 0.94, 10), "#ee8434", x, 0, 0, 0, 0, Q); }); break;
    case "choclo": put(group, rod(0.016, 0.016, 0.62, 8), "#d8b98a", 0, 0, 0, 0, 0, Q); bar(0.4, (p, x, w) => { put(p, rod(0.075, 0.075, w * 0.98, 12), "#f2c53d", x, 0, 0, 0, 0, Q); for (let k = 0; k < 5; k++) put(p, ball(0.024), k % 2 ? "#ffd95e" : "#d99a24", x + ((k % 2) - 0.5) * w * 0.4, Math.cos(k - 2) * 0.066, Math.sin((k - 2) * 0.7) * 0.07); }); break;
    case "brocheta": put(group, rod(0.012, 0.012, 0.62, 6), "#d8b98a", 0, 0, 0, 0, 0, Q); bar(0.42, (p, x, _w, i) => { put(p, new THREE.BoxGeometry(0.075, 0.12, 0.11), ["#c9683a", "#7fae55", "#b9582e", "#d9483b"][i], x, 0, 0, 0, 0, 0.1); }); break;
    case "pizza": parts.forEach((p, i) => { const y = -0.15 + i * 0.09, w = 0.05 + i * 0.085; put(p, new THREE.BoxGeometry(w, 0.09, 0.03), "#f2c53d", 0, y); put(p, ball(0.03), i % 2 ? "#5f9a4e" : "#c9402f", (i % 2 ? -1 : 1) * w * 0.22, y, 0.018).scale.z = 0.4; if (i === 3) put(p, rod(0.035, 0.035, w * 1.1, 10), "#c98a45", 0, y + 0.06, 0, 0, 0, Q); }); break;
    case "zanahoria": parts.forEach((p, i) => { put(p, rod(0.035 + i * 0.02, 0.016 + i * 0.02, 0.1), "#ee8434", 0, -0.15 + i * 0.1); if (i === 3) for (const x of [-0.05, 0, 0.05]) put(p, rod(0.006, 0.026, 0.18, 6), "#7bab55", x, 0.28, 0, 0, 0, -x * 6); }); group.rotation.z = -2.2; break;
    case "queso": parts.forEach((p, i) => { const w = 0.07 + i * 0.07; put(p, new THREE.BoxGeometry(w, 0.075, 0.13), "#f7c948", 0, -0.12 + i * 0.075); put(p, ball(0.022), "#c98a18", (i % 2 ? 1 : -1) * w * 0.25, -0.12 + i * 0.075, 0.06); if (i === 3) put(p, new THREE.BoxGeometry(w, 0.02, 0.135), "#d99a1f", 0, 0.15); }); break;
    case "paleta": put(group, rod(0.016, 0.016, 0.22, 8), "#e6c48f", 0, -0.18); parts.forEach((p, i) => put(p, i ? new THREE.BoxGeometry(0.17, 0.075, 0.08) : new THREE.CapsuleGeometry(0.045, 0.08, 4, 10), i % 2 ? "#f0645a" : "#e2483f", 0, 0.16 - i * 0.075, 0, 0, 0, i ? 0 : Q)); break;
    case "helado": put(group, new THREE.ConeGeometry(0.085, 0.24, 14), "#d9a05a", 0, -0.16, 0, Math.PI); [["#e2483f", 0.035, 0.26], ["#f7c1d4", 0.085, 0.18], ["#fff6e2", 0.095, 0.08], ["#8f5a3a", 0.1, -0.01]].forEach(([c, r, y], i) => put(parts[i], ball(r as number), c as string, 0, y as number)); break;
    case "algodon": put(group, rod(0.013, 0.013, 0.36, 6), "#fff6e2", 0, -0.2); parts.forEach((p, i) => { for (let k = 0; k < 3; k++) put(p, ball(0.085 + (i % 3) * 0.012), (i + k) % 2 ? "#f9c4da" : "#f5a8c8", Math.cos(k * 2.1 + i) * 0.07, 0.17 - i * 0.075, Math.sin(k * 2.1 + i) * 0.07); }); break;
    case "cabritas": put(group, rod(0.13, 0.095, 0.2, 14), "#d9483b", 0, -0.08); put(group, rod(0.133, 0.115, 0.07, 14), "#fff6e2", 0, -0.08); parts.forEach((p, i) => { for (let k = 0; k < 4; k++) put(p, ball(0.035), k % 2 ? "#fff1c4" : "#ffe08a", Math.cos(k * 1.57 + i) * 0.07, 0.11 - i * 0.022, Math.sin(k * 1.57 + i) * 0.07); }); break;
    case "cafe": cup("#fffaf0", "#5a3524", 0.11, 0.15, "#e8cfa8"); break;
    case "te": cup("#dfe9d6", "#c98a3a"); break;
    case "chocolate": cup("#c9503a", "#5a3020", 0.12, 0.17, "#fff6f0"); break;
    case "cazuela": cup("#a8593a", "#e0a040", 0.17, 0.13, "#ee8434"); break;
    case "jugo": put(group, rod(0.085, 0.07, 0.24, 16), "#f59a2e"); put(group, rod(0.088, 0.088, 0.02, 16), "#fff6e2", 0, 0.12); put(group, rod(0.012, 0.012, 0.2, 6), "#d9483b", 0.03, 0.2, 0, 0, 0, -0.25); put(group, ball(0.045), "#7fae55", -0.06, 0.15); break;
  }
  return { parts, group, dispose: () => { group.removeFromParent(); kept.forEach((k) => k.dispose()); } };
}

/** Por dónde se toma cada cosa: tazas por los lados, palitos por abajo, y lo que acaba en punta, con la punta a la boca. */
const HOLDS: Partial<Record<SnackId, Hold>> = {
  cafe: cupHold(0.11, 0.075), te: cupHold(0.11, 0.085), chocolate: cupHold(0.12, 0.085), cazuela: cupHold(0.17, 0.065), jugo: cupHold(0.085, 0.12),
  pizza: { half: 0.13, drop: 0.12, tip: [0, -0.18, 0], rest: 0.5, bite: 1.25, deep: 0.08 }, zanahoria: { half: 0.09, drop: 0.12, tip: [0, -0.18, 0], rest: 0.5, bite: 1.25, deep: 0.08 }, queso: { half: 0.13, drop: 0.08, tip: [0, -0.15, 0], rest: 0.4, bite: 1.2, deep: 0.08 },
  paleta: { half: 0.015, drop: -0.2, tip: [0, 0.1, -0.05], rest: 0, bite: -0.25, deep: 0.05 }, algodon: { half: 0.012, drop: -0.26, tip: [0, 0.06, -0.15], rest: 0, bite: -0.2, deep: 0.13 },
  helado: { half: 0.05, drop: -0.14, tip: [0, 0.14, -0.08], rest: 0, bite: -0.25, deep: 0.09 }, cabritas: { half: 0.115, drop: -0.08, tip: [0, 0.09, -0.12], rest: 0, bite: -0.3, deep: 0.13 },
  lomito: { ...cupHold(0.19, 0.06), bite: -0.18 }, pastel: { ...cupHold(0.19, 0.08), bite: -0.18 }, leche: { ...cupHold(0.16, 0.09), bite: -0.18 },
  manzana: biteHold(0.15, 0.15, 0.02), sopaipilla: biteHold(0.18, 0.03, 0.12), galleta: biteHold(0.14, 0.03, 0.09), tostada: biteHold(0.17, 0.03, 0.12), choclo: { ...biteHold(0.24, 0.08), half: 0.25 }, brocheta: { ...biteHold(0.24, 0.06), half: 0.25 },
};
const holdOf = (id: SnackId): Hold => HOLDS[id] ?? biteHold(0.15, 0.09, 0.04);

/** Segundos: mostrar lo servido, cada bocado y el último gesto de gusto. */
const PACE = { calm: { show: 1.1, bite: 1.05, joy: 1.1 }, quick: { show: 0, bite: 0.26, joy: 0 } } as const;
const ease = (k: number) => { const c = Math.max(0, Math.min(1, k)); return c * c * (3 - 2 * c); };
export type MealBeat = "bite" | "joy" | "end" | null;
export class Meal {
  time = 0;
  private readonly made: Piece;
  private bites = 0;
  private lift = 0;
  private flight = 1;
  readonly drink: boolean; readonly hot: boolean; readonly crumb: number;
  private readonly hold: Hold;
  private start = new THREE.Vector3();
  /** `from`: de dónde llega servido, en el mundo. `quick`: al paso, sin pararse. */
  constructor(private rig: HeroRig, readonly id: SnackId, private options: { from?: { x: number; y: number; z: number }; quick?: boolean; shadows?: boolean; after?: () => void } = {}) {
    this.made = buildSnack(id, options.shadows);
    this.drink = "drink" in SNACKS[id]; this.hot = HOT.has(id); this.crumb = SNACKS[id].crumb;
    this.hold = holdOf(id);
    rig.root.add(this.made.group);
    this.made.group.scale.setScalar(0.82);
    if (options.from) { rig.root.updateMatrixWorld(true); this.start.copy(options.from as THREE.Vector3); rig.root.worldToLocal(this.start); this.flight = 0; }
  }
  get quick() { return !!this.options.quick; }
  get length() { const p = PACE[this.quick ? "quick" : "calm"]; return p.show + p.bite * 4 + p.joy; }
  /** Dónde está en el mundo, para el vapor y las migas. */
  where(out: THREE.Vector3) { return this.made.group.getWorldPosition(out); }
  /** Después de la pose del cuerpo: coloca patas, cabeza y comida. */
  update(dt: number): MealBeat {
    const { rig, made } = this, pace = PACE[this.quick ? "quick" : "calm"];
    this.time += dt;
    const past = this.time - pace.show, round = past / pace.bite, joy = round >= 4;
    const k = past < 0 || joy ? 0 : round % 1;
    // Sube, muerde a mitad de camino y vuelve a bajar mientras mastica.
    this.lift = past < 0 || joy ? 0 : this.quick ? 1 : ease(k / 0.3) * (1 - ease((k - 0.52) / 0.3));
    let beat: MealBeat = null;
    const due = past < 0 ? 0 : joy ? 4 : Math.floor(round) + (k > 0.36 ? 1 : 0);
    if (due > this.bites) { this.bites = due; beat = "bite"; if (!this.drink) made.parts[due - 1].visible = false; }
    else if (joy && past - pace.bite * 4 < dt) beat = "joy";
    this.flight = Math.min(1, this.flight + dt / 0.7);
    const chew = past > 0 && !joy && k > 0.4 ? Math.abs(Math.sin(this.time * 13)) : 0;
    if (!this.quick) {
      if (joy && !this.drink) { const cheer = -2.3 + Math.sin(this.time * 11) * 0.18; rig.arm.rotation.set(cheer, 0, 0.25); rig.armL.rotation.set(cheer, 0, -0.25); }
      rig.body.rotation.x += this.lift * (this.drink ? -0.16 : 0.1); rig.body.position.y += chew * 0.014;
      rig.body.rotation.z += past < 0 ? Math.sin(this.time * 5) * 0.03 : 0;
    }
    // Entre las patas: del pecho a la boca de cada cual, y las patas siempre en su borde.
    const { group } = made, fly = ease(this.flight);
    carry(rig, group, this.hold, this.lift);
    if (this.flight < 1) { group.position.lerpVectors(this.start, group.position, fly); group.position.y += Math.sin(fly * Math.PI) * 0.4; }
    if (!joy || this.drink) grasp(rig, group, this.hold, this.flight < 1 ? fly : 1);
    made.group.visible = !joy || this.drink;
    return this.time >= this.length ? "end" : beat;
  }
  dispose(done = false) { this.made.dispose(); if (done) this.options.after?.(); }
}

/** Lo que se come en cada mueble cuando nadie atiende. */
export const SNACK_AT: Partial<Record<string, SnackId>> = { picnic: "tostada", table: "cafe", diner: "completo", parasol: "completo", vending: "jugo", popcorn: "cabritas", coffeebar: "cafe", sushibar: "rollo", burgerbar: "completo", longtable: "cazuela", snackcart: "sopaipilla", teaset: "te" };
