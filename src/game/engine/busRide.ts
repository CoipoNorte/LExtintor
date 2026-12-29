import * as THREE from "three";
import { audio } from "../audio/audio";
import { Flight } from "../render/flight";
import { vehicleGeometry } from "../sites/vehicles";
import { BUS_LINES, busStops, type BusLine } from "../sites/wayfinding";
import { clamp, rand } from "./constants";
import { System } from "./system";

/** Segundos de cada escena. El bus entra por el oriente y se va hacia el poniente, con las puertas hacia la parada. */
export const BUS = { from: 17, to: -19, lane: 2.55, door: -2.72, wait: 1.15, stop: 1.7, hop: 2.15, in: 2.75, go: 3.15, span: 5 } as const;
const soft = (k: number) => k * k * (3 - 2 * k);
/** Dónde va el bus en cada instante: llega frenando, espera y arranca de a poco. */
export function busAt(t: number): number {
  if (t < BUS.stop) { const k = 1 - clamp(t / BUS.stop, 0, 1); return BUS.from * k * k; }
  if (t < BUS.go) return 0;
  const k = clamp((t - BUS.go) / (BUS.span - BUS.go), 0, 1);
  return BUS.to * k * k;
}

/** Tomar el bus se ve: llega, se sube y se va. Y al otro lado llega, se baja y sigue. */
export class BusRide extends System {
  /** Se viene en bus: al montar la zona, la escena de bajada. */
  coming: BusLine | null = null;
  private scene: { way: "leave" | "arrive"; x: number; z: number; bus: THREE.Group; body: THREE.Mesh; paint: THREE.Material; hidden: THREE.Object3D[]; /** 0 en la vereda, 1 dentro del bus. */ inside: number; done: () => void } | null = null;
  get riding() { return !!this.scene; }

  leave(line: BusLine, done: () => void) { this.start("leave", line, done); }
  arrive() { const line = this.coming ?? "roja"; this.coming = null; this.start("arrive", line, () => undefined); }

