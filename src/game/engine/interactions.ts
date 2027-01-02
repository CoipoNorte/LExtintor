import { vibeOf } from "../sites/vibe";
import { isOpen, needs } from "../rules/journey";
import { has, optionOpen } from "../rules/unlocks";
import type { ArcadeId } from "../arcade";
import type { FurnitureDef } from "../world/levelTypes";
import { ASK, CANOE } from "../dialogue/interactText";
import { DEBRIS_CLEAR_TIME, INTERACT_RANGE } from "../rules/balance";
import { PLAY_REACH, playOf } from "../furniture/playables";
import { RISER_NAMES } from "../rules/visit";
import { STATIONS } from "../arcade/metro";
import { SWAP_HOLD } from "../actors/gestures";
import { actionAnswers, gatherThings, spotOwner } from "../rules/interact";
import { audio } from "../audio/audio";
import { clearLine } from "../world/geometry";
import { floraKind } from "../world/nativeFlora";
import { gateFront } from "../sites/metroGate";
import { getScenario } from "../world/scenarios";
import { BUS_LINES, busStops, readWays, wayName } from "../sites/wayfinding";
import { inMeadow } from "../world/campLands";
import { usableFurniture } from "../world/levelShape";
import { CHEESE_RANGE, rand } from "./constants";
import type { CheeseEntity, DebrisEntity, PromptOption } from "./types";
import { System } from "./system";

/** Qué se puede hacer aquí y el botón de acción. */
export class Interactions extends System {
  /** Calmar es una pulsación; cambiar de extintor, un instante de botón (aunque se suelte antes). */
  private updateHold(dt: number, current: PromptOption | null) {
    const act = this.g.interactHeld || this.g.interactQueued || this.g.pad.a;
    const swap = this.g.swapHeld || this.g.swapQueued || this.g.pad.y || this.g.pad.lb;
    this.g.swapQueued = false;
    if (!act && !swap) this.g.holdSpent = false;
    const free = !this.g.holdSpent && this.g.phase === "playing" && !this.g.paused && !this.g.talk.inDialogue && this.g.actionCooldown === 0;
    if (!free) { this.g.hold = null; return; }
    if (act && current?.kind === "rescue" && current.npc) {
      this.g.hold = null;
      this.g.holdSpent = true;
      this.g.interactQueued = false;
      this.g.actionCooldown = 0.2;
      this.g.calm.startShake(current.npc);
      this.g.promptNpc = null;
      this.g.report.emitHud();
      return;
    }
    const wants = swap || !!this.g.hold || act && (!current || current.id === "extinguisher");
    const station = wants && this.g.holster.isNearExtinguisher() ? this.g.holster.nearbyStation() : null;
    if (!station) { this.g.hold = null; return; }
    const t = (this.g.hold?.id === station.id ? this.g.hold.t : 0) + dt;
    this.g.hold = { id: station.id, t };
    if (t < SWAP_HOLD) return;
    this.g.hold = null;
    this.g.holdSpent = true;
    this.g.actionCooldown = 0.2;
    this.g.holster.cycleExtinguisher();
    this.g.report.emitHud();
  }

