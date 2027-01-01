import { ANCIENT_RING, TRAIL_RING } from "../world/wildPlaces";
import { audio } from "../audio/audio";
import { Forest } from "../audio/natureVoices";
import { Canopy } from "../render/canopy";
import { SkyBirds } from "../render/skyBirds";
import { reserveSeason } from "../sites/reserveState";
import { rand } from "./constants";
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

  /** Aros que brillan, copas que se mecen y el tiempo cambiante del bosque antiguo. */
  animate(t: number, dt: number, running: boolean) {
    if (this.g.giants) {
      const giantsView = this.g.camera3d.chasing && this.g.viewCam.mode !== "first" ? this.g.tmpV2.subVectors(this.g.viewCam.eye.position, this.g.tmpV.set(this.g.player.x, 0.6, this.g.player.z)) : this.g.cameraDir;
      this.g.giants.update(dt, t, this.g.player, giantsView, this.g.sky?.wind ?? 0, !!this.g.camera3d.lens && giantsView === this.g.cameraDir, this.g.talk.talkFocus > 0.3 || !!this.g.stroll.guide?.awe, this.g.camera3d.watched());
    }
    this.g.reserve.ring.glow(t);
    const { wild, meadow } = this.g.level;
    if (!wild && !meadow) return;
    const ring = wild ? ANCIENT_RING : TRAIL_RING;
    if (meadow && Math.hypot(ring.x - this.g.player.x, ring.z - this.g.player.z) > 34) return;
    this.g.fx.glow(ring.x, 1.78, ring.z, 4.4, 0.34 + Math.sin(t * 1.3) * 0.08);
    this.g.fx.glow(ring.x, 1.78, ring.z, 2.2, 0.3 + Math.sin(t * 2.1 + 1) * 0.1);
    this.g.fx.glow(ring.x, 0.08, ring.z, 3.6, 0.3, true);
    if (running && Math.random() < dt * 7) {
      const a = Math.random() * Math.PI * 2;
      this.g.embers.spawn(ring.x + Math.cos(a) * 1.4, 1.78 + Math.sin(a) * 1.4, ring.z, -Math.cos(a) * 0.4, -Math.sin(a) * 0.4, rand(-0.2, 0.2), 1.3, 0xffe7a8, 0.06, 0.02, 0.9);
    }
    if (!this.g.sky?.update(dt, t, this.g.player) || !running) return;
    // Destello blanco: el bosque pasa la página y todo el mundo se queda mirando.
    this.g.runFade(true);
    audio.office("bowl", 0.7);
    if (this.g.sky.climate.id === "viento") audio.nature("gust", 1);
    this.g.callbacks.onToast(this.g.sky.climate.arrive, "info");
    const crowd = this.g.npcs.filter((n) => Math.hypot(n.x - this.g.player.x, n.z - this.g.player.z) < 10);
    crowd.forEach((npc, i) => {
      npc.habit?.play("lookout");
      if (i < 2) this.g.people.murmur(npc, this.g.sky!.climate.awe[i], true);
    });
  }
}
