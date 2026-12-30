import * as THREE from "three";
import { audio } from "../audio/audio";
import { buzz } from "../input/pad";
import { rand } from "./constants";
import { System } from "./system";
import type { DebrisEntity } from "./types";

/** Los escombros del Edificio: se amontonan en los pasos y se apartan a pulso. */
export class Rubble extends System {
  spawn() {
    for (const def of this.g.level.debris) {
      const scratch = new THREE.Group();
      const rng = (seed: number) => {
        let a = seed >>> 0;
        return () => {
          a = (a + 0x6d2b79f5) | 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      };
      const rand = rng(def.id.split("").reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7));
      const colors = ["#8a7a68", "#6f6255", "#a08b6f", "#5d5348", "#97836a"];
      const pieces = 5 + Math.floor(rand() * 2);
      for (let i = 0; i < pieces; i++) {
        const w = 0.3 + rand() * 0.55;
        const h = 0.18 + rand() * 0.3;
        const d = 0.3 + rand() * 0.5;
        const px = (rand() - 0.5) * Math.max(0.2, def.w - 0.4);
        const pz = (rand() - 0.5) * Math.max(0.2, def.d - 0.4);
        const box = this.g.builder.box(scratch, px, h / 2 + i * 0.05, pz, w, h, d, colors[i % colors.length], true);
        box.rotation.y = rand() * Math.PI;
      }
      const plank = this.g.builder.box(scratch, 0, 0.42, 0, Math.max(def.w, def.d) * 0.9, 0.07, 0.16, "#b98f61", true);
      plank.rotation.y = rand() * Math.PI;
      const group = new THREE.Group();
      group.position.set(def.x, 0, def.z);
      const baked = this.g.scenery.bakeGroup(scratch);
      if (baked) group.add(baked);
      this.g.levelGroup.add(group);
      this.g.debris.push({ id: def.id, x: def.x, z: def.z, w: def.w, d: def.d, progress: 0, cleared: false, group, thud: 0 });
    }
  }

  clear(entity: DebrisEntity) {
    entity.cleared = true;
    entity.progress = 1;
    this.g.levelGroup.remove(entity.group);
    const points = 30 + this.g.floor * 5;
    this.g.score += points;
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(0.6, 2.4);
      this.g.puffs.spawn(entity.x, rand(0.1, 0.5), entity.z, Math.cos(a) * sp, rand(0.6, 1.8), Math.sin(a) * sp, rand(0.7, 1.3), i % 2 ? 0xcbb89e : 0xa08b6f, rand(0.3, 0.45), rand(0.9, 1.4), 0.7);
    }
    this.g.marks.emitPopup(`+${points}`, entity.x, 1.2, entity.z, "¡PASO LIBRE!", "score");
    this.g.callbacks.onToast("ESCOMBROS APARTADOS: CAMINO ABIERTO", "good");
    audio.sfx("rubble");
    buzz(30);
    this.g.shake = Math.max(this.g.shake, 0.12);
    this.g.world.emitLevelInfo();
    this.g.saves.checkpoint();
  }
}