  /** Todo lo que se puede hacer aquí y ahora, de lo más urgente a lo menos. */
  private promptChoices(): PromptOption[] {
    // Con la boca llena no se habla.
    if (this.g.seats.meal && !this.g.seats.meal.quick) return [];
    if (this.g.seats.lounge) return this.g.seats.lounge.held ? [] : this.g.seats.restingChoices(() => this.g.roads.leaveLounge());
    const { player, promptNpc } = this.g;
    const list: PromptOption[] = [];
    const s = this.g.level.stairs;
    const plain = (name: string) => name.replace(/^Conejo /, "");
    if (this.g.homes.ghost) return this.g.homes.homeChoices();
    list.push(...this.g.homes.homeChoices());
    if (this.g.buu && !this.g.buu.leaving) {
      const ghost = this.g.buu.npc;
      if (Math.hypot(player.x - ghost.x, player.z - ghost.z) < 1.6) list.push({ id: "buu", kind: "talk", label: "¿Un fantasma?", name: "Fantasma", target: ghost, run: () => this.g.tower.talkToBuu() });
    }
    if (this.g.safeTalk && !this.g.scenarioId) {
      const npc = this.g.safeTalk;
      list.push({ id: npc.id, kind: "talk", label: npc.name, name: plain(npc.name), target: npc, run: () => this.g.chats.talkToRescued(npc) });
    }
    const door = this.g.scenarioId ? this.g.trips.cabinDoor() : null;
    if (door && Math.abs(player.x - door.x) < 0.6 && Math.hypot(player.x - door.x, player.z - door.z) < 0.62) {
      const label = this.g.place === "camp" ? "Entrar" : "Salir";
      list.push({ id: "door", kind: "door", label, name: label, target: door, run: () => {
        if (this.g.scenarioWaveActive || this.g.scenarioTimedOut) this.g.callbacks.onToast("Ahora no: primero hay que terminar con los focos.", "fire");
        else this.g.trips.travel(this.g.place === "camp" ? "cabin" : this.g.place === "tent" ? this.g.tentFrom : "camp", null, false, this.g.place === "tent" ? this.g.tentWing : null);
      } });
    }
    for (const way of this.g.scenarioId && !this.g.duel ? this.g.trips.passages() : []) {
      if (Math.hypot(player.x - way.x, player.z - way.z) > 1.25) continue;
      list.push({ id: `way-${way.wing ?? way.to}`, kind: "door", label: way.label, name: way.label, target: way, run: () => {
        if (this.g.scenarioWaveActive || this.g.scenarioTimedOut || this.g.fires.length > 0) this.g.callbacks.onToast("Ahora no: primero hay que terminar con los focos.", "fire");
        else if (way.wing === "edificio") this.g.trips.enterTower();
        else if (way.wing?.startsWith("home:")) this.g.homes.openEstate(way.wing.slice(5));
        else this.g.trips.travel(way.to, null, false, way.wing ?? null);
      } });
    }
    const scenarioDef = this.g.scenarioId && this.g.place === this.g.home && !this.g.level.wing ? getScenario(this.g.scenarioId) : undefined;
    const exit = this.g.motion.exitLocal(player.x, player.z);
    if (scenarioDef && exit && exit.front < 0.95 && exit.front > 0 && Math.abs(exit.side) < 0.55 && !this.g.duel) {
      list.push({ id: "exit", kind: "exit", label: scenarioDef.exitLabel, name: "Salir", target: { x: scenarioDef.exitTent.x, z: scenarioDef.exitTent.z }, run: () => this.g.trips.exitScenario() });
    }
    if (scenarioDef && !this.g.duel && !this.g.scenarioWaveActive) {
      const post = this.g.level.furniture.find((f) => f.ways && Math.hypot(f.x - this.g.player.x, f.z - this.g.player.z) < 1.35);
      if (post) list.push({ id: post.id, kind: "office", label: "Leer la señal", name: "Señal", target: post, run: () => {
        this.g.talk.openScenarioDialogue(null, "Señal de caminos", readWays(post.ways!), [...post.ways!.map(({ to }) => ({ id: `go:${to}`, label: `Ir: ${wayName(to)}` })), { id: "close", label: "Seguir paseando" }]);
        this.g.talk.scenarioDialogue!.role = "La M es el Metro; el bus, Roja o Azul";
        this.g.nature.signLook = { x: post.x, z: post.z };
      } });
    }
    // En el Forestal no hay vida de zona: su pieza callada se mira desde aquí.
    if (this.g.place === "camp" && !this.g.scenarioWaveActive && !this.g.duel) {
      const still = this.g.level.furniture.find((f) => f.kind === "vibe" && Math.abs(f.x - player.x) < f.w / 2 + 0.8 && Math.abs(f.z - player.z) < f.d / 2 + 0.8);
      if (still) list.push({ id: still.id, kind: "office", label: `Mirar: ${vibeOf(still).label.toLowerCase()}`, name: "Mirar", target: still, run: () => {
        audio.sfx("pickup"); this.g.nature.signLook = { x: still.x, z: still.z + still.d / 2 + 0.6 }; // delante: si no, se taparía a sí mismo
        this.g.talk.openScenarioDialogue(null, vibeOf(still).label, vibeOf(still).lines.join(" "), null);
      } });
    }
    // El bus a otra zona. Donde la salida comparte paradero, el bus va a un lado.
    const stop = scenarioDef && !this.g.duel ? busStops(this.g.scenarioId).find((s) => { const dx = player.x - s.x, dz = player.z - s.z, shared = s.x === scenarioDef.exitTent.x && s.z === scenarioDef.exitTent.z; return dz > 0 && dz < 1.5 && dx < 1.9 && dx >= (shared ? 0.55 : -1.3); }) : undefined;
    if (scenarioDef && stop) {
      list.push({ id: "bus", kind: "office", label: `Tomar el bus, ${BUS_LINES[stop.line].name}`, name: "Bus", target: { x: stop.x + 1.1, z: stop.z }, run: () => this.g.trips.takeBus(stop.line) });
    }
    const gate = scenarioDef && this.g.scenarioId && !this.g.duel ? gateFront(this.g.scenarioId) : null;
    if (gate) {
      const { x, z } = gate;
      if (Math.abs(player.x - x) < 1.3 && Math.abs(player.z - z) < 0.95) list.push({ id: "metro", kind: "office", label: "Bajar al Metro", name: "Metro", target: { x, z: z - 1.2 }, run: () => {
        if (this.g.scenarioWaveActive || this.g.scenarioTimedOut || this.g.fires.length > 0) this.g.callbacks.onToast("Ahora no: primero hay que terminar con los focos.", "fire");
        else if (!has("metro")) this.g.callbacks.onToast("Metro en mantención. El cartel promete «pronto». El cartel es viejo.", "info");
        else if (!STATIONS.some((s) => s.id !== this.g.scenarioId && isOpen(s.id))) this.g.callbacks.onToast(`El Metro aún no sale de aquí. ${needs("forest")}`, "info");
        else this.g.games.playArcade("metro", STATIONS.findIndex((s) => s.id === this.g.scenarioId), true);
      } });
    }
    if (!this.g.scenarioId && this.g.cleared && (this.g.tutorial ? Math.hypot(player.x - s.x, player.z - s.z) < 0.95 : this.g.climbY > 1.7)) {
      list.push({ id: "stairs", kind: "stairs", label: this.g.tutorial ? "Salir" : null, name: this.g.tutorial ? "Salir" : "Subir", target: { x: s.x, z: s.z }, run: () => this.enterStairs() });
      return list;
    }
    if (!this.g.scenarioWaveActive && !this.g.scenarioTimedOut && this.g.fires.length === 0 || this.g.cares.bathing?.mode === "kayak") for (const { id, label, name, x, z, run } of this.g.cares.bathing?.options() ?? []) list.push({ id, kind: "quest", label, name, target: { x, z }, run: () => { run(); this.g.actionCooldown = 0.35; this.g.report.emitHud(); } });
    if (!this.g.scenarioWaveActive && !this.g.scenarioTimedOut && this.g.fires.length === 0) for (const { id, label, name, x, z, run } of this.g.missions.trek?.options() ?? []) list.push({ id, kind: "quest", label, name, target: { x, z }, run: () => { run(); this.g.actionCooldown = 0.35; this.g.report.emitHud(); } });
    if (!this.g.scenarioWaveActive && !this.g.scenarioTimedOut && this.g.fires.length === 0) list.push(...this.g.gadgets.options());
    const hop = this.g.motion.leapSpot();
    if (hop) list.push({ id: `hop-${hop.hop.id}`, kind: "quest", label: "Saltar el arroyo", name: "Saltar", target: hop.to, run: () => this.g.motion.startLeap(hop.to) });
    const calmLand = !this.g.scenarioWaveActive && !this.g.scenarioTimedOut && !this.g.duel && this.g.fires.length === 0;
    for (const { id, label, x, z, run, owner } of [...(this.g.lab?.options(this.g.training.tutorialDone) ?? []), ...this.g.quests.options(), ...(calmLand && this.g.field.pace === 1 ? [...this.g.field.options(), ...this.g.larder.options(), ...this.g.cares.secretOptions(), ...(this.g.cares.care?.options() ?? []), ...(this.g.fauna?.options() ?? [])] : [])] as Array<{ id: string; label: string; x: number; z: number; run: () => void; owner?: FurnitureDef }>) list.push({ id, kind: "quest", label, name: label, owner, target: { x, z }, run: () => { run(); this.g.actionCooldown = 0.35; } });
    for (const { id, label, name, x, z, run } of this.g.place === "ancient" ? [...this.g.reserve.ring.options(), ...this.g.stage.options()] : this.g.scenarioWaveActive || this.g.place !== this.g.home ? [] : this.g.reserve.blaze ? this.g.reserve.blaze.options() : [...this.g.incidents?.options() ?? [], ...this.g.reserve.reserveOptions(), ...this.g.reserve.ring.options(), ...this.g.cares.delivery?.options() ?? [], ...this.g.cares.windStops(), ...this.g.stage.options(), ...this.g.roadside.options(), ...this.g.rivers.options(), ...this.g.picnicKit.options(), ...this.g.dump.options()]) list.push({ id, kind: "quest", label, name, target: { x, z }, run });
    for (const { id, label, name, x, z, run, verb } of this.g.scenarioTimedOut ? [] : this.g.site?.options(calmLand) ?? []) list.push({ id, kind: "quest", label, name, verb, target: { x, z }, run: () => { run(); this.g.actionCooldown = 0.35; this.g.report.emitHud(); } });
    // Los ratos libres solo existen cuando no arde nada.
    const calm = !!this.g.camp && !this.g.scenarioWaveActive && !this.g.scenarioTimedOut && !this.g.duel && this.g.fires.length === 0;
    const spots = calm ? this.g.camp!.near(player.x, player.z).map(({ spot, label }): PromptOption => ({
      id: `camp-${spot.kind}-${spot.item.id}`, kind: "camp", label, name: label, owner: spotOwner(spot, this.g.camp!.spots), target: { x: spot.x, z: spot.z }, camp: spot, run: () => {
        this.g.controls.resetInput();
        this.g.camp!.start(spot);
        // Encender la fogata no arranca nada: evita asar con el mismo toque.
        this.g.actionCooldown = 0.35;
      },
    })) : [];
    // La canoa sirve para viajar y para competir.
    for (const { camp: at } of [...spots]) if (at?.kind === "canoe" && !inMeadow(at.z)) spots.push({ id: `race-${at.item.id}`, kind: "camp", label: CANOE.race, name: CANOE.race, owner: at.item, target: { x: at.x, z: at.z }, camp: at, run: () => this.g.games.playArcade("canoe") });
    // Encendida, además de asar se puede apagar como manda el manual.
    for (const spot of spots) if (spot.camp && this.g.camp!.isLit(spot.camp)) { const at = spot.camp; spots.push({ id: `douse-${at.item.id}`, kind: "quest", label: "Apagar con agua", name: "Apagar", owner: at.item, target: { x: at.x, z: at.z }, run: () => { this.g.camp!.wet(at, 9); this.g.actionCooldown = 0.35; } }); break; }
    const people: PromptOption[] = [];
    let chatty = false;
    if (promptNpc) {
      const wildTalkable = !!this.g.scenarioId && !this.g.scenarioWaveActive && !promptNpc.role;
      const talk = !!promptNpc.role || wildTalkable;
      chatty = !talk || !(promptNpc === this.g.pal?.npc) && Math.hypot(player.x - promptNpc.x, player.z - promptNpc.z) < 1.15;
      people.push({ id: promptNpc.id, kind: talk ? "talk" : "rescue", label: promptNpc.name, name: talk ? plain(promptNpc.name) : "Calmar", target: promptNpc, npc: promptNpc, run: talk ? () => this.g.chats.talkToScenarioRabbit(promptNpc) : undefined });
    }
    list.push(...(chatty ? [...people, ...spots] : [...spots, ...people]));
    const station = this.g.holster.nearbyStation()?.extinguisher;
    if (station && station !== this.g.extinguisherType) list.push({ id: "extinguisher", kind: null, label: null, name: `Extintor ${station}`, target: { x: player.x, z: player.z }, run: () => this.g.holster.cycleExtinguisher() });
    let cheese: CheeseEntity | null = null;
    let bestCheese = CHEESE_RANGE;
    for (const c of this.g.treats.cheeses) {
      const dist = Math.hypot(player.x - c.x, player.z - c.z);
      if (!c.eaten && dist < bestCheese && clearLine(this.g.level.walls, player.x, player.z, c.x, c.z)) { bestCheese = dist; cheese = c; }
    }
    if (cheese) list.push({ id: "cheese", kind: "cheese", label: null, name: "Comer", target: { x: cheese.x, z: cheese.z }, cheese });
    let debris: DebrisEntity | null = null;
    let bestDebris: number = INTERACT_RANGE;
    for (const d of this.g.debris) {
      const dist = Math.hypot(player.x - d.x, player.z - d.z);
      if (!d.cleared && dist < bestDebris) { bestDebris = dist; debris = d; }
    }
    if (debris) list.push({ id: `debris-${debris.x}-${debris.z}`, kind: "debris", label: null, name: "Limpiar", target: { x: debris.x, z: debris.z }, debris });
    if (this.g.trips.visit && this.g.climbY === 0) for (const riser of this.g.trips.visit.risers) {
      if (Math.hypot(player.x - riser.x, player.z - riser.z) < 1.25) list.push({ id: `riser-${riser.kind}`, kind: "quest", label: `Revisar la ${RISER_NAMES[riser.kind].toLowerCase()}`, name: RISER_NAMES[riser.kind], target: { x: riser.x, z: riser.z }, run: () => {
        if (this.g.trips.visit!.has(this.g.floor, riser.kind)) this.g.callbacks.onToast(`${RISER_NAMES[riser.kind]}: revisada y firmada.`, "info");
        else this.g.trips.checkRiser(riser.kind);
      } });
    }
    if (this.g.scenarioId === "centro" && !this.g.trips.drill && !this.g.scenarioWaveActive && !this.g.scenarioTimedOut && this.g.fires.length === 0) {
      const board = this.g.level.furniture.find((f) => f.kind === "drillboard");
      if (board && Math.hypot(player.x - board.x, player.z - board.z) < 1.4) list.push({ id: "drills", kind: "quest", label: "Elegir un desafío", name: "Entrenar", owner: board, target: { x: board.x, z: board.z }, run: () => this.g.trips.askDrill() });
    }
    if (this.g.level.windows?.length && !this.g.scenarioId && !this.g.tutorial && this.g.fires.length === 0 && this.g.climbY === 0) for (const win of this.g.level.windows) {
      if (Math.hypot(player.x - win.x, player.z - win.z) < 1.25) list.push({ id: `window-${win.side}`, kind: "office", label: "Ver la ciudad", name: "Ventana", target: { x: win.x, z: win.z }, run: () => this.g.games.playArcade("vista", this.g.floor * 4 + win.side, true) });
    }
    if (this.g.level.flora && !this.g.scenarioWaveActive && this.g.fires.length === 0 && this.g.climbY === 0) for (const sign of this.g.level.flora) {
      if (Math.hypot(player.x - sign.x, player.z - sign.z) < 1.15) list.push({ id: `flora-${sign.id}`, kind: "office", label: this.g.nature.floraBook.seen.has(sign.id) ? `Releer: ${floraKind(sign.id).name}` : "Leer el letrero", name: floraKind(sign.id).name, target: { x: sign.x, z: sign.z }, run: () => this.g.nature.readFlora(sign.id, sign) });
    }
    // Muebles con juego dentro, en el mapa que sea.
    if ((this.g.cleared || this.g.scenarioId) && !this.g.scenarioWaveActive && this.g.fires.length === 0 && this.g.climbY === 0) {
      for (const item of usableFurniture(this.g.level)) {
        const play = playOf(item);
        if (!play) continue;
        const turned = Math.abs(Math.sin(item.rot)) > 0.7;
        const far = Math.hypot(Math.max(0, Math.abs(player.x - item.x) - (turned ? item.d : item.w) / 2), Math.max(0, Math.abs(player.z - item.z) - (turned ? item.w : item.d) / 2));
        if (far < PLAY_REACH) list.push({ id: `play-${play.game}-${item.id}`, kind: "office", label: play.label, name: play.name, owner: item, target: { x: item.x, z: item.z }, run: () => (item.kind === "bigscreen" && item.play === "jumper" ? this.g.games.showBill() : play.game === "coffee" || play.game === "matcha" ? this.g.trips.brewMenu() : this.g.games.playArcade(play.game)) });
        if (far < PLAY_REACH && play.game === "swim") list.push({ id: `play-olympic-${item.id}`, kind: "office", label: "Cien metros en piscina", name: "Cien metros", owner: item, target: { x: item.x, z: item.z }, run: () => this.g.games.playArcade("olympic") });
      }
    }
    if (this.g.office && (this.g.cleared || this.g.place !== "camp") && this.g.fires.length === 0 && this.g.climbY === 0) {
      for (const { spot, label } of this.g.office.near(player.x, player.z)) {
        if (spot.kind === "terrarium" && this.g.scenarioId) list.push({ id: "terrarium-games", kind: "office", label: "Jugar en el terrario", name: "Jugar", owner: spot.item, target: { x: spot.x, z: spot.z }, run: () => { this.g.controls.resetInput(); this.g.actionCooldown = 0.4; this.g.callbacks.onTerrarium?.(); } });
        if (playOf(spot.item)) continue;
        list.push({ id: `office-${spot.item.id}`, kind: "office", label, name: label, owner: spot.item, target: { x: spot.x, z: spot.z }, office: spot, run: () => {
          if (spot.item.kind === "aicore") { this.g.tower.talkToNimbo(); return; }
          this.g.office!.start(spot);
          this.g.actionCooldown = 0.4;
          this.g.stillTime = 0;
        } });
        // Ratos largos: el computador trae juegos y en la cocina se hace café de verdad.
        const game: ArcadeId | null = spot.kind === "mail" ? "retro" : spot.item.kind === "counter" || spot.item.kind === "stove" || spot.kind === "coffee" ? "coffee" : null;
        if (game) list.push({ id: `play-${game}-${spot.item.id}`, kind: "office", label: game === "retro" ? "Jugar en el computador" : "Preparar algo rico", name: game === "retro" ? "Jugar" : "Café perfecto", owner: spot.item, target: { x: spot.x, z: spot.z }, run: () => (game === "coffee" ? this.g.trips.brewMenu() : this.g.games.playArcade(game)) });
      }
    }
    return list;
  }

