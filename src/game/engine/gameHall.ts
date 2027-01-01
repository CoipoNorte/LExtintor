import { isOpen } from "../rules/journey";
import { gamePace } from "../rules/zoneLevel";
import { STATIONS } from "../arcade/metro";
import type { ActivityHud, CampSpotKind } from "../rules/campSpots";
import type { Arcade, ArcadeId } from "../arcade";
import { ARCADE_NAMES, DATA_GAMES, FOUNDRY_GAMES, GAS_GAMES, GUIDED, KITCHEN_GAMES, openArcade } from "../arcade";
import { BIRD_KINDS } from "../dialogue/fieldLines";
import { Builder } from "../render/builder";
import { GAME_CONTROLS, GRIPS, modeOf } from "../input/gameControls";
import { MAX_STEP } from "../render/framePacer";
import { MEDALS, medal } from "../rules/tokens";
import { MOVIES, flatName } from "../arcade/flat";
import { NEED_GUIDE } from "../dialogue/trailLines";
import { PASSPORT, SHELF_PAGE, SHELVES } from "../sites/gamesHouse";
import { actLabel, bindings } from "../input/controls";
import { audio } from "../audio/audio";
import { buzz } from "../input/pad";
import { coinsText, findSuit, wardrobe } from "../actors/wardrobe";
import { heroInfo } from "../actors/hero";
import { keepBest } from "../save/trailSave";
import { tallyOf } from "../arcade/ladder";
import { clamp } from "./constants";
import type { GameNpc } from "./types";
import { System } from "./system";

/** Minijuegos: elegirlos, abrirlos, jugarlos y cobrar. */
export class GameHall extends System {
  // ------------------------------------------------------ la Casa de Juegos
  /** Todos los minijuegos en un solo menú: primero el estante, después la página. */
  /** La cartelera: qué película se vive hoy. */
  showBill() {
    const { best } = this.g.quests.save, won = (id: string) => { const n = best[id] === undefined ? 0 : medal(id, best[id]!); return n ? ` · ${MEDALS[n]}` : ""; };
    this.g.talk.openScenarioDialogue(null, "Cartelera", "Hoy la película la haces tú. Con medalla de plata, te llevas el traje.", [
      ...[...Object.keys(MOVIES) as Array<keyof typeof MOVIES>, "jumper" as const].map((id) => ({ id: `brew:${id}`, label: `${flatName(id)}${won(id)}` })), { id: "close", label: "Solo vine por las cabritas" },
    ]);
    this.g.talk.scenarioDialogue!.role = "Cine Halo";
  }
  browseGames(path: string, npc: GameNpc) {
    const [shelf, arg] = path.split(":"), { best } = this.g.quests.save;
    const won = (id: string) => best[id] === undefined ? 0 : medal(id, best[id]!);
    const all = SHELVES.flatMap((s) => s.games), stars = all.filter((id) => won(id) > 0).length;
    if (shelf === "play" && arg) { this.g.talk.closeScenarioDialogue(); this.playArcade(arg as ArcadeId, arg === "photo" ? Math.floor(Math.random() * BIRD_KINDS.length) : undefined, true); return; }
    if (shelf === "pasaporte") {
      const next = PASSPORT[this.g.missions.squad.passport];
      if (next && stars >= next.need) {
        this.g.missions.squad.passport += 1; this.g.missions.squad.store(); this.g.coins.add(next.coins);
        const suit = findSuit(next.suit ?? null);
        if (suit) { wardrobe.gain(suit.id); this.g.redress(); }
        audio.sfx("clear"); this.g.burstConfetti(this.g.player.x, 1, this.g.player.z, 50);
        this.g.talk.openScenarioDialogue(npc, npc.name, `¡Sello! ${next.need} juegos con medalla: ${coinsText(next.coins)}${suit ? ` y el traje «${suit.label}», ya puesto` : ""}.`, [{ id: "juegos:pasaporte", label: "¿Y el siguiente?" }, { id: "close", label: "¡Gracias!" }]);
      } else this.g.talk.openScenarioDialogue(npc, npc.name, `Tienes medalla en ${stars} de ${all.length} juegos. ${next ? `Con ${next.need} hay premio.` : "Ya no me quedan sellos. Ni palabras."}`, [{ id: "juegos:", label: "Todos los juegos" }, { id: "close", label: "¡A jugar!" }]);
      this.g.report.emitHud();
      return;
    }
    const at = SHELVES.find((s) => s.id === shelf), page = Number(arg) || 0;
    if (!at) { this.g.talk.openScenarioDialogue(npc, npc.name, `${all.length} juegos, una sola puerta. ¿Qué te apetece?`, [...SHELVES.map((s) => ({ id: `juegos:${s.id}`, label: `${s.label} (${s.games.filter((g) => won(g) > 0).length}/${s.games.length})` })), { id: "close", label: "Solo miraba" }]); return; }
    const pages = Math.ceil(at.games.length / SHELF_PAGE), list = at.games.slice(page * SHELF_PAGE, (page + 1) * SHELF_PAGE);
    this.g.talk.openScenarioDialogue(npc, npc.name, `${at.label}${pages > 1 ? `, ${page + 1} de ${pages}` : ""}. Lo que ganes aquí vale igual que en su sitio.`, [
      ...list.map((g) => ({ id: `juegos:play:${g}`, label: `${ARCADE_NAMES[g]}${won(g) ? ` · ${MEDALS[won(g)]}` : ""}` })), ...(pages > 1 ? [{ id: `juegos:${at.id}:${(page + 1) % pages}`, label: "Más juegos" }] : []), { id: "juegos:", label: "Otro estante" }, { id: "close", label: "Nada" },
    ]);
  }

