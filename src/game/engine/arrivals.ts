import { Flight, type FlightKind, type Shot } from "../render/flight";
import { actsSave, storeActs } from "../save/actsSave";
import { VENUES } from "../sites/venueLooks";
import { System } from "./system";

const STATIONS: Readonly<Record<string, FlightKind>> = { bomberos19: "station19", bomberos33: "station33" };
const seen = (id: string) => `visto:${id}`;

/** Presentaciones de las estaciones: de la calle a la puerta, y de la puerta a la sala. */
export class Arrivals extends System {
  private then: (() => void) | null = null;

  /** La primera vez se ve la estación por fuera antes de entrar. Falso si ya se conoce. */
  outside(wing: string, enter: () => void, again = false): boolean {
    const { g } = this, kind = STATIONS[wing], look = VENUES.find((v) => v.id === wing), { vistos } = actsSave();
    if (!kind || !look || g.scenarioId !== "centro" || g.level.wing || g.scenarioWaveActive || g.fires.length || !again && vistos.includes(seen(wing))) return false;
    if (!vistos.includes(seen(wing))) { vistos.push(seen(wing)); storeActs(); }
    // En vertical cabe menos a lo ancho: se mira desde más lejos, para leer el letrero entero.
    const [x, z] = look.at, tall = g.viewH > g.viewW, far = tall ? 1.7 : 1, drop = tall ? 0.9 : 1.6;
    this.fly(kind, [
      { at: 0, eye: [x - 11 * far, 10 * far, z + 15 * far], look: [x - 1, 1 - drop, z] },
      { at: 0.55, eye: [x - 2, 5 * far, z + 3 + 11 * far], look: [x, 2.6 - drop, z + 2] },
      { at: 1, eye: [x, 2.2, z + 3 + 5 * far], look: [x, 2.2 - drop, z + 2] },
    ], enter);
    return true;
  }
  /** Dentro: del pasillo a las butacas, y la pizarra al fondo. */
  hall(seat: { x: number; z: number }, begin: () => void) {
    const { x, z } = seat;
    this.fly("hall", [
      { at: 0, eye: [0, 3.4, 7.4], look: [-5, 0.8, -1] },
      { at: 0.5, eye: [1.6, 3, 6], look: [x - 1, 0.9, z] },
      { at: 1, eye: [x - 0.6, 2.5, z + 5.2], look: [x, 1, z - 3] },
    ], begin);
  }
  private fly(kind: FlightKind, shots: Shot[], then: () => void) {
    const { g } = this;
    g.controls.resetInput();
    Object.assign(g.player, { vx: 0, vz: 0 });
    this.then = then;
    g.flight = new Flight(kind, [], shots);
    g.report.emitHud();
  }
  /** Terminó o se saltó. Mientras baja el telón, la cámara se queda en la puerta. */
  finish(kind: string): boolean {
    if (kind !== "hall" && !Object.values(STATIONS).some((k) => k === kind)) return false;
    if (this.g.veil.busy) return true;
    const { then } = this;
    this.then = null;
    if (then) then(); else this.g.flight = null;
    return true;
  }
}
