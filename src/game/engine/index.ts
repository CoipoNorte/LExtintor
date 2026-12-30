import { zoneEase } from "../rules/zoneLevel";
import * as THREE from "three";
import type { Ambience } from "../look/prefs";
import type { Arcade } from "../arcade";
import type { CampSpot } from "../rules/campSpots";
import type { DuelLevel } from "../dialogue/campLines";
import type { ExtinguisherStation, FurnitureDef, LevelDef, SpawnPoint } from "../world/levelTypes";
import type { ExtinguisherType } from "../rules/extinguishers";
import type { FaunaKind } from "../actors/chileFauna";
import type { FloraId } from "../world/nativeFlora";
import type { HeroId, HeroRig } from "../actors/hero";
import type { Invite } from "../rules/nudge";
import type { Mark } from "../sites/ending";
import type { MenuScene } from "../render/menuScene";
import type { OfficeSpot } from "../tower/officeLife";
import type { PadState } from "../input/pad";
import type { PlayId } from "../input/gameControls";
import type { RabbitRig } from "../actors/npc";
import type { Rect } from "../world/geometry";
import type { ScenarioId } from "../world/scenarios";
import type { SnackId } from "../actors/snack";
import type { Weather, WeatherId } from "../world/climate";
import { ANCIENT_RING, TRAIL_RING } from "../world/wildPlaces";
import { AncientSky } from "../render/ancientSky";
import { Balls } from "../actors/balls";
import { Bloom } from "../world/bloom";
import { Builder } from "../render/builder";
import { CampLife } from "../rules/campActivities";
import { Ceiling } from "../world/ceiling";
import { Climate } from "../world/climate";
import { Coach } from "../rules/coach";
import { CoinBag } from "../rules/casino";
import { CoinFx } from "../render/coinFx";
import { Culprit } from "../sites/causes";
import { DANGER_RADIUS } from "../rules/balance";
import { DayClock, SkyGradient } from "../world/dayLight";
import { ERA_INTRO } from "../tower/tower";
import { EXTINGUISHER_NAMES } from "../rules/extinguishers";
import { Ending } from "../sites/ending";
import { FaunaBook, FaunaLife, faunaPlaces } from "../actors/faunaLife";
import { FieldWork } from "../rules/fieldwork";
import { Finish } from "../look/finish";
import { BusRide } from "./busRide";
import { DumpLife } from "./dumpLife";
import { FireAid } from "./fireAid";
import { Gadgets } from "./gadgets";
import { Trial } from "./trial";
import { Upgrades } from "./upgrades";
import { RiverTrash } from "./riverTrash";
import { Roadside } from "./roadside";
import { Flight } from "../render/flight";
import { FloraBook, floraKind } from "../world/nativeFlora";
import { ForestParty } from "../render/forestParty";
import { FramePacer, MAX_STEP } from "../render/framePacer";
import { FxLayer } from "../render/fx";
import { GAME_CONTROLS, modeOf, needsMotion } from "../input/gameControls";
import { GARDEN, RELIC_DONE, TIER_DONE } from "../dialogue/trailLines";
import { GAZED } from "../arcade";
import { Gaze } from "../render/juice";
import { Giants } from "../furniture/wildFurniture";
import { Gyro, Lean } from "../input/gyro";
import { HOME_MAIN, home } from "../rules/home";
import { HOUSE_WINDOWS } from "../furniture/homeHouse";
import { Habit, plainName } from "../actors/habits";
import { Holograms } from "../render/holograms";
import { INCIDENTS, Incidents, ROOM_INCIDENTS } from "../sites/incidents";
import { Inertia } from "../look/body";
import { KidRange } from "../actors/campKids";
import { inMeadow } from "../world/campLands";
import { Ladder } from "../arcade/ladder";
import { Larder } from "../rules/larder";
import { LolaMap } from "../world/worldMap";
import { NatureGuide } from "../dialogue/natureGuide";
import { NavGrid } from "../world/navgrid";
import { Nudge } from "../rules/nudge";
import { OLMO_ANYA, PERSONAL } from "../dialogue/personal";
import { OLMO_LOVE, RANGER_LINES, SABINA_GOSSIP } from "../dialogue/campLines";
import { OfficeLife } from "../tower/officeLife";
import { ParticlePool } from "../render/particles";
import { ProofBook } from "../rules/proofs";
import { Protection } from "../sites/protection";
import { Purse } from "../rules/tokens";
import { QUICK_THANKS, SHAKE_TIME, SWAP_TIME, breath, envelope, swapFlight, wobble } from "../actors/gestures";
import { STAIRS_LAYOUT, northEdge, xStationForLevel } from "../world/levelShape";
import { ScenePlayer } from "../furniture/scenes";
import { SecretLab } from "../world/secretLab";
import { SeeThrough } from "../render/seeThrough";
import { Sighting } from "../rules/sighting";
import { SiteLife } from "../sites/siteLife";
import { SkyFx } from "../render/skyFx";
import { SolidGrid } from "../world/solidGrid";
import { SurfaceMap } from "../world/surfaces";
import { TUTORIAL_STAGES } from "../world/tutorial";
import { TowerCrowd } from "../tower/towerCrowd";
import { TowerMood } from "../render/towerMood";
import { TrailQuests, tierJustDone } from "../rules/trailQuests";
import { Veil } from "../render/veil";
import { ViewCam } from "../render/viewCam";
import { Wildlife } from "../actors/wildlife";
import { ZONE_INTROS } from "../dialogue/zoneIntro";
import { animateRabbit } from "../actors/npc";
import { audio } from "../audio/audio";
import { bindings, keyNames } from "../input/controls";
import { buildAndes } from "../world/andes";
import { buildExtinguisher } from "../furniture/extinguisherModel";
import { buzz, emptyPad } from "../input/pad";
import { clearLine } from "../world/geometry";
import { copyGeometry, mergeSolid } from "../render/mergeSolid";
import { createHero, heroInfo } from "../actors/hero";
import { defaultAmbience, lighter } from "../look/prefs";
import { generateScenarioLevel } from "../world/scenarioLevel";
import { getScenario } from "../world/scenarios";
import { keepBest, loadTrail, storeTrail } from "../save/trailSave";
import { lifeVest } from "../actors/critterShapes";
import { liftAt, seat, standAt, withRelief } from "../look/relief";
import { loadField } from "../save/fieldSave";
import { zoneSeen } from "../save/storage";
import { measure } from "../render/thrift";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { pickMenuScene } from "../render/menuScene";
import { plantFeet } from "../actors/footing";
import { playOf } from "../furniture/playables";
import { showContour } from "../actors/rat";
import { siteOf } from "../sites";
import { stainOf } from "../sites/spill";
import { arcadeCoins, AGENT_TIPS, EXTINGUISHER_SFX_MAP, FIRE_HEARING, GRAVITY, MAX_CHEESES, MAX_FIRES, clamp, rand, spreadDelayForFireCount } from "./constants";
import type { ActiveFire, CheeseEntity, Collider, DebrisEntity, EngineCallbacks, EnginePhase, FloorClearInfo, GameNpc, Helper, HelperKind, Place, PromptKind, PromptOption, Puddle, Ripple, ScenarioHelper, Scorch, Waypoint } from "./types";
import { flatView } from "./flatView";
import { Training } from "./training";
import { TouchWalk } from "./touchWalk";
import { Course } from "./course";
import { Signpost } from "./signpost";
import { Picnics } from "./picnics";
import { Satchel } from "./satchel";
import { Missions } from "./missions";
import { GameHall } from "./gameHall";
import { ZoneCare } from "./zoneCare";
import { Shows } from "./shows";
import { ReserveBlaze } from "./reserveBlaze";
import { Companions } from "./companions";
import { SeatsAndMeals } from "./seatsAndMeals";
import { Roads } from "./roads";
import { Dialogues } from "./dialogues";
import { Conversations } from "./conversations";
import { Shops } from "./shops";
import { HomeKeeper } from "./homeKeeper";
import { Waves } from "./waves";
import { Firefight } from "./firefight";
import { DebugTools } from "./debugTools"; import { PayPhone } from "./payphone";
import { WorldBuilder } from "./worldBuilder";
import { RoomBuilder } from "./roomBuilder";
import { Terrain } from "./terrain";
import { ScreenMarks, type Guide } from "./screenMarks";
import { CameraWork } from "./cameraWork";
import { PhotoMode } from "./photoMode";
import { Townsfolk } from "./townsfolk";
import { TowerLife } from "./towerLife";
import { Interactions } from "./interactions";
import { HeroMotion } from "./heroMotion";
import { InputControls } from "./inputControls";
import { Trips } from "./trips";
import { Tunes } from "./tunes";
import { WildAir } from "./wildAir";
import { Triumph } from "./triumph";
import { OneTouch } from "./oneTouch";
import { Duels } from "./duels";
import { SkyAndLight } from "./skyAndLight";
import { RunSaves } from "./runSaves";
import { HudReport } from "./hudReport";

export type * from "./types";
export { SWAP_KEY, spreadDelayForFireCount } from "./constants";

export class GameEngine {
  readonly waves = new Waves(this);
  readonly rooms = new RoomBuilder(this);
  readonly camera3d = new CameraWork(this);
  readonly duels = new Duels(this);
  readonly report = new HudReport(this);
  private container: HTMLElement;
  callbacks: EngineCallbacks;
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera: THREE.OrthographicCamera;
  dirLight: THREE.DirectionalLight;
  builder: Builder;
  mobile: boolean;
  private raf = 0;
  pacer = new FramePacer(performance.now());
  private resizeObserver: ResizeObserver | null = null;
  private resizePending = false;
  disposed = false;

