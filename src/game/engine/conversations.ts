import { waveSizes } from "../rules/zoneLevel";
import { CAPTAIN } from "../dialogue/story";
import { quests } from "../rules/quests";
import { has } from "../rules/unlocks";
import type { ArcadeId } from "../arcade";
import type { GuideId } from "../sites/lessons";
import type { NatureTopic } from "../dialogue/natureLines";
import { ANYA_CHAT, COSPLAY_CHAT, COSPLAY_HELLO, DUEL_LEVELS, FOX_CHAT, FOX_TIPS } from "../dialogue/campLines";
import { ANYA_LEAVE, ANYA_NO, ANYA_WITH, ANYA_YES, LOLA_HELLO, LOLA_JOIN, LOLA_LEAVE, LOLA_WITH } from "../dialogue/natureLines";
import { ANYA_LIFE, FOX_LIFE, PERSONAL } from "../dialogue/personal";
import { ARCADE_NAMES } from "../arcade";
import { BOMBERO_CHAT, CAMPER_MORE, CAMPER_NIGHT, INSTRUCTOR_CHAT, KID_MORE, RESCUE_MORE } from "../dialogue/moreLines";
import { CALENDULA, RESCUE_TALK } from "../dialogue/fieldLines";
import { CAREFREE_LINES, ERA_WORK } from "../tower/towerCast";
import { COMPANION_GAMES, FLORA_COSPLAY, FLORA_HELLO, FLORA_LIFE, GARDEN, GARDEN_AGAIN, GARDEN_LEFT, GARDEN_MEET, GARDEN_STOP, GARDEN_TOOLS, HALO_LORE, RANGER_AFTER, RANGER_AGAIN, RANGER_ASK, RANGER_HELLO, RANGER_LIFE, RELIC_BACK, RELIC_INTRO, RELIC_MEET, RELIC_STOP, RELIC_TOOLS, TIER_DONE } from "../dialogue/trailLines";
import { EXTINGUISHER_NAMES, parseExtinguisherType } from "../rules/extinguishers";
import { FRIEND_GIFTS, FriendBook, TALKS, keepsakeId } from "../rules/friends";
import { GUIDES, answers, learn, learnt, lessonOf } from "../sites/lessons";
import { HOME_MAIN, home } from "../rules/home";
import { LAND_LINES, WINE } from "../dialogue/landLines";
import { MENUS } from "../sites/vendors";
import { PROOF_TALK } from "../rules/proofs";
import { WORK_LINES } from "../dialogue/officeLines";
import { answeredAction } from "../rules/interact";
import { audio } from "../audio/audio";
import { coinsText, findSuit, wardrobe } from "../actors/wardrobe";
import { eraOf } from "../tower/tower";
import { flatName, isFlat } from "../arcade/flat";
import { getScenario } from "../world/scenarios";
import { moreOf, weave } from "../dialogue/chatter";
import { plainName } from "../actors/habits";
import { statueTier } from "../furniture/haloStatues";
import { storeTrail } from "../save/trailSave";
import { tierJustDone } from "../rules/trailQuests";
import { AGENT_NAMES, CAMPER_TRAITS, SITE_OFFERS } from "./constants";
import type { GameNpc, ScenarioDialogueOption } from "./types";
import { System } from "./system";

