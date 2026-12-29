import * as THREE from "three";
import type { Builder } from "../render/builder";
import { BASE_LOOK, COATS, type RabbitLook } from "../actors/rabbitCast";
import { buildSnack, SNACKS, type SnackId } from "../actors/snack";

/**
 * El servicio de LomitosAlpaso. Tizón trae y pica, Bruno saltea, Canela fríe y
 * hornea, Propina lleva el plato y en la mesa se lo comen. Todo se ve: el plato
 * que sale de la mesa de pase es el mismo que llega al comedor.
 */
export interface Hand { x: number; z: number; vx: number; vz: number; y?: number; facing: number; rig: { root: THREE.Object3D; body: THREE.Object3D; armL: THREE.Object3D; armR: THREE.Object3D; head: THREE.Object3D } }
export interface ServiceHost {
  group: THREE.Group;
  builder: Builder;
  find: (name: string) => Hand | undefined;
  path: (from: { x: number; z: number }, to: { x: number; z: number }) => Array<{ x: number; z: number }> | null;
  say: (name: string, text: string) => void;
  sound: (name: "pickup" | "thud" | "eat" | "bell", x: number, z: number) => void;
  steam: (x: number, y: number, z: number, dark?: boolean) => void;
}
export type Act = "work" | "sit" | "cheer" | undefined;
interface Stop { x: number; z: number; look: number }
/** Dónde se trabaja, y hacia dónde se mira. */
export const STOPS = {
  store: { x: -14.6, z: -8.1, look: Math.PI }, chop: { x: -5.2, z: -10.7, look: 0 }, season: { x: -3.9, z: -10.7, look: 0 }, pan: { x: -1.8, z: -14, look: Math.PI }, fry: { x: 1, z: -6.6, look: 0 }, oven: { x: 7.3, z: -10.9, look: Math.PI / 2 },
  passBruno: { x: 0.3, z: -10.7, look: 0 }, passCanela: { x: 1.9, z: -10.7, look: 0 }, pass: { x: 1, z: -8.9, look: Math.PI }, rest: { x: -5, z: -0.6, look: 0 },
} satisfies Record<string, Stop>;
const PASS = { y: 0.93, spots: [{ x: 0.35, z: -9.62 }, { x: 1.55, z: -9.62 }] } as const;
const PAN = { x: -1.82, y: 1.02, z: -15 };

export const HOUSE: ReadonlyArray<{ food: SnackId; out: string; yum: readonly string[] }> = [
  { food: "lomito", out: "¡Sale lomito a lo pobre!", yum: ["El huevo cayó justo encima. Arte.", "Treinta años y sigue igual de rico."] },
  { food: "pastel", out: "¡Pastel de choclo, y quema!", yum: ["Crujiente arriba, abuela abajo.", "¡Encontré la aceituna!"] },
  { food: "cazuela", out: "¡Cazuela para la mesa del fondo!", yum: ["Me empañó los lentes. No uso lentes.", "La papa se deshace sola. Qué educada."] },
  { food: "leche", out: "¡Leche asada, con su caramelo!", yum: ["Tiembla. Yo también.", "Guardé espacio. Guardé MUCHO espacio."] },
];
const COOK_LINES: Record<string, readonly string[]> = {
  "Bruno Osorio": ["Fuego medio. La prisa quema.", "Humea poquito: ahora bajo la llama.", "El mango, hacia dentro. Siempre."],
  "Canela": ["El aceite, hasta la marca.", "Ni un segundo sola, papita.", "Guante seco para el horno."],
  "Tizón": ["Uno, dos, tres… dedos. Están todos.", "Trapo lejos del fogón. ¡Aprendí!", "¡Paso! ¡Cuchillo guardado y paso!"],
};
const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
/** Quienes ya están a la mesa: sitio, lado de la silla y conversación. */
export const TABLES: ReadonlyArray<{ name: string; job: string; x: number; z: number; side: 1 | -1; look: RabbitLook; lines: string[] }> = [
  { name: "Cuchara", job: "Come sin hablar. Casi", x: -12.6, z: 1.6, side: 1, look: look({ species: "bear", fur: "#8c6a50", light: "#e6cdb0", mark: "#5a4030", ears: "short", eyes: "happy", girth: 1.16, outfit: "sweater", cloth: "#5f8a6a", trim: "#f2e8c8" }), lines: ["Mmm. (Eso fue un discurso.)", "Bruno prueba cada salsa tres veces. Yo, cuatro.", "Si algo humea y no es la sopa, dejo la cuchara y salgo. Con la cuchara, vale."] },
  { name: "Pebre", job: "Cliente de los picantes", x: 12.6, z: 1.6, side: -1, look: look({ species: "fox", ...COATS.darwin, ears: "fox", eyes: "sly", outfit: "shirt", cloth: "#c9402f", trim: "#fff0c9" }), lines: ["Pica poco. O perdí la lengua.", "La cocina se ve desde aquí. Quien cocina rico no se esconde.", "Un día olió a cobre el pescado. Canela lo devolvió entero al camión. Eso es oficio."] },
  { name: "Migajita", job: "Primera vez en restaurante", x: -12.6, z: 6.4, side: -1, look: look({ fur: "#f2d9b8", light: "#fffaf0", mark: "#c98f5c", marking: "patch", ears: "lop", eyes: "wide", girth: 0.9, height: 0.86, outfit: "dress", cloth: "#f0b04a", trim: "#fff6e4", head: "bow", headColor: "#d9573f" }), lines: ["¡Tiene mantel! ¡Una mesa con ropa!", "Mamá dice que mire dónde está la salida. Está ahí. ¿Ves? Ya puedo comer.", "Me voy a comer hasta el dibujo del plato."] },
  { name: "Sobremesa", job: "Lleva aquí desde el almuerzo", x: 12.6, z: 6.4, side: 1, look: look({ species: "goat", fur: "#c9c2b6", light: "#f6f2ea", mark: "#847c70", eyes: "sleepy", outfit: "vest", cloth: "#6a5a8a", trim: "#e6d7f2", gear: ["glasses"], tempo: 0.7 }), lines: ["Vine a almorzar. Creo que era martes.", "Tres postres no es mucho. Mucho es dos y quedarse triste.", "Cocinan con lo que llega, y mira lo que sale. Eso no lo compra Nube Oscura."] },
];
const seatOf = (i: number) => { const t = TABLES[i]; return { x: t.x + t.side * 0.9, z: t.z, y: 0.41, facing: t.side > 0 ? -Math.PI / 2 : Math.PI / 2 }; };
export const SEATS = TABLES.map((_, i) => seatOf(i));