  levelGroup = new THREE.Group();
  actorsGroup = new THREE.Group();
  levelDisposables: Array<{ dispose: () => void }> = [];
  riverFlow: Array<{ mat: THREE.MeshBasicMaterial; speed: number }> = [];
  /** Guardabosques de cada mirador, con sus binoculares. */
  rangers: Array<{ id: string; npc: GameNpc; tools: THREE.Group; facing: number }> = [];
  towerFlags: Array<{ geometry: THREE.BufferGeometry; base: Float32Array; width: number }> = [];
  camp: CampLife | null = null;
  arcade: Arcade | null = null;
  quests = new TrailQuests(loadTrail());
  /** Fruta, canastas y manteles: sigue igual al cambiar de sitio. */
  larder = new Larder();
  /** Pasillo secreto del tutorial. */
  lab: SecretLab | null = null;
  /** Aves, bichitos heridos y hormigas. */
  field = new FieldWork(loadField());
  kids: KidRange | null = null;
  /** Vecino que se ha apuntado a un pícnic o a un partido. */
  guest: GameNpc | null = null;
  tentFrom: Place = "camp";
  /** Sala desde la que se entró a una propiedad. */
  tentWing: string | null = null;
  gloom = 0;
  /** Humo, chispas y vapor de los pisos altos. */
  mood: TowerMood | null = null;
  promptSpot: CampSpot | null = null;
  office: OfficeLife | null = null;
  promptOffice: OfficeSpot | null = null;
  promptOptions: PromptOption[] = [];
  /** Lo que alguien murmura cerca, sobre su cabeza. */
  murmurs: Array<{ npc: GameNpc; el: HTMLDivElement; left: number }> = [];
  hush = 0;
  /** Opción elegida con el botón de cambio; se olvida al alejarse. */
  promptChoice: string | null = null;
  balls: Balls | null = null;
  flight: Flight | Ending | null = null;
  /** Reparto de la escena final y dónde estaba cada cual antes. */
  cast: { marks: Map<GameNpc, Mark>; was: Map<GameNpc, Mark & { y?: number }>; hero: Mark; night: boolean; prize: HeroId } | null = null;
  /** Altura del suelo bajo los pies y salto a los troncos. */
  stepY = 0;
  stepV = 0;
  grounded = true;
  /** Insistencia con el extintor equivocado, por foco. */
  misuse = { fire: "", count: 0 };
  /** Barrera del laboratorio que ha nacido encima del jugador. */
  gateOnPlayer = false;
  /** Tiempo quieto y tiempo remoloneando en un piso ya despejado. */
  stillTime = 0;
  lingerTime = 0;
  buu: { npc: GameNpc; outX: number; outZ: number; age: number; leaving: boolean; talks: number } | null = null;
  buuSeen = false;
  night = false;
  /** Hora del cielo: la del reloj, salvo en el Edificio X y en los finales. */
  readonly day = new DayClock();
  dayTick = 0;
  skyPaint: SkyGradient | null = null;
  readonly gaze = new Gaze();
  /** Los finales y la torre llevan su propia luz. */
  get skyFree() { return !!this.scenarioId && !this.cast && !this.demo; }
  /** Calendario y clima: corren mientras se juega en la ciudad. */
  readonly climate = new Climate();
  /** Clima fijado a mano desde el menú de pruebas. */
  skyForced: Weather | null = null;
  skyFx: SkyFx | null = null;
  culprit: Culprit | null = null;
  skyTick = 0;
  /** Al aire libre y con el cielo del calendario. */
  get underSky() { return this.skyFree && !this.indoors && !this.lit && !this.level.wing && this.place !== "ancient"; }
  get weather(): Weather { return this.skyForced ?? this.climate.weather(this.scenarioId ?? "centro"); }
  /** Cuánto corre el fuego ahora: bajo techo el clima no cuenta. */
  get fireWeather() { return this.scenarioId && this.underSky ? this.weather.fire : 1; }
  readonly debug = new DebugTools(this); readonly phone = new PayPhone(this);
  lastWeather: WeatherId | null = null;
  hemiLight!: THREE.HemisphereLight;
  ambientLight!: THREE.AmbientLight;
  /** Prado que llega al horizonte: solo se ve en primera persona. */
  horizon: THREE.Mesh | null = null;
  andes: ReturnType<typeof buildAndes> | null = null;
  lanternParts: { frame: THREE.BufferGeometry; glass: THREE.BufferGeometry; wood: THREE.Material; light: THREE.Material } | null = null;
  /** Altura del jugador en la escalera. */
  climbY = 0;
  stairsArrow: THREE.Mesh | null = null;
  stairsRing: THREE.Mesh | null = null;
  stairsBeam: THREE.Mesh | null = null;
  stairsMats: THREE.MeshBasicMaterial[] = [];

  fx = new FxLayer(48, 150);
  water: ParticlePool;
  puffs: ParticlePool;
  /** Lo que responde el mundo al tocar algo. */
  scenes: ScenePlayer;
  embers: ParticlePool;
  confetti: ParticlePool;

  overlay: HTMLDivElement;
  indicators: Guide[] = [];
  stairsIndicator!: Guide;
  wayIndicator!: Guide;
  fieldIndicator!: Guide;
  hpBar: HTMLDivElement;
  hpFill: HTMLElement;
  fireBadges: HTMLDivElement[] = [];
  debrisBar: HTMLDivElement;
  debrisFill: HTMLElement;
  private insets = { top: 120, bottom: 80, side: 18 };
  level!: LevelDef;
  colliders: Collider[] = [];
  fires: ActiveFire[] = [];
  dyingFires: ActiveFire[] = [];
  puddles: Puddle[] = [];
  ripples: Ripple[] = [];
  scorches: Scorch[] = [];
  npcs: GameNpc[] = [];
  debris: DebrisEntity[] = [];
  cheeses: CheeseEntity[] = [];
  eatingCheese: CheeseEntity | null = null;
  eatAnim = 0;
  promptKind: PromptKind | null = null;
  promptTarget: { x: number; z: number } | null = null;
  promptDebris: DebrisEntity | null = null;
  promptCheese: CheeseEntity | null = null;
  interactHeld = false;
  /** Tecla de cambiar extintor, mientras se mantiene. */
  swapHeld = false;
  /** Un toque más corto que un fotograma también cuenta. */
  swapQueued = false;
  /** Extintor que se va a coger y segundos de botón que lleva. */
  hold: { id: string; t: number } | null = null;
  /** A quien se está sacudiendo para que espabile. */
  waking: { npc: GameNpc; t: number } | null = null;
  /** Calmados que se van corriendo de un mapa abierto; ya no cuentan para nada. */
  leaving: Array<{ npc: GameNpc; left: number; way: number }> = [];
  /** Cambio de extintor a la vista: el viejo va al soporte y el nuevo, a la espalda. */
  private swapping: { t: number; x: number; z: number; models: [THREE.Object3D, THREE.Object3D]; placed: boolean } | null = null;
  private swapModels = new Map<ExtinguisherType, THREE.Object3D>();
  /** Tras completar algo hay que soltar antes de empezar otra cosa. */
  holdSpent = false;
  coinFx: CoinFx;
  interactQueued = false;
  pad: PadState = emptyPad();
  padStale = false;
  rescuedCount = 0;
  promptNpc: GameNpc | null = null;
  actionCooldown = 0;

  rig: HeroRig;
  heroId: HeroId = "cream";
  get who() { return heroInfo(this.heroId).who; }
  /** Con el inspector abierto no hace falta dibujar el mundo. */
  suspended = false;
  player = { x: 0, z: 0, vx: 0, vz: 0, facing: 0 };

  pressedKeys = new Set<string>();
  sprayHeld = false;
  sprayButton = false;
  virtualInput = { x: 0, y: 0 };
  input = { x: 0, y: 0 };
  tiltEnabled = false;
  tilt = { x: 0, y: 0 };
  private tiltBase: { beta: number; gamma: number } | null = null;
  private tiltHandler: ((e: DeviceOrientationEvent) => void) | null = null;

  phase: EnginePhase = "menu";
  paused = false;
  runId = "";
  floorClearInfo: FloorClearInfo | null = null;
  lastCheckpoint = 0;
  demo = true;
  menu: MenuScene = { place: "office", fire: false, floor: 3 };
  menuStops: Array<{ x: number; z: number }> = [{ x: 0, z: 0 }];
  menuTime = 0;
  tutorial = false;
  scenarioId: ScenarioId | null = null;
  scenarioTime = 0;
  scenarioIntensity = 1;
  scenarioSpawnTimer = 0;
  scenarioCalmed = 0;
  scenarioRabbitTimer = 0;
  scenarioTick = -1;
  scenarioWave = 0;
  scenarioWaveActive = false;
  scenarioRemaining = 0;
  scenarioPoints = 0;
  /** Velocidad global de apagado, mejorada con los puntos de cada modo. */
  readonly talk = new Dialogues(this);
  place: Place = "camp";
  /** Carpa en la que se está, para salir por su puerta. */
  tent: FurnitureDef | null = null;
  bloom: Bloom | null = null;
  nav: NavGrid | null = null;
  helpers: Helper[] = [];
  /** Nickolai (o Momo en su puesto): el único que compite en el desafío. */
  get fox(): Helper | null { return this.helpers.find((h) => h.kind === "fox") ?? null; }
  /** Quien acompaña ahora mismo. */
  get pal(): Helper | null { return this.helpers.find((h) => h.ally.mode === "follow") ?? null; }
  helperOf(npc: GameNpc): Helper | null { return this.helpers.find((h) => h.npc === npc) ?? null; }
  /** Compañía elegida: se conserva al cambiar de sitio. */
  mate: HelperKind | null = null;
  guide: NatureGuide | null = null;
  /** Ave o bicho que se está señalando. */
  sighting: Sighting | null = null;
  sky: AncientSky | null = null;
  giants: Giants | null = null;
  ancientSeen = false;
  /** Riesgos, derrames y resumen de los mapas de trabajo. */
  site: SiteLife | null = null;
  /** El sitio al aire libre de este modo, donde nacen los focos. */
  get home(): Place { return siteOf(this.scenarioId) ? "site" : "camp"; }
  /** Ficha del mapa de trabajo; dentro de una sala, la de esa sala. */
  get siteDef() { return siteOf(this.scenarioId, this.level?.wing); }
  /** Una sala con las lámparas encendidas: se ve bien a cualquier hora. */
  get lit() { return this.place === "site" && !!this.level.wing; }
  get indoors() { return this.place === "cabin" || this.place === "tent"; }
  duel: { level: DuelLevel; me: { fires: number; rabbits: number }; them: { fires: number; rabbits: number }; countdown: number; time: number; spawn: number } | null = null;
  helperName: string | null = null;
  helperScores = true;
  promptLabel: string | null = null;
  safeTalk: GameNpc | null = null;
  private fadeEl!: HTMLDivElement;
  veil!: Veil;
  scenarioTimedOut = false;
  scenarioHelpers: ScenarioHelper[] = [];
  scenarioTipIndex = 0;
  scenarioKidIndex = 0;
  camperTalks = new Map<string, number>();
  readonly training = new Training(this);
  floor = 1;
  score = 0;
  panic = 0;
  streak = 1;
  lastExtinguish = -100;
  extinguished = 0;
  elapsed = 0;
  simTime = 0;
  spreadTotal = 19;
  spreadRemaining = 19;
  cleared = false;
  nearHeat = false;
  spraying = false;
  targetFire: ActiveFire | null = null;
  targetInRange = false;
  extinguisherType: ExtinguisherType = "ABC";
  lastWrongExtinguisherAt = -100;
  initialFires = 3;
  lastStairNudge = -100;
  gameOverSent = false;
  private xUnlocked = false;
  private xEnabled = false;
  /** Extintores del piso: grupo aparte, porque cambian de sitio. */
  private rack: { group: THREE.Group; junk: Array<{ dispose: () => void }>; signs: THREE.Object3D[] } | null = null;
  crowd: TowerCrowd<GameNpc> | null = null;
  holograms: Holograms | null = null;
  /** Se usó el Tipo X en este turno: ya no cuenta para los récords. */
  xUsed = false;
  cheer = 0;
  idleTimer = 0;
  /** Lo que se oye el foco más cercano, de 0 a 1. */
  crackle = 0;
  rabbitChatterTimer = 0;

