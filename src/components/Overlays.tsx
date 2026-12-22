import { useState } from "react";
import { cn } from "@/utils/cn";
import type { FloorClearInfo, GameOverInfo, HudState, LevelInfo } from "@/game/engine";
import type { ScoreEntry, MusicSettings, AudioSettings } from "@/game/storage";
import type { SaveStatus } from "@/hooks/useProgress";
import { formatScore } from "@/game/storage";
import { EXTINGUISHER_MAP_COLORS, EXTINGUISHER_ORDER } from "@/game/extinguishers";
import AudioSection from "./AudioSection";
import SaveIndicator from "./SaveIndicator";
import { Minimap } from "./GameHud";
import {
  KeyHint,
  MenuAction,
  MenuHeader,
  MenuSection,
  Modal,
  StatGrid,
  ToggleRow,
} from "./Menu";
import {
  ArrowUpIcon,
  BugIcon,
  ExitFullscreenIcon,
  FlameIcon,
  FullscreenIcon,
  HomeIcon,
  KeyboardIcon,
  MapIcon,
  MomoMark,
  PlayIcon,
  RestartIcon,
  SmokeIcon,
  SparkIcon,
  TrophyIcon,
} from "./Icons";

export function ConfirmNewRun({ onConfirm, onClose }: { onConfirm: () => void; onClose: () => void }) {
  return (
    <Modal label="Confirmar turno nuevo">
      <MenuHeader
        icon={RestartIcon}
        tone="bg-ember"
        eyebrow="Un turno a la vez"
        title="¿Empezar de nuevo?"
        subtitle="El turno nuevo reemplazará la partida guardada. Tus récords se conservan."
        onClose={onClose}
      />
      <div className="mt-4 grid grid-cols-2 gap-2">
        <MenuAction title="Conservar turno" onClick={onClose} />
        <MenuAction title="Sí, nuevo turno" variant="primary" onClick={onConfirm} />
      </div>
    </Modal>
  );
}

