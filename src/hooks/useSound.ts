import { type RefObject, useCallback, useEffect, useState } from "react";
import { audio } from "@/game/audio/audio";
import { readAloud } from "@/game/audio/readAloud";
import type { GameEngine } from "@/game/engine";
import { type AudioSettings, loadAudioSettings, loadMuted, type MusicSettings, saveAudioSettings, saveMuted } from "@/game/save/storage";

/** Pantallas de la aplicación: cada una tiene su música. */
export type Screen = "menu" | "intro" | "victory" | "playing" | "paused" | "floorclear" | "gameover";

/** Volúmenes, silencio y música. Va después de crear el motor: sus efectos ya lo encuentran. */
export function useSound(engineRef: RefObject<GameEngine | null>, screen: Screen) {
  const [muted, setMuted] = useState(() => loadMuted());
  const [music, setMusic] = useState<MusicSettings>(() => loadAudioSettings().music);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());

  useEffect(() => {
    audio.setMuted(muted);
    engineRef.current?.setMutedState(muted);
    saveMuted(muted);
  }, [muted]);

  useEffect(() => {
    audio.setMusic(music.enabled, music.volume);
    saveAudioSettings({ ...audioSettings, music });
  }, [music, audioSettings]);

  useEffect(() => {
    audio.setStepVolume(audioSettings.stepVolume);
    audio.setFireVolume(audioSettings.fireVolume);
    audio.setVoiceVolume(audioSettings.voiceVolume);
    readAloud.set(!audioSettings.humVoices, muted ? 0 : audioSettings.voiceVolume);
  }, [audioSettings, muted]);

  useEffect(() => {
    audio.setScene(
      screen === "intro" ? "playing" : screen === "victory" ? "floorclear" : screen,
    );
  }, [screen]);

  // La música empieza con la portada. Si el navegador la retiene hasta que se toque
  // la pantalla, arranca con el primer toque, sea donde sea.
  useEffect(() => {
    const wake = () => audio.init();
    wake();
    const events = ["pointerdown", "pointerup", "touchend", "click", "keydown"] as const;
    for (const name of events) window.addEventListener(name, wake, { capture: true, passive: true });
    return () => { for (const name of events) window.removeEventListener(name, wake, { capture: true }); };
  }, []);

  useEffect(() => {
    const visibility = () => audio.setForeground(!document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => {
      document.removeEventListener("visibilitychange", visibility);
      audio.setForeground(false);
    };
  }, []);

  const toggleMute = useCallback(() => {
    audio.init();
    setMuted((prev) => !prev);
  }, []);

  const toggleMusic = useCallback(() => {
    audio.init();
    setMusic((prev) => ({ ...prev, enabled: !prev.enabled }));
  }, []);

  const changeMusicVolume = useCallback((volume: number) => {
    setMusic((prev) => ({ ...prev, volume }));
  }, []);

  return { muted, music, audioSettings, setAudioSettings, toggleMute, toggleMusic, changeMusicVolume };
}
