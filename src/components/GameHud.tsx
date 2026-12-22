import type { ReactNode } from "react";
import { cn } from "@/utils/cn";
import { bindings, keyLabel, type LayoutProfile } from "@/game/controls";
import type { DuelHud, HudState, LevelInfo } from "@/game/engine";
import { formatScore } from "@/game/storage";
import { EXTINGUISHER_NAMES, EXTINGUISHER_VISUALS } from "@/game/extinguishers";
import DialogueBox from "./DialogueBox";
import Minimap from "./Minimap";
import { BugIcon, CheckIcon, ClockIcon, ExitFullscreenIcon, FlameIcon, FullscreenIcon, PauseIcon, RabbitIcon, SparkIcon, StairsIcon } from "./Icons";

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
  onPause: () => void;
  onOpenMap: () => void;
  fullscreenSupported: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  debugMode: boolean;
  onOpenDebug: () => void;
  onDialogueAdvance: () => void;
  onDialogueChoose: (id: string) => void;
}

const pad = (value: number) => String(value).padStart(2, "0");

/** Los avisos antiguos llegan en mayúsculas: se leen mejor como una frase. */
function sentence(text: string) {
  if (text !== text.toUpperCase() || !/[A-ZÁÉÍÓÚÑ]{4}/.test(text)) return text;
  return text.toLowerCase()
    .replace(/(^|[.!?·]\s*|¡|¿)([a-záéíóúñ])/g, (_, lead: string, letter: string) => lead + letter.toUpperCase())
    .replace(/\b(abc|bc|co2)\b/gi, (code) => code.toUpperCase());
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
    case "exit": return "Salir del campamento";
    case "door": return hud.promptLabel === "Salir" ? "Salir de la casona" : "Entrar en la casona";
    default: return hud.nearExtinguisher ? "Cambiar de extintor" : null;
  }
}

/** Una frase corta con lo siguiente que hay que hacer. */
function objective(hud: HudState): string | null {
  const { tutorial, scenario } = hud;
  if (tutorial) return tutorial.message.slice(0, tutorial.revealed);
  if (scenario) {
    if (scenario.indoors) return "Habla con Anya, la Líder Campista.";
    if (scenario.duel) return null;
    if (scenario.timedOut) return "Los conejos bomberos están apagando lo que quedó.";
    if (scenario.waveActive) return scenario.remaining > 0 ? `Faltan ${scenario.remaining} focos por salir.` : "¡Últimos focos de la oleada!";
    return scenario.wave === 0 ? "Habla con el Conejo Instructor para empezar una oleada." : null;
  }
  if (hud.cleared) return "¡Piso despejado! Busca la escalera.";
  return null;
}

function Meter({ value, max, tone }: { value: number; max: number; tone: string }) {
  return <span className="hud-meter"><i style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: tone }} /></span>;
}

function DuelCard({ duel }: { duel: DuelHud }) {
  const rows = [
    { name: "Tú", side: duel.me, tone: "#4f8f5c" },
    { name: duel.rival, side: duel.them, tone: "#d9643a" },
  ];
  return (
    <div className="hud-card hud-duel" aria-label="Marcador del desafío">
      {rows.map(({ name, side, tone }) => (
        <div key={name} className="hud-duel-row">
          <b style={{ color: tone }}>{name}</b>
          <span><FlameIcon className="h-3.5 w-3.5 text-fire" /><em className="tabular">{Math.min(side.fires, duel.fires)}/{duel.fires}</em></span>
          <span><RabbitIcon className="h-3.5 w-3.5 text-moss" /><em className="tabular">{Math.min(side.rabbits, duel.rabbits)}/{duel.rabbits}</em></span>
          <Meter value={Math.min(side.fires, duel.fires) + Math.min(side.rabbits, duel.rabbits)} max={duel.fires + duel.rabbits} tone={tone} />
        </div>
      ))}
    </div>
  );
}

