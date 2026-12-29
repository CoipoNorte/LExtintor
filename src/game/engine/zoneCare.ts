import type { FireType } from "../rules/extinguishers";
import type { FurnitureDef } from "../world/level";
import type { HeroId } from "../actors/hero";
import type { ScenarioId } from "../world/scenarios";
import type { TokenId } from "../rules/tokens";
import { CareBook, CareLife } from "../sites/care";
import { Delivery } from "../sites/delivery";
import { ErrandBook } from "../sites/errands";
import { FIRE_KINDS, GAIN, Mastery } from "../rules/mastery";
import { HEALED_LINES, Patients, SPILL_ARRIVAL, SPILL_CARE, SPILL_CARE_KEY, SPILL_NEWS, SPILL_OVER, SpillClock, stainOf } from "../sites/spill";
import { MEDALS, amount } from "../rules/tokens";
import { WIND_QUIZ, WIND_STOPS, WindBook } from "../sites/windFarm";
import { WaterPlay, openWater } from "../rules/waterPlay";
import { audio } from "../audio/audio";
import { coinsText } from "../actors/wardrobe";
import { getScenario } from "../world/scenarios";
import { thingAt } from "../rules/interact";
import { rand } from "./constants";
import type { GameNpc, ScenarioDialogueOption } from "./types";
import { System } from "./system";

