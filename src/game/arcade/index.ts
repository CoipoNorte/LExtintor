import type { Arcade, ArcadeHost, ArcadeId } from "./stage";
import { BeeHop } from "./bees";
import { BirdFlight } from "./birds";
import { BowGallery } from "./archery";
import { CanoeRace } from "./canoe";
import { AntWatch } from "./ants";
import { BirdPhoto } from "./photo";
import { CarrotHarvest } from "./carrots";
import { SnailRace } from "./snails";

export type { Arcade, ArcadeHost, ArcadeId } from "./stage";
/** Los que hay que jugar con Lola o Anya al lado. */
export const GUIDED: readonly ArcadeId[] = ["snails", "birds", "bees"];
/** Los que se miran en primera persona: aceptan el giroscopio. */
export const GAZED: readonly ArcadeId[] = ["bow", "ants", "photo"];
const GAMES: Record<ArcadeId, new (host: ArcadeHost) => Arcade> = { bow: BowGallery, canoe: CanoeRace, snails: SnailRace, birds: BirdFlight, bees: BeeHop, carrots: CarrotHarvest, ants: AntWatch, photo: BirdPhoto };
export const openArcade = (id: ArcadeId, host: ArcadeHost): Arcade => new GAMES[id](host);
