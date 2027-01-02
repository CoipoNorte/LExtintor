import { audio } from "../audio/audio";
import { CAPTAIN } from "../dialogue/story";
import { ZONE_LABEL } from "../rules/agenda";
import { BRIGADE, GEAR } from "../rules/brigade";
import { LEARNED } from "../dialogue/companyLines";
import { BOTTLES, BOTTLE_TOP, BRANCH_TASTE, BRANCH_TOP, CRAFTS, CRAFT_TOP, GAIN, HEAT, SCHOOL, Skills, bottlePrice, branchPrice, craftPrice, gain, CRAFT_HALF, heatLimit, schoolOf, trialNeeds, type Craft } from "../rules/skills";
import { trustText } from "../rules/tokens";
import { has } from "../rules/unlocks";
import { bottleEffect, controlEffect, toNextFire } from "../rules/trainingSheet";
import { TRADES, branchEffect, branchOf } from "../rules/trades";
import { trialSpec } from "../sites/trialRoom";
import type { ScenarioId } from "../world/scenarios";
import { COIN_HOW } from "./constants";
import { coinsText } from "../actors/wardrobe";
import type { GameNpc, ScenarioDialogueOption } from "./types";
import { System } from "./system";

const pct = (n: number) => `${Math.round(n * 100)} %`;
/** Con quién se mejora: un solo menú para extintores, control de focos y resistencia al calor. */
export class Upgrades extends System {
  readonly skills = new Skills();
  private back = "close";

  /** ¿Se cumplió lo que piden para la próxima prueba del ABC? */
  get ready() { return this.missions >= trialNeeds(this.skills.level("ABC")); }
  /** Misiones de brigada ya entregadas en todo el mundo: es lo que miran los científicos. */
  get missions() { return (Object.keys(BRIGADE) as ScenarioId[]).reduce((sum, zone) => sum + this.g.missions.squad.finished(zone), 0); }

  open(npc: GameNpc, text = "", back = this.back) {
    this.back = back;
    const { skills } = this, zone = this.g.scenarioId, bottle = schoolOf(zone), { squad } = this.g.missions;
    const craft = (id: Craft) => { const level = skills.craft(id); return { id: `train:${id}`, label: `${CRAFTS[id].label}, nivel ${level} de ${CRAFT_TOP}${level < CRAFT_TOP ? ` · ${coinsText(craftPrice(level))}` : " (máximo)"}` }; };
    const options: ScenarioDialogueOption[] = [];
    if (bottle) {
      const level = skills.level(bottle), top = level >= BOTTLE_TOP;
      options.push(bottle === "ABC" ? { id: "train:trial", label: top ? `Extintor ABC: nivel ${BOTTLE_TOP} (máximo)` : `Extintor ABC, nivel ${level} de ${BOTTLE_TOP}: Sala de pruebas` }
        : { id: `train:${bottle}`, label: `Extintor ${bottle}, nivel ${level} de ${BOTTLE_TOP}${top ? " (máximo)" : ` · ${coinsText(bottlePrice(level))}`}` });
    }
    const clock = squad.price("clock");
    options.push(craft("control"), craft("heat"), { id: "train:clock", label: `${GEAR.clock.label}, nivel ${squad.level("clock")}${clock === null ? " (máximo)" : ` · ${coinsText(clock)}`}` }, { id: "train:where", label: "¿Dónde mejoro cada extintor?" }, { id: "train:back", label: "Volver" });
    this.g.talk.openScenarioDialogue(npc, npc.name, `${text || "Cada foco cansa menos si mejoras. ¿Qué entrenamos?"}\nLlevas ${coinsText(this.g.coins.left)}.`, options);
  }

