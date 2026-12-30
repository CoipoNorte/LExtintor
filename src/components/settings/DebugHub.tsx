import { useState } from "react";
import type { GameEngine } from "@/game/engine";
import { ARCADE_NAMES, type ArcadeId } from "@/game/arcade";
import { MENU_SCENES } from "@/game/render/menuScene";
import { getScenario } from "@/game/world/scenarios";
import { siteOf } from "@/game/sites";
import type { ScenarioId } from "@/game/world/scenarios";
import { GamePicker, HOUSE_GAMES, LAND_GAMES } from "../screens/ActivityPicker";
import { BugIcon, ExitIcon } from "../ui/Icons";
import { MenuAction, MenuHeader, MenuSection, Modal, Tabs } from "../ui/Menu";
import ModelInspector from "./ModelInspector";
import MusicInspector from "./MusicInspector";

type Part = "models" | "music" | "games" | "covers";
export const ALL_GAMES: readonly ArcadeId[] = [...new Set([...LAND_GAMES, ...HOUSE_GAMES, ...(Object.keys(ARCADE_NAMES) as ArcadeId[])])].filter((id) => id !== "metro").sort((a, b) => ARCADE_NAMES[a].localeCompare(ARCADE_NAMES[b], "es"));
const coverName = (id: string) => {
  const [zone, wing] = id.replace(/-fire$/, "").split("/"), fire = id.endsWith("-fire") ? ", con fuego" : "";
  return zone === "office" ? `Edificio X${fire}` : `${wing ? `${siteOf(zone as ScenarioId)?.wings?.[wing]?.name ?? wing}, ` : ""}${getScenario(zone as ScenarioId)?.name ?? zone}${fire}`;
};

/** Debug desde el menú principal: mirar modelos, oír pistas, abrir juegos y revisar portadas. */
export default function DebugHub({ engine, onClose, onGame, onExit }: { engine: GameEngine | null; onClose: () => void; onGame: (id: ArcadeId) => void; onExit: () => void }) {
  const [part, setPart] = useState<Part>("models");
  return (
    <Modal wide label="Debug">
      <MenuHeader icon={BugIcon} title="Debug" subtitle="Todo lo que hay dentro del juego" onClose={onClose} />
      <Tabs label="Secciones" value={part} onChange={setPart} items={[{ id: "models", label: "Modelos" }, { id: "music", label: "Pistas" }, { id: "games", label: "Juegos" }, { id: "covers", label: "Portadas" }]} />
      <div className="mt-3">
        {part === "models" && <ModelInspector />}
        {part === "music" && <MusicInspector />}
        {part === "games" && <MenuSection title="Abrir un minijuego" action={<b className="set-name">{ALL_GAMES.length}</b>}><p className="set-note mb-2 px-1">Al salir del juego quedas en el Restaurante.</p><GamePicker games={ALL_GAMES} onPlay={onGame} /></MenuSection>}
        {part === "covers" && <MenuSection title="Escena de fondo del menú"><p className="set-note mb-2 px-1">Elige una y cierra esta ventana para verla.</p><div className="debug-grid">{MENU_SCENES.map((id) => <button key={id} type="button" className="pill" onClick={() => { engine?.debug.debugMenu(id); onClose(); }}>{coverName(id)}</button>)}</div></MenuSection>}
      </div>
      <MenuAction icon={ExitIcon} title="Salir del juego" onClick={onExit} className="mt-3" />
    </Modal>
  );
}
