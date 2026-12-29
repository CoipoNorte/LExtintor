import { useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/utils/cn";
import {
  DEFAULT_LANDSCAPE_LAYOUT,
  DEFAULT_PORTRAIT_LAYOUT,
  type LayoutMap,
  type LayoutPoint,
  type LayoutProfile,
  SIZE_LIMITS,
  type Orientation,
  type SizedKey,
} from "@/game/input/controls";
import { CheckIcon, ExtinguisherIcon, JoystickIcon, MapIcon, RestartIcon } from "../ui/Icons";
import { Choices, MenuAction, MenuHeader } from "../ui/Menu";

interface Props {
  layout: LayoutMap;
  initialOrientation: Orientation;
  onOrientationChange?: (orientation: Orientation) => void;
  onChange: (layout: LayoutMap) => void;
  onClose: () => void;
}

type ItemKey = SizedKey | "minimap";
/** Las de arriba se pegan a los bordes; las demás guardan aire para el dedo. */
const edgeOf = (key: ItemKey) => (key === "bar" || key === "buttons" ? 0 : 0.07);

const ITEMS: Array<{ key: ItemKey; label: string }> = [
  { key: "joystick", label: "Joystick" },
  { key: "spray", label: "Rociar" },
  { key: "rescue", label: "Acción" },
  { key: "minimap", label: "Minimapa" },
  { key: "bar", label: "Datos" },
  { key: "buttons", label: "Botones" },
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
  const [picked, setPicked] = useState<ItemKey>("joystick");
  const profile = layout[orientation];
  // La muestra tiene la forma de esta pantalla: en una tableta no engaña.
  const [long, short] = [Math.max(window.innerWidth, window.innerHeight), Math.min(window.innerWidth, window.innerHeight)];
  const shape = orientation === "portrait" ? short / long : long / short;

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
    setPicked(key);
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
      x: clamp01((event.clientX - drag.dx - rect.left) / rect.width, edgeOf(drag.key), 1 - edgeOf(drag.key)),
      y: clamp01((event.clientY - drag.dy - rect.top) / rect.height, edgeOf(drag.key), 1 - edgeOf(drag.key)),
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
        bar: { ...fallback.bar },
        buttons: { ...fallback.buttons },
        sizes: { ...fallback.sizes },
        minimapScale: fallback.minimapScale,
      },
    });
  };

  const scale = picked === "minimap" ? profile.minimapScale : profile.sizes[picked];
  const setScale = (value: number) => {
    if (picked !== "minimap") {
      onChange({ ...layout, [orientation]: { ...profile, sizes: { ...profile.sizes, [picked]: clamp01(value, SIZE_LIMITS[0], SIZE_LIMITS[1]) } } });
      return;
    }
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
    transform: edgeOf(key) ? "translate(-50%, -50%)" : `translate(${-profile[key].x * 100}%, ${-profile[key].y * 100}%)`,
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
        <MenuHeader icon={MapIcon} tone="bg-sage/70" eyebrow="HUD" title="Mover botones y mapa" subtitle="Arrastra cada pieza a su sitio y elige su tamaño." onClose={onClose} />
        <div className="mt-3">
          <Choices label="Orientación" columns={2} value={orientation} onChange={switchOrientation} options={[{ id: "portrait", label: "Vertical" }, { id: "landscape", label: "Horizontal" }]} />
        </div>

        <div className="mt-3 flex items-center justify-center rounded-2xl border border-ink/12 bg-ink/90 p-3">
          <div
            ref={previewRef}
            className={cn(
              "relative overflow-hidden rounded-xl border border-cream/20 bg-[#1d1611]",
              orientation === "portrait" ? "h-[340px] max-w-full" : "w-full"
            )}
            style={{ aspectRatio: shape }}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-black/40 to-transparent" />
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
                      x: clamp01(profile[key].x + dx, edgeOf(key), 1 - edgeOf(key)),
                      y: clamp01(profile[key].y + dy, edgeOf(key), 1 - edgeOf(key)),
                    });
                  }}
                  className={cn("absolute z-10 cursor-grab touch-none select-none rounded-xl active:cursor-grabbing", picked === key && "outline outline-2 outline-offset-2 outline-[#ffcf4a]")}
                  onFocus={() => setPicked(key)}
                  style={itemStyle(key)}
                >
                  {key === "bar" || key === "buttons" ? (
                    <div className="flex items-center gap-1 rounded-full bg-cream/85 px-1.5 text-ink shadow-lg" style={{ height: `${15 * profile.sizes[key]}px` }}>
                      {Array.from({ length: 3 }, (_, i) => <i key={i} className="block rounded-full bg-ink/60" style={{ width: `${(key === "bar" ? 11 : 8) * profile.sizes[key]}px`, height: `${(key === "bar" ? 5 : 8) * profile.sizes[key]}px` }} />)}
                    </div>
                  ) : isMinimap ? (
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
                      style={{ scale: String(0.8 * profile.sizes[key as SizedKey]) }}
                    >
                      {isJoystick ? (
                        <JoystickIcon className="h-5 w-5" />
                      ) : (
                        <ExtinguisherIcon className="h-5 w-5" />
                      )}
                    </div>
                  )}
                  <span className="mt-0.5 block text-center text-[9px] font-extrabold text-cream drop-shadow">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-3">
          <Choices label="Pieza" columns={3} value={picked} onChange={setPicked} options={ITEMS.map(({ key, label }) => ({ id: key, label }))} />
        </div>
        <div className="mt-2 set-card">
          <div className="flex items-center justify-between gap-2">
            <span className="set-name">Tamaño: {ITEMS.find((item) => item.key === picked)?.label}</span>
            <span className="tabular font-mono text-[12px] font-bold text-ink-soft/75">
              {Math.round(scale * 100)}%
            </span>
          </div>
          <input
            type="range"
            min="60"
            max={picked === "minimap" ? 180 : SIZE_LIMITS[1] * 100}
            step="5"
            value={Math.round(scale * 100)}
            aria-label="Tamaño de la pieza"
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
