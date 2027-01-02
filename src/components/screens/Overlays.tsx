import { bindings } from "@/game/input/controls";
import { chapter } from "@/game/dialogue/story";
import { has } from "@/game/rules/unlocks";
import { agenda } from "@/game/rules/agenda";
import { useState } from "react";
import { cn } from "@/utils/cn";
import type { DuelResult, FloorClearInfo, GameOverInfo, HudState, LevelInfo } from "@/game/engine";
import type { ScoreEntry } from "@/game/save/storage";
import type { SaveStatus } from "@/hooks/useProgress";
import { formatScore } from "@/game/save/storage";
import SaveIndicator from "../hud/SaveIndicator";
import MapView from "../map/MapView";
import { objective } from "../hud/GameHud";
import { KeyHint, MenuAction, MenuHeader, Modal, StatGrid, NavCard } from "../ui/Menu";
import { ExtinguisherIcon, ArrowUpIcon, CheckIcon, FlameIcon, GearIcon, HomeIcon, AlbumIcon, PauseIcon, MomoMark, PlayIcon, RestartIcon, SmokeIcon, SparkIcon, TrophyIcon, FoxIcon, GoalIcon, HelpIcon, RabbitIcon, BackpackIcon, PetIcon, MapIcon } from "../ui/Icons";
import { TOP_FLOOR } from "@/game/tower/tower";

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

/** Mapa de cualquier sitio, a pantalla completa. Al aire libre y en calma, en directo. */
export function RouteMapOverlay({ hud, level, heroColor, onClose, onPicnic, onGuide }: {
  hud: HudState; level: LevelInfo | null; heroColor: string; onClose: () => void; onPicnic: (id: string) => void;
  onGuide: (spot: { name: string; x: number; z: number } | null) => void;
}) {
  if (!level) return null;
  const { landmarks, paved, zoned, layoutName } = level;
  const time = `${Math.floor(hud.lolaLeft / 60)}:${String(hud.lolaLeft % 60).padStart(2, "0")}`;
  const title = landmarks ? paved ? layoutName : hud.folk ? "Mapa de Lola" : "Mapa del Forestal" : zoned ? layoutName : "Mapa del piso";
  const note = landmarks
    ? paved ? "Toca un sitio para saber qué es y cómo llegar." : hud.folk ? "Toca a quien busques y su flecha te lleva." : `Toca un sitio y te llevo. Pasea con Lola ${time} más y verás también a los vecinos.`
    : zoned ? "Las letras son extintores: elige el que pida el fuego." : "Las letras son extintores. Los pasos turquesa son atajos.";
  return <MapView hud={hud} level={level} heroColor={heroColor} title={title} note={note} onClose={onClose} onPicnic={onPicnic} onGuide={onGuide} />;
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
        <p className="mt-0.5 text-[13px] text-ink-soft/70">
          Completa un turno de bombero para entrar en la lista.
        </p>
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border border-ink/15 bg-white/30">
      <div className="grid grid-cols-[26px_1fr_52px_74px] items-center gap-1 border-b border-ink/12 bg-ink/6 px-2 py-1.5 text-[11px] font-bold text-ink-soft/65">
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
              "grid h-4.5 w-4.5 place-items-center rounded font-display text-[12px] font-extrabold",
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
            <p className="truncate font-display text-[14px] font-bold leading-tight">
              {entry.hero ?? "Momo"}
            </p>
            <p className="text-[11px] leading-tight text-ink-soft/55">
              {new Date(entry.date).toLocaleDateString("es-ES", {
                day: "2-digit",
                month: "short",
              })}
            </p>
          </div>
          <span className="tabular text-center text-[13px] font-semibold text-ink-soft">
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
      {confirmClear ? (
        <div className="set-group mt-3">
          <p className="set-name px-1">¿Borrar todos los récords?</p>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <MenuAction title="Cancelar" onClick={() => setConfirmClear(false)} />
            <MenuAction variant="danger" title="Sí, borrar" onClick={() => { onClear(); setConfirmClear(false); }} />
          </div>
        </div>
      ) : scores.length > 0 && <MenuAction variant="ghost" title="Borrar historial" onClick={() => setConfirmClear(true)} className="mt-3" />}
      <MenuAction variant="primary" icon={CheckIcon} title="Listo" onClick={onClose} className="mt-3" />
    </Modal>
  );
}

