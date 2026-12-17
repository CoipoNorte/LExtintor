import type { ReactNode } from "react";
import { cn } from "@/utils/cn";
import type { FloorClearInfo, GameOverInfo, HudState, LevelInfo } from "@/game/engine";
import type { ScoreEntry, MusicSettings, AudioSettings } from "@/game/storage";
import { audio } from "@/game/audio";
import type { SaveStatus } from "@/hooks/useProgress";
import MusicControl from "./MusicControl";
import SaveIndicator from "./SaveIndicator";
import { Minimap } from "./GameHud";
import { formatScore } from "@/game/storage";
import {
  ArrowRightIcon,
  ArrowUpIcon,
  CheckIcon,
  ClockIcon,
  CloseIcon,
  FlameIcon,
  HomeIcon,
  KeyboardIcon,
  MapIcon,
  MomoMark,
  PlayIcon,
  RestartIcon,
  SmokeIcon,
  SoundOffIcon,
  SoundOnIcon,
  SparkIcon,
  StairsIcon,
  TiltIcon,
  TrophyIcon,
} from "./Icons";

function Modal({
  children,
  wide = false,
  onClose,
}: {
  children: ReactNode;
  wide?: boolean;
  onClose?: () => void;
}) {
  return (
    <div className="overlay-in absolute inset-0 z-50 flex items-start justify-center overflow-y-auto scroll-thin bg-ink/70 px-3 py-4 backdrop-blur-[3px] md:items-center md:py-6">
      <div
        role="dialog"
        aria-modal="true"
        className={cn(
          "card-rise paper relative my-auto w-full rounded-[22px] border-2 border-ink/80 p-4 md:rounded-[26px] md:p-6",
          wide ? "max-w-[560px]" : "max-w-[440px]"
        )}
      >
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="icon-btn absolute -right-1.5 -top-1.5 h-8 w-8 !rounded-full"
            aria-label="Cerrar"
          >
            <CloseIcon className="h-4 w-4" />
          </button>
        )}
        {children}
      </div>
    </div>
  );
}

function StatsRow({ items }: { items: Array<{ label: string; value: string; tone?: string }> }) {
  return (
    <div
      className="grid gap-1.5 rounded-xl border border-ink/15 bg-white/35 p-1.5"
      style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
    >
      {items.map((item) => (
        <div key={item.label} className="rounded-lg px-1.5 py-1.5 text-center">
          <p className="eyebrow !text-[8px] !opacity-55">{item.label}</p>
          <p
            className={cn(
              "tabular mt-0.5 font-display text-base font-extrabold leading-none md:text-lg",
              item.tone
            )}
          >
            {item.value}
          </p>
        </div>
      ))}
    </div>
  );
}

export function ConfirmNewRun({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal onClose={onClose}>
      <p className="eyebrow !text-fire-deep !opacity-80">Un turno a la vez</p>
      <h2 className="mt-2 font-display text-2xl font-extrabold">¿Empezamos de nuevo?</h2>
      <p className="mt-2 text-sm leading-relaxed text-ink-soft">
        El nuevo turno reemplazará la partida guardada. Tus récords se conservan.
      </p>
      <div className="mt-5 flex gap-3">
        <button type="button" onClick={onClose} className="btn-chunky flex-1 bg-cream px-3 py-3 text-xs">Conservar turno</button>
        <button type="button" onClick={onConfirm} className="btn-chunky flex-1 bg-fire px-3 py-3 text-xs text-cream">Sí, nuevo turno</button>
      </div>
    </Modal>
  );
}

export function RouteMapOverlay({ hud, level, onClose }: { hud: HudState; level: LevelInfo | null; onClose: () => void }) {
  return (
    <Modal wide onClose={onClose}>
      <div className="mb-3 flex items-center gap-3">
        <MapIcon className="h-7 w-7 text-moss" />
        <div>
          <p className="eyebrow !opacity-60">Piso {String(hud.floor).padStart(2, "0")} · partida en pausa</p>
          <h2 className="mt-1 font-display text-2xl font-extrabold">Elige tu próxima vuelta.</h2>
        </div>
      </div>
      <Minimap hud={hud} level={level} expanded className="route-map" />
      <p className="mt-3 text-[12px] leading-relaxed text-ink-soft">
        {level?.layoutName}. Cada sector tiene al menos dos entradas. Los pasos turquesa acortan el recorrido; las paredes bloquean el agua.
      </p>
      <button type="button" onClick={onClose} className="btn-chunky mt-4 w-full bg-moss px-4 py-3 text-xs font-bold uppercase tracking-wide text-cream">
        <PlayIcon className="h-4 w-4" /> Volver al rescate
      </button>
    </Modal>
  );
}

