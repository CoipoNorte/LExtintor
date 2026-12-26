import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";
import { askMotion } from "@/utils/motion";
import {
  DEFAULT_CONTROLS,
  keyLabel,
  type ControlBindings,
  type LayoutMap,
  type Orientation,
} from "@/game/controls";
import { MenuAction, MenuHeader, MenuSection, Modal, ToggleRow } from "./Menu";
import LayoutEditor from "./LayoutEditor";
import {
  JoystickIcon,
  KeyboardIcon,
  MapIcon,
  RestartIcon,
  GyroIcon,
  TiltIcon,
} from "./Icons";

interface Props {
  controls: ControlBindings;
  currentOrientation: Orientation;
  tiltOn: boolean;
  canTilt: boolean;
  onChange: (controls: ControlBindings) => void;
  onToggleTilt: () => void;
  gyroOn: boolean;
  onToggleGyro: () => void;
  onClose: () => void;
}

const FPS_OPTIONS = [
  { fps: 60, label: "60 fps", hint: "Más fluido" },
  { fps: 40, label: "40 fps", hint: "Equilibrado" },
  { fps: 30, label: "30 fps", hint: "Menos batería" },
  { fps: 24, label: "24 fps", hint: "Ahorro" },
];

const BEE_OPTIONS = [
  { id: "drag", label: "Arrastrar", hint: "Sigue tu dedo" },
  { id: "touch", label: "Tocar", hint: "Izquierda o derecha" },
  { id: "tilt", label: "Inclinar", hint: "Con el giroscopio" },
] as const;

type Capture = "spray" | "interact" | "switchExtinguisher" | null;

function gamepadName(): string | null {
  if (!("getGamepads" in navigator)) return null;
  for (const pad of navigator.getGamepads()) {
    if (pad && pad.connected) return pad.id.slice(0, 42);
  }
  return null;
}

