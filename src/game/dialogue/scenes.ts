import { ANYA_HELLO, FOX_BYE, FOX_HELLO, GIFTS, RAID_ASK, type SceneLine } from "./actLines";
import { BEAVER_HELLO, CAPTAIN_BACK, CAPTAIN_HEAT, CHEF_HELLO, DRUM_HELLO, GOAT_HELP, GOAT_WILL, GUESTS, OWNER_HELLO } from "./cityLines";
import { ADVICE, CAPTAIN_GREY, CAPTAIN_ROUND, DOOR_HELLO, ECO_SAD, FELIPE_HELLO, FORGE_HELLO, FORGE_MEND, GOAT_CLINIC, NEBULA_HELLO, PUDOO_HELLO, STONE_SAD } from "./ashLines";
import { CANELO_HELLO, CAPTAIN_HELMETS, CAPTAIN_RADIO, GOAT_NO, NEVADA_HELLO, RANGER_BYE, RANGER_HELLO, SMOKE_ASK } from "./rootLines";

/** Qué dice cada quien cuando la misión en curso pasa por él: misión → vecino → texto. Va antes que su menú. */
export const SCENES: Readonly<Record<string, Readonly<Record<string, SceneLine>>>> = {
  bienvenida: { Anya: ANYA_HELLO, Nickolai: FOX_HELLO }, regalos: GIFTS, ataque: { Nickolai: RAID_ASK }, alta: { Nickolai: FOX_BYE },
  informe: { "Capitana Raulí": CAPTAIN_BACK }, "gas-hola": { "Bidón": DRUM_HELLO }, "datos-hola": { Tronco: BEAVER_HELLO },
  calor: { "Capitana Raulí": CAPTAIN_HEAT }, refuerzos: { "Capitán Arrayán": GOAT_HELP }, voluntad: { "Capitán Arrayán": GOAT_WILL },
  "coc-hola": { "Juan Chonguito": OWNER_HELLO, "Bruno Osorio": CHEF_HELLO }, porquien: GUESTS,
  aviso: { "Capitana Raulí": CAPTAIN_GREY }, "fun-hola": { Felipe: FELIPE_HELLO, Fragua: FORGE_HELLO }, "lab-hola": { Bigotes: DOOR_HELLO, "Doctora Nébula": NEBULA_HELLO },
  piezas: { "Juan Pudoo": PUDOO_HELLO }, remendar: { Fragua: FORGE_MEND }, ayuda: ADVICE, "fun-animo": { Pizarra: STONE_SAD }, "lab-animo": { "Doctora Eco": ECO_SAD },
  oficina: { "Capitán Arrayán": GOAT_CLINIC }, parte: { "Capitana Raulí": CAPTAIN_ROUND },
  "res-hola": { "Pehuén": RANGER_HELLO }, "res-fuego": { Humedal: SMOKE_ASK }, "res-adios": { "Pehuén": RANGER_BYE }, "rep-hola": { "Don Canelo": CANELO_HELLO, Nevada: NEVADA_HELLO },
  cascos: { "Capitana Raulí": CAPTAIN_HELMETS }, juntos: { "Capitán Arrayán": GOAT_NO }, radio: { "Capitana Raulí": CAPTAIN_RADIO },
};
