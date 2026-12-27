import * as THREE from "three";
import { createHero, type HeroRig } from "../hero";
import { animateRabbit, createRabbit, type RabbitRig } from "../npc";
import { BASE_LOOK, COATS, type RabbitLook } from "../rabbitCast";
import { Arcade, clamp, pick, type ArcadeHost } from "./stage";

/** La línea circular: se sale del Forestal y se vuelve al Forestal. */
export type StationId = "forest" | "fundidora" | "servidores" | "cocina" | "laboratorio" | "centro" | "gasolinera";
export interface Station { id: StationId; name: string; color: string; wall: string; hello: string }
/** En anillo, como quedan en el plano (docs/mapa-ciudad.png): sin cruzar la ciudad dos veces. */
export const STATIONS: readonly Station[] = [
  { id: "forest", name: "Forestal", color: "#5f8a45", wall: "#dfe8c8", hello: "Salida al bosque. No alimente a los guardabosques." },
  { id: "fundidora", name: "Fundidora", color: "#c25a3c", wall: "#ecd2bd", hello: "Zona de calor. Casco puesto y botella de agua." },
  { id: "cocina", name: "Restaurante", color: "#c9473a", wall: "#f5dfc0", hello: "Si huele rico, es normal. Si huele a humo, avise." },
  { id: "laboratorio", name: "Laboratorio", color: "#6a55b8", wall: "#e6e0f6", hello: "Lentes puestos. Si ve un conejo corriendo, camine en la misma dirección." },
  { id: "centro", name: "Edificio X", color: "#5d5a78", wall: "#dcd8e4", hello: "Centro de la ciudad. Combinación con todo lo demás." },
  { id: "gasolinera", name: "Gasolinera", color: "#d0342f", wall: "#f1e6d2", hello: "Río abajo. Prohibido fumar, también en la escalera." },
  { id: "servidores", name: "Centro de datos", color: "#4f7fae", wall: "#d3e2ee", hello: "Hace frío dentro. Lleve chaleco y no pise los cables." },
];
export const METRO = { wait: 8, arrive: 2.6, doors: 9, ride: 10, stop: 6, leave: 2 } as const;
export type Phase = "wait" | "arrive" | "doors" | "ride" | "stop" | "out";

/** Reglas del viaje, sin dibujo. */
export class MetroLine {
  phase: Phase = "wait";
  left: number = METRO.wait;
  /** Estación donde se está o de la que se acaba de salir. */
  at: number;
  /** Dónde bajar; null, dar la vuelta entera. */
  goal: number | null;
  /** Paradas hechas en este viaje. */
  hops = 0;
  constructor(from: StationId) { this.at = Math.max(0, STATIONS.findIndex((s) => s.id === from)); this.goal = this.next; }
  get next() { return (this.at + 1) % STATIONS.length; }
  get aboard() { return this.phase === "ride" || this.phase === "stop"; }
  /** Paradas que faltan para el destino. */
  get stopsLeft() { return this.goal === null ? STATIONS.length - this.hops : (this.goal - this.at + STATIONS.length) % STATIONS.length; }
  aim(id: string) { const i = STATIONS.findIndex((s) => s.id === id); this.goal = i < 0 ? null : i; }
  board() { if (this.phase !== "doors") return false; this.phase = "ride"; this.left = METRO.ride; this.hops = 0; return true; }
  leave() { if (this.phase !== "stop") return false; this.phase = "out"; this.left = METRO.leave; return true; }
  /** Lo que acaba de pasar, si pasó algo. */
  tick(dt: number): "arrive" | "doors" | "gone" | "stop" | "depart" | null {
    if (this.phase === "out") return null;
    if ((this.left -= dt) > 0) return null;
    switch (this.phase) {
      case "wait": this.phase = "arrive"; this.left = METRO.arrive; return "arrive";
      case "arrive": this.phase = "doors"; this.left = METRO.doors; return "doors";
      // Nadie subió: viene otro enseguida.
      case "doors": this.phase = "wait"; this.left = METRO.wait; return "gone";
      case "ride": this.at = this.next; this.hops++; this.phase = "stop"; this.left = METRO.stop; return "stop";
      default: this.phase = "ride"; this.left = METRO.ride; return "depart";
    }
  }
  /** Ya se ha llegado adonde se quería. */
  get arrived() { return this.phase === "stop" && (this.goal === null ? this.hops >= STATIONS.length : this.goal === this.at); }
}

