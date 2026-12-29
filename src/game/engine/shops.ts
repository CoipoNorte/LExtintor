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
import { MEDALS, TOKENS, amount, findOffer, offersOf, tokensOf } from "../rules/tokens";
import { MOVIES } from "../arcade/flat";
import { agenda, ZONE_LABEL } from "../rules/agenda";
import { audio } from "../audio/audio";
import { buildPin } from "../actors/pins";
import { COIN_HOW } from "./constants";
import type { GameNpc, ScenarioDialogueOption } from "./types";
import { System } from "./system";

/** Tiendas: emblemas, monedas, muebles y ropa. */
export class Shops extends System {
  /** Suma emblemas y lo cuenta. */
  pay(token: TokenId, count: number) {
    if (count <= 0) return;
    this.g.purse.earn(token, count);
    this.g.coins.add(count);
    this.jot({ kind: "token", n: count });
    this.g.callbacks.onToast(`+${amount(token, count)} ${`de ${TOKENS[token].from}`.replace("de el ", "del ")}. Llevas ${this.g.purse.of(token)}. +${coinsText(count)}.`, "good");
    this.g.report.emitHud();
  }
  /** Al acabar un minijuego: medalla, puntos y emblemas. */
  /** Emblema de quien invita a esta ronda: en su tienda se paga con lo suyo, aunque el juego sea de todos. */
  host: TokenId | null = null;
  /** Dentro de un local, quien lo atiende; fuera, el juego paga con su emblema de siempre. */
  hostHere(): TokenId | null { return this.g.siteDef?.folk && this.g.level.wing ? this.g.siteDef.folk.flatMap((f) => tokensOf(f.name))[0]?.id ?? null : null; }
  /** Lo que pasa se apunta en la agenda; lo cumplido paga en el momento. */
  jot(event: JobEvent) {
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
    const { medal, token, count } = this.g.purse.award(game, value, this.host);
    if (!medal) return;
    this.jot({ kind: "play", id: game });
    this.g.missions.enlist("play", game);
    if (count) this.jot({ kind: "token", n: count });
    const points = medal * 5;
    const coins = medal * 3;
    this.g.coins.add(coins);
    if (this.g.scenarioId) { this.g.scenarioPoints += points; this.g.saves.saveScenarioProgress(); } else this.g.score += points * 10;
    const suits: Partial<Record<string, string>> = { ...MOVIES, ...SEA_GAMES };
    const prize = medal > 1 && suits[game] ? findSuit(suits[game]!) : undefined;
    if (prize && !wardrobe.owned.has(prize.id)) { wardrobe.gain(prize.id); this.g.redress(); this.g.callbacks.onToast(`Traje ${prize.rack === "mar" ? "del mar" : "de película"}: «${prize.label}», ya puesto.`, "good"); }
    this.g.callbacks.onToast(`${MEDALS[medal]} · ${token ? `+${amount(token, count)} (llevas ${this.g.purse.of(token)}) · ` : ""}+${this.g.scenarioId ? points : points * 10} puntos · +${coinsText(coins)}`, "good");
  }
  shopOptions(name: string): ScenarioDialogueOption[] {
    return [...(name === "Marejada" ? (Object.keys(SEA_GAMES) as Array<keyof typeof SEA_GAMES>).map((id) => ({ id: `mar:${id}`, label: ARCADE_NAMES[id] })) : []), ...(name === "Anya" || (GAMES_HOSTS as readonly string[]).includes(name) ? [{ id: "juegos:", label: "Todos los juegos" }, { id: "juegos:pasaporte", label: "Mi pasaporte de juegos" }] : []), ...this.g.homes.homeOffers(name), ...tokensOf(name).map((token) => ({ id: `shop:${token.id}`, label: `Canjear ${token.many} (${this.g.purse.of(token.id)})` }))];
  }
  chooseShopDialogue(id: string, npc: GameNpc): boolean {
    if (id.startsWith("juegos:")) { this.g.games.browseGames(id.slice(7), npc); return true; }
    if (id.startsWith("mar:")) { this.g.talk.closeScenarioDialogue(); this.g.games.playArcade(id.slice(4) as ArcadeId); return true; }
    if (id.startsWith("brigada:")) { this.g.missions.chooseBrigade(id.slice(8), npc); return true; }
    const { purse } = this.g;
    const open = (token: TokenId, text: string) => this.g.talk.openScenarioDialogue(npc, npc.name, text, [
      ...offersOf(token).map((offer) => ({
        id: `buy:${offer.id}`,
        label: purse.owned.has(offer.id) ? offer.kind === "pin" ? purse.pin === token ? "Quitarme la insignia" : `Ponerme la ${offer.label.toLowerCase()}` : `${offer.label} · ya es tuyo` : `${offer.label} · ${amount(token, offer.price)}`,
      })),
      { id: `how:${token}`, label: "¿Cómo gano más?" }, { id: "close", label: "¡Gracias!" },
    ]);
    if (id.startsWith("shop:")) {
      const token = id.slice(5) as TokenId;
      open(token, purse.of(token) ? `Llevas ${amount(token, purse.of(token))}. Mira con calma, que nada se echa a perder.` : `Aquí se paga en ${TOKENS[token].many}. ${TOKENS[token].how}`);
    } else if (id.startsWith("how:")) open(id.slice(4) as TokenId, `${TOKENS[id.slice(4) as TokenId].how} Cuanto mejor te salga, más te llevas: una de bronce, dos de plata y tres de oro.`);
    else if (id.startsWith("buy:")) {
      const offer = findOffer(id.slice(4));
      if (!offer) return false;
      if (purse.owned.has(offer.id)) {
        if (offer.kind === "pin") { purse.wear(purse.pin === offer.token ? null : offer.token); this.wearPin(); open(offer.token, purse.pin ? "Te queda que ni pintada." : "Guardada. En el bolsillo también presume."); }
        else open(offer.token, `Eso ya lo llevas puesto. ${offer.note}`);
      } else if (offer.haul && this.g.larder.full) open(offer.token, "Traes el bolsillo a reventar. Deja algo en un mantel y vuelve.");
      else if (!purse.buy(offer)) open(offer.token, `Te ${offer.price - purse.of(offer.token) === 1 ? "falta" : "faltan"} ${amount(offer.token, offer.price - purse.of(offer.token))}. No hay prisa, no se lo doy a nadie más.`);
      else {
        audio.sfx("clear", 0.5);
        this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, offer.kind === "treat" ? 14 : 40);
        if (offer.haul) this.g.larder.grab(offer.haul);
        if (offer.points) { this.g.scenarioPoints += offer.points; this.g.saves.saveScenarioProgress(); }
        if (offer.kind === "pin") this.wearPin();
        this.usePerks();
        this.g.cheer = Math.max(this.g.cheer, 1.2);
        open(offer.token, offer.points ? `${offer.note} +${offer.points} puntos.` : offer.note);
      }
    } else return false;
    return true;
  }
  /** Muebles y papel mural: con el emblema de quien vende o, si no tiene, con monedas. */
  chooseDecor(action: string, arg: string, npc: GameNpc) {
    const mine = tokensOf(npc.name).map((t) => t.id);
    const cost = (d: { token?: TokenId; price: number }) => d.token ? amount(d.token, d.price) : coinsText(d.price);
    const pockets = mine.length ? mine.map((t) => amount(t, this.g.purse.of(t))).join(" y ") : coinsText(this.g.coins.left);
    const papers = action === "papers" || action === "roll";
    const list = (text: string) => this.g.talk.openScenarioDialogue(npc, npc.name, text, [
      ...(papers ? soldBy(PAPERS, mine, npc.name).map((d) => ({ id: `deco:roll:${d.id}`, label: home.rolls.has(d.id) ? `${d.label} · ya es tuyo` : `${d.label} · ${cost(d)}` })) : soldBy(DECOR, mine, npc.name).map((d) => ({ id: `deco:buy:${d.id}`, label: `${d.label} · ${cost(d)}` }))),
      { id: "close", label: "¡Gracias!" },
    ]);
    if (action === "shop" || action === "papers") { list(`${papers ? "Por rollos, y no se despega." : "Todo hecho a mano."} Llevas ${pockets}.${home.stage === "home" || ESTATES.some((e) => estates.owns(e)) ? "" : " Si aún no tienes casa, te lo guardo en la caja de mudanza."}`); return; }
    const piece = papers ? findPaper(arg) : findDecor(arg);
    if (!piece) return;
    if (papers && home.rolls.has(piece.id)) { list(`${piece.label} ya es tuyo. Se cambia desde la caja de mudanza.`); return; }
    const has = piece.token ? this.g.purse.of(piece.token) : this.g.coins.left;
    if (!(piece.token ? this.g.purse.spend(piece.token, piece.price) : this.g.coins.spend(piece.price))) { list(`Te faltan ${cost({ token: piece.token, price: piece.price - has })}. ${piece.token ? TOKENS[piece.token].how : COIN_HOW}`); return; }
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
    else if (rack === "amistad") { show(rack, `${item.note} ${item.id === "egresado" ? "Se gana al completar los Primeros pasos, desde Ayuda." : "Lo traen los recuerdos de amistad: conversa con los vecinos en días distintos."}`); return; }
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
    larder.room = purse.has("olla") ? 8 : 6;
    larder.pour = purse.has("zanahoria") ? 2 : 1;
    larder.sap = purse.has("manzana") ? 0.5 : 1;
    field.hush = purse.has("caracol") ? 0.5 : 1;
    field.steady = purse.has("mariquita") ? 0.5 : 1;
  }
}
