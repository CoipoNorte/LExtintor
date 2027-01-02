import type { GuideCard } from "../rules/missionGuide";
/** Tipos que comparten el motor, sus sistemas y la interfaz. */
import * as THREE from "three";
import type { ActivityHud, CampSpot, CampSpotKind } from "../rules/campSpots";
import type { Ambience } from "../look/prefs";
import type { EndingHud } from "../sites/ending";
import type { Errand } from "../actors/habits";
import type { ExtinguisherType, FireType } from "../rules/extinguishers";
import type { FlightKind } from "../render/flight";
import type { HeroId, HeroKind } from "../actors/hero";
import type { MapMark } from "../world/worldMap";
import type { MapPlan } from "../world/mapPlan";
import type { MenuActor } from "../render/menuScene";
import type { OfficeSpot } from "../tower/officeLife";
import type { OptionKind } from "../dialogue/optionKinds";
import type { PortalDef, SpawnPoint, WallDef } from "../world/levelTypes";
import type { Prompt } from "../rules/interact";
import type { RabbitRig } from "../actors/npc";
import type { Rect } from "../world/geometry";
import type { RunSave } from "../save/progress";
import type { ScenarioId, ScenarioRabbitRole } from "../world/scenarios";
import type { TokenId } from "../rules/tokens";
import type { Verb } from "../actors/actions";
import type { WeatherId } from "../world/climate";
import type { WildKind } from "../world/wildPlaces";
import { FoxAlly } from "../actors/foxAlly";
import { Habit } from "../actors/habits";
import { Trade } from "../actors/trades";
import { equipFirefighter } from "../actors/hero";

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
  /** El walkie-talkie, mientras sirve de algo. */
  radio: { state: "ready" | "here" | "rest"; left: number } | null;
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

export type PromptKind = "rescue" | "debris" | "stairs" | "cheese" | "talk" | "exit" | "door" | "camp" | "office" | "quest";

export interface HudState {
  triumph: TriumphHud | null;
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
  /** Cuál, cómo y dónde de la misión en curso. */
  mission: GuideCard | null;
  /** La misión de la historia que toca aquí. */
  lesson: { id: string; n: number; total: number; title: string; text: string; /** Lo que va, si se cuenta. */ got: string | null; /** Botón que brilla. */ lit: "map" | "bag" | "pause" | null; /** Hay a dónde llevar. */ lead: boolean; /** Con el mundo ya abierto se puede dejar. */ free: boolean } | null;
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

export type FloatKind = "score" | "danger" | "info" | "clear";

export interface FloorClearInfo {
  floor: number;
  nextFloor: number;
  score: number;
  bonus: number;
  time: number;
  extinguished: number;
}

/** Algo que celebrar: misión entregada, encargo cumplido o lugar descubierto. */
export interface TriumphHud { key: number; title: string; who?: string; say?: string; coins?: number; points?: number; places?: string[]; extra?: string[] }

export interface GameOverInfo {
  score: number;
  floor: number;
  extinguished: number;
  cause: string;
  /** Qué probar la próxima vez. */
  advice?: string;
  /** Monedas ganadas con el puntaje. */
  coins?: number;
  /** «Reserva en apuros»: a cuántos se puso a salvo. */
  arcade?: "apuros";
  saved?: number;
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
  /** Se descolgó un teléfono público: elegir a quién llamar. */
  onPhone?: () => void;
}

export type NpcState = "panic" | "walk" | "safe";

export interface GameNpc {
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

export interface DebrisEntity {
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

export interface CheeseEntity {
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

/** `site`: un mapa de trabajo, sin nada de lo que solo hay en el campamento. */
export type Place = "camp" | "cabin" | "tent" | "ancient" | "site";

export interface PromptOption extends Prompt {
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

export interface Collider {
  x: number;
  z: number;
  w: number;
  d: number;
}

export interface ActiveFire {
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

export interface Puddle {
  x: number;
  z: number;
  r: number;
  target: number;
  life: number;
  seed: number;
  color: number;
}

export interface Ripple {
  x: number;
  z: number;
  y?: number;
  age: number;
  size: number;
}

export interface Scorch {
  x: number;
  z: number;
  r: number;
  seed: number;
  type: "water" | "powder" | "co2" | "foam" | "dust" | "wetChemical" | "steam";
}

/** Quién puede acompañar en el Forestal. De uno en uno. */
export type HelperKind = "fox" | "lola" | "anya";

export interface Helper { kind: HelperKind; ally: FoxAlly; npc: GameNpc; kit: ReturnType<typeof equipFirefighter> | null; accum: number }
