import * as THREE from "three";
import type { Builder } from "../render/builder";
import { mergeSolid } from "../render/mergeSolid";
import { VEHICLES, vehicleGeometry } from "./vehicles";

/**
 * El camión del Restaurante: llega desde la Gasolinera con lo que Nube Oscura
 * dejó pasar. Tres cajas, tres pistas; quien juega decide qué entra a la
 * cocina. Con la duda, se devuelve.
 */
export interface Cargo { id: string; what: string; clue: string; good: boolean; why: string; slip: string; look: "fresh" | "burnt" | "odd" }
export const CARGO: readonly Cargo[] = [
  { id: "tomates", what: "Tomates de la vega", clue: "Firmes, con tierra seca y olor a mata. Uno tiene forma de nariz.", good: true, look: "fresh", why: "La forma rara no es un defecto. Buen ojo.", slip: "Eran perfectos. El de la nariz se fue ofendido." },
  { id: "pan", what: "Pan de la mañana", clue: "Por debajo está negro y toda la caja huele a humo de motor.", good: false, look: "burnt", why: "El humo se mete en la comida y no se raspa: se devuelve.", slip: "El comedor entero supo a tubo de escape. Alguien dijo «ahumado artesanal»." },
  { id: "leche", what: "Leche para el flan", clue: "La caja está tibia. El termómetro del camión marca veintidós grados.", good: false, look: "odd", why: "La leche viaja bajo cinco grados. Si se cortó el frío, se cortó la leche.", slip: "El flan caminó solo hasta la puerta. Nadie lo detuvo." },
  { id: "huevos", what: "Huevos de campo", clue: "Cáscaras enteras, fecha de ayer y una pluma de regalo.", good: true, look: "fresh", why: "Enteros, limpios y con fecha. Así da gusto.", slip: "Los devolviste y el camión tomó la curva. No quedó ninguno." },
  { id: "aceite", what: "Aceite en bidones", clue: "El bidón dice «aceite», pero debajo se lee «lubricante».", good: false, look: "odd", why: "Un envase de químicos no vuelve a llevar comida. Jamás.", slip: "Las papas quedaron muy suaves. Demasiado. El sartén ya no rechina." },
  { id: "pescado", what: "Merluza del día", clue: "Ojos brillantes, agallas rojas y huele a mar, no a pescado.", good: true, look: "fresh", why: "Si huele a mar, es de hoy. Lo confirma el gato.", slip: "Era fresquísima. El gato te mira distinto." },
  { id: "lechugas", what: "Lechugas de hidroponía", clue: "Tienen las puntas azules y brillan un poquito.", good: false, look: "odd", why: "Ese azul es cobre del riego. No se quita con agua.", slip: "La mesa cuatro pidió la ensalada con la luz apagada. Se veía igual." },
  { id: "queso", what: "Queso de cabra", clue: "Corteza seca, envuelto en papel y firmado por la cabra.", good: true, look: "fresh", why: "Con nombre de quien lo hizo. Eso es una garantía.", slip: "La cabra se enteró. Mandó una carta." },
  { id: "conservas", what: "Conservas de durazno", clue: "Tres latas hinchadas como globos.", good: false, look: "odd", why: "Lata hinchada no se abre, no se prueba y no se regala.", slip: "Una hizo «puf» en la despensa. Rosita todavía no baja del mesón." },
  { id: "papas", what: "Papas chilotas", clue: "Moradas por dentro y por fuera, sin brotes ni partes verdes.", good: true, look: "fresh", why: "Moradas son así, y son ricas. Verdes, en cambio, no.", slip: "Eran moradas de nacimiento. Perdón, papas." },
  { id: "arroz", what: "Sacos de arroz", clue: "Un lado del saco está chamuscado y mojado con espuma de extintor.", good: false, look: "burnt", why: "Donde hubo extintor y fuego, la comida se descarta entera.", slip: "El arroz con leche hizo espuma. Hubo aplausos, pero no de los buenos." },
];
/** Segundos: hasta el primero, entre camiones y lo que espera estacionado. */
export const ROUND = { first: 35, rest: [110, 170] as const, stay: 95 } as const;
const LANE = { z: 20, from: -51, stop: 7 } as const;
export const BOXES: ReadonlyArray<readonly [x: number, z: number]> = [[4.4, 17.5], [6.6, 17.5], [8.8, 17.5]];

