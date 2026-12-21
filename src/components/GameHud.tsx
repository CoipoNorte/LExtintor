import { cn } from "@/utils/cn";
import type { LayoutProfile } from "@/game/controls";
import type { HudState, LevelInfo } from "@/game/engine";
import { formatScore } from "@/game/storage";
import {
  EXTINGUISHER_MAP_COLORS,
  EXTINGUISHER_NAMES,
  EXTINGUISHER_VISUALS,
} from "@/game/extinguishers";
import {
  BugIcon,
  ClockIcon,
  ExitFullscreenIcon,
  FlameIcon,
  FullscreenIcon,
  MapIcon,
  PauseIcon,
  StairsIcon,
} from "./Icons";

export interface ToastItem {
  id: number;
  message: string;
  kind: "fire" | "good" | "info";
}

interface GameHudProps {
  hud: HudState;
  level: LevelInfo | null;
  isTouch: boolean;
  portrait: boolean;
  toasts: ToastItem[];
  layout: LayoutProfile;
  onPause: () => void;
  onOpenMap: () => void;
  fullscreenSupported: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  debugMode: boolean;
  onOpenDebug: () => void;
  onAdvanceTutorial: () => void;
  onScenarioDialogueAction?: (optionId?: string) => void;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/** Color de letra legible sobre cada color de estación del minimapa. */
const MAP_INK: Record<string, string> = {
  A: "#1c150f",
  B: "#1c150f",
  ABC: "#ffffff",
  BC: "#1c150f",
  D: "#1c150f",
  K: "#1c150f",
  X: "#1c150f",
};

/** Carita del Conejo Científico para la nube de diálogo. */
function ScientistFace() {
  return (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute -bottom-[26px] left-[39px] z-10 flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border-2 border-ink/80 bg-[#f6f0e6] shadow-[2px_2px_0_rgba(24,16,10,0.35)]"
    >
      <svg viewBox="0 0 36 36" className="h-full w-full">
        {/* orejas */}
        <ellipse cx="12.5" cy="8" rx="3.4" ry="7.5" fill="#f6f0e6" stroke="#2a2119" strokeWidth="1.2" />
        <ellipse cx="23.5" cy="8" rx="3.4" ry="7.5" fill="#f6f0e6" stroke="#2a2119" strokeWidth="1.2" />
        <ellipse cx="12.5" cy="8" rx="1.4" ry="4.6" fill="#dfa5b4" />
        <ellipse cx="23.5" cy="8" rx="1.4" ry="4.6" fill="#dfa5b4" />
        {/* cabeza */}
        <ellipse cx="18" cy="22" rx="10.5" ry="9" fill="#f6f0e6" stroke="#2a2119" strokeWidth="1.2" />
        {/* mejillas */}
        <ellipse cx="10.8" cy="25" rx="2.2" ry="1.3" fill="#dfa5b4" />
        <ellipse cx="25.2" cy="25" rx="2.2" ry="1.3" fill="#dfa5b4" />
        {/* anteojos de científico */}
        <circle cx="13.6" cy="21.5" r="3.4" fill="#ffffff" fillOpacity="0.55" stroke="#1d1d22" strokeWidth="1.5" />
        <circle cx="22.4" cy="21.5" r="3.4" fill="#ffffff" fillOpacity="0.55" stroke="#1d1d22" strokeWidth="1.5" />
        <line x1="17" y1="21.3" x2="19" y2="21.3" stroke="#1d1d22" strokeWidth="1.5" />
        {/* ojos y nariz */}
        <circle cx="13.7" cy="21.8" r="1.3" fill="#24191a" />
        <circle cx="22.3" cy="21.8" r="1.3" fill="#24191a" />
        <ellipse cx="18" cy="24.6" rx="1.5" ry="1.1" fill="#dd7e91" />
      </svg>
    </span>
  );
}

export function Minimap({
  hud,
  level,
  className = "",
  expanded = false,
  compact = false,
}: {
  hud: HudState;
  level: LevelInfo | null;
  className?: string;
  expanded?: boolean;
  compact?: boolean;
}) {
  const width = level?.width ?? 26;
  const depth = level?.depth ?? 19.5;
  const toX = (x: number) => ((x + width / 2) / width) * 184 + 8;
  const toY = (z: number) => ((z + depth / 2) / depth) * 136 + 8;
  return (
    <div className={cn("overflow-hidden p-1", className)}>
      {!compact && (
        <div className="mb-1 flex items-center justify-between px-0.5">
          <span className="flex items-center gap-0.5 text-[7px] font-bold uppercase tracking-[0.14em] text-cream/70">
            <MapIcon className="h-2.5 w-2.5" /> {expanded ? "Plano de rescate" : "Mapa"}
          </span>
          <span className="flex items-center gap-0.5 text-[7px] font-bold uppercase tracking-[0.12em] text-ember">
            <FlameIcon className="h-2.5 w-2.5" /> {hud.activeFires}
          </span>
        </div>
      )}
      <svg
        viewBox="0 0 200 152"
        className="block h-auto w-full"
        role="img"
        aria-label="Plano de la planta"
      >
        <rect x="2" y="2" width="196" height="148" rx="5" fill="#211913" stroke="rgba(245,236,218,0.16)" />
        {level?.rooms.map((room) => (
          <rect
            key={room.id}
            x={toX(room.x0)}
            y={toY(room.z0)}
            width={toX(room.x1) - toX(room.x0)}
            height={toY(room.z1) - toY(room.z0)}
            fill={room.rug}
            opacity={0.72}
            stroke="rgba(24,18,13,0.5)"
            strokeWidth={0.7}
          />
        ))}
        {level?.obstacles.map((obstacle, index) => (
          <rect
            key={`o-${index}`}
            x={toX(obstacle.x - obstacle.w / 2)}
            y={toY(obstacle.z - obstacle.d / 2)}
            width={(obstacle.w / width) * 184}
            height={(obstacle.d / depth) * 136}
            rx="0.6"
            fill="#3e372e"
            opacity="0.55"
          />
        ))}
        {level?.walls.map((wall, index) => (
          <rect
            key={`w-${index}`}
            x={toX(wall.x - wall.w / 2)}
            y={toY(wall.z - wall.d / 2)}
            width={Math.max(1, (wall.w / width) * 184)}
            height={Math.max(1, (wall.d / depth) * 136)}
            fill="#eadfc9"
            stroke="#2b2119"
            strokeWidth="0.4"
          />
        ))}
        {level?.portals.map((portal) => (
          <rect
            key={portal.id}
            x={toX(portal.x - portal.w / 2)}
            y={toY(portal.z - portal.d / 2)}
            width={(portal.w / width) * 184}
            height={(portal.d / depth) * 136}
            fill={portal.shortcut ? "#65d9c3" : "#ebc78b"}
          />
        ))}

        {/* Escalera: icono de escalones, dorado cuando está abierta. */}
        <g transform={`translate(${toX(hud.stairs.x)} ${toY(hud.stairs.z)})`}>
          <title>{hud.cleared ? "Escalera abierta" : "Escalera bloqueada"}</title>
          <rect
            x="-7"
            y="-7"
            width="14"
            height="14"
            rx="3"
            fill={hud.cleared ? "#f3b04a" : "#5d5245"}
            stroke={hud.cleared ? "#2b2119" : "#d8cebb"}
            strokeWidth="1.2"
          />
          <path
            d="M-4 3.6 H-1.4 V1.2 H1.2 V-1.2 H4"
            fill="none"
            stroke={hud.cleared ? "#2b2119" : "#efe6d6"}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        {level?.debris.map((debris, index) => (
          <g
            key={`d-${index}`}
            transform={`translate(${toX(debris.x)} ${toY(debris.z)})`}
          >
            <title>Escombros</title>
            <rect
              x={-Math.max(4, (debris.w / width) * 184 / 2)}
              y={-Math.max(4, (debris.d / depth) * 136 / 2)}
              width={Math.max(8, (debris.w / width) * 184)}
              height={Math.max(8, (debris.d / depth) * 136)}
              rx="2"
              fill="#4a4038"
              stroke="#e6a23c"
              strokeWidth="1.1"
            />
            <path d="M-2.5 -2.5 L2.5 2.5 M2.5 -2.5 L-2.5 2.5" stroke="#e6a23c" strokeWidth="1.1" strokeLinecap="round" />
          </g>
        ))}
        {hud.npcs.map((npc, index) => {
          const color = npc.state === "panic" ? "#ffd9b0" : npc.state === "safe" ? "#88c78e" : "#65d9c3";
          return (
            <g
              key={`npc-${index}`}
              transform={`translate(${toX(npc.x)} ${toY(npc.z)})`}
              opacity={npc.state === "panic" ? 1 : 0.9}
            >
              <title>
                {npc.state === "panic" ? "Conejito en pánico" : npc.state === "safe" ? "Conejito a salvo" : "Conejito en camino"}
              </title>
              <ellipse cx="-1.7" cy="-4.2" rx="1" ry="3" fill={color} stroke="#2b2119" strokeWidth="0.8" />
              <ellipse cx="1.7" cy="-4.2" rx="1" ry="3" fill={color} stroke="#2b2119" strokeWidth="0.8" />
              <circle r="3.2" fill={color} stroke="#2b2119" strokeWidth="0.9" />
              {npc.state === "panic" ? (
                <path d="M-1 -0.2 H1 M0 -1.2 V1.8" stroke="#2b2119" strokeWidth="0.9" strokeLinecap="round" />
              ) : (
                <>
                  <circle cx="-1.1" cy="-0.3" r="0.5" fill="#241b14" />
                  <circle cx="1.1" cy="-0.3" r="0.5" fill="#241b14" />
                </>
              )}
            </g>
          );
        })}

        {/* Extintores: ficha con la letra del tipo y su color característico. */}
        {level?.stations.map((station, index) => {
          const sx = toX(station.x);
          const sy = toY(station.z);
          const half = expanded ? 7 : 6;
          const label = station.extinguisher === "X" ? "X" : station.extinguisher;
          return (
            <g key={`station-${station.room}-${index}`} transform={`translate(${sx} ${sy})`}>
              <title>{`Extintor ${EXTINGUISHER_NAMES[station.extinguisher]}`}</title>
              <rect
                x={-half}
                y={-half}
                width={half * 2}
                height={half * 2}
                rx="3"
                fill={EXTINGUISHER_MAP_COLORS[station.extinguisher]}
                stroke="#16120d"
                strokeWidth="1.4"
              />
              <text
                x="0"
                y="0.4"
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={label.length > 1 ? 5.8 : 8.5}
                fontWeight="800"
                fill={MAP_INK[station.extinguisher] ?? "#1c150f"}
                style={{ fontFamily: "ui-sans-serif, system-ui, sans-serif" }}
              >
                {label}
              </text>
            </g>
          );
        })}

        {hud.fires.map((fire, index) => (
          <g
            key={`${fire.x}-${fire.z}-${index}`}
            transform={`translate(${toX(fire.x)} ${toY(fire.z)})`}
          >
            <title>{`Fuego ${fire.fireType}`}</title>
            <circle r="8" fill="#ed6a36" opacity="0.25">
              <animate attributeName="r" values="6.5;9;6.5" dur="1.1s" repeatCount="infinite" />
              <animate attributeName="opacity" values="0.34;0.08;0.34" dur="1.1s" repeatCount="infinite" />
            </circle>
            <path
              d="M0.4 -6.4 C2.6 -3.3 4.4 -1.6 4.4 1.2 A4.4 4.4 0 0 1 -4.4 1.2 C-4.4 -1.2 -2.4 -2.8 -1 -5.2 C-0.4 -3.8 0.2 -3 1 -2.6 C1.2 -4 1.1 -5.4 0.4 -6.4 Z"
              fill="#ff8a4b"
              stroke="#2b2119"
              strokeWidth="1"
              strokeLinejoin="round"
            />
            <path
              d="M0.2 -1.6 C1.4 0 2 0.9 2 1.8 A2 2 0 0 1 -2 1.8 C-2 0.8 -1.2 -0.1 -0.2 -1.4 Z"
              fill="#ffd66b"
            />
          </g>
        ))}

        {/* Momo: ratón con casco amarillo para distinguirlo de los conejitos. */}
        <g transform={`translate(${toX(hud.playerX)} ${toY(hud.playerZ)})`}>
          <title>Momo</title>
          <circle r="7" fill="#f5ecda" opacity="0.16" />
          <circle cx="-2.8" cy="-3.4" r="1.9" fill="#f5ecda" stroke="#241b14" strokeWidth="1" />
          <circle cx="2.8" cy="-3.4" r="1.9" fill="#f5ecda" stroke="#241b14" strokeWidth="1" />
          <circle r="3.7" fill="#f5ecda" stroke="#241b14" strokeWidth="1.2" />
          <path d="M-3.4 -0.6 A3.4 3.4 0 0 1 3.4 -0.6 Z" fill="#f4b63b" stroke="#241b14" strokeWidth="0.8" />
          <circle cx="-1.2" cy="0.6" r="0.6" fill="#241b14" />
          <circle cx="1.2" cy="0.6" r="0.6" fill="#241b14" />
        </g>
      </svg>
    </div>
  );
}

export default function GameHud({
  hud,
  level,
  toasts,
  layout,
  onPause,
  onOpenMap,
  fullscreenSupported,
  isFullscreen,
  onToggleFullscreen,
  debugMode,
  onOpenDebug,
  onAdvanceTutorial,
  onScenarioDialogueAction,
}: GameHudProps) {
  const seconds = Math.max(0, Math.ceil(hud.spreadRemaining));
  const danger = hud.nearHeat;
  const extinguisherVisual = EXTINGUISHER_VISUALS[hud.extinguisher];
  const tutorial = hud.tutorial;
  const scenario = hud.scenario;
  const scenarioTime = scenario ? Math.max(0, scenario.time) : 0;
  const cloudInner = tutorial ? (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="rounded-full bg-sage/40 px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-[0.12em] text-ink">
          {tutorial.speaker}
        </span>
        <span className="rounded-full border border-ink/20 bg-white/60 px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em] text-ink-soft">
          {tutorial.done
            ? "¡Completo!"
            : tutorial.phase === "guide"
              ? "Siguiente cuarto"
              : `Fuego ${tutorial.fireType}`}
        </span>
        {tutorial.pages > 1 && (
          <span className="ml-auto tabular text-[8px] font-bold text-ink-soft/60">
            {tutorial.page}/{tutorial.pages}
          </span>
        )}
      </div>
      <p className="mt-1.5 text-[11px] font-semibold leading-snug">
        {tutorial.message.slice(0, tutorial.revealed)}
      </p>
      {tutorial.canAdvance && tutorial.revealed >= tutorial.message.length && (
        <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.08em] text-fire-deep">
          Toca aquí o pulsa Acción para seguir ▸
        </p>
      )}
    </>
  ) : null;
  return (
    <>
      {danger && <div className="heat-flash pointer-events-none absolute inset-0 z-[8]" />}

      {!danger && hud.panic > 12 && (
        <div
          className="smoke-vignette pointer-events-none absolute inset-0 z-[7] transition-opacity duration-500"
          style={{ opacity: Math.min(0.85, hud.panic / 125) }}
        />
      )}

      {/* HUD compacto: estado arriba a la izquierda, mapa y botones en su posición personalizada. */}
      <div className="pointer-events-none absolute inset-0 z-30">
        <div className="hud-safe flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col items-start gap-1">
            <div className="hud-glass flex items-center gap-2 px-2.5 py-1.5">
              <span className="font-display text-[11px] font-extrabold uppercase leading-none tracking-[0.08em] text-cream/90">
                {tutorial ? "Tutorial" : scenario ? scenario.name : `Piso ${pad(hud.floor)}`}
              </span>
              <span className="h-3 w-px bg-cream/20" />
              <span className="tabular font-display text-[13px] font-extrabold leading-none text-ember">
                {formatScore(scenario ? scenario.points : hud.score)}
              </span>
              <span className="text-[8px] font-bold uppercase tracking-[0.1em] text-cream/50">pts</span>
            </div>

            <div className="hud-glass flex items-center gap-2 px-2 py-1">
              <span className="flex items-center gap-1">
                <FlameIcon className={cn("h-3 w-3 text-fire", danger && "animate-flicker")} />
                <span className="tabular font-display text-[11px] font-extrabold leading-none text-cream">
                  {hud.activeFires}
                </span>
                <span className="text-[8.5px] font-medium text-cream/55">focos</span>
              </span>
              <span className="h-3 w-px bg-cream/15" />
              {tutorial ? (
                <span className="tabular text-[10px] font-semibold leading-none text-cream/90">
                  Sala {tutorial.room}/{tutorial.total}
                </span>
              ) : scenario ? (
                <span className="flex items-center gap-1">
                  <ClockIcon className={cn("h-3 w-3", scenario.waveActive && scenarioTime <= 5 ? "text-fire animate-flicker" : "text-ember/90")} />
                  <span
                    className={cn(
                      "tabular text-[10px] font-semibold leading-none",
                      scenario.waveActive && scenarioTime <= 5 ? "text-fire" : "text-cream/90",
                    )}
                  >
                    {scenario.timedOut
                      ? "Conejos bomberos"
                      : scenario.waveActive
                        ? `${scenarioTime.toFixed(1)} s`
                        : "En calma"}
                  </span>
                </span>
              ) : (
                <span className="flex items-center gap-1">
                  <ClockIcon className="h-3 w-3 text-ember/90" />
                  <span
                    className={cn(
                      "tabular text-[10px] font-semibold leading-none",
                      seconds <= 15 ? "text-fire" : "text-cream/90"
                    )}
                  >
                    {pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}
                  </span>
                </span>
              )}
              <span className="h-3 w-px bg-cream/15" />
              <span
                className="rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-extrabold leading-none shadow-[1px_1px_0_rgba(0,0,0,0.45)]"
                style={{
                  background: extinguisherVisual.body,
                  color: extinguisherVisual.bandText,
                  borderColor: extinguisherVisual.band,
                }}
                title={`Extintor actual: ${EXTINGUISHER_NAMES[hud.extinguisher]}`}
              >
                {hud.extinguisher}
              </span>
            </div>

            {scenario && (
              <div className="hud-glass flex items-center gap-2 px-2 py-1">
                <span className="text-[8px] font-bold uppercase tracking-[0.1em] text-cream/55">Intensidad</span>
                <span className="flex gap-0.5" aria-label={`Intensidad ${scenario.intensity.toFixed(1)} de 5`}>
                  {[1, 2, 3, 4, 5].map((step) => (
                    <span
                      key={step}
                      className={cn(
                        "h-2 w-2.5 rounded-sm",
                        scenario.intensity >= step
                          ? scenario.intensity >= 4
                            ? "bg-fire"
                            : "bg-ember"
                          : "bg-cream/15",
                      )}
                    />
                  ))}
                </span>
              </div>
            )}
          </div>
        </div>

        {!scenario && (
          <div
            className="pointer-events-auto absolute flex flex-col items-end gap-1"
            style={{
              left: `${layout.minimap.x * 100}%`,
              top: `${layout.minimap.y * 100}%`,
              transform: "translate(-50%, -50%)",
            }}
          >
            <button
              type="button"
              onClick={onOpenMap}
              aria-label="Abrir mapa"
              title="Abrir mapa (Tab)"
              className="hud-minimap-card"
              style={{
                width: `min(45vw, calc(clamp(82px, 12vw, 112px) * ${layout.minimapScale}))`,
              }}
            >
              <Minimap hud={hud} level={level} compact />
            </button>
            <div className="flex items-center justify-end gap-1">
              {fullscreenSupported && (
                <button
                  type="button"
                  className="hud-mini-btn"
                  onClick={onToggleFullscreen}
                  aria-label={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
                  title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
                >
                  {isFullscreen ? (
                    <ExitFullscreenIcon className="h-3.5 w-3.5" />
                  ) : (
                    <FullscreenIcon className="h-3.5 w-3.5" />
                  )}
                </button>
              )}
              <button
                type="button"
                className="hud-mini-btn"
                onClick={onPause}
                aria-label="Pausa"
                title="Pausa (Esc)"
              >
                <PauseIcon className="h-3.5 w-3.5" />
              </button>
              {debugMode && (
                <button
                  type="button"
                  className="hud-mini-btn"
                  style={{ borderColor: "rgba(243,176,74,0.7)", color: "#f3b04a" }}
                  onClick={onOpenDebug}
                  aria-label="Abrir menú debug"
                  title="Debug"
                >
                  <BugIcon className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        )}

        {scenario && (
          <div
            className="pointer-events-auto absolute z-30 flex items-center justify-end gap-1"
            style={{
              top: "max(8px, env(safe-area-inset-top))",
              right: "max(8px, env(safe-area-inset-right))",
            }}
          >
            {fullscreenSupported && (
              <button
                type="button"
                className="hud-mini-btn"
                onClick={onToggleFullscreen}
                aria-label={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
                title={isFullscreen ? "Salir de pantalla completa" : "Pantalla completa"}
              >
                {isFullscreen ? (
                  <ExitFullscreenIcon className="h-3.5 w-3.5" />
                ) : (
                  <FullscreenIcon className="h-3.5 w-3.5" />
                )}
              </button>
            )}
            <button
              type="button"
              className="hud-mini-btn"
              onClick={onPause}
              aria-label="Pausa"
              title="Pausa (Esc)"
            >
              <PauseIcon className="h-3.5 w-3.5" />
            </button>
            {debugMode && (
              <button
                type="button"
                className="hud-mini-btn"
                style={{ borderColor: "rgba(243,176,74,0.7)", color: "#f3b04a" }}
                onClick={onOpenDebug}
                aria-label="Abrir menú debug"
                title="Debug"
              >
                <BugIcon className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* toasts */}
      <div className="hud-toast-wrap pointer-events-none absolute inset-x-0 z-40 flex flex-col items-center gap-0.5 px-3">
        {toasts.slice(-1).map((toast) => {
          return (
            <div
              key={toast.id}
              className={cn(
                "toast-in flex max-w-full items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.05em] shadow-xl backdrop-blur-md",
                toast.kind === "fire"
                  ? "border-fire-deep/80 bg-[#2a1812]/90 text-[#ffd9b0]"
                  : toast.kind === "good"
                    ? "border-moss/80 bg-[#233027]/90 text-[#dcefd9]"
                    : "border-cream/20 bg-[#211913]/85 text-cream"
              )}
            >
              {toast.kind === "fire" ? (
                <FlameIcon className="h-3.5 w-3.5 shrink-0 text-fire" />
              ) : toast.kind === "good" ? (
                <StairsIcon className="h-3.5 w-3.5 shrink-0 text-ember" />
              ) : (
                <ClockIcon className="h-3.5 w-3.5 shrink-0 text-ember" />
              )}
              <span className="truncate">{toast.message}</span>
            </div>
          );
        })}
      </div>

      {/* Diálogo de los conejos: texto letra a letra, voz y opciones. */}
      {scenario?.dialogue && (() => {
        const dialogue = scenario.dialogue!;
        const complete = dialogue.revealed >= dialogue.text.length;
        const options = complete ? dialogue.options : null;
        const inner = (
          <>
            <div className="flex items-center gap-1.5">
              <span className="rounded-full bg-sage/40 px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-[0.12em] text-ink">
                {dialogue.speaker}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] font-semibold leading-snug">
              {dialogue.text.slice(0, dialogue.revealed)}
            </p>
            {options && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {options.map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      onScenarioDialogueAction?.(option.id);
                    }}
                    className="rounded-lg border-2 border-ink/75 bg-ember px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.04em] text-ink shadow-[2px_2px_0_rgba(24,16,10,0.35)] transition-transform active:scale-[0.97]"
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            )}
            {!options && complete && (
              <p className="mt-1.5 text-[9px] font-bold uppercase tracking-[0.08em] text-fire-deep">
                Toca aquí o pulsa Acción para seguir ▸
              </p>
            )}
          </>
        );
        return (
          <div className="pointer-events-none absolute left-2 top-[110px] z-40 w-[min(330px,calc(100vw-130px))] md:left-4 md:top-[128px]">
            {!options ? (
              <button
                type="button"
                onClick={() => onScenarioDialogueAction?.()}
                aria-label="Seguir el diálogo del conejo"
                className="pointer-events-auto relative block w-full rounded-2xl border-2 border-ink/80 bg-cream px-3 py-2.5 text-left text-ink shadow-[4px_5px_0_rgba(24,16,10,0.45)] transition-transform active:scale-[0.99]"
              >
                {inner}
                <ScientistFace />
              </button>
            ) : (
              <div className="pointer-events-auto relative rounded-2xl border-2 border-ink/80 bg-cream px-3 py-2.5 text-ink shadow-[4px_5px_0_rgba(24,16,10,0.45)]">
                {inner}
                <ScientistFace />
              </div>
            )}
          </div>
        );
      })()}

      {/* Nube de diálogo del Conejo Científico en el tutorial. */}
      {tutorial && (
        <div className="pointer-events-none absolute left-2 top-[74px] z-30 w-[min(300px,calc(100vw-130px))] md:left-4 md:top-[92px]">
          {tutorial.canAdvance ? (
            <button
              type="button"
              onClick={onAdvanceTutorial}
              aria-label="Siguiente frase del Conejo Científico"
              className="pointer-events-auto relative block w-full rounded-2xl border-2 border-ink/80 bg-cream px-3 py-2.5 text-left text-ink shadow-[4px_5px_0_rgba(24,16,10,0.45)] transition-transform active:scale-[0.98]"
            >
              {cloudInner}
              <ScientistFace />
              <span
                aria-hidden="true"
                className="absolute -bottom-[7px] left-12 h-3.5 w-3.5 rotate-45 border-b-2 border-r-2 border-ink/80 bg-cream"
              />
            </button>
          ) : (
            <div className="relative rounded-2xl border-2 border-ink/80 bg-cream px-3 py-2.5 text-ink shadow-[4px_5px_0_rgba(24,16,10,0.45)]">
              {cloudInner}
              <ScientistFace />
              <span
                aria-hidden="true"
                className="absolute -bottom-[7px] left-12 h-3.5 w-3.5 rotate-45 border-b-2 border-r-2 border-ink/80 bg-cream"
              />
            </div>
          )}
        </div>
      )}
    </>
  );
}