  cameraTarget = new THREE.Vector3(0, 0, 0.2);
  cameraDir = new THREE.Vector3(1.18, 1.62, 1.18).normalize();
  /** La de verdad en este instante: más baja en una charla. */
  viewDir = this.cameraDir.clone();
  cameraRight = new THREE.Vector3();
  cameraUp = new THREE.Vector3();
  lightOffset = new THREE.Vector3(9, 18, 7);
  viewW = 1200;
  viewH = 700;
  shake = 0;
  zoomPunch = 0;
  pinchScale = 1;
  /** Acercamiento elegido en los ajustes; 1 encuadra una habitación. */
  closeness = 1;
  setCloseness(value: number) { this.closeness = value; }
  pinchPointers = new Map<number, { x: number; y: number }>();
  private pinchDistance = 0;
  private pinchAbort = new AbortController();
  /** Cámara elegida en Ajustes y lo que se vuelve translúcido para no taparnos. */
  shovelHeld = false;
  viewCam = new ViewCam();
  seeThrough: SeeThrough | null = null;
  /** Solo bajo techo; se ve cuando la cámara está dentro. */
  ceiling: Ceiling | null = null;
  private dragAt: { id: number; x: number; y: number } | null = null;
  pixelRatio = 1;
  private maxPixelRatio = 1;

  private hudAccum = 0;
  private frameAccum = 0;
  private frameCount = 0;
  sprayAccum = 0;
  splashAccum = 0;
  rippleAccum = 0;
  stepAccum = 0;
  switchAnim = 0;

  tmpV = new THREE.Vector3();
  tmpV2 = new THREE.Vector3();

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
    canvas.addEventListener("pointerdown", (e) => { this.touch.tapDown = e.isPrimary && e.button === 0 && this.touch.tapReady ? { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, cy: e.clientY, at: performance.now() } : null; }, { signal: this.pinchAbort.signal });
    canvas.addEventListener("pointermove", (e) => {
      const from = this.touch.tapDown;
      if (from?.id === e.pointerId) { from.cx = e.clientX; from.cy = e.clientY; }
    }, { signal: this.pinchAbort.signal });
    canvas.addEventListener("pointercancel", (e) => { if (this.touch.tapDown?.id === e.pointerId) this.touch.tapDown = null; }, { signal: this.pinchAbort.signal });
    canvas.addEventListener("pointerup", (e) => {
      const from = this.touch.tapDown;
      this.touch.tapDown = null;
      if (from?.id === e.pointerId && this.touch.tapReady && Math.hypot(e.clientX - from.x, e.clientY - from.y) < 14 && performance.now() - from.at < 500) this.touch.tapTo(e.clientX, e.clientY, false);
    }, { signal: this.pinchAbort.signal });
    // Arrastrar gira la vista cuando no es la isométrica.
    canvas.addEventListener("pointerdown", (e) => { if (this.camera3d.chasing) this.dragAt = { id: e.pointerId, x: e.clientX, y: e.clientY }; }, { signal: this.pinchAbort.signal });
    window.addEventListener("pointermove", (e) => {
      const at = this.dragAt;
      if (!at || at.id !== e.pointerId) return;
      if (this.camera3d.chasing && this.pinchPointers.size < 2 && !this.paused) this.viewCam.look(((e.clientX - at.x) / this.viewH) * 3.2, ((e.clientY - at.y) / this.viewH) * 2.2);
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
    this.camera3d.syncAxes();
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
    this.shops.wearPin();
    this.shops.usePerks();

    // DOM overlay for off-screen indicators and the target HP bar.
    this.overlay = document.createElement("div");
    this.overlay.className = "engine-overlay";
    for (let i = 0; i < MAX_FIRES + 2; i++) this.indicators.push(this.marks.makeIndicator("fire"));
    this.stairsIndicator = this.marks.makeIndicator("stairs");
    this.fieldIndicator = this.marks.makeIndicator("field");
    this.wayIndicator = this.marks.makeIndicator("way");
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
    const warm = () => { this.games.warming = false; };
    this.renderer.compileAsync(this.scene, this.camera).then(warm, warm);
    window.setTimeout(warm, 3000);
    void this.saves.moveOldUpgrades();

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
      (window as unknown as { __engine: GameEngine }).__engine = flatView(this);
    }
    window.addEventListener("keydown", this.controls.onKeyDown);
    window.addEventListener("keyup", this.controls.onKeyUp);
    window.addEventListener("blur", this.controls.onBlur);
    document.addEventListener("visibilitychange", this.controls.onVisibility);
    window.addEventListener("pagehide", this.controls.onPageHide);
    this.raf = requestAnimationFrame(this.tick);
  }

  basketIndicators: Guide[] = [];
  readonly lolaMap = new LolaMap();
  picnics() { return this.scenarioId ? this.larder.spreadMarks() : []; }

  private warmRun = 0;
  /** Compila lo que pide el mapa nuevo con el telón cerrado: hacerlo al dibujar congelaba la pantalla. */
  warmUp(title: string | null) {
    this.warmRun++;
    this.games.warming = this.warmNext = true;
    this.veil.hold = () => this.games.warming;
    this.veil.shut(title);
  }
  private warmNext = false;
  /** En el lugar del primer dibujo, con la luz y la niebla ya puestas: con otro estado se prepararían programas que nadie pide. */
  private warmShot(camera: THREE.Camera) {
    this.warmNext = false;
    const run = this.warmRun, done = () => { if (run === this.warmRun) this.games.warming = false; };
    this.finish.warm(this.scene, camera, this.place !== "tent" && this.place !== "cabin" && !!(this.level.outside || this.level.wild)).then(done, done);
    window.setTimeout(done, 3000);
  }
  private kept = new WeakSet<object>();
  /** Los sombreadores ya compilados se guardan de un mapa a otro: sin esto se tiraban al salir y se compilaban otra vez. */
  keepPrograms() {
    for (const program of this.renderer.info.programs ?? []) if (!this.kept.has(program)) { this.kept.add(program); program.usedTimes++; }
  }
  readonly terrain = new Terrain(this);

  party: ForestParty | null = null;
  /** De noche, la cabaña arreglada tiene luz en las ventanas; dentro, brillan las lámparas. */
  lightHome(t: number) {
    if (!this.night || !home.fixed) return;
    const plot = this.place === "camp" ? this.level.furniture.find((f) => f.id === "forest-home") : undefined;
    if (plot) {
      const [cos, sin] = [Math.cos(plot.rot), Math.sin(plot.rot)];
      for (const [i, [x, y, z]] of HOUSE_WINDOWS.entries()) this.fx.glow(plot.x + x * cos + z * sin, y, plot.z - x * sin + z * cos, 1.15, 0.42 + Math.sin(t * 1.4 + i * 2) * 0.05);
    }
    if ((this.level.lodge ?? 0) >= HOME_MAIN) for (const f of this.level.furniture) if (f.kind === "lamp" || f.kind === "fireplace") this.fx.glow(f.x, f.kind === "lamp" ? f.h * 0.9 : 0.5, f.z, 2.4, 0.3 + Math.sin(t * 2 + f.x) * 0.04);
  }
  fauna: FaunaLife | null = null;
  private faunaBook = new FaunaBook();
  /** Mirar un animal: su ficha, y si es nuevo, al álbum. */
  observeFauna(kind: FaunaKind) {
    const { faunaBook: book } = this;
    const fresh = book.add(kind.id);
    if (this.camp) this.camp.comment(kind.name, kind.fact); else this.guide?.say(kind.name, kind.fact);
    if (!fresh) return;
    audio.sfx("pickup");
    this.shops.pay("mariquita", 2);
    this.callbacks.onToast(`${kind.name}, al álbum. ${book.hint(this.scenarioId ? faunaPlaces(this.scenarioId, this.place, this.level) : [])}`, "good");
    if (book.done) { this.burstConfetti(this.player.x, 1, this.player.z, 60); this.callbacks.onUnlock("degu"); }
  }

  floraBook = new FloraBook();
  /** El letrero que se está leyendo: la cámara se acerca a él. */
  signLook: { x: number; z: number } | null = null;
  /** Leer un letrero: la planta, su dato y, si es nueva, al herbario. */
  readFlora(id: FloraId, at: { x: number; z: number }) {
    const { floraBook: book } = this, kind = floraKind(id), fresh = book.add(id);
    this.controls.resetInput();
    this.actionCooldown = 0.4;
    this.talk.openScenarioDialogue(null, `${kind.name} · ${kind.latin}`, kind.fact, null);
    this.signLook = { x: at.x, z: at.z };
    if (!fresh) return;
    audio.sfx("pickup");
    this.shops.pay("rosa", 1);
    this.callbacks.onToast(`${kind.name}, al herbario. ${book.hint(this.level.flora ?? [], (zone) => getScenario(zone as ScenarioId)?.name ?? zone)}`, "good");
    if (book.done) { this.shops.pay("rosa", 10); this.burstConfetti(this.player.x, 1, this.player.z, 60); }
  }
  readonly world = new WorldBuilder(this);

  /** En el edificio se lleva un solo extintor y se intercambia; en clase y en el bosque, no. */
  get swaps() { return !this.demo && !this.tutorial && !this.scenarioId; }

  clearRack() {
    if (!this.rack) return;
    const { group, junk, signs } = this.rack;
    this.world.signs = this.world.signs.filter((sign) => !signs.includes(sign));
    group.removeFromParent();
    for (const item of junk) item.dispose();
    this.rack = null;
  }

  /** Vuelve a montar los extintores del piso tal como están ahora. */
  private refreshRack() {
    this.clearRack();
    if (!this.swaps) return;
    const before = this.world.signs.length;
    const group = new THREE.Group();
    const junk: Array<{ dispose: () => void }> = [];
    this.world.buildExtinguisherStations(group, this.level.extinguisherStations, junk);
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
    this.rack = { group, junk, signs: this.world.signs.slice(before) };
  }

