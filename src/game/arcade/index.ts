import type { Arcade, ArcadeHost, ArcadeId } from "./stage";
import { BeeHop } from "./bees";
import { BirdFlight } from "./birds";
import { BowGallery } from "./archery";
import { CanoeRace } from "./canoe";
import { CarrotHarvest } from "./carrots";
import { SnailRace } from "./snails";

export type { Arcade, ArcadeHost, ArcadeId } from "./stage";
/** Los que hay que jugar con Lola o Anya al lado. */
export const GUIDED: readonly ArcadeId[] = ["snails", "birds", "bees"];
const GAMES: Record<ArcadeId, new (host: ArcadeHost) => Arcade> = { bow: BowGallery, canoe: CanoeRace, snails: SnailRace, birds: BirdFlight, bees: BeeHop, carrots: CarrotHarvest };
export const openArcade = (id: ArcadeId, host: ArcadeHost): Arcade => new GAMES[id](host);
