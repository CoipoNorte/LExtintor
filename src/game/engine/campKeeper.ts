import { CampLife } from "../rules/campActivities";
import { HOME_MAIN, home } from "../rules/home";
import { OLMO_ANYA, PERSONAL } from "../dialogue/personal";
import { OLMO_LOVE, RANGER_LINES, SABINA_GOSSIP } from "../dialogue/campLines";
import { audio } from "../audio/audio";
import { heroInfo } from "../actors/hero";
import { keepBest } from "../save/trailSave";
import { System } from "./system";

/** Los ratos del campamento: con qué cuenta cada actividad y qué pasa mientras dura. */
export class CampKeeper extends System {
  /** Turno de cada torre: lo suyo, lo del otro y lo de siempre. */
  private rangerTurn = 0;
  create(): CampLife {
    return new CampLife({
      level: this.g.level, builder: this.g.builder, mobile: this.g.mobile, world: this.g.levelGroup, scene: this.g.scene, audio,
      fx: this.g.fx, water: this.g.water, puffs: this.g.puffs, embers: this.g.embers, confetti: this.g.confetti,
      cameraDir: this.g.cameraDir, player: this.g.player,
      heroKind: () => heroInfo(this.g.heroId).kind,
      heroName: () => heroInfo(this.g.heroId).name,
      pal: () => this.g.guest ?? this.g.pal?.npc ?? this.g.company.buddy,
      blocked: (x, z, r) => this.g.blocked(x, z, r),
      bodies: () => this.g.seats.folkAround(this.g.guest ?? this.g.pal?.npc ?? this.g.company.buddy),
      neighbour: () => {
        const npc = this.g.seats.neighbour();
        return npc && { name: npc.name.replace(/^Conejo /, ""), talk: () => { if (this.g.actionCooldown === 0) { this.g.chats.talkTo(npc); this.g.report.emitHud(); } } };
      },
      fade: () => this.g.runFade(),
      ripple: (x, z, size) => { this.g.ripples.push({ x, z, y: 0.1, age: 0, size }); },
      buildTreat: (group) => this.g.treats.buildTreat(group),
      vests: (on) => this.g.wearVests(on),
      speak: (ch, voice) => {
        this.g.talk.voicePitch = voice;
        this.g.talk.speak(ch);
        this.g.talk.voicePitch = 1;
      },
      talkRanger: (id, text, options) => {
        const ranger = this.g.rangers.find((item) => item.id === id);
        if (ranger) this.g.talk.openScenarioDialogue(ranger.npc, ranger.npc.name, text, options);
      },
      ask: (text, options) => this.g.talk.openScenarioDialogue(null, heroInfo(this.g.heroId).name, text, options),
      closeTalk: () => this.g.talk.closeScenarioDialogue(),
      // Cada torre mezcla su oficio con lo que sabe del otro secreto.
      rangerLine: (id) => {
        this.rangerTurn += 1;
        const [key, own] = id === "forest-tower" ? ["olmo", OLMO_ANYA.flatMap((line, i) => (OLMO_LOVE[i] ? [line, OLMO_LOVE[i]] : [line]))] as const : ["sabina", [...SABINA_GOSSIP, ...PERSONAL.Sabina]] as const;
        return this.rangerTurn % 3 === 0 ? this.g.chats.nextLine("ranger", RANGER_LINES) : this.g.chats.nextLine(key, own);
      },
      route: (from, to) => this.g.nav?.path(from, to) ?? null,
      footstep: (x, z, volume) => this.g.motion.footstep(x, z, volume),
      people: () => this.g.npcs.map((n) => ({ x: n.x, z: n.z, name: n.camperTrait === undefined ? n.name : n.name.replace(/^Conejo /, "") })),
      isNight: () => this.g.night,
      enterTent: (tent, sleep) => {
        const mine = tent.kind === "lodge" && tent.variant === HOME_MAIN;
        if (mine) home.from = null;
        if (mine && !home.fixed) this.g.homes.openShack(); else this.g.trips.travel("tent", tent, sleep);
      },
      arcade: (id) => this.g.games.playArcade(id),
      invite: (name) => this.g.invite(name),
      trail: { statues: () => this.g.quests.save.statues, best: (id) => this.g.quests.save.best[id], keep: (id, value) => keepBest(this.g.quests.save, id, value) },
      tell: (name, text) => this.g.camp?.comment(name, text),
      feast: { on: (item) => this.g.larder.laidOn(item), clear: (item) => { this.g.larder.clear(item); this.g.picnicKit.eaten(item); } },
    });
  }

  update(dt: number) {
    this.g.stroll.guide?.end();
    const camp = this.g.camp!;
    if (camp.seated && this.g.seats.mustRise) camp.finish();
    this.g.player.vx = this.g.player.vz = 0;
    this.g.spraying = false;
    this.g.nearHeat = false;
    for (const { ally } of this.g.helpers) if (ally.mode === "follow") ally.stop();
    if (this.g.interactQueued) {
      this.g.interactQueued = false;
      camp.tapAction();
    }
    this.g.people.updateNpcs(dt);
    this.g.promptKind = null;
    this.g.promptNpc = null;
    this.g.promptTarget = null;
    this.g.promptSpot = null;
    this.g.safeTalk = null;
    camp.update(dt, this.g.controls.aimInput());
    if (!camp.active) {
      this.g.cheer = Math.max(this.g.cheer, camp.takeJoy());
      this.g.actionCooldown = 0.45;
      this.g.controls.resetInput();
      this.g.camera3d.updateCamera(0, true);
      this.g.report.emitHud();
    }
  }
}
