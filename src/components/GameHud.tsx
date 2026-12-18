import { cn } from "@/utils/cn";
import type { LayoutProfile } from "@/game/controls";
import type { HudState, LevelInfo, PopupInfo } from "@/game/engine";
import { formatScore } from "@/game/storage";
import {
  EXTINGUISHER_MAP_COLORS,
  EXTINGUISHER_NAMES,
  EXTINGUISHER_VISUALS,
} from "@/game/extinguishers";
import {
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
  popups: PopupInfo[];
  toasts: ToastItem[];
  layout: LayoutProfile;
  onPause: () => void;
  onOpenMap: () => void;
  fullscreenSupported: boolean;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

function pad(value: number) {
  return String(value).padStart(2, "0");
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

        <rect
          x={toX(hud.stairs.x) - 5}
          y={toY(hud.stairs.z) - 5}
          width="10"
          height="10"
          rx="2"
          fill={hud.cleared ? "#f3b04a" : "#5d5245"}
          stroke={hud.cleared ? "#ffe6b0" : "rgba(245,236,218,0.28)"}
          strokeWidth="1"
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
            width={(debris.w / width) * 184}
            height={(debris.d / depth) * 136}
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
            r="2.4"
            fill={npc.state === "panic" ? "#f0e3d0" : npc.state === "safe" ? "#88c78e" : "#65d9c3"}
            stroke="#2b2119"
            strokeWidth="0.8"
            opacity={npc.state === "panic" ? 0.95 : 0.7}
          />
        ))}

        {/* Puntos de colores: extintores repartidos por el piso. */}
        {level?.stations.map((station, index) => (
          <g key={`station-${station.room}-${index}`} >
            <title>{`Extintor ${EXTINGUISHER_NAMES[station.extinguisher]}`}</title>
            <circle
              cx={toX(station.x)}
              cy={toY(station.z)}
              r={expanded ? 4.8 : 5}
              fill={EXTINGUISHER_MAP_COLORS[station.extinguisher]}
              stroke="#fff8ea"
              strokeWidth="1.2"
            />
          </g>
        ))}

        {hud.fires.map((fire, index) => (
          <g key={`${fire.x}-${fire.z}-${index}`}>
            <circle cx={toX(fire.x)} cy={toY(fire.z)} r="5.4" fill="#ed6a36" opacity="0.28">
              <animate attributeName="r" values="4.4;6.4;4.4" dur="1.1s" repeatCount="infinite" />
              <animate attributeName="opacity" values="0.38;0.1;0.38" dur="1.1s" repeatCount="infinite" />
            </circle>
            <circle
              cx={toX(fire.x)}
              cy={toY(fire.z)}
              r="2.5"
              fill="#ff8a4b"
              stroke="#2b2119"
              strokeWidth="0.8"
            />
          </g>
        ))}
        <circle cx={toX(hud.playerX)} cy={toY(hud.playerZ)} r="4.6" fill="#f5ecda" opacity="0.18" />
        <circle
          cx={toX(hud.playerX)}
          cy={toY(hud.playerZ)}
          r="2.6"
          fill="#f5ecda"
          stroke="#241b14"
          strokeWidth="1.1"
        />
      </svg>
    </div>
  );
}

