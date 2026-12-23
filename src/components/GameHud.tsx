import { usePeel } from "./peel";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import { bindings, keyLabel, type LayoutProfile } from "@/game/controls";
import type { DuelHud, HudState, LevelInfo } from "@/game/engine";
import type { HudPrefs } from "@/game/storage";
import { EXTINGUISHER_NAMES, EXTINGUISHER_VISUALS } from "@/game/extinguishers";
import ActivityLayer, { Caption, type ActivityControls } from "./ActivityLayer";
import DialogueBox from "./DialogueBox";
import Minimap from "./Minimap";
import { BugIcon, ClockIcon, ExitFullscreenIcon, FlameIcon, FoxIcon, FullscreenIcon, GoalIcon, PauseIcon, RabbitIcon, StairsIcon, MapIcon } from "./Icons";

export interface ToastItem {
  id: number;
  message: string;
  kind: "fire" | "good" | "info";
}

interface GameHudProps {
  hud: HudState;
  level: LevelInfo | null;
  isTouch: boolean;
  toasts: ToastItem[];
  layout: LayoutProfile;
  heroColor: string;
  prefs: HudPrefs;
  onPause: () => void;
  onOpenMap: () => void;
  fullscreenSupported: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  debugMode: boolean;
  onOpenDebug: () => void;
  onDialogueAdvance: () => void;
  onDialogueChoose: (id: string) => void;
  activity: ActivityControls;
}

const pad = (value: number) => String(value).padStart(2, "0");

/** Los avisos antiguos llegan en mayúsculas: se leen mejor como una frase. */
function sentence(text: string) {
  if (text !== text.toUpperCase() || !/[A-ZÁÉÍÓÚÑ]{4}/.test(text)) return text;
  return text.toLowerCase()
    .replace(/(^|[.!?·]\s*|¡|¿)([a-záéíóúñ])/g, (_, lead: string, letter: string) => lead + letter.toUpperCase())
    .replace(/\b(abc|bc|co2)\b/gi, (code) => code.toUpperCase());
}

/** Aviso que se pega arriba y se despega al caducar. */
function Note({ children, className, sound = 0 }: { children: ReactNode; className?: string; sound?: number }) {
  const ref = usePeel<HTMLParagraphElement>({ sound, pop: 0 });
  return <p ref={ref} className={className}>{children}</p>;
}

/** Qué hará el botón de acción ahora mismo. */
export function promptText(hud: HudState): string | null {
  const name = hud.promptLabel?.replace(/^Conejo /, "");
  switch (hud.promptKind) {
    case "rescue": return name ? `Calmar a ${name}` : "Calmar";
    case "talk": return name ? `Hablar con ${name}` : "Hablar";
    case "stairs": return hud.tutorial ? "Salir por la puerta" : "Subir la escalera";
    case "debris": return "Mantén para apartar";
    case "cheese": return "Comer";
    case "camp": case "office": case "quest": return hud.promptLabel;
    case "exit": return "Salir del campamento";
    case "door": return hud.scenario?.wild || hud.promptLabel === "Cruzar el arroyo" ? hud.promptLabel : hud.promptLabel === "Salir" ? hud.scenario?.tent ? "Salir de la carpa" : "Salir de la casona" : "Entrar en la casona";
    default: return hud.nearExtinguisher ? "Cambiar de extintor" : null;
  }
}

/** El objetivo se lee un momento y se encoge en un icono; al tocarlo, vuelve. */
function useFleeting(text: string | null, complete: boolean): [shown: string | null, reopen: () => void] {
  const [gone, setGone] = useState<string | null>(null);
  // La cuenta atrás de una oleada no debe volver a abrir el mensaje.
  const key = text?.replace(/\d+/g, "#") ?? null;
  const [again, setAgain] = useState(0);
  useEffect(() => {
    if (!key || !complete) return;
    const timer = window.setTimeout(() => setGone(key), 3200 + key.length * 35);
    return () => window.clearTimeout(timer);
  }, [key, complete, again]);
  return [!complete || key !== gone ? text : null, () => { setGone(null); setAgain((n) => n + 1); }];
}

/** El puntaje solo asoma cuando cambia; fijo, únicamente en la pausa. */
function ScoreFlash({ value }: { value: number }) {
  const last = useRef(value);
  const [gain, setGain] = useState(0);
  useEffect(() => {
    const change = value - last.current;
    last.current = value;
    if (change <= 0) return;
    setGain((old) => old + change);
    const timer = window.setTimeout(() => setGain(0), 1900);
    return () => window.clearTimeout(timer);
  }, [value]);
  return gain > 0 ? <span key={value} className="hud-score" aria-label={`Puntos: ${value}`}>{value.toLocaleString("es")}</span> : null;
}

