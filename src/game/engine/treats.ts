import * as THREE from "three";
import { heroInfo } from "../actors/hero";
import type { SnackId } from "../actors/snack";
import { audio } from "../audio/audio";
import { buzz } from "../input/pad";
import { MAX_CHEESES, rand } from "./constants";
import { System } from "./system";
import type { CheeseEntity } from "./types";

/** Golosinas escondidas del Edificio X: dónde van, cómo se ven y qué pasa al comerlas. */
export class Treats extends System {
  cheeses: CheeseEntity[] = [];
  eatingCheese: CheeseEntity | null = null;
  promptCheese: CheeseEntity | null = null;

  /** Coloca 3 quesos escondidos sobre muebles de salas distintas. */
  spawnCheeses() {
    const kinds = new Set(["table", "cabinet", "counter", "fridge", "box", "shelf", "desk"]);
    const candidates = this.g.level.furniture.filter((f) => kinds.has(f.kind));
    if (candidates.length === 0) return;
    let seed = (this.g.level.seed ^ Math.imul(this.g.floor, 0x9e3779b1)) >>> 0;
    const rng = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    // La primera, en cualquier sitio; las demás, lejos de las otras y siempre
    // en salas distintas: nunca aparecen juntas.
    const chosen: typeof candidates = [];
    while (chosen.length < Math.min(MAX_CHEESES, candidates.length)) {
      const rooms = new Set(chosen.map((f) => f.room));
      const fresh = candidates.filter((f) => !rooms.has(f.room));
      const pool = fresh.length ? fresh : candidates.filter((f) => !chosen.includes(f));
      const worth = (f: (typeof candidates)[number]) => {
        const gap = Math.min(...[this.g.level.playerStart, ...chosen].map((c) => Math.hypot(c.x - f.x, c.z - f.z)));
        return Math.min(gap, 11) * (0.45 + rng() * 0.55);
      };
      const ranked = pool.map((f) => ({ f, value: chosen.length ? worth(f) : rng() })).sort((a, b) => b.value - a.value);
      chosen.push(ranked[0].f);
    }
    chosen.forEach((f, index) => {
      const top = f.kind === "shelf" ? f.h + 0.02 : f.h;
      const baseY = top + 0.14;
      const group = new THREE.Group();
      group.position.set(f.x, baseY, f.z);
      group.rotation.y = Math.floor(rng() * 4) * (Math.PI / 2) + 0.35;
      this.buildTreat(group);
      const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.24, depthWrite: false });
      const glowGeo = new THREE.CircleGeometry(0.42, 22);
      const glow = new THREE.Mesh(glowGeo, glowMat);
      glow.rotation.x = -Math.PI / 2;
      glow.position.y = -0.13;
      glow.renderOrder = 4;
      group.add(glow);
      this.g.levelGroup.add(group);
      this.cheeses.push({
        id: `cheese-${index}`,
        x: f.x, y: baseY, z: f.z, baseY,
        eaten: false, progress: 0, nibble: 0, bob: rng() * Math.PI * 2,
        group, glow, glowMat,
      });
    });
  }

  /** La golosina escondida depende de quién juega: queso, zanahoria o paleta helada. */
  buildTreat(group: THREE.Group) {
    const kind = heroInfo(this.g.heroId).kind;
    if (kind !== "mouse") {
      const piece = (geometry: THREE.BufferGeometry, color: string, x: number, y: number, rz = 0) => {
        const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color }));
        mesh.position.set(x, y, 0);
        mesh.rotation.z = rz;
        mesh.castShadow = !this.g.mobile;
        group.add(mesh);
      };
      if (kind === "rabbit") {
        piece(new THREE.CylinderGeometry(0.1, 0.015, 0.42, 12), "#ee8434", 0, 0.06);
        for (const x of [-0.05, 0, 0.05]) piece(new THREE.CylinderGeometry(0.006, 0.026, 0.2, 6), "#7bab55", x, 0.34, -x * 6);
        for (const y of [0.0, 0.1]) piece(new THREE.CylinderGeometry(0.075 + y * 0.12, 0.07 + y * 0.12, 0.012, 12), "#d96f22", 0, y + 0.02);
      } else {
        piece(new THREE.CapsuleGeometry(0.115, 0.17, 4, 14), "#e2483f", 0, 0.13);
        piece(new THREE.CapsuleGeometry(0.03, 0.13, 3, 8), "#f58a78", -0.06, 0.15);
        piece(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 8), "#e6c48f", 0, -0.09);
      }
      return;
    }
    const cheeseMat = new THREE.MeshLambertMaterial({ color: "#f7c948" });
    const rindMat = new THREE.MeshLambertMaterial({ color: "#d99a1f" });
    const holeMat = new THREE.MeshLambertMaterial({ color: "#c98a18" });
    const wedgeGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.2, 3);
    const wedge = new THREE.Mesh(wedgeGeo, cheeseMat);
    wedge.castShadow = !this.g.mobile;
    group.add(wedge);
    // Corteza fina alrededor de la base y agujeros en la tapa.
    const rindGeo = new THREE.CylinderGeometry(0.285, 0.285, 0.055, 3);
    const rind = new THREE.Mesh(rindGeo, rindMat);
    rind.position.y = -0.08;
    group.add(rind);
    for (const [hx, hz, hr] of [[-0.08, 0.02, 0.05], [0.07, -0.05, 0.04], [0.03, 0.1, 0.035]] as const) {
      const holeGeo = new THREE.CylinderGeometry(hr, hr, 0.014, 10);
      const hole = new THREE.Mesh(holeGeo, holeMat);
      hole.position.set(hx, 0.102, hz);
      group.add(hole);
    }
  }

  disposeCheese(cheese: CheeseEntity) {
    cheese.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mat = obj.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat.dispose();
      }
    });
  }

  eatCheese(cheese: CheeseEntity) {
    if (cheese.eaten) return;
    cheese.eaten = true;
    cheese.progress = 1;
    this.g.levelGroup.remove(cheese.group);
    this.disposeCheese(cheese);
    const points = 150 + this.g.floor * 15;
    this.g.score += points;
    this.g.cheer = 1;
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(0.5, 2.0);
      this.g.confetti.spawn(
        cheese.x + rand(-0.1, 0.1), cheese.baseY + rand(0, 0.2), cheese.z + rand(-0.1, 0.1),
        Math.cos(a) * sp, rand(0.8, 2.2), Math.sin(a) * sp,
        rand(0.5, 0.9), i % 2 ? 0xffd84d : 0xf2b632, 0.11, 0.05, 1
      );
    }
    this.g.marks.emitPopup(`+${points}`, cheese.x, cheese.baseY + 0.35, cheese.z, heroInfo(this.g.heroId).treat.one, "score");
    audio.sfx("cheese");
    buzz(25);
    this.eatingCheese = null;
    this.g.seats.startMeal(({ rabbit: "zanahoria", mouse: "queso", fox: "paleta" } as Record<string, SnackId>)[heroInfo(this.g.heroId).kind] ?? "paleta", { quick: true });
    this.g.eatAnim = 1;
    this.g.saves.checkpoint();
    this.g.report.emitHud();
  }
}
