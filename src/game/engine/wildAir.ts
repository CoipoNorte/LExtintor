import { audio } from "../audio/audio";
import { Forest } from "../audio/natureVoices";
import { Canopy } from "../render/canopy";
import { SkyBirds } from "../render/skyBirds";
import { reserveSeason } from "../sites/reserveState";
import { System } from "./system";

/** Lo que vive en el aire: aves de paso, el techo de copas de la Reserva y sus voces. */
export class WildAir extends System {
  birds: SkyBirds | null = null;
  canopy: Canopy | null = null;
  private forest = new Forest((voice, pan, far) => audio.voice(voice, pan, far));
  /** La Reserva viva; quemada no tiene copas ni quien cante. */
  get deep() { return this.g.scenery.deepWoods && reserveSeason() === "green" && !this.g.level.wing; }
  build() {
    this.clear();
    const { g } = this;
    if (!g.scenarioId || g.demo) return;
    if ((g.place === "camp" || g.place === "site") && !g.level.wing) this.birds = new SkyBirds(g.levelGroup, g.scenarioId, (who) => { if (who !== "pelicano") audio.voice(who, Math.random() * 1.2 - 0.6, 0.45); });
    if (this.deep) this.canopy = new Canopy(g.levelGroup, g.mobile);
  }
  update(dt: number, t: number) {
    const { g } = this, feel = g.skyFx?.feel, rain = feel?.rain ?? 0, calm = !g.fires.length && !g.scenarioWaveActive;
    this.birds?.update(dt, g.player, g.cameraDir, calm && !g.night && rain < 0.5 && !g.arcade);
    if (!this.canopy) return;
    this.canopy.update(t, g.player, (1 - g.day.light.dark) * (1 - (feel?.cloud ?? 0) * 0.7), feel?.wind ?? 0, g.cameraDir, (x, y, z, size, alpha) => g.fx.glow(x, y, z, size, alpha));
    if (!g.arcade) this.forest.step(dt, g.night, rain, !calm || g.talk.inDialogue);
  }
  clear() { this.birds?.dispose(); this.canopy?.dispose(); this.birds = this.canopy = null; }
}