export default function GameHud({
  hud, level, isTouch, toasts, layout, heroColor, onPause, onOpenMap, fullscreenSupported, isFullscreen, onToggleFullscreen,
  debugMode, onOpenDebug, onDialogueAdvance, onDialogueChoose,
}: GameHudProps) {
  if (hud.dialogue) return <DialogueBox dialogue={hud.dialogue} onAdvance={onDialogueAdvance} onChoose={onDialogueChoose} onPause={onPause} />;

  const { tutorial, scenario } = hud;
  const danger = hud.nearHeat;
  const visual = EXTINGUISHER_VISUALS[hud.extinguisher];
  const seconds = Math.max(0, Math.ceil(hud.spreadRemaining));
  const goal = objective(hud);
  const prompt = isTouch ? null : promptText(hud);

  let clock: ReactNode = `${Math.floor(seconds / 60)}:${pad(seconds % 60)}`;
  let hurry = seconds <= 15;
  if (tutorial) {
    clock = `Sala ${tutorial.room}/${tutorial.total}`;
    hurry = false;
  } else if (scenario) {
    clock = scenario.duel ? "Duelo" : scenario.waveActive ? `${Math.max(0, scenario.time).toFixed(1)} s` : "En calma";
    hurry = scenario.waveActive && !scenario.duel && scenario.time <= 5;
  }

  const mapWidth = `min(45vw, calc(clamp(96px, 14vw, 132px) * ${layout.minimapScale}))`;
  const buttons = (
    <div className="hud-buttons">
      {debugMode && (
        <button type="button" className="hud-btn" onClick={onOpenDebug} aria-label="Abrir menú debug"><BugIcon className="h-4 w-4" /></button>
      )}
      {fullscreenSupported && (
        <button type="button" className="hud-btn" onClick={onToggleFullscreen} aria-label={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}>
          {isFullscreen ? <ExitFullscreenIcon className="h-4 w-4" /> : <FullscreenIcon className="h-4 w-4" />}
        </button>
      )}
      <button type="button" className="hud-btn" onClick={onPause} aria-label="Pausa" title="Pausa (Esc)"><PauseIcon className="h-4 w-4" /></button>
    </div>
  );

  return (
    <>
      {danger && <div className="heat-flash pointer-events-none absolute inset-0 z-[8]" />}
      {!danger && hud.panic > 12 && (
        <div className="smoke-vignette pointer-events-none absolute inset-0 z-[7] transition-opacity duration-500" style={{ opacity: Math.min(0.85, hud.panic / 125) }} />
      )}

      {/* Columna izquierda: estado, objetivo y avisos, en ese orden y sin pisarse. */}
      <div className="hud-column" style={{ maxWidth: `calc(100% - ${scenario ? "124px" : `min(45vw, clamp(96px, 14vw, 132px) * ${layout.minimapScale}) - 30px`})` }}>
        <div className="hud-card">
          <div className="hud-title">
            <b>{tutorial ? "Tutorial" : scenario ? (scenario.indoors ? "Casona" : scenario.name) : `Piso ${pad(hud.floor)}`}</b>
            <span className="tabular">{formatScore(scenario ? scenario.points : hud.score)}<small> pts</small></span>
          </div>
          {!scenario?.indoors && (
            <div className="hud-stats">
              <span title="Focos activos"><FlameIcon className={cn("h-4 w-4 text-fire", danger && "animate-flicker")} /><b className="tabular">{hud.activeFires}</b></span>
              <span className={cn(hurry && "is-hurry")}><ClockIcon className="h-4 w-4" /><b className="tabular">{clock}</b></span>
              <span
                className="hud-ext"
                style={{ background: visual.body, color: visual.bandText, borderColor: visual.band }}
                title={`Extintor: ${EXTINGUISHER_NAMES[hud.extinguisher]}`}
              >
                {hud.extinguisher}
              </span>
            </div>
          )}
        </div>
        {scenario?.duel && <DuelCard duel={scenario.duel} />}
        {scenario?.companion && <div className="hud-chip"><SparkIcon className="h-3.5 w-3.5 text-fire" />{scenario.companion} te acompaña</div>}
        {goal && <div className="hud-goal" role="status">{goal}</div>}
        <div className="hud-toasts" aria-live="polite">
          {toasts.slice(-2).map((toast) => (
            <div key={toast.id} className={cn("hud-toast toast-in", `is-${toast.kind}`)}>
              {toast.kind === "fire" ? <FlameIcon className="h-4 w-4 shrink-0" /> : toast.kind === "good" ? <CheckIcon className="h-4 w-4 shrink-0" /> : <SparkIcon className="h-4 w-4 shrink-0" />}
              <span>{sentence(toast.message)}</span>
            </div>
          ))}
        </div>
      </div>

      {scenario ? <div className="hud-corner">{buttons}</div> : (
        <div
          className="hud-map"
          // Respeta el sitio elegido, pero sin salirse por ningún borde.
          style={{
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

      {prompt && (
        <div className="hud-prompt">
          <kbd>{keyLabel(bindings.interact)}</kbd>
          {hud.promptKind === "stairs" && <StairsIcon className="h-4 w-4" />}
          {prompt}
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
