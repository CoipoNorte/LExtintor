import { BUU_AFTER, BUU_FRIEND_AFTER, BUU_GOAL, buuCorner, buuCount } from "../actors/buu";
import { BUU_COSPLAY, BUU_SHEET } from "../actors/rabbitCast";
import { NIMBO_CHAT, NIMBO_STORY, countNimbo, nimboTalks } from "../actors/nimbo";
import { OfficeLife } from "../tower/officeLife";
import { TowerCrowd } from "../tower/towerCrowd";
import { animateRabbit } from "../actors/npc";
import { audio } from "../audio/audio";
import { buuTalk } from "../dialogue/officeLines";
import { heroInfo } from "../actors/hero";
import { meetEyes } from "../actors/expression";
import { HOLE_AFTER, clamp, rand } from "./constants";
import type { GameNpc, ScenarioDialogueOption } from "./types";
import { System } from "./system";

/** Vida del Edificio X en calma, con Buu y Nimbo. */
export class TowerLife extends System {
  // ------------------------------------------------------------------ oficina en calma
  createOfficeLife(): OfficeLife {
    return new OfficeLife({
      level: this.g.level, world: this.g.levelGroup, audio, fx: this.g.fx, water: this.g.water, puffs: this.g.puffs, confetti: this.g.confetti, player: this.g.player,
      heroKind: () => heroInfo(this.g.heroId).kind,
      scene: (scene, at) => this.g.scenes.play(scene, at),
      colliders: () => this.g.getActiveColliders(),
      bodies: () => this.g.npcs,
      hearing: (x, z, range) => this.g.hearing(x, z, range),
      needy: () => this.g.crowd?.needy() ?? [],
      rest: this.g.scenarioId ? () => {
        // Pasan horas: la luz cambia con los ojos cerrados.
        this.g.veil.cover(this.g.night ? "Amanece" : "Cae la noche", () => {
          this.g.day.sleep();
          this.g.light.followClock(true);
          this.g.callbacks.onToast(this.g.night ? "Se ha hecho de noche. Fuera brillan las luciérnagas." : "¡Buenos días! Ya entra el sol.", "good");
        }, "fade");
      } : undefined,
    });
  }

  /** Cuántos están ya tranquilos, sin contar a quien nunca se inmutó. */
  calmed() { return this.g.npcs.filter((n) => n.state !== "panic" && !n.carefree).length; }

  /** Compañeros que se calman entre sí y cabras a las que nada detiene. */
  createCrowd() {
    return new TowerCrowd<GameNpc>({
      level: this.g.level, player: this.g.player, puffs: this.g.puffs, embers: this.g.embers, confetti: this.g.confetti,
      npcs: () => this.g.npcs,
      colliders: () => this.g.getActiveColliders(),
      settled: () => this.settled,
      fires: () => this.g.fires,
      item: (id) => this.g.office?.itemOf(id) ?? null,
      say: (npc, text) => { if (Math.hypot(npc.x - this.g.player.x, npc.z - this.g.player.z) < 9) this.g.people.murmur(npc, text, true); },
      calm: (npc, by) => {
        npc.state = "safe";
        npc.panicSign.visible = false;
        this.g.calm.initSafeOrbit(npc);
        this.g.rescuedCount = this.calmed();
        for (let i = 0; i < 10; i++) this.g.puffs.spawn(npc.x, 0.6, npc.z, rand(-0.8, 0.8), rand(0.6, 1.6), rand(-0.8, 0.8), 1, 0xa9e6b8, 0.14, 0.4, 0.7);
        audio.sfx("rescue", Math.max(0.1, this.g.hearing(npc.x, npc.z, 8)));
        this.g.callbacks.onToast(`${by.name} calmó a ${npc.name}.`, "good");
        this.g.saves.checkpoint();
      },
      warn: (npc) => !this.g.trips.visit && this.g.callbacks.onToast(`${npc.name} está haciendo de las suyas. Háblale para distraer su atención.`, "info"),
      ignite: (spawn, npc, how) => {
        if (this.g.trips.visit) return;
        this.g.firefight.addFire(spawn, -0.45);
        this.g.panic = Math.min(100, this.g.panic + 4);
        audio.sfx("spread");
        this.g.callbacks.onToast(`¡Nuevo foco! ${npc.name} ${how}.`, "fire");
        this.g.saves.checkpoint();
      },
    });
  }

