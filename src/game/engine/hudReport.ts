import type { FurnitureDef } from "../world/levelTypes";
import { Ending } from "../sites/ending";
import { SCENE_NAMES } from "../dialogue/moreLines";
import { TOKEN_IDS } from "../rules/tokens";
import { TUTORIAL_COMPLETE_MESSAGE, TUTORIAL_STAGES } from "../world/tutorial";
import { audio } from "../audio/audio";
import { canExtinguish, idealExtinguisherForFireType } from "../rules/extinguishers";
import { getScenario } from "../world/scenarios";
import { heroInfo } from "../actors/hero";
import { FOREST_KEY, ROLE_TITLES, SITE_OFFERS, clamp } from "./constants";
import type { GameNpc, HudState, KeyFolk, TutorialHud } from "./types";
import { has, mayPlay } from "../rules/unlocks";
import { System } from "./system";

/** Resume la partida para la interfaz. */
export class HudReport extends System {
  /** Todos los vecinos de esta zona, con su cara. */
  private folk() {
    if (!this.g.scenarioId || !this.g.lolaMap.open) return null;
    const list: NonNullable<HudState["folk"]> = this.g.npcs.map((n) => ({ name: n.name.replace(/^Conejo /, ""), x: n.x, z: n.z, fur: n.rig.look.fur, mark: n.rig.look.mark, species: n.rig.look.species ?? "rabbit" }));
    if (this.g.place !== "camp") return list;
    const at = (name: string, f: FurnitureDef | undefined, fur: string, mark: string, species: string) => { if (f && !list.some((n) => n.name === name)) list.push({ name, x: f.x, z: f.z, fur, mark, species }); };
    for (const f of this.g.level.furniture) if (f.kind === "tower" && SCENE_NAMES[f.id]) at(SCENE_NAMES[f.id], f, "#e8d3b0", "#b98a5a", "rabbit");
    at("Anya", this.g.level.furniture.find((f) => f.kind === "cabin"), "#e58a4e", "#7a4b35", "fox");
    return list;
  }
  private goalName(): string | null {
    if (this.g.trial.active) return this.g.trial.tracker;
    if (this.g.site?.beacon()) return "Hay una avería: arréglala antes de que crezca.";
    if (this.g.reserve.blaze) return this.g.reserve.blaze.tracker;
    if (this.g.incidents?.tracker && !this.g.missions.engaged) return this.g.incidents.tracker;
    if (this.g.cares.delivery?.phase === "stay" && !this.g.cares.care?.task) return "Llegó el camión: revisa las tres cajas junto a la vereda.";
    const task = !this.g.scenarioWaveActive && this.g.cares.care?.task;
    if (task && this.g.cares.care!.beacon()) return `${task.title}, con ${task.giver}: ${this.g.cares.careBook.count(task)} de ${task.spots.length}.`;
    return this.g.scenarioId ? this.g.cares.bathing?.tracker ?? (this.g.scenarioWaveActive ? null : this.g.missions.trek?.tracker) ?? this.g.field.tracker ?? this.g.cares.errands.tracker ?? this.g.missions.squad.tracker(this.g.scenarioId) ?? (this.g.cares.shut ? "Playa cerrada por el derrame: habla con Petrela y Marejada." : this.g.cares.spilled ? "El río viene cobrizo: habla con Nevada, Don Canelo y Tagüita." : null) ?? (this.g.quests.beacon ? "Sigue la señal verde de tu encargo." : null) ?? this.g.hints.nudge?.line ?? null : null;
  }
  /** Quién importa ahora mismo en este mapa, sin necesidad del Mapa de Lola. */
  keyFolk(): KeyFolk[] {
    if (!this.g.scenarioId) return [];
    const out = this.g.siteDef?.out;
    const list: KeyFolk[] = [];
    const add = (n: GameNpc, role: KeyFolk["role"], note: string) => list.push({ name: n.name.replace(/^Conejo /, ""), role, note, x: n.x, z: n.z, fur: n.rig.look.fur, mark: n.rig.look.mark, species: n.rig.look.species ?? "rabbit" });
    for (const n of this.g.npcs) {
      if (n === this.g.company.buddy || n.role === "zorro" && this.g.helpers.find((h) => h.npc === n)?.ally.mode === "follow") { add(n, "mate", "Va contigo"); continue; }
      const sets = this.g.cares.care?.setsOf(n.name) ?? [];
      const open = has("encargos") ? sets.find((set) => !this.g.cares.careBook.full(set)) : undefined;
      if (open) add(n, this.g.cares.care?.task === open ? "active" : "mission", open.title);
      else if (out && n.name === out.finale.who && this.g.cares.care?.complete && !sets.length) add(n, "mission", "Tiene algo que decirte");
      else if (!out && this.g.place === "camp" && FOREST_KEY[n.name]) { if (FOREST_KEY[n.name][0] !== "mission" || has("salidas")) add(n, FOREST_KEY[n.name][0], FOREST_KEY[n.name][1]); }
      else if (n.role && ["lider", "bombero", "rescatista", "instructor"].includes(n.role)) add(n, "guide", n.job ?? ROLE_TITLES[n.role]);
      else if (SITE_OFFERS[n.name]?.some(mayPlay)) add(n, "trade", "Juega contigo");
    }
    return list;
  }

