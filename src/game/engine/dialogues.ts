import type { RabbitRig } from "../actors/npc";
import { audio } from "../audio/audio";
import { chilean } from "../dialogue/chilean";
import { clashes } from "../actors/seating";
import { clearLine } from "../world/geometry";
import { dressOptions } from "../dialogue/optionKinds";
import { readAloud } from "../audio/readAloud";
import { tuneOf } from "../audio/babble";
import { optionOpen } from "../rules/unlocks";
import { ROLE_TITLES, clamp, nameTone } from "./constants";
import type { DialogueHud, GameNpc, ScenarioDialogueOption } from "./types";
import { System } from "./system";

/** Ventana de diálogo: páginas, voz, opciones y encuadre. */
export class Dialogues extends System {
  scenarioDialogue: DialogueHud | null = null;
  private dialoguePages: string[] = [];
  dialogueOptionsAge = 0;
  private dialoguePadHeld = false;
  /** Energía de la voz (0 a 1): abre la boca de quien habla. */
  voiceEnergy = 0;
  /** Acercamiento de la cámara a la conversación (0 a 1). */
  talkFocus = 0;
  talkPoint = { x: 0, z: 0 };
  /** Sitio al lado del otro personaje, para que nadie tape a nadie. */
  talkSpot: { x: number; z: number } | null = null;
  talkCounts = new Map<string, number>();
  dialogueNpc: GameNpc | null = null;
  dialogueFullText = "";
  dialogueRevealed = 0;
  private dialogueRevealAcc = 0;
  private dialogueRevealActive = false;
  private dialogueOptions: ScenarioDialogueOption[] | null = null;

  /** Hay una conversación abierta: el mundo espera. */
  get inDialogue(): boolean {
    return !!this.scenarioDialogue || (this.g.tutorial && this.g.training.tutorialPhase === "talk");
  }

  /** Quien está hablando ahora mismo. */
  get speakingActor(): { x: number; z: number; rig: RabbitRig } | null {
    if (this.scenarioDialogue) return this.dialogueNpc;
    return this.g.tutorial && this.g.training.tutorialPhase === "talk" ? this.g.training.tutorialActors[0] ?? null : null;
  }

  /** Parte un texto largo en páginas de dos o tres líneas, sin cortar frases si se puede. */
  private paginate(text: string): string[] {
    const pages: string[] = [];
    let page = "";
    for (const sentence of text.match(/[^.!?…]+[.!?…]+["»]?\s*|.+$/g) ?? [text]) {
      if (page && (page + sentence).length > 92) {
        pages.push(page.trim());
        page = "";
      }
      page += sentence;
    }
    if (page.trim()) pages.push(page.trim());
    return pages;
  }

  /** Abre una conversación. Se queda abierta hasta que el jugador responde o la pasa. */
  openScenarioDialogue(npc: GameNpc | null, speaker: string, text: string, options: ScenarioDialogueOption[] | null = null) {
    this.g.stroll.guide?.end();
    this.g.prompts.asking = null;
    if (npc?.name && this.dialogueNpc !== npc) { this.g.shops.jot({ kind: "talk", id: npc.name }); if (npc.id !== "brigada") this.g.missions.enlist("talk", npc.name); }
    this.dialogueNpc = npc;
    this.dialoguePages = this.paginate(npc ? chilean(text) : text);
    // Lo que la historia aún no abre no se ofrece.
    const offered = options?.filter((o) => optionOpen(o.id));
    this.dialogueOptions = offered?.length ? dressOptions(offered) : null;
    this.scenarioDialogue = {
      speaker,
      role: speaker.includes(" · ") && !npc ? "Herbario" : !npc && this.g.camp ? "Pensando" : npc?.job ?? ROLE_TITLES[npc?.role ?? "campista"],
      tone: npc?.role === "zorro" && npc.name !== "Lola" ? "#d9643a" : npc?.role === "lider" ? "#4f7f5e" : npc ? nameTone(npc.rig.look) : "#4f7f5e",
      text: "", revealed: 0, page: 0, pages: this.dialoguePages.length, options: null, cursor: 0,
    };
    this.g.controls.resetInput();
    // En el mirador no hay sitio para recolocarse, y sentado se habla sentado: cada uno se queda donde está.
    this.talkSpot = npc && !this.g.camp?.perched && !this.g.seats.seated ? this.findTalkSpot(npc) : null;
    this.showDialoguePage(1);
  }

  private findTalkSpot(npc: { x: number; z: number }): { x: number; z: number } | null {
    const fx = this.g.cameraDir.x;
    const fz = this.g.cameraDir.z;
    const from = Math.atan2(this.g.player.x - npc.x, this.g.player.z - npc.z);
    const front = Math.atan2(fx, fz);
    let hidden: { x: number; z: number } | null = null;
    const others = this.g.npcs.filter((n) => n !== npc);
    // El hueco más cercano a donde ya estamos, sin tapar a quien habla ni quedar detrás.
    for (let i = 0; i < 24; i++) {
      const a = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12);
      const view = Math.abs(Math.atan2(Math.sin(a - front), Math.cos(a - front)));
      if (view < 0.85 || view > 2.15) continue;
      const x = npc.x + Math.sin(a) * 1.15;
      const z = npc.z + Math.cos(a) * 1.15;
      if (this.g.blocked(x, z, 0.3) || !clearLine(this.g.level.walls, x, z, npc.x, npc.z)) continue;
      // Ni encima de otro, ni atravesando un mueble para llegar.
      if (others.some((n) => clashes({ x, z }, n)) || !this.g.isClearPath(this.g.player.x, this.g.player.z, x, z, 0.2)) continue;
      // Mejor donde ningún muro se interponga ante la cámara.
      if (clearLine(this.g.level.walls, x, z, x + fx * 2.1, z + fz * 2.1)) return { x, z };
      hidden ??= { x, z };
    }
    return hidden;
  }

  /** Mira al otro de verdad, sin llegar a dar la espalda a la cámara: el resto lo gira la cabeza. */
  talkAngle(from: { x: number; z: number }, to: { x: number; z: number }): number {
    const front = Math.atan2(this.g.cameraDir.x, this.g.cameraDir.z);
    const turn = Math.atan2(to.x - from.x, to.z - from.z) - front;
    return front + clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -1.85, 1.85);
  }

