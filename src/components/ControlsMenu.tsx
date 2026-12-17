import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";
import { keyLabel, type ControlBindings } from "@/game/controls";
import { CloseIcon, KeyboardIcon, SoundOffIcon, SoundOnIcon } from "./Icons";

interface Props {
  controls: ControlBindings;
  muted: boolean;
  onChange: (controls: ControlBindings) => void;
  onToggleMute: () => void;
  onClose: () => void;
}

const FPS_OPTIONS = [60, 40, 30, 24];

type Capture = "spray" | "interact" | "switchExtinguisher" | null;

function gamepadName(): string | null {
  if (!("getGamepads" in navigator)) return null;
  for (const pad of navigator.getGamepads()) {
    if (pad && pad.connected) return pad.id.slice(0, 42);
  }
  return null;
}

export default function ControlsMenu({ controls, muted, onChange, onToggleMute, onClose }: Props) {
  const [capture, setCapture] = useState<Capture>(null);
  const [pad, setPad] = useState<string | null>(() => gamepadName());
  const [resetFlash, setResetFlash] = useState(false);
  const captureRef = useRef<Capture>(null);
  captureRef.current = capture;

  useEffect(() => {
    const timer = window.setInterval(() => setPad(gamepadName()), 600);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!capture) return;
    const onKey = (event: KeyboardEvent) => {
      event.preventDefault();
      event.stopPropagation();
      if (event.code === "Escape") {
        setCapture(null);
        return;
      }
      const target = captureRef.current;
      if (!target) return;
      onChange({ ...controls, [target]: event.code });
      setCapture(null);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [capture, controls, onChange]);

  const reset = useCallback(() => {
    onChange({ spray: "Space", interact: "KeyE", switchExtinguisher: "KeyB", joystick: true, joystickSide: "left", joystickSticky: false, joystickMode: "fixed", fps: 60 });
    setResetFlash(true);
    window.setTimeout(() => setResetFlash(false), 1200);
  }, [onChange]);

  const row = (label: string, hint: string, code: string, target: Exclude<Capture, null>) => (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-ink/15 bg-white/35 px-3 py-2">
      <div className="min-w-0">
        <p className="font-display text-[12px] font-bold">{label}</p>
        <p className="text-[10px] leading-snug text-ink-soft/65">{hint}</p>
      </div>
      <button
        type="button"
        onClick={() => setCapture(capture === target ? null : target)}
        aria-pressed={capture === target}
        className={cn(
          "btn-chunky shrink-0 px-3 py-1.5 font-mono text-[11px]",
          capture === target ? "bg-fire text-cream" : "bg-cream text-ink"
        )}
      >
        {capture === target ? "Pulsa una tecla…" : keyLabel(code)}
      </button>
    </div>
  );

  return (
    <div className="overlay-in absolute inset-0 z-[60] flex items-start justify-center overflow-y-auto scroll-thin bg-ink/70 px-3 py-4 backdrop-blur-[3px] md:items-center md:py-6">
      <div className="card-rise paper relative my-auto w-full max-w-[460px] rounded-[22px] border-2 border-ink/80 p-4 md:rounded-[26px] md:p-6" role="dialog" aria-modal="true" aria-label="Configurar controles">
        <button type="button" onClick={onClose} className="icon-btn absolute -right-1.5 -top-1.5 h-8 w-8 !rounded-full" aria-label="Cerrar controles">
          <CloseIcon className="h-4 w-4" />
        </button>
        <div className="mb-3 flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-lg border-2 border-ink bg-sage/60 shadow-[2px_2px_0_#241b14]">
            <KeyboardIcon className="h-5 w-5" />
          </span>
          <div>
            <p className="eyebrow !opacity-55">Acción 1 y Acción 2</p>
            <h2 className="font-display text-2xl font-extrabold leading-none">Controles</h2>
          </div>
        </div>

        <div className="space-y-2">
          {row("Acción 1 · Interactuar", "Calmar conejitos, apartar escombros y subir por la escalera.", controls.interact, "interact")}
          {row("Acción 2 · Apagar fuego", "Mantener para rociar. Alcance corto: acércate.", controls.spray, "spray")}
          {row("Acción · Cambiar extintor", "Cicla A → ABC → BC → D → K según el fuego.", controls.switchExtinguisher ?? "KeyB", "switchExtinguisher")}
          <p className="px-1 text-[10px] leading-relaxed text-ink-soft/60">
            Moverse sigue siendo WASD / flechas. Esc cancela la captura. Los cambios se guardan en este dispositivo.
          </p>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={() => onChange({ ...controls, joystick: !controls.joystick })}
            className="flex items-center justify-between gap-2 rounded-xl border border-ink/15 bg-white/35 px-3 py-2 text-left" aria-pressed={controls.joystick}>
            <span className="text-[11px] font-semibold">Joystick táctil</span>
            <span className={cn("toggle scale-[0.85]", controls.joystick && "on")} />
          </button>
          <button type="button" onClick={() => onChange({ ...controls, joystickSide: controls.joystickSide === "left" ? "right" : "left" })}
            className="flex items-center justify-between gap-2 rounded-xl border border-ink/15 bg-white/35 px-3 py-2 text-left">
            <span className="text-[11px] font-semibold">Lado del joystick</span>
            <span className="rounded-md bg-ink/8 px-1.5 py-0.5 font-mono text-[10px] font-bold">
              {controls.joystickSide === "left" ? "Izq." : "Der."}
            </span>
          </button>
          <button type="button" onClick={() => onChange({ ...controls, joystickMode: controls.joystickMode === "fixed" ? "free" : "fixed" })}
            className="flex items-center justify-between gap-2 rounded-xl border border-ink/15 bg-white/35 px-3 py-2 text-left" aria-pressed={controls.joystickMode === "free"}>
            <span className="text-[11px] font-semibold">Modo joystick</span>
            <span className="rounded-md bg-ink/8 px-1.5 py-0.5 font-mono text-[10px] font-bold">
              {controls.joystickMode === "fixed" ? "Fijo" : "Libre"}
            </span>
          </button>
          <button type="button" onClick={() => onChange({ ...controls, joystickSticky: !controls.joystickSticky })}
            className="flex items-center justify-between gap-2 rounded-xl border border-ink/15 bg-white/35 px-3 py-2 text-left" aria-pressed={controls.joystickSticky}>
            <span className="text-[11px] font-semibold">Joystick pegajoso</span>
            <span className={cn("toggle scale-[0.85]", controls.joystickSticky && "on")} />
          </button>
          <button type="button" onClick={onToggleMute}
            className="flex items-center justify-between gap-2 rounded-xl border border-ink/15 bg-white/35 px-3 py-2 text-left" aria-pressed={!muted}>
            <span className="flex items-center gap-1.5 text-[11px] font-semibold">
              {muted ? <SoundOffIcon className="h-3.5 w-3.5" /> : <SoundOnIcon className="h-3.5 w-3.5" />} Sonido
            </span>
            <span className={cn("toggle scale-[0.85]", !muted && "on")} />
          </button>
          <div className="rounded-xl border border-ink/15 bg-white/35 px-3 py-2">
            <p className="text-[11px] font-semibold">Mando físico</p>
            <p className="truncate text-[9.5px] text-ink-soft/60" title={pad ?? undefined}>
              {pad ? `Conectado: ${pad}` : "Sin mando: conecta y pulsa un botón"}
            </p>
          </div>
        </div>

        <p className="mt-3 rounded-lg border border-ink/12 bg-ink/5 px-2.5 py-2 text-[10px] leading-relaxed text-ink-soft/75">
          Mando: stick izquierdo para moverte · RT o A para rociar · X, Y o B para interactuar · LB para cambiar de extintor.
        </p>

        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {FPS_OPTIONS.map((fps) => (
            <button
              key={fps}
              type="button"
              onClick={() => onChange({ ...controls, fps })}
              className={cn(
                "btn-chunky shrink-0 px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em]",
                controls.fps === fps ? "bg-fire text-cream" : "bg-cream text-ink"
              )}
              aria-pressed={controls.fps === fps}
            >
              {fps} fps
            </button>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <button type="button" onClick={reset} className="text-[10px] font-semibold uppercase tracking-[0.08em] text-ink-soft/55 underline decoration-dotted underline-offset-2 hover:text-fire-deep">
            {resetFlash ? "Valores restaurados" : "Restaurar valores"}
          </button>
          <button type="button" onClick={onClose} className="btn-chunky bg-ink px-4 py-2 text-[11px] uppercase tracking-[0.06em] text-cream">
            Listo
          </button>
        </div>

        {/* Indicador visual de estabilidad FPS */}
        <p className="mt-2 text-[9px] font-mono text-ink-soft/60">
          FPS estable: <span className={cn("text-fire", controls.fps === 60 && "animate-flicker", controls.fps === 40 && "" , controls.fps === 30 && "" , controls.fps === 24 && "")}>{controls.fps}</span> fps
          (dt={Math.round(1000 / controls.fps)}ms por frame)
        </p>
      </div>
    </div>
  );
}
