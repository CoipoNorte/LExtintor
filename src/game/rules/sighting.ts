import * as THREE from "three";
import { sculptBird, type BirdRig } from "../arcade/chileBirds";
import type { Builder } from "../render/builder";
import { BIRD_KINDS, BUG_KINDS } from "../dialogue/fieldLines";
import { buildBug, WILD_BIRD } from "./fieldwork";
import type { Creature } from "../dialogue/natureGuide";

/**
 * Lo que Lola o Anya señalan: el ave llega volando y se posa; el bicho asoma.
 * Se ve en grande y delante, y al acabar la escena se marcha.
 */
export class Sighting {
  readonly root: THREE.Group;
  private time = 0;
  private gone = 0;
  private bird: BirdRig | null = null;
  private high = 0.05;
  private from = new THREE.Vector3();

  constructor(b: Builder, readonly creature: Creature, readonly at: { x: number; z: number }, group: THREE.Object3D, away: { x: number; z: number }) {
    if (creature.kind === "bird") {
      const kind = BIRD_KINDS[creature.species];
      this.bird = sculptBird(kind.name);
      this.root = this.bird.root;
      const size = WILD_BIRD * (0.55 + kind.size * 0.4);
      this.root.scale.setScalar(size);
      this.high = this.bird.stand * size;
    } else {
      this.root = buildBug(b, BUG_KINDS[creature.species], false);
      this.root.scale.multiplyScalar(2.1);
    }
    this.from.set(at.x + away.x * 5, 4.2, at.z + away.z * 5);
    group.add(this.root);
  }
  /** `leaving`: la escena terminó. Devuelve false cuando ya se ha ido. */
  update(dt: number, leaving: boolean): boolean {
    this.time += dt;
    if (leaving) this.gone += dt;
    const { root, at, time } = this;
    const come = Math.min(1, time / 0.9);
    const k = 1 - (1 - come) ** 3;
    const out = Math.min(1, this.gone / 1.1);
    const air = Math.max(1 - k, out * out);
    root.position.set(at.x + (this.from.x - at.x) * air, this.high + (this.from.y - this.high) * air, at.z + (this.from.z - at.z) * air);
    if (this.bird) {
      const flying = come < 1 || leaving;
      const peck = !flying && Math.sin(time * 1.5) > 0.6;
      // De tres cuartos hacia la cámara, que mira desde +x y +z.
      root.rotation.set(0, leaving ? Math.atan2(-(this.from.z - at.z), this.from.x - at.x) : -0.5 + Math.sin(time * 0.8) * 0.35, peck ? -0.25 - Math.abs(Math.sin(time * 8)) * 0.2 : 0);
      this.bird.flap(flying ? Math.sin(time * 32) * 0.95 : Math.sin(time * 1.1) > 0.92 ? Math.sin(time * 24) * 0.6 : null);
    } else {
      root.rotation.set(0, Math.PI / 4 + Math.sin(time * 0.9) * 0.5, 0);
      root.position.y += Math.abs(Math.sin(time * 5)) * 0.03;
      const open = leaving || come < 1 ? 0.6 : Math.max(0, Math.sin(time * 1.6)) * 0.35;
      for (const wing of root.userData.wings as THREE.Object3D[]) wing.rotation.z = wing.userData.side * (0.2 + open * (0.5 + Math.sin(time * (leaving || come < 1 ? 30 : 7)) * 0.5));
    }
    return out < 1;
  }
  dispose() { this.root.removeFromParent(); this.bird?.dispose(); }
}
