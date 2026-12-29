import type { ArcadeId } from "@/game/arcade";
import type { CampSpotKind } from "@/game/rules/campActivities";
import { GamePicker, LAND_GAMES, VisitPicker } from "./ActivityPicker";
import { MapIcon, PlayIcon } from "../ui/Icons";
import { MenuAction, MenuHeader, MenuSection, Modal } from "../ui/Menu";

/** El terrario de Anya es el Forestal en pequeño: se señala un rincón y se juega. */
export default function TerrariumMenu({ onPlay, onVisit, onClose }: { onPlay: (id: ArcadeId) => void; onVisit: (kind: CampSpotKind) => void; onClose: () => void }) {
  return (
    <Modal wide label="Terrario de Anya">
      <MenuHeader icon={MapIcon} tone="bg-sage/70" eyebrow="Casona de Anya" title="El Forestal en miniatura" subtitle="Señala un rincón y empieza a jugar." onClose={onClose} />
      <div className="mt-3 space-y-2.5">
        <MenuSection title="Jugar sin salir de la casona"><GamePicker games={LAND_GAMES} onPlay={onPlay} /></MenuSection>
        <MenuSection title="Ir al campamento y empezar"><VisitPicker onVisit={onVisit} /></MenuSection>
      </div>
      <MenuAction variant="primary" icon={PlayIcon} title="Volver al juego" onClick={onClose} className="mt-3" />
    </Modal>
  );
}