export function HighScoreTable({
  scores,
  compact = false,
  highlightId,
}: {
  scores: ScoreEntry[];
  compact?: boolean;
  highlightId?: string | null;
}) {
  if (scores.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-ink/25 bg-white/25 p-4 text-center">
        <TrophyIcon className="mx-auto h-6 w-6 text-ink/35" />
        <p className="mt-1.5 font-display text-sm font-bold">Todavía sin récords</p>
        <p className="mt-0.5 text-[11px] text-ink-soft/70">
          Completa un turno de bomber@ para entrar en la lista.
        </p>
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-ink/15 bg-white/30">
      <div className="grid grid-cols-[26px_1fr_52px_74px] items-center gap-1 border-b border-ink/12 bg-ink/6 px-2 py-1.5 text-[8px] font-bold uppercase tracking-[0.12em] text-ink-soft/65">
        <span>#</span>
        <span>Bombero</span>
        <span className="text-center">Piso</span>
        <span className="text-right">Puntos</span>
      </div>
      {scores.slice(0, compact ? 4 : 6).map((entry, index) => (
        <div
          key={entry.id}
          className={cn(
            "grid grid-cols-[26px_1fr_52px_74px] items-center gap-1 border-b border-ink/8 px-2 py-1.5 last:border-0",
            entry.id === highlightId && "bg-ember/25"
          )}
        >
          <span
            className={cn(
              "grid h-4.5 w-4.5 place-items-center rounded font-display text-[10px] font-extrabold",
              index === 0
                ? "bg-ember text-ink"
                : index === 1
                  ? "bg-clay/70 text-ink"
                  : index === 2
                    ? "bg-fire/25 text-fire-deep"
                    : "bg-ink/8 text-ink-soft"
            )}
          >
            {index + 1}
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-[11.5px] font-bold leading-tight">
              Momo <span className="font-body text-[9px] font-medium text-ink-soft/55">· turno</span>
            </p>
            <p className="text-[8.5px] leading-tight text-ink-soft/55">
              {new Date(entry.date).toLocaleDateString("es-ES", {
                day: "2-digit",
                month: "short",
              })}
            </p>
          </div>
          <span className="tabular text-center text-[11px] font-semibold text-ink-soft">
            {String(entry.floor).padStart(2, "0")}
          </span>
          <span className="tabular text-right font-display text-[13px] font-extrabold">
            {formatScore(entry.score)}
          </span>
        </div>
      ))}
    </div>
  );
}

export function RecordsModal({
  scores,
  onClose,
  onClear,
}: {
  scores: ScoreEntry[];
  onClose: () => void;
  onClear: () => void;
}) {
  return (
    <Modal onClose={onClose}>
      <div className="mb-3 flex items-center gap-2.5">
        <span className="grid h-9 w-9 place-items-center rounded-lg border-2 border-ink bg-ember shadow-[2px_2px_0_#241b14]">
          <TrophyIcon className="h-5 w-5" />
        </span>
        <div>
          <p className="eyebrow !opacity-55">Cuadrante de bomberos</p>
          <h2 className="font-display text-2xl font-extrabold leading-none">Récords de la casa</h2>
        </div>
      </div>
      <HighScoreTable scores={scores} />
      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onClear}
          className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-soft/55 underline decoration-dotted underline-offset-2 hover:text-fire-deep"
        >
          Borrar historial
        </button>
        <button
          type="button"
          onClick={onClose}
          className="btn-chunky bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.06em] text-cream"
        >
          <CheckIcon className="h-3.5 w-3.5" /> Entendido
        </button>
      </div>
    </Modal>
  );
}

