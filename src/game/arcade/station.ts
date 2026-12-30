import * as THREE from "three";
import { Ooze } from "./looks";
import type { ActivityHud } from "../rules/campSpots";
import { createHero, type HeroRig } from "../actors/hero";
import type { FurnitureDef, FurnitureKind } from "../world/levelTypes";
import { SITE_FURNITURE } from "../sites/siteFurniture";
import { Arcade, clamp, pick, plantTree, rand, type ArcadeHost } from "./stage";

/** Los cinco minijuegos de la Gasolinera: repostar, contener un derrame, descargar la cisterna, lavar coches y cambiar ruedas. */
const Q = Math.PI / 2;
const DARK = "#2b2d33";
const STEEL = "#aeb6bb";

abstract class StationGame extends Arcade {
  protected prop(kind: FurnitureKind, w: number, d: number, h: number, variant = 0): THREE.Group {
    return this.bake((g) => SITE_FURNITURE[kind]!(this.host.builder, g, { id: kind, kind, x: 0, z: 0, w, d, h, rot: 0, room: 0, burnable: false, variant } as FurnitureDef));
  }
  /** Suelo de asfalto, franja y pinos al fondo. */
  protected ground(floor = "#8b8f98") {
    const { builder: b } = this.host;
    this.bake((g) => {
      b.box(g, 0, -0.1, 0, 70, 0.2, 50, floor);
      b.box(g, 0, -0.04, -12, 70, 0.2, 12, "#b7a47c");
      for (let i = 0; i < 16; i++) plantTree(b, g, -22 + i * 3 + rand(-0.6, 0.6), 0, -9 - (i % 3) * 2, 1.1 + (i % 4) * 0.2, i * 3);
    });
  }
}

/** Precisión de una carga: `off`, litros de diferencia; pasarse más de la cuenta es derramar. */
export const FUEL = { cars: 5, wait: 14, spill: 2.5 };
export const pourScore = (off: number) => (off > FUEL.spill ? 0 : Math.abs(off) <= 0.4 ? 20 : Math.abs(off) <= 1.2 ? 15 : Math.abs(off) <= 3 ? 9 : off < -8 ? 0 : 3);

export class FuelStop extends StationGame {
  readonly id = "fuel" as const;
  private car: THREE.Group;
  /** Quien carga, con la manguera en la mano. */
  private hero: HeroRig;
  private hose: THREE.Group;
  private phase: "in" | "pour" | "out" = "in";
  private served = 0;
  private points = 0;
  private litres = 0;
  private target = 25;
  private flow = 0;
  private clock = 0;
  private spills = 0;

