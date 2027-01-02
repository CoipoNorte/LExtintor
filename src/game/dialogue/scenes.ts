import { ANYA_HELLO, FOX_BYE, FOX_HELLO, GIFTS, RAID_ASK, type SceneLine } from "./actLines";
import { BEAVER_HELLO, CAPTAIN_BACK, CAPTAIN_HEAT, CHEF_HELLO, DRUM_HELLO, GOAT_HELP, GOAT_WILL, GUESTS, OWNER_HELLO } from "./cityLines";

/** Qué dice cada quien cuando la misión en curso pasa por él: misión → vecino → texto. Va antes que su menú. */
export const SCENES: Readonly<Record<string, Readonly<Record<string, SceneLine>>>> = {
  bienvenida: { Anya: ANYA_HELLO, Nickolai: FOX_HELLO }, regalos: GIFTS, ataque: { Nickolai: RAID_ASK }, alta: { Nickolai: FOX_BYE },
  informe: { "Capitana Raulí": CAPTAIN_BACK }, "gas-hola": { "Bidón": DRUM_HELLO }, "datos-hola": { Tronco: BEAVER_HELLO },
  calor: { "Capitana Raulí": CAPTAIN_HEAT }, refuerzos: { "Capitán Arrayán": GOAT_HELP }, voluntad: { "Capitán Arrayán": GOAT_WILL },
  "coc-hola": { "Juan Chonguito": OWNER_HELLO, "Bruno Osorio": CHEF_HELLO }, porquien: GUESTS,
};
