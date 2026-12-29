/**
 * El estado de la Reserva después de perderla: dos minutos cerrada, con el
 * fuego dentro, y otros dos de replantar. Pasa aunque se esté en otro mapa.
 */
export const RESERVE_KEY = "raton-bombero:reserva:v1";
export const CLOSED = 120, REGROW = 120;
export type Season = "green" | "closed" | "regrow";
export const seasonAt = (lostAt: number, now: number): Season => {
  const s = (now - lostAt) / 1000;
  return !(lostAt > 0) || s < 0 || s >= CLOSED + REGROW ? "green" : s < CLOSED ? "closed" : "regrow";
};
let memory = 0;
export function lostAt(): number {
  try { return Number(localStorage.getItem(RESERVE_KEY)) || memory; } catch { return memory; }
}
let forced: Season | null = null;
/** «Reserva en apuros» y las pruebas la quieren de un modo concreto, sin tocar lo guardado. */
export const forceSeason = (season: Season | null) => { forced = season; };
export const reserveSeason = (now = Date.now()): Season => forced ?? seasonAt(lostAt(), now);
export function loseReserve(at = Date.now()) {
  memory = at;
  try { localStorage.setItem(RESERVE_KEY, String(at)); } catch { /* Sin guardado, vale la memoria. */ }
}
/** Segundos que faltan para que cambie lo que hay. */
export const seasonLeft = (now = Date.now()) => { const s = (now - lostAt()) / 1000; return Math.max(0, reserveSeason(now) === "closed" ? CLOSED - s : CLOSED + REGROW - s); };