  constructor(host: ArcadeHost) {
    super(host, "#f4c9a0", [24, 60]);
    this.frame = { v: 34, h: 46 };
    this.shadeAt(0, 0, 8);
    this.ground();
    this.prop("pump", 1.3, 0.7, 1.6, 0).position.set(0, 0, -1.5);
    this.hero = createHero(host.mobile, host.heroId);
    this.keep(this.hero); this.hero.marker.visible = false; this.hero.gear(false);
    this.hero.root.position.set(-1.9, 0, 1.3); this.hero.root.rotation.y = 2; this.scene.add(this.hero.root);
    const { builder: b } = host;
    // Del surtidor, por detrás del coche, hasta la boca del depósito.
    this.hose = this.bake((g) => {
      b.tube(g, [[-0.55, 1, -1.4], [-1.5, 0.5, -1.1], [-2.05, 0.12, -0.2], [-1.6, 0.07, 0.75], [-1.15, 0.12, 1.35], [-1.02, 0.42, 1.42], [-1.1, 0.68, 1.12]], 0.04, DARK);
      b.soft(g, -1.1, 0.68, 1.02, 0.11, 0.15, 0.26, "#e0a23a", 0.03);
      b.cylinder(g, -1.1, 0.68, 0.82, 0.03, 0.26, STEEL).rotation.x = Q;
    });
    this.hose.visible = false;
    this.car = this.nextCar();
    this.camera.position.set(2.6, 3.3, 7.6);
    this.camera.lookAt(0, 0.85, -0.3);
    this.hint = "Mantén para cargar y suelta en la cifra exacta.";
    this.tell("Bidón", "Motor apagado y teléfono guardado. Ahora sí: ni una gota de más.");
  }
  private nextCar() {
    this.car?.removeFromParent();
    this.target = Math.round(rand(12, 48));
    this.litres = this.flow = this.clock = 0;
    this.phase = "in";
    const car = this.prop("car", 2.9, 1.4, 1.1, this.served);
    car.position.x = -9;
    return car;
  }
  protected action() { return this.phase === "pour" ? "Cargar" : null; }
  protected meter(): ActivityHud["meter"] {
    return this.phase === "in" ? null : { value: clamp(this.litres / 60, 0, 1), from: (this.target - 1.2) / 60, to: (this.target + 1.2) / 60, label: `${this.litres.toFixed(1)} de ${this.target} L` };
  }
  protected play(dt: number) {
    const { car, input } = this;
    this.hose.visible = !this.over && this.phase === "pour";
    this.hero.animate({ speed: 0, spraying: this.hose.visible, heat: false, cheer: this.over, blocked: false, dancing: false }, this.time, dt);
    if (this.over) return;
    if (this.phase === "in") {
      car.position.x = Math.min(0, car.position.x + dt * Math.max(1.2, -car.position.x * 3));
      if (car.position.x > -0.02) this.phase = "pour";
    } else if (this.phase === "pour") {
      this.clock += dt;
      if (input.held) {
        this.flow = Math.min(15 + this.served * 1.5, this.flow + dt * 9);
        this.litres += this.flow * dt;
        if (this.litres > this.target + FUEL.spill) this.serve();
      } else if (this.litres > 0) this.serve();
      else if (this.clock > FUEL.wait) this.serve();
    } else {
      car.position.x += dt * (3 + car.position.x * 2);
      if (car.position.x > 10) { if (this.served >= FUEL.cars) this.end(); else this.car = this.nextCar(); }
    }
  }
  private serve() {
    const off = this.litres - this.target;
    const won = this.litres ? pourScore(off) : 0;
    this.served++; this.points += won; this.phase = "out";
    if (off > FUEL.spill) {
      this.spills++;
      this.burst(0.8, 0.7, -0.7, ["#6d5a94", "#4f93b0", "#3a332c"], 22, 2.2, 0.07);
      this.host.sfx("splash", 0.7); this.host.buzz(60);
      this.note("¡Se derramó! Arena y a limpiar.", false, 1.6);
    } else {
      this.host.sfx(won >= 15 ? "pickup" : "thud", 0.6);
      this.note(!this.litres ? "Se cansó de esperar." : won === 20 ? "¡Exacto! Ni una gota." : won >= 9 ? `Bien: ${off > 0 ? "+" : ""}${off.toFixed(1)} L.` : "Se va con poco.", won >= 9, 1.5);
    }
  }
  private end() {
    const record = this.host.keep("fuel", this.points);
    this.finish(`${this.points} de 100.${this.spills ? ` Derrames: ${this.spills}.` : " Sin derrames."}${record && this.points ? " ¡Récord del surtidor!" : ""}`, this.points >= 40);
    this.tell("Bidón", this.spills ? "Lo que cae al suelo también arde. Suelta un poco antes." : "Suelo seco y cliente contento. Así da gusto.");
  }
  protected stats() { return [{ label: "Coches", value: `${Math.min(this.served + 1, FUEL.cars)}/${FUEL.cars}` }, { label: "Piden", value: `${this.target} L` }, { label: "Llevas", value: `${this.litres.toFixed(1)} L` }, { label: "Puntos", value: String(this.points) }]; }
}

/** Charco sobre una cuadrícula: avanza cuesta abajo, hacia el desagüe, y la arena lo detiene. */
export class Puddle {
  static readonly W = 15;
  static readonly H = 21;
  /** 0 seco, 1 combustible, 2 arena. */
  readonly cells = new Uint8Array(Puddle.W * Puddle.H);
  size = 0;
  constructor(private random: () => number = Math.random) { for (const [x, y] of [[7, 3], [6, 3], [8, 3], [7, 2], [7, 4]]) this.wet(x, y); }
  at(x: number, y: number) { return x < 0 || y < 0 || x >= Puddle.W || y >= Puddle.H ? 2 : this.cells[y * Puddle.W + x]; }
  private wet(x: number, y: number) { this.cells[y * Puddle.W + x] = 1; this.size++; }
  sand(x: number, y: number) { if (this.at(x, y) !== 0) return false; this.cells[y * Puddle.W + x] = 2; return true; }
  edge(): Array<[number, number]> {
    const out: Array<[number, number]> = [];
    for (let y = 0; y < Puddle.H; y++) for (let x = 0; x < Puddle.W; x++)
      if (this.at(x, y) === 0 && (this.at(x - 1, y) === 1 || this.at(x + 1, y) === 1 || this.at(x, y - 1) === 1 || this.at(x, y + 1) === 1)) out.push([x, y]);
    return out;
  }
  /** Crece una casilla. Devuelve false si está contenido. */
  grow(): boolean {
    const edge = this.edge();
    if (!edge.length) return false;
    const weights = edge.map(([x, y]) => (this.at(x, y - 1) === 1 ? 4 : this.at(x, y + 1) === 1 ? 0.6 : 1.6));
    let k = this.random() * weights.reduce((a, b) => a + b, 0);
    const [x, y] = edge[Math.max(0, weights.findIndex((w) => (k -= w) <= 0))];
    this.wet(x, y);
    return true;
  }
  get drained() { for (let x = 0; x < Puddle.W; x++) if (this.at(x, Puddle.H - 1) === 1) return true; return false; }
}
export const GUARD = { rounds: 3, sand: 48 };
/** Cuanto menos se haya extendido, más vale. */
export const guardScore = (size: number) => Math.max(12, Math.round(34 - Math.max(0, size - 14) * 0.35));

