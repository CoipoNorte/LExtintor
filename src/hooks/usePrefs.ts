import { type RefObject, useCallback, useEffect, useState } from "react";
import { audio } from "@/game/audio/audio";
import type { GameEngine } from "@/game/engine";
import { applyControls, type ControlBindings, loadControls, saveControls } from "@/game/input/controls";
import { type Ambience, loadAmbience, saveAmbience } from "@/game/look/prefs";
import { loadView, saveView, type ViewMode } from "@/game/render/viewCam";
import { type HudPrefs, loadDebugMode, loadHudPrefs, loadXEnabled, loadXUnlocked, saveDebugMode, saveHudPrefs, saveXEnabled } from "@/game/save/storage";

/** Ambiente guardado o, la primera vez, el que le va a este aparato. */
export const savedAmbience = () => loadAmbience(window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0);

/** Lo que se elige en Ajustes: se guarda y llega al motor. Va después de crearlo: sus efectos ya lo encuentran. */
export function usePrefs(engineRef: RefObject<GameEngine | null>) {
  const [controls, setControls] = useState<ControlBindings>(() => loadControls());
  const [ambience, setAmbience] = useState<Ambience>(savedAmbience);
  const [hudPrefs, setHudPrefs] = useState<HudPrefs>(() => loadHudPrefs());
  const [view, setView] = useState<ViewMode>(() => loadView());
  const [debugMode, setDebugMode] = useState(() => loadDebugMode());
  const [xUnlocked, setXUnlocked] = useState(() => loadXUnlocked());
  const [xEnabled, setXEnabled] = useState(() => loadXEnabled());

  useEffect(() => { saveDebugMode(debugMode); }, [debugMode]);
  useEffect(() => { engineRef.current?.holster.setX(xUnlocked, xEnabled); saveXEnabled(xEnabled); }, [xUnlocked, xEnabled]);
  useEffect(() => { saveHudPrefs(hudPrefs); engineRef.current?.setCloseness(hudPrefs.zoom); }, [hudPrefs]);
  useEffect(() => { saveAmbience(ambience); engineRef.current?.setAmbience(ambience); }, [ambience]);
  useEffect(() => { saveView(view); engineRef.current?.camera3d.setView(view); }, [view]);
  useEffect(() => {
    applyControls(controls);
    saveControls(controls);
    engineRef.current?.setFps(controls.fps ?? 60);
    engineRef.current?.touch.setTapMode(controls.joystickMode === "tap" && controls.joystick);
    engineRef.current?.play.syncMotion();
  }, [controls]);

  const toggleDebugMode = useCallback(() => setDebugMode((prev) => !prev), []);
  const toggleXEnabled = useCallback(() => { audio.init(); setXEnabled((prev) => !prev); }, []);
  return { controls, setControls, ambience, setAmbience, hudPrefs, setHudPrefs, view, setView, debugMode, toggleDebugMode, xUnlocked, setXUnlocked, xEnabled, setXEnabled, toggleXEnabled };
}
