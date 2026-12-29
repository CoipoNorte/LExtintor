import * as THREE from "three";
import { audio } from "../audio/audio";
import { Flight } from "../render/flight";
import { vehicleGeometry } from "../sites/vehicles";
import { getScenario } from "../world/scenarios";
import { clamp, rand } from "./constants";
import { System } from "./system";

/** Segundos de cada escena. El bus entra por el oriente y se va hacia el poniente, con las puertas hacia la parada. */
export const BUS = { from: 17, to: -19, lane: 2.55, door: -2.72, wait: 1.15, stop: 1.7, hop: 2.15, in: 2.75, go: 3.15, span: 5 } as const;
const PAINT = { blue: "#2f6fae", coast: "#e0a23a" };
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
  coming = false;
  private scene: { way: "leave" | "arrive"; x: number; z: number; bus: THREE.Group; body: THREE.Mesh; paint: THREE.Material; hidden: THREE.Object3D[]; done: () => void } | null = null;
  get riding() { return !!this.scene; }

  leave(done: () => void) { this.start("leave", done); }
  arrive() { this.coming = false; this.start("arrive", () => undefined); }

  private start(way: "leave" | "arrive", done: () => void) {
    const { g } = this, stop = g.scenarioId && getScenario(g.scenarioId)?.exitTent;
    this.clear();
    if (!stop) { done(); return; }
    const { x, z } = stop, bus = new THREE.Group(), paint = new THREE.MeshLambertMaterial({ vertexColors: true });
    const body = new THREE.Mesh(vehicleGeometry(g.builder, "micro", g.scenarioId === "reserva" ? PAINT.blue : PAINT.coast), paint);
    body.castShadow = !g.mobile;
    bus.add(body);
    // El morro mira al poniente: así las puertas quedan hacia la parada.
    bus.rotation.y = Math.PI;
    bus.position.set(x + BUS.from, 0, z + BUS.lane);
    g.levelGroup.add(bus);
    // Quien estorbe el carril se aparta mientras dura la escena.
    const hidden = g.npcs.filter((n) => Math.abs(n.z - z - BUS.lane) < 1.5 && n.x > x + BUS.to && n.x < x + BUS.from).map((n) => n.rig.root as THREE.Object3D);
    for (const o of hidden) o.visible = false;
    this.scene = { way, x, z, bus, body, paint, hidden, done };
    g.controls.resetInput();
    Object.assign(g.player, { x: x + BUS.door, z: z + BUS.wait, facing: 0, vx: 0, vz: 0 });
    g.flight = new Flight("bus", [], [
      { at: 0, eye: [x - 9.4, 4.4, z - 1.4], look: [x + 2.4, 1.1, z + 1.8] },
      { at: 0.45, eye: [x - 7.6, 3.3, z - 1.9], look: [x - 1.4, 1, z + 1.7] },
      { at: 1, eye: [x - 6.4, 3.6, z - 3.4], look: [x - 3.4, 1, z + 1.6] },
    ]);
    this.pose(0, 0);
    audio.sfx("honk", 0.25);
    g.report.emitHud();
  }
  /** Avanza la escena entre dos instantes de la cámara. */
  tick(from: number, to: number) {
    const { scene, g } = this;
    if (!scene) return;
    const past = (at: number) => from < at && to >= at;
    if (past(BUS.stop)) { audio.sfx("extinguisher", 0.12); this.dust(6); }
    if (past(BUS.hop)) audio.sfx("click", 0.5);
    if (past(BUS.in)) audio.sfx("thud", 0.3);
    if (past(BUS.go)) this.dust(10);
    // El humo del escape también cuenta la historia.
    if (to > BUS.go && Math.floor(to * 8) !== Math.floor(from * 8)) g.puffs.spawn(scene.bus.position.x + 3.3, 0.4, scene.bus.position.z + 0.4, 0.5, 0.4, rand(-0.2, 0.2), 1, 0x8a857e, 0.16, 0.5, 0.45);
    this.pose(to, to - from);
  }
  private pose(t: number, dt: number) {
    const { scene, g } = this;
    if (!scene) return;
    const { bus, body, x, z, way } = scene, off = busAt(t), near = Math.min(BUS.from - off, off - BUS.to) / 2;
    bus.position.x = x + off;
    bus.scale.setScalar(clamp(near, 0.01, 1));
    body.position.y = Math.abs(Math.sin(t * 17)) * (off ? 0.02 : 0.006);
    // Cabecea al frenar y se echa atrás al partir.
    body.rotation.z = t < BUS.stop ? -0.02 * soft(t / BUS.stop) : t < BUS.stop + 0.4 ? -0.02 * (1 - (t - BUS.stop) / 0.4) : t > BUS.go ? 0.02 * (1 - clamp((t - BUS.go) / 1.4, 0, 1)) : 0;
    const { root } = g.rig, hop = soft(clamp((t - BUS.hop) / (BUS.in - BUS.hop), 0, 1)), k = way === "leave" ? hop : 1 - hop;
    // `k`: 0 en la vereda, 1 dentro del bus.
    root.visible = k < 0.96;
    root.position.set(x + BUS.door, k * 0.42 + Math.sin(k * Math.PI) * 0.28, z + BUS.wait + k * (BUS.lane - BUS.wait));
    root.rotation.y = way === "leave" ? 0 : Math.PI;
    g.rig.animate({ speed: k > 0 && k < 1 ? 2 : 0, spraying: false, heat: false, cheer: way === "arrive" && t > BUS.go, blocked: false, dancing: false, sit: false }, g.simTime + t, dt);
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