  /** Nada arde: se vuelve al trabajo, aunque quede alguien por calmar. */
  get settled(): boolean {
    return !!this.g.office && this.g.cleared && this.g.fires.length === 0;
  }

  /** Un gesto con un mueble: andar o volver a pulsar lo termina. */
  updateOfficePlay(dt: number) {
    const office = this.g.office!;
    const input = this.g.motion.readInput();
    this.g.player.vx = this.g.player.vz = 0;
    this.g.spraying = false;
    this.g.stillTime = 0;
    this.g.people.updateNpcs(dt);
    this.g.promptKind = null;
    this.g.promptTarget = null;
    this.g.promptOffice = null;
    this.g.safeTalk = null;
    if (office.playing && this.g.seats.mustRise) { office.stop(); return; }
    this.g.promptOptions = office.seated ? this.g.seats.restingChoices(() => office.leave()) : [];
    const current = this.g.prompts.showPrompt();
    if (this.g.actionCooldown === 0) {
      if (this.g.interactQueued) {
        this.g.interactQueued = false;
        if (current?.run) { this.g.promptChoice = null; current.run(); this.g.report.emitHud(); } else office.leave();
        // Se abrió la charla: el asiento espera.
        if (this.g.talk.inDialogue) return;
      }
      else office.steer(this.g.cameraRight.x * input.x + this.g.cameraUp.x * input.y, this.g.cameraRight.z * input.x + this.g.cameraUp.z * input.y);
    } else if (Math.hypot(input.x, input.y) < 0.25) {
      // Mando suelto nada más sentarse: el siguiente empujón ya cuenta.
      office.steer(0, 0);
    }
    this.g.interactQueued = false;
    office.update(dt);
    if (!office.playing) this.g.actionCooldown = 0.35;
  }

  /** En un piso despejado, remolonear trae a Buu y quedarse quieto abre un agujero. */
  updateLinger(dt: number) {
    if (!this.g.office || !this.g.cleared || this.g.phase !== "playing" || this.g.training.playerFallPhase !== "none") return;
    const moving = Math.hypot(this.g.player.vx, this.g.player.vz) > 0.25;
    this.g.stillTime = moving || this.g.interactHeld ? 0 : this.g.stillTime + dt;
    if (moving) this.g.lingerTime += dt;
    if (this.g.stillTime > HOLE_AFTER && this.g.climbY === 0) {
      this.g.stillTime = 0;
      this.g.saves.checkpoint();
      this.g.training.startPlayerFall();
      return;
    }
    if (!this.g.buuSeen && this.g.lingerTime > (buuCount() >= BUU_GOAL ? BUU_FRIEND_AFTER : BUU_AFTER)) this.summonBuu();
    this.updateBuu(dt);
  }

  private summonBuu() {
    const spot = buuCorner(this.g.level, this.g.player, this.g.getActiveColliders());
    this.g.lingerTime = (buuCount() >= BUU_GOAL ? BUU_FRIEND_AFTER : BUU_AFTER) - 8;
    if (!spot) return;
    this.g.buuSeen = true;
    const npc = this.g.people.makeNpc({ id: "buu", roomId: 0, x: spot.x, z: spot.z }, undefined, { role: "nino", name: "Sabanita", homeX: spot.x, homeZ: spot.z, homeRadius: 0 }, this.g.who === "buu" ? BUU_COSPLAY : BUU_SHEET);
    npc.role = null;
    npc.job = this.g.who === "buu" ? "Fantasma suplente" : "Fantasma del Edificio X";
    this.g.buu = { npc, outX: spot.outX, outZ: spot.outZ, age: 0, leaving: false, talks: 0 };
    npc.facing = Math.atan2(-spot.outX || 0.01, -spot.outZ);
    audio.office("boo", 0.7);
    for (let i = 0; i < 10; i++) this.g.puffs.spawn(spot.x, 0.3, spot.z, rand(-0.7, 0.7), rand(0.3, 1.3), rand(-0.7, 0.7), rand(0.7, 1.2), 0xf6f3ff, 0.24, 0.6, 0.3);
  }