/** Cuidados de cada zona, encargos, viento, derrames y repartos. */
export class ZoneCare extends System {
  /** Lo que se cuida alrededor de cada mapa, y lo que se sabe de cada fuego. */
  private readonly careStore = CareBook.load();
  spillBook = CareBook.load(SPILL_CARE_KEY);
  /** Mientras dura un derrame, la faena es otra y se anota aparte. */
  get careBook() { return this.spilled ? this.spillBook : this.careStore; }
  readonly mastery = Mastery.load();
  care: CareLife | null = null;
  /** Nadar, remar y todo lo que pasa en el agua del mapa. */
  bathing: WaterPlay | null = null;
  createBathing(): WaterPlay | null {
    const { sea, pools } = openWater(this.g.level);
    if (!sea && !pools.length || this.shut) return null;
    return new WaterPlay({
      level: this.g.level, world: this.g.levelGroup, builder: this.g.builder, mobile: this.g.mobile, player: this.g.player,
      colliders: () => this.g.colliders,
      land: (x, z) => this.g.nav?.nearestFree(x, z) ?? null,
      reach: (x, z) => { const at = this.g.nav?.nearestFree(x, z); return !!at && Math.hypot(at.x - x, at.z - z) < 0.9 && !!this.g.nav!.path(this.g.level.playerStart, at); },
      ducks: (got, medal) => {
        const coins = medal * 3;
        if (medal) { this.g.coins.add(coins); this.g.scenarioPoints += medal * 5; this.g.saves.saveScenarioProgress(); this.g.cheer = Math.max(this.g.cheer, 1); }
        this.g.callbacks.onToast(medal ? `${MEDALS[medal]} · ${got} patitos a salvo · +${coinsText(coins)}` : `Solo ${got}. Los demás se fueron de vacaciones.`, medal ? "good" : "info");
      },
      splash: (x, z, count, speed) => { for (let i = 0; i < count; i++) { const a = rand(0, Math.PI * 2), v = rand(0.3, 1) * speed; this.g.puffs.spawn(x + Math.cos(a) * 0.3, 0.12, z + Math.sin(a) * 0.3, Math.cos(a) * v, rand(0.6, 1.4) * speed, Math.sin(a) * v, rand(0.35, 0.7), 0xe3f7fa, 0.13, 0.3, 0.8); } },
      sfx: (name, volume) => audio.sfx(name, volume),
      toast: (text, tone) => this.g.callbacks.onToast(text, tone),
      play: (id) => this.g.games.playArcade(id),
      lap: (medal, seconds, mode) => {
        const token = ({ playa: "perla", represa: "gota", reserva: "pinon", basural: "lata" } as Partial<Record<ScenarioId, TokenId>>)[this.g.scenarioId!], coins = medal * 3;
        if (token) this.g.purse.earn(token, medal);
        this.g.coins.add(coins); this.g.scenarioPoints += medal * 5; this.g.saves.saveScenarioProgress();
        this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, 14 + medal * 10); this.g.cheer = Math.max(this.g.cheer, 1);
        this.g.callbacks.onToast(`${MEDALS[medal]} · Vuelta ${mode === "kayak" ? "en kayak" : "a nado"} en ${seconds.toLocaleString("es")} s · ${token ? `+${amount(token, medal)} · ` : ""}+${coinsText(coins)}`, "good");
      },
      litter: (left) => {
        const coins = left ? 1 : 6;
        this.g.coins.add(coins); this.g.scenarioPoints += left ? 2 : 10; this.g.saves.saveScenarioProgress();
        this.g.callbacks.onToast(left ? `Basura fuera del agua. ${left === 1 ? "Queda una" : `Quedan ${left}`}. +${coinsText(coins)}` : `¡Agua limpia! +${coinsText(coins)}`, "good");
      },
    });
  }
  createCareLife(): CareLife | null {
    const out = this.g.siteDef?.out;
    if (!out) return null;
    return new CareLife({
      group: this.g.levelGroup, builder: this.g.builder, player: this.g.player, book: this.careBook,
      sound: (name, volume) => audio.sfx(name, volume),
      reward: (text, note, x, z, points) => { this.g.scenarioPoints += points; this.g.score += points; this.g.marks.emitPopup(text, x, 1.5, z, note, "score"); this.g.saves.saveScenarioProgress(); },
      toast: (text) => this.g.callbacks.onToast(text, "good"),
      puff: (x, y, z, wet) => { for (let i = 0; i < 6; i++) this.g.puffs.spawn(x + rand(-0.3, 0.3), y, z + rand(-0.3, 0.3), rand(-0.6, 0.6), rand(0.5, 1.4), rand(-0.6, 0.6), rand(0.4, 0.8), wet ? 0x9fd8ea : 0xc9ad7f, 0.1, 0.4, 0.6); },
      changed: () => { this.g.light.tollZone(-0.05, 2); if (this.spilled && stainOf(this.spillBook) <= 0) this.spill.heal(); this.g.report.emitHud(); },
    }, this.spilled ? SPILL_CARE[this.g.scenarioId!] ?? [] : out.care);
  }

  /** El derrame minero: su reloj, la gente que falta y los animales por ayudar. */
  readonly spill = new SpillClock();
  /** Este mapa se montó con el derrame en marcha. */
  spilled = false;
  patients: Patients | null = null;
  spillTold = false;
  get spillZone() { return this.g.scenarioId === "playa" || this.g.scenarioId === "represa"; }
  /** Playa cerrada: se mira y se ayuda, nada más. */
  get shut() { return this.spilled && this.g.scenarioId === "playa"; }
  updateSpill(dt: number) {
    if (this.g.demo) return;
    const calm = !this.g.scenarioWaveActive && !this.g.scenarioTimedOut && !this.g.fires.length && !this.g.talk.inDialogue && !this.g.flight && !this.g.trips.drill && !this.g.duel && !this.g.reserve.blaze;
    if (this.spill.tick(dt, calm)) {
      try { localStorage.removeItem(SPILL_CARE_KEY); } catch { /* Sin almacenamiento. */ }
      this.spillBook = new CareBook(SPILL_CARE_KEY);
      audio.sfx("thud", 0.8);
      this.g.callbacks.onToast(SPILL_NEWS, "fire");
    }
    if (!this.spillZone || !this.g.level.outside) return;
    const phase = this.spill.phase();
    if (phase === "spill" !== this.spilled) {
      if (!calm || this.care?.busy) return;
      const def = getScenario(this.g.scenarioId!)!, back = this.g.scenarioId!;
      if (this.spilled) this.g.callbacks.onToast(SPILL_OVER, "good");
      this.spilled = phase === "spill";
      this.g.veil.cover(def.name, () => { this.g.saves.saveScenarioProgress(); this.g.callbacks.onTravel?.(back, this.g.trips.visitInfo(def)); });
      return;
    }
    if (phase === "healing") {
      this.g.tintWater();
      if (!this.spillTold) { this.spillTold = true; this.g.npcs.filter((n) => n.lines && Math.hypot(n.x - this.g.player.x, n.z - this.g.player.z) < 14).slice(0, HEALED_LINES.length).forEach((n, i) => { n.habit?.play("hop"); this.g.people.murmur(n, HEALED_LINES[i], true); }); }
    }
    if (!this.spilled) return;
    if (!this.spillTold && !this.g.flight) { this.spillTold = true; this.g.callbacks.onToast(SPILL_ARRIVAL[this.g.scenarioId as "playa" | "represa"], "info"); }
    if (this.shut) {
      this.patients ??= new Patients({ group: this.g.levelGroup, builder: this.g.builder, mobile: this.g.mobile, player: this.g.player, book: this.spillBook, bubble: (x, y, z) => this.g.puffs.spawn(x + rand(-0.4, 0.4), y, z + rand(-0.4, 0.4), 0, rand(0.3, 0.7), 0, 1.4, 0xffffff, 0.06, 0.12, 0.7) });
      this.patients.update(this.g.simTime);
    }
  }

  /** El camión del Restaurante y sus tres cajas. */
  delivery: Delivery | null = null;
  updateDelivery(dt: number) {
    if (this.g.scenarioId !== "cocina" || this.g.level.wing || this.g.demo) return;
    this.delivery ??= new Delivery({
      group: this.g.levelGroup, builder: this.g.builder, player: this.g.player,
      ask: ({ what, clue }) => { this.g.controls.resetInput(); this.g.talk.openScenarioDialogue(null, what, clue, [{ id: "cargo:yes", label: "Que entre a la cocina" }, { id: "cargo:no", label: "De vuelta al camión" }]); this.g.talk.scenarioDialogue!.role = "Caja por revisar"; },
      murmur: (x, z, text) => { const near = this.g.npcs.map((n) => ({ n, d: Math.hypot(n.x - x, n.z - z) })).sort((a, b) => a.d - b.d)[0]; if (near && near.d < 24) this.g.people.murmur(near.n, text, true, 3); },
      toast: (text, kind) => this.g.callbacks.onToast(text, kind),
      reward: (text, note, x, z, points) => { this.g.scenarioPoints += points; this.g.score += points; this.g.marks.emitPopup(text, x, 1.5, z, note, "score"); this.g.saves.saveScenarioProgress(); this.g.shops.pay("gorro", 1); },
      sound: (name, volume) => audio.sfx(name, volume),
      smoke: (x, z) => this.g.puffs.spawn(x, 0.6, z, rand(-0.1, 0.1), 0.6, rand(-0.1, 0.1), 1.4, 0x8f8880, 0.1, 0.4, 0.45),
    });
    this.delivery.update(dt, !this.g.scenarioWaveActive && !this.g.scenarioTimedOut && !this.g.fires.length && !this.g.talk.inDialogue && !this.g.flight && !this.g.duel);
  }

  /** Encargos que van de una zona a otra. */
  errands = new ErrandBook();
  errandOptions(name: string): ScenarioDialogueOption[] {
    const due = this.errands.delivery(name), offer = this.errands.offer(name);
    return [...due ? [{ id: "errand:give", label: `Entregar ${due.item}` }] : [], ...offer ? [{ id: "errand:ask", label: `¿Algo que llevar a ${offer.to.place}?` }] : []];
  }
  chooseErrand(id: string, npc: GameNpc): boolean {
    if (id.startsWith("wind:")) { this.windExam(id, npc); return true; }
    if (!id.startsWith("errand:")) return false;
    const due = this.errands.delivery(npc.name), offer = this.errands.offer(npc.name);
    if (id === "errand:give" && due) {
      const last = this.errands.deliver();
      this.g.talk.openScenarioDialogue(npc, npc.name, due.thanks);
      npc.habit?.play("dance");
      audio.sfx("clear");
      this.g.shops.pay(due.token, due.pay);
      if (last) { this.g.coins.add(40); this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, 60); this.g.callbacks.onToast("Diez encargos y diez zonas que ahora se conocen. +40 monedas.", "good"); }
    } else if (id === "errand:ask" && offer) this.g.talk.openScenarioDialogue(npc, npc.name, offer.ask, [{ id: "errand:take", label: `Llevar ${offer.item}` }, { id: "close", label: "Ahora no puedo" }]);
    else if (id === "errand:take" && offer) { this.errands.take(offer); this.g.talk.closeScenarioDialogue(); audio.sfx("pickup"); this.g.callbacks.onToast(this.errands.tracker!, "info"); }
    else this.g.talk.closeScenarioDialogue();
    return true;
  }

  /** La ruta del viento: seis paradas y un examen con Aspa. */
  private wind = new WindBook();
  windStops() {
    if (this.g.scenarioId !== "represa" || this.g.scenarioWaveActive || this.g.fires.length) return [];
    return WIND_STOPS.filter((s) => Math.hypot(s.x - this.g.player.x, s.z - this.g.player.z) < 1.9).map((s) => ({ id: `wind-${s.id}`, label: this.wind.seen.has(s.id) ? `Releer: ${s.title}` : `Ruta del viento: ${s.title}`, name: "Aprender", x: s.x, z: s.z, run: () => {
      const fresh = this.wind.add(s.id), { left } = this.wind;
      this.g.controls.resetInput(); this.g.actionCooldown = 0.4;
      this.g.talk.openScenarioDialogue(null, s.title, s.text, null);
      this.g.talk.scenarioDialogue!.role = "Ruta del viento";
      if (!fresh) return;
      audio.sfx("pickup");
      this.g.shops.pay("gota", 1);
      this.g.callbacks.onToast(left ? `Ruta del viento: ${WIND_STOPS.length - left} de ${WIND_STOPS.length}.` : "¡Ruta completa! Aspa te espera junto a los molinos con cuatro preguntas.", "good");
    } }));
  }
  windOptions(name: string): ScenarioDialogueOption[] {
    if (name !== "Aspa" || this.g.scenarioId !== "represa") return [];
    return [{ id: this.wind.left ? "wind:route" : "wind:0", label: this.wind.left ? "¿Qué es la ruta del viento?" : this.wind.passed ? "Repetir el examen del viento" : "Dar el examen del viento" }];
  }
  private windExam(id: string, npc: GameNpc) {
    const say = (text: string, options: ScenarioDialogueOption[] | null = null) => this.g.talk.openScenarioDialogue(npc, npc.name, text, options);
    if (id === "wind:route") { say(`Seis paradas al pie de los molinos, y te quedan ${this.wind.left}. Se leen, se piensan y después te tomo examen. El parque está abierto siempre: el viento no cierra los lunes.`); return; }
    const [, step, answer] = id.split(":"), at = Number(step), last = WIND_QUIZ[at - 1];
    if (answer === "no" && last) { say(`Mmm, no. ${last.why} Piénsala y vuelve a intentarlo.`, [{ id: `wind:${at - 1}`, label: "Otra vez" }, { id: "close", label: "Después sigo" }]); return; }
    const next = WIND_QUIZ[at], praise = last ? `¡Eso! ${last.why} ` : "";
    if (!next) {
      const first = this.wind.add("examen");
      say(`${praise}Cuatro de cuatro. Ya sabes más que el folleto de la central. ${first ? "Toma, te lo ganaste." : "Otra vez."} Y apaga la luz del baño.`);
      if (first) { this.g.shops.pay("gota", 10); this.g.burstConfetti(npc.x, 1.4, npc.z, 40); audio.sfx("clear"); }
      return;
    }
    const turn = at % 3, all = [{ id: `wind:${at + 1}`, label: next.good }, { id: `wind:${at + 1}:no:1`, label: next.bad[0] }, { id: `wind:${at + 1}:no:2`, label: next.bad[1] }];
    say(praise + next.ask, [...all.slice(turn), ...all.slice(0, turn)]);
  }
  careOptions(name: string): ScenarioDialogueOption[] {
    const { care, careBook: book } = this;
    if (!care) return [];
    const { finale } = this.g.siteDef!.out!;
    const list = care.setsOf(name).filter((set) => !book.thanked.has(set.id)).map((set) => ({ id: `care:${set.id}`, label: book.full(set) ? `¡Hecho! ${set.title}` : book.count(set) ? `${set.title} (${book.count(set)} de ${set.spots.length})` : set.title }));
    if (!this.spilled && name === finale.who && care.sets.every((set) => book.thanked.has(set.id))) list.unshift({ id: "care-finale", label: "Todo está cuidado" });
    if (this.g.npcs.find((n) => n.name === name)?.roams) list.push(this.g.company.buddy?.name === name ? { id: "buddy-bye", label: "Seguir por mi cuenta" } : { id: "buddy-go", label: "¿Damos un paseo?" });
    return list;
  }
  chooseCareDialogue(id: string, npc: GameNpc): boolean {
    const { care, careBook: book } = this;
    const out = this.g.siteDef?.out;
    if (!care || !out) return false;
    const say = (text: string, options: ScenarioDialogueOption[] | null = null) => this.g.talk.openScenarioDialogue(npc, npc.name, text, options);
    const set = id.startsWith("care:") ? care.sets.find((s) => s.id === id.slice(5)) : undefined;
    if (set && book.full(set)) {
      book.thank(set.id);
      if (care.task === set) care.task = null;
      this.g.shops.pay(set.token, set.pay);
      this.g.cheer = 1;
      this.g.burstConfetti(npc.x, 1.3, npc.z, 28);
      npc.habit?.play("dance");
      const left = care.sets.filter((s) => !book.thanked.has(s.id));
      say(`${set.done} ${left.length ? `Quedan ${left.length === 1 ? "un cuidado" : `${left.length} cuidados`} por aquí: pregunta a ${left[0].giver}.` : this.spilled ? this.shut ? "En la Represa siguen limpiando el río: ahí también faltan patas." : "" : `Ya está todo cuidado. ${out.finale.who} quiere hablar contigo.`}`);
      if (set.suit) this.g.callbacks.onUnlock(set.suit as HeroId);
    } else if (set) { care.task = set; say(set.ask, [{ id: "close", label: "¡Voy!" }]); }
    else if (id === "care-finale") {
      say(out.finale.text, [{ id: "care-scene", label: "Ver lo que cuidamos" }]);
    } else if (id === "care-scene") {
      this.g.talk.closeScenarioDialogue();
      this.g.shows.startEnding();
    } else if (id === "buddy-go") {
      this.g.company.buddy = npc;
      this.g.company.buddyWay.next = 0;
      const secret = out.secrets.find((s) => s.who === npc.name);
      say(secret ? book.secrets.has(secret.id) ? `¡Vamos! ¿Repetimos en ${secret.hint}?` : `¡Vamos! Oye, si pasamos por ${secret.hint}, te enseño una cosa que no sabe nadie.` : "¡Vamos! Tú marcas el paso.");
    } else if (id === "buddy-bye") { this.g.company.buddy = null; say("Buen paseo. Vuelvo a lo mío, que se me acumula."); }
    else return false;
    return true;
  }
  /** Minijuegos que solo se abren llegando con la compañía adecuada. */
  secretOptions(): Array<{ id: string; label: string; x: number; z: number; owner?: FurnitureDef; run: () => void }> {
    const { buddy } = this.g.company;
    if (!buddy) return [];
    return (this.g.siteDef?.out?.secrets ?? []).filter((s) => s.who === buddy.name && Math.hypot(s.x - this.g.player.x, s.z - this.g.player.z) < 2.6 && Math.hypot(buddy.x - this.g.player.x, buddy.z - this.g.player.z) < 6)
      .map((s) => ({ id: `secret-${s.id}`, label: s.label, x: s.x, z: s.z, owner: thingAt(this.g.level.furniture, s), run: () => {
        if (this.careBook.secret(s.id)) { this.g.callbacks.onToast(s.found, "good"); audio.sfx("clear"); }
        this.g.games.playArcade(s.game, undefined, true);
      } }));
  }
  /** Tipos de fuego que puede haber en este mapa. */
  private fireKinds() { return [...new Set(this.g.level.spawns.map((s) => s.fireType))].sort(); }
  openMastery(npc: GameNpc, text = "") {
    const { mastery } = this;
    this.g.talk.openScenarioDialogue(npc, npc.name, `${text || "Cada foco que apagas te enseña. Si tienes prisa, te entreno yo."} Tienes ${this.g.scenarioPoints} puntos.`, [
      ...this.fireKinds().map((type) => { const price = mastery.price(type); return { id: `train:${type}`, label: `${type}, ${FIRE_KINDS[type]}: nivel ${mastery.level(type)}${price === null ? " (máximo)" : ` · subir por ${price}`}` }; }),
      { id: "bombero-menu", label: "Volver" },
    ]);
  }
  trainMastery(npc: GameNpc, type: FireType) {
    const price = this.mastery.price(type);
    if (price === null) { this.openMastery(npc, `De ${FIRE_KINDS[type]} ya sabes más que yo.`); return; }
    if (this.g.scenarioPoints < price) { this.openMastery(npc, `Para entrenar ${FIRE_KINDS[type]} hacen falta ${price} puntos.`); return; }
    this.g.scenarioPoints -= price;
    this.g.saves.saveScenarioProgress();
    const level = this.mastery.train(type) ?? 0;
    this.openMastery(npc, `¡Bien! Ahora apagas ${FIRE_KINDS[type]} un ${Math.round(level * GAIN * 100)} % más rápido.`);
  }
}
