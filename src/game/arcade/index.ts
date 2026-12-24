import type { Arcade, ArcadeHost, ArcadeId } from "./stage";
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
import { KiteFlight } from "./kite";
import { RetroDesk } from "./retro";
import { RouletteTable } from "./roulette";
import { SlotMachine } from "./slots";
import { StoneSkip } from "./skip";
import { SnailRace } from "./snails";
import { WaterWar } from "./water";
import { SandwichTower } from "./stack";

export type { Arcade, ArcadeHost, ArcadeId } from "./stage";
/** Los que hay que jugar con Lola o Anya al lado. */
export const GUIDED: readonly ArcadeId[] = ["snails", "birds", "bees"];
/** Los que se miran en primera persona: aceptan el giroscopio. */
export const GAZED: readonly ArcadeId[] = ["bow", "ants", "photo", "water"];
/** Título que se lee en el telón mientras se monta la escena. */
export const ARCADE_NAMES: Record<ArcadeId, string> = {
  bow: "Galería de arco", canoe: "Carrera de canoas", snails: "Carrera de caracoles", birds: "Vuelo de pájaros", bees: "Salto de abejas",
  carrots: "Cosecha de zanahorias", ants: "Hormigas", photo: "Foto de aves", grapes: "Lluvia de uvas", chop: "¡A cortar!", stack: "Sándwich gigante", skip: "Piedras saltarinas", kite: "Volantines", coffee: "El café perfecto", retro: "Computador retro", roulette: "Ruleta", slots: "Tragaperras", water: "Guerra de agua",
};
const GAMES: Record<ArcadeId, new (host: ArcadeHost) => Arcade> = { bow: BowGallery, canoe: CanoeRace, snails: SnailRace, birds: BirdFlight, bees: BeeHop, carrots: CarrotHarvest, ants: AntWatch, photo: BirdPhoto, grapes: GrapeCatch, chop: ChopShop, stack: SandwichTower, skip: StoneSkip, kite: KiteFlight, coffee: CoffeeBar, retro: RetroDesk, roulette: RouletteTable, slots: SlotMachine, water: WaterWar };
export const openArcade = (id: ArcadeId, host: ArcadeHost): Arcade => new GAMES[id](host);
