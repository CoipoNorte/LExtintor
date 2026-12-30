import { memo, useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";
import type { JoystickMode, LayoutProfile } from "@/game/input/controls";
import { ExtinguisherIcon, FlameIcon, JoystickIcon, ShovelIcon } from "../ui/Icons";

import type { PromptKind } from "@/game/engine";
import type { CampSpotKind } from "@/game/rules/campSpots";
import type { HeroKind } from "@/game/actors/hero";

const TREAT_NAMES: Record<HeroKind, string> = { mouse: "Comer queso", rabbit: "Comer zanahoria", fox: "Comer paleta" };

const extinguisherNames: Record<string, string> = {
  A: "Agua",
  B: "Espuma",
  ABC: "Polvo",
  BC: "Gas",
  D: "Polvo seco",
  K: "Químico",
  X: "Tipo X",
};

interface TouchControlsProps {
  onMove: (x: number, y: number) => void;
  onSpray: (down: boolean) => void;
  onRescue: (down: boolean) => void;
  nearExtinguisher?: boolean;
  extinguisher?: string;
  /** Con la pala de Flora, el botón cava. */
  shovel?: boolean;
  nearHeat: boolean;
  promptKind: PromptKind | null;
  /** Nombre de con quién se habla o a dónde lleva la puerta. */
  promptLabel?: string | null;
  promptCamp?: CampSpotKind | null;
  /** Otra cosa que también se puede hacer aquí. */
  promptAlt?: string | null;
  onSwap?: () => void;
  treat?: HeroKind;
  joystickEnabled?: boolean;
  joystickSide?: "left" | "right";
  joystickMode?: JoystickMode;
  layout: LayoutProfile;
  /** Opacidad de los botones en reposo. */
  opacity: number;
  disabled?: boolean;
}

/** Dibujo de cada rato libre del campamento. */
const CAMP_PATHS: Record<CampSpotKind, string> = {
  fire: "M12 4c.6 3-2.600 4-2.600 7a2.600 2.600 0 0 0 5.200 0c1.300 1.200 1.700 2.400 1.700 3.400a4.300 4.300 0 0 1-8.600 0C7.700 10.500 10.900 8.500 12 4zM5 21l14-3M5 18l14 3",
  grill: "M4 10h16a8 8 0 0 1-16 0zM8.500 17 6 21M15.500 17l2.500 4M9 6.500c-1-1 1-1.800 0-3M14 6.500c-1-1 1-1.800 0-3",
  archery: "M7 3c7 3 9 6 9 9s-2 6-9 9M7 3v18M3 12h17M17 9l3.500 3-3.500 3",
  fishing: "M4 20 18 4M18 4v9M18 13a2 2 0 1 1-2.500 2M3 21c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0",
  sit: "M3 9h18M5 14h14M7 9l-2 11M17 9l2 11",
  tower: "M8 21l2-11M16 21l-2-11M7 10h10V5H7zM8.500 17h7M9.200 13.500h5.600",
  canoe: "M2.500 12c3 5.500 16 5.500 19 0-5 2-14 2-19 0zM15 3 9 15M16 2l-2 4",
  tent: "M12 4 2.500 20h19zM12 4v0M12 11l-4 9M12 11l4 9",
  arcade: "M4 9h16v8H4zM8 11v4M6 13h4M16 12h.1M18 14h.1",
  gallery: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 12h9",
  race: "M3 18h15c2 0 3-1.500 3-3.500V9M3 18c0-3 1-5 3-6M12 6a6 6 0 0 1 0 12 6 6 0 0 1 0-12zM12 10a2 2 0 1 0 2 2M20 9l1-3M22 9l0-2",
  birds: "M3 13c4 0 5-6 10-6 3 0 5 2 5 5 0 4-4 6-8 6-3 0-5-2-7-5zM18 10l3 1-3 1.500M14 10h.1M8 13c2 2 4 2 6 0",
  bees: "M7 13a5 4 0 0 0 10 0 5 4 0 0 0-10 0zM10 9.500v7M14 9.500v7M10 9C7 3 3 6 8 9.500M14 9c3-6 7-3 2 .500",
  picnic: "M4 11h16l-2 9H6zM8 11a4 5 0 0 1 8 0M9 11v9M15 11v9M5 15.500h14",
  paddles: "M9 3a5 5 0 0 1 3 9l-1.500 1.500-3-1.500A5 5 0 0 1 9 3zM9.500 13.500 7 21M17.500 15a2 2 0 1 0 .1 0",
  clouds: "M7 18a4 4 0 0 1 0-8 5.500 5.500 0 0 1 10.500 1A3.500 3.500 0 0 1 17.500 18z",
  altar: "M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM10 11l-1 5h6l-1-5M5 20h14M7 16h10v4",
};

function CampGlyph({ kind }: { kind: CampSpotKind }) {
  return (
    <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={CAMP_PATHS[kind]} />
    </svg>
  );
}

function CheeseGlyph({ treat }: { treat: HeroKind }) {
  if (treat !== "mouse") {
    return (
      <svg viewBox="0 0 24 24" className="h-9 w-9" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        {treat === "rabbit" ? (
          <><path d="M15.500 8.500c2.500 2.500-5 9.500-11.500 12C6.500 14 13 6 15.500 8.500z" fill="#ee8434" /><path d="M16 8c0-2.500 1-4 2.500-5M16 8c2.500 0 4-1 5-2.500M10.500 12.500l1.500 1.500M8 16l1.300 1.300" /></>
        ) : (
          <><path d="M7.500 15.500V8a4.500 4.500 0 0 1 9 0v7.500z" fill="#e2483f" /><path d="M12 15.500v6M10.500 8.500v4" /></>
        )}
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-9 w-9"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3.5 16.5 14.5 6.5l6 3.2v6.8L10 21z" fill="#f7c948" />
      <path d="M3.5 16.5 10 21l10.5-4.5" />
      <path d="M14.5 6.5v7.8" />
      <circle cx="8.4" cy="16.2" r="1.1" fill="#c98a18" stroke="none" />
      <circle cx="14.2" cy="16.8" r="0.9" fill="#c98a18" stroke="none" />
      <circle cx="12.4" cy="12.2" r="0.9" fill="#c98a18" stroke="none" />
    </svg>
  );
}

function RabbitGlyph() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-9 w-9"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9.1 9.6C8.4 7.9 7.3 4.6 8.5 3.4c1.1-1.1 2.6 1.5 3 4.1" />
      <path d="M14.9 9.6c.7-1.7 1.8-5 .6-6.2-1.11-1.1-2.6 1.5-3 4.1" />
      <ellipse cx="12" cy="14.4" rx="5.1" ry="4.6" />
      <circle cx="10.2" cy="13.6" r=".95" fill="currentColor" stroke="none" />
      <circle cx="13.8" cy="13.6" r=".95" fill="currentColor" stroke="none" />
      <path d="M11.1 16.1c.5.5 1.3.5 1.8 0" />
      <path d="M5.3 19.4c1.6 1.3 3.6 2 6.7 2s5.1-.7 6.7-2" />
    </svg>
  );
}

