import { ZONE_LEVELS, zoneLevel } from "../rules/zoneLevel";
import * as THREE from "three";
import type { ArcadeId } from "../arcade";
import type { JobEvent } from "../rules/agenda";
import type { Rack } from "../actors/wardrobe";
import type { TokenId } from "../rules/tokens";
import { ARCADE_NAMES, SEA_GAMES } from "../arcade";
import { BOTTLES, RACKS, SUITS, coinsText, findBottle, findSuit, wardrobe } from "../actors/wardrobe";
import { DECOR, PAPERS, findDecor, findPaper, home, soldBy } from "../rules/home";
import { ESTATES, estates } from "../rules/estate";
import { GAMES_HOSTS } from "../sites/gamesHouse";
import { MEDALS, RANKS, TOKENS, findOffer, offersOf, tokensOf, trustText } from "../rules/tokens";
import { MOVIES } from "../arcade/flat";
import { agenda, ZONE_LABEL } from "../rules/agenda";
import { audio } from "../audio/audio";
import { buildPin } from "../actors/pins";
import { COIN_HOW } from "./constants";
import type { GameNpc, ScenarioDialogueOption } from "./types";
import { bagRoom, gardenPour, gardenRest, photoHush, relicLuck } from "../rules/trades";
import { has } from "../rules/unlocks";
import { System } from "./system";

