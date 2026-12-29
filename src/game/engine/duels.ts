import type { DuelLevel } from "../dialogue/campLines";
import { DUEL_LEVELS } from "../dialogue/campLines";
import { audio } from "../audio/audio";
import { getScenario } from "../world/scenarios";
import { System } from "./system";

/** Desafíos contra Nickolai. */
export class Duels extends System {
  startDuel(level: DuelLevel) {
    this.g.company.setMate(null);
    this.g.trips.changePlace("camp");
    const fox = this.g.fox;
    if (!fox) return;
    this.g.player.x = -0.9;
    this.g.player.z = 3.6;
    fox.npc.x = 0.9;
    fox.npc.z = 3.6;
    this.g.player.facing = fox.npc.facing = Math.PI * 0.25;
    fox.ally.setMode("rival", level.skill);
    this.g.score = 0;
    this.g.duel = { level, me: { fires: 0, rabbits: 0 }, them: { fires: 0, rabbits: 0 }, countdown: 3.6, time: 0, spawn: 0 };
    this.g.scenarioWaveActive = true;
    this.g.scenarioIntensity = 1.5;
    this.g.scenarioTick = -1;
    this.g.camera3d.updateCamera(0, true);
    this.g.report.emitHud();
  }

  updateDuel(dt: number) {
    const duel = this.g.duel;
    const def = this.g.scenarioId ? getScenario(this.g.scenarioId) : undefined;
    if (!duel || !def) return;
    if (duel.countdown > 0) {
      const before = Math.ceil(duel.countdown);
      duel.countdown = Math.max(0, duel.countdown - dt);
      const now = Math.ceil(duel.countdown);
      if (now !== before) audio.sfx(now > 0 ? "thud" : "clear");
      return;
    }
    duel.time += dt;
    // Siempre hay focos y conejos de sobra para los dos.
    duel.spawn -= dt;
    if (duel.spawn <= 0 && this.g.fires.length < 6) {
      this.g.waves.spawnScenarioFire();
      duel.spawn = 0.55;
    }
    this.g.scenarioRabbitTimer -= dt;
    if (this.g.scenarioRabbitTimer <= 0 && this.g.npcs.filter((n) => !n.role).length < def.maxRabbits) {
      this.g.waves.spawnScenarioRabbit(def);
      this.g.scenarioRabbitTimer = 2.5;
    }
    const done = (side: { fires: number; rabbits: number }) => side.fires >= duel.level.fires && side.rabbits >= duel.level.rabbits;
    if (done(duel.me)) this.finishDuel(true);
    else if (done(duel.them)) this.finishDuel(false);
  }

  private finishDuel(won: boolean) {
    const duel = this.g.duel;
    if (!duel) return;
    const rival = this.g.fox?.npc.name ?? "Nickolai";
    const reward = won ? duel.level.reward : 0;
    this.g.scenarioPoints += reward;
    this.g.saves.saveScenarioProgress();
    this.g.duel = null;
    this.g.scenarioWaveActive = false;
    for (const fire of this.g.fires) {
      fire.dying = 0.5;
      this.g.dyingFires.push(fire);
    }
    this.g.fires = [];
    this.g.fox?.ally.setMode("roam");
    this.g.controls.resetInput();
    this.g.cheer = won ? 2.5 : 0;
    if (won) this.g.burstConfetti(this.g.player.x, 1.2, this.g.player.z, 60);
    audio.sfx(won ? "clear" : "gameover");
    this.g.paused = true;
    this.g.callbacks.onDuelEnd({
      won, levelId: duel.level.id, level: duel.level.name, rival, time: duel.time,
      fires: duel.level.fires, rabbits: duel.level.rabbits, me: duel.me, them: duel.them, reward,
    });
    this.g.report.emitHud();
  }

  /** Repite el último desafío o lanza otro directamente. */
  rematch(levelId: string) {
    const level = DUEL_LEVELS.find((item) => item.id === levelId);
    if (!level || !this.g.scenarioId) return;
    this.g.paused = false;
    this.g.pacer.reset(performance.now());
    this.startDuel(level);
  }
}
