import { firstSteps } from "@/game/rules/firstSteps";
import { readAloud } from "@/game/audio/readAloud";
import { chapter, reach } from "@/game/dialogue/story";
import { saveClock } from "@/game/world/dayLight";
import { loadAmbience, saveAmbience, type Ambience } from "@/game/look/prefs";
import { askMotion, resumeMotion } from "@/utils/motion";
import { needsMotion } from "@/game/input/gameControls";
import { usePadMenu } from "@/components/ui/padMenu";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  GameEngine,
  type FloorClearInfo,
  type GameOverInfo,
  type DuelResult,
  type HudState,
  type LevelInfo,
} from "@/game/engine";
import { audio } from "@/game/audio/audio";
import { useProgress } from "@/hooks/useProgress";
import { useFullscreen } from "@/hooks/useFullscreen";
import { applyControls, bindings, loadControls, saveControls, type ControlBindings } from "@/game/input/controls";
import { useInstall } from "@/pwa";
import {
  clearScores,
  loadHero,
  loadUnlockedHeroes,
  saveUnlockedHeroes,
  saveDuelTime,
  saveHero,
  loadMuted,
  loadDebugMode,
  saveDebugMode,
  loadAudioSettings,
  saveAudioSettings,
  type AudioSettings,
  type MusicSettings,
  type ScoreEntry,
  loadScores,
  loadGyro,
  loadTilt,
  loadXEnabled,
  loadXUnlocked,
  saveMuted,
  saveScore,
  saveGyro,
  saveTilt,
  saveXEnabled,
  saveXUnlocked,
  loadHudPrefs,
  saveHudPrefs,
  type HudPrefs,
  loadScenarioRecord,
  markWelcomed,
  wasWelcomed,
  saveScenarioRecord,
} from "@/game/save/storage";
import type { ScenarioId } from "@/game/world/scenarios";
import HelpModal from "@/components/screens/HelpModal";
import StartScreen from "@/components/screens/StartScreen";
import { ArcadeModal, PlacesModal } from "@/components/screens/PlacesModal";
import TriumphCard from "@/components/hud/TriumphCard";
import { found } from "@/game/rules/journey";
import { BUU_GOAL, buuPrize, countBuu } from "@/game/actors/buu";
import { HeroModal, RewardModal } from "@/components/screens/HeroModal";
import PolaroidCamera from "@/components/hud/Polaroid";
import PhotoAlbum from "@/components/screens/PhotoAlbum";
import { autoCopy, download, framed, keepBird, loadAuto, makePolaroid } from "@/game/rules/polaroids";
import type { SnapCam } from "@/game/render/snapCam";
import AgendaModal from "@/components/screens/AgendaModal";
import BackpackModal from "@/components/screens/BackpackModal";
import SettingsModal from "@/components/settings/SettingsModal";
import { loadView, saveView, type ViewMode } from "@/game/render/viewCam";
import { heroInfo, HEROES, isUnlocked, type HeroId } from "@/game/actors/hero";
import { useHeroPortraits } from "@/hooks/useHeroPortraits";
import { EndingTitle, FlightTitle, IntroCinematic, RoofFinale } from "@/components/screens/Cinematics";
import GameHud, { type ToastItem } from "@/components/hud/GameHud";
import TouchControls from "@/components/hud/TouchControls";
import DebugMenu from "@/components/settings/DebugMenu";
import TerrariumMenu from "@/components/screens/TerrariumMenu";
import {
  FloorClearOverlay,
  GameOverOverlay,
  DuelOverlay,
  PauseOverlay,
  RecordsModal,
  ConfirmNewRun,
  RouteMapOverlay,
} from "@/components/screens/Overlays";
import { TOP_FLOOR } from "@/game/tower/tower";

type Screen = "menu" | "intro" | "victory" | "playing" | "paused" | "floorclear" | "gameover";