interface PauseProps {
  hud: HudState;
  muted: boolean;
  tiltOn: boolean;
  canTilt: boolean;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onRecords: () => void;
  onToggleSound: () => void;
  onToggleTilt: () => void;
  music: MusicSettings;
  onToggleMusic: () => void;
  onMusicVolume: (value: number) => void;
  audioSettings: AudioSettings;
  onAudioSettingsChange: (s: AudioSettings) => void;
  saveStatus: SaveStatus;
  saveError: string | null;
  onRetrySave: () => void;
  onExitWithoutSaving: () => void;
  leaving: boolean;
  onControls: () => void;
}

export function PauseOverlay({
  hud,
  muted,
  tiltOn,
  canTilt,
  onResume,
  onRestart,
  onMenu,
  onRecords,
  onToggleSound,
  onToggleTilt,
  music,
  onToggleMusic,
  onMusicVolume,
  audioSettings,
  onAudioSettingsChange,
  saveStatus,
  saveError,
  onRetrySave,
  onExitWithoutSaving,
  leaving,
  onControls,
}: PauseProps) {
  return (
    <Modal>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow !text-fire-deep !opacity-80">Turno en pausa</p>
          <h2 className="mt-1 font-display text-[30px] font-extrabold leading-[0.9] tracking-tight">
            Respiro
            <br />
            <span className="font-editorial text-[1.05em] font-normal italic text-fire-deep">
              merecido
            </span>
            .
          </h2>
        </div>
        <div className="stamp px-2.5 py-1.5 text-center font-display text-[11px] font-extrabold uppercase text-ink-soft/75">
          Pausa
          <br />
          oficial
        </div>
      </div>

      <p className="mt-2 text-[11.5px] leading-relaxed text-ink-soft/80">
        El fuego no avanza mientras estás aquí, pero sigue esperando.
      </p>
      <div className="mt-2">
        <SaveIndicator status={saveStatus} error={saveError} />
        {saveStatus === "error" && (
          <div className="mt-2 flex flex-wrap gap-3 text-[10px]">
            <button type="button" className="font-bold text-fire-deep underline" onClick={onRetrySave}>Reintentar guardado</button>
            <button type="button" className="text-ink-soft underline" onClick={onExitWithoutSaving}>Salir sin guardar los últimos cambios</button>
          </div>
        )}
      </div>

      <div className="mt-3">
        <StatsRow
          items={[
            { label: "Piso", value: String(hud.floor).padStart(2, "0") },
            { label: "Puntos", value: formatScore(hud.score) },
            { label: "Focos", value: String(hud.activeFires), tone: "text-fire-deep" },
          ]}
        />
      </div>

      <div className="mt-3 space-y-1.5">
        <button
          type="button"
          onClick={onResume}
          disabled={leaving}
          className="btn-chunky w-full bg-fire px-4 py-2.5 text-[12.5px] uppercase tracking-[0.05em] text-cream"
        >
          <PlayIcon className="h-4 w-4" /> Seguir apagando
        </button>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onRestart}
            disabled={leaving}
            className="btn-chunky bg-cream px-3 py-2 text-[10.5px] uppercase tracking-[0.04em]"
          >
            <RestartIcon className="h-3.5 w-3.5" /> Reiniciar
          </button>
          <button
            type="button"
            onClick={onRecords}
            className="btn-chunky bg-cream px-3 py-2 text-[10.5px] uppercase tracking-[0.04em]"
          >
            <TrophyIcon className="h-3.5 w-3.5" /> Récords
          </button>
          <button
            type="button"
            onClick={onControls}
            className="btn-chunky col-span-2 bg-cream px-3 py-2 text-[10.5px] uppercase tracking-[0.04em]"
          >
            <KeyboardIcon className="h-3.5 w-3.5" /> Configuración
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onToggleSound}
          className="flex items-center justify-between gap-2 rounded-lg border border-ink/15 bg-white/35 px-2.5 py-2 text-left"
        >
          <span className="flex items-center gap-1.5 text-[10.5px] font-semibold">
            {muted ? <SoundOffIcon className="h-3.5 w-3.5" /> : <SoundOnIcon className="h-3.5 w-3.5" />}
            Sonido
          </span>
          <span className={cn("toggle scale-[0.85]", !muted && "on")} />
        </button>
        <button
          type="button"
          onClick={onToggleTilt}
          className={cn(
            "flex items-center justify-between gap-2 rounded-lg border border-ink/15 bg-white/35 px-2.5 py-2 text-left",
            !canTilt && "opacity-45"
          )}
          disabled={!canTilt}
        >
          <span className="flex items-center gap-1.5 text-[10.5px] font-semibold">
            <TiltIcon className="h-3.5 w-3.5" /> Inclinar
          </span>
          <span className={cn("toggle scale-[0.85]", tiltOn && "on")} />
        </button>
      </div>

      <div className="mt-2">
        <MusicControl settings={music} muted={muted} onToggle={onToggleMusic} onVolume={onMusicVolume} />
        <div className="flex items-center gap-2">
          <span className="text-[9px] font-medium text-ink-soft/60">Fuego</span>
          <input type="range" min="0" max="100" step="5" value={Math.round(audioSettings.fireVolume * 100)}
            onChange={(e) => {
              const vol = Number(e.target.value) / 100;
              onAudioSettingsChange({ ...audioSettings, fireVolume: vol });
              audio.setFireVolume(vol);
            }}
            className="w-24 accent-[#4f6554]" />
          <span className="tabular w-7 text-right">{Math.round(audioSettings.fireVolume * 100)}%</span>
        </div>
      </div>

      <div className="mt-2">
        <span className="text-[9px] font-medium text-ink-soft/60">Pasos</span>
        <input type="range" min="0" max="100" step="5" value={Math.round(audioSettings.stepVolume * 100)}
          onChange={(e) => {
            const vol = Number(e.target.value) / 100;
            onAudioSettingsChange({ ...audioSettings, stepVolume: vol });
            audio.setStepVolume(vol);
          }}
          className="w-24 accent-[#4f6554]" />
        <span className="tabular w-7 text-right">{Math.round(audioSettings.stepVolume * 100)}%</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={onToggleSound}
          className="flex items-center justify-between gap-2 rounded-lg border border-ink/15 bg-white/35 px-2.5 py-2 text-left"
        >
          <span className="flex items-center gap-1.5 text-[10.5px] font-semibold">
            {muted ? <SoundOffIcon className="h-3.5 w-3.5" /> : <SoundOnIcon className="h-3.5 w-3.5" />}
            Sonido
          </span>
          <span className={cn("toggle scale-[0.85]", !muted && "on")} />
        </button>
        <button
          type="button"
          onClick={onToggleTilt}
          className={cn(
            "flex items-center justify-between gap-2 rounded-lg border border-ink/15 bg-white/35 px-2.5 py-2 text-left",
            !canTilt && "opacity-45"
          )}
          disabled={!canTilt}
        >
          <span className="flex items-center gap-1.5 text-[10.5px] font-semibold">
            <TiltIcon className="h-3.5 w-3.5" /> Inclinar
          </span>
          <span className={cn("toggle scale-[0.85]", tiltOn && "on")} />
        </button>
      </div>

      <div className="mt-2">
        <MusicControl settings={music} muted={muted} onToggle={onToggleMusic} onVolume={onMusicVolume} />
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink/12 pt-2.5">
        <button
          type="button"
          onClick={onMenu}
          disabled={leaving}
          className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.06em] text-ink-soft/65 hover:text-fire-deep"
        >
          <HomeIcon className="h-3.5 w-3.5" /> {leaving ? "Guardando..." : "Guardar y salir"}
        </button>
        <span className="flex items-center gap-1.5 text-[9px] font-medium text-ink-soft/55">
          <KeyboardIcon className="h-3.5 w-3.5" />
          <kbd className="rounded border border-ink/20 bg-cream px-1 font-mono text-[8px]">ESC</kbd>
          para volver
        </span>
      </div>
    </Modal>
  );
}