export default function GameHud({
  hud,
  level,
  popups,
  toasts,
  layout,
  onPause,
  onOpenMap,
  fullscreenSupported,
  isFullscreen,
  onToggleFullscreen,
}: GameHudProps) {
  const seconds = Math.max(0, Math.ceil(hud.spreadRemaining));
  const danger = hud.nearHeat;
  const extinguisherVisual = EXTINGUISHER_VISUALS[hud.extinguisher];
  // Calculate dynamic vertical position based on player Z position
  // In isometric view, Z depth maps to vertical screen position
  const levelDepth = level?.depth ?? 19.5;
  const screenHeight = 600; // estimated screen height in pixels
  // Estimate player's screen Y position (0 at top, higher = lower on screen)
  const playerScreenY = ((hud.playerZ + levelDepth / 2) / levelDepth) * screenHeight;
  // Distance from player to top of screen
  const distToTop = playerScreenY;
  // Base position: halfway from player to top of screen
  const basePopupTop = distToTop / 2;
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
                Piso {pad(hud.floor)}
              </span>
              <span className="h-3 w-px bg-cream/20" />
              <span className="tabular font-display text-[13px] font-extrabold leading-none text-ember">
                {formatScore(hud.score)}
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
          </div>
        </div>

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
          </div>
        </div>
      </div>

      {/* floating score popups */}
      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        {popups.map((popup, index) => {
          // Staggered positioning to avoid overlap
          const popupWidth = 200;
          const spacing = 24;
          const startX = 50;
          const maxX = 90;
          const offset = index * (popupWidth + spacing);
          const popupLeft = Math.min(startX + offset, maxX - popupWidth - 10);
          // Position at half distance from player to top of screen, with vertical spacing
          const top = basePopupTop - index * 25;

          return (
            <div
              key={popup.id}
              className="popup-score absolute whitespace-nowrap text-center"
              style={{ left: popupLeft + "%", top: top + "px" }}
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
                <p className="mt-0.5 rounded-full bg-ink/70 px-1 py-0.5 text-[8px] font-extrabold uppercase tracking-[0.08em] text-cream">
                  {popup.sub}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        {hud.fires.map((fire) => {
          const dx = fire.x - hud.playerX;
          const dz = fire.z - hud.playerZ;
          const dist = Math.hypot(dx, dz);
          const roomThreshold = 5; // ~1 room away

          // Determine primary axis from player to focus
          const primaryAxis = Math.abs(dx) > Math.abs(dz) ? "x" : "z";
          const isPositive = primaryAxis === "x" ? dx > 0 : dz > 0;

          // Determine edge position based on direction
          let edge = "left";
          let centerOffset = 50;

          if (primaryAxis === "x") {
            edge = isPositive ? "right" : "left";
            const distRatio = Math.max(
              0,
              Math.min(1, (dist - roomThreshold * 0.5) / (roomThreshold * 1.5))
            );
            centerOffset = isPositive ? 90 - distRatio * 70 : 10 + distRatio * 70;
          } else {
            edge = isPositive ? "bottom" : "top";
            const distRatio = Math.max(
              0,
              Math.min(1, (dist - roomThreshold * 0.5) / (roomThreshold * 1.5))
            );
            centerOffset = isPositive ? 90 - distRatio * 70 : 10 + distRatio * 70;
          }

          // Calculate icon position: on edge when far, move to center when close
          const iconX =
            edge === "right"
              ? centerOffset
              : edge === "left"
                ? 100 - centerOffset
                : 50;
          const iconY =
            edge === "bottom"
              ? centerOffset
              : edge === "top"
                ? 100 - centerOffset
                : 50;

          // Fade out when very close (within half room)
          const iconOpacity = dist < roomThreshold * 0.5 ? 0 : 1;

          return (
            <div
              key={fire.x + "-" + fire.z}
              className="floating-icon absolute pointer-events-none"
              style={{ left: iconX + "%", top: iconY + "%", opacity: iconOpacity }}
              aria-label={`Foco ${edge}`}
            >
              <FlameIcon className="h-4 w-4 text-fire" />
            </div>
          );
        })}
      </div>

      {/* toasts */}
      <div className="hud-toast-wrap pointer-events-none absolute inset-x-0 z-40 flex flex-col items-center gap-0.5 px-3">
        {toasts.slice(-1).map((toast, index) => {
          // Staggered positioning to avoid overlap on vertical/horizontal screens

          return (
            <div
              key={toast.id}
              style={{ left: `${40 + index * 24}%` }}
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
    </>
  );
}