/** Una frase corta con lo siguiente que hay que hacer. */
export function objective(hud: HudState): string | null {
  const { tutorial, scenario } = hud;
  if (tutorial) return tutorial.message.slice(0, tutorial.revealed);
  if (scenario) {
    if (scenario.tent) return scenario.tent === "Carpa de Flora" ? "Habla con Flora o mira la mesa del fondo." : /^(Bodega|Cocina)/.test(scenario.tent) ? "Curiosea y charla. La salida está en la alfombrilla." : "Curiosea un poco. La salida está en la lona.";
    if (scenario.indoors) return "Habla con Anya, la Líder Campista.";
    if (scenario.wild) return scenario.wild === "trail" ? scenario.quest ?? "Pasea sin prisa. Al este, la carpa de Flora; al oeste, los juegos." : "Mira, escucha y respira.";
    if (scenario.duel) return null;
    if (scenario.timedOut) return "Los conejos bomberos están apagando lo que quedó.";
    if (scenario.waveActive) return scenario.remaining > 0 ? `Faltan ${scenario.remaining} focos por salir.` : "¡Últimos focos de la oleada!";
    if (scenario.quest) return scenario.quest;
    return scenario.wave === 0 ? "Habla con el Conejo Instructor para empezar una oleada." : null;
  }
  if (hud.cleared) return "¡Piso despejado! Busca la escalera.";
  return null;
}

function DuelScore({ duel }: { duel: DuelHud }) {
  const rows = [{ name: "Tú", side: duel.me, tone: "#3f7f4c" }, { name: duel.rival, side: duel.them, tone: "#c9562e" }];
  return (
    <div className="hud-bar hud-duel" aria-label="Marcador del desafío">
      {rows.map(({ name, side, tone }) => (
        <div key={name}>
          <b style={{ color: tone }}>{name}</b>
          <span><FlameIcon className="h-3.5 w-3.5 text-fire" />{Math.min(side.fires, duel.fires)}/{duel.fires}</span>
          <span><RabbitIcon className="h-3.5 w-3.5 text-moss" />{Math.min(side.rabbits, duel.rabbits)}/{duel.rabbits}</span>
        </div>
      ))}
    </div>
  );
}

