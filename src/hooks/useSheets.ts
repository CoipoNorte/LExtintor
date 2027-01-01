import { type RefObject, useCallback, useState } from "react";
import type { SnapCam } from "@/game/render/snapCam";
import type { GameEngine } from "@/game/engine";
import { has } from "@/game/rules/unlocks";
import type { Screen } from "@/hooks/useSound";

/** Lo que se abre encima de la partida (mapa, mochila, cámara, álbum, terrario, panel de pruebas): pausa al abrir, reanuda al cerrar. */
export function useSheets(engineRef: RefObject<GameEngine | null>, screen: Screen, setScreen: (screen: Screen) => void) {
  const [mapOpen, setMapOpen] = useState<"map" | "bag" | "camera" | "album" | false>(false);
  const [snap, setSnap] = useState<SnapCam | null>(null);
  const [debugOpen, setDebugOpen] = useState(false);
  const [terrariumOpen, setTerrariumOpen] = useState(false);

  const openSheet = useCallback((sheet: "map" | "bag") => {
    if (sheet === "bag" && !has("mochila")) return;
    // Desde la pausa se reanuda antes, para que el mapa pueda abrirse en vivo.
    if (screen === "paused") engineRef.current?.resume();
    else if (screen !== "playing") return;
    // En el Forestal en calma se mira en directo: solo se queda quieto quien juega.
    if (!engineRef.current?.openLiveMap()) engineRef.current?.pause();
    setScreen("paused");
    setMapOpen(sheet);
    if (sheet === "map") engineRef.current?.course.note({ kind: "map" });
  }, [screen]);
  const openMap = useCallback(() => openSheet("map"), [openSheet]);
  const openBag = useCallback(() => openSheet("bag"), [openSheet]);

  const openDebug = useCallback(() => {
    if (screen !== "playing") return;
    engineRef.current?.pause();
    setScreen("paused");
    setDebugOpen(true);
  }, [screen]);

  const closeDebug = useCallback(() => {
    setDebugOpen(false);
    if (screen === "paused") {
      engineRef.current?.resume();
      setScreen("playing");
    }
  }, [screen]);

  const closeTerrarium = useCallback(() => {
    setTerrariumOpen(false);
    engineRef.current?.resume();
    setScreen("playing");
  }, []);

  const closeMap = useCallback(() => {
    setMapOpen(false);
    engineRef.current?.resume();
    setScreen("playing");
  }, []);

  const openPet = useCallback(() => { closeMap(); engineRef.current?.pocketPet.open(); }, [closeMap]);
  /** De la mochila a la cámara o al álbum, y de una al otro, sin volver a la partida. */
  const takeCamera = useCallback(() => {
    const camera = engineRef.current?.photos.openCamera();
    if (!camera) return;
    setSnap(camera);
    setMapOpen("camera");
  }, []);
  const showAlbum = useCallback(() => {
    engineRef.current?.photos.closeCamera();
    setMapOpen("album");
  }, []);

  return { mapOpen, setMapOpen, snap, debugOpen, setDebugOpen, terrariumOpen, setTerrariumOpen, openMap, openBag, closeMap, openDebug, closeDebug, closeTerrarium, openPet, takeCamera, showAlbum };
}