  /** Todo lo añadido desde `from` es un mismo elemento: si tapa, se transparenta entero. */
  markElement(from: number, tree = false, kind?: string) {
    const id = `${from}`;
    for (const part of this.levelGroup.children.slice(from)) part.traverse((o) => { if (o instanceof THREE.Mesh) { o.userData.element = id; o.userData.tree = tree; o.userData.kind = kind; } });
  }

  /** En la ladera, a qué altura se asienta cada pieza: toda ella a la misma. */
  seatPieces(): ((mesh: THREE.Mesh) => number | null) | null {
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
  plantStamps(solid: THREE.Mesh[]) {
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
  get deepWoods() { return this.scenarioId === "reserva"; }
  /** Parcelas y matas del mapa, con la distancia a la que dejan de verse: lo que la bruma tapa no se dibuja. */
  distant: Array<{ mesh: THREE.Mesh; reach: number }> = [];
  private distantAt = 0;
  cullDistant(eye: THREE.Camera) {
    const now = performance.now(), wide = this.camera3d.chasing;
    if (now - this.distantAt < 160) return;
    this.distantAt = now;
    const fog = this.scene.fog instanceof THREE.Fog ? this.scene.fog.far : Infinity;
    for (const { mesh, reach } of this.distant) {
      const ball = (mesh as THREE.InstancedMesh).boundingSphere ?? mesh.geometry.boundingSphere;
      // Desde arriba ya decide el encuadre; los cortes son solo para las vistas a ras de suelo.
      mesh.visible = !wide || !ball || Math.hypot(ball.center.x - eye.position.x, ball.center.z - eye.position.z) - ball.radius < Math.min(reach, fog);
    }
  }

  pickInitialSpawns(count: number): SpawnPoint[] {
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

  debrisMaterial: THREE.MeshLambertMaterial | null = null;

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

  spawnDebris() {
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

  clearDebris(entity: DebrisEntity) {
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
    this.marks.emitPopup(`+${points}`, entity.x, 1.2, entity.z, "¡PASO LIBRE!", "score");
    this.callbacks.onToast("ESCOMBROS APARTADOS: CAMINO ABIERTO", "good");
    audio.sfx("rubble");
    buzz(30);
    this.shake = Math.max(this.shake, 0.12);
    this.world.emitLevelInfo();
    this.saves.checkpoint();
  }

  /** Coloca 3 quesos escondidos sobre muebles de salas distintas. */
  spawnCheeses() {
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

  disposeCheese(cheese: CheeseEntity) {
    cheese.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mat = obj.material;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat.dispose();
      }
    });
  }

  eatCheese(cheese: CheeseEntity) {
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
    this.marks.emitPopup(`+${points}`, cheese.x, cheese.baseY + 0.35, cheese.z, heroInfo(this.heroId).treat.one, "score");
    audio.sfx("cheese");
    buzz(25);
    this.eatingCheese = null;
    this.seats.startMeal(({ rabbit: "zanahoria", mouse: "queso", fox: "paleta" } as Record<string, SnackId>)[heroInfo(this.heroId).kind] ?? "paleta", { quick: true });
    this.eatAnim = 1;
    this.saves.checkpoint();
    this.report.emitHud();
  }
  readonly cares = new ZoneCare(this);
  /** La oleada en marcha ocurre fuera del recinto. */
  waveOut = false;
  /** Casco, careta y demás, puestos encima de quien juega. */
  private protection: { on: HeroRig; gear: Protection } | null = null;
  dressHero() {
    const on = this.site?.geared ? this.rig : null;
    if (this.protection?.on === (on ?? undefined)) return;
    this.protection?.gear.dispose();
    this.protection = on ? { on, gear: new Protection(this.builder, on) } : null;
  }
  /** Aspas y ruedas que giran solas. */
  spinners: THREE.Object3D[] = [];
  riverPaint: Array<{ mat: THREE.MeshLambertMaterial; clear: THREE.Color }> = [];
  readonly shows = new Shows(this);
  readonly reserve = new ReserveBlaze(this);
  readonly aid = new FireAid(this);
  readonly gadgets = new Gadgets(this);
  readonly upgrades = new Upgrades(this);
  readonly trial = new Trial(this);
  readonly dump = new DumpLife(this);
  readonly bus = new BusRide(this);
  readonly roadside = new Roadside(this);
  readonly rivers = new RiverTrash(this);
  readonly picnicKit = new Picnics(this);
  readonly satchel = new Satchel(this);
  /** Descuidos de Nube Oscura: nacen solos, avisan y crecen si nadie va. */
  incidents: Incidents | null = null;
  updateIncidents(dt: number) {
    if (this.demo || this.cares.shut || this.home !== this.place) return;
    const list = this.level.wing ? ROOM_INCIDENTS[this.level.wing] : INCIDENTS[this.scenarioId!] ?? [];
    if (!list) return;
    if (this.scenarioWaveActive || this.trips.drill || this.duel || this.scenarioTimedOut) { if (this.incidents?.live) this.incidents.clear(); return; }
    this.incidents ??= new Incidents({
      sky: this.level.wing || this.scenarioId === "reserva" ? undefined : () => ({ weather: this.weather, part: this.climate.now.part, litter: this.climate.zone(this.scenarioId!).litter }),
      culprit: (kind, x, z) => {
        // Huye alejándose de quien juega, por donde haya paso.
        const away = Math.atan2(x - this.player.x, z - this.player.z), run = kind === "maldad" ? 11 : 8;
        const angle = [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9].map((a) => away + a).find((a) => { for (let s = 0.8; s < run; s += 0.8) if (this.blocked(x + Math.sin(a) * s, z + Math.cos(a) * s, 0.35)) return false; return true; });
        if (angle === undefined) return;
        this.culprit?.dispose(); this.culprit = new Culprit(this.actorsGroup, this.mobile, kind, { x, z }, angle, (sx, sz) => this.puffs.spawn(sx, 0.12, sz, rand(-0.3, 0.3), 0.4, rand(-0.3, 0.3), 0.5, 0xd8c8a8, 0.1, 0.3, 0.5));
      },
      toll: (def, fixed) => { const trash = def.origin === "basura" || def.prop === "litter"; this.light.tollZone(fixed ? trash ? -0.55 : -0.08 : 0.08, fixed ? def.fire ? 1 : 6 : -6); },
      scene: (scene, at) => this.scenes.play(scene, at),
      group: this.levelGroup, builder: this.builder, player: this.player, tempo: () => zoneEase(this.scenarioId).tempo,
      spawns: () => this.level.spawns,
      free: (x, z) => (this.blocked(x, z, 0.5) ? this.nav?.nearestFree(x, z) ?? null : { x, z }),
      burning: (id) => this.fires.some((f) => f.id === id),
      ignite: (spawn) => { this.firefight.addFire(spawn, -0.3); this.report.emitHud(); },
      help: () => { for (const fire of this.fires) if (!this.scenarioHelpers.some((h) => h.fireId === fire.id && h.phase !== "return")) this.waves.spawnScenarioHelper(fire); },
      murmur: (x, z, text) => {
        const near = this.npcs.filter((n) => n.role && n.state !== "panic").map((n) => ({ n, d: Math.hypot(n.x - x, n.z - z) })).sort((a, b) => a.d - b.d)[0];
        if (near && near.d < 26) { near.n.facing = Math.atan2(x - near.n.x, z - near.n.z); this.people.murmur(near.n, text, true, 3 + text.length * 0.04); }
      },
      smoke: (x, z, k) => this.puffs.spawn(x + rand(-0.12, 0.12), 0.6, z + rand(-0.12, 0.12), rand(-0.12, 0.12), 0.7 + k * 0.5, rand(-0.12, 0.12), 1.6, k > 0.6 ? 0x6f6862 : 0xd8d2ca, 0.12 + k * 0.1, 0.5 + k * 0.5, 0.5),
      reward: (text, note, x, z, points) => { this.scenarioPoints += points; this.score += points; this.marks.emitPopup(text, x, 1.5, z, note, "score"); this.saves.saveScenarioProgress(); },
      toast: (text, kind) => this.callbacks.onToast(text, kind),
      sound: (name, volume) => audio.sfx(name, volume),
    }, list);
    this.incidents.update(dt, !this.missions.engaged && !this.talk.inDialogue && !this.seats.lounge && !this.seats.meal && !this.quests.busy && !this.cares.care?.busy && !this.flight);
  }
  /** Cuanto más se cuida, más claro baja el arroyo. */
  tintWater() {
    if (this.cares.spillZone && this.cares.spill.phase() !== "clear") {
      const stain = this.cares.spill.phase() === "healing" ? this.cares.spill.healing() * 0.45 : 0.55 + 0.45 * stainOf(this.cares.spillBook), mud = new THREE.Color("#7a4526");
      for (const { mat, clear } of this.riverPaint) mat.color.copy(clear).lerp(mud, stain * 0.96);
      this.terrain.coast?.stain(stain);
      return;
    }
    this.terrain.coast?.stain(0);
    // Lo cuidado cuenta, y también lo que trajo el clima y la basura sin retirar.
    const k = (this.cares.care?.clean ?? 1) * (this.scenarioId ? clamp(this.climate.zone(this.scenarioId).water / 80, 0.15, 1) : 1);
    for (const { mat, clear } of this.riverPaint) mat.color.set(this.terrain.coast ? "#6fae9c" : "#5d6f5c").lerp(clear, k);
  }
  readonly company = new Companions(this);
  readonly missions = new Missions(this);
  readonly course = new Course(this);
  readonly signpost = new Signpost(this);
  // ------------------------------------------------------------ guía sutil
  nudge: Nudge | null = null;
  /** Pistas a quien se atasca. */
  readonly coach = new Coach((text) => this.callbacks.onToast(text, "info"), keyNames);
  updateCoach(dt: number) {
    const { player, targetFire } = this;
    this.coach.on = bindings.guide;
    const alight = !this.scenarioId && !this.tutorial && !this.trips.visit ? this.roomsAlight() : { burning: 0, rooms: 0 };
    this.coach.update(dt, {
      free: this.phase === "playing" && !this.demo && !this.duel && !this.trips.drill && !this.talk.inDialogue && !this.camp?.active && !this.photos.snap && !this.quests.armed && !this.arcade && !this.flight && !this.seats.meal && (!this.seats.lounge || !!this.roads.ride),
      moving: Math.hypot(player.vx, player.vz) > 0.4,
      wants: this.sprayHeld || this.sprayButton || this.pad.x || this.pad.rt,
      fire: targetFire ? { type: targetFire.fireType, distance: Math.hypot(player.x - targetFire.spawn.x, player.z - targetFire.spawn.z) } : null,
      held: this.extinguisherType, busy: !!this.firefight.soakAt,
      fires: this.fires.length, ...alight, limit: this.upgrades.skills.limit,
      scared: this.npcs.some((n) => n.state === "panic" && Math.hypot(n.x - player.x, n.z - player.z) < 3),
      wave: this.scenarioWaveActive && !!this.scenarioId, tutorial: this.tutorial, ride: !!this.roads.ride,
    });
  }
  createNudge(): Nudge {
    return new Nudge({
      player: this.player, world: this.levelGroup,
      invites: () => this.invites(),
      free: () => !this.scenarioWaveActive && !this.scenarioTimedOut && this.fires.length === 0 && !this.talk.inDialogue && !this.duel && !this.arcade && !this.flight && !this.camp?.firstPerson && !this.photos.snap && !this.seats.lounge && !this.seats.meal && !this.motion.leap && !this.cares.shut
        && !this.missions.trek?.kind && !this.cares.bathing?.tracker && !this.quests.tracker && !this.larder.busy && !this.cares.care?.busy && !this.cares.care?.task && !this.camp?.active,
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
    for (const c of this.cares.care?.open ?? []) out.push({ id: c.id, theme: "ambiente", what: low(c.label), x: c.x, z: c.z });
    for (const h of this.site?.hazards ?? []) out.push({ id: `risk-${h.id}`, theme: "prevencion", what: low(h.label), x: h.x, z: h.z, signed: true });
    for (const s of level.flora ?? []) if (!this.floraBook.seen.has(s.id)) out.push({ id: `flora-${s.id}`, theme: "ambiente", what: `conocer una planta nativa: ${floraKind(s.id).name.toLowerCase()}`, x: s.x, z: s.z });
    for (const f of level.furniture) { const play = playOf(f); if (play) out.push({ id: `play-${play.game}-${f.id}`, theme: "juego", what: low(play.label), x: f.x, z: f.z }); }
    for (const n of this.npcs) if (n.id === "brigada") out.push({ id: `talk-${n.id}`, theme: "gente", what: `hablar con ${n.name}`, x: n.x, z: n.z });
    return out;
  }
  readonly seats = new SeatsAndMeals(this);
  readonly chats = new Conversations(this);
  readonly roads = new Roads(this);
  readonly people = new Townsfolk(this);
  readonly trips = new Trips(this);
  readonly touch = new TouchWalk(this);


  gateMark(level: LevelDef) { return level.furniture.filter((f) => f.kind === "metro" || f.kind === "busstop").map(({ kind, x, z }) => ({ name: kind === "metro" ? "Metro" : "Parada de bus", x, z })); }

  equipScenarioExtinguisher(type: ExtinguisherType, npc: GameNpc | null) {
    this.extinguisherType = type;
    this.rig.setExtinguisher(type);
    audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[type]);
    audio.playSwitch();
    this.switchAnim = 1;
    const extra = AGENT_TIPS[type];
    this.marks.emitPopup(EXTINGUISHER_NAMES[type], this.player.x, 1.5, this.player.z, undefined, "info");
    this.talk.openScenarioDialogue(
      npc,
      npc?.name ?? "Conejo Bombero",
      `Listo, ahora llevas el extintor ${EXTINGUISHER_NAMES[type]}. ${extra}`);
  }

  // ------------------------------------------------------------- emblemas
  readonly purse = Purse.load();
  readonly coins = CoinBag.load();
  proofs = ProofBook.load();
  readonly shops = new Shops(this);
  readonly homes = new HomeKeeper(this);
  /** Semillas en las botas: una flor cada pocos pasos. */
  private seed = 0;
  sowSteps(dt: number) {
    if (!this.purse.has("rosa") || !this.bloom || this.place === "tent" || this.place === "cabin") return;
    this.seed += Math.hypot(this.player.vx, this.player.vz) * dt;
    if (this.seed < 2.6) return;
    this.seed = 0;
    this.puffs.spawn(this.player.x, 0.1, this.player.z, rand(-0.2, 0.2), 0.7, rand(-0.2, 0.2), 0.9, 0xf4a6b8, 0.12, 0.3, 0.3);
    this.bloom.sprout(this.player.x - Math.sin(this.player.facing) * 0.4, this.player.z - Math.cos(this.player.facing) * 0.4);
  }

  /** Todo limpio: Flora comenta la ronda y, si toca, celebra la etapa. */
  finishRelics() {
    const { relic, save } = this.quests;
    const npc = this.npcs.find((n) => n.id === "flora");
    if (!npc || !relic) return;
    if (this.paidRelic !== relic) { this.paidRelic = relic; this.shops.pay("cobre", 2 + (this.purse.has("cobre") ? 1 : 0)); }
    const tier = tierJustDone(save);
    const more = [{ id: "relic-more", label: "Buscar más" }, { id: "flora-stop", label: "Recuperar el extintor" }];
    if (tier) {
      save.told = tier;
      storeTrail(save);
      this.burstConfetti(npc.x, 1, npc.z, 50);
      this.talk.openScenarioDialogue(npc, npc.name, TIER_DONE[tier - 1], tier === 3 ? [{ id: "flora-wood", label: "¡Gracias, Flora!" }] : more);
      return;
    }
    const kind = relic.found.some((f) => f.kind !== "scrap") ? "statue" : "scrap";
    this.talk.openScenarioDialogue(npc, npc.name, this.chats.nextLine(`relic-${kind}`, RELIC_DONE[kind]), more);
  }

  /** Flora se acerca a despedir la clase. */
  private paidRelic: object | null = null;
  private paidClass: object | null = null;
  finishClass(level: number) {
    const { garden } = this.quests;
    if (garden && this.paidClass !== garden) { this.paidClass = garden; this.shops.pay("rosa", 3); }
    const npc = this.npcs.find((n) => n.id === "flora");
    if (!npc) { this.quests.stopErrand(); }
    if (!npc) { if (level === 2) this.callbacks.onUnlock("flora"); return; }
    const near = this.nav?.nearestFree(this.player.x + 1.1, this.player.z + 0.5);
    if (near) { npc.x = npc.homeX = near.x; npc.z = npc.homeZ = near.z; }
    this.burstConfetti(npc.x, 1, npc.z, 50);
    audio.sfx("clear");
    this.talk.openScenarioDialogue(npc, npc.name, GARDEN[level].done, level === 2 ? [{ id: "flora-unlock", label: "¡Qué ilusión!" }] : [{ id: "flora-more", label: "Buscar más flores" }, { id: "flora-stop", label: "Recuperar el extintor" }]);
  }
  subject: number | undefined;
  readonly games = new GameHall(this);

  /** Quien juega está en la Pradera, al sur del arroyo. */
  get onMeadow() { return this.place === "camp" && !!this.level.meadow && inMeadow(this.player.z); }
  /** Cada lugar, su música. */
  readonly tunes = new Tunes(this);
  readonly air = new WildAir(this);
  readonly triumph = new Triumph(this);
  readonly auto = new OneTouch(this);

  ladder: { game: Arcade; steps: Ladder } | null = null;
  ladderHud(game: Arcade) {
    if (this.ladder?.game !== game) this.ladder = { game, steps: new Ladder(game.id, this.quests.save.best[game.id]) };
    return this.ladder.steps;
  }

  /** Cierra el resultado y sigue en el campamento. */
  continueCamp() {
    if (!this.scenarioId) return;
    this.paused = false;
    this.controls.resetInput();
    this.actionCooldown = 0.5;
    this.pacer.reset(performance.now());
    // Si acaba de convertirse en Nickolai, Momo se pone el disfraz y toma el relevo.
    if (this.who === "fox" && this.fox?.npc.name === "Nickolai") this.trips.changePlace("camp");
    this.report.emitHud();
  }

  /** Ficha con estrella, del color de quien la da. */
  makeCoin(color: string) {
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

  makePanicSign() {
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

  burstConfetti(x: number, y: number, z: number, count: number) {
    const colors = [0xffce6b, 0xf2703b, 0xa8c3a0, 0xf5e9d3, 0x8da9c4, 0xe86a8a];
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = rand(1.4, 4);
      this.confetti.spawn(x, y + 0.4, z, Math.cos(a) * sp, rand(4, 8), Math.sin(a) * sp, rand(1.3, 2.1), colors[i % colors.length], 0.12, 0.1, 1);
    }
  }
  readonly marks = new ScreenMarks(this);
  readonly controls = new InputControls(this);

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
        this.world.emitLevelInfo();
        this.callbacks.onToast(`Llevas el ${EXTINGUISHER_NAMES[this.extinguisherType]}. Aquí queda el ${EXTINGUISHER_NAMES[left]}.`, "info");
        this.saves.checkpoint();
      }
    }
    this.rig.setExtinguisher(this.extinguisherType);
    audio.init(); audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[this.extinguisherType]); audio.playSwitch();
    this.switchAnim = this.swapping ? 0 : 1;
    this.marks.emitPopup(EXTINGUISHER_NAMES[this.extinguisherType], this.player.x, 1.5, this.player.z, undefined, "info");
    this.report.emitHud();
  }

