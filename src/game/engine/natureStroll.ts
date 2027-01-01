import { Habit, plainName } from "../actors/habits";
import { audio } from "../audio/audio";
import type { NatureGuide } from "../dialogue/natureGuide";
import { Sighting } from "../rules/sighting";
import { clamp } from "./constants";
import { System } from "./system";

/** Paseo con quien sabe de naturaleza: comenta lo que se ve y, a ratos, hace parar a mirarlo. */
export class NatureStroll extends System {
  guide: NatureGuide | null = null;
  /** Ave o bicho que se está señalando. */
  sighting: Sighting | null = null;
  /** Devuelve true mientras hay que quedarse quieto mirando. */
  look(dt: number): boolean {
    if (this.sighting && !this.sighting.update(dt, !this.guide?.awe)) { this.sighting.dispose(); this.sighting = null; }
    return !!this.guide && this.updateGuide(dt);
  }
  /** Comentarios de naturaleza. Devuelve true mientras hace parar a mirar algo. */
  private updateGuide(dt: number): boolean {
    const guide = this.guide!;
    const { pal } = this.g;
    const sage = pal && pal.kind !== "fox" ? pal.npc : null;
    const input = this.g.motion.readInput();
    const free = !this.g.scenarioWaveActive && !this.g.scenarioTimedOut && !this.g.duel && this.g.fires.length === 0 && !this.g.spraying && !this.g.sprayHeld && !this.g.sprayButton
      && !!sage && Math.hypot(sage.x - this.g.player.x, sage.z - this.g.player.z) < 5;
    guide.update(dt, sage?.name ?? null, free, Math.hypot(input.x, input.y) > 0.3);
    if (guide.awe?.creature && this.sighting?.creature !== guide.awe.creature) {
      this.sighting?.dispose();
      const { subject, creature } = guide.awe;
      // Delante de lo señalado, del lado de la cámara: nada lo tapa.
      const spot = { x: subject.x + this.g.cameraDir.x * 1.5, z: subject.z + this.g.cameraDir.z * 1.5 };
      const at = this.g.nav?.nearestFree(spot.x, spot.z) ?? spot;
      const gap = Math.hypot(at.x - this.g.player.x, at.z - this.g.player.z) || 1;
      // Ni encima de quien mira ni fuera de su alcance.
      const reach = clamp(gap, 1.5, 2.8) / gap;
      this.sighting = new Sighting(this.g.builder, creature, { x: this.g.player.x + (at.x - this.g.player.x) * reach, z: this.g.player.z + (at.z - this.g.player.z) * reach }, this.g.levelGroup, { x: -0.7, z: -0.5 });
      audio.nature(creature.kind === "bird" ? "flutter" : "chirp", 0.6);
    }
    if (guide.caption) this.g.hush = Math.max(this.g.hush, 1.5);
    const { awe } = guide;
    if (!awe || !sage) return false;
    if (this.g.interactQueued && awe.time > 0.8) { guide.skip(); this.g.interactQueued = false; this.g.actionCooldown = 0.35; }
    this.g.player.vx = this.g.player.vz = this.g.input.x = this.g.input.y = 0;
    const look = (body: { x: number; z: number; facing: number }) => {
      body.facing = this.g.angleLerp(body.facing, Math.atan2((this.sighting?.at ?? awe.subject).x - body.x, (this.sighting?.at ?? awe.subject).z - body.z), dt * 7);
    };
    look(this.g.player);
    for (const h of this.g.helpers) h.ally.stop();
    look(sage);
    sage.habit ??= new Habit(plainName(sage.name));
    if (!sage.habit.gesture) sage.habit.play(awe.gesture);
    this.g.people.updateNpcs(dt);
    this.g.promptOptions = [];
    this.g.prompts.showPrompt();
    return true;
  }
}