  choose(id: string, npc: GameNpc | null) {
    // La charla también se da en la reunión, con toda la compañía delante.
    if (id === "train:lesson" || !npc) { this.lesson(npc); return; }
    const { skills } = this, what = id.slice(6), { squad } = this.g.missions;
    if (what === "back") { if (this.back === "bombero-menu" || this.back === "brigada:menu") this.g.chats.chooseDialogue(this.back); else this.g.talk.closeScenarioDialogue(); return; }
    if (what.startsWith("branch")) { this.chooseBranch(npc, what === "branch:learn"); return; }
    if (what === "menu") { this.open(npc); return; }
    if (what === "where") { this.open(npc, this.where()); return; }
    if (what === "trial") { this.offerTrial(npc); return; }
    if (what === "enter") { this.g.trial.enter(); return; }
    if (what === "clock") {
      const price = squad.price("clock");
      if (price === null) this.open(npc, "La radio ya no da más. Tú sí.");
      else if (!this.g.coins.spend(price)) this.open(npc, `Te faltan ${coinsText(price - this.g.coins.left)}. ${COIN_HOW}`);
      else { squad.upgrade("clock"); this.cheer("clock"); this.open(npc, GEAR.clock.note); }
      return;
    }
    if (what === "control" || what === "heat") {
      const level = skills.craft(what), price = craftPrice(level);
      if (level >= CRAFT_TOP) { this.open(npc, `${CRAFTS[what].label}: nivel ${CRAFT_TOP}. No hay más que enseñarte.`); return; }
      if (!this.g.coins.spend(price)) { this.open(npc, `Te faltan ${coinsText(price - this.g.coins.left)}. ${COIN_HOW}`); return; }
      skills.train(what);
      this.cheer("general");
      this.open(npc, what === "control" ? `¡Nivel ${level + 1}! Ahora ${controlEffect(level + 1)}.` : skills.limit > heatLimit(level) ? `¡Nivel ${level + 1}! Ahora aguantas hasta que ardan ${skills.limit} focos a la vez.` : `¡Nivel ${level + 1}! Te faltan ${toNextFire(level + 1)} para aguantar un foco extra.`);
      return;
    }
    const bottle = BOTTLES.find((b) => b === what);
    if (!bottle || bottle === "ABC" || schoolOf(this.g.scenarioId) !== bottle) { this.open(npc); return; }
    const level = skills.level(bottle), price = bottlePrice(level);
    if (level >= BOTTLE_TOP) { this.open(npc, `Del extintor ${bottle} ya sabes más que yo.`); return; }
    if (!this.g.coins.spend(price)) { this.open(npc, `Te faltan ${coinsText(price - this.g.coins.left)}. ${COIN_HOW}`); return; }
    skills.raise(bottle);
    this.cheer(bottle);
    this.open(npc, `¡Extintor ${bottle}, nivel ${level + 1}! Ahora ${bottleEffect(level + 1)}, aquí y en todas partes.`);
  }
  /** Lo que enseña este vecino, si ya confía en ti. */
  branchOptions(name: string): ScenarioDialogueOption[] {
    const lesson = branchOf(name);
    return lesson && (lesson.branch !== "calm" || has("calma")) && this.g.purse.rank(lesson.token) ? [{ id: "train:branch", label: `Aprender: ${TRADES[lesson.branch].label.toLowerCase()}` }] : [];
  }
  private chooseBranch(npc: GameNpc, pay: boolean) {
    const lesson = branchOf(npc.name);
    if (!lesson) return;
    const { branch, token } = lesson, { skills } = this, top = BRANCH_TOP[branch], rank = this.g.purse.rank(token);
    const show = (text: string) => {
      const level = skills.branch(branch), open = level < top && (rank > 1 || level < BRANCH_TASTE);
      this.g.talk.openScenarioDialogue(npc, npc.name, text, [...(open ? [{ id: "train:branch:learn", label: `Nivel ${level + 1} de ${top} · ${coinsText(branchPrice(branch, level))}` }] : []), { id: "close", label: open ? "Otro día" : "¡Gracias!" }]);
    };
    const level = skills.branch(branch), price = branchPrice(branch, level);
    if (level >= top) { show(`${TRADES[branch].label}: nivel ${top}. Ya no te enseño yo: aprendemos juntos.`); return; }
    if (rank < 2 && level >= BRANCH_TASTE) { show(`Lo demás es oficio, y el oficio se enseña a los de casa: confianza ${trustText(this.g.purse.of(token))}.`); return; }
    if (!pay) { show(`${TRADES[branch].note} Con el nivel ${level + 1}, ${branchEffect(branch, level + 1)}. Llevas ${coinsText(this.g.coins.left)}.`); return; }
    if (!this.g.coins.spend(price)) { show(`Te faltan ${coinsText(price - this.g.coins.left)}. ${COIN_HOW}`); return; }
    skills.learn(branch);
    this.g.shops.usePerks();
    this.cheer(branch);
    this.g.report.emitHud();
    show(`${LEARNED[branch]} Nivel ${level + 1}: ${branchEffect(branch, level + 1)}.`);
  }
  private cheer(id: string) {
    this.g.course.note({ kind: "train", id });
    audio.sfx("clear", 0.5);
    this.g.cheer = Math.max(this.g.cheer, 1.2);
    this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, 26);
  }
  private where() {
    return BOTTLES.map((b) => `${b}: ${ZONE_LABEL[SCHOOL[b]]} (nivel ${this.skills.level(b)})`).join(" · ") + ".";
  }

  /** La charla de la Estación 19: todo lo que se puede mejorar, y dónde. */
  lesson(npc: GameNpc | null) {
    const { skills } = this;
    this.g.talk.openScenarioDialogue(npc, npc?.name ?? CAPTAIN, [
      "Partes con casco prestado, así que un foco te va a costar. Es normal. Aquí nadie nació sabiendo.",
      "Cada extintor sube veinte niveles, y lo enseña quien más lo usa: el A en el Forestal, el B en la Gasolinera, el BC en el Centro de datos, el D en la Fundidora y el K en el Restaurante. Se pagan con monedas, como todo.",
      `El ABC es otra cosa. Se mejora en el Laboratorio, con pruebas. Te dejan entrar cuando cumples misiones por el mundo: al principio, dos por cada nivel. Llevas ${this.missions}.`,
      `Después está lo tuyo, que sirve con cualquier extintor. Control de focos, cuarenta niveles: apagas mucho antes y el chorro llega hasta un ${pct(gain(GAIN.reach, CRAFT_TOP, CRAFT_HALF))} más lejos.`,
      `Y resistencia al calor, otros cuarenta. Hoy, con ${skills.limit} focos a la vez se acaba. Al máximo aguantas hasta ${HEAT.to}. El calor cansa antes que el miedo.`,
      "Control y resistencia te los entrena cualquier bombero. Yo también. Y los vecinos enseñan lo suyo a quien se gana su emblema: calmar, cultivar, excavar, fotografiar y hasta doblar la mochila.",
      "Todo está apuntado en Pausa, en «Mejoras». Pregúntame cuando quieras.",
    ].join("\n"), this.g.seats.lounge?.held ? [{ id: "story:tower", label: "¡Al Edificio X!" }, { id: "train:lesson", label: "Repetir la charla" }, { id: "story:look", label: "Primero miro la estación" }]
      : [...(npc ? [{ id: "train:menu", label: "Quiero mejorar" }] : []), { id: "train:lesson", label: "Repetir la charla" }, { id: "close", label: "¡Entendido!" }]);
  }

  private offerTrial(npc: GameNpc) {
    const level = this.skills.level("ABC"), needs = trialNeeds(level);
    if (level >= BOTTLE_TOP) { this.open(npc, "Veinte pruebas, veinte. Los de la bata ya no saben qué quemar."); return; }
    if (this.missions < needs) { this.open(npc, `Para la prueba ${level + 1} hacen falta ${needs} misiones de brigada, en cualquier zona. Llevas ${this.missions}. Busca a quien lleva la brigada de cada lugar.`); return; }
    const spec = trialSpec(level + 1);
    this.g.talk.openScenarioDialogue(npc, npc.name, `Prueba ${spec.level}: ${spec.fires} focos en ${spec.rooms} habitaciones, sin pausa. Suena «pi, pi, pi» y empieza. Con ${this.skills.limit} focos a la vez se acaba. Ah, y el espejo no es un espejo. Yo no te dije nada.`, [{ id: "train:enter", label: "¡Entrar!" }, { id: "train:menu", label: "Todavía no" }]);
  }
}