  emitHud() {
    audio.setIntensity(Math.max(this.g.panic / 100, (this.g.fires.length - 3) / 5));
    const wrongTarget = this.g.targetFire && this.g.targetInRange && !canExtinguish(this.g.targetFire.fireType, this.g.extinguisherType) ? this.g.targetFire : null;
    const scenarioDef = this.g.scenarioId ? getScenario(this.g.scenarioId) : undefined;
    const hint = this.g.nearHeat
      ? "¡FUEGO DEMASIADO CERCA!"
      : this.g.scenarioId
        ? this.g.promptKind === "exit"
          ? "PULSA ACCIÓN PARA SALIR"
          : this.g.promptKind === "talk"
          ? "PULSA ACCIÓN PARA HABLAR"
          : !this.g.scenarioWaveActive && this.g.fires.length === 0
            ? this.g.scenarioWave === 0
              ? "HABLA CON EL CONEJO INSTRUCTOR PARA EMPEZAR LA OLEADA"
              : "DESCANSA EN EL CENTRO Y HABLA CON EL INSTRUCTOR"
            : this.g.site ? "MIRA LA LETRA DEL FUEGO Y ELIGE EL EXTINTOR" : `APAGA EL FUEGO CLASE ${scenarioDef?.fireType ?? "A"}`
        : this.g.tutorial
        ? this.g.training.playerFallPhase !== "none"
          ? "¡TE CAES POR EL AGUJERO!"
          : this.g.training.tutorialDone
            ? this.g.lab?.message ? "LABORATORIO SECRETO" : "SAL POR LA PUERTA DE MOMO →"
            : this.g.training.tutorialPhase === "talk"
              ? "ESCUCHA AL PROFESOR MARA: PULSA ACCIÓN PARA SEGUIR"
              : this.g.training.tutorialPhase === "guide"
                ? "SIGUE AL PROFESOR AL SIGUIENTE CUARTO →"
                : this.g.training.scientistRescue !== "none"
                  ? "EL PROFESOR MARA APAGA EL FUEGO"
                  : `APAGA EL FUEGO CLASE ${TUTORIAL_STAGES[Math.min(this.g.training.tutorialRoom, TUTORIAL_STAGES.length - 1)].fireType}`
        : this.g.cleared
          ? "ESCALERA ABIERTA →"
          : this.g.promptKind === "cheese"
            ? `PULSA ACCIÓN PARA COMER: ${heroInfo(this.g.heroId).treat.one}`
            : wrongTarget
              ? `FUEGO ${wrongTarget.fireType}: USA EL ${idealExtinguisherForFireType(wrongTarget.fireType)} (B)`
              : this.g.spraying
                ? "ROCIANDO"
                : "APAGA LOS FOCOS";
    let tutorial: TutorialHud | null = null;
    if (this.g.tutorial) {
      const total = TUTORIAL_STAGES.length;
      if (this.g.training.tutorialDone) {
        tutorial = {
          room: total,
          total,
          fireType: "K",
          speaker: this.g.who === "scientist" ? "Momo" : "Profesor Mara",
          message: this.g.lab?.message ?? TUTORIAL_COMPLETE_MESSAGE,
          revealed: this.g.lab?.message?.length ?? (this.g.training.tutorialRevealActive
            ? Math.min(this.g.training.tutorialReveal, TUTORIAL_COMPLETE_MESSAGE.length)
            : TUTORIAL_COMPLETE_MESSAGE.length),
          page: 1,
          pages: 1,
          canAdvance: false,
          phase: "done",
          done: true,
        };
      } else {
        const stage = TUTORIAL_STAGES[Math.min(this.g.training.tutorialRoom, total - 1)];
        if (this.g.training.tutorialPhase === "guide") {
          const text = this.g.training.tutorialGuideMessage;
          tutorial = {
            room: this.g.training.tutorialRoom + 1,
            total,
            fireType: stage.fireType,
            speaker: this.g.who === "scientist" ? "Momo" : "Profesor Mara",
            message: text,
            revealed: this.g.training.tutorialRevealActive ? Math.min(this.g.training.tutorialReveal, text.length) : text.length,
            page: 1,
            pages: 1,
            canAdvance: false,
            phase: "guide",
            done: false,
          };
        } else {
          const text = this.g.training.tutorialOverrideMessage || this.g.training.tutorialPages[this.g.training.tutorialPage] || stage.pages[0];
          tutorial = {
            room: this.g.training.tutorialRoom + 1,
            total,
            fireType: stage.fireType,
            speaker: this.g.who === "scientist" ? "Momo" : "Profesor Mara",
            message: text,
            revealed: this.g.training.tutorialRevealActive ? Math.min(this.g.training.tutorialReveal, text.length) : text.length,
            page: this.g.training.tutorialPage + 1,
            pages: this.g.training.tutorialPages.length,
            canAdvance: this.g.training.tutorialPhase === "talk",
            phase: this.g.training.tutorialPhase,
            done: false,
          };
        }
      }
    }
    this.g.callbacks.onHud({
      floor: this.g.floor,
      score: this.g.score,
      activeFires: this.g.fires.length,
      initialFires: this.g.initialFires,
      npcTotal: this.g.npcs.filter((n) => !n.carefree).length,
      npcRescued: this.g.rescuedCount,
      panic: this.g.panic,
      spreadRemaining: Math.max(0, this.g.spreadRemaining),
      spreadTotal: this.g.spreadTotal,
      playerX: this.g.player.x,
      playerZ: this.g.player.z,
      fires: this.g.fires.map((f) => ({ x: f.spawn.x, z: f.spawn.z, hp: clamp(f.hp / f.maxHp, 0, 1), fireType: f.fireType })),
      npcs: this.g.npcs.map((n) => ({ x: n.x, z: n.z, state: n.state })),
      folk: this.folk(),
      lolaLeft: this.g.lolaMap.left,
      picnics: this.g.picnics(),
      waypoint: this.g.way.spot,
      mission: this.g.signpost.card(),
      lesson: this.g.course.lessonHud(),
      goal: this.g.site ? this.g.reserve.blaze ? this.g.reserve.blaze.beacon : this.g.site.beacon() ?? (this.g.scenarioWaveActive ? null : (this.g.incidents?.tracker && !this.g.missions.engaged ? this.g.incidents.beacon : null) ?? this.g.cares.care?.beacon() ?? null) : this.g.scenarioId ? (this.g.incidents?.tracker && !this.g.missions.engaged ? this.g.incidents.beacon : null) ?? this.g.field.beacon ?? this.g.quests.beacon ?? null : null,
      goalName: this.goalName(),
      playerFacing: this.g.player.facing,
      viewFacing: this.g.camera3d.chasing ? Math.atan2(this.g.cameraDir.x, this.g.cameraDir.z) : Math.PI * 1.25,
      people: this.keyFolk(),
      cleared: this.g.cleared,
      nearHeat: this.g.nearHeat,
      spraying: this.g.spraying,
      targetLocked: this.g.targetInRange,
      promptKind: this.g.promptKind,
      promptCamp: this.g.promptSpot?.kind ?? null,
      promptLabel: this.g.promptLabel,
      promptAlt: this.g.prompts.promptAlt,
      triumph: this.g.triumph.now,
      flight: this.g.flight?.kind ?? null,
      ending: this.g.flight instanceof Ending ? this.g.flight.hud : null,
      promptAt: this.g.promptTarget,
      streak: this.g.streak,
      hint,
      stairs: this.g.level.stairs,
      elapsed: this.g.elapsed,
      extinguisher: this.g.extinguisherType,
      shovel: this.g.quests.armed,
      nearExtinguisher: this.g.holster.isNearExtinguisher(),
      targetType: this.g.targetFire && this.g.targetInRange ? this.g.targetFire.fireType : null,
      tutorial,
      activity: (this.g.arcade && this.g.games.arcadeHud(this.g.arcade)) ?? this.g.camp?.hud() ?? (this.g.office?.caption
        ? { kind: "sit", active: false, view: "world", hint: null, action: null, leave: null, result: null, caption: this.g.office.caption, arrows: null, aim: null }
        : this.g.stroll.guide?.caption
          ? { kind: "sit", active: false, view: "world", hint: null, action: null, leave: null, result: null, caption: { ...this.g.stroll.guide.caption }, arrows: null, aim: null }
          : null),
      bag: this.g.scenarioId ? [...this.g.larder.bag] : [],
      fruit: this.g.scenarioId ? this.g.larder.picked : 0,
      tokens: this.g.scenarioId && has("emblemas") ? TOKEN_IDS.map((id) => ({ id, count: this.g.purse.of(id) })).filter((t) => t.count > 0) : [],
      visit: this.g.trips.visit?.text(this.g.floor) ?? null,
      coins: !this.g.trips.visit && !this.g.tutorial ? this.g.coins.left : null,
      xUsed: this.g.xUsed,
      treat: heroInfo(this.g.heroId).kind,
      dialogue: this.g.talk.scenarioDialogue ?? (tutorial?.phase === "talk" ? {
        speaker: tutorial.speaker, role: this.g.who === "scientist" ? "Profe suplente (disfrazado)" : `Clase de fuego ${tutorial.fireType}`, tone: "#6d8fa3", text: tutorial.message, revealed: tutorial.revealed,
        page: tutorial.page, pages: tutorial.pages, options: null, cursor: 0,
      } : null),
      scenario: this.g.scenarioId && scenarioDef
        ? {
            id: this.g.scenarioId,
            name: scenarioDef.name,
            sky: this.g.light.skyHud(),
            time: this.g.scenarioTime,
            intensity: this.g.scenarioIntensity,
            calmed: this.g.scenarioCalmed,
            maxRabbits: scenarioDef.maxRabbits,
            extinguisher: this.g.extinguisherType,
            fireType: scenarioDef.fireType,
            maxFires: this.g.upgrades.skills.limit,
            radio: this.g.stage.roots.radio,
            wave: this.g.scenarioWave,
            waveActive: this.g.scenarioWaveActive,
            remaining: this.g.scenarioRemaining,
            activeFires: this.g.fires.length,
            points: this.g.scenarioPoints,
            duel: this.g.duel ? {
              rival: this.g.fox?.npc.name ?? "Nickolai", level: this.g.duel.level.name, fires: this.g.duel.level.fires, rabbits: this.g.duel.level.rabbits,
              me: { ...this.g.duel.me }, them: { ...this.g.duel.them }, countdown: this.g.duel.countdown,
            } : null,
            indoors: this.g.indoors,
            tent: this.g.place === "tent" ? this.g.level.layoutName : null,
            site: !!this.g.site,
            alert: this.g.site?.alert() ?? null,
            quest: this.g.trips.drill ? `${this.g.trips.drill.def.name}: ${this.g.fires.length + this.g.trips.drill.waiting} focos · ${Math.ceil(this.g.trips.drill.left)} s` : this.g.site ? this.g.cares.care?.tracker() ?? this.g.site.tracker() : (this.g.place === "camp" ? this.g.quests.tracker : null) ?? this.g.field.tracker ?? this.g.larder.tracker,
            wild: this.g.onMeadow ? "trail" : this.g.place === "ancient" ? "ancient" : null,
            companion: this.g.pal?.npc.name ?? null,
            companionKind: this.g.pal?.kind ?? null,
            timedOut: this.g.scenarioTimedOut,
          }
        : null,
    });
  }
}
