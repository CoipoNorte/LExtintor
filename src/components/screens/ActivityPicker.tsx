import { ARCADE_NAMES, BIG_GAMES, DATA_GAMES, FOUNDRY_GAMES, GAS_GAMES, KITCHEN_GAMES, OUT_GAMES, type ArcadeId } from "@/game/arcade";
import type { CampSpotKind } from "@/game/rules/campActivities";

/** Minijuegos con escenario propio: se abren desde donde se esté. */
export const LAND_GAMES: readonly ArcadeId[] = ["bow", "canoe", "dive", "kayak", "crossing", "olympic", "snails", "birds", "bees", "ants", "photo", "carrots", "grapes", "chop", "stack", "skip", "kite", "water", "tennis", "pingpong", "matcha", "falcon"];
export const HOUSE_GAMES: readonly ArcadeId[] = ["coffee", "retro", "roulette", "slots", ...BIG_GAMES, ...GAS_GAMES, ...KITCHEN_GAMES, ...DATA_GAMES, ...FOUNDRY_GAMES, ...OUT_GAMES];
/** Ratos libres que pasan en el propio campamento: hay que ir. */
export const CAMP_VISITS: ReadonlyArray<[CampSpotKind, string]> = [
  ["archery", "Tiro con arco"], ["fishing", "Pesca"], ["fire", "Fogata"], ["grill", "Parrilla"], ["picnic", "Pícnic"],
  ["clouds", "Mirar nubes"], ["canoe", "Canoa"], ["tower", "Mirador"],
];

export function GamePicker({ games, onPlay }: { games: readonly ArcadeId[]; onPlay: (id: ArcadeId) => void }) {
  return <div className="debug-grid">{games.map((id) => <button key={id} type="button" className="pill" onClick={() => onPlay(id)}>{ARCADE_NAMES[id]}</button>)}</div>;
}
export function VisitPicker({ onVisit }: { onVisit: (kind: CampSpotKind) => void }) {
  return <div className="debug-grid">{CAMP_VISITS.map(([kind, name]) => <button key={kind} type="button" className="pill" onClick={() => onVisit(kind)}>{name}</button>)}</div>;
}