type Step = { at: Stop; stay: number; act?: Act; done?: () => void; ready?: () => boolean };
interface Worker { name: string; steps: Step[]; n: number; left: number; path: Array<{ x: number; z: number }> | null; k: number; working: boolean; carry: Plate | null; stuck: number }
interface Plate { dish: number; piece: ReturnType<typeof buildSnack>; state: "carry" | "pass" | "table"; table: number; bites: number; clock: number }
/** Segundos entre bocados en la mesa. */
const BITE = 3.4;

export class KitchenService {
  readonly workers: Worker[];
  readonly served: number[] = [];
  private plates: Plate[] = [];
  private pass: [Plate | null, Plate | null] = [null, null];
  private next = 0;
  private time = 0;
  private puff = 0;
  private toss: THREE.Mesh;
  private basket = new THREE.Group();
  private basketFor: string | null = null;
  private pick: Plate | null = null;
  private saidAt = 0;
  constructor(private host: ServiceHost) {
    const { builder: b } = host;
    this.toss = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10).scale(1, 0.4, 1), new THREE.MeshLambertMaterial({ color: "#b5623a" }));
    this.toss.visible = false; host.group.add(this.toss);
    b.soft(this.basket, 0, 0, 0, 0.42, 0.18, 0.3, "#c99a5e", 0.04);
    for (const [x, z, c] of [[-0.11, 0.03, "#d9483b"], [0.03, -0.04, "#6fa04a"], [0.13, 0.05, "#ee8434"]] as const) b.sphere(this.basket, x, 0.12, z, 0.08, c);
    this.basket.visible = false; host.group.add(this.basket);
    const step = (at: Stop, stay: number, act?: Act, done?: () => void, ready?: () => boolean): Step => ({ at, stay, act, done, ready });
    const worker = (name: string, steps: Step[]): Worker => ({ name, steps, n: 0, left: steps[0].stay, path: null, k: 0, working: false, carry: null, stuck: 0 });
    const cook = (name: string, spot: 0 | 1, stops: Array<[Stop, number]>, own: readonly number[]) => {
      let turn = 0;
      const w: Worker = worker(name, [
        ...stops.map(([at, stay], i) => step(at, stay, "work", i === stops.length - 1 ? () => { w.carry = this.make(own[turn++ % own.length]); } : undefined)),
        // El pase se espera: si aún está ocupado, el plato no se suelta.
        step(spot ? STOPS.passCanela : STOPS.passBruno, 0.5, undefined, () => {
          const plate = w.carry!; w.carry = null; plate.state = "pass"; this.pass[spot] = plate;
          plate.piece.group.position.set(PASS.spots[spot].x, PASS.y, PASS.spots[spot].z); plate.piece.group.rotation.set(0, 0, 0);
          host.sound("bell", w.steps[0].at.x, w.steps[0].at.z); this.say(name, HOUSE[plate.dish].out, true);
        }, () => !this.pass[spot]),
      ]);
      return w;
    };
    const tizon = worker("Tizón", [
      step(STOPS.store, 2.6, "work", () => { this.basketFor = "Tizón"; host.sound("pickup", STOPS.store.x, STOPS.store.z); }),
      step(STOPS.chop, 6.5, "work", () => host.sound("thud", STOPS.chop.x, STOPS.chop.z)),
    ]);
    const propina: Worker = worker("Propina", [
      step(STOPS.rest, 1.4, undefined, undefined, () => !!(this.pass[0] ?? this.pass[1]) && this.freeTable() >= 0),
      step(STOPS.pass, 0.6, undefined, () => {
        const i = this.pass[0] && (!this.pass[1] || this.pass[0].clock >= this.pass[1].clock) ? 0 : 1; const plate = this.pass[i]; if (!plate) return;
        this.pass[i] = null; plate.state = "carry"; plate.table = this.freeTable(); this.next = (plate.table + 1) % TABLES.length; propina.carry = this.pick = plate; host.sound("pickup", STOPS.pass.x, STOPS.pass.z);
        const t = TABLES[plate.table]; propina.steps[2].at = { x: t.x - t.side * 0.4, z: t.z + 1.05, look: Math.PI };
      }),
      step(STOPS.rest, 0.7, undefined, () => {
        const plate = propina.carry; if (!plate) return; propina.carry = this.pick = null; plate.state = "table"; plate.clock = 0;
        const t = TABLES[plate.table]; plate.piece.group.position.set(t.x + t.side * 0.3, 0.84, t.z); plate.piece.group.rotation.set(0, 0, 0);
        host.sound("thud", t.x, t.z); this.say("Propina", ["¡Buen provecho!", "Cuidado, que quema.", "Con permiso, plato caliente."][this.served.length % 3], true); this.served.push(plate.dish);
      }),
    ]);
    this.workers = [cook("Bruno Osorio", 0, [[STOPS.season, 3], [STOPS.pan, 8]], [0, 2]), cook("Canela", 1, [[STOPS.fry, 6], [STOPS.oven, 5]], [1, 3]), tizon, propina];
  }
  private make(dish: number): Plate {
    const plate: Plate = { dish, piece: buildSnack(HOUSE[dish].food, !this.host.builder.mobile), state: "carry", table: -1, bites: 0, clock: 0 };
    this.host.group.add(plate.piece.group); this.plates.push(plate);
    return plate;
  }
  private freeTable() {
    for (let i = 0; i < TABLES.length; i++) { const t = (this.next + i) % TABLES.length; if (!this.plates.some((p) => p.table === t)) { return t; } }
    return -1;
  }
  owns(name: string) { return this.workers.some((w) => w.name === name) || TABLES.some((t) => t.name === name); }
  private worker(name: string) { return this.workers.find((w) => w.name === name); }
  private eating(name: string) { const t = TABLES.findIndex((o) => o.name === name); return t < 0 ? undefined : this.plates.find((p) => p.state === "table" && p.table === t); }
  act(name: string): Act { return TABLES.some((t) => t.name === name) ? "sit" : this.worker(name)?.working ? this.worker(name)!.steps[this.worker(name)!.n].act : undefined; }
  private say(name: string, text: string, force = false) { if (!force && this.time - this.saidAt < 7) return; this.saidAt = this.time; this.host.say(name, text); }

  /** `busy`: a quién se le está hablando; se queda quieto. En plena oleada nadie sirve. */
  update(dt: number, calm: boolean, busy: (name: string) => boolean) {
    this.time += dt;
    for (const w of this.workers) {
      const hand = this.host.find(w.name);
      if (!hand) continue;
      if (!calm || busy(w.name)) { hand.vx = hand.vz = 0; w.working = false; continue; }
      this.run(w, hand, dt);
    }
    const bruno = this.worker("Bruno Osorio")!, frying = calm && bruno.working && bruno.steps[bruno.n].at === STOPS.pan;
    this.toss.visible = frying;
    if (frying) { const k = (this.time * 0.75) % 1, up = Math.min(1, k / 0.6); this.toss.position.set(PAN.x, PAN.y + Math.sin(up * Math.PI) * 0.55, PAN.z); this.toss.rotation.x = up * Math.PI * 2; }
    if ((this.puff -= dt) < 0 && calm) {
      this.puff = 0.28;
      if (frying) this.host.steam(PAN.x, 1.15, PAN.z);
      const canela = this.worker("Canela")!; if (canela.working && canela.steps[canela.n].at === STOPS.fry) this.host.steam(1, 1.2, -5.6);
      for (const p of this.plates) if (p.bites < 2) { const { x, y, z } = p.piece.group.position; this.host.steam(x, y + 0.14, z); }
    }
    for (const plate of [...this.plates]) {
      plate.clock += dt;
      if (plate.state !== "table" || !calm) continue;
      const due = Math.min(4, Math.floor((plate.clock - 1) / BITE + 0.5)), { name, x, z } = TABLES[plate.table];
      if (due > plate.bites) { plate.piece.parts[plate.bites].visible = false; plate.bites++; this.host.sound("eat", x, z); if (plate.bites === 3) { const { yum } = HOUSE[plate.dish]; this.say(name, yum[this.served.length % yum.length], true); } }
      if (plate.clock > BITE * 4 + 5) { plate.piece.dispose(); this.plates.splice(this.plates.indexOf(plate), 1); }
    }
  }
  private run(w: Worker, hand: Hand, dt: number) {
    const step = w.steps[w.n], { at } = step, dx = at.x - hand.x, dz = at.z - hand.z;
    if (Math.hypot(dx, dz) > 0.08) {
      w.working = false;
      if (!w.path) { w.path = this.host.path(hand, at) ?? [at]; w.k = 0; if (w.path[w.path.length - 1] !== at) w.path.push(at); }
      const to = w.path[w.k] ?? at, d = Math.hypot(to.x - hand.x, to.z - hand.z), pace = w.carry ? 1.5 : 1.8;
      if (d <= pace * dt) { hand.x = to.x; hand.z = to.z; w.k++; return; }
      hand.vx = (to.x - hand.x) / d * pace; hand.vz = (to.z - hand.z) / d * pace;
      hand.x += hand.vx * dt; hand.z += hand.vz * dt; hand.facing = turn(hand.facing, Math.atan2(hand.vx, hand.vz), dt * 9);
      return;
    }
    hand.vx = hand.vz = 0; w.path = null;
    hand.facing = turn(hand.facing, at.look, dt * 9);
    if (!w.working) {
      if (step.ready && !step.ready()) return;
      w.working = true; w.left = step.stay;
      if (w.name === "Tizón" && at === STOPS.chop) this.basketFor = null;
      const lines = COOK_LINES[w.name]; if (lines && step.act && Math.sin(this.time * 7.3) > 0.2) this.say(w.name, lines[Math.floor(this.time) % lines.length]);
    }
    if ((w.left -= dt) > 0) return;
    step.done?.(); w.working = false; w.n = (w.n + 1) % w.steps.length;
  }

  /** Después de animar a quien sea: brazos con lo que lleva, y cubierto a la boca. */
  pose(name: string, hand: Hand) {
    const w = this.worker(name), load = w?.carry?.piece.group ?? (this.basketFor === name ? this.basket : null), { rig } = hand;
    if (name === "Tizón") this.basket.visible = this.basketFor === name;
    if (load) {
      rig.armL.rotation.set(-1.3, 0, 0.12); rig.armR.rotation.set(-1.3, 0, -0.12);
      const s = rig.root.scale.y, a = rig.root.rotation.y;
      load.position.set(hand.x + Math.sin(a) * 0.42 * s, rig.root.position.y + 0.43 * s + Math.sin(this.time * 9) * (Math.hypot(hand.vx, hand.vz) > 0.1 ? 0.012 : 0), hand.z + Math.cos(a) * 0.42 * s);
      load.rotation.y = a;
      return;
    }
    const plate = this.eating(name);
    if (!TABLES.some((t) => t.name === name)) return;
    if (!plate) { rig.armL.rotation.set(-0.7, 0, 0.1); rig.armR.rotation.set(-0.7, 0, -0.1); return; }
    // Del plato a la boca justo cuando falta el trozo.
    const k = ((plate.clock - 1) / BITE + 0.5) % 1, lift = plate.bites >= 4 ? 0 : Math.max(0, 1 - Math.min(k, 1 - k) * 5);
    rig.armL.rotation.set(-0.85, 0, 0.1); rig.armR.rotation.set(-0.95 - lift * 1.05, 0, -0.12 - lift * 0.32);
    rig.head.rotation.x += lift * 0.12; rig.body.rotation.x += 0.05 + lift * 0.05;
    if (plate.bites >= 4) { rig.body.rotation.z += Math.sin(this.time * 4) * 0.05; rig.head.rotation.x -= 0.12; }
  }
  /** Lo que hay ahora en el comedor, para las pruebas. */
  get state() { return { pass: this.pass.map((p) => p && SNACKS[HOUSE[p.dish].food].name), tables: this.plates.filter((p) => p.state === "table").map((p) => p.table), carrying: !!this.pick }; }
  dispose() { for (const p of this.plates) p.piece.dispose(); this.plates = []; this.toss.removeFromParent(); this.toss.geometry.dispose(); (this.toss.material as THREE.Material).dispose(); this.basket.removeFromParent(); }
}
const turn = (a: number, b: number, k: number) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
