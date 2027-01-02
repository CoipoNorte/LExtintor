import * as THREE from "three";

/** Vuelos de cámara que presentan un modo con su propio escenario. */
export type FlightKind = "forest" | "tutorial" | "ancient" | "gasolinera" | "cocina" | "servidores" | "fundidora" | "centro" | "laboratorio" | "playa" | "represa" | "reserva" | "basural" | "retreat" | "home" | "bus" | "station19" | "station33" | "hall";
export interface Shot { at: number; eye: [number, number, number]; look: [number, number, number] }

/** Desde lo alto del claro hasta la puerta de la casona. */
const FOREST: Shot[] = [
  { at: 0, eye: [0.5, 27, 21], look: [0, 0, -1] },
  { at: 0.45, eye: [-0.6, 13, 14.5], look: [-2.4, 0.6, -3.2] },
  { at: 1, eye: [-4.4, 2.3, 4.4], look: [-5.8, 1.55, -4.9] },
];
/** De las copas al agua: primero se mira hacia arriba, como pasa de verdad. */
const ANCIENT: Shot[] = [
  { at: 0, eye: [1.5, 1, 7.6], look: [-4.5, 11, -9] },
  { at: 0.5, eye: [-3.4, 2.6, 7.4], look: [1.5, 5, -10] },
  { at: 1, eye: [-1.6, 4.2, 4.6], look: [0, 0.8, -13] },
];
/** Del humedal al pueblo, y por la carretera hasta los surtidores y la plaza. */
const GAS: Shot[] = [
  { at: 0, eye: [-20, 9, 60], look: [-31, 0, 42] },
  { at: 0.36, eye: [16, 12, 52], look: [8, 0.6, 32] },
  { at: 0.7, eye: [12, 7, 14], look: [-2, 1.4, -6] },
  { at: 1, eye: [0.6, 3, 15.4], look: [0, 1.1, 4] },
];
/** De la Caleta al mercado, y de frente a la casona con su sartén. */
const KITCHEN: Shot[] = [
  { at: 0, eye: [24, 9, 56], look: [36, 0, 39] },
  { at: 0.36, eye: [4, 11, 53], look: [-6, 0.6, 35] },
  { at: 0.72, eye: [11, 7, 14], look: [0, 3, -7] },
  { at: 1, eye: [0.6, 3, 15.4], look: [0, 1, 4] },
];
/** Del embalse a la Colonia, y de frente a la nube del tejado. */
const SERVERS: Shot[] = [
  { at: 0, eye: [-24, 9, 57], look: [-37, 0, 39] },
  { at: 0.36, eye: [12, 12, 56], look: [3, 0.6, 36] },
  { at: 0.72, eye: [-12, 7, 15], look: [0, 3.4, -9] },
  { at: 1, eye: [0.6, 3, 16], look: [0, 1, 4.6] },
];
/** Del río al campanario, y de frente a las chimeneas. */
const FOUNDRY: Shot[] = [
  { at: 0, eye: [25, 9, 57], look: [38, 0, 39] },
  { at: 0.36, eye: [-13, 12, 56], look: [-3, 1.6, 37] },
  { at: 0.72, eye: [12, 7, 15], look: [0, 3.6, -9] },
  { at: 1, eye: [0.6, 3, 16], look: [0, 1, 4.6] },
];
/** Del parque del canal, por encima de los toldos, hasta la puerta de la torre. */
const DOWNTOWN: Shot[] = [
  { at: 0, eye: [-26, 10, 34], look: [-22, 0, 16] },
  { at: 0.36, eye: [20, 9, 16], look: [22, 0.6, -4] },
  { at: 0.72, eye: [9, 8, 9], look: [0, 6, -14] },
  { at: 1, eye: [0.6, 3, 11.4], look: [0, 1, 0] },
];
/** De la laguna a la Gran Madriguera, y de frente al conejo del tejado. */
const LAB: Shot[] = [
  { at: 0, eye: [24, 9, 54], look: [36, 0, 36] },
  { at: 0.36, eye: [-13, 11, 55], look: [-3, 0.6, 37] },
  { at: 0.72, eye: [12, 7, 15], look: [0, 3.8, -9] },
  { at: 1, eye: [0.6, 3, 16], look: [0, 1, 4.6] },
];
/** Por la orilla, del faro a los botes, y de vuelta a la plaza. */
const BEACH: Shot[] = [
  { at: 0, eye: [40, 9, 9], look: [50, 3.4, -9] },
  { at: 0.36, eye: [10, 6, 6], look: [4, 0, -14] },
  { at: 0.72, eye: [-22, 8, 6], look: [-34, 0, -8] },
  { at: 1, eye: [0.6, 3.4, 23], look: [0, 1, 10] },
];
/** De la nieve al mar, siguiendo el agua. Las alturas se cuentan desde la vega. */
const DAM: Shot[] = [
  { at: 0, eye: [20, 21, -14], look: [8, 11, -60] },
  { at: 0.34, eye: [15, 13.5, 11], look: [3, 7, -22] },
  { at: 0.7, eye: [8, 13, 40], look: [36, 9, 14] },
  { at: 1, eye: [-13.4, 3.4, 60], look: [-14, 1, 47] },
];
/** Desde abajo: primero lo alto que son, después lo chica que es la gente. */
const DUMP: Shot[] = [
  { at: 0, eye: [6, 2.2, 2], look: [-3, 5.5, -22] },
  { at: 0.36, eye: [-14, 8, 6], look: [-26, 7, -8] },
  { at: 0.7, eye: [16, 7, 18], look: [8, 0, 2] },
  { at: 1, eye: [-4.4, 3.2, 37], look: [-5, 1, 25] },
];
const RESERVE: Shot[] = [
  { at: 0, eye: [-30, 17, -36], look: [-8, 6, 0] },
  { at: 0.36, eye: [-14, 12, 4], look: [18, 1, -14] },
  { at: 0.7, eye: [5, 9, 38], look: [-10, 5, 10] },
  { at: 1, eye: [0.6, 3.4, 63], look: [0, 1, 50] },
];
const SPAN: Record<FlightKind, number> = { forest: 6.4, tutorial: 7, ancient: 8.5, gasolinera: 9.4, cocina: 9.4, servidores: 9.4, fundidora: 9.4, centro: 9.4, laboratorio: 9.4, playa: 9.4, represa: 10.4, reserva: 10.4, basural: 10, retreat: 12, home: 11, bus: 5, station19: 7.5, station33: 6, hall: 5.5 };
const smooth = (k: number) => k * k * (3 - 2 * k);