export function FloorClearOverlay({
  info,
  onContinue,
  onMenu,
  saveStatus,
  saveError,
  leaving,
  onExitWithoutSaving,
}: {
  info: FloorClearInfo;
  onContinue: () => void;
  onMenu: () => void;
  saveStatus: SaveStatus;
  saveError: string | null;
  leaving: boolean;
  onExitWithoutSaving: () => void;
}) {
  return (
    <Modal>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-20 overflow-hidden rounded-t-[22px]">
        <div className="absolute -top-5 left-6 h-10 w-2 rotate-12 rounded bg-fire/60" />
        <div className="absolute -top-2 left-16 h-14 w-1.5 -rotate-12 rounded bg-ember/70" />
        <div className="absolute -top-3 right-12 h-12 w-2 rotate-6 rounded bg-sage/60" />
        <div className="absolute -top-4 right-24 h-10 w-1.5 -rotate-6 rounded bg-clay/70" />
      </div>
      <div className="relative text-center">
        <div className="stamp mx-auto inline-block border-moss px-3 py-1.5 font-display text-[12px] font-extrabold uppercase text-moss">
          Planta {String(info.floor).padStart(2, "0")} despejada
        </div>
        <h2 className="mt-3 font-display text-[34px] font-extrabold leading-[0.86] tracking-tight md:text-[40px]">
          ¡A subir
          <br />
          <span className="font-editorial text-[1.02em] font-normal italic text-fire-deep">
            se ha dicho!
          </span>
        </h2>
        <p className="mx-auto mt-2 max-w-[280px] text-[11.5px] leading-relaxed text-ink-soft/80">
          La escalera ya está abierta. Piso {String(info.nextFloor).padStart(2, "0")} te espera con
          más focos y menos paciencia.
        </p>
      </div>

      <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-moss/30 bg-moss/10 px-3 py-2">
        <SparkIcon className="h-4 w-4 text-moss" />
        <span className="font-display text-base font-extrabold text-moss">
          +{formatScore(info.bonus)}
        </span>
        <span className="eyebrow !text-moss !opacity-80">bonus de planta</span>
      </div>

      <div className="mt-2.5">
        <StatsRow
          items={[
            {
              label: "Tiempo",
              value: `${Math.floor(info.time)}s`,
            },
            { label: "Focos totales", value: String(info.extinguished) },
            { label: "Puntos", value: formatScore(info.score) },
          ]}
        />
      </div>

      <div className="mt-3 space-y-1.5">
        <button
          type="button"
          onClick={onContinue}
          disabled={leaving}
          className="btn-chunky w-full bg-fire px-4 py-3 text-[13px] uppercase tracking-[0.05em] text-cream"
        >
          Subir al piso {String(info.nextFloor).padStart(2, "0")}
          <ArrowUpIcon className="h-4 w-4" />
        </button>
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onMenu}
            disabled={leaving}
            className="flex items-center gap-1.5 px-1 text-[10px] font-bold uppercase tracking-[0.06em] text-ink-soft/60 hover:text-fire-deep"
          >
            <HomeIcon className="h-3.5 w-3.5" /> {leaving ? "Guardando..." : "Guardar y salir"}
          </button>
          <span className="flex items-center gap-1 text-[9px] font-medium text-ink-soft/55">
            <kbd className="rounded border border-ink/20 bg-cream px-1 font-mono text-[8px]">Enter</kbd>
            para subir
          </span>
        </div>
      </div>
      <div className="mt-3"><SaveIndicator status={saveStatus} error={saveError} /></div>
      {saveStatus === "error" && <button type="button" className="mt-2 text-[10px] text-ink-soft underline" onClick={onExitWithoutSaving}>Salir sin guardar los últimos cambios</button>}
    </Modal>
  );
}