  setExtinguisher(type: ExtinguisherType) {
    // Venga de donde venga, no puede haber dos iguales: el que se deja ocupa su sitio.
    const twin = this.swaps && type !== this.extinguisherType ? this.level?.extinguisherStations.find((st) => st.extinguisher === type) : undefined;
    if (twin) { twin.extinguisher = this.extinguisherType; this.refreshRack(); this.world.emitLevelInfo(); }
    this.extinguisherType = type;
    this.rig.setExtinguisher(type);
    audio.setExtinguisherSfx(EXTINGUISHER_SFX_MAP[type]); audio.playSwitch();
    this.switchAnim = 1;
    this.report.emitHud();
  }

  /** El Tipo X está en juego: se ganó al terminar y el jugador lo tiene activado. */
  xAvailable(): boolean {
    return this.xUnlocked && this.xEnabled;
  }

  get usedX() { return this.xUsed; }

  /** Fija si se ganó el Tipo X y si se quiere usar. Surte efecto en el acto, también a mitad de piso. */
  setX(unlocked: boolean, enabled: boolean) {
    this.xUnlocked = unlocked;
    this.xEnabled = enabled;
    this.syncXStation();
    this.world.emitLevelInfo();
    this.report.emitHud();
  }

  /** Pone o retira la estación del Tipo X y quita el extintor de las manos si ya no toca. */
  syncXStation() {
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

  markXUsed() {
    if (this.xUsed || this.tutorial || this.extinguisherType !== "X") return;
    this.xUsed = true;
    this.callbacks.onToast("Usaste el Tipo X: este turno no contará para los récords.", "info");
  }

  setSprayButton(down: boolean) {
    this.sprayButton = down;
    if (down) audio.init();
  }

  /** Extintor al alcance, en la misma sala. */
  nearbyStation(): ExtinguisherStation | null {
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
  isNearExtinguisher(): boolean {
    const station = this.scenarioId && !this.site ? null : this.nearbyStation();
    return !!station && station.extinguisher !== this.extinguisherType;
  }
  /** Junto a otro extintor empieza a contar; lejos, solo se le echa un vistazo al que se lleva. */
  pressSwap() {
    if (this.homes.ghost) { if (!this.talk.inDialogue && !this.paused) this.homes.turnGhost(); return; }
    if (this.isNearExtinguisher()) this.swapHeld = this.swapQueued = true;
    else this.cycleExtinguisher();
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
    this.heroId = id; this.debug.disguise = null;
    this.redress();
  }
  /** Vuelve a montar a quien se juega: otro personaje u otra ropa. */
  redress() {
    const id = this.heroId;
    const { position, rotation } = this.rig.root;
    const next = createHero(this.mobile, id, undefined, this.debug.disguise);
    next.root.position.copy(position);
    next.root.rotation.copy(rotation);
    next.setExtinguisher(this.extinguisherType);
    next.gear(!this.quests.armed);
    this.actorsGroup.remove(this.rig.root);
    this.rig.dispose();
    this.rig = next;
    this.actorsGroup.add(next.root);
    this.shops.wearPin();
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

  /** Termina la presentación: destello blanco y a jugar. */
  skipFlight() {
    if (!this.flight) return;
    const scene = this.cast;
    if (this.flight.kind === "home") { this.homes.house?.finish(); this.callbacks.onToast("¡La cabaña es tuya! Entra: hay sitio de sobra.", "good"); }
    const { kind } = this.flight;
    this.flight = null;
    this.controls.resetInput();
    if (kind === "bus") this.bus.finish();
    else { this.runFade(true); audio.sfx("clear"); }
    if (scene) { this.shows.closeEnding(); this.camera3d.updateCamera(0, true); this.report.emitHud(); return; }
    this.camera3d.updateCamera(0, true);
    if (this.scenarioId && !zoneSeen(this.scenarioId)) this.startIntro();
    this.report.emitHud();
  }

  /** Presentación de la zona: quién habla, por qué paso va y de dónde vino. */
  intro: { npc: GameNpc; step: number; from: { x: number; z: number } } | null = null;
  get introDef() { return this.scenarioId ? ZONE_INTROS[this.scenarioId] : undefined; }
  /** En el bosque presenta Nickolai (o Momo, si el jugador es Nickolai). */
  private introHost(): GameNpc | undefined { return this.fox?.npc ?? this.npcs.find((n) => n.name === this.introDef?.host); }
  startIntro() {
    const npc = this.introHost();
    if (!npc || !this.introDef || !this.scenarioId) return;
    this.triumph.discover(this.scenarioId);
    this.intro = { npc, step: 0, from: { x: npc.x, z: npc.z } };
    const at = this.nav?.nearestFree(this.player.x + 1.2, this.player.z + 0.5);
    if (at) { npc.x = at.x; npc.z = at.z; }
    npc.vx = npc.vz = 0;
    npc.path = [];
    this.sayIntro();
  }
  sayIntro() {
    const { intro, introDef } = this;
    if (!intro || !introDef) return;
    const last = intro.step >= introDef.steps.length - 1;
    this.talk.openScenarioDialogue(intro.npc, intro.npc.name, introDef.steps[intro.step], last ? [{ id: "close", label: "¡Vamos allá!" }] : [{ id: "intro:next", label: "Sigue" }, { id: "close", label: "Ya me lo sé" }]);
  }
  /** Quien vino de su puesto a saludar, vuelve a él. */
  endIntro() {
    const { intro } = this;
    this.intro = null;
    if (!intro || this.helperOf(intro.npc) || Math.hypot(intro.from.x - intro.npc.x, intro.from.z - intro.npc.z) < 3) return;
    this.runFade();
    intro.npc.x = intro.from.x;
    intro.npc.z = intro.from.z;
  }

  /** Inicia un escenario de supervivencia (no se guarda la partida). */
  startScenario(id: ScenarioId, doom = false) {
    this.reserve.setDoom(doom);
    this.triumph.clear();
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
    this.talk.talkCounts.clear();
    this.controls.resetInput();
    this.runId = "";
    this.score = 0;
    this.panic = 0;
    this.streak = 1;
    this.extinguished = 0;
    this.lastExtinguish = -100;
    this.phase = "playing";
    this.paused = false;
    this.gameOverSent = false;
    this.world.buildLevel(0, false, generateScenarioLevel(id), false, id, siteOf(id) ? "site" : "camp");
    this.flight = new Flight(id === "gasolinera" || id === "cocina" || id === "servidores" || id === "fundidora" || id === "centro" || id === "laboratorio" || id === "playa" || id === "represa" || id === "reserva" || id === "basural" ? id : "forest");
    this.report.emitHud();
    if (doom) { this.reserve.beginDoom(); return; }
    void this.saves.loadScenarioProgress(id);
    this.shops.jot({ kind: "zone", id });
  }
  readonly saves = new RunSaves(this);

  startRun() {
    this.trips.visit = null;
    audio.init();
    this.controls.resetInput();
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
    this.world.buildLevel(1, false);
    this.saves.checkpoint();
  }

  pause() {
    if (this.phase !== "playing") return;
    this.paused = true;
    this.controls.resetInput();
    this.saves.checkpoint();
  }

  /** Mirando el mapa: el mundo sigue y quien juega se queda quieto. */
  reading = false;
  /** Abre el mapa sin parar el tiempo si no hay prisa. Devuelve false cuando toca pausar. */
  openLiveMap(): boolean {
    if (!this.scenarioId || this.scenarioWaveActive || this.duel || this.fires.length > 0 || this.phase !== "playing" || this.paused) return false;
    this.controls.resetInput();
    this.reading = true;
    return true;
  }
  /** Quita o devuelve el aviso de una manta con pícnic. */
  togglePicnic(id: string) { this.larder.toggleMark(id); this.report.emitHud(); }
  readonly photos = new PhotoMode(this);

  waypoint: Waypoint | null = null;
  wayAt = 0;
  /** Señal del mapa: una flecha lleva hasta ella por donde se puede pasar. */
  setWaypoint(spot: { name: string; x: number; z: number } | null) {
    this.waypoint = spot && { ...spot, path: [] };
    this.traceWay();
    this.report.emitHud();
  }
  traceWay() {
    const { waypoint: way } = this;
    if (!way) return;
    this.wayAt = this.simTime;
    way.path = this.nav?.path(this.player, way) ?? [{ x: way.x, z: way.z }];
  }

  resume() {
    audio.init();
    this.photos.closeCamera();
    this.reading = false;
    this.paused = false;
    this.pacer.reset(performance.now());
  }

  toMenu() {
    this.phase = "menu";
    this.paused = false;
    this.controls.resetInput();
    this.score = 0;
    this.panic = 0;
    this.streak = 1;
    this.buildMenu();
  }
  buildMenu(scene = pickMenuScene()) {
    this.menu = scene;
    this.night = false;
    const { fire, place, wing } = this.menu;
    if (place === "office") this.world.buildLevel(this.menu.floor, true);
    else this.world.buildLevel(0, true, wing ? generateScenarioLevel(place, wing) : undefined, false, place, siteOf(place) ? "site" : "camp");
    if (place !== "office") {
      this.fires = [];
      this.scenarioWaveActive = fire;
      // Los focos, juntos y con campistas cerca: se ve la acción de un vistazo.
      if (fire) {
        const center = this.level.spawns[Math.floor(Math.random() * this.level.spawns.length)];
        const near = [...this.level.spawns].sort((a, b) => Math.hypot(a.x - center.x, a.z - center.z) - Math.hypot(b.x - center.x, b.z - center.z)).slice(0, 5);
        near.forEach((spawn) => this.firefight.addFire(spawn, 1));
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
    this.camera3d.updateCamera(0, true);
  }

  nextFloor() {
    audio.init();
    this.controls.resetInput();
    this.panic = Math.max(0, this.panic - 30);
    this.streak = 1;
    this.lastExtinguish = -100;
    this.phase = "playing";
    this.paused = false;
    this.world.buildLevel(this.floor + 1, false);
    const intro = ERA_INTRO[this.floor];
    if (intro) this.callbacks.onToast(intro, "good");
    this.saves.checkpoint();
  }

  /**
   * Regla de derrota: tantos focos activos como marque la resistencia al calor en el piso, o 1 foco en cada una de las
   * 11 habitaciones que no son la escalera.
   */
  private allRoomsBurning(): boolean {
    if (this.demo || this.tutorial || this.scenarioId) return false;
    if (this.fires.length >= this.upgrades.skills.limit) return true;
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
    this.controls.resetInput();
    this.spraying = false;
    audio.sfx("gameover");
    buzz([80, 40, 120]);
    const coins = this.xUsed ? 0 : arcadeCoins(this.score);
    this.coins.add(coins);
    this.callbacks.onGameOver({ score: this.score, floor: this.floor, extinguished: this.extinguished, cause, advice: this.coach.advice(), coins });
    this.report.emitHud();
  }

  // ===================================================================== camera
  private resize() {
    const rect = this.container.getBoundingClientRect();
    this.viewW = Math.max(200, rect.width);
    this.viewH = Math.max(200, rect.height);
    this.renderer.setPixelRatio(this.pixelRatio);
    this.renderer.setSize(this.viewW, this.viewH, false);
    this.camera3d.updateCamera(0, true);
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
    if (this.lastShot && !this.games.warming) { const { scene, camera } = this.lastShot; withRelief(scene === this.scene, () => this.paint(scene, camera), this.bodies); }
  }
  private finish!: Finish;
  ambience: Ambience = defaultAmbience(window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0);
  inertia = new Inertia();
  carved: HeroRig | null = null;
  hasWater = false;
  private haze = new THREE.Color();
  setAmbience(prefs: Ambience) {
    this.ambience = prefs;
    showContour(prefs.contour);
    this.finish.set(prefs);
    this.carved = null;
  }
  paint(scene: THREE.Scene, camera: THREE.Camera) {
    const world = scene === this.scene;
    const open = this.place !== "tent" && this.place !== "cabin";
    this.haze.set(0xf4f1e8).multiply(this.dirLight.color).multiplyScalar(0.2 + Math.min(1, this.dirLight.intensity / 2.3) * 0.62);
    this.finish.render(scene, camera, { world, smooth: this.lit && !this.trips.elegant, earth: open && this.scenarioId === "forest" || this.trips.elegant, outdoors: open && !!(this.level.outside || this.level.wild), water: open && this.hasWater, focus: this.rig.root.position, fog: this.haze, time: performance.now() / 1000 });
  }


  /** Pisadas y altura del suelo del mapa actual. */
  surfaces: SurfaceMap | null = null;
  wild: Wildlife | null = null;
  reader: RabbitRig | null = null;
  climbView = 0;
  campFocus = 0;
  /** Altura del jugador: peldaños, bancos, canoa o torre. */
  get playerHeight(): number {
    const lift = this.climbY + (this.camp?.lift ?? 0) + (this.office?.lift ?? 0) + (this.seats.lounge?.seat ?? 0);
    return lift > 0 || this.camp?.firstPerson ? lift : this.stepY;
  }

  /** Suelo de verdad en ese punto: puentes, troncos o cero. */
  floorAt(x: number, z: number): number {
    return this.surfaces ? Math.max(this.surfaces.height(x, z), this.surfaces.log(x, z)) : 0;
  }

  /** Suelo bajo cada pie, contado desde los pies de quien camina: puentes, troncos y ladera. */
  private readonly footing = { base: 0, height: (x: number, z: number) => this.floorAt(x, z) + (this.level.relief ? liftAt(x, z) - this.footing.base : 0) };
  plant(rig: { root: THREE.Object3D; body: THREE.Object3D; footL: THREE.Object3D; footR: THREE.Object3D }) {
    this.footing.base = liftAt(rig.root.position.x, rig.root.position.z);
    plantFeet(rig, this.footing);
  }
  readonly motion = new HeroMotion(this);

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
    this.tunes.update(now);
    this.gyro?.step(dt, running && !this.talk.inDialogue && this.gyroLook);
    if (this.arcade) {
      if (running) this.games.updateArcade(dt);
      this.arcade.resize(this.viewW / this.viewH);
      this.draw(this.arcade.scene, this.arcade.camera);
      this.marks.updateOverlay(false);
      this.hudAccum += dt;
      if (running && this.hudAccum > 0.05) { this.hudAccum = 0; this.report.emitHud(); }
      this.adaptQuality(dt, running);
      return;
    }
    if (running && this.flight) {
      if (this.flight instanceof Ending) this.shows.updateEnding(this.flight, dt);
      else {
        const { time } = this.flight;
        this.flight.update(dt);
        if (this.reserve.retreat === "scene") { this.reserve.brigade?.update(dt, this.simTime); if (Math.random() < dt * 9) this.reserve.reserveKit.puff(this.player.x, 1, this.player.z, 0x5a5450, 0.3); }
        if (this.flight.kind === "home") this.homes.tickWorks(time, this.flight.time);
        if (this.flight.kind === "bus") this.bus.tick(time, this.flight.time);
        if (this.flight.done) this.skipFlight();
      }
    } else if (running) {
      if (!this.talk.inDialogue) this.elapsed += dt;
      if (this.scenarioId === "forest" && this.saves.modeEntry.ready && home.track(this.scenarioPoints)) { audio.sfx("rescue"); this.callbacks.onToast("El bosque habla de ti. Anya quiere verte en su casona.", "good"); }
      if (this.homes.ghost && !this.talk.inDialogue) this.homes.moveGhost(Math.min(dt, 0.1));
      const steps = Math.max(1, Math.ceil(dt / MAX_STEP));
      for (let i = 0; i < steps && this.phase === "playing" && !this.paused; i++) this.simulate(dt / steps);
      if (now - this.lastCheckpoint > 2000) this.saves.checkpoint();
    } else if (this.photos.snap && this.phase === "playing" && this.paused) {
      const steps = Math.max(1, Math.ceil(dt / MAX_STEP));
      for (let i = 0; i < steps; i++) this.photos.photoWalk(dt / steps);
    }
    if (this.photos.photoCall && this.photos.snap) {
      this.photos.photoCall.step(dt, this.photos.snap.eye.position);
      if (this.photos.photoCall.over) this.photos.endPose();
    }
    this.motion.animate(dt, running); this.gadgets.place(dt);
    this.bus.place();
    this.camera3d.updateCamera(dt);
    this.camera3d.updateView(running ? dt : 0);
    const view = this.camera3d.lens;
    if (view) this.light.prepareView(view);
    this.light.setHorizon(!!view);
    if (view) this.andes?.group.position.set(this.player.x, 0, this.player.z);
    if (this.warmNext) this.warmShot(view ?? this.camera);
    if (!this.games.warming) this.draw(this.scene, view ?? this.camera);
    this.marks.updateOverlay(running && !this.talk.inDialogue && !this.camp?.active && !this.flight);

    this.hudAccum += dt;
    if (running && this.hudAccum > 0.1) {
      this.hudAccum = 0;
      this.report.emitHud();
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
    this.controls.pollGamepad(dt);
    this.training.updateTutorialSpeech(dt);
    this.talk.voiceEnergy *= Math.exp(-13 * dt);
    this.actionCooldown = Math.max(0, this.actionCooldown - dt);
    if (this.talk.inDialogue) {
      this.talk.updateTalkScene(dt);
      return;
    }
    if (this.camp?.active) {
      this.updateCampLife(dt);
      return;
    }
    if (this.office?.playing) {
      this.tower.updateOfficePlay(dt);
      return;
    }
    if (this.quests.busy || this.larder.busy || this.cares.care?.busy || this.missions.trek?.busy) {
      this.guide?.end();
      this.player.vx = this.player.vz = 0;
      this.interactQueued = false;
      this.promptOptions = [];
      this.prompts.showPrompt();
      this.people.updateNpcs(dt);
      return;
    }
    if (this.sighting && !this.sighting.update(dt, !this.guide?.awe)) { this.sighting.dispose(); this.sighting = null; }
    if (this.guide && this.updateGuide(dt)) return;
    if (this.scenarioId) this.waves.updateScenario(dt);
    if (this.gameOverSent || this.phase !== "playing") return;
    this.motion.updateMovement(dt);
    const wasNearHeat = this.nearHeat;
    this.auto.update(dt);
    this.triumph.update(dt);
    this.firefight.updateCombat(dt);
    this.people.updateNpcs(dt);
    this.motion.keepApart(dt);
    this.prompts.updateInteractables(dt);
    this.updateShake(dt);
    if (this.phase !== "playing") return;

    this.training.freeFromGate();
    this.training.updateTutorialGuide(dt);
    this.training.updatePlayerFall(dt);
    this.tower.updateLinger(dt);

    // El jugador y el científico ya están en el siguiente cuarto: retoma la clase.
    if (this.tutorial && this.training.tutorialPhase === "guide" && this.training.guideHolePhase === "none") {
      const room = this.level.rooms.find(
        (r) => this.player.x >= r.x0 && this.player.x < r.x1 && this.player.z >= r.z0 && this.player.z < r.z1
      );
      if (room && room.id > this.training.tutorialRoom && room.id < TUTORIAL_STAGES.length && room.id === this.training.guideReadyRoom) {
        this.training.beginTutorialRoom(room.id);
      } else if (room && this.training.guideReadyRoom > 0 && room.id > this.training.guideReadyRoom && this.simTime - this.training.aheadNudge > 7) {
        // Se ha saltado una sala: la clase espera un cuarto más atrás.
        this.training.aheadNudge = this.simTime;
        this.training.tutorialGuideMessage = "¡Eh, te has adelantado! Vuelve a este cuarto, que aquí sigue la clase.";
        this.training.setTutorialSpeech(this.training.tutorialGuideMessage);
        this.report.emitHud();
      }
    }

    this.training.updateTutorialRescueTimers(dt);

    if (!this.demo && !this.tutorial && this.allRoomsBurning()) {
      this.endGame(this.fires.length >= this.upgrades.skills.limit ? `Demasiado calor: ${this.upgrades.skills.limit} focos a la vez. La resistencia se entrena.` : "El fuego alcanzó todas las salas de la planta.");
      return;
    }

    if (!this.tutorial && !this.scenarioId && !this.cleared && this.fires.length > 0) {
      const limit = spreadDelayForFireCount(this.fires.length);
      if (this.spreadRemaining > limit) this.spreadRemaining = limit;
      this.spreadRemaining -= dt;
      if (this.spreadRemaining <= 0) {
        if (this.fires.length >= this.upgrades.skills.limit) {
          this.panic = Math.min(100, this.panic + 16);
          this.spreadRemaining = spreadDelayForFireCount(this.fires.length);
          this.shake = Math.max(this.shake, 0.5);
          this.callbacks.onToast("¡EL FUEGO ESTÁ FUERA DE CONTROL!", "fire");
          audio.sfx("spread");
        } else {
          this.firefight.spreadFire();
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
  readonly tower = new TowerLife(this);

  /** Rato libre: el campamento sigue a lo suyo y los mandos son de la actividad. */
  /** Comentarios de naturaleza. Devuelve true mientras hace parar a mirar algo. */
  private updateGuide(dt: number): boolean {
    const guide = this.guide!;
    const { pal } = this;
    const sage = pal && pal.kind !== "fox" ? pal.npc : null;
    const input = this.motion.readInput();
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
    this.people.updateNpcs(dt);
    this.promptOptions = [];
    this.prompts.showPrompt();
    return true;
  }

  private updateCampLife(dt: number) {
    this.guide?.end();
    const camp = this.camp!;
    if (camp.seated && this.seats.mustRise) camp.finish();
    this.player.vx = this.player.vz = 0;
    this.spraying = false;
    this.nearHeat = false;
    for (const { ally } of this.helpers) if (ally.mode === "follow") ally.stop();
    if (this.interactQueued) {
      this.interactQueued = false;
      camp.tapAction();
    }
    this.people.updateNpcs(dt);
    this.promptKind = null;
    this.promptNpc = null;
    this.promptTarget = null;
    this.promptSpot = null;
    this.safeTalk = null;
    camp.update(dt, this.controls.aimInput());
    if (!camp.active) {
      this.cheer = Math.max(this.cheer, camp.takeJoy());
      this.actionCooldown = 0.45;
      this.controls.resetInput();
      this.camera3d.updateCamera(0, true);
      this.report.emitHud();
    }
  }

  activityPress(down: boolean) {
    if (this.arcade) { if (!this.paused) { this.arcade.press(down); if (!down) this.arcade.input.at = null; } return; }
    if (!this.paused && !this.talk.inDialogue) this.camp?.press(down);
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
  gyroOn = false;
  lean: Lean | null = null;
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
      else if (this.camera3d.chasing) this.viewCam.look(yaw, -pitch);
      else this.camp?.turnGaze(yaw, pitch);
    }) : null;
  }
  get gyroLook() {
    if (!this.gyro) return false;
    const by = (id: PlayId) => modeOf(id, bindings.games, this.gyroOn) === "gyro";
    if (this.arcade) return !!GAZED[this.arcade.id] && by(this.arcade.id);
    if (this.camp?.gazing) return by(this.camp.gazeId);
    return this.camera3d.chasing && this.gyroOn;
  }

  /** Botón principal en pantalla: se puede tocar o mantener. */
  activityAction(down = true) {
    if (this.arcade) { if (!this.paused || !down) this.arcade.mainButton(down); return; }
    if (this.paused && down) return;
    this.camp?.press(down);
    if (down) this.camp?.tapAction();
  }

  activityChoose(id: string) { if (this.arcade && !this.paused) { this.arcade.choose(id); this.report.emitHud(); } }

  activityLeave() {
    if (this.arcade) { if (!this.paused) { audio.sfx("click"); if (!this.arcade.exit()) this.games.closeArcade(); } return; }
    if (this.paused || !this.camp?.active) return;
    audio.sfx("click");
    this.camp.leave();
    this.actionCooldown = 0.45;
    this.report.emitHud();
  }

  /** Tocar un comentario lo completa o lo quita; nunca dispara la acción. */
  skipCaption() {
    this.arcade?.skipCaption();
    this.camp?.skipCaption();
    this.office?.skipCaption();
    this.guide?.skip();
    this.report.emitHud();
  }

  private rangerTurn = 0;
  /** Copia de lo que se veía, que se disuelve sobre el plano nuevo. */
  private ghostEl = document.createElement("canvas");
  /** El cruce con destello queda para el aro y los sueños; lo demás se funde con el plano anterior, nunca con negro. */
  runFade(flash = false) {
    if (!flash) {
      const source = this.renderer.domElement;
      const ctx = this.lastShot && !this.games.warming ? this.ghostEl.getContext("2d") : null;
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

  createCampLife(): CampLife {
    return new CampLife({
      level: this.level, builder: this.builder, mobile: this.mobile, world: this.levelGroup, scene: this.scene, audio,
      fx: this.fx, water: this.water, puffs: this.puffs, embers: this.embers, confetti: this.confetti,
      cameraDir: this.cameraDir, player: this.player,
      heroKind: () => heroInfo(this.heroId).kind,
      heroName: () => heroInfo(this.heroId).name,
      pal: () => this.guest ?? this.pal?.npc ?? this.company.buddy,
      blocked: (x, z, r) => this.blocked(x, z, r),
      bodies: () => this.seats.folkAround(this.guest ?? this.pal?.npc ?? this.company.buddy),
      neighbour: () => {
        const npc = this.seats.neighbour();
        return npc && { name: npc.name.replace(/^Conejo /, ""), talk: () => { if (this.actionCooldown === 0) { this.chats.talkTo(npc); this.report.emitHud(); } } };
      },
      fade: () => this.runFade(),
      ripple: (x, z, size) => { this.ripples.push({ x, z, y: 0.1, age: 0, size }); },
      buildTreat: (group) => this.buildTreat(group),
      vests: (on) => this.wearVests(on),
      speak: (ch, voice) => {
        this.talk.voicePitch = voice;
        this.talk.speak(ch);
        this.talk.voicePitch = 1;
      },
      talkRanger: (id, text, options) => {
        const ranger = this.rangers.find((item) => item.id === id);
        if (ranger) this.talk.openScenarioDialogue(ranger.npc, ranger.npc.name, text, options);
      },
      ask: (text, options) => this.talk.openScenarioDialogue(null, heroInfo(this.heroId).name, text, options),
      closeTalk: () => this.talk.closeScenarioDialogue(),
      // Cada torre mezcla su oficio con lo que sabe del otro secreto.
      rangerLine: (id) => {
        this.rangerTurn += 1;
        const [key, own] = id === "forest-tower" ? ["olmo", OLMO_ANYA.flatMap((line, i) => (OLMO_LOVE[i] ? [line, OLMO_LOVE[i]] : [line]))] as const : ["sabina", [...SABINA_GOSSIP, ...PERSONAL.Sabina]] as const;
        return this.rangerTurn % 3 === 0 ? this.chats.nextLine("ranger", RANGER_LINES) : this.chats.nextLine(key, own);
      },
      route: (from, to) => this.nav?.path(from, to) ?? null,
      footstep: (x, z, volume) => this.motion.footstep(x, z, volume),
      people: () => this.npcs.map((n) => ({ x: n.x, z: n.z, name: n.camperTrait === undefined ? n.name : n.name.replace(/^Conejo /, "") })),
      isNight: () => this.night,
      enterTent: (tent, sleep) => {
        const mine = tent.kind === "lodge" && tent.variant === HOME_MAIN;
        if (mine) home.from = null;
        if (mine && !home.fixed) this.homes.openShack(); else this.trips.travel("tent", tent, sleep);
      },
      arcade: (id) => this.games.playArcade(id),
      invite: (name) => this.invite(name),
      trail: { statues: () => this.quests.save.statues, best: (id) => this.quests.save.best[id], keep: (id, value) => keepBest(this.quests.save, id, value) },
      tell: (name, text) => this.camp?.comment(name, text),
      feast: { on: (item) => this.larder.laidOn(item), clear: (item) => { this.larder.clear(item); this.picnicKit.eaten(item); } },
    });
  }

  /** Tumba o levanta a un personaje, con la cabeza hacia atrás. */
  recline(root: THREE.Object3D, down: boolean, dt: number) {
    if (!down && root.rotation.x === 0) return;
    root.rotation.order = "YXZ";
    const goal = down ? -Math.PI / 2 : 0;
    root.rotation.x += (goal - root.rotation.x) * Math.min(1, dt * 7);
    if (!down && Math.abs(root.rotation.x) < 0.02) root.rotation.x = 0;
  }

  /** Trae a un vecino al lado del jugador, o lo devuelve a su sitio. */
  private invite(name: string | null) {
    const was = this.guest;
    this.guest = name ? this.npcs.find((n) => n.name === name || n.name === `Conejo ${name}`) ?? null : null;
    const npc = this.guest ?? was;
    if (!npc) return;
    this.runFade();
    const at = this.guest ? this.nav?.nearestFree(this.player.x + 1.2, this.player.z + 0.5) : { x: npc.homeX, z: npc.homeZ };
    if (at) { npc.x = at.x; npc.z = at.z; }
    npc.vx = npc.vz = 0;
    npc.y = 0;
    npc.habit?.stop();
  }
  readonly light = new SkyAndLight(this);

  stepTime = 0;

  /** Salida por escalera: el pie mira a +x y el rellano queda en -x. */
  get stairsOpen(): boolean {
    return this.cleared && !this.tutorial && !this.scenarioId && !this.demo;
  }

  private solids: SolidGrid | null = null;
  blocked(x: number, z: number, r: number) {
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
  hearing(x: number, z: number, range: number): number {
    const distance = Math.hypot(this.player.x - x, this.player.z - z);
    if (distance >= range || !clearLine(this.level.walls, this.player.x, this.player.z, x, z)) return 0;
    return (1 - distance / range) ** 1.4;
  }

  angleLerp(a: number, b: number, t: number) {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * clamp(t, 0, 1);
  }
  readonly firefight = new Firefight(this);

  getActiveColliders(): Rect[] {
    const list: Rect[] = [...this.colliders];
    for (const d of this.debris) {
      if (!d.cleared) list.push({ x: d.x, z: d.z, w: d.w, d: d.d });
    }
    return list;
  }

  isClearPath(ax: number, az: number, bx: number, bz: number, radius = 0.30) {
    const dist = Math.hypot(bx - ax, bz - az);
    const steps = Math.ceil(dist / 0.25);
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      if (this.blocked(ax + (bx - ax) * t, az + (bz - az) * t, radius)) return false;
    }
    return true;
  }

  initSafeOrbit(npc: GameNpc) {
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

  /** Gestos, saludos y comentarios de quien no tiene nada más urgente que hacer. */
  /** Aros que brillan, copas que se mecen y el tiempo cambiante del bosque antiguo. */
  animateWild(t: number, dt: number, running: boolean) {
    if (this.giants) {
      const giantsView = this.camera3d.chasing && this.viewCam.mode !== "first" ? this.tmpV2.subVectors(this.viewCam.eye.position, this.tmpV.set(this.player.x, 0.6, this.player.z)) : this.cameraDir;
      this.giants.update(dt, t, this.player, giantsView, this.sky?.wind ?? 0, !!this.camera3d.lens && giantsView === this.cameraDir, this.talk.talkFocus > 0.3 || !!this.guide?.awe, this.camera3d.watched());
    }
    this.reserve.ring.glow(t);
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
      if (i < 2) this.people.murmur(npc, this.sky!.climate.awe[i], true);
    });
  }
  startle = 0;

  /** Le pone las patas en los hombros y respiran juntos mientras se sigue jugando; el rescate cuenta al soltarlo. */
  startShake(npc: GameNpc) {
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
    this.people.rescue(npc);
    this.people.murmur(npc, line, true, Math.min(2.2, 1.1 + line.length * 0.02));
    this.report.emitHud();
  }

  poseShaken(npc: GameNpc) {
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
  animateLeaving(dt: number, t: number) {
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
        this.people.moveNpc(npc, dt);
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

  animateSwap(dt: number) {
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
  dropGestures() {
    this.waking = null;
    this.hold = null;
    for (const { npc } of this.leaving) { this.actorsGroup.remove(npc.rig.root); npc.rig.dispose(); }
    this.leaving = [];
    if (!this.swapping) return;
    for (const model of this.swapping.models) model.removeFromParent();
    this.swapping = null;
    this.rig.gear(true);
  }
  readonly prompts = new Interactions(this);

  dispose() {
    this.gyro?.dispose();
    this.lean?.dispose();
    this.pinchAbort.abort();
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("keydown", this.controls.onKeyDown);
    window.removeEventListener("keyup", this.controls.onKeyUp);
    window.removeEventListener("blur", this.controls.onBlur);
    document.removeEventListener("visibilitychange", this.controls.onVisibility);
    window.removeEventListener("pagehide", this.controls.onPageHide);
    this.disableTilt();
    this.setGyro(false);
    this.resizeObserver?.disconnect();
    this.world.clearLevel();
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
    this.games.fineBuilder?.dispose();
    this.finish.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.overlay.remove();
    this.veil.dispose();
  }
}