const look = (part: Partial<RabbitLook>): RabbitLook => ({ ...BASE_LOOK, ...part });
interface Rider { name: string; look: RabbitLook; lines: readonly string[] }
const RIDERS: readonly Rider[] = [
  { name: "Boldo", look: look({ species: "beaver", ...COATS.coipo, eyes: "sleepy", outfit: "sweater", cloth: "#4f7f5e", trim: "#e9d6a4", gear: ["book"] }), lines: ["Tomo la línea entera solo para leer. Nadie me interrumpe. Bueno, casi nadie.", "Voy por el capítulo del extintor. No me cuentes el final."] },
  { name: "Maqui", look: look({ species: "vizcacha", ...COATS.vizcacha, eyes: "lashes", outfit: "dress", cloth: "#7d5aa0", trim: "#f3d9ef", head: "flower", headColor: "#f2a6b8" }), lines: ["Vendo flores en el centro. Hoy llevo también una para quien maneja el tren.", "Si hay humo en el túnel: agacharse, seguir la luz verde y no volver por el bolso."] },
  { name: "Tenca", look: look({ species: "cat", ...COATS.colocolo, eyes: "happy", outfit: "stripes", cloth: "#d8743c", trim: "#fff1d2", head: "headphones", headColor: "#3f8f8a" }), lines: ["Tres estaciones, dos canciones. Lo tengo medido.", "En hora punta esto parece una lata de sardinas. Me gustan las sardinas, ojo."] },
  { name: "Don Peumo", look: look({ species: "mara", ...COATS.mara, eyes: "round", brows: -1, outfit: "coat", cloth: "#6b5a48", trim: "#d9c39a", head: "beret", headColor: "#5a4a3c", gear: ["glasses"] }), lines: ["Antes todo esto era campo. Y antes del campo, mar. Y ahora, túnel. Hay que adaptarse.", "¿Ves la palanca roja? Es para emergencias. Llegar tarde no es una emergencia."] },
  { name: "Quila", look: look({ species: "chinchilla", ...COATS.chinchilla, eyes: "wide", height: 0.88, outfit: "overalls", cloth: "#3f7f9a", trim: "#f5d25a", gear: ["satchel"] }), lines: ["Voy al colegio. Hoy toca simulacro. ¡Es mi clase favorita!", "¿Sabías que el metro tiene extintores debajo de los asientos? Conté cuatro."] },
  { name: "Litre", look: look({ species: "dog", fur: "#c9a06a", light: "#f3e4c8", mark: "#6b4a30", eyes: "happy", outfit: "jumpsuit", cloth: "#8a9aa0", trim: "#f0a23a", head: "cap", headColor: "#f0a23a" }), lines: ["Reviso los túneles de noche. De día viajo en ellos. No sé descansar.", "Entre el tren y el andén hay un hueco. Lo saben todos hasta que se les cae la llave."] },
  { name: "Canelo", look: look({ species: "monito", ...COATS.monito, eyes: "wide", height: 0.86, outfit: "vest", cloth: "#5f8a45", trim: "#e9d9a4", head: "leaf", headColor: "#7fa857" }), lines: ["Me bajo en el Forestal. Siempre me bajo en el Forestal. Vivo en un árbol.", "Aquí abajo no hay luna. Lo demás está muy bien."] },
  { name: "Espina", look: look({ species: "austral", ...COATS.austral, eyes: "stern", brows: 0, girth: 1.14, outfit: "turnout", cloth: "#2f5066", trim: "#f5d25a" }), lines: ["Bajo turno en la Fundidora. Huelo a hierro y a orgullo. Más a hierro.", "Un asiento libre después de doce horas de pie es una medalla."] },
];
const SEATS = [-3.5, -2.5, -1.5, 1.6, 2.6, 3.6] as const;
const CAR = { long: 9.4, near: -0.52, far: -2.86, floor: 0.12, high: 2.5 };
interface Body { rider: Rider; rig: RabbitRig; x: number; z: number; face: number; seat: number | null; path: Array<[number, number]>; going: boolean; gone: boolean; chat: number }

/** Bajar al andén, esperar, subir, elegir parada y salir en otro mapa. */
export class MetroRide extends Arcade {
  readonly id = "metro" as const;
  readonly line: MetroLine;
  private hero: HeroRig;
  private me = { x: 6.6, z: 2.4, y: 1.9, face: -Math.PI / 2, path: [[4, 2.4], [0.2, 1.5]] as Array<[number, number]>, seat: false, moving: false };
  private riders: Body[] = [];
  private train = new THREE.Group();
  private shell: THREE.Object3D;
  private doors: THREE.Mesh[] = [];
  private open = 0;
  private hall = new THREE.Group();
  /** Columnas, banco y escalera: durante el viaje pasarían entre la cámara y el tren. */
  private props = new THREE.Group();
  private lamps: THREE.InstancedMesh;
  private run = 0;
  private speed = 0;
  private inside = 0;
  private shake = 0;
  private sign: THREE.CanvasTexture;
  private canvas = document.createElement("canvas");
  private tiles: THREE.MeshLambertMaterial;
  private stripe: THREE.MeshLambertMaterial;
  private dressed = -1;
  private sent = false;
  private cast: Rider[];

