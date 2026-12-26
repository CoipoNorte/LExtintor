import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/utils/cn";
import {
  DEFAULT_LANDSCAPE_LAYOUT,
  DEFAULT_PORTRAIT_LAYOUT,
  type LayoutMap,
  type LayoutPoint,
  type LayoutProfile,
  type Orientation,
} from "@/game/controls";
import { CheckIcon, ExtinguisherIcon, JoystickIcon, MapIcon, RestartIcon } from "./Icons";
import { Choices, MenuAction, MenuHeader } from "./Menu";

interface Props {
  layout: LayoutMap;
  initialOrientation: Orientation;
  onOrientationChange?: (orientation: Orientation) => void;
  onChange: (layout: LayoutMap) => void;
  onClose: () => void;
}

type ItemKey = "joystick" | "spray" | "rescue" | "minimap";

const ITEMS: Array<{ key: ItemKey; label: string }> = [
  { key: "joystick", label: "Joystick" },
  { key: "spray", label: "Rociar" },
  { key: "rescue", label: "Acción" },
  { key: "minimap", label: "Minimapa" },
];

function clamp01(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

export default function LayoutEditor({
  layout,
  initialOrientation,
  onOrientationChange,
  onChange,
  onClose,
}: Props) {
  const [orientation, setOrientation] = useState<Orientation>(initialOrientation);
  const previewRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ key: ItemKey; dx: number; dy: number } | null>(null);
  const profile = layout[orientation];

  const updatePoint = (key: ItemKey, point: LayoutPoint) => {
    onChange({
      ...layout,
      [orientation]: { ...profile, [key]: point },
    });
  };

  const startDrag = (key: ItemKey, event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    const preview = previewRef.current;
    if (!preview) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const rect = preview.getBoundingClientRect();
    const point = profile[key];
    const cx = rect.left + point.x * rect.width;
    const cy = rect.top + point.y * rect.height;
    dragRef.current = { key, dx: event.clientX - cx, dy: event.clientY - cy };
  };

  const moveDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const preview = previewRef.current;
    if (!drag || !preview) return;
    const rect = preview.getBoundingClientRect();
    updatePoint(drag.key, {
      x: clamp01((event.clientX - drag.dx - rect.left) / rect.width, 0.07, 0.93),
      y: clamp01((event.clientY - drag.dy - rect.top) / rect.height, 0.08, 0.92),
    });
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const resetOrientation = () => {
    const fallback: LayoutProfile =
      orientation === "portrait" ? DEFAULT_PORTRAIT_LAYOUT : DEFAULT_LANDSCAPE_LAYOUT;
    onChange({
      ...layout,
      [orientation]: {
        joystick: { ...fallback.joystick },
        spray: { ...fallback.spray },
        rescue: { ...fallback.rescue },
        minimap: { ...fallback.minimap },
        minimapScale: fallback.minimapScale,
      },
    });
  };

  const setScale = (value: number) => {
    onChange({
      ...layout,
      [orientation]: { ...profile, minimapScale: clamp01(value, 0.6, 1.8) },
    });
  };

  const switchOrientation = (next: Orientation) => {
    setOrientation(next);
    onOrientationChange?.(next);
  };

  const itemStyle = (key: ItemKey): CSSProperties => ({
    left: `${profile[key].x * 100}%`,
    top: `${profile[key].y * 100}%`,
    transform: "translate(-50%, -50%)",
    touchAction: "none",
  });

  return createPortal(
    <div className="modal-screen overlay-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Mover botones y mapa"
        className="modal-card card-rise paper scroll-thin"
      >
        <MenuHeader icon={MapIcon} tone="bg-sage/70" eyebrow="HUD" title="Mover botones y mapa" subtitle="Arrastra cada uno a su sitio." onClose={onClose} />
        <div className="mt-3">
          <Choices label="Orientación" columns={2} value={orientation} onChange={switchOrientation} options={[{ id: "portrait", label: "Vertical" }, { id: "landscape", label: "Horizontal" }]} />
        </div>

        <div className="mt-3 flex items-center justify-center rounded-2xl border border-ink/12 bg-ink/90 p-3">
          <div
            ref={previewRef}
            className={cn(
              "relative overflow-hidden rounded-xl border border-cream/20 bg-[#1d1611]",
              orientation === "portrait" ? "aspect-[9/16] h-[300px] max-w-full" : "aspect-[16/9] w-full"
            )}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-black/40 to-transparent" />
            {orientation === "portrait" && (
              <div className="pointer-events-none absolute left-2 top-2 h-5 w-20 rounded-full border border-cream/15 bg-black/40" />
            )}
            <div
              className="pointer-events-none absolute right-2 top-2"
              style={{ left: orientation === "portrait" ? undefined : "52%" }}
            >
              <div className="h-4 w-28 rounded-full border border-cream/15 bg-black/40" />
            </div>

            {ITEMS.map((item) => {
              const key = item.key;
              const isMinimap = key === "minimap";
              const isJoystick = key === "joystick";
              return (
                <div
                  key={key}
                  role="button"
                  tabIndex={0}
                  aria-label={`Mover ${item.label}`}
                  data-testid={`layout-${key}`}
                  onPointerDown={(event) => startDrag(key, event)}
                  onPointerMove={moveDrag}
                  onPointerUp={endDrag}
                  onPointerCancel={endDrag}
                  onLostPointerCapture={endDrag}
                  onKeyDown={(event) => {
                    const step = event.shiftKey ? 0.05 : 0.02;
                    let dx = 0;
                    let dy = 0;
                    if (event.key === "ArrowLeft") dx = -step;
                    else if (event.key === "ArrowRight") dx = step;
                    else if (event.key === "ArrowUp") dy = -step;
                    else if (event.key === "ArrowDown") dy = step;
                    else return;
                    event.preventDefault();
                    updatePoint(key, {
                      x: clamp01(profile[key].x + dx, 0.07, 0.93),
                      y: clamp01(profile[key].y + dy, 0.08, 0.92),
                    });
                  }}
                  className="absolute z-10 cursor-grab touch-none select-none active:cursor-grabbing"
                  style={itemStyle(key)}
                >
                  {isMinimap ? (
                    <div
                      className="flex flex-col items-center justify-center rounded-lg border border-cream/40 bg-ink/80 text-cream shadow-lg"
                      style={{
                        width: `${42 * profile.minimapScale}px`,
                        height: `${32 * profile.minimapScale}px`,
                      }}
                    >
                      <MapIcon className="h-4 w-4 text-ember" />
                      <span className="mt-0.5 text-[6px] font-bold">
                        Mapa
                      </span>
                    </div>
                  ) : (
                    <div
                      className={cn(
                        "grid place-items-center rounded-full border-2 text-cream shadow-lg",
                        isJoystick
                          ? "h-11 w-11 border-cream/40 bg-cream/15"
                          : key === "spray"
                            ? "h-11 w-11 border-[#3a2214] bg-fire"
                            : "h-10 w-10 border-[#1f3a26] bg-[#4f8f5c]"
                      )}
                    >
                      {isJoystick ? (
                        <JoystickIcon className="h-5 w-5" />
                      ) : (
                        <ExtinguisherIcon className="h-5 w-5" />
                      )}
                    </div>
                  )}
                  <span className="mt-0.5 block text-center text-[7px] font-extrabold text-cream drop-shadow">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-3 set-card">
          <div className="flex items-center justify-between gap-2">
            <span className="set-name">Escala del minimapa</span>
            <span className="tabular font-mono text-[12px] font-bold text-ink-soft/75">
              {Math.round(profile.minimapScale * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="60"
            max="180"
            step="5"
            value={Math.round(profile.minimapScale * 100)}
            aria-label="Escala del minimapa"
            onChange={(event) => setScale(Number(event.target.value) / 100)}
            className="mt-1.5 w-full cursor-pointer accent-[#c94a21]"
          />
        </div>

        <p className="set-note px-1">
          {orientation === "portrait"
            ? "Vista vertical: se aplica cuando el móvil está de pie."
            : "Vista horizontal: se aplica con el móvil girado o en pantalla completa horizontal."}
        </p>

        <MenuAction variant="ghost" icon={RestartIcon} title="Restaurar valores" onClick={resetOrientation} className="mt-2" />
        <MenuAction variant="primary" icon={CheckIcon} title="Listo" onClick={onClose} className="mt-2" />
      </div>
    </div>,
    document.body
  );
}
