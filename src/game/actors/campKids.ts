import * as THREE from "three";
import type { Builder } from "../render/builder";
import { KID_RANGE, KID_TARGETS } from "../world/campLands";

interface Kid { name: string; x: number; z: number; facing: number; rig: { root: THREE.Object3D } }
const ARCHERS = ["Pecas", "Botón"];
const EATERS = new Set(["Garbanzo", "Lila"]);
const COOKS = new Set(["Romero", "Laurel", "Pimienta"]);

/** Los peques del campo de tiro: sueltan la flecha con ganas y casi nunca aciertan. */
export class KidRange {
  private readonly lanes: Array<{ bow: THREE.Group; arrow: THREE.Group; wait: number; flight: number; to: THREE.Vector3; hit: boolean; from: THREE.Vector3 }>;
  constructor(b: Builder, private world: THREE.Group, private sound: (hit: boolean, x: number, z: number) => void) {
    this.lanes = KID_TARGETS.map((_, i) => {
      const bow = new THREE.Group();
      const arc = b.hoop(bow, 0, 0, 0, 0.24, 0.018, i ? "#5f8a5a" : "#b4562f", Math.PI); arc.rotation.z = Math.PI / 2; arc.rotation.y = Math.PI / 2;
      b.cylinder(bow, 0, 0, 0, 0.005, 0.47, "#fff6e4");
      const arrow = new THREE.Group();
      b.cylinder(arrow, 0, 0, 0, 0.011, 0.42, "#e6d2a8").rotation.x = Math.PI / 2;
      b.sphere(arrow, 0, 0, 0.23, 0.04, "#d9483b");
      for (const s of [-1, 1]) b.box(arrow, s * 0.025, 0, -0.19, 0.045, 0.008, 0.09, i ? "#f5d25a" : "#5f93b0", false);
      arrow.visible = false;
      world.add(bow, arrow);
      return { bow, arrow, wait: 1.5 + i * 2.2, flight: -1, to: new THREE.Vector3(), hit: false, from: new THREE.Vector3() };
    });
  }
  update(dt: number, kids: readonly Kid[], busy: (name: string) => boolean) {
    this.lanes.forEach((lane, i) => {
      const kid = kids.find((k) => k.name === ARCHERS[i]);
      const target = KID_TARGETS[i];
      const talking = !kid || busy(kid.name);
      lane.bow.visible = !!kid && !talking && kid.rig.root.visible;
      if (!kid) return;
      if (!talking) kid.facing = Math.PI;
      lane.bow.position.set(kid.x - 0.02, 0.42, kid.z - 0.28);
      if (lane.flight >= 0) {
        lane.flight += dt / 0.62;
        const k = Math.min(1, lane.flight);
        lane.arrow.position.lerpVectors(lane.from, lane.to, k);
        lane.arrow.position.y += Math.sin(k * Math.PI) * (lane.hit ? 0.35 : 0.8);
        lane.arrow.rotation.set(lane.hit ? 0 : (k - 0.3) * 1.3, Math.atan2(lane.to.x - lane.from.x, lane.to.z - lane.from.z), 0, "YXZ");
        if (k === 1) { lane.flight = -1; lane.wait = 2.6 + Math.random() * 2.4; this.sound(lane.hit, lane.to.x, lane.to.z); }
        return;
      }
      if (talking || (lane.wait -= dt) > 0) return;
      lane.hit = Math.random() < 0.22;
      lane.from.set(kid.x, 0.46, kid.z - 0.35);
      if (lane.hit) lane.to.set(target.x + (Math.random() - 0.5) * 0.5, 1.2 + (Math.random() - 0.5) * 0.4, target.z + 0.16);
      else lane.to.set(target.x + (Math.random() < 0.5 ? -1 : 1) * (0.75 + Math.random() * 0.8), 0.14, target.z + KID_RANGE * (0.05 + Math.random() * 0.5));
      lane.flight = 0;
      lane.arrow.visible = true;
    });
  }
  /** Lo que hace cada vecino con las patas cuando nadie le habla. */
  static action(name: string, t: number): "eat" | "spray" | "work" | undefined {
    if (ARCHERS.includes(name)) return "spray";
    if (COOKS.has(name)) return "work";
    return EATERS.has(name) && (t + name.length * 1.7) % 5.5 < 2.6 ? "eat" : undefined;
  }
  dispose() { for (const lane of this.lanes) this.world.remove(lane.bow, lane.arrow); }
}
