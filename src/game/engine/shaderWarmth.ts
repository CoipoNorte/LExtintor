import type * as THREE from "three";
import { System } from "./system";

/** Sombreadores: se preparan con el telón cerrado y se guardan de un mapa a otro. */
export class ShaderWarmth extends System {
  private warmRun = 0;
  /** Compila lo que pide el mapa nuevo con el telón cerrado: hacerlo al dibujar congelaba la pantalla. */
  warmUp(title: string | null) {
    this.warmRun++;
    this.g.games.warming = this.warmNext = true;
    this.g.veil.hold = () => this.g.games.warming;
    this.g.veil.shut(title);
  }
  warmNext = false;
  /** En el lugar del primer dibujo, con la luz y la niebla ya puestas: con otro estado se prepararían programas que nadie pide. */
  warmShot(camera: THREE.Camera) {
    this.warmNext = false;
    const run = this.warmRun, done = () => { if (run === this.warmRun) this.g.games.warming = false; };
    this.g.finish.warm(this.g.scene, camera, this.g.place !== "tent" && this.g.place !== "cabin" && !!(this.g.level.outside || this.g.level.wild)).then(done, done);
    window.setTimeout(done, 3000);
  }
  private kept = new WeakSet<object>();
  /** Los sombreadores ya compilados se guardan de un mapa a otro: sin esto se tiraban al salir y se compilaban otra vez. */
  keepPrograms() {
    for (const program of this.g.renderer.info.programs ?? []) if (!this.kept.has(program)) { this.kept.add(program); program.usedTimes++; }
  }
}