  constructor(host: ArcadeHost) {
    super(host, "#2a2c34", [22, 60]);
    this.frame = { v: 40, h: 50 };
    this.line = new MetroLine(STATIONS[host.subject ?? 0]?.id ?? "forest");
    const { builder: b } = host;
    this.canvas.width = 1024; this.canvas.height = 160;
    this.sign = this.keep(new THREE.CanvasTexture(this.canvas)); this.sign.colorSpace = THREE.SRGBColorSpace;
    this.tiles = this.keep(new THREE.MeshLambertMaterial()); this.stripe = this.keep(new THREE.MeshLambertMaterial());
    const plane = this.keep(new THREE.PlaneGeometry(1, 1));
    const panel = (parent: THREE.Object3D, mat: THREE.Material, x: number, y: number, z: number, w: number, h: number) => { const m = new THREE.Mesh(plane, mat); m.position.set(x, y, z); m.scale.set(w, h, 1); parent.add(m); return m; };

    // --- estación: andén, muro del fondo, bancos y escalera
    panel(this.hall, this.tiles, 0, 2.1, -3.7, 40, 4.6);
    for (const y of [0.9, 3.4]) panel(this.hall, this.stripe, 0, y, -3.68, 40, 0.26);
    const board = this.keep(new THREE.MeshBasicMaterial({ map: this.sign, fog: false }));
    for (const x of [-12, 0, 12]) panel(this.hall, board, x, 2.72, -3.64, 5.4, 0.84);
    panel(this.hall, board, -4.7, 3.32, 1.05, 3.2, 0.5);
    this.bake((g) => {
      b.box(g, 0, -0.15, 3.1, 40, 0.3, 6.6, "#cfc8ba"); b.box(g, 0, 0.015, 0.22, 40, 0.03, 0.5, "#f0c419", false); for (let i = 0; i < 66; i++) b.cylinder(g, -19.6 + i * 0.6, 0.04, 0.22, 0.09, 0.04, "#d9a91a", false);
      b.box(g, 0, -0.95, -1.8, 40, 0.2, 4, "#4a4640"); for (const z of [-1.1, -2.4]) b.box(g, 0, -0.76, z, 40, 0.14, 0.12, "#9aa2a8"); for (let i = 0; i < 26; i++) b.box(g, -20 + i * 1.6, -0.82, -1.75, 0.34, 0.1, 2.3, "#6b5442", false);
      for (let i = 0; i < 24; i++) b.box(g, -19 + i * 1.65, 0.006, 3.6, 0.03, 0.012, 5.6, "#bdb5a5", false);
      // Carteles del muro, con lo que conviene saber.
      const poster = (x: number, back: string, draw: (px: number) => void) => { b.soft(g, x, 1.95, -3.66, 1.5, 1.7, 0.06, "#6a5a4a", 0.03); b.box(g, x, 1.95, -3.62, 1.34, 1.54, 0.02, back, false); draw(x); };
      for (const k of [-1, 1]) {
        poster(k * 5.2, "#fff1d2", (x) => { b.cylinder(g, x, 1.9, -3.58, 0.2, 0.8, "#d0342f"); b.cylinder(g, x, 2.38, -3.58, 0.08, 0.16, "#2b2d33"); b.box(g, x + 0.16, 2.44, -3.58, 0.28, 0.06, 0.05, "#2b2d33", false); b.box(g, x, 1.32, -3.6, 0.9, 0.08, 0.02, "#c9473a", false); });
        poster(k * 7.4, "#cfe6ea", (x) => { b.taper(g, x - 0.25, 1.9, -3.58, 0.03, 0.34, 0.8, "#5f8a45").scale.z = 0.2; b.taper(g, x + 0.28, 1.78, -3.58, 0.02, 0.26, 0.6, "#7fa857").scale.z = 0.2; b.sphere(g, x + 0.36, 2.42, -3.58, 0.13, "#ffd66b", 1).scale.z = 0.2; b.box(g, x, 1.36, -3.6, 1.2, 0.12, 0.02, "#94ab63", false); });
        poster(k * 15.5, "#f7d9c4", (x) => { b.sphere(g, x, 1.78, -3.58, 0.3, "#ee7b3a", 1).scale.set(1, 1.3, 0.2); b.sphere(g, x, 1.68, -3.54, 0.17, "#ffd24a", 1).scale.set(1, 1.2, 0.2); b.box(g, x, 1.95, -3.52, 1.2, 0.09, 0.02, "#d0342f", false).rotation.z = 0.8; });
      }
    }, this.hall);
    this.bake((g) => {
      for (const x of [-9, 9.6]) { b.cylinder(g, x, 1.9, 1.7, 0.24, 3.8, "#e9e2d2"); b.cylinder(g, x, 0.3, 1.7, 0.27, 0.6, "#8a857c"); }
      // Banco, papelera, extintor en su caja y plano de la línea.
      b.soft(g, -4.2, 0.5, 2.6, 2.4, 0.1, 0.6, "#b9814b", 0.04); for (const s of [-1, 1]) b.box(g, -4.2 + s * 0.9, 0.24, 2.6, 0.08, 0.48, 0.5, "#4a4640"); b.taper(g, -6.3, 0.42, 2.4, 0.22, 0.27, 0.84, "#4f8f7a"); b.cylinder(g, -6.3, 0.88, 2.4, 0.29, 0.08, "#3a6b5c");
      b.soft(g, -8.2, 1.2, 1.7, 0.5, 0.9, 0.24, "#c9382c", 0.05); b.soft(g, -8.2, 1.2, 1.84, 0.4, 0.78, 0.03, "#ffe9dc", 0.02); b.cylinder(g, -8.2, 1.12, 1.88, 0.09, 0.44, "#d0342f"); b.cylinder(g, -8.2, 1.38, 1.88, 0.04, 0.1, "#2b2d33");
      // Escalera a la calle, a la derecha, con su pasamanos y la luz del día arriba.
      for (let i = 0; i < 12; i++) { b.box(g, 4.7 + i * 0.32, 0.09 + i * 0.09, 2.4, 0.34, 0.18 + i * 0.18, 1.7, i % 2 ? "#d8d0c0" : "#c9c0ae"); b.box(g, 4.55 + i * 0.32, 0.19 + i * 0.18, 2.4, 0.04, 0.02, 1.7, "#f0c419", false); }
      for (const z of [1.5, 3.3]) { b.cylinder(g, 6.5, 1.85, z, 0.035, 4.1, "#d9a91a").rotation.z = -Math.PI / 2 + 0.512; for (const x of [4.8, 6.4, 8]) b.cylinder(g, x, (x - 4.6) * 0.28 + 0.45, z, 0.03, 0.9, "#8a857c"); }
    }, this.props);
    this.bake((g) => {
      b.box(g, 0, 4.5, 1.4, 40, 0.2, 10, "#e6dfd0"); for (let i = 0; i < 9; i++) b.soft(g, -16 + i * 4, 4.36, 0.9, 1.9, 0.08, 0.3, "#fff8dc", 0.03);
    }, this.hall);
    this.hall.add(this.props);
    this.scene.add(this.hall);

    // --- luces del túnel: corren cuando corre el tren
    this.lamps = new THREE.InstancedMesh(this.keep(new THREE.BoxGeometry(0.9, 0.16, 0.05)), this.keep(new THREE.MeshBasicMaterial({ color: "#ffe2a0", fog: false })), 22);
    this.lamps.frustumCulled = false; this.keep(this.lamps); this.scene.add(this.lamps);
    const dark = panel(this.scene, this.keep(new THREE.MeshLambertMaterial({ color: "#3b3a42" })), 0, 1.6, -3.76, 90, 7); dark.renderOrder = -1;

    // --- tren: el vagón del medio se abre como una casa de muñecas
    const { long, near, far, floor, high } = CAR;
    const [CREAM, RED, STEEL, DARK] = ["#f6eedb", "#c9473a", "#b4bcc1", "#33363d"];
    const windowsAt = [-3.7, -2.3, 2.3, 3.7];
    const side = (g: THREE.Object3D, z: number, x0: number, door: boolean) => {
      for (const s of [-1, 1]) { b.box(g, x0 + s * 2.82, floor + 0.42, z, 3.7, 0.84, 0.08, RED); b.box(g, x0 + s * 2.82, floor + 0.9, z, 3.7, 0.12, 0.1, CREAM); b.box(g, x0 + s * 2.82, high - 0.16, z, 3.7, 0.5, 0.08, CREAM); }
      for (const wx of windowsAt) { b.box(g, x0 + wx + 0.7, floor + 1.45, z, 0.16, 1.1, 0.09, CREAM); b.box(g, x0 + wx - 0.7, floor + 1.45, z, 0.16, 1.1, 0.09, CREAM); }
      b.box(g, x0, high - 0.1, z, 1.96, 0.36, 0.08, CREAM); if (!door) { b.box(g, x0, floor + 0.5, z, 1.96, 1, 0.08, RED); b.box(g, x0, floor + 0.98, z, 1.96, 0.1, 0.1, CREAM); }
    };
    const frameOf = (g: THREE.Object3D, x0: number) => {
      b.soft(g, x0, floor - 0.12, (near + far) / 2, long - 0.1, 0.2, near - far, "#8a8f96", 0.05); b.soft(g, x0, high + 0.08, (near + far) / 2, long, 0.18, near - far + 0.06, "#e4dcc8", 0.08); b.box(g, x0, -0.38, (near + far) / 2, long - 1.4, 0.4, 1.7, DARK);
      for (const wx of [-3.2, -2.2, 2.2, 3.2]) for (const z of [-1.1, -2.4]) b.cylinder(g, x0 + wx, -0.42, z, 0.28, 0.12, STEEL).rotation.x = Math.PI / 2;
    };
    this.bake((g) => {
      for (const x0 of [-long, 0, long]) { frameOf(g, x0); side(g, far, x0, false); }
      for (const s of [-1, 1]) b.box(g, s * (long / 2), floor + 1.1, (near + far) / 2, 0.1, 2.3, 2, "#d9cfb8");
      // Interior: suelo, asientos, barras, asideros, plano y extintor bajo el asiento.
      b.box(g, 0, floor + 0.005, (near + far) / 2, long - 0.3, 0.03, 2.2, "#c9b48c", false);
      for (const x of SEATS) { b.soft(g, x, floor + 0.44, far + 0.42, 0.92, 0.14, 0.66, x % 1 && Math.abs(x) > 2.5 ? "#3f8f8a" : "#e0a23a", 0.06); b.soft(g, x, floor + 0.86, far + 0.13, 0.9, 0.66, 0.12, x % 1 && Math.abs(x) > 2.5 ? "#4fa19b" : "#eab552", 0.06); }
      for (const s of [-1, 1]) { b.box(g, s * 2.55, floor + 0.2, far + 0.4, 2.8, 0.36, 0.5, "#8a8f96"); b.cylinder(g, s * 0.88, floor + 1.2, -1.55, 0.03, 2.4, "#f0c419"); b.cylinder(g, s * 2.7, floor + 2.02, -1.45, 0.02, 3.2, STEEL).rotation.z = Math.PI / 2; for (let i = 0; i < 4; i++) { b.box(g, s * (1.6 + i * 0.72), floor + 1.88, -1.45, 0.03, 0.26, 0.03, DARK, false); b.hoop(g, s * (1.6 + i * 0.72), floor + 1.7, -1.45, 0.075, 0.016, CREAM); } }
      b.cylinder(g, -0.72, floor + 0.36, far + 0.22, 0.1, 0.5, "#d0342f"); b.cylinder(g, -0.72, floor + 0.65, far + 0.22, 0.04, 0.1, DARK);
      // La línea, con sus seis colores.
      b.soft(g, 0, floor + 2.02, far + 0.08, 1.8, 0.28, 0.03, "#fffaf0", 0.03); b.box(g, 0, floor + 2.02, far + 0.1, 1.5, 0.03, 0.01, DARK, false); STATIONS.forEach((s, i) => { b.cylinder(g, -0.75 + i * 0.3, floor + 2.02, far + 0.11, 0.045, 0.02, s.color, false).rotation.x = Math.PI / 2; });
      for (const s of [-1, 1]) b.soft(g, s * 2.2, high - 0.04, -1.7, 2.6, 0.05, 0.3, "#fffbe6", 0.02);
    }, this.train);
    this.shell = this.bake((g) => { for (const x0 of [-long, 0, long]) side(g, near, x0, x0 === 0); }, this.train);
    for (const s of [-1, 1]) {
      const door = this.bake((g) => { b.soft(g, 0, floor + 1.06, 0, 0.94, 2.1, 0.06, "#d9574a", 0.03); b.box(g, 0, floor + 1.45, 0.035, 0.56, 0.96, 0.01, "#a9d0dc", false); b.box(g, -s * 0.44, floor + 1.06, 0.036, 0.04, 2, 0.012, DARK, false); }, this.train);
      door.position.set(s * 0.48, 0, near); door.userData.side = s; this.doors.push(door as unknown as THREE.Mesh);
    }
    this.scene.add(this.train);
    this.train.position.x = -46;

    // --- quien viaja
    this.hero = this.keep(createHero(host.mobile, host.heroId)); this.hero.marker.visible = false; this.hero.gear(false); this.scene.add(this.hero.root);
    this.cast = [...RIDERS].sort(() => Math.random() - 0.5);
    for (const seat of [0, 2, 4]) this.join(seat, true);
    this.dress(this.line.at);
    this.camera.position.set(0.6, 2.5, 8.4);
    this.hint = "Elige dónde bajar. El tren llega enseguida.";
    this.tell("Altavoz", `Estación ${this.here.name}. El tren llega en unos segundos. Espere detrás de la línea amarilla.`);
    host.bell();
  }