export interface DeliveryHost {
  group: THREE.Group; builder: Builder; player: { x: number; z: number };
  ask: (cargo: Cargo) => void;
  murmur: (x: number, z: number, text: string) => void;
  toast: (text: string, kind: "good" | "fire" | "info") => void;
  reward: (text: string, note: string, x: number, z: number, points: number) => void;
  sound: (name: "pickup" | "thud" | "clear", volume?: number) => void;
  smoke: (x: number, z: number) => void;
}
export class Delivery {
  phase: "away" | "arrive" | "stay" | "leave" = "away";
  hits = 0;
  private wait: number = ROUND.first;
  private x: number = LANE.from;
  private pace = 0;
  private beep = 0;
  private deck: Cargo[] = [];
  private boxes: Array<{ cargo: Cargo; x: number; z: number; mesh: THREE.Group; done: boolean }> = [];
  private open: number | null = null;
  private paint = new THREE.MeshLambertMaterial({ vertexColors: true });
  private truck: THREE.Mesh;
  constructor(private host: DeliveryHost, private random: () => number = Math.random) {
    this.truck = new THREE.Mesh(vehicleGeometry(host.builder, "truck", "#5a6a8a"), this.paint);
    this.truck.castShadow = !host.builder.mobile;
    this.truck.userData.dynamic = true;
    this.truck.visible = false;
    host.group.add(this.truck);
  }
  /** Que llegue ya. */
  call() { if (this.phase === "away") this.wait = 0; }
  options() {
    if (this.phase !== "stay") return [];
    const { player } = this.host;
    return this.boxes.flatMap((b, i) => (b.done || Math.hypot(b.x - player.x, b.z - player.z) > 1.5 ? [] : [{ id: `cargo-${i}`, label: `Revisar: ${b.cargo.what}`, name: "Revisar", x: b.x, z: b.z, run: () => { this.open = i; this.host.ask(b.cargo); } }]));
  }
  /** Decisión sobre la caja abierta: adentro o de vuelta. Devuelve lo que pasó. */
  decide(accept: boolean): string | null {
    const box = this.open === null ? null : this.boxes[this.open];
    this.open = null;
    if (!box || box.done) return null;
    box.done = true;
    const right = accept === box.cargo.good, { host } = this;
    if (right) { this.hits++; host.reward("+20", accept ? "¡A la cocina!" : "¡De vuelta!", box.x, box.z, 20); }
    host.sound(right ? "pickup" : "thud", 0.7);
    this.strip(box.mesh);
    return right ? box.cargo.why : box.cargo.slip;
  }
  update(dt: number, calm: boolean) {
    const { host, truck } = this, { player } = host;
    if (this.phase === "away") {
      if (calm && (this.wait -= dt) <= 0) { this.phase = "arrive"; this.x = LANE.from; this.pace = 0; this.hits = 0; truck.visible = true; host.murmur(LANE.stop, 17, "¡Llegó el camión! Aprieten la nariz."); }
      return;
    }
    if (this.phase === "stay") {
      for (const b of this.boxes) if (!b.done && b.cargo.look === "burnt" && this.random() < dt * 1.6) host.smoke(b.x, b.z);
      if ((this.wait -= dt) <= 0 && this.open === null || this.boxes.every((b) => b.done)) this.close();
    } else {
      const forward = this.phase === "arrive", way = forward ? 1 : -1, goal = forward ? LANE.stop : LANE.from;
      // Si hay alguien delante, espera. Siempre.
      const ahead = (player.x - this.x) * way, blocked = Math.abs(player.z - LANE.z) < 1.7 && ahead > 0 && ahead < 6.4;
      const left = Math.abs(goal - this.x), want = blocked ? 0 : Math.min(forward ? 6 : 3.4, 0.6 + left * 0.9);
      this.pace += (want - this.pace) * Math.min(1, dt * (blocked ? 7 : 2.4));
      this.x += way * Math.min(left, this.pace * dt);
      if ((this.beep -= dt) <= 0) { this.beep = 4.5; if (blocked) host.murmur(player.x, player.z, "El camión espera. Mejor salir de la calle."); else if (!forward) host.murmur(this.x, LANE.z, "¡Pip… pip… pip…! ¡Dele, dele!"); }
      if (left < 0.08) { if (forward) this.unload(); else { this.phase = "away"; truck.visible = false; this.wait = ROUND.rest[0] + this.random() * (ROUND.rest[1] - ROUND.rest[0]); } }
    }
    truck.position.set(this.x, Math.sin(performance.now() * 0.03) * 0.008, LANE.z);
    // Nadie atraviesa la carrocería.
    const half = VEHICLES.truck.len / 2 + 0.3, side = VEHICLES.truck.wide / 2 + 0.36;
    if (truck.visible && Math.abs(player.x - this.x) < half && Math.abs(player.z - LANE.z) < side) player.z = LANE.z + (player.z < LANE.z ? -side : side);
  }
  private unload() {
    this.phase = "stay"; this.wait = ROUND.stay;
    if (this.deck.length < 3) this.deck = [...this.deck, ...CARGO.filter((c) => !this.deck.includes(c)).map((c) => [this.random(), c] as const).sort((a, b) => a[0] - b[0]).map(([, c]) => c)];
    this.boxes = BOXES.map(([x, z], i) => { const cargo = this.deck.shift()!, mesh = this.crate(cargo, i); mesh.position.set(x, 0, z); this.host.group.add(mesh); return { cargo, x, z, mesh, done: false }; });
    this.host.sound("thud", 0.8);
    this.host.toast("Tres cajas junto a la vereda. Mira, huele y decide qué entra a la cocina.", "info");
  }
  private close() {
    const { host } = this, seen = this.boxes.filter((b) => b.done).length;
    if (seen === this.boxes.length) { host.toast(this.hits === 3 ? "Tres de tres. En la cocina te quieren poner una estatua. De mantequilla." : `${this.hits} de 3. El camión se lleva lo suyo y vuelve en un rato.`, this.hits > 1 ? "good" : "info"); if (this.hits === 3) host.sound("clear", 0.7); }
    else host.toast("El camión se fue. Las cajas que nadie revisó también: con la duda, no entran.", "info");
    for (const b of this.boxes) { this.strip(b.mesh); b.mesh.removeFromParent(); }
    this.boxes = []; this.phase = "leave"; this.pace = 0; this.beep = 1;
  }
  private strip(g: THREE.Group) { for (const o of [...g.children]) if (o instanceof THREE.Mesh) o.geometry.dispose(); g.clear(); }
  private crate(cargo: Cargo, i: number) {
    const b = this.host.builder, raw = new THREE.Group(), burnt = cargo.look === "burnt", wood = burnt ? "#5a4335" : "#c89a5e";
    b.soft(raw, 0, 0.22, 0, 0.86, 0.38, 0.6, wood, 0.03);
    for (const y of [0.12, 0.3]) b.box(raw, 0, y, 0.305, 0.84, 0.06, 0.02, burnt ? "#3d2e26" : "#a9794c", false);
    const c = cargo.look === "fresh" ? ["#d9483b", "#8fae5a", "#e8c25a"] : burnt ? ["#3a302b", "#6a5240", "#4a3c33"] : ["#7fa8b0", "#93b06a", "#5f93b8"];
    for (let k = 0; k < 6; k++) b.sphere(raw, -0.27 + (k % 3) * 0.27, 0.43, k < 3 ? -0.13 : 0.13, 0.13, c[(k + i) % 3], 0.8);
    b.soft(raw, 0.24, 0.22, 0.32, 0.2, 0.14, 0.02, "#fff6e4", 0.01);
    raw.updateMatrixWorld(true);
    const parts: THREE.Mesh[] = []; raw.traverse((o) => { if (o instanceof THREE.Mesh) parts.push(o); });
    const group = new THREE.Group(), geometry = mergeSolid(parts);
    group.userData.dynamic = true;
    if (geometry) { const mesh = new THREE.Mesh(geometry, this.paint); mesh.castShadow = !b.mobile; group.add(mesh); }
    return group;
  }
  dispose() { for (const b of this.boxes) { this.strip(b.mesh); b.mesh.removeFromParent(); } this.boxes = []; this.truck.removeFromParent(); this.paint.dispose(); }
}