  /** Abre un minijuego con su propio escenario. */
  /** Abre un minijuego desde el terrario o el panel de pruebas, sin exigir compañía. */
  openGame(id: ArcadeId) {
    if (this.g.demo) return;
    this.g.skipFlight();
    this.playArcade(id, id === "photo" ? Math.floor(Math.random() * BIRD_KINDS.length) : undefined, true);
  }
  /** Va a un rincón del campamento y empieza lo que allí se hace. */
  visitSpot(kind: CampSpotKind) {
    if (!this.g.scenarioId || this.g.site || this.g.veil.busy) return;
    this.g.controls.resetInput();
    this.g.veil.cover("Campamento", () => {
      if (this.g.disposed || !this.g.scenarioId) return;
      this.g.debug.debugCalmCamp();
      const spot = this.g.camp?.spots.find((s) => s.kind === kind);
      if (!spot) return;
      const at = this.g.nav?.nearestFree(spot.x, spot.z + 0.9) ?? spot;
      this.g.player.x = at.x;
      this.g.player.z = at.z;
      this.g.camera3d.updateCamera(0, true);
      this.g.camp!.start(spot);
      this.g.report.emitHud();
    });
  }
  playArcade(id: ArcadeId, subject?: number, free = false) {
    const pal = this.g.pal;
    if (!free && GUIDED.includes(id) && pal?.kind !== "lola" && pal?.kind !== "anya") { this.g.camp?.comment(heroInfo(this.g.heroId).name, NEED_GUIDE); return; }
    if (this.g.veil.busy) return;
    this.g.shops.host = this.g.site ? this.g.shops.hostHere() : null;
    this.g.stroll.guide?.end();
    this.g.controls.resetInput();
    audio.fire(0);
    // Primero se corre el telón; el cambio de escena y de botones ocurre detrás.
    this.g.veil.cover(ARCADE_NAMES[id], () => this.raiseArcade(id, subject), "wipe");
  }
  /** Bucear por mirar: sin puntos ni marcas. Se consume al empezar. */
  calmDive: "sea" | "lake" | null = null;
  /** MiPudu sacado de la mochila. Se consume al empezar. */
  pocket = false;
  /** Se fija al empezar: subir de nivel a media partida no la acelera. */
  private pace = 1;
  private raiseArcade(id: ArcadeId, subject?: number) {
    const { pal } = this.g, { calmDive, pocket } = this;
    this.calmDive = null; this.pocket = false;
    this.g.arcade?.dispose();
    this.g.controls.resetInput();
    // Las frases al vuelo del campamento no entran en el minijuego.
    for (const { el } of this.g.murmurs) el.remove();
    this.g.murmurs = [];
    const { save } = this.g.quests;
    this.g.arcade = openArcade(id, {
      mobile: this.g.mobile, builder: this.fineBuilder ??= new Builder(this.g.mobile, true), heroId: this.g.heroId, heroKind: heroInfo(this.g.heroId).kind, heroName: heroInfo(this.g.heroId).name,
      pal: pal ? { name: pal.npc.name, look: pal.npc.rig.look, costume: pal.kind === "fox" ? (this.g.who === "fox" ? undefined : "overol") : "campero" } : this.g.company.buddy ? { name: this.g.company.buddy.name, look: this.g.company.buddy.rig.look } : null,
      best: save.best,
      keep: (key, value, low) => { this.g.shops.payRound(key, value); return keepBest(save, key, value, low); },
      sfx: (name, volume) => audio.sfx(name, volume),
      nature: (name, volume) => audio.nature(name, volume),
      bell: () => audio.office("bowl", 1),
      buzz: (pattern) => { buzz(pattern); },
      speak: (ch) => this.g.talk.speak(ch),
      fx: (name, volume) => audio.action(name, volume),
      subject,
      calm: calmDive ?? undefined,
      pocket,
      mode: modeOf(id, bindings.games, this.g.play.gyroOn),
      cook: this.g.scenarioId === "cocina" ? "Canela" : undefined,
      coins: this.g.coins,
      travel: (station) => { if (station !== this.g.scenarioId) this.g.course.lessonDone("metro"); this.g.trips.metroOut(station); },
      shot: (scene, camera, half, species) => this.g.callbacks.onPhoto({ shot: this.g.photos.grab(scene, camera, half), caption: BIRD_KINDS[species].name, place: "Aves de Chile", species }),
      zone: this.g.scenarioId ?? undefined,
      shut: STATIONS.filter((s) => !isOpen(s.id)).map((s) => s.id),
      flora: this.g.who !== "flora" && this.g.npcs.some((n) => n.id === "flora" && Math.hypot(n.x - this.g.player.x, n.z - this.g.player.z) < 9),
      crowd: id === "piano" ? this.g.npcs.filter((n) => n.name && n.rig.look && Math.hypot(n.x - this.g.player.x, n.z - this.g.player.z) < 16).sort((a, b) => Math.hypot(a.x - this.g.player.x, a.z - this.g.player.z) - Math.hypot(b.x - this.g.player.x, b.z - this.g.player.z)).slice(0, 4).map((n) => ({ name: n.name, look: n.rig.look })) : undefined,
      music: { key: (midi, seconds, loud, pan) => audio.pianoNote(midi, seconds, loud, pan), sing: (midi, seconds, who, loud) => audio.singNote(midi, seconds, who, loud), hush: (on) => audio.hush(on), warm: (midis) => audio.pianoWarm(midis) },
      reward: (game, count) => {
        if (game === "carrots") this.g.larder.harvest(count);
        else if (game === "grapes") this.g.larder.vintage(count);
        else if (game === "photo") { this.g.photos.photoTaken(); this.g.shops.pay("caracol", 2); }
      },
    });
    this.pace = calmDive ? 1 : gamePace(id, this.g.scenarioId);
    this.g.subject = subject;
    this.g.play.syncMotion();
    this.g.arcade.resize(this.g.viewW / this.g.viewH);
    this.g.renderer.compile(this.g.arcade.scene, this.g.arcade.camera);
    this.g.report.emitHud();
  }
  /** Curvas más lisas para los minijuegos, que se ven de cerca. */
  fineBuilder: Builder | null = null;
  warming = true;