export default function GameHud({
  hud, level, isTouch, toasts, layout, heroColor, prefs, onPause, onOpenMap, fullscreenSupported, isFullscreen, onToggleFullscreen,
  debugMode, onOpenDebug, onDialogueAdvance, onDialogueChoose, activity,
}: GameHudProps) {
  const goalText = objective(hud);
  const [goal, reopenGoal] = useFleeting(goalText, !hud.tutorial || hud.tutorial.revealed >= hud.tutorial.message.length);
  if (hud.dialogue) return <DialogueBox dialogue={hud.dialogue} onAdvance={onDialogueAdvance} onChoose={onDialogueChoose} onPause={onPause} />;

  if (hud.activity?.active) return <ActivityLayer activity={hud.activity} isTouch={isTouch} controls={activity} onPause={onPause} />;

  const { tutorial, scenario } = hud;
  const danger = hud.nearHeat;
  const visual = EXTINGUISHER_VISUALS[hud.extinguisher];
  const seconds = Math.max(0, Math.ceil(hud.spreadRemaining));
  const prompt = isTouch ? null : promptText(hud);

  const toast = toasts.at(-1);
  let clock: ReactNode = `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`;
  let hurry = seconds <= 15;
  if (tutorial || hud.cleared) {
    clock = null;
    hurry = false;
  } else if (scenario) {
    clock = scenario.waveActive ? `${Math.ceil(Math.max(0, scenario.time))} s` : null;
    hurry = scenario.waveActive && !scenario.duel && scenario.time <= 5;
  }

  const mapWidth = `min(45vw, calc(clamp(112px, 15vw, 140px) * ${(layout.minimapScale * prefs.mapSize).toFixed(3)}))`;
  const buttons = (
    <div className="hud-buttons">
      {debugMode && (
        <button type="button" className="hud-btn" onClick={onOpenDebug} aria-label="Abrir menú debug"><BugIcon className="h-3.5 w-3.5" /></button>
      )}
      {fullscreenSupported && (
        <button type="button" className="hud-btn" onClick={onToggleFullscreen} aria-label={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}>
          {isFullscreen ? <ExitFullscreenIcon className="h-3.5 w-3.5" /> : <FullscreenIcon className="h-3.5 w-3.5" />}
        </button>
      )}
      {scenario && !scenario.duel && level?.landmarks && (
        <button type="button" className="hud-btn" onClick={onOpenMap} aria-label="Abrir mapa" title="Abrir mapa (Tab)"><MapIcon className="h-3.5 w-3.5" /></button>
      )}
      <button type="button" className="hud-btn" onClick={onPause} aria-label="Pausa" title="Pausa (Esc)"><PauseIcon className="h-3.5 w-3.5" /></button>
    </div>
  );

  return (
    <>
      {danger && <div className="heat-flash pointer-events-none absolute inset-0 z-[8]" />}
      {!danger && hud.panic > 12 && (
        <div className="smoke-vignette pointer-events-none absolute inset-0 z-[7] transition-opacity duration-500" style={{ opacity: Math.min(0.85, hud.panic / 125) }} />
      )}

      {/* Una barra fina y, debajo, un único mensaje. Nada más. */}
      <div className="hud-column" style={{
        maxWidth: `calc((100% - ${scenario ? level?.landmarks ? "146px" : "108px" : `${mapWidth} - 28px`}) / ${prefs.size})`,
        transform: `scale(${prefs.size})`, ["--hud-alpha" as string]: prefs.opacity,
      }}>
        {scenario?.duel ? <DuelScore duel={scenario.duel} /> : !scenario?.indoors && (
          <div className="hud-bar">
              <>
                <span title="Focos activos" aria-label={`Focos: ${hud.activeFires}`}><FlameIcon className={cn("h-3.5 w-3.5 text-fire", danger && "animate-flicker")} />{hud.activeFires}</span>
                {clock && <span className={cn(hurry && "is-hurry")}><ClockIcon className="h-3.5 w-3.5" />{clock}</span>}
                {!hud.shovel && <span className="hud-ext" style={{ background: visual.body, color: visual.bandText, borderColor: visual.band }} title={`Extintor: ${EXTINGUISHER_NAMES[hud.extinguisher]}`}>
                  {hud.extinguisher}
                </span>}
              </>
            {scenario?.companion && <span role="img" title={`${scenario.companion} te acompaña`} aria-label={`${scenario.companion} te acompaña`} className="hud-friend">{scenario.companionKind === "lola" ? <RabbitIcon className="h-5 w-5" /> : <FoxIcon className="h-5 w-5" />}</span>}
            <ScoreFlash value={hud.score} />
          </div>
        )}
        <div className="hud-line" aria-live="polite">
          {toast ? <Note key={toast.id} className={cn("toast-in", `is-${toast.kind}`)} sound={0.5}>{sentence(toast.message)}</Note> : goal ? <Note key="goal">{goal}</Note>
            : goalText ? <button type="button" className="hud-goal" onClick={reopenGoal} aria-label="Ver qué hay que hacer"><GoalIcon className="h-4 w-4" /></button> : null}
        </div>
      </div>

      {scenario ? <div className="hud-corner">{buttons}</div> : (
        <div
          className="hud-map"
          // Respeta el sitio elegido, pero sin salirse por ningún borde.
          style={{
            ["--map-alpha" as string]: prefs.mapOpacity,
            left: `clamp(calc(${mapWidth} / 2 + 10px), ${layout.minimap.x * 100}%, calc(100% - ${mapWidth} / 2 - 10px))`,
            top: `clamp(calc(${mapWidth} * 0.4 + 34px), ${layout.minimap.y * 100}%, calc(100% - ${mapWidth} * 0.4 - 34px))`,
          }}
        >
          <button
            type="button"
            onClick={onOpenMap}
            aria-label="Abrir mapa"
            title="Abrir mapa (Tab)"
            className="hud-map-card"
            style={{ width: mapWidth }}
          >
            <Minimap hud={hud} level={level} heroColor={heroColor} />
          </button>
          {buttons}
        </div>
      )}

      {hud.activity?.caption && <Caption caption={hud.activity.caption} onSkip={activity.onSkip} />}
      {prompt && (
        <div className="hud-prompt">
          <kbd>{keyLabel(bindings.interact)}</kbd>
          {hud.promptKind === "stairs" && <StairsIcon className="h-4 w-4" />}
          {prompt}
          {hud.promptAlt && <span className="hud-swap"><kbd>Q</kbd>{hud.promptAlt}</span>}
        </div>
      )}
      {scenario?.duel && scenario.duel.countdown > 0 && (
        <div key={Math.ceil(scenario.duel.countdown)} className="hud-countdown" role="status">
          {scenario.duel.countdown > 3 ? "¡Preparados!" : Math.ceil(scenario.duel.countdown)}
        </div>
      )}
    </>
  );
}
