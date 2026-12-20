import { useEffect, useState } from "react";
import { cn } from "@/utils/cn";
import type { HudState, LevelInfo } from "@/game/engine";
import {
  EXTINGUISHER_NAMES,
  EXTINGUISHER_TYPES,
  EXTINGUISHER_VISUALS,
  FIRE_NAMES,
  FIRE_TYPES,
  FIRE_VISUALS,
  type ExtinguisherType,
  type FireType,
} from "@/game/extinguishers";
import { BugIcon, ExtinguisherIcon, FlameIcon, PlayIcon } from "./Icons";
import { MenuAction, MenuHeader, MenuSection, Modal } from "./Menu";

interface DebugMenuProps {
  hud: HudState;
  level: LevelInfo | null;
  onClose: () => void;
  onFloor: (floor: number) => void;
  onTime: (seconds: number) => void;
  onExtinguisher: (type: ExtinguisherType) => void;
  onSpawnFire: (type: FireType) => boolean;
  xUnlocked: boolean;
}

function formatTime(seconds: number) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export default function DebugMenu({
  hud,
  level,
  onClose,
  onFloor,
  onTime,
  onExtinguisher,
  onSpawnFire,
  xUnlocked,
}: DebugMenuProps) {
  const [floorInput, setFloorInput] = useState(String(hud.floor));
  const [fireType, setFireType] = useState<FireType>("A");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setFloorInput(String(hud.floor));
  }, [hud.floor]);

  const room = level?.rooms.find(
    (r) => hud.playerX >= r.x0 && hud.playerX < r.x1 && hud.playerZ >= r.z0 && hud.playerZ < r.z1,
  );
  const maxTime = Math.max(75, hud.spreadTotal);
  const remaining = Math.max(0, hud.spreadRemaining);

  const jump = () => {
    const parsed = Number.parseInt(floorInput, 10);
    if (!Number.isFinite(parsed)) return;
    const target = Math.max(1, Math.min(99, parsed));
    setFloorInput(String(target));
    setMessage(null);
    onFloor(target);
  };

  const spawn = () => {
    const ok = onSpawnFire(fireType);
    setMessage(
      ok
        ? `Foco ${fireType} generado en ${room?.name ?? "esta sala"}.`
        : "No hay muebles libres en esta sala (o ya hay 12 focos).",
    );
  };

  return (
    <Modal wide label="Modo debug">
      <MenuHeader
        icon={BugIcon}
        tone="bg-ember"
        eyebrow="Modo debug · partida en pausa"
        title="Panel de pruebas"
        subtitle="Cambia de piso, ajusta el tiempo, elige el extintor y genera focos por tipo en la sala actual."
        onClose={onClose}
      />

      <div className="mt-3 space-y-2.5">
        <div className="grid gap-2.5 md:grid-cols-2">
          <MenuSection title="Escoger piso" icon={BugIcon}>
            <form
              className="flex items-center gap-1.5 px-0.5"
              onSubmit={(event) => {
                event.preventDefault();
                jump();
              }}
            >
              <input
                type="number"
                min={1}
                max={99}
                value={floorInput}
                onChange={(event) => setFloorInput(event.target.value)}
                aria-label="Número de piso"
                className="tabular h-9 w-full min-w-0 rounded-xl border-2 border-ink/25 bg-cream px-2.5 font-display text-[14px] font-extrabold text-ink outline-none focus:border-fire/70"
              />
              <button
                type="submit"
                className="btn-chunky shrink-0 bg-ember px-3.5 py-2 text-[11px] text-ink"
              >
                Ir
              </button>
            </form>
            <p className="mt-1.5 px-1 text-[9.5px] leading-snug text-ink-soft/65">
              Piso actual: {String(hud.floor).padStart(2, "0")} · 1 a 99.
            </p>
          </MenuSection>

          <MenuSection title="Tiempo de propagación" icon={BugIcon}>
            <div className="px-0.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-semibold text-ink-soft/75">Tiempo restante</span>
                <span className="tabular font-display text-[16px] font-extrabold text-fire-deep">
                  {formatTime(remaining)}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={maxTime}
                step={1}
                value={Math.min(remaining, maxTime)}
                aria-label="Tiempo restante de propagación"
                onChange={(event) => onTime(Number(event.target.value))}
                className="mt-1.5 w-full cursor-pointer accent-[#ed6a36]"
              />
              <div className="mt-1 flex flex-wrap gap-1">
                {[15, 30, 60].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => onTime(value)}
                    className={cn(
                      "rounded-lg border border-ink/20 bg-cream px-2 py-1 text-[9.5px] font-bold text-ink",
                      remaining === value && "border-fire bg-fire/15",
                    )}
                  >
                    {value}s
                  </button>
                ))}
              </div>
            </div>
          </MenuSection>
        </div>

        <MenuSection title="Tipo de extintor actual" icon={ExtinguisherIcon}>
          <div className="grid grid-cols-4 gap-1.5 sm:grid-cols-7">
            {EXTINGUISHER_TYPES.map((type) => {
              const visual = EXTINGUISHER_VISUALS[type];
              const active = hud.extinguisher === type;
              const locked = type === "X" && !xUnlocked;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => { if (!locked) onExtinguisher(type); }}
                  aria-pressed={active}
                  disabled={locked}
                  title={locked ? "Tipo X · se desbloquea al llegar al piso 99" : EXTINGUISHER_NAMES[type]}
                  className={cn(
                    "rounded-xl border-2 px-1 py-2 font-display text-[12px] font-extrabold leading-none transition-transform active:scale-95",
                    active ? "scale-[1.04] shadow-[0_0_0_2px_#f3b04a]" : "opacity-85 hover:opacity-100",
                    locked && "cursor-not-allowed opacity-40",
                  )}
                  style={{
                    background: visual.body,
                    color: visual.bandText,
                    borderColor: visual.band,
                  }}
                >
                  {type === "X" ? (locked ? "🔒" : "X") : type}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 px-1 text-[9.5px] text-ink-soft/65">
            Actual: {EXTINGUISHER_NAMES[hud.extinguisher]} · se aplica al instante.
            {!xUnlocked && " Tipo X: se desbloquea en el piso 99 y queda para todos los pisos."}
          </p>
        </MenuSection>

        <MenuSection title="Generar foco por tipo en la sala actual" icon={FlameIcon}>
          <div className="flex flex-wrap gap-1.5 px-0.5">
            {FIRE_TYPES.map((type) => {
              const visual = FIRE_VISUALS[type];
              const active = fireType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setFireType(type);
                    setMessage(null);
                  }}
                  aria-pressed={active}
                  title={FIRE_NAMES[type]}
                  className={cn(
                    "rounded-xl border-2 px-2.5 py-1.5 text-left font-display text-[11px] font-extrabold leading-tight transition-transform active:scale-95",
                    active ? "shadow-[0_0_0_2px_#f3b04a]" : "opacity-80 hover:opacity-100",
                  )}
                  style={{
                    background: visual.background,
                    color: visual.text,
                    borderColor: "#241b14",
                  }}
                >
                  {type}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 px-1 text-[9.5px] leading-snug text-ink-soft/70">
            {FIRE_NAMES[fireType]} · Sala: {room?.name ?? "desconocida"} · Focos activos:{" "}
            {hud.activeFires}
          </p>
          <MenuAction
            variant="primary"
            icon={FlameIcon}
            title={`Generar foco ${fireType} en esta sala`}
            onClick={spawn}
            className="mt-2"
          />
          {message && (
            <p className="mt-1.5 px-1 text-[10px] font-semibold text-fire-deep">{message}</p>
          )}
        </MenuSection>
      </div>

      <MenuAction
        variant="secondary"
        icon={PlayIcon}
        title="Volver al juego"
        onClick={onClose}
        className="mt-3"
      />
    </Modal>
  );
}