  private showDialoguePage(page: number) {
    const dialogue = this.scenarioDialogue;
    if (!dialogue) return;
    this.dialogueFullText = this.dialoguePages[page - 1] ?? "";
    this.dialogueRevealed = 0;
    this.dialogueRevealAcc = 0;
    this.dialogueRevealActive = this.dialogueFullText.length > 0;
    this.aloud = readAloud.on && readAloud.say(this.dialogueFullText, dialogue.speaker, this.pitchOf(this.dialogueNpc));
    this.scenarioDialogue = { ...dialogue, text: this.dialogueFullText, revealed: 0, page, options: null, cursor: 0 };
    this.g.report.emitHud();
  }

  closeScenarioDialogue() {
    const wasTalking = this.scenarioDialogue !== null;
    this.g.welcome.end();
    if (this.aloud) { readAloud.stop(); this.aloud = false; }
    this.scenarioDialogue = null;
    this.g.prompts.asking = null;
    this.dialogueNpc = null;
    this.dialogueOptions = null;
    this.dialogueRevealActive = false;
    this.voiceEnergy = 0;
    // Evita que el toque que cierra la charla la abra otra vez.
    this.g.actionCooldown = wasTalking ? 0.45 : 0;
    this.g.interactQueued = false;
    this.g.interactHeld = false;
  }

  /** La página ya se leyó entera: si es la última, aparecen las respuestas. */
  private finishDialoguePage() {
    const dialogue = this.scenarioDialogue;
    if (!dialogue) return;
    this.dialogueRevealed = this.dialogueFullText.length;
    this.dialogueRevealActive = false;
    this.dialogueRevealAcc = 0;
    this.dialogueOptionsAge = 0;
    this.scenarioDialogue = { ...dialogue, revealed: this.dialogueRevealed, options: dialogue.page >= dialogue.pages ? this.dialogueOptions : null };
    this.g.report.emitHud();
  }

  voicePitch = 1;

  /** La página se está leyendo en voz alta: sobra el tarareo. */
  aloud = false;
  /** Cada cual con su voz: las orejas altas, más aguda; los grandes, más grave. */
  private pitchOf(who: GameNpc | null) { return who ? clamp(1.9 - who.rig.root.scale.y * who.rig.look.height * 0.85 + ((who.name.length * 7) % 10) * 0.025 - 0.1, 0.72, 1.5) : this.voicePitch; }
  speak(ch: string) {
    const who = this.scenarioDialogue ? this.dialogueNpc : null;
    const pitch = this.pitchOf(who);
    const text = this.dialogueFullText, from = this.dialogueRevealed, stop = text.slice(from).search(/[.!?…]/), left = stop < 0 ? text.length - from : stop;
    if (!this.aloud) audio.voiceBlip(ch, pitch, tuneOf(left, stop >= 0 && text[from + stop] === "?"));
    this.voiceEnergy = /[aeiouáéíóú]/i.test(ch) ? 1 : Math.max(this.voiceEnergy, 0.45);
  }