export class SpillGuard extends StationGame {
  readonly id = "spill" as const;
  readonly hover = true;
  private puddle = new Puddle();
  private ooze: Ooze;
  private cursor: THREE.Mesh;
  private x = 7;
  private y = 7;
  private sand = GUARD.sand;
  private round = 1;
  private points = 0;
  private clock = 0;
  private due = 0;
  private rest = 0;
  private saved = 0;
  private ray = new THREE.Raycaster();
  private floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  constructor(host: ArcadeHost) {
    super(host, "#e9c39c", [40, 90]);
    this.frame = { v: 42, h: 34 };
    const { builder: b } = host;
    this.ground("#9a9ea6");
    this.bake((g) => {
      b.box(g, 0, -0.03, 0, Puddle.W * 0.5 + 0.3, 0.1, Puddle.H * 0.5 + 0.3, "#b9bcc1");
      b.box(g, 0, 0.03, 5.5, Puddle.W * 0.5, 0.06, 0.5, DARK);
      for (let i = 0; i < 15; i++) b.box(g, -3.5 + i * 0.5, 0.07, 5.5, 0.12, 0.05, 0.46, STEEL);
      SITE_FURNITURE.drums!(b, g, { variant: 1 } as FurnitureDef);
      for (const child of [...g.children].slice(-12)) child.position.z -= 5.4;
    });
    this.ooze = new Ooze((thing) => this.keep(thing), Puddle.W, Puddle.H, 0.5);
    this.ooze.mesh.position.y = 0.045;
    this.cursor = new THREE.Mesh(this.keep(new THREE.RingGeometry(0.3, 0.4, 28)), this.keep(new THREE.MeshBasicMaterial({ color: "#fff6dc", depthTest: false, transparent: true })));
    this.cursor.rotation.x = -Q; this.cursor.renderOrder = 9;
    this.scene.add(this.ooze.mesh, this.cursor);
    this.camera.position.set(0, 12.6, 8.4);
    this.camera.lookAt(0, 0, 0.5);
    this.hint = "Mantén y dibuja un cerco de arena alrededor del charco.";
    this.tell("Bidón", "¡Se cayó un bidón! Que no llegue al desagüe: de ahí va directo al río.");
    this.paint();
  }
  protected action() { return "Echar arena"; }
  protected play(dt: number) {
    if (this.over) return;
    const { input } = this;
    if (this.rest > 0) {
      if ((this.rest -= dt) > 0) return;
      if (this.round >= GUARD.rounds) { this.end(); return; }
      this.round++; this.puddle = new Puddle(); this.sand = GUARD.sand; this.clock = this.due = 0; this.paint();
    }
    const from = { x: this.x, y: this.y };
    if (input.at) {
      // `at` va en alturas de pantalla; el rayo lo quiere de -1 a 1.
      this.ray.setFromCamera(new THREE.Vector2(input.at.x * 2 / this.camera.aspect, -input.at.y * 2), this.camera);
      const hit = this.ray.ray.intersectPlane(this.floor, new THREE.Vector3());
      if (hit) { this.x = hit.x * 2 + 7; this.y = hit.z * 2 + 10; }
    } else { this.x += input.move.x * dt * 11; this.y += input.move.y * dt * 11; }
    this.x = clamp(this.x, 0, Puddle.W - 1); this.y = clamp(this.y, 0, Puddle.H - 1);
    let changed = false;
    if (input.held) {
      // Se rellena el trazo entero, por deprisa que vaya el dedo.
      const steps = input.pressed ? 1 : Math.max(1, Math.ceil(Math.hypot(this.x - from.x, this.y - from.y) * 2));
      for (let i = 1; i <= steps && this.sand > 0; i++) {
        const k = i / steps;
        if (this.puddle.sand(Math.round(from.x + (this.x - from.x) * (input.pressed ? 1 : k)), Math.round(from.y + (this.y - from.y) * (input.pressed ? 1 : k)))) { this.sand--; changed = true; }
      }
      if (changed && Math.random() < 0.3) this.host.sfx("click", 0.2);
    }
    this.clock += dt;
    this.due += dt * (0.9 + this.round * 0.35 + this.clock * 0.13);
    while (this.due >= 1 && this.rest <= 0) {
      this.due--; changed = true;
      if (!this.puddle.grow()) this.close(true);
      else if (this.puddle.drained) this.close(false);
    }
    if (changed) this.paint();
    this.ooze.tick(this.time);
    this.cursor.position.set((this.x - 7) / 2, 0.12, (this.y - 10) / 2);
    this.cursor.scale.setScalar(input.held ? 0.8 : 1);
  }
  private close(held: boolean) {
    this.rest = 1.7;
    const won = held ? guardScore(this.puddle.size) : 0;
    this.points += won;
    if (held) { this.saved++; this.host.sfx("clear", 0.6); this.note(`¡Contenido! +${won}`, true, 1.6); }
    else { this.host.sfx("splash", 0.8); this.host.buzz(60); this.note("Llegó al desagüe…", false, 1.6); }
  }
  private paint() { this.ooze.paint(this.puddle.cells); }
  private end() {
    const record = this.host.keep("spill", this.points);
    this.finish(`${this.saved} de ${GUARD.rounds} derrames contenidos, ${this.points} puntos.${record && this.points ? " ¡Récord!" : ""}`, this.saved >= 2);
    this.tell("Bidón", this.saved === GUARD.rounds ? "Primero cercar, luego cubrir. El río te da las gracias." : "Empieza por el lado del desagüe. El charco siempre busca la bajada.");
  }
  protected stats() { return [{ label: "Derrame", value: `${this.round}/${GUARD.rounds}` }, { label: "Arena", value: String(this.sand) }, { label: "Puntos", value: String(this.points) }]; }
}