const DEFAULT_HUD: HudState = {
  triumph: null, floor: 1,
  score: 0,
  activeFires: 3,
  initialFires: 3,
  npcTotal: 0,
  folk: null,
  lolaLeft: 0,
  picnics: [],
  goal: null,
  goalName: null, lesson: null, mission: null,
  playerFacing: 0,
  viewFacing: 0,
  people: [],
  waypoint: null,
  npcRescued: 0,
  panic: 0,
  spreadRemaining: 100,
  spreadTotal: 100,
  playerX: -1.2,
  playerZ: 0.35,
  fires: [],
  npcs: [],
  cleared: false,
  nearHeat: false,
  promptKind: null,
  promptAlt: null,
  flight: null,
  ending: null,
  nearExtinguisher: false,
  promptAt: null,
  spraying: false,
  targetLocked: false,
  streak: 1,
  hint: "APAGA LOS FOCOS",
  stairs: { x: 11.55, z: 0 },
  elapsed: 0,
  extinguisher: "ABC",
  shovel: false,
  targetType: null,
  tutorial: null,
  dialogue: null,
  promptLabel: null,
  promptCamp: null,
  activity: null,
  treat: "mouse",
  bag: [], fruit: 0, tokens: [], coins: null, xUsed: false,
  scenario: null,
};

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const timersRef = useRef<number[]>([]);

  const { savedRun, status: saveStatus, error: saveError, ready, persist } = useProgress();
  // La carga con el icono se despide cuando el menú ya se ha pintado.
  useEffect(() => {
    const cover = document.getElementById("carga");
    if (!ready || !cover) return;
    let frame = requestAnimationFrame(() => { frame = requestAnimationFrame(() => { cover.classList.add("lista"); window.setTimeout(() => cover.remove(), 500); }); });
    return () => cancelAnimationFrame(frame);
  }, [ready]);

  const [screen, setScreen] = useState<Screen>("menu");
  const [introNext, setIntroNext] = useState<"new" | "restart">("new");
  const [hud, setHud] = useState<HudState>(DEFAULT_HUD);
  const [level, setLevel] = useState<LevelInfo | null>(null);
  const [scores, setScores] = useState<ScoreEntry[]>(() => loadScores());
  const [muted, setMuted] = useState(() => loadMuted());
  const [music, setMusic] = useState<MusicSettings>(() => loadAudioSettings().music);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const [hero, setHero] = useState<HeroId>(() => loadHero());
  const [unlocked, setUnlocked] = useState<ReadonlySet<HeroId>>(() => loadUnlockedHeroes());
  const [heroOpen, setHeroOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [agendaOpen, setAgendaOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [reward, setReward] = useState<HeroId | null>(null);
  const portraits = useHeroPortraits(hero, heroOpen || !!reward);
  const [duel, setDuel] = useState<(DuelResult & { record: boolean }) | null>(null);
  const heroRef = useRef(hero);
  heroRef.current = hero;
  const [controls, setControls] = useState<ControlBindings>(() => loadControls());
  const install = useInstall();
  const { supported: fullscreenSupported, isFullscreen, toggleFullscreen } = useFullscreen();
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
  const [recordsOpen, setRecordsOpen] = useState(false);
  const [clearInfo, setClearInfo] = useState<FloorClearInfo | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [result, setResult] = useState<GameOverInfo | null>(null);
  const [isRecord, setIsRecord] = useState(false);
  const [ambience, setAmbience] = useState<Ambience>(() => loadAmbience(window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0));
  const [hudPrefs, setHudPrefs] = useState<HudPrefs>(() => loadHudPrefs());
  const [view, setView] = useState<ViewMode>(() => loadView());
  /** Mapa y mochila comparten sitio: nunca hay dos a la vez. */
  const [mapOpen, setMapOpen] = useState<"map" | "bag" | "camera" | "album" | false>(false);
  const [snap, setSnap] = useState<SnapCam | null>(null);
  const travelRef = useRef<(station: string) => void>(() => {});
  const doomRef = useRef(false);
  const [arcadeOpen, setArcadeOpen] = useState(false);
  const storyRef = useRef<(scene: "sala") => void>(() => {});
  const [newRunOpen, setNewRunOpen] = useState(false);
  const [levelsOpen, setLevelsOpen] = useState(false);
  const [debugMode, setDebugMode] = useState(() => loadDebugMode());
  const [debugOpen, setDebugOpen] = useState(false);
  const [terrariumOpen, setTerrariumOpen] = useState(false);
  const [xUnlocked, setXUnlocked] = useState(() => loadXUnlocked());
  const [xEnabled, setXEnabled] = useState(() => loadXEnabled());
  const [activeScenario, setActiveScenario] = useState<ScenarioId | null>(null);
  const [welcomed, setWelcomed] = useState(wasWelcomed);
  const welcome = useCallback(() => { markWelcomed(); setWelcomed(true); }, []);
  const [scenarioBest, setScenarioBest] = useState<number | null>(() => loadScenarioRecord("forest")?.score ?? null);
  const [newReward, setNewReward] = useState(false);
  const shortcutUsed = useRef(false);
  const inTutorial = hud.tutorial !== null;
  const [leaving, setLeaving] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const addToast = useCallback((message: string, kind: ToastItem["kind"] = "info") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-1), { id, message, kind }]);
    const timer = window.setTimeout(() => {
      setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, Math.max(2600, 1200 + message.length * 48));
    timersRef.current.push(timer);
  }, []);

  /** Desbloquea un personaje; la celebración solo sale la primera vez. */
  const unlockHero = useCallback((id: HeroId) => {
    const current = loadUnlockedHeroes();
    if (current.has(id)) return;
    current.add(id);
    saveUnlockedHeroes(current);
    setUnlocked(current);
    setReward(id);
  }, []);

  /** Apunta un turno en los récords. Con el Tipo X no cuenta. Devuelve si es la mejor marca. */
  const recordScore = useCallback((info: { score: number; floor: number; extinguished: number }) => {
    if (engineRef.current?.usedX) return false;
    const best = loadScores()[0]?.score ?? 0;
    setScores(saveScore({ score: info.score, floor: info.floor, extinguished: info.extinguished, hero: heroInfo(heroRef.current).name }));
    return info.score > best && info.score > 0;
  }, []);

  // create the engine once
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const noteVisit = (info: GameOverInfo) => {
      if (info.scenario && !engineRef.current?.usedX) {
        const record = saveScenarioRecord({
          id: info.scenario.id,
          score: info.score,
          time: info.scenario.time,
          extinguished: info.extinguished,
          calmed: info.scenario.calmed,
        });
        setScenarioBest(record.score);
      }
    };
    const engine = new GameEngine(el, {
      onCheckpoint: (snapshot) => { void persist(snapshot); },
      onAmbience: setAmbience,
      onAutoPause: () => { setScreen("paused"); },
      onHud: setHud,
      onLevel: setLevel,
      onToast: (message, kind) => addToast(message, kind),
      onPhoto: (photo) => {
        void (async () => {
          const made = await makePolaroid(photo.shot, photo);
          await keepBird(made);
          if (autoCopy && loadAuto()) download(await framed(made));
        })().catch(() => addToast("La foto no se pudo guardar en el álbum.", "info"));
      },
      onFloorClear: (info) => {
        if (chapter() === "edificio") reach("vuelta");
        setClearInfo(info);
        setResult(null);
        setScreen("floorclear");
      },
      onTutorialDone: () => {
        engineRef.current?.toMenu();
        setToasts([]);
        setRecordsOpen(false);
        setMapOpen(false);
        unlockHero("scientist");
        if (chapter() === "nuevo") { storyRef.current("sala"); return; }
        setLevelsOpen(true);
        setScreen("menu");
      },
      onDuelEnd: (result) => {
        setDuel({ ...result, record: result.won && !engineRef.current?.usedX && saveDuelTime(result.levelId, result.time) });
        if (result.won) unlockHero("fox");
      },
      onUnlock: unlockHero,
      onTerrarium: () => {
        engineRef.current?.pause();
        setScreen("paused");
        setTerrariumOpen(true);
      },
      onRabbitHole: () => {
        engineRef.current?.toMenu();
        setToasts([]);
        setRecordsOpen(false);
        setMapOpen(false);
        setDebugOpen(false);
        setResult(null);
        setClearInfo(null);
        setScreen("menu");
      },
      onBuuGone: () => {
        const seen = countBuu();
        const prize = buuPrize(seen, loadUnlockedHeroes());
        if (prize) unlockHero(prize);
        addToast(prize === "buu" ? "Sabanita quiere venir contigo." : prize === "buu-plumas" ? "Sabanita se quitó la sábana. Eso es confianza." : prize ? "Sabanita estrena una corona de flores."
          : seen < BUU_GOAL ? `Sabanita atravesó el muro… (${seen} de ${BUU_GOAL})` : "Sabanita atravesó el muro. Le gusta conversar contigo.", "good");
      },
      onTutorialFall: () => {
        engineRef.current?.toMenu();
        setToasts([]);
        setRecordsOpen(false);
        setMapOpen(false);
        setLevelsOpen(true);
        setDebugOpen(false);
        setResult(null);
        setClearInfo(null);
        setScreen("menu");
      },
      onTravel: (station, info) => {
        if (info) noteVisit(info);
        travelRef.current(station);
      },
      onScenarioExit: (info) => {
        noteVisit(info);
        engineRef.current?.toMenu();
        setActiveScenario(null);
        setToasts([]);
        setRecordsOpen(false);
        setMapOpen(false);
        setDebugOpen(false);
        setResult(null);
        setClearInfo(null);
        setScreen("menu");
        setLevelsOpen(true);
        addToast(info.cause, "good");
      },
      onGameOver: (info) => {
        if (info.arcade) {
          const id = info.arcade, previous = loadScenarioRecord(id)?.score ?? 0, fair = !engineRef.current?.usedX;
          if (fair) saveScenarioRecord({ id, score: info.score, time: 0, extinguished: info.extinguished, calmed: info.saved ?? 0 });
          setIsRecord(fair && info.score > previous); setResult(info); setRecordsOpen(false); setMapOpen(false); setScreen("gameover");
          return;
        }
        if (info.scenario) {
          if (engineRef.current?.usedX) setIsRecord(false);
          else {
            const previous = loadScenarioRecord(info.scenario.id);
            const record = saveScenarioRecord({
              id: info.scenario.id,
              score: info.score,
              time: info.scenario.time,
              extinguished: info.extinguished,
              calmed: info.scenario.calmed,
            });
            setScenarioBest(record.score);
            setIsRecord(info.score > (previous?.score ?? 0) && info.score > 0);
          }
          setResult(info);
          setRecordsOpen(false);
          setMapOpen(false);
          setScreen("gameover");
          return;
        }
        if (chapter() === "edificio") reach("vuelta");
        setIsRecord(recordScore(info));
        setResult(info);
        setScreen("gameover");
        setRecordsOpen(false);
      },
    });
    engineRef.current = engine;
    engine.setFps(controls.fps ?? 60);
    engine.touch.setTapMode(controls.joystickMode === "tap" && controls.joystick);
    engine.camera3d.setView(loadView());
    engine.setCloseness(loadHudPrefs().zoom);
    engine.setAmbience(loadAmbience(window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0));
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [addToast, persist, unlockHero, recordScore]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((timer) => clearTimeout(timer));
    };
  }, []);

  useEffect(() => {
    saveDebugMode(debugMode);
  }, [debugMode]);

  useEffect(() => {
    engineRef.current?.setX(xUnlocked, xEnabled);
    saveXEnabled(xEnabled);
  }, [xUnlocked, xEnabled]);

  useEffect(() => { saveHudPrefs(hudPrefs); engineRef.current?.setCloseness(hudPrefs.zoom); }, [hudPrefs]);
  useEffect(() => { saveAmbience(ambience); engineRef.current?.setAmbience(ambience); }, [ambience]);

  useEffect(() => {
    saveView(view);
    engineRef.current?.camera3d.setView(view);
  }, [view]);

  // Con el vestuario abierto, el fondo descansa: el dibujo es para el escaparate.
  useEffect(() => {
    if (engineRef.current) engineRef.current.suspended = heroOpen;
  }, [heroOpen]);

  useEffect(() => {
    audio.setMuted(muted);
    engineRef.current?.setMutedState(muted);
    saveMuted(muted);
  }, [muted]);

  useEffect(() => {
    applyControls(controls);
    saveControls(controls);
    engineRef.current?.setFps(controls.fps ?? 60);
    engineRef.current?.touch.setTapMode(controls.joystickMode === "tap" && controls.joystick);
    engineRef.current?.syncMotion();
  }, [controls]);

  useEffect(() => {
    saveHero(hero);
    engineRef.current?.setHero(hero);
  }, [hero]);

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
    return resumeMotion(() => { engineRef.current?.setGyro(true); setGyroOn(true); });
  }, []);
  useEffect(() => {
    // Hay navegadores que olvidan el permiso del sensor en cada visita.
    if (needsMotion(controls.games)) return resumeMotion(() => engineRef.current?.syncMotion());
  }, []);
  useEffect(() => {
    if (!loadTilt()) return;
    return resumeMotion(() => { engineRef.current?.enableTilt(); setTiltOn(true); });
  }, []);

  useEffect(() => {
    const small = window.innerWidth < 380 || window.innerHeight < 520;
    const portrait = window.matchMedia("(orientation: portrait)").matches;
    const insetTop = portrait ? (small ? 80 : 100) : (isTouch ? (small ? 112 : 132) : 128);
    const insetBottom = portrait ? (small ? 60 : 80) : (isTouch ? (small ? 168 : 218) : 218);
    const insetSide = portrait ? 8 : (isTouch ? 18 : 18);
    engineRef.current?.setInsets(insetTop, insetBottom, insetSide);
  }, [isTouch, portrait]);

  useEffect(() => {
    if (screen !== "playing") {
      engineRef.current?.controls.setVirtualInput(0, 0);
      engineRef.current?.setSprayButton(false);
      engineRef.current?.setRescueButton(false);
    }
  }, [screen]);

  const launchIntro = useCallback((next: "new" | "restart") => {
    setIntroNext(next);
    setDebugOpen(false);
    setToasts([]);
    setClearInfo(null);
    setResult(null);
    setIsRecord(false);
    setRecordsOpen(false);
    setNewRunOpen(false);
    setMapOpen(false);
    setRestoreError(null);
    setScreen("intro");
  }, []);

  const startGame = useCallback(() => {
    if (!ready) return;
    audio.init();
    engineRef.current?.setMutedState(muted);
    launchIntro("new");
  }, [muted, ready, launchIntro]);

  const finishIntro = useCallback(() => {
    setActiveScenario(null);
    engineRef.current?.startRun();
    setScreen("playing");
    addToast(
      introNext === "new" ? "PISO 01 · TRES FOCOS. ¡A ROCIAR!" : "TURNO NUEVO · PISO 01. ¡A POR TODAS!",
      introNext === "new" ? "info" : "good",
    );
  }, [introNext, addToast]);

  const requestNewGame = useCallback(() => {
    if (savedRun) setNewRunOpen(true);
    else startGame();
  }, [savedRun, startGame]);

  /** `doom`: «Reserva en apuros», del modo Arcade. */
  const startScenario = useCallback((id: ScenarioId, doom = false) => {
    if (!ready) return;
    doomRef.current = doom; setArcadeOpen(false);
    audio.init();
    engineRef.current?.setMutedState(muted);
    setToasts([]);
    setClearInfo(null);
    setResult(null);
    setIsRecord(false);
    setRecordsOpen(false);
    setNewRunOpen(false);
    setMapOpen(false);
    setLevelsOpen(false);
    setDebugOpen(false);
    setActiveScenario(id);
    setScenarioBest(loadScenarioRecord(id)?.score ?? null);
    engineRef.current?.startScenario(id, doom);
    setScreen("playing");
    if (doom) return;
    // La historia sigue sola al llegar a donde toca.
    if (id === "centro" && chapter() === "vuelta") { engineRef.current?.trips.startDebrief(); return; }
    if (id === "forest" && chapter() === "forestal") { engineRef.current?.trips.startTraining(); return; }
    addToast(id === "forest" ? "El centro es seguro: aquí no nacen focos." : "La plaza es segura: aquí no nacen focos.", "info");
  }, [ready, muted, addToast]);

  /** Edificio X en calma: revisar la red húmeda y la seca de cada piso. */
  const startVisit = useCallback(() => {
    if (!ready) return;
    setActiveScenario(null);
    audio.init();
    engineRef.current?.setMutedState(muted);
    setToasts([]);
    setClearInfo(null);
    setResult(null);
    setIsRecord(false);
    setRecordsOpen(false);
    setNewRunOpen(false);
    setMapOpen(false);
    setLevelsOpen(false);
    setDebugOpen(false);
    engineRef.current?.trips.startVisit();
    setScreen("playing");
    addToast("VISITA DE MANTENIMIENTO · Nada arde. Busca la red húmeda y la red seca.", "good");
  }, [ready, muted, addToast]);

  const startTutorial = useCallback(() => {
    if (!ready) return;
    setActiveScenario(null);
    audio.init();
    engineRef.current?.setMutedState(muted);
    setToasts([]);
    setClearInfo(null);
    setResult(null);
    setIsRecord(false);
    setRecordsOpen(false);
    setNewRunOpen(false);
    setMapOpen(false);
    setLevelsOpen(false);
    setDebugOpen(false);
    engineRef.current?.training.startTutorial();
    setScreen("playing");
  }, [ready, muted, addToast]);

  const continueSavedGame = useCallback(() => {
    if (!ready || !savedRun) return;
    audio.init();
    try {
      if (!engineRef.current?.saves.restoreRun(savedRun)) {
        setRestoreError("No se pudo recuperar este turno. Tus récords están a salvo; inicia uno nuevo.");
        return;
      }
      setClearInfo(savedRun.floorClear);
      setResult(null);
      setRecordsOpen(false);
      setMapOpen(false);
      setToasts([]);
      setRestoreError(null);
      setScreen(savedRun.phase);
      addToast(`TURNO RECUPERADO · PISO ${String(savedRun.floor).padStart(2, "0")}`, "good");
    } catch {
      setRestoreError("La partida no se pudo recuperar. Puedes iniciar un turno nuevo.");
    }
  }, [ready, savedRun, addToast]);

  useEffect(() => {
    if (!ready || !savedRun || shortcutUsed.current) return;
    if (new URLSearchParams(window.location.search).get("action") === "continue" && screen === "menu") {
      // Solo al abrir la app: si no, volver al menú reanudaría la partida otra vez.
      shortcutUsed.current = true;
      continueSavedGame();
    }
  }, [ready, savedRun, screen, continueSavedGame]);

  const restartGame = useCallback(() => {
    if (activeScenario) {
      startScenario(activeScenario, doomRef.current);
      return;
    }
    if (inTutorial) {
      startTutorial();
      return;
    }
    if (hud.visit) {
      startVisit();
      return;
    }
    audio.init();
    launchIntro("restart");
  }, [activeScenario, startScenario, inTutorial, startTutorial, hud.visit, startVisit, launchIntro]);

  storyRef.current = () => { startScenario("centro"); setToasts([]); engineRef.current?.trips.startBriefing(); };
  /** Se sale del Edificio X: la primera vez espera la capitana en la plaza. */
  const leaveTower = async () => {
    if (chapter() !== "vuelta") { void goMenu(); return; }
    const snapshot = engineRef.current?.saves.getSnapshot();
    if (snapshot) await persist(snapshot, true);
    startScenario("centro");
  };

  /** Se baja del Metro en otro mapa; en el Edificio X, se entra a trabajar. */
  travelRef.current = (station) => {
    if (station === "visita") { startVisit(); return; }
    if (station === "plaza") { const back = chapter() === "vuelta"; startScenario("centro"); if (!back) engineRef.current?.trips.arriveAtTower(); return; }
    if (station !== "edificio") { const training = station === "forest" && chapter() === "forestal"; startScenario(station as ScenarioId); engineRef.current?.trips.arriveByMetro(); if (training) engineRef.current?.trips.startTraining(); return; }
    engineRef.current?.toMenu();
    setActiveScenario(null);
    setScreen("menu");
    if (savedRun) continueSavedGame(); else startGame();
  };

  const pauseGame = useCallback(() => {
    if (screen !== "playing") return;
    engineRef.current?.pause();
    setScreen("paused");
    setRecordsOpen(false);
  }, [screen]);

  const resumeGame = useCallback(() => {
    if (screen !== "paused") return;
    setRecordsOpen(false);
    setMapOpen(false);
    engineRef.current?.resume();
    setScreen("playing");
  }, [screen]);

  const continueFloor = useCallback(() => {
    if (clearInfo && clearInfo.floor >= TOP_FLOOR) {
      const final = engineRef.current?.saves.getSnapshot();
      if (final) recordScore(final);
      engineRef.current?.toMenu();
      void persist(null, true);
      setClearInfo(null);
      setToasts([]);
      setRecordsOpen(false);
      setMapOpen(false);
      // El Tipo X se gana aquí, al ver el final, y no antes.
      setNewReward(!xUnlocked);
      setXUnlocked(true);
      saveXUnlocked(true);
      setScreen("victory");
      return;
    }
    engineRef.current?.nextFloor();
    setScreen("playing");
    const next = clearInfo?.nextFloor;
    setClearInfo(null);
    setRecordsOpen(false);
    if (next) {
      const fires = Math.min(5, 3 + Math.floor((next - 1) / 2));
      addToast(`PISO ${String(next).padStart(2, "0")} · ${fires} FOCOS. MÁS RÁPIDO.`, "info");
    }
  }, [clearInfo, addToast, persist, xUnlocked, recordScore]);

  const returnToMenu = useCallback(() => {
    engineRef.current?.toMenu();
    setActiveScenario(null);
    setDebugOpen(false);
    setScreen("menu");
    setRecordsOpen(false);
    setMapOpen(false);
    setResult(null);
    setClearInfo(null);
    setToasts([]);
    setLeaving(false);
    setDuel(null);
    setSettingsOpen(false);
  }, []);

  /** Supervivencia y tutorial: se sale al menú de Niveles, sin guardar ni tocar partidas. */
  const returnToLevels = useCallback(() => {
    returnToMenu();
    setLevelsOpen(true);
  }, [returnToMenu]);

  const goMenu = useCallback(async () => {
    if (leaving) return;
    const snapshot = engineRef.current?.saves.getSnapshot();
    setLeaving(true);
    if (snapshot && !await persist(snapshot, true)) {
      setLeaving(false);
      return;
    }
    returnToMenu();
  }, [leaving, persist, returnToMenu]);

  const retrySave = useCallback(() => {
    const snapshot = engineRef.current?.saves.getSnapshot();
    if (snapshot) void persist(snapshot, true);
  }, [persist]);

  const openSheet = useCallback((sheet: "map" | "bag") => {
    // Desde la pausa se reanuda antes, para que el mapa pueda abrirse en vivo.
    if (screen === "paused") engineRef.current?.resume();
    else if (screen !== "playing") return;
    // En el Forestal en calma se mira en directo: solo se queda quieto quien juega.
    if (!engineRef.current?.openLiveMap()) engineRef.current?.pause();
    setScreen("paused");
    setMapOpen(sheet);
    engineRef.current?.course.lessonDone(sheet);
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

  /** Panel de pruebas: abre todo el vestuario sin pasar por los premios. */
  const unlockAll = useCallback(() => {
    const all = new Set<HeroId>(HEROES.map((item) => (item.key ?? item.who) as HeroId));
    saveUnlockedHeroes(all);
    setUnlocked(all);
    setXUnlocked(true);
    engineRef.current?.debug.debugLolaMap();
  }, []);

  const toggleDebugMode = useCallback(() => setDebugMode((prev) => !prev), []);
  const toggleXEnabled = useCallback(() => {
    audio.init();
    setXEnabled((prev) => !prev);
  }, []);

  const closeMap = useCallback(() => {
    setMapOpen(false);
    engineRef.current?.resume();
    setScreen("playing");
  }, []);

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

  const handleMove = useCallback((x: number, y: number) => engineRef.current?.controls.setVirtualInput(x, y), []);
  const handleSpray = useCallback((down: boolean) => engineRef.current?.setSprayButton(down), []);
  const handleRescue = useCallback((down: boolean) => engineRef.current?.setRescueButton(down), []);

  const activityControls = useMemo(() => ({
    onPress: (down: boolean) => engineRef.current?.activityPress(down),
    onLook: (dx: number, dy: number) => engineRef.current?.activityLook(dx, dy),
    onPoint: (x: number, y: number) => engineRef.current?.activityPoint(x, y),
    onStick: (x: number, y: number) => engineRef.current?.controls.setVirtualInput(x, y),
    onAction: (down: boolean) => engineRef.current?.activityAction(down),
    onHold: (id: string, down: boolean) => engineRef.current?.activityHold(id, down),
    onLeave: () => engineRef.current?.activityLeave(),
    onChoose: (id: string) => engineRef.current?.activityChoose(id),
    onSkip: () => engineRef.current?.skipCaption(),
  }), []);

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

  const exitGame = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    window.close();
    window.setTimeout(() => {
      if (!window.closed) window.location.replace("about:blank");
    }, 200);
  }, []);

  const toggleTilt = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (tiltOn) {
      engine.disableTilt();
      setTiltOn(false);
      saveTilt(false);
      addToast("Inclinación desactivada. Usa el joystick.", "info");
      return;
    }
    if (!await askMotion()) {
      addToast("Permiso denegado. El joystick sigue disponible.", "fire");
      return;
    }
    engine.enableTilt();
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
    engine.setGyro(!gyroOn);
    setGyroOn(!gyroOn);
    saveGyro(!gyroOn);
    addToast(gyroOn ? "Giroscopio desactivado." : "Giroscopio activado: en primera persona, mueve el teléfono para mirar.", gyroOn ? "info" : "good");
  }, [gyroOn, addToast]);

  const toggleTiltSafe = useCallback(() => {
    void toggleTilt();
  }, [toggleTilt]);

  const openRecords = useCallback(() => setRecordsOpen(true), []);
  const closeRecords = useCallback(() => setRecordsOpen(false), []);
  const handleClearScores = useCallback(() => {
    setScores(clearScores());
    setIsRecord(false);
  }, []);

  usePadMenu(screen === "playing" && !hud.flight && !duel && !reward);

  // global menu / state keyboard shortcuts
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.repeat || leaving) return;
      if (event.target instanceof HTMLInputElement) return;
      if (reward || duel) return;
      if (agendaOpen) return;
      if (settingsOpen || heroOpen || helpOpen) {
        if (event.code === "Escape") {
          setSettingsOpen(false);
          setHeroOpen(false);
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
  }, [
    screen,
    recordsOpen,
    pauseGame,
    resumeGame,
    startGame,
    continueFloor,
    restartGame,
    toggleMute,
    newRunOpen,
    mapOpen,
    closeMap,
    openMap,
    openBag,
    controls,
    hud.activity,
    savedRun,
    continueSavedGame,
    leaving,
    debugOpen,
    closeDebug,
    terrariumOpen,
    closeTerrarium,
    levelsOpen,
    hud.scenario,
    hud.dialogue,
    reward,
    duel,
    settingsOpen,
    agendaOpen,
    heroOpen,
    helpOpen,
  ]);

  /** Nunca ha jugado: se empieza por el tutorial. */
  const newcomer = !welcomed && !savedRun && !scores.length && scenarioBest === null && !unlocked.has("scientist");
  return (
    <div className="scene-bg relative h-[100dvh] w-full overflow-clip text-cream">
      <div className="pointer-events-none absolute -left-24 top-1/4 h-[340px] w-[340px] rounded-full bg-fire/8 blur-[110px]" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-[280px] w-[280px] rounded-full bg-sage/8 blur-[100px]" />

      <main className="relative mx-auto flex h-full w-full max-w-[2560px] flex-col">
        <div className="grain relative flex-1 overflow-clip border-ink/35 bg-[#3f5a3c]">
          <div ref={containerRef} className="absolute inset-0" aria-hidden="true" />

          {/* atmosphere so the HUD stays legible over the diorama */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-[6] h-36 bg-gradient-to-b from-[#100b08]/55 via-[#100b08]/15 to-transparent" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[6] h-40 bg-gradient-to-t from-[#100b08]/55 via-[#100b08]/15 to-transparent" />

          {screen !== "menu" && screen !== "intro" && screen !== "victory" && !hud.flight && mapOpen !== "camera" && (
            <GameHud
              hud={hud}
              level={level}
              isTouch={isTouch}
              toasts={toasts}
              heroColor={heroInfo(hero).color}
              prefs={hudPrefs}
              layout={controls.layout[portrait ? "portrait" : "landscape"]}
              onPause={pauseGame}
              onOpenMap={openMap}
              onOpenBag={openBag}
              lesson={{
                tap: controls.joystickMode === "tap",
                onMode: (tap) => setControls((old) => ({ ...old, joystick: true, joystickMode: tap ? "tap" : "free" })),
                onLead: () => engineRef.current?.course.leadLesson(), onGuide: () => engineRef.current?.signpost.lead(),
                onStop: () => { firstSteps.stop(); addToast("Curso guardado. Está en Pausa, Ayuda.", "info"); },
              }}
              fullscreenSupported={fullscreenSupported}
              isFullscreen={isFullscreen}
              onToggleFullscreen={() => void toggleFullscreen()}
              debugMode={debugMode}
              onOpenDebug={openDebug}
              onDialogueAdvance={() => engineRef.current?.talk.advanceDialogue()}
              onDialogueChoose={(id) => engineRef.current?.chats.chooseDialogue(id)}
              activity={activityControls}
            />
          )}

          {screen === "playing" && isTouch && !hud.flight && !hud.dialogue && !hud.activity?.active && !duel && (
            <TouchControls
              opacity={hudPrefs.padOpacity}
              onMove={handleMove}
              onSpray={handleSpray}
              onRescue={handleRescue}
              nearExtinguisher={hud.nearExtinguisher}
              extinguisher={hud.extinguisher}
              shovel={hud.shovel}
              nearHeat={hud.nearHeat}
              promptKind={hud.promptKind}
              promptLabel={hud.promptLabel}
              promptCamp={hud.promptCamp}
              promptAlt={hud.promptAlt}
              onSwap={() => engineRef.current?.prompts.swapPrompt()}
              treat={hud.treat}
              joystickEnabled={controls.joystick}
              joystickSide={controls.joystickSide}
              joystickMode={controls.joystickMode}
              layout={controls.layout[portrait ? "portrait" : "landscape"]}
            />
          )}

          {screen === "playing" && saveStatus === "error" && (
            <button type="button" onClick={pauseGame} className="save-warning">
              Guardado no disponible. Toca para reintentar.
            </button>
          )}

          {screen === "menu" && (
            <StartScreen
              best={scores[0]?.score ?? null}
              onAdventure={() => { if (newcomer) { welcome(); startTutorial(); } else if (found("centro")) setLevelsOpen(true); else storyRef.current("sala"); }}
              onArcade={() => setArcadeOpen(true)}
              onRecords={openRecords}
              onHero={() => setHeroOpen(true)}
              onSettings={() => setSettingsOpen(true)}
              onHelp={() => setHelpOpen(true)}
              savedRun={savedRun}
              saveStatus={saveStatus}
              saveError={restoreError ?? saveError}
              ready={ready}
              hero={heroInfo(hero)}
              portrait={portraits?.[hero]}
              onExit={exitGame}
              firstTime={newcomer}
              onTutorial={() => { welcome(); startTutorial(); }}
              onDismiss={welcome}
            />
          )}

          {screen === "playing" && hud.triumph && <TriumphCard win={hud.triumph} onSkip={() => engineRef.current?.triumph.skip()} />}
          {screen === "playing" && hud.ending && <EndingTitle {...hud.ending} onNext={() => engineRef.current?.shows.nextScene()} onSkip={() => engineRef.current?.skipFlight()} />}
          {screen === "playing" && hud.flight && hud.flight !== "ending" && <FlightTitle kind={hud.flight} onSkip={() => engineRef.current?.skipFlight()} />}

          {screen === "intro" && (
            <IntroCinematic hero={hero} onDone={finishIntro} />
          )}

          {screen === "victory" && (
            <RoofFinale hero={hero} newReward={newReward} onRestart={restartGame} onMenu={leaveTower} />
          )}

          {screen === "paused" && !recordsOpen && !mapOpen && !debugOpen && !terrariumOpen && !settingsOpen && !agendaOpen && (
            <PauseOverlay
              hud={hud}
              onResume={resumeGame}
              onRestart={restartGame}
              onMenu={activeScenario || inTutorial || hud.visit ? returnToLevels : goMenu}
              onRecords={openRecords}
              onSettings={() => setSettingsOpen(true)}
              onHelp={() => setHelpOpen(true)}
              onAgenda={() => { setAgendaOpen(true); engineRef.current?.course.lessonDone("agenda"); }}
              onBag={hud.scenario && !hud.scenario.duel ? openBag : undefined}
              onMap={openMap}
              saveStatus={saveStatus}
              saveError={saveError}
              onRetrySave={retrySave}
              onExitWithoutSaving={activeScenario || inTutorial || hud.visit ? returnToLevels : returnToMenu}
              leaving={leaving}
            />
          )}

          {screen === "floorclear" && clearInfo && !recordsOpen && (
            <FloorClearOverlay info={clearInfo} onContinue={continueFloor} onMenu={leaveTower}
              saveStatus={saveStatus} saveError={saveError} leaving={leaving}
              onExitWithoutSaving={returnToMenu} />
          )}

          {screen === "gameover" && result && !recordsOpen && (
            <GameOverOverlay
              result={result}
              scores={scores}
              isRecord={isRecord}
              usedX={hud.xUsed}
              onRestart={restartGame}
              onMenu={result.arcade ? () => { returnToMenu(); setArcadeOpen(true); } : activeScenario ? returnToLevels : leaveTower}
              onRecords={openRecords}
            />
          )}

          {recordsOpen && (
            <RecordsModal scores={scores} onClose={closeRecords} onClear={handleClearScores} />
          )}

          {mapOpen === "bag" && <BackpackModal hud={hud} engine={engineRef.current} onClose={closeMap} onCamera={takeCamera} onAlbum={showAlbum} />}
          {mapOpen === "camera" && snap && <PolaroidCamera camera={snap} shoot={() => engineRef.current?.photos.shootCamera() ?? null} onMove={handleMove} onPose={() => engineRef.current?.photos.callPose() ?? 0} onAlbum={showAlbum} onClose={closeMap} />}
          {mapOpen === "album" && <PhotoAlbum onClose={closeMap} onCamera={takeCamera} />}
          {mapOpen === "map" && <RouteMapOverlay hud={hud} level={level} heroColor={heroInfo(hero).color} onClose={closeMap} onPicnic={(id) => engineRef.current?.togglePicnic(id)} onGuide={(spot) => engineRef.current?.setWaypoint(spot)} />}

          {terrariumOpen && (
            <TerrariumMenu
              onClose={closeTerrarium}
              onPlay={(id) => { closeTerrarium(); engineRef.current?.games.openGame(id); }}
              onVisit={(kind) => { closeTerrarium(); engineRef.current?.games.visitSpot(kind); }}
            />
          )}

          {debugOpen && (
            <DebugMenu
              engine={engineRef.current}
              hud={hud}
              xUnlocked={xUnlocked}
              onClose={closeDebug}
              onFloor={(floor) => {
                if (engineRef.current?.debug.debugJumpToFloor(floor)) addToast(`DEBUG · PISO ${String(floor).padStart(2, "0")}`, "good");
              }}
              onTime={(seconds) => engineRef.current?.debug.debugSetTime(seconds)}
              onExtinguisher={(type) => {
                if (type === "X" && !xEnabled) {
                  setXEnabled(true);
                  engineRef.current?.setX(true, true);
                }
                engineRef.current?.setExtinguisher(type);
              }}
              onSpawnFire={(type) => engineRef.current?.debug.debugSpawnFire(type) ?? { ok: false, message: "El juego aún no está listo." }}
              onWave={(size) => { engineRef.current?.debug.debugStartWave(size); closeDebug(); }}
              onDuel={(id) => { engineRef.current?.debug.debugStartDuel(id); closeDebug(); }}
              hero={hero}
              onHero={(id) => setHero(id)}
              allUnlocked={xUnlocked && HEROES.every((item) => isUnlocked(item, unlocked))}
              onUnlockAll={unlockAll}
              onTokens={() => engineRef.current?.debug.debugTokens(20)}
              onCalm={(people) => engineRef.current?.debug.debugCalm(people)}
              onNight={() => { engineRef.current?.debug.debugNight(); closeDebug(); }}
              onScenario={(id) => { closeDebug(); startScenario(id); }}
              wings={engineRef.current?.debug.debugWings ?? []}
              onWing={(id) => { closeDebug(); engineRef.current?.debug.debugWing(id); }}
              onTravel={(place) => { closeDebug(); engineRef.current?.debug.debugTravel(place); }}
              onPlay={(id) => { closeDebug(); engineRef.current?.games.openGame(id); }}
              onVisit={(kind) => { closeDebug(); engineRef.current?.games.visitSpot(kind); }}
            />
          )}

          {duel && !reward && (
            <DuelOverlay
              result={duel}
              onRematch={() => { setDuel(null); engineRef.current?.duels.rematch(duel.levelId); }}
              onContinue={() => { setDuel(null); engineRef.current?.continueCamp(); }}
            />
          )}
          {agendaOpen && <AgendaModal zone={activeScenario} onQuiz={() => engineRef.current?.shops.jot({ kind: "quiz" })} onClose={() => setAgendaOpen(false)} />}
          {settingsOpen && (
            <SettingsModal
              muted={muted}
              onToggleMute={toggleMute}
              music={music}
              onToggleMusic={toggleMusic}
              onMusicVolume={changeMusicVolume}
              audioSettings={audioSettings}
              onAudioSettingsChange={setAudioSettings}
              fullscreenSupported={fullscreenSupported}
              isFullscreen={isFullscreen}
              onToggleFullscreen={() => void toggleFullscreen()}
              xUnlocked={xUnlocked}
              xEnabled={xEnabled}
              onToggleXEnabled={toggleXEnabled}
              debugMode={debugMode}
              onToggleDebug={toggleDebugMode}
              hudPrefs={hudPrefs}
              onHudPrefs={setHudPrefs}
              ambience={ambience}
              onAmbience={setAmbience}
              onSky={(mode) => { if (engineRef.current) engineRef.current.light.setSkyClock(mode); else saveClock(mode); }}
              view={view}
              onView={setView}
              controls={{ controls, tiltOn, canTilt, onChange: setControls, onToggleTilt: toggleTiltSafe, gyroOn, onToggleGyro: () => void toggleGyro() }}
              orientation={portrait ? "portrait" : "landscape"}
              onClose={() => setSettingsOpen(false)}
            />
          )}
          {heroOpen && (
            <HeroModal value={hero} unlocked={unlocked} portraits={portraits} onChange={setHero} onClose={() => setHeroOpen(false)} />
          )}
          {helpOpen && <HelpModal install={install} place={screen === "menu" ? undefined : inTutorial ? "tutorial" : hud.scenario ? "zone" : "tower"} onSteps={hud.scenario ? () => { firstSteps.restart(); setHelpOpen(false); resumeGame(); } : undefined} onClose={() => setHelpOpen(false)} />}

          {newRunOpen && <ConfirmNewRun onConfirm={startGame} onClose={() => setNewRunOpen(false)} />}

        </div>
      </main>

      {screen === "menu" && levelsOpen && !reward && (
        <PlacesModal onClose={() => setLevelsOpen(false)} onScenario={startScenario} />
      )}
      {screen === "menu" && arcadeOpen && !reward && (
        <ArcadeModal savedRun={savedRun} best={scores[0]?.score ?? null} onClose={() => setArcadeOpen(false)} onContinue={continueSavedGame} onTower={requestNewGame} onDoom={() => startScenario("reserva", true)} onTutorial={startTutorial} />
      )}
      {reward && screen !== "playing" && screen !== "intro" && (
        <RewardModal
          id={reward}
          portrait={portraits?.[reward]}
          onClose={() => setReward(null)}
          onUse={() => {
            setHero(reward);
            setReward(null);
          }}
        />
      )}
    </div>
  );
}