  private get here() { return STATIONS[this.line.at]; }
  /** Sube alguien: ya sentado, o andando desde el andén. */
  private join(seat: number, seated = false) {
    const rider = this.cast.shift();
    if (!rider) return;
    const rig = this.keep(createRabbit(this.host.mobile, { look: rider.look }));
    const [x, z] = [SEATS[seat], CAR.far + 0.52];
    const body: Body = { rider, rig, x: seated ? x : pick([-5, -3, 3]), z: seated ? z : 2.6, face: 0, seat, path: seated ? [] : [[0, 1], [0, -1.4], [x, -1.7], [x, z]], going: false, gone: false, chat: 0 };
    (seated ? this.train : this.scene).add(rig.root);
    this.riders.push(body);
  }
  /** Estación nueva: letrero, azulejos y franja. */
  private dress(i: number) {
    if (this.dressed === i) return;
    this.dressed = i;
    const s = STATIONS[i], c = this.canvas.getContext("2d")!;
    c.fillStyle = "#fffaf0"; c.fillRect(0, 0, 1024, 160); c.fillStyle = s.color; c.fillRect(0, 0, 1024, 26); c.fillRect(0, 134, 1024, 26);
    c.beginPath(); c.arc(92, 80, 34, 0, Math.PI * 2); c.fill(); c.fillStyle = "#fffaf0"; c.font = "900 46px system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("M", 92, 83);
    c.fillStyle = "#2b2a30"; c.font = "800 78px system-ui, sans-serif"; c.fillText(s.name, 540, 84);
    this.sign.needsUpdate = true;
    this.tiles.color.set(s.wall); this.stripe.color.set(s.color);
  }

