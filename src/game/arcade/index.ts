import type { Arcade, ArcadeHost, ArcadeId } from "./stage";
import { FLAT, type FlatId, isFlat } from "./flat";
import { Cabinet } from "./flat/cabinet";
import { BeeHop } from "./bees";
import { BirdFlight } from "./birds";
import { BowGallery } from "./archery";
import { CanoeRace } from "./canoe";
import { AntWatch } from "./ants";
import { BirdPhoto } from "./photo";
import { CarrotHarvest } from "./carrots";
import { GrapeCatch } from "./grapes";
import { ChopShop } from "./chop";
import { CoffeeBar } from "./coffee";
import { PianoRecital } from "./piano";
import { CocoaBar, HerbalBar } from "./homeBrews";
import { KiteFlight } from "./kite";
import { RetroDesk } from "./retro";
import { RouletteTable } from "./roulette";
import { SlotMachine } from "./slots";
import { FalconFlight } from "./falcon";
import { MatchaBar } from "./matcha";
import { PingPong } from "./pingpong";
import { TennisMatch } from "./tennis";
import { StoneSkip } from "./skip";
import { SnailRace } from "./snails";
import { WaterWar } from "./water";
import { SandwichTower } from "./stack";
import { HoodScrub, LidDash, PizzaFly, RushHour, TrayWalk } from "./bistro";
import { KartRace } from "./kart";
import { KitchenFrenzy } from "./frenzy";
import { VirusMaze } from "./maze";
import { ForgeWork } from "./forge";
import { ColdAir, HeatWatch, RowCut, WireTidy } from "./netroom";
import { SortOut } from "./sort";
import { StarDraw } from "./stars";
import { MetroRide } from "./metro";
import { WindowView } from "./vista";
import { CraneRide, PerfectPour, PowderBlanket, SuitUp } from "./smelter";
import { ReefDive, SeaKayak } from "./sea";
import { OlympicPool } from "./pool";
import { SalmonRace } from "./river";
import { HideSeek } from "./seek";
import { StreamClean } from "./stream";
import { CarWash, FuelStop, SpillGuard, TireSwap, UnloadDrill } from "./station";