const STICK_MAX = 40;

function TouchControls({
  onMove,
  onSpray,
  onRescue,
  nearExtinguisher = false,
  extinguisher = "ABC",
  shovel,
  nearHeat,
  promptKind,
  promptLabel,
  promptCamp = null,
  promptAlt = null,
  onSwap,
  treat = "mouse",
  joystickEnabled = true,
  joystickSide = "left",
  joystickMode = "free",
  layout,
  opacity,
  disabled = false,
}: TouchControlsProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const zoneRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLDivElement>(null);
  const stickId = useRef<number | null>(null);
  const sprayId = useRef<number | null>(null);
  const rescueId = useRef<number | null>(null);
  const callbacks = useRef({ onMove, onSpray, onRescue });
  callbacks.current = { onMove, onSpray, onRescue };
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const [spraying, setSpraying] = useState(false);
  const [calming, setCalming] = useState(false);

  const isFree = joystickMode === "free", noStick = joystickMode === "tap";

  const pushVector = (px: number, py: number) => {
    // Agrandado, el dedo recorre más; la bola va en medidas de la base.
    let [dx, dy] = [px / layout.sizes.joystick, py / layout.sizes.joystick];
    const dist = Math.hypot(dx, dy);
    if (dist > STICK_MAX) {
      dx = (dx / dist) * STICK_MAX;
      dy = (dy / dist) * STICK_MAX;
    }
    setKnob({ x: dx, y: dy });
    const nx = Math.abs(dx / STICK_MAX) < 0.14 ? 0 : dx / STICK_MAX;
    const ny = Math.abs(dy / STICK_MAX) < 0.14 ? 0 : -dy / STICK_MAX;
    callbacks.current.onMove(nx, ny);
  };

  const updateStick = (clientX: number, clientY: number) => {
    if (isFree && origin) {
      pushVector(clientX - origin.x, clientY - origin.y);
      return;
    }
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    pushVector(
      clientX - (rect.left + rect.width / 2),
      clientY - (rect.top + rect.height / 2)
    );
  };

  const releaseStick = useCallback(() => {
    stickId.current = null;
    setOrigin(null);
    setKnob({ x: 0, y: 0 });
    callbacks.current.onMove(0, 0);
  }, []);

  const stopSpray = useCallback(() => {
    sprayId.current = null;
    setSpraying(false);
    callbacks.current.onSpray(false);
  }, []);

  const stopRescue = useCallback(() => {
    rescueId.current = null;
    setCalming(false);
    callbacks.current.onRescue(false);
  }, []);

  // Each finger owns exactly one control: releasing the spray must never
  // interrupt the joystick, and a stray tap must not cancel either.
  const releasePointer = useCallback(
    (event: { pointerId: number }) => {
      if (event.pointerId === stickId.current) releaseStick();
      if (event.pointerId === sprayId.current) stopSpray();
      if (event.pointerId === rescueId.current) stopRescue();
    },
    [releaseStick, stopSpray, stopRescue]
  );

  useEffect(() => {
    const endAll = () => {
      releaseStick();
      stopSpray();
      stopRescue();
    };
    const onVisibility = () => {
      if (document.hidden) endAll();
    };
    window.addEventListener("pointerup", releasePointer);
    window.addEventListener("pointercancel", releasePointer);
    window.addEventListener("blur", endAll);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pointerup", releasePointer);
      window.removeEventListener("pointercancel", releasePointer);
      window.removeEventListener("blur", endAll);
      document.removeEventListener("visibilitychange", onVisibility);
      callbacks.current.onMove(0, 0);
      callbacks.current.onSpray(false);
      callbacks.current.onRescue(false);
    };
  }, [releasePointer, releaseStick, stopSpray, stopRescue]);

  useEffect(() => {
    if (disabled) {
      releaseStick();
      stopSpray();
      stopRescue();
    }
  }, [disabled, releaseStick, stopSpray, stopRescue]);

  // The interact pad only exists while something is in reach: unmount cleanly.
  useEffect(() => {
    if (!promptKind && rescueId.current !== null && !nearExtinguisher) stopRescue();
  }, [promptKind, nearExtinguisher, stopRescue]);

  const padLabel =
    nearExtinguisher && !promptKind
      ? "Extintor"
      : promptKind === "stairs"
        ? promptLabel ?? "Subir"
        : promptKind === "debris"
          ? "Limpiar"
          : promptKind === "cheese"
            ? TREAT_NAMES[treat]
            : promptKind === "talk"
              ? "Hablar"
              : promptKind === "exit"
                ? "Salir"
                : promptKind === "door" || promptKind === "camp" || (promptKind === "office" || promptKind === "quest")
                  ? promptLabel ?? "Entrar"
                  : "Calmar";

  const padIcon =
    nearExtinguisher && !promptKind ? (
      <ExtinguisherIcon className="h-9 w-9" />
    ) : promptKind === "stairs" ? (
      <svg
        viewBox="0 0 24 24"
        className="h-8 w-8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 19V5M6 10l6-5 6 5" />
      </svg>
    ) : promptKind === "cheese" ? (
      <CheeseGlyph treat={treat} />
    ) : promptKind === "camp" && promptCamp ? (
      <CampGlyph kind={promptCamp} />
    ) : (promptKind === "office" || promptKind === "quest") ? (
      <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M9 12.500V6.200a1.500 1.500 0 0 1 3 0V11l5.200 1.100a2 2 0 0 1 1.600 2.200l-.5 3.500A3.700 3.700 0 0 1 14.600 21h-2.200a4 4 0 0 1-3.200-1.600L5.800 15a1.500 1.500 0 0 1 2.300-1.900z" />
        <path d="M6.500 6.500a4 4 0 0 1 8 0M17.500 4l1.500-1.500M19 7.500h2" />
      </svg>
    ) : promptKind === "talk" ? (
      <svg viewBox="0 0 24 24" className="h-9 w-9" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 5h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-7l-4.5 4V16H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z" />
        <path d="M8 10.5h.1M12 10.5h.1M16 10.5h.1" strokeWidth="2.8" />
      </svg>
    ) : promptKind === "exit" || promptKind === "door" ? (
      <svg
        viewBox="0 0 24 24"
        className="h-8 w-8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4" />
        <path d="M10 8l4 4-4 4M14 12H4" />
      </svg>
    ) : promptKind === "debris" ? (
      <svg
        viewBox="0 0 24 24"
        className="h-8 w-8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M4 20h16M6 20l2.5-6.5L11 17l2-7 2.5 5.5L18 11l2 9" />
      </svg>
    ) : (
      <RabbitGlyph />
    );

  // Enhanced positioning with screen-size awareness
  // Use larger safe margins on smaller/virtual screens
  const safeX = Math.max(0.1, Math.min(0.9, layout.joystick.x));
  const safeY = Math.max(0.1, Math.min(0.9, layout.joystick.y));

  const stickStyle = isFree && origin
    ? { left: origin.x, top: origin.y }
    : { left: `${safeX * 100}%`, top: `${safeY * 100}%` };

  const joystickNode = (
    <div
      ref={baseRef}
      aria-label="Joystick de movimiento"
      data-testid="joystick"
      data-mode={joystickMode}
      className="joystick-base pointer-events-none absolute h-[112px] w-[112px] rounded-full opacity-100"
      style={{
        ...stickStyle,
        transform: "translate(-50%, -50%)", scale: String(layout.sizes.joystick), opacity: Math.min(1, opacity + 0.1),
        position: isFree ? "fixed" : "absolute",
        zIndex: 2,
      }}
    >
      <div className="pointer-events-none absolute inset-0 grid place-items-center opacity-45">
        <JoystickIcon className="h-12 w-12 text-cream" />
      </div>
      <div
        className="joystick-knob pointer-events-none absolute left-1/2 top-1/2 h-[64px] w-[64px] rounded-full"
        style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
      />
    </div>
  );

  return (
    <div
      ref={rootRef}
      className="safe-bottom pointer-events-none absolute inset-0 z-20 touch-none select-none overflow-hidden"
    >
      {isFree && joystickEnabled && (
        <>
          <div
            ref={zoneRef}
            aria-label="Zona de movimiento"
            className={cn(
              "pointer-events-auto absolute bottom-0 top-0 z-0 w-[55%] touch-none",
              joystickSide === "left" ? "left-0" : "right-0"
            )}
            onPointerDown={(event) => {
              if (disabled || stickId.current !== null || event.button !== 0) return;
              event.preventDefault();
              stickId.current = event.pointerId;
              event.currentTarget.setPointerCapture(event.pointerId);
              setOrigin({ x: event.clientX, y: event.clientY });
              setKnob({ x: 0, y: 0 });
              navigator.vibrate?.(6);
            }}
            onPointerMove={(event) => {
              if (stickId.current !== event.pointerId || disabled || !origin) return;
              pushVector(event.clientX - origin.x, event.clientY - origin.y);
            }}
            onPointerUp={releasePointer}
            onPointerCancel={releasePointer}
            onLostPointerCapture={releasePointer}
            onContextMenu={(event) => event.preventDefault()}
          />
          {origin && joystickNode}
        </>
      )}

      {!isFree && !noStick && joystickEnabled && (
        <>
          {joystickNode}
          <span
            className="pointer-events-none absolute z-[2] -translate-x-1/2 translate-y-[62px] rounded-full bg-ink/45 px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.16em] text-cream/80 backdrop-blur-sm"
            style={{ left: `${layout.joystick.x * 100}%`, top: `${layout.joystick.y * 100}%` }}
          >
            Mover
          </span>
          <div
            ref={zoneRef}
            className="pointer-events-auto absolute z-[1] h-[160px] w-[160px] -translate-x-1/2 -translate-y-1/2 touch-none"
            style={{ scale: String(layout.sizes.joystick), left: `${layout.joystick.x * 100}%`, top: `${layout.joystick.y * 100}%` }}
            onPointerDown={(event) => {
              if (disabled || stickId.current !== null || event.button !== 0) return;
              event.preventDefault();
              stickId.current = event.pointerId;
              event.currentTarget.setPointerCapture(event.pointerId);
              updateStick(event.clientX, event.clientY);
              navigator.vibrate?.(6);
            }}
            onPointerMove={(event) => {
              if (stickId.current !== event.pointerId || disabled) return;
              updateStick(event.clientX, event.clientY);
            }}
            onPointerUp={releasePointer}
            onPointerCancel={releasePointer}
            onLostPointerCapture={releasePointer}
            onContextMenu={(event) => event.preventDefault()}
          />
        </>
      )}

      {!joystickEnabled && (
        <span className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 text-[8px] font-bold uppercase tracking-[0.16em] text-cream/60">
          Arrastra para moverte
        </span>
      )}

      {(promptKind || nearExtinguisher) && (
        <div
          className="rescue-wrap absolute z-[3] flex flex-col items-center gap-1"
          style={{
            left: `${layout.rescue.x * 100}%`,
            top: `${layout.rescue.y * 100}%`,
            transform: "translate(-50%, -50%)", scale: String(layout.sizes.rescue),
          }}
        >
          <div className="relative">
          {promptAlt && (
            <button
              type="button"
              className="swap-btn pointer-events-auto"
              data-testid="swap"
              aria-label={`Cambiar a: ${promptAlt}`}
              onPointerDown={(event) => {
                event.preventDefault();
                event.stopPropagation();
                if (!disabled) onSwap?.();
                navigator.vibrate?.(8);
              }}
              onContextMenu={(event) => event.preventDefault()}
            >
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 9h13l-4-4M20 15H7l4 4" />
              </svg>
            </button>
          )}
          <button
            type="button"
            aria-label={
              nearExtinguisher && !promptKind
                ? "Cambiar extintor"
                : promptKind === "stairs"
                  ? promptLabel ?? "Subir al siguiente piso"
                  : promptKind === "debris"
                    ? "Apartar escombros"
                    : promptKind === "cheese"
                      ? TREAT_NAMES[treat]
                      : promptKind === "talk"
                        ? promptLabel ? `Hablar con ${promptLabel.replace(/^Conejo /, "")}` : "Hablar"
                        : promptKind === "door"
                          ? promptLabel === "Salir" ? "Salir de la casona" : "Entrar en la casona"
                        : promptKind === "camp" || (promptKind === "office" || promptKind === "quest")
                          ? promptLabel ?? "Usar"
                        : promptKind === "exit"
                          ? promptLabel ?? "Salir"
                          : "Calmar al conejito"
            }
            aria-pressed={calming}
            data-testid="rescue"
            data-hud
            disabled={disabled}
            className={cn(
              "rescue-btn pointer-events-auto grid h-[62px] w-[62px] place-items-center rounded-full",
              promptKind === "debris" && "rescue-btn--debris",
              promptKind === "stairs" && "rescue-btn--stairs",
              promptKind === "cheese" && "rescue-btn--cheese",
              (promptKind === "talk" || promptKind === "camp" || (promptKind === "office" || promptKind === "quest")) && "rescue-btn--talk",
              (promptKind === "door" || promptKind === "exit") && "rescue-btn--stairs",
              calming && "pressed"
            )}
            onPointerDown={(event) => {
              if (disabled || rescueId.current !== null || event.button !== 0) return;
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              rescueId.current = event.pointerId;
              setCalming(true);
              // Calmar es inmediato; el cambio de extintor lo cuenta el motor.
              callbacks.current.onRescue(true);
              navigator.vibrate?.(10);
            }}
            onPointerUp={releasePointer}
            onPointerCancel={releasePointer}
            onLostPointerCapture={releasePointer}
            onContextMenu={(event) => event.preventDefault()}
          >
            {padIcon}
          </button>
          </div>
          <span
            className={cn(
              "max-w-[124px] truncate rounded-full px-2.5 py-1 text-[11px] font-extrabold leading-none text-cream shadow-lg",
              promptKind === "stairs"
                ? "bg-ember text-ink"
                : promptKind === "debris"
                  ? "bg-[#8a6a48]"
                  : promptKind === "cheese"
                    ? "bg-[#f7c948] text-ink"
                    : promptKind === "talk" || promptKind === "camp" || (promptKind === "office" || promptKind === "quest")
                      ? "bg-[#e2c06a] text-ink"
                      : promptKind === "exit"
                        ? "bg-[#7fb38b] text-ink"
                        : "bg-moss"
            )}
          >
            {promptKind === "talk" && promptLabel ? promptLabel.replace(/^Conejo /, "") : padLabel}
          </span>
        </div>
      )}

      <button
        type="button"
        aria-label={
          shovel ? "Usar la pala" : "Rociar " + (nearHeat ? "calor" : extinguisherNames[extinguisher] ?? "agua")
        }
        aria-pressed={spraying}
        data-testid="spray"
        disabled={disabled}
        style={{
          left: `${layout.spray.x * 100}%`,
          top: `${layout.spray.y * 100}%`,
          transform: "translate(-50%, -50%)", scale: String(layout.sizes.spray), opacity: spraying || nearHeat ? 1 : opacity,
        }}
        data-hud
        className={cn(
          "spray-btn pointer-events-auto absolute z-[3] grid h-[78px] w-[78px] place-items-center rounded-full",
          (spraying || nearHeat) && "pressed",
          nearHeat && "!bg-gradient-to-b !from-[#c9412a] !to-[#9e301d]"
        )}
        onPointerDown={(event) => {
          if (disabled || sprayId.current !== null || event.button !== 0) return;
          event.preventDefault();
          event.currentTarget.setPointerCapture(event.pointerId);
          sprayId.current = event.pointerId;
          setSpraying(true);
          callbacks.current.onSpray(true);
          navigator.vibrate?.([8, 20, 8]);
        }}
        onPointerUp={releasePointer}
        onPointerCancel={releasePointer}
        onLostPointerCapture={releasePointer}
        onContextMenu={(event) => event.preventDefault()}
      >
        {nearHeat ? (
          <>
            <FlameIcon className="h-9 w-9 text-cream" />
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-ink/35 bg-paper px-2 py-0.5 text-[11px] font-extrabold leading-tight text-ink">
              Calor
            </span>
          </>
        ) : (
          <>
            {shovel ? <ShovelIcon className="h-9 w-9" /> : <ExtinguisherIcon className="h-9 w-9" />}
            <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-ink/35 bg-paper px-2 py-0.5 text-[11px] font-extrabold leading-tight text-ink">
              {shovel ? "Pala" : extinguisher}
            </span>
          </>
        )}
      </button>
    </div>
  );
}

export default memo(TouchControls);