  // ------------------------------------------------------------- mandos
  tap() {
    const { line } = this;
    if (this.sent) return;
    if (line.phase === "doors" && !this.me.path.length) this.climbIn();
    else if (line.phase === "stop") this.getOff();
    else if (line.phase === "ride") this.sit(!this.me.seat);
  }
  choose(id: string) {
    if (id === "talk") this.talk();
    else if (id === "sit") this.sit(!this.me.seat);
    else { this.line.aim(id); this.host.sfx("click", 0.5); }
  }
  private climbIn() {
    if (!this.line.board()) return;
    // Las puertas esperan a que se pase.
    this.line.left += 1.8;
    this.me.path = [[0, 0.9], [0, -1.5]];
    this.host.sfx("pickup", 0.4);
    this.tell("Altavoz", `Próxima estación: ${STATIONS[this.line.next].name}. Sujétese o tome asiento.`);
  }
  private sit(on: boolean) {
    if (!this.line.aboard || this.me.path.length) return;
    const taken = new Set(this.riders.filter((r) => !r.going).map((r) => r.seat));
    const seat = SEATS.map((x, i) => ({ x, i })).filter(({ i }) => !taken.has(i)).sort((a, b) => Math.abs(a.x - this.me.x) - Math.abs(b.x - this.me.x))[0];
    if (on && !seat) { this.note("No queda asiento libre", false); return; }
    this.me.seat = on;
    this.me.path = on ? [[seat.x, -1.6], [seat.x, CAR.far + 0.5]] : [[this.me.x, -1.6], [clamp(this.me.x, -1.4, 1.4), -1.5]];
    this.host.sfx("click", 0.4);
  }
  private talk() {
    const near = this.riders.filter((r) => !r.going && !r.path.length).sort((a, b) => a.chat - b.chat || Math.abs(a.x - this.me.x) - Math.abs(b.x - this.me.x))[0];
    if (!near) return;
    this.tell(near.rider.name, near.rider.lines[near.chat % near.rider.lines.length]);
    near.chat++;
    this.me.face = Math.atan2(near.x - this.me.x, near.z - this.me.z);
  }
  private getOff() {
    if (!this.line.leave()) return;
    this.me.seat = false;
    this.me.path = [[0, -1.5], [0, 1.4], [4.3, 2.4], [8.1, 2.4]];
    this.tell("Altavoz", `${this.here.name}. ${this.here.hello}`);
    this.host.sfx("rescue", 0.4);
  }

