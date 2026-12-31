import { trustRow } from "./zoneLevel";
import { ZONE_TOKENS } from "./agenda";
import { ESTATES, estates } from "./estate";
import { home, PARTS, REP_GOAL } from "./home";
import type { ScenarioId } from "../world/scenarios";
import { CareBook } from "../sites/care";
import { siteOf } from "../sites";
import { Purse, RANKS, TOKENS, type TokenId } from "./tokens";

/** Lo que hay y lo que falta en una zona, en pocas filas. */
export interface ZoneRow { id: string; label: string; have: number; need: number; note: string; token?: TokenId }
export function zoneRows(zone: ScenarioId, purse = Purse.load(), book = CareBook.load()): { goals: ZoneRow[]; tokens: ZoneRow[] } {
  const goals: ZoneRow[] = [];
  const out = siteOf(zone)?.out;
  if (out) {
    const done = out.care.filter((s) => book.thanked.has(s.id));
    const next = out.care.find((s) => !book.thanked.has(s.id));
    goals.push({ id: "care", label: "Cuidados", have: done.length, need: out.care.length, note: next ? `Pregunta a ${next.giver}.` : `Todo cuidado. ${out.finale.who} te espera.` });
    const found = out.secrets.filter((s) => book.secrets.has(s.id));
    const secret = out.secrets.find((s) => !book.secrets.has(s.id));
    goals.push({ id: "secrets", label: "Juegos secretos", have: found.length, need: out.secrets.length, note: secret ? `Invita a pasear a ${secret.who}.` : "Ya los conoces todos." });
  }
  goals.unshift(trustRow(zone));
  if (zone === "forest") goals.push(home.stage === "wait" || home.stage === "call"
    ? { id: "rep", label: "Confianza del bosque", have: Math.min(home.rep, REP_GOAL), need: REP_GOAL, note: home.stage === "call" ? "Anya quiere verte en la casona." : "Focos y actividades suman." }
    : { id: "cabin", label: "Cabaña", have: home.stage === "home" ? PARTS.length : home.parts.size, need: PARTS.length, note: home.stage === "home" ? "Es tuya." : home.missing[0] ? `Falta ${home.missing[0].need}: ${TOKENS[home.missing[0].token].from}.` : "Todo listo para repararla." });
  for (const e of ESTATES) if (e.zone === zone) {
    const step = estates.step(e), start = estates.index(e) < 0;
    goals.push({ id: e.id, label: e.name, have: start ? estates.known(e) : estates.index(e), need: start ? e.deeds : e.steps.length, note: estates.owns(e) ? `Es tu casa, en ${e.where}.` : step ? `${step.text}${estates.ready(e) ? `: hecho. Avisa a ${e.boss}` : ""}.` : estates.known(e) >= e.deeds ? `Habla con ${e.boss}.` : `Ayuda en la zona para que ${e.boss} confíe en ti.` });
  }
  const tokens = (ZONE_TOKENS[zone] ?? []).map((token): ZoneRow => {
    const have = purse.of(token), next = RANKS[purse.rank(token)], { from, how } = TOKENS[token];
    return { id: token, token, label: from.replace(/^(el|la) /, "").replace(/^./, (c) => c.toUpperCase()), have, need: next?.at ?? have, note: !next ? "Sus dos emblemas son tuyos." : `${next.name}: ${next.opens.replace(/^./, (c) => c.toLowerCase())} ${how}` };
  });
  return { goals, tokens };
}