export type { Arcade, ArcadeHost, ArcadeId } from "./stage";
/** Los que hay que jugar con Lola o Anya al lado. */
export const GUIDED: readonly ArcadeId[] = ["snails", "birds", "bees"];
/** Los de la Gasolinera: con medalla en todos, Chispita se une al equipo. */
export const GAS_GAMES: readonly ArcadeId[] = ["fuel", "spill", "unload", "wash", "tires"];
/** El grande de cada mapa: da fichas, pero no hace falta para conseguir a nadie. */
export const BIG_GAMES: readonly ArcadeId[] = ["kart", "frenzy", "maze", "forge"];
/** Los del Restaurante: con medalla en todos se consigue a Canela. */
export const KITCHEN_GAMES: readonly ArcadeId[] = ["pans", "rush", "hood", "pizza", "tray"];
/** Los de la Fundidora: con medalla en todos se consigue a Felipe. */
export const FOUNDRY_GAMES: readonly ArcadeId[] = ["dress", "cast", "crane", "powder"];
/** Los de los alrededores: cuidar el sitio también se juega. */
export const OUT_GAMES: readonly ArcadeId[] = ["stream", "sort", "stars"];
/** Los del mar, y el traje que regala cada uno con medalla de plata. */
export const SEA_GAMES = { dive: "buzo", kayak: "remero", crossing: "nadador", olympic: "olimpico" } as const satisfies Partial<Record<ArcadeId, string>>;
/** Los del Centro de datos: con medalla en todos se consigue a Tronco. */
export const DATA_GAMES: readonly ArcadeId[] = ["wires", "breakers", "air", "thermal"];
/** Los que se miran en primera persona aceptan el giroscopio: cuánto gira cada uno por arrastre, a lo ancho y a lo alto. */
export const GAZED: Partial<Record<ArcadeId, readonly [number, number]>> = { vista: [0.95, 0.95], bow: [0.55, 0.55], ants: [0.8, 0.8], photo: [0.5, 0.5], water: [2.9, 2.1], thermal: [0.9, 0.9] };
/** Título que se lee en el telón mientras se monta la escena. */
export const ARCADE_NAMES: Record<ArcadeId, string> = {
  ...(Object.fromEntries(Object.entries(FLAT).map(([id, game]) => [id, game.name])) as Record<FlatId, string>),
  metro: "Metro", hide: "Escondidas",
  dive: "Bosque de huiros", kayak: "Travesía en kayak", crossing: "Cruce a nado", olympic: "Cien metros en piscina",
  vista: "Desde la ventana",
  dress: "Vístete para el calor", cast: "Colada perfecta", crane: "Grúa puente", powder: "Manto de polvo",
  stream: "Arroyo limpio", sort: "Cada cosa a su cubo", stars: "El cielo de Cometa", wires: "Cables en orden", breakers: "Corta la fila correcta", air: "Aire frío", thermal: "Cámara térmica",
  forge: "La forja de Fragua", maze: "Virus en la red", frenzy: "¡Comedor lleno!", kart: "Gran Premio Surtidor", pans: "¡Tapa la sartén!", rush: "Hora punta", hood: "Campana reluciente", pizza: "Pizza al vuelo", tray: "Bandeja en equilibrio",
  fuel: "Carga justa", spill: "Contén el derrame", unload: "Descarga segura", wash: "Lavado de autos", tires: "Cambio de rueda",
  bow: "Galería de arco", canoe: "Carrera de canoas", snails: "Carrera de caracoles", birds: "Vuelo de pájaros", bees: "Salto de abejas",
  carrots: "Cosecha de zanahorias", ants: "Hormigas", photo: "Foto de aves", grapes: "Lluvia de uvas", chop: "¡A cortar!", stack: "Sándwich gigante", skip: "Piedras saltarinas", kite: "Volantines", piano: "Piano", coffee: "El ritual del café", cocoa: "Chocolate de olla", herbal: "Infusión del huerto", retro: "Computador retro", roulette: "Ruleta", slots: "Tragaperras", water: "Guerra de agua", matcha: "La ceremonia del matcha", tennis: "Tenis en el prado", pingpong: "Ping-pong en la bodega", falcon: "Vuela, Felipito",
};
const GAMES: Record<Exclude<ArcadeId, FlatId>, new (host: ArcadeHost) => Arcade> = { hide: HideSeek, dive: ReefDive, kayak: SeaKayak, crossing: SalmonRace, olympic: OlympicPool, metro: MetroRide, vista: WindowView, stream: StreamClean, sort: SortOut, stars: StarDraw, dress: SuitUp, cast: PerfectPour, crane: CraneRide, powder: PowderBlanket, wires: WireTidy, breakers: RowCut, air: ColdAir, thermal: HeatWatch, forge: ForgeWork, maze: VirusMaze, frenzy: KitchenFrenzy, kart: KartRace, pans: LidDash, rush: RushHour, hood: HoodScrub, pizza: PizzaFly, tray: TrayWalk, fuel: FuelStop, spill: SpillGuard, unload: UnloadDrill, wash: CarWash, tires: TireSwap, bow: BowGallery, canoe: CanoeRace, snails: SnailRace, birds: BirdFlight, bees: BeeHop, carrots: CarrotHarvest, ants: AntWatch, photo: BirdPhoto, grapes: GrapeCatch, chop: ChopShop, stack: SandwichTower, skip: StoneSkip, kite: KiteFlight, piano: PianoRecital, coffee: CoffeeBar, cocoa: CocoaBar, herbal: HerbalBar, retro: RetroDesk, roulette: RouletteTable, slots: SlotMachine, water: WaterWar, matcha: MatchaBar, tennis: TennisMatch, pingpong: PingPong, falcon: FalconFlight };
export const openArcade = (id: ArcadeId, host: ArcadeHost): Arcade => isFlat(id) ? new Cabinet(host, id) : new GAMES[id](host);
