import { QUICK_THANKS, SHAKE_TIME, breath, envelope, wobble } from "../actors/gestures";
import { STAIRS_LAYOUT } from "../world/levelShape";
import { animateRabbit } from "../actors/npc";
import { audio } from "../audio/audio";
import { buzz } from "../input/pad";
import { rand } from "./constants";
import type { GameNpc } from "./types";
import { System } from "./system";

/** Sacar a alguien del pánico: ponerle las patas en los hombros, dejarlo a salvo o verlo irse. */
export class Calming extends System {
  /** A quien se está sacudiendo para que espabile. */
  waking: { npc: GameNpc; t: number } | null = null;
  /** Calmados que se van corriendo de un mapa abierto; ya no cuentan para nada. */
  leaving: Array<{ npc: GameNpc; left: number; way: number }> = [];

  /** Le pone las patas en los hombros y respiran juntos mientras se sigue jugando; el rescate cuenta al soltarlo. */
  startShake(npc: GameNpc) {
    this.finishShake();
    this.waking = { npc, t: 0 };
    audio.sfx("pickup", 0.3);
    buzz([12, 220, 12]);
  }

  updateShake(dt: number) {
    const shake = this.waking;
    if (!shake) return;
    const { npc } = shake;
    if (!this.g.spraying) this.g.player.facing = this.g.angleLerp(this.g.player.facing, Math.atan2(npc.x - this.g.player.x, npc.z - this.g.player.z), dt * 16);
    shake.t += dt;
    if (shake.t >= SHAKE_TIME) this.finishShake();
  }

  private finishShake() {
    const npc = this.waking?.npc;
    this.waking = null;
    // En ese instante pudo calmarlo otra persona.
    if (!npc || npc.state !== "panic" || !this.g.npcs.includes(npc)) return;
    const line = npc.thanks ?? QUICK_THANKS[Math.floor(Math.random() * QUICK_THANKS.length)];
    npc.vx = npc.vz = 0;
    this.g.people.rescue(npc);
    this.g.people.murmur(npc, line, true, Math.min(2.2, 1.1 + line.length * 0.02));
    this.g.report.emitHud();
  }

  poseShaken(npc: GameNpc) {
    const k = this.waking!.t / SHAKE_TIME;
    const grip = envelope(k);
    const swing = wobble(k);
    // Se mece apenas, toma aire, y los brazos bajan solos hasta quedar sueltos.
    npc.rig.body.rotation.z += swing * 0.08;
    npc.rig.body.rotation.x -= breath(k) * 0.08;
    npc.rig.body.position.y += breath(k) * 0.045;
    const loose = grip * (1 - k);
    npc.rig.armL.rotation.set(-0.7 * loose, 0, -0.3 * grip);
    npc.rig.armR.rotation.set(-0.7 * loose, 0, 0.3 * grip);
  }

  /** Ya espabilados: se alejan corriendo y desaparecen en una nubecilla. */
  animateLeaving(dt: number, t: number) {
    if (!this.leaving.length) return;
    this.leaving = this.leaving.filter((l) => {
      const { npc } = l;
      l.left -= dt;
      if (l.left <= 0) {
        for (let i = 0; i < 8; i++) this.g.puffs.spawn(npc.x, 0.35, npc.z, rand(-1, 1), rand(0.5, 1.5), rand(-1, 1), 0.7, 0xe8dcc6, 0.2, 0.5, 0.55);
        this.g.actorsGroup.remove(npc.rig.root);
        npc.rig.dispose();
        return false;
      }
      if (dt > 0) {
        npc.vx = Math.sin(l.way) * 3;
        npc.vz = Math.cos(l.way) * 3;
        this.g.people.moveNpc(npc, dt);
      }
      npc.facing = this.g.angleLerp(npc.facing, l.way, dt * 12);
      npc.rig.root.position.set(npc.x, this.g.floorAt(npc.x, npc.z), npc.z);
      npc.rig.root.rotation.y = npc.facing;
      animateRabbit(npc.rig, "walk", false, dt > 0 ? 3 : 0, t, dt);
      return true;
    });
  }

  /** Al cambiar de nivel no queda ningún gesto a medias. */
  dropGestures() {
    this.waking = null;
    this.g.hold = null;
    for (const { npc } of this.leaving) { this.g.actorsGroup.remove(npc.rig.root); npc.rig.dispose(); }
    this.leaving = [];
    if (!this.g.holster.swapping) return;
    for (const model of this.g.holster.swapping.models) model.removeFromParent();
    this.g.holster.swapping = null;
    this.g.rig.gear(true);
  }

  initSafeOrbit(npc: GameNpc) {
    const s = this.g.level.stairs;
    const cx = s.x + STAIRS_LAYOUT.orbitOffsetX;
    const idx = Math.max(0, this.g.npcs.indexOf(npc));
    npc.safeAngle = Math.atan2(npc.z - s.z, npc.x - cx);
    npc.safeRadius = STAIRS_LAYOUT.orbitRadius + (idx % 2) * 0.16;
    npc.safeSpeed = 0.6 + (idx % 3) * 0.12;
    npc.safeDir = idx % 2 === 0 ? 1 : -1;
    npc.safePause = 0;
    npc.safeMove = 1.4 + npc.seed * 1.8;
  }
}
