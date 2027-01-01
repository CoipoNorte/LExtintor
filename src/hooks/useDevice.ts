import { type RefObject, useCallback, useEffect, useState } from "react";
import type { ToastItem } from "@/components/hud/GameHud";
import type { GameEngine } from "@/game/engine";
import { bindings, type ControlBindings } from "@/game/input/controls";
import { needsMotion } from "@/game/input/gameControls";
import { loadGyro, loadTilt, saveGyro, saveTilt } from "@/game/save/storage";
import { askMotion, resumeMotion } from "@/utils/motion";

/** El aparato: si es táctil, cómo se sostiene, los márgenes y los sensores de movimiento. */
export function useDevice(engineRef: RefObject<GameEngine | null>, games: ControlBindings["games"], addToast: (message: string, kind?: ToastItem["kind"]) => void) {
  const [tiltOn, setTiltOn] = useState(false);
  const [gyroOn, setGyroOn] = useState(false);
  const [canTilt, setCanTilt] = useState(false);
  const [isTouch, setIsTouch] = useState(false);
  const [portrait, setPortrait] = useState(window.matchMedia("(orientation: portrait)").matches);
  useEffect(() => {
    const m = window.matchMedia("(orientation: portrait)");
    setPortrait(m.matches);
    const listener = () => setPortrait(m.matches);
    m.addEventListener ? m.addEventListener("change", listener) : null;
    return () => m.removeEventListener("change", listener);
  }, []);

  useEffect(() => {
    const detect = () => {
      const touchLike =
        window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
      setIsTouch(touchLike);
      bindings.touch = touchLike;
      setCanTilt(touchLike && "DeviceOrientationEvent" in window);
    };
    detect();
    window.addEventListener("resize", detect);
    return () => window.removeEventListener("resize", detect);
  }, []);

  // Se recuerda lo elegido la última vez.
  useEffect(() => {
    if (!loadGyro()) return;
    return resumeMotion(() => { engineRef.current?.play.setGyro(true); setGyroOn(true); });
  }, []);
  useEffect(() => {
    // Hay navegadores que olvidan el permiso del sensor en cada visita.
    if (needsMotion(games)) return resumeMotion(() => engineRef.current?.play.syncMotion());
  }, []);
  useEffect(() => {
    if (!loadTilt()) return;
    return resumeMotion(() => { engineRef.current?.gestures.enableTilt(); setTiltOn(true); });
  }, []);

  useEffect(() => {
    const small = window.innerWidth < 380 || window.innerHeight < 520;
    const portrait = window.matchMedia("(orientation: portrait)").matches;
    const insetTop = portrait ? (small ? 80 : 100) : (isTouch ? (small ? 112 : 132) : 128);
    const insetBottom = portrait ? (small ? 60 : 80) : (isTouch ? (small ? 168 : 218) : 218);
    const insetSide = portrait ? 8 : (isTouch ? 18 : 18);
    engineRef.current?.setInsets(insetTop, insetBottom, insetSide);
  }, [isTouch, portrait]);

  const toggleTilt = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (tiltOn) {
      engine.gestures.disableTilt();
      setTiltOn(false);
      saveTilt(false);
      addToast("Inclinación desactivada. Usa el joystick.", "info");
      return;
    }
    if (!await askMotion()) {
      addToast("Permiso denegado. El joystick sigue disponible.", "fire");
      return;
    }
    engine.gestures.enableTilt();
    setTiltOn(true);
    saveTilt(true);
    addToast("Inclinación activada. Mantén esta postura para calibrar.", "good");
  }, [tiltOn, addToast]);

  const toggleGyro = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (!gyroOn && !await askMotion()) {
      addToast("Permiso denegado. Puedes seguir arrastrando para mirar.", "fire");
      return;
    }
    engine.play.setGyro(!gyroOn);
    setGyroOn(!gyroOn);
    saveGyro(!gyroOn);
    addToast(gyroOn ? "Giroscopio desactivado." : "Giroscopio activado: en primera persona, mueve el teléfono para mirar.", gyroOn ? "info" : "good");
  }, [gyroOn, addToast]);

  const toggleTiltSafe = useCallback(() => {
    void toggleTilt();
  }, [toggleTilt]);

  return { isTouch, portrait, canTilt, tiltOn, gyroOn, toggleTiltSafe, toggleGyro };
}
