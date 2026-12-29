import { Meal, SNACK_AT, SNACKS, type SnackId } from "./snack";
import { MENUS } from "./sites/vendors";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { audio, type ExtinguisherSfx } from "./audio";
import { Builder } from "./builder";
import { buildFurniture, TOWER_PLATFORM_Y, CABIN_NOOK } from "./furniture";
import { DECAL_PUDDLE, DECAL_RING, DECAL_RIPPLE, DECAL_SCORCH, FxLayer } from "./fx";
import { type FurnitureDef, generateLevel, usableFurniture, northEdge, southEdge, levelColliders, furnitureBounds, stairsBounds, xStationForLevel, STAIRS_LAYOUT, GENERATOR_VERSION, type ExtinguisherStation, type LevelDef, type RoomDef, type SpawnPoint, type PortalDef, type WallDef } from "./level";
import { blocksPoint, clearLine, type Rect } from "./geometry";
import { Balls } from "./balls";
import { Bloom } from "./bloom";
import { Inertia, sculptBody } from "./look/body";
import { Finish } from "./look/finish";
import { defaultAmbience, lighter, type Ambience } from "./look/prefs";
import { Protection } from "./sites/protection";
import { turnOutside } from "./sites/outFurniture";
import { CareBook, CareLife } from "./sites/care";
import { Mastery, FIRE_KINDS, GAIN } from "./mastery";
import { FRIENDS, Habit, HAUNTS, plainName, SMALL_TALK, type Errand } from "./habits";
import { FLORA_ALTAR, FLORA_HOST, generateTentLevel, TENT_D, TENT_DOOR, TENT_W, tentName, tentTheme } from "./tentLevel";
import { moreOf, weave } from "./chatter";
import { Acting, EMOTES, meetEyes } from "./expression";
import { tuneOf } from "./babble";
import { DayClock, SkyGradient, daylightAt, type SkyClock } from "./dayLight";
import { Gaze } from "./juice";
import { ScenePlayer } from "./scenes";
import { flatName, isFlat, MOVIES } from "./arcade/flat";
import { playOf, PLAY_REACH } from "./playables";
import { ANYA_LIFE, FOX_LIFE, OLMO_ANYA, PERSONAL } from "./personal";
import { Flight, type FlightKind } from "./flight";
import { castMarks, chaptersOf, Ending, type EndingHud, type Mark } from "./sites/ending";
import { EXTINGUISHER_ORDER, misuseOf } from "./extinguishers";
import { ELBOW, slide, stepAside, YIELD } from "./bodies";
import { DEBRIS_CLEAR_TIME, DANGER_RADIUS, INTERACT_RANGE, RESCUE_RANGE, SCENARIO_CALM_BONUS_TIME, SPRAY_RANGE } from "./balance";
import { canExtinguish, EXTINGUISHER_NAMES, EXTINGUISHER_VISUALS, FIRE_VISUALS, idealExtinguisherForFireType, parseExtinguisherType, type ExtinguisherType, type FireType } from "./extinguishers";

import { actLabel, bindings, keyNames } from "./controls";
import { GAME_CONTROLS, GRIPS, modeOf, needsMotion, type PlayId } from "./gameControls";
import { validSave, type RunSave } from "./progress";
import { ParticlePool } from "./particles";
import { BUU_AFTER, BUU_FRIEND_AFTER, BUU_GOAL, buuCorner, buuCount } from "./buu";
import { mapPlan, type MapPlan } from "./mapPlan";
import { ActionPlayer, MOVES, verbOf, type Verb } from "./actions";
import { countNimbo, NIMBO_CHAT, NIMBO_STORY, nimboTalks } from "./nimbo";
import { buildExtinguisher, extinguisherSign } from "./extinguisherModel";
import { breath, envelope, gripPull, LEAVE_TIME, QUICK_THANKS, SHAKE_TIME, SWAP_HOLD, SWAP_TIME, swapFlight, wobble } from "./gestures";
import { OfficeLife, type OfficeSpot } from "./officeLife";
import { buuTalk, WORK_LINES } from "./officeLines";
import { CAREFREE_LINES, ERA_WORK, floorCast } from "./towerCast";
import { CAREFREE_LIKES, TowerCrowd } from "./towerCrowd";
import { Holograms } from "./holograms";
import { ERA_GLOOM, ERA_INTRO, eraOf, TOP_FLOOR } from "./tower";
import { TowerMood } from "./towerMood";
import { buzz, emptyPad, readPad, type PadButton, type PadState } from "./pad";
import type { MusicTheme } from "./music";
import { showContour } from "./rat";
import { createHero, equipFirefighter, heroInfo, type HeroId, type HeroKind, type HeroRig } from "./hero";
import { NavGrid } from "./navgrid";
import { dressPiece, dressWall } from "./look/materials";
import { measure } from "./thrift";
import { copyGeometry, mergeSolid, settleFaces } from "./mergeSolid";
import { FoxAlly, type FoxWorld } from "./foxAlly";
import { ANYA_CHAT, COSPLAY_CHAT, COSPLAY_HELLO, DUEL_LEVELS, FOX_CHAT, FOX_TIPS, OLMO_LOVE, RANGER_LINES, SABINA_GOSSIP, type DuelLevel } from "./campLines";
import { CABIN_D, CABIN_DOOR, CABIN_W, CABIN_WINDOWS, CABIN_HOST, generateCabinLevel } from "./cabinLevel";
import { animateRabbit, createRabbit, type RabbitCostume, type RabbitRig } from "./npc";
import { BUU_COSPLAY, BUU_SHEET, CAMPER_CAST, COSPLAY_LOOKS, CREW_LOOKS, FLORA_LOOK, FOX_LOOKS, HELPER_LOOKS, OFFICE_CAST, pickCast, LAND_LOOKS, WILD_LOOKS, type RabbitLook } from "./rabbitCast";
import { findPath } from "./level";
import { pruneEmpty, restWhenHidden } from "./lighten";
import { SolidGrid } from "./solidGrid";
import { groundLayers, siteOf } from "./sites";
import { answers, GUIDES, learn, learnt, lessonOf, moreLines, type GuideId } from "./sites/lessons";
import { ZONE_INTROS } from "./zoneIntro";
import { markZone, zoneSeen } from "./storage";
import { SiteLife, type LoungePose } from "./sites/siteLife";
import { Ride } from "./ride";
import { VEHICLES, type VehicleKind } from "./sites/vehicles";
import { SCARES, Traffic, ZEBRA_THANKS } from "./sites/traffic";
import { Incidents, INCIDENTS, ROOM_INCIDENTS } from "./sites/incidents";
import { type Gag, GAGS, GagShow } from "./gags";
import { blooperAt } from "./sites/bloopers";
import { Trade, tradeOf } from "./trades";
import { AFTER_LOSS, Blaze, Brigade, GATE_Z, WHILE_CLOSED } from "./sites/reserveBlaze";
import { BEACH_CREW, HEALED_LINES, Patients, SPILL_ARRIVAL, SPILL_CARE, SPILL_CARE_KEY, SPILL_LINES, SPILL_NEWS, SPILL_OVER, SpillClock, stainOf } from "./sites/spill";
import { WIND_QUIZ, WIND_STOPS, WindBook } from "./sites/windFarm";
import { ErrandBook } from "./sites/errands";
import { Delivery } from "./sites/delivery";
import { Companion, THINGS } from "./companion";
import { loseReserve, reserveSeason, type Season } from "./sites/reserveState";
import { MOMENT_EVERY, MOMENTS, WRONG_AGAIN, WRONG_JOKES } from "./sites/moments";
import { TALES } from "./sites/corners";
import { lifeVest } from "./critterShapes";
import { SecretLab } from "./secretLab";
import { generateTutorialLevel, tutorialScientistSpots, tutorialStationSpots, LAB_DEPTH, TUTORIAL_STAGES, TUTORIAL_COMPLETE_MESSAGE } from "./tutorial";
import { FramePacer, MAX_STEP } from "./framePacer";
import { FUTURE_CAST } from "./futureCast";
import { chilean } from "./chilean";
import { readAloud } from "./readAloud";
import { Climate, WEATHER, waterWord, type Weather, type WeatherId } from "./climate";
import { Culprit } from "./sites/causes";
import { SkyFx } from "./skyFx";
import { officeActors, pickMenuScene, sceneOf, type MenuActor, type MenuScene } from "./menuScene";
import { getScenario, type ScenarioDef, type ScenarioId, type ScenarioRabbitRole } from "./scenarios";
import { loadModeProgress, saveModeProgress, loadAllModeProgress } from "./modeProgress";
import { brookStreams, CORE, CROSSING, inMeadow, MEADOW, MEADOW_MARKS, MEADOW_Z, LAND_PATHS, LAND_SPOTS, LANDMARKS, type LandFolk } from "./campLands";
import { KidRange } from "./campKids";
import { LAND_LINES, WINE } from "./landLines";
import { Larder } from "./larder";
import { BIRD_KINDS, CALENDULA, PHOTO_AGAIN, PHOTO_LINES, PHOTO_TIERS, RESCUE_TALK } from "./fieldLines";
import { loadField } from "./fieldSave";
import { ANT_HILLS, FieldWork } from "./fieldwork";
import { LolaMap, mapMarks, type MapMark } from "./worldMap";
import { DECOR, findDecor, findPaper, home, PAPERS, soldBy, HOME_FLOORS, HOME_LUX, HOME_LUX_UP, HOME_MAIN, isEntry, PARTS, REP_GOAL, WINDOW_STYLES, type HomeFloor, type Placed } from "./home";
import { HomeHouse, HOUSE_WINDOWS, PIECE_COUNT, popAt } from "./homeHouse";
import { DecorGrid, magnet } from "./homeDecorator";
import { plantFeet, treadHeight } from "./footing";
import { KitchenService, SEATS, TABLES } from "./sites/kitchenService";
import { isHome } from "./sites/homes";
import { isUpper } from "./sites/upstairs";
import { GAMES_HOSTS, PASSPORT, SHELF_PAGE, SHELVES } from "./sites/gamesHouse";
import { BRIGADE, BrigadeBook, brigadeSpot, GEAR, type GearId } from "./brigade";
import { BUS_STOPS, hasBus, readWays, wayGoals, wayName, type WayTo } from "./sites/wayfinding";
import { ARRIVAL, type Beat, BRIEFING, CAPTAIN, DEBRIEF, reach, STATION } from "./story";
import { TapWalk } from "./tapWalk";
import { FRIEND_GIFTS, FriendBook, keepsakeId, TALKS } from "./friends";
import { ALL_COINS, firstSteps, STEP_COINS, STEPS, type Step, type StepId } from "./firstSteps";
import { Ladder, tallyOf } from "./arcade/ladder";
import { type Sitter, sittersOf } from "./sites/sitters";
import { HOME_GUEST_SPOT, HOME_PLANS, homeGuest, turned } from "./homeLevel";
import { generateLodgeLevel, LODGE_FOLK, lodgeName } from "./lodgeLevel";
import { generateScenarioLevel } from "./scenarioLevel";
import { groundPatches, groundRandom, SurfaceMap } from "./surfaces";
import { riverRibbon } from "./river";
import { Wildlife } from "./wildlife";
import { ForestParty, partyPosts, partySpot } from "./forestParty";
import { faunaKind, type FaunaKind } from "./chileFauna";
import { buildFloraSign, FloraBook, type FloraId, floraKind } from "./nativeFlora";
import { FaunaBook, faunaGround, FaunaLife, faunaPlaces, type FaunaSpot, placeFauna } from "./faunaLife";
import { buildAndes, dimAndes } from "./andes";
import { biomeOf } from "./biomes";
import { liftAt, seat, setRelief, sink, standAt, terrain, withRelief } from "./look/relief";
import { AncientSky } from "./ancientSky";
import { nookAt, type FolkTheme } from "./folkMusic";
import { CoinBag, fireCoins, paysCoins } from "./casino";
import { CoinFx } from "./coinFx";
import { amount, findOffer, medal, MEDALS, offersOf, Purse, TOKENS, TOKEN_IDS, tokensOf, type TokenId } from "./tokens";
import { buildPin } from "./pins";
import { agenda, type JobEvent } from "./agenda";
import { ESTATES, estateById, estateOf, estates, type Estate } from "./estate";
import { hangPaper } from "./homeFurniture";
import { BOTTLES, coinsText, findBottle, findSuit, RACKS, SUITS, wardrobe, type Rack } from "./wardrobe";
import { NatureGuide } from "./natureGuide";
import { Sighting } from "./sighting";
import { ANCIENT_FOLK, ANYA_LEAVE, ANYA_NO, ANYA_WITH, ANYA_YES, LOLA_HELLO, LOLA_JOIN, LOLA_LEAVE, LOLA_WITH, TRAIL_FOLK, type NatureTopic } from "./natureLines";
import { CAMP_RIVER, lakeDisc, Stream, type Waterway } from "./waterways";
import { buildWildGround, GIANT_KINDS, Giants, paintLayer } from "./wildFurniture";
import { actionAnswers, answeredAction, gatherThings, type Prompt, spotOwner, thingAt } from "./interact";
import { dressOptions, type OptionKind } from "./optionKinds";
import { ASK, CANOE } from "./interactText";
import { ANCIENT_RING, ANCIENT_SPOTS, GARDEN_HOST, generateAncientLevel, TRAIL_RING, TRAIL_SPOTS, type WildFolk, type WildKind, type WildMap } from "./wildPlaces";
import { PROOF_TALK, ProofBook } from "./proofs";
import { STATIONS } from "./arcade/metro";
/** Paradas del bus de la playa. */
import { PAD_TYPES } from "./sites/downtownFurniture";
import { BEYOND, hedgeRuns, longerGround } from "./sites/beyond";
import { Drill, DRILL_FINE, DRILL_MEDALS, DRILL_POINTS, DrillBook, drillMedal, DRILLS } from "./drill";
import { answersOf, buildRiser, faultOf, RISER_NAMES, risersOf, Visit, visitSeed, type RiserKind } from "./visit";
import { ROOF } from "./arcade/vista";
import { gateFront } from "./sites/metroGate";
import { Coast, shoreAt } from "./coast";
import { openWater, WaterPlay } from "./waterPlay";
import { Nudge, type Invite } from "./nudge";
import { Coach } from "./coach";
import { Expedition, ExpeditionBook, TREK_SUITS, TREK_ZONES, TREKS, trekHow, trekLabel, type TrekKind } from "./expeditions";
import { ARCADE_NAMES, SEA_GAMES, DATA_GAMES, FOUNDRY_GAMES, GAS_GAMES, KITCHEN_GAMES, GAZED, GUIDED, openArcade, type Arcade, type ArcadeId } from "./arcade";
import { buildStatue, shownStatues, statueTier } from "./haloStatues";
import { altarSlot, blossom } from "./trailFurniture";
import { SeeThrough } from "./seeThrough";
import { cameraTop, Ceiling } from "./ceiling";
import { SnapCam } from "./snapCam";
import { PhotoCall } from "./posing";
import { signAlpha, ViewCam, type ViewMode } from "./viewCam";
import { findPerches, perchAt } from "./perch";
import { clashes, isFree, isSeated } from "./seating";
import { Veil } from "./veil";
import { COMPANION_GAMES, RELIC_BACK, RELIC_DONE, RELIC_INTRO, RELIC_MEET, RELIC_STOP, RELIC_TOOLS, FLORA_COSPLAY, FLORA_HELLO, FLORA_LIFE, GARDEN, GARDEN_AGAIN, GARDEN_LEFT, GARDEN_MEET, GARDEN_STOP, GARDEN_TOOLS, HALO_LORE, NEED_GUIDE, RANGER_AFTER, RANGER_AGAIN, RANGER_ASK, RANGER_HELLO, RANGER_LIFE, TIER_DONE } from "./trailLines";
import { Gyro, Lean } from "./gyro";
import { tierJustDone, TrailQuests } from "./trailQuests";
import { keepBest, loadTrail, storeTrail } from "./trailSave";
import { CampLife, type ActivityHud, type CampSpot, type CampSpotKind } from "./campActivities";
import { BOMBERO_CHAT, CAMPER_MORE, CAMPER_NIGHT, INSTRUCTOR_CHAT, KID_MORE, OFFICE_MORE, RESCUE_MORE, SCENE_NAMES } from "./moreLines";

export type EnginePhase = "menu" | "playing" | "floorclear" | "gameover";

export interface FireHud {
  x: number;
  z: number;
  hp: number;
  fireType: FireType;
}

export interface TutorialHud {
  room: number;
  total: number;
  fireType: FireType;
  speaker: string;
  message: string;
  /** Caracteres visibles del mensaje (el texto aparece poco a poco). */
  revealed: number;
  page: number;
  pages: number;
  canAdvance: boolean;
  phase: "talk" | "choose" | "guide" | "done";
  done: boolean;
}

export interface ScenarioDialogueOption {
  id: string;
  label: string;
  /** Qué implica: decide icono, color y orden. Lo pone `dressOptions`. */
  kind?: OptionKind;
}

/** Conversación en curso. La misma para oficina, tutorial, bosque y casona. */
export interface DialogueHud {
  speaker: string;
  /** Oficio o cargo, bajo el nombre. */
  role: string;
  /** Color de la etiqueta del nombre. */
  tone: string;
  /** Página visible y caracteres ya escritos. */
  text: string;
  revealed: number;
  page: number;
  pages: number;
  /** Respuestas, solo con la última página completa. */
  options: ScenarioDialogueOption[] | null;
  cursor: number;
}

export interface DuelHud {
  rival: string;
  level: string;
  fires: number;
  rabbits: number;
  me: { fires: number; rabbits: number };
  them: { fires: number; rabbits: number };
  /** Segundos para empezar, o 0 si ya se juega. */
  countdown: number;
}

export interface DuelResult {
  won: boolean;
  levelId: string;
  level: string;
  rival: string;
  time: number;
  fires: number;
  rabbits: number;
  me: { fires: number; rabbits: number };
  them: { fires: number; rabbits: number };
  reward: number;
}

export interface ScenarioHelper {
  rig: RabbitRig;
  x: number;
  z: number;
  facing: number;
  holeX: number;
  holeZ: number;
  targetX: number;
  targetZ: number;
  fireId: string;
  phase: "open" | "rise" | "toFire" | "spray" | "return" | "sink" | "close";
  timer: number;
  seed: number;
  hole: THREE.Group;
}

export interface ScenarioHud {
  /** Hora, clima y cómo está la zona. */
  sky: { clock: string; part: string; date: string; id: WeatherId; name: string; tip: string; fire: number; water: number; waterWord: string; litter: number };
  id: ScenarioId;
  name: string;
  time: number;
  intensity: number;
  calmed: number;
  maxRabbits: number;
  extinguisher: ExtinguisherType;
  fireType: FireType;
  maxFires: number;
  /** Oleadas superadas. */
  wave: number;
  /** Hay una oleada en curso. */
  waveActive: boolean;
  /** Focos de la oleada actual que faltan por salir. */
  remaining: number;
  /** Focos ardiendo ahora mismo. */
  activeFires: number;
  /** Puntos canjeables en el instructor. */
  points: number;
  /** Nivel de la mejora Control Contra Focos. */
  upgradeLevel: number;
  upgradeMax: number;
  /** Coste del siguiente nivel, o null si ya está al máximo. */
  upgradeCost: number | null;
  duel: DuelHud | null;
  /** Dentro de la casona de Anya. */
  indoors: boolean;
  /** Mapa de trabajo, con riesgos que corregir. */
  site: boolean;
  /** Peligro propio del mapa que pide actuar ya. */
  alert: string | null;
  /** Nombre de la carpa en la que se está. */
  tent?: string | null;
  /** Encargo en marcha en el sendero. */
  quest?: string | null;
  /** Sendero o bosque antiguo; null en el campamento y bajo techo. */
  wild: WildKind | null;
  /** Quién acompaña: cambia el icono. */
  companionKind: HelperKind | null;
  /** Quién acompaña al jugador, si alguien lo hace. */
  companion: string | null;
  /** Se acabó el tiempo y los conejos bomberos están apagando los focos. */
  timedOut: boolean;
}

/** Segundos quieto en un piso despejado antes de que se abra el agujero. */
const HOLE_AFTER = 60;
export type PromptKind = "rescue" | "debris" | "stairs" | "cheese" | "talk" | "exit" | "door" | "camp" | "office" | "quest";

export interface HudState {
  floor: number;
  score: number;
  activeFires: number;
  initialFires: number;
  npcTotal: number;
  npcRescued: number;
  panic: number;
  spreadRemaining: number;
  spreadTotal: number;
  playerX: number;
  playerZ: number;
  fires: FireHud[];
  npcs: Array<{ x: number; z: number; state: "panic" | "walk" | "safe" }>;
  cleared: boolean;
  nearHeat: boolean;
  spraying: boolean;
  targetLocked: boolean;
  promptKind: PromptKind | null;
  /** Qué rato libre ofrece el sitio, si promptKind es "camp". */
  promptCamp: CampSpotKind | null;
  /** Nombre de con quién se hablaría, o a dónde lleva la puerta. */
  promptLabel: string | null;
  /** Qué haría el botón de cambio, si hay más de una cosa a mano. */
  promptAlt: string | null;
  /** Vuelo de presentación en marcha. */
  flight: FlightKind | "ending" | null;
  /** Rótulo de la escena final de un mapa, si es lo que se ve. */
  ending: EndingHud | null;
  promptAt: { x: number; z: number } | null;
  streak: number;
  hint: string;
  stairs: { x: number; z: number };
  elapsed: number;
  extinguisher: ExtinguisherType;
  /** Lleva la pala de Flora en vez del extintor. */
  shovel: boolean;
  targetType: FireType | null;
  nearExtinguisher: boolean;
  tutorial: TutorialHud | null;
  scenario: ScenarioHud | null;
  dialogue: DialogueHud | null;
  activity: ActivityHud | null;
  /** Qué golosina busca este personaje. */
  treat: HeroKind;
  /** El turno ya no cuenta para los récords. */
  xUsed: boolean;
  /** Lo que se lleva en el bolsillo, y las frutas sueltas. */
  bag: string[];
  fruit: number;
  /** Mapa de Lola: dónde está cada quien. Sin él, los segundos de paseo que faltan. */
  folk: Array<{ name: string; x: number; z: number; fur: string; mark: string; species: string }> | null;
  lolaLeft: number;
  /** Mantas con algo servido; `muted` es que se quitó su aviso desde el mapa. */
  picnics: Array<{ id: string; x: number; z: number; muted: boolean }>;
  /** Adónde lleva el encargo en marcha. */
  goal: { x: number; z: number } | null;
  /** Qué hay que hacer ahora, en una frase. */
  goalName: string | null;
  /** Hacia dónde va el cuerpo y hacia dónde mira la cámara. */
  playerFacing: number;
  viewFacing: number;
  /** Personajes que importan: siempre salen en el mapa. */
  people: KeyFolk[];
  /** Señal puesta por quien juega en el mapa, y el camino hasta ella. */
  waypoint: Waypoint | null;
  /** Paso del curso «Primeros pasos», si está en marcha. */
  lesson: { id: StepId; n: number; total: number; title: string; text: string; /** Hay a dónde llevar. */ lead: boolean } | null;
  /** Emblemas ganados. */
  tokens: Array<{ id: TokenId; count: number }>;
  /** Monedas del casino; null donde no pintan nada. */
  coins: number | null;
  /** Qué falta en este piso, durante la visita de mantenimiento. */
  visit?: string | null;
}

/** `mission`: tiene algo que pedir. `active`: su encargo está en marcha. `mate`: te acompaña. `guide`: ayuda o enseña. `trade`: juega o cambia. */
export interface KeyFolk { name: string; role: "mission" | "active" | "mate" | "guide" | "trade"; note: string; x: number; z: number; fur: string; mark: string; species: string }
export interface Waypoint { name: string; x: number; z: number; path: Array<{ x: number; z: number }> }
/** Lo que sale de la cámara, sin revelar. */
export interface Snapshot { shot: HTMLCanvasElement; caption: string; place: string; species?: number }

export interface LevelInfo {
  floor: number;
  rooms: Array<{ id: number; name: string; x0: number; x1: number; z0: number; z1: number; rug: string; hall?: true }>;
  walls: WallDef[];
  portals: PortalDef[];
  obstacles: Rect[];
  debris: Rect[];
  stations: Array<{ x: number; z: number; room: number; extinguisher: ExtinguisherType }>;
  layoutName: string;
  npcSpots: Array<{ id: string; roomId: number; x: number; z: number }>;
  stairs: { x: number; z: number };
  width: number;
  depth: number;
  /** Centro del plano, si no es el origen (laboratorio secreto). */
  centerZ?: number;
  /** Ríos y nombres de zona, en los mapas grandes al aire libre. */
  waters?: Array<{ width: number; points: Array<{ x: number; z: number }> }>;
  landmarks?: ReadonlyArray<{ name: string; x: number; z: number }>;
  trails?: ReadonlyArray<ReadonlyArray<readonly [number, number]>>;
  /** Recinto, carretera y plazas, en los mapas con alrededores. */
  paved?: ReadonlyArray<{ x: number; z: number; w: number; d: number }>;
  /** Actividades y sitios con su icono. */
  marks?: MapMark[];
  /** Techos, calles y árboles, para dibujar el lugar y no solo sus puntos. */
  plan?: MapPlan;
  /** Mapa de trabajo: las salas del plano son sus zonas. */
  zoned?: boolean;
}

type FloatKind = "score" | "danger" | "info" | "clear";

export interface FloorClearInfo {
  floor: number;
  nextFloor: number;
  score: number;
  bonus: number;
  time: number;
  extinguished: number;
}

export interface GameOverInfo {
  score: number;
  floor: number;
  extinguished: number;
  cause: string;
  /** Qué probar la próxima vez. */
  advice?: string;
  /** Presente solo en una partida de supervivencia. */
  scenario?: {
    id: ScenarioId;
    name: string;
    time: number;
    calmed: number;
    intensity: number;
    waves: number;
    points: number;
    upgrade: number;
  };
}

export interface EngineCallbacks {
  onHud: (hud: HudState) => void;
  onLevel: (level: LevelInfo) => void;
  onToast: (message: string, kind: "fire" | "good" | "info") => void;
  onPhoto: (photo: Snapshot) => void;
  onFloorClear: (info: FloorClearInfo) => void;
  onGameOver: (info: GameOverInfo) => void;
  onTutorialDone: () => void;
  onTutorialFall: () => void;
  /** Cayó por el agujero tras quedarse quieto en un piso despejado. La partida ya está guardada. */
  onRabbitHole: () => void;
  /** Buu se marchó atravesando el muro después de hacerle caso. */
  onBuuGone: () => void;
  /** El jugador salió del modo Forestal por la carpa EXIT. */
  onScenarioExit: (info: GameOverInfo) => void;
  /** Se baja del Metro en otra estación. */
  /** `info` falta al salir de la visita: no hay partida que anotar. */
  onTravel?: (station: string, info?: GameOverInfo) => void;
  onCheckpoint: (save: RunSave | null) => void;
  /** El motor aligera la ambientación por su cuenta. */
  onAmbience: (prefs: Ambience) => void;
  onAutoPause: () => void;
  onDuelEnd: (result: DuelResult) => void;
  /** Algo se ganó en el sendero: un personaje o un traje. */
  onUnlock: (id: HeroId) => void;
  /** El terrario de la casona abre la lista de minijuegos. */
  onTerrarium?: () => void;
}

type NpcState = "panic" | "walk" | "safe";
interface GameNpc {
  /** Sentado: hacia dónde mira su asiento. */
  seat?: number;
  /** Con las patas en la faena, de vuelta en su puesto. */
  busy?: boolean;
  /** Cabra despreocupada: ni teme al fuego ni hay que calmarla. */
  carefree?: boolean;
  smoker?: boolean;
  id: string;
  spot: SpawnPoint;
  rig: RabbitRig;
  x: number;
  z: number;
  facing: number;
  vx: number;
  vz: number;
  state: NpcState;
  path: Array<{ x: number; z: number }>;
  pathCursor: number;
  button: number;
  blink: number;
  panicSign: THREE.Sprite;
  /** Moneda sobre la cabeza: propone actividades. */
  coin: THREE.Sprite | null;
  seed: number;
  stuckTimer: number;
  lastX: number;
  lastZ: number;
  /** Órbita de baile alrededor de la escalera cuando ya está a salvo. */
  safeAngle: number;
  safeRadius: number;
  safeSpeed: number;
  safeDir: number;
  safePause: number;
  safeMove: number;
  /** Personaje del centro seguro (null en conejos nerviosos). */
  role: ScenarioRabbitRole | null;
  name: string;
  homeX: number;
  homeZ: number;
  homeRadius: number;
  /** Personalidad de los conejos campistas (índice en CAMPER_TRAITS). */
  camperTrait?: number;
  /** Frase de agradecimiento al calmarlo (oficinistas). */
  thanks?: string;
  /** Oficio que se muestra al hablar, y lo que cuenta ya a salvo. */
  job?: string;
  lines?: string[];
  /** Altura sobre el suelo: bancos, canoa y torres. */
  y?: number;
  /** Farolillo de luciérnagas, solo de noche. */
  lantern?: THREE.Group;
  /** Gestos y manías, y el recado que tenga entre manos. */
  habit?: Habit;
  /** Faena de su oficio, si la tiene. */
  trade?: Trade | null;
  /** Vecino que va y viene, y que acompaña si se le pide. */
  roams?: boolean;
  errand?: Errand | null;
  errandWait?: number;
  /** Tarea en el fondo de la portada. */
  menu?: MenuActor;
}

interface DebrisEntity {
  id: string;
  x: number;
  z: number;
  w: number;
  d: number;
  progress: number;
  cleared: boolean;
  group: THREE.Group;
  thud: number;
}

interface CheeseEntity {
  id: string;
  x: number;
  y: number;
  z: number;
  baseY: number;
  eaten: boolean;
  progress: number;
  nibble: number;
  bob: number;
  group: THREE.Group;
  glow: THREE.Mesh;
  glowMat: THREE.MeshBasicMaterial;
}

/** Dentro del Forestal: el campamento o uno de sus interiores. */
/** Los juegos que propone cada vecino de un mapa de trabajo. */
const COIN_HOW = "Las monedas salen de apagar focos, cuidar cada zona y jugar bien.";
/** Salas con acabados nobles, como los pisos altos del edificio. */
const ELEGANT: ReadonlySet<string> = new Set(["joyeria", "miralagos", "propiedades"]);
/** A quién buscar en el Forestal, y para qué. */
const FOREST_KEY: Record<string, readonly [KeyFolk["role"], string]> = {
  Nickolai: ["guide", "Bombero: enseña y acompaña"], Lola: ["mission", "Fotos de aves y paseos"], Flora: ["mission", "Tallas del Halo y jardinería"],
  Encino: ["mission", "Cuidado del sendero"], "Caléndula": ["mission", "Rescate de bichitos"],
};
const SITE_OFFERS: Record<string, readonly ArcadeId[]> = { Totora: ["stream"], Salmuera: ["stream"], "Cáscara": ["sort"], Compuerta: ["stream"], Cometa: ["stars"], "Bidón": ["kart", "fuel", "spill"], Chispita: ["kart", "unload", "tires", "wash"], "Bruno Osorio": ["frenzy", "rush", "pizza"], Canela: ["stack", "chop"], "Tizón": ["pans", "hood"], "Juan Chonguito": ["frenzy", "tray"], Tronco: ["maze", "wires"], Clavija: ["breakers", "thermal"], Escarcha: ["air"], Fragua: ["forge", "cast"], Limadura: ["crane", "powder"], Hebilla: ["dress"], Remanso: ["stream"],
  "Doña Pista": ["kart", "tires", "lanes"], "Doña Frazada": ["hide", "pairs"], "Ocho Bits": ["sonic", "castle", "slug", "jumper"], Soldadura: ["wires", "sort", "pet"], Vainilla: ["cafe", "sweets"], "Don Ají": ["bento", "pantry", "burger"], Remache: ["dress", "bridge"], Filigrana: ["blocks", "pairs", "sweets"],
  "Doctora Nébula": ["slug", "maze"], Mechero: ["blocks", "sums", "sweets"], Probeta: ["pairs", "stars"], "Don Traspié": ["tour", "bridge"], "Mamá Pelusa": ["pet", "hide"], Brinco: ["dash", "lanes"], "Pompón": ["pantry"], Zarza: ["stream"],
  Trueno: ["gym", "swim", "pingpong"], Canelita: ["cafe", "coffee", "cocoa"], "Orégano": ["pizza", "chop"], Quesillo: ["burger", "dogs", "stack"], Espumita: ["pairs", "sort"], "Pétalo": ["bees", "jumper"], Quilate: ["sweets"], Chicharra: ["pet", "tour", "thermal"], Tuerca: ["tires", "kart"], Lag: ["sonic", "castle", "slug", "bridge", "dash"], "Capitana Raulí": ["talk19", "dress"],
  "Doña Clave": ["piano"], "Doctora Matico": ["lanes"], "Don Cerrojo": ["hide"], "Profe Tiza": ["sums", "english"], "Señorita Tomo": ["words"], "Doña Etiqueta": ["pantry"], Umi: ["sushi", "bento", "matcha"], Palomita: ["brawl", "dune", "saber", "chase", "braid", "jumper"], Dedal: ["dress"], Cromo: ["wash", "kart"], "Maestro Roble": ["blocks"], "Capitán Arrayán": ["flag", "talk33"],
  "Doña Latita": ["belt", "sort"], "Tito Cartón": ["belt", "sort"], "Don Cristal": ["drops", "stream"], "Doña Cochayuyo": ["nets", "chop"], "Tío Boya": ["nets", "tides"], Contramaestre: ["blocks", "nets"], Guinche: ["crane"],
  "Neón": ["quarter", "wash"], Turbina: ["quarter", "kart"], "Don Bujía": ["quarter", "tires"], "Maestro Long": ["royale", "cup", "squad"], "Abuela Mei": ["pairs", "sweets"], Pompa: ["crane", "sweets"], "Quínoa": ["bento", "chop", "pantry"], "Señor Caldo": ["sushi", "chop"],
  Marraqueta: ["stack", "cocoa"], Boldina: ["lanes"], Perinola: ["blocks", "dash"], Rulo: ["dress"], Estampilla: ["words", "pairs"], Caserita: ["pantry", "chop"], Bambalina: ["hide", "dress"], "Doctor Patita": ["pet"] };
/** `site`: un mapa de trabajo, sin nada de lo que solo hay en el campamento. */
type Place = "camp" | "cabin" | "tent" | "ancient" | "site";

/** Una de las cosas que se pueden hacer donde está el jugador. */
/** De noche alumbran: alto de la luz, ancho del charco y fuerza. */
const NIGHT_LAMPS: Partial<Record<FurnitureDef["kind"], readonly [number, number, number]>> = {
  lamp: [1.15, 3.4, 1], post: [3.1, 4.4, 1], busstop: [1.9, 3.6, 0.9], metro: [2, 4, 1], stall: [1.7, 3, 0.8], coffeebar: [1.6, 3.2, 0.9], canopy: [2.4, 5, 0.8], lighthouse: [3.4, 6, 1], streetpiano: [1.6, 3, 0.8], signpost: [1.4, 2.2, 0.55], birdhouse: [1.2, 1.6, 0.4],
};
/** Globo sobre lo que se puede tocar: dibujo según lo que pasará. */
const BUBBLES: Partial<Record<PromptKind, string>> = { talk: "•••", rescue: "♥", debris: "!", stairs: "↑", exit: "↩", door: "↪", cheese: "♨" };
interface PromptOption extends Prompt {
  /** Null: cambiar de extintor, que la interfaz ya sabe pintar. */
  kind: PromptKind | null;
  target: { x: number; z: number };
  verb?: Verb;
  npc?: GameNpc;
  debris?: DebrisEntity;
  cheese?: CheeseEntity;
  camp?: CampSpot;
  office?: OfficeSpot;
  actions?: readonly PromptOption[];
}

interface Collider {
  x: number;
  z: number;
  w: number;
  d: number;
}

interface ActiveFire {
  id: string;
  spawn: SpawnPoint;
  fireType: FireType;
  hp: number;
  maxHp: number;
  age: number;
  dying: number;
  hit: number;
  seed: number;
  smokeAcc: number;
  emberAcc: number;
}

interface Puddle {
  x: number;
  z: number;
  r: number;
  target: number;
  life: number;
  seed: number;
  color: number;
}

interface Ripple {
  x: number;
  z: number;
  y?: number;
  age: number;
  size: number;
}

interface Scorch {
  x: number;
  z: number;
  r: number;
  seed: number;
  type: "water" | "powder" | "co2" | "foam" | "dust" | "wetChemical" | "steam";
}

const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const EXTINGUISHER_SFX_MAP: Record<ExtinguisherType, ExtinguisherSfx> = {
  A: "water", B: "foam", ABC: "powder", BC: "co2", D: "metal-dust", K: "wet-chemical", X: "powder",
};
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Nombres y personalidades de los conejos campistas. */
/** Oficio de cada campista: el de CAMPER_CAST[i] es CAMPER_TRAITS[(i * 3 + 1) % 8]. */
const CAMPER_TRAITS: string[][] = [
  [
    "¡Hola, soy senderista! Conozco cada sendero de este bosque, hasta los que no están en el mapa.",
    "Los tres puentes de madera cruzan el río; los de cuerda de los extremos son para valientes con prisa.",
    "Si subes al norte por el camino central llegas al claro de tiro con arco. Apunta al círculo amarillo, no a mí.",
    "Antes de una caminata larga reviso mis botas, mi cantimplora y que nadie haya dejado brasas encendidas.",
  ],
  [
    "¡Soy el cocinero del campamento! El asador del centro es mi territorio sagrado.",
    "Una zanahoria asada con un toque de hierbas es el mejor premio después de una oleada de focos.",
    "Las mesas de picnic del centro tienen sitio para todos. Menos para el que deja la fogata encendida.",
    "Para encender el asador usa poca leña y mira que no quede ninguna llama cuando terminemos de comer.",
  ],
  [
    "¡Pío, soy el bromista del grupo! ¿Quieres oír un chiste? ¿Qué le dijo un extintor a un fuego? ¡Nos vemos en la próxima!",
    "A los niños campistas les encanta esconderme las paletas. Un día las encontraré todas... o no.",
    "Me encanta esconderme detrás de los arcos y saludar cuando pasa alguien. Nunca falla el susto.",
    "Si ves una pelota rodando por el centro, probablemente la pateé yo. Bueno, la pateé dos veces.",
  ],
  [
    "Eh... hola. Soy un poco tímido, pero me encanta charlar cuando hay calma en el campamento.",
    "Prefiero las canoas junto al río: allí el agua suena raro y se está muy tranquilo.",
    "A veces me quedo mirando las cañas de pescar sin moverme. Creo que los peces me tienen miedo.",
    "Cuando hay una oleada de focos me escondo en el centro. No es cobardía, es estrategia.",
  ],
  [
    "Soy la polilla de los libros... digo, el conejo lector. Aprendo mucho en el colegio, aunque sea aburrido.",
    "Los carteles de los arcos dicen CAMPAMENTO. Antes decían otra cosa, pero nadie se acuerda.",
    "El Conejo Instructor habla mucho y sabe mucho. Escúchalo cuando anuncie una oleada.",
    "Si alguna vez te pierdes, busca la casona de madera del centro. Es el edificio más grande del claro.",
  ],
  [
    "Mmm... ¿qué? Ah, perdona, me quedé dormido junto al tronco. ¡Soy el dormilón oficial!",
    "Las mejores siestas del bosque se echan en la orilla del río, con el sol en la panza.",
    "Una vez me dormí tanto que me taparon con una manta... y era una lona de la carpa de bomberos.",
    "Si me ves quieto en un picnic, no estoy pensando: estoy echando la siesta de después de comer.",
  ],
  [
    "¡Soy músico! Toco los troncos del centro como si fueran tambores. Los conejos pequeños bailan.",
    "El río lleva el ritmo de todo el campamento: shhh, shhh, shhh. Suena a canción de cuna.",
    "Cuando suena la campana de una oleada, toco más fuerte para que nadie se asuste.",
    "En las fogatas de las zonas de acampada cantamos canciones de bomberos. La letra casi siempre es correcta.",
  ],
  [
    "Soy pintor. Me encanta dibujar los pinos del borde: ahora son más bajos y caben en mi cuaderno.",
    "Si ves una diana de tiro con arco con el centro amarillo, el que pintó los círculos fui yo.",
    "Las canoas junto al río tienen el color exacto de la madera vieja. ¡Me costó tres intentos conseguirlo!",
    "El centro del campamento es mi lienzo favorito: piedra, madera, flores y conejos por todas partes.",
  ],
];

/** Color de la etiqueta del nombre: el de su ropa, si el texto blanco se lee encima. */
function nameTone(look: RabbitLook): string {
  const light = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  };
  return [look.cloth, look.trim, look.headColor, look.mark].find((color) => light(color) < 0.6) ?? "#4f7f5e";
}

/** Cargo que se lee bajo el nombre al hablar. */
const ROLE_TITLES: Record<ScenarioRabbitRole | "campista", string> = {
  bombero: "Bombero del campamento", rescatista: "Primeros auxilios", instructor: "Jefe de oleadas", nino: "Peque campista",
  zorro: "Zorro bombero", lider: "Líder Campista", campista: "Campista", paseante: "De paseo",
};

/** Quién puede acompañar en el Forestal. De uno en uno. */
export type HelperKind = "fox" | "lola" | "anya";
interface Helper { kind: HelperKind; ally: FoxAlly; npc: GameNpc; kit: ReturnType<typeof equipFirefighter> | null; accum: number }
/** Lola tiene su propio papel: no se cuenta entre quienes van y vienen. */
const CAMPERS = CAMPER_CAST.map((_, i) => i).filter((i) => CAMPER_CAST[i].name !== "Lola");
/** Rincones por los que deambula Lola, uno distinto cada poco. */
const LOLA_HAUNTS = [{ x: 9.5, z: 3 }, { x: 12, z: 12 }, { x: 0, z: 14 }, { x: -12, z: 12 }, { x: -13, z: 2 }, { x: 19, z: 2 }];

const MAX_FIRES = 12;
/** Donde juegan los niños de las pistolas de agua. */
const WATER_SPOT = { x: -2.6, z: 3.4 };
/** Tecla para cambiar entre varias interacciones. */
export const SWAP_KEY = "KeyQ";
const MAX_CHEESES = 3;
const CHEESE_RANGE = 2.0;
/** Segundos que dura el salto de un arroyo. */
const LEAP_TIME = 0.55;
const WALL_H = 1.0;
/** Mantas, colchas, canchas y carpas: las losas de los caminos llegan a 0,1 de alto y las tapaban. */
/** Cómo llama el bombero a cada extintor y para qué lo recomienda. */
const AGENT_NAMES: Record<ExtinguisherType, string> = { A: "Agua", B: "Espuma", ABC: "Polvo", BC: "CO₂", D: "Polvo especial", K: "Acetato", X: "Tipo X" };
const AGENT_TIPS: Record<ExtinguisherType, string> = {
  A: "El agua es lo mejor para la madera.",
  B: "La espuma tapa el combustible y corta los vapores.",
  ABC: "El polvo ABC apaga madera, líquidos y eléctrico.",
  BC: "El CO₂ no conduce la electricidad ni moja. Ideal para tableros y neveras.",
  D: "Solo para metales. Se echa suave, sin levantar la viruta.",
  K: "Para aceite de cocina, y siempre con el fogón apagado.",
  X: "¡El Tipo X lo apaga todo! Cuídalo mucho.",
};
const FLAT_KINDS: ReadonlySet<string> = new Set(["blanket", "quilt", "court", "tent", "cabin", "lodge", "snailtrack", "plot"]);
const FLAT_LIFT = 0.06;
/** Entre una losa pintada y la de debajo: menos, y de lejos parpadean. */
const LAYER = 0.0046;
const GRAVITY = -9.5;
/** Distancia (m) a la que dejan de oírse los pasos ajenos y el fuego. */
const STEP_HEARING = 2.4;
const FIRE_HEARING = 3.6;

/** Tiempo para el siguiente foco según cuántos focos hay: 1 → 75 s, 10 o más → 10 s. */
export function spreadDelayForFireCount(count: number): number {
  if (count <= 1) return 75;
  if (count >= 10) return 10;
  return 75 - ((count - 1) * (75 - 10)) / 9;
}

/** Qué arroja cada extintor: líquido (gotas), polvo (nube) o gas (solo niebla). */
function sprayAgent(type: ExtinguisherType): "liquid" | "powder" | "gas" {
  if (type === "A" || type === "B" || type === "K") return "liquid";
  if (type === "BC") return "gas";
  return "powder";
}

/** Colores de gota según el agente líquido. */
function liquidDropColors(type: ExtinguisherType): [number, number] {
  if (type === "B") return [0xe8f4f8, 0xd4edf5];
  if (type === "K") return [0xffd9b5, 0xffe7cc];
  return [0xe9fbff, 0xbfe8f2];
}

const FLAME_SVG =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12.4 2.8c.9 4-2 5.3-2 7.5 0 1.4 1 2.4 2.3 2.4 1.7 0 2.6-1.5 2.5-3.2 2.1 1.7 3.3 4.3 3.3 6.6A6.5 6.5 0 0 1 12 22.5a6.5 6.5 0 0 1-6.5-6.4c0-4.9 4.6-7.4 6.9-13.3Z"/></svg>';
/** Huella: hay algo de campo por allí. */
const BASKET_SVG = `<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M3.5 11h17l-2.2 9H5.7z" fill="#e3b06a"/><path d="M6.5 11C6.5 1.6 17.5 1.6 17.5 11M9.5 11v9M14.5 11v9"/></svg>`;
const WAY_SVG = `<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 21V4"/><path d="M6 4.500h12l-3 4 3 4H6" fill="currentColor"/></svg>`;
const FIELD_SVG = `<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor"><ellipse cx="12" cy="16" rx="5" ry="4.2"/><circle cx="5.4" cy="11" r="2.2"/><circle cx="9.6" cy="6.6" r="2.3"/><circle cx="14.4" cy="6.6" r="2.3"/><circle cx="18.6" cy="11" r="2.2"/></svg>`;
const STAIRS_SVG =
  '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3 20.5h5v-4h4.5v-4H17v-4h4"/><path d="M19 3.5v5h-5"/></svg>';

const dampSimple = (value: number, target: number, dt: number) => value + (target - value) * Math.min(1, dt * 3);

const easeOutBack = (x: number) => {
  const c1 = 1.9;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

/** Miradores con banca y telas del suelo: ahí sí se mira sentado. */
/** El cuerpo sentado baja unos centímetros respecto a los pies: se compensa para que descanse sobre la tabla y no dentro. */
const SEAT_RISE = 0.03;
const RESTS: ReadonlySet<string> = new Set(["lookout", "quilt", "beachspot", "blanket", "seat"]);

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.OrthographicCamera;
  private dirLight: THREE.DirectionalLight;
  private builder: Builder;
  private mobile: boolean;
  private raf = 0;
  private pacer = new FramePacer(performance.now());
  private resizeObserver: ResizeObserver | null = null;
  private resizePending = false;
  private disposed = false;

  private levelGroup = new THREE.Group();
  private actorsGroup = new THREE.Group();
  private levelDisposables: Array<{ dispose: () => void }> = [];
  private riverFlow: Array<{ mat: THREE.MeshBasicMaterial; speed: number }> = [];
  /** Guardabosques de cada mirador, con sus binoculares. */
  private rangers: Array<{ id: string; npc: GameNpc; tools: THREE.Group; facing: number }> = [];
  private towerFlags: Array<{ geometry: THREE.BufferGeometry; base: Float32Array; width: number }> = [];
  private camp: CampLife | null = null;
  private arcade: Arcade | null = null;
  private quests = new TrailQuests(loadTrail());
  /** Fruta, canastas y manteles: sigue igual al cambiar de sitio. */
  private larder = new Larder();
  /** Pasillo secreto del tutorial. */
  private lab: SecretLab | null = null;
  /** Aves, bichitos heridos y hormigas. */
  private field = new FieldWork(loadField());
  private kids: KidRange | null = null;
  /** Vecino que se ha apuntado a un pícnic o a un partido. */
  private guest: GameNpc | null = null;
  private tentFrom: Place = "camp";
  /** Sala desde la que se entró a una propiedad. */
  private tentWing: string | null = null;
  private gloom = 0;
  /** Humo, chispas y vapor de los pisos altos. */
  private mood: TowerMood | null = null;
  private promptSpot: CampSpot | null = null;
  private office: OfficeLife | null = null;
  private promptOffice: OfficeSpot | null = null;
  private promptOptions: PromptOption[] = [];
  /** Lo que alguien murmura cerca, sobre su cabeza. */
  private murmurs: Array<{ npc: GameNpc; el: HTMLDivElement; left: number }> = [];
  private hush = 0;
  /** Opción elegida con el botón de cambio; se olvida al alejarse. */
  private promptChoice: string | null = null;
  private balls: Balls | null = null;
  private flight: Flight | Ending | null = null;
  /** Reparto de la escena final y dónde estaba cada cual antes. */
  private cast: { marks: Map<GameNpc, Mark>; was: Map<GameNpc, Mark & { y?: number }>; hero: Mark; night: boolean; prize: HeroId } | null = null;
  /** Altura del suelo bajo los pies y salto a los troncos. */
  private stepY = 0;
  private stepV = 0;
  private grounded = true;
  /** Insistencia con el extintor equivocado, por foco. */
  private misuse = { fire: "", count: 0 };
  /** Barrera del laboratorio que ha nacido encima del jugador. */
  private gateOnPlayer = false;
  /** Tiempo quieto y tiempo remoloneando en un piso ya despejado. */
  private stillTime = 0;
  private lingerTime = 0;
  private buu: { npc: GameNpc; outX: number; outZ: number; age: number; leaving: boolean; talks: number } | null = null;
  private buuSeen = false;
  private night = false;
  /** Hora del cielo: la del reloj, salvo en el Edificio X y en los finales. */
  readonly day = new DayClock();
  private dayTick = 0;
  private skyPaint: SkyGradient | null = null;
  private readonly gaze = new Gaze();
  /** Los finales y la torre llevan su propia luz. */
  private get skyFree() { return !!this.scenarioId && !this.cast && !this.demo; }
  /** Calendario y clima: corren mientras se juega en la ciudad. */
  readonly climate = new Climate();
  /** Clima fijado a mano desde el menú de pruebas. */
  private skyForced: Weather | null = null;
  private skyFx: SkyFx | null = null;
  private culprit: Culprit | null = null;
  private skyTick = 0;
  /** Al aire libre y con el cielo del calendario. */
  private get underSky() { return this.skyFree && !this.indoors && !this.lit && !this.level.wing && this.place !== "ancient"; }
  get weather(): Weather { return this.skyForced ?? this.climate.weather(this.scenarioId ?? "centro"); }
  /** Cuánto corre el fuego ahora: bajo techo el clima no cuenta. */
  private get fireWeather() { return this.scenarioId && this.underSky ? this.weather.fire : 1; }
  debugWeather(id: WeatherId | null) { this.skyForced = id ? WEATHER[id] : null; this.skyFx?.aim(this.underSky ? this.weather : null, 0, true); this.applyLight(); this.emitHud(); }
  debugHours(hours: number) { this.climate.skip(hours); this.lastWeather = null; this.followClock(true); this.emitHud(); }
  private lastWeather: WeatherId | null = null;
  private updateSky(dt: number, running: boolean) {
    if (this.demo || !this.scenarioId) { if (this.skyFx) this.skyFx.group.visible = false; return; }
    if (running) {
      const turned = this.climate.tick(dt), sky = this.weather;
      if (sky.id !== this.lastWeather) {
        // Solo se avisa cuando de verdad cambia, y nunca encima de una charla.
        if (this.lastWeather && this.underSky && !this.inDialogue) this.callbacks.onToast(`${turned ? `${turned[0].toUpperCase()}${turned.slice(1)}: ` : ""}${sky.name.toLowerCase()}. ${sky.tip}`, sky.fire > 1.3 ? "fire" : "info");
        this.lastWeather = sky.id;
      }
      if ((this.skyTick -= dt) < 0) { this.skyTick = 5; this.climate.zone(this.scenarioId); this.tintWater(); }
      if (this.culprit && !this.culprit.update(dt, this.simTime)) { this.culprit.dispose(); this.culprit = null; }
    }
    const open = this.underSky;
    if (!open && !this.skyFx) return;
    if (!this.skyFx) { this.skyFx = new SkyFx(this.mobile); this.skyFx.aim(this.weather, 0, true); this.applyLight(); }
    const fx = this.skyFx; if (fx.group.parent !== this.scene) this.scene.add(fx.group);
    if (!open) { fx.group.visible = false; return; }
    if (fx.aim(this.weather, dt)) this.applyLight();
    fx.update(running ? dt : 0, this.player, this.weather.id === "tormenta" && running, () => audio.sfx("boom", 0.35));
  }
  setSkyClock(mode: SkyClock) { this.day.set(mode); this.followClock(true); }
  private skyHud() {
    const { now } = this.climate, zone = this.climate.zone(this.scenarioId!), real = this.day.mode === "game" ? now.hour : this.day.hour;
    return { clock: `${String(Math.floor(real)).padStart(2, "0")}:${String(Math.floor(real % 1 * 6) * 10).padStart(2, "0")}`, part: now.part, date: `${now.weekday}, día ${now.day} · ${now.season}`, id: this.weather.id, name: this.weather.name, tip: this.weather.tip, fire: this.weather.fire, water: Math.round(zone.water), waterWord: waterWord(zone.water), litter: Math.round(zone.litter * 100) };
  }
  /** Recoger y arreglar limpia la zona; dejarlo pasar la ensucia. */
  private tollZone(litter: number, water: number) { if (this.scenarioId) { this.climate.touch(this.scenarioId, litter, water); this.tintWater(); } }
  private followClock(now = false) {
    if (!now && performance.now() - this.dayTick < 4000) return;
    this.dayTick = performance.now();
    if (!this.skyFree) return;
    const turned = this.night !== this.day.night;
    this.night = this.day.night;
    this.applyLight();
    if (this.andes && (turned || this.andes.group.visible)) dimAndes(this.andes.group, this.night, this.day.light.low);
  }
  private hemiLight!: THREE.HemisphereLight;
  private ambientLight!: THREE.AmbientLight;
  /** Prado que llega al horizonte: solo se ve en primera persona. */
  private horizon: THREE.Mesh | null = null;
  private andes: ReturnType<typeof buildAndes> | null = null;
  private lanternParts: { frame: THREE.BufferGeometry; glass: THREE.BufferGeometry; wood: THREE.Material; light: THREE.Material } | null = null;
  /** Altura del jugador en la escalera. */
  private climbY = 0;
  private stairsArrow: THREE.Mesh | null = null;
  private stairsRing: THREE.Mesh | null = null;
  private stairsBeam: THREE.Mesh | null = null;
  private stairsMats: THREE.MeshBasicMaterial[] = [];

  private fx = new FxLayer(48, 150);
  private water: ParticlePool;
  private puffs: ParticlePool;
  /** Lo que responde el mundo al tocar algo. */
  private scenes: ScenePlayer;
  private embers: ParticlePool;
  private confetti: ParticlePool;

  private overlay: HTMLDivElement;
  private indicators: Array<{ el: HTMLDivElement; arrow: HTMLSpanElement }> = [];
  private stairsIndicator!: { el: HTMLDivElement; arrow: HTMLSpanElement };
  private wayIndicator!: { el: HTMLDivElement; arrow: HTMLSpanElement };
  private fieldIndicator!: { el: HTMLDivElement; arrow: HTMLSpanElement };
  private hpBar: HTMLDivElement;
  private hpFill: HTMLElement;
  private fireBadges: HTMLDivElement[] = [];
  private debrisBar: HTMLDivElement;
  private debrisFill: HTMLElement;
  private insets = { top: 120, bottom: 80, side: 18 };
  private level!: LevelDef;
  private colliders: Collider[] = [];
  private fires: ActiveFire[] = [];
  private dyingFires: ActiveFire[] = [];
  private puddles: Puddle[] = [];
  private ripples: Ripple[] = [];
  private scorches: Scorch[] = [];
  private npcs: GameNpc[] = [];
  private debris: DebrisEntity[] = [];
  private cheeses: CheeseEntity[] = [];
  private eatingCheese: CheeseEntity | null = null;
  private eatAnim = 0;
  private promptKind: PromptKind | null = null;
  private promptTarget: { x: number; z: number } | null = null;
  private promptDebris: DebrisEntity | null = null;
  private promptCheese: CheeseEntity | null = null;
  private interactHeld = false;
  /** Tecla de cambiar extintor, mientras se mantiene. */
  private swapHeld = false;
  /** Un toque más corto que un fotograma también cuenta. */
  private swapQueued = false;
  /** Extintor que se va a coger y segundos de botón que lleva. */
  private hold: { id: string; t: number } | null = null;
  /** A quien se está sacudiendo para que espabile. */
  private waking: { npc: GameNpc; t: number } | null = null;
  /** Calmados que se van corriendo de un mapa abierto; ya no cuentan para nada. */
  private leaving: Array<{ npc: GameNpc; left: number; way: number }> = [];
  /** Cambio de extintor a la vista: el viejo va al soporte y el nuevo, a la espalda. */
  private swapping: { t: number; x: number; z: number; models: [THREE.Object3D, THREE.Object3D]; placed: boolean } | null = null;
  private swapModels = new Map<ExtinguisherType, THREE.Object3D>();
  /** Tras completar algo hay que soltar antes de empezar otra cosa. */
  private holdSpent = false;
  private coinFx: CoinFx;
  private interactQueued = false;
  private pad: PadState = emptyPad();
  private padStale = false;
  private rescuedCount = 0;
  private promptNpc: GameNpc | null = null;
  private actionCooldown = 0;

  private rig: HeroRig;
  private heroId: HeroId = "cream";
  private get who() { return heroInfo(this.heroId).who; }
  /** Con el inspector abierto no hace falta dibujar el mundo. */
  suspended = false;
  private player = { x: 0, z: 0, vx: 0, vz: 0, facing: 0 };

  private pressedKeys = new Set<string>();
  private sprayHeld = false;
  private sprayButton = false;
  private virtualInput = { x: 0, y: 0 };
  private input = { x: 0, y: 0 };
  private tiltEnabled = false;
  private tilt = { x: 0, y: 0 };
  private tiltBase: { beta: number; gamma: number } | null = null;
  private tiltHandler: ((e: DeviceOrientationEvent) => void) | null = null;

  private phase: EnginePhase = "menu";
  private paused = false;
  private runId = "";
  private floorClearInfo: FloorClearInfo | null = null;
  private lastCheckpoint = 0;
  private demo = true;
  private menu: MenuScene = { place: "office", fire: false, floor: 3 };
  private menuStops: Array<{ x: number; z: number }> = [{ x: 0, z: 0 }];
  private menuTime = 0;
  private tutorial = false;
  private scenarioId: ScenarioId | null = null;
  private scenarioTime = 0;
  private scenarioIntensity = 1;
  private scenarioSpawnTimer = 0;
  private scenarioCalmed = 0;
  private scenarioRabbitTimer = 0;
  private scenarioTick = -1;
  private scenarioWave = 0;
  private scenarioWaveActive = false;
  private scenarioRemaining = 0;
  private scenarioPoints = 0;
  private scenarioUpgrade = 0;
  /** Velocidad global de apagado, mejorada con los puntos de cada modo. */
  private globalExtinguishSpeed = 1;
  private scenarioDialogue: DialogueHud | null = null;
  private dialoguePages: string[] = [];
  private dialogueOptionsAge = 0;
  private dialoguePadHeld = false;
  /** Energía de la voz (0 a 1): abre la boca de quien habla. */
  private voiceEnergy = 0;
  /** Acercamiento de la cámara a la conversación (0 a 1). */
  private talkFocus = 0;
  private talkPoint = { x: 0, z: 0 };
  /** Sitio al lado del otro personaje, para que nadie tape a nadie. */
  private talkSpot: { x: number; z: number } | null = null;
  private talkCounts = new Map<string, number>();
  private place: Place = "camp";
  /** Carpa en la que se está, para salir por su puerta. */
  private tent: FurnitureDef | null = null;
  private bloom: Bloom | null = null;
  private nav: NavGrid | null = null;
  private helpers: Helper[] = [];
  /** Nickolai (o Momo en su puesto): el único que compite en el desafío. */
  private get fox(): Helper | null { return this.helpers.find((h) => h.kind === "fox") ?? null; }
  /** Quien acompaña ahora mismo. */
  private get pal(): Helper | null { return this.helpers.find((h) => h.ally.mode === "follow") ?? null; }
  private helperOf(npc: GameNpc): Helper | null { return this.helpers.find((h) => h.npc === npc) ?? null; }
  /** Compañía elegida: se conserva al cambiar de sitio. */
  private mate: HelperKind | null = null;
  private guide: NatureGuide | null = null;
  /** Ave o bicho que se está señalando. */
  private sighting: Sighting | null = null;
  private sky: AncientSky | null = null;
  private giants: Giants | null = null;
  private ancientSeen = false;
  /** Riesgos, derrames y resumen de los mapas de trabajo. */
  private site: SiteLife | null = null;
  /** El sitio al aire libre de este modo, donde nacen los focos. */
  private get home(): Place { return siteOf(this.scenarioId) ? "site" : "camp"; }
  /** Ficha del mapa de trabajo; dentro de una sala, la de esa sala. */
  private get siteDef() { return siteOf(this.scenarioId, this.level?.wing); }
  /** Una sala con las lámparas encendidas: se ve bien a cualquier hora. */
  private get lit() { return this.place === "site" && !!this.level.wing; }
  private get indoors() { return this.place === "cabin" || this.place === "tent"; }
  private duel: { level: DuelLevel; me: { fires: number; rabbits: number }; them: { fires: number; rabbits: number }; countdown: number; time: number; spawn: number } | null = null;
  private helperName: string | null = null;
  private helperScores = true;
  private promptLabel: string | null = null;
  private safeTalk: GameNpc | null = null;
  private fadeEl!: HTMLDivElement;
  private veil!: Veil;
  private dialogueNpc: GameNpc | null = null;
  private dialogueFullText = "";
  private dialogueRevealed = 0;
  private dialogueRevealAcc = 0;
  private dialogueRevealActive = false;
  private dialogueOptions: ScenarioDialogueOption[] | null = null;
  private scenarioTimedOut = false;
  private scenarioHelpers: ScenarioHelper[] = [];
  private scenarioTipIndex = 0;
  private scenarioKidIndex = 0;
  private camperTalks = new Map<string, number>();
  private tutorialRoom = 0;
  private tutorialDone = false;
  private tutorialPhase: "talk" | "choose" | "guide" | "done" = "talk";
  private tutorialPages: string[] = [];
  private tutorialPage = 0;
  private tutorialGuideMessage = "";
  private tutorialActors: Array<{ rig: RabbitRig; x: number; z: number; seed: number; vx: number; vz: number }> = [];
  private tutorialGate: { mesh: THREE.Mesh; geometry: THREE.BufferGeometry; material: THREE.Material } | null = null;
  private guidePath: Array<{ x: number; z: number }> = [];
  private guideReadyRoom = -1;
  private guideBlockedNow = false;
  private guideBlockedEvents = 0;
  private guideBlockedHeld = 0;
  private guideShoutTimer = 0;
  private guideBaseMessage = "";
  private guideHole: THREE.Group | null = null;
  private guideHolePhase: "none" | "open" | "wait" | "sink" | "close" = "none";
  private guideHoleTimer = 0;
  private guideHoleOrigin = { x: 0, z: 0 };
  // Diálogo del tutorial: texto que aparece letra a letra y voz sincronizada.
  private tutorialSpeechText = "";
  private tutorialReveal = 0;
  private tutorialRevealActive = false;
  private tutorialRevealAcc = 0;
  // Espera tras encender el fuego y rescate automático del conejo.
  private tutorialChooseTime = 0;
  private tutorialOverrideMessage = "";
  private scientistRescue: "none" | "toStation" | "toFire" | "spray" = "none";
  private scientistRescueTime = 0;
  private scientistRescueType: ExtinguisherType | null = null;
  private scientistRescueStation: { x: number; z: number } | null = null;
  private scientistDidRescue = false;
  private scientistExtinguish = false;
  private scientistCarry: THREE.Group | null = null;
  private scientistCarryDisposables: Array<{ dispose: () => void }> = [];
  // Espera para avanzar de sala y agujero que devuelve al menú.
  private guideAdvanceTime = 0;
  private playerFall: THREE.Group | null = null;
  private playerFallPhase: "none" | "open" | "wait" | "sink" = "none";
  private playerFallTimer = 0;
  private playerFallOrigin = { x: 0, z: 0 };
  private playerFallY = 0;
  private floor = 1;
  private score = 0;
  private panic = 0;
  private streak = 1;
  private lastExtinguish = -100;
  private extinguished = 0;
  private elapsed = 0;
  private simTime = 0;
  private spreadTotal = 19;
  private spreadRemaining = 19;
  private cleared = false;
  private nearHeat = false;
  private spraying = false;
  private targetFire: ActiveFire | null = null;
  private targetInRange = false;
  private extinguisherType: ExtinguisherType = "ABC";
  private lastWrongExtinguisherAt = -100;
  private initialFires = 3;
  private lastStairNudge = -100;
  private gameOverSent = false;
  private xUnlocked = false;
  private xEnabled = false;
  /** Extintores del piso: grupo aparte, porque cambian de sitio. */
  private rack: { group: THREE.Group; junk: Array<{ dispose: () => void }>; signs: THREE.Object3D[] } | null = null;
  private crowd: TowerCrowd<GameNpc> | null = null;
  private holograms: Holograms | null = null;
  /** Se usó el Tipo X en este turno: ya no cuenta para los récords. */
  private xUsed = false;
  private cheer = 0;
  private idleTimer = 0;
  /** Lo que se oye el foco más cercano, de 0 a 1. */
  private crackle = 0;
  private rabbitChatterTimer = 0;

  private cameraTarget = new THREE.Vector3(0, 0, 0.2);
  private cameraDir = new THREE.Vector3(1.18, 1.62, 1.18).normalize();
  /** La de verdad en este instante: más baja en una charla. */
  private viewDir = this.cameraDir.clone();
  private cameraRight = new THREE.Vector3();
  private cameraUp = new THREE.Vector3();
  private lightOffset = new THREE.Vector3(9, 18, 7);
  private viewW = 1200;
  private viewH = 700;
  private shake = 0;
  private zoomPunch = 0;
  private pinchScale = 1;
  /** Acercamiento elegido en los ajustes; 1 encuadra una habitación. */
  private closeness = 1;
  setCloseness(value: number) { this.closeness = value; }
  private pinchPointers = new Map<number, { x: number; y: number }>();
  private pinchDistance = 0;
  private pinchAbort = new AbortController();
  /** Cámara elegida en Ajustes y lo que se vuelve translúcido para no taparnos. */
  private shovelHeld = false;
  private viewCam = new ViewCam();
  private seeThrough: SeeThrough | null = null;
  /** Solo bajo techo; se ve cuando la cámara está dentro. */
  private ceiling: Ceiling | null = null;
  private dragAt: { id: number; x: number; y: number } | null = null;
  private pixelRatio = 1;
  private maxPixelRatio = 1;

  private hudAccum = 0;
  private frameAccum = 0;
  private frameCount = 0;
  private sprayAccum = 0;
  private splashAccum = 0;
  private rippleAccum = 0;
  private stepAccum = 0;
  private switchAnim = 0;

  private tmpV = new THREE.Vector3();
  private tmpV2 = new THREE.Vector3();

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.mobile = window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
    this.builder = new Builder(this.mobile);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.mobile,
      alpha: true,
      powerPreference: "high-performance",
      stencil: false,
    });
    // Revisar cada programa de dibujo obliga a esperar a la tarjeta: se activa a mano al tocar un programa.
    this.renderer.debug.checkShaderErrors = false;
    this.maxPixelRatio = Math.min(window.devicePixelRatio || 1, this.mobile ? 2 : 2);
    this.pixelRatio = Math.min(this.maxPixelRatio, this.mobile ? 1.6 : 1.75);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.shadowMap.enabled = !this.mobile;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.finish = new Finish(this.renderer, this.mobile);
    this.finish.set(this.ambience);
    showContour(this.ambience.contour);
    const canvas = this.renderer.domElement;
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    canvas.style.touchAction = "none";
    container.appendChild(canvas);
    canvas.addEventListener("pointerdown", (e) => {
      if (e.pointerType !== "touch") return;
      this.pinchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pinchPointers.size === 2) {
        const [a, b] = Array.from(this.pinchPointers.values());
        this.pinchDistance = Math.hypot(a.x - b.x, a.y - b.y);
      }
    }, { signal: this.pinchAbort.signal });
    canvas.addEventListener("pointermove", (e) => {
      if (!this.pinchPointers.has(e.pointerId)) return;
      this.pinchPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.pinchPointers.size === 2 && this.pinchDistance > 0) {
        const [a, b] = Array.from(this.pinchPointers.values());
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const ratio = d / this.pinchDistance;
        const zoomIn = ratio > 1.02;
        const zoomOut = ratio < 0.98;
        if (zoomIn) this.pinchScale = Math.max(0.4, this.pinchScale / 1.06);
        else if (zoomOut) this.pinchScale = Math.min(2.2, this.pinchScale * 1.06);
        this.pinchDistance = d;
      }
    }, { signal: this.pinchAbort.signal });
    // Tocar el suelo camina hasta ahí; con el dedo apoyado, se va detrás.
    canvas.addEventListener("pointerdown", (e) => { this.tapDown = e.isPrimary && e.button === 0 && this.tapReady ? { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, at: performance.now() } : null; }, { signal: this.pinchAbort.signal });
    canvas.addEventListener("pointermove", (e) => {
      const from = this.tapDown;
      if (from?.id === e.pointerId) { from.cx = e.clientX; from.cy = e.clientY; }
    }, { signal: this.pinchAbort.signal });
    canvas.addEventListener("pointercancel", (e) => { if (this.tapDown?.id === e.pointerId) this.tapDown = null; }, { signal: this.pinchAbort.signal });
    canvas.addEventListener("pointerup", (e) => {
      const from = this.tapDown;
      this.tapDown = null;
      if (from?.id === e.pointerId && this.tapReady && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 14 && performance.now() - from.at < 500) this.tapTo(e.clientX, e.clientY, false);
    }, { signal: this.pinchAbort.signal });
    // Arrastrar gira la vista cuando no es la isométrica.
    canvas.addEventListener("pointerdown", (e) => { if (this.chasing) this.dragAt = { id: e.pointerId, x: e.clientX, y: e.clientY }; }, { signal: this.pinchAbort.signal });
    window.addEventListener("pointermove", (e) => {
      const at = this.dragAt;
      if (!at || at.id !== e.pointerId) return;
      if (this.chasing && this.pinchPointers.size < 2 && !this.paused) this.viewCam.look(((e.clientX - at.x) / this.viewH) * 3.2, ((e.clientY - at.y) / this.viewH) * 2.2);
      at.x = e.clientX;
      at.y = e.clientY;
    }, { signal: this.pinchAbort.signal });
    for (const end of ["pointerup", "pointercancel"] as const) window.addEventListener(end, (e) => { if (this.dragAt?.id === e.pointerId) this.dragAt = null; }, { signal: this.pinchAbort.signal });
    const pinchEnd = (e: PointerEvent) => { this.pinchPointers.delete(e.pointerId); if (this.pinchPointers.size < 2) this.pinchDistance = 0; };
    canvas.addEventListener("pointerup", pinchEnd, { signal: this.pinchAbort.signal });
    canvas.addEventListener("pointercancel", pinchEnd, { signal: this.pinchAbort.signal });
    canvas.addEventListener("wheel", (e) => {
      if (e.deltaY < 0) this.pinchScale = Math.max(0.4, this.pinchScale * 0.92);
      else if (e.deltaY > 0) this.pinchScale = Math.min(2.2, this.pinchScale * 1.08);
    }, { passive: true, signal: this.pinchAbort.signal });

    this.camera = new THREE.OrthographicCamera(-10, 10, 8, -8, 0.1, 120);
    this.syncAxes();
    this.camera.position.copy(this.cameraDir).multiplyScalar(40);
    this.camera.lookAt(0, 0, 0);
    this.fx.setBillboard(this.camera.quaternion);

    this.hemiLight = new THREE.HemisphereLight(0xfff4df, 0x4a3527, 1.6);
    this.ambientLight = new THREE.AmbientLight(0xffe9cd, 0.45);
    this.scene.add(this.hemiLight, this.ambientLight);
    this.dirLight = new THREE.DirectionalLight(0xffe4bd, 2.3);
    this.dirLight.position.copy(this.lightOffset);
    this.dirLight.castShadow = !this.mobile;
    if (this.dirLight.castShadow) {
      const cam = this.dirLight.shadow.camera;
      this.dirLight.shadow.mapSize.set(1024, 1024);
      cam.left = -11;
      cam.right = 11;
      cam.top = 11;
      cam.bottom = -11;
      cam.near = 1;
      cam.far = 50;
      this.dirLight.shadow.bias = -0.0008;
      this.dirLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.dirLight, this.dirLight.target);

    this.scene.add(this.levelGroup, this.actorsGroup);
    this.fx.addTo(this.scene);

    this.water = new ParticlePool({ max: this.mobile ? 320 : 460, gravity: GRAVITY, drag: 0.15, soft: 0, floorY: 0.03, renderOrder: 6 });
    this.coinFx = new CoinFx(this.scene, () => audio.sfx("pickup", 0.35));
    this.puffs = new ParticlePool({ max: 260, gravity: 0.35, drag: 0.9, soft: 1, fadeIn: true, renderOrder: 7 });
    this.embers = new ParticlePool({ max: 220, gravity: 1.1, drag: 0.6, soft: 0.35, additive: true, renderOrder: 8 });
    this.confetti = new ParticlePool({ max: 160, gravity: -6, drag: 1.1, soft: 0, renderOrder: 9 });
    this.scene.add(this.water.points, this.puffs.points, this.embers.points, this.confetti.points);
    // Al cargar una partida el personaje es otro objeto: se pregunta cada vez.
    const hero = () => this.player;
    this.scenes = new ScenePlayer({
      group: this.scene, builder: this.builder, get player() { return hero(); }, water: this.water, puffs: this.puffs, confetti: this.confetti, embers: this.embers,
      glow: (x, y, z, size, alpha, flat) => this.fx.glow(x, y, z, size, alpha, flat),
      sound: (name) => {
        if (name === "chime") { audio.chime(2, 0.8); audio.chime(4, 0.6, 0.09); }
        else if (name === "coin") audio.sfx("pickup", 0.5);
        else if (name === "page" || name === "bubbles" || name === "bowl" || name === "pop") audio.office(name);
        else audio.sfx(name, 0.45);
      },
    });

    this.rig = createHero(this.mobile, this.heroId);
    this.actorsGroup.add(this.rig.root);
    this.wearPin();
    this.usePerks();

    // DOM overlay for off-screen indicators and the target HP bar.
    this.overlay = document.createElement("div");
    this.overlay.className = "engine-overlay";
    for (let i = 0; i < MAX_FIRES + 2; i++) this.indicators.push(this.makeIndicator("fire"));
    this.stairsIndicator = this.makeIndicator("stairs");
    this.fieldIndicator = this.makeIndicator("field");
    this.wayIndicator = this.makeIndicator("way");
    this.hpBar = document.createElement("div");
    this.hpBar.className = "fire-hp";
    this.hpBar.innerHTML = "<i></i>";
    this.hpFill = this.hpBar.firstElementChild as HTMLElement;
    this.overlay.appendChild(this.hpBar);
    this.debrisBar = document.createElement("div");
    this.debrisBar.className = "debris-hp";
    this.debrisBar.innerHTML = "<i></i>";
    this.debrisFill = this.debrisBar.firstElementChild as HTMLElement;
    this.overlay.appendChild(this.debrisBar);
    for (let i = 0; i < MAX_FIRES; i++) {
      const badge = document.createElement("div");
      badge.className = "fire-badge";
      badge.style.display = "none";
      this.overlay.appendChild(badge);
      this.fireBadges.push(badge);
    }
    this.fadeEl = document.createElement("div");
    this.fadeEl.className = "engine-fade";
    this.ghostEl.className = "engine-ghost";
    this.overlay.append(this.ghostEl, this.fadeEl);
    container.appendChild(this.overlay);
    this.veil = new Veil(container);

    this.buildMenu();
    // Los sombreadores se compilan aparte: mientras, los botones ya responden.
    const warm = () => { this.warming = false; };
    this.renderer.compileAsync(this.scene, this.camera).then(warm, warm);
    window.setTimeout(warm, 3000);
    void this.refreshGlobalExtinguishSpeed();

    this.resizeObserver = new ResizeObserver(() => {
      if (this.resizePending) return;
      this.resizePending = true;
      requestAnimationFrame(() => {
        this.resizePending = false;
        this.resize();
      });
    });
    this.resizeObserver.observe(container);
    this.resize();

    const debugExposed = (import.meta as ImportMeta & { env?: { DEV?: boolean } }).env?.DEV
      || (typeof location !== "undefined" && new URLSearchParams(location.search).has("debug"));
    if (debugExposed) {
      (window as unknown as { __engine: GameEngine }).__engine = this;
    }
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    document.addEventListener("visibilitychange", this.onVisibility);
    window.addEventListener("pagehide", this.onPageHide);
    this.raf = requestAnimationFrame(this.tick);
  }

  private basketIndicators: Array<{ el: HTMLDivElement; arrow: HTMLSpanElement }> = [];
  private readonly lolaMap = new LolaMap();
  debugLolaMap() { this.lolaMap.unlock(); this.emitHud(); }
  private picnics() { return this.scenarioId ? this.larder.spreadMarks() : []; }
  /** Todos los vecinos de esta zona, con su cara. */
  private folk() {
    if (!this.scenarioId || !this.lolaMap.open) return null;
    const list: NonNullable<HudState["folk"]> = this.npcs.map((n) => ({ name: n.name.replace(/^Conejo /, ""), x: n.x, z: n.z, fur: n.rig.look.fur, mark: n.rig.look.mark, species: n.rig.look.species ?? "rabbit" }));
    if (this.place !== "camp") return list;
    const at = (name: string, f: FurnitureDef | undefined, fur: string, mark: string, species: string) => { if (f && !list.some((n) => n.name === name)) list.push({ name, x: f.x, z: f.z, fur, mark, species }); };
    for (const f of this.level.furniture) if (f.kind === "tower" && SCENE_NAMES[f.id]) at(SCENE_NAMES[f.id], f, "#e8d3b0", "#b98a5a", "rabbit");
    at("Anya", this.level.furniture.find((f) => f.kind === "cabin"), "#e58a4e", "#7a4b35", "fox");
    return list;
  }
  private goalName(): string | null {
    if (this.site?.beacon()) return "Hay una avería: arréglala antes de que crezca.";
    if (this.blaze) return this.blaze.tracker;
    if (this.incidents?.tracker) return this.incidents.tracker;
    if (this.delivery?.phase === "stay" && !this.care?.task) return "Llegó el camión: revisa las tres cajas junto a la vereda.";
    const task = !this.scenarioWaveActive && this.care?.task;
    if (task && this.care!.beacon()) return `${task.title}, con ${task.giver}: ${this.careBook.count(task)} de ${task.spots.length}.`;
    return this.scenarioId ? this.bathing?.tracker ?? (this.scenarioWaveActive ? null : this.trek?.tracker) ?? this.field.tracker ?? this.errands.tracker ?? this.squad.tracker(this.scenarioId) ?? (this.shut ? "Playa cerrada por el derrame: habla con Petrela y Marejada." : this.spilled ? "El río viene cobrizo: habla con Nevada, Don Canelo y Tagüita." : null) ?? (this.quests.beacon ? "Sigue la señal verde de tu encargo." : null) ?? this.nudge?.line ?? null : null;
  }
  /** Quién importa ahora mismo en este mapa, sin necesidad del Mapa de Lola. */
  private keyFolk(): KeyFolk[] {
    if (!this.scenarioId) return [];
    const out = this.siteDef?.out;
    const list: KeyFolk[] = [];
    const add = (n: GameNpc, role: KeyFolk["role"], note: string) => list.push({ name: n.name.replace(/^Conejo /, ""), role, note, x: n.x, z: n.z, fur: n.rig.look.fur, mark: n.rig.look.mark, species: n.rig.look.species ?? "rabbit" });
    for (const n of this.npcs) {
      if (n === this.buddy || n.role === "zorro" && this.helpers.find((h) => h.npc === n)?.ally.mode === "follow") { add(n, "mate", "Va contigo"); continue; }
      const sets = this.care?.setsOf(n.name) ?? [];
      const open = sets.find((set) => !this.careBook.full(set));
      if (open) add(n, this.care?.task === open ? "active" : "mission", open.title);
      else if (out && n.name === out.finale.who && this.care?.complete && !sets.length) add(n, "mission", "Tiene algo que decirte");
      else if (!out && this.place === "camp" && FOREST_KEY[n.name]) add(n, FOREST_KEY[n.name][0], FOREST_KEY[n.name][1]);
      else if (n.role && ["lider", "bombero", "rescatista", "instructor"].includes(n.role)) add(n, "guide", n.job ?? ROLE_TITLES[n.role]);
      else if (SITE_OFFERS[n.name]) add(n, "trade", "Juega contigo");
    }
    return list;
  }
  private makeIndicator(kind: "fire" | "stairs" | "field" | "basket" | "way") {
    const el = document.createElement("div");
    el.className = `edge-indicator ${kind}`;
    el.innerHTML = `<span class="ei-arrow"></span><span class="ei-core">${kind === "fire" ? FLAME_SVG : kind === "field" ? FIELD_SVG : kind === "way" ? WAY_SVG : kind === "basket" ? BASKET_SVG : STAIRS_SVG}</span>`;
    el.style.display = "none";
    this.overlay.appendChild(el);
    return { el, arrow: el.firstElementChild as HTMLSpanElement };
  }

  // ===================================================================== level
  private clearLevel() {
    this.scenes.clear();
    this.veil.cancel();
    this.waypoint = null;
    this.closeCamera();
    this.arcade?.dispose();
    this.arcade = null;
    this.signs = [];
    this.quests.detach();
    this.larder.detach();
    this.field.detach();
    this.lab?.dispose();
    this.house?.dispose();
    this.house = null;
    // Salir con un mueble en las manos no lo pierde: vuelve a donde estaba.
    if (this.ghost?.was) home.placed.push(this.ghost.was);
    this.ghost?.grid.dispose();
    this.ghost = null;
    this.lab = null;
    this.kids = null;
    this.guest = null;
    this.gloom = 0;
    this.camp?.dispose();
    this.camp = null;
    this.office?.dispose();
    this.office = null;
    this.crowd = null;
    this.holograms?.dispose();
    this.holograms = null;
    this.clearRack();
    this.promptOffice = null;
    for (const { el } of this.murmurs) el.remove();
    this.murmurs = [];
    this.dropGestures();
    this.bloom?.dispose();
    this.bloom = null;
    this.balls = null;
    this.site?.dispose();
    this.site = null;
    this.traffic?.dispose();
    this.traffic = null;
    this.lounge = null;
    this.service?.dispose(); this.service = null;
    this.meal?.dispose(); this.meal = null; this.server = null; this.gesture = null; this.winding = null; this.actor?.rest();
    this.care?.dispose();
    this.incidents?.dispose(); this.incidents = null; this.culprit?.dispose(); this.culprit = null;
    this.delivery?.dispose(); this.delivery = null; this.patients?.dispose(); this.patients = null; this.outing = null;
    this.blaze?.dispose(); this.blaze = null; this.brigade?.dispose(); this.brigade = null; this.season = null;
    this.gag?.dispose(); this.gag = null;
    if (this.bathing?.active) { this.rig.gear(true); this.rig.root.rotation.x = 0; }
    this.bathing?.dispose(); this.bathing = null;
    this.trek?.dispose(); this.trek = null;
    this.nudge?.dispose(); this.nudge = null;
    this.care = this.buddy = null;
    this.cast = null;
    this.spinners = [];
    this.ride?.end();
    this.ride = null;
    this.riverPaint = [];
    this.hasWater = false;
    this.flight = null;
    this.promptOptions = [];
    this.promptChoice = null;
    this.gateOnPlayer = false;
    this.clearBuu();
    this.stillTime = this.lingerTime = 0;
    this.buuSeen = false;
    this.promptSpot = null;
    this.climbY = 0;
    this.setHorizon(false);
    this.seeThrough?.dispose();
    this.seeThrough = null;
    this.ceiling?.dispose();
    this.ceiling = null;
    for (const child of [...this.levelGroup.children]) this.levelGroup.remove(child);
    for (const d of this.levelDisposables) d.dispose();
    this.levelDisposables = [];
    this.riverFlow = [];
    this.coast = null;
    for (const { npc } of this.rangers) {
      this.actorsGroup.remove(npc.rig.root);
      npc.rig.dispose();
    }
    this.rangers = [];
    this.wild?.dispose();
    this.wild = null;
    this.fauna?.dispose();
    this.fauna = null;
    this.party?.dispose();
    this.party = null;
    this.surfaces = null;
    if (this.reader) {
      this.actorsGroup.remove(this.reader.root);
      this.reader.dispose();
      this.reader = null;
    }
    this.towerFlags = [];
    this.stairsArrow = null;
    this.stairsRing = null;
    this.stairsBeam = null;
    this.stairsMats = [];
    this.fires = [];
    this.dyingFires = [];
    this.puddles = [];
    this.ripples = [];
    this.scorches = [];
    for (const npc of this.npcs) {
      this.actorsGroup.remove(npc.rig.root);
      npc.rig.dispose();
    }
    this.npcs = [];
    for (const helper of this.scenarioHelpers) {
      this.actorsGroup.remove(helper.rig.root);
      helper.rig.dispose();
      this.levelGroup.remove(helper.hole);
      helper.hole.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.geometry.dispose();
          if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
          else o.material.dispose();
        }
      });
    }
    this.scenarioHelpers = [];
    this.closeScenarioDialogue();
    this.safeTalk = null;
    for (const { kit } of this.helpers) kit?.dispose();
    this.helpers = [];
    this.guide = null;
    this.sighting = null;
    this.sky?.dispose();
    this.sky = null;
    this.giants?.dispose();
    this.giants = null;
    this.duel = null;
    this.nav = null;
    this.talkFocus = 0;
    this.scenarioTimedOut = false;
    for (const actor of this.tutorialActors) {
      this.actorsGroup.remove(actor.rig.root);
      actor.rig.dispose();
    }
    this.tutorialActors = [];
    this.guideHole = null;
    this.guideHolePhase = "none";
    this.guideHoleTimer = 0;
    this.guidePath = [];
    this.guideReadyRoom = -1;
    this.guideBlockedNow = false;
    this.guideBlockedEvents = 0;
    this.guideBlockedHeld = 0;
    this.guideShoutTimer = 0;
    this.guideBaseMessage = "";
    this.guideAdvanceTime = 0;
    this.tutorialSpeechText = "";
    this.tutorialReveal = 0;
    this.tutorialRevealActive = false;
    this.tutorialRevealAcc = 0;
    this.tutorialChooseTime = 0;
    this.tutorialOverrideMessage = "";
    this.scientistRescue = "none";
    this.scientistRescueTime = 0;
    this.scientistRescueType = null;
    this.scientistRescueStation = null;
    this.scientistDidRescue = false;
    this.scientistExtinguish = false;
    this.scientistCarry = null;
    this.scientistCarryDisposables = [];
    this.playerFall = null;
    this.playerFallPhase = "none";
    this.playerFallTimer = 0;
    this.playerFallY = 0;
    if (this.tutorialGate) {
      this.levelGroup.remove(this.tutorialGate.mesh);
      this.tutorialGate.geometry.dispose();
      this.tutorialGate.material.dispose();
      this.tutorialGate = null;
    }
    for (const d of this.debris) {
      this.levelGroup.remove(d.group);
      d.group.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); });
    }
    this.debrisMaterial?.dispose();
    this.debrisMaterial = null;
    this.debris = [];
    for (const cheese of this.cheeses) {
      this.levelGroup.remove(cheese.group);
      this.disposeCheese(cheese);
    }
    this.cheeses = [];
    this.eatingCheese = null;
    this.promptKind = null;
    this.promptTarget = null;
    this.promptDebris = null;
    this.promptCheese = null;
    this.promptNpc = null;
    this.promptLabel = null;
    this.rescuedCount = 0;
    this.colliders = [];
    this.nearHeat = false;
    this.spraying = false;
    this.targetFire = null;
    this.targetInRange = false;
    this.water.clear();
    this.puffs.clear();
    this.coinFx.clear();
    this.embers.clear();
  }

  private warmRun = 0;
  /** Compila lo que pide el mapa nuevo con el telón cerrado: hacerlo al dibujar congelaba la pantalla. */
  private warmUp(title: string | null) {
    this.warmRun++;
    this.warming = this.warmNext = true;
    this.veil.hold = () => this.warming;
    this.veil.shut(title);
  }
  private warmNext = false;
  /** En el lugar del primer dibujo, con la luz y la niebla ya puestas: con otro estado se prepararían programas que nadie pide. */
  private warmShot(camera: THREE.Camera) {
    this.warmNext = false;
    const run = this.warmRun, done = () => { if (run === this.warmRun) this.warming = false; };
    this.finish.warm(this.scene, camera, this.place !== "tent" && this.place !== "cabin" && !!(this.level.outside || this.level.wild)).then(done, done);
    window.setTimeout(done, 3000);
  }
  private kept = new WeakSet<object>();
  /** Los sombreadores ya compilados se guardan de un mapa a otro: sin esto se tiraban al salir y se compilaban otra vez. */
  private keepPrograms() {
    for (const program of this.renderer.info.programs ?? []) if (!this.kept.has(program)) { this.kept.add(program); program.usedTimes++; }
  }
  private buildLevel(floor: number, demo: boolean, restoredLevel?: LevelDef, tutorial = false, scenario: ScenarioId | null = null, place: Place = "camp") {
    this.keepPrograms();
    this.clearLevel();
    this.place = place;
    this.demo = demo;
    this.tutorial = tutorial;
    this.scenarioId = scenario;
    this.floor = floor;
    if (floor <= 1) this.coach.start();
    const level = restoredLevel ?? (tutorial
      ? generateTutorialLevel()
      : scenario
        ? generateScenarioLevel(scenario)
        : generateLevel(floor, demo ? 90210 + floor : undefined));
    this.level = level;
    if (demo || tutorial || scenario) this.visit = null;
    if (this.visit) this.visit.risers = risersOf(level);
    this.drill = null;
    this.cleared = false;
    this.floorClearInfo = null;
    this.gameOverSent = false;
    this.player.x = level.playerStart.x;
    this.player.z = level.playerStart.z;
    this.player.vx = 0;
    this.player.vz = 0;
    this.player.facing = Math.PI * 0.25;
    this.rig.root.position.set(this.player.x, 0, this.player.z);
    this.rig.root.rotation.set(0, this.player.facing, 0);
    this.viewCam.reset(this.player.facing);

    const b = this.builder;
    const g = this.levelGroup;
    // floor plate
    const cz = level.centerZ ?? 0;
    // Al aire libre el suelo sigue hasta perderse de vista; bajo techo, una peana.
    setRelief(level.relief);
    if (level.relief) {
      const land = terrain(level.relief, level.width / 2 + BEYOND, cz - level.depth / 2 - BEYOND, cz + level.depth / 2 + BEYOND);
      g.add(land); this.levelDisposables.push(land.geometry, land.material as THREE.Material);
      const andes = buildAndes(false, -1, level.depth / 2 - cz); dimAndes(andes.group, this.night);
      g.add(andes.group); this.levelDisposables.push(andes);
    } else if (level.outside) b.flat(g, 0, 0.004, cz, level.width + BEYOND * 2, level.depth + BEYOND * 2, biomeOf(this.scenarioId).base);
    else {
      b.box(g, 0, -0.28, cz, level.width + 1.2, 0.55, level.depth + 1.2, "#d9c8ab", false);
      b.box(g, 0, -0.6, cz, level.width + 1.6, 0.14, level.depth + 1.6, "#a88f6e", false);
    }
    if (!level.relief) b.flat(g, 0, 0.012, cz, level.width, level.depth, level.outside ? biomeOf(this.scenarioId).base : level.palette.floor);
    // Bajo techo: la casona o una carpa.
    const cabin = this.indoors;
    const { wild } = level;
    if (place === "tent" && level.lodge === undefined) this.buildTentFloor();
    else if (cabin) {
      this.buildCabinFloor();
    } else if (wild) {
      buildWildGround(b, g, level);
    } else if (place === "site") {
      const ground = this.siteDef?.ground ?? [];
      // Las manchas de hierba respetan también las plazas y los senderos pintados.
      if (level.outside) buildWildGround(b, g, { ...level, bare: [...(level.bare ?? []), ...ground.map(([x, z, w, d]) => ({ x, z, w: w * 0.86, d: d * 0.86 }))] });
      const layers = groundLayers(ground);
      ground.forEach(([x, z, w, d, color, round], i) => {
        const y = 0.016 + layers[i] * LAYER;
        const disc = (dx: number, dz: number, dw: number, dd: number) => { const m = b.taper(g, x + dx, y - 0.004, z + dz, 0.5, 0.5, 0.008, color, dw > 4 ? 48 : 20); m.scale.set(dw, 1, dd); m.castShadow = false; };
        if (round) { disc(0, 0, w, d); return; }
        // Al aire libre el asfalto y las losas acaban en curva, no en pico.
        const r = level.outside && w < 60 ? Math.min(1.4, w * 0.3, d * 0.3) : 0;
        if (r < 0.5) { b.flat(g, x, y, z, w, d, color); return; }
        b.flat(g, x, y, z, w - r * 2, d, color); b.flat(g, x, y, z, w, d - r * 2, color);
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) disc(sx * (w / 2 - r), sz * (d / 2 - r), r * 2, r * 2);
      });
      if (level.outside) for (const { patch: [x, z, w, d, color], of } of longerGround(ground, level)) b.flat(g, x, 0.016 + layers[of] * LAYER, z, w, d, color);
    } else if (scenario) {
      this.buildScenarioGround();
    } else {
      for (const room of level.rooms) this.buildRoom(room);
    }
    const wallH = scenario && !cabin ? 0.78 : cabin ? 1.15 : WALL_H;
    // El seto se abre donde pasan calles, veredas y arroyos.
    const gaps: Rect[] = level.outside ? [
      ...longerGround(this.siteDef?.ground ?? [], level).filter(({ patch: [, , w, d] }) => Math.min(w, d) < 12).map(({ patch: [x, z, w, d] }) => ({ x, z, w: w > d ? w + 3 : w, d: d > w ? d + 3 : d })),
      ...(level.outside.sea ? [{ x: 0, z: level.outside.sea.sand - 60, w: 400, d: 121 }] : []),
      ...level.outside.streams.flatMap((st) => new Stream(st).samples(1).map((p) => ({ x: p.x, z: p.z, w: st.width + 0.6, d: st.width + 0.6 }))),
    ] : [];
    for (const wall of level.walls) {
      const tall = wall.h ?? wallH;
      const from = g.children.length;
      if (wall.edge) {
        for (const [i, r] of hedgeRuns(wall, gaps).entries()) { b.soft(g, r.x, 0.24, r.z, r.w, 0.52, r.d, i % 2 ? "#5f8f4a" : "#6a9a52", 0.16); if (i % 3 === 0) b.sphere(g, r.x, 0.5, r.z, 0.2, "#7fae5e", 0.8); }
        this.markElement(from);
        continue;
      }
      b.box(g, wall.x, tall / 2, wall.z, wall.w, tall, wall.d, level.palette.wall);
      b.box(g, wall.x, tall + 0.04, wall.z, wall.w + 0.06, 0.08, wall.d + 0.06, level.palette.wallTrim);
      dressWall(b, g, wall, tall, this.elegant ? { style: "marble" } : level.dress ?? (cabin && !level.paper ? { style: "wood" } : undefined), level.palette.wallTrim, from);
      if (level.paper && (tall === wallH || !!level.dress)) {
        const side = wall.d > wall.w, sheet = new THREE.Group();
        sheet.position.set(wall.x + (side ? wall.w / 2 + 0.004 : 0), 0, wall.z + (side ? 0 : wall.d / 2 + 0.004));
        sheet.rotation.y = side ? Math.PI / 2 : 0;
        g.add(sheet);
        hangPaper(b, sheet, level.paper.motif, level.paper.ink, side ? wall.d : wall.w, tall);
      }
      this.markElement(from);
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
      this.markElement(from, item.kind === "tree" || item.kind === "pine" || item.kind === "fruittree", item.kind);
    }
    const plot = scenario && place === "camp" ? level.furniture.find((f) => f.id === "forest-home") : undefined;
    if (plot) { this.house = new HomeHouse(b, plot, home.fixed); g.add(this.house.group); }
    this.colliders = levelColliders(level);
    const ground = scenario && this.scenarioId ? faunaGround(level, this.scenarioId, () => this.colliders) : null;
    // Fiesta en el campamento desde que se publican las pruebas contra Nube Oscura.
    const feast = ground && place === "camp" && this.proofs.stage ? partySpot(ground) : null;
    if (feast && ground) { ground.busy.push(feast); for (const p of partyPosts(feast)) this.colliders.push({ ...p, w: 0.2, d: 0.2 }); }
    const spots: FaunaSpot[] = ground ? faunaPlaces(this.scenarioId!, place, level).flatMap((p) => placeFauna(level, p, ground)) : [];
    for (const { id, x, z } of spots) {
      const { mode, room } = faunaKind(id);
      // Postes, rocas y focas grandes no se atraviesan.
      if (mode === "perch" || mode === "rest") { const size = mode === "rest" ? room * 1.1 : Math.min(0.7, room * 0.9); this.colliders.push({ x, z, w: size, d: size }); }
    }
    // Letreros del herbario: de cara a la cámara y con el poste sólido.
    for (const { x, z } of level.flora ?? []) {
      const sign = new THREE.Group();
      sign.position.set(x, 0, z);
      buildFloraSign(b, sign);
      g.add(sign);
      this.colliders.push({ x, z, w: 0.2, d: 0.2 });
    }
    this.surfaces = new SurfaceMap(level, cabin ? "wood" : "interior");
    this.stepY = this.stepV = 0;
    this.grounded = true;
    this.leap = null;
    this.shove = null;
    this.soakAt = null;
    if (scenario) this.nav = new NavGrid(level.width, level.depth, this.colliders, undefined, level.centerZ);
    if (!scenario) this.buildPortalMarkings();
    if (!scenario || cabin) this.buildWallArt();
    if (place === "cabin") this.buildCabinWindows();
    if (tutorial) {
      this.buildTutorialDecor();
    } else if (!scenario) {
      this.buildStairs();
      this.buildSigns();
    }
    if (!this.swaps) this.buildExtinguisherStations();
    this.mergeStaticLevel();
    if (feast) {
      this.party = new ForestParty(b, this.levelGroup, feast);
      if (this.proofs.stage === 1) this.callbacks.onToast("¡El bosque se queda! Hay fiesta en el campamento. Cuéntaselo a Lola.", "good");
    }
    // Después de fundir lo fijo: si no, se quedarían quietos y sin dibujar.
    if (ground && spots.length) this.fauna = new FaunaLife({ group: this.levelGroup, mobile: this.mobile, player: this.player, blocked: ground.blocked, water: ground.water, observe: (kind) => this.observeFauna(kind) }, spots);
    const hall = place === "site" ? this.siteDef?.roof : undefined;
    const roofed = !scenario || cabin || !!hall;
    if (roofed) {
      this.ceiling = new Ceiling(level, hall ?? (place === "tent" && level.lodge === undefined ? "tent" : scenario ? "wood" : "office"), wallH);
      this.scene.add(this.ceiling.group);
    }
    this.viewCam.top = this.ceiling ? cameraTop(this.ceiling.style, level.width) : null;
    const thick = level.walls.filter((wall) => (wall.h ?? wallH) > 0.3);
    this.viewCam.solid = roofed ? (x, z) => thick.some((wall) => Math.abs(x - wall.x) < wall.w / 2 + 0.16 && Math.abs(z - wall.z) < wall.d / 2 + 0.16) || (Math.abs(x) > level.width / 2 - 0.1 || z < -level.depth / 2 + 0.1 || !tutorial && z > level.depth / 2 - 0.1) : null;
    // Lo que llevas en la mano no está también en la pared.
    if (this.swaps) level.extinguisherStations = level.extinguisherStations.filter((st) => st.extinguisher !== this.extinguisherType);
    this.syncXStation();
    this.holograms = scenario || tutorial ? null : new Holograms(level, this.levelGroup);
    if (scenario && !cabin && place !== "site") {
      this.buildRiver();
      this.wild = this.createWildlife();
      this.bloom = new Bloom(this.levelGroup, () => audio.sfx("pickup"));
      const ways = this.waterways();
      this.guide = new NatureGuide({
        level, player: this.player,
        water: (x, z) => {
          let best = { distance: Infinity, x, z };
          for (const way of ways) for (let s = 0; s < way.length; s += 1.5) {
            const p = way.at(s);
            const distance = Math.hypot(p.x - x, p.z - z) - p.width / 2;
            if (distance < best.distance) best = { distance, x: p.x, z: p.z };
          }
          return best;
        },
        speak: (ch, voice) => { this.voicePitch = voice; this.speak(ch); this.voicePitch = 1; },
      });
    }
    if (giants) this.giants = new Giants(b, g, level, this.mobile);
    if (place === "ancient") {
      this.sky = new AncientSky(g, { hemi: this.hemiLight, ambient: this.ambientLight, sun: this.dirLight }, {
        fx: this.fx, puffs: this.puffs, confetti: this.confetti, ripple: (x, z, size) => { this.ripples.push({ x, z, y: 0.07, age: 0, size }); if (this.ripples.length > 30) this.ripples.shift(); },
      });
    }
    if (scenario && place === "camp") {
      this.balls = new Balls({
        level, world: this.levelGroup, builder: this.builder,
        blocked: (x, z, r) => this.blocked(x, z, r),
        ground: (x, z) => this.surfaces?.height(x, z) ?? 0,
        sound: (volume) => audio.sfx("thud", volume),
      });
      this.buildReader();
      this.buildTowerActors();
    }
    if (tutorial) {
      this.spawnTutorialScientists();
      this.lab = this.createSecretLab();
    }
    this.spillTold = false;
    this.spilled = !!level.outside && this.spillZone && this.spill.phase() === "spill";
    if (this.spilled) this.spillBook = CareBook.load(SPILL_CARE_KEY);
    if (place === "site" && !this.shut) this.site = this.createSiteLife();
    if (level.outside) {
      this.buildRiver();
      const { sea } = level.outside;
      if (sea) { this.coast = new Coast(sea, level.width / 2 + BEYOND, (level.centerZ ?? 0) - level.depth / 2 - BEYOND); this.levelGroup.add(this.coast.group); this.levelDisposables.push(this.coast); this.hasWater = true; }
      this.wild = this.createWildlife();
      this.bloom = new Bloom(this.levelGroup, () => audio.sfx("pickup"));
      this.care = this.createCareLife();
      this.bathing = this.createBathing();
      this.tintWater();
      this.levelGroup.traverse((o) => { if (o.userData.spin || o.userData.sway) this.spinners.push(o); });
      this.traffic = this.createTraffic();
    }
    if (scenario) this.nudge = this.createNudge();
    this.spawnNpcs();
    if (scenario && (place === "camp" || level.outside || level.furniture.some((f) => f.kind === "altar"))) this.camp = this.createCampLife();
    if (scenario && (place !== "site" || level.outside)) this.larder.attach({
      basket: () => this.pay("manzana", 1),
      place, level, builder: b, group: this.levelGroup, audio, fx: this.fx, puffs: this.puffs, water: this.water, confetti: this.confetti, player: this.player,
      say: (name, text) => (this.camp ? this.camp.comment(name, text) : this.callbacks.onToast(text, "good")),
      hero: () => heroInfo(this.heroId).name,
      arcade: (id) => this.playArcade(id),
    });
    if (scenario && place === "camp" && level.brooks) this.field.attach({
      level, builder: b, group: this.levelGroup, audio, fx: this.fx, puffs: this.puffs, confetti: this.confetti, player: this.player,
      say: (name, text) => (this.camp ? this.camp.comment(name, text) : this.callbacks.onToast(text, "good")),
      hero: () => heroInfo(this.heroId).name,
      free: (x, z) => this.nav?.nearestFree(x, z) ?? null,
      medic: () => this.npcs.find((n) => n.role === "rescatista") ?? null,
      camera: (species) => this.playArcade("photo", species),
      ants: () => this.playArcade("ants"),
      points: (count) => { this.scenarioPoints += count; this.saveScenarioProgress(); this.pay("mariquita", count >= 14 ? 3 : 2); },
    });
    if (scenario && place === "camp" && level.meadow) this.quests.attach({
      level, builder: b, group: this.levelGroup, audio, fx: this.fx, puffs: this.puffs, water: this.water, embers: this.embers, confetti: this.confetti, player: this.player,
      say: (name, text) => this.camp?.comment(name, text),
      scene: (scene, at) => this.scenes.play(scene, at),
      hero: () => heroInfo(this.heroId).name,
      ripple: (x, z, size) => { this.ripples.push({ x, z, y: 0.07, age: 0, size }); },
      toast: (text) => this.callbacks.onToast(text, "good"),
      free: (x, z) => !this.blocked(x, z, 0.45),
      points: (count) => { this.scenarioPoints += count; this.saveScenarioProgress(); },
      gear: (on) => this.rig.gear(on),
      anchors: () => this.rig,
      classDone: (n) => this.finishClass(n),
      relicsDone: () => this.finishRelics(),
      gloom: (k) => { this.gloom = k; this.applyLight(); },
    });
    if (!scenario && !tutorial) this.gloom = ERA_GLOOM[eraOf(floor)];
    this.mood = scenario || tutorial ? null : new TowerMood(level);
    this.applyLight();
    if (cabin) this.office = this.createOfficeLife();
    if (!tutorial && !scenario) {
      if (!this.visit) this.spawnDebris();
      if (!demo) {
        this.spawnCheeses();
        this.office = this.createOfficeLife();
        this.crowd = this.createCrowd();
      }
    }

    if (tutorial) {
      this.initialFires = TUTORIAL_STAGES.length;
      this.spreadTotal = 999;
      this.spreadRemaining = 999;
      this.cleared = false;
      this.tutorialPhase = "talk";
      this.beginTutorialRoom(0);
    } else if (scenario) {
      const def = getScenario(scenario)!;
      this.extinguisherType = def.extinguisher;
      this.rig.setExtinguisher(def.extinguisher);
      audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[def.extinguisher]);
      this.scenarioTime = def.startTime;
      this.scenarioIntensity = 1;
      this.scenarioSpawnTimer = 0.4;
      this.scenarioCalmed = 0;
      this.scenarioRabbitTimer = 14 + Math.random() * 6;
      this.scenarioTick = -1;
      this.scenarioWave = 0;
      this.scenarioWaveActive = false;
      this.scenarioRemaining = 0;
      this.scenarioPoints = 0;
      this.scenarioUpgrade = 0;
      this.scenarioTimedOut = false;
      this.scenarioHelpers = [];
      this.scenarioTipIndex = 0;
      this.scenarioKidIndex = 0;
      this.camperTalks.clear();
      this.initialFires = 1;
      this.spreadTotal = 999;
      this.spreadRemaining = 999;
      this.cleared = false;
    } else {
      const fireCount = this.visit ? 0 : demo ? (this.menu.fire ? 5 : 0) : Math.min(3 + Math.floor((floor - 1) / 2), 5);
      this.initialFires = fireCount;
      this.pickInitialSpawns(fireCount).forEach((spawn, i) => this.addFire(spawn, -0.25 - i * 0.16));
      this.spreadTotal = 75; // máximo de referencia (1 foco)
      this.spreadRemaining = spreadDelayForFireCount(this.fires.length);
      if (this.visit) {
        // Nadie corre: la gente está en lo suyo desde el principio.
        this.cleared = true;
        for (const npc of this.npcs) { npc.state = "safe"; npc.panicSign.visible = false; this.initSafeOrbit(npc); }
        this.rescuedCount = this.calmed();
      }
    }
    this.elapsed = 0;
    this.cheer = 0;
    this.lastStairNudge = -100;
    this.updateStairState();
    this.emitLevelInfo();
    this.updateCamera(0, true);
    this.emitHud();
    if (!demo) this.warmUp(scenario && (place === "camp" || place === "site") ? getScenario(scenario)?.name ?? null : null);
  }

  /** Envía al mapa el estado actual del escenario (escombros ya retirados, estaciones...). */
  private emitLevelInfo() {
    const level = this.level;
    if (!level) return;
    this.callbacks.onLevel({
      floor: this.floor,
      rooms: (level.zones ?? level.rooms).map((r) => ({ id: r.id, name: r.name, x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, rug: r.rug, hall: r.hall })),
      zoned: !!level.zones,
      walls: level.walls,
      portals: level.portals,
      obstacles: [
        ...level.furniture.filter((f) => !((level.brooks || level.outside) && ["reeds", "water", "pine", "undergrowth", "flower", "vine"].includes(f.kind)) && !["plant", "chair", "cart", "mug", "papers", "box", "cooler", "shelf"].includes(f.kind) && !((level.zones || level.outside) && ["canopy", "crane", "post", "pine"].includes(f.kind))).map(furnitureBounds),
        ...(level.zones || level.outside ? [] : [stairsBounds(level)]),
      ],
      debris: this.debris.filter((d) => !d.cleared).map((d) => ({ x: d.x, z: d.z, w: d.w, d: d.d })),
      stations: level.extinguisherStations
        .filter((st) => st.extinguisher !== "X" || this.xAvailable())
        .map((st) => ({ x: st.x, z: st.z, room: st.room, extinguisher: st.extinguisher })),
      layoutName: level.layoutName,
      npcSpots: level.npcSpots,
      stairs: level.stairs,
      width: level.width,
      depth: level.depth,
      centerZ: level.centerZ,
      ...this.labMap(),
      ...(level.outside && {
        waters: [...this.waterways().map((way) => ({
          width: way.at(way.length * 0.3).width,
          points: Array.from({ length: Math.ceil(way.length / 1.6) + 1 }, (_, i) => way.at(Math.min(way.length - 0.01, i * 1.6))).map(({ x, z }) => ({ x, z })),
        })), ...(level.outside.sea ? [{ width: 40, points: Array.from({ length: 40 }, (_, i) => ({ x: (i / 39 - 0.5) * (level.width + 20), z: shoreAt(level.outside!.sea!, (i / 39 - 0.5) * (level.width + 20)) - 20 })) }] : [])],
        landmarks: [...this.siteDef!.out!.marks, ...this.gateMark(level)],
        marks: mapMarks(level),
        plan: mapPlan(level, this.siteDef!.out!.marks, this.siteDef!.traffic?.road ? { ...this.siteDef!.traffic.road, zebras: this.siteDef!.traffic.zebras } : null),
        trails: level.outside.paths,
        paved: level.bare,
      }),
      ...(level.brooks && {
        waters: this.waterways().map((way) => ({
          width: way.at(way.length * 0.3).width,
          points: Array.from({ length: Math.ceil(way.length / 1.6) + 1 }, (_, i) => way.at(Math.min(way.length - 0.01, i * 1.6))).map(({ x, z }) => ({ x, z })),
        })),
        landmarks: [...LANDMARKS, ...MEADOW_MARKS, ...this.gateMark(level)],
        plan: mapPlan(level, []),
        marks: mapMarks(level, [...ANT_HILLS.map((hill) => ({ icon: "ants" as const, group: "play" as const, name: "Hormigas", ...hill }))]),
        trails: [[[-31, 0], [31, 0]], [[0, -22], [0, 22]], ...LAND_PATHS, ...(level.meadow?.paths ?? [])],
      }),
    });
  }

  /** El plano del tutorial crece hacia el sur al descubrir el laboratorio. */
  private labMap(): Partial<LevelInfo> {
    const map = this.lab?.map;
    if (!map) return {};
    const { level } = this;
    const depth = level.depth + LAB_DEPTH;
    return {
      rooms: [...level.rooms.map((r) => ({ id: r.id, name: r.name, x0: r.x0, x1: r.x1, z0: r.z0, z1: r.z1, rug: r.rug, hall: r.hall })), ...map.rooms],
      walls: [...level.walls, ...map.walls],
      depth, centerZ: LAB_DEPTH / 2,
    };
  }

  /** Framed pictures, hung only on wall segments the generator validated. */
  private buildWallArt() {
    const g = this.levelGroup;
    for (const win of this.level.windows ?? []) {
      const group = new THREE.Group();
      group.position.set(win.x, 0, win.z);
      group.rotation.y = ((4 - win.side) % 4) * (Math.PI / 2);
      this.paintWindow(group, win.w);
      g.add(group);
    }
    for (const riser of this.visit?.risers ?? []) {
      const group = new THREE.Group();
      group.position.set(riser.x, 0, riser.z);
      group.rotation.y = ((4 - riser.side) % 4) * (Math.PI / 2);
      buildRiser(this.builder, group, riser.kind);
      g.add(group);
    }
    for (const art of this.level.wallArt) {
      const orientation = art.orientation ?? 0;
      // Rotate so the poster's front (local +Z) points into the room:
      // 0=north wall -> +Z (south), 1=east wall -> -X (west),
      // 2=south wall -> -Z (north), 3=west wall -> +X (east).
      const rotY = ((4 - orientation) % 4) * (Math.PI / 2);
      const group = new THREE.Group();
      group.position.set(art.x, 0, art.z);
      group.rotation.y = rotY;
      this.paintWallArt(group, art);
      g.add(group);
    }
  }

  /** Ventana a la calle: marco, cielo con su ciudad, cortinas y una maceta en el alféizar. */
  private paintWindow(group: THREE.Group, w: number) {
    const b = this.builder;
    const y = 0.72, h = 0.72;
    b.box(group, 0, y, 0.02, w, h, 0.05, "#a9d8ec", false);
    b.box(group, 0, y - h * 0.3, 0.048, w * 0.98, h * 0.3, 0.008, "#8fb36a", false);
    for (const [x, hh, c] of [[-0.42, 0.26, "#e8b99a"], [-0.24, 0.36, "#f0dcc0"], [-0.05, 0.22, "#c9d6cf"], [0.15, 0.32, "#d9a58c"], [0.36, 0.24, "#f3e7cf"]] as const) b.box(group, x * w, y - h * 0.38 + hh / 2, 0.056, 0.17 * w, hh, 0.008, c, false);
    b.sphere(group, w * 0.3, y + h * 0.28, 0.05, 0.09, "#fff3c4", 1).scale.z = 0.01;
    for (const s of [-1, 1]) { b.soft(group, s * w / 2, y, 0.06, 0.08, h + 0.12, 0.13, "#fbf1dc", 0.02); b.soft(group, 0, y + s * h / 2, 0.06, w + 0.08, 0.08, 0.13, "#fbf1dc", 0.02); for (let i = 0; i < 3; i++) b.cylinder(group, s * (w / 2 - 0.05 - i * 0.055), y, 0.12, 0.034, h, i % 2 ? "#e9b48f" : "#f3cba8"); }
    b.box(group, 0, y, 0.065, 0.045, h, 0.04, "#fbf1dc");
    b.soft(group, 0, y - h / 2 - 0.05, 0.13, w + 0.24, 0.06, 0.24, "#c08a58", 0.02);
    b.taper(group, w * 0.3, y - h / 2 + 0.04, 0.16, 0.05, 0.065, 0.11, "#c9704a"); for (let i = 0; i < 5; i++) b.sphere(group, w * 0.3 + Math.cos(i * 1.3) * 0.05, y - h / 2 + 0.14, 0.16 + Math.sin(i * 1.3) * 0.05, 0.06, i % 2 ? "#6d9a4e" : "#f2a6b8");
  }

  /** Tablones anchos con juntas y una alfombra trenzada redonda. */
  private buildCabinFloor() {
    const b = this.builder;
    const g = this.levelGroup;
    const { width, depth } = this.level;
    const tones = ["#c99a66", "#bf8f5b", "#d2a672", "#c4945f"];
    const rows = Math.round(depth / 0.5);
    for (let r = 0; r < rows; r++) {
      const z = -depth / 2 + (r + 0.5) * (depth / rows);
      const cut = -width / 2 + width * (0.3 + ((r * 37) % 40) / 100);
      const parts: Array<[number, number]> = [[-width / 2, cut], [cut, width / 2]];
      parts.forEach(([a, c], i) => b.flat(g, (a + c) / 2, 0.018, z, c - a - 0.03, depth / rows - 0.03, tones[(r * 2 + i * 3) % 4]));
    }
    const floor = this.homeFloor;
    if (floor !== null) {
      // Cada habitación con su suelo: baldosa en cocina y baño, piedra abajo.
      for (const room of this.level.rooms) {
        const [tile, joint] = room.name === "Baño" ? ["#cfe6ea", "#9cc3cc"] : room.name === "Cocina" ? ["#f0dfc0", "#d98e6a"] : room.name === "Subterráneo" ? ["#a9a498", "#96917f"] : ["", ""];
        if (tile) for (let i = 0, x = room.x0 + 0.45; x < room.x1 - 0.1; x += 0.9, i++) for (let j = 0, z = room.z0 + 0.45; z < room.z1 - 0.1; z += 0.9, j++) b.flat(g, x, 0.021, z, 0.87, 0.87, (i + j) % 2 ? joint : tile);
      }
      if (isEntry(floor)) b.soft(g, 0, 0.025, depth / 2 - 0.65, 1.3, 0.03, 0.7, "#6f8a4a", 0.01);
      return;
    }
    ["#a8513a", "#f0dcb4", "#c9703f", "#f0dcb4", "#5f8a5a"].forEach((color, i) => {
      b.taper(g, 0.4, 0.022 + i * 0.003, -0.7, 1.65 - i * 0.3, 1.65 - i * 0.3, 0.006, color, 28);
    });
    b.soft(g, 0, 0.025, depth / 2 - 0.65, 1.3, 0.03, 0.7, "#6f8a4a", 0.01);
  }

  /** Las dos ventanas de la esquina: las mismas que se ven desde el campamento. */
  private buildCabinWindows() {
    const b = this.builder;
    const g = this.levelGroup;
    const { sill, head, north, east } = CABIN_WINDOWS;
    const right = CABIN_W / 2;
    const back = -CABIN_D / 2;
    const tall = head - sill;
    const span = right - north.from;
    const cx = (right + north.from) / 2;
    const deep = east.to - back;
    const cz = (back + east.to) / 2;
    for (const [x, z] of [[north.from, back], [right, back], [right, east.to]]) b.soft(g, x, (head + 0.08) / 2, z, 0.2, head + 0.08, 0.2, "#7a5638", 0.03);
    b.soft(g, cx, head, back, span, 0.13, 0.2, "#8a5a38", 0.03);
    b.soft(g, right, head, cz, 0.2, 0.13, deep, "#8a5a38", 0.03);
    b.box(g, cx, sill + tall / 2, back, 0.06, tall, 0.06, "#8a5a38");
    b.box(g, cx, sill + tall * 0.55, back, span, 0.05, 0.05, "#8a5a38");
    b.box(g, right, sill + tall / 2, cz, 0.06, tall, 0.06, "#8a5a38");
    b.box(g, right, sill + tall * 0.55, cz, 0.05, 0.05, deep, "#8a5a38");
    // Pinos al otro lado del cristal y la claridad que entra por el suelo.
    for (const [x, h] of [[0.35, 0.95], [0.95, 1.15], [1.65, 0.85]]) b.taper(g, north.from + x, h / 2 - 0.02, back - 0.42, 0.34, 0.02, h, "#4f7a4c", 7);
    b.flat(g, cx, 0.03, back + 0.95, span * 0.8, 1.1, "#ffe9b0", 0.32);
    // Cortinas recogidas y las margaritas que alguien deja en el alféizar.
    for (const x of [north.from + 0.2, right - 0.24]) b.taper(g, x, head - 0.36, back + 0.16, 0.06, 0.12, 0.6, "#d9664a", 8);
    b.taper(g, cx + 0.4, sill + 0.16, back + 0.02, 0.07, 0.09, 0.14, "#c9703f", 10);
    for (let i = 0; i < 4; i++) {
      const x = cx + 0.33 + i * 0.05;
      const y = sill + 0.33 + (i % 2) * 0.06;
      b.cylinder(g, x, y - 0.06, back + 0.02, 0.008, 0.16, "#5d8a45");
      b.sphere(g, x, y + 0.03, back + 0.03, 0.045, "#fffaf0", 0.6);
      b.sphere(g, x, y + 0.045, back + 0.05, 0.018, "#f2b33d");
    }
  }

  /** Suelo de tierra apisonada, alfombra, postes y el arranque del techo de lona. */
  private buildTentFloor() {
    const b = this.builder;
    const g = this.levelGroup;
    const { rooms: [room], palette } = this.level;
    for (let i = 0; i < 9; i++) b.taper(g, -2.6 + ((i * 1.7) % 5.2), 0.014, -2.1 + ((i * 1.13) % 4.2), 0.5, 0.5, 0.006, i % 2 ? "#a98a5c" : "#c0a577", 12);
    b.soft(g, 0.1, 0.022, 0.25, 3.3, 0.03, 2.3, room.rug, 0.012);
    for (const z of [-0.72, 0.25, 1.22]) b.box(g, 0.1, 0.041, z, 3.1, 0.008, 0.14, room.accent, false);
    b.soft(g, 0, 0.022, TENT_D / 2 - 0.4, 1.2, 0.03, 0.5, palette.wallTrim, 0.012);
    const back = -TENT_D / 2;
    const table = this.level.furniture.find((f) => f.kind === "altar");
    if (table) {
      // Flores por dentro: guirnaldas en la lona, pétalos en el suelo y las tallas en su mesa.
      const petals = ["#f4a6b8", "#fff3ea", "#f7cf6b", "#c9a7e4", "#f08a8a", "#8fc0e0"];
      for (let i = 0; i < 19; i++) { const k = i / 18; blossom(b, g, -TENT_W / 2 + 0.3 + k * (TENT_W - 0.6), 1.62 + Math.sin(k * Math.PI) * 0.72 - Math.abs(Math.sin(k * Math.PI * 4)) * 0.16, back + 0.2, 0.12 + (i % 3) * 0.02, petals[i % 6]); }
      for (let i = 0; i < 13; i++) { const flower = blossom(b, g, -TENT_W / 2 + 0.2, 1.02 - Math.abs(Math.sin(i * 0.8)) * 0.14, back + 0.4 + i * 0.36, 0.1, petals[(i * 2 + 1) % 6]); flower.rotation.set(0, Math.PI / 2, 0); }
      for (let i = 0; i < 26; i++) b.taper(g, -2.7 + ((i * 1.37) % 5.4), 0.045, -1.4 + ((i * 0.91) % 3.6), 0.055, 0.055, 0.008, petals[i % 6], 7);
      for (const [x, z] of [[-0.9, -1.2], [2.75, -1.35]]) { b.taper(g, x, 0.17, z, 0.13, 0.18, 0.34, "#c9703f", 14); for (let i = 0; i < 5; i++) { b.cylinder(g, x + Math.cos(i * 1.3) * 0.08, 0.5, z + Math.sin(i * 1.3) * 0.08, 0.01, 0.4, "#5f8f49"); blossom(b, g, x + Math.cos(i * 1.3) * 0.13, 0.7 + (i % 2) * 0.1, z + Math.sin(i * 1.3) * 0.13, 0.09, petals[(i + 2) % 6], -0.4); } }
      for (const id of shownStatues(this.quests.save.statues)) {
        const slot = altarSlot(id);
        const stand = new THREE.Group();
        stand.position.set(table.x + slot.x, slot.y, table.z + slot.z);
        buildStatue(b, stand, id);
        g.add(stand);
      }
    }
    // La lona del fondo termina en punta, con franjas, y el mástil la sostiene.
    b.gable(g, 0, 1.15, back - 0.02, TENT_W + 0.2, 1.35, 0.1, palette.wall);
    b.gable(g, 0, 1.2, back + 0.045, TENT_W * 0.5, 0.72, 0.03, palette.wallTrim);
    for (const x of [-TENT_W / 2 + 0.1, 0, TENT_W / 2 - 0.1]) b.cylinder(g, x, x ? 0.75 : 1.3, back + 0.2, 0.055, x ? 1.5 : 2.6, "#8a6242");
    for (let i = 0; i < 5; i++) {
      const t = i / 4;
      b.sphere(g, -2.4 + t * 4.8, 1.5 - Math.sin(t * Math.PI) * 0.22, back + 0.24, 0.05, ["#ffe08a", "#ffb46b", "#fff1c8"][i % 3]);
    }
  }

  /** Motivo de cada cuadro; los carteles enseñan una clase de fuego y su color. */
  private paintWallArt(group: THREE.Group, art: LevelDef["wallArt"][number]) {
    const b = this.builder;
    const pick = Math.abs(Math.floor(art.x * 37 + art.z * 53));
    const w = art.w - 0.12;
    const frame = ["#8a6242", "#fbf3e0", "#5f8a82", "#d9a14f"][pick % 4];
    b.soft(group, 0, 0.66, 0, art.w, 0.52, 0.045, frame, 0.015);
    b.box(group, 0, 0.66, 0.021, w, 0.4, 0.012, art.color, false);
    const y = 0.66;
    const disc = (x: number, dy: number, r: number, color: string, stretch = 1) => {
      b.sphere(group, x, y + dy, 0.03, r, color, stretch).scale.z = 0.014;
    };
    if (art.isPoster && art.posterType) {
      const v = FIRE_VISUALS[art.posterType];
      b.box(group, 0, y - 0.15, 0.029, w, 0.1, 0.006, v.background, false);
      disc(-w * 0.2, 0.03, 0.09, "#f08a3c", 1.25);
      disc(-w * 0.2, 0.0, 0.05, "#ffd86b", 1.2);
      b.soft(group, w * 0.18, y + 0.01, 0.034, 0.11, 0.2, 0.02, v.background, 0.008);
      b.box(group, w * 0.18, y + 0.13, 0.034, 0.05, 0.04, 0.012, "#2b2522", false);
      return;
    }
    switch (Math.floor(pick / 4) % 4) {
      case 0: // Montañas al atardecer.
        disc(w * 0.22, 0.08, 0.06, "#f2a04e");
        b.gable(group, -w * 0.16, y - 0.2, 0.03, w * 0.55, 0.28, 0.008, "#7f9fb0");
        b.gable(group, w * 0.2, y - 0.2, 0.036, w * 0.5, 0.19, 0.008, "#6f9a7c");
        break;
      case 1: // Retrato del conejo fundador.
        for (const s of [-1, 1]) disc(s * 0.05, 0.12, 0.035, "#fffaf0", 2.1);
        disc(0, 0.01, 0.105, "#fffaf0");
        for (const s of [-1, 1]) disc(s * 0.04, 0.02, 0.014, "#2b2522", 1.3);
        disc(0, -0.02, 0.016, "#e07f90");
        b.box(group, 0, y - 0.15, 0.032, 0.24, 0.1, 0.008, "#5f6fa0", false);
        break;
      case 2: { // Bodegón de zanahoria.
        const carrot = b.taper(group, 0, y - 0.03, 0.032, 0.008, 0.07, 0.25, "#ee8434", 8);
        carrot.scale.z = 0.12;
        for (const s of [-1, 0, 1]) disc(s * 0.05, 0.14, 0.032, "#7bab55", 1.5);
        break;
      }
      default: // Abstracto de colores.
        disc(-w * 0.2, 0.04, 0.12, "#e2806a");
        disc(w * 0.06, -0.05, 0.1, "#5f9c96");
        b.box(group, w * 0.27, y + 0.03, 0.03, 0.12, 0.2, 0.006, "#f0c25a", false);
    }
  }

  private buildRoom(room: RoomDef) {
    const b = this.builder;
    const g = this.levelGroup;
    const palette = this.level.palette;
    const w = room.x1 - room.x0;
    const d = room.z1 - room.z0;
    const cx = (room.x0 + room.x1) / 2;
    const cz = (room.z0 + room.z1) / 2;
    const s = this.level.stairs;
    const isStairsRoom = !this.level.tutorial && s.x >= room.x0 && s.x <= room.x1 && s.z >= room.z0 && s.z <= room.z1;
    if (this.level.tutorial) { this.buildClassLab(room); return; }
    const noble = eraOf(this.level.floor) === "executive";
    if (room.hall) { this.buildHallFloor(room, noble); return; }
    b.flat(g, cx, 0.012, cz, w - 0.25, d - 0.25, palette.floor);
    if (noble) b.flat(g, cx, 0.0155, cz, w - 0.76, d - 0.76, "#d2a53c");
    b.flat(g, cx, 0.019, cz, w - 1.0, d - 1.0, room.rug);
    if (isStairsRoom) {
      // Vestíbulo de la escalera: suelo ajedrezado cálido y una alfombra
      // de seguridad con la huella exacta de la escalera.
      const tile = 0.62;
      const cols = Math.floor((w - 0.9) / tile);
      const rows = Math.floor((d - 0.9) / tile);
      const startX = room.x0 + (w - cols * tile) / 2 + tile / 2;
      const startZ = room.z0 + (d - rows * tile) / 2 + tile / 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const shade = (r + c) % 2 === 0 ? (noble ? "#f6f1e6" : "#e3d3b5") : noble ? "#d9b75a" : "#d3c09d";
          b.flat(g, startX + c * tile, 0.023, startZ + r * tile, tile - 0.03, tile - 0.03, shade);
        }
      }
      const matX = s.x + STAIRS_LAYOUT.offsetX;
      b.flat(g, matX, 0.027, s.z, 3.5, 2.2, palette.stair);
      b.flat(g, matX, 0.031, s.z, 3.24, 1.94, noble ? "#7b1f30" : "#4f4336");
      // Flechas en el suelo señalando la subida.
      for (const offset of [1.92, 2.2]) {
        for (const side of [-1, 1]) {
          const chevron = b.box(g, s.x + offset, 0.035, s.z + side * 0.11, 0.36, 0.015, 0.075, "#e0a54c", false);
          chevron.rotation.y = side * Math.PI / 4;
        }
      }
      return;
    }
    // A perimeter track makes both sides of each furniture island readable.
    for (const side of [-1, 1]) {
      b.flat(g, cx, 0.024, cz + side * (d / 2 - 1.0), w - 1.9, 0.045, "#efe6d6");
      b.flat(g, cx + side * (w / 2 - 1.0), 0.024, cz, 0.045, d - 1.9, "#efe6d6");
    }
  }

  /** Sala de clase del tutorial: baldosa clara, tuberías, pantallas y tubos de muestras. */
  private buildClassLab(room: RoomDef) {
    const b = this.builder;
    const g = this.levelGroup;
    const w = room.x1 - room.x0;
    const d = room.z1 - room.z0;
    const cx = (room.x0 + room.x1) / 2;
    const cz = (room.z0 + room.z1) / 2;
    const stage = TUTORIAL_STAGES[room.id];
    const color = stage ? FIRE_VISUALS[stage.fireType].background : "#5fb0a6";
    const [cols, rows] = [10, 8];
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
      b.flat(g, room.x0 + (i + 0.5) * (w / cols), 0.018, room.z0 + (j + 0.5) * (d / rows), w / cols - 0.035, d / rows - 0.035, (i + j) % 2 ? "#e9f0ef" : "#dde8e8");
    }
    // Banda con el color de la clase y una base redonda bajo cada extintor.
    for (const side of [-1, 1]) b.flat(g, cx, 0.023, cz + side * (d / 2 - 0.62), w - 1.7, 0.09, color);
    if (stage) for (const spot of tutorialStationSpots(room, stage.covers.length)) {
      b.cylinder(g, spot.x, 0.02, spot.z, 0.62, 0.012, color, false);
      b.cylinder(g, spot.x, 0.024, spot.z, 0.52, 0.012, "#f7fbfa", false);
    }
    // Tuberías sobre el muro del fondo, con sus abrazaderas y una válvula.
    [["#d9674f", 1.16, 0.055], ["#5f9fb8", 1.29, 0.04]].forEach(([tint, y, r]) => {
      b.cylinder(g, cx, y as number, room.z0, r as number, w, tint as string).rotation.z = Math.PI / 2;
    });
    for (const dx of [-2.6, 0, 2.6]) b.box(g, cx + dx, 1.2, room.z0, 0.09, 0.3, 0.16, "#7f9ba1");
    const valve = b.hoop(g, cx - 1.7, 1.18, room.z0 + 0.12, 0.1, 0.022, "#e0b24c");
    valve.rotation.x = -0.4;
    // Pantalla con gráficas y dos tubos de muestras en la esquina.
    const sx = cx + 1.25;
    b.soft(g, sx, 0.7, room.z0 + 0.19, 0.62, 0.42, 0.06, "#33454d", 0.02);
    [0.12, 0.22, 0.16, 0.28].forEach((h, i) => b.box(g, sx - 0.2 + i * 0.13, 0.54 + h / 2, room.z0 + 0.225, 0.08, h, 0.012, i % 2 ? color : "#74e0c8", false));
    for (const [dx, h] of [[0.34, 0.74], [0.68, 0.54]]) {
      const x = room.x1 - dx;
      const z = room.z0 + 0.36;
      b.cylinder(g, x, 0.06, z, 0.14, 0.12, "#5b7680");
      const tube = new THREE.Mesh(b.unitCylinder, b.mat(color, { transparent: true, opacity: 0.66 }));
      tube.position.set(x, 0.12 + h / 2, z);
      tube.scale.set(0.21, h, 0.21);
      g.add(tube);
      b.cylinder(g, x, 0.15 + h, z, 0.12, 0.06, "#5b7680");
    }
  }

  private buildPortalMarkings() {
    const b = this.builder;
    for (const portal of this.level.portals) {
      const color = portal.shortcut ? "#53b6a4" : "#e3b468";
      const alongX = portal.w < portal.d;
      b.flat(this.levelGroup, portal.x, 0.031, portal.z, portal.w, portal.d, color);
      for (const side of [-1, 1]) {
        const x = portal.x + (alongX ? side * 0.65 : 0);
        const z = portal.z + (alongX ? 0 : side * 0.65);
        for (const half of [-1, 1]) {
          const chevron = b.box(this.levelGroup,
            x + (alongX ? 0 : half * 0.12), 0.038,
            z + (alongX ? half * 0.12 : 0), 0.36, 0.015, 0.055,
            portal.shortcut ? "#3e8776" : "#a88756", false);
          chevron.rotation.y = (alongX ? Math.PI / 2 : 0) + side * half * Math.PI / 4;
        }
      }
    }
  }

  /**
   * Suelo del escenario: tierra, manchas de hierba y un sendero de piedras que
   * sigue el recorrido en S. Todo se hornea en el batch estático.
   */
  private buildScenarioGround() {
    const def = getScenario(this.scenarioId!);
    if (!def) return;
    const b = this.builder;
    const g = this.levelGroup;
    const { width, depth } = this.level;
    // Los caminos del centro acaban donde siempre; los de fuera siguen desde ahí.
    const coreW = CORE.w;
    const coreD = CORE.d;
    const rng = groundRandom(this.level.seed);
    const ground = def.ground;
    // Cada capa de suelo tiene una altura única por elemento: así ninguna cara
    // queda coplanar con otra y el pasto deja de parpadear (z-fighting).
    const patches = groundPatches(width, depth, rng, this.level.centerZ);
    // La Pradera es más verde: otros tonos, manchas mayores y menos tierra.
    if (this.level.meadow) b.flat(g, 0, 0.0135, MEADOW.z, MEADOW.w, MEADOW.d, "#84854f");
    let from = g.children.length;
    const paint = (layer: number) => { paintLayer(g, from, layer); from = g.children.length; };
    patches.grass.forEach((p, i) => { const lush = inMeadow(p.z); b.cylinder(g, p.x, 0.020 + i * 0.00005, p.z, p.r * (lush ? 1.25 : 1), 0.008, lush ? i % 3 ? "#7a9650" : "#688544" : i % 3 === 0 ? ground.grassDark : ground.grass); });
    paint(0);
    patches.dirt.forEach((p, i) => { const lush = inMeadow(p.z); if (!lush || i % 2) b.cylinder(g, p.x, 0.041 + i * 0.00004, p.z, p.r * (lush ? 0.8 : 1), 0.007, lush ? "#7d6d48" : ground.dirtDark); });
    paint(1);
    // Explanada del centro seguro: plaza de piedra con losas y caminos de
    // piedra hacia los arcos, la casona y la carpa de salida.
    const cx = def.center.x;
    const cz = def.center.z;
    b.cylinder(g, cx, 0.060, cz, def.center.radius * 0.6, 0.008, "#9c9382");
    b.cylinder(g, cx, 0.0615, cz, def.center.radius * 0.6 - 0.35, 0.008, "#ada391");
    let stoneLayer = 0;
    const stoneY = () => 0.067 + stoneLayer++ * 0.00001;
    const plazaRings = [1.2, 2.4, 3.6, 4.7];
    plazaRings.forEach((rad, ringIndex) => {
      const count = 6 + ringIndex * 4;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + ringIndex * 0.3;
        const sx = cx + Math.cos(a) * rad + (rng() - 0.5) * 0.12;
        const sz = cz + Math.sin(a) * rad + (rng() - 0.5) * 0.12;
        b.cylinder(g, sx, stoneY(), sz, 0.3 + rng() * 0.12, 0.006, (i + ringIndex) % 2 ? "#b6ab97" : "#a49a86");
      }
    });
    paint(2);
    const ring: Array<[number, number]> = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      ring.push([cx + Math.cos(a) * 6.4, cz + Math.sin(a) * 6.4]);
    }
    // Sendero en anillo alrededor del centro y caminos anchos a los bordes
    // del norte, oeste y este. Al sur, los caminos llevan a los puentes del río.
    const spokes: Array<[number, number]> = [
      [cx, cz + 8], [cx, coreD / 2 - 2.9],
      [cx - 8, cz], [-coreW / 2 + 2.6, cz],
      [cx + 8, cz], [coreW / 2 - 2.6, cz],
    ];
    const trails: Array<Array<[number, number]>> = [...LAND_PATHS, ...(this.level.meadow?.paths ?? [])].flatMap((line) => line.slice(1).map((p, i): Array<[number, number]> => [line[i], p]));
    const bridgeX = [-15, 0, 15];
    const riverZ = -14;
    for (const bx of bridgeX) {
      // Los caminos a los puentes salen del arco sur, no del centro: así no
      // cruzan la casona ni las mesas de las esquinas.
      trails.push([[cx, -8], [bx, -10.4]]);
      trails.push([[bx, riverZ - 3.5], [bx, -coreD / 2 + 2]]);
      trails.push([[bx, -coreD / 2 + 2], [bx - 8, -coreD / 2 + 2.6]]);
      trails.push([[bx, -coreD / 2 + 2], [bx + 8, -coreD / 2 + 2.6]]);
    }
    // Senderos de los puentes de cuerda, en los extremos del río.
    for (const bx of [-29.2, 29.2]) {
      const inward = bx < 0 ? 7 : -7;
      trails.push([[bx, 0], [bx, -8]]);
      trails.push([[bx, -8], [bx, riverZ + 2.9]]);
      trails.push([[bx, riverZ - 2.9], [bx, -coreD / 2 + 2]]);
      trails.push([[bx, -coreD / 2 + 2], [bx + inward, -coreD / 2 + 2.6]]);
    }
    const lines: Array<Array<[number, number]>> = [
      ...ring.map((p, i): Array<[number, number]> => [p, ring[(i + 1) % ring.length]]),
      ...spokes.map((p): Array<[number, number]> => [[cx, cz], p]),
      ...trails,
      [[cx + 2.6, cz + 4.8], [cx + 4.3, cz + 5.4]],
      [[cx + 4.3, cz + 5.4], [cx + 6.1, cz + 5.6]],
      [[cx - 2.6, cz - 2.0], [cx, cz - 2.8]],
    ];
    for (const [a, c] of lines) {
      const [ax, az] = a;
      const [bx, bz] = c;
      const dist = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(1, Math.round(dist / 0.9));
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const x = ax + (bx - ax) * t + (rng() - 0.5) * 0.22;
        const z = az + (bz - az) * t + (rng() - 0.5) * 0.22;
        b.cylinder(g, x, stoneY(), z, 0.42 + rng() * 0.16, 0.006, ground.path);
      }
    }
    paint(3);
  }

  /** El río entero en una sola cinta cerrada: orilla, agua, fondo y dos capas de ondas. */
  /** El mar, donde lo hay. */
  private coast: Coast | null = null;
  private buildRiver() {
    const def = this.scenarioId ? getScenario(this.scenarioId) : undefined;
    if (!def) return;
    let seed = (this.level.seed ^ 0x9e3779b1) >>> 0;
    const rng = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ (t + Math.imul(t ^ (t >>> 14), 61 | t));
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const { meadow } = this.level;
    const wild = this.level.wild ?? this.level.outside;
    const streams = wild?.streams.map((s) => new Stream(s)) ?? [...brookStreams(), ...(meadow?.streams ?? []).map((s) => new Stream(s))];
    const lakes = meadow ? [meadow.lake, ...(meadow.ponds ?? [])] : [];
    const ribbon = (pad: number, y: number, mat: THREE.Material, order = 0) => {
      const shapes = wild ? [...streams.map((s) => s.ribbon(pad, y)), ...[wild.lake, ...(wild.ponds ?? [])].map((l) => lakeDisc(l, pad, y))] : [riverRibbon(pad, y), ...streams.map((s) => s.ribbon(pad, y - 0.0015)), ...lakes.map((l) => lakeDisc(l, pad, y))];
      for (const geo of shapes) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.renderOrder = order;
        mesh.userData.dynamic = true;
        mesh.receiveShadow = !(mat instanceof THREE.MeshBasicMaterial);
        this.levelGroup.add(mesh);
        this.levelDisposables.push(geo);
      }
      this.levelDisposables.push(mat);
    };
    const paint = (color: string) => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
    // Junto al mar, la orilla es de arena mojada y roca clara, no de barro.
    const coastal = !!wild?.sea;
    const { bed } = wild ?? {};
    if (bed) {
      const mat = paint(biomeOf(this.scenarioId).bed);
      for (const geo of [...bed.streams.map((s) => new Stream(s).ribbon(0.5, 0.082)), ...[bed.lake, ...(bed.ponds ?? [])].map((l) => lakeDisc(l, 0.5, 0.082))]) {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.userData.dynamic = true;
        mesh.receiveShadow = true;
        this.levelGroup.add(mesh);
        this.levelDisposables.push(geo);
      }
      this.levelDisposables.push(mat);
    }
    ribbon(0.34, 0.086, paint(coastal ? "#d3b176" : "#7d6a48"));
    ribbon(0.16, 0.09, paint(coastal ? "#a99b86" : "#6b5839"));
    for (const [pad, y, color] of (coastal ? [[0, 0.094, "#3fa9c4"], [-0.34, 0.098, "#5fc6cd"]] : [[0, 0.094, "#3f86a6"], [-0.34, 0.098, "#4b9cbd"]]) as Array<[number, number, string]>) {
      const mat = paint(color);
      mat.defines = { MIRROR: "" };
      this.hasWater = true;
      ribbon(pad, y, mat);
      if (this.level.outside) this.riverPaint.push({ mat, clear: new THREE.Color(color) });
    }
    {
      for (let layer = 0; layer < 2; layer++) {
        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 128;
        const ctx = canvas.getContext("2d")!;
        ctx.clearRect(0, 0, 256, 128);
        const streaks = layer === 0 ? 9 : 7;
        for (let i = 0; i < streaks; i++) {
          const sy = 14 + rng() * 100;
          const sx = rng() * 256;
          const len = 30 + rng() * 58;
          const thick = 3 + rng() * 4;
          ctx.fillStyle = layer === 0 ? "rgba(214,244,250,0.75)" : "rgba(158,224,240,0.62)";
          for (const ox of [sx - 256, sx, sx + 256]) {
            ctx.beginPath();
            ctx.ellipse(ox, sy, len / 2, thick / 2, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        for (let i = 0; i < 6; i++) {
          const sy = 10 + rng() * 108;
          const sx = rng() * 256;
          ctx.fillStyle = "rgba(240,252,255,0.8)";
          for (const ox of [sx - 256, sx, sx + 256]) {
            ctx.beginPath();
            ctx.ellipse(ox, sy, 5 + rng() * 6, 1.6, 0, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.colorSpace = THREE.SRGBColorSpace;
        const mat = new THREE.MeshBasicMaterial({
          map: tex,
          transparent: true,
          opacity: layer === 0 ? 0.9 : 0.6,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        ribbon(-0.24, 0.104 + layer * 0.004, mat, 2 + layer);
        this.levelDisposables.push(tex);
        this.riverFlow.push({ mat, speed: layer === 0 ? 1.7 : 1.0 });
      }
    }
  }

  /** Cursos de agua del sitio: el río del campamento, o arroyos y lago. */
  private waterways(): Waterway[] {
    const { meadow } = this.level;
    const wild = this.level.wild ?? this.level.outside;
    const ways = (map: WildMap): Waterway[] => [...map.streams.map((s) => new Stream(s)), ...[map.lake, ...(map.ponds ?? [])].map(({ x, z, r }): Waterway => {
      const loop = r * 0.66;
      return { length: loop * Math.PI * 2, at: (d) => { const a = d / loop; return { x: x + Math.cos(a) * loop, z: z + Math.sin(a) * loop, facing: -a, width: r * 0.68 }; } };
    })];
    return wild ? ways(wild) : [CAMP_RIVER, ...brookStreams(), ...(meadow ? ways(meadow) : [])];
  }

  private party: ForestParty | null = null;
  /** De noche, la cabaña arreglada tiene luz en las ventanas; dentro, brillan las lámparas. */
  private lightHome(t: number) {
    if (!this.night || !home.fixed) return;
    const plot = this.place === "camp" ? this.level.furniture.find((f) => f.id === "forest-home") : undefined;
    if (plot) {
      const [cos, sin] = [Math.cos(plot.rot), Math.sin(plot.rot)];
      for (const [i, [x, y, z]] of HOUSE_WINDOWS.entries()) this.fx.glow(plot.x + x * cos + z * sin, y, plot.z - x * sin + z * cos, 1.15, 0.42 + Math.sin(t * 1.4 + i * 2) * 0.05);
    }
    if ((this.level.lodge ?? 0) >= HOME_MAIN) for (const f of this.level.furniture) if (f.kind === "lamp" || f.kind === "fireplace") this.fx.glow(f.x, f.kind === "lamp" ? f.h * 0.9 : 0.5, f.z, 2.4, 0.3 + Math.sin(t * 2 + f.x) * 0.04);
  }
  private fauna: FaunaLife | null = null;
  private faunaBook = new FaunaBook();
  /** Mirar un animal: su ficha, y si es nuevo, al álbum. */
  private observeFauna(kind: FaunaKind) {
    const { faunaBook: book } = this;
    const fresh = book.add(kind.id);
    if (this.camp) this.camp.comment(kind.name, kind.fact); else this.guide?.say(kind.name, kind.fact);
    if (!fresh) return;
    audio.sfx("pickup");
    this.pay("mariquita", 2);
    this.callbacks.onToast(`${kind.name}, al álbum. ${book.hint(this.scenarioId ? faunaPlaces(this.scenarioId, this.place, this.level) : [])}`, "good");
    if (book.done) { this.burstConfetti(this.player.x, 1, this.player.z, 60); this.callbacks.onUnlock("degu"); }
  }

  private floraBook = new FloraBook();
  /** El letrero que se está leyendo: la cámara se acerca a él. */
  private signLook: { x: number; z: number } | null = null;
  /** Leer un letrero: la planta, su dato y, si es nueva, al herbario. */
  private readFlora(id: FloraId, at: { x: number; z: number }) {
    const { floraBook: book } = this, kind = floraKind(id), fresh = book.add(id);
    this.resetInput();
    this.actionCooldown = 0.4;
    this.openScenarioDialogue(null, `${kind.name} · ${kind.latin}`, kind.fact, null);
    this.signLook = { x: at.x, z: at.z };
    if (!fresh) return;
    audio.sfx("pickup");
    this.pay("rosa", 1);
    this.callbacks.onToast(`${kind.name}, al herbario. ${book.hint(this.level.flora ?? [], (zone) => getScenario(zone as ScenarioId)?.name ?? zone)}`, "good");
    if (book.done) { this.pay("rosa", 10); this.burstConfetti(this.player.x, 1, this.player.z, 60); }
  }

  private createWildlife(): Wildlife {
    return new Wildlife({
      ways: this.level.wild || this.level.outside || this.level.brooks ? this.waterways() : undefined,
      level: this.level, world: this.levelGroup, player: this.player, puffs: this.puffs, water: this.water,
      blocked: (x, z, r) => blocksPoint(this.colliders, x, z, r),
      ripple: (x, z, size) => { this.ripples.push({ x, z, y: 0.12, age: 0, size }); },
      sound: (name, volume) => audio.nature(name, volume),
      isNight: () => this.sky?.night ?? this.night,
      busy: () => this.scenarioWaveActive || this.fires.length > 0,
    });
  }

  /** Anya lee junto a la ventana de atrás de la casona. */
  private buildReader() {
    const cabin = this.level.furniture.find((f) => f.kind === "cabin");
    if (!cabin) return;
    const rig = createRabbit(this.mobile, { costume: "campero", look: { ...FOX_LOOKS.anya, head: "none", gear: ["scarf", "book"] } });
    rig.root.scale.setScalar(0.66);
    rig.root.position.set(cabin.x + cabin.w / 2 - CABIN_NOOK.w / 2 + 0.08, 0.42, cabin.z - cabin.d / 2 + 0.72);
    // De medio lado: se la reconoce desde el campamento y desde la torre de Olmo.
    rig.root.rotation.y = 2.35;
    this.actorsGroup.add(rig.root);
    this.reader = rig;
    rig.root.visible = this.mate !== "anya";
  }

  /** Torre de observación: conejo vigía con binoculares y banderín verde ondeando. */
  private buildTowerActors() {
    for (const tower of this.level.furniture) if (tower.kind === "tower") this.buildTower(tower);
  }

  private buildTower(tower: LevelDef["furniture"][number]) {
    const north = tower.z > 0;
    // Vigía: conejo con binoculares que mira siempre al campamento, barriendo
    // el horizonte despacio de un lado a otro.
    const name = SCENE_NAMES[tower.id] ?? "Guardabosques";
    const at = { x: tower.x + 0.42, z: tower.z - 0.3 };
    const npc = this.makeNpc({ id: `ranger-${tower.id}`, roomId: 0, ...at }, "campero", {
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
    this.rangers.push({ id: tower.id, npc, tools, facing: north ? Math.PI : 0.35 });
    this.levelDisposables.push(barrelGeo, lensGeo, bridgeGeo, binoMat, lensMat);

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
    this.levelGroup.add(mesh);
    this.levelDisposables.push(geo, mat);
    this.towerFlags.push({ geometry: geo, base, width: flagW });
  }

  // Room name labels removed - no 3D signs to avoid black stripes
  private buildSigns() {
    // Intentionally left empty to remove room name plates
  }

  /** Carteles de los extintores: siempre de cara a quien mira, y se apartan si taparían la vista. */
  private signs: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>[] = [];
  private turnSigns() {
    const { eye } = this.viewCam;
    for (const sign of this.signs) {
      const { position, material } = sign;
      const [dx, dz] = [eye.position.x - position.x, eye.position.z - position.z];
      sign.rotation.y = this.chasing ? Math.atan2(dx, dz) : Math.PI / 4;
      material.opacity = this.chasing ? signAlpha(Math.hypot(dx, dz)) : 1;
      sign.visible = material.opacity > 0.02;
    }
  }

  /** Estaciones: cada extintor con su forma real y su cartel de cara a la cámara. */
  private buildExtinguisherStations(g: THREE.Object3D = this.levelGroup, stations = this.level.extinguisherStations, junk: Array<{ dispose: () => void }> = this.levelDisposables) {
    for (const st of stations) {
      buildExtinguisher(this.builder, g, st.extinguisher).position.set(st.x, 0, st.z);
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

  /** En el edificio se lleva un solo extintor y se intercambia; en clase y en el bosque, no. */
  private get swaps() { return !this.demo && !this.tutorial && !this.scenarioId; }

  private clearRack() {
    if (!this.rack) return;
    const { group, junk, signs } = this.rack;
    this.signs = this.signs.filter((sign) => !signs.includes(sign));
    group.removeFromParent();
    for (const item of junk) item.dispose();
    this.rack = null;
  }

  /** Vuelve a montar los extintores del piso tal como están ahora. */
  private refreshRack() {
    this.clearRack();
    if (!this.swaps) return;
    const before = this.signs.length;
    const group = new THREE.Group();
    const junk: Array<{ dispose: () => void }> = [];
    this.buildExtinguisherStations(group, this.level.extinguisherStations, junk);
    // Las piezas lisas de todos, en una sola malla.
    group.updateMatrixWorld(true);
    const solid: THREE.Mesh[] = [];
    group.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.dynamic && o.material instanceof THREE.MeshLambertMaterial) solid.push(o); });
    const merged = mergeSolid(solid);
    for (const mesh of solid) mesh.removeFromParent();
    if (merged) {
      const material = new THREE.MeshLambertMaterial({ vertexColors: true });
      const mesh = new THREE.Mesh(merged, material);
      mesh.castShadow = mesh.receiveShadow = !this.mobile;
      group.add(mesh);
      junk.push(merged, material);
    }
    this.levelGroup.add(group);
    this.rack = { group, junk, signs: this.signs.slice(before) };
  }

  /** Puerta de ratón del tutorial, en la pared norte de la última sala. */
  private buildTutorialDecor() {
    const b = this.builder;
    const g = this.levelGroup;
    const exitRoom = this.level.rooms[this.level.rooms.length - 1];
    const dx = (exitRoom.x0 + exitRoom.x1) / 2;
    const dz = exitRoom.z0 + 0.24;
    // Marco de madera con orejas de ratón.
    b.box(g, dx - 0.52, 0.62, dz, 0.14, 1.24, 0.18, "#6d5138");
    b.box(g, dx + 0.52, 0.62, dz, 0.14, 1.24, 0.18, "#6d5138");
    b.box(g, dx, 1.3, dz, 1.18, 0.16, 0.2, "#6d5138");
    const earL = b.cylinder(g, dx - 0.34, 1.42, dz, 0.19, 0.14, "#8a6844");
    earL.rotation.x = Math.PI / 2;
    const earR = b.cylinder(g, dx + 0.34, 1.42, dz, 0.19, 0.14, "#8a6844");
    earR.rotation.x = Math.PI / 2;
    // Hueco oscuro y hoja de puerta entreabierta.
    b.box(g, dx, 0.52, dz + 0.02, 0.86, 1.04, 0.06, "#231a12");
    b.box(g, dx - 0.1, 0.5, dz + 0.07, 0.62, 0.95, 0.06, "#b98f61");
    for (const off of [-0.18, 0, 0.18]) {
      b.box(g, dx - 0.1 + off, 0.5, dz + 0.105, 0.03, 0.88, 0.02, "#8a6844");
    }
    b.sphere(g, dx + 0.14, 0.55, dz + 0.11, 0.05, "#e0b24c");
    // Cartel SALIDA / PUERTA DE MOMO.
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#2c241c";
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = "#f2b968";
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.fillStyle = "#f2b968";
    ctx.font = "800 78px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SALIDA", 256, 72);
    ctx.fillStyle = "#eadfc9";
    ctx.font = "700 34px monospace";
    ctx.fillText("PUERTA DE MOMO", 256, 140);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const signMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
    const sign = new THREE.Mesh(this.builder.unitPlane, signMat);
    sign.position.set(dx, 2.1, dz + 0.12);
    sign.scale.set(1.5, 0.56, 1);
    sign.userData.dynamic = true;
    g.add(sign);
    this.levelDisposables.push(texture, signMat);
  }

  private createSecretLab() {
    return new SecretLab({
      level: this.level, builder: this.builder, group: this.levelGroup, mobile: this.mobile, audio, fx: this.fx,
      puffs: this.puffs, water: this.water, embers: this.embers, confetti: this.confetti, player: this.player,
      toast: (text) => this.callbacks.onToast(text, "good"),
      // Quien habla aquí solo necesita sitio, nombre, oficio y cara.
      talk: (who, text, options) => this.openScenarioDialogue(who as unknown as GameNpc, who.name, text, options ?? null),
      speaking: () => ({ who: this.scenarioDialogue ? this.dialogueNpc : null, energy: this.voiceEnergy }),
      shake: (power) => { this.shake = Math.max(this.shake, power); },
      opened: (walls) => { this.colliders.push(...walls); this.emitLevelInfo(); },
      unlock: () => this.callbacks.onUnlock("mono"),
    });
  }

  private spawnTutorialScientists() {
    const spot = tutorialScientistSpots(this.level)[0];
    if (!spot) return;
    // Si el jugador ya es el Científico, la clase la da Momo con bata prestada.
    const rig = createRabbit(this.mobile, { scientist: true, look: this.who === "scientist" ? COSPLAY_LOOKS.scientist : undefined });
    rig.root.position.set(spot.x, 0, spot.z);
    rig.root.rotation.y = Math.PI * 0.25;
    this.actorsGroup.add(rig.root);
    this.tutorialActors.push({ rig, x: spot.x, z: spot.z, seed: 0.3, vx: 0, vz: 0 });
  }

  /** El mismo Profesor Mara espera en cada sala. */
  private placeTutorialScientist(roomIndex: number) {
    const actor = this.tutorialActors[0];
    const spot = tutorialScientistSpots(this.level)[roomIndex];
    if (!actor || !spot) return;
    actor.x = spot.x;
    actor.z = spot.z;
    actor.vx = 0;
    actor.vz = 0;
    actor.rig.root.position.set(spot.x, 0, spot.z);
  }

  private aheadNudge = -10;
  private lockTutorialGate(fromRoom: number) {
    const portal = this.level.portals.find((p) => p.from === fromRoom);
    if (!portal) return;
    const geometry = new THREE.BoxGeometry(0.16, 2.2, portal.d);
    const material = new THREE.MeshBasicMaterial({ color: 0xff7a3d, transparent: true, opacity: 0.5, depthWrite: false });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(portal.x, 1.1, portal.z);
    mesh.userData.dynamic = true;
    this.levelGroup.add(mesh);
    this.tutorialGate = { mesh, geometry, material };
    // Si nace justo encima del jugador, no se cierra hasta que salga: nadie se queda dentro.
    this.gateOnPlayer = Math.abs(this.player.x - portal.x) < 0.62 && Math.abs(this.player.z - portal.z) < portal.d / 2 + 0.35;
    if (!this.gateOnPlayer) this.colliders.push({ x: portal.x, z: portal.z, w: 0.5, d: portal.d });
  }

  /** Suelta a quien quedó en medio de la barrera y la cierra cuando ya está fuera. */
  private freeFromGate() {
    if (!this.gateOnPlayer) return;
    const portal = this.level.portals.find((p) => p.from === this.tutorialRoom);
    if (!portal || !this.tutorialGate) { this.gateOnPlayer = false; return; }
    if (this.player.x > portal.x - 0.6) {
      // La salida es siempre hacia el conejo: hacia el otro lado no se avanza.
      this.player.x = Math.min(this.player.x, portal.x + 0.3);
      return;
    }
    this.gateOnPlayer = false;
    this.colliders.push({ x: portal.x, z: portal.z, w: 0.5, d: portal.d });
    this.callbacks.onToast("¡Libre! La barrera ya no te pilla.", "good");
  }

  private unlockTutorialGate() {
    if (this.tutorialGate) {
      this.levelGroup.remove(this.tutorialGate.mesh);
      this.tutorialGate.geometry.dispose();
      this.tutorialGate.material.dispose();
      this.tutorialGate = null;
    }
    this.colliders = levelColliders(this.level);
  }

  /** Empieza la explicación de una sala; el fuego sigue apagado. */
  private beginTutorialRoom(roomIndex: number) {
    const stage = TUTORIAL_STAGES[Math.min(roomIndex, TUTORIAL_STAGES.length - 1)];
    this.tutorialRoom = roomIndex;
    this.tutorialPhase = "talk";
    this.tutorialPages = [...stage.pages];
    if (roomIndex === 0 && this.who === "scientist") {
      this.tutorialPages[0] = "¡Hola! Hoy el Profesor Mara soy yo. Lo dice la bata. Tú haz como que no sabes nada, profe. ¿Para qué sirve un extintor? Para apagar un fuego pequeño antes de que crezca.";
    }
    this.tutorialPage = 0;
    this.tutorialDone = false;
    this.cleared = false;
    this.guidePath = [];
    this.guideReadyRoom = -1;
    this.guideBlockedNow = false;
    this.guideBlockedEvents = 0;
    this.guideBlockedHeld = 0;
    this.guideShoutTimer = 0;
    this.guideBaseMessage = "";
    this.guideHolePhase = "none";
    if (this.guideHole) {
      this.levelGroup.remove(this.guideHole);
      this.guideHole = null;
    }
    this.tutorialChooseTime = 0;
    this.tutorialOverrideMessage = "";
    this.scientistDidRescue = false;
    this.clearScientistRescue();
    this.clearPlayerFall();
    this.guideAdvanceTime = 0;
    this.placeTutorialScientist(roomIndex);
    this.lockTutorialGate(roomIndex);
    if (this.gateOnPlayer) {
      this.tutorialPages.unshift("¡Eh! ¿Qué haces ahí? Te has quedado pillado en la barrera. Cuando acabe de hablar, muévete hacia mí y saldrás sin problema.");
    }
    this.setTutorialSpeech(this.tutorialPages[0] ?? "");
    this.updateStairState();
    this.emitHud();
  }

  /** Empieza a mostrar el diálogo letra a letra (la voz suena con cada letra). */
  private setTutorialSpeech(text: string) {
    this.tutorialSpeechText = text;
    this.tutorialReveal = 0;
    this.tutorialRevealAcc = 0;
    this.tutorialRevealActive = text.length > 0;
    this.aloud = readAloud.on && readAloud.say(text, "Conejo Instructor", 0.95);
  }

  /** Revela letras del diálogo al ritmo de la voz. Devuelve true si cambió. */
  private updateTutorialSpeech(dt: number): boolean {
    if (!this.tutorialRevealActive) return false;
    this.tutorialRevealAcc += dt;
    let changed = false;
    while (this.tutorialReveal < this.tutorialSpeechText.length && this.tutorialRevealAcc >= 0.03) {
      this.tutorialRevealAcc -= 0.03;
      const ch = this.tutorialSpeechText[this.tutorialReveal];
      this.tutorialReveal += 1;
      changed = true;
      if (ch === " ") {
        this.tutorialRevealAcc += 0.012;
      } else if (/[.,!?;:¡¿]/.test(ch)) {
        this.speak(ch);
        this.tutorialRevealAcc -= 0.12;
      } else {
        this.speak(ch);
      }
    }
    if (this.tutorialReveal >= this.tutorialSpeechText.length) {
      this.tutorialReveal = this.tutorialSpeechText.length;
      this.tutorialRevealActive = false;
      this.tutorialRevealAcc = 0;
    }
    if (changed) this.emitHud();
    return changed;
  }

  /** Muestra el texto completo sin cortar de golpe el último sonido de voz. */
  private completeTutorialSpeech(): boolean {
    if (!this.tutorialRevealActive) return false;
    this.tutorialReveal = this.tutorialSpeechText.length;
    this.tutorialRevealActive = false;
    this.tutorialRevealAcc = 0;
    this.emitHud();
    return true;
  }

  /** Avanza una página del diálogo. La última enciende el foco de la sala. */
  advanceTutorialDialogue(): boolean {
    if (!this.tutorial || this.paused || this.tutorialPhase !== "talk") return false;
    // Si el texto aún se está escribiendo, el primer toque solo lo completa.
    if (this.completeTutorialSpeech()) return true;
    if (this.tutorialPage >= this.tutorialPages.length - 1) return false;
    this.tutorialPage += 1;
    this.setTutorialSpeech(this.tutorialPages[this.tutorialPage] ?? "");
    if (this.tutorialPage === this.tutorialPages.length - 1) {
      this.tutorialPhase = "choose";
      this.tutorialChooseTime = 0;
      const spawn = this.level.spawns.find((s) => s.room === this.tutorialRoom);
      if (spawn) this.addFire(spawn, 0);
      audio.sfx("spread", 0.4);
    }
    this.emitHud();
    return true;
  }

  private handleTutorialFireOut() {
    const finishedRoom = this.tutorialRoom;
    const rescued = this.scientistDidRescue;
    this.unlockTutorialGate();
    this.clearScientistRescue();
    this.tutorialChooseTime = 0;
    this.guideAdvanceTime = 0;
    if (finishedRoom < TUTORIAL_STAGES.length - 1) {
      this.tutorialPhase = "guide";
      this.tutorialGuideMessage = rescued
        ? "¡Listo! Yo apagué el fuego. ¡Ahora sígueme al siguiente cuarto!"
        : TUTORIAL_STAGES[finishedRoom].guide;
      this.guideBaseMessage = this.tutorialGuideMessage;
      this.guideBlockedNow = false;
      this.guideBlockedEvents = 0;
      this.guideBlockedHeld = 0;
      this.guideShoutTimer = 0;
      this.startGuidePath(finishedRoom + 1);
      this.setTutorialSpeech(this.tutorialGuideMessage);
      this.callbacks.onToast("¡BIEN! SIGUE AL PROFESOR AL SIGUIENTE CUARTO", "good");
    } else {
      this.tutorialDone = true;
      this.cleared = true;
      this.tutorialPhase = "done";
      this.callbacks.onToast("¡TUTORIAL COMPLETO! SAL POR LA PUERTA DE MOMO", "good");
      audio.sfx("clear");
      this.setTutorialSpeech(TUTORIAL_COMPLETE_MESSAGE);
      this.burstConfetti(this.level.stairs.x, 1.2, this.level.stairs.z, 40);
    }
    this.updateStairState();
    this.emitHud();
  }

  /** El científico camina hasta la puerta de la sala siguiente y luego a su sitio. */
  private startGuidePath(targetRoom: number) {
    const actor = this.tutorialActors[0];
    const spot = tutorialScientistSpots(this.level)[targetRoom];
    const portal = this.level.portals.find((p) => p.to === targetRoom);
    this.guidePath = [];
    this.guideReadyRoom = -1;
    if (!actor || !spot) return;
    if (portal) this.guidePath.push({ x: portal.x, z: portal.z });
    this.guidePath.push({ x: spot.x, z: spot.z });
  }

  private clearGuideHole() {
    if (this.guideHole) this.levelGroup.remove(this.guideHole);
    this.guideHole = null;
    this.guideHolePhase = "none";
    this.guideHoleTimer = 0;
    const actor = this.tutorialActors[0];
    if (actor) actor.rig.root.position.y = 0;
  }

  private openGuideHole(actor: { x: number; z: number; rig: RabbitRig; vx: number; vz: number }) {
    this.clearGuideHole();
    const group = new THREE.Group();
    group.position.set(actor.x, 0, actor.z);
    const discGeo = new THREE.CircleGeometry(0.44, 22);
    const discMat = new THREE.MeshBasicMaterial({ color: 0x120b07, transparent: true, opacity: 0.96, depthWrite: false });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.037;
    disc.renderOrder = 5;
    const rimGeo = new THREE.TorusGeometry(0.44, 0.075, 8, 22);
    const rimMat = new THREE.MeshToonMaterial({ color: 0x6e4b2c });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.03;
    group.add(disc, rim);
    group.scale.setScalar(0.01);
    this.levelGroup.add(group);
    this.levelDisposables.push(discGeo, discMat, rimGeo, rimMat);
    this.guideHole = group;
    this.guideHoleOrigin = { x: actor.x, z: actor.z };
    this.guideHolePhase = "open";
    this.guideHoleTimer = 0;
    this.guideShoutTimer = 0;
    actor.vx = 0;
    actor.vz = 0;
    audio.sfx("rubble", 0.6);
    this.emitHud();
  }

  private onGuideBlocked() {
    if (this.guideBlockedEvents >= 2) return;
    this.guideShoutTimer = 2.4;
    this.tutorialGuideMessage = "¡Muévete, por favor! Me tapas el camino.";
    this.setTutorialSpeech(this.tutorialGuideMessage);
    this.callbacks.onToast("¡Déjame pasar, por favor!", "info");
    this.emitHud();
  }

  /** El científico va por un extintor a la fila central y apaga el foco él mismo. */
  private beginScientistRescue() {
    const fire = this.fires[0];
    const actor = this.tutorialActors[0];
    if (!fire || !actor) return;
    const ideal = idealExtinguisherForFireType(fire.fireType);
    const stations = this.level.extinguisherStations.filter((s) => s.room === this.tutorialRoom);
    const station =
      stations.find((s) => s.extinguisher === ideal && canExtinguish(fire.fireType, s.extinguisher)) ??
      stations.find((s) => canExtinguish(fire.fireType, s.extinguisher));
    if (!station) return;
    this.scientistRescue = "toStation";
    this.scientistRescueType = station.extinguisher;
    this.scientistRescueStation = { x: station.x, z: station.z };
    this.scientistDidRescue = true;
    this.tutorialOverrideMessage = "¡Tranquilo! Voy por un extintor y apago yo este fuego.";
    this.setTutorialSpeech(this.tutorialOverrideMessage);
    this.callbacks.onToast("Tranquilo: el profesor apaga este fuego.", "info");
    this.emitHud();
  }

  private attachScientistExtinguisher(type: ExtinguisherType) {
    const actor = this.tutorialActors[0];
    if (!actor) return;
    this.removeScientistExtinguisher();
    const v = EXTINGUISHER_VISUALS[type];
    const group = new THREE.Group();
    const bodyGeo = new THREE.CylinderGeometry(0.065, 0.075, 0.26, 10);
    const bodyMat = new THREE.MeshToonMaterial({ color: v.body });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.42;
    const bandGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.07, 10);
    const bandMat = new THREE.MeshToonMaterial({ color: v.band });
    const band = new THREE.Mesh(bandGeo, bandMat);
    band.position.y = 0.45;
    const topGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.08, 8);
    const topMat = new THREE.MeshToonMaterial({ color: 0x2c2b29 });
    const top = new THREE.Mesh(topGeo, topMat);
    top.position.y = 0.59;
    group.add(body, band, top);
    group.position.set(0.26, 0.12, 0.12);
    group.rotation.z = -0.18;
    actor.rig.root.add(group);
    this.scientistCarry = group;
    this.scientistCarryDisposables.push(bodyGeo, bodyMat, bandGeo, bandMat, topGeo, topMat);
  }

  private removeScientistExtinguisher() {
    if (this.scientistCarry) {
      this.scientistCarry.parent?.remove(this.scientistCarry);
      this.scientistCarry = null;
    }
    for (const d of this.scientistCarryDisposables) d.dispose();
    this.scientistCarryDisposables = [];
  }

  private clearScientistRescue() {
    this.removeScientistExtinguisher();
    if (this.scientistRescue !== "none") {
      audio.spray(false);
      audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[this.extinguisherType]);
    }
    this.scientistRescue = "none";
    this.scientistRescueTime = 0;
    this.scientistRescueType = null;
    this.scientistRescueStation = null;
    this.tutorialOverrideMessage = "";
  }

  private moveScientistToward(
    actor: { x: number; z: number; rig: RabbitRig; vx: number; vz: number },
    tx: number,
    tz: number,
    dt: number,
    speed: number,
    stopDist = 0.12,
  ): boolean {
    const dx = tx - actor.x;
    const dz = tz - actor.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= stopDist) {
      actor.vx = 0;
      actor.vz = 0;
      actor.rig.root.position.set(actor.x, 0, actor.z);
      return true;
    }
    const step = Math.min(dist, speed * dt);
    const nx = actor.x + (dx / dist) * step;
    const nz = actor.z + (dz / dist) * step;
    let moved = false;
    if (!this.blocked(nx, actor.z, 0.2)) {
      actor.x = nx;
      moved = true;
    }
    if (!this.blocked(actor.x, nz, 0.2)) {
      actor.z = nz;
      moved = true;
    }
    if (moved) {
      actor.vx = (dx / dist) * speed;
      actor.vz = (dz / dist) * speed;
    } else {
      actor.vx = 0;
      actor.vz = 0;
    }
    actor.rig.root.position.set(actor.x, 0, actor.z);
    return false;
  }

  private updateScientistRescue(dt: number) {
    const actor = this.tutorialActors[0];
    if (!actor || this.scientistRescue === "none") return;
    if (this.scientistRescue === "toStation") {
      const st = this.scientistRescueStation;
      if (!st || !this.scientistRescueType) {
        this.clearScientistRescue();
        return;
      }
      if (this.moveScientistToward(actor, st.x, st.z + 0.55, dt, 2.25, 0.1)) {
        this.attachScientistExtinguisher(this.scientistRescueType);
        audio.sfx("pickup", 0.7);
        this.scientistRescue = "toFire";
      }
      return;
    }
    const fire = this.fires[0];
    if (!fire) {
      this.clearScientistRescue();
      this.emitHud();
      return;
    }
    const fx = fire.spawn.x;
    const fz = fire.spawn.z;
    if (this.scientistRescue === "toFire") {
      const dx = actor.x - fx;
      const dz = actor.z - fz;
      const dist = Math.hypot(dx, dz) || 1;
      const reach = Math.min(dist, 1.35);
      const tx = fx + (dx / dist) * reach;
      const tz = fz + (dz / dist) * reach;
      if (this.moveScientistToward(actor, tx, tz, dt, 2.25, 0.08)) {
        this.scientistRescue = "spray";
        this.scientistRescueTime = 0;
        this.tutorialOverrideMessage = `¡Aparta! Así se apaga un fuego clase ${fire.fireType}.`;
        this.setTutorialSpeech(this.tutorialOverrideMessage);
        if (this.scientistRescueType) {
          audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[this.scientistRescueType]);
        }
        audio.spray(true);
        this.emitHud();
      }
      return;
    }
    if (this.scientistRescue === "spray") {
      this.scientistRescueTime += dt;
      actor.vx = 0;
      actor.vz = 0;
      const face = Math.atan2(fx - actor.x, fz - actor.z);
      actor.rig.root.rotation.y = this.angleLerp(actor.rig.root.rotation.y, face, dt * 10);
      const type = this.scientistRescueType ?? "ABC";
      const agent = sprayAgent(type);
      const color = type === "X" ? 0xffd84d : agent === "gas" ? 0xa0a0a0 : type === "D" ? 0x3b3832 : 0xf5f5f5;
      const nx = Math.cos(face) * 0.32;
      const nz = Math.sin(face) * 0.32;
      if (Math.random() < dt * 40) {
        this.puffs.spawn(
          actor.x + nx,
          0.48,
          actor.z + nz,
          (fx - actor.x) * 1.5 + rand(-0.3, 0.3),
          rand(0.3, 0.8),
          (fz - actor.z) * 1.5 + rand(-0.3, 0.3),
          rand(0.5, 0.9),
          color,
          rand(0.12, 0.22),
          rand(0.3, 0.5),
          0.6,
        );
      }
      if (this.scientistRescueTime >= 1.8) {
        const extType = this.scientistRescueType ?? "ABC";
        this.clearScientistRescue();
        const prevType = this.extinguisherType;
        this.extinguisherType = extType;
        this.scientistExtinguish = true;
        this.extinguishFire(fire);
        this.scientistExtinguish = false;
        this.extinguisherType = prevType;
        audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[prevType]);
      }
    }
  }

  /** Agujero bajo Momo cuando no avanza de sala a tiempo. */
  private startPlayerFall() {
    if (this.playerFallPhase !== "none") return;
    this.clearPlayerFall();
    const group = new THREE.Group();
    group.position.set(this.player.x, 0, this.player.z);
    const discGeo = new THREE.CircleGeometry(0.48, 24);
    const discMat = new THREE.MeshBasicMaterial({ color: 0x120b07, transparent: true, opacity: 0.96, depthWrite: false });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.038;
    disc.renderOrder = 5;
    const rimGeo = new THREE.TorusGeometry(0.48, 0.08, 8, 24);
    const rimMat = new THREE.MeshToonMaterial({ color: 0x6e4b2c });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.03;
    group.add(disc, rim);
    group.scale.setScalar(0.01);
    this.levelGroup.add(group);
    this.levelDisposables.push(discGeo, discMat, rimGeo, rimMat);
    this.playerFall = group;
    this.playerFallOrigin = { x: this.player.x, z: this.player.z };
    this.playerFallPhase = "open";
    this.playerFallTimer = 0;
    this.playerFallY = 0;
    this.resetInput();
    this.spraying = false;
    audio.spray(false);
    audio.sfx("rubble", 0.7);
    this.callbacks.onToast("¡SE ABRIÓ UN AGUJERO DE CONEJO!", "fire");
    this.emitHud();
  }

  private clearPlayerFall() {
    if (this.playerFall) this.levelGroup.remove(this.playerFall);
    this.playerFall = null;
    this.playerFallPhase = "none";
    this.playerFallTimer = 0;
    this.playerFallY = 0;
  }

  private updatePlayerFall(dt: number) {
    if (this.playerFallPhase === "none" || !this.playerFall) return;
    const hole = this.playerFall;
    this.playerFallTimer += dt;
    this.player.x = this.playerFallOrigin.x;
    this.player.z = this.playerFallOrigin.z;
    this.player.vx = 0;
    this.player.vz = 0;
    if (this.playerFallPhase === "open") {
      const k = Math.min(1, this.playerFallTimer / 0.5);
      const c1 = 1.70158;
      const c3 = c1 + 1;
      const s = k >= 1 ? 1 : 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
      hole.scale.setScalar(Math.max(0.01, s));
      if (k >= 1) {
        hole.scale.setScalar(1);
        this.playerFallPhase = "wait";
        this.playerFallTimer = 0;
      }
    } else if (this.playerFallPhase === "wait") {
      this.playerFallY = 0;
      if (this.playerFallTimer >= 1) {
        this.playerFallPhase = "sink";
        this.playerFallTimer = 0;
      }
    } else if (this.playerFallPhase === "sink") {
      const k = Math.min(1, this.playerFallTimer / 1);
      const ease = k * k * (3 - 2 * k);
      this.playerFallY = -1.15 * ease;
      if (k >= 1) {
        this.clearPlayerFall();
        if (this.tutorial) this.callbacks.onTutorialFall();
        else this.callbacks.onRabbitHole();
      }
    }
  }

  /** Relojes del tutorial: rescate del conejo y caída por el agujero. */
  private updateTutorialRescueTimers(dt: number) {
    if (!this.tutorial) return;
    if (this.playerFallPhase !== "none") return;
    if (this.tutorialPhase === "choose") {
      if (this.scientistRescue === "none") {
        this.tutorialChooseTime += dt;
        if (this.tutorialChooseTime >= 30 && this.fires.length > 0) this.beginScientistRescue();
      } else {
        this.updateScientistRescue(dt);
      }
      return;
    }
    if (this.tutorialPhase === "guide" || this.tutorialPhase === "done") {
      // Quien curiosea en el laboratorio secreto no tiene prisa.
      if (this.lab?.open) return;
      this.guideAdvanceTime += dt;
      if (this.guideAdvanceTime >= 30) this.startPlayerFall();
    }
  }

  /** El científico avanza por el camino; el jugador puede estorbarle. */
  private updateTutorialGuide(dt: number) {
    if (!this.tutorial) return;
    const actor = this.tutorialActors[0];
    if (!actor) return;
    if (this.scientistRescue !== "none") return;

    if (this.guideShoutTimer > 0) {
      this.guideShoutTimer = Math.max(0, this.guideShoutTimer - dt);
      if (this.guideShoutTimer === 0 && this.guideBaseMessage) {
        this.tutorialGuideMessage = this.guideBaseMessage;
        this.guideBlockedNow = false;
        this.guideBlockedHeld = 0;
        this.setTutorialSpeech(this.guideBaseMessage);
        this.emitHud();
      }
    }

    if (this.guideHolePhase !== "none" && this.guideHole) {
      this.guideHoleTimer += dt;
      const hole = this.guideHole;
      if (this.guideHolePhase === "open") {
        const k = Math.min(1, this.guideHoleTimer / 0.5);
        const c1 = 1.70158;
        const c3 = c1 + 1;
        const s = k >= 1 ? 1 : 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
        hole.scale.setScalar(Math.max(0.01, s));
        actor.x = this.guideHoleOrigin.x;
        actor.z = this.guideHoleOrigin.z;
        actor.rig.root.position.set(actor.x, 0, actor.z);
        if (k >= 1) {
          hole.scale.setScalar(1);
          this.guideHolePhase = "wait";
          this.guideHoleTimer = 0;
        }
      } else if (this.guideHolePhase === "wait") {
        // El agujero ya está abierto: el conejo se queda quieto un momento antes de entrar.
        actor.x = this.guideHoleOrigin.x;
        actor.z = this.guideHoleOrigin.z;
        actor.rig.root.position.set(actor.x, 0, actor.z);
        if (this.guideHoleTimer >= 1) {
          this.guideHolePhase = "sink";
          this.guideHoleTimer = 0;
        }
      } else if (this.guideHolePhase === "sink") {
        const k = Math.min(1, this.guideHoleTimer / 1);
        const ease = k * k * (3 - 2 * k);
        actor.x = this.guideHoleOrigin.x;
        actor.z = this.guideHoleOrigin.z;
        actor.rig.root.position.set(actor.x, -1.1 * ease, actor.z);
        if (k >= 1) {
          const target = this.tutorialRoom + 1;
          const spot = tutorialScientistSpots(this.level)[target];
          if (spot) {
            actor.x = spot.x;
            actor.z = spot.z;
            actor.vx = 0;
            actor.vz = 0;
            actor.rig.root.position.set(spot.x, 0, spot.z);
            for (let i = 0; i < 10; i++) {
              const a = Math.random() * Math.PI * 2;
              const r = rand(0.5, 1.4);
              this.puffs.spawn(spot.x, 0.1, spot.z, Math.cos(a) * r, rand(0.5, 1.2), Math.sin(a) * r, rand(0.5, 1), 0xcbb89e, rand(0.2, 0.35), rand(0.6, 0.9), 0.6);
            }
            // Ya llegó a su sitio en la sala nueva: no debe volver a caminar
            // hacia la puerta ni hacer una vuelta extra.
            this.guidePath = [];
            this.guideBlockedNow = false;
            this.guideBlockedHeld = 0;
            this.guideReadyRoom = target;
          }
          audio.sfx("pow", 0.6);
          this.tutorialGuideMessage = this.guideBaseMessage;
          this.guideHolePhase = "close";
          this.guideHoleTimer = 0;
          this.emitHud();
        }
      } else if (this.guideHolePhase === "close") {
        const k = Math.min(1, this.guideHoleTimer / 0.35);
        hole.scale.setScalar(Math.max(0.01, 1 - k));
        if (k >= 1) {
          this.levelGroup.remove(hole);
          this.guideHole = null;
          this.guideHolePhase = "none";
          this.guideHoleTimer = 0;
        }
      }
      return;
    }

    if (this.tutorialPhase !== "guide") {
      actor.vx = 0;
      actor.vz = 0;
      actor.rig.root.position.set(actor.x, 0, actor.z);
      return;
    }

    if (this.guidePath.length) {
      const wp = this.guidePath[0];
      let dx = wp.x - actor.x;
      let dz = wp.z - actor.z;
      let dist = Math.hypot(dx, dz);
      if (dist < 0.09) {
        if (this.guidePath.length === 1) {
          this.guidePath.shift();
          actor.x = wp.x;
          actor.z = wp.z;
          actor.vx = 0;
          actor.vz = 0;
          actor.rig.root.position.set(actor.x, 0, actor.z);
          this.guideReadyRoom = this.tutorialRoom + 1;
          this.guideBlockedNow = false;
          this.guideBlockedHeld = 0;
          return;
        }
        this.guidePath.shift();
        return;
      }
      const toPlayer = Math.hypot(this.player.x - actor.x, this.player.z - actor.z);
      const dot = ((this.player.x - actor.x) * dx + (this.player.z - actor.z) * dz) / Math.max(0.001, toPlayer * dist);
      const blockedByPlayer = toPlayer < 0.95 && dot > -0.15;
      if (blockedByPlayer) {
        actor.vx = 0;
        actor.vz = 0;
        if (!this.guideBlockedNow) {
          this.guideBlockedNow = true;
          this.guideBlockedEvents += 1;
          this.guideBlockedHeld = 0;
          if (this.guideBlockedEvents === 1) {
            this.onGuideBlocked();
          } else {
            this.openGuideHole(actor);
          }
        } else {
          this.guideBlockedHeld += dt;
          if (this.guideBlockedEvents === 1 && this.guideBlockedHeld > 1.4) {
            this.guideBlockedEvents = 2;
            this.openGuideHole(actor);
          }
        }
      } else {
        this.guideBlockedNow = false;
        this.guideBlockedHeld = 0;
        const speed = 2.05;
        const step = Math.min(dist, speed * dt);
        dx /= dist;
        dz /= dist;
        const nx = actor.x + dx * step;
        const nz = actor.z + dz * step;
        let moved = false;
        if (!this.blocked(nx, actor.z, 0.2)) {
          actor.x = nx;
          moved = true;
        }
        if (!this.blocked(actor.x, nz, 0.2)) {
          actor.z = nz;
          moved = true;
        }
        dist = Math.hypot(wp.x - actor.x, wp.z - actor.z);
        if (moved) {
          actor.vx = dx * speed;
          actor.vz = dz * speed;
        } else {
          actor.vx = 0;
          actor.vz = 0;
        }
        actor.rig.root.position.set(actor.x, 0, actor.z);
      }
    } else {
      actor.vx = 0;
      actor.vz = 0;
      actor.rig.root.position.set(actor.x, 0, actor.z);
    }
  }

  /** Pasillo: suelo corrido de pared a pared y una alfombra continua que marca el paso. */
  private buildHallFloor(room: RoomDef, noble: boolean) {
    const b = this.builder;
    const g = this.levelGroup;
    const cx = (room.x0 + room.x1) / 2;
    const cz = (room.z0 + room.z1) / 2;
    b.flat(g, cx, 0.0155, cz, room.x1 - room.x0, room.z1 - room.z0, noble ? "#efe7da" : "#a3a9a9");
    const half = Math.min(room.x1 - room.x0, room.z1 - room.z0) / 2 - 0.62;
    const edge = noble ? "#d2a53c" : "#d8c36a";
    const lanes: Array<[number, number, number, number]> = [[cx - half, cx + half, cz - half, cz + half]];
    for (const next of this.level.rooms) {
      if (!next.hall || next === room) continue;
      const beside = next.z0 === room.z0;
      if (beside && Math.abs(next.x0 - room.x1) < 0.01) lanes.push([cx, room.x1, cz - half, cz + half]);
      else if (beside && Math.abs(next.x1 - room.x0) < 0.01) lanes.push([room.x0, cx, cz - half, cz + half]);
      else if (next.x0 === room.x0 && Math.abs(next.z0 - room.z1) < 0.01) lanes.push([cx - half, cx + half, cz, room.z1]);
      else if (next.x0 === room.x0 && Math.abs(next.z1 - room.z0) < 0.01) lanes.push([cx - half, cx + half, room.z0, cz]);
    }
    for (const [x0, x1, z0, z1] of lanes) {
      // El ribete solo asoma por los costados: entre tramos la alfombra sigue sin corte.
      const trimX = x0 > room.x0 + 0.01 && x1 < room.x1 - 0.01 ? 0.12 : 0;
      const trimZ = z0 > room.z0 + 0.01 && z1 < room.z1 - 0.01 ? 0.12 : 0;
      b.flat(g, (x0 + x1) / 2, 0.02, (z0 + z1) / 2, x1 - x0 + trimX * 2, z1 - z0 + trimZ * 2, edge);
      b.flat(g, (x0 + x1) / 2, 0.0255, (z0 + z1) / 2, x1 - x0, z1 - z0, room.rug);
    }
  }

  private buildStairs() {
    const b = this.builder;
    const g = this.levelGroup;
    const s = this.level.stairs;
    const palette = this.level.palette;
    const steps = 8;
    const rise = 0.24;
    const run = 0.27;
    const width = 1.5;
    const baseX = 1.08;
    const topY = steps * rise;
    const spanX = steps * run;
    // Arriba, mármol y dorados; en el resto, madera.
    const noble = eraOf(this.level.floor) === "executive";
    const tone = (wood: string, gilt: string) => (noble ? gilt : wood);

    // Escalera continua: 8 escalones macizos que suben en línea recta hacia -X.
    for (let i = 0; i < steps; i++) {
      const top = (i + 1) * rise;
      const cx = s.x + baseX - (i + 0.5) * run;
      b.box(g, cx, top / 2, s.z, run, top, width, i % 2 === 0 ? tone("#d9c7a5", "#f8f3e9") : tone("#cdb992", "#ebe1cf"), false);
      b.box(g, cx - run / 2 + 0.03, top + 0.012, s.z, 0.06, 0.028, width + 0.05, tone("#a98f68", "#e0b13c"), false);
      b.box(g, cx + 0.01, top + 0.008, s.z, run - 0.04, 0.02, width - 0.1, tone("#e6d6b6", "#8a1f35"), false);
    }
    // Desembarco superior.
    const landingDepth = 0.62;
    const landingFront = s.x + baseX - spanX;
    const landingBack = landingFront - landingDepth;
    const landingCX = (landingFront + landingBack) / 2;
    b.box(g, landingCX, topY / 2, s.z, landingDepth, topY, width, tone("#bfa77f", "#ece2d0"), false);
    b.box(g, landingCX, topY + 0.012, s.z, landingDepth - 0.03, 0.03, width + 0.04, tone("#e6d6b6", "#8a1f35"), false);

    // Zancas, pasamanos y barrotes a ambos lados.
    const diag = Math.hypot(spanX, topY);
    const slope = -Math.atan2(topY, spanX);
    const midX = s.x + baseX - spanX / 2;
    for (const side of [-1, 1]) {
      const z = s.z + side * 0.82;
      const stringer = b.box(g, midX, topY / 2 - 0.08, z, diag, 0.16, 0.1, tone("#8a6f4d", "#d2a02f"), false);
      stringer.rotation.z = slope;
      const rail = b.box(g, midX, topY / 2 + 0.78, z, diag, 0.08, 0.08, tone("#6e5a44", "#e0b13c"));
      rail.rotation.z = slope;
      for (let i = 0; i < steps; i++) {
        const top = (i + 1) * rise;
        const cx = s.x + baseX - (i + 0.5) * run;
        b.box(g, cx, top + 0.37, z, 0.05, 0.74, 0.05, tone("#6e5a44", "#e0b13c"), false);
      }
      // Postes: arranque bajo, esquina del desembarco alto.
      b.box(g, s.x + baseX + 0.06, 0.58, z, 0.12, 1.16, 0.12, tone("#6e5a44", "#e0b13c"), false);
      b.sphere(g, s.x + baseX + 0.06, 1.2, z, 0.095, tone("#d8a24a", "#fbe08a"));
      b.box(g, landingBack, 1.42, z, 0.13, 2.84, 0.13, tone("#6e5a44", "#e0b13c"), false);
      b.sphere(g, landingBack, 2.9, z, 0.1, tone("#d8a24a", "#fbe08a"));
      b.box(g, landingCX, topY + 0.78, z, landingDepth, 0.08, 0.08, tone("#6e5a44", "#e0b13c"), false);
      b.box(g, landingCX, topY + 0.38, z, 0.05, 0.72, 0.05, tone("#6e5a44", "#e0b13c"), false);
    }

    // Marco del portal en el desembarco.
    const doorX = landingBack - 0.02;
    const doorW = 1.06;
    const doorH = 0.96;
    for (const side of [-1, 1]) {
      b.box(g, doorX, topY + doorH / 2 + 0.04, s.z + side * (doorW / 2 + 0.05), 0.14, doorH + 0.08, 0.12, tone("#4a3a2b", "#c8962a"), false);
    }
    b.box(g, doorX, topY + doorH + 0.04, s.z, 0.14, 0.12, doorW + 0.22, tone("#4a3a2b", "#c8962a"), false);
    // Umbral iluminado.
    b.box(g, doorX + 0.1, topY + 0.04, s.z, 0.24, 0.08, doorW, "#f0b458", false);

    // Panel luminoso del portal: sube hacia el siguiente piso.
    const doorCanvas = document.createElement("canvas");
    doorCanvas.width = 128;
    doorCanvas.height = 128;
    const dctx = doorCanvas.getContext("2d")!;
    const grad = dctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, "#ffe3a1");
    grad.addColorStop(0.45, "#e8a34f");
    grad.addColorStop(1, "#3a2a1c");
    dctx.fillStyle = grad;
    dctx.fillRect(0, 0, 128, 128);
    dctx.fillStyle = "rgba(44,36,28,0.55)";
    for (let i = 0; i < 4; i++) dctx.fillRect(20 + i * 8, 118 - i * 22, 88 - i * 16, 20);
    dctx.strokeStyle = "#fff3d2";
    dctx.lineWidth = 10;
    dctx.lineCap = "round";
    dctx.lineJoin = "round";
    dctx.beginPath();
    dctx.moveTo(64, 88);
    dctx.lineTo(64, 36);
    dctx.moveTo(44, 56);
    dctx.lineTo(64, 34);
    dctx.lineTo(84, 56);
    dctx.stroke();
    const doorTex = new THREE.CanvasTexture(doorCanvas);
    doorTex.colorSpace = THREE.SRGBColorSpace;
    const doorMat = new THREE.MeshBasicMaterial({ map: doorTex });
    const door = new THREE.Mesh(this.builder.unitPlane, doorMat);
    door.position.set(doorX + 0.085, topY + doorH / 2 + 0.02, s.z);
    door.rotation.y = Math.PI / 2;
    door.scale.set(doorW, doorH, 1);
    door.userData.dynamic = true;
    g.add(door);
    this.levelDisposables.push(doorTex, doorMat);

    // Cartel SALIDA / PISO sobre el arco, de frente a la cámara isométrica.
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 192;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#2c241c";
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = palette.stair;
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.fillStyle = palette.stair;
    ctx.font = "800 86px 'Trebuchet MS', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SALIDA", 256, 78);
    ctx.fillStyle = "#eadfc9";
    ctx.font = "700 42px monospace";
    ctx.fillText(`PISO ${String(this.floor + 1).padStart(2, "0")} ↑`, 256, 148);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const signMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true });
    const sign = new THREE.Mesh(this.builder.unitPlane, signMat);
    sign.position.set(landingBack + 0.32, topY + doorH + 0.48, s.z);
    sign.rotation.y = Math.PI / 4;
    sign.scale.set(1.5, 0.56, 1);
    sign.userData.dynamic = true;
    g.add(sign);
    this.levelDisposables.push(texture, signMat);

    // Halo dorado donde de verdad se sube: el descansillo, junto al botón.
    // En el tutorial la salida es una puerta a ras de suelo.
    const beaconX = this.tutorial ? s.x + baseX - 0.15 : s.x - 0.95;
    const beaconY = this.tutorial ? 0 : 1.92;
    const ringGeo = new THREE.RingGeometry(0.62, 0.8, 40);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xffce6b, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false });
    this.stairsRing = new THREE.Mesh(ringGeo, ringMat);
    this.stairsRing.rotation.x = -Math.PI / 2;
    this.stairsRing.position.set(beaconX, beaconY + 0.065, s.z);
    this.stairsRing.userData.dynamic = true;
    g.add(this.stairsRing);
    const arrowMat = new THREE.MeshBasicMaterial({ color: 0xf8c15e });
    this.stairsArrow = new THREE.Mesh(this.builder.unitCone, arrowMat);
    this.stairsArrow.position.set(beaconX, beaconY + 1.4, s.z);
    this.stairsArrow.userData.base = beaconY + 1.35;
    this.stairsArrow.rotation.x = Math.PI;
    this.stairsArrow.scale.set(0.36, 0.55, 0.36);
    this.stairsArrow.userData.dynamic = true;
    g.add(this.stairsArrow);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0xf4c56a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    this.stairsBeam = new THREE.Mesh(this.builder.unitCylinder, beamMat);
    this.stairsBeam.position.set(beaconX, beaconY + 1.6, s.z);
    this.stairsBeam.scale.set(1.0, 3.2, 1.0);
    this.stairsBeam.userData.dynamic = true;
    g.add(this.stairsBeam);
    this.stairsMats = [ringMat, arrowMat, beamMat];
    this.levelDisposables.push(ringGeo, ringMat, arrowMat, beamMat);
    this.updateStairState();
  }

  private updateStairState() {
    // Solo se enciende cuando ya se puede subir.
    for (const part of [this.stairsRing, this.stairsArrow, this.stairsBeam]) if (part) part.visible = this.cleared;
  }

  /** Todo lo añadido desde `from` es un mismo elemento: si tapa, se transparenta entero. */
  private markElement(from: number, tree = false, kind?: string) {
    const id = `${from}`;
    for (const part of this.levelGroup.children.slice(from)) part.traverse((o) => { if (o instanceof THREE.Mesh) { o.userData.element = id; o.userData.tree = tree; o.userData.kind = kind; } });
  }

  /** En la ladera, a qué altura se asienta cada pieza: toda ella a la misma. */
  private seatPieces(): ((mesh: THREE.Mesh) => number | null) | null {
    const { relief } = this.level;
    if (!relief) return null;
    const boxes = new Map<string, THREE.Box3>(), seats = new Map<string, number | null>();
    const boxOf = (mesh: THREE.Mesh) => { if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox(); return mesh.geometry.boundingBox!.clone().applyMatrix4(mesh.matrixWorld); };
    this.levelGroup.traverse((o) => {
      if (!(o instanceof THREE.Mesh) || o.userData.dynamic || o.userData.element === undefined) return;
      const box = boxes.get(o.userData.element);
      if (box) box.union(boxOf(o)); else boxes.set(o.userData.element, boxOf(o));
    });
    return (mesh) => {
      const { element, kind, paint } = mesh.userData;
      if (paint !== undefined || element !== undefined && !kind) return null;
      if (element === undefined) return seat(relief, boxOf(mesh));
      if (!seats.has(element)) seats.set(element, seat(relief, boxes.get(element)!, kind));
      return seats.get(element)!;
    };
  }

  /**
   * Las matas repetidas no se funden: se dibujan como copias de su molde, por
   * parcelas. Eran cuatro de cada diez puntos del Forestal. Las más altas que
   * quien juega siguen el camino de siempre, para poder transparentarse.
   */
  private plantStamps(solid: THREE.Mesh[]) {
    const TILE = 26, beds = new Map<string, THREE.Mesh[]>(), rest: THREE.Mesh[] = [], box = new THREE.Box3();
    for (const mesh of solid) {
      const { stamp, paint } = mesh.userData;
      if (stamp && paint === undefined) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        const e = mesh.matrixWorld.elements, key = `${mesh.geometry.id}:${Math.floor(e[12] / TILE)},${Math.floor(e[14] / TILE)}`;
        if (box.copy(mesh.geometry.boundingBox!).applyMatrix4(mesh.matrixWorld).max.y < 1.05) { const bed = beds.get(key); if (bed) bed.push(mesh); else beds.set(key, [mesh]); continue; }
      }
      rest.push(mesh);
    }
    if (!beds.size) return;
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    material.defines = { ROOTED: "" };
    this.levelDisposables.push(material);
    // En la ladera, la sombra también sube con la mata entera.
    const shade = this.level.relief && !this.mobile ? new THREE.MeshDepthMaterial() : null;
    if (shade) { shade.defines = { ROOTED: "" }; this.levelDisposables.push(shade); }
    for (const bed of beds.values()) {
      const copies = new THREE.InstancedMesh(bed[0].geometry, material, bed.length);
      bed.forEach((mesh, i) => copies.setMatrixAt(i, mesh.matrixWorld));
      copies.computeBoundingSphere();
      if (shade) copies.customDepthMaterial = shade;
      copies.castShadow = copies.receiveShadow = !this.mobile;
      this.levelGroup.add(copies);
      this.distant.push({ mesh: copies, reach: 40 });
      this.levelDisposables.push(copies);
    }
    solid.length = 0;
    for (const mesh of rest) solid.push(mesh);
  }

  /** Bake every static office mesh into one vertex-coloured batch. */
  /** Bosque cerrado y con bruma: a sesenta metros ya no se ve nada. */
  private get deepWoods() { return this.scenarioId === "reserva"; }
  /** Parcelas y matas del mapa, con la distancia a la que dejan de verse: lo que la bruma tapa no se dibuja. */
  private distant: Array<{ mesh: THREE.Mesh; reach: number }> = [];
  private distantAt = 0;
  private cullDistant(eye: THREE.Camera) {
    const now = performance.now(), wide = this.chasing;
    if (now - this.distantAt < 160) return;
    this.distantAt = now;
    const fog = this.scene.fog instanceof THREE.Fog ? this.scene.fog.far : Infinity;
    for (const { mesh, reach } of this.distant) {
      const ball = (mesh as THREE.InstancedMesh).boundingSphere ?? mesh.geometry.boundingSphere;
      // Desde arriba ya decide el encuadre; los cortes son solo para las vistas a ras de suelo.
      mesh.visible = !wide || !ball || Math.hypot(ball.center.x - eye.position.x, ball.center.z - eye.position.z) - ball.radius < Math.min(reach, fog);
    }
  }
  private mergeStaticLevel() {
    this.distant = [];
    this.levelGroup.updateMatrixWorld(true);
    const solid: THREE.Mesh[] = [];
    const originals: THREE.Mesh[] = [];
    const translucent = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const seats = this.seatPieces();
    this.levelGroup.traverse((object) => {
      if (!(object instanceof THREE.Mesh) || object.userData.dynamic) return;
      const material = object.material as THREE.Material;
      if (material instanceof THREE.MeshLambertMaterial) solid.push(object);
      else {
        const geometry = copyGeometry(object.geometry);
        geometry.applyMatrix4(object.matrixWorld);
        const at = seats?.(object);
        if (at != null) sink(this.level.relief!, geometry.attributes.position, at);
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
    this.plantStamps(solid);
    // Un mapa grande va por parcelas: la cámara solo dibuja las que ve.
    const plots = new Map<string, THREE.Mesh[]>();
    const tile = this.level.brooks || this.level.outside ? 17 : 0;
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
    this.levelDisposables.push(material, painted);
    this.seeThrough = new SeeThrough(this.levelGroup, !this.mobile);
    for (const [key, list] of plots) {
      const merged = mergeSolid(list);
      if (!merged) continue;
      if (seats && !key.startsWith("paint")) {
        let v = 0;
        for (const mesh of list) { const { count } = mesh.geometry.attributes.position, at = seats(mesh); if (at != null) sink(this.level.relief!, merged.attributes.position as THREE.BufferAttribute, at, v, count); v += count; }
      }
      measure(merged);
      const paint = /^paint(\d)/.exec(key);
      const mesh = new THREE.Mesh(merged, paint ? painted : material);
      // Después de todo lo macizo, capa a capa; cada parcela con su turno fijo.
      if (paint) mesh.renderOrder = 1 + Number(paint[1]) * 0.1 + coat++ * 0.0001;
      mesh.castShadow = !this.mobile && !paint;
      mesh.receiveShadow = !this.mobile;
      this.levelGroup.add(mesh);
      this.levelDisposables.push(merged);
      if (tile && key !== "") this.distant.push({ mesh, reach: Infinity });
      let at = 0;
      for (let i = 0; i < list.length;) {
        const { element, tree } = list[i].userData;
        const start = at;
        const boxes: THREE.Box3[] = [];
        do {
          const { geometry, matrixWorld } = list[i];
          if (element !== undefined) {
            if (!geometry.boundingBox) geometry.computeBoundingBox();
            boxes.push(geometry.boundingBox!.clone().applyMatrix4(matrixWorld));
          }
          at += geometry.index?.count ?? geometry.attributes.position.count;
          i++;
        } while (i < list.length && element !== undefined && list[i].userData.element === element);
        if (boxes.length) this.seeThrough.add(merged, start, at - start, boxes, !!tree);
      }
    }
    for (const [material, list] of translucent) {
      const geo = mergeGeometries(list, false);
      list.forEach((x) => x.dispose());
      if (!geo) continue;
      const mesh = new THREE.Mesh(geo, material);
      mesh.renderOrder = 0;
      this.levelGroup.add(mesh);
      this.levelDisposables.push(geo);
    }
    if (tile) pruneEmpty(this.levelGroup);
  }

  private pickInitialSpawns(count: number): SpawnPoint[] {
    const byId = new Map(this.level.spawns.map((s) => [s.furnitureId, s]));
    const chosen: SpawnPoint[] = [];
    const first = byId.get(this.level.firstSpawnId);
    if (first) chosen.push(first);
    const candidates = this.level.spawns.filter((s) => s.furnitureId !== this.level.firstSpawnId);
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    const usedRooms = new Set(chosen.map((s) => s.room));
    candidates.sort((a, b) => {
      const pa = (a.room >= 0 ? 0 : 1) + (usedRooms.has(a.room) ? 1 : 0);
      const pb = (b.room >= 0 ? 0 : 1) + (usedRooms.has(b.room) ? 1 : 0);
      return pa - pb;
    });
    for (const spawn of candidates) {
      if (chosen.length >= count) break;
      if (usedRooms.has(spawn.room)) continue;
      chosen.push(spawn);
      usedRooms.add(spawn.room);
    }
    for (const spawn of candidates) {
      if (chosen.length >= count) break;
      if (!chosen.includes(spawn)) chosen.push(spawn);
    }
    return chosen;
  }

  private debrisMaterial: THREE.MeshLambertMaterial | null = null;

  /** Bake a group of primitive meshes into ONE vertex-coloured mesh. */
  private bakeGroup(group: THREE.Group): THREE.Mesh | null {
    group.updateMatrixWorld(true);
    const parts: THREE.BufferGeometry[] = [];
    group.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      const material = object.material as THREE.MeshLambertMaterial;
      const geometry = copyGeometry(object.geometry);
      geometry.applyMatrix4(object.matrix.clone().premultiply(new THREE.Matrix4()));
      geometry.deleteAttribute("uv");
      const count = geometry.attributes.position.count;
      const colors = new Float32Array(count * 3);
      for (let i = 0; i < count; i++) {
        colors[i * 3] = material.color.r;
        colors[i * 3 + 1] = material.color.g;
        colors[i * 3 + 2] = material.color.b;
      }
      geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
      parts.push(geometry);
    });
    const merged = parts.length ? mergeGeometries(parts, false) : null;
    parts.forEach((part) => part.dispose());
    if (!merged) return null;
    measure(merged);
    this.debrisMaterial ??= new THREE.MeshLambertMaterial({ vertexColors: true });
    const mesh = new THREE.Mesh(merged, this.debrisMaterial);
    mesh.castShadow = !this.mobile;
    mesh.receiveShadow = !this.mobile;
    return mesh;
  }

  private spawnDebris() {
    for (const def of this.level.debris) {
      const scratch = new THREE.Group();
      const rng = (seed: number) => {
        let a = seed >>> 0;
        return () => {
          a = (a + 0x6d2b79f5) | 0;
          let t = Math.imul(a ^ (a >>> 15), 1 | a);
          t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
          return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
        };
      };
      const rand = rng(def.id.split("").reduce((acc, ch) => acc * 31 + ch.charCodeAt(0), 7));
      const colors = ["#8a7a68", "#6f6255", "#a08b6f", "#5d5348", "#97836a"];
      const pieces = 5 + Math.floor(rand() * 2);
      for (let i = 0; i < pieces; i++) {
        const w = 0.3 + rand() * 0.55;
        const h = 0.18 + rand() * 0.3;
        const d = 0.3 + rand() * 0.5;
        const px = (rand() - 0.5) * Math.max(0.2, def.w - 0.4);
        const pz = (rand() - 0.5) * Math.max(0.2, def.d - 0.4);
        const box = this.builder.box(scratch, px, h / 2 + i * 0.05, pz, w, h, d, colors[i % colors.length], true);
        box.rotation.y = rand() * Math.PI;
      }
      const plank = this.builder.box(scratch, 0, 0.42, 0, Math.max(def.w, def.d) * 0.9, 0.07, 0.16, "#b98f61", true);
      plank.rotation.y = rand() * Math.PI;
      const group = new THREE.Group();
      group.position.set(def.x, 0, def.z);
      const baked = this.bakeGroup(scratch);
      if (baked) group.add(baked);
      this.levelGroup.add(group);
      this.debris.push({ id: def.id, x: def.x, z: def.z, w: def.w, d: def.d, progress: 0, cleared: false, group, thud: 0 });
    }
  }

  private clearDebris(entity: DebrisEntity) {
    entity.cleared = true;
    entity.progress = 1;
    this.levelGroup.remove(entity.group);
    const points = 30 + this.floor * 5;
    this.score += points;
    for (let i = 0; i < 26; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(0.6, 2.4);
      this.puffs.spawn(entity.x, rand(0.1, 0.5), entity.z, Math.cos(a) * sp, rand(0.6, 1.8), Math.sin(a) * sp, rand(0.7, 1.3), i % 2 ? 0xcbb89e : 0xa08b6f, rand(0.3, 0.45), rand(0.9, 1.4), 0.7);
    }
    this.emitPopup(`+${points}`, entity.x, 1.2, entity.z, "¡PASO LIBRE!", "score");
    this.callbacks.onToast("ESCOMBROS APARTADOS: CAMINO ABIERTO", "good");
    audio.sfx("rubble");
    buzz(30);
    this.shake = Math.max(this.shake, 0.12);
    this.emitLevelInfo();
    this.checkpoint();
  }

  /** Coloca 3 quesos escondidos sobre muebles de salas distintas. */
  private spawnCheeses() {
    const kinds = new Set(["table", "cabinet", "counter", "fridge", "box", "shelf", "desk"]);
    const candidates = this.level.furniture.filter((f) => kinds.has(f.kind));
    if (candidates.length === 0) return;
    let seed = (this.level.seed ^ Math.imul(this.floor, 0x9e3779b1)) >>> 0;
    const rng = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    // La primera, en cualquier sitio; las demás, lejos de las otras y siempre
    // en salas distintas: nunca aparecen juntas.
    const chosen: typeof candidates = [];
    while (chosen.length < Math.min(MAX_CHEESES, candidates.length)) {
      const rooms = new Set(chosen.map((f) => f.room));
      const fresh = candidates.filter((f) => !rooms.has(f.room));
      const pool = fresh.length ? fresh : candidates.filter((f) => !chosen.includes(f));
      const worth = (f: (typeof candidates)[number]) => {
        const gap = Math.min(...[this.level.playerStart, ...chosen].map((c) => Math.hypot(c.x - f.x, c.z - f.z)));
        return Math.min(gap, 11) * (0.45 + rng() * 0.55);
      };
      const ranked = pool.map((f) => ({ f, value: chosen.length ? worth(f) : rng() })).sort((a, b) => b.value - a.value);
      chosen.push(ranked[0].f);
    }
    chosen.forEach((f, index) => {
      const top = f.kind === "shelf" ? f.h + 0.02 : f.h;
      const baseY = top + 0.14;
      const group = new THREE.Group();
      group.position.set(f.x, baseY, f.z);
      group.rotation.y = Math.floor(rng() * 4) * (Math.PI / 2) + 0.35;
      this.buildTreat(group);
      const glowMat = new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.24, depthWrite: false });
      const glowGeo = new THREE.CircleGeometry(0.42, 22);
      const glow = new THREE.Mesh(glowGeo, glowMat);
      glow.rotation.x = -Math.PI / 2;
      glow.position.y = -0.13;
      glow.renderOrder = 4;
      group.add(glow);
      this.levelGroup.add(group);
      this.cheeses.push({
        id: `cheese-${index}`,
        x: f.x, y: baseY, z: f.z, baseY,
        eaten: false, progress: 0, nibble: 0, bob: rng() * Math.PI * 2,
        group, glow, glowMat,
      });
    });
  }

  /** La golosina escondida depende de quién juega: queso, zanahoria o paleta helada. */
  private buildTreat(group: THREE.Group) {
    const kind = heroInfo(this.heroId).kind;
    if (kind !== "mouse") {
      const piece = (geometry: THREE.BufferGeometry, color: string, x: number, y: number, rz = 0) => {
        const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color }));
        mesh.position.set(x, y, 0);
        mesh.rotation.z = rz;
        mesh.castShadow = !this.mobile;
        group.add(mesh);
      };
      if (kind === "rabbit") {
        piece(new THREE.CylinderGeometry(0.1, 0.015, 0.42, 12), "#ee8434", 0, 0.06);
        for (const x of [-0.05, 0, 0.05]) piece(new THREE.CylinderGeometry(0.006, 0.026, 0.2, 6), "#7bab55", x, 0.34, -x * 6);
        for (const y of [0.0, 0.1]) piece(new THREE.CylinderGeometry(0.075 + y * 0.12, 0.07 + y * 0.12, 0.012, 12), "#d96f22", 0, y + 0.02);
      } else {
        piece(new THREE.CapsuleGeometry(0.115, 0.17, 4, 14), "#e2483f", 0, 0.13);
        piece(new THREE.CapsuleGeometry(0.03, 0.13, 3, 8), "#f58a78", -0.06, 0.15);
        piece(new THREE.CylinderGeometry(0.022, 0.022, 0.2, 8), "#e6c48f", 0, -0.09);
      }
      return;
    }
    const cheeseMat = new THREE.MeshLambertMaterial({ color: "#f7c948" });
    const rindMat = new THREE.MeshLambertMaterial({ color: "#d99a1f" });
    const holeMat = new THREE.MeshLambertMaterial({ color: "#c98a18" });
    const wedgeGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.2, 3);
    const wedge = new THREE.Mesh(wedgeGeo, cheeseMat);
    wedge.castShadow = !this.mobile;
    group.add(wedge);
    // Corteza fina alrededor de la base y agujeros en la tapa.
    const rindGeo = new THREE.CylinderGeometry(0.285, 0.285, 0.055, 3);
    const rind = new THREE.Mesh(rindGeo, rindMat);
    rind.position.y = -0.08;
    group.add(rind);
    for (const [hx, hz, hr] of [[-0.08, 0.02, 0.05], [0.07, -0.05, 0.04], [0.03, 0.1, 0.035]] as const) {
      const holeGeo = new THREE.CylinderGeometry(hr, hr, 0.014, 10);
      const hole = new THREE.Mesh(holeGeo, holeMat);
      hole.position.set(hx, 0.102, hz);
      group.add(hole);
    }
  }

  private disposeCheese(cheese: CheeseEntity) {
    cheese.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mat = obj.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat.dispose();
      }
    });
  }

  private eatCheese(cheese: CheeseEntity) {
    if (cheese.eaten) return;
    cheese.eaten = true;
    cheese.progress = 1;
    this.levelGroup.remove(cheese.group);
    this.disposeCheese(cheese);
    const points = 150 + this.floor * 15;
    this.score += points;
    this.cheer = 1;
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(0.5, 2.0);
      this.confetti.spawn(
        cheese.x + rand(-0.1, 0.1), cheese.baseY + rand(0, 0.2), cheese.z + rand(-0.1, 0.1),
        Math.cos(a) * sp, rand(0.8, 2.2), Math.sin(a) * sp,
        rand(0.5, 0.9), i % 2 ? 0xffd84d : 0xf2b632, 0.11, 0.05, 1
      );
    }
    this.emitPopup(`+${points}`, cheese.x, cheese.baseY + 0.35, cheese.z, heroInfo(this.heroId).treat.one, "score");
    audio.sfx("cheese");
    buzz(25);
    this.eatingCheese = null;
    this.startMeal(({ rabbit: "zanahoria", mouse: "queso", fox: "paleta" } as Record<string, SnackId>)[heroInfo(this.heroId).kind] ?? "paleta", { quick: true });
    this.eatAnim = 1;
    this.checkpoint();
    this.emitHud();
  }

  private spawnNpcs() {
    const def = this.scenarioId ? getScenario(this.scenarioId) : undefined;
    if (def && this.level.lodge !== undefined) {
      for (const folk of LODGE_FOLK[this.level.lodge] ?? []) this.spawnLander({ ...folk, radius: 0 });
      const guest = this.level.lodge === HOME_MAIN && home.fixed ? homeGuest(Date.now() / 60000) : null;
      const seat = guest && this.nav?.nearestFree(HOME_GUEST_SPOT.x, HOME_GUEST_SPOT.z);
      if (guest && seat) {
        this.spawnLander({ ...guest, ...seat, radius: 0 });
        this.npcs[this.npcs.length - 1].lines = guest.lines;
      }
      return;
    }
    if (def && this.place === "tent") {
      if (this.level.furniture.some((f) => f.kind === "altar") && !this.quests.errand) this.spawnFlora(FLORA_HOST.x, FLORA_HOST.z);
      return;
    }
    if (def && this.place === "ancient") {
      this.spawnWalkers(ANCIENT_FOLK, ANCIENT_SPOTS);
      if (this.mate) this.spawnHelper(this.mate, this.player.x + 1.1, this.player.z + 0.4);
      return;
    }
    if (def && this.place === "cabin") {
      const anya = this.makeNpc({ id: "cabin-anya", roomId: 0, ...CABIN_HOST }, "campero", {
        role: "lider", name: "Anya", homeX: CABIN_HOST.x, homeZ: CABIN_HOST.z, homeRadius: 0.35,
      }, FOX_LOOKS.anya);
      anya.job = "Líder Campista";
      this.npcs.push(anya);
      return;
    }
    const site = this.siteDef;
    if (def && site) {
      this.spawnCrew(def);
      for (const { name, job, x, z, look, lines, roams } of [...site.folk, ...(site.out?.folk ?? [])].filter((f) => !this.shut || BEACH_CREW.includes(f.name))) {
        const npc = this.makeNpc({ id: `site-${name}`, roomId: 0, x, z }, undefined, { role: "paseante", name, homeX: x, homeZ: z, homeRadius: 0.4 }, look);
        npc.job = job;
        npc.lines = this.spilled && SPILL_LINES[name] ? [...SPILL_LINES[name]] : lines;
        npc.roams = this.shut ? false : roams;
        npc.facing = Math.PI * 0.25;
        this.npcs.push(npc);
      }
      if (this.shut) return;
      if (!this.level.wing) this.spawnBrigade();
      if (this.level.wing === "cocina") this.openKitchen();
      else if (this.level.wing && !isHome(this.level.wing) && !isUpper(this.level.wing)) for (const who of sittersOf(this.level, this.level.seed & 63)) this.seatNpc(who);
      const spots = this.level.npcSpots;
      const count = Math.min(this.level.wing ? 9 : def.maxRabbits, site.visitors.length);
      for (let i = 0; i < count; i++) this.npcs.push(this.makeVisitor(spots[Math.floor((i * spots.length) / count)], i));
      return;
    }
    if (def) {
      this.spawnHelper("fox", -1.6, 3.4);
      this.spawnHelper("lola", LOLA_HAUNTS[0].x, LOLA_HAUNTS[0].z);
      if (this.mate === "anya") this.spawnHelper("anya", 1.4, 4.6);
      for (const folk of LAND_SPOTS) this.spawnLander(folk);
      this.spawnBrigade();
      if (this.level.meadow) {
        this.spawnWalkers(TRAIL_FOLK, TRAIL_SPOTS);
        if (this.quests.errand) this.spawnFlora(GARDEN_HOST.x, GARDEN_HOST.z);
      }
      this.spawnWaterKids();
      this.kids = new KidRange(this.builder, this.levelGroup, (hit, x, z) => audio.sfx("thud", (hit ? 0.5 : 0.18) * this.hearing(x, z, 9)));
      this.spawnCrew(def);
      // Conejos campistas repartidos por todo el mapa (no solo los primeros).
      const total = this.level.npcSpots.length;
      const count = Math.min(def.maxRabbits, total);
      for (let i = 0; i < count; i++) {
        const spot = this.level.npcSpots[Math.floor((i * total) / count)];
        if (this.npcs.some((n) => n.id === spot.id)) continue;
        this.npcs.push(this.makeCamper(spot, def.costume, CAMPERS[i % CAMPERS.length]));
      }
      return;
    }
    if (this.demo && !this.menu.fire) {
      this.spawnMenuOffice();
      return;
    }
    // Oficinistas: salen de la semilla del piso, así al recargar son los mismos.
    const cast = floorCast(eraOf(this.floor), this.level.seed, this.level.npcSpots.length);
    this.level.npcSpots.forEach((spot, i) => {
      const character = cast[i];
      const npc = this.makeNpc(spot, undefined, undefined, character.look);
      npc.name = character.name;
      npc.thanks = character.thanks;
      npc.job = character.job[0].toUpperCase() + character.job.slice(1);
      npc.lines = [...character.lines, ...(OFFICE_MORE[character.name] ?? [])];
      npc.smoker = character.look.gear.some((item) => item === "cigarette" || item === "cigar");
      if (character.carefree && !this.demo) { npc.carefree = true; npc.state = "safe"; npc.panicSign.visible = false; this.initSafeOrbit(npc); }
      this.npcs.push(npc);
    });
  }

  /** Conejos fijos del centro seguro: bomberos, rescate, instructor y niños. */
  private spawnCrew(def: ScenarioDef) {
    const crew = this.siteDef?.crew;
    for (const [i, fixed] of def.center.rabbits.entries()) {
      // Playa cerrada: ni oleadas ni quien las organiza.
      if (this.shut && fixed.role === "instructor") continue;
      // En las casas de los vecinos no hay cuadrilla: solo la familia.
      if (crew && !crew[i]) continue;
      const rabbit = crew ? { ...fixed, x: crew[i][0], z: crew[i][1] } : fixed;
      const spot = { id: rabbit.id, roomId: 0, x: rabbit.x, z: rabbit.z };
      this.npcs.push(this.makeNpc(spot, rabbit.costume, {
        role: rabbit.role,
        name: rabbit.name,
        homeX: rabbit.x,
        homeZ: rabbit.z,
        homeRadius: rabbit.role === "nino" ? 1.0 : Math.min(2.2, def.center.radius * 0.35),
        scale: rabbit.scale,
      }, rabbit.look));
    }
  }

  /** Cliente de paso de un mapa de trabajo: con nombre, aspecto y charla propios. */
  private makeVisitor(spot: { id: string; roomId: number; x: number; z: number }, index: number): GameNpc {
    const { name, job, look, lines } = this.siteDef!.visitors[index];
    const npc = this.makeNpc(spot, undefined, undefined, look);
    npc.name = name;
    npc.job = job[0].toUpperCase() + job.slice(1);
    npc.lines = [...lines, ...moreLines(name)];
    return npc;
  }

  /** Lo que se cuida alrededor de cada mapa, y lo que se sabe de cada fuego. */
  private readonly careStore = CareBook.load();
  private spillBook = CareBook.load(SPILL_CARE_KEY);
  /** Mientras dura un derrame, la faena es otra y se anota aparte. */
  private get careBook() { return this.spilled ? this.spillBook : this.careStore; }
  private readonly mastery = Mastery.load();
  private care: CareLife | null = null;
  /** La oleada en marcha ocurre fuera del recinto. */
  private waveOut = false;
  /** Casco, careta y demás, puestos encima de quien juega. */
  private protection: { on: HeroRig; gear: Protection } | null = null;
  private dressHero() {
    const on = this.site?.geared ? this.rig : null;
    if (this.protection?.on === (on ?? undefined)) return;
    this.protection?.gear.dispose();
    this.protection = on ? { on, gear: new Protection(this.builder, on) } : null;
  }
  /** Aspas y ruedas que giran solas. */
  private spinners: THREE.Object3D[] = [];
  private riverPaint: Array<{ mat: THREE.MeshLambertMaterial; clear: THREE.Color }> = [];
  /** Nadar, remar y todo lo que pasa en el agua del mapa. */
  private bathing: WaterPlay | null = null;
  private createBathing(): WaterPlay | null {
    const { sea, pools } = openWater(this.level);
    if (!sea && !pools.length || this.shut) return null;
    return new WaterPlay({
      level: this.level, world: this.levelGroup, builder: this.builder, mobile: this.mobile, player: this.player,
      colliders: () => this.colliders,
      land: (x, z) => this.nav?.nearestFree(x, z) ?? null,
      reach: (x, z) => { const at = this.nav?.nearestFree(x, z); return !!at && Math.hypot(at.x - x, at.z - z) < 0.9 && !!this.nav!.path(this.level.playerStart, at); },
      ducks: (got, medal) => {
        const coins = medal * 3;
        if (medal) { this.coins.add(coins); this.scenarioPoints += medal * 5; this.saveScenarioProgress(); this.cheer = Math.max(this.cheer, 1); }
        this.callbacks.onToast(medal ? `${MEDALS[medal]} · ${got} patitos a salvo · +${coinsText(coins)}` : `Solo ${got}. Los demás se fueron de vacaciones.`, medal ? "good" : "info");
      },
      splash: (x, z, count, speed) => { for (let i = 0; i < count; i++) { const a = rand(0, Math.PI * 2), v = rand(0.3, 1) * speed; this.puffs.spawn(x + Math.cos(a) * 0.3, 0.12, z + Math.sin(a) * 0.3, Math.cos(a) * v, rand(0.6, 1.4) * speed, Math.sin(a) * v, rand(0.35, 0.7), 0xe3f7fa, 0.13, 0.3, 0.8); } },
      sfx: (name, volume) => audio.sfx(name, volume),
      toast: (text, tone) => this.callbacks.onToast(text, tone),
      play: (id) => this.playArcade(id),
      lap: (medal, seconds, mode) => {
        const token = ({ playa: "perla", represa: "gota", reserva: "pinon" } as Partial<Record<ScenarioId, TokenId>>)[this.scenarioId!], coins = medal * 3;
        if (token) this.purse.earn(token, medal);
        this.coins.add(coins); this.scenarioPoints += medal * 5; this.saveScenarioProgress();
        this.burstConfetti(this.player.x, 1, this.player.z, 14 + medal * 10); this.cheer = Math.max(this.cheer, 1);
        this.callbacks.onToast(`${MEDALS[medal]} · Vuelta ${mode === "kayak" ? "en kayak" : "a nado"} en ${seconds.toLocaleString("es")} s · ${token ? `+${amount(token, medal)} · ` : ""}+${coinsText(coins)}`, "good");
      },
      litter: (left) => {
        const coins = left ? 1 : 6;
        this.coins.add(coins); this.scenarioPoints += left ? 2 : 10; this.saveScenarioProgress();
        this.callbacks.onToast(left ? `Basura fuera del agua. ${left === 1 ? "Queda una" : `Quedan ${left}`}. +${coinsText(coins)}` : `¡Agua limpia! +${coinsText(coins)}`, "good");
      },
    });
  }
  private createCareLife(): CareLife | null {
    const out = this.siteDef?.out;
    if (!out) return null;
    return new CareLife({
      group: this.levelGroup, builder: this.builder, player: this.player, book: this.careBook,
      sound: (name, volume) => audio.sfx(name, volume),
      reward: (text, note, x, z, points) => { this.scenarioPoints += points; this.score += points; this.emitPopup(text, x, 1.5, z, note, "score"); this.saveScenarioProgress(); },
      toast: (text) => this.callbacks.onToast(text, "good"),
      puff: (x, y, z, wet) => { for (let i = 0; i < 6; i++) this.puffs.spawn(x + rand(-0.3, 0.3), y, z + rand(-0.3, 0.3), rand(-0.6, 0.6), rand(0.5, 1.4), rand(-0.6, 0.6), rand(0.4, 0.8), wet ? 0x9fd8ea : 0xc9ad7f, 0.1, 0.4, 0.6); },
      changed: () => { this.tollZone(-0.05, 2); if (this.spilled && stainOf(this.spillBook) <= 0) this.spill.heal(); this.emitHud(); },
    }, this.spilled ? SPILL_CARE[this.scenarioId!] ?? [] : out.care);
  }
  /** Charla entre dos que comparten plazuela: se oye al pasar y sigue donde quedó. */
  private tale: { a: GameNpc; b: GameNpc; lines: readonly string[]; at: number; left: number } | null = null;
  private taleWait = 6;
  /** Qué conversación le toca a cada quien. */
  private taleNext = new Map<string, number>();
  private updateTale(dt: number) {
    const { tale } = this;
    if (tale) {
      const near = Math.hypot(tale.a.x - this.player.x, tale.a.z - this.player.z) < 10;
      if (!near || this.inDialogue || this.scenarioWaveActive || this.fires.length || !this.npcs.includes(tale.a) || !this.npcs.includes(tale.b)) { this.tale = null; this.taleWait = 8; return; }
      for (const [one, other] of [[tale.a, tale.b], [tale.b, tale.a]]) one.facing = this.angleLerp(one.facing, Math.atan2(other.x - one.x, other.z - one.z), dt * 5);
      if ((tale.left -= dt) > 0) return;
      const text = tale.lines[tale.at];
      if (!text) { tale.b.habit?.play("laugh"); this.taleNext.set(tale.a.name, (this.taleNext.get(tale.a.name) ?? 0) + 1); this.tale = null; this.taleWait = 16 + Math.random() * 14; return; }
      const [talks, hears] = tale.at % 2 ? [tale.b, tale.a] : [tale.a, tale.b], span = 1.5 + text.length * 0.05;
      this.murmur(talks, text, true, span + 0.3);
      talks.habit?.play("chat"); hears.habit?.play("nod");
      tale.at++; tale.left = span;
      return;
    }
    if (this.inDialogue || this.scenarioWaveActive || this.fires.length || (this.taleWait -= dt) > 0) return;
    this.taleWait = 2;
    for (const a of this.npcs) {
      const set = TALES.get(a.name);
      if (!set || Math.hypot(a.x - this.player.x, a.z - this.player.z) > 7) continue;
      const b = this.npcs.find((n) => n.name === set.pal);
      if (!b || Math.hypot(a.x - b.x, a.z - b.z) > 5) continue;
      this.tale = { a, b, lines: set.tales[(this.taleNext.get(a.name) ?? 0) % set.tales.length], at: 0, left: 0.4 };
      return;
    }
  }
  /** La jornada de la zona: cada tanto suena algo y todo el mundo cambia de ánimo. */
  private momentAt = 0;
  private momentWait = 50;
  private updateMoment(dt: number) {
    const day = MOMENTS[this.scenarioId!];
    if (!day || this.spilled || this.demo || this.level.wing || this.scenarioWaveActive || this.drill || this.duel || this.inDialogue || this.flight || this.tale || this.fires.length || (this.momentWait -= dt) > 0) return;
    this.momentWait = rand(MOMENT_EVERY[0], MOMENT_EVERY[1]);
    const now = day[this.momentAt++ % day.length];
    this.callbacks.onToast(now.call, "info");
    audio.office("bowl", 0.5);
    const crowd = this.npcs.filter((n) => n !== this.dialogueNpc && !n.busy).map((n) => ({ n, d: Math.hypot(n.x - this.player.x, n.z - this.player.z) })).filter(({ d }) => d < 16).sort((a, b) => a.d - b.d);
    crowd.forEach(({ n }) => { n.habit?.play(now.gesture); });
    crowd.slice(0, now.lines.length).forEach(({ n }, i) => this.murmur(n, now.lines[i], true, 2.4 + now.lines[i].length * 0.05));
  }
  /** La Reserva: el desafío de los nueve focos y lo que pasa después de perder. */
  private blaze: Blaze | null = null;
  private brigade: Brigade | null = null;
  private season: Season | null = null;
  private retreat: "none" | "scene" | "talk" = "none";
  private gateTold = 0;
  private blazeSign = (i: number, text: string | null, x: number, y: number, z: number) => {
    let el = this.gagSigns[i];
    if (!text) { el?.remove(); this.gagSigns[i] = null; return; }
    if (!el) { el = document.createElement("div"); el.className = "npc-emote is-alarm"; el.setAttribute("aria-hidden", "true"); el.append(document.createElement("b")); this.overlay.appendChild(el); this.gagSigns[i] = el; }
    if (el.firstElementChild!.textContent !== text) el.firstElementChild!.textContent = text;
    const p = this.project(x, y, z);
    el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
  };
  private get reserveKit() {
    return {
      group: this.actorsGroup, builder: this.builder, mobile: this.mobile, player: this.player,
      puff: (x: number, y: number, z: number, color: number, size: number) => this.puffs.spawn(x, y, z, rand(-0.3, 0.3), rand(0.5, 1.5), rand(-0.3, 0.3), 1.1 + size, color, size * 0.4, size * 1.5, 0.5),
    };
  }
  private reserveOptions() {
    if (this.scenarioId !== "reserva" || this.season !== "green" || this.fires.length || this.scenarioTimedOut || Math.hypot(this.player.x - 3.8, this.player.z - 51) > 2.2) return [];
    return [{ id: "blaze-start", label: "Desafío: nueve focos", name: "Desafío", x: 3.8, z: 51, run: () => this.startBlaze() }];
  }
  private startBlaze() {
    if (this.blaze) return;
    this.gag?.dispose(); this.gag = null; this.tale = null;
    this.setExtinguisher("A");
    this.callbacks.onToast("Agua lista. Los focos nacen de uno en uno: que nunca haya nueve.", "fire");
    this.blaze = new Blaze({
      ...this.reserveKit, spawns: () => this.level.spawns, burning: (id) => this.fires.some((f) => f.id === id), fires: () => this.fires.length,
      ignite: (spawn) => { this.addFire(spawn, -0.3); this.emitHud(); },
      free: (x, z) => (this.blocked(x, z, 0.5) ? this.nav?.nearestFree(x, z) ?? null : { x, z }),
      sign: this.blazeSign,
      toast: (text, kind) => this.callbacks.onToast(text, kind),
      reward: (text, note, x, z, points) => { this.scenarioPoints += points; this.score += points; this.emitPopup(text, x, 1.5, z, note, "score"); },
      sound: (name, volume) => audio.sfx(name, volume),
      lose: () => this.loseBlaze(),
      win: (saved, points) => {
        this.scenarioPoints += 150; this.score += 150; this.saveScenarioProgress();
        audio.sfx("clear");
        this.openScenarioDialogue(this.npcs.find((n) => n.name === "Pehuén") ?? null, "Pehuén", `Se acabó. El bosque está en pie. ${saved ? `Ayudaste a ${saved} y sumaste ${points + 150} puntos.` : "Sumaste 150 puntos."} Voy a tocar el silbato una vez, de pura alegría.`, [{ id: "close", label: "¡Lo logramos!" }]);
      },
    });
  }
  /** Se perdió: retirada, carros de la 19 y la 33, y la Reserva cerrada. */
  private loseBlaze() {
    loseReserve();
    this.fires = []; this.targetFire = null;
    this.resetInput();
    Object.assign(this.player, { x: 0, z: 52, vx: 0, vz: 0, facing: Math.PI });
    this.brigade?.dispose();
    this.brigade = new Brigade(this.reserveKit, "arrive");
    this.retreat = "scene";
    audio.sfx("boom", 0.7);
    this.runFade(true);
    this.saveScenarioProgress();
    this.flight = new Flight("retreat", [], [
      { at: 0, eye: [-16, 13, 50], look: [2, 3, 22] }, { at: 0.36, eye: [-9, 5, 56], look: [4, 1.4, 46] }, { at: 0.7, eye: [6, 3.4, 58], look: [0, 1, 46] }, { at: 1, eye: [1.8, 2, 56], look: [0, 0.8, 51.6] },
    ]);
    this.emitHud();
  }
  private updateReserve(dt: number) {
    if (this.blaze && !this.blaze.update(dt, this.simTime)) { this.blaze.dispose(); this.blaze = null; }
    if (this.blaze) return;
    if (this.retreat === "scene" && !this.flight) {
      this.retreat = "talk";
      const [[nurse, care], [captain, words]] = AFTER_LOSS;
      this.openScenarioDialogue(null, nurse, care, [{ id: "reserve:captain", label: "Gracias…" }]);
      this.reserveNext = () => this.openScenarioDialogue(null, captain, words, [{ id: "reserve:end", label: "Volveré a plantar" }]);
      return;
    }
    if (this.retreat === "talk") { this.brigade?.update(dt, this.simTime); if (!this.scenarioDialogue) { this.retreat = "none"; this.reloadReserve(); } return; }
    const now = reserveSeason();
    if (this.season === null) {
      this.season = now;
      if (now !== "green") { this.brigade?.dispose(); this.brigade = new Brigade(this.reserveKit, now === "closed" ? "hold" : "plant"); this.callbacks.onToast(now === "closed" ? WHILE_CLOSED[0] : "Volvió la gente del Forestal: están replantando. Mira por dónde pisas.", "info"); }
    } else if (now !== this.season && !this.inDialogue && !this.fires.length) { this.reloadReserve(); return; }
    this.brigade?.update(dt, this.simTime);
    if (now === "closed" && this.player.z < GATE_Z) {
      this.player.z = GATE_Z; this.player.vz = Math.max(0, this.player.vz);
      if (this.simTime - this.gateTold > 5) { this.gateTold = this.simTime; this.callbacks.onToast(WHILE_CLOSED[1 + Math.floor(Math.random() * 2)], "fire"); }
    }
  }
  private reserveNext: (() => void) | null = null;
  /** El mapa cambia de estado: se monta otra vez tras el telón. */
  private reloadReserve() {
    const def = getScenario("reserva")!;
    this.season = reserveSeason();
    this.veil.cover(def.name, () => { this.saveScenarioProgress(); this.callbacks.onTravel?.("reserva", this.visitInfo(def)); });
  }
  /** Gag mudo al fondo. Nadie lo pidió. */
  private gag: GagShow | null = null;
  private gagWait = 45;
  private gagDeck: number[] = [];
  private gagSigns: Array<HTMLElement | null> = [];
  /** Signo mudo sobre la cabeza de alguien. */
  private gagSign(i: number, text: string | null, sx: number, sy: number, sz: number) {
    let el = this.gagSigns[i];
    if (!text) { el?.remove(); this.gagSigns[i] = null; return; }
    if (!el) { el = document.createElement("div"); el.className = "npc-emote is-surprise"; el.setAttribute("aria-hidden", "true"); el.append(document.createElement("b")); this.overlay.appendChild(el); this.gagSigns[i] = el; }
    if (el.firstElementChild!.textContent !== text) el.firstElementChild!.textContent = text;
    const p = this.project(sx, sy, sz);
    el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
  }
  private updateGag(dt: number) {
    if (this.gag) {
      if (this.scenarioWaveActive || !this.gag.update(dt, this.simTime)) { this.gag.dispose(); this.gag = null; this.gagWait = 70 + Math.random() * 60; }
      return;
    }
    if (this.demo || this.shut || this.level.wing || this.scenarioWaveActive || this.drill || this.duel || this.inDialogue || this.flight || this.fires.length || (this.gagWait -= dt) > 0) return;
    this.gagWait = 6;
    this.startGag();
  }
  /** Busca una franja despejada detrás de quien juega, a lo ancho de la pantalla. */
  private startGag(id?: string): boolean {
    const back = Math.atan2(this.cameraDir.x, this.cameraDir.z), { x: px, z: pz } = this.player;
    for (const far of [2.1, 2.5, 1.7, -1.9, 2.9]) for (const slip of [0, 1.5, -1.5, 3, -3]) {
      const x = px - Math.sin(back) * far + Math.cos(back) * slip, z = pz - Math.cos(back) * far - Math.sin(back) * slip, angle = back + Math.PI / 2;
      let clear = true;
      for (let s = -5; s <= 5.4 && clear; s += 0.9) {
        const [sx, sz] = [x + Math.sin(angle) * s, z + Math.cos(angle) * s];
        clear = !this.blocked(sx, sz, 0.5) && !this.npcs.some((n) => Math.hypot(n.x - sx, n.z - sz) < 0.8);
      }
      if (!clear) continue;
      if (!this.gagDeck.length) this.gagDeck = GAGS.map((_, i) => i).sort(() => Math.random() - 0.5);
      const gag = GAGS.find((g) => g.id === id) ?? GAGS[this.gagDeck.pop()!];
      this.playGag(gag, { x, z, angle }, back);
      return true;
    }
    return false;
  }
  private playGag(gag: Gag, at: { x: number; z: number; angle: number }, back: number) {
    this.gag?.dispose();
    this.gag = new GagShow({
      group: this.actorsGroup, builder: this.builder, mobile: this.mobile,
      sign: (i, text, sx, sy, sz) => this.gagSign(i, text, sx, sy, sz),
      sound: (name, sx, sz) => { const heard = this.hearing(sx, sz, 12); if (heard > 0) audio.sfx(name, 0.55 * heard); },
      puff: (sx, sz) => { for (let i = 0; i < 8; i++) this.puffs.spawn(sx, 0.2, sz, rand(-1.4, 1.4), rand(0.4, 1.2), rand(-1.4, 1.4), 0.6, 0xe8dcc6, 0.12, 0.4, 0.55); },
    }, gag, at, back);
  }
  /** Descuidos de Nube Oscura: nacen solos, avisan y crecen si nadie va. */
  private incidents: Incidents | null = null;
  private updateIncidents(dt: number) {
    if (this.demo || this.shut || this.home !== this.place) return;
    const list = this.level.wing ? ROOM_INCIDENTS[this.level.wing] : INCIDENTS[this.scenarioId!] ?? [];
    if (!list) return;
    if (this.scenarioWaveActive || this.drill || this.duel || this.scenarioTimedOut) { if (this.incidents?.live) this.incidents.clear(); return; }
    this.incidents ??= new Incidents({
      sky: this.level.wing || this.scenarioId === "reserva" ? undefined : () => ({ weather: this.weather, part: this.climate.now.part, litter: this.climate.zone(this.scenarioId!).litter }),
      culprit: (kind, x, z) => {
        // Huye alejándose de quien juega, por donde haya paso.
        const away = Math.atan2(x - this.player.x, z - this.player.z), run = kind === "maldad" ? 11 : 8;
        const angle = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9].map((a) => away + a).find((a) => { for (let s = 0.8; s < run; s += 0.8) if (this.blocked(x + Math.sin(a) * s, z + Math.cos(a) * s, 0.35)) return false; return true; });
        if (angle === undefined) return;
        this.culprit?.dispose(); this.culprit = new Culprit(this.actorsGroup, this.mobile, kind, { x, z }, angle, (sx, sz) => this.puffs.spawn(sx, 0.12, sz, rand(-0.3, 0.3), 0.4, rand(-0.3, 0.3), 0.5, 0xd8c8a8, 0.1, 0.3, 0.5));
      },
      toll: (def, fixed) => { const trash = def.origin === "basura" || def.prop === "litter"; this.tollZone(fixed ? trash ? -0.55 : -0.08 : 0.08, fixed ? def.fire ? 1 : 6 : -6); },
      scene: (scene, at) => this.scenes.play(scene, at),
      group: this.levelGroup, builder: this.builder, player: this.player,
      spawns: () => this.level.spawns,
      free: (x, z) => (this.blocked(x, z, 0.5) ? this.nav?.nearestFree(x, z) ?? null : { x, z }),
      burning: (id) => this.fires.some((f) => f.id === id),
      ignite: (spawn) => { this.addFire(spawn, -0.3); this.emitHud(); },
      help: () => { for (const fire of this.fires) if (!this.scenarioHelpers.some((h) => h.fireId === fire.id && h.phase !== "return")) this.spawnScenarioHelper(fire); },
      murmur: (x, z, text) => {
        const near = this.npcs.filter((n) => n.role && n.state !== "panic").map((n) => ({ n, d: Math.hypot(n.x - x, n.z - z) })).sort((a, b) => a.d - b.d)[0];
        if (near && near.d < 26) { near.n.facing = Math.atan2(x - near.n.x, z - near.n.z); this.murmur(near.n, text, true, 3 + text.length * 0.04); }
      },
      smoke: (x, z, k) => this.puffs.spawn(x + rand(-0.12, 0.12), 0.6, z + rand(-0.12, 0.12), rand(-0.12, 0.12), 0.7 + k * 0.5, rand(-0.12, 0.12), 1.6, k > 0.6 ? 0x6f6862 : 0xd8d2ca, 0.12 + k * 0.1, 0.5 + k * 0.5, 0.5),
      reward: (text, note, x, z, points) => { this.scenarioPoints += points; this.score += points; this.emitPopup(text, x, 1.5, z, note, "score"); this.saveScenarioProgress(); },
      toast: (text, kind) => this.callbacks.onToast(text, kind),
      sound: (name, volume) => audio.sfx(name, volume),
    }, list);
    this.incidents.update(dt, !this.inDialogue && !this.lounge && !this.meal && !this.quests.busy && !this.care?.busy && !this.flight);
  }
  /** Cuanto más se cuida, más claro baja el arroyo. */
  private tintWater() {
    if (this.spillZone && this.spill.phase() !== "clear") {
      const stain = this.spill.phase() === "healing" ? this.spill.healing() * 0.45 : 0.35 + 0.65 * stainOf(this.spillBook), mud = new THREE.Color("#a8683a");
      for (const { mat, clear } of this.riverPaint) mat.color.copy(clear).lerp(mud, stain * 0.85);
      this.coast?.stain(stain);
      return;
    }
    this.coast?.stain(0);
    // Lo cuidado cuenta, y también lo que trajo el clima y la basura sin retirar.
    const k = (this.care?.clean ?? 1) * (this.scenarioId ? clamp(this.climate.zone(this.scenarioId).water / 80, 0.15, 1) : 1);
    for (const { mat, clear } of this.riverPaint) mat.color.set(this.coast ? "#6fae9c" : "#5d6f5c").lerp(clear, k);
  }

  /** Vecino que pasea contigo. */
  private buddy: GameNpc | null = null;
  private buddyWay: { path: Array<{ x: number; z: number }>; cursor: number; next: number } = { path: [], cursor: 0, next: 0 };
  private walkBuddy(npc: GameNpc, dt: number) {
    if (this.strollBuddy(npc, dt)) return;
    const dx = this.player.x - npc.x;
    const dz = this.player.z - npc.z;
    const far = Math.hypot(dx, dz);
    npc.errand = null;
    if (far < 1.7) { npc.vx = npc.vz = 0; npc.facing = this.angleLerp(npc.facing, Math.atan2(dx, dz), dt * 6); return; }
    const way = this.buddyWay;
    if ((way.next -= dt) <= 0) { way.next = 0.5; way.path = this.nav?.path(npc, this.player) ?? []; way.cursor = 0; }
    const to = way.path[way.cursor];
    if (!to) { npc.vx = npc.vz = 0; return; }
    const [tx, tz] = [to.x - npc.x, to.z - npc.z];
    const d = Math.hypot(tx, tz);
    const pace = far > 5 ? 4.8 : 3.4;
    if (d <= pace * dt) { npc.x = to.x; npc.z = to.z; way.cursor++; return; }
    npc.vx = tx / d * pace;
    npc.vz = tz / d * pace;
    npc.x += npc.vx * dt;
    npc.z += npc.vz * dt;
  }
  private companion = new Companion();
  /** Escapada de quien acompaña: algo le llamó la atención. */
  private outing: { x: number; z: number; look: { x: number; z: number }; kind: FurnitureDef["kind"] | null; path: Array<{ x: number; z: number }>; at: number; left: number; there: boolean } | null = null;
  private stillness = 0;
  private lastFires = 0;
  /** Comenta lo que ve y, si hay pausa, se aparta a curiosear. Devuelve true mientras anda en lo suyo. */
  private strollBuddy(npc: GameNpc, dt: number): boolean {
    const { player, companion } = this, moving = Math.hypot(player.vx, player.vz) > 0.5;
    this.stillness = moving ? 0 : this.stillness + dt;
    if (this.fires.length < this.lastFires && !this.fires.length) companion.relief();
    const relieved = this.lastFires > 0 && !this.fires.length;
    this.lastFires = this.fires.length;
    if (this.fires.length || this.inDialogue) { this.outing = null; return false; }
    const { outing } = this;
    const near = this.level.furniture.filter((f) => THINGS[f.kind]).map((f) => ({ f, d: Math.hypot(f.x - npc.x, f.z - npc.z) })).filter(({ d }) => d < 6.5);
    if (!outing) {
      const line = companion.chat(dt, relieved ? "after" : this.spilled ? "spill" : Math.hypot(player.vx, player.vz) > 4.6 ? "run" : "calm", this.scenarioId, near.sort((a, b) => a.d - b.d)[0]?.f.kind ?? null);
      if (line) this.murmur(npc, line, false, 2.2 + line.length * 0.05);
      if (this.stillness < 6 || !near.length) return false;
      const { f } = near[Math.floor(Math.random() * near.length)], reach = Math.max(f.w, f.d) / 2 + 0.75, a = Math.atan2(npc.x - f.x, npc.z - f.z);
      const spot = this.nav?.nearestFree(f.x + Math.sin(a) * reach, f.z + Math.cos(a) * reach);
      const path = spot && Math.hypot(spot.x - f.x, spot.z - f.z) < reach + 1.4 ? this.nav?.path(npc, spot) : null;
      this.stillness = -8;
      if (!spot || !path?.length) return false;
      if (Math.random() < 0.4) this.murmur(npc, companion.resting());
      this.outing = { ...spot, look: { x: f.x, z: f.z }, kind: f.kind, path, at: 0, left: 5 + Math.random() * 4, there: false };
      return true;
    }
    // Si quien juega se aleja, se acaba el paseo propio.
    if (Math.hypot(player.x - npc.x, player.z - npc.z) > 9) { this.outing = null; return false; }
    if (outing.there) {
      npc.vx = npc.vz = 0;
      npc.facing = this.angleLerp(npc.facing, Math.atan2(outing.look.x - npc.x, outing.look.z - npc.z), dt * 5);
      if ((outing.left -= dt) <= 0) this.outing = null;
      return true;
    }
    const to = outing.path[outing.at];
    if (!to) {
      outing.there = true;
      npc.habit?.play(companion.gesture());
      if (outing.kind) { const line = companion.about(outing.kind); this.murmur(npc, line, true, 2.2 + line.length * 0.05); }
      return true;
    }
    const dx = to.x - npc.x, dz = to.z - npc.z, d = Math.hypot(dx, dz), pace = 2;
    if (d <= pace * dt) { npc.x = to.x; npc.z = to.z; outing.at++; return true; }
    npc.vx = dx / d * pace; npc.vz = dz / d * pace;
    npc.x += npc.vx * dt; npc.z += npc.vz * dt;
    return true;
  }

  /** El derrame minero: su reloj, la gente que falta y los animales por ayudar. */
  readonly spill = new SpillClock();
  /** Este mapa se montó con el derrame en marcha. */
  private spilled = false;
  private patients: Patients | null = null;
  private spillTold = false;
  private get spillZone() { return this.scenarioId === "playa" || this.scenarioId === "represa"; }
  /** Playa cerrada: se mira y se ayuda, nada más. */
  private get shut() { return this.spilled && this.scenarioId === "playa"; }
  private updateSpill(dt: number) {
    if (this.demo) return;
    const calm = !this.scenarioWaveActive && !this.scenarioTimedOut && !this.fires.length && !this.inDialogue && !this.flight && !this.drill && !this.duel && !this.blaze;
    if (this.spill.tick(dt, calm)) {
      try { localStorage.removeItem(SPILL_CARE_KEY); } catch { /* Sin almacenamiento. */ }
      this.spillBook = new CareBook(SPILL_CARE_KEY);
      audio.sfx("thud", 0.8);
      this.callbacks.onToast(SPILL_NEWS, "fire");
    }
    if (!this.spillZone || !this.level.outside) return;
    const phase = this.spill.phase();
    if (phase === "spill" !== this.spilled) {
      if (!calm || this.care?.busy) return;
      const def = getScenario(this.scenarioId!)!, back = this.scenarioId!;
      if (this.spilled) this.callbacks.onToast(SPILL_OVER, "good");
      this.spilled = phase === "spill";
      this.veil.cover(def.name, () => { this.saveScenarioProgress(); this.callbacks.onTravel?.(back, this.visitInfo(def)); });
      return;
    }
    if (phase === "healing") {
      this.tintWater();
      if (!this.spillTold) { this.spillTold = true; this.npcs.filter((n) => n.lines && Math.hypot(n.x - this.player.x, n.z - this.player.z) < 14).slice(0, HEALED_LINES.length).forEach((n, i) => { n.habit?.play("hop"); this.murmur(n, HEALED_LINES[i], true); }); }
    }
    if (!this.spilled) return;
    if (!this.spillTold && !this.flight) { this.spillTold = true; this.callbacks.onToast(SPILL_ARRIVAL[this.scenarioId as "playa" | "represa"], "info"); }
    if (this.shut) {
      this.patients ??= new Patients({ group: this.levelGroup, builder: this.builder, mobile: this.mobile, player: this.player, book: this.spillBook, bubble: (x, y, z) => this.puffs.spawn(x + rand(-0.4, 0.4), y, z + rand(-0.4, 0.4), 0, rand(0.3, 0.7), 0, 1.4, 0xffffff, 0.06, 0.12, 0.7) });
      this.patients.update(this.simTime);
    }
  }

  /** El camión del Restaurante y sus tres cajas. */
  private delivery: Delivery | null = null;
  private updateDelivery(dt: number) {
    if (this.scenarioId !== "cocina" || this.level.wing || this.demo) return;
    this.delivery ??= new Delivery({
      group: this.levelGroup, builder: this.builder, player: this.player,
      ask: ({ what, clue }) => { this.resetInput(); this.openScenarioDialogue(null, what, clue, [{ id: "cargo:yes", label: "Que entre a la cocina" }, { id: "cargo:no", label: "De vuelta al camión" }]); this.scenarioDialogue!.role = "Caja por revisar"; },
      murmur: (x, z, text) => { const near = this.npcs.map((n) => ({ n, d: Math.hypot(n.x - x, n.z - z) })).sort((a, b) => a.d - b.d)[0]; if (near && near.d < 24) this.murmur(near.n, text, true, 3); },
      toast: (text, kind) => this.callbacks.onToast(text, kind),
      reward: (text, note, x, z, points) => { this.scenarioPoints += points; this.score += points; this.emitPopup(text, x, 1.5, z, note, "score"); this.saveScenarioProgress(); this.pay("gorro", 1); },
      sound: (name, volume) => audio.sfx(name, volume),
      smoke: (x, z) => this.puffs.spawn(x, 0.6, z, rand(-0.1, 0.1), 0.6, rand(-0.1, 0.1), 1.4, 0x8f8880, 0.1, 0.4, 0.45),
    });
    this.delivery.update(dt, !this.scenarioWaveActive && !this.scenarioTimedOut && !this.fires.length && !this.inDialogue && !this.flight && !this.duel);
  }

  // ------------------------------------------------------------ la brigada
  private readonly squad = new BrigadeBook();
  /** Apunta lo hecho en la misión de la zona. */
  private enlist(duty: Parameters<BrigadeBook["note"]>[1], id?: string) {
    if (this.tutorial || this.demo || this.duel) return;
    const over = this.squad.note(this.scenarioId, duty, id);
    if (over) { audio.sfx("clear", 0.5); this.callbacks.onToast(`Misión cumplida: ${over.title}. Vuelve con ${BRIGADE[this.scenarioId!].name}.`, "good"); }
  }
  /** Quien dirige el control de focos espera cerca de donde se empieza. */
  private spawnBrigade() {
    const zone = this.scenarioId;
    if (!zone || !BRIGADE[zone] || !this.nav) return;
    const site = this.siteDef, at = brigadeSpot(this.level, this.nav, [...this.npcs, ...(site?.plan.hazards ?? [])], site?.traffic?.routes.map((r) => r.points));
    if (!at) return;
    const { name, job, look, lines } = BRIGADE[zone];
    const npc = this.makeNpc({ id: "brigada", roomId: 0, ...at }, undefined, { role: "paseante", name, homeX: at.x, homeZ: at.z, homeRadius: 0.5 }, look);
    npc.job = job;
    npc.lines = [...lines];
    npc.facing = Math.PI * 0.25;
    this.npcs.push(npc);
    this.trek = new Expedition({
      zone, level: this.level, nav: this.nav, world: this.levelGroup, builder: this.builder, mobile: this.mobile, player: this.player, book: this.trekBook,
      busy: [...this.npcs, ...(site?.plan.hazards ?? [])], roads: site?.traffic?.routes.map((r) => r.points),
      spraying: () => this.spraying,
      puff: (x, y, z, color, count) => { for (let i = 0; i < count; i++) this.puffs.spawn(x + rand(-0.2, 0.2), y, z + rand(-0.2, 0.2), rand(-0.8, 0.8), rand(0.5, 1.5), rand(-0.8, 0.8), rand(0.4, 0.8), color, 0.13, 0.4, 0.6); },
      sfx: (name, volume) => audio.sfx(name, volume),
      toast: (text, tone) => this.callbacks.onToast(text, tone),
      end: (kind, medal, text) => this.endTrek(kind, medal, text),
    });
  }
  // ------------------------------------------------------- primeros pasos
  private lessonWait = 0;
  private lessonWalked = 0;
  private lessonWay = "";
  /** Se puede atender al curso: en un mapa abierto y sin emergencias. */
  private get lessonOpen() { return !!this.scenarioId && this.phase === "playing" && !this.demo && !this.duel && !this.drill && !this.scenarioWaveActive && !this.scenarioTimedOut && this.fires.length === 0 && !this.flight && !this.arcade && !this.trek?.kind && !this.intro && !this.lounge?.held; }
  private get lesson(): Step | null { return this.lessonOpen ? firstSteps.current((id) => this.lessonFits(id)) : null; }
  private lessonFits(id: StepId): boolean {
    const outside = this.place === this.home && !this.level.wing;
    if (id === "enter") return !outside || this.lessonDoors().length > 0;
    if (id === "use" || id === "leave") return !outside;
    if (id === "task") return outside && !!this.care && this.keyFolk().some((n) => n.role === "mission" || n.role === "active");
    if (id === "metro") return outside && !!gateFront(this.scenarioId!);
    if (id === "bus") return outside && !!this.lessonStop();
    return true;
  }
  private lessonStop() { return this.scenarioId ? wayGoals(this.scenarioId).find((g) => g.to === "bus") ?? null : null; }
  /** Puertas de locales; el Edificio X y las propiedades piden otras cosas. */
  private lessonDoors(): Array<{ x: number; z: number }> {
    const doors = this.passages().filter((d) => d.wing && d.wing !== "edificio" && !d.wing.startsWith("home:")), cabin = doors.length ? null : this.place === "camp" ? this.cabinDoor() : null;
    return cabin ? [cabin] : doors;
  }
  private lessonGoal(step: Step): { x: number; z: number } | null {
    const { player } = this, closest = <T extends { x: number; z: number }>(list: readonly T[]) => list.reduce<T | null>((best, o) => !best || Math.hypot(o.x - player.x, o.z - player.z) < Math.hypot(best.x - player.x, best.z - player.z) ? o : best, null);
    switch (step.id) {
      case "talk": return closest(this.npcs.filter((n) => n.state !== "panic" && !/Campista|^Bombero/.test(n.name)));
      case "enter": return closest(this.lessonDoors());
      case "leave": return this.place === "site" ? closest(this.passages()) : this.cabinDoor();
      case "task": return closest(this.keyFolk().filter((n) => n.role === "mission"));
      case "metro": return gateFront(this.scenarioId!);
      case "bus": return this.lessonStop();
      default: return null;
    }
  }
  private lessonHud(): HudState["lesson"] {
    const step = this.lesson;
    return step && { id: step.id, n: STEPS.indexOf(step) + 1, total: STEPS.length, title: step.title, text: step.how(keyNames()), lead: !!this.lessonGoal(step) };
  }
  /** Algo del curso se hizo, le tocara o no. */
  lessonDone(id: StepId) {
    if (!this.scenarioId || !firstSteps.finish(id)) return;
    const step = STEPS.find((s) => s.id === id)!;
    if (this.waypoint && this.waypoint.name === this.lessonWay) this.waypoint = null;
    this.lessonWait = 0;
    this.coins.add(STEP_COINS);
    audio.sfx("pickup", 0.8);
    this.callbacks.onToast(`${step.done} +${STEP_COINS} monedas.`, "good");
    if (firstSteps.complete) {
      this.coins.add(ALL_COINS);
      if (!wardrobe.owned.has("egresado")) { wardrobe.gain("egresado"); this.redress(); }
      this.burstConfetti(this.player.x, 1.2, this.player.z, 50);
      this.callbacks.onToast(`¡Primeros pasos completos! +${ALL_COINS} monedas y un traje. Lo demás se aprende curioseando.`, "good");
    }
    this.emitHud();
  }
  /** Lleva andando hasta lo que pide el paso, y lo hace al llegar. */
  leadLesson() {
    const step = this.lesson, goal = step && this.lessonGoal(step);
    if (!goal || !step) return;
    this.tapWho = step.id === "talk" || step.id === "task" ? this.npcs.find((n) => Math.hypot(n.x - goal.x, n.z - goal.z) < 0.05) ?? null : null;
    this.tapNear(goal, step.id === "metro" || step.id === "bus" ? 0 : 0.95);
  }
  private updateLesson(dt: number) {
    if (!firstSteps.on) return;
    if (this.lessonOpen && !this.inDialogue) this.lessonWalked += Math.hypot(this.player.vx, this.player.vz) * dt;
    if ((this.lessonWait -= dt) > 0) return;
    this.lessonWait = 0.5;
    const step = this.lesson;
    if (!step) return;
    const outside = this.place === this.home && !this.level.wing;
    if (step.id === "walk" && this.lessonWalked > 5) return this.lessonDone("walk");
    if (step.id === "enter" && !outside) return this.lessonDone("enter");
    if (step.id === "leave" && outside) return this.lessonDone("leave");
    if (step.id === "task" && this.care?.task) return this.lessonDone("task");
    // La flecha del paso cede ante la que haya puesto quien juega.
    const goal = this.lessonGoal(step), mine = !this.waypoint || this.waypoint.name === this.lessonWay;
    if (goal && mine && Math.hypot(goal.x - this.player.x, goal.z - this.player.z) > 3.2 && (!this.waypoint || Math.hypot(goal.x - this.waypoint.x, goal.z - this.waypoint.z) > 1.5)) {
      this.lessonWay = step.title;
      this.setWaypoint({ name: step.title, x: goal.x, z: goal.z });
    }
  }
  // ------------------------------------------------------------ guía sutil
  private nudge: Nudge | null = null;
  /** Pistas a quien se atasca. */
  private readonly coach = new Coach((text) => this.callbacks.onToast(text, "info"), keyNames);
  private updateCoach(dt: number) {
    const { player, targetFire } = this;
    this.coach.on = bindings.guide;
    const alight = !this.scenarioId && !this.tutorial && !this.visit ? this.roomsAlight() : { burning: 0, rooms: 0 };
    this.coach.update(dt, {
      free: this.phase === "playing" && !this.demo && !this.duel && !this.drill && !this.inDialogue && !this.camp?.active && !this.snap && !this.quests.armed && !this.arcade && !this.flight && !this.meal && (!this.lounge || !!this.ride),
      moving: Math.hypot(player.vx, player.vz) > 0.4,
      wants: this.sprayHeld || this.sprayButton || this.pad.x || this.pad.rt,
      fire: targetFire ? { type: targetFire.fireType, distance: Math.hypot(player.x - targetFire.spawn.x, player.z - targetFire.spawn.z) } : null,
      held: this.extinguisherType, busy: !!this.soakAt,
      fires: this.fires.length, ...alight, limit: MAX_FIRES,
      scared: this.npcs.some((n) => n.state === "panic" && Math.hypot(n.x - player.x, n.z - player.z) < 3),
      wave: this.scenarioWaveActive && !!this.scenarioId, tutorial: this.tutorial, ride: !!this.ride,
    });
  }
  private createNudge(): Nudge {
    return new Nudge({
      player: this.player, world: this.levelGroup,
      invites: () => this.invites(),
      free: () => !this.scenarioWaveActive && !this.scenarioTimedOut && this.fires.length === 0 && !this.inDialogue && !this.duel && !this.arcade && !this.flight && !this.camp?.firstPerson && !this.snap && !this.lounge && !this.meal && !this.leap && !this.shut
        && !this.trek?.kind && !this.bathing?.tracker && !this.quests.tracker && !this.larder.busy && !this.care?.busy && !this.care?.task && !this.camp?.active,
      say: (text) => {
        // Lo dice quien esté cerca, mirando a quien juega; si no hay nadie, se piensa en voz alta.
        const { player } = this, near = this.npcs.filter((n) => n.name && Math.hypot(n.x - player.x, n.z - player.z) < 6).sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0];
        if (near) near.facing = Math.atan2(player.x - near.x, player.z - near.z);
        const name = near?.name ?? heroInfo(this.heroId).name;
        if (this.camp) this.camp.comment(name, text); else this.callbacks.onToast(text, "info");
      },
      glow: (x, z, size, alpha) => this.fx.glow(x, 0.09, z, size, alpha, true),
    });
  }
  /** Todo lo que ahora mismo se puede hacer aquí, con su tema. */
  private invites(): Invite[] {
    const { level } = this, out: Invite[] = [], low = (text: string) => text[0].toLowerCase() + text.slice(1);
    for (const c of this.care?.open ?? []) out.push({ id: c.id, theme: "ambiente", what: low(c.label), x: c.x, z: c.z });
    for (const h of this.site?.hazards ?? []) out.push({ id: `risk-${h.id}`, theme: "prevencion", what: low(h.label), x: h.x, z: h.z, signed: true });
    for (const s of level.flora ?? []) if (!this.floraBook.seen.has(s.id)) out.push({ id: `flora-${s.id}`, theme: "ambiente", what: `conocer una planta nativa: ${floraKind(s.id).name.toLowerCase()}`, x: s.x, z: s.z });
    for (const f of level.furniture) { const play = playOf(f); if (play) out.push({ id: `play-${play.game}-${f.id}`, theme: "juego", what: low(play.label), x: f.x, z: f.z }); }
    for (const n of this.npcs) if (n.id === "brigada") out.push({ id: `talk-${n.id}`, theme: "gente", what: `hablar con ${n.name}`, x: n.x, z: n.z });
    return out;
  }
  // ------------------------------------------------------------ expediciones
  private readonly trekBook = new ExpeditionBook();
  private trek: Expedition | null = null;
  private endTrek(kind: TrekKind, medal: 0 | 1 | 2 | 3, text: string) {
    const coins = medal * 4;
    if (!medal) { this.callbacks.onToast(`${text} Otra vez será: ${BRIGADE[this.scenarioId!].name} te la repite.`, "info"); return; }
    this.coins.add(coins); this.scenarioPoints += medal * 10; this.saveScenarioProgress();
    audio.sfx("clear", 0.6); this.cheer = Math.max(this.cheer, 1.2); this.burstConfetti(this.player.x, 1, this.player.z, 16 + medal * 10);
    this.enlist("play", `trek-${kind}`);
    this.callbacks.onToast(`${MEDALS[medal]} · ${text} +${coinsText(coins)}`, "good");
    for (const [key, id] of Object.entries(TREK_SUITS) as Array<[keyof typeof TREK_SUITS, string]>) {
      const suit = findSuit(id);
      if (suit && this.trekBook[key] >= TREK_ZONES && !wardrobe.owned.has(id)) { wardrobe.gain(id); this.redress(); this.callbacks.onToast(`Traje nuevo: «${suit.label}», ya puesto.`, "good"); }
    }
  }
  private openTreks(npc: GameNpc, text?: string) {
    const zone = this.scenarioId!, { trek } = this;
    if (!trek) return;
    this.openScenarioDialogue(npc, npc.name, text ?? "¿Salimos? Todo cerca, todo a pie y nadie se queda atrás.", [
      ...(trek.kind ? [{ id: "brigada:trek:stop", label: "Dejar la salida de ahora" }] : trek.kinds.map((kind) => ({ id: `brigada:trek:${kind}`, label: trekLabel(zone, kind, trek.full) }))),
      ...(zone === "forest" ? [] : [{ id: "brigada:trek:museo", label: `Mis hallazgos: ${this.trekBook.found(zone).length} de 4` }]), { id: "close", label: "Ahora no" },
    ]);
  }
  private chooseTrek(kind: string, npc: GameNpc) {
    const zone = this.scenarioId!, { trek } = this;
    if (!trek) return;
    if (kind === "stop") { trek.stop(); this.openTreks(npc, "Volvemos cuando quieras. ¿Otra cosa?"); return; }
    if (kind === "museo") {
      const list = this.trekBook.found(zone).map((i) => TREKS[zone].relics[i].name);
      this.openTreks(npc, `${list.length ? `Piezas de esta zona: ${list.join(", ")}.` : "Aún nada. La tierra es paciente."} Colecciones completas: ${this.trekBook.museums}. Jardines llenos: ${this.trekBook.gardens}. Con ${TREK_ZONES} de cada uno hay traje.`); return;
    }
    if (this.scenarioWaveActive || this.fires.length) { this.openTreks(npc, "Ahora no: primero hay que terminar con los focos."); return; }
    if (trek.start(kind as TrekKind)) this.closeScenarioDialogue(); else this.openTreks(npc, `Hoy no encuentro buen sitio para eso. ${trekHow(kind as TrekKind)} Elige otra.`);
  }
  private openBrigade(npc: GameNpc, text?: string) {
    const zone = this.scenarioId!, { squad: brigade } = this, now = brigade.mission(zone), card = BRIGADE[zone];
    const first = !brigade.finished(zone) && !brigade.active(zone);
    this.openScenarioDialogue(npc, npc.name, text ?? (first ? this.nextLine(`brigada-${zone}`, [card.hello]) : this.nextLine(npc.name, [...card.lines])), [
      ...(now ? [brigade.ready(zone) ? { id: "brigada:claim", label: `Entregar: ${now.title}` } : brigade.active(zone) ? { id: "brigada:how", label: `${now.title}: ${brigade.got(zone)} de ${now.goal}` } : { id: "brigada:ask", label: `Misión ${brigade.finished(zone) + 1} de 3` }] : []),
      ...(this.trek ? [{ id: "brigada:trek", label: "Salir de expedición" }] : []),
      { id: "brigada:gear", label: "Mejorar mi equipo" },
      ...(card.missions.some((o) => o.suit && wardrobe.owned.has(o.suit)) ? [{ id: "brigada:suits", label: "Mis trajes de esta zona" }] : []),
      { id: "brigada:more", label: "Cuéntame más" }, { id: "close", label: "¡A trabajar!" },
    ]);
  }
  private chooseBrigade(id: string, npc: GameNpc) {
    const zone = this.scenarioId, { squad: brigade } = this;
    if (!zone) return;
    const [action, arg] = id.split(":"), now = brigade.mission(zone);
    if (action === "trek") { if (arg) this.chooseTrek(arg, npc); else this.openTreks(npc); return; }
    const gear = (text: string) => this.openScenarioDialogue(npc, npc.name, text, [
      ...(Object.keys(GEAR) as GearId[]).map((g) => { const price = brigade.price(g); return { id: `brigada:up:${g}`, label: `${GEAR[g].label}, nivel ${brigade.level(g)}${price === null ? " (máximo)" : ` · ${coinsText(price)}`}` }; }), { id: "brigada:menu", label: "Volver" },
    ]);
    if (action === "ask" && now) {
      const suit = findSuit(now.suit ?? null);
      this.openScenarioDialogue(npc, npc.name, `${now.ask} Premio: ${coinsText(now.coins)}${suit ? ` y el traje «${suit.label}»` : ""}${now.prize ? ", más un recuerdo para tu casa" : ""}.`, [{ id: "brigada:accept", label: "¡Acepto!" }, { id: "brigada:menu", label: "Todavía no" }]);
    } else if (action === "accept" && now) { brigade.accept(zone); this.closeScenarioDialogue(); audio.sfx("pickup"); this.callbacks.onToast(brigade.tracker(zone)!, "info"); }
    else if (action === "how" && now) this.openBrigade(npc, `${now.ask} Vas ${brigade.got(zone)} de ${now.goal}.`);
    else if (action === "claim") {
      const paid = brigade.claim(zone);
      if (!paid) { this.openBrigade(npc); return; }
      this.coins.add(paid.coins);
      const suit = findSuit(paid.suit ?? null), prize = findDecor(paid.prize ?? "");
      if (suit && !wardrobe.owned.has(suit.id)) { wardrobe.gain(suit.id); this.redress(); }
      if (prize) home.gain(prize.id);
      npc.habit?.play("dance"); audio.sfx("clear"); this.cheer = Math.max(this.cheer, 1.4);
      this.burstConfetti(this.player.x, 1, this.player.z, paid.prize ? 60 : 30);
      this.callbacks.onToast([`+${coinsText(paid.coins)}`, suit && `Traje nuevo: ${suit.label}`, prize && `${prize.label}, en tu caja de mudanza`].filter(Boolean).join(" · "), "good");
      this.openBrigade(npc, paid.done);
    } else if (action === "gear") gear(`Sirve en todas las zonas. Llevas ${coinsText(this.coins.left)}.`);
    else if (action === "up" && arg && arg in GEAR) {
      const g = arg as GearId, price = brigade.price(g);
      if (price === null) gear(`${GEAR[g].label}: ya no da más. Tú sí.`);
      else if (!this.coins.spend(price)) gear(`Te faltan ${coinsText(price - this.coins.left)}. ${COIN_HOW}`);
      else { brigade.upgrade(g); audio.sfx("clear", 0.5); this.burstConfetti(this.player.x, 1, this.player.z, 24); gear(GEAR[g].note); }
    } else if (action === "suits" || action === "wear") {
      if (action === "wear" && arg && wardrobe.owned.has(arg)) { wardrobe.wear(arg); this.redress(); this.cheer = Math.max(this.cheer, 1); }
      const mine = BRIGADE[zone].missions.flatMap((o) => findSuit(o.suit ?? null) ?? []).filter((s) => wardrobe.owned.has(s.id));
      this.openScenarioDialogue(npc, npc.name, action === "wear" ? findSuit(arg)?.note ?? "" : "Te los ganaste. Dedal, en el Centro, también te los guarda.", [...mine.map((s) => ({ id: `brigada:wear:${s.id}`, label: `${s.label} · ${wardrobe.suit === s.id ? "quitar" : "poner"}` })), { id: "brigada:menu", label: "Volver" }]);
    } else this.openBrigade(npc);
    this.emitHud();
  }
  // ------------------------------------------------------ la Casa de Juegos
  /** Todos los minijuegos en un solo menú: primero el estante, después la página. */
  /** La cartelera: qué película se vive hoy. */
  private showBill() {
    const { best } = this.quests.save, won = (id: string) => { const n = best[id] === undefined ? 0 : medal(id, best[id]!); return n ? ` · ${MEDALS[n]}` : ""; };
    this.openScenarioDialogue(null, "Cartelera", "Hoy la película la haces tú. Con medalla de plata, te llevas el traje.", [
      ...[...Object.keys(MOVIES) as Array<keyof typeof MOVIES>, "jumper" as const].map((id) => ({ id: `brew:${id}`, label: `${flatName(id)}${won(id)}` })), { id: "close", label: "Solo vine por las cabritas" },
    ]);
    this.scenarioDialogue!.role = "Cine Halo";
  }
  private browseGames(path: string, npc: GameNpc) {
    const [shelf, arg] = path.split(":"), { best } = this.quests.save;
    const won = (id: string) => best[id] === undefined ? 0 : medal(id, best[id]!);
    const all = SHELVES.flatMap((s) => s.games), stars = all.filter((id) => won(id) > 0).length;
    if (shelf === "play" && arg) { this.closeScenarioDialogue(); this.playArcade(arg as ArcadeId, arg === "photo" ? Math.floor(Math.random() * BIRD_KINDS.length) : undefined, true); return; }
    if (shelf === "pasaporte") {
      const next = PASSPORT[this.squad.passport];
      if (next && stars >= next.need) {
        this.squad.passport += 1; this.squad.store(); this.coins.add(next.coins);
        const suit = findSuit(next.suit ?? null);
        if (suit) { wardrobe.gain(suit.id); this.redress(); }
        audio.sfx("clear"); this.burstConfetti(this.player.x, 1, this.player.z, 50);
        this.openScenarioDialogue(npc, npc.name, `¡Sello! ${next.need} juegos con medalla: ${coinsText(next.coins)}${suit ? ` y el traje «${suit.label}», ya puesto` : ""}.`, [{ id: "juegos:pasaporte", label: "¿Y el siguiente?" }, { id: "close", label: "¡Gracias!" }]);
      } else this.openScenarioDialogue(npc, npc.name, `Tienes medalla en ${stars} de ${all.length} juegos. ${next ? `Con ${next.need} hay premio.` : "Ya no me quedan sellos. Ni palabras."}`, [{ id: "juegos:", label: "Todos los juegos" }, { id: "close", label: "¡A jugar!" }]);
      this.emitHud();
      return;
    }
    const at = SHELVES.find((s) => s.id === shelf), page = Number(arg) || 0;
    if (!at) { this.openScenarioDialogue(npc, npc.name, `${all.length} juegos, una sola puerta. ¿Qué te apetece?`, [...SHELVES.map((s) => ({ id: `juegos:${s.id}`, label: `${s.label} (${s.games.filter((g) => won(g) > 0).length}/${s.games.length})` })), { id: "close", label: "Solo miraba" }]); return; }
    const pages = Math.ceil(at.games.length / SHELF_PAGE), list = at.games.slice(page * SHELF_PAGE, (page + 1) * SHELF_PAGE);
    this.openScenarioDialogue(npc, npc.name, `${at.label}${pages > 1 ? `, ${page + 1} de ${pages}` : ""}. Lo que ganes aquí vale igual que en su sitio.`, [
      ...list.map((g) => ({ id: `juegos:play:${g}`, label: `${ARCADE_NAMES[g]}${won(g) ? ` · ${MEDALS[won(g)]}` : ""}` })), ...(pages > 1 ? [{ id: `juegos:${at.id}:${(page + 1) % pages}`, label: "Más juegos" }] : []), { id: "juegos:", label: "Otro estante" }, { id: "close", label: "Nada" },
    ]);
  }

  /** Encargos que van de una zona a otra. */
  private errands = new ErrandBook();
  private errandOptions(name: string): ScenarioDialogueOption[] {
    const due = this.errands.delivery(name), offer = this.errands.offer(name);
    return [...due ? [{ id: "errand:give", label: `Entregar ${due.item}` }] : [], ...offer ? [{ id: "errand:ask", label: `¿Algo que llevar a ${offer.to.place}?` }] : []];
  }
  private chooseErrand(id: string, npc: GameNpc): boolean {
    if (id.startsWith("wind:")) { this.windExam(id, npc); return true; }
    if (!id.startsWith("errand:")) return false;
    const due = this.errands.delivery(npc.name), offer = this.errands.offer(npc.name);
    if (id === "errand:give" && due) {
      const last = this.errands.deliver();
      this.openScenarioDialogue(npc, npc.name, due.thanks);
      npc.habit?.play("dance");
      audio.sfx("clear");
      this.pay(due.token, due.pay);
      if (last) { this.coins.add(40); this.burstConfetti(this.player.x, 1, this.player.z, 60); this.callbacks.onToast("Diez encargos y diez zonas que ahora se conocen. +40 monedas.", "good"); }
    } else if (id === "errand:ask" && offer) this.openScenarioDialogue(npc, npc.name, offer.ask, [{ id: "errand:take", label: `Llevar ${offer.item}` }, { id: "close", label: "Ahora no puedo" }]);
    else if (id === "errand:take" && offer) { this.errands.take(offer); this.closeScenarioDialogue(); audio.sfx("pickup"); this.callbacks.onToast(this.errands.tracker!, "info"); }
    else this.closeScenarioDialogue();
    return true;
  }

  /** La ruta del viento: seis paradas y un examen con Aspa. */
  private wind = new WindBook();
  private windStops() {
    if (this.scenarioId !== "represa" || this.scenarioWaveActive || this.fires.length) return [];
    return WIND_STOPS.filter((s) => Math.hypot(s.x - this.player.x, s.z - this.player.z) < 1.9).map((s) => ({ id: `wind-${s.id}`, label: this.wind.seen.has(s.id) ? `Releer: ${s.title}` : `Ruta del viento: ${s.title}`, name: "Aprender", x: s.x, z: s.z, run: () => {
      const fresh = this.wind.add(s.id), { left } = this.wind;
      this.resetInput(); this.actionCooldown = 0.4;
      this.openScenarioDialogue(null, s.title, s.text, null);
      this.scenarioDialogue!.role = "Ruta del viento";
      if (!fresh) return;
      audio.sfx("pickup");
      this.pay("gota", 1);
      this.callbacks.onToast(left ? `Ruta del viento: ${WIND_STOPS.length - left} de ${WIND_STOPS.length}.` : "¡Ruta completa! Aspa te espera junto a los molinos con cuatro preguntas.", "good");
    } }));
  }
  private windOptions(name: string): ScenarioDialogueOption[] {
    if (name !== "Aspa" || this.scenarioId !== "represa") return [];
    return [{ id: this.wind.left ? "wind:route" : "wind:0", label: this.wind.left ? "¿Qué es la ruta del viento?" : this.wind.passed ? "Repetir el examen del viento" : "Dar el examen del viento" }];
  }
  private windExam(id: string, npc: GameNpc) {
    const say = (text: string, options: ScenarioDialogueOption[] | null = null) => this.openScenarioDialogue(npc, npc.name, text, options);
    if (id === "wind:route") { say(`Seis paradas al pie de los molinos, y te quedan ${this.wind.left}. Se leen, se piensan y después te tomo examen. El parque está abierto siempre: el viento no cierra los lunes.`); return; }
    const [, step, answer] = id.split(":"), at = Number(step), last = WIND_QUIZ[at - 1];
    if (answer === "no" && last) { say(`Mmm, no. ${last.why} Piénsala y vuelve a intentarlo.`, [{ id: `wind:${at - 1}`, label: "Otra vez" }, { id: "close", label: "Después sigo" }]); return; }
    const next = WIND_QUIZ[at], praise = last ? `¡Eso! ${last.why} ` : "";
    if (!next) {
      const first = this.wind.add("examen");
      say(`${praise}Cuatro de cuatro. Ya sabes más que el folleto de la central. ${first ? "Toma, te lo ganaste." : "Otra vez."} Y apaga la luz del baño.`);
      if (first) { this.pay("gota", 10); this.burstConfetti(npc.x, 1.4, npc.z, 40); audio.sfx("clear"); }
      return;
    }
    const turn = at % 3, all = [{ id: `wind:${at + 1}`, label: next.good }, { id: `wind:${at + 1}:no:1`, label: next.bad[0] }, { id: `wind:${at + 1}:no:2`, label: next.bad[1] }];
    say(praise + next.ask, [...all.slice(turn), ...all.slice(0, turn)]);
  }
  private careOptions(name: string): ScenarioDialogueOption[] {
    const { care, careBook: book } = this;
    if (!care) return [];
    const { finale } = this.siteDef!.out!;
    const list = care.setsOf(name).filter((set) => !book.thanked.has(set.id)).map((set) => ({ id: `care:${set.id}`, label: book.full(set) ? `¡Hecho! ${set.title}` : book.count(set) ? `${set.title} (${book.count(set)} de ${set.spots.length})` : set.title }));
    if (!this.spilled && name === finale.who && care.sets.every((set) => book.thanked.has(set.id))) list.unshift({ id: "care-finale", label: "Todo está cuidado" });
    if (this.npcs.find((n) => n.name === name)?.roams) list.push(this.buddy?.name === name ? { id: "buddy-bye", label: "Seguir por mi cuenta" } : { id: "buddy-go", label: "¿Damos un paseo?" });
    return list;
  }
  /** La escena final: un paseo por lo cuidado y todo el mundo a la plaza. */
  private startEnding() {
    const out = this.siteDef?.out;
    if (!out || this.level.wing || this.cast) return;
    const was = new Map(this.npcs.map((n) => [n, { x: n.x, z: n.z, facing: n.facing, y: n.y }] as const));
    this.cast = { marks: new Map(), was, hero: { x: this.player.x, z: this.player.z, facing: this.player.facing }, night: this.night, prize: out.finale.hero as HeroId };
    this.player.vx = this.player.vz = 0;
    for (const npc of this.npcs) { npc.vx = npc.vz = 0; npc.habit?.stop(); }
    this.flight = new Ending(chaptersOf(out, this.level.furniture));
    this.stageChapter();
  }
  /** Coloca al reparto del capítulo y devuelve a los del anterior. */
  private stageChapter() {
    const { cast, flight } = this;
    if (!cast || !(flight instanceof Ending)) return;
    const { chapter } = flight;
    this.endBloopers();
    for (const npc of cast.marks.keys()) Object.assign(npc, cast.was.get(npc));
    cast.marks.clear();
    const lead = this.npcs.find((n) => n.name === chapter.who);
    const group = chapter.crowd ? [lead, ...this.npcs.filter((n) => n !== lead)] : [lead];
    const [hero, ...marks] = castMarks(chapter, group.length + 1, (x, z) => this.nav?.nearestFree(x, z) ?? null);
    if (hero) Object.assign(this.player, hero);
    group.forEach((npc, i) => { const mark = marks[i]; if (npc && mark) { cast.marks.set(npc, mark); Object.assign(npc, mark, { y: 0 }); } });
    this.runFade(true);
    if (chapter.crowd) { this.dimEnding(true); audio.sfx("rescue"); } else audio.sfx("clear", 0.5);
    this.emitHud();
  }
  private dimEnding(night: boolean) {
    if (this.night === night) return;
    this.night = night;
    this.applyLight();
    // El cielo de fondo se rehace con la luz nueva.
    this.setHorizon(false);
  }
  /** Todo el mundo de pie y sin signos: la toma falsa se acabó. */
  private endBloopers() {
    this.gag?.dispose(); this.gag = null;
    this.gagSign(0, null, 0, 0, 0); this.gagSign(1, null, 0, 0, 0);
    this.rig.root.rotation.x = 0;
    for (const npc of this.cast?.marks.keys() ?? []) npc.rig.root.rotation.x = 0;
  }
  /** Lo que sale mal mientras se celebra: a quien juega (0) o a quien lo pidió (1). */
  private bloop(who: 0 | 1) {
    const { flight } = this;
    if (!(flight instanceof Ending) || !this.cast || flight.chapter.crowd) return null;
    return blooperAt(flight.step)[who ? "giver" : "hero"](flight.time);
  }
  private poseBlooper(who: 0 | 1, rig: { root: THREE.Object3D; body: THREE.Object3D }, facing: number) {
    const act = this.bloop(who), { root } = rig;
    if (!act) return;
    root.rotation.order = "YXZ";
    root.rotation.x = -act.flat * 1.45;
    // Valores absolutos: el giro y la altura de siempre van con retraso y los arrastrarían.
    root.rotation.y = facing + act.spin;
    root.position.y = this.floorAt(root.position.x, root.position.z) + act.hop + act.flat * 0.16;
    rig.body.rotation.x += act.lean;
    this.gagSign(who, act.sign, root.position.x, root.position.y + 1.55 - act.flat * 0.9, root.position.z);
  }
  /** Un toque pasa al capítulo siguiente. */
  nextScene() {
    if (!(this.flight instanceof Ending) || this.flight.time < 0.5) return;
    this.flight.next();
    if (this.flight.done) this.skipFlight(); else this.stageChapter();
  }
  private updateEnding(ending: Ending, dt: number) {
    const { step, time } = ending;
    ending.update(dt);
    if (ending.done) { this.skipFlight(); return; }
    if (ending.step !== step) { this.stageChapter(); return; }
    const { chapter } = ending;
    // Primero se mira; luego se celebra.
    const at = (s: number) => time < s && ending.time >= s;
    // En plena foto de grupo, alguien cruza por delante con lo suyo.
    if (chapter.crowd && at(0.6)) {
      const { x, z } = chapter.at, lane = [2.3, 1.9, 2.8].map((d) => z + d).find((lz) => [-4, -2, 0, 2, 4].every((s) => !this.blocked(x + s, lz, 0.4)));
      const brief = GAGS.filter((g) => g.span <= 10);
      if (lane !== undefined) this.playGag(brief[Math.floor(Math.random() * brief.length)], { x, z: lane, angle: Math.PI / 2 }, 0);
    }
    if (this.gag && !this.gag.update(dt, this.simTime)) { this.gag.dispose(); this.gag = null; }
    if (ending.time > 1.3 && !this.bloop(0)?.still) this.cheer = Math.max(this.cheer, 0.2);
    if (at(1.3)) this.burstConfetti(chapter.at.x, 0.6, chapter.at.z, chapter.crowd ? 40 : 14);
    if (chapter.crowd) for (const [s, side] of [[3, -3], [4.6, 3], [6.4, 0]] as const) if (at(s)) this.burstConfetti(chapter.at.x + side, 1.6, chapter.at.z - 1.5, 34);
  }
  /** Todo vuelve a su sitio, y se entrega el premio también si se saltó. */
  private closeEnding() {
    const { cast } = this;
    if (!cast) return;
    this.endBloopers();
    this.cast = null;
    for (const [npc, was] of cast.was) { Object.assign(npc, was); npc.vx = npc.vz = 0; }
    Object.assign(this.player, cast.hero);
    this.player.vx = this.player.vz = 0;
    this.dimEnding(cast.night);
    this.actionCooldown = 0.6;
    this.callbacks.onUnlock(cast.prize);
  }
  private chooseCareDialogue(id: string, npc: GameNpc): boolean {
    const { care, careBook: book } = this;
    const out = this.siteDef?.out;
    if (!care || !out) return false;
    const say = (text: string, options: ScenarioDialogueOption[] | null = null) => this.openScenarioDialogue(npc, npc.name, text, options);
    const set = id.startsWith("care:") ? care.sets.find((s) => s.id === id.slice(5)) : undefined;
    if (set && book.full(set)) {
      book.thank(set.id);
      if (care.task === set) care.task = null;
      this.pay(set.token, set.pay);
      this.cheer = 1;
      this.burstConfetti(npc.x, 1.3, npc.z, 28);
      npc.habit?.play("dance");
      const left = care.sets.filter((s) => !book.thanked.has(s.id));
      say(`${set.done} ${left.length ? `Quedan ${left.length === 1 ? "un cuidado" : `${left.length} cuidados`} por aquí: pregunta a ${left[0].giver}.` : this.spilled ? this.shut ? "En la Represa siguen limpiando el río: ahí también faltan patas." : "" : `Ya está todo cuidado. ${out.finale.who} quiere hablar contigo.`}`);
      if (set.suit) this.callbacks.onUnlock(set.suit as HeroId);
    } else if (set) { care.task = set; say(set.ask, [{ id: "close", label: "¡Voy!" }]); }
    else if (id === "care-finale") {
      say(out.finale.text, [{ id: "care-scene", label: "Ver lo que cuidamos" }]);
    } else if (id === "care-scene") {
      this.closeScenarioDialogue();
      this.startEnding();
    } else if (id === "buddy-go") {
      this.buddy = npc;
      this.buddyWay.next = 0;
      const secret = out.secrets.find((s) => s.who === npc.name);
      say(secret ? book.secrets.has(secret.id) ? `¡Vamos! ¿Repetimos en ${secret.hint}?` : `¡Vamos! Oye, si pasamos por ${secret.hint}, te enseño una cosa que no sabe nadie.` : "¡Vamos! Tú marcas el paso.");
    } else if (id === "buddy-bye") { this.buddy = null; say("Buen paseo. Vuelvo a lo mío, que se me acumula."); }
    else return false;
    return true;
  }
  /** Minijuegos que solo se abren llegando con la compañía adecuada. */
  private secretOptions(): Array<{ id: string; label: string; x: number; z: number; owner?: FurnitureDef; run: () => void }> {
    const { buddy } = this;
    if (!buddy) return [];
    return (this.siteDef?.out?.secrets ?? []).filter((s) => s.who === buddy.name && Math.hypot(s.x - this.player.x, s.z - this.player.z) < 2.6 && Math.hypot(buddy.x - this.player.x, buddy.z - this.player.z) < 6)
      .map((s) => ({ id: `secret-${s.id}`, label: s.label, x: s.x, z: s.z, owner: thingAt(this.level.furniture, s), run: () => {
        if (this.careBook.secret(s.id)) { this.callbacks.onToast(s.found, "good"); audio.sfx("clear"); }
        this.playArcade(s.game, undefined, true);
      } }));
  }
  /** Tipos de fuego que puede haber en este mapa. */
  private fireKinds() { return [...new Set(this.level.spawns.map((s) => s.fireType))].sort(); }
  private openMastery(npc: GameNpc, text = "") {
    const { mastery } = this;
    this.openScenarioDialogue(npc, npc.name, `${text || "Cada foco que apagas te enseña. Si tienes prisa, te entreno yo."} Tienes ${this.scenarioPoints} puntos.`, [
      ...this.fireKinds().map((type) => { const price = mastery.price(type); return { id: `train:${type}`, label: `${type}, ${FIRE_KINDS[type]}: nivel ${mastery.level(type)}${price === null ? " (máximo)" : ` · subir por ${price}`}` }; }),
      { id: "bombero-menu", label: "Volver" },
    ]);
  }
  private trainMastery(npc: GameNpc, type: FireType) {
    const price = this.mastery.price(type);
    if (price === null) { this.openMastery(npc, `De ${FIRE_KINDS[type]} ya sabes más que yo.`); return; }
    if (this.scenarioPoints < price) { this.openMastery(npc, `Para entrenar ${FIRE_KINDS[type]} hacen falta ${price} puntos.`); return; }
    this.scenarioPoints -= price;
    this.saveScenarioProgress();
    const level = this.mastery.train(type) ?? 0;
    this.openMastery(npc, `¡Bien! Ahora apagas ${FIRE_KINDS[type]} un ${Math.round(level * GAIN * 100)} % más rápido.`);
  }

  /** Descanso en marcha: se corta al moverse o si hay trabajo. */
  // ------------------------------------------------ comer y ser atendido
  /** Lo que se está comiendo: se ve en las patas y pierde un trozo por bocado. */
  /** Quien está en su asiento: ni pasea ni se da la vuelta. */
  private seatNpc({ name, job, look, lines, x, z, y, facing }: Sitter) {
    const npc = this.makeNpc({ id: `seat-${name}`, roomId: 0, x, z }, undefined, { role: "paseante", name, homeX: x, homeZ: z, homeRadius: 0 }, look);
    Object.assign(npc, { job, lines, y, facing, seat: facing });
    this.npcs.push(npc);
  }
  /** El servicio del restaurante: cocina, pase, sala y mesas. */
  private service: KitchenService | null = null;
  private openKitchen() {
    TABLES.forEach(({ name, job, look, lines }, i) => this.seatNpc({ name, job, look, lines, ...SEATS[i] }));
    this.service = new KitchenService({
      group: this.levelGroup, builder: this.builder, find: (name) => this.npcs.find((n) => n.name === name),
      path: (from, to) => this.nav?.path(from, to) ?? null,
      say: (name, text) => { const npc = this.npcs.find((n) => n.name === name); if (npc && Math.hypot(npc.x - this.player.x, npc.z - this.player.z) < 8) this.murmur(npc, text); },
      sound: (name, x, z) => { const near = this.hearing(x, z, 8); if (near > 0.05) { if (name === "bell") audio.office("bowl", near * 0.5); else audio.sfx(name, near * 0.35); } },
      steam: (x, y, z) => this.puffs.spawn(x + rand(-0.06, 0.06), y, z + rand(-0.06, 0.06), rand(-0.05, 0.05), 0.4, rand(-0.05, 0.05), 1, 0xffffff, 0.07, 0.24, 0.35),
    });
  }
  private get kitchenCalm() { return this.fires.length === 0 && !this.scenarioWaveActive && !this.scenarioTimedOut; }
  private meal: Meal | null = null;
  private mealFocus = 0;
  /** Quien sirve, mientras trabaja y mientras espera la opinión. */
  private server: { npc: GameNpc; age: number; act: "work" | "cheer" | "talk" } | null = null;
  private startMeal(id: SnackId, options: { from?: { x: number; y: number; z: number }; quick?: boolean; after?: () => void } = {}) {
    this.meal?.dispose();
    this.meal = new Meal(this.rig, id, { ...options, shadows: !this.mobile });
    if (this.meal.quick) return;
    this.rig.gear(false);
    // De frente a la cámara, un poco de lado: comer de espaldas no se ve.
    if (!this.chasing && !this.seated) this.player.facing = Math.atan2(this.cameraDir.x, this.cameraDir.z) + 0.28;
  }
  private endMeal(done: boolean) {
    const { meal } = this;
    if (!meal) return;
    this.meal = null;
    if (!meal.quick) this.rig.gear(!this.quests.armed);
    meal.dispose(done);
    if (!done) this.server = null;
  }
  private updateMeal(dt: number) {
    if (this.server && (this.server.age += dt) > 14) this.server = null;
    const { meal } = this;
    if (!meal) return;
    if (!meal.quick && this.lounge?.pose !== "eat") { this.endMeal(false); return; }
    const beat = meal.update(dt), at = meal.where(this.tmpV);
    if (beat === "bite") {
      audio.sfx("eat", meal.quick ? 0.3 : 0.6);
      if (!meal.drink) for (let i = 0; i < (meal.quick ? 3 : 7); i++) this.confetti.spawn(at.x + rand(-0.08, 0.08), at.y, at.z + rand(-0.08, 0.08), rand(-0.7, 0.7), rand(0.3, 1.2), rand(-0.7, 0.7), rand(0.35, 0.6), meal.crumb, 0.055, 0.02, 1);
    }
    if (meal.hot && !meal.quick && Math.random() < dt * 5) this.puffs.spawn(at.x + rand(-0.05, 0.05), at.y + 0.14, at.z, rand(-0.05, 0.05), 0.35, rand(-0.05, 0.05), 0.9, 0xffffff, 0.05, 0.2, 0.35);
    if (beat === "joy" && this.server) this.server.act = "cheer";
    if (beat === "end") { this.endMeal(true); if (this.lounge?.pose === "eat") { if (this.lounge.seat === null) this.endLounge(); else this.lounge.pose = "sit"; } }
  }
  /** Quien atiende un mostrador, si está a su lado. */
  private attendantOf(f: { x: number; z: number; w: number; d: number }): GameNpc | null {
    let best: GameNpc | null = null, near = 2.9;
    for (const npc of this.npcs) {
      if (npc.role !== "paseante" || npc === this.buddy || npc.state === "panic") continue;
      const gap = Math.hypot(Math.max(0, Math.abs(npc.x - f.x) - f.w / 2), Math.max(0, Math.abs(npc.z - f.z) - f.d / 2)) - (MENUS[npc.name] ? 0.8 : 0);
      if (gap < near && npc.id.startsWith("site-")) { near = gap; best = npc; }
    }
    return best;
  }
  private menuOptions(name: string) {
    return (MENUS[name]?.dishes ?? []).map((dish, i) => ({ id: `eat:${i}`, label: `${dish.label} · ${coinsText(dish.price)}` }));
  }
  private serve(npc: GameNpc, index: number) {
    const menu = MENUS[npc.name], dish = menu?.dishes[index];
    if (!dish) return;
    this.closeScenarioDialogue();
    const treat = !this.coins.spend(dish.price);
    this.server = { npc, age: 0, act: "work" };
    this.camp?.comment(npc.name, treat ? `Hoy invita la casa. ${dish.serve}` : dish.serve);
    audio.sfx("pickup");
    this.siteLounge("eat", { kind: "", x: npc.x, z: npc.z, w: 1, d: 1, rot: 0 });
    this.startMeal(dish.food, { from: { x: npc.x, y: 0.85, z: npc.z }, after: () => {
      this.camp?.comment(heroInfo(this.heroId).name, dish.taste);
      this.scenarioPoints += 5; this.saveScenarioProgress();
      this.emitPopup("+5", this.player.x, 1.6, this.player.z, SNACKS[dish.food].name, "score");
      const bye = this.nextLine(`bye-${npc.name}`, [...menu.bye]);
      window.setTimeout(() => { if (!this.disposed && !this.scenarioDialogue && this.npcs.includes(npc)) this.camp?.comment(npc.name, bye); }, 3600);
    } });
    this.emitHud();
  }

  // ------------------------------------------------ gestos
  /** Gesto breve al usar cualquier cosa: agacharse, abrir, mirar o saludar. */
  private gesture: { verb: Verb; time: number; span: number } | null = null;
  private actor: ActionPlayer | null = null;
  /** Lo que ocurrirá cuando la pata llegue: la puerta se abre al empujarla, no antes. */
  private winding: { left: number; run: () => void; target: { x: number; z: number } } | null = null;
  private makeGesture(verb: Verb) { this.gesture = { verb, time: 0, span: MOVES[verb].span }; }
  /** Hace el gesto y, a mitad de camino, lo que tocaba. */
  private actThen(label: string, target: { x: number; z: number }, run: () => void, own?: Verb) {
    const verb = own ?? verbOf(label);
    this.makeGesture(verb);
    const { player } = this;
    if (Math.hypot(target.x - player.x, target.z - player.z) > 0.15) player.facing = Math.atan2(target.x - player.x, target.z - player.z);
    this.winding = { left: MOVES[verb].hit * MOVES[verb].span, run, target };
  }
  private updateWinding(dt: number) {
    const { winding } = this;
    if (!winding) return;
    this.player.vx = this.player.vz = 0;
    // Imán: medio paso hasta quedar a la distancia justa de la mano, si hay sitio.
    const { player } = this, [dx, dz] = [winding.target.x - player.x, winding.target.z - player.z], gap = Math.hypot(dx, dz), pull = Math.min(gap - 0.62, dt * 1.6);
    if (gap < 1.7 && pull > 0.002) { const x = player.x + dx / gap * pull, z = player.z + dz / gap * pull; if (!blocksPoint(this.getActiveColliders(), x, z, 0.3)) { player.x = x; player.z = z; } }
    if ((winding.left -= dt) > 0) return;
    this.winding = null;
    // El instante del contacto se nota: un destello donde llega la pata.
    for (let i = 0; i < 3; i++) this.workFx("spark", player.x, player.z, player.facing);
    winding.run();
    this.emitHud();
  }
  private poseGesture(dt: number, t: number) {
    const { gesture, rig } = this;
    const work = this.care?.doing ?? this.trek?.doing ?? this.quests.doing ?? this.larder.doing ?? null, busy = this.spraying || !!this.meal && !this.meal.quick || !!this.lounge || !!this.leap || !!work;
    // Con un mueble, la acción dura lo que dure el rato; suelta, lo que pide el gesto.
    const long = this.office?.doing ?? null;
    if (gesture && ((gesture.time += dt) >= gesture.span || busy)) this.gesture = null;
    const now = work ?? this.gesture ?? (busy ? null : long);
    if (!now) { this.actor?.rest(); return; }
    this.actor ??= new ActionPlayer(this.builder);
    const effect = this.actor.pose(rig, now.verb, now.time, now.span, t, dt);
    if (effect) this.workFx(effect, this.player.x, this.player.z, this.player.facing, this.actor.pouring ? this.actor.spout : undefined);
  }
  /** Lo que suelta una faena: gotas, vapor, polvo o un destello. */
  private workFx(effect: "dust" | "drops" | "spark" | "steam" | "leaf", x: number, z: number, facing: number, spout?: THREE.Vector3) {
    const [ax, az] = [x + Math.sin(facing) * 0.45, z + Math.cos(facing) * 0.45], y = this.floorAt(x, z);
    if (effect === "drops" && spout) {
      // Un hilo que cae desde la boca. Cada gota nace ya avanzada en su caída: así se ve entero aunque el equipo dibuje pocas imágenes.
      const [fx, fz] = [Math.sin(facing) * 0.6, Math.cos(facing) * 0.6], floor = this.floorAt(x, z) + 0.04;
      for (let i = 0; i < 8; i++) {
        const age = i * 0.045 + rand(0, 0.03), y = spout.y - 0.35 * age - 3 * age * age;
        if (y < floor) break;
        this.water.spawn(spout.x + fx * age + rand(-0.02, 0.02), y, spout.z + fz * age + rand(-0.02, 0.02), fx, -0.35 - 6 * age, fz, 0.16, 0xc4ecfa, 0.05, 0.035, 6);
      }
    } else if (effect === "drops") this.water.spawn(ax + rand(-0.06, 0.06), y + 0.6, az + rand(-0.06, 0.06), Math.sin(facing) * 0.3, -0.4, Math.cos(facing) * 0.3, 0.6, 0xaee4f5, 0.06, 0.05, 1);
    else if (effect === "steam") this.puffs.spawn(ax, y + 0.75, az, rand(-0.06, 0.06), 0.4, rand(-0.06, 0.06), 0.9, 0xffffff, 0.06, 0.18, 0.4);
    else if (effect === "dust") for (let i = 0; i < 3; i++) this.puffs.spawn(ax + rand(-0.14, 0.14), y + 0.08, az + rand(-0.14, 0.14), rand(-0.4, 0.4), rand(0.2, 0.6), rand(-0.4, 0.4), 0.55, 0xcbb89e, 0.07, 0.22, 0.45);
    else this.confetti.spawn(ax + rand(-0.12, 0.12), y + 0.7, az + rand(-0.12, 0.12), rand(-0.2, 0.2), rand(0.3, 0.7), rand(-0.2, 0.2), 0.5, 0xffe9a8, 0.05, 0.02, 0.4);
  }

  private lounge: { /** Lo sostiene una escena: no se levanta al moverse. */ held?: boolean; pose: LoungePose; time: number; /** Altura del asiento, si de verdad se sentó. */ seat: number | null; x: number; back: { x: number; z: number }; tally: Map<string, number>; seen: Set<object> } | null = null;
  private updateLounge(dt: number) {
    const { lounge, player } = this;
    if (!lounge) return;
    lounge.time += dt;
    if (lounge.held) { player.vx = player.vz = 0; if (this.scenarioDialogue) return; lounge.held = false; }
    const { x, y } = this.readInput();
    // Ni con un incendio se salta desde lo alto: la noria baja a toda prisa.
    if (this.ride) { player.vx = player.vz = 0; if (this.mustRise || Math.hypot(x, y) > 0.25 && lounge.time > 0.8) this.leaveLounge(); return; }
    if (Math.hypot(x, y) > 0.25 && lounge.time > 0.35 || this.mustRise || lounge.seat === null && (!!this.scenarioDialogue || lounge.time > ({ eat: 12, stretch: 7, sit: 60, watch: 180, ride: Infinity })[lounge.pose])) { this.endLounge(); return; }
    player.vx = player.vz = 0;
    // Quien comió sentado sigue sentado al terminar.
    if (lounge.pose === "eat" && !this.meal) { if (lounge.seat === null) this.endLounge(); else lounge.pose = "sit"; return; }
    if (lounge.pose !== "watch") return;
    for (const o of this.traffic?.vehicles ?? []) {
      if (lounge.seen.has(o) || Math.abs(o.x - lounge.x) > 0.8) continue;
      lounge.seen.add(o);
      lounge.tally.set(o.kind, (lounge.tally.get(o.kind) ?? 0) + 1);
      this.emitPopup(`${lounge.seen.size}`, o.x, 2.4, o.z, `Pasa ${VEHICLES[o.kind].name}`, "score");
    }
  }
  /** Saltito entre el suelo y el asiento: el sitio cambia ya y el cuerpo llega en un instante. */
  private hopping: { x: number; y: number; z: number; t: number } | null = null;
  private hopTo(x: number, z: number, rise: number) {
    const { player } = this, far = Math.hypot(player.x - x, player.z - z);
    this.hopping = far + Math.abs(rise) > 0.02 && far < 3 ? { x: player.x - x, y: -rise, z: player.z - z, t: 0 } : null;
    player.x = x; player.z = z;
  }
  /** Los demás, para no sentarse, bajar ni pararse encima de nadie. */
  private folkAround(except: GameNpc | null = null) { return this.npcs.filter((n) => n !== except); }
  /** Sentado de verdad en cualquiera de los tres sistemas: mapas, oficina o campamento. */
  private get seated() { return (this.lounge?.seat ?? null) !== null || !!this.office?.seated || !!this.camp?.seated; }
  /** Hay algo que no se puede hacer sentado. */
  private get mustRise() { return !!this.duel || !!this.snap || !!this.scenarioId && (this.scenarioWaveActive || this.fires.length > 0); }
  /** Con quién se puede charlar sin moverse del asiento: antes quien comparte mesa que quien pasa. */
  private neighbour(): GameNpc | null {
    if (this.scenarioId && (this.scenarioWaveActive || this.scenarioTimedOut) || this.duel || this.fires.length) return null;
    const { player } = this;
    let best: GameNpc | null = null, near = 2.3;
    for (const npc of this.npcs) {
      if (!this.scenarioId && npc.state !== "safe") continue;
      const gap = Math.hypot(npc.x - player.x, npc.z - player.z), score = gap - (isSeated(npc) ? 0.5 : 0);
      if (gap > 2.3 || score >= near || !clearLine(this.level.walls, player.x, player.z, npc.x, npc.z)) continue;
      near = score; best = npc;
    }
    return best;
  }
  private talkTo(npc: GameNpc) { if (!this.scenarioId) this.talkToRescued(npc); else if (!this.befriend(npc)) this.talkToScenarioRabbit(npc); }
  /** Amistad con los vecinos especiales: a la tercera charla, en días distintos, regalan su recuerdo. */
  readonly friends = new FriendBook();
  private befriend(npc: GameNpc): boolean {
    if (this.scenarioWaveActive || this.scenarioTimedOut || this.fires.length > 0) return false;
    const met = this.friends.greet(npc.name, this.climate.now.day);
    if (!met) return false;
    if (met.kind === "new") { this.callbacks.onToast(`Amistad con ${npc.name}: ${met.talks} de ${TALKS}. Vuelve a verle otro día.`, "good"); return false; }
    const { friend, count } = met, gift = FRIEND_GIFTS.find((g) => g.at === count), next = FRIEND_GIFTS.find((g) => g.at > count), suit = findSuit(gift?.suit ?? null);
    this.actionCooldown = 0.4;
    this.resetInput();
    npc.vx = npc.vz = 0;
    home.gain(keepsakeId(friend.name));
    if (suit && !wardrobe.owned.has(suit.id)) { wardrobe.gain(suit.id); this.redress(); }
    if (gift?.hero) this.callbacks.onUnlock(gift.hero);
    npc.habit?.play("dance"); audio.sfx("clear"); this.cheer = Math.max(this.cheer, 1.4);
    this.burstConfetti(this.player.x, 1, this.player.z, gift ? 60 : 34);
    this.callbacks.onToast([`${friend.keepsake}, en tu caja de mudanza`, suit && `Traje nuevo: ${suit.label}`, next && `Recuerdos: ${count}. Con ${next.at} hay sorpresa`].filter(Boolean).join(" · "), "good");
    this.openScenarioDialogue(npc, npc.name, `Toma, esto es para ti: ${friend.keepsake}. ${friend.words}`, [{ id: "close", label: "¡Lo pondré en casa!" }]);
    this.emitHud();
    return true;
  }
  /** Lo que se puede hacer sin dejar el asiento: hablar con quien está al lado o levantarse. */
  private restingChoices(rise: () => void): PromptOption[] {
    const { player } = this, npc = this.ride ? null : this.neighbour(), sitting = this.seated, label = this.ride ? "Bajarse" : sitting ? "Levantarse" : "Dejarlo";
    return [
      ...(npc ? [{ id: npc.id, kind: "talk" as const, label: npc.name, name: npc.name.replace(/^Conejo /, ""), target: npc, npc, run: () => { if (!sitting) rise(); this.talkTo(npc); } }] : []),
      { id: "rise", kind: "office", label, name: label, target: { x: player.x, z: player.z }, run: rise },
    ];
  }
  /** Falso si no queda sitio. */
  private siteLounge(pose: LoungePose, f: { kind: string; x: number; z: number; w: number; d: number; rot: number }): boolean {
    const { player } = this;
    // A la mesa se come sin levantarse.
    if (pose === "eat" && this.lounge && this.lounge.seat !== null) { Object.assign(this.lounge, { pose, time: 0 }); return true; }
    if (this.lounge) this.endLounge();
    if (this.office?.playing) this.office.stop();
    if (this.camp?.active) this.camp.finish();
    if (pose === "ride") return this.board(f);
    // Sentarse es donde el mueble tenga una tabla para ello, a su altura y mirando hacia su lado. Lo demás se mira de pie.
    const rests = pose === "sit" || pose === "watch" && RESTS.has(f.kind);
    let spot: { x: number; y: number; z: number; facing: number } | null = null;
    if (rests) {
      const model = new THREE.Group();
      buildFurniture(this.builder, model, { ...(f as FurnitureDef), x: 0, z: 0, rot: 0, elevation: 0 }, this.level.seed);
      const bodies = this.folkAround(), { kind, w, d } = f;
      const free = findPerches(model, kind, w, d, (p) => isFree(perchAt({ ...p, y: 0, facing: 0 }, f), bodies));
      if (!free.length && findPerches(model, kind, w, d).length) { this.callbacks.onToast("No queda sitio: está ocupado.", "info"); return false; }
      spot = free.map((p) => perchAt(p, f)).sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0] ?? null;
    }
    this.lounge = { pose, time: 0, seat: spot && spot.y + SEAT_RISE, back: { x: player.x, z: player.z }, tally: new Map(), seen: new Set(this.traffic?.vehicles.filter((o) => Math.abs(o.x - f.x) < 1.5)), x: f.x };
    const front = f.d / 2 + 0.35;
    if (spot) { this.hopTo(spot.x, spot.z, spot.y + SEAT_RISE); player.facing = spot.facing; }
    else {
      const at = { x: f.x + Math.sin(f.rot) * front, z: f.z + Math.cos(f.rot) * front };
      if (pose === "stretch" && Math.max(f.w, f.d) < 3 && isFree(at, this.folkAround()) && !this.blocked(at.x, at.z, 0.26)) { this.hopTo(at.x, at.z, 0); player.facing = f.rot; }
      else player.facing = Math.atan2(f.x - player.x, f.z - player.z);
    }
    player.vx = player.vz = 0;
    return true;
  }
  /** Paseo en marcha: noria o carrusel. */
  private ride: Ride | null = null;
  private board(f: { x: number; z: number }): boolean {
    const { player } = this, at = new THREE.Vector3();
    const group = this.spinners.find((o) => o.userData.ride && Math.hypot(o.getWorldPosition(at).x - f.x, at.z - f.z) < 0.4);
    if (!group) return false;
    this.ride = new Ride(group, player);
    const spot = this.ride.at();
    this.lounge = { pose: "ride", time: 0, seat: spot.y + SEAT_RISE, back: { x: player.x, z: player.z }, tally: new Map(), seen: new Set(), x: f.x };
    this.hopTo(spot.x, spot.z, spot.y + SEAT_RISE);
    player.facing = spot.facing; player.vx = player.vz = 0;
    return true;
  }
  /** Quien va montado va donde va su asiento. */
  private followRide(dt: number) {
    const { ride, lounge, player } = this;
    if (!ride || !lounge) return;
    const laps = ride.laps, down = ride.update(dt), spot = ride.at();
    player.x = spot.x; player.z = spot.z; player.facing = spot.facing; lounge.seat = spot.y + SEAT_RISE;
    if (ride.laps > laps) { this.emitPopup(`${ride.laps}`, spot.x, spot.y + 1.5, spot.z, ride.laps === 1 ? "¡Una vuelta!" : "vueltas", "score"); audio.sfx("clear", 0.35); this.cheer = Math.max(this.cheer, 1); }
    if (down) this.endLounge();
  }
  /** Bajarse cuando se pide: de la noria, solo al llegar abajo. */
  private leaveLounge() {
    const { ride } = this;
    if (!ride) { this.endLounge(); return; }
    if (ride.leaving) return;
    ride.leaving = true;
    if (ride.tall) this.callbacks.onToast("Ya va: la noria te deja abajo.", "info");
  }
  private endLounge() {
    const { lounge, ride } = this;
    if (!lounge) return;
    this.lounge = null;
    if (ride) {
      this.ride = null; ride.end();
      // El carrusel deja en otro lado del que se subió: se baja hacia fuera, donde haya hueco.
      const mid = ride.group.getWorldPosition(new THREE.Vector3()), { player } = this, out = Math.atan2(player.x - mid.x, player.z - mid.z);
      if (!ride.tall) for (let i = 0; i < 16; i++) {
        const a = out + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 8, at = { x: mid.x + Math.sin(a) * 2.15, z: mid.z + Math.cos(a) * 2.15 };
        if (!this.blocked(at.x, at.z, 0.3) && isFree(at, this.folkAround())) { lounge.back = at; break; }
      }
    }
    // Se baja donde se subió; si alguien se puso ahí, al hueco de al lado.
    const bodies = this.folkAround();
    let { back } = lounge;
    if (!isFree(back, bodies)) for (let i = 0; i < 16; i++) {
      const a = (i % 8) * Math.PI / 4, reach = i < 8 ? 0.6 : 0.95, at = { x: back.x + Math.sin(a) * reach, z: back.z + Math.cos(a) * reach };
      if (!this.blocked(at.x, at.z, 0.3) && isFree(at, bodies) && clearLine(this.level.walls, back.x, back.z, at.x, at.z)) { back = at; break; }
    }
    this.hopTo(back.x, back.z, -(lounge.seat ?? 0));
    const total = [...lounge.tally.values()].reduce((a, b) => a + b, 0);
    if (total) this.callbacks.onToast(`Viste pasar ${total} ${total === 1 ? "vehículo" : "vehículos"}. Más visto: ${VEHICLES[[...lounge.tally].sort((a, b) => b[1] - a[1])[0][0] as VehicleKind].name}.`, "good");
  }

  /** Vehículos de la calle, donde la hay. */
  private traffic: Traffic | null = null;
  private createTraffic(): Traffic | null {
    const plan = this.siteDef?.traffic;
    if (!plan) return null;
    const { player } = this;
    const speak = (key: string, lines: readonly string[]) => this.camp?.comment(heroInfo(this.heroId).name, this.nextLine(key, [...lines]));
    return new Traffic({
      builder: this.builder, group: this.levelGroup, player,
      walkers: () => this.npcs,
      calm: () => !this.scenarioWaveActive && !this.fires.length,
      ready: () => !this.leap && !this.lounge && !this.scenarioDialogue && !this.duel && !this.arcade && !this.lens,
      scare: (to, from) => {
        const free = this.blocked(to.x, to.z, 0.3) ? this.nav?.nearestFree(to.x, to.z) ?? to : to;
        this.startLeap(free);
        this.leap!.fright = true;
        player.facing = Math.atan2(from.x - player.x, from.z - player.z);
        this.emitPopup("¡AY!", player.x, 1.7, player.z, "¡Casi!", "score");
        speak("traffic-scare", this.traffic?.plan.zebras.length ? SCARES : SCARES.slice(0, 2));
      },
      thanks: () => speak("traffic-thanks", ZEBRA_THANKS),
      honk: (near) => audio.sfx("honk", near),
    }, plan);
  }

  private createSiteLife(): SiteLife {
    return new SiteLife({
      level: this.level, group: this.levelGroup, builder: this.builder, player: this.player,
      fires: () => this.fires,
      ignite: (spawn) => this.addFire(spawn, -0.3),
      reward: (text, note, x, z, points, seconds) => {
        // Una multa nunca deja en números rojos.
        this.scenarioPoints = Math.max(0, this.scenarioPoints + points);
        this.score = Math.max(0, this.score + points);
        if (this.scenarioWaveActive) this.scenarioTime += seconds;
        this.emitPopup(text, x, 1.5, z, note, "score");
        this.saveScenarioProgress();
      },
      toast: (text, kind) => this.callbacks.onToast(text, kind),
      mended: () => this.enlist("mend"),
      sound: (name) => audio.sfx(name),
      flow: () => {
        const token = ({ gasolinera: "tapa", cocina: "gorro", servidores: "chip", fundidora: "lingote" } as const)[this.scenarioId as "cocina"];
        return token && this.purse.has(token) ? 0.5 : 1;
      },
      attend: (f) => {
        const npc = this.attendantOf(f);
        return npc && { label: MENUS[npc.name] ? `Pedir a ${npc.name}` : `Hablar con ${npc.name}`, name: "Pedir", run: () => this.talkToScenarioRabbit(npc) };
      },
      scene: (scene, at) => this.scenes.play(scene, at),
      lounge: (pose, f) => {
        if (!this.siteLounge(pose, f)) return false;
        if (pose === "eat") this.startMeal(SNACK_AT[f.kind] ?? "galleta", { from: { x: f.x, y: 1, z: f.z } });
        return true;
      },
      proofs: { has: (id) => this.proofs.found.has(id), add: (id) => { this.proofs.add(id); this.emitHud(); } },
    }, this.siteDef!.plan);
  }

  /** Quien pasea por la Pradera o por el bosque antiguo. */
  private spawnWalkers(folk: Record<string, { job: string; lines: string[] }>, spots: readonly WildFolk[]) {
    for (const { name, x, z } of spots) {
      const npc = this.makeNpc({ id: `wild-${name}`, roomId: 0, x, z }, undefined, { role: "paseante", name, homeX: x, homeZ: z, homeRadius: 0.55 }, WILD_LOOKS[name]);
      npc.job = folk[name].job;
      npc.lines = folk[name].lines;
      this.npcs.push(npc);
    }
  }

  /** Vecino de las afueras, en su puesto. */
  private spawnLander({ name, job, x, z, radius = 0.4, scale }: LandFolk) {
    const npc = this.makeNpc({ id: `land-${name}`, roomId: 0, x, z }, undefined, { role: "paseante", name, homeX: x, homeZ: z, homeRadius: radius, scale }, LAND_LOOKS[name]);
    npc.job = job;
    npc.lines = LAND_LINES[name];
    // En la cocina se mira a la olla; fuera, a quien llega.
    npc.facing = this.level.lodge === 1 ? Math.PI : Math.PI * 0.25;
    this.npcs.push(npc);
  }

  /** Charco y Remojo, a chorros en el centro: con ellos empieza la guerra de agua. */
  private waterPair: { a: GameNpc; b: GameNpc; clock: number } | null = null;
  private spawnWaterKids() {
    const spots = [WATER_SPOT, { x: WATER_SPOT.x + 1.9, z: WATER_SPOT.z + 0.2 }].map((p) => this.nav?.nearestFree(p.x, p.z) ?? p);
    const [a, b] = ["Charco", "Remojo"].map((name, i) => {
      this.spawnLander({ name, job: name === "Charco" ? "Capitán de la pandilla del agua" : "Ingeniero de trincheras", ...spots[i], radius: 0, scale: 0.86 });
      const npc = this.npcs[this.npcs.length - 1];
      const gun = new THREE.Group();
      const c = this.builder;
      c.box(gun, 0, 0, 0.06, 0.07, 0.09, 0.22, "#7bc142"); c.cylinder(gun, 0, 0.01, 0.2, 0.022, 0.1, "#ffd24a").rotation.x = Math.PI / 2;
      c.sphere(gun, 0, 0.075, 0.02, 0.055, "#a9e2f4"); c.box(gun, 0, -0.07, 0, 0.04, 0.1, 0.05, "#e2743d");
      gun.position.set(0.19, 0.38, 0.3);
      npc.rig.body.add(gun);
      npc.rig.holding = "right";
      return npc;
    });
    this.waterPair = { a, b, clock: 2 };
  }
  private updateWaterKids(dt: number) {
    const pair = this.waterPair;
    if (!pair || this.place !== "camp" || this.scenarioWaveActive || !this.npcs.includes(pair.a)) return;
    pair.clock += dt;
    // Se turnan: un chorro cada uno, y a reír.
    const turn = pair.clock % 5;
    const [from, to] = turn < 2.5 ? [pair.a, pair.b] : [pair.b, pair.a];
    if (turn % 2.5 > 0.7 || Math.random() > dt * 40 || this.dialogueNpc === from) return;
    const [dx, dz] = [to.x - from.x, to.z - from.z];
    const long = Math.hypot(dx, dz) || 1;
    const T = 0.42;
    this.water.spawn(from.x + (dx / long) * 0.45, 0.48, from.z + (dz / long) * 0.45, (dx * 0.75) / T + rand(-0.3, 0.3), -0.5 * GRAVITY * T + rand(-0.2, 0.3), (dz * 0.75) / T + rand(-0.3, 0.3), T, 0xbfe8f2, rand(0.06, 0.09), 0.13, 0.9);
  }

  /** Flora, o Momo con su vestido si el jugador ya es Flora. */
  private spawnFlora(x: number, z: number) {
    const cosplay = this.who === "flora";
    const npc = this.makeNpc({ id: "flora", roomId: 0, x, z }, undefined, { role: "paseante", name: cosplay ? "Momo" : "Flora", homeX: x, homeZ: z, homeRadius: 0.2 }, cosplay ? COSPLAY_LOOKS.flora : FLORA_LOOK);
    npc.job = cosplay ? "Disfrazado de Flora" : "Florista del sendero";
    npc.facing = Math.PI * 0.25;
    this.npcs.push(npc);
  }

  /** Nickolai, o Momo disfrazado de él si el jugador ya es Nickolai. */
  private spawnHelper(kind: HelperKind, x: number, z: number) {
    const cosplay = this.who === "fox";
    const free = this.nav?.nearestFree(x, z) ?? { x, z };
    const [name, job, look, costume] = kind === "lola" ? ["Lola", "Guía de naturaleza", CAMPER_CAST.find((c) => c.name === "Lola")!.look, "campero"] as const
      : kind === "anya" ? ["Anya", "Líder Campista", FOX_LOOKS.anya, "campero"] as const
        : cosplay ? ["Momo", "Disfrazado de Nickolai", COSPLAY_LOOKS.fox, undefined] as const : ["Nickolai", "Zorro bombero", FOX_LOOKS.nickolai, "overol"] as const;
    const npc = this.makeNpc({ id: `camp-${kind}`, roomId: 0, ...free }, costume, { role: "zorro", name, homeX: free.x, homeZ: free.z, homeRadius: 0 }, look);
    npc.job = job;
    // Lola no apaga: enseña y calma. Los zorros hacen de todo.
    const kit = kind === "lola" ? null : equipFirefighter(npc.rig, this.mobile);
    kit?.setExtinguisher("A");
    this.npcs.push(npc);
    const ally = new FoxAlly(npc);
    if (kind === this.mate) ally.setMode("follow");
    this.helpers.push({ kind, ally, npc, kit, accum: 0 });
  }

  /** Cambia de compañía. Quien iba contigo vuelve a lo suyo. */
  private setMate(kind: HelperKind | null) {
    const before = this.mate;
    this.mate = kind;
    this.guide?.end();
    for (const h of this.helpers) if (h.ally.mode !== "rival") h.ally.setMode(h.kind === kind ? "follow" : "roam");
    if (before === "anya" && kind !== "anya") {
      // Anya no pasea: vuelve a la casona.
      const anya = this.helpers.find((h) => h.kind === "anya");
      if (anya) {
        for (let i = 0; i < 12; i++) this.puffs.spawn(anya.npc.x, 0.4, anya.npc.z, rand(-1, 1), rand(0.4, 1.6), rand(-1, 1), 0.8, 0xe8dcc6, 0.2, 0.6, 0.55);
        this.helpers = this.helpers.filter((h) => h !== anya);
        this.npcs = this.npcs.filter((n) => n !== anya.npc);
        this.actorsGroup.remove(anya.npc.rig.root);
        anya.kit?.dispose();
        anya.npc.rig.dispose();
      }
    }
    if (this.reader) this.reader.root.visible = kind !== "anya";
  }

  private foxWorld(h: Helper): FoxWorld {
    const active = this.scenarioWaveActive || !!this.duel;
    return {
      nav: this.nav!,
      player: this.player,
      playerFire: this.spraying && this.targetInRange ? this.targetFire?.id ?? null : null,
      // Sin extintor no se acerca al fuego, pero sí a quien lo necesita.
      fires: h.kit ? this.fires : [],
      rabbits: active ? this.npcs.filter((n) => !n.role && n.state === "panic") : [],
      active,
      home: h.kind === "lola" ? LOLA_HAUNTS[Math.floor(this.simTime / 70) % LOLA_HAUNTS.length] : { x: 0, z: 1 },
      canShoot: (x, z, tx, tz) => clearLine(this.level.walls, x, z, tx, tz),
      move: (_, dt) => this.moveNpc(h.npc, dt),
      hitFire: (id, damage) => {
        const fire = this.fires.find((f) => f.id === id);
        if (!fire) return;
        fire.hp -= damage;
        fire.hit = Math.max(fire.hit, 0.7);
        if (fire.hp <= 0) this.asHelper(h, () => this.extinguishFire(fire), "A");
      },
      calm: (id) => {
        const npc = this.npcs.find((n) => n.id === id);
        if (npc) this.asHelper(h, () => this.calmScenarioRabbit(npc));
      },
      warp: (body, to) => {
        for (const at of [{ x: body.x, z: body.z }, to]) {
          for (let i = 0; i < 9; i++) this.puffs.spawn(at.x, 0.3, at.z, rand(-1, 1), rand(0.4, 1.4), rand(-1, 1), 0.7, 0xe8dcc6, 0.2, 0.6, 0.55);
        }
        body.x = to.x;
        body.z = to.z;
        body.vx = body.vz = 0;
      },
    };
  }

  /** Ejecuta algo en nombre del zorro: como ayudante puntúa igual; como rival, no. */
  private asHelper(h: Helper, run: () => void, type?: ExtinguisherType) {
    const own = this.extinguisherType;
    if (type) this.extinguisherType = type;
    this.helperName = h.npc.name;
    this.helperScores = !this.duel;
    run();
    this.helperName = null;
    this.helperScores = true;
    this.extinguisherType = own;
  }

  private updateHelpers(dt: number) {
    this.updateWaterKids(dt);
    for (const h of this.helpers) this.updateHelper(h, dt);
  }

  private updateHelper(fox: Helper, dt: number) {
    if (!this.nav) return;
    if (this.duel && fox.kind === "fox") {
      if (this.duel.countdown > 0) { fox.ally.stop(); return; }
      fox.ally.wantsRabbits = this.duel.them.rabbits < this.duel.level.rabbits;
    }
    fox.ally.update(dt, this.foxWorld(fox));
    const target = fox.ally.spraying;
    if (!target || !fox.kit) return;
    // Chorro propio, con menos gotas que el del jugador.
    fox.accum += dt * (this.mobile ? 45 : 70);
    const tip = fox.kit.nozzleTip.getWorldPosition(this.tmpV);
    const T = clamp(Math.hypot(target.x - tip.x, target.z - tip.z) / 7.2, 0.16, 0.7);
    while (fox.accum >= 1) {
      fox.accum -= 1;
      this.water.spawn(tip.x, tip.y, tip.z,
        (target.x - tip.x) / T + rand(-0.3, 0.3), (0.7 - tip.y) / T - 0.5 * GRAVITY * T + rand(-0.25, 0.25), (target.z - tip.z) / T + rand(-0.3, 0.3),
        T + 0.03, Math.random() > 0.5 ? 0xe9fbff : 0xbfe8f2, rand(0.08, 0.11), rand(0.15, 0.2), 0.9);
    }
  }

  /** Campista con su nombre, su aspecto y el oficio del que habla. */
  private makeCamper(spot: { id: string; roomId: number; x: number; z: number }, costume: RabbitCostume, index: number): GameNpc {
    const npc = this.makeNpc(spot, costume, undefined, CAMPER_CAST[index].look);
    npc.name = `Conejo ${CAMPER_CAST[index].name}`;
    npc.camperTrait = (index * 3 + 1) % CAMPER_TRAITS.length;
    return npc;
  }

  /** Crea un conejo (rig, señal de pánico y estado inicial) en un punto libre. */
  private makeNpc(
    spot: { id: string; roomId: number; x: number; z: number },
    costume?: RabbitCostume,
    center?: { role: ScenarioRabbitRole; name: string; homeX: number; homeZ: number; homeRadius: number; scale?: number },
    look?: RabbitLook,
  ): GameNpc {
    const rig = createRabbit(this.mobile, { costume, look });
    rig.root.position.set(spot.x, 0, spot.z);
    if (center?.scale) rig.root.scale.setScalar(center.scale);
    rig.root.rotation.y = Math.random() * Math.PI * 2;
    const npc: GameNpc = {
      id: spot.id,
      spot: { x: spot.x, y: 0, z: spot.z, room: spot.roomId, roomName: "", objectName: "", furnitureId: "", fireType: "A" },
      rig,
      x: spot.x,
      z: spot.z,
      facing: Math.random() * Math.PI * 2,
      vx: 0,
      vz: 0,
      state: center ? "walk" : "panic",
      path: [],
      pathCursor: 0,
      button: Math.random() * 2,
      blink: Math.random() * 4 + 1.5,
      panicSign: this.makePanicSign(),
      coin: center && this.scenarioId && (tokensOf(center.name).length || SITE_OFFERS[center.name] || this.siteDef?.out?.care.some((set) => set.giver === center.name)) ? this.makeCoin(tokensOf(center.name)[0]?.color ?? "#c1452f") : null,
      seed: Math.random(),
      stuckTimer: 0,
      lastX: spot.x,
      lastZ: spot.z,
      safeAngle: 0,
      safeRadius: STAIRS_LAYOUT.orbitRadius,
      safeSpeed: 0.6,
      safeDir: 1,
      safePause: 0,
      safeMove: 0,
      role: center?.role ?? null,
      name: center?.name ?? "Conejo",
      homeX: center?.homeX ?? spot.x,
      homeZ: center?.homeZ ?? spot.z,
      homeRadius: center?.homeRadius ?? 0,
    };
    npc.panicSign.position.set(0, 1.25, 0);
    npc.panicSign.visible = !center;
    npc.rig.root.add(npc.panicSign);
    if (npc.coin) npc.rig.root.add(npc.coin);
    this.actorsGroup.add(rig.root);
    return npc;
  }

  /** Un día normal en la oficina: conejos y los animales de los próximos niveles. */
  private spawnMenuOffice() {
    const actors = officeActors(this.level, levelColliders(this.level), this.mobile ? 16 : 20);
    const looks = [...FUTURE_CAST.map((c) => ({ look: c.look, costume: c.costume })), ...OFFICE_CAST.map((c) => ({ look: c.look, costume: undefined }))];
    const order = pickCast(Math.floor(Math.random() * 1e6), Math.min(actors.length, looks.length), looks.length);
    order.forEach((pick, i) => {
      const actor = actors[i];
      const npc = this.makeNpc({ id: `portada-${i}`, roomId: 0, x: actor.x, z: actor.z }, looks[pick].costume, undefined, looks[pick].look);
      npc.state = "safe";
      npc.facing = actor.facing;
      npc.menu = actor;
      this.npcs.push(npc);
    });
  }

  /** Los personajes de la portada viven solos: el juego no se está simulando. */
  private animateMenuNpc(npc: GameNpc, t: number, dt: number) {
    const actor = npc.menu;
    const clock = t + npc.seed * 60;
    npc.panicSign.visible = false;
    let walk = 0;
    if (actor?.path) {
      // Va, se para un momento y vuelve.
      const [a, b] = actor.path;
      const lap = (clock / 9) % 2;
      const k = Math.min(1, (lap % 1) * 1.6);
      const go = lap < 1 ? k : 1 - k;
      npc.x = a.x + (b.x - a.x) * go;
      npc.z = a.z + (b.z - a.z) * go;
      walk = k < 1 ? 0.75 : 0;
      const heading = Math.atan2(b.x - a.x, b.z - a.z) + (lap < 1 ? 0 : Math.PI);
      npc.facing = this.angleLerp(npc.facing, heading, dt * 8);
    }
    const act = actor?.act ?? (npc.role ? "talk" : "rest");
    const speaking = act === "talk" && Math.sin(clock * 0.55) > -0.2;
    npc.rig.root.position.set(npc.x, npc.y ?? 0, npc.z);
    npc.rig.root.rotation.y = npc.facing + (act === "rest" ? Math.sin(clock * 0.4) * 0.25 : 0);
    animateRabbit(npc.rig, "walk", false, walk, t + npc.seed * 9, dt, act === "work" && Math.sin(clock * 0.31) > -0.75 ? "work" : speaking ? "talk" : undefined,
      speaking ? Math.max(0, Math.sin(clock * 12) * 0.6 + Math.sin(clock * 7.1) * 0.4) : 0);
  }

  private spawnScenarioRabbit(def: ScenarioDef) {
    const busy = new Set(this.npcs.map((npc) => npc.id));
    const free = this.level.npcSpots.filter((spot) =>
      !busy.has(spot.id) && Math.hypot(spot.x - this.player.x, spot.z - this.player.z) > 4.5,
    );
    if (!free.length) return;
    const spot = free[Math.floor(Math.random() * free.length)];
    // Llega alguien que no esté ya en el campamento: nunca hay dos iguales.
    const present = new Set(this.npcs.map((n) => n.name));
    const visitors = this.siteDef?.visitors;
    if (visitors) {
      const next = visitors.map((_, i) => i).filter((i) => !present.has(visitors[i].name));
      if (next.length) this.npcs.push(this.makeVisitor(spot, next[Math.floor(Math.random() * next.length)]));
      return;
    }
    const absent = CAMPERS.filter((i) => !present.has(`Conejo ${CAMPER_CAST[i].name}`));
    const index = absent.length ? absent[Math.floor(Math.random() * absent.length)] : 0;
    this.npcs.push(this.makeCamper(spot, def.costume, index));
    audio.sfx("rabbit-chatter", 0.4);
  }

  private spawnScenarioFire() {
    const active = new Set(this.fires.map((f) => f.id));
    const free = this.level.spawns.filter((spawn) => !active.has(spawn.furnitureId) && (this.site?.allows(spawn) ?? true) && !!spawn.out === this.waveOut);
    const away = free.filter((spawn) => Math.hypot(spawn.x - this.player.x, spawn.z - this.player.z) > 2.6);
    let pool = away.length ? away : free;
    if (!pool.length) return;
    // Fuera hay mucho terreno: el siguiente foco sale entre los más cercanos.
    if (this.waveOut) pool = [...pool].sort((a, b) => Math.hypot(a.x - this.player.x, a.z - this.player.z) - Math.hypot(b.x - this.player.x, b.z - this.player.z)).slice(0, 5);
    const spawn = pool[Math.floor(Math.random() * pool.length)];
    this.addFire(spawn, -0.7);
    audio.sfx("spread", 0.55);
  }

  /** Calmar un conejo en un escenario: se va de la escena y deja puntos. */
  private calmScenarioRabbit(npc: GameNpc, runs = false) {
    this.npcs = this.npcs.filter((n) => n !== npc);
    if (runs) {
      npc.panicSign.visible = false;
      this.leaving.push({ npc, left: LEAVE_TIME, way: Math.atan2(npc.x - this.player.x, npc.z - this.player.z) });
    } else {
      this.actorsGroup.remove(npc.rig.root);
      npc.rig.dispose();
    }
    const by = this.helperName;
    if (this.duel) (by ? this.duel.them : this.duel.me).rabbits += 1;
    if (this.helperScores) this.scenarioCalmed += 1;
    this.rescuedCount = this.scenarioCalmed;
    this.scenarioTime += SCENARIO_CALM_BONUS_TIME;
    const points = 90 + Math.round(this.scenarioIntensity * 25);
    if (this.helperScores) {
      this.score += points;
      this.emitPopup(`+${points}`, npc.x, 1.55, npc.z, by ? `Con ${by}` : this.duel ? "¡Calmado!" : `¡Calmado! +${SCENARIO_CALM_BONUS_TIME} s`, "score");
    } else this.emitPopup(by ?? "", npc.x, 1.55, npc.z, "calmó a un conejo", "danger");
    audio.sfx("rescue");
    buzz([12, 18, 12]);
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(0.7, 2.2);
      this.puffs.spawn(npc.x, 0.4, npc.z, Math.cos(a) * sp, rand(1.0, 2.4), Math.sin(a) * sp, rand(0.7, 1.2), 0xa9e6b8, 0.18, 0.5, 0.6);
    }
    this.scenarioRabbitTimer = Math.min(this.scenarioRabbitTimer, 8 + Math.random() * 6);
    this.emitHud();
  }

  /** Baja del tren: si es otro mapa, se cambia tras el telón; si es el mismo, se sube a la calle. */
  /** La parada: a la playa desde cualquier mapa; desde la playa, a donde se quiera. */
  private takeBus() {
    if (this.scenarioWaveActive || this.scenarioTimedOut || this.fires.length > 0) { this.callbacks.onToast("Ahora no: primero hay que terminar con los focos.", "fire"); return; }
    const far = this.scenarioId === "playa" || this.scenarioId === "represa" || this.scenarioId === "reserva";
    const about: Partial<Record<ScenarioId, string>> = { playa: this.spill.phase() === "spill" ? "Al mar: la Playa (cerrada por derrame)" : "Al mar: la Playa", represa: "Al cerro: la Represa", reserva: "Bus azul: la Reserva" };
    this.openScenarioDialogue(null, "Parada de bus", far ? "¿Adónde vas? Cinturón puesto y patas sacudidas." : "Un bus baja al mar, a Caleta Pilpilén. Otro sube al cajón del Puelche. El azul llega a la Reserva, y el de la ciudad une Centro, Gasolinera, Fundidora y Centro de datos. ¿Subes?", [
      ...BUS_STOPS.filter((id) => id !== this.scenarioId).map((id) => ({ id: `bus:${id}`, label: about[id] ?? getScenario(id)!.name })),
      { id: "close", label: "Ahora no" },
    ]);
    this.scenarioDialogue!.role = "Línea Costanera";
  }
  private metroOut(station: string) {
    const def = this.scenarioId ? getScenario(this.scenarioId) : undefined;
    if (!def) return;
    if (station === def.id) { this.closeArcade(); return; }
    this.veil.cover(getScenario(station as ScenarioId)?.name ?? null, () => {
      this.saveScenarioProgress();
      this.arcade?.dispose();
      this.arcade = null;
      this.syncMotion();
      this.callbacks.onTravel?.(station, this.visitInfo(def));
    });
  }
  /** Visita de mantenimiento en marcha: pisos en calma, sin turno ni récords. */
  private visit: Visit | null = null;
  startVisit() {
    audio.init();
    this.resetInput();
    this.score = 0; this.panic = 0; this.streak = 1; this.extinguished = 0; this.lastExtinguish = -100;
    this.setExtinguisher("ABC");
    this.phase = "playing";
    this.paused = false;
    this.visit = Visit.load();
    this.buildLevel(1, false, generateLevel(1, visitSeed(1)));
  }
  private visitFloor(floor: number) {
    this.veil.cover(`Piso ${floor}`, () => {
      this.resetInput();
      this.buildLevel(floor, false, generateLevel(floor, visitSeed(floor)));
      const intro = ERA_INTRO[floor];
      if (intro) this.callbacks.onToast(intro, "info");
    });
  }
  /** En la escalera de la visita: un piso más, el ascensor o la calle. */
  private askFloor(text?: string) {
    const top = this.floor >= TOP_FLOOR;
    this.openScenarioDialogue(null, "Escalera", text ?? (this.visit!.left(this.floor).length ? "Aquí queda algo por revisar, pero puedes volver cuando quieras. ¿Adónde vamos?" : "Piso al día. ¿Adónde vamos? Hoy el ascensor se puede usar: en una emergencia, nunca."), [
      { id: "visit:up", label: top ? "Subir a la azotea" : `Subir al piso ${this.floor + 1}` },
      { id: "visit:lift", label: "Tomar el ascensor" },
      { id: "visit:out", label: "Salir a la plaza" },
      { id: "close", label: "Quedarme en este piso" },
    ]);
    this.scenarioDialogue!.role = `Piso ${this.floor}`;
  }
  private checkRiser(kind: RiserKind) {
    this.openScenarioDialogue(null, RISER_NAMES[kind], `${faultOf(this.floor, kind).see} ¿Qué haces?`, [...answersOf(this.floor, kind).map(({ id, label }) => ({ id: `visit:${kind}:${id}`, label })), { id: "close", label: "Mirarlo luego" }]);
    this.scenarioDialogue!.role = "Revisión";
  }
  /** Boca que falta por revisar, la más cercana. */
  private riserAhead() {
    const { player } = this;
    return [...(this.visit?.left(this.floor) ?? [])].sort((a, b) => Math.hypot(a.x - player.x, a.z - player.z) - Math.hypot(b.x - player.x, b.z - player.z))[0] ?? null;
  }

  /** Desafío de la Compañía 19 en marcha. */
  private drill: Drill | null = null;
  private readonly drills = DrillBook.load();
  private askDrill(text = "Cinco desafíos, fuego de verdad. Los seis extintores están a tu alrededor. ¿Cuál enciendo?") {
    this.openScenarioDialogue(null, "Pizarra de desafíos", text, [...DRILLS.map((d) => { const medal = this.drills.of(d.id); return { id: `drill:${d.id}`, label: `${d.name} · ${d.fires.length} focos, ${d.time} s${medal ? ` · ${DRILL_MEDALS[medal]}` : ""}` }; }), { id: "close", label: "Ahora no" }]);
    this.scenarioDialogue!.role = "Compañía 19";
  }
  private updateDrill(dt: number) {
    const { drill } = this;
    if (!drill || this.scenarioDialogue) return;
    const board = this.level.furniture.find((f) => f.kind === "drillboard");
    if (!board || Math.hypot(board.x - this.player.x, board.z - this.player.z) > 15) { this.endDrill("Desafío cancelado: te alejaste de la sala."); return; }
    const step = drill.tick(dt, this.fires.map((f) => f.fireType));
    if (step === "lost") { this.endDrill("¡Tiempo! La Capitana apagó el resto. Otra vez sale."); return; }
    if (step === "won") {
      const { def, left } = drill;
      const medal = drillMedal(left, def.time);
      const better = this.drills.keep(def.id, medal);
      const points = better ? DRILL_POINTS[medal] : 10;
      this.scenarioPoints += points; this.score += points;
      this.saveScenarioProgress();
      this.cheer = 1;
      audio.sfx("clear");
      this.burstConfetti(this.player.x, 1.2, this.player.z, 14 * medal);
      this.emitPopup(`+${points}`, this.player.x, 1.8, this.player.z, `${DRILL_MEDALS[medal]} · sobraron ${Math.round(left)} s`, "score");
      this.endDrill(this.drills.full && better ? "¡Oro en los cinco! La Compañía 19 te nombra voluntario honorario." : `¡${def.name} superado! ${DRILL_MEDALS[medal]}.`, "good");
      return;
    }
    if (!step) return;
    const pad = this.level.furniture.find((f) => f.kind === "drillpad" && PAD_TYPES[f.variant] === step);
    if (pad) this.addFire({ x: pad.x, y: 0.62, z: pad.z, room: 0, roomName: "Sala de entrenamiento", objectName: "bandeja de práctica", furnitureId: pad.id, fireType: step }, -0.2);
  }
  private endDrill(text: string, kind: "good" | "info" = "info") {
    this.drill = null;
    this.fires = [];
    this.callbacks.onToast(text, kind);
    this.emitHud();
  }

  /** Lugares elegantes: piedra y madera con su veta. En los edificios normales, paredes y muebles van lisos. */
  private get elegant() {
    if (this.scenarioId) return this.place === "site" && ELEGANT.has(this.level.wing ?? "");
    return !this.tutorial && this.place === "camp" && eraOf(this.level.floor) === "executive";
  }
  /** Una barra, cuatro rituales: se elige qué preparar. */
  private brewMenu() {
    this.openScenarioDialogue(null, "La barra", "Agua, fuego bajo y ganas de cuidar a alguien. ¿Qué preparamos?", [
      { id: "brew:coffee", label: "Café de filtro" }, { id: "brew:matcha", label: "Matcha" }, { id: "brew:cocoa", label: "Chocolate de olla" }, { id: "brew:herbal", label: "Infusión del huerto" }, { id: "close", label: "Ahora no" },
    ]);
  }
  private chooseTower(id: string) {
    const [what, arg, answer] = id.split(":");
    this.closeScenarioDialogue();
    if (what === "story") { this.chooseStory(arg); return; }
    if (what === "go") { this.guideTo(arg as WayTo); return; }
    if (what === "drill") {
      const def = DRILLS.find((d) => d.id === arg);
      if (!def || this.scenarioWaveActive || this.fires.length) return;
      this.drill = new Drill(def);
      this.callbacks.onToast(`${def.name}: ${def.tip}`, "fire");
      return;
    }
    if (what === "brew") { this.playArcade(arg as ArcadeId); return; }
    if (what === "bus") {
      const def = this.scenarioId ? getScenario(this.scenarioId) : undefined;
      if (def) { this.lessonDone("bus"); this.metroOut(arg); }
      return;
    }
    if (what === "tower") {
      const def = this.scenarioId ? getScenario(this.scenarioId) : undefined;
      if (def) this.veil.cover("Edificio X", () => { this.saveScenarioProgress(); this.callbacks.onTravel?.(arg === "visit" ? "visita" : "edificio", this.visitInfo(def)); });
      return;
    }
    const { visit } = this;
    if (!visit) return;
    if (arg === "wet" || arg === "dry") {
      const { why } = faultOf(this.floor, arg);
      if (answer !== "right") { audio.sfx("thud"); this.openScenarioDialogue(null, RISER_NAMES[arg], `Mmm, eso no. ${why}`, [{ id: `visit:retry:${arg}`, label: "Mirar otra vez" }, { id: "close", label: "Luego vuelvo" }]); return; }
      visit.mark(this.floor, arg);
      this.jot({ kind: "riser" });
      this.cheer = 1;
      audio.sfx("rescue");
      this.emitPopup("¡Revisada!", this.player.x, 1.8, this.player.z, RISER_NAMES[arg], "score");
      this.callbacks.onToast(why, "good");
      if (visit.ready(this.floor)) {
        this.burstConfetti(this.player.x, 1.2, this.player.z, visit.count === TOP_FLOOR ? 60 : 18);
        if (visit.count === TOP_FLOOR) this.callbacks.onToast("¡Los treinta pisos, al día! Sube a la azotea: hoy la ciudad se ve más tranquila.", "good");
      }
    } else if (arg === "retry") this.checkRiser(answer as RiserKind);
    else if (arg === "up") { if (this.floor >= TOP_FLOOR) this.playArcade("vista", ROOF + 2, true); else this.visitFloor(this.floor + 1); }
    else if (arg === "out") this.veil.cover("Plaza de la Fuente", () => this.callbacks.onTravel?.("plaza"));
    else if (arg === "stairs") this.askFloor();
    else if (arg === "lift") {
      this.openScenarioDialogue(null, "Ascensor", "¿A qué altura?", [...[0, 1, 2, 3, 4, 5].map((i) => ({ id: `visit:range:${i}`, label: `Pisos ${i * 5 + 1} a ${i * 5 + 5}` })), { id: "visit:roof", label: "Azotea" }, { id: "visit:stairs", label: "Volver" }]);
      this.scenarioDialogue!.role = `Piso ${this.floor}`;
    } else if (arg === "range") {
      const from = Number(answer) * 5 + 1;
      this.openScenarioDialogue(null, "Ascensor", "¿Qué piso?", [...[0, 1, 2, 3, 4].map((i) => from + i).filter((n) => n !== this.floor).map((n) => ({ id: `visit:go:${n}`, label: `Piso ${n}${visit.ready(n) ? " · al día" : ""}` })), { id: "visit:lift", label: "Volver" }]);
      this.scenarioDialogue!.role = `Piso ${this.floor}`;
    } else if (arg === "roof") this.playArcade("vista", ROOF + 2, true);
    else if (arg === "go") this.visitFloor(clamp(Number(answer), 1, TOP_FLOOR));
  }
  /** Se sale del Edificio X a su plaza. */
  arriveAtTower() {
    this.flight = null;
    Object.assign(this.player, { x: 0, z: -10.2, facing: 0, vx: 0, vz: 0 });
    this.updateCamera(0, true);
    if (this.scenarioId && !zoneSeen(this.scenarioId)) this.startIntro();
    this.emitHud();
  }

  // --------------------------------------------------------------- historia
  /** Primera mañana: sentados en la sala de conferencias de la Estación 19. */
  startBriefing() {
    if (this.scenarioId !== "centro") return;
    this.flight = null;
    this.changePlace("site", null, STATION);
    const seat = this.level.furniture.find((f) => f.kind === "cineseats");
    if (seat) this.siteLounge("sit", seat);
    if (this.lounge) this.lounge.held = true;
    const captain = this.npcs.find((n) => n.name === CAPTAIN), spot = seat && this.nav?.nearestFree(seat.x - 0.4, seat.z - 1.5);
    if (captain && spot) Object.assign(captain, { x: spot.x, z: spot.z, vx: 0, vz: 0 });
    reach("edificio");
    this.tellStory(BRIEFING, captain ?? null);
    this.updateCamera(0, true);
  }
  /** De vuelta en la plaza tras el Edificio X: la capitana espera junto a la puerta. */
  startDebrief() {
    if (this.scenarioId !== "centro") return;
    this.flight = null;
    Object.assign(this.player, { x: 0, z: -9.6, facing: 0, vx: 0, vz: 0 });
    const spot = this.nav?.nearestFree(1.2, -8.8) ?? { x: 1.2, z: -8.8 }, who = siteOf("centro", STATION)?.folk.find((f) => f.name === CAPTAIN);
    const captain = who ? this.makeNpc({ id: "capitana-plaza", roomId: 0, ...spot }, undefined, { role: "paseante", name: who.name, homeX: spot.x, homeZ: spot.z, homeRadius: 0.6 }, who.look) : null;
    if (captain && who) { Object.assign(captain, { job: who.job, lines: who.lines }); this.npcs.push(captain); }
    reach("forestal");
    this.tellStory(DEBRIEF, captain);
    this.updateCamera(0, true);
  }
  /** Primera vez en el Forestal con el encargo hecho. */
  startTraining() {
    if (this.scenarioId !== "forest") return;
    this.flight = null;
    this.tellStory(ARRIVAL, null);
  }
  private tellStory(beat: Beat, npc: GameNpc | null) {
    this.openScenarioDialogue(npc, CAPTAIN, beat.text, beat.options.map((o) => ({ ...o })));
    this.talkSpot = null;
    if (!npc) this.scenarioDialogue!.role = "Por la radio";
    this.emitHud();
  }
  private chooseStory(what: string) {
    const def = this.scenarioId ? getScenario(this.scenarioId) : undefined;
    if (what === "again") { this.tellStory(BRIEFING, this.dialogueNpc); return; }
    this.closeScenarioDialogue();
    if (this.lounge?.held) this.endLounge();
    if (!def) return;
    if (what === "tower") this.veil.cover("Edificio X", () => { this.saveScenarioProgress(); this.callbacks.onTravel?.("edificio", this.visitInfo(def)); });
    else if (what === "forest") this.metroOut("forest");
    else if (what === "look") this.callbacks.onToast("Cuando quieras: sal a la plaza y entra al Edificio X.", "info");
    else if (what === "stay") { this.guideTo("metro"); this.callbacks.onToast("El Metro te lleva al Forestal. Sigue la flecha.", "info"); }
    else if (what === "train") {
      reach("libre");
      const coach = this.npcs.find((n) => n.role === "instructor");
      if (coach) this.setWaypoint({ name: `Práctica con ${coach.name}`, x: coach.x, z: coach.z });
    }
  }
  /** Flecha hasta el Metro o la parada; si se camina tocando, además lleva. */
  private guideTo(to: WayTo) {
    const goal = this.scenarioId && wayGoals(this.scenarioId).find((g) => g.to === to);
    if (!goal) return;
    this.setWaypoint({ name: wayName(to), x: goal.x, z: goal.z });
    if (this.tapMode) this.tap.go(this.player, goal);
  }

  // --------------------------------------------------- caminar tocando el suelo
  private tapMode = false;
  /** Dedo apoyado: dónde empezó y dónde está. */
  private tapDown: { id: number; x: number; y: number; cx: number; cy: number; at: number } | null = null;
  /** Vecino al que se va: si se mueve, se le sigue. */
  private tapWho: GameNpc | null = null;
  /** Foco al que se va: al llegar se le mira de frente. */
  private tapFire: { x: number; z: number } | null = null;
  private tapTries = 0;
  private tapMark: THREE.Mesh | null = null;
  private tapAgain = 0;
  private readonly tap = new TapWalk<"act">((from, to) => { const wet = this.bathing?.route(from, to, (a, b) => { const stop = this.nav?.nearestFree(b.x, b.z); return stop ? this.nav!.path(a, stop) : null; }); if (wet) return wet; const end = this.nav?.nearestFree(to.x, to.z); return end ? this.nav!.path(from, end) : null; });
  setTapMode(on: boolean) { this.tapMode = on; if (!on) this.tap.stop(); }
  private get tapReady() { return this.tapMode && !this.paused && this.phase === "playing" && !this.inDialogue && !this.arcade && !this.flight && !this.snap && !this.reading && this.pinchPointers.size < 2; }
  private readonly tapRay = new THREE.Raycaster();
  /** El punto del suelo bajo el dedo, también en las laderas. */
  private groundAt(clientX: number, clientY: number) {
    const box = this.renderer.domElement.getBoundingClientRect();
    this.tapRay.setFromCamera(new THREE.Vector2(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2), this.camera);
    const { origin, direction } = this.tapRay.ray;
    if (direction.y > -0.05) return null;
    let y = 0, x = 0, z = 0;
    for (let i = 0; i < 8; i++) {
      const t = (y - origin.y) / direction.y;
      x = origin.x + direction.x * t; z = origin.z + direction.z * t;
      const next = this.floorAt(x, z) + (this.level.relief ? liftAt(x, z) : 0);
      if (Math.abs(next - y) < 0.02) break;
      y += (next - y) * 0.7;
    }
    return { x, z };
  }
  private tapTo(clientX: number, clientY: number, held: boolean) {
    const at = this.groundAt(clientX, clientY);
    if (!at) return;
    if (!held) { this.tapWho = null; this.tapFire = null; this.tapTries = 0; }
    // Se elige por lo que se ve: tocar la cabeza de alguien es tocarle, aunque el suelo de detrás quede lejos.
    const box = this.renderer.domElement.getBoundingClientRect(), eye = new THREE.Vector3();
    const reach = (o: { x: number; z: number }, tall: number) => {
      let best = Infinity;
      for (const y of [0.1, tall / 2, tall]) {
        eye.set(o.x, y + this.floorAt(o.x, o.z) + (this.level.relief ? liftAt(o.x, o.z) : 0), o.z).project(this.camera);
        if (eye.z < 1) best = Math.min(best, Math.hypot((eye.x + 1) / 2 * box.width + box.left - clientX, (1 - eye.y) / 2 * box.height + box.top - clientY));
      }
      return best;
    };
    if (held) {
      if (Math.hypot(at.x - this.player.x, at.z - this.player.z) > 0.5) { this.tapWho = null; this.tapFire = null; if (!this.tap.go(this.player, at)) this.tap.stop(); } else this.tap.stop();
      return;
    }
    const pick = <T extends { x: number; z: number }>(list: readonly T[], tall: number, px: number) => list.map((o) => ({ o, d: Math.hypot(o.x - at.x, o.z - at.z) < 14 ? reach(o, tall) : Infinity })).filter((e) => e.d < px).sort((a, b) => a.d - b.d)[0]?.o;
    const fire = pick(this.fires.map((f) => f.spawn), 0.9, 40);
    if (fire) {
      // Junto a un foco se para a la distancia buena, sin quemarse.
      const d = Math.hypot(this.player.x - fire.x, this.player.z - fire.z);
      this.tapFire = { x: fire.x, z: fire.z };
      if (d > 1.9 && d < 3) { this.player.facing = Math.atan2(fire.x - this.player.x, fire.z - this.player.z); this.tap.stop(); } else this.tapNear(fire, 2.3, null);
      return;
    }
    const who = pick(this.npcs, 1, 36);
    if (who) { this.tapWho = who; this.tapNear(who, 0.95); return; }
    const gate = this.scenarioId && this.place === this.home && !this.level.wing ? wayGoals(this.scenarioId) : [];
    const way = pick([...gate, ...this.passages()], 1.3, 44);
    if (way) { this.tapNear(way, 0.3); return; }
    // Un mueble: se va a su lado y, si ofrece algo, se usa.
    const thing = usableFurniture(this.level).find((f) => Math.abs(f.x - at.x) < f.w / 2 + 0.15 && Math.abs(f.z - at.z) < f.d / 2 + 0.15);
    if (thing) { this.tapNear(at, 0.2); return; }
    // Tocar una puerta o un extintor es ir hasta allí y usarlo.
    const things = [...(this.level.doors ?? []), ...this.level.extinguisherStations];
    const near = things.map((o) => ({ x: o.x, z: o.z, d: Math.hypot(o.x - at.x, o.z - at.z) })).filter((o) => o.d < 1.1).sort((a, b) => a.d - b.d)[0];
    if (near) { this.tapNear(near, 0.95); return; }
    if (!this.tap.go(this.player, at)) this.tapNo(at);
  }
  /** Por ahí no se llega: una nubecita gris lo dice sin parar el juego. */
  private tapNo(at: { x: number; z: number }) { this.puffs.spawn(at.x, 0.1, at.z, 0, 0.5, 0, 0.5, 0xa09a90, 0.24, 0.5, 0.45); audio.sfx("thud", 0.25); }
  /** Va hasta quedar a `gap` metros y, con `aim`, lo usa. */
  private tapNear(to: { x: number; z: number }, gap: number, aim: "act" | null = "act") {
    const { player } = this, d = Math.hypot(player.x - to.x, player.z - to.z);
    if (aim && d < Math.max(gap, 0.5) + 0.25) { this.tap.stop(); player.facing = Math.atan2(to.x - player.x, to.z - player.z); this.interactQueued = true; return; }
    const k = d > 0.01 ? gap / d : 0;
    if (!this.tap.go(player, { x: to.x + (player.x - to.x) * k, z: to.z + (player.z - to.z) * k }, aim)) this.tapNo(to);
  }
  /** Rumbo de este instante: sigue al dedo apoyado y al vecino que se mueve, y busca otra ruta si algo estorba. */
  private steerTap(dt: number) {
    const { tapDown: finger, player, tapWho: who } = this, now = performance.now();
    if (finger && !this.chasing && this.tapReady && now - finger.at > 240 && now - this.tapAgain > 150) { this.tapAgain = now; this.tapTo(finger.cx, finger.cy, true); }
    if (!this.tap.active) return null;
    if (who && this.tap.goal && now - this.tapAgain > 400) {
      this.tapAgain = now;
      if (Math.hypot(who.x - this.tap.goal.x, who.z - this.tap.goal.z) > 1.7) { this.tapNear(who, 0.95); if (!this.tap.active) return null; }
    }
    const way = this.tap.steer(player, dt);
    if (way.arrived) {
      const face = this.tapFire ?? who;
      if (face) player.facing = Math.atan2(face.x - player.x, face.z - player.z);
      if (way.arrived === "act") this.interactQueued = true;
      this.tapWho = null; this.tapFire = null;
    } else if (way.lost && this.tap.last && this.tapTries++ < 2) this.tap.go(player, this.tap.last.goal, this.tap.last.aim);
    return way;
  }
  /** Aro en el suelo que enseña a dónde se va. */
  private updateTapMark() {
    const { goal } = this.tap, show = !!goal && this.phase === "playing" && !this.paused;
    if (!show) { if (this.tapMark) this.tapMark.visible = false; return; }
    this.tapMark ??= new THREE.Mesh(new THREE.RingGeometry(0.24, 0.34, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: "#fff4cf", transparent: true, opacity: 0.85, depthWrite: false }));
    if (this.tapMark.parent !== this.scene) this.scene.add(this.tapMark);
    this.tapMark.visible = true;
    this.tapMark.position.set(goal!.x, this.floorAt(goal!.x, goal!.z) + (this.level.relief ? liftAt(goal!.x, goal!.z) : 0) + 0.05, goal!.z);
    this.tapMark.scale.setScalar(1 + Math.sin(this.simTime * 7) * 0.14);
  }

  /** La puerta de la plaza: con la alarma sonando o con la carpeta de mantenimiento. */
  private enterTower() {
    this.openScenarioDialogue(null, "Edificio X", "Treinta pisos, dos maneras de entrar. ¿Qué toca hoy?", [
      { id: "tower:alarm", label: "Emergencia: hay fuego dentro" },
      { id: "tower:visit", label: "Visita de mantenimiento: revisar las redes" },
      { id: "close", label: "Ahora no" },
    ]);
    this.scenarioDialogue!.role = "Portería";
  }
  /** Se llega en Metro: sin vuelo de presentación y en la boca de la estación. */
  arriveByMetro() {
    if (!this.scenarioId) return;
    this.flight = null;
    Object.assign(this.player, gateFront(this.scenarioId) ?? this.level.playerStart, { facing: 0, vx: 0, vz: 0 });
    // Al salir a la calle, algo absurdo suele estar pasando.
    this.gagWait = 3;
    this.updateCamera(0, true);
    if (!zoneSeen(this.scenarioId)) this.startIntro();
    this.emitHud();
  }

  /** Sale del modo Forestal por la carpa EXIT. */
  private exitScenario() {
    if (this.gameOverSent) return;
    const def = this.scenarioId ? getScenario(this.scenarioId) : undefined;
    if (!def) return;
    this.gameOverSent = true;
    this.resetInput();
    this.spraying = false;
    audio.spray(false);
    this.phase = "gameover";
    audio.sfx("clear", 0.5);
    this.saveScenarioProgress();
    this.callbacks.onScenarioExit(this.visitInfo(def));
    this.emitHud();
  }
  private visitInfo(def: ScenarioDef): GameOverInfo {
    return {
      score: this.score,
      floor: 0,
      extinguished: this.extinguished,
      cause: `Saliste de ${def.name}. ¡Hasta la próxima!`,
      scenario: {
        id: def.id,
        name: def.name,
        time: this.elapsed,
        calmed: this.scenarioCalmed,
        intensity: this.scenarioIntensity,
        waves: this.scenarioWave,
        points: this.scenarioPoints,
        upgrade: this.scenarioUpgrade,
      },
    };
  }

  private scenarioUpgradeCost(def: ScenarioDef): number | null {
    if (this.scenarioUpgrade >= def.fireControlMaxLevel) return null;
    return def.fireControlBaseCost + def.fireControlCostStep * this.scenarioUpgrade;
  }

  private gateMark(level: LevelDef) { return level.furniture.filter((f) => f.kind === "metro" || f.kind === "busstop").map(({ kind, x, z }) => ({ name: kind === "metro" ? "Metro" : "Parada de bus", x, z })); }

  /** Hay una conversación abierta: el mundo espera. */
  private get inDialogue(): boolean {
    return !!this.scenarioDialogue || (this.tutorial && this.tutorialPhase === "talk");
  }

  /** Quien está hablando ahora mismo. */
  private get speakingActor(): { x: number; z: number; rig: RabbitRig } | null {
    if (this.scenarioDialogue) return this.dialogueNpc;
    return this.tutorial && this.tutorialPhase === "talk" ? this.tutorialActors[0] ?? null : null;
  }

  /** Parte un texto largo en páginas de dos o tres líneas, sin cortar frases si se puede. */
  private paginate(text: string): string[] {
    const pages: string[] = [];
    let page = "";
    for (const sentence of text.match(/[^.!?…]+[.!?…]+["»]?\s*|.+$/g) ?? [text]) {
      if (page && (page + sentence).length > 92) {
        pages.push(page.trim());
        page = "";
      }
      page += sentence;
    }
    if (page.trim()) pages.push(page.trim());
    return pages;
  }

  /** Abre una conversación. Se queda abierta hasta que el jugador responde o la pasa. */
  private openScenarioDialogue(npc: GameNpc | null, speaker: string, text: string, options: ScenarioDialogueOption[] | null = null) {
    this.guide?.end();
    this.asking = null;
    if (npc?.name && this.dialogueNpc !== npc) { this.jot({ kind: "talk", id: npc.name }); if (npc.id !== "brigada") this.enlist("talk", npc.name); }
    this.dialogueNpc = npc;
    this.dialoguePages = this.paginate(npc ? chilean(text) : text);
    this.dialogueOptions = options && dressOptions(options);
    this.scenarioDialogue = {
      speaker,
      role: speaker.includes(" · ") && !npc ? "Herbario" : !npc && this.camp ? "Pensando" : npc?.job ?? ROLE_TITLES[npc?.role ?? "campista"],
      tone: npc?.role === "zorro" && npc.name !== "Lola" ? "#d9643a" : npc?.role === "lider" ? "#4f7f5e" : npc ? nameTone(npc.rig.look) : "#4f7f5e",
      text: "", revealed: 0, page: 0, pages: this.dialoguePages.length, options: null, cursor: 0,
    };
    this.resetInput();
    // En el mirador no hay sitio para recolocarse, y sentado se habla sentado: cada uno se queda donde está.
    this.talkSpot = npc && !this.camp?.perched && !this.seated ? this.findTalkSpot(npc) : null;
    this.showDialoguePage(1);
  }

  private findTalkSpot(npc: { x: number; z: number }): { x: number; z: number } | null {
    const fx = this.cameraDir.x;
    const fz = this.cameraDir.z;
    const from = Math.atan2(this.player.x - npc.x, this.player.z - npc.z);
    const front = Math.atan2(fx, fz);
    let hidden: { x: number; z: number } | null = null;
    const others = this.npcs.filter((n) => n !== npc);
    // El hueco más cercano a donde ya estamos, sin tapar a quien habla ni quedar detrás.
    for (let i = 0; i < 24; i++) {
      const a = from + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (Math.PI / 12);
      const view = Math.abs(Math.atan2(Math.sin(a - front), Math.cos(a - front)));
      if (view < 0.85 || view > 2.15) continue;
      const x = npc.x + Math.sin(a) * 1.15;
      const z = npc.z + Math.cos(a) * 1.15;
      if (this.blocked(x, z, 0.3) || !clearLine(this.level.walls, x, z, npc.x, npc.z)) continue;
      // Ni encima de otro, ni atravesando un mueble para llegar.
      if (others.some((n) => clashes({ x, z }, n)) || !this.isClearPath(this.player.x, this.player.z, x, z, 0.2)) continue;
      // Mejor donde ningún muro se interponga ante la cámara.
      if (clearLine(this.level.walls, x, z, x + fx * 2.1, z + fz * 2.1)) return { x, z };
      hidden ??= { x, z };
    }
    return hidden;
  }

  /** Mira al otro de verdad, sin llegar a dar la espalda a la cámara: el resto lo gira la cabeza. */
  private talkAngle(from: { x: number; z: number }, to: { x: number; z: number }): number {
    const front = Math.atan2(this.cameraDir.x, this.cameraDir.z);
    const turn = Math.atan2(to.x - from.x, to.z - from.z) - front;
    return front + clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), -1.85, 1.85);
  }

  private showDialoguePage(page: number) {
    const dialogue = this.scenarioDialogue;
    if (!dialogue) return;
    this.dialogueFullText = this.dialoguePages[page - 1] ?? "";
    this.dialogueRevealed = 0;
    this.dialogueRevealAcc = 0;
    this.dialogueRevealActive = this.dialogueFullText.length > 0;
    this.aloud = readAloud.on && readAloud.say(this.dialogueFullText, dialogue.speaker, this.pitchOf(this.dialogueNpc));
    this.scenarioDialogue = { ...dialogue, text: this.dialogueFullText, revealed: 0, page, options: null, cursor: 0 };
    this.emitHud();
  }

  private closeScenarioDialogue() {
    const wasTalking = this.scenarioDialogue !== null;
    this.endIntro();
    if (this.aloud) { readAloud.stop(); this.aloud = false; }
    this.scenarioDialogue = null;
    this.asking = null;
    this.dialogueNpc = null;
    this.dialogueOptions = null;
    this.dialogueRevealActive = false;
    this.voiceEnergy = 0;
    // Evita que el toque que cierra la charla la abra otra vez.
    this.actionCooldown = wasTalking ? 0.45 : 0;
    this.interactQueued = false;
    this.interactHeld = false;
  }

  /** La página ya se leyó entera: si es la última, aparecen las respuestas. */
  private finishDialoguePage() {
    const dialogue = this.scenarioDialogue;
    if (!dialogue) return;
    this.dialogueRevealed = this.dialogueFullText.length;
    this.dialogueRevealActive = false;
    this.dialogueRevealAcc = 0;
    this.dialogueOptionsAge = 0;
    this.scenarioDialogue = { ...dialogue, revealed: this.dialogueRevealed, options: dialogue.page >= dialogue.pages ? this.dialogueOptions : null };
    this.emitHud();
  }

  private voicePitch = 1;

  /** La página se está leyendo en voz alta: sobra el tarareo. */
  private aloud = false;
  /** Cada cual con su voz: las orejas altas, más aguda; los grandes, más grave. */
  private pitchOf(who: GameNpc | null) { return who ? clamp(1.9 - who.rig.root.scale.y * who.rig.look.height * 0.85 + ((who.name.length * 7) % 10) * 0.025 - 0.1, 0.72, 1.5) : this.voicePitch; }
  private speak(ch: string) {
    const who = this.scenarioDialogue ? this.dialogueNpc : null;
    const pitch = this.pitchOf(who);
    const text = this.dialogueFullText, from = this.dialogueRevealed, stop = text.slice(from).search(/[.!?…]/), left = stop < 0 ? text.length - from : stop;
    if (!this.aloud) audio.voiceBlip(ch, pitch, tuneOf(left, stop >= 0 && text[from + stop] === "?"));
    this.voiceEnergy = /[aeiouáéíóú]/i.test(ch) ? 1 : Math.max(this.voiceEnergy, 0.45);
  }

  private updateScenarioDialogue(dt: number) {
    if (!this.scenarioDialogue) return;
    this.dialogueOptionsAge += dt;
    if (!this.dialogueRevealActive) return;
    this.dialogueRevealAcc += dt;
    let changed = false;
    while (this.dialogueRevealed < this.dialogueFullText.length && this.dialogueRevealAcc >= 0.03) {
      this.dialogueRevealAcc -= 0.03;
      const ch = this.dialogueFullText[this.dialogueRevealed];
      this.dialogueRevealed += 1;
      changed = true;
      if (ch === " ") this.dialogueRevealAcc += 0.012;
      else this.speak(ch);
      if (/[.,!?;:]/.test(ch)) this.dialogueRevealAcc -= 0.12;
    }
    if (this.dialogueRevealed >= this.dialogueFullText.length) this.finishDialoguePage();
    else if (changed) {
      this.scenarioDialogue.revealed = this.dialogueRevealed;
      this.emitHud();
    }
  }

  /** Mueve el cursor de las respuestas. */
  moveDialogueCursor(step: number) {
    const dialogue = this.scenarioDialogue;
    if (!dialogue?.options) return;
    const count = dialogue.options.length;
    this.scenarioDialogue = { ...dialogue, cursor: (dialogue.cursor + step + count) % count };
    audio.sfx("thud");
    this.emitHud();
  }

  /** Acción principal: completa el texto, pasa página, elige la respuesta marcada o cierra. */
  advanceDialogue() {
    if (this.paused) return;
    if (this.tutorial && this.tutorialPhase === "talk") {
      this.advanceTutorialDialogue();
      return;
    }
    const dialogue = this.scenarioDialogue;
    if (!dialogue) return;
    if (this.dialogueRevealActive) this.finishDialoguePage();
    else if (dialogue.page < dialogue.pages) this.showDialoguePage(dialogue.page + 1);
    else if (dialogue.options) {
      // Margen breve para no elegir sin querer al pasar el texto deprisa.
      if (this.dialogueOptionsAge > 0.25) this.chooseDialogue(dialogue.options[dialogue.cursor].id);
    } else {
      this.closeScenarioDialogue();
      this.emitHud();
    }
  }

  /** Mientras se habla nadie se mueve y el mando maneja las respuestas. */
  private updateTalkScene(dt: number) {
    this.updateScenarioDialogue(dt);
    this.traffic?.update(dt);
    if (this.tutorial) this.updateTutorialGuide(dt);
    for (const npc of this.npcs) npc.vx = npc.vz = 0;
    for (const { ally } of this.helpers) ally.stop();
    this.player.vx = this.player.vz = 0;
    this.input.x = this.input.y = 0;
    this.spraying = false;
    this.nearHeat = false;
    this.promptKind = null;
    this.promptNpc = null;
    this.promptTarget = null;
    audio.spray(false);
    const actor = this.speakingActor;
    const spot = this.scenarioDialogue ? this.talkSpot : null;
    const gap = spot ? Math.hypot(spot.x - this.player.x, spot.z - this.player.z) : 0;
    if (spot && gap > 0.03) {
      // Unos pasos hacia quien habla, andando de verdad.
      const step = Math.min(gap, 2.7 * dt);
      const vx = (spot.x - this.player.x) / gap;
      const vz = (spot.z - this.player.z) / gap;
      this.player.x += vx * step;
      this.player.z += vz * step;
      if (gap > 0.12) {
        this.player.vx = vx * 2.7;
        this.player.vz = vz * 2.7;
        this.stepAccum += step;
        if (this.stepAccum > 0.9) { this.stepAccum = 0; this.footstep(this.player.x, this.player.z, 0.6); }
      }
    }
    // Sentado no gira el cuerpo: vuelve la cabeza.
    if (actor && !this.seated) this.player.facing = gap > 0.35 ? Math.atan2(this.player.vx, this.player.vz) : this.talkAngle(this.player, actor);
    const tilt = Math.abs(this.pad.move.y) > 0.5 ? Math.sign(this.pad.move.y) : 0;
    if (tilt && !this.dialoguePadHeld) this.moveDialogueCursor(-tilt);
    this.dialoguePadHeld = tilt !== 0;
    if (this.interactQueued) {
      this.interactQueued = false;
      this.advanceDialogue();
    }
  }

  private equipScenarioExtinguisher(type: ExtinguisherType, npc: GameNpc | null) {
    this.extinguisherType = type;
    this.rig.setExtinguisher(type);
    audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[type]);
    audio.playSwitch();
    this.switchAnim = 1;
    const extra = AGENT_TIPS[type];
    this.emitPopup(EXTINGUISHER_NAMES[type], this.player.x, 1.5, this.player.z, undefined, "info");
    this.openScenarioDialogue(
      npc,
      npc?.name ?? "Conejo Bombero",
      `Listo, ahora llevas el extintor ${EXTINGUISHER_NAMES[type]}. ${extra}`);
  }

  private openBomberoMenu(npc: GameNpc) {
    this.openScenarioDialogue(
      npc,
      npc.name,
      "¡Hola! ¿Quieres cambiar de extintor o mejorar tu habilidad Control Contra Focos?",
      [
        { id: "bombero-ext", label: "Cambiar extintor" },
        { id: "bombero-upgrade", label: "Mejorar habilidad" },
        { id: "bombero-mastery", label: "Maestría por tipo de fuego" },
        { id: "bombero-chat", label: "Hablar" },
        { id: "close", label: "No, gracias" },
      ],
    );
  }

  private openExtinguisherList(npc: GameNpc) {
    const options: ScenarioDialogueOption[] = (getScenario(this.scenarioId!)?.extinguishers ?? []).map((type) => ({ id: `ext:${type}`, label: `${AGENT_NAMES[type]} (${EXTINGUISHER_NAMES[type]})` }));
    if (this.xAvailable()) options.push({ id: "ext:X", label: `Tipo X (${EXTINGUISHER_NAMES.X})` });
    options.push({ id: "bombero-menu", label: "Volver" });
    this.openScenarioDialogue(npc, npc.name, "Elige el extintor que quieras llevar.", options);
  }

  private tryUpgradeFireControl(def: ScenarioDef, npc: GameNpc) {
    const back: ScenarioDialogueOption[] = [{ id: "bombero-menu", label: "Volver" }];
    const cost = this.scenarioUpgradeCost(def);
    if (cost === null) {
      this.openScenarioDialogue(
        npc,
        npc.name,
        `Ya tienes mi mayor mejora: Control Contra Focos nivel ${def.fireControlMaxLevel} de ${def.fireControlMaxLevel}.`,
        back,
      );
      return;
    }
    if (this.scenarioPoints < cost) {
      this.openScenarioDialogue(
        npc,
        npc.name,
        `Para subir tu Control Contra Focos necesitas ${cost} puntos y tienes ${this.scenarioPoints}. Apaga focos en las oleadas para ganar puntos.`,
        back,
      );
      return;
    }
    this.scenarioPoints -= cost;
    this.scenarioUpgrade += 1;
    this.globalExtinguishSpeed += def.fireControlReduction;
    this.saveScenarioProgress();
    void this.refreshGlobalExtinguishSpeed();
    const pct = Math.round(this.scenarioUpgrade * def.fireControlReduction * 100);
    this.score += 25;
    audio.sfx("pickup");
    this.emitPopup(`+25`, npc.x, 1.6, npc.z, `CONTROL CONTRA FOCOS Nv. ${this.scenarioUpgrade}`, "score");
    this.callbacks.onToast(`CONTROL CONTRA FOCOS Nv. ${this.scenarioUpgrade} · -${pct}% TIEMPO${this.site ? "" : " EN FUEGOS A"}`, "good");
    this.openScenarioDialogue(
      npc,
      npc.name,
      `¡Listo! Subí tu Control Contra Focos a nivel ${this.scenarioUpgrade} de ${def.fireControlMaxLevel}. Ahora apagas los fuegos${this.site ? "" : " tipo A"} un ${pct}% más rápido. Te quedan ${this.scenarioPoints} puntos.`,
      back,
    );
  }

  private openWaveMenu(npc: GameNpc) {
    const options: ScenarioDialogueOption[] = [
      ...(this.level.spawns.some((s) => !s.out) ? [{ id: "wave-yes", label: this.level.outside ? "Sí, aquí al lado" : "Sí" }] : []),
      ...(this.level.spawns.some((s) => s.out) ? [{ id: "wave-out", label: this.level.spawns.every((s) => s.out) ? "Sí" : "Sí, en los alrededores" }] : []),
      { id: "inst-chat", label: "Hablar" },
      { id: "wave-no", label: "No" },
    ];
    this.openScenarioDialogue(
      npc,
      npc.name,
      this.site
        ? `${this.nextLine("site-open", [this.site.plan.open, "¿Diste la ronda? Cada descuido corregido es un foco menos en la oleada."])} ¿Empezamos una oleada?`
        : "¿Quieres iniciar una oleada de focos? Puedes elegir de 10, 20, 30 o 40 focos.",
      options,
    );
  }

  private openWaveSizeMenu(npc: GameNpc, def: ScenarioDef) {
    const options: ScenarioDialogueOption[] = def.waves.map((size) => ({
      id: `wave:${size}`,
      label: `${size} focos`,
    }));
    options.push({ id: "wave-no", label: "No" });
    this.openScenarioDialogue(npc, npc.name, "Elige el tamaño de la oleada.", options);
  }

  private startScenarioWave(def: ScenarioDef, npc: GameNpc, size: number) {
    if (this.scenarioTimedOut) return;
    this.beginScenarioWave(def, size);
    const spared = size - this.scenarioRemaining;
    this.openScenarioDialogue(
      npc,
      npc.name,
      this.site
        ? `¡Oleada ${this.scenarioWave + 1}! ${spared ? `Serán ${this.scenarioRemaining} focos: tu ronda evitó ${spared}. ` : `Serán ${this.scenarioRemaining} focos. `}${this.waveOut ? "Arde el pasto, la leña y algún cuadro eléctrico: mira la letra y sigue las flechas." : this.site.plan.first ?? "Primero, la parada de emergencia."} Después, el extintor que toque: hay varios repartidos.`
        : `¡Oleada ${this.scenarioWave + 1} de ${size} focos! Aparecerán en tandas. Apágalos todos antes de que se acabe el tiempo.`);
  }

  private beginScenarioWave(def: ScenarioDef, size: number) {
    const waveNumber = this.scenarioWave + 1;
    this.scenarioWaveActive = true;
    this.camp?.douse();
    if (this.site) size = this.site.begin(size, this.waveOut);
    this.scenarioRemaining = size;
    this.scenarioSpawnTimer = 0.4;
    this.scenarioRabbitTimer = 12 + Math.random() * 6;
    this.scenarioTime = def.startTime + (this.waveOut ? 25 : 0) + (this.purse.has("araucaria") ? 20 : 0);
    this.scenarioTimedOut = false;
    this.scenarioIntensity = clamp(1 + this.scenarioWave * 0.6, 1, 5);
    this.scenarioTick = -1;
    audio.sfx("clear", 0.45);
    this.callbacks.onToast(`¡OLEADA ${waveNumber}! ${size} FOCOS · ¡A TRABAJAR!`, "fire");
  }

  /** Elige una respuesta de la conversación. */
  chooseDialogue(optionId: string) {
    const npc = this.dialogueNpc;
    if (this.paused || !this.scenarioDialogue?.options || this.dialogueOptionsAge < 0.2) return;
    audio.sfx("pickup");
    if (this.asking) {
      const action = answeredAction(this.asking, optionId);
      this.closeScenarioDialogue();
      this.promptChoice = null;
      action?.run?.();
      this.emitHud();
      return;
    }
    if (/^(cabin|deco|wear):/.test(optionId)) { this.chooseHome(optionId, npc); this.emitHud(); return; }
    if (this.camp?.choose(optionId)) {
      this.emitHud();
      return;
    }
    if (this.lab) {
      this.closeScenarioDialogue();
      if (optionId === "lab:free") this.lab.free();
      this.emitHud();
      return;
    }
    if (optionId.startsWith("eat:")) { if (npc) this.serve(npc, Number(optionId.slice(4))); return; }
    if (optionId.startsWith("learn:")) { if (npc) this.teach(npc, optionId); this.emitHud(); return; }
    if (optionId.startsWith("reserve:")) { const next = this.reserveNext; this.reserveNext = null; this.closeScenarioDialogue(); next?.(); this.emitHud(); return; }
    if (/^(tower|visit|drill|bus|brew|story|go):/.test(optionId)) { this.chooseTower(optionId); this.emitHud(); return; }
    if (optionId.startsWith("nimbo:")) { this.talkToNimbo(optionId); return; }
    if (optionId !== "close" && !npc) return;
    if (npc && (this.choosePhotoDialogue(optionId, npc) || this.chooseRescueDialogue(optionId, npc))) {
      this.emitHud();
      return;
    }
    if (optionId.startsWith("cargo:")) { const said = this.delivery?.decide(optionId === "cargo:yes"); if (said) { this.openScenarioDialogue(null, "Pallet", said, null); this.scenarioDialogue!.role = "Camionero de la ruta larga"; } else this.closeScenarioDialogue(); this.emitHud(); return; }
    if (npc && this.chooseErrand(optionId, npc)) { this.emitHud(); return; }
    if (npc && this.chooseCareDialogue(optionId, npc)) { this.emitHud(); return; }
    if (npc && this.chooseShopDialogue(optionId, npc)) { this.emitHud(); return; }
    if (npc && (this.chooseTrailDialogue(optionId, npc) || this.chooseLandDialogue(optionId, npc))) { this.emitHud(); return; }
    if (optionId === "buu-more") {
      this.talkToBuu();
      return;
    }
    if (optionId === "more" && npc) {
      this.talkToRescued(npc);
      return;
    }
    if (optionId === "intro:next" && this.intro) { this.intro.step++; this.sayIntro(); return; }
    if (npc && optionId.startsWith("proofs:")) { this.chooseProofs(optionId.slice(7), npc); this.emitHud(); return; }
    if (optionId === "intro:again") { this.startIntro(); this.emitHud(); return; }
    if (optionId === "close") {
      this.closeScenarioDialogue();
      this.emitHud();
      return;
    }
    const def = this.scenarioId ? getScenario(this.scenarioId) : undefined;
    if (!def || !npc) return;
    if (this.chooseFoxDialogue(optionId, npc)) return;
    if (optionId === "close" || optionId === "wave-no") {
      this.closeScenarioDialogue();
      this.emitHud();
      return;
    }
    if (optionId === "bombero-menu") {
      this.openBomberoMenu(npc);
      return;
    }
    if (optionId === "bombero-chat" || optionId === "inst-chat") {
      const lines = this.site ? this.site.plan.lessons : [...(PERSONAL[npc.name] ?? []), ...(optionId === "bombero-chat" ? BOMBERO_CHAT : INSTRUCTOR_CHAT)];
      this.openScenarioDialogue(npc, npc.name, this.nextLine(optionId, lines), [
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
    if (optionId === "bombero-mastery") { this.openMastery(npc); return; }
    if (optionId.startsWith("train:")) { this.trainMastery(npc, optionId.slice(6) as FireType); return; }
    if (optionId === "bombero-upgrade") {
      this.tryUpgradeFireControl(def, npc);
      return;
    }
    if (optionId.startsWith("ext:")) {
      const type = parseExtinguisherType(optionId.slice(4));
      if (!type) return;
      if (type === "X" && !this.xAvailable()) return;
      if (type !== "X" && !def.extinguishers.includes(type)) return;
      this.equipScenarioExtinguisher(type, npc);
      return;
    }
    if (optionId === "wave-yes" || optionId === "wave-out") {
      this.waveOut = optionId === "wave-out";
      this.openWaveSizeMenu(npc, def);
      return;
    }
    if (optionId.startsWith("wave:")) {
      const size = Number(optionId.slice(5));
      if (def.waves.includes(size)) this.startScenarioWave(def, npc, size);
      return;
    }
  }

  /** Frase siguiente de una lista, distinta cada vez que se habla con ese personaje. */
  private nextLine(key: string, list: readonly string[]): string {
    const lines = weave(key, list);
    const turn = this.talkCounts.get(key) ?? 0;
    this.talkCounts.set(key, turn + 1);
    return lines[turn % lines.length];
  }

  /** Charla con un oficinista ya a salvo junto a la escalera. */
  private talkToRescued(npc: GameNpc) {
    if (this.crowd?.distract(npc)) this.emitPopup("¡Distraída!", npc.x, 1.6, npc.z, "no prendió nada", "info");
    if (npc.carefree) {
      const burning = this.fires.length > 0;
      const own = npc.lines ?? [];
      const talk = (burning ? CAREFREE_LINES.fire : CAREFREE_LINES.calm).flatMap((line, i) => (own[i] ? [line, own[i]] : [line]));
      this.openScenarioDialogue(npc, npc.name, this.nextLine(`${npc.name}-${burning}`, talk), [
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
    const busy = this.settled && (this.talkCounts.get("work-turn") ?? 0) % 2 === 0;
    this.talkCounts.set("work-turn", (this.talkCounts.get("work-turn") ?? 0) + 1);
    const era = eraOf(this.floor);
    if (busy) lines = this.scenarioId || era === "classic" ? WORK_LINES : ERA_WORK[era];
    this.openScenarioDialogue(npc, npc.name, this.nextLine(busy ? "work" : npc.name, lines), [
      { id: "more", label: "Cuéntame más" },
      { id: "close", label: "¡Hasta luego!" },
    ]);
  }

  private openFoxMenu(npc: GameNpc) {
    const following = this.fox?.ally.mode === "follow";
    const text = following
      ? "Aquí sigo, cubriéndote la espalda. ¿Qué necesitas?"
      : this.who === "fox" ? this.nextLine("cosplay-hello", COSPLAY_HELLO) : this.nextLine("fox-hello", [
        "Vaya, el de los extintores. ¿Vienes a aprender o a que te salve el pellejo?",
        "¿Otra vez tú? Bien. Me estaba aburriendo de contar pinos.",
        "Dime que hay fuego. O una pregunta. Me sirven las dos cosas.",
      ]);
    this.openScenarioDialogue(npc, npc.name, text, [
      { id: "fox-tip", label: "Hablar" },
      following ? { id: "fox-bye", label: "Despedir" } : { id: "fox-help", label: "Pedir ayuda" },
      { id: "play:falcon", label: "Volar con Felipito" },
      ...this.shopOptions(npc.name),
      { id: "intro:again", label: "¿Cómo va todo esto?" },
      { id: "close", label: "Nada" },
    ]);
  }

  /** Lo que Lola y Anya saben contar, por temas. */
  private openNatureMenu(npc: GameNpc) {
    this.openScenarioDialogue(npc, npc.name, this.nextLine("nature-ask", ["¿De qué te hablo?", "Tú pregunta, que yo me embalo.", "Elige tema. Todos son mi favorito."]), [
      { id: "nature:animales", label: "Los animales" }, { id: "nature:arboles", label: "Árboles y flores" }, { id: "nature:cuidado", label: "Cuidar el bosque" },
      { id: "nature:datos", label: "El centro de datos" }, { id: "mate-menu", label: "Volver" },
    ]);
  }

  // ------------------------------------------------------------- sendero
  private floraMenu(): ScenarioDialogueOption[] {
    const { quests } = this;
    return [
      ...(quests.errand ? [] : [{ id: "flora-dig", label: "Buscar estatuillas" }]),
      ...(quests.errand ? [] : [{ id: "flora-garden", label: "Ayudar en el huerto" }]),
      { id: "play:matcha", label: "Hacer matcha" }, { id: "play:herbal", label: "Infusión del huerto" },
      ...this.shopOptions("Flora"),
      { id: "flora-halo", label: "¿Qué es el Halo?" }, { id: "flora-life", label: "¿Y tú, qué tal?" }, { id: "close", label: "¡Hasta luego!" },
    ];
  }

  private talkToFlora(npc: GameNpc) {
    const { quests } = this;
    const { save } = quests;
    const tier = tierJustDone(save);
    const { relic } = quests;
    if (relic && this.place === "camp") {
      if (relic.phase === "carry") { this.openScenarioDialogue(npc, npc.name, RELIC_BACK, [{ id: "relic-clean", label: "¡A limpiar!" }]); return; }
      if (relic.phase === "done") { this.finishRelics(); return; }
      this.openScenarioDialogue(npc, npc.name, relic.phase === "tools" ? RELIC_TOOLS : quests.tracker ?? "¡Ánimo!", [{ id: "close", label: "¡Voy!" }, { id: "flora-stop", label: relic.armed ? "Dejarlo y recuperar el extintor" : "Dejarlo por hoy" }]);
    } else if (quests.garden && this.place === "camp") {
      const { garden } = quests;
      if (garden.phase === "done") this.finishClass(garden.level);
      else this.openScenarioDialogue(npc, npc.name, garden.phase === "tools" ? GARDEN_TOOLS : quests.tracker ?? "¡Ánimo!", [{ id: "close", label: "¡Voy!" }, { id: "flora-stop", label: garden.armed ? "Dejarlo y recuperar el extintor" : "Dejarlo por hoy" }]);
    } else if (tier) {
      save.told = tier;
      storeTrail(save);
      this.openScenarioDialogue(npc, npc.name, TIER_DONE[tier - 1], tier === 3 ? [{ id: "flora-wood", label: "¡Gracias, Flora!" }] : this.floraMenu());
    } else this.openScenarioDialogue(npc, npc.name, npc.name === "Momo" ? FLORA_COSPLAY[0] : this.nextLine("flora-hello", FLORA_HELLO), this.floraMenu());
  }

  private talkToRanger(npc: GameNpc) {
    const { quests } = this;
    if (quests.smoke?.phase === "done") {
      quests.smoke = null;
      this.openScenarioDialogue(npc, npc.name, this.nextLine("ranger-after", RANGER_AFTER), [{ id: "ranger-more", label: "¿Y eso por qué?" }, { id: "close", label: "Qué sitio más raro" }]);
    } else if (quests.smoke) this.openScenarioDialogue(npc, npc.name, "El humo sigue ahí. Ve tranquilo, y mira bien. Sobre todo, mira bien.");
    else this.openScenarioDialogue(npc, npc.name, this.nextLine("ranger-hello", RANGER_HELLO), [{ id: "ranger-smoke", label: "¿Algún foco?" }, { id: "ranger-life", label: "Cuéntame algo" }, { id: "close", label: "¡Hasta luego!" }]);
  }

  /** Flora, Encino y los juegos de Lola y Anya. Devuelve true si la atendió. */
  private chooseTrailDialogue(id: string, npc: GameNpc): boolean {
    const { quests } = this;
    const say = (text: string, options: ScenarioDialogueOption[] | null = null) => this.openScenarioDialogue(npc, npc.name, text, options);
    if (id === "flora-menu") say("Dime, dime.", this.floraMenu());
    else if (id === "flora-halo") say(this.nextLine("flora-halo", HALO_LORE), [{ id: "flora-halo", label: "Cuéntame más" }, { id: "flora-menu", label: "Volver" }, { id: "close", label: "¡Hasta luego!" }]);
    else if (id === "flora-life") say(this.nextLine("flora-life", FLORA_LIFE), [{ id: "flora-life", label: "Cuéntame más" }, { id: "flora-menu", label: "Volver" }, { id: "close", label: "¡Hasta luego!" }]);
    else if (id === "flora-dig") {
      quests.startRelics();
      say(`${RELIC_INTRO[statueTier(quests.save.statues)]} ${this.place === "tent" ? RELIC_MEET : RELIC_TOOLS}`, [{ id: "close", label: "¡Vamos!" }, { id: "flora-stop", label: "Mejor luego" }]);
    } else if (id === "relic-clean") { this.closeScenarioDialogue(); quests.startCleaning(); }
    else if (id === "relic-more") {
      this.closeScenarioDialogue();
      quests.startRelics(true);
    } else if (id === "flora-garden") {
      quests.startGarden();
      const { intro } = GARDEN[quests.garden!.level];
      say(`${quests.save.garden && quests.save.garden < 3 ? `${this.nextLine("garden-again", GARDEN_AGAIN)} ` : ""}${intro} ${this.place === "tent" ? GARDEN_MEET : GARDEN_TOOLS}`, [{ id: "close", label: "¡Vamos!" }, { id: "flora-stop", label: "Mejor luego" }]);
    } else if (id === "flora-more") { this.closeScenarioDialogue(); quests.startGarden(true); }
    else if (id === "flora-stop") { const tools = quests.errand?.armed; const bye = quests.relic ? RELIC_STOP : GARDEN_STOP; quests.stopErrand(); say(tools ? bye : "Sin prisa. Las plantas te esperan, que no tienen piernas."); }
    else if (id === "flora-wood" || id === "flora-unlock") { this.closeScenarioDialogue(); quests.stopErrand(); this.callbacks.onUnlock(id === "flora-wood" ? "wood" : "flora"); }
    else if (id === "ranger-smoke") say(quests.save.rains ? RANGER_AGAIN : RANGER_ASK, [{ id: "ranger-go", label: "Voy a mirar" }, { id: "close", label: "Ahora no" }]);
    else if (id === "ranger-go") { quests.startSmoke(); this.closeScenarioDialogue(); audio.nature("gust", 0.6); }
    else if (id === "ranger-more") say(this.nextLine("ranger-why", ["No lo sé. Y me gusta no saberlo. Flora dice que es el Halo. Bellota, que son las nubes, que tienen vista.", "El bosque lleva aquí mucho más que nosotros. Algo habrá aprendido."]));
    else if (id === "ranger-life") say(this.nextLine("ranger-life", RANGER_LIFE), [{ id: "ranger-life", label: "Cuéntame más" }, { id: "close", label: "¡Hasta luego!" }]);
    else if (id === "mate-play") say(COMPANION_GAMES[npc.name] ?? COMPANION_GAMES.Lola, [{ id: "play:snails", label: "Carrera de caracoles" }, { id: "play:birds", label: "Vuelo de pájaros" }, { id: "play:bees", label: "Salto de abejas" }, { id: "mate-menu", label: "Volver" }]);
    else if (id.startsWith("play:")) { this.closeScenarioDialogue(); this.playArcade(id.slice(5) as ArcadeId); }
    else return false;
    return true;
  }

  // ------------------------------------------------------------- emblemas
  readonly purse = Purse.load();
  readonly coins = CoinBag.load();
  private proofs = ProofBook.load();
  /** Suma emblemas y lo cuenta. */
  private pay(token: TokenId, count: number) {
    if (count <= 0) return;
    this.purse.earn(token, count);
    this.coins.add(count);
    this.jot({ kind: "token", n: count });
    this.callbacks.onToast(`+${amount(token, count)} de ${TOKENS[token].from}. Llevas ${this.purse.of(token)}. +${coinsText(count)}.`, "good");
    this.emitHud();
  }
  /** Al acabar un minijuego: medalla, puntos y emblemas. */
  /** Emblema de quien invita a esta ronda: en su tienda se paga con lo suyo, aunque el juego sea de todos. */
  private host: TokenId | null = null;
  /** Dentro de un local, quien lo atiende; fuera, el juego paga con su emblema de siempre. */
  private hostHere(): TokenId | null { return this.siteDef?.folk && this.level.wing ? this.siteDef.folk.flatMap((f) => tokensOf(f.name))[0]?.id ?? null : null; }
  /** Lo que pasa se apunta en la agenda; lo cumplido paga en el momento. */
  private jot(event: JobEvent) {
    for (const text of estates.note({ zone: this.scenarioId, ...event })) this.callbacks.onToast(text, "good");
    for (const { text, coins } of agenda.note({ zone: this.scenarioId, ...event })) {
      this.coins.add(coins);
      this.callbacks.onToast(`Agenda: ${text}. +${coinsText(coins)}.`, "good");
      audio.sfx("clear", 0.6);
    }
  }
  private payRound(game: string, value: number) {
    const { medal, token, count } = this.purse.award(game, value, this.host);
    if (!medal) return;
    this.jot({ kind: "play", id: game });
    this.enlist("play", game);
    if (count) this.jot({ kind: "token", n: count });
    const points = medal * 5;
    const coins = medal * 3;
    this.coins.add(coins);
    if (this.scenarioId) { this.scenarioPoints += points; this.saveScenarioProgress(); } else this.score += points * 10;
    const suits: Partial<Record<string, string>> = { ...MOVIES, ...SEA_GAMES };
    const prize = medal > 1 && suits[game] ? findSuit(suits[game]!) : undefined;
    if (prize && !wardrobe.owned.has(prize.id)) { wardrobe.gain(prize.id); this.redress(); this.callbacks.onToast(`Traje ${prize.rack === "mar" ? "del mar" : "de película"}: «${prize.label}», ya puesto.`, "good"); }
    this.callbacks.onToast(`${MEDALS[medal]} · ${token ? `+${amount(token, count)} (llevas ${this.purse.of(token)}) · ` : ""}+${this.scenarioId ? points : points * 10} puntos · +${coinsText(coins)}`, "good");
  }
  private shopOptions(name: string): ScenarioDialogueOption[] {
    return [...(name === "Marejada" ? (Object.keys(SEA_GAMES) as Array<keyof typeof SEA_GAMES>).map((id) => ({ id: `mar:${id}`, label: ARCADE_NAMES[id] })) : []), ...(name === "Anya" || (GAMES_HOSTS as readonly string[]).includes(name) ? [{ id: "juegos:", label: "Todos los juegos" }, { id: "juegos:pasaporte", label: "Mi pasaporte de juegos" }] : []), ...this.homeOffers(name), ...tokensOf(name).map((token) => ({ id: `shop:${token.id}`, label: `Canjear ${token.many} (${this.purse.of(token.id)})` }))];
  }
  private chooseShopDialogue(id: string, npc: GameNpc): boolean {
    if (id.startsWith("juegos:")) { this.browseGames(id.slice(7), npc); return true; }
    if (id.startsWith("mar:")) { this.closeScenarioDialogue(); this.playArcade(id.slice(4) as ArcadeId); return true; }
    if (id.startsWith("brigada:")) { this.chooseBrigade(id.slice(8), npc); return true; }
    const { purse } = this;
    const open = (token: TokenId, text: string) => this.openScenarioDialogue(npc, npc.name, text, [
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
      } else if (offer.haul && this.larder.full) open(offer.token, "Traes el bolsillo a reventar. Deja algo en un mantel y vuelve.");
      else if (!purse.buy(offer)) open(offer.token, `Te ${offer.price - purse.of(offer.token) === 1 ? "falta" : "faltan"} ${amount(offer.token, offer.price - purse.of(offer.token))}. No hay prisa, no se lo doy a nadie más.`);
      else {
        audio.sfx("clear", 0.5);
        this.burstConfetti(this.player.x, 1, this.player.z, offer.kind === "treat" ? 14 : 40);
        if (offer.haul) this.larder.grab(offer.haul);
        if (offer.points) { this.scenarioPoints += offer.points; this.saveScenarioProgress(); }
        if (offer.kind === "pin") this.wearPin();
        this.usePerks();
        this.cheer = Math.max(this.cheer, 1.2);
        open(offer.token, offer.points ? `${offer.note} +${offer.points} puntos.` : offer.note);
      }
    } else return false;
    return true;
  }
  // ------------------------------------------------------------- la cabaña
  private house: HomeHouse | null = null;
  /** Mueble en las manos: se mueve con quien juega hasta que se coloca. */
  /** El mueble que se lleva en las manos. `free`: el imán aún puede girarlo; quien lo gira a mano manda. */
  private ghost: { p: Placed; was: Placed | null; mesh: THREE.Group; pad: THREE.Mesh; ok: boolean; free: boolean; grid: DecorGrid; snapped: string; turnedAt?: { x: number; z: number } } | null = null;
  /** Con esto puesto, cada mueble ofrece moverse. */
  private arranging = false;
  /** Lo que un vecino vende para la cabaña: primero materiales, luego muebles. */
  private homeOffers(name: string): ScenarioDialogueOption[] {
    if (!this.scenarioId) return [];
    const mine = tokensOf(name).map((t) => t.id);
    const list: ScenarioDialogueOption[] = name === "Anya" && home.stage !== "home" ? [{ id: "cabin:ask", label: home.stage === "call" ? "¿Querías verme?" : home.stage === "repair" ? "La cabaña: ¿qué falta?" : "La cabaña abandonada" }] : [];
    if (home.stage === "repair") for (const part of home.missing) if (mine.includes(part.token)) list.push({ id: `cabin:buy:${part.id}`, label: `${part.label} · ${amount(part.token, part.price)}` });
    const estate = estateOf(name);
    if (estate && !estates.owns(estate)) list.push({ id: `cabin:estate:${estate.id}`, label: estates.ready(estate) ? `${estate.name}: ¡listo!` : estate.name });
    if (soldBy(DECOR, mine, name).length) list.push({ id: "deco:shop", label: "Muebles para tu casa" });
    if (soldBy(PAPERS, mine, name).length) list.push({ id: "deco:papers", label: "Papel mural" });
    if (name === "Dedal") list.push({ id: "wear:racks", label: "Ver la ropa" });
    if (name === "Pitón") list.push({ id: "wear:bottles", label: "Diseños de extintor" });
    return list;
  }
  /** Diálogo de la propia casa, sin nadie enfrente. */
  private askHome(speaker: string, text: string, options: ScenarioDialogueOption[]) {
    this.openScenarioDialogue(null, speaker, text, options);
    if (this.scenarioDialogue) this.scenarioDialogue.role = "¿Qué hacemos?";
    this.emitHud();
  }
  /** La puerta de la cabaña vieja. */
  private openShack() {
    const { stage, missing } = home;
    const leave = { id: "close", label: "Dejarla estar" };
    if (stage !== "repair") {
      this.askHome("Cabaña abandonada", stage === "call" ? "La puerta no cede. En el buzón hay una nota nueva: «Ven a verme a la casona. Anya»." : `Tablas grises, goteras y un buzón sin cartas. La puerta no cede. Quizá Anya sepa de quién es. Reputación en el bosque: ${home.rep} de ${REP_GOAL}.`, [leave]);
      return;
    }
    if (!missing.length) { this.askHome("Cabaña abandonada", "Está todo: vigas, tejuelas, vidrios y hasta las flores. ¿Manos a la obra?", [{ id: "cabin:fix", label: "¡A repararla!" }, leave]); return; }
    this.askHome("Cabaña abandonada", `Tienes ${PARTS.length - missing.length} de ${PARTS.length} materiales. Toca uno para saber quién lo vende.`, [...missing.map((p) => ({ id: `cabin:part:${p.id}`, label: p.label })), leave]);
  }
  /** La puerta de una propiedad: se entra si es tuya; si no, cuenta qué falta. */
  private openEstate(id: string) {
    const estate = estateById(id);
    if (!estate) return;
    if (estates.owns(estate)) {
      home.from = null;
      this.travel("tent", { id: `estate-${id}`, kind: "lodge", x: 0, z: 0, w: 1, d: 1, h: 1, rot: 0, room: 0, burnable: false, variant: estate.floor });
      return;
    }
    const step = estates.step(estate);
    this.askHome(estate.name, step ? `Cerrada, por ahora. Falta: ${step.text.toLowerCase()}. ${estate.boss} guarda la llave.` : `Cerrada. ${estate.boss} guarda la llave y se la da a quien ayuda en el barrio. Confianza: ${estates.known(estate)} de ${estate.deeds}.`, [{ id: "close", label: "Volveré" }]);
  }
  /** Encargos del mandamás de la zona hasta entregar la llave. */
  private dealEstate(estate: Estate, npc: GameNpc, pay: boolean) {
    const say = (text: string, options: ScenarioDialogueOption[] = [{ id: "close", label: "¡Voy!" }]) => this.openScenarioDialogue(npc, npc.name, text, options);
    if (estates.index(estate) < 0) {
      if (estates.known(estate) < estate.deeds) { say(`Podría haber una casa para ti en ${estate.where}. Pero primero ayuda por aquí: focos, cuidados y juegos cuentan. Llevas ${estates.known(estate)} de ${estate.deeds}.`); return; }
      if (!pay) { say(estate.pitch, [{ id: `cabin:deal:${estate.id}`, label: "¿Qué hay que hacer?" }, { id: "close", label: "Ahora no" }]); return; }
      estates.accept(estate);
      say(estate.steps[0].ask);
      return;
    }
    const step = estates.step(estate);
    if (!step) return;
    const has = step.kind === "tokens" ? this.purse.of(step.token!) : step.kind === "coins" ? this.coins.left : estates.count(estate);
    const purse = step.kind === "tokens" || step.kind === "coins";
    if (has < step.goal) { say(`${step.ask} ${purse ? "Llevas" : "Van"} ${has} de ${step.goal}.`); return; }
    if (purse && !pay) { say(step.ask, [{ id: `cabin:deal:${estate.id}`, label: `Entregar ${step.kind === "tokens" ? amount(step.token!, step.goal) : coinsText(step.goal)}` }, { id: "close", label: "Todavía no" }]); return; }
    if (step.kind === "tokens" && !this.purse.spend(step.token!, step.goal) || step.kind === "coins" && !this.coins.spend(step.goal)) return;
    const last = estates.advance(estate);
    audio.sfx(last ? "rescue" : "clear");
    this.cheer = Math.max(this.cheer, last ? 2 : 1);
    this.burstConfetti(this.player.x, 1.2, this.player.z, last ? 60 : 24);
    this.emitHud();
    if (last) { say(`${step.done} ${estate.keys} Está en ${estate.where}.`, [{ id: "close", label: "¡Gracias!" }]); this.callbacks.onToast(`${estate.name} ya es tuyo.`, "good"); }
    else say(`${step.done} ${estates.step(estate)!.ask}`);
  }
  private chooseHome(id: string, npc: GameNpc | null) {
    const [family, action, arg = "", more = ""] = id.split(":");
    const say = (text: string, options: ScenarioDialogueOption[] | null = null) => this.openScenarioDialogue(npc, npc?.name ?? "Cabaña", text, options);
    if (family === "deco") { if (npc) this.chooseDecor(action, arg, npc); return; }
    if (family === "wear") { if (npc) this.chooseWear(action, arg, npc); return; }
    if (action === "estate" || action === "deal") { const estate = estateById(arg); if (estate && npc) this.dealEstate(estate, npc, action === "deal"); return; }
    if (action === "ask") {
      if (home.stage === "wait") { say(`Fue la primera casa del Centro. Un verano sin cortafuegos, y nadie volvió a cuidarla. No se la dejo a cualquiera: apaga focos, echa una mano en el bosque y hablamos. Llevas ${home.rep} de ${REP_GOAL} de reputación.`); return; }
      if (home.stage === "call") {
        home.asked = true;
        home.store();
        audio.sfx("rescue");
        say("Te he visto apagar, plantar y ayudar. El bosque también. Quiero que la cabaña vieja sea tuya, pero hay que repararla. He repartido la lista entre los vecinos: cada uno te venderá una pieza por sus emblemas. Cuando las tengas todas, ve a la puerta.");
        return;
      }
      say(home.missing.length ? `Faltan ${home.missing.length}: ${home.missing.map((p) => `${p.need} (${TOKENS[p.token].from})`).join(", ")}.` : "¡Lo tienes todo! Ve a la cabaña, que yo miro desde la ventana.");
    } else if (action === "part") {
      const part = PARTS.find((p) => p.id === arg);
      if (part) this.askHome("Cabaña abandonada", `${part.label}: cuesta ${amount(part.token, part.price)} (llevas ${this.purse.of(part.token)}). Pregunta por ${TOKENS[part.token].holders.slice(0, 2).join(" o ")}. Se ganan así: ${TOKENS[part.token].how}`, [{ id: "cabin:back", label: "Ver la lista" }, { id: "close", label: "Voy a por ello" }]);
    } else if (action === "back") this.openShack();
    else if (action === "buy" && npc) {
      const part = home.missing.find((p) => p.id === arg);
      if (!part) return;
      if (!this.purse.spend(part.token, part.price)) { say(`Te faltan ${amount(part.token, part.price - this.purse.of(part.token))}. ${TOKENS[part.token].how}`); return; }
      home.parts.add(part.id);
      home.store();
      audio.sfx("clear", 0.5);
      this.burstConfetti(this.player.x, 1, this.player.z, 24);
      say(`${part.note} ${home.missing.length ? `Te faltan ${home.missing.length} para la cabaña.` : "¡Con esto ya está todo! A la cabaña."}`);
    } else if (action === "fix") this.startWorks();
    else if (action === "win") this.dressWindow(arg, more);
    else if (action === "papers") this.askPaper();
    else if (action === "paper") {
      const floor = this.homeFloor;
      if (floor === null) return;
      if (home.rolls.has(arg)) home.papers.set(floor, arg); else home.papers.delete(floor);
      home.store();
      this.closeScenarioDialogue();
      this.rebuildHome();
      audio.sfx("thud", 0.6);
    }
    else if (action === "take") this.liftPiece(arg);
    else if (action === "more") this.openHomeBox(Number(arg) || 0);
    else if (action === "arrange") { this.closeScenarioDialogue(); this.decorate(!this.arranging); }

    this.actionCooldown = Math.max(this.actionCooldown, 0.25);
  }
  /** Muebles y papel mural: con el emblema de quien vende o, si no tiene, con monedas. */
  private chooseDecor(action: string, arg: string, npc: GameNpc) {
    const mine = tokensOf(npc.name).map((t) => t.id);
    const cost = (d: { token?: TokenId; price: number }) => d.token ? amount(d.token, d.price) : coinsText(d.price);
    const pockets = mine.length ? mine.map((t) => amount(t, this.purse.of(t))).join(" y ") : coinsText(this.coins.left);
    const papers = action === "papers" || action === "roll";
    const list = (text: string) => this.openScenarioDialogue(npc, npc.name, text, [
      ...(papers ? soldBy(PAPERS, mine, npc.name).map((d) => ({ id: `deco:roll:${d.id}`, label: home.rolls.has(d.id) ? `${d.label} · ya es tuyo` : `${d.label} · ${cost(d)}` })) : soldBy(DECOR, mine, npc.name).map((d) => ({ id: `deco:buy:${d.id}`, label: `${d.label} · ${cost(d)}` }))),
      { id: "close", label: "¡Gracias!" },
    ]);
    if (action === "shop" || action === "papers") { list(`${papers ? "Por rollos, y no se despega." : "Todo hecho a mano."} Llevas ${pockets}.${home.stage === "home" || ESTATES.some((e) => estates.owns(e)) ? "" : " Si aún no tienes casa, te lo guardo en la caja de mudanza."}`); return; }
    const piece = papers ? findPaper(arg) : findDecor(arg);
    if (!piece) return;
    if (papers && home.rolls.has(piece.id)) { list(`${piece.label} ya es tuyo. Se cambia desde la caja de mudanza.`); return; }
    const has = piece.token ? this.purse.of(piece.token) : this.coins.left;
    if (!(piece.token ? this.purse.spend(piece.token, piece.price) : this.coins.spend(piece.price))) { list(`Te faltan ${cost({ token: piece.token, price: piece.price - has })}. ${piece.token ? TOKENS[piece.token].how : COIN_HOW}`); return; }
    if (papers) { home.rolls.add(piece.id); home.store(); } else home.gain(piece.id);
    audio.sfx("clear", 0.5);
    this.burstConfetti(this.player.x, 1, this.player.z, 14);
    this.emitHud();
    list(`${piece.label}: hecho. Te espera en la caja de mudanza${home.stage === "home" ? ", junto a la puerta de tu casa" : ". Cuando tengas casa, estará junto a la puerta"}.`);
  }
  /** Ropa de Dedal y botellas de Pitón. */
  private chooseWear(action: string, arg: string, npc: GameNpc) {
    const label = (item: { id: string; label: string; price: number }) => ({ id: `wear:take:${item.id}`, label: wardrobe.owned.has(item.id) ? `${item.label} · ${wardrobe.suit === item.id || wardrobe.bottle === item.id ? "quitar" : "poner"}` : `${item.label} · ${item.price === 0 ? "se gana" : coinsText(item.price)}` });
    const show = (rack: Rack | null, text: string) => this.openScenarioDialogue(npc, npc.name, text, [
      ...(rack ? SUITS.filter((s) => s.rack === rack) : BOTTLES).map(label), ...(rack ? [{ id: "wear:racks", label: "Otra percha" }] : []), { id: "close", label: "¡Gracias!" },
    ]);
    if (action === "racks") { this.openScenarioDialogue(npc, npc.name, `Todo se paga con monedas; llevas ${coinsText(this.coins.left)}. ¿Qué percha miramos?`, [...(Object.keys(RACKS) as Rack[]).map((id) => ({ id: `wear:rack:${id}`, label: RACKS[id].label })), { id: "close", label: "Solo miraba" }]); return; }
    if (action === "rack") { show(arg as Rack, RACKS[arg as Rack].note); return; }
    if (action === "bottles") { show(null, `El dibujo es de adorno. El color no se toca: dice qué fuego apaga. Llevas ${coinsText(this.coins.left)}.`); return; }
    const suit = findSuit(arg);
    const item = suit ?? findBottle(arg);
    if (!item) return;
    const rack = suit?.rack ?? null;
    if (wardrobe.owned.has(item.id)) wardrobe.wear(item.id);
    else if (rack === "amistad") { show(rack, `${item.note} ${item.id === "egresado" ? "Se gana al completar los Primeros pasos, desde Ayuda." : "Lo traen los recuerdos de amistad: conversa con los vecinos en días distintos."}`); return; }
    else if (rack === "cine") { show(rack, `${item.note} Lo regala su película en el Cine Halo, con medalla de plata.`); return; }
    else if (rack === "mar") { show(rack, `${item.note} Se gana en la Playa: buceo, travesía en kayak o cruce a nado, con medalla de plata.`); return; }
    else if (rack === "brigada") { show(rack, `${item.note} Este se gana: pregunta por la brigada en cada zona, o por la Tía Rayuela en la Casa de Juegos.`); return; }
    else if (!this.coins.spend(item.price)) { show(rack, `Te faltan ${coinsText(item.price - this.coins.left)}. ${COIN_HOW}`); return; }
    else { wardrobe.gain(item.id); audio.sfx("clear", 0.5); this.burstConfetti(this.player.x, 1, this.player.z, 24); }
    this.redress();
    this.cheer = Math.max(this.cheer, 1);
    this.emitHud();
    const on = wardrobe.suit === item.id || wardrobe.bottle === item.id;
    show(rack, !on ? "Guardado. Vuelve cuando lo quieras." : suit && ["wood", "chick", "mono"].includes(this.heroId) ? `${item.note} Con ese disfraz no se nota: pruébalo con otro personaje.` : item.note);
  }
  /** De ruina a cabaña: la cámara da la vuelta mientras cada pieza cae en su sitio. */
  private startWorks() {
    const plot = this.level.furniture.find((f) => f.id === "forest-home");
    if (!this.house || !plot || home.missing.length) return;
    this.closeScenarioDialogue();
    home.fixed = true;
    home.store();
    this.house.begin();
    const { x, z } = plot;
    this.player.x = x - 2.4; this.player.z = z + 4; this.player.facing = Math.PI * 0.85; this.player.vx = this.player.vz = 0;
    this.flight = new Flight("home", [], [
      { at: 0, eye: [x - 1.5, 2.2, z + 7.5], look: [x, 0.7, z] }, { at: 0.35, eye: [x + 6.5, 4.4, z + 6], look: [x, 0.8, z] },
      { at: 0.75, eye: [x + 1.5, 6.4, z + 9], look: [x, 1.1, z] }, { at: 1, eye: [x, 2.6, z + 8.4], look: [x, 1.2, z] },
    ]);
    audio.sfx("rescue");
    this.emitHud();
  }
  private tickWorks(from: number, to: number) {
    this.house?.at(to);
    const { x, z } = this.house!.group.position;
    const dust = (n: number, y: number) => { for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2; this.puffs.spawn(x + Math.cos(a) * 1.9, y, z + Math.sin(a) * 1.6, Math.cos(a) * 1.4, rand(0.3, 1.4), Math.sin(a) * 1.4, rand(0.6, 1.2), 0xd8c6a4, 0.3, 0.8, 0.3); } };
    if (Math.floor(to * 5) !== Math.floor(from * 5) && to > 0.8 && to < 4.6) dust(5, rand(0.2, 2.6));
    for (let i = 0; i < PIECE_COUNT; i++) { const at = popAt(i) + 0.4; if (from < at && to >= at) { audio.sfx("thud", 0.9); dust(14, i > 2 ? 2 : 0.3); } }
    const done = popAt(PIECE_COUNT - 1) + 0.6;
    if (from < done && to >= done) { audio.sfx("clear"); for (const s of [-2.4, 0, 2.4]) this.burstConfetti(x + s, 2.4, z + 2, 40); }
    if (to > done) this.cheer = Math.max(this.cheer, 0.2);
  }
  // Por dentro
  private get homeFloor(): HomeFloor | null { const n = this.level.lodge; return this.place === "tent" && HOME_FLOORS.includes(n as HomeFloor) ? n as HomeFloor : null; }
  private homeChoices(): PromptOption[] {
    const floor = this.homeFloor;
    if (floor === null) return [];
    const { player } = this;
    const plan = HOME_PLANS[floor];
    if (this.ghost) {
      const { p, ok, was } = this.ghost;
      const act = (id: string, label: string, name: string, run: () => void): PromptOption => ({ id: `home-ghost-${id}`, kind: "quest", label, name, target: p, run });
      return [
        act("put", ok ? "Dejar aquí" : "Aquí no cabe", "Dejar", () => this.dropPiece()), act("turn", "Girar", "Girar", () => this.turnGhost()),
        ...(was ? [act("back", "Devolver a su sitio", "Devolver", () => this.returnPiece())] : []), act("stow", "Guardar en la caja", "Guardar", () => this.stowPiece()),
      ];
    }
    const near = (p: { x: number; z: number }, r: number) => Math.hypot(p.x - player.x, p.z - player.z) < r;
    const list: PromptOption[] = [];
    for (const s of plan.stairs) if (near(s.stand, 0.75)) list.push({ id: `home-stairs-${s.to}`, kind: "door", label: s.to === HOME_LUX || s.to === HOME_LUX_UP ? s.up ? "Subir a la terraza" : "Bajar al ático" : s.to === HOME_MAIN ? "Planta principal" : s.up ? "Subir al segundo piso" : "Bajar al subterráneo", name: s.up ? "Subir" : "Bajar", target: s, run: () => this.changeFloor(s.to) });
    if (near(plan.box, 1)) list.push({ id: "home-box", kind: "quest", label: "Caja de mudanza", name: "Caja", target: plan.box, run: () => this.openHomeBox() });
    if (!this.arranging && home.placed.some((p) => p.floor === floor) && near(plan.box, 1)) list.push({ id: "home-arrange", kind: "quest", label: "Decorar", name: "Decorar", target: plan.box, run: () => this.decorate(true) });
    for (const win of plan.windows) if (near(win, 1.15)) list.push({ id: `home-window-${win.id}`, kind: "quest", label: "Cambiar la ventana", name: "Ventana", target: win, run: () => this.askWindow(win.id) });
    if (this.arranging) {
      const gap = (f: FurnitureDef) => { const t = Math.abs(Math.sin(f.rot)) > 0.7; return Math.hypot(Math.max(0, Math.abs(player.x - f.x) - (t ? f.d : f.w) / 2), Math.max(0, Math.abs(player.z - f.z) - (t ? f.w : f.d) / 2)); };
      // Sobre una alfombra, lo de encima va primero.
      const far = (f: FurnitureDef) => gap(f) + (f.kind === "homerug" ? 1 : 0);
      for (const item of this.level.furniture.filter((f) => f.kind !== "homefit" && gap(f) < 0.7).sort((a, b) => far(a) - far(b)).slice(0, 2)) {
        const at = Number(item.id.split("-")[2]), placed = home.placed[at];
        if (placed) list.push({ id: `home-move-${at}`, kind: "quest", label: `Mover: ${findDecor(placed.piece)!.label}`, name: "Mover", target: item, run: () => this.liftPiece(placed.piece, placed) });
      }
      if (home.boxed.length && !near(plan.box, 1)) list.push({ id: "home-more", kind: "quest", label: "Sacar otro mueble", name: "Sacar otro", target: player, run: () => this.openHomeBox() });
      list.push({ id: "home-arrange-end", kind: "quest", label: "Terminar de decorar", name: "Terminar", target: player, run: () => this.decorate(false) });
    }
    return list;
  }
  private decorate(on: boolean) {
    this.arranging = on;
    this.callbacks.onToast(on ? "Modo decorar: acércate a un mueble para levantarlo. El imán lo arrima a paredes y vecinos." : "¡Qué bien quedó!", "good");
    audio.sfx("click");
    this.emitHud();
  }
  private changeFloor(to: HomeFloor) {
    if (!this.tent) return;
    home.from = this.homeFloor;
    this.travel("tent", { ...this.tent, variant: to });
  }
  private askPaper() {
    const floor = this.homeFloor;
    if (floor === null) return;
    const now = home.papers.get(floor);
    this.askHome("Papel mural", `Para esta planta. Ahora: ${findPaper(now)?.label.toLowerCase() ?? "la pared de siempre"}.`, [
      ...PAPERS.filter((p) => home.rolls.has(p.id) && p.id !== now).map((p) => ({ id: `cabin:paper:${p.id}`, label: p.label })), ...(now ? [{ id: "cabin:paper:-", label: "La pared de siempre" }] : []), { id: "close", label: "Así está bien" },
    ]);
  }
  private askWindow(id: string) {
    const now = home.windows.get(id) ?? 0;
    this.askHome("Ventana", `Ahora: ${WINDOW_STYLES[now].toLowerCase()}. ¿Cómo la quieres?`, [...WINDOW_STYLES.map((name, i) => ({ id: `cabin:win:${id}:${i}`, label: name })).filter((_, i) => i !== now), { id: "close", label: "Así está bien" }]);
  }
  private dressWindow(id: string, style: string) {
    home.windows.set(id, Number(style) || 0);
    home.store();
    this.closeScenarioDialogue();
    this.rebuildHome();
  }
  private openHomeBox(page = 0) {
    const { boxed } = home;
    const size = 6;
    const slice = boxed.slice(page * size, page * size + size);
    this.askHome("Caja de mudanza", boxed.length ? "¿Qué sacamos? Lo llevas en las manos: el imán lo arrima a la pared y a los demás muebles." : home.placed.length ? "Vacía: todo está puesto. Los vecinos venden más muebles por sus emblemas." : "Vacía, como la casa. Los vecinos venden muebles por sus emblemas: pregúntales.", [
      ...slice.map((d) => ({ id: `cabin:take:${d.id}`, label: home.spare(d.id) > 1 ? `${d.label} ×${home.spare(d.id)}` : d.label })),
      ...(boxed.length > size ? [{ id: `cabin:more:${(page + 1) * size < boxed.length ? page + 1 : 0}`, label: "Ver más" }] : []),
      ...(home.rolls.size ? [{ id: "cabin:papers", label: "Papel mural" }] : []),
      ...(home.placed.length ? [{ id: "cabin:arrange", label: this.arranging ? "Terminar de decorar" : "Decorar: mover muebles" }] : []),
      { id: "close", label: "Cerrar la caja" },
    ]);
  }
  /** Saca un mueble de la caja, o levanta uno ya puesto. */
  private liftPiece(piece: string, was: Placed | null = null) {
    const floor = this.homeFloor;
    const def = findDecor(piece);
    this.closeScenarioDialogue();
    if (floor === null || !def || !was && home.spare(piece) < 1) return;
    this.clearGhost();
    if (was) { home.placed = home.placed.filter((p) => p !== was); this.rebuildHome(); }
    const p: Placed = { piece, floor, x: this.player.x, z: this.player.z, r: was?.r ?? 0 };
    const mesh = new THREE.Group();
    buildFurniture(this.builder, mesh, { id: `home-0-0-${piece}`, kind: def.kind, x: 0, z: 0, w: def.w, d: def.d, h: def.h, rot: 0, room: 0, burnable: false, variant: def.variant ?? 0 }, this.level.seed);
    mesh.rotation.y = p.r * Math.PI / 2;
    const pad = new THREE.Mesh(new THREE.PlaneGeometry(def.w + 0.1, def.d + 0.1), new THREE.MeshBasicMaterial({ color: 0x6fce6a, transparent: true, opacity: 0.45, depthWrite: false }));
    pad.rotation.x = -Math.PI / 2; pad.position.y = 0.05;
    mesh.add(pad);
    this.levelGroup.add(mesh);
    const grid = new DecorGrid(floor);
    this.levelGroup.add(grid.group);
    this.arranging = true;
    // Lo que ya estaba girado se respeta hasta que se acerque a otra pared.
    this.ghost = { p, was, mesh, pad, ok: false, free: true, grid, snapped: "" };
    this.moveGhost(1);
    this.promptChoice = null;
    audio.sfx("pickup");
    this.actionCooldown = 0.35;
    this.emitHud();
  }
  private moveGhost(dt: number) {
    const { ghost, player } = this;
    if (!ghost) return;
    const { p, mesh } = ghost;
    const { w, d } = turned(p);
    const [sx, sz] = [Math.sin(player.facing), Math.cos(player.facing)];
    // Delante de quien lo lleva, con el borde a un paso.
    const reach = 0.5 + Math.min(w / 2 / Math.max(0.01, Math.abs(sx)), d / 2 / Math.max(0.01, Math.abs(sz)));
    const snap = magnet({ ...p, x: player.x + sx * reach, z: player.z + sz * reach }, home.placed, ghost.free, player);
    p.x = snap.x; p.z = snap.z; p.r = snap.r;
    ghost.ok = snap.ok;
    // Al echar a andar, el botón vuelve a ser «Dejar aquí».
    if (ghost.turnedAt && Math.hypot(player.x - ghost.turnedAt.x, player.z - ghost.turnedAt.z) > 0.35) { ghost.turnedAt = undefined; if (this.promptChoice === "home-ghost-turn") this.promptChoice = null; }
    // Un clic al engancharse a algo nuevo, no en cada paso.
    const hook = snap.guides.map((g) => `${g.axis}${g.at.toFixed(2)}`).join();
    if (hook !== ghost.snapped) { if (hook && dt < 1) { audio.sfx("click", 0.35); buzz(6); } ghost.snapped = hook; }
    const ease = 1 - Math.exp(-dt * 16), lift = 0.16 + Math.sin(performance.now() / 260) * 0.025;
    if (dt >= 1) { mesh.position.set(p.x, lift, p.z); mesh.rotation.y = p.r * Math.PI / 2; }
    mesh.position.x += (p.x - mesh.position.x) * ease; mesh.position.z += (p.z - mesh.position.z) * ease; mesh.position.y += (lift - mesh.position.y) * ease;
    mesh.rotation.y = this.angleLerp(mesh.rotation.y, p.r * Math.PI / 2, ease);
    ghost.pad.position.y = 0.055 - mesh.position.y;
    ghost.grid.update(snap, Math.max(w, d) / 2);
    (ghost.pad.material as THREE.MeshBasicMaterial).color.setHex(snap.ok ? 0x6fce6a : 0xe0503f);
  }
  private turnGhost() {
    const { ghost } = this;
    if (!ghost) return;
    ghost.p.r = (ghost.p.r + 1) % 4;
    ghost.free = false;
    ghost.turnedAt = { x: this.player.x, z: this.player.z };
    audio.sfx("thud", 0.5);
    // Girar varias veces seguidas no obliga a volver a elegirlo.
    this.promptChoice = "home-ghost-turn";
    this.actionCooldown = 0.12;
  }
  private returnPiece() {
    const was = this.ghost?.was;
    if (!was) return;
    this.clearGhost();
    home.placed.push(was);
    this.rebuildHome();
    audio.sfx("thud");
  }
  private stowPiece() {
    this.clearGhost();
    home.store();
    audio.sfx("pickup");
    this.callbacks.onToast("Guardado en la caja de mudanza.", "good");
    this.emitHud();
  }
  private dropPiece() {
    const { ghost } = this;
    if (!ghost) return;
    if (!ghost.ok) { audio.sfx("thud", 0.6); this.callbacks.onToast("No cabe: choca con algo o tapa un paso (zonas naranjas).", "info"); return; }
    home.placed.push({ ...ghost.p });
    home.store();
    this.clearGhost();
    this.rebuildHome();
    audio.sfx("thud", 1);
    for (let i = 0; i < 10; i++) { const a = i * 0.63; this.puffs.spawn(ghost.p.x + Math.cos(a) * 0.5, 0.1, ghost.p.z + Math.sin(a) * 0.5, Math.cos(a), 0.5, Math.sin(a), 0.5, 0xe8d8b8, 0.16, 0.5, 0.3); }
  }
  private clearGhost() {
    const { ghost } = this;
    if (!ghost) return;
    this.ghost = null;
    ghost.grid.dispose();
    ghost.pad.geometry.dispose(); (ghost.pad.material as THREE.Material).dispose();
    ghost.mesh.removeFromParent();
  }
  /** Vuelve a montar la planta sin mover a nadie. */
  private rebuildHome() {
    if (this.homeFloor === null || !this.tent) return;
    const { x, z, facing } = this.player;
    this.changePlace("tent", this.tent);
    Object.assign(this.player, { x, z, facing });
    this.updateCamera(0, true);
    this.emitHud();
  }
  private pin: THREE.Group | null = null;
  private wearPin() {
    this.pin?.removeFromParent();
    this.pin = this.purse.pin ? buildPin(this.purse.pin) : null;
    if (this.pin) this.rig.body.add(this.pin);
  }
  /** Lo aprendido con cada vecino. */
  private usePerks() {
    const { purse, larder, field } = this;
    larder.room = purse.has("olla") ? 8 : 6;
    larder.pour = purse.has("zanahoria") ? 2 : 1;
    larder.sap = purse.has("manzana") ? 0.5 : 1;
    field.hush = purse.has("caracol") ? 0.5 : 1;
    field.steady = purse.has("mariquita") ? 0.5 : 1;
  }
  /** Semillas en las botas: una flor cada pocos pasos. */
  private seed = 0;
  private sowSteps(dt: number) {
    if (!this.purse.has("rosa") || !this.bloom || this.place === "tent" || this.place === "cabin") return;
    this.seed += Math.hypot(this.player.vx, this.player.vz) * dt;
    if (this.seed < 2.6) return;
    this.seed = 0;
    this.puffs.spawn(this.player.x, 0.1, this.player.z, rand(-0.2, 0.2), 0.7, rand(-0.2, 0.2), 0.9, 0xf4a6b8, 0.12, 0.3, 0.3);
    this.bloom.sprout(this.player.x - Math.sin(this.player.facing) * 0.4, this.player.z - Math.cos(this.player.facing) * 0.4);
  }

  /** Quien ofrece algo más que charla en las afueras. */
  private talkToLander(npc: GameNpc): boolean {
    // De visita en la cabaña no vienen a trabajar: solo charlan.
    if ((this.level.lodge ?? 0) >= HOME_MAIN) return false;
    const { larder } = this;
    const chat = { id: "wild-chat", label: "Cuéntame algo" };
    const bye = { id: "close", label: "¡Hasta luego!" };
    const open = (text: string, options: ScenarioDialogueOption[]) => { this.openScenarioDialogue(npc, npc.name, text, [...options, ...this.shopOptions(npc.name), chat, bye]); return true; };
    if (npc.name === "Parra" || npc.name === "Corcho") {
      if (larder.bunches !== null) {
        if (larder.bunches < WINE.bunches) return open(WINE.wait, [{ id: "wine-catch", label: "¡Lanza!" }, { id: "wine-buy", label: `Una botella (${WINE.price} puntos)` }]);
        if (larder.full) return open("¡Los racimos! Haz sitio en el bolsillo y te doy la botella.", []);
        larder.bunches = null;
        larder.grab("wine");
        return open(WINE.done, []);
      }
      return open(npc.name === "Corcho" ? this.nextLine("Corcho", WINE.hello) : this.nextLine("wine-hello", WINE.hello), [...(npc.name === "Corcho" ? [{ id: "land-play:pingpong", label: "¡Una de ping-pong!" }] : []), { id: "wine-buy", label: `Una botella (${WINE.price} puntos)` }, { id: "wine-help", label: "Ayudar en la vendimia" }]);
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
    const { larder } = this;
    const say = (text: string) => this.openScenarioDialogue(npc, npc.name, text);
    if (id === "wild-chat") this.openScenarioDialogue(npc, npc.name, this.nextLine(npc.name, npc.lines ?? []), [{ id: "wild-chat", label: "Cuéntame más" }, { id: "close", label: "¡Hasta luego!" }]);
    else if (id === "wine-buy") {
      if (larder.full) say("Traes el bolsillo a reventar. Deja algo en un mantel y vuelve, que la botella no se mueve.");
      else if (this.scenarioPoints < WINE.price) this.openScenarioDialogue(npc, npc.name, WINE.poor, [{ id: "wine-help", label: "Voy a por los racimos" }, { id: "close", label: "Otro día" }]);
      else { this.scenarioPoints -= WINE.price; this.saveScenarioProgress(); larder.grab("wine"); say(this.nextLine("wine-sold", WINE.sold)); }
    } else if (id === "wine-help") { larder.bunches ??= 0; this.openScenarioDialogue(npc, npc.name, WINE.ask, [{ id: "wine-catch", label: "¡Lanza!" }, { id: "close", label: "Ahora no" }]); }
    else if (id === "wine-catch") { this.closeScenarioDialogue(); this.playArcade("grapes"); }
    else if (id === "cook-sandwich") say(larder.grab("sandwich") ? "Tres, bien untados. Y si preguntan los peques, son para una emergencia." : "No te cabe ni una miga más. Deja algo en un mantel y vuelve.");
    else if (id.startsWith("land-play:")) { this.closeScenarioDialogue(); this.playArcade(id.slice(10) as ArcadeId); }
    else if (id === "farm-play") { this.closeScenarioDialogue(); this.playArcade("carrots"); }
    else return false;
    return true;
  }

  /** Todo limpio: Flora comenta la ronda y, si toca, celebra la etapa. */
  private finishRelics() {
    const { relic, save } = this.quests;
    const npc = this.npcs.find((n) => n.id === "flora");
    if (!npc || !relic) return;
    if (this.paidRelic !== relic) { this.paidRelic = relic; this.pay("cobre", 2 + (this.purse.has("cobre") ? 1 : 0)); }
    const tier = tierJustDone(save);
    const more = [{ id: "relic-more", label: "Buscar más" }, { id: "flora-stop", label: "Recuperar el extintor" }];
    if (tier) {
      save.told = tier;
      storeTrail(save);
      this.burstConfetti(npc.x, 1, npc.z, 50);
      this.openScenarioDialogue(npc, npc.name, TIER_DONE[tier - 1], tier === 3 ? [{ id: "flora-wood", label: "¡Gracias, Flora!" }] : more);
      return;
    }
    const kind = relic.found.some((f) => f.kind !== "scrap") ? "statue" : "scrap";
    this.openScenarioDialogue(npc, npc.name, this.nextLine(`relic-${kind}`, RELIC_DONE[kind]), more);
  }

  /** Flora se acerca a despedir la clase. */
  private paidRelic: object | null = null;
  private paidClass: object | null = null;
  private finishClass(level: number) {
    const { garden } = this.quests;
    if (garden && this.paidClass !== garden) { this.paidClass = garden; this.pay("rosa", 3); }
    const npc = this.npcs.find((n) => n.id === "flora");
    if (!npc) { this.quests.stopErrand(); }
    if (!npc) { if (level === 2) this.callbacks.onUnlock("flora"); return; }
    const near = this.nav?.nearestFree(this.player.x + 1.1, this.player.z + 0.5);
    if (near) { npc.x = npc.homeX = near.x; npc.z = npc.homeZ = near.z; }
    this.burstConfetti(npc.x, 1, npc.z, 50);
    audio.sfx("clear");
    this.openScenarioDialogue(npc, npc.name, GARDEN[level].done, level === 2 ? [{ id: "flora-unlock", label: "¡Qué ilusión!" }] : [{ id: "flora-more", label: "Buscar más flores" }, { id: "flora-stop", label: "Recuperar el extintor" }]);
  }

  /** Abre un minijuego con su propio escenario. */
  /** Abre un minijuego desde el terrario o el panel de pruebas, sin exigir compañía. */
  openGame(id: ArcadeId) {
    if (this.demo || this.tutorial || this.arcade) return;
    this.playArcade(id, id === "photo" ? Math.floor(Math.random() * BIRD_KINDS.length) : undefined, true);
  }
  /** Va a un rincón del campamento y empieza lo que allí se hace. */
  visitSpot(kind: CampSpotKind) {
    if (!this.scenarioId || this.site || this.veil.busy) return;
    this.resetInput();
    this.veil.cover("Campamento", () => {
      if (this.disposed || !this.scenarioId) return;
      this.debugCalmCamp();
      const spot = this.camp?.spots.find((s) => s.kind === kind);
      if (!spot) return;
      const at = this.nav?.nearestFree(spot.x, spot.z + 0.9) ?? spot;
      this.player.x = at.x;
      this.player.z = at.z;
      this.updateCamera(0, true);
      this.camp!.start(spot);
      this.emitHud();
    });
  }
  private playArcade(id: ArcadeId, subject?: number, free = false) {
    const pal = this.pal;
    if (!free && GUIDED.includes(id) && pal?.kind !== "lola" && pal?.kind !== "anya") { this.camp?.comment(heroInfo(this.heroId).name, NEED_GUIDE); return; }
    if (this.veil.busy) return;
    this.host = this.site ? this.hostHere() : null;
    this.guide?.end();
    this.resetInput();
    audio.fire(0);
    // Primero se corre el telón; el cambio de escena y de botones ocurre detrás.
    this.veil.cover(ARCADE_NAMES[id], () => this.raiseArcade(id, subject));
  }
  private raiseArcade(id: ArcadeId, subject?: number) {
    const { pal } = this;
    this.arcade?.dispose();
    this.resetInput();
    // Las frases al vuelo del campamento no entran en el minijuego.
    for (const { el } of this.murmurs) el.remove();
    this.murmurs = [];
    const { save } = this.quests;
    this.arcade = openArcade(id, {
      mobile: this.mobile, builder: this.fineBuilder ??= new Builder(this.mobile, true), heroId: this.heroId, heroKind: heroInfo(this.heroId).kind, heroName: heroInfo(this.heroId).name,
      pal: pal ? { name: pal.npc.name, look: pal.npc.rig.look, costume: pal.kind === "fox" ? (this.who === "fox" ? undefined : "overol") : "campero" } : this.buddy ? { name: this.buddy.name, look: this.buddy.rig.look } : null,
      best: save.best,
      keep: (key, value, low) => { this.payRound(key, value); return keepBest(save, key, value, low); },
      sfx: (name, volume) => audio.sfx(name, volume),
      nature: (name, volume) => audio.nature(name, volume),
      bell: () => audio.office("bowl", 1),
      buzz: (pattern) => { buzz(pattern); },
      speak: (ch) => this.speak(ch),
      fx: (name, volume) => audio.action(name, volume),
      subject,
      mode: modeOf(id, bindings.games, this.gyroOn),
      cook: this.scenarioId === "cocina" ? "Canela" : undefined,
      coins: this.coins,
      travel: (station) => { if (station !== this.scenarioId) this.lessonDone("metro"); this.metroOut(station); },
      shot: (scene, camera, half, species) => this.callbacks.onPhoto({ shot: this.grab(scene, camera, half), caption: BIRD_KINDS[species].name, place: "Aves de Chile", species }),
      zone: this.scenarioId ?? undefined,
      flora: this.who !== "flora" && this.npcs.some((n) => n.id === "flora" && Math.hypot(n.x - this.player.x, n.z - this.player.z) < 9),
      crowd: id === "piano" ? this.npcs.filter((n) => n.name && n.rig.look && Math.hypot(n.x - this.player.x, n.z - this.player.z) < 16).sort((a, b) => Math.hypot(a.x - this.player.x, a.z - this.player.z) - Math.hypot(b.x - this.player.x, b.z - this.player.z)).slice(0, 4).map((n) => ({ name: n.name, look: n.rig.look })) : undefined,
      music: { key: (midi, seconds, loud, pan) => audio.pianoNote(midi, seconds, loud, pan), sing: (midi, seconds, who, loud) => audio.singNote(midi, seconds, who, loud), hush: (on) => audio.hush(on), warm: (midis) => audio.pianoWarm(midis) },
      reward: (game, count) => {
        if (game === "carrots") this.larder.harvest(count);
        else if (game === "grapes") this.larder.vintage(count);
        else if (game === "photo") { this.photoTaken(); this.pay("caracol", 2); }
      },
    });
    this.subject = subject;
    this.syncMotion();
    this.arcade.resize(this.viewW / this.viewH);
    this.renderer.compile(this.arcade.scene, this.arcade.camera);
    this.emitHud();
  }
  private subject: number | undefined;
  /** Curvas más lisas para los minijuegos, que se ven de cerca. */
  private fineBuilder: Builder | null = null;
  private warming = true;
  /** Foto al álbum. Las etapas se celebran al volver con Lola o Anya. */
  private photoTaken() {
    const tier = this.field.snap();
    const { size } = this.field.save.birds;
    if (tier) this.callbacks.onToast(`¡${PHOTO_TIERS[tier - 1]} aves en el álbum! Cuéntaselo a Lola o a Anya.`, "good");
    else this.callbacks.onToast(`Álbum de aves: ${size} de ${PHOTO_TIERS[2]}.`, "good");
  }
  /** Lola y Anya comparten el mismo álbum. */
  private photoOption(): ScenarioDialogueOption[] {
    return this.place === "camp" && this.level.brooks ? [{ id: "photo-menu", label: this.field.photo ? "Las fotos" : "Fotografiar aves" }] : [];
  }
  private choosePhotoDialogue(id: string, npc: GameNpc): boolean {
    const { field } = this;
    const by = npc.name === "Anya" ? "Anya" as const : "Lola" as const;
    const lines = PHOTO_LINES[by];
    const say = (text: string, options: ScenarioDialogueOption[] | null = null) => this.openScenarioDialogue(npc, npc.name, text, options);
    if (id === "photo-menu") {
      const tier = field.tierJustDone;
      const { size } = field.save.birds;
      if (tier) {
        field.celebrate();
        say(lines.tiers[tier - 1], tier === 3 ? [{ id: "photo-suit", label: "¡Gracias!" }] : [{ id: "photo-go", label: "¡A por la siguiente!" }, { id: "close", label: "Luego sigo" }]);
      } else if (field.photo) say("La señal te lleva hasta ella. Al llegar, pasos cortos y mucha calma.", [{ id: "close", label: "¡Voy!" }, { id: "photo-stop", label: "Dejarlo por hoy" }]);
      else say(size >= PHOTO_TIERS[2] ? this.nextLine("photo-again", PHOTO_AGAIN) : size ? `Llevamos ${size} de ${PHOTO_TIERS[2]}. ¿Seguimos?` : lines.ask, [{ id: "photo-go", label: "¡Vamos!" }, { id: "close", label: "Ahora no" }]);
    } else if (id === "photo-go") { field.stop(); field.startPhotos(by, this.player); say(lines.go); }
    else if (id === "photo-stop") { field.stop(); say("Las aves no se van a ninguna parte. Bueno, sí. Pero vuelven."); }
    else if (id === "photo-suit") { this.closeScenarioDialogue(); this.callbacks.onUnlock("chick"); }
    else return false;
    return true;
  }
  /** Caléndula: el rescate, sus motivos y los consejos de siempre. */
  private chooseRescueDialogue(id: string, npc: GameNpc): boolean {
    const { field } = this;
    const say = (text: string, options: ScenarioDialogueOption[] | null = null) => this.openScenarioDialogue(npc, npc.name, text, options);
    const go = [{ id: "bug-go", label: "¡Vamos!" }, { id: "bug-why", label: "¿Por qué lo haces?" }, { id: "close", label: "Ahora no" }];
    if (id === "bug-ask") say(CALENDULA.ask, go);
    else if (id === "bug-why") say(this.nextLine("bug-why", CALENDULA.why), go);
    else if (id === "bug-go") { field.stop(); field.startRescue(this.player); say(RESCUE_TALK(field.rescue!.bug)); }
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
    const text = tips[this.scenarioTipIndex % tips.length];
    this.scenarioTipIndex += 1;
    return text;
  }

  private closeArcade() {
    if (!this.arcade || this.veil.busy) return;
    this.veil.cover(null, () => {
      const game = this.arcade?.id;
      this.arcade?.dispose();
      this.arcade = null;
      const { best } = this.quests.save;
      for (const [games, prize] of [[GAS_GAMES, "chispita"], [KITCHEN_GAMES, "canela"], [DATA_GAMES, "tronco"], [FOUNDRY_GAMES, "felipe"]] as const)
        if (game && games.includes(game) && games.every((id) => best[id] !== undefined && medal(id, best[id]) > 0)) this.callbacks.onUnlock(prize);
      this.syncMotion();
      this.actionCooldown = 0.45;
      this.resetInput();
      this.emitHud();
    });
  }
  private updateArcade(dt: number) {
    this.pollGamepad(dt);
    const game = this.arcade;
    if (!game) return;
    if (this.interactQueued) { this.interactQueued = false; game.tap(); }
    // Quien anda y mira a la vez necesita cada palanca por su lado.
    const move = game.id === "water" ? this.readInput() : game.twin ? this.twinInput() : this.aimInput();
    const { pressedKeys: k } = this;
    const arrows = game.twin ? { x: Number(k.has("ArrowRight")) - Number(k.has("ArrowLeft")), y: Number(k.has("ArrowDown")) - Number(k.has("ArrowUp")) } : { x: 0, y: 0 };
    game.input.look.x = this.pad.look.x * bindings.padSpeed + arrows.x;
    game.input.look.y = this.pad.look.y * bindings.padSpeed + arrows.y;
    game.input.move.x = move.x;
    game.input.move.y = move.y;
    this.steerGame(game, dt);
    const steps = Math.max(1, Math.ceil(dt / MAX_STEP));
    for (let i = 0; i < steps; i++) game.update(dt / steps);
    if (!game.over && this.ladder?.game === game) { const won = this.ladder.steps.step(tallyOf(game)); if (won) game.praise(won.text, won.level); }
    if (game.again) this.playArcade(game.id, this.subject, true);
  }

  private inMeadow = false;
  /** Quien juega está en la Pradera, al sur del arroyo. */
  private get onMeadow() { return this.place === "camp" && !!this.level.meadow && inMeadow(this.player.z); }
  /** Cada zona, su música. */
  private nook: FolkTheme | null = null;
  /** Folclor pop en los rincones con nombre, solo con todo en calma. */
  private nookTheme(): FolkTheme | null {
    const open = this.place === "camp" || this.place === "site" && !!this.level.outside;
    const quiet = open && !this.scenarioWaveActive && !this.level.wing;
    return (this.nook = quiet ? nookAt(this.scenarioId!, this.place === "camp" ? [...LANDMARKS, ...MEADOW_MARKS] : this.siteDef?.out?.marks ?? [], this.player, this.nook) : null);
  }
  private zoneTheme(): MusicTheme {
    if (this.demo || this.tutorial) return "main";
    if (this.scenarioId) { const nook = this.nookTheme(); if (nook) return nook; }
    if (!this.scenarioId) return ({ classic: "main", corporate: "corporate", executive: "executive" } as const)[eraOf(this.floor)];
    const place = this.place === "tent" ? this.tentFrom : this.place;
    if (place === "ancient") return "ancient";
    if (place === "site") return this.scenarioId === "forest" ? "road" : this.scenarioId;
    // El prado del oeste también es pradera. Se sale con margen, para que la música no baile en el borde.
    const { x, z } = this.player;
    const edge = this.inMeadow ? 4 : 0;
    this.inMeadow = this.place === "camp" && !this.scenarioWaveActive && (z > MEADOW_Z - edge || x < -33 + edge && z > -6 - edge && z < 31 + edge);
    return this.inMeadow ? "meadow" : "forest";
  }

  private ladder: { game: Arcade; steps: Ladder } | null = null;
  private ladderHud(game: Arcade) {
    if (this.ladder?.game !== game) this.ladder = { game, steps: new Ladder(game.id, this.quests.save.best[game.id]) };
    return this.ladder.steps;
  }
  /** El minijuego, con flechas en pantalla si se mueve algo y una línea de cómo se juega al empezar. */
  private arcadeHud(game: Arcade): ActivityHud {
    const hud = game.hud(), { group, tall, how } = GAME_CONTROLS[game.id];
    const free = !hud.stick && !hud.twin && !hud.dual && !hud.split && !game.over;
    const ladder = this.ladderHud(game), tally = tallyOf(game);
    const shown = { ...hud, ladder: game.over || tally === null || hud.ladder === null ? null : ladder.hud(), hint: (game.over && tally !== null ? ladder.almost(tally) : null) ?? hud.hint ?? (!game.over && game.time < 7 ? how : null), dirs: free && group === "move" ? tall ? "xy" as const : "x" as const : free && group === "look" ? "xy" as const : null };
    const grip = GRIPS[game.id];
    if (!grip || game.over) return shown;
    const { hands, icon } = grip;
    if (this.mobile && (hands === "finger" || hands === "drag")) shown.dirs = null;
    if (this.mobile && hands === "finger") shown.action = null;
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
    else if (this.lean) {
      this.lean.step(dt);
      input.move.x += this.lean.at.x;
      if (GAME_CONTROLS[id].tall) input.move.y += this.lean.at.y;
    }
    input.move.x = clamp(input.move.x, -1, 1);
    input.move.y = clamp(input.move.y, -1, 1);
  }

  /** Lo que se cuenta de las pruebas: a Tronco, para publicarlas; a Lola, para celebrarlo. */
  private proofOptions(name: string): ScenarioDialogueOption[] {
    const { proofs } = this;
    if (name === "Lola") return proofs.stage === 1 ? [{ id: "proofs:lola", label: "¡El bosque está a salvo!" }] : [];
    if (name !== "Tronco" || this.scenarioId !== "servidores") return [];
    if (proofs.stage) return [{ id: "proofs:after", label: "¿Qué fue de las pruebas?" }];
    return [proofs.full ? { id: "proofs:give", label: "Entregar las cinco pruebas" } : { id: "proofs:ask", label: `Pruebas contra Nube Oscura (${proofs.found.size} de 5)` }];
  }
  private chooseProofs(id: string, npc: GameNpc) {
    const { proofs } = this;
    const say = (text: string) => this.openScenarioDialogue(npc, npc.name, text);
    if (id === "ask") say(`${proofs.found.size ? "Vas bien. " : "Nube Oscura quiere talar el Forestal para poner otro centro como este. Con cinco pruebas, no podrá. "}${proofs.missing?.hint ?? ""}`);
    else if (id === "give" && proofs.full && !proofs.stage) { proofs.tell(1); this.cheer = 2; audio.sfx("clear"); say(PROOF_TALK.give); this.pay("chip", 6); }
    else if (id === "lola" && proofs.stage === 1) { proofs.tell(2); this.cheer = 2; audio.sfx("rescue"); say(PROOF_TALK.lola); this.pay("caracol", 6); for (const p of [npc, this.party?.at]) if (p) this.burstConfetti(p.x, 1.4, p.z, 70); }
    else say(PROOF_TALK.after);
  }

  private openLolaMenu(npc: GameNpc) {
    const following = this.mate === "lola";
    this.openScenarioDialogue(npc, npc.name, following ? this.nextLine("lola-with", LOLA_WITH) : this.nextLine("lola-hello", LOLA_HELLO), [
      ...this.proofOptions("Lola"),
      ...(following && this.onMeadow ? [{ id: "mate-play", label: "¿Jugamos?" }] : []), ...this.photoOption(), { id: "nature-menu", label: "Cuéntame algo" }, { id: "mate-life", label: "¿Y tú, qué tal?" }, ...this.shopOptions("Lola"),
      following ? { id: "mate-bye", label: "Despedir" } : { id: "mate-join", label: "Acompáñame" },
      { id: "close", label: "Nada" },
    ]);
  }

  private openAnyaMenu(npc: GameNpc) {
    if (this.mate === "anya") {
      this.openScenarioDialogue(npc, npc.name, this.nextLine("anya-with", ANYA_WITH), [
        ...(this.onMeadow ? [{ id: "mate-play", label: "¿Jugamos?" }] : [{ id: "fox-tip", label: "Un consejo" }]), ...this.photoOption(), { id: "nature-menu", label: "Háblame del bosque" }, { id: "mate-life", label: "¿Y tú, qué tal?" },
        { id: "mate-bye", label: "Despedir" }, { id: "close", label: "Nada" },
      ]);
      return;
    }
    const rival = this.who === "fox" ? "Momo, que hoy va de Nickolai" : "Nickolai";
    this.openScenarioDialogue(npc, npc.name, this.talkCounts.has("anya")
      ? "¿Qué va a ser? El té está caliente y el cronómetro también."
      : `Bienvenido a la casona. Soy Anya, la Líder Campista. Tengo un desafío para ti: una carrera contra ${rival}. ¿Te atreves?`, [
      { id: "anya-duel", label: "El desafío" },
      { id: "anya-chat", label: "Hablar" },
      ...this.shopOptions("Anya"),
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
      const turn = this.talkCounts.get(id) ?? 0;
      this.talkCounts.set(id, turn + 1);
      const topics: NatureTopic[] = theme === "animales" ? ["bichos", "aves", "peces"] : theme === "arboles" ? ["arboles", "flores"] : [theme as NatureTopic];
      this.openScenarioDialogue(npc, npc.name, this.guide?.line(topics[turn % topics.length]) ?? "Salgamos fuera y te lo enseño.", [
        { id, label: "Cuéntame más" }, { id: "nature-menu", label: "Otro tema" }, { id: "close", label: "¡Qué interesante!" },
      ]);
    } else if (id === "mate-life") {
      this.openScenarioDialogue(npc, npc.name, this.nextLine(`${npc.name}-life`, lola ? PERSONAL.Lola : ANYA_LIFE), [
        { id: "mate-life", label: "Cuéntame más" }, { id: "mate-menu", label: "Volver" }, { id: "close", label: "¡Hasta luego!" },
      ]);
    } else if (id === "mate-join") {
      // Anya solo deja la casona por su hermano.
      if (anya && this.who !== "fox") { this.openScenarioDialogue(npc, npc.name, this.nextLine("anya-no", ANYA_NO)); return true; }
      this.setMate(anya ? "anya" : "lola");
      this.openScenarioDialogue(npc, npc.name, anya ? this.nextLine("anya-yes", ANYA_YES) : this.nextLine("lola-join", LOLA_JOIN));
    } else if (id === "mate-bye") {
      // Se despide primero: Anya desaparece camino de la casona.
      const text = anya ? this.nextLine("anya-leave", ANYA_LEAVE) : this.nextLine("lola-leave", LOLA_LEAVE);
      this.setMate(null);
      this.openScenarioDialogue(this.npcs.includes(npc) ? npc : null, npc.name, text);
    } else if (id === "fox-menu") this.openFoxMenu(npc);
    else if (id === "fox-tip") {
      // Un comentario personal cada tres consejos.
      const turn = this.talkCounts.get("fox-turn") ?? 0;
      this.talkCounts.set("fox-turn", turn + 1);
      this.openScenarioDialogue(npc, npc.name, turn % 4 === 3 ? this.who === "fox" ? this.nextLine("cosplay-chat", COSPLAY_CHAT) : this.nextLine("fox-chat", [...FOX_LIFE, ...FOX_CHAT]) : this.nextLine("fox-tips", FOX_TIPS), again);
    } else if (id === "fox-help") {
      this.setMate("fox");
      this.openScenarioDialogue(npc, npc.name, this.nextLine("fox-join", [
        "Hecho. Tú marca el foco y yo lo remato. Y si veo un conejo temblando, me encargo.",
        "Vamos. Pero quédate a dos metros del fuego, que luego la bronca me la llevo yo.",
      ]));
    } else if (id === "fox-bye") {
      this.setMate(null);
      this.openScenarioDialogue(npc, npc.name, this.nextLine("fox-leave", [
        "Como quieras. Estaré por el centro, haciéndome el interesante.",
        "Buen trabajo ahí fuera. Si huele a humo, silba.",
      ]));
    } else if (id === "anya-menu") this.openAnyaMenu(npc);
    else if (id === "anya-chat") {
      this.openScenarioDialogue(npc, npc.name, this.nextLine("anya-chat", [...ANYA_LIFE, ...ANYA_CHAT]), [
        { id: "anya-chat", label: "Cuéntame más" }, { id: "anya-menu", label: "Volver" }, { id: "close", label: "¡Hasta luego!" },
      ]);
    } else if (id === "anya-duel") {
      this.openScenarioDialogue(npc, npc.name, "Gana quien complete antes sus focos y sus conejos calmados. Sin empujones y sin reloj. ¿Qué dificultad quieres?", [
        ...DUEL_LEVELS.map((level) => ({ id: `duel:${level.id}`, label: `${level.name} · ${level.fires} focos y ${level.rabbits} conejos` })),
        { id: "anya-menu", label: "Mejor luego" },
      ]);
    } else if (id.startsWith("duel:")) {
      const level = DUEL_LEVELS.find((item) => item.id === id.slice(5));
      if (!level) return false;
      this.openScenarioDialogue(npc, npc.name, `${level.fires} focos y ${level.rabbits} conejos. Os espero fuera con el silbato. ¿Preparado?`, [
        { id: `duelgo:${level.id}`, label: "¡Vamos allá!" }, { id: "anya-duel", label: "Cambiar dificultad" },
      ]);
    } else if (id.startsWith("duelgo:")) {
      const level = DUEL_LEVELS.find((item) => item.id === id.slice(7));
      if (level) this.startDuel(level);
    } else return false;
    return true;
  }

  // ------------------------------------------------------------- casona y desafío
  /** Fuera de la Pradera hace falta el extintor. */
  private leaveErrand() {
    if (!this.quests.errand) return;
    if (this.quests.errand.armed) this.callbacks.onToast(GARDEN_LEFT, "good");
    this.quests.stopErrand();
  }

  /** Cambia entre el campamento y la casona sin perder puntos, mejoras ni compañía. */
  private changePlace(place: Place, tent: FurnitureDef | null = null, wing: string | null = null) {
    const id = this.scenarioId;
    if (!id) return;
    const keep = {
      points: this.scenarioPoints, upgrade: this.scenarioUpgrade, wave: this.scenarioWave, calmed: this.scenarioCalmed,
      elapsed: this.elapsed, type: this.extinguisherType,
    };
    const from = this.place;
    const oldWing = this.level.wing ?? null;
    this.resetInput();
    if (place !== "camp" && place !== "tent") this.leaveErrand();
    // De dónde se sale: la puerta de la casona o la de la carpa.
    const left = this.tent;
    const inside = tent && tent.kind !== "lodge" ? tentTheme(tent, this.level) : null;
    this.buildLevel(0, false, tent?.kind === "lodge" ? { ...generateLodgeLevel(tent.variant), scenario: id } : inside ? generateTentLevel(inside) : place === "cabin" ? generateCabinLevel() : place === "ancient" ? generateAncientLevel() : generateScenarioLevel(id, wing), false, id, place);
    this.tent = tent;
    if (tent && from !== "tent") { this.tentFrom = from; this.tentWing = oldWing; }
    this.scenarioPoints = keep.points;
    this.scenarioUpgrade = keep.upgrade;
    this.scenarioWave = keep.wave;
    this.scenarioCalmed = keep.calmed;
    this.elapsed = keep.elapsed;
    this.extinguisherType = keep.type;
    this.rig.setExtinguisher(keep.type);
    audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[keep.type]);
    // Bajo techo quien acompaña espera en la puerta; al aire libre viene contigo.
    const step = (x: number, z: number, facing: number) => {
      this.player.x = x;
      this.player.z = z;
      this.player.facing = facing;
      this.viewCam.reset(facing);
      const { pal } = this;
      const near = pal && this.nav?.nearestFree(x + 1.2, z + 0.5 * Math.cos(facing));
      if (near) { pal.npc.x = near.x; pal.npc.z = near.z; pal.npc.facing = facing; }
    };
    if (place === "site") {
      // De una sala se sale justo delante de su puerta; al entrar, el umbral queda a la espalda.
      const indoors = isHome(oldWing) || isUpper(oldWing) || !!wing && !!oldWing && this.level.doors?.some((d) => d.to === oldWing);
      const own = left && ESTATES.find((e) => `estate-${e.id}` === left.id);
      const door = this.level.doors?.find((d) => d.to === (own ? `home:${own.id}` : wing && !indoors ? null : oldWing));
      if (door) step(door.x, door.z + (own || indoors && wing ? 0.5 : wing ? -1.3 : 1.1), wing && !own && !indoors ? Math.PI : 0);
    } else if (place === "camp" && from === "ancient") step(TRAIL_RING.x, TRAIL_RING.z - 1.7, Math.PI);
    else if (place === "ancient") {
      step(this.level.playerStart.x, this.level.playerStart.z, 0);
      if (!this.ancientSeen) this.flight = new Flight("ancient");
      this.ancientSeen = true;
    } else if (place === "camp") {
      const door = left ? { x: left.x + Math.sin(left.rot) * (left.d / 2 - 0.2), z: left.z + Math.cos(left.rot) * (left.d / 2 - 0.2) } : this.cabinDoor()!;
      this.player.x = door.x + (left ? Math.sin(left.rot) * 1.2 : 0);
      this.player.z = door.z + (left ? Math.cos(left.rot) * 1.2 : 1.2);
      this.player.facing = left?.rot ?? 0;
      if (this.pal) {
        this.pal.npc.x = door.x + 1.3;
        this.pal.npc.z = door.z + 1.5;
      }
    } else this.player.facing = Math.PI;
    this.actionCooldown = 0.6;
    // El aro se cruza con un destello; lo demás, con un parpadeo.
    const ring = place === "ancient" || from === "ancient";
    if (ring) audio.office("bowl", 0.8);
    else audio.sfx("thud");
    this.runFade(ring);
    this.updateCamera(0, true);
    if (place === "site" && wing && !isHome(wing)) { if (!isUpper(wing)) this.jot({ kind: "venue", id: wing }); this.enlist("venue", wing); }
    this.emitHud();
  }

  /** Entrar o salir de un sitio: el telón tapa el montaje. El aro conserva su destello. */
  private travel(place: Place, tent: FurnitureDef | null = null, sleep = false, wing: string | null = null) {
    if (this.veil.busy) return;
    if (place === "ancient" || this.place === "ancient") { this.changePlace(place, tent); return; }
    const title = place === "site" ? wing ? siteOf(this.scenarioId, wing)?.name ?? "" : getScenario(this.scenarioId!)?.name ?? "" : tent?.kind === "lodge" ? lodgeName(tent.variant) : tent ? tentName(tent, this.level) : place === "cabin" ? "Casona" : "Campamento";
    this.resetInput();
    this.veil.cover(title, () => { if (this.disposed || !this.scenarioId) return; this.changePlace(place, tent, wing); if (sleep) this.office?.turnIn(); });
  }

  private cabinDoor(): { x: number; z: number } | null {
    if (this.place === "ancient") return null;
    if (this.place === "tent" && this.level.lodge !== undefined && !isEntry(this.level.lodge)) return null;
    if (this.place === "tent") return this.level.lodge === undefined ? TENT_DOOR : { x: 0, z: this.level.depth / 2 - 0.2 };
    if (this.place === "cabin") return CABIN_DOOR;
    const cabin = this.level.furniture.find((f) => f.kind === "cabin");
    return cabin ? { x: cabin.x, z: cabin.z + cabin.d / 2 + 0.05 } : null;
  }

  /** El aro de piedra, entre la Pradera y el bosque antiguo. */
  private passages(): Array<{ x: number; z: number; label: string; to: Place; wing?: string | null }> {
    if (this.place === "site") return (this.level.doors ?? []).map(({ x, z, label, to }) => ({ x, z, label, to: "site" as const, wing: to }));
    if (this.place === "camp") return this.level.meadow ? [{ x: TRAIL_RING.x, z: TRAIL_RING.z - 0.3, label: "Atravesar el aro", to: "ancient" }] : [];
    return this.place === "ancient" ? [{ x: ANCIENT_RING.x, z: ANCIENT_RING.z + 0.3, label: "Volver a la Pradera", to: "camp" }] : [];
  }

  private startDuel(level: DuelLevel) {
    this.setMate(null);
    this.changePlace("camp");
    const fox = this.fox;
    if (!fox) return;
    this.player.x = -0.9;
    this.player.z = 3.6;
    fox.npc.x = 0.9;
    fox.npc.z = 3.6;
    this.player.facing = fox.npc.facing = Math.PI * 0.25;
    fox.ally.setMode("rival", level.skill);
    this.score = 0;
    this.duel = { level, me: { fires: 0, rabbits: 0 }, them: { fires: 0, rabbits: 0 }, countdown: 3.6, time: 0, spawn: 0 };
    this.scenarioWaveActive = true;
    this.scenarioIntensity = 1.5;
    this.scenarioTick = -1;
    this.updateCamera(0, true);
    this.emitHud();
  }

  private updateDuel(dt: number) {
    const duel = this.duel;
    const def = this.scenarioId ? getScenario(this.scenarioId) : undefined;
    if (!duel || !def) return;
    if (duel.countdown > 0) {
      const before = Math.ceil(duel.countdown);
      duel.countdown = Math.max(0, duel.countdown - dt);
      const now = Math.ceil(duel.countdown);
      if (now !== before) audio.sfx(now > 0 ? "thud" : "clear");
      return;
    }
    duel.time += dt;
    // Siempre hay focos y conejos de sobra para los dos.
    duel.spawn -= dt;
    if (duel.spawn <= 0 && this.fires.length < 6) {
      this.spawnScenarioFire();
      duel.spawn = 0.55;
    }
    this.scenarioRabbitTimer -= dt;
    if (this.scenarioRabbitTimer <= 0 && this.npcs.filter((n) => !n.role).length < def.maxRabbits) {
      this.spawnScenarioRabbit(def);
      this.scenarioRabbitTimer = 2.5;
    }
    const done = (side: { fires: number; rabbits: number }) => side.fires >= duel.level.fires && side.rabbits >= duel.level.rabbits;
    if (done(duel.me)) this.finishDuel(true);
    else if (done(duel.them)) this.finishDuel(false);
  }

  private finishDuel(won: boolean) {
    const duel = this.duel;
    if (!duel) return;
    const rival = this.fox?.npc.name ?? "Nickolai";
    const reward = won ? duel.level.reward : 0;
    this.scenarioPoints += reward;
    this.saveScenarioProgress();
    this.duel = null;
    this.scenarioWaveActive = false;
    for (const fire of this.fires) {
      fire.dying = 0.5;
      this.dyingFires.push(fire);
    }
    this.fires = [];
    this.fox?.ally.setMode("roam");
    this.resetInput();
    this.cheer = won ? 2.5 : 0;
    if (won) this.burstConfetti(this.player.x, 1.2, this.player.z, 60);
    audio.sfx(won ? "clear" : "gameover");
    this.paused = true;
    this.callbacks.onDuelEnd({
      won, levelId: duel.level.id, level: duel.level.name, rival, time: duel.time,
      fires: duel.level.fires, rabbits: duel.level.rabbits, me: duel.me, them: duel.them, reward,
    });
    this.emitHud();
  }

  /** Cierra el resultado y sigue en el campamento. */
  continueCamp() {
    if (!this.scenarioId) return;
    this.paused = false;
    this.resetInput();
    this.actionCooldown = 0.5;
    this.pacer.reset(performance.now());
    // Si acaba de convertirse en Nickolai, Momo se pone el disfraz y toma el relevo.
    if (this.who === "fox" && this.fox?.npc.name === "Nickolai") this.changePlace("camp");
    this.emitHud();
  }

  /** Repite el último desafío o lanza otro directamente. */
  rematch(levelId: string) {
    const level = DUEL_LEVELS.find((item) => item.id === levelId);
    if (!level || !this.scenarioId) return;
    this.paused = false;
    this.pacer.reset(performance.now());
    this.startDuel(level);
  }

  /** Hablar con un conejo del centro o del campamento. */
  /** «¿Y si…?»: lo que esa persona sabe enseñar. */
  private lessonOption(name: string) {
    const lesson = lessonOf(plainName(name), !this.site);
    return lesson ? [{ id: `learn:${lesson.guide}:0`, label: GUIDES[lesson.guide].ask }] : [];
  }
  /** Una guía paso a paso y su pregunta. La primera vez que se acierta, monedas. */
  private teach(npc: GameNpc, optionId: string) {
    const [, id, at] = optionId.split(":") as [string, GuideId, string];
    const guide = GUIDES[id];
    if (!guide) return;
    const bye = { id: "close", label: "¡Gracias!" };
    const say = (text: string, options: Array<{ id: string; label: string }>) => this.openScenarioDialogue(npc, npc.name, text, options);
    if (at === "ask") { say(guide.quiz, answers(id).map(({ ok, label }) => ({ id: `learn:${id}:${ok ? "yes" : "no"}`, label }))); return; }
    if (at === "no") { say(`Casi. ${guide.why}`, [{ id: `learn:${id}:ask`, label: "A ver, otra vez" }, bye]); return; }
    if (at === "yes") {
      const first = learn(id), known = learnt().size, total = Object.keys(GUIDES).length;
      audio.sfx("clear", 0.7);
      this.cheer = Math.max(this.cheer, 1.6);
      if (first) { this.coins.add(4); this.callbacks.onToast(`Aprendiste: ${guide.title}. ${known} de ${total} guías. +${coinsText(4)}.`, "good"); }
      say(`¡Eso es! ${guide.why}`, [bye]);
      return;
    }
    const step = Number(at) || 0;
    const open = step === 0 ? `${lessonOf(plainName(npc.name), !this.site)?.open ?? "Te cuento."} ` : "";
    say(open + guide.steps[step], [step + 1 < guide.steps.length ? { id: `learn:${id}:${step + 1}`, label: "¿Y después?" } : { id: `learn:${id}:ask`, label: "Ponme a prueba" }, { id: "close", label: "Otro día sigo" }]);
  }

  private talkToScenarioRabbit(npc: GameNpc) {
    this.actionCooldown = 0.4;
    this.resetInput();
    const def = this.scenarioId ? getScenario(this.scenarioId) : undefined;
    if (!def) return;
    npc.vx = 0;
    npc.vz = 0;

    if (npc.id === "flora") { this.talkToFlora(npc); return; }
    if (npc.id === "brigada") { this.openBrigade(npc); return; }
    if (npc.name === "Encino") { this.talkToRanger(npc); return; }
    if (npc.role === "paseante" && this.talkToLander(npc)) return;
    // En los mapas de trabajo tienen encargos, juegos y tienda: van más abajo.
    if (npc.role === "paseante" && !this.site) {
      this.openScenarioDialogue(npc, npc.name, this.nextLine(npc.name, npc.lines ?? []), [{ id: "wild-more", label: "Cuéntame más" }, { id: "close", label: "¡Hasta luego!" }]);
      return;
    }
    if (npc.role === "zorro") {
      const kind = this.helperOf(npc)?.kind;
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
      const busy = !!this.field.rescue;
      this.openScenarioDialogue(npc, npc.name, busy ? this.field.tracker ?? CALENDULA.late : this.nextLine("calendula", CALENDULA.hello), busy
        ? [{ id: "close", label: "¡Sigamos!" }, { id: "bug-stop", label: "Dejarlo" }]
        : [{ id: "bug-ask", label: "¿Necesitas ayuda?" }, { id: "bug-tip", label: "Un consejo" }, ...this.shopOptions("Caléndula"), { id: "close", label: "¡Hasta luego!" }]);
      return;
    }
    if (npc.role === "instructor") {
      if (this.scenarioTimedOut) {
        this.openScenarioDialogue(
          npc,
          npc.name,
          "Espera un momento. Mis conejos bomberos están apagando los focos que quedaron. Cuando terminen, hablamos.");
        return;
      }
      if (this.scenarioWaveActive) {
        this.openScenarioDialogue(
          npc,
          npc.name,
          `¡Sigue así! En esta oleada faltan ${this.scenarioRemaining} focos por salir. Apaga los que arden y vuelve cuando termines.`);
        return;
      }
      this.openWaveMenu(npc);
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
      const text = kidLines[this.scenarioKidIndex % kidLines.length];
      this.scenarioKidIndex += 1;
      this.openScenarioDialogue(npc, npc.name, text);
      return;
    }

    if (this.site) {
      const card = MENUS[npc.name];
      // Primero ofrece su carta; después, conversación.
      const asked = card && !(this.talkCounts.get(`carta-${npc.name}`) ?? 0);
      if (card) this.talkCounts.set(`carta-${npc.name}`, asked ? 1 : 0);
      this.openScenarioDialogue(npc, npc.name, asked ? this.nextLine(`carta-${npc.name}`, [...card.ask]) : this.nextLine(npc.name, npc.lines ?? []), [
        ...this.menuOptions(npc.name),
        ...this.careOptions(npc.name), ...this.errandOptions(npc.name), ...this.windOptions(npc.name),
        ...this.proofOptions(npc.name),
        ...(SITE_OFFERS[npc.name] ?? []).map((id) => ({ id: `play:${id}`, label: isFlat(id) ? flatName(id) : ARCADE_NAMES[id] })),
        ...this.shopOptions(npc.name), ...this.lessonOption(npc.name), { id: "wild-more", label: "Cuéntame más" },
        ...(npc.name === this.introDef?.host ? [{ id: "intro:again", label: "¿Cómo va todo esto?" }] : []), { id: "close", label: "¡Hasta luego!" },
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
    const pool = this.night
      ? CAMPER_NIGHT.flatMap((line, i) => [CAMPER_NIGHT[(i + shift) % CAMPER_NIGHT.length] ?? line, own[i % own.length]])
      : own.flatMap((line, i) => (i % 2 ? [line, lore[(i + shift) % lore.length]] : [line])).concat(lore);
    const talkIndex = this.camperTalks.get(npc.id) ?? 0;
    this.camperTalks.set(npc.id, talkIndex + 1);
    this.scenarioTipIndex += 1;
    this.openScenarioDialogue(npc, npc.name, pool[talkIndex % pool.length], [...this.lessonOption(npc.name), { id: "close", label: "¡Hasta luego!" }]);
  }

  private makeScenarioHole(x: number, z: number): THREE.Group {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const discGeo = new THREE.CircleGeometry(0.44, 22);
    const discMat = new THREE.MeshBasicMaterial({ color: 0x120b07, transparent: true, opacity: 0.96, depthWrite: false });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.037;
    disc.renderOrder = 5;
    const rimGeo = new THREE.TorusGeometry(0.44, 0.075, 8, 22);
    const rimMat = new THREE.MeshToonMaterial({ color: 0x6e4b2c });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.03;
    group.add(disc, rim);
    return group;
  }

  private spawnScenarioHelper(fire: ActiveFire) {
    const angle = Math.atan2(-fire.spawn.z, -fire.spawn.x) + (Math.random() - 0.5) * 0.8;
    const hx = clamp(fire.spawn.x + Math.cos(angle) * 1.9, -this.level.width / 2 + 1.4, this.level.width / 2 - 1.4);
    const hz = clamp(fire.spawn.z + Math.sin(angle) * 1.9, northEdge(this.level) + 1.4, southEdge(this.level) - 1.4);
    const rig = createRabbit(this.mobile, { costume: "overol", look: HELPER_LOOKS[this.scenarioHelpers.length % HELPER_LOOKS.length] });
    rig.root.position.set(hx, -1.1, hz);
    this.actorsGroup.add(rig.root);
    const hole = this.makeScenarioHole(hx, hz);
    hole.scale.setScalar(0.01);
    this.levelGroup.add(hole);
    this.scenarioHelpers.push({
      rig,
      x: hx,
      z: hz,
      facing: 0,
      holeX: hx,
      holeZ: hz,
      targetX: fire.spawn.x,
      targetZ: fire.spawn.z,
      fireId: fire.id,
      phase: "open",
      timer: 0,
      seed: Math.random(),
      hole,
    });
    audio.sfx("rubble", 0.4);
  }

  private finishScenarioTimeout() {
    this.scenarioTimedOut = false;
    this.callbacks.onToast("LOS CONEJOS BOMBEROS APAGARON LOS FOCOS · LA OLEADA NO CUENTA", "info");
    const instructor = this.npcs.find((n) => n.role === "instructor") ?? null;
    if (instructor && !this.scenarioDialogue && Math.hypot(instructor.x - this.player.x, instructor.z - this.player.z) < 5) {
      this.openScenarioDialogue(
        instructor,
        instructor.name,
        "Se acabó el tiempo de la oleada. Mis conejos bomberos apagaron los focos. La oleada no cuenta; habla conmigo cuando quieras intentarlo otra vez.",
      );
    }
    this.emitHud();
  }

  private updateScenarioHelpers(dt: number) {
    if (!this.scenarioHelpers.length) return;
    for (let i = this.scenarioHelpers.length - 1; i >= 0; i--) {
      const h = this.scenarioHelpers[i];
      h.timer += dt;
      const t = this.simTime + h.seed * 10;
      let y = 0;
      let moving = false;
      if (h.phase === "open") {
        const k = Math.min(1, h.timer / 0.35);
        const c1 = 1.70158;
        const c3 = c1 + 1;
        const s = k >= 1 ? 1 : 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
        h.hole.scale.setScalar(Math.max(0.01, s));
        y = -1.1;
        if (k >= 1) {
          h.phase = "rise";
          h.timer = 0;
        }
      } else if (h.phase === "rise") {
        const k = Math.min(1, h.timer / 0.4);
        const ease = k * k * (3 - 2 * k);
        y = -1.1 * (1 - ease);
        h.facing = Math.atan2(h.targetX - h.x, h.targetZ - h.z);
        if (k >= 1) {
          y = 0;
          h.phase = "toFire";
          h.timer = 0;
        }
      } else if (h.phase === "toFire") {
        const dx = h.targetX - h.x;
        const dz = h.targetZ - h.z;
        const dist = Math.hypot(dx, dz);
        h.facing = Math.atan2(dx, dz);
        if (dist > 0.95) {
          const step = Math.min(dist, 3.1 * dt);
          h.x += (dx / dist) * step;
          h.z += (dz / dist) * step;
          moving = true;
        } else {
          h.phase = "spray";
          h.timer = 0;
        }
      } else if (h.phase === "spray") {
        h.facing = Math.atan2(h.targetX - h.x, h.targetZ - h.z);
        if (Math.random() < dt * 18) {
          this.puffs.spawn(h.targetX + rand(-0.3, 0.3), 0.4 + rand(0, 0.8), h.targetZ + rand(-0.3, 0.3), rand(-0.2, 0.2), rand(0.5, 1.2), rand(-0.2, 0.2), rand(0.5, 0.9), 0xf6f4ee, 0.25, 0.9, 0.6);
        }
        if (h.timer >= 0.9) {
          const idx = this.fires.findIndex((f) => f.id === h.fireId);
          if (idx >= 0) {
            const [fire] = this.fires.splice(idx, 1);
            fire.dying = 0.5;
            this.dyingFires.push(fire);
            for (let k = 0; k < 12; k++) {
              const a = Math.random() * Math.PI * 2;
              const sp = rand(0.6, 1.8);
              this.puffs.spawn(fire.spawn.x, 0.4 + rand(0, 0.8), fire.spawn.z, Math.cos(a) * sp, rand(0.8, 2), Math.sin(a) * sp, rand(0.6, 1.1), 0xf6f4ee, 0.25, 0.9, 0.6);
            }
            { const heard = this.hearing(h.x, h.z, 6); if (heard > 0) audio.sfx("sizzle", 0.5 * heard); }
          }
          h.phase = "return";
          h.timer = 0;
        }
      } else if (h.phase === "return") {
        const dx = h.holeX - h.x;
        const dz = h.holeZ - h.z;
        const dist = Math.hypot(dx, dz);
        h.facing = Math.atan2(dx, dz);
        if (dist > 0.12) {
          const step = Math.min(dist, 3.2 * dt);
          h.x += (dx / dist) * step;
          h.z += (dz / dist) * step;
          moving = true;
        } else {
          h.phase = "sink";
          h.timer = 0;
        }
      } else if (h.phase === "sink") {
        const k = Math.min(1, h.timer / 0.4);
        const ease = k * k * (3 - 2 * k);
        y = -1.1 * ease;
        if (k >= 1) {
          h.phase = "close";
          h.timer = 0;
        }
      } else if (h.phase === "close") {
        const k = Math.min(1, h.timer / 0.3);
        h.hole.scale.setScalar(Math.max(0.01, 1 - k));
        y = -1.1;
        if (k >= 1) {
          this.actorsGroup.remove(h.rig.root);
          h.rig.dispose();
          this.levelGroup.remove(h.hole);
          h.hole.traverse((o) => {
            if (o instanceof THREE.Mesh) {
              o.geometry.dispose();
              if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
              else o.material.dispose();
            }
          });
          this.scenarioHelpers.splice(i, 1);
          if (!this.scenarioHelpers.length) this.finishScenarioTimeout();
          continue;
        }
      }
      h.rig.root.position.set(h.x, y, h.z);
      h.rig.root.rotation.y = h.facing;
      animateRabbit(h.rig, moving ? "walk" : "safe", false, moving ? 1 : 0, t, dt);
    }
  }

  private timeoutScenarioWave(def: ScenarioDef) {
    this.scenarioTime = 0;
    this.scenarioWaveActive = false;
    this.scenarioRemaining = 0;
    this.site?.rest();
    const active = [...this.fires];
    audio.sfx("thud", 0.6);
    if (!active.length) {
      this.callbacks.onToast("SE ACABÓ EL TIEMPO · LA OLEADA NO CUENTA", "fire");
      this.emitHud();
      return;
    }
    for (const fire of active) this.spawnScenarioHelper(fire);
    this.scenarioTimedOut = true;
    this.callbacks.onToast(`¡SE ACABÓ EL TIEMPO! ${def.fireType === "A" ? "LOS CONEJOS BOMBEROS APAGAN LOS FOCOS" : "LA OLEADA NO CUENTA"}`, "fire");
    this.emitHud();
  }

  private updateScenario(dt: number) {
    const def = getScenario(this.scenarioId!);
    if (!def) return;
    this.updateHelpers(dt);
    if (this.place !== this.home) return;
    this.traffic?.update(dt);
    this.updateIncidents(dt);
    this.updateSpill(dt);
    this.updateDelivery(dt);
    if (this.scenarioId === "reserva") this.updateReserve(dt);
    if (this.blaze) return;
    this.updateGag(dt);
    this.updateTale(dt);
    this.updateMoment(dt);
    this.site?.update(dt);
    this.updateDrill(dt);
    if (this.duel) {
      this.updateDuel(dt);
      return;
    }
    this.updateScenarioHelpers(dt);
    // Conejos campistas: se reponen hasta el máximo también entre oleadas.
    const wildCount = this.npcs.filter((npc) => !npc.role).length;
    this.scenarioRabbitTimer -= dt;
    if (this.scenarioRabbitTimer <= 0 && wildCount < def.maxRabbits && !this.shut) {
      this.spawnScenarioRabbit(def);
      this.scenarioRabbitTimer = 8 + Math.random() * 8;
    }
    // Entre oleadas el campamento está en calma: el tiempo no corre.
    if (!this.scenarioWaveActive) {
      this.scenarioTick = -1;
      if (this.scenarioTime > 0) this.scenarioTime = 0;
      return;
    }
    this.scenarioTime -= dt;
    if (this.scenarioTime <= 0) {
      this.timeoutScenarioWave(def);
      return;
    }
    this.scenarioIntensity = clamp(1 + this.scenarioWave * 0.6 + Math.min(1.4, this.fires.length * 0.2), 1, 5);
    this.scenarioSpawnTimer -= dt;
    if (this.scenarioRemaining > 0 && this.fires.length < def.maxFires) {
      if (this.scenarioSpawnTimer <= 0) {
        this.spawnScenarioFire();
        this.scenarioRemaining -= 1;
        this.scenarioSpawnTimer = Math.max(0.3, (0.85 - this.scenarioWave * 0.07) / this.fireWeather);
      }
    } else {
      this.scenarioSpawnTimer = Math.max(this.scenarioSpawnTimer, 0.35);
    }

    // Oleada superada: todos los focos apagados y ninguno pendiente.
    if (this.scenarioRemaining <= 0 && this.fires.length === 0) {
      const clearedWave = this.scenarioWave + 1;
      this.scenarioWave = clearedWave;
      this.scenarioWaveActive = false;
      const reward = 80 + 40 * clearedWave;
      this.scenarioPoints += reward;
      this.score += reward;
      this.saveScenarioProgress();
      this.cheer = 1;
      this.emitPopup(`+${reward}`, this.player.x, 1.8, this.player.z, `OLEADA ${clearedWave} SUPERADA`, "score");
      this.callbacks.onToast(`¡OLEADA ${clearedWave} SUPERADA! +${reward} PUNTOS PARA EL BOMBERO`, "good");
      audio.sfx("clear", 0.75);
      buzz([20, 40, 20]);
      this.burstConfetti(this.player.x, 1.2, this.player.z, 28);
      const instructor = this.npcs.find((n) => n.role === "instructor") ?? null;
      const report = this.site?.finish();
      if (report && !this.scenarioDialogue) this.openScenarioDialogue(null, "Conejo Instructor", `¡Oleada ${clearedWave} superada! ${report}`);
      else if (!this.scenarioDialogue && instructor && Math.hypot(instructor.x - this.player.x, instructor.z - this.player.z) < 5) {
        this.openScenarioDialogue(
          instructor,
          instructor.name,
          `¡Oleada ${clearedWave} superada! Ganas ${reward} puntos. Descansa, canjea mejoras con el Conejo Bombero y habla conmigo para la siguiente oleada.`);
      }
      this.emitHud();
      return;
    }

    const whole = Math.ceil(this.scenarioTime);
    if (whole <= 5 && whole !== this.scenarioTick) {
      this.scenarioTick = whole;
      audio.sfx("thud", 0.55);
    }
  }

  /** Ficha con estrella, del color de quien la da. */
  private makeCoin(color: string) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext("2d")!;
    const disc = (r: number, fill: string) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(48, 48, r, 0, Math.PI * 2); ctx.fill(); };
    disc(46, "#8a5a1c"); disc(42, "#ffd35c"); disc(33, color);
    ctx.fillStyle = "#fff6dc";
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 10 : 23; ctx.lineTo(48 + Math.cos(a) * r, 48 + Math.sin(a) * r); }
    ctx.fill();
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
  }

  private makePanicSign() {
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#d74d39";
    ctx.beginPath();
    ctx.arc(32, 32, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff5e2";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.font = "800 38px system-ui";
    ctx.fillStyle = "#fff5e2";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("!", 32, 35);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }));
    sprite.scale.setScalar(0.34);
    return sprite;
  }

  // ===================================================================== fires
  private addFire(spawn: SpawnPoint, age = 0) {
    // En la visita de mantenimiento no arde nada, nunca.
    if (this.visit) return;
    if (this.fires.some((f) => f.id === spawn.furnitureId)) return;
    const maxHp = this.scenarioId
      ? Math.round(80 + this.scenarioIntensity * 32)
      : 100 + (this.floor - 1) * 10;
    this.fires.push({
      id: spawn.furnitureId,
      spawn,
      fireType: spawn.fireType ?? "A",
      hp: maxHp,
      maxHp,
      age,
      dying: 0,
      hit: 0,
      seed: Math.random(),
      smokeAcc: Math.random() * 0.2,
      emberAcc: 0,
    });
  }

  

  private extinguishFire(fire: ActiveFire) {
    // Verify if extinguisher can put out this fire type; if not, spread fire instead
    const canPutOut = canExtinguish(fire.fireType, this.extinguisherType);
    if (!canPutOut) {
      if (this.tutorial) {
        // En el tutorial no se propaga el fuego: solo avisa y deja intentar otro.
        this.emitPopup("¡EXTINTOR EQUIVOCADO!", fire.spawn.x, fire.spawn.y + 1.1, fire.spawn.z, "PRUEBA OTRO", "danger");
        this.callbacks.onToast("¡EXTINTOR EQUIVOCADO! PRUEBA CON OTRO", "fire");
        audio.sfx("thud");
        return;
      }
      if (this.drill) {
        this.drill.fine();
        this.emitPopup(`−${DRILL_FINE} s`, fire.spawn.x, fire.spawn.y + 1.1, fire.spawn.z, "Extintor equivocado", "danger");
        audio.sfx("thud");
        return;
      }
      // Wrong extinguisher: spread the fire and add penalty (no HP decrease)
      this.spreadFire();
      this.panic = Math.min(100, this.panic + 15);
      this.spreadRemaining = Math.min(this.spreadTotal, this.spreadRemaining + 3);
      this.shake = Math.max(this.shake, 0.4);
      this.zoomPunch = 1.5;
      this.emitPopup("¡ERROR! EXTINTOR EQUIVOCADO: EL FUEGO SE EXTIENDE", fire.spawn.x, fire.spawn.y + 1.1, fire.spawn.z, "¡FUEGO MÁS GRANDE!", "danger");
      if (this.extinguisherType === "A" && fire.fireType === "B") {
        // El agua sobre combustible B solo lo esparce: riesgo mayor.
        this.addPuddle(fire.spawn.x, fire.spawn.z, 1.2);
        this.panic = Math.min(100, this.panic + 10);
        this.spreadRemaining = Math.min(this.spreadTotal, this.spreadRemaining + 4);
      }
      this.callbacks.onToast("¡EXTINTOR EQUIVOCADO! EL FUEGO SE EXTIENDE RÁPIDO", "fire");
      this.checkpoint();
      return;
    }
    const byScientist = this.scientistExtinguish;
    const by = this.helperName;
    if (this.duel) (by ? this.duel.them : this.duel.me).fires += 1;
    this.fires = this.fires.filter((f) => f !== fire);
    // En Supervivencia no hay escalera: dejar el claro sin focos no abre salida.
    if (this.fires.length === 0 && !this.scenarioId) this.cleared = !this.tutorial || this.tutorialDone;
    fire.dying = 0.5;
    this.dyingFires.push(fire);
    const { x, y, z } = fire.spawn;
    if (!this.tutorial && !this.visit) {
      // Apagar paga en todas partes; en la planta noble, más.
      const coins = !this.scenarioId && paysCoins(this.floor) ? fireCoins() : 1;
      this.coins.add(coins);
      this.coinFx.toss(x, y, z, coins);
      this.jot({ kind: "fire" });
      this.enlist("fire", fire.fireType);
      if (canExtinguish(fire.fireType, this.extinguisherType) && this.extinguisherType === idealExtinguisherForFireType(fire.fireType)) this.enlist("ideal");
    }
    if (by && !this.helperScores) {
      this.emitPopup(by, x, y + 1.1, z, "apagó este foco", "danger");
    } else if (!byScientist) {
      if (this.elapsed - this.lastExtinguish < 5.5) this.streak = Math.min(this.streak + 1, 5);
      else this.streak = 1;
      this.lastExtinguish = this.elapsed;
      // Bonus: +50% points if using ideal extinguisher for this fire type
      const isIdeal = canExtinguish(fire.fireType, this.extinguisherType) && this.extinguisherType === idealExtinguisherForFireType(fire.fireType);
      const basePoints = Math.round((120 + this.floor * 22) * this.streak);
      const points = isIdeal ? Math.round(basePoints * 1.5) : basePoints;
      this.score += points;
      this.extinguished += 1;
      if (!this.tutorial && !this.demo) {
        const level = this.mastery.gain(fire.fireType);
        if (level) this.callbacks.onToast(`¡MAESTRÍA EN ${FIRE_KINDS[fire.fireType].toUpperCase()}, NIVEL ${level}! LOS APAGAS UN ${Math.round(level * GAIN * 100)} % MÁS RÁPIDO`, "good");
      }
      if (this.scenarioId && !this.duel && !this.drill) {
        const bonus = (getScenario(this.scenarioId)?.bonusTime ?? 15) + (this.waveOut ? 8 : 0) + this.squad.bonus("clock");
        this.scenarioTime += bonus;
        this.emitPopup(`+${bonus} s`, x, y + 1.7, z, "tiempo extra", "info");
      }
      this.panic = Math.max(0, this.panic - 7);
      this.spreadRemaining = Math.min(this.spreadTotal, this.spreadRemaining + 1.5);
      this.shake = Math.max(this.shake, 0.22);
      this.zoomPunch = 1;
      this.emitPopup(`+${points}`, x, y + 1.1, z, by ? `Con ${by}` : this.streak > 1 ? `Combo ×${this.streak}` : isIdeal ? "¡Extintor ideal!" : "¡Apagado!", "score");
    } else {
      this.emitPopup("¡APAGADO!", x, y + 1.1, z, this.who === "scientist" ? "por Momo" : "por el Profesor Mara", "info");
    }
    // Efectos de rociado y residuo según el tipo de extintor usado
    switch (this.extinguisherType) {
      case "A": {
        // Agua: gotas, vapor, charco
        for (let i = 0; i < 26; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.4, 1.4);
          this.puffs.spawn(x, y + rand(0.2, 0.7), z, Math.cos(a) * r, rand(1, 2.6), Math.sin(a) * r, rand(0.9, 1.6), 0x9fd6e6, rand(0.35, 0.5), rand(1.1, 1.7), 0.75);
        }
        for (let i = 0; i < 22; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = rand(1.2, 3.4);
          this.water.spawn(x, y + 0.3, z, Math.cos(a) * sp, rand(2, 4.5), Math.sin(a) * sp, 1.2, 0xbfe8f2, 0.13, 0.07, 0.95);
        }
        this.addPuddle(x, z, 1.0);
        this.scorches.push({ x, z, r: rand(1.2, 1.6), seed: Math.random(), type: "water" });
        break;
      }
      case "B": {
        // Espuma AFFF: capa jabonosa con gotas de espuma
        for (let i = 0; i < 22; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.3, 1.0);
          this.puffs.spawn(x, y + rand(0.1, 0.5), z, Math.cos(a) * r, rand(0.6, 1.6), Math.sin(a) * r, rand(0.6, 1.1), 0xe8f4f8, rand(0.2, 0.4), rand(0.8, 1.2), 0.7);
        }
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = rand(0.8, 2.4);
          this.water.spawn(x, y + 0.25, z, Math.cos(a) * sp, rand(1.2, 3), Math.sin(a) * sp, 1, 0xe8f4f8, 0.11, 0.06, 0.9);
        }
        this.scorches.push({ x, z, r: rand(1.0, 1.5), seed: Math.random(), type: "foam" });
        this.addPuddle(x, z, 0.7, 0xe8f4f8);
        break;
      }
      case "ABC": {
        // Polvo quimico seco blanco
        for (let i = 0; i < 26; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.3, 1.2);
          this.puffs.spawn(x, y + rand(0.1, 0.5), z, Math.cos(a) * r, rand(0.5, 1.8), Math.sin(a) * r, rand(0.7, 1.3), 0xf5f5f5, rand(0.25, 0.45), rand(0.9, 1.3), 0.7);
        }
        for (let i = 0; i < 18; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = rand(0.8, 2.5);
          this.puffs.spawn(x, y + 0.2, z, Math.cos(a) * sp, rand(1, 3), Math.sin(a) * sp, rand(0.5, 1.1), 0xdddddd, rand(0.15, 0.3), rand(0.7, 1.1), 0.6);
        }
        this.scorches.push({ x, z, r: rand(1.0, 1.4), seed: Math.random(), type: "powder" });
        break;
      }
      case "BC": {
        // CO2/gas: nube que desplaza oxígeno, sin residuo húmedo, apenas niebla
        for (let i = 0; i < 20; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.5, 1.6);
          this.puffs.spawn(x, y + rand(0.1, 0.4), z, Math.cos(a) * r, rand(0.8, 2), Math.sin(a) * r, rand(0.3, 0.9), 0xa0a0a0, rand(0.1, 0.25), rand(0.5, 0.8), 0.5);
        }
        // Sin puddle, sin scorch húmedo: decal ligero de polvo fino
        this.scorches.push({ x, z, r: rand(0.8, 1.2), seed: Math.random(), type: "co2" });
        break;
      }
      case "D": {
        // Polvo metálico fino: particulas grises oscuras, residuo polvoriento oscuro
        for (let i = 0; i < 22; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.3, 0.9);
          this.puffs.spawn(x, y + rand(0.1, 0.4), z, Math.cos(a) * r, rand(0.5, 1.4), Math.sin(a) * r, rand(0.5, 1.1), 0x3b3832, rand(0.15, 0.35), rand(0.7, 1.0), 0.6);
        }
        // Decal polvo metálico oscuro
        this.scorches.push({ x, z, r: rand(1.0, 1.4), seed: Math.random(), type: "dust" });
        break;
      }
      case "K": {
        // Químico húmedo: espuma jabonosa blanca, residuo espumoso húmedo
        for (let i = 0; i < 24; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.3, 0.9);
          this.puffs.spawn(x, y + rand(0.1, 0.5), z, Math.cos(a) * r, rand(0.5, 1.5), Math.sin(a) * r, rand(0.5, 1.2), 0xffe0b2, rand(0.2, 0.45), rand(0.8, 1.1), 0.65);
        }
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = rand(0.8, 2.4);
          this.water.spawn(x, y + 0.25, z, Math.cos(a) * sp, rand(1.2, 3), Math.sin(a) * sp, 1, 0xffd9b5, 0.11, 0.06, 0.9);
        }
        // Decal espuma jabonosa (modo puddle con color cálido)
        this.addPuddle(x, z, 0.8, 0xffe0b2);
        this.scorches.push({ x, z, r: rand(1.2, 1.7), seed: Math.random(), type: "wetChemical" });
        break;
      }
      case "X": {
        // Tipo X: queso derretido amarillo universal para cualquier clase de fuego.
        for (let i = 0; i < 28; i++) {
          const a = Math.random() * Math.PI * 2;
          const r = rand(0.3, 1.2);
          this.puffs.spawn(x, y + rand(0.1, 0.6), z, Math.cos(a) * r, rand(0.6, 1.8), Math.sin(a) * r, rand(0.6, 1.2), i % 3 === 0 ? 0xffe27a : 0xf7c948, rand(0.2, 0.4), rand(0.8, 1.2), 0.7);
        }
        for (let i = 0; i < 14; i++) {
          const a = Math.random() * Math.PI * 2;
          const sp = rand(0.8, 2.4);
          this.water.spawn(x, y + 0.25, z, Math.cos(a) * sp, rand(1.2, 3), Math.sin(a) * sp, 1, i % 2 ? 0xffd84d : 0xf2b632, 0.11, 0.06, 0.9);
        }
        this.addPuddle(x, z, 0.75, 0xffd84d);
        this.scorches.push({ x, z, r: rand(1.1, 1.5), seed: Math.random(), type: "powder" });
        break;
      }
    }
    // Efectos residuales según el agente usado (sin duplicar steam genérico)
    if (this.extinguisherType === "A") {
      // Gotas finas de vapor residual por agua
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = rand(0.3, 0.6);
        this.puffs.spawn(x, y + rand(0.1, 0.3), z, Math.cos(a) * r, rand(0.3, 0.6), Math.sin(a) * r, rand(0.3, 0.6), 0xd9d6cf, rand(0.1, 0.2), rand(0.5, 0.8), 0.5);
      }
    } else if (this.extinguisherType === "BC") {
      // Ningún residuo húmedo: partículas finas de polvo/aire para CO2
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = rand(0.3, 0.6);
        this.puffs.spawn(x, y + rand(0.1, 0.3), z, Math.cos(a) * r, rand(0.2, 0.5), Math.sin(a) * r, rand(0.2, 0.4), 0xa0a0a0, rand(0.05, 0.15), rand(0.4, 0.6), 0.3);
      }
    } else if (this.extinguisherType === "D") {
      // Partículas grises finas de polvo metálico residual
      for (let i = 0; i < 10; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = rand(0.2, 0.5);
        this.puffs.spawn(x, y + rand(0.1, 0.3), z, Math.cos(a) * r, rand(0.2, 0.5), Math.sin(a) * r, rand(0.2, 0.4), 0x3b3832, rand(0.08, 0.2), rand(0.5, 0.7), 0.4);
      }
    } else if (this.extinguisherType === "K") {
      // Gotas suaves cálidas para químico húmedo
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = rand(0.3, 0.6);
        this.puffs.spawn(x, y + rand(0.1, 0.3), z, Math.cos(a) * r, rand(0.3, 0.6), Math.sin(a) * r, rand(0.3, 0.6), 0xffd1a8, rand(0.1, 0.2), rand(0.5, 0.8), 0.5);
      }
    } else if (this.extinguisherType === "ABC") {
      // Polvo blanco muy fino residual
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * Math.PI * 2;
        const r = rand(0.2, 0.5);
        this.puffs.spawn(x, y + rand(0.1, 0.3), z, Math.cos(a) * r, rand(0.2, 0.5), Math.sin(a) * r, rand(0.2, 0.4), 0xf5f5f5, rand(0.05, 0.15), rand(0.4, 0.6), 0.3);
      }
    }
    if (this.tutorial) this.handleTutorialFireOut();
    this.checkpoint();
  }

  private spreadFire() {
    const active = new Set(this.fires.map((f) => f.id));
    const activeRooms = new Set(this.fires.map((f) => f.spawn.room));
    let candidates = this.level.spawns.filter((s) => !active.has(s.furnitureId));
    if (candidates.length === 0) {
      this.panic = Math.min(100, this.panic + 10);
      this.spreadRemaining = 5;
      return;
    }
    const crossRoom = candidates.filter((s) => !activeRooms.has(s.room));
    if (crossRoom.length > 2) candidates = crossRoom;
    const spawn = candidates[Math.floor(Math.random() * candidates.length)];
    // fly a trail of embers from the closest burning spot
    let source: ActiveFire | null = null;
    let best = Infinity;
    for (const f of this.fires) {
      const d = Math.hypot(f.spawn.x - spawn.x, f.spawn.z - spawn.z);
      if (d < best) {
        best = d;
        source = f;
      }
    }
    if (source) {
      const sx = source.spawn.x;
      const sy = source.spawn.y + 1;
      const sz = source.spawn.z;
      const peak = 2.2 + best * 0.12;
      for (let i = 0; i <= 26; i++) {
        const t = i / 26;
        const px = sx + (spawn.x - sx) * t;
        const pz = sz + (spawn.z - sz) * t;
        const py = sy + (spawn.y + 0.4 - sy) * t + Math.sin(t * Math.PI) * peak;
        this.embers.spawn(px, py, pz, rand(-0.3, 0.3), rand(0.1, 0.8), rand(-0.3, 0.3), 0.5 + t * 0.6, t > 0.5 ? 0xffd27a : 0xff7a3c, 0.16, 0.04, 1);
      }
    }
    this.addFire(spawn, -0.45);
    this.panic = Math.min(100, this.panic + 9);
    this.shake = Math.max(this.shake, 0.55);
    this.zoomPunch = 0.8;
    audio.sfx("spread");
    buzz([40, 30, 60]);
    this.callbacks.onToast(
      `¡PROPAGACIÓN! ARDE ${spawn.room >= 0 ? spawn.roomName.toUpperCase() : "EL PASILLO"}`,
      "fire"
    );
    this.spreadRemaining = spreadDelayForFireCount(this.fires.length);
    this.checkpoint();
  }

  private addPuddle(x: number, z: number, target: number, color = 0x9fd6e6) {
    for (const p of this.puddles) {
      if (Math.hypot(p.x - x, p.z - z) < p.r * 0.6) {
        p.target = Math.min(1.5, Math.max(p.target, target) + 0.02);
        p.life = 12;
        p.color = color;
        return;
      }
    }
    this.puddles.push({ x, z, r: 0.1, target, life: 12, seed: Math.random(), color });
    if (this.puddles.length > 22) this.puddles.shift();
  }

  private burstConfetti(x: number, y: number, z: number, count: number) {
    const colors = [0xffce6b, 0xf2703b, 0xa8c3a0, 0xf5e9d3, 0x8da9c4, 0xe86a8a];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(1.4, 4);
      this.confetti.spawn(x, y + 0.4, z, Math.cos(a) * sp, rand(4, 8), Math.sin(a) * sp, rand(1.3, 2.1), colors[i % colors.length], 0.12, 0.1, 1);
    }
  }

  /** Texto que sube sobre el lugar donde pasó algo. Se apila para no pisarse. */
  private emitPopup(text: string, x: number, y: number, z: number, sub: string | undefined, kind: FloatKind) {
    const p = this.project(x, y, z);
    const live = this.overlay.querySelectorAll<HTMLElement>(".float-pop");
    if (live.length > 5) live[0].remove();
    let top = clamp(p.y, 90, this.viewH - 120);
    for (const other of live) {
      if (Math.abs(Number(other.dataset.x) - p.x) < 110 && Math.abs(Number(other.dataset.y) - top) < 40) top = Number(other.dataset.y) - 42;
    }
    const el = document.createElement("div");
    el.className = `float-pop ${kind}`;
    el.dataset.x = String(p.x);
    el.dataset.y = String(top);
    el.style.left = `${clamp(p.x, 70, this.viewW - 70)}px`;
    el.style.top = `${top}px`;
    const strong = document.createElement("b");
    strong.textContent = text;
    el.appendChild(strong);
    if (sub) {
      const small = document.createElement("span");
      small.textContent = sub;
      el.appendChild(small);
    }
    el.addEventListener("animationend", () => el.remove());
    this.overlay.appendChild(el);
  }

  private bubble: { el: HTMLElement; icon: HTMLElement; id: string } | null = null;
  /** Globo que brota sobre lo que se va a tocar, y salta de una cosa a otra. */
  private placeBubble(running: boolean) {
    const option = this.promptOptions.find((o) => o.id === this.promptChoice) ?? this.promptOptions[0];
    // «Levantarse» o «Bajarse» no señalan nada: el globo solo taparía la cara de quien juega.
    if (!running || !option || !option.kind || option.id === "rise" || this.inDialogue || this.winding || this.arcade) { if (this.bubble?.id) { this.bubble.id = ""; this.bubble.el.classList.remove("on"); } return; }
    if (!this.bubble) { const el = document.createElement("div"), icon = document.createElement("i"); el.className = "touch-bubble"; el.appendChild(icon); this.overlay.appendChild(el); this.bubble = { el, icon, id: "" }; }
    const { bubble } = this, { npc, target } = option;
    if (bubble.id !== option.id) { bubble.id = option.id; bubble.icon.textContent = BUBBLES[option.kind] ?? "✦"; bubble.el.classList.remove("on"); void bubble.el.offsetWidth; bubble.el.classList.add("on"); }
    const p = this.project(npc?.x ?? target.x, npc ? (npc.y ?? 0) + 1.32 * npc.rig.root.scale.y * Math.max(1, npc.rig.look.height) : 1.15, npc?.z ?? target.z);
    // Si alguien ya está diciendo algo, el globo cede el sitio.
    const said = [...this.overlay.querySelectorAll<HTMLElement>(".npc-say")].some((el) => { if (el.style.display === "none") return false; const box = el.getBoundingClientRect(), home = this.overlay.getBoundingClientRect(); return box.width > 0 && Math.abs(box.left + box.width / 2 - home.left - p.x) < box.width / 2 + 20 && Math.abs(box.top + box.height / 2 - home.top - p.y + 20) < 40; });
    bubble.el.style.visibility = said ? "hidden" : "visible";
    bubble.el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
  }
  private project(x: number, y: number, z: number) {
    y += liftAt(x, z);
    if (this.chasing || this.flight instanceof Ending) {
      const { eye } = this.flight instanceof Ending ? this.flight : this.viewCam;
      this.tmpV.set(x, y, z).applyMatrix4(eye.matrixWorldInverse);
      // Lo que queda a la espalda se señala por abajo, a su lado.
      if (this.tmpV.z > -0.2) return { x: this.viewW * (this.tmpV.x < 0 ? -1 : 2), y: this.viewH * 2 };
      this.tmpV.applyMatrix4(eye.projectionMatrix);
    } else this.tmpV.set(x, y, z).project(this.camera);
    return { x: ((this.tmpV.x + 1) / 2) * this.viewW, y: ((1 - this.tmpV.y) / 2) * this.viewH };
  }

  // ===================================================================== input
  private onKeyDown = (event: KeyboardEvent) => {
    if (this.snap && this.phase === "playing") {
      // Con la cámara en la mano solo se camina; las flechas mueven la mirada.
      if (["KeyW", "KeyA", "KeyS", "KeyD"].includes(event.code) && !(event.target instanceof HTMLInputElement && event.target.type === "text")) this.pressedKeys.add(event.code);
      return;
    }
    if (this.phase !== "playing" || this.paused) return;
    const key = event.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(key)) event.preventDefault();
    if (this.inDialogue) {
      if (["ArrowUp", "KeyW", "ArrowLeft"].includes(key)) this.moveDialogueCursor(-1);
      else if (["ArrowDown", "KeyS", "ArrowRight"].includes(key)) this.moveDialogueCursor(1);
      else if ([bindings.interact, bindings.switchExtinguisher, "Enter", "Space"].includes(key)) {
        event.preventDefault();
        if (!event.repeat) this.advanceDialogue();
      }
      return;
    }
    if (this.reading) return;
    if (this.arcade) {
      this.pressedKeys.add(key);
      if (event.repeat) return;
      // Quien pasa del ratón a las teclas manda con las teclas.
      if (/^Arrow|^Key[WASD]$/.test(key) || Object.values(bindings).includes(key)) this.arcade.input.at = null;
      const own = this.arcade.over ? undefined : this.arcade.keys[key];
      if (own) this.activityChoose(own);
      else if (key === bindings.switchExtinguisher || key === "Backspace") this.activityLeave();
      else if (key === SWAP_KEY || key === "ShiftLeft") this.activityChoose("scope");
      else if ([bindings.interact, bindings.spray, "Enter", "Space"].includes(key)) {
        event.preventDefault();
        if (this.arcade.over) this.arcade.tap(); else this.arcade.press(true);
      }
      return;
    }
    if (this.camp?.active) {
      this.pressedKeys.add(key);
      if (event.repeat) return;
      if (key === bindings.switchExtinguisher || key === "Backspace") this.activityLeave();
      else if ([bindings.interact, bindings.spray, "Enter", "Space"].includes(key)) {
        event.preventDefault();
        this.camp.press(true);
        this.camp.tapAction();
      }
      return;
    }
    // Start y B del mando llegan como teclas de mentira: con ellas se sigue con el mando.
    if (bindings.pad && event.isTrusted) { bindings.pad = false; this.emitHud(); }
    this.pressedKeys.add(key);
    if (key === bindings.spray) this.sprayHeld = true;
    if (key === bindings.switchExtinguisher && !event.repeat) this.pressSwap();
    if (key === SWAP_KEY && !event.repeat && !Object.values(bindings).includes(key)) this.swapPrompt();
    // Unificado: si estamos cerca de un extintor, interact (E) cambia de extintor;
    // si no, hace la acción normal (calmar, limpiar escombros, subir escaleras).
    if (key === bindings.interact) {
      this.interactHeld = true;
      this.interactQueued = true;
    }
  };

  private onKeyUp = (event: KeyboardEvent) => {
    this.pressedKeys.delete(event.code);
    if ([bindings.interact, bindings.spray, "Enter", "Space"].includes(event.code)) { this.camp?.press(false); this.arcade?.press(false); }
    if (event.code === bindings.spray) this.sprayHeld = false;
    if (event.code === bindings.interact) this.interactHeld = false;
    if (event.code === bindings.switchExtinguisher) this.swapHeld = false;
  };

  private onBlur = () => {
    this.resetInput();
    if (this.phase === "playing" && !this.paused) {
      this.pause();
      this.callbacks.onAutoPause();
    }
  };

  private onVisibility = () => {
    if (document.hidden) this.onPageHide();
    else this.pacer.reset(performance.now());
  };

  private onPageHide = () => {
    this.onBlur();
    this.checkpoint();
  };

  private resetInput() {
    this.tap.stop();
    this.padStale = true;
    this.camp?.drop();
    this.arcade?.drop();
    this.pressedKeys.clear();
    this.sprayHeld = false;
    this.sprayButton = false;
    this.swapHeld = this.swapQueued = false;
    this.hold = null;
    this.interactHeld = false;
    this.interactQueued = false;
    this.virtualInput.x = 0;
    this.virtualInput.y = 0;
    this.input.x = this.input.y = 0;
    this.player.vx = this.player.vz = 0;
    this.spraying = false;
    audio.spray(false);
  }

  setVirtualInput(x: number, y: number) {
    this.virtualInput.x = clamp(x, -1, 1);
    this.virtualInput.y = clamp(y, -1, 1);
  }

  /** Cambia de extintor (tecla secundaria B por defecto, botón táctil o mando). */
  cycleExtinguisher() {
    if (this.phase !== "playing" || this.paused) return;
    // En supervivencia el extintor está fijado al del escenario.
    if (this.scenarioId && !this.site) return;
    // Se coge el del sitio y el que llevabas se queda ahí.
    const station = this.nearbyStation();
    if (station && station.extinguisher !== this.extinguisherType) {
      const left = this.extinguisherType;
      this.extinguisherType = station.extinguisher;
      this.startSwap(station, left);
      if (this.swaps) {
        station.extinguisher = left;
        this.emitLevelInfo();
        this.callbacks.onToast(`Llevas el ${EXTINGUISHER_NAMES[this.extinguisherType]}. Aquí queda el ${EXTINGUISHER_NAMES[left]}.`, "info");
        this.checkpoint();
      }
    }
    this.rig.setExtinguisher(this.extinguisherType);
    audio.init(); audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[this.extinguisherType]); audio.playSwitch();
    this.switchAnim = this.swapping ? 0 : 1;
    this.emitPopup(EXTINGUISHER_NAMES[this.extinguisherType], this.player.x, 1.5, this.player.z, undefined, "info");
    this.emitHud();
  }

  setExtinguisher(type: ExtinguisherType) {
    // Venga de donde venga, no puede haber dos iguales: el que se deja ocupa su sitio.
    const twin = this.swaps && type !== this.extinguisherType ? this.level?.extinguisherStations.find((st) => st.extinguisher === type) : undefined;
    if (twin) { twin.extinguisher = this.extinguisherType; this.refreshRack(); this.emitLevelInfo(); }
    this.extinguisherType = type;
    this.rig.setExtinguisher(type);
    audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[type]); audio.playSwitch();
    this.switchAnim = 1;
    this.emitHud();
  }

  /** El Tipo X está en juego: se ganó al terminar y el jugador lo tiene activado. */
  private xAvailable(): boolean {
    return this.xUnlocked && this.xEnabled;
  }

  get usedX() { return this.xUsed; }

  /** Fija si se ganó el Tipo X y si se quiere usar. Surte efecto en el acto, también a mitad de piso. */
  setX(unlocked: boolean, enabled: boolean) {
    this.xUnlocked = unlocked;
    this.xEnabled = enabled;
    this.syncXStation();
    this.emitLevelInfo();
    this.emitHud();
  }

  /** Pone o retira la estación del Tipo X y quita el extintor de las manos si ya no toca. */
  private syncXStation() {
    if (!this.level) return;
    const { level } = this;
    const hand = (type: ExtinguisherType) => { this.extinguisherType = type; this.rig.setExtinguisher(type); audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[type]); };
    if (this.swaps && this.xAvailable()) {
      if (this.extinguisherType !== "X" && !level.extinguisherStations.some((st) => st.extinguisher === "X")) level.extinguisherStations = [...level.extinguisherStations, xStationForLevel(level)];
    } else if (this.swaps) {
      // Fuera el Tipo X, esté donde esté. Lo que ocupaba su puesto vuelve a manos o al hueco que deja.
      const post = level.extinguisherStations.find((st) => st.id === "station-X" && st.extinguisher !== "X");
      const holder = level.extinguisherStations.find((st) => st.extinguisher === "X");
      if (this.extinguisherType === "X") hand(post?.extinguisher ?? "ABC");
      else if (post && holder) holder.extinguisher = post.extinguisher;
      level.extinguisherStations = level.extinguisherStations.filter((st) => st.id !== "station-X" && st.extinguisher !== "X" && st.extinguisher !== this.extinguisherType);
    } else {
      level.extinguisherStations = level.extinguisherStations.filter((st) => st.extinguisher !== "X");
      if (this.extinguisherType === "X" && !this.xAvailable()) hand((this.scenarioId && getScenario(this.scenarioId)?.extinguisher) || "ABC");
    }
    this.refreshRack();
  }

  private markXUsed() {
    if (this.xUsed || this.tutorial || this.extinguisherType !== "X") return;
    this.xUsed = true;
    this.callbacks.onToast("Usaste el Tipo X: este turno no contará para los récords.", "info");
  }

  // ===================================================================== debug
  /** Debug: salta al piso indicado (1-30). Solo en el Edificio. */
  debugJumpToFloor(floor: number): boolean {
    if (this.demo || this.tutorial || this.scenarioId || this.visit) return false;
    const wasPaused = this.paused;
    this.phase = "playing";
    this.buildLevel(clamp(Math.round(floor), 1, TOP_FLOOR), false);
    this.paused = wasPaused;
    this.checkpoint();
    return true;
  }

  /** Debug: tiempo que queda para la propagación, o para que acabe la oleada. */
  debugSetTime(seconds: number): void {
    if (this.demo || this.tutorial) return;
    if (this.scenarioId) this.scenarioTime = Math.max(1, seconds);
    else this.spreadRemaining = clamp(seconds, 0, this.spreadTotal);
    this.emitHud();
  }

  /** Debug: prende el sitio libre más cercano al jugador. Devuelve qué pasó, para contarlo. */
  debugSpawnFire(fireType: FireType): { ok: boolean; message: string } {
    if (this.demo || this.tutorial || this.phase !== "playing") return { ok: false, message: "Aquí no se pueden generar focos." };
    if (this.fires.length >= MAX_FIRES) return { ok: false, message: `Ya hay ${MAX_FIRES} focos: es el máximo.` };
    const { x, z } = this.player;
    const distance = (s: SpawnPoint) => Math.hypot(s.x - x, s.z - z);
    const free = this.level.spawns.filter((s) => !this.fires.some((f) => f.id === s.furnitureId));
    // Cerca, pero no encima; y antes a la vista que al otro lado de un muro.
    const cost = (s: SpawnPoint) => distance(s) + (distance(s) < DANGER_RADIUS + 0.3 ? 8 : 0) + (clearLine(this.level.walls, x, z, s.x, s.z) ? 0 : 5);
    const spawn = free.sort((a, b) => cost(a) - cost(b))[0];
    if (!spawn) return { ok: false, message: this.place !== this.home ? "En la casona no hay focos: sal al campamento." : "No queda ningún sitio libre." };
    const type = this.scenarioId ? spawn.fireType : fireType;
    this.addFire({ ...spawn, fireType: type }, 0);
    if (!this.scenarioId) {
      this.cleared = false;
      this.floorClearInfo = null;
      this.spreadRemaining = spreadDelayForFireCount(this.fires.length);
      this.updateStairState();
      this.checkpoint();
    }
    this.emitHud();
    return { ok: true, message: `Foco ${type} a ${distance(spawn).toFixed(1)} m de ti.` };
  }

  /** Debug: deja el campamento en calma, listo para una oleada o un desafío. */
  private debugCalmCamp() {
    this.closeScenarioDialogue();
    if (this.camp?.active) this.camp.finish();
    if (this.place !== this.home) this.changePlace("camp");
    if (this.scenarioWaveActive) this.site?.rest();
    this.duel = null;
    this.fires = [];
    this.scenarioWaveActive = false;
    this.scenarioTimedOut = false;
    for (const helper of this.scenarioHelpers) {
      this.actorsGroup.remove(helper.rig.root);
      helper.rig.dispose();
    }
    this.scenarioHelpers = [];
    this.actionCooldown = 0.5;
  }

  /** Debug: apaga todo y, si se pide, tranquiliza a todo el mundo. */
  debugCalm(people: boolean) {
    if (this.demo || this.tutorial) return;
    for (const fire of [...this.fires]) this.extinguishFire(fire);
    this.panic = 0;
    if (people) for (const npc of this.npcs) if (npc.state === "panic") { npc.state = "safe"; npc.panicSign.visible = false; }
    this.updateStairState();
    this.emitHud();
  }
  /** Cualquier interior del mapa actual, para probarlo sin andar hasta allí. */
  get debugWings(): Array<{ id: string; name: string }> { return Object.entries((this.scenarioId && siteOf(this.scenarioId)?.wings) || {}).map(([id, wing]) => ({ id, name: wing.name })); }
  debugWing(id: string | null) { if (this.scenarioId && siteOf(this.scenarioId)) this.changePlace("site", null, id); }
  debugTravel(place: "camp" | "cabin" | "meadow") {
    if (!this.scenarioId || this.site || this.place === place) return;
    this.debugCalmCamp();
    if (place === "cabin") this.travel(place);
    if (place !== "meadow") return;
    Object.assign(this.player, { x: CROSSING.x, z: MEADOW_Z + 2, vx: 0, vz: 0, facing: 0 });
    this.viewCam.reset(0);
    const near = this.pal && this.nav?.nearestFree(1.2, MEADOW_Z + 2.4);
    if (near) Object.assign(this.pal!.npc, near);
    this.updateCamera(0, true);
  }
  debugNight() { this.day.sleep(); this.followClock(true); }
  /** Debug: emblemas de todas las clases, para probar las tiendas. */
  debugTokens(count: number) { for (const id of TOKEN_IDS) this.purse.earn(id, count); this.coins.add(count * 5); this.emitHud(); }

  debugStartWave(size: number) {
    const def = this.scenarioId ? getScenario(this.scenarioId) : undefined;
    if (!def) return;
    this.debugCalmCamp();
    for (const { ally } of this.helpers) if (ally.mode === "rival") ally.setMode("roam");
    this.beginScenarioWave(def, size);
    this.emitHud();
  }

  debugStartDuel(levelId: string) {
    const level = DUEL_LEVELS.find((item) => item.id === levelId);
    if (!level || !this.scenarioId || this.site) return;
    this.debugCalmCamp();
    this.startDuel(level);
  }

  setSprayButton(down: boolean) {
    this.sprayButton = down;
    if (down) audio.init();
  }

  /** Extintor al alcance, en la misma sala. */
  private nearbyStation(): ExtinguisherStation | null {
    const { x, z } = this.player;
    const room = this.level.rooms.find((r) => x >= r.x0 && x < r.x1 && z >= r.z0 && z < r.z1);
    let best: ExtinguisherStation | null = null;
    let reach = 2;
    for (const st of this.level.extinguisherStations) {
      if (room && st.room !== room.id || st.extinguisher === "X" && !this.xAvailable()) continue;
      const d = Math.hypot(st.x - x, st.z - z);
      if (d < reach) { reach = d; best = st; }
    }
    return best;
  }
  /** Extintor al alcance que se puede coger: no vale el mismo que ya se lleva. */
  private isNearExtinguisher(): boolean {
    const station = this.scenarioId && !this.site ? null : this.nearbyStation();
    return !!station && station.extinguisher !== this.extinguisherType;
  }
  /** Junto a otro extintor empieza a contar; lejos, solo se le echa un vistazo al que se lleva. */
  private pressSwap() {
    if (this.ghost) { if (!this.inDialogue && !this.paused) this.turnGhost(); return; }
    if (this.isNearExtinguisher()) this.swapHeld = this.swapQueued = true;
    else this.cycleExtinguisher();
  }
  /** Calmar es una pulsación; cambiar de extintor, un instante de botón (aunque se suelte antes). */
  private updateHold(dt: number, current: PromptOption | null) {
    const act = this.interactHeld || this.interactQueued || this.pad.a;
    const swap = this.swapHeld || this.swapQueued || this.pad.y || this.pad.lb;
    this.swapQueued = false;
    if (!act && !swap) this.holdSpent = false;
    const free = !this.holdSpent && this.phase === "playing" && !this.paused && !this.inDialogue && this.actionCooldown === 0;
    if (!free) { this.hold = null; return; }
    if (act && current?.kind === "rescue" && current.npc) {
      this.hold = null;
      this.holdSpent = true;
      this.interactQueued = false;
      this.actionCooldown = 0.2;
      this.startShake(current.npc);
      this.promptNpc = null;
      this.emitHud();
      return;
    }
    const wants = swap || !!this.hold || act && (!current || current.id === "extinguisher");
    const station = wants && this.isNearExtinguisher() ? this.nearbyStation() : null;
    if (!station) { this.hold = null; return; }
    const t = (this.hold?.id === station.id ? this.hold.t : 0) + dt;
    this.hold = { id: station.id, t };
    if (t < SWAP_HOLD) return;
    this.hold = null;
    this.holdSpent = true;
    this.actionCooldown = 0.2;
    this.cycleExtinguisher();
    this.emitHud();
  }

  /** Dedicated interact control (Action 1): calm, clear rubble, take the stairs. */
  setRescueButton(down: boolean) {
    if (down && !this.interactHeld) this.interactQueued = true;
    this.interactHeld = down;
    if (down) audio.init();
  }

  /** Cambia de personaje jugable, conservando extintor y postura. */
  setHero(id: HeroId) {
    if (id === this.heroId) return;
    this.heroId = id;
    this.redress();
  }
  /** Vuelve a montar a quien se juega: otro personaje u otra ropa. */
  private redress() {
    const id = this.heroId;
    const { position, rotation } = this.rig.root;
    const next = createHero(this.mobile, id);
    next.root.position.copy(position);
    next.root.rotation.copy(rotation);
    next.setExtinguisher(this.extinguisherType);
    next.gear(!this.quests.armed);
    this.actorsGroup.remove(this.rig.root);
    this.rig.dispose();
    this.rig = next;
    this.actorsGroup.add(next.root);
    this.wearPin();
    // Lo escondido cambia con quien lo busca: queso, zanahoria o paleta.
    for (const cheese of this.cheeses) {
      if (cheese.eaten) continue;
      for (const child of [...cheese.group.children]) if (child !== cheese.glow) cheese.group.remove(child);
      this.buildTreat(cheese.group);
    }
  }

  setMutedState(muted: boolean) {
    audio.setMuted(muted);
  }

  setFps(fps: number) {
    this.pacer.setFps(fps, performance.now());
    this.frameAccum = this.frameCount = 0;
  }

  setInsets(top: number, bottom: number, side = 18) {
    this.insets.top = top;
    this.insets.bottom = bottom;
    this.insets.side = side;
  }

  enableTilt() {
    if (this.tiltEnabled) return;
    this.tiltEnabled = true;
    this.tiltBase = null;
    this.tiltHandler = (event: DeviceOrientationEvent) => {
      if (event.beta == null || event.gamma == null) return;
      if (!this.tiltBase) this.tiltBase = { beta: event.beta, gamma: event.gamma };
      const beta = clamp((event.beta - this.tiltBase.beta) / 20, -1, 1);
      const gamma = clamp((event.gamma - this.tiltBase.gamma) / 20, -1, 1);
      this.tilt.x = Math.abs(gamma) < 0.1 ? 0 : gamma;
      this.tilt.y = Math.abs(beta) < 0.1 ? 0 : -beta;
    };
    window.addEventListener("deviceorientation", this.tiltHandler, true);
  }

  disableTilt() {
    this.tiltEnabled = false;
    this.tilt.x = 0;
    this.tilt.y = 0;
    if (this.tiltHandler) window.removeEventListener("deviceorientation", this.tiltHandler, true);
    this.tiltHandler = null;
  }

  // ===================================================================== flow
  /** Inicia el nivel especial "Tipos de Extintores" (no se guarda). */
  startTutorial() {
    audio.init();
    this.resetInput();
    this.runId = "";
    this.score = 0;
    this.panic = 0;
    this.streak = 1;
    this.extinguished = 0;
    this.lastExtinguish = -100;
    this.xUsed = false;
    this.setExtinguisher("ABC");
    this.phase = "playing";
    this.paused = false;
    this.buildLevel(0, false, generateTutorialLevel(), true);
    this.flight = new Flight("tutorial", this.level.rooms.map((r) => ({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2 })));
    this.emitHud();
  }

  /** Termina la presentación: destello blanco y a jugar. */
  skipFlight() {
    if (!this.flight) return;
    const scene = this.cast;
    if (this.flight.kind === "home") { this.house?.finish(); this.callbacks.onToast("¡La cabaña es tuya! Entra: hay sitio de sobra.", "good"); }
    this.flight = null;
    this.resetInput();
    this.runFade(true);
    audio.sfx("clear");
    if (scene) { this.closeEnding(); this.updateCamera(0, true); this.emitHud(); return; }
    this.updateCamera(0, true);
    if (this.scenarioId && !zoneSeen(this.scenarioId)) this.startIntro();
    this.emitHud();
  }

  /** Presentación de la zona: quién habla, por qué paso va y de dónde vino. */
  private intro: { npc: GameNpc; step: number; from: { x: number; z: number } } | null = null;
  private get introDef() { return this.scenarioId ? ZONE_INTROS[this.scenarioId] : undefined; }
  /** En el bosque presenta Nickolai (o Momo, si el jugador es Nickolai). */
  private introHost(): GameNpc | undefined { return this.fox?.npc ?? this.npcs.find((n) => n.name === this.introDef?.host); }
  private startIntro() {
    const npc = this.introHost();
    if (!npc || !this.introDef || !this.scenarioId) return;
    markZone(this.scenarioId);
    this.intro = { npc, step: 0, from: { x: npc.x, z: npc.z } };
    const at = this.nav?.nearestFree(this.player.x + 1.2, this.player.z + 0.5);
    if (at) { npc.x = at.x; npc.z = at.z; }
    npc.vx = npc.vz = 0;
    npc.path = [];
    this.sayIntro();
  }
  private sayIntro() {
    const { intro, introDef } = this;
    if (!intro || !introDef) return;
    const last = intro.step >= introDef.steps.length - 1;
    this.openScenarioDialogue(intro.npc, intro.npc.name, introDef.steps[intro.step], last ? [{ id: "close", label: "¡Vamos allá!" }] : [{ id: "intro:next", label: "Sigue" }, { id: "close", label: "Ya me lo sé" }]);
  }
  /** Quien vino de su puesto a saludar, vuelve a él. */
  private endIntro() {
    const { intro } = this;
    this.intro = null;
    if (!intro || this.helperOf(intro.npc) || Math.hypot(intro.from.x - intro.npc.x, intro.from.z - intro.npc.z) < 3) return;
    this.runFade();
    intro.npc.x = intro.from.x;
    intro.npc.z = intro.from.z;
  }

  /** Cámara en perspectiva, si la escena la pide. */
  private get lens(): THREE.PerspectiveCamera | null {
    return this.flight?.eye ?? this.snap?.eye ?? (this.camp?.firstPerson ? this.camp.eye : this.chasing ? this.viewCam.eye : null);
  }

  /** La vista elegida no es la isométrica. Los ratos libres y minijuegos conservan su propia cámara. */
  private get chasing(): boolean {
    return this.viewCam.mode !== "iso" && !this.demo && !this.arcade && !this.flight && !this.camp?.active && !this.office?.playing;
  }
  setView(mode: ViewMode) {
    if (mode === this.viewCam.mode) return;
    this.viewCam.mode = mode;
    this.viewCam.reset(this.player.facing);
    this.updateView(0);
  }
  /** «Adelante» y «derecha» del mando, según la cámara. */
  private syncAxes() {
    if (this.snap) { this.snap.axes(this.cameraRight, this.cameraUp); return; }
    if (this.chasing) { this.viewCam.axes(this.cameraRight, this.cameraUp); return; }
    this.cameraRight.set(this.cameraDir.z, 0, -this.cameraDir.x).normalize();
    this.cameraUp.set(-this.cameraDir.x, 0, -this.cameraDir.z).normalize();
  }
  private updateView(dt: number) {
    if (this.chasing) {
      // En una charla, la vista se vuelve hacia quien habla.
      if (this.inDialogue && this.speakingActor && this.viewCam.mode !== "andes") this.viewCam.yaw = this.angleLerp(this.viewCam.yaw, this.player.facing, Math.min(1, dt * 5));
      this.viewCam.place(this.player, this.playerFallY + this.playerHeight, this.pinchScale, dt);
    }
    this.snap?.place(this.player, this.playerFallY + this.playerHeight, this.viewCam.solid);
    this.cullDistant(this.viewCam.eye);
    if (this.ceiling) this.ceiling.group.visible = this.chasing || !!this.snap;
    this.turnSigns();
    this.syncAxes();
    const from = { x: this.player.x, y: this.playerHeight, z: this.player.z };
    const { eye } = this.viewCam;
    const sight = this.chasing ? this.tmpV2.set(eye.position.x - from.x, eye.position.y - from.y - 0.8, eye.position.z - from.z) : this.tmpV2.copy(this.viewDir).multiplyScalar(40);
    const reach = Math.max(0.01, sight.length());
    this.seeThrough?.update(dt, from, sight.divideScalar(reach), reach, !this.demo && (this.chasing ? this.viewCam.mode !== "first" : !this.lens), this.camp?.spy ?? null);
  }

  /** Inicia un escenario de supervivencia (no se guarda la partida). */
  startScenario(id: ScenarioId) {
    audio.init();
    this.mate = null;
    this.ancientSeen = false;
    this.quests = new TrailQuests(loadTrail());
    this.larder.detach();
    this.larder = new Larder();
    this.field.detach();
    this.field = new FieldWork(loadField());
    this.day.reset(); this.day.game = { hour: () => this.climate.now.hour, skip: (hours) => this.climate.skip(hours) }; this.lastWeather = null;
    this.night = this.day.night;
    this.xUsed = false;
    this.talkCounts.clear();
    this.resetInput();
    this.runId = "";
    this.score = 0;
    this.panic = 0;
    this.streak = 1;
    this.extinguished = 0;
    this.lastExtinguish = -100;
    this.phase = "playing";
    this.paused = false;
    this.gameOverSent = false;
    this.buildLevel(0, false, generateScenarioLevel(id), false, id, siteOf(id) ? "site" : "camp");
    this.flight = new Flight(id === "gasolinera" || id === "cocina" || id === "servidores" || id === "fundidora" || id === "centro" || id === "laboratorio" || id === "playa" || id === "represa" || id === "reserva" ? id : "forest");
    this.emitHud();
    void this.loadScenarioProgress(id);
    this.jot({ kind: "zone", id });
  }

  /** Entrada al modo en curso, y si ya se leyó lo que tenía guardado. */
  private modeEntry = { ready: false };
  /** Carga los puntos y mejoras guardados del modo. */
  private async loadScenarioProgress(id: ScenarioId) {
    const entry = { ready: false };
    this.modeEntry = entry;
    for (let left = 3; ; left--) {
      try {
        const progress = await loadModeProgress(id);
        if (this.modeEntry !== entry || this.scenarioId !== id) return;
        // Lo ganado mientras se leía se suma a lo guardado.
        this.scenarioPoints += progress?.points ?? 0;
        this.scenarioUpgrade += progress?.upgradeLevel ?? 0;
        break;
      } catch {
        if (this.modeEntry !== entry || this.scenarioId !== id) return;
        if (left <= 0) { this.callbacks.onToast("No se pudieron leer tus puntos: lo que ganes ahora no se guardará.", "info"); return; }
        await new Promise((resolve) => window.setTimeout(resolve, 600));
      }
    }
    entry.ready = true;
    if (this.scenarioPoints) this.saveScenarioProgress();
    const def = getScenario(id);
    if (def) this.globalExtinguishSpeed = Math.max(this.globalExtinguishSpeed, 1 + this.scenarioUpgrade * def.fireControlReduction);
    await this.refreshGlobalExtinguishSpeed();
    this.emitHud();
  }

  /** Recalcula la velocidad global de apagado a partir de todos los modos. */
  private async refreshGlobalExtinguishSpeed() {
    try {
      const all = await loadAllModeProgress();
      let speed = 1;
      for (const progress of all) {
        const def = getScenario(progress.id);
        if (def) speed += progress.upgradeLevel * def.fireControlReduction;
      }
      this.globalExtinguishSpeed = Math.max(this.globalExtinguishSpeed, speed);
    } catch {
      /* Si falla el guardado, se sigue jugando con la velocidad actual. */
    }
  }

  /** Guarda los puntos y mejoras del modo actual. */
  private saveScenarioProgress() {
    // Sin haber leído lo anterior, guardar lo borraría.
    if (!this.scenarioId || !this.modeEntry.ready) return;
    void saveModeProgress({
      id: this.scenarioId,
      points: this.scenarioPoints,
      upgradeLevel: this.scenarioUpgrade,
      updatedAt: Date.now(),
    });
  }

  startRun() {
    this.visit = null;
    audio.init();
    this.resetInput();
    this.runId = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    this.score = 0;
    this.panic = 0;
    this.streak = 1;
    this.extinguished = 0;
    this.lastExtinguish = -100;
    this.xUsed = false;
    this.setExtinguisher("ABC");
    this.phase = "playing";
    this.paused = false;
    this.buildLevel(1, false);
    this.checkpoint();
  }

  pause() {
    if (this.phase !== "playing") return;
    this.paused = true;
    this.resetInput();
    this.checkpoint();
  }

  /** Mirando el mapa: el mundo sigue y quien juega se queda quieto. */
  private reading = false;
  /** Abre el mapa sin parar el tiempo si no hay prisa. Devuelve false cuando toca pausar. */
  openLiveMap(): boolean {
    if (!this.scenarioId || this.scenarioWaveActive || this.duel || this.fires.length > 0 || this.phase !== "playing" || this.paused) return false;
    this.resetInput();
    this.reading = true;
    return true;
  }
  /** Quita o devuelve el aviso de una manta con pícnic. */
  togglePicnic(id: string) { this.larder.toggleMark(id); this.emitHud(); }

  private snap: SnapCam | null = null;
  private photoCall: PhotoCall<GameNpc> | null = null;
  /** El aro del suelo no sale en las fotos. */
  private ringOff = false;
  /** «¡Atención!»: los que están cerca posan unos segundos. Devuelve cuántos son. */
  callPose(): number {
    if (!this.snap) return 0;
    this.endPose();
    const call = new PhotoCall(this.npcs.filter((n) => n.rig.root.visible && !(this.dialogueNpc === n && this.scenarioDialogue)), this.snap.eye.position);
    audio.sfx("rescue", 0.4);
    buzz(10);
    if (call.size) this.photoCall = call;
    if (this.snap.selfie) this.player.facing = this.snap.yaw;
    return call.size;
  }
  private endPose() {
    this.photoCall?.release((npc) => npc.rig);
    this.photoCall = null;
  }
  /** Con la partida en pausa se pasea igual para encuadrar: el fuego y el reloj esperan. */
  private photoWalk(dt: number) {
    const { player } = this;
    const { x, z } = player;
    this.updateMovement(dt);
    // Aunque esté quieto, un fuego no se cruza.
    const hot = (px: number, pz: number) => Math.min(9, ...this.fires.map((f) => Math.hypot(f.spawn.x - px, f.spawn.z - pz)));
    const now = hot(player.x, player.z);
    if (now < 1.5 && now < hot(x, z)) { player.x = x; player.z = z; player.vx = player.vz = 0; }
  }
  /** Saca la Polaroid: el mundo sigue como estaba y solo cambia por dónde se mira. */
  openCamera(): SnapCam | null {
    if (this.phase !== "playing" || this.demo || this.arcade || this.flight || this.camp?.active) return null;
    this.resetInput();
    this.snap = new SnapCam(this.player.facing);
    this.overlay.style.visibility = "hidden";
    return this.snap;
  }
  closeCamera() {
    if (!this.snap) return;
    this.endPose();
    this.resetInput();
    this.snap = null;
    this.overlay.style.visibility = "";
    this.updateCamera(0, true);
  }
  /** Dispara: la foto ya encuadrada, con el nombre de quien sale. */
  shootCamera(): Snapshot | null {
    const { snap } = this;
    if (!snap) return null;
    this.lessonDone("photo");
    audio.sfx("click", 0.9);
    buzz(14);
    const hero = heroInfo(this.heroId).name;
    const seen = snap.subject([
      ...this.npcs.filter((n) => n.rig.root.visible).map((n) => ({ name: n.name ?? "Un conejito", x: n.x, y: 0.6, z: n.z })),
      ...(this.fauna?.beasts ?? []).map((b) => ({ name: b.rig.kind.name, x: b.x, y: b.rig.root.position.y + 0.35, z: b.z })),
    ]);
    const place = this.level.layoutName;
    const caption = snap.selfie ? seen ? `${hero} y ${seen}` : hero : seen ?? place;
    this.prepareView(snap.eye);
    return { shot: this.grab(this.scene, snap.eye, snap.frame), caption, place: caption === place ? "" : place };
  }
  /** Copia el cuadrado central de lo que ve una cámara; `part` es su lado respecto al alto. */
  private grab(scene: THREE.Scene, camera: THREE.Camera, part: number, size = 960): HTMLCanvasElement {
    const { renderer } = this;
    const sharp = Math.min(3, size / (part * this.viewH));
    // Con poca resolución de juego se vuelve a dibujar más fina, solo para la foto.
    const finer = sharp > this.pixelRatio;
    if (finer) { renderer.setPixelRatio(sharp); renderer.setSize(this.viewW, this.viewH, false); }
    this.paint(scene, camera);
    const from = renderer.domElement;
    const side = Math.min(from.width, part * from.height);
    const shot = document.createElement("canvas");
    shot.width = shot.height = size;
    shot.getContext("2d")!.drawImage(from, (from.width - side) / 2, (from.height - side) / 2, side, side, 0, 0, size, size);
    if (finer) { renderer.setPixelRatio(this.pixelRatio); renderer.setSize(this.viewW, this.viewH, false); this.paint(scene, camera); }
    return shot;
  }

  private waypoint: Waypoint | null = null;
  private wayAt = 0;
  /** Señal del mapa: una flecha lleva hasta ella por donde se puede pasar. */
  setWaypoint(spot: { name: string; x: number; z: number } | null) {
    this.waypoint = spot && { ...spot, path: [] };
    this.traceWay();
    this.emitHud();
  }
  private traceWay() {
    const { waypoint: way } = this;
    if (!way) return;
    this.wayAt = this.simTime;
    way.path = this.nav?.path(this.player, way) ?? [{ x: way.x, z: way.z }];
  }

  resume() {
    audio.init();
    this.closeCamera();
    this.reading = false;
    this.paused = false;
    this.pacer.reset(performance.now());
  }

  toMenu() {
    this.phase = "menu";
    this.paused = false;
    this.resetInput();
    this.score = 0;
    this.panic = 0;
    this.streak = 1;
    this.buildMenu();
  }

  /** Fondo de la portada: un rincón vivo, distinto en cada visita. */
  /** Enseña una portada concreta: para revisarlas. */
  debugMenu(id: string) { this.phase = "menu"; this.buildMenu(sceneOf(id)); }
  private buildMenu(scene = pickMenuScene()) {
    this.menu = scene;
    this.night = false;
    const { fire, place, wing } = this.menu;
    if (place === "office") this.buildLevel(this.menu.floor, true);
    else this.buildLevel(0, true, wing ? generateScenarioLevel(place, wing) : undefined, false, place, siteOf(place) ? "site" : "camp");
    if (place !== "office") {
      this.fires = [];
      this.scenarioWaveActive = fire;
      // Los focos, juntos y con campistas cerca: se ve la acción de un vistazo.
      if (fire) {
        const center = this.level.spawns[Math.floor(Math.random() * this.level.spawns.length)];
        const near = [...this.level.spawns].sort((a, b) => Math.hypot(a.x - center.x, a.z - center.z) - Math.hypot(b.x - center.x, b.z - center.z)).slice(0, 5);
        near.forEach((spawn) => this.addFire(spawn, 1));
      }
    }
    this.rig.root.visible = false;
    // Puntos de interés que la cámara recorre despacio.
    const points = fire ? this.fires.map((f) => ({ x: f.spawn.x, z: f.spawn.z })) : this.npcs.map((n) => ({ x: n.x, z: n.z }));
    // Mejor donde hay gente junta y lejos del borde del edificio, que da al vacío.
    const props = place === "office" ? [] : this.level.furniture.filter((f) => f.h > 0.35 && f.w < 5 && f.d < 5);
    const crowd = (p: { x: number; z: number }) => points.filter((q) => Math.hypot(q.x - p.x, q.z - p.z) < 3.2).length
      + Math.min(5, props.filter((f) => Math.hypot(f.x - p.x, f.z - p.z) < 4).length) * 0.5
      + Math.min(0, p.x + this.level.width / 2 - 6) * 0.6 + Math.min(0, p.z - northEdge(this.level) - 6) * 0.6;
    this.menuStops = points.sort((a, b) => crowd(b) - crowd(a)).filter((p, i, all) => all.slice(0, i).every((q) => Math.hypot(q.x - p.x, q.z - p.z) > 3)).slice(0, 5);
    if (!this.menuStops.length) this.menuStops = [{ x: 0, z: 0 }];
    this.menuTime = 0;
    this.updateCamera(0, true);
  }

  nextFloor() {
    audio.init();
    this.resetInput();
    this.panic = Math.max(0, this.panic - 30);
    this.streak = 1;
    this.lastExtinguish = -100;
    this.phase = "playing";
    this.paused = false;
    this.buildLevel(this.floor + 1, false);
    const intro = ERA_INTRO[this.floor];
    if (intro) this.callbacks.onToast(intro, "good");
    this.checkpoint();
  }

  getSnapshot(): RunSave | null {
    if (this.visit || this.demo || this.tutorial || this.scenarioId || this.gameOverSent || (this.phase !== "playing" && this.phase !== "floorclear")) return null;
    return {
      version: 1, generatorVersion: GENERATOR_VERSION, runId: this.runId,
      savedAt: Date.now(), phase: this.phase, floor: this.floor, seed: this.level.seed,
      score: this.score, panic: this.panic, elapsed: this.elapsed,
      extinguished: this.extinguished, streak: this.streak, lastExtinguish: this.lastExtinguish,
      initialFires: this.initialFires, spreadTotal: this.spreadTotal,
      spreadRemaining: Math.max(0, this.spreadRemaining),
      player: { x: this.player.x, z: this.player.z, facing: this.player.facing },
      fires: this.fires.map((f) => ({ id: f.id, hp: f.hp, maxHp: f.maxHp, age: f.age, seed: f.seed })),
      npcs: this.npcs.map((n) => ({ id: n.id, x: n.x, z: n.z, state: n.state })),
      debris: this.debris.map((d) => ({ id: d.id, cleared: d.cleared, progress: d.progress })),
      extinguisher: this.extinguisherType, xUsed: this.xUsed,
      stations: this.level.extinguisherStations.map((st) => ({ id: st.id, extinguisher: st.extinguisher })),
      cleared: this.cleared, floorClear: this.floorClearInfo ? { ...this.floorClearInfo } : null,
    };
  }

  /** Cada extintor donde se dejó. Si lo guardado no cuadra, vale el reparto del piso. */
  private restoreStations(save: RunSave, posts: readonly ExtinguisherStation[]) {
    if (!save.stations) return;
    const saved = save.stations.flatMap(({ id, extinguisher }) => { const post = posts.find((p) => p.id === id); return post ? [{ ...post, extinguisher }] : []; });
    // El Tipo X pudo ganarse o apagarse entre medias: se arregla después.
    const all = [...saved.map((st) => st.extinguisher), save.extinguisher ?? "ABC"].filter((type) => type !== "X");
    if (saved.length !== save.stations.length || new Set(all).size !== all.length || all.length !== EXTINGUISHER_ORDER.length) return;
    this.extinguisherType = save.extinguisher ?? "ABC";
    this.level.extinguisherStations = saved;
    this.syncXStation();
  }

  checkpoint() {
    const snapshot = this.getSnapshot();
    if (!snapshot) return;
    this.lastCheckpoint = performance.now();
    this.callbacks.onCheckpoint(snapshot);
  }

  restoreRun(save: RunSave): boolean {
    if (!validSave(save)) return false;
    const level = generateLevel(save.floor, save.seed);
    if (save.fires.some((f) => !level.spawns.some((s) => s.furnitureId === f.id))) return false;
    // Never throw away a whole run over a position: if the saved spot is now
    // occupied, drop Momo back at the floor entrance and keep everything else.
    const spotBlocked = blocksPoint(levelColliders(level), save.player.x, save.player.z);
    if (spotBlocked) save = { ...save, player: { ...level.playerStart, facing: save.player.facing } };
    this.visit = null;
    this.resetInput();
    const posts = [...level.extinguisherStations, xStationForLevel(level)];
    if (save.extinguisher) this.extinguisherType = save.extinguisher === "X" && !this.xAvailable() ? "ABC" : save.extinguisher;
    this.buildLevel(save.floor, false, level);
    this.restoreStations(save, posts);
    this.runId = save.runId;
    this.phase = save.phase;
    this.paused = false;
    this.score = save.score;
    this.panic = save.panic;
    this.elapsed = save.elapsed;
    this.extinguished = save.extinguished;
    this.xUsed = save.xUsed === true;
    this.streak = save.streak;
    this.lastExtinguish = save.lastExtinguish;
    this.initialFires = save.initialFires;
    this.spreadTotal = save.spreadTotal;
    this.spreadRemaining = save.spreadRemaining;
    this.player = { ...save.player, vx: 0, vz: 0 };
    this.fires = [];
    for (const f of save.fires) {
      const spawn = level.spawns.find((s) => s.furnitureId === f.id)!;
      this.addFire(spawn, f.age);
      Object.assign(this.fires[this.fires.length - 1], f);
    }
    if (save.npcs && save.npcs.length === this.npcs.length) {
      const byId = new Map(this.npcs.map((n) => [n.id, n]));
      for (const saved of save.npcs) {
        const npc = byId.get(saved.id);
        if (!npc) continue;
        npc.x = saved.x; npc.z = saved.z; npc.state = saved.state;
        npc.rig.root.position.set(saved.x, 0, saved.z);
        npc.panicSign.visible = saved.state === "panic";
        if (saved.state === "walk") {
          const path = findPath(level, { x: saved.x, z: saved.z }, level.stairs, this.getActiveColliders());
          if (path) { npc.path = path; npc.pathCursor = 1; }
        }
        npc.stuckTimer = 0;
        npc.lastX = saved.x;
        npc.lastZ = saved.z;
        if (saved.state === "safe") this.initSafeOrbit(npc);
      }
      this.rescuedCount = this.calmed();
    }
    if (save.debris) {
      const byId = new Map(this.debris.map((d) => [d.id, d]));
      for (const saved of save.debris) {
        const entity = byId.get(saved.id);
        if (!entity) continue;
        entity.progress = saved.progress;
        if (saved.cleared) {
          entity.cleared = true;
          this.levelGroup.remove(entity.group);
        }
      }
    }
    this.setExtinguisher(this.extinguisherType);
    this.cleared = save.cleared;
    this.floorClearInfo = save.floorClear ? { ...save.floorClear } : null;
    this.updateStairState();
    this.emitLevelInfo();
    this.updateCamera(0, true);
    this.pacer.reset(performance.now());
    this.emitHud();
    this.checkpoint();
    return true;
  }

  /**
   * Regla de derrota: 12 focos activos en el piso, o 1 foco en cada una de las
   * 11 habitaciones que no son la escalera.
   */
  private allRoomsBurning(): boolean {
    if (this.demo || this.tutorial || this.scenarioId) return false;
    if (this.fires.length >= MAX_FIRES) return true;
    const { burning, rooms } = this.roomsAlight();
    return rooms > 0 && burning === rooms;
  }
  /** Salas que cuentan para perder (todas menos la de la escalera) y cuántas arden. */
  private roomsAlight(): { burning: number; rooms: number } {
    const stairs = this.level.stairs;
    const burningRooms = new Set(this.fires.map((f) => f.spawn.room));
    let requiredRooms = 0, burning = 0;
    for (const room of this.level.rooms) {
      const isStairsRoom = stairs.x >= room.x0 && stairs.x <= room.x1 && stairs.z >= room.z0 && stairs.z <= room.z1;
      if (isStairsRoom) continue;
      requiredRooms++;
      if (burningRooms.has(room.id)) burning++;
    }
    return { burning, rooms: requiredRooms };
  }

  private endGame(cause: string) {
    if (this.gameOverSent) return;
    this.gameOverSent = true;
    this.phase = "gameover";
    this.callbacks.onCheckpoint(null);
    this.resetInput();
    this.spraying = false;
    audio.sfx("gameover");
    buzz([80, 40, 120]);
    this.callbacks.onGameOver({ score: this.score, floor: this.floor, extinguished: this.extinguished, cause, advice: this.coach.advice() });
    this.emitHud();
  }

  // ===================================================================== camera
  private resize() {
    const rect = this.container.getBoundingClientRect();
    this.viewW = Math.max(200, rect.width);
    this.viewH = Math.max(200, rect.height);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(this.viewW, this.viewH, false);
    this.updateCamera(0, true);
    // Cambiar el tamaño vacía el lienzo: se vuelve a dibujar antes de que se vea en negro.
    this.redraw();
  }

  /** Última cámara que dibujó: sirve para repetir el mismo fotograma. */
  private lastShot: { scene: THREE.Scene; camera: THREE.Camera } | null = null;
  private readonly bodies = [this.levelGroup, this.actorsGroup];
  private draw(scene: THREE.Scene, camera: THREE.Camera) {
    withRelief(scene === this.scene, () => this.paint(scene, camera), this.bodies);
    this.lastShot = { scene, camera };
  }
  private redraw() {
    if (this.lastShot && !this.warming) { const { scene, camera } = this.lastShot; withRelief(scene === this.scene, () => this.paint(scene, camera), this.bodies); }
  }
  private finish!: Finish;
  private ambience: Ambience = defaultAmbience(window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0);
  private inertia = new Inertia();
  private carved: HeroRig | null = null;
  private hasWater = false;
  private haze = new THREE.Color();
  setAmbience(prefs: Ambience) {
    this.ambience = prefs;
    showContour(prefs.contour);
    this.finish.set(prefs);
    this.carved = null;
  }
  private paint(scene: THREE.Scene, camera: THREE.Camera) {
    const world = scene === this.scene;
    const open = this.place !== "tent" && this.place !== "cabin";
    this.haze.set(0xf4f1e8).multiply(this.dirLight.color).multiplyScalar(0.2 + Math.min(1, this.dirLight.intensity / 2.3) * 0.62);
    this.finish.render(scene, camera, { world, smooth: this.lit && !this.elegant, earth: open && this.scenarioId === "forest" || this.elegant, outdoors: open && !!(this.level.outside || this.level.wild), water: open && this.hasWater, focus: this.rig.root.position, fog: this.haze, time: performance.now() / 1000 });
  }


  /** Pisadas y altura del suelo del mapa actual. */
  private surfaces: SurfaceMap | null = null;
  private wild: Wildlife | null = null;
  private reader: RabbitRig | null = null;
  private climbView = 0;
  private campFocus = 0;
  /** Altura del jugador: peldaños, bancos, canoa o torre. */
  private get playerHeight(): number {
    const lift = this.climbY + (this.camp?.lift ?? 0) + (this.office?.lift ?? 0) + (this.lounge?.seat ?? 0);
    return lift > 0 || this.camp?.firstPerson ? lift : this.stepY;
  }

  /** Suelo de verdad en ese punto: puentes, troncos o cero. */
  private floorAt(x: number, z: number): number {
    return this.surfaces ? Math.max(this.surfaces.height(x, z), this.surfaces.log(x, z)) : 0;
  }

  /** Suelo bajo cada pie, contado desde los pies de quien camina: puentes, troncos y ladera. */
  private readonly footing = { base: 0, height: (x: number, z: number) => this.floorAt(x, z) + (this.level.relief ? liftAt(x, z) - this.footing.base : 0) };
  private plant(rig: { root: THREE.Object3D; body: THREE.Object3D; footL: THREE.Object3D; footR: THREE.Object3D }) {
    this.footing.base = liftAt(rig.root.position.x, rig.root.position.z);
    plantFeet(rig, this.footing);
  }

  /** Salto de un arroyo en marcha. */
  private leap: { from: { x: number; z: number }; to: { x: number; z: number }; time: number; /** Salto de susto, hacia atrás. */ fright?: boolean } | null = null;
  /** Orilla de enfrente, si se está junto a unas losas de salto. */
  private leapSpot(): { hop: FurnitureDef; to: { x: number; z: number } } | null {
    if (this.leap || !this.scenarioId || this.scenarioTimedOut) return null;
    const { player } = this;
    for (const hop of usableFurniture(this.level)) {
      if (hop.kind !== "hop") continue;
      const [nx, nz] = [Math.sin(hop.rot), Math.cos(hop.rot)];
      const [dx, dz] = [player.x - hop.x, player.z - hop.z];
      const along = dx * nx + dz * nz;
      const side = dx * nz - dz * nx;
      const bank = hop.d / 2 - 0.45;
      if (Math.abs(side) > 1.15 || Math.abs(along) > hop.d / 2 + 0.55) continue;
      const s = along > 0 ? -1 : 1;
      return { hop, to: { x: hop.x + nx * bank * s, z: hop.z + nz * bank * s } };
    }
    return null;
  }
  private startLeap(to: { x: number; z: number }) {
    const { player } = this;
    this.leap = { from: { x: player.x, z: player.z }, to, time: 0 };
    player.vx = player.vz = 0;
    player.facing = Math.atan2(to.x - player.x, to.z - player.z);
    audio.sfx("step", 1);
    for (let i = 0; i < 6; i++) this.puffs.spawn(player.x + rand(-0.2, 0.2), 0.12, player.z + rand(-0.2, 0.2), rand(-0.7, 0.7), rand(0.2, 0.6), rand(-0.7, 0.7), 0.5, 0xe8dcc6, 0.2, 0.4, 0.5);
  }
  private updateLeap(dt: number) {
    const jump = this.leap!;
    jump.time += dt;
    const k = Math.min(1, jump.time / LEAP_TIME);
    const { player } = this;
    player.x = jump.from.x + (jump.to.x - jump.from.x) * k;
    player.z = jump.from.z + (jump.to.z - jump.from.z) * k;
    this.stepY = Math.sin(k * Math.PI) * 0.85;
    if (k < 1) return;
    this.leap = null;
    this.stepY = 0;
    this.grounded = true;
    this.stepAccum = 0;
    this.footstep(player.x, player.z, 1);
    audio.sfx("thud", 0.35);
    for (let i = 0; i < 9; i++) this.puffs.spawn(player.x, 0.12, player.z, rand(-1, 1), rand(0.2, 0.6), rand(-1, 1), 0.6, 0xe8dcc6, 0.22, 0.4, 0.5);
    if (jump.fright) return;
    // Quien acompaña salta justo detrás.
    const { pal } = this;
    const near = pal && Math.hypot(pal.npc.x - player.x, pal.npc.z - player.z) < 9 ? this.nav?.nearestFree(player.x + 0.8, player.z + 0.5) : null;
    if (pal && near) { pal.npc.x = near.x; pal.npc.z = near.z; pal.npc.vx = pal.npc.vz = 0; for (let i = 0; i < 5; i++) this.puffs.spawn(near.x, 0.12, near.z, rand(-0.7, 0.7), 0.4, rand(-0.7, 0.7), 0.5, 0xe8dcc6, 0.2, 0.4, 0.5); }
  }

  /** Los troncos no cortan el paso: se salta encima y se baja al otro lado. */
  private updateStep(dt: number) {
    const { player } = this;
    const floor = this.floorAt(player.x, player.z);
    const next = this.floorAt(player.x + player.vx * 0.11, player.z + player.vz * 0.11);
    const GRAVITY_STEP = 15;
    if (this.grounded) {
      if (next > this.stepY + 0.3) {
        this.stepV = Math.sqrt(2 * GRAVITY_STEP * (next - this.stepY + 0.2));
        this.grounded = false;
        audio.sfx("step", 0.7);
      } else if (floor < this.stepY - 0.3) {
        this.stepV = 1.2;
        this.grounded = false;
      } else this.stepY = floor;
    }
    if (this.grounded) return;
    this.stepV -= GRAVITY_STEP * dt;
    this.stepY += this.stepV * dt;
    if (this.stepV > 0 || this.stepY > floor) return;
    this.stepY = floor;
    this.stepV = 0;
    this.grounded = true;
    this.footstep(player.x, player.z, 0.9);
  }

  private updateCamera(dt: number, snap = false) {
    const aspect = this.viewW / this.viewH;
    let halfH: number;
    let shiftX = 0;
    let talkShift = 0;
    let yaw = 0;
    if (this.demo) {
      // Portada: de cerca, de un rincón a otro y con un vaivén lento. El encuadre
      // deja la escena en el hueco que no tapa el papel del menú.
      this.menuTime += dt;
      const stay = 13;
      const n = this.menuStops.length;
      const at = this.menuTime / stay;
      const from = this.menuStops[Math.floor(at) % n];
      const to = this.menuStops[(Math.floor(at) + 1) % n];
      const k = clamp(((at % 1) - 0.62) / 0.38, 0, 1);
      const ease = k * k * (3 - 2 * k);
      this.cameraTarget.set(from.x + (to.x - from.x) * ease, 0.35, from.z + (to.z - from.z) * ease);
      yaw = Math.sin(this.menuTime * 0.11) * 0.2;
      const wide = aspect > 1;
      halfH = wide ? 3.5 : Math.min(6.4, 3.4 / aspect);
      // En el teléfono tumbado el papel va a la derecha; en pantallas altas, a la izquierda.
      if (wide) shiftX = halfH * aspect * (this.viewH <= 480 ? 0.48 : -0.42);
      else talkShift = 0.24;
    } else {
      const portrait = aspect < 1;
      const landscapeMobile = this.mobile && aspect >= 1;
      // Anchura visible de mundo; en retrato móvil no encoger ni
      // reutilizar el insets del escritorio, sino dar aire vertical.
      let span: number;
      // Una sala (6.5 × 6.5) ocupa unas 7 unidades de alto y 9 de ancho en
      // esta vista: se encuadra una habitación con un poco de las vecinas.
      if (portrait) span = 7.5;
      else if (landscapeMobile) span = 6.6;
      else span = 6.7;
      span /= this.closeness;
      // Entre gigantes hace falta ver un poco más lejos.
      if (this.place === "ancient") span *= 1.28;
      halfH = portrait ? span / 2 / aspect : span / 2;
      if (portrait && this.mobile) halfH = Math.max(halfH, span / 2 * 1.15);
      const lead = 0.42;
      const tx = clamp(this.player.x + this.player.vx * lead, -this.level.width / 2 + 1.6, this.level.width / 2 - 1.6);
      const tz = clamp(this.player.z + this.player.vz * lead, northEdge(this.level) + 1.6, (this.lab?.south ?? southEdge(this.level)) - 1.6);
      const k = snap ? 1 : 1 - Math.exp(-5.5 * dt);
      // Conversación: la cámara se acerca a quien habla y deja sitio al texto.
      const actor = this.speakingActor;
      this.talkFocus += ((actor ? 1 : 0) - this.talkFocus) * (1 - Math.exp(-5 * dt));
      if (this.talkFocus < 0.002) this.talkFocus = 0;
      if (actor) {
        const near = Math.hypot(actor.x - this.player.x, actor.z - this.player.z) < 3 ? 0.66 : 1;
        this.talkPoint.x = this.player.x + (actor.x - this.player.x) * near;
        this.talkPoint.z = this.player.z + (actor.z - this.player.z) * near;
      }
      const awe = this.guide?.awe;
      if (this.signLook && !this.scenarioDialogue) this.signLook = null;
      const scene = this.signLook ?? this.camp?.focus ?? this.quests.focus ?? this.larder.focus ?? this.care?.focus ?? (this.meal && !this.meal.quick ? { x: this.player.x, z: this.player.z } : null) ?? (awe ? this.sighting ? { x: this.sighting.at.x * 0.72 + this.player.x * 0.28, z: this.sighting.at.z * 0.72 + this.player.z * 0.28 } : { x: (this.player.x + awe.subject.x) / 2, z: (this.player.z + awe.subject.z) / 2 } : null);
      const goalX = actor ? this.talkPoint.x : scene?.x ?? tx;
      const goalZ = actor ? this.talkPoint.z : scene?.z ?? tz;
      this.cameraTarget.x += (goalX - this.cameraTarget.x) * k;
      this.cameraTarget.z += (goalZ - this.cameraTarget.z) * k;
      const f = this.talkFocus * this.talkFocus * (3 - 2 * this.talkFocus);
      const close = portrait ? 3.3 / 2 / aspect : 3.3 / 2;
      halfH = (halfH * (1 - f) + close * f) / (1 - f + this.pinchScale * f);
      this.climbView += (this.playerHeight * 0.8 - this.climbView) * k;
      this.cameraTarget.y = 0.5 * f + this.climbView;
      // Un rato libre se mira de cerca.
      this.campFocus += ((this.signLook ? 0.55 : awe ? this.sighting ? 0.5 : 0.36 : this.meal && !this.meal.quick ? 0.52 : this.quests.cleaning ? 0.5 : this.quests.busy || this.larder.busy || this.care?.busy ? 0.3 : this.camp?.closeness ?? 0) - this.campFocus) * (snap ? 1 : 1 - Math.exp(-4 * dt));
      halfH *= 1 - this.campFocus * (1 - f);
      talkShift = f * (portrait ? 0.1 : 0.17);
    }
    halfH *= 1 - this.zoomPunch * 0.045;
    halfH *= this.pinchScale;
    // Al hablar o comer la vista baja un poco: bajo el ala del sombrero hay una cara.
    this.mealFocus += ((this.meal && !this.meal.quick ? 1 : 0) - this.mealFocus) * (snap ? 1 : 1 - Math.exp(-4 * dt));
    const low = this.demo ? 0 : Math.max(this.talkFocus, this.mealFocus);
    const dir = this.viewDir.copy(this.cameraDir);
    if (low > 0.002) { const s = low * low * (3 - 2 * low); dir.y *= 1 - 0.36 * s; dir.normalize(); }
    if (yaw) dir.applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
    this.camera.position.copy(this.cameraTarget).addScaledVector(dir, 40);
    this.camera.lookAt(this.cameraTarget);
    if (this.demo) this.fx.setBillboard(this.camera.quaternion);
    const halfW = halfH * aspect;
    const sx = (Math.random() - 0.5) * this.shake * 0.3;
    const sy = (Math.random() - 0.5) * this.shake * 0.24;
    this.camera.left = -halfW + shiftX + sx;
    this.camera.right = halfW + shiftX + sx;
    const shiftY = -halfH * talkShift;
    this.camera.top = halfH + sy + shiftY;
    this.camera.bottom = -halfH + sy + shiftY;
    this.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld();

    const pxPerUnit = (this.viewH * this.pixelRatio) / (2 * halfH);
    this.water.setScale(pxPerUnit);
    this.puffs.setScale(pxPerUnit);
    this.embers.setScale(pxPerUnit);
    this.confetti.setScale(pxPerUnit);

    if (this.dirLight.castShadow) {
      const focus = this.cameraTarget;
      this.dirLight.position.copy(focus).add(this.lightOffset);
      this.dirLight.target.position.copy(focus);
      const size = 11;
      const cam = this.dirLight.shadow.camera;
      if (cam.right !== size) {
        cam.left = -size;
        cam.right = size;
        cam.top = size;
        cam.bottom = -size;
        cam.updateProjectionMatrix();
      }
    }
  }

  // ===================================================================== loop
  private tick = (now: number) => {
    if (this.disposed) return;
    this.raf = requestAnimationFrame(this.tick);
    if (this.suspended) return;
    const dt = this.pacer.step(now);
    if (dt === null) return;
    this.simTime += dt;
    this.eatAnim = Math.max(0, this.eatAnim - dt);
    this.shake = Math.max(0, this.shake - dt * 2.4);
    this.zoomPunch = Math.max(0, this.zoomPunch - dt * 3);

    const running = this.phase === "playing" && !this.paused && !this.veil.busy && !this.veil.waiting;
    standAt(this.player.x, this.player.z);
    audio.setTheme(this.zoneTheme());
    this.gyro?.step(dt, running && !this.inDialogue && this.gyroLook);
    if (this.arcade) {
      if (running) this.updateArcade(dt);
      this.arcade.resize(this.viewW / this.viewH);
      this.draw(this.arcade.scene, this.arcade.camera);
      this.updateOverlay(false);
      this.hudAccum += dt;
      if (running && this.hudAccum > 0.05) { this.hudAccum = 0; this.emitHud(); }
      this.adaptQuality(dt, running);
      return;
    }
    if (running && this.flight) {
      if (this.flight instanceof Ending) this.updateEnding(this.flight, dt);
      else {
        const { time } = this.flight;
        this.flight.update(dt);
        if (this.retreat === "scene") { this.brigade?.update(dt, this.simTime); if (Math.random() < dt * 9) this.reserveKit.puff(this.player.x, 1, this.player.z, 0x5a5450, 0.3); }
        if (this.flight.kind === "home") this.tickWorks(time, this.flight.time);
        if (this.flight.done) this.skipFlight();
      }
    } else if (running) {
      if (!this.inDialogue) this.elapsed += dt;
      if (this.scenarioId === "forest" && this.modeEntry.ready && home.track(this.scenarioPoints)) { audio.sfx("rescue"); this.callbacks.onToast("El bosque habla de ti. Anya quiere verte en su casona.", "good"); }
      if (this.ghost && !this.inDialogue) this.moveGhost(Math.min(dt, 0.1));
      const steps = Math.max(1, Math.ceil(dt / MAX_STEP));
      for (let i = 0; i < steps && this.phase === "playing" && !this.paused; i++) this.simulate(dt / steps);
      if (now - this.lastCheckpoint > 2000) this.checkpoint();
    } else if (this.snap && this.phase === "playing" && this.paused) {
      const steps = Math.max(1, Math.ceil(dt / MAX_STEP));
      for (let i = 0; i < steps; i++) this.photoWalk(dt / steps);
    }
    if (this.photoCall && this.snap) {
      this.photoCall.step(dt, this.snap.eye.position);
      if (this.photoCall.over) this.endPose();
    }
    this.animate(dt, running);
    this.updateCamera(dt);
    this.updateView(running ? dt : 0);
    const view = this.lens;
    if (view) this.prepareView(view);
    this.setHorizon(!!view);
    if (view) this.andes?.group.position.set(this.player.x, 0, this.player.z);
    if (this.warmNext) this.warmShot(view ?? this.camera);
    if (!this.warming) this.draw(this.scene, view ?? this.camera);
    this.updateOverlay(running && !this.inDialogue && !this.camp?.active && !this.flight);

    this.hudAccum += dt;
    if (running && this.hudAccum > 0.1) {
      this.hudAccum = 0;
      this.emitHud();
    }
    this.adaptQuality(dt, running);
  };

  private adaptQuality(dt: number, running: boolean) {
    if (!running) return;
    this.frameAccum += dt;
    this.frameCount++;
    if (this.frameCount < 90) return;
    // Se compara con el límite elegido: a 30 fps, 33 ms por fotograma es ir perfecto.
    const load = this.pacer.load(this.frameAccum / this.frameCount);
    this.frameAccum = 0;
    this.frameCount = 0;
    if (load > 1.25 && this.pixelRatio <= 1 && this.ambience.auto) {
      // Nadie la ha elegido y el equipo va justo: se baja un escalón.
      const next = lighter(this.ambience);
      if (next) { this.setAmbience(next); this.callbacks.onAmbience(next); }
    } else if (load > 1.25 && this.pixelRatio > 1) {
      this.pixelRatio = Math.max(1, this.pixelRatio - 0.25);
      this.resize();
    } else if (load < 1.04 && this.pixelRatio < Math.min(this.maxPixelRatio, this.mobile ? 1.6 : 1.75)) {
      this.pixelRatio = Math.min(this.maxPixelRatio, this.pixelRatio + 0.1);
      this.resize();
    }
  }

  private simulate(dt: number) {
    this.pollGamepad(dt);
    this.updateTutorialSpeech(dt);
    this.voiceEnergy *= Math.exp(-13 * dt);
    this.actionCooldown = Math.max(0, this.actionCooldown - dt);
    if (this.inDialogue) {
      this.updateTalkScene(dt);
      return;
    }
    if (this.camp?.active) {
      this.updateCampLife(dt);
      return;
    }
    if (this.office?.playing) {
      this.updateOfficePlay(dt);
      return;
    }
    if (this.quests.busy || this.larder.busy || this.care?.busy || this.trek?.busy) {
      this.guide?.end();
      this.player.vx = this.player.vz = 0;
      this.interactQueued = false;
      this.promptOptions = [];
      this.showPrompt();
      this.updateNpcs(dt);
      return;
    }
    if (this.sighting && !this.sighting.update(dt, !this.guide?.awe)) { this.sighting.dispose(); this.sighting = null; }
    if (this.guide && this.updateGuide(dt)) return;
    if (this.scenarioId) this.updateScenario(dt);
    if (this.gameOverSent || this.phase !== "playing") return;
    this.updateMovement(dt);
    const wasNearHeat = this.nearHeat;
    this.updateCombat(dt);
    this.updateNpcs(dt);
    this.keepApart(dt);
    this.updateInteractables(dt);
    this.updateShake(dt);
    if (this.phase !== "playing") return;

    this.freeFromGate();
    this.updateTutorialGuide(dt);
    this.updatePlayerFall(dt);
    this.updateLinger(dt);

    // El jugador y el científico ya están en el siguiente cuarto: retoma la clase.
    if (this.tutorial && this.tutorialPhase === "guide" && this.guideHolePhase === "none") {
      const room = this.level.rooms.find(
        (r) => this.player.x >= r.x0 && this.player.x < r.x1 && this.player.z >= r.z0 && this.player.z < r.z1
      );
      if (room && room.id > this.tutorialRoom && room.id < TUTORIAL_STAGES.length && room.id === this.guideReadyRoom) {
        this.beginTutorialRoom(room.id);
      } else if (room && this.guideReadyRoom > 0 && room.id > this.guideReadyRoom && this.simTime - this.aheadNudge > 7) {
        // Se ha saltado una sala: la clase espera un cuarto más atrás.
        this.aheadNudge = this.simTime;
        this.tutorialGuideMessage = "¡Eh, te has adelantado! Vuelve a este cuarto, que aquí sigue la clase.";
        this.setTutorialSpeech(this.tutorialGuideMessage);
        this.emitHud();
      }
    }

    this.updateTutorialRescueTimers(dt);

    if (!this.demo && !this.tutorial && this.allRoomsBurning()) {
      this.endGame(this.fires.length >= MAX_FIRES ? `Se juntaron ${MAX_FIRES} focos a la vez.` : "El fuego alcanzó todas las salas de la planta.");
      return;
    }

    if (!this.tutorial && !this.scenarioId && !this.cleared && this.fires.length > 0) {
      const limit = spreadDelayForFireCount(this.fires.length);
      if (this.spreadRemaining > limit) this.spreadRemaining = limit;
      this.spreadRemaining -= dt;
      if (this.spreadRemaining <= 0) {
        if (this.fires.length >= MAX_FIRES) {
          this.panic = Math.min(100, this.panic + 16);
          this.spreadRemaining = spreadDelayForFireCount(this.fires.length);
          this.shake = Math.max(this.shake, 0.5);
          this.callbacks.onToast("¡EL FUEGO ESTÁ FUERA DE CONTROL!", "fire");
          audio.sfx("spread");
        } else {
          this.spreadFire();
        }
      }
    }

    let heat = false;
    let nearest = Infinity;
    for (const fire of this.fires) {
      if (fire.age < 0) continue;
      const d = Math.hypot(this.player.x - fire.spawn.x, this.player.z - fire.spawn.z);
      if (!clearLine(this.level.walls, this.player.x, this.player.z, fire.spawn.x, fire.spawn.z)) continue;
      nearest = Math.min(nearest, d);
      if (d < DANGER_RADIUS) heat = true;
      if (d < 3.8) this.panic += (1 - d / 3.8) * (5 + this.floor * 0.55) * dt;
    }
    if (heat && !wasNearHeat) {
      this.shake = Math.max(this.shake, 0.15);
      buzz(15);
    }
    this.nearHeat = heat;
    if (nearest > 3.8) this.panic -= 3.2 * dt;
    if (this.fires.length === 0) this.panic -= 4.5 * dt;
    this.panic = clamp(this.panic, 0, 100);

    // El fuego solo se oye de cerca, y chisporrotea más cuanto más cerca.
    let crackle = 0;
    for (const fire of this.fires) {
      if (fire.age >= 0) crackle = Math.max(crackle, this.hearing(fire.spawn.x, fire.spawn.z, FIRE_HEARING));
    }
    this.crackle = crackle;

    const s = this.level.stairs;
    const ds = Math.hypot(this.player.x - s.x, this.player.z - s.z);
    if (!this.scenarioId && !this.cleared && ds < 1.6 && this.elapsed - this.lastStairNudge > 3) {
      this.lastStairNudge = this.elapsed;
      this.callbacks.onToast(
        this.tutorial ? "APAGA EL FUEGO PARA ABRIR LA PUERTA" : `ESCALERA CERRADA: QUEDAN ${this.fires.length} FOCOS`,
        "info"
      );
    }
  }

  /** A: interactuar. X o RT: extintor. Y o LB: cambiar de tipo. RB: otra opción. B: dejar. */
  private pollGamepad(dt: number) {
    const pad = readPad();
    const before = this.pad;
    this.pad = pad ?? emptyPad();
    const { move, look } = this.pad;
    // Lo que venía pulsado de un menú no cuenta hasta soltarlo.
    if (this.padStale) {
      const { a, b, x, y, rt } = this.pad;
      if (a || b || x || y || rt) Object.assign(this.pad, { a: false, b: false, x: false, y: false, rt: false });
      else this.padStale = false;
    }
    const now = this.pad;
    const hit = (key: PadButton) => now[key] && !before[key];
    if (!bindings.pad && pad && (move.x || move.y || look.x || look.y || now.a || now.b || now.x)) { bindings.pad = true; this.emitHud(); }
    if (this.chasing && !this.inDialogue && !this.arcade && !this.camp?.active) this.viewCam.look(look.x * 2.7 * bindings.padSpeed * dt, look.y * 1.6 * bindings.padSpeed * dt);
    const grip = now.a || now.x || now.rt;
    const gripped = before.a || before.x || before.rt;
    if (this.inDialogue) {
      if (hit("a") || hit("x")) this.interactQueued = true;
      else if (hit("b")) {
        const out = this.scenarioDialogue?.options?.find((option) => option.id === "close");
        if (out) this.chooseDialogue(out.id); else if (!this.scenarioDialogue?.options) this.interactQueued = true;
      }
      return;
    }
    if (this.arcade) {
      // Un ratón quieto no le disputa el control al mando.
      if (move.x || move.y || look.x || look.y || grip) this.arcade.input.at = null;
      if (hit("b")) return this.activityLeave();
      if (hit("rb") || hit("lt")) this.activityChoose("scope");
      for (const key of ["y", "lb"] as const) { const own = this.arcade.padKeys[key]; if (own && hit(key)) this.activityChoose(own); }
      if (grip && !gripped && this.arcade.over) this.arcade.tap();
      else if (grip !== gripped) this.arcade.press(grip);
      return;
    }
    if (this.camp?.active) {
      if (hit("b")) return this.activityLeave();
      if (grip !== gripped) this.camp.press(grip);
      if (grip && !gripped) this.camp.tapAction();
      return;
    }
    if ((hit("y") || hit("lb")) && this.ghost) this.turnGhost(); else if ((hit("y") || hit("lb")) && !this.isNearExtinguisher()) this.cycleExtinguisher();
    if (hit("rb")) this.swapPrompt();
    if (hit("b") && this.office?.playing) this.office.leave();
    if (hit("b") && this.lounge && !this.lounge.held && !this.inDialogue) this.leaveLounge();
    if (hit("a")) {
      this.interactQueued = true;
    }
  }
  /** Con dos manos, las letras mueven y las flechas quedan para apuntar. */
  private twinInput() {
    const k = this.pressedKeys;
    const x = Number(k.has("KeyD")) - Number(k.has("KeyA")) + this.virtualInput.x + this.pad.move.x;
    const y = Number(k.has("KeyW")) - Number(k.has("KeyS")) + this.virtualInput.y + this.pad.move.y;
    const size = Math.max(1, Math.hypot(x, y));
    return { x: x / size, y: y / size };
  }
  /** Palanca izquierda y teclado, más la derecha: en los ratos libres apuntan las dos. */
  private aimInput() {
    const input = this.readInput();
    return { x: clamp(input.x + this.pad.look.x * bindings.padSpeed, -1.6, 1.6), y: clamp(input.y - this.pad.look.y * bindings.padSpeed, -1.6, 1.6) };
  }

  // ------------------------------------------------------------------ oficina en calma
  private createOfficeLife(): OfficeLife {
    return new OfficeLife({
      level: this.level, world: this.levelGroup, audio, fx: this.fx, water: this.water, puffs: this.puffs, confetti: this.confetti, player: this.player,
      heroKind: () => heroInfo(this.heroId).kind,
      scene: (scene, at) => this.scenes.play(scene, at),
      colliders: () => this.getActiveColliders(),
      bodies: () => this.npcs,
      hearing: (x, z, range) => this.hearing(x, z, range),
      needy: () => this.crowd?.needy() ?? [],
      rest: this.scenarioId ? () => {
        this.runFade();
        this.day.sleep();
        this.followClock(true);
        this.callbacks.onToast(this.night ? "Se ha hecho de noche. Fuera brillan las luciérnagas." : "¡Buenos días! Ya entra el sol.", "good");
      } : undefined,
    });
  }

  /** Cuántos están ya tranquilos, sin contar a quien nunca se inmutó. */
  private calmed() { return this.npcs.filter((n) => n.state !== "panic" && !n.carefree).length; }

  /** Compañeros que se calman entre sí y cabras a las que nada detiene. */
  private createCrowd() {
    return new TowerCrowd<GameNpc>({
      level: this.level, player: this.player, puffs: this.puffs, embers: this.embers, confetti: this.confetti,
      npcs: () => this.npcs,
      colliders: () => this.getActiveColliders(),
      settled: () => this.settled,
      fires: () => this.fires,
      item: (id) => this.office?.itemOf(id) ?? null,
      say: (npc, text) => { if (Math.hypot(npc.x - this.player.x, npc.z - this.player.z) < 9) this.murmur(npc, text, true); },
      calm: (npc, by) => {
        npc.state = "safe";
        npc.panicSign.visible = false;
        this.initSafeOrbit(npc);
        this.rescuedCount = this.calmed();
        for (let i = 0; i < 10; i++) this.puffs.spawn(npc.x, 0.6, npc.z, rand(-0.8, 0.8), rand(0.6, 1.6), rand(-0.8, 0.8), 1, 0xa9e6b8, 0.14, 0.4, 0.7);
        audio.sfx("rescue", Math.max(0.1, this.hearing(npc.x, npc.z, 8)));
        this.callbacks.onToast(`${by.name} calmó a ${npc.name}.`, "good");
        this.checkpoint();
      },
      warn: (npc) => !this.visit && this.callbacks.onToast(`${npc.name} está haciendo de las suyas. Háblale para distraer su atención.`, "info"),
      ignite: (spawn, npc, how) => {
        if (this.visit) return;
        this.addFire(spawn, -0.45);
        this.panic = Math.min(100, this.panic + 4);
        audio.sfx("spread");
        this.callbacks.onToast(`¡Nuevo foco! ${npc.name} ${how}.`, "fire");
        this.checkpoint();
      },
    });
  }

  /** Nada arde: se vuelve al trabajo, aunque quede alguien por calmar. */
  private get settled(): boolean {
    return !!this.office && this.cleared && this.fires.length === 0;
  }

  /** Un gesto con un mueble: andar o volver a pulsar lo termina. */
  private updateOfficePlay(dt: number) {
    const office = this.office!;
    const input = this.readInput();
    this.player.vx = this.player.vz = 0;
    this.spraying = false;
    this.stillTime = 0;
    this.updateNpcs(dt);
    this.promptKind = null;
    this.promptTarget = null;
    this.promptOffice = null;
    this.safeTalk = null;
    if (office.playing && this.mustRise) { office.stop(); return; }
    this.promptOptions = office.seated ? this.restingChoices(() => office.leave()) : [];
    const current = this.showPrompt();
    if (this.actionCooldown === 0) {
      if (this.interactQueued) {
        this.interactQueued = false;
        if (current?.run) { this.promptChoice = null; current.run(); this.emitHud(); } else office.leave();
        // Se abrió la charla: el asiento espera.
        if (this.inDialogue) return;
      }
      else office.steer(this.cameraRight.x * input.x + this.cameraUp.x * input.y, this.cameraRight.z * input.x + this.cameraUp.z * input.y);
    } else if (Math.hypot(input.x, input.y) < 0.25) {
      // Mando suelto nada más sentarse: el siguiente empujón ya cuenta.
      office.steer(0, 0);
    }
    this.interactQueued = false;
    office.update(dt);
    if (!office.playing) this.actionCooldown = 0.35;
  }

  /** En un piso despejado, remolonear trae a Buu y quedarse quieto abre un agujero. */
  private updateLinger(dt: number) {
    if (!this.office || !this.cleared || this.phase !== "playing" || this.playerFallPhase !== "none") return;
    const moving = Math.hypot(this.player.vx, this.player.vz) > 0.25;
    this.stillTime = moving || this.interactHeld ? 0 : this.stillTime + dt;
    if (moving) this.lingerTime += dt;
    if (this.stillTime > HOLE_AFTER && this.climbY === 0) {
      this.stillTime = 0;
      this.checkpoint();
      this.startPlayerFall();
      return;
    }
    if (!this.buuSeen && this.lingerTime > (buuCount() >= BUU_GOAL ? BUU_FRIEND_AFTER : BUU_AFTER)) this.summonBuu();
    this.updateBuu(dt);
  }

  private summonBuu() {
    const spot = buuCorner(this.level, this.player, this.getActiveColliders());
    this.lingerTime = (buuCount() >= BUU_GOAL ? BUU_FRIEND_AFTER : BUU_AFTER) - 8;
    if (!spot) return;
    this.buuSeen = true;
    const npc = this.makeNpc({ id: "buu", roomId: 0, x: spot.x, z: spot.z }, undefined, { role: "nino", name: "Buu", homeX: spot.x, homeZ: spot.z, homeRadius: 0 }, this.who === "buu" ? BUU_COSPLAY : BUU_SHEET);
    npc.role = null;
    npc.job = this.who === "buu" ? "Fantasma suplente" : "Fantasma del Edificio X";
    this.buu = { npc, outX: spot.outX, outZ: spot.outZ, age: 0, leaving: false, talks: 0 };
    npc.facing = Math.atan2(-spot.outX || 0.01, -spot.outZ);
    audio.office("boo", 0.7);
    for (let i = 0; i < 10; i++) this.puffs.spawn(spot.x, 0.3, spot.z, rand(-0.7, 0.7), rand(0.3, 1.3), rand(-0.7, 0.7), rand(0.7, 1.2), 0xf6f3ff, 0.24, 0.6, 0.3);
  }

  private updateBuu(dt: number) {
    const { buu } = this;
    if (!buu?.leaving) return;
    // Se va flotando a través del muro de fuera, sin tropezar con nada.
    buu.age += dt;
    const { npc } = buu;
    npc.vx = buu.outX * 1.1;
    npc.vz = buu.outZ * 1.1;
    npc.x += npc.vx * dt;
    npc.z += npc.vz * dt;
    npc.y = Math.min(0.35, buu.age * 0.3);
    npc.rig.root.scale.setScalar(clamp((3 - buu.age) * 1.4, 0.01, 1));
    if (buu.age > 3) {
      this.clearBuu();
      this.callbacks.onBuuGone();
    }
  }

  private animateBuu(t: number, dt: number) {
    const { npc, leaving } = this.buu!;
    const talking = this.dialogueNpc === npc && this.scenarioDialogue !== null;
    npc.rig.root.position.set(npc.x, (npc.y ?? 0) + (leaving ? Math.sin(t * 5) * 0.05 : 0), npc.z);
    npc.panicSign.visible = false;
    const goal = talking ? this.talkAngle(npc, this.player) : leaving ? Math.atan2(npc.vx, npc.vz) : Math.atan2(this.player.x - npc.x, this.player.z - npc.z);
    npc.facing = this.angleLerp(npc.facing, goal, dt * 6);
    npc.rig.root.rotation.y = npc.facing;
    animateRabbit(npc.rig, "walk", false, 0, t, dt, talking ? "talk" : "cheer", talking ? this.voiceEnergy : 0);
    if (talking) { this.acting.pose(npc.rig, t, dt, this.voiceEnergy); meetEyes(npc.rig, npc.facing, npc, this.player); }
  }

  private clearBuu() {
    if (!this.buu) return;
    this.actorsGroup.remove(this.buu.npc.rig.root);
    this.buu.npc.rig.dispose();
    this.buu = null;
  }

  private talkToBuu() {
    const { buu } = this;
    if (!buu) return;
    const talk = buuTalk(buuCount(), this.who === "buu");
    const at = Math.min(buu.talks, talk.lines.length - 1);
    const last = at === talk.lines.length - 1;
    this.openScenarioDialogue(buu.npc, "Buu", talk.lines[at], last
      ? [{ id: "close", label: talk.bye }]
      : [{ id: "buu-more", label: talk.asks[at] }, { id: "close", label: "Dejarlo tranquilo" }]);
    buu.talks += 1;
    audio.office("boo", 0.6);
    if (last) buu.leaving = true;
  }

  /** La IA de las supercomputadoras: una página de su historia por visita y, después, charla. */
  private nimboPage = 0;
  private talkToNimbo(option = "") {
    const say = (text: string, options: ScenarioDialogueOption[]) => {
      this.openScenarioDialogue(null, "Nimbo", text, options);
      if (this.scenarioDialogue) Object.assign(this.scenarioDialogue, { role: "IA del Edificio X", tone: "#2f7f9a" });
      this.emitHud();
    };
    const bye = { id: "close", label: "Hasta luego, Nimbo" };
    const chat = { id: "nimbo:chat", label: "Cuéntame algo" };
    if (option.startsWith("nimbo:reply")) {
      const reply = NIMBO_STORY[this.nimboPage]?.replies[Number(option.slice(-1))];
      if (reply) { countNimbo(); say(reply[1], [{ id: "nimbo:next", label: this.nimboPage + 1 < NIMBO_STORY.length ? "Sigue contándome" : "Quedarme un rato" }, chat, bye]); return; }
    }
    this.nimboPage = nimboTalks();
    const page = option === "nimbo:chat" ? undefined : NIMBO_STORY[this.nimboPage];
    if (page) say(page.say, [...page.replies.map(([label], i) => ({ id: `nimbo:reply${i}`, label })), bye]);
    else say(this.nextLine("nimbo", NIMBO_CHAT), [chat, bye]);
  }

  /** Rato libre: el campamento sigue a lo suyo y los mandos son de la actividad. */
  /** Comentarios de naturaleza. Devuelve true mientras hace parar a mirar algo. */
  private updateGuide(dt: number): boolean {
    const guide = this.guide!;
    const { pal } = this;
    const sage = pal && pal.kind !== "fox" ? pal.npc : null;
    const input = this.readInput();
    const free = !this.scenarioWaveActive && !this.scenarioTimedOut && !this.duel && this.fires.length === 0 && !this.spraying && !this.sprayHeld && !this.sprayButton
      && !!sage && Math.hypot(sage.x - this.player.x, sage.z - this.player.z) < 5;
    guide.update(dt, sage?.name ?? null, free, Math.hypot(input.x, input.y) > 0.3);
    if (guide.awe?.creature && this.sighting?.creature !== guide.awe.creature) {
      this.sighting?.dispose();
      const { subject, creature } = guide.awe;
      // Delante de lo señalado, del lado de la cámara: nada lo tapa.
      const spot = { x: subject.x + this.cameraDir.x * 1.5, z: subject.z + this.cameraDir.z * 1.5 };
      const at = this.nav?.nearestFree(spot.x, spot.z) ?? spot;
      const gap = Math.hypot(at.x - this.player.x, at.z - this.player.z) || 1;
      // Ni encima de quien mira ni fuera de su alcance.
      const reach = clamp(gap, 1.5, 2.8) / gap;
      this.sighting = new Sighting(this.builder, creature, { x: this.player.x + (at.x - this.player.x) * reach, z: this.player.z + (at.z - this.player.z) * reach }, this.levelGroup, { x: -0.7, z: -0.5 });
      audio.nature(creature.kind === "bird" ? "flutter" : "chirp", 0.6);
    }
    if (guide.caption) this.hush = Math.max(this.hush, 1.5);
    const { awe } = guide;
    if (!awe || !sage) return false;
    if (this.interactQueued && awe.time > 0.8) { guide.skip(); this.interactQueued = false; this.actionCooldown = 0.35; }
    this.player.vx = this.player.vz = this.input.x = this.input.y = 0;
    const look = (body: { x: number; z: number; facing: number }) => {
      body.facing = this.angleLerp(body.facing, Math.atan2((this.sighting?.at ?? awe.subject).x - body.x, (this.sighting?.at ?? awe.subject).z - body.z), dt * 7);
    };
    look(this.player);
    for (const h of this.helpers) h.ally.stop();
    look(sage);
    sage.habit ??= new Habit(plainName(sage.name));
    if (!sage.habit.gesture) sage.habit.play(awe.gesture);
    this.updateNpcs(dt);
    this.promptOptions = [];
    this.showPrompt();
    return true;
  }

  private updateCampLife(dt: number) {
    this.guide?.end();
    const camp = this.camp!;
    if (camp.seated && this.mustRise) camp.finish();
    this.player.vx = this.player.vz = 0;
    this.spraying = false;
    this.nearHeat = false;
    for (const { ally } of this.helpers) if (ally.mode === "follow") ally.stop();
    if (this.interactQueued) {
      this.interactQueued = false;
      camp.tapAction();
    }
    this.updateNpcs(dt);
    this.promptKind = null;
    this.promptNpc = null;
    this.promptTarget = null;
    this.promptSpot = null;
    this.safeTalk = null;
    camp.update(dt, this.aimInput());
    if (!camp.active) {
      this.cheer = Math.max(this.cheer, camp.takeJoy());
      this.actionCooldown = 0.45;
      this.resetInput();
      this.updateCamera(0, true);
      this.emitHud();
    }
  }

  activityPress(down: boolean) {
    if (this.arcade) { if (!this.paused) { this.arcade.press(down); if (!down) this.arcade.input.at = null; } return; }
    if (!this.paused && !this.inDialogue) this.camp?.press(down);
  }

  /** Botones que se mantienen: el principal y el de saltar. */
  activityHold(id: string, down: boolean) {
    if (id !== "jump") { this.activityAction(down); return; }
    if (this.arcade && (!this.paused || !down)) this.arcade.input.jump = down;
  }

  /** Dónde está el dedo o el ratón, para los juegos que se tocan de verdad. */
  activityPoint(x: number, y: number) {
    if (this.arcade && !this.paused) this.arcade.input.at = { x, y };
  }

  /** Arrastre en píxeles. */
  activityLook(dx: number, dy: number) {
    if (this.arcade) { if (!this.paused) { this.arcade.input.drag.x += dx / this.viewH; this.arcade.input.drag.y += dy / this.viewH; } return; }
    if (!this.paused) this.camp?.look(dx / this.viewH, dy / this.viewH);
  }

  private gyro: Gyro | null = null;
  /** Mover la vista con el teléfono cuando se mira en primera persona. */
  setGyro(on: boolean) {
    this.gyroOn = on;
    this.syncMotion();
  }
  private gyroOn = false;
  private lean: Lean | null = null;
  /** Escucha el sensor solo si algo lo usa: el ajuste general o el de algún minijuego. */
  syncMotion() {
    const id = this.arcade?.id;
    const tilting = !!id && GAME_CONTROLS[id].group === "move" && modeOf(id, bindings.games, false) === "tilt";
    if (tilting !== !!this.lean) { this.lean?.dispose(); this.lean = tilting ? new Lean() : null; }
    const wanted = this.gyroOn || needsMotion(bindings.games);
    if (wanted === !!this.gyro) return;
    this.gyro?.dispose();
    this.gyro = wanted ? new Gyro((yaw, pitch) => {
      if (this.arcade) {
        const gain = GAZED[this.arcade.id];
        if (gain) { this.arcade.input.drag.x += yaw / gain[0]; this.arcade.input.drag.y -= pitch / gain[1]; }
      }
      else if (this.chasing) this.viewCam.look(yaw, -pitch);
      else this.camp?.turnGaze(yaw, pitch);
    }) : null;
  }
  private get gyroLook() {
    if (!this.gyro) return false;
    const by = (id: PlayId) => modeOf(id, bindings.games, this.gyroOn) === "gyro";
    if (this.arcade) return !!GAZED[this.arcade.id] && by(this.arcade.id);
    if (this.camp?.gazing) return by(this.camp.gazeId);
    return this.chasing && this.gyroOn;
  }

  /** Botón principal en pantalla: se puede tocar o mantener. */
  activityAction(down = true) {
    if (this.arcade) { if (!this.paused || !down) this.arcade.mainButton(down); return; }
    if (this.paused && down) return;
    this.camp?.press(down);
    if (down) this.camp?.tapAction();
  }

  activityChoose(id: string) { if (this.arcade && !this.paused) { this.arcade.choose(id); this.emitHud(); } }

  activityLeave() {
    if (this.arcade) { if (!this.paused) { audio.sfx("click"); if (!this.arcade.exit()) this.closeArcade(); } return; }
    if (this.paused || !this.camp?.active) return;
    audio.sfx("click");
    this.camp.leave();
    this.actionCooldown = 0.45;
    this.emitHud();
  }

  /** Tocar un comentario lo completa o lo quita; nunca dispara la acción. */
  skipCaption() {
    this.arcade?.skipCaption();
    this.camp?.skipCaption();
    this.office?.skipCaption();
    this.guide?.skip();
    this.emitHud();
  }

  private rangerTurn = 0;
  /** Copia de lo que se veía, que se disuelve sobre el plano nuevo. */
  private ghostEl = document.createElement("canvas");
  /** El cruce con destello queda para el aro y los sueños; lo demás se funde con el plano anterior, nunca con negro. */
  private runFade(flash = false) {
    if (!flash) {
      const source = this.renderer.domElement;
      const ctx = this.lastShot && !this.warming ? this.ghostEl.getContext("2d") : null;
      if (!ctx) return;
      this.redraw();
      this.ghostEl.width = Math.max(1, Math.round(source.width / 2));
      this.ghostEl.height = Math.max(1, Math.round(source.height / 2));
      ctx.drawImage(source, 0, 0, this.ghostEl.width, this.ghostEl.height);
      this.ghostEl.classList.remove("run");
      void this.ghostEl.offsetWidth;
      this.ghostEl.classList.add("run");
      return;
    }
    this.fadeEl.classList.remove("run");
    this.fadeEl.classList.toggle("flash", flash);
    void this.fadeEl.offsetWidth;
    this.fadeEl.classList.add("run");
  }

  private vests: THREE.Mesh[] = [];
  /** Chaleco salvavidas naranja, para el jugador y quien lo acompaña. */
  private wearVests(on: boolean) {
    for (const vest of this.vests) {
      vest.removeFromParent();
      vest.geometry.dispose();
      (vest.material as THREE.Material).dispose();
    }
    this.vests = [];
    if (!on) return;
    const bodies = [this.rig.body, ...(this.pal ? [this.pal.npc.rig.body] : [])];
    for (const body of bodies) {
      const vest = new THREE.Mesh(lifeVest(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
      body.add(vest);
      this.vests.push(vest);
    }
  }

  private createCampLife(): CampLife {
    return new CampLife({
      level: this.level, builder: this.builder, mobile: this.mobile, world: this.levelGroup, scene: this.scene, audio,
      fx: this.fx, water: this.water, puffs: this.puffs, embers: this.embers, confetti: this.confetti,
      cameraDir: this.cameraDir, player: this.player,
      heroKind: () => heroInfo(this.heroId).kind,
      heroName: () => heroInfo(this.heroId).name,
      pal: () => this.guest ?? this.pal?.npc ?? this.buddy,
      blocked: (x, z, r) => this.blocked(x, z, r),
      bodies: () => this.folkAround(this.guest ?? this.pal?.npc ?? this.buddy),
      neighbour: () => {
        const npc = this.neighbour();
        return npc && { name: npc.name.replace(/^Conejo /, ""), talk: () => { if (this.actionCooldown === 0) { this.talkTo(npc); this.emitHud(); } } };
      },
      fade: () => this.runFade(),
      ripple: (x, z, size) => { this.ripples.push({ x, z, y: 0.1, age: 0, size }); },
      buildTreat: (group) => this.buildTreat(group),
      vests: (on) => this.wearVests(on),
      speak: (ch, voice) => {
        this.voicePitch = voice;
        this.speak(ch);
        this.voicePitch = 1;
      },
      talkRanger: (id, text, options) => {
        const ranger = this.rangers.find((item) => item.id === id);
        if (ranger) this.openScenarioDialogue(ranger.npc, ranger.npc.name, text, options);
      },
      ask: (text, options) => this.openScenarioDialogue(null, heroInfo(this.heroId).name, text, options),
      closeTalk: () => this.closeScenarioDialogue(),
      // Cada torre mezcla su oficio con lo que sabe del otro secreto.
      rangerLine: (id) => {
        this.rangerTurn += 1;
        const [key, own] = id === "forest-tower" ? ["olmo", OLMO_ANYA.flatMap((line, i) => (OLMO_LOVE[i] ? [line, OLMO_LOVE[i]] : [line]))] as const : ["sabina", [...SABINA_GOSSIP, ...PERSONAL.Sabina]] as const;
        return this.rangerTurn % 3 === 0 ? this.nextLine("ranger", RANGER_LINES) : this.nextLine(key, own);
      },
      route: (from, to) => this.nav?.path(from, to) ?? null,
      footstep: (x, z, volume) => this.footstep(x, z, volume),
      people: () => this.npcs.map((n) => ({ x: n.x, z: n.z, name: n.camperTrait === undefined ? n.name : n.name.replace(/^Conejo /, "") })),
      isNight: () => this.night,
      enterTent: (tent, sleep) => {
        const mine = tent.kind === "lodge" && tent.variant === HOME_MAIN;
        if (mine) home.from = null;
        if (mine && !home.fixed) this.openShack(); else this.travel("tent", tent, sleep);
      },
      arcade: (id) => this.playArcade(id),
      invite: (name) => this.invite(name),
      trail: { statues: () => this.quests.save.statues, best: (id) => this.quests.save.best[id], keep: (id, value) => keepBest(this.quests.save, id, value) },
      tell: (name, text) => this.camp?.comment(name, text),
      feast: { on: (item) => this.larder.laidOn(item), clear: (item) => this.larder.clear(item) },
    });
  }

  /** Tumba o levanta a un personaje, con la cabeza hacia atrás. */
  private recline(root: THREE.Object3D, down: boolean, dt: number) {
    if (!down && root.rotation.x === 0) return;
    root.rotation.order = "YXZ";
    const goal = down ? -Math.PI / 2 : 0;
    root.rotation.x += (goal - root.rotation.x) * Math.min(1, dt * 7);
    if (!down && Math.abs(root.rotation.x) < 0.02) root.rotation.x = 0;
  }

  /** Trae a un vecino al lado del jugador, o lo devuelve a su sitio. */
  private invite(name: string | null) {
    const was = this.guest;
    this.guest = name ? this.npcs.find((n) => n.name === name) ?? null : null;
    const npc = this.guest ?? was;
    if (!npc) return;
    this.runFade();
    const at = this.guest ? this.nav?.nearestFree(this.player.x + 1.2, this.player.z + 0.5) : { x: npc.homeX, z: npc.homeZ };
    if (at) { npc.x = at.x; npc.z = at.z; }
    npc.vx = npc.vz = 0;
    npc.y = 0;
    npc.habit?.stop();
  }

  /** Día o noche: luz, cielo y farolillos. */
  private applyLight() {
    if (this.sky) { this.sky.light(); return; }
    const night = this.night && !!this.scenarioId, { indoors } = this;
    const light = this.lit ? daylightAt(12.5) : this.skyFree ? this.day.light : daylightAt(night ? 23 : 13), lit = 1 - light.dark;
    // En los mapas de trabajo la luz tira siempre a su color: atardecer o neón frío.
    const mood = this.place === "site" ? this.siteDef?.light : undefined, tint = (color: THREE.Color, dusk: number, cold: number, much: number) => { if (mood) color.lerp(this.moodTint.set(mood === "dusk" ? dusk : cold), much * lit); };
    tint(light.sky, 0xffe2c4, 0xdcebff, 0.8); tint(light.sun, 0xffc48a, 0xe2eeff, 0.7); if (mood === "cold") tint(light.amb, 0xd6e6ff, 0xd6e6ff, 0.8);
    this.hemiLight.color.copy(light.sky);
    this.hemiLight.groundColor.copy(light.soil);
    const feel = this.underSky && this.skyFx ? this.skyFx.feel : null, cloud = Math.max(this.gloom, feel?.cloud ?? 0), flash = this.skyFx && feel ? this.skyFx.flash : 0;
    if (feel) { const grey = this.moodTint.set(0xb9c4cc); light.sun.lerp(grey, cloud * 0.55); for (const c of [light.top, light.low]) c.lerp(grey, Math.min(0.8, cloud * 0.55 + feel.mist * 0.35) * (0.25 + lit * 0.75)); }
    if (this.scene.fog instanceof THREE.Fog && this.skyFree) { const m = feel?.mist ?? 0; const deep = this.deepWoods; this.scene.fog.near = (deep ? 18 : 30) - m * (deep ? 8 : 16); this.scene.fog.far = deep ? 66 - m * 22 : (this.night ? 85 : 110) - m * 58; }
    this.hemiLight.intensity = light.hemi * (1 - cloud * 0.28) + flash * 1.6;
    this.ambientLight.color.copy(light.amb);
    if (indoors && night) this.ambientLight.color.set(0xffc98a);
    // Por la ventana ya es de noche: dentro, luz de lámpara.
    if (this.lit && this.night) { this.ambientLight.color.set(0xffdcae); this.dirLight.color.lerp(this.moodTint.set(0xffd9a0), 0.6); }
    this.ambientLight.intensity = light.ambient;
    this.dirLight.color.copy(light.sun);
    this.dirLight.intensity = light.beam * (1 - cloud * 0.6);
    if (this.skyPaint && this.scene.background === this.skyPaint.texture) { this.skyPaint.paint(light.top, light.low); this.scene.fog?.color.copy(light.low); }
    for (const npc of [...this.npcs, ...this.rangers.map((r) => r.npc)]) this.setLantern(npc, night && !indoors && !this.lit);
  }

  /** Tarrito de luciérnagas en la pata izquierda. */
  private readonly moodTint = new THREE.Color();
  private setLantern(npc: GameNpc, on: boolean) {
    if (!on || npc.lantern) {
      if (!on && npc.lantern) {
        npc.lantern.removeFromParent();
        npc.lantern = undefined;
      }
      return;
    }
    this.lanternParts ??= {
      frame: new THREE.CylinderGeometry(0.052, 0.052, 0.022, 10), glass: new THREE.SphereGeometry(0.068, 12, 10),
      wood: new THREE.MeshLambertMaterial({ color: "#7a5638" }), light: new THREE.MeshBasicMaterial({ color: "#ffe98a" }),
    };
    const { frame, glass, wood, light } = this.lanternParts;
    const lantern = new THREE.Group();
    const jar = new THREE.Mesh(glass, light);
    const lid = new THREE.Mesh(frame, wood);
    lid.position.y = 0.065;
    const base = new THREE.Mesh(frame, wood);
    base.position.y = -0.06;
    lantern.add(jar, lid, base);
    lantern.position.set(-0.3, 0.2, 0.14);
    npc.rig.body.add(lantern);
    npc.lantern = lantern;
  }

  private animateNight(t: number) {
    const near = (x: number, z: number) => !!this.lens || Math.hypot(x - this.player.x, z - this.player.z) < 9;
    for (const npc of [...this.npcs, ...this.rangers.map((r) => r.npc)]) {
      if (!npc.lantern) {
        this.setLantern(npc, !this.indoors && !this.lit);
        continue;
      }
      if (!near(npc.x, npc.z)) continue;
      const y = npc.y ?? 0;
      const pulse = 0.85 + Math.sin(t * 3 + npc.seed * 40) * 0.15;
      this.fx.glow(npc.x, y + 0.06, npc.z, 3.1, 0.42 * pulse, true);
      this.fx.glow(npc.x, y + 0.3, npc.z, 0.9, 0.34 * pulse);
    }
    for (const o of this.traffic?.vehicles ?? []) {
      if (!near(o.x, o.z) && Math.hypot(o.x - this.player.x, o.z - this.player.z) > 18) continue;
      const [c, s] = [Math.cos(o.yaw), -Math.sin(o.yaw)];
      for (const k of [1.2, 2.6]) this.fx.glow(o.x + c * (o.half + k), 0.06, o.z + s * (o.half + k), 1.4 + k * 0.6, 0.42 - k * 0.09, true);
      this.fx.glow(o.x + c * o.half, 0.6, o.z + s * o.half, 0.9, 0.5);
    }
    if (this.indoors) return;
    // Faroles, escaparates y paradas: charcos de luz cálida.
    for (const f of this.level.furniture) {
      const lamp = NIGHT_LAMPS[f.kind];
      if (!lamp || Math.abs(f.x - this.player.x) > 14 || Math.abs(f.z - this.player.z) > 14) continue;
      const [high, wide, strong] = lamp, k = strong * (0.94 + Math.sin(t * 7 + f.x * 3) * 0.03);
      this.fx.glow(f.x, 0.07, f.z, wide, 0.4 * k, true); this.fx.glow(f.x, high, f.z, 0.9, 0.42 * k);
    }
    this.fx.glow(this.player.x, 0.06, this.player.z, 3.4, 0.2, true);
    // Luciérnagas sueltas: cada una da vueltas en su propio rincón del bosque.
    for (let i = 0; i < 16; i++) {
      const cell = 11;
      const ax = ((i * 5.3) % cell) + Math.sin(t * 0.5 + i * 2.1) * 0.9;
      const az = ((i * 7.9) % cell) + Math.cos(t * 0.42 + i * 1.7) * 0.9;
      const x = ax + Math.round((this.player.x - ax) / cell) * cell;
      const z = az + Math.round((this.player.z - az) / cell) * cell;
      const blink = Math.max(0, Math.sin(t * 1.7 + i * 2.4));
      this.fx.glow(x, 0.7 + Math.sin(t * 0.9 + i) * 0.35, z, 0.28, blink);
    }
  }

  private prepareView(view: THREE.PerspectiveCamera) {
    view.aspect = this.viewW / this.viewH;
    view.updateProjectionMatrix();
    view.updateMatrixWorld();
    this.fx.setBillboard(view.quaternion);
    const scale = (this.viewH * this.pixelRatio) / (2 * Math.tan((view.fov * Math.PI) / 360) * 7);
    for (const pool of [this.water, this.puffs, this.embers, this.confetti]) pool.setScale(scale);
  }

  private setHorizon(on: boolean) {
    if (!!this.scene.background === on) return;
    if (!on) {
      this.scene.background = null;
      this.scene.fog = null;
      if (this.horizon) this.horizon.visible = false;
      if (this.andes) this.andes.group.visible = false;
      this.fx.setBillboard(this.camera.quaternion);
      return;
    }
    const lab = this.tutorial;
    const sky = new THREE.Color(lab ? 0x17202a : this.sky ? (this.sky.night ? 0x18233c : 0x9db892) : this.night ? 0x1c2747 : 0xaedcec);
    this.scene.background = sky;
    this.scene.fog = new THREE.Fog(sky, this.deepWoods ? 18 : 30, this.deepWoods ? 66 : this.night ? 85 : 110);
    if (!lab && !this.sky) {
      const { top, low } = this.skyFree ? this.day.light : daylightAt(this.night ? 23 : 13);
      this.skyPaint ??= new SkyGradient();
      this.skyPaint.paint(top, low);
      this.scene.background = this.skyPaint.texture; this.scene.fog.color.copy(low);
    }
    this.horizon ??= new THREE.Mesh(new THREE.CircleGeometry(160, 40).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: "#7f9f5c" }));
    this.horizon.position.y = -0.7;
    this.horizon.visible = !lab && !this.level.relief;
    this.scene.add(this.horizon);
    // La cordillera, siempre al oriente. En el cajón del Puelche ya está encima.
    if (!this.andes) this.scene.add((this.andes = buildAndes(true, 1)).group);
    this.andes.group.visible = !lab && !this.level.relief && !!this.scenarioId;
    dimAndes(this.andes.group, this.sky ? this.sky.night : this.night, this.skyFree ? this.day.light.low : undefined);
  }

  private updateMovement(dt: number) {
    if (this.playerFallPhase !== "none" || (this.duel !== null && this.duel.countdown > 0)) {
      this.player.vx = 0;
      this.player.vz = 0;
      this.input.x = 0;
      this.input.y = 0;
      return;
    }
    if (this.leap) { this.updateLeap(dt); return; }
    if (this.lounge) { this.updateLounge(dt); return; }
    let { x, y } = this.readInput();
    if (x || y || this.inDialogue) this.tap.stop();
    else {
      const way = this.steerTap(dt);
      if (way) { x = way.x * this.cameraRight.x + way.z * this.cameraRight.z; y = way.x * this.cameraUp.x + way.z * this.cameraUp.z; }
    }
    const ki = 1 - Math.exp(-18 * dt);
    this.input.x += (x - this.input.x) * ki;
    this.input.y += (y - this.input.y) * ki;
    const speed = 3.9 * (this.bathing?.pace ?? 1) * (this.snap ? 0.62 : 1) * this.field.pace * (this.scenarioId && this.purse.has("volantin") ? 1.08 : 1);
    this.sowSteps(dt);
    if (this.snap) this.syncAxes();
    else if (this.chasing) { this.viewCam.steer(this.input.x, dt); this.syncAxes(); }
    const dx = (this.cameraRight.x * this.input.x + this.cameraUp.x * this.input.y) * speed;
    const dz = (this.cameraRight.z * this.input.x + this.cameraUp.z * this.input.y) * speed;
    const kv = 1 - Math.exp(-(this.bathing?.mode === "kayak" ? 1.9 : this.bathing?.active ? 5 : 20) * dt);
    this.player.vx += (dx - this.player.vx) * kv;
    this.player.vz += (dz - this.player.vz) * kv;
    this.stepTime = dt;
    this.tryMove(this.player.vx * dt, this.player.vz * dt);
    this.updateStep(dt);
    const moving = Math.hypot(this.player.vx, this.player.vz);
    const locked = this.spraying && this.targetInRange;
    const framing = !!this.snap && !this.snap.selfie;
    const turned = framing || !this.snap && this.chasing && this.viewCam.aims;
    if (turned && !locked) this.player.facing = framing ? this.snap!.yaw : this.viewCam.yaw;
    if (moving > 0.25) {
      if (!locked && !turned) this.player.facing = Math.atan2(this.player.vx, this.player.vz);
      this.stepAccum += dt * moving;
      if (this.stepAccum > 1.15 && this.grounded && !this.bathing?.active) {
        this.stepAccum = 0;
        // Volume based on moving speed: louder when faster
        const stepVol = 0.55 + 0.45 * Math.min(1, moving / 3.9);
        this.footstep(this.player.x, this.player.z, stepVol);
        this.puffs.spawn(this.player.x, 0.06, this.player.z, rand(-0.2, 0.2), 0.3, rand(-0.2, 0.2), 0.5, 0xe8dcc6, 0.18, 0.4, 0.45);
      }
    }
  }

  private footstep(x: number, z: number, volume: number) {
    if (volume <= 0.01) return;
    audio.footstep(this.surfaces?.at(x, z) ?? "interior", volume);
    if (this.surfaces?.rustles(x, z)) audio.rustle(volume);
  }

  private readInput(): { x: number; y: number } {
    if (this.reading && !this.snap || this.winding) return { x: 0, y: 0 };
    const k = this.pressedKeys;
    let x = 0;
    let y = 0;
    if (k.has("KeyA") || k.has("ArrowLeft")) x -= 1;
    if (k.has("KeyD") || k.has("ArrowRight")) x += 1;
    if (k.has("KeyW") || k.has("ArrowUp")) y += 1;
    if (k.has("KeyS") || k.has("ArrowDown")) y -= 1;
    x += this.virtualInput.x + this.pad.move.x;
    y += this.virtualInput.y + this.pad.move.y;
    // En los minijuegos manda lo elegido para cada uno.
    if (this.tiltEnabled && !this.arcade && !this.gyroLook) {
      x += this.tilt.x;
      y += this.tilt.y;
    }
    const mag = Math.hypot(x, y);
    if (mag > 1) {
      x /= mag;
      y /= mag;
    }
    return { x, y };
  }

  /** Contra quién se empuja y desde cuándo. */
  private shove: { npc: GameNpc; time: number } | null = null;
  /** El paso que queda al chocar con los vecinos. Si se insiste, se hacen a un lado. */
  private bump(dx: number, dz: number): [number, number] {
    const { player } = this;
    const step = Math.hypot(dx, dz);
    if (step < 1e-5 || this.climbY > 0) return [dx, dz];
    const stubborn = this.shove && this.shove.time > YIELD.through ? this.shove.npc : null;
    const others = this.npcs.filter((n) => n !== stubborn && n !== this.waking?.npc && n.rig.root.visible && !this.field.leads(n));
    const at = slide(player, { x: player.x + dx, z: player.z + dz }, others);
    if (!at.hit) {
      // Al que se le deja pasar por encima sigue contando hasta separarse.
      if (this.shove && Math.hypot(this.shove.npc.x - player.x, this.shove.npc.z - player.z) > ELBOW + 0.12) this.shove = null;
      return [dx, dz];
    }
    const time = (this.shove?.npc === at.hit ? this.shove.time : 0) + this.stepTime;
    this.shove = { npc: at.hit, time };
    if (time > YIELD.aside) this.giveWay(at.hit, this.stepTime * 1.5);
    return [at.x - player.x, at.z - player.z];
  }
  private giveWay(npc: GameNpc, step: number) {
    const to = stepAside(npc, this.player, step);
    if (!this.blocked(to.x, npc.z, 0.28)) npc.x = to.x;
    if (!this.blocked(npc.x, to.z, 0.28)) npc.z = to.z;
  }
  /** Quien camina hacia el jugador lo rodea en vez de meterse dentro. */
  private keepApart(dt: number) {
    if (this.climbY > 0) return;
    for (const npc of this.npcs) {
      if (npc.y || Math.hypot(npc.vx, npc.vz) < 0.05 || npc === this.shove?.npc || npc === this.waking?.npc || this.field.leads(npc)) continue;
      if (Math.hypot(npc.x - this.player.x, npc.z - this.player.z) < ELBOW) this.giveWay(npc, dt * 3.6);
    }
  }

  private stepTime = 0;
  private tryMove(dx: number, dz: number) {
    const r = 0.3;
    const free = (x: number, z: number) => this.bathing?.free(x, z, r) ?? (!this.blocked(x, z, r) || this.inPassage(x, z));
    [dx, dz] = this.bump(dx, dz);
    const nx = this.player.x + dx;
    if (free(nx, this.player.z)) this.player.x = nx;
    else this.player.vx *= 0.3;
    const nz = this.player.z + dz;
    if (free(this.player.x, nz)) this.player.z = nz;
    else this.player.vz *= 0.3;
    const edge = this.inPassage(this.player.x, this.player.z) ? 0.1 : 0.5;
    this.player.x = clamp(this.player.x, -this.level.width / 2 + edge, this.level.width / 2 - edge);
    this.player.z = clamp(this.player.z, northEdge(this.level) + edge, (this.lab?.south ?? southEdge(this.level)) - edge);
    this.updateClimb(dx);
  }

  /** Salida por escalera: el pie mira a +x y el rellano queda en -x. */
  private get stairsOpen(): boolean {
    return this.cleared && !this.tutorial && !this.scenarioId && !this.demo;
  }

  /**
   * Huecos por los que solo pasa el jugador: los peldaños, la carpa EXIT y las
   * puertas. Nadie más puede quedarse dentro, así que ahí nunca se cruza una charla.
   */
  private inPassage(x: number, z: number): boolean {
    if (this.stairsOpen) {
      const s = this.level.stairs;
      return x > s.x - 1.42 && x < s.x + 1.6 && Math.abs(z - s.z) < 0.5;
    }
    if (this.tutorial) {
      const s = this.level.stairs;
      return this.tutorialDone && Math.abs(x - s.x) < 0.38 && z < s.z && z > s.z - 0.82;
    }
    if (!this.scenarioId) return false;
    const door = this.cabinDoor();
    if (door) {
      const dz = z - door.z;
      if (Math.abs(x - door.x) < 0.42 && (this.place !== "camp" ? dz < 0.12 && dz > -0.6 : dz > -0.12 && dz < 0.6)) return true;
    }
    const local = this.exitLocal(x, z);
    return !!local && Math.abs(local.side) < 0.5 && local.front > 0.15 && local.front < 1.7;
  }

  /** Punto visto desde la carpa EXIT: cuánto delante y cuánto al lado. */
  private exitLocal(x: number, z: number): { front: number; side: number } | null {
    const tent = this.scenarioId && this.place === this.home && !this.level.wing ? getScenario(this.scenarioId)?.exitTent : undefined;
    if (!tent) return null;
    const dx = x - tent.x;
    const dz = z - tent.z;
    return { front: dx * Math.sin(tent.rot) + dz * Math.cos(tent.rot), side: dx * Math.cos(tent.rot) - dz * Math.sin(tent.rot) };
  }

  /** Altura sobre los peldaños, y una ayuda para embocarlos sin afinar. */
  private updateClimb(dx: number) {
    const s = this.level.stairs;
    const ahead = this.player.x - s.x;
    const off = this.player.z - s.z;
    this.climbY = 0;
    if (!this.stairsOpen || ahead > 1.95 || ahead < -1.5 || Math.abs(off) > 1) return;
    if (dx < -0.001 && ahead > 1) this.player.z -= Math.sign(off) * Math.min(Math.abs(off), -dx * 0.9);
    if (Math.abs(this.player.z - s.z) < 0.52) this.climbY = clamp((1.2 - ahead) / 2.16, 0, 1) * 1.92;
  }

  private solids: SolidGrid | null = null;
  private blocked(x: number, z: number, r: number) {
    if (!this.solids?.fits(this.colliders)) this.solids = new SolidGrid(this.colliders);
    for (const c of this.solids.near(x, z, r)) {
      if (x > c.x - c.w / 2 - r && x < c.x + c.w / 2 + r && z > c.z - c.d / 2 - r && z < c.z + c.d / 2 + r) return true;
    }
    for (const d of this.debris) {
      if (d.cleared) continue;
      if (x > d.x - d.w / 2 - r && x < d.x + d.w / 2 + r && z > d.z - d.d / 2 - r && z < d.z + d.d / 2 + r) return true;
    }
    return false;
  }

  /** Volumen (0 a 1) de algo en ese punto: cae rápido y las paredes lo cortan. */
  private hearing(x: number, z: number, range: number): number {
    const distance = Math.hypot(this.player.x - x, this.player.z - z);
    if (distance >= range || !clearLine(this.level.walls, this.player.x, this.player.z, x, z)) return 0;
    return (1 - distance / range) ** 1.4;
  }

  private angleLerp(a: number, b: number, t: number) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * clamp(t, 0, 1);
  }

  /** Test hook: exercise the targeting rules without running a full frame. */
  updateCombatForTest(dt: number) {
    this.updateCombat(dt);
  }

  private updateCombat(dt: number) {
    if (this.playerFallPhase !== "none" || (this.duel !== null && this.duel.countdown > 0)) {
      this.spraying = false;
      audio.spray(false);
      this.targetFire = null;
      this.targetInRange = false;
      return;
    }
    let target: ActiveFire | null = null;
    let best = Infinity;
    for (const fire of this.fires) {
      if (fire.age < 0) continue;
      const d = Math.hypot(this.player.x - fire.spawn.x, this.player.z - fire.spawn.z);
      if (!clearLine(this.level.walls, this.player.x, this.player.z, fire.spawn.x, fire.spawn.z)) continue;
      if (d < best) {
        best = d;
        target = fire;
      }
    }
    this.targetFire = target;
    this.targetInRange = !!target && best <= SPRAY_RANGE + this.squad.bonus("reach");
    this.nearHeat = best < DANGER_RADIUS;
    const wants = this.sprayHeld || this.sprayButton || this.pad.x || this.pad.rt;
    // Con la pala en la pata no hay extintor: el mismo botón cava.
    if (this.quests.armed) {
      if (wants && !this.shovelHeld) this.quests.strike();
      this.shovelHeld = wants;
      this.spraying = false;
      audio.spray(false);
      return;
    }
    if (!wants || this.nearHeat) {
      this.spraying = false;
      this.bloom?.dry();
      audio.spray(false);
      return;
    }
    this.spraying = true;
    // Con agua y sin foco a tiro, el chorro busca una raíz sedienta o una fogata encendida.
    this.soakAt = null;
    if (this.extinguisherType === "A" && !(target && best <= SPRAY_RANGE + this.squad.bonus("reach"))) {
      const { x, z, facing } = this.player;
      const fire = this.camp?.litNear(x, z, facing);
      const tree = fire ? null : this.larder.aim(x, z, facing);
      if (fire) { this.soakAt = { x: fire.x, y: 0.3, z: fire.z }; this.camp!.wet(fire, dt); }
      else if (tree) { this.soakAt = { x: tree.x, y: 0.12, z: tree.z }; this.larder.water(tree, dt); }
      if (this.soakAt) this.player.facing = this.angleLerp(facing, Math.atan2(this.soakAt.x - x, this.soakAt.z - z), dt * 8);
    }
    // Agua tranquila sobre el pasto: al rato, algo brota.
    const still = !this.soakAt && Math.hypot(this.player.vx, this.player.vz) < 0.25 && !(target && best <= SPRAY_RANGE + this.squad.bonus("reach"));
    if (this.bloom && this.extinguisherType === "A" && still) {
      const x = this.player.x + Math.sin(this.player.facing) * 1.7;
      const z = this.player.z + Math.cos(this.player.facing) * 1.7;
      if (this.surfaces?.at(x, z) === "grass" && !this.blocked(x, z, 0.3)) this.bloom.water(x, z, dt);
    } else this.bloom?.dry();
    this.markXUsed();
    audio.spray(true);
    if (target && this.targetInRange) {
      const fireType = target.fireType;
      const canPutOut = canExtinguish(fireType, this.extinguisherType);
      const face = Math.atan2(target.spawn.x - this.player.x, target.spawn.z - this.player.z);
      this.player.facing = this.angleLerp(this.player.facing, face, dt * 12);
      if (canPutOut) {
        const speed = this.globalExtinguishSpeed > 1
          ? this.globalExtinguishSpeed
          : 1;
        target.hp -= (56 + this.floor * 4.5) * speed * this.mastery.speed(fireType) * (1 + this.squad.bonus("flow")) * dt;
        target.hit = 1;
        if (target.hp <= 0) this.extinguishFire(target);
      } else if (this.simTime - this.lastWrongExtinguisherAt > 1.6) {
        // Extintor equivocado: el HP no baja. Aviso con límite de frecuencia.
        this.lastWrongExtinguisherAt = this.simTime;
        this.suffer(target);
      }
    }
  }

  /** Lo que ocurre de verdad con el extintor equivocado. Insistir enciende otro foco. */
  private suffer(fire: ActiveFire) {
    const { effect, title, lesson, spreads } = misuseOf(this.extinguisherType, fire.fireType);
    this.site?.wrong();
    const { x, y, z } = fire.spawn;
    this.misuse = this.misuse.fire === fire.id ? { fire: fire.id, count: this.misuse.count + 1 } : { fire: fire.id, count: 1 };
    // Nunca falta quien opine.
    const critic = this.npcs.filter((n) => n.role && Math.hypot(n.x - x, n.z - z) < 11).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (critic) { const pool = this.misuse.count > 1 ? WRONG_AGAIN : WRONG_JOKES; this.murmur(critic, pool[Math.floor(Math.random() * pool.length)], true); }
    this.emitPopup(title, x, y + 1.35, z, `Fuego ${fire.fireType}: usa ${idealExtinguisherForFireType(fire.fireType)}`, "danger");
    this.callbacks.onToast(lesson, "fire");
    buzz(20);
    const ring = (count: number, run: (cos: number, sin: number, i: number) => void) => {
      for (let i = 0; i < count; i++) { const a = Math.random() * Math.PI * 2; run(Math.cos(a), Math.sin(a), i); }
    };
    if (effect === "shock") {
      ring(34, (c, s, i) => this.embers.spawn(x + c * 0.2, y + rand(0.1, 0.7), z + s * 0.2, c * rand(1.5, 5), rand(1, 5), s * rand(1.5, 5), rand(0.3, 0.8), i % 3 ? 0x9fe4ff : 0xfff6b0, 0.11, 0.02, 5));
      audio.sfx("hit", 0.9);
      this.shake = Math.max(this.shake, 0.5);
      // Calambrazo: se retrocede un paso.
      const back = Math.hypot(this.player.x - x, this.player.z - z) || 1;
      this.tryMove(((this.player.x - x) / back) * 0.3, ((this.player.z - z) / back) * 0.3);
    } else if (effect === "blast" || effect === "boil") {
      ring(effect === "blast" ? 40 : 28, (c, s, i) => this.embers.spawn(x, y + 0.3, z, c * rand(1, 4), rand(2, 6.5), s * rand(1, 4), rand(0.5, 1.2), effect === "blast" ? (i % 2 ? 0xffffff : 0xffe9a0) : (i % 2 ? 0xff8a2c : 0xffd05c), 0.2, 0.04, 5));
      ring(12, (c, s) => this.puffs.spawn(x, y + 0.4, z, c * 1.3, rand(1, 2.6), s * 1.3, rand(0.8, 1.5), 0xfdf6e8, 0.4, 1.3, 0.8));
      audio.sfx("boom", 0.9);
      this.shake = Math.max(this.shake, 0.7);
      fire.hp = Math.min(fire.maxHp * 1.25, fire.hp + fire.maxHp * 0.2);
    } else if (effect === "splash") {
      ring(18, (c, s) => this.embers.spawn(x, y + 0.2, z, c * rand(1.5, 3.5), rand(0.8, 2.4), s * rand(1.5, 3.5), rand(0.4, 0.8), 0xff9a3c, 0.15, 0.03, 5));
      this.addPuddle(x, z, 1.3, 0xffb35c);
      audio.sfx("splash", 0.7);
    } else if (effect === "rekindle") {
      ring(8, (c, s) => this.puffs.spawn(x, y + 0.3, z, c * 0.6, rand(0.4, 1), s * 0.6, 0.9, 0xeef6fa, 0.3, 0.8, 0.8));
      fire.hp = Math.min(fire.maxHp, fire.hp + fire.maxHp * 0.1);
    }
    if (this.tutorial || this.scenarioId) return;
    this.panic = Math.min(100, this.panic + (effect === "useless" ? 2 : 5));
    if (!spreads || this.misuse.count < 2 || this.fires.length >= MAX_FIRES) return;
    // Segundo aviso sin cambiar de extintor: prende el mueble más cercano.
    const burning = new Set(this.fires.map((f) => f.id));
    const next = this.level.spawns.filter((spawn) => !burning.has(spawn.furnitureId))
      .sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
    if (!next) return;
    this.misuse.count = 0;
    this.addFire(next, -0.45);
    audio.sfx("spread");
    this.emitPopup("¡Nuevo foco!", next.x, next.y + 1.2, next.z, undefined, "danger");
    this.checkpoint();
  }

  // ===================================================================== visuals
  private animate(dt: number, running: boolean) {
    const t = this.simTime;
    // Ondas del río: se desplazan río abajo (+x) aunque el juego esté en pausa.
    for (const flow of this.riverFlow) {
      const tex = flow.mat.map;
      if (tex) tex.offset.x = -(((t * flow.speed) / 4.5) % 1);
    }
    this.coast?.update(t);
    this.act(dt);
    for (const { npc, tools, facing } of this.rangers) {
      const talking = this.dialogueNpc === npc && this.scenarioDialogue !== null;
      const visited = this.camp?.perched && Math.hypot(npc.x - this.player.x, npc.z - this.player.z) < 3;
      npc.facing = this.angleLerp(npc.facing, talking || visited ? this.talkAngle(npc, this.player) : facing + Math.sin(t * 0.55 + npc.x) * 0.55, dt * 6);
      npc.rig.root.rotation.y = npc.facing;
      npc.rig.holding = visited ? "none" : "eyes";
      tools.visible = !visited;
      animateRabbit(npc.rig, "walk", false, 0, t, dt, talking ? "talk" : undefined, this.voiceEnergy);
      if (talking) { this.acting.pose(npc.rig, t, dt, this.voiceEnergy); meetEyes(npc.rig, npc.facing, npc, this.player); }
      if (!talking) npc.habit?.pose(npc.rig, t);
    }
    for (const flag of this.towerFlags) {
      const attr = flag.geometry.attributes.position as THREE.BufferAttribute;
      const arr = attr.array as Float32Array;
      const base = flag.base;
      const w = flag.width;
      for (let i = 0; i < arr.length; i += 3) {
        const x = base[i];
        const y = base[i + 1];
        const k = x / w;
        arr[i + 2] = Math.sin(x * 6.5 - t * 5.2 + y * 1.3) * 0.13 * k + Math.sin(x * 3.1 - t * 3.1) * 0.04 * k;
        arr[i + 1] = y + Math.sin(x * 5.0 - t * 4.0) * 0.025 * k;
      }
      attr.needsUpdate = true;
      flag.geometry.computeVertexNormals();
    }
    const fx = this.fx;
    fx.begin(t);

    // --- rat
    const speed = Math.hypot(this.player.vx, this.player.vz) / 3.9;
    // Timer para danzaIdle: si el jugador se queda quieto demasiado tiempo
    if (speed < 0.1) {
      this.idleTimer += dt;
      // Si no pasa nada, busca en qué entretenerse. No siempre con acierto.
      if (this.idleTimer > 7 && !this.gesture && !this.inDialogue && !this.lounge && !this.meal && Math.floor(this.idleTimer / 9) !== Math.floor((this.idleTimer - dt) / 9)) {
        const bored: Verb[] = ["lift", "read", "photo", "listen", "sweep", "wash", "dress", "gaze", "smell"];
        this.makeGesture(bored[Math.floor(Math.random() * bored.length)]);
        this.gesture!.span *= 1.7;
      }
    } else {
      this.idleTimer = 0;
    }
    const free = this.camp?.active ? this.camp.pose() : null;
    /** Sin fuego cerca se pueden llevar cosas en las patas. */
    const calmHands = !this.scenarioWaveActive && !this.scenarioTimedOut && !this.duel && this.fires.length === 0;
    const deed = this.office?.pose() ?? null;
    if (running) this.followRide(dt);
    this.rig.root.position.set(this.player.x, this.playerFallY + this.playerHeight, this.player.z);
    if (this.hopping) {
      const hop = this.hopping, k = Math.min(1, (hop.t += dt) / 0.34), left = 1 - k * k * (3 - 2 * k);
      this.rig.root.position.x += hop.x * left; this.rig.root.position.z += hop.z * left; this.rig.root.position.y += hop.y * left + Math.sin(k * Math.PI) * 0.2;
      if (k >= 1) { this.hopping = null; if (this.lounge) audio.sfx("thud", 0.25); }
    }
    this.rig.root.visible = !free?.hidden && !this.demo && !(this.snap && !this.snap.selfie) && !(this.chasing && this.viewCam.mode === "first");
    if (this.snap || this.ride) this.rig.marker.visible = false;
    else if (this.ringOff) this.rig.marker.visible = true;
    this.ringOff = !!this.snap || !!this.ride;
    this.rig.root.rotation.y = this.angleLerp(this.rig.root.rotation.y, this.player.facing, dt * 14);
    this.recline(this.rig.root, !!free?.lie || !!deed?.lie, dt);
    if (this.cheer > 0) this.cheer -= dt;
    if (this.switchAnim > 0) this.switchAnim = Math.max(0, this.switchAnim - dt * 2.2);
    this.rig.animate(
      {
        speed: running ? Math.max(speed, free?.walk ?? 0) : this.snap ? speed : 0,
        sit: free?.sit || deed?.sit || (this.lounge?.seat ?? null) !== null || this.bathing?.mode === "kayak",
        asleep: deed?.lie,
        spraying: running && (this.spraying || !!deed?.reach && !this.office?.doing || !!free?.hold || this.larder.holding && calmHands || this.field.rescue?.phase === "carry"),
        heat: running && this.nearHeat,
        cheer: !!this.snap?.selfie || this.cheer > 0 || this.phase === "floorclear" || !!free?.cheer,
        blocked: running && this.nearHeat && (this.sprayHeld || this.sprayButton),
        dancing: !!deed?.dancing && !this.office?.doing || this.idleTimer > 8 && !this.gesture && !this.lounge && !this.snap && !this.inDialogue && !free && !deed,
        eating: running && (!this.meal || this.meal.quick) && (this.eatingCheese !== null || this.eatAnim > 0 || !!free?.eating || !!deed?.eating),
      },
      t,
      dt
    );
    // Cada pie, a la altura de lo que pisa: puentes, rampas y peldaños.
    if (this.climbY > 0) { const s = this.level.stairs; plantFeet(this.rig, { height: (x, z) => Math.abs(z - s.z) < 0.75 ? treadHeight(x - s.x) : this.climbY, steps: true }); }
    else if (this.grounded && !this.leap && !this.lounge && !this.hopping && (this.stepY > 0.01 || this.level.relief) && !free && !this.office?.lift) this.plant(this.rig);
    if (this.carved !== this.rig) { this.carved = this.rig; sculptBody(this.rig.root, this.ambience.sculpt); }
    this.inertia.update({ root: this.rig.root, body: this.rig.body, tail: this.rig.bones, loose: this.rig.loose }, speed, t, dt, this.ambience.bones);
    // Quien juega mira a quien le habla, o a lo que tiene a mano.
    const seen = this.dialogueNpc && this.scenarioDialogue ? this.dialogueNpc : this.promptOptions.find((o) => o.id === this.promptChoice) ?? this.promptOptions[0], view = seen && "target" in seen ? { ...seen.target, y: -0.25 } : seen ? { x: seen.x, z: seen.z } : null;
    if (!this.gesture && !this.spraying && !this.meal) this.gaze.update(this.rig.head, this.rig.root.rotation.y, this.player, (free || deed) && !(this.seated && this.scenarioDialogue) || speed > 0.5 || this.cheer > 0 ? null : view, dt, 0.8);
    this.poseGesture(dt, t);
    this.poseBlooper(0, this.rig, this.player.facing);
    this.updateMeal(dt);
    this.office?.grip(this.rig); this.camp?.grip(this.rig);
    this.bathing?.pose(this.rig, dt, t);
    if (this.lounge?.pose === "stretch") {
      // Brazos arriba, a un lado, al otro y toque de puntas.
      const p = this.lounge.time, up = Math.min(1, p * 2), fold = Math.max(0, Math.sin((p - 4.2) * 1.2)) * (p > 4.2 ? 1 : 0);
      this.rig.arm.rotation.set(-2.8 * up + fold * 1.5, 0, 0.25 * up); this.rig.armL.rotation.set(-2.8 * up + fold * 1.5, 0, -0.25 * up);
      this.rig.body.rotation.z += Math.sin(p * 1.7) * 0.24 * up * (1 - fold);
      this.rig.body.rotation.x += fold * 0.75;
    }
    if (this.switchAnim > 0) {
      const s = Math.sin(this.switchAnim * Math.PI); // 0->1->0
      this.rig.arm.rotation.x -= s * 0.9;
      this.rig.arm.rotation.z += s * 0.5;
      this.rig.body.rotation.y += s * 0.35;
      this.rig.root.position.y += s * 0.06;
    }

    if (this.waking) {
      // Le pone las dos patas en los hombros y respira a la par; las piernas siguen a lo suyo.
      const k = this.waking.t / SHAKE_TIME;
      const grip = envelope(k);
      const swing = wobble(k);
      if (!this.spraying) this.rig.arm.rotation.set(-1.4 * grip + swing * 0.07, 0, -0.18 * grip);
      this.rig.armL.rotation.set(-1.4 * grip - swing * 0.07, 0, 0.18 * grip);
      this.rig.body.rotation.x += 0.1 * grip - breath(k) * 0.07;
      this.rig.body.rotation.z += swing * 0.05;
    }
    this.animateSwap(running ? dt : 0);
    this.animateLeaving(running ? dt : 0, t);
    if (this.startle > 0) { this.startle = Math.max(0, this.startle - dt); this.rig.body.position.y += Math.sin(this.startle / 0.45 * Math.PI) * 0.07; this.rig.body.rotation.x -= Math.sin(this.startle / 0.45 * Math.PI) * 0.12; }
    // Mientras escucha, asiente y ladea el cuerpo hacia quien habla.
    if (this.inDialogue && this.speakingActor && speed < 0.1) { this.rig.body.rotation.x += 0.03 + Math.max(0, Math.sin(t * 1.9)) ** 6 * 0.1; this.rig.body.rotation.z += Math.sin(t * 0.9) * 0.03; }
    const shovel = this.quests.arm;
    if (shovel !== null) this.rig.armL.rotation.set(shovel, 0, -0.12);
    const awe = this.guide?.awe;
    if (awe) {
      // Se agacha a mirar el suelo, o se estira para ver las copas.
      const k = Math.min(1, awe.time / 0.5, Math.max(0, awe.span - awe.time) / 0.4);
      this.rig.body.rotation.x += (awe.gaze < 0 ? 0.36 : awe.gaze > 0 ? -0.2 : 0) * k;
      this.rig.body.rotation.z += Math.sin(t * 1.4) * 0.05 * k;
      this.rig.body.position.y += (awe.gaze > 0 ? 0.025 : 0) * k;
    }
    this.animateWild(t, dt, running);

    // --- quesos escondidos: flotan suave y brillan para que se vean
    for (const cheese of this.cheeses) {
      if (cheese.eaten) continue;
      cheese.group.position.y = cheese.baseY + Math.sin(t * 2.2 + cheese.bob) * 0.035;
      cheese.group.rotation.y += dt * 0.7;
      cheese.glow.scale.setScalar(1 + Math.sin(t * 3.4 + cheese.bob) * 0.12);
      cheese.glowMat.opacity = 0.2 + Math.sin(t * 3.4 + cheese.bob) * 0.08;
    }

    // --- decals (scorch → puddles → ripples → rings) in draw order
    for (const s of this.scorches) {
    let color = 0x2a1a10;
    if (s.type === "water") color = 0x9fd6e6;
    else if (s.type === "powder") color = 0xf5f5f5;
    else if (s.type === "co2") color = 0xa0a0a0;
    else if (s.type === "dust") color = 0x3b3832;
    else if (s.type === "wetChemical") color = 0xffe0b2;
    else if (s.type === "foam") color = 0xe8f4f8;
    fx.decal(DECAL_SCORCH, s.x, 0.04, s.z, s.r, 1, color, s.seed);
  }
    for (let i = this.puddles.length - 1; i >= 0; i--) {
      const p = this.puddles[i];
      p.r += (p.target - p.r) * Math.min(1, dt * 3);
      if (running) p.life -= dt;
      if (p.life <= 0) {
        this.puddles.splice(i, 1);
        continue;
      }
      fx.decal(DECAL_PUDDLE, p.x, 0.042, p.z, p.r * 2, Math.min(1, p.life / 3), p.color, p.seed);
    }
    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.age += dt;
      if (r.age > 0.7) {
        this.ripples.splice(i, 1);
        continue;
      }
      const k = r.age / 0.7;
      fx.decal(DECAL_RIPPLE, r.x, r.y ?? 0.046, r.z, r.size * (0.3 + k), (1 - k) * 0.85, 0xeefcff, 0);
    }

    // --- interact ring around whatever Momo can act on right now
    if (this.promptKind === "debris" && this.promptDebris) {
      const d = this.promptDebris;
      const holding = this.interactHeld || this.pad.a;
      fx.decal(DECAL_RING, d.x, 0.048, d.z, Math.max(d.w, d.d) * 1.15, holding ? 0.75 : 0.4, 0xd8a24a, 0.4);
    }
    if (this.promptOffice) fx.decal(DECAL_RING, this.promptOffice.x, 0.052, this.promptOffice.z, 1.35, 0.4 + Math.sin(t * 5) * 0.15, 0xf7d774, 0.4);
    if (this.promptKind === "camp" && this.promptSpot) {
      const { x, z, kind } = this.promptSpot;
      fx.decal(DECAL_RING, x, 0.052, z, kind === "tent" || kind === "canoe" ? 2.1 : 1.6, 0.5 + Math.sin(t * 5) * 0.2, 0xf7d774, 0.4);
    }
    if (this.promptKind === "quest" && this.promptTarget) fx.decal(DECAL_RING, this.promptTarget.x, 0.052, this.promptTarget.z, 1.5, 0.5 + Math.sin(t * 5) * 0.2, 0xf7d774, 0.4);
    if (this.promptKind === "cheese" && this.promptCheese) {
      const c = this.promptCheese;
      fx.decal(DECAL_RING, c.x, c.baseY - 0.12, c.z, 0.9, 0.55 + Math.sin(t * 6) * 0.2, 0xf7c948, 0.4);
    }
    if (this.promptNpc) {
      const pulse = 0.5 + Math.sin(t * 7) * 0.5;
      fx.decal(
        DECAL_RING,
        this.promptNpc.x,
        0.048,
        this.promptNpc.z,
        RESCUE_RANGE * 1.35,
        0.55 + pulse * 0.35,
        0x6fce8f,
        0.4
      );
      fx.glow(this.promptNpc.x, 0.55, this.promptNpc.z, 1.5, 0.16 + pulse * 0.1, false);
    }

    // --- fires
    const all = this.fires.concat(this.dyingFires);
    for (const fire of all) {
      fire.age += dt;
      if (fire.age < 0) continue;
      const { x, y, z } = fire.spawn;
      const pop = fire.age < 0.5 ? Math.max(0, easeOutBack(fire.age / 0.5)) : 1;
      const hpr = clamp(fire.hp / fire.maxHp, 0, 1);
      fire.hit = Math.max(0, fire.hit - dt * 4);
      let s = (0.5 + 0.5 * hpr) * pop;
      if (fire.dying > 0) {
        fire.dying -= dt;
        s *= Math.max(0, fire.dying / 0.5);
      }
      s *= 1 - fire.hit * (0.06 + Math.sin(t * 38 + fire.seed * 9) * 0.06);
      const breath = 1 + Math.sin(t * 5 + fire.seed * 20) * 0.05;
      const heat = clamp(0.35 + hpr * 0.65 - fire.hit * 0.25, 0, 1);
      const ox = this.cameraRight.x;
      const oz = this.cameraRight.z;
      fx.flame(x - ox * 0.24 * s, y + 0.02, z - oz * 0.24 * s, 0.62 * s, 1.0 * s * breath, fire.seed + 0.37, heat * 0.85);
      fx.flame(x + ox * 0.26 * s, y + 0.02, z + oz * 0.26 * s, 0.58 * s, 0.92 * s * breath, fire.seed + 0.71, heat * 0.85);
      fx.flame(x, y + 0.03, z, 1.0 * s, 1.65 * s * breath, fire.seed, heat);
      const flicker = 0.75 + Math.sin(t * 11 + fire.seed * 30) * 0.12 + Math.sin(t * 23 + fire.seed * 7) * 0.08;
      fx.glow(x, 0.06, z, 3.6 * s, 0.42 * flicker, true);
      fx.glow(x, y + 0.65 * s, z, 2.5 * s, 0.38 * flicker);
      if (fire.dying <= 0) {
        const d = Math.hypot(this.player.x - x, this.player.z - z);
        const inside = d < DANGER_RADIUS && this.phase === "playing";
        const ringAlpha = (inside ? 0.85 + Math.sin(t * 14) * 0.15 : 0.42) * pop;
        fx.decal(DECAL_RING, x, 0.05, z, DANGER_RADIUS * 2, ringAlpha, inside ? 0xff3b1f : 0xe2582c, 0);
      }

      // particles: smoke, embers, steam when hit
      if (fire.dying <= 0) {
        fire.smokeAcc += dt;
        if (fire.smokeAcc > (this.mobile ? 0.24 : 0.17)) {
          fire.smokeAcc = 0;
          this.puffs.spawn(x + rand(-0.15, 0.15), y + 1.2 * s, z + rand(-0.15, 0.15), rand(-0.15, 0.15), rand(0.7, 1.1), rand(-0.15, 0.15), rand(1.6, 2.4), Math.random() > 0.5 ? 0x5b4d43 : 0x6e6159, 0.35 * s, 1.3 * s, 0.32);
        }
        fire.emberAcc += dt;
        if (fire.emberAcc > 0.08) {
          fire.emberAcc = 0;
          this.embers.spawn(x + rand(-0.3, 0.3) * s, y + rand(0.3, 0.9) * s, z + rand(-0.3, 0.3) * s, rand(-0.5, 0.5), rand(0.8, 2.0), rand(-0.5, 0.5), rand(0.6, 1.2), Math.random() > 0.5 ? 0xffb347 : 0xff7a3c, rand(0.06, 0.1), 0.02, 1);
        }
        if (fire.hit > 0.5 && Math.random() < dt * 22) {
          this.puffs.spawn(x + rand(-0.3, 0.3), y + rand(0.3, 0.9) * s, z + rand(-0.3, 0.3), rand(-0.3, 0.3), rand(1, 1.8), rand(-0.3, 0.3), rand(0.7, 1.1), 0xf6f4ee, 0.3, 0.95, 0.6);
        }
      }
    }
    this.dyingFires = this.dyingFires.filter((f) => f.dying > 0);

    // --- Profesor Mara del tutorial (camina al siguiente cuarto o mira a Momo)
    for (const actor of this.tutorialActors) {
      const moving = Math.hypot(actor.vx, actor.vz) > 0.05;
      const sprayFire = this.scientistRescue === "spray" ? this.fires[0] : null;
      const targetAngle = sprayFire
        ? Math.atan2(sprayFire.spawn.x - actor.x, sprayFire.spawn.z - actor.z)
        : moving
          ? Math.atan2(actor.vx, actor.vz)
          : this.inDialogue ? this.talkAngle(actor, this.player) : Math.atan2(this.player.x - actor.x, this.player.z - actor.z);
      actor.rig.root.rotation.y = this.angleLerp(actor.rig.root.rotation.y, targetAngle, dt * (moving ? 8 : 5));
      const lecturing = this.tutorial && this.tutorialPhase === "talk";
      animateRabbit(actor.rig, moving || lecturing ? "walk" : "safe", false, moving ? 1 : 0, t + actor.seed, dt, sprayFire ? "spray" : lecturing ? "talk" : undefined, this.voiceEnergy);
      if (lecturing && !sprayFire && actor === this.speakingActor) { this.acting.pose(actor.rig, t, dt, this.voiceEnergy); meetEyes(actor.rig, actor.rig.root.rotation.y, actor, this.player); }
    }

    // --- NPC rabbits
    const farAway = !!this.level.brooks && !this.demo && !this.lens;
    for (const npc of this.npcs) {
      if (this.demo && !this.menu.fire) {
        this.animateMenuNpc(npc, t, dt);
        continue;
      }
      // En un mapa tan grande, a quien no cabe en pantalla no hace falta posarlo.
      if (farAway) {
        const show = Math.hypot(npc.x - this.player.x, npc.z - this.player.z) < 27;
        npc.rig.root.visible = show;
        if (!npc.rig.root.userData.rests) { npc.rig.root.userData.rests = true; restWhenHidden(npc.rig.root); }
        npc.panicSign.visible &&= show;
        if (!show) continue;
      } else npc.rig.root.visible = true;
      const posing = this.photoCall?.hold(npc) ?? null;
      const ground = this.floorAt(npc.x, npc.z);
      const before = npc.rig.root.position.y;
      npc.rig.root.position.set(npc.x, npc.y || (Math.abs(ground - before) < 0.02 ? ground : before + (ground - before) * Math.min(1, dt * 14)), npc.z);
      const helper = this.helperOf(npc);
      const isPal = helper?.ally.mode === "follow" || npc === this.guest || npc === this.buddy && !!this.camp?.active;
      const speed = posing !== null || this.snap && !running ? 0 : isPal && this.camp?.palStride ? this.camp.palStride * 3.4 : Math.hypot(npc.vx, npc.vz);
      const talking = this.dialogueNpc === npc && this.scenarioDialogue !== null;
      const calmWild = !!this.scenarioId && !this.scenarioWaveActive && !npc.role;
      const greet = calmWild && !talking && Math.hypot(this.player.x - npc.x, this.player.z - npc.z) < 2.8;
      const mark = this.cast?.marks.get(npc);
      /** Compañía sentada en el mismo banco: habla y escucha sin levantarse. */
      const benched = isPal && !!this.camp?.seated && this.camp.palPose() === "sit";
      if (posing !== null) { /* Mira a la cámara. */ }
      else if (mark) npc.facing = mark.facing;
      else if (benched) { /* Mira hacia donde mira su asiento. */ }
      else if ((helper || npc === this.guest) && !talking) {
        // Su cabeza ya decide hacia dónde mira.
      } else if (this.service?.owns(npc.name) && !talking) {
        // El trabajo decide hacia dónde mira; a la mesa, siempre al plato.
      } else if (npc.seat !== undefined) {
        npc.facing = npc.seat;
      } else if (talking || greet || npc === this.safeTalk || npc === this.waking?.npc || this.attends(npc)) {
        npc.facing = this.angleLerp(npc.facing, talking ? this.talkAngle(npc, this.player) : Math.atan2(this.player.x - npc.x, this.player.z - npc.z), dt * 10);
      } else if (speed > 0.1) {
        npc.facing = this.angleLerp(npc.facing, Math.atan2(npc.vx, npc.vz), dt * 10);
      }
      npc.rig.root.rotation.y = npc.facing;
      if (isPal) this.recline(npc.rig.root, !!free?.lie, dt);
      const scared = npc.state === "panic" && !talking && !calmWild && !((posing ?? 0) > 0.2);
      const mood = talking || npc === this.safeTalk || calmWild ? "walk" : npc.state === "safe" ? (this.office && speed > 0.3 && (this.settled || npc.carefree) ? "walk" : "safe") : npc.state === "walk" ? "walk" : "panic";
      npc.button = Math.max(0, npc.button - dt);
      npc.blink -= dt;
      if (npc.blink <= 0) npc.blink = Math.random() * 3 + 1.4;
      if (npc.state === "panic" && Math.random() < dt * 0.8) {
        this.puffs.spawn(npc.x + rand(-0.15, 0.15), 0.72, npc.z + rand(-0.15, 0.15), rand(-0.2, 0.2), 0.4, rand(-0.2, 0.2), 0.8, 0xe8dcc6, 0.2, 0.5, 0.5);
      }
      const stride = Math.floor(npc.rig.phase / Math.PI);
      const craft = npc.role === "paseante" && speed < 0.1 && calmHands && npc !== this.guest && !npc.habit?.gesture ? KidRange.action(npc.name, t) : undefined;
      const duty = this.service?.owns(npc.name) && (!talking || npc.y) ? this.service.act(npc.name) : npc.seat !== undefined ? "sit" as const : undefined;
      const action = duty ? duty : benched ? "sit" as const : npc === this.server?.npc && !talking ? this.server.act === "work" && this.server.age > 1.6 ? "talk" as const : this.server.act : mark ? this.flight instanceof Ending && this.flight.time > 1.3 && !this.bloop(1)?.still ? "cheer" as const : undefined : talking ? "talk" as const : isPal && this.camp?.active ? this.camp.palPose() : helper?.ally.spraying ? "spray" as const : isPal && !awe && this.guide?.caption && this.guide.caption.revealed < this.guide.caption.text.length ? "talk" as const : npc.busy ? "work" as const : craft;
      animateRabbit(npc.rig, mood, scared, speed, t, dt, action, action === "talk" ? this.voiceEnergy : 0);
      if (!talking && !scared && !action) npc.rig.gaze.update(npc.rig.head, npc.facing, npc, Math.hypot(this.player.x - npc.x, this.player.z - npc.z) < 3.4 ? this.player : null, dt);
      if (talking) { this.acting.pose(npc.rig, t, dt, this.voiceEnergy); meetEyes(npc.rig, npc.facing, npc, this.player); }
      if (npc === this.waking?.npc) this.poseShaken(npc);
      if (this.service?.owns(npc.name) && !(talking && !npc.y)) this.service.pose(npc.name, npc);
      else if (!scared && !action && posing === null) npc.habit?.pose(npc.rig, t + npc.seed * 20);
      this.workTrade(npc, running && calmHands && speed < 0.1 && !scared && !action && !mark && !isPal && posing === null && !npc.y, t, dt);
      if (mark && !this.flightCrowd) this.poseBlooper(1, npc.rig, npc.facing);
      if (posing !== null) this.photoCall!.apply(npc, npc.rig, t);
      if (this.surfaces && !npc.y && (ground > 0.01 || this.level.relief)) this.plant(npc.rig);
      // Pasos: suenan al pisar, flojitos y solo si el conejo está al lado.
      if (running && npc.rig.gait > 0.25 && Math.floor(npc.rig.phase / Math.PI) !== stride) {
        this.footstep(npc.x, npc.z, 0.45 * this.hearing(npc.x, npc.z, STEP_HEARING));
      }
      npc.panicSign.visible = scared;
      npc.panicSign.position.y = 1.22 + Math.sin(t * 4 + npc.seed * 50) * 0.07;
      if (npc.coin) {
        npc.coin.visible = !scared && !this.snap && !this.cast && !this.scenarioDialogue && !this.scenarioWaveActive && !this.camp?.active && npc !== this.guest;
        npc.coin.position.y = 1.42 + Math.sin(t * 2.2 + npc.seed * 50) * 0.05;
        // Gira como una moneda de verdad.
        npc.coin.scale.set(0.34 * (0.35 + 0.65 * Math.abs(Math.cos(t * 1.3 + npc.seed * 20))), 0.34, 1);
      }
    }

    this.animateMurmurs(dt);
    if (this.buu) this.animateBuu(t, dt);
    this.camp?.ambient(dt, t);
    if (running) this.quests.update(dt, t);
    // Volver al campamento con la pala en la mano da por terminado el encargo.
    if (this.quests.errand?.armed && this.place === "camp" && this.player.z < MEADOW_Z - 4) this.leaveErrand();
    if (running) this.lab?.update(dt, t, this.tutorialDone);
    this.dressHero();
    turnOutside(this.spinners, this.simTime, dt);
    if (running) this.care?.update(dt);
    if (running) this.bathing?.update(dt);
    if (running && !this.scenarioWaveActive) this.trek?.update(dt);
    this.trek?.draw(t);
    if (running) { this.updateCoach(dt); this.updateLesson(dt); }
    this.updateTapMark();
    if (this.nudge) { this.nudge.on = bindings.guide; if (running) this.nudge.update(dt); this.nudge.draw(t, dt); }
    this.bathing?.draw(dt, t);
    if (running) this.larder.update(dt, !calmHands || !!this.camp?.active || !!this.field.rescue);
    if (running) this.field.update(dt, calmHands);
    if (running && this.mate === "lola" && this.lolaMap.walk(dt)) {
      this.callbacks.onToast("¡El Mapa de Lola es tuyo! Ahora ves dónde está cada quien.", "good");
      audio.sfx("clear", 0.6);
      this.emitHud();
    }
    if (running) this.kids?.update(dt, this.npcs, (name) => this.scenarioWaveActive || this.dialogueNpc?.name === name || this.npcs.some((n) => n.name === name && this.attends(n)));
    if (this.place === "tent" && this.camp && this.quests.save.told) this.fx.glow(FLORA_ALTAR.x, 1, FLORA_ALTAR.z - 0.3, 2.6, 0.2 + Math.sin(t * 1.6) * 0.05);
    if (running) this.wild?.update(dt, t);
    if (running) this.fauna?.update(dt, t);
    this.party?.update(t, (x, y, z, size, alpha) => this.fx.glow(x, y, z, size, alpha));
    this.lightHome(t);
    if (running) this.bloom?.update(dt);
    if (running && this.balls) {
      const kickers = [this.player, ...this.npcs.filter((n) => n.role === "nino" || n.role === "zorro")];
      this.balls.update(Math.min(dt, 0.05), this.camp?.active ? kickers.slice(1) : kickers);
    }
    if (this.reader) {
      animateRabbit(this.reader, "walk", false, 0, t + 3, dt, "sit");
      // De vez en cuando levanta la vista del libro.
      this.reader.head.rotation.x += Math.sin(t * 0.37) > 0.82 ? -0.12 : 0.22;
    }
    audio.fire(running ? Math.max(this.fires.length ? this.crackle : 0, this.camp?.crackle ?? 0) : 0);
    if (running) { this.office?.ambient(dt); this.scenes.update(dt); }
    if (running && this.mood) this.mood.update(dt, {
      puffs: this.puffs, embers: this.embers, player: this.player,
      spark: (far) => audio.sfx("click", Math.max(0.05, 0.4 - far * 0.04)),
      smokers: this.npcs.filter((n) => n.state !== "panic" && n.rig.look.gear.some((item) => item === "cigarette" || item === "cigar")),
    });
    const { eye } = this.viewCam;
    this.holograms?.update(t, (x, z) => (this.chasing ? Math.atan2(eye.position.x - x, eye.position.z - z) : Math.PI / 4), (id) => this.fires.some((f) => f.id === id));
    this.followClock(); this.updateSky(dt, running);
    audio.cozy(dt, { rain: this.skyFx?.group.visible ? this.skyFx.feel.rain : 0, wind: this.underSky ? this.skyFx?.feel.wind ?? 0 : 0, outdoors: !this.indoors && !!this.scenarioId, night: this.night, calm: running && this.fires.length === 0 && !this.inDialogue });
    if (this.night && !this.sky) this.animateNight(t);

    // --- water stream
    if (running && this.spraying) this.emitWater(dt);
    else if (running && this.nearHeat && (this.sprayHeld || this.sprayButton) && Math.random() < dt * 10) {
      const tip = this.rig.nozzleTip.getWorldPosition(this.tmpV);
      const agent = sprayAgent(this.extinguisherType);
      if (agent === "liquid") {
        const [c1] = liquidDropColors(this.extinguisherType);
        this.water.spawn(tip.x, tip.y, tip.z, rand(-0.3, 0.3), 0.3, rand(-0.3, 0.3), 0.8, c1, 0.08, 0.06, 0.8);
      } else if (this.extinguisherType === "X") {
        this.water.spawn(tip.x, tip.y, tip.z, rand(-0.3, 0.3), 0.3, rand(-0.3, 0.3), 0.8, 0xffd84d, 0.09, 0.08, 0.85);
      } else {
        const color = agent === "gas" ? 0xa0a0a0 : this.extinguisherType === "D" ? 0x3b3832 : 0xf5f5f5;
        this.puffs.spawn(tip.x, tip.y, tip.z, rand(-0.3, 0.3), 0.3, rand(-0.3, 0.3), 0.8, color, 0.08, 0.2, 0.5);
      }
    }

    this.water.update(dt);
    this.puffs.update(dt);
    this.coinFx.update(dt, this.player);
    this.embers.update(dt);
    this.confetti.update(dt);

    // droplets reaching the floor create ripples + puddles
    if (this.water.hits.length) {
      this.rippleAccum += dt;
      for (let i = 0; i < this.water.hits.length; i++) {
        const h = this.water.hits[i];
        if (i === 0 && this.rippleAccum > 0.07) {
          this.rippleAccum = 0;
          this.ripples.push({ x: h.x, z: h.z, age: 0, size: rand(0.45, 0.8) });
          if (this.ripples.length > 22) this.ripples.shift();
        }
        // Solo agregar puddle de agua cuando se usa extintor A; los otros tipos ya añaden el suyo en extinguishFire
    if (this.extinguisherType === "A" && Math.random() < 0.08) this.addPuddle(h.x, h.z, rand(0.45, 0.75));
      }
    }

    // --- stairs beacon
    if (this.stairsArrow && this.stairsRing && this.stairsBeam) {
      this.stairsArrow.position.y = this.stairsArrow.userData.base + Math.sin(t * 3) * 0.12;
      this.stairsArrow.rotation.y += dt * 2.4;
      const [ringMat, , beamMat] = this.stairsMats;
      ringMat.opacity = 0.65 + Math.sin(t * 4) * 0.3;
      beamMat.opacity = 0.14 + Math.sin(t * 2.4) * 0.05;
      this.stairsRing.scale.setScalar(1 + Math.sin(t * 4) * 0.08);
    }

    fx.end();
  }

  /** Dónde cae el chorro cuando riega una raíz o apaga una fogata. */
  private soakAt: { x: number; y: number; z: number } | null = null;
  private emitWater(dt: number) {
    const tip = this.rig.nozzleTip.getWorldPosition(this.tmpV);
    const target = this.tmpV2;
    const locked = this.targetFire && this.targetInRange;
    if (!locked && this.soakAt) target.set(this.soakAt.x, this.soakAt.y, this.soakAt.z);
    else if (locked && this.targetFire) {
      target.set(this.targetFire.spawn.x, this.targetFire.spawn.y + 0.35, this.targetFire.spawn.z);
    } else {
      target.set(
        this.player.x + Math.sin(this.player.facing) * (SPRAY_RANGE * 0.8),
        0.02,
        this.player.z + Math.cos(this.player.facing) * (SPRAY_RANGE * 0.8)
      );
      if (!clearLine(this.level.walls, tip.x, tip.z, target.x, target.z)) {
        let clearDistance = 0;
        let blockedDistance = 1;
        const dx = target.x - tip.x;
        const dz = target.z - tip.z;
        for (let i = 0; i < 7; i++) {
          const middle = (clearDistance + blockedDistance) / 2;
          if (clearLine(this.level.walls, tip.x, tip.z, tip.x + dx * middle, tip.z + dz * middle)) clearDistance = middle;
          else blockedDistance = middle;
        }
        target.set(tip.x + dx * clearDistance, 0.5, tip.z + dz * clearDistance);
      }
    }
    const dx = target.x - tip.x;
    const dy = target.y - tip.y;
    const dz = target.z - tip.z;
    const dist = Math.hypot(dx, dz);
    const T = clamp(dist / 7.2, 0.16, 0.7);
    // Tasa de partículas por agente: A=agua ABC=espuma BC=CO2 D=polvo K=químico
    const rate = this.mobile ? 150 : 210;
    this.sprayAccum += dt * rate;
    while (this.sprayAccum >= 1) {
      this.sprayAccum -= 1;
      const j = 1 + rand(-0.05, 0.05);
      const tt = T * j;
      const vx = dx / tt + rand(-0.25, 0.25);
      const vz = dz / tt + rand(-0.25, 0.25);
      const vy = dy / tt - 0.5 * GRAVITY * tt + rand(-0.2, 0.2);
      const c = Math.random();
      // Color y tipo de partícula por extintor
      let color: number;
      let pool: typeof this.water;
      switch (this.extinguisherType) {
        case "A": { // Agua azul clara
          color = c > 0.66 ? 0xe9fbff : 0xbfe8f2;
          pool = this.water;
          break;
        }
        case "ABC": { // Polvo blanco
          color = 0xf5f5f5;
          pool = this.puffs;
          break;
        }
        case "BC": { // CO2 gris
          color = 0xa0a0a0;
          pool = this.puffs;
          break;
        }
        case "D": { // Polvo metálico oscuro
          color = 0x3b3832;
          pool = this.puffs;
          break;
        }
        case "K": { // Químico húmedo: gotas cálidas
          color = Math.random() > 0.5 ? 0xffd9b5 : 0xffe7cc;
          pool = this.water;
          break;
        }
        case "B": { // Espuma AFFF: gotas de espuma
          color = Math.random() > 0.5 ? 0xe8f4f8 : 0xd4edf5;
          pool = this.water;
          break;
        }
        case "X": { // Queso derretido amarillo: gotas espesas doradas
          color = Math.random() > 0.5 ? 0xffd84d : 0xf2b632;
          pool = this.water;
          break;
        }
        default: {
          color = c > 0.66 ? 0xe9fbff : c > 0.33 ? 0xbfe8f2 : 0x8fd3ea;
          pool = this.water;
      }
      }
      const spawnPool = pool === this.water ? this.water : this.puffs;
      spawnPool.spawn(
        tip.x + rand(-0.02, 0.02),
        tip.y + rand(-0.02, 0.02),
        tip.z + rand(-0.02, 0.02),
        vx,
        vy,
        vz,
        locked ? T + 0.03 : T + 0.04,
        color,
        rand(0.08, 0.11),
        rand(0.16, 0.22),
        0.92
      );
    }
    // splash at impact + nozzle mist
    this.splashAccum += dt;
    if (this.splashAccum > 0.03) {
      this.splashAccum = 0;
      if (locked) {
        const agent = sprayAgent(this.extinguisherType);
        if (this.extinguisherType === "X") {
          // Salpicadura de queso derretido amarillo.
          for (let i = 0; i < 2; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = rand(0.8, 2.2);
            this.water.spawn(target.x, target.y, target.z, Math.cos(a) * sp, rand(1.5, 3.2), Math.sin(a) * sp, 1, Math.random() > 0.5 ? 0xffd84d : 0xf2b632, 0.07, 0.04, 0.9);
          }
        } else if (agent !== "gas") {
          for (let i = 0; i < 2; i++) {
            const a = Math.random() * Math.PI * 2;
            const sp = rand(0.8, 2.2);
            if (agent === "liquid") {
              const [c1, c2] = liquidDropColors(this.extinguisherType);
              const splashColor = Math.random() > 0.5 ? c1 : c2;
              this.water.spawn(target.x, target.y, target.z, Math.cos(a) * sp, rand(1.5, 3.2), Math.sin(a) * sp, 1, splashColor, 0.07, 0.04, 0.9);
            } else {
              // Polvo: nube de partículas, nunca gotas de agua.
              const powderColor = this.extinguisherType === "D" ? 0x3b3832 : 0xf5f5f5;
              this.puffs.spawn(target.x, target.y, target.z, Math.cos(a) * sp * 0.6, rand(0.5, 1.3), Math.sin(a) * sp * 0.6, rand(0.5, 1.0), powderColor, rand(0.15, 0.3), rand(0.6, 1.0), 0.7);
            }
          }
        }
      }
      // Partículas de pulverización por agente
      let mistColor: number;
      switch (this.extinguisherType) {
        case "A": mistColor = 0xbfe8f2; break;
        case "ABC": mistColor = 0xf5f5f5; break;
        case "BC": mistColor = 0xa0a0a0; break;
        case "D": mistColor = 0x3b3832; break;
        case "K": mistColor = 0xffd9b5; break;
        case "B": mistColor = 0xe8f4f8; break; // espuma AFFF
        case "X": mistColor = 0xffd84d; break; // queso derretido
        default: mistColor = 0xbfe8f2; break;
      }
      this.puffs.spawn(tip.x, tip.y, tip.z, dx * 0.15, 0.25, dz * 0.15, 0.45, mistColor, 0.08, 0.32, 0.35);
    }
  }

  // ===================================================================== overlay
  private updateOverlay(running: boolean) {
    const W = Math.max(1, this.viewW);
    const H = Math.max(1, this.viewH);
    // Los indicadores viven en el borde real de la pantalla. El margen evita
    // que el círculo o la flecha queden cortados por el borde.
    const pad = 36;
    const halfW = Math.max(1, W / 2 - pad);
    const halfH = Math.max(1, H / 2 - pad);
    const cx = W / 2;
    const cy = H / 2;
    const playerP = this.chasing ? { x: cx, y: cy } : this.project(this.player.x, 0, this.player.z);
    // Solo se muestra sobre el foco cuando la proximidad es mínima.
    const nearDistance = 2.4;

    const placed: Array<{ x: number; y: number }> = [];
    const place = (
      ind: { el: HTMLDivElement; arrow: HTMLSpanElement },
      x: number,
      y: number,
      z: number,
      distance: number
    ) => {
      const p = this.project(x, y, z);
      const dx = p.x - playerP.x;
      const dy = p.y - playerP.y;
      const onScreen = p.x >= pad && p.x <= W - pad && p.y >= pad && p.y <= H - pad;
      const atTarget = onScreen && distance <= nearDistance;
      let px: number;
      let py: number;
      let ux = dx;
      let uy = dy;
      if (!Number.isFinite(ux) || !Number.isFinite(uy) || (Math.abs(ux) < 0.001 && Math.abs(uy) < 0.001)) {
        ux = 0;
        uy = 1;
      }
      if (atTarget) {
        px = clamp(p.x, cx - halfW, cx + halfW);
        py = clamp(p.y, cy - halfH, cy + halfH);
      } else {
        // Rayo desde el jugador hasta el objetivo, cortado con el borde de la pantalla.
        const ox = clamp(playerP.x, cx - halfW, cx + halfW);
        const oy = clamp(playerP.y, cy - halfH, cy + halfH);
        const tx = ux > 0.001 ? (cx + halfW - ox) / ux : ux < -0.001 ? (cx - halfW - ox) / ux : Infinity;
        const ty = uy > 0.001 ? (cy + halfH - oy) / uy : uy < -0.001 ? (cy - halfH - oy) / uy : Infinity;
        const k = Math.max(0, Math.min(Math.abs(tx), Math.abs(ty)));
        px = clamp(ox + ux * k, cx - halfW, cx + halfW);
        py = clamp(oy + uy * k, cy - halfH, cy + halfH);
      }
      // Nunca encima del marcador ni del mapa.
      if (py < 104 && px < 235) py = 104;
      else if (py < (this.scenarioId ? 80 : 205) && px > W - (this.scenarioId ? 130 : 185)) py = this.scenarioId ? 80 : 205;
      for (let i = 0; i < 6; i++) {
        const other = placed.find((q) => Math.hypot(q.x - px, q.y - py) < 40);
        if (!other) break;
        if (Math.abs(px - cx) > Math.abs(py - cy) * (W / H)) py = other.y + (py > cy ? -44 : 44);
        else px = other.x + (px > cx ? -44 : 44);
      }
      placed.push({ x: px, y: py });
      ind.el.style.display = "block";
      ind.el.style.transform = `translate3d(${px}px, ${py}px, 0)`;
      ind.arrow.style.opacity = atTarget ? "0" : "1";
      ind.arrow.style.transform = `rotate(${Math.atan2(uy, ux)}rad) translateX(23px)`;
    };

    let used = 0;
    const { waypoint: way } = this;
    if (running && way) {
      if (Math.hypot(way.x - this.player.x, way.z - this.player.z) < 2.6) {
        this.waypoint = null;
        audio.sfx("pickup", 0.6);
        if (way.name !== this.lessonWay) this.callbacks.onToast(`Llegaste: ${way.name}.`, "good");
      } else if (this.simTime - this.wayAt > 0.7) this.traceWay();
    }
    const step = this.waypoint?.path.find((p) => Math.hypot(p.x - this.player.x, p.z - this.player.z) > 3) ?? this.waypoint;
    if (running && step && !this.scenarioWaveActive) place(this.wayIndicator, step.x, 0.6, step.z, step === this.waypoint || Math.hypot(step.x - way!.x, step.z - way!.z) < 0.6 ? Math.hypot(step.x - this.player.x, step.z - this.player.z) : Infinity);
    else this.wayIndicator.el.style.display = "none";
    const lead = this.visit ? this.riserAhead() : this.drill ? null : this.site ? this.site.beacon() ?? (this.scenarioWaveActive ? null : this.care?.beacon() ?? null) : this.field.beacon;
    if (running && lead && (this.visit || this.place === this.home)) place(this.fieldIndicator, lead.x, 1.7, lead.z, Math.hypot(lead.x - this.player.x, lead.z - this.player.z));
    else this.fieldIndicator.el.style.display = "none";
    // Canastas: se ven con las patas libres y se esconden durante cualquier actividad.
    const spreads = running && !this.scenarioWaveActive && !this.duel && !this.camp?.active && !this.reading && this.fires.length === 0 ? this.picnics().filter((p) => !p.muted) : [];
    while (this.basketIndicators.length < spreads.length) this.basketIndicators.push(this.makeIndicator("basket"));
    this.basketIndicators.forEach((ind, i) => {
      const at = spreads[i];
      if (at) place(ind, at.x, 0.9, at.z, Math.hypot(at.x - this.player.x, at.z - this.player.z)); else ind.el.style.display = "none";
    });
    const { beacon } = this.quests;
    if (running && beacon && !this.quests.busy) {
      const away = Math.hypot(beacon.x - this.player.x, beacon.z - this.player.z);
      // El humo lleva la llama; los recados de Flora, su propia señal, que no tapa lo que se busca.
      if (this.quests.smoke?.phase === "fire") place(this.indicators[used++], beacon.x, 0.5, beacon.z, away);
      else if (away > 2.4) place(this.fieldIndicator, beacon.x, 0.5, beacon.z, away);
    }
    if (running) {
      for (const fire of this.fires) {
        if (used >= this.indicators.length || fire.age < 0) continue;
        const dist = Math.hypot(fire.spawn.x - this.player.x, fire.spawn.z - this.player.z);
        place(this.indicators[used++], fire.spawn.x, fire.spawn.y + 0.5, fire.spawn.z, dist);
      }
    }
    for (let i = used; i < this.indicators.length; i++) {
      if (this.indicators[i].el.style.display !== "none") this.indicators[i].el.style.display = "none";
    }
    if (running && this.cleared && this.climbY === 0) {
      const stairsDist = Math.hypot(this.level.stairs.x - this.player.x, this.level.stairs.z - this.player.z);
      place(this.stairsIndicator, this.level.stairs.x, 0.8, this.level.stairs.z, stairsDist);
    } else if (this.stairsIndicator.el.style.display !== "none") {
      this.stairsIndicator.el.style.display = "none";
    }

    this.placeBubble(running);
    // debris clearing bar
    const clearing = this.promptKind === "debris" && this.promptDebris && this.promptDebris.progress > 0 && !this.promptDebris.cleared;
    if (clearing && this.promptDebris) {
      const p = this.project(this.promptDebris.x, 1.15, this.promptDebris.z);
      this.debrisBar.style.display = "block";
      this.debrisBar.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      this.debrisFill.style.transform = `scaleX(${clamp(this.promptDebris.progress, 0, 1)})`;
    } else if (this.debrisBar.style.display !== "none") {
      this.debrisBar.style.display = "none";
    }

    // Letra de la clase sobre cada fuego activo.
    let badgeUsed = 0;
    if (running) {
      for (const fire of this.fires) {
        if (badgeUsed >= this.fireBadges.length) break;
        const badge = this.fireBadges[badgeUsed++];
        const fv = FIRE_VISUALS[fire.fireType];
        if (badge.textContent !== fire.fireType) badge.textContent = fire.fireType;
        badge.style.background = fv.background;
        badge.style.color = fv.text;
        badge.style.display = "grid";
        const p = this.project(fire.spawn.x, fire.spawn.y + 1.45, fire.spawn.z);
        badge.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      }
    }
    for (let i = badgeUsed; i < this.fireBadges.length; i++) {
      if (this.fireBadges[i].style.display !== "none") this.fireBadges[i].style.display = "none";
    }

    const tf = this.targetFire;
    if (running && tf && this.targetInRange && tf.dying <= 0) {
      const okExt = canExtinguish(tf.fireType, this.extinguisherType);
      this.hpBar.classList.toggle("extinguisher-correct", okExt);
      this.hpBar.classList.toggle("extinguisher-wrong", !okExt);
      const p = this.project(tf.spawn.x, tf.spawn.y + 1.9, tf.spawn.z);
      this.hpBar.style.display = "block";
      this.hpBar.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
      this.hpBar.classList.toggle("active", this.spraying);
      this.hpFill.style.transform = `scaleX(${clamp(tf.hp / tf.maxHp, 0, 1)})`;
    } else if (this.hpBar.style.display !== "none") {
      this.hpBar.style.display = "none";
    }
  }

  private getActiveColliders(): Rect[] {
    const list: Rect[] = [...this.colliders];
    for (const d of this.debris) {
      if (!d.cleared) list.push({ x: d.x, z: d.z, w: d.w, d: d.d });
    }
    return list;
  }

  private isClearPath(ax: number, az: number, bx: number, bz: number, radius = 0.30) {
    const dist = Math.hypot(bx - ax, bz - az);
    const steps = Math.ceil(dist / 0.25);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (this.blocked(ax + (bx - ax) * t, az + (bz - az) * t, radius)) return false;
    }
    return true;
  }

  private initSafeOrbit(npc: GameNpc) {
    const s = this.level.stairs;
    const cx = s.x + STAIRS_LAYOUT.orbitOffsetX;
    const idx = Math.max(0, this.npcs.indexOf(npc));
    npc.safeAngle = Math.atan2(npc.z - s.z, npc.x - cx);
    npc.safeRadius = STAIRS_LAYOUT.orbitRadius + (idx % 2) * 0.16;
    npc.safeSpeed = 0.6 + (idx % 3) * 0.12;
    npc.safeDir = idx % 2 === 0 ? 1 : -1;
    npc.safePause = 0;
    npc.safeMove = 1.4 + npc.seed * 1.8;
  }

  /** Los conejitos a salvo bailan dando vueltas alrededor de la escalera, sin pegarse a ella. */
  private updateSafeNpc(npc: GameNpc, dt: number) {
    if (this.crowd?.holds(npc)) return;
    const s = this.level.stairs;
    const cx = s.x + STAIRS_LAYOUT.orbitOffsetX;
    const cz = s.z;
    // Si te acercas de frente, se para a escucharte.
    const px = this.player.x - npc.x;
    const pz = this.player.z - npc.z;
    const dp = Math.hypot(px, pz);
    const ahead = dp > 0.01 ? -(px * Math.sin(this.player.facing) + pz * Math.cos(this.player.facing)) / dp : 1;
    if (dp < 1.75 && ahead > 0.4 && this.actionCooldown === 0) {
      npc.vx = dampSimple(npc.vx, 0, dt * 3);
      npc.vz = dampSimple(npc.vz, 0, dt * 3);
      npc.busy = false;
      if (!this.safeTalk || dp < Math.hypot(this.player.x - this.safeTalk.x, this.player.z - this.safeTalk.z)) this.safeTalk = npc;
      return;
    }
    npc.busy = false;
    if (this.settled || npc.carefree && this.office) {
      npc.busy = this.office!.work(npc.id, npc, dt, npc.carefree ? CAREFREE_LIKES : undefined);
      return;
    }
    if (npc.safePause > 0) {
      npc.safePause -= dt;
      npc.vx = dampSimple(npc.vx, 0, dt);
      npc.vz = dampSimple(npc.vz, 0, dt);
      this.moveNpc(npc, dt);
      if (npc.safePause <= 0) npc.safeMove = 1.8 + npc.seed * 2.0;
      return;
    }
    npc.safeMove -= dt;
    if (npc.safeMove <= 0) {
      npc.safePause = 0.8 + npc.seed * 0.5;
      return;
    }
    npc.safeAngle += npc.safeDir * npc.safeSpeed * dt;
    const tx = cx + Math.cos(npc.safeAngle) * npc.safeRadius;
    const tz = cz + Math.sin(npc.safeAngle) * npc.safeRadius;
    const dx = tx - npc.x;
    const dz = tz - npc.z;
    const dist = Math.hypot(dx, dz);
    const wantVx = dist > 0.01 ? Math.min(1.45, dist * 3.2) * (dx / dist) : 0;
    const wantVz = dist > 0.01 ? Math.min(1.45, dist * 3.2) * (dz / dist) : 0;
    const k = 1 - Math.exp(-9 * dt);
    npc.vx += (wantVx - npc.vx) * k;
    npc.vz += (wantVz - npc.vz) * k;
    this.moveNpc(npc, dt);
  }

  private reachStairs(npc: GameNpc) {
    if (npc.state === "safe") return;
    npc.state = "safe";
    npc.vx = 0;
    npc.vz = 0;
    npc.facing = Math.PI * 0.25;
    this.initSafeOrbit(npc);
    audio.sfx("pickup");
    buzz([15, 30, 20]);
    this.emitPopup("+100", npc.x, 1.6, npc.z, `¡${npc.name} a salvo!`, "score");
    this.score += 100;
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(0.8, 2.5);
      this.puffs.spawn(npc.x, 0.4, npc.z, Math.cos(a) * sp, rand(1.2, 2.8), Math.sin(a) * sp, rand(0.8, 1.4), 0xa9e6b8, 0.2, 0.6, 0.7);
    }
    this.checkpoint();
  }

  private rescue(npc: GameNpc) {
    if (this.scenarioId) {
      this.calmScenarioRabbit(npc, true);
      return;
    }
    npc.state = "walk";
    npc.panicSign.visible = false;
    npc.stuckTimer = 0;
    npc.lastX = npc.x;
    npc.lastZ = npc.z;
    const savedPoints = 80 + this.floor * 8 + (this.calmed() - 1) * 15;
    this.score += savedPoints;
    this.rescuedCount = this.calmed();
    const path = findPath(this.level, { x: npc.x, z: npc.z }, this.level.stairs, this.getActiveColliders());
    npc.path = path ?? [{ x: npc.x, z: npc.z }, { x: this.level.stairs.x, z: this.level.stairs.z }];
    npc.pathCursor = 1;
    npc.path[0] = { x: npc.x, z: npc.z };
    this.emitPopup(`+${savedPoints}`, npc.x, 1.5, npc.z, npc.name, "score");
    audio.sfx("rescue");
    buzz([12, 18, 12]);
    this.checkpoint();
  }

  /** Gestos, saludos y comentarios de quien no tiene nada más urgente que hacer. */
  /** Aros que brillan, copas que se mecen y el tiempo cambiante del bosque antiguo. */
  private animateWild(t: number, dt: number, running: boolean) {
    if (this.giants) {
      const giantsView = this.chasing && this.viewCam.mode !== "first" ? this.tmpV2.subVectors(this.viewCam.eye.position, this.tmpV.set(this.player.x, 0.6, this.player.z)) : this.cameraDir;
      this.giants.update(dt, t, this.player, giantsView, this.sky?.wind ?? 0, !!this.lens && giantsView === this.cameraDir, this.talkFocus > 0.3 || !!this.guide?.awe);
    }
    const { wild, meadow } = this.level;
    if (!wild && !meadow) return;
    const ring = wild ? ANCIENT_RING : TRAIL_RING;
    if (meadow && Math.hypot(ring.x - this.player.x, ring.z - this.player.z) > 34) return;
    this.fx.glow(ring.x, 1.78, ring.z, 4.4, 0.34 + Math.sin(t * 1.3) * 0.08);
    this.fx.glow(ring.x, 1.78, ring.z, 2.2, 0.3 + Math.sin(t * 2.1 + 1) * 0.1);
    this.fx.glow(ring.x, 0.08, ring.z, 3.6, 0.3, true);
    if (running && Math.random() < dt * 7) {
      const a = Math.random() * Math.PI * 2;
      this.embers.spawn(ring.x + Math.cos(a) * 1.4, 1.78 + Math.sin(a) * 1.4, ring.z, -Math.cos(a) * 0.4, -Math.sin(a) * 0.4, rand(-0.2, 0.2), 1.3, 0xffe7a8, 0.06, 0.02, 0.9);
    }
    if (!this.sky?.update(dt, t, this.player) || !running) return;
    // Destello blanco: el bosque pasa la página y todo el mundo se queda mirando.
    this.runFade(true);
    audio.office("bowl", 0.7);
    if (this.sky.climate.id === "viento") audio.nature("gust", 1);
    this.callbacks.onToast(this.sky.climate.arrive, "info");
    const crowd = this.npcs.filter((n) => Math.hypot(n.x - this.player.x, n.z - this.player.z) < 10);
    crowd.forEach((npc, i) => {
      npc.habit?.play("lookout");
      if (i < 2) this.murmur(npc, this.sky!.climate.awe[i], true);
    });
  }

  private get flightCrowd() { return this.flight instanceof Ending && this.flight.chapter.crowd; }
  /** Cada quien a su faena mientras no le hablen: solo cerca, que lejos no se ve. */
  private workTrade(npc: GameNpc, free: boolean, t: number, dt: number) {
    if (npc.trade === undefined) {
      const verbs = npc.rig.holding === "none" && npc.seat === undefined && !this.service?.owns(npc.name) ? tradeOf(npc.job) : null;
      npc.trade = verbs && new Trade(verbs, this.builder);
    }
    const { trade, habit } = npc;
    if (!trade) return;
    const far = Math.hypot(npc.x - this.player.x, npc.z - this.player.z);
    trade.step(dt, free && far < 14 && !habit?.gesture && !npc.errand && !this.attends(npc));
    if (habit) habit.working = !!trade.verb;
    const effect = trade.pose(npc.rig, t + npc.seed * 20, dt);
    if (effect && far < 9) this.workFx(effect, npc.x, npc.z, npc.facing);
  }
  private updateHabits(dt: number) {
    this.hush -= dt;
    const alarm = this.scenarioWaveActive || this.scenarioTimedOut || !!this.duel || this.fires.length > 0;
    const everyone = [...this.npcs, ...this.rangers.map((ranger) => ranger.npc)];
    for (const npc of everyone) {
      const calm = !alarm && (npc.role !== null || npc.state === "safe" || !!this.scenarioId) && npc !== this.dialogueNpc;
      if (!calm || npc.busy || !!this.camp?.active && (npc === this.guest || npc === this.buddy || this.helperOf(npc)?.ally.mode === "follow")) { npc.habit?.stop(); continue; }
      npc.habit ??= new Habit(plainName(npc.name));
      const distance = Math.hypot(npc.x - this.player.x, npc.z - this.player.z);
      const free = Math.hypot(npc.vx, npc.vz) < 0.9 && npc.errand?.stage !== "go" && npc.errand?.stage !== "back";
      const line = npc.habit.update(dt, distance, free);
      if (line && distance < 7.5) this.murmur(npc, line);
    }
  }

  /** Quien está a un paso de ti y podría hablarte se para y te mira: nadie se va a media frase. */
  private attends(npc: GameNpc): boolean {
    if (!npc.role || npc.role === "zorro" || this.scenarioWaveActive || this.duel || this.demo || this.camp?.active || this.field.leads(npc)) return false;
    return Math.hypot(npc.x - this.player.x, npc.z - this.player.z) < (npc === this.promptNpc ? 2.4 : 1.75);
  }

  private readonly acting = new Acting();
  private emote: { el: HTMLElement; left: number } | null = null;
  /** Lee lo que se dice ahora mismo y suelta el gesto que toca. */
  private act(dt: number) {
    const lecture = this.tutorial && this.tutorialPhase === "talk";
    const text = this.scenarioDialogue ? this.dialogueFullText : lecture ? this.tutorialSpeechText : "";
    const revealed = this.scenarioDialogue ? this.dialogueRevealed : this.tutorialReveal;
    const feeling = this.acting.follow(text, revealed, dt);
    if (this.emote && ((this.emote.left -= dt) <= 0 || !text)) { this.emote.el.remove(); this.emote = null; }
    const who = this.speakingActor;
    if (!who) return;
    const sign = feeling && EMOTES[feeling];
    if (sign && !this.emote) {
      const el = document.createElement("div");
      el.className = `npc-emote is-${feeling}`;
      el.setAttribute("aria-hidden", "true");
      el.innerHTML = "<b></b>";
      el.firstElementChild!.textContent = sign;
      this.overlay.appendChild(el);
      this.emote = { el, left: 1.15 };
    }
    if (this.emote) {
      const { rig } = who;
      const p = this.project(who.x, rig.root.position.y + 1.2 * rig.root.scale.y, who.z);
      this.emote.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px)`;
    }
    // Quien escucha también reacciona: un respingo con los sustos.
    if (feeling === "surprise" || feeling === "alarm") this.startle = 0.45;
  }
  private startle = 0;

  /** Le pone las patas en los hombros y respiran juntos mientras se sigue jugando; el rescate cuenta al soltarlo. */
  private startShake(npc: GameNpc) {
    this.finishShake();
    this.waking = { npc, t: 0 };
    audio.sfx("pickup", 0.3);
    buzz([12, 220, 12]);
  }

  private updateShake(dt: number) {
    const shake = this.waking;
    if (!shake) return;
    const { npc } = shake;
    if (!this.spraying) this.player.facing = this.angleLerp(this.player.facing, Math.atan2(npc.x - this.player.x, npc.z - this.player.z), dt * 16);
    shake.t += dt;
    if (shake.t >= SHAKE_TIME) this.finishShake();
  }

  private finishShake() {
    const npc = this.waking?.npc;
    this.waking = null;
    // En ese instante pudo calmarlo otra persona.
    if (!npc || npc.state !== "panic" || !this.npcs.includes(npc)) return;
    const line = npc.thanks ?? QUICK_THANKS[Math.floor(Math.random() * QUICK_THANKS.length)];
    npc.vx = npc.vz = 0;
    this.rescue(npc);
    this.murmur(npc, line, true, Math.min(2.2, 1.1 + line.length * 0.02));
    this.emitHud();
  }

  private poseShaken(npc: GameNpc) {
    const k = this.waking!.t / SHAKE_TIME;
    const grip = envelope(k);
    const swing = wobble(k);
    // Se mece apenas, toma aire, y los brazos bajan solos hasta quedar sueltos.
    npc.rig.body.rotation.z += swing * 0.08;
    npc.rig.body.rotation.x -= breath(k) * 0.08;
    npc.rig.body.position.y += breath(k) * 0.045;
    const loose = grip * (1 - k);
    npc.rig.armL.rotation.set(-0.7 * loose, 0, -0.3 * grip);
    npc.rig.armR.rotation.set(-0.7 * loose, 0, 0.3 * grip);
  }

  /** Ya espabilados: se alejan corriendo y desaparecen en una nubecilla. */
  private animateLeaving(dt: number, t: number) {
    if (!this.leaving.length) return;
    this.leaving = this.leaving.filter((l) => {
      const { npc } = l;
      l.left -= dt;
      if (l.left <= 0) {
        for (let i = 0; i < 8; i++) this.puffs.spawn(npc.x, 0.35, npc.z, rand(-1, 1), rand(0.5, 1.5), rand(-1, 1), 0.7, 0xe8dcc6, 0.2, 0.5, 0.55);
        this.actorsGroup.remove(npc.rig.root);
        npc.rig.dispose();
        return false;
      }
      if (dt > 0) {
        npc.vx = Math.sin(l.way) * 3;
        npc.vz = Math.cos(l.way) * 3;
        this.moveNpc(npc, dt);
      }
      npc.facing = this.angleLerp(npc.facing, l.way, dt * 12);
      npc.rig.root.position.set(npc.x, this.floorAt(npc.x, npc.z), npc.z);
      npc.rig.root.rotation.y = npc.facing;
      animateRabbit(npc.rig, "walk", false, dt > 0 ? 3 : 0, t, dt);
      return true;
    });
  }

  /** El extintor nuevo ya funciona: esto es solo lo que se ve. */
  private startSwap(station: ExtinguisherStation, left: ExtinguisherType) {
    this.finishSwap();
    const model = (type: ExtinguisherType) => {
      let made = this.swapModels.get(type);
      if (!made) this.swapModels.set(type, made = buildExtinguisher(this.builder, new THREE.Group(), type));
      return made;
    };
    this.swapping = { t: 0, x: station.x, z: station.z, models: [model(left), model(station.extinguisher)], placed: false };
    this.rig.gear(false);
  }

  /** Deja a la vista el soporte tal como está de verdad. */
  private placeSwap() {
    if (!this.swapping || this.swapping.placed) return;
    this.swapping.placed = true;
    if (this.swaps) this.refreshRack();
  }

  private finishSwap() {
    if (!this.swapping) return;
    this.placeSwap();
    for (const model of this.swapping.models) model.removeFromParent();
    this.swapping = null;
    this.rig.gear(!this.quests.armed);
  }

  private animateSwap(dt: number) {
    const { swapping } = this;
    if (!swapping) return;
    swapping.t += dt;
    const k = swapping.t / SWAP_TIME;
    // Si ya está rociando, el gesto sobra.
    if (k >= 1 || this.spraying) { this.finishSwap(); return; }
    if (k >= 0.5) this.placeSwap();
    const { rig, player } = this;
    const grip = envelope(k);
    let turn = Math.atan2(swapping.x - player.x, swapping.z - player.z) - rig.root.rotation.y;
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    rig.body.rotation.y += clamp(turn, -0.9, 0.9) * grip * 0.7;
    rig.arm.rotation.set(-1.5 * grip, 0, -0.12 * grip);
    rig.armL.rotation.set(-1.25 * grip, 0, 0.2 * grip);
    const back = rig.back.getWorldPosition(this.tmpV);
    const at = swapFlight(k, { x: back.x, y: back.y - 0.2, z: back.z }, { x: swapping.x, y: 0, z: swapping.z });
    const [old, fresh] = swapping.models;
    const [shown, hidden] = at.fresh ? [fresh, old] : [old, fresh];
    hidden.removeFromParent();
    if (shown.parent !== this.actorsGroup) this.actorsGroup.add(shown);
    shown.position.set(at.x, at.y, at.z);
    shown.scale.setScalar(at.scale);
  }

  /** Al cambiar de nivel no queda ningún gesto a medias. */
  private dropGestures() {
    this.waking = null;
    this.hold = null;
    for (const { npc } of this.leaving) { this.actorsGroup.remove(npc.rig.root); npc.rig.dispose(); }
    this.leaving = [];
    if (!this.swapping) return;
    for (const model of this.swapping.models) model.removeFromParent();
    this.swapping = null;
    this.rig.gear(true);
  }

  /** Un murmullo sobre la cabeza; de uno en uno, para que no sea un gallinero. */
  private murmur(npc: GameNpc, text: string, force = false, time = 1.7 + text.length * 0.045) {
    if (!force && this.hush > 0 || this.inDialogue || this.camp?.active || this.flight) return;
    this.hush = 3.4;
    const old = this.murmurs.findIndex((m) => m.npc === npc);
    if (old >= 0) this.murmurs.splice(old, 1)[0].el.remove();
    const el = document.createElement("div");
    el.className = "npc-say";
    el.textContent = chilean(text);
    this.overlay.appendChild(el);
    this.murmurs.push({ npc, el, left: time });
  }

  private animateMurmurs(dt: number) {
    const quiet = this.inDialogue || !!this.camp?.active;
    this.murmurs = this.murmurs.filter((m) => {
      m.left -= dt;
      if (m.left <= 0 || quiet) { m.el.remove(); return false; }
      const { npc } = m;
      const p = this.project(npc.x, npc.rig.root.position.y + (1.32 * npc.rig.root.scale.y), npc.z);
      m.el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -100%)`;
      m.el.style.opacity = String(Math.min(1, m.left / 0.35));
      return true;
    });
  }

  /** Recados de los campistas: ver a una amistad o ir a su rincón, y volver. */
  private runErrand(npc: GameNpc, dt: number): boolean {
    const errand = npc.errand;
    if (!errand) {
      // Lejos de casa tras un paseo o una oleada: vuelve por el camino, no en línea recta.
      if (npc.roams && this.fires.length === 0 && Math.hypot(npc.homeX - npc.x, npc.homeZ - npc.z) > 3) {
        const path = this.nav?.path(npc, { x: npc.homeX, z: npc.homeZ });
        if (path) { npc.errand = { path, cursor: 0, look: { x: npc.homeX, z: npc.homeZ }, stage: "back", left: 0, friend: null }; return true; }
      }
      npc.errandWait = (npc.errandWait ?? 4 + npc.seed * 30) - dt;
      if (npc.errandWait <= 0) {
        npc.errandWait = 14 + Math.random() * 26;
        if (this.npcs.filter((n) => n.errand).length < 3) npc.errand = this.planErrand(npc);
      }
      return false;
    }
    if (this.fires.length > 0) { npc.errand = null; return false; }
    if (errand.stage === "stay") {
      npc.vx = npc.vz = 0;
      npc.facing = this.angleLerp(npc.facing, Math.atan2(errand.look.x - npc.x, errand.look.z - npc.z), dt * 6);
      errand.left -= dt;
      if (errand.left > 0) return true;
      const way = this.nav?.path(npc, { x: npc.homeX, z: npc.homeZ });
      if (!way) { npc.errand = null; return true; }
      Object.assign(errand, { stage: "back", path: way, cursor: 0 });
      return true;
    }
    const to = errand.path[errand.cursor];
    if (to) {
      // Si te acercas, se para: a lo mejor quieres algo.
      const px = this.player.x - npc.x;
      const pz = this.player.z - npc.z;
      const dx = to.x - npc.x;
      const dz = to.z - npc.z;
      const d = Math.hypot(dx, dz);
      const pace = 1.25 + npc.rig.look.tempo * 0.25;
      if (Math.hypot(px, pz) < 2) {
        npc.vx = npc.vz = 0;
        npc.facing = this.angleLerp(npc.facing, Math.atan2(px, pz), dt * 8);
        return true;
      }
      if (d <= pace * dt) { npc.x = to.x; npc.z = to.z; errand.cursor++; return true; }
      npc.vx = (dx / d) * pace;
      npc.vz = (dz / d) * pace;
      npc.x += npc.vx * dt;
      npc.z += npc.vz * dt;
      return true;
    }
    npc.vx = npc.vz = 0;
    if (errand.stage === "back") { npc.errand = null; return true; }
    errand.stage = "stay";
    const friend = this.npcs.find((n) => n.id === errand.friend);
    if (!friend || Math.hypot(friend.x - npc.x, friend.z - npc.z) > 3) return true;
    // Se encuentran: uno dice, el otro contesta.
    const a = plainName(npc.name);
    const b = plainName(friend.name);
    const known = FRIENDS.find(([x, y]) => x === a && y === b);
    const [ask, reply] = known ? [known[2], known[3]] : SMALL_TALK[Math.floor(Math.random() * SMALL_TALK.length)];
    errand.look = { x: friend.x, z: friend.z };
    friend.errand = { path: [], cursor: 0, look: { x: npc.x, z: npc.z }, stage: "stay", left: errand.left, friend: npc.id };
    npc.habit?.play("chat");
    friend.habit?.play("nod");
    this.meeting = { npc: friend, text: reply, left: 1.9 };
    if (Math.hypot(npc.x - this.player.x, npc.z - this.player.z) < 9) this.murmur(npc, ask, true);
    return true;
  }

  private meeting: { npc: GameNpc; text: string; left: number } | null = null;

  private planErrand(npc: GameNpc): Errand | null {
    const name = plainName(npc.name);
    const buddies = FRIENDS.filter(([a]) => a === name).map(([, b]) => b);
    const idle = this.npcs.filter((n) => n !== npc && (!n.role || n.roams && n !== this.buddy) && !n.errand && n !== this.dialogueNpc);
    const friend = Math.random() < 0.55
      ? idle.find((n) => buddies.includes(plainName(n.name))) ?? idle.filter((n) => Math.hypot(n.x - npc.x, n.z - npc.z) < 16)[0]
      : undefined;
    const kinds = HAUNTS[name] ?? [];
    const place = friend ? null : this.level.furniture
      .filter((f) => kinds.includes(f.kind) && Math.hypot(f.x - npc.x, f.z - npc.z) < 18 && Math.hypot(f.x - npc.x, f.z - npc.z) > 2)
      .sort(() => Math.random() - 0.5)[0];
    const goal = friend ?? place;
    if (!goal || !this.nav) return null;
    const reach = friend ? 1.05 : Math.max(place!.w, place!.d) / 2 + 0.65;
    const away = Math.atan2(npc.x - goal.x, npc.z - goal.z);
    const spot = this.nav.nearestFree(goal.x + Math.sin(away) * reach, goal.z + Math.cos(away) * reach);
    const path = spot && this.nav.path(npc, spot);
    if (!path) return null;
    return { path, cursor: 0, look: { x: goal.x, z: goal.z }, stage: "go", left: 6 + Math.random() * 6, friend: friend?.id ?? null };
  }

  private updateNpcs(dt: number) {
    this.service?.update(dt, this.kitchenCalm, (name) => this.dialogueNpc?.name === name && this.scenarioDialogue !== null || this.server?.npc.name === name);
    this.updateHabits(dt);
    this.crowd?.update(dt);
    if (this.meeting && (this.meeting.left -= dt) <= 0) {
      const { npc, text } = this.meeting;
      this.meeting = null;
      npc.habit?.play("laugh");
      if (this.npcs.includes(npc) && Math.hypot(npc.x - this.player.x, npc.z - this.player.z) < 9) this.murmur(npc, text, true);
    }
    this.safeTalk = null;
    let closest: GameNpc | null = null;
    let closestDist = Infinity;
    const speedPanic = 0.55;
    const speedWalk = 3.05;
    const colliders = this.getActiveColliders();

    for (const npc of this.npcs) {
      const talking = this.dialogueNpc === npc && this.scenarioDialogue !== null;
      if (npc.role) {
        // Conejo del centro seguro: pasea tranquilo, pero se queda quieto al hablar.
        if (npc.role === "zorro") {
          // Se mueve por su cuenta (foxAlly.ts).
        } else if ((npc.seat !== undefined || this.service?.owns(npc.name)) && npc !== this.buddy) {
          // Está de servicio, o a la mesa (kitchenService.ts).
        } else if (this.field.leads(npc)) {
          // Lleva la otra punta de la camilla (fieldwork.ts).
        } else if (npc === this.buddy && !talking && !this.camp?.active && !this.scenarioWaveActive) {
          this.walkBuddy(npc, dt);
        } else if (npc.roams && !talking && npc !== this.buddy && !this.scenarioWaveActive && this.runErrand(npc, dt)) {
          // Va o está en lo suyo: ya se ha movido.
        } else if (talking || npc.habit?.still || npc === this.guest || npc === this.buddy || this.attends(npc)) {
          npc.vx = 0;
          npc.vz = 0;
        } else {
          const t = this.simTime + npc.seed * 100;
          const tx = npc.homeX + Math.cos(t * 0.45 + npc.seed * 7) * npc.homeRadius;
          const tz = npc.homeZ + Math.sin(t * 0.36 + npc.seed * 5) * npc.homeRadius * 0.75;
          const dx = tx - npc.x;
          const dz = tz - npc.z;
          const dist = Math.hypot(dx, dz);
          const speed = dist > 0.15 ? Math.min(0.85, dist * 1.8) : 0;
          npc.vx = dampSimple(npc.vx, dist > 0.001 ? (dx / dist) * speed : 0, dt);
          npc.vz = dampSimple(npc.vz, dist > 0.001 ? (dz / dist) * speed : 0, dt);
          this.moveNpc(npc, dt);
        }
        let distance = Math.hypot(this.player.x - npc.x, this.player.z - npc.z);
        // El zorro no tapa a los demás, y en plena faena no se le habla.
        if (npc.role === "zorro") {
          if (this.scenarioWaveActive) continue;
          if (this.pal?.npc === npc) distance += 0.7;
        }
        if (npc === this.buddy) distance += 0.7;
        if (distance < closestDist) {
          closest = npc;
          closestDist = distance;
        }
        continue;
      }
      if (npc.state === "safe") {
        this.updateSafeNpc(npc, dt);
        if (this.climbY > 0) this.safeTalk = null;
        continue;
      }
      if (npc.state === "walk") {
        // Check if within stairs arrival range (1.45 units)
        const distToStairs = Math.hypot(npc.x - this.level.stairs.x, npc.z - this.level.stairs.z);
        if (distToStairs < 1.45) {
          this.reachStairs(npc);
          continue;
        }

        let waypoint = npc.path[npc.pathCursor];
        if (!waypoint) {
          if (distToStairs < 2.5) {
            this.reachStairs(npc);
          } else {
            const repathed = findPath(this.level, { x: npc.x, z: npc.z }, this.level.stairs, colliders);
            if (repathed && repathed.length >= 2) {
              npc.path = repathed;
              npc.pathCursor = 1;
              waypoint = npc.path[1];
            } else {
              this.reachStairs(npc);
            }
          }
          if (!waypoint) continue;
        }

        // Shortcut: check if next waypoint is visible and clear, advance if so
        if (npc.pathCursor < npc.path.length - 1) {
          const nextWp = npc.path[npc.pathCursor + 1];
          if (Math.hypot(npc.x - waypoint.x, npc.z - waypoint.z) < 1.2 &&
              this.isClearPath(npc.x, npc.z, nextWp.x, nextWp.z, 0.30)) {
            npc.pathCursor++;
            waypoint = nextWp;
          }
        }

        const dx = waypoint.x - npc.x;
        const dz = waypoint.z - npc.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.45) {
          npc.pathCursor++;
          waypoint = npc.path[npc.pathCursor];
          if (!waypoint) {
            this.reachStairs(npc);
            continue;
          }
        }

        const blend = 1 - Math.exp(-12 * dt);
        npc.vx += (dx / Math.max(0.001, d) * speedWalk - npc.vx) * blend;
        npc.vz += (dz / Math.max(0.001, d) * speedWalk - npc.vz) * blend;

        // Stuck detection and recovery
        const distMoved = Math.hypot(npc.x - npc.lastX, npc.z - npc.lastZ);
        npc.lastX = npc.x;
        npc.lastZ = npc.z;
        if (distMoved < 0.01) {
          npc.stuckTimer += dt;
          if (npc.stuckTimer > 0.5) {
            // Repath from current position
            const repathed = findPath(this.level, { x: npc.x, z: npc.z }, this.level.stairs, colliders);
            if (repathed && repathed.length >= 2) {
              npc.path = repathed;
              npc.pathCursor = 1;
              npc.stuckTimer = 0;
            } else if (distToStairs < 3.0) {
              this.reachStairs(npc);
              continue;
            }
          }
        } else {
          npc.stuckTimer = Math.max(0, npc.stuckTimer - dt * 2);
        }
      } else if (this.scenarioId) {
        // En el escenario: tranquilos sin oleada, nerviosos durante una oleada.
        // Sin oleada, los campistas pasean, se paran a ratos y saludan al
        // acercarte; los niños son aún más inquietos.
        const calmWild = !this.scenarioWaveActive && !npc.role;
        const distPlayer = Math.hypot(this.player.x - npc.x, this.player.z - npc.z);
        const busy = calmWild && !talking && this.runErrand(npc, dt);
        if (busy) {
          // Va o está en lo suyo: ya se ha movido. Se le puede hablar igual.
          npc.lastX = Infinity;
        } else if (talking || (calmWild && (distPlayer < 2.8 || npc.habit?.still))) {
          npc.vx = dampSimple(npc.vx, 0, dt);
          npc.vz = dampSimple(npc.vz, 0, dt);
        } else {
          const t = this.simTime + npc.seed * 100;
          const cycle = Math.sin(t * 0.3 + npc.seed * 37);
          const wander = this.scenarioWaveActive ? 1.05 : cycle > 0.2 ? 0.62 : 0.04;
          const steerX = Math.cos(t * 0.55 + npc.seed * 21) * wander;
          const steerZ = Math.sin(t * 0.47 + npc.seed * 13) * wander;
          npc.vx = dampSimple(npc.vx, steerX, dt);
          npc.vz = dampSimple(npc.vz, steerZ, dt);
        }
      } else {
        if (npc !== this.waking?.npc && this.crowd?.holds(npc)) continue; // un compañero ya le está hablando
        // panic in place, tiny scared shuffles with clear floor contact
        const t = this.simTime + npc.seed * 100;
        const steer = Math.sin(t * 0.7 + npc.seed) * 0.6;
        npc.vx = dampSimple(npc.vx, steer * speedPanic, dt);
        npc.vz = dampSimple(npc.vz, Math.cos(t * 0.5) * speedPanic * 0.55, dt);
      }
      if (npc === this.waking?.npc) Object.assign(npc, gripPull(npc, this.player));
      if (npc.lastX === Infinity) npc.lastX = npc.x;
      else this.moveNpc(npc, dt);
      const distance = Math.hypot(this.player.x - npc.x, this.player.z - npc.z);
      if (npc.state === "panic" && npc !== this.waking?.npc && distance < closestDist) {
        closest = npc;
        closestDist = distance;
      }
    }
    this.promptNpc = closestDist < RESCUE_RANGE && this.actionCooldown === 0 ? closest : null;
    const wildTalkable = !!this.scenarioId && !this.scenarioWaveActive;

    // Rabbit chatter based on proximity
    let nearestRabbit = Infinity;
    for (const npc of this.npcs) {
      if (npc.state === "panic" && npc !== this.dialogueNpc && !(wildTalkable && !npc.role)) {
        const d = Math.hypot(this.player.x - npc.x, this.player.z - npc.z);
        if (d < nearestRabbit) nearestRabbit = d;
      }
    }
    if (nearestRabbit < 5) {
      this.rabbitChatterTimer -= dt;
      if (this.rabbitChatterTimer <= 0) {
        // Volume: louder when closer (1.0 when very close, 0.5 when at 5+ units)
        const rabbitVol = Math.max(0.5, 1.0 - nearestRabbit / 5);
        audio.sfx("rabbit-chatter", rabbitVol);
        this.rabbitChatterTimer = 2 + Math.random() * 3;
      }
    } else {
      this.rabbitChatterTimer = 0;
    }
  }

  /** Todo lo que se puede hacer aquí y ahora, de lo más urgente a lo menos. */
  private promptChoices(): PromptOption[] {
    // Con la boca llena no se habla.
    if (this.meal && !this.meal.quick) return [];
    if (this.lounge) return this.lounge.held ? [] : this.restingChoices(() => this.leaveLounge());
    const { player, promptNpc } = this;
    const list: PromptOption[] = [];
    const s = this.level.stairs;
    const plain = (name: string) => name.replace(/^Conejo /, "");
    if (this.ghost) return this.homeChoices();
    list.push(...this.homeChoices());
    if (this.buu && !this.buu.leaving) {
      const ghost = this.buu.npc;
      if (Math.hypot(player.x - ghost.x, player.z - ghost.z) < 1.6) list.push({ id: "buu", kind: "talk", label: "¿Un fantasma?", name: "Fantasma", target: ghost, run: () => this.talkToBuu() });
    }
    if (this.safeTalk && !this.scenarioId) {
      const npc = this.safeTalk;
      list.push({ id: npc.id, kind: "talk", label: npc.name, name: plain(npc.name), target: npc, run: () => this.talkToRescued(npc) });
    }
    const door = this.scenarioId ? this.cabinDoor() : null;
    if (door && Math.abs(player.x - door.x) < 0.6 && Math.hypot(player.x - door.x, player.z - door.z) < 0.62) {
      const label = this.place === "camp" ? "Entrar" : "Salir";
      list.push({ id: "door", kind: "door", label, name: label, target: door, run: () => {
        if (this.scenarioWaveActive || this.scenarioTimedOut) this.callbacks.onToast("Ahora no: primero hay que terminar con los focos.", "fire");
        else this.travel(this.place === "camp" ? "cabin" : this.place === "tent" ? this.tentFrom : "camp", null, false, this.place === "tent" ? this.tentWing : null);
      } });
    }
    for (const way of this.scenarioId && !this.duel ? this.passages() : []) {
      if (Math.hypot(player.x - way.x, player.z - way.z) > 1.25) continue;
      list.push({ id: `way-${way.wing ?? way.to}`, kind: "door", label: way.label, name: way.label, target: way, run: () => {
        if (this.scenarioWaveActive || this.scenarioTimedOut || this.fires.length > 0) this.callbacks.onToast("Ahora no: primero hay que terminar con los focos.", "fire");
        else if (way.wing === "edificio") this.enterTower();
        else if (way.wing?.startsWith("home:")) this.openEstate(way.wing.slice(5));
        else this.travel(way.to, null, false, way.wing ?? null);
      } });
    }
    const scenarioDef = this.scenarioId && this.place === this.home && !this.level.wing ? getScenario(this.scenarioId) : undefined;
    const exit = this.exitLocal(player.x, player.z);
    if (scenarioDef && exit && exit.front < 0.95 && exit.front > 0 && Math.abs(exit.side) < 0.55 && !this.duel) {
      list.push({ id: "exit", kind: "exit", label: scenarioDef.exitLabel, name: "Salir", target: { x: scenarioDef.exitTent.x, z: scenarioDef.exitTent.z }, run: () => this.exitScenario() });
    }
    // Al lado de la salida, en la misma parada: el bus a otro mapa.
    if (scenarioDef && exit && exit.front < 1.3 && exit.front > 0 && exit.side >= 0.55 && exit.side < 1.9 && !this.duel && hasBus(this.scenarioId)) {
      const post = this.level.furniture.find((f) => f.ways && Math.hypot(f.x - this.player.x, f.z - this.player.z) < 1.35);
      if (post) list.push({ id: post.id, kind: "office", label: "Leer la señal", name: "Señal", target: post, run: () => {
        this.openScenarioDialogue(null, "Señal de caminos", readWays(post.ways!), [...post.ways!.map(({ to }) => ({ id: `go:${to}`, label: `Ir: ${wayName(to)}` })), { id: "close", label: "Seguir paseando" }]);
        this.scenarioDialogue!.role = "Rojo, Metro. Azul, bus";
        this.signLook = { x: post.x, z: post.z };
      } });
      list.push({ id: "bus", kind: "office", label: "Tomar el bus a otra zona", name: "Bus", target: { x: scenarioDef.exitTent.x + 1.1, z: scenarioDef.exitTent.z }, run: () => this.takeBus() });
    }
    const gate = scenarioDef && this.scenarioId && !this.duel ? gateFront(this.scenarioId) : null;
    if (gate) {
      const { x, z } = gate;
      if (Math.abs(player.x - x) < 1.3 && Math.abs(player.z - z) < 0.95) list.push({ id: "metro", kind: "office", label: "Bajar al Metro", name: "Metro", target: { x, z: z - 1.2 }, run: () => {
        if (this.scenarioWaveActive || this.scenarioTimedOut || this.fires.length > 0) this.callbacks.onToast("Ahora no: primero hay que terminar con los focos.", "fire");
        else this.playArcade("metro", STATIONS.findIndex((s) => s.id === this.scenarioId), true);
      } });
    }
    if (!this.scenarioId && this.cleared && (this.tutorial ? Math.hypot(player.x - s.x, player.z - s.z) < 0.95 : this.climbY > 1.7)) {
      list.push({ id: "stairs", kind: "stairs", label: null, name: "Subir", target: { x: s.x, z: s.z }, run: () => this.enterStairs() });
      return list;
    }
    if (!this.scenarioWaveActive && !this.scenarioTimedOut && this.fires.length === 0 || this.bathing?.mode === "kayak") for (const { id, label, name, x, z, run } of this.bathing?.options() ?? []) list.push({ id, kind: "quest", label, name, target: { x, z }, run: () => { run(); this.actionCooldown = 0.35; this.emitHud(); } });
    if (!this.scenarioWaveActive && !this.scenarioTimedOut && this.fires.length === 0) for (const { id, label, name, x, z, run } of this.trek?.options() ?? []) list.push({ id, kind: "quest", label, name, target: { x, z }, run: () => { run(); this.actionCooldown = 0.35; this.emitHud(); } });
    const hop = this.leapSpot();
    if (hop) list.push({ id: `hop-${hop.hop.id}`, kind: "quest", label: "Saltar el arroyo", name: "Saltar", target: hop.to, run: () => this.startLeap(hop.to) });
    const calmLand = !this.scenarioWaveActive && !this.scenarioTimedOut && !this.duel && this.fires.length === 0;
    for (const { id, label, x, z, run, owner } of [...(this.lab?.options(this.tutorialDone) ?? []), ...this.quests.options(), ...(calmLand && this.field.pace === 1 ? [...this.field.options(), ...this.larder.options(), ...this.secretOptions(), ...(this.care?.options() ?? []), ...(this.fauna?.options() ?? [])] : [])] as Array<{ id: string; label: string; x: number; z: number; run: () => void; owner?: FurnitureDef }>) list.push({ id, kind: "quest", label, name: label, owner, target: { x, z }, run: () => { run(); this.actionCooldown = 0.35; } });
    for (const { id, label, name, x, z, run } of this.scenarioWaveActive || this.place !== this.home ? [] : this.blaze ? this.blaze.options() : [...this.incidents?.options() ?? [], ...this.reserveOptions(), ...this.delivery?.options() ?? [], ...this.windStops()]) list.push({ id, kind: "quest", label, name, target: { x, z }, run });
    for (const { id, label, name, x, z, run, verb } of this.scenarioTimedOut ? [] : this.site?.options(calmLand) ?? []) list.push({ id, kind: "quest", label, name, verb, target: { x, z }, run: () => { run(); this.actionCooldown = 0.35; this.emitHud(); } });
    // Los ratos libres solo existen cuando no arde nada.
    const calm = !!this.camp && !this.scenarioWaveActive && !this.scenarioTimedOut && !this.duel && this.fires.length === 0;
    const spots = calm ? this.camp!.near(player.x, player.z).map(({ spot, label }): PromptOption => ({
      id: `camp-${spot.kind}-${spot.item.id}`, kind: "camp", label, name: label, owner: spotOwner(spot, this.camp!.spots), target: { x: spot.x, z: spot.z }, camp: spot, run: () => {
        this.resetInput();
        this.camp!.start(spot);
        // Encender la fogata no arranca nada: evita asar con el mismo toque.
        this.actionCooldown = 0.35;
      },
    })) : [];
    // La canoa sirve para viajar y para competir.
    for (const { camp: at } of [...spots]) if (at?.kind === "canoe" && !inMeadow(at.z)) spots.push({ id: `race-${at.item.id}`, kind: "camp", label: CANOE.race, name: CANOE.race, owner: at.item, target: { x: at.x, z: at.z }, camp: at, run: () => this.playArcade("canoe") });
    // Encendida, además de asar se puede apagar como manda el manual.
    for (const spot of spots) if (spot.camp && this.camp!.isLit(spot.camp)) { const at = spot.camp; spots.push({ id: `douse-${at.item.id}`, kind: "quest", label: "Apagar con agua", name: "Apagar", owner: at.item, target: { x: at.x, z: at.z }, run: () => { this.camp!.wet(at, 9); this.actionCooldown = 0.35; } }); break; }
    const people: PromptOption[] = [];
    let chatty = false;
    if (promptNpc) {
      const wildTalkable = !!this.scenarioId && !this.scenarioWaveActive && !promptNpc.role;
      const talk = !!promptNpc.role || wildTalkable;
      chatty = !talk || !(promptNpc === this.pal?.npc) && Math.hypot(player.x - promptNpc.x, player.z - promptNpc.z) < 1.15;
      people.push({ id: promptNpc.id, kind: talk ? "talk" : "rescue", label: promptNpc.name, name: talk ? plain(promptNpc.name) : "Calmar", target: promptNpc, npc: promptNpc, run: talk ? () => this.talkToScenarioRabbit(promptNpc) : undefined });
    }
    list.push(...(chatty ? [...people, ...spots] : [...spots, ...people]));
    const station = this.nearbyStation()?.extinguisher;
    if (station && station !== this.extinguisherType) list.push({ id: "extinguisher", kind: null, label: null, name: `Extintor ${station}`, target: { x: player.x, z: player.z }, run: () => this.cycleExtinguisher() });
    let cheese: CheeseEntity | null = null;
    let bestCheese = CHEESE_RANGE;
    for (const c of this.cheeses) {
      const dist = Math.hypot(player.x - c.x, player.z - c.z);
      if (!c.eaten && dist < bestCheese && clearLine(this.level.walls, player.x, player.z, c.x, c.z)) { bestCheese = dist; cheese = c; }
    }
    if (cheese) list.push({ id: "cheese", kind: "cheese", label: null, name: "Comer", target: { x: cheese.x, z: cheese.z }, cheese });
    let debris: DebrisEntity | null = null;
    let bestDebris: number = INTERACT_RANGE;
    for (const d of this.debris) {
      const dist = Math.hypot(player.x - d.x, player.z - d.z);
      if (!d.cleared && dist < bestDebris) { bestDebris = dist; debris = d; }
    }
    if (debris) list.push({ id: `debris-${debris.x}-${debris.z}`, kind: "debris", label: null, name: "Limpiar", target: { x: debris.x, z: debris.z }, debris });
    if (this.visit && this.climbY === 0) for (const riser of this.visit.risers) {
      if (Math.hypot(player.x - riser.x, player.z - riser.z) < 1.25) list.push({ id: `riser-${riser.kind}`, kind: "quest", label: `Revisar la ${RISER_NAMES[riser.kind].toLowerCase()}`, name: RISER_NAMES[riser.kind], target: { x: riser.x, z: riser.z }, run: () => {
        if (this.visit!.has(this.floor, riser.kind)) this.callbacks.onToast(`${RISER_NAMES[riser.kind]}: revisada y firmada.`, "info");
        else this.checkRiser(riser.kind);
      } });
    }
    if (this.scenarioId === "centro" && !this.drill && !this.scenarioWaveActive && !this.scenarioTimedOut && this.fires.length === 0) {
      const board = this.level.furniture.find((f) => f.kind === "drillboard");
      if (board && Math.hypot(player.x - board.x, player.z - board.z) < 1.4) list.push({ id: "drills", kind: "quest", label: "Elegir un desafío", name: "Entrenar", owner: board, target: { x: board.x, z: board.z }, run: () => this.askDrill() });
    }
    if (this.level.windows?.length && !this.scenarioId && !this.tutorial && this.fires.length === 0 && this.climbY === 0) for (const win of this.level.windows) {
      if (Math.hypot(player.x - win.x, player.z - win.z) < 1.25) list.push({ id: `window-${win.side}`, kind: "office", label: "Ver la ciudad", name: "Ventana", target: { x: win.x, z: win.z }, run: () => this.playArcade("vista", this.floor * 4 + win.side, true) });
    }
    if (this.level.flora && !this.scenarioWaveActive && this.fires.length === 0 && this.climbY === 0) for (const sign of this.level.flora) {
      if (Math.hypot(player.x - sign.x, player.z - sign.z) < 1.15) list.push({ id: `flora-${sign.id}`, kind: "office", label: this.floraBook.seen.has(sign.id) ? `Releer: ${floraKind(sign.id).name}` : "Leer el letrero", name: floraKind(sign.id).name, target: { x: sign.x, z: sign.z }, run: () => this.readFlora(sign.id, sign) });
    }
    // Muebles con juego dentro, en el mapa que sea.
    if ((this.cleared || this.scenarioId) && !this.scenarioWaveActive && this.fires.length === 0 && this.climbY === 0) {
      for (const item of usableFurniture(this.level)) {
        const play = playOf(item);
        if (!play) continue;
        const turned = Math.abs(Math.sin(item.rot)) > 0.7;
        const far = Math.hypot(Math.max(0, Math.abs(player.x - item.x) - (turned ? item.d : item.w) / 2), Math.max(0, Math.abs(player.z - item.z) - (turned ? item.w : item.d) / 2));
        if (far < PLAY_REACH) list.push({ id: `play-${play.game}-${item.id}`, kind: "office", label: play.label, name: play.name, owner: item, target: { x: item.x, z: item.z }, run: () => (item.kind === "bigscreen" && item.play === "jumper" ? this.showBill() : play.game === "coffee" || play.game === "matcha" ? this.brewMenu() : this.playArcade(play.game)) });
        if (far < PLAY_REACH && play.game === "swim") list.push({ id: `play-olympic-${item.id}`, kind: "office", label: "Cien metros olímpicos", name: "Olímpica", owner: item, target: { x: item.x, z: item.z }, run: () => this.playArcade("olympic") });
      }
    }
    if (this.office && (this.cleared || this.place !== "camp") && this.fires.length === 0 && this.climbY === 0) {
      for (const { spot, label } of this.office.near(player.x, player.z)) {
        if (spot.kind === "terrarium" && this.scenarioId) list.push({ id: "terrarium-games", kind: "office", label: "Jugar en el terrario", name: "Jugar", owner: spot.item, target: { x: spot.x, z: spot.z }, run: () => { this.resetInput(); this.actionCooldown = 0.4; this.callbacks.onTerrarium?.(); } });
        if (playOf(spot.item)) continue;
        list.push({ id: `office-${spot.item.id}`, kind: "office", label, name: label, owner: spot.item, target: { x: spot.x, z: spot.z }, office: spot, run: () => {
          if (spot.item.kind === "aicore") { this.talkToNimbo(); return; }
          this.office!.start(spot);
          this.actionCooldown = 0.4;
          this.stillTime = 0;
        } });
        // Ratos largos: el computador trae juegos y en la cocina se hace café de verdad.
        const game: ArcadeId | null = spot.kind === "mail" ? "retro" : spot.item.kind === "counter" || spot.item.kind === "stove" || spot.kind === "coffee" ? "coffee" : null;
        if (game) list.push({ id: `play-${game}-${spot.item.id}`, kind: "office", label: game === "retro" ? "Jugar en el computador" : "Preparar algo rico", name: game === "retro" ? "Jugar" : "Café perfecto", owner: spot.item, target: { x: spot.x, z: spot.z }, run: () => (game === "coffee" ? this.brewMenu() : this.playArcade(game)) });
      }
    }
    return list;
  }

  /** Botón de cambio: pasa a la siguiente cosa que se puede hacer aquí. */
  swapPrompt() {
    const { promptOptions } = this;
    if (promptOptions.length < 2 || this.paused || this.inDialogue) return;
    const at = Math.max(0, promptOptions.findIndex((o) => o.id === this.promptChoice));
    this.promptChoice = promptOptions[(at + 1) % promptOptions.length].id;
    audio.sfx("click", 0.6);
    this.showPrompt();
    this.emitHud();
  }

  /** Pasa a la interfaz la opción elegida (o la primera). */
  private showPrompt(): PromptOption | null {
    const option = this.promptOptions.find((o) => o.id === this.promptChoice) ?? null;
    if (!option) this.promptChoice = null;
    const current = option ?? this.promptOptions[0] ?? null;
    this.promptKind = current?.kind ?? null;
    this.promptLabel = current?.label ?? null;
    this.promptTarget = current ? { x: current.target.x, z: current.target.z } : null;
    this.promptDebris = current?.debris ?? null;
    this.promptCheese = current?.cheese ?? null;
    this.promptSpot = current?.camp ?? null;
    this.promptOffice = current?.office ?? null;
    return current;
  }

  /** Objeto con varias acciones: el diálogo pregunta cuál. */
  private asking: readonly PromptOption[] | null = null;
  private askWhat({ name, actions }: PromptOption) {
    this.openScenarioDialogue(null, name, ASK.question, actionAnswers(actions!));
    this.scenarioDialogue!.role = ASK.role;
    this.asking = actions!;
    this.emitHud();
  }

  private get promptAlt(): string | null {
    const { promptOptions } = this;
    if (promptOptions.length < 2) return null;
    const at = Math.max(0, promptOptions.findIndex((o) => o.id === this.promptChoice));
    return promptOptions[(at + 1) % promptOptions.length].name;
  }

  private updateInteractables(dt: number) {
    if (this.winding) { this.interactQueued = false; this.updateWinding(dt); return; }
    if (this.phase === "floorclear" || this.playerFallPhase !== "none") {
      this.promptOptions = [];
      this.showPrompt();
      this.eatingCheese = null;
      this.interactQueued = false;
      return;
    }
    this.promptOptions = gatherThings(this.shut ? this.promptChoices().filter((o) => o.kind === "talk" || o.kind === "exit" || /^(care-|bus|flora-|fauna)/.test(o.id)) : this.promptChoices());
    const current = this.showPrompt();
    this.updateHold(dt, current);
    const { cheese, debris, kind } = current ?? { cheese: undefined, debris: undefined, kind: null };
    if (current && this.interactQueued && this.actionCooldown === 0) {
      if (kind === "talk" && this.scenarioId) this.lessonDone("talk");
      if (kind !== "door" && kind !== "exit" && (this.place !== this.home || this.level.wing)) this.lessonDone("use");
    }
    if (current?.actions && this.interactQueued && this.actionCooldown === 0) {
      this.interactQueued = false;
      this.askWhat(current);
      return;
    }
    if (current?.run && current.id !== "extinguisher" && this.interactQueued && (this.actionCooldown === 0 || kind === "stairs")) {
      this.interactQueued = false;
      this.promptChoice = null;
      this.nudge?.did(kind === "talk" ? "talk" : current.id);
      if (kind === "camp" || kind === "office") {
        this.promptOptions = [];
        this.showPrompt();
      }
      // Subir escaleras, hablar y los muebles tienen su propia escena; lo demás, su gesto y luego el efecto.
      if (kind === "stairs" || kind === "talk" || kind === "camp" || current.office || current.id === "rise" || current.id.startsWith("home-ghost")) {
        if (kind === "talk") this.makeGesture("wave");
        // Puede haberse montado otro nivel: no seguir con datos viejos.
        current.run();
        this.emitHud();
      } else { this.actionCooldown = 0.5; this.actThen(current.label ?? current.name, current.target, current.run, current.verb); }
      return;
    }

    this.eatingCheese = null;
    // Queso: se come con un solo toque (no hay que mantener pulsado).
    if (kind === "cheese" && cheese && this.interactQueued) {
      this.eatCheese(cheese);
    }
    if (kind === "debris" && debris && (this.interactHeld || this.pad.a)) {
      debris.progress = Math.min(1, debris.progress + dt / DEBRIS_CLEAR_TIME);
      debris.thud -= dt;
      if (debris.thud <= 0) {
        debris.thud = 0.28;
        audio.sfx("thud");
        for (let i = 0; i < 3; i++) {
          this.puffs.spawn(debris.x + rand(-0.4, 0.4), rand(0.1, 0.4), debris.z + rand(-0.4, 0.4), rand(-0.4, 0.4), rand(0.5, 1.1), rand(-0.4, 0.4), 0.6, 0xcbb89e, 0.25, 0.7, 0.6);
        }
      }
      if (debris.progress >= 1) this.clearDebris(debris);
    }
    this.interactQueued = false;
  }

  private enterStairs() {
    // Un escenario de Supervivencia nunca sube pisos del Edificio.
    if (this.scenarioId) return;
    if (this.visit) { this.askFloor(); return; }
    const s = this.level.stairs;
    if (this.tutorial) {
      this.resetInput();
      this.spraying = false;
      audio.sfx("clear");
      this.burstConfetti(s.x, 1.2, s.z, 60);
      this.callbacks.onTutorialDone();
      return;
    }
    const bonus = Math.max(40, 260 - Math.floor(this.elapsed) * 3) + this.floor * 130;
    this.score += bonus;
    this.shake = 0.35;
    this.burstConfetti(s.x, 1.4, s.z, 50);
    this.phase = "floorclear";
    this.resetInput();
    this.spraying = false;
    audio.sfx("clear");
    this.floorClearInfo = {
      floor: this.floor,
      nextFloor: this.floor + 1,
      score: this.score,
      bonus,
      time: this.elapsed,
      extinguished: this.extinguished,
    };
    this.checkpoint();
    this.callbacks.onFloorClear(this.floorClearInfo);
    this.emitHud();
  }

  private moveNpc(npc: GameNpc, dt: number) {
    const r = 0.28;
    const nx = npc.x + npc.vx * dt;
    if (!this.blocked(nx, npc.z, r)) {
      npc.x = nx;
    } else {
      npc.vx = 0;
    }
    const nz = npc.z + npc.vz * dt;
    if (!this.blocked(npc.x, nz, r)) {
      npc.z = nz;
    } else {
      npc.vz = 0;
    }
  }

  private emitHud() {
    audio.setIntensity(Math.max(this.panic / 100, (this.fires.length - 3) / 5));
    const wrongTarget = this.targetFire && this.targetInRange && !canExtinguish(this.targetFire.fireType, this.extinguisherType) ? this.targetFire : null;
    const scenarioDef = this.scenarioId ? getScenario(this.scenarioId) : undefined;
    const hint = this.nearHeat
      ? "¡FUEGO DEMASIADO CERCA!"
      : this.scenarioId
        ? this.promptKind === "exit"
          ? "PULSA ACCIÓN PARA SALIR"
          : this.promptKind === "talk"
          ? "PULSA ACCIÓN PARA HABLAR"
          : !this.scenarioWaveActive && this.fires.length === 0
            ? this.scenarioWave === 0
              ? "HABLA CON EL CONEJO INSTRUCTOR PARA EMPEZAR LA OLEADA"
              : "DESCANSA EN EL CENTRO Y HABLA CON EL INSTRUCTOR"
            : this.site ? "MIRA LA LETRA DEL FUEGO Y ELIGE EL EXTINTOR" : `APAGA EL FUEGO CLASE ${scenarioDef?.fireType ?? "A"}`
        : this.tutorial
        ? this.playerFallPhase !== "none"
          ? "¡TE CAES POR EL AGUJERO!"
          : this.tutorialDone
            ? this.lab?.message ? "LABORATORIO SECRETO" : "SAL POR LA PUERTA DE MOMO →"
            : this.tutorialPhase === "talk"
              ? "ESCUCHA AL PROFESOR MARA: PULSA ACCIÓN PARA SEGUIR"
              : this.tutorialPhase === "guide"
                ? "SIGUE AL PROFESOR AL SIGUIENTE CUARTO →"
                : this.scientistRescue !== "none"
                  ? "EL PROFESOR MARA APAGA EL FUEGO"
                  : `APAGA EL FUEGO CLASE ${TUTORIAL_STAGES[Math.min(this.tutorialRoom, TUTORIAL_STAGES.length - 1)].fireType}`
        : this.cleared
          ? "ESCALERA ABIERTA →"
          : this.promptKind === "cheese"
            ? `PULSA ACCIÓN PARA COMER: ${heroInfo(this.heroId).treat.one}`
            : wrongTarget
              ? `FUEGO ${wrongTarget.fireType}: USA EL ${idealExtinguisherForFireType(wrongTarget.fireType)} (B)`
              : this.spraying
                ? "ROCIANDO"
                : "APAGA LOS FOCOS";
    let tutorial: TutorialHud | null = null;
    if (this.tutorial) {
      const total = TUTORIAL_STAGES.length;
      if (this.tutorialDone) {
        tutorial = {
          room: total,
          total,
          fireType: "K",
          speaker: this.who === "scientist" ? "Momo" : "Profesor Mara",
          message: this.lab?.message ?? TUTORIAL_COMPLETE_MESSAGE,
          revealed: this.lab?.message?.length ?? (this.tutorialRevealActive
            ? Math.min(this.tutorialReveal, TUTORIAL_COMPLETE_MESSAGE.length)
            : TUTORIAL_COMPLETE_MESSAGE.length),
          page: 1,
          pages: 1,
          canAdvance: false,
          phase: "done",
          done: true,
        };
      } else {
        const stage = TUTORIAL_STAGES[Math.min(this.tutorialRoom, total - 1)];
        if (this.tutorialPhase === "guide") {
          const text = this.tutorialGuideMessage;
          tutorial = {
            room: this.tutorialRoom + 1,
            total,
            fireType: stage.fireType,
            speaker: this.who === "scientist" ? "Momo" : "Profesor Mara",
            message: text,
            revealed: this.tutorialRevealActive ? Math.min(this.tutorialReveal, text.length) : text.length,
            page: 1,
            pages: 1,
            canAdvance: false,
            phase: "guide",
            done: false,
          };
        } else {
          const text = this.tutorialOverrideMessage || this.tutorialPages[this.tutorialPage] || stage.pages[0];
          tutorial = {
            room: this.tutorialRoom + 1,
            total,
            fireType: stage.fireType,
            speaker: this.who === "scientist" ? "Momo" : "Profesor Mara",
            message: text,
            revealed: this.tutorialRevealActive ? Math.min(this.tutorialReveal, text.length) : text.length,
            page: this.tutorialPage + 1,
            pages: this.tutorialPages.length,
            canAdvance: this.tutorialPhase === "talk",
            phase: this.tutorialPhase,
            done: false,
          };
        }
      }
    }
    this.callbacks.onHud({
      floor: this.floor,
      score: this.score,
      activeFires: this.fires.length,
      initialFires: this.initialFires,
      npcTotal: this.npcs.filter((n) => !n.carefree).length,
      npcRescued: this.rescuedCount,
      panic: this.panic,
      spreadRemaining: Math.max(0, this.spreadRemaining),
      spreadTotal: this.spreadTotal,
      playerX: this.player.x,
      playerZ: this.player.z,
      fires: this.fires.map((f) => ({ x: f.spawn.x, z: f.spawn.z, hp: clamp(f.hp / f.maxHp, 0, 1), fireType: f.fireType })),
      npcs: this.npcs.map((n) => ({ x: n.x, z: n.z, state: n.state })),
      folk: this.folk(),
      lolaLeft: this.lolaMap.left,
      picnics: this.picnics(),
      waypoint: this.waypoint,
      lesson: this.lessonHud(),
      goal: this.site ? this.blaze ? this.blaze.beacon : this.site.beacon() ?? (this.scenarioWaveActive ? null : (this.incidents?.tracker ? this.incidents.beacon : null) ?? this.care?.beacon() ?? null) : this.scenarioId ? (this.incidents?.tracker ? this.incidents.beacon : null) ?? this.field.beacon ?? this.quests.beacon ?? null : null,
      goalName: this.goalName(),
      playerFacing: this.player.facing,
      viewFacing: this.chasing ? Math.atan2(this.cameraDir.x, this.cameraDir.z) : Math.PI * 1.25,
      people: this.keyFolk(),
      cleared: this.cleared,
      nearHeat: this.nearHeat,
      spraying: this.spraying,
      targetLocked: this.targetInRange,
      promptKind: this.promptKind,
      promptCamp: this.promptSpot?.kind ?? null,
      promptLabel: this.promptLabel,
      promptAlt: this.promptAlt,
      flight: this.flight?.kind ?? null,
      ending: this.flight instanceof Ending ? this.flight.hud : null,
      promptAt: this.promptTarget,
      streak: this.streak,
      hint,
      stairs: this.level.stairs,
      elapsed: this.elapsed,
      extinguisher: this.extinguisherType,
      shovel: this.quests.armed,
      nearExtinguisher: this.isNearExtinguisher(),
      targetType: this.targetFire && this.targetInRange ? this.targetFire.fireType : null,
      tutorial,
      activity: (this.arcade && this.arcadeHud(this.arcade)) ?? this.camp?.hud() ?? (this.office?.caption
        ? { kind: "sit", active: false, view: "world", hint: null, action: null, leave: null, result: null, caption: this.office.caption, arrows: null, aim: null }
        : this.guide?.caption
          ? { kind: "sit", active: false, view: "world", hint: null, action: null, leave: null, result: null, caption: { ...this.guide.caption }, arrows: null, aim: null }
          : null),
      bag: this.scenarioId ? [...this.larder.bag] : [],
      fruit: this.scenarioId ? this.larder.picked : 0,
      tokens: this.scenarioId ? TOKEN_IDS.map((id) => ({ id, count: this.purse.of(id) })).filter((t) => t.count > 0) : [],
      visit: this.visit?.text(this.floor) ?? null,
      coins: !this.visit && !this.tutorial ? this.coins.left : null,
      xUsed: this.xUsed,
      treat: heroInfo(this.heroId).kind,
      dialogue: this.scenarioDialogue ?? (tutorial?.phase === "talk" ? {
        speaker: tutorial.speaker, role: this.who === "scientist" ? "Profe suplente (disfrazado)" : `Clase de fuego ${tutorial.fireType}`, tone: "#6d8fa3", text: tutorial.message, revealed: tutorial.revealed,
        page: tutorial.page, pages: tutorial.pages, options: null, cursor: 0,
      } : null),
      scenario: this.scenarioId && scenarioDef
        ? {
            id: this.scenarioId,
            name: scenarioDef.name,
            sky: this.skyHud(),
            time: this.scenarioTime,
            intensity: this.scenarioIntensity,
            calmed: this.scenarioCalmed,
            maxRabbits: scenarioDef.maxRabbits,
            extinguisher: this.extinguisherType,
            fireType: scenarioDef.fireType,
            maxFires: scenarioDef.maxFires,
            wave: this.scenarioWave,
            waveActive: this.scenarioWaveActive,
            remaining: this.scenarioRemaining,
            activeFires: this.fires.length,
            points: this.scenarioPoints,
            upgradeLevel: this.scenarioUpgrade,
            upgradeMax: scenarioDef.fireControlMaxLevel,
            upgradeCost: this.scenarioUpgradeCost(scenarioDef),
            duel: this.duel ? {
              rival: this.fox?.npc.name ?? "Nickolai", level: this.duel.level.name, fires: this.duel.level.fires, rabbits: this.duel.level.rabbits,
              me: { ...this.duel.me }, them: { ...this.duel.them }, countdown: this.duel.countdown,
            } : null,
            indoors: this.indoors,
            tent: this.place === "tent" ? this.level.layoutName : null,
            site: !!this.site,
            alert: this.site?.alert() ?? null,
            quest: this.drill ? `${this.drill.def.name}: ${this.fires.length + this.drill.waiting} focos · ${Math.ceil(this.drill.left)} s` : this.site ? this.care?.tracker() ?? this.site.tracker() : (this.place === "camp" ? this.quests.tracker : null) ?? this.field.tracker ?? this.larder.tracker,
            wild: this.onMeadow ? "trail" : this.place === "ancient" ? "ancient" : null,
            companion: this.pal?.npc.name ?? null,
            companionKind: this.pal?.kind ?? null,
            timedOut: this.scenarioTimedOut,
          }
        : null,
    });
  }

  dispose() {
    this.gyro?.dispose();
    this.lean?.dispose();
    this.pinchAbort.abort();
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    document.removeEventListener("visibilitychange", this.onVisibility);
    window.removeEventListener("pagehide", this.onPageHide);
    this.disableTilt();
    this.setGyro(false);
    this.resizeObserver?.disconnect();
    this.clearLevel();
    this.fx.dispose();
    this.water.dispose();
    this.puffs.dispose();
    this.coinFx.dispose();
    this.embers.dispose();
    this.confetti.dispose();
    this.rig.dispose();
    this.andes?.dispose();
    if (this.horizon) {
      this.horizon.geometry.dispose();
      (this.horizon.material as THREE.Material).dispose();
    }
    for (const part of Object.values(this.lanternParts ?? {})) part.dispose();
    this.builder.dispose();
    this.fineBuilder?.dispose();
    this.finish.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.overlay.remove();
    this.veil.dispose();
  }
}