export class Flight {
  readonly eye = new THREE.PerspectiveCamera(44, 1, 0.1, 260);
  time = 0;
  private shots: Shot[];
  private from = new THREE.CatmullRomCurve3();
  private to = new THREE.CatmullRomCurve3();

  /** `rooms`: centros de las salas del tutorial, de la primera a la última. */
  constructor(readonly kind: FlightKind, rooms: Array<{ x: number; z: number }> = [], shots?: Shot[]) {
    if (shots) this.shots = shots;
    else if (kind === "forest") this.shots = FOREST;
    else if (kind === "ancient") this.shots = ANCIENT;
    else if (kind === "gasolinera") this.shots = GAS;
    else if (kind === "cocina") this.shots = KITCHEN;
    else if (kind === "servidores") this.shots = SERVERS;
    else if (kind === "fundidora") this.shots = FOUNDRY;
    else if (kind === "centro") this.shots = DOWNTOWN;
    else if (kind === "laboratorio") this.shots = LAB;
    else if (kind === "playa") this.shots = BEACH;
    else if (kind === "represa") this.shots = DAM;
    else if (kind === "reserva") this.shots = RESERVE;
    else if (kind === "basural") this.shots = DUMP;
    else {
      // Recorre el laboratorio del final al principio y aterriza junto al profesor.
      const last = rooms[rooms.length - 1];
      const first = rooms[0];
      this.shots = [
        { at: 0, eye: [last.x + 5, 8.5, last.z + 9], look: [last.x - 1, 0, last.z] },
        { at: 0.62, eye: [first.x + 7, 7, first.z + 8.5], look: [first.x + 2.5, 0.2, first.z] },
        { at: 1, eye: [first.x + 0.6, 2.6, first.z + 5.4], look: [first.x, 0.7, first.z - 0.2] },
      ];
    }
    this.from.points = this.shots.map((s) => new THREE.Vector3(...s.eye));
    this.to.points = this.shots.map((s) => new THREE.Vector3(...s.look));
    this.place();
  }

  get done() { return this.time >= SPAN[this.kind]; }

  update(dt: number) {
    this.time += dt;
    this.place();
  }

  private place() {
    const k = smooth(Math.min(1, this.time / SPAN[this.kind]));
    const { shots } = this;
    // Cada tramo ocupa su parte del tiempo, aunque sea más corto.
    let i = 0;
    while (i < shots.length - 2 && k > shots[i + 1].at) i++;
    const u = (i + (k - shots[i].at) / (shots[i + 1].at - shots[i].at)) / (shots.length - 1);
    this.from.getPoint(Math.min(1, u), this.eye.position);
    this.eye.lookAt(this.to.getPoint(Math.min(1, u)));
  }
}
