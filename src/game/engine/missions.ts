import type { GearId } from "../rules/brigade";
import type { TrekKind } from "../rules/expeditions";
import { BRIGADE, BrigadeBook, GEAR, brigadeSpot } from "../rules/brigade";
import { Expedition, ExpeditionBook, TREKS, TREK_SUITS, TREK_ZONES, trekHow, trekLabel } from "../rules/expeditions";
import { MEDALS } from "../rules/tokens";
import { audio } from "../audio/audio";
import { coinsText, findSuit, wardrobe } from "../actors/wardrobe";
import { findDecor, home } from "../rules/home";
import { COIN_HOW, rand } from "./constants";
import type { GameNpc } from "./types";
import { System } from "./system";

/** Puntos por misión entregada. */
const MISSION_POINTS = 60;

/** Misiones de la brigada, mejoras de equipo y expediciones. */
export class Missions extends System {
  // ------------------------------------------------------------ la brigada
  readonly squad = new BrigadeBook();
  /** Con un encargo entre manos no nace ningún foco que lo interrumpa. Las misiones de apagar, claro, no cuentan. */
  get engaged() {
    const { g } = this, zone = g.scenarioId, now = zone && this.squad.active(zone) && !this.squad.ready(zone) ? this.squad.mission(zone) : null;
    return !!now && now.duty !== "fire" && now.duty !== "ideal" || !!this.trek?.kind || !!g.quests.tracker || !!g.field.tracker || !!g.larder.tracker || !!g.cares.care?.task || !!g.cares.bathing?.tracker || !!g.cares.errands.tracker;
  }
  /** Apunta lo hecho en la misión de la zona. */
  enlist(duty: Parameters<BrigadeBook["note"]>[1], id?: string) {
    if (this.g.tutorial || this.g.demo || this.g.duel) return;
    const over = this.squad.note(this.g.scenarioId, duty, id);
    if (over) { audio.sfx("clear", 0.5); this.g.callbacks.onToast(`Misión cumplida: ${over.title}. Vuelve con ${BRIGADE[this.g.scenarioId!].name}.`, "good"); }
  }
  /** Quien dirige el control de focos espera cerca de donde se empieza. */
  spawnBrigade() {
    const zone = this.g.scenarioId;
    if (!zone || !BRIGADE[zone] || !this.g.nav) return;
    const site = this.g.siteDef, at = brigadeSpot(this.g.level, this.g.nav, [...this.g.npcs, ...(site?.plan.hazards ?? [])], site?.traffic?.routes.map((r) => r.points));
    if (!at) return;
    const { name, job, look, lines } = BRIGADE[zone];
    const npc = this.g.people.makeNpc({ id: "brigada", roomId: 0, ...at }, undefined, { role: "paseante", name, homeX: at.x, homeZ: at.z, homeRadius: 0.5 }, look);
    npc.job = job;
    npc.lines = [...lines];
    npc.facing = Math.PI * 0.25;
    this.g.npcs.push(npc);
    this.trek = new Expedition({
      zone, level: this.g.level, nav: this.g.nav, world: this.g.levelGroup, builder: this.g.builder, mobile: this.g.mobile, player: this.g.player, book: this.trekBook,
      busy: [...this.g.npcs, ...(site?.plan.hazards ?? [])], roads: site?.traffic?.routes.map((r) => r.points),
      spraying: () => this.g.spraying,
      puff: (x, y, z, color, count) => { for (let i = 0; i < count; i++) this.g.puffs.spawn(x + rand(-0.2, 0.2), y, z + rand(-0.2, 0.2), rand(-0.8, 0.8), rand(0.5, 1.5), rand(-0.8, 0.8), rand(0.4, 0.8), color, 0.13, 0.4, 0.6); },
      sfx: (name, volume) => audio.sfx(name, volume),
      toast: (text, tone) => this.g.callbacks.onToast(text, tone),
      end: (kind, medal, text) => this.endTrek(kind, medal, text),
    });
  }
  // ------------------------------------------------------------ expediciones
  private readonly trekBook = new ExpeditionBook();
  trek: Expedition | null = null;
  private endTrek(kind: TrekKind, medal: 0 | 1 | 2 | 3, text: string) {
    const coins = medal * 4;
    if (!medal) { this.g.callbacks.onToast(`${text} Otra vez será: ${BRIGADE[this.g.scenarioId!].name} te la repite.`, "info"); return; }
    this.g.coins.add(coins); this.g.scenarioPoints += medal * 10; this.g.saves.saveScenarioProgress();
    audio.sfx("clear", 0.6); this.g.cheer = Math.max(this.g.cheer, 1.2); this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, 16 + medal * 10);
    this.enlist("play", `trek-${kind}`);
    this.g.callbacks.onToast(`${MEDALS[medal]} · ${text} +${coinsText(coins)}`, "good");
    for (const [key, id] of Object.entries(TREK_SUITS) as Array<[keyof typeof TREK_SUITS, string]>) {
      const suit = findSuit(id);
      if (suit && this.trekBook[key] >= TREK_ZONES && !wardrobe.owned.has(id)) { wardrobe.gain(id); this.g.redress(); this.g.callbacks.onToast(`Traje nuevo: «${suit.label}», ya puesto.`, "good"); }
    }
  }
  private openTreks(npc: GameNpc, text?: string) {
    const zone = this.g.scenarioId!, { trek } = this;
    if (!trek) return;
    this.g.talk.openScenarioDialogue(npc, npc.name, text ?? "¿Salimos? Todo cerca, todo a pie y nadie se queda atrás.", [
      ...(trek.kind ? [{ id: "brigada:trek:stop", label: "Dejar la salida de ahora" }] : trek.kinds.map((kind) => ({ id: `brigada:trek:${kind}`, label: trekLabel(zone, kind, trek.full) }))),
      ...(zone === "forest" ? [] : [{ id: "brigada:trek:museo", label: `Mis hallazgos: ${this.trekBook.found(zone).length} de 4` }]), { id: "close", label: "Ahora no" },
    ]);
  }
  private chooseTrek(kind: string, npc: GameNpc) {
    const zone = this.g.scenarioId!, { trek } = this;
    if (!trek) return;
    if (kind === "stop") { trek.stop(); this.openTreks(npc, "Volvemos cuando quieras. ¿Otra cosa?"); return; }
    if (kind === "museo") {
      const list = this.trekBook.found(zone).map((i) => TREKS[zone].relics[i].name);
      this.openTreks(npc, `${list.length ? `Piezas de esta zona: ${list.join(", ")}.` : "Aún nada. La tierra es paciente."} Colecciones completas: ${this.trekBook.museums}. Jardines llenos: ${this.trekBook.gardens}. Con ${TREK_ZONES} de cada uno hay traje.`); return;
    }
    if (this.g.scenarioWaveActive || this.g.fires.length) { this.openTreks(npc, "Ahora no: primero hay que terminar con los focos."); return; }
    if (trek.start(kind as TrekKind)) this.g.talk.closeScenarioDialogue(); else this.openTreks(npc, `Hoy no encuentro buen sitio para eso. ${trekHow(kind as TrekKind)} Elige otra.`);
  }
  openBrigade(npc: GameNpc, text?: string) {
    const zone = this.g.scenarioId!, { squad: brigade } = this, now = brigade.mission(zone), card = BRIGADE[zone];
    const first = !brigade.finished(zone) && !brigade.active(zone);
    this.g.talk.openScenarioDialogue(npc, npc.name, text ?? (first ? this.g.chats.nextLine(`brigada-${zone}`, [card.hello]) : this.g.chats.nextLine(npc.name, [...card.lines])), [
      ...(now ? [brigade.ready(zone) ? { id: "brigada:claim", label: `Entregar: ${now.title}` } : brigade.active(zone) ? { id: "brigada:how", label: `${now.title}: ${brigade.got(zone)} de ${now.goal}` } : { id: "brigada:ask", label: `Misión ${brigade.finished(zone) + 1} de 3` }] : []),
      ...(this.trek ? [{ id: "brigada:trek", label: "Salir de expedición" }] : []),
      { id: "brigada:gear", label: "Mejorar mi equipo" },
      ...(card.missions.some((o) => o.suit && wardrobe.owned.has(o.suit)) ? [{ id: "brigada:suits", label: "Mis trajes de esta zona" }] : []),
      { id: "brigada:more", label: "Cuéntame más" }, { id: "close", label: "¡A trabajar!" },
    ]);
  }
  chooseBrigade(id: string, npc: GameNpc) {
    const zone = this.g.scenarioId, { squad: brigade } = this;
    if (!zone) return;
    const [action, arg] = id.split(":"), now = brigade.mission(zone);
    if (action === "trek") { if (arg) this.chooseTrek(arg, npc); else this.openTreks(npc); return; }
    const gear = (text: string) => this.g.talk.openScenarioDialogue(npc, npc.name, text, [
      ...(Object.keys(GEAR) as GearId[]).map((g) => { const price = brigade.price(g); return { id: `brigada:up:${g}`, label: `${GEAR[g].label}, nivel ${brigade.level(g)}${price === null ? " (máximo)" : ` · ${coinsText(price)}`}` }; }), { id: "brigada:menu", label: "Volver" },
    ]);
    if (action === "ask" && now) {
      const suit = findSuit(now.suit ?? null);
      this.g.talk.openScenarioDialogue(npc, npc.name, `${now.ask} Premio: ${coinsText(now.coins)}${suit ? ` y el traje «${suit.label}»` : ""}${now.prize ? ", más un recuerdo para tu casa" : ""}.`, [{ id: "brigada:accept", label: "¡Acepto!" }, { id: "brigada:menu", label: "Todavía no" }]);
    } else if (action === "accept" && now) { brigade.accept(zone); this.g.talk.closeScenarioDialogue(); audio.sfx("pickup"); this.g.callbacks.onToast(brigade.tracker(zone)!, "info"); }
    else if (action === "how" && now) this.openBrigade(npc, `${now.ask} Vas ${brigade.got(zone)} de ${now.goal}.`);
    else if (action === "claim") {
      const paid = brigade.claim(zone);
      if (!paid) { this.openBrigade(npc); return; }
      this.g.coins.add(paid.coins);
      const suit = findSuit(paid.suit ?? null), prize = findDecor(paid.prize ?? "");
      if (suit && !wardrobe.owned.has(suit.id)) { wardrobe.gain(suit.id); this.g.redress(); }
      if (prize) home.gain(prize.id);
      npc.habit?.play("dance");
      this.g.scenarioPoints += MISSION_POINTS; this.g.score += MISSION_POINTS; this.g.saves.saveScenarioProgress();
      this.g.talk.closeScenarioDialogue();
      this.g.triumph.win({ title: `¡Misión cumplida! ${paid.title}`, who: npc.name, say: paid.done, coins: paid.coins, points: MISSION_POINTS, extra: [suit && `Traje: ${suit.label}`, prize && `Para tu casa: ${prize.label}`].filter((x): x is string => !!x) });
    } else if (action === "gear") gear(`Sirve en todas las zonas. Llevas ${coinsText(this.g.coins.left)}.`);
    else if (action === "up" && arg && arg in GEAR) {
      const g = arg as GearId, price = brigade.price(g);
      if (price === null) gear(`${GEAR[g].label}: ya no da más. Tú sí.`);
      else if (!this.g.coins.spend(price)) gear(`Te faltan ${coinsText(price - this.g.coins.left)}. ${COIN_HOW}`);
      else { brigade.upgrade(g); audio.sfx("clear", 0.5); this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, 24); gear(GEAR[g].note); }
    } else if (action === "suits" || action === "wear") {
      if (action === "wear" && arg && wardrobe.owned.has(arg)) { wardrobe.wear(arg); this.g.redress(); this.g.cheer = Math.max(this.g.cheer, 1); }
      const mine = BRIGADE[zone].missions.flatMap((o) => findSuit(o.suit ?? null) ?? []).filter((s) => wardrobe.owned.has(s.id));
      this.g.talk.openScenarioDialogue(npc, npc.name, action === "wear" ? findSuit(arg)?.note ?? "" : "Te los ganaste. Dedal, en el Centro, también te los guarda.", [...mine.map((s) => ({ id: `brigada:wear:${s.id}`, label: `${s.label} · ${wardrobe.suit === s.id ? "quitar" : "poner"}` })), { id: "brigada:menu", label: "Volver" }]);
    } else this.openBrigade(npc);
    this.g.report.emitHud();
  }
}
