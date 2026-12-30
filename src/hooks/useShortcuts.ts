import { useEffect, useRef } from "react";
import type { HudState, LevelInfo } from "@/game/engine";
import type { ControlBindings } from "@/game/input/controls";
import type { Screen } from "./useSound";

type Act = () => void;
type Toggle = (on: false) => void;
export interface ShortcutScene {
  screen: Screen; hud: HudState; level: LevelInfo | null; controls: ControlBindings;
  mapOpen: "map" | "bag" | "camera" | "album" | false;
  savedRun: unknown; reward: unknown; duel: unknown;
  agendaOpen: boolean; debugOpen: boolean; helpOpen: boolean; heroOpen: boolean; leaving: boolean; levelsOpen: boolean; newRunOpen: boolean; recordsOpen: boolean; settingsOpen: boolean; terrariumOpen: boolean;
  closeDebug: Act; closeHero: Act; closeMap: Act; closeTerrarium: Act; continueFloor: Act; continueSavedGame: Act; openBag: Act; openMap: Act; pauseGame: Act; restartGame: Act; resumeGame: Act; setHelpOpen: Toggle; setLevelsOpen: Toggle; setNewRunOpen: Toggle; setRecordsOpen: Toggle; setSettingsOpen: Toggle; startGame: Act; toggleMute: Act;
}
/** Atajos de menús y pausa. Lee siempre la escena de ahora: no hay que volver a escuchar en cada cambio. */
export function useShortcuts(scene: ShortcutScene) {
  const now = useRef(scene);
  useEffect(() => { now.current = scene; });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const { agendaOpen, controls, debugOpen, duel, helpOpen, heroOpen, hud, leaving, level, levelsOpen, mapOpen, newRunOpen, recordsOpen, reward, savedRun, screen, settingsOpen, terrariumOpen, closeDebug, closeHero, closeMap, closeTerrarium, continueFloor, continueSavedGame, openBag, openMap, pauseGame, restartGame, resumeGame, setHelpOpen, setLevelsOpen, setNewRunOpen, setRecordsOpen, setSettingsOpen, startGame, toggleMute } = now.current;
      if (event.repeat || leaving) return;
      if (event.target instanceof HTMLInputElement) return;
      if (reward || duel) return;
      if (agendaOpen) return;
      if (settingsOpen || heroOpen || helpOpen) {
        if (event.code === "Escape") {
          setSettingsOpen(false);
          closeHero();
          setHelpOpen(false);
        }
        return;
      }
      if (newRunOpen) {
        if (event.code === "Escape") setNewRunOpen(false);
        return;
      }
      if (screen === "menu" && levelsOpen) {
        if (event.code === "Escape") setLevelsOpen(false);
        return;
      }
      if (terrariumOpen) {
        if (event.code === "Escape") { event.preventDefault(); closeTerrarium(); }
        return;
      }
      if (debugOpen) {
        if (event.code === "Escape") {
          event.preventDefault();
          closeDebug();
        }
        return;
      }
      if (mapOpen && (event.code === "Escape" || mapOpen === "bag" && event.code === "KeyI" || mapOpen === "map" && event.code === "Tab")) {
        event.preventDefault();
        closeMap();
        return;
      }
      if (event.code === "KeyI" && screen === "playing" && hud.scenario && !hud.scenario.duel && !hud.activity?.active && !Object.values(controls).includes("KeyI")) {
        if (!hud.dialogue) openBag();
        return;
      }
      if (event.code === "Tab" && screen === "playing" && (!hud.scenario || (level?.landmarks || level?.zoned) && !hud.scenario.duel)) {
        event.preventDefault();
        if (!hud.dialogue) openMap();
        return;
      }
      if (event.code === "Escape") {
        event.preventDefault();
        if (recordsOpen) {
          setRecordsOpen(false);
          return;
        }
        if (screen === "playing") pauseGame();
        else if (screen === "paused") resumeGame();
        return;
      }
      if (event.code === "KeyM") {
        toggleMute();
        return;
      }
      if (event.code === "Enter") {
        if (event.target instanceof HTMLElement && event.target.closest("button")) return;
        event.preventDefault();
        if (recordsOpen) {
          setRecordsOpen(false);
          return;
        }
        if (screen === "menu") savedRun ? continueSavedGame() : startGame();
        else if (screen === "paused") resumeGame();
        else if (screen === "floorclear") continueFloor();
        else if (screen === "gameover") restartGame();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
