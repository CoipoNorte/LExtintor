import { memo, useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";
import { ExtinguisherIcon, FlameIcon, JoystickIcon } from "./Icons";

export type PromptKind = "rescue" | "debris" | "stairs";

const extinguisherNames: Record<string, string> = {
  A: "Agua",
  B: "Espuma",
  ABC: "Polvo",
  BC: "Gas",
  D: "Polvo seco",
  K: "Químico",
};

interface TouchControlsProps {
  onMove: (x: number, y: number) => void;
  onSpray: (down: boolean) => void;
  onRescue: (down: boolean) => void;
  onCycleExtinguisher?: () => void;
  nearExtinguisher?: boolean;
  extinguisher?: string;
  nearHeat: boolean;
  promptKind: PromptKind | null;
  joystickEnabled?: boolean;
  joystickSide?: "left" | "right";
  joystickSticky?: boolean;
  joystickMode?: "fixed" | "free";
  disabled?: boolean;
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
      <path d="M14.9 9.6c.7-1.7 1.8-5 .6-6.2-1.1-1.1-2.6 1.5-3 4.1" />
      <ellipse cx="12" cy="14.4" rx="5.1" ry="4.6" />
      <circle cx="10.2" cy="13.6" r=".95" fill="currentColor" stroke="none" />
      <circle cx="13.8" cy="13.6" r=".95" fill="currentColor" stroke="none" />
      <path d="M11.1 16.1c.5.5 1.3.5 1.8 0" />
      <path d="M5.3 19.4c1.6 1.3 3.6 2 6.7 2s5.1-.7 6.7-2" />
    </svg>
  );
}