export default function ControlsMenu({
  controls,
  currentOrientation,
  tiltOn,
  canTilt,
  onChange,
  onToggleTilt,
  gyroOn,
  onToggleGyro,
  onClose,
}: Props) {
  const [capture, setCapture] = useState<Capture>(null);
  const [layoutOpen, setLayoutOpen] = useState(false);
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
    onChange({ ...DEFAULT_CONTROLS, layout: JSON.parse(JSON.stringify(DEFAULT_CONTROLS.layout)) as LayoutMap });
    setResetFlash(true);
    window.setTimeout(() => setResetFlash(false), 1200);
  }, [onChange]);

  const keyRow = (label: string, hint: string, code: string, target: Exclude<Capture, null>) => (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-ink/10 bg-cream/55 px-2.5 py-2">
      <div className="min-w-0">
        <p className="font-display text-[14px] font-bold leading-tight">{label}</p>
        <p className="mt-0.5 text-[12px] leading-snug text-ink-soft/65">{hint}</p>
      </div>
      <button
        type="button"
        onClick={() => setCapture(capture === target ? null : target)}
        aria-pressed={capture === target}
        className={cn(
          "btn-chunky shrink-0 px-3 py-1.5 font-mono text-[13px]",
          capture === target ? "bg-fire text-cream" : "bg-cream text-ink"
        )}
      >
        {capture === target ? "Pulsa una tecla…" : keyLabel(code)}
      </button>
    </div>
  );

  return (
    <Modal label="Controles">
      <MenuHeader
        icon={KeyboardIcon}
        tone="bg-sage/70"
        eyebrow="Ajustes del juego"
        title="Controles"
        subtitle="Teclado, pantalla táctil, mando y rendimiento. Los cambios se guardan en este dispositivo."
        onClose={onClose}
      />

      <div className="mt-3 space-y-2.5">
        <MenuSection title="Teclado" icon={KeyboardIcon}>
          <div className="space-y-1.5">
            {keyRow("Interactuar", "Calmar conejitos, apartar escombros, comer queso y usar la escalera.", controls.interact, "interact")}
            {keyRow("Apagar fuego", "Mantén pulsado para rociar. El alcance es corto.", controls.spray, "spray")}
            {keyRow("Cambiar extintor", "Mantenla un segundo junto a un extintor para cambiarlo por el que llevas. El tuyo se queda en su lugar.", controls.switchExtinguisher ?? "KeyB", "switchExtinguisher")}
            <p className="px-1 pt-0.5 text-[12px] leading-relaxed text-ink-soft/60">
              Moverse: WASD o flechas. Esc cancela el cambio de tecla.
            </p>
          </div>
        </MenuSection>

        <MenuSection title="Pantalla táctil" icon={JoystickIcon}>
          <div className="space-y-1.5">
            <div className="rounded-xl border border-ink/10 bg-cream/55 px-2.5 py-2">
              <p className="font-display text-[14px] font-bold leading-tight">Joystick táctil</p>
              <p className="mt-0.5 text-[12px] leading-snug text-ink-soft/65">
                {controls.joystickMode === "fixed"
                  ? "Fijo: siempre visible en el mismo lugar."
                  : "Libre: aparece donde tocas y sigue tu dedo."}
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {(["fixed", "free"] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    aria-pressed={controls.joystickMode === mode}
                    onClick={() => onChange({ ...controls, joystick: true, joystickMode: mode })}
                    className={cn(
                      "btn-chunky flex-col gap-0.5 px-1.5 py-2",
                      controls.joystickMode === mode ? "bg-fire text-cream" : "bg-cream text-ink"
                    )}
                  >
                    <span className="font-display text-[13px] font-bold">{mode === "fixed" ? "Fijo" : "Libre"}</span>
                    <span className="text-[11px] font-medium opacity-75">
                      {mode === "fixed" ? "Siempre visible" : "Aparece al tocar"}
                    </span>
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-ink/10 bg-cream/55 px-2.5 py-2">
              <p className="font-display text-[14px] font-bold leading-tight">Abeja saltarina</p>
              <p className="mt-0.5 text-[12px] leading-snug text-ink-soft/65">Cómo la llevas de lado a lado. Las flechas del teclado valen siempre.</p>
              <div className="mt-2 grid grid-cols-3 gap-1.5">
                {BEE_OPTIONS.map(({ id, label, hint }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={controls.beeSteer === id}
                    // El permiso del sensor solo se puede pedir desde un toque.
                    onClick={async () => { if (id !== "tilt" || await askMotion()) onChange({ ...controls, beeSteer: id }); }}
                    className={cn("btn-chunky flex-col gap-0.5 px-1 py-2", controls.beeSteer === id ? "bg-fire text-cream" : "bg-cream text-ink")}
                  >
                    <span className="font-display text-[13px] font-bold">{label}</span>
                    <span className="text-[11px] font-medium leading-tight opacity-75">{hint}</span>
                  </button>
                ))}
              </div>
            </div>
            <MenuAction
              icon={JoystickIcon}
              title="Lado del joystick"
              subtitle={
                controls.joystickMode === "free"
                  ? "Elige en qué mitad de la pantalla se activa el joystick libre."
                  : "Elige en qué lado se coloca el joystick fijo."
              }
              onClick={() => onChange({ ...controls, joystickSide: controls.joystickSide === "left" ? "right" : "left" })}
              right={
                <span className="rounded-md bg-ink/10 px-2 py-0.5 font-mono text-[12px] font-bold">
                  {controls.joystickSide === "left" ? "Izq." : "Der."}
                </span>
              }
            />
            <MenuAction
              icon={MapIcon}
              title="Personalizar botones y mapa"
              subtitle="Recoloca joystick, rociar, acción y minimapa. Se guarda por separado en vertical y horizontal."
              onClick={() => setLayoutOpen(true)}
              right={
                <span className="rounded-md bg-ink/10 px-2 py-0.5 text-[12px] font-bold uppercase">
                  {currentOrientation === "portrait" ? "Vertical" : "Horizontal"}
                </span>
              }
            />
            <ToggleRow
              icon={TiltIcon}
              title="Inclinar el teléfono"
              subtitle={canTilt ? "Mueve a Momo inclinando el dispositivo." : "No disponible en este dispositivo."}
              checked={tiltOn}
              onChange={onToggleTilt}
              disabled={!canTilt}
            />
            <ToggleRow
              icon={GyroIcon}
              title="Mirar con el giroscopio"
              subtitle={canTilt ? "En los binoculares, el arco, las nubes y las vistas en primera persona, mueve el teléfono para mirar. Arrastrar sigue funcionando." : "No disponible en este dispositivo."}
              checked={gyroOn}
              onChange={onToggleGyro}
              disabled={!canTilt}
            />
          </div>
        </MenuSection>

        <MenuSection title="Mando físico" icon={JoystickIcon}>
          <div className="rounded-xl border border-ink/10 bg-cream/55 px-2.5 py-2">
            <p className="font-display text-[14px] font-bold">
              {pad ? "Mando conectado" : "Sin mando conectado"}
            </p>
            <p className="mt-0.5 truncate text-[12px] text-ink-soft/65" title={pad ?? undefined}>
              {pad ?? "Conecta un mando y pulsa un botón para detectarlo."}
            </p>
          </div>
          <p className="mt-1.5 px-1 text-[12px] leading-relaxed text-ink-soft/65">
            <b>Partida:</b> palanca izquierda o cruceta, moverte; derecha, mirar y apuntar; A, interactuar; X o RT, rociar; Y o LB, cambiar extintor; RB, otra opción (en los juegos, mira o voltereta); B, dejar un rato libre; Start, pausa; Atrás, mapa.
          </p>
          <p className="mt-1 px-1 text-[12px] leading-relaxed text-ink-soft/65">
            <b>Menús:</b> palanca o cruceta para elegir, A para aceptar, B para volver, palanca derecha para desplazarte.
          </p>
          <p className="mt-2 px-1 font-display text-[13px] font-bold">Rapidez al mirar</p>
          <div className="mt-1 grid grid-cols-3 gap-1.5">
            {([[0.6, "Suave"], [1, "Normal"], [1.6, "Rápida"]] as const).map(([speed, label]) => (
              <button key={speed} type="button" aria-pressed={controls.padSpeed === speed} onClick={() => onChange({ ...controls, padSpeed: speed })}
                className={cn("btn-chunky px-1 py-2 text-[13px]", controls.padSpeed === speed ? "bg-fire text-cream" : "bg-cream text-ink")}>{label}</button>
            ))}
          </div>
        </MenuSection>

        <MenuSection title="Rendimiento" icon={RestartIcon}>
          <div className="grid grid-cols-4 gap-1.5">
            {FPS_OPTIONS.map((option) => (
              <button
                key={option.fps}
                type="button"
                onClick={() => onChange({ ...controls, fps: option.fps })}
                aria-pressed={controls.fps === option.fps}
                title={option.hint}
                className={cn(
                  "btn-chunky flex-col gap-0.5 px-1.5 py-2 font-mono text-[12px]",
                  controls.fps === option.fps ? "bg-fire text-cream" : "bg-cream text-ink"
                )}
              >
                <span className="font-bold">{option.label}</span>
                <span className="text-[11px] font-medium opacity-75">{option.hint}</span>
              </button>
            ))}
          </div>
          <p className="mt-1.5 px-1 text-[12px] leading-relaxed text-ink-soft/60">
            Límite de fotogramas: {controls.fps} fps ({Math.round(1000 / controls.fps)} ms por fotograma).
          </p>
        </MenuSection>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-ink/12 pt-3">
        <MenuAction
          variant="ghost"
          icon={RestartIcon}
          title={resetFlash ? "Valores restaurados" : "Restaurar valores"}
          onClick={reset}
          className="w-auto"
        />
        <button
          type="button"
          onClick={onClose}
          className="btn-chunky bg-ink px-5 py-2 text-[13px] text-cream"
        >
          Listo
        </button>
      </div>

      {layoutOpen && (
        <LayoutEditor
          layout={controls.layout}
          initialOrientation={currentOrientation}
          onChange={(layout) => onChange({ ...controls, layout })}
          onClose={() => setLayoutOpen(false)}
        />
      )}
    </Modal>
  );
}