/** Tiendas: las abre el emblema de cada vecino y se pagan con monedas. */
export class Shops extends System {
  /** «+2 de confianza con la Playa (5 de 12)». */
  trustNote(token: TokenId, count: number) { return `+${count} de confianza con ${TOKENS[token].from} (${trustText(this.g.purse.of(token))})`; }
  /** Un vecino entrega su emblema: se celebra y se dice qué abre. */
  award(token: TokenId, rank: number) {
    if (!rank || !has("emblemas")) return;
    const { name, says } = RANKS[rank - 1], { one, holders } = TOKENS[token];
    this.g.triumph.win({ title: `${name}: ${one}`, who: holders[0], say: says });
  }
  /** Suma confianza y monedas, y lo cuenta. */
  pay(token: TokenId, count: number) {
    if (count <= 0) return;
    const rank = this.g.purse.earn(token, count), coins = count + this.g.purse.bonus(token);
    this.g.coins.add(coins);
    this.jot({ kind: "token", n: count });
    this.g.callbacks.onToast(has("emblemas") ? `${this.trustNote(token, count)}. +${coinsText(coins)}.` : `¡Gracias por la ayuda! +${coinsText(coins)}.`, "good");
    this.award(token, rank);
    this.g.report.emitHud();
  }
  /** Quien invita a esta ronda: en su local la confianza es con él, aunque el juego sea de todos. */
  host: TokenId | null = null;
  /** Dentro de un local, quien lo atiende; fuera, la confianza es con el vecino de siempre. */
  hostHere(): TokenId | null { return this.g.siteDef?.folk && this.g.level.wing ? this.g.siteDef.folk.flatMap((f) => tokensOf(f.name))[0]?.id ?? null : null; }
  /** Lo que pasa se apunta en la agenda; lo cumplido paga en el momento. */
  jot(event: JobEvent) {
    this.g.course.note(event);
    const zone = this.g.reserve.doom ? null : this.g.scenarioId;
    const level = zone ? zoneLevel(zone) : 0;
    for (const text of estates.note({ zone, ...event })) this.g.callbacks.onToast(text, "good");
    if (zone && zoneLevel(zone) > level) { const { title, news } = ZONE_LEVELS[zoneLevel(zone)]; this.g.triumph.win({ title: `${ZONE_LABEL[zone]}: ${title.toLowerCase()}`, say: news }); }
    for (const { text, coins } of agenda.note({ zone, ...event })) {
      this.g.coins.add(coins);
      this.g.triumph.win({ title: "¡Encargo del día cumplido!", say: `${text}.`, coins });
    }
    this.g.triumph.look();
  }
  payRound(game: string, value: number) {
    const mate = this.g.company.playmate();
    const { medal, token, count, coins, rank } = this.g.purse.award(game, value, this.host, mate);
    this.g.company.played(medal);
    if (!medal) return;
    // Con alguien al lado vale el doble: si el juego es de otro vecino, los dos lo agradecen.
    if (mate && mate !== token) { const won = this.g.purse.earn(mate, medal); this.jot({ kind: "token", n: medal }); this.g.callbacks.onToast(this.trustNote(mate, medal), "good"); this.award(mate, won); }
    this.jot({ kind: "play", id: game });
    this.g.missions.enlist("play", game);
    if (count) this.jot({ kind: "token", n: count });
    const points = medal * 5;
    this.g.coins.add(coins);
    if (this.g.scenarioId) { this.g.scenarioPoints += points; this.g.saves.saveScenarioProgress(); } else this.g.score += points * 10;
    const suits: Partial<Record<string, string>> = { ...MOVIES, ...SEA_GAMES };
    const prize = medal > 1 && suits[game] ? findSuit(suits[game]!) : undefined;
    if (prize && !wardrobe.owned.has(prize.id)) { wardrobe.gain(prize.id); this.g.redress(); this.g.callbacks.onToast(`Traje ${prize.rack === "mar" ? "del mar" : "de película"}: «${prize.label}», ya puesto.`, "good"); }
    this.g.callbacks.onToast(`${MEDALS[medal]} · ${token && has("emblemas") ? `${this.trustNote(token, count)} · ` : ""}+${this.g.scenarioId ? points : points * 10} puntos · +${coinsText(coins)}`, "good");
    if (token) this.award(token, rank);
  }
  shopOptions(name: string): ScenarioDialogueOption[] {
    return [...this.g.company.walkOptions(name), ...this.g.upgrades.branchOptions(name), ...(name === "Marejada" ? (Object.keys(SEA_GAMES) as Array<keyof typeof SEA_GAMES>).map((id) => ({ id: `mar:${id}`, label: ARCADE_NAMES[id] })) : []), ...(name === "Anya" || (GAMES_HOSTS as readonly string[]).includes(name) ? [{ id: "juegos:", label: "Todos los juegos" }, { id: "juegos:pasaporte", label: "Mi pasaporte de juegos" }] : []), ...this.g.homes.homeOffers(name), ...tokensOf(name).map((token) => ({ id: `shop:${token.id}`, label: this.g.purse.rank(token.id) ? `Su tienda · emblema de ${token.one}` : `Emblema de ${token.one}: ${trustText(this.g.purse.of(token.id))}` }))];
  }
  chooseShopDialogue(id: string, npc: GameNpc): boolean {
    if (id.startsWith("juegos:")) { this.g.games.browseGames(id.slice(7), npc); return true; }
    if (id.startsWith("mar:")) { this.g.talk.closeScenarioDialogue(); this.g.games.playArcade(id.slice(4) as ArcadeId); return true; }
    if (id.startsWith("brigada:")) { this.g.missions.chooseBrigade(id.slice(8), npc); return true; }
    const { purse } = this.g;
    const open = (token: TokenId, text: string) => this.g.talk.openScenarioDialogue(npc, npc.name, text, [
      ...offersOf(token).filter((offer) => purse.shows(offer) || purse.owned.has(offer.id)).map((offer) => ({ id: `buy:${offer.id}`, label: `${offer.label} · ${purse.owned.has(offer.id) ? "ya es tuyo" : coinsText(offer.price)}` })),
      ...(purse.rank(token) ? [{ id: `pin:${token}`, label: purse.pin === token ? "Quitarme su emblema" : "Ponerme su emblema" }] : []),
      ...(purse.rank(token) < RANKS.length ? [{ id: `how:${token}`, label: "¿Cómo gano su confianza?" }] : []), { id: "close", label: "¡Gracias!" },
    ]);
    if (id.startsWith("shop:")) {
      const token = id.slice(5) as TokenId, next = RANKS[purse.rank(token)];
      open(token, purse.rank(token) ? `Pasa, que ya nos conocemos. Llevas ${coinsText(this.g.coins.left)}.${next ? ` ${next.name}: ${trustText(purse.of(token))}.` : ""}` : `Todavía nos estamos conociendo: ${trustText(purse.of(token))}. ${TOKENS[token].how} Después te enseño mis cosas.`);
    } else if (id.startsWith("how:")) open(id.slice(4) as TokenId, `${TOKENS[id.slice(4) as TokenId].how} Cuanto mejor te salga, más confianza: uno de bronce, dos de plata y tres de oro. No se gasta nunca.`);
    else if (id.startsWith("pin:")) {
      const token = id.slice(4) as TokenId;
      purse.wear(purse.pin === token ? null : token);
      this.wearPin();
      open(token, purse.pin ? "Te queda que ni pintado." : "Guardado. En el bolsillo también presume.");
    } else if (id.startsWith("buy:")) {
      const offer = findOffer(id.slice(4));
      if (!offer) return false;
      if (purse.owned.has(offer.id)) open(offer.token, `Eso ya lo llevas puesto. ${offer.note}`);
      else if (!purse.shows(offer)) open(offer.token, "Eso, cuando nos conozcamos mejor.");
      else if (offer.haul && this.g.larder.full) open(offer.token, "Traes el bolsillo a reventar. Deja algo en un mantel y vuelve.");
      else if (!this.g.coins.spend(offer.price)) open(offer.token, `Te faltan ${coinsText(offer.price - this.g.coins.left)}. ${COIN_HOW}`);
      else {
        purse.keep(offer);
        audio.sfx("clear", 0.5);
        this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, offer.kind === "treat" ? 14 : 40);
        if (offer.haul) this.g.larder.grab(offer.haul);
        if (offer.points) { this.g.scenarioPoints += offer.points; this.g.saves.saveScenarioProgress(); }
        this.usePerks();
        this.g.cheer = Math.max(this.g.cheer, 1.2);
        this.g.report.emitHud();
        open(offer.token, offer.points ? `${offer.note} +${offer.points} puntos.` : offer.note);
      }
    } else return false;
    return true;
  }
  /** De quién se tiene ya el emblema, entre los de este vecino. */
  trusted(name: string): TokenId[] { return tokensOf(name).map((t) => t.id).filter((id) => this.g.purse.rank(id) > 0); }
  /** Muebles y papel mural. */
  chooseDecor(action: string, arg: string, npc: GameNpc) {
    const mine = this.trusted(npc.name);
    const papers = action === "papers" || action === "roll";
    const list = (text: string) => this.g.talk.openScenarioDialogue(npc, npc.name, text, [
      ...(papers ? soldBy(PAPERS, mine, npc.name).map((d) => ({ id: `deco:roll:${d.id}`, label: home.rolls.has(d.id) ? `${d.label} · ya es tuyo` : `${d.label} · ${coinsText(d.price)}` })) : soldBy(DECOR, mine, npc.name).map((d) => ({ id: `deco:buy:${d.id}`, label: `${d.label} · ${coinsText(d.price)}` }))),
      { id: "close", label: "¡Gracias!" },
    ]);
    if (action === "shop" || action === "papers") { list(`${papers ? "Por rollos, y no se despega." : "Todo hecho a mano."} Llevas ${coinsText(this.g.coins.left)}.${home.stage === "home" || ESTATES.some((e) => estates.owns(e)) ? "" : " Si aún no tienes casa, te lo guardo en la caja de mudanza."}`); return; }
    const piece = papers ? findPaper(arg) : findDecor(arg);
    if (!piece) return;
    if (papers && home.rolls.has(piece.id)) { list(`${piece.label} ya es tuyo. Se cambia desde la caja de mudanza.`); return; }
    if (!this.g.coins.spend(piece.price)) { list(`Te faltan ${coinsText(piece.price - this.g.coins.left)}. ${COIN_HOW}`); return; }
    if (papers) { home.rolls.add(piece.id); home.store(); } else home.gain(piece.id);
    audio.sfx("clear", 0.5);
    this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, 14);
    this.g.report.emitHud();
    list(`${piece.label}: hecho. Te espera en la caja de mudanza${home.stage === "home" ? ", junto a la puerta de tu casa" : ". Cuando tengas casa, estará junto a la puerta"}.`);
  }
  /** Ropa de Dedal y botellas de Pitón. */
  chooseWear(action: string, arg: string, npc: GameNpc) {
    const label = (item: { id: string; label: string; price: number }) => ({ id: `wear:take:${item.id}`, label: wardrobe.owned.has(item.id) ? `${item.label} · ${wardrobe.suit === item.id || wardrobe.bottle === item.id ? "quitar" : "poner"}` : `${item.label} · ${item.price === 0 ? "se gana" : coinsText(item.price)}` });
    const show = (rack: Rack | null, text: string) => this.g.talk.openScenarioDialogue(npc, npc.name, text, [
      ...(rack ? SUITS.filter((s) => s.rack === rack) : BOTTLES).map(label), ...(rack ? [{ id: "wear:racks", label: "Otra percha" }] : []), { id: "close", label: "¡Gracias!" },
    ]);
    if (action === "racks") { this.g.talk.openScenarioDialogue(npc, npc.name, `Todo se paga con monedas; llevas ${coinsText(this.g.coins.left)}. ¿Qué percha miramos?`, [...(Object.keys(RACKS) as Rack[]).map((id) => ({ id: `wear:rack:${id}`, label: RACKS[id].label })), { id: "close", label: "Solo miraba" }]); return; }
    if (action === "rack") { show(arg as Rack, RACKS[arg as Rack].note); return; }
    if (action === "bottles") { show(null, `El dibujo es de adorno. El color no se toca: dice qué fuego apaga. Llevas ${coinsText(this.g.coins.left)}.`); return; }
    const suit = findSuit(arg);
    const item = suit ?? findBottle(arg);
    if (!item) return;
    const rack = suit?.rack ?? null;
    if (wardrobe.owned.has(item.id)) wardrobe.wear(item.id);
    else if (rack === "amistad") { show(rack, `${item.note} ${item.id === "egresado" ? "Se gana al terminar el Acto 1 de la Aventura." : "Lo traen los recuerdos de amistad: conversa con los vecinos en días distintos."}`); return; }
    else if (rack === "cine") { show(rack, `${item.note} Lo regala su película en el Cine Halo, con medalla de plata.`); return; }
    else if (rack === "mar") { show(rack, `${item.note} Se gana en la Playa: buceo, travesía en kayak o cruce a nado, con medalla de plata.`); return; }
    else if (rack === "brigada") { show(rack, `${item.note} Este se gana: pregunta por la brigada en cada zona, o por la Tía Rayuela en la Casa de Juegos.`); return; }
    else if (!this.g.coins.spend(item.price)) { show(rack, `Te faltan ${coinsText(item.price - this.g.coins.left)}. ${COIN_HOW}`); return; }
    else { wardrobe.gain(item.id); audio.sfx("clear", 0.5); this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, 24); }
    this.g.redress();
    this.g.cheer = Math.max(this.g.cheer, 1);
    this.g.report.emitHud();
    const on = wardrobe.suit === item.id || wardrobe.bottle === item.id;
    show(rack, !on ? "Guardado. Vuelve cuando lo quieras." : suit && ["wood", "chick", "mono"].includes(this.g.heroId) ? `${item.note} Con ese disfraz no se nota: pruébalo con otro personaje.` : item.note);
  }
  private pin: THREE.Group | null = null;
  wearPin() {
    this.pin?.removeFromParent();
    this.pin = this.g.purse.pin ? buildPin(this.g.purse.pin) : null;
    if (this.pin) this.g.rig.body.add(this.pin);
  }
  /** Lo aprendido con cada vecino. */
  usePerks() {
    const { purse, larder, field } = this.g;
    const { skills } = this.g.upgrades;
    larder.room = (purse.has("olla") ? 8 : 6) + bagRoom(skills);
    larder.pour = (purse.has("zanahoria") ? 2 : 1) * gardenPour(skills);
    larder.sap = (purse.has("manzana") ? 0.5 : 1) * gardenRest(skills);
    this.g.quests.luck = relicLuck(skills);
    field.hush = (purse.has("caracol") ? 0.5 : 1) * photoHush(skills);
    field.steady = purse.has("mariquita") ? 0.5 : 1;
  }
}