export function RouteMapOverlay({
  hud,
  level,
  onClose,
}: {
  hud: HudState;
  level: LevelInfo | null;
  onClose: () => void;
}) {
  return (
    <Modal wide label="Mapa del piso">
      <MenuHeader
        icon={MapIcon}
        tone="bg-sage/70"
        eyebrow={`Piso ${String(hud.floor).padStart(2, "0")} · en pausa`}
        title="Mapa del piso"
        subtitle={`${level?.layoutName ?? "Circuito de guardia"}. Cada sector tiene al menos dos entradas.`}
        onClose={onClose}
      />
      <div className="mt-3 rounded-2xl border border-ink/12 bg-white/45 p-2">
        <Minimap hud={hud} level={level} expanded className="route-map" />
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-[9.5px] font-medium text-ink-soft/70">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-[#ebc78b]" /> Portal normal
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-sm bg-[#65d9c3]" /> Atajo
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#88c78e]" /> Conejito a salvo
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-[#ed6a36]" /> Foco de fuego
        </span>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 px-1 text-[9px] font-semibold text-ink-soft/75">
        <span className="uppercase tracking-[0.08em] text-ink-soft/55">Extintores:</span>
        {EXTINGUISHER_ORDER.map((type) => (
          <span key={type} className="flex items-center gap-1">
            <span
              className="h-2.5 w-2.5 rounded-full border border-ink/35"
              style={{ background: EXTINGUISHER_MAP_COLORS[type] }}
            />
            {type}
          </span>
        ))}
      </div>
      <p className="mt-2 px-1 text-[10px] leading-relaxed text-ink-soft/65">
        Los pasos turquesa acortan el recorrido. Las paredes bloquean el agua.
      </p>
      <MenuAction
        variant="primary"
        icon={PlayIcon}
        title="Volver al juego"
        onClick={onClose}
        className="mt-3"
      />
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
          Completa un turno de bombero para entrar en la lista.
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
  const [confirmClear, setConfirmClear] = useState(false);
  return (
    <Modal label="Récords">
      <MenuHeader
        icon={TrophyIcon}
        tone="bg-ember"
        eyebrow="Tus mejores turnos"
        title="Récords"
        subtitle="Los mejores turnos guardados en este dispositivo."
        onClose={onClose}
      />
      <div className="mt-3">
        <HighScoreTable scores={scores} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-ink/12 pt-3">
        {confirmClear ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[10px] font-semibold text-ink-soft/75">¿Borrar todos los récords?</span>
            <button
              type="button"
              onClick={() => setConfirmClear(false)}
              className="rounded-lg border border-ink/20 bg-cream px-2.5 py-1.5 text-[10px] font-bold"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onClear();
                setConfirmClear(false);
              }}
              className="rounded-lg border border-fire-deep bg-fire px-2.5 py-1.5 text-[10px] font-bold text-cream"
            >
              Sí, borrar
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            disabled={scores.length === 0}
            className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-soft/55 underline decoration-dotted underline-offset-2 hover:text-fire-deep disabled:opacity-40"
          >
            Borrar historial
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="btn-chunky bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.06em] text-cream"
        >
          Listo
        </button>
      </div>
    </Modal>
  );
}

interface PauseProps {
  hud: HudState;
  muted: boolean;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onRecords: () => void;
  onToggleSound: () => void;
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
  fullscreenSupported: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  debugMode: boolean;
  onToggleDebug: () => void;
  xUnlocked: boolean;
  xEnabled: boolean;
  onToggleXEnabled: () => void;
}

export function PauseOverlay({
  hud,
  muted,
  onResume,
  onRestart,
  onMenu,
  onRecords,
  onToggleSound,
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
  fullscreenSupported,
  isFullscreen,
  onToggleFullscreen,
  debugMode,
  onToggleDebug,
  xUnlocked,
  xEnabled,
  onToggleXEnabled,
}: PauseProps) {
  return (
    <Modal label="Pausa">
      <MenuHeader
        icon={FlameIcon}
        tone="bg-fire/20"
        eyebrow="Partida en pausa"
        title="Pausa"
        subtitle="El fuego no avanza mientras estás aquí, pero sigue esperando."
      />

      <div className="mt-2.5">
        <SaveIndicator status={saveStatus} error={saveError} />
        {saveStatus === "error" && (
          <div className="mt-2 flex flex-wrap gap-3 px-1 text-[10px]">
            <button type="button" className="font-bold text-fire-deep underline" onClick={onRetrySave}>
              Reintentar guardado
            </button>
            <button type="button" className="text-ink-soft underline" onClick={onExitWithoutSaving}>
              Salir sin guardar los últimos cambios
            </button>
          </div>
        )}
      </div>

      <div className="mt-2.5">
        <StatGrid
          items={[
            hud.scenario
              ? { label: "Tiempo", value: `${Math.max(0, hud.scenario.time).toFixed(1)} s` }
              : hud.tutorial
                ? { label: "Sala", value: `${hud.tutorial.room}/${hud.tutorial.total}` }
                : { label: "Piso", value: String(hud.floor).padStart(2, "0") },
            { label: "Puntos", value: formatScore(hud.score) },
            { label: "Focos", value: String(hud.activeFires), tone: "text-fire-deep" },
          ]}
        />
      </div>

      <div className="mt-2.5 space-y-2.5">
        <MenuSection title="Jugar" icon={PlayIcon}>
          <div className="space-y-1.5">
            <MenuAction
              variant="primary"
              icon={PlayIcon}
              title="Reanudar partida"
              subtitle="Sigue apagando focos."
              onClick={onResume}
              disabled={leaving}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <MenuAction title={hud.tutorial ? "Reiniciar tutorial" : "Reiniciar turno"} icon={RestartIcon} onClick={onRestart} disabled={leaving} />
              <MenuAction title="Récords" icon={TrophyIcon} onClick={onRecords} />
              <MenuAction
                title="Controles"
                icon={KeyboardIcon}
                onClick={onControls}
                className="col-span-2"
              />
            </div>
          </div>
        </MenuSection>

        <AudioSection
          muted={muted}
          onToggleMute={onToggleSound}
          music={music}
          onToggleMusic={onToggleMusic}
          onMusicVolume={onMusicVolume}
          audioSettings={audioSettings}
          onAudioSettingsChange={onAudioSettingsChange}
        />

        <MenuSection title="Pantalla y salida" icon={FullscreenIcon}>
          <div className="space-y-1.5">
            <MenuAction
              icon={isFullscreen ? ExitFullscreenIcon : FullscreenIcon}
              title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
              subtitle={
                fullscreenSupported
                  ? isFullscreen
                    ? "Vuelve a la vista normal del navegador."
                    : "Aprovecha toda la pantalla del móvil."
                  : "El navegador no permite pantalla completa aquí."
              }
              onClick={onToggleFullscreen}
              disabled={!fullscreenSupported}
            />
            <MenuAction
              icon={HomeIcon}
              title={hud.scenario || hud.tutorial ? "Salir al menú de niveles" : leaving ? "Guardando..." : "Guardar y salir"}
              subtitle={hud.scenario ? "Forestal no se guarda. Vuelve a Niveles." : hud.tutorial ? "El tutorial no se guarda. Vuelve a Niveles." : "Guarda la partida y vuelve al menú principal."}
              onClick={hud.scenario || hud.tutorial ? onExitWithoutSaving : onMenu}
              disabled={leaving}
            />
          </div>
        </MenuSection>
      </div>

      {xUnlocked && (
        <div className="mt-2.5">
          <MenuSection title="Extintor Tipo X">
            <ToggleRow
              title="Extintor Tipo X"
              subtitle={
                xEnabled
                  ? "Activado: puedes recogerlo en la sala de la escalera."
                  : "Desactivado: no aparece en los pisos."
              }
              checked={xEnabled}
              onChange={onToggleXEnabled}
            />
          </MenuSection>
        </div>
      )}

      <div className="mt-2.5">
        <MenuSection title="Debug" icon={BugIcon}>
          <ToggleRow
            title="Modo debug"
            subtitle={
              debugMode
                ? "Botón de chinche visible en el HUD, debajo de pausa."
                : "Muestra un botón extra en el HUD para probar el juego."
            }
            icon={BugIcon}
            checked={debugMode}
            onChange={onToggleDebug}
          />
        </MenuSection>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink/12 pt-2.5">
        <span className="text-[9.5px] text-ink-soft/60">La pausa congela la propagación.</span>
        <KeyHint keys={["ESC"]}>para reanudar</KeyHint>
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
  const roof = info.floor === 99;
  return (
    <Modal label="Piso superado">
      <div className="relative overflow-hidden rounded-2xl border border-moss/30 bg-moss/10 px-3 py-3 text-center">
        <p className="eyebrow !text-moss !opacity-90">
          Planta {String(info.floor).padStart(2, "0")} despejada
        </p>
        <h2 className="mt-1.5 font-display text-[30px] font-extrabold leading-[0.9] tracking-tight">
          {roof ? "¡Cima despejada!" : "¡Piso superado!"}
        </h2>
        <p className="mx-auto mt-1.5 max-w-[300px] text-[11.5px] leading-relaxed text-ink-soft/80">
          {roof
            ? "El piso 99 está a salvo. La azotea te espera con una sorpresa."
            : `La escalera ya está abierta. El piso ${String(info.nextFloor).padStart(2, "0")} te espera con más focos.`}
        </p>
      </div>

      <div className="mt-3 flex items-center justify-center gap-2 rounded-xl border border-moss/30 bg-moss/10 px-3 py-2">
        <SparkIcon className="h-4 w-4 text-moss" />
        <span className="font-display text-base font-extrabold text-moss">+{formatScore(info.bonus)}</span>
        <span className="eyebrow !text-moss !opacity-80">bonus de planta</span>
      </div>

      <div className="mt-2.5">
        <StatGrid
          items={[
            { label: "Tiempo", value: `${Math.floor(info.time)}s` },
            { label: "Focos totales", value: String(info.extinguished) },
            { label: "Puntos", value: formatScore(info.score) },
          ]}
        />
      </div>

      <div className="mt-3 space-y-1.5">
        <MenuAction
          variant="primary"
          icon={ArrowUpIcon}
          title={roof ? "Subir a la azotea" : `Subir al piso ${String(info.nextFloor).padStart(2, "0")}`}
          onClick={onContinue}
          disabled={leaving}
        />
        <MenuAction
          icon={HomeIcon}
          title={leaving ? "Guardando..." : "Guardar y salir"}
          onClick={onMenu}
          disabled={leaving}
        />
      </div>

      <div className="mt-2.5">
        <SaveIndicator status={saveStatus} error={saveError} />
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        {saveStatus === "error" ? (
          <button type="button" className="text-[10px] text-ink-soft underline" onClick={onExitWithoutSaving}>
            Salir sin guardar los últimos cambios
          </button>
        ) : (
          <span />
        )}
        <KeyHint keys={["Enter"]}>para subir</KeyHint>
      </div>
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
    <Modal wide label="Fin del turno">
      <div className="flex items-start justify-between gap-3">
        <MenuHeader
          icon={SmokeIcon}
          tone="bg-fire/20"
          eyebrow={result.scenario ? result.scenario.name : "Fin del turno"}
          title={result.scenario ? "Se acabó el tiempo." : "El fuego ganó esta vez."}
          subtitle={result.cause}
        />
        <div className="relative shrink-0">
          <MomoMark className="h-14 w-14 rotate-3 opacity-90" />
          {isRecord && (
            <span className="absolute -right-2 -top-2 rotate-6 rounded-full border border-ink bg-ember px-1.5 py-0.5 text-[7.5px] font-extrabold uppercase tracking-[0.08em]">
              Récord
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-[1.15fr_1fr] gap-2">
        <div className="relative overflow-hidden rounded-2xl border-2 border-ink bg-ink px-3 py-3 text-cream">
          <p className="eyebrow !text-cream/55">Puntuación final</p>
          <p className="tabular mt-1 font-display text-[32px] font-extrabold leading-none text-ember">
            {formatScore(result.score)}
          </p>
          <p className="mt-1 text-[9px] font-medium uppercase tracking-[0.1em] text-cream/50">
            {result.scenario
              ? `${result.scenario.time.toFixed(1)} s · ${result.extinguished} focos · ${result.scenario.waves} oleadas · Control ${result.scenario.upgrade}`
              : `Piso ${String(result.floor).padStart(2, "0")} · ${result.extinguished} focos`}
          </p>
          <FlameIcon className="absolute -right-2 -top-1 h-12 w-12 text-fire/35" />
        </div>
        <div className="rounded-2xl border border-ink/12 bg-white/45 p-2">
          <p className="eyebrow !opacity-55">{result.scenario ? "Tu marca" : "Mejores turnos"}</p>
          <div className="mt-1">
            {result.scenario ? (
              <div className="px-1 py-1 text-ink">
                <p className="tabular font-display text-[22px] font-extrabold leading-none">
                  {formatScore(result.score)}
                </p>
                <p className="mt-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-ink-soft/70">
                  {isRecord ? "¡Nuevo récord!" : "Sigue intentándolo"}
                </p>
                <p className="mt-1 text-[9px] leading-snug text-ink-soft/65">
                  Intensidad final {result.scenario.intensity.toFixed(1)} de 5.
                </p>
              </div>
            ) : (
              <HighScoreTable scores={scores} compact highlightId={scores[0]?.id} />
            )}
          </div>
        </div>
      </div>

      <div className="mt-3 space-y-1.5">
        <MenuAction
          variant="primary"
          icon={RestartIcon}
          title={result.scenario ? "Reintentar escenario" : "Jugar otro turno"}
          subtitle={result.scenario ? "Vuelve al claro y aguanta más tiempo." : "Vuelve a empezar con más calma."}
          onClick={onRestart}
        />
        <div className="grid grid-cols-2 gap-1.5">
          <MenuAction icon={TrophyIcon} title="Récords" onClick={onRecords} />
          <MenuAction icon={HomeIcon} title={result.scenario ? "Menú de niveles" : "Menú principal"} onClick={onMenu} />
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-[9px] font-medium text-ink-soft/55">
        <span className="flex items-center gap-1.5">
          <SmokeIcon className="h-3 w-3" /> El humo frena a Momo; aléjate para recuperarte.
        </span>
        <KeyHint keys={["Enter"]}>otro turno</KeyHint>
      </div>
    </Modal>
  );
}
