import type { ArcadeId } from "../arcade";
import type { Beat } from "../dialogue/story";
import type { FurnitureDef } from "../world/levelTypes";
import type { RiserKind } from "../rules/visit";
import type { ScenarioDef, ScenarioId } from "../world/scenarios";
import type { BusLine, WayTo } from "../sites/wayfinding";
import { ANCIENT_RING, TRAIL_RING, generateAncientLevel } from "../world/wildPlaces";
import { ARRIVAL, BRIEFING, CAPTAIN, DEBRIEF, ORDERS, STATION, reach } from "../dialogue/story";
import { BUS_LINES, lineTo, wayGoals, wayName } from "../sites/wayfinding";
import { CABIN_DOOR, generateCabinLevel } from "../world/cabinLevel";
import { DRILLS, DRILL_MEDALS, DRILL_POINTS, Drill, DrillBook, drillMedal } from "../rules/drill";
import { ERA_INTRO, TOP_FLOOR, eraOf } from "../tower/tower";
import { ESTATES } from "../rules/estate";
import { Flight } from "../render/flight";
import { PAD_TYPES } from "../sites/downtownFurniture";
import { RISER_NAMES, Visit, answersOf, faultOf, visitSeed } from "../rules/visit";
import { ROOF } from "../arcade/vista";
import { TENT_DOOR, generateTentLevel, tentName, tentTheme } from "../world/tentLevel";
import { audio } from "../audio/audio";
import { gateFront } from "../sites/metroGate";
import { generateLevel } from "../world/level";
import { generateLodgeLevel, lodgeName } from "../world/lodgeLevel";
import { generateScenarioLevel } from "../world/scenarioLevel";
import { getScenario } from "../world/scenarios";
import { isOpen, unveiled } from "../rules/journey";
import { has } from "../rules/unlocks";
import { quests } from "../rules/quests";
import { isEntry } from "../rules/home";
import { isHome } from "../sites/homes";
import { isUpper } from "../sites/upstairs";
import { siteOf } from "../sites";
import { zoneSeen } from "../save/storage";
import { ELEGANT, EXTINGUISHER_SFX_MAP, clamp } from "./constants";
import type { GameNpc, GameOverInfo, Place } from "./types";
import { System } from "./system";