  /** Botón de cambio: pasa a la siguiente cosa que se puede hacer aquí. */
  swapPrompt() {
    const { promptOptions } = this.g;
    if (promptOptions.length < 2 || this.g.paused || this.g.talk.inDialogue) return;
    const at = Math.max(0, promptOptions.findIndex((o) => o.id === this.g.promptChoice));
    this.g.promptChoice = promptOptions[(at + 1) % promptOptions.length].id;
    audio.sfx("click", 0.6);
    this.showPrompt();
    this.g.report.emitHud();
  }

  /** Pasa a la interfaz la opción elegida (o la primera). */
  showPrompt(): PromptOption | null {
    const option = this.g.promptOptions.find((o) => o.id === this.g.promptChoice) ?? null;
    if (!option) this.g.promptChoice = null;
    const current = option ?? this.g.promptOptions[0] ?? null;
    this.g.promptKind = current?.kind ?? null;
    this.g.promptLabel = current?.label ?? null;
    this.g.promptTarget = current ? { x: current.target.x, z: current.target.z } : null;
    this.g.promptDebris = current?.debris ?? null;
    this.g.treats.promptCheese = current?.cheese ?? null;
    this.g.promptSpot = current?.camp ?? null;
    this.g.promptOffice = current?.office ?? null;
    return current;
  }

