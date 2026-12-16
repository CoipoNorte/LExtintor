import { cn } from "@/utils/cn";
import type { HudState, LevelInfo, PopupInfo } from "@/game/engine";
import { formatScore } from "@/game/storage";
import {
  BuildingIcon,
  ClockIcon,
  FlameIcon,
  MapIcon,
  PauseIcon,
  SmokeIcon,
  SoundOffIcon,
  SoundOnIcon,
  StairsIcon,
  TiltIcon,
  WaterDropIcon,
} from "./Icons";

export interface ToastItem {
  id: number;
  message: string;
  kind: "fire" | "good" | "info";
}

interface GameHudProps {
  hud: HudState;
  level: LevelInfo | null;
  muted: boolean;
  tiltOn: boolean;
  canTilt: boolean;
  isTouch: boolean;
  portrait: boolean;
  popups: PopupInfo[];
  toasts: ToastItem[];
  onPause: () => void;
  onToggleSound: () => void;
  onToggleTilt: () => void;
  onOpenMap: () => void;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function Minimap({
  hud,
  level,
  className = "",
  expanded = false,
}: {
  hud: HudState;
  level: LevelInfo | null;
  className?: string;
  expanded?: boolean;
}) {
  const width = level?.width ?? 28;
  const depth = level?.depth ?? 21;
  const toX = (x: number) => ((x + width / 2) / width) * 184 + 8;
  const toY = (z: number) => ((z + depth / 2) / depth) * 136 + 8;
  return (
    <div className={cn("hud-card-dark overflow-hidden p-1.5", className)}>
      <div className="mb-1 flex items-center justify-between px-0.5">
        <span className="flex items-center gap-1 text-[8px] font-bold uppercase tracking-[0.14em] text-cream/70">
          <MapIcon className="h-2.5 w-2.5" /> {expanded ? "Plano de rescate" : "Mapa +"}
        </span>
        <span className="flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.12em] text-ember">
          <FlameIcon className="h-2.5 w-2.5" /> {hud.activeFires}
          {hud.npcTotal > 0 && (
            <span className="flex items-center gap-0.5 text-[8px] text-[#a9e6b8]">
              <svg
                viewBox="0 0 24 24"
                className="h-2.5 w-2.5 text-none"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              >
                <ellipse cx="12" cy="15" rx="6" ry="5.4" />
                <path
                  d="M9.4 9.6C8.8 7.6 8 4.6 9.2 4.2c1-.4 1.8 1.8 2.2 4"
                />
                <path
                  d="M14.6 9.6c.6-2 1.4-5 .2-5.4-1-.4-1.8 1.8-2.2 4"
                />
              </svg>
              {hud.npcRescued}/{hud.npcTotal}
            </span>
          )}
        </span>
      </div>
      <svg
        viewBox="0 0 200 152"
        className="block h-auto w-full"
        role="img"
        aria-label="Plano de la planta"
      >
        <rect x="2" y="2" width="196" height="148" rx="5" fill="#2b2119" stroke="rgba(245,236,218,0.18)" />
        {level?.rooms.map((room) => (
          <rect
            key={room.id}
            x={toX(room.x0)}
            y={toY(room.z0)}
            width={toX(room.x1) - toX(room.x0)}
            height={toY(room.z1) - toY(room.z0)}
            fill={room.rug}
            opacity={0.82}
            stroke="rgba(43,33,25,0.45)"
            strokeWidth={0.7}
          />
        ))}
        {level?.obstacles.map((obstacle, index) => (
          <rect
            key={`o-${index}`}
            x={toX(obstacle.x - obstacle.w / 2)}
            y={toY(obstacle.z - obstacle.d / 2)}
            width={obstacle.w / width * 184}
            height={obstacle.d / depth * 136}
            rx="0.6"
            fill="#3e372e"
            opacity="0.65"
          />
        ))}
        {level?.walls.map((wall, index) => (
          <rect
            key={`w-${index}`}
            x={toX(wall.x - wall.w / 2)}
            y={toY(wall.z - wall.d / 2)}
            width={Math.max(1, wall.w / width * 184)}
            height={Math.max(1, wall.d / depth * 136)}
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
            width={portal.w / width * 184}
            height={portal.d / depth * 136}
            fill={portal.shortcut ? "#65d9c3" : "#ebc78b"}
          />
        ))}
        {expanded && level?.rooms.map((room) => (
          <text
            key={`n-${room.id}`}
            x={toX(room.x0 + 0.7)}
            y={toY(room.z0 + 1.2)}
            fontSize="4.6"
            fontFamily="monospace"
            fill="#2b2119"
            fontWeight="bold"
          >
            {String(room.id + 1).padStart(2, "0")}
          </text>
        ))}
        {/* The exit moves with the generated circuit, not a fixed east bay. */}
        <rect
          x={toX(hud.stairs.x) - 5}
          y={toY(hud.stairs.z) - 5}
          width={10}
          height={10}
          rx={2}
          fill={hud.cleared ? "#f3b04a" : "#5d5245"}
          stroke={hud.cleared ? "#ffe6b0" : "rgba(245,236,218,0.28)"}
          strokeWidth={1}
        />
        <polygon
          points={`${toX(hud.stairs.x) - 3},${toY(hud.stairs.z) + 2} ${toX(hud.stairs.x) + 3},${toY(hud.stairs.z) + 2} ${toX(hud.stairs.x)},${toY(hud.stairs.z) - 3}`}
          fill={hud.cleared ? "#2b2119" : "#b9ad99"}
        />
        {level?.debris.map((debris, index) => (
          <rect
            key={`d-${index}`}
            x={toX(debris.x - debris.w / 2)}
            y={toY(debris.z - debris.d / 2)}
            width={debris.w / width * 184}
            height={debris.d / depth * 136}
            rx="0.8"
            fill="#4a4038"
            stroke="#d8a24a"
            strokeWidth="0.5"
          />
        ))}
        {hud.npcs.map((npc, index) => (
          <circle
            key={`npc-${index}`}
            cx={toX(npc.x)}
            cy={toY(npc.z)}
            r={2.4}
            fill={npc.state === "panic" ? "#f0e3d0" : npc.state === "safe" ? "#88c78e" : "#65d9c3"}
            stroke="#2b2119"
            strokeWidth={0.8}
            opacity={npc.state === "panic" ? 0.95 : 0.7}
          />
        ))}
        {hud.fires.map((fire, index) => (
          <g key={`${fire.x}-${fire.z}-${index}`}>
            <circle
              cx={toX(fire.x)}
              cy={toY(fire.z)}
              r={5.4}
              fill="#ed6a36"
              opacity={0.28}
            >
              <animate attributeName="r" values="4.4;6.4;4.4" dur="1.1s" repeatCount="infinite" />
              <animate attributeName="opacity" values="0.38;0.1;0.38" dur="1.1s" repeatCount="infinite" />
            </circle>
            <circle
              cx={toX(fire.x)}
              cy={toY(fire.z)}
              r={2.5}
              fill="#ff8a4b"
              stroke="#2b2119"
              strokeWidth={0.8}
            />
          </g>
        ))}
        {/* player */}
        <circle
          cx={toX(hud.playerX)}
          cy={toY(hud.playerZ)}
          r={4.6}
          fill="#f5ecda"
          opacity={0.18}
        />
        <circle
          cx={toX(hud.playerX)}
          cy={toY(hud.playerZ)}
          r={2.6}
          fill="#f5ecda"
          stroke="#241b14"
          strokeWidth={1.1}
        />
      </svg>
    </div>
  );
}

export default function GameHud({
  hud,
  level,
  muted,
  tiltOn,
  canTilt,
  isTouch,
  portrait,
  popups,
  toasts,
  onPause,
  onToggleSound,
  onToggleTilt,
  onOpenMap,
}: GameHudProps) {
  const spreadRatio = hud.cleared
    ? 0
    : Math.max(0, Math.min(1, 1 - hud.spreadRemaining / Math.max(1, hud.spreadTotal)));
  const seconds = Math.max(0, Math.ceil(hud.spreadRemaining));
  const panicColor = hud.panic > 70 ? "#d4462c" : hud.panic > 38 ? "#ed9d36" : "#7d9476";
  const danger = hud.nearHeat;
  const hint = hud.cleared
    ? "ESCALERA DESBLOQUEADA →"
    : danger
      ? "¡DEMASIADO CERCA! EL CALOR BLOQUEA EL AGUA"
      : hud.spraying
        ? "ROCIANDO… MANTÉN LA DISTANCIA"
        : "APAGA LOS FOCOS DESDE LEJOS";

  return (
    <>
      {/* heat / smoke vignettes */}

      {danger && <div className="heat-flash pointer-events-none absolute inset-0 z-[8]" />}

      {!danger && hud.panic > 12 && (
        <div
          className="smoke-vignette pointer-events-none absolute inset-0 z-[7] transition-opacity duration-500"
          style={{ opacity: Math.min(0.85, hud.panic / 125) }}
        />
      )}

      <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between">
        <div className="safe-top flex flex-col gap-1.5 px-2 pb-2 md:p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="hud-card flex items-stretch overflow-hidden">
              <div className="flex items-center gap-1.5 border-r border-ink/12 px-2 py-1.5 md:gap-2 md:px-2.5">
                <BuildingIcon className="hidden h-4 w-4 text-fire sm:block" />
                <div>
                  <p className="eyebrow !text-[8px] !opacity-55">Edificio X</p>
                  <p className="tabular font-display text-[15px] font-extrabold leading-none md:text-lg">
                    PISO {pad(hud.floor)}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 px-2 py-1.5 md:px-3">
                <div>
                  <p className="eyebrow !text-[8px] !opacity-55">Puntos</p>
                  <p className="tabular font-display text-[15px] font-extrabold leading-none md:text-lg">
                    {formatScore(hud.score)}
                  </p>
                </div>
                {hud.streak > 1 && (
                  <span className="rounded-md border border-fire-deep/40 bg-fire/15 px-1.5 py-0.5 font-display text-[10px] font-extrabold leading-none text-fire-deep">
                    x{hud.streak}
                  </span>
                )}
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              {canTilt && (
                <button
                  type="button"
                  className={cn("icon-btn h-8 w-8 md:h-9 md:w-9", tiltOn && "active")}
                  onClick={onToggleTilt}
                  aria-label={tiltOn ? "Desactivar inclinación" : "Activar inclinación"}
                  aria-pressed={tiltOn}
                >
                  <TiltIcon className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                className="icon-btn h-8 w-8 md:h-9 md:w-9"
                onClick={onToggleSound}
                aria-label={muted ? "Activar sonido" : "Silenciar"}
              >
                {muted ? <SoundOffIcon className="h-4 w-4" /> : <SoundOnIcon className="h-4 w-4" />}
              </button>
              <button
                type="button"
                className="icon-btn h-8 w-8 md:h-9 md:w-9"
                onClick={onPause}
                aria-label="Pausa"
              >
                <PauseIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[470px] md:max-w-[540px]">
            <div className="hud-card px-2.5 py-1.5 md:px-3 md:py-2">
              <div className="flex items-center gap-2 md:gap-2.5">
                <div className="flex items-center gap-1 rounded-md border border-fire-deep/20 bg-fire/10 px-1.5 py-1 md:px-2">
                  <FlameIcon className="h-3.5 w-3.5 text-fire-deep animate-flicker md:h-4 md:w-4" />
                  <span className="tabular font-display text-[15px] font-extrabold leading-none text-fire-deep md:text-lg">
                    {hud.activeFires}
                  </span>
                  <span className="eyebrow !text-[8px] !text-fire-deep !opacity-75">focos</span>
                </div>
                {hud.npcTotal > 0 && (
                  <div
                    className="flex items-center gap-1 rounded-md border border-moss/25 bg-moss/10 px-1.5 py-1 md:px-2"
                    aria-label="Conejos rescatados"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      className="h-3.5 w-3.5 text-moss md:h-4 md:w-4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    >
                      <ellipse cx="12" cy="15" rx="6" ry="5.4" />
                      <path
                        d="M9.4 9.6C8.8 7.6 8 4.6 9.2 4.2c1-.4 1.8 1.8 2.2 4"
                      />
                      <path
                        d="M14.6 9.6c.6-2 1.4-5 .2-5.4-1-.4-1.8 1.8-2.2 4"
                      />
                    </svg>
                    <span
                      className="tabular font-display text-[13px] font-extrabold leading-none text-moss md:text-base"
                    >
                      {hud.npcRescued}/{hud.npcTotal}
                    </span>
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1.5">
                    <span
                      className="eyebrow !text-[7.5px] !opacity-60 md:!text-[8px]"
                    >
                      {hud.cleared ? "Salida abierta" : "Propagación"}
                    </span>
                    <span
                      className={cn(
                        "tabular flex items-center gap-1 font-display text-[10px] font-extrabold leading-none",
                        hud.cleared ? "text-moss" : seconds <= 5 ? "text-danger" : "text-fire-deep"
                      )}
                    >
                      {hud.cleared ? (
                        <>
                          <StairsIcon className="h-3 w-3" /> SUBE
                        </>
                      ) : (
                        <>
                          <ClockIcon className="h-3 w-3" /> {pad(Math.floor(seconds / 60))}:{pad(seconds % 60)}
                        </>
                      )}
                    </span>
                  </div>
                  <div className="meter-track mt-1">
                    <div
                      className={cn(
                        "meter-fill bg-gradient-to-r from-ember to-fire",
                        seconds <= 5 && !hud.cleared && "animate-pulse"
                      )}
                      style={{ width: `${hud.cleared ? 100 : spreadRatio * 100}%` }}
                    />
                  </div>
                </div>
                <div className="w-[54px] shrink-0 md:w-[70px]">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-0.5 text-ink-soft/75">
                      <SmokeIcon className="h-3 w-3" />
                      <span
                        className="eyebrow hidden !text-[7.5px] !opacity-70 min-[420px]:inline"
                        >Humo</span
                      >
                    </span>
                    <span className="tabular font-display text-[9px] font-bold text-ink-soft">
                      {Math.round(hud.panic)}%
                    </span>
                  </div>
                  <div className="meter-track mt-1">
                    <div
                      className="meter-fill"
                      style={{ width: `${hud.panic}%`, background: panicColor }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* minimap */}
        <div
          className={cn(
            "absolute",
            isTouch ? "right-2 top-[calc(84px+env(safe-area-inset-top))] w-[92px]" : "left-3 top-[92px] w-[150px] md:w-[168px]"
          )}
        >
          <button type="button" onClick={onOpenMap} aria-label="Abrir mapa de rutas">
            <Minimap hud={hud} level={level} />
          </button>
        </div>

        {/* contextual hint */}
        <div
          className={cn(
            "absolute left-1/2 flex max-w-[94%] -translate-x-1/2 flex-col items-center gap-1.5",
            isTouch ? "bottom-[calc(150px+env(safe-area-inset-bottom))]" : "bottom-[18px]"
          )}
        >
          {!isTouch && hud.elapsed < 6 && !hud.cleared && !danger && hud.floor === 1 && toasts.length === 0 && (
            <div className="hint-pill dark !py-1 text-[9px] uppercase tracking-[0.08em]">
              <WaterDropIcon className="h-3 w-3 text-ember" />
              <span className="md:hidden">Mantén ROCIAR pulsado</span>
              <span className="hidden md:inline">Mantén ESPACIO para rociar · apunta al foco más cercano</span>
            </div>
          )}
          {hud.promptKind && (
            <div
              className={cn("hint-pill rescue-pill", hud.promptKind === "stairs" && "rescue-pill--stairs", hud.promptKind === "debris" && "rescue-pill--debris")}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-3.5 w-3.5 shrink-0"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d="M9.2 9.4C8.5 7.8 7.5 4.7 8.6 3.6c1-1 2.5 1.4 2.9 3.9M14.8 9.4c.7-1.6 1.7-4.7.6-5.8-1-1-2.5 1.4-2.9 3.9" />
                <ellipse cx="12" cy="14.2" rx="4.9" ry="4.4" />
                <path d="M5.6 19.2c1.5 1.2 3.4 1.8 6.4 1.8s4.9-.6 6.4-1.8" />
              </svg>
              <span>
                {hud.promptKind === "stairs"
                  ? "Escalera lista: pulsa para subir"
                  : hud.promptKind === "debris"
                    ? "Escombros bloqueando el paso"
                    : "Conejito en pánico a tu lado"}
              </span>
              {isTouch ? (
                <span
                  className="rounded-full bg-cream/25 px-1.5 py-0.5 text-[8px] font-extrabold tracking-[0.1em]"
                >
                  {hud.promptKind === "stairs" ? "SUBIR" : hud.promptKind === "debris" ? "LIMPIAR" : "CALMAR"}
                </span>
              ) : (
                <kbd className="rounded border border-current/40 px-1 font-mono text-[8px]">E</kbd>
              )}
            </div>
          )}
          {hud.nearExtinguisher && (
            <div className="hint-pill dark !py-1 text-[9px] uppercase tracking-[0.08em]">
              <FlameIcon className="h-3 w-3 text-ember" />
              <span>Cambiar extintor: E</span>
            </div>
          )}
          <div
            className={cn(
              "hint-pill max-w-[min(92vw,420px)] text-center",
              danger ? "danger" : hud.cleared ? "clear" : "dark"
            )}
          >
            {danger ? (
              <FlameIcon className="h-3.5 w-3.5 shrink-0" />
            ) : hud.cleared ? (
              <StairsIcon className="h-3.5 w-3.5 shrink-0" />
            ) : hud.spraying ? (
              <WaterDropIcon className="h-3.5 w-3.5 shrink-0 text-sky-200" />
            ) : (
              <FlameIcon className="h-3.5 w-3.5 shrink-0 text-ember" />
            )}
            <span className="truncate">{hint}</span>
          </div>
          {!isTouch && (
            <div
              className="hidden items-center gap-2 rounded-full bg-ink/45 px-2.5 py-1 text-[8.5px] font-semibold uppercase tracking-[0.1em] text-cream/65 backdrop-blur-sm md:flex"
            >
              <kbd>WASD</kbd> mover <span className="opacity-40">·</span>
              <kbd>ESPACIO</kbd> rociar <span className="opacity-40">·</span>
              <kbd>E</kbd> calmar <span className="opacity-40">·</span>
              <kbd>ESC</kbd> pausa
            </div>
          )}
        </div>
      </div>

      {/* floating score popups */}
      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        {popups.map((popup) => (
          <div
            key={popup.id}
            className="popup-score absolute whitespace-nowrap text-center"
            style={{ left: popup.x, top: popup.y }}
          >
            <p
              className={cn(
                "font-display text-xl font-extrabold leading-none md:text-2xl",
                popup.kind === "score" ? "text-ember" : "text-fire"
              )}
              style={{ WebkitTextStroke: "0.5px rgba(35,26,19,0.5)" }}
            >
              {popup.text}
            </p>
            {popup.sub && (
              <p className="mt-0.5 rounded-full bg-ink/70 px-1.5 py-0.5 text-[8px] font-extrabold uppercase tracking-[0.08em] text-cream">
                {popup.sub}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* toasts */}
      <div
        className="pointer-events-none absolute inset-x-0 top-[142px] z-40 flex flex-col items-center gap-1.5 px-3 md:top-[124px]"
      >
        {toasts.slice(-1).map((toast) => (
          <div
            key={toast.id}
            className={cn(
              "toast-in flex max-w-full items-center gap-2 rounded-xl border-2 px-3 py-2 text-[10.5px] font-bold uppercase tracking-[0.05em] shadow-xl md:text-[11.5px]",
              toast.kind === "fire"
                ? "border-fire-deep bg-[#2a1812] text-[#ffd9b0]"
                : toast.kind === "good"
                  ? "border-moss bg-[#233027] text-[#dcefd9]"
                  : "border-ink/30 bg-paper text-ink"
            )}
          >
            {toast.kind === "fire" ? (
              <FlameIcon className="h-4 w-4 shrink-0 text-fire" />
            ) : toast.kind === "good" ? (
              <StairsIcon className="h-4 w-4 shrink-0 text-ember" />
            ) : (
              <ClockIcon className="h-4 w-4 shrink-0 text-ink-soft" />
            )}
            <span className="truncate">{toast.message}</span>
          </div>
        ))}
      </div>
    </>
  );
}