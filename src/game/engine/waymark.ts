import { System } from "./system";
import type { Waypoint } from "./types";

/** El sitio marcado en el mapa y el camino hasta él. */
export class Waymark extends System {
  spot: Waypoint | null = null;
  /** Última vez que se buscó el camino. */
  at = 0;
  /** Señal del mapa: una flecha lleva hasta ella por donde se puede pasar. */
  set(spot: { name: string; x: number; z: number } | null) {
    this.spot = spot && { ...spot, path: [] };
    this.trace();
    this.g.report.emitHud();
  }
  trace() {
    const { g, spot: way } = this;
    if (!way) return;
    this.at = g.simTime;
    way.path = g.nav?.path(g.player, way) ?? [{ x: way.x, z: way.z }];
  }
}