  protected action() {
    const { line } = this;
    if (line.phase === "doors") return "Subir al tren";
    if (line.phase === "stop") return `Bajar en ${this.here.name}`;
    if (line.phase === "ride") return this.me.seat ? "Ponerse de pie" : "Sentarse";
    return null;
  }
  hud() {
    const { line } = this;
    const busy = line.phase === "out";
    return { ...super.hud(), action: busy ? null : this.action(), leave: line.aboard || busy ? null : "Volver a la calle", extras: line.aboard ? [{ id: "talk", label: "Hablar" }] : null,
      choices: busy ? null : [{ label: "Bajar en", items: [...STATIONS.map((s, i) => ({ id: s.id, label: s.name, on: line.goal === i, off: !line.aboard && i === line.at })), { id: "round", label: "Vuelta entera", on: line.goal === null }] }] };
  }
  protected stats() {
    const { line } = this;
    const time = `${Math.max(0, Math.ceil(line.left))} s`;
    if (!line.aboard) return [{ label: "Estación", value: this.here.name }, line.phase === "wait" || line.phase === "arrive" ? { label: "Tren", value: time } : { label: "Puertas", value: time }];
    return [line.phase === "stop" ? { label: "Parada", value: this.here.name } : { label: "Próxima", value: STATIONS[line.next].name }, { label: line.phase === "stop" ? "Sale en" : "Llega en", value: time }];
  }