  private updateBuu(dt: number) {
    const { buu } = this.g;
    if (!buu?.leaving) return;
    // Se va flotando a través del muro de fuera, sin tropezar con nada.
    buu.age += dt;
    const { npc } = buu;
    npc.vx = buu.outX * 1.1;
    npc.vz = buu.outZ * 1.1;
    npc.x += npc.vx * dt;
    npc.z += npc.vz * dt;
    npc.y = Math.min(0.35, buu.age * 0.3);
    npc.rig.root.scale.setScalar(clamp((3 - buu.age) * 1.4, 0.01, 1));
    if (buu.age > 3) {
      this.clearBuu();
      this.g.callbacks.onBuuGone();
    }
  }

  animateBuu(t: number, dt: number) {
    const { npc, leaving } = this.g.buu!;
    const talking = this.g.talk.dialogueNpc === npc && this.g.talk.scenarioDialogue !== null;
    npc.rig.root.position.set(npc.x, (npc.y ?? 0) + (leaving ? Math.sin(t * 5) * 0.05 : 0), npc.z);
    npc.panicSign.visible = false;
    const goal = talking ? this.g.talk.talkAngle(npc, this.g.player) : leaving ? Math.atan2(npc.vx, npc.vz) : Math.atan2(this.g.player.x - npc.x, this.g.player.z - npc.z);
    npc.facing = this.g.angleLerp(npc.facing, goal, dt * 6);
    npc.rig.root.rotation.y = npc.facing;
    animateRabbit(npc.rig, "walk", false, 0, t, dt, talking ? "talk" : "cheer", talking ? this.g.talk.voiceEnergy : 0);
    if (talking) { this.g.people.acting.pose(npc.rig, t, dt, this.g.talk.voiceEnergy); meetEyes(npc.rig, npc.facing, npc, this.g.player); }
  }

  clearBuu() {
    if (!this.g.buu) return;
    this.g.actorsGroup.remove(this.g.buu.npc.rig.root);
    this.g.buu.npc.rig.dispose();
    this.g.buu = null;
  }

  talkToBuu() {
    const { buu } = this.g;
    if (!buu) return;
    const talk = buuTalk(buuCount(), this.g.who === "buu");
    const at = Math.min(buu.talks, talk.lines.length - 1);
    const last = at === talk.lines.length - 1;
    this.g.talk.openScenarioDialogue(buu.npc, "Sabanita", talk.lines[at], last
      ? [{ id: "close", label: talk.bye }]
      : [{ id: "buu-more", label: talk.asks[at] }, { id: "close", label: "Dejarlo tranquilo" }]);
    buu.talks += 1;
    audio.office("boo", 0.6);
    if (last) buu.leaving = true;
  }

  /** La IA de las supercomputadoras: una página de su historia por visita y, después, charla. */
  private nimboPage = 0;
  talkToNimbo(option = "") {
    const say = (text: string, options: ScenarioDialogueOption[]) => {
      this.g.talk.openScenarioDialogue(null, "Nimbo", text, options);
      if (this.g.talk.scenarioDialogue) Object.assign(this.g.talk.scenarioDialogue, { role: "IA del Edificio X", tone: "#2f7f9a" });
      this.g.report.emitHud();
    };
    const bye = { id: "close", label: "Hasta luego, Nimbo" };
    const chat = { id: "nimbo:chat", label: "Cuéntame algo" };
    if (option.startsWith("nimbo:reply")) {
      const reply = NIMBO_STORY[this.nimboPage]?.replies[Number(option.slice(-1))];
      if (reply) { countNimbo(); say(reply[1], [{ id: "nimbo:next", label: this.nimboPage + 1 < NIMBO_STORY.length ? "Sigue contándome" : "Quedarme un rato" }, chat, bye]); return; }
    }
    this.nimboPage = nimboTalks();
    const page = option === "nimbo:chat" ? undefined : NIMBO_STORY[this.nimboPage];
    if (page) say(page.say, [...page.replies.map(([label], i) => ({ id: `nimbo:reply${i}`, label })), bye]);
    else say(this.g.chats.nextLine("nimbo", NIMBO_CHAT), [chat, bye]);
  }
}