  /** Objeto con varias acciones: el diálogo pregunta cuál. */
  asking: readonly PromptOption[] | null = null;
  private askWhat({ name, actions }: PromptOption) {
    this.g.talk.openScenarioDialogue(null, name, ASK.question, actionAnswers(actions!));
    this.g.talk.scenarioDialogue!.role = ASK.role;
    this.asking = actions!;
    this.g.report.emitHud();
  }

  get promptAlt(): string | null {
    const { promptOptions } = this.g;
    if (promptOptions.length < 2) return null;
    const at = Math.max(0, promptOptions.findIndex((o) => o.id === this.g.promptChoice));
    return promptOptions[(at + 1) % promptOptions.length].name;
  }

  updateInteractables(dt: number) {
    if (this.g.seats.winding) { this.g.interactQueued = false; this.g.seats.updateWinding(dt); return; }
    if (this.g.phase === "floorclear" || this.g.training.playerFallPhase !== "none") {
      this.g.promptOptions = [];
      this.showPrompt();
      this.g.treats.eatingCheese = null;
      this.g.interactQueued = false;
      return;
    }
    // Igual que en los diálogos: lo que la historia aún no abre no se ofrece.
    const choices = this.promptChoices().filter((o) => o.kind === "talk" || o.kind === "rescue" || optionOpen(o.id));
    this.g.promptOptions = gatherThings(this.g.cares.shut ? choices.filter((o) => o.kind === "talk" || o.kind === "exit" || /^(care-|bus|flora-|fauna)/.test(o.id)) : choices);
    // La manta recién puesta manda sobre quien pase por al lado: se armó para sentarse.
    const { mat } = this.g.picnicKit, at = mat ? this.g.promptOptions.findIndex((o) => o.target.x === mat.x && o.target.z === mat.z) : -1;
    if (at > 0) this.g.promptOptions.unshift(...this.g.promptOptions.splice(at, 1));
    const current = this.showPrompt();
    this.updateHold(dt, current);
    const { cheese, debris, kind } = current ?? { cheese: undefined, debris: undefined, kind: null };
    if (current?.actions && this.g.interactQueued && this.g.actionCooldown === 0) {
      this.g.interactQueued = false;
      this.askWhat(current);
      return;
    }
    if (current?.run && current.id !== "extinguisher" && this.g.interactQueued && (this.g.actionCooldown === 0 || kind === "stairs")) {
      this.g.interactQueued = false;
      this.g.promptChoice = null;
      this.g.hints.nudge?.did(kind === "talk" ? "talk" : current.id);
      if (kind === "camp" || kind === "office") {
        this.g.promptOptions = [];
        this.showPrompt();
      }
      // Subir escaleras, hablar y los muebles tienen su propia escena; lo demás, su gesto y luego el efecto.
      if (kind === "stairs" || kind === "talk" || kind === "camp" || current.office || current.id === "rise" || current.id.startsWith("home-ghost")) {
        if (kind === "talk") this.g.seats.makeGesture("wave");
        // Puede haberse montado otro nivel: no seguir con datos viejos.
        current.run();
        this.g.report.emitHud();
      } else { this.g.actionCooldown = 0.5; this.g.seats.actThen(current.label ?? current.name, current.target, current.run, current.verb); }
      return;
    }

    this.g.treats.eatingCheese = null;
    // Queso: se come con un solo toque (no hay que mantener pulsado).
    if (kind === "cheese" && cheese && this.g.interactQueued) {
      this.g.treats.eatCheese(cheese);
    }
    if (kind === "debris" && debris && (this.g.interactHeld || this.g.pad.a)) {
      debris.progress = Math.min(1, debris.progress + dt / DEBRIS_CLEAR_TIME);
      debris.thud -= dt;
      if (debris.thud <= 0) {
        debris.thud = 0.28;
        audio.sfx("thud");
        for (let i = 0; i < 3; i++) {
          this.g.puffs.spawn(debris.x + rand(-0.4, 0.4), rand(0.1, 0.4), debris.z + rand(-0.4, 0.4), rand(-0.4, 0.4), rand(0.5, 1.1), rand(-0.4, 0.4), 0.6, 0xcbb89e, 0.25, 0.7, 0.6);
        }
      }
      if (debris.progress >= 1) this.g.rubble.clear(debris);
    }
    this.g.interactQueued = false;
  }

