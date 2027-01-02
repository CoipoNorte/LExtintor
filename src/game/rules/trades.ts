import { BRANCHES, type Branch, type Skills } from "./skills";
import { TOKEN_IDS, TOKENS, tokensOf, type Purse, type TokenId } from "./tokens";

/**
 * Los oficios: qué enseña cada vecino. El primer emblema deja probar los dos
 * primeros niveles de su rama; el de oficio, llegar al final. Lo que ya se
 * compró a un vecino («Savia nueva», «Ojo de chef»…) sigue valiendo aparte.
 */
export type Trade = Branch | "fire" | "stamina" | "trade";
export const TRADES: Readonly<Record<Trade, { label: string; note: string }>> = {
  garden: { label: "Jardinería", note: "El riego cunde más y los frutales descansan menos." },
  relic: { label: "Arqueología", note: "Más suerte al cavar." },
  photo: { label: "Fotografía", note: "Los animales se asustan menos cuando te acercas." },
  calm: { label: "Calmar", note: "Cada vecino calmado da más tiempo, y se le calma desde más lejos." },
  bag: { label: "Mochila", note: "Cabe una cosa más por nivel." },
  fire: { label: "Tipo de foco", note: "Su truco frena los focos de su zona." },
  stamina: { label: "Aguante", note: "Su truco te da más aire: tiempo, paso o pulso." },
  trade: { label: "Comercio", note: "Su tarjeta hace que te paguen más monedas." },
};
export const TRADE_OF: Readonly<Record<TokenId, Trade>> = {
  rosa: "garden", zanahoria: "garden", manzana: "garden", cupon: "garden", cobre: "relic", campanita: "relic", tornillo: "relic", sello: "relic",
  caracol: "photo", entrada: "photo", pinon: "photo", perla: "photo", mariquita: "calm", venda: "calm", almohada: "calm", estrella: "calm", casco: "calm",
  olla: "bag", clavo: "bag", grulla: "bag", tapa: "fire", gorro: "fire", chip: "fire", lingote: "fire",
  araucaria: "stamina", volantin: "stamina", pesa: "stamina", silbato: "stamina", escudo: "stamina",
  uva: "trade", grano: "trade", quesito: "trade", burbuja: "trade", gema: "trade", circuito: "trade", ficha: "trade", llave: "trade", volante: "trade",
  pixel: "trade", cucurucho: "trade", aji: "trade", probeta: "trade", gota: "trade", lata: "trade", corchea: "trade",
};
export const isBranch = (trade: Trade): trade is Branch => (BRANCHES as readonly string[]).includes(trade);
/** La rama que enseña un vecino y con qué emblema, si enseña alguna. */
export function branchOf(name: string): { branch: Branch; token: TokenId } | null {
  for (const { id } of tokensOf(name)) { const trade = TRADE_OF[id]; if (isBranch(trade)) return { branch: trade, token: id }; }
  return null;
}
/** Quién enseña una rama: primero, el de más confianza. */
export const teachersOf = (branch: Branch, purse: Purse) => TOKEN_IDS.filter((id) => TRADE_OF[id] === branch).sort((a, b) => purse.of(b) - purse.of(a)).map((id) => TOKENS[id]);

// Lo que da cada rama, ya en las unidades del juego.
/** Segundos de más por cada vecino calmado. */
export const calmTime = (skills: Skills) => Math.round(skills.branch("calm") * 0.5);
/** Por cuánto se multiplica la distancia a la que se calma. */
export const calmReach = (skills: Skills) => 1 + skills.branch("calm") * 0.03;
/** Por cuánto se multiplica el susto de los animales. */
export const photoHush = (skills: Skills) => 1 - skills.branch("photo") * 0.04;
export const gardenPour = (skills: Skills) => 1 + skills.branch("garden") * 0.08;
export const gardenRest = (skills: Skills) => 1 - skills.branch("garden") * 0.04;
/** Suerte de más al cavar. */
export const relicLuck = (skills: Skills) => skills.branch("relic") * 0.02;
export const bagRoom = (skills: Skills) => skills.branch("bag");

const pct = (n: number) => `${Math.round(n * 100)}\u00a0%`;
/** Qué se nota con ese nivel, para decirlo antes de pagarlo. */
export function branchEffect(id: Branch, level: number): string {
  if (id === "calm") return `+${Math.round(level * 0.5)} s por vecino calmado y ${pct(level * 0.03)} más de alcance`;
  if (id === "photo") return `los animales se asustan un ${pct(level * 0.04)} menos`;
  if (id === "garden") return `riegas un ${pct(level * 0.08)} más y los árboles descansan un ${pct(level * 0.04)} menos`;
  if (id === "relic") return `+${pct(level * 0.02)} de suerte al cavar`;
  return level === 1 ? "cabe una cosa más" : `caben ${level} cosas más`;
}