/** Qué dice y qué ofrece cada vecino al hablarle. */
export class Conversations extends System {
  talkTo(npc: GameNpc) { if (!this.g.scenarioId) this.talkToRescued(npc); else if (!this.befriend(npc)) this.talkToScenarioRabbit(npc); }
  /** Amistad con los vecinos especiales: a la tercera charla, en días distintos, regalan su recuerdo. */
  readonly friends = new FriendBook();
  private befriend(npc: GameNpc): boolean {
    if (this.g.scenarioWaveActive || this.g.scenarioTimedOut || this.g.fires.length > 0) return false;
    const met = this.friends.greet(npc.name, this.g.climate.now.day);
    if (!met) return false;
    if (met.kind === "new") { this.g.callbacks.onToast(`Amistad con ${npc.name}: ${met.talks} de ${TALKS}. Vuelve a verle otro día.`, "good"); return false; }
    const { friend, count } = met, gift = FRIEND_GIFTS.find((g) => g.at === count), next = FRIEND_GIFTS.find((g) => g.at > count), suit = findSuit(gift?.suit ?? null);
    this.g.actionCooldown = 0.4;
    this.g.controls.resetInput();
    npc.vx = npc.vz = 0;
    home.gain(keepsakeId(friend.name));
    if (suit && !wardrobe.owned.has(suit.id)) { wardrobe.gain(suit.id); this.g.redress(); }
    if (gift?.hero) this.g.callbacks.onUnlock(gift.hero);
    npc.habit?.play("dance"); audio.sfx("clear"); this.g.cheer = Math.max(this.g.cheer, 1.4);
    this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, gift ? 60 : 34);
    this.g.callbacks.onToast([`${friend.keepsake}, en tu caja de mudanza`, suit && `Traje nuevo: ${suit.label}`, next && `Recuerdos: ${count}. Con ${next.at} hay sorpresa`].filter(Boolean).join(" · "), "good");
    this.g.talk.openScenarioDialogue(npc, npc.name, `Toma, esto es para ti: ${friend.keepsake}. ${friend.words}`, [{ id: "close", label: "¡Lo pondré en casa!" }]);
    this.g.report.emitHud();
    return true;
  }

  private openBomberoMenu(npc: GameNpc) {
    this.g.talk.openScenarioDialogue(
      npc,
      npc.name,
      has("mejoras") ? "¡Hola! ¿Quieres cambiar de extintor o mejorar?" : "¡Hola! ¿Quieres cambiar de extintor?",
      [
        { id: "bombero-ext", label: "Cambiar extintor" },
        { id: "bombero-upgrade", label: "Mejorar" },
        { id: "bombero-chat", label: "Hablar" },
        { id: "close", label: "No, gracias" },
      ],
    );
  }

  private openExtinguisherList(npc: GameNpc) {
    const options: ScenarioDialogueOption[] = (getScenario(this.g.scenarioId!)?.extinguishers ?? []).map((type) => ({ id: `ext:${type}`, label: `${AGENT_NAMES[type]} (${EXTINGUISHER_NAMES[type]})` }));
    if (this.g.holster.xAvailable()) options.push({ id: "ext:X", label: `Tipo X (${EXTINGUISHER_NAMES.X})` });
    options.push({ id: "bombero-menu", label: "Volver" });
    this.g.talk.openScenarioDialogue(npc, npc.name, "Elige el extintor que quieras llevar.", options);
  }

  /** Elige una respuesta de la conversación. */
  chooseDialogue(optionId: string) {
    const npc = this.g.talk.dialogueNpc;
    if (this.g.paused || !this.g.talk.scenarioDialogue?.options || this.g.talk.dialogueOptionsAge < 0.2) return;
    audio.sfx("pickup");
    if (this.g.prompts.asking) {
      const action = answeredAction(this.g.prompts.asking, optionId);
      this.g.talk.closeScenarioDialogue();
      this.g.promptChoice = null;
      action?.run?.();
      this.g.report.emitHud();
      return;
    }
    if (/^(cabin|deco|wear):/.test(optionId)) { this.g.homes.chooseHome(optionId, npc); this.g.report.emitHud(); return; }
    if (this.g.camp?.choose(optionId)) {
      this.g.report.emitHud();
      return;
    }
    if (this.g.lab) {
      this.g.talk.closeScenarioDialogue();
      if (optionId === "lab:free") this.g.lab.free();
      this.g.report.emitHud();
      return;
    }
    if (optionId.startsWith("find:") && npc) { this.g.gadgets.choose(optionId, npc); return; }
    if (optionId.startsWith("trial:")) { this.g.trial.choose(optionId); this.g.report.emitHud(); return; }
    if (optionId.startsWith("train:")) { this.g.upgrades.choose(optionId, npc); this.g.report.emitHud(); return; }
    if (optionId.startsWith("eat:")) { if (npc) this.g.seats.serve(npc, Number(optionId.slice(4))); return; }
    if (optionId.startsWith("learn:")) { if (npc) this.teach(npc, optionId); this.g.report.emitHud(); return; }
    if (optionId.startsWith("reserve:")) { const next = this.g.reserve.reserveNext; this.g.reserve.reserveNext = null; this.g.talk.closeScenarioDialogue(); next?.(); this.g.report.emitHud(); return; }
    if (/^(tower|visit|drill|bus|brew|story|go):/.test(optionId)) { this.g.trips.chooseTower(optionId); this.g.report.emitHud(); return; }
    if (optionId.startsWith("nimbo:")) { this.g.tower.talkToNimbo(optionId); return; }
    if (optionId !== "close" && !npc) return;
    if (npc && (this.g.photos.choosePhotoDialogue(optionId, npc) || this.chooseRescueDialogue(optionId, npc))) {
      this.g.report.emitHud();
      return;
    }
    if (optionId.startsWith("cargo:")) { const said = this.g.cares.delivery?.decide(optionId === "cargo:yes"); if (said) { this.g.talk.openScenarioDialogue(null, "Pallet", said, null); this.g.talk.scenarioDialogue!.role = "Camionero de la ruta larga"; } else this.g.talk.closeScenarioDialogue(); this.g.report.emitHud(); return; }
    if (npc && this.g.cares.chooseErrand(optionId, npc)) { this.g.report.emitHud(); return; }
    if (npc && optionId.startsWith("buddy-")) { this.g.company.choose(optionId, npc); this.g.report.emitHud(); return; }
    if (npc && this.g.cares.chooseCareDialogue(optionId, npc)) { this.g.report.emitHud(); return; }
    if (npc && this.g.shops.chooseShopDialogue(optionId, npc)) { this.g.report.emitHud(); return; }
    if (npc && (this.chooseTrailDialogue(optionId, npc) || this.chooseLandDialogue(optionId, npc))) { this.g.report.emitHud(); return; }
    if (optionId === "buu-more") {
      this.g.tower.talkToBuu();
      return;
    }
    if (optionId === "more" && npc) {
      this.talkToRescued(npc);
      return;
    }
    if (optionId === "intro:next" && this.g.welcome.now) { this.g.welcome.now.step++; this.g.welcome.say(); return; }
    if (npc && optionId.startsWith("proofs:")) { this.chooseProofs(optionId.slice(7), npc); this.g.report.emitHud(); return; }
    if (optionId === "intro:again") { this.g.welcome.start(); this.g.report.emitHud(); return; }
    if (optionId === "close") {
      this.g.talk.closeScenarioDialogue();
      this.g.report.emitHud();
      return;
    }
    const def = this.g.scenarioId ? getScenario(this.g.scenarioId) : undefined;
    if (!def || !npc) return;
    if (this.chooseFoxDialogue(optionId, npc)) return;
    if (optionId === "close" || optionId === "wave-no") {
      this.g.talk.closeScenarioDialogue();
      this.g.report.emitHud();
      return;
    }
    if (optionId === "bombero-menu") {
      this.openBomberoMenu(npc);
      return;
    }
    if (optionId === "bombero-chat" || optionId === "inst-chat") {
      const lines = this.g.site ? this.g.site.plan.lessons : [...(PERSONAL[npc.name] ?? []), ...(optionId === "bombero-chat" ? BOMBERO_CHAT : INSTRUCTOR_CHAT)];
      this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine(optionId, lines), [
        { id: optionId, label: "Cuéntame más" }, { id: "close", label: "¡Hasta luego!" },
      ]);
      return;
    }
    if (optionId === "wild-more" && npc) {
      this.talkToScenarioRabbit(npc);
      return;
    }
    if (optionId === "bombero-ext") {
      this.openExtinguisherList(npc);
      return;
    }
    if (optionId === "bombero-upgrade") { this.g.upgrades.open(npc, "", "bombero-menu"); return; }
    if (optionId.startsWith("ext:")) {
      const type = parseExtinguisherType(optionId.slice(4));
      if (!type) return;
      if (type === "X" && !this.g.holster.xAvailable()) return;
      if (type !== "X" && !def.extinguishers.includes(type)) return;
      this.g.equipScenarioExtinguisher(type, npc);
      return;
    }
    if (optionId === "wave-yes" || optionId === "wave-out") {
      this.g.waveOut = optionId === "wave-out";
      this.g.waves.openWaveSizeMenu(npc, def);
      return;
    }
    if (optionId.startsWith("wave:")) {
      const size = Number(optionId.slice(5));
      if (waveSizes(def.id, def.waves).includes(size)) this.g.waves.startScenarioWave(def, npc, size);
      return;
    }
  }

  /** Frase siguiente de una lista, distinta cada vez que se habla con ese personaje. */
  nextLine(key: string, list: readonly string[]): string {
    const lines = weave(key, list);
    const turn = this.g.talk.talkCounts.get(key) ?? 0;
    this.g.talk.talkCounts.set(key, turn + 1);
    return lines[turn % lines.length];
  }

  /** Charla con un oficinista ya a salvo junto a la escalera. */
  talkToRescued(npc: GameNpc) {
    if (this.g.crowd?.distract(npc)) this.g.marks.emitPopup("¡Distraída!", npc.x, 1.6, npc.z, "no prendió nada", "info");
    if (npc.carefree) {
      const burning = this.g.fires.length > 0;
      const own = npc.lines ?? [];
      const talk = (burning ? CAREFREE_LINES.fire : CAREFREE_LINES.calm).flatMap((line, i) => (own[i] ? [line, own[i]] : [line]));
      this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine(`${npc.name}-${burning}`, talk), [
        { id: "more", label: "Cuéntame más" },
        { id: "close", label: burning ? "Yo sí voy a apagarlo" : "¡Hasta luego!" },
      ]);
      return;
    }
    // Lo del oficio y lo de su vida, alternados.
    const life = PERSONAL[npc.name] ?? [];
    const job = npc.lines ?? [npc.thanks ?? "¡Gracias por venir a buscarme!"];
    let lines: readonly string[] = job.flatMap((line, i) => (life[i] ? [line, life[i]] : [line]));
    // De vuelta al trabajo, entre charla y charla se cuela lo pendiente.
    const busy = this.g.tower.settled && (this.g.talk.talkCounts.get("work-turn") ?? 0) % 2 === 0;
    this.g.talk.talkCounts.set("work-turn", (this.g.talk.talkCounts.get("work-turn") ?? 0) + 1);
    const era = eraOf(this.g.floor);
    if (busy) lines = this.g.scenarioId || era === "classic" ? WORK_LINES : ERA_WORK[era];
    this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine(busy ? "work" : npc.name, lines), [
      { id: "more", label: "Cuéntame más" },
      { id: "close", label: "¡Hasta luego!" },
    ]);
  }

  private openFoxMenu(npc: GameNpc) {
    const following = this.g.fox?.ally.mode === "follow";
    const text = following
      ? "Aquí sigo, cubriéndote la espalda. ¿Qué necesitas?"
      : this.g.who === "fox" ? this.nextLine("cosplay-hello", COSPLAY_HELLO) : this.nextLine("fox-hello", [
        "Vaya, el de los extintores. ¿Vienes a aprender o a que te salve el pellejo?",
        "¿Otra vez tú? Bien. Me estaba aburriendo de contar pinos.",
        "Dime que hay fuego. O una pregunta. Me sirven las dos cosas.",
      ]);
    this.g.talk.openScenarioDialogue(npc, npc.name, text, [
      { id: "fox-tip", label: "Hablar" },
      following ? { id: "fox-bye", label: "Despedir" } : { id: "fox-help", label: "Pedir ayuda" },
      { id: "play:falcon", label: "Volar con Felipito" },
      ...this.g.shops.shopOptions(npc.name),
      { id: "intro:again", label: "¿Cómo va todo esto?" },
      { id: "close", label: "Nada" },
    ]);
  }

  /** Lo que Lola y Anya saben contar, por temas. */
  private openNatureMenu(npc: GameNpc) {
    this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine("nature-ask", ["¿De qué te hablo?", "Tú pregunta, que yo me embalo.", "Elige tema. Todos son mi favorito."]), [
      { id: "nature:animales", label: "Los animales" }, { id: "nature:arboles", label: "Árboles y flores" }, { id: "nature:cuidado", label: "Cuidar el bosque" },
      { id: "nature:datos", label: "El centro de datos" }, { id: "mate-menu", label: "Volver" },
    ]);
  }

  // ------------------------------------------------------------- sendero
  private floraMenu(): ScenarioDialogueOption[] {
    const { quests } = this.g;
    return [
      ...(quests.errand ? [] : [{ id: "flora-dig", label: "Buscar estatuillas" }]),
      ...(quests.errand ? [] : [{ id: "flora-garden", label: "Ayudar en el huerto" }]),
      { id: "play:matcha", label: "Hacer matcha" }, { id: "play:herbal", label: "Infusión del huerto" },
      ...this.g.shops.shopOptions("Flora"),
      { id: "flora-halo", label: "¿Qué es el Halo?" }, { id: "flora-life", label: "¿Y tú, qué tal?" }, { id: "close", label: "¡Hasta luego!" },
    ];
  }

  private talkToFlora(npc: GameNpc) {
    const { quests } = this.g;
    const { save } = quests;
    const tier = tierJustDone(save);
    const { relic } = quests;
    if (relic && this.g.place === "camp") {
      if (relic.phase === "carry") { this.g.talk.openScenarioDialogue(npc, npc.name, RELIC_BACK, [{ id: "relic-clean", label: "¡A limpiar!" }]); return; }
      if (relic.phase === "done") { this.g.nature.finishRelics(); return; }
      this.g.talk.openScenarioDialogue(npc, npc.name, relic.phase === "tools" ? RELIC_TOOLS : quests.tracker ?? "¡Ánimo!", [{ id: "close", label: "¡Voy!" }, { id: "flora-stop", label: relic.armed ? "Dejarlo y recuperar el extintor" : "Dejarlo por hoy" }]);
    } else if (quests.garden && this.g.place === "camp") {
      const { garden } = quests;
      if (garden.phase === "done") this.g.nature.finishClass(garden.level);
      else this.g.talk.openScenarioDialogue(npc, npc.name, garden.phase === "tools" ? GARDEN_TOOLS : quests.tracker ?? "¡Ánimo!", [{ id: "close", label: "¡Voy!" }, { id: "flora-stop", label: garden.armed ? "Dejarlo y recuperar el extintor" : "Dejarlo por hoy" }]);
    } else if (tier) {
      save.told = tier;
      storeTrail(save);
      this.g.talk.openScenarioDialogue(npc, npc.name, TIER_DONE[tier - 1], tier === 3 ? [{ id: "flora-wood", label: "¡Gracias, Flora!" }] : this.floraMenu());
    } else this.g.talk.openScenarioDialogue(npc, npc.name, npc.name === "Momo" ? FLORA_COSPLAY[0] : this.nextLine("flora-hello", FLORA_HELLO), this.floraMenu());
  }

  private talkToRanger(npc: GameNpc) {
    const { quests } = this.g;
    if (quests.smoke?.phase === "done") {
      quests.smoke = null;
      this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine("ranger-after", RANGER_AFTER), [{ id: "ranger-more", label: "¿Y eso por qué?" }, { id: "close", label: "Qué sitio más raro" }]);
    } else if (quests.smoke) this.g.talk.openScenarioDialogue(npc, npc.name, "El humo sigue ahí. Ve tranquilo, y mira bien. Sobre todo, mira bien.");
    else this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine("ranger-hello", RANGER_HELLO), [{ id: "ranger-smoke", label: "¿Algún foco?" }, { id: "ranger-life", label: "Cuéntame algo" }, { id: "close", label: "¡Hasta luego!" }]);
  }

  /** Flora, Encino y los juegos de Lola y Anya. Devuelve true si la atendió. */
  private chooseTrailDialogue(id: string, npc: GameNpc): boolean {
    const { quests } = this.g;
    const say = (text: string, options: ScenarioDialogueOption[] | null = null) => this.g.talk.openScenarioDialogue(npc, npc.name, text, options);
    if (id === "flora-menu") say("Dime, dime.", this.floraMenu());
    else if (id === "flora-halo") say(this.nextLine("flora-halo", HALO_LORE), [{ id: "flora-halo", label: "Cuéntame más" }, { id: "flora-menu", label: "Volver" }, { id: "close", label: "¡Hasta luego!" }]);
    else if (id === "flora-life") say(this.nextLine("flora-life", FLORA_LIFE), [{ id: "flora-life", label: "Cuéntame más" }, { id: "flora-menu", label: "Volver" }, { id: "close", label: "¡Hasta luego!" }]);
    else if (id === "flora-dig") {
      quests.startRelics();
      say(`${RELIC_INTRO[statueTier(quests.save.statues)]} ${this.g.place === "tent" ? RELIC_MEET : RELIC_TOOLS}`, [{ id: "close", label: "¡Vamos!" }, { id: "flora-stop", label: "Mejor luego" }]);
    } else if (id === "relic-clean") { this.g.talk.closeScenarioDialogue(); quests.startCleaning(); }
    else if (id === "relic-more") {
      this.g.talk.closeScenarioDialogue();
      quests.startRelics(true);
    } else if (id === "flora-garden") {
      quests.startGarden();
      const { intro } = GARDEN[quests.garden!.level];
      say(`${quests.save.garden && quests.save.garden < 3 ? `${this.nextLine("garden-again", GARDEN_AGAIN)} ` : ""}${intro} ${this.g.place === "tent" ? GARDEN_MEET : GARDEN_TOOLS}`, [{ id: "close", label: "¡Vamos!" }, { id: "flora-stop", label: "Mejor luego" }]);
    } else if (id === "flora-more") { this.g.talk.closeScenarioDialogue(); quests.startGarden(true); }
    else if (id === "flora-stop") { const tools = quests.errand?.armed; const bye = quests.relic ? RELIC_STOP : GARDEN_STOP; quests.stopErrand(); say(tools ? bye : "Sin prisa. Las plantas te esperan, que no tienen piernas."); }
    else if (id === "flora-wood" || id === "flora-unlock") { this.g.talk.closeScenarioDialogue(); quests.stopErrand(); this.g.callbacks.onUnlock(id === "flora-wood" ? "wood" : "flora"); }
    else if (id === "ranger-smoke") say(quests.save.rains ? RANGER_AGAIN : RANGER_ASK, [{ id: "ranger-go", label: "Voy a mirar" }, { id: "close", label: "Ahora no" }]);
    else if (id === "ranger-go") { quests.startSmoke(); this.g.talk.closeScenarioDialogue(); audio.nature("gust", 0.6); }
    else if (id === "ranger-more") say(this.nextLine("ranger-why", ["No lo sé. Y me gusta no saberlo. Flora dice que es el Halo. Bellota, que son las nubes, que tienen vista.", "El bosque lleva aquí mucho más que nosotros. Algo habrá aprendido."]));
    else if (id === "ranger-life") say(this.nextLine("ranger-life", RANGER_LIFE), [{ id: "ranger-life", label: "Cuéntame más" }, { id: "close", label: "¡Hasta luego!" }]);
    else if (id === "mate-play") say(COMPANION_GAMES[npc.name] ?? COMPANION_GAMES.Lola, [{ id: "play:snails", label: "Carrera de caracoles" }, { id: "play:birds", label: "Vuelo de pájaros" }, { id: "play:bees", label: "Salto de abejas" }, { id: "mate-menu", label: "Volver" }]);
    else if (id.startsWith("play:")) { this.g.talk.closeScenarioDialogue(); this.g.games.playArcade(id.slice(5) as ArcadeId); }
    else return false;
    return true;
  }

  /** Quien ofrece algo más que charla en las afueras. */
  private talkToLander(npc: GameNpc): boolean {
    // De visita en la cabaña no vienen a trabajar: solo charlan.
    if ((this.g.level.lodge ?? 0) >= HOME_MAIN) return false;
    const { larder } = this.g;
    const chat = { id: "wild-chat", label: "Cuéntame algo" };
    const bye = { id: "close", label: "¡Hasta luego!" };
    const open = (text: string, options: ScenarioDialogueOption[]) => { this.g.talk.openScenarioDialogue(npc, npc.name, text, [...options, ...this.g.shops.shopOptions(npc.name), chat, bye]); return true; };
    if (npc.name === "Parra" || npc.name === "Corcho") {
      if (larder.bunches !== null) {
        if (larder.bunches < WINE.bunches) return open(WINE.wait, [{ id: "wine-catch", label: "¡Lanza!" }, { id: "wine-buy", label: `Una botella · ${coinsText(WINE.price)}` }]);
        if (larder.full) return open("¡Los racimos! Haz sitio en el bolsillo y te doy la botella.", []);
        larder.bunches = null;
        larder.grab("wine");
        return open(WINE.done, []);
      }
      return open(npc.name === "Corcho" ? this.nextLine("Corcho", WINE.hello) : this.nextLine("wine-hello", WINE.hello), [...(npc.name === "Corcho" ? [{ id: "land-play:pingpong", label: "¡Una de ping-pong!" }] : []), { id: "wine-buy", label: `Una botella · ${coinsText(WINE.price)}` }, { id: "wine-help", label: "Ayudar en la vendimia" }]);
    }
    if (npc.name === "Charco" || npc.name === "Remojo") return open(this.nextLine(npc.name, LAND_LINES[npc.name]), [{ id: "land-play:water", label: "¡Guerra de agua!" }]);
    if (npc.name === "Cazuela") return open(this.nextLine(npc.name, LAND_LINES.Cazuela), [{ id: "land-play:chop", label: "Cortar verduras" }, { id: "land-play:stack", label: "Armar el sándwich gigante" }, { id: "cook-sandwich", label: "¿Me das sándwiches?" }]);
    if (npc.name === "Laurel") return open(this.nextLine(npc.name, LAND_LINES.Laurel), [{ id: "land-play:chop", label: "Cortar verduras" }]);
    if (npc.name === "Pimienta") return open(this.nextLine(npc.name, LAND_LINES.Pimienta), [{ id: "land-play:stack", label: "Armar el sándwich gigante" }]);
    if (npc.name === "Membrillo") return open(this.nextLine(npc.name, LAND_LINES.Membrillo), [{ id: "land-play:skip", label: "Lanzar piedras al arroyo" }]);
    if (npc.name === "Trébol" || npc.name === "Rayo") return open(this.nextLine(npc.name, LAND_LINES[npc.name]), [{ id: "land-play:kite", label: "Encumbrar un volantín" }, { id: "land-play:tennis", label: "¡Un partido de tenis!" }]);
    if (npc.name === "Terrón") return open(larder.crates ? `En el puesto te guardo ${larder.crates === 1 ? "una canasta" : `${larder.crates} canastas`}. ${this.nextLine(npc.name, LAND_LINES.Terrón)}` : this.nextLine(npc.name, LAND_LINES.Terrón), [{ id: "farm-play", label: "Cosechar zanahorias" }]);
    return false;
  }

  private chooseLandDialogue(id: string, npc: GameNpc): boolean {
    const { larder } = this.g;
    const say = (text: string) => this.g.talk.openScenarioDialogue(npc, npc.name, text);
    if (id === "wild-chat") this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine(npc.name, npc.lines ?? []), [{ id: "wild-chat", label: "Cuéntame más" }, { id: "close", label: "¡Hasta luego!" }]);
    else if (id === "wine-buy") {
      if (larder.full) say("Traes el bolsillo a reventar. Deja algo en un mantel y vuelve, que la botella no se mueve.");
      else if (this.g.coins.left < WINE.price) this.g.talk.openScenarioDialogue(npc, npc.name, WINE.poor, [{ id: "wine-help", label: "Voy a por los racimos" }, { id: "close", label: "Otro día" }]);
      else { this.g.coins.spend(WINE.price); larder.grab("wine"); say(this.nextLine("wine-sold", WINE.sold)); }
    } else if (id === "wine-help") { larder.bunches ??= 0; this.g.talk.openScenarioDialogue(npc, npc.name, WINE.ask, [{ id: "wine-catch", label: "¡Lanza!" }, { id: "close", label: "Ahora no" }]); }
    else if (id === "wine-catch") { this.g.talk.closeScenarioDialogue(); this.g.games.playArcade("grapes"); }
    else if (id === "cook-sandwich") say(larder.grab("sandwich") ? "Tres, bien untados. Y si preguntan los peques, son para una emergencia." : "No te cabe ni una miga más. Deja algo en un mantel y vuelve.");
    else if (id.startsWith("land-play:")) { this.g.talk.closeScenarioDialogue(); this.g.games.playArcade(id.slice(10) as ArcadeId); }
    else if (id === "farm-play") { this.g.talk.closeScenarioDialogue(); this.g.games.playArcade("carrots"); }
    else return false;
    return true;
  }
  /** Caléndula: el rescate, sus motivos y los consejos de siempre. */
  private chooseRescueDialogue(id: string, npc: GameNpc): boolean {
    const { field } = this.g;
    const say = (text: string, options: ScenarioDialogueOption[] | null = null) => this.g.talk.openScenarioDialogue(npc, npc.name, text, options);
    const go = [{ id: "bug-go", label: "¡Vamos!" }, { id: "bug-why", label: "¿Por qué lo haces?" }, { id: "close", label: "Ahora no" }];
    if (id === "bug-ask") say(CALENDULA.ask, go);
    else if (id === "bug-why") say(this.nextLine("bug-why", CALENDULA.why), go);
    else if (id === "bug-go") { field.stop(); field.startRescue(this.g.player); say(RESCUE_TALK(field.rescue!.bug)); }
    else if (id === "bug-stop") { field.stop(); say(CALENDULA.stop); }
    else if (id === "bug-tip") { say(this.rescueTip(npc), [{ id: "bug-tip", label: "Cuéntame más" }, { id: "close", label: "¡Gracias!" }]); }
    else return false;
    return true;
  }

  private rescueTip(npc: GameNpc): string {
    const tips = [
      "Cuando un conejo tiembla de pánico, acércate y pulsa Acción. Un buen meneo, espabilará y se irá a un lugar seguro.",
      "El pánico se contagia: si muchos focos arden a la vez, los conejos corren sin rumbo. Apaga primero el que esté junto a una salida.",
      "Un lugar seguro es amplio, sin humo y con dos salidas despejadas. El centro del campamento es uno de ellos.",
      "Si el humo te rodea, busca una zona abierta y agáchate. El aire fresco está cerca del suelo.",
      "Calmar a un conejo también te da tiempo extra. A veces es mejor salvar a uno que apagar un foco lejano.",
      "Los focos nacen en la maleza seca, los troncos y las cajas de leña. Revisa el perímetro del campamento.",
      "Antes de apagar, mira la clase del fuego. El agua sirve para madera, papel y tela; en líquidos o electricidad puede ser peligrosa.",
      "Un extintor se usa de cerca: quita el seguro, apunta a la base de la llama y barre de un lado a otro.",
      "Si el fuego es más alto que tú o ya no puedes acercarte, aléjate y avisa. Tu seguridad va primero.",
      "En primeros auxilios, recuerda el orden: proteger, avisar y socorrer. No muevas a nadie herido si no es necesario.",
      "Para una quemadura leve, usa agua fresca durante varios minutos. No revientes las ampollas ni pongas hielo.",
      "En una oleada, descansa entre tandas en el centro. Ahí no nacen focos y puedes hablar con nosotros.",
      "Los conejos bomberos del campamento conocen cada sendero. Si te pierdes, vuelve al centro y sigue los arcos de madera.",
      "El Control Contra Focos te ayuda a apagar más rápido los fuegos de madera. Pídeselo al Conejo Bombero cuando tengas puntos.",
      ...RESCUE_MORE,
      ...(PERSONAL[npc.name] ?? []),
    ];
    const text = tips[this.g.scenarioTipIndex % tips.length];
    this.g.scenarioTipIndex += 1;
    return text;
  }

  /** Lo que se cuenta de las pruebas: a Tronco, para publicarlas; a Lola, para celebrarlo. */
  private proofOptions(name: string): ScenarioDialogueOption[] {
    const { proofs } = this.g;
    if (name === "Lola") return proofs.stage === 1 ? [{ id: "proofs:lola", label: "¡El bosque está a salvo!" }] : [];
    if (name !== "Tronco" || this.g.scenarioId !== "servidores") return [];
    if (proofs.stage) return [{ id: "proofs:after", label: "¿Qué fue de las pruebas?" }];
    return [proofs.full ? { id: "proofs:give", label: "Entregar las cinco pruebas" } : { id: "proofs:ask", label: `Pruebas contra Nube Oscura (${proofs.found.size} de 5)` }];
  }
  private chooseProofs(id: string, npc: GameNpc) {
    const { proofs } = this.g;
    const say = (text: string) => this.g.talk.openScenarioDialogue(npc, npc.name, text);
    if (id === "ask") say(`${proofs.found.size ? "Vas bien. " : "Nube Oscura quiere talar el Forestal para poner otro centro como este. Con cinco pruebas, no podrá. "}${proofs.missing?.hint ?? ""}`);
    else if (id === "give" && proofs.full && !proofs.stage) { proofs.tell(1); this.g.cheer = 2; audio.sfx("clear"); say(PROOF_TALK.give); this.g.shops.pay("chip", 6); }
    else if (id === "lola" && proofs.stage === 1) { proofs.tell(2); this.g.cheer = 2; audio.sfx("rescue"); say(PROOF_TALK.lola); this.g.shops.pay("caracol", 6); for (const p of [npc, this.g.party?.at]) if (p) this.g.burstConfetti(p.x, 1.4, p.z, 70); }
    else say(PROOF_TALK.after);
  }

  private openLolaMenu(npc: GameNpc) {
    const following = this.g.mate === "lola";
    this.g.talk.openScenarioDialogue(npc, npc.name, following ? this.nextLine("lola-with", LOLA_WITH) : this.nextLine("lola-hello", LOLA_HELLO), [
      ...this.proofOptions("Lola"),
      ...(following && this.g.onMeadow ? [{ id: "mate-play", label: "¿Jugamos?" }] : []), ...this.g.photos.photoOption(), { id: "nature-menu", label: "Cuéntame algo" }, { id: "mate-life", label: "¿Y tú, qué tal?" }, ...this.g.shops.shopOptions("Lola"),
      following ? { id: "mate-bye", label: "Despedir" } : { id: "mate-join", label: "Acompáñame" },
      { id: "close", label: "Nada" },
    ]);
  }

  private openAnyaMenu(npc: GameNpc) {
    if (this.g.mate === "anya") {
      this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine("anya-with", ANYA_WITH), [
        ...(this.g.onMeadow ? [{ id: "mate-play", label: "¿Jugamos?" }] : [{ id: "fox-tip", label: "Un consejo" }]), ...this.g.photos.photoOption(), { id: "nature-menu", label: "Háblame del bosque" }, { id: "mate-life", label: "¿Y tú, qué tal?" },
        { id: "mate-bye", label: "Despedir" }, { id: "close", label: "Nada" },
      ]);
      return;
    }
    const rival = this.g.who === "fox" ? "Momo, que hoy va de Nickolai" : "Nickolai";
    this.g.talk.openScenarioDialogue(npc, npc.name, this.g.talk.talkCounts.has("anya")
      ? "¿Qué va a ser? El té está caliente y el cronómetro también."
      : `Bienvenido a la casona. Soy Anya, la Líder Campista. Tengo un desafío para ti: una carrera contra ${rival}. ¿Te atreves?`, [
      { id: "anya-duel", label: "El desafío" },
      { id: "anya-chat", label: "Hablar" },
      ...this.g.shops.shopOptions("Anya"),
      { id: "mate-join", label: "Acompáñame" },
      { id: "close", label: "Nada" },
    ]);
    this.nextLine("anya", ANYA_CHAT.slice(0, 1));
  }

  /** Respuestas de Nickolai y Anya. Devuelve true si la atendió. */
  private chooseFoxDialogue(id: string, npc: GameNpc): boolean {
    const again = [{ id: "fox-tip", label: "Otro consejo" }, { id: "fox-menu", label: "Volver" }, { id: "close", label: "Eso es todo" }];
    const lola = npc.name === "Lola";
    const anya = npc.name === "Anya";
    if (id === "mate-menu" || id === "fox-menu" && anya) (lola ? this.openLolaMenu(npc) : this.openAnyaMenu(npc));
    else if (id === "nature-menu") this.openNatureMenu(npc);
    else if (id.startsWith("nature:")) {
      const theme = id.slice(7);
      const turn = this.g.talk.talkCounts.get(id) ?? 0;
      this.g.talk.talkCounts.set(id, turn + 1);
      const topics: NatureTopic[] = theme === "animales" ? ["bichos", "aves", "peces"] : theme === "arboles" ? ["arboles", "flores"] : [theme as NatureTopic];
      this.g.talk.openScenarioDialogue(npc, npc.name, this.g.stroll.guide?.line(topics[turn % topics.length]) ?? "Salgamos fuera y te lo enseño.", [
        { id, label: "Cuéntame más" }, { id: "nature-menu", label: "Otro tema" }, { id: "close", label: "¡Qué interesante!" },
      ]);
    } else if (id === "mate-life") {
      this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine(`${npc.name}-life`, lola ? PERSONAL.Lola : ANYA_LIFE), [
        { id: "mate-life", label: "Cuéntame más" }, { id: "mate-menu", label: "Volver" }, { id: "close", label: "¡Hasta luego!" },
      ]);
    } else if (id === "mate-join") {
      // Anya solo deja la casona por su hermano.
      if (anya && this.g.who !== "fox") { this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine("anya-no", ANYA_NO)); return true; }
      this.g.company.setMate(anya ? "anya" : "lola");
      this.g.talk.openScenarioDialogue(npc, npc.name, anya ? this.nextLine("anya-yes", ANYA_YES) : this.nextLine("lola-join", LOLA_JOIN));
    } else if (id === "mate-bye") {
      // Se despide primero: Anya desaparece camino de la casona.
      const text = anya ? this.nextLine("anya-leave", ANYA_LEAVE) : this.nextLine("lola-leave", LOLA_LEAVE);
      this.g.company.setMate(null);
      this.g.talk.openScenarioDialogue(this.g.npcs.includes(npc) ? npc : null, npc.name, text);
    } else if (id === "fox-menu") this.openFoxMenu(npc);
    else if (id === "fox-tip") {
      // Un comentario personal cada tres consejos.
      const turn = this.g.talk.talkCounts.get("fox-turn") ?? 0;
      this.g.talk.talkCounts.set("fox-turn", turn + 1);
      this.g.talk.openScenarioDialogue(npc, npc.name, turn % 4 === 3 ? this.g.who === "fox" ? this.nextLine("cosplay-chat", COSPLAY_CHAT) : this.nextLine("fox-chat", [...FOX_LIFE, ...FOX_CHAT]) : this.nextLine("fox-tips", FOX_TIPS), again);
    } else if (id === "fox-help") {
      this.g.company.setMate("fox");
      this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine("fox-join", [
        "Hecho. Tú marca el foco y yo lo remato. Y si veo un conejo temblando, me encargo.",
        "Vamos. Pero quédate a dos metros del fuego, que luego la bronca me la llevo yo.",
      ]));
    } else if (id === "fox-bye") {
      this.g.company.setMate(null);
      this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine("fox-leave", [
        "Como quieras. Estaré por el centro, haciéndome el interesante.",
        "Buen trabajo ahí fuera. Si huele a humo, silba.",
      ]));
    } else if (id === "anya-menu") this.openAnyaMenu(npc);
    else if (id === "anya-chat") {
      this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine("anya-chat", [...ANYA_LIFE, ...ANYA_CHAT]), [
        { id: "anya-chat", label: "Cuéntame más" }, { id: "anya-menu", label: "Volver" }, { id: "close", label: "¡Hasta luego!" },
      ]);
    } else if (id === "anya-duel") {
      this.g.talk.openScenarioDialogue(npc, npc.name, "Gana quien complete antes sus focos y sus conejos calmados. Sin empujones y sin reloj. ¿Qué dificultad quieres?", [
        ...DUEL_LEVELS.map((level) => ({ id: `duel:${level.id}`, label: `${level.name} · ${level.fires} focos y ${level.rabbits} conejos` })),
        { id: "anya-menu", label: "Mejor luego" },
      ]);
    } else if (id.startsWith("duel:")) {
      const level = DUEL_LEVELS.find((item) => item.id === id.slice(5));
      if (!level) return false;
      this.g.talk.openScenarioDialogue(npc, npc.name, `${level.fires} focos y ${level.rabbits} conejos. Os espero fuera con el silbato. ¿Preparado?`, [
        { id: `duelgo:${level.id}`, label: "¡Vamos allá!" }, { id: "anya-duel", label: "Cambiar dificultad" },
      ]);
    } else if (id.startsWith("duelgo:")) {
      const level = DUEL_LEVELS.find((item) => item.id === id.slice(7));
      if (level) this.g.duels.startDuel(level);
    } else return false;
    return true;
  }

  // ------------------------------------------------------------- casona y desafío
  /** Fuera de la Pradera hace falta el extintor. */
  leaveErrand() {
    if (!this.g.quests.errand) return;
    if (this.g.quests.errand.armed) this.g.callbacks.onToast(GARDEN_LEFT, "good");
    this.g.quests.stopErrand();
  }

  /** Hablar con un conejo del centro o del campamento. */
  /** «¿Y si…?»: lo que esa persona sabe enseñar. */
  private lessonOption(name: string) {
    const lesson = lessonOf(plainName(name), !this.g.site);
    return lesson ? [{ id: `learn:${lesson.guide}:0`, label: GUIDES[lesson.guide].ask }] : [];
  }
  /** Una guía paso a paso y su pregunta. La primera vez que se acierta, monedas. */
  private teach(npc: GameNpc, optionId: string) {
    const [, id, at] = optionId.split(":") as [string, GuideId, string];
    const guide = GUIDES[id];
    if (!guide) return;
    const bye = { id: "close", label: "¡Gracias!" };
    const say = (text: string, options: Array<{ id: string; label: string }>) => this.g.talk.openScenarioDialogue(npc, npc.name, text, options);
    if (at === "ask") { say(guide.quiz, answers(id).map(({ ok, label }) => ({ id: `learn:${id}:${ok ? "yes" : "no"}`, label }))); return; }
    if (at === "no") { say(`Casi. ${guide.why}`, [{ id: `learn:${id}:ask`, label: "A ver, otra vez" }, bye]); return; }
    if (at === "yes") {
      const first = learn(id), known = learnt().size, total = Object.keys(GUIDES).length;
      audio.sfx("clear", 0.7);
      this.g.cheer = Math.max(this.g.cheer, 1.6);
      if (first) { this.g.coins.add(4); this.g.callbacks.onToast(`Aprendiste: ${guide.title}. ${known} de ${total} guías. +${coinsText(4)}.`, "good"); }
      say(`¡Eso es! ${guide.why}`, [bye]);
      return;
    }
    const step = Number(at) || 0;
    const open = step === 0 ? `${lessonOf(plainName(npc.name), !this.g.site)?.open ?? "Te cuento."} ` : "";
    say(open + guide.steps[step], [step + 1 < guide.steps.length ? { id: `learn:${id}:${step + 1}`, label: "¿Y después?" } : { id: `learn:${id}:ask`, label: "Ponme a prueba" }, { id: "close", label: "Otro día sigo" }]);
  }

  talkToScenarioRabbit(npc: GameNpc) {
    this.g.actionCooldown = 0.4;
    this.g.controls.resetInput();
    const def = this.g.scenarioId ? getScenario(this.g.scenarioId) : undefined;
    if (!def) return;
    npc.vx = 0;
    npc.vz = 0;

    if (this.g.stage.greet(npc)) return;
    if (npc.id === "flora") { this.talkToFlora(npc); return; }
    if (npc.id === "brigada") { this.g.missions.openBrigade(npc); return; }
    if (npc.name === "Encino") { this.talkToRanger(npc); return; }
    if (npc.role === "paseante" && this.talkToLander(npc)) return;
    // En los mapas de trabajo tienen encargos, juegos y tienda: van más abajo.
    if (npc.role === "paseante" && !this.g.site) {
      this.g.talk.openScenarioDialogue(npc, npc.name, this.nextLine(npc.name, npc.lines ?? []), [{ id: "wild-more", label: "Cuéntame más" }, { id: "close", label: "¡Hasta luego!" }]);
      return;
    }
    if (npc.role === "zorro") {
      const kind = this.g.helperOf(npc)?.kind;
      if (kind === "lola") this.openLolaMenu(npc);
      else if (kind === "anya") this.openAnyaMenu(npc);
      else this.openFoxMenu(npc);
      return;
    }
    if (npc.role === "lider") {
      this.openAnyaMenu(npc);
      return;
    }
    if (npc.role === "bombero") {
      this.openBomberoMenu(npc);
      return;
    }

    if (npc.role === "rescatista") {
      const busy = !!this.g.field.rescue;
      this.g.talk.openScenarioDialogue(npc, npc.name, busy ? this.g.field.tracker ?? CALENDULA.late : this.nextLine("calendula", CALENDULA.hello), busy
        ? [{ id: "close", label: "¡Sigamos!" }, { id: "bug-stop", label: "Dejarlo" }]
        : [{ id: "bug-ask", label: "¿Necesitas ayuda?" }, { id: "bug-tip", label: "Un consejo" }, ...this.g.shops.shopOptions("Caléndula"), { id: "close", label: "¡Hasta luego!" }]);
      return;
    }
    if (npc.role === "instructor") {
      if (this.g.scenarioTimedOut) {
        this.g.talk.openScenarioDialogue(
          npc,
          npc.name,
          "Espera un momento. Mis conejos bomberos están apagando los focos que quedaron. Cuando terminen, hablamos.");
        return;
      }
      if (this.g.scenarioWaveActive) {
        this.g.talk.openScenarioDialogue(
          npc,
          npc.name,
          `¡Sigue así! En esta oleada faltan ${this.g.scenarioRemaining} focos por salir. Apaga los que arden y vuelve cuando termines.`);
        return;
      }
      this.g.waves.openWaveMenu(npc);
      return;
    }

    // Niños campistas: hablan de zanahorias, del colegio y de lo aburrido
    // que es aprender tantas cosas.
    if (npc.role === "nino") {
      const kidLines = [
        "¿Sabías que una zanahoria tiene más vitaminas que un pastel? ¡Yo no le creo nada al profesor, pero mi mamá sí!",
        "En el colegio hoy nos dejaron de tarea apagar un fuego de mentira. ¡Qué aburrido! Mejor quería comer zanahoria.",
        "Odio aprender tantas cosas. ¿Por qué no nos enseñan a hacer castillos de ramas y ya?",
        "El Conejo Bombero dice que estudiar salva vidas. Sí, claro... ¿pero salva zanahorias?",
        "Me comí tres zanahorias escondido en la tienda. Creo que mi mochila ahora huele a huerta.",
        "Las clases son larguísimas. Yo solo cuento los minutos que faltan para la fogata y para merendar.",
        "¿Tú también tenías que hacer planas? Qué suerte no ir al colegio y ser bombero.",
        "Mi parte favorita del campamento es el asador. Mi parte menos favorita: lavar los platos después.",
        "Me dijeron que si estudias mucho puedes apagar fuegos con la mente. ¡Mentira! Necesitas un extintor.",
        "Zanahoria cruda, zanahoria cocida, zanahoria en sopa... ¡Todo es rico, hasta la que robé del picnic!",
        "El río hace ruido como si tuviera hambre. Se está comiendo todas las piedras del camino.",
        "Hoy me escapé de la clase de seguridad. ¡Y justo nos tocaba aprender lo que hace un bombero! Qué coincidencia.",
        "En el colegio me dijeron que soy distraído. Yo les dije que solo estoy pensando en zanahorias. Y tenían razón.",
        "Cuando sea grande quiero ser explorador, o panadero, o cualquier cosa que no tenga que leer libros.",
        "¿Las plantas del campamento también van al colegio? Porque crecen y crecen... ojalá les den vacaciones.",
        "Un conejito me dijo que el río corre hacia el mar. Yo creo que corre hacia las zanahorias más grandes.",
        ...KID_MORE,
      ];
      const text = kidLines[this.g.scenarioKidIndex % kidLines.length];
      this.g.scenarioKidIndex += 1;
      this.g.talk.openScenarioDialogue(npc, npc.name, text);
      return;
    }

    if (this.g.site) {
      const card = MENUS[npc.name];
      // Primero ofrece su carta; después, conversación.
      const asked = card && !(this.g.talk.talkCounts.get(`carta-${npc.name}`) ?? 0);
      if (card) this.g.talk.talkCounts.set(`carta-${npc.name}`, asked ? 1 : 0);
      this.g.talk.openScenarioDialogue(npc, npc.name, asked ? this.nextLine(`carta-${npc.name}`, [...card.ask]) : this.nextLine(npc.name, npc.lines ?? []), [
        ...this.g.seats.menuOptions(npc.name),
        ...this.g.cares.careOptions(npc.name), ...this.g.cares.errandOptions(npc.name), ...this.g.cares.windOptions(npc.name), ...this.g.gadgets.talkOptions(npc.name),
        ...this.proofOptions(npc.name),
        ...(SITE_OFFERS[npc.name] ?? []).map((id) => ({ id: `play:${id}`, label: isFlat(id) ? flatName(id) : ARCADE_NAMES[id] })),
        ...this.g.shops.shopOptions(npc.name), ...this.lessonOption(npc.name),
        ...(npc.name === CAPTAIN ? [...(quests.current?.id === "orden" ? [{ id: "story:orders", label: "¡A la orden, capitana!" }] : []), { id: "train:lesson", label: "¿Cómo mejoro?" }] : []), { id: "wild-more", label: "Cuéntame más" },
        ...(npc.name === this.g.welcome.def?.host ? [{ id: "intro:again", label: "¿Cómo va todo esto?" }] : []), { id: "close", label: "¡Hasta luego!" },
      ]);
      return;
    }

    // Conejo del campamento: habla mientras no hay oleada.
    const lore = [
      "¡Qué gusto verte! Me encanta estar en el bosque. Aquí el aire huele a pino y se escuchan los pájaros todo el día.",
      "En el campamento aprendemos mucho. Cada semana practicamos cómo usar un extintor y cómo revisar que esté cargado.",
      "Lo más importante de la seguridad es la prevención: no dejes fogatas encendidas ni vidrios que puedan concentrar el sol.",
      "Control de focos: si ves humo, avisa rápido. Un fuego pequeño se apaga en segundos; uno grande ya no se controla solo.",
      "En primeros auxilios nos enseñaron a mantener la calma. Respirar hondo ayuda a que el miedo no decida por ti.",
      "Me gusta pasear entre los pinos y contar las flores. Hay más de setenta clases distintas en este claro.",
      "Cuando hay una oleada de focos nos ponemos nerviosos, pero sabemos que tú nos vas a proteger.",
      "El Conejo Bombero siempre dice que el extintor correcto es el que se usa a tiempo. ¡Y tiene razón!",
      "Si alguna vez te pierdes, busca el centro seguro: la casona de madera y los arcos son la mejor señal.",
      "Aprender de seguridad es como aprender a nadar: hay que practicar poco a poco, sin miedo a equivocarse.",
      "Caléndula, la rescatista, sabe muchísimo de primeros auxilios. Pregúntale cuando quieras; siempre tiene un consejo nuevo.",
      "En el bosque también se aprende a cuidar a los demás. Si un compañero está asustado, acércate y acompáñalo.",
      "Las mesas de picnic del centro son mi lugar favorito. Allí merendamos y compartimos zanahorias con los más pequeños.",
      "El asador se enciende solo para la cena. Si ves humo raro, avísame: ¡el picnic puede esperar!",
      "El río baja desde las montañas y cruza todo el campamento. Por los tres puentes se pasa al otro lado sin mojarse.",
      "Me gusta caminar por los troncos del centro como si fueran un puente estrecho. ¡Casi nunca me caigo!",
      "Antes de armar una tienda de campaña mira bien el terreno: nada de ramas secas ni piedras afiladas debajo.",
      "En el campamento contamos historias junto a la fogata. La mejor es la de la vizcacha que apagó un incendio con un chorro de agua.",
      "Si haces una fogata, rodéala de piedras y apágala con agua antes de dormir. Las brasas siguen calientes mucho rato.",
      "Las caminatas al amanecer son lo mejor. Se ven los pinos cubiertos de rocío y los conejos estiran las orejas.",
      "En el colegio de campistas nos enseñan a leer las señales del bosque. Los arcos de madera siempre llevan al centro.",
      "No dejes basura en el bosque: una lata puede concentrar el sol y prender la hojarasca. ¡Llévatela contigo!",
      "Los niños campistas corretean por todas partes. Si te hablan de zanahorias, no te preocupes: así se divierten.",
      "Cuando suena la voz de la campana, todo el mundo corre al centro. Allí no nacen focos y se respira tranquilo.",
    ];
    // Cada campista tiene nombre y personalidad propias: primero comparte
    // frases de su carácter y luego sigue con las historias del campamento.
    const trait = (npc.camperTrait ?? 0) % CAMPER_TRAITS.length;
    // Dos frases suyas por cada una del campamento, y de noche hablan de la noche.
    const life = PERSONAL[npc.name.replace(/^Conej[oa] /, "")] ?? [];
    const own = [...CAMPER_TRAITS[trait], ...CAMPER_MORE[trait]].flatMap((line, i) => (life[i] ? [line, life[i]] : [line])).flatMap((line, i) => { const extra = moreOf(npc.name)[i]; return extra ? [line, extra] : [line]; });
    const shift = Math.floor(npc.seed * lore.length);
    const pool = this.g.night
      ? CAMPER_NIGHT.flatMap((line, i) => [CAMPER_NIGHT[(i + shift) % CAMPER_NIGHT.length] ?? line, own[i % own.length]])
      : own.flatMap((line, i) => (i % 2 ? [line, lore[(i + shift) % lore.length]] : [line])).concat(lore);
    const talkIndex = this.g.camperTalks.get(npc.id) ?? 0;
    this.g.camperTalks.set(npc.id, talkIndex + 1);
    this.g.scenarioTipIndex += 1;
    this.g.talk.openScenarioDialogue(npc, npc.name, pool[talkIndex % pool.length], [...this.lessonOption(npc.name), { id: "close", label: "¡Hasta luego!" }]);
  }
}