  // ------------------------------------------------------------- escena
  protected play(dt: number) {
    const { line, host, me } = this;
    const event = line.tick(dt);
    if (event === "arrive") { host.nature("gust", 0.7); this.tell("Altavoz", "El tren entra en la estación. Deje salir antes de entrar."); }
    else if (event === "doors") { host.bell(); host.sfx("thud", 0.4); this.hint = "¡Puertas abiertas!"; }
    else if (event === "gone") { host.nature("gust", 0.6); this.hint = "Se fue. Viene otro enseguida."; }
    else if (event === "stop") {
      host.bell(); host.sfx("thud", 0.4);
      this.tell("Altavoz", line.arrived ? `${this.here.name}: aquí se baja usted.` : `Estación ${this.here.name}. ${this.here.hello}`);
      this.exchange();
    } else if (event === "depart") { host.nature("gust", 0.5); this.tell("Altavoz", `Próxima estación: ${STATIONS[line.next].name}.`); }
    if (line.arrived && line.left < METRO.stop - 1.6 && !me.path.length) { if (me.seat) this.sit(false); else this.getOff(); }
    if (this.time > 9 && line.phase !== "doors") this.hint = null;

    // Puertas y vagón.
    const wants = line.phase === "doors" || line.phase === "stop" && line.left > 0.7 || line.phase === "out" || line.phase === "ride" && me.path.length > 1 && me.z > -0.9 ? 1 : 0;
    this.open += clamp(wants - this.open, -dt * 1.8, dt * 1.8);
    for (const d of this.doors) d.position.x = d.userData.side * (0.48 + this.open * 0.92);
    const aboard = line.aboard && me.z < -0.7;
    this.inside += clamp((aboard ? 1 : 0) - this.inside, -dt * 1.5, dt * 1.5);
    this.shell.visible = this.inside < 0.35; for (const d of this.doors) d.visible = this.shell.visible;

    this.move(dt);
    this.walk(dt);
    // Cámara: del andén al interior, con el traqueteo justo.
    const k = this.inside * this.inside * (3 - 2 * this.inside);
    this.shake += (this.speed / 14 - this.shake) * Math.min(1, dt * 3);
    const jolt = Math.sin(this.time * 17) * 0.006 * this.shake + Math.sin(this.time * 2.3) * 0.012 * this.shake;
    const wide = clamp(1.35 / this.camera.aspect, 0.8, 1.5);
    const follow = line.phase === "out" ? clamp(me.x, 0, 5) : clamp(me.x, -1.6, 2.4) * 0.45;
    this.camera.position.set(follow * (1 - k * 0.4), 2.5 - k * 0.55 + jolt, (8.2 - k * 3.1) * (0.72 + wide * 0.28));
    this.camera.lookAt(follow * (1 - k * 0.4), 1.35 - k * 0.12 + jolt * 0.6, -1.2);
    this.train.rotation.z = Math.sin(this.time * 2.3) * 0.0035 * this.shake;
    if (line.phase === "out" && !this.sent && me.x > 7.6) { this.sent = true; host.travel?.(this.here.id); }
  }