/** Ir de un sitio a otro: Metro, bus, edificios, visitas y simulacros. */
export class Trips extends System {
  /** Baja del tren: si es otro mapa, se cambia tras el telón; si es el mismo, se sube a la calle. */
  /** Cada paradero lleva a las zonas de su línea; en el Centro se cambia de una a otra. */
  takeBus(line: BusLine) {
    if (this.g.scenarioWaveActive || this.g.scenarioTimedOut || this.g.fires.length > 0) { this.g.callbacks.onToast("Ahora no: primero hay que terminar con los focos.", "fire"); return; }
    if (!has("bus")) { this.g.callbacks.onToast("Fuera de servicio: los buses están en el taller. Huelen a sopa.", "info"); return; }
    const about: Partial<Record<ScenarioId, string>> = { playa: this.g.cares.spill.phase() === "spill" ? "La Playa (cerrada por derrame)" : "La Playa, al mar", represa: "La Represa, al cerro", basural: "El Basural, río abajo", reserva: "La Reserva, hasta el final", laboratorio: "El Laboratorio, al prado" };
    const say = line === "roja" ? "Línea Roja, la de la ciudad: Centro, Gasolinera, Centro de datos, Laboratorio y Fundidora." : "Línea Azul, la de la naturaleza: Playa, Represa, Reserva y Basural.";
    this.g.talk.openScenarioDialogue(null, "Parada de bus", `${say} ${this.g.scenarioId === "centro" ? "La otra línea para aquí cerca." : "Para cambiar de línea, bájate en el Centro."}`, [
      ...BUS_LINES[line].stops.filter((id) => id !== this.g.scenarioId && unveiled(id)).map((id) => ({ id: `bus:${id}`, label: `${about[id] ?? getScenario(id)!.name}${isOpen(id) ? "" : " · aún sin abrir"}` })),
      { id: "close", label: "Ahora no" },
    ]);
    this.g.talk.scenarioDialogue!.role = BUS_LINES[line].name;
  }
  metroOut(station: string) {
    const def = this.g.scenarioId ? getScenario(this.g.scenarioId) : undefined;
    if (!def) return;
    if (station === def.id) { this.g.games.closeArcade(); return; }
    if (!this.g.triumph.allow(station)) return;
    this.g.veil.cover(getScenario(station as ScenarioId)?.name ?? null, () => {
      this.g.saves.saveScenarioProgress();
      this.g.arcade?.dispose();
      this.g.arcade = null;
      this.g.play.syncMotion();
      this.g.callbacks.onTravel?.(station, this.visitInfo(def));
    });
  }
  /** Visita de mantenimiento en marcha: pisos en calma, sin turno ni récords. */
  visit: Visit | null = null;
  startVisit() {
    audio.init();
    this.g.controls.resetInput();
    this.g.score = 0; this.g.panic = 0; this.g.streak = 1; this.g.extinguished = 0; this.g.lastExtinguish = -100;
    this.g.holster.setExtinguisher("ABC");
    this.g.phase = "playing";
    this.g.paused = false;
    this.visit = Visit.load();
    this.g.world.buildLevel(1, false, generateLevel(1, visitSeed(1)));
  }
  private visitFloor(floor: number) {
    this.g.veil.cover(`Piso ${floor}`, () => {
      this.g.controls.resetInput();
      this.g.world.buildLevel(floor, false, generateLevel(floor, visitSeed(floor)));
      const intro = ERA_INTRO[floor];
      if (intro) this.g.callbacks.onToast(intro, "info");
    });
  }
  /** En la escalera de la visita: un piso más, el ascensor o la calle. */
  askFloor(text?: string) {
    const top = this.g.floor >= TOP_FLOOR;
    this.g.talk.openScenarioDialogue(null, "Escalera", text ?? (this.visit!.left(this.g.floor).length ? "Aquí queda algo por revisar, pero puedes volver cuando quieras. ¿Adónde vamos?" : "Piso al día. ¿Adónde vamos? Hoy el ascensor se puede usar: en una emergencia, nunca."), [
      { id: "visit:up", label: top ? "Subir a la azotea" : `Subir al piso ${this.g.floor + 1}` },
      { id: "visit:lift", label: "Tomar el ascensor" },
      { id: "visit:out", label: "Salir a la plaza" },
      { id: "close", label: "Quedarme en este piso" },
    ]);
    this.g.talk.scenarioDialogue!.role = `Piso ${this.g.floor}`;
  }
  checkRiser(kind: RiserKind) {
    this.g.talk.openScenarioDialogue(null, RISER_NAMES[kind], `${faultOf(this.g.floor, kind).see} ¿Qué haces?`, [...answersOf(this.g.floor, kind).map(({ id, label }) => ({ id: `visit:${kind}:${id}`, label })), { id: "close", label: "Mirarlo luego" }]);
    this.g.talk.scenarioDialogue!.role = "Revisión";
  }
  /** Boca que falta por revisar, la más cercana. */
  riserAhead() {
    const { player } = this.g;
    return [...(this.visit?.left(this.g.floor) ?? [])].sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0] ?? null;
  }

  /** Desafío de la Compañía 19 en marcha. */
  drill: Drill | null = null;
  private readonly drills = DrillBook.load();
  askDrill(text = "Cinco desafíos, fuego de verdad. Los seis extintores están a tu alrededor. ¿Cuál enciendo?") {
    this.g.talk.openScenarioDialogue(null, "Pizarra de desafíos", text, [...DRILLS.map((d) => { const medal = this.drills.of(d.id); return { id: `drill:${d.id}`, label: `${d.name} · ${d.fires.length} focos, ${d.time} s${medal ? ` · ${DRILL_MEDALS[medal]}` : ""}` }; }), { id: "close", label: "Ahora no" }]);
    this.g.talk.scenarioDialogue!.role = "Compañía 19";
  }
  updateDrill(dt: number) {
    const { drill } = this;
    if (!drill || this.g.talk.scenarioDialogue) return;
    const board = this.g.level.furniture.find((f) => f.kind === "drillboard");
    if (!board || Math.hypot(board.x - this.g.player.x, board.z - this.g.player.z) > 15) { this.endDrill("Desafío cancelado: te alejaste de la sala."); return; }
    const step = drill.tick(dt, this.g.fires.map((f) => f.fireType));
    if (step === "lost") { this.endDrill("¡Tiempo! La Capitana apagó el resto. Otra vez sale."); return; }
    if (step === "won") {
      const { def, left } = drill;
      const medal = drillMedal(left, def.time);
      const better = this.drills.keep(def.id, medal);
      const points = better ? DRILL_POINTS[medal] : 10;
      this.g.scenarioPoints += points; this.g.score += points;
      this.g.saves.saveScenarioProgress();
      this.g.cheer = 1;
      audio.sfx("clear");
      this.g.burstConfetti(this.g.player.x, 1.2, this.g.player.z, 14 * medal);
      this.g.marks.emitPopup(`+${points}`, this.g.player.x, 1.8, this.g.player.z, `${DRILL_MEDALS[medal]} · sobraron ${Math.round(left)} s`, "score");
      this.endDrill(this.drills.full && better ? "¡Oro en los cinco! La Compañía 19 te nombra voluntario honorario." : `¡${def.name} superado! ${DRILL_MEDALS[medal]}.`, "good");
      return;
    }
    if (!step) return;
    const pad = this.g.level.furniture.find((f) => f.kind === "drillpad" && PAD_TYPES[f.variant] === step);
    if (pad) this.g.firefight.addFire({ x: pad.x, y: 0.62, z: pad.z, room: 0, roomName: "Sala de entrenamiento", objectName: "bandeja de práctica", furnitureId: pad.id, fireType: step }, -0.2);
  }
  private endDrill(text: string, kind: "good" | "info" = "info") {
    this.drill = null;
    this.g.fires = [];
    this.g.callbacks.onToast(text, kind);
    this.g.report.emitHud();
  }

  /** Lugares elegantes: piedra y madera con su veta. En los edificios normales, paredes y muebles van lisos. */
  get elegant() {
    if (this.g.scenarioId) return this.g.place === "site" && ELEGANT.has(this.g.level.wing ?? "");
    return !this.g.tutorial && this.g.place === "camp" && eraOf(this.g.level.floor) === "executive";
  }
  /** Una barra, cuatro rituales: se elige qué preparar. */
  brewMenu() {
    this.g.talk.openScenarioDialogue(null, "La barra", "Agua, fuego bajo y ganas de cuidar a alguien. ¿Qué preparamos?", [
      { id: "brew:coffee", label: "Café de filtro" }, { id: "brew:matcha", label: "Matcha" }, { id: "brew:cocoa", label: "Chocolate de olla" }, { id: "brew:herbal", label: "Infusión del huerto" }, { id: "close", label: "Ahora no" },
    ]);
  }
  chooseTower(id: string) {
    const [what, arg, answer] = id.split(":");
    this.g.talk.closeScenarioDialogue();
    if (what === "story") { this.chooseStory(arg); return; }
    if (what === "go") { this.guideTo(arg as WayTo); return; }
    if (what === "drill") {
      const def = DRILLS.find((d) => d.id === arg);
      if (!def || this.g.scenarioWaveActive || this.g.fires.length) return;
      this.drill = new Drill(def);
      this.g.callbacks.onToast(`${def.name}: ${def.tip}`, "fire");
      return;
    }
    if (what === "brew") { this.g.games.playArcade(arg as ArcadeId); return; }
    if (what === "bus") {
      const def = this.g.scenarioId ? getScenario(this.g.scenarioId) : undefined;
      // Solo se sube quien puede bajarse al otro lado.
      if (def && this.g.triumph.allow(arg)) { const line = lineTo(def.id, arg as ScenarioId) ?? "roja"; this.g.bus.leave(line, () => { this.g.bus.coming = line; this.metroOut(arg); }); }
      return;
    }
    if (what === "tower") {
      const def = this.g.scenarioId ? getScenario(this.g.scenarioId) : undefined;
      if (def) this.g.veil.cover("Edificio X", () => { this.g.saves.saveScenarioProgress(); this.g.callbacks.onTravel?.(arg === "visit" ? "visita" : "edificio", this.visitInfo(def)); });
      return;
    }
    const { visit } = this;
    if (!visit) return;
    if (arg === "wet" || arg === "dry") {
      const { why } = faultOf(this.g.floor, arg);
      if (answer !== "right") { audio.sfx("thud"); this.g.talk.openScenarioDialogue(null, RISER_NAMES[arg], `Mmm, eso no. ${why}`, [{ id: `visit:retry:${arg}`, label: "Mirar otra vez" }, { id: "close", label: "Luego vuelvo" }]); return; }
      visit.mark(this.g.floor, arg);
      this.g.shops.jot({ kind: "riser" });
      this.g.cheer = 1;
      audio.sfx("rescue");
      this.g.marks.emitPopup("¡Revisada!", this.g.player.x, 1.8, this.g.player.z, RISER_NAMES[arg], "score");
      this.g.callbacks.onToast(why, "good");
      if (visit.ready(this.g.floor)) {
        this.g.burstConfetti(this.g.player.x, 1.2, this.g.player.z, visit.count === TOP_FLOOR ? 60 : 18);
        if (visit.count === TOP_FLOOR) this.g.callbacks.onToast("¡Los treinta pisos, al día! Sube a la azotea: hoy la ciudad se ve más tranquila.", "good");
      }
    } else if (arg === "retry") this.checkRiser(answer as RiserKind);
    else if (arg === "up") { if (this.g.floor >= TOP_FLOOR) this.g.games.playArcade("vista", ROOF + 2, true); else this.visitFloor(this.g.floor + 1); }
    else if (arg === "out") this.g.veil.cover("Plaza de la Fuente", () => this.g.callbacks.onTravel?.("plaza"));
    else if (arg === "stairs") this.askFloor();
    else if (arg === "lift") {
      this.g.talk.openScenarioDialogue(null, "Ascensor", "¿A qué altura?", [...[0, 1, 2, 3, 4, 5].map((i) => ({ id: `visit:range:${i}`, label: `Pisos ${i * 5 + 1} a ${i * 5 + 5}` })), { id: "visit:roof", label: "Azotea" }, { id: "visit:stairs", label: "Volver" }]);
      this.g.talk.scenarioDialogue!.role = `Piso ${this.g.floor}`;
    } else if (arg === "range") {
      const from = Number(answer) * 5 + 1;
      this.g.talk.openScenarioDialogue(null, "Ascensor", "¿Qué piso?", [...[0, 1, 2, 3, 4].map((i) => from + i).filter((n) => n !== this.g.floor).map((n) => ({ id: `visit:go:${n}`, label: `Piso ${n}${visit.ready(n) ? " · al día" : ""}` })), { id: "visit:lift", label: "Volver" }]);
      this.g.talk.scenarioDialogue!.role = `Piso ${this.g.floor}`;
    } else if (arg === "roof") this.g.games.playArcade("vista", ROOF + 2, true);
    else if (arg === "go") this.visitFloor(clamp(Number(answer), 1, TOP_FLOOR));
  }
  /** Se sale del Edificio X a su plaza. */
  arriveAtTower() {
    this.g.flight = null;
    Object.assign(this.g.player, { x: 0, z: -10.2, facing: 0, vx: 0, vz: 0 });
    this.g.camera3d.updateCamera(0, true);
    if (this.g.scenarioId && !zoneSeen(this.g.scenarioId)) this.g.welcome.start();
    this.g.report.emitHud();
  }

  // --------------------------------------------------------------- historia
  /** Primera mañana: la Estación 19 por fuera y, dentro, la sala de conferencias. */
  startBriefing() {
    if (this.g.scenarioId !== "centro") return;
    this.g.flight = null;
    const enter = () => this.g.veil.cover("Compañía 19", () => { if (!this.g.disposed) this.openBriefing(); }, "iris");
    if (!this.g.arrivals.outside(STATION, enter, true)) this.openBriefing();
  }
  private openBriefing() {
    this.changePlace("site", null, STATION);
    const seat = this.g.level.furniture.find((f) => f.kind === "cineseats");
    if (seat) this.g.seats.siteLounge("sit", seat);
    if (this.g.seats.lounge) this.g.seats.lounge.held = true;
    const captain = this.g.npcs.find((n) => n.name === CAPTAIN), spot = seat && this.g.nav?.nearestFree(seat.x - 0.4, seat.z - 1.5);
    if (captain && spot) Object.assign(captain, { x: spot.x, z: spot.z, vx: 0, vz: 0 });
    const begin = () => {
      this.g.flight = null;
      reach("edificio");
      this.tellStory(BRIEFING, captain ?? null);
      this.g.camera3d.updateCamera(0, true);
    };
    if (seat) this.g.arrivals.hall(seat, begin); else begin();
  }
  /** De vuelta en la plaza tras el Edificio X: la capitana espera junto a la puerta. */
  startDebrief() {
    if (this.g.scenarioId !== "centro") return;
    this.g.flight = null;
    Object.assign(this.g.player, { x: 0, z: -9.6, facing: 0, vx: 0, vz: 0 });
    const spot = this.g.nav?.nearestFree(1.7, -8.3) ?? { x: 1.7, z: -8.3 }, who = siteOf("centro", STATION)?.folk.find((f) => f.name === CAPTAIN);
    const captain = who ? this.g.people.makeNpc({ id: "capitana-plaza", roomId: 0, ...spot }, undefined, { role: "paseante", name: who.name, homeX: spot.x, homeZ: spot.z, homeRadius: 0.6 }, who.look) : null;
    if (captain && who) { Object.assign(captain, { job: who.job, lines: who.lines }); this.g.npcs.push(captain); }
    reach("barrio");
    this.tellStory(DEBRIEF, captain);
    this.g.camera3d.updateCamera(0, true);
  }
  /** Primera vez en el Forestal con el encargo hecho. */
  startTraining() {
    if (this.g.scenarioId !== "forest") return;
    this.g.flight = null;
    this.tellStory(ARRIVAL, null);
  }
  private tellStory(beat: Beat, npc: GameNpc | null) {
    this.g.talk.openScenarioDialogue(npc, CAPTAIN, beat.text, beat.options.map((o) => ({ ...o })));
    this.g.talk.talkSpot = null;
    if (!npc) this.g.talk.scenarioDialogue!.role = "Por la radio";
    this.g.report.emitHud();
  }
  private chooseStory(what: string) {
    if (this.g.stage.choose(what)) return;
    const def = this.g.scenarioId ? getScenario(this.g.scenarioId) : undefined;
    // Al elegir, la conversación ya se cerró: se busca a la capitana por su nombre.
    const captain = this.g.npcs.find((n) => n.name === CAPTAIN) ?? null;
    if (what === "again") { this.tellStory(BRIEFING, captain); return; }
    if (what === "orders") {
      reach("forestal");
      this.g.course.note({ kind: "orders" });
      this.tellStory(ORDERS, captain);
      return;
    }
    this.g.talk.closeScenarioDialogue();
    if (this.g.seats.lounge?.held) this.g.seats.endLounge();
    if (!def) return;
    if (what === "tower") this.g.veil.cover("Edificio X", () => { this.g.saves.saveScenarioProgress(); this.g.callbacks.onTravel?.("edificio", this.visitInfo(def)); });
    else if (what === "forest") this.metroOut("forest");
    else if (what === "look") this.g.callbacks.onToast("Cuando quieras: sal a la plaza y entra al Edificio X.", "info");
    else if (what === "stay") { this.guideTo("metro"); this.g.callbacks.onToast("El Metro te lleva al Forestal. Sigue la flecha.", "info"); }
    else if (what === "train") {
      reach("libre");
      const coach = quests.current ? null : this.g.npcs.find((n) => n.role === "instructor");
      if (coach) this.g.way.set({ name: `Práctica con ${coach.name}`, x: coach.x, z: coach.z });
    }
  }
  /** Flecha hasta el Metro o la parada; si se camina tocando, además lleva. */
  private guideTo(to: WayTo) {
    const goal = this.g.scenarioId && wayGoals(this.g.scenarioId).find((g) => g.to === to);
    if (!goal) return;
    this.g.way.set({ name: wayName(to), x: goal.x, z: goal.z });
    if (this.g.touch.tapMode) this.g.touch.tap.go(this.g.player, goal);
  }

  /** La puerta de la plaza: con la alarma sonando o con la carpeta de mantenimiento. */
  enterTower() {
    this.g.talk.openScenarioDialogue(null, "Edificio X", "Treinta pisos, dos maneras de entrar. ¿Qué toca hoy?", [
      { id: "tower:alarm", label: "Emergencia: hay fuego dentro" },
      { id: "tower:visit", label: "Visita de mantenimiento: revisar las redes" },
      { id: "close", label: "Ahora no" },
    ]);
    this.g.talk.scenarioDialogue!.role = "Portería";
  }
  /** Se llega en Metro: sin vuelo de presentación y en la boca de la estación. */
  arriveByMetro() {
    if (!this.g.scenarioId) return;
    this.g.flight = null;
    if (this.g.bus.coming) { this.g.bus.arrive(); this.g.camera3d.updateCamera(0, true); return; }
    Object.assign(this.g.player, gateFront(this.g.scenarioId) ?? this.g.level.playerStart, { facing: 0, vx: 0, vz: 0 });
    // Al salir a la calle, algo absurdo suele estar pasando.
    this.g.shows.gagWait = 3;
    this.g.camera3d.updateCamera(0, true);
    if (!zoneSeen(this.g.scenarioId)) this.g.welcome.start();
    this.g.report.emitHud();
  }

  /** Sale del modo Forestal por la carpa EXIT. */
  exitScenario() {
    if (this.g.gameOverSent) return;
    const def = this.g.scenarioId ? getScenario(this.g.scenarioId) : undefined;
    if (!def) return;
    this.g.gameOverSent = true;
    this.g.controls.resetInput();
    this.g.spraying = false;
    audio.spray(false);
    this.g.phase = "gameover";
    audio.sfx("clear", 0.5);
    this.g.saves.saveScenarioProgress();
    this.g.callbacks.onScenarioExit(this.visitInfo(def));
    this.g.report.emitHud();
  }
  visitInfo(def: ScenarioDef): GameOverInfo {
    return {
      score: this.g.score,
      floor: 0,
      extinguished: this.g.extinguished,
      cause: `Saliste de ${def.name}. ¡Hasta la próxima!`,
      scenario: {
        id: def.id,
        name: def.name,
        time: this.g.elapsed,
        calmed: this.g.scenarioCalmed,
        intensity: this.g.scenarioIntensity,
        waves: this.g.scenarioWave,
        points: this.g.scenarioPoints,
        upgrade: this.g.upgrades.skills.craft("control"),
      },
    };
  }

  /** Cambia entre el campamento y la casona sin perder puntos, mejoras ni compañía. */
  changePlace(place: Place, tent: FurnitureDef | null = null, wing: string | null = null) {
    const id = this.g.scenarioId;
    if (!id) return;
    const keep = {
      points: this.g.scenarioPoints, wave: this.g.scenarioWave, calmed: this.g.scenarioCalmed,
      elapsed: this.g.elapsed, type: this.g.extinguisherType,
    };
    const from = this.g.place;
    const oldWing = this.g.level.wing ?? null;
    this.g.controls.resetInput();
    if (place !== "camp" && place !== "tent") this.g.chats.leaveErrand();
    // De dónde se sale: la puerta de la casona o la de la carpa.
    const left = this.g.tent;
    const inside = tent && tent.kind !== "lodge" ? tentTheme(tent, this.g.level) : null;
    this.g.world.buildLevel(0, false, tent?.kind === "lodge" ? { ...generateLodgeLevel(tent.variant), scenario: id } : inside ? generateTentLevel(inside) : place === "cabin" ? generateCabinLevel() : place === "ancient" ? generateAncientLevel() : generateScenarioLevel(id, wing), false, id, place);
    this.g.tent = tent;
    if (tent && from !== "tent") { this.g.tentFrom = from; this.g.tentWing = oldWing; }
    this.g.scenarioPoints = keep.points;
    this.g.scenarioWave = keep.wave;
    this.g.scenarioCalmed = keep.calmed;
    this.g.elapsed = keep.elapsed;
    this.g.extinguisherType = keep.type;
    this.g.rig.setExtinguisher(keep.type);
    audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[keep.type]);
    // Bajo techo quien acompaña espera en la puerta; al aire libre viene contigo.
    const step = (x: number, z: number, facing: number) => {
      this.g.player.x = x;
      this.g.player.z = z;
      this.g.player.facing = facing;
      this.g.viewCam.reset(facing);
      const { pal } = this.g;
      const near = pal && this.g.nav?.nearestFree(x + 1.2, z + 0.5 * Math.cos(facing));
      if (near) { pal.npc.x = near.x; pal.npc.z = near.z; pal.npc.facing = facing; }
    };
    if (place === "site") {
      // De una sala se sale justo delante de su puerta; al entrar, el umbral queda a la espalda.
      const indoors = isHome(oldWing) || isUpper(oldWing) || !!wing && !!oldWing && this.g.level.doors?.some((d) => d.to === oldWing);
      const own = left && ESTATES.find((e) => `estate-${e.id}` === left.id);
      const door = this.g.level.doors?.find((d) => d.to === (own ? `home:${own.id}` : wing && !indoors ? null : oldWing));
      if (door) step(door.x, door.z + (own || indoors && wing ? 0.5 : wing ? -1.3 : 1.1), wing && !own && !indoors ? Math.PI : 0);
    } else if (place === "camp" && from === "ancient") step(TRAIL_RING.x, TRAIL_RING.z - 1.7, Math.PI);
    else if (place === "ancient") {
      step(this.g.level.playerStart.x, this.g.level.playerStart.z, 0);
      if (!this.g.ancientSeen) this.g.flight = new Flight("ancient");
      this.g.ancientSeen = true;
    } else if (place === "camp") {
      const door = left ? { x: left.x + Math.sin(left.rot) * (left.d / 2 - 0.2), z: left.z + Math.cos(left.rot) * (left.d / 2 - 0.2) } : this.cabinDoor()!;
      this.g.player.x = door.x + (left ? Math.sin(left.rot) * 1.2 : 0);
      this.g.player.z = door.z + (left ? Math.cos(left.rot) * 1.2 : 1.2);
      this.g.player.facing = left?.rot ?? 0;
      if (this.g.pal) {
        this.g.pal.npc.x = door.x + 1.3;
        this.g.pal.npc.z = door.z + 1.5;
      }
    } else this.g.player.facing = Math.PI;
    this.g.actionCooldown = 0.6;
    // El aro se cruza con un destello; lo demás, con un parpadeo.
    const ring = place === "ancient" || from === "ancient";
    if (ring) audio.office("bowl", 0.8);
    else audio.sfx("thud");
    this.g.runFade(ring);
    this.g.camera3d.updateCamera(0, true);
    if (place === "site" && wing && !isHome(wing)) { if (!isUpper(wing)) this.g.shops.jot({ kind: "venue", id: wing }); this.g.missions.enlist("venue", wing); }
    this.g.report.emitHud();
  }

  /** Entrar o salir de un sitio: el telón tapa el montaje. El aro conserva su destello. */
  travel(place: Place, tent: FurnitureDef | null = null, sleep = false, wing: string | null = null) {
    if (this.g.veil.busy) return;
    if (place === "ancient" || this.g.place === "ancient") { this.changePlace(place, tent); return; }
    if (place === "site" && wing && this.g.arrivals.outside(wing, () => this.travel(place, tent, sleep, wing))) return;
    const title = place === "site" ? wing ? siteOf(this.g.scenarioId, wing)?.name ?? "" : getScenario(this.g.scenarioId!)?.name ?? "" : tent?.kind === "lodge" ? lodgeName(tent.variant) : tent ? tentName(tent, this.g.level) : place === "cabin" ? "Casona" : "Campamento";
    this.g.controls.resetInput();
    this.g.veil.cover(title, () => { if (this.g.disposed || !this.g.scenarioId) return; this.changePlace(place, tent, wing); if (sleep) this.g.office?.turnIn(); }, "iris");
  }

  cabinDoor(): { x: number; z: number } | null {
    if (this.g.place === "ancient") return null;
    if (this.g.place === "tent" && this.g.level.lodge !== undefined && !isEntry(this.g.level.lodge)) return null;
    if (this.g.place === "tent") return this.g.level.lodge === undefined ? TENT_DOOR : { x: 0, z: this.g.level.depth / 2 - 0.2 };
    if (this.g.place === "cabin") return CABIN_DOOR;
    const cabin = this.g.level.furniture.find((f) => f.kind === "cabin");
    return cabin ? { x: cabin.x, z: cabin.z + cabin.d / 2 + 0.05 } : null;
  }

  /** El aro de piedra, entre la Pradera y el bosque antiguo. */
  passages(): Array<{ x: number; z: number; label: string; to: Place; wing?: string | null }> {
    if (this.g.place === "site") return (this.g.level.doors ?? []).map(({ x, z, label, to }) => ({ x, z, label, to: "site" as const, wing: to }));
    if (this.g.place === "camp") return this.g.level.meadow && has("halo") ? [{ x: TRAIL_RING.x, z: TRAIL_RING.z - 0.3, label: "Atravesar el aro", to: "ancient" }] : [];
    return this.g.place === "ancient" ? [{ x: ANCIENT_RING.x, z: ANCIENT_RING.z + 0.3, label: "Volver a la Pradera", to: "camp" }] : [];
  }
}
