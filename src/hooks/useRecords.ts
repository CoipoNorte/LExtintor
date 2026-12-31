import { type RefObject, useCallback, useState } from "react";
import { heroInfo, type HeroId } from "@/game/actors/hero";
import type { GameEngine, GameOverInfo } from "@/game/engine";
import { clearScores, loadScenarioRecord, loadScores, saveScenarioRecord, saveScore, type ScoreEntry } from "@/game/save/storage";
import type { ScenarioId } from "@/game/world/scenarios";

/** Los récords: turnos del Edificio X, visitas a las zonas y partidas de Arcade. Con el Tipo X nada cuenta. */
export function useRecords(engineRef: RefObject<GameEngine | null>, heroRef: RefObject<HeroId>) {
  const [scores, setScores] = useState<ScoreEntry[]>(() => loadScores());
  const [isRecord, setIsRecord] = useState(false);
  const [scenarioBest, setScenarioBest] = useState<number | null>(() => loadScenarioRecord("forest")?.score ?? null);
  const showBest = useCallback((id: ScenarioId) => setScenarioBest(loadScenarioRecord(id)?.score ?? null), []);

  /** Apunta un turno. Devuelve si es la mejor marca. */
  const recordScore = useCallback((info: { score: number; floor: number; extinguished: number }) => {
    if (engineRef.current?.usedX) return false;
    const best = loadScores()[0]?.score ?? 0;
    setScores(saveScore({ score: info.score, floor: info.floor, extinguished: info.extinguished, hero: heroInfo(heroRef.current).name }));
    return info.score > best && info.score > 0;
  }, []);

  /** Apunta una partida de Arcade. Devuelve si es la mejor marca. */
  const recordArcade = useCallback((info: GameOverInfo) => {
    if (!info.arcade || engineRef.current?.usedX) return false;
    const previous = loadScenarioRecord(info.arcade)?.score ?? 0;
    saveScenarioRecord({ id: info.arcade, score: info.score, time: 0, extinguished: info.extinguished, calmed: info.saved ?? 0 });
    return info.score > previous;
  }, []);

  /** Apunta lo hecho en una zona al salir de ella. Devuelve si es la mejor marca. */
  const recordVisit = useCallback((info: GameOverInfo) => {
    if (!info.scenario || engineRef.current?.usedX) return false;
    const { id, time, calmed } = info.scenario, previous = loadScenarioRecord(id)?.score ?? 0;
    setScenarioBest(saveScenarioRecord({ id, score: info.score, time, extinguished: info.extinguished, calmed }).score);
    return info.score > previous && info.score > 0;
  }, []);

  const wipeScores = useCallback(() => { setScores(clearScores()); setIsRecord(false); }, []);
  return { scores, isRecord, setIsRecord, scenarioBest, showBest, recordScore, recordArcade, recordVisit, wipeScores };
}