export function GameOverOverlay({
  result,
  scores,
  isRecord,
  onRestart,
  onMenu,
  onRecords,
}: {
  result: GameOverInfo;
  scores: ScoreEntry[];
  isRecord: boolean;
  onRestart: () => void;
  onMenu: () => void;
  onRecords: () => void;
}) {
  return (
    <Modal wide>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="eyebrow !text-fire-deep !opacity-80">Parte de incidencias · turno cerrado</p>
          <h2 className="mt-1 font-display text-[30px] font-extrabold leading-[0.88] tracking-tight md:text-[34px]">
            El humo
            <br />
            <span className="font-editorial text-[1.03em] font-normal italic text-fire-deep">
              ganó esta vez.
            </span>
            <span className="sr-only"> El humo te venció.</span>
          </h2>
        </div>
        <div className="relative">
          <MomoMark className="h-14 w-14 rotate-3 opacity-90" />
          {isRecord && (
            <span className="absolute -right-2 -top-2 rotate-6 rounded-full border border-ink bg-ember px-1.5 py-0.5 text-[7.5px] font-extrabold uppercase tracking-[0.08em]">
              Récord
            </span>
          )}
        </div>
      </div>

      <p className="mt-2 rounded-lg border border-fire/25 bg-fire/8 px-2.5 py-1.5 text-[11px] leading-snug text-ink-soft/85">
        {result.cause}
      </p>

      <div className="mt-3 grid grid-cols-[1.15fr_1fr] gap-2">
        <div className="relative overflow-hidden rounded-xl border-2 border-ink bg-ink px-3 py-2.5 text-cream">
          <p className="eyebrow !text-cream/55">Puntuación final</p>
          <p className="tabular mt-1 font-display text-[32px] font-extrabold leading-none text-ember">
            {formatScore(result.score)}
          </p>
          <p className="mt-1 text-[9px] font-medium uppercase tracking-[0.1em] text-cream/50">
            Piso {String(result.floor).padStart(2, "0")} · {result.extinguished} focos
          </p>
          <FlameIcon className="absolute -right-2 -top-1 h-12 w-12 text-fire/35" />
        </div>
        <div className="rounded-xl border border-ink/15 bg-white/35 p-2">
          <p className="eyebrow !opacity-55">Cuadrante local</p>
          <div className="mt-1">
            <HighScoreTable scores={scores} compact highlightId={scores[0]?.id} />
          </div>
        </div>
      </div>

      <div className="mt-3 space-y-1.5">
        <button
          type="button"
          onClick={onRestart}
          className="btn-chunky w-full bg-fire px-4 py-3 text-[13px] uppercase tracking-[0.05em] text-cream"
        >
          <RestartIcon className="h-4 w-4" /> Otro turno, más listo
        </button>
        <div className="grid grid-cols-[1fr_1fr_auto] gap-1.5">
          <button
            type="button"
            onClick={onRecords}
            className="btn-chunky bg-cream px-2 py-2 text-[10px] uppercase tracking-[0.04em]"
          >
            <TrophyIcon className="h-3.5 w-3.5" /> Récords
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="btn-chunky bg-cream px-2 py-2 text-[10px] uppercase tracking-[0.04em]"
          >
            <HomeIcon className="h-3.5 w-3.5" /> Menú
          </button>
          <span className="flex items-center gap-1 rounded-lg border border-ink/15 bg-white/30 px-2 text-[8.5px] font-medium text-ink-soft/60">
            <kbd className="rounded border border-ink/20 bg-cream px-1 font-mono">Enter</kbd>
            ya
          </span>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-center gap-2 text-[9px] font-medium text-ink-soft/50">
        <SmokeIcon className="h-3 w-3" />
        El fuego no te quita puntos: el humo sí te frena. Aléjate para recuperarte.
      </div>
    </Modal>
  );
}

export function FloorBanner({ floor }: { floor: number }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[92px] z-10 flex justify-center md:top-[116px]">
      <div className="flex items-center gap-2 rounded-full border border-cream/15 bg-ink/55 px-3 py-1 text-cream backdrop-blur-sm">
        <ArrowRightIcon className="h-3 w-3 text-ember" />
        <span className="text-[9px] font-bold uppercase tracking-[0.14em]">
          Planta {String(floor).padStart(2, "0")} · {Math.max(3, 3 + Math.floor((floor - 1) / 2))} focos
        </span>
        <StairsIcon className="h-3 w-3 text-ember" />
      </div>
    </div>
  );
}

export function PauseQuickHint() {
  return (
    <div className="flex items-center gap-1.5 text-[9px] font-medium text-ink-soft/55">
      <ClockIcon className="h-3 w-3" /> Tómate tu tiempo: la pausa congela la propagación.
    </div>
  );
}
