import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/utils/cn";
import {
  DEFAULT_CONTROLS,
  keyLabel,
  type ControlBindings,
} from "@/game/input/controls";
import { Choices, MenuAction, MenuSection, ToggleRow, useEscape } from "../ui/Menu";
import GameControlsMenu from "./GameControlsMenu";
import {
  JoystickIcon,
  KeyboardIcon,
  RestartIcon,
  GyroIcon,
  TiltIcon,
  GoalIcon,
} from "../ui/Icons";

export interface ControlsProps {
  controls: ControlBindings;
  tiltOn: boolean;
  canTilt: boolean;
  onChange: (controls: ControlBindings) => void;
  onToggleTilt: () => void;
  gyroOn: boolean;
  onToggleGyro: () => void;
}

type Capture = "spray" | "interact" | "switchExtinguisher" | null;

function gamepadName(): string | null {
  if (!("getGamepads" in navigator)) return null;
  for (const pad of navigator.getGamepads()) {
    if (pad && pad.connected) return pad.id.slice(0, 42);
  }
  return null;
}

/** Apartado «Controles» de Ajustes. */
export default function ControlsMenu({
  controls,
  tiltOn,
  canTilt,
  onChange,
  onToggleTilt,
  gyroOn,
  onToggleGyro,
}: ControlsProps) {
  const [capture, setCapture] = useState<Capture>(null);
  const [gamesOpen, setGamesOpen] = useState(false);
  const [pad, setPad] = useState<string | null>(() => gamepadName());
  const [resetFlash, setResetFlash] = useState(false);
  const captureRef = useRef<Capture>(null);
  captureRef.current = capture;
  useEscape(gamesOpen, () => setGamesOpen(false));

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
    // El sitio de los botones y los fotogramas se ajustan en HUD y en Pantalla: no se tocan desde aquí.
    onChange({ ...DEFAULT_CONTROLS, games: {}, layout: controls.layout, fps: controls.fps });
    setResetFlash(true);
    window.setTimeout(() => setResetFlash(false), 1200);
  }, [controls.fps, controls.layout, onChange]);

  const keyRow = (label: string, hint: string, code: string, target: Exclude<Capture, null>) => (
    <div className="flex items-center justify-between gap-3 set-card">
      <div className="min-w-0">
        <p className="set-name">{label}</p>
        <p className="set-note">{hint}</p>
      </div>
      <button
        type="button"
        onClick={() => setCapture(capture === target ? null : target)}
        aria-pressed={capture === target}
        className={cn(
          "key-btn", capture === target && "is-on"
        )}
      >
        {capture === target ? "Pulsa una tecla…" : keyLabel(code)}
      </button>
    </div>
  );

  return (
    <div>
      <div className="space-y-2.5">
        <MenuSection title="Minijuegos" icon={GoalIcon}>
          <MenuAction
            icon={GoalIcon}
            title="Control de cada minijuego"
            subtitle="Elige en cuáles arrastras, tocas, inclinas el teléfono o miras con el giroscopio."
            onClick={() => setGamesOpen(true)}
          />
        </MenuSection>

        <MenuSection title="Teclado" icon={KeyboardIcon}>
          <div className="space-y-1.5">
            {keyRow("Interactuar", "Calmar conejitos, apartar escombros, comer queso y usar la escalera.", controls.interact, "interact")}
            {keyRow("Apagar fuego", "Mantén pulsado para rociar. El alcance es corto.", controls.spray, "spray")}
            {keyRow("Cambiar extintor", "Púlsala junto a un extintor para cambiarlo por el que llevas. El tuyo se queda en su lugar.", controls.switchExtinguisher ?? "KeyB", "switchExtinguisher")}
            <p className="set-note px-1">
              Moverse: WASD o flechas. Esc cancela el cambio de tecla.
            </p>
          </div>
        </MenuSection>

        <MenuSection title="Pantalla táctil" icon={JoystickIcon}>
          <div className="space-y-1.5">
            <div className="set-card">
              <p className="set-name">Moverse</p>
              <p className="set-note">
                {controls.joystickMode === "fixed"
                  ? "Fijo: siempre visible en el mismo lugar."
                  : controls.joystickMode === "tap" ? "Tocar: un toque basta. En el suelo, camina; en una persona u objeto, lo usa; en un foco, busca el extintor y lo apaga." : "Libre: aparece donde tocas y sigue tu dedo."}
              </p>
              <Choices label="Joystick táctil" columns={3} value={controls.joystickMode} onChange={(joystickMode) => onChange({ ...controls, joystick: true, joystickMode })}
                options={[{ id: "fixed", label: "Fijo", hint: "Siempre visible" }, { id: "free", label: "Libre", hint: "Aparece al tocar" }, { id: "tap", label: "Tocar", hint: "Sin joystick" }]} />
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
            <ToggleRow
              icon={TiltIcon}
              title="Inclinar el teléfono"
              subtitle={canTilt ? "Camina inclinando el dispositivo." : "No disponible en este dispositivo."}
              checked={tiltOn}
              onChange={onToggleTilt}
              disabled={!canTilt}
            />
            <ToggleRow
              icon={GyroIcon}
              title="Mirar con el giroscopio"
              subtitle={canTilt ? "Mueve el teléfono para mirar en primera persona. Cada minijuego puede llevar la contraria, y arrastrar sigue funcionando." : "No disponible en este dispositivo."}
              checked={gyroOn}
              onChange={onToggleGyro}
              disabled={!canTilt}
            />
          </div>
        </MenuSection>

        <MenuSection title="Mando físico" icon={JoystickIcon}>
          <div className="set-card">
            <p className="set-name">
              {pad ? "Mando conectado" : "Sin mando conectado"}
            </p>
            <p className={cn("set-note", pad && "truncate")} title={pad ?? undefined}>
              {pad ?? "Conecta un mando y pulsa un botón para detectarlo."}
            </p>
          </div>
          <p className="set-note px-1">
            <b>Partida:</b> palanca izquierda o cruceta, moverte; derecha, mirar y apuntar; A, interactuar; X o RT, rociar; Y o LB, cambiar extintor; RB, otra opción (en los juegos, mira o voltereta); B, dejar un rato libre; Start, pausa; Atrás, mapa.
          </p>
          <p className="set-note px-1">
            <b>Menús:</b> palanca o cruceta para elegir, A para aceptar, B para volver, palanca derecha para desplazarte.
          </p>
          <p className="set-name mt-2 px-1">Rapidez al mirar</p>
          <Choices label="Rapidez al mirar" columns={3} value={controls.padSpeed} onChange={(padSpeed) => onChange({ ...controls, padSpeed })}
            options={[{ id: 0.6, label: "Suave" }, { id: 1, label: "Normal" }, { id: 1.6, label: "Rápida" }]} />
        </MenuSection>
      </div>

      <MenuAction variant="ghost" icon={RestartIcon} title={resetFlash ? "Valores restaurados" : "Restaurar valores"} onClick={reset} className="mt-2" />

      {gamesOpen && <GameControlsMenu games={controls.games} gyroOn={gyroOn} canTilt={canTilt} onChange={(games) => onChange({ ...controls, games })} onClose={() => setGamesOpen(false)} />}
    </div>
  );
}