  private enterStairs() {
    // Un escenario de Supervivencia nunca sube pisos del Edificio.
    if (this.g.scenarioId) return;
    if (this.g.trips.visit) { this.g.trips.askFloor(); return; }
    const s = this.g.level.stairs;
    if (this.g.tutorial) {
      this.g.controls.resetInput();
      this.g.spraying = false;
      audio.sfx("clear");
      this.g.burstConfetti(s.x, 1.2, s.z, 60);
      this.g.callbacks.onTutorialDone();
      return;
    }
    const bonus = Math.max(40, 260 - Math.floor(this.g.elapsed) * 3) + this.g.floor * 130;
    this.g.score += bonus;
    this.g.shake = 0.35;
    this.g.burstConfetti(s.x, 1.4, s.z, 50);
    this.g.phase = "floorclear";
    this.g.controls.resetInput();
    this.g.spraying = false;
    audio.sfx("clear");
    this.g.floorClearInfo = {
      floor: this.g.floor,
      nextFloor: this.g.floor + 1,
      score: this.g.score,
      bonus,
      time: this.g.elapsed,
      extinguished: this.g.extinguished,
    };
    this.g.saves.checkpoint();
    this.g.course.note({ kind: "tower", id: "floor" });
    this.g.callbacks.onFloorClear(this.g.floorClearInfo);
    this.g.report.emitHud();
  }
}