  closeArcade() {
    if (!this.g.arcade || this.g.veil.busy) return;
    this.g.veil.cover(null, () => {
      const game = this.g.arcade?.id;
      this.g.arcade?.dispose();
      this.g.arcade = null;
      const { best } = this.g.quests.save;
      for (const [games, prize] of [[GAS_GAMES, "chispita"], [KITCHEN_GAMES, "canela"], [DATA_GAMES, "tronco"], [FOUNDRY_GAMES, "felipe"]] as const)
        if (game && games.includes(game) && games.every((id) => best[id] !== undefined && medal(id, best[id]) > 0)) this.g.callbacks.onUnlock(prize);
      this.g.play.syncMotion();
      this.g.actionCooldown = 0.45;
      this.g.controls.resetInput();
      this.g.report.emitHud();
    }, "wipe");
  }
  updateArcade(dt: number) {
    this.g.controls.pollGamepad(dt);
    const game = this.g.arcade;
    if (!game) return;
    if (this.g.interactQueued) { this.g.interactQueued = false; game.tap(); }
    // Quien anda y mira a la vez necesita cada palanca por su lado.
    const move = game.id === "water" ? this.g.motion.readInput() : game.twin ? this.g.controls.twinInput() : this.g.controls.aimInput();
    const { pressedKeys: k } = this.g;
    const arrows = game.twin ? { x: Number(k.has("ArrowRight")) - Number(k.has("ArrowLeft")), y: Number(k.has("ArrowDown")) - Number(k.has("ArrowUp")) } : { x: 0, y: 0 };
    game.input.look.x = this.g.pad.look.x * bindings.padSpeed + arrows.x;
    game.input.look.y = this.g.pad.look.y * bindings.padSpeed + arrows.y;
    game.input.move.x = move.x;
    game.input.move.y = move.y;
    this.steerGame(game, dt);
    const steps = Math.max(1, Math.ceil(dt / MAX_STEP));
    for (let i = 0; i < steps; i++) game.update(dt * this.pace / steps);
    if (!game.over && this.g.ladder?.game === game) { const won = this.g.ladder.steps.step(tallyOf(game)); if (won) game.praise(won.text, won.level); }
    if (game.again) this.playArcade(game.id, this.g.subject, true);
  }
  /** El minijuego, con flechas en pantalla si se mueve algo y una línea de cómo se juega al empezar. */
  arcadeHud(game: Arcade): ActivityHud {
    const hud = game.hud(), { group, tall, how } = GAME_CONTROLS[game.id];
    const free = !hud.stick && !hud.twin && !hud.dual && !hud.split && !game.over;
    const ladder = this.g.ladderHud(game), tally = tallyOf(game);
    const shown = { ...hud, ladder: game.over || tally === null || hud.ladder === null ? null : ladder.hud(), hint: (game.over && tally !== null ? ladder.almost(tally) : null) ?? hud.hint ?? (!game.over && game.time < 7 ? how : null), dirs: free && group === "move" ? tall ? "xy" as const : "x" as const : free && group === "look" ? "xy" as const : null };
    const grip = GRIPS[game.id];
    if (!grip || game.over) return shown;
    const { hands, icon } = grip;
    if (this.g.mobile && (hands === "finger" || hands === "drag")) shown.dirs = null;
    if (this.g.mobile && hands === "finger") shown.action = null;
    if (hands === "stick") shown.dirs = null;
    if (hands === "stick" || hands === "swipe") shown.hands = hands;
    if (icon && hud.action && !hud.pad) {
      shown.pad = [{ id: "act", label: hud.action, icon, at: "e", hold: true, key: actLabel(), rest: game.actRest }, ...(grip.jump ? [{ id: "jump", label: "Saltar", icon: "jump" as const, at: "s" as const, hold: true, key: "↑" }] : [])];
      shown.action = null;
    }
    return shown;
  }
  /** Suma a las teclas y la palanca el control que se eligió para este minijuego. */
  private steerGame({ id, input }: Arcade, dt: number) {
    if (GAME_CONTROLS[id].group !== "move") return;
    const mode = modeOf(id, bindings.games, false);
    if (mode === "drag") return;
    // Aquí el dedo ya no arrastra nada: solo pulsa.
    input.drag.x = input.drag.y = 0;
    if (mode === "touch") { if (input.held && input.at && Math.abs(input.at.x) > 0.02) input.move.x += Math.sign(input.at.x); }
    else if (this.g.play.lean) {
      this.g.play.lean.step(dt);
      input.move.x += this.g.play.lean.at.x;
      if (GAME_CONTROLS[id].tall) input.move.y += this.g.play.lean.at.y;
    }
    input.move.x = clamp(input.move.x, -1, 1);
    input.move.y = clamp(input.move.y, -1, 1);
  }
}