interface PauseProps {
  hud: HudState;
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onRecords: () => void;
  onSettings: () => void;
  onHelp: () => void;
  onAgenda: () => void;
  onTraining: () => void;
  onBag?: () => void;
  /** Solo si ya lo repararon. */
  onPet?: () => void;
  petNote?: string;
  onMap: () => void;
  saveStatus: SaveStatus;
  saveError: string | null;
  onRetrySave: () => void;
  onExitWithoutSaving: () => void;
  leaving: boolean;
}

export function PauseOverlay({
  hud, onResume, onRestart, onMenu, onRecords, onSettings, onHelp, onAgenda, onTraining, onBag, onPet, petNote, onMap, saveStatus, saveError, onRetrySave, onExitWithoutSaving, leaving,
}: PauseProps) {
  const unsaved = !!hud.scenario || !!hud.tutorial || !!hud.visit;
  // La misión de la historia manda; si no hay, lo que pida el lugar.
  const goal = hud.lesson ? `${hud.lesson.title}: ${hud.lesson.text}` : objective(hud);
  const due = !has("agenda") ? 0 : agenda.daily.filter((item) => !item.done).length;
  return (
    <Modal label="Pausa">
      <MenuHeader icon={PauseIcon} title="Pausa" subtitle="El fuego te espera quietecito." />
      <div className="pause-top mt-4">
        <StatGrid
          items={[
            hud.tutorial ? { label: "Sala", value: `${hud.tutorial.room}/${hud.tutorial.total}` }
              : hud.scenario ? !has("oleadas") ? { label: "Monedas", value: String(hud.coins ?? 0) } : { label: "Oleadas", value: String(hud.scenario.wave) }
                : { label: "Piso", value: String(hud.floor).padStart(2, "0") },
            { label: "Puntos", value: formatScore(hud.scenario ? hud.scenario.points : hud.score) },
            { label: "Focos", value: String(hud.activeFires), tone: "text-fire-deep" },
          ]}
        />
        {(goal || hud.scenario || hud.xUsed) && (
          <ul className="pause-notes">
            {goal && <li><GoalIcon className="h-4 w-4" />{goal}</li>}
            {hud.scenario && (has("oleadas") || hud.scenario.calmed > 0) && <li><RabbitIcon className="h-4 w-4" />{hud.scenario.calmed === 1 ? "1 conejo calmado" : `${hud.scenario.calmed} conejos calmados`}</li>}
            {hud.scenario?.companion && <li>{hud.scenario.companionKind === "lola" ? <RabbitIcon className="h-4 w-4" /> : <FoxIcon className="h-4 w-4" />}{hud.scenario.companion} te acompaña.</li>}
            {hud.xUsed && <li><TrophyIcon className="h-4 w-4" />Usaste el Tipo X: este turno no cuenta para los récords.</li>}
          </ul>
        )}
      </div>
      <div className="pause-menu mt-4 space-y-3">
        <MenuAction variant="primary" icon={PlayIcon} title="Seguir jugando" onClick={onResume} disabled={leaving} />
        <div className="nav-cards">
          {has("agenda") && <NavCard title="Agenda" note={due ? `${due} para hoy` : "Al día"} icon={AlbumIcon} tone="#f3b04a" onClick={onAgenda} />}
          {has("mejoras") && !hud.tutorial && <NavCard title="Mejoras" note="Mi entrenamiento" icon={ExtinguisherIcon} tone="#e58a7a" onClick={onTraining} />}
          {onBag && has("mochila") && <NavCard title="Mochila" note="Lo que llevas" icon={BackpackIcon} tone="#ed8a5a" onClick={onBag} />}
          {onPet && <NavCard title="MiPudu" note={petNote ?? ""} icon={PetIcon} tone="#7cc6a6" onClick={onPet} />}
          {!hud.tutorial && <NavCard title="Mapa" note="Dónde ir" icon={MapIcon} tone="#8fc08a" onClick={onMap} />}
          <NavCard title="Ajustes" note="A tu gusto" icon={GearIcon} tone="#9fc2b5" onClick={onSettings} />
        </div>
        <MenuAction
          icon={HomeIcon}
          title={unsaved ? "Salir al menú de niveles" : leaving ? "Guardando..." : "Guardar y salir"}
          subtitle={hud.visit ? "Lo revisado se conserva." : hud.scenario ? "Tus puntos y mejoras se conservan." : hud.tutorial ? "El tutorial no se guarda." : undefined}
          onClick={unsaved ? onExitWithoutSaving : onMenu}
          disabled={leaving}
        />
        <div className="nav-more">
          <button type="button" onClick={onHelp}><HelpIcon className="h-4 w-4" />Ayuda</button>
          <button type="button" onClick={onRecords}><TrophyIcon className="h-4 w-4" />Récords</button>
          <button type="button" onClick={onRestart} disabled={leaving}><RestartIcon className="h-4 w-4" />{hud.tutorial ? "Reiniciar tutorial" : "Reiniciar turno"}</button>
        </div>
      </div>
      {!unsaved && (
        <div className="mt-4">
          <SaveIndicator status={saveStatus} error={saveError} />
          {saveStatus === "error" && (
            <div className="mt-2 flex flex-wrap gap-4 text-[13px]">
              <button type="button" className="font-bold text-fire-deep underline" onClick={onRetrySave}>Reintentar guardado</button>
              <button type="button" className="text-ink-soft underline" onClick={onExitWithoutSaving}>Salir sin guardar los últimos cambios</button>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/** Resultado del desafío de Anya, lado a lado. */
export function DuelOverlay({ result, onRematch, onContinue }: {
  result: DuelResult & { record: boolean }; onRematch: () => void; onContinue: () => void;
}) {
  const minutes = `${Math.floor(result.time / 60)}:${String(Math.floor(result.time % 60)).padStart(2, "0")}`;
  const rows = [["Focos", result.me.fires, result.them.fires, result.fires], ["Conejos", result.me.rabbits, result.them.rabbits, result.rabbits]] as const;
  return (
    <Modal label="Resultado del desafío">
      <MenuHeader
        icon={result.won ? TrophyIcon : FlameIcon}
        tone={result.won ? "bg-ember" : "bg-clay"}
        title={result.won ? `¡Le ganaste a ${result.rival}!` : `${result.rival} fue más rápido`}
        subtitle={result.won ? `Dificultad ${result.level.toLowerCase()} en ${minutes}.${result.record ? " ¡Tu mejor tiempo!" : ""}` : "Por poco. Dice que te guarda la revancha."}
      />
      <table className="duel-table">
        <thead><tr><th /><th>Tú</th><th>{result.rival}</th></tr></thead>
        <tbody>
          {rows.map(([label, me, them, goal]) => (
            <tr key={label}><th>{label}</th><td className={me >= goal ? "is-done" : ""}>{me}/{goal}</td><td className={them >= goal ? "is-done" : ""}>{them}/{goal}</td></tr>
          ))}
        </tbody>
      </table>
      {result.reward > 0 && <p className="mt-3 text-center font-display text-[15px] font-extrabold text-moss">+{result.reward} puntos para el campamento</p>}
      <div className="mt-4 space-y-3">
        <MenuAction variant="primary" icon={RestartIcon} title="Revancha" onClick={onRematch} />
        <MenuAction icon={HomeIcon} title="Volver al campamento" onClick={onContinue} />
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
  const roof = info.floor >= TOP_FLOOR;
  return (
    <Modal label="Piso superado">
      <div className="relative overflow-hidden rounded-2xl border border-moss/30 bg-moss/10 px-3 py-3 text-center">
        <p className="eyebrow !text-moss !opacity-90">
          Planta {String(info.floor).padStart(2, "0")} despejada
        </p>
        <h2 className="mt-1.5 font-display text-[30px] font-extrabold leading-[0.9] tracking-tight">
          {roof ? "¡Cima despejada!" : "¡Piso superado!"}
        </h2>
        <p className="mx-auto mt-1.5 max-w-[300px] text-[14px] leading-relaxed text-ink-soft/80">
          {roof
            ? "El piso 30 está a salvo. La azotea te espera con una sorpresa."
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
          <button type="button" className="text-[12px] text-ink-soft underline" onClick={onExitWithoutSaving}>
            Salir sin guardar los últimos cambios
          </button>
        ) : (
          <span />
        )}
        {!bindings.touch && !bindings.pad && <KeyHint keys={["Enter"]}>para subir</KeyHint>}
      </div>
    </Modal>
  );
}

export function GameOverOverlay({
  result,
  scores,
  isRecord,
  usedX,
  onRestart,
  onMenu,
  onRecords,
}: {
  result: GameOverInfo;
  usedX: boolean;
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
          eyebrow={result.arcade ? "Reserva en apuros" : result.scenario ? result.scenario.name : "Fin del turno"}
          title={result.arcade ? "Hiciste todo lo posible." : result.scenario ? "Se acabó el tiempo." : "El fuego ganó esta vez."}
          subtitle={result.cause}
        />
        <div className="relative shrink-0">
          <MomoMark className="h-14 w-14 rotate-3 opacity-90" />
          {isRecord && (
            <span className="absolute -right-2 -top-2 rotate-6 rounded-full border border-ink bg-ember px-1.5 py-0.5 text-[11px] font-extrabold">
              Récord
            </span>
          )}
        </div>
      </div>

      {result.advice && <p className="advice"><b>Para la próxima</b>{result.advice}</p>}
      <div className="mt-3 grid gap-2 min-[480px]:grid-cols-[1.15fr_1fr]">
        <div className="relative overflow-hidden rounded-2xl border-2 border-ink bg-ink px-3 py-3 text-cream">
          <p className="eyebrow !text-cream/55">Puntuación final</p>
          <p className="tabular mt-1 font-display text-[32px] font-extrabold leading-none text-ember">
            {formatScore(result.score)}
          </p>
          <p className="mt-1 text-[12px] font-medium text-cream/50">
            {result.scenario
              ? `${result.scenario.time.toFixed(1)} s · ${result.extinguished} focos · ${result.scenario.waves} oleadas · Control ${result.scenario.upgrade}`
              : result.arcade ? `${result.extinguished} focos · ${result.saved ?? 0} a salvo` : `Piso ${String(result.floor).padStart(2, "0")} · ${result.extinguished} focos`}
          </p>
          {!!result.coins && <p className="mt-1.5 text-[15px] font-bold text-ember">+{result.coins} monedas</p>}
          <FlameIcon className="absolute -right-2 -top-1 h-12 w-12 text-fire/35" />
        </div>
        <div className="rounded-2xl border border-ink/12 bg-white/45 p-2">
          <p className="eyebrow !opacity-55">{result.scenario || result.arcade ? "Tu marca" : "Mejores turnos"}</p>
          <div className="mt-1">
            {result.scenario || result.arcade ? (
              <div className="px-1 py-1 text-ink">
                <p className="tabular font-display text-[22px] font-extrabold leading-none">
                  {formatScore(result.score)}
                </p>
                <p className="mt-1 text-[12px] font-semibold text-ink-soft/70">
                  {usedX ? "No cuenta" : isRecord ? "¡Nuevo récord!" : "Sigue intentándolo"}
                </p>
                {result.scenario && <p className="mt-1 text-[12px] leading-snug text-ink-soft/65">
                  Intensidad final {result.scenario.intensity.toFixed(1)} de 5.
                </p>}
              </div>
            ) : (
              <HighScoreTable scores={scores} compact highlightId={scores[0]?.id} />
            )}
          </div>
        </div>
      </div>

      {usedX && <p className="debug-note mt-3">Usaste el extintor Tipo X: este turno no cuenta para los récords.</p>}
      <div className="mt-3 space-y-1.5">
        <MenuAction
          variant="primary"
          icon={RestartIcon}
          title={result.arcade ? "Volver a intentarlo" : result.scenario ? "Reintentar escenario" : "Jugar otro turno"}
          subtitle={result.arcade ? "Cada animal cuenta." : result.scenario ? "Vuelve al claro y aguanta más tiempo." : "Vuelve a empezar con más calma."}
          onClick={onRestart}
        />
        <div className="grid grid-cols-2 gap-1.5">
          <MenuAction icon={TrophyIcon} title="Récords" onClick={onRecords} />
          <MenuAction icon={HomeIcon} title={result.arcade ? "Arcade" : result.scenario ? "Menú de niveles" : chapter() === "vuelta" ? "Volver a la plaza" : "Menú principal"} onClick={onMenu} />
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 text-[12px] font-medium text-ink-soft/55">
        {!bindings.touch && !bindings.pad && <KeyHint keys={["Enter"]}>otro turno</KeyHint>}
      </div>
    </Modal>
  );
}