function TouchControls({
  onMove,
  onSpray,
  onRescue,
  onCycleExtinguisher,
  nearExtinguisher = false,
  extinguisher = "ABC",
  nearHeat,
  promptKind,
  joystickEnabled = true,
  joystickSide = "left",
  joystickSticky = false,
  disabled = false,
  joystickMode = "fixed",
}: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const stickId = useRef<number | null>(null);
  const sprayId = useRef<number | null>(null);
  const rescueId = useRef<number | null>(null);
  const callbacks = useRef({ onMove, onSpray, onRescue });
  callbacks.current = { onMove, onSpray, onRescue };
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [spraying, setSpraying] = useState(false);
  const [calming, setCalming] = useState(false);

  const updateStick = (clientX: number, clientY: number) => {
    const base = baseRef.current;
    if (!base) return;
    const rect = base.getBoundingClientRect();
    const max = Math.max(24, rect.width / 2 - 22);
    let dx = clientX - (rect.left + rect.width / 2);
    let dy = clientY - (rect.top + rect.height / 2);
    const dist = Math.hypot(dx, dy);
    if (dist > max) {
      dx = (dx / dist) * max;
      dy = (dy / dist) * max;
    }
    setKnob({ x: dx, y: dy });
    const nx = Math.abs(dx / max) < 0.14 ? 0 : dx / max;
    const ny = Math.abs(dy / max) < 0.14 ? 0 : -dy / max;
    callbacks.current.onMove(nx, ny);
  };

  // Track touch position for free mode
  const touchPos = useRef({ x: 0, y: 0 });

  const releaseStick = useCallback(() => {
    stickId.current = null;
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
  const releasePointer = useCallback((event: { pointerId: number }) => {
    if (event.pointerId === stickId.current) releaseStick();
    if (event.pointerId === sprayId.current) stopSpray();
    if (event.pointerId === rescueId.current) stopRescue();
  }, [releaseStick, stopSpray, stopRescue]);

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
    if (!promptKind && rescueId.current !== null) stopRescue();
  }, [promptKind, stopRescue]);

  const padLabel =
    nearExtinguisher && !promptKind
      ? "Extintor"
      : promptKind === "stairs"
      ? "Subir"
      : promptKind === "debris"
      ? "Limpiar"
      : "Calmar";

  const padIcon =
    nearExtinguisher && !promptKind
      ? <ExtinguisherIcon className="h-9 w-9" />
      : promptKind === "stairs"
      ? (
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
        )
      : promptKind === "debris"
      ? (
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
        )
      : (
          <RabbitGlyph />
        );

  // Determine joystick behavior based on mode
  const isFreeMode = joystickMode === "free";

  return (
    <div
      className={cn(
        "safe-bottom pointer-events-none absolute inset-x-0 bottom-0 z-30 flex touch-none select-none items-end justify-between px-3",
        joystickSide === "right" && "flex-row-reverse"
      )}
    >
      {isFreeMode && joystickEnabled && (
        // Free mode: joystick follows touch on left side
        <div
          className="pointer-events-auto absolute inset-x-0 bottom-0 z-30 max-w-full"
          onTouchStart={(event) => {
            if (!disabled && event.touches) {
              const touch = event.touches[0];
              if (touch) {
                touchPos.current = {
                  x: touch.clientX,
                  y: touch.clientY,
                };
              }
            }
          }}
        >
          <div
            ref={baseRef}
            aria-label="Joystick de movimiento"
            data-testid="joystick"
            className="joystick-base pointer-events-auto relative h-[112px] w-[112px] rounded-full"
            style={{ left: "" }}
            onPointerDown={(event) => {
              if (disabled || stickId.current !== null || event.button !== 0)
                return;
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
          >
            <div className="pointer-events-none absolute inset-0 grid place-items-center opacity-45">
              <JoystickIcon className="h-12 w-12 text-cream" />
            </div>
            <div
              className="joystick-knob pointer-events-none absolute left-1/2 top-1/2 h-[64px] w-[64px] rounded-full"
              style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
            />
          </div>
          <span
            className="rounded-full bg-ink/45 px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.16em] text-cream/80 backdrop-blur-sm"
          >
            Mover
          </span>
        </div>
      )}

      {!isFreeMode && (joystickEnabled || joystickSticky) && (
        // Fixed mode joystick (original behavior)
        <div
          className={cn("flex flex-col items-center gap-1", joystickSide === "right" && "flex-row-reverse")}
        >
          <div
            ref={baseRef}
            aria-label="Joystick de movimiento"
            data-testid="joystick"
            className="joystick-base pointer-events-auto relative h-[112px] w-[112px] rounded-full"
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
          >
            <div className="pointer-events-none absolute inset-0 grid place-items-center opacity-45">
              <JoystickIcon className="h-12 w-12 text-cream" />
            </div>
            <div
              className="joystick-knob pointer-events-none absolute left-1/2 top-1/2 h-[64px] w-[64px] rounded-full"
              style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
            />
          </div>
          <span
            className="rounded-full bg-ink/45 px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.16em] text-cream/80 backdrop-blur-sm"
          >
            Mover
          </span>
        </div>
      )}

      <div className="flex flex-col items-center gap-1.5">
        {!joystickEnabled && (
          <span
            className="text-[8px] text-cream/60 uppercase tracking-[0.16em] font-bold"
          >
            Arrastra para moverte
          </span>
        )}
      </div>

      <div className="flex flex-col items-center gap-2.5">
        {(promptKind || nearExtinguisher) && (
          <div className="rescue-wrap flex flex-col items-center gap-1">
            <button
              type="button"
              aria-label={
                nearExtinguisher && !promptKind
                  ? "Cambiar extintor"
                  : promptKind === "stairs"
                  ? "Subir al siguiente piso"
                  : promptKind === "debris"
                  ? "Apartar escombros"
                  : "Calmar al conejito"
              }
              aria-pressed={calming}
              data-testid="rescue"
              disabled={disabled}
              className={cn(
                "rescue-btn pointer-events-auto grid h-[74px] w-[74px] place-items-center rounded-full",
                promptKind === "debris" && "rescue-btn--debris",
                promptKind === "stairs" && "rescue-btn--stairs",
                calming && "pressed"
              )}
              onPointerDown={(event) => {
                if (disabled || rescueId.current !== null || event.button !== 0)
                  return;
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                rescueId.current = event.pointerId;
                setCalming(true);
                if (nearExtinguisher && !promptKind) {
                  onCycleExtinguisher?.();
                } else {
                  callbacks.current.onRescue(true);
                }
                navigator.vibrate?.(10);
              }}
              onPointerUp={releasePointer}
              onPointerCancel={releasePointer}
              onLostPointerCapture={releasePointer}
              onContextMenu={(event) => event.preventDefault()}
            >
              {padIcon}
            </button>
            <span
              className={cn(
                "rounded-full px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-[0.14em] text-cream shadow-lg",
                promptKind === "stairs" ? "bg-ember text-ink" : promptKind === "debris" ? "bg-[#8a6a48]" : "bg-moss"
              )}
            >
              {padLabel}
            </span>
          </div>
        )}

        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            aria-label={
              "Rociar " +
                (nearHeat ? "calor" : extinguisherNames[extinguisher] ?? "agua")
            }
            aria-pressed={spraying}
            data-testid="spray"
            disabled={disabled}
            className={cn(
              "spray-btn pointer-events-auto relative grid h-[92px] w-[92px] place-items-center rounded-full",
              (spraying || nearHeat) && "pressed",
              nearHeat &&
                "!bg-gradient-to-b !from-[#c9412a] !to-[#9e301d]"
            )}
            onPointerDown={(event) => {
              if (disabled || sprayId.current !== null || event.button !== 0)
                return;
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
                <span
                  className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-ink/35 bg-paper px-2 py-0.5 text-[8.5px] font-extrabold uppercase tracking-[0.12em] text-ink"
                >
                  Calor
                </span>
              </>
            ) : (
              <>
                <ExtinguisherIcon className="h-9 w-9" />
                <span
                  className="absolute -bottom-1 left-1/2 -translate-x-1/2 rounded-full border border-ink/35 bg-paper px-2 py-0.5 text-[8.5px] font-extrabold uppercase tracking-[0.12em] text-ink"
                >
                  {extinguisher}
                </span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default memo(TouchControls);