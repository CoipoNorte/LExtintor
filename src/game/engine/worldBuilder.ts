import * as THREE from "three";
import type { FaunaSpot } from "../actors/faunaLife";
import type { LevelDef } from "../world/levelTypes";
import type { Rect } from "../world/geometry";
import type { ScenarioId } from "../world/scenarios";
import { ANT_HILLS } from "../rules/fieldwork";
import { AncientSky } from "../render/ancientSky";
import { BEYOND, hedgeRuns, longerGround } from "../sites/beyond";
import { Balls } from "../actors/balls";
import { Bloom } from "../world/bloom";
import { CABIN_NOOK, TOWER_PLATFORM_Y, buildFurniture } from "../furniture/furniture";
import { CREW_LOOKS, FOX_LOOKS } from "../actors/rabbitCast";
import { CareBook } from "../sites/care";
import { Ceiling, cameraTop } from "../world/ceiling";
import { Coast, shoreAt } from "../world/coast";
import { ERA_GLOOM, eraOf } from "../tower/tower";
import { FaunaLife, faunaGround, faunaPlaces, placeFauna } from "../actors/faunaLife";
import { ForestParty, partyPosts, partySpot } from "../render/forestParty";
import { GIANT_KINDS, Giants, buildWildGround } from "../furniture/wildFurniture";
import { Holograms } from "../render/holograms";
import { HomeHouse } from "../furniture/homeHouse";
import { LAB_DEPTH, TUTORIAL_STAGES, generateTutorialLevel } from "../world/tutorial";
import { LANDMARKS, LAND_PATHS, MEADOW_MARKS } from "../world/campLands";
import { NatureGuide } from "../dialogue/natureGuide";
import { NavGrid } from "../world/navgrid";
import { SCENE_NAMES } from "../dialogue/moreLines";
import { SPILL_CARE_KEY } from "../sites/spill";
import { SeeThrough } from "../render/seeThrough";
import { Stream } from "../world/waterways";
import { SurfaceMap } from "../world/surfaces";
import { TowerMood } from "../render/towerMood";
import { audio } from "../audio/audio";
import { biomeOf } from "../world/biomes";
import { buildAndes, dimAndes } from "../world/andes";
import { buildExtinguisher, extinguisherSign } from "../furniture/extinguisherModel";
import { buildFloraSign } from "../world/nativeFlora";
import { copyGeometry, mergeSolid, settleFaces, standParts } from "../render/mergeSolid";
import { createRabbit } from "../actors/npc";
import { dressPiece, dressWall } from "../look/materials";
import { faunaKind } from "../actors/chileFauna";
import { furnitureBounds, levelColliders, stairsBounds } from "../world/levelShape";
import { generateLevel } from "../world/level";
import { generateScenarioLevel } from "../world/scenarioLevel";
import { getScenario } from "../world/scenarios";
import { groundLayers } from "../sites";
import { paintWear } from "../world/plazaWear";
import { hangPaper } from "../furniture/homeFurniture";
import { heroInfo } from "../actors/hero";
import { home } from "../rules/home";
import { mapMarks } from "../world/worldMap";
import { mapPlan } from "../world/mapPlan";
import { measure } from "../render/thrift";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { pruneEmpty } from "../render/lighten";
import { risersOf } from "../rules/visit";
import { heightOf, setRelief, sink, terrain } from "../look/relief";
import { signAlpha } from "../render/viewCam";
import { EXTINGUISHER_SFX_MAP, FLAT_KINDS, FLAT_LIFT, LAYER, WALL_H, spreadDelayForFireCount } from "./constants";
import type { LevelInfo, Place } from "./types";
import { System } from "./system";