  private updateScenarioDialogue(dt: number) {
    if (!this.scenarioDialogue) return;
    this.dialogueOptionsAge += dt;
    if (!this.dialogueRevealActive) return;
    this.dialogueRevealAcc += dt;
    let changed = false;
    while (this.dialogueRevealed < this.dialogueFullText.length && this.dialogueRevealAcc >= 0.03) {
      this.dialogueRevealAcc -= 0.03;
      const ch = this.dialogueFullText[this.dialogueRevealed];
      this.dialogueRevealed += 1;
      changed = true;
      if (ch === " ") this.dialogueRevealAcc += 0.012;
      else this.speak(ch);
      if (/[.,!?;:]/.test(ch)) this.dialogueRevealAcc -= 0.12;
    }
    if (this.dialogueRevealed >= this.dialogueFullText.length) this.finishDialoguePage();
    else if (changed) {
      this.scenarioDialogue.revealed = this.dialogueRevealed;
      this.g.report.emitHud();
    }
  }

  /** Mueve el cursor de las respuestas. */
  moveDialogueCursor(step: number) {
    const dialogue = this.scenarioDialogue;
    if (!dialogue?.options) return;
    const count = dialogue.options.length;
    this.scenarioDialogue = { ...dialogue, cursor: (dialogue.cursor + step + count) % count };
    audio.sfx("thud");
    this.g.report.emitHud();
  }

  /** Acción principal: completa el texto, pasa página, elige la respuesta marcada o cierra. */
  advanceDialogue() {
    if (this.g.paused) return;
    if (this.g.tutorial && this.g.training.tutorialPhase === "talk") {
      this.g.training.advanceTutorialDialogue();
      return;
    }
    const dialogue = this.scenarioDialogue;
    if (!dialogue) return;
    if (this.dialogueRevealActive) this.finishDialoguePage();
    else if (dialogue.page < dialogue.pages) this.showDialoguePage(dialogue.page + 1);
    else if (dialogue.options) {
      // Margen breve para no elegir sin querer al pasar el texto deprisa.
      if (this.dialogueOptionsAge > 0.25) this.g.chats.chooseDialogue(dialogue.options[dialogue.cursor].id);
    } else {
      this.closeScenarioDialogue();
      this.g.report.emitHud();
    }
  }

  /** Mientras se habla nadie se mueve y el mando maneja las respuestas. */
  updateTalkScene(dt: number) {
    this.updateScenarioDialogue(dt);
    this.g.roads.traffic?.update(dt);
    if (this.g.tutorial) this.g.training.updateTutorialGuide(dt);
    for (const npc of this.g.npcs) npc.vx = npc.vz = 0;
    for (const { ally } of this.g.helpers) ally.stop();
    this.g.player.vx = this.g.player.vz = 0;
    this.g.input.x = this.g.input.y = 0;
    this.g.spraying = false;
    this.g.nearHeat = false;
    this.g.promptKind = null;
    this.g.promptNpc = null;
    this.g.promptTarget = null;
    audio.spray(false);
    const actor = this.speakingActor;
    const spot = this.scenarioDialogue ? this.talkSpot : null;
    const gap = spot ? Math.hypot(spot.x - this.g.player.x, spot.z - this.g.player.z) : 0;
    if (spot && gap > 0.03) {
      // Unos pasos hacia quien habla, andando de verdad.
      const step = Math.min(gap, 2.7 * dt);
      const vx = (spot.x - this.g.player.x) / gap;
      const vz = (spot.z - this.g.player.z) / gap;
      this.g.player.x += vx * step;
      this.g.player.z += vz * step;
      if (gap > 0.12) {
        this.g.player.vx = vx * 2.7;
        this.g.player.vz = vz * 2.7;
        this.g.stepAccum += step;
        if (this.g.stepAccum > 0.9) { this.g.stepAccum = 0; this.g.motion.footstep(this.g.player.x, this.g.player.z, 0.6); }
      }
    }
    // Sentado no gira el cuerpo: vuelve la cabeza.
    if (actor && !this.g.seats.seated) this.g.player.facing = gap > 0.35 ? Math.atan2(this.g.player.vx, this.g.player.vz) : this.talkAngle(this.g.player, actor);
    const tilt = Math.abs(this.g.pad.move.y) > 0.5 ? Math.sign(this.g.pad.move.y) : 0;
    if (tilt && !this.dialoguePadHeld) this.moveDialogueCursor(-tilt);
    this.dialoguePadHeld = tilt !== 0;
    if (this.g.interactQueued) {
      this.g.interactQueued = false;
      this.advanceDialogue();
    }
  }
}
