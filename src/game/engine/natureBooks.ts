import { FaunaBook, faunaPlaces } from "../actors/faunaLife";
import type { FaunaKind } from "../actors/chileFauna";
import { audio } from "../audio/audio";
import { GARDEN, RELIC_DONE, TIER_DONE } from "../dialogue/trailLines";
import { tierJustDone } from "../rules/trailQuests";
import { storeTrail } from "../save/trailSave";
import { FloraBook, floraKind, type FloraId } from "../world/nativeFlora";
import { getScenario, type ScenarioId } from "../world/scenarios";
import { rand } from "./constants";
import { System } from "./system";

/** Álbum de animales, herbario y lo que Flora enseña: mirar, leer, limpiar y sembrar. */
export class NatureBooks extends System {
  private faunaBook = new FaunaBook();
  /** Mirar un animal: su ficha, y si es nuevo, al álbum. */
  observeFauna(kind: FaunaKind) {
    const book = this.faunaBook;
    const fresh = book.add(kind.id);
    if (this.g.camp) this.g.camp.comment(kind.name, kind.fact); else this.g.stroll.guide?.say(kind.name, kind.fact);
    if (!fresh) return;
    audio.sfx("pickup");
    this.g.shops.pay("mariquita", 2);
    this.g.callbacks.onToast(`${kind.name}, al álbum. ${book.hint(this.g.scenarioId ? faunaPlaces(this.g.scenarioId, this.g.place, this.g.level) : [])}`, "good");
    if (book.done) { this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, 60); this.g.callbacks.onUnlock("degu"); }
  }

  floraBook = new FloraBook();
  /** El letrero que se está leyendo: la cámara se acerca a él. */
  signLook: { x: number; z: number } | null = null;
  /** Leer un letrero: la planta, su dato y, si es nueva, al herbario. */
  readFlora(id: FloraId, at: { x: number; z: number }) {
    const book = this.floraBook, kind = floraKind(id), fresh = book.add(id);
    this.g.controls.resetInput();
    this.g.actionCooldown = 0.4;
    this.g.talk.openScenarioDialogue(null, `${kind.name} · ${kind.latin}`, kind.fact, null);
    this.signLook = { x: at.x, z: at.z };
    if (!fresh) return;
    audio.sfx("pickup");
    this.g.shops.pay("rosa", 1);
    this.g.callbacks.onToast(`${kind.name}, al herbario. ${book.hint(this.g.level.flora ?? [], (zone) => getScenario(zone as ScenarioId)?.name ?? zone)}`, "good");
    if (book.done) { this.g.shops.pay("rosa", 10); this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, 60); }
  }
  /** Semillas en las botas: una flor cada pocos pasos. */
  private seed = 0;
  sowSteps(dt: number) {
    if (!this.g.purse.has("rosa") || !this.g.bloom || this.g.place === "tent" || this.g.place === "cabin") return;
    this.seed += Math.hypot(this.g.player.vx, this.g.player.vz) * dt;
    if (this.seed < 2.6) return;
    this.seed = 0;
    this.g.puffs.spawn(this.g.player.x, 0.1, this.g.player.z, rand(-0.2, 0.2), 0.7, rand(-0.2, 0.2), 0.9, 0xf4a6b8, 0.12, 0.3, 0.3);
    this.g.bloom.sprout(this.g.player.x - Math.sin(this.g.player.facing) * 0.4, this.g.player.z - Math.cos(this.g.player.facing) * 0.4);
  }

  /** Todo limpio: Flora comenta la ronda y, si toca, celebra la etapa. */
  finishRelics() {
    const { relic, save } = this.g.quests;
    const npc = this.g.npcs.find((n) => n.id === "flora");
    if (!npc || !relic) return;
    if (this.paidRelic !== relic) { this.paidRelic = relic; this.g.shops.pay("cobre", 2); const metal = this.g.stage.relics(); if (metal) { this.g.talk.openScenarioDialogue(npc, npc.name, metal, [{ id: "flora-stop", label: "¡Voy al aro!" }]); return; } }
    const tier = tierJustDone(save);
    const more = [{ id: "relic-more", label: "Buscar más" }, { id: "flora-stop", label: "Recuperar el extintor" }];
    if (tier) {
      save.told = tier;
      storeTrail(save);
      this.g.burstConfetti(npc.x, 1, npc.z, 50);
      this.g.talk.openScenarioDialogue(npc, npc.name, TIER_DONE[tier - 1], tier === 3 ? [{ id: "flora-wood", label: "¡Gracias, Flora!" }] : more);
      return;
    }
    const kind = relic.found.some((f) => f.kind !== "scrap") ? "statue" : "scrap";
    this.g.talk.openScenarioDialogue(npc, npc.name, this.g.chats.nextLine(`relic-${kind}`, RELIC_DONE[kind]), more);
  }

  /** Flora se acerca a despedir la clase. */
  private paidRelic: object | null = null;
  private paidClass: object | null = null;
  finishClass(level: number) {
    const { garden } = this.g.quests;
    if (garden && this.paidClass !== garden) { this.paidClass = garden; this.g.shops.pay("rosa", 3); this.g.course.note({ kind: "garden" }); }
    const npc = this.g.npcs.find((n) => n.id === "flora");
    if (!npc) { this.g.quests.stopErrand(); }
    if (!npc) { if (level === 2) this.g.callbacks.onUnlock("flora"); return; }
    const near = this.g.nav?.nearestFree(this.g.player.x + 1.1, this.g.player.z + 0.5);
    if (near) { npc.x = npc.homeX = near.x; npc.z = npc.homeZ = near.z; }
    this.g.burstConfetti(npc.x, 1, npc.z, 50);
    audio.sfx("clear");
    this.g.talk.openScenarioDialogue(npc, npc.name, GARDEN[level].done, level === 2 ? [{ id: "flora-unlock", label: "¡Qué ilusión!" }] : [{ id: "flora-more", label: "Buscar más flores" }, { id: "flora-stop", label: "Recuperar el extintor" }]);
  }
}
