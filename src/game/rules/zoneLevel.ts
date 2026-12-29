import type { ScenarioId } from "../world/scenarios";
import { estates } from "./estate";

/**
 * Lo que una zona se atreve a pedir. Sale de la ayuda dada ahí (un foco o un
 * cuidado, uno; un juego, dos): al llegar, pocos focos y tiempo de sobra; con
 * la confianza, más a la vez y oleadas más largas. No se baja de nivel.
 */
export interface ZoneLevel { from: number; title: string; /** Focos a la vez, sobre lo normal de la zona. */ fires: number; /** Prisa de los incidentes. */ tempo: number; /** Cuántos tamaños de oleada se ofrecen. */ sizes: number; news: string }
export const ZONE_LEVELS: readonly ZoneLevel[] = [
  { from: 0, title: "Recién llegado", fires: -2, tempo: 0.6, sizes: 1, news: "" },
  { from: 8, title: "Cara conocida", fires: -1, tempo: 0.8, sizes: 2, news: "Ya te saludan por tu nombre. Las oleadas pueden ser más largas." },
  { from: 25, title: "De confianza", fires: 0, tempo: 1, sizes: 3, news: "Te guardan un lugar en la mesa. Los focos vienen de a más." },
  { from: 60, title: "De la casa", fires: 0, tempo: 1.1, sizes: 4, news: "Te piden consejo a ti. Se abren las oleadas más largas." },
  { from: 120, title: "Leyenda del barrio", fires: 1, tempo: 1.25, sizes: 4, news: "Los más chicos juegan a ser tú. Ahora viene lo difícil." },
];
/** Oleada de estreno, solo para quien recién llega. */
export const FIRST_WAVE = 5;
export const levelOf = (deeds: number) => ZONE_LEVELS.reduce((at, l, i) => (deeds >= l.from ? i : at), 0);
const deedsIn = (id: ScenarioId) => estates.deeds.get(id) ?? 0;
export const zoneLevel = (id: ScenarioId) => levelOf(deedsIn(id));
export const zoneEase = (id: ScenarioId | null): ZoneLevel => ZONE_LEVELS[id ? zoneLevel(id) : 2];
export const waveSizes = (id: ScenarioId, waves: readonly number[]): number[] => {
  const at = zoneLevel(id), open = waves.slice(0, ZONE_LEVELS[at].sizes);
  return at ? open : [FIRST_WAVE, ...open];
};
/** Juegos a paso fijo: con música, de mirar, de charla, de azar o con un reto igual para todos. */
const STEADY = new Set("piano metro vista stars photo birds coffee cocoa matcha herbal frenzy roulette slots talk19 talk33 tour pet".split(" "));
const PACES = [0.86, 0.93, 1, 1.05, 1.1] as const;
/** A qué paso corre un minijuego: despacio donde no te conocen, más vivo donde ya eres de la casa. */
export const gamePace = (game: string, zone: ScenarioId | null | undefined): number => (!zone || STEADY.has(game) ? 1 : PACES[zoneLevel(zone)]);
/** Para la agenda: cuánto falta para el siguiente nivel. */
export function trustRow(id: ScenarioId) {
  const at = zoneLevel(id), next = ZONE_LEVELS[at + 1], have = deedsIn(id);
  return { id: "trust", label: `${ZONE_LEVELS[at].title} · nivel ${at + 1}`, have: next ? have : ZONE_LEVELS[at].from, need: next?.from ?? ZONE_LEVELS[at].from, note: next ? `Focos, cuidados y juegos suman. Después: ${next.title.toLowerCase()}.` : "Aquí ya no queda nadie que no te conozca." };
}