  private start(way: "leave" | "arrive", line: BusLine, done: () => void) {
    const { g } = this, stops = busStops(g.scenarioId), stop = stops.find((s) => s.line === line) ?? stops[0];
    this.clear();
    g.triumph.now = null;
    if (!stop) { done(); return; }
    const { x, z } = stop, bus = new THREE.Group(), paint = new THREE.MeshLambertMaterial({ vertexColors: true });
    const body = new THREE.Mesh(vehicleGeometry(g.builder, "micro", BUS_LINES[line].color), paint);
    body.castShadow = !g.mobile;
    bus.add(body);
    // El morro mira al poniente: así las puertas quedan hacia la parada.
    bus.rotation.y = Math.PI;
    bus.position.set(x + BUS.from, 0, z + BUS.lane);
    g.levelGroup.add(bus);
    // Quien estorbe el carril se aparta mientras dura la escena.
    const hidden = g.npcs.filter((n) => Math.abs(n.z - z - BUS.lane) < 1.5 && n.x > x + BUS.to && n.x < x + BUS.from).map((n) => n.rig.root as THREE.Object3D);
    this.scene = { way, x, z, bus, body, paint, hidden, inside: way === "leave" ? 0 : 1, done };
    g.controls.resetInput();
    Object.assign(g.player, { x: x + BUS.door, z: z + BUS.wait, facing: 0, vx: 0, vz: 0 });
    const seat = { x: x + BUS.door + 1, z: z + BUS.lane - 0.6 }, eye = this.clearEye(x, z, bus);
    const [ex, ez] = [x + eye.dx, z + eye.dz], lead = way === "leave" ? 1.6 : 2.2;
    g.flight = new Flight("bus", [], [
      { at: 0, eye: [ex - 0.6, 4.6, ez - 0.8], look: [seat.x + lead, 1.1, seat.z] },
      { at: 0.45, eye: [ex, 3.8, ez], look: [seat.x, 1, seat.z] },
      { at: 1, eye: [ex - 0.4, 4.2, ez - 0.4], look: [seat.x - 0.8, 1, seat.z] },
    ]);
    this.pose(0);
    audio.sfx("honk", 0.25);
    g.report.emitHud();
  }
  /** La cámara busca el lado sin árboles ni letreros delante: mira de verdad, con rayos a quien viaja y a la puerta. */
  private clearEye(x: number, z: number, bus: THREE.Object3D) {
    const { levelGroup } = this.g, solid = levelGroup.children.filter((o) => o !== bus), ray = new THREE.Raycaster(), from = new THREE.Vector3(), dir = new THREE.Vector3();
    // Los carteles que miran a cámara la necesitan para saber dónde están.
    ray.camera = this.g.camera;
    levelGroup.updateMatrixWorld();
    let best = { dx: -6.6, dz: -3.6, hits: Infinity };
    for (const [dx, dz] of [[-2.6, -5.4], [-6.6, -3.6], [-4.4, -4.6], [0, -5.8], [2.4, -5.6], [-8.6, -1.4], [6.4, -4.2]] as const) {
      let hits = 0;
      for (const [tx, ty, tz] of [[BUS.door, 0.75, BUS.wait], [BUS.door - 0.55, 0.4, BUS.wait], [BUS.door + 0.55, 0.4, BUS.wait], [BUS.door, 1.1, BUS.lane - 1.1]] as const) {
        from.set(x + dx, 3.9, z + dz); dir.set(x + tx, ty, z + tz).sub(from);
        ray.far = dir.length() - 0.35; ray.set(from, dir.normalize());
        if (ray.intersectObjects(solid, true).length) hits++;
      }
      if (hits < best.hits) best = { dx, dz, hits };
      if (!hits) break;
    }
    return best;
  }
  /** Avanza la escena entre dos instantes de la cámara. */
  tick(from: number, to: number) {
    const { scene, g } = this;
    if (!scene) return;
    const past = (at: number) => from < at && to >= at;
    if (past(BUS.stop)) { audio.sfx("sizzle", 0.12); this.dust(6); }
    if (past(BUS.hop)) audio.sfx("click", 0.5);
    if (past(BUS.in)) audio.sfx("thud", 0.3);
    if (past(BUS.go)) this.dust(10);
    // El humo del escape también cuenta la historia.
    if (to > BUS.go && Math.floor(to * 8) !== Math.floor(from * 8)) g.puffs.spawn(scene.bus.position.x + 3.3, 0.4, scene.bus.position.z + 0.4, 0.5, 0.4, rand(-0.2, 0.2), 1, 0x8a857e, 0.16, 0.5, 0.45);
    this.pose(to);
  }
  private pose(t: number) {
    const { scene, g } = this;
    if (!scene) return;
    const { bus, body, x, way } = scene, off = busAt(t), near = Math.min(BUS.from - off, off - BUS.to) / 2;
    bus.position.x = x + off;
    bus.scale.setScalar(clamp(near, 0.01, 1));
    body.position.y = Math.abs(Math.sin(t * 17)) * (off ? 0.02 : 0.006);
    // Cabecea al frenar y se echa atrás al partir.
    body.rotation.z = t < BUS.stop ? -0.02 * soft(t / BUS.stop) : t < BUS.stop + 0.4 ? -0.02 * (1 - (t - BUS.stop) / 0.4) : t > BUS.go ? 0.02 * (1 - clamp((t - BUS.go) / 1.4, 0, 1)) : 0;
    const hop = soft(clamp((t - BUS.hop) / (BUS.in - BUS.hop), 0, 1));
    scene.inside = way === "leave" ? hop : 1 - hop;
    g.player.facing = way === "leave" ? 0 : Math.PI;
    if (way === "arrive" && t > BUS.go) g.cheer = Math.max(g.cheer, 0.2);
  }
  /** Después de colocar a todo el mundo: quien viaja va a la puerta y quien estorba el carril no se dibuja. */
  place() {
    const { scene, g } = this;
    if (!scene) return;
    const { root } = g.rig, k = scene.inside;
    root.visible = k < 0.96;
    root.position.set(scene.x + BUS.door, k * 0.42 + Math.sin(k * Math.PI) * 0.28, scene.z + BUS.wait + k * (BUS.lane - BUS.wait));
    for (const o of scene.hidden) o.visible = false;
  }
  private dust(count: number) {
    const { scene, g } = this;
    if (scene) for (let i = 0; i < count; i++) g.puffs.spawn(scene.bus.position.x + rand(-2.4, 2.4), 0.12, scene.z + BUS.lane + rand(-0.8, 0.8), rand(-0.4, 0.4), 0.3, rand(-0.4, 0.4), 0.7, 0xd8c8a8, 0.12, 0.4, 0.5);
  }
  /** Terminó o se saltó: deja todo en su sitio y sigue el viaje. */
  finish() {
    const done = this.scene?.done;
    if (this.scene) Object.assign(this.g.player, { x: this.scene.x + BUS.door, z: this.scene.z + BUS.wait, facing: Math.PI, vx: 0, vz: 0 });
    this.clear();
    done?.();
  }
  clear() {
    const { scene, g } = this;
    if (!scene) return;
    scene.bus.removeFromParent(); scene.paint.dispose();
    for (const o of scene.hidden) o.visible = true;
    g.rig.root.visible = true;
    this.scene = null;
  }
}