/** Monta y desmonta el nivel, sus letreros y estaciones. */
export class WorldBuilder extends System {
  // ===================================================================== level
  clearLevel() {
    this.g.scenes.clear();
    this.g.veil.cancel();
    this.g.way.spot = null;
    this.g.photos.closeCamera();
    this.g.arcade?.dispose();
    this.g.arcade = null;
    this.signs = [];
    this.g.quests.detach();
    this.g.larder.detach();
    this.g.field.detach();
    this.g.lab?.dispose();
    this.g.homes.house?.dispose();
    this.g.homes.house = null;
    // Salir con un mueble en las manos no lo pierde: vuelve a donde estaba.
    if (this.g.homes.ghost?.was) home.placed.push(this.g.homes.ghost.was);
    this.g.homes.ghost?.grid.dispose();
    this.g.homes.ghost = null;
    this.g.lab = null;
    this.g.kids = null;
    this.g.guest = null;
    this.g.gloom = 0;
    this.g.camp?.dispose();
    this.g.camp = null;
    this.g.office?.dispose();
    this.g.office = null;
    this.g.crowd = null;
    this.g.holograms?.dispose();
    this.g.holograms = null;
    this.g.holster.clearRack();
    this.g.promptOffice = null;
    for (const { el } of this.g.murmurs) el.remove();
    this.g.murmurs = [];
    this.g.calm.dropGestures();
    this.g.bloom?.dispose();
    this.g.bloom = null;
    this.g.balls = null;
    this.g.site?.dispose();
    this.g.site = null;
    this.g.roads.traffic?.dispose();
    this.g.roads.traffic = null;
    this.g.seats.lounge = null;
    this.g.seats.service?.dispose(); this.g.seats.service = null;
    this.g.seats.meal?.dispose(); this.g.seats.meal = null; this.g.seats.server = null; this.g.seats.gesture = null; this.g.seats.winding = null; this.g.seats.actor?.rest();
    this.g.cares.care?.dispose();
    this.g.incidents?.dispose(); this.g.incidents = null; this.g.culprit?.dispose(); this.g.culprit = null;
    this.g.cares.delivery?.dispose(); this.g.cares.delivery = null; this.g.cares.patients?.dispose(); this.g.cares.patients = null; this.g.company.outing = null;
    this.g.reserve.blaze?.dispose(); this.g.reserve.blaze = null; this.g.reserve.brigade?.dispose(); this.g.reserve.brigade = null; this.g.reserve.season = null; this.g.reserve.ring.mounted();
    this.g.shows.gag?.dispose(); this.g.shows.gag = null;
    if (this.g.cares.bathing?.active) { this.g.rig.gear(true); this.g.rig.root.rotation.x = 0; }
    this.g.cares.bathing?.dispose(); this.g.cares.bathing = null;
    this.g.missions.trek?.dispose(); this.g.missions.trek = null;
    this.g.hints.nudge?.dispose(); this.g.hints.nudge = null;
    this.g.cares.care = this.g.company.buddy = null;
    this.g.cast = null;
    this.g.spinners = [];
    this.g.roads.ride?.end();
    this.g.roads.ride = null;
    this.g.riverPaint = [];
    this.g.hasWater = false;
    this.g.flight = null;
    this.g.promptOptions = [];
    this.g.promptChoice = null;
    this.g.gateOnPlayer = false;
    this.g.tower.clearBuu();
    this.g.stillTime = this.g.lingerTime = 0;
    this.g.buuSeen = false;
    this.g.promptSpot = null;
    this.g.climbY = 0;
    this.g.light.setHorizon(false);
    this.g.air.clear();
    this.g.seeThrough?.dispose();
    this.g.seeThrough = null;
    this.g.ceiling?.dispose();
    this.g.ceiling = null;
    for (const child of [...this.g.levelGroup.children]) this.g.levelGroup.remove(child);
    for (const d of this.g.levelDisposables) d.dispose();
    this.g.levelDisposables = [];
    this.g.riverFlow = [];
    this.g.terrain.coast = null;
    for (const { npc } of this.g.rangers) {
      this.g.actorsGroup.remove(npc.rig.root);
      npc.rig.dispose();
    }
    this.g.rangers = [];
    this.g.wild?.dispose();
    this.g.wild = null;
    this.g.fauna?.dispose();
    this.g.fauna = null;
    this.g.party?.dispose();
    this.g.party = null;
    this.g.surfaces = null;
    if (this.g.reader) {
      this.g.actorsGroup.remove(this.g.reader.root);
      this.g.reader.dispose();
      this.g.reader = null;
    }
    this.g.towerFlags = [];
    this.g.stairsArrow = null;
    this.g.stairsRing = null;
    this.g.stairsBeam = null;
    this.g.stairsMats = [];
    this.g.fires = [];
    this.g.dyingFires = [];
    this.g.puddles = [];
    this.g.ripples = [];
    this.g.scorches = [];
    for (const npc of this.g.npcs) {
      this.g.actorsGroup.remove(npc.rig.root);
      npc.rig.dispose();
    }
    this.g.npcs = [];
    for (const helper of this.g.scenarioHelpers) {
      this.g.actorsGroup.remove(helper.rig.root);
      helper.rig.dispose();
      this.g.levelGroup.remove(helper.hole);
      helper.hole.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material.dispose();
        }
      });
    }
    this.g.scenarioHelpers = [];
    this.g.aid.clear();
    this.g.dump.clear();
    this.g.trial.clear();
    this.g.gadgets.clear();
    this.g.bus.clear();
    this.g.roadside.clear();
    this.g.rivers.clear(); this.g.picnicKit.clear();
    this.g.talk.closeScenarioDialogue();
    this.g.safeTalk = null;
    for (const { kit } of this.g.helpers) kit?.dispose();
    this.g.helpers = [];
    this.g.stroll.guide = null;
    this.g.stroll.sighting = null;
    this.g.sky?.dispose();
    this.g.sky = null;
    this.g.giants?.dispose();
    this.g.giants = null;
    this.g.duel = null;
    this.g.nav = null;
    this.g.talk.talkFocus = 0;
    this.g.scenarioTimedOut = false;
    for (const actor of this.g.training.tutorialActors) {
      this.g.actorsGroup.remove(actor.rig.root);
      actor.rig.dispose();
    }
    this.g.training.tutorialActors = [];
    this.g.training.guideHole = null;
    this.g.training.guideHolePhase = "none";
    this.g.training.guideHoleTimer = 0;
    this.g.training.guidePath = [];
    this.g.training.guideReadyRoom = -1;
    this.g.training.guideBlockedNow = false;
    this.g.training.guideBlockedEvents = 0;
    this.g.training.guideBlockedHeld = 0;
    this.g.training.guideShoutTimer = 0;
    this.g.training.guideBaseMessage = "";
    this.g.training.guideAdvanceTime = 0;
    this.g.training.tutorialSpeechText = "";
    this.g.training.tutorialReveal = 0;
    this.g.training.tutorialRevealActive = false;
    this.g.training.tutorialRevealAcc = 0;
    this.g.training.tutorialChooseTime = 0;
    this.g.training.tutorialOverrideMessage = "";
    this.g.training.scientistRescue = "none";
    this.g.training.scientistRescueTime = 0;
    this.g.training.scientistRescueType = null;
    this.g.training.scientistRescueStation = null;
    this.g.training.scientistDidRescue = false;
    this.g.training.scientistExtinguish = false;
    this.g.training.scientistCarry = null;
    this.g.training.scientistCarryDisposables = [];
    this.g.training.playerFall = null;
    this.g.training.playerFallPhase = "none";
    this.g.training.playerFallTimer = 0;
    this.g.training.playerFallY = 0;
    if (this.g.training.tutorialGate) {
      this.g.levelGroup.remove(this.g.training.tutorialGate.mesh);
      this.g.training.tutorialGate.geometry.dispose();
      this.g.training.tutorialGate.material.dispose();
      this.g.training.tutorialGate = null;
    }
    for (const d of this.g.debris) {
      this.g.levelGroup.remove(d.group);
      d.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    }
    this.g.debrisMaterial?.dispose();
    this.g.debrisMaterial = null;
    this.g.debris = [];
    for (const cheese of this.g.treats.cheeses) {
      this.g.levelGroup.remove(cheese.group);
      this.g.treats.disposeCheese(cheese);
    }
    this.g.treats.cheeses = [];
    this.g.treats.eatingCheese = null;
    this.g.promptKind = null;
    this.g.promptTarget = null;
    this.g.promptDebris = null;
    this.g.treats.promptCheese = null;
    this.g.promptNpc = null;
    this.g.promptLabel = null;
    this.g.rescuedCount = 0;
    this.g.colliders = [];
    this.g.nearHeat = false;
    this.g.spraying = false;
    this.g.targetFire = null;
    this.g.targetInRange = false;
    this.g.water.clear();
    this.g.puffs.clear();
    this.g.coinFx.clear();
    this.g.embers.clear();
  }
  buildLevel(floor: number, demo: boolean, restoredLevel?: LevelDef, tutorial = false, scenario: ScenarioId | null = null, place: Place = "camp") {
    this.g.shaders.keepPrograms();
    this.clearLevel();
    this.g.place = place;
    this.g.demo = demo;
    this.g.tutorial = tutorial;
    this.g.scenarioId = scenario;
    this.g.floor = floor;
    if (floor <= 1) this.g.hints.coach.start();
    const level = restoredLevel ?? (tutorial
      ? generateTutorialLevel()
      : scenario
        ? generateScenarioLevel(scenario)
        : generateLevel(floor, demo ? 90210 + floor : undefined));
    this.g.level = level;
    if (demo || tutorial || scenario) this.g.trips.visit = null;
    if (this.g.trips.visit) this.g.trips.visit.risers = risersOf(level);
    this.g.trips.drill = null;
    this.g.cleared = false;
    this.g.floorClearInfo = null;
    this.g.gameOverSent = false;
    this.g.player.x = level.playerStart.x;
    this.g.player.z = level.playerStart.z;
    this.g.player.vx = 0;
    this.g.player.vz = 0;
    this.g.player.facing = Math.PI * 0.25;
    this.g.rig.root.position.set(this.g.player.x, 0, this.g.player.z);
    this.g.rig.root.rotation.set(0, this.g.player.facing, 0);
    this.g.viewCam.reset(this.g.player.facing);

    const b = this.g.builder;
    const g = this.g.levelGroup;
    // floor plate
    const cz = level.centerZ ?? 0;
    // Al aire libre el suelo sigue hasta perderse de vista; bajo techo, una peana.
    setRelief(level.relief);
    if (level.relief) {
      const land = terrain(level.relief, level.width / 2 + BEYOND, cz - level.depth / 2 - BEYOND, cz + level.depth / 2 + BEYOND);
      g.add(land); this.g.levelDisposables.push(land.geometry, land.material as THREE.Material);
      const andes = buildAndes(false, -1, level.depth / 2 - cz); dimAndes(andes.group, this.g.night);
      g.add(andes.group); this.g.levelDisposables.push(andes);
    } else if (level.outside) b.flat(g, 0, 0.004, cz, level.width + BEYOND * 2, level.depth + BEYOND * 2, biomeOf(this.g.scenarioId).base);
    else {
      b.box(g, 0, -0.28, cz, level.width + 1.2, 0.55, level.depth + 1.2, "#d9c8ab", false);
      b.box(g, 0, -0.6, cz, level.width + 1.6, 0.14, level.depth + 1.6, "#a88f6e", false);
    }
    if (!level.relief) b.flat(g, 0, 0.012, cz, level.width, level.depth, level.outside ? biomeOf(this.g.scenarioId).base : level.palette.floor);
    // Bajo techo: la casona o una carpa.
    const cabin = this.g.indoors;
    const { wild } = level;
    if (place === "tent" && level.lodge === undefined) this.g.rooms.buildTentFloor();
    else if (cabin) {
      this.g.rooms.buildCabinFloor();
    } else if (wild) {
      buildWildGround(b, g, level);
    } else if (place === "site") {
      const ground = this.g.siteDef?.ground ?? [];
      // Las manchas de hierba respetan también las plazas y los senderos pintados.
      if (level.outside) buildWildGround(b, g, { ...level, bare: [...(level.bare ?? []), ...ground.map(([x, z, w, d]) => ({ x, z, w: w * 0.86, d: d * 0.86 }))] });
      const layers = groundLayers(ground);
      ground.forEach(([x, z, w, d, color, round], i) => {
        const y = 0.016 + layers[i] * LAYER;
        const disc = (dx: number, dz: number, dw: number, dd: number) => { if (level.relief) { b.spread(g, x + dx, y, z + dz, dw, dd, color); return; } const m = b.taper(g, x + dx, y - 0.004, z + dz, 0.5, 0.5, 0.008, color, dw > 4 ? 48 : 20); m.scale.set(dw, 1, dd); m.castShadow = false; };
        if (round) { disc(0, 0, w, d); return; }
        // Al aire libre el asfalto y las losas acaban en curva, no en pico.
        const r = level.outside && w < 60 ? Math.min(1.4, w * 0.3, d * 0.3) : 0;
        if (r < 0.5) { b.flat(g, x, y, z, w, d, color); return; }
        b.flat(g, x, y, z, w - r * 2, d, color); b.flat(g, x, y, z, w, d - r * 2, color);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) disc(sx * (w / 2 - r), sz * (d / 2 - r), r * 2, r * 2);
      });
      if (level.outside) paintWear(b, g, level, ground, (of) => 0.016 + layers[of] * LAYER);
      if (level.outside) for (const { patch: [x, z, w, d, color], of } of longerGround(ground, level)) b.flat(g, x, 0.016 + layers[of] * LAYER, z, w, d, color);
    } else if (scenario) {
      this.g.terrain.buildScenarioGround();
    } else {
      for (const room of level.rooms) this.g.rooms.buildRoom(room);
    }
    const wallH = scenario && !cabin ? 0.78 : cabin ? 1.15 : WALL_H;
    // El seto se abre donde pasan calles, veredas y arroyos.
    const gaps: Rect[] = level.outside ? [
      ...longerGround(this.g.siteDef?.ground ?? [], level).filter(({ patch: [, , w, d] }) => Math.min(w, d) < 12).map(({ patch: [x, z, w, d] }) => ({ x, z, w: w > d ? w + 3 : w, d: d > w ? d + 3 : d })),
      ...(level.outside.sea ? [{ x: 0, z: level.outside.sea.sand - 60, w: 400, d: 121 }] : []),
      ...level.outside.streams.flatMap((st) => new Stream(st).samples(1).map((p) => ({ x: p.x, z: p.z, w: st.width + 0.6, d: st.width + 0.6 }))),
    ] : [];
    for (const wall of level.walls) {
      const tall = wall.h ?? wallH;
      const from = g.children.length;
      if (wall.edge) {
        for (const [i, r] of hedgeRuns(wall, gaps).entries()) { b.soft(g, r.x, 0.24, r.z, r.w, 0.52, r.d, i % 2 ? "#5f8f4a" : "#6a9a52", 0.16); if (i % 3 === 0) b.sphere(g, r.x, 0.5, r.z, 0.2, "#7fae5e", 0.8); }
        this.g.scenery.markElement(from);
        continue;
      }
      b.box(g, wall.x, tall / 2, wall.z, wall.w, tall, wall.d, level.palette.wall);
      b.box(g, wall.x, tall + 0.04, wall.z, wall.w + 0.06, 0.08, wall.d + 0.06, level.palette.wallTrim);
      dressWall(b, g, wall, tall, this.g.trips.elegant ? { style: "marble" } : level.dress ?? (cabin && !level.paper ? { style: "wood" } : undefined), level.palette.wallTrim, from);
      if (level.paper && (tall === wallH || !!level.dress)) {
        const side = wall.d > wall.w, sheet = new THREE.Group();
        sheet.position.set(wall.x + (side ? wall.w / 2 + 0.004 : 0), 0, wall.z + (side ? 0 : wall.d / 2 + 0.004));
        sheet.rotation.y = side ? Math.PI / 2 : 0;
        g.add(sheet);
        hangPaper(b, sheet, level.paper.motif, level.paper.ink, side ? wall.d : wall.w, tall);
      }
      this.g.scenery.markElement(from);
    }
    // Donde hay araucarias, cada gigante va suelto: así se le abre la copa al pasar por detrás.
    const giants = !!wild || !!level.outside && level.furniture.some((f) => f.kind === "araucaria");
    for (const item of level.furniture) {
      if (item.kind === "ball" || giants && GIANT_KINDS.has(item.kind)) continue;
      const from = g.children.length;
      buildFurniture(b, g, item, level.seed);
      dressPiece(g, item.kind, from);
      // Lo que se extiende en el suelo va por encima de la última losa del camino.
      if (scenario && !cabin && FLAT_KINDS.has(item.kind)) for (let i = from; i < g.children.length; i++) g.children[i].position.y += FLAT_LIFT;
      this.g.scenery.markElement(from, item.kind === "tree" || item.kind === "pine" || item.kind === "fruittree", item.kind);
    }
    const plot = scenario && place === "camp" ? level.furniture.find((f) => f.id === "forest-home") : undefined;
    if (plot) { this.g.homes.house = new HomeHouse(b, plot, home.fixed); g.add(this.g.homes.house.group); }
    this.g.colliders = levelColliders(level);
    const ground = scenario && this.g.scenarioId ? faunaGround(level, this.g.scenarioId, () => this.g.colliders) : null;
    // Fiesta en el campamento desde que se publican las pruebas contra Nube Oscura.
    const feast = ground && place === "camp" && this.g.proofs.stage ? partySpot(ground) : null;
    if (feast && ground) { ground.busy.push(feast); for (const p of partyPosts(feast)) this.g.colliders.push({ ...p, w: 0.2, d: 0.2 }); }
    const spots: FaunaSpot[] = ground ? faunaPlaces(this.g.scenarioId!, place, level).flatMap((p) => placeFauna(level, p, ground)) : [];
    for (const { id, x, z } of spots) {
      const { mode, room } = faunaKind(id);
      // Postes, rocas y focas grandes no se atraviesan.
      if (mode === "perch" || mode === "rest") { const size = mode === "rest" ? room * 1.1 : Math.min(0.7, room * 0.9); this.g.colliders.push({ x, z, w: size, d: size }); }
    }
    // Letreros del herbario: de cara a la cámara y con el poste sólido.
    for (const { x, z } of level.flora ?? []) {
      const sign = new THREE.Group();
      sign.position.set(x, 0, z);
      buildFloraSign(b, sign);
      g.add(sign);
      this.g.colliders.push({ x, z, w: 0.2, d: 0.2 });
    }
    this.g.surfaces = new SurfaceMap(level, cabin ? "wood" : "interior");
    this.g.stepY = this.g.stepV = 0;
    this.g.grounded = true;
    this.g.motion.leap = null;
    this.g.motion.shove = null;
    this.g.firefight.soakAt = null;
    if (scenario) this.g.nav = new NavGrid(level.width, level.depth, this.g.colliders, undefined, level.centerZ);
    if (!scenario) this.g.rooms.buildPortalMarkings();
    if (!scenario || cabin) this.g.rooms.buildWallArt();
    if (place === "cabin") this.g.rooms.buildCabinWindows();
    if (tutorial) {
      this.g.training.buildTutorialDecor();
    } else if (!scenario) {
      this.g.rooms.buildStairs();
      this.buildSigns();
    }
    if (!this.g.swaps) this.buildExtinguisherStations();
    this.mergeStaticLevel();
    this.g.air.build();
    this.g.dump.build();
    this.g.trial.build();
    this.g.gadgets.build();
    this.g.rivers.build();
    if (feast) {
      this.g.party = new ForestParty(b, this.g.levelGroup, feast);
      if (this.g.proofs.stage === 1) this.g.callbacks.onToast("¡El bosque se queda! Hay fiesta en el campamento. Cuéntaselo a Lola.", "good");
    }
    // Después de fundir lo fijo: si no, se quedarían quietos y sin dibujar.
    if (ground && spots.length) this.g.fauna = new FaunaLife({ group: this.g.levelGroup, mobile: this.g.mobile, player: this.g.player, blocked: ground.blocked, water: ground.water, solids: () => this.g.colliders, shy: () => this.g.stage.ash.shy, mood: (kind, what, x, z) => this.g.stage.ash.mood(kind.name, what, x, z), label: (kind) => this.g.stage.ash.heals(kind.name), observe: (kind, x, z) => { if (!this.g.stage.ash.heal(kind.name, x, z)) this.g.nature.observeFauna(kind); } }, spots);
    const hall = place === "site" ? this.g.siteDef?.roof : undefined;
    const roofed = !scenario || cabin || !!hall;
    if (roofed) {
      this.g.ceiling = new Ceiling(level, hall ?? (place === "tent" && level.lodge === undefined ? "tent" : scenario ? "wood" : "office"), wallH);
      this.g.scene.add(this.g.ceiling.group);
    }
    this.g.viewCam.top = this.g.ceiling ? cameraTop(this.g.ceiling.style, level.width) : null;
    const thick = level.walls.filter((wall) => (wall.h ?? wallH) > 0.3);
    this.g.viewCam.solid = roofed ? (x, z) => thick.some((wall) => Math.abs(x - wall.x) < wall.w / 2 + 0.16 && Math.abs(z - wall.z) < wall.d / 2 + 0.16) || (Math.abs(x) > level.width / 2 - 0.1 || z < -level.depth / 2 + 0.1 || !tutorial && z > level.depth / 2 - 0.1) : null;
    // Lo que llevas en la mano no está también en la pared.
    if (this.g.swaps) level.extinguisherStations = level.extinguisherStations.filter((st) => st.extinguisher !== this.g.extinguisherType);
    this.g.holster.syncXStation();
    this.g.holograms = scenario || tutorial ? null : new Holograms(level, this.g.levelGroup);
    if (scenario && !cabin && place !== "site") {
      this.g.terrain.buildRiver();
      this.g.wild = this.g.terrain.createWildlife();
      this.g.bloom = new Bloom(this.g.levelGroup, () => audio.sfx("pickup"));
      const ways = this.g.terrain.waterways();
      this.g.stroll.guide = new NatureGuide({
        level, player: this.g.player,
        water: (x, z) => {
          let best = { distance: Infinity, x, z };
          for (const way of ways) for (let s = 0; s < way.length; s += 1.5) {
            const p = way.at(s);
            const distance = Math.hypot(p.x - x, p.z - z) - p.width / 2;
            if (distance < best.distance) best = { distance, x: p.x, z: p.z };
          }
          return best;
        },
        speak: (ch, voice) => { this.g.talk.voicePitch = voice; this.g.talk.speak(ch); this.g.talk.voicePitch = 1; },
      });
    }
    if (giants) this.g.giants = new Giants(b, g, level, this.g.mobile);
    if (place === "ancient") {
      this.g.sky = new AncientSky(g, { hemi: this.g.hemiLight, ambient: this.g.ambientLight, sun: this.g.dirLight }, {
        fx: this.g.fx, puffs: this.g.puffs, confetti: this.g.confetti, ripple: (x, z, size) => { this.g.ripples.push({ x, z, y: 0.07, age: 0, size }); if (this.g.ripples.length > 30) this.g.ripples.shift(); },
      });
    }
    if (scenario && place === "camp") {
      this.g.balls = new Balls({
        level, world: this.g.levelGroup, builder: this.g.builder,
        blocked: (x, z, r) => this.g.blocked(x, z, r),
        ground: (x, z) => this.g.surfaces?.height(x, z) ?? 0,
        sound: (volume) => audio.sfx("thud", volume),
      });
      this.buildReader();
      this.buildTowerActors();
    }
    if (tutorial) {
      this.g.training.spawnTutorialScientists();
      this.g.lab = this.g.training.createSecretLab();
    }
    this.g.cares.spillTold = false;
    this.g.cares.spilled = !!level.outside && this.g.cares.spillZone && this.g.cares.spill.phase() === "spill";
    if (this.g.cares.spilled) this.g.cares.spillBook = CareBook.load(SPILL_CARE_KEY);
    if (place === "site" && !this.g.cares.shut) this.g.site = this.g.people.createSiteLife();
    if (level.outside) {
      this.g.terrain.buildRiver();
      const { sea } = level.outside;
      if (sea) { this.g.terrain.coast = new Coast(sea, level.width / 2 + BEYOND, (level.centerZ ?? 0) - level.depth / 2 - BEYOND); this.g.levelGroup.add(this.g.terrain.coast.group); this.g.levelDisposables.push(this.g.terrain.coast); this.g.hasWater = true; }
      this.g.wild = this.g.terrain.createWildlife();
      this.g.bloom = new Bloom(this.g.levelGroup, () => audio.sfx("pickup"));
      this.g.cares.care = this.g.cares.createCareLife();
      this.g.cares.bathing = this.g.cares.createBathing();
      this.g.tintWater();
      this.g.levelGroup.traverse((o) => { if (o.userData.spin || o.userData.sway) this.g.spinners.push(o); });
      this.g.roads.traffic = this.g.roads.createTraffic();
    }
    if (scenario) this.g.hints.nudge = this.g.hints.createNudge();
    this.g.people.spawnNpcs();
    if (scenario && (place === "camp" || level.outside || level.furniture.some((f) => f.kind === "altar"))) this.g.camp = this.g.camping.create();
    if (scenario && (place !== "site" || level.outside)) this.g.larder.attach({
      basket: () => this.g.shops.pay("manzana", 1),
      place, level, builder: b, group: this.g.levelGroup, audio, fx: this.g.fx, puffs: this.g.puffs, water: this.g.water, confetti: this.g.confetti, player: this.g.player,
      say: (name, text) => (this.g.camp ? this.g.camp.comment(name, text) : this.g.callbacks.onToast(text, "good")),
      hero: () => heroInfo(this.g.heroId).name,
      arcade: (id) => this.g.games.playArcade(id),
    });
    this.g.picnicKit.build();
    if (scenario && place === "camp" && level.brooks) this.g.field.attach({
      level, builder: b, group: this.g.levelGroup, audio, fx: this.g.fx, puffs: this.g.puffs, confetti: this.g.confetti, player: this.g.player,
      say: (name, text) => (this.g.camp ? this.g.camp.comment(name, text) : this.g.callbacks.onToast(text, "good")),
      hero: () => heroInfo(this.g.heroId).name,
      free: (x, z) => this.g.nav?.nearestFree(x, z) ?? null,
      medic: () => this.g.npcs.find((n) => n.role === "rescatista") ?? null,
      camera: (species) => this.g.games.playArcade("photo", species),
      ants: () => this.g.games.playArcade("ants"),
      points: (count) => { this.g.scenarioPoints += count; this.g.saves.saveScenarioProgress(); this.g.shops.pay("mariquita", count >= 14 ? 3 : 2); },
    });
    if (scenario && place === "camp" && level.meadow) this.g.quests.attach({
      level, builder: b, group: this.g.levelGroup, audio, fx: this.g.fx, puffs: this.g.puffs, water: this.g.water, embers: this.g.embers, confetti: this.g.confetti, player: this.g.player,
      say: (name, text) => this.g.camp?.comment(name, text),
      scene: (scene, at) => this.g.scenes.play(scene, at),
      hero: () => heroInfo(this.g.heroId).name,
      ripple: (x, z, size) => { this.g.ripples.push({ x, z, y: 0.07, age: 0, size }); },
      toast: (text) => this.g.callbacks.onToast(text, "good"),
      free: (x, z) => !this.g.blocked(x, z, 0.45),
      points: (count) => { this.g.scenarioPoints += count; this.g.saves.saveScenarioProgress(); },
      gear: (on) => this.g.rig.gear(on),
      anchors: () => this.g.rig,
      classDone: (n) => this.g.nature.finishClass(n),
      relicsDone: () => this.g.nature.finishRelics(),
      gloom: (k) => { this.g.gloom = k; this.g.light.applyLight(); },
    });
    if (!scenario && !tutorial) this.g.gloom = ERA_GLOOM[eraOf(floor)];
    this.g.mood = scenario || tutorial ? null : new TowerMood(level);
    this.g.light.applyLight();
    if (cabin) this.g.office = this.g.tower.createOfficeLife();
    if (!tutorial && !scenario) {
      if (!this.g.trips.visit) this.g.rubble.spawn();
      if (!demo) {
        this.g.treats.spawnCheeses();
        this.g.office = this.g.tower.createOfficeLife();
        this.g.crowd = this.g.tower.createCrowd();
      }
    }

    if (tutorial) {
      this.g.initialFires = TUTORIAL_STAGES.length;
      this.g.spreadTotal = 999;
      this.g.spreadRemaining = 999;
      this.g.cleared = false;
      this.g.training.tutorialPhase = "talk";
      this.g.training.beginTutorialRoom(0);
    } else if (scenario) {
      const def = getScenario(scenario)!;
      this.g.extinguisherType = def.extinguisher;
      this.g.rig.setExtinguisher(def.extinguisher);
      audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[def.extinguisher]);
      this.g.scenarioTime = def.startTime;
      this.g.scenarioIntensity = 1;
      this.g.scenarioSpawnTimer = 0.4;
      this.g.scenarioCalmed = 0;
      this.g.scenarioRabbitTimer = 14 + Math.random() * 6;
      this.g.scenarioTick = -1;
      this.g.scenarioWave = 0;
      this.g.scenarioWaveActive = false;
      this.g.scenarioRemaining = 0;
      this.g.scenarioPoints = 0;
      this.g.scenarioTimedOut = false;
      this.g.scenarioHelpers = [];
      this.g.scenarioTipIndex = 0;
      this.g.scenarioKidIndex = 0;
      this.g.camperTalks.clear();
      this.g.initialFires = 1;
      this.g.spreadTotal = 999;
      this.g.spreadRemaining = 999;
      this.g.cleared = false;
    } else {
      const fireCount = this.g.trips.visit ? 0 : demo ? (this.g.backdrop.menu.fire ? 5 : 0) : Math.min(3 + Math.floor((floor - 1) / 2), 5, this.g.upgrades.skills.limit - 2);
      this.g.initialFires = fireCount;
      this.g.firefight.firstSpots(fireCount).forEach((spawn, i) => this.g.firefight.addFire(spawn, -0.25 - i * 0.16));
      this.g.spreadTotal = 75; // máximo de referencia (1 foco)
      this.g.spreadRemaining = spreadDelayForFireCount(this.g.fires.length);
      if (this.g.trips.visit) {
        // Nadie corre: la gente está en lo suyo desde el principio.
        this.g.cleared = true;
        for (const npc of this.g.npcs) { npc.state = "safe"; npc.panicSign.visible = false; this.g.calm.initSafeOrbit(npc); }
        this.g.rescuedCount = this.g.tower.calmed();
      }
    }
    this.g.elapsed = 0;
    this.g.cheer = 0;
    this.g.lastStairNudge = -100;
    this.g.rooms.updateStairState();
    this.emitLevelInfo();
    this.g.camera3d.updateCamera(0, true);
    this.g.report.emitHud();
    if (!demo) this.g.shaders.warmUp(scenario && (place === "camp" || place === "site") ? getScenario(scenario)?.name ?? null : null);
  }

  /** Envía al mapa el estado actual del escenario (escombros ya retirados, estaciones...). */
  emitLevelInfo() {
    const level = this.g.level;
    if (!level) return;
    this.g.callbacks.onLevel({
      floor: this.g.floor,
      rooms: (level.zones ?? level.rooms).map((r) => ({ id: r.id, name: r.name, x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, rug: r.rug, hall: r.hall })),
      zoned: !!level.zones,
      walls: level.walls,
      portals: level.portals,
      obstacles: [
        ...level.furniture.filter((f) => !((level.brooks || level.outside) && ["reeds", "water", "pine", "undergrowth", "flower", "vine"].includes(f.kind)) && !["plant", "chair", "cart", "mug", "papers", "box", "cooler", "shelf"].includes(f.kind) && !((level.zones || level.outside) && ["canopy", "crane", "post", "pine"].includes(f.kind))).map(furnitureBounds),
        ...(level.zones || level.outside ? [] : [stairsBounds(level)]),
      ],
      debris: this.g.debris.filter((d) => !d.cleared).map((d) => ({ x: d.x, z: d.z, w: d.w, d: d.d })),
      stations: level.extinguisherStations
        .filter((st) => st.extinguisher !== "X" || this.g.holster.xAvailable())
        .map((st) => ({ x: st.x, z: st.z, room: st.room, extinguisher: st.extinguisher })),
      layoutName: level.layoutName,
      npcSpots: level.npcSpots,
      stairs: level.stairs,
      width: level.width,
      depth: level.depth,
      centerZ: level.centerZ,
      ...this.labMap(),
      ...(level.outside && {
        waters: [...this.g.terrain.waterways().map((way) => ({
          width: way.at(way.length * 0.3).width,
          points: Array.from({ length: Math.ceil(way.length / 1.6) + 1 }, (_, i) => way.at(Math.min(way.length - 0.01, i * 1.6))).map(({ x, z }) => ({ x, z })),
        })), ...(level.outside.sea ? [{ width: 40, points: Array.from({ length: 40 }, (_, i) => ({ x: (i / 39 - 0.5) * (level.width + 20), z: shoreAt(level.outside!.sea!, (i / 39 - 0.5) * (level.width + 20)) - 20 })) }] : [])],
        landmarks: [...this.g.siteDef!.out!.marks, ...this.g.gateMark(level)],
        marks: mapMarks(level),
        plan: mapPlan(level, this.g.siteDef!.out!.marks, this.g.siteDef!.traffic?.road ? { ...this.g.siteDef!.traffic.road, zebras: this.g.siteDef!.traffic.zebras } : null),
        trails: level.outside.paths,
        paved: level.bare,
      }),
      ...(level.brooks && {
        waters: this.g.terrain.waterways().map((way) => ({
          width: way.at(way.length * 0.3).width,
          points: Array.from({ length: Math.ceil(way.length / 1.6) + 1 }, (_, i) => way.at(Math.min(way.length - 0.01, i * 1.6))).map(({ x, z }) => ({ x, z })),
        })),
        landmarks: [...LANDMARKS, ...MEADOW_MARKS, ...this.g.gateMark(level)],
        plan: mapPlan(level, []),
        marks: mapMarks(level, [...ANT_HILLS.map((hill) => ({ icon: "ants" as const, group: "play" as const, name: "Hormigas", ...hill }))]),
        trails: [[[-31, 0], [31, 0]], [[0, -22], [0, 22]], ...LAND_PATHS, ...(level.meadow?.paths ?? [])],
      }),
    });
  }

  /** El plano del tutorial crece hacia el sur al descubrir el laboratorio. */
  private labMap(): Partial<LevelInfo> {
    const map = this.g.lab?.map;
    if (!map) return {};
    const { level } = this.g;
    const depth = level.depth + LAB_DEPTH;
    return {
      rooms: [...level.rooms.map((r) => ({ id: r.id, name: r.name, x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, rug: r.rug, hall: r.hall })), ...map.rooms],
      walls: [...level.walls, ...map.walls],
      depth, centerZ: LAB_DEPTH / 2,
    };
  }

  /** Anya lee junto a la ventana de atrás de la casona. */
  private buildReader() {
    const cabin = this.g.level.furniture.find((f) => f.kind === "cabin");
    if (!cabin) return;
    const rig = createRabbit(this.g.mobile, { costume: "campero", look: { ...FOX_LOOKS.anya, head: "none", gear: ["scarf", "book"] } });
    rig.root.scale.setScalar(0.66);
    rig.root.position.set(cabin.x + cabin.w / 2 - CABIN_NOOK.w / 2 + 0.08, 0.42, cabin.z - cabin.d / 2 + 0.72);
    // De medio lado: se la reconoce desde el campamento y desde la torre de Olmo.
    rig.root.rotation.y = 2.35;
    this.g.actorsGroup.add(rig.root);
    this.g.reader = rig;
    rig.root.visible = this.g.mate !== "anya";
  }

  /** Torre de observación: conejo vigía con binoculares y banderín verde ondeando. */
  private buildTowerActors() {
    for (const tower of this.g.level.furniture) if (tower.kind === "tower") this.buildTower(tower);
  }

  private buildTower(tower: LevelDef["furniture"][number]) {
    const north = tower.z > 0;
    // Vigía: conejo con binoculares que mira siempre al campamento, barriendo
    // el horizonte despacio de un lado a otro.
    const name = SCENE_NAMES[tower.id] ?? "Guardabosques";
    const at = { x: tower.x + 0.42, z: tower.z - 0.3 };
    const npc = this.g.people.makeNpc({ id: `ranger-${tower.id}`, roomId: 0, ...at }, "campero", {
      role: "nino", name, homeX: at.x, homeZ: at.z, homeRadius: 0,
    }, north ? CREW_LOOKS.vigiaNorte : CREW_LOOKS.vigia);
    npc.role = null;
    npc.job = "Guardabosques";
    npc.y = TOWER_PLATFORM_Y;
    const { rig } = npc;
    rig.holding = "eyes"; // las dos patas en los binoculares
    const tools = new THREE.Group();
    rig.body.add(tools);
    rig.root.position.set(at.x, TOWER_PLATFORM_Y, at.z);
    rig.root.scale.setScalar(0.95);
    const binoMat = new THREE.MeshLambertMaterial({ color: "#2d2f33" });
    const lensMat = new THREE.MeshBasicMaterial({ color: "#8fd3e8" });
    const barrelGeo = new THREE.BoxGeometry(0.13, 0.12, 0.22);
    const lensGeo = new THREE.SphereGeometry(0.05, 10, 8);
    const bridgeGeo = new THREE.BoxGeometry(0.09, 0.05, 0.08);
    for (const sx of [-1, 1]) {
      const barrel = new THREE.Mesh(barrelGeo, binoMat);
      barrel.position.set(sx * 0.095, 0.67, 0.3);
      tools.add(barrel);
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.set(sx * 0.095, 0.67, 0.42);
      tools.add(lens);
    }
    const bridge = new THREE.Mesh(bridgeGeo, binoMat);
    bridge.position.set(0, 0.67, 0.31);
    tools.add(bridge);
    this.g.rangers.push({ id: tower.id, npc, tools, facing: north ? Math.PI : 0.35 });
    this.g.levelDisposables.push(barrelGeo, lensGeo, bridgeGeo, binoMat, lensMat);

    // Banderín verde en el mástil, con vértices que ondulan con el viento.
    const cos = Math.cos(tower.rot);
    const sin = Math.sin(tower.rot);
    const lx = tower.w * 0.38;
    const lz = -tower.d * 0.38;
    const mastX = tower.x + lx * cos + lz * sin;
    const mastZ = tower.z - lx * sin + lz * cos;
    const flagW = 0.95;
    const flagH = 0.58;
    const geo = new THREE.PlaneGeometry(flagW, flagH, 12, 5);
    geo.translate(flagW / 2, 0, 0);
    const base = Float32Array.from(geo.attributes.position.array as ArrayLike<number>);
    const mat = new THREE.MeshLambertMaterial({ color: north ? "#3f86b0" : "#2f9e5b", side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(mastX + 0.04, tower.h + 0.5, mastZ);
    mesh.rotation.y = 0.18;
    mesh.userData.dynamic = true;
    this.g.levelGroup.add(mesh);
    this.g.levelDisposables.push(geo, mat);
    this.g.towerFlags.push({ geometry: geo, base, width: flagW });
  }

  // Room name labels removed - no 3D signs to avoid black stripes
  private buildSigns() {
    // Intentionally left empty to remove room name plates
  }

  /** Carteles de los extintores: siempre de cara a quien mira, y se apartan si taparían la vista. */
  signs: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  turnSigns() {
    const { eye } = this.g.viewCam;
    for (const sign of this.signs) {
      const { position, material } = sign;
      const [dx, dz] = [eye.position.x - position.x, eye.position.z - position.z];
      sign.rotation.y = this.g.camera3d.chasing ? Math.atan2(dx, dz) : Math.PI / 4;
      material.opacity = this.g.camera3d.chasing ? signAlpha(Math.hypot(dx, dz)) : 1;
      sign.visible = material.opacity > 0.02;
    }
  }

  /** Estaciones: cada extintor con su forma real y su cartel de cara a la cámara. */
  buildExtinguisherStations(g: THREE.Object3D = this.g.levelGroup, stations = this.g.level.extinguisherStations, junk: Array<{ dispose: () => void }> = this.g.levelDisposables) {
    for (const st of stations) {
      buildExtinguisher(this.g.builder, g, st.extinguisher).position.set(st.x, 0, st.z);
      const texture = extinguisherSign(st.extinguisher);
      const mat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide });
      const geometry = new THREE.PlaneGeometry(0.56, 0.56);
      const sign = new THREE.Mesh(geometry, mat);
      sign.position.set(st.x, 1.14, st.z);
      sign.rotation.y = Math.PI / 4; // de frente a la cámara isométrica
      sign.userData.dynamic = true;
      this.signs.push(sign);
      g.add(sign);
      junk.push(texture, mat, geometry);
    }
  }
  private mergeStaticLevel() {
    this.g.scenery.distant = [];
    this.g.levelGroup.updateMatrixWorld(true);
    const solid: THREE.Mesh[] = [];
    const originals: THREE.Mesh[] = [];
    const translucent = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const seats = this.g.scenery.seatPieces();
    this.g.levelGroup.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || object.userData.dynamic) return;
      const material = object.material as THREE.Material;
      if (material instanceof THREE.MeshLambertMaterial) solid.push(object);
      else {
        const geometry = copyGeometry(object.geometry);
        geometry.applyMatrix4(object.matrixWorld);
        const at = seats?.(object);
        if (at != null) sink(this.g.level.relief!, geometry.attributes.position, at);
        geometry.deleteAttribute("uv");
        const list = translucent.get(material) ?? [];
        list.push(geometry);
        translucent.set(material, list);
      }
      originals.push(object);
    });
    // Quitarlas una a una obligaba a buscar cada una entre miles: se vacía cada grupo de un golpe.
    const gone = new Set<THREE.Object3D>(originals);
    for (const parent of new Set(originals.map((mesh) => mesh.parent))) if (parent) { parent.children = parent.children.filter((o) => !gone.has(o)); }
    for (const mesh of originals) mesh.parent = null;
    // Cada elemento resuelve sus roces; los muros, entre todos.
    const elements = new Map<string, THREE.Mesh[]>();
    for (const mesh of solid) {
      if (mesh.userData.paint !== undefined || mesh.userData.element === undefined) continue;
      const list = elements.get(mesh.userData.element);
      if (list) list.push(mesh); else elements.set(mesh.userData.element, [mesh]);
    }
    for (const list of elements.values()) settleFaces(list);
    this.g.scenery.plantStamps(solid);
    // Un mapa grande va por parcelas: la cámara solo dibuja las que ve.
    const plots = new Map<string, THREE.Mesh[]>();
    const tile = this.g.level.brooks || this.g.level.outside ? 17 : 0;
    // Las piezas de un mismo elemento van seguidas y en la misma parcela.
    const homes = new Map<string, string>();
    for (const mesh of solid) {
      const e = mesh.matrixWorld.elements;
      const wide = Math.hypot(e[0], e[1], e[2]) > tile || Math.hypot(e[8], e[9], e[10]) > tile;
      const { element, paint } = mesh.userData;
      let key = !tile || wide ? "" : `${Math.floor(e[12] / tile)},${Math.floor(e[14] / tile)}`;
      if (element !== undefined) { const home = homes.get(element); if (home === undefined) homes.set(element, key); else key = home; }
      if (paint !== undefined) key = `paint${paint}:${key}`;
      const list = plots.get(key);
      if (list) list.push(mesh); else plots.set(key, [mesh]);
    }
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    // La pintura del suelo no escribe profundidad: manda el orden en que se puso.
    const painted = new THREE.MeshLambertMaterial({ vertexColors: true, depthWrite: false });
    let coat = 0;
    this.g.levelDisposables.push(material, painted);
    this.g.seeThrough = new SeeThrough(this.g.levelGroup, !this.g.mobile);
    for (const [key, list] of plots) {
      const merged = mergeSolid(list);
      if (!merged) continue;
      if (seats && !key.startsWith("paint")) {
        let v = 0;
        for (const mesh of list) { const { count } = mesh.geometry.attributes.position, at = seats(mesh); if (at != null) sink(this.g.level.relief!, merged.attributes.position as THREE.BufferAttribute, at, v, count); v += count; }
      }
      measure(merged);
      const paint = /^paint(\d)/.exec(key);
      const mesh = new THREE.Mesh(merged, paint ? painted : material);
      // Después de todo lo macizo, capa a capa; cada parcela con su turno fijo.
      if (paint) mesh.renderOrder = 1 + Number(paint[1]) * 0.1 + coat++ * 0.0001;
      mesh.castShadow = !this.g.mobile && !paint;
      mesh.receiveShadow = !this.g.mobile;
      this.g.levelGroup.add(mesh);
      this.g.levelDisposables.push(merged);
      if (tile && key !== "") this.g.scenery.distant.push({ mesh, reach: Infinity });
      let at = 0;
      for (let i = 0; i < list.length;) {
        const { element, tree } = list[i].userData;
        const start = at;
        const boxes: THREE.Box3[] = [];
        let ground = Infinity;
        do {
          const { geometry, matrixWorld } = list[i];
          if (element !== undefined) {
            if (!geometry.boundingBox) geometry.computeBoundingBox();
            const box = geometry.boundingBox!.clone().applyMatrix4(matrixWorld), { relief } = this.g.level;
            // En la ladera, a la altura en que se dibuja: quien está sobre la represa no está detrás de ella.
            const up = relief ? seats?.(list[i]) ?? heightOf(relief, (box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2) : 0;
            box.min.y += up; box.max.y += up;
            ground = Math.min(ground, up);
            boxes.push(...(tree && standParts(geometry, matrixWorld, up) || [box]));
          }
          at += geometry.index?.count ?? geometry.attributes.position.count;
          i++;
        } while (i < list.length && element !== undefined && list[i].userData.element === element);
        if (boxes.length) this.g.seeThrough.add(merged, start, at - start, boxes, !!tree, ground);
      }
    }
    for (const [material, list] of translucent) {
      const geo = mergeGeometries(list, false);
      list.forEach((x) => x.dispose());
      if (!geo) continue;
      const mesh = new THREE.Mesh(geo, material);
      mesh.renderOrder = 0;
      this.g.levelGroup.add(mesh);
      this.g.levelDisposables.push(geo);
    }
    if (tile) pruneEmpty(this.g.levelGroup);
  }
}