  /** El tren entra y sale; dentro, es la estación la que se mueve. */
  private move(dt: number) {
    const { line } = this;
    const total = 128;
    if (line.aboard) {
      this.train.position.x = 0;
      if (line.phase === "ride") {
        const t = clamp(1 - line.left / METRO.ride, 0, 1);
        const ease = t * t * t * (t * (t * 6 - 15) + 10);
        const at = ease * total;
        this.speed = (30 * t * t * (t - 1) ** 2) * total / METRO.ride;
        this.run += this.speed * dt;
        // A mitad de camino, fuera de la vista, la estación ya es la siguiente.
        if (t > 0.5) this.dress(line.next);
        this.hall.position.x = t <= 0.5 ? -at : total - at;
      } else { this.speed = 0; this.hall.position.x = 0; }
    } else {
      this.hall.position.x = 0; this.speed = 0;
      const { x } = this.train.position;
      if (line.phase === "arrive") { const k = clamp(line.left / METRO.arrive, 0, 1); this.train.position.x = -46 * k * k; }
      else if (line.phase === "wait") { this.train.position.x = x > -45 && this.time > 3 && x < 46 && line.left < METRO.wait - 0.01 && x >= 0 ? x + dt * (3 + x * 1.6) : -46; }
      else this.train.position.x = 0;
    }
    this.hall.visible = Math.abs(this.hall.position.x) < 44;
    this.props.visible = Math.abs(this.hall.position.x) < 0.4;
    const m = new THREE.Matrix4();
    for (let i = 0; i < 22; i++) { const x = ((i * 4 - this.run) % 88 + 88) % 88 - 44; m.makeScale(1 + this.speed * 0.09, 1, 1).setPosition(x, 2.5, this.hall.visible && Math.abs(x - this.hall.position.x) < 20.5 ? -9 : -3.7); this.lamps.setMatrixAt(i, m); }
    this.lamps.instanceMatrix.needsUpdate = true;
  }
  /** En cada parada baja alguien y sube alguien. */
  private exchange() {
    const out = this.riders.filter((r) => !r.going);
    if (out.length > 2) { const r = pick(out); r.going = true; r.path = [[r.x, -1.7], [0, -1.4], [0, 1], [pick([-7, -5]), 2.6]]; this.cast.push(r.rider); }
    const mine = SEATS.reduce((best, x, i) => (Math.abs(x - this.me.x) < Math.abs(SEATS[best] - this.me.x) ? i : best), 0);
    const free = SEATS.map((_, i) => i).filter((i) => !this.riders.some((r) => !r.going && r.seat === i) && !(this.me.seat && i === mine));
    if (free.length > 1) this.join(pick(free));
  }

  private walk(dt: number) {
    const { me } = this;
    const go = (o: { x: number; z: number; face: number; path: Array<[number, number]> }, pace: number) => {
      const to = o.path[0];
      if (!to) return false;
      const [dx, dz] = [to[0] - o.x, to[1] - o.z], d = Math.hypot(dx, dz), step = pace * dt;
      if (d <= step) { o.x = to[0]; o.z = to[1]; o.path.shift(); } else { o.x += dx / d * step; o.z += dz / d * step; o.face = Math.atan2(dx, dz); }
      return true;
    };
    const turn = (root: THREE.Object3D, to: number) => { const d = Math.atan2(Math.sin(to - root.rotation.y), Math.cos(to - root.rotation.y)); root.rotation.y += d * Math.min(1, dt * 10); };
    const seated = me.seat && !me.path.length;
    const moving = go(me, 2.4);
    if (!moving) { if (seated) me.face = 0; else if (!this.line.aboard) me.face = Math.PI * 0.9; else if (this.time % 9 < 0.05) me.face = 0.3; }
    // Los escalones, al bajar y al subir.
    const stairs = me.z > 1.2 && me.x > 4.55 ? (me.x - 4.55) * 0.5625 : 0;
    const floor = me.z < -0.4 ? CAR.floor + 0.02 : 0;
    this.hero.root.position.set(me.x, seated ? CAR.floor + 0.3 : Math.max(stairs, floor), me.z);
    turn(this.hero.root, me.face);
    this.hero.animate({ speed: moving ? 0.6 : 0, spraying: false, heat: false, cheer: false, blocked: false, dancing: false, sit: seated }, this.time, dt);
    for (const r of this.riders) {
      const walking = go(r, 1.9);
      const sits = !walking && !r.going;
      if (sits) r.face = 0;
      r.rig.root.position.set(r.x, sits ? CAR.floor + 0.3 : r.z < -0.4 ? CAR.floor : 0, r.z);
      turn(r.rig.root, r.face);
      animateRabbit(r.rig, "walk", false, walking ? 1.9 : 0, this.time + r.x, dt, sits ? "sit" : undefined);
      // Quien bajó se queda en su estación.
      if (r.going && !r.path.length && this.line.phase === "ride") r.gone = true;
      if (r.gone) r.rig.root.visible = false;
      if (sits && r.rig.root.parent !== this.train) this.train.add(r.rig.root);
      if (r.going && r.rig.root.parent !== this.scene) this.scene.add(r.rig.root);
    }
    this.riders = this.riders.filter((r) => !r.gone);
    if (!this.line.aboard && this.line.phase !== "out") for (const r of this.riders) r.rig.root.visible = true;
  }
}