/** El orden de una descarga. `why`: qué pasa si se salta. */
export const UNLOAD_STEPS = [
  { id: "motor", label: "Apagar motor", why: "Con el motor en marcha hay chispas. Eso, lo primero." },
  { id: "wedge", label: "Cuñas", why: "Sin cuñas, el camión puede rodar." },
  { id: "cones", label: "Conos", why: "Primero se aparta a la gente con conos." },
  { id: "earth", label: "Toma de tierra", why: "Sin conexión a tierra, la electricidad estática salta." },
  { id: "hose", label: "Manguera", why: "La manguera va antes que la válvula." },
  { id: "valve", label: "Abrir válvula", why: "Solo falta la válvula." },
] as const;
export const UNLOAD = { trucks: 3, seconds: 70, penalty: 5 };

export class UnloadDrill extends StationGame {
  readonly id = "unload" as const;
  private truck: THREE.Group;
  private marks: THREE.Group[] = [];
  private done = new Set<string>();
  private order: Array<(typeof UNLOAD_STEPS)[number]> = [];
  private cursor = 0;
  private steer = 0;
  private number = 0;
  private left = UNLOAD.seconds;
  private points = 0;
  private slips = 0;
  private arriving = true;

  constructor(host: ArcadeHost) {
    super(host, "#f4c9a0", [26, 64]);
    this.frame = { v: 36, h: 52 };
    this.shadeAt(0, 0, 9);
    const { builder: b } = host;
    this.ground();
    this.bake((g) => { b.box(g, 0, 0.01, 0, 8, 0.02, 3.6, "#e0b63f"); b.box(g, 0, 0.02, 0, 7.6, 0.02, 3.2, "#8b8f98"); b.cylinder(g, -3.4, 0.05, 2.3, 0.3, 0.1, "#3f9a58"); });
    this.truck = this.prop("tanker", 6.2, 1.9, 2.3);
    const build: Array<(g: THREE.Group) => void> = [
      (g) => { b.soft(g, 2.3, 2.5, 0, 0.9, 0.5, 0.12, "#fff6e4", 0.05); b.box(g, 2.3, 2.5, 0.07, 0.6, 0.1, 0.03, "#d0342f"); },
      (g) => { for (const x of [-2.55, -0.8]) b.gable(g, x, 0.02, 1.05, 0.4, 0.3, 0.3, "#f0c419"); },
      (g) => { for (const x of [-3.7, -1.2, 1.3, 3.7]) { b.box(g, x, 0.04, 2.5, 0.42, 0.06, 0.42, DARK); b.taper(g, x, 0.36, 2.5, 0.17, 0.03, 0.62, "#e8622c"); b.cylinder(g, x, 0.36, 2.5, 0.115, 0.12, "#fff6e4"); } },
      (g) => { b.tube(g, [[-3, 0.7, 0.9], [-3.4, 0.2, 1.3], [-4.1, 0.1, 1.1], [-4.3, 0.5, 0.8]], 0.045, "#3f9a58"); b.cylinder(g, -4.3, 0.4, 0.8, 0.05, 0.8, STEEL); },
      (g) => b.tube(g, [[-2.2, 0.6, 0.9], [-2.2, 0.15, 1.6], [-3, 0.12, 2.2], [-3.4, 0.12, 2.3]], 0.11, DARK),
      (g) => { b.hoop(g, -2.2, 0.75, 1, 0.24, 0.05, "#d0342f"); b.sphere(g, -2.2, 0.75, 1, 0.07, STEEL); },
    ];
    this.marks = build.map((make) => this.bake(make));
    this.camera.position.set(-1.6, 4.6, 9.6);
    this.camera.lookAt(-0.3, 0.9, 0);
    this.hint = "Mira qué está hecho y elige el siguiente paso.";
    this.tell("Chispita", "La cisterna no perdona el desorden. ¿Qué va primero?");
    this.nextTruck();
  }
  private nextTruck() {
    this.number++;
    this.arriving = true;
    this.truck.position.x = -14;
    this.done.clear();
    // Los siguientes llegan con algo ya puesto: hay que fijarse en lo que falta.
    if (this.number > 1) {
      this.done.add("motor");
      for (const step of ["wedge", "cones", "earth"]) if (Math.random() < 0.4) this.done.add(step);
    }
    this.order = [...UNLOAD_STEPS].map((step) => ({ step, k: Math.random() })).sort((a, b) => a.k - b.k).map(({ step }) => step);
    this.cursor = 0;
    this.show();
  }
  /** El primer paso sin hacer: lo que toca. */
  get next() { return UNLOAD_STEPS.find((step) => !this.done.has(step.id)) ?? null; }
  private show() { this.marks.forEach((mark, i) => { mark.visible = !this.arriving && this.done.has(UNLOAD_STEPS[i].id); }); }
  protected action() { return this.arriving ? null : `Elegir: ${this.order[this.cursor].label}`; }
  hud(): ActivityHud {
    return { ...super.hud(), choices: this.over || this.arriving ? null : [{ label: "Siguiente paso", items: this.order.map((step, i) => ({ id: step.id, label: step.label, on: i === this.cursor })) }] };
  }
  choose(id: string) {
    const { next } = this;
    if (this.over || this.arriving || !next) return;
    const step = UNLOAD_STEPS.find((s) => s.id === id);
    if (!step) return;
    if (step !== next) {
      this.slips++;
      this.left = Math.max(0, this.left - UNLOAD.penalty);
      this.host.sfx("thud", 0.7); this.host.buzz(50);
      this.note(this.done.has(id) ? `Eso ya está hecho. −${UNLOAD.penalty} s` : `${next.why} −${UNLOAD.penalty} s`, false, 2.2);
      return;
    }
    this.done.add(id);
    this.points += 4;
    this.host.sfx("pickup", 0.6);
    this.show();
    if (!this.next) {
      this.points += 10;
      this.note("¡Descarga segura!", true, 1.6);
      this.host.sfx("clear", 0.6);
      if (this.number >= UNLOAD.trucks) this.end(); else this.nextTruck();
    }
  }
  protected play(dt: number) {
    if (this.over) return;
    const { input } = this;
    if (this.arriving) {
      this.truck.position.x = Math.min(0, this.truck.position.x + dt * Math.max(1.5, -this.truck.position.x * 2.6));
      if (this.truck.position.x > -0.02) { this.arriving = false; this.show(); }
      return;
    }
    const way = Math.abs(input.move.x) > 0.5 ? Math.sign(input.move.x) : 0;
    if (way && way !== this.steer) { this.cursor = (this.cursor + way + this.order.length) % this.order.length; this.host.sfx("click", 0.3); }
    this.steer = way;
    // Tocar la escena no elige nada: solo los botones, el teclado y el mando.
    if (input.pressed && !input.at) this.choose(this.order[this.cursor].id);
    if (!this.over && (this.left -= dt) <= 0) { this.left = 0; this.end(); }
  }
  private end() {
    const all = !this.next && this.number >= UNLOAD.trucks;
    if (all) this.points += Math.round(this.left * 0.5);
    const record = this.host.keep("unload", this.points);
    this.finish(`${all ? "Las tres cisternas, listas" : "Se acabó el tiempo"}: ${this.points} puntos.${record && this.points ? " ¡Récord!" : ""}`, all);
    this.tell("Chispita", this.slips ? "Repítelo conmigo: motor, cuñas, conos, tierra, manguera y válvula." : "Ni un fallo. ¿Buscas trabajo? Pagan mal, pero hay perros.");
  }
  protected stats() { return [{ label: "Cisterna", value: `${this.number}/${UNLOAD.trucks}` }, { label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Puntos", value: String(this.points) }]; }
}

export const WASH = { seconds: 60, reach: 0.09 };
interface Spot { at: THREE.Vector3; state: 0 | 1 | 2; mud: THREE.Mesh; foam: THREE.Mesh }

export class CarWash extends StationGame {
  readonly id = "wash" as const;
  readonly hover = true;
  private car: THREE.Group;
  private spots: Spot[] = [];
  private tool: "soap" | "water" = "soap";
  private cur = { x: 0, y: 0 };
  private brush: THREE.Group;
  private jet: THREE.Group;
  private left = WASH.seconds;
  private cars = 0;
  private points = 0;
  private leaving = 0;
  private ball: THREE.SphereGeometry;
  private mud: THREE.MeshLambertMaterial;
  private foam: THREE.MeshLambertMaterial;

  constructor(host: ArcadeHost) {
    super(host, "#bfe3ee", [24, 60]);
    this.frame = { v: 30, h: 40 };
    this.shadeAt(0, 0, 7);
    const { builder: b } = host;
    this.ground("#9fc3cf");
    this.prop("washer", 1.2, 1, 1.9).position.set(-3.1, 0, -1.2);
    this.prop("washer", 1.2, 1, 1.9).position.set(3.1, 0, -1.2);
    this.ball = this.keep(new THREE.SphereGeometry(1, 12, 8));
    this.mud = this.keep(new THREE.MeshLambertMaterial({ color: "#6e5238" }));
    this.foam = this.keep(new THREE.MeshLambertMaterial({ color: "#ffffff" }));
    this.brush = this.bake((g) => { b.soft(g, 0, 0, 0, 0.36, 0.2, 0.24, "#f5c542", 0.07); b.soft(g, 0, 0.12, 0, 0.36, 0.07, 0.24, "#5fae6a", 0.03); });
    this.jet = this.bake((g) => { b.cylinder(g, 0, -0.1, 0.1, 0.06, 0.42, DARK).rotation.x = 0.6; b.taper(g, 0, 0.13, -0.05, 0.07, 0.1, 0.14, "#4f8fc0").rotation.x = 0.6; });
    this.glove(this.brush, "kitchen", [0, 0.06, 0.16], [0.5, -0.7, 0.8], 1.25);
    this.glove(this.jet, "kitchen", [0, -0.16, 0.14], [0.5, -0.7, 0.8], 1.25);
    this.car = this.nextCar();
    this.camera.position.set(0.7, 3.1, 6.2);
    this.camera.lookAt(0, 0.6, 0);
    this.hint = "Enjabona las manchas; después, agua a presión.";
    this.tell("Chispita", "Primero espuma, luego agua. Al revés solo haces barro.");
  }
  private nextCar() {
    this.car?.removeFromParent();
    const car = this.prop("car", 2.9, 1.4, 1.1, this.cars);
    car.position.x = -8;
    this.tool = "soap";
    this.spots = Array.from({ length: 12 }, (_, i) => {
      // En el costado, el capó y el techo: donde la cámara alcanza.
      const where = i % 4;
      const at = where === 0 ? new THREE.Vector3(rand(-0.75, 0.45), 1.04, rand(-0.2, 0.42)) : where === 1 ? new THREE.Vector3(rand(0.8, 1.3), 0.66, rand(-0.3, 0.45)) : new THREE.Vector3(rand(-1.3, 1.3), rand(0.42, 0.6), 0.68);
      const make = (material: THREE.Material, size: number) => {
        const mesh = new THREE.Mesh(this.ball, material);
        mesh.position.copy(at);
        mesh.scale.set(size, where < 2 ? size * 0.35 : size * 0.8, where < 2 ? size : size * 0.35);
        car.add(mesh);
        return mesh;
      };
      const mud = make(this.mud, rand(0.12, 0.17));
      const foam = make(this.foam, 0.2);
      foam.visible = false;
      return { at, state: 0 as const, mud, foam };
    });
    return car;
  }
  protected action() { return this.tool === "soap" ? "Frotar" : "Enjuagar"; }
  protected meter() { return this.leaving ? null : { value: this.spots.filter((s) => s.state === (this.tool === "soap" ? 1 : 2)).length / this.spots.length, from: 0.98, to: 1, label: this.tool === "soap" ? "Espuma" : "Agua" }; }
  protected play(dt: number) {
    if (this.over) return;
    const { car, input, cur } = this;
    if ((this.left -= dt) <= 0) { this.left = 0; this.end(); return; }
    if (this.leaving > 0) {
      car.position.x += dt * (4 + car.position.x * 2);
      if (car.position.x > 9) { this.leaving = 0; this.car = this.nextCar(); }
      return;
    }
    if (car.position.x < 0) car.position.x = Math.min(0, car.position.x + dt * Math.max(2, -car.position.x * 4));
    if (input.at) { cur.x = input.at.x; cur.y = input.at.y; }
    else { cur.x += input.move.x * dt * 0.85; cur.y += input.move.y * dt * 0.85; }
    const wide = 0.5 * this.camera.aspect;
    cur.x = clamp(cur.x, -wide, wide); cur.y = clamp(cur.y, -0.5, 0.5);
    this.brush.visible = this.tool === "soap"; this.jet.visible = !this.brush.visible;
    const hand = new THREE.Vector3(cur.x / wide, -cur.y * 2, 0.5).unproject(this.camera).sub(this.camera.position).normalize().multiplyScalar(5).add(this.camera.position);
    (this.brush.visible ? this.brush : this.jet).position.copy(hand);
    if (!input.held) return;
    if (this.tool === "water" && Math.random() < 0.6) this.burst(hand.x, hand.y, hand.z - 0.3, ["#d7f2fb", "#8fd0e8"], 1, 1.2, 0.05);
    const p = new THREE.Vector3();
    for (const spot of this.spots) {
      p.copy(spot.at).applyMatrix4(car.matrixWorld).project(this.camera);
      if (Math.hypot(p.x * wide - cur.x, -p.y / 2 - cur.y) > WASH.reach) continue;
      if (this.tool === "soap" && spot.state === 0) { spot.state = 1; spot.foam.visible = true; this.host.nature("plop", 0.25); }
      else if (this.tool === "water" && spot.state === 1) { spot.state = 2; spot.foam.visible = spot.mud.visible = false; this.points++; this.host.sfx("click", 0.35); }
    }
    if (this.tool === "soap" && this.spots.every((s) => s.state === 1)) { this.tool = "water"; this.host.sfx("splash", 0.4); this.note("¡Ahora, agua!", true, 0.9); }
    else if (this.tool === "water" && this.spots.every((s) => s.state === 2)) {
      this.cars++; this.points += 3; this.leaving = 1;
      this.host.sfx("clear", 0.5); this.note("¡Como nuevo! +3", true, 1);
      this.burst(0, 1, 0.4, ["#fff6c8", "#ffffff"], 16, 2, 0.06, 2);
    }
  }
  private end() {
    const record = this.host.keep("wash", this.points);
    this.finish(`${this.cars} ${this.cars === 1 ? "coche" : "coches"} y ${this.points} puntos.${record && this.points ? " ¡Récord del túnel!" : ""}`, this.points >= 20);
    this.tell("Chispita", this.cars >= 3 ? "Brillan tanto que se ven desde la autopista." : "Uno a uno. La prisa deja manchas.");
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.ceil(this.left)} s` }, { label: "Coches", value: String(this.cars) }, { label: "Puntos", value: String(this.points) }]; }
}

export const TIRES = { wheels: 4, taps: 7, from: 0.42, to: 0.62, limit: 120 };

export class TireSwap extends StationGame {
  readonly id = "tires" as const;
  private car: THREE.Group;
  private wheel: THREE.Group;
  /** Pistola de tuercas, y la mano que sostiene la rueda al cambiarla. */
  private gun: THREE.Group;
  private carry: THREE.Group;
  private kick = 0;
  private phase: "loose" | "swap" | "tight" | "roll" = "loose";
  private count = 0;
  private taps = 0;
  private needle = 0;
  private clock = 0;
  private wait = 0;
  private slide = 0;
  private spin = 0;
  private queued = false;

  constructor(host: ArcadeHost) {
    super(host, "#f1c7a4", [24, 60]);
    this.frame = { v: 30, h: 38 };
    this.shadeAt(0, 0, 7);
    const { builder: b } = host;
    this.ground();
    this.bake((g) => { for (let i = 0; i < 12; i++) b.box(g, -5.5 + i, 0.01, 1.9, 0.5, 0.02, 0.5, i % 2 ? "#2b2d33" : "#fff6e4"); });
    this.prop("tires", 1.2, 1.2, 1).position.set(2.7, 0, 0.3);
    this.car = this.prop("car", 2.9, 1.4, 1.1, 2);
    this.car.position.y = 0.22;
    this.wheel = this.bake((g) => {
      b.cylinder(g, 0, 0, 0, 0.27, 0.22, DARK).rotation.x = Q;
      b.cylinder(g, 0, 0, 0, 0.16, 0.24, "#f0c419").rotation.x = Q;
      for (let i = 0; i < 5; i++) b.cylinder(g, Math.cos(i * 1.2566) * 0.09, Math.sin(i * 1.2566) * 0.09, 0.12, 0.022, 0.06, DARK).rotation.x = Q;
    });
    this.scene.add(this.wheel);
    this.gun = this.bake((g) => {
      b.cylinder(g, 0, 0, -0.2, 0.045, 0.22, STEEL).rotation.x = Q;
      b.cylinder(g, 0, 0, 0.04, 0.1, 0.3, "#d2584a").rotation.x = Q;
      b.cylinder(g, 0, 0, 0.21, 0.085, 0.06, DARK).rotation.x = Q;
      b.soft(g, 0, -0.17, 0.08, 0.09, 0.26, 0.11, DARK, 0.03);
    });
    this.glove(this.gun, "fire", [0, -0.17, 0.1], [0.4, -0.3, 1], 0.95);
    this.carry = this.glove(this.scene, "fire", [0, 0, 0], [0.4, -0.3, 1], 1);
    this.camera.position.set(0.8, 1.7, 4.9);
    this.camera.lookAt(0, 0.55, 0.4);
    this.hint = "Toca rápido para aflojar las tuercas.";
    this.tell("Chispita", "Cuatro ruedas y el cronómetro en marcha. ¡Boxes, boxes!");
  }
  tap() { if (this.over) super.tap(); else this.queued = true; }
  protected action() { return this.phase === "loose" ? "¡Afloja!" : this.phase === "tight" ? "Apretar" : this.phase === "swap" ? "Cambiar" : null; }
  protected meter() {
    return this.phase === "loose" ? { value: this.taps / TIRES.taps, from: 0.98, to: 1, label: "Tuercas" }
      : this.phase === "tight" ? { value: this.needle, from: TIRES.from, to: TIRES.to, label: "Apriete" }
        : this.phase === "swap" ? { value: this.slide, from: 0.4, to: 0.6, label: "Centrada" } : null;
  }
  protected play(dt: number) {
    if (this.over) return;
    const press = this.input.pressed || this.queued;
    this.queued = false;
    this.clock += dt;
    if (this.clock >= TIRES.limit) { this.finish("El público se fue a comer. Otra vez será.", false); return; }
    const turned = this.count >= 2;
    const x = (this.count % 2 ? -0.87 : 0.87) * (turned ? -1 : 1);
    if (this.phase === "loose") {
      this.spin += press ? 1.3 : 0;
      if (press) { this.taps++; this.host.sfx("click", 0.4); if (this.taps >= TIRES.taps) { this.phase = "swap"; this.time = 5; this.hint = "La rueda nueva se mueve: toca cuando esté centrada."; } }
    } else if (this.phase === "swap") {
      this.slide = (Math.sin(this.clock * 3.4) + 1) / 2;
      if (press) {
        if (this.slide >= 0.38 && this.slide <= 0.62) { this.phase = "tight"; this.host.sfx("pickup", 0.5); this.hint = "Aprieta en lo verde: ni flojo ni pasado."; }
        else { this.clock += 1; this.host.sfx("thud", 0.5); this.note("No encaja. +1 s", false, 0.8); }
      }
    } else if (this.phase === "tight") {
      this.needle = (Math.sin(this.clock * (4 + this.count * 0.5)) + 1) / 2;
      if (press) {
        if (this.needle >= TIRES.from - 0.02 && this.needle <= TIRES.to + 0.02) {
          this.host.sfx("hit", 0.6); this.host.buzz(20); this.burst(x, 0.5, 1, ["#ffd84d", "#ffffff"], 9, 1.6, 0.05);
          this.count++;
          if (this.count >= TIRES.wheels) { this.end(); return; }
          this.note(pick(["¡Firme!", "¡Clac!", "¡Siguiente!"]), true, 0.7);
          this.phase = "roll"; this.wait = 0.6;
        } else { this.clock += 1; this.host.sfx("thud", 0.5); this.note(this.needle < TIRES.from ? "Floja. +1 s" : "Demasiado. +1 s", false, 0.8); }
      }
    } else if ((this.wait -= dt) <= 0) { this.phase = "loose"; this.taps = 0; this.hint = "Toca rápido para aflojar las tuercas."; }
    const face = this.count >= 2 ? Math.PI : 0;
    this.car.rotation.y += (face - this.car.rotation.y) * Math.min(1, dt * 7);
    const side = (this.count % 2 ? -0.87 : 0.87) * (this.count >= 2 ? -1 : 1);
    this.wheel.position.set(side + (this.phase === "swap" ? (this.slide - 0.5) * 1.6 : 0), 0.46, this.phase === "swap" ? 1.05 : 0.66);
    this.wheel.rotation.z = this.spin;
    if (press) this.kick = 1;
    this.kick = Math.max(0, this.kick - dt * 6);
    const near = this.phase === "loose" || this.phase === "tight";
    this.gun.visible = this.phase !== "swap"; this.carry.visible = !this.gun.visible;
    // De una tuerca a otra; entre rueda y rueda se aparta.
    const nut = this.taps * 1.2566;
    this.gun.position.lerp(new THREE.Vector3(side + Math.cos(nut) * 0.09, 0.46 + Math.sin(nut) * 0.09, near ? 1.08 - this.kick * 0.04 : 1.7), Math.min(1, dt * 14));
    this.gun.rotation.z = near && this.kick > 0 ? Math.sin(this.time * 70) * 0.05 * this.kick : 0;
    this.carry.position.set(this.wheel.position.x + 0.27, 0.44, 1.12);
    this.camera.position.x += (side * 0.7 + 0.5 - this.camera.position.x) * Math.min(1, dt * 5);
    this.camera.lookAt(side * 0.8, 0.55, 0.4);
  }
  private end() {
    const seconds = Math.max(1, Math.round(this.clock));
    const record = this.host.keep("tires", seconds, true);
    this.finish(`Cuatro ruedas en ${seconds} s.${record ? " ¡Récord de boxes!" : ""}`, seconds <= 45);
    this.tell("Chispita", seconds <= 24 ? "¡Ni en las carreras! Te guardo un mono de trabajo." : "Bien apretadas, que es lo que importa. Lo rápido ya vendrá.");
  }
  protected stats() { return [{ label: "Tiempo", value: `${Math.floor(this.clock)} s` }, { label: "Rueda", value: `${Math.min(this.count + 1, TIRES.wheels)}/${TIRES.wheels}` }]; }
}
