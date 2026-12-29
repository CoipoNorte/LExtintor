import { useState } from "react";
import { ARCADE_NAMES, type ArcadeId } from "@/game/arcade";
import { GAME_CONTROLS, GRIPS, modeOf, type GameGroup, type GameMode, type GameModes, type PlayId } from "@/game/input/gameControls";
import { askMotion } from "@/utils/motion";
import { Choices, MenuAction, MenuHeader, Modal, Tabs } from "../ui/Menu";
import { CheckIcon, GoalIcon } from "../ui/Icons";

const NAMES: Record<PlayId, string> = { ...ARCADE_NAMES, archery: "Tiro con arco", tower: "Mirador", clouds: "Mirar las nubes" };
const GROUPS: Array<{ id: GameGroup; label: string; note: string }> = [
  { id: "look", label: "Mirar", note: "En primera persona. Con el giroscopio, el teléfono es la ventana." },
  { id: "move", label: "Mover", note: "Llevas algo de un lado a otro. Al inclinar, la postura con la que empiezas es el centro." },
  { id: "tap", label: "Tocar", note: "Con un dedo basta: aquí no hay nada que ajustar." },
];
const MODES: Record<GameMode, string> = { drag: "Arrastrar", touch: "Tocar lados", tilt: "Inclinar", gyro: "Giroscopio" };
/** Con el teléfono en alto, el tenis no arrastra: usa dos palancas. */
const label = (id: PlayId, mode: GameMode) => (mode !== "drag" ? MODES[mode] : id === "tennis" ? "Dos palancas" : GRIPS[id]?.hands === "stick" ? "Palanca y botón" : GRIPS[id]?.hands === "swipe" ? "Deslizar" : MODES.drag);

/** Un control para cada minijuego, por grupos: solo se ve lo que se puede elegir. */
export default function GameControlsMenu({ games, gyroOn, canTilt, onChange, onClose }: {
  games: GameModes; gyroOn: boolean; canTilt: boolean; onChange: (games: GameModes) => void; onClose: () => void;
}) {
  const [group, setGroup] = useState<GameGroup>("look");
  const [denied, setDenied] = useState(false);
  const ids = (Object.keys(GAME_CONTROLS) as PlayId[]).filter((id) => GAME_CONTROLS[id].group === group);
  const choose = async (picked: readonly PlayId[], mode: GameMode) => {
    // El permiso del sensor solo se puede pedir desde un toque.
    if ((mode === "tilt" || mode === "gyro") && !await askMotion()) { setDenied(true); return; }
    setDenied(false);
    onChange({ ...games, ...Object.fromEntries(picked.map((id) => [id, mode])) });
  };
  const list = (modes: readonly GameMode[], name: string, text = (mode: GameMode) => MODES[mode]) =>
    modes.map((mode) => ({ id: mode, label: text(mode), name: `${name}: ${text(mode)}`, disabled: !canTilt && (mode === "tilt" || mode === "gyro") }));
  const everyone: readonly GameMode[] = group === "look" ? ["drag", "gyro"] : group === "move" ? ["drag", "tilt"] : [];
  return (
    <Modal label="Control de cada minijuego">
      <MenuHeader icon={GoalIcon} tone="bg-sage/70" eyebrow="Controles" title="Minijuegos" subtitle="El teclado y el mando valen siempre, elijas lo que elijas." onClose={onClose} />
      <div className="mt-3">
        <Tabs label="Tipo de minijuego" value={group} onChange={setGroup} items={GROUPS.map(({ id, label: text }) => ({ id, label: text }))} />
      </div>
      <p className="mt-2 px-1 text-[13px] leading-snug text-ink-soft/70">{GROUPS.find((g) => g.id === group)!.note}</p>
      {!canTilt && group !== "tap" && <p className="mt-1 px-1 text-[13px] leading-snug text-ink-soft/70">Este dispositivo no tiene sensor de movimiento.</p>}
      {denied && <p role="alert" className="mt-1 px-1 text-[13px] font-bold text-fire">El navegador no dio permiso para usar el sensor.</p>}
      {everyone.length > 0 && canTilt && (
        <div className="set-card mt-2">
          <p className="set-name">Todos a la vez</p>
          <Choices label="Todos" columns={2} value={everyone.find((mode) => ids.every((id) => modeOf(id, games, gyroOn) === mode)) ?? null} options={list(everyone, "Todos")} onChange={(mode) => void choose(ids, mode)} />
        </div>
      )}
      <ul className="mt-2 space-y-1.5">
        {ids.map((id) => {
          const { modes, how } = GAME_CONTROLS[id];
          return (
            <li key={id} className="set-card">
              <p className="set-name">{NAMES[id as ArcadeId]}</p>
              <p className="set-note">{how}</p>
              {modes.length > 0 && (
                <Choices label={NAMES[id]} columns={modes.length} value={modeOf(id, games, gyroOn)} options={list(modes, NAMES[id], (mode) => label(id, mode))} onChange={(mode) => void choose([id], mode)} />
              )}
            </li>
          );
        })}
      </ul>
      <MenuAction variant="primary" icon={CheckIcon} title="Listo" onClick={onClose} className="mt-3" />
    </Modal>
  );
}
